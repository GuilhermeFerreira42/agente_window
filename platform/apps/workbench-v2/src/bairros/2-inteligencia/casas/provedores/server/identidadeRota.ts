// Identifica somente o endpoint direto oficial exato. Outros endpoints são
// tratados conservadoramente como gateways e precisam comprovar fixação.
export function ehEndpointDiretoOficial(baseUrl: string): boolean {
  return baseUrl === 'https://api.openai.com/v1'
}
