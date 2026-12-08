# Outils de mesure HIDE

Scripts utilisés pour l'audit de la phase 1 (site de référence et thème HIDE) et mesures « avant » du thème.
Ils resserviront pour la comparaison avant et après.

Le rapport d'audit complet, avec ses captures, est livré à part : ce dépôt est public, et le rapport montre le site
d'un tiers.

## Contenu

| Dossier | Rôle |
| --- | --- |
| `tools/` | Scripts Playwright et Lighthouse, générateur du rapport. |
| `data/perf/` | Mesures du thème sur l'aperçu local : une par page et par profil (`hide-<page>-d.json` ordinateur, `-p.json` téléphone simulé), couverture du code (`cov-*`), Lighthouse allégé (`lh-*`). |
| `data/` | Relevés d'interface du thème : durées d'animation, comportement de l'en-tête, zones de toucher, autres tailles d'écran. |
| `before/` | Les mêmes mesures prises avant la refonte du 7 décembre 2026. `data/` contient les mesures prises après. |

## Conditions de mesure

- Chromium piloté par Playwright, sans carte graphique : le rendu est logiciel. Les images par seconde sont des
  valeurs basses, comparables entre elles, pas celles d'un appareil réel.
- Profil « ordinateur » : fenêtre de 1440 × 900 px, sans bridage.
- Profil « téléphone » : iPhone 14 simulé, processeur ralenti 4 fois, réseau à 1,6 Mbit/s en réception,
  750 kbit/s en envoi, 150 ms de latence.
- Cache vide à chaque exécution, médiane de 3 exécutions.
- La fenêtre d'accès anticipé est gardée fermée pendant les mesures (visiteur qui l'a déjà fermée) : elle s'ouvre après 10 secondes et couvrirait les gestes chronométrés.
- Défilement : geste synthétique de 1 100 px par seconde sur 6 000 px au plus, intervalle entre deux images relevé
  par `requestAnimationFrame`.
- Réactivité : délai entre le clic et la première image du panneau (menu, recherche, panier). Il remplace l'INP, qui
  demande de vrais visiteurs.
- L'aperçu local (`hide/preview`, port 4300) sert les fichiers sans compression ni CDN : la boutique en ligne est
  plus rapide que ces chiffres.

## Refaire les mesures

Depuis `hide/audit/`, avec l'aperçu local démarré :

```bash
bash tools/perfall.sh hide
node tools/perf.js <étiquette> <adresse> <d|p> <nombre d'exécutions>
python3 -I tools/perfprint.py       # résumé des mesures en texte
```

Pour mesurer la boutique en ligne, remplacer `YOUR-STORE.myshopify.com` par son adresse dans `tools/perfall.sh`,
`tools/lh.sh` et `tools/live1.js`.

Lighthouse s'installe à part, dans `lh/` (ignoré par git) : `mkdir lh && cd lh && npm init -y && npm i lighthouse`,
puis `bash tools/lh.sh hide`.

Une seule mesure à la fois : deux mesures en parallèle faussent les temps.

Pour lire l'avant et l'après côte à côte : `python3 -I tools/compare.py`, depuis ce dossier. Le script lit `before/perf/` et `data/perf/` et affiche un tableau par page et par profil.

## Résultats au 8 décembre 2026

Avant la refonte, puis après (aperçu local, conditions ci-dessus). Tableau complet : `python3 -I tools/compare.py`.

| Page, profil | LCP avant | LCP après | CLS | Défilement | Poids avant | Poids après |
| --- | --- | --- | --- | --- | --- | --- |
| Accueil, ordinateur | 140 ms | 76 ms | 0 | 59,9 images/s | 2936 Kio | 3374 Kio |
| Collection, ordinateur | 116 ms | 96 ms | 0 | 60 images/s | 2176 Kio | 1950 Kio |
| Fiche produit, ordinateur | 124 ms | 104 ms | 0 | 60 images/s | 1985 Kio | 2365 Kio |
| Accueil, téléphone simulé | 3420 ms | 3444 ms | 0 | 59,8 images/s | 2936 Kio | 2621 Kio |
| Collection, téléphone simulé | 3588 ms | 3196 ms | 0 | 59,5 images/s | 2176 Kio | 1950 Kio |
| Fiche produit, téléphone simulé | 2700 ms | 2692 ms | 0 | 59,6 images/s | 1449 Kio | 1128 Kio |

Ouverture du menu et du panier : 24 à 56 ms entre le clic et la première image du panneau.

Sur le téléphone simulé, le plus grand élément s'affiche encore après 2,5 s. La cause mesurée ici est le réseau
bridé et l'aperçu local, qui envoie 223 Kio de feuilles de style sans compression (46 Kio une fois compressées) et
des images non redimensionnées. Ce chiffre est donc à reprendre sur la boutique en ligne après l'import.

Deux causes de retard ont été retirées pendant cette passe : le film du héros partait avant la fin du chargement et
devenait le plus grand élément (5,1 s sur téléphone simulé), et les vignettes de la fiche produit chargeaient sur
téléphone alors qu'elles n'y sont pas affichées.

Le 8 décembre, l'accueil a reçu un film en tête de page, et tout le site des apparitions au défilement. Trois choses
ont été mesurées puis réglées :

- **Le film ne compte pas dans le premier affichage.** Il n'est demandé qu'une fois la page chargée ; avant lui, une
  image fixe tient la place et c'est elle le plus grand élément. Sur téléphone elle pèse 38 Kio (640 px de large), parce
  que la grande (103 Kio) partageait la ligne avec les feuilles de style et retardait le premier affichage de 450 ms.
  Le poids de l'accueil sur ordinateur monte de 1,3 Mo : c'est le film (645 Kio sur téléphone).
- **Les apparitions ne cachent rien de ce qui est à l'écran à l'ouverture.** Une première version masquait les
  éléments en attendant le script : sur la collection, la première photo n'apparaissait qu'à 1224 ms sur ordinateur et
  5836 ms sur téléphone simulé. L'état masqué ne s'applique maintenant qu'une fois le script arrivé, et seulement à ce
  qui attend sous l'écran : la collection est revenue à 96 ms et 3196 ms.
- **Le défilement reste à 60 images par seconde** avec les apparitions, le film et les deux effets liés au défilement.
