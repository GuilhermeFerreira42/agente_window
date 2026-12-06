import Database from 'better-sqlite3'
import {mkdirSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {it,expect,vi} from 'vitest'
import {getDatabase,resetDatabase} from '../../agente_window/platform/apps/workbench-v2/src/server/session-persistence/database'
it('C1 sonda independente migra catálogo anterior com grants existentes sem redirecionar FK',()=>{
 resetDatabase()
 const profile=mkdtempSync(join(process.env.AGENTE_WINDOW_TEST_HOME!,'c1-fk-'))
 vi.stubEnv('AGENTE_WINDOW_DATA_DIR',profile)
 mkdirSync(profile,{recursive:true})
 const db=new Database(join(profile,'agente_window.db'))
 db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE sessions(id TEXT PRIMARY KEY,slug TEXT NOT NULL,title TEXT NOT NULL,workspace_path TEXT NOT NULL,worktree_path TEXT,message_count INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,session_json TEXT NOT NULL);
 INSERT INTO sessions VALUES('legado','legado','Legado','C:/fixture',NULL,0,1,1,'{"id":"legado","workspacePath":"C:/fixture","chats":[]}');
 CREATE TABLE session_tool_grants(session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,tool_id TEXT NOT NULL,granted_at INTEGER NOT NULL,PRIMARY KEY(session_id,tool_id));
 INSERT INTO session_tool_grants VALUES('legado','ler',1);`)
 db.close()
 const current=getDatabase()
 const references=current.prepare('PRAGMA foreign_key_list(session_tool_grants)').all() as any[]
 let insertError='';try{current.prepare('INSERT INTO session_tool_grants VALUES(?,?,?)').run('legado','escrever',2)}catch(e){insertError=String(e)}
 console.log(JSON.stringify({references,insertError,foreignKeyCheck:current.prepare('PRAGMA foreign_key_check').all()}))
 expect(current.prepare('SELECT count(*) n FROM session_tool_grants').get()).toEqual({n:1})
 expect(references[0].table,'FK deve continuar apontando para sessions').toBe('sessions')
 expect(current.prepare('PRAGMA foreign_key_check').all()).toEqual([])
 expect(()=>current.prepare('INSERT INTO session_tool_grants VALUES(?,?,?)').run('legado','escrever',2)).not.toThrow()
 resetDatabase();vi.unstubAllEnvs()
})
