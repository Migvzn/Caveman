import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
T = '/home/user/Caveman/hide/theme/'
S = T + 'sections/'

# The shop home: a hero in three panels, a row of tabs, a product grid, a rail of photographs,
# a size picker, photographs in columns, reviews and buy cards. Every section takes the same heading:
# a small line, a heading whose second line is muted, a text.

SOFT = [SCHEMES[0], {"value": "soft", "label": "Ivory, a shade deeper"}] + SCHEMES[1:]


def scheme2(default="ivory"):
    return {"type": "select", "id": "color_scheme", "label": "Colour scheme", "options": SOFT, "default": default}


def txt(id, label, default="", info="", type="text"):
    s = {"type": type, "id": id, "label": label}
    if default:
        s["default"] = default
    if info:
        s["info"] = info
    return s


def head(kicker="", heading="", muted="", text="", align="center", anchor=True):
    out = [
        {"type": "header", "content": "Heading"},
        txt("kicker", "Small line above", kicker),
        txt("heading", "Heading", heading),
        txt("heading_muted", "Second line, muted", muted),
        txt("text", "Text", text, type="richtext"),
        {"type": "select", "id": "align", "label": "Alignment", "default": align,
         "options": [{"value": "center", "label": "Centred"}, {"value": "left", "label": "Left"}]},
    ]
    if anchor:
        out.append(txt("anchor", "Anchor name", info="Lets a link jump to this section. With the name kimono, the link is #kimono."))
    return out


HEAD = "{% render 'sec-head', kicker: s.kicker, heading: s.heading, muted: s.heading_muted, text: s.text, align: s.align %}"
ANCHOR = "{% if s.anchor != blank %} id=\"{{ s.anchor | handleize }}\"{% endif %}"

with open(T + 'snippets/sec-head.liquid', 'w') as f:
    f.write(r'''{%- comment -%}
  The heading of a section: a small line, a heading whose second line is muted, a text and a note.
  Usage: render 'sec-head', kicker: s.kicker, heading: s.heading, muted: s.heading_muted, text: s.text, align: s.align
{%- endcomment -%}
{%- if kicker != blank or heading != blank or muted != blank or text != blank -%}
  <div class="sec-head{% if align == 'left' %} sec-head--left{% endif %}" data-reveal>
    {%- if kicker != blank -%}<p class="sec-head__kicker">{{ kicker | escape }}</p>{%- endif -%}
    {%- if heading != blank or muted != blank -%}
      <h2 class="sec-head__title">
        {{- heading | escape -}}
        {%- if muted != blank %} <span class="sec-head__muted">{{ muted | escape }}</span>{% endif -%}
      </h2>
    {%- endif -%}
    {%- if text != blank -%}<div class="sec-head__text">{{ text }}</div>{%- endif -%}
    {%- if note != blank -%}<p class="sec-head__note">{{ note | escape }}</p>{%- endif -%}
  </div>
{%- endif -%}
''')

with open(T + 'snippets/shop-card.liquid', 'w') as f:
    f.write(r'''{%- comment -%}
  A product as a plain tile: photograph, name, type, price. The second photograph shows on hover.
  Usage: render 'shop-card', product: product, sizes: '50vw', delay: 80
{%- endcomment -%}
{%- liquid
  assign first = product.featured_media.preview_image
  assign second = product.media[1].preview_image
-%}
<a class="scard__link" href="{{ product.url }}">
  <div class="scard__media">
    {%- if first != blank -%}
      {{ first | image_url: width: 1600 | image_tag: widths: '360, 540, 720, 960, 1200, 1600', sizes: sizes, loading: 'lazy', alt: first.alt }}
      {%- if second != blank and settings.card_hover_image -%}
        {{ second | image_url: width: 1600 | image_tag: widths: '360, 540, 720, 960, 1200, 1600', sizes: sizes, loading: 'lazy', alt: '' }}
      {%- endif -%}
    {%- endif -%}
    {%- unless product.available -%}<span class="scard__badge">{{ 'products.product.sold_out' | t }}</span>{%- endunless -%}
  </div>
  <p class="scard__title">{{ product.title | escape }}</p>
  {%- if product.type != blank -%}<p class="scard__meta">{{ product.type | escape }}</p>{%- endif -%}
  <p class="scard__price">{% render 'price', product: product %}</p>
</a>
''')

# ------------------------------------------------------------------ hero in three panels
write(S + 'hero-panels.liquid', r'''
{%- comment -%}
  The top of the shop: three panels side by side on a computer, swiped one at a time on a phone.
  Two photographs with a few words over them, then a grid of small photographs taken from the products.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign p1_link = s.p1_link | default: routes.all_products_collection_url
  assign p2_link = s.p2_link | default: routes.all_products_collection_url
  assign shown = 0
-%}
<section class="hpan" data-panels>
  <div class="hpan__track" data-panels-track>
    <a class="hpan__panel hpan__panel--{{ s.p1_position }} scheme-{{ s.p1_scheme }}" href="{{ p1_link }}" data-reveal="fade">
      {% render 'media', image: s.p1_image, starter: s.p1_starter, caption: s.p1_caption, alt: '', class: 'media--fill', sizes: '(min-width: 990px) 34vw, 100vw', loading: 'eager', priority: true %}
      <div class="hpan__words">
        {%- if s.p1_heading != blank -%}<h1 class="hpan__title">{{ s.p1_heading | escape | newline_to_br }}</h1>{%- endif -%}
        {%- if s.p1_sub != blank -%}<p class="hpan__sub">{{ s.p1_sub | escape }}</p>{%- endif -%}
      </div>
    </a>
    <a class="hpan__panel hpan__panel--{{ s.p2_position }} scheme-{{ s.p2_scheme }}" href="{{ p2_link }}" data-reveal="fade" style="--reveal-delay: 120ms">
      {% render 'media', image: s.p2_image, starter: s.p2_starter, caption: s.p2_caption, alt: '', class: 'media--fill', sizes: '(min-width: 990px) 34vw, 100vw', loading: 'eager' %}
      <div class="hpan__words">
        {%- if s.p2_heading != blank -%}<p class="hpan__title">{{ s.p2_heading | escape | newline_to_br }}</p>{%- endif -%}
        {%- if s.p2_sub != blank -%}<p class="hpan__sub">{{ s.p2_sub | escape }}</p>{%- endif -%}
      </div>
    </a>
    <div class="hpan__panel hpan__panel--grid scheme-{{ s.p3_scheme }}" data-reveal="fade" style="--reveal-delay: 240ms">
      <div class="hpan__words">
        {%- if s.p3_heading != blank -%}<p class="hpan__title">{{ s.p3_heading | escape | newline_to_br }}</p>{%- endif -%}
        {%- if s.p3_sub != blank -%}<p class="hpan__sub">{{ s.p3_sub | escape }}</p>{%- endif -%}
      </div>
      <ul class="hpan__thumbs" role="list">
        {%- for item in s.p3_products -%}
          {%- for media in item.media limit: s.p3_per_product -%}
            {%- if shown >= 12 -%}{%- break -%}{%- endif -%}
            {%- assign shown = shown | plus: 1 -%}
            <li style="--i: {{ shown }}">
              <a href="{{ item.url }}">
                <span class="hpan__thumb">{{ media.preview_image | image_url: width: 480 | image_tag: widths: '160, 240, 320, 480', sizes: '(min-width: 990px) 8vw, 22vw', loading: 'lazy', alt: '' }}</span>
                <span class="hpan__thumb-label">{{ item.title | escape }}</span>
              </a>
            </li>
          {%- endfor -%}
        {%- endfor -%}
        {%- if shown == 0 -%}
          {%- assign starters = 'hide-kimono-flat.jpg|Kimono,hide-gi-front.jpg|Front,hide-gi-shoulder.jpg|Shoulder,hide-gi-back.jpg|Back,hide-gi-lapel.jpg|Lapel,hide-sac-flat.jpg|Bag,hide-bag.jpg|Side,hide-bag-plinth.jpg|Profile' | split: ',' -%}
          {%- for starter in starters -%}
            {%- assign pair = starter | split: '|' -%}
            <li style="--i: {{ forloop.index }}">
              <a href="{{ routes.all_products_collection_url }}">
                <span class="hpan__thumb"><img src="{{ pair.first | asset_url }}" alt="" width="480" height="480" loading="lazy" decoding="async"></span>
                <span class="hpan__thumb-label">{{ pair.last }}</span>
              </a>
            </li>
          {%- endfor -%}
        {%- endif -%}
      </ul>
    </div>
  </div>
  <div class="hpan__dots" data-panels-dots aria-hidden="true"><span class="is-on"></span><span></span><span></span></div>
</section>
''', {
    "name": "Hero, three panels",
    "tag": "div",
    "class": "section-hero-panels",
    "settings": [
        {"type": "paragraph", "content": "Three panels side by side on a computer. On a phone they are swiped one at a time. A panel is a link."},
        {"type": "header", "content": "First panel"},
        {"type": "image_picker", "id": "p1_image", "label": "Photograph"},
        starter("hide-gi-back.jpg", "p1_starter"),
        caption("p1_caption"),
        txt("p1_heading", "Words", "Built for\nthe disciplined", type="textarea"),
        txt("p1_sub", "Small line", "The Signature Collection"),
        {"type": "select", "id": "p1_position", "label": "Words placed", "default": "top",
         "options": [{"value": "top", "label": "At the top"}, {"value": "center", "label": "In the middle"}, {"value": "bottom", "label": "At the bottom"}]},
        scheme("burgundy", "p1_scheme", "Colours"),
        {"type": "url", "id": "p1_link", "label": "Link"},
        {"type": "header", "content": "Second panel"},
        {"type": "image_picker", "id": "p2_image", "label": "Photograph"},
        starter("hide-gi-front.jpg", "p2_starter"),
        caption("p2_caption"),
        txt("p2_heading", "Words", "One kimono.\nOne bag.", type="textarea"),
        txt("p2_sub", "Small line", "Black, tone on tone"),
        {"type": "select", "id": "p2_position", "label": "Words placed", "default": "center",
         "options": [{"value": "top", "label": "At the top"}, {"value": "center", "label": "In the middle"}, {"value": "bottom", "label": "At the bottom"}]},
        scheme("burgundy", "p2_scheme", "Colours"),
        {"type": "url", "id": "p2_link", "label": "Link"},
        {"type": "header", "content": "Third panel: small photographs"},
        txt("p3_heading", "Words", "Every angle", type="textarea"),
        txt("p3_sub", "Small line", "Kimono · Barrel bag"),
        {"type": "product_list", "id": "p3_products", "label": "Products", "limit": 4,
         "info": "Their photographs fill the grid, twelve at most, each under the product name. Until products are chosen, the photographs bundled with the theme are shown."},
        {"type": "range", "id": "p3_per_product", "label": "Photographs per product", "min": 1, "max": 12, "step": 1, "default": 6},
        scheme2("soft") | {"id": "p3_scheme", "label": "Colours"},
    ],
    "presets": [{"name": "Hero, three panels"}]
})

# ------------------------------------------------------------------ tabs
write(S + 'tabs-bar.liquid', r'''
{%- comment -%}
  A row of links under the hero: the parts of the page, or collections. On a phone the row scrolls sideways.
  A link that starts with # jumps to the section of that anchor name, and is underlined while that section is on screen.
{%- endcomment -%}
{%- if section.blocks.size > 0 -%}
  <nav class="tabs scheme-{{ section.settings.color_scheme }}" aria-label="{{ section.settings.label | default: 'Sections' | escape }}" data-tabs>
    <div class="tabs__track">
      {%- for block in section.blocks -%}
        {%- if block.settings.label != blank -%}
          <a class="tabs__link{% if forloop.first %} is-active{% endif %}" href="{{ block.settings.link | default: '#' | escape }}" {{ block.shopify_attributes }}>
            {{- block.settings.label | escape -}}
            {%- if block.settings.badge != blank -%}<sup class="tabs__badge">{{ block.settings.badge | escape }}</sup>{%- endif -%}
          </a>
        {%- endif -%}
      {%- endfor -%}
    </div>
  </nav>
{%- endif -%}
''', {
    "name": "Tabs",
    "tag": "div",
    "class": "section-tabs",
    "max_blocks": 8,
    "settings": [
        txt("label", "Name for screen readers", "Sections"),
        scheme("ivory"),
    ],
    "blocks": [{
        "type": "tab", "name": "Tab",
        "settings": [
            txt("label", "Label", "Tab"),
            txt("link", "Link", info="An address such as /collections/all, or an anchor such as #kimono."),
            txt("badge", "Small badge", info="A short word set above the label, such as New."),
        ]
    }],
    "presets": [{"name": "Tabs", "blocks": [{"type": "tab"}, {"type": "tab"}, {"type": "tab"}]}]
})

# ------------------------------------------------------------------ product grid
write(S + 'shop-grid.liquid', r'''
{%- comment -%}
  The products as plain tiles under a centred heading. Chosen products, or else the products of the brand
  (the Catalogue settings of the theme decide which products belong to it).
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign chosen = false
  if s.products != blank and s.products.size > 0
    assign chosen = true
  endif
  assign count = 0
  if chosen
    assign count = s.products.size
  else
    for item in collections.all.products limit: 50
      capture keep
        render 'house-piece', product: item
      endcapture
      if keep != blank and count < s.limit
        assign count = count | plus: 1
      endif
    endfor
  endif
  assign cols = s.columns
  if cols == 'auto'
    assign cols = count | at_most: 5 | at_least: 2
  endif
  assign card_sizes = '(min-width: 750px) 20vw, 50vw'
  if count <= 2
    assign card_sizes = '(min-width: 750px) 50vw, 50vw'
  endif
  assign shown = 0
-%}
{%- if count > 0 or request.design_mode -%}
  <section class="sgrid scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
    <div class="container">''' + HEAD + r'''</div>
    {%- if count > 0 -%}
      <div class="sgrid__body{% if count <= 2 %} sgrid__body--few{% endif %}">
      <div class="sgrid__bar">
        <span>{{ 'sections.shop.products_count' | t: count: count }}</span>
        {%- if s.link_label != blank -%}<a class="sgrid__all" href="{{ s.link_url | default: routes.all_products_collection_url }}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>{%- endif -%}
      </div>
      <ul class="sgrid__list sgrid__list--{{ s.ratio }}{% if count == 1 %} sgrid__list--one{% endif %}" role="list" style="--cols: {{ cols }}">
        {%- if chosen -%}
          {%- for item in s.products -%}
            <li class="scard" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 70 }}ms">{% render 'shop-card', product: item, sizes: card_sizes %}</li>
          {%- endfor -%}
        {%- else -%}
          {%- for item in collections.all.products limit: 50 -%}
            {%- capture keep -%}{% render 'house-piece', product: item %}{%- endcapture -%}
            {%- if keep != blank and shown < s.limit -%}
              <li class="scard" data-reveal style="--reveal-delay: {{ shown | times: 70 }}ms">{% render 'shop-card', product: item, sizes: card_sizes %}</li>
              {%- assign shown = shown | plus: 1 -%}
            {%- endif -%}
          {%- endfor -%}
        {%- endif -%}
      </ul>
      </div>
    {%- else -%}
      <div class="container"><p class="provisional-note">{{ 'sections.shop.choose_products' | t }}</p></div>
    {%- endif -%}
  </section>
{%- endif -%}
''', {
    "name": "Product grid",
    "tag": "div",
    "class": "section-shop-grid",
    "settings": [
        *head("The Signature Collection", "One kimono.", "One bag."),
        {"type": "header", "content": "Products"},
        {"type": "product_list", "id": "products", "label": "Products", "limit": 20,
         "info": "Leave empty to list the products of the brand, as the Catalogue settings of the theme define them."},
        {"type": "range", "id": "limit", "label": "Products listed when none is chosen", "min": 1, "max": 20, "step": 1, "default": 10},
        {"type": "select", "id": "columns", "label": "Columns on a computer", "default": "auto", "options": [
            {"value": "auto", "label": "As many as products, five at most"}, {"value": "2", "label": "2"}, {"value": "3", "label": "3"},
            {"value": "4", "label": "4"}, {"value": "5", "label": "5"}]},
        {"type": "select", "id": "ratio", "label": "Tile shape", "default": "square", "options": [
            {"value": "square", "label": "Square"}, {"value": "portrait", "label": "Portrait"}]},
        txt("link_label", "Link label", "View all"),
        {"type": "url", "id": "link_url", "label": "Link", "info": "Leave empty to link to all products."},
        scheme2("ivory"),
        *padding("m", "m")
    ],
    "presets": [{"name": "Product grid"}]
})

# ------------------------------------------------------------------ rail of photographs
write(S + 'photo-rail.liquid', r'''
{%- comment -%}
  Photographs in a row that runs off the edge of the screen: dragged with the mouse, swiped with a finger.
  Each one carries a short label and links to the chosen product.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign base_url = s.product.url | default: routes.all_products_collection_url
-%}
{%- if section.blocks.size > 0 -%}
  <section class="rail scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
    <div class="container">''' + HEAD + r'''</div>
    <div class="rail__track" data-drag-scroll tabindex="0" role="group" aria-label="{{ s.heading | default: s.kicker | escape }}">
      {%- for block in section.blocks -%}
        {%- assign item_url = block.settings.link | default: base_url -%}
        <a class="rail__item" href="{{ item_url | escape }}" draggable="false" data-reveal style="--reveal-delay: {{ forloop.index0 | at_most: 5 | times: 70 }}ms" {{ block.shopify_attributes }}>
          {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: block.settings.label, sizes: '(min-width: 990px) 22vw, (min-width: 750px) 30vw, 64vw', ratio: '10 / 11' %}
          {%- if block.settings.label != blank -%}
            <span class="rail__label">{{ block.settings.label | escape }}{% render 'icon', name: 'arrow' %}</span>
          {%- endif -%}
        </a>
      {%- endfor -%}
    </div>
  </section>
{%- endif -%}
''', {
    "name": "Photo rail",
    "tag": "div",
    "class": "section-photo-rail",
    "max_blocks": 12,
    "settings": [
        *head("Kimono Signature", "The kimono.", "Black, tone on tone."),
        {"type": "product", "id": "product", "label": "Product", "info": "The photographs link to it."},
        scheme2("ivory"),
        *padding("m", "m")
    ],
    "blocks": [{
        "type": "photo", "name": "Photograph",
        "settings": [
            {"type": "image_picker", "id": "image", "label": "Photograph"},
            starter(),
            caption(),
            txt("label", "Label"),
            txt("link", "Link", info="Leave empty to link to the product chosen above."),
        ]
    }],
    "presets": [{"name": "Photo rail", "blocks": [{"type": "photo"}, {"type": "photo"}, {"type": "photo"}, {"type": "photo"}, {"type": "photo"}]}]
})

# ------------------------------------------------------------------ size picker
write(S + 'size-picker.liquid', r'''
{%- comment -%}
  A few numbered steps, then the sizes of a product as tiles. A tile adds that size to the bag.
  The lines under each size come from the size chart of the theme settings.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign piece = s.product
  assign size_names = 'size,taille,talla,größe,tamanho,taglia' | split: ','
  assign size_position = 0
  if piece != blank
    for option in piece.options_with_values
      assign oname = option.name | downcase
      if size_names contains oname and option.values.size > 1
        assign size_position = option.position
        assign size_option = option
      endif
    endfor
  endif
  assign size_index = size_position | minus: 1
  assign chart = settings.size_chart | newline_to_br | split: '<br />'
  capture guide_url
    render 'house-url', page_handle: 'size-guide'
  endcapture
-%}
<section class="spick scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
  <div class="container container--mid">
    ''' + HEAD + r'''
    {%- assign step_number = 0 -%}
    <ol class="steps list-reset" role="list">
      {%- for block in section.blocks -%}
        {%- assign step_number = step_number | plus: 1 -%}
        <li class="steps__item" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 90 }}ms" {{ block.shopify_attributes }}>
          <span class="steps__n" aria-hidden="true">{{ step_number | prepend: '0' | slice: -2, 2 }}</span>
          <div>
            <p class="steps__title">{{ block.settings.title | escape }}</p>
            {%- if block.settings.text != blank -%}<p class="steps__text">{{ block.settings.text | escape }}</p>{%- endif -%}
          </div>
        </li>
      {%- endfor -%}
    </ol>

    {%- if s.show_sizes -%}
      <div class="spick__bar">
        <p class="spick__label">{{ s.bar_label | escape }}</p>
        <a class="spick__guide" href="{{ guide_url }}">{{ 'products.product.size_guide' | t }}{% render 'icon', name: 'arrow' %}</a>
      </div>
      <ul class="spick__list list-reset" role="list">
        {%- if size_position > 0 -%}
          {%- for value in size_option.values -%}
            {%- liquid
              assign match = nil
              for variant in piece.variants
                if variant.options[size_index] == value
                  if match == nil or match.available == false and variant.available
                    assign match = variant
                  endif
                endif
              endfor
              assign line_1 = ''
              assign line_2 = ''
              for row in chart
                assign cells = row | split: '|'
                assign key = cells.first | strip
                if key == value
                  assign line_1 = cells[1] | strip
                  assign line_2 = cells[2] | strip
                endif
              endfor
            -%}
            {%- if match != nil -%}
              <li class="stile{% unless match.available %} is-out{% endunless %}" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 60 }}ms">
                <button type="button" class="stile__tile" data-quick-add="{{ match.id }}"{% unless match.available %} disabled{% endunless %}
                  aria-label="{{ piece.title | escape }} &ndash; {{ value | escape }} &ndash; {% if match.available %}{{ 'products.product.add_to_cart' | t }}{% else %}{{ 'products.product.sold_out' | t }}{% endif %}">
                  <span class="stile__size">{{ value | escape }}</span>
                  {%- if line_1 != blank -%}<span class="stile__lines">{{ line_1 | escape }}{% if line_2 != blank %}<br>{{ line_2 | escape }}{% endif %}</span>{%- endif -%}
                  <span class="stile__add">{%- if match.available -%}{% render 'icon', name: 'plus' %}{{ 'products.product.add_to_cart' | t }}{%- else -%}{{ 'products.product.sold_out' | t }}{%- endif -%}</span>
                </button>
                <p class="scard__title">{{ piece.title | escape }}</p>
                <p class="scard__meta">{{ size_option.name | escape }} {{ value | escape }}</p>
                <p class="scard__price"><span class="price">{{ match.price | money }}</span></p>
              </li>
            {%- endif -%}
          {%- endfor -%}
        {%- else -%}
          {%- for row in chart offset: 1 -%}
            {%- assign cells = row | split: '|' -%}
            {%- assign key = cells.first | strip -%}
            {%- if key != blank -%}
              <li class="stile" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 60 }}ms">
                <a class="stile__tile" href="{{ guide_url }}">
                  <span class="stile__size">{{ key | escape }}</span>
                  <span class="stile__lines">{{ cells[1] | strip | escape }}{% if cells[2] != blank %}<br>{{ cells[2] | strip | escape }}{% endif %}</span>
                </a>
              </li>
            {%- endif -%}
          {%- endfor -%}
        {%- endif -%}
      </ul>
      {%- if s.show_chart_note and settings.size_chart_note != blank -%}<p class="spick__note">{{ settings.size_chart_note | escape }}</p>{%- endif -%}
      {%- if request.design_mode and piece == blank -%}<p class="provisional-note">{{ 'sections.shop.choose_product' | t }}</p>{%- endif -%}
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Size picker",
    "tag": "div",
    "class": "section-size-picker",
    "max_blocks": 4,
    "settings": [
        *head("Sizing", "Find your size."),
        {"type": "header", "content": "Sizes"},
        {"type": "checkbox", "id": "show_sizes", "label": "Show the sizes", "default": True},
        {"type": "product", "id": "product", "label": "Product", "info": "Each size of this product becomes a tile that adds it to the bag. Until a product is chosen, the tiles show the size chart and link to the size guide."},
        txt("bar_label", "Label above the sizes", "Pick your size"),
        {"type": "checkbox", "id": "show_chart_note", "label": "Show the note of the size chart", "default": True, "info": "The chart and its note are in the theme settings, under Size guide."},
        scheme2("ivory"),
        *padding("m", "m")
    ],
    "blocks": [{
        "type": "step", "name": "Step",
        "settings": [txt("title", "Title", "Step"), txt("text", "Text")]
    }],
    "presets": [{"name": "Size picker", "blocks": [{"type": "step"}, {"type": "step"}, {"type": "step"}]}]
})

# ------------------------------------------------------------------ photographs in columns
write(S + 'photo-columns.liquid', r'''
{%- comment -%}
  Photographs side by side, each with a few words under it. On a phone the row is swiped.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign ratio = '4 / 5'
  if s.ratio == 'square'
    assign ratio = '1 / 1'
  endif
-%}
{%- if section.blocks.size > 0 -%}
  <section class="pcolumns scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
    <div class="container container--mid">
      ''' + HEAD + r'''
      <ul class="pcols pcols--cap-{{ s.caption_align }} list-reset" role="list" style="--cols: {{ section.blocks.size | at_most: 4 }}">
        {%- for block in section.blocks -%}
          {%- assign b = block.settings -%}
          <li class="pcols__item" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 90 }}ms" {{ block.shopify_attributes }}>
            {%- if b.link != blank -%}<a class="pcols__media" href="{{ b.link | escape }}">{%- else -%}<div class="pcols__media">{%- endif -%}
              {% render 'media', image: b.image, starter: b.starter, caption: b.caption, alt: b.title, sizes: '(min-width: 750px) 30vw, 70vw', ratio: ratio %}
            {%- if b.link != blank -%}</a>{%- else -%}</div>{%- endif -%}
            {%- if b.kicker != blank -%}<p class="pcols__kicker">{{ b.kicker | escape }}</p>{%- endif -%}
            {%- if b.title != blank -%}<p class="pcols__title">{{ b.title | escape }}</p>{%- endif -%}
            {%- if b.text != blank -%}<p class="pcols__text">{{ b.text | escape }}</p>{%- endif -%}
          </li>
        {%- endfor -%}
      </ul>
      {%- if s.link_label != blank and s.link_url != blank -%}
        <p class="pcolumns__more"><a class="link" href="{{ s.link_url | escape }}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a></p>
      {%- endif -%}
    </div>
  </section>
{%- endif -%}
''', {
    "name": "Photo columns",
    "tag": "div",
    "class": "section-photo-columns",
    "max_blocks": 4,
    "settings": [
        *head("", "Seen up close."),
        {"type": "select", "id": "ratio", "label": "Photograph shape", "default": "portrait", "options": [
            {"value": "portrait", "label": "Portrait"}, {"value": "square", "label": "Square"}]},
        {"type": "select", "id": "caption_align", "label": "Words under the photographs", "default": "center", "options": [
            {"value": "center", "label": "Centred"}, {"value": "left", "label": "Left"}]},
        txt("link_label", "Link label"),
        txt("link_url", "Link"),
        scheme2("ivory"),
        *padding("m", "m")
    ],
    "blocks": [{
        "type": "column", "name": "Photograph",
        "settings": [
            {"type": "image_picker", "id": "image", "label": "Photograph"},
            starter(),
            caption(),
            txt("kicker", "Small line"),
            txt("title", "Title"),
            txt("text", "Text"),
            txt("link", "Link"),
        ]
    }],
    "presets": [{"name": "Photo columns", "blocks": [{"type": "column"}, {"type": "column"}, {"type": "column"}]}]
})

# ------------------------------------------------------------------ reviews
write(S + 'reviews.liquid', r'''
{%- comment -%}
  Customer reviews. Nothing here is written by the theme: a card shows what was typed into it, a review app
  can be added as an app block, and the rating under the heading is the one a review app stores on the product.
  Visitors see the section only once there is at least one review.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign filled = 0
  assign apps = 0
  assign total = 0
  for block in section.blocks
    if block.type == '@app'
      assign apps = apps | plus: 1
    elsif block.settings.text != blank
      assign filled = filled | plus: 1
      assign total = total | plus: block.settings.rating
    endif
  endfor
  assign rating = s.product.metafields.reviews.rating.value
  assign rating_count = s.product.metafields.reviews.rating_count.value
  assign stars = 0
  if rating != blank
    assign stars = rating.rating | round
  elsif filled > 0
    assign stars = total | times: 1.0 | divided_by: filled | round
  endif
-%}
{%- if filled > 0 or apps > 0 or request.design_mode -%}
  <section class="reviews scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
    <div class="container container--mid">
      ''' + HEAD + r'''
      {%- if stars > 0 -%}
        <p class="reviews__stars" data-reveal>
          <span class="visually-hidden">{{ 'sections.shop.rating' | t: rating: stars }}</span>
          {%- for i in (1..5) -%}<span{% if i > stars %} class="is-off"{% endif %} aria-hidden="true">{% render 'icon', name: 'star' %}</span>{%- endfor -%}
          {%- if rating != blank and rating_count != blank -%}<span class="reviews__count">{{ rating.rating }} &middot; {{ 'sections.shop.reviews_count' | t: count: rating_count }}</span>{%- endif -%}
        </p>
      {%- endif -%}
      <ul class="reviews__list list-reset" role="list">
        {%- for block in section.blocks -%}
          {%- assign b = block.settings -%}
          {%- if block.type == '@app' -%}
            <li class="reviews__app" {{ block.shopify_attributes }}>{% render block %}</li>
          {%- elsif b.text != blank -%}
            <li class="rcard" data-reveal style="--reveal-delay: {{ forloop.index0 | at_most: 4 | times: 90 }}ms" {{ block.shopify_attributes }}>
              {%- if b.image != blank -%}
                <div class="rcard__media">{{ b.image | image_url: width: 900 | image_tag: widths: '360, 540, 720, 900', sizes: '(min-width: 750px) 30vw, 78vw', loading: 'lazy' }}</div>
              {%- endif -%}
              <p class="rcard__stars">
                <span class="visually-hidden">{{ 'sections.shop.rating' | t: rating: b.rating }}</span>
                {%- for i in (1..5) -%}<span{% if i > b.rating %} class="is-off"{% endif %} aria-hidden="true">{% render 'icon', name: 'star' %}</span>{%- endfor -%}
              </p>
              <blockquote class="rcard__quote">&ldquo;{{ b.text | escape }}&rdquo;</blockquote>
              {%- if b.author != blank -%}
                <p class="rcard__author">{{ b.author | escape }}{% if b.detail != blank %} &middot; {{ b.detail | escape }}{% endif %}</p>
              {%- endif -%}
            </li>
          {%- elsif request.design_mode -%}
            <li class="rcard rcard--empty" {{ block.shopify_attributes }}>
              <p class="rcard__stars">{%- for i in (1..5) -%}<span class="is-off" aria-hidden="true">{% render 'icon', name: 'star' %}</span>{%- endfor -%}</p>
              <p class="rcard__quote placeholder-text">{{ 'sections.shop.review_placeholder' | t }}</p>
            </li>
          {%- endif -%}
        {%- endfor -%}
      </ul>
    </div>
  </section>
{%- endif -%}
''', {
    "name": "Reviews",
    "tag": "div",
    "class": "section-reviews",
    "max_blocks": 12,
    "settings": [
        {"type": "paragraph", "content": "Type in the reviews your customers sent you, or add the block of your review app. An empty card is never shown to visitors, and the section stays hidden until it holds a review."},
        *head("Reviews", "They wear it."),
        {"type": "product", "id": "product", "label": "Product whose rating is shown", "info": "Shown under the heading when a review app stores a rating on the product. Otherwise the stars are the average of the cards below."},
        scheme2("soft"),
        *padding("m", "m")
    ],
    "blocks": [
        {"type": "@app"},
        {
            "type": "review", "name": "Review",
            "settings": [
                {"type": "range", "id": "rating", "label": "Stars", "min": 1, "max": 5, "step": 1, "default": 5},
                txt("text", "Review", type="textarea", info="The customer's own words."),
                txt("author", "Name", info="As the customer agreed to be named."),
                txt("detail", "After the name", info="For example the size bought, or the city."),
                {"type": "image_picker", "id": "image", "label": "Photograph", "info": "A photograph the customer sent, with their agreement."},
            ]
        }
    ],
    "presets": [{"name": "Reviews", "blocks": [{"type": "review"}, {"type": "review"}, {"type": "review"}]}]
})

# ------------------------------------------------------------------ buy cards
write(S + 'buy-cards.liquid', r'''
{%- comment -%}
  One or two products, each in a framed card: photograph, name, price, sizes and the add to bag button.
  The price, the variants and the stock are the product's own. Buying goes through the cart and Shopify's checkout.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign size_names = 'size,taille,talla,größe,tamanho,taglia' | split: ','
  assign color_names = 'color,colour,couleur,coloris,farbe,colore' | split: ','
-%}
{%- if section.blocks.size > 0 -%}
  <section class="buy-cards scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"''' + ANCHOR + r'''>
    <div class="container container--mid">
      ''' + HEAD + r'''
      <div class="bcards bcards--{{ section.blocks.size }}">
        {%- for block in section.blocks -%}
          {%- liquid
            assign b = block.settings
            assign piece = b.product
            assign card_image = b.image
            assign form_id = 'BuyCard-' | append: block.id
          -%}
          {%- if piece != blank -%}
            {%- liquid
              assign current = piece.selected_or_first_available_variant
              if card_image == blank and b.starter == 'none'
                assign card_image = piece.featured_media.preview_image
              endif
              assign unselected = false
              for option in piece.options_with_values
                assign oname = option.name | downcase
                if size_names contains oname and option.values.size > 1
                  assign unselected = true
                endif
              endfor
            -%}
            <product-info class="bcard" data-form-id="{{ form_id }}" data-update-url="false" data-size-unselected="{{ unselected }}" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 120 }}ms" {{ block.shopify_attributes }}>
              <div class="bcard__frame">
                <a class="bcard__media" href="{{ piece.url }}" tabindex="-1" aria-hidden="true">
                  {% render 'media', image: card_image, starter: b.starter, caption: b.caption, alt: '', sizes: '(min-width: 750px) 40vw, 92vw', ratio: '4 / 5' %}
                </a>
                <div class="bcard__body">
                  <p class="sec-head__kicker">{{ b.kicker | default: piece.type | escape }}</p>
                  <h3 class="bcard__title"><a href="{{ piece.url }}">{{ piece.title | escape }}</a></h3>
                  <div class="bcard__price" data-price-slot>{% render 'price', variant: current, class: 'price--lg' %}</div>
                  {%- if b.text != blank -%}
                    <div class="bcard__text">{{ b.text }}</div>
                  {%- elsif piece.description != blank -%}
                    <p class="bcard__text">{{ piece.description | strip_html | truncatewords: 22 }}</p>
                  {%- endif -%}

                  {%- unless piece.has_only_default_variant -%}
                    <variant-picker class="bcard__picker">
                      {%- for option in piece.options_with_values -%}
                        {%- liquid
                          assign oname = option.name | downcase
                          assign is_color = false
                          if color_names contains oname
                            assign is_color = true
                          endif
                          assign is_size = false
                          if size_names contains oname and option.values.size > 1
                            assign is_size = true
                          endif
                          assign option_index = forloop.index0
                        -%}
                        <fieldset class="option{% if option.values.size == 1 %} option--single{% endif %}" data-option-index="{{ option_index }}"{% if is_size %} data-size-option{% endif %}>
                          <legend class="option__legend t-label">
                            <span class="option__legend-name">{{ option.name | escape }}
                              <span class="option__legend-value" data-selected-value>{% if is_size %}{{ 'products.product.choose' | t }}{% else %}{{ option.selected_value | escape }}{% endif %}</span>
                            </span>
                          </legend>
                          <div class="option__values">
                            {%- for value in option.values -%}
                              {%- assign input_id = block.id | append: '-' | append: option_index | append: '-' | append: forloop.index0 -%}
                              <div class="option__value{% if value.available == false %} is-unavailable{% endif %}">
                                <input type="radio" id="{{ input_id }}" name="{{ block.id }}-option-{{ option_index }}" value="{{ value | escape }}"
                                  {%- if option.selected_value == value and is_size == false %} checked{% endif %}>
                                <label for="{{ input_id }}">
                                  {%- if is_color -%}
                                    {%- capture hex -%}{% render 'swatch-color', value: value %}{%- endcapture -%}
                                    <span class="option__swatch" style="--swatch: {{ hex | strip | default: 'transparent' }}"></span>
                                  {%- endif -%}
                                  {{ value | escape }}
                                </label>
                              </div>
                            {%- endfor -%}
                          </div>
                        </fieldset>
                      {%- endfor -%}
                      <script type="application/json" data-variants>{{ piece.variants | json }}</script>
                    </variant-picker>
                  {%- endunless -%}

                  {%- form 'product', piece, id: form_id, class: 'bcard__form', novalidate: 'novalidate' -%}
                    <input type="hidden" name="id" value="{{ current.id }}" data-variant-input>
                    <button type="submit" name="add" class="btn btn--primary btn--tall btn--block atc" data-atc{% unless current.available %} disabled{% endunless %}>
                      <span class="atc__label" data-atc-label>
                        {%- if current.available == false -%}
                          {{ 'products.product.sold_out' | t }}
                        {%- elsif unselected -%}
                          {{ 'products.product.select_size' | t }}
                        {%- else -%}
                          {{ 'products.product.add_to_cart' | t }}
                        {%- endif -%}
                      </span>
                      {% render 'icon', name: 'arrow' %}
                    </button>
                  {%- endform -%}
                  <p class="form-error" data-form-error role="alert" hidden></p>
                  <a class="bcard__more" href="{{ piece.url }}">{{ 'sections.shop.view_details' | t }}</a>
                </div>
              </div>
            </product-info>
          {%- else -%}
            <div class="bcard" data-reveal {{ block.shopify_attributes }}>
              <div class="bcard__frame">
                <div class="bcard__media">{% render 'media', image: card_image, starter: b.starter, caption: b.caption, alt: '', sizes: '(min-width: 750px) 40vw, 92vw', ratio: '4 / 5' %}</div>
                <div class="bcard__body">
                  {%- if b.kicker != blank -%}<p class="sec-head__kicker">{{ b.kicker | escape }}</p>{%- endif -%}
                  {%- if b.title != blank -%}<h3 class="bcard__title">{{ b.title | escape }}</h3>{%- endif -%}
                  {%- if b.text != blank -%}<div class="bcard__text">{{ b.text }}</div>{%- endif -%}
                  <a class="btn btn--primary btn--tall btn--block" href="{{ routes.all_products_collection_url }}">{{ 'products.duo.discover' | t }}{% render 'icon', name: 'arrow' %}</a>
                  {%- if request.design_mode -%}<p class="provisional-note">{{ 'sections.shop.choose_product' | t }}</p>{%- endif -%}
                </div>
              </div>
            </div>
          {%- endif -%}
        {%- endfor -%}
      </div>
    </div>
  </section>
  <script src="{{ 'product.js' | asset_url }}" defer="defer"></script>
{%- endif -%}
''', {
    "name": "Buy cards",
    "tag": "div",
    "class": "section-buy-cards",
    "max_blocks": 2,
    "settings": [
        {"type": "paragraph", "content": "One or two products that can be added to the bag from the home page. Name, price, variants and stock come from the product."},
        *head("", "Take yours."),
        scheme2("ivory"),
        *padding("m", "m")
    ],
    "blocks": [{
        "type": "card", "name": "Product",
        "settings": [
            {"type": "product", "id": "product", "label": "Product"},
            {"type": "image_picker", "id": "image", "label": "Photograph", "info": "Leave empty to use the starter photograph, or else the product's first photograph."},
            starter(),
            caption(),
            txt("kicker", "Small line", info="Leave empty to use the product type."),
            txt("text", "Text", type="richtext", info="Leave empty to use the start of the product description."),
            txt("title", "Name", info="Used until a product is chosen."),
        ]
    }],
    "presets": [{"name": "Buy cards", "blocks": [{"type": "card"}, {"type": "card"}]}]
})
print('gen_shop ok')
