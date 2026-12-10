// Test de fumée : lance-le contre un serveur démarré avec -Demo -NoBrowser.
//   pwsh -File server.ps1 -Demo -NoBrowser -Port 47821 -DataDir <dossier de test>
//   node tests/smoke.mjs "http://127.0.0.1:47821/?t=<jeton>" [dossier-captures]
// Vérifie les protections de l'API, puis l'interface dans Chromium (Playwright).
import http from 'node:http';
import { createRequire } from 'node:module';

// require() suit NODE_PATH : Playwright peut être installé globalement.
const { chromium } = createRequire(import.meta.url)('playwright');

const url = process.argv[2];
const shots = process.argv[3] || '';
if (!url) { console.error('usage: node tests/smoke.mjs <url avec ?t=jeton> [dossier-captures]'); process.exit(2); }
const u = new URL(url);
const token = u.searchParams.get('t');
const port = Number(u.port);
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'OK  ' : 'ECHEC'} ${name}${extra ? ' : ' + extra : ''}`); if (!ok) failed++; };

function raw(method, path, headers = {}, body = '') {
  return new Promise((resolve, reject) => {
    const extra = body ? { 'Content-Length': Buffer.byteLength(body) } : {};
    const req = http.request({ host: '127.0.0.1', port, method, path, headers: { Host: `127.0.0.1:${port}`, ...extra, ...headers }, setHost: false }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

const H = { 'X-WS-Token': token, 'X-WS-Client': 'smoketest01' };

// --- API et protections
let r = await raw('GET', '/');
check('page servie', r.status === 200 && /Claude Workstation/.test(r.body));
check('CSP stricte sur la page', /script-src 'self'/.test(r.headers['content-security-policy'] || ''));
r = await raw('GET', '/api/state');
check('API sans jeton refusée', r.status === 403);
r = await raw('GET', '/api/state', { ...H, 'X-WS-Token': 'a'.repeat(64) });
check('API avec mauvais jeton refusée', r.status === 403);
r = await raw('GET', '/api/state', { ...H, Host: `evil.example:${port}` });
check('Host étranger refusé (DNS rebinding)', r.status === 403);
r = await raw('POST', '/api/action', { ...H, Origin: 'https://evil.example', 'Content-Type': 'application/json' }, '{"action":"quit"}');
check('Origine étrangère refusée', r.status === 403);
r = await raw('GET', '/api/state', { ...H, 'Sec-Fetch-Site': 'cross-site' });
check('Requête cross-site refusée', r.status === 403);
r = await raw('OPTIONS', '/api/action', { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' });
check('Pré-vol CORS refusé', r.status >= 400 && !r.headers['access-control-allow-origin']);
r = await raw('GET', '/../server.ps1');
check('Fichier hors liste refusé', r.status === 404);
r = await raw('GET', '/%2e%2e/config.default.json');
check('Chemin encodé refusé', r.status === 404);
r = await raw('GET', '/api/state', H);
const state = JSON.parse(r.body);
check('État lisible avec jeton', r.status === 200 && Array.isArray(state.projects), `${state.projects.length} projets`);
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json' }, JSON.stringify({ action: 'open-claude', id: '../../etc' }));
check('Identifiant de cible invalide refusé', r.status === 400 && /bad-request/.test(r.body));
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json' }, JSON.stringify({ action: 'rm -rf', id: 'root' }));
check('Action inconnue refusée', r.status === 400 && /bad-request/.test(r.body));
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json' }, JSON.stringify({ action: 'open-explorer', id: 'root' }));
check('Action connue acceptée', r.status === 200 && /"ok":true/.test(r.body));
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json' }, JSON.stringify({ action: 'new-project', name: 'a&calc', template: 'empty' }));
check('Nom de projet dangereux refusé', r.status === 400 && /invalid-name/.test(r.body));
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json' }, JSON.stringify({ action: 'new-project', name: 'ok-name', template: 'clone', url: 'https://x.test/a&calc' }));
check('Adresse de dépôt dangereuse refusée', r.status === 400 && /invalid-url|missing-tool/.test(r.body));
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'text/plain' }, '{"action":"quit"}');
check('Action sans JSON refusée', r.status === 400);
r = await raw('POST', '/api/action', { ...H, 'Content-Type': 'application/json', 'Transfer-Encoding': 'chunked' }, '');
check('Corps sans longueur refusé', r.status === 400);
r = await raw('GET', '/api/metrics', H);
const m = JSON.parse(r.body);
check('Mesures', r.status === 200 && m.memory && m.memory.total > 0, `RAM ${(m.memory.total / 2 ** 30).toFixed(1)} Go, disques ${m.disks.length}`);

// --- Interface
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of [[1366, 728], [1280, 640], [390, 800]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: shots ? 2 : 1 });
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`${w}x${h} ${msg.text()}`); });
  page.on('pageerror', (e) => errors.push(`${w}x${h} ${e.message}`));
  await page.goto(url);
  await page.waitForSelector('.project');
  await page.waitForTimeout(3600);
  check(`URL nettoyée du jeton (${w}x${h})`, !page.url().includes('t='));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check(`Pas de débordement horizontal (${w}x${h})`, !overflow);
  if (w >= 1280) {
    const fits = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight);
    check(`Tient sans défilement de page (${w}x${h})`, fits);
  }
  if (shots) await page.screenshot({ path: `${shots}/accueil-${w}x${h}.png` });
  if (w === 1366) {
    await page.click('.project:nth-child(2) .p-main');
    const label = await page.textContent('.launch-btn.primary .lb-sub');
    check('Sélection d’un projet comme cible', /dans /.test(label), label);
    await page.click('.launch-btn.primary');
    await page.waitForSelector('.toast');
    check('Action Claude Code (démo)', /Claude Code s’ouvre/.test(await page.textContent('.toast')));
    if (shots) await page.screenshot({ path: `${shots}/cible-et-message.png` });
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    await page.waitForSelector('dialog[open]');
    await page.fill('#new-name', 'mon projet');
    await page.click('label.tpl:has(input[value="next"])');
    await page.click('#btn-create');
    check('Validation du nom (espace refusé)', await page.isVisible('#new-name-err'));
    await page.fill('#new-name', 'nouvelle-boutique');
    check('Erreur effacée à la correction', !(await page.isVisible('#new-name-err')));
    if (shots) await page.screenshot({ path: `${shots}/nouveau-projet.png` });
    await page.click('#btn-create');
    await page.waitForSelector('dialog[open]', { state: 'detached' });
    check('Création lancée (démo)', /Installation de nouvelle-boutique/.test(await page.textContent('.toasts')));
    await page.click('#btn-ram');
    await page.waitForSelector('#ram-pop:not([hidden])');
    check('Détail mémoire', (await page.$$('#top-list li')).length > 0);
    if (shots) await page.screenshot({ path: `${shots}/memoire.png` });
    await page.keyboard.press('Escape');
    await page.fill('#search', 'zzz');
    check('Recherche sans résultat', /Aucun projet ne correspond/.test(await page.textContent('#projects-empty')));
    await page.fill('#search', '');
  }
  await page.close();
}
check('Aucune erreur dans la console', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(failed ? `\n${failed} vérification(s) en échec` : '\nTout est vert');
process.exit(failed ? 1 : 0);
