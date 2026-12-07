import sys, json; sys.path.insert(0, '/home/user/Caveman/hide/tools')
from schema_common import *
S = '/home/user/Caveman/hide/theme/sections/'
T = '/home/user/Caveman/hide/theme/templates/'

write(S + 'main-blog.liquid', r'''
{%- assign s = section.settings -%}
<section class="scheme-{{ s.color_scheme }} pad-bottom-l">
  <div class="container">
    <header class="page-head">
      <h1 class="page-head__title" data-reveal>{{ blog.title | escape }}</h1>
      {%- if s.intro != blank -%}<div class="t-lead t-soft" style="margin-top: 20px; max-width: 40ch" data-reveal>{{ s.intro }}</div>{%- endif -%}
    </header>
    {%- paginate blog.articles by 9 -%}
      {%- if blog.articles.size > 0 -%}
        <ul class="journal-grid list-reset" role="list">
          {%- for article in blog.articles -%}
            {%- assign delay = forloop.index0 | modulo: 3 | times: 90 -%}
            <li class="article-card" data-reveal style="--reveal-delay: {{ delay }}ms">
              {% render 'media', image: article.image, alt: article.image.alt, sizes: '(min-width: 1200px) 33vw, (min-width: 750px) 50vw, 100vw', caption: 'Journal photograph' %}
              <p class="article-card__meta t-label">{{ article.published_at | time_tag: format: 'date' }}</p>
              <h2 class="article-card__title"><a href="{{ article.url }}">{{ article.title | escape }}</a></h2>
              {%- if s.show_excerpt -%}<p class="article-card__excerpt">{{ article.excerpt_or_content | strip_html | truncatewords: 26 }}</p>{%- endif -%}
            </li>
          {%- endfor -%}
        </ul>
        {% render 'pagination', paginate: paginate %}
      {%- else -%}
        <p class="t-h3 t-soft">{{ 'blogs.empty' | t }}</p>
      {%- endif -%}
    {%- endpaginate -%}
  </div>
</section>
''', {"name": "Journal", "tag": "div", "settings": [
    {"type": "richtext", "id": "intro", "label": "Introduction", "default": "<p>Notes from the mats and from the work behind HIDE.</p>"},
    {"type": "checkbox", "id": "show_excerpt", "label": "Show excerpts", "default": True},
    scheme("ivory")]})

write(S + 'main-article.liquid', r'''
{%- assign s = section.settings -%}
<article class="article scheme-{{ s.color_scheme }}">
  <header class="container article__head">
    <p class="t-label t-soft" data-reveal><a href="{{ blog.url }}">{{ blog.title | escape }}</a> &middot; {{ article.published_at | time_tag: format: 'date' }}</p>
    <h1 class="article__title" data-reveal style="--reveal-delay: 100ms">{{ article.title | escape }}</h1>
    {%- if s.show_author -%}<p class="t-small t-soft">{{ 'blogs.by' | t: author: article.author }}</p>{%- endif -%}
  </header>
  {%- if article.image -%}
    <div class="container article__media" data-reveal="mask">{% render 'media', image: article.image, sizes: '100vw', loading: 'eager', priority: true %}</div>
  {%- endif -%}
  <div class="container article__body">
    <div class="rte">{{ article.content }}</div>
    <footer class="article__foot t-small">
      <a class="link" href="{{ blog.url }}">{% render 'icon', name: 'chevron-left' %}{{ 'blogs.back' | t: title: blog.title }}</a>
      {%- if article.tags.size > 0 -%}<span class="t-soft">{{ article.tags | join: ' · ' }}</span>{%- endif -%}
    </footer>
  </div>
</article>
<script type="application/ld+json">{{ article | structured_data }}</script>
''', {"name": "Article", "tag": "div", "settings": [
    {"type": "checkbox", "id": "show_author", "label": "Show author", "default": False},
    scheme("ivory")]})

write(S + 'main-cart.liquid', r'''
{%- assign s = section.settings -%}
<section class="cart-page scheme-{{ s.color_scheme }} pad-bottom-l" data-cart-page data-cart-count-value="{{ cart.item_count }}" data-cart-count-label="{{ 'cart.items_count' | t: count: cart.item_count | escape }}">
  <div class="container">
    <header class="page-head"><h1 class="page-head__title">{{ 'cart.title' | t }}</h1></header>
    {%- if cart.item_count > 0 -%}
      <div class="cart-page__grid">
        <form action="{{ routes.cart_url }}" method="post" id="CartPageForm" novalidate>
          <cart-items>
            <ul class="cart-items list-reset" role="list">
              {%- for item in cart.items -%}
                {% render 'cart-line', item: item, index: forloop.index %}
              {%- endfor -%}
            </ul>
          </cart-items>
          {%- if settings.cart_note -%}
            <div class="field" style="margin-top: 32px; max-width: 560px">
              <label class="field__label t-small" for="CartNote">{{ 'cart.note' | t }}</label>
              <textarea class="textarea" id="CartNote" name="note" data-cart-note>{{ cart.note }}</textarea>
            </div>
          {%- endif -%}
          <noscript><button type="submit" class="btn btn--outline" style="margin-top: 24px">{{ 'cart.update' | t }}</button></noscript>
        </form>
        <aside class="cart-page__summary">
          <div class="cart-page__summary-inner">
            {% render 'cart-summary', form_id: 'CartPageForm' %}
          </div>
          <p class="t-small t-soft" style="margin-top: 16px"><a class="text-link" href="{{ routes.all_products_collection_url }}">{{ 'cart.continue' | t }}</a></p>
        </aside>
      </div>
    {%- else -%}
      <div class="cart-empty" style="justify-items: start; padding-inline: 0; text-align: left">
        <p class="t-h3">{{ 'cart.empty' | t }}</p>
        <a href="{{ routes.all_products_collection_url }}" class="btn btn--primary">{{ 'cart.continue' | t }}</a>
        {%- if shop.customer_accounts_enabled and customer == nil -%}
          <p class="t-small t-soft">{{ 'cart.login_html' | t: link: routes.account_login_url }}</p>
        {%- endif -%}
      </div>
    {%- endif -%}
  </div>
</section>
''', {"name": "Bag", "tag": "div", "class": "section-main-cart", "settings": [scheme("ivory")]})

write(S + 'main-search.liquid', r'''
{%- assign s = section.settings -%}
{%- assign hidden = 0 -%}
{%- capture results_html -%}
  {%- if search.performed -%}
    {%- paginate search.results by 24 -%}
      {%- assign products = search.results | where: 'object_type', 'product' -%}
      {%- assign others = search.results | where: 'object_type', 'page' -%}
      {%- assign articles = search.results | where: 'object_type', 'article' -%}
      {%- assign shown = 0 -%}
      {%- capture cards -%}
        {%- for product in products -%}
          {%- capture house -%}{% render 'house-piece', product: product %}{%- endcapture -%}
          {%- if house contains '1' -%}
            {%- assign shown = shown | plus: 1 -%}
            <li>{% render 'product-card', product: product %}</li>
          {%- else -%}
            {%- assign hidden = hidden | plus: 1 -%}
          {%- endif -%}
        {%- endfor -%}
      {%- endcapture -%}
      {%- if shown > 0 -%}
        <ul class="product-grid list-reset" role="list" style="--cols-desktop: 4; --cols-mobile: 2">{{ cards }}</ul>
      {%- endif -%}
      {%- if others.size > 0 or articles.size > 0 -%}
        <ul class="list-reset" role="list" style="margin-top: 56px; border-top: 1px solid var(--line)">
          {%- for item in others -%}
            <li style="border-bottom: 1px solid var(--line); padding: 20px 0"><a class="t-h4" href="{{ item.url }}">{{ item.title | escape }}</a></li>
          {%- endfor -%}
          {%- for item in articles -%}
            <li style="border-bottom: 1px solid var(--line); padding: 20px 0"><a class="t-h4" href="{{ item.url }}">{{ item.title | escape }}</a></li>
          {%- endfor -%}
        </ul>
      {%- endif -%}
      {% render 'pagination', paginate: paginate %}
    {%- endpaginate -%}
  {%- endif -%}
{%- endcapture -%}
{%- assign listed = search.results_count | minus: hidden | at_least: 0 -%}
<section class="scheme-{{ s.color_scheme }} pad-bottom-l">
  <div class="container">
    <header class="page-head">
      <h1 class="page-head__title">{{ 'general.search.title' | t }}</h1>
      <form action="{{ routes.search_url }}" method="get" role="search" class="search-form" style="margin-top: 32px; max-width: 760px">
        <label for="SearchPageInput" class="visually-hidden">{{ 'general.search.title' | t }}</label>
        <input id="SearchPageInput" class="search-form__input" type="search" name="q" value="{{ search.terms | escape }}" placeholder="{{ 'general.search.placeholder' | t }}">
        <input type="hidden" name="options[prefix]" value="last">
        <button type="submit" class="icon-btn">{% render 'icon', name: 'search' %}<span class="visually-hidden">{{ 'general.search.submit' | t }}</span></button>
      </form>
      {%- if search.performed -%}
        <p class="t-small t-soft" style="margin-top: 18px" role="status">{{ 'general.search.results_count' | t: count: listed, terms: search.terms }}</p>
      {%- endif -%}
    </header>
    {{ results_html }}
  </div>
</section>
''', {"name": "Search results", "tag": "div", "settings": [scheme("ivory")]})

write(S + 'main-404.liquid', r'''
{%- assign s = section.settings -%}
{%- comment -%}
  An address the theme knows how to replace (a house page not created yet, a product or a collection under another handle,
  a policy not written yet): send the visitor to what exists instead of leaving them here.
{%- endcomment -%}
{%- liquid
  assign asked = request.path
  if routes.root_url != '/'
    assign asked = asked | remove_first: routes.root_url
  endif
  capture better
    render 'safe-url', url: asked
  endcapture
-%}
{%- if better != blank and better != asked and better != request.path -%}
  <script>window.location.replace({{ better | json }});</script>
{%- endif -%}
<script>
  (function () {
    var match = window.location.pathname.match(/\/pages\/([a-z0-9-]+)\/?$/);
    var known = ['philosophy', 'craft', 'founder', 'lookbook', 'size-guide', 'contact', 'faq'];
    if (match && known.indexOf(match[1]) !== -1) {
      window.location.replace({{ routes.all_products_collection_url | json }} + '?view=' + match[1]);
    }
  })();
</script>
<section class="not-found scheme-{{ s.color_scheme }}">
  <div class="container not-found__inner">
    <p class="not-found__code" aria-hidden="true">404</p>
    <h1 class="t-h2">{{ 'templates.404.title' | t }}</h1>
    <p class="t-soft">{{ 'templates.404.subtext' | t }}</p>
    <a class="btn btn--primary" href="{{ routes.all_products_collection_url }}">{{ 'cart.continue' | t }}</a>
  </div>
</section>
''', {"name": "Page not found", "tag": "div", "settings": [scheme("ivory")]})

write(S + 'main-password.liquid', r'''
{%- assign s = section.settings -%}
<div class="password-page scheme-{{ s.color_scheme }}">
  <main class="password-page__main" id="MainContent">
    <div class="password-page__inner">
      <span class="password-page__emblem">{% render 'emblem' %}</span>
      <p class="t-kicker t-label">{{ shop.name }}</p>
      <h1 class="password-page__title">{{ s.heading | default: shop.name | escape }}</h1>
      {%- if shop.password_message != blank -%}<p class="password-page__message t-lead">{{ shop.password_message }}</p>{%- endif -%}
      <div class="password-page__form">{% render 'newsletter-form', form_id: 'PasswordNewsletter' %}</div>
    </div>
  </main>
  <footer class="container footer__bottom" style="border: 0">
    <details>
      <summary class="text-link" style="cursor: pointer">{{ 'general.password.enter' | t }}</summary>
      {%- form 'storefront_password' -%}
        {%- if form.errors -%}<div class="form-message form-message--error" role="alert">{{ form.errors | default_errors }}</div>{%- endif -%}
        <div class="newsletter__field" style="margin-top: 12px">
          <label for="StorePassword" class="visually-hidden">{{ 'general.password.label' | t }}</label>
          <input class="input" type="password" id="StorePassword" name="password" autocomplete="current-password" placeholder="{{ 'general.password.label' | t }}">
          <button type="submit" class="newsletter__submit">{{ 'general.password.submit' | t }}{% render 'icon', name: 'arrow' %}</button>
        </div>
      {%- endform -%}
    </details>
    <span>&copy; {{ 'now' | date: '%Y' }} {{ shop.name }}</span>
  </footer>
</div>
''', {"name": "Password page", "settings": [
    {"type": "text", "id": "heading", "label": "Heading", "default": "Opening soon."},
    scheme("carbon")]})

def w(name, sections, order):
    json.dump({"sections": sections, "order": order}, open(T + name, 'w'), indent=2, ensure_ascii=False)
w('blog.json', {"main": {"type": "main-blog", "settings": {"show_excerpt": True, "color_scheme": "ivory"}}}, ["main"])
w('article.json', {"main": {"type": "main-article", "settings": {"show_author": False, "color_scheme": "ivory"}},
                   "newsletter": {"type": "newsletter", "settings": {"show_emblem": True, "heading": "Enter the HIDE world.", "text": "<p>New equipment, releases and notes from the Journal, sent to the list first.</p>", "legal": "<p>You can unsubscribe at any time.</p>", "color_scheme": "ivory", "padding_top": "l", "padding_bottom": "l"}}}, ["main", "newsletter"])
w('cart.json', {"main": {"type": "main-cart", "settings": {"color_scheme": "ivory"}},
                "reassurance": {"type": "reassurance", "blocks": {
                    "pay": {"type": "item", "settings": {"icon": "lock", "title": "Secure payment", "text": "<p>Encrypted checkout operated by Shopify.</p>"}},
                    "ship": {"type": "item", "settings": {"icon": "truck", "title": "Shipping", "text": "<p>Costs and delivery times are calculated at checkout for your address.</p>"}},
                    "ret": {"type": "item", "settings": {"icon": "return", "title": "Returns", "text": "<p>Read our <a href=\"/policies/refund-policy\">return policy</a>.</p>"}},
                    "help": {"type": "item", "settings": {"icon": "chat", "title": "Client services", "text": "<p><a href=\"/pages/contact\">Write to us</a> for any question about sizing or an order.</p>"}}},
                    "block_order": ["pay", "ship", "ret", "help"], "settings": {"heading": "", "color_scheme": "ivory", "padding_top": "m", "padding_bottom": "m"}}}, ["main", "reassurance"])
w('search.json', {"main": {"type": "main-search", "settings": {"color_scheme": "ivory"}}}, ["main"])
w('404.json', {"main": {"type": "main-404", "settings": {"color_scheme": "ivory"}}}, ["main"])
w('password.json', {"main": {"type": "main-password", "settings": {"heading": "Opening soon.", "color_scheme": "carbon"}}}, ["main"])
print('misc written')
