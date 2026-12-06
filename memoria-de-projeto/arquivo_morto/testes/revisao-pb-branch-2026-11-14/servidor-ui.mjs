import fs from 'node:fs';
import {createServer} from 'file:///C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/node_modules/vite/dist/node/index.js';
if(!process.env.AGENTE_WINDOW_TEST_HOME || !process.env.AGENTE_WINDOW_DATA_DIR)throw Error('Perfil isolado obrigatório');
const root='C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/apps/workbench-v2';
const server=await createServer({root,configFile:root+'/vite.config.ts',cacheDir:process.env.AGENTE_WINDOW_TEST_HOME+'/vite-cache',server:{host:'127.0.0.1',port:5189,strictPort:true}});
await server.listen();
fs.writeFileSync(new URL('./servidor-ui-info.json',import.meta.url),JSON.stringify({url:'http://127.0.0.1:5189',pid:process.pid,profile:process.env.AGENTE_WINDOW_TEST_HOME,data:process.env.AGENTE_WINDOW_DATA_DIR}));
console.log('Servidor isolado de revisão em 5189');

