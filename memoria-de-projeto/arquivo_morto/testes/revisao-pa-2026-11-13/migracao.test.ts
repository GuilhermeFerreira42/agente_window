import {it,expect,vi} from 'vitest'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import Database from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/better-sqlite3/lib/index.js'
it('M01 REGRESSÃO condicional: migração de intent com FK apaga tabela sem recriar',async()=>{
 const dir=mkdtempSync(join(process.env.AGENTE_WINDOW_TEST_HOME!,'migration-fixture-'));
 vi.stubEnv('AGENTE_WINDOW_DATA_DIR',dir);
 const fixture=new Database(join(dir,'agente_window.db'));
 fixture.pragma('foreign_keys = OFF');
 fixture.exec(`CREATE TABLE session_write_intents(session_id TEXT PRIMARY KEY REFERENCES sessions(id),mutation_id TEXT NOT NULL,base_revision INTEGER NOT NULL,next_revision INTEGER NOT NULL,staged_path TEXT NOT NULL,old_digest TEXT,new_digest TEXT NOT NULL,metadata_json TEXT NOT NULL,state TEXT NOT NULL,created_at INTEGER NOT NULL);
 INSERT INTO session_write_intents VALUES('fixture','mutation',1,2,'fixture.tmp','old','new','{}','prepared',1);`);
 expect(fixture.prepare('SELECT count(*) AS n FROM session_write_intents').get()).toEqual({n:1});fixture.close();
 const {getDatabase,getWriteIntent}=await import('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database');
 const db=getDatabase();expect(db.prepare("SELECT name FROM sqlite_master WHERE name='session_write_intents'").get()).toBeUndefined();
 expect(()=>getWriteIntent('fixture')).toThrow('no such table');db.close();vi.unstubAllEnvs();
});
