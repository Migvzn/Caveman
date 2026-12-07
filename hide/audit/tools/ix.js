// Helpers to observe an interaction: what moved, for how long, with which curve. They read; the page is used as a visitor would.
const { sleep } = require('./lib');

// Evaluated in the page: the animations and transitions running right now.
function runningAnims() {
  const desc = (el) => { if (!el) return '?'; const c = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).trim().split(/\s+/).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (el.id ? '#' + el.id.slice(0, 30) : '') + (c ? '.' + c.slice(0, 50) : ''); };
  return document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target).map((a) => {
    const t = a.effect.getTiming();
    const kf = a.effect.getKeyframes();
    const keys = Object.keys(kf[0] || {}).filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k));
    const short = (v) => String(v).replace(/\s+/g, ' ').slice(0, 70);
    return { el: desc(a.effect.target), kind: a.constructor.name.replace('CSS', ''), name: a.animationName || a.transitionProperty || '', dur: Math.round(+t.duration), delay: Math.round(t.delay), ease: (kf[0] && kf[0].easing && kf[0].easing !== 'linear' ? kf[0].easing : t.easing), iter: t.iterations === Infinity ? 'inf' : t.iterations, from: keys.map((k) => k + ':' + short(kf[0][k])).join('; '), to: keys.map((k) => k + ':' + short(kf[kf.length - 1][k])).join('; ') };
  });
}

// Evaluated in the page: large fixed layers on screen (drawers, panels, veils).
function overlays() {
  const res = [];
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    if (s.position !== 'fixed') continue;
    const r = e.getBoundingClientRect();
    if (r.width * r.height < 50000 || s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) continue;
    if (r.right <= 0 || r.left >= innerWidth || r.bottom <= 0 || r.top >= innerHeight) continue;
    const c = String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 3).join('.');
    res.push({ el: e.tagName.toLowerCase() + (e.id ? '#' + e.id.slice(0, 40) : '') + (c ? '.' + c.slice(0, 60) : ''), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundColor, z: s.zIndex, blur: s.backdropFilter !== 'none' ? s.backdropFilter : '', shadow: s.boxShadow !== 'none' ? s.boxShadow.slice(0, 80) : '', radius: s.borderRadius });
  }
  return res;
}

// Do something, and collect every animation that ran in the following moments.
async function observe(page, action, { waits = [30, 110, 260, 520], settle = 700 } = {}) {
  const before = await page.evaluate(overlays);
  const t0 = Date.now();
  await action();
  const seen = new Map();
  let last = 0;
  for (const w of waits) {
    await sleep(Math.max(0, w - last)); last = w;
    const list = await page.evaluate(runningAnims).catch(() => []);
    for (const a of list) { const k = [a.el, a.kind, a.name, a.dur, a.delay].join('|'); if (!seen.has(k)) seen.set(k, a); }
  }
  await sleep(settle);
  const after = await page.evaluate(overlays);
  const beforeKeys = new Set(before.map((o) => o.el));
  return { ms: Date.now() - t0, anims: [...seen.values()], opened: after.filter((o) => !beforeKeys.has(o.el)), closed: before.filter((o) => !after.some((x) => x.el === o.el)).map((o) => o.el) };
}

// Group the animations of one interaction for printing: same timing and curve on one line.
function digest(anims, max = 14) {
  const groups = new Map();
  for (const a of anims) {
    const k = [a.kind, a.name, a.dur, a.delay, a.ease].join(' | ');
    if (!groups.has(k)) groups.set(k, { n: 0, els: [], from: a.from, to: a.to });
    const g = groups.get(k); g.n++; if (g.els.length < 2) g.els.push(a.el);
  }
  return [...groups.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, max).map(([k, g]) => `${g.n}× ${k}  [${g.els.join(', ')}]  ${g.from.slice(0, 90)} → ${g.to.slice(0, 90)}`);
}

module.exports = { runningAnims, overlays, observe, digest };
