import {mergeConfig} from 'C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/node_modules/vitest/dist/config.js';
import base from 'C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/vitest.config.ts';
const config=mergeConfig(base,{root:'C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/apps/workbench-v2',cacheDir:'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14/cache',resolve:{alias:{'better-sqlite3':'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/execucao-pa-2026-11-13/native/node_modules/better-sqlite3/lib/index.js'}},test:{maxWorkers:1,minWorkers:1}});



config.root='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14';config.test.include=['C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14/reinicio-diagnostico.test.ts'];config.test.setupFiles=['C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/apps/workbench-v2/src/__tests__/setup.ts'];export default config;
