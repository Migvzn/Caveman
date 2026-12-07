// node a/nc3.js [d|p] : the interactions of the reference home page, as a visitor does them. Nothing is submitted.
const { launch, open, save, sleep, OUT, fs } = require('./lib');
const { observe, digest, overlays } = require('./ix');
const BASE = 'https://noclout.fr';
const kinds = process.argv[2] ? [process.argv[2]] : ['d', 'p'];
const only = (process.env.ONLY || '').split(',').filter(Boolean);

(async () => {
  fs.mkdirSync(`${OUT}/shots/ix`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of kinds) {
    const R = {};
    const { ctx, page } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
    const shot = (name) => page.screenshot({ path: `${OUT}/shots/ix/${kind}-${name}.png` }).catch(() => {});
    const press = async (sel) => { const l = page.locator(sel).first(); if (kind === 'p') await l.tap({ timeout: 6000 }); else await l.click({ timeout: 6000 }); };
    const step = async (name, fn) => { if (only.length && !only.includes(name)) return; try { R[name] = await fn(); } catch (e) { R[name] = { error: String(e.message).split('\n')[0].slice(0, 200) }; } console.log(`\n[${kind}] ${name}:`, JSON.stringify(R[name], null, 0).slice(0, 2300)); };
    await page.goto(BASE + '/?country=FR', { waitUntil: 'load', timeout: 90000 });
    await sleep(3000);

    // 1. the announcement bar: what it says and how often it changes
    await step('announcement', async () => {
      const seen = [];
      const t0 = Date.now();
      while (Date.now() - t0 < 16000) {
        const txt = await page.evaluate(() => { const bar = document.querySelector('announcement-bar'); if (!bar) return null; const mid = innerWidth / 2; const r = bar.getBoundingClientRect(); const e = document.elementFromPoint(mid, r.top + r.height / 2); return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 70) : null; });
        if (!seen.length || seen[seen.length - 1].txt !== txt) seen.push({ t: Date.now() - t0, txt });
        await sleep(200);
      }
      const css = await page.evaluate(() => { const bar = document.querySelector('announcement-bar'); const inner = bar.querySelector('.carousel__container, [class*="track"], [class*="slide"]'); const s = inner ? getComputedStyle(inner) : null; const b = getComputedStyle(bar); return { h: Math.round(bar.getBoundingClientRect().height), font: b.fontSize + ' ' + b.fontWeight, inner: inner ? String(inner.className).slice(0, 60) : null, trans: s ? s.transition.slice(0, 120) : null, slides: bar.querySelectorAll('[class*="slide"], .carousel__item').length }; });
      return { changes: seen, css };
    });

    // 2. the header while the page scrolls down, then up
    await step('headerOnScroll', async () => {
      const read = () => page.evaluate(() => { const g = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { top: Math.round(r.top), h: Math.round(r.height), tr: c.transform === 'none' ? '' : c.transform, bg: c.backgroundColor, sh: c.boxShadow === 'none' ? '' : 'shadow', bf: c.backdropFilter === 'none' ? '' : c.backdropFilter }; }; return { y: Math.round(scrollY), bar: g('[id$="__announcement-bar"]'), header: g('[id$="__header"]'), inner: g('header-component'), cats: g('nav-categories'), html: document.documentElement.className.slice(0, 80) }; });
      const out = [await read()];
      for (const dy of [300, 500, 800, -200, -400, -1300]) { await page.mouse.move(400, 400); await page.mouse.wheel(0, dy); await sleep(900); out.push({ dy, ...(await read()) }); }
      return out;
    });
    await page.evaluate(() => window.scrollTo(0, 0)); await sleep(700);

    // 3. the menu
    await step('menuOpen', async () => { const r = await observe(page, () => press('button.hamburger')); await shot('menu-open'); r.menu = await page.evaluate(() => { const d = document.querySelector('#DrawerMenu'); const r0 = d.getBoundingClientRect(); const s = getComputedStyle(d); const links = [...d.querySelectorAll('a, button')].filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < innerWidth).map((e) => (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 28)).filter(Boolean); return { x: Math.round(r0.left), w: Math.round(r0.width), h: Math.round(r0.height), bg: s.backgroundColor, trans: s.transition.slice(0, 140), cls: d.className.slice(0, 90), links: links.slice(0, 44) }; }); r.anims = digest(r.anims); return r; });
    await step('menuSub', async () => { const target = page.locator('#DrawerMenu drawer-menu-page-link, #DrawerMenu [class*="page-link"]').first(); if (!(await target.count())) return { none: true }; const r = await observe(page, () => (kind === 'p' ? target.tap({ timeout: 5000 }) : target.click({ timeout: 5000 }))); await shot('menu-sub'); r.anims = digest(r.anims); return r; });
    await step('menuClose', async () => { const r = await observe(page, () => page.keyboard.press('Escape')); let left = await page.evaluate(() => Math.round(document.querySelector('#DrawerMenu').getBoundingClientRect().left)); if (left >= 0) { const r2 = await observe(page, async () => { const c = page.locator('#DrawerMenu [aria-label*="Fermer"], #DrawerMenu [class*="close"]').first(); if (await c.count()) { if (kind === 'p') await c.tap({ timeout: 4000 }); else await c.click({ timeout: 4000 }); } else await page.mouse.click(page.viewportSize().width - 8, 300); }); r2.note = 'closed with the close control (Escape did not close it)'; r2.anims = digest(r2.anims); return r2; } r.anims = digest(r.anims); return r; });

    // 4. search
    await step('searchOpen', async () => { const r = await observe(page, () => press('a[aria-label="Rechercher"]')); await shot('search-open'); r.anims = digest(r.anims); r.url = page.url().replace(BASE, ''); return r; });
    await step('searchType', async () => { const input = page.locator('input[type="search"]:visible, input[name="q"]:visible').first(); if (!(await input.count())) return { none: true }; const r = await observe(page, () => input.pressSequentially('hoodie', { delay: 60 }), { settle: 1800 }); await shot('search-results'); r.anims = digest(r.anims); r.results = await page.evaluate(() => { const p = [...document.querySelectorAll('[id*="search"] a[href*="/products/"], [class*="search"] a[href*="/products/"]')].filter((e) => e.getBoundingClientRect().width > 0); return { products: p.length, first: p.slice(0, 3).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 40)) }; }); return r; });
    await step('searchClose', async () => { const r = await observe(page, () => page.keyboard.press('Escape')); r.anims = digest(r.anims); r.stillOpen = (await page.evaluate(overlays)).map((o) => o.el).slice(0, 4); return r; });
    if (!page.url().startsWith(BASE + '/?') ) { await page.goto(BASE + '/?country=FR', { waitUntil: 'load' }); await sleep(2500); }

    // 5. a product card: pointer over it (computer), its pictures, what it offers
    await step('card', async () => {
      const card = page.locator('product-card:visible').first();
      await card.scrollIntoViewIfNeeded(); await sleep(600);
      const before = await card.evaluate((c) => ({ imgs: c.querySelectorAll('img').length, slides: c.querySelectorAll('.carousel__container > *').length, buttons: [...c.querySelectorAll('button, a')].map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 30) + '/' + Math.round(b.getBoundingClientRect().width)).slice(0, 12), w: Math.round(c.getBoundingClientRect().width), h: Math.round(c.getBoundingClientRect().height), media: (() => { const m = c.querySelector('.carousel__container, [class*="media"], [class*="image"]'); if (!m) return null; const r = m.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); })() }));
      let hover = null;
      if (kind === 'd') { hover = await observe(page, () => card.hover()); await shot('card-hover'); hover.anims = digest(hover.anims); hover.visibleNow = await card.evaluate((c) => [...c.querySelectorAll('button, [class*="arrow"], [class*="quick"], [class*="swatch"], .ncm-track')].filter((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return r.width > 0 && +s.opacity > 0.1 && s.visibility !== 'hidden'; }).map((b) => b.tagName.toLowerCase() + '.' + String(b.className).slice(0, 40)).slice(0, 10)); }
      // drag the pictures sideways
      const box = await card.boundingBox();
      const swipe = await observe(page, async () => { await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.4); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.4, { steps: 8 }); await page.mouse.up(); }, { settle: 900 });
      await shot('card-after-drag');
      const tr = await card.evaluate((c) => { const k = c.querySelector('.carousel__container'); return k ? { style: (k.getAttribute('style') || '').slice(0, 120), trans: getComputedStyle(k).transition.slice(0, 100) } : null; });
      return { before, hover, swipe: digest(swipe.anims), carousel: tr };
    });

    // 6. the bag, empty
    await page.evaluate(() => window.scrollTo(0, 0)); await sleep(600);
    await step('bagOpen', async () => { const r = await observe(page, () => press('button[aria-label="Panier"]'), { settle: 1500 }); await shot('bag-empty'); r.anims = digest(r.anims); r.text = await page.evaluate(() => { const o = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().width > 250 && e.getBoundingClientRect().height > 400 && e.getBoundingClientRect().left < innerWidth && e.getBoundingClientRect().right > 0 && e.innerText && e.innerText.trim().length > 10); return o.slice(0, 2).map((e) => e.tagName.toLowerCase() + '#' + e.id + ': ' + e.innerText.replace(/\s+/g, ' ').slice(0, 260)); }); return r; });
    await step('bagClose', async () => { const r = await observe(page, () => page.keyboard.press('Escape')); r.anims = digest(r.anims); r.stillOpen = (await page.evaluate(overlays)).map((o) => o.el + ' ' + o.w + 'x' + o.h + ' @' + o.x).slice(0, 5); return r; });


    // 7. the first card of the page: does it change by itself, and how
    await step('heroRotation', async () => {
      await page.evaluate(() => window.scrollTo(0, 0)); await sleep(500);
      const seen = []; const t0 = Date.now(); const { runningAnims } = require('./ix'); const { digest: dg } = require('./ix'); let anims = [];
      while (Date.now() - t0 < 15000) {
        const txt = await page.evaluate(() => { const h = document.querySelector('[id$="nd_card"]'); if (!h) return null; const r = h.getBoundingClientRect(); const e = [...h.querySelectorAll('a, div')].filter((x) => getComputedStyle(x).visibility !== 'hidden' && +getComputedStyle(x).opacity > 0.9 && x.innerText && x.querySelector('h1, h2, p, span')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).sort((a, b) => a.length - b.length)[0]; return e ? e.slice(0, 60) : null; });
        if (!seen.length || seen[seen.length - 1].txt !== txt) { seen.push({ t: Date.now() - t0, txt }); if (seen.length > 1 && !anims.length) anims = await page.evaluate(runningAnims); }
        await sleep(250);
      }
      const dom = await page.evaluate(() => { const h = document.querySelector('[id$="nd_card"]'); const cards = [...h.querySelectorAll('a.ndc, .ndc')]; const s = cards[0] ? getComputedStyle(cards[0]) : null; return { cards: cards.length, cls: cards.map((c) => c.className).slice(0, 5), trans: s ? s.transition.slice(0, 160) : null, radius: s ? s.borderRadius : null, shadow: s ? s.boxShadow.slice(0, 120) : null, h: Math.round(h.getBoundingClientRect().height), dots: h.querySelectorAll('[class*="dot"], [class*="bar"], [class*="prog"]').length }; });
      return { changes: seen, anims: dg(anims.filter((a) => /ndc|nd_card|nd-/.test(a.el))), dom };
    });

    // 8. the stack of collection cards while the page scrolls through it
    await step('pile', async () => {
      const sec = await page.evaluate(() => { const s = document.querySelector('[id$="collections_pile"]'); const r = s.getBoundingClientRect(); return { top: Math.round(r.top + scrollY), h: Math.round(r.height) }; });
      const out = [];
      for (let y = sec.top - 300; y <= sec.top + sec.h - 300; y += Math.round(sec.h / 9)) {
        await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y); await sleep(450);
        out.push(await page.evaluate(() => ({ y: Math.round(scrollY), cards: [...document.querySelectorAll('[id$="collections_pile"] .cs-sc')].map((c) => { const r = c.getBoundingClientRect(); const s = getComputedStyle(c); return Math.round(r.top) + '/' + Math.round(r.height) + (s.transform !== 'none' ? ' tr' : '') + (s.filter !== 'none' ? ' ' + s.filter : '') + (+s.opacity < 1 ? ' o' + s.opacity : ''); }) })));
      }
      const css = await page.evaluate(() => { const c = document.querySelector('[id$="collections_pile"] .cs-sc'); const s = getComputedStyle(c); const t = c.querySelector('h2, h3, [class*="title"], strong'); const ts = t ? getComputedStyle(t) : null; return { position: s.position, top: s.top, radius: s.borderRadius, shadow: s.boxShadow.slice(0, 120), title: ts ? ts.fontSize + ' ' + ts.fontWeight + ' ' + ts.letterSpacing + ' ' + ts.color : null, vids: document.querySelectorAll('[id$="collections_pile"] video').length, playing: [...document.querySelectorAll('[id$="collections_pile"] video')].filter((v) => !v.paused).length }; });
      await shot('pile');
      return { sec, css, out };
    });

    // 9. "show more" under the grid
    await step('more', async () => {
      const btn = page.locator('[id$="nc_permanents_more"] a:visible, [id$="nc_permanents_more"] button:visible').first();
      if (!(await btn.count())) return { none: true };
      await btn.scrollIntoViewIfNeeded(); await sleep(500);
      const before = await page.evaluate(() => ({ cards: [...document.querySelectorAll('product-card')].filter((c) => c.getBoundingClientRect().height > 0).length, docH: document.documentElement.scrollHeight, tag: (() => { const b = document.querySelector('[id$="nc_permanents_more"] a, [id$="nc_permanents_more"] button'); return b.tagName + ' ' + (b.getAttribute('href') || '') + ' ' + getComputedStyle(b).transition.slice(0, 90) + ' r' + getComputedStyle(b).borderRadius + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height); })() }));
      const r = await observe(page, () => (kind === 'p' ? btn.tap() : btn.click()), { settle: 1500 });
      const after = await page.evaluate(() => ({ cards: [...document.querySelectorAll('product-card')].filter((c) => c.getBoundingClientRect().height > 0).length, docH: document.documentElement.scrollHeight, url: location.pathname }));
      await shot('more');
      return { before, after, anims: digest(r.anims) };
    });

    // 10. the foot of the page: is it uncovered by the page above
    await step('footer', async () => {
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      const out = [];
      for (const back of [1400, 1000, 700, 400, 150, 0]) { await page.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), h - page.viewportSize().height - back); await sleep(450); out.push(await page.evaluate(() => { const f = document.querySelector('[id$="nc_footer"]'); const m = document.querySelector('main'); const r = f.getBoundingClientRect(); const s = getComputedStyle(f); return { y: Math.round(scrollY), footTop: Math.round(r.top), footH: Math.round(r.height), pos: s.position, mainBottom: Math.round(m.getBoundingClientRect().bottom), html: document.documentElement.className.includes('nc-reveal') }; })); }
      await shot('footer');
      return out;
    });

    report[kind] = R;
    await ctx.close();
  }
  await browser.close();
  save(`nc3-${kinds.join('')}${only.length ? '-' + only.join('_') : ''}.json`, report);
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
