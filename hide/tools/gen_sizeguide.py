import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# Size guide: the size table kept in the theme settings, with a few steps on how to read it.
write(S + 'size-guide.liquid', r'''
{%- assign s = section.settings -%}
<section class="size-guide scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container container--narrow">
    {%- if s.heading != blank -%}
      <div class="section-head" data-reveal><h2 class="t-h2 section-head__title">{{ s.heading | escape }}</h2></div>
    {%- endif -%}
    {%- if s.text != blank -%}
      <div class="size-guide__intro rte" data-reveal>{{ s.text }}</div>
    {%- endif -%}
    <div class="size-guide__chart" data-reveal>{% render 'size-chart' %}</div>
    {%- if section.blocks.size > 0 -%}
      <ol class="size-guide__steps list-reset" role="list">
        {%- for block in section.blocks -%}
          <li class="size-guide__step" data-reveal style="--reveal-delay: {{ forloop.index0 | times: 100 }}ms" {{ block.shopify_attributes }}>
            <span class="size-guide__num t-label" aria-hidden="true">0{{ forloop.index }}</span>
            {%- if block.settings.title != blank -%}<h3 class="size-guide__title t-h4">{{ block.settings.title | escape }}</h3>{%- endif -%}
            {%- if block.settings.text != blank -%}<div class="size-guide__text rte">{{ block.settings.text }}</div>{%- endif -%}
          </li>
        {%- endfor -%}
      </ol>
    {%- endif -%}
    {%- if s.button_label != blank -%}
      <p class="size-guide__cta" data-reveal><a class="btn btn--outline" href="{% render 'safe-url', url: s.button_link, fallback: routes.root_url %}">{{ s.button_label | escape }}</a></p>
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Size guide",
    "tag": "div",
    "class": "section-size-guide",
    "max_blocks": 6,
    "settings": [
        {"type": "paragraph", "content": "Shows the size table kept in Theme settings > Size guide. Edit the sizes there: the product page uses the same table."},
        {"type": "text", "id": "heading", "label": "Heading"},
        {"type": "richtext", "id": "text", "label": "Introduction"},
        {"type": "text", "id": "button_label", "label": "Button label", "default": "Write to us"},
        {"type": "url", "id": "button_link", "label": "Button link"},
        scheme("ivory"),
        *padding("none", "l")
    ],
    "blocks": [{
        "type": "step", "name": "Step",
        "settings": [
            {"type": "text", "id": "title", "label": "Heading"},
            {"type": "richtext", "id": "text", "label": "Text"}
        ]
    }],
    "presets": [{"name": "Size guide", "blocks": [{"type": "step"}, {"type": "step"}, {"type": "step"}]}]
})
print('size guide written')
