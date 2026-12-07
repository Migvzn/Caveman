#!/usr/bin/env python3
# python3 -I lhslim.py <source dir> <destination dir> : keeps, from each Lighthouse result (lh-*.json, 0.5 to 1 MB each), only what
# the report reads and what describes the test conditions, so the results can be committed without their bulk.
import json, glob, os, sys
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
AUDITS = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index',
          'interactive', 'server-response-time', 'total-byte-weight', 'dom-size', 'bootup-time', 'mainthread-work-breakdown',
          'unused-javascript', 'unused-css-rules', 'render-blocking-resources', 'modern-image-formats', 'uses-responsive-images',
          'offscreen-images', 'third-party-summary', 'largest-contentful-paint-element', 'color-contrast', 'tap-targets', 'target-size']
SETTINGS = ['formFactor', 'throttlingMethod', 'throttling', 'screenEmulation', 'emulatedUserAgent', 'onlyCategories', 'locale']
n = 0
for f in sorted(glob.glob(os.path.join(src, 'lh-*.json'))):
    try:
        d = json.load(open(f, encoding='utf-8'))
    except Exception as e:
        print('skipped', os.path.basename(f), e)
        continue
    a = d.get('audits') or {}
    out = {
        'lighthouseVersion': d.get('lighthouseVersion'), 'fetchTime': d.get('fetchTime'), 'requestedUrl': d.get('requestedUrl'),
        'finalDisplayedUrl': d.get('finalDisplayedUrl'), 'runWarnings': d.get('runWarnings'),
        'environment': {k: (d.get('environment') or {}).get(k) for k in ('hostUserAgent', 'benchmarkIndex')},
        'configSettings': {k: (d.get('configSettings') or {}).get(k) for k in SETTINGS},
        'categories': {k: {'score': v.get('score')} for k, v in (d.get('categories') or {}).items()},
        'audits': {k: {x: a[k].get(x) for x in ('score', 'numericValue', 'numericUnit', 'displayValue')} for k in AUDITS if k in a},
    }
    json.dump(out, open(os.path.join(dst, os.path.basename(f)), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    n += 1
print('slimmed', n, 'files into', dst)
