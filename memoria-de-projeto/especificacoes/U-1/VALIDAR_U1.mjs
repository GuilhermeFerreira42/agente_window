#!/usr/bin/env node
// Instrumento do pacote. Não implementa testes ou funcionalidades do produto.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const directory = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const write = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');
function fail(message) { throw new Error(message); }
function inside(parent, target) {
  const relative = path.relative(parent, target);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
}
function parse(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    if (!['--repo', '--mode', '--out', '--baseline-json'].includes(key) || !argv[i + 1] || argv[i + 1].startsWith('--')) fail('Argumento inválido: ' + key);
    if (result[key.slice(2)]) fail('Argumento repetido: ' + key);
    result[key.slice(2)] = argv[i + 1];
  }
  if (!result.repo || !result.out || !['preflight', 'baseline', 'foco', 'ampla'].includes(result.mode)) fail('Uso: --repo ABS --mode preflight|baseline|foco|ampla --out ABS_NOVO [--baseline-json ABS]');
  return result;
}
function keys(report, root) {
  const failures = [], skipped = [], passed = [], suites = [];
  let assertions = 0;
  for (const suite of report.testResults ?? []) {
    const relative = path.relative(root, suite.name).split(path.sep).join('/');
    if (relative.startsWith('../') || path.isAbsolute(relative)) fail('Relatório com suite fora do checkout: ' + suite.name);
    if (!(suite.assertionResults?.length) && suite.status === 'failed') fail('Suíte não coletada/erro de infraestrutura: ' + relative);
    if (suite.assertionResults?.length) suites.push(relative);
    for (const a of suite.assertionResults ?? []) {
      assertions++;
      const key = relative + ' :: ' + a.fullName;
      if (a.status === 'passed') passed.push(key);
      else if (a.status === 'failed') failures.push(key);
      else skipped.push(key + ' [' + a.status + ']');
    }
  }
  if (!assertions) fail('Nenhum teste coletado: não há prova.');
  if (Number(report.numFailedTestSuites ?? 0) > 0 && !failures.length) fail('Falha de suite sem identificação nominal.');
  return { failures: failures.sort(), skipped: skipped.sort(), passed: passed.sort(), suites: suites.sort(), assertions };
}
function difference(a, b) { const previous = new Set(b); return a.filter((key) => !previous.has(key)); }

function main() {
  const args = parse(process.argv.slice(2));
  if (![args.repo, args.out, ...(args['baseline-json'] ? [args['baseline-json']] : [])].every(path.isAbsolute)) fail('Todos os caminhos devem ser absolutos.');
  const repo = fs.realpathSync(args.repo);
  const out = path.resolve(args.out);
  const parent = fs.realpathSync(path.dirname(out));
  if (inside(repo, path.join(parent, path.basename(out)))) fail('Saída/perfil deve ficar fora do repositório.');
  if (fs.existsSync(out)) fail('Use --out novo: o runner não apaga nem sobrescreve uma execução.');
  const plan = read(path.join(directory, 'PLANO_DE_VALIDACAO.json'));
  const runtime = read(path.join(repo, 'platform/runtime.json'));
  if (process.versions.node !== runtime.nodeVersion) fail(`Node incorreto: ${process.versions.node}; esperado ${runtime.nodeVersion}. Ative o runtime canônico.`);
  const require = createRequire(import.meta.url);
  const policy = require(path.join(repo, 'platform/scripts/test-home-policy.cjs'));
  const profile = path.join(out, 'perfil');
  const problem = policy.profileRootProblem(profile, repo);
  if (problem) fail('Perfil recusado: ' + problem);
  const app = path.join(repo, 'platform/apps/workbench-v2');
  const git = (...argv) => {
    const r = spawnSync('git', ['-C', repo, ...argv], { encoding: 'utf8', shell: false });
    if (r.error || r.status !== 0) fail('Git indisponível ou checkout inválido.');
    return r.stdout.trim();
  };
  const head = git('rev-parse', 'HEAD');
  if (args.mode === 'baseline' && (head !== plan.base || git('status', '--porcelain'))) fail('Baseline exige HEAD exato do plano e árvore limpa, inclusive arquivos novos não ignorados.');
  if (args.mode !== 'baseline') {
    const missing = [...plan.newTests, ...plan.regressions, plan.e2eSpec].filter(p => !fs.existsSync(path.join(app, p)));
    if (missing.length) fail('Implementação/testes U-1 ausentes; não executar suíte vazia:\n' + missing.join('\n'));
  }
  if (args.mode === 'ampla' && !args['baseline-json']) fail('Ampla exige --baseline-json produzido pelo modo baseline.');
  let before;
  if (args.mode === 'ampla') {
    const filename = args['baseline-json'];
    const meta = read(path.join(path.dirname(filename), 'execucao.json'));
    if (meta.mode !== 'baseline' || meta.head !== plan.base || meta.node !== process.versions.node || meta.platform !== process.platform || meta.arch !== process.arch) fail('Baseline incompatível: modo/base/runtime/SO/arquitetura.');
    if (crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex') !== meta.reportSha256) fail('Hash do relatório baseline não confere.');
    before = keys(read(filename), meta.repo);
  }
  fs.mkdirSync(out);
  if (args.mode === 'preflight') {
    write(path.join(out, 'preflight.json'), { head, runtime: process.version, status: 'arquivos presentes; execução não realizada' });
    console.log('Preflight: arquivos presentes. Não prova aprovação nem qualidade dos testes.');
    return;
  }
  fs.mkdirSync(profile);
  const data = path.join(profile, '.agente_window'); fs.mkdirSync(data);
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_/i.test(key) || key === 'NODE_OPTIONS') delete env[key];
  }
  Object.assign(env, {
    AGENTE_WINDOW_TEST_HOME: profile, AGENTE_WINDOW_DATA_DIR: data,
    AGENTE_WINDOW_PROVIDERS_PATH: path.join(data, 'providers.json'),
    AGENTE_WINDOW_SETTINGS_PATH: path.join(data, 'settings.json'),
    AGENTE_WINDOW_PERSONALIZACOES_PATH: path.join(data, 'personalizacoes.json'),
    TEMP: profile, TMP: profile, TMPDIR: profile,
    NODE_OPTIONS: '--require=' + JSON.stringify(path.join(repo, 'platform/scripts/test-profile.cjs').replaceAll('\\', '/')),
  });
  const vitest = path.join(repo, 'platform/node_modules/vitest/vitest.mjs');
  if (!fs.existsSync(vitest)) fail('Dependências não instaladas. Preparar ambiente pelo procedimento do projeto.');
  const reportPath = path.join(out, 'vitest.json');
  const selected = args.mode === 'foco' ? [...plan.newTests, ...plan.regressions] : [];
  const argv = [vitest, 'run', ...selected, '--maxWorkers=1', '--minWorkers=1', '--reporter=json', '--outputFile=' + reportPath];
  const log = fs.openSync(path.join(out, 'vitest.log'), 'wx');
  let result;
  try { result = spawnSync(process.execPath, argv, { cwd: app, env, shell: false, stdio: ['ignore', log, log], timeout: 30 * 60 * 1000 }); }
  finally { fs.closeSync(log); }
  if (result.error || result.signal || !fs.existsSync(reportPath)) fail('Vitest interrompido/sem JSON. Consultar log; não há gate verde.');
  const report = read(reportPath), current = keys(report, repo);
  if (Number(report.numRuntimeErrorTestSuites ?? 0) > 0 || /Unhandled Errors|Unhandled Rejection|Uncaught Exception/.test(fs.readFileSync(path.join(out, 'vitest.log'), 'utf8'))) fail('Erro não tratado/infraestrutura registrado pelo Vitest. Não aceitar como falha conhecida da baseline.');
  const metadata = { mode: args.mode, head, repo, node: process.versions.node, platform: process.platform, arch: process.arch, base: plan.base, exitCode: result.status, reportSha256: crypto.createHash('sha256').update(fs.readFileSync(reportPath)).digest('hex'), date: new Date().toISOString(), command: [process.execPath, ...argv] };
  write(path.join(out, 'execucao.json'), metadata);
  write(path.join(out, 'nominais.json'), current);
  if (args.mode === 'baseline') {
    console.log(JSON.stringify({ mode: args.mode, failures: current.failures.length, skipped: current.skipped.length, assertions: current.assertions, report: reportPath }));
    if (result.status !== 0) process.exitCode = 1;
    return;
  }
  const ownedPasses = report.testResults.flatMap(suite => {
    const relative = path.relative(app, suite.name).split(path.sep).join('/');
    return (suite.assertionResults ?? []).filter(a => a.status === 'passed').map(a => ({ relative, name: a.fullName }));
  });
  const missing = Object.entries(plan.criteriaByFile).flatMap(([file, ids]) => ids.filter(id => !ownedPasses.some(a => a.relative === file && a.name.split(/[^A-Za-z0-9_-]+/).includes(id))));
  if (args.mode === 'foco') {
    write(path.join(out, 'criterios.json'), { missing, required: plan.requiredCriteria });
    const uncollected = [...plan.newTests, ...plan.regressions].filter(file => !current.suites.includes('platform/apps/workbench-v2/' + file));
    if (uncollected.length) fail('Suítes sem coleta: ' + uncollected.join(', '));
    if (missing.length || current.failures.length || report.testResults.some(s => plan.newTests.includes(path.relative(app, s.name).split(path.sep).join('/')) && (s.assertionResults ?? []).some(a => a.status !== 'passed')) || result.status !== 0) fail('Foco reprovado: falhas ou critérios ausentes/pulados. Ver JSON e log.');
  } else {
    const diff = { newFailures: difference(current.failures, before.failures), resolvedFailures: difference(before.failures, current.failures), newSkips: difference(current.skipped, before.skipped), resolvedSkips: difference(before.skipped, current.skipped), missingCriteria: missing, missingBaselineSuites: difference(before.suites, current.suites) };
    write(path.join(out, 'comparacao.json'), diff);
    if (diff.newFailures.length || diff.newSkips.length || diff.missingBaselineSuites.length || missing.length || (result.status !== 0 && !current.failures.length)) fail('Ampla reprovada: regressão, critério ausente ou infraestrutura. Ver comparacao.json.');
  }
  console.log(`Gate ${args.mode} concluído: ${current.passed.length} aprovados; ${current.failures.length} falhas nominais; ${current.skipped.length} pulados. E2E/build/lint/Windows/homologação seguem gates separados.`);
}
try { main(); } catch (error) { console.error('U1: ' + error.message); process.exitCode = 1; }
