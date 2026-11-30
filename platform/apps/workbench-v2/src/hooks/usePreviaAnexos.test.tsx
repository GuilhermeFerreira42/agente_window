import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { Attachment } from '../types'
import { usePreviaAnexos } from './usePreviaAnexos'

const item: Attachment = { id: 'local:segredo.pdf', name: 'segredo.pdf', kind: 'local', bytes: 100 }
const selecao = (modelId: string): SelecaoModelo => ({ tipo: 'explicita', providerId: 'p', modelId })
afterEach(() => vi.unstubAllGlobals())

describe('prévia informativa dos anexos', () => {
  it('sem texto não consulta; com texto envia apenas metadados sem nome, conteúdo ou texto', async () => {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json({ itens: [{ id: 'item-0', representacao: 'indisponivel', motivo: 'rota-nao-comprovada' }] }))
    vi.stubGlobal('fetch', fetch)
    const hook = renderHook(({ texto }) => usePreviaAnexos([item], selecao('m'), texto), { initialProps: { texto: false } })
    expect(fetch).not.toHaveBeenCalled()
    hook.rerender({ texto: true })
    await waitFor(() => expect(hook.result.current['item-0']).toContain('não confirmado'))
    const corpo = String(fetch.mock.calls[0][1]?.body)
    expect(corpo).not.toContain('segredo')
    expect(JSON.parse(corpo).itens).toEqual([{ id: 'item-0', formato: 'pdf', bytes: 100 }])
  })
  it.each([['texto-pdf', 'texto extraído', 'sem OCR'], ['transcricao', 'transcrição', 'erros']] as const)('explica a prévia %s sem afirmar envio', async (representacao, rotulo, perda) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ itens: [{ id: 'item-0', representacao, motivo: 'rota-comprovada' }] })))
    const hook = renderHook(() => usePreviaAnexos([item], selecao('m'), true))
    await waitFor(() => expect(hook.result.current['item-0']).toContain(rotulo))
    expect(hook.result.current['item-0']).toContain(perda)
    expect(hook.result.current['item-0']).toContain('confirmação')
  })
  it('descarta resposta antiga ao trocar modelo, mesmo se o servidor ignorar abort', async () => {
    const resolvers: Array<(r: Response) => void> = []
    const fetch = vi.fn(() => new Promise<Response>(resolve => resolvers.push(resolve)))
    vi.stubGlobal('fetch', fetch)
    const hook = renderHook(({ modelo }) => usePreviaAnexos([item], selecao(modelo), true), { initialProps: { modelo: 'primeiro' } })
    await waitFor(() => expect(resolvers).toHaveLength(1))
    hook.rerender({ modelo: 'segundo' })
    expect(hook.result.current).toEqual({})
    await waitFor(() => expect(resolvers).toHaveLength(2))
    await act(async () => { resolvers[1](Response.json({ itens: [{ id: 'item-0', representacao: 'quadro', motivo: 'rota-comprovada' }] })) })
    await waitFor(() => expect(hook.result.current['item-0']).toContain('quadro'))
    await act(async () => { resolvers[0](Response.json({ itens: [{ id: 'item-0', representacao: 'original', motivo: 'rota-comprovada' }] })) })
    expect(hook.result.current['item-0']).toContain('quadro')
  })
  it('referências sem tamanho e itens sem tarefa não geram processamento', () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    renderHook(() => usePreviaAnexos([{ id: 'ref', name: 'ref.pdf', kind: 'workspace' }], selecao('m'), true))
    expect(fetch).not.toHaveBeenCalled()
  })
})
