import {createRequire} from 'node:module';
const {chromium}=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const b=await chromium.launch();
const p=await b.newPage();
try {
 await p.goto(new URL('comparacao.html',import.meta.url).href);
 const images=await p.locator('img').evaluateAll(list=>list.map(e=>({src:e.getAttribute('src'),width:e.naturalWidth,height:e.naturalHeight})));
 if (images.length!==11 || images.some(i=>!i.width||!i.height)) throw Error(JSON.stringify(images));
 console.log(images.length+' imagens carregadas no comparativo.');
} finally {await b.close();}
