import {beforeAll,afterAll,afterEach,it,expect,vi} from 'vitest'
import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {renameSync,writeFileSync} from 'node:fs'
import {session,changed} from './fixture'
import {sessionPersistencePlugin} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index'
import {getDatabase,getSessionRecord,getWriteIntent} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database'
import {readTranscript,writeTranscript,transcriptPath} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/transcripts'
import {loadPersistedSessions,persistSession} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient'
let server:any,url:string;
beforeAll(async()=>{
 let middleware:any;
 const plugin:any=sessionPersistencePlugin({repoRoot:process.cwd()});
 plugin.configureServer({middlewares:{use:(m:any)=>middleware=m}});
 server=createServer((req,res)=>middleware(req,res,()=>{res.statusCode=404;res.end()}));
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));url=`http://127.0.0.1:${server.address().port}`;
});
afterAll(async()=>{await new Promise<void>(r=>server.close(()=>r()))});
afterEach(()=>{vi.unstubAllGlobals();getDatabase().exec('DROP TRIGGER IF EXISTS pa_fail_catalog; DROP TRIGGER IF EXISTS pa_publish_hook')});
function beforePublish(s:any, callback:(stage:string)=>void){
 getDatabase().function('pa_publish_fault',(stage:any)=>{callback(String(stage));return 1});
 getDatabase().exec(`CREATE TRIGGER pa_publish_hook AFTER UPDATE OF state ON session_write_intents WHEN NEW.session_id='${s.id}' AND NEW.state='publishing' BEGIN SELECT pa_publish_fault(NEW.staged_path); END`);
}
const save=(s:any,method='PUT')=>fetch(url+'/api/sessions',{method,headers:{'content-type':'application/json'},body:JSON.stringify({session:s})});
const restored=async(id:string)=>(await(await fetch(url+'/api/sessions')).json()).sessions.find((s:any)=>s.id===id);

it('S01 CONTRAEXEMPLO: PUT cria identidade ausente sem creationId',async()=>{
 const s=session();expect((await save(s)).status).toBe(200);expect(getSessionRecord(s.id)).toBeDefined();
});
it('S02 CONTRAEXEMPLO: revisão final vem do contador arbitrário do cliente',async()=>{
 const s=session();await save(s);const r=await save(changed(s,'high',1,9000));
 expect(r.status).toBe(200);expect((await r.json()).persistenceRevision).toBe(9000);
});
it('S03 CONTRAEXEMPLO: repetir a mesma mutation confirmada devolve conflito',async()=>{
 const s=session();await save(s);const update=changed(s,'new');expect((await save(update)).status).toBe(200);
 expect((await save(update)).status).toBe(409);
});
it('S04 POSITIVO: duas atualizações na mesma base não sobrescrevem uma à outra',async()=>{
 const s=session();await save(s);const rs=await Promise.all([save(changed(s,'a')),save(changed(s,'b'))]);
 expect(rs.map(r=>r.status).sort()).toEqual([200,409]);
});
it('S05 falha REAL de rename conserva catálogo/JSONL antigos, mas deixa intenção sem reconciliação',async()=>{
 const s=session();await save(s);const previous=await readTranscript(s.slug,s.id);let held='';
 beforePublish(s,stage=>{held=stage;renameSync(stage,stage+'.held')});
 expect((await save(changed(s,'new'))).status).toBe(500);
 expect(getSessionRecord(s.id)?.title).toBe('old');expect(await readTranscript(s.slug,s.id)).toEqual(previous);
 expect(getWriteIntent(s.id)).toMatchObject({state:'failed',oldDigest:null});
 expect(held).not.toBe('');renameSync(held+'.held',held);
 expect((await restored(s.id)).title).toBe('old');expect(getWriteIntent(s.id)).toBeDefined();
});
it('S06 CONTRAEXEMPLO: SQL falha após rename e GET serve metadata antiga com mensagens novas',async()=>{
 const s=session();await save(s);
 getDatabase().exec(`CREATE TRIGGER pa_fail_catalog BEFORE UPDATE ON sessions WHEN NEW.id='${s.id}' BEGIN SELECT RAISE(ABORT,'synthetic catalog failure'); END`);
 expect((await save(changed(s,'new'))).status).toBe(500);
 expect(getSessionRecord(s.id)?.title).toBe('old');expect(getWriteIntent(s.id)).toBeDefined();
 const loaded=await restored(s.id);expect(loaded.title).toBe('old');expect(loaded.chats[0].messages[0].content).toBe('new');
 getDatabase().exec('DROP TRIGGER pa_fail_catalog');
 expect((await save(changed(s,'overwrite pending',1,3))).status).toBe(200);
 expect(getWriteIntent(s.id)).toBeUndefined();expect((await restored(s.id)).title).toBe('overwrite pending');
});
it('S07 REGRESSÃO: save elimina agir_event preexistente',async()=>{
 const s=session();await save(s);const entries=await readTranscript(s.slug,s.id);
 await writeTranscript(s.slug,s.id,[...entries,{type:'agir_event',chatId:'main',uuid:'event-1',timestamp:1,message:{event:'synthetic'}}]);
 expect((await save(changed(s,'new'))).status).toBe(200);
 expect((await readTranscript(s.slug,s.id)).some(e=>e.type==='agir_event')).toBe(false);
});
it('S08 CONTRAEXEMPLO: alteração externa do arquivo é sobrescrita sem checar digest',async()=>{
 const s=session();await save(s);let injected=false;
 beforePublish(s,()=>{writeFileSync(transcriptPath(s.slug,s.id),JSON.stringify({type:'agir_event',uuid:'external',chatId:'main',timestamp:1,message:{event:'external'}})+'\n');injected=true});
 expect((await save(changed(s,'new'))).status).toBe(200);expect(injected).toBe(true);
 expect((await readTranscript(s.slug,s.id)).some(e=>e.uuid==='external')).toBe(false);
});
it('S09 CONTRAEXEMPLO: POST repetido não reconhece a mesma criação',async()=>{
 const s={...session(),creationId:randomUUID()};expect((await save(s,'POST')).status).toBe(201);expect((await save(s,'POST')).status).toBe(409);
});
it('S10 lacuna P-A: GET por identidade não existe',async()=>{
 const s=session();await save(s);expect((await fetch(url+'/api/sessions/'+s.id)).status).toBe(404);
});
it('S11 INTEGRAÇÃO: hidratar pelo cliente real e salvar conversa existente resulta em 409',async()=>{
 const s={...session(),persistenceRevision:12};await save(s);const nativeFetch=globalThis.fetch;
 vi.stubGlobal('fetch',(input:any,init:any)=>nativeFetch(typeof input==='string'&&input.startsWith('/')?url+input:input,init));
 const loaded=(await loadPersistedSessions()).find(s2=>s2.id===s.id)!;
 await expect(persistSession({...loaded,title:'edit after reload'})).rejects.toMatchObject({status:409,code:'stale_session_snapshot'});
});
it('S12 validação CAS ausente devolve 500 em vez de erro contratual 4xx',async()=>{
 const s=session();await save(s);expect((await save({...s,persistenceRevision:2})).status).toBe(500);
});
it('S13 risco preexistente/P-C: PUT após DELETE recria a identidade',async()=>{
 const s=session();await save(s);expect((await fetch(url+'/api/sessions/'+s.id,{method:'DELETE'})).status).toBe(200);
 expect((await save(changed(s,'late snapshot'))).status).toBe(200);expect(getSessionRecord(s.id)).toBeDefined();
});
