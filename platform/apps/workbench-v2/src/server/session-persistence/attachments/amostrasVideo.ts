import { spawn } from 'node:child_process'
import type { FileHandle } from 'node:fs/promises'
import sharp from 'sharp'
import { ambienteMultimidia } from './ambienteMultimidia'

export const TETO_VIDEO_AMOSTRAS_BYTES = 384 * 1024 * 1024
const TAM = 256
const ALTURA_LEGENDA = 32
const RGB = TAM * TAM * 3
const MAX_SAIDA = 1024 * 1024

// Programa para panorama 3x3 (9 quadros distribuídos)
const programaPanorama = String.raw`
import av, base64, json, os, sys
from fractions import Fraction

def coletar(container, stream, alvo, maximo):
    base = stream.time_base
    if base is None or base <= 0:
        raise ValueError('tempo')
    origem = Fraction(container.start_time or 0, 1000000)
    inicio = int(origem / base)
    container.seek(inicio + int(Fraction(alvo, 1000) / base), stream=stream, backward=True)
    for n, quadro in enumerate(container.decode(stream)):
        if n >= maximo:
            raise ValueError('limite')
        if quadro.pts is not None:
            yield int((quadro.pts - inicio) * base * 1000), quadro

sys.stdin.buffer.seek(0)
with av.open(sys.stdin.buffer, mode='r', format='mov', options={'protocol_whitelist': 'pipe', 'enable_drefs': '0'}) as entrada:
    duracao = (entrada.duration or 0) // 1000
    if duracao < 3000 or duracao > 3600000 or len(entrada.streams.video) != 1 or len(entrada.streams.audio) > 1:
        raise ValueError('duração ou streams')
    video = entrada.streams.video[0]
    codec = video.codec_context
    largura, altura = codec.width, codec.height
    if codec.name not in ('h264', 'mpeg4', 'hevc') or not 0 < largura <= 4096 or not 0 < altura <= 4096 or largura * altura > 8388608:
        raise ValueError('codec ou dimensões')
    codec.thread_count = 1
    audio = next(iter(entrada.streams.audio), None)
    modelo = None
    saida = []
    # Panorama 3x3: 9 quadros distribuídos uniformemente
    for i in range(1, 10):
        alvo = int(duracao * i / 10)
        escolhido = None
        for instante, frame in coletar(entrada, video, alvo, 3600):
            if frame.width != largura or frame.height != altura:
                raise ValueError('dimensões alteradas')
            escolhido = (instante, frame)
            if instante >= alvo:
                break
        if escolhido is None or escolhido[0] < alvo - 500:
            raise ValueError('quadro ausente')
        instante, frame = escolhido
        imagem = frame.to_ndarray(format='rgb24', width=256, height=256).tobytes()
        trecho = {'instante': instante, 'rgb': base64.b64encode(imagem).decode()}
        if audio is not None:
            import numpy as np
            from faster_whisper import WhisperModel
            if modelo is None:
                modelo = WhisperModel(os.environ['AGENTE_WINDOW_WHISPER_MODEL'], device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True)
            inicio, fim = max(0, alvo - 6000), min(duracao, alvo + 6000)
            resampler = av.AudioResampler(format='flt', layout='mono', rate=16000)
            amostras = []
            total = 0
            for tempo, frame in coletar(entrada, audio, inicio, 2000):
                if tempo >= fim:
                    break
                if tempo < inicio:
                    continue
                if len(frame.layout.channels) > 8 or not 0 < frame.sample_rate <= 192000:
                    raise ValueError('limite de áudio')
                for f in resampler.resample(frame):
                    maximo = min(192000-total, (fim-tempo)*16)
                    amostras.append(f.to_ndarray().reshape(-1)[:maximo])
                    total += len(amostras[-1])
                if total >= 192000:
                    break
            trecho.update(inicio=inicio, fim=fim, fala='')
            if amostras:
                dados = np.concatenate(amostras)[:192000]
                if dados.size and np.max(np.abs(dados)) > 0.002:
                    segmentos, _ = modelo.transcribe(dados, language='pt', beam_size=3, vad_filter=True, temperature=0)
                    trecho['fala'] = ' '.join(s.text.strip() for s in segmentos).strip()[:3000]
        saida.append(trecho)
    print(json.dumps(saida, ensure_ascii=True))
`

// Programa para zoom temporal (quadro específico + transcrição do trecho)
const programaZoom = String.raw`
import av, base64, json, os, sys
from fractions import Fraction

def coletar(container, stream, alvo, maximo):
    base = stream.time_base
    if base is None or base <= 0:
        raise ValueError('tempo')
    origem = Fraction(container.start_time or 0, 1000000)
    inicio = int(origem / base)
    container.seek(inicio + int(Fraction(alvo, 1000) / base), stream=stream, backward=True)
    for n, quadro in enumerate(container.decode(stream)):
        if n >= maximo:
            raise ValueError('limite')
        if quadro.pts is not None:
            yield int((quadro.pts - inicio) * base * 1000), quadro

sys.stdin.buffer.seek(0)
with av.open(sys.stdin.buffer, mode='r', format='mov', options={'protocol_whitelist': 'pipe', 'enable_drefs': '0'}) as entrada:
    duracao = (entrada.duration or 0) // 1000
    if duracao < 3000 or duracao > 3600000 or len(entrada.streams.video) != 1 or len(entrada.streams.audio) > 1:
        raise ValueError('duração ou streams')
    video = entrada.streams.video[0]
    codec = video.codec_context
    largura, altura = codec.width, codec.height
    if codec.name not in ('h264', 'mpeg4', 'hevc') or not 0 < largura <= 4096 or not 0 < altura <= 4096 or largura * altura > 8388608:
        raise ValueError('codec ou dimensões')
    codec.thread_count = 1
    audio = next(iter(entrada.streams.audio), None)
    modelo = None
    alvo = int(os.environ.get('ALVO_MS', '0'))
    if alvo < 0 or alvo > duracao:
        raise ValueError('alvo fora do intervalo')
    saida = []
    # Busca quadro-chave anterior e seleciona pelo PTS
    escolhido = None
    for instante, frame in coletar(entrada, video, alvo, 3600):
        if frame.width != largura or frame.height != altura:
            raise ValueError('dimensões alteradas')
        escolhido = (instante, frame)
        if instante >= alvo:
            break
    if escolhido is None or escolhido[0] < alvo - 500:
        raise ValueError('quadro ausente')
    instante, frame = escolhido
    imagem = frame.to_ndarray(format='rgb24', width=1024, height=1024).tobytes()
    trecho = {'instante': instante, 'rgb': base64.b64encode(imagem).decode()}
    if audio is not None:
        import numpy as np
        from faster_whisper import WhisperModel
        if modelo is None:
            modelo = WhisperModel(os.environ['AGENTE_WINDOW_WHISPER_MODEL'], device='cpu', compute_type='int8', cpu_threads=2, local_files_only=True)
        inicio, fim = max(0, alvo - 6000), min(duracao, alvo + 6000)
        resampler = av.AudioResampler(format='flt', layout='mono', rate=16000)
        amostras = []
        total = 0
        for tempo, frame in coletar(entrada, audio, inicio, 2000):
            if tempo >= fim:
                break
            if tempo < inicio:
                continue
            if len(frame.layout.channels) > 8 or not 0 < frame.sample_rate <= 192000:
                raise ValueError('limite de áudio')
            for f in resampler.resample(frame):
                maximo = min(192000-total, (fim-tempo)*16)
                amostras.append(f.to_ndarray().reshape(-1)[:maximo])
                total += len(amostras[-1])
            if total >= 192000:
                break
        trecho.update(inicio=inicio, fim=fim, fala='')
        if amostras:
            dados = np.concatenate(amostras)[:192000]
            if dados.size and np.max(np.abs(dados)) > 0.002:
                segmentos, _ = modelo.transcribe(dados, language='pt', beam_size=3, vad_filter=True, temperature=0)
                trecho['fala'] = ' '.join(s.text.strip() for s in segmentos).strip()[:3000]
    saida.append(trecho)
    print(json.dumps(saida, ensure_ascii=True))
`

interface Amostra { instante: number; rgb: string; inicio?: number; fim?: number; fala?: string }

export interface OpcoesAmostragem {
  modo: 'panorama' | 'zoom'
  alvoMs?: number  // obrigatório para modo 'zoom'
}

export async function prepararAmostrasVideo(
  arquivo: FileHandle,
  sinal: AbortSignal,
  opcoes: OpcoesAmostragem = { modo: 'panorama' }
): Promise<{ imagem: Buffer; descricao: string; amostras: Amostra[] }> {
  const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON
  const modelo = process.env.AGENTE_WINDOW_WHISPER_MODEL
  if (!python || !modelo || sinal.aborted) throw new Error('Motores de vídeo e áudio indisponíveis.')

  const programa = opcoes.modo === 'zoom' ? programaZoom : programaPanorama
  const envVars = opcoes.modo === 'zoom' && opcoes.alvoMs !== undefined
    ? { AGENTE_WINDOW_WHISPER_MODEL: modelo, HF_HUB_OFFLINE: '1', OMP_NUM_THREADS: '1', ALVO_MS: String(opcoes.alvoMs) }
    : { AGENTE_WINDOW_WHISPER_MODEL: modelo, HF_HUB_OFFLINE: '1', OMP_NUM_THREADS: '1' }

  const bruto = await new Promise<string>((resolve, reject) => {
    const filho = spawn(python, ['-I', '-c', programa], { stdio: [arquivo.fd, 'pipe', 'ignore'],
      env: ambienteMultimidia(envVars), windowsHide: true })
    const partes: Buffer[] = []
    let tamanho = 0, terminou = false
    const encerrar = () => {
      if (terminou) return
      if (filho.pid && filho.exitCode === null && process.platform === 'win32') {
        const arvore = spawn('taskkill.exe', ['/PID', String(filho.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
        arvore.once('error', () => filho.kill())
        arvore.once('close', codigo => { if (codigo !== 0) filho.kill() })
      } else filho.kill()
      filho.stdout?.destroy()
      finalizar(false)
    }
    const timer = setTimeout(encerrar, 120_000)
    function finalizar(sucesso: boolean) {
      if (terminou) return
      terminou = true
      clearTimeout(timer)
      sinal.removeEventListener('abort', encerrar)
      if (sucesso && !sinal.aborted) resolve(Buffer.concat(partes).toString('utf8'))
      else reject(new Error('Amostragem de vídeo indisponível.'))
    }
    sinal.addEventListener('abort', encerrar, { once: true })
    filho.stdout!.on('data', (parte: Buffer) => {
      tamanho += parte.length
      if (tamanho > MAX_SAIDA) encerrar()
      else partes.push(parte)
    })
    filho.once('error', () => finalizar(false))
    filho.once('close', codigo => finalizar(codigo === 0))
    if (sinal.aborted) encerrar()
  })

  const amostras = JSON.parse(bruto) as Amostra[]
  const esperado = opcoes.modo === 'zoom' ? 1 : 9
  if (!Array.isArray(amostras) || amostras.length !== esperado || amostras.some(a => !Number.isSafeInteger(a.instante) ||
      a.instante < 0 || typeof a.rgb !== 'string' || (a.fala !== undefined && (!Number.isSafeInteger(a.inicio) ||
        !Number.isSafeInteger(a.fim) || typeof a.fala !== 'string' || a.fala.length > 3000)))) throw new Error('Amostra inválida.')

  if (opcoes.modo === 'panorama') {
    // Grade 3x3
    const camadas = amostras.map((a, indice) => {
      const bytes = Buffer.from(a.rgb, 'base64')
      if (bytes.length !== RGB) throw new Error('Quadro inválido.')
      const col = indice % 3
      const lin = Math.floor(indice / 3)
      return { input: bytes, raw: { width: TAM, height: TAM, channels: 3 as const }, left: col * TAM, top: lin * TAM }
    })
    const segundos = (ms: number) => (ms / 1000).toFixed(3) + ' s'
    const legendas = amostras.map((a, i) => {
      const col = i % 3
      const lin = Math.floor(i / 3)
      return `<text x="${col * TAM + 12}" y="${lin * TAM + 24}">${i + 1} | ${segundos(a.instante)}</text>`
    }).join('')
    const legenda = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TAM * 3}" height="${TAM * 3 + ALTURA_LEGENDA}">
      <g fill="#fff" font-family="sans-serif" font-size="16" font-weight="bold">${legendas}</g></svg>`)
    const imagem = await sharp({ create: { width: TAM * 3, height: TAM * 3 + ALTURA_LEGENDA, channels: 3, background: '#000' } })
      .composite([...camadas, { input: legenda, left: 0, top: TAM * 3 }]).png().toBuffer()
    const descricao = ['O painel rotulado como vídeo contém uma grade 3×3 com nove quadros numerados.',
      ...amostras.map((a, i) => `Quadro ${i + 1} em ${segundos(a.instante)}.`),
      'A faixa sonora do vídeo foi transcrita separadamente, somente nos intervalos a seguir.',
      ...amostras.flatMap(a => a.fala === undefined ? [] : [
        `Áudio de ${segundos(a.inicio!)} a ${segundos(a.fim!)}: ${a.fala || 'sem fala transcrita'}`,
      ]),
      ...(amostras[0].fala === undefined ? ['Vídeo sem faixa de áudio.'] : [])].join('\n')
    return { imagem, descricao, amostras }
  } else {
    // Modo zoom: quadro único em alta resolução (1024x1024)
    const a = amostras[0]
    const bytes = Buffer.from(a.rgb, 'base64')
    const descricao = [`Quadro em ${(a.instante / 1000).toFixed(3)} s.`]
    if (a.fala !== undefined) {
      descricao.push(`Áudio de ${(a.inicio! / 1000).toFixed(3)} s a ${(a.fim! / 1000).toFixed(3)} s: ${a.fala || 'sem fala transcrita'}`)
    } else {
      descricao.push('Vídeo sem faixa de áudio no trecho.')
    }
    return { imagem: bytes, descricao: descricao.join('\n'), amostras }
  }
}
