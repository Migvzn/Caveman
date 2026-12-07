"""Static read of a saved storefront page. Run with python3 -I. Reads only; prints facts."""
import json
import re
import sys
from collections import Counter

path = sys.argv[1]
raw = open(path, encoding='utf-8', errors='replace').read()
print('html bytes', len(raw.encode('utf-8')))

m = re.search(r'Shopify\.theme\s*=\s*(\{.*?\});', raw)
print('Shopify.theme', m.group(1)[:400] if m else None)
m = re.search(r'Shopify\.shop\s*=\s*"([^"]+)"', raw)
print('Shopify.shop', m.group(1) if m else None)
for key in ('Shopify.locale', 'Shopify.currency', 'Shopify.country', 'Shopify.routes'):
    m = re.search(re.escape(key) + r'\s*=\s*([^;]{1,200});', raw)
    print(key, m.group(1) if m else None)
m = re.search(r'<html[^>]*>', raw)
print('html tag', m.group(0)[:300] if m else None)
m = re.search(r'<body[^>]*>', raw)
print('body tag', m.group(0)[:400] if m else None)
m = re.search(r'<title[^>]*>(.*?)</title>', raw, flags=re.S)
print('title', m.group(1).strip()[:200] if m else None)
for name in ('description', 'viewport', 'theme-color', 'generator'):
    m = re.search(r'<meta[^>]+name=["\']' + name + r'["\'][^>]*>', raw)
    print('meta', name, m.group(0)[:300] if m else None)

# sections in order
secs = re.findall(r'id="shopify-section-([^"]+)"[^>]*class="([^"]*)"', raw)
print('\nsections', len(secs))
for sid, cls in secs:
    print('  ', sid[:90], '|', cls[:90])

# scripts
scripts = re.findall(r'<script\b([^>]*)>(.*?)</script>', raw, flags=re.S)
ext = []
inline_bytes = 0
inline_json = 0
for attrs, body in scripts:
    src = re.search(r'\bsrc=["\']([^"\']+)', attrs)
    if src:
        ext.append((src.group(1), 'defer' in attrs, 'async' in attrs, 'module' in attrs))
    else:
        if 'json' in attrs:
            inline_json += len(body)
        else:
            inline_bytes += len(body)
print('\nscripts total', len(scripts), 'external', len(ext), 'inline js bytes', inline_bytes, 'inline json bytes', inline_json)
hosts = Counter()
for src, d, a, mod in ext:
    host = re.sub(r'^(https?:)?//', '', src).split('/')[0] if src.startswith(('http', '//')) else '(same origin)'
    hosts[host] += 1
    print('  ', ('defer ' if d else '') + ('async ' if a else '') + ('module ' if mod else ''), src[:170])
print('script hosts', dict(hosts))

# styles
links = re.findall(r'<link\b[^>]*>', raw)
css = [l for l in links if 'stylesheet' in l]
print('\nstylesheets', len(css))
for l in css:
    h = re.search(r'href=["\']([^"\']+)', l)
    print('  ', (h.group(1) if h else l)[:170])
pre = [l for l in links if 'preload' in l or 'preconnect' in l or 'dns-prefetch' in l or 'modulepreload' in l]
print('preloads/preconnects', len(pre))
for l in pre[:60]:
    print('  ', re.sub(r'\s+', ' ', l)[:220])
styles = re.findall(r'<style\b[^>]*>(.*?)</style>', raw, flags=re.S)
print('inline <style> blocks', len(styles), 'bytes', sum(len(s) for s in styles))
faces = re.findall(r'@font-face\s*\{[^}]*\}', raw)
print('font-face rules inline', len(faces))
fams = Counter(re.findall(r'font-family:\s*["\']?([^;"\'}]+)', ' '.join(faces)))
print('font families declared', dict(fams))
for f in faces[:14]:
    print('  ', re.sub(r'\s+', ' ', f)[:260])
roots = re.findall(r':root\s*\{([^}]*)\}', raw)
print('\n:root blocks', len(roots))
for r in roots[:3]:
    print(re.sub(r'\s+', ' ', r)[:3000])
    print('  ---')

# app blocks / extensions
exts = Counter(re.findall(r'cdn\.shopify\.com/extensions/[^/]+/([^/]+)/', raw))
print('\napp extensions', dict(exts))
apps = Counter(re.findall(r'shopify-app-block|shopify-block', raw))
print('app block markers', dict(apps))
custom = Counter(re.findall(r'<([a-z][a-z0-9]*-[a-z0-9-]+)[\s>]', raw))
print('custom elements', len(custom))
print('  ', dict(custom.most_common(70)))
imgs = re.findall(r'<img\b[^>]*>', raw)
print('\nimg tags', len(imgs), 'lazy', sum('loading="lazy"' in i for i in imgs), 'eager', sum('loading="eager"' in i for i in imgs), 'fetchpriority high', sum('fetchpriority="high"' in i for i in imgs), 'with srcset', sum('srcset' in i for i in imgs))
vids = re.findall(r'<video\b[^>]*>', raw)
print('video tags', len(vids))
for v in vids[:6]:
    print('  ', re.sub(r'\s+', ' ', v)[:300])
srcs = re.findall(r'<source\b[^>]*>', raw)
for s in srcs[:6]:
    print('  source', re.sub(r'\s+', ' ', s)[:260])
print('svg inline', len(re.findall(r'<svg\b', raw)), 'iframes', len(re.findall(r'<iframe\b', raw)))
# biggest contributors to HTML weight
big = sorted(((len(b), a[:80]) for a, b in scripts), reverse=True)[:8]
print('\nbiggest script blocks', big)
bigs = sorted((len(s) for s in styles), reverse=True)[:8]
print('biggest style blocks', bigs)
print('data: URIs bytes', sum(len(x) for x in re.findall(r'data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+', raw)))
for lib in ('gsap', 'ScrollTrigger', 'swiper', 'Swiper', 'lenis', 'Lenis', 'flickity', 'Flickity', 'splide', 'Splide', 'jquery', 'jQuery', 'alpine', 'x-data', 'photoswipe', 'PhotoSwipe', 'aos', 'barba', 'swup', 'locomotive', 'three', 'lottie', 'klaviyo', 'gtm', 'googletagmanager', 'facebook', 'tiktok', 'hotjar', 'clarity', 'judge.me', 'loox', 'okendo', 'yotpo', 'rebuy', 'globo', 'pagefly', 'gempages', 'shogun', 'replo', 'instant', 'view-transition', 'speculationrules', 'instant.page', 'turbo'):
    n = len(re.findall(re.escape(lib), raw))
    if n:
        print('  mention', lib, n)
