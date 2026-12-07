// Functions evaluated in the page: they read computed styles only.
// tokens(): what the page is made of (colours, type, radii, shadows, transitions), weighted by what is seen.
function tokens() {
  const round = (n) => Math.round(n * 10) / 10;
  const out = { bg: {}, fg: {}, type: {}, radius: {}, shadow: {}, trans: {}, border: {}, families: {} };
  const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  const all = [...document.querySelectorAll('body *')];
  let seen = 0;
  for (const e of all) {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) continue;
    seen++;
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') add(out.bg, s.backgroundColor, Math.round(r.width * r.height / 1000));
    const text = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
    if (text) {
      add(out.fg, s.color, text.length);
      add(out.type, [s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.textTransform].join(' | '), text.length);
      add(out.families, s.fontFamily.slice(0, 60), text.length);
    }
    if (r.width > 40 && r.height > 20 && s.borderTopLeftRadius !== '0px') add(out.radius, s.borderRadius, 1);
    if (s.boxShadow !== 'none') add(out.shadow, s.boxShadow.slice(0, 110), 1);
    if (s.borderTopWidth !== '0px' && s.borderTopStyle !== 'none') add(out.border, s.borderTopWidth + ' ' + s.borderTopColor, 1);
    if (s.transitionDuration.split(',').some((d) => parseFloat(d) > 0)) add(out.trans, [s.transitionProperty.slice(0, 50), s.transitionDuration.slice(0, 30), s.transitionTimingFunction.slice(0, 60)].join(' | '), 1);
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const anims = document.getAnimations().map((a) => { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; return { name: a.animationName || a.transitionProperty || a.constructor.name, dur: t.duration, ease: t.easing, iter: t.iterations, state: a.playState, on: a.effect && a.effect.target ? (a.effect.target.tagName.toLowerCase() + '.' + String(a.effect.target.className).split(' ')[0]) : '' }; });
  return { seen, bg: top(out.bg, 14), fg: top(out.fg, 10), type: top(out.type, 22), families: top(out.families, 6), radius: top(out.radius, 12), shadow: top(out.shadow, 8), border: top(out.border, 8), trans: top(out.trans, 16), anims: anims.slice(0, 30), animCount: anims.length, round: round(1) };
}

// roles(): the computed style of named parts, when they exist.
function roles(map) {
  const res = {};
  for (const [name, sel] of Object.entries(map)) {
    const e = [...document.querySelectorAll(sel)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!e) { res[name] = null; continue; }
    const s = getComputedStyle(e); const r = e.getBoundingClientRect();
    res[name] = { text: (e.innerText || '').replace(/\s+/g, ' ').slice(0, 50), font: s.fontFamily.slice(0, 40), size: s.fontSize, weight: s.fontWeight, lh: s.lineHeight, ls: s.letterSpacing, tt: s.textTransform, color: s.color, bg: s.backgroundColor, pad: s.padding, radius: s.borderRadius, border: s.borderTopWidth + ' ' + s.borderTopColor, w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left), top: Math.round(r.top + scrollY), trans: (s.transitionProperty + ' ' + s.transitionDuration + ' ' + s.transitionTimingFunction).slice(0, 140) };
  }
  return res;
}

// grids(): groups of product cards that share a parent, with columns, gaps and image ratio.
function grids(cardSel) {
  const groups = new Map();
  for (const c of document.querySelectorAll(cardSel)) {
    const r = c.getBoundingClientRect();
    if (r.width < 1) continue;
    let p = c.parentElement;
    while (p && p.children.length < 2 && p !== document.body) p = p.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(c);
  }
  const res = [];
  for (const [p, cards] of groups) {
    const rects = cards.map((c) => c.getBoundingClientRect());
    const firstTop = rects[0].top;
    const row = rects.filter((r) => Math.abs(r.top - firstTop) < 4);
    const img = cards[0].querySelector('img, video');
    const ir = img ? img.getBoundingClientRect() : null;
    const ps = getComputedStyle(p);
    res.push({ parent: p.tagName.toLowerCase() + '.' + String(p.className).slice(0, 60), display: ps.display, cols: ps.gridTemplateColumns.slice(0, 80), gap: ps.gap, overflowX: ps.overflowX, snap: ps.scrollSnapType, n: cards.length, perRow: row.length, cardW: Math.round(rects[0].width), cardH: Math.round(rects[0].height), gapX: row.length > 1 ? Math.round(row[1].left - row[0].right) : null, left: Math.round(rects[0].left), sectionTop: Math.round(rects[0].top + scrollY), img: ir ? { w: Math.round(ir.width), h: Math.round(ir.height), ratio: Math.round(ir.width / ir.height * 1000) / 1000 } : null });
  }
  return res;
}

// media(): every image and video with its delivered size against its drawn size.
function media() {
  const imgs = [...document.querySelectorAll('img')].map((i) => { const r = i.getBoundingClientRect(); return { src: (i.currentSrc || i.src || '').slice(0, 150), nat: i.naturalWidth + 'x' + i.naturalHeight, drawn: Math.round(r.width) + 'x' + Math.round(r.height), loading: i.getAttribute('loading'), prio: i.getAttribute('fetchpriority'), decoding: i.getAttribute('decoding'), lazyClass: /lazy/.test(i.className), sizes: (i.getAttribute('sizes') || '').slice(0, 40), top: Math.round(r.top + scrollY), alt: i.alt ? 1 : 0, wh: i.hasAttribute('width') && i.hasAttribute('height') }; });
  const vids = [...document.querySelectorAll('video')].map((v) => { const r = v.getBoundingClientRect(); return { src: (v.currentSrc || v.src || v.dataset.src || v.dataset.mp4 || '').slice(0, 150), drawn: Math.round(r.width) + 'x' + Math.round(r.height), size: v.videoWidth + 'x' + v.videoHeight, dur: Math.round((v.duration || 0) * 10) / 10, preload: v.preload, autoplay: v.autoplay, paused: v.paused, poster: !!(v.poster || v.dataset.poster), top: Math.round(r.top + scrollY) }; });
  return { imgs, vids };
}

module.exports = { tokens, roles, grids, media };
