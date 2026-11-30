// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { AutoridadeMultimodal, type EscopoAutorizacaoMultimodal } from '../server/autorizacaoMultimodal'

function escopo(): EscopoAutorizacaoMultimodal { return {
  sessionId: 'sessao', chatId: 'chat-a', finalidade: 'responder', textoHash: 'a'.repeat(64), revisaoConfiguracao: 'cfg-1', revisaoPolitica: 'politica-1', etapas: [
    { artifactId: 'item-a', versao: 'hash-a', operacao: 'enviar', representacao: 'quadro', formato: 'png', destino: 'destino-a', perdas: ['sem-audio', 'amostra'] },
    { artifactId: 'item-b', versao: 'hash-b', operacao: 'enviar', representacao: 'transcricao', formato: 'texto', destino: 'destino-a', perdas: ['erros-transcricao'] },
  ],
} }
describe('autorização multimodal independente da capacidade', () => {
  it('a mesma confirmação pode cobrir subconjunto declarado sem ampliar acesso', () => {
    const autor = new AutoridadeMultimodal(() => 1000), e = escopo(), recibo = autor.conceder(e)
    const parcial = { ...e, etapas: [e.etapas[0]] }
    const t = autor.abrir(recibo, parcial, true)
    expect(() => autor.iniciarTransmissao(t, e)).toThrow()
    autor.iniciarTransmissao(t, parcial)
    expect(autor.finalizar(t, 'sucesso')).toBe('concluida')
    expect(() => autor.abrir(recibo, parcial, false)).toThrow()
    expect(autor.abrir(recibo, { ...e, etapas: [e.etapas[1]] }, true)).toBeTruthy()
  })
  it('recusa mudanças de conversa, finalidade, versão, destino, representação, política e perda', () => {
    const autor = new AutoridadeMultimodal(() => 1000), e = escopo(), recibo = autor.conceder(e), etapa = e.etapas[0]
    const mudancas: EscopoAutorizacaoMultimodal[] = [
      { ...e, chatId: 'outro' }, { ...e, sessionId: 'outra' }, { ...e, finalidade: 'outra' }, { ...e, textoHash: 'b'.repeat(64) },
      { ...e, revisaoConfiguracao: 'cfg-2' }, { ...e, revisaoPolitica: '2' },
      ...([{ versao: 'novo' }, { artifactId: 'novo' }, { operacao: 'ler' }, { representacao: 'original' }, { formato: 'jpeg' }, { destino: 'outro' }, { perdas: ['nova'] }]
        .map(m => ({ ...e, etapas: [{ ...etapa, ...m }] }))),
    ]
    for (const novo of mudancas) expect(() => autor.abrir(recibo, novo, true)).toThrow()
    expect(autor.abrir(recibo, e, true)).toBeTruthy()
  })
  it('congela o nome exibido para texto derivado na autorização', () => {
    const autor = new AutoridadeMultimodal(() => 1000), inicial = escopo()
    inicial.etapas[1].nomeFonte = 'a.pdf'
    const recibo = autor.conceder(inicial)
    inicial.etapas[1].nomeFonte = 'outro.pdf'
    expect(() => autor.abrir(recibo, inicial, true)).toThrow()
    inicial.etapas[1].nomeFonte = 'a.pdf'
    const t = autor.abrir(recibo, inicial, true)
    inicial.etapas[1].nomeFonte = 'outro.pdf'
    expect(() => autor.iniciarTransmissao(t, inicial)).toThrow()
    expect(autor.finalizar(t, 'cancelar')).toBe('cancelada')
  })
  it('não aceita simultaneidade, nem mutação do escopo após aprovar', () => {
    const autor = new AutoridadeMultimodal(() => 1000), e = escopo(), recibo = autor.conceder(e)
    const t = autor.abrir(recibo, e, true)
    expect(() => autor.abrir(recibo, e, true)).toThrow()
    e.etapas[0].versao = 'alterado'
    expect(() => autor.iniciarTransmissao(t, e)).toThrow()
    expect(autor.finalizar(t, 'falha')).toBe('cancelada')
    expect(() => autor.abrir(recibo, e, true)).toThrow()
    expect(autor.abrir(recibo, escopo(), true)).toBeTruthy()
  })
  it('falha antes do envio pode retomar; falha ou cancelamento depois é efeito incerto e requer nova decisão', () => {
    const autor = new AutoridadeMultimodal(() => 1000), e = escopo(), recibo = autor.conceder(e)
    let t = autor.abrir(recibo, e, true)
    expect(autor.finalizar(t, 'falha')).toBe('cancelada')
    t = autor.abrir(recibo, e, true)
    autor.iniciarTransmissao(t, e)
    expect(autor.finalizar(t, 'cancelar')).toBe('efeito-incerto')
    expect(() => autor.abrir(recibo, e, true)).toThrow()
    const novo = autor.conceder(e)
    expect(autor.abrir(novo, e, true)).toBeTruthy()
  })
  it('prazo é reavaliado antes de cada transmissão', () => {
    let agora = 1000
    const autor = new AutoridadeMultimodal(() => agora), e = escopo(), recibo = autor.conceder(e), t = autor.abrir(recibo, e, true)
    agora += 300000
    expect(() => autor.iniciarTransmissao(t, e)).toThrow()
    expect(autor.finalizar(t, 'cancelar')).toBe('cancelada')
    expect(() => autor.abrir(recibo, e, true)).toThrow()
  })
})
