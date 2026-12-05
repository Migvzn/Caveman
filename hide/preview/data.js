// Demo data for the local preview of the HIDE theme.
// Prices, sizes and products here are DEMO VALUES for layout testing only:
// the real catalogue, prices and stock come from Shopify.
'use strict';

const img = (file, width, height, alt = '') => ({
  src: `/assets/${file}`, width, height, alt, aspect_ratio: width / height,
  presentation: { focal_point: null }
});

const IMAGES = {
  front: img('hide-gi-front.jpg', 1122, 1402, 'The Signature Gi, front view'),
  back: img('hide-gi-back.jpg', 1122, 1402, 'Back of the gi, emblem and wordmark embroidered under the collar'),
  shoulder: img('hide-gi-shoulder.jpg', 1122, 1402, 'Tone-on-tone embroidery on the shoulder'),
  lapel: img('hide-gi-lapel.jpg', 887, 887, 'Embroidered emblem on the lapel'),
  bag: img('hide-bag.jpg', 1122, 1402, 'The barrel bag, three-quarter view'),
  bagPlinth: img('hide-bag-plinth.jpg', 1122, 1402, 'The barrel bag on a travertine plinth')
};

let nextId = 9000;
const media = (image) => ({ id: nextId++, media_type: 'image', alt: image.alt, preview_image: image, ...image });

function product({ handle, title, type, price, created, options, images = [], description, tags = [] }) {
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
    id, handle, title, type, vendor: 'HIDE', price, price_min: price, price_max: price, price_varies: false,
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

const products = [
  product({
    handle: 'kimono-signature-noir', title: 'Kimono Signature', type: 'Kimono', price: 39000, created: 4,
    options: [{ name: 'Colour', values: ['Noir'] }, { name: 'Size', values: ['A0', 'A1', 'A2', 'A3', 'A4'] }],
    images: [IMAGES.front, IMAGES.shoulder, IMAGES.back, IMAGES.lapel],
    description: '<p>The Signature Gi in black. Tone-on-tone embroidery on the shoulder, the HIDE emblem on the lapel and under the collar. A gi conceived for the long road, from white belt to black.</p><p>[Product description to be completed with confirmed information.]</p>'
  }),
  product({
    handle: 'sac-baril', title: 'Le Sac Baril', type: 'Bag', price: 26000, created: 3,
    options: [{ name: 'Colour', values: ['Bordeaux'] }],
    images: [IMAGES.bag, IMAGES.bagPlinth],
    description: '<p>The barrel bag in bordeaux jacquard, with leather-look handles and a full-length zip. Made to carry the gi, the belt and the ritual.</p><p>[Materials and dimensions to be confirmed.]</p>'
  }),
  product({
    handle: 'kimono-signature-ivoire', title: 'Kimono Signature Ivoire', type: 'Kimono', price: 39000, created: 2,
    options: [{ name: 'Colour', values: ['Ivoire'] }, { name: 'Size', values: ['A0', 'A1', 'A2', 'A3', 'A4'] }],
    images: [],
    description: '<p>The Signature Gi in ivory. [Photographs and description to come.]</p>'
  }),
  product({
    handle: 'ceinture', title: 'La Ceinture', type: 'Belt', price: 9000, created: 1,
    options: [{ name: 'Colour', values: ['Noir'] }, { name: 'Size', values: ['A1', 'A2', 'A3', 'A4'] }],
    images: [],
    description: '<p>The belt. [Photographs and description to come.]</p>'
  })
];

const byHandle = Object.fromEntries(products.map((p) => [p.handle, p]));

const collections = [
  { handle: 'signature', title: 'The Signature Collection', description: '<p>Few pieces, considered at length. The first chapter of the maison.</p>', products: products.map((p) => p.handle) },
  { handle: 'kimonos', title: 'Kimonos', description: '<p>The gi, in its essential forms.</p>', products: ['kimono-signature-noir', 'kimono-signature-ivoire'] },
  { handle: 'accessories', title: 'Accessories', description: '<p>For the ritual around the mat.</p>', products: ['sac-baril', 'ceinture'] },
  { handle: 'all', title: 'All pieces', description: '', products: products.map((p) => p.handle) }
];

const link = (title, url, links = []) => ({ title, url, links, active: false, current: false, child_active: false });
const menus = {
  'hide-menu': [
    link('Collections', '/collections/all', [
      link('The Signature Collection', '/collections/signature'),
      link('Kimonos', '/collections/kimonos'),
      link('Accessories', '/collections/accessories')
    ]),
    link('The Philosophy', '/pages/philosophy'),
    link('Our Craft', '/pages/craft'),
    link('Journal', '/blogs/journal')
  ],
  'hide-collections': [link('The Signature Collection', '/collections/signature'), link('Kimonos', '/collections/kimonos'), link('Accessories', '/collections/accessories'), link('All pieces', '/collections/all')],
  'hide-maison': [link('The Philosophy', '/pages/philosophy'), link('Our Craft', '/pages/craft'), link('Journal', '/blogs/journal'), link('Contact', '/pages/contact')],
  'hide-service': [link('Contact', '/pages/contact'), link('Shipping and returns', '/policies/shipping-policy'), link('Questions', '/pages/faq'), link('Size guide', '/pages/size-guide')],
  'hide-legal': [link('Legal notice', '/pages/legal-notice'), link('Terms of sale', '/policies/terms-of-service'), link('Privacy policy', '/policies/privacy-policy')]
};

const sizeTable = `<p>Measurements below are placeholders. <em>[Size chart to be confirmed with the manufacturer.]</em></p>
<table><thead><tr><th>Size</th><th>Height</th><th>Weight</th><th>Jacket length</th><th>Sleeve</th></tr></thead><tbody>
<tr><td>A0</td><td>—</td><td>—</td><td>—</td><td>—</td></tr><tr><td>A1</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>A2</td><td>—</td><td>—</td><td>—</td><td>—</td></tr><tr><td>A3</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
<tr><td>A4</td><td>—</td><td>—</td><td>—</td><td>—</td></tr></tbody></table>
<p>Between two sizes? Write to client service with your height and weight.</p>`;

const pages = {
  philosophy: { handle: 'philosophy', title: 'The Philosophy', template_suffix: 'philosophy', content: '' },
  craft: { handle: 'craft', title: 'Our Craft', template_suffix: 'craft', content: '' },
  contact: { handle: 'contact', title: 'Contact', template_suffix: 'contact', content: '' },
  faq: { handle: 'faq', title: 'Questions', template_suffix: 'faq', content: '' },
  'size-guide': { handle: 'size-guide', title: 'Size guide', template_suffix: 'size-guide', content: sizeTable },
  'legal-notice': { handle: 'legal-notice', title: 'Legal notice', template_suffix: null, content: '<p>[Legal notice to be completed: company name, registration, address, publisher, host.]</p>' }
};
Object.values(pages).forEach((p) => { p.url = `/pages/${p.handle}`; });

const blog = {
  handle: 'journal', title: 'Journal', url: '/blogs/journal',
  articles: [{
    handle: 'the-art-of-restraint', title: 'The art of restraint', url: '/blogs/journal/the-art-of-restraint',
    author: 'HIDE', published_at: '2026-11-20T10:00:00Z', tags: ['Philosophy'],
    image: IMAGES.back,
    excerpt_or_content: 'Restraint is not absence. It is choosing what to leave out.',
    content: '<p>Restraint is not absence. It is choosing what to leave out: an embroidery tone on tone rather than a logo across the back, one colour rather than five, and the confidence to let the cut and the cloth speak.</p><p>[Provisional article, to be replaced by the first chapter of the HIDE Journal.]</p>'
  }]
};

module.exports = { IMAGES, products, byHandle, collections, menus, pages, blog };
