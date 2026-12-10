# HIDE — thème Shopify (Online Store 2.0)

Le thème officiel de HIDE, marque indépendante d'équipement de Jiu-Jitsu brésilien. Signature : « Beyond performance »

- **Archive à importer :** `hide-theme-film.zip`, remise à part : c'est le thème complet, avec le film du héros. `dist/hide-theme.zip`, dans ce dépôt public, est le même thème sans ce film (voir « Accueil »). Le contenu du dossier `theme/` est à la racine de l'archive.
- **Kit boutique :** `store/` contient le fichier d'import des deux produits, leurs photos et le logo pour la page de paiement.
- **Paiement :** le checkout Shopify natif. Aucun checkout personnalisé.

## 1. Mise en route

À faire dans l'admin Shopify, dans cet ordre. Chaque étape est détaillée plus bas.

1. **Importer le thème** (`hide-theme-film.zip`) et le publier.
2. **Importer les deux produits** (`store/hide-products.csv`).
3. **Créer la collection** « The Signature Collection ».
4. **Créer les trois pages** : La Maison, Le fondateur, Aide.
5. **Créer les menus** (facultatif : la navigation intégrée suffit).
6. **Habiller la page de paiement** (logo et couleurs).
7. **Activer la bannière cookies** de Shopify.
8. **Retirer les données de l'ancienne boutique** (Migmods).

**Ce qui marche dès l'import, sans rien créer :**

- **Les menus.** Tant qu'aucun menu n'est choisi, le thème affiche sa navigation intégrée : Nouveautés, Kimonos, Équipement, La Maison, puis Le fondateur et Aide et contact.
- **Les pages de la marque.** Tant qu'une page n'existe pas, le thème ouvre sa version intégrée (voir « Pages »).
- **Le catalogue.** Les produits et collections de l'ancienne boutique ne sont plus listés (voir « Retirer l'ancienne boutique »).

Les étapes 4, 5 et 8 restent recommandées : elles donnent des adresses propres (`/pages/founder`) et un catalogue réellement vidé.

### À faire après l'import de cette version

1. **Paramètres → Langues :** français comme langue par défaut de la boutique, ajoutez et publiez l'anglais, puis installez Shopify **Translate & Adapt** pour traduire les textes des modèles.
2. **Avis :** ils sont sur le site, sans application (voir « Les avis »). Relisez la note de publication sous les avis (**Éditeur de thème → Avis clients**) : elle vous engage à vérifier la commande, à publier les avis favorables comme défavorables, à écrire à l'auteur d'un avis refusé et à ne garder un avis que trois ans au plus. Modifiez-la si l'un de ces points ne vous convient pas.
3. **Politiques :** rédigez les politiques d'expédition et de retour (**Paramètres → Politiques**), pour que la ligne de retours et les liens du pied de page mènent quelque part.
4. **Textes entre crochets :** remplissez-les ou retirez-les (voir « 7. Le design »).
5. **Photos :** remplacez les photos des produits par les photos du kimono à plat ou sur cintre quand elles existent (**Produits** → médias).
6. **Facultatif :** votre propre film ou votre fichier de logo pour le héros, image de la fenêtre d'avant-première, dans l'éditeur de thème.
7. **Prix :** vérifiez-les (voir « 2. Les deux produits »).
8. **Police des titres :** les titres sont maintenant en « HIDE Display » (Italiana), livrée dans le thème : rien à acheter. Pour revenir à la police large ou au seul caractère droit, voir « 9. Typographies ».

### Importer le thème

1. Ouvrez **Boutique en ligne → Thèmes**.
2. Dans « Bibliothèque de thèmes », cliquez **Ajouter un thème → Importer un fichier ZIP** et choisissez `hide-theme.zip`.
3. Cliquez **Personnaliser** pour vérifier le rendu, puis **Publier**.

Avec Shopify CLI, depuis le dossier `theme/` : `shopify theme push --unpublished`, puis `shopify theme dev` pour un aperçu local.

**Chaque ZIP importé crée un nouveau thème.** Les réglages faits dans l'éditeur sur un import précédent ne sont pas repris : publiez le dernier import, puis supprimez les anciens.

**Si Shopify affiche un message après l'import** (« certains fichiers n'ont pas pu être importés », ou une liste de fichiers), ne publiez pas : notez ou photographiez le message. Un fichier de section refusé entraîne le refus de tous les modèles qui l'utilisent. Le 7 décembre 2026, trois sections refusées (`header`, `hero`, `product-duo`) ont ainsi fait disparaître l'en-tête, l'accueil et les fiches produit, qui répondaient « page introuvable ». Theme Check ne signalait rien : ces trois fichiers ne se distinguaient des cinquante-cinq acceptés que par un libellé de réglage, un libellé d'option ou un texte d'aide plus long. Les textes de l'éditeur sont depuis tenus sous des limites que la boutique a acceptées, et `python3 tools/lint_schema.py` le vérifie.

**Réglages du thème vides.** Du 6 au 8 décembre 2026, Shopify refusait `config/settings_schema.json` à cause d'un réglage dont la valeur par défaut était vide (« Note under the table », guide des tailles) : les thèmes envoyés pendant ces jours sont arrivés sans réglages de thème. La boutique publiée ne gardait que les valeurs enregistrées dans `config/settings_data.json` ; les 15 réglages qui comptaient sur leur valeur par défaut lui manquaient, dont le filtre du catalogue, le tableau du guide des tailles, les pastilles de couleur, l'ajout rapide, les favoris et l'habillage HIDE du bandeau des cookies. Corrigé le 8 décembre ; `python3 tools/lint_schema.py` refuse désormais une valeur par défaut vide. Après un envoi avec Shopify CLI, un résultat « partial » ou une ligne `issues` signale un fichier refusé : ne publiez pas avant de l'avoir corrigé.

Pour savoir quelles sections un thème publié contient vraiment, demandez-les une à une : `https://votre-boutique.myshopify.com/collections/all?section_id=hero` répond par le code de la section si elle existe, et par une erreur 404 sinon.

## 2. Les deux produits

| Produit | Identifiant | Type | Options | Prix |
|---|---|---|---|---|
| Kimono Signature | `kimono-signature` | Kimono | Colour : Noir · Size : A0 à A4 | 350,00 € |
| Le Sac Baril | `sac-baril` | Bag | Colour : Bordeaux | 250,00 € |

**Les prix sont ceux donnés par la marque le 7 décembre 2026** : 350 € pour le kimono, 250 € pour le sac. Les produits sont importés actifs : une commande passée sur la boutique serait une vraie commande. Gardez la boutique protégée par mot de passe (**Boutique en ligne → Préférences**) jusqu'à l'ouverture.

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

- **Accueil :** dans la section `nc-stack`, un mot cherché par carte (« Words to find a product »).
- **Fiche produit :** la section « Product duo » montre l'autre pièce, jamais celle que l'on regarde.

## 3. Ce qu'il faut créer dans l'admin

### Collection

Créez une collection automatisée **The Signature Collection**, identifiant `signature`, avec la condition « Balise du produit est égale à `Signature` ». Les deux produits importés portent cette balise.

### Pages (Boutique en ligne → Pages)

Créez chaque page et choisissez le modèle indiqué dans « Modèle de thème ».

| Page | Identifiant conseillé | Modèle |
|---|---|---|
| La Maison | `philosophy` | `page.philosophy` (philosophie, six points de construction, lookbook) |
| Le fondateur | `founder` | `page.founder` (film, présentation, fiche de combattant) |
| Aide et contact | `contact` | `page.contact` (questions fréquentes, guide des tailles, formulaire) |
| Mentions légales | `legal-notice` | `page` |

**Trois pages au lieu de sept.** Le savoir-faire et le lookbook sont maintenant sur la page La Maison ; les questions fréquentes et le guide des tailles sont sur la page Aide. Les anciens modèles (`page.craft`, `page.lookbook`, `page.faq`, `page.size-guide`) restent dans le thème, sans lien dans les menus : une page déjà créée avec l'un d'eux continue de s'afficher.

**Avant que ces pages existent.** Chaque page de la marque (toutes sauf les mentions légales) a une version intégrée au thème, ouverte à l'adresse `/collections/all?view=` suivie de l'identifiant, par exemple `/collections/all?view=founder`.

- Les menus intégrés et tous les liens du thème y mènent d'eux-mêmes.
- Dès qu'une page est créée avec l'identifiant du tableau, les liens pointent vers elle, sans réglage.
- **Deux modèles distincts.** La page (`page.founder`) et sa version intégrée (`collection.founder`) se modifient séparément dans l'éditeur. Une fois vos pages créées, ne modifiez plus que les modèles `page.…`.
- **À vérifier après l'import :** ouvrez le menu, puis « Le fondateur ». Ce mécanisme (`?view=`) est une fonction standard de Shopify, mais il n'a pas pu être essayé dans votre boutique depuis l'environnement de développement.

### Menus (Boutique en ligne → Navigation)

Le thème fonctionne sans aucun menu : il affiche alors sa navigation intégrée.

- **En-tête :** Nouveautés, Kimonos, Équipement, La Maison.
- **Menu du téléphone :** les mêmes, puis Le fondateur, Aide et contact.
- **Recherche :** les suggestions reprennent Kimonos, Équipement, La Maison et Aide et contact.
- **Pied de page :** des colonnes de liens séparées par un trait. La colonne des mentions légales liste les politiques de la boutique (**Paramètres → Politiques**).

Où mènent les liens intégrés :

| Lien | Destination |
|---|---|
| Nouveautés | La collection d'identifiant `new-arrivals` si elle existe ; sinon tous les produits, les plus récents d'abord. |
| Kimonos | La collection `kimonos` si elle existe ; sinon la fiche du kimono (`kimono-signature`). |
| Équipement | La collection `equipment` si elle existe ; sinon la fiche du sac (`sac-baril`). |
| La Maison | La page « philosophy ». |
| Shipping and returns | La politique d'expédition de la boutique ; à défaut celle de retour ; à défaut la page Aide. |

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

- **sur la fiche produit**, dans la fenêtre « Trouver ma taille », ouverte par le lien du même nom sous les tailles : le visiteur saisit sa taille et son poids, et la fenêtre répond par une taille du tableau (voir « 7. Le design ») ;
- **sur la page Aide** (modèle `page.contact`), entre les questions fréquentes et le formulaire, suivi de trois conseils. Adresse directe : `/pages/contact#tailles`.

Le tableau a été confirmé correct par la marque le 7 décembre 2026.

| Taille | Hauteur | Poids |
|---|---|---|
| A0 | 155 – 163 cm | 50 – 60 kg |
| A1 | 163 – 173 cm | 60 – 75 kg |
| A2 | 173 – 182 cm | 75 – 88 kg |
| A3 | 182 – 190 cm | 88 – 102 kg |
| A4 | 190 – 198 cm | 102 – 115 kg |

**Pour le modifier :** **Theme settings → Size guide → Size table**. Une ligne par taille, les colonnes séparées par une barre verticale `|`. La première ligne donne les en-têtes ; vous pouvez ajouter des colonnes. La note sous le tableau se règle juste en dessous ; elle est vide par défaut.

Le lien « Trouver ma taille » n'apparaît que sur les produits qui ont une option de taille.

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

4. **Polices :** si l'éditeur en propose, choisissez pour les titres une police fine et sans empattement, au plus près d'Italiana, et une police sans empattement neutre pour le texte. Les polices du thème ne sont pas proposées sur la page de paiement.
5. Enregistrez. Le même éditeur habille la page de remerciement et les pages du compte client.

Le panier du site (tiroir et page « Votre panier ») mène à cette page par le bouton « Paiement ».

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

Direction : la structure suit le brief du 7 décembre 2026, c'est-à-dire les principes de mise en page de la boutique NOClout (boutique dense, cartes arrondies, caractère sans empattement droit et neutre, sans capitales, produits achetables dès le premier écran), reconstruits pour HIDE. Rien de NOClout n'est repris : ni photo, ni texte, ni logo, ni fichier de code, ni police.

### Le système

| Élément | Règle |
|---|---|
| **Couleurs** | Ivoire `#F8F5EF` pour le fond, noir carbone `#171514` pour le texte, bordeaux profond `#451522` pour les boutons et un grand bloc par page, prune `#681F35` au survol, beige `#E9DFD0`. Réglables dans **Theme settings → Colours**. |
| **Styles** | Le second style « Navy and sage » reste disponible en bas de **Theme settings** (« Theme style »). Il ne change que les couleurs. |
| **Police** | « HIDE Display » (Italiana), fine et d'inspiration calligraphique, pour les titres et les liens du menu du téléphone (`assets/hide-display-400.woff2`) ; « HIDE Grotesk » pour l'interface et les textes à lire : menus, boutons, prix, noms de produit, champs (`assets/hide-grotesk-400.woff2` et `hide-grotesk-700.woff2`) ; et une calligraphie, « Pinyon Script », pour les phrases de signature seulement (`assets/pinyon-script-400.woff2`), voir « 9. Typographies ». |
| **Logo** | L'emblème seul : ivoire sur fond sombre, bordeaux sur fond clair, jamais noir. Le nom « HIDE » n'est plus dessiné, ni sous l'emblème, ni au pied de page, ni dans le film. |
| **Titres** | Graisse 400, une seule. Tailles : 88, 48, 40, 22, 16, 15 et 13 px ; HIDE Display jamais sous 20 px, rien sous 12 px en caractère droit. Une majuscule en début de phrase seulement : aucun mot en capitales, aucun espacement des lettres. |
| **Coins** | En pilule pour tout ce qui se presse : boutons, champs, onglets, tailles, puces, sélecteur de quantité (les boutons d'icône sont ronds). 14 px pour les photos, 20 px pour les cartes. Réglage : **Theme settings → Layout → Corners** : « Pill » (« Rounded » revient à 12 px pour les boutons, « Soft » donne 2 px, « Square » aucun arrondi). |
| **Boutons** | 50 px de haut, 56 px pour l'achat, pleins bordeaux, en pilule. Ils s'enfoncent légèrement sous le doigt et reviennent sur un ressort. |
| **Grille** | Marges de page de 16 px. Grilles de produits : 16 px entre deux produits sur téléphone, 32 à 48 px sur ordinateur, 44 à 80 px entre deux rangées ; photos aux coins de 14 px ; 2 colonnes sur téléphone dès qu'il y a deux produits, 2 à 4 sur ordinateur. Deux produits seuls ne s'étirent pas : la boutique de l'accueil se resserre à 960 px. |
| **Espacements** | Trois rythmes de section, S / M / L : 32-48, 48-80 et 64-120 px. |
| **Seuils** | Inchangés : 750, 990 et 1200 px. |

### Les skills de design

Cinq outils sont rangés dans `.claude/` à la racine du dépôt et ont servi à relire le site : `hallmark` (relecture de chaque écran contre ses règles), `huashu-design` (sa méthode : regarder ses propres captures, nommer les défauts, corriger, recommencer), `ui-ux-pro-max` (ergonomie et accessibilité), `security-review` (tiré d'ECC, pour la sécurité) et deux fiches d'Awesome Design MD comme modèles de forme pour `DESIGN.md`. Aucun de leurs scripts n'a été lancé : ils ont été lus. Leurs conseils de style ne passent pas avant `DESIGN.md` ; ceux qui proposaient du doré ou du verre dépoli ont été écartés.

Ce que cette relecture a changé :

- **Titres :** plus de petite ligne au-dessus des titres, plus de numéros « 01, 02 », plus de flèches ni de points médians, une seule graisse par titre.
- **Accueil :** les produits n'y paraissent plus trois fois ; les cartes mènent à la fabrication et au fondateur.
- **Grand écran :** la page ne s'étire plus au-delà de 1520 px.
- **Accessibilité :** contour visible au clavier, zones tactiles de 44 px, textes de 12 px au moins, boutons pause, annonce des erreurs de formulaire, retour du focus après une fenêtre.
- **Sécurité :** les valeurs saisies par le visiteur (tri, note du panier, formulaires, adresses) sont échappées avant d'être réaffichées.

### Accueil

**Depuis le 10 décembre 2026, l'accueil suit la structure de finessementality.com** (le site envoyé comme modèle) : intro noire où l'emblème ivoire tourne sur lui-même, film plein écran avec l'emblème et une colonne de liens dessous (le menu principal de la boutique, ou celui choisi dans « Logo hero » → « Menu »), puis le mur de produits (section « Product wall » : quatre colonnes sur ordinateur, deux sur téléphone, nom et prix sous chaque photo, bouton « Voir toutes les pièces »), les avis et le pied de page noir. Le bandeau d'annonce défile en une ligne. Sur ordinateur, la fiche produit montre les photos l'une sous l'autre sur la moitié gauche, la colonne d'achat à droite. Rien n'a été supprimé : l'ancienne boutique à onglets, la campagne, les cartes et les principes sont seulement éteints dans l'éditeur (cliquez sur l'œil barré pour les rallumer), l'intro beige se remet dans **Paramètres du thème → Intro style**, et « Height » → « Medium » dans « Logo hero » rend le film en 16:9.

Le modèle `templates/index.json` contient, dans l'ordre :

1. **Héros** (section `logo-hero`, « Logo hero » dans l'éditeur) : un film en 16:9, d'un bord à l'autre de l'écran, sans le son, sous un voile sombre. Devant lui, l'emblème HIDE seul, en ivoire, fixe, et la phrase « Conçu pour ceux qui vont plus loin. » en calligraphie. Le nom « HIDE » n'est plus écrit : ni sous l'emblème, ni dans le film, dont le carton de titre « HIDE HIDE » (0,7 seconde) a été coupé ; votre fichier d'origine n'est pas modifié. **Le film démarre seul chez tous les visiteurs**, dès que son image fixe est arrivée, s'arrête quand il sort de l'écran, et un bouton rond en bas à droite le met en pause. Si un téléphone refuse de lancer un film sans geste (un iPhone en mode économie d'énergie, par exemple), le premier toucher sur la page le lance. Un téléphone reçoit un fichier plus léger (612 Kio, contre 1,2 Mo sur ordinateur). Réglages : votre propre film (« Your own film », envoyé dans Shopify), le film livré avec le thème, la force du voile (55 % par défaut), le démarrage (« Film start » : pour tous les visiteurs, ou pas pour les appareils qui demandent moins d'animations ou moins de données), le cadre sur téléphone (16:9 ou 4:5), le logo (l'emblème seul par défaut), la phrase, un bouton facultatif. Sans film, la section redevient un aplat de couleur avec l'emblème. L'ancien héros (`nc-hero`, « Hero card ») reste disponible dans l'éditeur.
2. **La boutique** (`home-shop`) : les deux produits côte à côte, sur ordinateur comme sur téléphone, sous les onglets « Tout », « Kimonos » et « Équipement ». Chaque produit montre ses tailles et son bouton d'ajout : on achète depuis l'accueil, sans ouvrir de fiche. Les deux produits sont séparés par un vrai intervalle et leurs photos ont les coins arrondis.
3. **Une phrase sur deux photographies** (`campaign`) : « Rien à prouver. Tout à maîtriser. » La seconde ligne est calligraphiée (réglage « Last line in calligraphy » de la section).
4. **« La maison »** (`nc-stack`) : deux grandes cartes qui glissent l'une sur l'autre au défilement et mènent à la fabrication (beige ; la page La Maison, à la hauteur des six points de construction) et au fondateur (carbone). Les deux produits ne paraissent donc qu'une fois sur l'accueil, dans la boutique. Chaque carte montre, par ordre de priorité, l'image choisie dans le bloc, sa photo de départ (réglage « Starter photograph », réglée par défaut), puis la photo du produit choisi dans le bloc si la photo de départ est sur « None ». Le réglage « Number the cards » ajoute un numéro aux cartes ; il est décoché. Le dernier mot de chaque titre (« maison », « fabrication », « fondateur ») est calligraphié.
5. **Les cinq principes**, avec le lien « Notre philosophie ».

**Droits sur le film du héros.** Le montage fourni reprend des images de combat (un logo UFC y est visible) et, d'après les notes du projet, des photographies de panthère sous licence CC BY-SA, qui demandent de citer leur auteur. Pour des images UFC, un crédit ne suffit pas : il faut l'autorisation de leurs ayants droit. Vérifiez que vous avez les droits pour un site marchand. Pour cette raison le film n'est pas dans ce dépôt public : il est dans l'archive `hide-theme-film.zip`. Sans lui, le héros montre l'emblème sur un fond carbone. Le 9 décembre 2026, la marque a choisi de garder ce montage en tête de l'accueil. Le film du sac sur le tapis, à HIDE, reste au choix : section « Logo hero » → « Film that ships with the theme » → « The barrel bag on the mat ».

La section de la lettre d'information reste dans le modèle, désactivée : l'inscription est déjà dans le pied de page, juste en dessous. Pour la remettre : éditeur de thème, section « Newsletter », icône de l'œil.

Les sections `equipment` et `statement` ont quitté le modèle de l'accueil mais restent disponibles dans l'éditeur, comme toutes les anciennes sections.

**Bandeau d'annonce.** Jusqu'à quatre messages, un seul à la fois, qui change toutes les 4 secondes (réglable de 3 à 8 s) ; il s'arrête sous le pointeur ou au focus, et un bouton pause à droite l'arrête pour de bon. Par défaut : « Retours sous 14 jours », « Kimono du A0 au A4 », « Paiement sécurisé ».

**Intro.** Sur l'accueil, une fois par visite : l'emblème bordeaux apparaît au centre d'un fond beige, puis grandit et s'ouvre sur le site (1,8 seconde en tout). Le film de tête démarre dessous pendant que l'emblème grandit. Un toucher, une touche ou la molette la passe. Elle ne s'affiche jamais aux visiteurs qui demandent moins d'animations, ni dans l'éditeur de thème, et rien n'est téléchargé pour elle. Réglages : **Theme settings → Motion** : « Opening animation with the emblem » (la retirer), « Show the opening animation » (une fois par visite, ou à chaque ouverture de l'accueil), « Intro style » (« The emblem grows » ; le film de l'emblème qui tourne et l'emblème tracé restent au choix).

### Fenêtre d'accès en avant-première

La section `sections/newsletter-popup.liquid` invite à s'inscrire pour l'accès en avant-première aux sorties. Elle n'offre aucune réduction.

- Elle s'ouvre après 10 secondes, jamais sur le panier, le compte ou la page de mot de passe.
- Une fois fermée, elle reste cachée 30 jours ; après une inscription, elle ne revient plus.
- Elle utilise le formulaire client de Shopify : les inscriptions arrivent dans **Clients**, avec le consentement marketing.
- Une image facultative se choisit dans les réglages de la section.
- **Pour la tester :** ajoutez `?ncp=now` à n'importe quelle adresse ; `?ncp=reset` fait oublier une fermeture.

### Page collection

- **Grille :** 2 à 4 colonnes sur ordinateur (réglage « Columns on desktop »), 1 ou 2 sur téléphone, 16 px entre deux produits sur téléphone et 32 à 48 px sur ordinateur.
- **Filtres et tri :** ceux de Shopify (voir « Filtres »).

### Fiche produit

- **Sur ordinateur :** une colonne de vignettes et les grandes photos empilées ; la colonne d'achat reste fixe à droite pendant le défilement.
- **Sur téléphone :** une galerie à faire glisser, avec des tirets. Une barre d'achat fixe remplace la barre du bas, sur les fiches produit seulement.
- **Colonne d'achat :** nom, prix, mention des taxes, description, couleur, tailles sur une ligne avec un repère qui glisse, lien « Trouver ma taille », ligne de stock, bouton d'achat avec le bouton favori à côté, trois lignes de réassurance (frais de livraison calculés au paiement, paiement sécurisé, retours sous 14 jours), puis les volets « Détails et caractéristiques », « Entretien » et « Livraison et retours ».
- **Retours :** la ligne est un lien vers la politique de retour ; aucun délai n'est affiché, car aucun n'est décidé.
- **Plus bas :** l'autre produit, la section « Apps » (vide, pour une application si un jour il en faut une), les produits vus récemment, puis les avis clients (voir « Les avis »).
- **Quantité :** le sélecteur est masqué par défaut (réglage dans la section produit).

**La fenêtre « Trouver ma taille ».** Le visiteur saisit sa taille et son poids. La fenêtre répond par une taille du tableau et un bouton « Choisir A2 » (par exemple). Entre deux tailles, elle propose les deux et un lien vers le contact ; hors du tableau, elle renvoie au contact. Elle lit le même tableau que le guide des tailles (**Theme settings → Size guide**).

### Les avis

Les avis sont sur le site lui-même, sans application, à la fin de l'accueil et de chaque fiche produit. C'est une seule liste, réglée à un seul endroit : **Éditeur de thème → groupe « Avis clients » → section « Avis »**.

- **Côté client :** le bouton « Donner mon avis » ouvre un formulaire : note en étoiles, prénom affiché, e-mail, numéro de commande, taille portée (facultatif), avis, accord pour la publication. L'envoi passe par le formulaire de contact de Shopify : l'avis arrive par e-mail à l'adresse de contact de la boutique, avec la ligne « Objet : Avis client » et, depuis une fiche, le nom du produit. Rien n'est publié tout seul.
- **Pour publier un avis :** vérifiez la commande dans **Commandes**, puis, dans le groupe « Avis clients », **Ajouter un bloc → Review** à la fin de la liste : étoiles, texte du client tel quel, prénom, taille, produit, date de l'avis, date de la commande, et votre réponse si vous en faites une. Le site montre le dernier ajouté en premier. Sur une fiche, seuls les avis de ce produit s'affichent dès qu'il en a un ; sinon tous, avec le nom de la pièce.
- **Si vous ne publiez pas un avis**, écrivez à son auteur pour lui en donner la raison : la loi le demande et la note sous les avis le promet.
- **Les étoiles du haut** sont la moyenne des avis publiés, tracée à la demi-étoile inférieure ; le chiffre exact est écrit à côté.
- **En changeant de thème :** les avis publiés sont rangés dans le thème (`sections/reviews-group.json`). Avant de publier une nouvelle version importée, recopiez ce fichier : **Boutique en ligne → Thèmes → ancien thème → ⋯ → Modifier le code → sections/reviews-group.json**, copiez tout, puis collez-le au même endroit dans le nouveau thème.

### Panier

- **Tiroir :** 450 px de large (pleine largeur sur téléphone) : ligne sur les frais de livraison, lignes de produit avec boutons de quantité de 44 px, suggestion de l'autre produit en un geste (avec les tailles pour le kimono), sous-total, bouton de paiement de 56 px vers le paiement de Shopify.
- **Page `/cart` :** elle montre la même chose.
- Pas de compte à rebours, pas de pression sur le stock.

### Pages éditoriales

Trois pages : **La Maison** (philosophie, six points de construction, lookbook), **Le fondateur** et **Aide** (questions fréquentes, guide des tailles, formulaire). Les anciens modèles séparés (savoir-faire, lookbook, questions, guide des tailles) restent dans le thème, sans lien dans les menus. Les textes sont écrits en français dans les modèles.

### Page « Le fondateur »

Le modèle `page.founder` présente Lorenzo Nyambit, dit Panthère, en quatre sections.

1. **Titre** (fond carbone) : son nom et une phrase.
2. **Film** (section « Film ») : le montage de soirée de combat fourni, 17 secondes, en boucle.
   - Il est livré **sans le son** et affiché **en noir et blanc** ; décochez « Show the film in black and white » pour la couleur.
   - Il ne démarre que lorsqu'il est à l'écran. Un bouton permet de le mettre en pause.
   - Sur mobile il occupe toute la largeur. Pour le remplacer, choisissez une vidéo dans le champ « Film ».
3. **Présentation et fiche** (section « Profile ») : le texte, le bilan en trois chiffres et une liste de faits. Chaque fait est un bloc « Fact » : vous pouvez en ajouter, en retirer ou les corriger dans l'éditeur.
4. **Signature** (fond bordeaux) : « Conçu pour ceux qui vont plus loin » et le lien vers la collection.

Ce que la fiche affiche, d'après vos informations : nom, surnom, disciplines, club (Team Silva), vice-champion de France de grappling, bilan MMA amateur 1-1-0, classement Europe n° 12 401 (aussi classé en Europe de l'Ouest et en France), et le lien Instagram `@pantherebjj`. Une note précise « Palmarès et classement tels qu'affichés en décembre 2026 » : mettez la date à jour quand le bilan change.

Ce qui n'a **pas** été repris de l'affiche du partenaire :

- **« Champion du monde UFC »** et le palmarès **« 10-3-0 »**. Ils contredisent la fiche de combattant que vous avez fournie (bilan amateur 1-1-0). Un titre inexact sur une boutique est une publicité trompeuse ; ajoutez un bloc « Fact » si vous pouvez le justifier.
- La série en cours et les champs « N/A » (naissance, ville) de la fiche.

**Droits sur le film.** Il provient d'une publication TikTok. La musique a été retirée, car sa licence ne couvre pas un site marchand. Vérifiez que vous avez l'accord de la personne ou de l'organisation qui a filmé, ainsi que celui de l'organisateur : on y voit d'autres personnes et des logos de sponsors.

### Lookbook

Un mur de dix photographies, sur fond carbone, que l'on parcourt de côté. Il se trouve maintenant sur la page La Maison.

- **Sur ordinateur :** la page s'arrête et le mur défile latéralement avec la molette, jusqu'à la carte finale qui mène à la collection.
- **Sur téléphone :** une bande à faire glisser du doigt.
- **Repères :** un compteur (« 3 / 10 ») et une ligne de progression. Chaque photo porte un numéro et une légende.
- **Légendes :** elles disent ce que montre la photo, sans rien affirmer sur les matières ou la fabrication.
- **Réglages :** section « Lookbook ». Chaque photo est un bloc : image, forme (haute, carrée, large) et légende.

### Monogramme (proposition)

Le dossier `brand/` contient une proposition de monogramme, « le H croisé » : les deux fûts du H, et une ligne qui les traverse en biais comme le revers d'un kimono.

- **Fichiers :** `hide-monogram.svg` (le signe), `hide-monogram-seal.svg` (le sceau), `hide-monogram-pattern.svg` (le semis) et `identity-sheet.png` (la planche).
- **Il n'est pas utilisé dans le thème.** L'emblème déjà brodé sur le kimono reste le logo du site.
- **Avant tout usage :** faites vérifier sa disponibilité comme marque. Cette recherche n'a pas été faite.

### Partout

- **En-tête :** une barre ivoire simple, avec un filet. Sur ordinateur : les liens à gauche (Nouveautés, Kimonos, Équipement, La Maison), l'emblème tournant au centre, en bordeaux, sans le nom HIDE, puis le sélecteur FR / EN (visible quand la boutique a deux langues publiées), la recherche, le compte et le sac. Sur téléphone : menu, langue, emblème, recherche, sac, plus la barre du bas. Sur les pages sombres (fondateur, lookbook), l'en-tête passe en carbone, son texte et son emblème en ivoire.
- **Pied de page :** un bloc bordeaux aux coins arrondis, des colonnes de liens séparées par un trait, l'inscription à la lettre d'information, le pays, la langue et, tout en bas, la devise « Au-delà de la performance » calligraphiée en grand. Elle n'est écrite qu'une fois : elle a quitté le coin du haut, à côté de l'emblème. Le réglage « Signature » de la section la remplace par l'emblème, ou par le nom HIDE comme avant.
- **Favoris :** gardés dans le navigateur du visiteur, sans compte (**Theme settings → Favorites**).

### Animations

- Seuls la position, l'échelle, l'opacité et la découpe bougent, plus la hauteur des volets, que le navigateur calcule lui-même. Deux ressorts donnent le rythme : un vif pour ce qui répond au doigt, un doux pour ce qui se déplace. Durées : 160, 300 et 500 ms ; les tiroirs s'ouvrent en 380 ms et se ferment en 220 ms.
- **Onglets de la boutique** : une pilule sombre glisse d'un onglet à l'autre, et les cartes se replacent au lieu de sauter (celles qui partent s'effacent, celles qui arrivent montent).
- **Volets** (questions, livraison, filtres, sous-menus) : ils s'ouvrent et se ferment en suivant leur hauteur, dans les navigateurs qui savent le faire ; ailleurs, d'un coup, comme avant.
- **Changement de page** : l'en-tête reste en place, le contenu monte de 12 px, et la photo d'un produit passe de sa carte à sa fiche, puis revient à sa carte au retour ; si la nouvelle photo n'est pas encore prête, l'ancienne reste nette jusqu'à ce qu'elle le soit, pour ne jamais montrer de cadre vide. Réglage : **Theme settings → Motion → Page transitions**. Navigateurs récents seulement ; les autres font un fondu.
- Rien ne tourne en boucle sans bouton pause : les messages du bandeau et le film du héros ont chacun le leur. L'emblème, devant le film, ne bouge pas. L'emblème de l'en-tête s'arrête quand l'appareil demande moins d'animations ; le film du héros, lui, tourne chez tous les visiteurs, à votre demande, avec son bouton pause toujours visible (réglage « Film start » de la section pour revenir en arrière).
- Les sections, les produits et les cartes apparaissent une fois au défilement, en montant de 14 px (**Theme settings → Motion**, « Reveal content on scroll », coché).
- Au survol, la photo d'un produit grossit de 3,5 % en une seconde. Quand le héros quitte l'écran, le logo s'efface et le film glisse plus lentement que la page ; les photos des cartes « La maison » se posent pendant le défilement. Ces deux derniers effets n'existent que dans les navigateurs qui lient eux-mêmes une animation au défilement : aucun script ne tourne pour eux.
- Tout s'arrête quand l'appareil demande moins d'animations.

**Textes encore à remplir par la marque.** Chaque texte entre crochets (« [… à confirmer] ») dans la page du savoir-faire, la FAQ, la page de contact et les blocs « Détails et caractéristiques » et « Entretien » des fiches produit. Ils se modifient dans l'éditeur de thème ; remplissez-les ou retirez-les avant l'ouverture de la boutique.

## 8. Caractéristiques techniques : à compléter, jamais à inventer

Le thème n'affiche **aucun faux avis, aucun faux compteur, aucune fausse rupture de stock**. Le stock bas n'apparaît que si l'inventaire Shopify est suivi.

Certains blocs contiennent des **emplacements marqués entre crochets**, par exemple `[Composition à confirmer]`.

- **Vos visiteurs ne les voient pas.** Une ligne ou un paragraphe encore entre crochets n'est affiché que dans l'éditeur de thème, pour vous rappeler qu'il reste à remplir.
- L'étiquette **« Provisional text »** des pages Philosophie et Savoir-faire fonctionne de la même façon : visible dans l'éditeur, jamais par vos visiteurs. Relisez ces textes avant d'ouvrir la boutique.
- Remplacez-les seulement par des informations confirmées.
- Pour des valeurs propres à chaque produit, créez des champs méta (**Paramètres → Données personnalisées → Produits**), par exemple `custom.composition`, puis reliez-les dans l'éditeur avec l'icône **« Connecter une source dynamique »**.

Les descriptions livrées ne décrivent que ce que montrent les photos : la couleur, l'emblème, le motif, les anses, la fermeture.

## 9. Typographies

- **Police des titres :** « HIDE Display », livrée dans le thème (`assets/hide-display-400.woff2`, 10 Kio). C'est Italiana, Copyright (c) 2011 Santiago Orozco, sous licence SIL Open Font License 1.1, libre pour un usage commercial : une linéale fine dessinée d'après la calligraphie italienne, lisible et sobre. Elle est réduite au latin et renommée, comme la licence le demande pour une version modifiée ; le texte de la licence est dans `brand/fonts/Italiana-OFL.txt`. Elle écrit les titres des pages et des sections, le nom du produit sur sa fiche, les liens du menu du téléphone et les grands chiffres, jamais sous 20 px. Les menus de l'ordinateur, les boutons, les prix, les noms de produit sur les cartes, les champs et les textes restent en HIDE Grotesk. Elle n'a pas les caractères « œ », « Ÿ » et « € » : s'ils apparaissent dans un titre, ils s'affichent dans HIDE Grotesk. Pour la retirer partout : **Theme settings → Typography**, décochez « Calligraphic face for titles » ; les titres reviennent à HIDE Grotesk.
- **Police large (retirée) :** « HIDE Wide » (Archivo, Copyright 2020 The Archivo Project Authors, licence SIL Open Font License 1.1, `assets/hide-wide-900.woff2`, texte de la licence dans `brand/fonts/Archivo-OFL.txt`), qui tenait la place d'Akira Expanded, n'est plus chargée depuis le 8 décembre 2026, à votre demande. Elle reste dans le thème : cocher « Wide bold face for titles, menus and buttons » la remet partout (titres, menus, boutons, noms, prix) à la place de HIDE Display. Akira Expanded n'est plus à acheter.
- **Police du texte :** « HIDE Grotesk », livrée dans le thème (`assets/hide-grotesk-400.woff2` et `assets/hide-grotesk-700.woff2`). C'est un sous-ensemble de TeX Gyre Heros, sous licence GUST Font License, libre pour un usage commercial.
- **Calligraphie :** « Pinyon Script » (`assets/pinyon-script-400.woff2`, 39 Kio, fichier non modifié), une ronde anglaise, Copyright 2022 The PinyonScript Project Authors, sous licence SIL Open Font License 1.1, libre pour un usage commercial ; le texte de la licence est dans `brand/fonts/PinyonScript-OFL.txt`. Elle n'écrit que les phrases de signature : la phrase du héros, un mot dans les titres « La maison », la dernière ligne de l'affiche, la devise du pied de page, le nom de combat sur la fiche du fondateur. Elle ne sert jamais pour un menu, un prix, un bouton ou un paragraphe. Pour la retirer partout : **Theme settings → Typography**, décochez « Calligraphy on signature phrases » ; chaque phrase revient alors à HIDE Grotesk.
- **Usage :** une majuscule en début de phrase seulement, aucun mot en capitales, aucun espacement des lettres.
- **Réglages :** **Theme settings → Typography**. « Typeface » permet de choisir « From the Shopify library, chosen below » : les champs « Headings (library) » et « Text (library) » prennent alors la place de HIDE Grotesk. « Heading weight » ne sert qu'avec une police de la bibliothèque. « Calligraphic face for titles » (coché) met les titres en HIDE Display ; « Wide bold face for titles, menus and buttons » (décoché) passe avant lui s'il est coché.
- **Taille du logo :** **Theme settings → Logo**.

## 10. Langues

Le français est la langue par défaut. Les textes de l'interface existent dans `locales/fr.json` et `locales/en.default.json`. Les textes des modèles sont écrits en français ; ils se traduisent en anglais avec l'application gratuite **Translate & Adapt**.

- Dans **Paramètres → Langues**, la langue par défaut de la boutique doit être le français. Avec l'anglais par défaut, les boutons et les libellés passeraient en anglais alors que les textes des modèles resteraient en français.
- Au même endroit, ajoutez l'anglais et publiez-le.
- Le sélecteur FR / EN apparaît dans l'en-tête dès que deux langues sont publiées.

## 11. Photos

Les vraies photos de HIDE ont la priorité sur celles de départ. Emplacements :

- **Produits :** les médias de chaque produit dans Shopify.
- **Fond des photos produit :** les deux photos fournies le 8 décembre 2026 (le kimono à plat, le sac de face) sont sur la couleur exacte de la page, ivoire `#F8F5EF`. Seul le fond de studio a été changé : le produit, ses broderies et son ombre sont ceux de vos photos. Elles sont dans `store/photos/` (`kimono-signature-noir.jpg`, 1540 × 1540 px ; `sac-baril-bordeaux.jpg`, 1864 × 1864 px) et, en 1254 × 1254 px, dans `theme/assets/` (`hide-kimono-flat.jpg`, `hide-sac-flat.jpg`). **Sur la boutique en ligne, ce sont les médias des fiches produit qui s'affichent** : ouvrez **Produits → le produit → Médias**, ajoutez la nouvelle photo, glissez-la en première position, puis supprimez l'ancienne. Les vignettes (cartes, galerie de la fiche, panier) ont la couleur de la page : la photo n'a plus de cadre. Pour des photos prises sur un autre fond, **Theme settings → Product cards → Colour behind product photographs → Natural beige** remet une vignette beige.
- **Une nouvelle photo produit :** `python3 tools/photo_ground.py votre-photo.png store/photos/nom.jpg` ramène son fond de studio à la couleur de la page et la cadre en carré (il faut Pillow, NumPy et OpenCV). Regardez le résultat avant de le publier : l'outil convient à un fond uni et clair.
- **Héros :** le film livré (`hide-hero-fight.mp4`, sa version pour téléphone et ses deux images fixes). L'autre film du réglage « Film that ships with the theme » est celui du sac (`hide-hero-bag.mp4`, 854 × 480 px, 10 s). Pour le remplacer : réglage « Your own film » de la section « Logo hero ». Pour y mettre votre fichier de logo : « Your own logo file ».
- **Fenêtre d'avant-première :** l'image facultative, dans les réglages de sa section.
- **Cartes « La maison » :** `nc-stack` montre l'image choisie dans le bloc ; sinon sa photo de départ (réglée par défaut) ; si celle-ci est sur « None », la photo du produit choisi dans le bloc.
- **Emplacements vides :** une zone sans photo affiche un emplacement marqué « Photograph to come ».

## 12. Contenu de ce dossier

- **`DESIGN.md`** : la fiche de design de HIDE (couleurs, caractère, tailles, rayons, composants, ce qu'on fait et ce qu'on ne fait pas). Toute modification du thème la suit.
- **`CLAUDE.md`** : les consignes pour travailler sur ce dossier avec Claude, dont l'emploi des skills.
- **`theme/`** : le thème Shopify, c'est-à-dire le contenu du ZIP.
- **`dist/hide-theme.zip`** : le thème sans le film du héros. `python3 tools/build_zip.py` écrit aussi `dist/hide-theme-film.zip`, l'archive complète à importer, quand le film est présent dans `theme/assets/` ; ce second fichier et le film restent hors du dépôt (`.gitignore`).
- **`store/`** : `hide-products.csv` (import des deux produits), `photos/` (les deux photos à plat) et les logos de la page de paiement.
- **`brand/`** : l'emblème et le logo en SVG, les licences des polices, la **proposition de monogramme** (`hide-monogram.svg`, `hide-monogram-seal.svg`, `hide-monogram-pattern.svg`) et sa planche (`identity-sheet.png`, source `identity-sheet.html`), les fichiers de Cormorant Garamond et Manrope dont cette planche a besoin (`fonts/`), et `hide-teaser-9x16.mp4`, le teaser vertical de 14 secondes pour Instagram (sans son, sans prix ni date). **Le teaser date d'une ancienne direction artistique** : il n'a pas été refait.
- **`film/`** : le projet Remotion du teaser, pour changer ses textes ou ses photos et le rendre à nouveau (voir `film/README.md`). Il ne fait pas partie du thème.
- **`audit/`** : les mesures de performance. `before/` contient les mesures d'avant cette version, `data/` celles d'après, `tools/` les scripts de mesure et `compare.py`.
- **`tools/`** : les scripts Python qui génèrent certaines sections (`gen_home.py` pour le héros et la lettre d'information, `gen_duo.py` pour « Product duo », `gen_system.py` pour « Feature, offset photo », « Principles », « Manifesto » et « Editorial wall », `gen_shop.py` pour celles de la version « boutique »). Ils ne servent qu'au développement. `build_zip.py` refait l'archive `dist/hide-theme.zip` à partir de `theme/` (`python3 tools/build_zip.py`, depuis ce dossier). `lint_schema.py` contrôle la longueur des textes de l'éditeur (voir « Importer le thème »). `gen_views.py` recopie les modèles `page.…` vers leurs versions intégrées `collection.…`.
- **`preview/`** : un serveur d'aperçu local (`cd preview && npm install && npm start`, puis http://localhost:4300) avec des données de démonstration. Il ne sert qu'au développement et ne fait pas partie du thème. `HIDE_STORE=legacy PORT=4301 npm start` imite une boutique le jour de l'import : anciens produits, aucun menu, aucune page. `HIDE_STORE=real PORT=4302 npm start` imite la boutique telle qu'elle était le 7 décembre 2026 : deux produits `kimono` et `sac` sans prix ni stock, seules les pages FAQ et contact, seule la politique de confidentialité.
