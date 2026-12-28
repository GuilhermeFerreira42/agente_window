// C-3a — ciclo de vida dos anexos na exclusão da conversa (T27/T28/T29/R12).
//
// Ordem exigida pelo contrato (02_CONTRATOS §Lixeira):
//  1. plano durável enumera os privados exclusivos ANTES de destruir o
//     catálogo que prova ownership (`registrarPlanoAnexos`, chamado pelo
//     tombstone);
//  2. cada arquivo privado vai para a LIXEIRA do sistema (`moverParaLixeira`);
//     nunca `rm` permanente de arquivo final;
//  3. falha em qualquer item deixa o plano `falhou`, PRESERVA o arquivo e o
//     ledger, e a exclusão retorna pendente — não anunciamos limpeza
//     concluída com vínculo órfão (B06/H3);
//  4. só com o plano completo o ledger sai e o tombstone pode concluir.
//
// Referências de projeto e cópias na raiz do workspace NUNCA tocam o arquivo
// do usuário: a exclusão remove apenas o registro.
import { lstat } from 'node:fs/promises'
import path from 'node:path'
import { getAppDir } from '../paths'
import { PersistenceProblem } from '../persistenceErrors'
import { getDatabase } from '../database'
import {
  artefatosSemPlano, inserirPlanoLimpeza, listarArtigosChat, marcarPlano, obterArtigo, planosPendentes, registrarIntencaoLimpeza,
  removerLedgerDoChat,
} from './catalogo'
import { problemaDeEtapa, type EtapaExclusao } from '../diagnosticoDeExclusao'
import { caminhoAbsolutoDeArtigo, hashDeArquivo, raizPrivadaChat } from './estoque'
import { garantirDiretorioReal, garantirDentroDaRaiz } from './contencao'
import { lixeiraDoSistema, type PortaLixeira } from './lixeira'
import { caminhoOriginalHistorico } from './originalHistorico'

export interface OpcoesLimpeza {
  /** Porta da Lixeira injetável (ensaios usam pastaTrash temporária). */
  lixeira?: PortaLixeira
  /** Opções repassadas à porta (pastaTrash/plataforma/executar dos ensaios). */
  lixeiraOpcoes?: Parameters<PortaLixeira['mover']>[1]
  appDir?: string
  /** Retomada explícita; efeito incerto não autoriza repetir operação sem prova. */
  verificacaoExplicita?: boolean
  /** Remove também os blobs privados de UM chat (T28); ausente = sessão toda. */
  chatId?: string
}

export function temAnexosPrivadosPendentes(sessionId: string, chatId?: string): boolean {
  // Workspace-copy também pode ter uma cópia histórica privada pendente.
  return planosPendentes(sessionId)
    .filter(item => chatId === undefined || item.chatId === chatId)
    .some(item => (item.alvo === 'chat-copy' || item.alvo === 'workspace-copy') && item.state !== 'concluido')
}

/** Captura o ownership de TODOS os artefatos do dono no plano (antes de destruir). */
export function registrarPlanoAnexos(sessionId: string, chatId?: string): void {
  const db = getDatabase()
  const chats = chatId
    ? [{ chat_id: chatId }]
    : db.prepare('SELECT DISTINCT chat_id FROM attachment_artifacts WHERE session_id = ?').all(sessionId) as Array<{ chat_id: string }>
  for (const { chat_id: alvoChat } of chats) {
    for (const artigo of listarArtigosChat(sessionId, alvoChat)) {
      const alvo = artigo.mode === 'reference' ? 'referencia' as const
        : artigo.rootKind === 'workspace' ? 'workspace-copy' as const
        : 'chat-copy' as const
      inserirPlanoLimpeza({
        sessionId, chatId: alvoChat, artifactId: artigo.artifactId, alvo, locator: artigo.locator,
        rootKind: artigo.rootKind, workspaceRoot: artigo.workspaceRoot, sha256: artigo.sha256,
      })
    }
  }
}

/**
 * R4/R5 (proposta 2026-12-24) — cobertura 100% antes de qualquer destruição.
 * Re-registra idempotentemente o que faltar; se mesmo assim um artefato do
 * dono ficou sem linha no plano, recusa com 503 `deletion_plan_incomplete`
 * (fase + correlationId no log local) — nunca prossegue para o ledger.
 */
export function garantirCoberturaDoPlano(sessionId: string, chatId?: string, etapa: EtapaExclusao = 'preparar_exclusao'): void {
  registrarPlanoAnexos(sessionId, chatId)
  if (artefatosSemPlano(sessionId, chatId) > 0) {
    throw problemaDeEtapa(etapa, 503, 'deletion_plan_incomplete',
      'Não foi possível preparar o índice dos anexos desta conversa. Nada foi excluído; tente novamente.')
  }
}

/**
 * Resolve o alvo privado do plano com contenção real: precisa estar sob a raiz
 * privada da conversa, cada pai sem link, e não pode ser link.
 */
async function alvoPrivadoDe(linha: ReturnType<typeof planosPendentes>[number], appDir?: string): Promise<string | null | 'ausente'> {
  const artigo = obterArtigo(linha.artifactId)
  if (!artigo || artigo.chatId !== linha.chatId || artigo.rootKind !== 'appdir' || artigo.locator !== linha.locator) return null
  const raizChats = artigo.papel === 'gerado-gerenciado'
    ? path.join(appDir ?? getAppDir(), 'artifacts', artigo.sessionId, artigo.chatId, artigo.artifactId)
    : raizPrivadaChat(appDir)
  const absoluto = caminhoAbsolutoDeArtigo(artigo, appDir)
  try {
    await garantirDiretorioReal(raizChats)
    const contido = await garantirDentroDaRaiz(raizChats, absoluto, { code: 'cleanup_out_of_scope' })
    return contido.alvo
  } catch (erro) {
    if (erro instanceof PersistenceProblem && erro.status === 404) return 'ausente'
    return null
  }
}

async function statLimpeza(caminho: string) {
  return lstat(caminho, { bigint: true }).catch((erro: NodeJS.ErrnoException) => {
    if (erro.code === 'ENOENT') return null
    throw erro
  })
}

function identidadeLimpeza(info: NonNullable<Awaited<ReturnType<typeof statLimpeza>>>) {
  return [info.dev, info.ino, info.size, info.mtimeNs].map(String).join(':')
}

async function moverItemPrivado(
  linha: ReturnType<typeof planosPendentes>[number], origem: string, opcoes: OpcoesLimpeza, somenteAusente = false,
): Promise<boolean> {
  const info = await statLimpeza(origem)
  if (linha.state === 'falhou' && linha.motivo !== 'recusa-comprovada') {
    // Apenas o destino retornado pela porta é elegível. Legado sem identidade
    // ou sem destino segue pendente, mesmo que a origem tenha sumido.
    if (info || !linha.identidadeOrigem || !linha.destino || !path.isAbsolute(linha.destino)) return false
    await garantirDiretorioReal(path.dirname(linha.destino))
    const destino = await statLimpeza(linha.destino)
    return !!destino && destino.isFile() && !destino.isSymbolicLink() &&
      identidadeLimpeza(destino) === linha.identidadeOrigem && !!linha.sha256 &&
      await hashDeArquivo(linha.destino) === linha.sha256
  }
  if (!info) return true
  if (somenteAusente) return false
  if (!info.isFile() || info.isSymbolicLink() || info.ino === 0n) return false
  if (linha.sha256 && await hashDeArquivo(origem) !== linha.sha256) return false
  const identidade = identidadeLimpeza(info)
  const validar = async () => {
    await garantirDiretorioReal(path.dirname(origem))
    const atual = await statLimpeza(origem)
    return !!atual && atual.isFile() && identidadeLimpeza(atual) === identidade && atual.ctimeNs === info.ctimeNs &&
      (await opcoes.lixeiraOpcoes?.validar?.() ?? true)
  }
  if (!await validar()) return false
  registrarIntencaoLimpeza(linha.artifactId, identidade)
  const resultado = await (opcoes.lixeira ?? lixeiraDoSistema).mover(origem, { ...opcoes.lixeiraOpcoes, validar })
  if (resultado.ok) return true
  marcarPlano(linha.artifactId, 'falhou', resultado.destino ?? null, resultado.efeitoIniciado === false ? 'recusa-comprovada' : 'efeito-incerto')
  return false
}

async function moverParaLixeiraSeConfirmado(
  linha: ReturnType<typeof planosPendentes>[number], opcoes: OpcoesLimpeza,
): Promise<'concluido' | 'falhou' | 'referencia' | 'workspace-copy'> {
  if (linha.alvo === 'referencia') return 'referencia'
  if (linha.alvo === 'workspace-copy') {
    const artigo = obterArtigo(linha.artifactId)
    if (!artigo || artigo.chatId !== linha.chatId || artigo.rootKind !== 'workspace' || artigo.locator !== linha.locator) return 'falhou'
    const original = caminhoOriginalHistorico(artigo, opcoes.appDir ?? getAppDir())
    let ausente = false
    try {
      await garantirDiretorioReal(path.dirname(original))
      await garantirDentroDaRaiz(raizPrivadaChat(opcoes.appDir), original, { code: 'cleanup_out_of_scope' })
    } catch (erro) {
      if (!(erro instanceof PersistenceProblem && erro.status === 404)) return 'falhou'
      ausente = true
    }
    return await moverItemPrivado(linha, original, opcoes, ausente) ? 'workspace-copy' : 'falhou'
  }
  const absoluto = await alvoPrivadoDe(linha, opcoes.appDir)
  if (!absoluto) return 'falhou'
  if (absoluto === 'ausente') {
    const artigo = obterArtigo(linha.artifactId)
    if (!artigo) return 'falhou'
    return await moverItemPrivado(linha, caminhoAbsolutoDeArtigo(artigo, opcoes.appDir), opcoes, true) ? 'concluido' : 'falhou'
  }
  return await moverItemPrivado(linha, absoluto, opcoes) ? 'concluido' : 'falhou'
}

/**
 * Executa o plano registrado (retomável). Devolve `true` somente quando TODO
 * alvo privado foi resolvido; qualquer falha mantém o plano e o ledger.
 */
export async function executarPlanoAnexos(sessionId: string, opcoes: OpcoesLimpeza = {}): Promise<boolean> {
  // R3 — seleção por DONO registrado no plano (vem do catálogo na captura):
  // nunca por prefixo de string do locator (o locator começa em `chats/…`).
  // Referências e cópias de projeto não têm blob privado a mover e pertencem
  // ao mesmo dono da captura.
  //
  // R5 — laço de cobertura FIXO: a captura pode envelhecer DURANTE a própria
  // limpeza (ex.: um upload em voo finaliza e vincula um artefato ao catálogo
  // enquanto A está sendo movida). Itens que se vinculam nesse intervalo são
  // RE-REGISTRADOS aqui e PROCESSADOS na passada seguinte — nunca apagados do
  // ledger sem terem ido para a Lixeira. Limitado a 3 passadas (um produtor
  // raivoso não pode segurar a exclusão para sempre): ao atingir o limite, o
  // catálogo NÃO é destruído e a retomada refaz tudo.
  const MAX_PASSADAS = 3
  for (let passada = 1; ; passada++) {
    const linhas = opcoes.chatId
      ? planosPendentes(sessionId, { chatId: opcoes.chatId })
      : planosPendentes(sessionId)
    let completo = true
    for (const linha of linhas) {
      if (linha.state === 'concluido') continue
      try {
        const resultado = await moverParaLixeiraSeConfirmado(linha, opcoes)
        if (resultado === 'falhou') {
          completo = false
          // Evidência DURÁVEL do motivo (hash divergente, alvo fora da raiz,
          // Lixeira recusou) — o plano não pode ficar `pendente` sem diagnóstico.
          if (planosPendentes(sessionId).find((item) => item.artifactId === linha.artifactId)?.state !== 'falhou') {
            marcarPlano(linha.artifactId, 'falhou', null, 'recusa-comprovada')
          }
          continue
        }
        if (resultado === 'referencia' || resultado === 'workspace-copy' || resultado === 'concluido') {
          marcarPlano(linha.artifactId, 'concluido')
        }
      } catch {
        completo = false
        // Se a chamada começou, a intenção já está gravada. Do contrário a
        // falha de leitura é anterior a qualquer efeito da Lixeira.
        if (planosPendentes(sessionId).find(item => item.artifactId === linha.artifactId)?.state !== 'falhou') {
          marcarPlano(linha.artifactId, 'falhou', null, 'recusa-comprovada')
        }
      }
    }
    if (!completo) return false

    // Re-cobertura no MOMENTO da destruição (R5): re-registra o que falta
    // (idempotente) e processa o que apareceu nesta janela. Falha de cobertura
    // honesta (503 deletion_plan_incomplete) antes de qualquer destruição.
    garantirCoberturaDoPlano(sessionId, opcoes.chatId, 'plano_anexos')
    const restantes = (opcoes.chatId
      ? planosPendentes(sessionId, { chatId: opcoes.chatId })
      : planosPendentes(sessionId))
      .filter((linha) => linha.state !== 'concluido')
    if (restantes.length === 0) break
    if (passada >= MAX_PASSADAS) {
      // Nunca destruir o ledger com pendência: a exclusão segue registrada e
      // a retomada refaz a cobertura por completo.
      throw problemaDeEtapa('plano_anexos', 503, 'deletion_plan_incomplete',
        'Anexos continuaram a ser vinculados durante a exclusão. Nada foi destruído; tente novamente.')
    }
  }

  // R5 — destruição do ledger numa ÚNICA transação, COM a pré-condição de
  // cobertura re-verificada dentro dela: um artefato vinculado entre a última
  // passada e o DELETE é visto pela transação (o INSERT contendor bloqueia na
  // IMMEDIATE) e recusa a destruição em vez de ser apagado sem cobertura —
  // rollback total, nada é destruído.
  const db = getDatabase()
  const destruirLedger = db.transaction(() => {
    garantirCoberturaDoPlano(sessionId, opcoes.chatId, 'plano_anexos')
    const pendentes = (opcoes.chatId
      ? planosPendentes(sessionId, { chatId: opcoes.chatId })
      : planosPendentes(sessionId))
      .filter((linha) => linha.state !== 'concluido')
    if (pendentes.length > 0) {
      // Estado impossível fora de corrida: mesmo assim, nada é destruído.
      throw problemaDeEtapa('plano_anexos', 503, 'deletion_plan_incomplete',
        'Há anexos privados pendentes; o catálogo não será removido. Tente novamente.')
    }
    if (opcoes.chatId) {
      // `removerLedgerDoChat` já apaga artefatos E tentativas SÓ deste chat; o
      // vizinho permanece intacto (R3).
      removerLedgerDoChat(sessionId, opcoes.chatId)
      db.prepare('DELETE FROM explorer_project_work WHERE session_id = ? AND chat_id = ? AND NOT EXISTS (SELECT 1 FROM explorer_project_moves m WHERE m.root = explorer_project_work.root)').run(sessionId, opcoes.chatId)
      db.prepare('DELETE FROM attachment_cleanup_plan WHERE session_id = ? AND chat_id = ? AND state = ?')
        .run(sessionId, opcoes.chatId, 'concluido')
    } else {
      db.prepare('DELETE FROM attachment_artifacts WHERE session_id = ?').run(sessionId)
      db.prepare('DELETE FROM explorer_project_work WHERE session_id = ? AND NOT EXISTS (SELECT 1 FROM explorer_project_moves m WHERE m.root = explorer_project_work.root)').run(sessionId)
      db.prepare('DELETE FROM attachment_uploads WHERE session_id = ?').run(sessionId)
      db.prepare('DELETE FROM attachment_cleanup_plan WHERE session_id = ? AND state = ?')
        .run(sessionId, 'concluido')
    }
  })
  destruirLedger.immediate()
  return true
}

/** Stages privados de UM chat: `uploads/stages/<sessão>/<chat>/*.part` — a
 * árvore do vizinho jamais entra no alvo (nem a sessão-pai, se não vazia). */
export async function removerStagesDoChat(sessionId: string, chatId: string, appDir?: string): Promise<void> {
  const raiz = path.join(appDir ?? getAppDir(), 'uploads', 'stages', sessionId, chatId)
  const { readdir, rmdir, unlink } = await import('node:fs/promises')
  const entradas = await readdir(raiz).catch(() => null)
  if (!entradas) {
    // Diretório pode não existir; tenta remover a folha da sessão vazio.
    await rmdir(path.dirname(raiz)).catch(() => undefined)
    return
  }
  for (const entrada of entradas) {
    await unlink(path.join(raiz, entrada)).catch(() => undefined)
  }
  await rmdir(raiz).catch(() => undefined)
  // Limpeza de vaidade: não deixa a pasta da sessão vazia para trás.
  await rmdir(path.dirname(raiz)).catch(() => undefined)
}

/** Stages privados da sessão: temporários próprios, descartados por identidade. */
export async function removerStagesDaSessao(sessionId: string, appDir?: string): Promise<void> {
  const raiz = path.join(appDir ?? getAppDir(), 'uploads', 'stages')
  const alvo = path.join(raiz, sessionId)
  // Nunca recursive: só o diretório vazio da identidade própria.
  const { readdir, rmdir } = await import('node:fs/promises')
  const entradas = await readdir(alvo).catch(() => null)
  if (!entradas) return
  for (const entrada of entradas) {
    const sub = path.join(alvo, entrada)
    const arquivos = await readdir(sub).catch(() => [] as string[])
    for (const arquivo of arquivos) {
      const { unlink } = await import('node:fs/promises')
      await unlink(path.join(sub, arquivo)).catch(() => undefined)
    }
    await rmdir(sub).catch(() => undefined)
  }
  await rmdir(alvo).catch(() => undefined)
}
