// node a/look.js : opens the built report in a browser at desktop and phone widths, in both colour schemes, reports sideways
// overflow, broken images and console errors, and saves a few captures to look at (nc/shots/look/).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const FILE = 'file://' + path.join(ROOT, 'report', 'index.html');
const OUT = path.join(ROOT, 'nc', 'shots', 'look');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const out = {};
  for (const [name, vp, scheme] of [['d', { width: 1280, height: 900 }, 'light'], ['p', { width: 390, height: 844 }, 'light'], ['dd', { width: 1280, height: 900 }, 'dark']]) {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
    await page.goto(FILE, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    // lazy images: walk the page once so they all load
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    out[name] = await page.evaluate(() => {
      const de = document.documentElement;
      const wide = [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && !e.closest('.scroll'); }).slice(0, 6).map((e) => e.tagName + '.' + String(e.className).slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().right));
      const imgs = [...document.images];
      return { pageW: de.scrollWidth, vw: innerWidth, height: de.scrollHeight, overflowing: wide, images: imgs.length, broken: imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')),
        fonts: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))], h1: getComputedStyle(document.querySelector('h1')).fontFamily.slice(0, 40),
        sections: [...document.querySelectorAll('section[id]')].map((s) => s.id + ':' + Math.round(s.getBoundingClientRect().height)) };
    });
    out[name].errors = errs.slice(0, 6);
    const shot = async (file, sel, hgt) => {
      const el = await page.$(sel);
      if (!el) { out[name][file] = 'missing ' + sel; return; }
      await el.scrollIntoViewIfNeeded();
      const b = await el.boundingBox();
      const y = await page.evaluate(() => scrollY);
      await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: Math.max(0, b.y + y - 20), width: vp.width, height: hgt } });
    };
    if (name === 'd') {
      await shot('d-top.jpg', 'header, .wrap', 1500);
      await shot('d-ncui.jpg', '#nc-ui', 1500);
      await shot('d-perf.jpg', '#nc-perf', 1500);
      await shot('d-cmp.jpg', '#comparatif', 2600);
      await shot('d-dir.jpg', '#direction', 2200);
      await shot('d-questions.jpg', '#plan', 2200);
    } else if (name === 'p') {
      await shot('p-top.jpg', 'header, .wrap', 1700);
      await shot('p-ncui.jpg', '#nc-ui', 1700);
      await shot('p-cmp.jpg', '#comparatif', 1700);
    } else {
      await shot('dd-top.jpg', 'header, .wrap', 1300);
      await shot('dd-dir.jpg', '#direction', 1500);
    }
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch((e) => { console.error('failed', e.message.slice(0, 300)); process.exit(1); });
