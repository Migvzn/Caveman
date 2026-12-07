import sys; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'

ICONS = [{"value": v, "label": l} for v, l in [("lock", "Padlock"), ("truck", "Delivery"), ("return", "Return"), ("chat", "Conversation"), ("ruler", "Measure"), ("check", "Check")]]

write(S + 'main-product.liquid', r'''
{%- liquid
  assign s = section.settings
  assign current_variant = product.selected_or_first_available_variant
  assign product_form_id = 'ProductForm-' | append: section.id
  assign size_names = 'size,taille,talla,größe,tamanho,taglia' | split: ','
  assign color_names = 'color,colour,couleur,coloris,farbe,colore' | split: ','
  assign size_unselected = false
  if s.require_size and product.selected_variant == nil
    for option in product.options_with_values
      assign oname = option.name | downcase
      if size_names contains oname and option.values.size > 1
        assign size_unselected = true
      endif
    endfor
  endif
  assign media_count = product.media.size
  if media_count == 0
    assign media_count = 4
  endif
  assign has_size_guide = false
  assign size_guide_page = nil
  assign size_guide_label = 'products.product.size_guide' | t
  for block in section.blocks
    if block.type == 'size_guide'
      assign has_size_guide = true
      assign size_guide_page = block.settings.page
      if block.settings.label != blank
        assign size_guide_label = block.settings.label
      endif
    endif
  endfor
  assign media_parity = product.media.size | modulo: 2
  assign wide_first = false
  if media_parity == 1
    assign wide_first = true
  endif
  assign gallery_ratio = 0.8
  if product.featured_media
    assign gallery_ratio = product.featured_media.aspect_ratio | at_least: 0.8 | at_most: 1
  endif
  assign wide_ratio = gallery_ratio | at_least: 1 | at_most: 1.5
-%}

{%- comment -%} Only the pieces of the house are kept in the visitor's recently viewed list. {%- endcomment -%}
{%- capture is_house -%}{% render 'house-piece', product: product %}{%- endcapture -%}
<script src="{{ 'product.js' | asset_url }}" defer="defer"></script>
<product-info class="product scheme-{{ s.color_scheme }}" data-section-id="{{ section.id }}" data-product-url="{{ product.url }}"{% if is_house contains '1' %} data-recent-product{% endif %} data-handle="{{ product.handle }}" data-title="{{ product.title | escape }}"{% if product.featured_media %} data-image="{{ product.featured_media.preview_image | image_url: width: 600 }}"{% endif %} data-form-id="{{ product_form_id }}" data-size-unselected="{{ size_unselected }}">
  <div class="container">
    <div class="product__grid">

      <div class="product__media">
        <media-gallery class="gallery" data-count="{{ media_count }}" style="--gallery-ratio: {{ gallery_ratio }}; --wide-ratio: {{ wide_ratio }}">
          <ul class="gallery__track list-reset" role="list" data-track aria-label="{{ 'products.product.gallery' | t }}">
            {%- for media in product.media -%}
              {%- liquid
                assign loading = 'lazy'
                assign priority = 'auto'
                assign media_alt = media.alt | default: product.title
                assign item_class = 'gallery__item'
                assign item_sizes = '(min-width: 990px) 30vw, 100vw'
                if forloop.first
                  assign loading = 'eager'
                  assign priority = 'high'
                  if wide_first
                    assign item_class = 'gallery__item gallery__item--wide'
                    assign item_sizes = '(min-width: 990px) 60vw, 100vw'
                  endif
                endif
              -%}
              <li class="{{ item_class }}" data-media-id="{{ media.id }}">
                {%- case media.media_type -%}
                  {%- when 'image' -%}
                    <div class="media">
                      {{- media | image_url: width: 2400 | image_tag: widths: '450, 600, 800, 1000, 1200, 1500, 1800, 2400', sizes: item_sizes, loading: loading, fetchpriority: priority, alt: media_alt -}}
                    </div>
                    <button type="button" class="gallery__zoom" data-zoom-src="{{ media | image_url: width: 2800 }}" data-zoom-alt="{{ media_alt | escape }}">
                      <span class="visually-hidden">{{ 'products.product.zoom' | t: index: forloop.index }}</span>
                    </button>
                  {%- when 'external_video' -%}
                    <div class="media">{{ media | external_video_tag: loading: 'lazy' }}</div>
                  {%- when 'video' -%}
                    <div class="media">{{ media | video_tag: controls: true, muted: true, playsinline: true, preload: 'none', image_size: '1500x' }}</div>
                  {%- when 'model' -%}
                    <div class="media">{{ media | model_viewer_tag }}</div>
                {%- endcase -%}
              </li>
            {%- else -%}
              {%- assign briefs = 'products.product.placeholder_briefs' | t | split: '|' -%}
              {%- for brief in briefs -%}
                <li class="gallery__item">{% render 'media', caption: brief %}</li>
              {%- endfor -%}
            {%- endfor -%}
          </ul>
          <div class="gallery__progress" aria-hidden="true">
            <span data-counter>1 / {{ media_count }}</span>
            <span class="gallery__bar" style="--w: calc(100% / {{ media_count }})"><span></span></span>
          </div>
        </media-gallery>
      </div>

      <div class="product__info">
        {%- for block in section.blocks -%}
          {%- case block.type -%}

            {%- when 'title' -%}
              <div class="product__block product__head" {{ block.shopify_attributes }}>
                {%- if block.settings.kicker != blank -%}
                  <p class="product__kicker t-label">{{ block.settings.kicker | escape }}</p>
                {%- elsif block.settings.show_type and product.type != blank -%}
                  <p class="product__kicker t-label">{{ product.type | escape }}</p>
                {%- endif -%}
                <h1 class="product__title">{{ product.title | escape }}</h1>
              </div>

            {%- when 'price' -%}
              <div class="product__block product__block--tight" {{ block.shopify_attributes }}>
                <div data-price-slot>{% render 'price', variant: current_variant, class: 'price--lg' %}</div>
                {%- if block.settings.show_tax_note -%}
                  <p class="t-small t-soft" style="margin-top: 6px">
                    {%- if cart.taxes_included -%}{{ 'products.product.taxes_included' | t }}{%- else -%}{{ 'products.product.taxes_excluded' | t }}{%- endif -%}
                    {%- if shop.shipping_policy.body != blank %} {{ 'products.product.shipping_policy_html' | t: link: shop.shipping_policy.url }}{%- else %} {{ 'products.product.shipping_at_checkout' | t }}{%- endif -%}
                  </p>
                {%- endif -%}
              </div>

            {%- when 'text' -%}
              <div class="product__block product__short rte" {{ block.shopify_attributes }}>
                {%- if block.settings.text != blank -%}
                  {{ block.settings.text }}
                {%- elsif block.settings.full -%}
                  {{ product.description }}
                {%- else -%}
                  <p>{{ product.description | strip_html | truncatewords: block.settings.words }}</p>
                {%- endif -%}
              </div>

            {%- when 'variant_picker' -%}
              {%- unless product.has_only_default_variant -%}
                <variant-picker class="product__block" {{ block.shopify_attributes }}>
                  {%- for option in product.options_with_values -%}
                    {%- liquid
                      assign oname = option.name | downcase
                      assign is_color = false
                      assign is_size = false
                      if color_names contains oname
                        assign is_color = true
                      endif
                      if size_names contains oname
                        assign is_size = true
                      endif
                      assign unselected = false
                      if is_size and size_unselected
                        assign unselected = true
                      endif
                      assign option_index = forloop.index0
                    -%}
                    <fieldset class="option{% if option.values.size == 1 %} option--single{% endif %}" data-option-index="{{ option_index }}"{% if is_size %} data-size-option{% endif %} style="{% unless forloop.first %}margin-top: 24px{% endunless %}">
                      <legend class="option__legend t-label">
                        <span class="option__legend-name">{{ option.name | escape }}
                          <span class="option__legend-value" data-selected-value>{% if unselected %}{{ 'products.product.choose' | t }}{% else %}{{ option.selected_value | escape }}{% endif %}</span>
                        </span>
                        {%- if is_size and has_size_guide -%}
                          <button type="button" class="size-guide-link" data-dialog-open="SizeGuide-{{ section.id }}">{{ 'products.product.size_guide' | t }}</button>
                        {%- endif -%}
                      </legend>
                      <div class="option__values">
                        {%- for value in option.values -%}
                          {%- assign input_id = section.id | append: '-' | append: option_index | append: '-' | append: forloop.index0 -%}
                          <div class="option__value{% if value.available == false %} is-unavailable{% endif %}">
                            <input type="radio" id="{{ input_id }}" name="{{ section.id }}-option-{{ option_index }}" value="{{ value | escape }}"
                              {%- if option.selected_value == value and unselected == false %} checked{% endif %}>
                            <label for="{{ input_id }}">
                              {%- if is_color -%}
                                {%- capture hex -%}{% render 'swatch-color', value: value %}{%- endcapture -%}
                                <span class="option__swatch" style="--swatch: {{ hex | strip | default: 'transparent' }}"></span>
                              {%- endif -%}
                              {{ value | escape }}
                              {%- if value.available == false -%}<span class="visually-hidden"> &mdash; {{ 'products.product.unavailable' | t }}</span>{%- endif -%}
                            </label>
                          </div>
                        {%- endfor -%}
                      </div>
                    </fieldset>
                  {%- endfor -%}
                  <script type="application/json" data-variants>{{ product.variants | json }}</script>
                </variant-picker>
              {%- endunless -%}

            {%- when 'availability' -%}
              <div class="product__block product__block--tight" {{ block.shopify_attributes }}>
                <p class="availability{% if current_variant.available %} availability--in{% endif %}" data-availability>
                  {%- if current_variant.available -%}
                    {%- if block.settings.show_low_stock and current_variant.inventory_management == 'shopify' and current_variant.inventory_quantity > 0 and current_variant.inventory_quantity <= block.settings.low_stock_threshold -%}
                      {{ 'products.product.low_stock' | t: count: current_variant.inventory_quantity }}
                    {%- else -%}
                      {{ 'products.product.in_stock' | t }}
                    {%- endif -%}
                  {%- else -%}
                    {{ 'products.product.sold_out' | t }}
                  {%- endif -%}
                </p>
              </div>

            {%- when 'buy_buttons' -%}
              <div class="product__block" {{ block.shopify_attributes }} data-buy-block>
                {%- form 'product', product, id: product_form_id, class: 'buy', novalidate: 'novalidate' -%}
                  <input type="hidden" name="id" value="{{ current_variant.id }}" data-variant-input>
                  <noscript>
                    <label class="visually-hidden" for="{{ product_form_id }}-select">{{ 'products.product.variant' | t }}</label>
                    <select id="{{ product_form_id }}-select" name="id" class="select" style="grid-column: 1 / -1">
                      {%- for variant in product.variants -%}
                        <option value="{{ variant.id }}"{% if variant == current_variant %} selected{% endif %}{% unless variant.available %} disabled{% endunless %}>{{ variant.title }} &mdash; {{ variant.price | money }}</option>
                      {%- endfor -%}
                    </select>
                  </noscript>
                  {%- if block.settings.show_quantity -%}
                    <quantity-input class="qty qty--lg">
                      <button type="button" data-step="-1" aria-label="{{ 'products.product.quantity_decrease' | t }}">{% render 'icon', name: 'minus' %}</button>
                      <input type="number" name="quantity" value="1" min="1" inputmode="numeric" aria-label="{{ 'products.product.quantity' | t }}">
                      <button type="button" data-step="1" aria-label="{{ 'products.product.quantity_increase' | t }}">{% render 'icon', name: 'plus' %}</button>
                    </quantity-input>
                  {%- endif -%}
                  <button type="submit" name="add" class="btn btn--primary btn--tall atc{% unless block.settings.show_quantity %} btn--block{% endunless %}" data-atc
                    {%- unless current_variant.available %} disabled{% endunless %} style="{% unless block.settings.show_quantity %}grid-column: 1 / -1{% endunless %}">
                    <span class="atc__label" data-atc-label>
                      {%- if current_variant.available == false -%}
                        {{ 'products.product.sold_out' | t }}
                      {%- elsif size_unselected -%}
                        {{ 'products.product.select_size' | t }}
                      {%- else -%}
                        {{ 'products.product.add_to_cart' | t }}
                      {%- endif -%}
                    </span>
                    <span class="atc__progress" aria-hidden="true"></span>
                  </button>
                  {%- if block.settings.show_dynamic_checkout -%}
                    <div class="buy__dynamic">{{ form | payment_button }}</div>
                  {%- endif -%}
                  <p class="buy__error form-message form-message--error" role="alert" data-form-error hidden></p>
                {%- endform -%}
                {%- if settings.enable_favorites -%}
                  <button type="button" class="btn btn--outline btn--block fav-btn" aria-pressed="false" data-favorite-toggle
                    data-handle="{{ product.handle }}" data-title="{{ product.title | escape }}" data-url="{{ product.url }}" data-price="{{ product.price | money | strip_html | escape }}"
                    {%- if product.featured_media %} data-image="{{ product.featured_media.preview_image | image_url: width: 300 }}"{% endif %}>
                    {% render 'icon', name: 'heart' %}<span data-favorite-label>{{ 'general.favorites.add' | t }}</span>
                  </button>
                {%- endif -%}
              </div>

            {%- when 'assurance' -%}
              <ul class="product__block assurance list-reset" role="list" {{ block.shopify_attributes }}>
                {%- for i in (1..4) -%}
                  {%- assign text_key = 'text_' | append: i -%}
                  {%- assign icon_key = 'icon_' | append: i -%}
                  {%- if block.settings[text_key] != blank -%}
                    <li class="assurance__item">{% render 'icon', name: block.settings[icon_key] %}<span>{% render 'safe-rte', html: block.settings[text_key] %}</span></li>
                  {%- endif -%}
                {%- endfor -%}
              </ul>

            {%- when 'specs' -%}
              {%- liquid
                assign spec_rows = 0
                for i in (1..8)
                  assign label_key = 'label_' | append: i
                  assign value_key = 'value_' | append: i
                  assign spec_value = block.settings[value_key] | strip
                  assign first_char = spec_value | slice: 0
                  if block.settings[label_key] != blank and spec_value != blank
                    if first_char != '[' or request.design_mode
                      assign spec_rows = spec_rows | plus: 1
                    endif
                  endif
                endfor
              -%}
              {%- if spec_rows > 0 -%}
                <details class="product__block accordion__item accordion" {% if block.settings.open %}open{% endif %} {{ block.shopify_attributes }}>
                  <summary class="accordion__summary">{{ block.settings.title | escape }}<span class="accordion__icon"></span></summary>
                  <div class="accordion__content">
                    <table class="specs">
                      <tbody>
                        {%- for i in (1..8) -%}
                          {%- liquid
                            assign label_key = 'label_' | append: i
                            assign value_key = 'value_' | append: i
                            assign spec_value = block.settings[value_key] | strip
                            assign first_char = spec_value | slice: 0
                            assign spec_show = false
                            if block.settings[label_key] != blank and spec_value != blank
                              assign spec_show = true
                              if first_char == '['
                                assign spec_show = request.design_mode
                              endif
                            endif
                          -%}
                          {%- if spec_show -%}
                            <tr>
                              <th scope="row">{{ block.settings[label_key] | escape }}</th>
                              <td{% if first_char == '[' %} class="placeholder-text"{% endif %}>{{ spec_value }}</td>
                            </tr>
                          {%- endif -%}
                        {%- endfor -%}
                      </tbody>
                    </table>
                  </div>
                </details>
              {%- endif -%}

            {%- when 'collapsible' -%}
              {%- liquid
                case block.settings.source
                  when 'description'
                    assign tab_content = product.description
                  when 'page'
                    assign tab_content = block.settings.page.content
                  else
                    capture tab_content
                      render 'safe-rte', html: block.settings.content
                    endcapture
                endcase
                assign tab_plain = tab_content | strip_html | strip
                assign tab_first = tab_plain | slice: 0
                assign tab_show = true
                if tab_plain == blank
                  assign tab_show = false
                elsif tab_first == '['
                  assign tab_show = request.design_mode
                endif
              -%}
              {%- if tab_show -%}
                <details class="product__block accordion__item accordion" {% if block.settings.open %}open{% endif %} {{ block.shopify_attributes }}>
                  <summary class="accordion__summary">{{ block.settings.title | escape }}<span class="accordion__icon"></span></summary>
                  <div class="accordion__content rte">{{ tab_content }}</div>
                </details>
              {%- endif -%}

            {%- when 'size_guide' -%}
              {%- comment -%} Nothing shows here: this block switches on the size guide window, opened from the size option. {%- endcomment -%}

            {%- when '@app' -%}
              <div class="product__block">{% render block %}</div>
          {%- endcase -%}
        {%- endfor -%}
      </div>
    </div>
  </div>

  {%- if s.sticky_bar -%}
    <div class="sticky-buy" data-sticky-buy aria-hidden="true">
      <div class="sticky-buy__info">
        <span class="sticky-buy__title">{{ product.title | escape }}</span>
        <span class="sticky-buy__price" data-sticky-price>{{ current_variant.price | money }}</span>
      </div>
      <button type="button" class="btn btn--primary" data-sticky-atc tabindex="-1"{% unless current_variant.available %} disabled{% endunless %}>
        {%- if current_variant.available == false -%}{{ 'products.product.sold_out' | t }}{%- elsif size_unselected -%}{{ 'products.product.select_size' | t }}{%- else -%}{{ 'products.product.add_to_cart' | t }}{%- endif -%}
      </button>
    </div>
  {%- endif -%}

  <dialog class="dialog zoom" data-zoom-dialog aria-label="{{ 'products.product.zoom_dialog' | t }}">
    <div class="zoom__scroller" data-zoom-scroller><img class="zoom__img" data-zoom-img alt="" width="1600" height="2000"></div>
    <button type="button" class="icon-btn zoom__close" data-zoom-close>{% render 'icon', name: 'close' %}<span class="visually-hidden">{{ 'general.accessibility.close' | t }}</span></button>
    <div class="zoom__nav">
      <button type="button" class="icon-btn" data-zoom-step="-1">{% render 'icon', name: 'chevron-left' %}<span class="visually-hidden">{{ 'general.accessibility.previous' | t }}</span></button>
      <span data-zoom-count></span>
      <button type="button" class="icon-btn" data-zoom-step="1">{% render 'icon', name: 'chevron-right' %}<span class="visually-hidden">{{ 'general.accessibility.next' | t }}</span></button>
    </div>
  </dialog>

  {%- if has_size_guide -%}
    <dialog class="dialog" id="SizeGuide-{{ section.id }}" aria-labelledby="SizeGuideTitle-{{ section.id }}">
      <div class="dialog__panel scheme-ivory">
        <div class="dialog__head">
          <h2 class="t-h3" id="SizeGuideTitle-{{ section.id }}">{{ size_guide_label | escape }}</h2>
          <button type="button" class="icon-btn dialog__close" data-dialog-close>{% render 'icon', name: 'close' %}<span class="visually-hidden">{{ 'general.accessibility.close' | t }}</span></button>
        </div>
        {% render 'size-chart' %}
        {%- if size_guide_page != blank and size_guide_page.content != blank -%}
          <div class="rte" style="max-width: none; margin-top: 24px">{{ size_guide_page.content }}</div>
        {%- endif -%}
      </div>
    </dialog>
  {%- endif -%}
</product-info>

<script type="application/ld+json">{{ product | structured_data }}</script>
''', {
    "name": "Product",
    "tag": "section",
    "class": "section-main-product",
    "settings": [
        {"type": "checkbox", "id": "require_size", "label": "Ask the visitor to choose a size", "default": True,
         "info": "No size is pre-selected, so nobody orders the wrong size by accident."},
        {"type": "checkbox", "id": "sticky_bar", "label": "Show an add-to-bag bar on mobile while scrolling", "default": True},
        scheme("ivory")
    ],
    "blocks": [
        {"type": "@app"},
        {"type": "title", "name": "Title", "limit": 1, "settings": [
            {"type": "checkbox", "id": "show_type", "label": "Show product type above the title", "default": True},
            {"type": "text", "id": "kicker", "label": "Custom text above the title", "info": "Replaces the product type. Can be connected to a metafield."}]},
        {"type": "price", "name": "Price", "limit": 1, "settings": [
            {"type": "checkbox", "id": "show_tax_note", "label": "Show tax and shipping note", "default": True}]},
        {"type": "text", "name": "Short description", "limit": 1, "settings": [
            {"type": "richtext", "id": "text", "label": "Text", "info": "Leave empty to use the product description. Can be connected to a metafield."},
            {"type": "checkbox", "id": "full", "label": "Show the whole description", "default": True, "info": "Untick to show only its first words."},
            {"type": "range", "id": "words", "label": "Words taken from the description", "min": 10, "max": 60, "step": 2, "default": 30}]},
        {"type": "variant_picker", "name": "Variant picker", "limit": 1, "settings": []},
        {"type": "availability", "name": "Availability", "limit": 1, "settings": [
            {"type": "checkbox", "id": "show_low_stock", "label": "Mention low stock", "default": False, "info": "Uses real inventory only, when Shopify tracks it."},
            {"type": "range", "id": "low_stock_threshold", "label": "Low stock below", "min": 1, "max": 10, "step": 1, "default": 3}]},
        {"type": "buy_buttons", "name": "Buy buttons", "limit": 1, "settings": [
            {"type": "checkbox", "id": "show_quantity", "label": "Show quantity selector", "default": True},
            {"type": "checkbox", "id": "show_dynamic_checkout", "label": "Show express checkout buttons", "default": False}]},
        {"type": "assurance", "name": "Reassurance", "limit": 1, "settings": [
            {"type": "select", "id": "icon_1", "label": "Icon 1", "options": ICONS, "default": "lock"},
            {"type": "inline_richtext", "id": "text_1", "label": "Line 1", "default": "Secure checkout"},
            {"type": "select", "id": "icon_2", "label": "Icon 2", "options": ICONS, "default": "truck"},
            {"type": "inline_richtext", "id": "text_2", "label": "Line 2", "default": "Shipping costs and delivery times shown at checkout"},
            {"type": "select", "id": "icon_3", "label": "Icon 3", "options": ICONS, "default": "return"},
            {"type": "inline_richtext", "id": "text_3", "label": "Line 3", "default": "Returns: <a href=\"/policies/refund-policy\">read our return policy</a>"},
            {"type": "select", "id": "icon_4", "label": "Icon 4", "options": ICONS, "default": "chat"},
            {"type": "inline_richtext", "id": "text_4", "label": "Line 4", "default": "A question about sizing? <a href=\"/pages/contact\">Write to us</a>"}]},
        {"type": "specs", "name": "Specifications", "settings": [
            {"type": "text", "id": "title", "label": "Heading", "default": "Details and specifications"},
            {"type": "checkbox", "id": "open", "label": "Open by default", "default": False},
            {"type": "paragraph", "content": "Write confirmed values only, or connect product metafields. Values in [brackets] show in the theme editor only: visitors never see them."},
            {"type": "text", "id": "label_1", "label": "Label 1", "default": "Fabric"},
            {"type": "text", "id": "value_1", "label": "Value 1", "default": "[Composition to be confirmed]"},
            {"type": "text", "id": "label_2", "label": "Label 2", "default": "Weight"},
            {"type": "text", "id": "value_2", "label": "Value 2", "default": "[Fabric weight to be confirmed]"},
            {"type": "text", "id": "label_3", "label": "Label 3", "default": "Collar"},
            {"type": "text", "id": "value_3", "label": "Value 3", "default": "[Construction to be confirmed]"},
            {"type": "text", "id": "label_4", "label": "Label 4", "default": "Trousers"},
            {"type": "text", "id": "value_4", "label": "Value 4", "default": "[Waistband and reinforcements to be confirmed]"},
            {"type": "text", "id": "label_5", "label": "Label 5", "default": "Embroidery"},
            {"type": "text", "id": "value_5", "label": "Value 5", "default": "[Technique to be confirmed]"},
            {"type": "text", "id": "label_6", "label": "Label 6", "default": "Made in"},
            {"type": "text", "id": "value_6", "label": "Value 6", "default": "[Country of manufacture to be confirmed]"},
            {"type": "text", "id": "label_7", "label": "Label 7"},
            {"type": "text", "id": "value_7", "label": "Value 7"},
            {"type": "text", "id": "label_8", "label": "Label 8"},
            {"type": "text", "id": "value_8", "label": "Value 8"}]},
        {"type": "collapsible", "name": "Collapsible tab", "settings": [
            {"type": "text", "id": "title", "label": "Heading", "default": "Description"},
            {"type": "select", "id": "source", "label": "Content", "options": [
                {"value": "description", "label": "Product description"},
                {"value": "custom", "label": "Text below"},
                {"value": "page", "label": "A page"}], "default": "description"},
            {"type": "richtext", "id": "content", "label": "Text", "info": "Can be connected to a metafield."},
            {"type": "page", "id": "page", "label": "Page"},
            {"type": "checkbox", "id": "open", "label": "Open by default", "default": False}]},
        {"type": "size_guide", "name": "Size guide", "limit": 1, "settings": [
            {"type": "paragraph", "content": "Adds a Size guide link next to the size option. It opens the size table kept in Theme settings > Size guide."},
            {"type": "page", "id": "page", "label": "Extra page content", "info": "Optional. The content of this page is added under the table."},
            {"type": "text", "id": "label", "label": "Link label", "default": "Size guide"}]}
    ]
})

# ---------------------------------------------------------------- RECOMMENDATIONS
write(S + 'product-recommendations.liquid', r'''
{%- assign s = section.settings -%}
<product-recommendations class="recommendations scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}"
  data-url="{{ routes.product_recommendations_url }}?section_id={{ section.id }}&product_id={{ product.id }}&limit={{ s.products_to_show }}&intent={{ s.intent }}">
  {%- assign shown = 0 -%}
  {%- capture cards -%}
    {%- if recommendations.performed -%}
      {%- for product in recommendations.products -%}
        {%- capture house -%}{% render 'house-piece', product: product %}{%- endcapture -%}
        {%- if house contains '1' -%}
          {%- liquid
            assign delay = shown | times: 90
            assign shown = shown | plus: 1
          -%}
          <li>{% render 'product-card', product: product, sizes: '(min-width: 1200px) 25vw, (min-width: 750px) 33vw, 50vw', reveal_delay: delay %}</li>
        {%- endif -%}
      {%- endfor -%}
    {%- endif -%}
  {%- endcapture -%}
  {%- if shown > 0 -%}
    <div class="container">
      <div class="section-head">
        <div class="section-head__text"><h2 class="t-h2">{{ s.heading | escape }}</h2></div>
      </div>
      <ul class="product-grid list-reset" role="list" style="--cols-desktop: {{ s.products_to_show | at_most: 4 }}; --cols-mobile: 2">
        {{ cards }}
      </ul>
    </div>
  {%- endif -%}
</product-recommendations>
''', {
    "name": "Product recommendations",
    "tag": "section",
    "settings": [
        {"type": "paragraph", "content": "Recommendations come from Shopify (Search & Discovery app) and are loaded after the page."},
        {"type": "text", "id": "heading", "label": "Heading", "default": "Complete the ritual"},
        {"type": "select", "id": "intent", "label": "Products", "options": [
            {"value": "complementary", "label": "Complementary products"},
            {"value": "related", "label": "Related products"}], "default": "related"},
        {"type": "range", "id": "products_to_show", "label": "Products", "min": 2, "max": 8, "step": 1, "default": 4},
        scheme("ivory"),
        *padding("m", "l")
    ],
    "presets": [{"name": "Product recommendations"}]
})

# ---------------------------------------------------------------- REASSURANCE
write(S + 'reassurance.liquid', r'''
{%- assign s = section.settings -%}
<section class="reassurance scheme-{{ s.color_scheme }} pad-top-{{ s.padding_top }} pad-bottom-{{ s.padding_bottom }}">
  <div class="container">
    {%- if s.heading != blank -%}<h2 class="t-h3" style="margin-bottom: 40px" data-reveal>{{ s.heading | escape }}</h2>{%- endif -%}
    <ul class="reassurance__grid list-reset" role="list" style="--count: {{ section.blocks.size | at_least: 1 }}">
      {%- for block in section.blocks -%}
        {%- assign delay = forloop.index0 | times: 90 -%}
        <li class="reassurance__item" data-reveal style="--reveal-delay: {{ delay }}ms" {{ block.shopify_attributes }}>
          {% render 'icon', name: block.settings.icon %}
          <h3 class="reassurance__title">{{ block.settings.title | escape }}</h3>
          {%- if block.settings.text != blank -%}<div class="reassurance__text rte">{% render 'safe-rte', html: block.settings.text %}</div>{%- endif -%}
        </li>
      {%- endfor -%}
    </ul>
  </div>
</section>
''', {
    "name": "Reassurance",
    "tag": "div",
    "max_blocks": 4,
    "settings": [
        {"type": "text", "id": "heading", "label": "Heading"},
        scheme("ivory"),
        *padding("m", "m")
    ],
    "blocks": [{"type": "item", "name": "Item", "settings": [
        {"type": "select", "id": "icon", "label": "Icon", "options": ICONS, "default": "lock"},
        {"type": "text", "id": "title", "label": "Title", "default": "Secure payment"},
        {"type": "richtext", "id": "text", "label": "Text", "default": "<p>Encrypted checkout operated by Shopify.</p>"}]}],
    "presets": [{"name": "Reassurance", "blocks": [{"type": "item"}]}]
})
print('product sections written')
