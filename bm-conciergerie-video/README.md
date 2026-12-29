# BM Conciergerie, film publicitaire vertical (30 s)

Film 9:16 (1080 × 1920, 30 images/s) monté avec [HyperFrames](https://hyperframes.heygen.com) : du HTML rendu en MP4.

## Le film

| Temps | Image | Source |
|---|---|---|
| 0 à 5 s | Appartement vide, clés sur la table | `assets/plans/s1-cles.mp4` |
| 5 à 11 s | Les volets s'ouvrent, la lumière entre | `assets/plans/s2-volets.mp4` |
| 11 à 13,5 s | Gros plan sur les clés | `assets/plans/s3-cles-gros-plan.mp4`, recadrage de `s1-cles` |
| 13,5 à 17 s | Livret d'accueil sur téléphone, en vrai texte | `compositions/telephone.html` |
| 17 à 21 s | Espace propriétaire sur téléphone, en vrai texte | `compositions/espace.html` |
| 21 à 27 s | Falaises normandes à l'aube, fondu au blanc | `assets/plans/s5-cote.mp4` |
| 26,6 à 30 s | Carte de fin | `compositions/fin.html` |

Version sans personnages, choisie le 29 décembre 2026 : l'offre gratuite de HyperFrames a accepté quatre demandes de plans, puis a demandé l'offre Pro. Les plans non générés (draps, photographe, ampoule, rue normande, remise des clés, propriétaire) restent décrits dans `scripts/plans.json`.

L'écran « Espace propriétaire » est une illustration avec les mots du site, pas une capture. Les bruits de volets, de clés et de valise manquent : le catalogue gratuit n'en propose pas.

## Commandes

```bash
npx hyperframes auth login --device        # connexion HeyGen
python3 scripts/generer.py                 # génère les plans manquants (scripts/plans.json)
python3 scripts/voix.py <dossier-kokoro>   # voix off locale (pip install kokoro-onnx soundfile)
npm run check
npm run render
```

`assets/audio/piano.wav` n'est pas versionné. Pour le retrouver :
`npx hyperframes media-use resolve --type bgm --intent "soft solo piano, warm, calm, minimal" --project .`

## Sources

- **Plans** : HeyGen Video, via HyperFrames, à partir des textes de `scripts/plans.json`.
- **Voix** : Kokoro, voix française `ff_siwis`. « BM » et « Airbnb » sont écrits phonétiquement dans `scripts/voix.py`.
- **Piano** : catalogue HeyGen.
- **Police** : Manrope (SIL OFL), la même que sur bmconciergerie.fr.
