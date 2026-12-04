import { spawn } from 'node:child_process'
import type { FileHandle } from 'node:fs/promises'
import sharp from 'sharp'
import { ambienteMultimidia } from './ambienteMultimidia'

export const TETO_VIDEO_AMOSTRAS_BYTES = 384 * 1024 * 1024
const TAM = 256
const ALTURA_LEGENDA = 32
const MAX_SAIDA = 5 * 1024 * 1024

const programa = String.raw`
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
    zoom = "ALVO_MS" in os.environ
    candidatos = "ALVOS_MS" in os.environ
    alvos = [int(os.environ["ALVO_MS"])] if zoom else json.loads(os.environ['ALVOS_MS']) if candidatos else [duracao * i // 10 for i in range(1, 10)]
    if not isinstance(alvos, list) or not 1 <= len(alvos) <= 9 or any(type(alvo) != int for alvo in alvos):
        raise ValueError('alvos')
    if any(alvo < 0 or alvo >= duracao for alvo in alvos):
        raise ValueError("instante fora do vídeo")
    for i, alvo in enumerate(alvos):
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
        teto = 1024 if zoom else 256
        escala = min(1, teto / max(largura, altura))
        w, h = max(1, round(largura * escala)), max(1, round(altura * escala))
        imagem = frame.to_ndarray(format='rgb24', width=w, height=h).tobytes()
        trecho = {'instante': instante, 'rgb': base64.b64encode(imagem).decode(), 'largura': w, 'altura': h}
        if audio is not None and not candidatos and (zoom or i in (0, 4, 8)):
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

interface Amostra { instante: number; rgb: string; largura: number; altura: number; inicio?: number; fim?: number; fala?: string }

export interface OpcoesAmostragem {
  modo: 'panorama' | 'zoom' | 'candidatos'
  alvosMs?: number[]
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

  if (opcoes.modo === 'zoom' && (!Number.isSafeInteger(opcoes.alvoMs) || opcoes.alvoMs! < 0)) throw new Error('Instante inválido.')
  if (opcoes.modo === 'candidatos' && (!Array.isArray(opcoes.alvosMs) || !opcoes.alvosMs.length || opcoes.alvosMs.length > 9 ||
      opcoes.alvosMs.some(t => !Number.isSafeInteger(t) || t < 0 || t >= 3_600_000))) throw new Error('Alvos inválidos.')
  const envVars: Record<string, string> = { AGENTE_WINDOW_WHISPER_MODEL: modelo, HF_HUB_OFFLINE: '1', OMP_NUM_THREADS: '1',
    ...(opcoes.modo === 'zoom' ? { ALVO_MS: String(opcoes.alvoMs) } : {}),
    ...(opcoes.modo === 'candidatos' ? { ALVOS_MS: JSON.stringify(opcoes.alvosMs) } : {}) }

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
  const esperado = opcoes.modo === 'zoom' ? 1 : opcoes.modo === 'candidatos' ? opcoes.alvosMs!.length : 9
  if (!Array.isArray(amostras) || amostras.length !== esperado || amostras.some(a => !Number.isSafeInteger(a.instante) ||
      a.instante < 0 || !Number.isSafeInteger(a.largura) || !Number.isSafeInteger(a.altura) ||
      a.largura < 1 || a.altura < 1 || a.largura > (opcoes.modo === 'zoom' ? 1024 : TAM) || a.altura > (opcoes.modo === 'zoom' ? 1024 : TAM) || typeof a.rgb !== 'string' || (a.fala !== undefined && (!Number.isSafeInteger(a.inicio) ||
        !Number.isSafeInteger(a.fim) || typeof a.fala !== 'string' || a.fala.length > 3000)))) throw new Error('Amostra inválida.')

  if (opcoes.modo !== 'zoom') {
    // Grade 3x3
    const camadas = amostras.map((a, indice) => {
      const bytes = Buffer.from(a.rgb, 'base64')
      if (bytes.length !== a.largura * a.altura * 3) throw new Error('Quadro inválido.')
      const col = indice % 3
      const lin = Math.floor(indice / 3)
      return { input: bytes, raw: { width: a.largura, height: a.altura, channels: 3 as const },
        left: col * TAM + Math.floor((TAM - a.largura) / 2), top: lin * (TAM + ALTURA_LEGENDA) + Math.floor((TAM - a.altura) / 2) }
    })
    const segundos = (ms: number) => (ms / 1000).toFixed(3) + ' s'
    const legendas = amostras.map((a, i) => {
      const col = i % 3
      const lin = Math.floor(i / 3)
      return `<text x="${col * TAM + 12}" y="${lin * (TAM + ALTURA_LEGENDA) + TAM + 22}">${i + 1} | ${segundos(a.instante)}</text>`
    }).join('')
    const legenda = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TAM * 3}" height="${(TAM + ALTURA_LEGENDA) * 3}">
      <g fill="#fff" font-family="sans-serif" font-size="16" font-weight="bold">${legendas}</g></svg>`)
    const imagem = await sharp({ create: { width: TAM * 3, height: (TAM + ALTURA_LEGENDA) * 3, channels: 3, background: '#000' } })
      .composite([...camadas, { input: legenda, left: 0, top: 0 }]).png().toBuffer()
    const descricao = [opcoes.modo === 'panorama' ? 'O painel rotulado como vídeo contém uma grade 3×3 com nove quadros numerados.' : 'Painel de até nove quadros candidatos numerados; células vazias não representam amostras.',
      ...amostras.map((a, i) => `Quadro ${i + 1} em ${segundos(a.instante)}.`),
      ...(opcoes.modo === 'candidatos' ? ['Áudio não transcrito nesta busca visual.'] : ['A faixa sonora do vídeo foi transcrita separadamente, somente nos intervalos a seguir.']),
      ...amostras.flatMap(a => a.fala === undefined ? [] : [
        `Áudio de ${segundos(a.inicio!)} a ${segundos(a.fim!)}: ${a.fala || 'sem fala transcrita'}`,
      ]),
      ...(opcoes.modo === 'panorama' && amostras[0].fala === undefined ? ['Vídeo sem faixa de áudio.'] : [])].join('\n')
    return { imagem, descricao, amostras }
  } else {
    const a = amostras[0]
    const bytes = Buffer.from(a.rgb, 'base64')
    const descricao = [`Quadro em ${(a.instante / 1000).toFixed(3)} s.`]
    if (a.fala !== undefined) {
      descricao.push(`Áudio de ${(a.inicio! / 1000).toFixed(3)} s a ${(a.fim! / 1000).toFixed(3)} s: ${a.fala || 'sem fala transcrita'}`)
    } else {
      descricao.push('Vídeo sem faixa de áudio no trecho.')
    }
    if (bytes.length !== a.largura * a.altura * 3) throw new Error('Quadro inválido.')
    const imagem = await sharp(bytes, { raw: { width: a.largura, height: a.altura, channels: 3 } })
      .png({ palette: true, colours: 256 }).toBuffer()
    return { imagem, descricao: descricao.join('\n'), amostras }
  }
}
