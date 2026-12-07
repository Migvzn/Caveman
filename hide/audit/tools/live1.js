// node a/live1.js : what the live HIDE store serves today (which theme version, which scripts and from where), read in a real browser.
const { launch, open, save, sleep } = require('./lib');
(async () => {
  const browser = await launch();
  const { ctx, page } = await open(browser, 'd');
  await page.goto('https://YOUR-STORE.myshopify.com/', { waitUntil: 'load', timeout: 60000 });
  await sleep(5000);
  const r = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const scripts = res.filter((e) => e.initiatorType === 'script' || /\.js(\?|$)/.test(e.name));
    const group = {};
    for (const e of scripts) { const u = new URL(e.name); const parts = u.pathname.split('/').filter(Boolean); let k = u.host + ' /' + parts.slice(0, u.host.includes('cdn.shopify.com') ? 2 : 1).join('/'); if (/\/t\/\d+\/assets\//.test(u.pathname)) k = 'theme assets'; if (u.pathname.includes('/extensions/')) k = 'app extension: ' + (parts[parts.indexOf('extensions') + 2] || parts[parts.indexOf('extensions') + 1] || ''); const g = group[k] || (group[k] = { n: 0, kb: 0, ex: '' }); g.n++; g.kb += Math.round((e.transferSize || 0) / 1024); g.ex = parts.slice(-1)[0].slice(0, 40); }
    return {
      theme: window.Shopify && window.Shopify.theme ? { name: window.Shopify.theme.name, role: window.Shopify.theme.role, schema: window.Shopify.theme.schema_name, version: window.Shopify.theme.schema_version } : null,
      scriptsLoaded: scripts.length, group,
      hosts: [...new Set(res.map((e) => new URL(e.name).host))],
      has: { homeShop: !!document.querySelector('.hshop'), shopBuy: !!document.querySelector('.shop-buy__add'), intro: !!document.querySelector('.intro, [class*="intro__"]'), hero: !!document.querySelector('.hero') },
      title: document.title, products: [...document.querySelectorAll('.card__title')].map((x) => x.innerText.trim()).slice(0, 6), prices: [...document.querySelectorAll('.card__price')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).slice(0, 6),
      h: [...document.querySelectorAll('main h1, main h2')].map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)).slice(0, 10),
    };
  });
  save('live1.json', r);
  console.log(JSON.stringify(r, null, 1).slice(0, 3800));
  await ctx.close(); await browser.close();
})().catch((e) => { console.error('failed', e.message.slice(0, 400)); process.exit(1); });
