import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'
N = '/home/user/Caveman/hide/theme/snippets/'

# Sections of the home page in the "system" look: heavy condensed capitals, wide dark and light bands,
# an offset photograph, a list of principles, a few statements to step through, a wall of photographs.

with open(N + 'orbs.liquid', 'w') as f:
    f.write('''{%- comment -%}
  Two soft, slow glows behind a dark section. Decorative: hidden from assistive technology,
  still for visitors who ask for less motion.
  Usage: render 'orbs'  (the parent needs position: relative, overflow: hidden and isolation: isolate)
{%- endcomment -%}
<div class="orbs" aria-hidden="true"><span class="orb orb--a"></span><span class="orb orb--b"></span></div>
''')

with open(N + 'view-tag.liquid', 'w') as f:
    f.write('''{%- comment -%}
  The dark veil and round tag that come over a photograph when the pointer is on it.
  Usage: render 'view-tag'  (inside a positioned box that clips its content)
{%- endcomment -%}
<span class="veil" aria-hidden="true"><span class="view-tag">{{ 'general.view' | t }}</span></span>
''')

# ------------------------------------------------------------------ FEATURE, OFFSET PHOTOGRAPH
write(S + 'feature-offset.liquid', r'''
{%- comment -%}
  One photograph with a flat square set back behind it, and a few words at its side.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  capture url
    render 'safe-url', url: s.link
  endcapture
  if url == blank
    assign url = routes.all_products_collection_url
  endif
-%}
<section class="feature{% if s.reverse %} feature--reverse{% endif %}{% if s.grayscale %} feature--mono{% endif %} scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  {%- if s.show_orbs -%}{% render 'orbs' %}{%- endif -%}
  <div class="container feature__grid">
    <div class="feature__media" data-reveal>
      <span class="feature__square" aria-hidden="true"></span>
      <a class="feature__frame" href="{{ url }}" tabindex="-1" aria-hidden="true">
        {% render 'media', image: s.image, starter: s.starter, caption: s.caption, alt: '', sizes: '(min-width: 990px) 40vw, 90vw', ratio: '4 / 5' %}
      </a>
    </div>
    <div class="feature__text">
      {%- if s.label != blank -%}<p class="feature__label" data-reveal>{{ s.label | escape }}</p>{%- endif -%}
      {%- if s.heading != blank or s.heading_outline != blank -%}
        <h2 class="feature__title" data-reveal style="--reveal-delay: 80ms">
          {{- s.heading | escape | newline_to_br -}}
          {%- if s.heading_outline != blank %} <span class="t-outline">{{ s.heading_outline | escape }}</span>{% endif -%}
        </h2>
      {%- endif -%}
      {%- if s.text != blank -%}<div class="feature__body rte" data-reveal style="--reveal-delay: 160ms">{{ s.text }}</div>{%- endif -%}
      {%- if s.link_label != blank -%}
        <a class="arrow-link" href="{{ url }}" data-reveal style="--reveal-delay: 240ms">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>
      {%- endif -%}
    </div>
  </div>
</section>
''', {
    "name": "Feature, offset photo",
    "tag": "div",
    "class": "section-feature",
    "settings": [
        {"type": "text", "id": "label", "label": "Small heading", "default": "HIDE Equipment"},
        {"type": "textarea", "id": "heading", "label": "Heading", "default": "The barrel bag.", "info": "Line breaks are kept."},
        {"type": "text", "id": "heading_outline", "label": "End of the heading, drawn in outline"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "link_label", "label": "Link label", "default": "Discover"},
        {"type": "url", "id": "link", "label": "Link", "info": "Leave empty to link to all products."},
        {"type": "header", "content": "Photograph"},
        {"type": "image_picker", "id": "image", "label": "Photograph"},
        starter("hide-bag-plinth.jpg"),
        caption("caption", "The barrel bag on a plinth, three-quarter view"),
        {"type": "checkbox", "id": "reverse", "label": "Photograph on the right", "default": False},
        {"type": "checkbox", "id": "grayscale", "label": "Photograph starts in black and white, then takes colour", "default": True,
         "info": "It is always in colour once on screen, and for visitors who ask for less motion."},
        {"type": "header", "content": "Colour"},
        scheme("carbon"),
        {"type": "checkbox", "id": "show_orbs", "label": "Soft glows in the background", "default": True},
        *padding("l", "l")
    ],
    "presets": [{"name": "Feature, offset photo"}]
})

# ------------------------------------------------------------------ PRINCIPLES
write(S + 'principles.liquid', r'''
{%- comment -%}
  A short list on one side, each entry led by a hairline; a large light heading on the other.
{%- endcomment -%}
{%- assign s = section.settings -%}
<section class="principles scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container principles__grid">
    <div class="principles__side">
      {%- if s.label != blank -%}<p class="principles__label t-label" data-reveal>{{ s.label | escape }}</p>{%- endif -%}
      {%- if section.blocks.size > 0 -%}
        <ul class="principles__list list-reset" role="list">
          {%- for block in section.blocks -%}
            <li class="principles__item" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 70 }}ms" {{ block.shopify_attributes }}>
              <div>
                {%- if block.settings.title != blank -%}<h3 class="principles__name">{{ block.settings.title | escape }}</h3>{%- endif -%}
                {%- if block.settings.text != blank -%}<p class="principles__text">{{ block.settings.text | escape }}</p>{%- endif -%}
              </div>
            </li>
          {%- endfor -%}
        </ul>
      {%- endif -%}
    </div>
    <div class="principles__main">
      {%- if s.heading != blank -%}<h2 class="principles__title" data-reveal>{{ s.heading }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="principles__body rte" data-reveal style="--reveal-delay: 120ms">{{ s.text }}</div>{%- endif -%}
      {%- if s.link_label != blank -%}
        <a class="arrow-link" href="{% render 'safe-url', url: s.link, fallback: routes.root_url %}" data-reveal style="--reveal-delay: 200ms">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>
      {%- endif -%}
    </div>
  </div>
</section>
''', {
    "name": "Principles",
    "tag": "div",
    "class": "section-principles",
    "max_blocks": 8,
    "settings": [
        {"type": "text", "id": "label", "label": "Small heading", "default": "Philosophy"},
        {"type": "inline_richtext", "id": "heading", "label": "Large heading", "default": "Excellence is a <em>discipline</em>.",
         "info": "Words set in italic take a softer colour."},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "link_label", "label": "Link label"},
        {"type": "url", "id": "link", "label": "Link"},
        scheme("stone"),
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "principle", "name": "Principle",
        "settings": [
            {"type": "text", "id": "title", "label": "Name", "default": "Precision"},
            {"type": "text", "id": "text", "label": "One line about it"}
        ]
    }],
    "presets": [{"name": "Principles", "blocks": [{"type": "principle"}, {"type": "principle"}, {"type": "principle"}]}]
})

# ------------------------------------------------------------------ MANIFESTO
write(S + 'manifesto.liquid', r'''
{%- comment -%}
  A few statements of the house, one at a time, signed by the house.
  These are the brand's own words: this section is not for customer reviews (see the Reviews section).
{%- endcomment -%}
{%- assign s = section.settings -%}
{%- if section.blocks.size > 0 -%}
<section class="manifesto scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}" data-slides>
  <span class="manifesto__mark" aria-hidden="true">&ldquo;</span>
  <div class="container">
    {%- if s.label != blank -%}<p class="manifesto__label t-label" data-reveal>{{ s.label | escape }}</p>{%- endif -%}
    <div class="manifesto__track" data-slides-track{% if section.blocks.size > 1 %} tabindex="0" role="group" aria-roledescription="carousel" aria-label="{{ s.label | default: shop.name | escape }}"{% endif %}>
      {%- for block in section.blocks -%}
        <div class="manifesto__slide" {{ block.shopify_attributes }}>
          {%- if block.settings.quote != blank -%}<p class="manifesto__quote">{{ block.settings.quote | escape | newline_to_br }}</p>{%- endif -%}
          {%- if block.settings.text != blank -%}<p class="manifesto__text">{{ block.settings.text | escape }}</p>{%- endif -%}
        </div>
      {%- endfor -%}
    </div>
    <div class="manifesto__foot">
      <div class="manifesto__bio">
        {%- if s.show_emblem -%}<span class="manifesto__avatar" aria-hidden="true">{% render 'emblem' %}</span>{%- endif -%}
        <div>
          {%- if s.name != blank -%}<p class="manifesto__name">{{ s.name | escape }}</p>{%- endif -%}
          {%- if s.role != blank -%}<p class="manifesto__role t-label">{{ s.role | escape }}</p>{%- endif -%}
        </div>
      </div>
      {%- if section.blocks.size > 1 -%}
        <div class="manifesto__nav">
          <span class="manifesto__count t-label" data-slides-count aria-hidden="true">01 / {% if section.blocks.size < 10 %}0{% endif %}{{ section.blocks.size }}</span>
          <button type="button" class="manifesto__btn manifesto__btn--prev" data-slides-prev aria-label="{{ 'general.slides.previous' | t }}">{% render 'icon', name: 'arrow' %}</button>
          <button type="button" class="manifesto__btn" data-slides-next aria-label="{{ 'general.slides.next' | t }}">{% render 'icon', name: 'arrow' %}</button>
        </div>
      {%- endif -%}
    </div>
  </div>
</section>
{%- endif -%}
''', {
    "name": "Manifesto",
    "tag": "div",
    "class": "section-manifesto",
    "max_blocks": 6,
    "settings": [
        {"type": "paragraph", "content": "Statements of the brand, in its own words, shown one at a time. For what customers say, use the Reviews section: it only ever shows reviews you enter."},
        {"type": "text", "id": "label", "label": "Small heading"},
        {"type": "text", "id": "name", "label": "Signature", "default": "HIDE"},
        {"type": "text", "id": "role", "label": "Line under the signature", "default": "The standard"},
        {"type": "checkbox", "id": "show_emblem", "label": "Show the emblem in a disc", "default": True},
        scheme("burgundy"),
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "statement", "name": "Statement",
        "settings": [
            {"type": "textarea", "id": "quote", "label": "Statement", "default": "Not made for everyone."},
            {"type": "textarea", "id": "text", "label": "A line or two beneath it"}
        ]
    }],
    "presets": [{"name": "Manifesto", "blocks": [{"type": "statement"}]}]
})

# ------------------------------------------------------------------ EDITORIAL WALL
write(S + 'editorial.liquid', r'''
{%- comment -%}
  A very large heading, a few words, and two to four photographs set at different heights.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  capture url
    render 'safe-url', url: s.link
  endcapture
  if url == blank
    assign url = routes.all_products_collection_url
  endif
-%}
<section class="editorial scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  {%- if s.show_orbs -%}{% render 'orbs' %}{%- endif -%}
  <div class="container">
    <header class="editorial__head">
      {%- if s.heading != blank or s.heading_outline != blank -%}
        <h2 class="editorial__title" data-reveal>
          {{- s.heading | escape | newline_to_br -}}
          {%- if s.heading_outline != blank %} <span class="t-outline">{{ s.heading_outline | escape }}</span>{% endif -%}
        </h2>
      {%- endif -%}
      {%- if s.text != blank or s.link_label != blank -%}
        <div class="editorial__aside" data-reveal style="--reveal-delay: 120ms">
          {%- if s.text != blank -%}<div class="rte">{{ s.text }}</div>{%- endif -%}
          {%- if s.link_label != blank -%}<a class="arrow-link" href="{{ url }}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>{%- endif -%}
        </div>
      {%- endif -%}
    </header>
    {%- if section.blocks.size > 0 -%}
      <ul class="editorial__grid list-reset" role="list" data-count="{{ section.blocks.size }}">
        {%- for block in section.blocks -%}
          {%- liquid
            assign shot_url = block.settings.link
            if shot_url == blank
              assign shot_url = url
            endif
          -%}
          <li class="editorial__item" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 120 }}ms" {{ block.shopify_attributes }}>
            <a class="shot" href="{{ shot_url }}"{% if block.settings.label == blank %} aria-label="{{ s.link_label | default: s.heading | escape }}"{% endif %}>
              <div class="shot__media">
                {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: block.settings.alt, sizes: '(min-width: 750px) 33vw, 100vw', ratio: '4 / 5' %}
                {% render 'view-tag' %}
              </div>
              {%- if block.settings.label != blank -%}<p class="shot__caption t-label">{{ block.settings.label | escape }}</p>{%- endif -%}
            </a>
          </li>
        {%- endfor -%}
      </ul>
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Editorial wall",
    "tag": "div",
    "class": "section-editorial",
    "max_blocks": 4,
    "settings": [
        {"type": "textarea", "id": "heading", "label": "Heading", "default": "Beyond", "info": "Line breaks are kept."},
        {"type": "text", "id": "heading_outline", "label": "End of the heading, drawn in outline", "default": "performance."},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "link_label", "label": "Link label", "default": "View the lookbook"},
        {"type": "url", "id": "link", "label": "Link", "info": "Used by the photographs too, unless one has its own link."},
        scheme("carbon"),
        {"type": "checkbox", "id": "show_orbs", "label": "Soft glows in the background", "default": False},
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "photograph", "name": "Photograph",
        "settings": [
            {"type": "image_picker", "id": "image", "label": "Photograph"},
            starter(),
            caption(),
            {"type": "text", "id": "alt", "label": "Description for screen readers"},
            {"type": "text", "id": "label", "label": "Caption"},
            {"type": "url", "id": "link", "label": "Link"}
        ]
    }],
    "presets": [{"name": "Editorial wall", "blocks": [{"type": "photograph"}, {"type": "photograph"}, {"type": "photograph"}]}]
})
print('system sections written')
