// Inspeção local dos bytes já autorizados; nunca usa caminho ou rede.
import { spawn } from 'node:child_process'
import { ambienteMultimidia } from '../../../../../server/session-persistence/attachments/ambienteMultimidia'

const programa = String.raw`
import av, io, sys
try:
    dados = sys.stdin.buffer.read(4194305)
    if len(dados) > 4194304: raise ValueError('tamanho')
    with av.open(io.BytesIO(dados), mode='r', format='mov', options={'protocol_whitelist': 'pipe'}) as video:
        if len(video.streams.video) != 1: raise ValueError('streams')
        stream = video.streams.video[0]
        codec = stream.codec_context
        if codec.name != sys.argv[1] or not 0 < codec.width <= 4096 or not 0 < codec.height <= 4096 or codec.width * codec.height > 16777216:
            raise ValueError('codec ou dimensoes')
        codec.thread_count = 1
        if next(video.decode(stream), None) is None: raise ValueError('quadro')
    sys.stdout.write('OK')
except Exception:
    sys.exit(1)
`

/** Não é transcodificação nem prova de duração, interpretação ou áudio. */
export async function verificarCodecVideo(bytes: Buffer, codec: 'h264' | 'mpeg4', sinal?: AbortSignal): Promise<boolean> {
  const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON
  if (!python || !['h264', 'mpeg4'].includes(codec) || sinal?.aborted || !Buffer.isBuffer(bytes) || bytes.length < 16 || bytes.length > 4 * 1024 * 1024) return false
  return new Promise(resolve => {
    let terminou = false, saida = ''
    const filho = spawn(python, ['-I', '-c', programa, codec], { stdio: ['pipe', 'pipe', 'ignore'], env: ambienteMultimidia({ OMP_NUM_THREADS: '1' }), windowsHide: true })
    const finalizar = (ok: boolean) => {
      if (terminou) return
      terminou = true; clearTimeout(relogio); sinal?.removeEventListener('abort', cancelar)
      if (filho.exitCode === null) filho.kill()
      resolve(ok)
    }
    const cancelar = () => finalizar(false)
    const relogio = setTimeout(cancelar, 15_000)
    sinal?.addEventListener('abort', cancelar, { once: true })
    if (sinal?.aborted) cancelar()
    filho.on('error', cancelar)
    filho.stdin.on('error', cancelar)
    filho.stdout.on('data', (dados: Buffer) => { saida += dados.toString('ascii'); if (saida.length > 2) cancelar() })
    filho.on('close', codigo => finalizar(codigo === 0 && saida === 'OK' && !sinal?.aborted))
    filho.stdin.end(bytes)
  })
}
