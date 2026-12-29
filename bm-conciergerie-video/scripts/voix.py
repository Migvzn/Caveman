#!/usr/bin/env python3
"""Voix off française locale (Kokoro, voix ff_siwis). Usage : voix.py <dossier du modèle kokoro>"""
import os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# Orthographe phonétique pour « BM » et « Airbnb » ; max = secondes disponibles dans la scène
L = [("v1", "Votre logement pourrait accueillir des voyageurs. Mais qui s'en occupe ?", 4.6),
     ("v2", "Photos, ménage, linge, petite maintenance : on s'en charge.", 5.3),
     ("v3", "Vos voyageurs reçoivent leurs clés, et leur livret d'accueil sur leur téléphone.", 5.4),
     ("v4", "Vos comptes rendus sont dans votre espace propriétaire. Une question ? Vous nous parlez directement.", 6.4),
     ("v5", "Bé ème Conciergerie. Vous gardez la main sur Èrbi-ène-bi, nous nous occupons de votre logement.", 5.6)]
k = Kokoro(f"{sys.argv[1]}/kokoro-v1.0.onnx", f"{sys.argv[1]}/voices-v1.0.bin")
def coupe(a, sr):
    i = np.where(np.abs(a) > 0.01)[0]; return a[max(0, i[0]-int(.04*sr)):i[-1]+int(.12*sr)]
for n, t, m in L:
    v = 0.92
    while True:
        a, sr = k.create(t, voice="ff_siwis", speed=v, lang="fr-fr"); a = coupe(a, sr)
        if len(a)/sr <= m or v > 1.15: break
        v += 0.03
    sf.write(f"assets/audio/{n}.wav", a, sr); print(n, f"{len(a)/sr:.2f}s / {m}s, vitesse {v:.2f}")
