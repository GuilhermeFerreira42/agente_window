import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { utils } from 'playwright-core/lib/coreBundle'

const [baseDir, candidataDir, diffPath] = process.argv.slice(2)
if (!baseDir || !candidataDir || !diffPath) {
  console.error('Uso: node scripts/comparar-regressao-visual.mjs <pasta-base> <pasta-candidata> <diff.png>')
  process.exit(2)
}

function lerMedidas(pasta) {
  const medidas = JSON.parse(readFileSync(join(pasta, 'medidas.json'), 'utf8'))
  for (const campo of ['x', 'y', 'width', 'height']) {
    if (!Number.isFinite(medidas[campo])) throw new Error(`Medida inválida em ${pasta}: ${campo}`)
  }
  return medidas
}

const base = readFileSync(join(baseDir, 'tela.png'))
const candidata = readFileSync(join(candidataDir, 'tela.png'))
const medidasBase = lerMedidas(baseDir)
const medidasCandidata = lerMedidas(candidataDir)
const deltas = Object.fromEntries(['x', 'y', 'width', 'height'].map(campo => [
  campo, Math.abs(medidasCandidata[campo] - medidasBase[campo]),
]))
const estiloBase = medidasBase.estilo ?? {}
const estiloCandidata = medidasCandidata.estilo ?? {}
const estilosDiferentes = [...new Set([...Object.keys(estiloBase), ...Object.keys(estiloCandidata)])]
  .filter(campo => estiloBase[campo] !== estiloCandidata[campo])
const mesmaResolucao = [16, 20].every(offset => base.readUInt32BE(offset) === candidata.readUInt32BE(offset))
const resultado = utils.getComparator('image/png')(candidata, base, { threshold: 0, maxDiffPixels: 0 })
const pixels = resultado ? Number(resultado.errorMessage.match(/(\d+) pixels \(ratio /)?.[1]) : 0
const percentual = mesmaResolucao && Number.isFinite(pixels)
  ? 100 * pixels / (base.readUInt32BE(16) * base.readUInt32BE(20)) : null
if (resultado?.diff) writeFileSync(diffPath, resultado.diff)
const passou = percentual !== null && percentual <= 0.5 && Object.values(deltas).every(delta => delta <= 1)
console.log(JSON.stringify({
  resultado: passou ? 'PASSOU' : 'FALHOU',
  percentual,
  deltas,
  estilosDiferentes,
  base: join(baseDir, 'tela.png'),
  candidata: join(candidataDir, 'tela.png'),
  diff: resultado?.diff ? diffPath : null,
}, null, 2))
process.exitCode = passou ? 0 : 1
