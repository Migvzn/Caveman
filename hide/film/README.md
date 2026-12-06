# HIDE — teaser vidéo (Remotion)

Le film de marque de HIDE au format vertical (1080 × 1920, 30 images par seconde, 14 secondes), pensé pour une story ou un reel Instagram. Le fichier rendu est dans `../brand/hide-teaser-9x16.mp4`.

## Ce que montre le film

1. **L'emblème** sur fond pourpre, avec « Maison de Jiu-Jitsu ».
2. **Le titre** « The art of Jiu-Jitsu. », qui s'écrit comme les titres du site.
3. **Trois photographies** accrochées au mur pourpre, comme dans le lookbook : le kimono, le col, le sac.
4. **La signature :** l'emblème, HIDE, « The Signature Collection ».

- **Pas de son.** Aucune musique n'est fournie : ajoutez-la dans Instagram, qui gère les droits.
- **Pas de prix, de date ni d'adresse :** rien qui ne soit confirmé.
- **Mêmes éléments que le site :** couleurs, polices (Carattere, Cormorant Garamond, Manrope) et photographies.

## Modifier et rendre

```bash
cd film
npm install
npx remotion studio          # aperçu et montage dans le navigateur
npx remotion render Teaser ../brand/hide-teaser-9x16.mp4
```

- **Textes et durées :** `src/Teaser.tsx` (ordre des scènes, photos, légendes).
- **Scènes :** `src/scenes/` (`Emblem`, `Title`, `Plate`, `Signature`).
- **Couleurs et polices :** `src/house.ts`.
- **Photos et polices :** `public/`. Pour changer une photo, déposez-la dans `public/` et changez son nom dans `src/Teaser.tsx`.

Dans un conteneur sans carte graphique, ajoutez `--gl=swangle`. Si Remotion ne peut pas télécharger son navigateur, indiquez-en un avec `--browser-executable=`.

Remotion est gratuit pour les particuliers et les équipes de trois personnes au plus ; au-delà, une licence est nécessaire (remotion.dev/license).
