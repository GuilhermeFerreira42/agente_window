// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mesmaIdentidadeRecibo } from './identidadeRecibos'

describe('identidade de intenção e terminal de recibo', () => {
  const identidade = { escopo: 'projeto', alvo: { providerId: 'p', modelId: 'm' } }
  it('exige igualdade de escopo, provedor e modelo', () => {
    expect(mesmaIdentidadeRecibo(identidade, identidade)).toBe(true)
    expect(mesmaIdentidadeRecibo(identidade, { ...identidade, escopo: 'outro' })).toBe(false)
    expect(mesmaIdentidadeRecibo(identidade, { ...identidade, alvo: { providerId: 'q', modelId: 'm' } })).toBe(false)
    expect(mesmaIdentidadeRecibo(identidade, { ...identidade, alvo: { providerId: 'p', modelId: 'outro' } })).toBe(false)
    expect(mesmaIdentidadeRecibo(identidade, { ...identidade, alvo: undefined })).toBe(false)
  })
  it('tolera ausência bilateral antiga, mas não identifica valores malformados como ausência', () => {
    const legado = { escopo: undefined, alvo: undefined } as unknown as typeof identidade
    expect(mesmaIdentidadeRecibo(legado, legado)).toBe(true)
    const ruim = { ...identidade, alvo: { providerId: ' ', modelId: 'm' } }
    expect(mesmaIdentidadeRecibo(ruim, ruim)).toBe(false)
    const escopoRuim = { ...identidade, escopo: '' }
    expect(mesmaIdentidadeRecibo(escopoRuim, escopoRuim)).toBe(false)
    const nullAlvo = { ...identidade, alvo: null } as unknown as typeof identidade
    expect(mesmaIdentidadeRecibo(nullAlvo, nullAlvo)).toBe(false)
  })
})
