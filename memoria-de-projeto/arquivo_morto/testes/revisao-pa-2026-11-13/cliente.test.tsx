import {it,expect,vi,afterEach,beforeEach} from 'vitest'
import {act,renderHook,cleanup} from '@testing-library/react'
import {session} from './fixture'
import {persistSession,persistSessionNoUnload,resumeSessionPersistence} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient'
import {useSessionPersistence} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence'
import {storeSessionRecovery} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionRecovery'
import {assertWorkbenchInvariants} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/sessionState'
const ok=(rev=2)=>new Response(JSON.stringify({persistenceRevision:rev}),{status:200});
beforeEach(()=>localStorage.clear());afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks()});
it('C01 CONTRAEXEMPLO: sessão hidratada rev12 envia expectedRevision zero sem resume explícito',async()=>{
 const s={...session(),persistenceRevision:12};const fetcher=vi.fn().mockResolvedValue(ok(13));vi.stubGlobal('fetch',fetcher);
 await persistSession(s);expect(JSON.parse(fetcher.mock.calls[0][1].body).session.expectedRevision).toBe(0);
});
it('C02 CONTRAEXEMPLO: dois saves e pagehide entram em fetch antes do primeiro ACK',async()=>{
 const s=session();resumeSessionPersistence(s);let release:any;const gate=new Promise<Response>(r=>release=r);
 const fetcher=vi.fn().mockImplementation(()=>gate);vi.stubGlobal('fetch',fetcher);
 const a=persistSession(s),b=persistSession(s);persistSessionNoUnload(s);expect(fetcher).toHaveBeenCalledTimes(3);
 expect(fetcher.mock.calls.map(c=>JSON.parse(c[1].body).session.expectedRevision)).toEqual([1,1,1]);release(ok());await Promise.all([a,b]);
});
it('C03 CONTRAEXEMPLO: retry após transporte incerto troca mutationId',async()=>{
 const s=session();resumeSessionPersistence(s);const fetcher=vi.fn().mockRejectedValueOnce(new TypeError('lost response')).mockResolvedValueOnce(ok());vi.stubGlobal('fetch',fetcher);
 await expect(persistSession(s)).rejects.toThrow();await persistSession(s);
 const mutations=fetcher.mock.calls.map(c=>JSON.parse(c[1].body).session.mutationId);expect(mutations[0]).not.toBe(mutations[1]);
});
it('C04 CONTRAEXEMPLO: mudar uma sessão reenvia também a sessão intacta',async()=>{
 const a=session(),b=session();const fetcher=vi.fn().mockResolvedValue(ok());vi.stubGlobal('fetch',fetcher);
 const h=renderHook(({list})=>useSessionPersistence(list,true,()=>{}),{initialProps:{list:[a,b]}});
 await act(async()=>{await new Promise(r=>setTimeout(r,190))});fetcher.mockClear();
 h.rerender({list:[{...a,title:'edit'},b]});await act(async()=>{await new Promise(r=>setTimeout(r,190))});
 expect(fetcher.mock.calls.map(c=>JSON.parse(c[1].body).session.id).sort()).toEqual([a.id,b.id].sort());
});
it('C05 CONTRAEXEMPLO: falha transitória bloqueia novos saves da mesma conversa',async()=>{
 const s=session();const fetcher=vi.fn().mockResolvedValue(new Response('{}',{status:500}));vi.stubGlobal('fetch',fetcher);
 const h=renderHook(({list})=>useSessionPersistence(list,true,()=>{}),{initialProps:{list:[s]}});
 await act(async()=>{await new Promise(r=>setTimeout(r,190))});expect(h.result.current.issues).toHaveLength(1);
 fetcher.mockResolvedValue(ok());h.rerender({list:[{...s,title:'edit after network recovery'}]});
 await act(async()=>{await new Promise(r=>setTimeout(r,190))});expect(fetcher).toHaveBeenCalledTimes(1);
});
it('C06 CONTRAEXEMPLO: cópia confirmada com resposta perdida duplica no retry',async()=>{
 const s=session();storeSessionRecovery({session:s,message:'synthetic'});const saved=new Set<string>();let first=true;
 vi.stubGlobal('fetch',vi.fn().mockImplementation(async(_url,init)=>{const copy=JSON.parse(init.body).session;saved.add(copy.id);if(first){first=false;throw new TypeError('ACK lost')}return ok(1)}));
 const callback=vi.fn();const h=renderHook(()=>useSessionPersistence([s],true,callback));
 await act(async()=>h.result.current.recover(s.id));await act(async()=>h.result.current.recover(s.id));
 expect(saved.size).toBe(2);expect(callback).toHaveBeenCalledTimes(1);
});
it('C07 REGRESSÃO: callback real do App deixa activeChatBySession órfão após recuperação',async()=>{
 const s=session();storeSessionRecovery({session:s,message:'synthetic'});vi.stubGlobal('fetch',vi.fn().mockResolvedValue(ok(1)));
 const callback=vi.fn();const h=renderHook(()=>useSessionPersistence([s],true,callback));await act(async()=>h.result.current.recover(s.id));
 const [copy,source,savedSource]=callback.mock.calls[0];expect(savedSource).toBeUndefined();
 // Mesmas transformações do App.tsx:239–246; usa o hook e o assert reais.
 const sessions=[copy,...[s].flatMap(candidate=>candidate.id!==source.id||JSON.stringify(candidate)!==JSON.stringify(source)?[candidate]:savedSource?[savedSource]:[])];
 const map={[s.id]:s.mainChatId,[copy.id]:copy.mainChatId};
 expect(()=>assertWorkbenchInvariants(sessions,[],[],copy.id,map)).toThrow('Active chat map references an unknown session: '+s.id);
});
it('C08 CONTRAEXEMPLO: falha ao limpar localStorage esconde cópia já confirmada',async()=>{
 const s=session();storeSessionRecovery({session:s,message:'synthetic'});const callback=vi.fn();
 const fetcher=vi.fn().mockResolvedValue(ok(1));vi.stubGlobal('fetch',fetcher);const h=renderHook(()=>useSessionPersistence([s],true,callback));
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('quota/privacy')});
 await act(async()=>h.result.current.recover(s.id));expect(fetcher).toHaveBeenCalledTimes(1);expect(callback).not.toHaveBeenCalled();expect(h.result.current.issues).toHaveLength(1);
});
