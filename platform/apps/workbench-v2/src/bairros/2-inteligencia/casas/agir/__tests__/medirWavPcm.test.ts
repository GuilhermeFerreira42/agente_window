// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { medirDuracaoWavPcm } from '../server/medirWavPcm'
import { wavDeSequencia } from '../server/fixturesMultimodais'

function amostras8(taxa: number, quantidade: number): Buffer {
  const dados = quantidade, b = Buffer.alloc(44 + dados + dados % 2)
  b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa, 28)
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(dados, 40)
  return b
}

describe('medição de WAV PCM estrito', () => {
  it('mede a fixture e arredonda fração de milissegundo para cima', () => {
    const wav = wavDeSequencia(2, 3)
    expect(medirDuracaoWavPcm(wav)).toBe((wav.length - 44) / 2 * 1000 / 16000)
    expect(medirDuracaoWavPcm(amostras8(44100, 1))).toBe(1)
    expect(medirDuracaoWavPcm(amostras8(44100, 441))).toBe(10)
  })
  it.each([
    ['RIFF inválido', (b: Buffer) => b.write('JUNK', 0)],
    ['assinatura RIFF com bit alto', (b: Buffer) => { b[0] |= 0x80 }],
    ['assinatura WAVE com bit alto', (b: Buffer) => { b[8] |= 0x80 }],
    ['assinatura data com bit alto', (b: Buffer) => { b[36] |= 0x80 }],
    ['tamanho RIFF menor', (b: Buffer) => b.writeUInt32LE(b.length - 9, 4)],
    ['sem WAVE', (b: Buffer) => b.write('NOPE', 8)],
    ['fmt estendido', (b: Buffer) => b.writeUInt32LE(18, 16)],
    ['codec não PCM', (b: Buffer) => b.writeUInt16LE(3, 20)],
    ['sem canais', (b: Buffer) => b.writeUInt16LE(0, 22)],
    ['taxa zero', (b: Buffer) => b.writeUInt32LE(0, 24)],
    ['taxa de bytes inconsistente', (b: Buffer) => b.writeUInt32LE(1, 28)],
    ['alinhamento inconsistente', (b: Buffer) => b.writeUInt16LE(3, 32)],
    ['bits inválidos', (b: Buffer) => b.writeUInt16LE(12, 34)],
    ['chunk não é data', (b: Buffer) => b.write('LIST', 36)],
    ['dados truncados', (b: Buffer) => b.writeUInt32LE(b.length, 40)],
    ['dados não alinhados', (b: Buffer) => b.writeUInt32LE(b.length - 45, 40)],
  ])('recusa %s', (_nome, alterar) => {
    const wav = wavDeSequencia(2, 3); alterar(wav)
    expect(medirDuracaoWavPcm(wav)).toBeNull()
  })
  it('recusa bytes extras, chunks adicionais, truncamento e arquivos enormes', () => {
    const wav = wavDeSequencia(2, 3), extra = Buffer.concat([wav, Buffer.alloc(8)])
    extra.writeUInt32LE(extra.length - 8, 4)
    expect(medirDuracaoWavPcm(extra)).toBeNull()
    expect(medirDuracaoWavPcm(wav.subarray(0, 43))).toBeNull()
    expect(medirDuracaoWavPcm(Buffer.alloc(4 * 1024 * 1024 + 1))).toBeNull()
  })
})
