import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

PROVISIONAL = {"type": "checkbox", "id": "provisional", "label": "Mark as provisional text", "default": False,
               "info": "Shows a small dashed label in the theme editor, so the team knows this text still has to be written. Visitors do not see it."}

# ---------------------------------------------------------------- PAGE HERO
write(S + 'page-hero.liquid', r'''
{%- liquid
  assign s = section.settings
  assign has_image = false
  if s.image != blank or s.starter != 'none'
    assign has_image = true
  endif
  assign overlay = s.overlay | divided_by: 100.0
  assign overlay_header = false
  if s.overlay_header
    if has_image or s.color_scheme == 'carbon' or s.color_scheme == 'burgundy'
      assign overlay_header = true
    endif
  endif
-%}
<section class="page-hero scheme-{{ s.color_scheme }}{% if has_image %} page-hero--image{% endif %}"{% if overlay_header %} data-overlay-header{% endif %} style="--overlay: {{ overlay }}">
  {%- if has_image -%}
    <div class="page-hero__media">{% render 'media', image: s.image, starter: s.starter, caption: s.caption, alt: '', sizes: '100vw', loading: 'eager', priority: true %}</div>
  {%- endif -%}
  <div class="container page-hero__inner">
    {%- if s.kicker != blank -%}<p class="page-hero__kicker t-label" data-reveal>{{ s.kicker | escape }}</p>{%- endif -%}
    <h1 class="page-hero__title" data-reveal style="--reveal-delay: 100ms">{{ s.title | default: page.title }}</h1>
    {%- if s.intro != blank -%}<div class="page-hero__intro t-lead" data-reveal style="--reveal-delay: 220ms">{{ s.intro }}</div>{%- endif -%}
  </div>
</section>
''', {
    "name": "Page heading",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "inline_richtext", "id": "title", "label": "Title", "info": "Use italics for one word to give it emphasis. Empty: page title."},
        {"type": "richtext", "id": "intro", "label": "Introduction"},
        {"type": "image_picker", "id": "image", "label": "Background photograph"},
        starter("none"),
        caption("caption"),
        {"type": "range", "id": "overlay", "label": "Photograph dimming", "min": 0, "max": 70, "step": 5, "unit": "%", "default": 35},
        {"type": "checkbox", "id": "overlay_header", "label": "Transparent header over the photograph", "default": True},
        scheme("ivory")
    ],
    "presets": [{"name": "Page heading"}]
})

# ---------------------------------------------------------------- IMAGE WITH TEXT
write(S + 'image-with-text.liquid', r'''
{%- liquid
  assign s = section.settings
  assign ratio = '4 / 5'
  case s.ratio
    when 'square'
      assign ratio = '1 / 1'
    when 'landscape'
      assign ratio = '4 / 3'
  endcase
  assign img_sizes = '(min-width: 990px) 50vw, 100vw'
  if s.size == 'small'
    assign img_sizes = '(min-width: 990px) 33vw, 100vw'
  endif
-%}
<section class="iwt scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}{% if s.reverse %} iwt--reverse{% endif %}{% if s.size == 'small' %} iwt--small{% endif %}">
  <div class="container iwt__grid">
    <figure class="iwt__media" data-reveal="mask" style="--ratio: {{ ratio }}">
      {% render 'media', image: s.image, starter: s.starter, caption: s.caption, alt: s.image_caption, sizes: img_sizes %}
      {%- if s.image_caption != blank -%}<figcaption class="iwt__caption t-label">{{ s.image_caption | escape }}</figcaption>{%- endif -%}
    </figure>
    <div class="iwt__text" data-reveal style="--reveal-delay: 120ms">
      {%- if s.provisional and request.design_mode -%}<span class="provisional-note">{{ 'general.placeholder.provisional' | t }}</span>{%- endif -%}
      {%- if s.kicker != blank -%}<p class="t-kicker t-label t-soft">{{ s.kicker | escape }}</p>{%- endif -%}
      {%- if s.heading != blank -%}<h2 class="iwt__title t-h2">{{ s.heading }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="rte">{% render 'team-notes', html: s.text %}</div>{%- endif -%}
      {%- if s.button_label != blank -%}<a class="link" href="{{ s.button_link | default: routes.root_url }}">{{ s.button_label | escape }}{% render 'icon', name: 'arrow' %}</a>{%- endif -%}
    </div>
  </div>
</section>
''', {
    "name": "Image with text",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "inline_richtext", "id": "heading", "label": "Heading", "default": "Image with text"},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>Pair a photograph with a few words.</p>"},
        {"type": "text", "id": "button_label", "label": "Link label"},
        {"type": "url", "id": "button_link", "label": "Link"},
        PROVISIONAL,
        {"type": "header", "content": "Photograph"},
        {"type": "image_picker", "id": "image", "label": "Image"},
        starter("none"),
        caption("caption", "Editorial photograph"),
        {"type": "text", "id": "image_caption", "label": "Caption under the photograph"},
        {"type": "select", "id": "ratio", "label": "Shape", "options": [{"value": "portrait", "label": "Portrait"}, {"value": "square", "label": "Square"}, {"value": "landscape", "label": "Landscape"}], "default": "portrait"},
        {"type": "select", "id": "size", "label": "Size", "options": [{"value": "large", "label": "Large"}, {"value": "small", "label": "Small"}], "default": "large"},
        {"type": "checkbox", "id": "reverse", "label": "Photograph on the right", "default": False},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "presets": [{"name": "Image with text"}]
})

# ---------------------------------------------------------------- QUOTE
write(S + 'quote.liquid', r'''
{%- assign s = section.settings -%}
<section class="quote scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container">
    <figure data-reveal>
      <span class="quote__mark">{% render 'icon', name: 'quote' %}</span>
      <blockquote class="quote__text">{{ s.text | escape | newline_to_br }}</blockquote>
      {%- if s.cite != blank -%}<figcaption class="quote__cite t-label">{{ s.cite | escape }}</figcaption>{%- endif -%}
    </figure>
  </div>
</section>
''', {
    "name": "Quote",
    "tag": "div",
    "settings": [
        {"type": "textarea", "id": "text", "label": "Quote", "default": "What is not shown is mastered."},
        {"type": "text", "id": "cite", "label": "Attribution"},
        scheme("carbon"),
        *padding("l", "l")
    ],
    "presets": [{"name": "Quote"}]
})

# ---------------------------------------------------------------- RICH TEXT
write(S + 'rich-text.liquid', r'''
{%- assign s = section.settings -%}
<section class="rich-text rich-text--{{ s.alignment }} scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container container--{{ s.width }}">
    <div class="rich-text__inner" data-reveal>
      {%- if s.provisional and request.design_mode -%}<span class="provisional-note">{{ 'general.placeholder.provisional' | t }}</span>{%- endif -%}
      {%- if s.kicker != blank -%}<p class="t-kicker t-label t-soft">{{ s.kicker | escape }}</p>{%- endif -%}
      {%- if s.heading != blank -%}<h2 class="t-h2">{{ s.heading }}</h2>{%- endif -%}
      {%- if s.lead != blank -%}<p class="rich-text__lead">{{ s.lead | escape | newline_to_br }}</p>{%- endif -%}
      {%- if s.text != blank -%}<div class="rte">{% render 'team-notes', html: s.text %}</div>{%- endif -%}
      {%- if s.button_label != blank -%}<a class="btn btn--{{ s.button_style }}" href="{{ s.button_link | default: routes.root_url }}">{{ s.button_label | escape }}</a>{%- endif -%}
    </div>
  </div>
</section>
''', {
    "name": "Rich text",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "inline_richtext", "id": "heading", "label": "Heading"},
        {"type": "textarea", "id": "lead", "label": "Large text"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "button_label", "label": "Button label"},
        {"type": "url", "id": "button_link", "label": "Button link"},
        {"type": "select", "id": "button_style", "label": "Button style", "options": [{"value": "primary", "label": "Filled"}, {"value": "outline", "label": "Outline"}], "default": "outline"},
        {"type": "select", "id": "alignment", "label": "Alignment", "options": [{"value": "start", "label": "Left"}, {"value": "center", "label": "Centre"}], "default": "start"},
        {"type": "select", "id": "width", "label": "Width", "options": [{"value": "text", "label": "Reading width"}, {"value": "narrow", "label": "Narrow"}], "default": "text"},
        PROVISIONAL,
        scheme("ivory"),
        *padding("l", "l")
    ],
    "presets": [{"name": "Rich text"}]
})

# ---------------------------------------------------------------- FAQ
write(S + 'faq.liquid', r'''
{%- assign s = section.settings -%}
<section class="faq scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"{% if s.anchor != blank %} id="{{ s.anchor | handleize }}"{% endif %}>
  <div class="container faq__grid">
    <div class="faq__head" data-reveal>
      {%- if s.kicker != blank -%}<p class="sec-head__kicker" style="margin-bottom: 12px">{{ s.kicker | escape }}</p>{%- endif -%}
      {%- if s.heading != blank -%}<h2 class="t-h2">{{ s.heading | escape }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="rte" style="margin-top: 20px">{% render 'safe-rte', html: s.text %}</div>{%- endif -%}
    </div>
    <div class="faq__list accordion accordion--faq" data-reveal style="--reveal-delay: 120ms">
      {%- for block in section.blocks -%}
        {%- liquid
          assign answer_text = block.settings.answer | strip_html | strip
          assign answer_first = answer_text | slice: 0, 1
          if answer_first == '['
            unless request.design_mode
              continue
            endunless
          endif
        -%}
        <details class="accordion__item" {{ block.shopify_attributes }}>
          <summary class="accordion__summary">{{ block.settings.question | escape }}<span class="accordion__icon"></span></summary>
          <div class="accordion__content rte">{% render 'safe-rte', html: block.settings.answer %}</div>
        </details>
      {%- endfor -%}
    </div>
  </div>
</section>
''', {
    "name": "Questions",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small line above"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "Questions"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "anchor", "label": "Anchor name", "info": "Lets a link jump to this section. With the name faq, the link is #faq."},
        scheme("ivory"),
        *padding("m", "l")
    ],
    "blocks": [{"type": "question", "name": "Question", "settings": [
        {"type": "text", "id": "question", "label": "Question", "default": "How do I choose my size?"},
        {"type": "richtext", "id": "answer", "label": "Answer", "default": "<p>Answer.</p>"}]}],
    "presets": [{"name": "Questions", "blocks": [{"type": "question"}]}]
})

# ---------------------------------------------------------------- CONTACT
write(S + 'contact-form.liquid', r'''
{%- assign s = section.settings -%}
<section class="scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container faq__grid">
    <div class="faq__head">
      {%- if s.heading != blank -%}<h2 class="t-h2">{{ s.heading | escape }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="rte" style="margin-top: 20px">{% render 'safe-rte', html: s.text %}</div>{%- endif -%}
    </div>
    <div class="faq__list">
      {%- form 'contact', id: 'ContactForm' -%}
        {%- if form.posted_successfully? -%}
          <p class="newsletter__success" role="status" style="justify-content: flex-start">{% render 'icon', name: 'check' %}{{ 'contact.success' | t }}</p>
        {%- else -%}
          {%- if form.errors -%}<div class="form-message form-message--error" role="alert" style="margin-bottom: 20px">{{ form.errors | default_errors }}</div>{%- endif -%}
          <div class="field"><label class="field__label t-small" for="ContactName">{{ 'contact.name' | t }}</label><input class="input" id="ContactName" name="contact[name]" autocomplete="name" value="{{ form.name }}"></div>
          <div class="field"><label class="field__label t-small" for="ContactEmail">{{ 'contact.email' | t }} *</label><input class="input" id="ContactEmail" type="email" name="contact[email]" autocomplete="email" required value="{{ form.email }}"></div>
          <div class="field"><label class="field__label t-small" for="ContactPhone">{{ 'contact.phone' | t }}</label><input class="input" id="ContactPhone" type="tel" name="contact[phone]" autocomplete="tel" value="{{ form.phone }}"></div>
          <div class="field"><label class="field__label t-small" for="ContactOrder">{{ 'contact.order' | t }}</label><input class="input" id="ContactOrder" name="contact[order]" value="{{ form.order }}"></div>
          <div class="field"><label class="field__label t-small" for="ContactBody">{{ 'contact.message' | t }} *</label><textarea class="textarea" id="ContactBody" name="contact[body]" required>{{ form.body }}</textarea></div>
          <button type="submit" class="btn btn--primary btn--tall" style="margin-top: 28px">{{ 'contact.send' | t }}</button>
        {%- endif -%}
      {%- endform -%}
    </div>
  </div>
</section>
''', {
    "name": "Contact form",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "heading", "label": "Heading", "default": "Write to us"},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>Sizing, an order, a question about the brand: we answer every message.</p>"},
        scheme("ivory"),
        *padding("m", "l")
    ],
    "presets": [{"name": "Contact form"}]
})

# ---------------------------------------------------------------- MAIN PAGE
write(S + 'main-page.liquid', r'''
{%- assign s = section.settings -%}
<section class="scheme-{{ s.color_scheme }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container container--{{ s.width }}">
    {%- if s.show_title -%}<header class="page-head"><h1 class="page-head__title" data-reveal>{{ page.title | escape }}</h1></header>{%- endif -%}
    <div class="rte" style="max-width: none">{{ page.content }}</div>
  </div>
</section>
''', {
    "name": "Page content",
    "tag": "div",
    "settings": [
        {"type": "checkbox", "id": "show_title", "label": "Show page title", "default": True},
        {"type": "select", "id": "width", "label": "Width", "options": [{"value": "text", "label": "Reading width"}, {"value": "narrow", "label": "Narrow"}], "default": "text"},
        scheme("ivory"),
        {"type": "select", "id": "padding_bottom", "label": "Bottom spacing", "options": [{"value": "m", "label": "Medium"}, {"value": "l", "label": "Large"}], "default": "l"}
    ]
})
print('page sections written')
