// C-3a — fluxo de envio COM anexos fora do App (R11: App só wiring).
// Escolha explícita R10 → transferência completa (R02) → publicação durável →
// run condicional (T23: anexo sem texto NUNCA inicia chamada de IA).
// Portas injetadas: sem estado próprio, sem espelho, sem IO direto.
import type { Attachment, ChatMessage, Session } from '../../types'
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import type { ModoAgir, NivelPermissaoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { MensagemSimples } from '../../bairros/2-inteligencia/casas/agir'
import { transferirAnexos, type TransporteAnexos } from '../../domain/enviarAnexos'
import {
  admitirAnexo, enviarConteudoAnexo, estadoAnexo, registrarReferenciaAnexo,
} from './anexosClient'
import { guardarRecibo } from '../../domain/rascunhoTransferencia'
import { escolherEnvioVisao, confirmarEnvioVisao, vincularEnvioVisao, type EscolhaAnexos, type PedidoVisaoAgir } from './envioVisao'
import { escolherOriginaisPublicados, type PedidoOriginaisAgir } from './reenvioOriginais'
import { pedidoEscolhaAnexos, TEXTO_ESCOLHA_ANEXOS } from '../../domain/pedidosArquivo'
import { portaDialogos } from '../../shell/portaDialogos'
import { SessionPersistenceError } from './sessionsClient'

/** Transporte real dos anexos (mesmo origin, sem provedor de IA). */
export const transporteAnexosHttp: TransporteAnexos = {
  admitir: (entrada) => admitirAnexo(entrada),
  enviar: (sessionId, chatId, uploadId, file) => enviarConteudoAnexo(sessionId, chatId, uploadId, file),
  referencia: (entrada) => registrarReferenciaAnexo(entrada),
  // R11/B10 — recibo por ID antes do File; 404 honesto = item não existe.
  estado: (sessionId, chatId, uploadId) => estadoAnexo(sessionId, chatId, uploadId),
}

/** U-2 — o texto tem UM dono (`domain/pedidosArquivo`); aqui só reexporta para
 *  os consumidores antigos do serviço. */
export const MENSAGEM_ESCOLHA = TEXTO_ESCOLHA_ANEXOS

/** Toda a identidade do território precisa permanecer igual durante a espera. */
function mesmoTerritorio(a: Session, b: Session): boolean {
  return a.workspacePath === b.workspacePath && a.worktreePath === b.worktreePath && JSON.stringify(a.contexto ?? null) === JSON.stringify(b.contexto ?? null)
}

/**
 * Landing (primeiro envio): escolha + transferência ANTES de abrir a
 * conversa — falha preserva o rascunho da landing (nada é limpo).
 */
export async function prepararAnexosDaLanding(entrada: {
  sessionId: string
  chatId: string
  texto: string
  anexos: Attachment[]
  workspaceRoot: string | null
  escolhaJaFeita?: boolean
}): Promise<Attachment[]> {
  if (entrada.anexos.length === 0) return []
  if (entrada.texto.trim() && !entrada.escolhaJaFeita) {
    // Diálogo INTERNO (sem pop-up nativo): recusar preserva o rascunho inteiro.
    const escolha = await portaDialogos().confirmar(pedidoEscolhaAnexos(entrada.anexos.map((anexo) => anexo.name)))
    if (!escolha) throw new Error('Envio cancelado; o rascunho foi preservado.')
  }
  const transferencia = await transferirAnexos({
    sessionId: entrada.sessionId,
    chatId: entrada.chatId,
    anexos: entrada.anexos,
    workspaceRoot: entrada.workspaceRoot,
    transporte: transporteAnexosHttp,
  })
  if (!transferencia.todosProntos) {
    // B10/H11 — falha parcial NUNCA descarta o que já está salvo: o dono
    // recebe os itens com o estado REAL (prontos + falhos) para que a landing
    // continue exibindo o primeiro arquivo e o retry reuse o mesmo ID.
    const erro = new Error(`Falha ao transferir: ${transferencia.falhas.map((item) => item.name).join(', ')}. O rascunho foi preservado; reenvie para tentar de novo.`) as Error & { anexos?: Attachment[] }
    erro.anexos = transferencia.anexos
    throw erro
  }
  const prontos = transferencia.anexos.map((anexo) => ({
    ...anexo,
    envioModelo: (entrada.texto.trim() ? ('excluido-sem-codec' as const) : undefined),
  }))
  // O dono da landing guarda os recibos (sobrevivem à remontagem/F5).
  for (const anexo of prontos) {
    if (anexo.uploadId && anexo.artifactId && anexo.sha256) {
      guardarRecibo(entrada.sessionId, entrada.chatId, {
        uploadId: anexo.uploadId, artifactId: anexo.artifactId, name: anexo.name,
        bytes: anexo.bytes ?? 0, sha256: anexo.sha256,
        state: anexo.estado === 'referencia' ? 'pronto' : 'pronto',
        mode: anexo.mode ?? 'copy', scope: anexo.modoCopia === 'projeto' ? 'workspace' : 'chat',
        errorCode: null,
      })
    }
  }
  return prontos
}

/**
 * R11/B10 — resultado da retomada da landing: itens com estado real + os que
 * já estavam prontos no servidor sem mensagem (após F5).
 */
export interface ResultadoRetomadaLanding {
  anexos: Attachment[]
  prontos: Attachment[]
  salvoSemMensagem: Attachment[]
}

export interface PortasEnvioAnexos {
  /** Sessão atual (snapshot do App). */
  obterSessao: () => Session | undefined
  /** Histórico do chat de origem (mensagens válidas para o modelo). */
  obterHistorico: () => MensagemSimples[]
  /** Aplica a sessão publicada no estado (UI). */
  aplicar: (sessao: Session, mensagensNovas: readonly ChatMessage[]) => void
  /** Publicação durável (ACK da fila). */
  persistir: (sessao: Session) => Promise<Session | void>
  /** Guarda a tarefa pelo caminho de recuperação quando faltar ACK. */
  registrarFalha?: (sessao: Session, erro: unknown, messageId: string) => void
  /** Revalida a disponibilidade local após o ACK, inclusive na exclusão. */
  sessaoDisponivel?: () => boolean
  /** Notificação honesta ao usuário. */
  notificar: (mensagem: string) => void
  /** Preserva o rascunho com os estados reais dos anexos (falha parcial). */
  preservarRascunho: (anexos: Attachment[]) => void
  /** Compromete draft/título no dono de gestão (retorna a sessão ajustada). */
  comprometerDraft: (sessao: Session, requestLabel: string) => Session
  /** Status do chat após publicação. */
  aplicarStatus: (sessao: Session, chatId: string, status: 'working' | 'completed') => Session
  /** Inicia o run de texto (único caminho para chamada de IA). */
  iniciarRun: (entrada: {
    responseId: string
    historico: MensagemSimples[]
    modelSelection: SelecaoModelo
    texto: string
    opcoes?: { modo?: ModoAgir; permissao?: NivelPermissaoAgir; sessao?: Session; esperarPublicacao?: boolean; vision?: PedidoVisaoAgir; originais?: PedidoOriginaisAgir; somenteGuardarAnexos?: boolean; somenteTexto?: boolean; somenteFerramentaAnexos?: boolean }
  }) => void
  /** Revalidação viva enquanto a proposta e o diálogo aguardam. */
  contextoOriginais?: (sessao: Session, selecao: SelecaoModelo, modo: ModoAgir) => boolean
  contextoAntesPublicar?: (selecao: SelecaoModelo, modo: ModoAgir) => boolean
  prepararModoOriginais?: () => Promise<void>
  /** Relógio de rótulo do chat. */
  tempo: () => string
  modoAtual: ModoAgir
}

/**
 * Fábrica das portas do App (R11 — as closures do App ficam NUM argumento
 * compacto; o handleSend do App só monta e devolve).
 */
export function portasEnvioApp(p: {
  sessions: Session[]
  obterSessoesAtuais?: () => Session[]
  sessionId: string
  chatId: string
  setSessions: (updater: (current: Session[]) => Session[]) => void
  persistir: (sessao: Session) => Promise<Session | void>
  registrarFalha?: PortasEnvioAnexos['registrarFalha']
  sessaoDisponivel?: PortasEnvioAnexos['sessaoDisponivel']
  notify: (mensagem: string) => void
  setComposerDrafts: (updater: (current: Record<string, { text: string; attachments: Attachment[] }>) => Record<string, { text: string; attachments: Attachment[] }>) => void
  management: { current: unknown }
  commitDraft: (management: never, sessionId: string) => unknown
  updateSessionAndChatStatus: (sessao: Session, chatId: string, status: 'working' | 'completed') => Session
  iniciarAgirReal: (sessionId: string, chatId: string, responseId: string, historico: MensagemSimples[], extra: undefined, modelSelection: SelecaoModelo, texto: string, opcoes?: { modo?: ModoAgir; permissao?: NivelPermissaoAgir; sessao?: Session; esperarPublicacao?: boolean; vision?: PedidoVisaoAgir; originais?: PedidoOriginaisAgir; somenteGuardarAnexos?: boolean; somenteTexto?: boolean; somenteFerramentaAnexos?: boolean }) => void
  contextoOriginais: (sessao: Session, selecao: SelecaoModelo, modo: ModoAgir) => boolean
  contextoAntesPublicar: (selecao: SelecaoModelo, modo: ModoAgir) => boolean
  prepararModoOriginais: () => Promise<void>
  timeLabel: () => string
  selectedMode: ModoAgir
  montarHistorico: (mensagens: ChatMessage[]) => MensagemSimples[]
}): PortasEnvioAnexos {
  const { sessionId, chatId } = p
  return {
    obterSessao: () => (p.obterSessoesAtuais?.() ?? p.sessions).find((session) => session.id === sessionId),
    obterHistorico: () => p.montarHistorico((p.obterSessoesAtuais?.() ?? p.sessions).find((session) => session.id === sessionId)?.chats.find((chat) => chat.id === chatId)?.messages ?? []),
    aplicar: (sessao, mensagensNovas) => p.setSessions((current) => current.map((item) => {
      if (item.id !== sessao.id) return item
      const enviado = sessao.chats.find(chat => chat.id === chatId)
      if (!enviado) return item
      // O updater de React pode ser processado depois de outra atualização.
      // Acrescentar só as novas mensagens e preservar os outros chats evita
      // substituir mudanças que aconteceram após a leitura do espelho vivo.
      return { ...item, updated: sessao.updated, unread: sessao.unread, isDraft: sessao.isDraft,
        status: item.chats.some(chat => chat.id !== chatId && chat.status === 'working') ? 'working' : sessao.status,
        ...(item.isDraft ? { title: sessao.title } : {}),
        chats: item.chats.map(chat => chat.id !== chatId ? chat : {
          ...chat, status: enviado.status, approval: enviado.approval,
          messages: [...chat.messages, ...mensagensNovas.filter(m => !chat.messages.some(atual => atual.id === m.id))],
        }) }
    })),
    persistir: p.persistir,
    registrarFalha: p.registrarFalha,
    sessaoDisponivel: p.sessaoDisponivel,
    notificar: p.notify,
    preservarRascunho: (anexos) => {
      const chave = `${sessionId}:${chatId}`
      p.setComposerDrafts((current) => ({ ...current, [chave]: { ...(current[chave] ?? { text: '', attachments: [] }), attachments: anexos } }))
    },
    comprometerDraft: (sessao, requestLabel) => {
      p.management.current = p.commitDraft(p.management.current as never, sessionId)
      const derived = requestLabel.trim()
      return derived ? { ...sessao, title: derived.length > 48 ? `${derived.slice(0, 48).trimEnd()}…` : derived } : sessao
    },
    aplicarStatus: (sessao, alvoChat, status) => p.updateSessionAndChatStatus(sessao, alvoChat, status),
    iniciarRun: ({ responseId, historico, modelSelection, texto, opcoes }) =>
      p.iniciarAgirReal(sessionId, chatId, responseId, historico, undefined, modelSelection, texto, opcoes),
    contextoOriginais: p.contextoOriginais,
    contextoAntesPublicar: p.contextoAntesPublicar,
    prepararModoOriginais: p.prepararModoOriginais,
    tempo: p.timeLabel,
    modoAtual: p.selectedMode,
  }
}

export type ResultadoEnvio = 'publicado' | 'preservado' | 'abortado'

/**
 * 'preservado' transfere a tarefa do compositor para a recuperação da
 * conversa, com o mesmo ID. 'abortado' mantém o rascunho no compositor.
 */
export async function enviarMensagemComAnexos(entrada: {
  sessionId: string
  chatId: string
  text: string
  attachments: Attachment[]
  modelSelection: SelecaoModelo
  opcoes?: { modo?: ModoAgir; permissao?: NivelPermissaoAgir; sessao?: Session; esperarPublicacao?: boolean; escolhaJaFeita?: boolean; escolhaVisao?: EscolhaAnexos; usarAnexos?: boolean }
  portas: PortasEnvioAnexos
}): Promise<ResultadoEnvio> {
  const { sessionId, chatId, text, attachments, modelSelection, opcoes, portas } = entrada
  const requestLabel = text.trim() || attachments.map((item) => item.name).join(', ')
  const responseId = `response-${crypto.randomUUID()}`
  const requestedModel = modelSelection.tipo === 'auto' ? 'Auto' : `${modelSelection.providerId} / ${modelSelection.modelId}`
  const base = opcoes?.sessao ?? portas.obterSessao()

  // Sem intenção explícita, apenas guardar e enviar texto: não inspecionar,
  // não sondar o provedor e não perguntar sobre compatibilidade de mídia.
  // A intenção também não é autorização: quando pedida, segue a confirmação.
  const contextoEscolha = () => !portas.contextoAntesPublicar || portas.contextoAntesPublicar(modelSelection, opcoes?.modo ?? portas.modoAtual)
  const escolha = opcoes?.escolhaJaFeita ? opcoes.escolhaVisao
    : opcoes?.usarAnexos ? await escolherEnvioVisao(text, attachments, modelSelection, base?.workspacePath ? (opcoes?.modo ?? portas.modoAtual) : 'ask', undefined, false, undefined, false, contextoEscolha) : undefined
  if (!opcoes?.sessao && !contextoEscolha()) {
    portas.preservarRascunho(attachments)
    portas.notificar('A conversa mudou durante a escolha. O rascunho foi preservado; nada foi enviado ao modelo.')
    return 'abortado'
  }
  if (escolha === null) return 'abortado'
  const escolhaVisao = typeof escolha === 'object' && 'proposta' in escolha ? escolha : undefined
  const selecionarOriginais = typeof escolha === 'object' && 'originais' in escolha ? escolha.originais : undefined

  // R02 — transferência completa ANTES da publicação da mensagem.
  const raizWorkspace = base?.workspacePath ?? null
  const transferencia = await transferirAnexos({
    sessionId, chatId, anexos: attachments, workspaceRoot: raizWorkspace, transporte: transporteAnexosHttp,
  })
  if (!transferencia.todosProntos) {
    // E04 — falha: SEM mensagem, rascunho preservado (texto + itens já prontos).
    portas.preservarRascunho(transferencia.anexos)
    portas.notificar(`Falha ao transferir: ${transferencia.falhas.map((item) => item.name).join(', ')}. Nada foi enviado ao modelo e o rascunho foi preservado.`)
    return 'abortado'
  }

  const anexosPublicados = transferencia.anexos.map(anexo => ({
    ...anexo,
    envioModelo: text.trim() ? 'excluido-sem-codec' as const : undefined,
  }))
  const artifactIds = escolhaVisao?.indices.map(index => anexosPublicados[index]?.artifactId) ?? []
  if (escolhaVisao && artifactIds.some(id => !id)) {
    portas.preservarRascunho(transferencia.anexos)
    portas.notificar('Não foi possível identificar as imagens publicadas. Nada foi enviado.')
    return 'abortado'
  }
  const userMessage: ChatMessage = {
    id: escolhaVisao?.messageId ?? `message-${crypto.randomUUID()}`,
    role: 'user',
    // T23 — só o texto: nomes de arquivo nunca entram disfarçados no histórico.
    content: text.trim(),
    time: portas.tempo(),
    mode: opcoes?.modo ?? portas.modoAtual,
    attachments: anexosPublicados.length > 0 ? anexosPublicados.map((item) => ({ ...item })) : undefined,
  }
  const vaiRodar = Boolean(text.trim())
  const runningResponse: ChatMessage | undefined = vaiRodar ? {
    id: responseId,
    role: 'assistant',
    content: '',
    time: portas.tempo(),
    model: requestedModel,
    running: true,
    inicioEm: Date.now(),
  } : undefined
  if (!base) {
    portas.notificar('A conversa não está mais disponível; o rascunho foi preservado.')
    return 'abortado'
  }
  // Rebaseia sobre o estado vivo depois de qualquer diálogo e transferência.
  // Alterações em outros chats não podem ser substituídas por um snapshot velho.
  // Uma sessão removida durante a espera não pode ser recriada a partir do snapshot.
  const viva = portas.obterSessao()
  const chatAntes = base.chats.find(chat => chat.id === chatId)
  const chatAgora = viva?.chats.find(chat => chat.id === chatId)
  if (!viva || !chatAntes || !chatAgora || !mesmoTerritorio(viva, base) ||
      JSON.stringify(chatAgora.messages) !== JSON.stringify(chatAntes.messages) ||
      (!opcoes?.sessao && portas.contextoAntesPublicar && !portas.contextoAntesPublicar(modelSelection, opcoes?.modo ?? portas.modoAtual))) {
    portas.preservarRascunho(transferencia.anexos)
    portas.notificar('A conversa mudou durante o envio. Os anexos transferidos e o rascunho foram preservados; nenhum conteúdo foi enviado ao modelo.')
    return 'abortado'
  }
  const historico: MensagemSimples[] = [
    ...portas.obterHistorico(),
    ...(vaiRodar ? [{ id: userMessage.id, role: 'user' as const, content: text.trim() }] : []),
  ]
  let atualizada: Session = {
    ...viva,
    updated: 'agora',
    unread: false,
    isDraft: false,
    chats: viva.chats.map((chat) => chat.id === chatId ? {
      ...chat,
      messages: [...chat.messages, userMessage],
      approval: undefined,
    } : chat),
  }
  atualizada = portas.aplicarStatus(atualizada, chatId, 'completed')
  if (viva.chats.some(chat => chat.id !== chatId && chat.status === 'working')) atualizada = { ...atualizada, status: 'working' }
  if (base.isDraft) atualizada = portas.comprometerDraft(atualizada, requestLabel)

  try {
    // Publicação DURÁVEL antes de qualquer efeito remoto (R02/R04).
    portas.aplicar(atualizada, [userMessage])
    const salva = await portas.persistir(atualizada)
    // A fila pode coalescer snapshots. Um ACK de outro estado não confirma
    // esta tarefa se ela ficou fora do snapshot efetivamente publicado.
    if (salva && !salva.chats.find(chat => chat.id === chatId)?.messages.some(
      mensagem => mensagem.id === userMessage.id && mensagem.role === 'user' && mensagem.content === userMessage.content,
    )) throw new SessionPersistenceError('O salvamento confirmado não inclui a mensagem enviada.', 409, 'stale_session_snapshot')
  } catch (error) {
    // A tarefa já está no estado local. A recuperação conserva seu ID e o
    // ACK incerto na fila, sem repetir o envio pelo compositor.
    portas.registrarFalha?.(atualizada, error, userMessage.id)
    portas.notificar('Não foi possível confirmar o salvamento da mensagem. Confira o aviso de recuperação. Nenhum conteúdo foi enviado ao modelo.')
    return 'preservado'
  }
  const obterSessaoPublicada = () => {
    const sessao = portas.obterSessao()
    const chat = sessao?.chats.find(item => item.id === chatId)
    const esperado = atualizada.chats.find(item => item.id === chatId)
    return sessao && chat && esperado && portas.sessaoDisponivel?.() !== false &&
      mesmoTerritorio(sessao, atualizada) && JSON.stringify(chat.messages) === JSON.stringify(esperado.messages)
      ? sessao : undefined
  }
  const iniciarResposta = (sessao: Session, resposta: ChatMessage) => {
    const chats = sessao.chats.map(chat => chat.id === chatId
      ? { ...chat, messages: [...chat.messages, resposta] } : chat)
    portas.aplicar(portas.aplicarStatus({ ...sessao, chats }, chatId, 'working'), [resposta])
  }
  if (vaiRodar && runningResponse && selecionarOriginais) {
    // A mensagem e os anexos já foram publicados. Cancelar daqui em diante
    // não apaga a tarefa e não pode devolver `abortado` (duplicaria no retry).
    const contextoAtual = () => portas.sessaoDisponivel?.() !== false && portas.contextoOriginais?.(atualizada, modelSelection, opcoes?.modo ?? portas.modoAtual) === true
    const fontes = selecionarOriginais.map(indice => ({ messageId: userMessage.id, artifactId: anexosPublicados[indice]?.artifactId ?? '' }))
    let decisao: Awaited<ReturnType<typeof escolherOriginaisPublicados>>
    try {
      if (!contextoAtual()) {
        portas.notificar('Mensagem e anexos guardados; nenhum conteúdo foi enviado ao modelo.')
        return 'publicado'
      }
      // Em workspace o modo é autoridade do servidor; sincronizar apenas a
      // escolha já feita não concede acesso nem inicia o run.
      if (atualizada.workspacePath) {
        if ((opcoes?.modo ?? portas.modoAtual) !== 'ask' || !portas.prepararModoOriginais) throw new Error('Modo indisponível.')
        await portas.prepararModoOriginais()
      }
      decisao = await escolherOriginaisPublicados({ sessionId, chatId, tarefa: userMessage, selecao: modelSelection, fontes, contextoAtual, permitirInspecao: true })
    } catch {
      portas.notificar('Mensagem e anexos guardados; não foi possível preparar o envio. Nenhum conteúdo foi enviado ao modelo.')
      return 'publicado'
    }
    if (!decisao || !contextoAtual()) {
      portas.notificar('Mensagem e anexos guardados; nenhum conteúdo foi enviado ao modelo.')
      return 'publicado'
    }
    const sessaoViva = obterSessaoPublicada()
    if (!sessaoViva) {
      portas.notificar('A conversa mudou após a publicação; nenhum conteúdo foi enviado ao modelo.')
      return 'publicado'
    }
    iniciarResposta(sessaoViva, runningResponse)
    const originais = typeof decisao === 'object' ? decisao : undefined
    try {
      portas.iniciarRun({ responseId, historico, modelSelection, texto: text.trim(), opcoes: {
        ...opcoes, ...(originais ? { originais } : decisao === 'inspecao-mediada' ? { somenteFerramentaAnexos: true } : { somenteGuardarAnexos: true, somenteTexto: true }),
      } })
    } catch {
      portas.notificar('A execução pode ter iniciado. Confira o histórico antes de tentar novamente.')
    }
    return 'publicado'
  }
  if (vaiRodar && runningResponse) {
    const vision = escolhaVisao ? { proposta: escolhaVisao.proposta, messageId: userMessage.id, artifactIds: artifactIds as string[] } : undefined
    if (vision && !await vincularEnvioVisao(vision, { sessionId, chatId, texto: userMessage.content, modelSelection })) {
      portas.notificar('Mensagem e anexos guardados; a autorização de imagem não pôde ser vinculada ao que foi salvo.')
      return 'publicado'
    }
    const contextoVisaoAtual = () => !!obterSessaoPublicada() && (!portas.contextoAntesPublicar ||
      portas.contextoAntesPublicar(modelSelection, opcoes?.modo ?? portas.modoAtual))
    if (escolhaVisao && (!contextoVisaoAtual() || !await confirmarEnvioVisao(escolhaVisao, anexosPublicados) || !contextoVisaoAtual())) {
      portas.notificar('Mensagem e anexos guardados; nenhum conteúdo foi enviado ao modelo.')
      return 'publicado'
    }
    const sessaoViva = obterSessaoPublicada()
    if (!sessaoViva || (portas.contextoAntesPublicar &&
        !portas.contextoAntesPublicar(modelSelection, opcoes?.modo ?? portas.modoAtual))) {
      portas.notificar('Mensagem guardada. A conversa mudou antes da execução; nenhum conteúdo foi enviado ao modelo.')
      return 'publicado'
    }
    // Somente a escolha específica de ferramenta libera sua oferta; ela não
    // dispensa as aprovações de cada operação mediada.
    // Sem anexos novos é uma tarefa textual normal: ferramentas continuam
    // disponíveis, inclusive para consultar fontes de mensagens anteriores.
    const somenteGuardarAnexos = attachments.length > 0 && !vision && escolha !== 'inspecao-mediada'
    iniciarResposta(sessaoViva, runningResponse)
    portas.iniciarRun({ responseId, historico, modelSelection, texto: text.trim(), opcoes: { ...opcoes, ...(vision ? { vision } : {}), ...(somenteGuardarAnexos ? { somenteGuardarAnexos: true, somenteTexto: true } : {}), ...(escolha === 'inspecao-mediada' ? { somenteFerramentaAnexos: true } : {}) } })
  } else if (!vaiRodar) {
    // T23 — anexo sem texto: mensagem salva, NENHUMA chamada de IA.
    portas.notificar('Arquivos armazenados na conversa. Nada foi enviado ao modelo.')
  }
  return 'publicado'
}
