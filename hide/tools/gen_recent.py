import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

# Recently viewed: pieces this visitor opened before, kept in their own browser.
write(S + 'recently-viewed.liquid', r'''
{%- liquid
  assign s = section.settings
  assign recent_heading = s.heading
  if recent_heading == blank
    assign recent_heading = 'products.recently_viewed' | t
  endif
-%}
<section class="recent scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}" data-recently-viewed data-limit="{{ s.limit }}" hidden>
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="t-h2 section-head__title">{{ recent_heading | escape }}</h2>
    </div>
    <ul class="recent__list list-reset" role="list" data-recent-list></ul>
    <template data-recent-placeholder>{% render 'emblem' %}</template>
  </div>
</section>
''', {
    "name": "Recently viewed",
    "tag": "div",
    "class": "section-recently-viewed",
    "settings": [
        {"type": "paragraph", "content": "Shows the products a visitor opened before, remembered in their own browser. It stays hidden until there is something to show."},
        {"type": "text", "id": "heading", "label": "Heading", "info": "Leave empty to use the translated default."},
        {"type": "range", "id": "limit", "label": "Products to show", "min": 3, "max": 6, "step": 1, "default": 6},
        scheme("ivory"),
        *padding("m", "m")
    ],
    "presets": [{"name": "Recently viewed"}]
})
print('recently viewed written')
