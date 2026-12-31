// ============================================================================
// CartaoFerramenta — o cartão da FATIA 10 no fluxo do chat.
// Estados: 'aguardando' (3 botões, Q1a/Q3a — caminho + prévia) ·
// 'executando' · 'ok' · 'negado' · 'erro' · 'expirado' (F5 no meio).
// Estilo inline de propósito: o contrato de temas cobre o CSS do app; o
// cartão é cirúrgico e não inventa token novo.
// ============================================================================
import type { FerramentaNoChat } from '../types'
import { useState } from 'react'
import { Check } from 'lucide-react'

const historyButtonStyle = { width: 'auto', height: 'auto', maxWidth: '100%', minWidth: 0, padding: '4px 6px',
  whiteSpace: 'normal', overflowWrap: 'anywhere', textAlign: 'left', justifyContent: 'flex-start', lineHeight: 1.4 } as const

const TITULOS: Record<FerramentaNoChat['ferramenta'], string> = {
  ler: 'Ler arquivo',
  listar: 'Listar pasta',
  buscar: 'Buscar arquivos',
  criar: 'Criar arquivo',
  escrever: 'Escrever arquivo',
  excluir: 'Excluir (lixeira)',
  executar: 'Executar comando',
  historico: 'Recuperar histórico do chat',
  anexos: 'Inspecionar anexos desta conversa',
  buscar_chats: 'Localizar outros chats',
  buscar_mensagens_chat: 'Buscar mensagens em outro chat',
  ler_trecho_chat: 'Ler trecho de outro chat',
}

/** Duração medida no cliente (mesmo formato da síntese do grupo). */
function formatarDuracaoCurta(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}min${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}min`
}

const ROTULOS_STATUS: Record<FerramentaNoChat['status'], string> = {
  aguardando: 'Esperando você permitir',
  aguardando_continuacao: 'Aguardando decisão sobre o comando',
  executando: 'Executando…',
  ok: 'Feito',
  negado: 'Negado por você',
  erro: 'Não executou',
  expirado: 'Aprovação expirada ou não confirmada; confira a execução',
}

const COR_STATUS: Record<FerramentaNoChat['status'], string> = {
  aguardando: 'var(--vscode-editorWarning-foreground)',
  aguardando_continuacao: 'var(--vscode-editorWarning-foreground)',
  executando: 'var(--vscode-descriptionForeground)',
  ok: 'var(--vscode-charts-green)',
  negado: 'var(--vscode-editorError-foreground)',
  erro: 'var(--vscode-editorError-foreground)',
  expirado: 'var(--vscode-descriptionForeground)',
}

export interface CartaoFerramentaProps {
  onAbrirFonte?: (referencia: string) => Promise<void>
  onEscolherHistorico?: (referencia: string) => void
  carta: FerramentaNoChat
  onDecidir?: (decisao: 'permitir' | 'negar' | 'sessao') => void
  onDecidirContinuacao?: (decisao: 'continuar' | 'parar') => void
}

// Cartão compacto: a sequência de etapas concluídas substitui os cartões
// volumosos do grupo expandido. Mantém role/aria-label do cartão de origem
// (contratos de teste e leitores de tela), o alvo truncado e o estado.
export function CartaoEtapaCompacta({ carta }: { carta: FerramentaNoChat }) {
  return (
    <div className="chat-step" role="group" aria-label={`Ferramenta: ${TITULOS[carta.ferramenta]}`}>
      <Check size={12} className="chat-step-icon" aria-hidden="true" />
      <div className="chat-step-body">
        <div className="chat-step-label">
          <span className="chat-step-title">{TITULOS[carta.ferramenta]}</span>
          {carta.alvo !== '' && <code className="chat-step-alvo" title={carta.alvo}>{carta.alvo}</code>}
          {typeof carta.inicioEm === 'number' && typeof carta.fimEm === 'number' && (
            <span className="chat-step-duration" title="Duração medida na execução">{formatarDuracaoCurta(carta.fimEm - carta.inicioEm)}</span>
          )}
        </div>
        {carta.resumo && <div className="chat-step-summary">{carta.resumo}</div>}
      </div>
      <span className="chat-step-status">{ROTULOS_STATUS[carta.status]}</span>
    </div>
  )
}

export function CartaoFerramenta({ carta, onDecidir, onDecidirContinuacao, onAbrirFonte, onEscolherHistorico }: CartaoFerramentaProps) {
  const [erroFonte, setErroFonte] = useState('')
  const cor = COR_STATUS[carta.status]
  return (
    <div
      className="chat-tool-card"
      role="group"
      aria-label={`Ferramenta: ${TITULOS[carta.ferramenta]}`}
      style={{
        margin: '6px 0',
        padding: '8px 10px',
        borderRadius: 8,
        border: `1px solid color-mix(in srgb, ${cor} 35%, transparent)`,
        background: 'var(--vscode-editorWidget-background)',
        fontSize: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 12 }}>{TITULOS[carta.ferramenta]}</strong>
        {carta.alvo !== '' && (
          <code style={{ fontSize: 11, opacity: 0.9, wordBreak: 'break-all' }}>{carta.alvo}</code>
        )}
        {typeof carta.inicioEm === 'number' && typeof carta.fimEm === 'number' && (
          <span style={{ marginLeft: carta.alvo !== '' ? 0 : 'auto', color: 'var(--vscode-descriptionForeground)', fontSize: 10, fontVariantNumeric: 'tabular-nums' }} title="Duração medida na execução">
            {formatarDuracaoCurta(carta.fimEm - carta.inicioEm)}
          </span>
        )}
        <span style={{ marginLeft: 'auto', color: cor, fontWeight: 600, fontSize: 11 }}>
          {ROTULOS_STATUS[carta.status]}
        </span>
      </div>

      {carta.status === 'aguardando' && carta.ferramenta === 'excluir' && (
        <div style={{ margin: '6px 0 0', color: COR_STATUS.erro, fontWeight: 600, fontSize: 11 }}>
          Sem desfazer direto — vai para a lixeira do sistema (restaurar é pela lixeira).
        </div>
      )}

      {carta.status === 'aguardando' && carta.previa && (
        <pre
          style={{
            margin: '6px 0 0',
            padding: '6px 8px',
            borderRadius: 6,
            background: 'var(--vscode-textCodeBlock-background)',
            fontFamily: 'monospace',
            fontSize: 11,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            maxHeight: 120,
            overflowY: 'auto',
          }}
        >
          {carta.previa}
        </pre>
      )}

      {carta.status === 'executando' && carta.progresso && (
        <pre style={{ margin: '6px 0 0', padding: '6px 8px', borderRadius: 6, background: 'var(--vscode-textCodeBlock-background)', fontFamily: 'monospace', fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 120, overflowY: 'auto' }}>{carta.progresso}</pre>
      )}
      {carta.resumo && carta.status !== 'aguardando' && carta.status !== 'aguardando_continuacao' && (
        <div style={{ marginTop: 4, opacity: 0.85 }}>{carta.resumo}</div>
      )}
      {!!carta.fontesHistoricas?.length && <div role="list" aria-label="Fontes de outros chats">
        {carta.fontesHistoricas.map(fonte => <div role="listitem" key={fonte.referencia}>
          <button type="button" className="toolbar-button" style={historyButtonStyle} disabled={!onAbrirFonte}
            aria-label={`Abrir fonte ${fonte.title}, mensagem ${fonte.messageId}`}
            onClick={() => { setErroFonte(''); void onAbrirFonte?.(fonte.referencia).catch(() => setErroFonte('A fonte expirou, mudou ou não está acessível. Consulte novamente.')) }}>
            {fonte.title} · {new Date(fonte.timestamp).toLocaleDateString()} · {fonte.messageId}
          </button>
        </div>)}
      </div>}
      {erroFonte && <div role="alert">{erroFonte}</div>}
      {!!carta.escolhasHistoricas?.length && <div role="group" aria-label="Escolher conversa histórica">
        <p>Há mais de uma conversa. Selecione a origem para iniciar uma nova consulta somente leitura.</p>
        {carta.escolhasHistoricas.map((escolha, indice) => <button type="button" key={escolha.referencia} className="toolbar-button" style={historyButtonStyle}
          disabled={!onEscolherHistorico} aria-label={`Consultar conversa ${indice + 1}: ${escolha.title}`}
          onClick={() => onEscolherHistorico?.(escolha.referencia)}>
          {indice + 1}. {escolha.title} · {new Date(escolha.updatedAt).toLocaleString()}
        </button>)}
      </div>}

      {carta.status === 'aguardando_continuacao' && onDecidirContinuacao && (
        <div style={{ marginTop: 8 }}>
          <div style={{ marginBottom: 6, color: COR_STATUS.aguardando_continuacao }}>O comando continua ativo. Deseja aguardar mais dois minutos?</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => onDecidirContinuacao('continuar')} style={{ padding: '4px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', border: `1px solid ${cor}`, background: 'transparent', color: cor }}>Continuar aguardando</button>
            <button type="button" onClick={() => onDecidirContinuacao('parar')} style={{ padding: '4px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', border: `1px solid ${COR_STATUS.erro}`, background: 'transparent', color: COR_STATUS.erro }}>Parar comando</button>
          </div>
        </div>
      )}

      {carta.status === 'aguardando' && onDecidir && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            aria-label="Permitir esta mexida"
            onClick={() => onDecidir('permitir')}
            style={{ padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1px solid ${cor}`, background: 'transparent', color: cor }}
          >
            Permitir
          </button>
          <button
            type="button"
            aria-label="Negar esta mexida"
            onClick={() => onDecidir('negar')}
            style={{ padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: `1px solid ${COR_STATUS.erro}`, background: 'transparent', color: COR_STATUS.erro }}
          >
            Negar
          </button>
          {carta.ferramenta !== 'excluir' && carta.allowSession !== false && (
            <button
              type="button"
              aria-label="Permitir nesta sessão"
              onClick={() => onDecidir('sessao')}
              style={{ padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid var(--vscode-contrastBorder, var(--vscode-descriptionForeground))', background: 'transparent', color: 'var(--vscode-foreground)' }}
            >
              Permitir na Sessão
            </button>
          )}
        </div>
      )}
    </div>
  )
}
