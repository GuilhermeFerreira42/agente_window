// T3 — o roteador de fecha-aba no shell: abas do módulo pedem ao módulo
// (attach.requestCloseTab), abas nativas vão ao hook nativo, e sem corpo
// central montado NADA é descartado (D148 §4 / D147 §5).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarFechamentoDeAba } from './fechamentoDeAba'
import { idDaAbaDoModulo } from './ponteAnexo'
import type { Aba } from './abas'
import type { WorkspaceUri } from '../modules/explorer-search/contract'

const tabArquivo: Aba = { id: 'x', title: 'a.ts', type: 'file' }
const tabDiff: Aba = { id: 'x', title: 'Changes', type: 'diff' }
const uri = '/projeto/a.ts' as unknown as WorkspaceUri
const idModuloReal = idDaAbaDoModulo('s1', uri)

function portasFake(overrides: Partial<Parameters<typeof criarFechamentoDeAba>[0]> = {}) {
  const calls = { requestCloseTab: vi.fn(), closeNativeTab: vi.fn() }
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const portas = {
    editorTabs: [{ ...tabArquivo, id: 'native-1', type: 'file' }] as Aba[],
    abasProjetadas: [] as Aba[],
    sidePaneState: 'editor+detail' as const,
    haAbasDoCorpoCentral: true,
    moduloMontaCentro: true,
    requestCloseTab: calls.requestCloseTab,
    closeNativeTab: calls.closeNativeTab,
    sessaoAtivaId: 's1',
    ...overrides,
  }
  return { calls, warn, portas, fechar: criarFechamentoDeAba(portas).fecharAba }
}

beforeEach(() => vi.restoreAllMocks())
afterEach(() => vi.restoreAllMocks())

describe('criarFechamentoDeAba (T3)', () => {
  it('aba do módulo pede ao módulo e nunca chama closeEditorTabs', () => {
    const { calls, fechar } = portasFake({ abasProjetadas: [{ ...tabArquivo, id: idModuloReal }] })
    fechar(idModuloReal)
    expect(calls.requestCloseTab).toHaveBeenCalledWith({ sessionId: 's1', uri })
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
  })
  it('aba do módulo em detail-only não fecha (R-081)', () => {
    const { calls, fechar } = portasFake({ abasProjetadas: [{ ...tabArquivo, id: idModuloReal }], sidePaneState: 'detail-only' })
    fechar(idModuloReal)
    expect(calls.requestCloseTab).not.toHaveBeenCalled()
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
  })
  it('sem corpo central montado: nada é descartado e há console.warn (D148 §4 / D147 §5)', () => {
    const { calls, warn, fechar } = portasFake({ abasProjetadas: [{ ...tabArquivo, id: idModuloReal }], haAbasDoCorpoCentral: false })
    fechar(idModuloReal)
    expect(calls.requestCloseTab).not.toHaveBeenCalled()
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('nada foi descartado')
  })
  it('módulo sem montagem no centro também só avisa', () => {
    const { calls, warn, fechar } = portasFake({ abasProjetadas: [{ ...tabArquivo, id: idModuloReal }], moduloMontaCentro: false })
    fechar(idModuloReal)
    expect(calls.requestCloseTab).not.toHaveBeenCalled()
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
    expect(warn).toHaveBeenCalledTimes(1)
  })
  it('aba nativa fechável vai ao hook nativo com a sessão ativa', () => {
    const { calls, fechar } = portasFake()
    fechar('native-1')
    expect(calls.closeNativeTab).toHaveBeenCalledWith('native-1', 's1')
    expect(calls.requestCloseTab).not.toHaveBeenCalled()
  })
  it('aba nativa gerenciada em detail-only não fecha (E13/R-081)', () => {
    const { calls, fechar } = portasFake({ editorTabs: [{ ...tabDiff, id: 'native-diff' }], sidePaneState: 'detail-only' })
    fechar('native-diff')
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
  })
  it('id desconhecido: nada acontece', () => {
    const { calls, fechar } = portasFake()
    fechar('nao-existe')
    expect(calls.closeNativeTab).not.toHaveBeenCalled()
    expect(calls.requestCloseTab).not.toHaveBeenCalled()
  })
})
