import { useEffect, useRef, useState } from 'react'

type Formato = 'png' | 'wav' | 'mp4' | 'pdf'
type Resultado = { estado: 'comprovado' | 'incompativel' | 'desconhecido'; verificacao?: string; destino?: string; audioVideo?: 'comprovado' | 'desconhecido'; limites?: { itemBytes: number; totalBytes: number; quantidade: number; corpoBytes: number } }
function limitesComprovados(resultado: Resultado | undefined): boolean {
  const l = resultado?.limites
  return !!l && [l.itemBytes, l.totalBytes, l.quantidade, l.corpoBytes].every(v => Number.isSafeInteger(v) && v > 0)
}
const formatos: readonly { id: Formato; rotulo: string }[] = [
  { id: 'png', rotulo: 'Imagem PNG' }, { id: 'wav', rotulo: 'Áudio WAV' }, { id: 'mp4', rotulo: 'Vídeo MP4' }, { id: 'pdf', rotulo: 'PDF' },
]
async function consultar(providerId: string, modelId: string, formato: Formato, verificar?: string, signal?: AbortSignal): Promise<Resultado> {
  const resposta = await fetch('/api/agir/multimodal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
    body: JSON.stringify({ modelSelection: { tipo: 'explicita', providerId, modelId }, formato, ...(verificar && { verificar }) }) })
  if (!resposta.ok) throw new Error('Não foi possível consultar esta rota.')
  return resposta.json() as Promise<Resultado>
}

/** Consultar lê somente o cache do servidor. Apenas o segundo clique sonda o provedor. */
export function VerificacaoMultimodal({ providerId, modelId: modeloPadrao, modelos, habilitado }: { providerId: string; modelId: string; modelos?: readonly string[]; habilitado: boolean }) {
  const [escolhido, setEscolhido] = useState(modeloPadrao)
  const modelId = modelos?.length ? (modelos.includes(escolhido) ? escolhido : modelos[0]) : modeloPadrao
  useEffect(() => { setEscolhido(modeloPadrao) }, [providerId, modeloPadrao])
  const [resultados, setResultados] = useState<Partial<Record<Formato, Resultado>>>({})
  const [confirmar, setConfirmar] = useState<Formato>()
  const [ocupado, setOcupado] = useState<Formato>()
  const [erro, setErro] = useState('')
  const epoca = useRef(0)
  useEffect(() => {
    const atual = ++epoca.current, controlador = new AbortController()
    setResultados({}); setConfirmar(undefined); setOcupado(undefined); setErro('')
    if (habilitado && modelId.trim()) for (const { id } of formatos) {
      consultar(providerId, modelId, id, undefined, controlador.signal).then(resultado => {
        if (atual === epoca.current) setResultados(anterior => ({ ...anterior, [id]: resultado }))
      }).catch(() => { if (atual === epoca.current) setResultados(anterior => ({ ...anterior, [id]: { estado: 'desconhecido' } })) })
    }
    return () => { epoca.current++; controlador.abort() }
  }, [providerId, modelId, habilitado])

  async function executar(id: Formato) {
    const token = resultados[id]?.verificacao, atual = epoca.current
    if (!token || ocupado) return
    setConfirmar(undefined); setOcupado(id); setErro('')
    try {
      const resultado = await consultar(providerId, modelId, id, token)
      if (atual === epoca.current) setResultados(anterior => ({ ...anterior, [id]: resultado }))
    } catch {
      if (atual === epoca.current) { setResultados(anterior => ({ ...anterior, [id]: { estado: 'desconhecido' } })); setErro('Verificação não concluída. Confira o destino e tente novamente.') }
    } finally { if (atual === epoca.current) setOcupado(undefined) }
  }
  return <section className="providers-field" aria-label="Capacidades de anexos">
    <strong>Capacidades de anexos</strong>
    {modelos && modelos.length > 0 && <label>Modelo para verificar
      <select className="providers-input" aria-label="Modelo para verificar capacidades de anexos" value={modelId} disabled={!habilitado} onChange={event => setEscolhido(event.target.value)}>
        {modelos.map(modelo => <option key={modelo} value={modelo}>{modelo}</option>)}
      </select>
    </label>}
    <small>{habilitado ? 'A consulta mostra apenas provas em cache. A verificação usa conteúdo sintético, pode gerar cobrança e não envia seus arquivos.' : 'Salve e habilite este modelo para consultar a rota.'}</small>
    {formatos.map(({ id, rotulo }) => {
      const resultado = resultados[id], estado = resultado?.estado
      const descricao = estado === 'comprovado' ? 'Comprovado' : estado === 'incompativel' ? 'Incompatível' : 'Desconhecido'
      return <div key={id} className="providers-field">
        <span>{rotulo}: {descricao}{id === 'mp4' && estado === 'comprovado' && resultado?.audioVideo !== 'comprovado' ? ' · áudio do vídeo não comprovado' : ''}</span>
        {id === 'png' && estado === 'comprovado' && <small>O teste confirmou a interpretação de um exemplo pequeno, não os limites da rota. Os tetos de envio de imagem são locais; o destino pode impor limites menores.</small>}
        {id !== 'png' && estado === 'comprovado' && !limitesComprovados(resultado) && <small>O teste sintético confirmou a interpretação deste exemplo. Os limites da rota ainda não foram comprovados; isso não habilita o envio de originais.</small>}
        <button type="button" className="providers-btn is-secondary" disabled={!habilitado || !resultado?.verificacao || Boolean(ocupado)} onClick={() => setConfirmar(id)}>
          {ocupado === id ? 'Verificando…' : estado === 'comprovado' ? 'Verificar novamente' : 'Verificar'}
        </button>
        {confirmar === id && <div role="group" aria-label={`Confirmar verificação de ${rotulo}`}>
          <small>Enviar um teste sintético de {rotulo} para {providerId} / {modelId}? Isso pode ter custo. Seus anexos não serão enviados.</small>
          <button type="button" className="providers-btn is-secondary" onClick={() => setConfirmar(undefined)}>Cancelar</button>
          <button type="button" className="providers-btn is-secondary" onClick={() => void executar(id)}>Enviar teste</button>
        </div>}
      </div>
    })}
    {erro && <small role="alert">{erro}</small>}
  </section>
}
