import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VerificacaoMultimodal } from '../ui/VerificacaoMultimodal'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('capacidades de anexos em Provedores', () => {
  it('consulta apenas o cache e exige confirmação antes de chamar verificação', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      return Response.json({ estado: body.verificar ? 'comprovado' : 'desconhecido', verificacao: `token-${body.formato}`, audioVideo: 'desconhecido' })
    })
    vi.stubGlobal('fetch', fetch)
    render(<VerificacaoMultimodal providerId="p" modelId="m" habilitado />)
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(4))
    const audio = screen.getByText('Áudio WAV: Desconhecido').parentElement!
    fireEvent.click(within(audio).getByRole('button', { name: 'Verificar' }))
    expect(fetch).toHaveBeenCalledTimes(4)
    const confirmacao = screen.getByRole('group', { name: 'Confirmar verificação de Áudio WAV' })
    expect(within(confirmacao).getByText(/Seus anexos não serão enviados/)).toBeTruthy()
    fireEvent.click(within(confirmacao).getByRole('button', { name: 'Enviar teste' }))
    await waitFor(() => expect(screen.getByText('Áudio WAV: Comprovado')).toBeTruthy())
    expect(within(audio).getByText(/limites da rota ainda não foram comprovados/)).toBeTruthy()
    expect(fetch).toHaveBeenCalledTimes(5)
    expect(JSON.parse(String(fetch.mock.calls[4][1].body))).toMatchObject({ formato: 'wav', verificar: 'token-wav' })
  })
  it('não apresenta limites incompletos ou inválidos como prova de envio', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ estado: 'comprovado', verificacao: 'token', limites: { itemBytes: 4, totalBytes: 0, quantidade: 1, corpoBytes: 8 } })))
    render(<VerificacaoMultimodal providerId="p" modelId="m" habilitado />)
    await waitFor(() => expect(screen.getAllByText(/limites da rota ainda não foram comprovados/)).toHaveLength(3))
    expect(screen.getByText(/tetos de envio de imagem são locais/)).toBeTruthy()
  })
  it('trocar o modelo descarta resposta atrasada sem sondar provedor', async () => {
    let resolver!: (r: Response) => void
    const fetch = vi.fn((_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      if (corpo.modelSelection.modelId === 'antigo') return new Promise<Response>(resolve => { resolver = resolve })
      expect(corpo.verificar).toBeUndefined()
      return Promise.resolve(Response.json({ estado: 'desconhecido', verificacao: 'novo' }))
    })
    vi.stubGlobal('fetch', fetch)
    const view = render(<VerificacaoMultimodal providerId="p" modelId="antigo" habilitado />)
    view.rerender(<VerificacaoMultimodal providerId="p" modelId="novo" habilitado />)
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(8))
    resolver(Response.json({ estado: 'comprovado', verificacao: 'antigo' }))
    await waitFor(() => expect(screen.getByText('PDF: Desconhecido')).toBeTruthy())
    expect(screen.queryByText('PDF: Comprovado')).toBeNull()
  })
})
