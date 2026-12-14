---
version: 1
name: HIDE
description: >
  Boutique Shopify d'une marque indépendante de jiu-jitsu brésilien. Deux produits :
  le kimono Signature et le sac baril. La structure des pages reprend celle de NOClout
  (boutique sur l'accueil, cartes empilées, fenêtre d'accès en avant-première). L'accueil
  s'ouvre sur un film, l'emblème HIDE devant lui et une phrase écrite à la main. L'identité est celle de HIDE :
  cinq couleurs, une linéale fine d'inspiration calligraphique pour les titres, un caractère droit pour
  l'interface et la lecture, une calligraphie pour signer, l'emblème seul, jamais le nom dessiné.
colors:
  ivoire: "#F8F5EF"     # fond de page, fond des photos produit
  pierre: "#E9DFD0"     # surfaces : cartes, champs au repos
  bordeaux: "#451522"   # couleur de marque, bouton principal
  prune: "#681F35"      # survol et appui du bordeaux
  carbone: "#171514"    # texte, fond des pages sombres (fondateur, lookbook)
typography:
  family: "HIDE Grotesk, Helvetica Neue, Helvetica, Arial, sans-serif"   # textes à lire
  titles: "HIDE Display (Italiana), Helvetica Neue, Helvetica, Arial, sans-serif"   # titres seulement, 20 px au moins, approche 0
  script: "Pinyon Script, Snell Roundhand"   # phrases de signature seulement, 26 px au moins
  weights: [400, 700]
  # approches ci-dessous : celles du caractère droit ; en HIDE Display (par défaut), les titres sont à 0
  display: { size: "44–88px", line: 1.0, tracking: "-0.035em", weight: 400 }
  h1: { size: "34–48px", line: 1.04, tracking: "-0.03em", weight: 400 }
  h2: { size: "28–40px", line: 1.08, tracking: "-0.025em", weight: 400 }
  h3: { size: "22px", line: 1.2, tracking: "-0.01em", weight: 400 }
  h4: { size: "16px", line: 1.3, tracking: "0", weight: 700 }
  body: { size: "16px", line: 1.5, tracking: "0", weight: 400 }
  lead: { size: "16–18px", line: 1.45 }
  small: { size: "12–13px", line: 1.45 }
rounded: { s: 8px, media: 10px, button: 12px, field: 12px, card: 18px, round: 50% }
spacing:
  gutter: 16px
  scale: [8px, 16px, 24px, 40px, 64px, 96px]
  section: { s: "32–48px", m: "48–80px", l: "64–120px" }
  page_width: 1520px
motion:
  fast: 160ms
  medium: 300ms
  slow: 500ms
  ease: "cubic-bezier(.23, 1, .32, 1)"
  ease_in: "cubic-bezier(.4, 0, 1, 1)"
  ease_sheet: "cubic-bezier(.32, .72, 0, 1)"
  spring: "ressort amorti à 0,78 (environ 2 % de dépassement), 520 ms, écrit en linear()"
  spring_soft: "ressort à amortissement critique (aucun dépassement), 640 ms, écrit en linear()"
components:
  button: { height: 50px, tall: 56px, padding: "0 22px", radius: "pilule", text: "15px" }
  field: { height: 50px, padding: "12px 20px", radius: "pilule (zone de texte : 20px)", text: "16px" }
  size_pill: { min: "48 × 48px", radius: "pilule" }
  header: { height: "60px, 68px à partir de 990px" }
  bottom_bar: { width: "440px au plus", radius: "pilule", icon: 20px }
---

> **Couche de mouvement du 14 décembre 2026.** « Refonte globale, on rajoute des animations UI » : aucune mise
> en page ne change, seulement la façon dont les choses arrivent. Tout est dans `assets/motion.css`, chargée
> partout après `hide-nc.css`, sous `prefers-reduced-motion: no-preference` et la classe `.motion` ; ce qui
> attend un dévoilement passe aussi par `.reveal-ready`, pour que rien ne reste caché si le script manque.
> - Photo qui se pose : dans un bloc qui se dévoile, `scale` 1.08 → 1 en 1,6 s.
> - Survol d'une pièce (mur de produits, cartes de collection) : la photo avance à `scale(1.035)` en 1,2 s.
> - Signature calligraphiée du pied de page : elle s'écrit de gauche à droite (masque, 2,4 s).
> - Petites pages, à l'arrivée : titre qui monte derrière un masque (1,1 s), étiquette et phrase qui suivent
>   (1 s, à 0,3 s), filets de l'étiquette qui se tracent, trait vertical qui descend (1,2 s, à 0,6 s).
>   C'est une animation d'entrée, pas un dévoilement : ce qui est à l'écran au chargement n'est jamais caché.
> - Petites pages : filets de la citation qui se tracent au dévoilement ; photos des chapitres en légère
>   parallaxe (`translate` −4 % → 4 %, `scale` 1.12, par `animation-timeline: view()`) ; fil bordeaux de
>   2 px en haut de l'écran qui suit la lecture (`animation-timeline: scroll()`). Sans ces API, rien ne bouge.

> **Passe « Maison » du 11 décembre 2026.** Le client trouve le site abouti et garde l'accueil tel quel ; la
> marque a demandé des petites pages « beaucoup plus pro et luxueuses ». Tout tient dans `assets/maison.css`,
> chargée seulement sur les pages, les vues de collection à suffixe (La Maison, Le fondateur, Aide, questions,
> guide des tailles), les politiques et la 404 : `<body>` y porte la classe `is-maison`. L'accueil, les
> collections, les fiches et le panier ne la chargent pas. Valeurs :
> - Tête de page centrée : étiquette en capitales 11 px (interlettrage .24em) entre deux filets de 32 px, titre
>   HIDE Display `clamp(44px, 8.4vw, 136px)`, interligne .98, phrase 15–17 px sur 34em, filet vertical de
>   40–72 px qui descend vers la suite. Plus de filet sous la tête.
> - Textes d'ouverture et de clôture centrés ; la phrase d'ouverture en HIDE Display `clamp(26px, 3vw, 46px)`.
> - Chapitres image et texte numérotés en chiffres romains (compteur CSS), titres `clamp(34px, 3.8vw, 60px)`,
>   image sur 6 colonnes, texte sur 4, en alternance ; légendes en capitales 11 px.
> - Citation centrée en HIDE Display `clamp(34px, 5vw, 80px)`, signature entre deux filets.
> - Principes en liste de lignes (titre à gauche, texte à droite, filets fins) à la place des cinq colonnes.
> - Fondateur : la fiche du palmarès perd son cadre (un filet en haut), chiffres `clamp(48px, 6vw, 88px)`.
> - Aide : chaque partie numérotée 01, 02, 03 au-dessus de son titre (`clamp(32px, 3.4vw, 52px)`) ; le guide
>   des tailles prend la même grille que les questions et le formulaire (titre à gauche, contenu à droite).
> - Pages libres et politiques : titre centré `clamp(40px, 6vw, 96px)`, texte sur 40em. 404 : code en très grand.
> Gabarits : La Maison s'ouvre sur l'ivoire, puis l'ouverture, trois chapitres (le deuxième sur beige),
> la citation sur bordeaux, les principes, les points de construction, le lookbook, la clôture. Étiquettes
> de tête : « La Maison », « Le fondateur », « Service client », « Aide ». Aucun texte nouveau sur la marque :
> les textes sont ceux qui étaient déjà validés. Aucune animation ajoutée.

> **Passe « Finesse » du 10 décembre 2026.** La marque a envoyé finessementality.com en demandant de s'en
> inspirer « à l'identique ». Sa structure et son mouvement sont repris, avec le contenu, les couleurs et
> l'emblème de HIDE ; ce paragraphe l'emporte sur les lignes plus bas qui disent autre chose.
> - Intro : fond carbone `#171514`, emblème ivoire de 56 à 84 px qui tourne sur lui-même (rotation 3D d'un
>   tour en 1,2 s), entrée en 0,6 s, le noir s'efface de 1,3 s à 1,8 s. `transform` et `opacity` seulement.
> - Tête de l'accueil : le film remplit l'écran (`100svh`, 480 px au moins), voile de 45 %. L'emblème
>   (64 à 96 px), puis une colonne de liens alignés à gauche, en caractère droit 14 px ivoire, 14 à 21 px
>   d'écart ; au survol, les autres liens passent à 60 % et le lien visé se souligne. La phrase calligraphiée
>   reste le titre de la page, pour les moteurs et les lecteurs d'écran seulement. Pas d'en-tête ni de
>   bandeau au-dessus du film ; l'en-tête revient passé 70 % de sa hauteur.
> - Mur de produits (section `fm-grid`, « Product wall ») : toutes les pièces, 4 colonnes sur ordinateur,
>   3 sur tablette, 2 sur téléphone, 16 px entre elles et aux bords, 40 à 56 px entre deux rangées ; photo
>   en 3:4 sur le fond de page ; dessous, le nom en capitales 12 à 13 px et le prix, centrés. Deuxième
>   photo au survol. Moins de pièces que de colonnes : elles gardent la largeur d'une colonne, au centre.
>   Puis le bouton principal « Voir toutes les pièces → » et, s'il en reste, « +N autres pièces à découvrir ».
>   La boutique à onglets de l'accueil (`home-shop`) et les sections campagne, cartes et principes sont
>   éteintes dans `templates/index.json`, pas supprimées.
> - Pied de page carbone, avec l'inscription à la lettre d'information aussi sur l'accueil.
> - Bandeau d'annonce : une ligne qui défile de droite à gauche (40 s pour un passage), messages séparés
>   par une barre, capitales 12 px espacées de 0,06 em ; il s'arrête sous le pointeur, au bouton pause et
>   avec « réduire les animations ». Le style « un message à la fois » reste au choix.
> - Fiche produit sur ordinateur : deux moitiés ; à gauche les photos l'une sous l'autre, d'un bord à
>   l'autre, sans vignettes ni coins arrondis ; à droite la colonne d'achat (460 px au plus) qui reste en
>   vue, titre en capitales de 32 à 44 px. Sur téléphone, rien ne change.
> - Gardé de HIDE et pas du modèle : les couleurs, les boutons en pilule, les titres en HIDE Display,
>   l'emblème qui tourne seul dans l'en-tête, la barre du bas sur téléphone, les avis.

# HIDE, fiche de design

Cette fiche fixe le système visuel du thème HIDE. Elle passe avant toute
recommandation d'un outil ou d'un skill de design : quand une règle générale
contredit une ligne d'ici, c'est la ligne d'ici qui s'applique. Les valeurs
vivent dans `theme/snippets/theme-tokens.liquid`, `theme/assets/hide.css` et
`theme/assets/hide-nc.css`. Si une valeur change dans le code, elle change ici
dans le même envoi.

## Overview

Une boutique courte, où l'on achète dès l'accueil. La page reste calme pour que
le produit porte la couleur et le détail : fond ivoire, texte carbone, un seul
bordeaux pour l'action principale et pour de rares grands aplats (le pied de
page, une carte de l'accueil, un bandeau de déclaration). Une linéale fine,
dessinée d'après la calligraphie italienne, pour les titres, un caractère droit
pour l'interface et la lecture, et une calligraphie qui ne fait que signer. Des boutons en pilule, des photos aux coins doux, des surfaces plates, des traits fins.

Ce qui rend le site reconnaissable, et qu'on ne retire pas :

- l'emblème HIDE qui tourne dans l'en-tête, seul, sans le nom écrit à côté ;
- le logo, c'est l'emblème seul : ivoire sur fond sombre, bordeaux sur fond
  clair, jamais noir ; le nom « HIDE » n'est dessiné nulle part ;
- le film en tête de l'accueil, l'emblème devant lui et une phrase calligraphiée ;
- la boutique dans l'accueil : onglets, tailles, ajout au panier sans quitter la page ;
- la petite barre de navigation en bas de l'écran sur téléphone ;
- deux produits côte à côte, dès le téléphone.

## Colors

Cinq couleurs, pas une de plus. Aucune n'est écrite en dur dans une feuille de
style : on passe par les variables.

| Variable | Valeur | Rôle |
|---|---|---|
| `--c-ivory` | `#F8F5EF` | Fond de page, et fond des photos produit (les vignettes suivent `--card-media-bg`). Texte sur bordeaux et sur carbone. |
| `--c-stone` | `#E9DFD0` | Surfaces : cartes, champs au repos. |
| `--c-burgundy` | `#451522` | Bouton principal, tête de l'accueil, pied de page. |
| `--c-plum` | `#681F35` | Survol et appui du bordeaux. Jamais en aplat. |
| `--c-carbon` | `#171514` | Texte. Fond des pages sombres (fondateur, lookbook). |

Quatre fonds possibles pour une section, par les classes `scheme-ivory`,
`scheme-stone`, `scheme-burgundy` et `scheme-carbon`. Chacune règle `--bg`,
`--fg`, `--accent` et `--on-accent`, donc un composant ne choisit jamais sa
couleur lui-même.

Les tons dérivés sont calculés, pas ajoutés : texte secondaire `--fg-soft`
(70 à 80 % du texte sur le fond), texte discret `--fg-faint` (46 %), trait
`--line` (16 %), trait appuyé `--line-strong` (40 %).

Contraste : tout texte courant atteint 4,5 pour 1 sur son fond. `--fg-faint` ne
sert qu'à du texte de 18 px et plus ou à un état désactivé. Le rouge et le vert
ne sont pas dans la palette : une erreur s'écrit en toutes lettres sous le
champ, dans la couleur du texte, précédée d'un tiret, sans fond ni cadre.

Une couleur écrite en dur ne reste qu'à un endroit où une variable ne passe
pas partout : le voile derrière une fenêtre (`::backdrop`).

## Typography

Trois caractères, un rôle chacun.

Une linéale fine dessinée d'après la calligraphie italienne, **HIDE Display**
(`hide-display-400.woff2`, 10 Kio) : les titres des pages et des sections, le
nom du produit sur sa fiche, les liens du menu du téléphone, les grands
chiffres (code 404). C'est **Italiana** (Santiago Orozco, licence SIL OFL),
réduite au latin et renommée, comme la licence le demande pour une version
modifiée. Le 8 décembre 2026, la marque a retiré le caractère large de style
Akira et demandé « une calligraphie lisible, ou très sobre mais luxueuse » :
Italiana tient des deux, des capitales romaines tracées d'un trait fin, sans
empattement ni fioriture. Ses règles :

- une seule graisse, fine : pas de gras, pas d'italique, pas de capitales
  forcées ;
- jamais sous 20 px : en dessous, le trait se perd. Ce qui se lit petit ou
  longtemps reste en caractère droit : menus de l'ordinateur, boutons, onglets,
  tailles, prix, noms de produit sur les cartes et dans le panier, champs,
  questions de la FAQ, intitulés `h4`, citations, phrases d'introduction ;
- approche 0 : le dessin est déjà aéré, il ne se serre pas ;
- le nom du produit sur sa fiche passe à 30 px au moins (`clamp(30px, 2.5vw,
  40px)`) et le titre des principes à 30 px sur téléphone : le trait fin gagne
  en taille ce qu'il n'a pas en graisse ;
- la largeur maximale d'un titre se donne en `em`, pas en `ch` : le zéro
  d'Italiana est 24 % plus large que celui du caractère qui l'attend, la boîte
  s'élargirait à son arrivée (14 ch valent 9,05 em) ;
- tant qu'elle n'est pas arrivée, le caractère droit tient sa place à la même
  largeur et sur les mêmes lignes (`HIDE Display Fallback` : 93,9 %, hauteurs
  calées sur Italiana) : aucun décalage mesuré, même avec la police retenue
  1,5 s ;
- elle n'a ni « œ », ni « Ÿ », ni « € » : un titre qui en contient les reçoit
  du caractère droit (voir « Known gaps ») ;
- le réglage **Theme settings → Typography → Calligraphic face for titles** la
  retire partout d'un coup : les titres reviennent au caractère droit, aux
  tailles et aux approches du premier tableau ci-dessous.

Un caractère droit, **HIDE Grotesk**, en 400 et 700, servi depuis le thème
(`hide-grotesk-400.woff2`, `hide-grotesk-700.woff2`) : l'interface et tout ce
qui se lit. Pas d'italique, pas de capitales forcées, pas d'espacement élargi.

Une calligraphie, **Pinyon Script** (`pinyon-script-400.woff2`, licence SIL
OFL), une ronde anglaise. Elle signe, elle n'écrit pas. Ses cinq emplacements :
la phrase devant le film, un mot dans un titre (« La *maison* »), la dernière
ligne de l'affiche (« Tout à maîtriser. »), la devise au pied de page, le nom de
combat du fondateur. Ses règles :

- jamais sous 26 px, jamais plus d'une phrase courte ;
- jamais un menu, un prix, un bouton, une étiquette, un champ ou un paragraphe ;
- un mot calligraphié dans un titre est 1,5 fois plus grand que le titre : ses
  lettres sont petites pour leur corps ;
- ivoire sur fond sombre, bordeaux ou carbone sur fond clair, comme le texte
  qui l'entoure ;
- le réglage **Theme settings → Typography → Calligraphy on signature
  phrases** la retire partout d'un coup : chaque phrase revient au caractère
  droit, à sa taille d'avant.

Le caractère large, **HIDE Wide** (Archivo à sa plus grande largeur et à sa
plus forte graisse, `hide-wide-900.woff2`), reste dans le thème mais n'est plus
chargé. Le réglage **Wide bold face for titles, menus and buttons**, éteint, le
remettrait partout (titres à 70 %, interface à 11 px) à la place de HIDE
Display. Ne pas le rallumer sans que la marque le demande.

| Rôle | Taille | Interligne | Approche | Graisse |
|---|---|---|---|---|
| Titre de tête (`.t-display`) | 44 à 88 px | 1 | −0,035 em | 400 |
| Titre de page (`h1`) | 34 à 48 px | 1,04 | −0,03 em | 400 |
| Titre de section (`h2`) | 28 à 40 px | 1,08 | −0,025 em | 400 |
| Sous-titre (`h3`) | 22 px | 1,2 | −0,01 em | 400 |
| Intitulé (`h4`) | 16 px | 1,3 | 0 | 700 |
| Texte | 16 px | 1,5 | 0 | 400 |
| Chapeau (`.t-lead`) | 16 à 18 px | 1,45 | 0 | 400 |
| Petit texte, libellé | 12 à 13 px | 1,45 | 0 | 400 |
| Nom du produit sur sa fiche | 24 à 28 px | 1,15 | — | 400 |
| Prix sur la fiche | 18 px | — | 0 | 400 |
| Nom du produit sur une carte | 15 px | — | 0 | 400 |
| Bouton | 15 px | — | 0 | 400, 700 pour le principal |

Ce tableau donne la taille de chaque rôle et l'approche du caractère droit ;
en HIDE Display (réglage par défaut), l'approche des titres est 0. Les titres
réellement affichés en HIDE Display, mesurés dans l'aperçu :

| Titre, en HIDE Display | 390 px | 768 px | 1280 px | 1920 px |
|---|---|---|---|---|
| Titre de page (`h1` d'une tête de page ou de collection) | 44 px | 47 px | 78 px | 88 px |
| Titre de la recherche, du panier (`.page-head__title`) | 26 px | 28 px | 46 px | 58 px |
| Titre de section (`h2`, `.t-h2`) | 28 px | 28 px | 36 px | 40 px |
| « La maison » et ses cartes (`.ncs__head`, `.ncs__title`) | 32 px | 32 à 36 px | 44 px | 48 px |
| Titre des principes | 30 px | 43 px | 50 px | 50 px |
| Titre de l'affiche, du bandeau de déclaration | 24 à 29 px | 30 à 42 px | 51 à 69 px | 70 à 72 px |
| Nom du produit sur sa fiche | 30 px | 30 px | 32 px | 40 px |
| Intitulé d'un point de La Maison (`.value__title`, `.details__trigger`) | 24 à 28 px | 24 à 28 px | 26 à 28 px | 28 à 32 px |
| Lien du menu du téléphone | 22 px | 31 px | — | — |
| Code 404 | 58 px | 92 px | 154 px | 154 px |

Les menus de l'ordinateur, les boutons, les prix et les noms de produit sur une
carte gardent les tailles du caractère droit du premier tableau.

Règles :

- La hiérarchie vient de la taille et de la place, pas de la graisse. Un titre a
  une seule graisse. Exception unique : la section « Hero card », hors de
  l'accueil par défaut, met la fin de son titre en 700.
- Une majuscule en début de phrase seulement. Boutons et libellés ne finissent
  pas par un point. Un titre peut en porter un quand il est une phrase (phrase
  de tête, bandeau de déclaration).
- Pas de petite ligne au-dessus d'un titre pour l'annoncer. Si l'information
  compte, elle va dans le titre ou dans la phrase qui suit.
- Pas de numéros « 01, 02, 03 » sur ce qui n'est pas une suite d'étapes.
- Pas de flèche collée au texte d'un lien, pas de points médians pour séparer
  des informations : une virgule ou une ligne par information.
- Rien sous 12 px en caractère droit, rien sous 20 px en HIDE Display. Un
  paragraphe ne dépasse pas 62 caractères par ligne.
- Les prix s'écrivent avec des chiffres alignés (`tabular-nums`).

## Layout

- Contenu centré, 1520 px au plus, marge de 16 px de chaque côté. Sur un très
  grand écran, la boutique, les cartes et le pied de page restent dans cette
  largeur ; seuls le film de tête et le fond d'une section vont d'un bord à
  l'autre.
- Grille de 12 colonnes à partir de 990 px. Trois points de rupture : 750, 990
  et 1200 px. Tout se lit à 320 px de large sans défilement horizontal.
- Espacements sur une échelle : 8, 16, 24, 40, 64, 96 px. Entre sections :
  `--pad-s` (32 à 48 px), `--pad-m` (48 à 80 px), `--pad-l` (64 à 120 px).
  Deux sections qui se suivent sur le même fond se lisent comme une seule page.
- L'accueil, dans l'ordre : bandeau d'annonce, en-tête, film de tête avec le
  logo, boutique, une phrase sur deux photographies, « La maison » (deux cartes
  empilées : fabrication, fondateur), philosophie, pied de page. On peut
  acheter sans dépasser le deuxième écran. Les deux produits n'y paraissent
  qu'une fois, dans la boutique.
- Les produits ne se touchent pas : 16 px entre deux produits sur téléphone,
  32 px à partir de 750 px, 48 px à partir de 1200 px ; 44, 64 puis 80 px entre
  deux rangées. Deux produits seuls ne s'étirent pas : la boutique de l'accueil
  se resserre à 960 px.
- Trois pages de marque seulement : La Maison (philosophie, six points de
  construction, lookbook), Le fondateur, Aide (questions, guide des tailles,
  formulaire). Une nouvelle rubrique entre dans l'une d'elles avant de devenir
  une page.
- Sur téléphone, tout s'empile dans l'ordre de lecture ; la barre du bas reste
  visible, sauf sur la fiche produit où la barre d'achat prend sa place.
- Zones tactiles de 44 px au moins, 8 px entre deux zones voisines. Seule
  exception : les cinq tailles d'un produit sur téléphone, voir « Pastilles de
  taille ».

## Elevation & Depth

Le site est plat. La profondeur vient du changement de fond et d'un trait fin.

- Séparation : un trait de 1 px en `--line`. Pas de bordure autour d'une carte
  produit, pas de vignette non plus : la photo est prise sur la couleur de la
  page, le produit flotte, son ombre seule le pose.
- Deux ombres seulement, pour ce qui est posé au-dessus de la page : la barre
  du bas sur téléphone, et les fenêtres (accès en avant-première, guide des
  tailles, panier). Elles sont neutres, tirées du carbone. La section « Hero
  card », si on la remet, garde la sienne.
- Pas de flou d'arrière-plan, pas de verre dépoli, pas de lueur, pas de reflet.
- Un dégradé ne sert qu'à garder un texte lisible sur une photo (voile carbone
  du bas vers le haut). Jamais d'une teinte à une autre, jamais en décor.
- Pas de carte dans une carte : un bloc arrondi ne contient pas d'autre bloc
  arrondi posé sur un autre fond.

## Shapes

Réglage **Corners** (Theme settings → Layout). « Pill » est le réglage par
défaut depuis le 8 décembre 2026, à la demande de la marque : tout ce qui se
presse est en pilule, tout ce qui se regarde garde des coins doux.

| Variable | Pill | Rounded | Pour |
|---|---|---|---|
| `--radius-btn` | pilule | 12 px | Boutons, onglets, puces de filtre, sélecteur de quantité |
| `--radius-ctl` | pilule | 12 px | Petits contrôles : boutons d'icône (ronds), cœurs, tailles, pastilles, badges |
| `--radius-field` | pilule | 12 px | Champs d'une ligne ; une zone de texte s'arrête à 20 px |
| `--radius-s` | 12 px | 8 px | Vignettes (panier, galerie), bandeau de livraison |
| `--radius-media` | 14 px | 10 px | Photos des grilles et de la fiche produit |
| `--radius-card` | 20 px | 18 px | Cartes, fenêtres, pied de page |
| `--radius-bar` | pilule | 18 px | Barre du bas sur téléphone |
| — | 50 % | 50 % | Pastilles de couleur, emblème |

« Soft » met tout à 2 px, « Square » à 0. Un rayon intérieur est plus petit que
le rayon du bloc qui le contient : un panneau posé à 8 px du bord d'une photo
prend le rayon de la photo moins 8 px. Dans un champ en pilule, le texte et son
étiquette s'écartent de 20 px du bord (`--field-pad-x`, `--field-label-x`).

## Components

**En-tête.** 60 px de haut, 68 px à partir de 990 px, fond ivoire, un trait en
bas ; sur les pages sombres (fondateur, lookbook), il prend le fond carbone et
tout son texte passe en ivoire. L'emblème seul au centre, bordeaux sur l'en-tête ivoire, ivoire sur une tête
de page sombre ; il tourne lentement
et s'arrête si le visiteur a demandé moins d'animations. Liens et choix de la
langue (FR, EN) à gauche, recherche, compte et panier à droite. Sur
téléphone : menu, langue, emblème, recherche, panier. Le choix de la langue
prend la couleur du texte de l'en-tête, jamais une couleur fixe.

**Barre du bas (téléphone).** Fond ivoire, un trait, une ombre, en pilule
(coins de 18 px en Rounded), 440 px au plus, flottant à 16 px des bords en
pilule, 10 px sinon. Cinq entrées au plus, chacune une icône de 20 px et un mot
de 12 px. L'entrée de la page en cours est en carbone, les autres un ton en
dessous. Sa croix (24 px, carbone) se pose sur le bout arrondi de la pilule ;
les entrées restent à 4 px des bouts, ce qui garde le compteur du panier à
l'écart de la croix, même sur un écran de 360 px. Cachée sur la fiche produit.

**Bandeau d'annonce.** Une ligne de petit texte sur fond carbone. S'il fait
défiler plusieurs messages, un bouton pause visible permet de l'arrêter.

**Tête de l'accueil (section « Logo hero »).** Un film en 16:9, d'un bord à
l'autre, sans coins arrondis, sans le son. Sur le film, un voile carbone uni de
55 % (jamais un dégradé) : le film a des images très claires et l'emblème doit
rester lisible sur chacune (3,7 pour 1 sur l'image la plus blanche). Au centre :
l'emblème seul, en ivoire, fixe, puis une seule phrase calligraphiée de 26 à
68 px, sur une ligne, qui est le titre de la page. Le nom « HIDE » n'est écrit
ni sur la page ni dans le film (son carton de titre a été coupé). L'emblème ne
tourne pas et ne s'anime pas en boucle. En bas à droite, un
bouton rond met le film en pause. Sur ordinateur le cadre ne dépasse pas la
hauteur de l'écran ; sur téléphone il reste en 16:9 (un réglage le passe en
4:5). Pas de bouton par défaut : la boutique commence juste dessous. Sans
film, la section est un aplat de couleur aux coins de 18 px avec le même emblème.

**Tête avec image ou film (section « Hero card »).** Gardée dans le thème, hors
de l'accueil par défaut : une carte pierre posée contre une grande image ou un
film, un titre qui change, un bouton rond qui met en pause le film et le titre
ensemble.

**Boutons.** 50 px de haut (56 px pour l'achat), coins de 12 px, texte de 15 px.
Principal : fond bordeaux, texte ivoire en 700, survol prune. Secondaire :
contour d'un trait, fond transparent. Un seul bouton principal par écran. À
l'appui, le bouton se resserre de 1,5 %. Pendant un ajout au panier, il
indique l'attente, sans changer de largeur ; le panier s'ouvre ensuite. Un
lien de texte est souligné d'un trait fin, sans flèche.

**Champs.** 50 px de haut, coins de 12 px, texte de 16 px (pas de zoom sur
iPhone). Le libellé est au-dessus du champ, jamais dedans. L'erreur s'affiche
sous le champ concerné, en texte. Au clavier, le champ actif porte un contour
visible.

**Avis.** Une seule section, en bas de l'accueil et des fiches produit, sur
l'ivoire un ton plus soutenu (`soft`). Sous le titre, la moyenne en étoiles de
16 px, tracées à la demi-étoile inférieure pour ne jamais montrer plus que le
chiffre qui suit (« 4,5 sur 5 · 2 avis sur cette pièce »). Les cartes : filet
d'un pixel, pas d'ombre ; les étoiles en haut à gauche, la pièce en lien à
droite, le texte du client entre guillemets français, le prénom, puis la date
de l'avis et celle de la commande sur deux lignes en 12 px atténué ; la réponse
de la marque derrière un filet vertical. Une carte vide ne s'affiche jamais.
Sans avis, une phrase le dit. « Donner mon avis » est un bouton pilule au
contour fin dont le + tourne en × ; le formulaire (560 px au plus) s'ouvre sur
`--spring-soft` en `--t-slow`, sans mouvement quand les animations sont
réduites. La note se donne sur cinq étoiles de 24 px dans des cibles de 44 px,
éteintes à 20 % d'opacité, allumées jusqu'au choix ; au clavier, l'étoile
active porte un contour de 2 px. La note de publication, en 12 px atténué,
ferme la section.

**Carte produit.** Photo en 4 pour 5 sur la couleur de la page : aucun cadre
visible, le produit occupe environ 87 % de la largeur. Dessous :
nom, prix, puis les tailles en pastilles et le bouton d'ajout. Pas de badge
inventé, pas de compteur, pas de note sur la carte : les étoiles ne vivent que
dans la section des avis.

**Photo produit.** Un carré au fond uni, à la couleur exacte de la page
(`#F8F5EF`), le produit centré, son ombre de contact conservée. Le produit
lui-même n'est jamais retouché : seul le fond de studio est ramené à l'ivoire
(`python3 tools/photo_ground.py photo.png sortie.jpg`). Le thème recadre le
carré en 4 pour 5. Une photo d'ambiance garde son propre fond et ses coins de
18 px. Pour des photos produit prises sur un autre fond : **Theme settings →
Product cards → Colour behind product photographs → Natural beige** remet la
vignette pierre. Sur une photo claire, les tirets de défilement d'une carte
s'inversent pour rester lisibles.

**Pastilles de taille.** 48 × 48 px au moins, en pilule (coins de 12 px en Rounded), un trait. Choisie :
fond carbone, texte ivoire. Épuisée : barrée d'un trait, toujours lisible. Sur
téléphone, sous un produit de la boutique, les cinq tailles tiennent sur une
ligne : 44 px de haut, la largeur partagée (31 px sur un écran de 390 px, 24 px
sur un écran de 320 px), 4 px entre deux.

**Fiche produit.** Galerie à gauche, achat à droite, collant en haut de
l'écran sur ordinateur. Nom, prix, couleur, tailles, lien « Trouver ma
taille », bouton d'achat, puis des volets repliés (livraison et retours,
détails, entretien). Sur téléphone, une barre d'achat reste en bas de l'écran.

**Guide des tailles.** Fenêtre qui monte du bas sur téléphone, fenêtre centrée
de 560 px sur ordinateur. Tableau A0 à A4 ; la taille conseillée est marquée
d'un trait.

**Cartes empilées.** Chaque carte prend la place de la précédente au
défilement. Une photo, un titre, une phrase, un bouton. Chaque carte a son
fond (pierre, bordeaux, carbone). Pas de numéro sur les cartes, sauf si le
réglage « Number the cards » est coché pour une vraie suite d'étapes.

**Panier.** Panneau à droite. Une ligne par article : photo, nom, couleur et
taille sur deux lignes, quantité, prix. En bas : total, mention de livraison,
bouton vers le paiement Shopify. Le paiement reste celui de Shopify.

**Fenêtre d'accès en avant-première.** S'ouvre une fois, après un premier geste
du visiteur, jamais pendant le chargement. Un titre, une phrase, un champ
e-mail, un bouton. Aucune remise promise. Se ferme par la croix, par la touche
Échap ou par un clic à côté, et ne revient pas.

**Pied de page.** Un bloc bordeaux aux coins de 18 px : l'emblème en ivoire,
des colonnes de liens séparées par un trait, l'inscription à la lettre, le
pays, la langue, les mentions, puis la devise « Au-delà de la performance »
calligraphiée en très grand, écrite une seule fois (elle n'est plus répétée à
côté de l'emblème). Un réglage de la section la remplace par l'emblème, ou par
le nom comme avant. Pas de carte
posée dedans, et l'année n'est écrite qu'une fois.

## Motion

- Trois durées pour les changements d'état : 160 ms (survol, couleur), 300 ms,
  500 ms (panneaux, apparition des sections). Trois courbes : `--ease` pour ce
  qui arrive, `--ease-in` pour ce qui part (et part plus vite), `--ease-sheet`
  pour les panneaux.
- Deux ressorts, calculés comme la réponse d'un ressort amorti et écrits en
  `linear()` : `--spring` (amortissement 0,78, environ 2 % de dépassement,
  520 ms) pour ce qui répond au doigt, `--spring-soft` (amortissement critique,
  aucun dépassement, 640 ms) pour ce qui se déplace. Un navigateur qui ne lit
  pas `linear()` garde `--ease`. Le script prend les mêmes courbes dans la
  feuille de style.
- On anime `transform`, `scale`, `opacity` et `clip-path`. Les couleurs d'un
  bouton changent en 160 ms. Jamais `transition: all`, jamais une largeur. Une
  seule hauteur bouge : celle des volets, que le navigateur interpole lui-même
  (`interpolate-size`) ; ailleurs, ils s'ouvrent d'un coup.
- Pression : un bouton s'enfonce à 98 % (97 % au doigt), un onglet, une taille
  ou une puce à 96 %, un bouton rond à 90 %, puis revient sur le ressort. Ce
  qui est déjà choisi ne s'enfonce pas.
- Onglets de la boutique : une pilule sombre glisse d'un onglet à l'autre ; les
  lettres sont redessinées en ivoire dedans, si bien qu'elles changent de
  couleur exactement là où elle passe. Taille choisie sur la fiche : la même
  pastille sombre glisse sur le ressort.
- Filtre de la boutique : les cartes qui restent glissent vers leur nouvelle
  place, celles qui partent s'effacent sur place en 200 ms, celles qui arrivent
  montent de 16 px, à 50 ms d'écart. Le filtre s'applique tout de suite ; un
  second appui en route repart de là où sont les cartes.
- Volets (questions, livraison, filtres, sous-menus) : 380 ms à l'ouverture,
  260 ms à la fermeture. Le `<details>` natif garde son clavier et la recherche
  dans la page.
- Changement de page (View Transitions natives) : l'en-tête reste en place, le
  contenu arrive en montant de 12 px ; la photo d'un produit passe de la carte
  touchée à la fiche, et revient à sa carte au retour. Les noms de transition
  ne sont posés que le temps d'un passage, sur un seul élément chacun
  (`snippets/page-transitions.liquid`). Sans prise en charge : un fondu.
- La photo passe au-dessus du contenu qui arrive. L'image de départ reste
  entière pendant tout le trajet ; la photo d'arrivée apparaît par-dessus en
  300 ms, une fois décodée (le trajet l'attend 0,9 s au plus). Un fondu croisé
  laisserait voir la page à travers les deux images dès que la nouvelle a une
  image de retard : le voyage n'aboutit jamais sur un cadre vide. Une photo qui
  revient du cache (retour sur une page) s'affiche tout de suite ; seule une
  vraie attente lui vaut son fondu d'arrivée.
- L'accueil s'ouvre sur une intro, à la demande de la marque : fond beige
  `#E9DFD0`, emblème bordeaux `#451522` au centre. L'emblème apparaît
  (0,55 s), se tient, puis grandit de plus en plus vite pendant que le beige
  s'efface : on traverse l'emblème et l'on arrive sur le site, 1,8 s en tout.
  Le film de tête démarre dessous dès que l'emblème commence à grandir
  (0,85 s), pour bouger au moment où il se découvre. Seuls `transform` et
  `opacity` bougent ; l'emblème est dessiné en grand puis réduit, pour rester
  net en grandissant. Une fois par visite, sur l'accueil seulement ; un
  toucher, une touche ou la molette la passe en 0,35 s ; jamais avec « réduire
  les animations », ni dans l'éditeur ; sans JavaScript, rien. Le script lit
  l'horloge de l'animation : arrivé en retard sur une connexion lente, il ne la
  prolonge pas. À la fin, le calque reste dans la page, caché par la feuille de
  style : le retirer, ou poser un délai en propriété personnalisée sur `<html>`,
  ferait recalculer tous les éléments de la page dans la même image (40 ms sur un
  téléphone lent). Le film de l'emblème qui tourne et l'emblème tracé restent des
  réglages du thème.
- Le film de tête démarre seul, chez tous les visiteurs, dès que son image
  fixe est arrivée ; il s'arrête quand il sort de l'écran ou que l'onglet est
  caché. Si un téléphone refuse de lancer un film sans geste (économie de
  batterie), le premier toucher le lance. Un téléphone reçoit un fichier deux fois plus petit. Le logo
  et la phrase montent de quelques pixels à l'arrivée, une fois.
- Une section, un produit ou une carte apparaît une fois, en montant de 14 px
  (700 ms), au moment où il entre dans l'écran. Ce qui tourne en boucle a un
  bouton pause : les messages du bandeau, le film de tête. L'emblème de
  l'en-tête, lui, s'arrête avec « réduire les animations ».
- Au survol, la photo d'un produit grossit de 3,5 % en une seconde.
- Deux effets suivent le défilement, sans script, là où le navigateur sait le
  faire seul (`animation-timeline: view()`) : le logo s'efface et le film
  glisse plus lentement quand la tête quitte l'écran ; les photos des cartes
  « La maison » arrivent agrandies de 10 % et se posent. Ailleurs, rien.
- Les vignettes et les images hors écran chargent à la demande.
- Avec « réduire les animations », tout apparaît d'un coup et l'emblème de
  l'en-tête s'arrête. Le film de tête, lui, tourne quand même : choix du
  propriétaire (8 décembre 2026). Son bouton pause reste visible sur tous les
  écrans, et le réglage « Film start » de la section le fait attendre le
  bouton chez ces visiteurs. Sans JavaScript, tout le contenu reste visible.

## Do's and Don'ts

À faire :

- Garder le fond calme et laisser la photo du produit porter la couleur.
- Donner la priorité aux vraies photos de HIDE dès qu'elles existent.
- Mettre toute photo produit sur la couleur de la page, sans toucher au produit
  ni à son ombre.
- Écrire ce qui est confirmé, et laisser entre crochets ce qui ne l'est pas.
- Passer par les variables pour toute couleur, tout rayon, toute durée.
- Vérifier chaque écran à 390, 768, 1280 et 1920 px avant de livrer.

À ne pas faire :

- Du doré, des dégradés de décor, du verre dépoli, des lueurs, des effets
  futuristes.
- Une quatrième police à l'écran, de l'italique, des capitales espacées. HIDE
  Display sous 20 px, dans un paragraphe, un bouton, un prix ou un champ. La
  calligraphie dans un menu, un bouton, un prix ou un paragraphe.
- De faux avis, de faux compteurs de ventes, de fausses ruptures de stock, un
  compte à rebours.
- Annoncer une fabrication, une composition, un grammage ou une certification
  qui n'a pas été fournie.
- Un paiement sur mesure : le paiement est celui de Shopify.
- Dessiner le nom « HIDE » : ni à côté de l'emblème, ni en grand au pied de
  page, ni dans le film. Le mot reste dans les phrases, le titre de l'onglet et
  le texte lu par les lecteurs d'écran.
- Un logo noir.
- Retirer la barre du bas sur téléphone.

## Known gaps

- **Italiana** n'a ni « œ », ni « Ÿ », ni « € » : dans un titre, ces signes
  s'affichent en caractère droit, un peu plus gras que leurs voisins. Aucun
  titre du thème n'en contient ; à vérifier si un nom de produit ou de page en
  ajoute un (« Cœur », « Œuvre »).
- La photo du kimono à plat et celle du sac de face sont celles fournies par
  la marque le 8 décembre 2026, sur fond ivoire. Les autres vues (dos, épaule,
  revers, sac de côté) sont encore les images de départ, sur leurs propres
  fonds.
- Le film de tête reprend des images de combat et des photographies qui
  n'appartiennent pas à HIDE seule : les droits pour un site marchand sont à
  vérifier, et le fichier reste hors du dépôt public. Le 9 décembre 2026, la
  marque a choisi de le garder ; le film du sac (`hide-hero-bag.mp4`, à HIDE)
  reste au choix dans la section « Logo hero ».
- La fiche technique du kimono est vide tant que les informations ne sont pas
  fournies. Les textes entre crochets sont à confirmer.
- Le délai de retour n'est pas décidé : le site renvoie à la page de politique.
- Les avis publiés sont rangés dans le thème (`sections/reviews-group.json`) :
  un thème importé à neuf ne les reprend pas. Les passer en métaobjets, données
  de la boutique, quand l'admin sera accessible depuis le Mac.
- Le bouton « retour » du téléphone ne ferme pas encore un panneau ouvert
  (menu, panier, guide des tailles) : il revient à la page précédente.
- `theme/assets/hide.css` garde quelques couleurs écrites en dur dans des
  sections qui ne sont plus affichées et dans des masques d'image.
- Les titres et descriptions pour les moteurs de recherche se règlent dans
  l'administration de Shopify, page par page ; le thème les affiche tels quels.
