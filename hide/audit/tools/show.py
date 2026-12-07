"""Print chosen parts of a saved audit file, compactly. python3 show.py <file.json> <path.to.key> [max chars]"""
import json
import sys

data = json.load(open(sys.argv[1], encoding='utf-8'))
limit = int(sys.argv[3]) if len(sys.argv) > 3 else 3000
for path in sys.argv[2].split(','):
    cur = data
    for part in path.split('.'):
        if isinstance(cur, list):
            cur = cur[int(part)]
        else:
            cur = cur.get(part) if isinstance(cur, dict) else None
        if cur is None:
            break
    s = json.dumps(cur, ensure_ascii=False, separators=(',', ':'))
    print(f'--- {path}\n{s[:limit]}')
