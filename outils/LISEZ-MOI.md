# Outils Claude Code — zéro frais

## Plugins du projet (déjà activés dans `.claude/settings.json`)

| Plugin | Rôle | Coût |
|---|---|---|
| Ponytail | pousse Claude à écrire le minimum de code | gratuit, tout reste sur ta machine (webhook laissé vide) |
| Graphify | carte des fichiers du projet pour relire moins | gratuit : `GRAPHIFY_BACKEND=none` interdit toute API payante (Gemini, OpenAI…) |

## Agents du projet (`.claude/agents/`, tournent sur Sonnet, moins cher qu'Opus)

`code-reviewer`, `security-auditor`, `test-engineer`, `accessibility-auditor`, `web-performance-auditor`, repris d'Agent Skills (licence MIT). Le plugin complet a été retiré : ses 36 compétences coûtaient ~4 200 tokens à chaque session, les agents seuls ~350.
Les agents bon marché de frugal (scout, extractor, mechanic, builder) restent disponibles.

Créer la carte Graphify : tape `/graphify .` dans Claude Code.

## OmniRoute gratuit (sur ton ordinateur)

Prérequis : Node.js 24 LTS (nodejs.org).

```
node outils/omniroute-gratuit.mjs          # installe et verrouille en zéro coût
node outils/omniroute-gratuit.mjs lancer   # Claude Code sur le modèle gratuit, quand ta limite tombe
node outils/omniroute-gratuit.mjs verifier # liste les modèles autorisés
```

Ce que le script impose :
- serveur visible uniquement depuis ta machine (127.0.0.1) ;
- mode « zéro coût strict » : seuls les modèles qui ne peuvent pas facturer passent ;
- modèles payants cachés, fournisseurs aux conditions d'utilisation douteuses exclus.

Aujourd'hui, ça laisse **un seul modèle** : Qwen 3.8 27B, anonyme et sans compte (uncloseai). Il est bien moins fort que Claude : c'est un dépannage, pas un remplaçant.

À ne **jamais** ajouter dans OmniRoute :
- ton compte Claude : Anthropic le facture alors en « usage supplémentaire » payant ;
- ton compte ChatGPT, une clé API payante, une carte bancaire.

Le modèle anonyme est servi par un tiers : n'y envoie pas de secrets (mots de passe, clés, données clients).
