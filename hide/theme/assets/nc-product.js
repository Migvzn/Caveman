/* HIDE product page: thumbnail rail, photo dashes, size mark, size advisor sheet. */
(() => {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Gallery: rail + dashes follow the photo in view ---------- */
  function setupGallery(gallery) {
    const track = $('[data-track]', gallery);
    const items = $$('.gallery__item', gallery);
    const thumbs = $$('[data-thumb]', gallery);
    const dashes = $$('.gallery__dashes span', gallery);
    if (!track || !items.length) return;
    const setActive = (index) => {
      thumbs.forEach((thumb, i) => {
        if (i === index) thumb.setAttribute('aria-current', 'true');
        else thumb.removeAttribute('aria-current');
      });
      dashes.forEach((dash, i) => dash.classList.toggle('is-active', i === index));
    };
    thumbs.forEach((thumb, i) =>
      thumb.addEventListener('click', () => {
        setActive(i);
        items[i].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
      })
    );
    if (!('IntersectionObserver' in window)) return;
    const mq = window.matchMedia('(min-width: 990px)');
    let observer;
    const build = () => {
      if (observer) observer.disconnect();
      const inView = new Set();
      const desktop = mq.matches;
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const i = items.indexOf(entry.target);
            if (entry.isIntersecting) inView.add(i);
            else inView.delete(i);
          });
          if (inView.size) setActive(Math.min(...inView));
        },
        desktop
          ? { rootMargin: '-35% 0px -35% 0px' }
          : { root: track, threshold: 0.6 }
      );
      items.forEach((item) => observer.observe(item));
    };
    build();
    mq.addEventListener('change', build);
  }
  $$('media-gallery').forEach(setupGallery);

  /* ---------- Size mark: the dark pill that slides under the chosen size ---------- */
  function setupMark(mark) {
    const values = mark.parentElement;
    let placed = false;
    const place = () => {
      const input = $('input:checked', values);
      const wrapper = input && input.closest('.option__value');
      if (!wrapper || !wrapper.offsetWidth) {
        mark.style.opacity = '0';
        mark.classList.remove('is-placed');
        placed = false;
        return;
      }
      mark.style.opacity = '1';
      mark.style.width = `${wrapper.offsetWidth}px`;
      mark.style.height = `${wrapper.offsetHeight}px`;
      mark.style.transform = `translate(${wrapper.offsetLeft}px, ${wrapper.offsetTop}px)`;
      if (!placed) {
        placed = true;
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => mark.classList.add('is-placed')));
      }
    };
    values.closest('variant-picker').addEventListener('change', place);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(values);
    window.addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    place();
  }
  $$('.size-mark').forEach(setupMark);

  /* ---------- Size sheet and advisor ---------- */
  const dialog = $('[data-advisor]');
  if (!dialog) return;
  const info = dialog.closest('product-info');
  const opener = $('[data-advisor-open]', info);
  const form = $('[data-advisor-form]', dialog);
  const heightInput = $('[data-advisor-height]', dialog);
  const weightInput = $('[data-advisor-weight]', dialog);
  const out = $('[data-advisor-result]', dialog);
  const d = dialog.dataset;
  let skipRestore = false;

  const closeSheet = () => {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    if (reduced()) { dialog.close(); return; }
    dialog.classList.add('is-closing');
    const ms = parseFloat(getComputedStyle(dialog).animationDuration) * 1000 || 250;
    window.setTimeout(() => { dialog.classList.remove('is-closing'); dialog.close(); }, ms);
  };
  if (opener) {
    opener.addEventListener('click', () => {
      skipRestore = false;
      dialog.showModal();
      document.documentElement.classList.add('scroll-lock');
    });
  }
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeSheet(); });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('scroll-lock');
    if (!skipRestore && opener) opener.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-sheet-close]')) {
      event.stopPropagation();
      closeSheet();
    }
  });

  // Size table to ranges.
  const nums = (text) => (text.match(/\d+(?:[.,]\d+)?/g) || []).map((n) => parseFloat(n.replace(',', '.')));
  let rows = [];
  try { rows = JSON.parse($('[data-size-rows]', dialog).textContent); } catch (e) { rows = []; }
  const sizes = rows
    .filter((row) => row.length)
    .map((row) => {
      const h = nums(row.find((c) => /cm/i.test(c)) || '');
      const w = nums(row.find((c) => /kg/i.test(c)) || '');
      return h.length >= 2 && w.length >= 2 ? { name: row[0], h: [h[0], h[1]], w: [w[0], w[1]] } : null;
    })
    .filter(Boolean);
  if (!sizes.length) { form.hidden = true; return; }

  const find = (v, key) => {
    const i = sizes.findIndex((s, n) => v >= s[key][0] && (v < s[key][1] || (n === sizes.length - 1 && v === s[key][1])));
    return i < 0 ? null : sizes[i].name;
  };
  const sizeInput = (name) => {
    const fieldset = $('fieldset[data-size-option]', info);
    return fieldset ? $$('input', fieldset).find((input) => input.value === name) : null;
  };
  const soldOut = (name) => {
    const input = sizeInput(name);
    return !input || input.closest('.option__value').classList.contains('is-unavailable');
  };
  const choose = (name) => {
    const input = sizeInput(name);
    if (input && !input.checked) input.click();
    skipRestore = true;
    closeSheet();
    dialog.addEventListener('close', () => { const atc = $('[data-atc]', info); if (atc) atc.focus(); }, { once: true });
  };
  const contact = () => {
    const a = document.createElement('a');
    a.className = 'text-link';
    a.href = d.contactUrl;
    a.textContent = d.sContact;
    return a;
  };
  const p = (text) => { const el = document.createElement('p'); el.textContent = text; return el; };
  const button = (name, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = d.sChoose.replace('__SIZE__', name);
    if (soldOut(name)) { b.disabled = true; b.textContent = d.sSoldout; }
    else b.addEventListener('click', () => choose(name));
    return b;
  };

  const update = () => {
    out.replaceChildren();
    $$('tr.is-result', dialog).forEach((tr) => tr.classList.remove('is-result'));
    const h = parseFloat(heightInput.value);
    const w = parseFloat(weightInput.value);
    const ok = (el, v) => heightInput.value !== '' && weightInput.value !== '' && v >= +el.min && v <= +el.max;
    if (!ok(heightInput, h) || !ok(weightInput, w)) return;
    const hs = find(h, 'h');
    const ws = find(w, 'w');
    if (hs && hs === ws) {
      out.append(p(d.sResult.replace('__SIZE__', hs)), button(hs, 'btn btn--primary btn--block'));
      const row = $$('tr[data-size]', dialog).find((tr) => tr.dataset.size === hs);
      if (row) row.classList.add('is-result');
    } else if (hs && ws) {
      const box = document.createElement('div');
      box.className = 'advisor__choices';
      box.append(button(hs, 'btn btn--outline'), button(ws, 'btn btn--outline'));
      out.append(p(d.sBetween.replace('__H__', hs).replace('__W__', ws)), contact(), box);
    } else {
      out.append(p(d.sOutside), contact());
    }
  };
  heightInput.addEventListener('input', update);
  weightInput.addEventListener('input', update);
})();
