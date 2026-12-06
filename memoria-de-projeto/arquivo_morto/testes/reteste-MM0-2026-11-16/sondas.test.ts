import {expect,it} from 'vitest'
import {avaliarCapacidadeEfetiva,comporCapacidadeDePool,adaptarMensagemLegada,validarArtefato} from '../../agente_window/platform/apps/workbench-v2/src/domain/multimodal'
import type {IdentidadeAlvoMultimodal,ChaveCapacidade,PerfilMultimodal,RestricaoMedida} from '../../agente_window/platform/apps/workbench-v2/src/domain/multimodal'

const alvo:IdentidadeAlvoMultimodal={providerId:'fixture',modelId:'fixture',endpointIdentity:'e1',protocolo:'openai-chat',apiRevision:'1',configRevision:'1',adapterRevision:'1'}
const chave:ChaveCapacidade={operacao:'gerar-imagem',direcao:'saida',modalidade:'imagem',representacao:'bytes'}
const codec={chave,implementado:true}
const limite:RestricaoMedida={medida:'max-bytes',unidade:'bytes',valorMaximo:10}
function perfil(a=alvo,restricoes:RestricaoMedida[]=[]):PerfilMultimodal{return {alvo:a,entradas:[{chave,restricoes,evidencias:[{alvo:a,estado:'suportada',origem:'api',revisao:'1',consultadaEm:'2026-11-16T12:00:00Z'}]}]}}

it('limite aplicável sem medida necessária não habilita saída',()=>{
 const r=avaliarCapacidadeEfetiva({alvo,pedido:chave,perfil:perfil(alvo,[limite]),codec})
 console.log('SEM-MEDIDA',JSON.stringify(r))
 expect(r.estado).not.toBe('disponivel')
})

it('pool não perde restrição conhecida somente em um destino',()=>{
 const a={...alvo,endpointIdentity:'a'};const b={...alvo,endpointIdentity:'b'}
 const p={...alvo,pool:{revisao:'1',destinos:['a','b']}}
 const r=comporCapacidadeDePool({alvo:p,pedido:chave,destinos:[{destinoId:'a',alvo:a,perfil:perfil(a,[limite]),codec},{destinoId:'b',alvo:b,perfil:perfil(b),codec}]})
 console.log('POOL-RESTRICAO',JSON.stringify(r))
 expect(r.estado!=='disponivel'||r.limitesEfetivos?.some(x=>x.medida==='max-bytes'&&x.valorMaximo<=10)).toBe(true)
})

it('avaliador público não habilita pool vazio por evidência agregada',()=>{
 const p={...alvo,pool:{revisao:'1',destinos:[]}}
 const r=avaliarCapacidadeEfetiva({alvo:p,pedido:chave,perfil:perfil(p),codec})
 console.log('POOL-VAZIO',JSON.stringify(r))
 expect(r.estado).not.toBe('disponivel')
})

it('propriedades herdadas não confirmam identidade de capacidade',()=>{
 const herdado=Object.create(alvo)
 const r=avaliarCapacidadeEfetiva({alvo:herdado,pedido:chave,perfil:perfil(herdado),codec})
 console.log('IDENTIDADE-HERDADA',JSON.stringify(r))
 expect(r.estado).not.toBe('disponivel')
})

it('metadata opcional herdada não entra no DTO de artefato',()=>{
 const entrada=Object.assign(Object.create({messageId:'vinculo-herdado'}),{versao:1,artifactId:'a',sessionId:'s',chatId:'c',origem:'upload',nome:'f',modalidade:'arquivo',papelArmazenamento:'upload-chat',estado:'recebendo'})
 const r=validarArtefato(entrada)
 console.log('ARTEFATO-HERDADO',JSON.stringify(r))
 expect(!r.ok||r.valor.messageId===undefined).toBe(true)
})

it('adaptação preserva a identidade opaca da mensagem legada',()=>{
 const r=adaptarMensagemLegada({identidade:'mensagem-legada-real',content:'texto',indice:0})
 console.log('IDENTIDADE-LEGADA',JSON.stringify(r))
 expect(r.ok&&r.valor.messageId).toBe('mensagem-legada-real')
})

it('entrada duplicada da mesma combinação não oculta evidência negativa atual',()=>{
 const p=perfil()
 const positiva=p.entradas[0]
 const negativa={...positiva,evidencias:positiva.evidencias.map(e=>({...e,estado:'nao-suportada' as const}))}
 const r=avaliarCapacidadeEfetiva({alvo,pedido:chave,perfil:{alvo,entradas:[positiva,negativa]},codec})
 console.log('NEGATIVA-OCULTA',JSON.stringify(r))
 expect(r.estado).not.toBe('disponivel')
})

