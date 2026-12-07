#!/usr/bin/env python3
# python3 -I tools/compare.py : before and after, side by side, from before/perf and data/perf (run from hide/audit).
# Prints one Markdown table per page and profile. Times in ms, weight in KiB.
import json, os
ROWS = [
    ('Premier affichage (FCP)', 'fcp', 'ms'),
    ('Plus grand élément (LCP)', 'lcp', 'ms'),
    ('Décalage de mise en page (CLS)', 'cls', ''),
    ('Temps de blocage (TBT)', 'tbt', 'ms'),
    ('Requêtes', 'requests', ''),
    ('Poids transféré', 'kb', 'Kio'),
    ('Éléments dans la page', 'dom', ''),
    ('Défilement, images par seconde', 'scrollFps', ''),
    ('Défilement, pire image', 'scrollWorst', 'ms'),
    ('Ouverture du menu', 'menuMs', 'ms'),
    ('Ouverture de la recherche', 'searchMs', 'ms'),
    ('Ouverture du panier', 'bagMs', 'ms'),
]
PAGES = [('home', 'Accueil'), ('collection', 'Collection'), ('product', 'Fiche produit')]
KINDS = [('d', 'ordinateur'), ('p', 'téléphone simulé')]


def load(folder, page, kind):
    p = os.path.join(folder, 'perf', 'hide-%s-%s.json' % (page, kind))
    if not os.path.exists(p):
        return None
    return json.load(open(p, encoding='utf-8')).get('summary', {})


def fmt(v, unit):
    if v is None:
        return 'non mesuré'
    if isinstance(v, float) and not v.is_integer():
        v = round(v, 2 if v < 1 else 1)
    else:
        v = int(v)
    return ('%s %s' % (v, unit)).strip()


for page, title in PAGES:
    for kind, kname in KINDS:
        a, b = load('before', page, kind), load('data', page, kind)
        if a is None or b is None:
            continue
        print('\n### %s, %s\n' % (title, kname))
        print('| Mesure | Avant | Après |')
        print('| --- | --- | --- |')
        for label, key, unit in ROWS:
            if a.get(key) is None and b.get(key) is None:
                continue
            print('| %s | %s | %s |' % (label, fmt(a.get(key), unit), fmt(b.get(key), unit)))
