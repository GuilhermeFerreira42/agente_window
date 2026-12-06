import { defineConfig } from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/vitest/dist/config.js';
import react from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@vitejs/plugin-react/dist/index.js';
const modules = 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules';
export default defineConfig({
  root:'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13',
  plugins:[react()],
  cacheDir:'./cache-sondas',
  resolve:{ alias:{ react:modules+'/react', '@testing-library/react':modules+'/@testing-library/react',
    '@testing-library/jest-dom':modules+'/@testing-library/jest-dom' } },
  test:{ globals:true, environment:'jsdom', include:['sondas-cliente.test.tsx'],
    setupFiles:['C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/__tests__/setup.ts'],
    poolOptions:{forks:{execArgv:['--no-experimental-webstorage']}}, maxWorkers:1,minWorkers:1,testTimeout:12000 },
});
