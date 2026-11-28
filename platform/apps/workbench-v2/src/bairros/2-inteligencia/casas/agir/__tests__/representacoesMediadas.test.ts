// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { classificarResultadoMediado, type OrigemMediada } from '../server/representacoesMediadas'

const sha256 = 'a'.repeat(64)
const fonte: OrigemMediada = { acao: 'ler', artifactId: 'fonte', sha256 }
const resultado = (conteudo: unknown) => ({ ok: true, resumo: 'fixture', conteudo: JSON.stringify(conteudo) })

describe('classificação privada do resultado mediado', () => {
  it.each([
    ['texto UTF-8', 'texto-utf8'], ['texto extraído de PDF', 'texto-pdf'], ['transcrição local de áudio', 'transcricao-audio'],
  ] as const)('classifica %s pelo resultado efetivo e guarda apenas o hash', (representacao, esperado) => {
    const res = resultado({ disponivel: true, representacao, nome: 'nome privado', texto: 'CONTEÚDO PRIVADO' })
    const metadata = classificarResultadoMediado(fonte, res)
    expect(metadata).toEqual({ origem: fonte, representacao: esperado, resultadoHash: createHash('sha256').update(res.conteudo).digest('hex') })
    expect(JSON.stringify(metadata)).not.toMatch(/CONTEÚDO PRIVADO|nome privado/)
    expect(classificarResultadoMediado(fonte, { ...res, conteudo: res.conteudo.replace('PRIVADO', 'NOVO') })?.resultadoHash).not.toBe(metadata?.resultadoHash)
  })
  it('distingue catálogo, listagem e item ZIP, indisponibilidade e análise de quadro', () => {
    expect(classificarResultadoMediado({ acao: 'listar', sha256 }, resultado([{ nome: 'privado' }]))?.representacao).toBe('lista-fontes')
    expect(classificarResultadoMediado({ ...fonte, acao: 'listar_zip' }, resultado([{ nome: 'privado' }]))?.representacao).toBe('lista-zip')
    expect(classificarResultadoMediado({ ...fonte, acao: 'extrair_zip', indice: 3 }, resultado({ artifactId: 'extraido', nome: 'privado' }))?.representacao).toBe('item-zip')
    expect(classificarResultadoMediado(fonte, resultado({ disponivel: false, motivo: 'sem leitor' }))?.representacao).toBe('indisponibilidade')
    expect(classificarResultadoMediado({ ...fonte, acao: 'analisar_video' }, resultado({ disponivel: true, representacao: 'análise visual de quadro selecionado próximo à metade', texto: 'descrição' }))?.representacao).toBe('analise-quadro')
  })
  it('conserva o nome da fonte autorizada, sem aceitar o nome do resultado', () => {
    const dados = resultado({ disponivel: true, representacao: 'texto UTF-8', nome: 'outro.txt', texto: 'texto' })
    expect(classificarResultadoMediado({ ...fonte, nomeFonte: 'nota.txt' }, dados)?.origem.nomeFonte).toBe('nota.txt')
  })
  it('recusa resultado não concluído, representação desconhecida, estrutura ou fonte inconsistentes', () => {
    const bom = resultado({ disponivel: true, representacao: 'texto UTF-8', texto: 'conteúdo' })
    expect(classificarResultadoMediado(fonte, { ...bom, ok: false })).toBeUndefined()
    expect(classificarResultadoMediado(fonte, { ...bom, conteudo: 'inválido' })).toBeUndefined()
    expect(classificarResultadoMediado(fonte, resultado({ disponivel: true, representacao: 'áudio original', texto: 'algo' }))).toBeUndefined()
    expect(classificarResultadoMediado({ ...fonte, sha256: 'inválido' }, bom)).toBeUndefined()
    expect(classificarResultadoMediado({ ...fonte, artifactId: '../path' }, bom)).toBeUndefined()
    expect(classificarResultadoMediado({ ...fonte, acao: 'listar' }, resultado([]))).toBeUndefined()
    expect(classificarResultadoMediado({ ...fonte, acao: 'extrair_zip' }, resultado({ artifactId: 'outro', nome: 'arquivo' }))).toBeUndefined()
    expect(classificarResultadoMediado({ ...fonte, acao: 'analisar_video' }, bom)).toBeUndefined()
  })
})
