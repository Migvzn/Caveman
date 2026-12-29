# BM Conciergerie, film publicitaire vertical (30 s)

Film 9:16 (1080 × 1920, 30 images/s) monté avec [HyperFrames](https://hyperframes.heygen.com) : du HTML rendu en MP4.

## État des plans

| Scène | Plan | État |
|---|---|---|
| 1 | `s1-cles` : appartement vide, clés sur la table | généré |
| 2 | `s2-volets` : les volets s'ouvrent | généré |
| 2 | `s2-draps`, `s2-photographe` | à générer (remplacés par du stock) |
| 2 | `s2-ampoule` | à générer (absent de la v1) |
| 3 | `s3-rue` | à générer (remplacé par du stock, rue non normande) |
| 3 | `s3-remise` | à générer (absent de la v1) |
| 3 | Livret d'accueil sur téléphone | fait, en vrai texte (`compositions/telephone.html`) |
| 4 | `s4-proprietaire` | à générer (remplacé par le salon de la scène 2) |
| 5 | `s5-cote` : falaises normandes | généré |
| 5 | Carte de fin | faite (`compositions/fin.html`) |

L'offre gratuite de HyperFrames a accepté quatre demandes de plans, puis a demandé l'offre Pro.

Les bruits de volets, de clés et de valise manquent encore : le catalogue gratuit n'en propose pas.

## Commandes

```bash
npx hyperframes auth login --device        # connexion HeyGen
python3 scripts/generer.py                 # génère les plans manquants (scripts/plans.json)
python3 scripts/voix.py <dossier-kokoro>   # voix off locale (pip install kokoro-onnx soundfile)
npm run check
npm run render
```

Après génération, remplacer dans `index.html` les fichiers `assets/stock/…` par `assets/plans/…`.

## Sources

- **Plans** : HeyGen Video, via HyperFrames, à partir des textes de `scripts/plans.json`.
- **Voix** : Kokoro, voix française `ff_siwis`. « BM » et « Airbnb » sont écrits phonétiquement dans `scripts/voix.py`.
- **Piano** : catalogue HeyGen (`assets/audio/piano.wav`, non versionné).
- **Stock provisoire** : Mixkit, clips 4029, 1247 et 27795 (`assets/stock/`, non versionnés).
- **Police** : Manrope (SIL OFL), la même que sur bmconciergerie.fr.
