import json, glob, sys
keys = ('ttfb','fcp','lcp','cls','tbt','longestTask','loaf','loafWorst','load','dom','requests','kb','scrollFps','scrollMedian','scrollP95','scrollWorst','scrollOver25pct','scrollOver50','scrollOver100','scrollTbt','scrollLoaf','scrollLoafWorst','scrollReached','scrollCls','menuMs','menuFps','menuWorst','searchMs','searchFps','bagMs','bagFps','bagWorst')
only = sys.argv[1] if len(sys.argv) > 1 else ''
for f in sorted(glob.glob('data/perf/*.json')):
    if 'cov-' in f or 'lh-' in f: continue
    if only and only not in f: continue
    d = json.load(open(f)); s = d['summary']
    print(s['label'], s['kind'], ' '.join(f"{k}={s.get(k)}" for k in keys if s.get(k) is not None))
    print('   lcpEl', json.dumps(s.get('lcpEl')), '| popup', [r.get('popup') for r in d['runs']], '| errs', [r.get('gotoError') or r.get('scrollError') for r in d['runs']])
    print('   byType', json.dumps(s.get('byType'))[:400])
