import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const root = new URL('./', import.meta.url)
const logName = process.argv[2] ?? 'mc1-regression-frozen.log'
const log = readFileSync(new URL(logName, root), 'utf8').replace(/\x1b\[[0-9;]*m/g, '')
const normalize = s => s.replace(/\s+/g, ' ').trim()
const actual = [...new Set([...log.matchAll(/^\s*FAIL\s+src\/.*$/gm)].map(m => normalize(m[0])))].sort()
const expected = JSON.parse(readFileSync(new URL('modes-baseline.json', root), 'utf8')).actual.map(normalize).sort()
const novas = actual.filter(x => !expected.includes(x)), ausentes = expected.filter(x => !actual.includes(x))
const report = { baseline: process.argv[3] ?? '49692ef', log: logName, expected, actual, novas, ausentes,
  fingerprint: createHash('sha256').update(actual.join('\n')).digest('hex'), summary: log.match(/Test Files[^\n]*\n\s*Tests[^\n]*\n[^]*?Duration[^\n]*/)?.[0]?.slice(0, 500) }
writeFileSync(new URL(process.argv[4] ?? 'mc1-regression-comparison.json', root), JSON.stringify(report, null, 2))
console.log(JSON.stringify({ expected: expected.length, actual: actual.length, novas, ausentes, fingerprint: report.fingerprint, summary: report.summary }))
