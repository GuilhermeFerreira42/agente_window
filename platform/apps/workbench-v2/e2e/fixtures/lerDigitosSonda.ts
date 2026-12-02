import { PNG } from 'pngjs'

const digitos = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']
export function lerDigitos(bytes: Buffer): string {
  const imagem = PNG.sync.read(bytes)
  return Array.from({ length: 5 }, (_, p) => String(digitos.indexOf(Array.from({ length: 15 }, (_, i) => imagem.data[((Math.floor(i / 3) + 1) * 12 + 6) * imagem.width * 4 + ((i % 3 + 1 + p * 4) * 12 + 6) * 4] < 128 ? '1' : '0').join('')))).join('')
}
