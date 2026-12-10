import { parse as parseYaml } from 'yaml';
import { addDays } from '../lib/dates';
import type { ProjectInfo, Task, Week } from './types';

/* Mêmes conventions que l'accueil Sillage du coffre :
   planning = « ## AAAA-MM-JJ → AAAA-MM-JJ » puis « - [ ] Ce qu'il faut faire — [[Projet]] » */

const LINK = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g;
const TASK = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/;
const PRIO = /(⭐|🔥|!!|#top\b|#prio\b)/u;
const PRIO_ALL = /\s*(⭐|🔥|!!|#top\b|#prio\b)\s*/gu;
/* « 10h », « 10 h 30 », « 14h30 », « 9:15 », avec un « à » facultatif devant */
const TIME = /(?:(?<![\p{L}\d])à\s+)?(?<![\p{L}\d])([01]?\d|2[0-3])\s?(?:h|:)\s?([0-5]\d)?(?![\p{L}\d])/u;

export function splitFrontmatter(text: string): { data: Record<string, unknown>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { data: {}, body: text };
  let data: Record<string, unknown> = {};
  try {
    const parsed = parseYaml(m[1]);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { data, body: text.slice(m[0].length) };
}

export function parseTaskLine(line: string, index: number): Task | null {
  const t = TASK.exec(line);
  if (!t) return null;
  const rest = t[2];
  const projects: string[] = [];
  for (const m of rest.matchAll(LINK)) projects.push(m[1].trim().split('/').pop()!);
  let label = rest
    .replace(/\s*[—–-]\s*(\[\[[^\]]+\]\][\s,·]*)+$/, '')
    .replace(LINK, (_all, target: string, alias?: string) => alias || target.split('/').pop()!)
    .replace(/`/g, '');
  const prio = PRIO.test(label);
  label = label.replace(PRIO_ALL, ' ');
  let time: string | null = null;
  const tm = TIME.exec(label);
  if (tm) {
    time = `${tm[1].padStart(2, '0')}:${tm[2] ?? '00'}`;
    label = label.replace(tm[0], ' ');
  }
  label = label.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
  return { line: index, raw: line, done: t[1] !== ' ', label: label || rest.trim(), projects, prio, time };
}

export function parsePlanning(text: string): Week[] {
  const weeks: Week[] = [];
  let cur: Week | null = null;
  text.split('\n').forEach((line, i) => {
    const h = /^##\s+(.*)$/.exec(line);
    if (h) {
      const dates = h[1].match(/\d{4}-\d{2}-\d{2}/g) || [];
      cur = {
        title: h[1].trim(),
        name: h[1].split('·').slice(1).join('·').trim(),
        line: i,
        start: dates[0] ?? null,
        end: dates[1] ?? (dates[0] ? addDays(dates[0], 6) : null),
        tasks: [],
      };
      weeks.push(cur);
      return;
    }
    if (!cur) return;
    const task = parseTaskLine(line, i);
    if (task) (cur as Week).tasks.push(task);
  });
  return weeks;
}

/** Semaines datées, dans l'ordre du calendrier */
export function datedWeeks(weeks: Week[]) {
  return weeks.filter((w) => w.start).sort((a, b) => (a.start! < b.start! ? -1 : a.start! > b.start! ? 1 : 0));
}

/** La semaine qui contient ce jour, ou -1 */
export function containingWeek(weeks: Week[], day: string) {
  return weeks.findIndex((w) => w.start && w.end && w.start <= day && day <= w.end);
}

/** Semaine de référence : celle qui contient le jour, sinon la prochaine, sinon la dernière */
export function weekIndex(weeks: Week[], day: string) {
  const i = containingWeek(weeks, day);
  if (i >= 0) return i;
  const next = weeks.findIndex((w) => w.start && w.start > day);
  return next >= 0 ? next : weeks.length - 1;
}

/** Ajoute une ligne à la fin d'une semaine ; null si la semaine n'existe pas */
export function insertInWeek(text: string, start: string, line: string): string | null {
  const w = parsePlanning(text).find((x) => x.start === start);
  if (!w) return null;
  const lines = text.split('\n');
  const at = w.tasks.length ? w.tasks[w.tasks.length - 1].line + 1 : w.line + 1;
  lines.splice(at, 0, line);
  return lines.join('\n');
}

/** Crée la section de la semaine à la fin du planning si elle manque */
export function ensureWeek(text: string, start: string): string {
  if (parsePlanning(text).some((w) => w.start === start)) return text;
  const base = text.replace(/\s*$/, '');
  return (base ? base + '\n\n' : '') + `## ${start} → ${addDays(start, 6)}\n`;
}

export function addTaskToWeek(text: string, start: string, line: string): string {
  return insertInWeek(ensureWeek(text, start), start, line)!;
}

/** Coche ou décoche une tâche à sa place, ou là où elle se trouve si le fichier a bougé ; null si introuvable */
export function toggleTaskInText(text: string, task: Pick<Task, 'line' | 'raw'>): string | null {
  const lines = text.split('\n');
  const i = lines[task.line] === task.raw ? task.line : lines.indexOf(task.raw);
  if (i < 0) return null;
  lines[i] = lines[i].replace(/\[([ xX])\]/, (_m, c: string) => (c === ' ' ? '[x]' : '[ ]'));
  return lines.join('\n');
}

export function countTasks(body: string) {
  let done = 0;
  let total = 0;
  body.split('\n').forEach((l) => {
    const t = TASK.exec(l);
    if (!t) return;
    total++;
    if (t[1] !== ' ') done++;
  });
  return { done, total };
}

function str(v: unknown) {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).trim();
}

export function parseProject(path: string, text: string): ProjectInfo | null {
  const { data, body } = splitFrontmatter(text);
  if (str(data.type).toLowerCase() !== 'projet') return null;
  const tags = Array.isArray(data.tags) ? data.tags.map(String) : str(data.tags).split(/[,\s]+/).filter(Boolean);
  const { done, total } = countTasks(body);
  return {
    path,
    name: path.split('/').pop()!.replace(/\.md$/, ''),
    statut: str(data.statut).toLowerCase() || 'idée',
    domaine: str(data.domaine),
    next: str(data.prochaine_etape),
    last: str(data.derniere_activite).slice(0, 10),
    tags: tags.map((t) => t.replace(/^#/, '').toLowerCase()).filter((t) => t && t !== 'projet'),
    done,
    total,
  };
}
