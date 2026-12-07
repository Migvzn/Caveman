// node a/hide4.js : what the HIDE header does while the page is scrolled down, then up (desktop and phone), with screenshots.
const { launch, open, save, sleep, OUT, fs } = require('./lib');
const BASE = 'http://localhost:4300';
const probe = () => {
  const out = {};
  for (const sel of ['.header-wrapper', '.site-header', '.announcement']) {
    const e = document.querySelector(sel); if (!e) { out[sel] = null; continue; }
    const s = getComputedStyle(e); const r = e.getBoundingClientRect();
    out[sel] = { top: Math.round(r.top), h: Math.round(r.height), pos: s.position, transform: s.transform === 'none' ? '' : s.transform, opacity: s.opacity, vis: s.visibility, bg: s.backgroundColor, color: s.color, blend: s.mixBlendMode, trans: s.transition.slice(0, 90), cls: String(e.className).slice(0, 90), data: Object.keys(e.dataset).map((k) => k + '=' + e.dataset[k]).join(' ').slice(0, 80) };
  }
  out.html = document.documentElement.className; out.y = Math.round(scrollY);
  return out;
};
(async () => {
  fs.mkdirSync(`${OUT}/shots/hix`, { recursive: true });
  const browser = await launch();
  const res = {};
  for (const kind of ['d', 'p']) {
    for (const [name, path] of [['home', '/'], ['product', '/products/kimono-signature']]) {
      const { ctx, page } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
      await ctx.addInitScript(() => { try { sessionStorage.setItem('hide:intro', '1'); } catch (e) { /* ignore */ } });
      await page.goto(BASE + path, { waitUntil: 'load' }); await sleep(1200);
      const r = { top: await page.evaluate(probe) };
      const wheel = async (dy) => { const steps = Math.ceil(Math.abs(dy) / 100); for (let i = 0; i < steps; i++) { await page.evaluate((d) => window.scrollBy(0, d), Math.sign(dy) * 100); await sleep(30); } await sleep(900); };
      await wheel(1500); r.down = await page.evaluate(probe); await page.screenshot({ path: `${OUT}/shots/hix/${kind}-${name}-header-down.png` });
      await wheel(-300); r.up = await page.evaluate(probe); await page.screenshot({ path: `${OUT}/shots/hix/${kind}-${name}-header-up.png` });
      res[kind + '-' + name] = r;
      await ctx.close();
    }
  }
  await browser.close();
  save('hide4.json', res);
  for (const k of Object.keys(res)) for (const st of ['top', 'down', 'up']) console.log(k, st, JSON.stringify(res[k][st]).slice(0, 900));
})().catch((e) => { console.error('failed', e.message.slice(0, 500)); process.exit(1); });
