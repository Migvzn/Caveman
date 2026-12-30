---
name: appel-decision
description: Appelle l'utilisateur au téléphone (via Bland) quand une décision bloque le travail pour BM Conciergerie, puis reprend avec sa réponse. À utiliser quand l'utilisateur a demandé à être appelé, dit « appelle-moi », « tu m'appelles quand c'est prêt », ou quand une vidéo BM Conciergerie est montée et qu'il manque sa durée ou son heure de publication.
---

# Appeler pour une décision

## Quand appeler
- L'utilisateur a demandé à être appelé pour ce travail, **et** la décision bloque la suite.
- Fais d'abord tout ce qui ne dépend pas de sa réponse, puis regroupe tes questions : un seul appel, 4 questions au plus.
- S'il est en train d'écrire dans la session, pose la question ici, sans appeler.

## Comment
```bash
python3 bm-appel/appel.py appeler \
  --sujet "La vidéo BM Conciergerie est montée." \
  --question "Tu la veux en trente ou en quarante secondes ?" \
  --question "Je la publie quel jour, et à quelle heure ?" \
  --question "Je la programme sur Instagram, TikTok et YouTube ?"
```
Lance la commande en arrière-plan : elle attend la fin de l'appel (7 minutes au plus). `--a-blanc` montre la requête sans appeler.

Le `--sujet` est envoyé à Bland : n'y mets ni mot de passe, ni code d'accès, ni adresse de logement, ni nom de voyageur.

## Lire le résultat
| `statut` | Que faire |
|---|---|
| `repondu` | Lire `transcription`, garder ce qui a été confirmé dans le récapitulatif final. |
| `a_verifier` | Bland ne sait pas qui a décroché. Relire : si c'est un répondeur, ce n'est pas une réponse. |
| `messagerie`, `pas_de_reponse` | Rappeler une seule fois, 15 minutes plus tard au moins. Ensuite, poser la question dans la session. |
| `en_cours` | `appel.py suivre <call_id>`. Ne pas relancer d'appel. |
| `echec` | Dire l'erreur telle quelle. Ne pas relancer si un `call_id` existe. |

## Règles
- Un silence, un répondeur ou une réponse floue ne vaut jamais un oui.
- Ne programme une publication que si l'appel contient un oui clair, le jour, l'heure et les réseaux. Écris ensuite dans la session ce que tu as compris et ce que tu as programmé.
- Un paiement, une suppression ou un message à un client ne se décide pas par téléphone : demande confirmation dans la session.
- N'appelle jamais un autre numéro que `BM_APPEL_NUMERO`. N'écris jamais ce numéro dans le dépôt, qui est public.
