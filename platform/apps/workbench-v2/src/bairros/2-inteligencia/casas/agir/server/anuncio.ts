// ============================================================================
// Casa Agir — ANÚNCIO NATIVO das ferramentas (conquista 2): é este payload
// que diz ao modelo "você tem mãos" — o que faltou no teste do dono de
// 18/10 (o modelo respondeu "não tenho acesso" porque ninguém anunciou
// nada). Um jeito por protocolo (Q4=(b), D93), sempre com o MESMO catálogo.
// ============================================================================
import type { ProtocoloAgir } from '../contract'
import { catalogoFerramentas, ferramentaHistorico, ferramentaAnexos, ferramentasEntreChats } from './ferramentas'

/** JSON Schema dos argumentos, ferramenta a ferramenta. */
function esquemaDe(id: string, recuperarCriacao: boolean): Record<string, unknown> {
  const caminho = { type: 'string', description: 'Caminho do arquivo/pasta DENTRO da pasta de trabalho (relativo ou absoluto).' }
  switch (id) {
    case 'anexos':
      return { type: 'object', properties: { acao: { type: 'string', enum: ['listar', 'listar_zip', 'extrair_zip', 'ler', 'analisar_video'] }, artifactId: { type: 'string', maxLength: 200 }, indice: { type: 'integer', minimum: 0, maximum: 127 } }, required: ['acao'], additionalProperties: false }
    case 'buscar_chats':
      return { type: 'object', properties: { consulta: { type: 'string', maxLength: 120 }, apos: { type: 'integer', minimum: 0 }, ate: { type: 'integer', minimum: 0 } }, required: ['consulta'], additionalProperties: false }
    case 'buscar_mensagens_chat':
      return { type: 'object', properties: { referencia: { type: 'string', maxLength: 80 }, consulta: { type: 'string', maxLength: 120 } }, required: ['referencia', 'consulta'], additionalProperties: false }
    case 'ler_trecho_chat':
      return { type: 'object', properties: { referencia: { type: 'string', maxLength: 80 }, antes: { type: 'integer', minimum: 0, maximum: 3 }, depois: { type: 'integer', minimum: 0, maximum: 3 } }, required: ['referencia'], additionalProperties: false }
    case 'historico':
      return {
        type: 'object', properties: {
          acao: { type: 'string', enum: ['buscar', 'ler', 'projeto'] },
          consulta: { type: 'string', maxLength: 120 },
          messageId: { type: 'string', maxLength: 200 },
        }, required: ['acao'], additionalProperties: false,
      }
    case 'ler':
      return { type: 'object', properties: { caminho, artifactIdRef: { type: 'string', maxLength: 200 },
        messageIdRef: { type: 'string', maxLength: 200 }, inicioSegundos: { type: 'number', minimum: 0 },
        painelVideo: { type: 'boolean' }, buscaCenas: { type: 'boolean' }, indiceQuadro: { type: 'integer', minimum: 1, maximum: 9 },
        buscaFala: { type: 'boolean' }, indiceFala: { type: 'integer', minimum: 1, maximum: 32 },
        paginaInicio: { type: 'integer', minimum: 1, maximum: 20 }, paginaFim: { type: 'integer', minimum: 1, maximum: 20 } },
        anyOf: [{ required: ['caminho'] }, { required: ['artifactIdRef'] }, { required: ['messageIdRef'] }], additionalProperties: false }
    case 'listar':
      return { type: 'object', properties: { caminho: { ...caminho, description: 'Pasta a listar ("." ou vazio = a própria pasta de trabalho).' } }, required: [], additionalProperties: false }
    case 'buscar':
      return {
        type: 'object',
        properties: { padrao: { type: 'string', description: 'Trecho do nome de arquivo a procurar (sem acento-distinção).' }, caminho },
        required: ['padrao'],
        additionalProperties: false,
      }
    case 'excluir':
      return { type: 'object', properties: { caminho }, required: ['caminho'], additionalProperties: false }
    case 'executar':
      return {
        type: 'object',
        properties: { comando: { type: 'string', minLength: 1, maxLength: 32768, description: 'Comando completo. Será iniciado no shell padrão do aplicativo, com cwd fixado pelo servidor na pasta ativa; não inclua cwd separado.' } },
        required: ['comando'],
        additionalProperties: false,
      }
    default: { // criar · escrever
      const conteudo = { type: 'string', description: 'Conteúdo COMPLETO a gravar no arquivo.' }
      const destinoFixado = id === 'criar' && recuperarCriacao
      return {
        type: 'object',
        properties: destinoFixado ? { conteudo } : { caminho, conteudo },
        required: destinoFixado ? ['conteudo'] : ['caminho', 'conteudo'],
        additionalProperties: false,
      }
    }
  }
}

/**
 * O campo de anúncio no formato que CADA protocolo espera — entra direto no
 * corpo do pedido HTTP.
 */
export function anunciarFerramentas(protocolo: ProtocoloAgir, permitidas?: readonly string[], recuperarCriacao = false): Record<string, unknown> {
  const ferramentas = permitidas
    ? catalogoFerramentas.filter((f) => permitidas.includes(f.id))
    : catalogoFerramentas
  if (permitidas?.includes('historico')) ferramentas.push(ferramentaHistorico)
  if (permitidas?.includes('anexos')) ferramentas.push(ferramentaAnexos)
  if (permitidas) ferramentas.push(...ferramentasEntreChats.filter(f => permitidas.includes(f.id)))
  // Gemini não recebe um grupo de funções vazio em conversas sem tools.
  if (protocolo === 'gemini' && ferramentas.length === 0) return {}
  if (protocolo === 'anthropic') {
    return {
      tools: ferramentas.map((f) => ({
        name: f.id,
        description: f.descricao,
        input_schema: esquemaDe(f.id, recuperarCriacao),
      })),
    }
  }
  if (protocolo === 'gemini') {
    return {
      tools: [
        {
          functionDeclarations: ferramentas.map((f) => ({
            name: f.id,
            description: f.descricao,
            parameters: esquemaDe(f.id, recuperarCriacao),
          })),
        },
      ],
    }
  }
  // openai-chat e ollama falam a mesma língua de anúncio:
  return {
    tools: ferramentas.map((f) => ({
      type: 'function',
      function: { name: f.id, description: f.descricao, parameters: esquemaDe(f.id, recuperarCriacao) },
    })),
  }
}
