"""List the first-party theme assets named in a saved page, so they can be fetched one by one. python3 -I."""
import re
import sys

raw = open(sys.argv[1], encoding='utf-8', errors='replace').read()
urls = set()
for m in re.finditer(r'(?:https?:)?//noclout\.fr/cdn/shop/t/\d+/assets/([A-Za-z0-9_.\-]+\.(?:css|js))\?v=\d+', raw):
    u = m.group(0)
    if u.startswith('//'):
        u = 'https:' + u
    urls.add((m.group(1), u))
for name, u in sorted(urls):
    print(name + '\t' + u)
