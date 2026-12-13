import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isoDate, mondayOf, pad2, today } from '../lib/dates';
import { DEMO_NOTES, demoSnapshot } from './demo';
import { GhError, errorText, getBlob, getFile, listTree, putFile, type TreeEntry } from './github';
import { addTaskToWeek, parsePlanning, parseProject, splitFrontmatter, toggleTaskInText } from './parse';
import type { Conn, NoteRef, ProjectInfo, Snapshot, Task, Week } from './types';

export const PLANNING = '05 Pilotage/Planning.md';
const INBOX = '00 Boîte de réception/';
const PROJECTS = '01 Projets/';
const JOURNAL = /^50 Journal\/(\d{4}-\d{2}-\d{2})\.md$/;
const LS = { conn: 'mig.conn', snap: 'mig.snapshot', blobs: 'mig.blobs' };

function readJson<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage plein ou refusé : on continue sans cache */
  }
}

async function loadFromGithub(conn: Conn): Promise<Snapshot> {
  const tree = await listTree(conn);
  const cache = readJson<Record<string, string>>(LS.blobs, {});
  const used: Record<string, string> = {};
  const text = async (sha: string) => {
    const t = cache[sha] ?? (await getBlob(conn, sha));
    used[sha] = t;
    return t;
  };
  const md = tree.filter((t) => t.type === 'blob' && t.path.endsWith('.md'));
  const plan = md.find((t) => t.path === PLANNING);
  const projFiles = md.filter((t) => t.path.startsWith(PROJECTS));
  const [planText, projTexts] = await Promise.all([plan ? text(plan.sha) : Promise.resolve(null), Promise.all(projFiles.map((f) => text(f.sha)))]);
  const ref = (t: TreeEntry): NoteRef => ({ path: t.path, name: t.path.split('/').pop()!.replace(/\.md$/, ''), sha: t.sha });
  writeJson(LS.blobs, used);
  return {
    source: 'github',
    planning: plan && planText != null ? { text: planText, sha: plan.sha } : null,
    projects: projFiles.map((f, i) => parseProject(f.path, projTexts[i])).filter((p): p is ProjectInfo => !!p),
    journal: md.filter((t) => JOURNAL.test(t.path)).map(ref),
    inbox: md.filter((t) => t.path.startsWith(INBOX)).map(ref),
    loadedAt: Date.now(),
  };
}

export type Notice = { id: number; text: string; kind: 'ok' | 'error' };

type VaultCtx = {
  snap: Snapshot;
  weeks: Week[];
  conn: Conn | null;
  syncing: boolean;
  error: string | null;
  notice: Notice | null;
  refresh: () => Promise<void>;
  toggle: (task: Task) => void;
  addTask: (label: string, project?: string, weekStart?: string) => void;
  addNote: (text: string) => void;
  addProject: (name: string, text: string) => boolean;
  readNote: (ref: NoteRef) => Promise<string>;
  connect: (c: Conn) => Promise<boolean>;
  disconnect: () => void;
  notify: (text: string, kind?: Notice['kind']) => void;
};

const Ctx = createContext<VaultCtx | null>(null);

export function useVault() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useVault hors de VaultProvider');
  return v;
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [conn, setConn] = useState<Conn | null>(() => readJson<Conn | null>(LS.conn, null));
  const [snap, setSnap] = useState<Snapshot>(() => {
    const saved = readJson<Snapshot | null>(LS.snap, null);
    const want = readJson<Conn | null>(LS.conn, null) ? 'github' : 'demo';
    return saved && saved.source === want ? saved : demoSnapshot();
  });
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const localNotes = useRef<Record<string, string>>({});
  const connRef = useRef(conn);
  connRef.current = conn;

  useEffect(() => {
    writeJson(LS.snap, snap);
  }, [snap]);

  const notify = useCallback((text: string, kind: Notice['kind'] = 'ok') => setNotice({ id: Date.now(), text, kind }), []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.kind === 'error' ? 4200 : 2200);
    return () => clearTimeout(t);
  }, [notice]);

  const refresh = useCallback(async () => {
    const c = connRef.current;
    if (!c) return;
    if (pending.current > 0) return;
    setSyncing(true);
    try {
      const s = await loadFromGithub(c);
      if (pending.current === 0) setSnap(s);
      setError(null);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSyncing(false);
    }
  }, []);

  /* Synchronise à l'ouverture, au retour dans l'app et toutes les 2 minutes tant qu'elle est ouverte */
  useEffect(() => {
    if (!conn) return;
    refresh();
    const onVis = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVis);
    const iv = setInterval(() => document.visibilityState === 'visible' && refresh(), 120_000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(iv);
    };
  }, [conn, refresh]);

  /** Les écritures passent l'une après l'autre ; l'affichage change tout de suite */
  const write = useCallback(
    (fn: (c: Conn) => Promise<void>, onFail: () => void) => {
      const c = connRef.current;
      if (!c) return;
      pending.current++;
      queue.current = queue.current
        .then(() => fn(c))
        .catch((e) => {
          onFail();
          notify(errorText(e), 'error');
        })
        .finally(() => {
          pending.current--;
          if (pending.current === 0) refresh();
        });
    },
    [notify, refresh],
  );

  const setPlanningText = (fn: (text: string) => string | null) =>
    setSnap((s) => {
      const out = fn(s.planning?.text ?? '');
      return out == null ? s : { ...s, planning: { text: out, sha: s.planning?.sha ?? null } };
    });

  const toggle = useCallback(
    (task: Task) => {
      setPlanningText((t) => toggleTaskInText(t, task));
      write(
        async (c) => {
          const f = await getFile(c, PLANNING);
          if (!f) throw new Error('Le planning n’est plus dans le coffre.');
          const next = toggleTaskInText(f.text, task);
          if (next == null) throw new Error('Tâche introuvable : le planning a changé sur le Mac.');
          await putFile(c, PLANNING, next, f.sha, `Mig : ${task.done ? 'décoche' : 'coche'} « ${task.label} »`);
        },
        () => setPlanningText((t) => toggleTaskInText(t, { ...task, raw: task.raw.replace(/\[([ xX])\]/, (_m, ch: string) => (ch === ' ' ? '[x]' : '[ ]')) })),
      );
    },
    [write],
  );

  const addTask = useCallback(
    (label: string, project?: string, weekStart?: string) => {
      const clean = label.replace(/\s+/g, ' ').replace(/^[-*+]\s*(\[[ xX]\]\s*)?/, '').trim();
      if (!clean) return;
      const line = '- [ ] ' + clean + (project ? ` — [[${project}]]` : '');
      const start = weekStart ?? mondayOf(today());
      const before = snap.planning;
      setPlanningText((t) => addTaskToWeek(t || '# Planning\n', start, line));
      notify('Ajouté au planning');
      write(
        async (c) => {
          const f = await getFile(c, PLANNING);
          const next = addTaskToWeek(f?.text || '# Planning\n', start, line);
          await putFile(c, PLANNING, next, f?.sha ?? null, `Mig : ajoute « ${clean} »`);
        },
        () => setSnap((s) => ({ ...s, planning: before })),
      );
    },
    [write, notify, snap.planning],
  );

  const addNote = useCallback(
    (text: string) => {
      const body = text.trim();
      if (!body) return;
      const now = new Date();
      const base = `${isoDate(now)} ${pad2(now.getHours())}h${pad2(now.getMinutes())}`;
      let path = `${INBOX}${base}.md`;
      const ref: NoteRef = { path, name: base, sha: '' };
      localNotes.current[path] = body + '\n';
      setSnap((s) => ({ ...s, inbox: [...s.inbox.filter((n) => n.path !== path), ref] }));
      notify('Note ajoutée à la boîte de réception');
      write(
        async (c) => {
          try {
            await putFile(c, path, body + '\n', null, `Mig : note « ${body.slice(0, 40)} »`);
          } catch (e) {
            if (!(e instanceof GhError && e.status === 422)) throw e;
            path = `${INBOX}${base}-${pad2(now.getSeconds())}.md`;
            await putFile(c, path, body + '\n', null, `Mig : note « ${body.slice(0, 40)} »`);
          }
        },
        () => setSnap((s) => ({ ...s, inbox: s.inbox.filter((n) => n.path !== ref.path) })),
      );
    },
    [write, notify],
  );

  /** Crée la fiche d'un nouveau projet (01 Projets/<Nom>/<Nom>.md). Renvoie false si une fiche porte déjà ce nom. */
  const addProject = useCallback(
    (name: string, text: string) => {
      const clean = name.replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!clean) return false;
      const path = `${PROJECTS}${clean}/${clean}.md`;
      if (snap.projects.some((p) => p.path.toLowerCase() === path.toLowerCase())) {
        notify(`Une fiche « ${clean} » existe déjà`, 'error');
        return false;
      }
      const info = parseProject(path, text);
      if (!info) return false;
      localNotes.current[path] = text;
      setSnap((s) => ({ ...s, projects: [...s.projects, info] }));
      notify(`Fiche « ${clean} » créée`);
      write(
        async (c) => {
          await putFile(c, path, text, null, `Mig : nouveau projet « ${clean} »`);
        },
        () => setSnap((s) => ({ ...s, projects: s.projects.filter((p) => p.path !== path) })),
      );
      return true;
    },
    [write, notify, snap.projects],
  );

  const readNote = useCallback(async (ref: NoteRef) => {
    const local = localNotes.current[ref.path] ?? DEMO_NOTES[ref.path];
    const c = connRef.current;
    if (!c) return local ?? '';
    const cache = readJson<Record<string, string>>(LS.blobs, {});
    if (ref.sha && cache[ref.sha]) return cache[ref.sha];
    if (ref.sha) return getBlob(c, ref.sha);
    const f = await getFile(c, ref.path);
    return f?.text ?? local ?? '';
  }, []);

  const connect = useCallback(
    async (c: Conn) => {
      setSyncing(true);
      try {
        const s = await loadFromGithub(c);
        writeJson(LS.conn, c);
        setConn(c);
        setSnap(s);
        setError(null);
        notify('Coffre connecté');
        return true;
      } catch (e) {
        notify(errorText(e), 'error');
        return false;
      } finally {
        setSyncing(false);
      }
    },
    [notify],
  );

  const disconnect = useCallback(() => {
    localStorage.removeItem(LS.conn);
    localStorage.removeItem(LS.blobs);
    setConn(null);
    setSnap(demoSnapshot());
    setError(null);
  }, []);

  const weeks = useMemo(() => parsePlanning(snap.planning?.text ?? ''), [snap.planning?.text]);

  const value: VaultCtx = { snap, weeks, conn, syncing, error, notice, refresh, toggle, addTask, addNote, addProject, readNote, connect, disconnect, notify };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { splitFrontmatter };
