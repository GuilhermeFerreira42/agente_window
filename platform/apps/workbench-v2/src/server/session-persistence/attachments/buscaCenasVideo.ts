// Seleção LOCAL de candidatos, não reconhecimento visual. O chamador deve
// autorizar, manter e revalidar o mesmo descritor e sua versão antes de enviar.
import { spawn } from 'node:child_process'
import type { FileHandle } from 'node:fs/promises'
import { ambienteMultimidia } from './ambienteMultimidia'

const programa = String.raw`
import av, json, sys
from fractions import Fraction
sys.stdin.buffer.seek(0)
with av.open(sys.stdin.buffer, mode='r', format='mov', options={'protocol_whitelist':'pipe','enable_drefs':'0'}) as entrada:
    duracao = (entrada.duration or 0) // 1000
    if not 3000 <= duracao <= 3600000 or len(entrada.streams.video) != 1 or len(entrada.streams.audio) > 1:
        raise ValueError('limites')
    video = entrada.streams.video[0]
    codec = video.codec_context
    if codec.name not in ('h264','mpeg4','hevc') or not 0 < codec.width <= 4096 or not 0 < codec.height <= 4096 or codec.width * codec.height > 8388608:
        raise ValueError('codec')
    codec.thread_count = 1
    base = video.time_base
    if base is None or base <= 0:
        raise ValueError('tempo')
    origem = Fraction(entrada.start_time or 0, 1000000)
    inicio = int(origem / base)
    anterior = None
    ultimo = -250
    cobertura = 0
    transicoes = []
    completo = True
    for indice, quadro in enumerate(entrada.decode(video)):
        if indice >= 108000:
            completo = False
            break
        if quadro.width != codec.width or quadro.height != codec.height:
            raise ValueError('dimensões alteradas')
        if quadro.pts is None:
            continue
        instante = int((quadro.pts - inicio) * base * 1000)
        if instante < 0 or instante >= duracao:
            continue
        cobertura = instante
        if instante - ultimo < 250:
            continue
        ultimo = instante
        imagem = quadro.to_ndarray(format='rgb24', width=48, height=27).astype('int16')
        if anterior is not None:
            diferenca = float(abs(imagem - anterior).mean())
            if diferenca >= 25:
                transicoes.append((diferenca, instante))
                if len(transicoes) > 64:
                    transicoes.sort(reverse=True)
                    transicoes = transicoes[:64]
        anterior = imagem
    if ultimo < 0:
        raise ValueError('sem quadro')
    completo = completo and cobertura >= max(0, duracao - 2000)
    transicoes.sort(reverse=True)
    escolhidas = []
    for intensidade, instante in transicoes:
        if all(abs(instante - item['instanteMs']) >= 1000 for item in escolhidas):
            escolhidas.append({'instanteMs': instante, 'intensidade': round(intensidade, 2)})
        if len(escolhidas) == 6:
            break
    print(json.dumps({'duracaoMs': duracao, 'coberturaMs': cobertura, 'completa': completo,
                      'transicoes': sorted(escolhidas, key=lambda x:x['instanteMs'])}))
`

export interface BuscaCenasVideo {
  duracaoMs: number
  coberturaMs: number
  completa: boolean
  /** Instantes candidatos, não confirmações de conteúdo ou cor. */
  transicoes: { instanteMs: number; intensidade: number }[]
}

/** Chamador fornece handle já autorizado; não abre caminhos nem envia conteúdo. */
let buscasEmCurso = 0
const MAX_BUSCAS = 2

export async function buscarCenasVideo(arquivo: FileHandle, sinal: AbortSignal): Promise<BuscaCenasVideo> {
  const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON
  if (!python || sinal.aborted || buscasEmCurso >= MAX_BUSCAS) throw new Error('Busca local de cenas indisponível ou cancelada.')
  buscasEmCurso++
  let filhoCriado = false
  try {
    const saida = await new Promise<string>((resolve, reject) => {
      const filho = spawn(python, ['-I', '-c', programa], { stdio: [arquivo.fd, 'pipe', 'ignore'],
        env: ambienteMultimidia({ OMP_NUM_THREADS: '1' }), windowsHide: true })
      filhoCriado = true
      let terminou = false, bytes = 0
      const partes: Buffer[] = []
      const terminar = (ok: boolean) => {
        if (terminou) return
        terminou = true; clearTimeout(timer); sinal.removeEventListener('abort', cancelar)
        if (ok && !sinal.aborted) resolve(Buffer.concat(partes).toString('utf8'))
        else reject(new Error('Busca local de cenas indisponível ou cancelada.'))
      }
      const cancelar = () => {
        if (filho.pid && filho.exitCode === null && process.platform === 'win32') {
          const arvore = spawn('taskkill.exe', ['/PID', String(filho.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
          arvore.once('error', () => filho.kill())
          arvore.once('close', codigo => { if (codigo !== 0) filho.kill() })
        } else filho.kill()
        filho.stdout?.destroy(); terminar(false)
      }
      const timer = setTimeout(cancelar, 120_000)
      sinal.addEventListener('abort', cancelar, { once: true })
      filho.stdout!.on('data', (parte: Buffer) => { bytes += parte.length; if (bytes > 16_384) cancelar(); else partes.push(parte) })
      filho.once('error', () => terminar(false))
      filho.once('close', codigo => { buscasEmCurso--; terminar(codigo === 0) })
      if (sinal.aborted) cancelar()
    })
    const resultado = JSON.parse(saida) as BuscaCenasVideo
    if (!Number.isSafeInteger(resultado.duracaoMs) || resultado.duracaoMs < 3000 || resultado.duracaoMs > 3600000 ||
        !Number.isSafeInteger(resultado.coberturaMs) || resultado.coberturaMs < 0 || resultado.coberturaMs >= resultado.duracaoMs ||
        typeof resultado.completa !== 'boolean' || !Array.isArray(resultado.transicoes) || resultado.transicoes.length > 6 ||
        resultado.transicoes.some(t => !Number.isSafeInteger(t.instanteMs) || t.instanteMs < 0 || t.instanteMs >= resultado.duracaoMs ||
          !Number.isFinite(t.intensidade) || t.intensidade < 25 || t.intensidade > 255)) throw new Error('Resultado de busca inválido.')
    return resultado
  } finally { if (!filhoCriado) buscasEmCurso-- }
}

/** Candidatos não são evidências; pontos extras reduzem, sem eliminar, lacunas. */
export function selecionarAlvosCenas(busca: BuscaCenasVideo): number[] {
  const escolhidos: number[] = []
  const adicionar = (tempo: number) => {
    if (escolhidos.length < 9 && tempo >= 0 && tempo < busca.duracaoMs &&
        escolhidos.every(antigo => Math.abs(antigo - tempo) >= 1000)) escolhidos.push(tempo)
  }
  for (const transicao of busca.transicoes) adicionar(transicao.instanteMs)
  for (const i of [1, 9, 5, 3, 7, 2, 4, 6, 8]) adicionar(Math.floor(busca.duracaoMs * i / 10))
  return escolhidos.sort((a, b) => a - b)
}
