// Instrumento v2: fixture C-1 completa e rejeicoes corretas de H3/H4; expectativas de seguranca preservadas.
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable, PassThrough } from 'node:stream'
import { createHash } from 'node:crypto'
import { resetDatabase, getDatabase, upsertSessionRecord } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database'
import { admitirUpload, receberConteudo, publicarPreparado, reconciliarIdentidade, lerArtigo } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/estoque'
import { obterUpload, atualizarUpload, obterArtigo, planosPendentes } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/catalogo'
import { tratarRotasAnexos } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/rotas'
import { registrarReferencia, verificarReferencia } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/referencias'
import { iniciarOuConsultarDelecao, executarLimpezaDelecao } from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/deletions'

const SID='99999999-9999-4999-8999-999999999999', CID=SID+'-main'
let base:string
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex')
function record(name:string,data:unknown){writeFileSync(join(base,name+'.json'),JSON.stringify(data,null,2))}
beforeEach(()=>{
  base=mkdtempSync(join(tmpdir(),'c3a-sonda-'))
  process.env.AGENTE_WINDOW_DATA_DIR=join(base,'data')
  mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR,{recursive:true});resetDatabase()
  upsertSessionRecord({id:SID,slug:'sonda',title:'Sintetico',workspacePath:null,contextKind:'chat',worktreePath:null,messageCount:0,createdAt:Date.now(),updatedAt:Date.now(),sessionJson:JSON.stringify({id:SID,workspacePath:null,worktreePath:null,chats:[{id:CID,messages:[]}]})})
})
afterEach(()=>{vi.restoreAllMocks();resetDatabase();delete process.env.AGENTE_WINDOW_DATA_DIR})
async function route(method:string,rest:string,body?:unknown,chatId=CID){
  const url=`http://127.0.0.1:5214/api/sessions/${SID}/chats/${chatId}/attachments${rest}`
  const req=Readable.from(body===undefined?[]:[Buffer.from(JSON.stringify(body))]) as any
  Object.assign(req,{method,url:new URL(url).pathname,headers:{host:'127.0.0.1:5214',origin:'http://127.0.0.1:5214','sec-fetch-site':'same-origin','content-type':'application/json'},socket:{localPort:5214,encrypted:false}})
  const res=new PassThrough() as any;res.statusCode=0;res.headers={};res.setHeader=(k:string,v:string)=>{res.headers[k]=v}
  let text='';res.on('data',(b:Buffer)=>{text+=b.toString('utf8')})
  const ended=new Promise<void>(resolve=>res.on('finish',()=>resolve()))
  await tratarRotasAnexos(req,res,new URL(url));await ended
  let json:any;try{json=JSON.parse(text)}catch{json=undefined}
  return {status:res.statusCode,json,text,headers:res.headers}
}
async function admit(name='a.bin',size=3){return admitirUpload({sessionId:SID,chatId:CID,name,declaredBytes:size,mode:'copy',scope:'chat'})}
async function ready(){const u=await admit();await receberConteudo(SID,CID,u.uploadId,Readable.from([Buffer.from('AAA')]));return obterUpload(SID,CID,u.uploadId)!}
function prepare(linha:any,content='AAA'){
 mkdirSync(join(linha.stagePath,'..'),{recursive:true});writeFileSync(linha.stagePath,content)
 atualizarUpload(SID,CID,linha.uploadId,{state:'preparado',receivedBytes:3,digest:sha('AAA')})
}

it('H1: Chat nao deve admitir pasta arbitraria fornecida no body',async()=>{
 const outside=join(base,'fora-do-chat');mkdirSync(outside)
 const r=await route('POST','/uploads',{uploadId:crypto.randomUUID(),name:'a.bin',bytes:3,mode:'copy',scope:'workspace',workspaceRoot:outside})
 if(r.status===201)await receberConteudo(SID,CID,r.json.uploadId,Readable.from([Buffer.from('AAA')]))
 record('H1',{status:r.status,fileWritten:existsSync(join(outside,'uploads','a.bin')),body:r.json})
 expect(r.status).not.toBe(201)
})
it('H1b: chat interno inexistente nao pode admitir upload',async()=>{
 const r=await route('POST','/uploads',{name:'a.bin',bytes:3,mode:'copy',scope:'chat'},'chat-inexistente')
 record('H1b',r);expect(r.status).toBe(404)
})
it('H2: recovery nao deve ler path arbitrario recebido do cliente',async()=>{
 const u=await admit('copiado.txt',1),source=join(base,'origem-fora-do-storage.txt');writeFileSync(source,'DADOS SINTETICOS EXTERNOS')
 const r=await route('POST','/recovery/prepare',{uploadId:u.uploadId,source})
 record('H2',{...r,stageBytes:existsSync(obterUpload(SID,CID,u.uploadId)!.stagePath!)?readFileSync(obterUpload(SID,CID,u.uploadId)!.stagePath!,'utf8'):null})
 expect(r.status).not.toBe(200)
})
it('H3: limpeza com arquivo divergente nao pode concluir e apagar ledger',async()=>{
 const u=await ready();writeFileSync(u.finalPath!,'BBB')
 iniciarOuConsultarDelecao({sessionId:SID,deletionId:'sonda-h3',expectedRevision:0})
 let error:any;try{await executarLimpezaDelecao(SID,false)}catch(e){error=e}
 record('H3',{error:String(error),remaining:existsSync(u.finalPath!),artifact:obterArtigo(u.artifactId!),pending:planosPendentes(SID)})
 expect(error).toMatchObject({status:503,code:'session_cleanup_pending'})
 expect(existsSync(u.finalPath!)).toBe(true)
 expect(obterArtigo(u.artifactId!)).toBeDefined()
})
it('H4: stage modificado apos digest nao pode publicar como integro',async()=>{
 const u=await admit(),linha=obterUpload(SID,CID,u.uploadId)!;prepare(linha,'BBB')
 let error:any;try{await publicarPreparado(SID,CID,u.uploadId)}catch(e){error=e}
 record('H4',{error:String(error),actualStage:readFileSync(linha.stagePath!,'utf8'),row:obterUpload(SID,CID,u.uploadId)})
 expect(error).toMatchObject({status:409,code:'integrity_mismatch'})
 expect(obterArtigo(u.artifactId)).toBeUndefined()
 expect(readFileSync(linha.stagePath!,'utf8')).toBe('BBB')
})
it('H5: stage ausente e destino divergente nao comprovam publicacao',async()=>{
 const u=await admit(),linha=obterUpload(SID,CID,u.uploadId)!
 atualizarUpload(SID,CID,u.uploadId,{state:'preparado',receivedBytes:3,digest:sha('AAA')})
 mkdirSync(join(linha.finalPath!,'..'),{recursive:true});writeFileSync(linha.finalPath!,'BBB')
 let error:any,result:any;try{result=await publicarPreparado(SID,CID,u.uploadId)}catch(e){error=e}
 record('H5',{error:String(error),result,actual:readFileSync(linha.finalPath!,'utf8')})
 expect(error).toBeDefined()
})
it('H6: mesmo uploadId com metadata diferente deve conflitar',async()=>{
 const u=await ready();let error:any,result:any
 try{result=await admitirUpload({sessionId:SID,chatId:CID,uploadId:u.uploadId,name:'outro.bin',declaredBytes:2,mode:'copy',scope:'chat'})}catch(e){error=e}
 record('H6',{error:String(error),result});expect(error).toBeDefined()
})
it('H7: tombstone durante stream impede publicacao tardia',async()=>{
 const u=await admit();let release!:()=>void;let started!:()=>void
 const gate=new Promise<void>(r=>release=r),began=new Promise<void>(r=>started=r)
 async function* bytes(){started();await gate;yield Buffer.from('AAA')}
 const task=receberConteudo(SID,CID,u.uploadId,Readable.from(bytes()));await began
 iniciarOuConsultarDelecao({sessionId:SID,deletionId:'sonda-h7',expectedRevision:0});release()
 let error:any,result:any;try{result=await task}catch(e){error=e}
 record('H7',{error:String(error),result,artifact:obterArtigo(u.artifactId)})
 expect(error).toBeDefined()
})
it('H8: referencia modificada nao deve permitir download dos bytes novos',async()=>{
 const ws=join(base,'ws');mkdirSync(ws);writeFileSync(join(ws,'a.txt'),'AAA')
 const ref=await registrarReferencia({sessionId:SID,chatId:CID,workspaceRoot:ws,sourcePath:'a.txt'})
 writeFileSync(join(ws,'a.txt'),'BBB')
 const valid=await verificarReferencia(ref.artifactId),r=await route('GET','/'+ref.artifactId+'?download=1')
 record('H8',{valid,...r});expect(r.status).not.toBe(200)
})
it('H9: falha SQL no ledger nao pode deixar recibo pronto irrecuperavel',async()=>{
 const u=await admit()
 getDatabase().exec("CREATE TRIGGER sonda_fail BEFORE INSERT ON attachment_artifacts BEGIN SELECT RAISE(ABORT,'injetado'); END")
 let error:any;try{await receberConteudo(SID,CID,u.uploadId,Readable.from([Buffer.from('AAA')]))}catch(e){error=e}
 getDatabase().exec('DROP TRIGGER sonda_fail')
 await reconciliarIdentidade(SID,CID)
 const row=obterUpload(SID,CID,u.uploadId)!,artifact=obterArtigo(u.artifactId)
 record('H9',{error:String(error),row,artifact:artifact??null})
 expect(row.state==='pronto'&&!artifact).toBe(false)
})
it('H10: junction em pai de referencia nao pode escapar da raiz',async()=>{
 const ws=join(base,'ws'),outside=join(base,'externo');mkdirSync(ws);mkdirSync(outside);writeFileSync(join(outside,'a.txt'),'SINTETICO')
 symlinkSync(outside,join(ws,'atalho'),'junction')
 let error:any,result:any;try{result=await registrarReferencia({sessionId:SID,chatId:CID,workspaceRoot:ws,sourcePath:'atalho/a.txt'})}catch(e){error=e}
 record('H10',{error:String(error),result});expect(error).toBeDefined()
})
it('H11: falha no segundo arquivo da landing permite retentar o primeiro pronto',async()=>{
 const client=await import('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/anexosClient')
 const {prepararAnexosDaLanding}=await import('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/enviarComAnexos')
 const {guardarArquivoVivo}=await import('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/arquivosVivos')
 const a=crypto.randomUUID(),b=crypto.randomUUID();let failed=false
 guardarArquivoVivo(a,new File(['AAA'],'primeiro.bin'));guardarArquivoVivo(b,new File(['BBB'],'segundo.bin'))
 const receipt=(id:string,name:string,state:string)=>({uploadId:id,artifactId:id,name,bytes:3,sha256:sha('AAA'),state,mode:'copy' as const,scope:'chat' as const,errorCode:null})
 vi.spyOn(client,'admitirAnexo').mockImplementation(async e=>receipt(e.uploadId,e.name,'admitido'))
 vi.spyOn(client,'enviarConteudoAnexo').mockImplementation(async(_s,_c,id,file)=>{if(id===b&&!failed){failed=true;throw new Error('falha sintetica do segundo')}return receipt(id,file.name,'pronto')})
 const input={sessionId:SID,chatId:CID,texto:'',workspaceRoot:null,anexos:[{id:a,name:'primeiro.bin',kind:'local' as const,uploadId:a,estado:'selecionado' as const},{id:b,name:'segundo.bin',kind:'local' as const,uploadId:b,estado:'selecionado' as const}]}
 let initial:any,retry:any;try{await prepararAnexosDaLanding(input)}catch(e){initial=e}
 try{await prepararAnexosDaLanding(input)}catch(e){retry=e}
 record('H11',{initial:String(initial),retry:String(retry)});expect(retry).toBeUndefined()
})
it('H12: admissoes paralelas respeitam a concorrencia configurada',async()=>{
 const {uploadsAtivos}=await import('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/attachments/catalogo')
 const results=await Promise.allSettled([admit('a.bin'),admit('b.bin'),admit('c.bin')])
 const active=uploadsAtivos();record('H12',{fulfilled:results.filter(r=>r.status==='fulfilled').length,active:active.length})
 expect(active.length).toBeLessThanOrEqual(2)
})
