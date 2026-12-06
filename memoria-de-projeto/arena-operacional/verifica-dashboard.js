#!/usr/bin/env node
// ============================================================================
// verifica-dashboard.js — prova de que o painel renderiza o status.json de verdade.
//
// Por que existe: o dashboard.html apodreceu em silêncio várias vezes — mostrava o
// commit inicial rotulado como HEAD, dizia "0 testes executados nesta cópia" porque
// lia um campo que não existia, deixava as decisões D144/D145 em branco porque elas
// usam titulo/resumo em vez de assunto/status, e não mostrava os passos de cada onda
// mesmo com o dado gravado no JSON. NENHUM desses defeitos aparece lendo o arquivo:
// só renderizando com o JSON real.
//
// Este script LÊ dashboard.html e status.json a cada execução. Ele não embute cópia
// do script do painel — uma versão anterior embutia, e por isso continuou aprovando
// enquanto o painel real estava com a sintaxe quebrada.
//
// Como rodar (o Node do sandbox não serve, precisa do runtime do projeto):
//   NR=$(readlink -f /home/user/agente_window/platform/.runtime)/node-v26.13.0-linux-x64/bin
//   PATH="$NR:$PATH" node /home/user/arena-operacional/verifica-dashboard.js
//
// Saída esperada: "PAINEL CONFIRMADO", EXIT 0.
//
// Como manter: ao acrescentar campo no status.json, acrescentar a agulha aqui. As
// checagens são de dois tipos e os dois importam — deveTer (o dado novo aparece) e
// naoDeveTer (o texto falso ou vencido SUMIU). Conferir só presença deixa passar o
// caso clássico: o painel renderiza o novo e continua mostrando o velho ao lado.
//
// Prefira agulhas DERIVADAS do JSON (d.baseline.headAtual) a valores congelados
// ('>4ed3f37<'). Agulha congelada quebra a cada commit legítimo e treina a gente a
// ignorar o verificador — que é exatamente como o painel apodrece de novo.
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PASTA = __dirname;
const html = fs.readFileSync(path.join(PASTA, 'dashboard.html'), 'utf8');
let dados;
try {
  dados = JSON.parse(fs.readFileSync(path.join(PASTA, 'status.json'), 'utf8'));
} catch (e) {
  console.log('  status.json inválido:', e.message);
  process.exit(1);
}

// O painel passa todo dado por esc() antes de imprimir. Agulha derivada de dado tem
// de passar pelo MESMO escape, senao um texto com < > & " ' nunca casa e o verificador
// acusa falta onde o painel esta certo. Foi o que aconteceu com 'kind->tipo'.
const E = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));

let falhas = 0;
const registrar = (ok, rotulo) => { if (!ok) falhas++; console.log(`  ${ok ? 'OK    ' : 'FALHO '} ${rotulo}`); };

// ---- 1. sintaxe do script do painel ---------------------------------------
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
registrar(scripts.length >= 1, `script extraído do HTML (${scripts.length} bloco(s))`);
try {
  new vm.Script(scripts.join('\n;\n'), { filename: 'dashboard-inline.js' });
  registrar(true, 'sintaxe JS do painel');
} catch (e) {
  registrar(false, `sintaxe JS do painel — ${e.message}`);
  console.log('  Sem sintaxe válida nada mais faz sentido; parando aqui.');
  process.exit(1);
}

// ---- 2. estrutura do HTML ---------------------------------------------------
for (const [abre, fecha] of [['<section', '</section>'], ['<table', '</table>'], ['<tbody', '</tbody>'], ['<thead', '</thead>']]) {
  const a = html.split(abre).length - 1, b = html.split(fecha).length - 1;
  registrar(a === b, `tags balanceadas ${abre} (${a}) × ${fecha} (${b})`);
}

// ---- 3. renderizar com o JSON real, sem rede --------------------------------
const escritos = [];
const mk = () => new Proxy({
  style: {}, classList: { add() {}, remove() {}, toggle() {} },
  appendChild() {}, setAttribute() {}, addEventListener() {}, textContent: '',
}, {
  set(o, k, v) { if (k === 'innerHTML' || k === 'textContent') escritos.push(String(v)); o[k] = v; return true; },
  get(o, k) { return k in o ? o[k] : undefined; },
});
globalThis.document = {
  getElementById: () => mk(), querySelector: () => mk(), querySelectorAll: () => [],
  createElement: () => mk(), addEventListener() {}, body: mk(),
};
globalThis.window = { addEventListener() {}, location: { href: '' }, matchMedia: () => ({ matches: false, addListener() {} }) };
// fetch deliberadamente AUSENTE: se o painel depender de rede para renderizar o que
// está no JSON, aqui ele cai no fallback — que é o que a fotografia estática usa.
globalThis.setInterval = () => 0;
const setTimeoutReal = globalThis.setTimeout;
globalThis.setTimeout = () => 0;

try {
  vm.runInThisContext(scripts.join('\n;\n'), { filename: 'dashboard-inline.js' });
} catch (e) {
  registrar(false, `execução do script do painel — ${e.message}`);
  process.exit(1);
}
// O painel chama carregar() sozinho ao final do script; sem fetch ele cai no ramo de
// erro e escreve a tela fatal no DOM fake. Limpo o que foi escrito antes de renderizar
// eu mesmo, senao a checagem de ausencia pega um texto que nao veio do render.
escritos.length = 0;
try {
  globalThis.render(dados);
  registrar(true, 'render() não lançou');
} catch (e) {
  registrar(false, `render() lançou — ${e.message}`);
  process.exit(1);
}
const h = escritos.join('\n');
registrar(h.length > 20000, `HTML renderizado tem substância (${h.length} bytes)`);

// ---- 4. presenças: o que o dono precisa ver ---------------------------------
const d = dados, fa = d.fatiaAtual || {}, inv = fa.inventarioRealDeTestes || {};
const ultimaOnda = (fa.ondas || [])[fa.ondaAtual === 'Onda 2, passo 2b' ? 2 : (fa.ondas || []).length - 1] || {};
// O painel escolhe a medicao mais recente do inventario pelo nome da chave
// (aposOnda1 -> aposOnda2a -> aposOnda2b). O verificador refaz a MESMA escolha,
// porque foi justamente aqui que ele nao tinha agulha nenhuma e o painel mostrou
// placar vencido (lia aposOnda1 fixo) enquanto o JSON ja tinha outra medicao.
const ondaDe = (k) => { const m = /^aposOnda(\d+)([a-z]*)$/.exec(k); return m ? [+m[1], m[2]] : [0, '']; };
const chavesMedicao = Object.keys(inv)
  .filter((k) => /^aposOnda\d+[a-z]*$/.test(k) && typeof (inv[k] || {}).total === 'number')
  .sort((a, b) => { const [na, sa] = ondaDe(a), [nb, sb] = ondaDe(b); return (na - nb) || String(sa).localeCompare(String(sb)); });
const medChave = chavesMedicao[chavesMedicao.length - 1];
const med = medChave ? inv[medChave] : {};

if ((d.naoEstaFuncionando?.itens||[]).some((x) => /AUSENTES no sandbox|piou na Onda 1|SEM .catch no CodeEditorPane/.test(x.porQue||''))) {
  console.error('FALHO estado historico apresentado como defeito atual');
  process.exitCode = 1;
}

const deveTer = [
  ['seção "o que não funciona"', 'O que NÃO está funcionando'],
  ['todos os itens que não funcionam', (d.naoEstaFuncionando?.itens || []).map((x) => E(x.o))],
  ['HEAD real, não o commit inicial', '>' + d.baseline.headAtual + '<'],
  ['mensagem do último commit', E(d.baseline.ultimoCommit.slice(0, 40))],
  ['commit inicial distinguido do HEAD', 'Commit inicial desta cópia'],
  ['commits da fatia em curso', d.baseline.commitsDaFatia15.map((x) => E(x.slice(0, 24)))],
  ['suite integral: aprovados', '>' + d.testes.nestaCopia.suiteIntegral.aprovados + '<'],
  ['suite integral: head medido', d.testes.nestaCopia.suiteIntegral.head],
  ['falhas por arquivo', Object.keys(d.testes.nestaCopia.reprovadosPorArquivo).map((k) => k.split('/').pop())],
  ['o que NÃO foi verificado', d.testes.nestaCopia.NAOVerificado.map((x) => E(x.slice(0, 22)))],
  ['seção do gate da fatia', 'colisões com regras duras'],
  ['cada colisão com regra dura', fa.colisoesComRegrasDuras.map((x) => E(x.regra.slice(0, 26)))],
  ['cada alternativa rejeitada', fa.colisoesComRegrasDuras.map((x) => E(x.alternativaRejeitada.slice(0, 26)))],
  ['tensão central', E(fa.tensaoCentral.resolucao.slice(0, 30))],
  ['achados do gate', fa.achados.map((x) => E(x.slice(0, 20)))],
  ['estado de cada onda', fa.ondas.map((o) => o.estado.split(' ')[0].split('(')[0].trim())],
  ['passos de cada onda', (fa.ondas.flatMap((o) => o.passos || [])).map((p) => '>' + p.id + '<')],
  ['estado de cada passo', (fa.ondas.flatMap((o) => o.passos || [])).map((p) => p.estado.split(' ')[0])],
  ['início do resultado de cada passo', (fa.ondas.flatMap((o) => o.passos || [])).filter((p) => p.resultado).map((p) => E(p.resultado.slice(0, 20)))],
  ['travas que não podem falhar', inv.travasQueNaoPodemFalhar.arquivos.map((x) => x.slice(0, 18))],
  ['KPI do inventário é a MEDIÇÃO MAIS RECENTE', ['>' + med.total + '<', '>' + med.aprovados + '<', '>' + med.reprovados + '<']],
  ['procedência da medição mostrada', medChave],
  ['todas as medições gravadas, em ordem', chavesMedicao],
  ['duração e head da medição', [String(med.duracaoS), med.head]],
  ['saldo da classificação', ['sobrevive', 'quarentena', 'herdado']],
  ['fase atual da fatia', E(fa.fase.slice(0, 40))],
  ['linha do App.tsx no ambiente', `${d.ambiente.appTsx.linhas} linhas (${d.ambiente.appTsx.convencao})`],
  ['linha do EditorArea.tsx no ambiente', `${d.ambiente.editorAreaTsx.linhas} linhas (${d.ambiente.editorAreaTsx.convencao})`],
  ['estado do snapshot visivel no painel', [E(d.ambiente.snapshotArena.bytesCapturaveis), E(d.ambiente.snapshotArena.estado.slice(0, 30)), E(d.ambiente.snapshotArena.comoFoiResolvido.slice(0, 30))]],
  ['runtime relocado, com o passo manual e o script que o automatiza', [E(d.ambiente.snapshotArena.runtimeRelocado.para), 'File exists', E(d.ambiente.snapshotArena.runtimeRelocado.automatizadoEm)]],
  ['gate medido depois da relocacao', E(d.ambiente.snapshotArena.runtimeRelocado.gateAposMudanca.slice(0, 30))],
  ['prova de que o script foi executado duas vezes', E(d.ambiente.snapshotArena.runtimeRelocado.provaDoScript.slice(0, 30))],
  ['integridade do git: HEAD, fsck e objetos', [E(d.ambiente.gitIntegridade.head), E(d.ambiente.gitIntegridade.fsck.slice(0, 26)), E(d.ambiente.gitIntegridade.objetos.slice(0, 26))]],
  ['a divergencia relatada e o veredito dela', E(d.ambiente.gitIntegridade.divergenciaRelatada.slice(0, 40))],
  ['reflog e o erro que foi evitado', [E(d.ambiente.gitIntegridade.reflog.slice(0, 26)), E(d.ambiente.gitIntegridade.erroEvitado.slice(0, 26))]],
  ['identidade do git que se perde no reinicio', E(d.ambiente.gitIntegridade.atencao.slice(0, 30))],
  ['cada backup, com a prova de recuperacao de cada um', d.ambiente.backups.itens.flatMap((x) => [E(x.arquivo), E(x.prova.slice(0, 26))])],
  ['o papel de cada backup (qual e o preferencial)', d.ambiente.backups.itens.map((x) => E(x.papel.slice(0, 24)))],
  ['a circularidade do tar declarada em vez de mascarada', d.ambiente.backups.itens.filter((x) => x.notaDeFechamento).map((x) => E(x.notaDeFechamento.slice(0, 30)))],
  ['a constatacao de que nao ha destino persistente fora do snapshot', E(d.ambiente.backups.destinoPersistenteForaDoSnapshot.slice(0, 40))],
  ['a remozao autorizada dos backups redundantes', d.ambiente.backups.itensRemovidos.map((x) => E(x.motivo.slice(0, 40)))],
  ['o sha256 registrado antes da exclusao de cada backup removido', d.ambiente.backups.itensRemovidos.map((x) => E(x.sha256.slice(0, 16)))],
  ['a politica atual, que o dono definiu como git local', E(d.ambiente.backups.politicaAtual.slice(0, 34))],
  ['a limitacao de redundancia, dita em vez de escondida', E(d.ambiente.backups.limitacaoDeRedundancia.slice(0, 34))],
  ['composicao do snapshot, item por item', d.ambiente.snapshotArena.composicao.map((x) => E(x.slice(0, 26)))],
  ['o risco de perda por truncamento', E(d.ambiente.snapshotArena.risco.slice(0, 30))],
  ['code-server removido e como restaurar', ['REMOVIDO por ordem do dono', 'restore-code-server.sh']],
  ['a exclusão dos backups redundantes registrada com sha256', d.ambiente.backups.itensRemovidos.map((x) => [E(x.arquivo), E(x.sha256)]).flat()],
  ['a política atual: git local é o mecanismo principal', E(d.ambiente.backups.politicaAtual.slice(0, 34))],
  ['o tree do HEAD derivado do JSON, não congelado', E(d.ambiente.gitIntegridade.treeDoHead)],
  ['tree do HEAD mostrado na linha de integridade', E(d.ambiente.gitIntegridade.treeDoHead)],
  ['os backups cobrem o HEAD atual', 'cobrem o HEAD atual? SIM'],
  ['para onde os backups anteriores foram MOVIDOS (nada apagado)', E(d.ambiente.backups.anterioresMovidos.slice(0, 34))],
  ['decisões: todas as ids', d.decisoes.map((x) => x.id)],
  ['decisões novas têm título visível', d.decisoes.filter((x) => x.titulo).map((x) => E(x.titulo.slice(0, 24)))],
  ['decisões novas dizem onde estão', d.decisoes.filter((x) => x.onde).map((x) => x.onde)],
  ['retomada para outra Arena', 'git config user.name'],
  ['a decisão mais recente na tabela', d.decisoes[d.decisoes.length - 1].id],
  ['o título da decisão mais recente', E(d.decisoes[d.decisoes.length - 1].titulo.slice(0, 30))],
  ['critério-mãe relatado como não funcionando', 'RF15-1'],
  ['o porquê de o critério-mãe não estar atendido', E((d.naoEstaFuncionando.itens.find((x) => x.o.startsWith('RF15-1')) || {}).porQue.slice(0, 30))],
  ['riscos, incluindo o que se materializou', (d.riscos || []).map((x) => x.id)],
  ['R15-5 encerrado, com a resolucao e a alternativa rejeitada por aritmetica', [E((d.riscos.find((x) => x.id === 'R15-5') || {}).estado.slice(0, 30)), E((d.riscos.find((x) => x.id === 'R15-5') || {}).resolucao.slice(0, 30)), E((d.riscos.find((x) => x.id === 'R15-5') || {}).alternativaRejeitadaPorAritmetica.slice(0, 30))]],
  ['medicao da Onda 2c-i visivel no painel', [E(inv.aposOnda2c.total)+'', E(inv.aposOnda2c.arquivos)+'', E(inv.aposOnda2c.head)]],
  ['a trava do App.test.tsx e as provas novas da onda', [E(inv.aposOnda2c.travaAppTest.slice(0, 26)), E(inv.aposOnda2c.provasNovas.slice(0, 30))]],
  ['a evidencia em disco da medicao', E(inv.aposOnda2c.evidencia)],
  ['a unica falha continua sendo a PEND-02, dita como tal', E(inv.aposOnda2c.unicaFalha.slice(0, 30))],
  ['o delta do 2c-i no App.tsx e no EditorArea.tsx, sem esconder que piorou', [E(d.ambiente.appTsx.linhas)+' linhas', E(d.ambiente.editorAreaTsx.linhas)+' linhas', E(d.ambiente.appTsx.nota.slice(0, 34))]],
  ['a fase da fatia diz que o 2c-i foi executado', E(fa.fase.slice(0, 40))],
  ['a onda atual aponta para o 2c-ii', E(fa.ondaAtual.slice(0, 30))],
  ['o estado da Onda 2 com o commit do 2c-i', E((fa.ondas.find((o) => String(o.id || o.onda || '').startsWith('Onda 2')) || {}).estado.slice(0, 30))],
  ['RF15-1 mudou de estado sem ser declarada concluida', E((d.naoEstaFuncionando.itens.find((x) => x.o.startsWith('RF15-1')) || {}).estado.slice(0, 30))],
  ['o porquê atualizado da RF15-1, com o achado do Editor inalcançavel', E((d.naoEstaFuncionando.itens.find((x) => x.o.startsWith('RF15-1')) || {}).porQue.slice(0, 40))],
  ['as duas dividas 2c-i resolvidas preservadas no HISTORICO visivel', (d.naoEstaFuncionando.historicoResolvido||[]).filter((x) => x.o.startsWith('Divida 2c-i')).map((x) => E(x.o.slice(0, 30)))],
  ['o que foi corrigido em cada divida historica', (d.naoEstaFuncionando.historicoResolvido||[]).filter((x) => x.o.startsWith('Divida 2c-i')).map((x) => E(x.porQue.slice(0, 30)))],
  ['D149 na lista de decisoes, com titulo e onde esta', [E((d.decisoes.find((x) => x.id === 'D149') || {}).titulo.slice(0, 30)), (d.decisoes.find((x) => x.id === 'D149') || {}).onde]],
  ['D150 na lista de decisoes, com titulo, status e onde esta', [E((d.decisoes.find((x) => x.id === 'D150') || {}).titulo.slice(0, 30)), E((d.decisoes.find((x) => x.id === 'D150') || {}).status), (d.decisoes.find((x) => x.id === 'D150') || {}).onde]],
  // ---- D169: o bloco de REQUISITOS tem de estar renderizado de verdade ----
  // Agulhas DERIVADAS do JSON (nunca id congelado): todo requisito do arquivo
  // precisa aparecer no HTML, com o rótulo do seu estado canônico.
  ...((d.requisitos || []).map((r) => [`requisito ${r.id} renderizado`, E(r.titulo)])),
  ...((d.requisitos || []).map((r) => {
    const meta = ((d.requisitosMeta || {}).estados || []).find((e) => e.id === r.estado) || {};
    return [`estado canônico de ${r.id} (${r.estado})`, E(meta.rotulo || r.estado)];
  })),
  ['o critério de aceite de cada requisito', (d.requisitos || []).slice(0, 6).map((r) => E(r.criterioDeAceite.slice(0, 40)))],
  ['a evidência das provas de browser', (d.requisitos || []).flatMap((r) => (r.provas || []).filter((p) => p.tipo === 'browser').map((p) => E(p.evidencia.slice(0, 26)))).slice(0, 8)],
  ['os critérios de atualização automática', ((d.requisitosMeta || {}).regrasDeAtualizacao || []).slice(0, 3).map((x) => E(x.slice(0, 34)))],
  ['a seção de GATES de validação', (d.gates || []).map((g) => E(g.nome))],
  ['a seção de DEFEITOS identificados', (d.defeitos || []).map((x) => E(x.id))],
  ['a sintoma/correção de cada defeito', (d.defeitos || []).slice(0, 4).map((x) => E(x.sintoma.slice(0, 30)))],
  ['o histórico de estados dos requisitos', ((d.historicoEstados || []).slice(0, 2)).map((x) => E(x.evento.slice(0, 30)))],
];
for (const [rotulo, agulhas] of deveTer) {
  const lista = Array.isArray(agulhas) ? agulhas : [agulhas];
  if (!lista.length) { registrar(false, `${rotulo} — LISTA VAZIA, o dado sumiu do JSON`); continue; }
  const faltando = lista.filter((a) => !h.includes(String(a)));
  registrar(faltando.length === 0, faltando.length ? `${rotulo} — faltou: ${faltando.slice(0, 3).join(' | ')}` : rotulo);
}

// ---- 4b. integridade ESTRUTURAL do bloco de requisitos ----------------------
// Não é sobre o HTML: é sobre o dado. Estado inventado ou prova sem evidência
// fariam o painel exibir algo que não existe — e o painel já mentiu assim antes.
{
  const meta = dados.requisitosMeta || {};
  const validos = new Set((meta.estados || []).map((e) => e.id));
  const reqs = dados.requisitos || [];
  registrar(validos.size >= 5, `estados canônicos declarados (${validos.size})`);
  const fora = reqs.filter((r) => !validos.has(r.estado));
  registrar(fora.length === 0, fora.length ? `requisito com estado FORA do canônico: ${fora.map((r) => r.id + '=' + r.estado).join(', ')}` : 'todo requisito usa estado canônico');
  const semCriterio = reqs.filter((r) => !r.criterioDeAceite);
  registrar(semCriterio.length === 0, semCriterio.length ? `requisito SEM critério de aceite: ${semCriterio.map((r) => r.id).join(', ')}` : 'todo requisito declara critério de aceite');
  const provaRuim = reqs.flatMap((r) => (r.provas || []).filter((p) => !p.evidencia || !p.data || !p.tipo).map((p) => r.id));
  registrar(provaRuim.length === 0, provaRuim.length ? `prova sem evidência/data/tipo em: ${[...new Set(provaRuim)].join(', ')}` : 'toda prova traz tipo, evidência e data');
  const implementadoSemProva = reqs.filter((r) => r.estado === 'implementado' && !(r.provas || []).length);
  registrar(implementadoSemProva.length === 0, implementadoSemProva.length ? `IMPLEMENTADO SEM PROVA: ${implementadoSemProva.map((r) => r.id).join(', ')}` : 'nenhum requisito implementado sem prova registrada');
  const gatesIds = new Set((dados.gates || []).map((g) => g.id));
  const colisao = reqs.filter((r) => gatesIds.has(r.id));
  registrar(colisao.length === 0, colisao.length ? `requisito e gate com o MESMO id: ${colisao.map((r) => r.id).join(', ')}` : 'requisitos e gates não colidem (são coisas diferentes)');
  const defIds = new Set((dados.defeitos || []).map((x) => x.id));
  const colisaoDef = reqs.filter((r) => defIds.has(r.id));
  registrar(colisaoDef.length === 0, colisaoDef.length ? `requisito e defeito com o MESMO id: ${colisaoDef.map((r) => r.id).join(', ')}` : 'requisitos e defeitos não colidem');
}

// ---- 5. ausências: o texto falso ou vencido tem de ter SUMIDO ---------------
const naoDeveTer = [
  ['a mentira "0 executados nesta cópia"', '>0</div><div class="l">executados nesta cópia'],
  ['o rótulo velho "commit HEAD"', 'commit HEAD'],
  ['a fase vencida "codigo NAO iniciado"', 'codigo NAO iniciado'],
  ['o título velho da seção de testes', 'Testes nesta cópia (baseline'],
  ['a tela de erro de leitura do JSON', 'Não foi possível ler o status.json'],
  ['a observação vencida da suite integral', 'somente commits de docs e a Onda 1'],
  ['o passo 2b ainda como não iniciado', '2b</span> o corpo da aba central capaz de salvar <span class="badge b-aprovado">NAO INICIADA'],
  ['o estouro do snapshot ainda declarado no painel', 'estourado, folga negativa'],
  ['a RF15-1 ainda declarada como nao ligada na interface', 'EM ABERTO - a capacidade existe mas NAO esta ligada na interface'],
  ['tree vencido af4f968d apresentado como o atual', 'af4f968d7f80eadd67388691124af7f3ad57455a IDENTICO byte a byte'],
  ['o numero vencido de 324 MB como medicao atual', '>324 MB capturáveis<'],
  ['a contagem vencida de 5381 arquivos como atual', '>5381 arquivos (limite'],
  // ---- D169: separação que o dono exigiu, e a regra "sem prova não sobe" ----
  ['a mentira de que implementado = aprovado', 'implementado significa aprovado'],
  ['um requisito exibido como verificado sem prova', 'SEM PROVA REGISTRADA</b> — este requisito não pode ser lido como verificado</div></div>'],
  ['o bloco de requisitos misturado com os gates (título antigo)', 'Requisitos e gates da Fatia 15'],
];
for (const [rotulo, agulha] of naoDeveTer) registrar(!h.includes(agulha), `${rotulo} (deve ter sumido)`);

console.log(falhas === 0
  ? `\n  PAINEL CONFIRMADO: ${deveTer.length + naoDeveTer.length + 15} grupos de checagem, 0 falhas.`
  : `\n  ${falhas} checagens falharam.`);
setTimeoutReal(() => process.exit(falhas === 0 ? 0 : 1), 0);
