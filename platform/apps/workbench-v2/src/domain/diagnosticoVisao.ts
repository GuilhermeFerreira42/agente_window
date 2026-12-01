import type { MotivoEnvioImagem } from '../types'

// Vocabulário fechado: valores recebidos de rede ou persistência não são texto de UI.
const motivos: readonly MotivoEnvioImagem[] = [
  'modalidade-nao-suportada', 'capacidade-desconhecida', 'rota-nao-comprovada', 'limite-local',
  'prova-ausente', 'prova-expirada', 'configuracao-indisponivel', 'limite-sondas', 'sonda-inconclusiva',
  'destino-nao-fixado', 'destino-recusado', 'falha-provedor', 'invalidada',
]
export function motivoEnvioImagem(valor: unknown): MotivoEnvioImagem | undefined {
  return typeof valor === 'string' && motivos.includes(valor as MotivoEnvioImagem) ? valor as MotivoEnvioImagem : undefined
}
export function descricaoMotivoVisao(motivo: MotivoEnvioImagem): string {
  switch (motivo) {
    case 'modalidade-nao-suportada': return 'O modelo selecionado declara que não aceita imagens.'
    case 'capacidade-desconhecida': return 'A capacidade de imagem não foi declarada.'
    case 'limite-local': return 'A imagem excede o limite local de envio.'
    case 'prova-ausente': return 'A rota de imagem ainda não foi verificada.'
    case 'prova-expirada': return 'A verificação anterior da rota de imagem expirou.'
    case 'configuracao-indisponivel': return 'A configuração atual não permite verificar esta rota de imagem.'
    case 'limite-sondas': return 'A verificação está temporariamente limitada; tente novamente mais tarde.'
    case 'sonda-inconclusiva': return 'A resposta à imagem de teste não comprovou a capacidade visual.'
    case 'destino-nao-fixado': return 'O destino da rota não pôde ser fixado e confirmado.'
    case 'destino-recusado': return 'O serviço recusou a verificação do destino fixado.'
    case 'falha-provedor': return 'A verificação não pôde ser concluída por falha de comunicação ou do serviço.'
    case 'invalidada': return 'A verificação foi invalidada durante a tentativa.'
    case 'rota-nao-comprovada': return 'A rota de imagem não foi comprovada.'
  }
}
