import '@fontsource-variable/manrope';
import './glassy.css';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import {
  ArrowDownRight, ArrowDownToLine, ArrowRight, ArrowUpRight, BarChart3, Bell, BriefcaseBusiness, CalendarDays, Check, ChevronRight,
  Clock3, Download, Ellipsis, Filter, Flame, FolderKanban, Inbox, LayoutDashboard, ListChecks, Mic, Moon, Search, Settings2, Star,
  Sun, Target, TrendingUp, X, Zap,
} from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { today } from '../lib/dates';
import { history, journalStreak, pickTop3, type ProjectView, type WeekStat } from '../vault/model';
import { containingWeek } from '../vault/parse';
import { useVault } from '../vault/store';
import type { NoteRef, Task, Week } from '../vault/types';
import { useProjects } from './useProjects';

/* Le tableau de bord en verre : le composant « GlassyDashboard » repris tel quel (structure, style, animations),
   avec ses données d'exemple remplacées par celles du coffre Obsidian. Quatre vues : tableau de bord,
   tendances, projets, opérations. */

const periods = ['4 sem.', '8 sem.', '12 sem.'] as const;
type Period = (typeof periods)[number];
const SPAN: Record<Period, number> = { '4 sem.': 4, '8 sem.': 8, '12 sem.': 12 };

const number = new Intl.NumberFormat('fr-FR');

type ChartTone = 'coral' | 'ink' | 'teal' | 'ochre';
type CountFormat = 'number' | 'percent';

const formatCount: Record<CountFormat, (value: number) => string> = {
  number: (value) => number.format(Math.round(value)),
  percent: (value) => `${Math.round(value)} %`,
};

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const taskId = (t: Task) => `${t.line}|${t.raw}`;

function Counter({ value, format = 'number' }: { value: number; format?: CountFormat }) {
  const text = formatCount[format](value);
  /* La clé recrée le nombre quand il change : l'animation écrit directement dans cet élément. */
  return (
    <>
      <span key={text} data-gd-count={value} data-format={format} aria-hidden="true">{text}</span>
      <span className="gd-sr">{text}</span>
    </>
  );
}

function Legend({ entries }: { entries: { label: string; tone: ChartTone }[] }) {
  return (
    <div className="gd-legend">
      {entries.map(({ label, tone }) => (
        <span key={label}><i data-tone={tone} aria-hidden="true" />{label}</span>
      ))}
    </div>
  );
}

type Stack = { label: string; lower: number; upper: number };

function StackChart({ items, labels, tones, title }: { items: Stack[]; labels: [string, string]; tones: [ChartTone, ChartTone]; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...items.map((item) => item.lower + item.upper)) * 1.11;
  const selected = active === null ? undefined : items[active];
  if (!items.length) return <p className="gd-empty">Pas encore de données.</p>;

  return (
    <figure className="gd-stack" aria-label={title}>
      <div className="gd-stack-meta">
        <Legend entries={labels.map((label, index) => ({ label, tone: tones[index] }))} />
        {selected && <span className="gd-chart-readout">{selected.label} · {number.format(selected.lower)} / {number.format(selected.lower + selected.upper)}</span>}
      </div>
      <div className="gd-stack-plot" style={{ '--gd-series-count': items.length } as CSSProperties} onMouseLeave={() => setActive(null)}>
        {items.map((item, index) => (
          <button
            type="button"
            className="gd-stack-column"
            key={item.label + index}
            aria-label={`${item.label} : ${number.format(item.lower)} ${labels[0]}, ${number.format(item.upper)} ${labels[1]}`}
            aria-pressed={active === index}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            <span className="gd-stack-track" aria-hidden="true">
              <span className="gd-stack-bar" style={{ height: `${((item.lower + item.upper) / max) * 100}%` }}>
                <i data-tone={tones[1]} style={{ flexGrow: item.upper }} />
                <i data-tone={tones[0]} style={{ flexGrow: item.lower }} />
              </span>
            </span>
            <span className="gd-stack-label" aria-hidden="true">{item.label}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}

type Point = [number, number];

function curve(points: Point[]) {
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M ${x} ${y}`;
    const [previousX, previousY] = points[index - 1];
    const midpoint = (x + previousX) / 2;
    return `${path} C ${midpoint} ${previousY}, ${midpoint} ${y}, ${x} ${y}`;
  }, '');
}

/** Deux courbes : ce qui a été fait (pleine, colorée) et ce qui était prévu. */
function LineChart({ labels, done, planned }: { labels: string[]; done: number[]; planned: number[] }) {
  const fillId = `gd-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [active, setActive] = useState<number | null>(null);
  const plotHeight = 204;
  const width = 600;
  const max = Math.max(4, Math.ceil((Math.max(0, ...done, ...planned) * 1.14) / 4) * 4);
  const points = (values: number[]): Point[] => values.map((value, index) => [(index * width) / Math.max(1, values.length - 1), plotHeight - (value / max) * plotHeight]);
  const donePoints = points(done);
  const plannedPoints = points(planned);
  const doneLine = curve(donePoints);
  const last = ((donePoints.length - 1) * width) / Math.max(1, donePoints.length - 1);
  const point = active === null ? undefined : donePoints[active];
  const plannedPoint = active === null ? undefined : plannedPoints[active];
  const ticks = [max, max * 0.75, max * 0.5, max * 0.25, 0];
  if (!labels.length) return <p className="gd-empty">Pas encore de semaines datées dans le planning.</p>;

  return (
    <figure className="gd-revenue-chart" aria-label="Tâches prévues et tâches faites par semaine">
      <div className="gd-revenue-main">
        <div className="gd-chart-y" aria-hidden="true">{ticks.map((value) => <span key={value}>{value}</span>)}</div>
        <div className="gd-line-plot" onMouseLeave={() => setActive(null)}>
          <svg viewBox={`0 0 ${width} ${plotHeight}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
                <stop offset="0" stopColor="var(--gd-coral)" stopOpacity=".30" />
                <stop offset="1" stopColor="var(--gd-coral)" stopOpacity=".025" />
              </linearGradient>
            </defs>
            {ticks.map((tick, index) => <line className="gd-grid-line" key={tick} x1="0" x2={width} y1={(plotHeight * index) / 4} y2={(plotHeight * index) / 4} />)}
            <g className="gd-line-reveal">
              <path d={`${doneLine} L ${last} ${plotHeight} H 0 Z`} fill={`url(#${fillId})`} />
              <path className="gd-chart-path" data-tone="coral" d={doneLine} />
              <path className="gd-chart-path" data-tone="ink" d={curve(plannedPoints)} />
            </g>
            {point && plannedPoint && (
              <g>
                <line className="gd-line-cursor" x1={point[0]} x2={point[0]} y1="0" y2={plotHeight} />
                <circle cx={point[0]} cy={point[1]} r="4" fill="var(--gd-coral)" />
                <circle cx={plannedPoint[0]} cy={plannedPoint[1]} r="4" fill="var(--gd-graph-ink)" />
              </g>
            )}
          </svg>
          <div className="gd-chart-zones">
            {labels.map((label, index) => (
              <button
                type="button"
                key={label + index}
                aria-label={`${label} : ${done[index]} faites, ${planned[index]} prévues`}
                aria-pressed={active === index}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onMouseEnter={() => setActive(index)}
                onClick={() => setActive(index)}
              />
            ))}
          </div>
          {active !== null && (
            <div className="gd-line-tooltip" style={{ '--gd-tooltip-x': `${(active / Math.max(1, labels.length - 1)) * 100}%` } as CSSProperties}>
              <strong>{labels[active]}</strong>
              <span>Faites <b>{done[active]}</b></span>
              <span>Prévues <b>{planned[active]}</b></span>
            </div>
          )}
        </div>
      </div>
      <div className="gd-chart-axis" aria-hidden="true">{labels.map((label, index) => <span key={label + index}>{label}</span>)}</div>
    </figure>
  );
}

const ringTones: ChartTone[] = ['coral', 'ink', 'teal'];

/** Anneau en trois parts au plus, avec le total au centre. */
function RingChart({ parts, totalLabel, title }: { parts: { label: string; count: number }[]; totalLabel: string; title: string }) {
  const maskId = `gd-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [active, setActive] = useState<number | null>(null);
  const total = parts.reduce((sum, part) => sum + part.count, 0);
  const mix = parts.map((part) => (total ? Math.round((part.count / total) * 100) : 0));
  return (
    <div className="gd-device" aria-label={title}>
      <div className="gd-device-ring">
        <svg viewBox="0 0 124 124" aria-hidden="true">
          <defs>
            <mask id={maskId}>
              <circle className="gd-donut-draw" cx="62" cy="62" r="47" fill="none" stroke="white" strokeWidth="15" pathLength="100" strokeDasharray="100 0" transform="rotate(-90 62 62)" />
            </mask>
          </defs>
          <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" strokeWidth="14" />
          <g mask={`url(#${maskId})`} transform="rotate(-90 62 62)">
            {mix.map((ratio, index) => (
              <circle
                key={parts[index].label}
                cx="62"
                cy="62"
                r="47"
                pathLength="100"
                fill="none"
                strokeWidth="14"
                data-tone={ringTones[index]}
                className="gd-device-segment"
                data-muted={active !== null && index !== active}
                strokeDasharray={`${Math.max(0, ratio - 1.1)} 100`}
                strokeDashoffset={-mix.slice(0, index).reduce((sum, value) => sum + value, 0)}
              />
            ))}
          </g>
        </svg>
        <div className="gd-device-total">
          <strong>{active === null ? <Counter value={total} /> : number.format(parts[active].count)}</strong>
          <span>{active === null ? totalLabel : parts[active].label}</span>
        </div>
      </div>
      <div className="gd-device-list">
        {parts.map((part, index) => (
          <button type="button" key={part.label} aria-pressed={active === index} aria-label={`${part.label} : ${mix[index]} %`} onClick={() => setActive(active === index ? null : index)}>
            <span><i data-tone={ringTones[index]} aria-hidden="true" />{part.label}</span>
            <span className="gd-mix-track" aria-hidden="true"><i className="gd-fill" data-tone={ringTones[index]} style={{ width: `${mix[index]}%` }} /></span>
            <strong>{mix[index]} %</strong>
          </button>
        ))}
      </div>
    </div>
  );
}

function Panel({ title, subtitle, action, className = '', children }: { title: string; subtitle?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`gd-panel ${className}`} data-gd-enter>
      <header className="gd-panel-head">
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        {action}
      </header>
      {children}
    </section>
  );
}

type View = 'command' | 'trends' | 'metrics' | 'operations';

type MetricProps = { title: string; icon: ReactNode; value: number; format?: CountFormat; change?: string; detail: string; tone?: 'teal' | 'coral' };

function Metric({ title, icon, value, format, change, detail, tone }: MetricProps) {
  return (
    <article className="gd-metric" data-tone={tone} data-gd-enter>
      <div className="gd-metric-head"><span>{title}</span><span className="gd-metric-icon" aria-hidden="true">{icon}</span></div>
      <strong className="gd-metric-value"><Counter value={value} format={format} /></strong>
      <div className="gd-metric-caption">
        {change && (
          <span className="gd-delta" data-attention={change.startsWith('−')}>
            {change.startsWith('−') ? <ArrowDownRight aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}{change}
          </span>
        )}
        <span>{detail}</span>
      </div>
    </article>
  );
}

function Badge({ status }: { status: string }) {
  const color = status === 'Fait' || status === 'Faites' || status === 'actif' ? 'teal' : status === 'Prioritaire' || status === 'Top 3' ? 'coral' : 'ink';
  return <span className="gd-status" data-state={color}><i aria-hidden="true" />{status}</span>;
}

/* ---------- Les données du coffre, mises en forme pour le tableau ---------- */

function useTop3(day: string) {
  const v = useVault();
  const i = containingWeek(v.weeks, day);
  const tasks = i >= 0 ? v.weeks[i].tasks : [];
  const key = 'mig.top3.' + day;
  const [saved, setSaved] = useState<string[] | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') as string[] | null;
    } catch {
      return null;
    }
  });
  const res = useMemo(() => pickTop3(tasks, saved), [tasks, saved]);
  useEffect(() => {
    if (!res.keys.length || JSON.stringify(res.keys) === JSON.stringify(saved)) return;
    localStorage.setItem(key, JSON.stringify(res.keys));
    setSaved(res.keys);
  }, [key, res.keys, saved]);
  return { week: i >= 0 ? v.weeks[i] : null, top: res.top };
}

type Board = {
  demo: boolean;
  syncing: boolean;
  week: Week | null;
  tasks: Task[];
  top: Task[];
  done: number;
  total: number;
  pct: number;
  /** Écart, en points, avec la semaine d'avant (null si elle n'existe pas). */
  delta: number | null;
  prio: number;
  hist: WeekStat[];
  streak: number;
  journalCount: number;
  doneAll: number;
  inbox: NoteRef[];
  projects: ProjectView[];
  active: ProjectView[];
  toggle: (task: Task) => void;
};

function useBoard(period: Period): Board {
  const v = useVault();
  const day = today();
  const { week, top } = useTop3(day);
  const { all, active } = useProjects();
  const journal = useMemo(() => new Set(v.snap.journal.map((j) => j.name)), [v.snap.journal]);
  const tasks = week ? week.tasks : [];
  const done = tasks.filter((t) => t.done).length;
  const total = tasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const hist = history(v.weeks, day, SPAN[period]);
  const start = week?.start ?? null;
  const before = start ? hist.filter((h) => h.start < start) : [];
  const prev = before.length ? before[before.length - 1] : null;
  return {
    demo: v.snap.source === 'demo',
    syncing: v.syncing,
    week,
    tasks,
    top,
    done,
    total,
    pct,
    delta: prev && prev.total ? pct - Math.round((prev.done / prev.total) * 100) : null,
    prio: tasks.filter((t) => t.prio && !t.done).length,
    hist,
    streak: journalStreak(journal, day),
    journalCount: journal.size,
    doneAll: v.weeks.reduce((n, w) => n + w.tasks.filter((t) => t.done).length, 0),
    inbox: v.snap.inbox,
    projects: all,
    active,
    toggle: v.toggle,
  };
}

const taskStatus = (t: Task) => (t.done ? 'Fait' : t.prio ? 'Prioritaire' : 'À faire');

/** Le Top 3 d'abord, puis le reste à faire, puis ce qui est fait. */
function ordered(b: Board) {
  const top = new Set(b.top.map(taskId));
  const rank = (t: Task) => (t.done ? 2 : top.has(taskId(t)) ? 0 : 1);
  return [...b.tasks].sort((x, y) => rank(x) - rank(y));
}

function TasksTable({ b }: { b: Board }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Tous les statuts');
  const q = query.trim().toLowerCase();
  const show = ordered(b).filter((t) => [t.label, t.projects.join(' '), taskStatus(t)].join(' ').toLowerCase().includes(q) && (status === 'Tous les statuts' || taskStatus(t) === status));

  return (
    <Panel
      title="Tâches de la semaine"
      className="gd-activity"
      action={
        <div className="gd-table-tools">
          <label className="gd-search"><Search aria-hidden="true" /><input type="search" placeholder="Chercher une tâche" aria-label="Chercher une tâche" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="gd-filter">
            <Filter aria-hidden="true" />
            <select aria-label="Filtrer les tâches" value={status} onChange={(event) => setStatus(event.target.value)}>
              {['Tous les statuts', 'À faire', 'Prioritaire', 'Fait'].map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
      }
    >
      <div className="gd-table-scroll">
        <table>
          <thead><tr><th scope="col">Tâche</th><th scope="col">Projet</th><th scope="col">Statut</th><th scope="col">Heure</th></tr></thead>
          <tbody>
            {show.map((t) => (
              <tr key={taskId(t)}>
                <td>
                  <button type="button" className="gd-tick" aria-pressed={t.done} aria-label={t.done ? `Rouvrir : ${t.label}` : `Cocher : ${t.label}`} onClick={() => b.toggle(t)}>
                    {t.done && <Check aria-hidden="true" />}
                  </button>
                  <span className={t.done ? 'gd-done' : undefined}>{t.label}</span>
                </td>
                <td>{t.projects[0] ?? '—'}</td>
                <td><Badge status={taskStatus(t)} /></td>
                <td>{t.time ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show.length === 0 && <p className="gd-empty" role="status">{b.total ? 'Aucune tâche ne correspond.' : 'Aucune tâche dans le planning cette semaine.'}</p>}
    </Panel>
  );
}

function CommandView({ b, open, onPlanning, onSettings }: { b: Board; open: (view: View) => void; onPlanning: () => void; onSettings: () => void }) {
  const topDone = b.top.filter((t) => t.done).length;
  return (
    <div className="gd-command-grid">
      <Panel title="Semaine en cours" className="gd-balance" action={<span className="gd-unit">{b.week?.name || 'TÂCHES'}</span>}>
        <div className="gd-balance-number"><Counter value={b.pct} format="percent" /></div>
        <div className="gd-balance-change">
          {b.delta != null && (
            <span className="gd-delta" data-attention={b.delta < 0}>
              {b.delta < 0 ? <ArrowDownRight aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}{signed(b.delta)} pts
            </span>
          )}
          <span>{b.delta != null ? 'par rapport à la semaine d’avant' : `${b.done} tâches faites sur ${b.total}`}</span>
        </div>
        <div className="gd-balance-actions">
          <button type="button" className="gd-primary" onClick={onPlanning}>Voir le planning <ArrowUpRight aria-hidden="true" /></button>
          <button type="button" className="gd-secondary" onClick={() => open('metrics')}>Voir les projets <ArrowRight aria-hidden="true" /></button>
        </div>
        <div className="gd-streams" aria-label="Tâches de la semaine">
          <div><span>Faites</span><strong>{b.done}</strong></div>
          <div><span>À faire</span><strong>{b.total - b.done}</strong></div>
          <div><span>Prioritaires</span><strong>{b.prio}</strong></div>
        </div>
      </Panel>
      <div className="gd-summary">
        <Metric title="Top 3 du jour" icon={<Target />} value={topDone} detail={`sur ${b.top.length} aujourd’hui`} tone="teal" />
        <Metric title="Série journal" icon={<Flame />} value={b.streak} detail="jours d’affilée" />
        <Metric title="Projets actifs" icon={<FolderKanban />} value={b.active.length} detail={`${b.projects.length} en tout`} />
        <Metric title="À trier" icon={<Inbox />} value={b.inbox.length} detail="notes en attente" />
      </div>
      <Panel title="Tâches par semaine" subtitle={`Faites et restantes · ${b.hist.length} dernières semaines`} className="gd-command-chart">
        <StackChart items={b.hist.map((h) => ({ label: h.label, lower: h.done, upper: Math.max(0, h.total - h.done) }))} labels={['Faites', 'Restantes']} tones={['ink', 'teal']} title="Tâches par semaine" />
      </Panel>
      <div className="gd-command-side">
        <Panel title="Avancement de la semaine" className="gd-capacity">
          <div className="gd-capacity-track" role="meter" aria-label="Tâches faites cette semaine" aria-valuenow={b.done} aria-valuemin={0} aria-valuemax={Math.max(1, b.total)}>
            <span className="gd-fill" style={{ width: `${b.pct}%` }} />
          </div>
          <div className="gd-capacity-label"><span><strong>{b.done}</strong> faites</span><span>{b.total} tâches prévues</span></div>
        </Panel>
        <Panel title="À trier" subtitle="Notes de la boîte de réception" className="gd-approvals">
          <div className="gd-approval-content">
            <span className="gd-list-icon"><Inbox aria-hidden="true" /></span>
            <div><strong>{b.inbox.length ? `${b.inbox.length} notes en attente` : 'Rien à trier'}</strong><small>Idées et notes rapides</small></div>
            <button type="button" className="gd-icon-button" aria-label="Ouvrir les opérations" onClick={() => open('operations')}><ArrowUpRight aria-hidden="true" /></button>
          </div>
        </Panel>
        {b.demo && (
          <Panel title="Données d’exemple" subtitle="Ton coffre Obsidian n’est pas encore relié" className="gd-approvals">
            <div className="gd-approval-content">
              <span className="gd-list-icon"><Settings2 aria-hidden="true" /></span>
              <div><strong>Connecter mon coffre</strong><small>Pour voir tes vraies tâches et tes projets</small></div>
              <button type="button" className="gd-icon-button" aria-label="Ouvrir les réglages" onClick={onSettings}><ArrowUpRight aria-hidden="true" /></button>
            </div>
          </Panel>
        )}
      </div>
      <TasksTable b={b} />
    </div>
  );
}

function ProjectsTable({ projects }: { projects: ProjectView[] }) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const show = projects.filter((p) => [p.name, p.domaine, p.statut, p.next].join(' ').toLowerCase().includes(q));
  return (
    <Panel
      title="Tous les projets"
      className="gd-activity"
      action={<div className="gd-table-tools"><label className="gd-search"><Search aria-hidden="true" /><input type="search" placeholder="Chercher un projet" aria-label="Chercher un projet" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>}
    >
      <div className="gd-table-scroll">
        <table>
          <thead><tr><th scope="col">Projet</th><th scope="col">Statut</th><th scope="col">Avancement</th><th scope="col">Prochaine étape</th></tr></thead>
          <tbody>
            {show.map((p) => (
              <tr key={p.path}>
                <td>{p.name}</td>
                <td><Badge status={p.statut || '—'} /></td>
                <td>{p.pct == null ? 'pas de tâche' : `${p.done}/${p.total} · ${p.pct} %`}</td>
                <td>{p.next || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {show.length === 0 && <p className="gd-empty" role="status">Aucun projet ne correspond.</p>}
    </Panel>
  );
}

function TrendsView({ b, period, download }: { b: Board; period: Period; download: () => void }) {
  const rest = b.total - b.done - b.prio;
  const first = b.hist.length ? b.hist[0].label : '';
  const lastLabel = b.hist.length ? b.hist[b.hist.length - 1].label : '';
  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Semaine en cours" icon={<Target />} value={b.pct} format="percent" change={b.delta != null ? `${signed(b.delta)} pts` : undefined} detail={b.delta != null ? 'que la semaine d’avant' : 'des tâches faites'} tone="teal" />
        <Metric title="Tâches faites" icon={<ListChecks />} value={b.doneAll} detail="depuis le début du planning" />
        <Metric title="Notes de journal" icon={<CalendarDays />} value={b.journalCount} detail="en tout" />
        <Metric title="Série" icon={<Flame />} value={b.streak} detail="jours de journal d’affilée" />
      </div>
      <div className="gd-analytics-grid">
        <Panel title="Prévu et fait" subtitle="Tâches prévues et tâches faites, semaine après semaine" action={<Legend entries={[{ label: 'Faites', tone: 'coral' }, { label: 'Prévues', tone: 'ink' }]} />}>
          <LineChart labels={b.hist.map((h) => h.label)} done={b.hist.map((h) => h.done)} planned={b.hist.map((h) => h.total)} />
        </Panel>
        <Panel title="Cette semaine" className="gd-device-panel">
          <RingChart title="Tâches de la semaine par état" totalLabel="Tâches" parts={[{ label: 'Faites', count: b.done }, { label: 'À faire', count: Math.max(0, rest) }, { label: 'Prioritaires', count: b.prio }]} />
        </Panel>
      </div>
      <Panel title="Historique" className="gd-statement">
        <div className="gd-approval-content">
          <span className="gd-list-icon"><Clock3 aria-hidden="true" /></span>
          <div><strong>Tâches prévues et faites par semaine</strong><small>{period}{first ? ` · ${first} à ${lastLabel}` : ''}</small></div>
          <button type="button" className="gd-icon-button" aria-label="Télécharger l’historique en CSV" onClick={download}><Download aria-hidden="true" /></button>
        </div>
      </Panel>
    </div>
  );
}

function ProjectsView({ b }: { b: Board }) {
  const withTasks = b.projects.filter((p) => p.pct != null);
  const mean = withTasks.length ? withTasks.reduce((n, p) => n + (p.pct ?? 0), 0) / withTasks.length : 0;
  const linked = b.projects.reduce((n, p) => n + p.total, 0);
  const linkedDone = b.projects.reduce((n, p) => n + p.done, 0);
  const shown = [...b.active, ...b.projects.filter((p) => !b.active.includes(p))].slice(0, 7);
  const byStatus = new Map<string, number>();
  for (const p of b.projects) byStatus.set(p.statut || 'sans statut', (byStatus.get(p.statut || 'sans statut') ?? 0) + 1);
  const sorted = [...byStatus.entries()].sort((x, y) => y[1] - x[1]);
  const parts = sorted.slice(0, 2).map(([label, count]) => ({ label, count }));
  const others = sorted.slice(2).reduce((n, [, count]) => n + count, 0);
  if (sorted.length === 3) parts.push({ label: sorted[2][0], count: sorted[2][1] });
  else if (others) parts.push({ label: 'autres', count: others });
  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Projets actifs" icon={<FolderKanban />} value={b.active.length} detail={`${b.projects.length} en tout`} tone="teal" />
        <Metric title="Avancement moyen" icon={<TrendingUp />} value={mean} format="percent" detail="des projets qui ont des tâches" />
        <Metric title="Tâches liées" icon={<ListChecks />} value={linked} detail={`${linkedDone} faites`} />
        <Metric title="Sans tâche" icon={<Zap />} value={b.projects.length - withTasks.length} detail="projets à découper" />
      </div>
      <div className="gd-analytics-grid">
        <Panel title="Avancement par projet" subtitle="Tâches faites et restantes de chaque projet">
          <StackChart
            title="Tâches faites et restantes par projet"
            labels={['Faites', 'Restantes']}
            tones={['ink', 'coral']}
            items={shown.map((p) => ({ label: p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name, lower: p.done, upper: Math.max(0, p.total - p.done) }))}
          />
        </Panel>
        <Panel title="Projets par statut" className="gd-device-panel">
          <RingChart title="Projets par statut" totalLabel="Projets" parts={parts} />
        </Panel>
      </div>
      <ProjectsTable projects={b.projects} />
    </div>
  );
}

type Lane = 'Top 3' | 'À faire' | 'Faites' | 'À trier';
const lanesOrder: Lane[] = ['Top 3', 'À faire', 'Faites', 'À trier'];

type WorkItem = { id: string; name: string; description: string; tool: string; status: Lane; timestamp: string; task?: Task };

const laneStyle: Record<Lane, { icon: ReactNode; tone: ChartTone }> = {
  'Top 3': { icon: <Star />, tone: 'coral' },
  'À faire': { icon: <Clock3 />, tone: 'ochre' },
  Faites: { icon: <ListChecks />, tone: 'teal' },
  'À trier': { icon: <Inbox />, tone: 'ink' },
};

function workItems(b: Board): WorkItem[] {
  const top = new Set(b.top.map(taskId));
  const fromTask = (t: Task): WorkItem => ({
    id: taskId(t),
    name: t.label,
    description: t.projects.length ? `Projet : ${t.projects.join(', ')}` : 'Sans projet lié',
    tool: t.projects[0] ?? 'Planning',
    status: t.done ? 'Faites' : top.has(taskId(t)) ? 'Top 3' : 'À faire',
    timestamp: t.time ?? (t.prio ? 'Prioritaire' : ''),
    task: t,
  });
  const notes = b.inbox.map((n): WorkItem => ({ id: `note|${n.path}`, name: n.name, description: 'Note en attente dans la boîte de réception.', tool: 'Boîte de réception', status: 'À trier', timestamp: '' }));
  return [...b.tasks.map(fromTask), ...notes];
}

function OperationsView({ b, work, inspect }: { b: Board; work: WorkItem[]; inspect: (item: WorkItem) => void }) {
  const [filter, setFilter] = useState<Lane | 'Toutes les colonnes'>('Toutes les colonnes');
  const lanes = filter === 'Toutes les colonnes' ? lanesOrder : [filter];
  return (
    <div className="gd-analytics">
      <div className="gd-metric-grid">
        <Metric title="Tâches ouvertes" icon={<Zap />} value={b.total - b.done} detail="cette semaine" tone="teal" />
        <Metric title="Prioritaires" icon={<Star />} value={b.prio} detail="à faire en premier" />
        <Metric title="Faites" icon={<ListChecks />} value={b.done} detail={`sur ${b.total} prévues`} />
        <Metric title="À trier" icon={<Inbox />} value={b.inbox.length} detail="notes en attente" />
      </div>
      <Panel
        title="Tableau des actions"
        subtitle="Le Top 3 du jour, le reste de la semaine et les notes à trier."
        className="gd-board"
        action={
          <label className="gd-filter">
            <Filter aria-hidden="true" />
            <select aria-label="Filtrer les colonnes" value={filter} onChange={(event) => setFilter(event.target.value as Lane | 'Toutes les colonnes')}>
              {['Toutes les colonnes', ...lanesOrder].map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        }
      >
        <div className="gd-lanes" data-filtered={filter !== 'Toutes les colonnes'}>
          {lanes.map((lane) => {
            const items = work.filter((item) => item.status === lane);
            return (
              <section className="gd-lane" key={lane} aria-label={lane}>
                <header><i data-tone={laneStyle[lane].tone} aria-hidden="true">{laneStyle[lane].icon}</i><h3>{lane}</h3><span>{items.length}</span></header>
                {items.map((item) => (
                  <button className="gd-work-item" type="button" onClick={() => inspect(item)} key={item.id}>
                    <span className="gd-work-titlerow"><strong>{item.name}</strong><Ellipsis aria-hidden="true" /></span>
                    <span className="gd-work-detail">{item.description}</span>
                    <span className="gd-work-meta"><span>{item.tool}</span><span>{item.timestamp}</span></span>
                  </button>
                ))}
                {items.length === 0 && <p className="gd-empty">Rien ici.</p>}
              </section>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function useNavigationReducedMotion(motion: boolean) {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced || !motion;
}

gsap.registerPlugin(useGSAP);

const views = [
  { id: 'command', label: 'Tableau de bord', short: 'Tableau', icon: LayoutDashboard, description: 'Ta semaine, tes projets et ce qui demande ton attention.', prompt: 'Montre-moi ce qui demande mon attention.' },
  { id: 'trends', label: 'Tendances', short: 'Tendances', icon: TrendingUp, description: 'Compare ce qui était prévu et ce qui a été fait, semaine après semaine.', prompt: 'Comment avance mon mois ?' },
  { id: 'metrics', label: 'Projets', short: 'Projets', icon: BarChart3, description: 'Suis l’avancement de chaque projet du coffre.', prompt: 'Où en sont mes projets ?' },
  { id: 'operations', label: 'Opérations', short: 'Actions', icon: BriefcaseBusiness, description: 'Le Top 3, les tâches de la semaine et les notes à trier.', prompt: 'Quelles tâches m’attendent ?' },
] as const;

const routeOrder: View[] = views.map((view) => view.id);

function routeFromHash(): View {
  if (typeof location === 'undefined') return 'command';
  const id = location.hash.slice(1);
  return routeOrder.find((view) => view === id) ?? 'command';
}

function saveCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Dock({ active, side = false, select }: { active: View; side?: boolean; select: (view: View) => void }) {
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = nav.current;
    const indicator = marker.current;
    if (!container || !indicator) return;
    const adjust = () => {
      const current = container.querySelector<HTMLElement>('[aria-current="page"]');
      if (!current) return;
      indicator.style.width = `${current.offsetWidth}px`;
      indicator.style.height = `${current.offsetHeight}px`;
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
      indicator.dataset.ready = 'true';
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(container);
    container.querySelectorAll('a').forEach((link) => observer.observe(link));
    adjust();
    return () => observer.disconnect();
  }, [active]);

  const onSelect = (event: MouseEvent<HTMLAnchorElement>, id: View) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    select(id);
  };

  return (
    <nav ref={nav} className={side ? 'gd-dock gd-dock-side' : 'gd-dock gd-dock-bottom'} aria-label={side ? 'Raccourcis des vues' : 'Vues du tableau de bord'}>
      <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
      {views.map(({ id, label, short, icon: Icon }) => (
        <a href={`#${id}`} key={id} aria-label={label} aria-current={active === id ? 'page' : undefined} onClick={(event) => onSelect(event, id)}>
          <Icon aria-hidden="true" />
          <span className="gd-dock-text" aria-hidden="true">{label}</span>
          <span className="gd-dock-short" aria-hidden="true">{short}</span>
          {side && <span className="gd-dock-tip" aria-hidden="true">{label}</span>}
        </a>
      ))}
    </nav>
  );
}

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    dialog?.querySelector('input')?.focus();
  }, []);
  return (
    <dialog
      className="gd-dialog"
      ref={ref}
      aria-labelledby={label}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <section className="gd-dialog-inner">
        <header><h2 id={label}>{title}</h2><button type="button" className="gd-icon-button" aria-label="Fermer" onClick={() => ref.current?.close()}><X aria-hidden="true" /></button></header>
        {children}
      </section>
    </dialog>
  );
}

type Shortcut = { label: string; description: string; icon: typeof Mic; run: () => void };

function QuickActions({ select, shortcuts, close }: { select: (view: View) => void; shortcuts: Shortcut[]; close: () => void }) {
  const [query, setQuery] = useState('');
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const match = (text: string) => terms.every((term) => text.toLowerCase().includes(term));
  const results = views.filter((view) => match(`${view.label} ${view.description} ${view.prompt}`));
  const extra = shortcuts.filter((s) => match(`${s.label} ${s.description}`));
  return (
    <Dialog title="Rechercher dans Mig" close={close}>
      <label className="gd-search gd-command-input">
        <Search aria-hidden="true" />
        <input type="search" aria-label="Trouver une vue ou une action" placeholder="Trouver une vue ou une action" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="gd-quick-list">
        {results.map(({ label, id, description, icon: Icon }) => (
          <button key={id} type="button" onClick={() => { close(); select(id); }}>
            <Icon aria-hidden="true" /><div><strong>{label}</strong><small>{description}</small></div><ChevronRight aria-hidden="true" />
          </button>
        ))}
        {extra.map(({ label, description, icon: Icon, run }) => (
          <button key={label} type="button" onClick={() => { close(); run(); }}>
            <Icon aria-hidden="true" /><div><strong>{label}</strong><small>{description}</small></div><ChevronRight aria-hidden="true" />
          </button>
        ))}
        {results.length + extra.length === 0 && <p className="gd-empty" role="status">Rien ne correspond.</p>}
      </div>
    </Dialog>
  );
}

type Modal = 'search' | 'notifications' | { itemId: string } | null;
type Theme = 'light' | 'dark';

const THEME_KEY = 'mig.tableau.theme';
const PHOTO = { src: `${import.meta.env.BASE_URL}fond-atelier.jpg`, label: 'Photo : GoodLifeConstruction', href: 'https://unsplash.com/photos/e0oJLc5FYsg' };

export function Home({ onSettings, onMic, onTab }: { onSettings: () => void; onMic: () => void; onTab: (t: 'planning' | 'stats') => void }) {
  const [view, setView] = useState<View>(routeFromHash);
  const [active, setActive] = useState(view);
  const [period, setPeriod] = useState<Period>('8 sem.');
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'));
  const [modal, setModal] = useState<Modal>(null);
  const [readNotices, setReadNotices] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pending = useRef<View>(view);
  const exit = useRef<gsap.core.Tween | null>(null);
  const reduced = useNavigationReducedMotion(true);
  const { contextSafe } = useGSAP({ scope: root });
  const b = useBoard(period);
  const work = useMemo(() => workItems(b), [b.tasks, b.top, b.inbox]); // eslint-disable-line react-hooks/exhaustive-deps

  const changeView = contextSafe((next: View) => {
    if (pending.current === next) return;
    pending.current = next;
    setActive(next);
    exit.current?.kill();
    if (reduced || !content.current) {
      setView(next);
      return;
    }
    if (next === view) {
      exit.current = gsap.to(content.current, { opacity: 1, filter: 'blur(0px)', duration: 0.18, clearProps: 'opacity,filter' });
      return;
    }
    exit.current = gsap.to(content.current, { opacity: 0, filter: 'blur(8px)', duration: 0.14, ease: 'power1.in', onComplete: () => setView(next) });
  });

  function selectView(next: View) {
    if (location.hash !== `#${next}`) window.history.pushState(null, '', `#${next}`);
    changeView(next);
  }

  useEffect(() => {
    const restore = () => changeView(routeFromHash());
    addEventListener('popstate', restore);
    addEventListener('hashchange', restore);
    return () => {
      removeEventListener('popstate', restore);
      removeEventListener('hashchange', restore);
    };
  }, [changeView]);

  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    scrollArea.current?.scrollTo({ top: 0 });
    if (root.current && root.current.getBoundingClientRect().top < -20) root.current.scrollIntoView({ block: 'start' });
  }, [view]);

  useGSAP(
    () => {
      const layer = content.current;
      if (!layer) return;
      const counts = layer.querySelectorAll<HTMLElement>('[data-gd-count]');
      gsap.set(layer, { clearProps: 'opacity,filter' });
      if (reduced) {
        counts.forEach((el) => {
          el.textContent = formatCount[el.dataset.format as CountFormat](Number(el.dataset.gdCount));
        });
        return;
      }
      const animate = gsap.timeline({ defaults: { ease: 'power3.out' } });
      animate.fromTo(layer, { opacity: 0.55, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0px)', clearProps: 'opacity,filter', duration: 0.32 }, 0);
      animate.from('[data-gd-enter]', { y: 18, opacity: 0, stagger: 0.045, duration: 0.5, clearProps: 'transform,opacity' }, 0.035);
      const bars = layer.querySelectorAll('.gd-stack-bar');
      const line = layer.querySelector('.gd-line-reveal');
      const ring = layer.querySelector('.gd-donut-draw');
      const meters = layer.querySelectorAll('.gd-fill');
      if (bars.length) animate.from(bars, { scaleY: 0, stagger: 0.034, duration: 0.46, clearProps: 'transform' }, 0.17);
      if (line) animate.fromTo(line, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.74, clearProps: 'clipPath' }, 0.14);
      if (ring) animate.fromTo(ring, { attr: { 'stroke-dasharray': '0 100' } }, { attr: { 'stroke-dasharray': '100 0' }, duration: 0.76 }, 0.16);
      if (meters.length) animate.from(meters, { scaleX: 0, duration: 0.58, stagger: 0.045, clearProps: 'transform' }, 0.18);
      counts.forEach((el, index) => {
        const value = Number(el.dataset.gdCount);
        const format = formatCount[el.dataset.format as CountFormat];
        const counter = { value: 0 };
        animate.to(counter, { value, duration: 0.75, onUpdate: () => { el.textContent = format(counter.value); } }, 0.09 + index * 0.02);
      });
    },
    { scope: content, dependencies: [view, period, reduced], revertOnUpdate: true },
  );

  const current = views.find((item) => item.id === view)!;
  const workItem = typeof modal === 'object' && modal ? work.find((item) => item.id === modal.itemId) : undefined;
  const attention = work.filter((item) => item.task && !item.task.done && (item.status === 'Top 3' || item.task.prio));
  const close = () => setModal(null);
  const inspect = (item: WorkItem) => setModal({ itemId: item.id });
  const switchTheme = () => {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    setTheme(next);
  };
  const downloadHistory = () =>
    saveCsv(`mig-semaines-${SPAN[period]}.csv`, [['Semaine', 'Tâches faites', 'Tâches prévues'], ...b.hist.map((h) => [h.label, h.done, h.total])]);
  const downloadWork = () =>
    saveCsv('mig-actions.csv', [['Élément', 'Projet ou dossier', 'Colonne', 'Heure'], ...work.map((item) => [item.name, item.tool, item.status, item.task?.time ?? ''])]);
  const shortcuts: Shortcut[] = [
    { label: 'Dicter une tâche', description: 'Ajoute une tâche ou une note à la voix.', icon: Mic, run: onMic },
    { label: 'Planning', description: 'Ouvre la semaine en détail.', icon: CalendarDays, run: () => onTab('planning') },
    { label: 'Réglages', description: 'Coffre Obsidian, associé et voix.', icon: Settings2, run: onSettings },
  ];

  return (
    <div className="gd-app" data-theme={theme} ref={root} style={{ '--gd-panel-frost': '12px' } as CSSProperties}>
      <div className="gd-backdrop" aria-hidden="true">
        <div className="gd-backdrop-view">
          <img className="gd-background" src={PHOTO.src} alt="" fetchPriority="high" />
          <div className="gd-backdrop-shade" />
        </div>
      </div>
      <div className="gd-surround">
        <header className="gd-top">
          <div className="gd-brand">
            <span className="gd-logo" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none"><path d="M5 22V6h3.5l5.5 9.2L19.5 6H23v16h-3.6v-9.6L15 19.6h-2L8.6 12.4V22H5Z" fill="currentColor" /></svg>
            </span>
            <div><strong>MIG</strong><small>{b.demo ? 'Données d’exemple' : 'Coffre Obsidian'}</small></div>
          </div>
          <button type="button" className="gd-ask" aria-label="Rechercher dans Mig" onClick={() => setModal('search')}>
            <span className="gd-orb" aria-hidden="true" /><span className="gd-prompt" key={view}>{current.prompt}</span><Search aria-hidden="true" className="gd-ask-search" />
          </button>
          <div className="gd-top-actions">
            <button title={theme === 'light' ? 'Passer en sombre' : 'Passer en clair'} type="button" className="gd-icon-button" aria-label={theme === 'light' ? 'Passer en sombre' : 'Passer en clair'} onClick={switchTheme}>
              {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </button>
            <button type="button" className="gd-icon-button gd-notices" aria-label="Ce qui demande ton attention" onClick={() => { setReadNotices(true); setModal('notifications'); }}>
              <Bell aria-hidden="true" />{!readNotices && attention.length > 0 && <i aria-hidden="true" />}
            </button>
          </div>
        </header>

        <div className="gd-stage-wrap">
          <Dock active={active} side select={selectView} />
          <main className="gd-stage">
            <div className="gd-stage-scroll" ref={scrollArea}>
              <header className="gd-view-head">
                <div>
                  <h1>{current.label}</h1>
                  <p>{current.description}</p>
                </div>
                <div className="gd-view-actions">
                  {(view === 'command' || view === 'trends') && (
                    <div className="gd-period" role="group" aria-label="Période">
                      {periods.map((item) => <button type="button" key={item} aria-pressed={item === period} onClick={() => setPeriod(item)}>{item}</button>)}
                    </div>
                  )}
                  {(view === 'operations' || view === 'trends') && (
                    <button type="button" className="gd-primary gd-export" onClick={view === 'operations' ? downloadWork : downloadHistory}>
                      <ArrowDownToLine aria-hidden="true" />Exporter en CSV
                    </button>
                  )}
                </div>
              </header>
              <div className="gd-content" ref={content} key={view} data-view={view}>
                {view === 'command' && <CommandView b={b} open={selectView} onPlanning={() => onTab('planning')} onSettings={onSettings} />}
                {view === 'trends' && <TrendsView b={b} period={period} download={downloadHistory} />}
                {view === 'metrics' && <ProjectsView b={b} />}
                {view === 'operations' && <OperationsView b={b} work={work} inspect={inspect} />}
              </div>
            </div>
          </main>
          <Dock active={active} select={selectView} />
        </div>
        <footer className="gd-footer">
          <span>{b.demo ? 'Données d’exemple' : b.syncing ? 'Synchronisation…' : 'Coffre Obsidian relié'}</span>
          <a href={PHOTO.href} target="_blank" rel="noreferrer">{PHOTO.label}<ArrowUpRight aria-hidden="true" /></a>
        </footer>
      </div>

      {modal === 'search' && <QuickActions select={selectView} shortcuts={shortcuts} close={close} />}
      {modal === 'notifications' && (
        <Dialog title="À faire en premier" close={close}>
          <div className="gd-quick-list">
            {attention.map((item) => (
              <button type="button" key={item.id} onClick={() => { selectView('operations'); inspect(item); }}>
                <Bell aria-hidden="true" /><div><strong>{item.name}</strong><small>{item.status === 'Top 3' ? 'Dans ton Top 3 du jour' : 'Tâche prioritaire'}</small></div><ArrowRight aria-hidden="true" />
              </button>
            ))}
            {attention.length === 0 && <p className="gd-empty">Rien d’urgent : tout est à jour.</p>}
          </div>
        </Dialog>
      )}
      {workItem && (
        <Dialog key={workItem.id} title={workItem.name} close={close}>
          <Badge status={workItem.status} />
          <p className="gd-work-dialog-description">{workItem.description}</p>
          <dl className="gd-work-facts">
            <div><dt>{workItem.task ? 'Projet' : 'Dossier'}</dt><dd>{workItem.tool}</dd></div>
            <div><dt>Semaine</dt><dd>{workItem.task ? b.week?.name || b.week?.title || '—' : '—'}</dd></div>
            <div><dt>Heure</dt><dd>{workItem.task?.time ?? '—'}</dd></div>
          </dl>
          {workItem.task && (
            <button
              type="button"
              className="gd-primary"
              style={{ marginTop: 12 }}
              onClick={() => {
                b.toggle(workItem.task!);
                close();
              }}
            >
              {workItem.task.done ? 'Rouvrir la tâche' : 'Marquer comme faite'} <Check aria-hidden="true" />
            </button>
          )}
        </Dialog>
      )}
    </div>
  );
}
