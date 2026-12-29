// R1 (recorte modelo/modo) — as regras puras de leitura e a persistência do hook.
import { describe, expect, it, beforeEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import {
  MODEL_BY_CHAT_KEY,
  MODE_BY_CHAT_KEY,
  lerModeloDoArmazenamento,
  lerModoDoArmazenamento,
  gravarNoArmazenamento,
  usePreferenciasPorChat,
} from './usePreferenciasPorChat'

describe('lerModeloDoArmazenamento', () => {
  it('devolve mapa sane do armazenamento; lixo vira {}', () => {
    expect(lerModeloDoArmazenamento(() => JSON.stringify({ 's:c': 'mistral-large' }))).toEqual({ 's:c': 'mistral-large' })
    expect(lerModeloDoArmazenamento(() => 'não é json')).toEqual({})
    expect(lerModeloDoArmazenamento(() => '[1,2]')).toEqual({})
    expect(lerModeloDoArmazenamento(() => '"texto"')).toEqual({})
    expect(lerModeloDoArmazenamento(() => null)).toEqual({})
  })
})

describe('lerModoDoArmazenamento', () => {
  it('só valores do enum sobrevivem; chave gigante descartada; lixo vira {}', () => {
    const lido = lerModoDoArmazenamento(() => JSON.stringify({ 's:c': 'agent', 'x:y': 'modo-inexistente', ['k'.repeat(401)]: 'plan' }))
    expect(lido).toEqual({ 's:c': 'agent' })
    expect(lerModoDoArmazenamento(() => '{quebrado')).toEqual({})
    expect(lerModoDoArmazenamento(() => 'null')).toEqual({})
  })
})

describe('gravarNoArmazenamento', () => {
  it('escreve JSON; falha de gravação é silenciosa (best-effort)', () => {
    const escrito: Array<[string, string]> = []
    gravarNoArmazenamento((chave, valor) => escrito.push([chave, valor]), 'k', { a: 1 })
    expect(escrito).toEqual([['k', '{"a":1}']])
    expect(() => gravarNoArmazenamento(() => { throw new Error('quota') }, 'k', { a: 1 })).not.toThrow()
  })
})

describe('usePreferenciasPorChat', () => {
  beforeEach(() => localStorage.clear())

  it('nasce lendo o armazenamento (F5 mantém modelo e modo)', () => {
    localStorage.setItem(MODEL_BY_CHAT_KEY, JSON.stringify({ 's:c': 'gpt-5' }))
    localStorage.setItem(MODE_BY_CHAT_KEY, JSON.stringify({ 's:c': 'plan' }))
    const { result } = renderHook(() => usePreferenciasPorChat())
    expect(result.current.modelByChat).toEqual({ 's:c': 'gpt-5' })
    expect(result.current.modeByChat).toEqual({ 's:c': 'plan' })
  })

  it('mudar o modo grava no armazenamento na mesma linha do modelo', () => {
    const { result } = renderHook(() => usePreferenciasPorChat())
    act(() => { result.current.setModeByChat({ 's:c': 'ask' }) })
    act(() => { result.current.setModelByChat({ 's:c': 'auto' }) })
    expect(JSON.parse(localStorage.getItem(MODE_BY_CHAT_KEY)!)).toEqual({ 's:c': 'ask' })
    expect(JSON.parse(localStorage.getItem(MODEL_BY_CHAT_KEY)!)).toEqual({ 's:c': 'auto' })
  })

  it('espelhos vivos acompanham o estado sem recriar o objeto de refs', () => {
    const { result } = renderHook(() => usePreferenciasPorChat())
    const modeloAntes = result.current.escolhaModeloAtual
    const modoAntes = result.current.escolhaModoAtual
    act(() => { result.current.setModelByChat({ 's:c': 'auto' }) })
    act(() => { result.current.setModeByChat({ 's:c': 'agent' }) })
    expect(result.current.escolhaModeloAtual).toBe(modeloAntes)
    expect(result.current.escolhaModoAtual).toBe(modoAntes)
    expect(result.current.escolhaModeloAtual.current).toEqual({ 's:c': 'auto' })
    expect(result.current.modeByChatRef.current).toEqual({ 's:c': 'agent' })
  })

  it('exclui a chave do chat remove do mapa (a limpeza da exclusão usa os setters)', () => {
    localStorage.setItem(MODEL_BY_CHAT_KEY, JSON.stringify({ 's:a': 'auto', 's:b': 'auto' }))
    const { result } = renderHook(() => usePreferenciasPorChat())
    act(() => {
      const prefixo = 's:'
      result.current.setModelByChat((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith(prefixo))))
    })
    expect(result.current.modelByChat).toEqual({})
  })
})
