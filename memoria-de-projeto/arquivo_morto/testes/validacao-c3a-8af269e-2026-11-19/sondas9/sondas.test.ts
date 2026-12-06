import {beforeEach,afterEach,it,expect} from 'vitest'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {rename} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
import {PassThrough} from 'node:stream'
import {withSessionPersistenceQueue} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/filaSessao'
import {registerWriteIntent,clearWriteIntent} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/writeIntents'
import {tratarRotasAnexos} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/rotas'
import {getSessionRecordRaw} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database'
import {getDatabase,resetDatabase,upsertSessionRecord} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database'
import {admitirUpload,receberConteudo,lerArtigo} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/estoque'
import {obterUpload,obterArtigo,listarArtigosChat} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/catalogo'
import {registrarPlanoAnexos,executarPlanoAnexos} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/limpeza'
import {prepareRecovery,confirmRecovery} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/recuperacao'
import {writeTranscript} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/transcripts'
import {iniciarOuConsultarDelecao} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/deletions'
const SID='99999999-9999-4999-8999-999999999999', CID=SID+'-main', CID2=SID+'-segundo'
const DEST='88888888-8888-4888-8888-888888888888',DCID=DEST+'-main'
let base:string
function seed(id:string,chats:string[],slug=id){
 upsertSessionRecord({id,slug,title:'Sintetico',workspacePath:null,contextKind:'chat',worktreePath:null,messageCount:0,createdAt:Date.now(),updatedAt:Date.now(),sessionJson:JSON.stringify({id,workspacePath:null,worktreePath:null,chats:chats.map(id=>({id,messages:[]}))})})
}
function record(id:string,value:unknown){writeFileSync(join(base,id+'.json'),JSON.stringify(value,null,2))}
beforeEach(()=>{base=mkdtempSync(join(tmpdir(),'c3a-reteste-'));process.env.AGENTE_WINDOW_DATA_DIR=join(base,'data');mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR,{recursive:true});resetDatabase();seed(SID,[CID,CID2]);seed(DEST,[DCID])})
afterEach(()=>{resetDatabase();delete process.env.AGENTE_WINDOW_DATA_DIR})
async function upload(name:string,content:string,chatId=CID){
 const u=await admitirUpload({sessionId:SID,chatId,name,declaredBytes:Buffer.byteLength(content),mode:'copy',scope:'chat'})
 const done=await receberConteudo(SID,chatId,u.uploadId,Readable.from([Buffer.from(content)]))
 return {...done,finalPath:obterUpload(SID,chatId,u.uploadId)!.finalPath!}
}
async function recoveryPlan(){
 const a=await upload('origem.bin','AAA')
 await writeTranscript(SID,SID,[{type:'user',chatId:CID,message:{id:'m-1',role:'user',content:'arquivo',time:'00:00',attachments:[{id:a.artifactId,artifactId:a.artifactId,name:'origem.bin',kind:'local',estado:'pronto'}]},uuid:'m-1',timestamp:1}])
 const plan=await prepareRecovery({origemSessionId:SID,destinoSessionId:DEST,destinoChatId:DCID})
 return {a,plan,args:{destinoSessionId:DEST,destinoChatId:DCID,recoveryId:plan.recoveryId,token:plan.token}}
}
it('S01: arquivos diferentes com mesmo nome e tamanho mantem identidades e downloads independentes',async()=>{
 const a=await upload('relatorio.txt','AAA'),b=await upload('relatorio.txt','BBB')
 const download=await lerArtigo(b.artifactId)
 record('S01',{a,b,bytesDeB:readFileSync(download.caminho,'utf8'),ledger:obterArtigo(b.artifactId),files:listarArtigosChat(SID,CID).length})
 expect(b.artifactId).not.toBe(a.artifactId)
 expect(readFileSync(download.caminho,'utf8')).toBe('BBB')
})
it('S02: limpar um chat nao deixa seu arquivo orfao nem apaga uploads do chat vizinho',async()=>{
 const a=await upload('primeiro.txt','AAA'),b=await upload('vizinho.txt','BBB',CID2)
 registrarPlanoAnexos(SID,CID)
 let calls=0
 const result=await executarPlanoAnexos(SID,{chatId:CID,lixeira:{mover:async(file)=>{calls++;await rename(file,join(base,'trash-'+calls));return {ok:true,efeitoIniciado:true}}}})
 record('S02',{result,calls,arquivoPrimeiroAindaExiste:existsSync(a.finalPath),primeiro:obterArtigo(a.artifactId)??null,vizinho:obterArtigo(b.artifactId),uploadVizinho:obterUpload(SID,CID2,b.uploadId)??null,plano:getDatabase().prepare('SELECT * FROM attachment_cleanup_plan').all()})
 expect(existsSync(a.finalPath)).toBe(false)
 expect(obterUpload(SID,CID2,b.uploadId)).toBeDefined()
})
it('S03: duas confirmacoes simultaneas do mesmo plano materializam uma unica copia',async()=>{
 const {args}=await recoveryPlan()
 const [a,b]=await Promise.all([confirmRecovery(args),confirmRecovery(args)])
 const files=listarArtigosChat(DEST,DCID)
 record('S03',{a,b,count:files.length,files})
 expect(a.mapa).toEqual(b.mapa)
 expect(files.length).toBe(1)
})
it('S04: origem tombstoned depois do prepare nao pode continuar fornecendo bytes',async()=>{
 const {args}=await recoveryPlan()
 iniciarOuConsultarDelecao({sessionId:SID,deletionId:'delete-source',expectedRevision:0})
 let result:any,error:any;try{result=await confirmRecovery(args)}catch(e){error=e}
 record('S04',{result,error:String(error),destino:listarArtigosChat(DEST,DCID)})
 expect(result?.mapa?.length??0).toBe(0)
})
it('S05: dois PUTs iniciados juntos nao removem o stage do escritor vencedor',async()=>{
 const u=await admitirUpload({sessionId:SID,chatId:CID,name:'concorrente.bin',declaredBytes:3,mode:'copy',scope:'chat'})
 let release!:()=>void;const gate=new Promise<void>(r=>release=r)
 async function* slow(){await gate;yield Buffer.from('AAA')}
 const p1=receberConteudo(SID,CID,u.uploadId,Readable.from(slow())).then(value=>({ok:true,value}),error=>({ok:false,error:String(error)}))
 const p2=receberConteudo(SID,CID,u.uploadId,Readable.from([Buffer.from('AAA')])).then(value=>({ok:true,value}),error=>({ok:false,error:String(error)}))
 const b=await p2;release();const a=await p1
 record('S05',{a,b,row:obterUpload(SID,CID,u.uploadId)})
 expect([a,b].filter(r=>r.ok).length).toBe(1)
 expect(obterUpload(SID,CID,u.uploadId)?.state).toBe('pronto')
})
it('U1: uploadId repetido em donos diferentes nao mistura conteudo nem ownership',async()=>{
 const uploadId=crypto.randomUUID()
 const a=await admitirUpload({sessionId:SID,chatId:CID,uploadId,name:'dono-a.txt',declaredBytes:3,mode:'copy',scope:'chat'})
 await receberConteudo(SID,CID,uploadId,Readable.from([Buffer.from('AAA')]))
 const b=await admitirUpload({sessionId:DEST,chatId:DCID,uploadId,name:'dono-b.txt',declaredBytes:3,mode:'copy',scope:'chat'})
 await receberConteudo(DEST,DCID,uploadId,Readable.from([Buffer.from('BBB')]))
 const leituraA=await lerArtigo(a.artifactId)
 record('U1',{a,b,conteudoEntregueAoDonoA:readFileSync(leituraA.caminho,'utf8'),ledger:obterArtigo(a.artifactId),artigosA:listarArtigosChat(SID,CID),artigosB:listarArtigosChat(DEST,DCID)})
 expect(b.artifactId).not.toBe(a.artifactId)
 expect(readFileSync(leituraA.caminho,'utf8')).toBe('AAA')
})
it('U2: PUT de upload aguarda a escrita viva da mesma fila antes de resolver contexto',async()=>{
 const u=await admitirUpload({sessionId:SID,chatId:CID,name:'fila.bin',declaredBytes:3,mode:'copy',scope:'chat'})
 let ready!:()=>void,release!:()=>void
 const admitted=new Promise<void>(r=>ready=r),gate=new Promise<void>(r=>release=r)
 const mutationId=crypto.randomUUID()
 const autosave=withSessionPersistenceQueue(SID,async()=>{
  registerWriteIntent({sessionId:SID,mutationId,criacao:false,baseRevision:0,nextRevision:1,targetPath:join(base,'transcript.jsonl'),stagedPath:join(base,'transcript.stage'),oldDigest:null,newDigest:'d'.repeat(64),record:getSessionRecordRaw(SID)!,planos:[],receipt:{sessionId:SID,mutationId,revision:1,digest:'d'.repeat(64),creationId:null,creationDigest:null,creationRevision:null},checkpointCleanup:null})
  ready();await gate;clearWriteIntent(SID,mutationId)
 })
 await admitted
 const url=new URL(`http://127.0.0.1:5214/api/sessions/${SID}/chats/${CID}/attachments/uploads/${u.uploadId}/content`)
 const req=Readable.from([Buffer.from('AAA')]) as any
 Object.assign(req,{method:'PUT',url:url.pathname,headers:{host:'127.0.0.1:5214',origin:'http://127.0.0.1:5214','sec-fetch-site':'same-origin','content-type':'application/octet-stream'},socket:{localPort:5214,encrypted:false}})
 const res=new PassThrough() as any;res.statusCode=0;res.headers={};res.setHeader=(k:string,v:string)=>res.headers[k]=v
 let body='';res.on('data',(b:Buffer)=>body+=b.toString('utf8'))
 const handled=tratarRotasAnexos(req,res,url)
 await new Promise<void>(r=>setImmediate(r));release();await autosave;await handled
 record('U2',{status:res.statusCode,body,row:obterUpload(SID,CID,u.uploadId)})
 expect(res.statusCode).toBe(200)
})
it('U3: falha SQL apos materializar item permite recuperar recibo sem perder a copia pronta',async()=>{
 const {args,a}=await recoveryPlan()
 getDatabase().exec(`CREATE TRIGGER interromper_recibo BEFORE UPDATE OF mapa ON attachment_recovery_plans WHEN EXISTS(SELECT 1 FROM attachment_artifacts WHERE session_id='${DEST}') BEGIN SELECT RAISE(ABORT,'falha sintetica apos copiar'); END`)
 let first:any;try{await confirmRecovery(args)}catch(e){first=String(e)}
 const before=getDatabase().prepare('SELECT state,mapa FROM attachment_recovery_plans WHERE recovery_id=?').get(args.recoveryId)
 getDatabase().exec('DROP TRIGGER interromper_recibo')
 resetDatabase()
 const retry=await confirmRecovery(args)
 record('U3',{first,before,retry,sourceId:a.artifactId,files:listarArtigosChat(DEST,DCID)})
 expect(retry.mapa).toHaveLength(1)
 expect(retry.mapa[0].oldId).toBe(a.artifactId)
})
it('U4: falha ao registrar newId antes de copiar nao pode duplicar arquivo no retry',async()=>{
 const {args}=await recoveryPlan()
 getDatabase().exec("CREATE TRIGGER falhar_identidade BEFORE UPDATE OF mapa ON attachment_recovery_plans BEGIN SELECT RAISE(ABORT,'falha sintetica ao registrar identidade'); END")
 let initial:any,error:any;try{initial=await confirmRecovery(args)}catch(e){error=String(e)}
 const planoAntes=getDatabase().prepare('SELECT state,mapa FROM attachment_recovery_plans WHERE recovery_id=?').get(args.recoveryId)
 const antes=listarArtigosChat(DEST,DCID)
 getDatabase().exec('DROP TRIGGER falhar_identidade');resetDatabase()
 const retry=await confirmRecovery(args),depois=listarArtigosChat(DEST,DCID)
 record('U4',{initial,error,planoAntes,antes,retry,depois})
 expect(depois).toHaveLength(1)
 if(initial?.mapa?.length)expect(retry.mapa).toEqual(initial.mapa)
})
