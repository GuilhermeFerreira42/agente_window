import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
const app = 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2'
const repo = path.resolve(app, '../../..')
process.chdir(app)
const { ESLint } = createRequire(path.join(app, 'package.json'))('eslint')
const eslint = new ESLint({ cwd: app })
const atuais = await eslint.lintFiles(['.'])
const trackedChanges = new Set(execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim().split(/\r?\n/).map(s => s.replaceAll('\\', '/')))
const untracked = new Set(execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: repo, encoding: 'utf8' }).trim().split(/\r?\n/).map(s => s.replaceAll('\\', '/')))
let baseCount = 0, atualCount = 0
const novas = [], alterados = []
for (const r of atuais) {
  const rel = path.relative(repo, r.filePath).replaceAll('\\', '/')
  let old = r.messages
  const tracked = execFileSync('git', ['ls-files', '--', rel], { cwd: repo, encoding: 'utf8' }).trim()
  if (!tracked && untracked.has(rel)) old = []
  else if (trackedChanges.has(rel)) {
    const source = execFileSync('git', ['show', 'HEAD:' + rel], { cwd: repo, encoding: 'utf8', maxBuffer: 20e6 })
    const result = await eslint.lintText(source, { filePath: r.filePath }); old = result[0]?.messages ?? []
    alterados.push(rel)
  }
  const fingerprint = m => JSON.stringify([m.ruleId, m.severity, m.message])
  const contagem = new Map()
  for (const m of old) { const k = fingerprint(m); contagem.set(k, (contagem.get(k) ?? 0) + 1) }
  for (const m of r.messages) {
    const k = fingerprint(m), n = contagem.get(k) ?? 0
    if (n) contagem.set(k, n - 1); else novas.push({ file: rel, line: m.line, rule: m.ruleId, severity: m.severity, message: m.message })
  }
  baseCount += old.length; atualCount += r.messages.length
}
const report = { baseline: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(), baseCount, atualCount, novas, alterados }
writeFileSync(new URL('./mc1-lint-comparison.json', import.meta.url), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report))
