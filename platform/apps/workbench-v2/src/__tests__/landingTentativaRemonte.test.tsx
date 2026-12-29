// ============================================================================
// T12 — teste dedicado ao lock de tentativa da landing SOB REMOUNT
// (SPEC §T12, "Lacunas: (a)"). Até aqui a cobertura era indireta
// (c2PrimeiroEnvio T04, sem remount). Cenário real: o App desmonta a landing
// para abrir Provedores com uma criação em voo; o lock/identidade vive no
// DONO (useLandingTentativa + rascunho controlado) e PRECISA sobreviver.
//
// Também cobre o recorte via `preCondicoes` (T12): recusa visível recusa
// ANTES de qualquer efeito da tentativa (sem lock/pending) e descarte da
// identidade confirmada — o retry não ressuscita a criação anterior.
// ============================================================================

import { describe, expect, it, vi, beforeEach } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionLanding } from '../components/SessionLanding'
import { useLandingTentativa, type EntradaSubmitLanding } from '../hooks/useLandingSubmission'
import { rascunhoInicial, type RascunhoLanding } from '../domain/landingDraft'
import { construirSessaoChat, chatIdDaSessao } from '../domain/primeiroEnvio'

const { carregarEstado } = vi.hoisted(() => ({ carregarEstado: vi.fn() }))
vi.mock('../bairros/2-inteligencia/casas/provedores', () => ({ carregarEstado: () => carregarEstado() }))

beforeEach(() => {
  carregarEstado.mockReset()
  carregarEstado.mockResolvedValue({
    provedores: [],
    catalogo: [{ providerId: 'p1', modelId: 'm1', label: 'GPT Sintético', protocol: 'openai' }],
    ativo: 'p1',
    storage: 'fixture',
  })
})

/** Dupla controlada exatamente como no App: rascunho e tentativa vivem no pai; a
 *  landing pode desmontar (Provedores) e remontar sem perder lock/identidade. */
function Monte({
  onSubmit,
  preCondicoesEnvio,
}: {
  onSubmit: (entrada: EntradaSubmitLanding) => unknown
  preCondicoesEnvio?: (contexto: 'chat' | 'workspace') => boolean
}) {
  const [contexto] = useState<'chat' | 'workspace'>('chat')
  const [rascunho, setRascunho] = useState<RascunhoLanding>(() => rascunhoInicial())
  const tentativa = useLandingTentativa()
  const [provedores, setProvedores] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setProvedores((atual) => !atual)}>
        {provedores ? 'Voltar para a conversa' : 'Abrir Provedores'}
      </button>
      {provedores ? (
        <p>Provedores abertos</p>
      ) : (
        <SessionLanding
          workspace="Nenhuma pasta aberta"
          contexto={contexto}
          onChangeContexto={() => undefined}
          onSubmit={onSubmit as never}
          rascunhoControlado={rascunho}
          onChangeRascunho={setRascunho}
          tentativaControlada={tentativa}
          capturarContexto={() => () => true}
          {...(preCondicoesEnvio ? { preCondicoesEnvio } : {})}
        />
      )}
    </>
  )
}

const identidadeDe = (entrada: EntradaSubmitLanding, id: string) => ({
  geracao: entrada.snapshot.geracao,
  tentativaId: 't-identidade',
  sessao: construirSessaoChat(id, entrada.snapshot.texto),
  chatId: chatIdDaSessao(id),
  contexto: 'chat' as const,
  workspacePathSolicitado: null,
})

describe('T12 — lock da tentativa da landing sob remount', () => {
  it('remount com criação em voo não reabre a tentativa: um clique = uma chamada; identidade confirmada sobrevive', async () => {
    const user = userEvent.setup()
    let resolver: ((valor: boolean) => void) | undefined
    const onSubmit = vi.fn()
      .mockImplementationOnce(async (entrada: EntradaSubmitLanding) => {
        entrada.aoConfirmar(identidadeDe(entrada, 'id-remount'))
        // Falha controlada DEPOIS da confirmação — a identidade fica registrada.
        return new Promise<boolean>((resolve) => { resolver = resolve })
      })
      .mockResolvedValue(true)
    render(<Monte onSubmit={onSubmit} />)

    const campo = screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
    await user.type(campo, 'rascunho sob remount')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))

    // A landing desmonta (ex.: Provedores) com a criação em voo…
    await user.click(screen.getByRole('button', { name: 'Abrir Provedores' }))
    expect(screen.queryByRole('textbox', { name: 'Mensagem para a nova sessão' })).toBeNull()
    // …e remonta: o texto e o lock continuam os mesmos do dono.
    await user.click(screen.getByRole('button', { name: 'Voltar para a conversa' }))
    const campoDeNovo = screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
    expect(campoDeNovo).toHaveValue('rascunho sob remount')
    const enviar = screen.getByRole('button', { name: 'Enviar mensagem' })
    expect(enviar, 'a tentativa em voo mantém o envio bloqueado após o remount').toBeDisabled()
    await user.click(enviar)
    expect(onSubmit, 'clique durante a tentativa não cria segunda chamada').toHaveBeenCalledTimes(1)

    // A criação termina em falha: o rascunho fica preservado para retry…
    resolver?.(false)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeEnabled())
    expect(campoDeNovo).toHaveValue('rascunho sob remount')

    // …e o retry carrega a identidade confirmada ANTES do remount (mesma geração).
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    const primeira = onSubmit.mock.calls[0][0] as EntradaSubmitLanding
    const segunda = onSubmit.mock.calls[1][0] as EntradaSubmitLanding
    expect(segunda.confirmada?.sessao.id).toBe('id-remount')
    expect(segunda.snapshot.geracao).toBe(primeira.snapshot.geracao)
  })

  it('pré-condição recusa ANTES de qualquer efeito: sem chamada, sem lock, sem identidade — o retry nasce limpo', async () => {
    const user = userEvent.setup()
    const porta = vi.fn(() => true)
    const onSubmit = vi.fn()
      .mockImplementationOnce(async (entrada: EntradaSubmitLanding) => {
        entrada.aoConfirmar(identidadeDe(entrada, 'id-pre')) // registra a identidade…
        return false // …mas a publicação falha
      })
      .mockResolvedValue(true)
    render(<Monte onSubmit={onSubmit} preCondicoesEnvio={porta} />)

    const campo = screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
    await user.type(campo, 'primeira tentativa')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(porta).toHaveBeenCalledWith('chat')

    // Agora a pré-condição recusa (ex.: pasta ainda sendo escolhida): nada acontece.
    porta.mockReturnValue(false)
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    expect(onSubmit, 'recusa visível não começa tentativa alguma').toHaveBeenCalledTimes(1)

    // …e a identidade confirmada foi DESCARTADA: o próximo envio real não a recebe.
    porta.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2))
    const segunda = onSubmit.mock.calls[1][0] as EntradaSubmitLanding
    expect(segunda.confirmada, 'retry após recusa visível não ressuscita a criação anterior').toBeNull()
  })
})
