#!/usr/bin/env python3
# python3 -I a/lhfail.py [filter] : for each full Lighthouse result, lists the audits that cost points in accessibility,
# best practices and SEO, and the heaviest performance findings. Reads data/perf/lh-*.json (full results, not the slimmed copies).
import json, glob, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
flt = sys.argv[1] if len(sys.argv) > 1 else ''
for f in sorted(glob.glob(os.path.join(HERE, '..', 'nc', 'perf', 'lh-*.json'))):
    name = os.path.basename(f)[3:-5]
    if flt and flt not in name:
        continue
    d = json.load(open(f, encoding='utf-8'))
    a = d.get('audits') or {}
    print('==', name, '| warnings:', (d.get('runWarnings') or [])[:2])
    for cat in ('accessibility', 'best-practices', 'seo'):
        c = (d.get('categories') or {}).get(cat) or {}
        bad = []
        for ref in c.get('auditRefs') or []:
            au = a.get(ref['id']) or {}
            if ref.get('weight', 0) > 0 and au.get('score') is not None and au['score'] < 1:
                items = ((au.get('details') or {}).get('items') or [])[:2]
                hint = '; '.join(str((i.get('node') or {}).get('snippet') or i.get('url') or i.get('description') or i.get('source', {}).get('url') or '')[:90] for i in items if isinstance(i, dict))
                bad.append(f"{ref['id']} ({au.get('title', '')[:60]}) [{hint}]")
        if bad:
            print('  ', cat, c.get('score'), '->', ' | '.join(bad)[:700])
    perf = []
    for k in ('render-blocking-resources', 'render-blocking-insight', 'unused-javascript', 'unused-css-rules', 'bootup-time', 'mainthread-work-breakdown', 'third-party-summary', 'largest-contentful-paint-element', 'lcp-breakdown-insight', 'total-byte-weight', 'dom-size', 'dom-size-insight'):
        au = a.get(k)
        if au and (au.get('displayValue') or au.get('numericValue')):
            perf.append(f"{k}: {au.get('displayValue') or round(au.get('numericValue'))}")
    print('   perf:', ' | '.join(perf)[:600])
