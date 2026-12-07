// node a/hide3.js [d|p] [port] : the interactions of the current HIDE theme (local preview), observed like the reference site's.
const { launch, open, save, sleep, OUT, fs } = require('./lib');
const { observe, digest, overlays, runningAnims } = require('./ix');
const kinds = process.argv[2] && process.argv[2] !== 'all' ? [process.argv[2]] : ['d', 'p'];
const BASE = `http://localhost:${process.argv[3] || '4300'}`;

(async () => {
  fs.mkdirSync(`${OUT}/shots/hix`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of kinds) {
    const R = {};
    const { ctx, page } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
    const shot = (name) => page.screenshot({ path: `${OUT}/shots/hix/${kind}-${name}.png` }).catch(() => {});
    const press = async (loc) => { if (kind === 'p') await loc.tap({ timeout: 5000 }); else await loc.click({ timeout: 5000 }); };
    const step = async (name, fn) => { try { R[name] = await fn(); } catch (e) { R[name] = { error: String(e.message).split('\n')[0].slice(0, 200) }; } console.log(`\n[${kind}] ${name}:`, JSON.stringify(R[name]).slice(0, 1900)); };

    // first visit: the intro
    await step('intro', async () => {
      const t0 = Date.now();
      await page.goto(BASE + '/', { waitUntil: 'commit' });
      const seen = [];
      while (Date.now() - t0 < 9000) {
        const s = await page.evaluate(() => { const i = document.querySelector('.intro, [data-intro], #Intro'); if (!i) return 'none'; const c = getComputedStyle(i); return c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05 ? 'hidden' : 'shown o' + Math.round(+c.opacity * 100) / 100; }).catch(() => 'loading');
        if (!seen.length || seen[seen.length - 1][1] !== s) seen.push([Date.now() - t0, s]);
        await sleep(120);
      }
      const anims = await page.evaluate(runningAnims);
      return { states: seen.slice(0, 14), running: digest(anims).slice(0, 8), htmlClass: await page.evaluate(() => document.documentElement.className) };
    });
    await shot('home-after-intro');

    await step('global', async () => page.evaluate(() => {
      const tiny = [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).length; return t && parseFloat(s.fontSize) < 10.5 && e.getBoundingClientRect().width > 0; }).slice(0, 8).map((e) => e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).slice(0, 40) + ' ' + getComputedStyle(e).fontSize + ' "' + e.textContent.trim().slice(0, 24) + '"');
      const hdr = document.querySelector('.site-header'); const hs = getComputedStyle(hdr); const wrap = document.querySelector('.header-wrapper'); const ws = wrap ? getComputedStyle(wrap) : null;
      return { tiny, cursor: getComputedStyle(document.body).cursor, header: { h: Math.round(hdr.getBoundingClientRect().height), bg: hs.backgroundColor, blend: hs.mixBlendMode, wrapPos: ws ? ws.position : null, wrapBlend: ws ? ws.mixBlendMode : null, behavior: hdr.dataset.behavior || (wrap && wrap.dataset.behavior) }, reveals: document.querySelectorAll('[data-reveal]').length, revealTrans: (() => { const r = document.querySelector('[data-reveal]'); return r ? getComputedStyle(r).transition.slice(0, 140) : null; })(), ambient: [...document.querySelectorAll('body *')].filter((e) => /blur\(/.test(getComputedStyle(e).filter)).slice(0, 5).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30) + ' ' + getComputedStyle(e).filter), infinite: document.getAnimations().filter((a) => a.effect && a.effect.getTiming().iterations === Infinity).map((a) => (a.animationName || '') + ' ' + a.effect.getTiming().duration + 'ms on ' + (a.effect.target ? a.effect.target.tagName.toLowerCase() + '.' + String(a.effect.target.className && a.effect.target.className.baseVal !== undefined ? a.effect.target.className.baseVal : a.effect.target.className).slice(0, 30) : '')).slice(0, 10) };
    }));

    await step('headerOnScroll', async () => {
      const read = () => page.evaluate(() => { const w = document.querySelector('.header-wrapper') || document.querySelector('.site-header'); const r = w.getBoundingClientRect(); const s = getComputedStyle(w); const h = document.querySelector('.site-header'); const c = getComputedStyle(h); return { y: Math.round(scrollY), top: Math.round(r.top), h: Math.round(r.height), tr: s.transform === 'none' ? '' : s.transform, bg: c.backgroundColor, cls: (w.className + ' | ' + h.className).replace(/\s+/g, ' ').slice(0, 110) }; });
      const out = [await read()];
      for (const dy of [300, 600, 900, -200, -500, -1400]) { await page.mouse.move(300, 400); await page.mouse.wheel(0, dy); await sleep(900); out.push({ dy, ...(await read()) }); }
      return out;
    });
    await page.evaluate(() => window.scrollTo(0, 0)); await sleep(600);

    await step('menu', async () => {
      if (kind === 'd') { const item = page.locator('.nav-desktop__item:has(.mega) .nav-desktop__link').first(); if (!(await item.count())) return { megaNone: true }; const r = await observe(page, () => item.hover()); await shot('mega'); const mega = await page.evaluate(() => { const m = [...document.querySelectorAll('.mega')].find((x) => getComputedStyle(x).visibility !== 'hidden' && +getComputedStyle(x).opacity > 0.5); if (!m) return null; const b = m.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), top: Math.round(b.top), bg: getComputedStyle(m).backgroundColor, links: m.querySelectorAll('a').length, img: m.querySelectorAll('img').length }; }); await page.mouse.move(700, 700); await sleep(600); return { anims: digest(r.anims), mega }; }
      const r = await observe(page, () => press(page.locator('[data-drawer-open="MenuDrawer"]:visible').first())); await shot('menu-open'); const d = await page.evaluate(() => { const p = document.querySelector('#MenuDrawer .drawer__panel'); const b = p.getBoundingClientRect(); return { x: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), bg: getComputedStyle(p).backgroundColor, links: [...p.querySelectorAll('a, button, summary')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20)).slice(0, 24) }; }); const c = await observe(page, () => page.keyboard.press('Escape')); return { open: digest(r.anims), panel: d, close: digest(c.anims).slice(0, 5), escapeCloses: !(await page.evaluate(() => document.querySelector('#MenuDrawer').classList.contains('is-open'))) };
    });

    await step('search', async () => { const r = await observe(page, () => press(page.locator('[data-drawer-open="SearchDrawer"]:visible').first())); await shot('search'); const typed = await observe(page, () => page.locator('#SearchInput').pressSequentially('kimono', { delay: 60 }), { settle: 1500 }); await shot('search-results'); const res = await page.evaluate(() => { const p = document.querySelector('#PredictiveResults'); return p ? { links: p.querySelectorAll('a').length, text: p.innerText.replace(/\s+/g, ' ').slice(0, 120) } : null; }); const c = await observe(page, () => page.keyboard.press('Escape')); return { open: digest(r.anims), typed: digest(typed.anims).slice(0, 4), res, close: digest(c.anims).slice(0, 4) }; });

    await step('shop', async () => {
      const first = page.locator('.hshop__item').first(); await first.scrollIntoViewIfNeeded(); await sleep(700);
      let hover = null; if (kind === 'd') { const h = await observe(page, () => first.locator('.card__visual').hover()); hover = digest(h.anims); await shot('card-hover'); }
      const tab = await observe(page, () => press(page.locator('.hshop__tab').nth(1))); await sleep(300);
      await press(page.locator('.hshop__tab').first()); await sleep(600);
      const size = await observe(page, () => press(first.locator('.shop-buy__size', { hasText: 'A2' })));
      const t0 = Date.now(); const labels = []; const btn = first.locator('.shop-buy__add');
      const poll = (async () => { while (Date.now() - t0 < 2200) { const l = await btn.evaluate((e) => e.innerText.trim().slice(0, 20) + (e.getAttribute('aria-busy') === 'true' ? ' (busy)' : '')).catch(() => '?'); if (!labels.length || labels[labels.length - 1][1] !== l) labels.push([Date.now() - t0, l]); await sleep(80); } })();
      const add = await observe(page, () => press(btn), { waits: [40, 160, 400, 800], settle: 1200 }); await poll;
      await shot('bag-with-item');
      const bag = await page.evaluate(() => { const p = document.querySelector('#CartDrawer .drawer__panel'); const b = p.getBoundingClientRect(); const s = getComputedStyle(p); return { x: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), bg: s.backgroundColor, text: p.innerText.replace(/\s+/g, ' ').slice(0, 420), buttons: [...p.querySelectorAll('button, a')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 22) + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)).slice(0, 16) }; });
      const close = await observe(page, () => page.keyboard.press('Escape'));
      return { hover, tab: digest(tab.anims).slice(0, 5), size: digest(size.anims).slice(0, 5), labels, add: digest(add.anims, 10), bag, close: digest(close.anims).slice(0, 5), escapeCloses: !(await page.evaluate(() => document.querySelector('#CartDrawer').classList.contains('is-open'))) };
    });

    // product page
    await page.goto(BASE + '/products/kimono-signature', { waitUntil: 'load' }); await sleep(1500);
    await step('pdp', async () => {
      const g = await page.evaluate(() => { const gal = document.querySelector('.gallery'); const tr = document.querySelector('.gallery__track'); const s = getComputedStyle(tr); const info = document.querySelector('.product__info'); const grid = document.querySelector('.product__grid'); return { track: s.display + ' cols:' + s.gridTemplateColumns.slice(0, 50) + ' gap:' + s.gap + ' overflow:' + s.overflowX + ' snap:' + s.scrollSnapType, items: tr.children.length, gallery: Math.round(gal.getBoundingClientRect().width) + 'x' + Math.round(gal.getBoundingClientRect().height), info: Math.round(info.getBoundingClientRect().width) + 'x' + Math.round(info.getBoundingClientRect().height) + ' ' + getComputedStyle(info).position, grid: getComputedStyle(grid).gridTemplateColumns.slice(0, 60), blocks: [...info.children].map((c) => String(c.className).split(' ').slice(0, 2).join('.') + ':' + Math.round(c.getBoundingClientRect().height)).slice(0, 22) }; });
      const zoomBtn = page.locator('.gallery__zoom:visible').first(); let zoom = null;
      if (await zoomBtn.count()) { const z = await observe(page, () => press(zoomBtn), { settle: 800 }); await shot('zoom'); const c = await observe(page, () => page.keyboard.press('Escape')); zoom = { open: digest(z.anims).slice(0, 5), close: digest(c.anims).slice(0, 3) }; }
      const size = await observe(page, () => press(page.locator('.option__value:visible', { hasText: 'A2' }).first())); await shot('size');
      const after = await page.evaluate(() => ({ atc: document.querySelector('.atc').innerText.trim(), url: location.search, price: (document.querySelector('[data-price-slot]') || {}).innerText }));
      const guide = await observe(page, () => press(page.locator('.size-guide-link:visible').first()), { settle: 900 }); await shot('guide');
      const guideInfo = await page.evaluate(() => { const d = [...document.querySelectorAll('dialog[open], .dialog.is-open, .drawer.is-open')].pop(); return d ? d.tagName.toLowerCase() + '.' + String(d.className).slice(0, 40) + ' ' + d.innerText.replace(/\s+/g, ' ').slice(0, 200) : location.pathname; });
      const gc = await observe(page, () => page.keyboard.press('Escape'));
      if (!page.url().includes('/products/')) { await page.goBack(); await sleep(1000); }
      const acc = page.locator('.accordion__summary:visible').first(); await acc.scrollIntoViewIfNeeded(); const a = await observe(page, () => press(acc));
      const atc = page.locator('.atc:visible').first(); await atc.scrollIntoViewIfNeeded(); await sleep(300);
      const add = await observe(page, () => press(atc), { waits: [40, 160, 400, 800], settle: 1200 }); await shot('pdp-bag');
      await page.keyboard.press('Escape'); await sleep(500);
      await page.mouse.wheel(0, 1600); await sleep(900); await shot('pdp-scrolled');
      const sticky = await page.evaluate(() => { const s = document.querySelector('.sticky-buy'); if (!s) return null; const b = s.getBoundingClientRect(); const c = getComputedStyle(s); return { shown: c.visibility !== 'hidden' && +c.opacity > 0.5 && b.top < innerHeight, rect: Math.round(b.left) + ',' + Math.round(b.top) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height), trans: c.transition.slice(0, 100) }; });
      return { g, zoom, size: digest(size.anims).slice(0, 5), after, guide: digest(guide.anims).slice(0, 5), guideInfo, guideClose: digest(gc.anims).slice(0, 3), accordion: digest(a.anims).slice(0, 5), add: digest(add.anims, 8), sticky };
    });
    await page.evaluate(async () => { await fetch('/cart/clear.js', { method: 'POST' }).catch(() => {}); });
    report[kind] = R;
    await ctx.close();
  }
  await browser.close();
  save(`hide3-${kinds.join('')}.json`, report);
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
