// Medição LOCAL, sem decodificação nem rede, somente sobre bytes já lidos
// sob autorização. A aceitação é intencionalmente estreita: RIFF/WAVE PCM
// canônico, um único fmt e um único data, sem chunks de reprodução ambígua.
// Isso não comprova suporte nem limites do provedor.
const MAX_BYTES = 4 * 1024 * 1024
const CABECALHO_PCM_BYTES = 44
export const TAXA_MINIMA_WAV_INLINE = 8000

/** Limite superior, condicionado à validação PCM do executor e do transporte. */
export function limiteSuperiorDuracaoWavInline(bytes: number): number | null {
  if (!Number.isSafeInteger(bytes) || bytes <= CABECALHO_PCM_BYTES || bytes > MAX_BYTES) return null
  // O mínimo transportável é mono, 8 bits, 8 kHz. Bytes de padding só aumentam a estimativa.
  return Math.ceil((bytes - CABECALHO_PCM_BYTES) / (TAXA_MINIMA_WAV_INLINE / 1000))
}

/** Duração conservadora em milissegundos, ou null quando não comprovável. */
export function medirDuracaoWavPcm(bytes: Buffer): number | null {
  if (!Buffer.isBuffer(bytes) || bytes.length < 45 || bytes.length > MAX_BYTES ||
      bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.readUInt32LE(4) !== bytes.length - 8 ||
      bytes.toString('latin1', 8, 16) !== 'WAVEfmt ' || bytes.readUInt32LE(16) !== 16 ||
      bytes.readUInt16LE(20) !== 1 || bytes.toString('latin1', 36, 40) !== 'data') return null
  const canais = bytes.readUInt16LE(22), taxa = bytes.readUInt32LE(24), taxaBytes = bytes.readUInt32LE(28)
  const alinhamento = bytes.readUInt16LE(32), bits = bytes.readUInt16LE(34), tamanho = bytes.readUInt32LE(40)
  if (canais < 1 || canais > 8 || taxa < TAXA_MINIMA_WAV_INLINE || taxa > 768_000 || ![8, 16, 24, 32].includes(bits) ||
      alinhamento !== canais * bits / 8 || taxaBytes !== taxa * alinhamento || tamanho < 1 ||
      tamanho % alinhamento !== 0 || bytes.length !== 44 + tamanho + (tamanho % 2)) return null
  return Math.ceil((tamanho / alinhamento) * 1000 / taxa)
}
