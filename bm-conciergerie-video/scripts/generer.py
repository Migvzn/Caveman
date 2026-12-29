#!/usr/bin/env python3
"""Génère les images de départ puis les plans vidéo avec HyperFrames / HeyGen.
Usage : generer.py images|videos [id ...]   (HF = commande hyperframes)"""
import json, os, subprocess, sys, shlex
from concurrent.futures import ThreadPoolExecutor
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
HF = shlex.split(os.environ.get("HF", "npx --yes hyperframes@0.10.81"))
C = json.load(open("scripts/plans.json"))
mode, ids = sys.argv[1], sys.argv[2:]
def run(p):
    if mode == "images":
        out = f"assets/images/{p['id']}.png"
        cmd = ["--type", "image", "--aspect", "9:16", "--prompt", p["image"] + " " + C["style"]]
    else:
        if not p["seconds"]: return p["id"], "image fixe"
        out = f"assets/plans/{p['id']}.mp4"
        cmd = ["--type", "video", "--first-frame", f"assets/images/{p['id']}.png",
               "--seconds", str(p["seconds"]), "--prompt", p["video"] + " " + C["motion"]]
    if os.path.exists(out): return p["id"], "déjà fait"
    r = subprocess.run(HF + ["media-use", "generate", *cmd, "--out", out], capture_output=True, text=True)
    s = r.stdout.strip()
    try:
        d = json.loads(s[s.index("{"):]); d.pop("_meta", None); s = json.dumps(d, ensure_ascii=False)
    except Exception: s = (s + " " + r.stderr)[-600:]
    return p["id"], s[:600]
todo = [p for p in C["plans"] if not ids or p["id"] in ids]
with ThreadPoolExecutor(3) as ex:
    for i, s in ex.map(run, todo): print("##", i, s, flush=True)
