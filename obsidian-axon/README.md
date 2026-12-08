# Sillage pour Obsidian

Un thème sombre pour un coffre Obsidian, avec un tableau de bord des tâches et une planète des projets. Le dossier garde son ancien nom, `obsidian-axon`, et le plugin son identifiant `axon`, pour que la mise à jour remplace l'ancienne version au lieu de s'installer à côté.

- **Tableau de bord Sillage** (plugin `axon`) : un onglet plein écran, en « bento », le cahier des charges en cartes. Les cartes, dans l'ordre :
  - **Barre du haut** : titre « Cahier des charges », puis la personne du cahier (propriété `pour` de la note) et la date.
  - **Avancement** : tâches faites sur le total en chiffres en points, flux des semaines (faites, à faire, en retard) avec infobulle ; un clic sur une semaine l'affiche dans la liste des tâches.
  - **Répartition** : jauge en traits (faites, en retard, cette semaine, plus tard).
  - **Quatre tuiles** : À faire (cette semaine), Planning (semaines et jours restants), Prochaines tâches, Priorités (projets actifs les plus chargés).
  - **Cette semaine** : cocher une tâche, reporter une tâche en retard à la semaine en cours, changer de semaine, ajouter une tâche liée à un projet (écrit dans `05 Pilotage/Planning.md`).
  - **Documents** : Cahier des charges (`05 Pilotage/Cahier des charges — Mig.md`, ou l'ancien `Cahier des charges.md`), Planning, Planète, Carte des projets, Accueil, Note du jour, puis les notes récentes.
  - **Charge** : vagues en miroir, tâches prévues au-dessus et faites en dessous, par semaine.
  - **Projets** : part de chaque projet dans le planning, rythme par semaine en mini-courbe, faites / total.
  - **Reste à faire** : colonnes en gélule des tâches ouvertes par projet.

  Tout vient de `05 Pilotage/Planning.md` : une semaine par titre `## AAAA-MM-JJ → AAAA-MM-JJ · Nom`, une tâche par ligne `- [ ] texte — [[Projet]]`. Cocher, ajouter ou reporter depuis le tableau modifie cette note, ligne par ligne. Les projets sont les notes avec `type: projet`.

  Mise en page reprise du composant React « FinanceBento » de vasnev.art (21st.dev), fourni par l'utilisateur, puis réécrite en JavaScript et SVG sans dépendance, avec les données du coffre.
- **Planète** (vue `axon-planet`, la vue graphique des projets) : une planète en trame, dans l'espace, avec une ceinture d'astéroïdes. Les grosses pierres sont les éléments des projets en cours : la fiche du projet, les notes liées et les tâches du planning. Chaque projet a sa bande dans la ceinture, et les notes liées à deux projets sont au milieu.
  - **Survol** : un anneau et le nom de la pierre.
  - **Clic** : la pierre vient devant la planète, en gros plan, et un panneau montre ce qu'il y a dedans : la note rendue, ses liens et rétroliens, ou la tâche avec sa semaine. Glisser la pierre la fait tourner. Échap ou Fermer la renvoie dans la ceinture.
  - **Depuis le panneau** : ouvrir la note, cocher ou rouvrir une tâche (écrit dans `05 Pilotage/Planning.md`), sauter à une pierre liée.
  - **Glisser** : lancer une pierre, faire tourner la planète ou la ceinture. Un clic sur la planète ouvre le cahier des charges.
  - **Liste des pierres** : la même chose au clavier, sans viser.
  - Ouvrir : icône d'orbite du ruban, commande « Ouvrir la planète », ou ligne « Planète » du tableau de bord.

  Portée en JavaScript, avec three.js inclus dans `main.js`, depuis le composant React « Asteroid Belt Planet » de 21st.dev, fourni par l'utilisateur. La planète est cuite une fois en texture, puis la boucle s'arrête quand l'onglet est caché. Avec « réduire les animations », elle reste une image fixe.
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
| `plugin.js` | code du plugin (tableau de bord, vue Planète, lecture et écriture du planning) |
| `planet.js` | scène three.js de la planète et de la ceinture |
| `styles.css` | mise en page du tableau de bord |
| `manifest.json` | fiche du plugin pour Obsidian |
| `sillage.css` | thème pour tout Obsidian |
| `licences/` | licences des deux polices et de three.js |
| `package.json`, `build.mjs` | assemblent `main.js` avec esbuild (plugin + planète + three.js) |
| `install.py` | copie le tout dans un coffre, Obsidian fermé, après une sauvegarde `.obsidian-avant-axon` |

## Installer

```bash
npm ci --ignore-scripts
```

```bash
node build.mjs main.js
```

```bash
python3 install.py "/chemin/du/coffre" .
```

Ensuite, dans Obsidian : Réglages, Plugins communautaires, puis activer les plugins communautaires (une seule fois). Le tableau de bord Sillage s'ouvre de lui-même. Ensuite, la commande « Ouvrir Sillage » le rouvre, et « Ouvrir la planète » ouvre la Planète.

## Revenir en arrière

- Thème : Réglages, Apparence, Extraits CSS, couper `sillage` (et rallumer `galaxie` pour retrouver la galaxie blanche).
- Accueil : Réglages, Plugins communautaires, couper Sillage.
- Tout d'un coup : remplacer `.obsidian` par `.obsidian-avant-axon`, Obsidian fermé.
