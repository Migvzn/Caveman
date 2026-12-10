export type Task = {
  /** Ligne du fichier (0 = première) */
  line: number;
  /** La ligne telle quelle, pour la retrouver si le fichier a bougé */
  raw: string;
  done: boolean;
  /** Texte affiché, sans case, liens [[…]] ni heure */
  label: string;
  /** Projets liés par [[…]] */
  projects: string[];
  /** Marquée ⭐, 🔥, !!, #top ou #prio */
  prio: boolean;
  /** « 10:00 » si la tâche donne une heure */
  time: string | null;
};

export type Week = {
  title: string;
  /** Ce qui suit « · » dans le titre, s'il y en a */
  name: string;
  line: number;
  start: string | null;
  end: string | null;
  tasks: Task[];
};

export type ProjectInfo = {
  path: string;
  name: string;
  statut: string;
  domaine: string;
  next: string;
  last: string;
  tags: string[];
  /** Cases de la note du projet elle-même */
  done: number;
  total: number;
};

export type NoteRef = { path: string; name: string; sha: string };

export type Snapshot = {
  source: 'demo' | 'github';
  planning: { text: string; sha: string | null } | null;
  projects: ProjectInfo[];
  journal: NoteRef[];
  inbox: NoteRef[];
  loadedAt: number;
};

export type Conn = { owner: string; repo: string; branch: string; token: string };
