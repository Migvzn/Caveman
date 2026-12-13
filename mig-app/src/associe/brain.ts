import { today } from '../lib/dates';
import type { Emotion } from './head';

/* Le cerveau de l'associé.
   Avec le serveur de l'app (/api/chat, Claude) il discute librement.
   Sans serveur (ou sans code d'accès), il déroule tout seul l'entretien de projet : mêmes étapes, questions fixes. */

export const NOM = 'Victor';

export type Phase = 'discussion' | 'interview' | 'brief' | 'lance';
export type Brief = { nom: string; resume: string; domaine: string; objectif: string; etapes: string[]; consignes: string };
export type Reply = { say: string; emotion: Emotion; phase: Phase; question: number; total: number; brief: Brief | null };
export type Turn = { role: 'user' | 'assistant'; text: string };
export type Context = {
  date: string;
  projets: { nom: string; statut: string; prochaine: string; pct: number | null }[];
  taches: string[];
  faites: number;
  total: number;
  retard: number;
};
export type BrainMode = 'claude' | 'demo' | 'code';

const QUESTIONS: { key: string; q: string }[] = [
  { key: 'nom', q: 'Premier point : il s’appelle comment, ce projet ?' },
  { key: 'quoi', q: 'En une phrase, c’est quoi exactement ?' },
  { key: 'qui', q: 'Pour qui ? Et surtout : qui sort la carte bancaire ?' },
  { key: 'probleme', q: 'Quel problème ça règle pour eux, concrètement ?' },
  { key: 'argent', q: 'Comment ça gagne de l’argent, et combien par vente ?' },
  { key: 'existant', q: 'Qu’est-ce qui existe déjà : un site, du code, du contenu, des clients ?' },
  { key: 'livrable', q: 'Quel est le premier livrable concret que tu veux voir tourner ?' },
  { key: 'quand', q: 'Pour quand ? Donne-moi une date, pas « bientôt ».' },
  { key: 'moyens', q: 'Quel budget, et quels outils on utilise ?' },
  { key: 'risque', q: 'Qu’est-ce qui peut faire capoter le projet ?' },
  { key: 'mesure', q: 'À quoi on verra que c’est réussi ? Je veux un chiffre.' },
  { key: 'interdit', q: 'Dernière question : une chose à ne surtout pas faire ?' },
];

const GO = /^(go+|oui|ok|okay|d'accord|vas[- ]?y|lance|c'est parti|parfait|valide|on y va)\b/i;
const START = /(nouveau projet|nouvelle id[ée]e|j'ai une id[ée]e|un projet|lancer|cr[ée]er|monter|ouvrir)/i;

function sentence(s: string) {
  const t = s.replace(/\s+/g, ' ').trim().replace(/[.!?…]+$/, '');
  return t ? t.charAt(0).toLowerCase() + t.slice(1) : '';
}

export function greeting(c: Context): { say: string; emotion: Emotion } {
  const h = new Date().getHours();
  const hello = h < 5 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir';
  const parts = [`${hello}.`];
  if (c.total > 0) {
    const left = c.total - c.faites;
    parts.push(left === 0 ? `Semaine bouclée : ${c.total} tâches sur ${c.total}.` : `Cette semaine : ${c.faites} tâches faites sur ${c.total}.`);
    if (c.taches[0] && left > 0) parts.push(`Priorité du jour : ${sentence(c.taches[0])}.`);
  } else {
    parts.push('Rien de planifié cette semaine.');
  }
  if (c.retard > 0) parts.push(`${c.retard} ${c.retard > 1 ? 'tâches traînent' : 'tâche traîne'} des semaines passées : on tranche ?`);
  const slow = c.projets.find((p) => p.statut === 'actif' && p.pct != null && p.pct < 100);
  if (slow) parts.push(`${slow.nom} est à ${slow.pct} %.`);
  parts.push('Parle-moi d’un projet, je te pose mes questions.');
  return { say: parts.join(' '), emotion: c.retard > 0 ? 'serieux' : 'content' };
}

export function projectNote(b: Brief, turns: Turn[]) {
  const d = today();
  const esc = (s: string) => s.replace(/\r?\n/g, ' ').replace(/"/g, '\\"');
  const steps = b.etapes.filter(Boolean);
  const lines = [
    '---',
    'type: projet',
    'statut: actif',
    `domaine: "${esc(b.domaine)}"`,
    `debut: ${d}`,
    `derniere_activite: ${d}`,
    `prochaine_etape: "${esc(steps[0] ?? '')}"`,
    'cree_par: Mig',
    '---',
    `# ${b.nom}`,
    '',
    b.resume,
    '',
    '## Objectif',
    b.objectif,
    '',
    '## Étapes',
    ...steps.map((s) => `- [ ] ${s}`),
    '',
    '## Brief pour la session Claude Code',
    b.consignes,
    '',
    '## Entretien',
    ...turns.map((t) => (t.role === 'assistant' ? `- **${NOM}** : ${t.text}` : `- **Moi** : ${t.text}`)),
    '',
  ];
  return lines.join('\n');
}

export class Brain {
  history: Turn[] = [];
  mode: BrainMode | null = null;
  phase: Phase = 'discussion';
  /** Tours de l'entretien en cours (pour la fiche) */
  interview: Turn[] = [];
  private step = 0;
  private answers: Record<string, string> = {};
  private brief: Brief | null = null;
  private code: () => string;

  constructor(code: () => string) {
    this.code = code;
  }

  say(text: string) {
    this.history.push({ role: 'assistant', text });
  }

  async send(text: string, ctx: Context): Promise<Reply> {
    const user = text.replace(/\s+/g, ' ').trim();
    this.history.push({ role: 'user', text: user });
    let r: Reply | null = null;
    if (this.mode !== 'demo') r = await this.remote(ctx);
    if (!r) r = this.local(user, ctx);
    if (r.phase === 'interview' || r.phase === 'brief' || this.phase === 'interview' || this.phase === 'brief') {
      if (!this.interview.length || this.interview[this.interview.length - 1].text !== user) this.interview.push({ role: 'user', text: user });
      this.interview.push({ role: 'assistant', text: r.say });
    }
    if (r.phase === 'discussion' && this.phase !== 'discussion') this.interview = [];
    this.phase = r.phase === 'lance' ? 'discussion' : r.phase;
    if (r.brief) this.brief = r.brief;
    if (r.phase === 'lance' && !r.brief) r.brief = this.brief;
    this.history.push({ role: 'assistant', text: r.say });
    return r;
  }

  private async remote(ctx: Context): Promise<Reply | null> {
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mig-code': this.code() },
        body: JSON.stringify({ history: this.history.slice(-40), context: ctx, phase: this.phase }),
      });
      if (res.status === 401) {
        this.mode = 'code';
        return null;
      }
      if (!res.ok) {
        if (this.mode !== 'claude') this.mode = 'demo';
        return null;
      }
      const r = (await res.json()) as Reply;
      if (!r || typeof r.say !== 'string' || !r.say.trim()) return null;
      this.mode = 'claude';
      return { say: r.say, emotion: r.emotion ?? 'neutre', phase: r.phase ?? 'discussion', question: r.question ?? 0, total: r.total ?? 0, brief: r.brief && r.brief.nom ? r.brief : null };
    } catch {
      if (this.mode !== 'claude') this.mode = 'demo';
      return null;
    }
  }

  /** Entretien sans serveur : questions fixes, résumé, « go ». */
  private local(user: string, ctx: Context): Reply {
    const total = QUESTIONS.length;
    const base = { question: 0, total, brief: null as Brief | null };
    if (this.phase === 'discussion') {
      if (START.test(user)) {
        this.step = 0;
        this.answers = {};
        this.brief = null;
        this.interview = [];
        return { ...base, say: `Très bien, on le cadre avant de dépenser une minute dessus. ${total} questions, réponds court. ${QUESTIONS[0].q}`, emotion: 'ecoute', phase: 'interview', question: 1 };
      }
      if (/(quoi faire|aujourd'hui|priorit|programme|planning)/i.test(user)) {
        const list = ctx.taches.slice(0, 3).map(sentence);
        return { ...base, say: list.length ? `Aujourd’hui, dans l’ordre : ${list.join(' ; ')}. Commence par la première.` : 'Rien d’ouvert cette semaine. Dis-moi ce qu’on met au planning.', emotion: 'serieux', phase: 'discussion' };
      }
      return { ...base, say: 'Sans mon serveur, je ne sais mener que l’entretien de projet. Dis « nouveau projet » et je te pose mes questions.', emotion: 'neutre', phase: 'discussion' };
    }
    if (this.phase === 'interview') {
      this.answers[QUESTIONS[this.step].key] = user;
      this.step++;
      if (this.step < total) {
        const ack = ['Noté.', 'Clair.', 'D’accord.', 'Bien.'][this.step % 4];
        return { ...base, say: `${ack} ${QUESTIONS[this.step].q}`, emotion: this.step % 3 === 0 ? 'reflechit' : 'ecoute', phase: 'interview', question: this.step + 1 };
      }
      const a = this.answers;
      const brief: Brief = {
        nom: a.nom.replace(/[.!?]+$/, '').slice(0, 60),
        resume: `${a.quoi} Pour : ${a.qui}. Problème réglé : ${a.probleme}`,
        domaine: '',
        objectif: `${a.mesure} Échéance : ${a.quand}. Modèle : ${a.argent}`,
        etapes: [a.livrable, 'Vérifier le livrable avec un premier client', 'Mesurer : ' + a.mesure],
        consignes: [`Projet : ${a.nom}. ${a.quoi}`, `Cible : ${a.qui}. Problème : ${a.probleme}`, `Existant : ${a.existant}`, `Premier livrable : ${a.livrable} (pour ${a.quand})`, `Moyens : ${a.moyens}`, `Risque à surveiller : ${a.risque}`, `À ne pas faire : ${a.interdit}`].join('\n'),
      };
      this.brief = brief;
      return {
        ...base,
        say: `Je résume. ${brief.nom} : ${sentence(a.quoi)}, pour ${sentence(a.qui)}. Premier livrable : ${sentence(a.livrable)}, pour ${sentence(a.quand)}. On saura que c’est gagné quand : ${sentence(a.mesure)}. Tu me dis go ?`,
        emotion: 'content',
        phase: 'brief',
        question: total,
        brief,
      };
    }
    /* phase brief */
    if (GO.test(user)) return { ...base, say: `C’est lancé. Je crée la fiche ${this.brief?.nom ?? ''} dans ton coffre, avec le brief prêt pour la session.`, emotion: 'content', phase: 'lance', brief: this.brief };
    if (/^(non|annule|laisse|stop)\b/i.test(user)) return { ...base, say: 'Très bien, on met ça de côté. Rien n’a été créé.', emotion: 'neutre', phase: 'discussion' };
    if (this.brief) this.brief = { ...this.brief, consignes: this.brief.consignes + '\nCorrection : ' + user };
    return { ...base, say: 'Corrigé, je l’ajoute au brief. Tu me dis go ?', emotion: 'ecoute', phase: 'brief', question: total, brief: this.brief };
  }
}
