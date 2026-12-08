(function () {
  'use strict';
  var KEY = 'hide:ncp';
  var root = document.getElementById('NewsletterPopup');
  if (!root) return;
  var html = document.documentElement;
  var card = root.querySelector('.ncp__card');
  var params = new URLSearchParams(location.search);
  var days = parseFloat(root.getAttribute('data-days')) || 30;
  var delay = (parseFloat(root.getAttribute('data-delay')) || 10) * 1000;
  var designMode = root.hasAttribute('data-design-mode');
  var opened = false;
  var closing = false;
  var lastFocus = null;
  var subscribed = false;

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function write(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }
  function clear() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }

  function focusables() {
    return Array.prototype.filter.call(
      card.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.offsetParent !== null || el === document.activeElement; }
    );
  }

  function onKey(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    var list = focusables();
    if (!list.length) { event.preventDefault(); card.focus(); return; }
    var first = list[0];
    var last = list[list.length - 1];
    var active = document.activeElement;
    if (event.shiftKey && (active === first || active === card)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
    else if (!card.contains(active)) { event.preventDefault(); first.focus(); }
  }

  function open() {
    if (opened) return;
    opened = true;
    closing = false;
    lastFocus = document.activeElement;
    var sbw = window.innerWidth - html.clientWidth;
    root.querySelectorAll('img[data-src]').forEach(function (img) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
    root.classList.remove('is-closing');
    root.hidden = false;
    void root.offsetWidth;
    root.classList.add('is-open');
    if (sbw > 0) html.style.paddingRight = sbw + 'px';
    html.classList.add('ncp-lock');
    card.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }

  function finish() {
    if (!closing) return;
    closing = false;
    opened = false;
    root.hidden = true;
    root.classList.remove('is-closing');
    html.classList.remove('ncp-lock');
    html.style.paddingRight = '';
    document.removeEventListener('keydown', onKey);
    if (lastFocus && lastFocus !== document.body && document.contains(lastFocus) && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    else {
      var main = document.getElementById('MainContent');
      if (main) { if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
    }
    if (!subscribed) write({ d: Date.now() });
  }

  function close() {
    if (!opened || closing) return;
    closing = true;
    root.classList.remove('is-open');
    root.classList.add('is-closing');
    var done = function () { card.removeEventListener('transitionend', onEnd); window.clearTimeout(timer); finish(); };
    var onEnd = function (event) { if (event.target === card) done(); };
    var timer = window.setTimeout(done, 450);
    card.addEventListener('transitionend', onEnd);
  }

  root.addEventListener('click', function (event) {
    if (event.target.closest('[data-ncp-close]')) close();
  });

  if (params.get('ncp') === 'reset') clear();

  if (designMode) {
    document.addEventListener('shopify:section:select', function (event) {
      if (root.contains(event.target) || (event.target.id && event.target.id.indexOf('newsletter-popup') !== -1)) open();
    });
    document.addEventListener('shopify:section:deselect', function (event) {
      if (root.contains(event.target) || (event.target.id && event.target.id.indexOf('newsletter-popup') !== -1)) close();
    });
    return;
  }

  var stored = read();
  subscribed = !!stored.s;

  if (root.hasAttribute('data-posted')) {
    subscribed = true;
    stored.s = 1;
    write(stored);
    open();
    return;
  }
  if (root.hasAttribute('data-error')) { open(); return; }

  if (params.get('ncp') === 'now') {
    window.setTimeout(open, 300);
    return;
  }

  if (subscribed) return;
  if (stored.d && Date.now() - stored.d < days * 86400000) return;

  function blocked() {
    var intro = document.querySelector('[data-intro]');
    if (intro && html.classList.contains('has-intro') && getComputedStyle(intro).display !== 'none' && getComputedStyle(intro).opacity !== '0') return true;
    if (document.querySelector('hide-drawer.is-open, dialog[open]')) return true;
    var a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) && !root.contains(a)) return true;
    return false;
  }

  // Open only after the first interaction: browsers stop recording LCP at the
  // first interaction, so a window that waits for one can never become the
  // largest paint, and it only shows to someone who is using the page.
  var touched = false;
  var evts = ['scroll', 'pointerdown', 'keydown', 'wheel', 'touchstart'];
  function onTouch() {
    touched = true;
    evts.forEach(function (n) { window.removeEventListener(n, onTouch); });
  }
  evts.forEach(function (n) { window.addEventListener(n, onTouch, { passive: true }); });

  var elapsed = 0;
  var due = false;
  var last = Date.now();
  function start() {
    var timer = window.setInterval(function () {
      var now = Date.now();
      var step = now - last;
      last = now;
      if (document.visibilityState !== 'visible') return;
      if (!due) {
        elapsed += step;
        if (elapsed >= delay) due = true; else return;
      }
      if (!touched || blocked()) return;
      window.clearInterval(timer);
      open();
    }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
