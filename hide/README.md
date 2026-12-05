# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, maison de kimonos de Jiu-Jitsu brésilien.

- **Archive à importer :** `dist/hide-theme.zip`. Le contenu du dossier `theme/` est à la racine de l'archive.
- **Paiement :** le checkout Shopify natif. Aucun checkout personnalisé.

## 1. Importer le thème

1. Dans l'admin Shopify, ouvrez **Boutique en ligne → Thèmes**.
2. Dans « Bibliothèque de thèmes », cliquez **Ajouter un thème → Importer un fichier ZIP** et choisissez `hide-theme.zip`.
3. Une fois l'import terminé, cliquez **Personnaliser** pour vérifier le rendu, puis **Publier** quand tout est prêt.

Avec Shopify CLI, depuis le dossier `theme/` : `shopify theme push --unpublished`, puis `shopify theme dev` pour un aperçu local.

**Chaque ZIP importé crée un nouveau thème.** Les réglages faits dans l'éditeur sur un import précédent ne sont pas repris : publiez le dernier import, puis supprimez les anciens.

### Retirer l'ancienne boutique (Migmods)

Le thème ne lit plus aucun menu de l'ancienne boutique. Les produits, collections et pages, eux, sont des données de la boutique : le thème ne peut pas les supprimer. Tant qu'ils existent, ils restent visibles dans « Toutes les pièces », la page des collections et la recherche.

À faire dans l'admin Shopify :

1. **Produits :** archivez ou supprimez les anciens produits (montres, etc.).
2. **Collections :** supprimez les anciennes collections.
3. **Pages et articles de blog :** supprimez ceux de l'ancienne boutique.
4. **Navigation :** supprimez les anciens menus, puis créez ceux de HIDE (tableau ci-dessous).
5. **Thèmes :** publiez HIDE, puis supprimez l'ancien thème.
6. **Paramètres → Général :** vérifiez le nom de la boutique. **Préférences :** vérifiez le titre et la description de la page d'accueil.

## 2. Ce qu'il faut créer dans l'admin

### Menus (Boutique en ligne → Navigation)

Le thème lit ces menus par leur identifiant (*handle*). Créez-les avec exactement ces identifiants : ils sont propres à HIDE, pour ne jamais afficher un menu de l'ancienne boutique.

| Identifiant | Où il apparaît | Contenu conseillé |
|---|---|---|
| `hide-menu` | Menu burger (panneau gauche) et suggestions de recherche | Collections, Kimonos, Accessoires, La philosophie, Journal, Contact |
| `hide-collections` | Pastilles en haut des pages collection, colonne « Collections » du pied de page | The Signature Collection, Kimonos, Accessoires, Toutes les pièces |
| `hide-maison` | Colonne « Maison » du pied de page | La philosophie, Notre savoir-faire, Journal, Contact |
| `hide-service` | Colonne « Service client » du pied de page | Contact, Livraison et retours, Questions, Guide des tailles |
| `hide-legal` | Ligne légale en bas du pied de page | Mentions légales, CGV, Politique de confidentialité |

Tant qu'un menu n'existe pas :

- **Menu burger :** il propose « Boutique » et « Collections ».
- **Pied de page :** la colonne correspondante est masquée.
- **Ligne légale :** elle affiche les politiques de la boutique (**Paramètres → Politiques**).

Vous pouvez aussi choisir un autre menu dans l'éditeur, dans les sections « Header » et « Footer ».

### Pages (Boutique en ligne → Pages)

Créez chaque page et choisissez le modèle indiqué dans « Modèle de thème ».

| Page | Identifiant conseillé | Modèle |
|---|---|---|
| La philosophie | `philosophy` | `page.philosophy` |
| Notre savoir-faire | `craft` | `page.craft` |
| Contact | `contact` | `page.contact` (formulaire et FAQ) |
| Questions fréquentes | `faq` | `page.faq` |
| Guide des tailles | `size-guide` | `page.size-guide` (ouvert aussi en fenêtre depuis la fiche produit) |
| Mentions légales | `legal-notice` | `page` |

### Collections

- **`signature`** est la collection mise en avant sur l'accueil (« The Signature Collection »). Vous pouvez en choisir une autre dans l'éditeur.
- `kimonos` et `accessories` sont proposées dans les menus. Toute collection fonctionne avec le modèle `collection`.

### Filtres

Installez l'application gratuite **Search & Discovery**. Activez les filtres Disponibilité, Prix, Taille et Couleur : la page collection les affiche tels quels, sans réglage dans le thème.

### Produits

- **Option de taille :** nommée « Taille » ou « Size ». C'est elle qui donne les boutons de taille sur la fiche produit et l'**ajout rapide** sur les cartes : au survol sur ordinateur, derrière le bouton « + » sur mobile. Un produit sans variante s'ajoute d'un seul appui sur « + ».
- **Option de couleur :** nommée « Couleur », « Coloris » ou « Colour ». Chaque valeur devient une pastille de couleur. Les couleurs se règlent dans **Theme settings → Product cards → Colour swatches** (les réglages du thème sont libellés en anglais dans l'éditeur).
- **Galerie des cartes :** jusqu'à 4 photos par produit, que l'on fait glisser sur mobile. Sur ordinateur, la deuxième photo apparaît au survol.
- **Badge promotion :** il s'affiche seulement si un « prix avant réduction » est renseigné. Le pourcentage est calculé, jamais inventé.

### Caractéristiques techniques : à compléter, jamais à inventer

Le bloc « Détails et caractéristiques » de la fiche produit contient des **emplacements volontairement marqués entre crochets**, par exemple `[Composition to be confirmed]`, `[Country of manufacture to be confirmed]`.

- Remplacez-les seulement par des informations confirmées.
- Pour remplir les valeurs produit par produit, créez des champs méta produit (**Paramètres → Données personnalisées → Produits**), par exemple `custom.composition`, `custom.grammage` ou `custom.fabrication`.
- Dans l'éditeur, reliez chaque valeur à son champ méta avec l'icône **« Connecter une source dynamique »**.
- Supprimez une ligne plutôt que d'y laisser une information non vérifiée.

Le thème n'affiche **aucun faux avis, aucun faux compteur, aucune fausse rupture de stock**. Le stock bas n'apparaît que si l'inventaire Shopify est suivi, avec un seuil réglable.

## 3. Le design (inspiré de la structure de maison52.com)

Seuls la mise en page et l'ergonomie s'inspirent de maison52.com. Les textes, photos, logo, couleurs et typographies sont ceux de HIDE.

- **En-tête :** menu burger et sélecteur de langue FR / EN à gauche, logo HIDE au centre (emblème et nom), recherche, compte, favoris et panier à droite. Il est transparent sur la grande photo d'accueil, puis devient ivoire au défilement.
- **Barre du bas, sur mobile :** une barre flottante arrondie avec Accueil, Recherche, Collections, Favoris et Panier, avec compteurs.
  - Elle apparaît dès que l'on fait défiler la page, et le visiteur peut la masquer avec la petite croix.
  - Elle s'efface quand la barre d'achat de la fiche produit est affichée.
  - **Réglages :** section « Bottom shortcut bar » du pied de page. 5 raccourcis au maximum, avec l'action, l'icône et le libellé ; options « Afficher après défilement », « Masquable » et « Aussi sur ordinateur ».
- **Favoris :** le cœur sur les cartes et la fiche produit. Ils sont gardés dans le navigateur du visiteur, sans compte, et listés dans le panneau Favoris. Un message confirme l'ajout, avec un bouton « Voir ». Vous pouvez désactiver les favoris dans **Theme settings → Favorites → Enable favorites**.
- **Cartes produit :** galerie avec points, cœur, badge, ajout rapide par taille (survol sur ordinateur, bouton « + » sur mobile).
- **Pages collection :** pastilles de collections, grand titre centré, barre « Filtrer | Trier ».
- **Fiche produit :** photos en grille 2 × 2, informations centrées, bouton « Ajouter aux favoris », barre d'achat flottante.
- **Vus récemment :** une bande en bas de la fiche produit rappelle les pièces déjà consultées. Elle est gardée dans le navigateur du visiteur et reste masquée tant qu'il n'y a rien à montrer (section « Recently viewed »).
- **Retour en haut :** sur ordinateur, un bouton rond apparaît en bas à droite après un long défilement.
- **Accueil :** une bande de photos qui défile lentement (section « Gallery strip »). Elle s'arrête au survol et devient fixe si le visiteur a demandé moins d'animations.
- **Pied de page :** grande signature « HIDE ©année » en bas (option « show_signature »).
- **Boutons et champs :** boutons arrondis (pilule) et champs de formulaire aux angles adoucis par défaut. Passez-les en carré dans **Theme settings → Layout → Button shape**.

### Animations

- **Intro :** à l'ouverture du site, l'emblème seul se dessine sur fond pourpre, puis laisse place à la page (environ 2 secondes ; un clic la passe).
  - **Réglages :** **Theme settings → Motion → Logo intro**, avec la fréquence : une fois par visite (par défaut) ou à chaque page.
  - Elle ne s'affiche pas dans l'éditeur de thème.
- **Au défilement :** les titres calligraphiés s'écrivent, les photos se dévoilent et glissent légèrement.
- **Au survol :** cartes, boutons, liens du pied de page et logo réagissent.
- Toutes les animations sont coupées pour les visiteurs qui ont demandé moins d'animations dans leur système.

## 4. Typographies

- **Grands titres :** Pinyon Script, une calligraphie à la plume, légèrement épaissie pour la lisibilité. Pour revenir au serif : **Theme settings → Typography → Display headings → Serif**.
- **Autres titres :** Cormorant Garamond, en graisses 500 à 600.
- **Textes :** Manrope, en graisses 500 à 700.
- **Taille du logo :** **Theme settings → Logo** (72 px sur ordinateur et 52 px sur mobile par défaut).

Les trois polices sont hébergées dans le thème (`assets/`), sous licence libre SIL Open Font License 1.1 ; le texte de la licence est dans `brand/fonts/OFL.txt`.

## 5. Langues

Le thème est fourni en français et en anglais (`locales/fr.json` et `locales/en.default.json`).

- Ajoutez le français dans **Paramètres → Langues** pour que le sélecteur FR / EN apparaisse dans l'en-tête.
- Les textes de contenu (titres des sections, etc.) se traduisent avec l'application gratuite **Translate & Adapt**.

## 6. Photos à remplacer

- **Photos de départ :** les visuels de campagne fournis sont livrés comme photos de départ. Choisissez vos propres images dans chaque section, avec le champ « Image ».
- **Emplacements vides :** une zone sans photo affiche un **emplacement clairement marqué** (« Photograph to come »), avec le brief de la photo à réaliser.

## 7. Contenu de ce dossier

- **`theme/`** : le thème Shopify, c'est-à-dire le contenu du ZIP.
- **`dist/hide-theme.zip`** : l'archive prête à importer.
- **`brand/`** : l'emblème et le logo en SVG, ainsi que les licences des polices.
- **`tools/`** : les scripts Python qui génèrent certaines sections. Ils ne servent qu'au développement.
- **`preview/`** : un serveur d'aperçu local (`cd preview && npm install && npm start`, puis http://localhost:4300) avec des données de démonstration et la QA automatisée (`node qa.js`). Il ne sert qu'au développement et ne fait pas partie du thème.
