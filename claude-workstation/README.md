# Claude Workstation

Écran d'accueil pour un PC Windows 11 de développement centré sur Claude Code.
Noir graphite, blanc cassé, orange discret. Il s'ouvre en plein écran quand on le souhaite, sans remplacer ni bloquer l'Explorateur, et **rien ne tourne quand il est fermé**.

![Accueil](docs/accueil.png)

## Ce qu'il fait

- **Claude Code**, **VS Code** et **Terminal** en un clic (ou touche `C`, `V`, `T`), dans le projet choisi ou dans `Projets`.
- **Nouveau projet** (`N`) : dossier vide avec Git, Next.js, Next.js + Supabase, React + Vite, thème Shopify, ou clonage d'un dépôt. Les installations se font dans un terminal visible.
- **Projets récents** : les dossiers de `%USERPROFILE%\Projets`, du plus récent au plus ancien, avec la branche Git, la pile détectée (Next.js, React, TypeScript, Tailwind, Supabase, Shopify) et la présence d'un `CLAUDE.md`. Survol d'une ligne : Claude Code, VS Code, dossier, `npm run dev` (dans un terminal visible, qu'on ferme pour l'arrêter).
- **Dossiers de travail** : Projets, Bureau, Documents, Téléchargements (Explorateur, Claude Code ou terminal ici).
- **État du PC** dans la barre du haut : processeur (courbe), mémoire (avec les programmes les plus gourmands), espace libre, batterie.
- **Raccourcis** de développement : localhost:3000, GitHub, Vercel, Supabase, Shopify Partners, Claude, documentations.
- En pied de page : Claude Code, VS Code, Git, Node.js et Windows Terminal, installés ou non, avec leur version.

## Pourquoi une page locale, et pas Electron ni Tauri

| | Page locale + petit pont PowerShell (choisi) | Tauri | Electron |
|---|---|---|---|
| Installation | Copier des fichiers, aucun droit administrateur | Rust + outils de compilation Visual Studio (plusieurs Go) ou exécutable non signé à faire accepter par SmartScreen et Intune | Exécutable de 150 Mo et plus |
| Mémoire quand c'est ouvert | Fenêtre Edge (souvent déjà lancé) + ~60 Mo pour le pont | WebView2 (le même moteur qu'Edge) + le programme | Chromium complet embarqué, 200 Mo et plus |
| Quand c'est fermé | **Rien** : le pont s'arrête seul | Rien | Rien |
| Mises à jour | Remplacer les fichiers | Recompiler | Recompiler |

Sur un PC à 2 cœurs et moins de 6 Go utilisables, la page locale coûte le moins et s'installe sans toucher au système. Tauri n'apporterait pas de gain de mémoire (même moteur WebView2) et demanderait une chaîne de compilation lourde.

## Ce qui tourne, et quand

1. Le raccourci lance `powershell.exe` (Windows PowerShell 5.1, déjà présent) avec `server.ps1`, fenêtre masquée.
2. Le pont écoute **uniquement sur 127.0.0.1** et ouvre la page dans une fenêtre Edge en mode application (sans barre d'adresse), agrandie.
3. La page interroge l'état du PC toutes les 3 secondes **seulement quand elle est visible** ; réduite, elle envoie un signal de vie toutes les 30 secondes.
4. Quand on ferme la fenêtre (ou le bouton marche/arrêt), le pont s'arrête dans les 6 secondes. Si la fenêtre disparaît sans prévenir, il s'arrête au bout de 2 min 30.

Le détail mémoire indique la mémoire utilisée par le pont lui-même. Le journal `%LOCALAPPDATA%\ClaudeWorkstation\workstation.log` (remis à zéro à chaque lancement) liste le démarrage, les actions et l'arrêt.

## Installer

Avec une copie de ce dossier sur le PC (par `git clone` ou en téléchargeant l'archive de la branche), dans PowerShell :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\claude-workstation\install.ps1
```

Options :

- `-Start` : ouvre l'accueil à la fin de l'installation.
- `-AtLogon` : ouvre aussi l'accueil à chaque ouverture de session (désactivé par défaut).
- `-NoDesktopShortcut` : pas de raccourci sur le Bureau.

L'installation :

- copie l'application dans `%LOCALAPPDATA%\ClaudeWorkstation\app` ;
- crée `%USERPROFILE%\Projets` s'il n'existe pas (hors OneDrive, pour que `node_modules` ne soit jamais synchronisé) ;
- crée le raccourci **Claude Workstation** dans le menu Démarrer (touches **Ctrl+Alt+Maj+W**) et sur le Bureau ;
- note ce qu'elle a créé dans `%LOCALAPPDATA%\ClaudeWorkstation\installation.txt`.

Elle n'écrit rien dans le registre, ne crée ni service ni tâche planifiée, et n'a pas besoin de droits administrateur.

`-ExecutionPolicy Bypass` ne vaut que pour ce lancement. Si l'établissement impose une stratégie d'exécution par GPO ou Intune, elle reste prioritaire et l'installation s'arrête sans rien modifier. Même chose si PowerShell est en mode de langage restreint.

## Utiliser

| Touche | Action |
|---|---|
| `C` | Claude Code dans la cible |
| `V` | VS Code sur la cible |
| `T` | Terminal dans la cible |
| `N` | Nouveau projet |
| `/` | Rechercher un projet |
| `↑` `↓` | Parcourir les projets |
| `F` | Plein écran (remplace visuellement le bureau ; `Échap` pour sortir) |
| `R` | Actualiser |
| `Échap` | Revenir à la cible Projets |

La **cible** est le projet sélectionné (clic sur une ligne) ; par défaut, c'est le dossier Projets. Double-clic sur un projet : Claude Code s'ouvre dedans.

Claude Code et les commandes de création s'ouvrent dans Windows Terminal (un nouvel onglet), ou dans l'invite de commandes s'il n'est pas installé.

## Réglages

`%LOCALAPPDATA%\ClaudeWorkstation\config.json` (créé au premier lancement à partir de `config.default.json`) :

- `projectRoots` : dossiers qui contiennent les projets (le premier reçoit les nouveaux projets) ;
- `projects` : liste facultative de dossiers de projet isolés, rangés ailleurs que dans les dossiers de `projectRoots` (par exemple `"C:\\Users\\moi\\Desktop\\cv"`) ; ils apparaissent dans « Projets récents » sans être déplacés ; un dossier absent est ignoré ;
- `folders` : dossiers de travail (`label`, `path` ; `special:Desktop`, `special:MyDocuments`, `special:Downloads` suivent les dossiers Windows, même redirigés vers OneDrive) ;
- `links` : raccourcis (`label`, `url` en http ou https, `note` facultative) ;
- `browser` : `edge` (par défaut), `chrome` ou `default` ;
- `window` : `maximized` (par défaut), `fullscreen` (ouvre directement en plein écran) ou `normal`.

Les changements sont pris en compte au prochain lancement, ou avec Actualiser (`R`).

## Sécurité

Le pont exécute des programmes sur le PC ; il est donc fermé à tout ce qui ne vient pas de sa propre fenêtre :

- écoute sur 127.0.0.1 seulement, jamais sur le réseau ;
- jeton aléatoire de 256 bits créé à chaque lancement, exigé dans un en-tête par chaque appel ;
- en-tête `Host` vérifié (protection contre le DNS rebinding), origine vérifiée, aucune autorisation CORS : une page web ouverte dans le navigateur ne peut rien déclencher ;
- liste fermée d'actions ; la page n'envoie jamais de chemin ni de commande, seulement l'identifiant d'un projet ou d'un dossier que le pont a lui-même listé ;
- noms de projets limités à `A-Z a-z 0-9 . _ -`, adresses de dépôt limitées à `https://` sans caractère spécial : rien ne peut s'injecter dans une ligne de commande ;
- page servie avec une politique de sécurité du contenu stricte : aucun script externe, aucune requête hors de 127.0.0.1, aucune police téléchargée.

## Désinstaller

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:LOCALAPPDATA\ClaudeWorkstation\app\uninstall.ps1"
```

Retire les raccourcis et l'application. Garde les réglages (ajoutez `-RemoveSettings` pour les retirer). Ne touche jamais au dossier Projets.

## Fichiers

| Fichier | Rôle |
|---|---|
| `server.ps1` | Pont local (Windows PowerShell 5.1, ASCII) |
| `web/index.html`, `web/app.css`, `web/app.js`, `web/icon.svg` | Interface, sans dépendance |
| `config.default.json` | Réglages par défaut |
| `claude-workstation.ico` | Icône des raccourcis |
| `install.ps1`, `uninstall.ps1` | Installation et retrait |
| `tests/smoke.mjs` | Tests de sécurité de l'API et de l'interface |

## Tester

Le pont tourne aussi avec PowerShell 7 hors de Windows, en mode démonstration (aucune action n'est exécutée, elles sont seulement journalisées) :

```bash
pwsh -NoProfile -File server.ps1 -Demo -NoBrowser -Port 47821 -DataDir /tmp/cw-test
node tests/smoke.mjs "http://127.0.0.1:47821/?t=<jeton affiché>" /tmp/captures
```

Les tests vérifient les refus (sans jeton, mauvais jeton, `Host` ou origine étrangers, requête cross-site, pré-vol CORS, fichiers hors liste, chemins encodés, identifiants, actions, noms et adresses invalides, corps sans longueur), puis l'interface dans Chromium à 1366×728, 1280×640 et 390×800 : pas de débordement, pas de défilement de page sur un portable, sélection, création de projet, validation des champs, détail mémoire, recherche, console sans erreur.
