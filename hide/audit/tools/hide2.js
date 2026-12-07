// node a/hide2.js [port] : the current HIDE theme (local preview) read with the same instruments as the reference site.
const { launch, open, walk, save, sleep, OUT, fs, summarise } = require('./lib');
const T = require('./tokens');
const port = process.argv[2] || '4300';
const BASE = `http://localhost:${port}`;
const PAGES = [['home', '/'], ['collection', '/collections/all'], ['product', '/products/kimono-signature'], ['cart', '/cart'], ['founder', '/pages/founder']];
const ROLES = {
  announcement: '.announcement', navLink: '.nav-desktop__link, .site-header__menu-label', headerIcon: '.site-header .icon-btn', h1: 'main h1:not(.visually-hidden)', h2: 'main h2:not(.visually-hidden)', h3: 'main h3', lead: 'main p',
  button: 'main .btn', cardTitle: '.card__title', cardPrice: '.card__price', footerLink: '.footer__links a', footerHeading: '.footer__col-title', newsletterInput: '.footer input[type="email"], .newsletter input[type="email"]', newsletterButton: '.footer__newsletter button, .newsletter button',
  tab: '.hshop__tab', sizeChip: '.shop-buy__size, .option__value', atc: '.atc, .shop-buy__add', price: '.product__info [data-price-slot], .product__info .price', title: '.product__title', accordion: '.accordion__summary', guide: '.size-guide-link', toolbar: '.toolbar__btn', sort: '.toolbar__sort',
};

(async () => {
  fs.mkdirSync(`${OUT}/shots/hide`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of ['d', 'p']) {
    report[kind] = {};
    for (const [name, path] of PAGES) {
      const { ctx, page, log } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
      await ctx.addInitScript(() => { try { sessionStorage.setItem('hide:intro', '1'); } catch (e) { /* ignore */ } });
      const resp = await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 });
      await sleep(1500);
      const docH = await walk(page, 500, 250);
      await sleep(700);
      const vh = page.viewportSize().height;
      let i = 0;
      if (['home', 'collection', 'product'].includes(name)) {
        for (let y = 0; y < docH && i < 14; y += vh - (kind === 'd' ? 140 : 110)) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(600); await page.screenshot({ path: `${OUT}/shots/hide/${name}-${kind}-${String(i).padStart(2, '0')}.png` }); i++; }
      } else { await page.screenshot({ path: `${OUT}/shots/hide/${name}-${kind}-00.png` }); i = 1; }
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(400);
      const r = { status: resp.status(), docH, tiles: i };
      r.tokens = await page.evaluate(T.tokens);
      r.roles = await page.evaluate(T.roles, ROLES);
      r.grids = await page.evaluate(T.grids, '.card');
      r.media = await page.evaluate(T.media);
      r.layout = await page.evaluate(() => ({
        secs: [...document.querySelectorAll('main > *, #MainContent > *')].map((s) => { const e = s.querySelector('section') || s; const r0 = s.getBoundingClientRect(); const c = s.querySelector('.container'); const cr = c ? c.getBoundingClientRect() : null; const h = s.querySelector('h1:not(.visually-hidden), h2:not(.visually-hidden)'); return { cls: String(e.className).split(' ').slice(0, 2).join('.'), top: Math.round(r0.top + scrollY), h: Math.round(r0.height), container: cr ? Math.round(cr.width) + '@' + Math.round(cr.left) : null, heading: h ? h.innerText.replace(/\s+/g, ' ').slice(0, 50) : '' }; }),
        domNodes: document.querySelectorAll('*').length, scripts: [...document.scripts].map((s) => (s.src || 'inline:' + s.textContent.length).split('/').pop().slice(0, 40)), styles: [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.href.split('/').pop().slice(0, 40)), fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight), htmlClass: document.documentElement.className, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
        fixed: [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return (s.position === 'fixed' || s.position === 'sticky') && r.width > 40 && r.height > 8 && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.right > 0 && r.left < innerWidth; }).slice(0, 14).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ').slice(0, 2).join('.') + ' ' + getComputedStyle(e).position + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + ' top ' + Math.round(e.getBoundingClientRect().top)),
      }));
      const net = summarise(log, ['localhost:' + port, 'localhost']);
      r.net = { requests: net.requests, kb: net.kb, byType: net.byType, hosts: Object.keys(net.byHost), failedHosts: net.failedHosts };
      r.errors = log.errors.slice(0, 5);
      report[kind][name] = r;
      await ctx.close();
    }
  }
  await browser.close();
  save('hide2.json', report);
  for (const k of ['d', 'p']) for (const [n] of PAGES) { const r = report[k][n]; console.log(k, n, r.status, 'docH', r.docH, 'tiles', r.tiles, 'req', r.net.requests, r.net.kb + 'kB', 'dom', r.layout.domNodes, 'errors', r.errors.length); }
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
