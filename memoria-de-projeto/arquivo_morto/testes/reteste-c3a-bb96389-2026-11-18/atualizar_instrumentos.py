from pathlib import Path
P=Path(__file__).resolve().parent
old=P.parent/'revisao-c3a-2026-11-18'
s=(old/'sondas.portaveis.test.ts.template').read_text(encoding='utf-8')
before="sessionJson:JSON.stringify({id:SID,chats:[{id:CID,messages:[]}]})"
after="sessionJson:JSON.stringify({id:SID,workspacePath:null,worktreePath:null,chats:[{id:CID,messages:[]}]})"
assert s.count(before)==1;s=s.replace(before,after)
before=""" const result=await executarLimpezaDelecao(SID,false)
 record('H3',{state:result.cleanupState,remaining:existsSync(u.finalPath!),artifact:obterArtigo(u.artifactId!),pending:planosPendentes(SID)})
 expect(result.cleanupState).not.toBe('concluido')
 expect(obterArtigo(u.artifactId!)).toBeDefined()"""
after=""" let error:any;try{await executarLimpezaDelecao(SID,false)}catch(e){error=e}
 record('H3',{error:String(error),remaining:existsSync(u.finalPath!),artifact:obterArtigo(u.artifactId!),pending:planosPendentes(SID)})
 expect(error).toMatchObject({status:503,code:'session_cleanup_pending'})
 expect(existsSync(u.finalPath!)).toBe(true)
 expect(obterArtigo(u.artifactId!)).toBeDefined()"""
assert s.count(before)==1;s=s.replace(before,after)
before=""" const r=await publicarPreparado(SID,CID,u.uploadId);const path=obterUpload(SID,CID,u.uploadId)!.finalPath!
 record('H4',{receipt:r,actual:readFileSync(path,'utf8'),actualHash:sha(readFileSync(path))})
 expect(sha(readFileSync(path))).toBe(r.sha256)"""
after=""" let error:any;try{await publicarPreparado(SID,CID,u.uploadId)}catch(e){error=e}
 record('H4',{error:String(error),actualStage:readFileSync(linha.stagePath!,'utf8'),row:obterUpload(SID,CID,u.uploadId)})
 expect(error).toMatchObject({status:409,code:'integrity_mismatch'})
 expect(obterArtigo(u.artifactId)).toBeUndefined()
 expect(readFileSync(linha.stagePath!,'utf8')).toBe('BBB')"""
assert s.count(before)==1;s=s.replace(before,after)
(P/'sondas13_v2.test.ts.template').write_text('// Instrumento v2: fixture C-1 completa e rejeicoes corretas de H3/H4; expectativas de seguranca preservadas.\n'+s,encoding='utf-8')
runner=(old/'executar_sondas.py').read_text(encoding='utf-8')
(P/'executar_sondas_13_v2.py').write_text(runner.replace('sondas.portaveis.test.ts.template','sondas13_v2.test.ts.template'),encoding='utf-8')
new=(P/'sondas-novas.test.ts').read_text(encoding='utf-8').replace('C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2','__APP__')
(P/'sondas_novas.test.ts.template').write_text(new,encoding='utf-8')
(P/'executar_sondas_novas.py').write_text(runner.replace('sondas.portaveis.test.ts.template','sondas_novas.test.ts.template'),encoding='utf-8')
print('Instrumentos versionados; originais e produto preservados.')
