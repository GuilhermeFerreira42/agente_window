// C-3a — correção do guard de identidade da REFERÊNCIA (SPEC-ENTRADA §6):
// o item criado pelo picker/@ não tem artifactId; antes do reparo ele falhava
// com "identificador de transferência ausente". Agora a referência carrega
// uploadId estável desde a seleção e a tentativa é idempotente ponta a ponta.
import { describe, expect, it, vi } from 'vitest'
import { transferirAnexos, type TransporteAnexos, type ReciboTransporte } from './enviarAnexos'
import type { Attachment } from '../types'

const base = (uploadId?: string): Attachment => ({
  id: 'workspace:/proj/src/a.ts',
  name: 'a.ts',
  kind: 'workspace',
  estado: 'selecionado',
  referencia: '/proj/src/a.ts',
  ...(uploadId ? { uploadId } : {}),
})

const reciboDe = (uploadId: string, sourcePath: string): ReciboTransporte => ({
  uploadId, artifactId: uploadId, name: 'a.ts', bytes: 12, sha256: 'e'.repeat(64),
  state: 'pronto', mode: 'reference', scope: 'workspace', errorCode: null,
})

function transporteEspiado() {
  const chamadas: Array<{ sourcePath: string; referenceId?: string }> = []
  const transporte: TransporteAnexos = {
    admitir: vi.fn(async () => { throw new Error('não é cópia') }),
    enviar: vi.fn(async () => { throw new Error('não é cópia') }),
    referencia: vi.fn(async (entrada) => {
      chamadas.push({ sourcePath: entrada.sourcePath, referenceId: entrada.referenceId })
      return reciboDe(entrada.referenceId ?? 'ref-sem-id', entrada.sourcePath)
    }),
  }
  return { transporte, chamadas }
}

describe('transferirAnexos — referência de workspace', () => {
  it('item novo SEM uploadId recebe identidade e vira referência sem erro de identificador', async () => {
    const { transporte, chamadas } = transporteEspiado()
    const resultado = await transferirAnexos({
      sessionId: 's', chatId: 'c', anexos: [base()], workspaceRoot: '/proj', transporte,
    })
    expect(resultado.falhas).toEqual([])
    expect(resultado.todosProntos).toBe(true)
    expect(resultado.anexos[0]?.estado).toBe('referencia')
    expect(resultado.anexos[0]?.uploadId).toMatch(/^[0-9a-f-]{36}$/i)
    expect(chamadas[0]?.referenceId).toBe(resultado.anexos[0]?.uploadId)
  })

  it('item com uploadId ESTÁVEL (picker/@) reenvia pela MESMA tentativa', async () => {
    const { transporte, chamadas } = transporteEspiado()
    const resultado = await transferirAnexos({
      sessionId: 's', chatId: 'c', anexos: [base('id-estavel-1')], workspaceRoot: '/proj', transporte,
    })
    expect(resultado.falhas).toEqual([])
    expect(chamadas[0]?.referenceId).toBe('id-estavel-1')
  })

  it('falha preserva o mesmo uploadId — a retentativa conversa pela MESMA tentativa', async () => {
    const { transporte, chamadas } = transporteEspiado()
    vi.mocked(transporte.referencia).mockRejectedValueOnce(new Error('sem rede'))
    const primeira = await transferirAnexos({
      sessionId: 's', chatId: 'c', anexos: [base('id-retry-1')], workspaceRoot: '/proj', transporte,
    })
    expect(primeira.falhas).toHaveLength(1)
    expect(primeira.anexos[0]?.uploadId).toBe('id-retry-1')
    const segunda = await transferirAnexos({
      sessionId: 's', chatId: 'c', anexos: primeira.anexos, workspaceRoot: '/proj', transporte,
    })
    expect(segunda.falhas).toEqual([])
    expect(chamadas).toEqual([{ sourcePath: '/proj/src/a.ts', referenceId: 'id-retry-1' }])
    expect(segunda.anexos[0]?.estado).toBe('referencia')
  })

  it('sem pasta (workspaceRoot nulo), a referência falha com motivo honesto — sem chamada ao servidor', async () => {
    const { transporte, chamadas } = transporteEspiado()
    const resultado = await transferirAnexos({
      sessionId: 's', chatId: 'c', anexos: [base('id-sem-raiz')], workspaceRoot: null, transporte,
    })
    expect(resultado.falhas.map((item) => item.motivo)).toEqual(['caminho do workspace indisponível'])
    expect(resultado.anexos[0]?.uploadId).toBe('id-sem-raiz')
    expect(chamadas).toEqual([])
  })
})
