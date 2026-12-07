# HIDE : consignes pour Claude

Ce dossier contient le thème Shopify de HIDE (`theme/`), son aperçu local
(`preview/`), les mesures (`audit/`) et l'archive à importer dans Shopify
(`dist/hide-theme.zip`). Le mode d'emploi pour le propriétaire est `README.md`.

## Avant de toucher au design

1. Lire `DESIGN.md`. C'est le système visuel de HIDE : couleurs, caractère,
   tailles, rayons, composants, ce qu'on fait et ce qu'on ne fait pas. Il passe
   avant toute recommandation d'un skill ou d'un outil. Si une valeur change
   dans le code, elle change dans `DESIGN.md` dans le même envoi.
2. Les skills de design et de sécurité sont dans `.claude/skills/` à la racine
   du dépôt. Chacun a un fichier `SOURCE.md` qui dit d'où il vient et ce qui a
   été laissé de côté. Leur emploi ici :
   - `hallmark` : relecture d'un écran contre ses règles (titres, couleurs,
     mise en page, mouvement) avant de livrer.
   - `huashu-design` : sa méthode de relecture (regarder ses propres captures,
     nommer les trois pires défauts, corriger, recommencer) et sa liste de
     décorations de gabarit à retirer. Le reste du skill vise des maquettes et
     des présentations, pas une boutique en ligne.
   - `ui-ux-pro-max` : ses règles d'ergonomie et d'accessibilité. Ses conseils
     de style pour le luxe (verre dépoli, noir et or) ne s'appliquent pas à
     HIDE : `DESIGN.md` les exclut.
   - `security-review` : sa liste de contrôle, adaptée à un thème Shopify
     (valeurs échappées, formulaires, liens externes, rien de secret dans le
     dépôt).
   - `.claude/design-md/` : deux fiches d'autres marques, gardées comme
     modèles de forme. Elles ne décrivent pas HIDE.
3. Les scripts fournis avec ces skills n'ont pas été lancés. Les lire avant
   d'en lancer un.

## Règles du propriétaire

- Ne jamais annoncer une fabrication, une composition, un grammage, une
  certification ou une histoire de marque qui n'a pas été fournie. Ce qui
  n'est pas confirmé reste entre crochets.
- Pas de faux avis, de faux compteurs de ventes, de fausses ruptures de stock.
- Le paiement est celui de Shopify. Ne pas casser une fonction Shopify, ne pas
  la remplacer par une imitation visuelle.
- Garder les produits, les prix, les variantes et les collections. Ne rien
  supprimer sans le justifier.
- Les vraies photos de HIDE passent avant toute autre image.
- Garder l'emblème qui tourne, seul dans l'en-tête, et la barre du bas sur
  téléphone. Garder la page du fondateur.
- Pas de doré, de dégradé de décor, de verre dépoli, de lueur.

## Vérifier avant de livrer

Depuis ce dossier :

- `python3 tools/lint_schema.py` doit afficher « schema texts: 0 over the
  limits ». Shopify refuse une section dont un libellé de réglage est trop
  long.
- Aperçu local : `cd preview && npm install && npm start`, puis
  http://localhost:4300 (`?locale=en` pour l'anglais). L'aperçu ne redimensionne
  pas les images : le poids des pages y est plus élevé que sur Shopify.
- Regarder chaque écran modifié à 390, 768, 1280 et 1920 px.
- Mesures : voir `audit/README.md`. Une seule mesure à la fois.
- `python3 tools/build_zip.py` reconstruit `dist/hide-theme.zip`.
