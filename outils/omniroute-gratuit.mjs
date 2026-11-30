#!/usr/bin/env node
// OmniRoute en mode 100 % gratuit, pour ton ordinateur (Windows, macOS, Linux).
//
//   node outils/omniroute-gratuit.mjs            installe et verrouille OmniRoute (zéro coût)
//   node outils/omniroute-gratuit.mjs lancer     ouvre Claude Code sur les modèles gratuits
//   node outils/omniroute-gratuit.mjs verifier   affiche les modèles qu'OmniRoute a le droit d'utiliser
//
// Garanties posées par ce script :
//   - le serveur n'écoute que sur ta machine (127.0.0.1), pas sur le Wi-Fi ;
//   - mode « zéro coût strict » : seuls les modèles gratuits qui ne peuvent pas facturer passent ;
//   - modèles payants cachés, fournisseurs aux conditions d'utilisation douteuses exclus ;
//   - aucun abonnement (Claude, ChatGPT) ni clé payante n'est connecté.

import { spawnSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";

const BASE = "http://127.0.0.1:20128";
const WIN = process.platform === "win32";
const REGLAGES = { freeAccessPolicy: "strict", hidePaidModels: true, excludeTosAvoid: true };

const stop = (msg) => { console.error(`\n✖ ${msg}`); process.exit(1); };
const run = (cmd, args, quiet = false) =>
  spawnSync(cmd, args, { stdio: quiet ? "pipe" : "inherit", shell: WIN, encoding: "utf8" });

function dossierDonnees() {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  const ancien = join(homedir(), ".omniroute");
  if (existsSync(ancien) && statSync(ancien).isDirectory()) return ancien;
  if (WIN) return join(process.env.APPDATA || join(homedir(), "AppData", "Roaming"), "omniroute");
  return process.env.XDG_CONFIG_HOME ? join(process.env.XDG_CONFIG_HOME, "omniroute") : ancien;
}

function ecrireEnv(dossier, cle, valeur) {
  mkdirSync(dossier, { recursive: true });
  const f = join(dossier, ".env");
  const lignes = existsSync(f) ? readFileSync(f, "utf8").split(/\r?\n/) : [];
  const i = lignes.findIndex((l) => l.startsWith(`${cle}=`));
  if (i >= 0) lignes[i] = `${cle}=${valeur}`; else lignes.push(`${cle}=${valeur}`);
  writeFileSync(f, lignes.filter((l, n) => l !== "" || n < lignes.length - 1).join("\n") + "\n");
}

async function enLigne() {
  try { return (await fetch(`${BASE}/api/health`)).ok; } catch { return false; }
}

async function demarrer() {
  if (await enLigne()) return;
  console.log("→ Démarrage d'OmniRoute (uniquement sur cette machine)…");
  run("omniroute", ["serve", "--daemon", "--no-open", "--no-tray"]);
  for (let i = 0; i < 60; i++) {
    if (await enLigne()) return;
    await new Promise((r) => setTimeout(r, 2000));
  }
  stop("OmniRoute ne répond pas sur 127.0.0.1:20128. Lance « omniroute doctor » pour voir pourquoi.");
}

async function connexion(motDePasse) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: motDePasse }),
  });
  if (!r.ok) stop(`Connexion au tableau de bord refusée (${r.status}).`);
  return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}

async function verifier(cookie) {
  const r = await fetch(`${BASE}/v1/auto-combo/coding/candidates`, { headers: cookie ? { cookie } : {} });
  const { candidates = [] } = await r.json();
  const ok = candidates.filter((c) => !c.freeAccessExclusion);
  console.log(`\nModèles autorisés (${ok.length}) — tous gratuits :`);
  for (const c of ok) console.log(`  ✔ ${c.provider}  ${c.model}${c.connectionId === "noauth" ? "  (sans compte)" : ""}`);
  for (const c of candidates.filter((c) => c.freeAccessExclusion))
    console.log(`  ✖ ${c.provider}  ${c.model}  bloqué : ${c.freeAccessExclusion}`);
  if (!ok.length) console.log("  (aucun pour l'instant : réessaie dans quelques minutes)");
}

function motDePasseEnregistre(dossier) {
  const f = join(dossier, "mot-de-passe-tableau-de-bord.txt");
  return existsSync(f) ? readFileSync(f, "utf8").trim() : null;
}

async function installer() {
  const [maj, min, patch] = process.versions.node.split(".").map(Number);
  const okNode = (maj === 22 && (min > 22 || (min === 22 && patch >= 2))) || (maj >= 24 && maj < 27);
  if (!okNode) stop(`Node.js ${process.versions.node} trop ancien ou non pris en charge. Installe Node 24 LTS depuis nodejs.org puis relance.`);

  if (run("omniroute", ["--version"], true).status !== 0) {
    console.log("→ Installation d'OmniRoute (gratuit, open source)…");
    if (run("npm", ["install", "-g", "omniroute"]).status !== 0) stop("L'installation npm a échoué.");
  }

  const dossier = dossierDonnees();
  ecrireEnv(dossier, "OMNIROUTE_SERVER_HOST", "127.0.0.1"); // jamais visible depuis le Wi-Fi
  run("omniroute", ["stop"], true);
  await demarrer();

  let mdp = motDePasseEnregistre(dossier);
  if (!mdp) {
    mdp = randomBytes(18).toString("base64url");
    if (run("omniroute", ["setup", "--non-interactive", "--password", mdp], true).status !== 0)
      stop("Impossible de définir le mot de passe du tableau de bord.");
    writeFileSync(join(dossier, "mot-de-passe-tableau-de-bord.txt"), mdp + "\n", { mode: 0o600 });
  }

  const cookie = await connexion(mdp);
  const r = await fetch(`${BASE}/api/settings`, {
    method: "PUT", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(REGLAGES),
  });
  const s = await r.json();
  for (const [k, v] of Object.entries(REGLAGES)) if (s[k] !== v) stop(`Réglage ${k} non appliqué (${s[k]}).`);
  console.log("✔ Mode zéro coût strict activé, modèles payants cachés.");

  await verifier(cookie);
  console.log(`
Tableau de bord : ${BASE}
Mot de passe    : dans ${join(dossier, "mot-de-passe-tableau-de-bord.txt")}

Quand ta limite Claude tombe :  node outils/omniroute-gratuit.mjs lancer
N'ajoute JAMAIS dans OmniRoute : ton compte Claude ou ChatGPT, une clé payante, une carte bancaire.`);
}

async function lancer() {
  if (run("omniroute", ["--version"], true).status !== 0) stop("OmniRoute n'est pas installé : lance d'abord « node outils/omniroute-gratuit.mjs ».");
  await demarrer();
  const p = spawn("omniroute", ["run", "claude", "--base-url", BASE, "--model", "auto/coding", ...process.argv.slice(3)],
    { stdio: "inherit", shell: WIN });
  p.on("exit", (code) => process.exit(code ?? 0));
}

const action = process.argv[2] || "installer";
const actions = { installer, lancer, verifier: async () => {
  await demarrer();
  const mdp = motDePasseEnregistre(dossierDonnees());
  await verifier(mdp ? await connexion(mdp) : "");
} };
if (!actions[action]) stop(`Action inconnue « ${action} ». Choix : ${Object.keys(actions).join(", ")}.`);
await actions[action]();
