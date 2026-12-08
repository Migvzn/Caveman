#!/usr/bin/env python3
"""Installe Sillage dans un coffre Obsidian (Obsidian doit être fermé).

Usage : install.py <coffre> <dossier contenant main.js, manifest.json, styles.css et sillage.css>

- copie .obsidian dans .obsidian-avant-axon la première fois (retour en arrière possible) ;
- plugin dans .obsidian/plugins/axon, inscrit dans community-plugins.json ;
- thème dans .obsidian/snippets/sillage.css, activé ; les snippets « galaxie » et « axon » (ancien nom)
  sont désactivés, et axon.css retiré puisque sillage.css le remplace ;
- couleur d'accent lavande #aa88ff, texte à 14 px."""
import json
import os
import shutil
import subprocess
import sys
import time

PLUGIN_FILES = ("main.js", "manifest.json", "styles.css")


def read_json(path, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path, value):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(value, f, ensure_ascii=False, indent=2)


def main(vault, src):
    cfg = os.path.join(vault, ".obsidian")
    if not os.path.isdir(cfg):
        sys.exit("Pas de dossier .obsidian dans %s" % vault)
    for name in PLUGIN_FILES + ("sillage.css",):
        if not os.path.isfile(os.path.join(src, name)):
            sys.exit("Fichier manquant : %s" % name)

    for _ in range(40):
        if subprocess.run(["pgrep", "-x", "Obsidian"], capture_output=True).returncode != 0:
            break
        time.sleep(0.5)
    else:
        sys.exit("Obsidian tourne encore : rien n'est écrit.")

    backup = os.path.join(vault, ".obsidian-avant-axon")
    if not os.path.exists(backup):
        shutil.copytree(cfg, backup)
        print("Sauvegarde : .obsidian-avant-axon")

    plugin_dir = os.path.join(cfg, "plugins", "axon")
    os.makedirs(plugin_dir, exist_ok=True)
    for name in PLUGIN_FILES:
        shutil.copyfile(os.path.join(src, name), os.path.join(plugin_dir, name))

    community = os.path.join(cfg, "community-plugins.json")
    enabled = read_json(community, [])
    if "axon" not in enabled:
        enabled.append("axon")
    write_json(community, enabled)

    snippets = os.path.join(cfg, "snippets")
    os.makedirs(snippets, exist_ok=True)
    shutil.copyfile(os.path.join(src, "sillage.css"), os.path.join(snippets, "sillage.css"))
    old = os.path.join(snippets, "axon.css")
    if os.path.exists(old):
        os.remove(old)

    appearance_path = os.path.join(cfg, "appearance.json")
    appearance = read_json(appearance_path, {})
    snips = [s for s in appearance.get("enabledCssSnippets", []) if s not in ("galaxie", "axon")]
    if "sillage" not in snips:
        snips.append("sillage")
    appearance["enabledCssSnippets"] = snips
    appearance["accentColor"] = "#aa88ff"
    appearance["baseFontSize"] = 14
    appearance["theme"] = "obsidian"
    write_json(appearance_path, appearance)

    print("Sillage installé : plugin .obsidian/plugins/axon, thème snippets/sillage.css, galaxie désactivée (fichier gardé).")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
