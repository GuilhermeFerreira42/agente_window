#!/usr/bin/env node
// ============================================================================
// gera-fotografia.js — produz painel-foto-<data>.html a partir do dashboard.html
// + status.json atuais.
//
// POR QUE EXISTE
// A fotografia estática existia e envelhecia: era montada à mão, então mostrava
// um retrato do passado e não avisava que estava velha. O visualizador de arquivos
// da Arena roda num iframe SEM REDE, onde o `fetch('status.json')` do painel nunca
// chega — o fallback `window.__DADOS__` é o que salva o painel nesse ambiente.
// Gerar a foto a partir dos MESMOS arquivos elimina a cópia manual.
//
// COMO RODAR
//   NR=/home/user/agente_window/platform/.runtime/node-v26.13.0-linux-x64/bin
//   PATH="$NR:$PATH" node /home/user/arena-operacional/gera-fotografia.js
//
// O QUE ELE NÃO FAZ: não inventa dado, não resume, não "melhora" o painel. Ele
// embute o status.json INTEIRO. Se o JSON está errado, a foto mostra o JSON
// errado — o que é correto: foto é cópia, não interpretação.
// ============================================================================
'use strict';
const fs = require('fs');
const path = require('path');

const PASTA = __dirname;
const html = fs.readFileSync(path.join(PASTA, 'dashboard.html'), 'utf8');
const json = fs.readFileSync(path.join(PASTA, 'status.json'), 'utf8');

// O JSON entra num <script type="application/json">, onde a única sequência
// perigosa é "</script". Escapo a barra para o parser do navegador não fechar
// a tag antes da hora — o JSON em si continua válido depois do JSON.parse.
const jsonSeguro = json.replace(/<\/script/gi, '<\\/script');

// A fotografia é o painel REAL com um bloco de dados embutido e o aviso de que
// não atualiza sozinha. Nada do script do painel é reescrito aqui.
// O marcador é o INÍCIO DO SCRIPT DO PAINEL. Se o painel mudar de forma, o
// gerador FALHA em vez de gerar foto quebrada — foi assim que a primeira versão
// dos dados embutidos foi parar no lugar errado.
const marcador = '<script>\nconst $ = (s) => document.querySelector(s);';
if (html.indexOf(marcador) === -1) {
  console.error('  dashboard.html mudou de forma: marcador do script não encontrado.');
  console.error('  Ajuste o marcador em gera-fotografia.js em vez de editar a foto à mão.');
  process.exit(1);
}

const dados = JSON.parse(json);
const data = (dados.geradoEm || '').slice(0, 10) || 'sem-data';
const destino = path.join(PASTA, `painel-foto-${data}.html`);

// ORDEM IMPORTA — e custou uma rodada para aprender: o bloco tem de vir ANTES
// do script do painel. Se vier depois, `carregar()` já rodou, o fetch falhou e o
// #app foi substituído pela tela de erro; aí `render(window.__DADOS__)` pinta num
// nó que não existe mais e a foto aparece como "Não foi possível ler o
// status.json". Injetando antes, o `if (window.__DADOS__)` do painel entra pelo
// ramo certo desde a primeira execução.
const blocoDados = `
<script type="application/json" id="status-embutido">${jsonSeguro}</script>
<script>
// Ponte para o fallback que o painel já tem: sem rede, ele lê daqui.
try { window.__DADOS__ = JSON.parse(document.getElementById('status-embutido').textContent); } catch (e) {
  document.body.insertAdjacentHTML('afterbegin',
    '<div style="padding:12px;border-left:3px solid #f85149;background:#161b22;color:#f85149;font:13px system-ui">' +
    'Fotografia corrompida: o JSON embutido não parseia. ' + String(e) + '</div>');
}
</script>
`;
const foto = html.replace(marcador, blocoDados + marcador);

fs.writeFileSync(destino, foto, 'utf8');
console.log(`  fotografia gerada: ${path.basename(destino)}`);
console.log(`  dados embutidos: ${(json.length / 1024).toFixed(0)} KB · geradoEm ${dados.geradoEm}`);
console.log(`  requisitos: ${(dados.requisitos || []).length} · gates: ${(dados.gates || []).length} · defeitos: ${(dados.defeitos || []).length}`);
