// ============================================================================
// Casa Agir — provas da rota (conquista 3): pré-condições honestas, fio SSE
// com o ciclo completo do loop (chunk → tool → approval → aprovar →
// tool_result → done), a NEGAÇÃO do dono e o "Permitir na Sessão" valendo
// na segunda mexida — além do aprovar para fluxo morto.
// ============================================================================
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, open, readFile, rename, rm, writeFile, type FileHandle } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import * as path from 'node:path'
import { Readable } from 'node:stream'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, ObterAlvo } from '../../conversa'
import { rotaPertenceAoModuloAgir, tratarRotasAgir, type DependenciasAgir, resetTestState } from '../server/rotas'
import { criarExecutoresReais, type ExecutoresDisco } from '../server/discos'
import { construirProvaVisao, proporVisao } from '../server/admissaoVisao'
import { PNG } from 'pngjs'
import { PropostasOriginais } from '../server/propostaOriginais'
import * as planejamentoMultimodal from '../server/planejarMultimodal'
import { wavDeSequencia } from '../server/fixturesMultimodais'
import { TETOS_INLINE } from '../server/transporteMultimodalOpenAI'
import type { EventoTranscriptAgir } from '../server/transcript'

type ResFalsa = ServerResponse & {
  statusCode: number
  ended: boolean
  chunks: string[]
  cabecalhos: Record<string, string>
  corpo: () => string
}

function fakeRes(): ResFalsa {
  const cabecalhos: Record<string, string> = {}
  const chunks: string[] = []
  const res = {
    statusCode: 0,
    ended: false,
    chunks,
    cabecalhos,
    corpo: () => chunks.join(''),
    setHeader: (chave: string, valor: string) => {
      cabecalhos[chave.toLowerCase()] = String(valor)
    },
    flushHeaders: () => undefined,
    write: (dado: string) => {
      chunks.push(String(dado))
      return true
    },
    end: (dado?: string) => {
      if (dado !== undefined) chunks.push(String(dado))
      res.ended = true
    },
  }
  return res as unknown as ResFalsa
}

function fakeReq(corpo = '', metodo = 'POST'): IncomingMessage {
  let corpoEfetivo = corpo
  if (corpo) {
    try {
      const valor = JSON.parse(corpo) as Record<string, unknown>
      if (valor && typeof valor === 'object') {
        corpoEfetivo = JSON.stringify({ sessionId: 'sessao-1', chatId: 'chat-1', ...valor })
      }
    } catch { /* preserva payload inválido para os casos de erro */ }
  }
  const req = Readable.from([Buffer.from(corpoEfetivo)]) as Readable & { method?: string }
  req.method = metodo
  return req as unknown as IncomingMessage
}

const URL_AGIR = new URL('http://localhost/api/agir')
const URL_APROVAR = new URL('http://localhost/api/agir/aprovar')
const URL_CANCEL = new URL('http://localhost/api/agir/cancel')
const URL_MODE = new URL('http://localhost/api/agir/mode')
const URL_PERMISSION = new URL('http://localhost/api/agir/permission')
const URL_COMMAND_WAIT = new URL('http://localhost/api/agir/command-wait')

const ALVO: AlvoConversa = { providerId: 'openai', modelId: 'gpt-fixture', protocolo: 'openai-chat', baseUrl: 'http://stub.test/v1', modelo: 'gpt-fixture', apiKey: 'sk-123' }
const alvoOk: ObterAlvo = async () => ({ alvo: ALVO })

/** Raiz REAL em pasta temporária: os testes que executam ferramenta provam disco de verdade. */
const raiz = await mkdtemp(path.join(tmpdir(), 'agir-rotas-'))
const grantsPorSessao = new Map<string, Set<'criar' | 'escrever' | 'executar'>>()
const modosPorConversa = new Map<string, 'agent' | 'edit' | 'ask' | 'plan'>()
const permissoesPorConversa = new Map<string, { nivel: 'manual' | 'allow-all'; raiz: string | null }>()
const autoPorConversa = new Map<string, string>()
const chaveModo = (sessionId: string, chatId: string): string => `${sessionId}\\0${chatId}`
const concederPermissaoSessao = vi.fn((sessionId: string, _raiz: string, ferramenta: 'criar' | 'escrever' | 'executar') => {
  const grants = grantsPorSessao.get(sessionId) ?? new Set<'criar' | 'escrever' | 'executar'>()
  grants.add(ferramenta)
  grantsPorSessao.set(sessionId, grants)
})
const DEPS = {
  lerExclusaoAutomatica: (s: string, c: string, r: string) => autoPorConversa.get(chaveModo(s,c)) === r,
  definirExclusaoAutomatica: (s: string, c: string, r: string, permitir: boolean) => { if (permitir) autoPorConversa.set(chaveModo(s,c), r); else autoPorConversa.delete(chaveModo(s,c)) },
  criarExecutores: (raizExecucao: string) => criarExecutoresReais(raizExecucao, { plataforma: 'linux' }),
  obterAlvo: alvoOk,
  resolverShell: async () => ({ profile: { id: 'sh', label: 'sh', path: '/bin/sh' }, allProfiles: [{ id: 'sh', label: 'sh', path: '/bin/sh' }] }),
  resolverContexto: (sessionId: string, chatId: string) => sessionId && chatId
    ? { ok: true as const, raiz, permissoes: [...(grantsPorSessao.get(sessionId) ?? [])] }
    : { ok: false as const, message: 'Contexto da sessão inválido.' },
  concederPermissaoSessao,
  lerModo: (sessionId: string, chatId: string) => modosPorConversa.get(chaveModo(sessionId, chatId)) ?? null,
  definirModo: (sessionId: string, chatId: string, modo: 'agent' | 'edit' | 'ask' | 'plan') => { modosPorConversa.set(chaveModo(sessionId, chatId), modo) },
  lerPermissao: (sessionId: string, chatId: string, workspace: string | null) => {
    const escolha = permissoesPorConversa.get(chaveModo(sessionId, chatId))
    return escolha?.raiz === workspace ? escolha.nivel : 'manual'
  },
  definirPermissao: (sessionId: string, chatId: string, workspace: string | null, nivel: 'manual' | 'allow-all') => { permissoesPorConversa.set(chaveModo(sessionId, chatId), { nivel, raiz: workspace }) },
  lerTeto: async () => 25,
}

afterAll(async () => {
  await rm(raiz, { recursive: true, force: true })
})

function frames(res: ResFalsa): Record<string, unknown>[] {
  return res.chunks
    .join('')
    .split('\n\n')
    .filter(Boolean)
    .map((linha) => JSON.parse(linha.replace(/^data: /, '')) as Record<string, unknown>)
}

function identity(res: ResFalsa): { runId: string; generation: number } {
  return {
    runId: res.cabecalhos['x-agir-run-id'],
    generation: Number(res.cabecalhos['x-agir-generation']),
  }
}

function approvalBody(res: ResFalsa, fields: Record<string, unknown>): string {
  return JSON.stringify({ ...fields, ...identity(res) })
}

async function registrarModo(mode: 'agent' | 'edit' | 'ask' | 'plan', sessionId = 'sessao-1', chatId = 'chat-1'): Promise<void> {
  const res = fakeRes()
  await tratarRotasAgir(fakeReq(JSON.stringify({ sessionId, chatId, mode })), res, URL_MODE, DEPS)
  expect(res.statusCode).toBe(200)
}

/** Permitir tudo sem cartão: os testes de mutação exercitam a ferramenta de verdade e não esperam cartão. */
async function concederTudo(): Promise<void> {
  const res = fakeRes()
  await tratarRotasAgir(fakeReq(JSON.stringify({ permission: 'allow-all' })), res, URL_PERMISSION, DEPS)
  expect(res.statusCode).toBe(200)
}

/** Fio SSE falso do PROVEDOR: uma sequência de respostas por chamada de fetch. */
function stubProvedor(respostas: string[]): void {
  let chamada = 0
  vi.stubGlobal('fetch', vi.fn(async () => {
    const corpo = respostas[Math.min(chamada, respostas.length - 1)]
    chamada += 1
    return new Response(corpo, { status: 200, headers: { 'Content-Type': 'text/event-stream' } })
  }))
}

describe('Missão 2 — consentimento de exclusão no backend', () => {
  const instrucaoUrl = new URL('http://localhost/api/agir/instruction')
  const recibo = async (fluxo: string, text: string): Promise<string> => {
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, text })), res, instrucaoUrl, DEPS)
    expect(res.statusCode).toBe(200)
    return (JSON.parse(res.corpo()) as { token: string }).token
  }
  const executar = (fluxo: string, token?: string, extras: Record<string, unknown> = {}) => {
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, instructionToken: token, messages: [{ role: 'user', content: 'histórico não concede autoridade' }], ...extras })), res, URL_AGIR, DEPS)
    return { res, fio }
  }

  it('tarefa de descartáveis não autoriza criar documento canônico; pedido específico pode autorizá-lo', async () => {
    await registrarModo('agent')
    await concederTudo()
    await mkdir(path.join(raiz,'docs'),{recursive:true})
    const alvo=path.join(raiz,'docs','03 - ESTADO ATUAL.md')
    const sse=`data: ${JSON.stringify({choices:[{delta:{tool_calls:[{index:0,id:'doc-task',function:{name:'criar',arguments:JSON.stringify({caminho:alvo,conteudo:'DOC-SINTÉTICO'})}}]}}]})}\n\n`
    const fluxo='missao2-nao-editar-doc',token=await recibo(fluxo,'crie descartáveis para testar a exclusão')
    stubProvedor([sse,SSE_TOOL_DEPOIS_DE_RESULTADO]);const negado=executar(fluxo,token);await negado.fio
    expect(frames(negado.res)).toContainEqual(expect.objectContaining({type:'tool_result',ok:false,resumo:expect.stringContaining('Documento canônico protegido')}))
    await expect(readFile(alvo)).rejects.toThrow()
    const f2='missao2-documento-especifico',t2=await recibo(f2,`crie "${alvo}"`)
    stubProvedor([sse,SSE_TOOL_DEPOIS_DE_RESULTADO]);const permitido=executar(f2,t2);await permitido.fio
    expect(await readFile(alvo,'utf8')).toBe('DOC-SINTÉTICO')
  })

  it('instrução específica autenticada elimina segundo cartão inclusive fora do workspace, e recibo é descartável', async () => {
    const fora = await mkdtemp(path.join(tmpdir(), 'delete-externo-autorizado-'))
    const alvo = path.join(fora, 'externo.txt'); await writeFile(alvo, 'EXTERNO')
    const fluxo = 'missao2-explicito'
    const token = await recibo(fluxo, `exclua "${alvo}"`)
    stubProvedor([SSE_EXCLUIR(alvo), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const { res, fio } = executar(fluxo, token); await fio
    expect(frames(res).some(e => e.type === 'approval')).toBe(false)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: true }))
    await expect(readFile(alvo)).rejects.toThrow()
    const repeticao = executar(fluxo, token); await repeticao.fio
    expect(repeticao.res.statusCode).toBe(409)
  })

  it('mesmo texto no histórico, argumentos forjados e token de outra conversa não autorizam', async () => {
    const nome = 'sem-instrucao.txt'; await writeFile(path.join(raiz,nome), 'FICA')
    const fluxo = 'missao2-sem-instrucao'
    stubProvedor([SSE_EXCLUIR(nome), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const {res,fio} = executar(fluxo,undefined,{ messages: [{role:'user',content:`exclua "${nome}"`}], automaticDeletes:true, permission:'allow-all' })
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res,{fluxo,id:'x1',decisao:'negar'})),fakeRes(),URL_APROVAR,DEPS); await fio
    expect(await readFile(path.join(raiz,nome),'utf8')).toBe('FICA')
    const token = await recibo('missao2-contexto',`exclua "${nome}"`)
    const outro = executar('missao2-contexto',token,{chatId:'outra'}); await outro.fio
    expect(outro.res.statusCode).toBe(409)
  })

  it('alvo alterado depois da instrução exige novo cartão e negar preserva a versão nova', async () => {
    const nome = 'instrucao-alterada.txt', alvo=path.join(raiz,nome); await writeFile(alvo,'ANTES')
    const fluxo='missao2-alterada', token=await recibo(fluxo,`exclua "${nome}"`)
    await writeFile(alvo,'DEPOIS')
    stubProvedor([SSE_EXCLUIR(nome),SSE_TOOL_DEPOIS_DE_RESULTADO])
    const {res,fio}=executar(fluxo,token)
    await esperaFio(res,'"type":"approval"')
    const approval=frames(res).find(e=>e.type==='approval')!
    const pedido=approval.pedido as {id:string}
    expect(pedido.id).not.toBe('x1')
    await tratarRotasAgir(fakeReq(approvalBody(res,{fluxo,id:pedido.id,decisao:'negar'})),fakeRes(),URL_APROVAR,DEPS); await fio
    expect(await readFile(alvo,'utf8')).toBe('DEPOIS')
  })

  it.each([false,true])('dois opt-ins liberam tarefa atual, externo=%s, sem cartão', async externo => {
    const pasta = externo ? await mkdtemp(path.join(tmpdir(),'delete-tarefa-')) : raiz
    const alvo=path.join(pasta,externo?'externo-tarefa.txt':'interno-tarefa.txt'); await writeFile(alvo,'TAREFA')
    const fluxo='missao2-auto-'+externo
    const token=await recibo(fluxo,`limpe os resíduos da tarefa em "${pasta}"`)
    const permissao=fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({permission:'allow-all',automaticDeletes:true})),permissao,URL_PERMISSION,DEPS)
    expect(permissao.statusCode).toBe(200)
    stubProvedor([SSE_EXCLUIR(alvo),SSE_TOOL_DEPOIS_DE_RESULTADO])
    const {res,fio}=executar(fluxo,token); await fio
    expect(frames(res).some(e=>e.type==='approval')).toBe(false)
    expect(frames(res)).toContainEqual(expect.objectContaining({type:'tool_result',ok:true}))
    await expect(readFile(alvo)).rejects.toThrow()
  })

  it('automático não cobre alvo externo sem escopo literal e revogar cancela cartão pendente', async () => {
    const fora=await mkdtemp(path.join(tmpdir(),'delete-fora-escopo-')), alvo=path.join(fora,'intacto.txt'); await writeFile(alvo,'INTACTO')
    const fluxo='missao2-revogar', token=await recibo(fluxo,'organize somente a pasta de trabalho')
    await tratarRotasAgir(fakeReq(JSON.stringify({permission:'allow-all',automaticDeletes:true})),fakeRes(),URL_PERMISSION,DEPS)
    stubProvedor([SSE_EXCLUIR(alvo),SSE_TOOL_DEPOIS_DE_RESULTADO])
    const {res,fio}=executar(fluxo,token); await esperaFio(res,'"type":"approval"')
    const revogar=fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({permission:'allow-all',automaticDeletes:false})),revogar,URL_PERMISSION,DEPS); await fio
    expect(JSON.parse(revogar.corpo())).toMatchObject({automaticDeletes:false,cancelledRun:'cancelled'})
    expect(await readFile(alvo,'utf8')).toBe('INTACTO')
  })

  it.each(['ask','plan'] as const)('modo %s bloqueia exclusão mesmo com instrução e opt-ins', async mode => {
    await registrarModo(mode)
    const nome='somente-leitura-'+mode+'.txt'; await writeFile(path.join(raiz,nome),'FICA')
    const fluxo='missao2-'+mode, token=await recibo(fluxo,`exclua "${nome}"`)
    await tratarRotasAgir(fakeReq(JSON.stringify({permission:'allow-all',automaticDeletes:true})),fakeRes(),URL_PERMISSION,DEPS)
    stubProvedor([SSE_EXCLUIR(nome),SSE_TOOL_DEPOIS_DE_RESULTADO])
    const {res,fio}=executar(fluxo,token); await fio
    expect(frames(res)).toContainEqual(expect.objectContaining({type:'tool_result',ok:false}))
    expect(await readFile(path.join(raiz,nome),'utf8')).toBe('FICA')
  })

  it('observação incompleta emite erro terminal sem cartão nem execução', async () => {
    const deps={...DEPS,criarExecutores:(r:string)=>({...DEPS.criarExecutores(r),prepararExclusao:async()=>{throw new Error('Exclusão não preparada: observação incompleta')}})}
    stubProvedor([SSE_EXCLUIR('nao-mover')])
    const res=fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({fluxo:'missao2-falha-previa',messages:[{role:'user',content:'teste'}]})),res,URL_AGIR,deps)
    expect(res.ended).toBe(true)
    expect(frames(res).some(e=>e.type==='approval')).toBe(false)
    expect(frames(res)).toContainEqual(expect.objectContaining({type:'error',code:'resposta'}))
  })
})

const PEDIDO_BASE = JSON.stringify({
  mode: 'agent', messages: [{ role: 'user', content: 'crie o ola.txt' }],
  fluxo: 'sessao-1',
  workspace: 'raiz-real',
})

const SSE_TOOL = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'c1', function: { name: 'criar', arguments: '{"caminho":"ola.txt","conteudo":"oi"}' } }] } }] })}\n\n`
const SSE_COMANDO = (comando: string, id = 'cmd1') => `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id, function: { name: 'executar', arguments: JSON.stringify({ comando }) } }] } }] })}\n\n`
const SSE_LER_F5 = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'read-f5', function: { name: 'ler', arguments: '{"caminho":"f5-edit.txt"}' } }] } }] })}\n\n`
const SSE_ESCREVER_F5 = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'write-f5', function: { name: 'escrever', arguments: '{"caminho":"f5-edit.txt","conteudo":"depois"}' } }] } }] })}\n\n`
const SSE_DUAS_FERRAMENTAS = `data: ${JSON.stringify({
  choices: [{
    delta: {
      tool_calls: [
        { index: 0, id: 'c1', function: { name: 'criar', arguments: '{"caminho":"um.txt","conteudo":"primeiro"}' } },
        { index: 1, id: 'c2', function: { name: 'criar', arguments: '{"caminho":"dois.txt","conteudo":"segundo"}' } },
      ],
    },
  }],
})}\n\n`
const SSE_TOOL_DEPOIS_DE_RESULTADO = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Pronto, criei.' } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}\n\n`

async function esperaFio(res: ResFalsa, contem: string, tentativas = 60): Promise<void> {
  for (let i = 0; i < tentativas; i += 1) {
    if (res.corpo().includes(contem)) return
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error(`o fio nunca ganhou "${contem}": ${res.corpo()}`)
}

afterEach(() => {
  autoPorConversa.clear()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  grantsPorSessao.clear()
  modosPorConversa.clear()
  permissoesPorConversa.clear()
  resetTestState()
})

describe('rotas — POST /api/agir', () => {
  it('não inicia geração se a conexão foi cancelada durante a descoberta', async () => {
    const res = fakeRes(), fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    const obterAlvo: ObterAlvo = async () => { Object.assign(res, { destroyed: true }); return alvoOk() }
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, { ...DEPS, obterAlvo })
    expect(fetcher).not.toHaveBeenCalled(); expect(res.corpo()).toBe('')
  })
  it('reconhece só o caminho e o método certos', async () => {
    expect(rotaPertenceAoModuloAgir('/api/agir')).toBe(true)
    expect(rotaPertenceAoModuloAgir('/api/agir/aprovar')).toBe(true)
    expect(rotaPertenceAoModuloAgir('/api/agir/cancel')).toBe(true)
    expect(rotaPertenceAoModuloAgir('/api/agirx')).toBe(false)
    const res = fakeRes()
    expect(await tratarRotasAgir(fakeReq(PEDIDO_BASE, 'GET'), res, URL_AGIR, DEPS)).toBe(false)
    expect(await tratarRotasAgir(fakeReq(PEDIDO_BASE), fakeRes(), new URL('http://localhost/api/outra'), DEPS)).toBe(false)
  })

  it('histórico vazio → 400 honesto; sem provedor → 409 honesto; fio NUNCA aberto', async () => {
    const vazio = fakeRes()
    expect(await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 's' })), vazio, URL_AGIR, DEPS)).toBe(true)
    expect(vazio.statusCode).toBe(400)
    expect(JSON.parse(vazio.corpo()).message).toContain('Histórico vazio')

    const semProvedor = fakeRes()
    const depsSemProvedor = { ...DEPS, obterAlvo: (async () => ({ alvo: null, erro: { code: 'sem_provedor' as const, message: 'Nenhum provedor está ativo. Abra Provedores e escolha quem vai responder.' } })) as ObterAlvo }
    expect(await tratarRotasAgir(fakeReq(PEDIDO_BASE), semProvedor, URL_AGIR, depsSemProvedor)).toBe(true)
    expect(semProvedor.statusCode).toBe(409)
    expect(JSON.parse(semProvedor.corpo())).toMatchObject({ code: 'sem_provedor' })
    expect(semProvedor.corpo()).not.toContain('data: ')
  })

  it('inicia com capacidade desconhecida e aceita resposta normal sem chamadas de ferramenta', async () => {
    const fetchSpy = vi.fn(async (_url: string, init: RequestInit) => {
      const pedido = JSON.parse(String(init.body)) as { tools: unknown[]; tool_choice: string }
      expect(pedido.tools).toHaveLength(7)
      expect(pedido.tool_choice).toBe('auto')
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Olá, posso responder diretamente.' } }] })}\n\n`, {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      })
    })
    vi.stubGlobal('fetch', fetchSpy)
    const res = fakeRes()
    expect(await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, DEPS)).toBe(true)
    expect(res.statusCode).toBe(200)
    expect(frames(res).some((frame) => frame.type === 'done')).toBe(true)
    expect(res.corpo()).toContain('Olá, posso responder diretamente.')
    expect(res.corpo()).not.toContain('sem_canal_nativo')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it.skipIf(process.platform !== 'win32')('executa comando sintético no PowerShell somente após aprovação', async () => {
    await registrarModo('agent')
    const shell = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    const perfil = { id: 'powershell', label: 'Windows PowerShell', path: shell }
    const deps = { ...DEPS, resolverShell: async () => ({ profile: perfil, allProfiles: [perfil] }) }
    stubProvedor([SSE_COMANDO("Write-Output 'AGIR_FIXTURE_EXECUTADO'", 'cmd-win'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes(), fluxo = 'windows-command-matrix'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({
      mode: 'agent', messages: [{ role: 'user', content: 'Execute um comando inofensivo que escreva AGIR_FIXTURE_EXECUTADO no stdout.' }],
      fluxo, workspace: 'raiz-real',
    })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    expect(frames(res).some((evento) => evento.type === 'tool_result')).toBe(false)
    const aprovar = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'cmd-win', decisao: 'permitir' })), aprovar, URL_APROVAR, deps)
    await fio
    expect(aprovar.statusCode).toBe(200)
    expect(JSON.stringify(frames(res))).toContain('AGIR_FIXTURE_EXECUTADO')
  })

  it('anuncia conteúdo obrigatório e preserva chamada criar incompleta até a recusa segura', async () => {
    await registrarModo('agent')
    await concederTudo()
    const caminho = 'mapa-sintetico-incompleto.json'
    const respostaIncompleta = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{
      index: 0,
      id: 'criar-sem-conteudo',
      function: { name: 'criar', arguments: JSON.stringify({ caminho }) },
    }] } }] })}\n\n`
    const respostas = [respostaIncompleta, SSE_TOOL_DEPOIS_DE_RESULTADO]
    const pedidos: Array<Record<string, unknown>> = []
    let indiceResposta = 0
    const fetchSpy = vi.fn(async (_url: string, init: RequestInit) => {
      pedidos.push(JSON.parse(String(init.body)) as Record<string, unknown>)
      return new Response(respostas[Math.min(indiceResposta++, respostas.length - 1)], {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      })
    })
    vi.stubGlobal('fetch', fetchSpy)

    const res = fakeRes()
    const pedido = JSON.stringify({
      fluxo: 'provider-path-only',
      messages: [{ role: 'user', content: `Crie ${caminho} com dados sintéticos.` }],
    })
    await tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)

    const ferramentas = pedidos[0].tools as Array<{
      function?: { name?: string; parameters?: { required?: string[] } }
    }>
    expect(ferramentas.find((ferramenta) => ferramenta.function?.name === 'criar')
      ?.function?.parameters?.required).toEqual(['caminho', 'conteudo'])
    expect(frames(res)).toContainEqual(expect.objectContaining({
      type: 'tool',
      pedido: expect.objectContaining({ ferramenta: 'criar', argumentos: { caminho } }),
    }))
    expect(frames(res)).toContainEqual(expect.objectContaining({
      type: 'tool_result',
      ok: false,
      resumo: expect.stringContaining('faltou conteudo'),
    }))
    expect(fetchSpy).toHaveBeenCalledTimes(2)
    const mensagensDaRepeticao = pedidos[1].messages as unknown[]
    expect(mensagensDaRepeticao.some((mensagem) => JSON.stringify(mensagem).includes('faltou conteudo'))).toBe(true)
    await expect(readFile(path.join(raiz, caminho), 'utf8')).rejects.toThrow()
  })

  it.each([false, true])('recupera o conteúdo de criar sem mudar o destino (arquivo existe: %s)', async (existe) => {
    await registrarModo('agent')
    await concederTudo()
    const caminho = existe ? 'mapa-sintetico-existente.json' : 'mapa-sintetico-recuperado.json'
    const conteudo = '{"bairros":[]}\n'
    const arquivo = path.join(raiz, caminho)
    if (existe) await writeFile(arquivo, 'conteúdo anterior')
    const sse = (delta: unknown) => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\ndata: [DONE]\n\n`
    const criar = (id: string, argumentos: object) => sse({ tool_calls: [{ index: 0, id,
      function: { name: 'criar', arguments: JSON.stringify(argumentos) },
    }] })
    const respostas = [criar('criar-incompleto', { caminho }), criar('criar-recuperado', { conteudo }), SSE_TOOL_DEPOIS_DE_RESULTADO]
    const fetchSpy = vi.fn(async (_url: string, init: RequestInit) => {
      const indice = fetchSpy.mock.calls.length - 1
      const pedido = JSON.parse(String(init.body))
      if (indice === 1) {
        expect(pedido.tools).toEqual([expect.objectContaining({ function: expect.objectContaining({
          name: 'criar', parameters: expect.objectContaining({ required: ['conteudo'], properties: { conteudo: expect.any(Object) } }),
        }) })])
        expect(pedido.tool_choice).toEqual({ type: 'function', function: { name: 'criar' } })
        expect(pedido.messages[0]).toMatchObject({ role: 'system', content: expect.stringContaining('Etapa interna de recuperação') })
        expect(pedido.messages.at(-1)).toMatchObject({ role: 'user', content: expect.stringContaining('Etapa automática do Agente Window') })
        expect(JSON.stringify(pedido.messages)).not.toContain('criar-incompleto')
      }
      return new Response(respostas[indice], { headers: { 'content-type': 'text/event-stream' } })
    })
    vi.stubGlobal('fetch', fetchSpy)

    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, DEPS)

    expect(await readFile(arquivo, 'utf8')).toBe(existe ? 'conteúdo anterior' : conteudo)
    expect(frames(res).filter((frame) => frame.type === 'tool_result').map((frame) => frame.ok)).toEqual([false, !existe])
    expect(fetchSpy).toHaveBeenCalledTimes(3)
  })

  it('mostra a rejeição real do provedor e não tenta outro modelo', async () => {
    const alvoSpy = vi.fn(alvoOk)
    const fetchSpy = vi.fn(async (_url: string, init: RequestInit) => {
      expect(JSON.parse(String(init.body)).model).toBe('gpt-fixture')
      return new Response(JSON.stringify({ error: { message: 'tool_choice unsupported for this endpoint; token sk-123' } }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
      })
    })
    vi.stubGlobal('fetch', fetchSpy)
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, { ...DEPS, obterAlvo: alvoSpy })
    const erro = frames(res).find((frame) => frame.type === 'error')
    expect(erro).toMatchObject({ type: 'error', code: 'http' })
    expect(erro?.message).toContain('tool_choice unsupported for this endpoint')
    expect(erro?.message).not.toContain('sk-123')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(alvoSpy).toHaveBeenCalledTimes(1)
  })

  it('exige identidade de sessão/conversa no corpo antes de iniciar', async () => {
    const res = fakeRes()
    const corpo = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'oi' }], fluxo: 's', sessionId: '', chatId: 'chat-1' })
    expect(await tratarRotasAgir(fakeReq(corpo), res, URL_AGIR, DEPS)).toBe(true)
    expect(res.statusCode).toBe(400)
    expect(JSON.parse(res.corpo()).message).toContain('identidade da sessão')
  })

  it('sem sessão persistida válida → 409 antes de abrir o fio (o browser não escolhe território)', async () => {
    const res = fakeRes()
    const corpo = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'oi' }], fluxo: 's', workspace: raiz })
    const deps = { ...DEPS, resolverContexto: () => ({ ok: false as const, message: 'Sessão não registrada.' }) }
    expect(await tratarRotasAgir(fakeReq(corpo), res, URL_AGIR, deps)).toBe(true)
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.corpo()).message).toContain('Sessão não registrada')
  })

  it('aprovação aguarda publicação em curso e revalida depois da fila', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    let liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const entrada = new Promise<void>(resolve => { entrou = resolve })
    const deps = { ...DEPS, serializarAprovacao: async <T,>(_id: string, operacao: () => Promise<T>): Promise<T> => { entrou(); await barreira; return operacao() } }
    const fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    const resposta = fakeRes()
    const decisao = tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'negar' })), resposta, URL_APROVAR, deps)
    await entrada
    expect(resposta.ended).toBe(false)
    liberar(); expect(await decisao).toBe(true); expect(resposta.statusCode).toBe(200)
    await fio
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false }))
  })

  it('entre iterações aguarda publicação em curso e revalida sem repetir ferramenta', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    let liberar!: () => void, entrou!: () => void, esperas = 0
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const entrada = new Promise<void>(resolve => { entrou = resolve })
    let pendente = false
    const deps: DependenciasAgir = { ...DEPS,
      resolverContexto: (...args) => { if (pendente) throw Object.assign(new Error('dados sensíveis'), { code: 'session_publication_pending' }); return DEPS.resolverContexto(...args) },
      sincronizarPublicacao: async () => { if (++esperas === 2) { pendente = true; entrou(); await barreira; pendente = false } },
    }
    const res = fakeRes(), fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    const aprovar = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'negar' })), aprovar, URL_APROVAR, deps)
    await entrada
    expect(frames(res).filter(e => e.type === 'tool_result')).toHaveLength(1)
    expect(frames(res).some(e => e.type === 'done' || e.type === 'error')).toBe(false)
    liberar(); await fio
    expect(frames(res).filter(e => e.type === 'tool_result')).toHaveLength(1)
    expect(frames(res).some(e => e.type === 'done')).toBe(true)
    expect(res.corpo()).not.toContain('dados sensíveis')
  })

  it.each(['estável', 'arquivo', 'tarefa', 'contexto'] as const)('publicação durante o hash aguarda e revalida: %s', async cenario => {
    const nome = `hash-${cenario}.mp4`, caminho = path.join(raiz, nome)
    const fonte = Buffer.from('VÍDEO SINTÉTICO PARA REGRESSÃO DO HASH')
    await writeFile(caminho, fonte)
    const amostra = await open(caminho, 'r')
    type Leitor = { read(this: FileHandle, buffer: Buffer, offset: number, length: number, position: number): Promise<{ bytesRead: number; buffer: Buffer }> }
    const prototipo = Object.getPrototypeOf(amostra) as Leitor
    await amostra.close()
    const lerOriginal = prototipo.read
    let pendente = false, contextoMudou = false, tarefaMudou = false, leituraInterceptada = false
    let liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const aguardou = new Promise<void>(resolve => { entrou = resolve })
    prototipo.read = async function (buffer, offset, length, position) {
      const resultado = await lerOriginal.call(this, buffer, offset, length, position)
      if (!leituraInterceptada && resultado.buffer.subarray(offset, offset + resultado.bytesRead).equals(fonte)) {
        leituraInterceptada = true; pendente = true
      }
      return resultado
    }
    const analisar = vi.fn(async () => ({ estado: 'cancelada' as const, mensagem: 'Análise simulada sem transmissão.' }))
    const deps: DependenciasAgir = { ...DEPS,
      lerPermissao: () => 'allow-all',
      resolverContexto: (...args) => {
        if (pendente) throw Object.assign(new Error('publicação em andamento'), { code: 'session_publication_pending' })
        const contexto = DEPS.resolverContexto(...args)
        return contextoMudou && contexto.ok ? { ...contexto, raiz: path.join(raiz, 'outra-pasta') } : contexto
      },
      sincronizarPublicacao: async () => { if (pendente) { entrou(); await barreira; pendente = false } },
      gravarExecucao: async () => undefined,
      obterContextoTarefaPublicada: async () => ({ textoHash: tarefaMudou ? 'b'.repeat(64) : 'a'.repeat(64), historicoHash: 'c'.repeat(64) }),
      propostasOriginais: { propor: vi.fn(), confirmar: vi.fn(), analisarArquivo: analisar },
    }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-hash', function: { name: 'ler', arguments: JSON.stringify({ caminho: nome }) } }] } }] })}\n\n`
    stubProvedor([sse, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: `hash-${cenario}`, messages: [{ id: 'tarefa-hash', role: 'user', content: `Analise ${nome}` }] })), res, URL_AGIR, deps)
    try {
      await Promise.race([aguardou, fio.then(() => { throw new Error(`Terminou sem esperar após o hash: ${res.corpo()}`) })])
      expect(analisar).not.toHaveBeenCalled()
      if (cenario === 'arquivo') await writeFile(caminho, 'OUTRO ARQUIVO SINTÉTICO')
      if (cenario === 'tarefa') tarefaMudou = true
      if (cenario === 'contexto') contextoMudou = true
      liberar(); await fio
      expect(leituraInterceptada).toBe(true)
      expect(analisar).toHaveBeenCalledTimes(cenario === 'estável' ? 1 : 0)
      if (cenario !== 'estável') expect(res.corpo()).toContain('O arquivo ou a tarefa mudou durante a leitura.')
    } finally { liberar(); await fio.catch(() => undefined); prototipo.read = lerOriginal; await rm(caminho, { force: true }) }
  })

  it.each(['recusa', 'expiração', 'contexto'] as const)('leitura multimodal Manual distingue %s sem iniciar análise', async cenario => {
    const nome = `manual-${cenario}.mp4`, caminho = path.join(raiz, nome)
    await writeFile(caminho, 'MP4 SINTÉTICO DESCARTÁVEL')
    const analisar = vi.fn(async () => ({ estado: 'cancelada' as const, mensagem: 'não deve executar' }))
    let permissao: 'manual' | 'allow-all' = 'manual'
    const deps: DependenciasAgir = { ...DEPS, lerPermissao: () => permissao, tempoMaximoAprovacaoMs: cenario === 'expiração' ? 120 : 5000,
      gravarExecucao: async () => undefined, obterContextoTarefaPublicada: async () => ({ textoHash: 'a'.repeat(64), historicoHash: 'b'.repeat(64) }),
      propostasOriginais: { propor: vi.fn(), confirmar: vi.fn(), analisarArquivo: analisar } }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-manual', function: { name: 'ler', arguments: JSON.stringify({ caminho: nome }) } }] } }] })}\n\n`
    stubProvedor([sse, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes(), fluxo = `manual-${cenario}`
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, messages: [{ id: 'tarefa-manual', role: 'user', content: `Analise ${nome}` }] })), res, URL_AGIR, deps)
    try {
      await esperaFio(res, '"type":"approval"')
      const evento = frames(res).find(frame => frame.type === 'approval')!
      const pedido = evento.pedido as { id: string }
      const corpo = approvalBody(res, { fluxo, id: pedido.id, decisao: cenario === 'recusa' ? 'negar' : 'permitir' })
      if (cenario === 'contexto') permissao = 'allow-all'
      if (cenario !== 'expiração') {
        const resposta = fakeRes(); await tratarRotasAgir(fakeReq(corpo), resposta, URL_APROVAR, deps)
        expect(resposta.statusCode).toBe(cenario === 'contexto' ? 409 : 200)
      }
      await fio
      const resultado = frames(res).find(frame => frame.type === 'tool_result' && frame.id === pedido.id)
      expect(resultado).toMatchObject({ ok: false, resumo: expect.stringContaining(cenario === 'recusa' ? 'negou' : cenario === 'expiração' ? 'prazo para aprovação terminou' : 'permissão mudou') })
      const atrasada = fakeRes(); await tratarRotasAgir(fakeReq(corpo), atrasada, URL_APROVAR, deps)
      expect(atrasada.statusCode).toBe(409); expect(atrasada.corpo()).toContain('approval_expired')
      expect(analisar).not.toHaveBeenCalled(); expect(await readFile(caminho, 'utf8')).toBe('MP4 SINTÉTICO DESCARTÁVEL')
    } finally { await fio.catch(() => undefined); await rm(caminho, { force: true }) }
  })

  it('modelo somente texto encerra leitura de imagem uma vez sem repetir ou abrir terminal', async () => {
    const nome = 'foto-text-only.jpg', caminho = path.join(raiz, nome)
    await writeFile(caminho, 'IMAGEM SINTÉTICA')
    const analisar = vi.fn(async () => ({ estado: 'cancelada' as const, mensagem: 'O modelo selecionado declara que não aceita imagens.' }))
    const executar = vi.fn(async () => ({ ok: true, resumo: 'não deveria iniciar' }))
    const deps: DependenciasAgir = { ...DEPS, lerPermissao: () => 'allow-all', obterAlvo: async () => ({ alvo: { ...ALVO, multimodal: { imagem: false } } }),
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), executar }),
      gravarExecucao: async () => undefined, obterContextoTarefaPublicada: async () => ({ textoHash: 'a'.repeat(64), historicoHash: 'b'.repeat(64) }),
      propostasOriginais: { propor: vi.fn(), confirmar: vi.fn(), analisarArquivo: analisar } }
    const pedido = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-imagem', function: { name: 'ler', arguments: JSON.stringify({ caminho: nome }) } }] } }] })}\n\n`
    const chamadas = vi.fn(async () => new Response(pedido, { headers: { 'Content-Type': 'text/event-stream' } }))
    vi.stubGlobal('fetch', chamadas)
    const res = fakeRes()
    try {
      await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'imagem-text-only', messages: [{ id: 'tarefa-text-only', role: 'user', content: `Analise ${nome}` }] })), res, URL_AGIR, deps)
      expect(chamadas).toHaveBeenCalledTimes(1)
      expect(analisar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
      expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', message: expect.stringContaining('não aceita imagens') }))
      expect(await readFile(caminho, 'utf8')).toBe('IMAGEM SINTÉTICA')
    } finally { await rm(caminho, { force: true }) }
  })

  it('falha da fila impede a primeira chamada e não expõe detalhes', async () => {
    const iniciarModelo = vi.fn()
    const deps: DependenciasAgir = { ...DEPS, iniciarModelo, sincronizarPublicacao: async () => { throw new Error('segredo de disco') } }
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'fluxo' }))
    expect(iniciarModelo).not.toHaveBeenCalled()
    expect(res.corpo()).not.toContain('segredo de disco')
  })

  it('publicação ainda pendente após a espera não autoriza a chamada', async () => {
    let consultas = 0
    const iniciarModelo = vi.fn()
    const deps: DependenciasAgir = { ...DEPS, iniciarModelo, sincronizarPublicacao: async () => undefined,
      resolverContexto: (...args) => { if (++consultas > 1) throw Object.assign(new Error('não publicar'), { code: 'session_publication_pending' }); return DEPS.resolverContexto(...args) } }
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'fluxo' }))
    expect(iniciarModelo).not.toHaveBeenCalled()
    expect(res.corpo()).not.toContain('não publicar')
  })

  it('fila que não termina bloqueia após o prazo sem iniciar o modelo', async () => {
    let liberar!: () => void
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const iniciarModelo = vi.fn()
    const deps: DependenciasAgir = { ...DEPS, iniciarModelo, sincronizarPublicacao: async () => { await barreira } }
    const res = fakeRes()
    try {
      await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
      expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'fluxo' }))
      expect(iniciarModelo).not.toHaveBeenCalled()
    } finally { liberar() }
  }, 10_000)

  it('cancelar durante espera da fila termina sem chamada nem reexecução posterior', async () => {
    let liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const entrada = new Promise<void>(resolve => { entrou = resolve })
    const iniciarModelo = vi.fn()
    const deps: DependenciasAgir = { ...DEPS, iniciarModelo, sincronizarPublicacao: async () => { entrou(); await barreira } }
    const res = fakeRes(), fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    await entrada
    const cancelRes = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'sessao-1', sessionId: 'sessao-1', chatId: 'chat-1', ...identity(res) })), cancelRes, URL_CANCEL, deps)
    await fio
    expect(JSON.parse(cancelRes.corpo()).status).toBe('cancelled')
    liberar(); await barreira
    expect(iniciarModelo).not.toHaveBeenCalled()
    expect(frames(res).some(e => e.type === 'done')).toBe(false)
  })

  it('ciclo completo: tool → approval → NEGAR → tool_result "dono negou" → resposta em texto', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const gravarExecucao = vi.fn<NonNullable<DependenciasAgir['gravarExecucao']>>(async () => undefined)
    const fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, { ...DEPS, gravarExecucao })
    await esperaFio(res, '"type":"approval"')
    expect(frames(res)[0]).toMatchObject({ type: 'iteracao', model: 'openai / gpt-fixture' })
    expect(frames(res).map((e) => e.type)).toEqual(['iteracao', 'context_usage', 'context_usage', 'tool', 'approval'])

    const aprovar = fakeRes()
    const corpoNegar = approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'negar' })
    expect(await tratarRotasAgir(fakeReq(corpoNegar), aprovar, URL_APROVAR, DEPS)).toBe(true)
    expect(aprovar.statusCode).toBe(200)

    await fio
    const tipos = frames(res).map((e) => e.type)
    expect(tipos).toEqual(['iteracao', 'context_usage', 'context_usage', 'tool', 'approval', 'tool_result', 'iteracao', 'context_usage', 'chunk', 'context_usage', 'done'])
    const resultado = frames(res).find((evento) => evento.type === 'tool_result') as Record<string, unknown>
    expect(resultado).toMatchObject({ type: 'tool_result', ok: false })
    expect(String(resultado.resumo)).toContain('dono negou')
    const registro = gravarExecucao.mock.calls.at(-1)![0]
    expect(registro.eventos.map(({ tipo }) => tipo)).toEqual(['iteracao', 'chamada', 'aprovacao_solicitada', 'aprovacao_decidida', 'resultado', 'iteracao', 'encerramento'])
    expect(registro.eventos).toContainEqual(expect.objectContaining({ tipo: 'aprovacao_decidida', permitido: false }))
    expect(JSON.stringify(registro.eventos)).not.toContain('ola.txt')
    // nada foi escrito: o executor nem roda (a negação é a resposta ao modelo)
  })

  it('não confirma conclusão quando a gravação do transcript falha', async () => {
    stubProvedor([SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, {
      ...DEPS,
      gravarExecucao: async () => { throw new Error('synthetic disk failure') },
    })
    expect(frames(res).at(-1)).toMatchObject({ type: 'error', code: 'fluxo', message: expect.stringContaining('Não foi possível gravar') })
    expect(frames(res).some(({ type }) => type === 'done')).toBe(false)
    expect(res.corpo()).not.toContain('synthetic disk failure')
  })

  it.each(['prazo', 'contexto'] as const)('encerra a espera de aprovação quando falha por %s', async (caso) => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    let permissao: 'manual' | 'allow-all' = 'manual'
    const deps = { ...DEPS, lerPermissao: () => permissao, tempoMaximoAprovacaoMs: caso === 'prazo' ? 60 : 5000 }
    const fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    const decisao = approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'permitir' })
    const responder = async () => {
      const resposta = fakeRes()
      await tratarRotasAgir(fakeReq(decisao), resposta, URL_APROVAR, deps)
      return resposta
    }
    if (caso === 'contexto') {
      permissao = 'allow-all'
      expect((await responder()).statusCode).toBe(409)
    }
    await fio
    const resultado = frames(res).find(e => e.type === 'tool_result')
    expect(resultado).toMatchObject({ ok: false, resumo: expect.stringContaining(caso === 'prazo' ? 'prazo para aprovação terminou' : 'permissão mudou') })
    const respostaTardia = await responder()
    expect(respostaTardia.statusCode).toBe(409)
    expect(respostaTardia.corpo()).toContain('approval_expired')
  })

  it('permite recuperação automática somente no escopo resolvido pelo servidor', async () => {
    const chamada = { choices: [{ delta: { tool_calls: [{ index: 0, id: 'h1',
      function: { name: 'historico', arguments: '{"acao":"buscar","consulta":"fixture"}' } }] } }] }
    stubProvedor([`data: ${JSON.stringify(chamada)}\n\n`, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const recuperarHistorico = vi.fn(async () => ({ fontes: ['privada'], conteudo: 'PRIVATE_HISTORY_FIXTURE' }))
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, { ...DEPS, recuperarHistorico })
    expect(recuperarHistorico).toHaveBeenCalledTimes(1)
    expect(recuperarHistorico).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'sessao-1', chatId: 'chat-1', raiz }), { acao: 'buscar', valor: 'fixture' })
    expect(frames(res)).toContainEqual(expect.objectContaining({
      type: 'tool_result', ferramenta: 'historico', ok: true,
    }))
    expect(res.corpo()).not.toContain('PRIVATE_HISTORY_FIXTURE')
  })

  it('"Permitir na Sessão" na 1.ª mexida: a 2.ª não faz cartão (Q2a, dentro do fluxo)', async () => {
    stubProvedor([SSE_DUAS_FERRAMENTAS, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const corpoSessao = JSON.stringify({
      mode: 'agent', messages: [{ role: 'user', content: 'crie dois arquivos' }],
      fluxo: 'sessao-2',
      workspace: 'raiz-real',
    })
    const fio = tratarRotasAgir(fakeReq(corpoSessao), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    expect(frames(res).filter((e) => e.type === 'approval')).toHaveLength(1) // só a 1.ª pergunta
    const primeiro = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-2', id: 'c1', decisao: 'sessao', ferramenta: 'criar' })), primeiro, URL_APROVAR, DEPS)
    await esperaFio(res, '"type":"done"')
    await fio

    const tipos = frames(res).map((e) => e.type)
    expect(tipos.filter((t) => t === 'approval')).toHaveLength(1)
    expect(tipos.filter((t) => t === 'tool_result')).toHaveLength(2)
    expect(tipos[tipos.length - 1]).toBe('done')
    expect(concederPermissaoSessao).toHaveBeenCalledWith('sessao-1', raiz, 'criar')
  })

  it('campo de permissão forjado pelo browser é ignorado; o cartão continua obrigatório', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const corpo = JSON.stringify({
      mode: 'agent', messages: [{ role: 'user', content: 'crie o ola.txt' }],
      fluxo: 'sessao-3',
      workspace: '/fora',
      permissoes: ['criar'],
    })
    const fio = tratarRotasAgir(fakeReq(corpo), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    expect(frames(res).map((e) => e.type)).toEqual(['iteracao', 'context_usage', 'context_usage', 'tool', 'approval'])
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-3', id: 'c1', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
    await fio
    expect(concederPermissaoSessao).not.toHaveBeenCalled()
  })

  it('aprovar para fluxo morto → 409 honesto', async () => {
    const res = fakeRes()
    expect(await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fantasma', id: 'c1', decisao: 'permitir', runId: 'nao-existe', generation: 1 })), res, URL_APROVAR, DEPS)).toBe(true)
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.corpo()).message).toContain('expirou')
  })

  it('approval de outra sessão não consome nem executa o cartão', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(PEDIDO_BASE), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    const estranho = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'permitir', sessionId: 'outra-sessao' })), estranho, URL_APROVAR, DEPS)
    expect(estranho.statusCode).toBe(409)
    expect(JSON.parse(estranho.corpo()).message).toContain('não pertence à sessão')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'sessao-1', id: 'c1', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
    await fio
    expect(frames(res).some((evento) => evento.type === 'tool_result' && evento.ok === true)).toBe(false)
  })
})

const URL_CONTINUAR = new URL('http://localhost/api/agir/continuar')
const SSE_BUSCAR = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'b1', function: { name: 'buscar', arguments: '{"padrao":"*.txt"}' } }] } }] })}\n\n`

describe('FATIA 11 — teto e continuar no fio', () => {
  it('teto no fio: pausa com evento `teto` e o "continuar" retoma o mesmo fluxo', async () => {
    stubProvedor([SSE_BUSCAR, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const deps = { ...DEPS, lerTeto: async () => 1 }
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'lista txt' }], fluxo: 'fluxo-teto-1', workspace: 'raiz-real' })
    const res1 = fakeRes()
    expect(await tratarRotasAgir(fakeReq(pedido), res1, URL_AGIR, deps)).toBe(true)
    const f1 = frames(res1)
    expect(f1.map((f) => f.type)).toEqual(['iteracao', 'context_usage', 'context_usage', 'tool', 'tool_result', 'teto'])
    expect(f1.at(-1)).toEqual({ type: 'teto', iteracoes: 1, teto: 1 })

    const res2 = fakeRes()
    expect(await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-teto-1' })), res2, URL_CONTINUAR, deps)).toBe(true)
    const f2 = frames(res2)
    expect(f2[f2.length - 1]).toMatchObject({ type: 'done' })
    expect(f2.some((f) => f.type === 'chunk')).toBe(true)
    expect(f2.some((f) => f.type === 'error')).toBe(false)
  })

  it('continuar sem pausa guardada = 409 honesto (nada para retomar)', async () => {
    const res = fakeRes()
    expect(await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-fantasma' })), res, URL_CONTINUAR, DEPS)).toBe(true)
    expect(res.statusCode).toBe(409)
    expect(JSON.parse(res.corpo()).code).toBe('fluxo')
  })

  it('erro transitório (500) guarda retomada: o "continuar" retoma de onde parou (pós-11)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('erro do provedor', { status: 500 })))
    const deps = { ...DEPS, lerTeto: async () => 3 }
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'lista txt' }], fluxo: 'fluxo-erro-1', workspace: 'raiz-real' })
    const res1 = fakeRes()
    expect(await tratarRotasAgir(fakeReq(pedido), res1, URL_AGIR, deps)).toBe(true)
    const f1 = frames(res1)
    expect(f1.map((f) => f.type)).toEqual(['iteracao', 'context_usage', 'error'])
    expect(f1.at(-1)).toMatchObject({ type: 'error', code: 'http', retomavel: true, iteracoes: 1, teto: 3 })
    // O continuar reabre o MESMO fluxo (agora o provedor responde bem):
    stubProvedor([SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res2 = fakeRes()
    expect(await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-erro-1' })), res2, URL_CONTINUAR, deps)).toBe(true)
    const f2 = frames(res2)
    expect(f2[f2.length - 1]).toMatchObject({ type: 'done' })
    expect(f2.some((f) => f.type === 'error')).toBe(false)
  })

  it('pedido novo no mesmo fluxo descarta a retomada velha', async () => {
    stubProvedor([SSE_BUSCAR, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const deps = { ...DEPS, lerTeto: async () => 1 }
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'lista txt' }], fluxo: 'fluxo-teto-2', workspace: 'raiz-real' })
    const res1 = fakeRes()
    await tratarRotasAgir(fakeReq(pedido), res1, URL_AGIR, deps)
    expect(frames(res1).at(-1)).toMatchObject({ type: 'teto' })
    // Novo pedido no MESMO fluxo: conclui em texto — a retomada morre aqui.
    const res2 = fakeRes()
    await tratarRotasAgir(fakeReq(pedido), res2, URL_AGIR, deps)
    expect(frames(res2).at(-1)).toMatchObject({ type: 'done' })
    const res3 = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-teto-2' })), res3, URL_CONTINUAR, deps)
    expect(res3.statusCode).toBe(409)
  })
})

describe('Fatia 13 — permission level e comando one-shot', () => {
  const identidadeConversa = { sessionId: 'sessao-1', chatId: 'chat-1' }

  it.skipIf(process.platform !== 'linux')('Continue do cartão de timeout retoma a mesma execução one-shot', async () => {
    await registrarModo('agent')
    await tratarRotasAgir(fakeReq(JSON.stringify({ sessionId: 'sessao-1', chatId: 'chat-1', permission: 'allow-all' })), fakeRes(), URL_PERMISSION, DEPS)
    const deps = { ...DEPS, timeoutComandoMs: 60 }
    stubProvedor([SSE_COMANDO("sleep 0.1; printf 'continuacao-f13'"), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ role: 'user', content: 'execute uma espera segura' }], fluxo: 'f13-command-continue' })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"command_waiting"')
    const evento = frames(res).find((item) => item.type === 'command_waiting')
    const continuar = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'f13-command-continue', id: evento?.id, ...identity(res), sessionId: 'sessao-1', chatId: 'chat-1', decisao: 'continuar' })), continuar, URL_COMMAND_WAIT, deps)
    expect(continuar.statusCode).toBe(200)
    await fio
    expect(frames(res).some((item) => item.type === 'tool_result' && item.ok === true)).toBe(true)
    expect(frames(res).at(-1)).toMatchObject({ type: 'done' })
  }, 10_000)

  it('valida a resposta de timeout e rejeita decisões de espera expiradas', async () => {
    const incompleta = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({})), incompleta, URL_COMMAND_WAIT, DEPS)
    expect(incompleta.statusCode).toBe(400)

    const expirada = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'f13-closed', id: 'cmd-timeout', runId: 'run-expirado', sessionId: 'sessao-1', chatId: 'chat-1', generation: 1, decisao: 'continuar' })), expirada, URL_COMMAND_WAIT, DEPS)
    expect(expirada.statusCode).toBe(409)
    expect(JSON.parse(expirada.corpo()).code).toBe('approval_expired')
  })

  it('mantém Manual como padrão seguro e grava a seleção no servidor com escopo de workspace', async () => {
    const semGravador = { ...DEPS, definirPermissao: undefined }
    const indisponivel = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), indisponivel, URL_PERMISSION, semGravador)
    expect(indisponivel.statusCode).toBe(503)

    const permitirTudo = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), permitirTudo, URL_PERMISSION, DEPS)
    expect(permitirTudo.statusCode).toBe(200)
    expect(JSON.parse(permitirTudo.corpo())).toMatchObject({ permission: 'allow-all' })
    expect(DEPS.lerPermissao('sessao-1', 'chat-1', raiz)).toBe('allow-all')
    expect(DEPS.lerPermissao('sessao-1', 'chat-1', '/tmp/outro-workspace')).toBe('manual')

    const voltarManual = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'manual' })), voltarManual, URL_PERMISSION, DEPS)
    expect(JSON.parse(voltarManual.corpo())).toMatchObject({ permission: 'manual' })
    expect(DEPS.lerPermissao('sessao-1', 'chat-1', raiz)).toBe('manual')
  })

  it('Permitir tudo não transforma Perguntar/Planejar em modos de execução', async () => {
    await registrarModo('ask')
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), fakeRes(), URL_PERMISSION, DEPS)
    const alvo = 'f13-ask-must-stay-readonly.txt'
    stubProvedor([SSE_COMANDO(`touch ${alvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, mode: 'agent', messages: [{ role: 'user', content: 'use um comando' }], fluxo: 'f13-ask-readonly' })), res, URL_AGIR, DEPS)

    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(false)
    const resultado = frames(res).find((evento) => evento.type === 'tool_result')
    expect(resultado).toMatchObject({ ok: false })
    expect(String(resultado?.resumo)).toContain('somente leitura')
    await expect(readFile(path.join(raiz, alvo), 'utf8')).rejects.toThrow()
  })

  it('em Manual, pede aprovação individual e a negação não inicia processo nem cria arquivo', async () => {
    await registrarModo('agent')
    const alvo = 'manual-command-nao-executado.txt'
    stubProvedor([SSE_COMANDO(`touch ${alvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'use um comando seguro' }], fluxo: 'f13-manual' })), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(true)

    const negar = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'f13-manual', id: 'cmd1', decisao: 'negar' })), negar, URL_APROVAR, DEPS)
    expect(negar.statusCode).toBe(200)
    await fio
    await expect(readFile(path.join(raiz, alvo), 'utf8')).rejects.toThrow()
  })

  it.skipIf(process.platform !== 'linux')('Allow all suprime prompts individuais inclusive para padrão de alto risco, em fixture isolada', async () => {
    await registrarModo('agent')
    const permissao = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), permissao, URL_PERMISSION, DEPS)
    const fixture = path.join(raiz, 'f13-high-risk-fixture')
    await mkdir(fixture, { recursive: true })
    await writeFile(path.join(fixture, 'keep.txt'), 'fixture segura', 'utf8')

    stubProvedor([SSE_COMANDO('rm -rf ./f13-high-risk-fixture'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'remova somente a fixture temporária de teste' }], fluxo: 'f13-high-risk-all' })), res, URL_AGIR, DEPS)
    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(false)
    expect(frames(res).some((evento) => evento.type === 'tool_result' && evento.ok === true)).toBe(true)
    await expect(readFile(path.join(fixture, 'keep.txt'), 'utf8')).rejects.toThrow()
  })

  it('Manual exige aprovação individual para alto risco mesmo com grant de execução', async () => {
    await registrarModo('agent')
    grantsPorSessao.set('sessao-1', new Set(['executar']))
    const fixture = path.join(raiz, 'f13-high-risk-manual-fixture')
    await mkdir(fixture, { recursive: true })
    await writeFile(path.join(fixture, 'keep.txt'), 'não remover', 'utf8')
    stubProvedor([SSE_COMANDO('rm -rf ./f13-high-risk-manual-fixture'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'remova fixture de teste' }], fluxo: 'f13-high-risk-manual' })), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    expect(frames(res).find((evento) => evento.type === 'approval')).toMatchObject({ allowSession: false })
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'f13-high-risk-manual', id: 'cmd1', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
    await fio
    await expect(readFile(path.join(fixture, 'keep.txt'), 'utf8')).resolves.toBe('não remover')
  })

  it.skipIf(process.platform !== 'linux')('Manual respeita grant de sessão server-side para comandos seguros posteriores', async () => {
    await registrarModo('agent')
    const primeiroAlvo = 'f13-session-grant-first.txt'
    stubProvedor([SSE_COMANDO(`touch ${primeiroAlvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const primeiro = fakeRes()
    const primeiroFio = tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'crie fixture segura' }], fluxo: 'f13-grant-first' })), primeiro, URL_AGIR, DEPS)
    await esperaFio(primeiro, '"type":"approval"')
    expect(frames(primeiro).find((evento) => evento.type === 'approval')).toMatchObject({ allowSession: true })
    await tratarRotasAgir(fakeReq(approvalBody(primeiro, { fluxo: 'f13-grant-first', id: 'cmd1', decisao: 'sessao' })), fakeRes(), URL_APROVAR, DEPS)
    await primeiroFio
    expect(concederPermissaoSessao).toHaveBeenCalledWith('sessao-1', raiz, 'executar')

    const segundoAlvo = 'f13-session-grant-second.txt'
    stubProvedor([SSE_COMANDO(`touch ${segundoAlvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const segundo = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'crie outra fixture segura' }], fluxo: 'f13-grant-second' })), segundo, URL_AGIR, DEPS)
    expect(frames(segundo).some((evento) => evento.type === 'approval')).toBe(false)
    await expect(readFile(path.join(raiz, segundoAlvo), 'utf8')).resolves.toBe('')
  })

  it.skipIf(process.platform !== 'linux')('Allow all explícito omite approval individual e executa só dentro do workspace ativo', async () => {
    await registrarModo('agent')
    const permissao = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), permissao, URL_PERMISSION, DEPS)
    expect(permissao.statusCode).toBe(200)

    const alvo = 'allow-all-command-fixture.txt'
    stubProvedor([SSE_COMANDO(`touch ${alvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'use um comando seguro' }], fluxo: 'f13-allow-all' })), res, URL_AGIR, DEPS)
    await fio

    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(false)
    expect(frames(res).some((evento) => evento.type === 'tool_result' && evento.ok === true)).toBe(true)
    await expect(readFile(path.join(raiz, alvo), 'utf8')).resolves.toBe('')
  })

  it.skipIf(process.platform !== 'linux')('revogar Allow all para Manual cancela a execução one-shot em curso', async () => {
    await registrarModo('agent')
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'allow-all' })), fakeRes(), URL_PERMISSION, DEPS)
    const alvo = 'f13-revoked-must-not-exist.txt'
    stubProvedor([SSE_COMANDO(`sleep 0.3; printf 'iniciado'; sleep 2; touch ${alvo}`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, messages: [{ role: 'user', content: 'execute a fixture' }], fluxo: 'f13-revoke-active' })), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"tool_progress"')

    const revogar = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...identidadeConversa, permission: 'manual' })), revogar, URL_PERMISSION, DEPS)
    expect(revogar.statusCode).toBe(200)
    await fio
    await expect(readFile(path.join(raiz, alvo), 'utf8')).rejects.toThrow()
  })
})

const SSE_EXCLUIR = (arquivo: string, id = 'x1'): string =>
  `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id, function: { name: 'excluir', arguments: JSON.stringify({ caminho: arquivo }) } }] } }] })}\n\n`

describe('F2 — excluir pede confirmação e move para a lixeira do SO (restaurado: DEBT-24/D128)', () => {
  // REGISTRO: este teste abençoava a REGRESSÃO. Ele afirmava `previa` com
  // "exclusão não está disponível" e `tool_result` com "Exclusão bloqueada"
  // porque `discos.ts` tinha um executor stub e `lixeira.ts` tinha o corpo
  // removido (`f850fc5`). Isso contradizia o E2E `excluir_fatia12.spec.ts`,
  // que sempre afirmou exclusão REAL, e feria D79 (teste não pode passar a
  // abençoar comportamento quebrado). Com a capacidade restaurada pela
  // MICRO-FATIA DELETE, as asserções voltam ao comportamento homologado em
  // D97 — a contradição se resolve pela restauração, não por máscara.
  it('previa mostra o alvo real; permitir move para a lixeira; a origem some e o conteúdo fica restaurável', async () => {
    const xdg = await mkdtemp(path.join(tmpdir(), 'agir-f2-xdg-'))
    const anterior = process.env.XDG_DATA_HOME
    process.env.XDG_DATA_HOME = xdg
    try {
      await writeFile(path.join(raiz, 'alvo-f2.txt'), 'fixture sanitizada', 'utf8')
      stubProvedor([SSE_EXCLUIR('alvo-f2.txt'), SSE_TOOL_DEPOIS_DE_RESULTADO])
      const res = fakeRes()
      const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'apague o alvo-f2.txt' }], fluxo: 'fluxo-f2', workspace: 'raiz-real' })
      const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
      await esperaFio(res, '"type":"approval"')
      const cartao = frames(res).find((e) => e.type === 'approval') as Record<string, unknown>
      // RF12-6: o cartão apresenta O ALVO — nome, tamanho e começo do conteúdo.
      expect(String(cartao.previa)).toContain(`Arquivo "${path.join(raiz, 'alvo-f2.txt')}"`)
      expect(String(cartao.previa)).toContain('fixture sanitizada')
      const aprovar = fakeRes()
      expect(await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'fluxo-f2', id: 'x1', decisao: 'permitir' })), aprovar, URL_APROVAR, DEPS)).toBe(true)
      expect(aprovar.statusCode).toBe(200)
      await fio
      const resultado = frames(res).find((e) => e.type === 'tool_result') as Record<string, unknown>
      expect(resultado).toMatchObject({ ok: true })
      expect(String(resultado.resumo)).toContain('movido para a lixeira')
      expect(String(resultado.resumo)).toContain('lixeira do sistema')
      // Some da origem (o resultado é comunicado ao agente E aconteceu de fato).
      await expect(readFile(path.join(raiz, 'alvo-f2.txt'), 'utf8')).rejects.toThrow()
      // RNF12-1: foi para a LIXEIRA, inteiro, com bilhete de restauração.
      expect(await readFile(path.join(xdg, 'Trash', 'files', 'alvo-f2.txt'), 'utf8')).toBe('fixture sanitizada')
      const bilhete = await readFile(path.join(xdg, 'Trash', 'info', 'alvo-f2.txt.trashinfo'), 'utf8')
      expect(bilhete).toContain('[Trash Info]')
      expect(bilhete).toMatch(/DeletionDate=\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    } finally {
      if (anterior === undefined) delete process.env.XDG_DATA_HOME
      else process.env.XDG_DATA_HOME = anterior
      await rm(xdg, { recursive: true, force: true })
    }
  })

  it('recusa do dono: nada é lido, movido ou removido (RF12-3)', async () => {
    const xdg = await mkdtemp(path.join(tmpdir(), 'agir-f2-negar-'))
    const anterior = process.env.XDG_DATA_HOME
    process.env.XDG_DATA_HOME = xdg
    try {
      await writeFile(path.join(raiz, 'alvo-f2-negado.txt'), 'fiquei', 'utf8')
      stubProvedor([SSE_EXCLUIR('alvo-f2-negado.txt', 'x1n'), SSE_TOOL_DEPOIS_DE_RESULTADO])
      const res = fakeRes()
      const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'apague o alvo-f2-negado.txt' }], fluxo: 'fluxo-f2-negar', workspace: 'raiz-real' })
      const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
      await esperaFio(res, '"type":"approval"')
      await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'fluxo-f2-negar', id: 'x1n', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
      await fio
      const resultado = frames(res).find((e) => e.type === 'tool_result') as Record<string, unknown>
      expect(resultado).toMatchObject({ ok: false })
      expect(String(resultado.resumo)).toContain('dono negou')
      expect(String(resultado.resumo)).toContain('nada sumiu')
      expect(await readFile(path.join(raiz, 'alvo-f2-negado.txt'), 'utf8')).toBe('fiquei')
      await expect(readFile(path.join(xdg, 'Trash', 'files', 'alvo-f2-negado.txt'), 'utf8')).rejects.toThrow()
    } finally {
      if (anterior === undefined) delete process.env.XDG_DATA_HOME
      else process.env.XDG_DATA_HOME = anterior
      await rm(xdg, { recursive: true, force: true })
    }
  })

  it('"Permitir na Sessão" para excluir → 400 honesto, e o fio continua esperando (RF12-3)', async () => {
    await writeFile(path.join(raiz, 'alvo-12b.txt'), 'b', 'utf8')
    stubProvedor([SSE_EXCLUIR('alvo-12b.txt', 'x2'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'apague o alvo-12b.txt' }], fluxo: 'fluxo-12b', workspace: 'raiz-real' })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    const tentativa = fakeRes()
    expect(await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'fluxo-12b', id: 'x2', decisao: 'sessao', ferramenta: 'excluir' })), tentativa, URL_APROVAR, DEPS)).toBe(true)
    expect(tentativa.statusCode).toBe(400)
    expect(JSON.parse(tentativa.corpo()).message).toContain('sempre pergunta')
    // o fio segue pendente: negar termina limpo e nada some
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'fluxo-12b', id: 'x2', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
    await fio
    const resultado = frames(res).find((e) => e.type === 'tool_result') as Record<string, unknown>
    expect(String(resultado.resumo)).toContain('dono negou')
    expect(String(resultado.resumo)).toContain('nada sumiu')
    expect(await readFile(path.join(raiz, 'alvo-12b.txt'), 'utf8')).toBe('b')
  })

  it("permissoes:['excluir'] no pedido NÃO auto-libera — o cartão aparece igual (RF12-3)", async () => {
    await writeFile(path.join(raiz, 'alvo-12c.txt'), 'c', 'utf8')
    stubProvedor([SSE_EXCLUIR('alvo-12c.txt', 'x3'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'apague o alvo-12c.txt' }], fluxo: 'fluxo-12c', workspace: 'raiz-real', permissoes: ['excluir'] })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"') // perguntou mesmo com "sessão liberada"
    expect(frames(res).some((e) => e.type === 'approval')).toBe(true)
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'fluxo-12c', id: 'x3', decisao: 'negar' })), fakeRes(), URL_APROVAR, DEPS)
    await fio
    expect(await readFile(path.join(raiz, 'alvo-12c.txt'), 'utf8')).toBe('c')
  })
})

describe('F3 — cancelamento terminal e claims de geração', () => {
  it('Parar aguarda mutação já iniciada e não confirma antes da publicação', async () => {
    await registrarModo('agent')
    await concederTudo()
    stubProvedor([SSE_TOOL.replace('ola.txt', 'f3-cancel-race.txt'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    let avisarInicio!: () => void
    let liberarCommit!: () => void
    const inicio = new Promise<void>((resolve) => { avisarInicio = resolve })
    const barreiraCommit = new Promise<void>((resolve) => { liberarCommit = resolve })
    const deps = {
      ...DEPS,
      criarExecutores: (raizExecucao: string): ExecutoresDisco => {
        const base = criarExecutoresReais(raizExecucao)
        return {
          ...base,
          criar: async (pedido) => {
            avisarInicio()
            await barreiraCommit
            return base.criar(pedido)
          },
        }
      },
    }
    const res = fakeRes()
    const fluxo = 'f3-cancel-race'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ messages: [{ role: 'user', content: 'crie arquivo' }], fluxo })), res, URL_AGIR, deps)
    await inicio

    const cancelRes = fakeRes()
    const cancelBody = JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', ...identity(res) })
    const cancelRequest = tratarRotasAgir(fakeReq(cancelBody), cancelRes, URL_CANCEL, deps)
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(cancelRes.ended).toBe(false)
    await expect(readFile(path.join(raiz, 'f3-cancel-race.txt'), 'utf8')).rejects.toThrow()

    liberarCommit()
    await cancelRequest
    await fio
    expect(JSON.parse(cancelRes.corpo())).toMatchObject({ status: 'cancelled_with_effects' })
    await expect(readFile(path.join(raiz, 'f3-cancel-race.txt'), 'utf8')).resolves.toBe('oi')
    expect(frames(res).some((evento) => evento.type === 'tool_result' && evento.ok === true)).toBe(true)
  })

  it('Parar durante approval invalida o cartão; approval tardio não executa', async () => {
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'crie ola.txt' }], fluxo: 'f3-cancel-aproval' })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    const id = identity(res)
    expect(id.runId).toBeTruthy()
    expect(id.generation).toBe(1)

    const cancelRes = fakeRes()
    const cancelBody = JSON.stringify({ fluxo: 'f3-cancel-aproval', sessionId: 'sessao-1', chatId: 'chat-1', ...id })
    await tratarRotasAgir(fakeReq(cancelBody), cancelRes, URL_CANCEL, DEPS)
    expect(cancelRes.statusCode).toBe(200)
    expect(JSON.parse(cancelRes.corpo())).toMatchObject({ status: 'cancelled', ...id })
    await fio

    const atraso = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: 'f3-cancel-aproval', id: 'c1', decisao: 'permitir' })), atraso, URL_APROVAR, DEPS)
    expect(atraso.statusCode).toBe(409)
    expect(JSON.parse(atraso.corpo()).code).toBe('approval_expired')
    expect(frames(res).some((evento) => evento.type === 'tool_result')).toBe(false)
    await expect(readFile(path.join(raiz, 'ola.txt'), 'utf8')).rejects.toThrow()

    const repetido = fakeRes()
    await tratarRotasAgir(fakeReq(cancelBody), repetido, URL_CANCEL, DEPS)
    expect(JSON.parse(repetido.corpo())).toMatchObject({ status: 'already_terminal', ...id })
  })

  it('uma aprovação é consumida uma vez; duplicata não dispara outro efeito', async () => {
    stubProvedor([SSE_TOOL.replace('ola.txt', 'f3-uma-vez.txt'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'crie f3-uma-vez.txt' }], fluxo: 'f3-approval-once' })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"')
    const body = approvalBody(res, { fluxo: 'f3-approval-once', id: 'c1', decisao: 'permitir' })
    const primeira = fakeRes()
    await tratarRotasAgir(fakeReq(body), primeira, URL_APROVAR, DEPS)
    expect(primeira.statusCode).toBe(200)
    const duplicada = fakeRes()
    await tratarRotasAgir(fakeReq(body), duplicada, URL_APROVAR, DEPS)
    expect(duplicada.statusCode).toBe(409)
    await fio
    const resultados = frames(res).filter((evento) => evento.type === 'tool_result')
    expect(resultados).toHaveLength(1)
    expect(resultados[0]).toMatchObject({ type: 'tool_result', id: 'c1', ok: true })
    await expect(readFile(path.join(raiz, 'f3-uma-vez.txt'), 'utf8')).resolves.toBe('oi')
  })

  it('duas continuations concorrentes fazem claim único', async () => {
    stubProvedor([SSE_BUSCAR, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const deps = { ...DEPS, lerTeto: async () => 1 }
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'busque txt' }], fluxo: 'f3-continue-once' })
    const pausa = fakeRes()
    await tratarRotasAgir(fakeReq(pedido), pausa, URL_AGIR, deps)
    expect(frames(pausa).at(-1)).toMatchObject({ type: 'teto' })

    const corpo = JSON.stringify({ fluxo: 'f3-continue-once', sessionId: 'sessao-1', chatId: 'chat-1' })
    const a = fakeRes()
    const b = fakeRes()
    const resultados = await Promise.all([
      tratarRotasAgir(fakeReq(corpo), a, URL_CONTINUAR, deps),
      tratarRotasAgir(fakeReq(corpo), b, URL_CONTINUAR, deps),
    ])
    expect(resultados).toEqual([true, true])
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409])
    const negada = a.statusCode === 409 ? a : b
    expect(JSON.parse(negada.corpo()).code).toBe('already_running')
  })
})

describe('F5-A — política de modo imposta pelo servidor', () => {
  it('o campo mode do pedido de execução não escolhe o modo efetivo', async () => {
    await registrarModo('ask')
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    // Payload adulterado pede Agent; o modo separado e registrado no servidor é Perguntar.
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'crie f5-modo-spoof.txt' }], fluxo: 'f5-mode-spoof' })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"tool_result"')
    const eventos = frames(res)
    expect(eventos.some((evento) => evento.type === 'approval')).toBe(false)
    expect(String((eventos.find((evento) => evento.type === 'tool_result') as Record<string, unknown>).resumo)).toContain('somente leitura')
    await fio
    await expect(readFile(path.join(raiz, 'f5-modo-spoof.txt'), 'utf8')).rejects.toThrow()
  })

  it.each(['ask', 'plan'] as const)('%s bloqueia criação/escrita mesmo com tool-call', async (mode) => {
    await registrarModo(mode)
    stubProvedor([SSE_TOOL, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'crie f5-modo.txt' }], fluxo: `f5-${mode}-write` })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"tool_result"')
    const eventos = frames(res)
    expect(eventos.some((evento) => evento.type === 'approval')).toBe(false)
    expect(String((eventos.find((evento) => evento.type === 'tool_result') as Record<string, unknown>).resumo)).toContain('somente leitura')
    await fio
    await expect(readFile(path.join(raiz, 'f5-modo.txt'), 'utf8')).rejects.toThrow()
  })

  it('Continuar preserva o snapshot Planejar da execução pausada', async () => {
    await registrarModo('plan')
    stubProvedor([SSE_BUSCAR, SSE_TOOL.replace('ola.txt', 'f5-continued.txt'), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const deps = { ...DEPS, lerTeto: async () => 1 }
    const pausa = fakeRes()
    const pedido = JSON.stringify({ mode: 'agent', messages: [{ role: 'user', content: 'pesquise e depois crie' }], fluxo: 'f5-plan-continue' })
    await tratarRotasAgir(fakeReq(pedido), pausa, URL_AGIR, deps)
    expect(frames(pausa).at(-1)).toMatchObject({ type: 'teto' })

    const continuação = fakeRes()
    const body = JSON.stringify({ fluxo: 'f5-plan-continue', sessionId: 'sessao-1', chatId: 'chat-1' })
    await tratarRotasAgir(fakeReq(body), continuação, URL_CONTINUAR, deps)
    const eventos = frames(continuação)
    expect(eventos.some((evento) => evento.type === 'approval')).toBe(false)
    expect(String((eventos.find((evento) => evento.type === 'tool_result') as Record<string, unknown>).resumo)).toContain('Bloqueado pelo modo Planejar')
    await expect(readFile(path.join(raiz, 'f5-continued.txt'), 'utf8')).rejects.toThrow()
  })

  it.each(['agent', 'edit'] as const)('%s não pede confirmação repetida para criar autorizado pelo modo (allow-all)', async (mode) => {
    await registrarModo(mode)
    // Define permissão allow-all para testar o bypass D121 revisado
    await DEPS.definirPermissao('sessao-1', 'chat-1', raiz, 'allow-all')
    stubProvedor([SSE_TOOL.replace('ola.txt', `f5-${mode}.txt`), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'ask', messages: [{ role: 'user', content: 'crie arquivo' }], fluxo: `f5-${mode}-no-prompt` })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"done"')
    await fio
    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(false)
    await expect(readFile(path.join(raiz, `f5-${mode}.txt`), 'utf8')).resolves.toBe('oi')
  })

  it.each(['agent', 'edit'] as const)('%s pede confirmação para criar em Manual', async (mode) => {
    await registrarModo(mode)
    // Define permissão manual (padrão) para testar que o bypass D121 não se aplica
    await DEPS.definirPermissao('sessao-1', 'chat-1', raiz, 'manual')
    // Primeiro o modelo pede aprovação, depois executa a ferramenta
    const SSE_APROVACAO = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'c1', function: { name: 'criar', arguments: JSON.stringify({ caminho: `f5-${mode}-manual.txt`, conteudo: 'oi' }) } }] } }] })}\n\n`
    const SSE_APROVACAO_DEPOIS = `data: ${JSON.stringify({ choices: [{ delta: { content: 'Pronto, criei.' } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}\n\n`
    stubProvedor([SSE_APROVACAO, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'ask', messages: [{ role: 'user', content: 'crie arquivo' }], fluxo: `f5-${mode}-manual-prompt` })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"approval"', 200)
    expect(frames(res).some((evento) => evento.type === 'approval')).toBe(true)
    // Aprovar e conferir que o arquivo foi criado
    const approvalEvent = frames(res).find((evento) => evento.type === 'approval')
    const approvalRes = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo: `f5-${mode}-manual-prompt`, id: (approvalEvent as { pedido?: { id?: string } } | undefined)?.pedido?.id, decisao: 'permitir' })), approvalRes, URL_APROVAR, DEPS)
    await fio
    await expect(readFile(path.join(raiz, `f5-${mode}-manual.txt`), 'utf8')).resolves.toBe('oi')
  })

  it.each(['agent', 'edit'] as const)('%s não pede confirmação repetida para escrever após leitura (allow-all)', async (mode) => {
    await registrarModo(mode)
    // Define permissão allow-all para testar o bypass D121 revisado
    await DEPS.definirPermissao('sessao-1', 'chat-1', raiz, 'allow-all')
    await writeFile(path.join(raiz, 'f5-edit.txt'), 'antes', 'utf8')
    stubProvedor([SSE_LER_F5, SSE_ESCREVER_F5, SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const pedido = JSON.stringify({ mode: 'ask', messages: [{ role: 'user', content: 'leia e edite o arquivo' }], fluxo: `f5-${mode}-edit-no-prompt` })
    const fio = tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, DEPS)
    await esperaFio(res, '"type":"done"')
    await fio
    const eventos = frames(res)
    expect(eventos.some((evento) => evento.type === 'approval')).toBe(false)
    expect(eventos.filter((evento) => evento.type === 'tool_result' && evento.ok === true)).toHaveLength(2)
    await expect(readFile(path.join(raiz, 'f5-edit.txt'), 'utf8')).resolves.toBe('depois')
  })
})


describe('DELETE — reconfirmação e cancelamento com disco isolado', () => {
  it('exceção inesperada depois de efeito em executor iniciado mantém ACK conservador', async()=>{
    const origem=path.join(raiz,'excecao-cancelar.txt'),destino=origem+'.movido';await writeFile(origem,'PRESERVADO')
    let avisar!:()=>void,liberar!:()=>void
    const inicio=new Promise<void>(r=>{avisar=r}),barreira=new Promise<void>(r=>{liberar=r})
    const deps={...DEPS,criarExecutores:(r:string)=>({...DEPS.criarExecutores(r),excluir:async()=>{avisar();await barreira;await rename(origem,destino);throw new Error('falha inesperada depois do efeito')}})}
    stubProvedor([SSE_EXCLUIR(origem)])
    const fluxo='excecao-cancelar',res=fakeRes()
    const fio=tratarRotasAgir(fakeReq(JSON.stringify({fluxo,messages:[{role:'user',content:'teste controlado'}]})),res,URL_AGIR,deps)
    await esperaFio(res,'"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res,{fluxo,id:'x1',decisao:'permitir'})),fakeRes(),URL_APROVAR,deps)
    await inicio
    const ack=fakeRes(),cancelar=tratarRotasAgir(fakeReq(approvalBody(res,{fluxo})),ack,URL_CANCEL,deps)
    liberar();await cancelar;await fio
    expect(JSON.parse(ack.corpo())).toMatchObject({status:'cancelled_with_effects'})
    expect(await readFile(destino,'utf8')).toBe('PRESERVADO')
    expect(frames(res)).toContainEqual(expect.objectContaining({type:'tool_result',ok:false,efeitoIniciado:true}))
  })
  it('trocar o alvo abre outro cartão e aprovação antiga não autoriza o substituto', async () => {
    const nome = 'reconfirmar.txt'
    const origem = path.join(raiz, nome)
    const trash = path.join(raiz, 'trash-reconfirmar')
    const deps = { ...DEPS, criarExecutores: (r: string) => criarExecutoresReais(r, { plataforma: 'linux', pastaTrash: trash }) }
    await writeFile(origem, 'VERSAO-A')
    stubProvedor([SSE_EXCLUIR(nome), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fluxo = 'delete-reconfirmar'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ messages: [{ role: 'user', content: 'excluir' }], fluxo })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    expect(res.corpo()).toContain('VERSAO-A')
    await rename(origem, origem + '.original')
    await writeFile(origem, 'VERSAO-B')
    const antigo = approvalBody(res, { fluxo, id: 'x1', decisao: 'permitir' })
    await tratarRotasAgir(fakeReq(antigo), fakeRes(), URL_APROVAR, deps)
    // Esperar o segundo approval, não só o anúncio do novo cartão.
    for (let n = 0; n < 100 && frames(res).filter((e) => e.type === 'approval').length < 2; n++) await new Promise((resolve) => setTimeout(resolve, 10))
    const cartoes = frames(res).filter((e) => e.type === 'approval')
    expect(cartoes).toHaveLength(2)
    const novoPedido = cartoes[1].pedido as { id: string }
    expect(novoPedido.id).not.toBe('x1')
    expect(String(cartoes[1].previa)).toContain('VERSAO-B')
    expect(await readFile(origem, 'utf8')).toBe('VERSAO-B')
    const duplicado = fakeRes()
    await tratarRotasAgir(fakeReq(antigo), duplicado, URL_APROVAR, deps)
    expect(duplicado.statusCode).toBe(409)
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: novoPedido.id, decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(await readFile(path.join(trash, 'files', nome), 'utf8')).toBe('VERSAO-B')
    expect(await readFile(origem + '.original', 'utf8')).toBe('VERSAO-A')
    expect(frames(res).filter((e) => e.type === 'tool_result').at(-1)).toMatchObject({ id: novoPedido.id, ok: true })
  })

  it.each(['movido', 'recusado', 'parcial'] as const)('Parar aguarda excluir em andamento e preserva efeito incerto: %s', async (desfecho) => {
    const nome = 'cancel-delete-' + desfecho + '.txt'
    const origem = path.join(raiz, nome)
    const trash = path.join(raiz, 'trash-cancel-' + desfecho)
    await writeFile(origem, 'CONTEUDO')
    let avisar!: () => void
    let liberar!: () => void
    const inicio = new Promise<void>((resolve) => { avisar = resolve })
    const barreira = new Promise<void>((resolve) => { liberar = resolve })
    const deps = { ...DEPS, criarExecutores: (r: string) => criarExecutoresReais(r, {
      plataforma: 'linux', pastaTrash: trash,
      operacoes: {
        rename: async (a, b) => {
          avisar()
          await barreira
          if (desfecho === 'recusado') throw Object.assign(new Error('sem permissão'), { code: 'EPERM' })
          await rename(a, b)
        },
        ...(desfecho === 'parcial' ? { lstat: async () => { throw new Error('falha de conferência') } } : {}),
      },
    }) }
    stubProvedor([SSE_EXCLUIR(nome), SSE_TOOL_DEPOIS_DE_RESULTADO])
    const res = fakeRes()
    const fluxo = 'cancel-delete-' + desfecho
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ messages: [{ role: 'user', content: 'excluir' }], fluxo })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'x1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await inicio
    const cancelRes = fakeRes()
    const cancel = tratarRotasAgir(fakeReq(approvalBody(res, { fluxo })), cancelRes, URL_CANCEL, deps)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(cancelRes.ended).toBe(false)
    liberar()
    await cancel
    await fio
    // Após invocar rename, até EPERM conserva efeito incerto: a falha não
    // comprova genericamente que o sistema não moveu o item.
    expect(JSON.parse(cancelRes.corpo()).status).toBe('cancelled_with_effects')
    const resultado = frames(res).find((e) => e.type === 'tool_result')
    expect(resultado).toMatchObject({ ok: desfecho === 'movido' })
    if (desfecho !== 'movido') expect(resultado).toMatchObject({ efeitoIniciado: true })
    if (desfecho === 'recusado') expect(await readFile(origem, 'utf8')).toBe('CONTEUDO')
    else {
      expect(await readFile(path.join(trash, 'files', nome), 'utf8')).toBe('CONTEUDO')
      await expect(readFile(origem)).rejects.toThrow()
      if (desfecho === 'parcial') expect(resultado).toMatchObject({ efeitoIniciado: true })
    }
  })
})

describe('MM-I — aprovação individual de anexos em Chat sem pasta', () => {
  const pedidoSse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'anexo-1', function: { name: 'anexos', arguments: JSON.stringify({ acao: 'ler', artifactId: 'fonte' }) } }] } }] })}\n\n`
  const corpo = (fluxo: string) => JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ role: 'user', content: 'leia o anexo' }] })
  const criarDeps = (obterAlvo: ObterAlvo, executar: () => Promise<{ ok: boolean; resumo: string; conteudo: string }>): DependenciasAgir => ({
    ...DEPS, obterAlvo,
    resolverContexto: () => ({ ok: true as const, raiz: null, permissoes: [] }),
    prepararInspecaoAnexos: async () => ({ previa: 'Enviar texto privado do arquivo teste.txt.', executar }),
  })
  it('modelo recebe instrução de espera como texto e pode responder sem usar ferramentas', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar)
    const preparar = vi.fn(deps.prepararInspecaoAnexos!)
    deps.prepararInspecaoAnexos = preparar
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    const pedido = JSON.stringify({ fluxo: 'espera-anexos', sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ role: 'user', content: 'Aguarde instruções.' }] })
    await tratarRotasAgir(fakeReq(pedido), res, URL_AGIR, deps)
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(corpos).toHaveLength(1)
    expect(JSON.parse(corpos[0]).messages.at(-1).content).toBe('Aguarde instruções.')
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
  })
  it.each(['Pode esperar um pouco.', 'Quanto é dois mais dois?', 'Guarde isso para depois.'])('somente guardar bloqueia pedido indevido do modelo sem listar ou inspecionar: %s', async texto => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar), preparar = vi.fn(deps.prepararInspecaoAnexos!)
    deps.prepararInspecaoAnexos = preparar
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: `guardar-${texto}`, sessionId: 'sessao-1', chatId: 'chat-1', somenteGuardarAnexos: true, messages: [{ role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(JSON.parse(corpos[0]).tools).toEqual([])
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('apenas guardados') }))
  })
  it('visão confirmada também rejeita ferramenta genérica indevida em projeto', async () => {
    const lerArquivo = vi.fn(async () => ({ ok: true, resumo: 'não deveria ler', conteudo: 'SEGREDO FIXTURE' }))
    const fonte = (a: AlvoConversa) => construirProvaVisao(a, { configuracao: 'teste', api: 'teste' }, new Date(Date.now() - 1000).toISOString())
    const texto = 'Descreva a imagem.', messageId = 'mensagem-visao', proposta = proporVisao(ALVO, fonte, messageId, texto)
    expect(proposta).toBeTruthy()
    const imagem = PNG.sync.write(new PNG({ width: 1, height: 1 })), sha256 = createHash('sha256').update(imagem).digest('hex')
    const carregar = vi.fn(async () => ({ bytes: imagem, sha256 }))
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, lerModo: () => 'ask', fonteVisao: fonte, lerImagemVisao: carregar,
      gravarExecucao: async () => undefined,
      obterMetadadosPlanoPublicado: async () => ({ textoHash: createHash('sha256').update(texto).digest('hex'), historicoHash: 'a'.repeat(64),
        itens: [{ messageId, artifactId: 'imagem', nome: 'imagem.png', formato: 'png', bytes: imagem.length, sha256 }] }),
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), ler: lerArquivo }) }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-visao', function: { name: 'ler', arguments: '{"caminho":"uploads/privado.txt"}' } }] } }] })}\n\n`
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body)); return new Response(sse, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'visao-guardada', vision: { proposta: proposta!.proposta, messageId, artifactIds: ['imagem'] }, messages: [{ id: messageId, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(carregar).toHaveBeenCalledTimes(1)
    expect(JSON.parse(corpos[0]).tools).toEqual([])
    expect(lerArquivo).not.toHaveBeenCalled()
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('não autoriza ferramentas') }))
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it.each(['ler', 'buscar', 'executar'] as const)('somente guardar também bloqueia %s em workspace sem confiar no catálogo', async ferramenta => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'não deveria ler', conteudo: 'SEGREDO FIXTURE' }))
    const preparar = vi.fn(async () => ({ previa: 'privado', executar }))
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, prepararInspecaoAnexos: preparar,
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), ler: executar, buscar: executar, executar }) }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'indevida', function: { name: ferramenta, arguments: JSON.stringify({ caminho: 'uploads/privado.txt', padrao: '*', comando: 'cat uploads/privado.txt' }) } }] } }] })}\n\n`
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? sse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    // O servidor não confia no cliente para duplicar a restrição somenteTexto.
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: `guardar-workspace-${ferramenta}`, somenteGuardarAnexos: true, somenteTexto: false, messages: [{ role: 'user', content: 'Uma pergunta sem uso do arquivo.' }] })), res, URL_AGIR, deps)
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(corpos[0]).tools).toEqual([])
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('somente com o texto') }))
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it.each(['anexos', 'ler', 'executar'] as const)('só texto bloqueia %s em workspace mesmo se o provedor a solicitar', async ferramenta => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'não deveria ler', conteudo: 'SEGREDO FIXTURE' }))
    const preparar = vi.fn(async () => ({ previa: 'privado', executar }))
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, prepararInspecaoAnexos: preparar,
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), ler: executar, executar }) }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'indevida', function: { name: ferramenta, arguments: JSON.stringify({ acao: 'ler', artifactId: 'fonte', caminho: 'uploads/privado.txt', comando: 'cat uploads/privado.txt' }) } }] } }] })}\n\n`
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? sse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: `texto-${ferramenta}`, somenteGuardarAnexos: true, somenteTexto: true, messages: [{ role: 'user', content: 'Continue apenas com texto.' }] })), res, URL_AGIR, deps)
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(corpos[0]).tools).toEqual([])
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('somente com o texto') }))
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it.each(['ler', 'executar'] as const)('opção mediada bloqueia %s genérica em workspace', async ferramenta => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'não deveria ler', conteudo: 'SEGREDO FIXTURE' }))
    const preparar = vi.fn(async () => ({ previa: 'privado', executar }))
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, prepararInspecaoAnexos: preparar,
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), ler: executar, executar }) }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'indevida', function: { name: ferramenta, arguments: JSON.stringify({ caminho: 'uploads/privado.txt', comando: 'cat uploads/privado.txt' }) } }] } }] })}\n\n`
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? sse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: `mediada-${ferramenta}`, somenteFerramentaAnexos: true, messages: [{ role: 'user', content: 'Analise o anexo.' }] })), res, URL_AGIR, deps)
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(corpos[0]).tools.map((tool: { function: { name: string } }) => tool.function.name)).toEqual(['anexos'])
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('apenas a ferramenta mediada') }))
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it('continuação da opção mediada não habilita leitura genérica', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'não deveria ler', conteudo: 'SEGREDO FIXTURE' }))
    const preparar = vi.fn(async () => ({ previa: 'privado', executar }))
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, lerTeto: async () => 1, prepararInspecaoAnexos: preparar,
      criarExecutores: r => ({ ...criarExecutoresReais(r, { plataforma: 'linux' }), ler: executar }) }
    const sse = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-indevido', function: { name: 'ler', arguments: '{"caminho":"uploads/privado.txt"}' } }] } }] })}\n\n`
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body)); return new Response(sse, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const fluxo = 'mediada-continuidade', primeiro = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, somenteFerramentaAnexos: true, messages: [{ role: 'user', content: 'Analise o anexo.' }] })), primeiro, URL_AGIR, deps)
    expect(frames(primeiro).at(-1)).toMatchObject({ type: 'teto' })
    const continuacao = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, somenteFerramentaAnexos: false })), continuacao, URL_CONTINUAR, deps)
    expect(continuacao.statusCode).toBe(200)
    expect(corpos.map(c => JSON.parse(c).tools.map((tool: { function: { name: string } }) => tool.function.name))).toEqual([['anexos'], ['anexos']])
    expect(frames(continuacao)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining('apenas a ferramenta mediada') }))
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it.each([false, true])('continuar preserva a restrição: somenteTexto=%s', async somenteTexto => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = { ...criarDeps(alvoOk, executar), lerTeto: async () => 1 }
    const preparar = vi.fn(deps.prepararInspecaoAnexos!)
    deps.prepararInspecaoAnexos = preparar
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? SSE_BUSCAR : pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const fluxo = `guardar-continuidade-${somenteTexto}`, primeiro = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, somenteGuardarAnexos: true, somenteTexto, messages: [{ role: 'user', content: 'Pergunta sem uso do arquivo.' }] })), primeiro, URL_AGIR, deps)
    expect(frames(primeiro).at(-1)).toMatchObject({ type: 'teto' })
    const continuacao = fakeRes()
    // O cliente não pode revogar a restrição da execução original.
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, somenteGuardarAnexos: false, somenteTexto: false })), continuacao, URL_CONTINUAR, deps)
    expect(continuacao.statusCode).toBe(200)
    expect(corpos).toHaveLength(2)
    expect(corpos.map(corpo => JSON.parse(corpo).tools)).toEqual([[], []])
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled()
    expect(frames(continuacao)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(continuacao)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: false, resumo: expect.stringContaining(somenteTexto ? 'somente com o texto' : 'apenas guardados') }))
    expect(corpos.join('')).not.toContain('SEGREDO FIXTURE')
  })
  it('exige cartão mesmo em Chat, recusa grant de sessão e só transmite após confirmação', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar)
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-aprovacao'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    expect(executar).not.toHaveBeenCalled(); expect(corpos).toHaveLength(1); expect(corpos[0]).not.toContain('SEGREDO FIXTURE')
    const tentativa = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'sessao' })), tentativa, URL_APROVAR, deps)
    expect(tentativa.statusCode).toBe(400); expect(executar).not.toHaveBeenCalled()
    const aprovar = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), aprovar, URL_APROVAR, deps)
    await fio
    expect(aprovar.statusCode).toBe(200); expect(executar).toHaveBeenCalledTimes(1)
    expect(corpos).toHaveLength(2); expect(corpos[1]).toContain('SEGREDO FIXTURE')
  })
  it('Parar espera a extração em curso e informa conclusão quando publicação vence', async () => {
    let avisar!: () => void, liberar!: () => void
    const inicio = new Promise<void>(resolve => { avisar = resolve })
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const executar = vi.fn(async () => { avisar(); await barreira; return { ok: true, resumo: 'Item nota.txt extraído para a área privada da conversa.', conteudo: '{}', efeitoIniciado: true } })
    const deps = criarDeps(alvoOk, executar)
    vi.stubGlobal('fetch', vi.fn(async () => new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })))
    const res = fakeRes(), fluxo = 'anexo-parada-publicacao'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await inicio
    const ack = fakeRes(), parar = tratarRotasAgir(fakeReq(approvalBody(res, { fluxo })), ack, URL_CANCEL, deps)
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(ack.ended).toBe(false)
    liberar(); await parar; await fio
    expect(JSON.parse(ack.corpo()).status).toBe('cancelled_with_effects')
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'tool_result', ok: true, resumo: expect.stringContaining('extraído') }))
  })
  it('mudança de destino após execução impede a próxima chamada e a compactação', async () => {
    let alvo = ALVO
    const executar = vi.fn(async () => { alvo = { ...ALVO, baseUrl: 'http://outro.test/v1', configRevision: 'nova' }; return { ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' } })
    const prepararChamada = vi.fn<NonNullable<DependenciasAgir['prepararChamada']>>(async (_c, historico) => historico)
    const deps = { ...criarDeps(async () => ({ alvo }), executar), prepararChamada }
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-destino-pos-execucao'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(executar).toHaveBeenCalledTimes(1)
    expect(corpos).toHaveLength(1)
    expect(corpos[0]).not.toContain('SEGREDO FIXTURE')
    expect(prepararChamada).toHaveBeenCalledTimes(1) // antes da leitura, nunca após
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'selection_unavailable' }))
  })
  it('revalida a versão de trabalho depois de executar e antes de transmitir o resultado mediado', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto UTF-8', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar)
    const validarFonte = vi.fn(async () => { throw new Error('fonte alterada') })
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler o anexo.', executar,
      origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte })
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body)); return new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-fonte-antes-fetch'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(executar).toHaveBeenCalledTimes(1); expect(validarFonte).toHaveBeenCalledTimes(1)
    expect(corpos).toHaveLength(1); expect(corpos[0]).not.toContain('SEGREDO FIXTURE')
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'fluxo', message: expect.stringContaining('fonte confirmada mudou') }))
  })
  it('rastreio interno não aparece no corpo, nem pressupõe envio pela execução local', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto UTF-8', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar), validarFonte = vi.fn(async () => undefined)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler o anexo.', executar,
      origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte })
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body)); return new Response(corpos.length === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-rastreio-privado'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    expect(executar).not.toHaveBeenCalled(); expect(validarFonte).not.toHaveBeenCalled()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(validarFonte).toHaveBeenCalledTimes(1); expect(corpos).toHaveLength(2)
    expect(corpos[1]).toContain('SEGREDO FIXTURE'); expect(corpos[1]).not.toContain('rastreioMediado'); expect(corpos[1]).not.toContain('a'.repeat(64))
  })
  it('sem tarefa publicada não mostra aprovação nem inicia leitura local', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar), preparar = vi.fn(deps.prepararInspecaoAnexos!)
    deps.prepararInspecaoAnexos = preparar
    deps.obterContextoTarefaPublicada = async () => { throw new Error('ausente') }
    deps.gravarExecucao = async () => undefined
    const fetchMock = vi.fn(async () => new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } }))
    vi.stubGlobal('fetch', fetchMock)
    const res = fakeRes(), fluxo = 'anexos-sem-tarefa'
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    expect(preparar).not.toHaveBeenCalled(); expect(executar).not.toHaveBeenCalled(); expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'approval' }))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', message: expect.stringContaining('tarefa publicada') }))
  })
  it('grava intenção mediada antes do fetch e conclusão depois da resposta, sem payload', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto extraído de PDF', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar), validarFonte = vi.fn(async () => undefined)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler PDF.', executar,
      origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte })
    deps.obterContextoTarefaPublicada = async () => ({ textoHash: 'b'.repeat(64), historicoHash: 'c'.repeat(64) })
    const eventos: Array<EventoTranscriptAgir> = []
    deps.gravarExecucao = async registro => { eventos.splice(0, eventos.length, ...registro.eventos) }
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      if (corpos.length === 2) expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'mediados', estado: 'envio-possivel',
        detalhes: expect.objectContaining({ tarefaMessageId: 'tarefa', representacoes: [expect.objectContaining({ representacao: 'texto-pdf' })] }) }))
      return new Response(corpos.length === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-intencao'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    const recibos = eventos.filter(e => e.tipo === 'mediados')
    expect(recibos.map(e => e.estado)).toEqual(['envio-possivel', 'concluido'])
    expect(JSON.stringify(recibos)).not.toMatch(/SEGREDO FIXTURE|stub.test|sk-123/)
    expect(corpos[1]).toContain('SEGREDO FIXTURE'); expect(validarFonte).toHaveBeenCalledTimes(2)
  })
  it('mudança da tarefa após gravar intenção impede envio e registra não enviado', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto UTF-8', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler.', executar, origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte: async () => undefined })
    let mudou = false
    deps.obterContextoTarefaPublicada = async () => ({ textoHash: 'b'.repeat(64), historicoHash: (mudou ? 'd' : 'c').repeat(64) })
    const eventos: Array<EventoTranscriptAgir> = []
    deps.gravarExecucao = async registro => { eventos.splice(0, eventos.length, ...registro.eventos); if (eventos.some(e => e.tipo === 'mediados' && e.estado === 'envio-possivel')) mudou = true }
    const fetchMock = vi.fn(async () => new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } }))
    vi.stubGlobal('fetch', fetchMock)
    const res = fakeRes(), fluxo = 'anexos-contexto-gravacao'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(eventos.filter(e => e.tipo === 'mediados').map(e => e.estado)).toEqual(['envio-possivel', 'nao-enviado'])
  })
  it('cancelamento após fetch preserva intenção incerta sem gravar conclusão', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'transcrição local de áudio', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Transcrever.', executar, origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte: async () => undefined })
    deps.obterContextoTarefaPublicada = async () => ({ textoHash: 'b'.repeat(64), historicoHash: 'c'.repeat(64) })
    const eventos: Array<EventoTranscriptAgir> = []
    deps.gravarExecucao = async registro => { eventos.splice(0, eventos.length, ...registro.eventos) }
    let iniciou!: () => void, chamadas = 0
    const inicio = new Promise<void>(resolve => { iniciou = resolve })
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      if (++chamadas === 1) return new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
      iniciou()
      return new Promise<Response>((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new Error('abortado')), { once: true }))
    }))
    const res = fakeRes(), fluxo = 'anexos-intencao-cancelada'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await inicio
    const ack = fakeRes(); await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo })), ack, URL_CANCEL, deps); await fio
    expect(JSON.parse(ack.corpo()).status).toBe('cancelled_with_effects')
    expect(eventos.filter(e => e.tipo === 'mediados').map(e => e.estado)).toEqual(['envio-possivel'])
    expect(JSON.stringify(eventos)).not.toContain('SEGREDO FIXTURE')
  })
  it('falha de gravação da intenção bloqueia a transmissão mediada', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto UTF-8', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler.', executar, origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte: async () => undefined })
    deps.obterContextoTarefaPublicada = async () => ({ textoHash: 'b'.repeat(64), historicoHash: 'c'.repeat(64) })
    deps.gravarExecucao = async registro => { if (registro.eventos.some(e => e.tipo === 'mediados')) throw new Error('disco') }
    const fetchMock = vi.fn(async () => new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } }))
    vi.stubGlobal('fetch', fetchMock)
    const res = fakeRes(), fluxo = 'anexos-disco-intencao'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(executar).toHaveBeenCalledTimes(1); expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'fluxo' }))
  })
  it('falha de gravação após resposta mantém a intenção como incerta', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: JSON.stringify({ disponivel: true, representacao: 'texto UTF-8', texto: 'SEGREDO FIXTURE' }) }))
    const deps = criarDeps(alvoOk, executar)
    deps.prepararInspecaoAnexos = async () => ({ previa: 'Ler.', executar, origem: { acao: 'ler', artifactId: 'fonte', sha256: 'a'.repeat(64) }, validarFonte: async () => undefined })
    deps.obterContextoTarefaPublicada = async () => ({ textoHash: 'b'.repeat(64), historicoHash: 'c'.repeat(64) })
    const gravados: Array<EventoTranscriptAgir> = []
    deps.gravarExecucao = async registro => {
      if (registro.eventos.some(e => e.tipo === 'mediados' && e.estado === 'concluido')) throw new Error('disco')
      gravados.splice(0, gravados.length, ...registro.eventos)
    }
    let chamadas = 0
    vi.stubGlobal('fetch', vi.fn(async () => new Response(++chamadas === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })))
    const res = fakeRes(), fluxo = 'anexos-falha-final'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, sessionId: 'sessao-1', chatId: 'chat-1', messages: [{ id: 'tarefa', role: 'user', content: 'leia o anexo' }] })), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(chamadas).toBe(2)
    expect(gravados.filter(e => e.tipo === 'mediados').map(e => e.estado)).toEqual(['envio-possivel'])
    expect(frames(res).filter(e => e.type === 'mediados_resultado').map(e => e.estado)).toEqual(['envio-possivel'])
  })
  it('mudança na fronteira do fetch após aprovação não transmite o resultado', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar)
    let chamadas = 0
    deps.iniciarModelo = async (_p, _m, iniciar) => iniciar({ ...ALVO, providerId: 'openai', modelId: 'gpt-fixture',
      baseUrl: ++chamadas === 1 ? ALVO.baseUrl : 'http://outro.test/v1' })
    const fetchMock = vi.fn(async () => new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } }))
    vi.stubGlobal('fetch', fetchMock)
    const res = fakeRes(), fluxo = 'anexos-destino-fronteira'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(executar).toHaveBeenCalledTimes(1)
    expect(chamadas).toBe(2)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'selection_unavailable' }))
  })
  it('não redireciona nem repete automaticamente resultado de anexos após recusa de stream_options', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar)
    const corpos: string[] = [], opcoes: RequestInit[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body)); opcoes.push(init)
      return corpos.length === 1 ? new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
        : new Response('Unsupported stream_options include_usage', { status: 400 })
    }))
    const res = fakeRes(), fluxo = 'anexos-sem-retry'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(corpos).toHaveLength(2)
    expect(corpos[1]).toContain('SEGREDO FIXTURE')
    expect(opcoes[1].redirect).toBe('error')
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error', code: 'resposta', message: expect.stringContaining('pode ter sido transmitido') }))
    expect(frames(res)).not.toContainEqual(expect.objectContaining({ type: 'error', retomavel: true }))
  })
  it('cancelamento depois do fetch do resultado reconhece possível transmissão', async () => {
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(alvoOk, executar)
    let iniciou!: () => void
    const segundoFetch = new Promise<void>(resolve => { iniciou = resolve })
    let chamadas = 0
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      if (++chamadas === 1) return new Response(pedidoSse, { headers: { 'Content-Type': 'text/event-stream' } })
      iniciou()
      return new Promise<Response>((_resolve, reject) => init.signal!.addEventListener('abort', () => reject(new Error('abortado')), { once: true }))
    }))
    const res = fakeRes(), fluxo = 'anexos-cancelar-apos-fetch'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await segundoFetch
    const ack = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo })), ack, URL_CANCEL, deps)
    await fio
    expect(JSON.parse(ack.corpo()).status).toBe('cancelled_with_effects')
    expect(chamadas).toBe(2)
  })
  it('mudança de destino enquanto o cartão espera impede execução e vazamento', async () => {
    let alvo = ALVO
    const executar = vi.fn(async () => ({ ok: true, resumo: 'lido', conteudo: 'SEGREDO FIXTURE' }))
    const deps = criarDeps(async () => ({ alvo }), executar)
    const corpos: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      corpos.push(String(init.body))
      return new Response(corpos.length === 1 ? pedidoSse : SSE_TOOL_DEPOIS_DE_RESULTADO, { headers: { 'Content-Type': 'text/event-stream' } })
    }))
    const res = fakeRes(), fluxo = 'anexos-destino'
    const fio = tratarRotasAgir(fakeReq(corpo(fluxo)), res, URL_AGIR, deps)
    await esperaFio(res, '"type":"approval"')
    alvo = { ...ALVO, baseUrl: 'http://outro.test/v1', configRevision: 'nova' }
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, id: 'anexo-1', decisao: 'permitir' })), fakeRes(), URL_APROVAR, deps)
    await fio
    expect(executar).not.toHaveBeenCalled()
    expect(corpos.every(c => !c.includes('SEGREDO FIXTURE'))).toBe(true)
  })
})

describe('MM-I — capacidade por formato na configuração', () => {
  const url = new URL('http://localhost/api/agir/multimodal')
  const modelo = { tipo: 'explicita', providerId: 'openai', modelId: 'gpt-fixture' }
  it('consulta não chama provedor; verificação exige token da identidade e formato', async () => {
    const verificar = vi.fn(async () => undefined)
    const deps = { ...DEPS, identidadeVerificacaoMultimodal: (_alvo: AlvoConversa, formato: string) => `token-${formato}`,
      estadoProvaMultimodal: () => ({ estado: 'desconhecido' as const }), verificarMultimodal: verificar }
    const consultar = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, formato: 'wav' })), consultar, url, deps)
    expect(consultar.statusCode).toBe(200)
    expect(JSON.parse(consultar.corpo())).toMatchObject({ estado: 'desconhecido', verificacao: 'token-wav' })
    expect(verificar).not.toHaveBeenCalled()
    const velho = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, formato: 'wav', verificar: 'token-pdf' })), velho, url, deps)
    expect(velho.statusCode).toBe(409)
    expect(verificar).not.toHaveBeenCalled()
    const valido = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, formato: 'wav', verificar: 'token-wav' })), valido, url, deps)
    expect(valido.statusCode).toBe(200)
    expect(verificar).toHaveBeenCalledTimes(1)
  })
})

describe('MM-I — proposta e execução SSE de originais no servidor', () => {
  const texto = 'Analise o áudio.', tarefa = 'mensagem-tarefa', origem = 'mensagem-origem', id = 'artefato'
  const wav = wavDeSequencia(2, 3), hash = (dados: string | Buffer) => createHash('sha256').update(dados).digest('hex')
  const alvo = { ...ALVO, configRevision: 'rev' }, modelo = { tipo: 'explicita' as const, providerId: 'openai', modelId: 'gpt-fixture' }
  const selecionar = { sessionId: 'sessao-1', chatId: 'chat-1', tarefaMessageId: tarefa, texto, modelSelection: modelo, itens: [{ messageId: origem, artifactId: id }] }
  const url = new URL('http://localhost/api/agir/proposta-originais')
  function ambiente(comprovado = true) {
    const ler = vi.fn(async () => wav)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo,
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [{ messageId: origem, artifactId: id, nome: 'voz.wav', formato: 'wav', bytes: wav.length, sha256: hash(wav) }] }),
      lerOriginal: ler, fonteVisao: () => undefined,
      estadoProva: (_a, f) => comprovado && f === 'wav' ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo: async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai', modelId: 'gpt-fixture', configRevision: 'rev' }) })
    const gravar = vi.fn<NonNullable<DependenciasAgir['gravarExecucao']>>(async () => undefined)
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: async () => ({ alvo }), lerModo: () => 'ask', propostasOriginais: propostas, gravarExecucao: gravar }
    return { deps, ler, gravar }
  }
  async function propor(deps: DependenciasAgir) {
    const res = fakeRes(); await tratarRotasAgir(fakeReq(JSON.stringify(selecionar)), res, url, deps)
    expect(res.statusCode).toBe(200); return JSON.parse(res.corpo()) as { proposta: string }
  }
  it('só propõe com prova e limites; após confirmação transmite histórico e original no mesmo SSE', async () => {
    const { deps, ler, gravar } = ambiente(), chamadas: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => {
      const eventos = gravar.mock.calls.at(-1)?.[0].eventos ?? []
      expect(eventos).toContainEqual({ tipo: 'originais', estado: 'envio-possivel', detalhes: {
        tarefaMessageId: tarefa, textoHash: hash(texto), destinoHash: hash('deploy'), fontes: [{ messageId: origem, artifactId: id, sha256: hash(wav), formato: 'wav' }],
      } })
      chamadas.push(String(init.body)); const body = JSON.parse(String(init.body))
      expect(body.tools).toEqual([]); expect(body.messages.at(-2)).toMatchObject({ role: 'assistant', content: 'Resposta anterior.' })
      expect(Buffer.from(body.messages.at(-1).content[1].input_audio.data, 'base64')).toEqual(wav)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta do áudio.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } })
    }))
    const proposta = await propor(deps)
    expect(ler).not.toHaveBeenCalled(); expect(chamadas).toHaveLength(0)
    const outro = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ chatId: 'outro-chat', fluxo: 'fluxo-outro', originais: proposta, messages: [{ id: tarefa, role: 'user', content: texto }] })), outro, URL_AGIR, deps)
    expect(frames(outro)).toContainEqual(expect.objectContaining({ type: 'error' }))
    expect(ler).not.toHaveBeenCalled(); expect(chamadas).toHaveLength(0)
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-original', originais: proposta, modelSelection: modelo,
      messages: [{ id: 'anterior', role: 'assistant', content: 'Resposta anterior.' }, { id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'chunk', text: 'Resposta do áudio.' }))
    expect(frames(res)).toContainEqual({ type: 'originais_aceitos', tarefaMessageId: tarefa, fontes: [{ messageId: origem, artifactId: id }] })
    const resultados = frames(res).filter(e => e.type === 'originais_resultado')
    expect(resultados.map(e => e.estado)).toEqual(['envio-possivel', 'concluido'])
    expect(resultados[0]).toMatchObject({ tarefaMessageId: tarefa, destino: { providerId: 'openai', modelId: 'gpt-fixture' }, fontes: [{ messageId: origem, artifactId: id, formato: 'wav' }] })
    expect(JSON.stringify(resultados)).not.toContain(hash(wav))
    expect(JSON.stringify(resultados)).not.toContain(hash('deploy'))
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'done' }))
    expect(chamadas).toHaveLength(1); expect(ler).toHaveBeenCalledOnce()
    const eventos = gravar.mock.calls.at(-1)![0].eventos
    expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'originais', estado: 'concluido' }))
    expect(JSON.stringify(eventos)).not.toContain(wav.toString('base64'))
    expect(JSON.stringify(eventos)).not.toContain(alvo.apiKey)
  })
  it('recusa usar no run uma seleção diferente daquela vinculada à proposta', async () => {
    const { deps, ler } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await propor(deps)
    const obterOriginal = deps.obterAlvo
    deps.obterAlvo = async selecao => selecao?.tipo === 'explicita' && selecao.modelId === 'outro'
      ? { alvo: { ...alvo, modelId: 'outro', modelo: 'outro' } }
      : obterOriginal(selecao)
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-original-outro', originais: proposta,
      modelSelection: { ...modelo, modelId: 'outro' }, messages: [{ id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(frames(res)).toContainEqual(expect.objectContaining({ type: 'error' }))
    expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it('proposta não é concedida quando prova não tem limites ou contexto não permite', async () => {
    const { deps, ler } = ambiente(false), res = fakeRes(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    await tratarRotasAgir(fakeReq(JSON.stringify(selecionar)), res, url, deps)
    expect(res.statusCode).toBe(409); expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    const modo = fakeRes(); await tratarRotasAgir(fakeReq(JSON.stringify(selecionar)), modo, url, { ...deps, lerModo: () => 'agent' })
    expect(modo.statusCode).toBe(409)
  })
  it('mudança durante a gravação da intenção impede envio e registra não enviado', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    let modo: 'ask' | 'agent' = 'ask'
    deps.lerModo = () => modo
    gravar.mockImplementation(async registro => {
      if (registro.eventos.some(e => e.tipo === 'originais' && e.estado === 'envio-possivel')) modo = 'agent'
    })
    const proposta = await propor(deps), res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-mudanca-intencao', originais: proposta, messages: [{ id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(fetch).not.toHaveBeenCalled()
    const eventos = gravar.mock.calls.at(-1)![0].eventos
    expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'originais', estado: 'envio-possivel' }))
    expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'originais', estado: 'nao-enviado' }))
    expect(frames(res).some(evento => evento.type === 'originais_aceitos')).toBe(false)
  })
  it('falha de persistência antes do envio bloqueia o provedor', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    gravar.mockImplementation(async registro => {
      if (registro.eventos.some(e => e.tipo === 'originais')) throw new Error('disco privado indisponível')
    })
    const proposta = await propor(deps), res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-falha-disco', originais: proposta, messages: [{ id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(fetch).not.toHaveBeenCalled()
    expect(frames(res).some(evento => evento.type === 'originais_aceitos' || evento.type === 'done')).toBe(false)
    expect(res.corpo()).not.toContain('disco privado indisponível')
  })
  it('falha ao gravar conclusão depois do envio conserva a intenção incerta e não anuncia sucesso', async () => {
    const { deps, gravar } = ambiente()
    let gravado = ''
    gravar.mockImplementation(async registro => {
      if (registro.eventos.some(e => e.tipo === 'originais' && e.estado === 'concluido')) throw new Error('disco privado indisponível')
      gravado = JSON.stringify(registro.eventos)
    })
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta.' } }] })}\n\ndata: [DONE]\n\n`,
      { headers: { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } }))
    vi.stubGlobal('fetch', fetch)
    const proposta = await propor(deps), res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'fluxo-falha-final', originais: proposta, messages: [{ id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(fetch).toHaveBeenCalledOnce()
    expect(gravado).toContain('envio-possivel'); expect(gravado).not.toContain('concluido')
    expect(frames(res).filter(e => e.type === 'originais_resultado').map(e => e.estado)).toEqual(['envio-possivel'])
    expect(frames(res).some(e => e.type === 'originais_aceitos' || e.type === 'done')).toBe(false)
    expect(res.corpo()).not.toContain('disco privado indisponível')
  })
  it('cancelamento após início do envio não promete ausência de efeito', async () => {
    const { deps, gravar } = ambiente()
    let iniciou!: () => void
    const iniciouFetch = new Promise<void>(resolve => { iniciou = resolve })
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      iniciou(); init.signal!.addEventListener('abort', () => reject(new Error('interrompido')), { once: true })
    })))
    const proposta = await propor(deps), res = fakeRes(), fluxo = 'fluxo-original-parar'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, originais: proposta, messages: [{ id: tarefa, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    await iniciouFetch
    const cancelamento = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, chatId: 'chat-1' })), cancelamento, URL_CANCEL, deps)
    expect(JSON.parse(cancelamento.corpo()).status).toBe('cancelled_with_effects')
    await fio
    expect(frames(res).some(evento => evento.type === 'originais_aceitos')).toBe(false)
    const eventos = gravar.mock.calls.at(-1)![0].eventos
    expect(eventos).toContainEqual(expect.objectContaining({ tipo: 'originais', estado: 'envio-possivel' }))
    expect(eventos.some(e => e.tipo === 'originais' && e.estado !== 'envio-possivel')).toBe(false)
  })
})

describe('MM-I — prévia de originais publicados', () => {
  const url = new URL('http://localhost/api/agir/plano-publicado')
  const modelo = { tipo: 'explicita', providerId: 'openai', modelId: 'gpt-fixture' }
  const pedido = { modelSelection: modelo, sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', itens: [{ messageId: 'origem', artifactId: 'anexo', formato: 'pdf', bytes: 1 }] }
  it('planeja com metadados da persistência, sem rede, arquivo ou autorização', async () => {
    const alvo = { ...ALVO, configRevision: 'cfg' }
    const metadados = vi.fn(async () => ({ textoHash: 'a'.repeat(64), itens: [{ messageId: 'origem', artifactId: 'anexo', nome: 'voz.wav', formato: 'wav', bytes: 300, sha256: 'b'.repeat(64) }] }))
    const obterAlvo = vi.fn(async () => { throw new Error('rede não permitida') }), verificar = vi.fn(async () => undefined), ler = vi.fn()
    const deps = { ...DEPS, obterAlvo, obterAlvoVisao: async () => ({ alvo }), obterMetadadosPlanoPublicado: metadados,
      verificarMultimodal: verificar, lerImagemVisao: ler, estadoProvaMultimodal: (_a: AlvoConversa, f: string) => f === 'wav'
        ? { estado: 'comprovado' as const, destino: 'deploy', expiraEm: Date.now() + 60_000, limites: { itemBytes: 1000, totalBytes: 1000, quantidade: 2, corpoBytes: 9000 } }
        : { estado: 'desconhecido' as const } }
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify(pedido)), res, url, deps)
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.corpo())).toMatchObject({ somentePrevia: true, itens: [{ id: 'anexo', messageId: 'origem', nome: 'voz.wav', bytes: 300, representacao: 'original' }] })
    expect(res.corpo()).not.toContain('a'.repeat(64)); expect(res.corpo()).not.toContain('b'.repeat(64)); expect(res.corpo()).not.toContain(alvo.apiKey)
    expect(metadados).toHaveBeenCalledWith({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', itens: [{ messageId: 'origem', artifactId: 'anexo' }] })
    expect(obterAlvo).not.toHaveBeenCalled(); expect(verificar).not.toHaveBeenCalled(); expect(ler).not.toHaveBeenCalled()
  })
  it.each([31, 32])('usa limite superior do ledger de WAV no teto de %i ms e ignora medida do navegador', async limite => {
    const alvo = { ...ALVO, configRevision: 'cfg' }, res = fakeRes()
    const metadados = vi.fn(async () => ({ textoHash: 'a'.repeat(64), itens: [{ messageId: 'origem', artifactId: 'anexo', nome: 'voz.wav', formato: 'wav', bytes: 300, sha256: 'b'.repeat(64) }] }))
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...pedido, itens: [{ ...pedido.itens[0], medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1 }] } }] })), res, url,
      { ...DEPS, obterAlvoVisao: async () => ({ alvo }), obterMetadadosPlanoPublicado: metadados,
        estadoProvaMultimodal: () => ({ estado: 'comprovado' as const, destino: 'deploy', expiraEm: Date.now() + 60_000,
          limites: { itemBytes: 1000, totalBytes: 1000, quantidade: 2, corpoBytes: 9000 }, restricoes: [{ medida: 'max-duracao' as const, unidade: 'ms' as const, valorMaximo: limite }] }) })
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.corpo())).toMatchObject({ itens: [limite === 32
      ? { representacao: 'original', motivo: 'rota-comprovada' }
      : process.env.AGENTE_WINDOW_WHISPER_PYTHON && process.env.AGENTE_WINDOW_WHISPER_MODEL
        ? { representacao: 'transcricao', motivo: 'rota-comprovada' }
        : { representacao: 'indisponivel', motivo: 'medida-desconhecida' }] })
    expect(metadados).toHaveBeenCalledWith({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', itens: [{ messageId: 'origem', artifactId: 'anexo' }] })
  })
  it('recusa seleção ambígua, falta da persistência e falha de titularidade', async () => {
    const metadados = vi.fn(async () => { throw new Error('detalhe privado') })
    const deps = { ...DEPS, obterAlvoVisao: alvoOk, obterMetadadosPlanoPublicado: metadados }
    const duplicados = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ ...pedido, itens: [...pedido.itens, ...pedido.itens] })), duplicados, url, deps)
    expect(duplicados.statusCode).toBe(400); expect(metadados).not.toHaveBeenCalled()
    const ausente = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify(pedido)), ausente, url, { ...deps, obterMetadadosPlanoPublicado: undefined })
    expect(ausente.statusCode).toBe(503)
    const alheio = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify(pedido)), alheio, url, deps)
    expect(alheio.statusCode).toBe(409); expect(alheio.corpo()).not.toContain('detalhe privado')
  })
})

describe('MM-I — prévia sem processamento de anexos', () => {
  const url = new URL('http://localhost/api/agir/plano-anexos')
  const modelo = { tipo: 'explicita', providerId: 'openai', modelId: 'gpt-fixture' }
  it('consulta só configuração e provas em cache, sem bytes, parser ou rede', async () => {
    const alvo = { ...ALVO, configRevision: 'cfg' }
    const obterAlvo = vi.fn(async () => { throw new Error('descoberta remota não deve ser usada') })
    const converter = vi.fn(async () => Buffer.from('nunca'))
    const verificar = vi.fn(async () => undefined)
    const deps = { ...DEPS, obterAlvo, obterAlvoVisao: async () => ({ alvo }),
      fonteVisao: (a: AlvoConversa) => construirProvaVisao(a, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(Date.now() - 1000).toISOString()),
      estadoProvaMultimodal: () => ({ estado: 'desconhecido' as const }), verificarMultimodal: verificar,
      codecImagemVisao: { metadados: vi.fn(async () => ({})), converter } }
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, itens: [{ id: 'item-0', formato: 'png', bytes: 500 }] })), res, url, deps)
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.corpo())).toMatchObject({ somentePrevia: true, itens: [{ id: 'item-0', representacao: 'imagem-preparada' }] })
    expect(res.corpo()).not.toContain(alvo.apiKey)
    expect(obterAlvo).not.toHaveBeenCalled(); expect(converter).not.toHaveBeenCalled(); expect(verificar).not.toHaveBeenCalled()
  })
  it('descarta medidas declaradas pelo navegador antes de encaminhar os itens ao planejador', async () => {
    const planejar = vi.spyOn(planejamentoMultimodal, 'planejarMultimodalServidor').mockReturnValue({ itens: [] })
    try {
      const alvo = { ...ALVO, configRevision: 'cfg' }, res = fakeRes()
      await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, itens: [{ id: 'item-0', formato: 'wav', bytes: 30,
        medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1 }] }, dadosPrivados: 'não usar' }] })), res, url,
      { ...DEPS, obterAlvoVisao: async () => ({ alvo }) })
      expect(res.statusCode).toBe(200)
      expect(planejar).toHaveBeenCalledWith(expect.objectContaining({ itens: [{ id: 'item-0', formato: 'wav', bytes: 30 }] }))
    } finally { planejar.mockRestore() }
  })
  it('restrição de duração server-side bloqueia mesmo com medida forjada pelo navegador', async () => {
    const alvo = { ...ALVO, configRevision: 'cfg' }, res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: modelo, itens: [{ id: 'item-0', formato: 'wav', bytes: 30,
      medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1 }] }, restricoes: [] }] })), res, url,
      { ...DEPS, obterAlvoVisao: async () => ({ alvo }), estadoProvaMultimodal: () => ({ estado: 'comprovado' as const, destino: 'deploy', expiraEm: Date.now() + 60_000,
        limites: { itemBytes: 1000, totalBytes: 1000, quantidade: 2, corpoBytes: 9000 }, restricoes: [{ medida: 'max-duracao' as const, unidade: 'ms' as const, valorMaximo: 1000 }] }) })
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.corpo())).toMatchObject({ itens: [process.env.AGENTE_WINDOW_WHISPER_PYTHON && process.env.AGENTE_WINDOW_WHISPER_MODEL
      ? { representacao: 'transcricao', motivo: 'rota-comprovada' }
      : { representacao: 'indisponivel', motivo: 'medida-desconhecida' }] })
  })
  it('não usa resolução que pode contatar provedor e recusa metadados inválidos', async () => {
    const remoto = vi.fn(async () => ({ alvo: ALVO }))
    const payload = { modelSelection: modelo, itens: [{ id: 'item-0', formato: 'wav', bytes: 1 }] }
    const ausente = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify(payload)), ausente, url, { ...DEPS, obterAlvo: remoto })
    expect(ausente.statusCode).toBe(503); expect(remoto).not.toHaveBeenCalled()
    for (const itens of [[{ id: 'a', formato: 'wav', bytes: -1 }], [{ id: 'a', formato: 'wav', bytes: 1 }, { id: 'a', formato: 'pdf', bytes: 1 }], [{ id: '../p', formato: 'wav', bytes: 1 }]]) {
      const res = fakeRes()
      await tratarRotasAgir(fakeReq(JSON.stringify({ ...payload, itens })), res, url, { ...DEPS, obterAlvoVisao: remoto })
      expect(res.statusCode).toBe(400)
    }
    expect(remoto).not.toHaveBeenCalled()
  })
})

describe('MM-I — recibo durável de visão no SSE', () => {
  const texto = 'Descreva a imagem.', messageId = 'tarefa-visao', artifactId = 'imagem-visao'
  const imagem = PNG.sync.write(new PNG({ width: 1, height: 1 }))
  const hash = (dados: string | Buffer) => createHash('sha256').update(dados).digest('hex')
  const fonte = (alvo: AlvoConversa) => construirProvaVisao(alvo, { configuracao: 'teste', api: 'teste' }, new Date(Date.now() - 1000).toISOString())
  function ambiente() {
    const metadados = { textoHash: hash(texto), historicoHash: hash('historico'), itens: [{ messageId, artifactId, nome: 'foto.png', formato: 'png', bytes: imagem.length, sha256: hash(imagem) }] }
    const obter = vi.fn(async () => metadados)
    const gravar = vi.fn<NonNullable<DependenciasAgir['gravarExecucao']>>(async () => undefined)
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: alvoOk, lerModo: () => 'ask', fonteVisao: fonte,
      lerImagemVisao: async () => ({ bytes: imagem, sha256: hash(imagem) }), obterMetadadosPlanoPublicado: obter, gravarExecucao: gravar }
    return { deps, obter, gravar, metadados }
  }
  async function executar(deps: DependenciasAgir, fluxo: string) {
    const proposta = proporVisao(ALVO, fonte, messageId, texto)!
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, vision: { proposta: proposta.proposta, messageId, artifactIds: [artifactId] },
      messages: [{ id: messageId, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    return res
  }
  it('sonda automática exige declaração positiva e revalida seleção antes de propor', async () => {
    let provado = false, capacidade: boolean | undefined = true, mudou = false
    const atual: AlvoConversa = { ...ALVO, configRevision: 'rev', multimodal: { imagem: true } }
    const resolver = async () => ({ alvo: { ...atual, configRevision: mudou ? 'mudou' : 'rev', multimodal: { imagem: capacidade } } })
    const verificar = vi.fn(async () => { provado = true })
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: resolver, obterAlvoVisao: resolver,
      identidadeVerificacaoVisao: a => a.configRevision, verificarVisao: verificar, fonteVisao: a => provado ? fonte(a) : undefined }
    const url = new URL('http://localhost/api/agir/vision')
    const chamada = async (verificar?: string) => {
      const res = fakeRes(); await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: { tipo: 'auto' }, messageId, texto, verificar, automatica: true })), res, url, deps); return res
    }
    const previa = await chamada(); expect(JSON.parse(previa.corpo())).toMatchObject({ verificacao: 'rev', automatica: true })
    capacidade = false
    expect((await chamada('rev')).statusCode).toBe(409); expect(verificar).not.toHaveBeenCalled()
    capacidade = undefined
    expect(JSON.parse((await chamada('rev')).corpo())).toMatchObject({ motivo: 'capacidade-desconhecida' }); expect(verificar).not.toHaveBeenCalled()
    capacidade = true
    const aceita = await chamada('rev'); expect(JSON.parse(aceita.corpo()).proposta).toBeTruthy(); expect(verificar).toHaveBeenCalledOnce()
    provado = false
    verificar.mockImplementationOnce(async () => { mudou = true; provado = true })
    expect((await chamada('rev')).statusCode).toBe(409)
  })
  it('proposta informa o resultado sanitizado da sonda e nunca inclui erro bruto', async () => {
    const alvo = { ...ALVO, configRevision: 'rev', multimodal: { imagem: true } }
    const deps: DependenciasAgir = { ...DEPS, obterAlvo: async () => ({ alvo }), obterAlvoVisao: async () => ({ alvo }),
      identidadeVerificacaoVisao: a => a.configRevision, verificarVisao: async () => 'destino-recusado', fonteVisao: () => undefined }
    const res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ modelSelection: { tipo: 'auto' }, messageId, texto, verificar: 'rev', automatica: true })), res, new URL('http://localhost/api/agir/vision'), deps)
    expect(JSON.parse(res.corpo())).toMatchObject({ motivo: 'destino-recusado' })
    expect(res.corpo()).not.toContain('segredo')
  })
  it('proposta HTTP exige versão publicada e recusa a mudança antes de ler imagem', async () => {
    const { deps, obter, metadados } = ambiente()
    deps.obterAlvoVisao = alvoOk
    const ler = vi.fn(deps.lerImagemVisao!)
    deps.lerImagemVisao = ler
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const url = new URL('http://localhost/api/agir/vision')
    const modelSelection = { tipo: 'auto' }
    const resposta = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ messageId, texto, modelSelection })), resposta, url, deps)
    const { proposta } = JSON.parse(resposta.corpo())
    expect(proposta).toBeTruthy()
    const vision = { proposta, messageId, artifactIds: [artifactId] }
    const executarVision = async (fluxo: string) => {
      const res = fakeRes()
      await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, vision, messages: [{ id: messageId, role: 'user', content: texto }] })), res, URL_AGIR, deps)
      expect(frames(res).some(e => e.type === 'error')).toBe(true)
    }
    await executarVision('visao-sem-vinculo')
    const vinculo = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ texto, modelSelection, vincular: vision })), vinculo, url, deps)
    expect(JSON.parse(vinculo.corpo())).toEqual({ vinculada: true })
    obter.mockResolvedValueOnce({ ...metadados, historicoHash: hash('outra-versao') })
    await executarVision('visao-vinculo-alterado')
    expect(ler).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
  })
  it('grava intenção antes do fetch e só confirma depois do streaming', async () => {
    const { deps, gravar } = ambiente()
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      expect(gravar.mock.calls.at(-1)![0].eventos).toContainEqual(expect.objectContaining({ tipo: 'visao', estado: 'envio-possivel' }))
      expect(Buffer.from(JSON.parse(String(init.body)).messages.at(-1).content[1].image_url.url.split(',')[1], 'base64')).toEqual(imagem)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Imagem sintética.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'Content-Type': 'text/event-stream' } })
    })
    vi.stubGlobal('fetch', fetch)
    const res = await executar(deps, 'visao-recibo-sucesso')
    expect(fetch).toHaveBeenCalledOnce()
    const resultados = frames(res).filter(e => e.type === 'visao_resultado')
    expect(resultados.map(e => e.estado)).toEqual(['envio-possivel', 'concluido'])
    expect(resultados[1]).toMatchObject({ tarefaMessageId: messageId, fontes: [{ artifactId, representacao: 'imagem-original' }], destino: { providerId: 'openai', modelId: 'gpt-fixture' } })
    expect(JSON.stringify(resultados)).not.toContain(hash(imagem))
    expect(JSON.stringify(gravar.mock.calls)).not.toContain(imagem.toString('base64'))
  })
  it('não envia quando a mensagem atual tem outra identidade mesmo com texto idêntico', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = proporVisao(ALVO, fonte, messageId, texto)!, res = fakeRes()
    await tratarRotasAgir(fakeReq(JSON.stringify({ fluxo: 'visao-recibo-outra-mensagem', vision: { proposta: proposta.proposta, messageId, artifactIds: [artifactId] },
      messages: [{ id: 'outra', role: 'user', content: texto }] })), res, URL_AGIR, deps)
    expect(fetch).not.toHaveBeenCalled()
    expect(gravar.mock.calls.flatMap(([r]) => r.eventos).some(e => e.tipo === 'visao')).toBe(false)
  })
  it('falha do disco antes da intenção impede fetch', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    gravar.mockImplementation(async registro => { if (registro.eventos.some(e => e.tipo === 'visao')) throw new Error('falha privada') })
    const res = await executar(deps, 'visao-recibo-disco')
    expect(fetch).not.toHaveBeenCalled()
    expect(frames(res).some(e => e.type === 'visao_resultado' || e.type === 'vision_accepted')).toBe(false)
    expect(res.corpo()).not.toContain('falha privada')
  })
  it('alteração da publicação após intenção registra não enviado', async () => {
    const { deps, obter, metadados } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    obter.mockResolvedValueOnce(metadados).mockResolvedValueOnce({ ...metadados, historicoHash: hash('novo') })
    const res = await executar(deps, 'visao-recibo-mudanca')
    expect(fetch).not.toHaveBeenCalled()
    expect(frames(res).filter(e => e.type === 'visao_resultado').map(e => e.estado)).toEqual(['envio-possivel', 'nao-enviado'])
  })
  it('revogação da prova durante a gravação impede fetch', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    let valida = true
    deps.fonteVisao = alvo => valida ? fonte(alvo) : undefined
    gravar.mockImplementation(async registro => { if (registro.eventos.some(e => e.tipo === 'visao' && e.estado === 'envio-possivel')) valida = false })
    const res = await executar(deps, 'visao-recibo-prova-revogada')
    expect(fetch).not.toHaveBeenCalled()
    expect(frames(res).filter(e => e.type === 'visao_resultado').map(e => e.estado)).toEqual(['envio-possivel', 'nao-enviado'])
  })
  it('parar após início do fetch conserva incerteza e informa possível efeito', async () => {
    const { deps, gravar } = ambiente()
    let iniciou!: () => void
    const iniciouFetch = new Promise<void>(resolve => { iniciou = resolve })
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
      iniciou(); init.signal!.addEventListener('abort', () => reject(new Error('interrompido')), { once: true })
    })))
    const proposta = proporVisao(ALVO, fonte, messageId, texto)!, res = fakeRes(), fluxo = 'visao-recibo-cancelar'
    const fio = tratarRotasAgir(fakeReq(JSON.stringify({ fluxo, vision: { proposta: proposta.proposta, messageId, artifactIds: [artifactId] },
      messages: [{ id: messageId, role: 'user', content: texto }] })), res, URL_AGIR, deps)
    await iniciouFetch
    const cancelamento = fakeRes()
    await tratarRotasAgir(fakeReq(approvalBody(res, { fluxo, chatId: 'chat-1' })), cancelamento, URL_CANCEL, deps)
    expect(JSON.parse(cancelamento.corpo()).status).toBe('cancelled_with_effects')
    await fio
    expect(gravar.mock.calls.at(-1)![0].eventos).toContainEqual(expect.objectContaining({ tipo: 'visao', estado: 'envio-possivel' }))
    expect(gravar.mock.calls.at(-1)![0].eventos).not.toContainEqual(expect.objectContaining({ tipo: 'visao', estado: 'concluido' }))
  })
  it('falha após início do fetch mantém possível envio e não anuncia sucesso', async () => {
    const { deps, gravar } = ambiente(), fetch = vi.fn(async () => { throw new Error('rede') }); vi.stubGlobal('fetch', fetch)
    const res = await executar(deps, 'visao-recibo-incerto')
    expect(fetch).toHaveBeenCalledOnce()
    expect(frames(res).filter(e => e.type === 'visao_resultado').map(e => e.estado)).toEqual(['envio-possivel'])
    expect(frames(res).some(e => e.type === 'vision_accepted' || e.type === 'done')).toBe(false)
    expect(gravar.mock.calls.at(-1)![0].eventos).not.toContainEqual(expect.objectContaining({ tipo: 'visao', estado: 'concluido' }))
  })
  it('falha ao gravar o resultado mantém a intenção e não anuncia aceite', async () => {
    const { deps, gravar } = ambiente(); let gravado = ''
    gravar.mockImplementation(async registro => {
      if (registro.eventos.some(e => e.tipo === 'visao' && e.estado === 'concluido')) throw new Error('falha privada')
      gravado = JSON.stringify(registro.eventos)
    })
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'Content-Type': 'text/event-stream' } })); vi.stubGlobal('fetch', fetch)
    const res = await executar(deps, 'visao-recibo-falha-final')
    expect(fetch).toHaveBeenCalledOnce(); expect(gravado).toContain('envio-possivel'); expect(gravado).not.toContain('concluido')
    expect(frames(res).filter(e => e.type === 'visao_resultado').map(e => e.estado)).toEqual(['envio-possivel'])
    expect(frames(res).some(e => e.type === 'vision_accepted' || e.type === 'done')).toBe(false)
  })
})
