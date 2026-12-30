"""Tests sans aucun vrai appel : un faux serveur Bland tourne en local."""
import contextlib
import io
import json
import os
import threading
import unittest
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest import mock

import appel

ID = "abcdef12-3456"
JOUR, NUIT = datetime(2026, 1, 5, 14), datetime(2026, 1, 5, 23)
TOURS = [{"user": "assistant", "text": "Salut, c'est Claude."}, {"user": "user", "text": "Trente secondes, à 19 h."}]


class Faux(BaseHTTPRequestHandler):
    recu, reponses = [], []

    def _traite(self):
        n = int(self.headers.get("Content-Length") or 0)
        Faux.recu.append((self.command, self.path, self.headers.get("Authorization"), json.loads(self.rfile.read(n)) if n else None))
        code, corps = Faux.reponses.pop(0)
        self.send_response(code)
        self.end_headers()
        self.wfile.write(json.dumps(corps).encode())

    do_GET = do_POST = _traite

    def log_message(self, *a):
        pass


class Appel(unittest.TestCase):
    def setUp(self):
        self.srv = HTTPServer(("127.0.0.1", 0), Faux)
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        Faux.recu, Faux.reponses = [], []
        env = {"BM_APPEL_NUMERO": "06 12 34 56 78", "BLAND_API_KEY": "test", "no_proxy": "127.0.0.1"}
        for p in (mock.patch.dict(os.environ, env), mock.patch.object(appel, "PAUSE_S", 0),
                  mock.patch.object(appel, "API", f"http://127.0.0.1:{self.srv.server_port}/v1"),
                  contextlib.redirect_stderr(io.StringIO())):
            p.__enter__()
            self.addCleanup(p.__exit__, None, None, None)
        self.addCleanup(self.srv.server_close)
        self.addCleanup(self.srv.shutdown)

    def lance(self, *suite, **k):
        Faux.reponses = [(200, {"status": "success", "call_id": ID}), *suite]
        return appel.appeler("La vidéo est montée", ["30 ou 40 secondes ?"], maintenant=JOUR, **k)

    def test_appel_complet(self):
        r = self.lance((200, {"completed": False}), (200, {"completed": True, "answered_by": "human", "transcripts": TOURS}))
        self.assertEqual((r["statut"], r["transcription"][1]["texte"]), ("repondu", "Trente secondes, à 19 h."))
        methode, chemin, cle, corps = Faux.recu[0]
        self.assertEqual((methode, chemin, cle), ("POST", "/v1/calls", "Bearer test"))
        self.assertEqual((corps["phone_number"], corps["language"], corps["max_duration"]), ("+33612345678", "fr", 4))
        self.assertIn("30 ou 40 secondes ?", corps["task"])
        self.assertEqual([x[0] for x in Faux.recu], ["POST", "GET", "GET"])

    def test_messagerie_n_est_pas_une_reponse(self):
        r = self.lance((200, {"completed": True, "answered_by": "voicemail", "transcripts": TOURS}))
        self.assertEqual((r["statut"], appel.CODES[r["statut"]]), ("messagerie", 3))

    def test_silence_n_est_pas_une_reponse(self):
        for par in ("human", "no-answer", None):
            self.assertEqual(self.lance((200, {"completed": True, "answered_by": par, "transcripts": TOURS[:1]}))["statut"], "pas_de_reponse")

    def test_decroche_inconnu_a_verifier(self):
        self.assertEqual(self.lance((200, {"completed": True, "answered_by": "unknown", "transcripts": TOURS}))["statut"], "a_verifier")

    def test_coupure_pendant_le_suivi_ne_rappelle_pas(self):
        r = self.lance((502, {}), (502, {}), (200, {"completed": True, "answered_by": "human", "transcripts": TOURS}))
        self.assertEqual(r["statut"], "repondu")
        self.assertEqual([x[0] for x in Faux.recu].count("POST"), 1)

    def test_erreur_au_lancement_sans_relance(self):
        Faux.reponses = [(500, {"message": "panne"})]
        with self.assertRaisesRegex(appel.Erreur, "HTTP 500"):
            appel.appeler("x", ["y ?"], maintenant=JOUR)
        self.assertEqual(len(Faux.recu), 1)

    def test_pas_d_appel_la_nuit(self):
        with self.assertRaisesRegex(appel.Erreur, "pas d'appel"):
            appel.appeler("x", ["y ?"], maintenant=NUIT)
        self.assertEqual(Faux.recu, [])

    def test_a_blanc_masque_le_numero(self):
        r = appel.appeler("x", ["y ?"], a_blanc=True)
        self.assertNotIn("612345678", json.dumps(r))
        self.assertEqual(Faux.recu, [])

    def test_numeros(self):
        for brut, attendu in (("+33 6 12 34 56 78", "+33612345678"), ("01.23.45.67.89", "+33123456789")):
            with mock.patch.dict(os.environ, BM_APPEL_NUMERO=brut):
                self.assertEqual(appel.numero(), attendu)
        for brut in ("", "123", "bonjour", "+33612"):
            with mock.patch.dict(os.environ, BM_APPEL_NUMERO=brut), self.assertRaises(appel.Erreur):
                appel.numero()

    def test_aucune_option_pour_un_autre_numero(self):
        with self.assertRaises(SystemExit):
            appel.main(["appeler", "--sujet", "x", "--question", "y", "--numero", "+33600000000"])


if __name__ == "__main__":
    unittest.main()
