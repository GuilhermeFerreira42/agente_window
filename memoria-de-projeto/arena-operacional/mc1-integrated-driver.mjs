import { spawn } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { once } from 'node:events'
const app = 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2', base = 'http://127.0.0.1:5205'
const raiz = await mkdtemp(join(tmpdir(), 'mc1-integrated-'))
const env = { ...process.env, FS_TEST_ROOT: raiz, AGENTE_WINDOW_DATA_DIR: join(raiz, 'data'),
  AGENTE_WINDOW_PROVIDERS_PATH: join(raiz, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(raiz, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(raiz, 'settings.json'),
  M7_CRASH_FIXTURE: '1', MC1_E2E: '0', MC1_REAL: '0' }
for (const key of Object.keys(env)) if (/API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET/i.test(key)) delete env[key]
for (const prefix of ['M1', 'M2', 'M3', 'M5', 'M6', 'M7', 'MEMORY']) { env[`${prefix}_E2E_BASE_URL`] = base; env[`${prefix}_E2E_WORKSPACE`] = raiz }
env.DEBT25_BASE_URL = base; env.DEBT25_WORKSPACE = raiz
const server = spawn(process.execPath, [resolve(app, '../../node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5205', '--strictPort'], { cwd: app, env, windowsHide: true, stdio: 'ignore' })
try {
  let pronto = false
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error('Servidor próprio encerrou antes de ficar pronto')
    try { pronto = (await fetch(base)).ok } catch {}
    if (pronto) break
    await new Promise(r => setTimeout(r, 200))
  }
  if (!pronto) throw new Error('Servidor de teste não iniciou')
  console.info('MC1_INTEGRATED_PROFILE ' + raiz)
  const specs = ['m1_contexto', 'm2_privacidade', 'm3_checkpoint', 'm5_memoria_projeto', 'm6_recuperacao', 'm7_retomada', 'm7_restart', 'memoria_automatica', 'debt25_capacidades'].map(s => `e2e/${s}.spec.ts`)
  const cli = spawn(process.execPath, [resolve(app, '../../node_modules/@playwright/test/cli.js'), 'test', ...specs, '--workers=1', '--output=../../../../arena-operacional/mc1-integrated-artifacts'], { cwd: app, env, windowsHide: true, stdio: 'inherit' })
  const deadline = setTimeout(() => cli.kill('SIGKILL'), 10 * 60_000)
  const [code] = await once(cli, 'exit'); clearTimeout(deadline); process.exitCode = code ?? 1
  await writeFile(new URL('./mc1-integrated-profile.json', import.meta.url), JSON.stringify({ raiz, code, base }, null, 2))
} finally {
  if (server.exitCode === null) { const fim = once(server, 'exit'); server.kill('SIGKILL'); await fim }
}
