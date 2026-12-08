# Sillage pour Obsidian

Le style de la page `axon/` appliqué à un coffre Obsidian, avec un petit tableau de bord. Le dossier garde son ancien nom, `obsidian-axon`, et le plugin son identifiant `axon`, pour que la mise à jour remplace l'ancienne version au lieu de s'installer à côté.

- **Accueil Sillage** (plugin `axon`) : un onglet plein écran où le nuage de particules suit le curseur. Par-dessus :
  - les fiches projet du coffre (toute note avec `type: projet`), en cartes, chacune avec sa barre d'avancement ;
  - des étiquettes pour filtrer par statut ou par tag ;
  - en haut à droite, le nombre de tâches qui restent cette semaine (ou, hors planning, le nombre de projets actifs) ;
  - une colonne avec la semaine en cours (tâches à cocher), les prochaines étapes des projets, des raccourcis et les dernières notes modifiées.

  Les tâches viennent de `05 Pilotage/Planning.md` : une semaine par titre `## AAAA-MM-JJ → AAAA-MM-JJ`, une tâche par ligne `- [ ] texte — [[Projet]]`. Cocher une tâche dans l'accueil coche la ligne dans la note. La barre d'un projet compte les tâches du planning qui le citent.

  Une carte ou une ligne s'ouvre dans un nouvel onglet. Le nuage s'arrête quand l'onglet est caché ou la fenêtre recouverte. Dans un panneau étroit, la caméra recule pour garder l'anneau entier.
- **Thème** (snippet `sillage.css`) : tout Obsidian en noir, police à chasse fixe, gris et lavande `#aa88ff`. Les grands titres (titre de la note, niveaux 1 et 2) sont en **Sillage Display**, l'Italiana fine et étirée des sites de la marque. Le graphe est en points gris, avec les tags en lavande.

## Polices

| Nom dans Sillage | Police d'origine | Où | Règle |
|---|---|---|---|
| Sillage Display | Italiana (Santiago Orozco), coupée au latin | nom de l'accueil, titres des cartes et de la semaine, grands titres des notes | jamais sous 20 px, pas de capitales forcées, approche 0 |
| Sillage Script | Pinyon Script (Nicole Fally) | la signature « carnet de projets » sous le nom | jamais sous 26 px, une seule courte phrase |

Les deux sont sous SIL Open Font License 1.1 (textes dans `licences/`), intégrées en base64 dans `styles.css` et `sillage.css`. Italiana est un nom réservé par sa licence : la version coupée porte donc un autre nom.

## Fichiers

| Fichier | Rôle |
|---|---|
| `plugin.js` | code du plugin (vue, données du coffre, planning, nuage) |
| `styles.css` | mise en page de l'accueil |
| `manifest.json` | fiche du plugin pour Obsidian |
| `sillage.css` | thème pour tout Obsidian |
| `licences/` | licences des deux polices |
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

Ensuite, dans Obsidian : Réglages, Plugins communautaires, puis activer les plugins communautaires (une seule fois). L'accueil Sillage s'ouvre de lui-même. Ensuite, la commande « Ouvrir Sillage » le rouvre.

## Revenir en arrière

- Thème : Réglages, Apparence, Extraits CSS, couper `sillage` (et rallumer `galaxie` pour retrouver la galaxie blanche).
- Accueil : Réglages, Plugins communautaires, couper Sillage.
- Tout d'un coup : remplacer `.obsidian` par `.obsidian-avant-axon`, Obsidian fermé.
