# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, marque indépendante d'équipement de Jiu-Jitsu brésilien. Signature : « Beyond performance. »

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

L'accueil et la fiche produit retrouvent les deux pièces par leur identifiant. Avec d'autres identifiants, choisissez les produits dans l'éditeur :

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

Direction : une maison de luxe pour le Jiu-Jitsu, éditoriale, sobre et précise. Le bordeaux profond est la couleur de la maison ; un serif éditorial porte les titres, un sans discret tout le reste. Pas de doré, pas de dégradé décoratif, pas d'effet verre ni de lueur, pas de graphisme « sport de combat », aucun coin arrondi par défaut.

Le positionnement, la palette, la structure et les textes de l'accueil sont ceux de votre brief « Complete luxury brand & Shopify experience ».

### Le système

| Élément | Règle |
|---|---|
| **Couleurs** | Deep Burgundy `#451522` (la couleur de la maison), Dark Purple Burgundy `#681F35` (survol, sélection), Natural Beige `#E9DFD0`, Ivory `#F8F5EF`, Carbon Black `#171514`. Réglables dans **Theme settings → Colours**. |
| **Schémas** | Chaque section choisit son fond : Ivory, Beige, Burgundy ou Carbon. Le texte, les filets et les boutons s'accordent seuls. |
| **Titres** | Cormorant Garamond, graisse 500. Les grands titres (titre de page, titres de section, héros, menu) sont en capitales légèrement espacées ; les titres courants restent en bas de casse. |
| **Texte** | Manrope, 400, 15 px, interligne 1,62. |
| **Navigation et libellés** | Manrope, 600, 11 px, capitales espacées : l'en-tête, les boutons, les petits titres au-dessus des sections. |
| **Noms de produits** | En serif et en capitales dans les grandes présentations (accueil, fiche produit) ; en Manrope 11 px dans les cartes, le panier et la recherche. |
| **Grille** | 12 colonnes à partir de 990 px, largeur maximale 1600 px (**Theme settings → Layout**), marges de 20 à 48 px. |
| **Espacements** | Trois rythmes de section (S, M, L), choisis par section dans l'éditeur. |
| **Boutons** | Angles droits, 54 px de haut, libellé en petites capitales espacées. Plein bordeaux sur fond clair (prune au survol), plein ivoire sur fond foncé, ou simple lien souligné. Pour 2 px d'arrondi : **Theme settings → Layout → Corners → Soft**. |
| **Cartes produit** | Photo 4:5, nom à gauche, prix à droite, couleur en dessous. Deuxième photo et tailles au survol. |
| **Formats d'image** | Portrait 4:5 pour les produits et l'éditorial, carré pour les photos à plat, 16:9 pour le film du fondateur. |
| **Seuils** | Téléphone jusqu'à 749 px, tablette de 750 à 989 px, ordinateur à partir de 990 px, grand écran à partir de 1200 px. |
| **Numérotation** | Les listes (menu, détails, principes, lookbook) sont numérotées 01, 02, 03. |

### Accueil

Neuf temps, dans l'ordre de votre brief. Chaque temps est une section de l'éditeur de thème, à déplacer, masquer ou dupliquer.

1. **Héros** (« Hero », disposition « A figure on a plain ground ») : un fond bordeaux profond, le film du kimono qui tourne à droite (en haut sur téléphone), fondu dans le fond. Le titre « Built for those who go beyond. », le sous-titre, le bouton « Discover HIDE » et le lien « Explore the collection ». L'en-tête est transparent sur le héros.
2. **Manifeste** (« Statement », beige) : « Not made for everyone. », le texte du brief, et le détail de l'emblème brodé sur le revers.
3. **The Signature Collection** (« Product duo », ivoire) : les deux pièces en grand. Sous chaque photo : le type, le nom, le prix, la couleur et les tailles (une taille épuisée est barrée). Tout vient de la fiche Shopify du produit ; aucun badge.
4. **The details** (« Details », carbone) : le col, le tissage, les coutures, la broderie, chacun avec sa photo en gros plan et un texte court. Le champ « Specification » de chaque bloc attend une caractéristique vérifiée ; tant qu'il est entre crochets, il n'est pas montré aux visiteurs.
5. **HIDE Equipment** (« Image with text », beige) : le sac baril, photographié sur son socle, avec le lien vers sa fiche.
6. **Campagne** (« Campaign ») : trois photographies côte à côte, la signature « Beyond performance. » et le lien vers le lookbook.
7. **Philosophie** (« Values », bordeaux) : « Excellence is a discipline. » et cinq principes. Aucune histoire de fondation, aucun lieu de fabrication, aucun engagement qui n'ait été confirmé.
8. **Lettre d'information** (« Newsletter ») : « Enter the HIDE world. » Le formulaire crée un contact client dans Shopify, sans application.
9. **Pied de page** carbone : la signature, Instagram, les colonnes Collections, The House, Client services et Legal information, puis le nom HIDE sur toute la largeur. Sa propre lettre d'information est laissée de côté sur l'accueil, qui se termine déjà par elle (bloc « Newsletter » du pied de page, « Leave it out on the home page »).

**Le film du héros.** C'est votre vidéo du kimono sur fond bordeaux : recadrée, sans le son, cinq secondes en boucle (`assets/hide-kimono-turn.mp4`, 580 × 724 px, environ 300 Ko, et son image fixe `hide-kimono-turn.jpg`).

- Il joue en silence quand il est à l'écran et s'arrête dès qu'il en sort.
- Les visiteurs qui ont demandé moins d'animations, ou qui économisent leurs données, voient l'image fixe.
- **Pour le remplacer :** section « Hero » → « Video » (votre fichier) ou « Image ». Décochez « Play the turning kimono film that ships with the theme » pour le retirer.
- **Sa définition est celle du fichier reçu.** Pour un très grand écran, un export d'au moins 1080 px de large sera plus net.

**Réglages utiles :**

- **Photos :** celles livrées font 1122 px de large. Pour un très grand écran, importez des photos d'au moins 1600 px.
- **Liens de l'accueil :** « Discover HIDE » mène à `/pages/philosophy`, « Discover the bag » à `/products/sac-baril`, « Craftsmanship » à `/pages/craft`, « View the lookbook » à `/pages/lookbook`. Si vos identifiants diffèrent, corrigez-les dans la section concernée.
- **Les produits de la section 3** se choisissent dans chaque bloc « Product ». Tant qu'un produit n'est pas trouvé, le bloc garde sa photo et son nom, sans prix.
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
- **« Built detail by detail. »** : sur le kimono seulement. Le réglage « Only on products of this type » de la section « Details » vaut `Kimono`.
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
4. **Signature** (fond bordeaux) : « Built for those who go beyond. » et le lien vers la collection.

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

- **En-tête :** sur ordinateur, quatre liens à gauche (New arrivals, Kimonos, Equipment, The House), l'emblème qui tourne au centre, sans le nom, puis recherche, compte et panier à droite. Sur téléphone, le bouton du menu à gauche. Sur le héros de l'accueil et sur les pages à héros foncé, la barre est transparente et ses éléments passent en ivoire ; elle prend son fond dès que la page défile.
  - **Réglages :** section « Header ». « Menu » : un menu Shopify à la place de la navigation intégrée. « Navigation on desktop » : « Links in the header » ou « Menu button (side panel) ». « Links shown in the header » : de 3 à 9 liens, les suivants passent derrière « More ». « Help link » : un petit lien à côté des icônes, vide par défaut. « Show the language switch (FR / EN) » le met dans l'en-tête ; le choix de langue reste dans le pied de page.
  - **Réglage :** section « Header », « Logo » : « The emblem alone, turning », « The emblem alone, still » ou « Emblem and name ». Une image de logo choisie dans **Theme settings → Logo** remplace les trois.
- **Menu du téléphone :** un tiroir bordeaux, liens numérotés en grandes capitales, puis recherche, compte, favoris et Instagram.
- **Pied de page :** fond carbone, la signature « Beyond performance. », quatre colonnes de liens et la lettre d'information, puis le nom HIDE sur toute la largeur. La colonne « Legal information » liste le menu choisi dans « Legal menu », ou à défaut les politiques saisies dans **Paramètres → Politiques**.
- **Barre du bas, sur mobile :** Accueil, Recherche, Collections, Favoris et Panier. Elle apparaît au défilement, le visiteur peut la masquer, et elle s'efface devant la barre d'achat. Réglages : section « Bottom shortcut bar » du pied de page.
- **Favoris :** le cœur sur les cartes et la fiche produit, gardés dans le navigateur du visiteur, sans compte. Dans l'en-tête, le cœur n'apparaît qu'une fois un produit enregistré (réglage « Favourites heart in the header » : dès qu'un produit est enregistré, toujours, ou jamais). Pour désactiver les favoris : **Theme settings → Favorites**.
- **Retour en haut :** sur ordinateur, un bouton carré après un long défilement.

### Animations

Volontairement discrètes.

- **Intro :** à l'ouverture, le film de l'emblème qui tourne, sur fond ivoire, environ 3 secondes. Un clic la passe.
  - **Réglages :** **Theme settings → Motion**. La fréquence est d'une fois par visite ou à chaque page.
  - Si un navigateur ne peut pas lire le film, l'emblème fixe s'affiche brièvement à la place.
  - Elle ne s'affiche pas dans l'éditeur de thème.
- **Au défilement :** les textes montent légèrement, les photos se dévoilent, les tuiles arrivent l'une après l'autre.
- **Héros :** le film du kimono tourne en boucle, en silence ; le titre, le texte et les boutons montent à l'arrivée. Un bouton rond met le film en pause.
- **Sections de la version « boutique »** (onglets, rangées de photos, tuiles de taille, cartes d'achat) : leurs animations sont inchangées, pour le jour où vous les ajoutez.
- **Entre les pages :** un fondu court (**Theme settings → Motion**).
- **Film du fondateur :** il joue en silence tant qu'il est à l'écran, et s'arrête dès qu'il en sort.
- **Lookbook :** le mur de photographies suit le défilement. Avec « moins d'animations », ou sur écran tactile, il redevient une bande à faire glisser.
- **Au survol :** photos, liens et boutons réagissent sans se déplacer.
- Toutes les animations sont coupées pour les visiteurs qui ont demandé moins d'animations dans leur système. Ils voient l'emblème fixe à la place du film, dans l'intro comme dans l'en-tête.

## 8. Caractéristiques techniques : à compléter, jamais à inventer

Le thème n'affiche **aucun faux avis, aucun faux compteur, aucune fausse rupture de stock**. Le stock bas n'apparaît que si l'inventaire Shopify est suivi.

Certains blocs contiennent des **emplacements marqués entre crochets**, par exemple `[Composition to be confirmed]`.

- **Vos visiteurs ne les voient pas.** Une ligne ou un paragraphe encore entre crochets n'est affiché que dans l'éditeur de thème, pour vous rappeler qu'il reste à remplir.
- L'étiquette **« Provisional text »** des pages Philosophie et Savoir-faire fonctionne de la même façon : visible dans l'éditeur, jamais par vos visiteurs. Relisez ces textes avant d'ouvrir la boutique.
- Remplacez-les seulement par des informations confirmées.
- Pour des valeurs propres à chaque produit, créez des champs méta (**Paramètres → Données personnalisées → Produits**), par exemple `custom.composition`, puis reliez-les dans l'éditeur avec l'icône **« Connecter une source dynamique »**.

Les descriptions livrées ne décrivent que ce que montrent les photos : la couleur, l'emblème, le motif, les anses, la fermeture.

## 9. Typographies

- **Titres :** Cormorant Garamond (police variable, graisses 300 à 700, romain et italique).
- **Textes, navigation, libellés, boutons :** Manrope (police variable, graisses 200 à 800).
- **Réglages :** **Theme settings → Typography**.
  - « Typeface » : « Cormorant Garamond and Manrope, bundled with the theme » ou « From the Shopify library, chosen below », pour choisir les vôtres dans la bibliothèque Shopify.
  - « Heading weight » : Regular, Medium ou Bold. « Main headings in capitals » : décochez-le pour passer les grands titres en bas de casse.
  - Taille des titres et du texte.
- **Taille du logo :** **Theme settings → Logo**.

Les deux polices sont hébergées dans le thème (`assets/`, six fichiers `.woff2`, environ 180 Ko au total). Un navigateur ne charge que ce qu'il affiche : pour une page en français ou en anglais, deux fichiers au départ (environ 61 Ko), l'italique seulement là où il sert. Elles sont sous licence libre SIL Open Font License 1.1 ; les textes de licence sont dans `brand/fonts/`.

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
- **`brand/`** : l'emblème et le logo en SVG, les licences des polices, la **proposition de monogramme** (`hide-monogram.svg`, `hide-monogram-seal.svg`, `hide-monogram-pattern.svg`) et sa planche (`identity-sheet.png`, source `identity-sheet.html`), et `hide-teaser-9x16.mp4`, le teaser vertical de 14 secondes pour Instagram (sans son, sans prix ni date). **Le teaser date d'une ancienne direction artistique** : il n'a pas été refait.
- **`film/`** : le projet Remotion du teaser, pour changer ses textes ou ses photos et le rendre à nouveau (voir `film/README.md`). Il ne fait pas partie du thème.
- **`tools/`** : les scripts Python qui génèrent certaines sections (`gen_home.py` et `gen_duo.py` pour celles de l'accueil, `gen_shop.py` pour celles de la version « boutique »). Ils ne servent qu'au développement. `gen_views.py` recopie les modèles `page.…` vers leurs versions intégrées `collection.…`.
- **`preview/`** : un serveur d'aperçu local (`cd preview && npm install && npm start`, puis http://localhost:4300) avec des données de démonstration. Il ne sert qu'au développement et ne fait pas partie du thème. `HIDE_STORE=legacy PORT=4301 npm start` imite une boutique le jour de l'import : anciens produits, aucun menu, aucune page.
