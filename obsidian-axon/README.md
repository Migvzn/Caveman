# Sillage pour Obsidian

Le style de la page `axon/` appliqué à un coffre Obsidian, avec un tableau de bord des tâches. Le dossier garde son ancien nom, `obsidian-axon`, et le plugin son identifiant `axon`, pour que la mise à jour remplace l'ancienne version au lieu de s'installer à côté.

- **Tableau de bord Sillage** (plugin `axon`) : un onglet plein écran, le nuage de particules derrière des panneaux sombres.
  - **Chiffres clés** : tâches à faire cette semaine, tâches faites (avec barre), tâches en retard, tâches restantes au planning.
  - **En retard** : les tâches non cochées des semaines passées, chacune avec un bouton « → cette semaine » qui la déplace dans le planning.
  - **Cette semaine** : les tâches à cocher, une barre d'avancement, ‹ › pour passer d'une semaine à l'autre, et un champ pour ajouter une tâche (texte + projet) à la semaine affichée.
  - **Projets** : chaque projet actif ou en pause, avec sa barre (tâches du planning faites sur prévues) et sa prochaine tâche ; un clic ouvre la fiche.
  - **Planning** : une ligne par semaine avec sa barre ; un clic l'affiche dans le panneau de la semaine.
  - **Accès** : cahier des charges, planning, page d'Emile, graphe, carte, accueil, note du jour, et les notes modifiées récemment.

  Tout vient de `05 Pilotage/Planning.md` : une semaine par titre `## AAAA-MM-JJ → AAAA-MM-JJ · Nom`, une tâche par ligne `- [ ] texte — [[Projet]]`. Cocher, ajouter ou reporter depuis le tableau modifie cette note, ligne par ligne. Les projets sont les notes avec `type: projet`.

  Sous 980 px de large, les panneaux passent sur une colonne ; sous 700 px, les chiffres clés passent en deux par deux. Le nuage s'arrête quand l'onglet est caché ou la fenêtre recouverte.
- **Thème** (snippet `sillage.css`) : tout Obsidian en noir, police à chasse fixe, gris et lavande `#aa88ff`. Les grands titres (titre de la note, niveaux 1 et 2) sont en **Sillage Display**, l'Italiana fine et étirée des sites de la marque. Le graphe est en points gris, avec les tags en lavande.

## Polices

| Nom dans Sillage | Police d'origine | Où | Règle |
|---|---|---|---|
| Sillage Display | Italiana (Santiago Orozco), coupée au latin | nom, date et titres des panneaux du tableau de bord, grands titres des notes | jamais sous 20 px, pas de capitales forcées, approche 0 |
| Sillage Script | Pinyon Script (Nicole Fally) | la signature « carnet de projets » sous le nom | jamais sous 26 px, une seule courte phrase |

Les deux sont sous SIL Open Font License 1.1 (textes dans `licences/`), intégrées en base64 dans `styles.css` et `sillage.css`. Italiana est un nom réservé par sa licence : la version coupée porte donc un autre nom.

## Fichiers

| Fichier | Rôle |
|---|---|
| `plugin.js` | code du plugin (tableau de bord, lecture et écriture du planning, nuage) |
| `styles.css` | mise en page du tableau de bord |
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

Ensuite, dans Obsidian : Réglages, Plugins communautaires, puis activer les plugins communautaires (une seule fois). Le tableau de bord Sillage s'ouvre de lui-même. Ensuite, la commande « Ouvrir Sillage » le rouvre.

## Revenir en arrière

- Thème : Réglages, Apparence, Extraits CSS, couper `sillage` (et rallumer `galaxie` pour retrouver la galaxie blanche).
- Accueil : Réglages, Plugins communautaires, couper Sillage.
- Tout d'un coup : remplacer `.obsidian` par `.obsidian-avant-axon`, Obsidian fermé.
