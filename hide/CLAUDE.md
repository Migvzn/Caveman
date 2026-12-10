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
- Les avis sont sur le site, sans application (« Je veux les avis, mais sur le
  site directement », 9 décembre 2026) : une seule section,
  `sections/reviews-group.json`, rendue sur l'accueil et les fiches. Un avis
  client arrive par le formulaire de contact de Shopify et n'est publié qu'à la
  main, comme bloc. Les avis publiés vivent dans le thème en ligne : avant de
  livrer un nouveau ZIP ou de pousser le thème, reprendre ce fichier du thème
  publié (`theme pull --only sections/reviews-group.json`) ou le laisser de côté
  (`theme push --ignore sections/reviews-group.json`). À faire quand l'admin
  sera accessible : les passer en métaobjets.
- Le paiement est celui de Shopify. Ne pas casser une fonction Shopify, ne pas
  la remplacer par une imitation visuelle.
- Garder les produits, les prix, les variantes et les collections. Ne rien
  supprimer sans le justifier.
- Les vraies photos de HIDE passent avant toute autre image.
- Une photo produit est sur la couleur de la page (ivoire `#F8F5EF`) : seul le
  fond change, jamais le produit ni son ombre (`tools/photo_ground.py`).
- Garder l'emblème qui tourne, seul dans l'en-tête, et la barre du bas sur
  téléphone. Garder la page du fondateur.
- La tête de l'accueil est un film qui tourne chez tous les visiteurs, avec
  l'emblème blanc, fixe, devant : pas de logo qui tourne à cet endroit, pas de
  retour à une tête sans film ni à un film à l'arrêt. Depuis le 10 décembre
  2026 (« t'inspirer à l'identique » de finessementality.com), le film remplit
  l'écran (« Full screen » dans « Logo hero ») avec une colonne de liens sous
  l'emblème ; l'en-tête et le bandeau d'annonce restent cachés au-dessus du
  film et l'en-tête revient dès qu'on l'a passé. Ce site sert de modèle pour
  la structure et le mouvement seulement : ni ses images, ni ses textes, ni
  son logo, ni son code.
- Le logo est l'emblème seul, blanc (ivoire) sur fond sombre, bordeaux sur
  fond clair. Ne plus dessiner le nom « HIDE » : ni sous l'emblème, ni en grand
  au pied de page, ni dans le film.
- De la calligraphie (Pinyon Script) pour les phrases de signature, selon les
  règles de `DESIGN.md`.
- Les titres sont en HIDE Display (Italiana, libre, livrée dans le thème) :
  le 8 décembre 2026, la marque a retiré le caractère large de style Akira et
  demandé « une calligraphie lisible ou très sobre mais luxueuse ». Menus,
  boutons, prix, noms de produit, champs et textes restent en caractère droit
  (HIDE Grotesk). Le caractère large (HIDE Wide) reste derrière un réglage
  éteint : ne pas le rallumer sans que la marque le demande. Akira Expanded
  n'est plus demandée ; c'est une police payante, à ne jamais prendre sur un
  site de polices gratuites ni mettre dans le dépôt public.
- De l'air entre les produits, du mouvement au défilement, et peu de pages :
  La Maison, Le fondateur, Aide. Une nouvelle rubrique entre d'abord dans
  l'une d'elles.
- Le film de tête fourni (`theme/assets/hide-hero-fight*`) reste hors du dépôt
  public tant que la marque n'a pas dit le contraire : ses images ne sont pas
  toutes à elle (images UFC, photos CC BY-SA). Le 9 décembre 2026, informée
  de ce point, la marque a choisi de le garder en tête de l'accueil (« laisse
  la vidéo de base ») : ne pas le remplacer sans sa demande. Le film du sac
  (`hide-hero-bag.mp4`) reste au choix dans la section « Logo hero ».
- Pas de doré, de dégradé de décor, de verre dépoli, de lueur.
- Boutons, champs et petits contrôles en pilule (Corners « Pill »), à la
  demande de la marque. Des animations fluides sur deux ressorts (`--spring`,
  `--spring-soft`) : pression, pilule des onglets, cartes qui se replacent,
  volets, passage d'une page à l'autre. Rien qui rebondit pour rien ; tout
  s'arrête avec « réduire les animations ».
- L'accueil s'ouvre sur une intro, une fois par visite. Depuis le 10 décembre
  2026, d'après le site modèle : fond carbone, emblème ivoire qui tourne sur
  lui-même, puis le noir s'efface sur le film (« Intro style » : « spin »).
  L'intro beige du 8 décembre (emblème bordeaux qui grandit) reste au choix.
  Elle reste fluide (`transform` et `opacity` seulement, 1,8 s) et se passe
  d'un geste ; le site est à la vente, rien ne doit faire
  attendre un acheteur.

## Vérifier avant de livrer

Depuis ce dossier :

- `python3 tools/lint_schema.py` doit afficher « schema texts: 0 over the
  limits ». Shopify refuse une section dont un libellé de réglage est trop
  long, et tout `config/settings_schema.json` pour un seul réglage dont la
  valeur par défaut est vide (`"default": ""`) : le thème arrive alors sans
  aucun réglage. Il refuse aussi une section dont un curseur (`range`) n'a que
  deux valeurs, et avec elle la page qui l'emploie (404 sur l'accueil le
  10 décembre 2026) : deux choix se font avec une liste (`select`).
  Un texte sans valeur par défaut n'a pas de `default`.
- Aperçu local : `cd preview && npm install && npm start`, puis
  http://localhost:4300 (`?locale=en` pour l'anglais). L'aperçu ne redimensionne
  pas les images : le poids des pages y est plus élevé que sur Shopify. Il lit
  les gabarits et les réglages à son démarrage : le relancer après les avoir
  changés.
- Regarder chaque écran modifié à 390, 768, 1280 et 1920 px.
- Mesures : voir `audit/README.md`. Une seule mesure à la fois.
- `python3 tools/build_zip.py` reconstruit `dist/hide-theme.zip` (sans le film
  de tête) et, quand le film est présent, `dist/hide-theme-film.zip` (complet,
  hors dépôt) : c'est ce second fichier qui se livre.
