"""Assemble la maquette en une seule page autonome : python3 un-fichier.py sortie.html"""
import base64, pathlib, re, sys
D = pathlib.Path(__file__).parent
TYPES = {'.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'}
uri = lambda p: f'data:{TYPES[p.suffix]};base64,' + base64.b64encode(p.read_bytes()).decode()
html, css, js = ((D / f).read_text() for f in ('index.html', 'styles.css', 'app.js'))
css = re.sub(r'url\((fonts/[^)]+)\)', lambda m: f'url({uri(D / m[1])})', css)
html = re.sub(r'<link rel="preload"[^>]+>\n', '', html)
html = html.replace('<link rel="stylesheet" href="styles.css">', f'<style>\n{css}</style>')
html = re.sub(r'src="(img/[^"]+)"', lambda m: f'src="{uri(D / m[1])}"', html)
images = {p.stem: uri(p) for p in sorted((D / 'img').glob('*.webp')) if p.stem in re.findall(r"id:'([\w-]+)'", js)}
js = js.replace('src="img/${p.id}.webp"', 'src="${IMAGES[p.id]}"').replace('src="img/${id}.webp"', 'src="${IMAGES[id]}"')
js = js.replace("image('img/havre.jpg')", f"image('{uri(D / 'img/havre.jpg')}')")
table = '{\nconst IMAGES = {\n' + ''.join(f"  '{k}': '{v}',\n" for k, v in images.items()) + '};\n'
js = js.replace('{\n', table, 1)
html = html.replace('<script src="app.js"></script>', f'<script>\n{js}</script>')
assert 'src="img/' not in html and 'url(fonts' not in html
pathlib.Path(sys.argv[1]).write_text(html)
print(len(html) // 1024, 'Ko')
