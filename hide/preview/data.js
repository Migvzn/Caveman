// Demo data for the local preview of the HIDE theme.
// Prices, sizes and products here are DEMO VALUES for layout testing only:
// the real catalogue, prices and stock come from Shopify.
'use strict';

const img = (file, width, height, alt = '') => ({
  src: `/assets/${file}`, width, height, alt, aspect_ratio: width / height,
  presentation: { focal_point: null }
});

const IMAGES = {
  kimonoFlat: img('hide-kimono-flat.jpg', 1254, 1254, 'The Signature kimono in black, laid flat'),
  front: img('hide-gi-front.jpg', 1122, 1402, 'The Signature kimono, front view'),
  back: img('hide-gi-back.jpg', 1122, 1402, 'Back of the kimono, emblem and wordmark under the collar'),
  shoulder: img('hide-gi-shoulder.jpg', 1122, 1402, 'Tone-on-tone motif on the shoulder'),
  lapel: img('hide-gi-lapel.jpg', 887, 887, 'The HIDE emblem on the lapel'),
  sacFlat: img('hide-sac-flat.jpg', 1254, 1254, 'The barrel bag in burgundy, seen from the front'),
  bag: img('hide-bag.jpg', 1122, 1402, 'The barrel bag, three-quarter view'),
  bagPlinth: img('hide-bag-plinth.jpg', 1122, 1402, 'The barrel bag on a travertine plinth')
};

let nextId = 9000;
const media = (image) => ({ id: nextId++, media_type: 'image', alt: image.alt, preview_image: image, ...image });

function product({ handle, title, type, price, created, options, images = [], description, tags = [], vendor = 'HIDE' }) {
  const id = nextId++;
  const mediaList = images.map(media);
  const combos = options.reduce((acc, opt) => acc.flatMap((c) => opt.values.map((v) => [...c, v])), [[]]);
  const variants = combos.map((combo) => ({
    id: nextId++,
    title: combo.join(' / '),
    options: combo,
    option1: combo[0] || null, option2: combo[1] || null, option3: combo[2] || null,
    price, compare_at_price: null, available: true,
    featured_media: mediaList[0] ? { id: mediaList[0].id } : null,
    inventory_management: 'shopify', inventory_quantity: 10, sku: `${handle}-${combo.join('-')}`.toUpperCase(),
    unit_price_measurement: null
  }));
  return {
    id, handle, title, type, vendor, price, price_min: price, price_max: price, price_varies: false,
    compare_at_price: null, available: true, created, tags,
    url: `/products/${handle}`,
    description,
    media: mediaList, images, featured_media: mediaList[0] || null, featured_image: images[0] || null,
    options: options.map((o) => o.name),
    _options: options,
    variants,
    has_only_default_variant: false
  };
}

// The house sells two pieces. Prices are placeholders chosen for the demo.
const products = [
  product({
    handle: 'kimono-signature', title: 'Kimono Signature', type: 'Kimono', price: 39000, created: 2,
    options: [{ name: 'Colour', values: ['Noir'] }, { name: 'Size', values: ['A0', 'A1', 'A2', 'A3', 'A4'] }],
    images: [IMAGES.kimonoFlat, IMAGES.front, IMAGES.shoulder, IMAGES.back, IMAGES.lapel],
    description: '<p>The Signature kimono, in black. The HIDE emblem on the chest, a tone-on-tone motif across the shoulder, and nothing more. Made for the long road, from white belt to black.</p>'
  }),
  product({
    handle: 'sac-baril', title: 'Le Sac Baril', type: 'Bag', price: 26000, created: 1,
    options: [{ name: 'Colour', values: ['Burgundy'] }],
    images: [IMAGES.sacFlat, IMAGES.bag, IMAGES.bagPlinth],
    description: '<p>The barrel bag, in burgundy. The HIDE motif tone on tone, two handles, a zip along the top. A companion for the road to the mat.</p>'
  })
];

const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));

const collections = [
  { handle: 'signature', title: 'The Signature Collection', description: '<p>One kimono. One bag.</p>', products: products.map((p) => p.handle) },
  { handle: 'all', title: 'All products', description: '', products: products.map((p) => p.handle) }
];

const link = (title, url, links = []) => ({ title, url, links, active: false, current: false, child_active: false });
const menus = {
  'hide-menu': [
    link('The Kimono', '/products/kimono-signature'),
    link('The Bag', '/products/sac-baril'),
    link('Lookbook', '/pages/lookbook'),
    link('Philosophy', '/pages/philosophy'),
    link('The founder', '/pages/founder'),
    link('Craftsmanship', '/pages/craft'),
    link('Size guide', '/pages/size-guide'),
    link('Contact', '/pages/contact')
  ],
  'hide-collections': [link('The Kimono', '/products/kimono-signature'), link('The Bag', '/products/sac-baril'), link('The Signature Collection', '/collections/signature'), link('Lookbook', '/pages/lookbook')],
  'hide-maison': [link('Philosophy', '/pages/philosophy'), link('The founder', '/pages/founder'), link('Craftsmanship', '/pages/craft'), link('Journal', '/blogs/journal'), link('Contact', '/pages/contact')],
  'hide-service': [link('Contact', '/pages/contact'), link('Shipping and returns', '/policies/shipping-policy'), link('Questions', '/pages/faq'), link('Size guide', '/pages/size-guide')],
  'hide-legal': [link('Legal notice', '/pages/legal-notice'), link('Terms of sale', '/policies/terms-of-service'), link('Privacy policy', '/policies/privacy-policy')]
};

const sizeTable = `<p>Measurements below are placeholders. <em>[Size chart to be confirmed with the manufacturer.]</em></p>
<table><thead><tr><th>Size</th><th>Height</th><th>Weight</th><th>Jacket length</th><th>Sleeve</th></tr></thead><tbody>
<tr><td>A0</td><td>—</td><td>—</td><td>—</td><td>—</td></tr><tr><td>A1</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>A2</td><td>—</td><td>—</td><td>—</td><td>—</td></tr><tr><td>A3</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>A4</td><td>—</td><td>—</td><td>—</td><td>—</td></tr></tbody></table>
<p>Between two sizes? Write to us with your height and weight.</p>`;

const pages = {
  philosophy: { handle: 'philosophy', title: 'Philosophy', template_suffix: 'philosophy', content: '' },
  craft: { handle: 'craft', title: 'Craftsmanship', template_suffix: 'craft', content: '' },
  founder: { handle: 'founder', title: 'The founder', template_suffix: 'founder', content: '' },
  lookbook: { handle: 'lookbook', title: 'Lookbook', template_suffix: 'lookbook', content: '' },
  contact: { handle: 'contact', title: 'Contact', template_suffix: 'contact', content: '' },
  faq: { handle: 'faq', title: 'Questions', template_suffix: 'faq', content: '' },
  'size-guide': { handle: 'size-guide', title: 'Size guide', template_suffix: 'size-guide', content: '<p>Our kimonos follow the adult sizes of the discipline, from A0 to A4. Find yours with your height and weight.</p>' },
  'legal-notice': { handle: 'legal-notice', title: 'Legal notice', template_suffix: null, content: '<p>[Legal notice to be completed: company name, registration, address, publisher, host.]</p>' }
};
Object.values(pages).forEach((p) => { p.url = `/pages/${p.handle}`; });

const blog = {
  handle: 'journal', title: 'Journal', url: '/blogs/journal',
  articles: [{
    handle: 'the-art-of-restraint', title: 'What to leave out', url: '/blogs/journal/the-art-of-restraint',
    author: 'HIDE', published_at: '2026-11-20T10:00:00Z', tags: ['Philosophy'],
    image: IMAGES.back,
    excerpt_or_content: 'Design is choosing what to leave out.',
    content: '<p>Design is choosing what to leave out: an embroidery tone on tone rather than a logo across the back, one colour rather than five, and the confidence to let the cut and the cloth do the work.</p><p>[Provisional article, to be replaced by the first chapter of the HIDE Journal.]</p>'
  }]
};

// HIDE_STORE=legacy imitates a store on the day the theme is installed: products and collections left over from an
// earlier shop, no page and no menu created yet. It is how the catalogue filter and the built-in navigation are tested.
if (process.env.HIDE_STORE === 'legacy') {
  const one = [{ name: 'Title', values: ['Default'] }];
  const old = [
    product({ handle: 'seiko-mod-diver', title: 'Seiko Mod Diver', type: 'Montre', price: 24900, created: 5, options: one, description: '<p>Old shop.</p>', vendor: 'Migmods' }),
    product({ handle: 'montre-automatique-noire', title: 'Montre automatique noire', type: 'Montre', price: 19900, created: 4, options: one, description: '<p>Old shop.</p>', vendor: 'Migmods' }),
    product({ handle: 'bracelet-acier', title: 'Bracelet acier', type: 'Accessoire', price: 3900, created: 3, options: one, description: '<p>Old shop.</p>', vendor: 'Migmods' }),
    product({ handle: 'coffret-watch-tools', title: 'Coffret Watch Tools', type: 'Outils', price: 2900, created: 6, options: one, description: '<p>Old shop.</p>', vendor: 'HIDE' })
  ];
  old.forEach((p) => { products.push(p); byHandle[p.handle] = p; });
  collections.length = 0;
  collections.push(
    { handle: 'frontpage', title: 'Home page', description: '', products: products.map((p) => p.handle) },
    { handle: 'montres', title: 'Montres', description: '', products: ['seiko-mod-diver', 'montre-automatique-noire'] },
    { handle: 'accessoires', title: 'Accessoires', description: '', products: ['bracelet-acier'] },
    { handle: 'nouveautes', title: 'Nouveautés', description: '', products: products.map((p) => p.handle) },
    { handle: 'all', title: 'Products', description: '', products: products.map((p) => p.handle) }
  );
  Object.keys(menus).forEach((key) => { delete menus[key]; });
  Object.keys(pages).forEach((key) => { delete pages[key]; });
}

// HIDE_STORE=real imitates the client's store as it stood on 2026-12-07, when the theme was first imported there:
// two products created by hand under short handles (kimono, sac), no price and no stock yet, collections left over
// from an earlier shop, only the FAQ and contact pages, no menu, and only the privacy policy written (see server.js).
// It is how the links of the theme are tested against a store that holds none of the content the theme was written for.
if (process.env.HIDE_STORE === 'real') {
  const one = [{ name: 'Title', values: ['Default Title'] }];
  const bare = (handle, title, image, created) => {
    const p = product({ handle, title, type: '', price: 0, created, options: one, images: [image], description: '' });
    p.available = false;
    p.variants.forEach((v) => { v.available = false; v.inventory_quantity = 0; });
    p.has_only_default_variant = true;
    return p;
  };
  products.length = 0;
  Object.keys(byHandle).forEach((key) => { delete byHandle[key]; });
  [bare('kimono', 'Kimono', IMAGES.kimonoFlat, 2), bare('sac', 'Sac', IMAGES.sacFlat, 1)].forEach((p) => { products.push(p); byHandle[p.handle] = p; });
  collections.length = 0;
  collections.push(
    { handle: 'frontpage', title: 'Home page', description: '', products: [] },
    { handle: 'accessoires', title: 'Accessoires', description: '', products: [] },
    { handle: 'montres-pretes', title: 'Montres prêtes', description: '', products: [] },
    { handle: 'all', title: 'Produits', description: '', products: products.map((p) => p.handle) }
  );
  Object.keys(menus).forEach((key) => { delete menus[key]; });
  Object.keys(pages).forEach((key) => { if (key !== 'faq' && key !== 'contact') delete pages[key]; });
}

module.exports = { IMAGES, products, byHandle, collections, menus, pages, blog };
