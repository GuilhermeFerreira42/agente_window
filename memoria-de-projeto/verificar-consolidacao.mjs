// Utilitário operacional: inventário/hash e verificação. Não move ou apaga arquivos.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const workspace = 'C:/Users/Usuario/Desktop/arena';
const origem = path.resolve(workspace, 'arena-operacional');
const destino = path.resolve(workspace, 'memoria-de-projeto/arena-operacional');
const manifestPath = path.resolve(workspace, 'memoria-de-projeto/MANIFESTO_CONSOLIDACAO.json');
const modo = process.argv[2];
if (!['preparar', 'verificar'].includes(modo)) throw new Error('Use preparar ou verificar');
const raiz = modo === 'preparar' ? origem : destino;
if (!raiz.startsWith(path.resolve(workspace) + path.sep)) throw new Error('Raiz fora da área autorizada');

function digest(file) {
  const before = fs.statSync(file);
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(file, 'r');
  const buffer = Buffer.allocUnsafe(256 * 1024);
  try {
    let n;
    while ((n = fs.readSync(fd, buffer, 0, buffer.length, null)) !== 0) hash.update(buffer.subarray(0, n));
  } finally { fs.closeSync(fd); }
  const after = fs.statSync(file);
  if (before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new Error('Arquivo mudou durante leitura: ' + file);
  return { bytes: after.size, sha256: hash.digest('hex') };
}
const files = [];
const dirs = [];
function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
    const absolute = path.join(dir, item.name);
    const relative = path.relative(raiz, absolute).split(path.sep).join('/');
    if (item.isSymbolicLink()) throw new Error('Link interno não esperado: ' + relative);
    if (item.isDirectory()) { dirs.push(relative); walk(absolute); }
    else if (item.isFile()) files.push({ path: relative, ...digest(absolute) });
    else throw new Error('Entrada não regular: ' + relative);
  }
}
walk(raiz);
const bytes = files.reduce((n,f) => n + f.bytes, 0);
if (modo === 'preparar') {
  if (fs.existsSync(destino)) throw new Error('Destino já existe');
  const manifesto = { schema: 1, preparedAt: new Date().toISOString(), origem, destino,
    files: files.length, directories: dirs.length, bytes, entries: files, directoryPaths: dirs };
  fs.writeFileSync(manifestPath, JSON.stringify(manifesto), { flag: 'wx' });
  console.log(JSON.stringify({ modo, files: files.length, directories: dirs.length, bytes, manifesto: manifestPath }));
} else {
  const before = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (JSON.stringify(files) !== JSON.stringify(before.entries) || JSON.stringify(dirs) !== JSON.stringify(before.directoryPaths)) {
    throw new Error('Divergência entre inventário original e destino; preservar tudo para diagnóstico');
  }
  const alias = fs.lstatSync(origem);
  if (!alias.isSymbolicLink() || fs.realpathSync(origem) !== fs.realpathSync(destino)) throw new Error('Alias antigo não aponta ao destino');
  const resultado = { verifiedAt: new Date().toISOString(), files: files.length, directories: dirs.length,
    bytes, allSha256Match: true, oldPathIsJunctionToDestination: true,
    manifestSha256: digest(manifestPath).sha256 };
  const report = path.resolve(workspace, 'memoria-de-projeto/VERIFICACAO_CONSOLIDACAO.json');
  fs.writeFileSync(report, JSON.stringify(resultado, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(resultado));
}
