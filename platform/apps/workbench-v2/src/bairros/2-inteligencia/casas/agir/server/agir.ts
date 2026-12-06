// ============================================================================
// Casa Agir — O LOOP (SPEC PARTE 2D §5): o modelo pede ferramenta → a casa
// aplica as regras (é mexida? o dono liberou?) → executa → devolve o
// resultado ao modelo → repete até a IA responder em texto.
// Réguas duras:
//   · TETO configurável de iterações por mensagem (FATIA 11: 1–250, default
//     25, dono = casa Config — nunca rodar de graça);
//   · Parar (AbortSignal) é checado ANTES de cada execução — interromper é
//     SILÊNCIO (sem evento de erro), lição da FATIA 09;
//   · mexida (criar/escrever, Q1a) SEM aprovação do dono NÃO executa — o
//     modelo recebe o "não" e segue o plano sem tocar no arquivo.
// (Os relógios de rede vivem no vizinho real — C2, como na casa Conversa.)
// ============================================================================
import type {
  CategoriaErroAgir,
  EventoAgir,
  ExecutorFerramenta,
  FerramentaId,
  InstrucaoDeProduto,
  MensagemAgir,
  PedidoFerramenta,
  RespostaIteracao,
  ResultadoFerramenta,
  VizinhoProvedor,
} from '../contract'
import { ehMexida } from './ferramentas'

/** Teto default de iterações por mensagem (FATIA 11: a casa Config é dona do
 * número — 1–250; isto é só o fallback quando ninguém mandar). */
export const TETO_PADRAO = 25

export type EmitirAgir = (evento: EventoAgir) => void

export interface OpcoesAgir {
  /** Barreira opcional de publicação do transcript antes de iniciar efeitos. */
  antesDeExecutar?: () => Promise<void>
  /** Fala com o provedor numa iteração (C2 = HTTP real; testes = falso). */
  vizinho: VizinhoProvedor
  /** Histórico da conversa (a mensagem nova do dono já entra aqui). */
  historico: MensagemAgir[]
  /**
   * Instruções de produto compostas pelo SERVIDOR (D141 / DP-06). Aditivo e
   * opcional: ausente = nenhuma instrução, comportamento idêntico ao anterior.
   * O loop apenas REPASSA — ele não decide instrução nenhuma.
   */
  instrucoesDeProduto?: readonly InstrucaoDeProduto[]
  /**
   * Ferramentas que o anúncio ao modelo pode incluir (RF14-4). `undefined` =
   * catálogo inteiro, que é o comportamento histórico.
   */
  ferramentasPermitidas?: readonly string[]
  /** As mãos — C1: falsas; C2: arquivos de verdade. */
  executores: Record<FerramentaId, ExecutorFerramenta>
  /** Saída do fio (C3: vira SSE; testes: lista na mão). */
  emitir: EmitirAgir
  /**
   * Teto desta mensagem (FATIA 11): a rota lê da casa Config e manda aqui.
   * Ausente = TETO_PADRAO (25).
   */
  teto?: number
  /**
   * Gancho de aprovação (o cartão da C3): chamado SÓ para mexidas; resolve
   * `true` = autorizado, `false` = dono negou, texto = bloqueio da ferramenta.
   * Ausente na C1 = executa
   * direto (não há rota ligada, impossível chegar aqui da tela).
   */
  pedirAprovacao?: (pedido: PedidoFerramenta) => Promise<boolean | string>
  /** Aguarda publicações já em curso, sem manter a fila durante rede ou ferramentas. */
  aguardarContexto?: () => Promise<boolean>
  /** Revalida sessão e workspace autoritativos antes de chamadas/effects. */
  validarContexto?: (pedido?: PedidoFerramenta) => boolean
  /** Política server-side por modo; mensagem de bloqueio evita approval/executor. */
  exigirAprovacao?: (pedido: PedidoFerramenta) => boolean
  bloquearFerramenta?: (pedido: PedidoFerramenta) => string | null | Promise<string | null>
  /** Callback de espera longa do executor; não modifica o PTY humano. */
  aguardarContinuacao?: (pedido: PedidoFerramenta) => Promise<boolean>
  /** Parar: o mesmo sinal da conversa (09) — interrompido = silêncio. */
  sinal?: AbortSignal
}

export type StatusAgir = 'respondeu' | 'interrompido' | 'iteracoes_excedidas' | 'loop_bloqueado' | 'erro'

export interface ResultadoAgir {
  status: StatusAgir
  /** Texto final da IA (vazio quando não respondeu). */
  textoFinal: string
  iteracoes: number
  /**
   * O diálogo acumulado (FATIA 11, em `iteracoes_excedidas` — e pós-11 também
   * em `erro` TRANSITÓRIO): a rota guarda por fluxo para o "Continuar"
   * retomar o MESMO fluxo com orçamento cheio.
   */
  mensagensParaRetomar?: MensagemAgir[]
  /** O código do erro (só em `erro`) — a rota decide se é transitório. */
  codigoErro?: CategoriaErroAgir
}

function foiInterrompido(sinal: AbortSignal | undefined): boolean {
  return sinal?.aborted === true
}

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof Error && erro.message) return erro.message
  return 'O serviço falhou no meio do loop.'
}

/**
 * Roda o loop do agente até a IA responder em texto, o dono Parar, ou o teto
 * de iterações estourar. O `historico` de entrada NUNCA é alterado.
 */
export async function rodarAgir(opcoes: OpcoesAgir): Promise<ResultadoAgir> {
  const { vizinho, executores, emitir, pedirAprovacao, sinal } = opcoes
  const teto = opcoes.teto ?? TETO_PADRAO
  const mensagens: MensagemAgir[] = [...opcoes.historico]
  /** Anti-loop (C4, desenho do PERMISSOES.md/doomLoop): assinatura = ferramenta
   * + argumentos exatos. 3 idênticas SEGUIDAS → bloqueia sem executar e sem
   * perguntar ao dono de novo. */
  const assinaturas: string[] = []
  let caminhoParaRecuperar: string | undefined
  let recuperacaoTentada = false

  for (let iteracao = 1; iteracao <= teto; iteracao += 1) {
    if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }
    const pronta = !opcoes.aguardarContexto || await opcoes.aguardarContexto().catch(() => false)
    if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }
    if (!pronta || (opcoes.validarContexto && !opcoes.validarContexto())) {
      const message = 'A sessão ou a pasta de trabalho mudou ou não pôde ser confirmada; a execução foi bloqueada sem trocar de contexto.'
      emitir({ type: 'error', code: 'fluxo', message })
      return { status: 'erro', textoFinal: '', iteracoes: iteracao - 1, codigoErro: 'fluxo' }
    }
    emitir({ type: 'iteracao', iteracao, teto })

    let resposta: RespostaIteracao
    const caminho = caminhoParaRecuperar
    caminhoParaRecuperar = undefined
    try {
      // O contexto do pedido é mantido, mas a chamada inválida fica fora do
      // pedido auxiliar. Alguns provedores continuam no modo de ferramenta
      // se a última mensagem for o resultado de uma chamada.
      const dialogo = caminho === undefined ? mensagens : [
        ...mensagens.slice(0, -2),
        { papel: 'usuario' as const, conteudo: `Etapa automática do Agente Window: faltou conteudo ao criar ${JSON.stringify(caminho)}. Produza agora o corpo do arquivo solicitado seguindo o formato da etapa de recuperação.` },
      ]
      resposta = await vizinho(dialogo, {
        aoTexto: caminho === undefined ? (pedaco) => emitir({ type: 'chunk', text: pedaco }) : undefined,
        aoContexto: (medicao) => emitir({ type: 'context_usage', medicao: { ...medicao, iteracao } }),
        sinal,
        // D141: repassa o que o servidor compôs. Continua valendo que o
        // `historico` de entrada NUNCA é alterado — instrução não é mensagem.
        instrucoesDeProduto: opcoes.instrucoesDeProduto,
        ferramentasPermitidas: caminho === undefined ? opcoes.ferramentasPermitidas : ['criar'],
        instrucaoRecuperacaoCriar: caminho === undefined ? undefined :
          `Etapa interna de recuperação de uma criação que ficou sem conteúdo. O destino ${JSON.stringify(caminho)} está fixado. Use uma única chamada de criar com apenas o argumento conteudo contendo o arquivo completo, de acordo com o pedido original, a habilidade e os arquivos já lidos. Nesta etapa não use outras ferramentas e não tente gerar outros artefatos. Se não conseguir compor o arquivo completo, responda em texto.`,
      })
    } catch (erro) {
      // Parar no meio do fetch = interrupção SILENCIOSA (lição da 09) —
      // só sai erro de verdade quando a culpa é do serviço/rede.
      if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }
      const codigoSuspeito: unknown = erro instanceof Error && 'code' in erro ? (erro as { code?: unknown }).code : undefined
      const codigo: CategoriaErroAgir =
        typeof codigoSuspeito === 'string' && codigoSuspeito !== '' ? (codigoSuspeito as CategoriaErroAgir) : 'http'
      // Erro TRANSITÓRIO (rede/provedor instável): o diálogo acumulado vai
      // junto como retomada — a tela oferece "continuar de onde parou".
      const statusHttp = (erro as { httpStatus?: number })?.httpStatus
      const retomavel = codigo === 'tempo' || codigo === 'endereco' || (codigo === 'http' && (statusHttp === undefined || statusHttp === 429 || statusHttp >= 500))
      emitir({
        type: 'error',
        code: codigo,
        message: mensagemDeErro(erro),
        ...(retomavel ? { retomavel: true as const, iteracoes: iteracao, teto } : {}),
      })
      return {
        status: 'erro',
        textoFinal: '',
        iteracoes: iteracao,
        codigoErro: codigo,
        ...(retomavel ? { mensagensParaRetomar: mensagens } : {}),
      }
    }

    // O texto AO VIVO já saiu pelo `aoTexto` (contrato do vizinho — fonte única).
    if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }
    if (resposta.usoContexto) emitir({ type: 'context_usage', medicao: { ...resposta.usoContexto, iteracao } })

    if (caminho !== undefined) {
      const [pedido] = resposta.pedidos
      const conteudo = pedido?.argumentos.conteudo
      if (resposta.pedidos.length !== 1 || pedido?.ferramenta !== 'criar' ||
        (pedido.argumentos.caminho !== undefined && pedido.argumentos.caminho !== caminho) ||
        typeof conteudo !== 'string' || !conteudo.trim()) {
        const message = 'A IA não entregou o conteúdo completo do arquivo na tentativa de recuperação. O arquivo não foi criado. Peça o artefato em uma parte menor e tente novamente.'
        emitir({ type: 'error', code: 'resposta', message })
        return { status: 'erro', textoFinal: '', iteracoes: iteracao, codigoErro: 'resposta' }
      }
      resposta = { ...resposta, texto: '', pedidos: [
        { ...pedido, argumentos: { caminho, conteudo } },
      ] }
    }

    if (resposta.pedidos.length === 0) {
      emitir({ type: 'done', model: resposta.modelo })
      return { status: 'respondeu', textoFinal: resposta.texto, iteracoes: iteracao }
    }

    // Eco fiel do que a IA pediu — a próxima iteração reconstrói o diálogo.
    mensagens.push({ papel: 'assistente', conteudo: resposta.texto, pedidos: resposta.pedidos })

    for (const pedido of resposta.pedidos) {
      if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }

      emitir({ type: 'tool', pedido })

      const assinatura = `${pedido.ferramenta}:${JSON.stringify(pedido.argumentos)}`
      assinaturas.push(assinatura)
      if (assinaturas.length >= 3 && assinaturas.slice(-3).every((uma) => uma === assinatura)) {
        const motivo = 'Bloqueado: 3 chamadas idênticas seguidas — você provavelmente está em um loop. Mude os argumentos, use outra ferramenta ou peça ajuda ao dono.'
        emitir({ type: 'tool_result', id: pedido.id, ferramenta: pedido.ferramenta, ok: false, resumo: motivo })
        mensagens.push({ papel: 'ferramenta', conteudo: `NÃO EXECUTADO: ${motivo}`, pedidoId: pedido.id, ferramenta: pedido.ferramenta })
        emitir({ type: 'error', code: 'loop', message: 'A IA repetiu a mesma ação 3 vezes seguidas e foi parada por segurança. Reformule o pedido com mais detalhes ou comece uma conversa nova.' })
        return { status: 'loop_bloqueado', textoFinal: '', iteracoes: iteracao }
      }

      const bloqueioPolitica = await opcoes.bloquearFerramenta?.(pedido)
      if (bloqueioPolitica) {
        emitir({ type: 'tool_result', id: pedido.id, ferramenta: pedido.ferramenta, ok: false, resumo: bloqueioPolitica })
        mensagens.push({ papel: 'ferramenta', conteudo: `NÃO EXECUTADO: ${bloqueioPolitica}`, pedidoId: pedido.id, ferramenta: pedido.ferramenta })
        continue
      }

      let liberado: boolean | string = true
      const exigeAprovacao = pedido.ferramenta === 'anexos' || opcoes.exigirAprovacao?.(pedido) === true
      if (exigeAprovacao) {
        liberado = pedirAprovacao ? await pedirAprovacao(pedido) : 'A autorização desta ferramenta está indisponível.'
      } else if (ehMexida(pedido.ferramenta) && pedirAprovacao) {
        // Quem pergunta anuncia o cartão somente quando espera o dono.
        liberado = await pedirAprovacao(pedido)
      }
      // Cancelamento é terminal: um cartão resolvido tarde nunca autoriza efeito.
      if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }

      // RF12-2: a negação do `excluir` diz "nada sumiu" (o "dono negou" a
      // tela usa para pintar o cartão de negado — mantido nos dois textos).
      const textoNegacao = exigeAprovacao
        ? `O dono negou o acesso ${pedido.ferramenta === 'anexos' ? 'aos anexos' : 'ao arquivo'} — nenhum conteúdo desta ferramenta foi enviado.`
        : pedido.ferramenta === 'excluir'
        ? 'O dono negou esta exclusão — nada sumiu.'
        : pedido.ferramenta === 'executar'
          ? 'O dono negou este comando — nenhum processo foi iniciado.'
          : 'O dono negou esta mexida — nada foi escrito.'
      if (liberado === true && opcoes.validarContexto && !opcoes.validarContexto(pedido)) {
        const motivo = 'A sessão ou a pasta mudou após a autorização; a ação não foi executada.'
        emitir({ type: 'tool_result', id: pedido.id, ferramenta: pedido.ferramenta, ok: false, resumo: motivo })
        emitir({ type: 'error', code: 'fluxo', message: motivo })
        return { status: 'erro', textoFinal: '', iteracoes: iteracao, codigoErro: 'fluxo' }
      }
      if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao - 1 }
      let pedidoExecucao = pedido
      const executarPedido = async (): Promise<ResultadoFerramenta> => {
        if (opcoes.antesDeExecutar) {
          await opcoes.antesDeExecutar()
          if (foiInterrompido(sinal) || (opcoes.validarContexto && !opcoes.validarContexto(pedidoExecucao))) {
            return { ok: false, resumo: 'O contexto mudou antes da execução; a ferramenta não foi iniciada.' }
          }
        }
        try { return await executores[pedido.ferramenta](pedidoExecucao, {
        sinal,
        aoProgresso: (text: string) => emitir({ type: 'tool_progress', id: pedidoExecucao.id, text }),
        aguardarContinuacao: () => opcoes.aguardarContinuacao?.(pedido) ?? Promise.resolve(false),
        }) } catch {
          return { ok: false, erroTerminal: true, efeitoIniciado: ehMexida(pedido.ferramenta), resumo: 'A ferramenta falhou inesperadamente. Confira a origem e os resultados antes de tentar novamente; os efeitos não puderam ser confirmados.' }
        }
      }
      const resumoBloqueio = (decisao: boolean | string) => typeof decisao === 'string' ? decisao : textoNegacao
      let resultado: ResultadoFerramenta = liberado === true
        ? await executarPedido()
        : { ok: false, resumo: resumoBloqueio(liberado) }

      while (pedido.ferramenta === 'excluir' && resultado.requerNovaAprovacao) {
        if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao }
        emitir({ type: 'tool_result', id: pedidoExecucao.id, ferramenta: pedido.ferramenta, ok: false, resumo: resultado.resumo })
        // ID novo impede que um duplo clique no cartão antigo autorize o novo alvo.
        pedidoExecucao = { ...pedido, id: `${pedido.id}-reconfirmacao-${globalThis.crypto.randomUUID()}` }
        emitir({ type: 'tool', pedido: pedidoExecucao })
        liberado = await pedirAprovacao?.(pedidoExecucao) ?? 'A autorização desta ferramenta está indisponível.'
        if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao }
        if (opcoes.validarContexto && !opcoes.validarContexto(pedido)) {
          resultado = { ok: false, resumo: 'A sessão ou pasta mudou; exclusão não executada.' }
          break
        }
        resultado = liberado === true ? await executarPedido() : { ok: false, resumo: resumoBloqueio(liberado) }
      }

      emitir({
        type: 'tool_result',
        id: pedidoExecucao.id,
        ferramenta: pedido.ferramenta,
        ok: resultado.ok,
        resumo: resultado.resumo,
        ...(resultado.fontesHistoricas?.length ? { fontesHistoricas: resultado.fontesHistoricas } : {}),
        ...(resultado.escolhasHistoricas?.length ? { escolhasHistoricas: resultado.escolhasHistoricas } : {}),
        ...(resultado.efeitoIniciado ? { efeitoIniciado: true } : {}),
      })

      mensagens.push({
        papel: 'ferramenta',
        conteudo: resultado.ok ? (resultado.conteudo ?? resultado.resumo) : `${resultado.efeitoIniciado ? 'EFEITO PARCIAL' : 'NÃO EXECUTADO'}: ${resultado.resumo}`,
        pedidoId: pedido.id,
        ferramenta: pedido.ferramenta,
        ...(resultado.ok && resultado.rastreioMediado ? { rastreioMediado: resultado.rastreioMediado } : {}),
      })
      if (resultado.erroTerminal) {
        emitir({ type: 'error', code: 'resposta', message: resultado.resumo })
        return { status: 'erro', textoFinal: '', iteracoes: iteracao, codigoErro: 'resposta' }
      }
      // Uma chamada de criação incompleta pode pedir o corpo separado. O próximo
      // passo preserva o caminho e volta a passar pelo mesmo executor e política.
      const { caminho: destino, conteudo } = pedido.argumentos
      if (!recuperacaoTentada && iteracao < teto && resposta.pedidos.length === 1 &&
        pedido.ferramenta === 'criar' && liberado === true && !resultado.ok && !resultado.efeitoIniciado &&
        typeof destino === 'string' && destino.length > 0 && (typeof conteudo !== 'string' || conteudo.length === 0)) {
        caminhoParaRecuperar = destino
        recuperacaoTentada = true
      }
      // Preserva o resultado já concluído; não inicia outra chamada/tool após terminalização.
      if (foiInterrompido(sinal)) return { status: 'interrompido', textoFinal: '', iteracoes: iteracao }
    }
  }

  // FATIA 11: o teto PAUSA (não erra) — o fio emite `teto` e a rota guarda
  // o diálogo para o "Continuar" retomar o MESMO fluxo com orçamento cheio.
  emitir({ type: 'teto', iteracoes: teto, teto })
  return { status: 'iteracoes_excedidas', textoFinal: '', iteracoes: teto, mensagensParaRetomar: mensagens }
}
