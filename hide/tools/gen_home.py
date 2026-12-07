import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# ------------------------------------------------------------------ HERO
write(S + 'hero.liquid', r'''
{%- comment -%}
  One full screen. On a phone the photograph fills it and the words sit over its foot.
  On a computer, in the split layout, the photograph takes the right-hand side and the headline runs across onto it.
  In the emblem layout a film fills the screen and the emblem turns over it, large and white, with one line beneath.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign overlay = s.overlay | divided_by: 100.0
  assign dark = false
  if s.color_scheme == 'carbon' or s.color_scheme == 'burgundy' or s.layout == 'emblem'
    assign dark = true
  endif
  assign overlay_header = s.overlay_header
  if s.layout != 'full' and dark == false
    assign overlay_header = false
  endif
  assign has_film = false
  if s.starter_film and s.video == blank and s.layout != 'text'
    assign has_film = true
  endif
-%}
<section class="hero hero--{{ s.layout }} hero--h-{{ s.height }}{% if s.reverse %} hero--reverse{% endif %} hero--content-{{ s.alignment }} scheme-{{ s.color_scheme }}"
  {%- if overlay_header %} data-overlay-header{% endif %}{% if has_film %} data-film{% endif %} style="--overlay: {{ overlay }}">
  {%- unless s.layout == 'text' -%}
  <div class="hero__media">
    {%- if s.video != blank -%}
      <div class="media media--fill">
        {{ s.video | video_tag: autoplay: true, loop: true, muted: true, playsinline: true, controls: false, preload: 'metadata', image_size: '1920x' }}
      </div>
    {%- elsif s.starter_film -%}
      <div class="media media--fill hero__film">
        {%- if s.starter_film_name == 'kimono' -%}
          <video muted loop playsinline preload="metadata" width="580" height="724" poster="{{ 'hide-kimono-turn.jpg' | asset_url }}" src="{{ 'hide-kimono-turn.mp4' | asset_url }}" aria-hidden="true" tabindex="-1"></video>
        {%- else -%}
          <video muted loop playsinline preload="metadata" width="854" height="480" poster="{{ 'hide-hero-bag.jpg' | asset_url }}" src="{{ 'hide-hero-bag.mp4' | asset_url }}" aria-hidden="true" tabindex="-1"></video>
        {%- endif -%}
      </div>
    {%- elsif s.image_mobile != blank -%}
      {% render 'media', image: s.image_mobile, alt: s.image_mobile.alt, class: 'media--fill hero__img--mobile', sizes: '100vw', loading: 'eager', priority: true %}
      {% render 'media', image: s.image, starter: s.starter, caption: s.caption, class: 'media--fill hero__img--desktop', sizes: '(min-width: 990px) 60vw, 100vw', loading: 'eager', priority: true %}
    {%- else -%}
      {%- assign hero_sizes = '100vw' -%}
      {%- if s.layout == 'split' -%}{%- assign hero_sizes = '(min-width: 990px) 60vw, 100vw' -%}{%- endif -%}
      {% render 'media', image: s.image, starter: s.starter, caption: s.caption, class: 'media--fill', sizes: hero_sizes, loading: 'eager', priority: true %}
    {%- endif -%}
  </div>
  {%- endunless -%}

  <div class="hero__content">
    {%- if s.eyebrow != blank and s.layout != 'emblem' -%}
      <p class="hero__eyebrow t-label" data-reveal="fade" style="--reveal-delay: 60ms">{{ s.eyebrow | escape }}</p>
    {%- endif -%}
    <h1 class="hero__heading">
      {%- if s.layout == 'emblem' -%}
        <span class="hero__emblem logo-film" data-logo-film data-reveal="fade">
          {% render 'emblem', class: 'logo-film__still' %}
          <canvas class="logo-film__canvas" width="720" height="720" aria-hidden="true"></canvas>
          <video class="logo-film__video" muted loop playsinline preload="auto" crossorigin="anonymous" tabindex="-1" aria-hidden="true" width="720" height="720" src="{{ 'hide-emblem-turn.mp4' | asset_url }}"></video>
        </span>
        <span class="visually-hidden">{{ shop.name }}{% if s.heading != blank %} &mdash; {% endif %}</span>
        {%- if s.heading != blank -%}
          <span class="hero__line" data-reveal style="--reveal-delay: 260ms">{{ s.heading | escape | newline_to_br }}</span>
        {%- endif -%}
      {%- else -%}
        {%- if s.show_wordmark -%}
          <span class="hero__wordmark" data-reveal="fade">{% render 'logo', layout: 'wordmark' %}</span>
          <span class="visually-hidden">{{ shop.name }} &mdash; </span>
        {%- endif -%}
        {%- if s.heading != blank -%}
          <span class="hero__title" data-reveal style="--reveal-delay: 120ms">{{ s.heading | escape | newline_to_br }}</span>
        {%- endif -%}
      {%- endif -%}
    </h1>
    {%- if s.subheading != blank -%}
      <p class="hero__sub t-lead" data-reveal style="--reveal-delay: 240ms">{{ s.subheading | escape }}</p>
    {%- endif -%}
    {%- if s.button_1_label != blank or s.button_2_label != blank -%}
      <div class="hero__actions" data-reveal style="--reveal-delay: 360ms">
        {%- if s.button_1_label != blank -%}
          <a class="btn btn--primary" href="{{ s.button_1_link | default: routes.all_products_collection_url }}">{{ s.button_1_label | escape }}{% render 'icon', name: 'arrow' %}</a>
        {%- endif -%}
        {%- if s.button_2_label != blank -%}
          <a class="btn btn--outline" href="{{ s.button_2_link | default: routes.root_url }}">{{ s.button_2_label | escape }}</a>
        {%- endif -%}
      </div>
    {%- endif -%}
  </div>
  {%- if has_film -%}
    <button type="button" class="film__toggle hero__film-toggle" data-film-toggle data-label-play="{{ 'general.accessibility.play_film' | t | escape }}" data-label-pause="{{ 'general.accessibility.pause_film' | t | escape }}" aria-label="{{ 'general.accessibility.play_film' | t | escape }}">
      <svg class="film__icon film__icon--play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 5.5v13l10.5-6.5z"/></svg>
      <svg class="film__icon film__icon--pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>
    </button>
  {%- endif -%}
  {%- if s.layout == 'emblem' -%}
    {%- if s.show_scroll -%}
      <a class="hero__down" href="#after-{{ section.id }}">{% render 'icon', name: 'arrow' %}<span class="visually-hidden">{{ 'general.hero.scroll' | t }}</span></a>
      <span class="hero__after" id="after-{{ section.id }}"></span>
    {%- endif -%}
  {%- elsif s.note != blank or s.show_scroll -%}
    <div class="hero__foot t-label">
      <span>{{ s.note | escape }}</span>
      {%- if s.show_scroll -%}<span class="hero__foot-scroll" aria-hidden="true">{{ 'general.hero.scroll' | t }}</span>{%- endif -%}
    </div>
  {%- endif -%}
</section>
''', {
    "name": "Hero",
    "tag": "div",
    "class": "section-hero",
    "settings": [
        {"type": "select", "id": "layout", "label": "Layout", "options": [
            {"value": "split", "label": "Editorial: photograph beside the headline"},
            {"value": "full", "label": "Full screen photograph"},
            {"value": "figure", "label": "Plain ground, product film at the side"},
            {"value": "emblem", "label": "Full-screen film, large emblem, one line"},
            {"value": "text", "label": "Words only, on a plain ground"}], "default": "split",
         "info": "On a phone the photograph always fills the screen, with the words over its foot."},
        {"type": "checkbox", "id": "reverse", "label": "Photograph on the left (editorial layout)", "default": False},
        {"type": "select", "id": "height", "label": "Height", "options": [
            {"value": "large", "label": "Full screen"}, {"value": "medium", "label": "Four fifths of the screen"}, {"value": "short", "label": "Half the screen, the next section shows"}], "default": "large"},
        {"type": "select", "id": "alignment", "label": "Text position", "options": [
            {"value": "start", "label": "Left"}, {"value": "center", "label": "Centre"}], "default": "start"},
        {"type": "header", "content": "Media"},
        {"type": "image_picker", "id": "image", "label": "Photograph"},
        {"type": "image_picker", "id": "image_mobile", "label": "Mobile photograph", "info": "Optional portrait crop for phones."},
        {"type": "video", "id": "video", "label": "Video", "info": "Replaces the photograph. Plays muted and looped."},
        {"type": "checkbox", "id": "starter_film", "label": "Play a film that ships with the theme", "default": False,
         "info": "Used until a video is chosen above. It plays in silence, stops when it leaves the screen, and can be paused."},
        {"type": "select", "id": "starter_film_name", "label": "Which film", "options": [
            {"value": "bag", "label": "The barrel bag on the mat, slow approach"},
            {"value": "kimono", "label": "The kimono turning"}], "default": "bag"},
        starter("hide-gi-back.jpg"),
        caption("caption", "The HIDE gi from behind, collar and emblem, low directional light, dark backdrop"),
        {"type": "range", "id": "overlay", "label": "Photograph dimming", "min": 0, "max": 70, "step": 5, "unit": "%", "default": 0},
        {"type": "header", "content": "Text"},
        {"type": "text", "id": "eyebrow", "label": "Small heading", "default": "HIDE"},
        {"type": "checkbox", "id": "show_wordmark", "label": "Show the HIDE wordmark", "default": False},
        {"type": "textarea", "id": "heading", "label": "Heading", "default": "Built for the disciplined", "info": "Line breaks are kept. In the emblem layout this is the one line under the emblem."},
        {"type": "text", "id": "subheading", "label": "Subheading", "default": "Equipment designed for those who demand more from themselves"},
        {"type": "text", "id": "button_1_label", "label": "First button label", "default": "Discover the collection"},
        {"type": "url", "id": "button_1_link", "label": "First button link"},
        {"type": "text", "id": "button_2_label", "label": "Second button label"},
        {"type": "url", "id": "button_2_link", "label": "Second button link"},
        {"type": "header", "content": "Foot of the screen"},
        {"type": "text", "id": "note", "label": "Note", "default": "The Signature Collection", "info": "A short line in small capitals along the foot of the hero."},
        {"type": "checkbox", "id": "show_scroll", "label": "Show the scroll cue", "default": True},
        {"type": "header", "content": "Colour"},
        scheme("carbon"),
        {"type": "checkbox", "id": "overlay_header", "label": "Transparent header over this section", "default": True,
         "info": "Applies when the hero is the first section of the page, on the full-screen layout or a dark colour scheme."}
    ],
    "presets": [{"name": "Hero"}]
})

# ------------------------------------------------------------------ FEATURED COLLECTION
write(S + 'featured-collection.liquid', r'''
{%- liquid
  assign s = section.settings
  assign collection = s.collection
-%}
<section class="featured scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container">
    <div class="section-head{% if s.heading_align == 'center' %} section-head--center{% endif %}" data-reveal>
      <div class="section-head__text">
        {%- if s.kicker != blank -%}<p class="section-head__kicker t-label">{{ s.kicker | escape }}</p>{%- endif -%}
        {%- if s.heading != blank -%}<h2 class="t-h2 section-head__title">{{ s.heading | escape }}</h2>{%- endif -%}
        {%- if s.text != blank -%}<div class="section-head__sub rte">{{ s.text }}</div>{%- endif -%}
      </div>
      {%- if s.link_label != blank and collection != blank -%}
        <a class="link" href="{{ collection.url }}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>
      {%- endif -%}
    </div>

    {%- capture sizes -%}(min-width: 1200px) calc({{ settings.page_width }}px / {{ s.columns_desktop }}), (min-width: 750px) 33vw, {% if s.columns_mobile == 1 %}100vw{% else %}50vw{% endif %}{%- endcapture -%}
    <ul class="product-grid list-reset" role="list" style="--cols-desktop: {{ s.columns_desktop }}; --cols-mobile: {{ s.columns_mobile }}">
      {%- if collection != blank and collection.products_count > 0 -%}
        {%- assign shown = 0 -%}
        {%- for product in collection.products -%}
          {%- if shown >= s.products_to_show -%}{%- break -%}{%- endif -%}
          {%- capture house -%}{% render 'house-piece', product: product %}{%- endcapture -%}
          {%- if house contains '1' -%}
            {%- liquid
              assign delay = shown | modulo: s.columns_desktop | times: 90
              assign shown = shown | plus: 1
            -%}
            <li>{% render 'product-card', product: product, sizes: sizes, reveal_delay: delay %}</li>
          {%- endif -%}
        {%- endfor -%}
      {%- else -%}
        {%- for i in (1..s.products_to_show) -%}
          <li>
            <article class="card">
              <div class="card__media media">
                <div class="placeholder"><span class="placeholder__emblem">{% render 'emblem' %}</span><p class="placeholder__caption"><strong>{{ 'general.placeholder.label' | t }}</strong>{{ 'general.placeholder.collection' | t }}</p></div>
              </div>
              <div class="card__info"><h3 class="card__title">{{ 'general.placeholder.product_title' | t }}</h3><div class="card__price">&mdash;</div></div>
            </article>
          </li>
        {%- endfor -%}
      {%- endif -%}
    </ul>

    {%- if s.button_label != blank and collection != blank -%}
      <div class="featured__foot"><a class="btn btn--outline" href="{{ collection.url }}">{{ s.button_label | escape }}</a></div>
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Featured collection",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "The Signature Collection"},
        {"type": "select", "id": "heading_align", "label": "Heading alignment", "options": [{"value": "center", "label": "Centred"}, {"value": "left", "label": "Left"}], "default": "left"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "collection", "id": "collection", "label": "Collection"},
        {"type": "range", "id": "products_to_show", "label": "Products", "min": 2, "max": 12, "step": 1, "default": 4},
        {"type": "range", "id": "columns_desktop", "label": "Columns on desktop", "min": 2, "max": 4, "step": 1, "default": 4},
        {"type": "select", "id": "columns_mobile", "label": "Columns on mobile", "options": [{"value": "1", "label": "1"}, {"value": "2", "label": "2"}], "default": "2"},
        {"type": "text", "id": "link_label", "label": "Link label (top)", "default": "View all"},
        {"type": "text", "id": "button_label", "label": "Button label (bottom)"},
        scheme("ivory"),
        *padding("m", "m")
    ],
    "presets": [{"name": "Featured collection"}]
})

# ------------------------------------------------------------------ STATEMENT
write(S + 'statement.liquid', r'''
{%- assign s = section.settings -%}
{%- liquid
  assign has_media = true
  if s.image == blank and s.starter == 'none' and s.caption == blank
    assign has_media = false
  endif
-%}
<section class="statement scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}{% if s.reverse %} statement--reverse{% endif %}{% unless has_media %} statement--wide{% endunless %}">
  <div class="container statement__grid">
    <div class="statement__text">
      {%- if s.kicker != blank -%}<p class="statement__kicker t-label" data-reveal>{{ s.kicker | escape }}</p>{%- endif -%}
      <h2 class="statement__title" data-reveal>{{ s.heading | escape | newline_to_br }}</h2>
      <div class="statement__body" data-reveal style="--reveal-delay: 150ms">
        {%- if s.text != blank -%}<div class="rte">{{ s.text }}</div>{%- endif -%}
        {%- if s.button_label != blank -%}
          <a class="link" href="{% render 'safe-url', url: s.button_link, fallback: routes.root_url %}">{{ s.button_label | escape }}{% render 'icon', name: 'arrow' %}</a>
        {%- endif -%}
      </div>
    </div>
    {%- if has_media -%}
    <figure class="statement__media" data-reveal="mask">
      {% render 'media', image: s.image, starter: s.starter, caption: s.caption, alt: s.image_caption, sizes: '(min-width: 990px) 34vw, 100vw' %}
      {%- if s.image_caption != blank -%}<figcaption class="statement__caption t-label">{{ s.image_caption | escape }}</figcaption>{%- endif -%}
    </figure>
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Brand statement",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "textarea", "id": "heading", "label": "Heading", "default": "Equipment for those who demand more from their gear", "info": "Line breaks are kept."},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>HIDE is an independent, performance-focused Jiu-Jitsu brand</p>"},
        {"type": "text", "id": "button_label", "label": "Link label", "default": "Read our philosophy"},
        {"type": "url", "id": "button_link", "label": "Link"},
        {"type": "header", "content": "Photograph"},
        {"type": "image_picker", "id": "image", "label": "Image"},
        starter("none"),
        caption("caption"),
        {"type": "text", "id": "image_caption", "label": "Caption under the photograph"},
        {"type": "checkbox", "id": "reverse", "label": "Photograph on the left", "default": False},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "presets": [{"name": "Brand statement"}]
})

# ------------------------------------------------------------------ DETAILS INDEX
write(S + 'details-index.liquid', r'''
{%- liquid
  assign show_section = true
  if section.settings.only_type != blank and product
    assign wanted_type = section.settings.only_type | downcase | strip
    assign actual_type = product.type | downcase | strip
    if wanted_type != actual_type
      assign show_section = false
    endif
  endif
-%}
{%- if show_section -%}
{%- assign s = section.settings -%}
<section class="details scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container">
    <div class="section-head" data-reveal>
      <div class="section-head__text">
        {%- if s.kicker != blank -%}<p class="section-head__kicker t-label">{{ s.kicker | escape }}</p>{%- endif -%}
        {%- if s.heading != blank -%}<h2 class="t-h2">{{ s.heading | escape }}</h2>{%- endif -%}
        {%- if s.text != blank -%}<div class="section-head__sub rte">{{ s.text }}</div>{%- endif -%}
      </div>
      {%- if s.link_label != blank -%}<a class="link" href="{% render 'safe-url', url: s.link, fallback: routes.root_url %}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>{%- endif -%}
    </div>

    <details-index class="details__layout">
      <div class="details__stage" aria-hidden="true">
        <div class="details__stage-frame">
          {%- for block in section.blocks -%}
            {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: '', class: 'details__stage-media', sizes: '(min-width: 990px) 46vw, 0px' %}
          {%- endfor -%}
        </div>
      </div>
      <ul class="details__list list-reset" role="list">
        {%- for block in section.blocks -%}
          <li class="details__item{% if forloop.first %} is-active{% endif %}" data-index="{{ forloop.index0 }}" {{ block.shopify_attributes }}>
            <div class="details__item-media">
              {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: block.settings.title, sizes: '(min-width: 990px) 0px, 78vw' %}
            </div>
            <h3 class="details__item-title">
              <button type="button" class="details__trigger" aria-expanded="{% if forloop.first %}true{% else %}false{% endif %}" aria-controls="Detail-{{ block.id }}">{{ block.settings.title | escape }}</button>
            </h3>
            <div class="details__item-body" id="Detail-{{ block.id }}">
              <div>
                {%- if block.settings.text != blank -%}<div class="details__item-text rte">{{ block.settings.text }}</div>{%- endif -%}
                {%- if block.settings.spec != blank -%}
                  {%- assign first_char = block.settings.spec | strip | slice: 0 -%}
                  {%- if first_char != '[' or request.design_mode -%}
                    <p class="details__item-spec t-small{% if first_char == '[' %} placeholder-text{% endif %}">{{ block.settings.spec | escape }}</p>
                  {%- endif -%}
                {%- endif -%}
              </div>
            </div>
          </li>
        {%- endfor -%}
      </ul>
    </details-index>
  </div>
</section>
{%- endif -%}
''', {
    "name": "Details",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "only_type", "label": "Only on products of this type", "info": "On a product page, show this section only when the product type matches, for example Kimono. Leave empty to show it everywhere."},
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "The details"},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>What you notice in the first second, and what you only understand after a hundred rounds</p>"},
        {"type": "text", "id": "link_label", "label": "Link label", "default": "Our craft"},
        {"type": "url", "id": "link", "label": "Link"},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "detail",
        "name": "Detail",
        "settings": [
            {"type": "text", "id": "title", "label": "Title", "default": "The weave"},
            {"type": "richtext", "id": "text", "label": "Text", "default": "<p>The weave decides how a gi lives on the body: how it breathes, how it resists a grip, how it falls when you stand.</p>"},
            {"type": "text", "id": "spec", "label": "Specification", "default": "[Weave and weight to be confirmed]",
             "info": "Connect a product metafield or write the confirmed value. Text in [brackets] is shown as a placeholder."},
            {"type": "image_picker", "id": "image", "label": "Image"},
            starter("none"),
            caption("caption", "Macro of the fabric, side light")
        ]
    }],
    "presets": [{"name": "Details", "blocks": [{"type": "detail"}, {"type": "detail", "settings": {"title": "The collar"}}]}]
})

# ------------------------------------------------------------------ VALUES
write(S + 'values.liquid', r'''
{%- assign s = section.settings -%}
<section class="values scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container">
    {%- if s.heading != blank or s.text != blank or s.kicker != blank -%}
      <div class="section-head" data-reveal>
        <div class="section-head__text">
          {%- if s.kicker != blank -%}<p class="section-head__kicker t-label">{{ s.kicker | escape }}</p>{%- endif -%}
          {%- if s.heading != blank -%}<h2 class="t-h2">{{ s.heading | escape }}</h2>{%- endif -%}
          {%- if s.text != blank -%}<div class="section-head__sub rte">{{ s.text }}</div>{%- endif -%}
        </div>
      </div>
    {%- endif -%}
    <ul class="values__grid list-reset" role="list" style="--count: {{ section.blocks.size | at_least: 1 }}">
      {%- for block in section.blocks -%}
        {%- assign delay = forloop.index0 | times: 110 -%}
        <li class="value" data-reveal style="--reveal-delay: {{ delay }}ms" {{ block.shopify_attributes }}>
          {%- if block.settings.image != blank or block.settings.starter != 'none' -%}
            {% render 'media', image: block.settings.image, starter: block.settings.starter, alt: block.settings.title, sizes: '(min-width: 1200px) 25vw, (min-width: 750px) 50vw, 100vw' %}
          {%- endif -%}
          <h3 class="value__title">{{ block.settings.title | escape }}</h3>
          {%- if block.settings.text != blank -%}<div class="value__text rte">{{ block.settings.text }}</div>{%- endif -%}
        </li>
      {%- endfor -%}
    </ul>
  </div>
</section>
''', {
    "name": "Values",
    "tag": "div",
    "max_blocks": 6,
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "What the work stands on"},
        {"type": "richtext", "id": "text", "label": "Text"},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "blocks": [{
        "type": "value",
        "name": "Value",
        "settings": [
            {"type": "text", "id": "title", "label": "Title", "default": "Precision"},
            {"type": "richtext", "id": "text", "label": "Text", "default": "<p>Every measurement considered. Nothing left to approximation.</p>"},
            {"type": "image_picker", "id": "image", "label": "Image (optional)"},
            starter("none")
        ]
    }],
    "presets": [{"name": "Values", "blocks": [{"type": "value"}, {"type": "value", "settings": {"title": "Craft"}}, {"type": "value", "settings": {"title": "Discipline"}}, {"type": "value", "settings": {"title": "Legacy"}}]}]
})

# ------------------------------------------------------------------ CAMPAIGN
write(S + 'campaign.liquid', r'''
{%- liquid
  assign s = section.settings
  assign overlay = s.overlay | divided_by: 100.0
  assign count = section.blocks.size | at_least: 1
  assign img_sizes = '100vw'
  if count == 2
    assign img_sizes = '(min-width: 750px) 50vw, 100vw'
  elsif count >= 3
    assign img_sizes = '(min-width: 750px) 33vw, 100vw'
  endif
-%}
<section class="campaign scheme-{{ s.color_scheme }}" style="--overlay: {{ overlay }}; --campaign-h: {% if s.height == 'large' %}100svh{% else %}82svh{% endif %};">
  <div class="campaign__images" data-count="{{ count }}">
    {%- for block in section.blocks -%}
      <div class="campaign__image" style="display: contents" {{ block.shopify_attributes }}>
        {% render 'media', image: block.settings.image, starter: block.settings.starter, caption: block.settings.caption, alt: block.settings.alt, sizes: img_sizes %}
      </div>
    {%- else -%}
      {% render 'media', caption: 'Wide campaign photograph', sizes: '100vw' %}
    {%- endfor -%}
  </div>
  <div class="campaign__content">
    <div data-reveal>
      {%- if s.heading != blank -%}<h2 class="campaign__title">{{ s.heading | escape | newline_to_br }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="campaign__text rte">{{ s.text }}</div>{%- endif -%}
      {%- if s.button_label != blank -%}<a class="btn btn--outline" href="{% render 'safe-url', url: s.button_link, fallback: routes.all_products_collection_url %}">{{ s.button_label | escape }}</a>{%- endif -%}
    </div>
  </div>
  {%- if s.caption != blank -%}<p class="campaign__caption t-label">{{ s.caption | escape }}</p>{%- endif -%}
</section>
''', {
    "name": "Campaign",
    "tag": "div",
    "max_blocks": 3,
    "settings": [
        {"type": "textarea", "id": "heading", "label": "Heading", "default": "Judged in the details"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "button_label", "label": "Button label", "default": "Discover the collection"},
        {"type": "url", "id": "button_link", "label": "Button link"},
        {"type": "text", "id": "caption", "label": "Credit or caption", "info": "Small text in the corner, e.g. photographer credit."},
        {"type": "select", "id": "height", "label": "Height", "options": [{"value": "large", "label": "Full screen"}, {"value": "medium", "label": "Four fifths of the screen"}], "default": "large"},
        {"type": "range", "id": "overlay", "label": "Photograph dimming", "min": 0, "max": 70, "step": 5, "unit": "%", "default": 30},
        scheme("carbon")
    ],
    "blocks": [{
        "type": "image",
        "name": "Photograph",
        "settings": [
            {"type": "image_picker", "id": "image", "label": "Image", "info": "One wide photograph, or two to three portrait photographs side by side."},
            starter("none"),
            caption("caption", "Wide shot, two practitioners in a traditional dojo, natural side light"),
            {"type": "text", "id": "alt", "label": "Image description (alt text)"}
        ]
    }],
    "presets": [{"name": "Campaign", "blocks": [{"type": "image"}]}]
})

# ------------------------------------------------------------------ NEWSLETTER
write(S + 'newsletter.liquid', r'''
{%- assign s = section.settings -%}
<section class="newsletter{% if s.size == 'large' %} newsletter--large{% endif %} scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  {%- if s.size == 'large' and s.show_orbs -%}{% render 'orbs' %}{%- endif -%}
  <div class="container">
    <div class="newsletter__inner" data-reveal>
      {%- if s.show_emblem -%}<span class="newsletter__emblem">{% render 'emblem' %}</span>{%- endif -%}
      {%- if s.heading != blank -%}<h2 class="newsletter__title">{{ s.heading | escape }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="newsletter__text rte">{{ s.text }}</div>{%- endif -%}
      {%- assign form_id = 'Newsletter-' | append: section.id -%}
      {% render 'newsletter-form', form_id: form_id %}
      {%- if s.legal != blank -%}<div class="newsletter__legal rte">{% render 'safe-rte', html: s.legal %}</div>{%- endif -%}
    </div>
  </div>
</section>
''', {
    "name": "Newsletter",
    "tag": "div",
    "settings": [
        {"type": "select", "id": "size", "label": "Size", "options": [
            {"value": "regular", "label": "Regular"}, {"value": "large", "label": "Large: a very big heading, to close a page"}], "default": "regular"},
        {"type": "checkbox", "id": "show_orbs", "label": "Soft glows in the background (large size)", "default": True},
        {"type": "checkbox", "id": "show_emblem", "label": "Show the emblem (regular size)", "default": True},
        {"type": "text", "id": "heading", "label": "Heading", "default": "Stay close to the work"},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>New equipment and releases, sent to the list first</p>"},
        {"type": "richtext", "id": "legal", "label": "Consent text", "default": "<p>You can unsubscribe at any time. See our privacy policy.</p>"},
        scheme("ivory"),
        *padding("l", "l")
    ],
    "presets": [{"name": "Newsletter"}]
})
print('home sections written')
