// Local preview server for the HIDE Shopify theme.
//
// Renders the real theme files (layout, JSON templates, sections, snippets,
// locales, settings) with LiquidJS, mock Shopify objects and demo data, and
// emulates the storefront endpoints the theme calls: AJAX cart, Section
// Rendering API, predictive search, product recommendations and collection
// filtering. Development tool only: it is not part of the theme ZIP and the
// demo catalogue (titles, prices, sizes) is not real product information.
//
//   cd hide/preview && npm install && npm start   ->  http://localhost:4300
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { Liquid, Tag, Drop, Value } = require('liquidjs');
const demo = require('./data');

const THEME = path.resolve(__dirname, '../theme');
const PORT = Number(process.env.PORT || 4300);
const RIBBON = process.env.PREVIEW_RIBBON !== '0';

/* ------------------------------------------------------------------ */
/* Diagnostics: missing properties, missing translations, errors       */
/* ------------------------------------------------------------------ */
const diag = { missing: new Set(), translations: new Set(), errors: [] };
const IGNORE_PROPS = new Set(['toLiquid', 'liquidMethodMissing', 'size', 'first', 'last', 'valueOf', 'toString', 'toJSON',
  'then', 'constructor', 'length', 'equals', 'gt', 'geq', 'lt', 'leq', 'contains', '__proto__', 'inspect', 'nodeType',
  'asymmetricMatch', '$$typeof', 'getText']);
const proxies = new WeakMap();
function track(obj, label) {
  if (obj === null || typeof obj !== 'object' || obj instanceof Drop) return obj;
  if (proxies.has(obj)) return proxies.get(obj);
  const proxy = new Proxy(obj, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof prop !== 'string') return value;
      if (!(prop in target) && prop !== 'next' && !IGNORE_PROPS.has(prop) && !/^-?\d+$/.test(prop)) diag.missing.add(`${label}.${prop}`);
      if (value && typeof value === 'object' && !(value instanceof Drop)) {
        return track(value, Array.isArray(target) ? `${label}[]` : `${label}.${prop}`);
      }
      return value;
    }
  });
  proxies.set(obj, proxy);
  return proxy;
}

/* ------------------------------------------------------------------ */
/* Theme files                                                          */
/* ------------------------------------------------------------------ */
const read = (rel) => fs.readFileSync(path.join(THEME, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(THEME, rel));
const readJSON = (rel) => JSON.parse(read(rel).replace(/^﻿/, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));
const SCHEMA_RE = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/;
const STRIP_RE = /\{%-?\s*(schema|javascript|stylesheet)\s*-?%\}[\s\S]*?\{%-?\s*end\1\s*-?%\}/g;

const sectionCache = new Map();
function sectionFile(type) {
  // Re-parsed when the file changes, so an edited section shows without a restart.
  const mtime = fs.statSync(path.join(THEME, `sections/${type}.liquid`)).mtimeMs;
  const hit = sectionCache.get(type);
  if (!hit || hit.mtime !== mtime) {
    const src = read(`sections/${type}.liquid`);
    const m = src.match(SCHEMA_RE);
    const schema = m ? JSON.parse(m[1]) : {};
    sectionCache.set(type, { mtime, schema, tpl: engine.parse(src.replace(STRIP_RE, ''), `sections/${type}.liquid`) });
  }
  return sectionCache.get(type);
}

const { AsyncLocalStorage } = require('node:async_hooks');
const langStore = new AsyncLocalStorage();
const currentLang = () => (langStore.getStore() || {}).lang || 'fr';
const LOCALE_FILES = { fr: 'locales/fr.json', en: 'locales/en.default.json' };
const localeCache = {};
function localeData(lang) {
  const rel = LOCALE_FILES[lang] || LOCALE_FILES.en;
  const mtime = fs.statSync(path.join(THEME, rel)).mtimeMs;
  if (!localeCache[rel] || localeCache[rel].mtime !== mtime) localeCache[rel] = { mtime, data: readJSON(rel) };
  return localeCache[rel].data;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const handleize = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const hash = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return 10000000000 + (h % 89999999999); };
const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function kw(args) {
  const positional = []; const named = {};
  for (const a of args) {
    if (Array.isArray(a) && a.length === 2 && typeof a[0] === 'string' && /^[\w-]+$/.test(a[0])) named[a[0]] = a[1];
    else positional.push(a);
  }
  return { positional, named };
}

function splitArgs(s) {
  const out = []; let cur = ''; let quote = null; let depth = 0;
  for (const ch of s) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

class LookupDrop extends Drop {
  constructor(fn) { super(); this.fn = fn; }
  liquidMethodMissing(key) { return this.fn(key); }
}
const metafields = () => new LookupDrop(() => new LookupDrop(() => null));

function keyed(list, key = 'handle') {
  const arr = list.slice();
  for (const item of list) if (item && item[key] != null) arr[item[key]] = item;
  return arr;
}

/* ------------------------------------------------------------------ */
/* Money                                                                 */
/* ------------------------------------------------------------------ */
const amount = (cents) => (Number(cents || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONEY_FORMAT = '€{{amount}}';

/* ------------------------------------------------------------------ */
/* Catalogue drops                                                       */
/* ------------------------------------------------------------------ */
class OptionValue extends Drop {
  constructor(name, extra) { super(); this.name = name; Object.assign(this, extra); }
  valueOf() { return this.name; }
  toString() { return this.name; }
  toJSON() { return this.name; }
}

function imageDrop(image) {
  if (!image) return null;
  return { ...image, id: hash(image.src), url: image.src, media_type: 'image', aspect_ratio: image.width / image.height,
    attached_to_variant: false, variants: [], focal_point: null, presentation: { focal_point: null } };
}

function productDrop(raw, selectedVariantId = null) {
  if (!raw) return null;
  const media = raw.media.map((m, i) => ({ id: m.id, media_type: 'image', alt: m.alt, position: i + 1,
    preview_image: imageDrop(m), src: m.src, width: m.width, height: m.height, aspect_ratio: m.width / m.height, presentation: { focal_point: null } }));
  const images = raw.images.map(imageDrop);
  const variants = raw.variants.map((v) => {
    const featuredMedia = v.featured_media ? media.find((m) => m.id === v.featured_media.id) || null : null;
    return {
      id: v.id, title: v.title, name: `${raw.title} - ${v.title}`, public_title: v.title, options: v.options,
      option1: v.option1, option2: v.option2, option3: v.option3,
      price: v.price, compare_at_price: v.compare_at_price, available: v.available, sku: v.sku, barcode: '',
      url: `${raw.url}?variant=${v.id}`, selected: v.id === selectedVariantId, matched: true,
      featured_media: featuredMedia, featured_image: featuredMedia ? featuredMedia.preview_image : null,
      image: featuredMedia ? featuredMedia.preview_image : null,
      inventory_management: v.inventory_management, inventory_quantity: v.inventory_quantity, inventory_policy: 'deny',
      requires_shipping: true, taxable: true, weight: 0, incoming: false, next_incoming_date: null,
      quantity_rule: { min: 1, max: null, increment: 1 }, quantity_price_breaks: [],
      unit_price: null, unit_price_measurement: null, selling_plan_allocations: [], store_availabilities: [], metafields: metafields()
    };
  });
  const selected = variants.find((v) => v.id === selectedVariantId) || null;
  const firstAvailable = variants.find((v) => v.available) || variants[0];
  const current = selected || firstAvailable;
  const options = raw._options.map((o, i) => ({
    name: o.name, position: i + 1,
    selected_value: selected ? selected.options[i] : (raw._options[i].values.length === 1 ? o.values[0] : null),
    values: o.values.map((val) => {
      const variant = variants.find((v) => v.options[i] === val && v.options.every((x, j) => j === i || x === current.options[j])) || null;
      return new OptionValue(val, {
        id: hash(`${raw.handle}-${o.name}-${val}`), available: variants.some((v) => v.options[i] === val && v.available),
        selected: current.options[i] === val, swatch: null, variant, product_url: raw.url
      });
    })
  }));
  const product = {
    id: raw.id, handle: raw.handle, title: raw.title, type: raw.type, vendor: raw.vendor, url: raw.url, tags: raw.tags,
    description: raw.description, content: raw.description,
    price: raw.price, price_min: raw.price_min, price_max: raw.price_max, price_varies: raw.price_varies,
    compare_at_price: null, compare_at_price_min: 0, compare_at_price_max: 0, compare_at_price_varies: false,
    available: raw.variants.some((v) => v.available), created_at: `2026-11-0${raw.created}T10:00:00Z`, published_at: `2026-11-0${raw.created}T10:00:00Z`,
    media, images, featured_media: media[0] || null, featured_image: images[0] || null,
    options: raw._options.map((o) => o.name), options_with_values: options, options_by_name: Object.fromEntries(options.map((o) => [o.name.toLowerCase(), o])),
    variants, variants_count: variants.length, has_only_default_variant: false,
    selected_variant: selected, first_available_variant: firstAvailable, selected_or_first_available_variant: current,
    requires_selling_plan: false, selling_plan_groups: [], selected_selling_plan: null, selected_or_first_available_selling_plan_allocation: null,
    'gift_card?': false, quantity_price_breaks_configured: false, template_suffix: null, metafields: metafields(), collections: []
  };
  return product;
}

/* ------------------------------------------------------------------ */
/* Collections and filters                                               */
/* ------------------------------------------------------------------ */
const SORT_OPTIONS = [
  { name: 'Featured', value: 'manual' }, { name: 'Best selling', value: 'best-selling' },
  { name: 'Alphabetically, A-Z', value: 'title-ascending' }, { name: 'Alphabetically, Z-A', value: 'title-descending' },
  { name: 'Price, low to high', value: 'price-ascending' }, { name: 'Price, high to low', value: 'price-descending' },
  { name: 'Date, old to new', value: 'created-ascending' }, { name: 'Date, new to old', value: 'created-descending' }
];

function sortProducts(list, sortBy) {
  const arr = list.slice();
  const by = {
    'title-ascending': (a, b) => a.title.localeCompare(b.title), 'title-descending': (a, b) => b.title.localeCompare(a.title),
    'price-ascending': (a, b) => a.price - b.price, 'price-descending': (a, b) => b.price - a.price,
    'created-ascending': (a, b) => a.created - b.created, 'created-descending': (a, b) => b.created - a.created
  }[sortBy];
  return by ? arr.sort(by) : arr;
}

function filterDefinitions(products) {
  const defs = [{ key: 'availability', label: 'Availability', param: 'filter.v.availability', type: 'boolean' }];
  const optionNames = [];
  products.forEach((p) => p._options.forEach((o) => { if (!optionNames.includes(o.name)) optionNames.push(o.name); }));
  optionNames.forEach((name) => defs.push({ key: `option.${name}`, label: name, param: `filter.v.option.${handleize(name)}`, type: 'list', option: name }));
  defs.push({ key: 'price', label: 'Price', param: 'filter.v.price', type: 'price_range' });
  return defs;
}

function matches(p, def, values, params) {
  if (def.type === 'price_range') {
    const gte = params.get('filter.v.price.gte'); const lte = params.get('filter.v.price.lte');
    if (gte !== null && gte !== '' && p.price < Number(gte) * 100) return false;
    if (lte !== null && lte !== '' && p.price > Number(lte) * 100) return false;
    return true;
  }
  if (!values.length) return true;
  if (def.key === 'availability') {
    const available = p.variants.some((v) => v.available);
    return values.some((v) => (v === '1' ? available : !available));
  }
  const idx = p._options.findIndex((o) => o.name === def.option);
  if (idx < 0) return false;
  return p.variants.some((v) => values.includes(v.options[idx]));
}

function applyFilters(products, defs, params, except = null) {
  return products.filter((p) => defs.every((def) => def === except || matches(p, def, params.getAll(def.param), params)));
}

function buildCollection(raw, params, basePath) {
  if (!raw) return null;
  const base = raw.products.map((h) => demo.byHandle[h]).filter(Boolean);
  const defs = filterDefinitions(base);
  const sortBy = params.get('sort_by') || 'manual';
  const filtered = applyFilters(base, defs, params);
  const urlWith = (mutate) => {
    const next = new URLSearchParams(params); next.delete('page'); next.delete('section_id'); mutate(next);
    const qs = next.toString(); return `${basePath}${qs ? `?${qs}` : ''}`;
  };
  const filters = defs.map((def) => {
    const pool = applyFilters(base, defs, params, def);
    if (def.type === 'price_range') {
      const max = Math.max(0, ...base.map((p) => p.price));
      const gte = params.get('filter.v.price.gte'); const lte = params.get('filter.v.price.lte');
      const active = (gte || lte) ? [{ label: 'Price', value: '', url_to_remove: urlWith((n) => { n.delete('filter.v.price.gte'); n.delete('filter.v.price.lte'); }) }] : [];
      return { label: def.label, param_name: def.param, type: 'price_range', presentation: null, range_max: max,
        min_value: { param_name: 'filter.v.price.gte', value: gte ? Number(gte) * 100 : null },
        max_value: { param_name: 'filter.v.price.lte', value: lte ? Number(lte) * 100 : null },
        active_values: active, values: [], inactive_values: [],
        url_to_remove: urlWith((n) => { n.delete('filter.v.price.gte'); n.delete('filter.v.price.lte'); }) };
    }
    const selected = params.getAll(def.param);
    let raws;
    if (def.key === 'availability') {
      raws = [{ value: '1', label: 'In stock', count: pool.filter((p) => p.variants.some((v) => v.available)).length },
        { value: '0', label: 'Out of stock', count: pool.filter((p) => !p.variants.some((v) => v.available)).length }];
    } else {
      const all = [];
      base.forEach((p) => { const o = p._options.find((x) => x.name === def.option); if (o) o.values.forEach((v) => { if (!all.includes(v)) all.push(v); }); });
      raws = all.map((v) => ({ value: v, label: v, count: pool.filter((p) => matches(p, def, [v], params)).length }));
    }
    const values = raws.map((r) => ({
      label: r.label, value: r.value, param_name: def.param, count: r.count, active: selected.includes(r.value), swatch: null, image: null,
      url_to_add: urlWith((n) => n.append(def.param, r.value)),
      url_to_remove: urlWith((n) => { const keep = n.getAll(def.param).filter((x) => x !== r.value); n.delete(def.param); keep.forEach((x) => n.append(def.param, x)); })
    }));
    return { label: def.label, param_name: def.param, type: def.type, operator: 'OR', presentation: 'text', values,
      active_values: values.filter((v) => v.active), inactive_values: values.filter((v) => !v.active),
      true_value: def.type === 'boolean' ? values[0] : null, false_value: def.type === 'boolean' ? values[1] : null,
      url_to_remove: urlWith((n) => n.delete(def.param)) };
  });
  const products = sortProducts(filtered, sortBy).map((p) => productDrop(p));
  return {
    id: hash(raw.handle), handle: raw.handle, title: raw.title, description: raw.description, url: `/collections/${raw.handle}`,
    image: null, featured_image: products[0] ? products[0].featured_image : null,
    products, products_count: products.length, all_products_count: base.length, filters,
    sort_options: SORT_OPTIONS, sort_by: params.get('sort_by') || '', default_sort_by: 'manual',
    all_tags: [], tags: [], all_types: [...new Set(base.map((p) => p.type))], all_vendors: [...new Set(base.map((p) => p.vendor))],
    current_type: null, current_vendor: null, template_suffix: null, metafields: metafields(), next_product: null, previous_product: null
  };
}

/* ------------------------------------------------------------------ */
/* Cart state (one in-memory cart for the preview)                       */
/* ------------------------------------------------------------------ */
const cartState = { lines: [], note: '' };
function findVariant(id) {
  for (const p of demo.products) { const v = p.variants.find((x) => String(x.id) === String(id)); if (v) return { p, v }; }
  return null;
}
function cartDrop() {
  const items = cartState.lines.map((line, i) => {
    const { p, v } = findVariant(line.id);
    const product = productDrop(p, v.id);
    const variant = product.variants.find((x) => x.id === v.id);
    return {
      id: v.id, key: `${v.id}:${hash(String(v.id))}`, variant_id: v.id, product_id: p.id, product, variant,
      title: `${p.title} - ${v.title}`, product_title: p.title, variant_title: v.title, quantity: line.quantity,
      price: v.price, original_price: v.price, final_price: v.price, line_price: v.price * line.quantity,
      original_line_price: v.price * line.quantity, final_line_price: v.price * line.quantity, total_discount: 0,
      url: variant.url, image: product.featured_image, featured_media: product.featured_media, sku: v.sku, vendor: 'HIDE',
      options_with_values: p._options.map((o, j) => ({ name: o.name, value: v.options[j] })),
      properties: {}, selling_plan_allocation: null, line_level_discount_allocations: [], discounts: [],
      unit_price: null, unit_price_measurement: null, requires_shipping: true, gift_card: false, index: i + 1,
      url_to_remove: `/cart/change?line=${i + 1}&quantity=0`
    };
  });
  const total = items.reduce((s, it) => s + it.final_line_price, 0);
  return {
    items, item_count: items.reduce((s, it) => s + it.quantity, 0), note: cartState.note, attributes: {},
    total_price: total, original_total_price: total, items_subtotal_price: total, total_discount: 0, total_weight: 0,
    cart_level_discount_applications: [], discount_applications: [], requires_shipping: items.length > 0, taxes_included: true,
    currency: { iso_code: 'EUR', symbol: '€', name: 'Euro' }, empty: items.length === 0, checkout_charge_amount: total
  };
}
function lineJSON(item) {
  return { id: item.id, key: item.key, variant_id: item.variant_id, product_id: item.product_id, title: item.title,
    product_title: item.product_title, variant_title: item.variant_title, quantity: item.quantity, price: item.price,
    original_price: item.price, final_price: item.price, line_price: item.line_price, final_line_price: item.final_line_price,
    url: item.url, image: item.image ? item.image.src : null, handle: item.product.handle, sku: item.sku, vendor: 'HIDE',
    options_with_values: item.options_with_values, variant_options: item.variant.options, properties: {}, requires_shipping: true };
}
function cartJSON() {
  const c = cartDrop();
  return { token: 'preview', note: c.note, attributes: {}, item_count: c.item_count, total_price: c.total_price,
    original_total_price: c.total_price, items_subtotal_price: c.total_price, total_discount: 0, currency: 'EUR',
    requires_shipping: c.requires_shipping, items: c.items.map(lineJSON) };
}

/* ------------------------------------------------------------------ */
/* Globals                                                               */
/* ------------------------------------------------------------------ */
const settingsSchema = readJSON('config/settings_schema.json');
const settingsData = readJSON('config/settings_data.json');

function convertSetting(type, value) {
  if (type === 'checkbox') return !!value;
  if (value === undefined || value === null || value === '') {
    return ['text', 'textarea', 'richtext', 'inline_richtext', 'html', 'liquid'].includes(type) ? (value === '' ? '' : null) : null;
  }
  switch (type) {
    case 'link_list': return linklists[value] || null;
    case 'collection': return buildCollection(demo.collections.find((c) => c.handle === value), new URLSearchParams(), `/collections/${value}`);
    case 'collection_list': return value.map((h) => buildCollection(demo.collections.find((c) => c.handle === h), new URLSearchParams(), `/collections/${h}`)).filter(Boolean);
    case 'product': return productDrop(demo.byHandle[value]);
    case 'product_list': return value.map((h) => productDrop(demo.byHandle[h])).filter(Boolean);
    case 'page': return pageDrop(demo.pages[value]);
    case 'blog': return value === demo.blog.handle ? blogDrop() : null;
    case 'image_picker': case 'video': return null;
    case 'font_picker': return fontDrop(value);
    case 'url': return String(value).replace(/^shopify:\/\/(collections|products|pages|blogs)\//, '/$1/');
    default: return value;
  }
}
// A font picker value such as "helvetica_n4". Only system typefaces can be shown here: library typefaces are served by Shopify.
function fontDrop(handle) {
  const m = String(handle).match(/^(.*)_([ni])(\d)$/) || [null, String(handle), 'n', '4'];
  const families = { helvetica: ['Helvetica', 'Arial, sans-serif'], arial: ['Arial', 'sans-serif'], garamond: ['Garamond', 'Baskerville, Caslon, serif'],
    times_new_roman: ['"Times New Roman"', 'Times, serif'], mono: ['monospace', 'monospace'], sans_serif: ['sans-serif', 'sans-serif'], serif: ['serif', 'serif'] };
  const [family, fallback] = families[m[1]] || [`"${m[1].replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase())}"`, 'sans-serif'];
  return { family, fallback_families: fallback, weight: Number(m[3]) * 100, style: m[2] === 'i' ? 'italic' : 'normal', system: true, handle: String(handle) };
}
function resolveSettings(schemaSettings = [], values = {}) {
  const out = {};
  for (const s of schemaSettings) {
    if (!s.id) continue;
    out[s.id] = convertSetting(s.type, values[s.id] !== undefined ? values[s.id] : s.default);
  }
  return out;
}
function globalSettings() {
  const defs = settingsSchema.flatMap((g) => g.settings || []);
  let current = settingsData.current;
  if (typeof current === 'string') current = (settingsData.presets || {})[current] || {};
  const values = { ...current };
  return resolveSettings(defs, values);
}

const linklists = keyed(Object.entries(demo.menus).map(([handle, links]) => ({ handle, title: handle, links, levels: 2 })));

function pageDrop(p) {
  if (!p) return null;
  return { id: hash(p.handle), handle: p.handle, title: p.title, url: p.url, content: p.content, template_suffix: p.template_suffix,
    author: 'HIDE', published_at: '2026-11-01T10:00:00Z', metafields: metafields() };
}
function articleDrop(a) {
  if (!a) return null;
  return { id: hash(a.handle), handle: a.handle, title: a.title, url: a.url, author: a.author, published_at: a.published_at,
    created_at: a.published_at, image: imageDrop(a.image), excerpt: `<p>${a.excerpt_or_content}</p>`, excerpt_or_content: `<p>${a.excerpt_or_content}</p>`,
    content: a.content, tags: a.tags, comments: [], comments_count: 0, 'comments_enabled?': false, 'moderated?': false,
    user: { name: 'HIDE', first_name: 'HIDE', last_name: '' }, metafields: metafields(), template_suffix: null };
}
function blogDrop() {
  const articles = demo.blog.articles.map(articleDrop);
  return { id: hash('journal'), handle: demo.blog.handle, title: demo.blog.title, url: demo.blog.url, articles,
    articles_count: articles.length, all_tags: ['Philosophy'], tags: [], 'comments_enabled?': false, 'moderated?': false,
    next_article: null, previous_article: null, metafields: metafields(), template_suffix: null };
}

const POLICIES = process.env.HIDE_STORE === 'real' ? { 'privacy-policy': 'Privacy policy' } : {
  'refund-policy': 'Refund policy', 'shipping-policy': 'Shipping policy', 'privacy-policy': 'Privacy policy', 'terms-of-service': 'Terms of service'
};
const policyDrop = (handle) => POLICIES[handle] ? { handle, title: POLICIES[handle], url: `/policies/${handle}`,
  body: `<p>[${POLICIES[handle]} — written in Shopify admin under Settings › Policies. This text is a preview placeholder.]</p>` } : null;

function shopDrop(origin) {
  return {
    name: 'HIDE', description: 'HIDE — Built for the disciplined. Premium Jiu-Jitsu equipment.', url: origin, secure_url: origin,
    domain: 'localhost', permanent_domain: 'hide-preview.myshopify.com', email: 'client@example.com', phone: '',
    currency: 'EUR', money_format: MONEY_FORMAT, money_with_currency_format: '€{{amount}} EUR',
    enabled_payment_types: ['visa', 'master', 'american_express', 'apple_pay', 'google_pay', 'paypal', 'shopify_pay'],
    policies: Object.keys(POLICIES).map(policyDrop), refund_policy: policyDrop('refund-policy'), shipping_policy: policyDrop('shipping-policy'),
    privacy_policy: policyDrop('privacy-policy'), terms_of_service: policyDrop('terms-of-service'), subscription_policy: null,
    contact_information: null, legal_notice: null, terms_of_sale: null,
    brand: { logo: null, square_logo: null, short_description: '', slogan: 'Built for the disciplined', colors: {}, metafields: metafields() },
    customer_accounts_enabled: true, customer_accounts_optional: true, accepts_gift_cards: true,
    published_locales: langList(currentLang()),
    locale: currentLang(), types: ['Kimono', 'Bag', 'Belt'], vendors: ['HIDE'], products_count: demo.products.length,
    collections_count: demo.collections.length, metafields: metafields(), address: { city: '', country: '' },
    password_message: 'The first collection is on its way.', checkout: { guest_login: false }
  };
}

const COUNTRIES = [['FR', 'France', 'EUR', '€'], ['BE', 'Belgium', 'EUR', '€'], ['BR', 'Brazil', 'BRL', 'R$'],
  ['GB', 'United Kingdom', 'GBP', '£'], ['US', 'United States', 'USD', '$']].map(([iso, name, cur, sym]) => ({
  iso_code: iso, name, unit_system: 'metric', currency: { iso_code: cur, symbol: sym, name: cur }, available_languages: [], market: { handle: 'eu' }
}));
const langList = (cur) => [{ iso_code: 'fr', name: 'French', endonym_name: 'Français', primary: true, root_url: '/' },
  { iso_code: 'en', name: 'English', endonym_name: 'English', primary: false, root_url: '/' }].map((l) => ({ ...l, current: l.iso_code === cur }));
const LANGUAGES = langList('fr');

const ROUTES = {
  root_url: '/', account_url: '/account', account_login_url: '/account/login', account_logout_url: '/account/logout',
  account_register_url: '/account/register', account_addresses_url: '/account/addresses', account_recover_url: '/account/login#recover',
  collections_url: '/collections', all_products_collection_url: '/collections/all', search_url: '/search',
  predictive_search_url: '/search/suggest', cart_url: '/cart', cart_add_url: '/cart/add', cart_change_url: '/cart/change',
  cart_clear_url: '/cart/clear', cart_update_url: '/cart/update', product_recommendations_url: '/recommendations/products', storefront_login_url: '/password'
};

const DEMO_CUSTOMER = {
  id: 1, first_name: 'Demo', last_name: 'Client', name: 'Demo Client', email: 'client@example.com', phone: null,
  has_account: true, accepts_marketing: false, tags: [], orders: [], orders_count: 0, total_spent: 0,
  addresses: [], addresses_count: 0, default_address: null, metafields: metafields(),
  new_address: { id: null, first_name: '', last_name: '', company: '', address1: '', address2: '', city: '', country: '', province: '', zip: '', phone: '' }
};

/* ------------------------------------------------------------------ */
/* Liquid engine                                                         */
/* ------------------------------------------------------------------ */
const engine = new Liquid({
  root: [path.join(THEME, 'snippets')], partials: path.join(THEME, 'snippets'), extname: '.liquid',
  ownPropertyOnly: false, strictFilters: true, cache: true, dynamicPartials: true, relativeReference: false
});

function blockTag(name, render) {
  engine.registerTag(name, class extends Tag {
    constructor(token, remain, liquid, parser) {
      super(token, remain, liquid);
      this.args = token.args;
      this.templates = [];
      const p = parser || liquid.parser;
      const stream = p.parseStream(remain)
        .on(`tag:end${name}`, () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => { throw new Error(`tag ${token.getText()} not closed`); });
      stream.start();
    }
    * render(ctx, emitter) { yield* render.call(this, ctx, emitter); }
  });
}
function* evalExpr(liquid, expr, ctx) { return yield new Value(expr, liquid).value(ctx, false); }
function* renderInner(tag, ctx) {
  const html = yield tag.liquid.renderer.renderTemplates(tag.templates, ctx);
  return html;
}

blockTag('style', function* (ctx, emitter) {
  const css = yield* renderInner(this, ctx);
  emitter.write(`<style data-shopify>${css}</style>`);
});

const FORMS = {
  product: { action: '/cart/add', enctype: 'multipart/form-data' }, customer: { action: '/contact#contact_form' },
  contact: { action: '/contact#contact_form' }, localization: { action: '/localization' }, storefront_password: { action: '/password' },
  customer_login: { action: '/account/login' }, create_customer: { action: '/account' }, recover_customer_password: { action: '/account/recover' },
  customer_address: { action: '/account/addresses' }, activate_customer_password: { action: '/account/activate' },
  reset_customer_password: { action: '/account/reset' }, guest_login: { action: '/account/login' }, new_comment: { action: '/comments' },
  cart: { action: '/cart' }
};
blockTag('form', function* (ctx, emitter) {
  const parts = splitArgs(this.args);
  const type = yield* evalExpr(this.liquid, parts[0], ctx);
  const attrs = {}; let target = null;
  for (const part of parts.slice(1)) {
    const m = part.match(/^([\w-]+)\s*:\s*([\s\S]+)$/);
    if (m) attrs[m[1]] = yield* evalExpr(this.liquid, m[2], ctx);
    else target = yield* evalExpr(this.liquid, part, ctx);
  }
  const spec = FORMS[type];
  if (!spec) throw new Error(`Unknown form type '${type}'`);
  const env = ctx.getAll ? ctx.getAll() : {};
  const query = (ctx.globals && ctx.globals.__query) || new URLSearchParams();
  const posted = query.get(`${type === 'customer' ? 'customer' : type}_posted`) === 'true';
  const returnTo = attrs.return_to; delete attrs.return_to;
  const attrString = Object.entries(attrs).filter(([, v]) => v !== false && v != null)
    .map(([k, v]) => (v === true || v === k ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');
  let action = spec.action;
  if (type === 'customer_address' && target && target.id) action = `/account/addresses/${target.id}`;
  emitter.write(`<form method="post" action="${action}" accept-charset="UTF-8"${spec.enctype ? ` enctype="${spec.enctype}"` : ''}${attrString}>`);
  emitter.write(`<input type="hidden" name="form_type" value="${type}"><input type="hidden" name="utf8" value="✓">`);
  if (returnTo) emitter.write(`<input type="hidden" name="return_to" value="${esc(returnTo)}">`);
  if (type === 'product' && target) emitter.write('');
  const form = { id: attrs.id || null, errors: null, 'posted_successfully?': posted, email: '', body: '', name: '', phone: '',
    first_name: '', last_name: '', password_needed: true, author: '', address1: '', address2: '', city: '', company: '', country: '',
    province: '', zip: '', set_as_default_checkbox: '<input type="checkbox" id="address_default_address_new" name="address[default]" value="1">' };
  void env;
  ctx.push({ form: track(form, 'form') });
  const inner = yield* renderInner(this, ctx);
  ctx.pop();
  emitter.write(inner);
  emitter.write('</form>');
});

blockTag('paginate', function* (ctx, emitter) {
  const m = this.args.match(/^\s*([\s\S]+?)\s+by\s+([\w.]+)\s*$/);
  const items = yield* evalExpr(this.liquid, m[1], ctx);
  const size = Number(yield* evalExpr(this.liquid, m[2], ctx)) || 12;
  const count = items ? items.length : 0;
  const pages = Math.max(1, Math.ceil(count / size));
  ctx.push({ paginate: track({ current_page: 1, current_offset: 0, items: count, page_size: size, pages,
    parts: pages > 1 ? Array.from({ length: pages }, (_, i) => ({ title: i + 1, url: `?page=${i + 1}`, is_link: i !== 0 })) : [],
    previous: null, next: pages > 1 ? { title: 'Next', url: '?page=2', is_link: true } : null }, 'paginate') });
  emitter.write(yield* renderInner(this, ctx));
  ctx.pop();
});

engine.registerTag('layout', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.value = token.args.trim(); }
  * render(ctx) { if (ctx.globals) ctx.globals.__layout = this.value.replace(/['"]/g, ''); }
});

engine.registerTag('section', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.name = token.args.trim().replace(/^['"]|['"]$/g, ''); }
  * render(ctx, emitter) {
    const g = ctx.globals;
    const data = ((settingsData.current && typeof settingsData.current === 'object' ? settingsData.current.sections : null) || {})[this.name] || {};
    emitter.write(yield renderSection(this.name, this.name, data, g, {}));
  }
});

engine.registerTag('sections', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.name = token.args.trim().replace(/^['"]|['"]$/g, ''); }
  * render(ctx, emitter) {
    emitter.write(yield renderGroup(this.name, ctx.globals));
  }
});

/* ---------------- Filters ---------------- */
function translate(key, vars = {}) {
  const lookup = (lang) => String(key).split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), localeData(lang));
  const lang = currentLang();
  let value = lookup(lang);
  if (value === undefined && lang !== 'en') value = lookup('en');
  if (value && typeof value === 'object' && vars.count !== undefined) {
    const n = Number(vars.count);
    value = (n === 0 && value.zero !== undefined) ? value.zero : (n === 1 ? value.one : value.other);
  }
  if (typeof value !== 'string') { diag.translations.add(key); return `translation missing: ${lang}.${key}`; }
  return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
}

class ImageUrl extends Drop {
  constructor(url, image, width, height) { super(); this.url = url; this.image = image; this.width = width; this.height = height; }
  valueOf() { return this.url; }
  toString() { return this.url; }
}
const imageSource = (input) => {
  if (!input) return null;
  if (input instanceof ImageUrl) return input.image;
  if (typeof input === 'string') return { src: input.startsWith('/') || input.startsWith('http') ? input : `/assets/${input}`, width: 1200, height: 1500, alt: '' };
  if (input.preview_image) return input.preview_image;
  if (input.src) return input;
  return null;
};

const filters = {
  t(key, ...args) { return translate(key, kw(args).named); },
  asset_url: (name) => `/assets/${name}`,
  shopify_asset_url: (name) => `/assets/${name}`,
  asset_img_url: (name) => `/assets/${name}`,
  file_url: (name) => `/files/${name}`,
  money: (c) => `€${amount(c)}`,
  money_with_currency: (c) => `€${amount(c)} EUR`,
  money_without_currency: (c) => amount(c),
  money_without_trailing_zeros: (c) => `€${amount(c).replace(/\.00$/, '')}`,
  handle: handleize,
  handleize,
  json: (v) => JSON.stringify(v === undefined ? null : v),
  default_errors(errors) {
    if (!errors) return '';
    const list = Array.isArray(errors) ? errors : (errors.messages ? Object.values(errors.messages) : [String(errors)]);
    return `<div class="errors"><ul>${list.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
  },
  format_address(a) {
    if (!a) return '';
    return [a.name || [a.first_name, a.last_name].filter(Boolean).join(' '), a.company, a.address1, a.address2,
      [a.zip, a.city].filter(Boolean).join(' '), a.province, a.country].filter(Boolean).map(esc).join('<br>');
  },
  image_url(input, ...args) {
    const image = imageSource(input);
    if (!image) return '';
    const { named } = kw(args);
    const width = named.width ? Number(named.width) : null; const height = named.height ? Number(named.height) : null;
    const params = [width && `width=${width}`, height && `height=${height}`, named.crop && `crop=${named.crop}`].filter(Boolean).join('&');
    return new ImageUrl(`${image.src}${params ? `?${params}` : ''}`, image, width, height);
  },
  image_tag(input, ...args) {
    const image = imageSource(input);
    if (!image) return '';
    const { named } = kw(args);
    const baseSrc = String(image.src).split('?')[0];
    const maxW = (input instanceof ImageUrl && input.width) || image.width;
    const ratio = (input instanceof ImageUrl && input.width && input.height) ? input.height / input.width : image.height / image.width;
    const width = named.width !== undefined ? Number(named.width) : Math.min(maxW, image.width);
    const height = named.height !== undefined ? Number(named.height) : Math.round(width * ratio);
    const widths = (named.widths ? String(named.widths).split(',').map((w) => Number(w.trim())) : [352, 832, 1200, 1920])
      .filter((w) => w <= Math.max(maxW, 1));
    const attrs = { src: `${baseSrc}?width=${width}`, alt: named.alt !== undefined ? named.alt : (image.alt || '') };
    if (widths.length) attrs.srcset = widths.map((w) => `${baseSrc}?width=${w} ${w}w`).join(', ');
    attrs.width = width; attrs.height = height;
    for (const [k, v] of Object.entries(named)) {
      if (['widths', 'width', 'height', 'alt', 'preload'].includes(k) || v === null || v === false) continue;
      attrs[k] = v;
    }
    return `<img ${Object.entries(attrs).map(([k, v]) => (v === true ? k : `${k}="${esc(v)}"`)).join(' ')}>`;
  },
  preload_tag(url, ...args) {
    const { named } = kw(args);
    return `<link rel="preload" href="${esc(url)}"${Object.entries(named).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>`;
  },
  stylesheet_tag: (url) => `<link href="${esc(url)}" rel="stylesheet" type="text/css" media="all" />`,
  script_tag: (url) => `<script src="${esc(url)}" type="text/javascript"></script>`,
  time_tag(input, ...args) {
    const { positional, named } = kw(args);
    const d = new Date(input);
    if (Number.isNaN(d.getTime())) return '';
    const text = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    void positional; void named;
    return `<time datetime="${d.toISOString()}">${text}</time>`;
  },
  structured_data(obj) {
    if (!obj) return '{}';
    if (obj.variants) {
      return JSON.stringify({ '@context': 'http://schema.org/', '@type': 'Product', name: obj.title, url: obj.url, brand: { '@type': 'Brand', name: 'HIDE' },
        offers: obj.variants.map((v) => ({ '@type': 'Offer', price: (v.price / 100).toFixed(2), priceCurrency: 'EUR',
          availability: v.available ? 'http://schema.org/InStock' : 'http://schema.org/OutOfStock', url: v.url })) });
    }
    return JSON.stringify({ '@context': 'http://schema.org/', '@type': 'Article', headline: obj.title });
  },
  payment_type_svg_tag(type, ...args) {
    const { named } = kw(args);
    return `<svg class="${esc(named.class || '')}" viewBox="0 0 38 24" width="38" height="24" role="img" aria-labelledby="pi-${esc(type)}"><title id="pi-${esc(type)}">${esc(type)}</title><rect x=".5" y=".5" width="37" height="23" rx="3" fill="#fff" stroke="#ccc"/><text x="19" y="15" font-size="6" text-anchor="middle" fill="#292321">${esc(String(type).slice(0, 6).toUpperCase())}</text></svg>`;
  },
  payment_button: () => '<div data-shopify="payment-button" class="shopify-payment-button"><button type="button" class="shopify-payment-button__button shopify-payment-button__button--unbranded" disabled>Buy it now</button></div>',
  video_tag: () => '<video playsinline muted></video>',
  external_video_tag: () => '<iframe title="video" src="about:blank"></iframe>',
  model_viewer_tag: () => '<model-viewer></model-viewer>',
  placeholder_svg_tag: (name, cls) => `<svg class="${esc(cls || '')}" viewBox="0 0 100 100" aria-hidden="true"></svg>`,
  link_to: (text, url) => `<a href="${esc(url)}">${text}</a>`,
  within: (url) => url,
  highlight: (text, terms) => String(text).replace(new RegExp(`(${String(terms).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<strong class="highlight">$1</strong>'),
  pluralize: (n, one, many) => (Number(n) === 1 ? one : many),
  weight_with_unit: (g) => `${(Number(g || 0) / 1000).toFixed(1)} kg`,
  color_to_rgb: (c) => c,
  color_modify: (c) => c,
  color_extract: () => 0,
  url_for_type: (t) => `/collections/types?q=${encodeURIComponent(t)}`,
  url_for_vendor: (v) => `/collections/vendors?q=${encodeURIComponent(v)}`,
  font_face: () => '', font_url: () => '',
  font_modify(font, prop, value) {
    if (!font) return null;
    if (prop === 'weight') return { ...font, weight: value === 'bold' ? 700 : value === 'normal' ? 400 : Number(value) || font.weight };
    if (prop === 'style') return { ...font, style: value };
    return font;
  },
  inline_asset_content: (name) => { try { return read(`assets/${name}`); } catch { return ''; } },
  metafield_tag: (m) => (m == null ? '' : String(m)),
  metafield_text: (m) => (m == null ? '' : String(m))
};
for (const [name, fn] of Object.entries(filters)) engine.registerFilter(name, fn);

/* ------------------------------------------------------------------ */
/* Section rendering                                                     */
/* ------------------------------------------------------------------ */
async function renderSection(type, id, data, globals, extra = {}) {
  const { schema, tpl } = sectionFile(type);
  const settings = resolveSettings(schema.settings, data.settings || {});
  const order = data.block_order || Object.keys(data.blocks || {});
  const blocks = order.map((bid) => {
    const b = (data.blocks || {})[bid];
    if (!b || b.disabled) return null;
    const def = (schema.blocks || []).find((x) => x.type === b.type) || {};
    return { id: bid, type: b.type, settings: track(resolveSettings(def.settings, b.settings || {}), `block(${type}/${b.type}).settings`),
      shopify_attributes: `data-shopify-editor-block="${esc(JSON.stringify({ id: bid, type: b.type }))}"` };
  }).filter(Boolean);
  const section = { id, type, settings: track(settings, `section(${type}).settings`), blocks, index: extra.index || 1,
    index0: (extra.index || 1) - 1, location: extra.location || 'template', ...(extra.section || {}) };
  const html = await engine.render(tpl, { section, ...(extra.scope || {}) }, { globals });
  if (extra.bare) return html;
  const cls = ['shopify-section', extra.groupClass, schema.class].filter(Boolean).join(' ');
  return `<div id="shopify-section-${id}" class="${cls}">${html}</div>`;
}

function groupData(name) { return readJSON(`sections/${name}.json`); }
async function renderGroup(name, globals) {
  const group = groupData(name);
  const out = [];
  let i = 0;
  for (const key of group.order) {
    const s = group.sections[key];
    if (s.disabled) continue;
    i += 1;
    out.push(await renderSection(s.type, `sections--${hash(name)}__${key}`, s, globals, { groupClass: `shopify-section-group-${name}`, index: i, location: group.type }));
  }
  return out.join('\n');
}

function templateFile(name, suffix) {
  const base = `templates/${name}${suffix ? `.${suffix}` : ''}`;
  if (exists(`${base}.json`)) return { kind: 'json', rel: `${base}.json` };
  if (exists(`${base}.liquid`)) return { kind: 'liquid', rel: `${base}.liquid` };
  if (suffix) return templateFile(name, null);
  return null;
}

async function renderTemplateSections(tf, globals, onlyIds = null) {
  const tdata = readJSON(tf.rel);
  const tid = hash(tf.rel);
  const out = {};
  let i = 0;
  for (const key of tdata.order) {
    const s = tdata.sections[key];
    if (s.disabled) continue;
    i += 1;
    const id = `template--${tid}__${key}`;
    if (onlyIds && !onlyIds.includes(id)) continue;
    out[id] = await renderSection(s.type, id, s, globals, { index: i, location: 'template' });
  }
  return { html: Object.values(out), byId: out, layout: tdata.layout };
}

/* ------------------------------------------------------------------ */
/* Routing                                                               */
/* ------------------------------------------------------------------ */
function search(q, types = ['product', 'page', 'article']) {
  const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hit = (text) => terms.every((t) => text.toLowerCase().includes(t));
  const out = [];
  if (types.includes('product')) demo.products.forEach((p) => { if (hit(`${p.title} ${p.type} ${stripHtml(p.description)}`)) out.push({ ...productDrop(p), object_type: 'product' }); });
  if (types.includes('page')) Object.values(demo.pages).forEach((p) => { if (hit(`${p.title} ${stripHtml(p.content)}`)) out.push({ ...pageDrop(p), object_type: 'page' }); });
  if (types.includes('article')) demo.blog.articles.forEach((a) => { if (hit(`${a.title} ${stripHtml(a.content)}`)) out.push({ ...articleDrop(a), object_type: 'article' }); });
  return out;
}

function resolveRoute(url) {
  const p = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/';
  const q = url.searchParams;
  const seg = p.split('/').filter(Boolean);
  const notFound = { template: '404', page_type: '404', status: 404, title: '404 Not Found' };
  if (p === '/') return { template: 'index', page_type: 'index', title: 'HIDE' };
  if (seg[0] === 'collections' && seg.length === 1) return { template: 'list-collections', page_type: 'list-collections', title: 'Collections' };
  if (seg[0] === 'collections' && seg.length === 2) {
    const raw = demo.collections.find((c) => c.handle === seg[1]);
    if (!raw) return notFound;
    const collection = buildCollection(raw, q, p);
    // Shopify renders templates/collection.<view>.json when the address carries ?view=<view>.
    const view = q.get('view');
    const suffix = view && /^[a-z0-9-]+$/.test(view) && fs.existsSync(path.join(THEME, `templates/collection.${view}.json`)) ? view : null;
    return { template: 'collection', suffix, page_type: 'collection', title: collection.title, objects: { collection }, description: stripHtml(raw.description) };
  }
  if ((seg[0] === 'products' && seg.length === 2) || (seg[0] === 'collections' && seg[2] === 'products' && seg.length === 4)) {
    const raw = demo.byHandle[seg[seg.length - 1]];
    if (!raw) return notFound;
    const product = productDrop(raw, q.get('variant') ? Number(q.get('variant')) : null);
    return { template: 'product', page_type: 'product', title: product.title, objects: { product }, description: stripHtml(raw.description) };
  }
  if (seg[0] === 'pages' && seg.length === 2) {
    const page = pageDrop(demo.pages[seg[1]]);
    if (!page) return notFound;
    return { template: 'page', suffix: page.template_suffix, page_type: 'page', title: page.title, objects: { page } };
  }
  if (seg[0] === 'policies' && seg.length === 2) {
    const pol = policyDrop(seg[1]);
    if (!pol) return notFound;
    return { template: 'page', page_type: 'policy', title: pol.title, objects: { page: { ...pol, content: pol.body, metafields: metafields() } } };
  }
  if (seg[0] === 'blogs' && seg[1] === demo.blog.handle) {
    const blog = blogDrop();
    if (seg.length === 2) return { template: 'blog', page_type: 'blog', title: blog.title, objects: { blog } };
    const article = blog.articles.find((a) => a.handle === seg[2]);
    if (!article) return notFound;
    return { template: 'article', page_type: 'article', title: article.title, objects: { blog, article } };
  }
  if (p === '/cart') return { template: 'cart', page_type: 'cart', title: 'Your cart' };
  if (p === '/search') {
    const terms = q.get('q') || '';
    const results = search(terms, (q.get('type') || 'product,page,article').split(','));
    return { template: 'search', page_type: 'search', title: terms ? `Search: ${terms}` : 'Search',
      objects: { search: { performed: !!terms, terms, results, results_count: results.length, types: ['product', 'page', 'article'],
        filters: [], sort_options: [], sort_by: null, default_sort_by: 'relevance' } } };
  }
  if (p === '/password') return { template: 'password', page_type: 'password', title: 'Opening soon' };
  if (seg[0] === 'account') {
    const map = { login: 'login', register: 'register', addresses: 'addresses', activate: 'activate_account', reset: 'reset_password' };
    const name = seg.length === 1 ? 'account' : (seg[1] === 'orders' ? 'order' : map[seg[1]]);
    if (!name) return notFound;
    const signedIn = !['login', 'register', 'activate_account', 'reset_password'].includes(name);
    const objects = signedIn ? { customer: DEMO_CUSTOMER } : {};
    if (name === 'order') objects.order = demoOrder();
    return { template: `customers/${name}`, page_type: `customers/${name}`, title: 'Account', objects };
  }
  return notFound;
}

function demoOrder() {
  const p = demo.products[0]; const v = p.variants[2];
  const product = productDrop(p, v.id);
  const item = { title: `${p.title} - ${v.title}`, quantity: 1, price: v.price, original_price: v.price, final_price: v.price,
    line_price: v.price, final_line_price: v.price, original_line_price: v.price, sku: v.sku, product, variant: product.variants[2],
    url: product.url, image: product.featured_image, fulfillment: null, discount_allocations: [], line_level_discount_allocations: [],
    variant_title: v.title, product_id: p.id, variant_id: v.id, properties: {}, selling_plan_allocation: null, unit_price_measurement: null };
  const addr = { name: 'Demo Client', first_name: 'Demo', last_name: 'Client', address1: '1 Rue Exemple', city: 'Paris', zip: '75001', country: 'France', company: '', address2: '', province: '', phone: '' };
  return { id: 1001, name: '#1001', order_number: 1001, created_at: '2026-11-25T10:00:00Z', cancelled: false, cancelled_at: null, cancel_reason: null,
    cancel_reason_label: null, financial_status: 'paid', financial_status_label: 'Paid', fulfillment_status: 'unfulfilled', fulfillment_status_label: 'Unfulfilled',
    line_items: [item], subtotal_price: v.price, line_items_subtotal_price: v.price, total_price: v.price, shipping_price: 0, tax_price: 0,
    total_discounts: 0, total_net_amount: v.price, total_refunded_amount: 0, discount_applications: [], shipping_methods: [], tax_lines: [],
    transactions: [], shipping_address: addr, billing_address: addr, customer_url: '/account/orders/1001', email: 'client@example.com', note: '' };
}

function globalsFor(route, url, origin) {
  const objects = route.objects || {};
  const g = {
    settings: track(globalSettings(), 'settings'),
    shop: track(shopDrop(origin), 'shop'),
    routes: track({ ...ROUTES }, 'routes'),
    request: track({ locale: langList(currentLang()).find((l) => l.iso_code === currentLang()), page_type: route.page_type, path: url.pathname, host: url.host, origin, design_mode: false,
      visual_preview_mode: false }, 'request'),
    localization: track({ available_countries: COUNTRIES, country: COUNTRIES[0], available_languages: langList(currentLang()), language: langList(currentLang()).find((l) => l.iso_code === currentLang()), market: { handle: 'eu', id: 1 } }, 'localization'),
    cart: track(cartDrop(), 'cart'),
    customer: objects.customer ? track(objects.customer, 'customer') : null,
    linklists: linklists,
    collections: keyed(demo.collections.map((c) => buildCollection(c, new URLSearchParams(), `/collections/${c.handle}`))),
    all_products: keyed(demo.products.map((p) => productDrop(p))),
    pages: keyed(Object.values(demo.pages).map(pageDrop)),
    blogs: keyed([blogDrop()]),
    articles: keyed(demo.blog.articles.map(articleDrop)),
    template: track({ name: route.template.split('/').pop(), suffix: route.suffix || null, directory: route.template.includes('/') ? route.template.split('/')[0] : null }, 'template'),
    page_title: route.title === 'HIDE' ? 'HIDE' : route.title,
    page_description: route.description || 'HIDE — Built for the disciplined.',
    canonical_url: `${origin}${url.pathname}`,
    current_tags: null, current_page: Number(url.searchParams.get('page') || 1), handle: (objects.product || objects.collection || objects.page || {}).handle || '',
    content_for_header: '', powered_by_link: '<a href="https://www.shopify.com" target="_blank" rel="nofollow">Powered by Shopify</a>',
    scheme: null, images: {}, __query: url.searchParams
  };
  for (const [k, v] of Object.entries(objects)) if (k !== 'customer') g[k] = track(v, k);
  return g;
}

const RIBBON_HTML = '<div aria-hidden="true" style="position:fixed;left:12px;bottom:12px;z-index:2147483647;font:500 10px/1 Helvetica,Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;background:#211F20;color:#EAE3D8;padding:8px 10px;pointer-events:none;opacity:.88" data-preview-ribbon>Preview · demo data</div>';

async function renderPage(route, url, origin) {
  const globals = globalsFor(route, url, origin);
  const tf = templateFile(route.template, route.suffix);
  if (!tf) throw new Error(`No template for ${route.template}`);
  let content; let layout = 'theme';
  if (tf.kind === 'json') {
    const r = await renderTemplateSections(tf, globals);
    content = r.html.join('\n');
    if (r.layout === false) layout = null; else if (r.layout) layout = r.layout;
  } else {
    content = await engine.parseAndRender(read(tf.rel).replace(STRIP_RE, ''), {}, { globals });
    if (globals.__layout === 'none') layout = null; else if (globals.__layout) layout = globals.__layout;
  }
  if (route.template === 'password') layout = layout === 'theme' ? 'password' : layout;
  if (!layout) return content;
  globals.content_for_layout = content;
  let html = await engine.parseAndRender(read(`layout/${layout}.liquid`), {}, { globals });
  if (RIBBON) html = html.replace('</body>', `${RIBBON_HTML}</body>`);
  return html;
}

async function renderSectionsFor(pageUrl, ids, origin) {
  const url = new URL(pageUrl, origin);
  const route = resolveRoute(url);
  const globals = globalsFor(route, url, origin);
  const tf = templateFile(route.template, route.suffix);
  const out = {};
  const templateIds = ids.filter((id) => id.startsWith('template--'));
  const fromTemplate = tf && tf.kind === 'json' && templateIds.length ? (await renderTemplateSections(tf, globals, templateIds)).byId : {};
  for (const id of ids) {
    if (fromTemplate[id]) { out[id] = fromTemplate[id]; continue; }
    const g = id.match(/^sections--(\d+)__(.+)$/);
    if (g) {
      for (const name of ['header-group', 'footer-group']) {
        if (String(hash(name)) !== g[1]) continue;
        const s = groupData(name).sections[g[2]];
        if (s) out[id] = await renderSection(s.type, id, s, globals, { groupClass: `shopify-section-group-${name}` });
      }
      continue;
    }
    if (exists(`sections/${id}.liquid`)) out[id] = await renderSection(id, id, {}, globals);
    else out[id] = null;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* HTTP                                                                  */
/* ------------------------------------------------------------------ */
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.ico': 'image/x-icon', '.mp4': 'video/mp4' };

function body(req) {
  return new Promise((resolve) => {
    const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}
function parseBody(req, buf) {
  const type = req.headers['content-type'] || '';
  if (type.includes('application/json')) { try { return Object.entries(JSON.parse(buf.toString('utf8') || '{}')); } catch { return []; } }
  if (type.includes('multipart/form-data')) {
    const boundary = type.split('boundary=')[1];
    return buf.toString('latin1').split(`--${boundary}`).map((part) => {
      const m = part.match(/name="([^"]+)"[^\r\n]*\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*)\r\n$/);
      return m ? [m[1], Buffer.from(m[2], 'latin1').toString('utf8')] : null;
    }).filter(Boolean);
  }
  return [...new URLSearchParams(buf.toString('utf8')).entries()];
}
const getField = (entries, key) => { const e = entries.find(([k]) => k === key); return e ? e[1] : undefined; };

function send(res, status, type, payload, headers = {}) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers });
  res.end(payload);
}
const sendJSON = (res, status, obj) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(obj));
const redirect = (res, location) => { res.writeHead(302, { Location: location }); res.end(); };

function addToCart(id, quantity) {
  const found = findVariant(id);
  if (!found) return { error: { status: 404, message: 'Cart Error', description: 'Cannot find variant' } };
  if (!found.v.available) return { error: { status: 422, message: 'Cart Error', description: `${found.p.title} - ${found.v.title} is sold out.` } };
  const line = cartState.lines.find((l) => String(l.id) === String(id));
  const nextQty = (line ? line.quantity : 0) + quantity;
  if (nextQty > found.v.inventory_quantity) {
    return { error: { status: 422, message: 'Cart Error', description: `You can only add ${found.v.inventory_quantity} ${found.p.title} - ${found.v.title} to the cart.` } };
  }
  if (line) line.quantity = nextQty; else cartState.lines.push({ id: found.v.id, quantity });
  return { id: found.v.id };
}
function changeLine(line, quantity) {
  const idx = Number(line) - 1;
  if (!cartState.lines[idx]) return { status: 400, message: 'Cart Error', description: 'No line' };
  const { v } = findVariant(cartState.lines[idx].id);
  if (quantity > v.inventory_quantity) quantity = v.inventory_quantity;
  if (quantity <= 0) cartState.lines.splice(idx, 1); else cartState.lines[idx].quantity = quantity;
  return null;
}

async function withSections(payload, entries, origin) {
  const sections = getField(entries, 'sections');
  if (!sections) return payload;
  const ids = Array.isArray(sections) ? sections : String(sections).split(',').filter(Boolean);
  const url = getField(entries, 'sections_url') || '/';
  return { ...payload, sections: await renderSectionsFor(url, ids, origin) };
}

async function handle(req, res) {
  const origin = `http://${req.headers.host}`;
  const url = new URL(req.url, origin);
  const p = url.pathname;

  if (p.startsWith('/assets/')) {
    const file = path.join(THEME, 'assets', path.basename(p));
    if (!fs.existsSync(file)) return send(res, 404, 'text/plain', 'Not found');
    return send(res, 200, MIME[path.extname(file)] || 'application/octet-stream', fs.readFileSync(file), { 'Cache-Control': 'no-cache' });
  }
  if (p === '/favicon.ico') return send(res, 204, 'text/plain', '');
  if (p === '/__preview/diagnostics') {
    return sendJSON(res, 200, { missing: [...diag.missing].sort(), translations: [...diag.translations].sort(), errors: diag.errors });
  }
  if (p === '/__preview/reset') { cartState.lines = []; cartState.note = ''; diag.missing.clear(); diag.translations.clear(); diag.errors = []; return sendJSON(res, 200, { ok: true }); }

  if (req.method === 'POST') {
    const entries = parseBody(req, await body(req));
    if (p === '/cart/add.js' || p === '/cart/add') {
      const items = getField(entries, 'items');
      const list = Array.isArray(items) ? items : [{ id: getField(entries, 'id'), quantity: Number(getField(entries, 'quantity') || 1) }];
      let last = null;
      for (const it of list) {
        const r = addToCart(it.id, Number(it.quantity || 1));
        if (r.error) return p.endsWith('.js') ? sendJSON(res, r.error.status, r.error) : redirect(res, '/cart');
        last = r.id;
      }
      if (!p.endsWith('.js')) return redirect(res, '/cart');
      const item = cartJSON().items.find((it) => it.id === last);
      return sendJSON(res, 200, await withSections(Array.isArray(items) ? { items: [item] } : item, entries, origin));
    }
    if (p === '/cart/change.js' || p === '/cart/change') {
      let line = getField(entries, 'line');
      const id = getField(entries, 'id');
      if (!line && id) line = cartState.lines.findIndex((l) => String(l.id) === String(id).split(':')[0]) + 1;
      const err = changeLine(line, Number(getField(entries, 'quantity')));
      if (err) return sendJSON(res, 400, err);
      if (!p.endsWith('.js')) return redirect(res, '/cart');
      return sendJSON(res, 200, await withSections(cartJSON(), entries, origin));
    }
    if (p === '/cart/update.js' || p === '/cart/update' || p === '/cart') {
      const note = getField(entries, 'note');
      if (note !== undefined) cartState.note = note;
      entries.filter(([k]) => k.startsWith('updates[')).forEach(([k, v]) => {
        const key = k.slice(8, -1);
        const idx = /^\d+$/.test(key) && Number(key) < 1000 ? Number(key) : cartState.lines.findIndex((l) => String(l.id) === key.split(':')[0]) + 1;
        if (idx > 0) changeLine(idx, Number(v));
      });
      const updates = getField(entries, 'updates');
      if (Array.isArray(updates)) updates.forEach((q, i) => changeLine(i + 1, Number(q)));
      if (entries.some(([k]) => k === 'checkout')) return redirect(res, '/checkout');
      if (p.endsWith('.js')) return sendJSON(res, 200, await withSections(cartJSON(), entries, origin));
      return redirect(res, '/cart');
    }
    if (p === '/cart/clear.js') { cartState.lines = []; return sendJSON(res, 200, cartJSON()); }
    if (p === '/localization') {
      const code = getField(entries, 'locale_code') || getField(entries, 'language_code');
      const rt = getField(entries, 'return_to');
      let back = '/';
      if (rt && rt.startsWith('/') && !rt.startsWith('//')) back = rt;
      else if (req.headers.referer) { try { const r = new URL(req.headers.referer); back = r.pathname + r.search; } catch {} }
      const headers = { Location: back };
      if (code === 'fr' || code === 'en') headers['Set-Cookie'] = `hide_locale=${code}; Path=/; SameSite=Lax`;
      res.writeHead(303, headers); return res.end();
    }
    if (p === '/contact') {
      const type = getField(entries, 'form_type');
      const back = new URL(req.headers.referer || '/', origin);
      back.searchParams.set(type === 'customer' ? 'customer_posted' : 'contact_posted', 'true');
      return redirect(res, `${back.pathname}${back.search}#${type === 'customer' ? 'newsletter' : 'contact_form'}`);
    }
    return redirect(res, req.headers.referer || '/');
  }

  if (p === '/cart.js') return sendJSON(res, 200, cartJSON());
  if (p === '/cart/change') { changeLine(url.searchParams.get('line'), Number(url.searchParams.get('quantity'))); return redirect(res, '/cart'); }
  if (p === '/cart/clear') { cartState.lines = []; return redirect(res, '/cart'); }
  if (p === '/checkout') {
    return send(res, 200, 'text/html; charset=utf-8', '<!doctype html><meta name="viewport" content="width=device-width"><title>Checkout</title><body style="font-family:system-ui;padding:3rem;max-width:40rem;margin:auto;color:#292321;background:#F7F3EC"><h1 style="font-weight:400">Shopify Checkout</h1><p>In the live store, this is Shopify\'s own secure checkout. The theme does not replace it. <a href="/cart">Back to the cart</a></p>');
  }
  if (p === '/account/logout') return redirect(res, '/');

  if (p === '/search/suggest' || p === '/search/suggest.json') {
    const q = url.searchParams.get('q') || '';
    const results = search(q);
    const ps = { performed: !!q, terms: q, resources: {
      products: results.filter((r) => r.object_type === 'product'), pages: results.filter((r) => r.object_type === 'page'),
      articles: results.filter((r) => r.object_type === 'article'),
      collections: demo.collections.filter((c) => q && c.title.toLowerCase().includes(q.toLowerCase())).map((c) => buildCollection(c, new URLSearchParams(), `/collections/${c.handle}`)),
      queries: q ? [{ text: q, styled_text: `<mark>${esc(q)}</mark>`, url: `/search?q=${encodeURIComponent(q)}` }] : [] } };
    const route = { template: 'search', page_type: 'search', title: 'Search' };
    const globals = globalsFor(route, url, origin);
    globals.predictive_search = track(ps, 'predictive_search');
    const id = url.searchParams.get('section_id') || 'predictive-search';
    return send(res, 200, 'text/html; charset=utf-8', await renderSection(id, id, {}, globals));
  }

  if (p === '/recommendations/products') {
    const productId = Number(url.searchParams.get('product_id'));
    const intent = url.searchParams.get('intent') || 'related';
    const limit = Number(url.searchParams.get('limit') || 4);
    const current = demo.products.find((x) => x.id === productId);
    let list = demo.products.filter((x) => x.id !== productId);
    if (intent === 'complementary') list = current && current.type === 'Kimono' ? list.filter((x) => x.type !== 'Kimono') : [];
    const rec = { performed: true, intent, products: list.slice(0, limit).map((x) => productDrop(x)), products_count: Math.min(limit, list.length) };
    const sectionId = url.searchParams.get('section_id');
    const route = { template: 'product', page_type: 'product', title: '' };
    const globals = globalsFor(route, url, origin);
    globals.recommendations = track(rec, 'recommendations');
    const tf = templateFile('product');
    const tdata = readJSON(tf.rel);
    const key = (sectionId || '').split('__')[1];
    const s = tdata.sections[key];
    if (!s) return send(res, 404, 'text/plain', 'Unknown section');
    return send(res, 200, 'text/html; charset=utf-8', await renderSection(s.type, sectionId, s, globals));
  }

  const sectionsParam = url.searchParams.get('sections');
  if (sectionsParam) return sendJSON(res, 200, await renderSectionsFor(`${p}${url.search}`, sectionsParam.split(','), origin));

  const sectionId = url.searchParams.get('section_id');
  if (sectionId) {
    const out = await renderSectionsFor(`${p}${url.search}`, [sectionId], origin);
    return out[sectionId] ? send(res, 200, 'text/html; charset=utf-8', out[sectionId]) : send(res, 404, 'text/plain', 'Section not found');
  }

  const route = resolveRoute(url);
  const html = await renderPage(route, url, origin);
  return send(res, route.status || 200, 'text/html; charset=utf-8', html);
}

function pickLang(req, res) {
  const norm = (v) => (v === 'fr' || v === 'en' ? v : null);
  const q = norm(new URL(req.url, 'http://x').searchParams.get('locale'));
  if (q) { res.setHeader('Set-Cookie', `hide_locale=${q}; Path=/; SameSite=Lax`); return q; }
  const m = /(?:^|;\s*)hide_locale=(\w+)/.exec(req.headers.cookie || '');
  return norm(m && m[1]) || norm(process.env.HIDE_LOCALE) || 'fr';
}

const server = http.createServer((req, res) => {
  langStore.run({ lang: pickLang(req, res) }, () => handle(req, res)).catch((error) => {
    diag.errors.push({ url: req.url, message: error.message });
    console.error(`[preview] ${req.method} ${req.url}\n${error.stack}`);
    send(res, 500, 'text/html; charset=utf-8', `<pre style="white-space:pre-wrap;padding:2rem">${esc(error.stack)}</pre>`);
  });
});

if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => console.log(`HIDE theme preview on http://localhost:${PORT}`));
}
module.exports = { server };
