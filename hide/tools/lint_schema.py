"""Keep the texts of the theme editor within what Shopify takes at import.

Theme Check accepts long labels, but a store refused three sections on 2026-12-07 (header, hero, product-duo): the only thing
that set them apart from the fifty-five it kept was the length of a setting label, of an option label or of an info text.
The limits below sit inside what that store did accept.

Shopify also refuses a whole file for one setting whose default is blank ("default can't be blank"): on 2026-12-08 the
store refused config/settings_schema.json for size_chart_note, and every theme pushed since 2026-12-06 had come up with
an empty settings_schema.json, so with no theme settings at all. A text setting with nothing to say has no default.
On 2026-12-10 the store refused fm-grid, and with it the home page (404), for a range with two values (1 to 2);
ranges of three values (2 to 4) are accepted. Two choices are a select.
Run after every change to a schema:

    python3 tools/lint_schema.py
"""
import glob
import json
import os
import re
import sys

THEME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'theme')
LIMITS = {'label': 60, 'option': 45, 'info': 150, 'content': 180, 'name': 25}
SCHEMA = re.compile(r'\{%-?\s*schema\s*-?%\}(.*?)\{%-?\s*endschema\s*-?%\}', re.S)
problems = []


def check(where, settings):
    for s in settings:
        sid = s.get('id', s.get('type'))
        for key in ('label', 'info', 'content'):
            v = s.get(key)
            if isinstance(v, str):
                if len(v) > LIMITS[key]:
                    problems.append(f'{where}: {key} of "{sid}" is {len(v)} characters (limit {LIMITS[key]}): {v}')
                odd = sorted(set(ch for ch in v if ord(ch) > 0x2000))
                if odd:
                    problems.append(f'{where}: {key} of "{sid}" holds unusual characters {odd}')
        if 'default' in s and isinstance(s['default'], str) and not s['default'].strip():
            problems.append(f'{where}: default of "{sid}" is blank: Shopify refuses the whole file; leave the default out')
        if s.get('type') == 'range' and (s['max'] - s['min']) / s.get('step', 1) < 2:
            problems.append(f'{where}: range "{sid}" has fewer than three values: Shopify refuses the section; use a select')
        for o in s.get('options', []):
            v = str(o.get('label', ''))
            if len(v) > LIMITS['option']:
                problems.append(f'{where}: option "{o.get("value")}" of "{sid}" is {len(v)} characters (limit {LIMITS["option"]}): {v}')


for path in sorted(glob.glob(os.path.join(THEME, 'sections', '*.liquid'))):
    m = SCHEMA.search(open(path).read())
    if not m:
        continue
    name = os.path.basename(path)
    schema = json.loads(m.group(1))
    for key in ('name',):
        if len(str(schema.get(key, ''))) > LIMITS['name']:
            problems.append(f'{name}: name is over {LIMITS["name"]} characters')
    check(name, schema.get('settings', []))
    for block in schema.get('blocks', []):
        if len(str(block.get('name', ''))) > LIMITS['name']:
            problems.append(f'{name}: block name "{block.get("name")}" is over {LIMITS["name"]} characters')
        check(f'{name} block {block.get("type")}', block.get('settings', []))
    for preset in schema.get('presets', []):
        if len(str(preset.get('name', ''))) > LIMITS['name']:
            problems.append(f'{name}: preset name "{preset.get("name")}" is over {LIMITS["name"]} characters')

for group in json.load(open(os.path.join(THEME, 'config', 'settings_schema.json'))):
    check(f'settings_schema {group.get("name")}', group.get('settings', []))

for p in problems:
    print(p)
print(f'schema texts: {len(problems)} over the limits')
sys.exit(1 if problems else 0)
