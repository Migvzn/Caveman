# Claude t'appelle

Quand Claude a besoin d'une décision pour BM Conciergerie, il te téléphone, pose ses questions en français, répète ce qu'il a compris et reprend le travail avec ta réponse.

## À régler une fois
1. **Un compte Bland** (service d'appels) et sa clé d'accès. La clé s'enregistre dans les secrets réseau de l'environnement pour `api.bland.ai`, jamais dans ce dépôt.
2. **Ton numéro**, dans la variable d'environnement `BM_APPEL_NUMERO`, au format `+33612345678`.
3. Facultatif : `BM_APPEL_VOIX`, l'identifiant d'une voix (`python3 bm-appel/appel.py voix` en donne la liste).

## Garde-fous
- Un seul numéro peut être appelé : celui de `BM_APPEL_NUMERO`.
- Aucun appel avant 9 h ni après 20 h, heure de Paris.
- 4 minutes au maximum, pas d'enregistrement audio demandé, raccroche sur un répondeur.
- Un silence ou un répondeur n'est jamais pris pour un oui.

## Vérifier
`cd bm-appel && python3 -m unittest` : aucun vrai appel, un faux serveur répond à la place de Bland.
