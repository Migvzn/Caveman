# HIDE — edit TikTok (Remotion)

Edit de 10,5 s, 1920 × 1080, 30 i/s, monté plan pour plan sur le rythme d'un edit BJJ de référence
(TikTok de @branlovesbjj, « BITE. », son original, inspiration @nomad.vfx), avec « HIDE » à la place de « BITE »
et une panthère noire à la place des animaux.

## Lancer

```bash
npm i
npx remotion studio                       # aperçu
npx remotion render HideEdit out/hide-edit.mp4 --crf 16 --browser-executable=/opt/pw-browsers/chromium
```

Sans accès à remotion.media, passer le Chromium installé avec `--browser-executable`.

## Fichiers à placer dans `public/media/` (non versionnés)

| Fichier | Contenu |
|---|---|
| `footage.mp4` | la vidéo de combat fournie (réencodée en H.264, une image clé toutes les 6 images, sans son) |
| `sound.m4a` | le son de l'edit de référence |
| `panther-stare.jpg`, `panther-eye.jpg`, `panther-branch.jpg`, `panther-walk.jpg` | photos de panthère noire, Wikimedia Commons (voir crédits) |

## Structure

- `src/HideEdit.tsx` : la liste des plans (`SHOTS`), avec les numéros d'image des coupes repris de la référence, et le mot affiché (`WORD`).
- `src/theme.ts` : la police HIDE Grotesk, la couleur de la carte (`ACCENT`), les traitements noir et blanc (`LOOKS`).
- `src/components/` : plans vidéo et photo, carte « HIDE » découpée, logo de fin, grain et vignettage.

## Crédits des photos de panthère (Wikimedia Commons)

À citer dans la légende du post :

- « Black Panther.JPG », Rute Martins (Leoa's Photography), CC BY-SA 3.0
- « Black Leopard (14755011224).jpg », Smudge 9000, CC BY-SA 2.0
- « Black Panther - India.jpg », Davidvraju, CC BY-SA 4.0
- « The Phantom of the Forest!.jpg », Dheerajmnanda, CC BY-SA 4.0

Photos recadrées, passées en noir et blanc et animées pour ce montage.
