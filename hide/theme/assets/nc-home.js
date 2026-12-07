(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saver = !!(navigator.connection && navigator.connection.saveData);
  document.querySelectorAll('[data-nch]').forEach((root) => {
    const msgs = [...root.querySelectorAll('.nch__msg')];
    const dashes = [...root.querySelectorAll('[data-nch-dash]')];
    const text = root.querySelector('[data-nch-text]');
    let cur = 0;
    let hold = { pointer: false, focus: false, hidden: document.hidden, away: false, user: false };
    const sync = () => { root.toggleAttribute('data-paused', Object.values(hold).some(Boolean)); };
    const show = (i) => {
      cur = (i + msgs.length) % msgs.length;
      msgs.forEach((m, j) => { m.classList.toggle('is-active', j === cur); if (j === cur) m.removeAttribute('aria-hidden'); else m.setAttribute('aria-hidden', 'true'); });
      dashes.forEach((d, j) => { d.classList.remove('is-active'); d.removeAttribute('aria-current'); if (j === cur) { void d.offsetWidth; d.classList.add('is-active'); d.setAttribute('aria-current', 'true'); } });
    };
    dashes.forEach((d, j) => d.addEventListener('click', () => show(j)));
    if (!calm) {
      root.addEventListener('animationend', (e) => { if (e.target.parentNode.classList.contains('nch__dash')) show(cur + 1); }, true);
      text.addEventListener('pointerenter', (e) => { hold.pointer = e.pointerType === 'mouse'; sync(); });
      text.addEventListener('pointerleave', () => { hold.pointer = false; sync(); });
      text.addEventListener('focusin', (e) => { hold.focus = e.target.matches(':focus-visible'); sync(); });
      text.addEventListener('focusout', () => { hold.focus = false; sync(); });
      document.addEventListener('visibilitychange', () => { hold.hidden = document.hidden; sync(); });
      if ('IntersectionObserver' in window) new IntersectionObserver((en) => { hold.away = !en[en.length - 1].isIntersecting; sync(); }).observe(root);
      sync();
    }

    const wrap = root.querySelector('[data-nch-film]');
    const video = wrap && wrap.querySelector('video');
    if (!video) return;
    const toggle = wrap.querySelector('[data-nch-toggle]');
    video.muted = true;
    video.playsInline = true;
    video.removeAttribute('autoplay');
    let wanted = !calm && !saver;
    let inView = false;
    const label = () => {
      const on = !video.paused;
      wrap.classList.toggle('is-playing', on);
      if (on) wrap.classList.add('is-started');
      toggle.setAttribute('aria-label', on ? toggle.dataset.labelPause : toggle.dataset.labelPlay);
    };
    const play = () => { const p = video.play(); if (p && p.catch) p.catch(label); };
    // The film starts once the page has finished loading, so it never competes with the first paint.
    let loaded = document.readyState === 'complete';
    const start = () => { if (loaded && inView && wanted && !document.hidden) play(); };
    if (!loaded) window.addEventListener('load', () => { loaded = true; start(); }, { once: true });
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    toggle.addEventListener('click', () => { wanted = video.paused; hold.user = !wanted; sync(); if (wanted) play(); else video.pause(); });
    new IntersectionObserver((en) => { inView = en[en.length - 1].isIntersecting; if (inView) start(); else video.pause(); }, { threshold: 0.35 }).observe(wrap);
    document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else start(); });
    label();
  });
})();
