import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# ---------------------------------------------------------------- LOOKBOOK
write(S + 'lookbook.liquid', r'''
{%- comment -%}
  A wall of photographs, walked along sideways.
  On phones, and for visitors who ask for less motion, it is a strip to swipe.
  On larger screens the page holds still while the wall travels with the scroll (assets/hide.js).
  Captions say what the photograph shows, and nothing about the piece that has not been confirmed.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign numerals = '01,02,03,04,05,06,07,08,09,10,11,12,13,14,15,16,17,18,19,20' | split: ','
  assign label = s.heading
  if label == blank
    assign label = 'general.house.lookbook' | t
  endif
  assign has_closing = false
  if s.closing_heading != blank or s.closing_button_label != blank
    assign has_closing = true
  endif
-%}
{%- if section.blocks.size > 0 -%}
  <section class="lookbook scheme-{{ s.color_scheme }}" data-lookbook aria-label="{{ label | escape }}">
    <div class="lookbook__pin">
      <div class="lookbook__head container">
        {%- if s.heading != blank -%}<h2 class="lookbook__title t-label">{{ s.heading | escape }}</h2>{%- endif -%}
        <div class="lookbook__progress" aria-hidden="true">
          <span class="lookbook__count"><span data-lookbook-current>1</span> / {{ section.blocks.size }}</span>
          <span class="lookbook__bar"><span data-lookbook-bar></span></span>
        </div>
      </div>
      <ul class="lookbook__track list-reset" role="list" data-lookbook-track>
        {%- for block in section.blocks -%}
          {%- liquid
            assign b = block.settings
            case b.shape
              when 'square'
                assign ratio = '1 / 1'
              when 'wide'
                assign ratio = '3 / 2'
              else
                assign ratio = '4 / 5'
            endcase
            assign load = 'lazy'
            if forloop.index <= 2
              assign load = 'eager'
            endif
          -%}
          <li class="lookbook__plate lookbook__plate--{{ b.shape }}" data-lookbook-plate {{ block.shopify_attributes }}>
            <figure class="lookbook__figure">
              {% render 'media', image: b.image, starter: b.starter, alt: b.alt, caption: b.brief, ratio: ratio, loading: load, sizes: '(min-width: 990px) 44vw, 82vw' %}
              <figcaption class="lookbook__caption">
                <span class="lookbook__numeral" aria-hidden="true">{{ numerals[forloop.index0] }}</span>
                {%- if b.caption != blank -%}<span>{{ b.caption | escape }}</span>{%- endif -%}
              </figcaption>
            </figure>
          </li>
        {%- endfor -%}
        {%- if has_closing -%}
          <li class="lookbook__plate lookbook__plate--closing" data-lookbook-plate>
            <div class="lookbook__closing">
              {%- if s.closing_heading != blank -%}<p class="lookbook__closing-title t-h2">{{ s.closing_heading | escape }}</p>{%- endif -%}
              {%- if s.closing_text != blank -%}<div class="rte">{{ s.closing_text }}</div>{%- endif -%}
              {%- if s.closing_button_label != blank -%}
                <a class="btn btn--primary" href="{{ s.closing_button_link | default: routes.all_products_collection_url }}">{{ s.closing_button_label | escape }}</a>
              {%- endif -%}
            </div>
          </li>
        {%- endif -%}
      </ul>
    </div>
  </section>
{%- endif -%}
''', {
    "name": "Lookbook",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "heading", "label": "Small heading", "default": "The lookbook"},
        scheme("carbon"),
        {"type": "header", "content": "Closing card", "info": "The last stop on the wall: a few words and a button."},
        {"type": "text", "id": "closing_heading", "label": "Heading", "default": "The collection."},
        {"type": "richtext", "id": "closing_text", "label": "Text"},
        {"type": "text", "id": "closing_button_label", "label": "Button label", "default": "Discover the collection"},
        {"type": "url", "id": "closing_button_link", "label": "Button link"}
    ],
    "blocks": [
        {
            "type": "plate",
            "name": "Photograph",
            "settings": [
                {"type": "image_picker", "id": "image", "label": "Photograph"},
                starter("none"),
                caption("brief"),
                {"type": "select", "id": "shape", "label": "Shape", "options": [
                    {"value": "tall", "label": "Tall (4:5)"},
                    {"value": "square", "label": "Square"},
                    {"value": "wide", "label": "Wide (3:2)"}
                ], "default": "tall"},
                {"type": "text", "id": "caption", "label": "Caption",
                 "info": "Say what the photograph shows. Nothing about materials or making that has not been confirmed."},
                {"type": "text", "id": "alt", "label": "Description for screen readers"}
            ]
        }
    ],
    "max_blocks": 20,
    "presets": [{"name": "Lookbook", "blocks": [{"type": "plate"}, {"type": "plate"}, {"type": "plate"}]}]
})

# ---------------------------------------------------------------- FILM WITH WORDS
write(S + 'film-words.liquid', r'''
{%- comment -%}
  A few words beside a short silent film. The film behaves as in the Film section:
  it plays without sound while it is on screen, can be paused, and stays still for visitors who ask for less motion.
{%- endcomment -%}
{%- liquid
  assign s = section.settings
  assign has_film = false
  if s.video != blank or s.starter_film
    assign has_film = true
  endif
-%}
<section class="film-words{% if s.monochrome %} film--mono{% endif %} scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container film-words__layout{% if s.film_side == 'left' %} film-words__layout--flip{% endif %}{% unless has_film %} film-words__layout--alone{% endunless %}">
    <div class="film-words__text" data-reveal>
      {%- if s.kicker != blank -%}<p class="t-kicker t-label t-soft">{{ s.kicker | escape }}</p>{%- endif -%}
      {%- if s.heading != blank -%}<h2 class="film-words__heading t-h2">{{ s.heading }}</h2>{%- endif -%}
      {%- if s.text != blank -%}<div class="rte">{{ s.text }}</div>{%- endif -%}
      {%- if s.link_label != blank and s.link_url != blank -%}
        <a class="link" href="{{ s.link_url }}">{{ s.link_label | escape }}{% render 'icon', name: 'arrow' %}</a>
      {%- endif -%}
    </div>
    {%- if has_film -%}
      <figure class="film__figure film-words__figure" data-film data-reveal="mask">
        <div class="film__frame">
          {%- if s.video != blank -%}
            {{ s.video | video_tag: image_size: '1600x', loop: true, muted: true, controls: false }}
          {%- else -%}
            <video muted loop playsinline preload="none" width="1024" height="576" poster="{{ 'hide-founder-film.jpg' | asset_url }}" src="{{ 'hide-founder-film.mp4' | asset_url }}"></video>
          {%- endif -%}
          <button type="button" class="film__toggle" data-film-toggle data-label-play="{{ 'general.accessibility.play_film' | t | escape }}" data-label-pause="{{ 'general.accessibility.pause_film' | t | escape }}" aria-label="{{ 'general.accessibility.play_film' | t | escape }}">
            <svg class="film__icon film__icon--play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 5.5v13l10.5-6.5z"/></svg>
            <svg class="film__icon film__icon--pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z"/></svg>
          </button>
        </div>
        {%- if s.caption != blank -%}<figcaption class="film__caption t-label">{{ s.caption | escape }}</figcaption>{%- endif -%}
      </figure>
    {%- endif -%}
  </div>
</section>
''', {
    "name": "Film with words",
    "tag": "div",
    "settings": [
        {"type": "text", "id": "kicker", "label": "Small heading"},
        {"type": "inline_richtext", "id": "heading", "label": "Heading"},
        {"type": "richtext", "id": "text", "label": "Text"},
        {"type": "text", "id": "link_label", "label": "Link label"},
        {"type": "url", "id": "link_url", "label": "Link"},
        {"type": "header", "content": "Film"},
        {"type": "video", "id": "video", "label": "Film",
         "info": "A short film without sound works best: it plays silently, in a loop, while it is on screen."},
        {"type": "checkbox", "id": "starter_film", "label": "Use the film bundled with the theme", "default": True,
         "info": "Shown until a film is chosen above. Untick it to show the words alone."},
        {"type": "checkbox", "id": "monochrome", "label": "Show the film in black and white", "default": True},
        {"type": "text", "id": "caption", "label": "Caption"},
        {"type": "select", "id": "film_side", "label": "Film on computer", "options": [
            {"value": "right", "label": "On the right"}, {"value": "left", "label": "On the left"}], "default": "right",
         "info": "On mobile the film comes first."},
        scheme("carbon"),
    ] + padding("l", "l"),
    "presets": [{"name": "Film with words"}]
})
print('lookbook sections written')
