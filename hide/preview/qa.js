// Visual and interaction QA for the HIDE theme preview (development only).
// Usage: node qa.js [outDir]   (preview server must be running on :4300)
'use strict';
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const { chromium, devices } = playwright;

const BASE = process.env.BASE || 'http://localhost:4300';
const OUT = path.resolve(process.argv[2] || 'qa-out');
fs.mkdirSync(OUT, { recursive: true });

const PAGES = [
  ['home', '/'], ['collection', '/collections/signature'], ['product', '/products/kimono-signature-noir'],
  ['product-ivory', '/products/kimono-signature-ivoire'], ['philosophy', '/pages/philosophy'], ['craft', '/pages/craft'],
  ['contact', '/pages/contact'], ['faq', '/pages/faq'], ['size-guide', '/pages/size-guide'], ['cart-empty', '/cart'],
  ['search', '/search?q=kimono'], ['journal', '/blogs/journal'], ['article', '/blogs/journal/the-art-of-restraint'],
  ['collections', '/collections'], ['404', '/nope'], ['password', '/password'], ['login', '/account/login'], ['account', '/account']
];

const report = { console: [], pageErrors: [], failed: [], checks: [] };
const check = (name, ok, detail = '') => { report.checks.push({ name, ok: !!ok, detail }); };

function watch(page, label) {
  page.on('console', (msg) => { if (['error', 'warning'].includes(msg.type())) report.console.push(`[${label}] ${msg.type()}: ${msg.text()}`); });
  page.on('pageerror', (err) => report.pageErrors.push(`[${label}] ${err.message}`));
  page.on('response', (res) => { if (res.status() >= 400 && !res.url().endsWith('/nope')) report.failed.push(`[${label}] ${res.status()} ${res.url()}`); });
}

async function shoot(context, label, only) {
  const page = await context.newPage();
  watch(page, label);
  for (const [name, url] of PAGES) {
    if (only && !only.includes(name)) continue;
    await page.goto(BASE + url, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '[data-preview-ribbon]{display:none!important}' });
    // reveal everything so full-page captures show the content
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-revealed'));
      await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
    });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`), fullPage: true });
  }
  await page.close();
}

async function interactions(context, label, mobile) {
  const page = await context.newPage();
  watch(page, `${label}:interact`);
  await page.request.get(`${BASE}/__preview/reset`);

  // Product: size required, add to cart, drawer
  await page.goto(`${BASE}/products/kimono-signature-noir`, { waitUntil: 'networkidle' });
  const atc = page.locator('form.buy [type="submit"], form.buy button[name="add"]').first();
  check(`${label} product: add button present`, await atc.count());
  await atc.click();
  await page.waitForTimeout(400);
  const drawerOpenEarly = await page.evaluate(() => { const d = document.getElementById('CartDrawer'); return !!d && (d.hasAttribute('open') || d.classList.contains('is-open')); });
  check(`${label} product: no add without size`, !drawerOpenEarly);
  await page.screenshot({ path: path.join(OUT, `${label}-i1-size-required.png`) });

  const sizeA2 = page.locator('label:has-text("A2"), button:has-text("A2")').first();
  check(`${label} product: size A2 option`, await sizeA2.count());
  await sizeA2.click({ force: true });
  await page.waitForTimeout(200);
  check(`${label} product: URL has variant`, page.url().includes('variant='), page.url());
  await atc.click();
  await page.waitForTimeout(1200);
  const drawerState = await page.evaluate(() => {
    const d = document.getElementById('CartDrawer');
    return { open: !!d && (d.hasAttribute('open') || d.classList.contains('is-open') || d.getAttribute('aria-hidden') === 'false'),
      lines: d ? d.querySelectorAll('.cart-item').length : -1,
      count: Array.from(document.querySelectorAll('[data-cart-count]')).map((b) => `${b.hidden ? 'hidden' : 'shown'}:${b.textContent.trim()}`).join(',') };
  });
  check(`${label} cart drawer opens with line`, drawerState.open && drawerState.lines > 0, JSON.stringify(drawerState));
  await page.screenshot({ path: path.join(OUT, `${label}-i2-drawer.png`) });

  // quantity + in drawer
  const plus = page.locator('#CartDrawer button[name="plus"], #CartDrawer [data-qty-plus], #CartDrawer button[aria-label*="ncrease"]').first();
  if (await plus.count()) {
    await plus.click();
    await page.waitForTimeout(1200);
    const qty = await page.locator('#CartDrawer input[type="number"]').first().inputValue().catch(() => '?');
    check(`${label} drawer quantity increments`, qty === '2', `qty=${qty}`);
  } else check(`${label} drawer plus button`, false);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const closed = await page.evaluate(() => { const d = document.getElementById('CartDrawer'); return !d.hasAttribute('open') && !d.classList.contains('is-open'); });
  check(`${label} drawer closes on Escape`, closed);

  // Zoom dialog
  const zoomTrigger = page.locator('[data-zoom], .gallery__zoom, button[aria-label*="oom"]').first();
  if (await zoomTrigger.count()) {
    await zoomTrigger.click({ force: true });
    await page.waitForTimeout(600);
    const zoomOpen = await page.evaluate(() => !!document.querySelector('dialog[open]'));
    check(`${label} zoom dialog opens`, zoomOpen);
    await page.screenshot({ path: path.join(OUT, `${label}-i3-zoom.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  } else check(`${label} zoom trigger present`, false);

  // Size guide dialog
  const sg = page.locator('[data-dialog-open]').first();
  if (await sg.count()) {
    await sg.click();
    await page.waitForTimeout(500);
    check(`${label} size guide opens`, await page.evaluate(() => !!document.querySelector('dialog[open]')));
    await page.screenshot({ path: path.join(OUT, `${label}-i4-sizeguide.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  } else check(`${label} size guide trigger`, false);

  // Sticky bar on scroll (mobile)
  if (mobile) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.6));
    await page.waitForTimeout(700);
    const sticky = await page.evaluate(() => { const s = document.querySelector('.sticky-buy, [data-sticky-buy]'); if (!s) return 'none'; const r = s.getBoundingClientRect(); return `${getComputedStyle(s).visibility}/${Math.round(r.top)}/${window.innerHeight}/${s.className}`; });
    check(`${label} sticky bar visible after scroll`, sticky !== 'none' && !sticky.startsWith('hidden') && Number(sticky.split('/')[1]) < Number(sticky.split('/')[2]), sticky);
    await page.screenshot({ path: path.join(OUT, `${label}-i5-sticky.png`) });
  }

  // Cart page
  await page.goto(`${BASE}/cart`, { waitUntil: 'networkidle' });
  check(`${label} cart page shows line`, await page.locator('[data-cart-page] .cart-item').count() > 0);
  await page.screenshot({ path: path.join(OUT, `${label}-i6-cart.png`), fullPage: true });

  // Collection filters + sort
  await page.goto(`${BASE}/collections/signature`, { waitUntil: 'networkidle' });
  const before = await page.locator('[data-results] .card, [data-results] product-card, [data-results] li').count();
  const filterOpen = page.locator('[data-drawer-open="FacetsDrawer"], button:has-text("Filter")').first();
  if (await filterOpen.count() && await filterOpen.isVisible()) { await filterOpen.click(); await page.waitForTimeout(500); }
  const sizeFilter = page.locator('input[name="filter.v.option.size"][value="A0"]').first();
  if (await sizeFilter.count()) {
    const facet = sizeFilter.locator('xpath=ancestor::details[1]');
    if (await facet.count()) await facet.evaluate((d) => { d.open = true; });
    await sizeFilter.check({ force: true });
    await page.waitForTimeout(1200);
    const after = await page.locator('[data-results] .card, [data-results] product-card, [data-results] li').count();
    check(`${label} filter size A0 narrows results`, after < before && after > 0, `${before} -> ${after}; url=${page.url()}`);
    await page.screenshot({ path: path.join(OUT, `${label}-i7-filter.png`) });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  } else check(`${label} size filter present`, false);
  await page.goto(`${BASE}/collections/signature`, { waitUntil: 'networkidle' });
  const sort = page.locator('select[data-sort], select[name="sort_by"]').first();
  if (await sort.count()) {
    await sort.selectOption('price-ascending');
    await page.waitForTimeout(1200);
    const firstTitle = await page.locator('[data-results] .card__title, [data-results] h3').first().textContent().catch(() => '');
    check(`${label} sort by price ascending`, page.url().includes('sort_by=price-ascending') && /Ceinture/.test(firstTitle || ''), `${page.url()} first=${(firstTitle || '').trim().slice(0, 40)}`);
  } else check(`${label} sort select present`, false);

  // Predictive search
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const searchBtn = page.locator('[data-drawer-open="SearchDrawer"], button[aria-controls="SearchDrawer"], a[href="/search"]').first();
  await searchBtn.click();
  await page.waitForTimeout(500);
  const input = page.locator('#SearchDrawer input[type="search"], #SearchDrawer input[name="q"]').first();
  await input.fill('kimono');
  await page.waitForTimeout(1200);
  const hits = await page.locator('#SearchDrawer a[href*="/products/"]').count();
  check(`${label} predictive search shows products`, hits > 0, `hits=${hits}`);
  await page.screenshot({ path: path.join(OUT, `${label}-i8-search.png`) });
  await page.keyboard.press('Escape');

  // Mobile menu
  if (mobile) {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const menuBtn = page.locator('[data-drawer-open="MenuDrawer"], button[aria-controls="MenuDrawer"]').first();
    check(`${label} menu button visible`, await menuBtn.isVisible().catch(() => false));
    await menuBtn.click().catch(() => {});
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${label}-i9-menu.png`) });
  } else {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const nav = page.locator('header nav a, header nav button').first();
    await nav.hover().catch(() => {});
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${label}-i9-mega.png`) });
    await page.evaluate(() => window.scrollTo(0, 1400));
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${label}-i10-scrolled.png`) });
  }

  // Newsletter posted state
  await page.goto(`${BASE}/?customer_posted=true#newsletter`, { waitUntil: 'networkidle' });
  check(`${label} newsletter success message`, /thank|merci|welcome|bienvenue/i.test(await page.locator('.newsletter').first().textContent().catch(() => '')));
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const mobile = await browser.newContext({ ...devices['iPhone 13'] });
  if (!process.env.SKIP_SHOTS) {
    await shoot(desktop, 'd', only);
    await shoot(mobile, 'm', only);
  }
  if (!process.env.SKIP_INTERACT) {
    await interactions(desktop, 'd', false);
    await interactions(mobile, 'm', true);
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  const failed = report.checks.filter((c) => !c.ok);
  console.log(`checks: ${report.checks.length - failed.length}/${report.checks.length} passed`);
  failed.forEach((c) => console.log(`  FAIL ${c.name} ${c.detail}`));
  console.log(`console: ${report.console.length}, pageErrors: ${report.pageErrors.length}, failedRequests: ${report.failed.length}`);
  [...new Set([...report.pageErrors, ...report.console, ...report.failed])].slice(0, 25).forEach((l) => console.log(`  ${l}`));
})().catch((e) => { console.error(e); process.exit(1); });
