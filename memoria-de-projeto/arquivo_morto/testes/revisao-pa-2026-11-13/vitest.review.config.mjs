import {defineConfig} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/vitest/dist/config.js';
import react from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@vitejs/plugin-react/dist/index.js';
const product='C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2';
const review='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pa-2026-11-13';
const modules='C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules';
export default defineConfig({root:product,cacheDir:review+'/cache',plugins:[react()],resolve:{alias:{vitest:modules+'/vitest/dist/index.js',react:modules+'/react','@testing-library/react':modules+'/@testing-library/react'}},test:{globals:true,environment:'jsdom',setupFiles:[product+'/src/__tests__/setup.ts'],include:process.env.PA_PROBES==='1'?[review+'/*.test.{ts,tsx}']:['src/server/session-persistence/index.test.ts','src/services/sessions/sessionsClient.test.ts','src/services/sessions/SessionPersistenceNotice.test.tsx'],pool:'forks',maxWorkers:1,minWorkers:1,poolOptions:{forks:{execArgv:['--no-experimental-webstorage']}},testTimeout:20000,hookTimeout:20000}});
