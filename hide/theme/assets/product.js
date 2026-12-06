/* =====================================================================
   HIDE — product page
   Variant picker, add to bag, gallery with zoom, sticky mobile bar,
   product recommendations. Requires assets/hide.js (window.HIDE).
   ===================================================================== */
(() => {
  'use strict';

  const HIDE = window.HIDE || {};
  const strings = HIDE.strings || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const smooth = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const money = (cents) => (HIDE.formatMoney ? HIDE.formatMoney(cents) : (cents / 100).toFixed(2));

  /* ---------- Product info: variants + buy ---------- */
  class ProductInfo extends HTMLElement {
    connectedCallback() {
      this.form = document.getElementById(this.dataset.formId);
      this.idInput = this.form && $('[data-variant-input]', this.form);
      this.atc = $('[data-atc]', this);
      this.atcLabel = $('[data-atc-label]', this);
      this.error = $('[data-form-error]', this);
      this.picker = $('variant-picker', this);
      this.fieldsets = this.picker ? $$('fieldset.option', this.picker) : [];
      const json = this.picker && $('[data-variants]', this.picker);
      this.variants = json ? JSON.parse(json.textContent) : [];
      this.sizeUnselected = this.dataset.sizeUnselected === 'true';
      this.sticky = $('[data-sticky-buy]', this);
      this.stickyButton = this.sticky && $('[data-sticky-atc]', this.sticky);
      this.gallery = $('media-gallery', this);

      if (this.picker) this.picker.addEventListener('change', (event) => this.onOptionChange(event));
      if (this.form) this.form.addEventListener('submit', (event) => this.onSubmit(event));
      if (this.stickyButton) this.stickyButton.addEventListener('click', () => this.onStickyClick());
      this.setupSticky();
      if (this.variants.length) this.refreshAvailability(this.selectedOptions());
    }

    selectedOptions() {
      return this.fieldsets.map((fieldset) => {
        const checked = $('input:checked', fieldset);
        return checked ? checked.value : null;
      });
    }

    findVariant(selected) {
      return this.variants.find((variant) => variant.options.every((value, index) => value === selected[index])) || null;
    }

    onOptionChange(event) {
      const input = event.target;
      const fieldset = input.closest('fieldset.option');
      if (!fieldset) return;
      const label = $('[data-selected-value]', fieldset);
      if (label) label.textContent = input.value;
      fieldset.classList.remove('is-required');

      const selected = this.selectedOptions();
      this.sizeUnselected = selected.includes(null);
      this.refreshAvailability(selected);
      if (this.sizeUnselected) {
        this.setButton(strings.selectSize, false);
        return;
      }
      const variant = this.findVariant(selected);
      this.renderVariant(variant);
    }

    // Marks values that cannot be bought given the other current choices.
    refreshAvailability(selected) {
      this.fieldsets.forEach((fieldset, index) => {
        $$('.option__value', fieldset).forEach((wrapper) => {
          const input = $('input', wrapper);
          const possible = this.variants.some((variant) =>
            variant.available &&
            variant.options[index] === input.value &&
            variant.options.every((value, i) => i === index || selected[i] === null || selected[i] === value)
          );
          wrapper.classList.toggle('is-unavailable', !possible);
        });
      });
    }

    renderVariant(variant) {
      if (!variant) {
        if (this.idInput) this.idInput.value = '';
        this.setButton(strings.unavailable, true);
        this.setAvailability(null);
        return;
      }
      if (this.idInput) this.idInput.value = variant.id;
      if (this.dataset.updateUrl !== 'false') {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url.toString());
      }

      const priceSlot = $('[data-price-slot]', this);
      if (priceSlot) {
        const compare = variant.compare_at_price && variant.compare_at_price > variant.price;
        priceSlot.innerHTML = `<span class="price price--lg" data-price><span>${money(variant.price)}</span>${compare ? `<s>${money(variant.compare_at_price)}</s>` : ''}</span>`;
      }
      const stickyPrice = this.sticky && $('[data-sticky-price]', this.sticky);
      if (stickyPrice) stickyPrice.textContent = money(variant.price);

      this.setAvailability(variant);
      this.setButton(variant.available ? strings.addToCart : strings.soldOut, !variant.available);
      if (variant.featured_media && this.gallery) this.gallery.show(variant.featured_media.id);
    }

    setAvailability(variant) {
      const el = $('[data-availability]', this);
      if (!el) return;
      const available = !!(variant && variant.available);
      el.classList.toggle('availability--in', available);
      el.textContent = variant ? (available ? strings.inStock : strings.soldOut) : strings.unavailable;
    }

    setButton(label, disabled) {
      if (this.atc) {
        this.atc.disabled = disabled;
        if (this.atcLabel) this.atcLabel.textContent = label;
      }
      if (this.stickyButton) {
        this.stickyButton.disabled = disabled;
        this.stickyButton.textContent = label;
      }
    }

    requireOption() {
      const fieldset = this.fieldsets.find((f) => !$('input:checked', f));
      if (!fieldset) return;
      fieldset.classList.remove('is-required');
      void fieldset.offsetWidth;
      fieldset.classList.add('is-required');
      const rect = fieldset.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > window.innerHeight - 80) fieldset.scrollIntoView({ behavior: smooth(), block: 'center' });
      const first = $('input:not(:disabled)', fieldset);
      if (first) first.focus({ preventScroll: true });
      HIDE.announce && HIDE.announce(this.atcLabel ? this.atcLabel.textContent.trim() : '');
    }

    async onSubmit(event) {
      event.preventDefault();
      if (this.sizeUnselected || !this.idInput || !this.idInput.value) { this.requireOption(); return; }
      if (!this.atc || this.atc.disabled || this.atc.classList.contains('is-busy')) return;

      this.atc.classList.add('is-busy');
      this.atc.setAttribute('aria-busy', 'true');
      if (this.atcLabel) this.atcLabel.textContent = strings.adding;
      if (this.error) this.error.hidden = true;

      try {
        await HIDE.cart.add(new FormData(this.form));
        this.atc.classList.remove('is-busy');
        this.atc.classList.add('is-done');
        if (this.atcLabel) this.atcLabel.textContent = strings.added;
        HIDE.announce && HIDE.announce(strings.added);
        HIDE.cart.open();
        window.setTimeout(() => {
          this.atc.classList.remove('is-done');
          if (this.atcLabel) this.atcLabel.textContent = strings.addToCart;
        }, 1800);
      } catch (error) {
        this.atc.classList.remove('is-busy');
        if (this.atcLabel) this.atcLabel.textContent = strings.addToCart;
        if (this.error) { this.error.textContent = error.message; this.error.hidden = false; }
      } finally {
        this.atc.removeAttribute('aria-busy');
      }
    }

    onStickyClick() {
      if (this.sizeUnselected) {
        this.requireOption();
        return;
      }
      if (this.form.requestSubmit) this.form.requestSubmit(this.atc);
      else this.atc.click();
    }

    setupSticky() {
      const target = $('[data-buy-block]', this);
      if (!this.sticky || !target || !('IntersectionObserver' in window)) return;
      const observer = new IntersectionObserver(([entry]) => {
        const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        this.sticky.classList.toggle('is-visible', show);
        this.sticky.setAttribute('aria-hidden', show ? 'false' : 'true');
        if (this.stickyButton) this.stickyButton.tabIndex = show ? 0 : -1;
      });
      observer.observe(target);
    }
  }
  if (!customElements.get('product-info')) customElements.define('product-info', ProductInfo);

  /* ---------- Gallery ---------- */
  class MediaGallery extends HTMLElement {
    connectedCallback() {
      this.track = $('[data-track]', this);
      this.items = $$('.gallery__item', this);
      this.counter = $('[data-counter]', this);
      this.bar = $('.gallery__bar span', this);
      this.zoomButtons = $$('[data-zoom-src]', this);
      this.dialog = $('[data-zoom-dialog]', this.closest('product-info') || document);
      this.index = 0;
      if (this.track) this.track.addEventListener('scroll', () => this.onScroll(), { passive: true });
      this.zoomButtons.forEach((button, i) => button.addEventListener('click', () => this.openZoom(i)));
      this.setupZoom();
    }

    onScroll() {
      window.cancelAnimationFrame(this.frame);
      this.frame = window.requestAnimationFrame(() => {
        const width = this.track.clientWidth || 1;
        const index = Math.round(this.track.scrollLeft / width);
        if (index === this.index) return;
        this.index = index;
        if (this.counter) this.counter.textContent = `${index + 1} / ${this.items.length}`;
        if (this.bar) this.bar.style.setProperty('--x', `${index * 100}%`);
      });
    }

    show(mediaId) {
      const item = this.items.find((el) => el.dataset.mediaId === String(mediaId));
      if (!item) return;
      const mobile = window.matchMedia('(max-width: 989px)').matches;
      if (mobile) this.track.scrollTo({ left: item.offsetLeft - this.track.offsetLeft, behavior: smooth() });
      else {
        const rect = item.getBoundingClientRect();
        if (rect.top < 0 || rect.top > window.innerHeight * 0.6) item.scrollIntoView({ behavior: smooth(), block: 'start' });
      }
    }

    setupZoom() {
      if (!this.dialog) return;
      this.zoomImg = $('[data-zoom-img]', this.dialog);
      this.zoomScroller = $('[data-zoom-scroller]', this.dialog);
      this.zoomCount = $('[data-zoom-count]', this.dialog);
      $('[data-zoom-close]', this.dialog).addEventListener('click', () => this.dialog.close());
      $$('[data-zoom-step]', this.dialog).forEach((button) =>
        button.addEventListener('click', () => this.openZoom((this.zoomIndex + Number(button.dataset.zoomStep) + this.zoomButtons.length) % this.zoomButtons.length))
      );
      this.zoomImg.addEventListener('click', (event) => this.toggleZoom(event));
      this.dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') this.openZoom((this.zoomIndex + 1) % this.zoomButtons.length);
        if (event.key === 'ArrowLeft') this.openZoom((this.zoomIndex - 1 + this.zoomButtons.length) % this.zoomButtons.length);
      });
      this.dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('scroll-lock');
        const button = this.zoomButtons[this.zoomIndex];
        if (button) button.focus({ preventScroll: true });
      });
    }

    openZoom(index) {
      if (!this.dialog || !this.zoomButtons[index]) return;
      this.zoomIndex = index;
      const button = this.zoomButtons[index];
      this.dialog.classList.remove('is-zoomed');
      this.zoomImg.src = button.dataset.zoomSrc;
      this.zoomImg.alt = button.dataset.zoomAlt || '';
      if (this.zoomCount) this.zoomCount.textContent = `${index + 1} / ${this.zoomButtons.length}`;
      $$('[data-zoom-step]', this.dialog).forEach((b) => { b.hidden = this.zoomButtons.length < 2; });
      if (!this.dialog.open) {
        this.dialog.showModal();
        document.documentElement.classList.add('scroll-lock');
      }
    }

    toggleZoom(event) {
      const rect = this.zoomImg.getBoundingClientRect();
      const rx = (event.clientX - rect.left) / rect.width;
      const ry = (event.clientY - rect.top) / rect.height;
      const zoomed = this.dialog.classList.toggle('is-zoomed');
      if (zoomed) {
        window.requestAnimationFrame(() => {
          const s = this.zoomScroller;
          s.scrollLeft = rx * (s.scrollWidth - s.clientWidth);
          s.scrollTop = ry * (s.scrollHeight - s.clientHeight);
        });
      }
    }
  }
  if (!customElements.get('media-gallery')) customElements.define('media-gallery', MediaGallery);

  /* ---------- Product recommendations ---------- */
  class ProductRecommendations extends HTMLElement {
    connectedCallback() {
      if (!this.dataset.url || this.querySelector('.product-grid')) return;
      const load = async () => {
        try {
          const response = await fetch(this.dataset.url);
          const doc = HIDE.parse ? HIDE.parse(await response.text()) : new DOMParser().parseFromString(await response.text(), 'text/html');
          const fresh = doc.querySelector('product-recommendations');
          if (fresh && fresh.innerHTML.trim()) {
            this.innerHTML = fresh.innerHTML;
            HIDE.observeReveal && HIDE.observeReveal(this);
          }
        } catch (error) {
          /* Recommendations are optional: fail silently. */
        }
      };
      if (!('IntersectionObserver' in window)) { load(); return; }
      const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { observer.disconnect(); load(); }
      }, { rootMargin: '0px 0px 600px 0px' });
      observer.observe(this);
    }
  }
  if (!customElements.get('product-recommendations')) customElements.define('product-recommendations', ProductRecommendations);
})();
