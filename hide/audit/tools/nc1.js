// node a/nc1.js : first visit of the reference home page, on a computer and on a phone. Reads only.
const { launch, open, summarise, walk, save, sleep, OUT, fs } = require('./lib');
const BASE = 'https://noclout.fr';

(async () => {
  fs.mkdirSync(`${OUT}/shots`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of ['d', 'p']) {
    const { ctx, page, log } = await open(browser, kind);
    const t0 = Date.now();
    const resp = await page.goto(BASE + '/?country=FR', { waitUntil: 'load', timeout: 90000 }).catch((e) => ({ err: e.message }));
    const loadMs = Date.now() - t0;
    await sleep(3500);
    const info = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
      const fixed = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky') && vis(e); })
        .map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 70), id: e.id, pos: s.position, top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), z: s.zIndex, bg: s.backgroundColor, text: e.innerText ? e.innerText.replace(/\s+/g, ' ').slice(0, 80) : '' }; })
        .filter((x) => x.w > 20 && x.h > 8).slice(0, 40);
      const dialogs = [...document.querySelectorAll('[role="dialog"], dialog, [aria-modal="true"], [class*="popup"], [class*="modal"], [id*="shopify-pc__banner"], [class*="cookie"], [class*="consent"]')].filter(vis)
        .map((e) => ({ tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 80), id: e.id, text: e.innerText.replace(/\s+/g, ' ').slice(0, 160) })).slice(0, 12);
      const sections = [...document.querySelectorAll('.shopify-section')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.id.replace('shopify-section-', '').replace(/^(template|sections)--\d+__/, ''), top: Math.round(r.top + scrollY), h: Math.round(r.height) }; });
      return { url: location.href, title: document.title, w: innerWidth, h: innerHeight, docH: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth, fixed, dialogs, sections, theme: (window.Shopify || {}).theme, country: (window.Shopify || {}).country, currency: ((window.Shopify || {}).currency || {}).active };
    });
    await page.screenshot({ path: `${OUT}/shots/${kind}-home-0-arrival.png` });
    const docH = await walk(page, 600, 350);
    await sleep(800);
    await page.screenshot({ path: `${OUT}/shots/${kind}-home-1-top-after-walk.png` });
    report[kind] = { status: resp && resp.status ? resp.status() : resp, loadMs, docHAfterWalk: docH, info, net: summarise(log, ['noclout.fr']), errors: log.errors.slice(0, 12), console: [...new Set(log.console)].slice(0, 12), cookies: (await ctx.cookies()).map((c) => c.name + '@' + c.domain).slice(0, 40) };
    await ctx.close();
  }
  await browser.close();
  save('nc1.json', report);
  for (const k of ['d', 'p']) {
    const r = report[k];
    console.log(`\n== ${k} status ${r.status} load ${r.loadMs}ms url ${r.info.url} docH ${r.info.docH} -> ${r.docHAfterWalk} overflowX ${r.info.overflowX} currency ${r.info.currency}`);
    console.log('net', JSON.stringify({ requests: r.net.requests, loaded: r.net.loaded, failed: r.net.failed, kb: r.net.kb, byType: r.net.byType }));
    console.log('hosts ok', JSON.stringify(r.net.byHost));
    console.log('hosts failed', JSON.stringify(r.net.failedHosts));
    console.log('sections', JSON.stringify(r.info.sections));
    console.log('fixed', JSON.stringify(r.info.fixed).slice(0, 2600));
    console.log('dialogs', JSON.stringify(r.info.dialogs).slice(0, 1500));
    console.log('errors', JSON.stringify(r.errors).slice(0, 700), 'console', JSON.stringify(r.console).slice(0, 900));
  }
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
