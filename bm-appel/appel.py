#!/usr/bin/env python3
"""Claude appelle au téléphone quand il a besoin d'une décision (service : Bland).

  appel.py appeler --sujet "La vidéo est montée" --question "30 ou 40 secondes ?" --question "À quelle heure ?"
  appel.py suivre <call_id>     reprendre l'attente d'un appel déjà lancé
  appel.py voix                 lister les voix du compte Bland

Le seul numéro appelable est celui de la variable BM_APPEL_NUMERO : il n'y a
volontairement aucune option pour en donner un autre. Aucune dépendance.
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

API = "https://api.bland.ai/v1"
DUREE_MAX_MIN = 4          # plafond de l'appel, donc de son coût
ATTENTE_MAX_S = 7 * 60     # sonnerie + appel + mise à jour chez Bland
PAUSE_S = 5
HEURES = (9, 20)           # de 9 h à 20 h, heure de Paris

CODES = {"repondu": 0, "a_verifier": 0, "messagerie": 3, "pas_de_reponse": 3, "en_cours": 4, "echec": 1}


class Erreur(Exception):
    pass


def numero():
    brut = os.environ.get("BM_APPEL_NUMERO", "")
    n = re.sub(r"[\s.\-()]", "", brut)
    if re.fullmatch(r"0[1-9]\d{8}", n):
        n = "+33" + n[1:]
    if not re.fullmatch(r"\+[1-9]\d{7,14}", n):
        raise Erreur("BM_APPEL_NUMERO est absent ou mal écrit (attendu : +33612345678).")
    return n


def masque(n):
    return n[:4] + "•" * (len(n) - 6) + n[-2:]


def requete(methode, chemin, corps=None):
    # Dans une session cloud, le proxy remplace cette valeur par la vraie clé.
    cle = os.environ.get("BLAND_API_KEY") or "cle-ajoutee-par-le-proxy"
    req = urllib.request.Request(
        API + chemin,
        method=methode,
        data=json.dumps(corps).encode() if corps is not None else None,
        headers={
            "Authorization": "Bearer " + cle,
            "Content-Type": "application/json",
            "User-Agent": "python-client/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:400]
        if e.code in (401, 403):
            raise Erreur(f"Bland refuse la clé (HTTP {e.code}) : {detail}")
        raise Erreur(f"Bland répond HTTP {e.code} : {detail}")
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
        raise Erreur(f"Bland est injoignable : {e}")


def consigne(sujet, questions):
    liste = "\n".join(f"{i}. {q}" for i, q in enumerate(questions, 1))
    return f"""Tu es Claude, l'assistant IA de BM Conciergerie. Tu appelles la personne pour qui tu travailles, \
parce que tu as besoin de sa décision pour continuer. Tu parles uniquement français, tu tutoies, ton chaleureux et direct.

Où tu en es : {sujet}

Questions à poser, une seule à la fois, dans cet ordre :
{liste}

Règles :
- Phrases courtes. L'appel dure une minute environ.
- Demande d'abord si tu déranges. Si oui, dis que tu attendras sa réponse dans l'application et raccroche.
- Si une réponse est floue, fais-la préciser une fois. Pour une heure, obtiens le jour et l'heure exacts.
- N'invente rien et ne promets rien. Si on te pose une question dont tu n'as pas la réponse, dis que tu répondras dans l'application.
- Ne demande jamais de mot de passe, de code ni de coordonnées bancaires.
- À la fin, répète toutes les décisions en une phrase, demande « C'est bien ça ? », attends la réponse, remercie et raccroche."""


def demande(sujet, questions):
    corps = {
        "phone_number": numero(),
        "task": consigne(sujet, questions),
        "first_sentence": "Salut, c'est Claude. Je te dérange ?",
        "language": "fr",
        "wait_for_greeting": True,
        "max_duration": DUREE_MAX_MIN,
        "record": False,
        "voicemail": {"action": "hangup"},
    }
    if os.environ.get("BM_APPEL_VOIX"):
        corps["voice"] = os.environ["BM_APPEL_VOIX"]
    return corps


def bilan(d):
    tours = [t for t in d.get("transcripts") or [] if (t.get("text") or "").strip()]
    a_parle = any(t.get("user") in ("user", "human") for t in tours)
    par = (d.get("answered_by") or "").lower()
    if not d.get("completed"):
        statut = "en_cours"
    elif par == "voicemail":
        statut = "messagerie"
    elif par == "human" and a_parle:
        statut = "repondu"
    elif d.get("error_message"):
        statut = "echec"
    elif a_parle:
        statut = "a_verifier"   # Bland ne sait pas qui a décroché : relire la transcription
    else:
        statut = "pas_de_reponse"
    return {
        "statut": statut,
        "call_id": d.get("call_id"),
        "decroche_par": d.get("answered_by"),
        "duree_min": d.get("call_length"),
        "erreur": d.get("error_message"),
        "resume": d.get("summary"),
        "transcription": [{"qui": t.get("user"), "texte": t["text"].strip()} for t in tours],
    }


def suivre(call_id):
    if not re.fullmatch(r"[\w-]{8,64}", call_id):
        raise Erreur("Identifiant d'appel invalide.")
    fin, rates = time.monotonic() + ATTENTE_MAX_S, 0
    while True:
        try:
            d, rates = requete("GET", f"/calls/{call_id}"), 0
        except Erreur as e:
            rates += 1
            if rates >= 4 or "refuse la clé" in str(e):
                raise Erreur(f"{e} — l'appel {call_id} est lancé : reprendre avec « suivre {call_id} », ne pas rappeler.")
            d = {"call_id": call_id}
        if d.get("completed") or time.monotonic() > fin:
            return bilan({"call_id": call_id, **d})
        time.sleep(PAUSE_S)


def appeler(sujet, questions, a_blanc=False, urgent=False, maintenant=None):
    corps = demande(sujet, questions)
    if a_blanc:
        return {"statut": "a_blanc", "requete": {**corps, "phone_number": masque(corps["phone_number"])}}
    h = (maintenant or datetime.now(ZoneInfo("Europe/Paris"))).hour
    if not (HEURES[0] <= h < HEURES[1]) and not urgent:
        raise Erreur(f"Il est {h} h à Paris : pas d'appel avant {HEURES[0]} h ni après {HEURES[1]} h (--urgent si la personne l'a demandé).")
    # Jamais relancé automatiquement : un délai dépassé ici peut cacher un appel déjà parti.
    r = requete("POST", "/calls", corps)
    if not r.get("call_id"):
        raise Erreur(f"Bland n'a pas lancé l'appel : {json.dumps(r, ensure_ascii=False)[:400]}")
    print(f"Appel lancé vers {masque(corps['phone_number'])} ({r['call_id']})", file=sys.stderr, flush=True)
    return suivre(r["call_id"])


def voix():
    r = requete("GET", "/voices")
    champs = ("id", "name", "description", "tags")
    return {"statut": "voix", "voix": [{k: v.get(k) for k in champs} for v in r.get("voices", [])]}


def main(argv=None):
    p = argparse.ArgumentParser(description="Claude appelle au téléphone pour obtenir une décision.")
    s = p.add_subparsers(dest="action", required=True)
    a = s.add_parser("appeler")
    a.add_argument("--sujet", required=True, help="où en est le travail, en une ou deux phrases")
    a.add_argument("--question", required=True, action="append", help="à répéter, 4 au maximum")
    a.add_argument("--a-blanc", action="store_true", help="montre la requête sans appeler")
    a.add_argument("--urgent", action="store_true", help="autorise un appel hors des heures normales")
    s.add_parser("suivre").add_argument("call_id")
    s.add_parser("voix")
    o = p.parse_args(argv)
    try:
        if o.action == "appeler":
            if len(o.question) > 4:
                raise Erreur("4 questions au maximum par appel.")
            r = appeler(o.sujet, o.question, o.a_blanc, o.urgent)
        else:
            r = suivre(o.call_id) if o.action == "suivre" else voix()
    except Erreur as e:
        r = {"statut": "echec", "erreur": str(e)}
    print(json.dumps(r, ensure_ascii=False, indent=2))
    return CODES.get(r["statut"], 0)


if __name__ == "__main__":
    sys.exit(main())
