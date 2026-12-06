import {mergeConfig} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/vitest/dist/config.js';
import base from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/vitest.config.ts';
const config=mergeConfig(base,{root:'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/validacao-MM0-2026-11-16',cacheDir:'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/validacao-MM0-2026-11-16/cache-sondas',test:{maxWorkers:1,minWorkers:1}});
config.test.include=['sondas.test.ts'];config.test.setupFiles=['C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/__tests__/setup.ts'];export default config;
