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

  // The film behind the logo. It starts by itself for every visitor as soon as its still image is in, so it never competes
  // with the first paint; a phone gets the lighter file. Where the device refuses to start a film without a gesture (a phone
  // saving its battery), the first tap or key starts it. It stops when it leaves the screen or the tab, and the button stops
  // it for good. With "respect" chosen in the section, it waits for the button on a device that asks for less motion or data.
  const setupFilm = (card) => {
    const video = card.querySelector('[data-lgh-film]');
    const toggle = card.querySelector('[data-lgh-toggle]');
    if (!video || !toggle || card.dataset.lghReady) return;
    card.dataset.lghReady = '1';
    let wanted = card.dataset.lghAuto !== 'respect' || (!calm && !saver);
    let inView = false;
    let dead = false;
    let ready = false;
    let armed = false;
    const gestures = ['touchend', 'click', 'keydown'];
    const label = () => {
      const on = !video.paused && !dead;
      card.classList.toggle('is-playing', on);
      toggle.setAttribute('aria-label', on ? toggle.dataset.labelPause : toggle.dataset.labelPlay);
    };
    const disarm = () => { armed = false; gestures.forEach((g) => window.removeEventListener(g, onGesture, true)); };
    const play = () => {
      if (dead) return;
      if (!video.getAttribute('src')) {
        const small = video.dataset.srcSmall;
        video.src = small && matchMedia('(max-width: 749px)').matches ? small : video.dataset.src;
      }
      const p = video.play();
      if (p && p.catch) p.catch((err) => {
        label();
        if (err && err.name === 'NotAllowedError' && wanted && !armed) {
          armed = true;
          gestures.forEach((g) => window.addEventListener(g, onGesture, { capture: true, passive: true }));
        }
      });
    };
    // The button has its own say: a tap on it is left to it.
    function onGesture(event) {
      disarm();
      if (event.target && event.target.closest && event.target.closest('[data-lgh-toggle]')) return;
      if (wanted && inView) play();
    }
    const start = () => { if (ready && inView && wanted && !document.hidden) play(); };
    const go = () => { if (!ready) { ready = true; start(); } };
    const still = card.querySelector('.lgh__still');
    if (document.readyState === 'complete' || !still || still.complete) go();
    else {
      still.addEventListener('load', go, { once: true });
      still.addEventListener('error', go, { once: true });
      window.addEventListener('load', go, { once: true });
      window.setTimeout(go, 2500);
    }
    video.addEventListener('playing', () => { card.classList.add('is-started'); disarm(); label(); });
    video.addEventListener('pause', label);
    // A film that cannot be read leaves the still and the logo: the button would do nothing, so it goes.
    video.addEventListener('error', () => { dead = true; toggle.hidden = true; card.classList.remove('is-started'); disarm(); label(); });
    toggle.addEventListener('click', () => { wanted = video.paused; if (wanted) play(); else video.pause(); });
    new IntersectionObserver((en) => { inView = en[en.length - 1].isIntersecting; if (inView) start(); else video.pause(); }, { threshold: 0.25 }).observe(card);
    document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else start(); });
    label();
  };
  document.querySelectorAll('[data-lgh]').forEach(setupFilm);
  // In the theme editor a section is drawn again after each change: its film is set up again.
  if (!window.HIDEFilmEditor) {
    window.HIDEFilmEditor = true;
    document.addEventListener('shopify:section:load', (event) => { event.target.querySelectorAll('[data-lgh]').forEach(setupFilm); });
  }
})();
