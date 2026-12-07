/* =====================================================================
   HIDE — global behaviour
   Drawers, header, side bag (AJAX Cart API + Section Rendering API),
   predictive search, reveal on scroll, quantity inputs, dialogs.
   No dependencies. Loaded with defer on every page.
   ===================================================================== */
(() => {
  'use strict';

  const HIDE = (window.HIDE = window.HIDE || {});
  const routes = HIDE.routes || {};
  const strings = HIDE.strings || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const parse = (html) => new DOMParser().parseFromString(html, 'text/html');

  const debounce = (fn, wait = 250) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  };
  HIDE.debounce = debounce;
  HIDE.parse = parse;

  /* ---------- Screen-reader announcements ---------- */
  HIDE.announce = (message) => {
    const region = document.getElementById('a11y-status');
    if (!region || !message) return;
    region.textContent = '';
    window.setTimeout(() => { region.textContent = message; }, 80);
  };

  /* ---------- Toasts: a short visible confirmation ---------- */
  // Screen readers already hear HIDE.announce; this is the same news for the eye.
  let toastTimer;
  HIDE.toast = (message, action) => {
    if (!message) return;
    let toast = $('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = '';
    const text = document.createElement('span');
    text.className = 'toast__text';
    text.textContent = message;
    toast.appendChild(text);
    if (action && action.label) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'toast__action';
      button.textContent = action.label;
      button.addEventListener('click', () => { toast.classList.remove('is-visible'); action.run(); });
      toast.appendChild(button);
    }
    void toast.offsetWidth;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3600);
  };

  /* ---------- Money ---------- */
  HIDE.formatMoney = (cents, format = HIDE.moneyFormat || '{{amount}} €') => {
    if (typeof cents === 'string') cents = cents.replace('.', '');
    cents = Number(cents) || 0;
    const fmt = (number, precision, thousands = ',', decimal = '.') => {
      const fixed = (number / 100).toFixed(precision);
      const [whole, frac] = fixed.split('.');
      const withSep = whole.replace(/(\d)(?=(\d{3})+(?!\d))/g, `$1${thousands}`);
      return frac ? withSep + decimal + frac : withSep;
    };
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, key) => {
      switch (key) {
        case 'amount': return fmt(cents, 2);
        case 'amount_no_decimals': return fmt(cents, 0);
        case 'amount_with_comma_separator': return fmt(cents, 2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return fmt(cents, 0, '.', ',');
        case 'amount_with_apostrophe_separator': return fmt(cents, 2, "'", '.');
        case 'amount_no_decimals_with_space_separator': return fmt(cents, 0, ' ', ',');
        case 'amount_with_space_separator': return fmt(cents, 2, ' ', ',');
        case 'amount_with_period_and_space_separator': return fmt(cents, 2, ' ', '.');
        default: return fmt(cents, 2);
      }
    });
  };

  /* ---------- Focus helpers ---------- */
  const FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
  const focusables = (root) => $$(FOCUSABLE, root).filter((el) => el.offsetParent !== null || el === document.activeElement);
  const trapTab = (root, event) => {
    if (event.key !== 'Tab') return;
    const list = focusables(root);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  /* ---------- Scroll lock (keeps the page from jumping on iOS) ---------- */
  let lockCount = 0;
  const lockScroll = () => { if (lockCount++ === 0) document.documentElement.classList.add('scroll-lock'); };
  const unlockScroll = () => { if (lockCount > 0 && --lockCount === 0) document.documentElement.classList.remove('scroll-lock'); };

  /* ---------- Drawer ---------- */
  class HideDrawer extends HTMLElement {
    connectedCallback() {
      this.inert = true;
      this.addEventListener('click', (event) => {
        if (event.target.closest('[data-drawer-close]')) {
          if (event.target.closest('a[href]') && !event.target.closest('[data-facet-link]')) return; // real links navigate
          event.preventDefault();
          this.close();
        }
      });
      this.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') { event.stopPropagation(); this.close(); }
        trapTab(this, event);
      });
    }

    get panel() { return $('.drawer__panel', this); }
    get isOpen() { return this.classList.contains('is-open'); }

    open(trigger) {
      if (this.isOpen) return;
      if (HIDE.activeDrawer && HIDE.activeDrawer !== this) HIDE.activeDrawer.close(false);
      this.trigger = trigger || document.activeElement;
      this.inert = false;
      void this.offsetWidth;
      this.classList.add('is-open');
      lockScroll();
      $$(`[aria-controls="${this.id}"]`).forEach((el) => el.setAttribute('aria-expanded', 'true'));
      HIDE.activeDrawer = this;
      window.requestAnimationFrame(() => {
        const target = $('input[type="search"]', this) || this.panel;
        target && target.focus({ preventScroll: true });
      });
      this.dispatchEvent(new CustomEvent('drawer:open', { bubbles: true }));
    }

    close(restoreFocus = true) {
      if (!this.isOpen) return;
      this.classList.remove('is-open');
      unlockScroll();
      $$(`[aria-controls="${this.id}"]`).forEach((el) => el.setAttribute('aria-expanded', 'false'));
      if (HIDE.activeDrawer === this) HIDE.activeDrawer = null;
      window.setTimeout(() => { if (!this.isOpen) this.inert = true; }, 450);
      if (restoreFocus && this.trigger && document.contains(this.trigger)) this.trigger.focus({ preventScroll: true });
      this.dispatchEvent(new CustomEvent('drawer:close', { bubbles: true }));
    }
  }
  customElements.define('hide-drawer', HideDrawer);

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-drawer-open]');
    if (opener) {
      const drawer = document.getElementById(opener.dataset.drawerOpen);
      if (drawer && typeof drawer.open === 'function') {
        event.preventDefault();
        drawer.open(opener);
      }
      return;
    }
    const dialogOpener = event.target.closest('[data-dialog-open]');
    if (dialogOpener) {
      const dialog = document.getElementById(dialogOpener.dataset.dialogOpen);
      if (dialog && typeof dialog.showModal === 'function') {
        event.preventDefault();
        dialog.showModal();
        lockScroll();
        dialog.addEventListener('close', unlockScroll, { once: true });
      }
    }
  });

  // <dialog>: close button and click on the backdrop.
  document.addEventListener('click', (event) => {
    const dialog = event.target.closest('dialog[open]');
    if (!dialog) return;
    if (event.target.closest('[data-dialog-close]') || event.target === dialog) dialog.close();
  });

  /* ---------- Sticky header ---------- */
  class StickyHeader extends HTMLElement {
    connectedCallback() {
      this.wrapper = this.closest('.section-header') || this;
      this.behavior = this.dataset.behavior;
      // Clear bar: it stays clear while scrolling and only turns solid when something opens from it.
      this.blend = this.dataset.style === 'blend';
      this.wrapper.classList.toggle('is-blend', this.blend);
      this.lastY = window.scrollY;
      this.hovered = false;
      this.dropdowns = $$('details[data-dropdown]', this);
      this.update = this.update.bind(this);
      window.addEventListener('scroll', this.update, { passive: true });
      // Only a real mouse makes the header solid: a tap on a phone would leave it stuck.
      this.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; this.hovered = true; this.update(); });
      this.addEventListener('pointerleave', () => { this.hovered = false; this.update(); });
      this.addEventListener('focusin', () => this.update());
      this.addEventListener('focusout', () => window.setTimeout(this.update, 0));
      document.addEventListener('drawer:open', this.update);
      document.addEventListener('drawer:close', this.update);
      this.setupDropdowns();
      this.update();
    }

    disconnectedCallback() { window.removeEventListener('scroll', this.update); }

    update() {
      const y = window.scrollY;
      const dropdownOpen = this.dropdowns.some((d) => d.open);
      const solid = this.blend
        ? dropdownOpen || !!HIDE.activeDrawer
        : y > 8 || this.hovered || this.contains(document.activeElement) || dropdownOpen || !!HIDE.activeDrawer;
      this.wrapper.classList.toggle('is-solid', solid);
      if (this.behavior === 'scroll-up' && !dropdownOpen && !HIDE.activeDrawer) {
        const delta = y - this.lastY;
        if (y > 480 && delta > 6) this.setHidden(true);
        else if (delta < -6 || y < 120) this.setHidden(false);
      }
      this.lastY = y;
    }

    setHidden(hidden) {
      this.wrapper.classList.toggle('is-hidden', hidden);
      document.documentElement.classList.toggle('header-hidden', hidden);
    }

    setupDropdowns() {
      const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
      this.dropdowns.forEach((details) => {
        let timer;
        const open = () => {
          clearTimeout(timer);
          this.dropdowns.forEach((other) => { if (other !== details) other.open = false; });
          details.open = true;
          this.update();
        };
        const close = () => {
          timer = setTimeout(() => { details.open = false; this.update(); }, 160);
        };
        details.addEventListener('mouseenter', () => canHover.matches && open());
        details.addEventListener('mouseleave', () => canHover.matches && close());
        details.addEventListener('toggle', () => this.update());
        details.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && details.open) {
            details.open = false;
            $('summary', details).focus();
          }
        });
        details.addEventListener('focusout', (event) => {
          if (!details.contains(event.relatedTarget)) details.open = false;
        });
      });
      document.addEventListener('click', (event) => {
        this.dropdowns.forEach((details) => { if (!details.contains(event.target)) details.open = false; });
      });
    }
  }
  customElements.define('sticky-header', StickyHeader);

  /* ---------- Reveal on scroll ---------- */
  // An element hidden by its own clip-path (a photograph unveiled from the top,
  // a title written in from the left) has no visible area, so an observer never
  // sees it arrive. Those are watched through their parent instead.
  const revealProxies = new WeakMap();
  const reveal = (el) => {
    if (el.hasAttribute('data-reveal')) el.classList.add('is-revealed');
    (revealProxies.get(el) || []).forEach((child) => child.classList.add('is-revealed'));
    revealProxies.delete(el);
  };
  const makeRevealObserver = (threshold) => new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold });
  const revealObserver = 'IntersectionObserver' in window ? makeRevealObserver(0.08) : null;
  const proxyObserver = 'IntersectionObserver' in window ? makeRevealObserver(0) : null;

  HIDE.observeReveal = (root = document) => {
    const targets = $$('[data-reveal]:not(.is-revealed)', root);
    if (!document.documentElement.classList.contains('motion') || !revealObserver || reducedMotion.matches) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }
    targets.forEach((el) => {
      const clipped = window.getComputedStyle(el).clipPath !== 'none' && el.parentElement;
      if (!clipped) { revealObserver.observe(el); return; }
      const parent = el.parentElement;
      revealProxies.set(parent, (revealProxies.get(parent) || []).concat(el));
      proxyObserver.observe(parent);
    });
  };

  /* ---------- Quantity input ---------- */
  class QuantityInput extends HTMLElement {
    connectedCallback() {
      this.input = $('input', this);
      this.addEventListener('click', (event) => {
        const button = event.target.closest('[data-step]');
        if (!button || !this.input) return;
        const min = Number(this.input.min || 0);
        const max = this.input.max ? Number(this.input.max) : Infinity;
        const next = Math.min(max, Math.max(min, (Number(this.input.value) || 0) + Number(button.dataset.step)));
        if (next !== Number(this.input.value)) {
          this.input.value = next;
          this.input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
  }
  customElements.define('quantity-input', QuantityInput);

  /* ---------- Cart (AJAX API + Section Rendering) ---------- */
  const cartSectionIds = () => {
    const ids = [];
    if (document.getElementById('shopify-section-cart-drawer')) ids.push('cart-drawer');
    const page = $('[data-cart-page]');
    const pageSection = page && page.closest('.shopify-section');
    if (pageSection) ids.push(pageSection.id.replace('shopify-section-', ''));
    return ids;
  };

  const updateCount = (count, label) => {
    $$('[data-cart-count]').forEach((bubble) => {
      bubble.hidden = !count;
      if (bubble.firstChild && bubble.firstChild.nodeType === Node.TEXT_NODE) bubble.firstChild.nodeValue = count;
      const hiddenLabel = $('.visually-hidden', bubble);
      if (label && hiddenLabel) hiddenLabel.textContent = ` ${label}`;
    });
  };
  const countFrom = (el) => el && el.dataset.cartCountValue !== undefined && updateCount(Number(el.dataset.cartCountValue), el.dataset.cartCountLabel);

  const renderCartSections = (sections) => {
    if (!sections) return;
    Object.entries(sections).forEach(([id, html]) => {
      if (!html) return;
      const doc = parse(html);
      if (id === 'cart-drawer') {
        const fresh = $('#CartDrawer .drawer__panel', doc);
        const current = $('#CartDrawer .drawer__panel');
        if (fresh && current) {
          current.innerHTML = fresh.innerHTML;
          current.dataset.cartCountValue = fresh.dataset.cartCountValue;
          current.dataset.cartCountLabel = fresh.dataset.cartCountLabel;
          countFrom(fresh);
        }
      } else {
        const fresh = $(`#shopify-section-${id}`, doc) || doc.body;
        const current = document.getElementById(`shopify-section-${id}`);
        if (fresh && current) current.innerHTML = fresh.innerHTML;
        countFrom($('[data-cart-count-value]', fresh));
      }
    });
    HIDE.observeReveal();
  };

  const jsonHeaders = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };

  const handleResponse = async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status) {
      const error = new Error(data.description || data.message || strings.cartError || 'Error');
      error.data = data;
      throw error;
    }
    return data;
  };

  HIDE.cart = {
    async add(formData) {
      const sections = cartSectionIds();
      if (sections.length) {
        formData.append('sections', sections.join(','));
        formData.append('sections_url', window.location.pathname);
      }
      const response = await fetch(`${routes.cartAdd}.js`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: formData
      });
      const data = await handleResponse(response);
      if (data.sections) renderCartSections(data.sections);
      else this.refresh();
      document.dispatchEvent(new CustomEvent('cart:added', { detail: data }));
      return data;
    },

    async change(line, quantity) {
      const response = await fetch(`${routes.cartChange}.js`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ line, quantity, sections: cartSectionIds(), sections_url: window.location.pathname })
      });
      const data = await handleResponse(response);
      renderCartSections(data.sections);
      if (!data.sections) updateCount(data.item_count);
      return data;
    },

    async note(note) {
      await fetch(`${routes.cartUpdate}.js`, { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ note }) });
    },

    async refresh() {
      const ids = cartSectionIds();
      if (!ids.length) return;
      const response = await fetch(`${window.location.pathname}?sections=${ids.join(',')}`);
      renderCartSections(await response.json());
    },

    open() {
      if (HIDE.cartType === 'page') { window.location.href = routes.cart; return; }
      const drawer = document.getElementById('CartDrawer');
      if (drawer) drawer.open(document.getElementById('CartToggle'));
      else window.location.href = routes.cart;
    }
  };

  class CartItems extends HTMLElement {
    connectedCallback() {
      this.queue = debounce((input) => this.update(input), 350);
      this.addEventListener('change', (event) => {
        const input = event.target.closest('input[data-line]');
        if (input) this.queue(input);
      });
      this.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-remove-line]');
        if (!remove) return;
        event.preventDefault();
        this.update(null, Number(remove.dataset.removeLine), 0);
      });
    }

    async update(input, lineArg, qtyArg) {
      const line = lineArg || Number(input.dataset.line);
      const quantity = qtyArg !== undefined ? qtyArg : Math.max(0, Number(input.value) || 0);
      const item = $(`.cart-item[data-line="${line}"]`, this);
      const scope = this.closest('.drawer__panel') ? '#CartDrawer' : '[data-cart-page]';
      item && item.classList.add('is-loading');
      try {
        await HIDE.cart.change(line, quantity);
        HIDE.announce(strings.cartUpdated);
        const again = $(`${scope} input[data-line="${line}"]`);
        if (input && again) again.focus({ preventScroll: true });
        else { const panel = $(`${scope} .drawer__panel`) || $(scope); panel && panel.focus && panel.focus({ preventScroll: true }); }
      } catch (error) {
        item && item.classList.remove('is-loading');
        HIDE.announce(error.message);
        HIDE.cart.refresh();
      }
    }
  }
  customElements.define('cart-items', CartItems);

  document.addEventListener('change', debounce((event) => {
    if (event.target.matches('[data-cart-note]')) HIDE.cart.note(event.target.value);
  }, 400));

  /* ---------- Predictive search ---------- */
  class PredictiveSearch extends HTMLElement {
    connectedCallback() {
      this.input = $('input[type="search"]', this);
      this.results = $('[data-results]', this);
      this.suggestions = $('[data-suggestions]', this);
      if (this.dataset.enabled !== 'true' || !this.input || !routes.predictiveSearch) return;
      this.input.addEventListener('input', debounce(() => this.search(), 220));
    }

    async search() {
      const terms = this.input.value.trim();
      if (this.controller) this.controller.abort();
      if (terms.length < 2) {
        this.results.innerHTML = '';
        this.input.setAttribute('aria-expanded', 'false');
        if (this.suggestions) this.suggestions.hidden = false;
        return;
      }
      this.controller = new AbortController();
      const params = new URLSearchParams({
        q: terms,
        'resources[type]': 'product,collection,page,article,query',
        'resources[limit]': '6',
        'resources[options][unavailable_products]': 'last',
        section_id: 'predictive-search'
      });
      try {
        const response = await fetch(`${routes.predictiveSearch}?${params}`, { signal: this.controller.signal });
        if (!response.ok) throw new Error(response.status);
        const markup = $('.predictive', parse(await response.text()));
        this.results.innerHTML = markup ? markup.outerHTML : '';
        this.input.setAttribute('aria-expanded', markup ? 'true' : 'false');
        if (this.suggestions) this.suggestions.hidden = !!markup;
      } catch (error) {
        if (error.name !== 'AbortError') this.results.innerHTML = '';
      }
    }
  }
  customElements.define('predictive-search', PredictiveSearch);

  /* ---------- Details index (homepage "The details") ---------- */
  class DetailsIndex extends HTMLElement {
    connectedCallback() {
      this.items = $$('.details__item', this);
      this.stage = $$('.details__stage .media', this);
      const desktop = window.matchMedia('(min-width: 990px) and (hover: hover)');
      this.items.forEach((item, index) => {
        const trigger = $('.details__trigger', item);
        trigger && trigger.addEventListener('click', () => this.activate(index));
        trigger && trigger.addEventListener('focus', () => this.activate(index));
        item.addEventListener('mouseenter', () => desktop.matches && this.activate(index));
      });
      this.activate(Math.max(0, this.items.findIndex((i) => i.classList.contains('is-active'))));
    }

    activate(index) {
      this.items.forEach((item, i) => {
        const active = i === index;
        item.classList.toggle('is-active', active);
        const trigger = $('.details__trigger', item);
        trigger && trigger.setAttribute('aria-expanded', active ? 'true' : 'false');
      });
      this.stage.forEach((media, i) => media.classList.toggle('is-active', i === index));
    }
  }
  customElements.define('details-index', DetailsIndex);

  document.addEventListener('shopify:block:select', (event) => {
    const item = event.target.closest('.details__item');
    const index = item && item.closest('details-index');
    if (index) index.activate(Number(item.dataset.index));
  });

  /* ---------- Localization selectors ---------- */
  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-autosubmit]')) event.target.form.submit();
  });

  /* ---------- Favorites (kept in the visitor's browser) ---------- */
  const FAV_KEY = 'hide:favorites';
  const favorites = {
    read() {
      try { const list = JSON.parse(window.localStorage.getItem(FAV_KEY)); return Array.isArray(list) ? list : []; } catch (e) { return []; }
    },
    write(list) {
      try { window.localStorage.setItem(FAV_KEY, JSON.stringify(list.slice(0, 60))); } catch (e) { /* storage unavailable */ }
      syncFavorites();
    },
    toggle(data) {
      const list = this.read();
      const index = list.findIndex((item) => item.handle === data.handle);
      if (index > -1) list.splice(index, 1);
      else list.unshift(data);
      this.write(list);
      return index === -1;
    }
  };
  HIDE.favorites = favorites;

  const favCountLabel = (n) => {
    const templates = strings.favCount || {};
    let category = n === 1 ? 'one' : 'other';
    try { category = new Intl.PluralRules(document.documentElement.lang || 'en').select(n) === 'one' ? 'one' : 'other'; } catch (e) { /* keep fallback */ }
    return (templates[category] || '').replace(/\d+/, n);
  };

  const renderFavorites = (list) => {
    const target = $('[data-favorites-list]');
    if (!target) return;
    target.replaceChildren(...list.map((item) => {
      const li = document.createElement('li');
      li.className = 'fav-item';
      const media = document.createElement('a');
      media.className = 'fav-item__media media';
      media.href = item.url;
      media.tabIndex = -1;
      media.setAttribute('aria-hidden', 'true');
      if (item.image) {
        const img = document.createElement('img');
        Object.assign(img, { src: item.image, alt: '', loading: 'lazy', width: 300, height: 375 });
        media.append(img);
      }
      const info = document.createElement('div');
      info.className = 'fav-item__info';
      const title = document.createElement('a');
      title.className = 'fav-item__title';
      title.href = item.url;
      title.textContent = item.title;
      const price = document.createElement('p');
      price.className = 'fav-item__price';
      price.textContent = item.price || '';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'fav-item__remove';
      remove.textContent = strings.favRemove || 'Remove';
      remove.dataset.favoriteToggle = '';
      remove.dataset.handle = item.handle;
      info.append(title, price, remove);
      li.append(media, info);
      return li;
    }));
    const empty = $('[data-favorites-empty]');
    if (empty) empty.hidden = list.length > 0;
    const total = $('[data-favorites-total]');
    if (total) total.textContent = list.length ? `(${list.length})` : '';
  };

  function syncFavorites() {
    const list = favorites.read();
    const handles = new Set(list.map((item) => item.handle));
    // The header heart that only shows once something has been saved.
    $$('[data-favorites-auto]').forEach((link) => { link.hidden = !list.length; });
    $$('[data-favorites-count]').forEach((bubble) => {
      bubble.hidden = !list.length;
      if (bubble.firstChild && bubble.firstChild.nodeType === Node.TEXT_NODE) bubble.firstChild.nodeValue = list.length;
      const label = $('.visually-hidden', bubble);
      if (label) label.textContent = ` ${favCountLabel(list.length)}`;
    });
    $$('[data-favorite-toggle]').forEach((button) => {
      if (button.closest('[data-favorites-list]')) return;
      const on = handles.has(button.dataset.handle);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      const label = $('[data-favorite-label]', button);
      if (!label) return;
      const text = on ? strings.favRemove : strings.favAdd;
      label.textContent = label.hasAttribute('data-with-title') ? `${text}: ${button.dataset.title}` : text;
    });
    renderFavorites(list);
  }
  HIDE.syncFavorites = syncFavorites;

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-favorite-toggle]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const inList = !!button.closest('[data-favorites-list]');
    const { handle, title, url, price, image } = button.dataset;
    const added = favorites.toggle({ handle, title, url, price, image });
    if (added) {
      button.classList.remove('is-popping');
      void button.offsetWidth;
      button.classList.add('is-popping');
    }
    HIDE.announce(added ? strings.favAdded : strings.favRemoved);
    if (!inList) {
      HIDE.toast(added ? strings.favAdded : strings.favRemoved, added ? {
        label: strings.favView,
        run: () => { const drawer = document.getElementById('FavoritesDrawer'); if (drawer && drawer.open) drawer.open(button); }
      } : null);
    }
    if (inList) {
      const next = $('[data-favorites-list] [data-favorite-toggle]') || $('#FavoritesDrawer .drawer__panel');
      if (next) next.focus({ preventScroll: true });
    }
  });
  window.addEventListener('storage', (event) => { if (event.key === FAV_KEY) syncFavorites(); });

  /* ---------- Product card gallery (swipe, dots, hover) ---------- */
  class CardGallery extends HTMLElement {
    connectedCallback() {
      this.track = $('[data-track]', this);
      this.dots = $$('.card__dots i', this);
      if (!this.track || this.dots.length < 2) return;
      this.track.addEventListener('scroll', () => {
        const index = Math.round(this.track.scrollLeft / Math.max(1, this.track.clientWidth));
        this.dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
      }, { passive: true });
      const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
      const card = this.closest('.card');
      if (!card) return;
      card.addEventListener('mouseenter', () => finePointer.matches && this.go(1));
      card.addEventListener('mouseleave', () => finePointer.matches && this.go(0));
    }

    go(index) {
      this.track.scrollTo({ left: index * this.track.clientWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  }
  customElements.define('card-gallery', CardGallery);

  /* ---------- Quick add by size (product cards) ---------- */
  // On a touch screen the sizes sit behind a plus button on the card.
  const closeQuickPanels = (except) => {
    $$('.card.is-quick-open').forEach((card) => {
      if (card === except) return;
      card.classList.remove('is-quick-open');
      const toggle = $('[data-quick-toggle]', card);
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  };
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-quick-toggle]');
    if (!toggle) {
      if (!event.target.closest('.card__quick')) closeQuickPanels();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const card = toggle.closest('.card');
    closeQuickPanels(card);
    const open = card.classList.toggle('is-quick-open');
    toggle.setAttribute('aria-expanded', String(open));
    if (open) { const first = $('.card__size:not(:disabled)', card); if (first) first.focus({ preventScroll: true }); }
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeQuickPanels(); });

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-quick-add]');
    if (!button || !HIDE.cart) return;
    event.preventDefault();
    event.stopPropagation();
    const data = new FormData();
    data.append('id', button.dataset.quickAdd);
    data.append('quantity', '1');
    button.setAttribute('aria-busy', 'true');
    button.disabled = true;
    try {
      await HIDE.cart.add(data);
      HIDE.announce(strings.added);
      closeQuickPanels();
      HIDE.cart.open();
    } catch (error) {
      HIDE.announce(error.message);
      HIDE.toast(error.message);
      button.classList.add('is-error');
      window.setTimeout(() => button.classList.remove('is-error'), 1600);
    } finally {
      button.removeAttribute('aria-busy');
      button.disabled = false;
    }
  });

  /* ---------- Bottom shortcut bar ---------- */
  // Opening animation: the emblem alone, turning on film or drawn in CSS.
  // CSS and a few inline lines run it; this tidies up after it, lets a tap
  // skip it, and removes it for good if anything stalls.
  const setupIntro = () => {
    const intro = document.querySelector('[data-intro]');
    if (!intro) return;
    const root = document.documentElement;
    const classes = ['has-intro', 'has-intro--video', 'is-intro-leaving'];
    if (!root.classList.contains('has-intro')) { intro.remove(); return; }
    const exits = ['intro-out', 'intro-out-now', 'intro-fade', 'intro-fade-now'];
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      root.classList.remove(...classes);
      intro.remove();
    };
    intro.addEventListener('animationend', (e) => { if (e.target === intro && exits.includes(e.animationName)) done(); });
    intro.addEventListener('click', () => root.classList.add('is-intro-leaving'));
    window.setTimeout(done, 6500);
  };

  // The turning emblem, in the header and large in the hero. The film shows the mark in black on a
  // light ground; each frame is redrawn on a canvas with the ground made transparent and the mark in
  // the element's own text colour, so it sits on any background, a film included. The still emblem
  // stays in place for visitors who ask for less motion or less data, and whenever the film cannot
  // be played or read.
  const setupLogoFilm = () => {
    if (reducedMotion.matches || (navigator.connection && navigator.connection.saveData)) {
      // The still emblem stays; the films it would have been drawn from are not fetched.
      $$('[data-logo-film] video').forEach((video) => { video.removeAttribute('src'); video.load(); });
      return;
    }
    $$('[data-logo-film]').forEach((wrap) => {
      const video = wrap.querySelector('video');
      const canvas = wrap.querySelector('canvas');
      const ctx = canvas && canvas.getContext ? canvas.getContext('2d', { willReadFrequently: true }) : null;
      if (!video || !ctx) return;
      // A large emblem is drawn at the size it is shown, no larger than the film itself.
      if (canvas.width > 256) {
        const cap = window.innerWidth < 750 ? 480 : canvas.width;
        const shown = Math.round((wrap.clientWidth || canvas.width) * Math.min(window.devicePixelRatio || 1, 2));
        const side = Math.max(240, Math.min(cap, shown));
        canvas.width = side;
        canvas.height = side;
      }
      const size = canvas.width;
      let ink = [41, 35, 33];
      let inkSource = '';
      let failed = false;
      let lastTime = -1;
      let inView = true;
      const readInk = () => {
        const value = getComputedStyle(wrap).color;
        if (value === inkSource) return;
        inkSource = value;
        const parts = value.match(/[\d.]+/g);
        if (parts && parts.length >= 3) ink = [Number(parts[0]), Number(parts[1]), Number(parts[2])];
      };
      const paint = () => {
        if (failed || video.readyState < 2) return;
        readInk();
        if (video.currentTime === lastTime && inkSource === wrap.dataset.inked) return;
        lastTime = video.currentTime;
        wrap.dataset.inked = inkSource;
        try {
          ctx.drawImage(video, 0, 0, size, size);
          const frame = ctx.getImageData(0, 0, size, size);
          const px = frame.data;
          for (let i = 0; i < px.length; i += 4) {
            const light = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
            const alpha = light >= 228 ? 0 : light <= 38 ? 255 : (228 - light) * 255 / 190;
            px[i] = ink[0]; px[i + 1] = ink[1]; px[i + 2] = ink[2]; px[i + 3] = alpha;
          }
          ctx.putImageData(frame, 0, 0);
          wrap.classList.add('is-playing');
        } catch (error) {
          failed = true;
          wrap.classList.remove('is-playing');
          video.pause();
        }
      };
      const next = () => {
        if (failed) return;
        if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(tick);
        else window.requestAnimationFrame(tick);
      };
      const tick = () => { paint(); next(); };
      const play = () => {
        if (failed || document.hidden || !inView) return;
        video.muted = true;
        const attempt = video.play();
        if (attempt && attempt.catch) attempt.catch(() => {});
      };
      video.addEventListener('playing', next, { once: true });
      document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else play(); });
      // Over a film that can be paused, the emblem follows it.
      const host = wrap.closest('[data-film]');
      const main = host ? host.querySelector('video') : null;
      if (main && main !== video) {
        main.addEventListener('pause', () => video.pause());
        main.addEventListener('play', play);
      }
      if ('IntersectionObserver' in window && !wrap.closest('.section-header')) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => { inView = entry.isIntersecting; if (inView) play(); else video.pause(); });
        }).observe(wrap);
      }
      play();
    });
  };

  // Statements shown one at a time: a strip that snaps, two round buttons, a counter.
  const setupSlides = () => {
    $$('[data-slides]').forEach((root) => {
      const track = $('[data-slides-track]', root);
      if (!track) return;
      const total = track.children.length;
      const prev = $('[data-slides-prev]', root);
      const next = $('[data-slides-next]', root);
      const count = $('[data-slides-count]', root);
      const two = (n) => String(n).padStart(2, '0');
      let index = 0;
      const go = (to) => {
        const target = Math.max(0, Math.min(total - 1, to));
        track.scrollTo({ left: target * track.clientWidth, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      };
      const sync = () => {
        index = Math.round(track.scrollLeft / (track.clientWidth || 1));
        if (count) count.textContent = `${two(index + 1)} / ${two(total)}`;
        if (prev) prev.disabled = index <= 0;
        if (next) next.disabled = index >= total - 1;
      };
      let queued = false;
      track.addEventListener('scroll', () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(() => { queued = false; sync(); });
      }, { passive: true });
      if (prev) prev.addEventListener('click', () => go(index - 1));
      if (next) next.addEventListener('click', () => go(index + 1));
      track.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') { event.preventDefault(); go(index + 1); }
        if (event.key === 'ArrowLeft') { event.preventDefault(); go(index - 1); }
      });
      sync();
    });
  };

  /* ---------- Back to top (computer) ---------- */
  const setupToTop = () => {
    const button = $('[data-to-top]');
    if (!button) return;
    button.hidden = false;
    const update = () => button.classList.toggle('is-visible', window.scrollY > 1200);
    window.addEventListener('scroll', update, { passive: true });
    update();
    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      const main = document.getElementById('MainContent');
      if (main) main.focus({ preventScroll: true });
    });
  };

  /* ---------- Recently viewed (kept in this browser only) ---------- */
  const RECENT_KEY = 'hide:recent:2'; /* the list started over when foreign products stopped being recorded */
  const safePath = (value) => typeof value === 'string' && /^\/(?!\/)/.test(value);
  const safeImage = (value) => typeof value === 'string' && /^(https:\/\/|\/)/.test(value);
  const setupRecentlyViewed = () => {
    let list = [];
    try { list = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]'); } catch (error) { list = []; }
    if (!Array.isArray(list)) list = [];
    const current = $('[data-recent-product]');
    const handle = current ? current.dataset.handle : null;
    const section = $('[data-recently-viewed]');
    const target = section && $('[data-recent-list]', section);
    if (target) {
      const limit = parseInt(section.dataset.limit, 10) || 6;
      const items = list.filter((item) => item && item.handle && item.handle !== handle && safePath(item.url)).slice(0, limit);
      target.textContent = '';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'recent__item';
        const link = document.createElement('a');
        link.className = 'recent__link';
        link.href = item.url;
        const media = document.createElement('span');
        media.className = 'recent__media';
        if (safeImage(item.image)) {
          const img = document.createElement('img');
          img.src = item.image;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          media.appendChild(img);
        } else {
          const placeholder = $('[data-recent-placeholder]', section);
          media.classList.add('recent__media--empty');
          if (placeholder) media.appendChild(placeholder.content.cloneNode(true));
        }
        const title = document.createElement('span');
        title.className = 'recent__title';
        title.textContent = item.title || '';
        link.append(media, title);
        li.appendChild(link);
        target.appendChild(li);
      });
      section.hidden = items.length === 0;
    }
    if (handle && safePath(current.dataset.productUrl)) {
      const entry = { handle, title: current.dataset.title || '', url: current.dataset.productUrl, image: current.dataset.image || '' };
      list = [entry].concat(list.filter((item) => item && item.handle !== handle)).slice(0, 12);
      try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (error) { /* storage full or blocked: nothing to keep */ }
    }
  };

  const setupBottomNav = () => {
    const nav = $('[data-bottom-nav]');
    if (!nav) return;
    const KEY = 'hide:bottom-nav';
    try { if (window.sessionStorage.getItem(KEY) === 'hidden') { nav.hidden = true; return; } } catch (e) { /* storage unavailable */ }
    const afterScroll = nav.dataset.afterScroll === 'true';
    const update = () => nav.classList.toggle('is-visible', !afterScroll || window.scrollY > 120);
    update();
    window.addEventListener('scroll', update, { passive: true });
    const dismiss = $('[data-bottom-nav-dismiss]', nav);
    if (dismiss) {
      dismiss.addEventListener('click', () => {
        nav.hidden = true;
        try { window.sessionStorage.setItem(KEY, 'hidden'); } catch (e) { /* storage unavailable */ }
      });
    }
  };

  /* ---------- Films: silent loops that run while they are on screen ---------- */
  const setupFilms = () => {
    const films = document.querySelectorAll('[data-film]');
    if (!films.length) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !!(navigator.connection && navigator.connection.saveData);
    films.forEach((wrap) => {
      const video = wrap.querySelector('video');
      const toggle = wrap.querySelector('[data-film-toggle]');
      if (!video) return;
      video.muted = true;
      video.playsInline = true;
      video.removeAttribute('autoplay');
      let wanted = !calm;
      let inView = false;
      const sync = () => {
        const playing = !video.paused;
        wrap.classList.toggle('is-playing', playing);
        if (toggle) toggle.setAttribute('aria-label', playing ? toggle.dataset.labelPause : toggle.dataset.labelPlay);
      };
      const play = () => {
        const attempt = video.play();
        if (attempt && attempt.catch) attempt.catch(sync);
      };
      video.addEventListener('play', sync);
      video.addEventListener('pause', sync);
      if (toggle) {
        toggle.addEventListener('click', () => {
          wanted = video.paused;
          if (wanted) play(); else video.pause();
        });
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            inView = entry.isIntersecting;
            if (inView && wanted) play(); else video.pause();
          });
        }, { threshold: 0.35 }).observe(wrap);
      } else if (wanted) {
        play();
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) video.pause(); else if (inView && wanted) play();
      });
      sync();
    });
  };

  /* ---------- Lookbook: the wall travels sideways while the page holds still ---------- */
  /* On phones, on touch screens and under reduced motion it stays a strip to swipe; only the counter and the line follow. */
  const setupLookbooks = () => {
    $$('[data-lookbook]').forEach((section) => {
      if (section.dataset.ready) return;
      section.dataset.ready = 'true';
      const track = $('[data-lookbook-track]', section);
      const bar = $('[data-lookbook-bar]', section);
      const current = $('[data-lookbook-current]', section);
      const count = $$('.lookbook__figure', section).length;
      if (!track || !count) return;
      const roomy = window.matchMedia('(min-width: 990px) and (hover: hover) and (pointer: fine)');
      let pinned = false;
      let max = 0;
      let x = 0;
      let target = 0;
      let frame = 0;

      const report = (progress) => {
        if (bar) bar.style.setProperty('--p', progress.toFixed(4));
        if (current) current.textContent = String(Math.min(count, Math.round(progress * count) + 1));
      };
      const place = () => { track.style.transform = `translate3d(${-x.toFixed(2)}px, 0, 0)`; };
      const span = () => Math.max(0, section.offsetHeight - window.innerHeight);
      const read = () => {
        const room = span();
        const progress = room > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / room)) : 0;
        target = progress * max;
        report(progress);
      };
      const tick = () => {
        frame = 0;
        x += (target - x) * 0.16;
        if (Math.abs(target - x) < 0.5) x = target;
        place();
        if (x !== target) frame = window.requestAnimationFrame(tick);
      };
      const onScroll = () => {
        if (!pinned) return;
        read();
        if (!frame) frame = window.requestAnimationFrame(tick);
      };
      const onSwipe = () => {
        if (pinned) return;
        const room = track.scrollWidth - track.clientWidth;
        report(room > 0 ? Math.min(1, Math.max(0, track.scrollLeft / room)) : 0);
      };
      const apply = () => {
        const want = roomy.matches && !reducedMotion.matches;
        if (want !== pinned) {
          pinned = want;
          section.classList.toggle('is-pinned', pinned);
          if (pinned) track.scrollLeft = 0;
          else { section.style.height = ''; track.style.transform = ''; x = 0; target = 0; }
        }
        if (pinned) {
          max = Math.max(0, track.scrollWidth - track.clientWidth);
          section.style.height = `${window.innerHeight + max}px`;
          read();
          x = target;
          place();
        } else {
          onSwipe();
        }
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      track.addEventListener('scroll', onSwipe, { passive: true });
      window.addEventListener('resize', debounce(apply, 150));
      window.addEventListener('load', apply);
      if (roomy.addEventListener) roomy.addEventListener('change', apply);
      if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', apply);
      /* A control reached with the keyboard is brought into view by moving the page to where its plate stands. */
      section.addEventListener('focusin', (event) => {
        if (!pinned || max <= 0) return;
        const plate = event.target.closest('[data-lookbook-plate]');
        if (!plate) return;
        const wanted = Math.min(max, Math.max(0, plate.offsetLeft + plate.offsetWidth - track.clientWidth + 40));
        const top = section.getBoundingClientRect().top + window.scrollY + (wanted / max) * span();
        window.scrollTo({ top, behavior: 'auto' });
      });
      apply();
    });
  };

  /* ---------- House pages: links that work before the pages exist in the store ---------- */
  /* A link to a house page that has not been created yet is pointed to the view of the same name that ships with the theme. */
  const setupHouseLinks = () => {
    const house = HIDE.house;
    if (!house || !Array.isArray(house.missing) || !house.missing.length) return;
    const fix = (link) => {
      if (!link) return;
      const raw = link.getAttribute('href');
      if (!raw || raw.indexOf('/pages/') === -1) return;
      let url;
      try { url = new URL(raw, window.location.origin); } catch (error) { return; }
      if (url.origin !== window.location.origin) return;
      const match = url.pathname.match(/\/pages\/([a-z0-9-]+)\/?$/);
      if (!match || house.missing.indexOf(match[1]) === -1) return;
      link.setAttribute('href', house.base + '?view=' + match[1] + url.hash);
    };
    $$('a[href*="/pages/"]').forEach(fix);
    document.addEventListener('click', (event) => {
      const link = event.target.closest ? event.target.closest('a[href*="/pages/"]') : null;
      fix(link);
    }, true);
  };

  /* ---------- Boot ---------- */
  const boot = () => {
    setupHouseLinks();
    HIDE.observeReveal();
    syncFavorites();
    setupBottomNav();
    setupIntro();
    setupLogoFilm();
    setupFilms();
    setupSlides();
    setupLookbooks();
    setupToTop();
    setupRecentlyViewed();
    if (window.location.hash === '#favorites') {
      const drawer = document.getElementById('FavoritesDrawer');
      if (drawer && drawer.open) drawer.open();
    }
    if (window.location.hash === '#cart' || new URLSearchParams(window.location.search).has('cart_open')) HIDE.cart.open();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  document.addEventListener('shopify:section:load', (event) => { HIDE.observeReveal(event.target); syncFavorites(); setupLookbooks(); });
})();

/* ---------- Shop home: panels, tabs, dragged rows ---------- */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // The hero panels are swiped on a phone: the dots follow.
  const setupPanels = (root) => {
    root.querySelectorAll('[data-panels]').forEach((el) => {
      if (el.dataset.ready) return;
      el.dataset.ready = '1';
      const track = el.querySelector('[data-panels-track]');
      const dots = Array.from(el.querySelectorAll('[data-panels-dots] span'));
      if (!track || !dots.length) return;
      let frame;
      track.addEventListener('scroll', () => {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => {
          const index = Math.round(track.scrollLeft / (track.clientWidth || 1));
          dots.forEach((dot, i) => dot.classList.toggle('is-on', i === index));
        });
      }, { passive: true });
    });
  };

  // A row that runs off the screen can be dragged with the mouse. A drag is not a click.
  const setupDrag = (root) => {
    root.querySelectorAll('[data-drag-scroll]').forEach((track) => {
      if (track.dataset.ready) return;
      track.dataset.ready = '1';
      let startX = 0; let startLeft = 0; let moved = false; let down = false;
      track.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        down = true; moved = false; startX = event.clientX; startLeft = track.scrollLeft;
      });
      window.addEventListener('pointermove', (event) => {
        if (!down) return;
        const dx = event.clientX - startX;
        if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-dragging'); }
        if (moved) track.scrollLeft = startLeft - dx;
      });
      const end = () => {
        if (!down) return;
        down = false;
        window.setTimeout(() => track.classList.remove('is-dragging'), 0);
      };
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
      track.addEventListener('click', (event) => {
        if (!moved) return;
        event.preventDefault(); event.stopPropagation(); moved = false;
      }, true);
      track.addEventListener('dragstart', (event) => event.preventDefault());
    });
  };

  // Tabs that point to a part of the page scroll to it, and follow the page as it scrolls.
  const setupTabs = (root) => {
    root.querySelectorAll('[data-tabs]').forEach((nav) => {
      if (nav.dataset.ready) return;
      nav.dataset.ready = '1';
      const track = nav.querySelector('.tabs__track');
      const all = Array.from(nav.querySelectorAll('.tabs__link'));
      const pairs = all
        .filter((a) => (a.getAttribute('href') || '').length > 1 && a.getAttribute('href').charAt(0) === '#')
        .map((a) => [a, document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))])
        .filter((pair) => pair[1]);
      if (!pairs.length) return;
      const activate = (link) => {
        all.forEach((a) => a.classList.toggle('is-active', a === link));
        if (track && track.scrollWidth > track.clientWidth) track.scrollTo({ left: Math.max(0, link.offsetLeft - 20), behavior: reduce.matches ? 'auto' : 'smooth' });
      };
      pairs.forEach(([link, target]) => link.addEventListener('click', (event) => {
        event.preventDefault();
        target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        window.history.replaceState(null, '', link.getAttribute('href'));
      }));
      if (!('IntersectionObserver' in window)) return;
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const pair = pairs.find((item) => item[1] === entry.target);
          if (pair) activate(pair[0]);
        });
      }, { rootMargin: '-30% 0px -60% 0px' });
      pairs.forEach((pair) => observer.observe(pair[1]));
      // Back at the tabs themselves, the first one is the current one again.
      new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) activate(all[0]);
      }, { threshold: 1 }).observe(nav);
    });
  };

  const init = (root) => { setupPanels(root); setupDrag(root); setupTabs(root); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(document));
  else init(document);
  document.addEventListener('shopify:section:load', (event) => init(event.target));
})();
