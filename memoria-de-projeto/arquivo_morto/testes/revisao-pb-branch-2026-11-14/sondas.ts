import { randomUUID } from 'node:crypto'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { getDatabase, resetDatabase } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/database'
import { registerWriteIntent } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/writeIntents'
import { reconciliarPublicacao } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/publicacaoRecuperavel'
import { transcriptPath, digestTranscriptBytes as sha } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/transcripts'
import { sessionPersistencePlugin, transcriptEntries } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/index'
import { resolveProjectDir } from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/paths'

if (!process.env.AGENTE_WINDOW_TEST_HOME || !process.env.AGENTE_WINDOW_DATA_DIR) throw Error('perfil isolado obrigatório')
const out = process.env.PB_REVIEW_OUT!
let middleware: any
;(sessionPersistencePlugin({repoRoot:process.cwd()}) as any).configureServer({middlewares:{use:(m:any)=>middleware=m}})
const server=createServer((req,res)=>middleware(req,res,()=>{res.statusCode=404;res.end()}))
await new Promise<void>(r=>server.listen(0,'127.0.0.1',r))
const url=`http://127.0.0.1:${(server.address() as any).port}`
const results:any[]=[]
function session(id:string,title:string) {return {id,slug:id,title,workspace:'sintetico',workspacePath:process.env.AGENTE_WINDOW_TEST_HOME!,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:'main',chats:[{id:'main',title:'Principal',status:'completed',messages:[{id:'msg1',role:'user',content:title,time:'10:00'}]}]} as any}
async function profile(name:string){resetDatabase();process.env.AGENTE_WINDOW_DATA_DIR=join(process.env.AGENTE_WINDOW_TEST_HOME!,name);await mkdir(process.env.AGENTE_WINDOW_DATA_DIR,{recursive:true})}
async function intentFor(s:any,base:number,oldBytes:string|null,phase:'before'|'after',creation:boolean) {
 const entries=transcriptEntries(s,[]),bytes=entries.map(e=>JSON.stringify(e)).join('\n')+'\n'
 const targetPath=transcriptPath(s.slug,s.id),stagedPath=targetPath+'.review.tmp'
 await mkdir(resolveProjectDir(s.slug),{recursive:true})
 if(oldBytes!==null) await writeFile(targetPath,oldBytes)
 if(phase==='after') await writeFile(targetPath,bytes);else await writeFile(stagedPath,bytes)
 const meta={...s,persistenceRevision:base+1,chats:s.chats.map((c:any)=>({...c,messages:[]}))}
 const mutationId=randomUUID(),digest=sha(JSON.stringify(s))
 registerWriteIntent({sessionId:s.id,mutationId,criacao:creation,baseRevision:base,nextRevision:base+1,targetPath,stagedPath,oldDigest:oldBytes===null?null:sha(oldBytes),newDigest:sha(bytes),record:{id:s.id,slug:s.slug,title:s.title,workspacePath:s.workspacePath,worktreePath:null,messageCount:entries.length,createdAt:1,updatedAt:2,sessionJson:JSON.stringify(meta)},planos:[],checkpointCleanup:null,receipt:{sessionId:s.id,mutationId,revision:base+1,digest,creationId:creation?mutationId:null,creationDigest:creation?digest:null,creationRevision:creation?base+1:null}})
 return {targetPath,stagedPath,bytes}
}
try {
 await profile('criacao-orfa')
 const first=session(randomUUID(),'Criacao interrompida')
 const creation=await intentFor(first,0,null,'after',true)
 const list=await fetch(url+'/api/sessions'),body=await list.json()
 const pending=getDatabase().prepare('SELECT count(*) n FROM session_write_intents').get()
 const byId=await fetch(url+'/api/sessions/'+first.id)
 results.push({case:'criacao interrompida deve aparecer ou ter diagnostico no GET geral',listStatus:list.status,list:body,pendingBeforeById:pending,byIdStatus:byId.status,bytesPreserved:(await readFile(creation.targetPath,'utf8'))===creation.bytes})

 await profile('legado-vazio')
 const legacy=session(randomUUID(),'Legado vazio valido');legacy.chats[0].messages=[]
 getDatabase().prepare('INSERT INTO sessions(id,slug,title,workspace_path,worktree_path,message_count,created_at,updated_at,session_json) VALUES(?,?,?,?,NULL,0,1,1,?)').run(legacy.id,legacy.slug,legacy.title,legacy.workspacePath,JSON.stringify(legacy))
 const li=await intentFor({...legacy,title:'Edicao interrompida'},0,'','before',false)
 const fs=await import('node:fs/promises');await fs.unlink(li.stagedPath)
 const rec=await reconciliarPublicacao(legacy.id)
 results.push({case:'stage perdido nao deve excluir sessao legada vazia',result:rec,catalogAfter:getDatabase().prepare('SELECT id,title FROM sessions WHERE id=?').get(legacy.id)??null,expectedCatalogPresent:true})

 await profile('base-divergente')
 const s=session(randomUUID(),'Base original')
 const created=await fetch(url+'/api/sessions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({session:s,creationId:randomUUID()})})
 if(!created.ok)throw Error('fixture create '+created.status)
 const previous=await readFile(transcriptPath(s.slug,s.id),'utf8')
 const newer={...s,title:'Candidato antigo',chats:[{...s.chats[0],messages:[...s.chats[0].messages,{id:'msg2',role:'user',content:'novo',time:'10:01'}]}]}
 const ri=await intentFor(newer,1,previous,'before',false)
 const row=getDatabase().prepare('SELECT session_json FROM sessions WHERE id=?').get(s.id) as any
 const advanced={...JSON.parse(row.session_json),persistenceRevision:3,title:'Catalogo divergente'}
 getDatabase().prepare('UPDATE sessions SET session_json=?,title=? WHERE id=?').run(JSON.stringify(advanced),advanced.title,s.id)
 let status:any='no error';try{await reconciliarPublicacao(s.id)}catch(e:any){status=e.status??e.message}
 results.push({case:'base divergente deve bloquear ANTES de republicar',status,destinationUnchanged:(await readFile(ri.targetPath,'utf8'))===previous,destinationEqualsCandidate:(await readFile(ri.targetPath,'utf8'))===ri.bytes})
 await writeFile(out,JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2))
}finally{await new Promise<void>(r=>server.close(()=>r()));resetDatabase()}

