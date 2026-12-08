// Assemble main.js, le fichier que charge Obsidian : plugin.js, planet.js et three.js en un seul fichier.
// Usage : node build.mjs [main.js]   (après « npm ci »)
import { build } from 'esbuild';
import { statSync } from 'node:fs';

const out = process.argv[2] || 'main.js';
const res = await build({
  entryPoints: ['plugin.js'],
  outfile: out,
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2020',
  external: ['obsidian', 'electron'],
  minify: true,
  legalComments: 'eof',
  banner: { js: '/* Sillage pour Obsidian : tableau de bord du cahier des charges et planète des projets. Fichier assemblé par build.mjs à partir de plugin.js et planet.js ; three.js (licence MIT) est inclus. */' },
  logLevel: 'warning'
});
if (res.errors.length) process.exit(1);
console.log('main.js écrit : ' + statSync(out).size + ' octets');
