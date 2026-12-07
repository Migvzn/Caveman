// node a/cov.js <label> <url> [d|p] : how much of the loaded script and style code is actually run or applied during a full visit of one page
// (load, wait, scroll to the bottom). Sizes are those of the uncompressed source text.
const { launch, open, walk, save, sleep } = require('./lib');
const [label, url, kind = 'd'] = process.argv.slice(2);
const host = new URL(url).host.replace(/^www\./, '');
const first = (u) => { try { const h = new URL(u).host; return h.includes(host) || h.includes('cdn.shopify.com') || h.startsWith('localhost'); } catch (e) { return true; } };
const name = (u) => { try { const x = new URL(u); return (x.pathname.split('/').pop() || x.host).slice(0, 44) || 'inline'; } catch (e) { return 'inline'; } };

function usedJs(entry) {
  const len = entry.source ? entry.source.length : 0;
  if (!len) return { total: 0, used: 0 };
  const mark = new Uint8Array(len);
  const ranges = [];
  for (const f of entry.functions || []) for (const r of f.ranges || []) ranges.push(r);
  ranges.sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);
  for (const r of ranges) mark.fill(r.count > 0 ? 1 : 0, r.startOffset, Math.min(len, r.endOffset));
  let used = 0; for (let i = 0; i < len; i++) used += mark[i];
  return { total: len, used };
}

(async () => {
  const browser = await launch();
  const { ctx, page } = await open(browser, kind);
  await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousScripts: true });
  await page.coverage.startCSSCoverage({ resetOnNavigation: false });
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await sleep(3500);
  await walk(page, 600, 220);
  await sleep(1500);
  const js = await page.coverage.stopJSCoverage();
  const css = await page.coverage.stopCSSCoverage();
  const rows = { js: {}, css: {} };
  for (const e of js) { const u = usedJs(e); if (!u.total) continue; const k = (e.url && !e.url.startsWith(url.split('?')[0]) ? name(e.url) : 'inline (in the page)') + (first(e.url || url) ? '' : ' [other host]'); const r = rows.js[k] || (rows.js[k] = { total: 0, used: 0 }); r.total += u.total; r.used += u.used; }
  for (const e of css) { const total = e.text ? e.text.length : 0; if (!total) continue; const used = (e.ranges || []).reduce((s, r) => s + (r.end - r.start), 0); const k = (e.url && !e.url.startsWith(url.split('?')[0]) ? name(e.url) : 'inline (in the page)'); const r = rows.css[k] || (rows.css[k] = { total: 0, used: 0 }); r.total += total; r.used += used; }
  const sum = (o) => { const t = Object.values(o).reduce((s, r) => s + r.total, 0); const u = Object.values(o).reduce((s, r) => s + r.used, 0); return { files: Object.keys(o).length, totalKb: Math.round(t / 1024), usedKb: Math.round(u / 1024), unusedKb: Math.round((t - u) / 1024), unusedPct: t ? Math.round((t - u) / t * 100) : 0 }; };
  const top = (o) => Object.entries(o).map(([k, r]) => ({ file: k, totalKb: Math.round(r.total / 1024), unusedKb: Math.round((r.total - r.used) / 1024), unusedPct: Math.round((r.total - r.used) / r.total * 100) })).sort((a, b) => b.unusedKb - a.unusedKb).slice(0, 8);
  const out = { label, url, kind, js: sum(rows.js), css: sum(rows.css), jsTop: top(rows.js), cssTop: top(rows.css) };
  save(`perf/cov-${label}-${kind}.json`, out);
  console.log(JSON.stringify(out));
  await ctx.close(); await browser.close();
})().catch((e) => { console.error('failed', e.message.slice(0, 500)); process.exit(1); });
