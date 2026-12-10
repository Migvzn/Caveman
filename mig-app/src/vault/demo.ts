import { addDays, mondayOf, today } from '../lib/dates';
import { parseProject } from './parse';
import type { NoteRef, Snapshot } from './types';

/* Données d'exemple, montrées tant que le coffre n'est pas branché. Rien de personnel. */

function planning(day: string) {
  const mon = mondayOf(day);
  const w = (k: number) => addDays(mon, 7 * k);
  const head = (k: number) => `## ${w(k)} → ${addDays(w(k), 6)}`;
  const past = (k: number, done: number, open: number) =>
    [head(k), ...Array.from({ length: done }, (_, i) => `- [x] Tâche faite ${i + 1} — [[Atlas]]`), ...Array.from({ length: open }, (_, i) => `- [ ] Tâche restée ouverte ${i + 1}`)].join('\n');
  return [
    '# Planning',
    '',
    past(-5, 9, 2),
    '',
    past(-4, 12, 1),
    '',
    past(-3, 7, 4),
    '',
    past(-2, 11, 2),
    '',
    past(-1, 13, 1),
    '',
    `${head(0)} · Lancement`,
    '- [x] Envoyer le devis — [[Atlas]]',
    '- [ ] ⭐ Finir la maquette de la page d’accueil à 10h — [[Atlas]]',
    '- [x] Répondre aux messages clients — [[Boutique]]',
    '- [ ] Préparer les photos produits 14h30 — [[Boutique]]',
    '- [ ] Séance de sport 19h',
    '- [x] Faire les comptes du mois',
    '- [ ] Relire le contrat — [[Atlas]]',
    '- [ ] Commander les emballages — [[Boutique]]',
    '',
    head(1),
    '- [ ] Mettre en ligne la nouvelle collection — [[Boutique]]',
    '- [ ] Point d’étape avec le client — [[Atlas]]',
    '',
  ].join('\n');
}

const PROJETS: Record<string, string> = {
  '01 Projets/Atlas/Atlas.md': `---
type: projet
statut: actif
domaine: Site web
prochaine_etape: Valider la maquette avec le client
derniere_activite: ${today()}
---
# Atlas

- [x] Brief
- [x] Arborescence
- [ ] Maquette
- [ ] Développement
`,
  '01 Projets/Boutique/Boutique.md': `---
type: projet
statut: actif
domaine: E-commerce
prochaine_etape: Photographier la collection
derniere_activite: ${addDays(today(), -1)}
---
# Boutique

- [x] Choix des produits
- [ ] Photos
- [ ] Fiches produits
`,
};

export const DEMO_NOTES: Record<string, string> = {
  '00 Boîte de réception/Idée de logo.md': 'Un monogramme simple, deux lettres croisées.\n\n- [ ] Faire 3 croquis\n',
  '00 Boîte de réception/Livres à lire.md': '# Livres\n\n- Deep Work\n- Atomic Habits\n',
};

export function demoSnapshot(): Snapshot {
  const day = today();
  const journal: NoteRef[] = [0, 1, 2, 3, 5, 6, 9]
    .map((k) => addDays(day, -k))
    .map((d) => ({ path: `50 Journal/${d}.md`, name: d, sha: '' }));
  for (const j of journal) DEMO_NOTES[j.path] = `# ${j.name}\n\nUne journée d’exemple.\n`;
  Object.assign(DEMO_NOTES, PROJETS);
  return {
    source: 'demo',
    planning: { text: planning(day), sha: null },
    projects: Object.entries(PROJETS).map(([p, t]) => parseProject(p, t)!).filter(Boolean),
    journal,
    inbox: Object.keys(DEMO_NOTES)
      .filter((p) => p.startsWith('00 '))
      .map((p) => ({ path: p, name: p.split('/').pop()!.replace(/\.md$/, ''), sha: '' })),
    loadedAt: Date.now(),
  };
}

export function demoProjectText(path: string) {
  return PROJETS[path];
}
