// node a/perf.js <label> <url> <d|p> [runs] : loading and scrolling measured in a real browser, the same way for every site.
// Conditions (always reported with the figures): headless Chromium, no graphics card (software rendering), cold cache each run.
//   d = 1440x900, no slowdown.  p = iPhone 14 emulation, processor slowed 4x, network 1.6 Mbit/s down, 750 kbit/s up, 150 ms latency.
// Env: MENU, BAG = selectors pressed to time an interaction; WAITSEL = selector awaited before measuring; SCROLL=0 to skip the scroll.
const { launch, open, summarise, save, sleep, fs, OUT } = require('./lib');
const [label, url, kind = 'd', runsArg = '3'] = process.argv.slice(2);
const runs = +runsArg;
const firstParty = [new URL(url).host.replace(/^www\./, '')];

function observers() {
  window.__m = { lcp: null, cls: 0, clsEntries: 0, longtasks: [], loaf: [], events: [], fcp: null, shifts: [] };
  const m = window.__m;
  const po = (type, fn, opts = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...opts }); } catch (e) { /* not supported */ } };
  po('largest-contentful-paint', (e) => { m.lcp = { t: Math.round(e.startTime), size: e.size, tag: e.element ? e.element.tagName.toLowerCase() : '', cls: e.element ? String(e.element.className).slice(0, 50) : '', url: (e.url || '').split('?')[0].split('/').pop().slice(0, 60) }; });
  let winStart = 0, winLast = 0, win = 0;
  po('layout-shift', (e) => { if (e.hadRecentInput) return; if (e.startTime - winLast > 1000 || e.startTime - winStart > 5000) { win = 0; winStart = e.startTime; } winLast = e.startTime; win += e.value; m.cls = Math.max(m.cls, win); m.clsEntries++; if (e.value > 0.01) m.shifts.push({ t: Math.round(e.startTime), v: Math.round(e.value * 1000) / 1000, src: (e.sources || []).slice(0, 2).map((s) => s.node && s.node.tagName ? s.node.tagName.toLowerCase() + '.' + String(s.node.className).slice(0, 30) : '?') }); });
  po('longtask', (e) => { m.longtasks.push([Math.round(e.startTime), Math.round(e.duration)]); });
  po('long-animation-frame', (e) => { m.loaf.push({ t: Math.round(e.startTime), d: Math.round(e.duration), block: Math.round(e.blockingDuration), scripts: (e.scripts || []).slice(0, 3).map((s) => ((s.sourceURL || s.invoker || '').split('?')[0].split('/').slice(-1)[0] || '').slice(0, 40) + ':' + Math.round(s.duration)) }); });
  po('paint', (e) => { if (e.name === 'first-contentful-paint') m.fcp = Math.round(e.startTime); });
  po('event', (e) => { if (e.interactionId) m.events.push({ id: e.interactionId, name: e.name, d: Math.round(e.duration), t: Math.round(e.startTime), input: Math.round(e.processingStart - e.startTime), proc: Math.round(e.processingEnd - e.processingStart) }); }, { durationThreshold: 16 });
}

function startFrames() { window.__fgen = (window.__fgen || 0) + 1; const gen = window.__fgen; const arr = []; let on = true; window.__fstop = () => { on = false; return arr; }; const tick = (t) => { if (!on || gen !== window.__fgen) return; arr.push(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }

function frameStats(ts) {
  if (!ts || ts.length < 5) return null;
  const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]);
  const sorted = [...d].sort((a, b) => a - b);
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  const total = ts[ts.length - 1] - ts[0];
  return { frames: d.length, seconds: Math.round(total / 100) / 10, fps: Math.round(d.length / total * 10000) / 10, median: Math.round(q(0.5) * 10) / 10, p95: Math.round(q(0.95) * 10) / 10, worst: Math.round(sorted[sorted.length - 1]), over25: d.filter((x) => x > 25).length, over50: d.filter((x) => x > 50).length, over100: d.filter((x) => x > 100).length, pctOver25: Math.round(d.filter((x) => x > 25).length / d.length * 1000) / 10 };
}

async function one(browser, run) {
  const { ctx, page, cdp, log } = await open(browser, kind);
  await page.addInitScript(observers);
  // the early-access window is kept closed (a visitor who already closed it): it opens after 10 s and would cover the timed gestures
  await ctx.addInitScript(() => { try { localStorage.setItem('hide:ncp', JSON.stringify({ d: Date.now() })); } catch (e) {} });
  if (kind === 'p') {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  }
  const res = { run };
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'load', timeout: 120000 }).catch((e) => { res.gotoError = String(e.message).split('\n')[0].slice(0, 120); });
  res.loadWall = Date.now() - t0;
  if (process.env.WAITSEL) await page.waitForSelector(process.env.WAITSEL, { timeout: 15000 }).catch(() => {});
  await sleep(kind === 'p' ? 7000 : 5000);
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; return { ttfb: Math.round(n.responseStart), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), htmlKb: Math.round((n.encodedBodySize || 0) / 1024), htmlDecodedKb: Math.round((n.decodedBodySize || 0) / 1024), dom: document.querySelectorAll('*').length, now: Math.round(performance.now()) }; });
  const m0 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m)));
  const tbt = (list, from, to) => list.filter(([t]) => t >= from && t <= to).reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
  res.load = { ...nav, fcp: m0.fcp, lcp: m0.lcp, cls: Math.round(m0.cls * 1000) / 1000, shifts: m0.shifts.slice(0, 5), longtasks: m0.longtasks.length, longestTask: Math.max(0, ...m0.longtasks.map((x) => x[1])), tbt: tbt(m0.longtasks, m0.fcp || 0, nav.now), loaf: m0.loaf.length, loafWorst: Math.max(0, ...m0.loaf.map((x) => x.d)), loafBlocking: m0.loaf.reduce((s, x) => s + x.block, 0), loafTop: [...m0.loaf].sort((a, b) => b.d - a.d).slice(0, 3) };
  const net0 = summarise(log, firstParty);
  res.net = { requests: net0.requests, loaded: net0.loaded, failed: net0.failed, kb: net0.kb, byType: net0.byType, hostsOk: Object.keys(net0.byHost).length, failedHosts: Object.keys(net0.failedHosts).length };

  // a window that opens by itself a few seconds after arrival is awaited and closed first, so that it does not stop the scroll
  if (process.env.POPUP_OPEN && process.env.POPUP_CLOSE) {
    const tp = Date.now();
    const seen = await page.waitForSelector(process.env.POPUP_OPEN, { timeout: +(process.env.POPUP_WAIT || 14000) }).then(() => true).catch(() => false);
    res.popup = { seen, afterLoadMs: res.loadWall + (kind === 'p' ? 7000 : 5000) + (Date.now() - tp) };
    if (seen) { const c = page.locator(process.env.POPUP_CLOSE).first(); if (kind === 'p') await c.tap({ timeout: 5000 }).catch(() => {}); else await c.click({ timeout: 5000 }).catch(() => {}); await sleep(900); res.popup.closed = !(await page.locator(process.env.POPUP_OPEN).first().isVisible().catch(() => false)); }
  }
  // scrolling: frames while the page is scrolled down with a wheel gesture at a steady speed
  if (process.env.SCROLL !== '0') {
    const mark = await page.evaluate(() => performance.now());
    const docH = await page.evaluate(() => document.documentElement.scrollHeight);
    const vp = page.viewportSize();
    const dist = Math.min(docH - vp.height, 6000);
    await page.evaluate(startFrames);
    await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(vp.width / 2), y: Math.round(vp.height / 2), yDistance: -dist, speed: 1100, gestureSourceType: 'mouse', repeatCount: 1 }).catch((e) => { res.scrollError = String(e.message).slice(0, 100); });
    let ts = await page.evaluate(() => window.__fstop());
    let end = await page.evaluate(() => ({ now: performance.now(), y: Math.round(scrollY) }));
    if (end.y < 200 && dist > 500) { // the page did not move (something kept the wheel): one more try from another point of the screen
      res.scrollRetry = true; await sleep(2500);
      await page.evaluate(startFrames);
      await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(vp.width * 0.25), y: Math.round(vp.height * 0.7), yDistance: -dist, speed: 1100, gestureSourceType: 'mouse', repeatCount: 1 }).catch((e) => { res.scrollError = String(e.message).slice(0, 100); });
      ts = await page.evaluate(() => window.__fstop());
      end = await page.evaluate(() => ({ now: performance.now(), y: Math.round(scrollY) }));
    }
    const m1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m)));
    res.scroll = { asked: dist, reached: end.y, ...frameStats(ts), longtasks: m1.longtasks.filter(([t]) => t >= mark).length, tbt: tbt(m1.longtasks, mark, end.now), loaf: m1.loaf.filter((x) => x.t >= mark).length, loafWorst: Math.max(0, ...m1.loaf.filter((x) => x.t >= mark).map((x) => x.d)), loafTop: m1.loaf.filter((x) => x.t >= mark).sort((a, b) => b.d - a.d).slice(0, 3), clsDuring: Math.round((m1.cls - m0.cls) * 1000) / 1000 };
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(900);
  }

  // interactions: frames and response time while a panel opens
  res.ix = {};
  for (const [name, sel] of [['menu', process.env.MENU], ['search', process.env.SEARCH], ['bag', process.env.BAG]]) {
    if (!sel) continue;
    try {
      const loc = page.locator(sel).filter({ visible: true }).first(); // first visible match: the theme also has a hidden twin (desktop hamburger, bottom bar)
      await page.evaluate(() => { window.__m.events = []; });
      await page.evaluate(startFrames);
      if (kind === 'p') await loc.tap({ timeout: 8000 }); else await loc.click({ timeout: 8000 });
      await sleep(1100);
      const ts = await page.evaluate(() => window.__fstop());
      const ev = await page.evaluate(() => window.__m.events);
      const byId = {}; for (const e of ev) byId[e.id] = Math.max(byId[e.id] || 0, e.d);
      res.ix[name] = { frames: frameStats(ts), interaction: Math.max(0, ...Object.values(byId)), events: ev.slice(0, 4) };
      await page.keyboard.press('Escape'); await sleep(700);
      if (process.env['CLOSE_' + name.toUpperCase()]) { const c = page.locator(process.env['CLOSE_' + name.toUpperCase()]).first(); if (await c.isVisible().catch(() => false)) { if (kind === 'p') await c.tap().catch(() => {}); else await c.click().catch(() => {}); await sleep(700); } }
    } catch (e) { res.ix[name] = { error: String(e.message).split('\n')[0].slice(0, 140) }; }
  }
  await ctx.close();
  return res;
}

(async () => {
  const browser = await launch();
  const all = [];
  for (let i = 0; i < runs; i++) { all.push(await one(browser, i + 1)); await sleep(1500); }
  await browser.close();
  const med = (arr) => { const s = arr.filter((x) => typeof x === 'number' && !Number.isNaN(x)).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
  const pick = (f) => med(all.map(f));
  const summary = {
    label, url, kind, runs,
    ttfb: pick((r) => r.load.ttfb), fcp: pick((r) => r.load.fcp), lcp: pick((r) => r.load.lcp && r.load.lcp.t), lcpEl: all[0].load.lcp, cls: pick((r) => r.load.cls), tbt: pick((r) => r.load.tbt), longestTask: pick((r) => r.load.longestTask), loaf: pick((r) => r.load.loaf), loafWorst: pick((r) => r.load.loafWorst), dcl: pick((r) => r.load.dcl), load: pick((r) => r.load.load), dom: pick((r) => r.load.dom), htmlKb: pick((r) => r.load.htmlKb), htmlDecodedKb: pick((r) => r.load.htmlDecodedKb),
    requests: pick((r) => r.net.requests), failed: pick((r) => r.net.failed), kb: pick((r) => r.net.kb), byType: all[0].net.byType,
    scrollFps: pick((r) => r.scroll && r.scroll.fps), scrollMedian: pick((r) => r.scroll && r.scroll.median), scrollP95: pick((r) => r.scroll && r.scroll.p95), scrollWorst: pick((r) => r.scroll && r.scroll.worst), scrollOver25pct: pick((r) => r.scroll && r.scroll.pctOver25), scrollOver50: pick((r) => r.scroll && r.scroll.over50), scrollOver100: pick((r) => r.scroll && r.scroll.over100), scrollTbt: pick((r) => r.scroll && r.scroll.tbt), scrollLoaf: pick((r) => r.scroll && r.scroll.loaf), scrollLoafWorst: pick((r) => r.scroll && r.scroll.loafWorst), scrollReached: pick((r) => r.scroll && r.scroll.reached), scrollCls: pick((r) => r.scroll && r.scroll.clsDuring),
    menuMs: pick((r) => r.ix.menu && r.ix.menu.interaction), menuFps: pick((r) => r.ix.menu && r.ix.menu.frames && r.ix.menu.frames.fps), menuWorst: pick((r) => r.ix.menu && r.ix.menu.frames && r.ix.menu.frames.worst),
    searchMs: pick((r) => r.ix.search && r.ix.search.interaction), searchFps: pick((r) => r.ix.search && r.ix.search.frames && r.ix.search.frames.fps), searchWorst: pick((r) => r.ix.search && r.ix.search.frames && r.ix.search.frames.worst),
    bagMs: pick((r) => r.ix.bag && r.ix.bag.interaction), bagFps: pick((r) => r.ix.bag && r.ix.bag.frames && r.ix.bag.frames.fps), bagWorst: pick((r) => r.ix.bag && r.ix.bag.frames && r.ix.bag.frames.worst),
  };
  fs.mkdirSync(`${OUT}/perf`, { recursive: true });
  save(`perf/${label}-${kind}.json`, { summary, runs: all });
  console.log(JSON.stringify(summary));
  console.log('shifts', JSON.stringify(all[0].load.shifts).slice(0, 400));
  console.log('loafTop load', JSON.stringify(all[0].load.loafTop).slice(0, 500));
  if (all[0].scroll) console.log('loafTop scroll', JSON.stringify(all[0].scroll.loafTop).slice(0, 500));
  console.log('ix', JSON.stringify(all.map((r) => r.ix)).slice(0, 900));
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
