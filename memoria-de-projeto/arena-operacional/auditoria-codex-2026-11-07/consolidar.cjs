const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const base = __dirname, op = path.dirname(base);
const repo = path.resolve(op, '../agente_window');
const read = name => JSON.parse(fs.readFileSync(path.join(base, 'evidencias', name), 'utf8'));
const integral = read('integral-final.json');
const focal = read('gate-entrega-final.json');
if (!focal.testResults.some(x => x.name.includes('stableEditorSurface')) || focal.numFailedTests) throw Error('Gate final incompleto ou reprovado');
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim();
const counts = d => ({ total: d.numTotalTests, aprovados: d.numPassedTests, reprovados: d.numFailedTests, ignorados: d.numPendingTests, arquivos: d.testResults.length });
for (const d of [integral, focal]) if (d.numTotalTests !== d.numPassedTests + d.numFailedTests + d.numPendingTests) throw Error('Contagem inconsistente');
const failures = integral.testResults.flatMap(f => f.assertionResults.filter(a => a.status === 'failed').map(a => ({ arquivo: f.name.split('workbench-v2/')[1], teste: a.fullName, erro: a.failureMessages[0] })));
const classify = file => /frontier/.test(file) ? 'Separadores Windows: o teste procura server/ e recebe server\\. Falso positivo de fronteira; não se alterou a produção dessas casas.'
  : /gitHost/.test(file) ? 'Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado.'
  : /executorComando|agir.*rotas/.test(file) ? 'Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada.'
  : /worktrees/.test(file) ? 'Git converte LF em CRLF na fixture; comparação de bytes espera LF.'
  : 'Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows.';
const pending = integral.testResults.flatMap(f => f.assertionResults.filter(a => ['pending', 'skipped'].includes(a.status)).map(a => ({ arquivo: f.name.split('workbench-v2/')[1], teste: a.fullName })));
const sondas = ['replay-fluxo2-borda.log','replay-fluxo3.log','replay-fluxo4.log','replay-fluxo5.log','replay-fluxo6-final.log','replay-fluxo7.log','replay-fluxo8.log','replay-fluxo9-completo.log'].map(log => {
  const text = fs.readFileSync(path.join(base, 'evidencias', log), 'utf8');
  if (/^FAIL /m.test(text)) throw Error(`Sonda com falha: ${log}`);
  return { log, verificacoes: text.split(/\r?\n/).filter(x => x.startsWith('PASS ')) };
});
const audit = {
  data: new Date().toISOString(), base: '7ab6a22445450249e82b1bd36f94dde4169e5136', head,
  recomendacao: focal.numFailedTests ? 'NÃO PRONTO: gate focal com falhas.' : 'Candidato para homologação humana dirigida da Fatia 15, com ressalvas explícitas. Não é homologação nem encerramento formal; não avançar no roadmap.',
  integral: counts(integral), focal: counts(focal),
  notaIntegral: 'Rodada Windows iniciada após proteção dos modelos e antes dos últimos ajustes de split, navegação e superfície estável. O último corte está coberto pelo gate focal posterior e pelas sondas reais. Suíte integral NÃO verde.',
  falhas: failures.map(f => ({ ...f, causa: classify(f.arquivo), gravidade: 'média (limitação de cobertura automatizada)', bloqueiaHomologacaoDirigidaF15: false })),
  ignorados: pending, sondas,
  limitacoes: [
    { gravidade: 'média (dívida herdada)', item: 'ESLint ampliado: 20 erros já presentes em App/index no baseline 7ab6a22, comparação independente preservada em lint-baseline-comparison.json. Não há selo de lint global verde.', impede: 'Não impede inspeção dirigida; a dívida permanece explícita e não se remove rollback para satisfazer lint.' },
    { gravidade: 'gate humano', item: 'E15-d: rede de rollback preservada; remoção física depende de autorização expressa do dono.', impede: 'Impede baixa formal de E15-d; não impede o dono de inspecionar/homologar os fluxos.' },
    { gravidade: 'média', item: '36 falhas de fixtures/asserts Windows/POSIX; suíte integral não aprovada.', impede: 'Impede selo de suíte global verde. Não são prova de regressão da Fatia 15; ver todas as falhas abaixo.' },
    { gravidade: 'média', item: '30 testes ignorados existentes: 13 App, 9 TerminalPanel, 1 coverageIntegration, 2 iconLabels, 4 helper Linux, 1 EXDEV.', impede: 'Cobertura incompleta; terminal e cenários POSIX fora desta fatia não recebem homologação por inferência.' },
    { gravidade: 'baixa', item: 'Monaco 0.52.2 pode emitir Canceled no WordHighlighter/Delayer ao trocar rapidamente de modelo/host. Stack preservado em fluxo4-estavel.log; não foi suprimido.', impede: 'Não bloqueia homologação dirigida; texto, dirty e undo passaram. Replay atual de layout passou com errors=[] após superfície estável; preservar ocorrência histórica sem alegar zero pageerror em todas as execuções.' },
    { gravidade: 'limite funcional documentado', item: 'F5 restaura abas/modos e conteúdo salvo. Rascunhos não salvos não são persistidos; salvar antes de recarregar.', impede: 'A decisão de aceitar esse limite permanece com o dono; não é prova de recuperação de texto dirty após F5.' },
    { gravidade: 'fora do escopo comprovado', item: 'Sem provedor/chave real, sem inferência IA, sem validação exaustiva de sites externos, terminal humano ou pacote de produção.', impede: 'Não impede homologação dirigida de abas/Monaco; não constitui aceite dessas capacidades.' },
    { gravidade: 'baixa', item: 'Regressões E2E antigas que exigem a coluna removida permanecem classificadas em QUARENTENA.md; não foram contadas como verdes.', impede: 'RNF15-1 tem registro e cobertura viva, mas não há alegação de suíte E2E legada inteira aprovada.' },
  ],
};
fs.writeFileSync(path.join(base, 'resultado.json'), JSON.stringify(audit, null, 2) + '\n');
const lines = [
  '# Auditoria técnica independente — Fatia 15 / Windows', '',
  `Data: 07/11/2026 · referência: 7ab6a22 · código auditado/corrigido: ${head}`, '',
  audit.recomendacao, '',
  '## Resultado quantitativo', '',
  `- Runtime: Node 26.13.0 / npm 11.20.0; 3/3 testes de runtime. SQLite e PTY carregados. Typecheck final: EXIT 0.`,
  `- Integral Windows: ${integral.numTotalTests} = ${integral.numPassedTests} aprovados + ${integral.numFailedTests} falhas + ${integral.numPendingTests} ignorados, ${integral.testResults.length} arquivos.`,
  `- Gate focal posterior: ${focal.numTotalTests} = ${focal.numPassedTests} aprovados + ${focal.numFailedTests} falhas + ${focal.numPendingTests} ignorados, ${focal.testResults.length} arquivos.`,
  '- E2E sessao_14b_git_smoke: 1/1 em 11 s, Git real apenas na fixture marcada; stage/unstage/discard conferidos no disco.',
  '- As sondas abaixo são procedimentos com asserts no navegador real, não foram somadas ao total de unitários nem tratadas como casos E2E da suíte.', '',
  audit.notaIntegral, '',
  '## Defeitos corrigidos e causas', '',
  '| Correção | Causa comprovada | Prova |', '|---|---|---|',
  '| X sem resposta após reabrir | cleanup adiado do corpo antigo retirava o atendente novo da mesma sessão | regressao-x-antes.log: 1 falha/11 pass; gate focal e fluxo2-ultimo |',
  '| Confirmação indevida em arquivo limpo | pedido externo sempre abria confirmação, sem consultar o bloqueio real do EditorService | limpa-antes.log: 1 falha/21 pass; fechamento limpo real sem dirty |',
  '| Texto perdido em recolher/maximizar/trocar sessão | ciclo React destruía modelos Monaco, enquanto serviço conservava dirty | fluxo4.log vermelho; cache de recursos Monaco por serviço/sessão; fluxo4-estavel e fluxo7 |',
  '| Changes redundante e ausência de X de recolher | comandos herdados do visualizador | removido Changes do menu; X usa controlador existente; Files/Search já ausentes; sidebar/Git preservados |',
  '| Personalizações recebia HTML | guarda da prefeitura não admitia predicado da casa já existente | personalizacoes-antes.log: HTTP 404; GET/POST/PUT passam e tela carrega JSON |',
  '| Fechar divisão descartava segundo dirty | unsplit(true) após salvar só o primeiro | split-multi-antes.log vermelho; 37/37 focais e fluxo6-final |',
  '| Save limpava outro dono ou edição posterior à escrita | limpeza indiscriminada das sessões e fechamento force | snapshot enviado comparado ao modelo, sem force após save; fluxo7 com IO retido e sessões independentes |',
  '| Falha de Ctrl+S secundário sem mensagem | segundo painel chamava onSave sem fluxo de erro do centro | reaproveitado doSave; erro aparece no painel correto, fluxo6-final |', '',
  '| Search sem primeiro arquivo / Changes sem selecionar diff | contexto dependia do DOM e intenção de navegação não chegava ao dono nativo | contrato aditivo, sem emissão na restauração; searchSessionContext/moduleNavigation e replay-fluxo8 |',
  '| Última aba principal ocultava divisão secundária | shell considerava só o grupo principal | centerFrontier/centerFrontierApp e replay-fluxo2-borda |',
  '| Rascunhos Provedores/Config perdidos nas trocas | casas nativas desmontadas ao trocar aba/árvore do layout | portal estável sem cópia de estado, stableEditorSurface e replay-fluxo9-completo |', '',
  'Arquivos principais: EditorArea.tsx; modules/explorer-search/index.ts; ui/attach/CodeEditorPane.tsx e modelResources.ts; ui/center/CenterCodeEditor.tsx e CenterSplitPane.tsx; server/session-persistence/index.ts. Testes relacionados e smoke Git atualizado estão nos commits. Core/server congelados do módulo e terminal não foram modificados.', '',
  '## Requisitos / evidência real', '',
  '- RF15-1: edição, dirty, Ctrl+S, bytes reais, seis combinações de Salvar/Não Salvar/Cancelar, falha de escrita e escrita concorrente.',
  '- RF15-2/3: arquivos/Provedores/Config/Browser no contêiner; alternância e sessões isoladas. Personalizações mantém R-092 (custom view); não se inventou aba contrariando o mapa aprovado.',
  '- RF15-4: ordem de abas, split, URL/viewport Browser e recolhido restauram após F5. Texto não salvo não integra o snapshot.',
  '- RNF15-2: App continua sem estado/gerenciador paralelo de abas. Estado nativo é do hook do shell; grupos/dirty são do EditorService; modelos Monaco são recursos do módulo. Nenhuma importação IA foi adicionada ao Bairro 1.',
  '- RNF15-3: esquerda preservada; RNF15-1: quarentenas mantidas com classificação, sem novos skips. E15-d: sem superfície antiga no DOM em anexo/maximizado; rede física preservada por gate humano.', '',
  '## Sondas executadas', '',
  ...sondas.flatMap(s => [`### ${s.log}`, '', ...s.verificacoes.map(x => '- ' + x.slice(5)), '']),
  '## Falhas da integral — nenhuma omitida', '',
  '| Arquivo / teste | Causa / impacto | Gravidade | Impede homologação dirigida? |', '|---|---|---|---|',
  ...audit.falhas.map(f => `| ${f.arquivo}: ${f.teste.replaceAll('|', '/')} | ${f.causa} | média, cobertura | não; impede declarar suíte global verde |`), '',
  '## Ignorados atuais e reconciliação dos 32 antigos', '',
  'Nenhum skip novo. Os 32 históricos incluíam dois casos exclusivos Windows (Lixeira/Provedores) que executaram nesta máquina; por isso a integral atual tem 30. Os 13 App mesclam superfície obsoleta e capacidades vivas com cobertura substituta/parcial; os 9 TerminalPanel são quarentena de dublê/contrato fora da Fatia 15; coverageIntegration e iconLabels são legado de UI; 4 openat2 são Linux; EXDEV exige outro dispositivo. Não transformar ignorado em aprovado.', '',
  ...pending.map(p => `- ${p.arquivo}: ${p.teste}`), '',
  '## Limitações e gates', '',
  ...audit.limitacoes.map(x => `- **${x.gravidade}:** ${x.item} **Impacto:** ${x.impede}`), '',
  '## Abrir e reproduzir', '',
  '- Inspeção do dono: http://127.0.0.1:5174/ — perfil/fixture próprios, sem automação nessa instância após preparo.',
  '- Auditoria: 5199 — perfil e fixture separados. Não apontar estes testes para dados reais.',
  `- Reiniciar perfis: powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${path.join(base, 'iniciar-perfil.ps1')}" -Perfil inspecao -Porta 5174`,
  `- Evidências completas: ${path.join(base, 'evidencias')}. Scripts fluxo*.mjs estão preservados nesta pasta.`,
  '- Smoke Git exige E2E_WORKSPACE_ROOT externo ao checkout e marcador .agent-window-e2e-fixture com conteúdo disposable; servidor precisa usar a mesma raiz.',
  '- Sem push, sem acesso/alteração do backup original. Conteúdo dos dois scripts .sh preservado; core.filemode=false local evita tratar modos Unix importados como edições Windows.',
];
fs.writeFileSync(path.join(base, 'RELATORIO.md'), lines.join('\n') + '\n');
const d = JSON.parse(fs.readFileSync(path.join(op, 'status.json'), 'utf8'));
if (!d.auditoriaCodex) d.historicoArenaAntesCodex = { gates: d.gates, checkpoint: d.checkpoint, suiteIntegral: d.testes.nestaCopia.suiteIntegral, naoEstaFuncionando: d.naoEstaFuncionando, executor: d.executor };
d.auditoriaCodex = audit;
d.geradoEm = audit.data;
d.executor.pastaOperacional = op;
d.executor.sessao.retomada = 'Ler docs/03 e auditoria-codex-2026-11-07/RELATORIO.md; runtime fixado Windows; iniciar-perfil.ps1 para localhost.';
d.fatiaAtual.condicaoParaCodificar = 'Auditoria técnica executada. Candidato dirigido com ressalvas; dono decide homologação e remoção E15-d separadamente.';
d.naoEstaFuncionando = { itens: audit.limitacoes.map(x => ({ o: x.item, estado: 'limitação explícita', porQue: x.impede, impacto: x.impede, desde: '2026-11-07' })) };
d.baseline.commits = Number(execFileSync('git',['rev-list','--count','HEAD'],{cwd:repo,encoding:'utf8'}));
d.baseline.arquivosVersionados = execFileSync('git',['ls-files'],{cwd:repo,encoding:'utf8'}).trim().split('\n').length;
d.baseline.arvoreLimpa = execFileSync('git',['status','--porcelain'],{cwd:repo,encoding:'utf8'}).trim() === '';
d.baseline.alteracoesNaoCommitadas = execFileSync('git',['status','--porcelain'],{cwd:repo,encoding:'utf8'}).trim().split('\n').filter(Boolean).length;
d.executor.harness = 'Codex desktop — Windows / auditoria independente';
d.baseline.headAtual = head; d.baseline.ultimoCommit = head.slice(0, 7);
d.fatiaAtual.estado = 'CANDIDATO COM RESSALVAS — AGUARDANDO SOMENTE DECISÃO HUMANA';
d.fatiaAtual.fase = audit.recomendacao;
d.checkpoint = { ultimo: head.slice(0, 7), head, pontoConcluido: 'Auditoria independente Windows e correções focais; ver auditoriaCodex.', ultimaValidacao: JSON.stringify({ integral: audit.integral, focal: audit.focal }), proximaAcao: 'Dono revisa candidato e decide homologação/autoriza E15-d. Não avançar roadmap.', retomada: 'Ler auditoria-codex-2026-11-07/RELATORIO.md e docs/03, conferir Git. Perfis em iniciar-perfil.ps1.' };
d.testes.nestaCopia.suiteIntegral = { ...audit.integral, head: 'rodada anterior às últimas correções; ver nota da auditoria', duracaoS: Math.round((Math.max(...integral.testResults.map(x => x.endTime)) - integral.startTime) / 1000) };
d.testes.nestaCopia.typecheck = 'Windows: zero diagnósticos, runtime fixado, typecheck-entrega-final.log';
d.testes.nestaCopia.reprovadosPorArquivo = Object.fromEntries([...new Set(failures.map(x => x.arquivo))].map(file => [file, `${failures.filter(x => x.arquivo === file).length}: ${classify(file)}`]));
d.testes.nestaCopia.NAOVerificado = audit.limitacoes.map(x => x.item);
for (const g of d.gates) {
  g.ultimaMedicao = '2026-11-07 — auditoria independente Windows';
  if (g.id === 'G1') Object.assign(g, { estado: 'verde', resultado: 'Typecheck Windows EXIT 0, runtime fixado.' });
  if (g.id === 'G2') Object.assign(g, { estado: 'vermelho', nome: 'Integral Windows — não verde', resultado: '1535 = 1469 aprovados + 36 falhas + 30 ignorados; 156 arquivos.', nota: audit.notaIntegral });
  if (g.id === 'G3') Object.assign(g, { estado: 'cinza', nome: 'Dashboard atualizado — verificação offline independente pendente', resultado: 'Dados novos incorporados; script histórico Arena tem caminhos Linux fixos.' });
  if (g.id === 'G4') Object.assign(g, { estado: 'verde', nome: 'Smoke Git real isolado', resultado: '1/1, 11s, fixture externa com marcador e raiz HTTP conferida; sem estado real.', nota: 'Não é a suíte E2E legada inteira.' });
  if (g.id === 'G5') Object.assign(g, { estado: focal.numFailedTests ? 'vermelho' : 'verde', resultado: `${focal.numTotalTests} = ${focal.numPassedTests} aprovados + ${focal.numFailedTests} falhas + ${focal.numPendingTests} ignorados; ${focal.testResults.length} arquivos.` });
}
fs.writeFileSync(path.join(op, 'status.json'), JSON.stringify(d, null, 2) + '\n');
let html = fs.readFileSync(path.join(op, 'dashboard.html'), 'utf8');
if (!html.includes('id="sec-auditoria-codex"')) {
  const marker = "  $('#app').innerHTML = `";
  if (!html.includes(marker)) throw Error('Marcador do dashboard não encontrado');
  html = html.replace(marker, marker + `
    \${d.auditoriaCodex ? '<section id="sec-auditoria-codex"><h2>Auditoria independente Codex — Windows</h2><p><b>' + esc(d.auditoriaCodex.recomendacao) + '</b></p><p>Integral: ' + d.auditoriaCodex.integral.aprovados + ' aprovados / ' + d.auditoriaCodex.integral.reprovados + ' falhas / ' + d.auditoriaCodex.integral.ignorados + ' ignorados. Gate focal: ' + d.auditoriaCodex.focal.aprovados + ' aprovados / ' + d.auditoriaCodex.focal.reprovados + ' falhas / ' + d.auditoriaCodex.focal.ignorados + ' ignorados.</p><p>' + esc(d.auditoriaCodex.notaIntegral) + '</p><p><a href="auditoria-codex-2026-11-07/RELATORIO.md">Relatório e evidências</a> · Inspeção: http://127.0.0.1:5174/</p><ul>' + d.auditoriaCodex.limitacoes.map(x => '<li><b>' + esc(x.gravidade) + ':</b> ' + esc(x.item) + ' ' + esc(x.impede) + '</li>').join('') + '</ul></section>' : ''}
`);
  fs.writeFileSync(path.join(op, 'dashboard.html'), html);
}
console.log(JSON.stringify({ head, integral: audit.integral, focal: audit.focal, sondas: sondas.map(s => [s.log, s.verificacoes.length]) }));
