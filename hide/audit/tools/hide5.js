// node a/hide5.js : sizes of the things a finger must hit on the phone layout of HIDE (home shop, product page, bottom bars).
const { launch, open, save, sleep } = require('./lib');
(async () => {
  const browser = await launch();
  const out = {};
  for (const [name, path] of [['home', '/'], ['product', '/products/kimono-signature'], ['collection', '/collections/all']]) {
    const { ctx, page } = await open(browser, 'p');
    await ctx.addInitScript(() => { try { sessionStorage.setItem('hide:intro', '1'); } catch (e) { /* ignore */ } });
    await page.goto('http://localhost:4300' + path, { waitUntil: 'load' }); await sleep(1200);
    await page.evaluate(() => window.scrollTo(0, 900)); await sleep(900);
    out[name] = await page.evaluate(() => {
      const box = (sel) => { const all = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0); if (!all.length) return null; const r = all[0].getBoundingClientRect(); return all.length + '× ' + Math.round(r.width) + '×' + Math.round(r.height); };
      const fixed = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.position === 'fixed' && r.width > 200 && r.height > 20 && r.height < 200 && s.visibility !== 'hidden' && +s.opacity > 0.1 && r.bottom > innerHeight - 220 && r.top < innerHeight; }).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height) + ' bottom ' + Math.round(innerHeight - e.getBoundingClientRect().bottom));
      const small = [...document.querySelectorAll('a, button, [role="button"], label.option__value, input[type="checkbox"], select')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && (r.width < 40 || r.height < 40) && r.top < document.documentElement.scrollHeight; });
      const kinds = {}; for (const e of small) { const k = e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]; const r = e.getBoundingClientRect(); (kinds[k] = kinds[k] || { n: 0, size: Math.round(r.width) + '×' + Math.round(r.height), text: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 16) }).n++; }
      return { homeSize: box('.shop-buy__size'), homeAdd: box('.shop-buy__add'), pdpSize: box('.option__value'), atc: box('.atc'), qty: box('.quantity button, .qty button, [class*="quantity"] button'), cardHeart: box('.card .icon-btn, .card__fav, .card [class*="fav"]'), quickAdd: box('.card__quick, [class*="quick"]'), fixedBottom: fixed, vh: innerHeight, smallTargets: Object.entries(kinds).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([k, v]) => k + ' ' + v.size + ' ×' + v.n + ' "' + v.text + '"') };
    });
    await ctx.close();
  }
  await browser.close();
  save('hide5.json', out);
  console.log(JSON.stringify(out, null, 1).slice(0, 3600));
})().catch((e) => { console.error('failed', e.message.slice(0, 400)); process.exit(1); });
