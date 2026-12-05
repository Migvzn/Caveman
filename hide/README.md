# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, maison de kimonos de Jiu-Jitsu brésilien.

- **Archive à importer :** `dist/hide-theme.zip`. Le contenu du dossier `theme/` est à la racine de l'archive.
- **Paiement :** le checkout Shopify natif. Aucun checkout personnalisé.

## 1. Importer le thème

1. Dans l'admin Shopify, ouvrez **Boutique en ligne → Thèmes**.
2. Dans « Bibliothèque de thèmes », cliquez **Ajouter un thème → Importer un fichier ZIP** et choisissez `hide-theme.zip`.
3. Une fois l'import terminé, cliquez **Personnaliser** pour vérifier le rendu, puis **Publier** quand tout est prêt.

Avec Shopify CLI, depuis le dossier `theme/` : `shopify theme push --unpublished`, puis `shopify theme dev` pour un aperçu local.

## 2. Ce qu'il faut créer dans l'admin

### Menus (Boutique en ligne → Navigation)

Le thème lit ces menus par leur identifiant (*handle*). Créez-les avec exactement ces identifiants.

| Identifiant | Où il apparaît | Contenu conseillé |
|---|---|---|
| `main-menu` | Menu burger (panneau gauche) et suggestions de recherche | Collections, Kimonos, Accessoires, La philosophie, Journal, Contact |
| `collections` | Pastilles en haut des pages collection, colonne « Collections » du pied de page | The Signature Collection, Kimonos, Accessoires, Toutes les pièces |
| `maison` | Colonne « Maison » du pied de page | La philosophie, Notre savoir-faire, Journal, Contact |
| `footer` | Colonne « Service client » du pied de page | Contact, Livraison et retours, Questions, Guide des tailles |
| `legal` | Ligne légale en bas du pied de page | Mentions légales, CGV, Politique de confidentialité |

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

- **Option de taille :** nommée « Taille » ou « Size ». C'est elle qui donne les boutons de taille sur la fiche produit et l'**ajout rapide** au survol des cartes, sur ordinateur.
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
- **Favoris :** le cœur sur les cartes et la fiche produit. Ils sont gardés dans le navigateur du visiteur, sans compte, et listés dans le panneau Favoris. Vous pouvez les désactiver dans **Theme settings → Favorites → Enable favorites**.
- **Cartes produit :** galerie avec points, cœur, badge, ajout rapide par taille au survol.
- **Pages collection :** pastilles de collections, grand titre centré, barre « Filtrer | Trier ».
- **Fiche produit :** photos en grille 2 × 2, informations centrées, bouton « Ajouter aux favoris », barre d'achat flottante.
- **Accueil :** une bande de photos qui défile lentement (section « Gallery strip »). Elle s'arrête au survol et devient fixe si le visiteur a demandé moins d'animations.
- **Pied de page :** grande signature « HIDE ©année » en bas (option « show_signature »).
- **Boutons :** arrondis (pilule) par défaut. Passez-les en carré dans **Theme settings → Layout → Button shape**.

## 4. Typographies

- **Grands titres :** Pinyon Script, une calligraphie à la plume. Pour revenir au serif : **Theme settings → Typography → Display headings → Serif**.
- **Autres titres :** Cormorant Garamond.
- **Textes :** Manrope.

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
