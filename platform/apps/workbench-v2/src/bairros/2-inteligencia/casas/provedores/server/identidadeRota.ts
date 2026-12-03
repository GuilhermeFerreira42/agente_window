// Identifica somente o endpoint direto oficial exato. Outros endpoints são
// tratados conservadoramente como gateways e precisam comprovar fixação.
export function ehEndpointDiretoOficial(baseUrl: string): boolean {
  return baseUrl === 'https://api.openai.com/v1'
}

const NEMOTRON_OMNI = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'

export function ehNemotronOmniIdentificado(alvo: {
  baseUrl: string
  modelId?: string
  capacidade?: { identidade?: { destinos: readonly string[] } }
}): boolean {
  const oficial = URL.parse(alvo.baseUrl)?.hostname === 'integrate.api.nvidia.com' && alvo.modelId === NEMOTRON_OMNI
  const destinos = alvo.capacidade?.identidade?.destinos
  return oficial || Boolean(destinos?.length && destinos.every(nome => nome.replace(/^openai\//, '') === NEMOTRON_OMNI))
}
