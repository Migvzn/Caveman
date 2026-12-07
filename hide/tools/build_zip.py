#!/usr/bin/env python3
"""python3 tools/build_zip.py : writes dist/hide-theme.zip from theme/ (run from the hide/ folder).

The content of theme/ sits at the root of the archive, which is what Shopify expects on import.
Only the folders Shopify reads are packed. Files are added in name order so two builds of the same
theme give the same archive.
"""
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEME = os.path.join(ROOT, 'theme')
OUT = os.path.join(ROOT, 'dist', 'hide-theme.zip')
FOLDERS = ('assets', 'blocks', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates')
STORED = ('.mp4', '.webm', '.jpg', '.jpeg', '.png', '.webp', '.avif', '.woff2', '.woff')


def main():
    files = []
    for folder in FOLDERS:
        base = os.path.join(THEME, folder)
        if not os.path.isdir(base):
            continue
        for here, dirs, names in os.walk(base):
            dirs.sort()
            for name in sorted(names):
                if name.startswith('.'):
                    continue
                full = os.path.join(here, name)
                files.append((os.path.relpath(full, THEME).replace(os.sep, '/'), full))
    if not any(rel == 'layout/theme.liquid' for rel, _ in files):
        sys.exit('layout/theme.liquid is missing: nothing written')
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + '.tmp'
    with zipfile.ZipFile(tmp, 'w') as z:
        for rel, full in files:
            info = zipfile.ZipInfo(rel, date_time=(2026, 1, 1, 0, 0, 0))
            info.external_attr = 0o644 << 16
            already_packed = rel.lower().endswith(STORED)
            info.compress_type = zipfile.ZIP_STORED if already_packed else zipfile.ZIP_DEFLATED
            with open(full, 'rb') as fh:
                z.writestr(info, fh.read())
    os.replace(tmp, OUT)
    print('%s: %d files, %.1f KB' % (os.path.relpath(OUT, ROOT), len(files), os.path.getsize(OUT) / 1024))


if __name__ == '__main__':
    main()
