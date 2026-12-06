import {mergeConfig} from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/vitest/dist/config.js';
import base from 'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/vitest.config.ts';
const config=mergeConfig(base,{root:'C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2',cacheDir:'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/reteste-c1-rodada2-2026-11-16/cache',resolve:{alias:{'better-sqlite3':'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/execucao-pa-2026-11-13/native/node_modules/better-sqlite3/lib/index.js'}},test:{maxWorkers:1,minWorkers:1}});








config.resolve.alias.unshift({find:'react',replacement:'C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/react'});config.root='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/reteste-c1-rodada2-2026-11-16';config.test.include=['C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/reteste-c1-rodada2-2026-11-16/handshake.test.tsx'];config.test.setupFiles=['C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/__tests__/setup.ts'];export default config;





