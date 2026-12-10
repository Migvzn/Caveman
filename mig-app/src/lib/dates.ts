export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function pad2(n: number) {
  return n < 10 ? '0' + n : String(n);
}

export function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Midi, pour que les changements d'heure ne fassent jamais sauter un jour */
export function parseIso(iso: string) {
  return new Date(iso + 'T12:00:00');
}

export function addDays(iso: string, n: number) {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function mondayOf(iso: string) {
  const d = parseIso(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return isoDate(d);
}

export function today() {
  return isoDate(new Date());
}

/** « Jeudi 10 décembre » */
export function longDay(iso: string) {
  const d = parseIso(iso);
  return cap(JOURS[d.getDay()]) + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()];
}

/** « 7 déc. » */
export function shortDate(iso: string) {
  const d = parseIso(iso);
  return d.getDate() + ' ' + MOIS_COURT[d.getMonth()];
}

/** « 7 – 13 déc. » ou « 30 nov. – 6 déc. » */
export function rangeLabel(start: string, end: string) {
  const a = parseIso(start);
  const b = parseIso(end);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} ${MOIS_COURT[b.getMonth()]}`;
  return `${shortDate(start)} – ${shortDate(end)}`;
}

export function relTime(ms: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return 'à l’instant';
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return `il y a ${d} j`;
}
