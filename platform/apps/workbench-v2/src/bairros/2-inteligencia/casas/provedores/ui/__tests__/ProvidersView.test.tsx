// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EstadoProvedores } from '../../contract'

const mocks = vi.hoisted(() => ({
  carregarEstado: vi.fn(),
  buscarModelos: vi.fn(),
  revelarChave: vi.fn(),
  salvar: vi.fn(),
  testar: vi.fn(),
  consultarCapacidade: vi.fn(),
}))

vi.mock('../client/api', () => mocks)
import { ProvidersView } from '../ProvidersView'

const estadoFixture: EstadoProvedores = {
  storage: 'fixture',
  ativo: 'openai',
  provedores: [{
    id: 'openai',
    nome: 'OpenAI',
    baseUrl: 'https://mock.invalid/v1',
    modelo: 'fixture-model',
    modelosHabilitados: ['fixture-model'],
    habilitado: true,
    contexto: 8192,
    maxSaida: 2048,
    temperatura: 0.2,
    chaveMascarada: '••••••••test',
    origemChave: 'salva',
    variavelAmbiente: 'OPENAI_API_KEY',
  }],
  catalogo: [{
    providerId: 'openai',
    modelId: 'fixture-model',
    label: 'OpenAI — fixture-model',
    protocol: 'openai-chat',
  }],
}

describe('ProvidersView · provedor sem requisito de canary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.carregarEstado.mockResolvedValue(structuredClone(estadoFixture))
    mocks.consultarCapacidade.mockResolvedValue({ limites: {}, fontes: [], identidade: { solicitada: 'fixture-model', destinos: [], estado: 'desconhecida' } })
  })

  afterEach(() => vi.useRealTimers())

  it('mostra descoberta por modalidade e preserva opções manuais das demais ao salvar', async () => {
    mocks.carregarEstado.mockResolvedValue({ ...estadoFixture, provedores: [{
      ...estadoFixture.provedores[0], multimodal: { audio: true, origem: 'manual' },
    }] })
    mocks.consultarCapacidade.mockResolvedValue({ limites: {}, fontes: [], multimodal: { imagem: false, origem: 'descoberta' } })
    mocks.salvar.mockResolvedValue(estadoFixture)
    render(<ProvidersView />)
    await screen.findByText('Informado pelo provedor: não')
    expect(screen.getByLabelText('Capacidade de imagem')).toBeDisabled()
    expect(screen.getByLabelText('Capacidade de áudio')).toHaveValue('true')
    fireEvent.change(screen.getByLabelText('Capacidade de vídeo'), { target: { value: 'false' } })
    fireEvent.click(screen.getByRole('button', { name: /^salvar/i }))
    await waitFor(() => expect(mocks.salvar).toHaveBeenCalledWith(expect.objectContaining({
      provedores: expect.objectContaining({ openai: expect.objectContaining({ multimodalManual: { audio: true, video: false } }) }),
    })))
  })

  it('mostra descoberta somente leitura, ignora números manuais no automático e explica ausência', async () => {
    mocks.carregarEstado.mockResolvedValue({ ...estadoFixture, provedores: [{ ...estadoFixture.provedores[0], modoContexto: 'auto', contexto: 1500, maxSaida: 204800 }] })
    render(<ProvidersView />)
    const janela = await screen.findByLabelText('Janela de contexto em tokens') as HTMLInputElement
    await screen.findByText(/Não conseguimos identificar a janela/)
    expect(janela.readOnly).toBe(true)
    expect(janela.value).toBe('')
    expect((screen.getByLabelText('Limite de saída em tokens') as HTMLInputElement).value).toBe('4096')
    expect((screen.getByLabelText('Limite de saída em tokens') as HTMLInputElement).readOnly).toBe(true)
  })

  it('exibe o limite descoberto com origem e libera os valores somente no manual', async () => {
    mocks.consultarCapacidade.mockResolvedValue({ limites: { total: 128000, saida: 8192 }, fontes: [{ origem: 'gateway' }] })
    mocks.carregarEstado.mockResolvedValue({ ...estadoFixture, provedores: [{ ...estadoFixture.provedores[0], modoContexto: 'auto', contexto: 128000, maxSaida: 204800 }] })
    render(<ProvidersView />)
    await screen.findByText(/Capacidade identificada.*Origem: gateway/)
    expect((screen.getByLabelText('Janela de contexto em tokens') as HTMLInputElement).value).toBe('128000')
    fireEvent.change(screen.getByLabelText('Modo da janela de contexto'), { target: { value: 'manual' } })
    expect((screen.getByLabelText('Janela de contexto em tokens') as HTMLInputElement).readOnly).toBe(false)
    expect((screen.getByLabelText('Limite de saída em tokens') as HTMLInputElement).readOnly).toBe(false)
    expect(screen.getByText(/A chamada usará no máximo 4096/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Modelo OpenAI'), { target: { value: 'outro-modelo' } })
    expect((screen.getByLabelText('Janela de contexto em tokens') as HTMLInputElement).value).toBe('')
    expect(screen.getByText(/Informe e confirme a janela para este modelo/)).toBeTruthy()
    expect(screen.queryByText(/A chamada usará no máximo 4096/)).toBeNull()
  })

  it('mantém a configuração e seleção de provedor sem apresentar fluxo de prova', async () => {
    render(<ProvidersView />)
    await waitFor(() => expect(mocks.carregarEstado).toHaveBeenCalled())
    expect(await screen.findByLabelText('Modelo OpenAI')).toBeTruthy()
    expect((screen.getByLabelText('Endereço do serviço OpenAI') as HTMLInputElement).value).toBe('https://mock.invalid/v1')
    expect((screen.getByLabelText('Modelo OpenAI') as HTMLInputElement).value).toBe('fixture-model')
    expect(screen.getByLabelText('usar este provedor no chat')).toBeTruthy()
    expect(screen.queryByText(/canary|verificado por round-trip|tool calling/i)).toBeNull()
  })

  it('abre com opções locais enquanto a leitura está pendente e não inicia chamadas externas', () => {
    mocks.carregarEstado.mockReturnValue(new Promise(() => {}))
    render(<ProvidersView />)
    expect(screen.getByRole('status').textContent).toContain('opções locais')
    expect((screen.getByLabelText('Endereço do serviço OpenAI') as HTMLInputElement).value).toBe('https://api.openai.com/v1')
    expect(screen.getByRole('button', { name: /Salvar provedores/ })).toHaveProperty('disabled', true)
    expect(mocks.buscarModelos).not.toHaveBeenCalled()
    expect(mocks.testar).not.toHaveBeenCalled()
    expect(mocks.revelarChave).not.toHaveBeenCalled()
  })

  it('atualiza modelos descobertos do Ollama após adição/remoção e preserva configuração e seleção', async () => {
    const ollamaEstado: EstadoProvedores = {
      storage: 'fixture',
      ativo: 'ollama',
      provedores: [{
        id: 'ollama',
        nome: 'Ollama (local)',
        baseUrl: 'http://localhost:11434',
        modelo: 'llama3.2:latest',
        modelosHabilitados: ['llama3.2:latest', 'qwen2.5-coder:latest'],
        habilitado: true,
        contexto: 32768,
        maxSaida: 4096,
        temperatura: 0.2,
        chaveMascarada: null,
        origemChave: null,
        variavelAmbiente: null,
      }],
      catalogo: [],
    }
    mocks.carregarEstado.mockResolvedValue(ollamaEstado)
    mocks.buscarModelos
      .mockResolvedValueOnce({ ok: true, modelos: ['llama3.2:latest', 'qwen2.5-coder:latest'] })
      .mockResolvedValueOnce({ ok: true, modelos: ['llama3.2:latest', 'gemma4:31b-cloud'] })
      .mockResolvedValueOnce({ ok: true, modelos: [], mensagem: 'Ollama respondeu sem modelos locais.' })

    render(<ProvidersView />)
    const modeloPadrao = await screen.findByLabelText('Modelo Ollama (local)') as HTMLInputElement
    const buscar = screen.getByRole('button', { name: /Buscar modelos/ })
    const lista = () => screen.queryByLabelText('Modelos disponíveis em Ollama (local)')
    const opcao = (nome: string) => lista() ? within(lista()!).queryByRole('option', { name: nome }) : null

    fireEvent.click(buscar)
    await waitFor(() => expect(opcao('qwen2.5-coder:latest')).toBeTruthy())

    fireEvent.click(buscar)
    await waitFor(() => expect(opcao('gemma4:31b-cloud')).toBeTruthy())
    expect(opcao('qwen2.5-coder:latest')).toBeNull()
    expect(modeloPadrao.value).toBe('llama3.2:latest')
    expect((screen.getByRole('checkbox', { name: 'Desabilitar modelo configurado qwen2.5-coder:latest' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText(/Habilitado nas configurações, mas não retornado pela busca atual/)).toBeTruthy()

    fireEvent.click(buscar)
    expect(await screen.findByText('Ollama respondeu sem modelos locais.')).toBeTruthy()
    expect(opcao('llama3.2:latest')).toBeNull()
    expect(opcao('gemma4:31b-cloud')).toBeNull()
    expect(modeloPadrao.value).toBe('llama3.2:latest')
    expect((screen.getByRole('checkbox', { name: 'Desabilitar modelo configurado qwen2.5-coder:latest' }) as HTMLInputElement).checked).toBe(true)
    expect(mocks.buscarModelos.mock.calls.map(([alvo]) => alvo.id)).toEqual(['ollama', 'ollama', 'ollama'])
    expect(mocks.salvar).not.toHaveBeenCalled()
  })

  it('associa uma resposta ao provedor consultado mesmo que a seleção mude durante a requisição', async () => {
    const base = structuredClone(estadoFixture)
    const ollamaEstado: EstadoProvedores = {
      ...base,
      ativo: 'ollama',
      provedores: [...base.provedores, {
        id: 'ollama',
        nome: 'Ollama (local)',
        baseUrl: 'http://localhost:11434',
        modelo: 'llama3.2:latest',
        modelosHabilitados: [],
        habilitado: true,
        contexto: 32768,
        maxSaida: 4096,
        temperatura: 0.2,
        chaveMascarada: null,
        origemChave: null,
        variavelAmbiente: null,
      }],
    }
    let resolver: ((valor: { ok: boolean; modelos: string[] }) => void) | undefined
    mocks.carregarEstado.mockResolvedValue(ollamaEstado)
    mocks.buscarModelos.mockImplementationOnce(() => new Promise((resolve) => { resolver = resolve }))

    render(<ProvidersView />)
    await screen.findByLabelText('Modelo Ollama (local)')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Buscar modelos' })).toHaveProperty('disabled', false))
    fireEvent.click(screen.getByRole('button', { name: 'Buscar modelos' }))
    fireEvent.click(screen.getByRole('button', { name: 'OpenAI configurado' }))
    await act(async () => resolver?.({ ok: true, modelos: ['modelo-exclusivo-ollama'] }))

    expect(screen.queryByRole('option', { name: 'modelo-exclusivo-ollama' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ollama (local) configurado' }))
    expect(await screen.findByRole('option', { name: 'modelo-exclusivo-ollama' })).toBeTruthy()
  })

  it('não mantém catálogo antigo visível quando a atualização falha e preserva os modelos habilitados', async () => {
    const ollamaEstado: EstadoProvedores = {
      storage: 'fixture',
      ativo: 'ollama',
      provedores: [{
        id: 'ollama',
        nome: 'Ollama (local)',
        baseUrl: 'http://localhost:11434',
        modelo: 'llama3.2:latest',
        modelosHabilitados: ['llama3.2:latest'],
        habilitado: true,
        contexto: 32768,
        maxSaida: 4096,
        temperatura: 0.2,
        chaveMascarada: null,
        origemChave: null,
        variavelAmbiente: null,
      }],
      catalogo: [],
    }
    mocks.carregarEstado.mockResolvedValue(ollamaEstado)
    mocks.buscarModelos
      .mockResolvedValueOnce({ ok: true, modelos: ['llama3.2:latest'] })
      .mockResolvedValueOnce({ ok: false, modelos: [], mensagem: 'Ollama indisponível nesta tentativa.' })

    render(<ProvidersView />)
    await screen.findByLabelText('Modelo Ollama (local)')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Buscar modelos' })).toHaveProperty('disabled', false))
    fireEvent.click(screen.getByRole('button', { name: 'Buscar modelos' }))
    const lista = () => screen.queryByLabelText('Modelos disponíveis em Ollama (local)')
    await waitFor(() => expect(lista() && within(lista()!).queryByRole('option', { name: 'llama3.2:latest' })).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'Buscar modelos' }))
    expect(await screen.findByText('Ollama indisponível nesta tentativa.')).toBeTruthy()
    expect(lista()).toBeNull()
    expect((screen.getByRole('checkbox', { name: 'Desabilitar modelo configurado llama3.2:latest' }) as HTMLInputElement).checked).toBe(true)
    expect(screen.getByText(/A busca falhou; disponibilidade não confirmada/)).toBeTruthy()
  })

  it('não habilita verificação nem derruba a tela se a lista salva estiver ausente', async () => {
    const provedor = { ...estadoFixture.provedores[0] } as Partial<EstadoProvedores['provedores'][number]>
    delete provedor.modelosHabilitados
    mocks.carregarEstado.mockResolvedValue({ ...estadoFixture, provedores: [provedor] })
    render(<ProvidersView />)
    expect(await screen.findByLabelText('Modelo OpenAI')).toBeTruthy()
    expect(screen.getByText('Salve e habilite este modelo para consultar a rota.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Verificar' }).every(botao => (botao as HTMLButtonElement).disabled)).toBe(true)
  })

  it('mostra falha da leitura sem esconder formulário nem deixar loader infinito', async () => {
    mocks.carregarEstado.mockRejectedValue(new Error('Falha local de leitura'))
    render(<ProvidersView />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Falha local de leitura')
    expect(screen.getByLabelText('Endereço do serviço OpenAI')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Tentar carregar novamente' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Salvar provedores/ })).toHaveProperty('disabled', true)
    expect(screen.queryByText(/Mostrando opções locais enquanto leio/)).toBeNull()
  })

  it('encerra leitura pendente pelo timeout e permite tentar novamente', async () => {
    vi.useFakeTimers()
    mocks.carregarEstado
      .mockReturnValueOnce(new Promise(() => {}))
      .mockResolvedValueOnce(structuredClone(estadoFixture))
    render(<ProvidersView />)
    await act(async () => { vi.advanceTimersByTime(10_000) })
    expect(screen.getByRole('alert').textContent).toContain('10 segundos')
    expect((mocks.carregarEstado.mock.calls[0][0] as AbortSignal).aborted).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Tentar carregar novamente' }))
    await act(async () => { await Promise.resolve() })
    expect(mocks.carregarEstado).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Endereço do serviço OpenAI')).toBeTruthy()
  })
})
