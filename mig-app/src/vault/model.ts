import { LETTRES, addDays, mondayOf, shortDate } from '../lib/dates';
import { datedWeeks } from './parse';
import type { ProjectInfo, Task, Week } from './types';

const ORDRE = ['actif', 'en pause', 'idée', 'archivé'];

export type ProjectView = ProjectInfo & { done: number; total: number; pct: number | null; color: string };

/** Avancement = cases cochées de la note du projet + tâches du planning qui la lient */
export function projectsView(projects: ProjectInfo[], weeks: Week[]): ProjectView[] {
  const all = weeks.flatMap((w) => w.tasks);
  return projects
    .filter((p) => p.statut !== 'archivé')
    .sort((a, b) => {
      const ra = ORDRE.indexOf(a.statut);
      const rb = ORDRE.indexOf(b.statut);
      return (ra < 0 ? 9 : ra) - (rb < 0 ? 9 : rb) || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || a.name.localeCompare(b.name, 'fr');
    })
    .map((p, i) => {
      const linked = all.filter((t) => t.projects.some((n) => n.toLowerCase() === p.name.toLowerCase()));
      const done = p.done + linked.filter((t) => t.done).length;
      const total = p.total + linked.length;
      return { ...p, done, total, pct: total ? Math.round((done / total) * 100) : null, color: `var(--p${i % 6})` };
    });
}

export function taskKey(t: Pick<Task, 'label'>) {
  return t.label.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Le top 3 du jour reste le même toute la journée : on le choisit une fois (priorités d'abord,
 * puis l'ordre du planning, parmi les tâches non faites) et on le garde, cochées comprises.
 */
export function pickTop3(tasks: Task[], saved: string[] | null): { top: Task[]; keys: string[] } {
  const byKey = new Map(tasks.map((t) => [taskKey(t), t] as const));
  const top: Task[] = [];
  for (const k of saved ?? []) {
    const t = byKey.get(k);
    if (t && !top.includes(t)) top.push(t);
  }
  const open = tasks.filter((t) => !t.done && !top.includes(t));
  const ranked = [...open.filter((t) => t.prio), ...open.filter((t) => !t.prio)];
  for (const t of ranked) {
    if (top.length >= 3) break;
    top.push(t);
  }
  return { top: top.slice(0, 3), keys: top.slice(0, 3).map(taskKey) };
}

/** Jours d'affilée avec une note de journal, jusqu'à aujourd'hui (ou hier si rien encore aujourd'hui) */
export function journalStreak(days: Set<string>, day: string) {
  let d = days.has(day) ? day : addDays(day, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export type WeekStat = { start: string; label: string; done: number; total: number };

/** Les n dernières semaines datées jusqu'à celle d'aujourd'hui */
export function history(weeks: Week[], day: string, n = 6): WeekStat[] {
  return datedWeeks(weeks)
    .filter((w) => w.start! <= day)
    .slice(-n)
    .map((w) => ({ start: w.start!, label: shortDate(w.start!), done: w.tasks.filter((t) => t.done).length, total: w.tasks.length }));
}

export type DayCell = { iso: string; letter: string; n: number; isToday: boolean; journal: boolean };

export function weekDays(day: string, journal: Set<string>): DayCell[] {
  const mon = mondayOf(day);
  return LETTRES.map((letter, i) => {
    const iso = addDays(mon, i);
    return { iso, letter, n: Number(iso.slice(8)), isToday: iso === day, journal: journal.has(iso) };
  });
}
