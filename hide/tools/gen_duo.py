import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# Product duo: the house pieces shown large, side by side.
# On a product page the piece being viewed is left out, so one piece remains
# and the section becomes a wide invitation to the other one.
write(S + 'product-duo.liquid', r'''
{%- liquid
  assign s = section.settings
  assign visible = 0
  assign adopted_handles = ''
  for block in section.blocks
    assign piece = block.settings.product
    assign piece_handle = piece.handle
    if piece == blank and block.settings.link contains '/products/'
      capture piece_handle
        render 'find-product', hint: block.settings.link
      endcapture
    endif
    assign adopted_handles = adopted_handles | append: piece_handle | append: ','
    if product and piece_handle != blank and piece_handle == product.handle
      continue
    endif
    assign visible = visible | plus: 1
  endfor
  assign adopted_handles = adopted_handles | split: ','
  assign link_label = s.link_label
  if link_label == blank
    assign link_label = 'products.duo.discover' | t
  endif
  assign colour_names = 'color,colour,couleur,coloris,farbe,colore' | split: ','
  assign size_names = 'size,taille,talla,größe,tamanho,taglia' | split: ','
  assign tile_ratio = '1 / 1'
  if s.ratio == 'portrait'
    assign tile_ratio = '4 / 5'
  endif
-%}
{%- if visible > 0 -%}
  <section class="duo{% if visible == 1 %} duo--single{% endif %}{% if s.stagger %} duo--works{% endif %} scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
    <div class="container">
      {%- if visible > 1 -%}
        {%- if s.heading != blank or s.heading_outline != blank or s.eyebrow != blank -%}
          <div class="duo__head" data-reveal>
            <div class="duo__head-text">
              {%- if s.eyebrow != blank -%}<p class="t-label duo__eyebrow">{{ s.eyebrow | escape }}</p>{%- endif -%}
              {%- if s.heading != blank or s.heading_outline != blank -%}<h2 class="t-h2 section-head__title">{{ s.heading | escape }}{% if s.heading_outline != blank %} <span class="t-outline">{{ s.heading_outline | escape }}</span>{% endif %}</h2>{%- endif -%}
              {%- if s.text != blank -%}<div class="duo__intro rte">{{ s.text }}</div>{%- endif -%}
            </div>
            {%- if s.all_label != blank -%}
              <a class="link duo__all" href="{% render 'safe-url', url: s.all_link, fallback: routes.all_products_collection_url %}">{{ s.all_label | escape }}{% render 'icon', name: 'arrow' %}</a>
            {%- endif -%}
          </div>
        {%- endif -%}
      {%- endif -%}
      <ul class="duo__list list-reset" role="list">
        {%- for block in section.blocks -%}
          {%- liquid
            assign piece = block.settings.product
            if piece == blank
              assign adopted = adopted_handles[forloop.index0]
              if adopted != blank
                assign piece = all_products[adopted]
              endif
            endif
            if product and piece != blank and piece.handle == product.handle
              continue
            endif
            assign tile_title = block.settings.title
            assign tile_image = block.settings.image
            capture tile_url
              render 'safe-url', url: block.settings.link
            endcapture
            if piece != blank
              assign tile_title = block.settings.title | default: piece.title
              assign tile_url = piece.url
              if tile_image == blank
                assign tile_image = piece.featured_media.preview_image
              endif
            endif
            if tile_url == blank
              assign tile_url = routes.all_products_collection_url
            endif
          -%}
          <li class="duo__item" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 140 }}ms" {{ block.shopify_attributes }}>
            <a class="duo__cover" href="{{ tile_url }}" tabindex="-1" aria-hidden="true"></a>
            <div class="duo__media">
              {% render 'media', image: tile_image, starter: block.settings.starter, caption: block.settings.caption, alt: '', sizes: '(min-width: 750px) 50vw, 100vw', ratio: tile_ratio %}
              {%- if s.stagger -%}{% render 'view-tag' %}{%- endif -%}
            </div>
            <div class="duo__body">
              {%- if visible == 1 and s.heading != blank -%}
                <p class="duo__kicker t-label">{{ s.heading | escape }}</p>
              {%- elsif piece != blank and piece.type != blank -%}
                <p class="duo__kicker t-label">{{ piece.type | escape }}</p>
              {%- endif -%}
              <h3 class="duo__title {% if visible == 1 %}t-h2{% else %}t-h3{% endif %}"><a href="{{ tile_url }}">{{ tile_title | escape }}</a></h3>
              {%- if piece != blank -%}
                {%- if piece.price > 0 -%}<div class="duo__price">{% render 'price', product: piece %}</div>{%- endif -%}
                {%- liquid
                  assign piece_colours = ''
                  assign piece_sizes = nil
                  assign size_position = 0
                  for option in piece.options_with_values
                    assign oname = option.name | downcase
                    if colour_names contains oname
                      assign piece_colours = option.values | join: ', '
                    elsif size_names contains oname
                      assign piece_sizes = option.values
                      assign size_position = option.position
                    endif
                  endfor
                  assign size_index = size_position | minus: 1
                -%}
                {%- if piece_colours != blank or piece_sizes -%}
                  <div class="duo__meta">
                    {%- if piece_colours != blank -%}<span class="duo__colour">{{ piece_colours | escape }}</span>{%- endif -%}
                    {%- if piece_sizes -%}
                      <ul class="duo__sizes list-reset" role="list" aria-label="{{ 'products.duo.sizes' | t }}">
                        {%- for value in piece_sizes -%}
                          {%- liquid
                            assign in_stock = false
                            for variant in piece.variants
                              if variant.available and variant.options[size_index] == value
                                assign in_stock = true
                                break
                              endif
                            endfor
                          -%}
                          <li{% unless in_stock %} class="is-out"{% endunless %}>{{ value | escape }}{% unless in_stock %}<span class="visually-hidden"> {{ 'products.product.sold_out' | t }}</span>{% endunless %}</li>
                        {%- endfor -%}
                      </ul>
                    {%- endif -%}
                  </div>
                {%- endif -%}
                {%- if visible == 1 and piece.description != blank -%}
                  <p class="duo__text">{{ piece.description | strip_html | truncatewords: 30 }}</p>
                {%- endif -%}
              {%- elsif request.design_mode -%}
                <p class="duo__price t-small placeholder-text">{{ 'products.duo.choose' | t }}</p>
              {%- endif -%}
              <span class="duo__link" aria-hidden="true">{{ link_label | escape }}{% render 'icon', name: 'arrow' %}</span>
            </div>
          </li>
        {%- endfor -%}
      </ul>
    </div>
  </section>
{%- endif -%}
''', {
    "name": "Product duo",
    "tag": "div",
    "class": "section-product-duo",
    "max_blocks": 4,
    "settings": [
        {"type": "paragraph", "content": "The products of the brand, shown large. On a product page the piece being viewed is left out, and the section invites to the other one."},
        {"type": "text", "id": "eyebrow", "label": "Small heading"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "The Signature Collection"},
        {"type": "text", "id": "heading_outline", "label": "End of the heading, drawn in outline"},
        {"type": "checkbox", "id": "stagger", "label": "Staggered photographs, very large heading", "info": "The photographs sit at two heights and a round tag follows the pointer.", "default": False},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "link_label", "label": "Link label under each product", "info": "Leave empty to use the translated default."},
        {"type": "text", "id": "all_label", "label": "Link beside the heading", "info": "For example: View the collection. Leave empty to hide it."},
        {"type": "url", "id": "all_link", "label": "Its address", "info": "Leave empty to link to all products."},
        {"type": "select", "id": "ratio", "label": "Photograph shape", "options": [
            {"value": "square", "label": "Square"}, {"value": "portrait", "label": "Portrait"}], "default": "square"},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "piece", "name": "Product",
        "settings": [
            {"type": "product", "id": "product", "label": "Product", "info": "Its name, price, colour, sizes in stock and first photograph are used."},
            {"type": "text", "id": "title", "label": "Name", "info": "Leave empty to use the product name."},
            {"type": "image_picker", "id": "image", "label": "Photograph", "info": "Leave empty to use the product photograph."},
            starter(),
            caption(),
            {"type": "url", "id": "link", "label": "Link", "info": "Used until a product is chosen. If it names a product of the shop, that product is shown."}
        ]
    }],
    "presets": [{"name": "Product duo", "blocks": [{"type": "piece"}, {"type": "piece"}]}]
})
print('product duo written')
