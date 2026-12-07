// Shared helpers for the audit scripts. Output goes to ../data, or to AUDIT_OUT when set.
const { chromium, devices } = require('playwright');
const fs = require('fs');

const OUT = process.env.AUDIT_OUT || require('path').join(__dirname, '..', 'data');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const KINDS = {
  d: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'fr-FR', timezoneId: 'Europe/Paris' },
  p: { ...devices['iPhone 14'], locale: 'fr-FR', timezoneId: 'Europe/Paris' },
};

async function launch(extra = []) {
  return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', ...extra] });
}

// A context with a network log taken from the DevTools protocol (transfer sizes, failures).
async function open(browser, kind, opts = {}) {
  const ctx = await browser.newContext({ ...KINDS[kind], ...opts });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  const reqs = new Map();
  const log = { reqs, errors: [], console: [] };
  cdp.on('Network.requestWillBeSent', (e) => { reqs.set(e.requestId, { url: e.request.url, type: e.type, t0: e.timestamp, initiator: (e.initiator || {}).type }); });
  cdp.on('Network.responseReceived', (e) => { const r = reqs.get(e.requestId); if (r) { r.status = e.response.status; r.mime = e.response.mimeType; r.proto = e.response.protocol; r.fromCache = e.response.fromDiskCache; r.enc = (e.response.headers['content-encoding'] || e.response.headers['Content-Encoding'] || ''); r.cc = (e.response.headers['cache-control'] || ''); } });
  cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) { r.bytes = e.encodedDataLength; r.t1 = e.timestamp; } });
  cdp.on('Network.loadingFailed', (e) => { const r = reqs.get(e.requestId); if (r) { r.failed = e.errorText; r.blockedReason = e.blockedReason; } });
  page.on('pageerror', (e) => log.errors.push(String(e.message).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') log.console.push(m.text().slice(0, 200)); });
  return { ctx, page, cdp, log };
}

function host(u) { try { return new URL(u).host; } catch (e) { return '(data)'; } }

function summarise(log, firstParty) {
  const all = [...log.reqs.values()].filter((r) => !r.url.startsWith('data:') && !r.url.startsWith('blob:'));
  const ok = all.filter((r) => !r.failed && r.status);
  const byType = {};
  for (const r of ok) { const t = r.type || 'Other'; byType[t] = byType[t] || { n: 0, kb: 0 }; byType[t].n++; byType[t].kb += (r.bytes || 0) / 1024; }
  for (const t of Object.keys(byType)) byType[t].kb = Math.round(byType[t].kb);
  const byHost = {};
  for (const r of ok) { const h = host(r.url); byHost[h] = byHost[h] || { n: 0, kb: 0 }; byHost[h].n++; byHost[h].kb += (r.bytes || 0) / 1024; }
  for (const h of Object.keys(byHost)) byHost[h].kb = Math.round(byHost[h].kb);
  const failedHosts = {};
  for (const r of all.filter((x) => x.failed || !x.status)) { const h = host(r.url); failedHosts[h] = (failedHosts[h] || 0) + 1; }
  const isFirst = (h) => firstParty.some((f) => h === f || h.endsWith('.' + f));
  return {
    requests: all.length, loaded: ok.length, failed: all.length - ok.length,
    kb: Math.round(ok.reduce((s, r) => s + (r.bytes || 0), 0) / 1024),
    byType, byHost, failedHosts,
    thirdPartyHostsAttempted: [...new Set(all.map((r) => host(r.url)))].filter((h) => !isFirst(h)).sort(),
  };
}

// Scroll the whole page step by step so lazy content loads, then come back to the top.
async function walk(page, step = 700, wait = 250) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += step) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(wait); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(400);
  return page.evaluate(() => document.documentElement.scrollHeight);
}

function save(name, data) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${name}`, typeof data === 'string' ? data : JSON.stringify(data, null, 1)); }

module.exports = { chromium, devices, OUT, KINDS, sleep, launch, open, host, summarise, walk, save, fs };
