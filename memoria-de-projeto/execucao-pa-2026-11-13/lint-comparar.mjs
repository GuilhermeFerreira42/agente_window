import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
const repo='C:/Users/Usuario/Desktop/arena/agente_window';
const output=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1'));
const prefix='platform/apps/workbench-v2/';
const git=(...args)=>execFileSync('git',args,{cwd:repo,encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
const files=[...new Set([...git('diff','--name-only'),...git('ls-files','--others','--exclude-standard')])].filter(f=>f.startsWith(prefix+'src/')&&/\.tsx?$/.test(f)).map(f=>f.slice(prefix.length));
function lint(root,label){
 const selected=files.filter(f=>fs.existsSync(path.join(root,f)));
 const result=spawnSync(process.execPath,[repo+'/platform/node_modules/eslint/bin/eslint.js',...selected,'--format','json'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true});
 if(result.error)throw result.error;
 const parsed=JSON.parse(result.stdout);fs.writeFileSync(output+'/'+label+'.json',JSON.stringify(parsed,null,2));return parsed;
}
const current=lint(repo+'/'+prefix,'lint-final-atual'),baseline=lint(output+'/base-6753cb6/'+prefix,'lint-final-base');
const normalize=rows=>rows.flatMap(f=>f.messages.map(m=>({file:f.filePath.replaceAll('\\','/').split('/src/').at(-1),rule:m.ruleId,message:m.message,line:m.line,severity:m.severity})));
const a=normalize(current),b=normalize(baseline),remaining=[...b];
const added=a.filter(m=>{const i=remaining.findIndex(old=>old.file===m.file&&old.rule===m.rule&&old.message===m.message);if(i<0)return true;remaining.splice(i,1);return false});
const result={files,new:added,resolved:remaining,current:a.length,baseline:b.length};
fs.writeFileSync(output+'/lint-comparacao-final.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
