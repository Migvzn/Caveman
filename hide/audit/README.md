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

## Résultats au 7 décembre 2026

Avant la refonte, puis après (aperçu local, conditions ci-dessus). Tableau complet : `python3 -I tools/compare.py`.

| Page, profil | LCP avant | LCP après | CLS | Défilement | Poids avant | Poids après |
| --- | --- | --- | --- | --- | --- | --- |
| Accueil, ordinateur | 140 ms | 132 ms | 0 | 60 images/s | 2936 Kio | 1939 Kio |
| Collection, ordinateur | 116 ms | 116 ms | 0 | 60 images/s | 2176 Kio | 1762 Kio |
| Fiche produit, ordinateur | 124 ms | 140 ms | 0 | 60 images/s | 1985 Kio | 2361 Kio |
| Accueil, téléphone simulé | 3420 ms | 3268 ms | 0 | 59,5 images/s | 2936 Kio | 1914 Kio |
| Collection, téléphone simulé | 3588 ms | 3196 ms | 0 | 59,5 images/s | 2176 Kio | 1762 Kio |
| Fiche produit, téléphone simulé | 2700 ms | 2664 ms | 0 | 59,7 images/s | 1449 Kio | 1124 Kio |

Ouverture du menu et du panier : 24 à 96 ms entre le clic et la première image du panneau.

Sur le téléphone simulé, le plus grand élément s'affiche encore après 2,5 s. La cause mesurée ici est le réseau
bridé et l'aperçu local, qui envoie 209 Kio de feuilles de style sans compression (42 Kio une fois compressées) et
des images non redimensionnées. Ce chiffre est donc à reprendre sur la boutique en ligne après l'import.

Deux causes de retard ont été retirées pendant cette passe : le film du héros partait avant la fin du chargement et
devenait le plus grand élément (5,1 s sur téléphone simulé), et les vignettes de la fiche produit chargeaient sur
téléphone alors qu'elles n'y sont pas affichées.

L'accueil a été mesuré une dernière fois après le passage au héros « logo et phrase » (sans film). Le plus grand
élément y est l'image fixe de l'intro : elle est maintenant demandée avant les feuilles de style, et s'affiche en
même temps que le premier contenu (3268 ms sur téléphone simulé, le temps que met la feuille de style principale,
182 Kio sans compression, à arriver sur ce réseau bridé).
