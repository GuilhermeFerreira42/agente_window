import { useEffect, useRef, useState } from 'react'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { Attachment } from '../types'

interface ItemPrevia { id: string; representacao: string; motivo: string }
interface RespostaPrevia { chave: string; rotulos: Record<string, string> }

function descricao(item: ItemPrevia): string {
  if (item.representacao === 'imagem-preparada') return 'Imagem, com preparação quando necessária'
  if (item.representacao === 'amostras-video') return 'Amostras de vídeo e áudio disponíveis sob pedido'
  if (item.representacao === 'quadro') return 'Quadro de vídeo disponível sob pedido'
  if (item.representacao === 'texto-pdf') return 'Texto do PDF, sem OCR'
  if (item.representacao === 'transcricao') return 'Transcrição local disponível sob pedido'
  if (item.motivo === 'limite-fonte') return 'Prévia: o arquivo excede o limite do leitor local; ainda pode ser guardado'
  if (item.representacao === 'original') return 'Envio do original previsto'
  if (item.motivo === 'destino-diferente-no-lote') return 'Prévia: este arquivo exige outro destino e pode ser enviado separadamente'
  if (item.motivo === 'limite-individual' || item.motivo === 'limite-conjunto') return 'Prévia: limite de envio excedido; o arquivo ainda pode ser guardado'
  if (item.motivo === 'modalidade-nao-suportada') return 'O modelo selecionado não aceita este tipo de mídia. O arquivo pode ser guardado na conversa.'
  return 'Prévia: suporte de envio não confirmado; alternativas locais podem estar disponíveis'
}

/** Prévia puramente informativa: só metadados, não é consentimento nem abre arquivo. */
export function usePreviaAnexos(anexos: readonly Attachment[], selecao: SelecaoModelo, temTexto: boolean): Record<string, string> {
  // IDs internos por posição; nem nomes de arquivo nem texto vão ao servidor.
  const itens = anexos.flatMap((anexo, index) => {
    if (anexo.kind !== 'local' || !Number.isSafeInteger(anexo.bytes) || anexo.bytes! < 0) return []
    const extensao = anexo.name.match(/\.([a-z0-9]{1,12})$/iu)?.[1].toLowerCase() ?? 'outro'
    return [{ id: `item-${index}`, formato: extensao, bytes: anexo.bytes! }]
  })
  const chave = JSON.stringify({ modelSelection: selecao, itens: temTexto && itens.length <= 32 ? itens : [] })
  const [resposta, setResposta] = useState<RespostaPrevia>()
  const epoca = useRef(0)
  useEffect(() => {
    const atual = ++epoca.current, controlador = new AbortController()
    const pedido = JSON.parse(chave) as { modelSelection: SelecaoModelo; itens: Array<{ id: string; formato: string; bytes: number }> }
    if (pedido.itens.length) {
      fetch('/api/agir/plano-anexos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: chave, signal: controlador.signal })
        .then(async res => {
          if (!res.ok) throw new Error('prévia indisponível')
          const corpo = await res.json() as { itens?: ItemPrevia[] }
          if (!Array.isArray(corpo.itens)) throw new Error('prévia inválida')
          const rotulos: Record<string, string> = {}
          for (const item of corpo.itens) if (item && pedido.itens.some(p => p.id === item.id) && typeof item.representacao === 'string' && typeof item.motivo === 'string') rotulos[item.id] = descricao(item)
          if (atual === epoca.current) setResposta({ chave, rotulos })
        }).catch(() => { if (atual === epoca.current) setResposta({ chave, rotulos: {} }) })
    }
    return () => { epoca.current = atual + 1; controlador.abort() }
  }, [chave])
  return resposta?.chave === chave ? resposta.rotulos : {}
}
