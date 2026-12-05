import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

write(S + 'main-collection.liquid', r'''
{%- liquid
  assign s = section.settings
  assign sort_by = collection.sort_by | default: collection.default_sort_by
  assign active_count = 0
  for filter in collection.filters
    if filter.type == 'price_range'
      if filter.min_value.value != nil or filter.max_value.value != nil
        assign active_count = active_count | plus: 1
      endif
    else
      assign active_count = active_count | plus: filter.active_values.size
    endif
  endfor
-%}
<script src="{{ 'collection.js' | asset_url }}" defer="defer"></script>
<div class="collection scheme-{{ s.color_scheme }}">
  {%- if s.quick_links.links.size > 0 -%}
    <nav class="quick-links scheme-{{ s.quick_links_scheme }}" aria-label="{{ s.quick_links.title | escape }}">
      <div class="quick-links__track">
        {%- for link in s.quick_links.links -%}
          {%- liquid
            assign is_current = false
            if link.active or link.url == collection.url
              assign is_current = true
            endif
          -%}
          <a class="pill{% if is_current %} is-active{% endif %}" href="{{ link.url }}"{% if is_current %} aria-current="page"{% endif %}>{{ link.title | escape }}</a>
        {%- endfor -%}
      </div>
    </nav>
  {%- endif -%}
  <header class="collection-hero container">
    <div class="collection-hero__inner">
      <h1 class="collection-hero__title" data-reveal>{{ collection.title | escape }}</h1>
      {%- if s.show_description and collection.description != blank -%}
        <div class="collection-hero__desc rte" data-reveal style="--reveal-delay: 120ms">{{ collection.description }}</div>
      {%- endif -%}
    </div>
    {%- if s.show_image and collection.image -%}
      <div class="collection-hero__media" data-reveal="mask">{% render 'media', image: collection.image, sizes: '100vw', loading: 'eager', priority: true %}</div>
    {%- endif -%}
  </header>

  <facet-filters class="container" data-section-id="{{ section.id }}" data-base-url="{{ collection.url }}">
    {%- paginate collection.products by s.products_per_page -%}
      <div class="toolbar">
        {%- if s.enable_filtering and collection.filters.size > 0 -%}
          <button type="button" class="toolbar__btn" data-drawer-open="FacetsDrawer" aria-controls="FacetsDrawer" aria-expanded="false">
            {% render 'icon', name: 'filter' %}{{ 'collections.filter' | t }}<span data-filter-count>{% if active_count > 0 %} ({{ active_count }}){% endif %}</span>
          </button>
        {%- else -%}
          <span></span>
        {%- endif -%}
        {%- if s.enable_sorting -%}
          <div class="toolbar__sort">
            <label for="SortBy-{{ section.id }}" class="t-label t-soft">{{ 'collections.sort_by' | t }}</label>
            <select id="SortBy-{{ section.id }}" name="sort_by" class="select" form="FacetsForm-{{ section.id }}" data-sort>
              {%- for option in collection.sort_options -%}
                <option value="{{ option.value | escape }}"{% if option.value == sort_by %} selected{% endif %}>{{ option.name | escape }}</option>
              {%- endfor -%}
            </select>
          </div>
        {%- endif -%}
      </div>
      <p class="toolbar__count" data-results-count>{{ 'collections.products_count' | t: count: collection.products_count }}</p>

      <div data-active-filters>
        {%- if active_count > 0 -%}
          <div class="active-filters">
            {%- for filter in collection.filters -%}
              {%- for value in filter.active_values -%}
                <a class="chip" href="{{ value.url_to_remove }}" data-facet-link>{{ value.label | escape }}{% render 'icon', name: 'close' %}<span class="visually-hidden">{{ 'collections.remove_filter' | t }}</span></a>
              {%- endfor -%}
              {%- if filter.type == 'price_range' and filter.min_value.value != nil or filter.type == 'price_range' and filter.max_value.value != nil -%}
                <a class="chip" href="{{ filter.url_to_remove }}" data-facet-link>
                  {{- filter.min_value.value | default: 0 | money }} &ndash; {{ filter.max_value.value | default: filter.range_max | money -}}
                  {% render 'icon', name: 'close' %}
                </a>
              {%- endif -%}
            {%- endfor -%}
            <a class="chip chip--clear" href="{{ collection.url }}?sort_by={{ sort_by }}" data-facet-link>{{ 'collections.clear_all' | t }}</a>
          </div>
        {%- endif -%}
      </div>

      <div data-results>
        {%- if collection.products.size > 0 -%}
          <ul class="product-grid list-reset" role="list" style="--cols-desktop: {{ s.columns_desktop }}; --cols-mobile: {{ s.columns_mobile }}">
            {%- for product in collection.products -%}
              {%- liquid
                assign delay = forloop.index0 | modulo: s.columns_desktop | times: 90
                assign eager = false
                if forloop.index <= s.columns_desktop
                  assign eager = true
                endif
              -%}
              <li>{% render 'product-card', product: product, priority: eager, reveal_delay: delay, sizes: '(min-width: 1200px) 30vw, (min-width: 750px) 33vw, 50vw' %}</li>
            {%- endfor -%}
          </ul>
          {% render 'pagination', paginate: paginate %}
        {%- else -%}
          <div class="empty-state">
            <p class="t-h3">{{ 'collections.empty' | t }}</p>
            {%- if active_count > 0 -%}<a class="link" href="{{ collection.url }}" data-facet-link>{{ 'collections.clear_all' | t }}</a>{%- endif -%}
          </div>
        {%- endif -%}
      </div>
    {%- endpaginate -%}

    {%- if s.enable_filtering and collection.filters.size > 0 -%}
      <hide-drawer id="FacetsDrawer" class="drawer">
        <div class="drawer__overlay" data-drawer-close></div>
        <div class="drawer__panel scheme-ivory" role="dialog" aria-modal="true" aria-labelledby="FacetsTitle" tabindex="-1">
          <div class="drawer__head">
            <h2 id="FacetsTitle" class="t-label">{{ 'collections.filter' | t }}</h2>
            <button type="button" class="icon-btn drawer__close" data-drawer-close>{% render 'icon', name: 'close' %}<span class="visually-hidden">{{ 'general.accessibility.close' | t }}</span></button>
          </div>
          <form id="FacetsForm-{{ section.id }}" class="drawer__body facets" action="{{ collection.url }}" method="get" data-facets-form>
            {%- for filter in collection.filters -%}
              {%- assign fname = filter.label | downcase -%}
              <details class="facet" open>
                <summary class="facet__summary">{{ filter.label | escape }}
                  {%- if filter.active_values.size > 0 -%}<small>{{ filter.active_values.size }}</small>{%- endif -%}
                </summary>
                {%- case filter.type -%}
                  {%- when 'price_range' -%}
                    <div class="facet-price">
                      <label class="field"><span class="field__label t-small">{{ 'collections.from' | t }} ({{ cart.currency.symbol }})</span>
                        <input class="input" type="number" inputmode="decimal" min="0" name="{{ filter.min_value.param_name }}"
                          value="{%- if filter.min_value.value -%}{{ filter.min_value.value | money_without_currency | replace: ',', '' }}{%- endif -%}" placeholder="0">
                      </label>
                      <label class="field" style="margin-top: 0"><span class="field__label t-small">{{ 'collections.to' | t }} ({{ cart.currency.symbol }})</span>
                        <input class="input" type="number" inputmode="decimal" min="0" name="{{ filter.max_value.param_name }}"
                          value="{%- if filter.max_value.value -%}{{ filter.max_value.value | money_without_currency | replace: ',', '' }}{%- endif -%}" placeholder="{{ filter.range_max | money_without_currency | replace: ',', '' }}">
                      </label>
                    </div>
                  {%- else -%}
                    <div class="facet__values">
                      {%- for value in filter.values -%}
                        {%- assign input_id = 'Filter-' | append: section.id | append: '-' | append: forloop.parentloop.index | append: '-' | append: forloop.index -%}
                        <label class="facet-pill" for="{{ input_id }}">
                          <input type="checkbox" id="{{ input_id }}" name="{{ value.param_name }}" value="{{ value.value | escape }}"
                            {%- if value.active %} checked{% endif %}{% if value.count == 0 and value.active == false %} disabled{% endif %}>
                          <span>
                            {%- if filter.presentation == 'swatch' and value.swatch.color -%}
                              <i style="--swatch: {{ value.swatch.color }}"></i>
                            {%- elsif fname == 'color' or fname == 'colour' or fname == 'couleur' or fname == 'coloris' -%}
                              {%- capture hex -%}{% render 'swatch-color', value: value.label %}{%- endcapture -%}
                              {%- if hex != blank -%}<i style="--swatch: {{ hex | strip }}"></i>{%- endif -%}
                            {%- endif -%}
                            {{ value.label | escape }}
                          </span>
                        </label>
                      {%- endfor -%}
                    </div>
                {%- endcase -%}
              </details>
            {%- endfor -%}
            <noscript><button type="submit" class="btn btn--primary btn--block" style="margin-top: 24px">{{ 'collections.apply' | t }}</button></noscript>
          </form>
          <div class="drawer__foot facets__foot">
            <a class="btn btn--outline" href="{{ collection.url }}?sort_by={{ sort_by }}" data-facet-link>{{ 'collections.clear_all' | t }}</a>
            <button type="button" class="btn btn--primary" data-drawer-close data-facets-submit>{{ 'collections.show_results' | t: count: collection.products_count }}</button>
          </div>
        </div>
      </hide-drawer>
    {%- endif -%}
  </facet-filters>
</div>
''', {
    "name": "Collection",
    "tag": "section",
    "class": "section-main-collection",
    "settings": [
        {"type": "link_list", "id": "quick_links", "label": "Quick links above the title", "info": "For example a menu listing your collections."},
        scheme("champagne", id="quick_links_scheme", label="Quick links colour scheme"),
        {"type": "checkbox", "id": "show_description", "label": "Show collection description", "default": True},
        {"type": "checkbox", "id": "show_image", "label": "Show collection image", "default": False},
        {"type": "range", "id": "products_per_page", "label": "Products per page", "min": 8, "max": 48, "step": 4, "default": 24},
        {"type": "range", "id": "columns_desktop", "label": "Columns on desktop", "min": 2, "max": 4, "step": 1, "default": 3},
        {"type": "select", "id": "columns_mobile", "label": "Columns on mobile", "options": [{"value": "1", "label": "1"}, {"value": "2", "label": "2"}], "default": "2"},
        {"type": "checkbox", "id": "enable_filtering", "label": "Enable filtering", "default": True,
         "info": "Filters are set up in the Shopify Search & Discovery app (size, colour, availability, price)."},
        {"type": "checkbox", "id": "enable_sorting", "label": "Enable sorting", "default": True},
        scheme("ivory")
    ]
})

write(S + 'main-list-collections.liquid', r'''
{%- assign s = section.settings -%}
<section class="scheme-{{ s.color_scheme }} pad-bottom-l">
  <div class="container">
    <header class="page-head"><h1 class="page-head__title" data-reveal>{{ s.heading | default: page_title | escape }}</h1></header>
    <ul class="journal-grid list-reset" role="list">
      {%- for collection in collections -%}
        {%- assign delay = forloop.index0 | modulo: 3 | times: 90 -%}
        <li class="article-card" data-reveal style="--reveal-delay: {{ delay }}ms">
          {% render 'media', image: collection.featured_image, alt: collection.title, sizes: '(min-width: 1200px) 33vw, (min-width: 750px) 50vw, 100vw', caption: collection.title %}
          <p class="article-card__meta t-label">{{ 'collections.products_count' | t: count: collection.products_count }}</p>
          <h2 class="article-card__title"><a href="{{ collection.url }}">{{ collection.title | escape }}</a></h2>
        </li>
      {%- endfor -%}
    </ul>
  </div>
</section>
''', {
    "name": "Collections list",
    "settings": [
        {"type": "text", "id": "heading", "label": "Heading", "default": "Collections"},
        scheme("ivory")
    ]
})
print('collection sections written')
