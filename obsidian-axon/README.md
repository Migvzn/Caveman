# AXON pour Obsidian

Le style de la page `axon/` appliqué à un coffre Obsidian.

- **Accueil AXON** (plugin `axon`) : un onglet plein écran où le nuage de particules suit le curseur. Par-dessus :
  - les fiches projet du coffre (toute note avec `type: projet`), en cartes ;
  - des étiquettes pour filtrer par statut ou par tag ;
  - le nombre de projets actifs, en haut à droite ;
  - une colonne avec les prochaines étapes, des raccourcis et les dernières notes modifiées.

  Une carte ou une ligne s'ouvre dans un nouvel onglet. Le nuage s'arrête quand l'onglet est caché ou la fenêtre recouverte. Dans un panneau étroit, la caméra recule pour garder l'anneau entier.
- **Thème** (snippet `axon.css`) : tout Obsidian en noir, police à chasse fixe, capitales, gris et lavande `#aa88ff`. Le graphe est en points gris, avec les tags en lavande.

## Fichiers

| Fichier | Rôle |
|---|---|
| `plugin.js` | code du plugin (vue, données du coffre, nuage) |
| `styles.css` | mise en page de l'accueil |
| `manifest.json` | fiche du plugin pour Obsidian |
| `axon.css` | thème pour tout Obsidian |
| `build.py` | assemble `main.js` = three.js 0.150.1 (vérifié par empreinte) + `plugin.js` |
| `install.py` | copie le tout dans un coffre, Obsidian fermé, après une sauvegarde `.obsidian-avant-axon` |

## Installer

```bash
curl -fsSL https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.min.js -o three.min.js
```

```bash
python3 build.py three.min.js plugin.js main.js
```

```bash
python3 install.py "/chemin/du/coffre" .
```

Ensuite, dans Obsidian : Réglages, Plugins communautaires, puis activer les plugins communautaires (une seule fois). L'accueil AXON s'ouvre de lui-même. Ensuite, la commande « Ouvrir l'accueil AXON » le rouvre.

## Revenir en arrière

- Thème : Réglages, Apparence, Extraits CSS, couper `axon` (et rallumer `galaxie` pour retrouver la galaxie blanche).
- Accueil : Réglages, Plugins communautaires, couper AXON.
- Tout d'un coup : remplacer `.obsidian` par `.obsidian-avant-axon`, Obsidian fermé.
