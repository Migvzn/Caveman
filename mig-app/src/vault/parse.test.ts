import { describe, expect, it } from 'vitest';
import { addTaskToWeek, containingWeek, ensureWeek, parsePlanning, parseProject, parseTaskLine, splitFrontmatter, toggleTaskInText } from './parse';
import { history, journalStreak, pickTop3, projectsView, weekDays } from './model';
import { b64ToUtf8, utf8ToB64 } from './github';

const PLAN = `# Planning

## 2026-11-30 → 2026-12-06
- [x] Ancienne tâche — [[HIDE]]
- [ ] Restée ouverte

## 2026-12-07 → 2026-12-13 · Lancement
- [x] Envoyer le devis — [[BM Conciergerie]]
- [ ] ⭐ Importer le thème à 10h — [[HIDE]]
- [ ] Appeler le comptable 14h30
- [ ] Séance de JJB 19 h
- [ ] Lire 20 pages
`;

describe('tâches', () => {
  it('lit le texte, les liens, la priorité et l’heure', () => {
    const t = parseTaskLine('- [ ] ⭐ Importer le thème à 10h — [[HIDE]]', 3)!;
    expect(t).toMatchObject({ done: false, label: 'Importer le thème', projects: ['HIDE'], prio: true, time: '10:00', line: 3 });
    expect(parseTaskLine('- [x] Appeler 14h30', 0)).toMatchObject({ done: true, label: 'Appeler', time: '14:30' });
    expect(parseTaskLine('- [ ] Séance de JJB 19 h', 0)).toMatchObject({ label: 'Séance de JJB', time: '19:00' });
    expect(parseTaskLine('- [ ] Lire 20 pages', 0)).toMatchObject({ label: 'Lire 20 pages', time: null });
    expect(parseTaskLine('- [ ] Voir [[Projets/HIDE|la marque]] demain', 0)).toMatchObject({ label: 'Voir la marque demain', projects: ['HIDE'] });
    expect(parseTaskLine('Pas une tâche', 0)).toBeNull();
  });
});

describe('planning', () => {
  it('découpe les semaines', () => {
    const w = parsePlanning(PLAN);
    expect(w).toHaveLength(2);
    expect(w[1]).toMatchObject({ start: '2026-12-07', end: '2026-12-13', name: 'Lancement' });
    expect(w[1].tasks).toHaveLength(5);
    expect(containingWeek(w, '2026-12-10')).toBe(1);
    expect(containingWeek(w, '2027-01-10')).toBe(-1);
  });

  it('coche une tâche, même si le fichier a bougé', () => {
    const task = parsePlanning(PLAN)[1].tasks[2];
    const moved = 'Ligne ajoutée en haut\n' + PLAN;
    const out = toggleTaskInText(moved, task)!;
    expect(out).toContain('- [x] Appeler le comptable 14h30');
    expect(toggleTaskInText(out, { line: 0, raw: 'introuvable' })).toBeNull();
  });

  it('ajoute une tâche à la semaine, en la créant si besoin', () => {
    const a = addTaskToWeek(PLAN, '2026-12-07', '- [ ] Nouvelle');
    const w = parsePlanning(a)[1];
    expect(w.tasks.at(-1)!.label).toBe('Nouvelle');
    const b = addTaskToWeek(PLAN, '2026-12-14', '- [ ] Semaine suivante');
    expect(b).toContain('## 2026-12-14 → 2026-12-20\n- [ ] Semaine suivante');
    expect(ensureWeek('', '2026-12-14')).toBe('## 2026-12-14 → 2026-12-20\n');
  });
});

describe('projets', () => {
  const note = `---
type: projet
statut: actif
prochaine_etape: Publier le thème
derniere_activite: 2026-12-09
tags: [mode, projet]
---
- [x] A
- [ ] B
`;
  it('lit une note projet et ignore les autres', () => {
    expect(splitFrontmatter(note).data.statut).toBe('actif');
    const p = parseProject('01 Projets/HIDE/HIDE.md', note)!;
    expect(p).toMatchObject({ name: 'HIDE', statut: 'actif', next: 'Publier le thème', last: '2026-12-09', tags: ['mode'], done: 1, total: 2 });
    expect(parseProject('x.md', '# rien')).toBeNull();
  });

  it('compte aussi les tâches du planning liées au projet', () => {
    const p = parseProject('01 Projets/HIDE/HIDE.md', note)!;
    const [v] = projectsView([p], parsePlanning(PLAN));
    expect(v).toMatchObject({ done: 2, total: 4, pct: 50 });
  });
});

describe('accueil', () => {
  const tasks = parsePlanning(PLAN)[1].tasks;
  it('garde le top 3 du jour, priorités d’abord', () => {
    const first = pickTop3(tasks, null);
    expect(first.top.map((t) => t.label)).toEqual(['Importer le thème', 'Appeler le comptable', 'Séance de JJB']);
    const doneOne = tasks.map((t) => (t.label === 'Importer le thème' ? { ...t, done: true } : t));
    const again = pickTop3(doneOne, first.keys);
    expect(again.top.map((t) => t.label)).toEqual(['Importer le thème', 'Appeler le comptable', 'Séance de JJB']);
    expect(again.top[0].done).toBe(true);
  });

  it('compte la série de journal', () => {
    const s = new Set(['2026-12-10', '2026-12-09', '2026-12-08', '2026-12-06']);
    expect(journalStreak(s, '2026-12-10')).toBe(3);
    expect(journalStreak(s, '2026-12-11')).toBe(3);
    expect(journalStreak(s, '2026-12-12')).toBe(0);
  });

  it('résume les semaines et les jours', () => {
    expect(history(parsePlanning(PLAN), '2026-12-10')).toEqual([
      { start: '2026-11-30', label: '30 nov.', done: 1, total: 2 },
      { start: '2026-12-07', label: '7 déc.', done: 1, total: 5 },
    ]);
    const d = weekDays('2026-12-10', new Set(['2026-12-08']));
    expect(d.map((x) => x.n)).toEqual([7, 8, 9, 10, 11, 12, 13]);
    expect(d[3].isToday).toBe(true);
    expect(d[1].journal).toBe(true);
  });
});

describe('encodage', () => {
  it('garde les accents et les emoji', () => {
    const s = 'Boîte de réception ⭐ — été';
    expect(b64ToUtf8(utf8ToB64(s))).toBe(s);
  });
});
