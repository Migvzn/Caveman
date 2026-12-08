#!/usr/bin/env python3
"""Assemble main.js, le fichier que charge Obsidian, à partir de plugin.js.

Usage : build.py <plugin.js> <main.js>
Le plugin n'a plus de dépendance : main.js est plugin.js précédé d'un bandeau."""
import sys


def main(plugin_path, out_path):
    plugin = open(plugin_path, encoding="utf-8").read()
    out = "/* Sillage pour Obsidian : tableau de bord du cahier des charges. */\n" + plugin
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)
    print("main.js écrit : %d octets" % len(out.encode("utf-8")))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
