import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# Gallery strip: rows of photographs drifting slowly sideways (lookbook band).
write(S + 'gallery-strip.liquid', r'''
{%- liquid
  assign s = section.settings
  assign rows = s.rows | plus: 0
  assign strip_label = s.heading
  if strip_label == blank
    assign strip_label = 'general.gallery.label' | t
  endif
-%}
<section class="strip scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}" style="--strip-h: {{ s.height }}px; --strip-speed: {{ s.speed }}s" aria-label="{{ strip_label | escape }}">
  {%- if s.heading != blank -%}
    <div class="container"><div class="section-head section-head--center" data-reveal><h2 class="t-h2 section-head__title">{{ s.heading | escape }}</h2></div></div>
  {%- endif -%}
  {%- for row in (1..rows) -%}
    {%- liquid
      assign row_index = forloop.index0
      assign reverse = false
      if forloop.index == 2
        assign reverse = true
      endif
    -%}
    <div class="strip__row{% if reverse %} strip__row--reverse{% endif %}">
      {%- for pass in (1..2) -%}
        <ul class="strip__track list-reset" role="list"{% if pass == 2 %} aria-hidden="true"{% endif %}>
          {%- for block in section.blocks -%}
            {%- assign which = forloop.index0 | modulo: rows -%}
            {%- if which == row_index -%}
              <li class="strip__item" {% if pass == 1 %}{{ block.shopify_attributes }}{% endif %}>
                {%- if block.settings.link != blank and pass == 1 -%}<a href="{{ block.settings.link }}" class="strip__link">{%- endif -%}
                {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: block.settings.alt, sizes: '360px' %}
                {%- if block.settings.link != blank and pass == 1 -%}</a>{%- endif -%}
              </li>
            {%- endif -%}
          {%- endfor -%}
        </ul>
      {%- endfor -%}
    </div>
  {%- endfor -%}
</section>
''', {
    "name": "Gallery strip",
    "tag": "div",
    "class": "section-gallery-strip",
    "settings": [
        {"type": "text", "id": "heading", "label": "Heading"},
        {"type": "select", "id": "rows", "label": "Rows", "options": [{"value": "1", "label": "1"}, {"value": "2", "label": "2"}], "default": "2"},
        {"type": "range", "id": "height", "label": "Photograph height", "min": 160, "max": 420, "step": 20, "unit": "px", "default": 260},
        {"type": "range", "id": "speed", "label": "Drift duration", "info": "Seconds for one full loop. Visitors who ask for reduced motion see a still row they can scroll.", "min": 30, "max": 120, "step": 5, "unit": "s", "default": 70},
        scheme("ivory"),
        *padding("s", "s")
    ],
    "blocks": [{
        "type": "image", "name": "Photograph",
        "settings": [
            {"type": "image_picker", "id": "image", "label": "Image"},
            starter(),
            caption(),
            {"type": "text", "id": "alt", "label": "Alt text"},
            {"type": "url", "id": "link", "label": "Link"}
        ]
    }],
    "presets": [{"name": "Gallery strip", "blocks": [
        {"type": "image", "settings": {"starter": f}} for f in [
            "hide-gi-front.jpg", "hide-detail-weave.jpg", "hide-bag-plinth.jpg", "hide-detail-collar.jpg",
            "hide-gi-shoulder.jpg", "hide-detail-embroidery.jpg", "hide-gi-back.jpg", "hide-detail-cut.jpg",
            "hide-gi-lapel.jpg", "hide-bag.jpg"]
    ]}]
})
print('gallery strip written')
