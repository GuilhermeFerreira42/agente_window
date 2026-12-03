// Composição da prefeitura: prepara uma ação local e só a executa após o
// chamador obter autorização individual. Nenhum path vem do modelo.
import { createHash } from 'node:crypto'
import { nomeSeguroArquivo } from '../../../domain/anexosRascunho'
import { extrairItemZipConversa, inspecionarTextoDaFonte, lerFonteConversa, listarFontesConversa, prepararAberturaFonte, TETO_FONTE_BYTES, type LerFonteAutorizada } from './inspecaoConversa'
import { listarZipSeguro, type EntradaZipSegura } from './zipSeguro'
import { quadroSelecionadoVideo, TETO_VIDEO_QUADRO_BYTES } from './quadroSelecionadoVideo'
import { FORMATOS_AUDIO_LOCAL } from './leitorAudio'

// Nomes só são memorizados após uma listagem autorizada, para descrever a
// extração seguinte sem abrir o ZIP durante a preparação de sua confirmação.
const listagens = new Map<string, { ate: number; itens: readonly EntradaZipSegura[] }>()
const chaveListagem = (sessionId: string, chatId: string, artifactId: string, sha256: string) => JSON.stringify([sessionId, chatId, artifactId, sha256])

export interface PedidoInspecao { acao?: unknown; artifactId?: unknown; indice?: unknown }
export interface PlanoInspecao {
  previa: string
  executar: () => Promise<{ ok: boolean; resumo: string; conteudo?: string; efeitoIniciado?: boolean }>
  /** Identidade privada da versão confirmada; não inclui conteúdo ou caminhos. */
  origem: { acao: 'listar' | 'ler' | 'listar_zip' | 'extrair_zip' | 'analisar_video'; sha256: string; artifactId?: string; indice?: number; nomeFonte?: string }
  /** Verificação reutilizável após processamento e antes de cada transmissão. */
  validarFonte: () => Promise<void>
  quadro?: { artifactId: string; ler: () => Promise<Buffer> }
}

export async function prepararLeituraAnexo(dono: { sessionId: string; chatId: string }, pedido: PedidoInspecao, sinal: AbortSignal) {
  if (pedido.acao === 'listar') return undefined
  if (!['ler', 'listar_zip', 'extrair_zip', 'analisar_video'].includes(String(pedido.acao)) || typeof pedido.artifactId !== 'string' ||
      !pedido.artifactId || pedido.artifactId.length > 200 || Object.keys(pedido).some(chave => !['acao', 'artifactId', 'indice'].includes(chave)) ||
      (pedido.acao === 'extrair_zip' ? !Number.isSafeInteger(pedido.indice) || Number(pedido.indice) < 0 : pedido.indice !== undefined)) throw new Error('Pedido de anexo inválido.')
  const fonte = await prepararAberturaFonte(dono.sessionId, dono.chatId, pedido.artifactId, sinal, pedido.acao === 'analisar_video')
  return {
    previa: 'Abrir localmente o anexo “' + nomeSeguroArquivo(fonte.nome) + '” para identificar a versão. Nenhum conteúdo será processado ou enviado nesta etapa.',
    preparar: () => prepararInspecaoAgente(dono, pedido, sinal, fonte.abrir()),
  }
}

/** O plano é transitório, de uso único; não contém uma autorização por si só. */
export async function prepararInspecaoAgente(dono: { sessionId: string; chatId: string }, pedido: PedidoInspecao, sinal?: AbortSignal, lerAutorizada?: LerFonteAutorizada): Promise<PlanoInspecao> {
  const { sessionId, chatId } = dono
  if (sinal?.aborted || !pedido || typeof pedido !== 'object' || Object.keys(pedido).some(chave => !['acao', 'artifactId', 'indice'].includes(chave))) throw new Error('Pedido de anexo inválido ou cancelado.')
  const acao = pedido.acao
  let previa: string
  let quadro: PlanoInspecao['quadro']
  let origem: PlanoInspecao['origem']
  let validarFonte: PlanoInspecao['validarFonte']
  let operacao: () => Promise<{ ok: boolean; resumo: string; conteudo?: string; efeitoIniciado?: boolean }>
  if (acao === 'listar') {
    if (pedido.artifactId !== undefined || pedido.indice !== undefined) throw new Error('Parâmetros inválidos.')
    const fontes = await listarFontesConversa(sessionId, chatId)
    if (fontes.length > 128 || JSON.stringify(fontes).length > 32768) throw new Error('Há fontes demais para esta consulta; refine o pedido.')
    previa = `Enviar ao modelo a lista de ${fontes.length} anexo(s) desta conversa: ${fontes.map(f => f.nome).join(', ') || '(nenhum)'}.`
    const lista = JSON.stringify(fontes)
    origem = { acao: 'listar', sha256: createHash('sha256').update(lista).digest('hex') }
    validarFonte = async () => {
      if (sinal?.aborted || JSON.stringify(await listarFontesConversa(sessionId, chatId)) !== lista) throw new Error('As fontes mudaram após a confirmação.')
    }
    operacao = async () => {
      await validarFonte()
      return { ok: true, resumo: `Lista de ${fontes.length} anexo(s) desta conversa.`, conteudo: lista }
    }
  } else {
    if (acao !== 'analisar_video' && acao !== 'listar_zip' && acao !== 'extrair_zip' && acao !== 'ler') throw new Error('Ação de anexo desconhecida.')
    if (typeof pedido.artifactId !== 'string' || pedido.artifactId.length > 200 || !pedido.artifactId) throw new Error('Identificador de anexo inválido.')
    const id = pedido.artifactId
    const ler = lerAutorizada ?? (() => lerFonteConversa(sessionId, chatId, id, TETO_FONTE_BYTES))
    const fonte = await ler()
    origem = { acao, artifactId: id, sha256: fonte.sha256, nomeFonte: nomeSeguroArquivo(fonte.nome) }
    const verificar = async () => {
      if (sinal?.aborted) throw new Error('Esta preparação foi cancelada.')
      const atual = await ler()
      if (sinal?.aborted || atual.sha256 !== fonte.sha256 || atual.nome !== fonte.nome) throw new Error('A fonte mudou após a confirmação.')
    }
    validarFonte = verificar
    if (acao === 'analisar_video') {
      if (pedido.indice !== undefined) throw new Error('Parâmetros inválidos.')
      if (!fonte.nome.toLowerCase().endsWith('.mp4') || fonte.bytes.length > TETO_VIDEO_QUADRO_BYTES) {
        previa = `Enviar ao modelo o motivo de indisponibilidade da análise visual de ${fonte.nome}; o original não será enviado.`
        operacao = async () => { await verificar(); return { ok: true, resumo: 'Vídeo incompatível.', conteudo: JSON.stringify({ disponivel: false, motivo: 'Somente MP4 MPEG-4 ou H.264 de até 64 MiB é aceito para análise de um quadro próximo à metade.' }) } }
      } else {
        previa = `Extrair localmente um quadro selecionado próximo à metade de ${fonte.nome} e enviá-lo com a pergunta atual ao modelo de visão comprovado; enviar a análise textual ao modelo. Nenhum áudio ou vídeo completo será enviado. O quadro não representa os trechos não amostrados.`
        quadro = { artifactId: id, ler: async () => {
          await verificar()
          const imagem = await quadroSelecionadoVideo(fonte.bytes, sinal)
          await verificar()
          if (!imagem || sinal?.aborted) throw new Error('Quadro indisponível. Confira o decodificador local e os limites de formato, tamanho, resolução e duração do MP4.')
          return imagem
        } }
        operacao = async () => { throw new Error('A análise visual precisa de destino comprovado.') }
      }
    } else if (acao === 'listar_zip') {
      if (pedido.indice !== undefined) throw new Error('Parâmetros inválidos.')
      previa = `Ler localmente o ZIP ${fonte.nome} e enviar ao modelo os nomes e tamanhos dos itens, ou o motivo de indisponibilidade.`
      operacao = async () => {
        await verificar()
        const itens = await listarZipSeguro(fonte.bytes)
        await verificar()
        if (sinal?.aborted) throw new Error('Listagem cancelada.')
        const agora = Date.now()
        for (const [chave, entrada] of listagens) if (entrada.ate <= agora) listagens.delete(chave)
        if (listagens.size >= 64) listagens.delete(listagens.keys().next().value!)
        listagens.set(chaveListagem(sessionId, chatId, id, fonte.sha256), { ate: agora + 5 * 60_000, itens })
        return { ok: true, resumo: `Itens de ${fonte.nome}: ${itens.length}.`, conteudo: JSON.stringify(itens) }
      }
    } else if (acao === 'extrair_zip') {
      if (!Number.isSafeInteger(pedido.indice) || (pedido.indice as number) < 0) throw new Error('Índice inválido.')
      const indice = pedido.indice as number
      origem.indice = indice
      // O índice pode ter sido obtido por uma listagem já autorizada. Não
      // interpretar o ZIP de novo antes da decisão desta operação.
      const listagem = listagens.get(chaveListagem(sessionId, chatId, id, fonte.sha256))
      const itemConhecido = listagem && listagem.ate > Date.now() ? listagem.itens.find(item => item.indice === indice && !item.diretorio) : undefined
      const rotulo = itemConhecido ? `${itemConhecido.nome} (índice ${indice})` : `o item de índice ${indice}`
      previa = `Extrair ${rotulo} do ZIP ${fonte.nome} para a área privada desta conversa e enviar o nome e o identificador ao modelo.`
      operacao = async () => {
        await verificar()
        const itens = await listarZipSeguro(fonte.bytes), item = itens[indice]
        if (!item || item.diretorio) throw new Error('Item não disponível para extração.')
        const extraido = await extrairItemZipConversa(sessionId, chatId, id, indice, sinal, fonte.sha256, lerAutorizada)
        return { ok: true, resumo: `Item ${item.nome} extraído para a área privada da conversa.`, conteudo: JSON.stringify(extraido), efeitoIniciado: true }
      }
    } else if (acao === 'ler') {
      if (pedido.indice !== undefined) throw new Error('Parâmetros inválidos.')
      // Reconhecimento é uma inspeção local: somente após autorização. A
      // confirmação também abrange o envio da transcrição (nunca do áudio) ao
      // destino selecionado. Outras representações seguem o fluxo existente.
      // A mesma precedência de inspecionarTextoConversa: um PDF é detectado
      // pelos bytes antes de qualquer decisão baseada na extensão. Um nome
      // .wav/.txt não pode autorizar silenciosamente outra representação.
      if (FORMATOS_AUDIO_LOCAL.includes(fonte.nome.toLowerCase().split('.').at(-1) ?? '') && !fonte.bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
        previa = `Transcrever localmente em português o áudio ${fonte.nome} e enviar ao modelo a transcrição, ou o motivo de indisponibilidade. O áudio original não será enviado; a transcrição automática pode conter erros.`
        operacao = async () => {
          await verificar()
          const texto = await inspecionarTextoDaFonte(fonte, sinal)
          await verificar()
          return { ok: true, resumo: texto.disponivel ? `Transcrição local de ${fonte.nome}.` : texto.motivo, conteudo: JSON.stringify(texto) }
        }
      } else {
        // Nome é metadado, não comprova o formato. Decodificação e extração
        // ficam para depois da autorização e o resultado real é revalidado.
        const descricao = fonte.bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ? 'texto extraído de PDF (sem OCR)' :
          fonte.nome.toLowerCase().endsWith('.pdf') ? 'texto extraído de PDF (sem OCR), se o formato for confirmado' : 'texto UTF-8'
        previa = `Ler localmente e enviar ao modelo ${descricao} do anexo ${fonte.nome}, quando disponível, ou o motivo de indisponibilidade; o original não será enviado.`
        operacao = async () => {
          await verificar()
          const texto = await inspecionarTextoDaFonte(fonte, sinal)
          await verificar()
          return { ok: true, resumo: texto.disponivel ? `Texto extraído de ${fonte.nome}.` : texto.motivo, conteudo: JSON.stringify(texto) }
        }
      }
    } else throw new Error('Ação de anexo desconhecida.')
  }
  let consumido = false
  const consumir = () => {
    if (consumido || sinal?.aborted) throw new Error('Esta preparação expirou ou foi cancelada.')
    consumido = true
  }
  const quadroPreparado = quadro && { artifactId: quadro.artifactId, ler: async () => { consumir(); return quadro!.ler() } }
  return { previa, origem, validarFonte, ...(quadroPreparado && { quadro: quadroPreparado }), executar: async () => {
    consumir()
    return operacao()
  } }
}
