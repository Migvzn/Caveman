/* =====================================================================
   HIDE — collection filtering and sorting
   Uses Shopify's Storefront Filtering and the Section Rendering API:
   the grid, counts and filter values update in place, the URL stays
   shareable, and the back button works. Requires assets/hide.js.
   ===================================================================== */
(() => {
  'use strict';

  const HIDE = window.HIDE || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const SLOTS = ['[data-results]', '[data-results-count]', '[data-active-filters]', '[data-filter-count]', '[data-facets-submit]'];

  class FacetFilters extends HTMLElement {
    connectedCallback() {
      this.sectionId = this.dataset.sectionId;
      this.cache = new Map();
      const submit = (HIDE.debounce || ((fn) => fn))(() => this.render(this.params()), 200);

      this.addEventListener('change', (event) => {
        if (event.target.closest('[data-facets-form]') || event.target.matches('[data-sort]')) submit();
      });
      this.addEventListener('submit', (event) => {
        if (event.target.matches('[data-facets-form]')) { event.preventDefault(); this.render(this.params()); }
      });
      this.addEventListener('click', (event) => {
        const link = event.target.closest('a[data-facet-link]');
        if (!link) return;
        event.preventDefault();
        this.render(new URL(link.href, window.location.origin).searchParams.toString());
      });
      this.onPop = () => this.render(window.location.search.slice(1), false);
      window.addEventListener('popstate', this.onPop);
    }

    disconnectedCallback() { window.removeEventListener('popstate', this.onPop); }

    get form() { return $('[data-facets-form]', this); }

    params() {
      const data = new FormData(this.form);
      const params = new URLSearchParams();
      for (const [key, value] of data.entries()) if (value !== '') params.append(key, value);
      return params.toString();
    }

    async render(params, push = true) {
      const results = $('[data-results]', this);
      if (results) results.classList.add('is-loading');
      const url = `${window.location.pathname}?section_id=${encodeURIComponent(this.sectionId)}${params ? `&${params}` : ''}`;
      try {
        let html = this.cache.get(url);
        if (!html) {
          const response = await fetch(url);
          if (!response.ok) throw new Error(response.status);
          html = await response.text();
          this.cache.set(url, html);
        }
        this.swap(html);
        if (push) window.history.pushState({}, '', `${window.location.pathname}${params ? `?${params}` : ''}`);
        if (HIDE.announce) {
          const count = $('[data-results-count]', this);
          HIDE.announce(count ? count.textContent.trim() : '');
        }
      } catch (error) {
        window.location.search = params;
      } finally {
        const fresh = $('[data-results]', this);
        if (fresh) fresh.classList.remove('is-loading');
      }
    }

    swap(html) {
      const doc = HIDE.parse ? HIDE.parse(html) : new DOMParser().parseFromString(html, 'text/html');
      SLOTS.forEach((selector) => {
        const next = $(selector, doc);
        const current = $(selector, this);
        if (next && current) current.innerHTML = next.innerHTML;
      });

      const nextForm = $('[data-facets-form]', doc);
      const form = this.form;
      if (nextForm && form) {
        const openStates = $$('details.facet', form).map((d) => d.open);
        const activeId = document.activeElement && form.contains(document.activeElement) ? document.activeElement.id : null;
        form.innerHTML = nextForm.innerHTML;
        $$('details.facet', form).forEach((d, i) => { if (openStates[i] !== undefined) d.open = openStates[i]; });
        if (activeId) {
          const el = document.getElementById(activeId);
          if (el) el.focus({ preventScroll: true });
        }
      }

      const nextSort = $('[data-sort]', doc);
      const sort = $('[data-sort]', this);
      if (nextSort && sort) sort.value = nextSort.value;

      if (HIDE.observeReveal) HIDE.observeReveal(this);
    }
  }
  customElements.define('facet-filters', FacetFilters);
})();
