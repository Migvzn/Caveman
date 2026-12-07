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
