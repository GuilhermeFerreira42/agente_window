import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const repo='C:/Users/Usuario/Desktop/arena/agente_window';
const dir=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1'));
const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'});
const files=git('diff','--name-only').trim().split(/\r?\n/).filter(Boolean);
const hash=f=>createHash('sha256').update(fs.readFileSync(path.join(repo,f))).digest('hex');
const canonical=fs.readdirSync(path.join(repo,'docs')).filter(f=>/^0[1-9] .*\.md$/.test(f)).map(f=>'docs/'+f);
const manifest={head:git('rev-parse','HEAD').trim(),branch:git('branch','--show-current').trim(),status:git('status','--short'),files:Object.fromEntries([...files,...canonical].map(f=>[f,hash(f)]))};
if(process.argv.includes('--verify')){
 const original=JSON.parse(fs.readFileSync(path.join(dir,'manifesto-inicial.json'),'utf8'));
 fs.writeFileSync(path.join(dir,'verificacao-final.json'),JSON.stringify({identical:JSON.stringify(original)===JSON.stringify(manifest),current:manifest},null,2));
 console.log('Preservação:',JSON.stringify(original)===JSON.stringify(manifest));
}else{
 fs.writeFileSync(path.join(dir,'manifesto-inicial.json'),JSON.stringify(manifest,null,2));
 fs.writeFileSync(path.join(dir,'implementacao.diff'),git('diff','--no-ext-diff'));
 for(const folder of ['temp','profile','providers','settings','personalizacoes'])fs.mkdirSync(path.join(dir,'ensaio',folder),{recursive:true});
 console.log(manifest.head,files.length,'arquivos modificados capturados');
}
