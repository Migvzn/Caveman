# Mig

Mon tableau de bord perso pour iPhone : une web app (PWA) installée sur l'écran d'accueil, qui lit et écrit mon coffre Obsidian.

## Comment ça marche

- Le coffre Obsidian du Mac est poussé dans un dépôt GitHub **privé** (`coffre-obsidian`) par le plugin Obsidian Git.
- L'app lit et écrit ce dépôt avec l'API GitHub et un jeton « fine-grained » limité à ce dépôt, gardé sur l'iPhone (Réglages de l'app).
- Chaque action de l'app (cocher, ajouter une tâche, une note) est un commit : tout s'annule dans l'historique Git.
- Sans jeton, l'app montre des données d'exemple.

Conventions lues (les mêmes que l'accueil Sillage dans Obsidian) :

| Quoi | Où |
| --- | --- |
| Planning | `05 Pilotage/Planning.md`, une section `## AAAA-MM-JJ → AAAA-MM-JJ` par semaine, des tâches `- [ ] … — [[Projet]]` |
| Projets | notes de `01 Projets/` avec `type: projet`, `statut`, `prochaine_etape` |
| Journal | `50 Journal/AAAA-MM-JJ.md` (la série = jours d'affilée avec une note) |
| Notes rapides | `00 Boîte de réception/` |

Le top 3 du jour est choisi le matin parmi les tâches de la semaine (⭐, 🔥, `!!`, `#top` ou `#prio` passent devant), puis gardé toute la journée.

## Jeton GitHub

github.com › Settings › Developer settings › Fine-grained tokens › Generate new token :
- Repository access : *Only select repositories* › `coffre-obsidian`
- Permissions › Repository › **Contents : Read and write**

Puis dans l'app : Réglages › Jeton › Connecter mon coffre.

## Développer

```sh
npm install
npm run dev      # http://localhost:5173
npm test         # lecture du planning, des projets, top 3, série
npm run build    # dist/ (avec service worker)
```

## Déployer sur Vercel

Nouveau projet Vercel › Import du dépôt › **Root Directory : `mig-app`** (Vercel reconnaît Vite tout seul).
