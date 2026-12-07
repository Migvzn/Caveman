#!/usr/bin/env python3
# python3 -I tools/report.py : assembles the audit report from the written parts (rep/*.html) and the measurement files (data/perf/*.json,
# nc/resp-*.json) into report/index.html, with compressed screenshots in report/img/. Every figure in a table comes from a file.
import json, os, re, subprocess, glob, html, sys

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.abspath(os.path.join(HERE, '..'))
if os.path.isdir(BASE + '/data'):      # layout committed in the repository: hide/audit/{tools,data,report-src,report}
    DATA, SRC, OUT = BASE + '/data', BASE + '/report-src', BASE + '/report'
else:                                  # working layout: a/, nc/, rep/, report/
    DATA, SRC, OUT = BASE + '/nc', BASE + '/rep', BASE + '/report'
SHOTS = DATA + '/shots'
os.makedirs(OUT + '/img', exist_ok=True)

def load(path):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None

def perf(label, kind):
    d = load(f'{DATA}/perf/{label}-{kind}.json')
    if d is not None:
        d['_label'], d['_kind'] = label, kind
    return d

def med(vals):
    v = sorted(x for x in vals if isinstance(x, (int, float)))
    return v[(len(v) - 1) // 2] if v else None

def fr(x, dec=0):
    if x is None:
        return '<span class="na">non mesuré</span>'
    s = f'{x:,.{dec}f}'.replace(',', ' ').replace('.', ',')
    return s

def ms(x):
    if x is None:
        return '<span class="na">non mesuré</span>'
    return f'{fr(x / 1000, 2)} s' if x >= 1000 else f'{fr(x)} ms'

def kb(x):
    if x is None:
        return '<span class="na">non mesuré</span>'
    return f'{fr(x / 1024, 1)} Mo' if x >= 1024 else f'{fr(x)} Ko'

def typ(d, name, what='kb'):
    bt = (d or {}).get('summary', {}).get('byType') or {}
    e = bt.get(name)
    if not e:
        return 0 if what == 'kb' else 0
    return e.get(what, 0)

def judge(v, good, mid, lower=True):
    if v is None:
        return ''
    if lower:
        return 'g' if v <= good else ('m' if v <= mid else 'b')
    return 'g' if v >= good else ('m' if v >= mid else 'b')

def cell(text, cls=''):
    return f'<td class="n {cls}">{text}</td>'

LOAD_ROWS = [
    ('Premier octet reçu', lambda d: ms(d['summary']['ttfb']), None),
    ('Premier affichage (FCP)', lambda d: ms(d['summary']['fcp']), lambda d: judge(d['summary']['fcp'], 1800, 3000)),
    ('Plus grand élément affiché (LCP)', lambda d: ms(d['summary']['lcp']), lambda d: judge(d['summary']['lcp'], 2500, 4000)),
    ('Décalages de mise en page (CLS)', lambda d: fr(d['summary']['cls'], 3), lambda d: judge(d['summary']['cls'], 0.1, 0.25)),
    ('Temps de blocage (TBT)', lambda d: ms(d['summary']['tbt']), lambda d: judge(d['summary']['tbt'], 200, 600)),
    ('Plus longue tâche', lambda d: ms(d['summary']['longestTask']), None),
    ('Blocage cumulé des images longues (LoAF)', lambda d: ms(med([r['load'].get('loafBlocking') for r in d['runs']])), None),
    ('Événement « load »', lambda d: ms(d['summary']['load']), None),
    ('Éléments dans la page (DOM)', lambda d: fr(d['summary']['dom']), None),
    ('Requêtes', lambda d: fr(d['summary']['requests']), None),
    ('Requêtes bloquées (domaines tiers)', lambda d: fr(d['summary']['failed']), None),
    ('Poids transféré', lambda d: kb(d['summary']['kb']), None),
    ('dont images', lambda d: f"{kb(typ(d, 'Image'))} · {typ(d, 'Image', 'n')}", None),
    ('dont vidéos', lambda d: f"{kb(typ(d, 'Media'))} · {typ(d, 'Media', 'n')}", None),
    ('dont scripts', lambda d: f"{kb(typ(d, 'Script'))} · {typ(d, 'Script', 'n')}", None),
    ('dont feuilles de style', lambda d: f"{kb(typ(d, 'Stylesheet'))} · {typ(d, 'Stylesheet', 'n')}", None),
    ('dont polices', lambda d: f"{kb(typ(d, 'Font'))} · {typ(d, 'Font', 'n')}", None),
    ('dont page HTML', lambda d: kb(typ(d, 'Document')), None),
]
SCROLL_ROWS = [
    ('Images par seconde', lambda d: fr(d['summary']['scrollFps'], 1), lambda d: judge(d['summary']['scrollFps'], 58, 50, lower=False)),
    ('Intervalle médian entre deux images', lambda d: f"{fr(d['summary']['scrollMedian'], 1)} ms", None),
    ('95 % des images en moins de', lambda d: f"{fr(d['summary']['scrollP95'], 1)} ms", lambda d: judge(d['summary']['scrollP95'], 18, 34)),
    ('Image la plus lente', lambda d: ms(d['summary']['scrollWorst']), lambda d: judge(d['summary']['scrollWorst'], 34, 100)),
    ('Images de plus de 25 ms', lambda d: f"{fr(d['summary']['scrollOver25pct'], 1)} %", lambda d: judge(d['summary']['scrollOver25pct'], 2, 10)),
    ('Images de plus de 50 ms', lambda d: fr(d['summary']['scrollOver50']), None),
    ('Images de plus de 100 ms', lambda d: fr(d['summary']['scrollOver100']), None),
    ('Blocage pendant le défilement', lambda d: ms(d['summary']['scrollTbt']), None),
    ('Images longues (LoAF) pendant le défilement', lambda d: f"{fr(d['summary']['scrollLoaf'])}, la pire {ms(d['summary']['scrollLoafWorst'])}", None),
    ('Décalages pendant le défilement (CLS)', lambda d: fr(d['summary']['scrollCls'], 3), lambda d: judge(d['summary']['scrollCls'], 0.1, 0.25)),
    ('Distance parcourue', lambda d: f"{fr(d['summary']['scrollReached'])} px", None),
]
def _moved(fn):
    # a scroll gesture that did not move the page measured nothing: show it as not measured instead of a flattering figure
    def g(d):
        if (d['summary'].get('scrollReached') or 0) < 500:
            raise ValueError('page did not scroll')
        return fn(d)
    return g
SCROLL_ROWS = [(l, _moved(f), (_moved(j) if j else None)) for l, f, j in SCROLL_ROWS]

def ixrow(name, label):
    def f(d):
        s = d['summary']
        if s.get(name + 'Ms') is None and s.get(name + 'Fps') is None:
            if name == 'menu' and d.get('_kind') == 'd' and not str(d.get('_label', '')).startswith('nc-'):
                return '<span class="na">sans objet</span>'      # no menu drawer on desktop: the links sit in the header
            return '<span class="na">non mesuré</span>'
        return f"{ms(s.get(name + 'Ms'))}<br><span class='sub'>{fr(s.get(name + 'Fps'), 1)} img/s · pire {ms(s.get(name + 'Worst'))}</span>"
    def j(d):
        return judge(d['summary'].get(name + 'Ms'), 200, 500)
    return (label, f, j)
IX_ROWS = [ixrow('menu', 'Ouverture du menu'), ixrow('search', 'Ouverture de la recherche'), ixrow('bag', 'Ouverture du panier')]

def table(cols, groups, note=''):
    # cols: list of (heading, data or None)
    head = ''.join(f'<th>{h}</th>' for h, _ in cols)
    body = ''
    for title, rows in groups:
        body += f'<tr class="grp"><th colspan="{len(cols) + 1}">{title}</th></tr>'
        for label, fn, jd in rows:
            tds = ''
            for _, d in cols:
                if d is None:
                    tds += cell('<span class="na">non mesuré</span>')
                    continue
                try:
                    v = fn(d)
                    c = jd(d) if jd else ''
                except Exception:
                    v, c = '<span class="na">non mesuré</span>', ''
                tds += cell(v, c or '')
            body += f'<tr><td>{label}</td>{tds}</tr>'
    return f'<div class="scroll"><table class="t perf"><thead><tr><th></th>{head}</tr></thead><tbody>{body}</tbody></table></div>{note}'

def lcp_notes(pairs):
    out = []
    for name, d in pairs:
        if not d:
            continue
        e = d['summary'].get('lcpEl') or {}
        what = {'video': 'image d\'attente d\'une vidéo', 'img': 'image', 'p': 'texte', 'h1': 'titre', 'h2': 'titre', 'div': 'bloc', 'span': 'texte'}.get(e.get('tag'), e.get('tag') or 'inconnu')
        out.append(f'<li><b>{name}</b> : {what}' + (f' <code>{html.escape(e.get("url"))}</code>' if e.get('url') else '') + (f', classe <code>{html.escape(e.get("cls"))}</code>' if e.get('cls') else '') + '</li>')
    return '<ul class="plain small">' + ''.join(out) + '</ul>' if out else ''

def perf_block(prefix, names, with_ix=True):
    cols, pairs = [], []
    for label, title in names:
        for kind, kt in (('d', 'ordinateur'), ('p', 'téléphone')):
            d = perf(prefix + label, kind)
            cols.append((f'{title}<br><span>{kt}</span>', d))
            pairs.append((f'{title}, {kt}', d))
    groups = [('Chargement', LOAD_ROWS), ('Défilement', SCROLL_ROWS)]
    if with_ix:
        groups.append(('Panneaux : délai de réponse, fluidité, image la plus lente', IX_ROWS))
    return table(cols, groups) + '<p class="small">Élément retenu comme plus grand élément affiché :</p>' + lcp_notes(pairs)

def lh_table():
    files = sorted(glob.glob(f'{DATA}/perf/lh-*.json'))
    if not files:
        return '<p class="na">Lighthouse : non exécuté.</p>'
    order = [('nc-home', 'NOClout, accueil'), ('nc-product', 'NOClout, fiche produit'), ('hide-home', 'HIDE, accueil (aperçu local)'), ('hide-product', 'HIDE, fiche produit (aperçu local)'), ('live-home', 'HIDE, boutique en ligne')]
    rows = ''
    for key, title in order:
        for form, ft in (('mobile', 'téléphone'), ('desktop', 'ordinateur')):
            d = load(f'{DATA}/perf/lh-{key}-{form}.json')
            if not d or 'categories' not in d:
                continue
            c = d['categories']; a = d['audits']
            def sc(k):
                v = (c.get(k) or {}).get('score')
                return '<span class="na">n/d</span>' if v is None else str(round(v * 100))
            def nv(k, f=ms):
                v = (a.get(k) or {}).get('numericValue')
                return f(v) if v is not None else '<span class="na">n/d</span>'
            p = (c.get('performance') or {}).get('score')
            rows += f'<tr><td>{title}</td><td>{ft}</td>{cell(sc("performance"), judge(p, 0.9, 0.5, lower=False) if p is not None else "")}{cell(nv("first-contentful-paint"))}{cell(nv("largest-contentful-paint"))}{cell(nv("total-blocking-time"))}{cell(nv("cumulative-layout-shift", lambda v: fr(v, 3)))}{cell(nv("speed-index"))}{cell(sc("accessibility"))}{cell(sc("best-practices"))}{cell(sc("seo"))}</tr>'
    first = load(files[0]) or {}
    cs = first.get('configSettings') or {}
    how = {'simulate': 'ralentissement calculé par l\'outil à partir d\'un chargement non bridé', 'devtools': 'ralentissement appliqué pendant le chargement', 'provided': 'sans ralentissement'}.get(cs.get('throttlingMethod'), cs.get('throttlingMethod') or 'non précisé')
    intro = f'<p>Lighthouse {html.escape(str(first.get("lighthouseVersion") or ""))}, exécuté sur cette machine, sans service externe. Méthode : {how}. Une seule exécution par page et par profil : à lire comme un ordre de grandeur, pas comme une mesure répétée.</p>'
    return intro + '<div class="scroll"><table class="t perf"><thead><tr><th>Page</th><th>Profil</th><th>Performance</th><th>FCP</th><th>LCP</th><th>TBT</th><th>CLS</th><th>Speed Index</th><th>Accessibilité</th><th>Bonnes pratiques</th><th>SEO</th></tr></thead><tbody>' + rows + '</tbody></table></div>'

def cov_table():
    order = [('nc-home', 'NOClout, accueil'), ('nc-product', 'NOClout, fiche produit'), ('hide-home', 'HIDE, accueil'), ('hide-product', 'HIDE, fiche produit')]
    rows, tops = '', ''
    for key, title in order:
        d = load(f'{DATA}/perf/cov-{key}-d.json')
        if not d:
            continue
        j, c = d['js'], d['css']
        rows += f'<tr><td>{title}</td>{cell(kb(j["totalKb"]))}{cell(kb(j["unusedKb"]))}{cell(str(j["unusedPct"]) + " %")}{cell(kb(c["totalKb"]))}{cell(kb(c["unusedKb"]))}{cell(str(c["unusedPct"]) + " %")}</tr>'
        t = ', '.join(f'<code>{html.escape(x["file"])}</code> {kb(x["unusedKb"])} sur {kb(x["totalKb"])}' for x in (d['jsTop'][:3] + d['cssTop'][:2]) if x['unusedKb'] > 4)
        if t:
            tops += f'<li><b>{title}</b> : {t}</li>'
    if not rows:
        return '<p class="na">Code inutilisé : non mesuré.</p>'
    return '<div class="scroll"><table class="t perf"><thead><tr><th>Page</th><th>Scripts chargés</th><th>non exécutés</th><th>part</th><th>Styles chargés</th><th>non appliqués</th><th>part</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="small">Tailles une fois décompressées, relevées sur ordinateur après chargement et défilement complet. Du code « non exécuté » peut servir à une interaction restée sans déclenchement pendant le test.</p><p class="small">Fichiers qui pèsent le plus dans le code inutilisé :</p><ul class="plain small">' + tops + '</ul>'

def resp_table():
    names = {'android': 'Téléphone Android, 412 px', 'tablet': 'Tablette verticale, 768 px', 'tablet-wide': 'Tablette horizontale, 1024 px', 'large': 'Grand écran, 1920 px'}
    pages = {'home': 'Accueil', 'collection': 'Collection', 'product': 'Fiche produit'}
    rows = ''
    for site, st in (('nc', 'NOClout'), ('hide', 'HIDE')):
        d = load(f'{DATA}/resp-{site}.json')
        if not d:
            continue
        for s in names:
            for p in pages:
                r = (d.get(s) or {}).get(p)
                if not r or r.get('error'):
                    continue
                side = '<span class="b">oui</span>' if r.get('sideways') else 'non'
                if site == 'hide':      # two demonstration products: a column count would say nothing about the layout
                    cols = f"cartes de {r['cardW']} × {r['cardH']} px, marge {r['edge']} px" if r.get('cardW') else '<span class="na">sans grille</span>'
                else:
                    cols = f"{r['columns']} × {r['cardW']} px, écart {r['gap']} px" if r.get('columns') else '<span class="na">sans grille</span>'
                hero = f"{r['heroH']} px sur {r['vh']} px" if r.get('heroH') else '<span class="na">sans objet</span>'
                if p == 'product':      # the first row found on a product page is the thumbnail rail or a suggestion block, not a grid
                    cols = '<span class="na">sans objet</span>'
                title = re.sub(r'(\d+(?:\.\d+)?)px', lambda m: f"{round(float(m.group(1)))} px", str(r.get('h1') or '')[:60])
                rows += f"<tr><td>{st}</td><td>{names[s]}</td><td>{pages[p]}</td><td class='n'>{cols}</td><td class='n'>{hero}</td><td class='n'>{r.get('headerH')} px</td><td class='n'>{html.escape(title)}</td><td class='n'>{side}</td></tr>"
    if not rows:
        return '<p class="na">Autres écrans : non mesuré.</p>'
    return '<div class="scroll"><table class="t perf"><thead><tr><th>Site</th><th>Écran</th><th>Page</th><th>Première rangée de produits</th><th>Premier écran</th><th>En-tête</th><th>Premier titre</th><th>Défilement horizontal parasite</th></tr></thead><tbody>' + rows + '</tbody></table></div><p class="small">HIDE est mesuré avec deux produits de démonstration : seules la taille des cartes et la marge sont significatives.</p>'

def compare_table():
    targets = {'Premier affichage (FCP)': '&lt; 1,8 s', 'Plus grand élément affiché (LCP)': '&lt; 2,5 s', 'Décalages de mise en page (CLS)': '&lt; 0,1', 'Temps de blocage (TBT)': '&lt; 200 ms',
               'Images par seconde': '60', '95 % des images en moins de': '&lt; 17 ms', 'Image la plus lente': '&lt; 34 ms', 'Images de plus de 25 ms': '&lt; 2 %', 'Ouverture du menu': '&lt; 200 ms', 'Ouverture du panier': '&lt; 200 ms',
               'Poids transféré': 'au plus bas', 'Requêtes': '', 'Éléments dans la page (DOM)': '&lt; 1 500', 'Images de plus de 50 ms': '0', 'Décalages pendant le défilement (CLS)': '&lt; 0,1'}
    pick = ['Premier affichage (FCP)', 'Plus grand élément affiché (LCP)', 'Décalages de mise en page (CLS)', 'Temps de blocage (TBT)', 'Poids transféré', 'Requêtes', 'Éléments dans la page (DOM)',
            'Images par seconde', '95 % des images en moins de', 'Image la plus lente', 'Images de plus de 25 ms', 'Images de plus de 50 ms', 'Décalages pendant le défilement (CLS)', 'Ouverture du menu', 'Ouverture du panier']
    allrows = {r[0]: r for r in LOAD_ROWS + SCROLL_ROWS + IX_ROWS}
    body = ''
    for kind, kt in (('p', 'Accueil · téléphone simulé'), ('d', 'Accueil · ordinateur')):
        ds = [perf('nc-home', kind), perf('hide-home', kind), perf('live-home', kind)]
        body += f'<tr class="grp"><th colspan="5">{kt}</th></tr>'
        for name in pick:
            label, fn, jd = allrows[name]
            tds = ''
            for d in ds:
                if d is None:
                    tds += cell('<span class="na">non mesuré</span>'); continue
                try:
                    v = fn(d); c = jd(d) if jd else ''
                except Exception:
                    v, c = '<span class="na">non mesuré</span>', ''
                tds += cell(v, c or '')
            body += f'<tr><td>{label}</td>{tds}{cell(targets.get(name, ""))}</tr>'
    return '<div class="scroll"><table class="t perf"><thead><tr><th></th><th>NOClout</th><th>HIDE<br><span>aperçu local, code actuel</span></th><th>HIDE<br><span>boutique en ligne</span></th><th>Objectif</th></tr></thead><tbody>' + body + '</tbody></table></div>' + "<p class='small'>Panneaux : délai entre le clic et la première image du panneau, puis fluidité de l'ouverture. Sur ordinateur, HIDE n'a pas de tiroir de menu : ses liens sont dans l'en-tête, et sa recherche répond en 40 ms.</p>"

# ---- figures -------------------------------------------------------------------------------------------------------------------
def jpg(src, name, width):
    dst = f'{OUT}/img/{name}.jpg'
    have = os.path.exists(SHOTS + '/' + src)      # the original captures are not committed: an image already converted is kept
    if have and (not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(SHOTS + '/' + src)):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', SHOTS + '/' + src, '-vf', f"scale='min({width},iw)':-2", '-q:v', '5', dst], check=False)
    return f'img/{name}.jpg' if os.path.exists(dst) else None

def figure(kind, items, caption):
    width = {'wide': 1280, 'duo': 960, 'trio': 760, 'phones': 520}[kind]
    cells = ''
    for src, alt in items:
        name = src.replace('/', '-').rsplit('.', 1)[0]
        p = jpg(src, name, width)
        if p:
            cells += f'<div class="shot"><img src="{p}" alt="{html.escape(alt)}" loading="lazy"><span>{html.escape(alt)}</span></div>'
    if not cells:
        return ''
    return f'<figure class="fig {kind}"><div class="shots">{cells}</div><figcaption>{caption}</figcaption></figure>'

FIGS = load(SRC + '/figs.json') or {}   # name -> [kind, [[file, label], ...], caption]

# ---- assembly ------------------------------------------------------------------------------------------------------------------
def part(name):
    p = f'{SRC}/{name}'
    return open(p, encoding='utf-8').read() if os.path.exists(p) else ''

body = part('part_top.html') + part('part_nc.html') + part('part_ncperf.html') + part('part_hide.html') + part('part_end.html')
NAMES = [('home', 'Accueil'), ('collection', 'Collection'), ('product', 'Fiche produit')]
subs = {
    '{{PERF_NC}}': perf_block('nc-', NAMES),
    '{{PERF_HIDE}}': perf_block('hide-', NAMES),
    '{{PERF_LIVE}}': perf_block('live-', [('home', 'Accueil')]),
    '{{PERF_COMPARE}}': compare_table(),
    '{{LH}}': lh_table(),
    '{{COV}}': cov_table(),
    '{{RESP}}': resp_table(),
}
extra = load(SRC + '/subs.json') or {}
subs.update(extra)
for k, v in subs.items():
    body = body.replace(k, v)
import re
def fig_sub(m):
    f = FIGS.get(m.group(1))
    return figure(*f) if f else ''
body = re.sub(r'\{\{FIG:([a-z0-9-]+)\}\}', fig_sub, body)
left = sorted(set(re.findall(r'\{\{[A-Z_:a-z0-9-]+\}\}', body)))
if left:
    print('UNFILLED', left, file=sys.stderr)

page = part('head.html').replace('{{BODY}}', body)
open(OUT + '/index.html', 'w', encoding='utf-8').write(page)
imgs = glob.glob(OUT + '/img/*.jpg')
print('written', OUT + '/index.html', len(page), 'bytes;', len(imgs), 'images,', round(sum(os.path.getsize(i) for i in imgs) / 1048576, 1), 'MB')
