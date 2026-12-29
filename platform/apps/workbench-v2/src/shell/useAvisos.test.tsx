// R12 — avisos transitórios e tema: regras puras e o ciclo do toast.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { TOAST_DURATION_MS, copiarParaAreaDeTransferencia, useAvisos } from './useAvisos'
import { THEME_STORAGE_KEY, useTema } from './useTema'

describe('useAvisos', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('notifica e some sozinho na duração da casa (2,6 s)', () => {
    const { result } = renderHook(() => useAvisos())
    expect(result.current.toast).toBeUndefined()
    act(() => { result.current.notify('Sessão excluída') })
    expect(result.current.toast).toBe('Sessão excluída')
    act(() => { vi.advanceTimersByTime(TOAST_DURATION_MS) })
    expect(result.current.toast).toBeUndefined()
  })

  it('notificar de novo reinicia o relógio; dispensar fecha na hora', () => {
    const { result } = renderHook(() => useAvisos())
    act(() => { result.current.notify('primeiro') })
    act(() => { vi.advanceTimersByTime(2000) })
    act(() => { result.current.notify('segundo') })
    act(() => { vi.advanceTimersByTime(2000) })
    expect(result.current.toast).toBe('segundo')
    act(() => { vi.advanceTimersByTime(600) })
    expect(result.current.toast).toBeUndefined()
    act(() => { result.current.notify('terceiro') })
    act(() => { result.current.dismissToast() })
    expect(result.current.toast).toBeUndefined()
  })

  it('a cópia tolera clipboard ausente e silencia falha', async () => {
    await expect(copiarParaAreaDeTransferencia('x')).resolves.toBeUndefined()
    const writeText = vi.fn(async () => { throw new Error('denied') })
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    await expect(copiarParaAreaDeTransferencia('x')).resolves.toBeUndefined()
    expect(writeText).toHaveBeenCalledWith('x')
    vi.unstubAllGlobals()
  })
})

describe('useTema', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('theme-light')
  })

  it('nasce escuro por padrão; claro quando o armazenamento pede', () => {
    const primeiro = renderHook(() => useTema())
    expect(primeiro.result.current.theme).toBe('dark')
    expect(document.documentElement.classList.contains('theme-light')).toBe(false)

    window.localStorage.setItem(THEME_STORAGE_KEY, 'light')
    const segundo = renderHook(() => useTema())
    expect(segundo.result.current.theme).toBe('light')
    expect(document.documentElement.classList.contains('theme-light')).toBe(true)
  })

  it('alternar grava no armazenamento e espelha no <html>', () => {
    const { result } = renderHook(() => useTema())
    expect(result.current.theme).toBe('dark')
    act(() => { result.current.handleToggleTheme() })
    expect(result.current.theme).toBe('light')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(document.documentElement.classList.contains('theme-light')).toBe(true)
    act(() => { result.current.handleToggleTheme() })
    expect(result.current.theme).toBe('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })
})
