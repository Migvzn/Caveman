// node a/nc5.js : where does the reference checkout lead from this network? One item is put in the bag, the checkout is asked for,
// the chain of addresses is logged, nothing is typed, and the bag is emptied.
const { launch, open, sleep, OUT, save } = require('./lib');
const BASE = 'https://noclout.fr';
(async () => {
  const browser = await launch();
  const { ctx, page, cdp } = await open(browser, 'd');
  const chain = [];
  cdp.on('Network.requestWillBeSent', (e) => { if (e.type === 'Document') chain.push({ url: e.request.url.replace(/[A-Za-z0-9_-]{20,}/g, '…').slice(0, 140), redirectedFrom: e.redirectResponse ? e.redirectResponse.status : null }); });
  cdp.on('Network.loadingFailed', (e) => { if (e.type === 'Document') chain.push({ failed: e.errorText, blocked: e.blockedReason || null }); });
  await page.goto(BASE + '/?country=FR', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(1500);
  const add = await page.evaluate(async () => { const r = await fetch('/cart/add.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 47654071959896, quantity: 1 }) }); return r.status; });
  chain.length = 0;
  const resp = await page.goto(BASE + '/checkout', { waitUntil: 'load', timeout: 45000 }).catch((e) => ({ err: String(e.message).split('\n')[0].slice(0, 160) }));
  await sleep(4000);
  const info = await page.evaluate(() => ({ host: location.host, path: location.pathname.replace(/[A-Za-z0-9_-]{16,}/g, '…'), title: document.title, h: [...document.querySelectorAll('h1, h2, h3')].map((x) => x.innerText.trim().slice(0, 40)).filter(Boolean).slice(0, 16), inputs: [...document.querySelectorAll('input, select')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => (x.getAttribute('placeholder') || x.getAttribute('aria-label') || x.name || x.type || '').slice(0, 28)).slice(0, 26), buttons: [...document.querySelectorAll('button, [role="button"]')].filter((x) => x.getBoundingClientRect().width > 60).map((x) => (x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean).slice(0, 18), font: getComputedStyle(document.body).fontFamily.slice(0, 60), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 500) })).catch((e) => ({ err: String(e.message).slice(0, 100) }));
  await page.screenshot({ path: `${OUT}/shots/buy/d-checkout.png` }).catch(() => {});
  await page.screenshot({ path: `${OUT}/shots/buy/d-checkout-full.png`, fullPage: true }).catch(() => {});
  // empty the bag again
  await page.goto(BASE + '/?country=FR', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  const clear = await page.evaluate(async () => { const r = await fetch('/cart/clear.js', { method: 'POST' }); const j = await r.json().catch(() => ({})); return { status: r.status, items: j.item_count }; }).catch((e) => ({ err: String(e.message).slice(0, 80) }));
  const out = { add, resp: resp && resp.status ? resp.status() : resp, chain: chain.slice(0, 14), info, clear };
  save('nc5.json', out);
  console.log(JSON.stringify(out, null, 1).slice(0, 4200));
  await ctx.close(); await browser.close();
})().catch((e) => { console.error('failed', e.message.slice(0, 500)); process.exit(1); });
