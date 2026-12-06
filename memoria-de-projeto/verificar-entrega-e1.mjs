// Verificação operacional estática; não executa testes/builds ou código do produto.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const base = 'C:/Users/Usuario/Desktop/arena';
const home = path.join(base, 'memoria-de-projeto');
const produto = path.join(base, 'agente_window');
const expectedHead = '6753cb6d015ce37d6b660a40200a12051a928d5b';
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const e0 = JSON.parse(fs.readFileSync(path.join(home, 'MANIFESTO_E0.json'), 'utf8'));
const canonicos = e0.canonicos.map(e => {
  const file = path.join(produto, 'docs', e.name);
  const atual = sha(file);
  if (atual !== e.sha256) throw new Error('Canônico alterado: ' + e.name);
  return { path: file, sha256: atual };
});
const codigoE0 = e0.evidencias.filter(e => e.repo === 'agente_window');
for (const e of codigoE0) if (sha(e.local) !== e.sha256) throw new Error('Fonte E0 mudou: ' + e.id);
const git = (...args) => execFileSync('git', ['-C', produto, ...args], { encoding:'utf8' }).trim();
const head = git('rev-parse', 'HEAD');
const status = git('status', '--porcelain');
if (head !== expectedHead || status) throw new Error('Base/árvore Git divergente');

const sources = [
  ['P07','platform/apps/workbench-v2/src/server/session-persistence/agirContext.ts'],
  ['P08','platform/apps/workbench-v2/src/server/session-persistence/database.ts'],
  ['P09a','platform/apps/workbench-v2/src/server/session-persistence/paths.ts'],
  ['P09b','platform/apps/workbench-v2/src/server/session-persistence/workspaces.ts'],
  ['P10','platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/server/repo.ts'],
].map(([id, p]) => ({ id, path:path.join(produto,p), sha256:sha(path.join(produto,p)) }));
const qwenPath = path.join(home,'e0-fontes/qwen-code/packages/core/src/utils/atomicFileWrite.ts');
sources.push({ id:'QW-extra-atomic', path:qwenPath, sha256:sha(qwenPath),
  commit:e0.repos['qwen-code'].commit,
  url:'https://github.com/QwenLM/qwen-code/blob/70a487be84b2a14daae21b9c2369b0ad243646dd/packages/core/src/utils/atomicFileWrite.ts#L60' });

const docs = ['COMPARACAO_E0_COMPLEMENTAR.md','ESPECIFICACAO_E1_CANDIDATA.md','COMECE_AQUI.md',
  'ESTADO_ATUAL.md','CONSOLIDACAO_OPERACIONAL.md'];
let localLinks = 0;
for (const name of docs) {
  const file = path.join(home,name);
  const text = fs.readFileSync(file,'utf8');
  if ((text.match(/^```/gm)||[]).length % 2) throw new Error('Fence Markdown aberta: ' + name);
  for (const m of text.matchAll(/\]\((?:<([^>]+)>|([^\s)]+))\)/g)) {
    let link = m[1] || m[2];
    if (/^https?:\/\//.test(link) || link.startsWith('#')) continue;
    link = link.replace(/#.*$/,'').replace(/:\d+$/,'');
    const target = path.isAbsolute(link) ? link : path.resolve(home,link);
    if (target === path.join(home,'MANIFESTO_E1.json')) continue; // escrito ao final
    if (!fs.existsSync(target)) throw new Error('Link local ausente: ' + name + ' -> ' + link);
    localLinks++;
  }
}
const spec = fs.readFileSync(path.join(home,docs[1]),'utf8');
for (let n=1;n<=21;n++) if (!spec.includes('T'+String(n).padStart(2,'0'))) throw new Error('Critério de teste ausente');
for (let n=1;n<=5;n++) if (!spec.includes('A'+n)) throw new Error('Decisão de aceite ausente');
const comparison = fs.readFileSync(path.join(home,docs[0]),'utf8');
for (let n=1;n<=28;n++) if (!comparison.includes('C'+String(n).padStart(2,'0'))) throw new Error('Diferença ausente');
const consolidacao = JSON.parse(fs.readFileSync(path.join(home,'VERIFICACAO_CONSOLIDACAO.json'),'utf8'));
if (!consolidacao.allSha256Match || !consolidacao.oldPathIsJunctionToDestination) throw new Error('Consolidação não confirmada');
if (sha(path.join(home,'MANIFESTO_CONSOLIDACAO.json')) !== consolidacao.manifestSha256) throw new Error('Manifesto de consolidação mudou');
const inputs = [path.join(home,'RELATORIO_INVESTIGACAO_E0.md'),
  'C:/Users/Usuario/.codex/attachments/92ff0b39-e1a2-4136-9c61-3931b2076b41/Texto colado.txt',
  path.join(base,'SKILL(memoria-de-projeto).md'),
  path.join(home,'RELATORIO_E0_EXTENSIBILIDADE_AGENT_WINDOW.md')];
const result = { schema:1, verifiedAt:new Date().toISOString(), tipo:'Especificacao candidata; verificacao estatica',
  produto:{head,branch:git('branch','--show-current'),arvoreLimpa:true},
  testesProdutoExecutados:false,buildExecutado:false,homologacaoE1:false,
  canonicos, fontesCodigoE0Conferidas:codigoE0.length, fontesAdicionais:sources,
  entradas:inputs.map(p => ({path:p,sha256:sha(p)})),
  artefatos:[...docs,'verificar-entrega-e1.mjs','verificar-consolidacao.mjs','VERIFICACAO_CONSOLIDACAO.json'].map(n => {
    const p = path.join(home,n); return {path:p,bytes:fs.statSync(p).size,sha256:sha(p)};
  }),
  verificacaoDocumental:{linksLocaisConferidos:localLinks,matrizComparacao:28,criteriosTeste:21,escolhasProprietario:5},
  consolidacao, proximaAcao:'Aguardar aprovacao expressa; nao implementar ou alterar canonicos' };
fs.writeFileSync(path.join(home,'MANIFESTO_E1.json'), JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({head,arvoreLimpa:true,canonicosConferidos:canonicos.length,codigoE0Conferido:codigoE0.length,
  linksLocaisConferidos:localLinks,arquivosOperacionaisPreservados:consolidacao.files,
  comparacoes:28,criteriosTeste:21,escolhasProprietario:5,manifesto:path.join(home,'MANIFESTO_E1.json')}));
