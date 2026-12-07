// node a/resp.js <site> : the same three pages looked at on other screens (Android phone, tablet upright, tablet lying, large screen).
// site = hide (local preview) or nc (reference). Screenshots in nc/shots/resp/, figures in nc/resp-<site>.json.
const { chromium, devices } = require('playwright');
const { save, sleep, OUT, fs } = require('./lib');
const site = process.argv[2] || 'hide';
const SITES = {
  hide: { base: 'http://localhost:4300', pages: [['home', '/'], ['collection', '/collections/all'], ['product', '/products/kimono-signature']], card: '.card', header: '.site-header', hero: '.hero', h1: 'main h1:not(.visually-hidden), .hero h1, .hero h2', init: () => { try { sessionStorage.setItem('hide:intro', '1'); } catch (e) { /* ignore */ } } },
  nc: { base: 'https://noclout.fr', q: 'country=FR', pages: [['home', '/'], ['collection', '/collections/all'], ['product', '/products/darker-zip']], card: 'product-card', header: 'header-component', hero: '.nd_card, [class*="nd_card"], .ndc', h1: 'main h1, main h2', init: () => {} },
};
const S = SITES[site];
const SCREENS = [
  ['android', { ...devices['Pixel 7'] }],
  ['tablet', { ...devices['iPad Mini'] }],
  ['tablet-wide', { ...devices['iPad Mini landscape'] }],
  ['large', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }],
];
(async () => {
  fs.mkdirSync(`${OUT}/shots/resp`, { recursive: true });
  const browser = await chromium.launch();
  const out = {};
  for (const [sname, opts] of SCREENS) {
    out[sname] = {};
    const ctx = await browser.newContext({ ...opts, deviceScaleFactor: 1, locale: 'fr-FR' });
    await ctx.addInitScript(S.init);
    for (const [pname, path] of S.pages) {
      const page = await ctx.newPage();
      const url = S.base + path + (S.q ? '?' + S.q : '');
      try {
        await page.goto(url, { waitUntil: 'load', timeout: 70000 });
        await sleep(2500);
        const r = await page.evaluate(({ card, header, hero, h1 }) => {
          const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 20 && b.height > 20 && s.visibility !== 'hidden' && s.display !== 'none'; };
          const cards = [...document.querySelectorAll(card)].filter(vis);
          const first = cards[0] ? cards[0].getBoundingClientRect() : null;
          const row = first ? cards.filter((c) => Math.abs(c.getBoundingClientRect().top - first.top) < 4) : [];
          const hd = document.querySelector(header); const hr = [...document.querySelectorAll(hero)].find(vis); const t = [...document.querySelectorAll(h1)].find(vis);
          const wide = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 4).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0].slice(0, 30) + ' →' + Math.round(e.getBoundingClientRect().right));
          return { vw: innerWidth, vh: innerHeight, pageWidth: document.documentElement.scrollWidth, sideways: document.documentElement.scrollWidth > innerWidth + 1, columns: row.length, cardW: first ? Math.round(first.width) : null, cardH: first ? Math.round(first.height) : null, gap: row.length > 1 ? Math.round(row[1].getBoundingClientRect().left - row[0].getBoundingClientRect().right) : null, edge: first ? Math.round(first.left) : null, headerH: hd ? Math.round(hd.getBoundingClientRect().height) : null, heroH: hr ? Math.round(hr.getBoundingClientRect().height) : null, heroW: hr ? Math.round(hr.getBoundingClientRect().width) : null, h1: t ? getComputedStyle(t).fontSize + ' ' + getComputedStyle(t).fontFamily.split(',')[0].slice(0, 20) + ' "' + t.innerText.replace(/\s+/g, ' ').slice(0, 26) + '"' : null, body: getComputedStyle(document.body).fontSize, beyond: wide };
        }, { card: S.card, header: S.header, hero: S.hero, h1: S.h1 });
        out[sname][pname] = r;
        await page.screenshot({ path: `${OUT}/shots/resp/${site}-${sname}-${pname}.png` });
        if (pname !== 'home') { await page.evaluate(() => window.scrollTo(0, innerHeight * 0.9)); await sleep(900); await page.screenshot({ path: `${OUT}/shots/resp/${site}-${sname}-${pname}-2.png` }); }
      } catch (e) { out[sname][pname] = { error: String(e.message).split('\n')[0].slice(0, 140) }; }
      await page.close();
      if (site === 'nc') await sleep(6000);
    }
    await ctx.close();
  }
  await browser.close();
  save(`resp-${site}.json`, out);
  for (const s of Object.keys(out)) for (const p of Object.keys(out[s])) console.log(s, p, JSON.stringify(out[s][p]));
})().catch((e) => { console.error('failed', e.message.slice(0, 500)); process.exit(1); });
