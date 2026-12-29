#!/usr/bin/env python3
"""Génère les plans vidéo avec HyperFrames / HeyGen, à partir de scripts/plans.json.
Usage : generer.py [id ...]     (variable HF = commande hyperframes)
Un plan déjà présent dans assets/plans/ n'est pas refait : le supprimer pour le regénérer."""
import json, os, shlex, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HF = shlex.split(os.environ.get("HF", "npx --yes hyperframes@0.10.81"))
C = json.load(open("scripts/plans.json"))
def run(p):
    out = f"assets/plans/{p['id']}.mp4"
    if os.path.exists(out): return p["id"], "déjà fait"
    prompt = " ".join([p["texte"], p["video"], p.get("style", C["style"])]).strip()
    r = subprocess.run(HF + ["media-use", "generate", "--type", "video", "--aspect", "9:16", "--seconds", str(p["seconds"]),
                             "--prompt", prompt, "--out", out], capture_output=True, text=True)
    s = r.stdout
    try:
        d = json.loads(s[s.index("{"):])
        return p["id"], f"ok, {d['credits']} crédits" if d.get("ok") else str(d.get("error"))[:400]
    except Exception: return p["id"], (s + r.stderr)[-400:]
todo = [p for p in C["plans"] if not sys.argv[1:] or p["id"] in sys.argv[1:]]
with ThreadPoolExecutor(3) as ex:
    for i, s in ex.map(run, todo): print("##", i, s, flush=True)
