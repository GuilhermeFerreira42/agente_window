import {randomUUID} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
import {getDatabase,resetDatabase} from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/database'
import {pendingWriteIntent,registerWriteIntent} from '../../revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/server/session-persistence/writeIntents'
if(!process.env.AGENTE_WINDOW_TEST_HOME)throw Error('perfil obrigatório')
const db=getDatabase();db.exec('CREATE TABLE session_write_intents(session_id TEXT PRIMARY KEY REFERENCES sessions(id),marker TEXT)')
pendingWriteIntent('nenhuma')
const mutationId=randomUUID();let duplicateAccepted=false
for(let i=0;i<2;i++){
 const id=randomUUID(),meta={id,persistenceRevision:1,chats:[]}
 registerWriteIntent({sessionId:id,mutationId,criacao:true,baseRevision:0,nextRevision:1,targetPath:process.env.AGENTE_WINDOW_TEST_HOME+'/'+id+'.jsonl',stagedPath:process.env.AGENTE_WINDOW_TEST_HOME+'/'+id+'.tmp',oldDigest:null,newDigest:'fixture',record:{id,slug:id,title:'fixture',workspacePath:process.env.AGENTE_WINDOW_TEST_HOME,worktreePath:null,messageCount:0,createdAt:1,updatedAt:1,sessionJson:JSON.stringify(meta)},planos:[],checkpointCleanup:null,receipt:{sessionId:id,mutationId,revision:1,digest:'fixture',creationId:mutationId,creationDigest:'fixture',creationRevision:1}})
 if(i===1)duplicateAccepted=true
}
const result={indexes:db.prepare('PRAGMA index_list(session_write_intents)').all(),rowsWithSameMutation:db.prepare('SELECT count(*) n FROM session_write_intents WHERE mutation_id=?').get(mutationId),duplicateAccepted}
await writeFile(process.env.PB_REVIEW_OUT!,JSON.stringify(result,null,2));console.log(JSON.stringify(result));resetDatabase()
