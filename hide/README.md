# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, marque indépendante d'équipement de Jiu-Jitsu brésilien. Signature : « Beyond performance »

- **Archive à importer :** `dist/hide-theme.zip`. Le contenu du dossier `theme/` est à la racine de l'archive.
- **Kit boutique :** `store/` contient le fichier d'import des deux produits, leurs photos et le logo pour la page de paiement.
- **Paiement :** le checkout Shopify natif. Aucun checkout personnalisé.

## 1. Mise en route

À faire dans l'admin Shopify, dans cet ordre. Chaque étape est détaillée plus bas.

1. **Importer le thème** (`dist/hide-theme.zip`) et le publier.
2. **Importer les deux produits** (`store/hide-products.csv`).
3. **Créer la collection** « The Signature Collection ».
4. **Créer les pages**, dont le guide des tailles.
5. **Créer les menus** (facultatif : la navigation intégrée suffit).
6. **Habiller la page de paiement** (logo et couleurs).
7. **Activer la bannière cookies** de Shopify.
8. **Retirer les données de l'ancienne boutique** (Migmods).

**Ce qui marche dès l'import, sans rien créer :**

- **Les menus.** Tant qu'aucun menu n'est choisi, le thème affiche sa navigation intégrée : New arrivals, Kimonos, Equipment, The House, puis le fondateur, le savoir-faire, le lookbook, le guide des tailles et le contact.
- **Les pages de la marque.** Tant qu'une page n'existe pas, le thème ouvre sa version intégrée (voir « Pages »).
- **Le catalogue.** Les produits et collections de l'ancienne boutique ne sont plus listés (voir « Retirer l'ancienne boutique »).

Les étapes 4, 5 et 8 restent recommandées : elles donnent des adresses propres (`/pages/founder`) et un catalogue réellement vidé.

### Importer le thème

1. Ouvrez **Boutique en ligne → Thèmes**.
2. Dans « Bibliothèque de thèmes », cliquez **Ajouter un thème → Importer un fichier ZIP** et choisissez `hide-theme.zip`.
3. Cliquez **Personnaliser** pour vérifier le rendu, puis **Publier**.

Avec Shopify CLI, depuis le dossier `theme/` : `shopify theme push --unpublished`, puis `shopify theme dev` pour un aperçu local.

**Chaque ZIP importé crée un nouveau thème.** Les réglages faits dans l'éditeur sur un import précédent ne sont pas repris : publiez le dernier import, puis supprimez les anciens.

**Si Shopify affiche un message après l'import** (« certains fichiers n'ont pas pu être importés », ou une liste de fichiers), ne publiez pas : notez ou photographiez le message. Un fichier de section refusé entraîne le refus de tous les modèles qui l'utilisent. Le 7 décembre 2026, trois sections refusées (`header`, `hero`, `product-duo`) ont ainsi fait disparaître l'en-tête, l'accueil et les fiches produit, qui répondaient « page introuvable ». Theme Check ne signalait rien : ces trois fichiers ne se distinguaient des cinquante-cinq acceptés que par un libellé de réglage, un libellé d'option ou un texte d'aide plus long. Les textes de l'éditeur sont depuis tenus sous des limites que la boutique a acceptées, et `python3 tools/lint_schema.py` le vérifie.

Pour savoir quelles sections un thème publié contient vraiment, demandez-les une à une : `https://votre-boutique.myshopify.com/collections/all?section_id=hero` répond par le code de la section si elle existe, et par une erreur 404 sinon.

## 2. Les deux produits

| Produit | Identifiant | Type | Options | Prix (fictif) |
|---|---|---|---|---|
| Kimono Signature | `kimono-signature` | Kimono | Colour : Noir · Size : A0 à A4 | 390,00 € |
| Le Sac Baril | `sac-baril` | Bag | Colour : Bordeaux | 260,00 € |

**Les prix sont fictifs.** Les produits sont importés actifs : une commande passée sur la boutique serait une vraie commande. Corrigez les prix avant d'ouvrir la boutique, ou gardez-la protégée par mot de passe (**Boutique en ligne → Préférences**) d'ici là.

### Import par fichier

1. Ouvrez **Produits → Importer** et choisissez `store/hide-products.csv`.
2. Vérifiez l'aperçu, puis lancez l'import. Les photos sont téléchargées par Shopify depuis les liens du fichier.
3. Ouvrez chaque produit pour vérifier les photos, le prix et les tailles.

Ce que le fichier ne fixe pas, volontairement :

- **Stock :** non suivi. Le thème n'affiche donc ni rupture ni stock bas. Activez le suivi dans chaque variante quand vous aurez vos quantités.
- **Poids :** laissé à 0. Renseignez-le avant de régler vos tarifs de livraison.
- **Composition, grammage, fabrication :** absents. Ajoutez-les seulement quand ils sont confirmés (voir « Caractéristiques techniques »).

### Création à la main

Si l'import échoue, créez les deux produits avec les valeurs du tableau. Les photos sont dans `store/photos/` et `theme/assets/`.

- L'identifiant se règle en bas de la fiche, dans « Référencement naturel → Ancre d'URL ».
- Le **type de produit** doit être `Kimono` pour le kimono : c'est lui qui affiche la section « The details » sur sa fiche, et pas sur celle du sac.
- L'option de taille doit s'appeler `Size` ou `Taille`.

### Si vos identifiants sont différents

L'accueil, le menu et la fiche produit retrouvent les deux pièces par leur identifiant (`kimono-signature`, `sac-baril`). Si aucun produit ne porte cet identifiant, le thème prend le premier produit de la marque dont l'identifiant partage un mot avec lui : un produit `kimono` tient lieu de `kimono-signature`, un produit `sac` de `sac-baril`. Un produit à 0 € s'affiche sans prix sur l'accueil ; sa fiche montre le prix réel.

De la même façon, aucun lien fourni avec le thème ne mène à une page absente : une page de la maison pas encore créée ouvre sa version intégrée, une collection absente ouvre tous les produits, une politique pas encore rédigée ouvre la page de contact. Dès que la page, la collection ou la politique existe, le lien y mène.

Avec d'autres identifiants, choisissez les produits dans l'éditeur :

- **Accueil :** section « Product duo », un bloc « Product » par produit.
- **Fiche produit :** section « Product duo », intitulée « Complete the ritual ». Elle montre l'autre pièce, jamais celle que l'on regarde.

## 3. Ce qu'il faut créer dans l'admin

### Collection

Créez une collection automatisée **The Signature Collection**, identifiant `signature`, avec la condition « Balise du produit est égale à `Signature` ». Les deux produits importés portent cette balise.

### Pages (Boutique en ligne → Pages)

Créez chaque page et choisissez le modèle indiqué dans « Modèle de thème ».

| Page | Identifiant conseillé | Modèle |
|---|---|---|
| La philosophie | `philosophy` | `page.philosophy` |
| Notre savoir-faire | `craft` | `page.craft` |
| Le fondateur | `founder` | `page.founder` (film, présentation, fiche de combattant) |
| Le lookbook | `lookbook` | `page.lookbook` (mur de photographies) |
| Contact | `contact` | `page.contact` (formulaire et FAQ) |
| Questions fréquentes | `faq` | `page.faq` |
| Guide des tailles | `size-guide` | `page.size-guide` |
| Mentions légales | `legal-notice` | `page` |

**Avant que ces pages existent.** Chaque page de la marque (toutes sauf les mentions légales) a une version intégrée au thème, ouverte à l'adresse `/collections/all?view=` suivie de l'identifiant, par exemple `/collections/all?view=founder`.

- Les menus intégrés et tous les liens du thème y mènent d'eux-mêmes.
- Dès qu'une page est créée avec l'identifiant du tableau, les liens pointent vers elle, sans réglage.
- **Deux modèles distincts.** La page (`page.founder`) et sa version intégrée (`collection.founder`) se modifient séparément dans l'éditeur. Une fois vos pages créées, ne modifiez plus que les modèles `page.…`.
- **À vérifier après l'import :** ouvrez le menu, puis « Le fondateur ». Ce mécanisme (`?view=`) est une fonction standard de Shopify, mais il n'a pas pu être essayé dans votre boutique depuis l'environnement de développement.

### Menus (Boutique en ligne → Navigation)

Le thème fonctionne sans aucun menu : il affiche alors sa navigation intégrée.

- **En-tête :** New arrivals, Kimonos, Equipment, The House.
- **Menu du téléphone :** les mêmes, puis The founder, Craftsmanship, Lookbook, Size guide, Contact.
- **Recherche :** les suggestions reprennent Kimonos, Equipment, The House et Size guide.
- **Pied de page :** les colonnes Collections, The House et Client services. La colonne « Legal information » liste les politiques de la boutique (**Paramètres → Politiques**).

Où mènent les liens intégrés :

| Lien | Destination |
|---|---|
| New arrivals | La collection d'identifiant `new-arrivals` si elle existe ; sinon tous les produits, les plus récents d'abord. |
| Kimonos | La collection `kimonos` si elle existe ; sinon la fiche du kimono (`kimono-signature`). |
| Equipment | La collection `equipment` si elle existe ; sinon la fiche du sac (`sac-baril`). |
| The House | La page « philosophy ». |
| Shipping and returns | La politique d'expédition de la boutique ; à défaut celle de retour ; à défaut la page des questions. |

Pour composer vos propres menus, créez-les dans **Navigation**, puis choisissez-les dans l'éditeur de thème :

- **En-tête et menu du téléphone :** section « Header » → « Menu ». Les sous-liens d'un menu s'ouvrent en panneau sous l'en-tête.
- **Pied de page :** chaque bloc « Menu » → « Menu ». La ligne légale : « Legal menu ».
- **Pastilles en haut des pages collection :** elles lisent le menu d'identifiant `hide-collections` s'il existe (section de la page collection, « Quick links »).

Un menu choisi remplace la navigation intégrée à cet endroit. **Les menus `hide-menu`, `hide-maison`, `hide-service` et `hide-legal` de la version précédente ne sont plus lus par défaut** : s'ils existent dans votre boutique, ils y restent, et vous pouvez les choisir dans l'éditeur.

### Filtres

Avec deux produits, les filtres ne sont pas nécessaires. Quand le catalogue grandira, installez l'application gratuite **Search & Discovery** et activez Disponibilité, Prix, Taille et Couleur : la page collection les affiche sans réglage dans le thème.

### Retirer l'ancienne boutique (Migmods)

Le thème ne lit aucun menu de l'ancienne boutique, et il ne liste plus ses produits ni ses collections.

**Le filtre du catalogue** (**Theme settings → Catalogue**, activé par défaut) :

- **Ce qui est listé :** les produits dont le champ **Fournisseur** (Vendor) est exactement `HIDE`, et dont le titre, le type, les balises ou l'adresse ne contiennent aucun des mots exclus (`montre, watch, seiko, migmods, horlog`). Les deux produits du fichier d'import ont le fournisseur `HIDE`.
- **Où il agit :** la collection, la liste des collections, la recherche et ses suggestions, les recommandations, les « vus récemment ».
- **Liste des collections :** seules les collections qui contiennent au moins une pièce HIDE sont affichées. S'il n'y en a aucune, la page montre directement les pièces.
- **Dans l'éditeur de thème**, une note signale les produits écartés d'une collection. Si une vraie pièce HIDE n'apparaît pas, corrigez son champ Fournisseur, ou changez le réglage « Vendor of the house ».
- **Ce qu'il ne fait pas :** il ne supprime rien. Un ancien produit reste accessible par son adresse directe et peut rester référencé par Google. Une collection qui mélange les deux est lue en une fois, jusqu'à 250 produits.

La vraie solution reste de vider la boutique :

1. **Produits :** archivez ou supprimez les anciens produits.
2. **Collections :** supprimez les anciennes collections.
3. **Pages et articles de blog :** supprimez ceux de l'ancienne boutique.
4. **Navigation :** supprimez les anciens menus.
5. **Thèmes :** publiez HIDE, puis supprimez l'ancien thème.
6. **Paramètres → Général :** vérifiez le nom de la boutique. **Préférences :** vérifiez le titre et la description de la page d'accueil.

## 4. Guide des tailles

Un seul tableau sert toute la boutique. Il s'affiche à deux endroits :

- **sur la fiche produit**, dans une fenêtre ouverte par le lien « Size guide », à côté des tailles ;
- **sur la page Guide des tailles** (modèle `page.size-guide`), suivi de trois conseils et d'un bouton vers le contact.

**Les valeurs livrées sont indicatives.** Ce sont les fourchettes de taille et de poids courantes en Jiu-Jitsu brésilien, pas les mesures de vos kimonos. Remplacez-les par celles de votre fabricant.

| Taille | Hauteur | Poids |
|---|---|---|
| A0 | 155 – 163 cm | 50 – 60 kg |
| A1 | 163 – 173 cm | 60 – 75 kg |
| A2 | 173 – 182 cm | 75 – 88 kg |
| A3 | 182 – 190 cm | 88 – 102 kg |
| A4 | 190 – 198 cm | 102 – 115 kg |

**Pour le modifier :** **Theme settings → Size guide → Size table**. Une ligne par taille, les colonnes séparées par une barre verticale `|`. La première ligne donne les en-têtes ; vous pouvez ajouter des colonnes. La note sous le tableau se règle juste en dessous.

Le lien « Size guide » n'apparaît que sur les produits qui ont une option de taille. Pour le retirer, supprimez le bloc « Size guide » de la fiche produit dans l'éditeur.

## 5. Page de paiement

La page de paiement est celle de Shopify. Elle ne se modifie pas depuis le thème : son habillage se règle dans l'admin.

1. Ouvrez **Paramètres → Paiement → Personnaliser**.
2. **Logo :** importez `store/checkout-logo-ink.png` (fond transparent, pour un en-tête clair). `store/checkout-logo-ivory.png` sert pour un en-tête foncé.
3. **Couleurs :**

| Réglage | Valeur |
|---|---|
| Arrière-plan | `#F8F5EF` (ivoire) |
| Récapitulatif de commande | `#E9DFD0` (beige naturel) |
| Accent et boutons | `#451522` (bordeaux profond) |
| Texte | `#171514` (noir carbone) |

4. **Polices :** si l'éditeur en propose, choisissez une police à empattements pour les titres et une police sans empattement pour le texte. Les polices du thème ne sont pas proposées sur la page de paiement.
5. Enregistrez. Le même éditeur habille la page de remerciement et les pages du compte client.

Le panier du site (tiroir et page « Your bag ») mène à cette page par le bouton « Checkout ».

## 6. Bannière cookies

La bannière est celle de Shopify : c'est elle qui recueille et enregistre le consentement. Le thème ne fait que l'habiller.

1. Ouvrez **Paramètres → Confidentialité des clients → Bannière de cookies** et activez-la pour les régions voulues.
2. Les textes et la politique de confidentialité liée se règlent au même endroit.
3. L'emplacement choisi dans l'admin n'a pas d'effet : le thème place la bannière en bas à gauche.

Ce que fait le thème :

- **Une carte discrète** en bas à gauche, aux couleurs de HIDE. Sur mobile, elle occupe la largeur de l'écran.
- **« Accepter » et « Refuser »** sont côte à côte, de la même taille. « Gérer les préférences » est un lien en dessous.
- **La fenêtre des préférences** reprend le même habillage.
- La carte attend la fin de l'intro pour apparaître.

Pour revenir à l'apparence de Shopify : **Theme settings → Cookie banner**, décochez « Dress the cookie banner in the HIDE style ».

L'habillage a été mis au point sur une reconstitution de la bannière (`preview/fixtures/`), car le script de Shopify ne tourne que sur une vraie boutique. Vérifiez le rendu une fois la bannière activée.

## 7. Le design

Direction : une maison de performance pour le Jiu-Jitsu, sombre et graphique. De très grands titres en capitales condensées, un texte fin, des filets d'un pixel, de grands fonds carbone et bordeaux, et les photographies laissées en grand. Pas de doré, pas d'effet verre, pas de graphisme « sport de combat », aucun coin arrondi par défaut.

Le système (Anton et Plus Jakarta Sans, mots en contour, grille décalée, étiquette ronde « View », lueurs d'ambiance, en-tête qui inverse ce qui passe derrière lui, curseur en croix) vient de votre brief du 7 décembre 2026. Les couleurs restent celles de HIDE ; la palette de ce brief est livrée comme second style (ligne « Styles » ci-dessous). Les textes de l'accueil sont ceux du brief « Complete luxury brand & Shopify experience ».

### Le système

| Élément | Règle |
|---|---|
| **Couleurs** | Deep Burgundy `#451522` (la couleur de la maison), Dark Purple Burgundy `#681F35` (survol, sélection), Natural Beige `#E9DFD0`, Ivory `#F8F5EF`, Carbon Black `#171514`. Sur les fonds sombres, les petits titres et les mots en contour prennent la couleur d'accent, le beige par défaut. Réglables dans **Theme settings → Colours**. |
| **Schémas** | Chaque section choisit son fond : Ivory, Beige, Burgundy ou Carbon. Le texte, les filets et les boutons s'accordent seuls. |
| **Styles** | Deux jeux de couleurs, à choisir en bas de **Theme settings** (« Theme style ») : « Default », les couleurs HIDE ci-dessus, et « Navy and sage », la palette du brief (marine `#171E19`, sauge `#B7C6C2`, blanc, anthracite `#302B2F`, bleu doux `#BBE2F5`). Changer de style ne touche qu'aux couleurs. |
| **Titres** | Anton, en capitales, interligne serré, très grands. Dans un grand titre, la fin peut être dessinée en contour (champ « End of the heading, drawn in outline » des sections). |
| **Texte** | Plus Jakarta Sans, graisses 300, 400 et 600. |
| **Navigation et libellés** | Plus Jakarta Sans, 600, capitales espacées : l'en-tête, les boutons, les petits titres au-dessus des sections. |
| **Noms de produits** | En Anton dans les grandes présentations (accueil, fiche produit) ; en Plus Jakarta Sans dans les cartes, le panier et la recherche. |
| **Grille** | 12 colonnes à partir de 990 px, largeur maximale 1600 px (**Theme settings → Layout**), marges de 20 à 48 px. |
| **Espacements** | Trois rythmes de section (S, M, L), choisis par section dans l'éditeur. |
| **Boutons** | Angles droits, 54 px de haut, libellé en petites capitales espacées. Plein bordeaux sur fond clair (prune au survol), plein ivoire sur fond foncé, ou simple lien souligné. Pour 2 px d'arrondi : **Theme settings → Layout → Corners → Soft**. |
| **Cartes produit** | Photo 4:5, nom à gauche, prix à droite, couleur en dessous. Deuxième photo et tailles au survol. |
| **Formats d'image** | Portrait 4:5 pour les produits et l'éditorial, carré pour les photos à plat, 16:9 pour le film du fondateur. |
| **Seuils** | Téléphone jusqu'à 749 px, tablette de 750 à 989 px, ordinateur à partir de 990 px, grand écran à partir de 1200 px. |
| **Numérotation** | Les listes (menu, détails, principes, lookbook) sont numérotées 01, 02, 03. |

### Accueil

Sept temps, puis le pied de page. Chaque temps est une section de l'éditeur de thème, à déplacer, masquer ou dupliquer.

1. **Héros** (« Hero », disposition « A film fills the screen; the emblem turns over it, large, with one line beneath ») : votre film du sac, l'emblème qui tourne par-dessus, en blanc, sans fond ni cadre, et une seule phrase dessous : « Built for those who go beyond ». Il occupe la moitié de l'écran pour que la boutique commence dès le premier écran. Pour le remettre en plein écran : section « Hero » → « Height » → « Full screen ».
2. **La boutique** (« Shop on the page », ivoire) : on achète sans quitter l'accueil.
   - **Onglets :** « All », « Kimonos », « Equipment ». Un onglet trie les pièces déjà affichées ; un onglet qui ne montrerait rien n'est pas dessiné.
   - **Pièces :** deux par rangée sur téléphone, centrées sur ordinateur. Photo, nom, prix et couleur viennent de la fiche Shopify ; aucun badge inventé.
   - **Achat :** sous chaque pièce, ses tailles puis un bouton. Le kimono : on choisit une taille, le bouton passe de « Select a size » à « Add to bag ». Le sac : « Add to bag » directement. Le panier s'ouvre aussitôt, avec le bouton de paiement Shopify.
   - **Honnêteté des stocks :** une taille épuisée est barrée, un produit indisponible affiche « Sold out » et ne peut pas être ajouté. Un produit sans prix et indisponible n'affiche pas « 0,00 ». Tout cela est lu dans Shopify.
   - **« View all »** mène à la collection.
3. **HIDE Equipment** (« Feature, offset photo », carbone) : le sac baril sur son socle, un carré bordeaux décalé derrière la photo, et le lien vers sa fiche.
4. **Philosophie** (« Principles », beige) : « Excellence is a discipline » et cinq principes, chacun précédé d'un filet qui s'allonge au survol. Aucune histoire de fondation, aucun lieu de fabrication, aucun engagement qui n'ait été confirmé.
5. **Manifeste** (« Manifesto », bordeaux) : « Not made for everyone. » puis les phrases suivantes de votre brief, une à la fois. Elles sont signées HIDE : ce sont les mots de la maison, pas des avis de clients. N'y mettez pas d'avis.
6. **Campagne** (« Editorial wall », carbone) : « Beyond performance », trois photographies à des hauteurs différentes et le lien vers le lookbook.
7. **Lettre d'information** (« Newsletter », taille « Large ») : « Enter the HIDE world » Le formulaire crée un contact client dans Shopify, sans application.

Le **pied de page** carbone suit : la signature, Instagram, les colonnes Collections, The House, Client services et Legal information, puis le nom HIDE sur toute la largeur. Sa propre lettre d'information est laissée de côté sur l'accueil, qui se termine déjà par elle (bloc « Newsletter » du pied de page, « Leave it out on the home page »).

**Les détails du kimono** (col, tissage, coutures, broderie) ne sont plus sur l'accueil. La section « Details » reste sur la page « Craftsmanship » et sur la fiche produit. Les sections de l'accueil précédent (« Statement », « Details », « Image with text », « Campaign », « Values ») restent disponibles dans « Add section ».

**Le film du héros.** C'est votre vidéo du sac posé sur le tatami : sans le son, jouée à l'endroit puis à l'envers pour boucler sans saut (`assets/hide-hero-bag.mp4`, 854 × 480 px, 10 secondes, environ 600 Ko, et son image fixe `hide-hero-bag.jpg`).

- Il joue en silence quand il est à l'écran et s'arrête dès qu'il en sort. Le bouton rond, en bas à gauche, le met en pause ; l'emblème s'arrête avec lui.
- Les visiteurs qui ont demandé moins d'animations, ou qui économisent leurs données, voient l'image fixe et l'emblème immobile.
- **Pour le remplacer :** section « Hero » → « Video » (votre fichier) ou « Image ». « Which film » choisit entre le sac et le kimono qui tourne. Décochez « Play a film that ships with the theme » pour n'en jouer aucun.
- **Sa définition est celle du fichier reçu (480 p).** Sur un grand écran il est doux ; un export d'au moins 1920 px de large sera net.

**L'emblème du héros.** C'est votre film de l'emblème en 3D, recadré (`assets/hide-emblem-turn.mp4`, 720 × 720 px, 5 secondes en boucle, environ 250 Ko). Le thème le redessine image par image : le fond du film disparaît et l'emblème prend la couleur du texte, ici le blanc. Si un navigateur ne peut pas le faire, l'emblème fixe s'affiche à la place, à la même taille.

**Réglages utiles :**

- **Photos :** celles livrées font 1122 px de large. Pour un très grand écran, importez des photos d'au moins 1600 px.
- **Liens de l'accueil :** « View all » mène à la collection, « Discover the bag » à `/products/sac-baril`, « The house » à `/pages/philosophy`, « View the lookbook » à `/pages/lookbook`. Si vos identifiants diffèrent, corrigez-les dans la section concernée.
- **La boutique de l'accueil** (section « Shop on the page ») :
  - « Collection » : laissée vide, toute la boutique est listée (les produits écartés dans **Theme settings → Catalogue** restent masqués). « Pieces to show » : de 2 à 24.
  - Un bloc « Tab » par onglet : son nom, puis une collection, ou à défaut des mots cherchés dans le nom, le type et les étiquettes des produits (« kimono », « bag, sac »).
  - **Pour que l'achat fonctionne, chaque produit doit avoir un prix et du stock dans Shopify.** Sans cela le bouton affiche « Sold out ».
- **La section « Product duo »** (les deux pièces en grand, la seconde plus bas, étiquette ronde « View ») a quitté l'accueil : elle montrait les mêmes deux pièces que la boutique. Elle reste disponible dans « Add section » et sur les fiches produit.
- **Les sections de la version « boutique »** (« Hero, three panels », « Tabs », « Product grid », « Photo rail », « Size picker », « Photo columns », « Reviews », « Buy cards », « Questions ») restent disponibles dans « Add section ».

**Les avis.** La section « Reviews » n'est plus sur l'accueil ; elle reste disponible. Le thème n'écrit aucun avis et n'affiche aucune note inventée. Deux façons de la remplir :

- **Une application d'avis** (Judge.me, Shopify Product Reviews, etc.) : dans l'éditeur, section « Reviews » → « Add block » → le bloc de l'application. Si l'application renseigne la note du produit (métachamp `reviews.rating`), les étoiles et le nombre d'avis s'affichent sous le titre.
- **À la main** : un bloc « Review » par avis, avec la note, le texte, le nom du client et, si vous l'avez, sa photo. Ne saisissez que des avis réellement reçus.

Une carte sans texte n'est jamais montrée aux visiteurs.

### Monogramme (proposition)

Le dossier `brand/` contient une proposition de monogramme, « le H croisé » : les deux fûts du H, et une ligne qui les traverse en biais comme le revers d'un kimono, en passant derrière le premier et devant le second.

- **Fichiers :** `hide-monogram.svg` (le signe), `hide-monogram-seal.svg` (le sceau), `hide-monogram-pattern.svg` (le semis pour papier de soie, doublure, ruban) et `identity-sheet.png` (la planche : construction, tailles minimales, palette, typographies, maquettes schématiques d'étiquette, de bouton-pression, de boîte et de profil social).
- **Il n'est pas utilisé dans le thème.** L'emblème déjà brodé sur le kimono et le mot HIDE restent le logo du site. Le monogramme est une proposition pour les petits formats, à valider.
- **Avant tout usage :** faites vérifier sa disponibilité comme marque. Cette recherche n'a pas été faite.

### Page collection

- **Grille :** trois colonnes sur ordinateur, deux sur téléphone. Réglage « Columns on desktop » (2 à 4).
- **Cartes :** photo, nom, prix, couleur. Au survol, la deuxième photo et l'ajout rapide par taille ; sur téléphone, un bouton « + ».
- **Filtres et tri :** ceux de Shopify (voir « Filtres »).

### Fiche produit

- **Photos :** la première en grand, les suivantes en grille. Sur téléphone, on les fait glisser.
- **Informations :** type, titre, prix, description, couleur, tailles avec le lien « Size guide », bouton d'ajout, favoris, réassurance, livraison et retours.
- **Une seule couleur :** elle est simplement indiquée, sans bouton à choisir.
- **Barre d'achat flottante :** elle apparaît quand le bouton d'ajout sort de l'écran.
- **Caractéristiques et entretien :** affichés seulement quand ils sont renseignés (voir « Caractéristiques techniques »).
- **« Built detail by detail »** : sur le kimono seulement. Le réglage « Only on products of this type » de la section « Details » vaut `Kimono`.
- **« Also in the collection »** : l'autre produit.
- **Vus récemment :** les produits déjà consultés, gardés dans le navigateur du visiteur.

### Panier

- **Ajout au panier :** le tiroir « Your bag » s'ouvre à droite, avec le produit, la taille, la quantité et le bouton « Checkout ».
- **Page panier :** la même liste, une note de commande et le récapitulatif.
- Le bouton « Checkout » mène à la page de paiement de Shopify.

### Pages éditoriales

Toutes suivent le même gabarit : un grand titre, puis des sections ivoire, carbone ou bordeaux.

- **Philosophy** (`page.philosophy`) : le positionnement, les cinq principes, trois textes illustrés.
- **Craftsmanship** (`page.craft`) : six points de construction, le développement, les caractéristiques.
- **Lookbook** (`page.lookbook`) : voir plus bas.
- **Contact** (`page.contact`) : formulaire et questions courantes.
- **Journal** : le blog de la boutique (`blog` et `article`).

### Page « Le fondateur »

Le modèle `page.founder` présente Lorenzo Nyambit, dit Panthère, en quatre sections.

1. **Titre** (fond carbone) : « The founder », son nom, une phrase.
2. **Film** (section « Film ») : le montage de soirée de combat fourni, 17 secondes, en boucle.
   - Il est livré **sans le son** et affiché **en noir et blanc** ; décochez « Show the film in black and white » pour la couleur.
   - Il ne démarre que lorsqu'il est à l'écran. Un bouton carré permet de le mettre en pause.
   - Sur mobile il occupe toute la largeur. Pour le remplacer, choisissez une vidéo dans le champ « Film ».
3. **Présentation et fiche** (section « Profile ») : le texte, le bilan en trois chiffres et une liste de faits. Chaque fait est un bloc « Fact » : vous pouvez en ajouter, en retirer ou les corriger dans l'éditeur.
4. **Signature** (fond bordeaux) : « Built for those who go beyond » et le lien vers la collection.

Ce que la fiche affiche, d'après vos informations : nom, surnom, disciplines, club (Team Silva), vice-champion de France de grappling, bilan MMA amateur 1-1-0, classement Europe n° 12 401 (aussi classé en Europe de l'Ouest et en France), et le lien Instagram `@pantherebjj`. Une note précise « Record and ranking as listed in December 2026 » : mettez la date à jour quand le bilan change.

Ce qui n'a **pas** été repris de l'affiche du partenaire :

- **« Champion du monde UFC »** et le palmarès **« 10-3-0 »**. Ils contredisent la fiche de combattant que vous avez fournie (bilan amateur 1-1-0). Un titre inexact sur une boutique est une publicité trompeuse ; ajoutez un bloc « Fact » si vous pouvez le justifier.
- La série en cours et les champs « N/A » (naissance, ville) de la fiche.

**Droits sur le film.** Il provient d'une publication TikTok. La musique a été retirée, car sa licence ne couvre pas un site marchand. Vérifiez que vous avez l'accord de la personne ou de l'organisation qui a filmé, ainsi que celui de l'organisateur : on y voit d'autres personnes et des logos de sponsors.

### Lookbook

Un mur de dix photographies, sur fond carbone, que l'on parcourt de côté.

- **Sur ordinateur :** la page s'arrête et le mur défile latéralement avec la molette, jusqu'à la carte finale qui mène à la collection.
- **Sur téléphone :** une bande à faire glisser du doigt.
- **Repères :** un compteur (« 3 / 10 ») et une ligne de progression. Chaque photo porte un numéro (01, 02…) et une légende.
- **Légendes :** elles disent ce que montre la photo, sans rien affirmer sur les matières ou la fabrication.
- **Réglages :** section « Lookbook ». Chaque photo est un bloc : image, forme (haute, carrée, large) et légende.

### Partout

- **En-tête :** sur ordinateur, quatre liens à gauche (New arrivals, Kimonos, Equipment, The House), l'emblème qui tourne au centre, sans le nom, puis recherche, compte et un bouton « Bag » encadré à droite. Sur téléphone, le bouton du menu à gauche. La barre n'a pas de fond : ses éléments prennent l'inverse de ce qui passe derrière eux (blancs sur le sombre, noirs sur le clair, une teinte complémentaire sur une couleur). Elle s'efface quand on descend, revient dès qu'on remonte, et reprend un fond plein tant qu'un menu, la recherche ou le panier est ouvert.
  - **Réglages :** section « Header ». « Look » : « Clear bar: the marks take the opposite of what passes beneath » ou « Solid bar in the colour scheme below » (l'ancien comportement : transparente sur le héros, fond plein ensuite). « On computers, show the bag as a bordered button ». « Menu » : un menu Shopify à la place de la navigation intégrée. « Navigation on desktop » : « Links in the header » ou « Menu button (side panel) ». « Links shown in the header » : de 3 à 9 liens, les suivants passent derrière « More ». « Help link » : un petit lien à côté des icônes, vide par défaut. « Show the language switch (FR / EN) » le met dans l'en-tête ; le choix de langue reste dans le pied de page.
  - **Réglage :** section « Header », « Logo » : « The emblem alone, turning », « The emblem alone, still » ou « Emblem and name ». Une image de logo choisie dans **Theme settings → Logo** remplace les trois.
- **Menu du téléphone :** un tiroir bordeaux, liens numérotés en grandes capitales, puis recherche, compte, favoris et Instagram.
- **Pied de page :** fond carbone, la signature « Beyond performance », quatre colonnes de liens et la lettre d'information, puis le nom HIDE sur toute la largeur. La colonne « Legal information » liste le menu choisi dans « Legal menu », ou à défaut les politiques saisies dans **Paramètres → Politiques**.
- **Barre du bas, sur mobile :** Accueil, Recherche, Boutique, Favoris et Panier. Elle apparaît au défilement, le visiteur peut la masquer, et elle s'efface devant la barre d'achat. Réglages : section « Bottom shortcut bar » du pied de page.
- **Favoris :** le cœur sur les cartes et la fiche produit, gardés dans le navigateur du visiteur, sans compte. Dans l'en-tête, le cœur n'apparaît qu'une fois un produit enregistré (réglage « Favourites heart in the header » : dès qu'un produit est enregistré, toujours, ou jamais). Pour désactiver les favoris : **Theme settings → Favorites**.
- **Retour en haut :** sur ordinateur, un bouton carré après un long défilement.

### Animations

Volontairement discrètes.

- **Intro :** à l'ouverture, le film de l'emblème qui tourne, en blanc sur fond noir, environ 3 secondes. Un clic la passe.
  - **Réglages :** **Theme settings → Motion**. La fréquence est d'une fois par visite ou à chaque page.
  - Si un navigateur ne peut pas lire le film, l'emblème fixe s'affiche brièvement à la place.
  - Elle ne s'affiche pas dans l'éditeur de thème.
- **Au défilement :** les textes montent légèrement, les photos se dévoilent, les tuiles arrivent l'une après l'autre.
- **Héros :** le film du sac joue en boucle, en silence ; l'emblème tourne par-dessus et la phrase monte à l'arrivée. Un bouton rond met le film et l'emblème en pause. Une flèche ronde, en bas à droite, mène à la suite.
- **Lueurs d'ambiance :** deux halos doux dans les sections sombres (case « Soft glows in the background » des sections). Ce sont des dégradés, sans flou à calculer ; ils flottent lentement sur ordinateur et restent immobiles sur écran tactile.
- **Manifeste :** les phrases passent une à une, aux boutons ronds, au glissement du doigt ou aux flèches du clavier.
- **Sections de la version « boutique »** (onglets, rangées de photos, tuiles de taille, cartes d'achat) : leurs animations sont inchangées, pour le jour où vous les ajoutez.
- **Entre les pages :** un fondu court (**Theme settings → Motion**).
- **Film du fondateur :** il joue en silence tant qu'il est à l'écran, et s'arrête dès qu'il en sort.
- **Lookbook :** le mur de photographies suit le défilement. Avec « moins d'animations », ou sur écran tactile, il redevient une bande à faire glisser.
- **Au survol :** photos, liens et boutons réagissent sans se déplacer.
- **Sous le doigt :** sur écran tactile, une photo cède légèrement, un bouton s'enfonce, un lien s'estompe. Pas d'éclair gris, pas d'attente d'un second toucher.
- **Tiroirs** (menu, panier, favoris, recherche) : ils arrivent en se posant doucement et repartent vite ; leur contenu les suit une fois, à l'ouverture.
- **Vers une autre page :** dès qu'un lien est touché, un fin trait court en haut de l'écran jusqu'à l'arrivée de la page.
- **Photos :** celles qui se chargent après l'affichage apparaissent en fondu. Si le script est absent, elles s'affichent normalement.
- **FAQ :** la réponse se déplie. **Panier :** le compteur fait un petit saut quand il change.
- Toutes les animations sont coupées pour les visiteurs qui ont demandé moins d'animations dans leur système. Ils voient l'emblème fixe à la place du film, dans l'intro comme dans l'en-tête.

#### Fluidité

Tout ce qui bouge le fait par déplacement et opacité : la page n'est ni recalculée ni redessinée pour une animation.

- **Emblème qui tourne** (en-tête et héros) : chaque image du film est confiée à la puce graphique, qui retire le fond et pose la couleur. Aucun pixel n'est lu ni réécrit par le script. Une version précédente le faisait pour chaque image : c'était la cause des à-coups sur téléphone.
  - Sur un appareil où ce transfert est lent, l'emblème se repose pendant le défilement et tourne moins vite.
  - Si la puce graphique n'est pas disponible, l'emblème fixe reste affiché.
- **Un film à la fois à l'ouverture :** tant que l'intro couvre la page, le film du héros et les emblèmes attendent ; ils démarrent quand elle s'efface.
- **Hors de l'écran, rien ne tourne :** l'emblème du héros, la flèche, les halos et les bandes de photos se mettent au repos ; l'emblème de l'en-tête s'arrête quand l'en-tête est masqué.
- **Aucun flou** derrière les boutons ou les voiles, aucune ombre recalculée à chaque image.
- **Apparitions :** l'attente avant l'apparition d'un bloc est plafonnée (0,28 s, 0,12 s sur téléphone), même tout en bas d'une longue liste. Sur écran tactile, les photos montent comme les textes au lieu d'être dévoilées par un cache.
- **Mesurer :** dans Chrome, outils de développement → Performance, processeur ralenti ×4, puis faire défiler la page. Ce qui reste hors de portée du thème : les scripts que Shopify ajoute lui-même à chaque page.

### Finition (méthode « unslop »)

Décembre 2026 : une relecture de toutes les pages avec la méthode unslop de Damir Sokolovsky (licence CC BY 4.0, copie dans `.claude/skills/unslop/` à la racine du dépôt). Les sections, leur ordre, les cinq couleurs, les deux polices et les photographies n'ont pas changé.

- **Espacements :** marges, écarts et hauteurs fixes tombent sur une grille de 4 px (283 valeurs corrigées dans `hide.css`).
- **Boutons et champs :** une seule hauteur, 52 px ; 60 px pour le bouton d'achat.
- **Icônes :** quatre tailles (12, 16, 20 et 24 px) et un seul trait.
- **Textes :**
  - Plus aucun texte sous 11 px.
  - Titres, légendes et phrases seules n'ont plus de point final. Les paragraphes de plusieurs phrases, les citations et les titres en deux phrases (« Nothing to prove. Everything to master. ») gardent leur ponctuation.
  - Barre du bas, sur mobile : libellés en minuscules plutôt qu'en capitales espacées.
  - Panier vide : une ligne discrète sous le titre, au lieu d'un second titre en capitales.
  - Compte : « Signed in as … » à la place de « Hello … ».
- **Détails :** deux ombres au lieu de six, un seul contour de focus au clavier (2 px, à 2 px), des filets de 1 px partout. Le reflet qui balayait les cartes d'achat est retiré.
- **Animations :** une seule courbe d'accélération. Plus de rebond (barre du bas, compteur du panier), plus d'emblème qui « respire » ; le trait qui invite à défiler joue trois fois puis s'arrête. Un seul zoom au survol (1,04).
- **Sous le doigt :** liens du pied de page hauts de 40 px sur téléphone ; zone tactile élargie autour du cœur des cartes, du lien « Size guide » et des liens fléchés.

Gardé tel quel, parce que demandé dans le cahier des charges, même si la méthode les range parmi les tics : titres en Anton capitales, petits libellés en capitales espacées, graisses 300 et 600, mots en italique dans le grand titre, halos d'ambiance, curseur en croix, seconde ligne en contour, en-tête en inversion, flèche du héros qui rebondit, zoom 1,1 sur la grille de l'accueil et le lookbook, bandeau défilant, intro, pastille « View », carré décalé, guillemet décoratif.

## 8. Caractéristiques techniques : à compléter, jamais à inventer

Le thème n'affiche **aucun faux avis, aucun faux compteur, aucune fausse rupture de stock**. Le stock bas n'apparaît que si l'inventaire Shopify est suivi.

Certains blocs contiennent des **emplacements marqués entre crochets**, par exemple `[Composition to be confirmed]`.

- **Vos visiteurs ne les voient pas.** Une ligne ou un paragraphe encore entre crochets n'est affiché que dans l'éditeur de thème, pour vous rappeler qu'il reste à remplir.
- L'étiquette **« Provisional text »** des pages Philosophie et Savoir-faire fonctionne de la même façon : visible dans l'éditeur, jamais par vos visiteurs. Relisez ces textes avant d'ouvrir la boutique.
- Remplacez-les seulement par des informations confirmées.
- Pour des valeurs propres à chaque produit, créez des champs méta (**Paramètres → Données personnalisées → Produits**), par exemple `custom.composition`, puis reliez-les dans l'éditeur avec l'icône **« Connecter une source dynamique »**.

Les descriptions livrées ne décrivent que ce que montrent les photos : la couleur, l'emblème, le motif, les anses, la fermeture.

## 9. Typographies

- **Titres :** Anton (une seule graisse), en capitales.
- **Textes, navigation, libellés, boutons :** Plus Jakarta Sans (police variable, graisses 200 à 800, romain et italique).
- **Réglages :** **Theme settings → Typography**.
  - « Typeface » : « Anton and Plus Jakarta Sans, bundled with the theme » ou « From the Shopify library, chosen below », pour choisir les vôtres dans la bibliothèque Shopify. Les deux sélecteurs proposent Fjalla One et Inter au départ : ce ne sont que des valeurs d'attente.
  - « Headings in capitals » : Anton est dessinée pour les capitales ; ne le décochez qu'avec une autre police. « Heading weight » ne sert qu'avec une police de la bibliothèque.
  - Taille des titres et du texte.
- **Taille du logo :** **Theme settings → Logo**.

Les deux polices sont hébergées dans le thème (`assets/`, six fichiers `.woff2`, environ 150 Ko au total). Un navigateur ne charge que ce qu'il affiche : pour une page en français ou en anglais, deux fichiers au départ (environ 46 Ko), l'italique seulement là où il sert. Elles sont sous licence libre SIL Open Font License 1.1 ; les textes de licence sont dans `brand/fonts/`.

Cormorant Garamond et Manrope, les polices de la direction précédente, ne sont plus dans le thème.

## 10. Langues

Le thème est fourni en français et en anglais (`locales/fr.json` et `locales/en.default.json`). Les textes de contenu livrés (accueil, descriptions) sont en anglais, comme dans le brief.

- Ajoutez le français dans **Paramètres → Langues** pour que le sélecteur FR / EN apparaisse dans l'en-tête.
- Les textes de contenu se traduisent avec l'application gratuite **Translate & Adapt**.

## 11. Photos

- **Photos de départ :** les visuels fournis sont livrés comme photos de départ. Choisissez vos propres images dans chaque section, avec le champ « Image ».
- **Emplacements vides :** une zone sans photo affiche un emplacement marqué « Photograph to come », avec le brief de la photo à réaliser.

## 12. Contenu de ce dossier

- **`theme/`** : le thème Shopify, c'est-à-dire le contenu du ZIP.
- **`dist/hide-theme.zip`** : l'archive prête à importer.
- **`store/`** : `hide-products.csv` (import des deux produits), `photos/` (les deux photos à plat) et les logos de la page de paiement.
- **`brand/`** : l'emblème et le logo en SVG, les licences des polices, la **proposition de monogramme** (`hide-monogram.svg`, `hide-monogram-seal.svg`, `hide-monogram-pattern.svg`) et sa planche (`identity-sheet.png`, source `identity-sheet.html`), les fichiers de Cormorant Garamond et Manrope dont cette planche a besoin (`fonts/`), et `hide-teaser-9x16.mp4`, le teaser vertical de 14 secondes pour Instagram (sans son, sans prix ni date). **Le teaser date d'une ancienne direction artistique** : il n'a pas été refait.
- **`film/`** : le projet Remotion du teaser, pour changer ses textes ou ses photos et le rendre à nouveau (voir `film/README.md`). Il ne fait pas partie du thème.
- **`tools/`** : les scripts Python qui génèrent certaines sections (`gen_home.py` pour le héros et la lettre d'information, `gen_duo.py` pour « Product duo », `gen_system.py` pour « Feature, offset photo », « Principles », « Manifesto » et « Editorial wall », `gen_shop.py` pour celles de la version « boutique »). Ils ne servent qu'au développement. `lint_schema.py` contrôle la longueur des textes de l'éditeur (voir « Importer le thème »). `gen_views.py` recopie les modèles `page.…` vers leurs versions intégrées `collection.…`.
- **`preview/`** : un serveur d'aperçu local (`cd preview && npm install && npm start`, puis http://localhost:4300) avec des données de démonstration. Il ne sert qu'au développement et ne fait pas partie du thème. `HIDE_STORE=legacy PORT=4301 npm start` imite une boutique le jour de l'import : anciens produits, aucun menu, aucune page. `HIDE_STORE=real PORT=4302 npm start` imite la boutique telle qu'elle était le 7 décembre 2026 : deux produits `kimono` et `sac` sans prix ni stock, seules les pages FAQ et contact, seule la politique de confidentialité.
