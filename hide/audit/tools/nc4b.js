// node a/nc4b.js [d|p] : a product page of the reference site used as a visitor would: gallery, size, add to bag, bag, first checkout screen.
// No form is filled and nothing is ordered; the bag is emptied at the end.
const { launch, open, save, sleep, OUT, fs, summarise } = require('./lib');
const { observe, digest, overlays } = require('./ix');
const BASE = 'https://noclout.fr';
const PDP = process.env.PDP || '/products/darker-zip';
const kinds = process.argv[2] ? [process.argv[2]] : ['d', 'p'];
const only = (process.env.ONLY || '').split(',').filter(Boolean);

(async () => {
  fs.mkdirSync(`${OUT}/shots/buy`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of kinds) {
    const R = {};
    const { ctx, page, log } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
    await ctx.route((url) => url.host === 'noclout.fr', (route) => {
      const req = route.request();
      if (req.resourceType() !== 'document' || !req.isNavigationRequest()) return route.continue();
      const u = new URL(req.url());
      if (u.searchParams.has('country') || u.pathname.startsWith('/checkouts') || u.pathname.startsWith('/cdn')) return route.continue();
      u.searchParams.set('country', 'FR');
      return route.continue({ url: u.toString() });
    });
    const shot = (name) => page.screenshot({ path: `${OUT}/shots/buy/${kind}-${name}.png` }).catch(() => {});
    const press = async (loc) => { if (kind === 'p') await loc.tap({ timeout: 6000 }); else await loc.click({ timeout: 6000 }); };
    const step = async (name, fn) => { if (only.length && !only.includes(name)) return; if (name !== 'popup') { const c = await closePopup().catch(() => ''); if (c && c !== 'not shown') { console.log('  (e-mail window: ' + c + ')'); await sleep(700); } } try { R[name] = await fn(); } catch (e) { R[name] = { error: String(e.message).split('\n')[0].slice(0, 220) }; } console.log(`\n[${kind}] ${name}:`, JSON.stringify(R[name]).slice(0, 2400)); };
    const closePopup = async () => page.evaluate(() => { const p = document.querySelector('.ncp.is-open'); if (!p) return 'not shown'; const b = [...p.querySelectorAll('button, [role="button"], a')].find((x) => x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().width < 70 && !/submit/.test(x.type || '') && !x.closest('form')); if (b) { b.click(); return 'closed with ' + b.tagName.toLowerCase() + '.' + String(b.className).slice(0, 30) + ' "' + (b.getAttribute('aria-label') || b.innerText).trim().slice(0, 20) + '"'; } return 'open, no close control found'; });

    await page.goto(BASE + PDP, { waitUntil: 'load', timeout: 90000 });
    await sleep(2500);
    await shot('0-arrival');

    // the e-mail window: when does it come
    await step('popup', async () => {
      const seen = async () => page.evaluate(() => { const p = document.querySelector('.ncp.is-open'); if (!p) return null; const box = [...p.querySelectorAll('*')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 200 && r.height > 120).sort((a, b) => a.width * a.height - b.width * b.height)[0]; const s = getComputedStyle(p); return { box: box ? Math.round(box.width) + 'x' + Math.round(box.height) : null, veil: s.backgroundColor, blur: s.backdropFilter, text: p.innerText.replace(/\s+/g, ' ').slice(0, 170), inputs: p.querySelectorAll('input').length }; });
      const t0 = Date.now(); let got = null;
      while (Date.now() - t0 < 30000 && !(got = await seen())) await sleep(500);
      const res = got ? { appearedAfterMs: Date.now() - t0 + 2500, withoutAnyAction: true, ...got } : { appearedWithin32s: false };
      if (!got) { await page.mouse.move(300, 400); await page.mouse.wheel(0, 1200); const t1 = Date.now(); while (Date.now() - t1 < 10000 && !(got = await seen())) await sleep(400); if (got) Object.assign(res, { appearedAfterScrollMs: Date.now() - t1, ...got }); }
      if (got) { const { runningAnims, digest: dg } = require('./ix'); res.anims = dg(await page.evaluate(runningAnims)).slice(0, 5); await sleep(600); await shot('popup'); }
      res.close = await closePopup(); await sleep(800);
      res.afterClose = await page.evaluate(() => !!document.querySelector('.ncp.is-open'));
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(600);
      return res;
    });

    // gallery
    await step('gallery', async () => {
      const g = await page.evaluate(() => { const m = document.querySelector('product-media, product-media-carousel'); const s = getComputedStyle(m); const car = document.querySelector('product-media-carousel'); const cs = car ? getComputedStyle(car) : null; const thumbs = [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return (e.tagName === 'BUTTON' || e.tagName === 'A' || e.tagName === 'LI') && r.width >= 16 && r.width <= 60 && r.height >= 16 && r.height <= 70 && e.querySelector('img'); }); return { tag: m.tagName.toLowerCase(), cls: m.className.slice(0, 80), display: s.display, cols: s.gridTemplateColumns.slice(0, 60), gap: s.gap, carousel: car ? { display: cs.display, w: Math.round(car.getBoundingClientRect().width), h: Math.round(car.getBoundingClientRect().height), slides: car.querySelectorAll('.carousel__slide, .carousel__container > *').length, dots: car.querySelectorAll('carousel-dots *').length } : null, thumbs: thumbs.length, thumb0: thumbs[0] ? thumbs[0].tagName + '.' + String(thumbs[0].className).slice(0, 50) + ' ' + Math.round(thumbs[0].getBoundingClientRect().left) + ',' + Math.round(thumbs[0].getBoundingClientRect().top) + ' ' + Math.round(thumbs[0].getBoundingClientRect().width) + 'x' + Math.round(thumbs[0].getBoundingClientRect().height) : null, mediaCount: document.querySelectorAll('product-media img, product-media video, product-media-carousel img').length, rail: [...document.querySelectorAll('main img')].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 8 && r.width < 60 && r.left < 140 && r.top < 700; }).slice(0, 3).map((i) => { const chain = []; let e = i; for (let k = 0; k < 4 && e; k++) { chain.push(e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 34)); e = e.parentElement; } const r = i.getBoundingClientRect(); return chain.join(' < ') + ' ' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }), railBox: (() => { const i = [...document.querySelectorAll('main img')].find((x) => { const r = x.getBoundingClientRect(); return r.width > 8 && r.width < 60 && r.left < 140 && r.top < 700; }); if (!i) return null; let e = i; for (let k = 0; k < 6 && e; k++) { const s2 = getComputedStyle(e); if (s2.position === 'sticky' || s2.position === 'fixed' || s2.position === 'absolute') return e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 40) + ' ' + s2.position + ' top:' + s2.top; e = e.parentElement; } return 'static'; })() }; });
      return g;
    });
    await step('zoom', async () => { const btn = page.locator('product-media img:visible').first(); if (!(await btn.count())) return { none: true }; const r = await observe(page, () => press(btn), { settle: 900 }); await shot('zoom'); r.anims = digest(r.anims); const closed = await observe(page, () => page.keyboard.press('Escape')); r.close = digest(closed.anims).slice(0, 4); r.stillOpen = (await page.evaluate(overlays)).map((o) => o.el.slice(0, 50)).slice(0, 3); if (r.stillOpen.some((x) => /modal/.test(x))) { await page.locator('product-modal [class*="close"]:visible, product-modal button:visible').first().click({ timeout: 3000 }).catch(() => {}); await sleep(600); } return r; });

    // size, guide, accordion
    await step('size', async () => {
      const pill = page.locator('variant-picker label.pill:visible', { hasText: /^\s*M\s*$/ }).first();
      const before = await page.evaluate(() => [...document.querySelectorAll('variant-picker label.pill')].map((l) => { const s = getComputedStyle(l); const i = document.getElementById(l.getAttribute('for')) || l.querySelector('input'); return l.innerText.trim() + '|' + (l.className.includes('selected') ? 'sel' : '') + '|' + (i && i.disabled ? 'disabled' : '') + '|' + (l.className.includes('disabled') || l.className.includes('unavailable') ? 'unavail' : '') + '|' + s.backgroundColor + '|' + s.color + '|' + s.borderTopColor + '|' + s.textDecorationLine + '|' + s.opacity; }));
      const r = await observe(page, () => press(pill));
      const after = await page.evaluate(() => { const l = [...document.querySelectorAll('variant-picker label.pill')].find((x) => x.innerText.trim() === 'M'); const s = getComputedStyle(l); return { cls: l.className.replace(/\s+/g, ' '), bg: s.backgroundColor, color: s.color, border: s.borderTopColor + ' ' + s.borderTopWidth, shadow: s.boxShadow.slice(0, 60), url: location.search, atc: (document.querySelector('.product-form__btn') || {}).innerText, price: (document.querySelector('product-info [class*="price"]') || {}).innerText }; });
      await shot('size-chosen');
      return { before, after, anims: digest(r.anims) };
    });
    await step('guide', async () => { const b = page.locator('main button:visible', { hasText: 'Trouver ma taille' }).first(); if (!(await b.count())) return { none: true }; const r = await observe(page, () => press(b), { settle: 1200 }); await shot('size-guide'); r.anims = digest(r.anims); r.text = await page.evaluate(() => { const o = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width > 250 && e.getBoundingClientRect().height > 250 && e.getBoundingClientRect().left < innerWidth && e.getBoundingClientRect().right > 0 && +getComputedStyle(e).opacity > 0.5 && e.innerText && /taille|cm|poids/i.test(e.innerText)); const e = o[o.length - 1]; return e ? e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 40) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + ' @' + Math.round(e.getBoundingClientRect().left) + ': ' + e.innerText.replace(/\s+/g, ' ').slice(0, 320) : null; }); const c = await observe(page, () => page.keyboard.press('Escape')); r.escapeCloses = !(await page.evaluate(() => !!document.querySelector('#srab-modal.srab-visible'))); if (!r.escapeCloses) { const c2 = await observe(page, () => page.evaluate(() => { const m = document.querySelector('#srab-modal'); const b = m.querySelector('[id*="close"], [class*="close"], [aria-label*="ermer"]'); window.__closedWith = b ? (b.id || b.className) : 'backdrop'; (b || m).click(); })); r.closedWith = await page.evaluate(() => String(window.__closedWith).slice(0, 40)); r.closeAnims = digest(c2.anims.filter((a) => /srab/.test(a.el))).slice(0, 4); } r.stillOpen = (await page.evaluate(() => !!document.querySelector('#srab-modal.srab-visible'))); return r; });
    await step('accordion', async () => { const a = page.locator('product-info accordeon-button:visible, product-info summary:visible').first(); if (!(await a.count())) return { none: true }; await a.scrollIntoViewIfNeeded(); await sleep(400); const label = (await a.innerText()).replace(/\s+/g, ' ').slice(0, 40); const r = await observe(page, () => press(a)); await shot('accordion'); return { label, anims: digest(r.anims) }; });

    // add to bag
    await step('add', async () => {
      const b = page.locator('button.product-form__btn:visible').first();
      await b.scrollIntoViewIfNeeded(); await sleep(400);
      const style = await b.evaluate((e) => { const s = getComputedStyle(e); return { text: e.innerText.trim(), w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height), bg: s.backgroundColor, radius: s.borderRadius, font: s.fontSize + ' ' + s.fontWeight, trans: s.transition.slice(0, 120) }; });
      const t0 = Date.now(); let label = [];
      const poll = (async () => { while (Date.now() - t0 < 2500) { label.push([Date.now() - t0, await b.evaluate((e) => e.innerText.trim().slice(0, 24) + (e.disabled ? ' (disabled)' : '') + (e.className.includes('load') ? ' (loading)' : '')).catch(() => '?')]); await sleep(120); } })();
      const r = await observe(page, () => press(b), { waits: [40, 160, 400, 800, 1300], settle: 1500 });
      await poll;
      await shot('bag-with-item');
      const labels = []; for (const [t, l] of label) if (!labels.length || labels[labels.length - 1][1] !== l) labels.push([t, l]);
      const bag = await page.evaluate(() => { const d = document.querySelector('#moonbundle-cart-drawer'); const c = d ? d.querySelector('.moonbundle-cart-drawer-content') : null; if (!c) return null; const r0 = c.getBoundingClientRect(); const s = getComputedStyle(c); return { x: Math.round(r0.left), w: Math.round(r0.width), h: Math.round(r0.height), bg: s.backgroundColor, radius: s.borderRadius, shadow: s.boxShadow.slice(0, 80), text: c.innerText.replace(/\s+/g, ' ').slice(0, 700), buttons: [...c.querySelectorAll('button, a')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.innerText || x.getAttribute('aria-label') || x.className).toString().replace(/\s+/g, ' ').trim().slice(0, 26) + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)).slice(0, 26), count: (document.querySelector('#CartCount') || {}).innerText }; });
      return { style, labels, anims: digest(r.anims, 18), opened: r.opened.map((o) => o.el.slice(0, 60) + ' ' + o.w + 'x' + o.h + ' @' + o.x + ' ' + o.bg), bag };
    });
    await step('qty', async () => { const plus = page.locator('#moonbundle-cart-drawer button:visible').filter({ hasText: /^\s*\+\s*$/ }).first(); const alt = page.locator('#moonbundle-cart-drawer [class*="plus"]:visible, #moonbundle-cart-drawer [aria-label*="ugment"]:visible, #moonbundle-cart-drawer [class*="increase"]:visible').first(); const target = (await plus.count()) ? plus : alt; if (!(await target.count())) return { none: true }; const r = await observe(page, () => press(target), { settle: 1600 }); await shot('bag-qty-2'); return { anims: digest(r.anims), text: await page.evaluate(() => document.querySelector('#moonbundle-cart-drawer .moonbundle-cart-drawer-content').innerText.replace(/\s+/g, ' ').slice(0, 420)), count: await page.evaluate(() => (document.querySelector('#CartCount') || {}).innerText) }; });

    // first checkout screen: looked at, nothing typed
    await step('checkout', async () => {
      const b = page.locator('#moonbundle-cart-drawer button:visible, #moonbundle-cart-drawer a:visible').filter({ hasText: /paiement|commander|checkout/i }).first();
      if (!(await b.count())) return { none: true };
      log.reqs.clear();
      const t0 = Date.now();
      await Promise.all([page.waitForURL(/checkouts|checkout/, { timeout: 25000 }).catch(() => {}), press(b)]);
      await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
      await sleep(3500);
      await shot('checkout');
      const info = await page.evaluate(() => ({ url: location.host + location.pathname.replace(/[A-Za-z0-9_-]{16,}/g, '…'), title: document.title, h: [...document.querySelectorAll('h1, h2, h3')].map((x) => x.innerText.trim().slice(0, 40)).filter(Boolean).slice(0, 14), inputs: [...document.querySelectorAll('input, select')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.getAttribute('placeholder') || x.getAttribute('aria-label') || x.name || x.type || '').slice(0, 26)).slice(0, 24), buttons: [...document.querySelectorAll('button, [role="button"]')].filter((x) => x.getBoundingClientRect().width > 60).map((x) => (x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean).slice(0, 16), font: getComputedStyle(document.body).fontFamily.slice(0, 60), bg: getComputedStyle(document.body).backgroundColor, cols: innerWidth, docH: document.documentElement.scrollHeight }));
      const net = summarise(log, ['noclout.fr']);
      return { ms: Date.now() - t0, info, net: { requests: net.requests, kb: net.kb, failedHosts: net.failedHosts } };
    });

    // leave the bag empty
    await step('cleanup', async () => { await page.goto(BASE + '/cart', { waitUntil: 'load', timeout: 60000 }).catch(() => {}); await sleep(1500); await shot('cart-page'); const page0 = await page.evaluate(() => ({ url: location.pathname, h1: (document.querySelector('h1') || {}).innerText, text: (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 300) })); const res = await page.evaluate(async () => { const r = await fetch('/cart/clear.js', { method: 'POST', headers: { 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => ({})); return { status: r.status, items: j.item_count }; }); return { page0, res }; });

    report[kind] = R;
    await ctx.close();
  }
  await browser.close();
  save(`nc4b-${kinds.join('')}${only.length ? '-' + only.join('_') : ''}.json`, report);
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
