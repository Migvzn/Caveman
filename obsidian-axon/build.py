#!/usr/bin/env python3
"""Assemble main.js, le fichier que charge Obsidian : three.js r150 (licence MIT) puis plugin.js.

Usage : build.py <three.min.js> <plugin.js> <main.js>
three.min.js doit être celui de three@0.150.1 (vérifié par son empreinte)."""
import hashlib
import sys

THREE_SHA256 = "72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272"
DEPRECATION = "console.warn( 'Scripts \"build/three.js\" and \"build/three.min.js\" are deprecated"


def main(three_path, plugin_path, out_path):
    raw = open(three_path, "rb").read()
    digest = hashlib.sha256(raw).hexdigest()
    if digest != THREE_SHA256:
        sys.exit("three.min.js inattendu (empreinte %s) : rien n'est écrit." % digest)
    three = raw.decode("utf-8")
    first, rest = three.split("\n", 1)
    if first.startswith(DEPRECATION):
        three = rest  # l'avertissement « deprecated » de r150 n'a pas sa place dans la console d'Obsidian
    plugin = open(plugin_path, encoding="utf-8").read()
    out = (
        "/* AXON pour Obsidian. Contient three.js r150 : Copyright 2010-2023 Three.js Authors, licence MIT. */\n"
        "if (typeof window !== 'undefined') delete window.__THREE__; // rechargement du plugin : pas d'avertissement « Multiple instances »\n"
        "var THREE = (function () {\n"
        "var module = { exports: {} }; var exports = module.exports; var define;\n"
        + three
        + "\nreturn module.exports;\n})();\n"
        + plugin
    )
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)
    print("main.js écrit : %d octets" % len(out.encode("utf-8")))


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*sys.argv[1:])
