// ============================================================================
// Casa Provedores — a tela (D69: bairro 2 · Inteligência).
// Cara desenhada com o dono em 15/10 (mockup_provedores.html — removido na limpeza de 21/10; a cara já está neste código):
// lista à esquerda com busca · formulário à direita · olhinho na chave (D83) ·
// avisos honestos do teste de conexão · 8 provedores (7 nativos + genérico).
// ============================================================================
import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, CircleAlert, Eye, EyeOff, Gauge, LoaderCircle, Save, Search, Settings2, Sparkles, TriangleAlert, Wifi } from 'lucide-react'
import type { EstadoProvedores, ProvedorConfig, ProvedorNaTela, ResultadoTeste } from '../contract'
import { DESCRITORES, descritorPorId } from '../descritores/registro'
import { buscarModelos, carregarEstado, consultarCapacidade, revelarChave, salvar, testar } from './client/api'
import { modoContextoEfetivo, saidaEfetiva, type CapacidadeContexto } from '../../../../../domain/capacidadeContexto'
import { VerificacaoMultimodal } from './VerificacaoMultimodal'
import '../providers.css'

type Grupo = { titulo: string; itens: { id: string; nome: string; tag?: string }[] }
type ConsultaModelos = {
  estado: 'consultando' | 'atualizado' | 'falha'
  modelos: string[]
  mensagem?: string
}
const TEMPO_LIMITE_CARGA_MS = 10_000

function estadoLocalInicial(): EstadoProvedores {
  return {
    storage: 'repo-home',
    ativo: null,
    catalogo: [],
    provedores: [],
  }
}

/**
 * U-1: o painel informa a moldura sobre rascunho/save e permite que ela peça a
 * limpeza do segredo revelado ao SAIR da categoria (R04). Nada de valores,
 * chaves ou respostas de API atravessa este contrato.
 */
export interface EstadoPainelProvedores {
  dirty: boolean
  saving: boolean
  canLeave: boolean
}

export interface ProvidersViewProps {
  hospedado?: boolean
  aoMudarEstado?: (estado: EstadoPainelProvedores) => void
  /**
   * Quando este número muda, a tela oculta as chaves reveladas. A moldura
   * incrementa ao trocar de categoria/fechar; rascunhos digitados ficam.
   */
  limparReveal?: number
  /**
   * U-1 R07: a moldura desenha a barra de ações no pé do diálogo. O botão é o
   * MESMO (mesmo submit, mesmo dono do estado) — só não fica preso no fim de
   * uma rolagem longa.
   */
  acoesNaMoldura?: boolean
}

export function ProvidersView({ aoMudarEstado, limparReveal = 0, acoesNaMoldura = false }: ProvidersViewProps = {}) {
  const [estado, setEstado] = useState<EstadoProvedores>(estadoLocalInicial)
  const [carregando, setCarregando] = useState(true)
  const [estadoCarregado, setEstadoCarregado] = useState(false)
  const [tentativaCarga, setTentativaCarga] = useState(0)
  const [erroCarregar, setErroCarregar] = useState('')
  const selecaoInteragida = useRef(false)
  const [selecionado, setSelecionado] = useState('openai')
  const [busca, setBusca] = useState('')
  // Rascunhos: o que o dono está editando agora (chave só entra aqui se digitada/revelada).
  const [rascunhos, setRascunhos] = useState<Record<string, Partial<ProvedorConfig>>>({})
  // U-1 R04 (correção): dois mapas, duas naturezas.
  //   · chaveEditada = o que o DONO digitou → entra no rascunho e vai no PUT;
  //   · chaveRevelada = o que o servidor devolveu no olhinho → é só exibição.
  // Antes o reveal caía no mapa das digitadas: ver a chave "sujava" o formulário
  // e reenviava o segredo num salvamento posterior sem o dono pedir.
  const [chaveEditada, setChaveEditada] = useState<Record<string, string>>({})
  const [chaveRevelada, setChaveRevelada] = useState<Record<string, string>>({})
  const [revelada, setRevelada] = useState<Record<string, boolean>>({})
  // R04: resposta do olhinho que chega DEPOIS de o dono trocar de categoria não
  // pode aparecer na categoria errada. Guarda a época da última limpeza.
  const epocaReveal = useRef(0)
  // U-1 R04: sair da categoria oculta o que foi revelado. O rascunho digitado
  // NÃO é descartado por isso (ele não é segredo revelado).
  const primeiraLimpeza = useRef(limparReveal)
  useEffect(() => {
    if (primeiraLimpeza.current === limparReveal) return
    primeiraLimpeza.current = limparReveal
    epocaReveal.current += 1
    setRevelada({})
    setChaveRevelada({})
  }, [limparReveal])
  const [consultasModelos, setConsultasModelos] = useState<Record<string, ConsultaModelos>>({})
  const [resultado, setResultado] = useState<ResultadoTeste | null>(null)
  const [ocupado, setOcupado] = useState('')
  const [salvando, setSalvando] = useState(false)
  // R04: ver a chave NÃO torna o formulário sujo (não é rascunho do dono).
  const temRascunho = Object.keys(rascunhos).length > 0 || Object.values(chaveEditada).some((valor) => valor !== '')
  useEffect(() => {
    aoMudarEstado?.({ dirty: temRascunho, saving: salvando, canLeave: true })
  }, [aoMudarEstado, temRascunho, salvando])
  const [salvo, setSalvo] = useState(false)
  const [erro, setErro] = useState('')
  const [descoberta, setDescoberta] = useState<{ chave: string; dados?: CapacidadeContexto; falhou?: boolean }>()

  useEffect(() => {
    let ativo = true
    const controlador = new AbortController()
    setCarregando(true)
    setErroCarregar('')
    const temporizador = window.setTimeout(() => {
      controlador.abort()
      if (ativo) {
        setCarregando(false)
        setErroCarregar('A configuração local não respondeu em 10 segundos. As opções locais continuam disponíveis; tente carregar novamente.')
      }
    }, TEMPO_LIMITE_CARGA_MS)

    carregarEstado(controlador.signal)
      .then((valor) => {
        if (!ativo) return
        setEstado(valor)
        setEstadoCarregado(true)
        if (!selecaoInteragida.current) setSelecionado(valor.ativo ?? valor.provedores[0]?.id ?? 'openai')
      })
      .catch((motivo) => {
        if (!ativo || controlador.signal.aborted) return
        setErroCarregar(motivo instanceof Error ? motivo.message : String(motivo))
      })
      .finally(() => {
        window.clearTimeout(temporizador)
        if (ativo) setCarregando(false)
      })
    return () => {
      ativo = false
      window.clearTimeout(temporizador)
      controlador.abort()
    }
  }, [tentativaCarga])

  const grupos: Grupo[] = useMemo(() => {
    const nativos = DESCRITORES.filter((d) => !d.generico)
    const generico = DESCRITORES.filter((d) => d.generico)
    const configurados = new Set((estado?.provedores ?? []).map((p) => p.id))
    const filtrar = (lista: { id: string; nome: string }[]) =>
      lista
        .filter((d) => d.nome.toLowerCase().includes(busca.trim().toLowerCase()))
        .map((d) => ({ id: d.id, nome: d.nome, tag: configurados.has(d.id) ? 'configurado' : undefined }))
    return [
      { titulo: 'Prontos para usar', itens: filtrar(nativos) },
      { titulo: 'Qualquer outro serviço', itens: filtrar(generico) },
    ]
  }, [busca, estado])

  const descritor = descritorPorId(selecionado)
  const daTela: ProvedorNaTela | undefined = estado?.provedores.find((p) => p.id === selecionado)
  const manualSalvo = daTela?.multimodal
  const rascunho: ProvedorConfig = {
    nome: daTela?.nome,
    baseUrl: daTela?.baseUrl ?? descritor?.baseUrlPadrao ?? '',
    modelo: daTela?.modelo ?? '',
    modelosHabilitados: daTela?.modelosHabilitados ?? [],
    habilitado: daTela?.habilitado ?? true,
    contexto: daTela?.contexto ?? descritor?.padroes.contexto,
    contextoModelo: daTela?.contextoModelo,
    modoContexto: modoContextoEfetivo(daTela ?? {}),
    maxSaida: daTela?.maxSaida ?? descritor?.padroes.maxSaida,
    temperatura: daTela?.temperatura ?? descritor?.padroes.temperatura,
    multimodalManual: manualSalvo && { imagem: manualSalvo.imagem, audio: manualSalvo.audio, video: manualSalvo.video },
    ...rascunhos[selecionado],
  }
  const chaveDigitada = chaveEditada[selecionado]
  const automatico = rascunho.modoContexto === 'auto'
  const chaveCapacidade = JSON.stringify([selecionado, rascunho.baseUrl, rascunho.modelo, rascunho.modoContexto])
  const podeDescobrir = estadoCarregado && !!daTela && daTela.habilitado !== false &&
    daTela.modelo === rascunho.modelo && daTela.baseUrl === rascunho.baseUrl && chaveDigitada === undefined
  const capacidade = descoberta?.chave === chaveCapacidade ? descoberta.dados : undefined
  const fonteCapacidade = capacidade?.fontes.map(f => ({ api: 'API', gateway: 'gateway', catalogo: 'catálogo', manual: 'manual' }[f.origem])).join(', ')
  const saidaAutomatica = saidaEfetiva(undefined, capacidade, 'auto')
  const saidaManual = saidaEfetiva(rascunho.maxSaida, rascunho.contexto ? { limites: { total: rascunho.contexto } } : undefined, 'manual')

  const multimodalDescoberta = capacidade?.multimodal
  const multimodalManual = rascunho.multimodalManual

  useEffect(() => {
    let atual = true
    if (!podeDescobrir) return
    setDescoberta({ chave: chaveCapacidade })
    consultarCapacidade(selecionado, rascunho.modelo).then(dados => {
      if (atual) setDescoberta({ chave: chaveCapacidade, dados })
    }).catch(() => { if (atual) setDescoberta({ chave: chaveCapacidade, falhou: true }) })
    return () => { atual = false }
  }, [podeDescobrir, chaveCapacidade, selecionado, rascunho.modelo, estado])
  const chaveVisivel = revelada[selecionado] === true
  const consultaModelos = consultasModelos[selecionado]
  const modelosDescobertos = consultaModelos?.estado === 'atualizado' ? consultaModelos.modelos : []
  const modelosConfigurados = [...new Set(rascunho.modelosHabilitados ?? [])]
  const modelosHabilitadosAusentes = consultaModelos?.estado === 'atualizado'
    ? modelosConfigurados.filter((modelId) => !modelosDescobertos.includes(modelId))
    : []

  function editar(mudanca: Partial<ProvedorConfig>) {
    selecaoInteragida.current = true
    const trocaModeloManual = !automatico && mudanca.modelo !== undefined && mudanca.modelo !== rascunho.modelo
    const mudouRota = (mudanca.modelo !== undefined && mudanca.modelo !== rascunho.modelo) ||
      (mudanca.baseUrl !== undefined && mudanca.baseUrl !== rascunho.baseUrl)
    setRascunhos((atual) => ({ ...atual, [selecionado]: { ...atual[selecionado], ...mudanca,
      ...(mudouRota ? { multimodalManual: {} } : {}),
      ...(trocaModeloManual ? { contexto: undefined, contextoModelo: undefined } : {}),
    } }))
    setSalvo(false)
  }

  function aoTrocarDeProvedor(id: string) {
    selecaoInteragida.current = true
    setSelecionado(id)
    setResultado(null)
    setErro('')
  }

  async function aoClicarOlho() {
    if (!estadoCarregado) return
    if (chaveVisivel) {
      setRevelada((atual) => ({ ...atual, [selecionado]: false }))
      return
    }
    const provedor = selecionado
    const epoca = epocaReveal.current
    try {
      const chave = await revelarChave(provedor)
      // Resposta velha (troca de categoria no meio do caminho): descarta. A
      // moldura já mandou limpar, e reaparecer aqui seria reabrir o segredo.
      if (epoca !== epocaReveal.current) return
      setChaveRevelada((atual) => ({ ...atual, [provedor]: chave }))
      setRevelada((atual) => ({ ...atual, [provedor]: true }))
    } catch (motivo) {
      if (epoca !== epocaReveal.current) return
      setErro(motivo instanceof Error ? motivo.message : String(motivo))
    }
  }

  function alternarModeloHabilitado(modelId: string, habilitar: boolean) {
    const atuais = Array.isArray(rascunho.modelosHabilitados) ? rascunho.modelosHabilitados : []
    const proximos = habilitar ? [...new Set([...atuais, modelId])] : atuais.filter((id) => id !== modelId)
    editar({ modelosHabilitados: proximos })
  }

  const alvoDaChamada = () => ({
    id: selecionado,
    baseUrl: rascunho.baseUrl,
    modelo: rascunho.modelo,
    ...(chaveDigitada ? { apiKey: chaveDigitada } : {}),
  })

  async function aoTestar() {
    if (!estadoCarregado) return
    setOcupado('testar')
    setResultado(null)
    setErro('')
    try {
      setResultado(await testar(alvoDaChamada()))
    } catch (motivo) {
      setResultado({ ok: false, categoria: 'resposta', mensagem: motivo instanceof Error ? motivo.message : String(motivo), ms: 0 })
    } finally {
      setOcupado('')
    }
  }

  async function aoBuscarModelos() {
    if (!estadoCarregado) return
    const providerId = selecionado
    const alvo = alvoDaChamada()
    setOcupado('modelos')
    setConsultasModelos((atual) => ({
      ...atual,
      [providerId]: { estado: 'consultando', modelos: [] },
    }))
    setErro('')
    try {
      const resposta = await buscarModelos(alvo)
      setConsultasModelos((atual) => ({
        ...atual,
        [providerId]: resposta.ok
          ? { estado: 'atualizado', modelos: resposta.modelos, mensagem: resposta.mensagem }
          : { estado: 'falha', modelos: [], mensagem: resposta.mensagem ?? 'Não foi possível listar os modelos.' },
      }))
    } catch (motivo) {
      setConsultasModelos((atual) => ({
        ...atual,
        [providerId]: {
          estado: 'falha',
          modelos: [],
          mensagem: motivo instanceof Error ? motivo.message : String(motivo),
        },
      }))
    } finally {
      setOcupado('')
    }
  }

  // Constrói o que vai ser gravado: o que já existe no disco + o que está na tela
  // (rascunhos) + as chaves digitadas ('' apaga; texto salva — D84).
  function montarProvedores(): Record<string, ProvedorConfig> {
    const base =
      estado?.provedores.reduce<Record<string, ProvedorConfig>>((mapa, p) => {
        mapa[p.id] = {
          // `nome` inclusive: sem ele, o próximo salvamento apagaria o nome do
          // serviço genérico e o servidor recusaria ("dê um nome ao serviço").
          nome: p.nome,
          baseUrl: p.baseUrl,
          modelo: p.modelo,
          modelosHabilitados: p.modelosHabilitados,
          habilitado: p.habilitado,
          contexto: p.contexto,
          contextoModelo: p.contextoModelo,
          modoContexto: p.modoContexto,
          maxSaida: p.maxSaida,
          temperatura: p.temperatura,
          multimodalManual: p.multimodal && { imagem: p.multimodal.imagem, audio: p.multimodal.audio, video: p.multimodal.video },
        }
        return mapa
      }, {}) ?? {}
    const merged: Record<string, ProvedorConfig> = { ...base }
    for (const [id, r] of Object.entries(rascunhos)) merged[id] = { ...(merged[id] ?? {}), ...r }
    // R04: só a chave DIGITADA entra no PUT. `chaveRevelada` é exibição e nunca
    // é enviada; `undefined` mantém a guardada ('' apaga de propósito — D84).
    for (const [id, digitada] of Object.entries(chaveEditada)) {
      if (digitada === undefined) continue
      merged[id] = { ...(merged[id] ?? {}), apiKey: digitada }
    }
    return merged
  }

  async function aoSalvar() {
    if (!estadoCarregado) return
    setSalvando(true)
    setErro('')
    try {
      const proximo = await salvar({ ativo: estado?.ativo ?? null, provedores: montarProvedores() })
      setEstado((atual) => (atual ? { ...atual, ...proximo } : proximo))
      setSalvo(true)
      // Depois de salvar, a chave digitada vira "guardada": limpa o rascunho dela.
      setChaveEditada({})
      setChaveRevelada({})
      setRevelada({})
      setRascunhos({})
    } catch (motivo) {
      setErro(motivo instanceof Error ? motivo.message : String(motivo))
    } finally {
      setSalvando(false)
    }
  }

  async function aoDefinirAtivo() {
    if (!estadoCarregado) return
    setEstado((atual) => (atual ? { ...atual, ativo: selecionado } : atual))
    setRascunhos((atual) => ({ ...atual }))
    setSalvo(false)
    // Persiste na hora: o "provedor ativo" é uma escolha pequena e imediata.
    // Vai o MESMO pacote do Salvar (senão o servidor recusa o genérico sem nome
    // e a escolha se perderia no F5).
    try {
      const proximo = await salvar({ ativo: selecionado, provedores: montarProvedores() })
      setEstado((atual) => (atual ? { ...atual, ...proximo } : proximo))
      setSalvo(false)
    } catch (motivo) {
      setErro(motivo instanceof Error ? motivo.message : String(motivo))
    }
  }

  return (
    <section className="providers-view" aria-label="Provedores">
      <header className="providers-head">
        <h1>Provedores</h1>
        <p>
          Configure as fontes de modelos de IA. A chave fica guardada só no seu computador — fora do projeto, nunca vai para o Git.
        </p>
      </header>

      {carregando && (
        <div className="providers-banner is-warn" role="status">
          <LoaderCircle size={14} className="spin" /> Mostrando opções locais enquanto leio as configurações salvas…
        </div>
      )}
      {erroCarregar && (
        <div className="providers-banner is-error" role="alert">
          <CircleAlert size={15} /> {erroCarregar}
        </div>
      )}
      {erroCarregar && (
        <button type="button" className="providers-btn is-secondary" onClick={() => setTentativaCarga((n) => n + 1)}>
          Tentar carregar novamente
        </button>
      )}

      <div className="providers-cols">
        <nav className="providers-rail" aria-label="Lista de provedores">
          <label className="providers-search">
            <Search size={13} />
            <input aria-label="Buscar provedor" placeholder="Buscar provedor…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          {grupos.map((grupo) => (
            <div className="providers-group" key={grupo.titulo}>
              <span className="providers-group-title">{grupo.titulo}</span>
              {grupo.itens.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`providers-item${item.id === selecionado ? ' is-selected' : ''}`}
                  aria-pressed={item.id === selecionado}
                  data-provider-id={item.id}
                  onClick={() => aoTrocarDeProvedor(item.id)}
                >
                  <span className={`providers-dot${item.tag ? ' is-on' : ''}`} />
                  <span className="providers-item-name">{item.nome}</span>
                  {item.tag ? <span className="providers-item-tag">{item.tag}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <form className="providers-form" onSubmit={(evento) => { evento.preventDefault(); void aoSalvar() }}>
          {/* U-1 R07: o corpo é o que ROLA e o pé (Salvar/Testar) fica no
              rodapé do cartão. Fora do modal hospedado o wrapper é `contents`,
              então nem o layout nem a semântica da tela mudam. */}
          <div className="providers-form-corpo">
          <div className="providers-form-head">
            <div>
              {/* No genérico (1 slot), o título mostra o serviço escolhido: "Compatível com OpenAI · Groq". */}
              {/* O título mostra o que está na TELA (rascunho incluso): dizer o
                  nome antigo enquanto o campo já tem outro confundiria o dono. */}
              <h2>{descritor?.generico && (rascunho.nome ?? daTela?.nome) ? `${descritor.nome} · ${rascunho.nome ?? daTela?.nome}` : descritor?.nome}</h2>
              <span className="providers-sub">{descritor?.dica}</span>
            </div>
            <span className="providers-grow" />
            {estado?.ativo === selecionado ? (
              <span className="providers-chip is-active">
                <CheckCircle2 size={12} /> provedor ativo do chat
              </span>
            ) : null}
          </div>

          <label className="providers-field">
            <span className="providers-label">Disponibilidade do provedor</span>
            <span className="providers-hint">
              <input type="checkbox" aria-label="Provedor habilitado" checked={rascunho.habilitado !== false} onChange={(e) => editar({ habilitado: e.target.checked })} />
              Habilitado para novas chamadas (desabilitar não apaga configuração nem histórico)
            </span>
          </label>

          {descritor?.generico ? (
            <label className="providers-field">
              <span className="providers-label">Nome do serviço</span>
              <input
                className="providers-input"
                value={rascunho.nome ?? ''}
                placeholder="ex.: Groq, LM Studio, xAI…"
                onChange={(e) => editar({ nome: e.target.value })}
              />
            </label>
          ) : null}

          <div className="providers-field">
            <span className="providers-label">
              Chave de API
              {descritor?.urlChave ? (
                <a className="providers-link" href={descritor.urlChave} target="_blank" rel="noreferrer">
                  pegar a chave aqui ↗
                </a>
              ) : null}
            </span>
            <div className="providers-input-row">
              <input
                className="providers-input is-mono"
                type={chaveVisivel || chaveDigitada ? 'text' : 'password'}
                aria-label={`Chave de API ${descritor?.nome}`}
                placeholder={daTela?.chaveMascarada ?? 'cole a chave aqui'}
                /* Três estados, sem misturar: o que o dono DIGITOU (rascunho) >
                   o que o olhinho REVELOU (exibição) > a máscara do servidor. */
                value={chaveDigitada ?? (chaveVisivel ? (chaveRevelada[selecionado] ?? daTela?.chaveMascarada ?? '') : '')}
                onChange={(e) => {
                  selecaoInteragida.current = true
                  setChaveEditada((atual) => ({ ...atual, [selecionado]: e.target.value }))
                  setRevelada((atual) => ({ ...atual, [selecionado]: true }))
                  setSalvo(false)
                }}
              />
              <button
                type="button"
                className="providers-eye"
                aria-label={chaveVisivel ? 'Ocultar a chave' : 'Mostrar a chave'}
                title={chaveVisivel ? 'Ocultar a chave' : 'Mostrar a chave'}
                onClick={() => void aoClicarOlho()}
                disabled={!estadoCarregado}
              >
                {chaveVisivel ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            {chaveVisivel && !chaveDigitada ? (
              <span className="providers-hint" data-chave-revelada="sim">
                <CheckCircle2 size={12} /> mostrando a chave guardada — só nesta tela; o valor não será reenviado
              </span>
            ) : chaveVisivel && chaveDigitada ? (
              <span className="providers-hint">
                <CheckCircle2 size={12} /> esta é a chave que você digitou; ela será gravada ao salvar
              </span>
            ) : daTela?.origemChave === 'salva' ? (
              <span className="providers-hint is-ok">
                <CheckCircle2 size={12} /> guardada em ~/.agente_window/providers.json (fora do projeto) — nunca entra no Git
              </span>
            ) : daTela?.origemChave === 'ambiente' ? (
              <span className="providers-hint">
                chave vinda do ambiente do sistema ({daTela.variavelAmbiente}) — não está salva em disco
              </span>
            ) : descritor?.chaveOpcional ? (
              <span className="providers-hint">este provedor não exige chave (roda na sua máquina)</span>
            ) : (
              <span className="providers-hint">
                sem chave guardada — cole a sua{daTela?.variavelAmbiente ? ` ou defina ${daTela.variavelAmbiente} no sistema` : ''}
              </span>
            )}
          </div>

          <div className="providers-field">
            <span className="providers-label">Endereço do serviço (URL base)</span>
            <input
              className="providers-input is-mono"
              aria-label={`Endereço do serviço ${descritor?.nome}`}
              value={rascunho.baseUrl}
              placeholder={descritor?.generico ? 'https://api.groq.com/openai/v1' : ''}
              onChange={(e) => editar({ baseUrl: e.target.value })}
            />
          </div>

          <div className="providers-field">
            <span className="providers-label">Modelo</span>
            <div className="providers-input-row">
              <input
                className="providers-input is-mono"
                aria-label={`Modelo ${descritor?.nome}`}
                value={rascunho.modelo}
                placeholder="escolha da lista ou digite à mão"
                onChange={(e) => editar({ modelo: e.target.value })}
              />
              <button type="button" className="providers-btn is-secondary" onClick={() => void aoBuscarModelos()} disabled={!estadoCarregado || ocupado === 'modelos'}>
                {ocupado === 'modelos' ? <LoaderCircle size={13} className="spin" /> : <Search size={13} />} Buscar modelos
              </button>
            </div>
            {modelosDescobertos.length > 0 ? (
              <select
                className="providers-input"
                aria-label={`Modelos disponíveis em ${descritor?.nome}`}
                value={modelosDescobertos.includes(rascunho.modelo) ? rascunho.modelo : ''}
                onChange={(e) => editar({ modelo: e.target.value })}
              >
                <option value="">escolha um modelo…</option>
                {modelosDescobertos.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : null}
            {modelosDescobertos.length > 0 ? (
              <div className="providers-model-candidates" aria-label="Habilitar modelos disponíveis">
                {modelosDescobertos.map((modelId) => (
                  <label key={modelId} className="providers-hint">
                    <input
                      type="checkbox"
                      aria-label={`Habilitar modelo ${modelId}`}
                      checked={modelosConfigurados.includes(modelId)}
                      onChange={(e) => alternarModeloHabilitado(modelId, e.target.checked)}
                    />
                    Habilitar {modelId}
                  </label>
                ))}
              </div>
            ) : null}
            {modelosHabilitadosAusentes.length > 0 ? (
              <div className="providers-model-candidates" role="group" aria-label="Modelos habilitados não encontrados">
                <span className="providers-hint">Habilitado nas configurações, mas não retornado pela busca atual. A disponibilidade não foi confirmada; a configuração foi preservada.</span>
                {modelosHabilitadosAusentes.map((modelId) => (
                  <label key={modelId} className="providers-hint">
                    <input
                      type="checkbox"
                      aria-label={`Desabilitar modelo configurado ${modelId}`}
                      checked
                      onChange={(e) => alternarModeloHabilitado(modelId, !e.target.checked)}
                    />
                    Configurado: {modelId}
                  </label>
                ))}
              </div>
            ) : null}
            {consultaModelos?.estado === 'atualizado' && consultaModelos.mensagem && modelosDescobertos.length > 0 ? (
              <div className="providers-banner is-warn" role="status">
                <TriangleAlert size={14} /> {consultaModelos.mensagem}
              </div>
            ) : null}
            {consultaModelos?.estado === 'consultando' ? (
              <div className="providers-banner" role="status">
                {descritor?.protocolo === 'ollama' ? 'Consultando os modelos locais e o catálogo Cloud do Ollama…' : 'Consultando novamente o catálogo atual do provedor…'}
              </div>
            ) : null}
            {consultaModelos?.estado === 'atualizado' && modelosDescobertos.length === 0 ? (
              <div className="providers-banner is-warn" role="status">
                <TriangleAlert size={14} /> {consultaModelos.mensagem ?? 'A consulta foi concluída, mas não retornou nenhum modelo.'}
              </div>
            ) : null}
            {consultaModelos?.estado === 'falha' ? (
              <div className="providers-banner is-warn" role="status">
                <TriangleAlert size={14} /> {consultaModelos.mensagem ?? 'Não foi possível listar os modelos.'}
              </div>
            ) : null}
            {consultaModelos?.estado === 'falha' && modelosConfigurados.length > 0 ? (
              <div className="providers-model-candidates" role="group" aria-label="Modelos habilitados sem disponibilidade confirmada">
                <span className="providers-hint">A busca falhou; disponibilidade não confirmada. Os modelos habilitados continuam configurados.</span>
                {modelosConfigurados.map((modelId) => (
                  <label key={modelId} className="providers-hint">
                    <input
                      type="checkbox"
                      aria-label={`Desabilitar modelo configurado ${modelId}`}
                      checked
                      onChange={(e) => alternarModeloHabilitado(modelId, !e.target.checked)}
                    />
                    Configurado: {modelId}
                  </label>
                ))}
              </div>
            ) : null}
            {consultaModelos?.estado === 'atualizado' && rascunho.modelo.trim() && !modelosDescobertos.includes(rascunho.modelo.trim()) ? (
              <div className="providers-banner is-warn" role="status">
                O modelo padrão “{rascunho.modelo.trim()}” não foi retornado nesta busca. A seleção salva foi mantida, mas a disponibilidade não foi confirmada.
              </div>
            ) : null}
            {rascunho.modelo.trim() && !(rascunho.modelosHabilitados ?? []).includes(rascunho.modelo.trim()) &&
              !(consultaModelos?.estado === 'atualizado' && !modelosDescobertos.includes(rascunho.modelo.trim())) ? (
              <button type="button" className="providers-btn is-secondary" onClick={() => alternarModeloHabilitado(rascunho.modelo.trim(), true)}>
                Habilitar modelo padrão atual
              </button>
            ) : null}
            <span className="providers-hint">Descobertos são candidatos; cada par precisa ser habilitado explicitamente. O ID é case-sensitive.</span>

          </div>

          <details className="providers-adv" open>
            <summary><Settings2 size={13} /> Capacidades multimodais</summary>
            <div className="providers-adv-grid">
              {([['imagem', 'Imagem'], ['audio', 'Áudio'], ['video', 'Vídeo']] as const).map(([tipo, rotulo]) => {
                const manual = multimodalManual?.[tipo]
                const descoberto = multimodalDescoberta?.[tipo]
                const declarado = multimodalDescoberta?.origem === 'descoberta' && descoberto !== undefined
                return <label className="providers-field" key={tipo}>
                  <span className="providers-label">{rotulo}</span>
                  <select className="providers-input" aria-label={`Capacidade de ${rotulo.toLowerCase()}`}
                    value={declarado || manual === undefined ? 'auto' : String(manual)}
                    disabled={declarado}
                    onChange={e => editar({ multimodalManual: { ...multimodalManual, [tipo]: e.target.value === 'auto' ? undefined : e.target.value === 'true' } })}>
                    <option value="auto">Automático</option>
                    <option value="true">Habilitado</option>
                    <option value="false">Desabilitado</option>
                  </select>
                  <small>{declarado ? `Informado pelo provedor: ${descoberto ? 'sim' : 'não'}`
                    : manual !== undefined ? 'Configurado manualmente'
                      : descoberto !== undefined ? `Catálogo: ${descoberto ? 'sim' : 'não'}` : 'Capacidade desconhecida'}</small>
                </label>
              })}
            </div>
          </details>

          <VerificacaoMultimodal providerId={selecionado} modelId={rascunho.modelo.trim()} modelos={modelosConfigurados}
            habilitado={estadoCarregado && !temRascunho && Boolean(daTela && daTela.habilitado !== false && Array.isArray(daTela.modelosHabilitados) && daTela.modelosHabilitados.length > 0)} />

          <details className="providers-adv" open>
            <summary>
              <Settings2 size={13} /> Ajustes avançados <span className="providers-sub">(já vêm preenchidos; mexer só se quiser)</span>
            </summary>
            <div className="providers-adv-grid">
              <label className="providers-field">
                <span className="providers-label">Contexto (tokens)</span>
                <select className="providers-input" aria-label="Modo da janela de contexto" value={rascunho.modoContexto}
                  onChange={(e) => editar({ modoContexto: e.target.value as 'auto' | 'manual',
                    ...(e.target.value === 'manual' ? { contextoModelo: rascunho.modelo.trim() } : {}) })}>
                  <option value="auto">Descobrir automaticamente</option><option value="manual">Limite manual deste modelo</option>
                </select>
                <input
                  className="providers-input is-mono"
                    aria-label="Janela de contexto em tokens"
                    type={automatico ? 'text' : 'number'}
                  min={1}
                    readOnly={automatico}
                    placeholder={automatico ? 'Não identificada' : ''}
                    value={automatico ? capacidade?.limites.total ?? capacidade?.limites.entrada ?? '' : rascunho.contexto ?? ''}
                  max={4294967295}
                  onChange={(e) => editar({ contexto: Number(e.target.value), contextoModelo: rascunho.modelo.trim(), modoContexto: 'manual' })}
                />
                  <small>{automatico ? !podeDescobrir ? 'Salve a configuração para descobrir os limites deste modelo.' :
                    capacidade?.limites.total || capacidade?.limites.entrada ? `Capacidade identificada (${capacidade.limites.total ? 'janela total' : 'limite de entrada'}). Origem: ${fonteCapacidade}.` :
                    capacidade || descoberta?.falhou ? 'Não conseguimos identificar a janela. Você pode escolher o modo manual e informar 128000 como orçamento inicial sugerido, sem confirmação do serviço. A conversa continua com proteção operacional enquanto a janela for desconhecida.' :
                    'Consultando os limites do modelo…' : rascunho.contextoModelo !== rascunho.modelo.trim() ? 'Informe e confirme a janela para este modelo antes de salvar.' : 'Limite declarado para este modelo; restrições menores conhecidas do serviço prevalecem.'}</small>
              </label>
              <label className="providers-field">
                  <span className="providers-label">{automatico ? 'Limite automático de resposta (tokens)' : 'Máximo de saída (tokens)'}</span>
                <input
                  className="providers-input is-mono"
                    aria-label="Limite de saída em tokens"
                  type="number"
                  min={1}
                    max={4294967295}
                    readOnly={automatico}
                    value={automatico ? saidaAutomatica : rascunho.maxSaida ?? ''}
                  onChange={(e) => editar({ maxSaida: Number(e.target.value) })}
                />
                  <small>{automatico ? `Padrão operacional limitado à capacidade conhecida; não é o máximo garantido do modelo. Máximo informado pelo serviço/catálogo: ${capacidade?.limites.saida ?? 'não identificado'}.` :
                    saidaManual !== rascunho.maxSaida && rascunho.maxSaida ? `Essa reserva ocuparia toda a janela. A chamada usará no máximo ${saidaManual} tokens de saída, preservando espaço para a entrada. Sua preferência não será apagada.` :
                    'Teto por resposta; a chamada respeita os limites menores conhecidos do modelo.'}</small>
              </label>
            </div>
            <label className="providers-field">
              <span className="providers-label">
                <Gauge size={12} /> Temperatura (criatividade): {String(rascunho.temperatura ?? 0.2).replace('.', ',')}
              </span>
              <input
                type="range"
                min={0}
                max={2}
                step={0.1}
                value={rascunho.temperatura ?? 0.2}
                onChange={(e) => editar({ temperatura: Number(e.target.value) })}
              />
            </label>
          </details>

          {resultado ? (
            <div className={`providers-banner ${resultado.ok ? 'is-ok' : resultado.categoria === 'tempo' ? 'is-warn' : 'is-error'}`} role="status">
              {resultado.ok ? <CheckCircle2 size={14} /> : resultado.categoria === 'tempo' ? <TriangleAlert size={14} /> : <CircleAlert size={14} />}
              <div>{resultado.mensagem}</div>
            </div>
          ) : null}

          {erro ? (
            <div className="providers-banner is-error" role="alert">
              <CircleAlert size={14} /> {erro}
            </div>
          ) : null}

          </div>
          <div className="providers-foot" data-na-moldura={acoesNaMoldura ? 'sim' : 'nao'}>
            <label className="providers-radio">
              <input type="radio" name="provedor-ativo" checked={estado?.ativo === selecionado} disabled={!estadoCarregado} onChange={() => void aoDefinirAtivo()} />
              usar este provedor no chat
            </label>
            <span className="providers-grow" />
            <span className="providers-saved" aria-live="polite">
              {salvo ? (
                <>
                  <Sparkles size={12} /> Configuração salva
                </>
              ) : (
                ''
              )}
            </span>
            <button type="button" className="providers-btn is-secondary" onClick={() => void aoTestar()} disabled={!estadoCarregado || ocupado === 'testar'}>
              {ocupado === 'testar' ? <LoaderCircle size={13} className="spin" /> : <Wifi size={13} />} Testar conexão
            </button>
            <button type="submit" className="providers-btn is-primary" disabled={!estadoCarregado || salvando}>
              <Save size={13} /> {salvando ? 'Salvando…' : 'Salvar provedores'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
