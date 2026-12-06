# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, maison de kimonos de Jiu-Jitsu brésilien.

- **Archive à importer :** `dist/hide-theme.zip`. Le contenu du dossier `theme/` est à la racine de l'archive.
- **Kit boutique :** `store/` contient le fichier d'import des deux produits, leurs photos et le logo pour la page de paiement.
- **Paiement :** le checkout Shopify natif. Aucun checkout personnalisé.

## 1. Mise en route

À faire dans l'admin Shopify, dans cet ordre. Chaque étape est détaillée plus bas.

1. **Importer le thème** (`dist/hide-theme.zip`) et le publier.
2. **Importer les deux produits** (`store/hide-products.csv`).
3. **Créer la collection** « The Signature Collection ».
4. **Créer les pages**, dont le guide des tailles.
5. **Créer les menus.**
6. **Habiller la page de paiement** (logo et couleurs).
7. **Activer la bannière cookies** de Shopify.
8. **Retirer les données de l'ancienne boutique** (Migmods).

**Ce qui marche dès l'import, sans rien créer :**

- **Les menus.** Tant qu'un menu n'existe pas, le thème affiche sa navigation intégrée : la collection, le lookbook, la philosophie, le savoir-faire, le fondateur, le guide des tailles, le contact.
- **Les pages de la maison.** Tant qu'une page n'existe pas, le thème ouvre sa version intégrée (voir « Pages »).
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

- **Accueil :** section « Product duo », un bloc « Piece » par pièce.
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

**Avant que ces pages existent.** Chaque page de la maison (toutes sauf les mentions légales) a une version intégrée au thème, ouverte à l'adresse `/collections/all?view=` suivie de l'identifiant, par exemple `/collections/all?view=founder`.

- Les menus intégrés et tous les liens du thème y mènent d'eux-mêmes.
- Dès qu'une page est créée avec l'identifiant du tableau, les liens pointent vers elle, sans réglage.
- **Deux modèles distincts.** La page (`page.founder`) et sa version intégrée (`collection.founder`) se modifient séparément dans l'éditeur. Une fois vos pages créées, ne modifiez plus que les modèles `page.…`.
- **À vérifier après l'import :** ouvrez le menu, puis « Le fondateur ». Ce mécanisme (`?view=`) est une fonction standard de Shopify, mais il n'a pas pu être essayé dans votre boutique depuis l'environnement de développement.

### Menus (Boutique en ligne → Navigation)

Le thème lit ces menus par leur identifiant. Créez-les avec exactement ces identifiants : ils sont propres à HIDE, pour ne jamais afficher un menu de l'ancienne boutique.

| Identifiant | Où il apparaît | Contenu conseillé |
|---|---|---|
| `hide-menu` | Menu burger et suggestions de recherche | Le kimono (produit), Le sac (produit), Le lookbook, La philosophie, Le fondateur, Notre savoir-faire, Guide des tailles, Contact |
| `hide-collections` | Pastilles des pages collection, colonne « Collections » du pied de page | Le kimono, Le sac, The Signature Collection, Le lookbook |
| `hide-maison` | Colonne « Maison » du pied de page | La philosophie, Le fondateur, Notre savoir-faire, Le lookbook, Contact |
| `hide-service` | Colonne « Service client » du pied de page | Contact, Livraison et retours, Questions, Guide des tailles |
| `hide-legal` | Ligne légale du pied de page | Mentions légales, CGV, Politique de confidentialité |

Tant qu'un menu n'existe pas :

- **Menu burger :** il affiche la navigation intégrée : La collection, Le lookbook, La philosophie, Le savoir-faire, Le fondateur, Guide des tailles, Contact.
- **Recherche :** les suggestions reprennent la collection, le lookbook, le fondateur et le guide des tailles.
- **Pied de page :** chaque colonne affiche ses liens intégrés. Réglage par colonne : bloc « Menu », « Until a menu is chosen ».
- **Ligne légale :** elle affiche les politiques de la boutique (**Paramètres → Politiques**).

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
| Arrière-plan | `#F7F3EC` (ivoire) |
| Récapitulatif de commande | `#E9DFCE` (champagne) |
| Accent et boutons | `#501C32` (bordeaux) |
| Texte | `#292321` (brun encre) |

4. **Polices :** choisissez un serif pour les titres et une police sans empattement pour le texte. Les polices du thème ne sont pas proposées sur la page de paiement.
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

Seuls la mise en page et l'ergonomie s'inspirent de maison52.com. Les textes, photos, logo, couleurs et typographies sont ceux de HIDE.

### Accueil

1. **Héros sans photo :** sur fond ivoire, centrés, le petit titre « Maison de Jiu-Jitsu », le titre calligraphié, une phrase et les deux boutons. Ni photo ni emblème : le logo est dans l'en-tête.
2. **Les deux pièces côte à côte**, avec leur prix.
3. **Le manifeste** et **les détails**.
4. **Le fondateur :** sur fond encre, quelques mots à gauche, le film à droite, et le lien vers sa page. Section « Film with words ».
5. **Les valeurs**, puis **l'inscription à la lettre**.

Il n'y a plus de carrousel sur l'accueil. Les sections « Campaign » et « Gallery strip » restent disponibles dans l'éditeur si vous voulez les remettre.

**Réglages du héros** (section « Hero ») : « Layout » sur « Words only, on a plain ground », petit titre (« Small heading »), textes et boutons. Pour remettre une photo, choisissez « Split: words and photograph side by side » ou « Full screen photograph », puis une image.

### Fiche produit

- **Photos :** la première en grand, les suivantes en grille. Sur mobile, on les fait glisser.
- **Informations :** titre, prix, description complète, couleur, tailles avec le lien « Size guide », bouton d'ajout, favoris, réassurance.
- **Une seule couleur :** elle est simplement indiquée, sans bouton à choisir.
- **Barre d'achat flottante :** elle apparaît quand le bouton d'ajout sort de l'écran.
- **« The details » :** sur le kimono seulement. Le réglage « Only on products of this type » de la section « Details » vaut `Kimono`.
- **« Complete the ritual » :** l'autre pièce.
- **Vus récemment :** les pièces déjà consultées, gardées dans le navigateur du visiteur.

### Panier

- **Ajout au panier :** le tiroir « Your bag » s'ouvre à droite, avec la pièce, la taille, la quantité et le bouton « Checkout ».
- **Page panier :** la même liste, une note de commande et le récapitulatif.

### Page « Le fondateur »

Le modèle `page.founder` présente Lorenzo Nyambit, dit Panthère, en trois sections.

1. **Titre :** « The founder », son nom calligraphié, une phrase.
2. **Film** (section « Film ») : le montage de soirée de combat fourni, 17 secondes, en boucle.
   - Il est livré **sans le son** et affiché **en noir et blanc** ; décochez « Show the film in black and white » pour la couleur.
   - Il ne démarre que lorsqu'il est à l'écran. Un bouton rond permet de le mettre en pause.
   - Sur mobile il occupe toute la largeur. Pour le remplacer, choisissez une vidéo dans le champ « Film ».
3. **Présentation et fiche** (section « Profile ») : le texte, le bilan en trois chiffres et une liste de faits. Chaque fait est un bloc « Fact » : vous pouvez en ajouter, en retirer ou les corriger dans l'éditeur.

Ce que la fiche affiche, d'après vos informations : nom, surnom, disciplines, club (Team Silva), vice-champion de France de grappling, bilan MMA amateur 1-1-0, classement Europe n° 12 401 (aussi classé en Europe de l'Ouest et en France), et le lien Instagram `@pantherebjj`. Une note précise « Record and ranking as listed in December 2026 » : mettez la date à jour quand le bilan change.

Ce qui n'a **pas** été repris de l'affiche du partenaire :

- **« Champion du monde UFC »** et le palmarès **« 10-3-0 »**. Ils contredisent la fiche de combattant que vous avez fournie (bilan amateur 1-1-0). Un titre inexact sur une boutique est une publicité trompeuse ; ajoutez un bloc « Fact » si vous pouvez le justifier.
- La série en cours et les champs « N/A » (naissance, ville) de la fiche.

**Droits sur le film.** Il provient d'une publication TikTok. La musique a été retirée, car sa licence ne couvre pas un site marchand. Vérifiez que vous avez l'accord de la personne ou de l'organisation qui a filmé, ainsi que celui de l'organisateur : on y voit d'autres personnes et des logos de sponsors.

### Lookbook

Un mur de dix photographies, sur fond pourpre, que l'on parcourt de côté.

- **Sur ordinateur :** la page s'arrête et le mur défile latéralement avec la molette, jusqu'à la carte finale qui mène à la collection.
- **Sur téléphone :** une bande à faire glisser du doigt.
- **Repères :** un compteur (« 3 / 10 ») et une ligne de progression. Chaque photo porte un chiffre romain et une légende.
- **Légendes :** elles disent ce que montre la photo, sans rien affirmer sur les matières ou la fabrication.
- **Réglages :** section « Lookbook ». Chaque photo est un bloc : image, forme (haute, carrée, large) et légende.

### Partout

- **En-tête :** menu burger et sélecteur de langue à gauche, l'emblème qui tourne au centre, sans le nom, puis recherche, compte, favoris et panier à droite. L'emblème prend la couleur de l'en-tête (encre sur fond clair, champagne sur une photo).
  - **Réglage :** section « Header », « Logo » : « The emblem alone, turning », « The emblem alone, still » ou « Emblem and name ». Une image de logo choisie dans **Theme settings → Logo** remplace les trois.
- **Barre du bas, sur mobile :** Accueil, Recherche, Collections, Favoris et Panier. Elle apparaît au défilement, le visiteur peut la masquer, et elle s'efface devant la barre d'achat. Réglages : section « Bottom shortcut bar » du pied de page.
- **Favoris :** le cœur sur les cartes et la fiche produit, gardés dans le navigateur du visiteur, sans compte. Pour les désactiver : **Theme settings → Favorites**.
- **Cartes produit :** galerie avec points, cœur, ajout rapide par taille (survol sur ordinateur, bouton « + » sur mobile).
- **Retour en haut :** sur ordinateur, un bouton rond après un long défilement.
- **Boutons et champs :** arrondis par défaut. Pour des angles droits : **Theme settings → Layout → Button shape**.

### Animations

- **Intro :** à l'ouverture, le film de l'emblème qui tourne, sur fond ivoire, environ 3 secondes. Un clic la passe.
  - **Réglages :** **Theme settings → Motion**. « Intro style » propose le film ou l'emblème dessiné sur fond pourpre ; la fréquence est d'une fois par visite ou à chaque page.
  - Si un navigateur ne peut pas lire le film, l'emblème fixe s'affiche brièvement à la place.
  - Elle ne s'affiche pas dans l'éditeur de thème.
- **Au défilement :** les titres calligraphiés s'écrivent, les photos se dévoilent.
- **Film du fondateur :** il joue en silence tant qu'il est à l'écran, et s'arrête dès qu'il en sort.
- **Lookbook :** le mur de photographies suit le défilement. Avec « moins d'animations », ou sur écran tactile, il redevient une bande à faire glisser.
- **Au survol :** cartes, boutons, liens et logo réagissent.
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

- **Grands titres :** Carattere, une calligraphie de chancellerie, choisie pour sa lisibilité (les lettres restent ouvertes et distinctes, même en petit). Pour revenir au serif : **Theme settings → Typography → Display headings → Serif**.
- **Autres titres :** Cormorant Garamond.
- **Textes :** Manrope.
- **Taille du logo :** **Theme settings → Logo**.

Les trois polices sont hébergées dans le thème (`assets/`), sous licence libre SIL Open Font License 1.1 ; le texte de la licence est dans `brand/fonts/OFL.txt`.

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
- **`brand/`** : l'emblème et le logo en SVG, les licences des polices, et `hide-teaser-9x16.mp4`, le teaser vertical de 14 secondes pour Instagram (sans son, sans prix ni date).
- **`film/`** : le projet Remotion du teaser, pour changer ses textes ou ses photos et le rendre à nouveau (voir `film/README.md`). Il ne fait pas partie du thème.
- **`tools/`** : les scripts Python qui génèrent certaines sections. Ils ne servent qu'au développement. `gen_views.py` recopie les modèles `page.…` vers leurs versions intégrées `collection.…`.
- **`preview/`** : un serveur d'aperçu local (`cd preview && npm install && npm start`, puis http://localhost:4300) avec des données de démonstration. Il ne sert qu'au développement et ne fait pas partie du thème. `HIDE_STORE=legacy PORT=4301 npm start` imite une boutique le jour de l'import : anciens produits, aucun menu, aucune page.
