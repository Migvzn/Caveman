"""Read motion and layout facts out of saved stylesheets. python3 -I cssmotion.py <dir> [file ...]. Prints counts only."""
import os
import re
import sys
from collections import Counter

d = sys.argv[1]
names = sys.argv[2:] or sorted(n for n in os.listdir(d) if n.endswith('.css'))
tot = Counter()
for n in names:
    css = open(os.path.join(d, n), encoding='utf-8', errors='replace').read()
    css_nc = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    print(f'\n===== {n} ({len(css)} bytes, {css_nc.count("{")} blocks)')
    trans = re.findall(r'(?<![-\w])transition\s*:\s*([^;}]+)', css_nc)
    durs = Counter()
    eases = Counter()
    props = Counter()
    for t in trans:
        for part in re.split(r',(?![^(]*\))', t):
            part = part.strip()
            for dm in re.findall(r'(?<![\w.])(\d*\.?\d+m?s)\b', part)[:1]:
                durs[dm] += 1
            e = re.search(r'cubic-bezier\([^)]*\)|steps\([^)]*\)|ease-in-out|ease-in|ease-out|linear|ease|var\(--[\w-]*(?:ease|timing|bezier|curve)[\w-]*\)', part)
            eases[e.group(0) if e else '(default ease)'] += 1
            p = re.match(r'([a-z-]+|var\([^)]+\))', part)
            if p:
                props[p.group(1)] += 1
    print(' transitions', len(trans), '| durations', dict(durs.most_common(12)))
    print('   easings', dict(eases.most_common(10)))
    print('   properties', dict(props.most_common(14)))
    for k in ('transition-duration', 'transition-timing-function', 'animation-duration', 'animation-timing-function'):
        vals = Counter(v.strip() for v in re.findall(k + r'\s*:\s*([^;}]+)', css_nc))
        if vals:
            print('  ', k, dict(vals.most_common(8)))
    anims = Counter(v.strip() for v in re.findall(r'(?<![-\w])animation\s*:\s*([^;}]+)', css_nc))
    print(' animations', sum(anims.values()), dict(anims.most_common(14)))
    kfs = re.findall(r'@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)', css_nc)
    print(' keyframes', len(kfs), [k for k, _ in kfs][:40])
    kprops = Counter()
    for _, body in kfs:
        for p in re.findall(r'([a-z-]+)\s*:', body):
            kprops[p] += 1
    print('   keyframe properties', dict(kprops.most_common(14)))
    vars_ = re.findall(r'(--[\w-]*(?:duration|ease|easing|timing|transition|delay|bezier|speed)[\w-]*)\s*:\s*([^;}]+)', css_nc)
    seen = {}
    for k, v in vars_:
        seen.setdefault(k, v.strip())
    print(' motion variables', len(seen), dict(list(seen.items())[:24]))
    mq = Counter(re.sub(r'\s+', ' ', m.strip()) for m in re.findall(r'@media\s*([^{]+)\{', css_nc))
    print(' media queries', sum(mq.values()), dict(mq.most_common(12)))
    for label, pat in (('will-change', r'will-change\s*:\s*([^;}]+)'), ('backdrop-filter', r'backdrop-filter\s*:\s*([^;}]+)'), ('filter', r'(?<![-\w])filter\s*:\s*([^;}]+)'),
                       ('position:sticky', r'position\s*:\s*sticky'), ('scroll-snap-type', r'scroll-snap-type\s*:\s*([^;}]+)'), ('content-visibility', r'content-visibility\s*:\s*([^;}]+)'),
                       ('view-transition', r'view-transition[\w-]*\s*:\s*([^;}]+)'), ('@view-transition', r'@view-transition'), ('scroll-behavior', r'scroll-behavior\s*:\s*([^;}]+)'),
                       ('animation-timeline', r'animation-timeline\s*:\s*([^;}]+)'), ('@container', r'@container'), ('prefers-reduced-motion', r'prefers-reduced-motion'),
                       ('aspect-ratio', r'aspect-ratio\s*:\s*([^;}]+)'), ('box-shadow', r'box-shadow\s*:\s*([^;}]+)'), ('border-radius', r'border-radius\s*:\s*([^;}]+)'),
                       ('font-family', r'font-family\s*:\s*([^;}]+)'), ('letter-spacing', r'letter-spacing\s*:\s*([^;}]+)')):
        c = Counter(re.sub(r'\s+', ' ', (v if isinstance(v, str) else '').strip())[:70] for v in re.findall(pat, css_nc))
        if c:
            print(f'  {label} x{sum(c.values())}', dict(c.most_common(7)))
        tot[label] += sum(c.values())
print('\nTOTAL', dict(tot))
