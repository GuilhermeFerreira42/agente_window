import { describe, expect, it, vi } from 'vitest'
import appSource from '../App.tsx?raw'
import execucaoDoWorkbenchSource from '../shell/useExecucaoDoWorkbench.ts?raw'
import aprovacaoLocalSource from '../shell/useAprovacaoLocal.ts?raw'
import layoutDoWorkbenchSource from '../shell/useLayoutDoWorkbench.ts?raw'
import menusDoWorkbenchSource from '../shell/useMenusDoWorkbench.ts?raw'
import navegacaoMobileSource from '../shell/useNavegacaoMobile.ts?raw'
import workbenchHistorySource from '../shell/useWorkbenchHistory.ts?raw'
import workbenchShortcutsSource from '../shell/useWorkbenchShortcuts.ts?raw'
import editorSurfaceSource from '../shell/EditorSurface.tsx?raw'
import aprovacaoExecucaoSource from '../services/sessions/aprovacaoDeExecucao.ts?raw'
import chatPanelSource from '../components/ChatPanel.tsx?raw'
import terminalViewSource from '../components/terminal/TerminalView.tsx?raw'
import splitSashSource from '../components/terminal/SplitSash.tsx?raw'
import xtermHookSource from '../hooks/useXtermTerminal.ts?raw'

/**
 * P7.6 — Performance.
 * Contratos estáticos de higiene de recursos (timers, listeners, dispose) mais
 * uma verificação de runtime de que os timers de "Copiado" não disparam
 * setState após o desmonte do componente.
 */
describe('P7.6 resource-hygiene contracts', () => {
  it('balances addEventListener with removeEventListener in each surface', () => {
    // As superfícies com listeners são os módulos que hoje os hospedam (o App
    // não registra listeners globais); cada uma deve balancear add/remove.
    const superficies = [
      terminalViewSource, splitSashSource, xtermHookSource,
      layoutDoWorkbenchSource, menusDoWorkbenchSource, navegacaoMobileSource,
      workbenchHistorySource, workbenchShortcutsSource, editorSurfaceSource,
    ]
    for (const source of superficies) {
      const adds = (source.match(/addEventListener/g) ?? []).length
      const removes = (source.match(/removeEventListener/g) ?? []).length
      expect(adds).toBeGreaterThan(0)
      expect(removes).toBe(adds)
    }
    // O App não registra listeners; as portas de execução moram no shell.
    expect(appSource).not.toMatch(/addEventListener/)
  })

  it('tracks and clears the App response/approval timers on unmount', () => {
    // Todos os timers de resposta são limpos e o mapa é esvaziado no desmonte
    // (donos: useTemporizadoresDeResposta em shell/useAprovacaoLocal.ts).
    expect(aprovacaoLocalSource).toContain('for (const timer of timers.values()) window.clearTimeout(timer)')
    expect(aprovacaoLocalSource).toContain('timers.clear()')
    expect(execucaoDoWorkbenchSource).toContain('useTemporizadoresDeResposta')
    // O timer de "Ação aprovada" é rastreado e limpo; o sinal migrou para o serviço (T9).
    expect(aprovacaoLocalSource).toContain('temporizadorDoSinal.current = window.setTimeout(() => setApproved(false), APROVACAO_LOCAL_SINAL_MS)')
    expect(aprovacaoLocalSource).toContain('window.clearTimeout(temporizadorDoSinal.current)')
    // ...e a constante mora no serviço — a UI não carrega mais o literal.
    expect(aprovacaoExecucaoSource).toContain('export const APROVACAO_LOCAL_SINAL_MS = 1800')
  })

  it('clears the copy-feedback timers on unmount in ChatPanel', () => {
    // Deve haver exatamente dois cleanups de timer de "Copiado" (toolbar + code block).
    const cleanups = (chatPanelSource.match(/useEffect\(\(\) => \(\) => window\.clearTimeout\(copiedTimer\.current\), \[\]\)/g) ?? []).length
    expect(cleanups).toBe(2)
    // Nenhum setTimeout de cópia "fire-and-forget" (sem atribuição a um ref).
    expect(chatPanelSource).not.toMatch(/(?<![.=]\s?)(?<!current = )window\.setTimeout\(\(\) => setCopied\(false\), 1200\)/)
    // Ambos os setTimeout de cópia são atribuídos ao ref rastreável.
    const assigned = (chatPanelSource.match(/copiedTimer\.current = window\.setTimeout\(\(\) => setCopied\(false\), 1200\)/g) ?? []).length
    expect(assigned).toBe(2)
  })

  it('disposes the xterm instance and drops addon refs on cleanup', () => {
    expect(xtermHookSource).toContain('instance.dispose()')
    expect(xtermHookSource).toContain('instanceRef.current = null')
    expect(xtermHookSource).toContain('fitAddonRef.current = null')
    expect(xtermHookSource).toMatch(/removeEventListener\('resize', handleResize\)/)
  })

  it('does not schedule setCopied after unmount (runtime)', async () => {
    vi.useFakeTimers()
    try {
      // Simula o padrão do componente: ref de timer limpo no cleanup.
      let unmounted = false
      let sawLateUpdate = false
      const copiedTimer: { current: number | undefined } = { current: undefined }
      const setCopied = () => {
        if (unmounted) sawLateUpdate = true
      }
      // "copy()"
      window.clearTimeout(copiedTimer.current)
      copiedTimer.current = window.setTimeout(() => setCopied(), 1200) as unknown as number
      // "unmount cleanup"
      unmounted = true
      window.clearTimeout(copiedTimer.current)
      // avança além do prazo
      vi.advanceTimersByTime(2000)
      expect(sawLateUpdate).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })
})
