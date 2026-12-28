import { describe, expect, it } from 'vitest'
import {
  anexoDeReferencia,
  anexoLocal,
  lerUrisDaArvore,
  normalizarColagem,
  normalizarDrop,
  type GeradorId,
  type ItemTransferencia,
  type TransferenciaLike,
} from './entradaAnexos'

const ids = (...valores: string[]): GeradorId => {
  let i = 0
  return () => valores[Math.min(i++, valores.length - 1)]
}

const arquivo = (nome: string, bytes = 10, lastModified = 1000): File =>
  new File([new Uint8Array(bytes)], nome, { type: 'text/plain', lastModified })

function itemDe(file: File | null, isDirectory = false): ItemTransferencia {
  return {
    kind: 'file',
    type: file?.type ?? '',
    getAsFile: () => file,
    webkitGetAsEntry: () => ({ isDirectory }),
  }
}

function transferencia(sobrescrita: Partial<TransferenciaLike> & Pick<TransferenciaLike, 'types'>): TransferenciaLike {
  return {
    files: [],
    getData: () => '',
    ...sobrescrita,
  }
}

describe('lerUrisDaArvore', () => {
  it('lê a lista JSON de URIs publicada pelo Explorer', () => {
    expect(lerUrisDaArvore('["file:///a/b.ts","file:///c.md"]')).toEqual({
      uris: ['file:///a/b.ts', 'file:///c.md'], invalidas: 0,
    })
  })
  it('tolera itens com resource (seleções enriquecidas) e conta inválidos', () => {
    expect(lerUrisDaArvore('[{"resource":"file:///a.ts"}, 42]')).toEqual({
      uris: ['file:///a.ts'], invalidas: 1,
    })
  })
  it('JSON quebrado rende zero URIs e um inválido — nunca lança', () => {
    expect(lerUrisDaArvore('{quebrado')).toEqual({ uris: [], invalidas: 1 })
  })
})

describe('normalizarDrop', () => {
  it('arquivos do SO viram anexos locais com uploadId estável', () => {
    const file = arquivo('a.txt', 3, 7)
    const resultado = normalizarDrop(transferencia({ types: ['Files'], files: [file] }), ids('u-1'))
    expect(resultado.itens).toEqual([{ tipo: 'arquivo', file }])
    expect(resultado.avisos).toEqual([])
  })
  it('árvore do Explorer vira referências com caminho e identidade estável', () => {
    const resultado = normalizarDrop(transferencia({
      types: ['application/vnd.code.tree.explorer'],
      getData: () => '["file:///proj/src/a.ts","file:///proj/docs/b.md"]',
    }), ids('u-1', 'u-2'))
    expect(resultado.itens).toEqual([
      { tipo: 'referencia', uri: 'file:///proj/src/a.ts', caminho: '/proj/src/a.ts', nome: 'a.ts', uploadId: 'u-1' },
      { tipo: 'referencia', uri: 'file:///proj/docs/b.md', caminho: '/proj/docs/b.md', nome: 'b.md', uploadId: 'u-2' },
    ])
  })
  it('árvore ilegível avisa e anexa nada', () => {
    const resultado = normalizarDrop(transferencia({
      types: ['application/vnd.code.tree.explorer'],
      getData: () => 'nada',
    }), ids('u-1'))
    expect(resultado.itens).toEqual([])
    expect(resultado.avisos.length).toBeGreaterThan(0)
  })
  it('pasta arrastada gera aviso explícito e não vira anexo', () => {
    const resultado = normalizarDrop(transferencia({
      types: ['Files'],
      files: [],
      items: [itemDe(null, true)],
    }), ids('u-1'))
    expect(resultado.itens).toEqual([])
    expect(resultado.avisos).toContain('Pastas não são enviadas nesta versão — arraste os arquivos de dentro delas.')
  })
  it('contrato legado application/vnd.code.session.file ainda é lido como referência', () => {
    const resultado = normalizarDrop(transferencia({
      types: ['application/vnd.code.session.file'],
      getData: () => '/proj/src/velho.ts',
    }), ids('u-9'))
    expect(resultado.itens).toEqual([
      { tipo: 'referencia', uri: 'file:///proj/src/velho.ts', caminho: '/proj/src/velho.ts', nome: 'velho.ts', uploadId: 'u-9' },
    ])
  })
  it('arquivos têm prioridade sobre MIME de árvore quando ambos existem', () => {
    const file = arquivo('a.txt')
    const resultado = normalizarDrop(transferencia({
      types: ['Files', 'application/vnd.code.tree.explorer'],
      files: [file],
      getData: () => '["file:///proj/arvore.ts"]',
    }), ids('u-1', 'u-2'))
    expect(resultado.itens[0]).toEqual({ tipo: 'arquivo', file })
    // A árvore continua sendo lida como referência adicional — nenhum dos dois some.
    expect(resultado.itens[1]?.tipo).toBe('referencia')
  })
})

describe('normalizarColagem', () => {
  it('texto sozinho não vira anexo e sinaliza temTexto', () => {
    const resultado = normalizarColagem(transferencia({
      types: ['text/plain'],
      getData: (tipo: string) => (tipo === 'text/plain' ? 'olá' : ''),
    }), ids('u-1'))
    expect(resultado.itens).toEqual([])
    expect(resultado.temTexto).toBe(true)
  })
  it('imagem colada vira arquivo e coexiste com texto (decisão mista)', () => {
    const imagem = new File([new Uint8Array(2)], 'captura.png', { type: 'image/png', lastModified: 5 })
    const resultado = normalizarColagem(transferencia({
      types: ['Files', 'text/plain'],
      files: [imagem],
      getData: (tipo: string) => (tipo === 'text/plain' ? 'veja isto' : ''),
    }), ids('u-1'))
    expect(resultado.itens).toEqual([{ tipo: 'arquivo', file: imagem }])
    expect(resultado.temTexto).toBe(true)
  })
  it('o mesmo arquivo em files e items não duplica', () => {
    const file = arquivo('dup.txt', 1, 9)
    const resultado = normalizarColagem(transferencia({
      types: ['Files'],
      files: [file],
      items: [itemDe(file)],
    }), ids('u-1'))
    expect(resultado.itens).toHaveLength(1)
  })
})

describe('anexos derivados', () => {
  it('anexoLocal tem identidade por metadados e uploadId novo', () => {
    const file = arquivo('a.txt', 4, 11)
    const anexo = anexoLocal(file, ids('u-1'))
    expect(anexo.id).toBe('local:a.txt:4:11:text/plain')
    expect(anexo.uploadId).toBe('u-1')
    expect(anexo.estado).toBe('selecionado')
    expect(anexo.kind).toBe('local')
  })
  it('anexoDeReferencia preserva caminho e identidade ESTÁVEL para o servidor', () => {
    const anexo = anexoDeReferencia({ tipo: 'referencia', uri: 'file:///p/a.ts', caminho: '/p/a.ts', nome: 'a.ts', uploadId: 'u-77' })
    expect(anexo).toEqual({
      id: 'workspace:/p/a.ts',
      name: 'a.ts',
      kind: 'workspace',
      estado: 'selecionado',
      uploadId: 'u-77',
      referencia: '/p/a.ts',
    })
  })
})

describe('anexoDeResultadoWorkspace e inserirTextoNoSelecao', () => {
  it('resultado da busca vira anexo-referência com identidade própria', async () => {
    const { anexoDeResultadoWorkspace } = await import('./entradaAnexos')
    const anexo = anexoDeResultadoWorkspace({ caminho: 'src/a.ts', nome: 'a.ts' }, () => 'u-1')
    expect(anexo).toEqual({
      id: 'workspace:src/a.ts', name: 'a.ts', kind: 'workspace',
      estado: 'selecionado', uploadId: 'u-1', referencia: 'src/a.ts',
    })
  })
  it('insere na seleção sem tocar o resto (texto da colagem mista)', async () => {
    const { inserirTextoNoSelecao } = await import('./entradaAnexos')
    expect(inserirTextoNoSelecao('ola mundo', 4, 4, 'X')).toEqual({ texto: 'ola Xmundo', cursor: 5 })
    expect(inserirTextoNoSelecao('ola mundo', 0, 3, 'adeus')).toEqual({ texto: 'adeus mundo', cursor: 5 })
  })
})
