// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getDatabase, resetDatabase } from './database'
import { raizPrivadaDaConversa } from './raizPrivadaChat'
import { limparRaizPrivadaDaSessao } from './limpezaExplorer'
import { lixeiraDoSistema } from './attachments/lixeira'

let base: string
beforeEach(() => { base = mkdtempSync(path.join(tmpdir(), 'mmi-limpeza-explorer-')); process.env.AGENTE_WINDOW_DATA_DIR = path.join(base, 'dados'); mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR); resetDatabase() })
afterEach(() => { resetDatabase(); delete process.env.AGENTE_WINDOW_DATA_DIR; rmSync(base, { recursive: true, force: true }) })
describe('limpeza da árvore privada', () => {
  it('verificar busca o destino perdido e só conclui quando a identidade estiver comprovada', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat')
    mkdirSync(a, { recursive: true })
    const destino = path.join(base, 'destino')
    const outro = path.join(base, 'outra-pasta')
    mkdirSync(outro)
    const mover = vi.fn(async (origem: string) => { renameSync(origem, destino); return { ok: false, efeitoIniciado: true } })
    const localizarPasta = vi.fn(async () => outro)
    const lixeira = { mover, localizarPasta }
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira })).toBe(false)
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira })).toBe(false)
    expect(localizarPasta).not.toHaveBeenCalled()
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira, verificacaoExplicita: true })).toBe(false)
    localizarPasta.mockResolvedValueOnce(destino)
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira, verificacaoExplicita: true })).toBe(true)
    expect(mover).toHaveBeenCalledTimes(1)
  })

  it.skipIf(process.platform !== 'win32')('Windows encontra na Lixeira a pasta descartável cujo ACK foi perdido', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat')
    mkdirSync(a, { recursive: true })
    writeFileSync(path.join(a, 'sintetico.txt'), 'dados descartáveis')
    const mover = vi.fn(async (origem: string) => {
      const resultado = await lixeiraDoSistema.mover(origem)
      expect(resultado.ok).toBe(true)
      return { ok: false, efeitoIniciado: true }
    })
    const lixeira = { ...lixeiraDoSistema, mover }
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira })).toBe(false)
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira, verificacaoExplicita: true })).toBe(true)
    expect(mover).toHaveBeenCalledTimes(1)
  }, 30_000)

  it('move para Lixeira toda a sessão sem tocar sessão vizinha', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'), b = raizPrivadaDaConversa('sessao-b', 'chat')
    mkdirSync(a, { recursive: true }); mkdirSync(b, { recursive: true })
    writeFileSync(path.join(a, 'trabalho.txt'), 'trabalho editado'); writeFileSync(path.join(b, 'vizinho.txt'), 'vizinho')
    const destino = path.join(base, 'lixeira')
    const mover = async (origem: string) => { renameSync(origem, destino); return { ok: true, destino } }
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover } })).toBe(true)
    expect(readFileSync(path.join(destino, path.basename(a), 'trabalho.txt'), 'utf8')).toBe('trabalho editado')
    expect(readFileSync(path.join(b, 'vizinho.txt'), 'utf8')).toBe('vizinho')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover } })).toBe(true)
  })
  it('recusa comprovada antes do efeito grava diagnóstico e permite retomada após reinício', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'), b = raizPrivadaDaConversa('sessao-b', 'chat')
    mkdirSync(a, { recursive: true }); mkdirSync(b, { recursive: true })
    writeFileSync(path.join(a, 'x'), 'dados'); writeFileSync(path.join(b, 'vizinho'), 'vizinho')
    const recusa = async () => ({ ok: false, efeitoIniciado: false, motivo: 'acesso negado em /perfil/pessoa/segredo' })
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: recusa } })).toBe(false)
    const registro = getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')
    expect(registro).toEqual({ state: 'preparado', motivo: 'lixeira-permissao' })
    expect(readFileSync(path.join(a, 'x'), 'utf8')).toBe('dados')
    resetDatabase()
    const destino = path.join(base, 'lixeira')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async (origem, opcoes) => {
      expect(await opcoes?.validar?.()).toBe(true)
      renameSync(origem, destino); return { ok: true, destino, efeitoIniciado: true }
    } } })).toBe(true)
    expect(readFileSync(path.join(destino, path.basename(a), 'x'), 'utf8')).toBe('dados')
    expect(readFileSync(path.join(b, 'vizinho'), 'utf8')).toBe('vizinho')
  })
  it('ACK perdido sem destino não vira sucesso nem mexe em projeto ou vizinho', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'), vizinho = raizPrivadaDaConversa('sessao-b', 'chat')
    const projeto = path.join(base, 'projeto'); mkdirSync(a, { recursive: true }); mkdirSync(vizinho, { recursive: true }); mkdirSync(projeto)
    writeFileSync(path.join(a, 'x'), 'dados'); writeFileSync(path.join(vizinho, 'x'), 'vizinho'); writeFileSync(path.join(projeto, 'x'), 'projeto')
    const destino = path.join(base, 'destino-oculto')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async origem => { renameSync(origem, destino); throw new Error('ACK perdido') } } })).toBe(false)
    resetDatabase()
    expect(await limparRaizPrivadaDaSessao('sessao-a')).toBe(false)
    expect(getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')).toEqual({ state: 'movendo', motivo: 'efeito-incerto' })
    expect(readFileSync(path.join(destino, path.basename(a), 'x'), 'utf8')).toBe('dados')
    expect(readFileSync(path.join(vizinho, 'x'), 'utf8')).toBe('vizinho'); expect(readFileSync(path.join(projeto, 'x'), 'utf8')).toBe('projeto')
  })
  it('efeito incerto com origem intacta não repete movimento após reinício', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true })
    const mover = async () => ({ ok: false, efeitoIniciado: true })
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover } })).toBe(false)
    resetDatabase(); let chamadas = 0
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => { chamadas++; return { ok: true } } } })).toBe(false)
    expect(chamadas).toBe(0)
    expect(getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')).toEqual({ state: 'movendo', motivo: 'efeito-incerto' })
  })
  it('mesmo com pedido explícito, efeito incerto e origem intacta não repetem a operação sem prova de ausência de efeito', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true }); writeFileSync(path.join(a, 'x'), 'preservado')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => ({ ok: false, efeitoIniciado: true }) } })).toBe(false)
    resetDatabase(); let chamadas = 0
    expect(await limparRaizPrivadaDaSessao('sessao-a', { verificacaoExplicita: true, lixeira: { mover: async () => { chamadas++; return { ok: true } } } })).toBe(false)
    expect(chamadas).toBe(0)
    expect(readFileSync(path.join(a, 'x'), 'utf8')).toBe('preservado')
  })
  it('registro antigo movendo sem destino comprovado permanece pendente mesmo por ação explícita', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true }); writeFileSync(path.join(a, 'x'), 'dados')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => ({ ok: false, efeitoIniciado: false }) } })).toBe(false)
    getDatabase().prepare("UPDATE explorer_cleanup SET state = 'movendo', motivo = NULL WHERE session_id = ?").run('sessao-a')
    resetDatabase(); let chamadas = 0
    const mover = async () => { chamadas++; return { ok: true } }
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover }, verificacaoExplicita: true })).toBe(false)
    expect(chamadas).toBe(0)
    expect(readFileSync(path.join(a, 'x'), 'utf8')).toBe('dados')
    expect(getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')).toEqual({ state: 'movendo', motivo: 'efeito-incerto' })
  })
  it('retomada incerta recusa ACK sem identidade comprovada do destino', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true })
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => ({ ok: false, efeitoIniciado: true }) } })).toBe(false)
    const mover = async () => ({ ok: true })
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover }, verificacaoExplicita: true })).toBe(false)
    expect(getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')).toEqual({ state: 'movendo', motivo: 'efeito-incerto' })
  })
  it('não movimenta origem trocada após o plano', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true })
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => ({ ok: false, efeitoIniciado: false }) } })).toBe(false)
    const raiz = path.dirname(a), deslocado = path.join(base, 'anterior')
    renameSync(raiz, deslocado); mkdirSync(a, { recursive: true })
    let chamadas = 0
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => { chamadas++; return { ok: true } } } })).toBe(false)
    expect(chamadas).toBe(0)
  })
  it('falha conserva árvore e retomada exige confirmação de identidade', async () => {
    const a = raizPrivadaDaConversa('sessao-a', 'chat'); mkdirSync(a, { recursive: true }); writeFileSync(path.join(a, 'x'), 'dados')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async () => ({ ok: false, efeitoIniciado: false }) } })).toBe(false)
    expect(readFileSync(path.join(a, 'x'), 'utf8')).toBe('dados')
    const destino = path.join(base, 'lixeira')
    expect(await limparRaizPrivadaDaSessao('sessao-a', { lixeira: { mover: async origem => { renameSync(origem, destino); return { ok: false, efeitoIniciado: true, destino } } } })).toBe(false)
    resetDatabase()
    expect(await limparRaizPrivadaDaSessao('sessao-a')).toBe(true)
    expect(getDatabase().prepare('SELECT state FROM explorer_cleanup WHERE session_id = ?').get('sessao-a')).toEqual({ state: 'concluido' })
  })
})
