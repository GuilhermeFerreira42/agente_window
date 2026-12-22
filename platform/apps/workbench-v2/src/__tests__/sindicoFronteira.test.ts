import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { describe, expect, it } from 'vitest'

const fonte = (relativo: string) => readFileSync(new URL(relativo, import.meta.url), 'utf8')
const app = fonte('../App.tsx')
const fronteiras = ['../App.tsx', '../shell/WorkbenchShell.tsx', '../shell/WorkbenchMain.tsx']

describe('fronteira da composição do workbench', () => {
  it.each(fronteiras)('delega IO e efeitos em %s', arquivo => {
    const codigo = fonte(arquivo)
    expect(codigo).not.toMatch(/from ['"][^'"]*\/(?:sessionsClient|historyAccessClient|sessionRecovery)['"]/u)
    expect(codigo).not.toMatch(/\b(?:useEffect|useLayoutEffect|addEventListener|setTimeout|clearTimeout|fetch)\s*\(/u)
    expect(codigo).not.toMatch(/\b(?:window\.localStorage|navigator\.clipboard|crypto\.randomUUID)\b/u)
    expect(codigo).not.toMatch(/\.current\s*=(?!=)/u)
  })

  it('mantém somente estado visual na composição do App', () => {
    const estado = [...app.matchAll(/const \[([^,]+),\s*[^\]]+\] = useState\b/gu)].map(match => match[1])
    expect(estado).toEqual(['fonteHistorica', 'auxiliaryTab'])
    const refs = [...app.matchAll(/const (\w+) = useRef\b/gu)].map(match => match[1])
    expect(refs).toEqual(['editorContentVisibleRef'])
    expect(app).not.toMatch(/from ['"][^'"]*\/modules\/explorer-search\//u)
  })

  it.each(fronteiras.slice(1))('mantém o shell visual sem estado próprio em %s', arquivo => {
    expect(fonte(arquivo)).not.toMatch(/\b(?:useState|useReducer|useRef)\s*[<(]/u)
  })
})
