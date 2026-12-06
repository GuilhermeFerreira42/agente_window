import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'MANIFESTO.json'), 'utf8'));
  if (!Array.isArray(manifest.files) || !manifest.files.length) throw new Error('Manifesto vazio.');
  const seen = new Set();
  for (const f of manifest.files) {
    if (typeof f.path !== 'string' || f.path.includes('\\') || path.isAbsolute(f.path) || f.path.split('/').some(x => !x || x === '.' || x === '..') || seen.has(f.path)) throw new Error('Path inválido/repetido no manifesto.');
    seen.add(f.path);
    const p = path.join(root, f.path);
    if (fs.lstatSync(p).isSymbolicLink()) throw new Error('Link não permitido: ' + f.path);
    const data = fs.readFileSync(p);
    if (data.length !== f.bytes || crypto.createHash('sha256').update(data).digest('hex') !== f.sha256) throw new Error('Conteúdo divergente: ' + f.path);
  }
  console.log(`Pacote íntegro: ${seen.size} arquivos conferidos. Integridade não significa implementação/homologação.`);
} catch (e) { console.error(e.message); process.exitCode = 1; }
