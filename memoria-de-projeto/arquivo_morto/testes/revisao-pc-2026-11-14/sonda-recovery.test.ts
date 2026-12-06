import {it,expect,vi,afterEach} from 'vitest'
import {testSessions} from '../../revisao-pc-2026-11-14/agente_window/platform/apps/workbench-v2/src/__tests__/fixtures/sessions'
import {storeSessionRecovery,readSessionRecoveries,descartarRecuperacoesExcluidas} from '../../revisao-pc-2026-11-14/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionRecovery'
afterEach(()=>{vi.unstubAllGlobals();localStorage.clear()})
it('Sonda independente P-C deve preservar mensagens locais adicionais após exclusão remota',async()=>{
 localStorage.clear()
 const source=testSessions[0]
 const local={...source,chats:source.chats.map((c,i)=>i===0?{...c,messages:[...c.messages,{id:'novo-local-nao-salvo',role:'user' as const,content:'CONTEUDO LOCAL ADICIONAL NAO CONFIRMADO',time:'12:00'}]}:c)}
 storeSessionRecovery({session:local,message:'Gravação não confirmada',kind:'unavailable'})
 expect(readSessionRecoveries()).toHaveLength(1)
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({code:'session_deleted'}),{status:410})))
 await descartarRecuperacoesExcluidas([])
 expect(JSON.stringify(readSessionRecoveries()),'Conteúdo adicional precisa permanecer disponível para cópia explícita').toContain('CONTEUDO LOCAL ADICIONAL NAO CONFIRMADO')
})
