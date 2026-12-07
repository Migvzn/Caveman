// node a/nc2.js : the reference home page in detail (design values, structure, media, screenshots). Reads only.
const { launch, open, walk, save, sleep, OUT, fs } = require('./lib');
const T = require('./tokens');
const BASE = 'https://noclout.fr';

(async () => {
  fs.mkdirSync(`${OUT}/shots/home`, { recursive: true });
  const browser = await launch();
  const report = {};
  for (const kind of ['d', 'p']) {
    const { ctx, page } = await open(browser, kind, kind === 'p' ? { deviceScaleFactor: 2 } : {});
    await page.goto(BASE + '/?country=FR', { waitUntil: 'load', timeout: 90000 });
    await sleep(2500);
    const docH = await walk(page, 500, 400);
    await sleep(1200);
    const vh = page.viewportSize().height;
    // viewport tiles of the whole page
    let i = 0;
    for (let y = 0; y < docH; y += vh - (kind === 'd' ? 140 : 110)) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await sleep(700);
      await page.screenshot({ path: `${OUT}/shots/home/${kind}-${String(i).padStart(2, '0')}.png` });
      i++;
      if (i > 16) break;
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(500);
    const r = {};
    r.tokens = await page.evaluate(T.tokens);
    r.roles = await page.evaluate(T.roles, {
      announcement: 'announcement-bar, .announcement-bar', navLink: 'nav-categories a, .nav-categories a, header a[href*="/collections/"]', headerIcon: 'header-component button, header button',
      h1: 'main h1', h2: 'main h2', h3: 'main h3', lead: 'main p', button: 'main a.btn, main .btn, main button.button, main a.button, main a[class*="btn"], main a[class*="cta"]',
      cardTitle: 'product-card [class*="title"], product-card h3, product-card h2', cardPrice: 'product-card [class*="price"]', cardBadge: 'product-card [class*="badge"]',
      footerLink: '[id$="nc_footer"] a', footerHeading: '[id$="nc_footer"] h2, [id$="nc_footer"] h3, [id$="nc_footer"] summary', newsletterInput: '[id$="nc_footer"] input[type="email"]', newsletterButton: '[id$="nc_footer"] form button',
    });
    r.grids = await page.evaluate(T.grids, 'product-card');
    r.media = await page.evaluate(T.media);
    r.layout = await page.evaluate(() => {
      const secs = [...document.querySelectorAll('main .shopify-section, #MainContent .shopify-section')].map((s) => {
        const r0 = s.getBoundingClientRect();
        // the widest descendant narrower than the window: the container of the section
        let best = null;
        for (const e of s.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width > 200 && r.width < innerWidth - 1 && r.height > 40 && (!best || r.width > best.w)) best = { w: Math.round(r.width), left: Math.round(r.left), cls: String(e.className).slice(0, 40) }; }
        const h = s.querySelector('h1, h2');
        return { id: s.id.replace(/^shopify-section-(template|sections)--\d+__/, ''), top: Math.round(r0.top + scrollY), h: Math.round(r0.height), container: best, heading: h ? h.innerText.replace(/\s+/g, ' ').slice(0, 50) : '' };
      });
      const custom = [...new Set([...document.querySelectorAll('*')].map((e) => e.tagName.toLowerCase()).filter((t) => t.includes('-')))];
      const globals = ['jQuery', '$', 'gsap', 'ScrollTrigger', 'Swiper', 'Lenis', 'Flickity', 'Splide', 'lazySizes', 'Alpine', 'PhotoSwipe', 'anime', 'Motion', 'barba', 'swup', 'Shopify', 'theme', 'klaviyo', 'dataLayer', 'fbq', 'ttq', 'pintrk', 'jdgm', 'gtag', 'ga', 'Bugsnag', 'moonbundle', 'Joy', 'avadaJoy'].filter((g) => typeof window[g] !== 'undefined');
      return { secs, custom, defined: custom.filter((t) => customElements.get(t)), globals, htmlClass: document.documentElement.className.slice(0, 200), bodyClass: document.body.className.slice(0, 200), domNodes: document.querySelectorAll('*').length, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior, speculation: [...document.querySelectorAll('script[type="speculationrules"]')].map((s) => s.textContent.replace(/\s+/g, ' ').slice(0, 400)), viewTransitionMeta: [...document.querySelectorAll('meta[name="view-transition"]')].map((m) => m.content), fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight) };
    });
    r.outline = await page.evaluate(() => {
      const strip = (h) => h.replace(/\s(srcset|data-srcset|sizes|style|d|data-[\w-]+)="[^"]*"/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').replace(/\s+/g, ' ');
      const pick = (sel, n) => { const e = document.querySelector(sel); return e ? strip(e.outerHTML).slice(0, n) : null; };
      const inter = (root) => [...document.querySelectorAll(root + ' a, ' + root + ' button, ' + root + ' [role="button"], ' + root + ' summary')].filter((e) => e.getBoundingClientRect().width > 0).slice(0, 40).map((e) => { const r = e.getBoundingClientRect(); return [e.tagName.toLowerCase(), String(e.className).slice(0, 40), e.getAttribute('aria-label') || '', (e.innerText || '').replace(/\s+/g, ' ').slice(0, 24), e.getAttribute('aria-controls') || '', Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)].join(' | '); });
      return { headerInteractive: inter('header'), card: pick('product-card', 2600), hero: pick('[id$="nd_card"]', 1800), announcement: pick('announcement-bar', 900) };
    });
    report[kind] = r;
    await ctx.close();
  }
  await browser.close();
  save('nc2.json', report);
  console.log('saved', Object.keys(report));
})().catch((e) => { console.error('failed', e.message.slice(0, 600)); process.exit(1); });
