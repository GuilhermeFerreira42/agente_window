// Busca limitada com Whisper local. O chamador deve autorizar e revalidar
// a mesma fonte antes de usar ou transmitir qualquer transcrição.
import { spawn } from 'node:child_process'
import type { FileHandle } from 'node:fs/promises'
import { ambienteMultimidia } from './ambienteMultimidia'

const programa = String.raw`
import av, json, os, sys
import numpy as np
from fractions import Fraction

sys.stdin.buffer.seek(0)
with av.open(sys.stdin.buffer, mode='r', format='mov', options={'protocol_whitelist':'pipe','enable_drefs':'0'}) as entrada:
    duracao = (entrada.duration or 0) // 1000
    if not 3000 <= duracao <= 3600000 or len(entrada.streams.video) != 1 or len(entrada.streams.audio) > 1:
        raise ValueError('limites')
    video = entrada.streams.video[0].codec_context
    if video.name not in ('h264','mpeg4','hevc') or not 0 < video.width <= 4096 or not 0 < video.height <= 4096 or video.width * video.height > 8388608:
        raise ValueError('codec')
    audio = next(iter(entrada.streams.audio), None)
    if audio is None:
        print(json.dumps({'duracaoMs': duracao, 'coberturaMs': duracao, 'intervalos': [], 'completa': True, 'temAudio': False, 'segmentos': []}))
        sys.exit(0)
    audio.codec_context.thread_count = 1
    if not 0 < audio.codec_context.sample_rate <= 192000 or not 0 < audio.codec_context.channels <= 8 or not audio.time_base:
        raise ValueError('áudio')
    origem = Fraction(entrada.start_time or 0, 1000000)
    # Até quatro janelas distribuídas de 30s, incluindo início e fim.
    janela_ms = min(30000, duracao)
    inicios = sorted(set((duracao-janela_ms)*i//3 for i in range(4)))
    intervalos = []
    for inicio in inicios:
        fim = inicio + janela_ms
        if intervalos and inicio <= intervalos[-1]['fimMs']:
            intervalos[-1]['fimMs'] = max(fim, intervalos[-1]['fimMs'])
        else:
            intervalos.append({'inicioMs': inicio, 'fimMs': fim})
    cobertura = sum(x['fimMs']-x['inicioMs'] for x in intervalos)
    segmentos = []
    modelo = None
    for inicio in inicios:
        fim = inicio + janela_ms
        dados = np.zeros((janela_ms * 16,), dtype=np.float32)
        resampler = av.AudioResampler(format='flt', layout='mono', rate=16000)
        entrada.seek(int((origem + Fraction(inicio,1000)) / audio.time_base), stream=audio, backward=True)
        limite = False
        for i, frame in enumerate(entrada.decode(audio)):
            if i >= 30000:
                limite = True
                break
            if frame.pts is None or frame.time_base is None:
                raise ValueError('tempo')
            tempo = Fraction(frame.pts) * frame.time_base - origem
            if tempo * 1000 >= fim:
                break
            for convertido in resampler.resample(frame):
                if convertido.pts is None or convertido.time_base is None:
                    raise ValueError('tempo convertido')
                pos = int((Fraction(convertido.pts) * convertido.time_base - origem) * 16000) - inicio*16
                valores = convertido.to_ndarray().reshape(-1)
                comeco, final = max(0, pos), min(len(dados), pos + len(valores))
                if final > comeco:
                    dados[comeco:final] = valores[comeco-pos:final-pos]
        if limite:
            raise ValueError('limite de quadros')
        if dados.size and np.max(np.abs(dados)) > 0.002:
            if modelo is None:
                from faster_whisper import WhisperModel
                modelo = WhisperModel(os.environ['AGENTE_WINDOW_WHISPER_MODEL'], device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True)
            saida, _ = modelo.transcribe(dados, language='pt', beam_size=3, vad_filter=True, temperature=0)
            for segmento in saida:
                texto = segmento.text.strip()
                comeco = max(inicio, min(fim, inicio + round(segmento.start * 1000)))
                final = max(comeco, min(fim, inicio + round(segmento.end * 1000)))
                if texto:
                    if len(texto) > 3000 or len(segmentos) >= 200:
                        raise ValueError('texto')
                    if not any(s['texto'] == texto and abs(s['inicioMs'] - comeco) < 5000 for s in segmentos):
                        segmentos.append({'inicioMs': comeco, 'fimMs': final, 'texto': texto})
    segmentos.sort(key=lambda s:s['inicioMs'])
    print(json.dumps({'duracaoMs': duracao, 'coberturaMs': cobertura, 'intervalos': intervalos, 'completa': cobertura == duracao,
                      'temAudio': True, 'segmentos': segmentos}, ensure_ascii=True))
`

export interface BuscaFalaVideo {
  duracaoMs: number
  coberturaMs: number
  completa: boolean
  intervalos: { inicioMs: number; fimMs: number }[]
  temAudio: boolean
  segmentos: { inicioMs: number; fimMs: number; texto: string }[]
}

let ativo = false
/** Não abre caminhos, não envia áudio e não concede autorização. */
export async function buscarFalaVideo(arquivo: FileHandle, sinal: AbortSignal): Promise<BuscaFalaVideo> {
  const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON, modelo = process.env.AGENTE_WINDOW_WHISPER_MODEL
  if (!python || !modelo || sinal.aborted || ativo) throw new Error('Busca local de fala indisponível ou cancelada.')
  ativo = true
  let filhoCriado = false
  try {
    const bruto = await new Promise<string>((resolve, reject) => {
      const filho = spawn(python, ['-I', '-c', programa], { stdio: [arquivo.fd, 'pipe', 'ignore'],
        env: ambienteMultimidia({ AGENTE_WINDOW_WHISPER_MODEL: modelo, HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1', OMP_NUM_THREADS: '2' }), windowsHide: true })
      filhoCriado = true
      let terminou = false, bytes = 0
      const partes: Buffer[] = []
      const finalizar = (ok: boolean) => {
        if (terminou) return
        terminou = true; clearTimeout(timer); sinal.removeEventListener('abort', cancelar)
        if (ok && !sinal.aborted) resolve(Buffer.concat(partes).toString('utf8'))
        else reject(new Error('Busca local de fala indisponível ou cancelada.'))
      }
      const cancelar = () => {
        if (filho.pid && filho.exitCode === null && process.platform === 'win32') {
          const arvore = spawn('taskkill.exe', ['/PID', String(filho.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
          arvore.once('error', () => filho.kill())
          arvore.once('close', codigo => { if (codigo !== 0) filho.kill() })
        } else filho.kill()
        filho.stdout?.destroy(); finalizar(false)
      }
      const timer = setTimeout(cancelar, 180_000)
      sinal.addEventListener('abort', cancelar, { once: true })
      filho.stdout!.on('data', (parte: Buffer) => { bytes += parte.length; if (bytes > 128 * 1024) cancelar(); else partes.push(parte) })
      filho.once('error', () => finalizar(false))
      filho.once('close', codigo => { ativo = false; finalizar(codigo === 0) })
      if (sinal.aborted) cancelar()
    })
    const r = JSON.parse(bruto) as BuscaFalaVideo
    if (!Number.isSafeInteger(r.duracaoMs) || r.duracaoMs < 3000 || r.duracaoMs > 3600000 ||
        !Number.isSafeInteger(r.coberturaMs) || r.coberturaMs < 0 || r.coberturaMs > r.duracaoMs ||
        typeof r.completa !== 'boolean' || r.completa !== (r.coberturaMs === r.duracaoMs) || typeof r.temAudio !== 'boolean' ||
        !Array.isArray(r.intervalos) || r.intervalos.length > 4 ||
        r.intervalos.some((v, i) => !v || !Number.isSafeInteger(v.inicioMs) || !Number.isSafeInteger(v.fimMs) || v.inicioMs < 0 ||
          v.fimMs <= v.inicioMs || v.fimMs > r.duracaoMs || (i > 0 && r.intervalos[i - 1].fimMs >= v.inicioMs)) ||
        (r.temAudio && r.intervalos.reduce((total, v) => total + v.fimMs - v.inicioMs, 0) !== r.coberturaMs) ||
        (!r.temAudio && r.intervalos.length !== 0) ||
        !Array.isArray(r.segmentos) || r.segmentos.length > 200 || (!r.temAudio && r.segmentos.length > 0) ||
        r.segmentos.some(s => !s || !Number.isSafeInteger(s.inicioMs) || !Number.isSafeInteger(s.fimMs) ||
          s.inicioMs < 0 || s.fimMs < s.inicioMs || !r.intervalos.some(v => s.inicioMs >= v.inicioMs && s.fimMs <= v.fimMs) || typeof s.texto !== 'string' || !s.texto || s.texto.length > 3000)) {
      throw new Error('Resultado de transcrição inválido.')
    }
    return r
  } finally { if (!filhoCriado) ativo = false }
}
