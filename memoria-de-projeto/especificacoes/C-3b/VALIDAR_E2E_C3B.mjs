#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^﻿/,''));
const args={};
function fail(s){throw new Error(s);}
try {
 for(let i=2;i<process.argv.length;i+=2){const key=process.argv[i];if(!['--repo','--out'].includes(key)||!process.argv[i+1]||args[key])fail('Uso: --repo ABS --out ABS_NOVO');args[key]=process.argv[i+1];}
 if(!args['--repo']||!args['--out']||!Object.values(args).every(path.isAbsolute))fail('Repo e saída devem ser absolutos.');
 const repo=fs.realpathSync(args['--repo']),out=path.resolve(args['--out']),app=path.join(repo,'platform/apps/workbench-v2');
 const realOut=path.join(fs.realpathSync(path.dirname(out)),path.basename(out));
 const require=createRequire(import.meta.url),policy=require(path.join(repo,'platform/scripts/test-home-policy.cjs'));
 const profile=path.join(realOut,'perfil');
 if(policy.profileRootProblem(profile,repo))fail('Perfil/saída recusados: usar caminho novo fora do checkout e de segmentos ignorados.');
 if(fs.existsSync(realOut))fail('Saída já existe; não será apagada.');
 if(process.versions.node!==read(path.join(repo,'platform/runtime.json')).nodeVersion)fail('Runtime incorreto.');
 const plan=read(path.join(dir,'PLANO_DE_VALIDACAO.json'));
 if(!fs.existsSync(path.join(app,plan.e2eSpec)))fail('Spec C-3b ausente: não há execução ou teste verde.');
 const cli=path.join(repo,'platform/node_modules/@playwright/test/cli.js');
 if(!fs.existsSync(cli))fail('Dependências Playwright ausentes.');
 fs.mkdirSync(realOut);fs.mkdirSync(profile);const data=path.join(profile,'.agente_window');fs.mkdirSync(data);
 const env={...process.env};
 for(const key of Object.keys(env))if(/AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_/i.test(key)||key==='NODE_OPTIONS')delete env[key];
 Object.assign(env,{AGENTE_WINDOW_TEST_HOME:profile,AGENTE_WINDOW_DATA_DIR:data,AGENTE_WINDOW_PROVIDERS_PATH:path.join(data,'providers.json'),AGENTE_WINDOW_SETTINGS_PATH:path.join(data,'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH:path.join(data,'personalizacoes.json'),TEMP:profile,TMP:profile,TMPDIR:profile,NODE_OPTIONS:'--require='+JSON.stringify(path.join(repo,'platform/scripts/test-profile.cjs').split(path.sep).join('/')),PLAYWRIGHT_JSON_OUTPUT_NAME:path.join(realOut,'playwright.json'),PLAYWRIGHT_BASE_URL:'http://127.0.0.1:'+plan.port});
 const log=fs.openSync(path.join(realOut,'playwright.log'),'wx');
 let r;try{r=spawnSync(process.execPath,[cli,'test',plan.e2eSpec,'--workers=1','--retries=0','--reporter=json','--output='+path.join(realOut,'resultados')],{cwd:app,env,shell:false,stdio:['ignore',log,log],timeout:30*60*1000});}finally{fs.closeSync(log);}
 const reportPath=path.join(realOut,'playwright.json');
 if(r.error||r.signal||!fs.existsSync(reportPath))fail('E2E interrompido/sem relatório.');
 const report=read(reportPath),tests=[];
 function visit(s,prefix=[]){for(const spec of s.specs??[])for(const t of spec.tests??[])tests.push({name:[...prefix,s.title,spec.title].filter(Boolean).join(' '),...t});for(const child of s.suites??[])visit(child,[...prefix,s.title].filter(Boolean));}
 for(const s of report.suites??[])visit(s);
 const passed=tests.filter(t=>t.status==='expected'&&t.results?.length===1&&t.results[0].status==='passed').map(t=>t.name);
 const missing=plan.requiredJourneys.filter(id=>!passed.some(n=>n.split(/[^A-Za-z0-9_-]+/).includes(id)));
 const meta={head:spawnSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).stdout?.trim(),platform:process.platform,node:process.versions.node,exit:r.status,stats:report.stats,missingJourneys:missing,passedTests:passed,date:new Date().toISOString()};
 fs.writeFileSync(path.join(realOut,'execucao.json'),JSON.stringify(meta,null,2)+String.fromCharCode(10));
 if(r.status!==0||report.errors?.length||missing.length||tests.length===0||passed.length!==tests.length||report.stats?.skipped||report.stats?.flaky||report.stats?.unexpected)fail('E2E reprovado: falha, skip, retry ou jornada ausente.');
 console.log('E2E completo: '+passed.length+' testes passados. Verificação humana/semântica dos asserts continua obrigatória.');
}catch(e){console.error('C3B E2E: '+e.message);process.exitCode=1;}
