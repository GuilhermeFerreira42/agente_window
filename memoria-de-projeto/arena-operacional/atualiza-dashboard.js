#!/usr/bin/env node
// ============================================================================
// atualiza-dashboard.js — o ÚNICO comando que o painel precisa. Encadeia, em
// ordem, tudo que pode deixar o painel mentiroso, e REGENERA A FOTOGRAFIA só
// quando tudo passou.
//
// POR QUE EXISTE (e por que é um script só)
// O painel já apodreceu de três jeitos diferentes: verificador embutindo cópia do
// script (aprovava um painel quebrado), JSON reescrito por inteiro (derrubava
// chave válida) e fotografia montada à mão (envelhecia calada). Cada um desses
// nasceu de alguém rodar metade dos passos. Um comando único remove a escolha.
//
// ETAPAS (para na primeira que falhar — não adianta verificar em cima de JSON ruim)
//   1. status.json parseia                    → senão aborta
//   2. integridade estrutural (estados, ids)  → dada pelo verificador
//   3. painel renderiza o JSON                → verifica-dashboard.js
//   4. fotografia estática regerada           → gera-fotografia.js
//   5. fotografia renderiza SEM REDE          → prova com Playwright (opcional)
//
// COMO RODAR
//   NR=/home/user/agente_window/platform/.runtime/node-v26.13.0-linux-x64/bin
//   PATH="$NR:$PATH" node /home/user/arena-operacional/atualiza-dashboard.js
//   (--sem-browser pula a etapa 5, para quando o Chromium não estiver instalado)
//
// QUANDO RODAR  (critérios de atualização automática)
//   • ao fim de TODA onda ou ajuste que mude estado de requisito;
//   • sempre que um gate for medido (tsc, suíte, E2E);
//   • antes de qualquer declaração de "pronto" ao dono;
//   • ao retomar a sessão depois de reset de ambiente.
// O painel HTML também se atualiza sozinho a cada 10 s enquanto aberto por HTTP,
// mas isso só relê o status.json: o que este script garante é que o status.json
// e a fotografia contam a MESMA verdade.
// ============================================================================
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PASTA = __dirname;
const semBrowser = process.argv.includes('--sem-browser');
let falhou = false;

const etapa = (n, titulo) => console.log(`\n[${n}] ${titulo}`);
const ok = (msg) => console.log(`    OK   ${msg}`);
const erro = (msg) => { falhou = true; console.log(`    ERRO ${msg}`); };

// ---- 1. o JSON é JSON -------------------------------------------------------
etapa(1, 'status.json é JSON válido');
let dados;
try {
  dados = JSON.parse(fs.readFileSync(path.join(PASTA, 'status.json'), 'utf8'));
  ok(`parseia · schema ${dados.schema} · geradoEm: ${String(dados.geradoEm).slice(0, 70)}`);
} catch (e) {
  erro(`status.json inválido: ${e.message}`);
  console.log('\n  ABORTADO: nada depois disto teria sentido.');
  process.exit(1);
}

// ---- 2 e 3. integridade + render -------------------------------------------
etapa(2, 'integridade do bloco de requisitos (estados, provas, colisões de id)');
etapa(3, 'o painel renderiza o status.json de verdade');
try {
  const saida = execFileSync(process.execPath, [path.join(PASTA, 'verifica-dashboard.js')], { encoding: 'utf8' });
  const linhas = saida.split('\n').filter((l) => l.trim());
  const falhasVerif = linhas.filter((l) => l.includes('FALHO'));
  const final = linhas[linhas.length - 1].trim();
  if (falhasVerif.length) {
    falhasVerif.forEach((l) => erro(l.trim()));
  }
  if (!saida.includes('PAINEL CONFIRMADO')) erro('verificador não confirmou o painel');
  else ok(final);
} catch (e) {
  erro(`verificador falhou (exit ${e.status}): ${(e.stdout || '').split('\n').filter(Boolean).slice(-3).join(' | ')}`);
}

// ---- 4. fotografia ---------------------------------------------------------
etapa(4, 'fotografia estática regerada a partir do status.json atual');
if (!falhou) {
  try {
    const saida = execFileSync(process.execPath, [path.join(PASTA, 'gera-fotografia.js')], { encoding: 'utf8' });
    saida.split('\n').filter((l) => l.trim()).forEach((l) => ok(l.trim()));
  } catch (e) {
    erro(`fotografia não foi gerada: ${String(e.stdout || e.message).slice(0, 200)}`);
  }
} else {
  console.log('    PULADO — o painel não passou na etapa 3; gerar foto seria fotografar erro.');
}

// ---- 5. a fotografia abre SEM REDE (é como o dono vê) ----------------------
etapa(5, 'fotografia renderiza sem rede (simula o visualizador da Arena)');
if (falhou) {
  console.log('    PULADO.');
} else if (semBrowser) {
  console.log('    PULADO por --sem-browser.');
} else {
  const data = String(dados.geradoEm || '').slice(0, 10);
  const foto = path.join(PASTA, `painel-foto-${data}.html`);
  if (!fs.existsSync(foto)) {
    erro(`fotografia ausente: ${path.basename(foto)}`);
  } else {
    try {
      const script = `
        import { chromium } from '/home/user/agente_window/platform/node_modules/playwright/index.mjs';
        const nav = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
        const p = await (await nav.newContext()).newPage();
        await p.route('**/*', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
        await p.goto('file://${foto}', { waitUntil: 'load' });
        await p.waitForTimeout(1200);
        const n = await p.evaluate(() => ({
          reqs: document.querySelectorAll('.req').length,
          secao: !!document.querySelector('#sec-requisitos'),
          fatal: !!document.querySelector('.fatal'),
        }));
        await nav.close();
        console.log(JSON.stringify(n));
        process.exit(n.fatal || !n.secao ? 1 : 0);
      `;
      const tmp = path.join('/tmp', `foto-check-${process.pid}.mjs`);
      fs.writeFileSync(tmp, script, 'utf8');
      const saida = execFileSync(process.execPath, [tmp], {
        encoding: 'utf8',
        env: Object.assign({}, process.env, { PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '/home/user/.cache/ms-playwright' }),
      });
      const n = JSON.parse(saida.trim().split('\n').pop());
      ok(`abriu sem rede: ${n.reqs} cartões de requisito, seção presente, sem tela de erro`);
      fs.unlinkSync(tmp);
    } catch (e) {
      erro(`fotografia não renderizou sem rede: ${String(e.stdout || e.message).slice(0, 200)}`);
    }
  }
}

// ---- placar ---------------------------------------------------------------
const reqs = dados.requisitos || [];
const conta = reqs.reduce((a, r) => (a[r.estado] = (a[r.estado] || 0) + 1, a), {});
console.log('\n  ── placar do painel ──────────────────────────────────────');
console.log(`  requisitos ${reqs.length} · gates ${(dados.gates || []).length} · defeitos ${(dados.defeitos || []).length}`);
Object.entries(conta).forEach(([k, v]) => console.log(`    ${k.padEnd(24)} ${v}`));
console.log(falhou ? '\n  DASHBOARD NÃO CONFIRMADO — corrija antes de declarar qualquer coisa pronta.'
                    : '\n  DASHBOARD CONFIRMADO — status.json, painel e fotografia contam a mesma verdade.');
process.exit(falhou ? 1 : 0);
