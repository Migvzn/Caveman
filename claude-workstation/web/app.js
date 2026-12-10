'use strict';
/* Claude Workstation : interface. Aucune dépendance, aucune requête hors de 127.0.0.1. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const GB = 1024 ** 3;
  const MB = 1024 ** 2;
  const NBSP = ' ';

  // ------------------------------------------------------------ session
  const params = new URLSearchParams(location.search);
  let token = '';
  try {
    token = params.get('t') || sessionStorage.getItem('ws-token') || '';
    if (params.get('t')) sessionStorage.setItem('ws-token', token);
  } catch (_) { token = params.get('t') || ''; }
  if (location.search) history.replaceState(null, '', '/');
  const clientId = Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) => n.toString(36)).join('').slice(0, 24).padEnd(12, '0');

  const S = { state: null, target: 'root', query: '', offline: false, fails: 0, cpu: [], timer: 0, inflight: false, lastFocus: null };

  // ------------------------------------------------------------ formats
  const nf1 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  const dateFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const fullFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

  const go = (b) => (b >= 100 * GB ? nf0.format(b / GB) : nf1.format(b / GB)) + NBSP + 'Go';
  const mo = (b) => nf0.format(b / MB) + NBSP + 'Mo';
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function ago(iso) {
    if (!iso) return '';
    const s = (Date.parse(iso) - Date.now()) / 1000;
    const a = Math.abs(s);
    if (a < 60) return 'à l’instant';
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    if (a < 7 * 86400) return rtf.format(Math.round(s / 86400), 'day');
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: a > 300 * 86400 ? 'numeric' : undefined });
  }

  function shortPath(p) {
    return String(p || '').replace(/^[A-Za-z]:\\Users\\[^\\]+/, '~').replace(/^\/home\/[^/]+|^\/root/, '~');
  }

  function el(tag, attrs, ...children) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === false || v == null) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = v;
        else n.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of children) if (c != null) n.append(c);
    return n;
  }

  function icon(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }

  // ------------------------------------------------------------ API
  async function api(path, opts = {}) {
    const headers = { 'X-WS-Token': token, 'X-WS-Client': clientId };
    if (opts.body) headers['Content-Type'] = 'application/json';
    let res;
    try {
      res = await fetch(path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
    } catch (e) {
      S.fails += 1;
      if (S.fails >= 2) offline('lost');
      const err = new Error('network');
      err.code = 'network';
      throw err;
    }
    S.fails = 0;
    let data = null;
    try { data = await res.json(); } catch (_) { /* réponse vide */ }
    if (res.status === 403 && data && data.error === 'token') { offline('token'); }
    if (!res.ok || !data || data.ok === false) {
      const err = new Error((data && data.detail) || 'failed');
      err.code = (data && data.error) || 'failed';
      err.detail = data && data.detail;
      throw err;
    }
    return data;
  }

  // ------------------------------------------------------------ messages
  function toast(text, kind) {
    const box = $('#toasts');
    const close = el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Fermer le message' }, icon('i-x'));
    const t = el('div', { class: 'toast' + (kind === 'error' ? ' error' : ''), role: kind === 'error' ? 'alert' : null }, el('p', { text }), close);
    const remove = () => t.remove();
    close.addEventListener('click', remove);
    box.append(t);
    while (box.children.length > 3) box.firstElementChild.remove();
    setTimeout(remove, kind === 'error' ? 9000 : 4500);
  }

  function offline(reason) {
    if (S.offline && reason !== 'stopped') return;
    S.offline = true;
    clearTimeout(S.timer);
    document.body.classList.add('offline');
    const text = {
      token: 'Cette fenêtre appartient à une session terminée. Fermez-la, puis relancez Claude Workstation depuis le menu Démarrer.',
      lost: 'Le tableau de bord ne répond plus : il s’arrête quand on ferme sa fenêtre. Relancez Claude Workstation depuis le menu Démarrer.',
      stopped: 'Claude Workstation est arrêté. Vous pouvez fermer cette fenêtre.',
    }[reason] || '';
    $('#banner-text').textContent = text;
    $('#banner').hidden = false;
  }

  const TOOL_NAMES = { claude: 'Claude Code', code: 'VS Code', git: 'Git', node: 'Node.js', wt: 'Windows Terminal', npm: 'npm' };

  function errorText(e, label) {
    switch (e.code) {
      case 'missing-tool': {
        const name = TOOL_NAMES[e.detail] || e.detail || 'Cet outil';
        return `${name} n’est pas installé sur ce PC. Installez-le, puis réessayez.`;
      }
      case 'not-found': return `Le dossier ${label || ''} n’existe plus. La liste a été actualisée.`.replace('  ', ' ');
      case 'no-dev': return 'Ce projet n’a pas de script « dev » dans package.json.';
      case 'network': return 'Le tableau de bord ne répond pas. Réessayez dans un instant.';
      case 'token': return 'Session terminée : relancez Claude Workstation.';
      default: return `L’action n’a pas abouti${e.detail ? ' : ' + e.detail : ''}. Réessayez ; si cela continue, consultez workstation.log.`;
    }
  }

  // ------------------------------------------------------------ cible
  function targetInfo(id) {
    const s = S.state;
    if (!s) return { id: 'root', label: 'Projets' };
    if (id && id !== 'root') {
      const p = s.projects.find((x) => x.id === id) || s.folders.find((x) => x.id === id);
      if (p) return { id, label: p.name || p.label, project: p.name ? p : null };
    }
    return { id: 'root', label: s.root.label };
  }

  function setTarget(id) {
    S.target = id || 'root';
    const t = targetInfo(S.target);
    S.target = t.id;
    $('#target-name').textContent = t.label;
    $('#target-reset').hidden = t.id === 'root';
    $('#target-reset').textContent = `revenir à ${S.state ? S.state.root.label : 'Projets'}`;
    $$('[data-target-label]').forEach((n) => { n.textContent = 'dans ' + t.label; });
    $$('.project').forEach((row) => {
      const on = row.dataset.id === S.target;
      row.classList.toggle('selected', on);
      $('.p-main', row).setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ------------------------------------------------------------ actions
  const OK_TEXT = {
    'open-claude': (l) => `Claude Code s’ouvre dans ${l}.`,
    'open-code': (l) => `VS Code s’ouvre sur ${l}.`,
    'open-terminal': (l) => `Terminal ouvert dans ${l}.`,
    'open-explorer': (l) => `Dossier ${l} ouvert.`,
    'run-dev': (l) => `« npm run dev » tourne dans un terminal pour ${l}. Fermez ce terminal pour l’arrêter.`,
  };

  async function act(action, id) {
    if (S.offline) return;
    const t = targetInfo(id);
    try {
      const r = await api('/api/action', { method: 'POST', body: { action, id: t.id } });
      const label = r.label || t.label;
      toast(OK_TEXT[action](label) + (S.state && S.state.demo ? ' (démonstration : rien n’est lancé)' : ''));
      if (action !== 'open-explorer' && action !== 'open-terminal') setTimeout(() => loadState(), 1500);
    } catch (e) {
      if (e.code === 'token') return;
      toast(errorText(e, t.label), 'error');
      if (e.code === 'not-found') loadState(true);
    }
  }

  // ------------------------------------------------------------ rendu
  function renderProjects() {
    const s = S.state;
    const list = $('#project-list');
    const empty = $('#projects-empty');
    const q = S.query.trim().toLowerCase();
    const items = s.projects.filter((p) => !q || p.name.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)) || (p.branch || '').toLowerCase().includes(q));
    $('#project-count').textContent = s.projects.length ? String(s.projects.length) : '';
    list.replaceChildren();
    empty.replaceChildren();

    if (!items.length) {
      list.hidden = true;
      empty.hidden = false;
      if (q) {
        const clear = el('button', { type: 'button', class: 'btn ghost', text: 'Effacer la recherche' });
        clear.addEventListener('click', () => { $('#search').value = ''; S.query = ''; renderProjects(); $('#search').focus(); });
        empty.append(el('p', { text: `Aucun projet ne correspond à « ${S.query.trim()} ».` }), clear);
      } else {
        const create = el('button', { type: 'button', class: 'btn primary', text: 'Créer un projet' });
        create.addEventListener('click', openNew);
        empty.append(
          el('p', { text: `Aucun projet dans ${s.root.label} pour l’instant.` }),
          el('p', { class: 'muted', text: s.root.exists ? 'Créez-en un ou clonez un dépôt : il apparaîtra ici, du plus récent au plus ancien.' : `Le dossier ${shortPath(s.root.path)} sera créé avec votre premier projet.` }),
          create,
        );
      }
      return;
    }
    list.hidden = false;
    empty.hidden = true;

    const frag = document.createDocumentFragment();
    for (const p of items) {
      const meta = el('span', { class: 'p-meta' });
      if (p.git) {
        meta.append(el('span', { class: 'p-branch', title: 'Branche Git' }, icon('i-branch'), document.createTextNode(p.branch || 'git')));
      }
      for (const tag of p.tags) meta.append(el('span', { class: 'tag', text: tag }));
      if (p.claudeMd) meta.append(el('span', { class: 'tag accent', text: 'CLAUDE.md', title: 'Ce projet a des instructions pour Claude' }));
      if (!p.git && !p.tags.length && !p.claudeMd) meta.append(document.createTextNode(shortPath(p.path)));

      const main = el('button', { type: 'button', class: 'p-main', 'aria-pressed': 'false', title: `Choisir ${p.name} comme cible (double-clic : Claude Code)` },
        el('span', { class: 'p-name', text: p.name }),
        meta,
        el('span', { class: 'p-time', text: ago(p.activity), title: 'Dernière activité : ' + fullFmt.format(new Date(p.activity)) }),
      );
      main.addEventListener('click', () => setTarget(S.target === p.id ? 'root' : p.id));
      main.addEventListener('dblclick', () => { setTarget(p.id); act('open-claude', p.id); });

      const actions = el('div', { class: 'p-actions' });
      const mk = (action, ico, tip, cls) => {
        const b = el('button', { type: 'button', class: 'icon-btn' + (cls ? ' ' + cls : ''), 'aria-label': `${tip} : ${p.name}`, 'data-tip': tip }, icon(ico));
        b.addEventListener('click', () => act(action, p.id));
        return b;
      };
      actions.append(mk('open-claude', 'i-prompt', 'Claude Code', 'claude'), mk('open-code', 'i-code', 'VS Code'), mk('open-explorer', 'i-folder', 'Dossier'));
      if (p.hasDev) actions.append(mk('run-dev', 'i-play', 'npm run dev'));

      const li = el('li', { class: 'project', 'data-id': p.id }, main, actions);
      frag.append(li);
    }
    list.append(frag);
    setTarget(S.target);
  }

  function renderFolders() {
    const list = $('#folder-list');
    list.replaceChildren();
    for (const f of S.state.folders) {
      const main = el('button', { type: 'button', class: 'f-main', title: f.exists ? `Ouvrir ${f.path}` : `${f.path} n’existe pas encore` },
        icon('i-folder'), el('span', { class: 'f-label', text: f.label }), el('span', { class: 'f-path', text: shortPath(f.path) }));
      main.addEventListener('click', () => act('open-explorer', f.id));
      const claude = el('button', { type: 'button', class: 'icon-btn', 'aria-label': `Claude Code dans ${f.label}`, 'data-tip': 'Claude Code ici' }, icon('i-prompt'));
      claude.addEventListener('click', () => act('open-claude', f.id));
      const term = el('button', { type: 'button', class: 'icon-btn', 'aria-label': `Terminal dans ${f.label}`, 'data-tip': 'Terminal ici' }, icon('i-term'));
      term.addEventListener('click', () => act('open-terminal', f.id));
      list.append(el('li', { class: f.exists ? null : 'missing' }, main, claude, term));
    }
  }

  function renderLinks() {
    const list = $('#link-list');
    list.replaceChildren();
    for (const l of S.state.links) {
      if (!/^https?:\/\//.test(l.url)) continue;
      list.append(el('li', null, el('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer', title: l.note ? `${l.note} · ${l.url}` : l.url }, el('span', { text: l.label }), icon('i-out'))));
    }
  }

  function renderTools() {
    const list = $('#tools');
    list.replaceChildren();
    for (const key of ['claude', 'code', 'git', 'node', 'wt']) {
      const t = S.state.tools[key];
      if (!t) continue;
      const li = el('li', { class: 'tool' + (t.found ? '' : ' missing') }, document.createTextNode(TOOL_NAMES[key]));
      if (t.found && t.version) li.append(el('span', { class: 'v', text: t.version }));
      if (!t.found) li.append(el('span', { text: 'absent' }));
      list.append(li);
    }
    if (S.state.demo) list.append(el('li', { class: 'tool missing', text: 'Mode démonstration : aucune action n’est exécutée' }));
  }

  function renderAll() {
    renderProjects();
    renderFolders();
    renderLinks();
    renderTools();
    $('#new-root').textContent = S.state.root.path;
  }

  function renderMetrics(m) {
    // Processeur
    if (typeof m.cpu === 'number') {
      S.cpu.push(m.cpu);
      if (S.cpu.length > 30) S.cpu.shift();
      $('#cpu-value').textContent = nf0.format(m.cpu) + NBSP + '%';
      const n = S.cpu.length;
      if (n > 1) {
        const pts = S.cpu.map((v, i) => [((i + (30 - n)) / 29) * 60, 17 - (v / 100) * 15]);
        const line = 'M' + pts.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join(' L');
        $('#m-cpu .spark-line').setAttribute('d', line);
        $('#m-cpu .spark-area').setAttribute('d', `${line} L${pts[n - 1][0].toFixed(1)} 18 L${pts[0][0].toFixed(1)} 18 Z`);
      }
    }
    // Mémoire
    if (m.memory && m.memory.total) {
      const used = m.memory.total - m.memory.available;
      const pct = (used / m.memory.total) * 100;
      $('#ram-value').textContent = `${nf1.format(used / GB)}/${nf1.format(m.memory.total / GB)}${NBSP}Go`;
      setBar($('#ram-bar'), pct, pct >= 92 ? 'bad' : pct >= 80 ? 'warn' : '');
      $('#btn-ram').dataset.tip = `Mémoire utilisée : ${nf0.format(pct)} % (cliquez pour le détail)`;
    }
    // Disque système
    const d = m.disks && m.disks[0];
    if (d) {
      const freePct = (d.free / d.total) * 100;
      $('#disk-label').textContent = d.name;
      $('#disk-value').textContent = go(d.free) + ' libres';
      setBar($('#disk-bar'), 100 - freePct, freePct < 8 ? 'bad' : freePct < 15 ? 'warn' : '');
      $('#m-disk').dataset.tip = m.disks.map((x) => `${x.name} ${go(x.free)} libres sur ${go(x.total)}`).join(' · ');
    }
    // Batterie
    const bat = m.battery;
    const bm = $('#m-bat');
    if (bat) {
      bm.hidden = false;
      $('#bat-value').textContent = bat.percent + NBSP + '%';
      bm.classList.toggle('charging', !!bat.plugged);
      bm.dataset.tip = bat.charging ? 'En charge' : bat.plugged ? 'Sur secteur' : 'Sur batterie';
      $('#bat-value').style.color = !bat.plugged && bat.percent <= 15 ? 'var(--bad)' : '';
    } else {
      bm.hidden = true;
    }
    // Plus gourmands
    const top = $('#top-list');
    top.replaceChildren();
    for (const p of m.top || []) {
      const name = el('span', { class: 'proc', text: p.name });
      if (p.count > 1) name.append(el('span', { class: 'n', text: '×' + p.count }));
      top.append(el('li', null, name, el('span', { class: 'mb', text: mo(p.bytes) })));
    }
    if (m.server) $('#bridge-ram').textContent = `Ce tableau de bord utilise ${mo(m.server.bytes)} (PowerShell) et s’arrête à la fermeture de la fenêtre.`;
  }

  function setBar(bar, pct, level) {
    bar.firstElementChild.style.setProperty('--v', Math.max(0, Math.min(100, pct)).toFixed(1) + '%');
    bar.classList.toggle('warn', level === 'warn');
    bar.classList.toggle('bad', level === 'bad');
  }

  // ------------------------------------------------------------ chargement et signal de vie
  async function loadState(fresh) {
    if (S.offline) return;
    try {
      S.state = await api('/api/state' + (fresh ? '?fresh=1' : ''));
      renderAll();
    } catch (e) {
      if (e.code !== 'token' && !S.offline) toast(errorText(e), 'error');
    }
  }

  function schedule() {
    clearTimeout(S.timer);
    if (S.offline) return;
    if (document.visibilityState === 'visible') S.timer = setTimeout(tick, 3000);
    else S.timer = setTimeout(heartbeat, 30000);
  }

  async function tick() {
    if (S.offline || S.inflight) return;
    S.inflight = true;
    try { renderMetrics(await api('/api/metrics')); } catch (_) { /* géré dans api() */ }
    S.inflight = false;
    schedule();
  }

  async function heartbeat() {
    if (S.offline) return;
    try { await api('/api/heartbeat', { method: 'POST' }); } catch (_) { /* géré dans api() */ }
    schedule();
  }

  document.addEventListener('visibilitychange', () => {
    if (S.offline) return;
    if (document.visibilityState === 'visible') { clearTimeout(S.timer); tick(); loadState(); } else schedule();
  });

  window.addEventListener('pagehide', () => {
    if (!token || S.offline) return;
    try { navigator.sendBeacon('/api/bye', new Blob([`${token} ${clientId}`], { type: 'text/plain' })); } catch (_) { /* rien */ }
  });

  // ------------------------------------------------------------ horloge
  function clock() {
    const now = new Date();
    $('#date').textContent = cap(dateFmt.format(now));
    $('#time').textContent = timeFmt.format(now);
    $('#time').setAttribute('datetime', now.toISOString());
    const h = now.getHours();
    $('#greet').textContent = h >= 5 && h < 12 ? 'Bonjour.' : h >= 12 && h < 18 ? 'Bon après-midi.' : 'Bonsoir.';
    setTimeout(clock, (60 - now.getSeconds()) * 1000 + 50);
  }

  // ------------------------------------------------------------ nouveau projet
  const dlg = $('#dlg-new');
  const form = $('#form-new');
  const nameIn = $('#new-name');
  const urlIn = $('#new-url');
  let nameAuto = true;

  const TPL_NOTE = {
    'empty': 'Le dossier est créé tout de suite, avec Git, puis s’ouvre dans VS Code.',
    'next': 'L’installation se fait dans un terminal visible (1 à 3 minutes, connexion internet nécessaire). VS Code s’ouvre à la fin.',
    'next-supabase': 'Installation dans un terminal visible. Ensuite, copiez .env.example en .env.local et ajoutez les clés de votre projet Supabase.',
    'vite-react': 'Installation dans un terminal visible (1 à 2 minutes). VS Code s’ouvre à la fin.',
    'shopify-theme': 'Shopify CLI est téléchargé le temps de l’installation, puis le thème Skeleton est copié. Aucune connexion à une boutique n’est demandée à cette étape.',
    'clone': 'Le dépôt est cloné dans un terminal visible. Pour un dépôt privé, Git vous demandera de vous connecter.',
  };

  const tpl = () => (form.querySelector('input[name="template"]:checked') || {}).value || 'empty';

  function updateTpl() {
    const t = tpl();
    $('#url-field').hidden = t !== 'clone';
    $('#tpl-note').textContent = TPL_NOTE[t];
    $('#btn-create').textContent = t === 'clone' ? 'Cloner le dépôt' : 'Créer le projet';
  }

  function fieldError(input, errEl, msg) {
    errEl.textContent = msg || '';
    errEl.hidden = !msg;
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !msg;
  }

  function checkName() {
    const v = nameIn.value.trim();
    let msg = '';
    if (!v) msg = 'Donnez un nom au dossier du projet.';
    else if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(v) || v.endsWith('.') || v.includes('..')) msg = 'Utilisez seulement des lettres sans accent, des chiffres, et - _ . (pas d’espace). Exemple : boutique-cafe';
    else if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(v)) msg = 'Ce nom est réservé par Windows. Choisissez-en un autre.';
    else if (S.state && S.state.projects.some((p) => p.name.toLowerCase() === v.toLowerCase())) msg = `Un projet « ${v} » existe déjà. Choisissez un autre nom.`;
    return fieldError(nameIn, $('#new-name-err'), msg);
  }

  function checkUrl() {
    if (tpl() !== 'clone') return fieldError(urlIn, $('#new-url-err'), '');
    const v = urlIn.value.trim();
    let msg = '';
    if (!v) msg = 'Collez l’adresse https du dépôt.';
    else if (!/^https:\/\/[A-Za-z0-9.-]+(:\d{1,5})?\/[A-Za-z0-9._~/-]+$/.test(v)) msg = 'Utilisez une adresse https, par exemple https://github.com/compte/depot.git';
    return fieldError(urlIn, $('#new-url-err'), msg);
  }

  function slugFromUrl(v) {
    const m = /\/([A-Za-z0-9._-]+?)(\.git)?\/?$/.exec(v.trim());
    return m ? m[1] : '';
  }

  function openNew() {
    if (S.offline || !S.state) return;
    S.lastFocus = document.activeElement;
    form.reset();
    nameAuto = true;
    fieldError(nameIn, $('#new-name-err'), '');
    fieldError(urlIn, $('#new-url-err'), '');
    $('#new-root').textContent = S.state.root.path;
    updateTpl();
    dlg.showModal();
    nameIn.focus();
  }

  form.addEventListener('change', (e) => { if (e.target.name === 'template') { updateTpl(); if (tpl() === 'clone') urlIn.focus(); } });
  nameIn.addEventListener('blur', () => { if (nameIn.value.trim()) checkName(); });
  nameIn.addEventListener('input', () => { nameAuto = !nameIn.value; if (nameIn.hasAttribute('aria-invalid')) checkName(); });
  urlIn.addEventListener('blur', () => { if (urlIn.value.trim()) checkUrl(); });
  urlIn.addEventListener('input', () => {
    if (nameAuto) { nameIn.value = slugFromUrl(urlIn.value); if (nameIn.hasAttribute('aria-invalid')) checkName(); }
    if (urlIn.hasAttribute('aria-invalid')) checkUrl();
  });
  $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('close', () => { if (S.lastFocus && S.lastFocus.focus) S.lastFocus.focus(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const okUrl = checkUrl();
    const okName = checkName();
    if (!okUrl) { urlIn.focus(); return; }
    if (!okName) { nameIn.focus(); return; }
    const btn = $('#btn-create');
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    const name = nameIn.value.trim();
    try {
      const r = await api('/api/action', { method: 'POST', body: { action: 'new-project', name, template: tpl(), url: urlIn.value.trim() } });
      dlg.close();
      const demo = S.state.demo ? ' (démonstration : rien n’est créé)' : '';
      if (r.mode === 'created') {
        toast(`Projet ${name} créé${r.git ? ' avec Git' : ''}.${r.code ? ' VS Code s’ouvre.' : ''}${demo}`);
      } else {
        toast(`Installation de ${name} lancée dans le terminal. Le projet apparaîtra ici une fois prêt.${demo}`);
        setTimeout(() => loadState(true), 20000);
      }
      await loadState(true);
      const p = S.state && S.state.projects.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (p) setTarget(p.id);
    } catch (err) {
      if (err.code === 'invalid-name') { fieldError(nameIn, $('#new-name-err'), 'Ce nom n’est pas utilisable. Lettres sans accent, chiffres, et - _ . seulement.'); nameIn.focus(); }
      else if (err.code === 'exists') { fieldError(nameIn, $('#new-name-err'), `Un dossier « ${name} » existe déjà dans ${S.state.root.label}. Choisissez un autre nom.`); nameIn.focus(); }
      else if (err.code === 'invalid-url') { fieldError(urlIn, $('#new-url-err'), 'Cette adresse n’est pas une adresse https de dépôt Git.'); urlIn.focus(); }
      else toast(errorText(err), 'error');
    } finally {
      btn.removeAttribute('aria-busy');
    }
  });

  // ------------------------------------------------------------ boutons et clavier
  $$('.launch-btn[data-act]').forEach((b) => b.addEventListener('click', () => act(b.dataset.act, S.target)));
  $('#btn-new').addEventListener('click', openNew);
  $('#target-reset').addEventListener('click', () => setTarget('root'));
  $('#btn-refresh').addEventListener('click', async () => { await loadState(true); if (!S.offline) toast('Liste actualisée.'); });

  const fullBtn = $('#btn-full');
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => toast('Le plein écran n’est pas disponible ici. Essayez la touche F11.', 'error'));
  }
  fullBtn.addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', () => {
    const on = !!document.fullscreenElement;
    fullBtn.setAttribute('aria-label', on ? 'Quitter le plein écran' : 'Plein écran');
    fullBtn.dataset.tip = on ? 'Quitter le plein écran · F' : 'Plein écran · F';
  });

  $('#btn-quit').addEventListener('click', async () => {
    if (S.offline) { window.close(); return; }
    try { await api('/api/action', { method: 'POST', body: { action: 'quit' } }); } catch (_) { /* déjà arrêté */ }
    offline('stopped');
    setTimeout(() => window.close(), 400);
  });

  const ramBtn = $('#btn-ram');
  const ramPop = $('#ram-pop');
  function setPop(open) {
    ramPop.hidden = !open;
    ramBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  ramBtn.addEventListener('click', (e) => { e.stopPropagation(); setPop(ramPop.hidden); });
  document.addEventListener('click', (e) => { if (!ramPop.hidden && !ramPop.contains(e.target)) setPop(false); });

  const search = $('#search');
  search.addEventListener('input', () => { S.query = search.value; renderProjects(); });

  function moveInList(dir) {
    const rows = $$('.p-main');
    if (!rows.length) return;
    const i = rows.indexOf(document.activeElement);
    const next = i < 0 ? (dir > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, i + dir));
    rows[next].focus();
    rows[next].scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    if (dlg.open) return;
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (e.key === 'Escape') {
      if (!ramPop.hidden) { setPop(false); ramBtn.focus(); return; }
      if (t === search && search.value) { search.value = ''; S.query = ''; renderProjects(); return; }
      if (t === search) { search.blur(); return; }
      if (S.target !== 'root') setTarget('root');
      return;
    }
    if (typing) {
      if (t === search && e.key === 'ArrowDown') { e.preventDefault(); moveInList(1); }
      return;
    }
    const inList = t && t.classList && t.classList.contains('p-main');
    switch (e.key) {
      case 'ArrowDown': if (inList || t === document.body) { e.preventDefault(); moveInList(1); } return;
      case 'ArrowUp': if (inList) { e.preventDefault(); moveInList(-1); } return;
      case '/': e.preventDefault(); search.focus(); search.select(); return;
      default: break;
    }
    if (S.offline) return;
    switch (e.key.toLowerCase()) {
      case 'c': e.preventDefault(); act('open-claude', S.target); break;
      case 'v': e.preventDefault(); act('open-code', S.target); break;
      case 't': e.preventDefault(); act('open-terminal', S.target); break;
      case 'n': e.preventDefault(); openNew(); break;
      case 'f': e.preventDefault(); toggleFull(); break;
      case 'r': e.preventDefault(); loadState(true).then(() => { if (!S.offline) toast('Liste actualisée.'); }); break;
      default: break;
    }
  });

  // ------------------------------------------------------------ démarrage
  clock();
  if (!token) {
    offline('token');
  } else {
    loadState().then(tick);
  }
})();
