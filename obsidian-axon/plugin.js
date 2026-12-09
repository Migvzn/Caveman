/* Sillage (plugin « axon ») : le tableau de bord du cahier des charges dans Obsidian. Il lit le planning
   (05 Pilotage/Planning.md) et les fiches projet du coffre, et dessine l'avancement en cartes « bento ».
   Il ajoute la Planète (planet.js), la vue graphique des projets : leurs notes et leurs tâches sont les
   pierres de l'anneau. build.mjs assemble ce fichier, planet.js et three.js dans main.js. */
'use strict';

var obsidian = require('obsidian');

var VIEW_TYPE = 'axon-hub';
var STATUTS = [
  { key: 'actif', label: 'Actifs' },
  { key: 'en pause', label: 'En pause' },
  { key: 'idée', label: 'Idées' },
  { key: 'archivé', label: 'Archivés' }
];

/* ==================================================================== données du coffre */

var PLANNING = '05 Pilotage/Planning.md';
var VIEW_PLANET = 'axon-planet';
var mountPlanet = require('./planet.js').mountPlanet;
/* Le cahier des charges de Mig ; l'ancien nom reste lu si la note n'a pas été renommée */
var CAHIERS = ['05 Pilotage/Cahier des charges — Mig.md', '05 Pilotage/Cahier des charges.md'];
var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
function slug(s) { return norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-'); }
function pad2(n) { return n < 10 ? '0' + n : String(n); }
function asList(v) {
  if (v == null) return [];
  if (Array.isArray(v)) return v.map(String);
  return String(v).split(/[,\s]+/).filter(Boolean);
}
function statutRank(s) {
  for (var i = 0; i < STATUTS.length; i++) if (STATUTS[i].key === s) return i;
  return STATUTS.length;
}
function isTemplate(file) { return file.path.indexOf('90 Modèles/') === 0; }

function collect(app) {
  var files = app.vault.getMarkdownFiles();
  var projects = [];
  files.forEach(function (f) {
    if (isTemplate(f)) return;
    var cache = app.metadataCache.getFileCache(f);
    var fm = cache && cache.frontmatter;
    if (!fm || norm(fm.type) !== 'projet') return;
    projects.push({
      file: f,
      name: f.basename,
      statut: norm(fm.statut) || 'idée',
      domaine: fm.domaine ? String(fm.domaine) : '',
      next: fm.prochaine_etape ? String(fm.prochaine_etape) : '',
      last: fm.derniere_activite ? String(fm.derniere_activite).slice(0, 10) : '',
      tags: asList(fm.tags).map(function (t) { return norm(t).replace(/^#/, ''); })
                           .filter(function (t) { return t && t !== 'projet'; }),
      cover: fm.couverture || fm.cover || fm.image || fm.banner || null
    });
  });
  projects.sort(function (a, b) {
    return statutRank(a.statut) - statutRank(b.statut)
      || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0)
      || a.name.localeCompare(b.name, 'fr');
  });
  var recent = files.filter(function (f) { return !isTemplate(f); })
                    .sort(function (a, b) { return b.stat.mtime - a.stat.mtime; })
                    .slice(0, 3);
  return { notes: files.length, projects: projects, recent: recent };
}

/* Planning : une section par semaine, « ## AAAA-MM-JJ → AAAA-MM-JJ », puis des tâches
   « - [ ] Ce qu'il faut faire — [[Projet]] ». */
function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function frDate(iso) { var d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + MOIS[d.getMonth()]; }

function parsePlanning(text) {
  var weeks = [];
  var cur = null;
  var link = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g;
  text.split('\n').forEach(function (line, i) {
    var h = /^##\s+(.*)$/.exec(line);
    if (h) {
      var dates = h[1].match(/\d{4}-\d{2}-\d{2}/g) || [];
      var after = h[1].split('·').slice(1).join('·').trim();
      cur = { title: h[1].trim(), name: after, line: i, start: dates[0] || null, end: dates[1] || (dates[0] ? addDays(dates[0], 6) : null), tasks: [] };
      weeks.push(cur);
      return;
    }
    var t = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (!t || !cur) return;
    var projects = [], names = [];
    var m;
    link.lastIndex = 0;
    while ((m = link.exec(t[2]))) {
      projects.push(m[1].trim().split('/').pop());
      names.push((m[2] || m[1]).trim().split('/').pop());
    }
    var label = t[2].replace(/\s*[—–-]\s*(\[\[[^\]]+\]\][\s,·]*)+$/, '')
                    .replace(link, function (all, target, alias) { return alias || target.split('/').pop(); })
                    .replace(/`/g, '').trim();
    cur.tasks.push({ line: i, raw: line, done: t[1] !== ' ', label: label, projects: projects, names: names });
  });
  return weeks;
}

/* Semaine de référence : celle qui contient aujourd'hui, sinon la prochaine, sinon la dernière */
function weekIndex(weeks, t) {
  var i;
  for (i = 0; i < weeks.length; i++) if (weeks[i].start <= t && t <= weeks[i].end) return i;
  for (i = 0; i < weeks.length; i++) if (weeks[i].start > t) return i;
  return weeks.length - 1;
}

/* Ajoute une ligne à la fin d'une semaine du planning, repérée par sa date de début ; null si elle n'existe plus */
function insertInWeek(text, start, line) {
  var w = parsePlanning(text).filter(function (x) { return x.start === start; })[0];
  if (!w) return null;
  var lines = text.split('\n');
  var at = w.tasks.length ? w.tasks[w.tasks.length - 1].line + 1 : w.line + 1;
  lines.splice(at, 0, line);
  return lines.join('\n');
}

/* Toute modification du planning passe par ici : fn reçoit le texte et rend le nouveau texte, ou null
   si la ligne visée n'existe plus (le fichier reste alors tel quel). Rend true si la modification a eu lieu. */
function planningEdit(app, fn) {
  var pf = app.vault.getAbstractFileByPath(PLANNING);
  if (!pf) { new obsidian.Notice('Pas de planning : ' + PLANNING); return Promise.resolve(false); }
  var failed = false;
  return app.vault.process(pf, function (data) {
    var out = fn(data);
    if (out == null) { failed = true; return data; }
    return out;
  }).then(function () { return !failed; });
}

/* Coche ou décoche une tâche, à sa place attendue ou, si le fichier a bougé, là où elle se trouve */
function toggleTask(text, task) {
  var lines = text.split('\n');
  var i = lines[task.line] === task.raw ? task.line : lines.indexOf(task.raw);
  if (i < 0) return null;
  lines[i] = lines[i].replace(/\[([ xX])\]/, function (m, c) { return c === ' ' ? '[x]' : '[ ]'; });
  return lines.join('\n');
}

/* Retire la ligne d'une tâche, à sa place attendue ou, si le fichier a bougé, là où elle se trouve */
function removeTask(text, task) {
  var lines = text.split('\n');
  var i = lines[task.line] === task.raw ? task.line : lines.indexOf(task.raw);
  if (i < 0) return null;
  lines.splice(i, 1);
  return lines.join('\n');
}

var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function range(w) {
  var a = new Date(w.start + 'T12:00:00'), b = new Date(w.end + 'T12:00:00');
  return a.getMonth() === b.getMonth()
    ? a.getDate() + ' → ' + b.getDate() + ' ' + MOIS[b.getMonth()]
    : a.getDate() + ' ' + MOIS[a.getMonth()] + ' → ' + b.getDate() + ' ' + MOIS[b.getMonth()];
}

function ago(ms) {
  var s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min';
  if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
  if (s < 86400 * 30) return 'il y a ' + Math.round(s / 86400) + ' j';
  return new Date(ms).toISOString().slice(0, 10);
}

/* ==================================================================== interface */

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function action(node, fn) {
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.addEventListener('click', fn);
  node.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
  });
  return node;
}

/* Le signe de Sillage : un cercle et une comète qui laisse sa traînée */
function mark() {
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('aria-hidden', 'true');
  function add(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    svg.appendChild(n);
  }
  add('circle', { cx: '20', cy: '20', r: '18.5', fill: 'none', stroke: '#fff', 'stroke-width': '1.2' });
  add('path', { d: 'M8.5 29.5 C 13 21, 20.5 15, 30 12.2', fill: 'none', stroke: '#fff', 'stroke-width': '1.4', 'stroke-linecap': 'round' });
  add('path', { d: 'M11 32.5 C 16.5 25.5, 23 21, 30.5 18.5', fill: 'none', stroke: '#fff', 'stroke-opacity': '0.45', 'stroke-width': '1', 'stroke-linecap': 'round' });
  add('circle', { cx: '30.4', cy: '12.1', r: '2.6', fill: '#fff' });
  return svg;
}

function svgEl(tag, attrs, parent) {
  var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
  if (parent) parent.appendChild(n);
  return n;
}

/* ==================================================================== tableau de bord */
/* Mise en page reprise du modèle « Finance Bento » (vasnev.art), fourni par l'utilisateur : cartes arrondies
   en dégradé, chiffre en points, flux empilé, jauge en traits, vagues en miroir, colonnes en gélule,
   infobulle. Tout est redessiné ici en DOM et SVG, avec les données du planning et des fiches projet. */

var COL = { done: '#FFFFFF', open: '#A9B2FF', late: '#FFB37A' };
var ACC = '#E8FF1F', T2 = 'rgba(255,255,255,.56)', T3 = 'rgba(255,255,255,.38)', HAIR = 'rgba(255,255,255,.14)';
var MONO = 'ui-monospace, SF Mono, Menlo, monospace';
var MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
var GR = {
  blue: { top: '#6f5ff0', base: '#2e43ff', bottom: '#6d7dff', core: '#05082a' },
  graph: { top: '#9a9aa8', base: '#3a3a44', bottom: '#55555f', core: '#060608' },
  pink: { top: '#e2558f', base: '#ff2a85', bottom: '#ff6aa8', core: '#3a031c' },
  copper: { top: '#b8693f', base: '#c2683a', bottom: '#dc8a5c', core: '#1d0b05' },
  green: { top: '#3f9e78', base: '#36956f', bottom: '#58b58c', core: '#061d15' },
  lime: { top: '#f4ffb8', base: '#c4e600', bottom: '#d9f23a', core: '#e8ff1f' }
};
/* Chiffres en points, 5 × 7 */
var DOTS = {
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'], ' ': ['00', '00', '00', '00', '00', '00', '00']
};

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function ease(t) { return 1 - Math.pow(1 - t, 3); }
function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
function shortDate(iso) { var d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + MOIS_COURT[d.getMonth()]; }
function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
function shortName(name) { return String(name).split(/[\s.]+/)[0].slice(0, 4); }
function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
function smoothPath(P, move) {
  var d = (move === false ? 'L' : 'M') + P[0][0] + ',' + P[0][1];
  for (var i = 0; i < P.length - 1; i++) {
    var p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, k = 0.17;
    d += 'C' + (p1[0] + (p2[0] - p0[0]) * k) + ',' + (p1[1] + (p2[1] - p0[1]) * k) + ' ' +
      (p2[0] - (p3[0] - p1[0]) * k) + ',' + (p2[1] - (p3[1] - p1[1]) * k) + ' ' + p2[0] + ',' + p2[1];
  }
  return d;
}
function polar(r, a) { return [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]; }
function gradient(g) {
  return '<div class="g" style="background:linear-gradient(180deg,' + g.top + ' 0%,' + g.base + ' 36%,' + g.base + ' 74%,' + g.bottom + ' 100%)"></div>' +
    '<div class="core" style="background:' + g.core + '"></div>';
}
/* Rangée de petits traits, allumés jusqu'à la fraction f */
function ticks(W, f, n, opts) {
  opts = opts || {};
  var s = '';
  for (var i = 0; i < n; i++) {
    var x = 1 + i * (W - 2) / (n - 1), on = f > 0 && i / (n - 1) <= f;
    s += '<line x1="' + x + '" x2="' + x + '" y1="' + (i % (opts.every || 6) === 0 ? 0 : (opts.short || 4)) + '" y2="' + (opts.h || 12) +
      '" stroke="' + (on ? (opts.on || ACC) : 'rgba(255,255,255,.28)') + '" stroke-width="1.6" stroke-linecap="round"/>';
  }
  return s;
}

/* Chiffres du planning : par semaine, par projet, et les tâches à venir */
function analyse(weeks, today) {
  var A = { rows: [], total: 0, done: 0, late: 0, now: 0, later: 0, lateTasks: [], upcoming: [], proj: {}, cur: weekIndex(weeks, today) };
  weeks.forEach(function (w, i) {
    var r = { w: w, total: w.tasks.length, done: 0, open: 0, late: 0 };
    w.tasks.forEach(function (t) {
      t.week = w;
      A.total++;
      if (t.done) { r.done++; A.done++; }
      else if (w.end < today) { r.late++; A.late++; A.lateTasks.push(t); }
      else { r.open++; if (i === A.cur) A.now++; else A.later++; A.upcoming.push(t); }
      t.projects.forEach(function (name) {
        var p = A.proj[name] || (A.proj[name] = { done: 0, total: 0, open: 0, next: null, perWeek: weeks.map(function () { return 0; }) });
        p.total++;
        p.perWeek[i]++;
        if (t.done) p.done++;
        else { p.open++; if (!p.next && w.end >= today) p.next = t; }
      });
    });
    A.rows.push(r);
  });
  A.lateTasks.forEach(function (t) { t.projects.forEach(function (n) { if (!A.proj[n].next) A.proj[n].next = t; }); });
  return A;
}

/* Les méthodes et champs propres à la vue commencent par « ax » : Obsidian appelle lui-même des méthodes
   de View (open, close, ...), et une méthode du même nom ici les remplacerait. */
class AxonView extends obsidian.ItemView {
  constructor(leaf) {
    super(leaf);
    this.axData = null;
    this.axPlanning = [];
    this.axWeekSel = null;
    this.axDraft = { text: '', project: '' };
    this.axFocusAdd = false;
    this.axAnimated = false;
    this.axPrev = {};
    this.axRedraw = null;
    this.axFrames = new Set();
    this.axRefresh = obsidian.debounce(this.axRender.bind(this), 400, true);
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'Sillage'; }
  getIcon() { return 'layout-dashboard'; }

  async onOpen() {
    var root = this.contentEl;
    while (root.firstChild) root.removeChild(root.firstChild);
    root.classList.add('axon-root');
    this.axHub = el('div', 'slg');
    root.appendChild(this.axHub);

    var self = this, rz = 0, lastW = 0;
    this.axRO = new ResizeObserver(function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        if (!self.axHub || !self.axHub.clientWidth) return;
        if (self.axDirty) { lastW = self.axHub.clientWidth; self.axPaint(); return; }
        if (self.axHub.clientWidth === lastW) return;
        lastW = self.axHub.clientWidth;
        if (self.axRedraw) self.axRedraw();
      }, 120);
    });
    this.axRO.observe(this.axHub);
    this.axRender();

    this.registerEvent(this.app.metadataCache.on('changed', this.axRefresh));
    this.registerEvent(this.app.metadataCache.on('resolved', this.axRefresh));
    this.registerEvent(this.app.vault.on('rename', this.axRefresh));
    this.registerEvent(this.app.vault.on('delete', this.axRefresh));
  }

  async onClose() {
    if (this.axRefresh.cancel) this.axRefresh.cancel();
    if (this.axRO) this.axRO.disconnect();
    this.axStopAnim();
    this.axHub = null;
  }

  axRAF(cb) {
    var self = this;
    var id = requestAnimationFrame(function (t) { self.axFrames.delete(id); if (self.axHub) cb(t); });
    this.axFrames.add(id);
    return id;
  }
  axStopAnim() { this.axFrames.forEach(function (id) { cancelAnimationFrame(id); }); this.axFrames.clear(); }

  axOpen(path) { this.app.workspace.openLinkText(path, '', 'tab'); }
  axRun(id) { this.app.commands.executeCommandById(id); }
  axExists(path) { return !!this.app.vault.getAbstractFileByPath(path); }
  /* Chemin du cahier des charges et sa personne (propriété « pour » de la note) */
  axCahier() {
    for (var i = 0; i < CAHIERS.length; i++) {
      var f = this.app.vault.getAbstractFileByPath(CAHIERS[i]);
      if (!f) continue;
      var c = this.app.metadataCache.getFileCache(f);
      var pour = c && c.frontmatter && c.frontmatter.pour;
      return { path: CAHIERS[i], pour: typeof pour === 'string' && pour.trim() ? pour.trim() : null };
    }
    return null;
  }
  axOpenWeek(w) {
    this.app.workspace.openLinkText(w ? PLANNING.replace(/\.md$/, '') + '#' + w.title : PLANNING, '', 'tab');
  }

  /* Relit le coffre et le planning, puis redessine */
  axRender() {
    if (!this.axHub) return;
    var self = this;
    this.axData = collect(this.app);
    var pf = this.app.vault.getAbstractFileByPath(PLANNING);
    if (pf && pf.stat) {
      this.app.vault.cachedRead(pf).then(function (text) { self.axPlanning = parsePlanning(text); }, function () { self.axPlanning = []; })
        .then(function () { if (self.axHub) self.axPaint(); });
    } else {
      this.axPlanning = [];
      this.axPaint();
    }
  }

  /* Toute modification du planning passe par ici : fn reçoit le texte et rend le nouveau texte,
     ou null si la ligne visée n'existe plus (le fichier reste alors tel quel). */
  axEdit(fn) { return planningEdit(this.app, fn); }

  axToggle(task) {
    var self = this;
    this.axEdit(function (data) { return toggleTask(data, task); }).then(function () { self.axRender(); });
  }

  axMove(task, start) {
    var self = this;
    this.axEdit(function (data) {
      var rest = removeTask(data, task);
      return rest == null ? null : insertInWeek(rest, start, task.raw);
    }).then(function (ok) {
      if (!ok) new obsidian.Notice('Tâche introuvable dans le planning : il a changé entre-temps.');
      self.axRender();
    });
  }

  axAdd(start) {
    var text = this.axDraft.text.replace(/\s+/g, ' ').replace(/^[-*+]\s*(\[[ xX]\]\s*)?/, '').trim();
    if (!text) { if (this.axInput) this.axInput.focus(); return; }
    var proj = this.axDraft.project;
    var link = proj ? ' — [[' + proj + ']]' : '';
    var line = '- [ ] ' + text + link;
    var self = this;
    this.axEdit(function (data) { return insertInWeek(data, start, line); }).then(function (ok) {
      if (ok) self.axDraft.text = '';
      else new obsidian.Notice('Cette semaine n\'est plus dans le planning.');
      self.axFocusAdd = true;
      self.axRender();
    });
  }

  axPaint() {
    var self = this;
    /* Onglet caché (largeur nulle) : on dessinera quand il réapparaît */
    if (!this.axHub.clientWidth) { this.axDirty = true; return; }
    this.axDirty = false;
    var d = this.axData;
    var weeks = (this.axPlanning || []).filter(function (w) { return w.start; });
    var today = isoDate(new Date());
    var A = analyse(weeks, today);
    var cur = A.cur, sel = cur;
    for (var k = 0; k < weeks.length; k++) if (weeks[k].start === this.axWeekSel) sel = k;
    var curWeek = cur >= 0 ? weeks[cur] : null;
    var week = sel >= 0 ? weeks[sel] : null;
    var isNow = function (w) { return w.start <= today && today <= w.end; };
    var hasPlanning = this.axExists(PLANNING);
    var anim = !this.axAnimated && !reduceMotion();
    var prev = this.axPrev;
    var RAF = this.axRAF.bind(this);

    var root = this.contentEl;
    var scroll = root.scrollTop;
    var hadFocus = !!this.axInput && document.activeElement === this.axInput;
    this.axStopAnim();
    var hub = this.axHub;
    hub.textContent = '';
    this.axInput = null;
    var redraws = [];

    /* projets suivis : tout sauf les archivés */
    var scoped = d.projects.filter(function (p) { return p.statut !== 'archivé'; });
    var cahier = this.axCahier();
    var stat = function (p) { return A.proj[p.name] || { done: 0, total: 0, open: 0, next: null, perWeek: [] }; };

    /* ---------------------------------------------------------- barre du haut */
    var now = new Date();
    var top = el('div', 'top');
    var h1 = el('h1', null, 'Cahier des charges');
    h1.appendChild(el('span', null, (cahier && cahier.pour ? cahier.pour : 'Sillage') + ' · ' + JOURS[now.getDay()] + ' ' + now.getDate() + ' ' + MOIS[now.getMonth()]));
    top.appendChild(h1);
    var ava = el('div', 'ava');
    ava.appendChild(mark());
    top.appendChild(ava);
    hub.appendChild(top);

    var grid = el('div', 'grid' + (anim ? '' : ' in still'));
    hub.appendChild(grid);
    var tip = el('div', 'tip');
    hub.appendChild(tip);
    function showTip(x, y, title, rows) {
      tip.innerHTML = '<div class="t">' + esc(title) + '</div>' + rows.map(function (r) {
        return '<div class="r"><span>' + (r[2] ? '<i style="background:' + r[2] + '"></i>' : '') + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join('');
      tip.classList.add('on');
      var b = tip.getBoundingClientRect();
      var L = x + 16, T = y - b.height - 14;
      if (L + b.width > window.innerWidth - 8) L = x - b.width - 16;
      if (T < 8) T = y + 16;
      tip.style.left = L + 'px';
      tip.style.top = T + 'px';
    }
    function hideTip() { tip.classList.remove('on'); }

    function card(id, cls, label, grad) {
      var c = el('section', 'bento c-' + id + (cls ? ' ' + cls : ''));
      c.setAttribute('aria-label', label);
      if (grad) c.insertAdjacentHTML('beforeend', gradient(grad));
      var inner = el('div', 'in-c');
      c.appendChild(inner);
      if (grad) c.appendChild(el('div', 'rim'));
      grid.appendChild(c);
      return { card: c, inner: inner };
    }
    function tween(node, key, to, fmt, dur) {
      var from = prev[key] == null ? 0 : prev[key];
      prev[key] = to;
      if (!anim || from === to) { node.textContent = fmt(to); return; }
      var t0 = performance.now();
      (function f(n) {
        var t = Math.min(1, (n - t0) / (dur || 900));
        node.textContent = fmt(from + (to - from) * ease(t));
        if (t < 1) RAF(f);
      })(t0);
    }

    /* ---------------------------------------------------------- avancement : flux des semaines */
    var nw = card('nw', 'h1', 'Avancement du planning', GR.blue);
    nw.inner.innerHTML =
      '<div class="row hrow" style="justify-content:space-between"><div class="ttl">Avancement</div>' +
      '<div class="legend"><span><i style="background:' + COL.done + '"></i>Faites</span><span><i style="background:' + COL.open + '"></i>À faire</span><span><i style="background:' + COL.late + '"></i>En retard</span></div></div>' +
      '<div class="row nrow" style="margin-top:16px;align-items:flex-end;gap:16px"><div class="nwn"></div>' +
      '<div style="padding-bottom:6px"><div class="delta nwd"></div><div class="muted nwc" style="margin-top:3px"></div></div></div>' +
      '<svg class="nws" aria-hidden="true"></svg>';
    (function () {
      var host = nw.inner.querySelector('.nwn');
      var pitch = hub.clientWidth < 520 ? 7 : 9;
      var svg = svgEl('svg', { class: 'dots', role: 'img', 'aria-label': A.done + ' tâches faites sur ' + A.total }, host);
      var cells = [];
      for (var c = 0; c < 44; c++) for (var r = 0; r < 7; r++) {
        var ci = svgEl('circle', { cx: c * pitch + pitch / 2, cy: r * pitch + pitch / 2, r: pitch * 0.38, fill: '#fff', opacity: 0 }, svg);
        ci.style.transitionDelay = (c * 7) + 'ms';
        cells.push([c, r, ci]);
      }
      var setDots = function (text) {
        var on = {}, x = 0;
        for (var i = 0; i < text.length; i++) {
          var g = DOTS[text[i]] || DOTS[' '], w = g[0].length;
          for (var rr = 0; rr < 7; rr++) for (var kk = 0; kk < w; kk++) if (g[rr][kk] === '1') on[(x + kk) * 8 + rr] = 1;
          x += w + 1;
        }
        var used = Math.max(1, x - 1);
        cells.forEach(function (e) {
          var v = !!on[e[0] * 8 + e[1]];
          e[2].setAttribute('opacity', v ? 1 : (e[0] < used ? 0.07 : 0));
          e[2].style.transform = v ? 'none' : 'scale(.55)';
        });
        svg.setAttribute('width', used * pitch);
        svg.setAttribute('height', 7 * pitch);
        svg.setAttribute('viewBox', '0 0 ' + used * pitch + ' ' + 7 * pitch);
      };
      var from = prev.done == null ? 0 : prev.done;
      prev.done = A.done;
      if (!anim || from === A.done) { setDots(A.done + '/' + A.total); return; }
      var t0 = performance.now(), last = '';
      (function f(n) {
        var t = Math.min(1, (n - t0) / 900);
        var s = Math.round(from + (A.done - from) * ease(t)) + '/' + A.total;
        if (s !== last) { setDots(s); last = s; }
        if (t < 1) RAF(f);
      })(t0);
    })();
    var doneNow = curWeek ? curWeek.tasks.filter(function (t) { return t.done; }).length : 0;
    nw.inner.querySelector('.nwd').textContent = doneNow
      ? '↑ ' + plural(doneNow, 'faite', 'faites') + ' cette semaine'
      : pct(A.done, A.total) + ' % fait';
    nw.inner.querySelector('.nwc').textContent = A.total
      ? plural(A.total, 'tâche', 'tâches') + ' au planning, jusqu\'au ' + frDate(weeks[weeks.length - 1].end)
      : (hasPlanning ? 'Le planning n\'a pas encore de semaine datée' : 'Pas encore de planning');
    var nwGrow = anim ? 0 : 1;
    function drawNW() {
      var svg = nw.inner.querySelector('.nws'), W = nw.card.clientWidth, Hh = 226, topPad = 26, bot = 26, mid = topPad + (Hh - topPad - bot) / 2;
      if (W < 120) return; /* carte cachée : rien à dessiner */
      svg.setAttribute('width', W);
      svg.setAttribute('height', Hh);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
      var D = A.rows.slice();
      if (!D.length) { svg.innerHTML = '<line x1="0" x2="' + W + '" y1="' + mid + '" y2="' + mid + '" stroke="rgba(255,255,255,.35)"/>'; return; }
      if (D.length === 1) D.push(D[0]);
      var n = D.length, tots = D.map(function (p) { return p.total; });
      var mx = Math.max.apply(null, tots), mn = Math.min.apply(null, tots);
      var floor = mn - Math.max((mx - mn) * 0.9, mx * 0.6), half = (Hh - topPad - bot) / 2;
      var g = ease(nwGrow);
      var X = function (i) { return -20 + i / (n - 1) * (W + 40); };
      var lay = D.map(function (p) {
        var th = p.total ? ((p.total - floor) / (mx - floor)) * half * 2 : 6;
        var q = p.total ? th * g / 2 / p.total : 0;
        var f = p.done * q, s = p.open * q, c = p.late * q;
        return { f: f, fs: f + s, fsc: f + s + (p.total ? c : 3 * g) };
      });
      var band = function (key) {
        var T = D.map(function (p, i) { return [X(i), mid - lay[i][key]]; });
        var B = D.map(function (p, i) { return [X(i), mid + lay[i][key]]; }).reverse();
        return smoothPath(T) + smoothPath(B, false) + 'Z';
      };
      var marks = [Math.round((n - 1) * 0.18), Math.round((n - 1) * 0.55), n - 1].filter(function (v, i, a) { return a.indexOf(v) === i; });
      var uid = 'nw' + Math.random().toString(36).slice(2, 7);
      svg.innerHTML =
        '<defs><linearGradient id="' + uid + 'f" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".25" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
        '<mask id="' + uid + 'm"><rect width="' + W + '" height="' + Hh + '" fill="url(#' + uid + 'f)"/></mask></defs>' +
        '<g mask="url(#' + uid + 'm)"><path d="' + band('fsc') + '" fill="' + COL.late + '" opacity=".95"/><path d="' + band('fs') + '" fill="' + COL.open + '"/><path d="' + band('f') + '" fill="' + COL.done + '" opacity=".95"/></g>' +
        marks.map(function (i, k) {
          var x = Math.min(W - 40, Math.max(40, X(i)));
          return '<g style="opacity:' + (g > 0.6 ? 1 : 0) + ';transition:opacity .4s ' + (k * 0.08) + 's">' +
            '<line x1="' + x + '" x2="' + x + '" y1="' + (topPad - 4) + '" y2="' + (Hh - bot + 4) + '" stroke="rgba(0,0,0,.55)" stroke-width="1.5"/>' +
            '<rect x="' + (x - 38) + '" y="' + (topPad - 14) + '" width="76" height="22" rx="11" fill="#000"/><text x="' + x + '" y="' + (topPad + 1) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#fff" font-family="' + MONO + '">' + esc(plural(D[i].total, 'tâche', 'tâches')) + '</text>' +
            '<rect x="' + (x - 32) + '" y="' + (Hh - bot - 8) + '" width="64" height="22" rx="11" fill="#000"/><text x="' + x + '" y="' + (Hh - bot + 7) + '" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.7)" font-family="' + MONO + '">' + esc(shortDate(D[i].w.start)) + '</text></g>';
        }).join('') +
        '<line class="hl" y1="' + topPad + '" y2="' + (Hh - bot) + '" stroke="#fff" stroke-width="1.5" opacity="0"/>' +
        '<rect width="' + W + '" height="' + Hh + '" fill="transparent" class="hit"/>';
      var hit = svg.querySelector('.hit'), hl = svg.querySelector('.hl');
      hit.onpointermove = function (e) {
        var r = svg.getBoundingClientRect(), z = r.width / W, x = (e.clientX - r.left) / z;
        var i = Math.max(0, Math.min(n - 1, Math.round((x + 20) / (W + 40) * (n - 1)))), p = D[i];
        hl.setAttribute('x1', X(i)); hl.setAttribute('x2', X(i)); hl.setAttribute('opacity', 1);
        showTip(r.left + X(i) * z, r.top + (mid - lay[i].fsc) * z, (p.w.name ? p.w.name + ' · ' : '') + range(p.w),
          [['Faites', p.done, COL.done], ['À faire', p.open, COL.open], ['En retard', p.late, COL.late], ['Total', p.total]]);
      };
      hit.onpointerleave = function () { hl.setAttribute('opacity', 0); hideTip(); };
      hit.onclick = function (e) {
        var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width / W);
        var i = Math.max(0, Math.min(n - 1, Math.round((x + 20) / (W + 40) * (n - 1))));
        self.axWeekSel = D[i].w.start;
        self.axPaint();
      };
    }
    redraws.push(drawNW);
    if (anim) {
      var nt0 = performance.now();
      var growNW = function (n) { nwGrow = Math.min(1, (n - nt0) / 1100); drawNW(); if (nwGrow < 1) RAF(growNW); };
      RAF(growNW);
    }

    /* ---------------------------------------------------------- répartition : jauge en traits */
    var al = card('alloc', 'h1', 'Répartition des tâches', GR.graph);
    al.inner.innerHTML =
      '<div class="row" style="justify-content:space-between"><div class="ttl">Répartition</div><span class="chip" style="background:rgba(255,255,255,.12)">' + esc(plural(A.total, 'tâche', 'tâches')) + '</span></div>' +
      '<svg class="alg" width="300" height="168" viewBox="-150 -150 300 168" aria-hidden="true"></svg><div class="all"></div>';
    (function () {
      var parts = [['Faites', A.done, COL.done, 1], ['En retard', A.late, COL.late, 1], [curWeek && !isNow(curWeek) ? 'Semaine prochaine' : 'Cette semaine', A.now, COL.open, 1], ['Plus tard', A.later, COL.done, 0.35]];
      var n = 56, s = '', acc = 0, edges = parts.map(function (p) { acc += A.total ? p[1] / A.total : 0; return acc; });
      for (var i = 0; i <= n; i++) {
        var f = i / n, a = 180 + f * 180, j = 0;
        while (j < 3 && (f > edges[j] + 1e-9 || !parts[j][1])) j++;
        var p = A.total ? parts[j] : ['', 0, '#fff', 0.2];
        var p1 = polar(136, a), p2 = polar(i % 7 === 0 ? 112 : 118, a);
        s += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + p[2] + '" stroke-opacity="' + p[3] +
          '" stroke-width="3.2" stroke-linecap="round"' + (anim ? ' style="opacity:0;animation:slg-tk .4s ' + (i * 12) + 'ms forwards"' : '') + '/>';
      }
      s += '<text y="-22" text-anchor="middle" font-weight="200" font-size="52" fill="#fff" letter-spacing="-2">' + pct(A.done, A.total) +
        '<tspan font-size="17" dy="-24" fill="' + T2 + '">%</tspan></text><text y="0" text-anchor="middle" font-size="12" font-weight="500" fill="' + T3 + '">fait</text>';
      al.inner.querySelector('.alg').innerHTML = s;
      al.inner.querySelector('.all').innerHTML = parts.map(function (p, k) {
        return '<div class="row" style="height:27px;' + (k ? 'border-top:1px solid rgba(255,255,255,.1)' : '') + '"><i style="width:8px;height:8px;border-radius:50%;background:' + p[2] + ';opacity:' + (p[3] < 1 ? 0.5 : 1) + '"></i>' +
          '<span style="flex:1;font-size:13px;font-weight:600">' + esc(p[0]) + '</span><span class="mono muted" style="width:44px;text-align:right">' + pct(p[1], A.total) + '%</span>' +
          '<span class="mono" style="width:40px;text-align:right;font-size:13px">' + p[1] + '</span></div>';
      }).join('');
    })();

    /* ---------------------------------------------------------- tuiles */
    var t1 = card('todo', 'h2 kpi solid', 'À faire', GR.lime);
    t1.inner.innerHTML =
      '<div class="row" style="justify-content:space-between"><div class="cap">À faire</div><span class="chip">' + esc(curWeek ? (curWeek.name || 'Semaine') : 'Planning') + '</span></div>' +
      '<div class="kbig"><svg width="30" height="34" viewBox="0 0 34 40" aria-hidden="true"><path d="M5 21l8.5 8.5L29 11" fill="none" stroke="#0b0b0c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span class="big tv" style="font-size:52px">0</span><span class="unit">' + (A.now === 1 ? 'tâche' : 'tâches') + '</span></div>' +
      '<div class="kcap">' + esc(curWeek ? range(curWeek) + ' · ' + plural(doneNow, 'faite', 'faites') : 'Aucune semaine datée') + '</div>';
    tween(t1.inner.querySelector('.tv'), 'now', A.now, function (v) { return String(Math.round(v)); });

    var first = weeks.length ? weeks[0].start : null, last = weeks.length ? weeks[weeks.length - 1].end : null;
    var dayMs = 864e5, span = first ? (new Date(last) - new Date(first)) / dayMs + 1 : 0;
    var elapsed = first ? Math.min(1, Math.max(0, ((new Date(today) - new Date(first)) / dayMs) / span)) : 0;
    var daysLeft = last ? Math.max(0, Math.round((new Date(last) - new Date(today)) / dayMs)) : 0;
    var weeksLeft = weeks.filter(function (w) { return w.end >= today; }).length;
    var t2 = card('plan', 'h2 kpi glass', 'Planning');
    t2.inner.innerHTML =
      '<div class="row" style="justify-content:space-between"><div class="cap">Planning</div><span class="muted">' + esc(last ? 'fin le ' + shortDate(last) : '—') + '</span></div>' +
      '<div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span><span class="big pv" style="font-size:38px">0</span><span class="unit"> sem.</span></span>' +
      '<span class="mono" style="font-size:20px;font-weight:500"><span class="pd">0</span><span class="muted" style="font-size:12px"> j restants</span></span></div>' +
      '<svg class="pst" height="22" aria-hidden="true"></svg>';
    tween(t2.inner.querySelector('.pv'), 'weeksLeft', weeksLeft, function (v) { return String(Math.round(v)); });
    tween(t2.inner.querySelector('.pd'), 'daysLeft', daysLeft, function (v) { return String(Math.round(v)); });
    function drawPlan() {
      var svg = t2.inner.querySelector('.pst'), W = Math.max(60, t2.card.clientWidth - 48);
      svg.setAttribute('width', W);
      svg.innerHTML = ticks(W, elapsed, 36, { every: 6, short: 8, h: 20 });
    }
    redraws.push(drawPlan);

    var nextList = A.lateTasks.concat(A.upcoming).slice(0, 3);
    var t3 = card('next', 'h2 kpi glass', 'Prochaines tâches');
    t3.inner.appendChild(el('div', 'row khead')).innerHTML = '<div class="cap">Prochaines tâches</div><span class="mono muted">' + (A.late + A.now + A.later) + ' ouvertes</span>';
    var t3l = el('div', 'klist');
    nextList.forEach(function (t, i) {
      var r = el('div', 'row krow');
      var late = t.week.end < today;
      var b = el('i', 'kbadge' + (late ? ' is-late' : ''), late ? '!' : (t.names[0] || '·').charAt(0).toUpperCase());
      r.appendChild(b);
      r.appendChild(el('span', 'klabel', t.label));
      r.appendChild(el('span', 'muted mono kdate', shortDate(t.week.start)));
      r.title = (t.names[0] ? t.names[0] + ' : ' : '') + t.label + (late ? ' (en retard)' : '');
      action(r, function () { self.axOpenWeek(t.week); });
      t3l.appendChild(r);
    });
    if (!nextList.length) t3l.appendChild(el('div', 'muted', A.total ? 'Tout est fait.' : 'Rien au planning.'));
    t3.inner.appendChild(t3l);

    var prio = d.projects.filter(function (p) { return p.statut === 'actif'; })
      .sort(function (a, b) { return stat(b).open - stat(a).open; }).slice(0, 2);
    var t4 = card('prio', 'h2 kpi glass', 'Priorités');
    t4.inner.innerHTML = '<div class="row" style="justify-content:space-between"><div class="cap">Priorités</div><span class="muted">' +
      esc(plural(d.projects.filter(function (p) { return p.statut === 'actif'; }).length, 'actif', 'actifs')) + '</span></div>' +
      prio.map(function (p, k) {
        var s = stat(p);
        return '<div class="prow" data-k="' + k + '" style="margin-top:' + (k ? 14 : 16) + 'px"><div class="row" style="justify-content:space-between;font-size:13px;font-weight:600"><span>' + esc(p.name) + '</span>' +
          '<span class="mono" style="font-weight:500">' + pct(s.done, s.total) + '%<span class="muted"> de ' + esc(plural(s.total, 'tâche', 'tâches')) + '</span></span></div>' +
          '<svg width="100%" height="12" style="margin-top:8px;display:block" class="gl" data-f="' + (s.total ? s.done / s.total : 0) + '" aria-hidden="true"></svg></div>';
      }).join('');
    t4.inner.querySelectorAll('.prow').forEach(function (row) {
      var p = prio[+row.dataset.k];
      row.title = 'Ouvrir ' + p.name;
      action(row, function () { self.axOpen(p.file.path); });
    });
    function drawPrio() {
      t4.inner.querySelectorAll('.gl').forEach(function (svg) {
        var W = svg.getBoundingClientRect().width || 200;
        svg.innerHTML = ticks(W, +svg.dataset.f, 40, { every: 8, short: 4, h: 12 });
      });
    }
    redraws.push(drawPrio);

    /* ---------------------------------------------------------- tâches de la semaine */
    var tk = card('tasks', 'glass tall', 'Tâches de la semaine');
    var head = el('div', 'row hrow', null);
    head.style.justifyContent = 'space-between';
    var wTitle = !week ? 'Cette semaine' : isNow(week) ? 'Cette semaine' : week.end < today ? 'Semaine passée' : 'Semaine à venir';
    head.appendChild(el('div', 'ttl', wTitle));
    if (week) {
      var nav = el('div', 'seg');
      nav.setAttribute('role', 'group');
      nav.setAttribute('aria-label', 'Changer de semaine');
      var mk = function (txt, label, fn, off, pressed) {
        var b = el('button', null, txt);
        b.type = 'button';
        b.title = label;
        b.setAttribute('aria-label', label);
        if (pressed) b.setAttribute('aria-pressed', 'true');
        if (off) b.disabled = true;
        b.addEventListener('click', fn);
        nav.appendChild(b);
      };
      mk('‹', 'Semaine précédente', function () { self.axWeekSel = weeks[sel - 1].start; self.axPaint(); }, sel <= 0);
      mk('Aujourd\'hui', 'Revenir à la semaine en cours', function () { self.axWeekSel = null; self.axPaint(); }, false, sel === cur);
      mk('›', 'Semaine suivante', function () { self.axWeekSel = weeks[sel + 1].start; self.axPaint(); }, sel >= weeks.length - 1);
      head.appendChild(nav);
    }
    tk.inner.appendChild(head);

    function taskRow(t, extra) {
      var li = el('li', 'task' + (t.done ? ' is-done' : ''));
      var box = el('span', 'box');
      action(box, function (e) { e.stopPropagation(); self.axToggle(t); });
      box.setAttribute('role', 'checkbox');
      box.setAttribute('aria-checked', t.done ? 'true' : 'false');
      box.setAttribute('aria-label', (t.done ? 'Décocher : ' : 'Cocher : ') + t.label);
      li.appendChild(box);
      var txt = el('span', 'ttext');
      if (t.names.length) txt.appendChild(el('span', 'chip', t.names[0]));
      txt.appendChild(el('span', 'tlabel', t.label));
      txt.title = 'Voir dans le planning';
      action(txt, function () { self.axOpenWeek(t.week); });
      li.appendChild(txt);
      if (extra) li.appendChild(extra);
      return li;
    }

    if (week) {
      var wd = week.tasks.filter(function (t) { return t.done; }).length;
      var sub = el('div', 'row tsub');
      sub.appendChild(el('span', 'muted', (week.name ? week.name + ' · ' : '') + range(week)));
      sub.appendChild(el('span', 'mono', wd + ' / ' + week.tasks.length));
      tk.inner.appendChild(sub);
      var bar = svgEl('svg', { class: 'tbar', height: 12, 'aria-hidden': 'true' });
      tk.inner.appendChild(bar);
      redraws.push(function () {
        var W = Math.max(60, tk.inner.clientWidth - 48);
        bar.setAttribute('width', W);
        bar.innerHTML = ticks(W, week.tasks.length ? wd / week.tasks.length : 0, 64, { every: 8, short: 4, h: 12 });
      });

      if (A.lateTasks.length && sel === cur) {
        var lh = el('div', 'row lhead');
        lh.innerHTML = '<i class="ldot"></i><span>En retard</span><span class="mono muted">' + A.lateTasks.length + '</span>';
        tk.inner.appendChild(lh);
        var lul = el('ul', 'tasks is-late');
        A.lateTasks.forEach(function (t) {
          var side = el('span', 'tside');
          side.appendChild(el('span', 'muted mono', shortDate(t.week.start)));
          if (curWeek && curWeek.end >= today) {
            var mv = el('button', 'pill', '→ cette semaine');
            mv.type = 'button';
            mv.title = 'Reporter à la semaine en cours';
            mv.addEventListener('click', function (e) { e.stopPropagation(); self.axMove(t, curWeek.start); });
            side.appendChild(mv);
          }
          lul.appendChild(taskRow(t, side));
        });
        tk.inner.appendChild(lul);
      }

      var ul = el('ul', 'tasks');
      week.tasks.forEach(function (t) { ul.appendChild(taskRow(t)); });
      tk.inner.appendChild(ul);
      if (!week.tasks.length) tk.inner.appendChild(el('p', 'muted tempty', 'Rien de prévu cette semaine.'));
      else if (wd === week.tasks.length) tk.inner.appendChild(el('p', 'muted tempty', 'Tout est fait.'));

      var form = el('form', 'add');
      var input = el('input', 'add-text');
      input.type = 'text';
      input.placeholder = 'Nouvelle tâche…';
      input.value = this.axDraft.text;
      input.setAttribute('aria-label', 'Nouvelle tâche pour la semaine du ' + frDate(week.start));
      input.addEventListener('input', function () { self.axDraft.text = input.value; });
      var select = el('select', 'add-project');
      select.setAttribute('aria-label', 'Projet de la tâche');
      var opts = [['', 'Sans projet']];
      d.projects.forEach(function (p) { if (p.statut !== 'archivé') opts.push([p.name, p.name]); });
      opts.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; select.appendChild(op); });
      select.value = this.axDraft.project;
      if (select.value !== this.axDraft.project) { select.value = ''; this.axDraft.project = ''; }
      select.addEventListener('change', function () { self.axDraft.project = select.value; });
      var add = el('button', 'add-btn', 'Ajouter');
      add.type = 'submit';
      form.appendChild(input);
      form.appendChild(select);
      form.appendChild(add);
      var start = week.start;
      form.addEventListener('submit', function (e) { e.preventDefault(); self.axAdd(start); });
      tk.inner.appendChild(form);
      this.axInput = input;
    } else {
      tk.inner.appendChild(el('p', 'muted tempty', hasPlanning
        ? 'Le planning n\'a pas de semaine datée. Titre attendu : ## AAAA-MM-JJ → AAAA-MM-JJ'
        : 'Pas encore de planning : crée ' + PLANNING + '.'));
    }

    /* ---------------------------------------------------------- documents du cahier des charges */
    var dc = card('docs', 'tall', 'Documents', GR.graph);
    dc.inner.appendChild(el('div', 'ttl', 'Documents'));
    var dl = el('div', 'docs');
    function doc(letter, name, hint, fn) {
      var r = el('div', 'row drow');
      r.appendChild(el('i', 'dicon', letter));
      var t = el('span', 'dname');
      t.appendChild(el('span', null, name));
      if (hint) t.appendChild(el('span', 'muted dhint', hint));
      r.appendChild(t);
      action(r, fn);
      dl.appendChild(r);
    }
    if (cahier) doc('C', 'Cahier des charges', (cahier.pour ? 'celui de ' + cahier.pour + ' : ' : '') + 'objectifs, livrables, règles', function () { self.axOpen(cahier.path); });
    if (hasPlanning) doc('P', 'Planning', plural(weeks.length, 'semaine', 'semaines'), function () { self.axOpenWeek(null); });
    doc('O', 'Planète', 'la vue graphique des projets', function () { openPlanet(self.app); });
    if (this.axExists('Carte des projets.canvas')) doc('K', 'Carte des projets', null, function () { self.axOpen('Carte des projets.canvas'); });
    if (this.axExists('Accueil.md')) doc('A', 'Accueil', 'tableaux du coffre', function () { self.axOpen('Accueil.md'); });
    doc('J', 'Note du jour', null, function () { self.axRun('daily-notes'); });
    dc.inner.appendChild(dl);
    if (d.recent.length) {
      dc.inner.appendChild(el('div', 'cap dcap', 'Récent'));
      d.recent.forEach(function (file) {
        var r = el('div', 'row rrow');
        r.appendChild(el('span', 'rname', file.basename));
        r.appendChild(el('span', 'muted mono', ago(file.stat.mtime)));
        action(r, function () { self.axOpen(file.path); });
        dc.inner.appendChild(r);
      });
    }

    /* ---------------------------------------------------------- charge : vagues en miroir */
    var fl = card('flow', 'h3', 'Charge par semaine', GR.pink);
    var avg = weeks.length ? A.total / weeks.length : 0;
    fl.inner.innerHTML =
      '<div class="row" style="justify-content:space-between"><div><div class="ttl">Charge</div><div class="muted" style="margin-top:4px">≈ <span class="mono" style="color:' + ACC + '">' +
      avg.toFixed(1).replace('.', ',') + '</span> tâches par semaine</div></div>' +
      '<div class="legend" style="flex-direction:column;gap:4px;align-items:flex-end"><span><i style="background:#fff"></i>Prévues</span><span><i style="background:#FFD0E6"></i>Faites</span></div></div>' +
      '<svg class="fls" aria-hidden="true"></svg>';
    var flGrow = anim ? 0 : 1;
    function drawFlow() {
      var svg = fl.inner.querySelector('.fls'), W = fl.card.clientWidth, Hh = 246, L = 44, R = W - 36, mid = Hh / 2, lab = 16, amp = mid - lab - 14;
      if (W < 120) return; /* carte cachée : rien à dessiner */
      svg.setAttribute('width', W);
      svg.setAttribute('height', Hh);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
      var D = A.rows.slice();
      if (!D.length) { svg.innerHTML = ''; return; }
      if (D.length === 1) D.push(D[0]);
      var n = D.length, top = Math.max.apply(null, D.map(function (r) { return r.total; }));
      var step = Math.max(1, Math.ceil(top / 3)), max = step * 3;
      var X = function (i) { return L + i / (n - 1) * (R - L); };
      var g = ease(flGrow);
      var path = function (key, dir) { return smoothPath(D.map(function (r, i) { return [X(i), mid + dir * (lab + r[key] / max * amp * g)]; })); };
      var s = '';
      [0, step, step * 2, step * 3].forEach(function (v) {
        var yT = mid - lab - v / max * amp, yB = mid + lab + v / max * amp;
        s += '<line x1="' + L + '" x2="' + R + '" y1="' + yT + '" y2="' + yT + '" stroke="' + HAIR + '"/><line x1="' + L + '" x2="' + R + '" y1="' + yB + '" y2="' + yB + '" stroke="' + HAIR + '"/>';
        if (v) s += '<text x="' + (L - 12) + '" y="' + (yT + 3.5) + '" text-anchor="end" font-size="10" fill="' + T3 + '" font-family="' + MONO + '">' + v + '</text>' +
          '<text x="' + (L - 12) + '" y="' + (yB + 3.5) + '" text-anchor="end" font-size="10" fill="' + T3 + '" font-family="' + MONO + '">' + v + '</text>';
      });
      D.forEach(function (r, i) {
        if (A.rows.length === 1 && i) return;
        s += '<text x="' + X(i) + '" y="' + (mid + 4) + '" text-anchor="' + (i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle') + '" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.8)" font-family="' + MONO + '">' + esc(shortDate(r.w.start)) + '</text>';
      });
      s += '<path d="' + path('total', -1) + '" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="' + path('done', 1) + '" fill="none" stroke="#FFD0E6" stroke-width="2.4" stroke-linecap="round"/>' +
        '<line class="hl" y1="10" y2="' + (Hh - 10) + '" stroke="#fff" stroke-opacity=".5" opacity="0"/><rect class="hit" x="' + (L - 10) + '" width="' + (R - L + 20) + '" height="' + Hh + '" fill="transparent"/>';
      svg.innerHTML = s;
      var hit = svg.querySelector('.hit'), hl = svg.querySelector('.hl');
      hit.onpointermove = function (e) {
        var r = svg.getBoundingClientRect(), z = r.width / W, x = (e.clientX - r.left) / z;
        var i = Math.max(0, Math.min(n - 1, Math.round((x - L) / (R - L) * (n - 1)))), p = D[i];
        hl.setAttribute('x1', X(i)); hl.setAttribute('x2', X(i)); hl.setAttribute('opacity', 1);
        showTip(r.left + X(i) * z, r.top + (mid - lab - p.total / max * amp) * z, (p.w.name ? p.w.name + ' · ' : '') + range(p.w),
          [['Prévues', p.total, '#fff'], ['Faites', p.done, '#FFD0E6'], ['Reste', p.total - p.done]]);
      };
      hit.onpointerleave = function () { hl.setAttribute('opacity', 0); hideTip(); };
    }
    redraws.push(drawFlow);
    if (anim) {
      var ft0 = performance.now();
      var growFlow = function (n) { flGrow = Math.min(1, (n - ft0) / 1200); drawFlow(); if (flGrow < 1) RAF(growFlow); };
      RAF(growFlow);
    }

    /* ---------------------------------------------------------- projets : part de chacun et rythme */
    var withTasks = scoped.filter(function (p) { return stat(p).total; }).sort(function (a, b) { return stat(b).total - stat(a).total; });
    var sOpen = 0, sDone = 0, sTotal = 0;
    withTasks.forEach(function (p) { var s = stat(p); sOpen += s.open; sDone += s.done; sTotal += s.total; });
    var pr = card('proj', 'h3', 'Projets', GR.copper);
    pr.inner.innerHTML =
      '<div class="row" style="justify-content:space-between"><div class="ttl">Projets</div><span class="muted">' + esc(plural(scoped.length, 'projet', 'projets')) + '</span></div>' +
      '<div class="row" style="margin-top:14px;align-items:flex-end;justify-content:space-between"><span><span class="big prv">0</span><span class="unit"> à faire</span></span>' +
      '<span style="padding-bottom:4px"><span class="delta">' + pct(sDone, sTotal) + ' %</span><span class="muted"> fait</span></span></div>' +
      '<div class="prb"></div><div class="prl"></div>';
    tween(pr.inner.querySelector('.prv'), 'projOpen', sOpen, function (v) { return String(Math.round(v)); });
    (function () {
      var topP = withTasks.slice(0, 3), rest = sTotal - topP.reduce(function (a, p) { return a + stat(p).total; }, 0);
      var parts = topP.map(function (p, i) { return [p.name.split(' ')[0].slice(0, 9), stat(p).total / (sTotal || 1), [0.95, 0.6, 0.32][i], p.name]; });
      if (rest > 0) parts.push(['autres', rest / sTotal, 0.16, 'Autres projets']);
      pr.inner.querySelector('.prb').innerHTML = sTotal
        ? '<div class="sbar">' + parts.map(function (p) { return '<div class="crs" style="flex:0 0 calc(' + (p[1] * 100) + '% - 3px);background:rgba(255,255,255,' + p[2] + ')"></div>'; }).join('') + '</div>' +
          '<div class="slab">' + parts.map(function (p) { return '<span class="mono muted" title="' + esc(p[3] + ' : ' + Math.round(p[1] * 100) + ' %') + '" style="flex:0 0 calc(' + (p[1] * 100) + '% - 3px)">' + (p[1] >= 0.2 ? esc(p[0]) + ' ' : '') + Math.round(p[1] * 100) + '%</span>'; }).join('') + '</div>'
        : '<div class="muted" style="margin-top:16px">Aucune tâche liée à ces projets.</div>';
      if (anim) RAF(function () { RAF(function () { pr.inner.querySelectorAll('.crs').forEach(function (b) { b.classList.add('on'); }); }); });
      else pr.inner.querySelectorAll('.crs').forEach(function (b) { b.classList.add('on'); });
      var list = pr.inner.querySelector('.prl');
      topP.forEach(function (p, i) {
        var s = stat(p), dd = s.perWeek, W = 96, H = 30;
        var hi = Math.max.apply(null, dd.concat([1]));
        var P = dd.map(function (v, k) { return [2 + k / Math.max(1, dd.length - 1) * (W - 6), H - 3 - v / hi * (H - 8)]; });
        if (P.length === 1) P.push([W - 4, P[0][1]]);
        var e = P[P.length - 1], gid = 'sg' + i + Math.random().toString(36).slice(2, 6);
        var spark = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="' + smoothPath(P) + 'L' + e[0] + ',' + H + 'L' + P[0][0] + ',' + H + 'Z" fill="url(#' + gid + ')"/><path d="' + smoothPath(P) + '" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="' + e[0] + '" cy="' + e[1] + '" r="3" fill="' + (s.open ? ACC : '#fff') + '" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>';
        var row = el('div', 'row prow2');
        row.innerHTML = '<div style="flex:1;min-width:0"><div class="pname">' + esc(p.name) + '</div><div class="mono muted psub">' +
          esc(s.next ? 'prochaine ' + shortDate(s.next.week.start) : 'rien d\'ouvert') + '</div></div>' + spark +
          '<div style="width:64px;text-align:right"><div class="mono" style="font-size:13px">' + s.done + ' / ' + s.total + '</div><div class="mono" style="font-size:11px;color:' + (s.done ? ACC : 'rgba(255,255,255,.72)') + '">' + pct(s.done, s.total) + ' %</div></div>';
        row.title = 'Ouvrir ' + p.name + (s.next ? ' · prochaine tâche : ' + s.next.label : '');
        action(row, function () { self.axOpen(p.file.path); });
        list.appendChild(row);
      });
    })();

    /* ---------------------------------------------------------- reste à faire : colonnes en gélule */
    var caps = scoped.filter(function (p) { return stat(p).total; }).sort(function (a, b) { return stat(b).open - stat(a).open; }).slice(0, 5);
    var cp = card('caps', 'h3', 'Reste à faire par projet', GR.green);
    var most = caps[0];
    cp.inner.innerHTML = '<div class="ttl">Reste à faire</div>' +
      '<div style="margin-top:14px"><span class="big cpv" style="font-size:34px">0</span><span class="unit"> ' + (most && stat(most).open === 1 ? 'tâche' : 'tâches') + '</span></div>' +
      '<div class="row" style="margin-top:6px;gap:8px"><span class="delta">' + esc(most ? most.name : '—') + '</span><span class="muted">' + (most ? 'le plus chargé' : '') + '</span></div>' +
      '<svg class="cps" aria-hidden="true"></svg>';
    tween(cp.inner.querySelector('.cpv'), 'most', most ? stat(most).open : 0, function (v) { return String(Math.round(v)); });
    var capsGrown = !anim;
    function drawCaps() {
      var svg = cp.inner.querySelector('.cps'), W = Math.max(120, cp.card.clientWidth - 48), Hh = 150, pb = 18, bw = 22;
      var n = Math.max(1, caps.length), gap = n > 1 ? (W - 34 - bw * n) / (n - 1) : 0;
      var hi = Math.max(1, Math.max.apply(null, caps.map(function (p) { return stat(p).total; }).concat([1])));
      var Y = function (v) { return 8 + (Hh - pb - 8) * (1 - v / hi); };
      svg.setAttribute('width', W);
      svg.setAttribute('height', Hh);
      var s = '';
      [0, Math.round(hi / 2), hi].filter(function (v, i, a) { return a.indexOf(v) === i; }).forEach(function (v) {
        s += '<text x="0" y="' + (Y(v) + 3.5) + '" font-size="10.5" fill="' + T2 + '" font-family="' + MONO + '">' + v + '</text>';
      });
      caps.forEach(function (p, i) {
        var st = stat(p), X = 24 + i * (bw + gap), hot = i === 0;
        s += '<rect x="' + X + '" y="' + Y(hi) + '" width="' + bw + '" height="' + (Hh - pb - Y(hi)) + '" rx="' + bw / 2 + '" fill="rgba(0,0,0,.28)"/>' +
          '<rect class="sb" x="' + X + '" y="' + (capsGrown ? Y(st.open) : Hh - pb) + '" width="' + bw + '" height="' + (capsGrown ? Hh - pb - Y(st.open) : 0) + '" rx="' + bw / 2 + '" fill="' + (hot ? ACC : '#fff') +
          '" data-y="' + Y(st.open) + '" data-h="' + (Hh - pb - Y(st.open)) + '" style="transition:y .8s var(--ease) ' + (i * 70) + 'ms,height .8s var(--ease) ' + (i * 70) + 'ms"/>' +
          '<text x="' + (X + bw / 2) + '" y="' + (Hh - 3) + '" text-anchor="middle" font-size="10" fill="' + (hot ? '#fff' : 'rgba(255,255,255,.78)') + '" font-family="' + MONO + '">' + esc(shortName(p.name)) + '</text>' +
          '<rect class="hit" x="' + (X - 4) + '" y="0" width="' + (bw + 8) + '" height="' + Hh + '" fill="transparent" data-i="' + i + '"/>';
      });
      svg.innerHTML = s;
      if (!capsGrown) {
        capsGrown = true;
        RAF(function () { RAF(function () { svg.querySelectorAll('.sb').forEach(function (b) { b.setAttribute('y', b.dataset.y); b.setAttribute('height', b.dataset.h); }); }); });
      }
      svg.querySelectorAll('.hit').forEach(function (h) {
        var p = caps[+h.dataset.i], st = stat(p);
        h.onpointermove = function (e) { showTip(e.clientX, e.clientY, p.name, [['À faire', st.open, ACC], ['Faites', st.done, '#fff'], ['Total', st.total]]); };
        h.onpointerleave = hideTip;
        h.onclick = function () { self.axOpen(p.file.path); };
      });
    }
    redraws.push(drawCaps);

    /* ---------------------------------------------------------- mise en place */
    this.axRedraw = function () { redraws.forEach(function (f) { f(); }); };
    redraws.forEach(function (f) { if (f !== drawNW && f !== drawFlow) f(); });
    if (!anim) { drawNW(); drawFlow(); }
    if (anim) {
      grid.querySelectorAll('.bento').forEach(function (c, i) { c.style.transitionDelay = (i * 60) + 'ms'; });
      RAF(function () { grid.classList.add('in'); });
      this.axAnimated = true;
    }

    root.scrollTop = scroll;
    if (this.axInput && (hadFocus || this.axFocusAdd)) {
      this.axInput.focus({ preventScroll: true });
      var len = this.axInput.value.length;
      this.axInput.setSelectionRange(len, len);
    }
    this.axFocusAdd = false;
  }
}

/* ==================================================================== planète */

var KIND = { projet: 'Fiche projet', note: 'Note', 'tâche': 'Tâche', 'planète': 'La planète' };

async function openPlanet(app) {
  var ws = app.workspace;
  var leaf = ws.getLeavesOfType(VIEW_PLANET)[0];
  if (!leaf) {
    leaf = ws.getLeaf('tab');
    await leaf.setViewState({ type: VIEW_PLANET, active: true });
  }
  await ws.revealLeaf(leaf);
}

/* Les éléments des projets suivis, chacun deviendra une pierre de l'anneau : la fiche, les notes de son
   dossier, les notes liées à celles-ci (dans un sens ou dans l'autre) et les tâches du planning.
   Une note liée à deux projets se place entre leurs deux anneaux. */
function planetElements(app, projects, weeks) {
  var links = (app.metadataCache && app.metadataCache.resolvedLinks) || {};
  var files = app.vault.getMarkdownFiles();
  var skip = function (path) {
    return !/\.md$/.test(path) || path === 'Accueil.md' || /^(05 Pilotage|50 Journal|90 Modèles|00 Boîte de réception)\//.test(path);
  };
  var groups = projects.map(function (p) {
    var parent = p.file.parent;
    return {
      name: p.name, path: p.file.path, statut: p.statut, next: p.next,
      folder: parent && parent.name === p.name ? parent.path : null
    };
  });
  var projectPaths = {};
  groups.forEach(function (g, gi) { projectPaths[g.path] = gi; });
  var owner = {};
  var own = function (path, gi) { (owner[path] = owner[path] || {})[gi] = true; };
  groups.forEach(function (g, gi) {
    var core = [g.path];
    if (g.folder) files.forEach(function (f) { if (f.path.indexOf(g.folder + '/') === 0 && core.indexOf(f.path) < 0) core.push(f.path); });
    core.forEach(function (c) { own(c, gi); });
    core.forEach(function (c) {
      Object.keys(links[c] || {}).forEach(function (d) { if (!skip(d)) own(d, gi); });
    });
    Object.keys(links).forEach(function (src) {
      if (skip(src)) return;
      for (var i = 0; i < core.length; i++) if (links[src][core[i]]) { own(src, gi); return; }
    });
  });

  var list = [];
  Object.keys(owner).forEach(function (path) {
    var f = app.vault.getAbstractFileByPath(path);
    if (!f) return;
    var isProject = Object.prototype.hasOwnProperty.call(projectPaths, path);
    list.push({
      id: 'n:' + path,
      kind: isProject ? 'projet' : 'note',
      path: path,
      title: f.basename || path.replace(/^.*\//, '').replace(/\.md$/, ''),
      groups: isProject ? [projectPaths[path]] : Object.keys(owner[path]).map(Number).sort()
    });
  });
  var seen = {};
  weeks.forEach(function (w) {
    w.tasks.forEach(function (t) {
      var gs = [];
      t.projects.forEach(function (name) {
        groups.forEach(function (g, gi) { if (norm(g.name) === norm(name) && gs.indexOf(gi) < 0) gs.push(gi); });
      });
      if (!gs.length) return;
      var id = 't:' + w.start + ':' + t.label;
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] > 1) id += '#' + seen[id];
      list.push({ id: id, kind: 'tâche', task: t, week: w, title: t.label, done: t.done, groups: gs.sort() });
    });
  });

  var rank = { projet: 0, note: 1, 'tâche': 2 };
  list.sort(function (a, b) {
    var ga = a.groups.join('+'), gb = b.groups.join('+');
    if (ga !== gb) return ga < gb ? -1 : 1;
    if (a.kind !== b.kind) return rank[a.kind] - rank[b.kind];
    if (a.week && b.week && a.week.start !== b.week.start) return a.week.start < b.week.start ? -1 : 1;
    return a.title.localeCompare(b.title, 'fr');
  });
  list = list.slice(0, 160);

  var G = groups.length;
  var band = function (gs) {
    if (gs.length > 1) return [0.42, 0.58];
    if (G === 2) return gs[0] === 0 ? [0.1, 0.33] : [0.67, 0.9];
    var w = 0.84 / Math.max(G, 1);
    return [0.1 + w * gs[0], 0.06 + w * (gs[0] + 1)];
  };
  list.forEach(function (e) {
    e.band = band(e.groups);
    e.bandKey = e.groups.join('+');
    e.size = e.kind === 'projet' ? 0.1 : e.kind === 'note' ? 0.07 : 0.05;
    e.tone = e.kind === 'tâche' && e.done ? 0.7 : 1.2;
  });
  return { groups: groups, list: list };
}

/* Petit schéma des trois anneaux, celui du projet en couleur */
function ringIcon(hi) {
  var span = el('span', 'slp-ri');
  var rx = [7, 10.5, 14], ry = [2.6, 4, 5.4];
  span.innerHTML = '<svg viewBox="0 0 30 14" aria-hidden="true">' + rx.map(function (x, i) {
    return '<ellipse cx="15" cy="7" rx="' + x + '" ry="' + ry[i] + '" fill="none" stroke="' +
      (i === hi ? '#e8ff1f' : 'rgba(242,240,234,0.28)') + '" stroke-width="' + (i === hi ? 1.6 : 1) + '"/>';
  }).join('') + '<circle cx="15" cy="7" r="2.1" fill="#f2f0ea"/></svg>';
  return span;
}

class PlanetView extends obsidian.ItemView {
  constructor(leaf) {
    super(leaf);
    this.plCtl = null;
    this.plStage = null;
    this.plEls = new Map();
    this.plGroups = [];
    this.plOpen = null;
    this.plShown = null;
    this.plHot = null;
    this.plRetOn = false;
    this.plComp = null;
    this.plSeq = 0;
    this.plListOpen = false;
    this.plFailed = false;
    this.plRefresh = obsidian.debounce(this.plLoad.bind(this), 600, true);
    /* Échap passe d'abord par le clavier d'Obsidian : la vue a sa propre portée, active quand l'onglet l'est */
    var self = this;
    if (obsidian.Scope) {
      this.scope = new obsidian.Scope(this.app.scope);
      this.scope.register([], 'Escape', function () {
        if (!self.plOpen) return;
        self.plClose();
        return false;
      });
    }
  }

  /* Échap ferme la pierre ouverte, si l'onglet Planète est celui au premier plan et qu'aucune fenêtre ne s'ouvre par-dessus */
  plEscape(e) {
    if (e.key !== 'Escape' || !this.plOpen || e.defaultPrevented) return;
    if (document.querySelector('.modal-container, .menu, .suggestion-container')) return;
    var ws = this.app.workspace;
    var active = ws.getActiveViewOfType ? ws.getActiveViewOfType(obsidian.ItemView) === this : true;
    if (!active && ws.activeLeaf !== this.leaf) return;
    e.preventDefault();
    this.plClose();
  }

  getViewType() { return VIEW_PLANET; }
  getDisplayText() { return 'Planète'; }
  getIcon() { return 'orbit'; }

  async onOpen() {
    var self = this;
    var root = this.contentEl;
    while (root.firstChild) root.removeChild(root.firstChild);
    root.classList.add('axon-planet-root');
    var st = el('div', 'slp');
    this.plStage = st;

    var head = el('div', 'slp-head');
    this.plH1 = el('h1', null, 'Planète');
    this.plH1.setAttribute('data-shatter', '');
    this.plSub = el('p', null, '');
    this.plSub.setAttribute('data-shatter', '');
    head.appendChild(this.plH1);
    head.appendChild(this.plSub);

    this.plLegend = el('div', 'slp-legend pl-ui');
    this.plLabel = el('div', 'slp-label');
    this.plLabel.setAttribute('aria-hidden', 'true');
    this.plRing = el('div', 'ring');
    this.plTxt = el('div', 'txt');
    this.plLabel.appendChild(this.plRing);
    this.plLabel.appendChild(this.plTxt);
    this.plRet = el('div', 'slp-ret');
    this.plRet.setAttribute('aria-hidden', 'true');
    this.plPanel = el('aside', 'slp-panel pl-ui');
    this.plPanel.setAttribute('aria-label', 'Contenu de la pierre');
    [head, this.plLegend, this.plLabel, this.plRet, this.plPanel].forEach(function (n) { st.appendChild(n); });
    root.appendChild(st);

    /* Un lien dans une note ouverte : si sa cible est une pierre, on passe à elle, sinon la note s'ouvre */
    this.plPanel.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a.internal-link') : null;
      if (!a) return;
      ev.preventDefault();
      ev.stopPropagation();
      var href = a.getAttribute('data-href') || a.getAttribute('href') || '';
      var cur = self.plOpen === 'planet' ? self.plPlanet() : self.plEls.get(self.plOpen);
      var src = cur && cur.path ? cur.path : '';
      var dest = self.app.metadataCache.getFirstLinkpathDest(href.split('#')[0], src);
      if (dest && self.plEls.has('n:' + dest.path)) self.plShow('n:' + dest.path);
      else if (dest && CAHIERS.indexOf(dest.path) >= 0) self.plShow('planet');
      else self.app.workspace.openLinkText(href, src, 'tab');
    });

    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.plCtl = mountPlanet(st, {
      reduced: reduced,
      onFrame: function (hv, spec) { self.plFrame(hv, spec); },
      onPick: function (id) { self.plShow(id); },
      onFail: function () { self.plFailed = true; }
    });
    if (this.plFailed) { this.plListOpen = true; st.classList.add('is-flat'); }
    await this.plLoad();

    this.registerEvent(this.app.metadataCache.on('changed', this.plRefresh));
    this.registerEvent(this.app.metadataCache.on('resolved', this.plRefresh));
    this.registerEvent(this.app.vault.on('rename', this.plRefresh));
    this.registerEvent(this.app.vault.on('delete', this.plRefresh));
    /* En capture, sur la fenêtre : le clavier d'Obsidian ne peut pas arrêter la touche avant nous */
    this.registerDomEvent(window, 'keydown', function (e) { self.plEscape(e); }, { capture: true });
  }

  async onClose() {
    if (this.plRefresh.cancel) this.plRefresh.cancel();
    if (this.plCtl) this.plCtl.destroy();
    this.plCtl = null;
    if (this.plComp) { this.plComp.unload(); this.plComp = null; }
    this.plStage = null;
  }

  /* Relit les projets et le planning, puis met l'anneau, l'en-tête et la légende à jour */
  async plLoad() {
    if (!this.plStage) return;
    var self = this;
    var projects = collect(this.app).projects.filter(function (p) { return p.statut !== 'archivé'; });
    var weeks = [];
    var pf = this.app.vault.getAbstractFileByPath(PLANNING);
    if (pf && pf.stat) {
      try { weeks = parsePlanning(await this.app.vault.cachedRead(pf)); } catch (e) { weeks = []; }
    }
    if (!this.plStage) return;
    var res = planetElements(this.app, projects, weeks);
    this.plGroups = res.groups;
    this.plEls = new Map();
    res.list.forEach(function (e) { self.plEls.set(e.id, e); });
    this.plPaintHead();
    this.plPaintLegend();
    if (this.plCtl) {
      this.plCtl.setElements(res.list.map(function (e) {
        return { id: e.id, band: e.band, bandKey: e.bandKey, size: e.size, tone: e.tone };
      }));
    }
    if (this.plOpen && this.plOpen !== 'planet') {
      var cur = this.plEls.get(this.plOpen);
      if (!cur) this.plClose();
      else if (cur.kind === 'tâche' && this.plShown && this.plShown.done !== cur.done) this.plRenderPanel(cur);
    }
  }

  plGroupNames(e) {
    var G = this.plGroups;
    return e.groups.map(function (gi) { return G[gi] ? G[gi].name : '?'; }).join(' · ');
  }

  plPlanet() {
    for (var i = 0; i < CAHIERS.length; i++) {
      var f = this.app.vault.getAbstractFileByPath(CAHIERS[i]);
      if (f) return { id: 'planet', kind: 'planète', path: f.path, title: f.basename || 'Cahier des charges', groups: [] };
    }
    return { id: 'planet', kind: 'planète', path: null, title: 'Cahier des charges', groups: [] };
  }

  plPaintHead() {
    var G = this.plGroups;
    this.plH1.textContent = G.length === 2 ? 'Mes deux projets' : G.length ? 'Mes projets' : 'Planète';
    var names = G.map(function (g) { return g.name; });
    var who = names.length > 1 ? names.slice(0, -1).join(', ') + ' ou de ' + names[names.length - 1] : names[0];
    this.plSub.textContent = this.plFailed
      ? 'La planète a besoin de WebGL, indisponible ici. Les pierres restent dans la liste.'
      : G.length
        ? 'Chaque grosse pierre est une note ou une tâche de ' + who + '. Clique pour l\'ouvrir, glisse pour la lancer.'
        : 'Aucune fiche projet (type: projet) dans le coffre : l\'anneau n\'a pas encore de pierres à attraper.';
  }

  plPaintLegend() {
    var self = this, L = this.plLegend, G = this.plGroups;
    var hadFocus = L.contains(document.activeElement);
    L.textContent = '';
    var counts = {};
    this.plEls.forEach(function (e) { counts[e.bandKey] = (counts[e.bandKey] || 0) + 1; });
    var rows = G.length === 2
      ? [['0', G[0].name, 'anneau intérieur', 0], ['0+1', 'Les deux', 'entre les anneaux', 1], ['1', G[1].name, 'anneau extérieur', 2]]
      : G.map(function (g, gi) { return [String(gi), g.name, 'anneau ' + (gi + 1), G.length > 1 ? Math.round((gi / (G.length - 1)) * 2) : 1]; });
    if (this.plListOpen) L.appendChild(this.plListEl());
    rows.forEach(function (r) {
      if (!counts[r[0]]) return;
      var row = el('div', 'slp-row');
      row.appendChild(ringIcon(r[3]));
      var t = el('span', 'slp-rt');
      t.appendChild(el('b', null, r[1]));
      t.appendChild(el('span', null, ' · ' + r[2]));
      row.appendChild(t);
      row.appendChild(el('span', 'n', plural(counts[r[0]], 'pierre', 'pierres')));
      L.appendChild(row);
    });
    var tools = el('div', 'slp-tools');
    var btn = el('button', 'slp-btn', this.plListOpen ? 'Masquer la liste' : 'Liste des pierres');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', String(this.plListOpen));
    btn.addEventListener('click', function () {
      self.plListOpen = !self.plListOpen;
      self.plPaintLegend();
    });
    tools.appendChild(btn);
    tools.appendChild(el('span', 'slp-hint', 'La planète ouvre le cahier des charges'));
    L.appendChild(tools);
    if (hadFocus) btn.focus();
  }

  plListEl() {
    var self = this, box = el('div', 'slp-list');
    var by = {};
    this.plEls.forEach(function (e) { (by[e.bandKey] = by[e.bandKey] || []).push(e); });
    Object.keys(by).sort().forEach(function (key) {
      box.appendChild(el('h3', null, self.plGroupNames(by[key][0])));
      var ul = el('ul');
      by[key].forEach(function (e) {
        var li = el('li');
        var b = el('button', 'slp-item' + (e.done ? ' is-done' : ''));
        b.type = 'button';
        b.appendChild(el('span', 'k', e.kind === 'projet' ? 'Fiche' : e.kind === 'note' ? 'Note' : e.done ? 'Faite' : 'Tâche'));
        b.appendChild(el('span', 't', e.title));
        b.addEventListener('click', function () { self.plShow(e.id); });
        li.appendChild(b);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    });
    if (!this.plEls.size) box.appendChild(el('p', 'slp-hint', 'Aucune pierre pour l\'instant.'));
    return box;
  }

  /* À chaque image : l'étiquette de ce qui est sous le pointeur et le cercle de la pierre examinée */
  plFrame(hv, spec) {
    if (!this.plStage) return;
    if (hv && !(spec && hv.id === spec.id)) {
      var e = hv.id === 'planet' ? this.plPlanet() : this.plEls.get(hv.id);
      if (e) {
        if (this.plHot !== hv.id) {
          this.plHot = hv.id;
          var tag = hv.id === 'planet' ? 'La planète' : this.plGroupNames(e) + ' · ' + KIND[e.kind];
          this.plTxt.innerHTML = '<i>' + esc(tag) + '</i>' + esc(e.title);
          this.plTxtW = this.plTxt.offsetWidth;
          this.plW = this.plStage.clientWidth;
          this.plLabel.classList.add('is-on');
        }
        var r = Math.max(hv.r, 5) + 6;
        var rs = this.plRing.style;
        rs.left = hv.x + 'px';
        rs.top = hv.y + 'px';
        rs.width = rs.height = 2 * r + 'px';
        var left = hv.x + r + 8;
        if (left + this.plTxtW > this.plW - 12) left = hv.x - r - 8 - this.plTxtW;
        this.plTxt.style.left = Math.max(8, left) + 'px';
        this.plTxt.style.top = Math.max(8, hv.y - 18) + 'px';
      }
    } else if (this.plHot) {
      this.plHot = null;
      this.plLabel.classList.remove('is-on');
    }
    if (spec) {
      var rr = spec.r + 16;
      var ts = this.plRet.style;
      ts.left = spec.x + 'px';
      ts.top = spec.y + 'px';
      ts.width = ts.height = 2 * rr + 'px';
      if (!this.plRetOn) { this.plRetOn = true; this.plRet.classList.add('is-on'); }
    } else if (this.plRetOn) {
      this.plRetOn = false;
      this.plRet.classList.remove('is-on');
    }
  }

  plShow(id) {
    var e = id === 'planet' ? this.plPlanet() : this.plEls.get(id);
    if (!e || !this.plStage) return;
    var fromList = this.plLegend.contains(document.activeElement);
    this.plOpen = id;
    this.plStage.classList.add('is-inspecting');
    this.plPanel.classList.add('is-open');
    if (this.plCtl) this.plCtl.inspect(id);
    this.plRenderPanel(e, fromList);
  }

  plClose() {
    if (!this.plStage) return;
    this.plOpen = null;
    this.plShown = null;
    this.plStage.classList.remove('is-inspecting');
    this.plPanel.classList.remove('is-open');
    if (this.plCtl) this.plCtl.inspect(null);
    if (this.plComp) { this.plComp.unload(); this.plComp = null; }
  }

  plChip(id) {
    var self = this, e = this.plEls.get(id);
    var b = el('button', 'slp-pill' + (e && e.done ? ' is-done' : ''), e ? e.title : id);
    b.type = 'button';
    b.addEventListener('click', function () { self.plShow(id); });
    return b;
  }

  /* Les pierres liées à une note : ses liens, ses rétroliens et, pour une fiche, ses tâches ouvertes */
  plRelated(e) {
    var self = this, links = this.app.metadataCache.resolvedLinks || {}, ids = [];
    var add = function (id) { if (id !== e.id && self.plEls.has(id) && ids.indexOf(id) < 0) ids.push(id); };
    Object.keys(links[e.path] || {}).forEach(function (p) { add('n:' + p); });
    Object.keys(links).forEach(function (src) { if (links[src][e.path]) add('n:' + src); });
    if (e.kind === 'projet') {
      this.plEls.forEach(function (x) {
        if (x.kind === 'tâche' && !x.done && x.groups.indexOf(e.groups[0]) >= 0) add(x.id);
      });
    }
    return ids.slice(0, 18);
  }

  plToggle(e) {
    var self = this;
    planningEdit(this.app, function (data) { return toggleTask(data, e.task); }).then(function (ok) {
      if (!ok) new obsidian.Notice('Tâche introuvable dans le planning : il a changé entre-temps.');
      return self.plLoad();
    });
  }

  async plRenderPanel(e, focus) {
    var self = this, P = this.plPanel, seq = ++this.plSeq;
    if (this.plComp) { this.plComp.unload(); this.plComp = null; }
    P.textContent = '';
    this.plShown = { id: e.id, done: e.done };

    var ph = el('div', 'slp-ph');
    ph.appendChild(el('span', 'slp-chip', e.id === 'planet' ? 'Pilotage' : this.plGroupNames(e)));
    ph.appendChild(el('span', 'slp-kind', KIND[e.kind]));
    var x = el('button', 'slp-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', e.id === 'planet' ? 'Fermer' : 'Fermer et remettre la pierre en orbite');
    x.addEventListener('click', function () { self.plClose(); });
    ph.appendChild(x);
    P.appendChild(ph);
    P.appendChild(el('h2', 'slp-title', e.title));
    var meta = el('div', 'slp-meta');
    var body = el('div', 'slp-body');
    var more = el('div', 'slp-pills');
    var acts = el('div', 'slp-actions');
    P.appendChild(meta);
    P.appendChild(body);

    if (e.kind === 'tâche') {
      var w = e.week;
      var late = !e.done && w.end && w.end < isoDate(new Date());
      meta.appendChild(el('span', 'slp-state' + (e.done ? ' is-done' : late ? ' is-late' : ''), e.done ? 'Faite' : late ? 'En retard' : 'À faire'));
      meta.appendChild(el('span', null, (w.name || 'Semaine') + ' · ' + range(w)));
      body.appendChild(el('p', 'slp-task', e.title));
      body.appendChild(el('p', 'slp-note', 'Une tâche du planning : la cocher ici la coche aussi dans le planning et sur le tableau de bord.'));
      var tg = el('button', 'slp-btn is-acc', e.done ? 'Rouvrir la tâche' : 'Marquer comme faite');
      tg.type = 'button';
      tg.addEventListener('click', function () { self.plToggle(e); });
      acts.appendChild(tg);
      var wk = el('button', 'slp-btn', 'Voir au planning');
      wk.type = 'button';
      wk.addEventListener('click', function () { self.app.workspace.openLinkText(PLANNING.replace(/\.md$/, '') + '#' + w.title, '', 'tab'); });
      acts.appendChild(wk);
      e.groups.forEach(function (gi) {
        var g = self.plGroups[gi];
        if (g && self.plEls.has('n:' + g.path)) more.appendChild(self.plChip('n:' + g.path));
      });
    } else {
      if (e.kind === 'projet') {
        var g0 = this.plGroups[e.groups[0]];
        if (g0) {
          meta.appendChild(el('span', 'slp-state', cap(g0.statut)));
          if (g0.next) meta.appendChild(el('span', null, 'Prochaine étape : ' + g0.next));
        }
      } else if (e.path) {
        meta.appendChild(el('span', null, e.path.indexOf('/') > 0 ? e.path.slice(0, e.path.lastIndexOf('/')) : 'Racine du coffre'));
      }
      if (e.path) {
        var op = el('button', 'slp-btn is-acc', e.id === 'planet' ? 'Ouvrir le cahier des charges' : 'Ouvrir la note');
        op.type = 'button';
        op.addEventListener('click', function () { self.app.workspace.openLinkText(e.path, '', 'tab'); });
        acts.appendChild(op);
      }
      if (e.id === 'planet') {
        var pl = el('button', 'slp-btn', 'Ouvrir le planning');
        pl.type = 'button';
        pl.addEventListener('click', function () { self.app.workspace.openLinkText(PLANNING, '', 'tab'); });
        acts.appendChild(pl);
      } else {
        this.plRelated(e).forEach(function (id) { more.appendChild(self.plChip(id)); });
      }
    }
    if (more.childNodes.length) {
      var wrap = el('div', 'slp-more');
      wrap.appendChild(el('div', 'slp-mt', e.kind === 'tâche' ? 'Sa fiche' : 'Pierres liées'));
      wrap.appendChild(more);
      P.appendChild(wrap);
    }
    P.appendChild(acts);
    if (focus) x.focus({ preventScroll: true });

    if (e.kind === 'tâche') return;
    var f = e.path ? this.app.vault.getAbstractFileByPath(e.path) : null;
    if (!f) { body.appendChild(el('p', 'slp-note', 'Pas de cahier des charges dans 05 Pilotage.')); return; }
    body.appendChild(el('p', 'slp-note', 'Lecture…'));
    var text = '';
    try { text = await this.app.vault.cachedRead(f); } catch (err) { text = ''; }
    if (seq !== this.plSeq) return;
    body.textContent = '';
    var md = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
                 .replace(/^\s*#\s+(.+)\r?\n/, function (all, h) { return h.trim() === e.title ? '' : all; })
                 .trim();
    if (!md) { body.appendChild(el('p', 'slp-note', 'Cette note est vide.')); return; }
    this.plComp = new obsidian.Component();
    this.plComp.load();
    try {
      await obsidian.MarkdownRenderer.render(this.app, md, body, e.path, this.plComp);
    } catch (err) {
      body.textContent = md;
    }
  }
}

/* ==================================================================== plugin */

class AxonPlugin extends obsidian.Plugin {
  async onload() {
    var self = this;
    this.registerView(VIEW_TYPE, function (leaf) { return new AxonView(leaf); });
    this.registerView(VIEW_PLANET, function (leaf) { return new PlanetView(leaf); });
    this.addRibbonIcon('sparkles', 'Ouvrir Sillage', function () { self.activate(); });
    this.addRibbonIcon('orbit', 'Ouvrir la planète', function () { openPlanet(self.app); });
    this.addCommand({ id: 'ouvrir', name: 'Ouvrir Sillage', callback: function () { self.activate(); } });
    this.addCommand({ id: 'ouvrir-planete', name: 'Ouvrir la planète (vue graphique des projets)', callback: function () { openPlanet(self.app); } });

    /* Au tout premier lancement, Sillage s'ouvre de lui-même ; ensuite Obsidian le garde
       dans la disposition des onglets comme n'importe quel onglet. */
    this.app.workspace.onLayoutReady(async function () {
      var data = (await self.loadData()) || {};
      if (!data.installe) {
        await self.activate();
        data.installe = true;
        await self.saveData(data);
      }
    });
  }

  async activate() {
    var ws = this.app.workspace;
    var leaf = ws.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = ws.getLeaf('tab');
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await ws.revealLeaf(leaf);
  }
}

module.exports = AxonPlugin;
