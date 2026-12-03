// Transcrição local e limitada. Não envia conteúdo pela rede.
// A disponibilidade exige configuração explícita do operador; o modelo permanece
// fora do repositório. O chamador deve obter consentimento antes de chamar.
import { spawn } from 'node:child_process'
import { ambienteMultimidia } from './ambienteMultimidia'

export const TETO_AUDIO_LOCAL_BYTES = 2 * 1024 * 1024
const formatosComprimidos = { mp3: 'mp3', m4a: 'mov', ogg: 'ogg', opus: 'ogg', flac: 'flac', aac: 'aac' } as const
export { FORMATOS_AUDIO_LOCAL } from '../../../domain/multimodal/roteamento'
const MAX_TEXTO = 16_000
let ativo = false
const programa = String.raw`
import io, json, os, sys, wave
try:
    import numpy as np
    from faster_whisper import WhisperModel
    dados = sys.stdin.buffer.read(2097153)
    if len(dados) > 2097152:
        raise ValueError('tamanho')
    formato = sys.argv[1]
    if formato == 'wav':
        with wave.open(io.BytesIO(dados), 'rb') as audio:
            if audio.getnchannels() != 1 or audio.getsampwidth() != 2 or audio.getframerate() != 16000 or audio.getcomptype() != 'NONE' or audio.getnframes() > 960000:
                raise ValueError('formato')
            frames = audio.readframes(audio.getnframes())
        if len(frames) % 2 or not frames:
            raise ValueError('dados')
        amostras = np.frombuffer(frames, dtype='<i2').astype(np.float32) / 32768.0
    else:
        import av
        partes = []
        total = 0
        with av.open(io.BytesIO(dados), mode='r', format=formato, options={'protocol_whitelist': 'pipe'}) as entrada:
            if entrada.duration is not None and entrada.duration > 60000000 or len(entrada.streams.audio) != 1:
                raise ValueError('duração ou streams')
            stream = entrada.streams.audio[0]
            stream.codec_context.thread_count = 1
            resampler = av.AudioResampler(format='flt', layout='mono', rate=16000)
            def adicionar(quadros):
                global total
                for quadro in quadros:
                    total += quadro.samples
                    if total > 960000:
                        raise ValueError('duração')
                    partes.append(quadro.to_ndarray().reshape(-1))
            for frame in entrada.decode(stream):
                adicionar(resampler.resample(frame))
            adicionar(resampler.resample(None))
        if not total:
            raise ValueError('dados')
        amostras = np.concatenate(partes)
    modelo = WhisperModel(os.environ['AGENTE_WINDOW_WHISPER_MODEL'], device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True)
    # Sem fallback de amostragem aleatória: a mesma fonte deve produzir uma
    # transcrição reproduzível; isso não elimina erros do modelo.
    segmentos, info = modelo.transcribe(amostras, language='pt', beam_size=3, vad_filter=False, temperature=0.0)
    texto = ' '.join(segmento.text.strip() for segmento in segmentos).strip()
    if not texto or len(texto) > 16000:
        raise ValueError('texto')
    print(json.dumps({'texto': texto, 'idioma': info.language}, ensure_ascii=True), flush=True)
except Exception:
    sys.exit(1)
`

/** Até 60 segundos. WAV PCM ou áudio comprimido reconhecido pelo decoder local. */
export async function transcreverAudioLocal(bytes: Buffer, sinal?: AbortSignal, extensao = 'wav'): Promise<{ texto: string; idioma: string } | null> {
  const python = process.env.AGENTE_WINDOW_WHISPER_PYTHON
  const modelo = process.env.AGENTE_WINDOW_WHISPER_MODEL
  const formato = extensao === 'wav' ? 'wav' : Object.prototype.hasOwnProperty.call(formatosComprimidos, extensao) ? formatosComprimidos[extensao as keyof typeof formatosComprimidos] : undefined
  if (!python || !modelo || !formato || ativo || sinal?.aborted || bytes.length > TETO_AUDIO_LOCAL_BYTES || bytes.length < 44) return null
  if (formato === 'wav' && (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WAVE')) return null
  ativo = true
  try {
    return await new Promise(resolve => {
      let finalizado = false, saida = '', tamanho = 0
      const filho = spawn(python, ['-I', '-c', programa, formato], { stdio: ['pipe', 'pipe', 'ignore'], env: ambienteMultimidia({ AGENTE_WINDOW_WHISPER_MODEL: modelo, HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1', OMP_NUM_THREADS: '2' }), windowsHide: true })
      const finalizar = (valor: { texto: string; idioma: string } | null) => {
        if (finalizado) return
        finalizado = true; clearTimeout(relogio); sinal?.removeEventListener('abort', cancelar)
        if (filho.exitCode === null) filho.kill()
        resolve(valor)
      }
      const cancelar = () => finalizar(null)
      const relogio = setTimeout(cancelar, 90_000)
      sinal?.addEventListener('abort', cancelar, { once: true })
      if (sinal?.aborted) cancelar()
      filho.on('error', () => { if (!filho.pid) ativo = false; cancelar() })
      filho.stdin.on('error', () => undefined)
      filho.stdout.on('data', (parte: Buffer) => {
        tamanho += parte.length
        if (tamanho > 64 * 1024) return cancelar()
        saida += parte.toString('utf8')
      })
      filho.on('close', codigo => {
        ativo = false
        if (codigo !== 0) return finalizar(null)
        try {
          const r = JSON.parse(saida) as { texto?: unknown; idioma?: unknown }
          finalizar(typeof r.texto === 'string' && r.texto.length > 0 && r.texto.length <= MAX_TEXTO && typeof r.idioma === 'string' && /^[a-z]{2,3}$/u.test(r.idioma) ? { texto: r.texto, idioma: r.idioma } : null)
        } catch { finalizar(null) }
      })
      filho.stdin.end(bytes)
    })
  } catch { ativo = false; return null }
}
