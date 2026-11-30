// Fixtures sintéticos efêmeros para sondas expressamente autorizadas.
// Nenhum dado, nome, caminho ou segredo do usuário é usado.
import { spawn } from 'node:child_process'
import { ambienteMultimidia } from '../../../../../server/session-persistence/attachments/ambienteMultimidia'

export function wavDeSinais(quantidade: number): Buffer {
  if (!Number.isSafeInteger(quantidade) || quantidade < 2 || quantidade > 6) throw new Error('Quantidade inválida.')
  const taxa = 16_000, sinal = 4000, silencio = 4000, amostras = quantidade * (sinal + silencio) + silencio
  const b = Buffer.alloc(44 + amostras * 2)
  b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(taxa, 24); b.writeUInt32LE(taxa * 2, 28)
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(amostras * 2, 40)
  for (let i = 0; i < quantidade; i++) for (let n = 0; n < sinal; n++) {
    // Envelope reduz estalos de início/fim sem mascarar o número de sinais.
    const envelope = Math.min(1, n / 160, (sinal - n - 1) / 160)
    const valor = Math.round(12000 * envelope * Math.sin(2 * Math.PI * 880 * n / taxa))
    b.writeInt16LE(valor, 44 + 2 * (silencio + i * (sinal + silencio) + n))
  }
  return b
}

/** Dois grupos separados por silêncio longo; impede comprovação por chute simples. */
export function wavDeSequencia(primeiro: number, segundo: number): Buffer {
  const a = wavDeSinais(primeiro), b = wavDeSinais(segundo)
  const silencio = Buffer.alloc(16_000 * 2 * 2)
  const dados = Buffer.concat([a.subarray(44), silencio, b.subarray(44)])
  const resultado = Buffer.concat([a.subarray(0, 44), dados])
  resultado.writeUInt32LE(resultado.length - 8, 4)
  resultado.writeUInt32LE(dados.length, 40)
  return resultado
}

/** Página 1 contém um código textual; página 2 contém uma figura colorida. */
export function pdfDeDesafio(codigo: string, cor: 'vermelho' | 'azul' | 'verde'): Buffer {
  if (!/^\d{5}$/u.test(codigo)) throw new Error('Código inválido.')
  const preenchimento = { vermelho: '1 0 0', azul: '0 0 1', verde: '0 1 0' }[cor]
  if (!preenchimento) throw new Error('Cor inválida.')
  const texto = `BT /F1 32 Tf 60 700 Td (${codigo}) Tj ET`
  const figura = `${preenchimento} rg\n100 300 300 300 re f`
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(texto)} >>\nstream\n${texto}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R >>',
    `<< /Length ${Buffer.byteLength(figura)} >>\nstream\n${figura}\nendstream`,
  ]
  let documento = '%PDF-1.4\n'
  const offsets = [0]
  objetos.forEach((objeto, i) => { offsets.push(Buffer.byteLength(documento)); documento += `${i + 1} 0 obj\n${objeto}\nendobj\n` })
  const xref = Buffer.byteLength(documento)
  documento += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  documento += offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  documento += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(documento)
}

const geradorVideo = String.raw`
import av, io, numpy as np, sys
try:
    codigo = sys.stdin.read(6)
    if len(codigo) != 5 or not codigo.isascii() or not codigo.isdigit(): raise ValueError('codigo')
    digitos = ['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111']
    saida = io.BytesIO()
    with av.open(saida, mode='w', format='mp4', options={'movflags':'frag_keyframe+empty_moov'}) as video:
        fluxo = video.add_stream('libx264' if sys.argv[1] == 'h264' else 'mpeg4', rate=4)
        fluxo.width = 240; fluxo.height = 96; fluxo.pix_fmt = 'yuv420p'; fluxo.codec_context.thread_count = 1
        for quadro in range(12):
            imagem = np.zeros((96, 240, 3), dtype=np.uint8)
            imagem[:,:,2] = 220
            if quadro >= 6:
                imagem[:,:,:] = 255
                for pos, digito in enumerate(codigo):
                    for i, bit in enumerate(digitos[int(digito)]):
                        if bit == '1':
                            x = 20 + pos * 42 + (i % 3) * 10
                            y = 20 + (i // 3) * 10
                            imagem[y:y+10, x:x+10, :] = 0
            for pacote in fluxo.encode(av.VideoFrame.from_ndarray(imagem, format='rgb24')): video.mux(pacote)
        for pacote in fluxo.encode(None): video.mux(pacote)
    dados = saida.getvalue()
    if not dados or len(dados) > 4194304: raise ValueError('tamanho')
    sys.stdout.buffer.write(dados)
except Exception:
    sys.exit(1)
`

/** Vídeo sem áudio; o número só aparece após a metade. Requer PyAV local. */
export async function videoDeDesafio(codigo: string, sinal?: AbortSignal, codec: 'h264' | 'mpeg4' = 'mpeg4'): Promise<Buffer | null> {
  const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON
  if (!python || !/^\d{5}$/u.test(codigo) || sinal?.aborted) return null
  return new Promise(resolve => {
    let terminou = false, tamanho = 0
    const partes: Buffer[] = []
    const filho = spawn(python, ['-I', '-c', geradorVideo, codec], { stdio: ['pipe', 'pipe', 'ignore'], env: ambienteMultimidia({ OMP_NUM_THREADS: '1' }), windowsHide: true })
    const finalizar = (bytes: Buffer | null) => {
      if (terminou) return
      terminou = true; clearTimeout(relogio); sinal?.removeEventListener('abort', cancelar)
      if (filho.exitCode === null) filho.kill()
      resolve(bytes)
    }
    const cancelar = () => finalizar(null)
    const relogio = setTimeout(cancelar, 15_000)
    sinal?.addEventListener('abort', cancelar, { once: true })
    if (sinal?.aborted) cancelar()
    filho.on('error', cancelar)
    filho.stdin.on('error', () => undefined)
    filho.stdout.on('data', (parte: Buffer) => { tamanho += parte.length; if (tamanho > 4 * 1024 * 1024) cancelar(); else partes.push(parte) })
    filho.on('close', codigoSaida => finalizar(codigoSaida === 0 ? Buffer.concat(partes) : null))
    filho.stdin.end(codigo)
  })
}
