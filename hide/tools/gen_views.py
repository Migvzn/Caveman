"""Builds the views that let the house pages open before any page exists in the store.

Shopify renders templates/collection.<name>.json when the catalogue address carries ?view=<name>.
Each view is a copy of the matching page template (page.<name>.json), with the one section that needs
a real page (its title and its text) replaced by a heading that carries its own words.
Run it again after editing a page template: python3 tools/gen_views.py
"""
import json
import os

T = '/home/user/Caveman/hide/theme/templates/'

# What stands in for the page's own title and text, where the page template relies on them.
HEADINGS = {
    'size-guide': {
        'kicker': '',
        'title': 'Guide des tailles',
        'intro': '<p>Trouvez votre taille à partir de votre taille et de votre poids</p>',
        'starter': 'none', 'overlay': 0, 'overlay_header': False, 'color_scheme': 'ivory',
    },
}

VIEWS = ['philosophy', 'craft', 'founder', 'lookbook', 'size-guide', 'contact', 'faq']

for name in VIEWS:
    source = T + 'page.' + name + '.json'
    if not os.path.exists(source):
        print('skipped (no page template):', name)
        continue
    data = json.load(open(source))
    sections, order = {}, []
    for key in data['order']:
        section = data['sections'][key]
        if section['type'] == 'main-page':
            if name in HEADINGS:
                sections['hero'] = {'type': 'page-hero', 'settings': HEADINGS[name]}
                order.append('hero')
            continue
        sections[key] = section
        order.append(key)
    out = {'sections': sections, 'order': order}
    with open(T + 'collection.' + name + '.json', 'w') as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
        f.write('\n')
    print('view written:', name, order)
