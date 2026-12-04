// @vitest-environment node
import { existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as filaSessao from '../filaSessao'
import { getDatabase, getSessionRecord, resetDatabase, upsertSessionRecord } from '../database'
import { admitirUpload, consultarUpload, lerArtigo, receberConteudo, reconciliarIdentidade } from './estoque'
import * as estoque from './estoque'
import { withSessionPersistenceQueue } from '../filaSessao'
import { conciliarFontesLocais, listarFontesConversa, referenciasAnexosDeTrabalho, lerFonteConversa, listarZipConversa, extrairItemZipConversa, inspecionarTextoConversa } from './inspecaoConversa'
import { zipDeTeste } from './zipFixture.test-helper'
import { prepararInspecaoAgente, prepararLeituraAnexo } from './ferramentaAnexos'
import * as leitorPdf from './leitorPdf'
import * as zipSeguro from './zipSeguro'
import { resolverRaizExplorer } from '../raizExplorer'
import { obterVinculoTrabalho } from './trabalhoPrivado'
import { excluirNoExplorerPrivado } from '../movimentoPrivado'

const sid = '99999999-9999-4999-8999-222222222222'
const a = `${sid}-a`, b = `${sid}-b`
let base: string
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'mmi-fontes-'))
  process.env.AGENTE_WINDOW_DATA_DIR = join(base, 'data')
  mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR, { recursive: true })
  resetDatabase()
  upsertSessionRecord({ id: sid, slug: 'mmi-fontes', title: 'Teste', workspacePath: null, contextKind: 'chat', worktreePath: null, messageCount: 0, createdAt: 1, updatedAt: 1,
    sessionJson: JSON.stringify({ id: sid, contexto: { tipo: 'chat' }, workspacePath: null, worktreePath: null, chats: [{ id: a, messages: [] }, { id: b, messages: [] }] }) })
})
afterEach(() => { resetDatabase(); delete process.env.AGENTE_WINDOW_DATA_DIR; rmSync(base, { recursive: true, force: true }) })
async function anexar(chatId: string, nome: string, bytes: Buffer): Promise<string> {
  const upload = await admitirUpload({ sessionId: sid, chatId, name: nome, declaredBytes: bytes.length, mime: 'text/plain', mode: 'copy', scope: 'chat', workspaceRoot: null })
  const pronto = await receberConteudo(sid, chatId, upload.uploadId, Readable.from([bytes]))
  return pronto.artifactId!
}

describe('fontes mediadas por conversa: catálogo e leitura limitada', () => {
  it('deduplica referência e recibo da mesma versão, recusando identidade ambígua', () => {
    const original = { artifactId: 'a', caminho: 'video.mp4', sha256: 'hash', messageId: 'origem' }
    const recibo = { ...original, messageId: 'tarefa' }
    expect(conciliarFontesLocais([original], [recibo])).toEqual([{ ...original, anexo: false }])
    expect(conciliarFontesLocais([original], [{ ...recibo, sha256: 'outro' }])).toEqual([])
    expect(conciliarFontesLocais([original], [{ ...recibo, caminho: 'outro.mp4' }])).toEqual([])
    expect(conciliarFontesLocais([original], [])).toEqual([{ ...original, anexo: true }])
  })
  it('referências de trabalho exigem mensagem publicada única do dono e não cruzam chats', async () => {
    const videoA = await anexar(a, 'video.mp4', Buffer.from('VIDEO A'))
    const videoB = await anexar(b, 'video.mp4', Buffer.from('VIDEO B'))
    const msg = (artifactId: string, id = 'msg') => ({ id, role: 'user' as const, content: '', time: '00:00', attachments: [{ id: artifactId, artifactId, name: 'video.mp4', kind: 'local' as const }] })
    expect(await referenciasAnexosDeTrabalho(sid, a, null, [msg(videoA)])).toEqual([])
    expect(obterVinculoTrabalho(videoA)).toBeUndefined()
    await resolverRaizExplorer(sid, a)
    expect(await referenciasAnexosDeTrabalho(sid, a, null, [])).toEqual([])
    expect(await referenciasAnexosDeTrabalho(sid, a, null, [msg(videoA), msg(videoA, 'outra')])).toEqual([])
    expect(await referenciasAnexosDeTrabalho(sid, a, null, [msg(videoB)])).toEqual([])
    expect(await referenciasAnexosDeTrabalho(sid, a, null, [msg(videoA)])).toMatchObject([{ artifactId: videoA, messageId: 'msg', caminho: 'video.mp4' }])
    expect(await referenciasAnexosDeTrabalho(sid, b, null, [msg(videoA)])).toEqual([])
    expect(obterVinculoTrabalho(videoB)).toBeUndefined()
  })
  it('listagem não migra nem lê upload privado ainda sem vínculo de trabalho', async () => {
    const id = await anexar(a, 'legado.txt', Buffer.from('SEGREDO LEGADO'))
    expect(obterVinculoTrabalho(id)).toBeUndefined()
    const leitura = vi.spyOn(estoque, 'lerArtigo'), hash = vi.spyOn(estoque, 'hashDeArquivo')
    const lista = await listarFontesConversa(sid, a)
    expect(leitura).not.toHaveBeenCalled(); expect(hash).not.toHaveBeenCalled()
    leitura.mockRestore(); hash.mockRestore()
    expect(lista[0]).toMatchObject({ artifactId: id, estado: 'trabalho_nao_verificado' })
    expect(obterVinculoTrabalho(id)).toBeUndefined()
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    expect(readFileSync(join(raiz, 'legado.txt'), 'utf8')).toBe('SEGREDO LEGADO')
  })
  it('a etapa de metadados preserva o legado e rejeita uma troca anterior à abertura autorizada', async () => {
    const id = await anexar(a, 'legado.txt', Buffer.from('ORIGINAL'))
    const { caminho } = await lerArtigo(id)
    const pedido = { acao: 'ler', artifactId: id }
    const controle = new AbortController()
    const leitura = await prepararLeituraAnexo({ sessionId: sid, chatId: a }, pedido, controle.signal)
    expect(leitura?.previa).toContain('Abrir localmente')
    expect(obterVinculoTrabalho(id)).toBeUndefined()
    await expect(prepararLeituraAnexo({ sessionId: sid, chatId: b }, pedido, controle.signal)).rejects.toThrow()
    writeFileSync(caminho, 'VERSÃO TROCADA')
    await expect(leitura!.preparar()).rejects.toThrow()
    expect(() => leitura!.preparar()).toThrow()
    expect(obterVinculoTrabalho(id)).toBeUndefined()
  })
  it('ler uma fonte privada não prepara nem lê outros anexos da conversa', async () => {
    const primeiro = await anexar(a, 'selecionado.txt', Buffer.from('SELECIONADO'))
    const outro = await anexar(a, 'outro.txt', Buffer.from('OUTRO SEGREDO'))
    expect(obterVinculoTrabalho(primeiro)).toBeUndefined()
    expect(obterVinculoTrabalho(outro)).toBeUndefined()
    const spy = vi.spyOn(estoque, 'lerArtigo')
    expect((await lerFonteConversa(sid, a, primeiro, 100)).bytes.toString()).toBe('SELECIONADO')
    expect(spy.mock.calls.map(c => c[0])).toEqual([primeiro])
    expect(obterVinculoTrabalho(primeiro)?.state).toBe('pronto')
    expect(obterVinculoTrabalho(outro)).toBeUndefined()
    spy.mockRestore()
  })
  it('extração não prepara outros anexos privados não selecionados', async () => {
    const zip = await anexar(a, 'origem.zip', zipDeTeste([{ nome: 'item.txt', bytes: Buffer.from('ITEM') }]))
    const outro = await anexar(a, 'outro.txt', Buffer.from('SEGREDO NÃO SELECIONADO'))
    expect(obterVinculoTrabalho(outro)).toBeUndefined()
    const spy = vi.spyOn(estoque, 'lerArtigo')
    const item = await extrairItemZipConversa(sid, a, zip, 0)
    expect(spy.mock.calls.map(c => c[0])).not.toContain(outro)
    expect(obterVinculoTrabalho(outro)).toBeUndefined()
    expect(obterVinculoTrabalho(item.artifactId)?.state).toBe('pronto')
    expect((await lerFonteConversa(sid, a, item.artifactId, 100)).bytes.toString()).toBe('ITEM')
    spy.mockRestore()
  })
  it('listagem não conclui movimento privado pendente', async () => {
    const id = await anexar(a, 'origem.txt', Buffer.from('DADO'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    const origem = join(raiz, 'origem.txt'), destino = join(raiz, 'destino.txt'), info = lstatSync(origem)
    getDatabase().prepare('INSERT INTO explorer_work_moves (session_id, chat_id, origem, destino, dev, ino, itens) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(sid, a, origem, destino, String(info.dev), String(info.ino), JSON.stringify([{ artifactId: id, anterior: 'origem.txt', novo: 'destino.txt' }]))
    linkSync(origem, destino)
    expect((await listarFontesConversa(sid, a))[0].estado).toBe('trabalho_nao_verificado')
    expect(existsSync(origem)).toBe(true)
    expect(getDatabase().prepare('SELECT COUNT(*) AS n FROM explorer_work_moves').get()).toEqual({ n: 1 })
  })
  it('quadro de vídeo exige o dono, revalida a versão e não reutiliza a confirmação', async () => {
    const id = await anexar(a, 'video.mp4', Buffer.from('vídeo de teste'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    await expect(prepararInspecaoAgente({ sessionId: sid, chatId: b }, { acao: 'analisar_video', artifactId: id })).rejects.toThrow()
    const plano = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'analisar_video', artifactId: id })
    expect(plano.previa).toContain('quadro selecionado próximo à metade')
    expect(plano.quadro).toBeDefined()
    writeFileSync(join(raiz, 'video.mp4'), 'OUTRO')
    await expect(plano.quadro!.ler()).rejects.toThrow(/mudou/)
    await expect(plano.quadro!.ler()).rejects.toThrow(/expirou/)
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('vídeo de teste')
  })
  it('recupera movimento comprovado após reinício, sem alterar o original', async () => {
    const id = await anexar(a, 'antigo.txt', Buffer.from('ORIGINAL'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    const origem = join(raiz, 'antigo.txt'), destino = join(raiz, 'novo.txt')
    writeFileSync(origem, 'EDIÇÃO')
    const info = lstatSync(origem, { bigint: true })
    getDatabase().prepare('INSERT INTO explorer_work_moves (session_id, chat_id, origem, destino, dev, ino, itens) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(sid, a, origem, destino, String(info.dev), String(info.ino), JSON.stringify([{ artifactId: id, anterior: 'antigo.txt', novo: 'novo.txt' }]))
    renameSync(origem, destino)
    resetDatabase()
    expect((await lerFonteConversa(sid, a, id, 100))).toMatchObject({ nome: 'novo.txt', bytes: Buffer.from('EDIÇÃO') })
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('ORIGINAL')
    expect(getDatabase().prepare('SELECT COUNT(*) AS n FROM explorer_work_moves').get()).toEqual({ n: 0 })
  })
  it('recupera publicação exclusiva interrompida entre link e remoção da origem', async () => {
    const id = await anexar(a, 'antigo.txt', Buffer.from('ORIGINAL'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    const origem = join(raiz, 'antigo.txt'), destino = join(raiz, 'novo.txt')
    const info = lstatSync(origem, { bigint: true })
    getDatabase().prepare('INSERT INTO explorer_work_moves (session_id, chat_id, origem, destino, dev, ino, itens) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(sid, a, origem, destino, String(info.dev), String(info.ino), JSON.stringify([{ artifactId: id, anterior: 'antigo.txt', novo: 'novo.txt' }]))
    linkSync(origem, destino)
    resetDatabase()
    expect((await lerFonteConversa(sid, a, id, 100)).nome).toBe('novo.txt')
    expect(existsSync(origem)).toBe(false)
    expect(readFileSync(destino, 'utf8')).toBe('ORIGINAL')
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('ORIGINAL')
  })
  it('estado ambíguo de movimento bloqueia leitura em vez de escolher outro arquivo', async () => {
    const id = await anexar(a, 'antigo.txt', Buffer.from('ORIGINAL'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    const origem = join(raiz, 'antigo.txt'), destino = join(raiz, 'novo.txt')
    const info = lstatSync(origem, { bigint: true })
    getDatabase().prepare('INSERT INTO explorer_work_moves (session_id, chat_id, origem, destino, dev, ino, itens) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(sid, a, origem, destino, String(info.dev), String(info.ino), JSON.stringify([{ artifactId: id, anterior: 'antigo.txt', novo: 'novo.txt' }]))
    writeFileSync(destino, 'OUTRO ARQUIVO')
    resetDatabase()
    await expect(lerFonteConversa(sid, a, id, 100)).rejects.toThrow(/confirmar o movimento/)
    expect(readFileSync(origem, 'utf8')).toBe('ORIGINAL')
    expect(readFileSync(destino, 'utf8')).toBe('OUTRO ARQUIVO')
    expect(getDatabase().prepare('SELECT COUNT(*) AS n FROM explorer_work_moves').get()).toEqual({ n: 1 })
  })
  it('upload privado tem trabalho independente; edição e exclusão não alteram o original nem fazem fallback', async () => {
    const id = await anexar(a, 'nota.txt', Buffer.from('ORIGINAL'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    expect(obterVinculoTrabalho(id)).toMatchObject({ locator: 'nota.txt', state: 'pronto' })
    expect(readFileSync(join(raiz, 'nota.txt'), 'utf8')).toBe('ORIGINAL')
    writeFileSync(join(raiz, 'nota.txt'), 'EDIÇÃO')
    expect((await lerFonteConversa(sid, a, id, 100)).bytes.toString()).toBe('EDIÇÃO')
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('ORIGINAL')
    rmSync(join(raiz, 'nota.txt'))
    await resolverRaizExplorer(sid, a)
    expect((await listarFontesConversa(sid, a))[0].estado).toBe('trabalho_ausente')
    await expect(lerFonteConversa(sid, a, id, 100)).rejects.toThrow()
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('ORIGINAL')
    await expect(lerFonteConversa(sid, b, id, 100)).rejects.toThrow()
  })
  it('exclusão mediada mantém original e não vincula substituto após reinício', async () => {
    const id = await anexar(a, 'nota.txt', Buffer.from('ORIGINAL'))
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    const alvo = join(raiz, 'nota.txt')
    await excluirNoExplorerPrivado(sid, a, { assertSafeUri: () => alvo }, 'file:///nota.txt', false)
    writeFileSync(alvo, 'SUBSTITUTO')
    resetDatabase()
    expect((await listarFontesConversa(sid, a))[0].estado).toBe('trabalho_ausente')
    await expect(lerFonteConversa(sid, a, id, 100)).rejects.toThrow()
    expect(readFileSync((await lerArtigo(id)).caminho, 'utf8')).toBe('ORIGINAL')
    expect(readFileSync(alvo, 'utf8')).toBe('SUBSTITUTO')
    await expect(excluirNoExplorerPrivado(sid, b, { assertSafeUri: () => alvo }, 'file:///nota.txt', false)).rejects.toThrow()
  })
  it('migração do privado não sobrescreve nome de trabalho existente', async () => {
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    writeFileSync(join(raiz, 'nota.txt'), 'ARQUIVO DO USUÁRIO')
    const id = await anexar(a, 'nota.txt', Buffer.from('ORIGINAL'))
    await resolverRaizExplorer(sid, a)
    expect(readFileSync(join(raiz, 'nota.txt'), 'utf8')).toBe('ARQUIVO DO USUÁRIO')
    expect(readFileSync(join(raiz, 'nota (1).txt'), 'utf8')).toBe('ORIGINAL')
    expect(obterVinculoTrabalho(id)).toMatchObject({ locator: 'nota (1).txt', state: 'pronto' })
  })
  it('cada chat vê e lê somente seus próprios artefatos, mesmo conhecendo o id alheio', async () => {
    const idA = await anexar(a, 'primeiro.txt', Buffer.from('segredo A'))
    const idB = await anexar(b, 'segundo.txt', Buffer.from('segredo B'))
    expect((await listarFontesConversa(sid, a)).map(x => x.artifactId)).toEqual([idA])
    expect((await listarFontesConversa(sid, b)).map(x => x.artifactId)).toEqual([idB])
    expect((await lerFonteConversa(sid, a, idA, 100)).bytes.toString()).toBe('segredo A')
    expect((await lerFonteConversa(sid, b, idB, 100)).bytes.toString()).toBe('segredo B')
    await expect(lerFonteConversa(sid, a, idB, 100)).rejects.toThrow()
    await expect(lerFonteConversa(sid, b, idA, 100)).rejects.toThrow()
    await expect(listarFontesConversa(sid, 'inexistente')).rejects.toThrow()
  })
  it('lista ZIP próprio e publica apenas o item selecionado na área privada, sem acesso cruzado', async () => {
    const imagem = readFileSync(new URL('../../../__tests__/fixtures/midia/imagem.png', import.meta.url))
    const video = readFileSync(new URL('../../../__tests__/fixtures/midia/video.webm', import.meta.url))
    const conteudo = zipDeTeste([{ nome: 'pasta/nota.txt', bytes: Buffer.from('conteúdo privado') }, { nome: 'imagem.png', bytes: imagem }, { nome: 'video.webm', bytes: video }])
    const id = await anexar(a, 'teste.zip', conteudo)
    expect((await listarZipConversa(sid, a, id)).map(e => e.nome)).toEqual(['pasta/nota.txt', 'imagem.png', 'video.webm'])
    await expect(listarZipConversa(sid, b, id)).rejects.toThrow()
    await expect(extrairItemZipConversa(sid, b, id, 0)).rejects.toThrow()
    const extraido = await extrairItemZipConversa(sid, a, id, 0)
    expect(extraido.nome).toBe('nota.txt')
    expect((await lerFonteConversa(sid, a, extraido.artifactId, 100)).bytes.toString()).toBe('conteúdo privado')
    expect((await lerArtigo(extraido.artifactId)).caminho).toContain(join('uploads', 'chats', sid, a))
    await expect(lerFonteConversa(sid, b, extraido.artifactId, 100)).rejects.toThrow()
    expect((await listarFontesConversa(sid, a)).map(x => x.nome)).toEqual(['teste.zip', 'nota.txt'])
    await expect(extrairItemZipConversa(sid, a, id, 20)).rejects.toThrow()
    const cancelado = new AbortController(); cancelado.abort()
    await expect(extrairItemZipConversa(sid, a, id, 1, cancelado.signal)).rejects.toThrow()
    expect((await listarFontesConversa(sid, a))).toHaveLength(2)
    const extraidoVideo = await extrairItemZipConversa(sid, a, id, 2)
    expect((await lerFonteConversa(sid, a, extraidoVideo.artifactId, 4 * 1024 * 1024)).bytes.equals(video)).toBe(true)
    const extraidaImagem = await extrairItemZipConversa(sid, a, id, 1)
    expect((await lerFonteConversa(sid, a, extraidaImagem.artifactId, 4 * 1024 * 1024)).bytes.equals(imagem)).toBe(true)
    expect((await listarFontesConversa(sid, a)).map(x => x.nome)).toEqual(['teste.zip', 'nota.txt', 'video.webm', 'imagem.png'])
  })
  it('extração real cancelada na fronteira de gravação não aparece ao reabrir o catálogo', async () => {
    const id = await anexar(a, 'origem.zip', zipDeTeste([{ nome: 'cancelado.txt', bytes: Buffer.from('não publicar') }]))
    const filaReal = filaSessao.withSessionPersistenceQueue
    let chegou!: () => void, continuar!: () => void, chamadas = 0
    const gravado = new Promise<void>(resolve => { chegou = resolve })
    const bloqueio = new Promise<void>(resolve => { continuar = resolve })
    const spy = vi.spyOn(filaSessao, 'withSessionPersistenceQueue').mockImplementation(async (sidFila, operacao) => {
      chamadas++
      if (chamadas === 3) { chegou(); await bloqueio }
      return filaReal(sidFila, operacao)
    })
    try {
      const abort = new AbortController()
      const extracao = extrairItemZipConversa(sid, a, id, 0, abort.signal)
      await gravado
      abort.abort()
      await reconciliarIdentidade(sid, a)
      continuar()
      await expect(extracao).rejects.toThrow()
      spy.mockRestore()
      resetDatabase()
      await reconciliarIdentidade(sid, a, {}, { todos: true })
      expect((await listarFontesConversa(sid, a)).map(fonte => fonte.nome)).toEqual(['origem.zip'])
    } finally { continuar(); spy.mockRestore() }
  })
  it('cancelamento ao terminar a gravação vence recuperação concorrente e não reaparece após reinício', async () => {
    const bytes = Buffer.from('item cancelado')
    const upload = await admitirUpload({ sessionId: sid, chatId: a, name: 'cancelado.txt', declaredBytes: bytes.length, mode: 'copy', scope: 'chat', workspaceRoot: null })
    const sinal = new AbortController()
    let chegou!: () => void, continuar!: () => void
    const chegouNaPublicacao = new Promise<void>(resolve => { chegou = resolve })
    const liberacao = new Promise<void>(resolve => { continuar = resolve })
    const fila = async <T>(operacao: () => Promise<T>): Promise<T> => {
      chegou(); await liberacao
      return withSessionPersistenceQueue(sid, operacao)
    }
    const escrita = receberConteudo(sid, a, upload.uploadId, Readable.from([bytes]), { fila, sinalPublicacao: sinal.signal })
    await chegouNaPublicacao
    expect(consultarUpload(sid, a, upload.uploadId).state).toBe('recebendo')
    sinal.abort()
    await reconciliarIdentidade(sid, a)
    continuar()
    await expect(escrita).rejects.toThrow(/cancelada/)
    expect(consultarUpload(sid, a, upload.uploadId).state).toBe('cancelado')
    resetDatabase()
    await reconciliarIdentidade(sid, a, {}, { todos: true })
    expect(consultarUpload(sid, a, upload.uploadId).state).toBe('cancelado')
    expect(await listarFontesConversa(sid, a)).toEqual([])
  })
  it('publicação concluída vence cancelamento tardio e permanece após reinício', async () => {
    const bytes = Buffer.from('item concluído')
    const upload = await admitirUpload({ sessionId: sid, chatId: a, name: 'concluido.txt', declaredBytes: bytes.length, mode: 'copy', scope: 'chat', workspaceRoot: null })
    const sinal = new AbortController()
    const fila = <T>(operacao: () => Promise<T>): Promise<T> => withSessionPersistenceQueue(sid, async () => {
      const resultado = await operacao()
      sinal.abort() // cancelamento antes do recibo, mas depois do commit
      return resultado
    })
    const recibo = await receberConteudo(sid, a, upload.uploadId, Readable.from([bytes]), { fila, sinalPublicacao: sinal.signal })
    expect(recibo.state).toBe('pronto')
    resetDatabase()
    await reconciliarIdentidade(sid, a, {}, { todos: true })
    expect((await listarFontesConversa(sid, a)).map(fonte => fonte.nome)).toEqual(['concluido.txt'])
  })
  it('extrações simultâneas usam identidades separadas e preservam os dois resultados', async () => {
    const id = await anexar(a, 'concorrente.zip', zipDeTeste([{ nome: 'nota.txt', bytes: Buffer.from('mesmo conteúdo') }]))
    const [primeira, segunda] = await Promise.all([
      extrairItemZipConversa(sid, a, id, 0), extrairItemZipConversa(sid, a, id, 0),
    ])
    expect(primeira.artifactId).not.toBe(segunda.artifactId)
    expect((await lerFonteConversa(sid, a, primeira.artifactId, 100)).bytes.toString()).toBe('mesmo conteúdo')
    expect((await lerFonteConversa(sid, a, segunda.artifactId, 100)).bytes.toString()).toBe('mesmo conteúdo')
    expect((await listarFontesConversa(sid, a))).toHaveLength(3)
  })
  it('extrai para o app mesmo quando a conversa possui pasta de projeto', async () => {
    const workspace = join(base, 'projeto'); mkdirSync(workspace)
    const registro = getSessionRecord(sid)!
    const sessao = JSON.parse(registro.sessionJson)
    sessao.workspacePath = workspace; sessao.contexto = { tipo: 'workspace' }
    upsertSessionRecord({ ...registro, workspacePath: workspace, contextKind: 'workspace', sessionJson: JSON.stringify(sessao) })
    const id = await anexar(a, 'projeto.zip', zipDeTeste([{ nome: 'fora/nota.txt', bytes: Buffer.from('privado') }]))
    const item = await extrairItemZipConversa(sid, a, id, 0)
    expect((await lerArtigo(item.artifactId)).caminho).toContain(join('uploads', 'chats', sid, a))
    expect((await lerArtigo(item.artifactId)).caminho.startsWith(workspace)).toBe(false)
    expect((await lerFonteConversa(sid, a, item.artifactId, 100)).bytes.toString()).toBe('privado')
  })
  it('extrai somente texto UTF-8 limitado e informa quando outros formatos não podem ser analisados', async () => {
    const texto = await anexar(a, 'nota.txt', Buffer.from('olá\nlinha 2'))
    expect(await inspecionarTextoConversa(sid, a, texto)).toEqual({ disponivel: true, representacao: 'texto UTF-8', nome: 'nota.txt', texto: 'olá\nlinha 2' })
    await expect(inspecionarTextoConversa(sid, b, texto)).rejects.toThrow()
    const falso = await anexar(a, 'falso.txt', Buffer.from([0xff, 0x00, 0x80]))
    expect(await inspecionarTextoConversa(sid, a, falso)).toMatchObject({ disponivel: false })
    const pdf = await anexar(a, 'documento.pdf', Buffer.from('%PDF-1.4\nsem leitor'))
    expect(await inspecionarTextoConversa(sid, a, pdf)).toMatchObject({ disponivel: false, motivo: expect.stringMatching(/PDF/) })
    const audio = await anexar(a, 'voz.wav', Buffer.from('RIFFxxxxxxxxWAVE'))
    expect(await inspecionarTextoConversa(sid, a, audio)).toMatchObject({ disponivel: false, motivo: expect.stringMatching(/áudio/i) })
    const video = await anexar(a, 'video.mp4', Buffer.from('0000ftypisom'))
    expect(await inspecionarTextoConversa(sid, a, video)).toMatchObject({ disponivel: false, motivo: expect.stringMatching(/analisar_video/) })
  })
  it('prepara autorização vinculada ao ZIP e só extrai quando a chamada aprovada é executada', async () => {
    const id = await anexar(a, 'arquivo.zip', zipDeTeste([{ nome: 'dados/segredo.txt', bytes: Buffer.from('a resposta é 742') }]))
    await expect(prepararInspecaoAgente({ sessionId: sid, chatId: b }, { acao: 'listar_zip', artifactId: id })).rejects.toThrow()
    const plano = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'extrair_zip', artifactId: id, indice: 0 })
    expect(plano.previa).toContain('índice 0')
    expect(plano.previa).not.toContain('dados/segredo.txt')
    expect((await listarFontesConversa(sid, a))).toHaveLength(1)
    const resultado = await plano.executar()
    expect(resultado.ok).toBe(true)
    const publicado = JSON.parse(resultado.conteudo!) as { artifactId: string }
    expect((await lerFonteConversa(sid, a, publicado.artifactId, 128)).bytes.toString()).toBe('a resposta é 742')
    await expect(plano.executar()).rejects.toThrow()
    const leitura = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: publicado.artifactId })
    expect(leitura.previa).toContain('segredo.txt')
    expect((await leitura.executar()).conteudo).toContain('a resposta é 742')
  })
  it('recusa fonte alterada depois da prévia em vez de transmitir bytes novos', async () => {
    const id = await anexar(a, 'texto.txt', Buffer.from('original'))
    const plano = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: id })
    expect(plano.origem).toMatchObject({ acao: 'ler', artifactId: id, sha256: expect.stringMatching(/^[a-f0-9]{64}$/) })
    writeFileSync(join((await resolverRaizExplorer(sid, a)).raiz, 'texto.txt'), 'alterado')
    await expect(plano.validarFonte()).rejects.toThrow()
    await expect(plano.executar()).rejects.toThrow()
  })
  it('a identidade da fonte e do catálogo pode ser revalidada após a execução local', async () => {
    const id = await anexar(a, 'texto.txt', Buffer.from('original'))
    const ler = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: id })
    const listar = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'listar' })
    expect(listar.origem).toMatchObject({ acao: 'listar', sha256: expect.stringMatching(/^[a-f0-9]{64}$/) })
    await ler.executar(); await listar.executar()
    await expect(ler.validarFonte()).resolves.toBeUndefined()
    await expect(listar.validarFonte()).resolves.toBeUndefined()
    await anexar(a, 'outro.txt', Buffer.from('outro'))
    await expect(listar.validarFonte()).rejects.toThrow()
    writeFileSync(join((await resolverRaizExplorer(sid, a)).raiz, 'texto.txt'), 'alterado')
    await expect(ler.validarFonte()).rejects.toThrow()
  })
  it.each(['falso.wav', 'falso.txt'])('confirma a representação real de PDF disfarçado como %s', async nome => {
    const { pdfDeTeste } = await import('./pdfFixture.test-helper')
    const id = await anexar(a, nome, pdfDeTeste('Conteudo sintetico 742'))
    const spy = vi.spyOn(leitorPdf, 'extrairTextoPdf')
    try {
      const plano = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: id })
      expect(plano.previa).toContain('texto extraído de PDF (sem OCR)')
      expect(plano.previa).not.toContain('Transcrever localmente')
      expect(spy).not.toHaveBeenCalled()
      const resultado = await plano.executar()
      expect(JSON.parse(resultado.conteudo!)).toMatchObject({ disponivel: true, representacao: 'texto extraído de PDF', texto: expect.stringContaining('Conteudo sintetico 742') })
    } finally { spy.mockRestore() }
  })
  it('não interpreta PDF nem ZIP apenas para preparar a confirmação; cancelar não executa', async () => {
    const { pdfDeTeste } = await import('./pdfFixture.test-helper')
    const idPdf = await anexar(a, 'amostra.pdf', pdfDeTeste('Marcador privado'))
    const idZip = await anexar(a, 'amostra.zip', zipDeTeste([{ nome: 'privado.txt', bytes: Buffer.from('segredo') }]))
    const pdfSpy = vi.spyOn(leitorPdf, 'extrairTextoPdf')
    const zipSpy = vi.spyOn(zipSeguro, 'listarZipSeguro')
    try {
      const ctrl = new AbortController()
      const planoPdf = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: idPdf }, ctrl.signal)
      const planoZip = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'listar_zip', artifactId: idZip }, ctrl.signal)
      expect(pdfSpy).not.toHaveBeenCalled()
      expect(zipSpy).not.toHaveBeenCalled()
      ctrl.abort()
      await expect(planoPdf.executar()).rejects.toThrow()
      await expect(planoZip.executar()).rejects.toThrow()
      expect(pdfSpy).not.toHaveBeenCalled()
      expect(zipSpy).not.toHaveBeenCalled()
    } finally { pdfSpy.mockRestore(); zipSpy.mockRestore() }
  })
  it('só reutiliza nomes de ZIP após listagem autorizada e para mesma versão', async () => {
    const id = await anexar(a, 'arquivo.zip', zipDeTeste([{ nome: 'dado/nota.txt', bytes: Buffer.from('conteúdo') }]))
    const antes = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'extrair_zip', artifactId: id, indice: 0 })
    expect(antes.previa).not.toContain('dado/nota.txt')
    const listagem = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'listar_zip', artifactId: id })
    await listagem.executar()
    const depois = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'extrair_zip', artifactId: id, indice: 0 })
    expect(depois.previa).toContain('dado/nota.txt')
    const raiz = (await resolverRaizExplorer(sid, a)).raiz
    writeFileSync(join(raiz, 'arquivo.zip'), zipDeTeste([{ nome: 'novo.txt', bytes: Buffer.from('outro') }]))
    const mudado = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'extrair_zip', artifactId: id, indice: 0 })
    expect(mudado.previa).not.toContain('dado/nota.txt')
    expect(mudado.previa).not.toContain('novo.txt')
  })
  it('extrai texto de PDF local sintético, sem tratar PDF danificado como texto', async () => {
    const { pdfDeTeste } = await import('./pdfFixture.test-helper')
    const id = await anexar(a, 'amostra.pdf', pdfDeTeste('Valor sintetico 742'))
    const plano = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: id })
    expect(plano.previa).toContain('texto extraído de PDF')
    expect((await plano.executar()).conteudo).toContain('Valor sintetico 742')
    const ruim = await anexar(a, 'quebrado.pdf', Buffer.from('%PDF-1.4\nquebrado'))
    const fallback = await prepararInspecaoAgente({ sessionId: sid, chatId: a }, { acao: 'ler', artifactId: ruim })
    expect((await fallback.executar()).resumo).toMatch(/PDF/)
  })
  it('recusa tamanho e chat removido; adulteração do original não substitui trabalho', async () => {
    const id = await anexar(a, 'arquivo.txt', Buffer.from('conteudo'))
    await expect(lerFonteConversa(sid, a, id, 3)).rejects.toThrow()
    const path = (await lerArtigo(id)).caminho
    writeFileSync(path, 'alterado')
    expect((await lerFonteConversa(sid, a, id, 100)).bytes.toString()).toBe('conteudo')
    await expect(lerArtigo(id)).rejects.toThrow()
    const registro = getSessionRecord(sid)!
    const sessao = JSON.parse(registro.sessionJson); sessao.chats = sessao.chats.filter((c: { id: string }) => c.id !== a)
    upsertSessionRecord({ ...registro, sessionJson: JSON.stringify(sessao) })
    await expect(listarFontesConversa(sid, a)).rejects.toThrow()
  })
})
