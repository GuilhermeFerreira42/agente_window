import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const arena='C:/Users/Usuario/Desktop/arena';
const repo=arena+'/agente_window';
const home=arena+'/memoria-de-projeto/replanejamento-2026-11-13';
const src='platform/apps/workbench-v2/src/';
const casa=src+'bairros/2-inteligencia/casas/';
const entries=[
 ['P01',src+'services/sessions/sessionsClient.ts','async function sendSession','Cliente: revisões, conflitos, PUT/DELETE'],
 ['P02',src+'services/sessions/useSessionPersistence.ts','const recordFailure','Autosave, bloqueio e recuperação'],
 ['P03',src+'services/sessions/sessionRecovery.ts','const RECOVERY_KEY','Cópia local e restauração de não salvos'],
 ['P04',src+'services/sessions/SessionPersistenceNotice.tsx','export function','Avisos em inglês e único caminho de recuperação'],
 ['P05',src+'server/session-persistence/index.ts','async function saveSession','Fila e persistência catálogo/JSONL'],
 ['P06',src+'server/session-persistence/transcripts.ts','export async function readTranscript','Writer coordenado e leitura de JSONL'],
 ['P07',src+'server/session-persistence/database.ts','export function getDatabase','SQLite existente, sessões/grants'],
 ['P08',src+'server/session-persistence/paths.ts','export function getAppDir','Diretório real de dados'],
 ['P09',src+'server/session-persistence/workspaces.ts','export async function validateWorkspace','Pastas recentes, realpath e seletor Windows'],
 ['P10',src+'server/session-persistence/worktrees.ts','export async function removeWorktree','Remoção de worktree gerenciado, distinto da pasta do usuário'],
 ['P11',src+'App.tsx','void loadPersistedSessions','Hidratação e erro somente no console'],
 ['P12',src+'App.tsx','const handleDelete =','Exclusão no frontend e autosave concorrente'],
 ['P13',src+'App.tsx',"notify('Seletor de modo (mock)')",'Wiring demonstrativo da tela inicial'],
 ['P14',src+'components/SessionLanding.tsx','export function SessionLanding','Tela inicial e envio que limpa texto sem aguardar resultado'],
 ['P15',src+'components/ChatInput.tsx','function createLocalAttachment','Composer: catálogo real, metadados de anexos e expansão'],
 ['P16',src+'types.ts','export interface Session','Tipos de sessão e Attachment sem conteúdo/handle'],
 ['P17',casa+'provedores/server/providersRepo.ts','export function estadoParaTela','Catálogo de pares habilitados e revalidação de alvo'],
 ['P18',src+'server/session-persistence/chatAlvo.ts','export async function obterAlvoDeConversa','Seleção exata Auto/explicita no backend'],
 ['P19',src+'server/session-persistence/agirContext.ts','export function resolverContextoAgir','Exigência atual de raiz e contexto server-side'],
 ['P20',casa+'agir/server/rotas.ts','async function tratarAgir(','Run, ferramentas, modos, permissões e cancelamento'],
 ['P21',casa+'config/contract.ts','export interface ConfigAgente','Teto e autoScroll globais'],
 ['P22',casa+'config/server/repo.ts','export async function','Persistência settings.json existente'],
 ['P23',casa+'config/ui/ConfigView.tsx','export function ConfigView','Rascunho e salvar da Config atual'],
 ['P24',casa+'config/server/rotas.ts','const','Rotas Config existentes'],
 ['P25',casa+'personalizacoes/ui/PersonalizationsModal.tsx','export function','Modal atual: portal, maximizar, inert e foco'],
 ['P26',casa+'personalizacoes/ui/PersonalizacoesView.tsx','export function','Tela funcional parcial de Personalizações'],
 ['P27',casa+'personalizacoes/ui/sections.ts','export const','Categorias reais/indisponíveis'],
 ['P28',src+'components/Titlebar.tsx','const runAccountAction','Menu de conta com identidade fictícia e entradas reais'],
 ['P29',src+'domain/customView.ts','export type CustomViewId','Estado de rota/visibilidade a preservar no modal'],
 ['P30',src+'domain/projecaoTranscript.ts','export function projetarMensagemPersistida','Projeção segura: anexos só como metadados'],
 ['P31',casa+'agir/server/agir.ts','export interface OpcoesAgir','Loop existente e guarda antes de executor'],
 ['P32',casa+'conversa/server/rotas.ts','export async function tratarRotasConversa','Canal de conversa existente, sem executor de disco'],
 ['P33',src+'styles/app.css','.session-landing-textarea','Estilos atuais de altura da landing'],
 ['P34',src+'components/TopBar/WorkspaceSwitcher.tsx','export function','Seletor que permite trocar pasta atual'],
 ['MM01',casa+'provedores/descritores/nativos.ts','export const openai','Oito provedores e seus quatro protocolos atuais'],
 ['MM02',casa+'conversa/contract.ts','export interface MensagemChat','Contrato de mensagem atual orientado a texto'],
 ['MM03',casa+'conversa/server/requisicao.ts','export function montarPedido','Rotas e representações atuais por protocolo'],
 ['MM04',casa+'conversa/server/conversar.ts','export function extrairTexto','Extração textual descarta partes não textuais'],
 ['MM05',casa+'agir/server/dialogo.ts','export function traduzirHistorico','Histórico texto/tools no loop existente'],
 ['MM06',casa+'agir/server/vizinho.ts','export class ErroVizinho','Transporte e decoder do caminho Agir a evoluir'],
 ['MM07',src+'domain/capacidadeContexto.ts','export interface CapacidadeContexto','Capacidade de contexto atual não declara modalidades'],
 ['MM08',casa+'provedores/server/capacidades.ts','export async function descobrirCapacidade','Discovery atual de limites e destinos de pool'],
 ['MM09',src+'components/ChatPanel.tsx','<ReactMarkdown','Markdown e chips não equivalem a artefato durável'],
 ['MM10',src+'components/ImagePreview.tsx','export function ImagePreview','Preview existente e limite de reaproveitamento'],
 ['MM11',src+'__tests__/iconLabels.test.ts','ImagePreview','Regressão de ícones versus conteúdo de imagem'],
];
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sources=entries.map(([id,p,needle,meaning])=>{
 const absolute=repo+'/'+p;const text=fs.readFileSync(absolute,'utf8');
 const at=text.indexOf(needle);if(at<0)throw new Error('Âncora não encontrada: '+id+' '+needle);
 return{id,path:absolute,line:text.slice(0,at).split('\n').length,sha256:hash(absolute),meaning};
});
const extPaths={
 'newChatWidget.ts':'src/vs/workbench/contrib/sessions/browser/chat/newChatWidget.ts',
 'newChatComposerInput.ts':'src/vs/workbench/contrib/sessions/browser/chat/newChatComposerInput.ts',
 'newChatModelPicker.ts':'src/vs/workbench/contrib/sessions/browser/chat/newChatModelPicker.ts',
 'sharedChatInputComposer.ts':'src/vs/workbench/contrib/sessions/browser/chat/sharedChatInputComposer.ts',
 'sharedChatInputComposer.css':'src/vs/workbench/contrib/sessions/browser/chat/media/sharedChatInputComposer.css',
 'modelPicker.ts':'src/vs/sessions/contrib/chat/browser/modelPicker.ts',
 'newSessionFolderQuickPickAction.ts':'src/vs/sessions/contrib/chat/browser/newSessionFolderQuickPickAction.ts',
};
const reference=Object.entries(extPaths).map(([name,p],i)=>({id:'V'+String(i+1).padStart(2,'0'),path:home+'/fontes-vscode-1.146/'+name,
 sha256:hash(home+'/fontes-vscode-1.146/'+name),commit:'69047191fc427f2f92828279aae1d90d8eeda7ab',
 url:'https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/'+p}));
const e0=JSON.parse(fs.readFileSync(arena+'/memoria-de-projeto/MANIFESTO_E0.json','utf8'));
const canonical=e0.canonicos.map(e=>{
 const p=repo+'/docs/'+e.name;const atual=hash(p);if(atual!==e.sha256)throw new Error('Canônico mudou: '+e.name);
 return{path:p,sha256:atual,mesmaVersaoDaLeituraIntegralE0:true};
});
const git=(...a)=>execFileSync('git',['-C',repo,...a],{encoding:'utf8'}).trim();
if(git('status','--porcelain'))throw new Error('Árvore do produto alterada');
const media=['C:/Users/Usuario/AppData/Local/Temp/codex-clipboard-e73df118-8c04-4deb-a69b-83e66c6ad5e8.png',
 'C:/Users/Usuario/Videos/Record_2026_11_13_09_44_22_228.mp4','C:/Users/Usuario/Videos/Record_2026_11_13_08_15_12_503.mp4'].map(p=>({path:p,sha256:hash(p),bytes:fs.statSync(p).size}));
const docs=fs.readdirSync(home).filter(n=>n.endsWith('.md')).map(n=>({path:home+'/'+n,sha256:hash(home+'/'+n)}));
const previous=JSON.parse(fs.readFileSync(arena+'/memoria-de-projeto/MANIFESTO_E1.json','utf8'));
const preserved=[];
for(const name of ['COMPARACAO_E0_COMPLEMENTAR.md','ESPECIFICACAO_E1_CANDIDATA.md']){
 const p=arena+'/memoria-de-projeto/'+name;
 const expected=previous.artefatos.find(e=>e.path.replaceAll('\\','/')===p);
 if(!expected||hash(p)!==expected.sha256)throw new Error('Entrega E1 anterior mudou: '+name);
 preserved.push({path:p,sha256:expected.sha256});
}
for(const [name,snapshot] of [['ESTADO_ATUAL.md','ESTADO_E1_ENTREGA_2026-11-12.md'],['COMECE_AQUI.md','COMECE_AQUI_E1_ENTREGA_2026-11-12.md']]){
 const oldPath=arena+'/memoria-de-projeto/'+name;
 const p=arena+'/memoria-de-projeto/'+snapshot;
 const expected=previous.artefatos.find(e=>e.path.replaceAll('\\','/')===oldPath);
 if(!expected||hash(p)!==expected.sha256)throw new Error('Retrato operacional E1 não coincide: '+snapshot);
 preserved.push({path:p,sha256:expected.sha256});
}
let links=0;
for(const doc of docs){
 const text=fs.readFileSync(doc.path,'utf8');
 if((text.match(/^```/gm)||[]).length%2)throw new Error('Fence aberta: '+doc.path);
 for(const m of text.matchAll(/\]\((?:<([^>]+)>|([^\s)]+))\)/g)){
  let p=m[1]||m[2];if(/^https?:\/\//.test(p)||p.startsWith('#'))continue;
  p=p.replace(/#.*$/,'').replace(/:\d+$/,'');
  const absolute=path.isAbsolute(p)?p:path.resolve(path.dirname(doc.path),p);
  if(!fs.existsSync(absolute))throw new Error('Link local ausente: '+p+' em '+doc.path);
  links++;
 }
}
const request='C:/Users/Usuario/.codex/attachments/613d5f39-f283-4e54-a33a-fa96fb409fb4/Texto colado.txt';
const ownState=['COMECE_AQUI.md','ESTADO_ATUAL.md'].map(n=>({path:arena+'/memoria-de-projeto/'+n,sha256:hash(arena+'/memoria-de-projeto/'+n)}));
const officialSources=[
 'https://developers.openai.com/api/docs/guides/images-vision',
 'https://developers.openai.com/api/docs/guides/file-inputs',
 'https://developers.openai.com/api/docs/guides/audio-chat-completions',
 'https://developers.openai.com/api/docs/guides/image-generation',
 'https://developers.openai.com/api/docs/guides/video-generation',
 'https://platform.claude.com/docs/en/build-with-claude/vision',
 'https://platform.claude.com/docs/en/build-with-claude/pdf-support',
 'https://ai.google.dev/gemini-api/docs/video-understanding',
 'https://ai.google.dev/gemini-api/docs/audio',
 'https://ai.google.dev/gemini-api/docs/image-generation',
 'https://ai.google.dev/gemini-api/docs/speech-generation',
 'https://ai.google.dev/gemini-api/docs/video',
 'https://docs.ollama.com/capabilities/vision',
 'https://docs.api.nvidia.com/nim/reference/multimodal-apis',
 'https://openrouter.ai/docs/guides/overview/multimodal/overview',
 'https://api-docs.deepseek.com/api/create-chat-completion/',
].map(url=>({url,consultadoEm:'2026-11-13',metodo:'Pagina oficial aberta e passagens pertinentes consultadas; capacidade documental, nao prova de conta/deployment'}));
const archive=home+'/historico-pre-aprovacao-G1-G2';
const oldManifest=JSON.parse(fs.readFileSync(archive+'/MANIFESTO_REPLANEJAMENTO.json','utf8'));
const archiveCheck=oldManifest.artefatos.map(e=>{
 const p=archive+'/'+path.basename(e.path);if(hash(p)!==e.sha256)throw new Error('Documento anterior alterado: '+p);
 return{path:p,sha256:e.sha256};
});
const manifest={data:'2026-11-13',revisao:'G1 aprovada com condicoes; G2 multimodal substitui recorte anterior',head:git('rev-parse','HEAD'),branch:git('branch','--show-current'),arvoreLimpa:true,
 metodoCanonicos:'Leitura integral anterior reutilizada pela identidade SHA-256 dos nove canônicos; releitura dirigida nesta rodada. Sem alterações canônicas.',
 fontes:sources,referencias:reference,canonicos:canonical,midias:media,artefatos:docs,
 pedido:{path:request,sha256:hash(request)},entregaE1Preservada:preserved,estadoOperacionalAtual:ownState,linksLocaisConferidos:links,
 fontesOficiaisMultimodais:officialSources,revisaoAnteriorPreservada:archiveCheck,
 testesExecutadosNestaRevisao:0,
 testesRodadaAnterior:{existentesCliente:13,sondasExternas:4,resultado:'aprovados na investigacao anterior, com rede/browser sinteticos; nao homologacao ou causa dos dados pessoais'},
 implementacao:false,dependenciasInstaladas:false,dadosPessoaisMigrados:false};
fs.writeFileSync(home+'/MANIFESTO_REPLANEJAMENTO.json',JSON.stringify(manifest,null,2)+'\n');
let md='# Evidências do replanejamento\n\n13/11/2026 · base `'+manifest.head+'` · análise direcionada; fatos, hipóteses e decisões separados nos entregáveis.\n\n';
md+='Os nove canônicos têm os mesmos hashes da leitura integral registrada na E0. Essa leitura foi reaproveitada e as passagens relevantes relidas; não se afirma uma segunda releitura integral nesta rodada.\n\n';
for(const e of sources)md+='## '+e.id+'\n\n'+e.meaning+'.\n\n[Fonte do produto](<'+e.path+':'+e.line+'>) · SHA-256 `'+e.sha256+'`.\n\n';
for(const e of reference)md+='## '+e.id+'\n\n'+path.basename(e.path)+' · VS Code 1.146.0, commit `'+e.commit+'`.\n\n[Fonte pública fixada]('+e.url+') · [cópia operacional](<'+e.path+'>) · SHA-256 `'+e.sha256+'`.\n\n';
md+='## Fontes oficiais multimodais — revisão G1/G2\n\nPesquisa documental, sem credenciais, inferencia ou prova de deployment. Matriz e limites de cada conclusao em H; paginas mutaveis consultadas em 13/11/2026.\n\n';
for(const e of officialSources)md+='- [Documentacao oficial]('+e.url+')\n';
md+='\n## Mídia e provas anteriores\n\nVídeos originais preservados nos caminhos fornecidos; metadados/hashes no manifesto. Contatos e frames selecionados em `videos/`; transcrição automática local auxiliar. Pedido escrito consolidado prevalece sobre falas exploratórias.\n\n';
md+='Na investigacao anterior: 13 testes existentes em `testes-persistencia-cliente-tmp-isolado.log` e quatro sondas em `sondas-cliente-execucao.log`, fonte `sondas-cliente.test.tsx`. Nesta revisao documental G1/G2: zero novos testes do produto. Logs das tentativas de ambiente malsucedidas preservados. Nenhum servico/dado pessoal/codigo/canonico alterado.\n';
fs.writeFileSync(home+'/EVIDENCIAS_REPLANEJAMENTO.md',md);
console.log(JSON.stringify({head:manifest.head,fontes:sources.length,referencias:reference.length,canonicos:canonical.length,arvoreLimpa:true}));
