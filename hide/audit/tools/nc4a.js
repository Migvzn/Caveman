// node a/nc4a.js [d|p] : the reference collection page and a product page: structure, values, screenshots. Reads only.
const { launch, open, walk, save, sleep, OUT, fs, summarise } = require('./lib');
const T = require('./tokens');
const BASE = 'https://noclout.fr';
const kinds = process.argv[2] ? [process.argv[2]] : ['d', 'p'];

// Every page of the French storefront is asked with country=FR: without it this network is sent to another market's domain.
async function stayFrench(ctx) {
  await ctx.route((url) => url.host === 'noclout.fr', (route) => {
    const req = route.request();
    if (req.resourceType() !== 'document' || !req.isNavigationRequest()) return route.continue();
    const u = new URL(req.url());
    if (u.searchParams.has('country') || u.pathname.startsWith('/checkouts') || u.pathname.startsWith('/cdn')) return route.continue();
    u.searchParams.set('country', 'FR');
    return route.continue({ url: u.toString() });
  });
}

function inventory(rootSel) {
  const root = document.querySelector(rootSel) || document.body;
  return [...root.querySelectorAll('a, button, input, select, summary, label, [role="button"], [role="tab"]')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; }).slice(0, 140).map((e) => {
    const r = e.getBoundingClientRect();
    return [e.tagName.toLowerCase() + (e.type ? ':' + e.type : ''), String(e.className).slice(0, 44), (e.getAttribute('aria-label') || e.getAttribute('name') || '').slice(0, 26), (e.innerText || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 30), Math.round(r.left) + ',' + Math.round(r.top + scrollY) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)].join(' | ');
  });
}

(async () => {
  fs.mkdirSync(`${OUT}/shots/col`, { recursive: true }); fs.mkdirSync(`${OUT}/shots/pdp`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of kinds) {
    const R = {};
    const { ctx, page, log } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
    await stayFrench(ctx);
    const tiles = async (dir, max) => { const h = await page.evaluate(() => document.documentElement.scrollHeight); const vh = page.viewportSize().height; let i = 0; for (let y = 0; y < h && i < max; y += vh - (kind === 'd' ? 140 : 110)) { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(650); await page.screenshot({ path: `${OUT}/shots/${dir}/${kind}-${String(i).padStart(2, '0')}.png` }); i++; } await page.evaluate(() => window.scrollTo(0, 0)); await sleep(400); return i; };

    if (!process.env.PDP) {
    // ---- collection
    await page.goto(BASE + '/collections/all', { waitUntil: 'load', timeout: 90000 });
    await sleep(2500);
    R.colUrl = page.url();
    R.colFirst = await page.evaluate(() => ({ title: document.title, h1: (document.querySelector('h1') || {}).innerText, cards: document.querySelectorAll('product-card').length, docH: document.documentElement.scrollHeight }));
    await walk(page, 600, 300);
    R.colAfterWalk = await page.evaluate(() => ({ cards: document.querySelectorAll('product-card').length, docH: document.documentElement.scrollHeight, pagination: [...document.querySelectorAll('[class*="pagination"], [class*="load-more"], [class*="infinite"], a[href*="page="]')].slice(0, 6).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 50) + ' ' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 40)) }));
    R.colTiles = await tiles('col', 5);
    R.colGrids = await page.evaluate(T.grids, 'product-card');
    R.colRoles = await page.evaluate(T.roles, { h1: 'main h1', count: '[class*="count"]', toolbar: '[class*="toolbar"], [class*="filters"], [class*="facets"]', filterBtn: 'button[class*="filter"], [class*="filter"] button, sidebar-button', sort: 'select[name*="sort"], [class*="sort"]', cardTitle: 'product-card [class*="title"]', cardPrice: 'product-card [class*="price"]', swatch: 'product-card [class*="swatch"]' });
    R.colInventory = (await page.evaluate(inventory, 'main')).slice(0, 40);
    R.colSections = await page.evaluate(() => [...document.querySelectorAll('main .shopify-section')].map((s) => s.id.replace(/^shopify-section-(template|sections)--\d+__/, '') + ' ' + Math.round(s.getBoundingClientRect().height)));
    R.colNet = summarise(log, ['noclout.fr']); R.colNet = { requests: R.colNet.requests, kb: R.colNet.kb, byType: R.colNet.byType };
    R.colCard = await page.evaluate(() => { const c = document.querySelector('product-card'); return c ? c.outerHTML.replace(/\s(srcset|data-srcset|sizes|style|d)="[^"]*"/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/\s+/g, ' ').slice(0, 2200) : null; });

    }
    // ---- product: the first card that leads to a product
    const href = process.env.PDP || await page.evaluate(() => { const a = document.querySelector('product-card a[href*="/products/"]'); return a ? a.getAttribute('href') : null; });
    R.productHref = href;
    log.reqs.clear();
    await page.goto(BASE + href.split('?')[0], { waitUntil: 'load', timeout: 90000 });
    await sleep(3000);
    R.pdpUrl = page.url();
    await walk(page, 600, 300);
    R.pdpTiles = await tiles('pdp', 9);
    R.pdp = await page.evaluate(() => {
      const rect = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
      const secs = [...document.querySelectorAll('main .shopify-section')].map((s) => s.id.replace(/^shopify-section-(template|sections)--\d+__/, '') + ' ' + Math.round(s.getBoundingClientRect().top + scrollY) + '+' + Math.round(s.getBoundingClientRect().height));
      const form = document.querySelector('form[action*="/cart/add"]');
      const sticky = [...document.querySelectorAll('main *')].filter((e) => getComputedStyle(e).position === 'sticky' && e.getBoundingClientRect().width > 100).slice(0, 8).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 50) + ' top:' + getComputedStyle(e).top + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
      const gallery = document.querySelector('[class*="product-media"], [class*="product__media"], [class*="gallery"], product-media, media-gallery');
      const gimgs = [...document.querySelectorAll('main img')].filter((i) => i.getBoundingClientRect().width > 200).slice(0, 14).map((i) => { const r = i.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top + scrollY) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' nat ' + i.naturalWidth + 'x' + i.naturalHeight + ' ' + (i.currentSrc || '').split('/').pop().slice(0, 44); });
      const custom = [...new Set([...document.querySelectorAll('main *')].map((e) => e.tagName.toLowerCase()).filter((t) => t.includes('-')))];
      return { title: document.title, h1: (document.querySelector('h1') || {}).innerText, h1Rect: rect(document.querySelector('h1')), secs, form: rect(form), sticky, gallery: gallery ? gallery.tagName.toLowerCase() + '.' + String(gallery.className).slice(0, 70) + ' ' + JSON.stringify(rect(gallery)) : null, gimgs, custom, docH: document.documentElement.scrollHeight, variants: (window.ShopifyAnalytics && ShopifyAnalytics.meta && ShopifyAnalytics.meta.product ? ShopifyAnalytics.meta.product.variants.map((v) => v.public_title + ':' + v.price / 100).slice(0, 12) : null) };
    });
    R.pdpRoles = await page.evaluate(T.roles, { h1: 'main h1', price: 'main [class*="price"]', sizeLabel: 'main [class*="variant"] label, main [class*="option"] label, main fieldset label', sizeLegend: 'main fieldset legend, main [class*="option__name"], main [class*="variant"] [class*="title"]', atc: 'main button[name="add"], main form[action*="/cart/add"] button[type="submit"]', buyNow: 'main .shopify-payment-button button', accordion: 'main summary, main accordeon-button, main [class*="accord"] button', desc: 'main [class*="description"] p, main .rte p', sizeGuide: 'main [class*="size-guide"], main [class*="guide"], main a[href*="taille"], main button[class*="size"]' });
    R.pdpInventory = (await page.evaluate(inventory, 'main')).slice(0, 110);
    R.pdpTokens = await page.evaluate(T.tokens);
    R.pdpMedia = await page.evaluate(T.media);
    const net = summarise(log, ['noclout.fr']); R.pdpNet = { requests: net.requests, kb: net.kb, byType: net.byType };
    report[kind] = R;
    await ctx.close();
  }
  await browser.close();
  save(`nc4a-${kinds.join('')}${process.env.PDP ? '-pdp' : ''}.json`, report);
  console.log('saved', kinds.join(''));
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
