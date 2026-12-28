{
/* ------------------------------------------------------------------
   À modifier par RUN76 : les pièces, leurs prix et les tarifs.
   prix: null affiche « Prix à venir » ; prix: 45 affiche « 45 € ».
------------------------------------------------------------------- */
const PIECES = [
  { id:'veste',      nom:'Veste de survêtement noire',    type:'Survêtements', prix:null, tailles:['S','M','L','XL'] },
  { id:'pantalon',   nom:'Pantalon de survêtement noir',  type:'Survêtements', prix:null, tailles:['S','M','L','XL'] },
  { id:'coupe-vent', nom:'Coupe-vent running argent',     type:'Running',      prix:null, tailles:['S','M','L','XL'] },
  { id:'tshirt',     nom:'T-shirt running blanc',         type:'Running',      prix:null, tailles:['S','M','L','XL'] },
  { id:'short',      nom:'Short running noir',            type:'Running',      prix:null, tailles:['S','M','L','XL'] },
  { id:'sweat',      nom:'Sweat à capuche gris',          type:'Sportswear',   prix:null, tailles:['S','M','L','XL'] },
];
const ZONES = { havre:{ nom:'Le Havre', prix:10 }, alentours:{ nom:'alentours du Havre', prix:15 } };
const DELAI_JOURS = 21;

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const parId = Object.fromEntries(PIECES.map(p => [p.id, p]));

/* ---------- Dates ---------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const lis = s => { const [a,m,j] = s.split('-').map(Number); return new Date(a, m-1, j); };
const dit = (d, jour) => {
  const n = d.getDate() === 1 ? '1er' : d.getDate();
  const s = `${n}\u00a0${d.toLocaleDateString('fr-FR', { month:'long' })}`;
  return jour ? `${d.toLocaleDateString('fr-FR', { weekday:'long' })} ${s}` : s;
};
const auj = new Date(), tot = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + DELAI_JOURS);
$$('.des').forEach(t => { t.textContent = dit(tot); t.dateTime = iso(tot); });
$('#jour0').textContent = dit(auj); $('#jour0').dateTime = iso(auj);
$('#date').min = iso(tot);

/* ---------- État, gardé sur l'appareil ---------- */
const CLE = 'run76-commande';
let etat = { sac:{}, zone:'havre', ville:'', date:iso(tot) };
const charge = s => {
  if (!s || typeof s !== 'object') return;
  const sac = {};
  for (const k in s.sac || {}) { const [id,t] = k.split('|'); const q = s.sac[k] | 0; if (parId[id]?.tailles.includes(t) && q > 0) sac[k] = Math.min(q, 20); }
  etat = { sac, zone: ZONES[s.zone] ? s.zone : 'havre', ville: String(s.ville || '').slice(0, 60), date: /^\d{4}-\d\d-\d\d$/.test(s.date) && s.date >= iso(tot) ? s.date : iso(tot) };
};
try { charge(JSON.parse(localStorage.getItem(CLE))); } catch {}
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch {} };
const total = () => Object.values(etat.sac).reduce((a, b) => a + b, 0);
const pl = n => `${n} pièce${n > 1 ? 's' : ''}`;

/* ---------- Pièces ---------- */
let filtre = 'Tout';
const types = ['Tout', ...new Set(PIECES.map(p => p.type))];
$('.filtres').innerHTML = types.map(t => `<button type="button" aria-pressed="${t === filtre}">${t}</button>`).join('');
$('#grille').innerHTML = PIECES.map(p => `
  <li class="piece" data-id="${p.id}" data-type="${p.type}">
    <div class="photo"><img src="img/${p.id}.webp" alt="${p.nom}" width="640" height="800" loading="lazy"><svg aria-hidden="true"><use href="#arc"/></svg></div>
    <h3>${p.nom}</h3><p>${p.prix == null ? 'Prix à venir' : p.prix + ' €'}</p>
    <div class="tailles" role="group" aria-label="Tailles, ${p.nom}">${p.tailles.map(t => `<button type="button" data-t="${t}" aria-pressed="false" aria-label="Taille ${t}">${t}</button>`).join('')}</div>
  </li>`).join('');

$('.filtres').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  filtre = b.textContent;
  const applique = () => {
    $$('.filtres button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.piece').forEach(c => { c.hidden = filtre !== 'Tout' && c.dataset.type !== filtre; c.style.display = c.hidden ? 'none' : ''; });
  };
  if (!calme && document.startViewTransition) {
    $$('.piece').forEach(c => c.style.viewTransitionName = 'p-' + c.dataset.id);
    document.startViewTransition(applique).finished.finally(() => $$('.piece').forEach(c => c.style.viewTransitionName = ''));
  } else applique();
});
$('#grille').addEventListener('click', e => {
  const b = e.target.closest('.tailles button'); if (!b) return;
  const c = b.closest('.piece'), k = c.dataset.id + '|' + b.dataset.t;
  if (etat.sac[k]) delete etat.sac[k];
  else { etat.sac[k] = 1; const f = c.querySelector('.photo'); f.classList.remove('ajout'); void f.offsetWidth; f.classList.add('ajout'); }
  rend();
});

/* ---------- Commande ---------- */
const texte = () => {
  const l = Object.entries(etat.sac).map(([k, q]) => { const [id, t] = k.split('|'); return `• ${parId[id].nom}, taille ${t}${q > 1 ? `, x${q}` : ''}`; });
  const z = ZONES[etat.zone], lieu = etat.zone === 'havre' ? z.nom : (etat.ville.trim() || z.nom);
  return `Bonjour RUN76, je souhaite commander :\n${l.length ? l.join('\n') : '• (vos pièces apparaîtront ici)'}\n\nLivraison : ${lieu}, dès ${z.prix} €\nDate souhaitée : ${dit(lis(etat.date), true).replace(/\u00a0/g, ' ')}`;
};
let avant = -1;
const rend = () => {
  const n = total(), c = $('#compte');
  if (n !== avant) { c.textContent = n; if (avant >= 0) { c.classList.remove('bat'); void c.offsetWidth; c.classList.add('bat'); } avant = n; }
  $$('.piece').forEach(p => p.querySelectorAll('.tailles button').forEach(b => b.setAttribute('aria-pressed', !!etat.sac[p.dataset.id + '|' + b.dataset.t])));
  const ul = $('#lignes'), cles = Object.keys(etat.sac);
  [...ul.children].forEach(li => { if (!etat.sac[li.dataset.k]) li.remove(); });
  cles.forEach(k => {
    let li = [...ul.children].find(x => x.dataset.k === k);
    if (!li) {
      const [id, t] = k.split('|'), p = parId[id];
      li = document.createElement('li'); li.dataset.k = k;
      li.innerHTML = `<img src="img/${id}.webp" alt="" width="64" height="76"><div><b>${p.nom}</b><small>Taille ${t}</small></div>
        <div class="qte"><button type="button" data-q="-1" aria-label="Retirer une pièce : ${p.nom}, taille ${t}">−</button><output></output><button type="button" data-q="1" aria-label="Ajouter une pièce : ${p.nom}, taille ${t}">+</button></div>`;
      ul.append(li);
    }
    li.querySelector('output').textContent = etat.sac[k];
  });
  $('#vide').hidden = n > 0;
  $('#champ-ville').hidden = etat.zone !== 'alentours';
  $('#message').textContent = texte();
  $('#barre span').innerHTML = `${pl(n)}<small>dès le ${dit(tot)}</small>`;
  barre(); garde();
};
$('#lignes').addEventListener('click', e => {
  const b = e.target.closest('[data-q]'); if (!b) return;
  const k = b.closest('li').dataset.k; etat.sac[k] = Math.min(20, etat.sac[k] + +b.dataset.q); if (etat.sac[k] < 1) delete etat.sac[k];
  rend();
});
const champs = () => { $('#zone-' + etat.zone).checked = true; $('#ville').value = etat.ville; $('#date').value = etat.date; };
$('#infos').addEventListener('submit', e => e.preventDefault());
$('#infos').addEventListener('input', e => {
  if (e.target.name === 'zone') etat.zone = e.target.value;
  if (e.target.id === 'ville') etat.ville = e.target.value;
  if (e.target.id === 'date') etat.date = e.target.value >= iso(tot) ? e.target.value : iso(tot);
  $('#retour').textContent = ''; rend();
});
$('#date').addEventListener('change', () => { $('#date').value = etat.date; });
$('#envoyer').addEventListener('click', e => {
  const dis = t => { $('#retour').textContent = t; };
  if (!total()) { e.preventDefault(); return dis('Choisissez d’abord une taille sous une pièce.'); }
  if (etat.zone === 'alentours' && !etat.ville.trim()) { e.preventDefault(); dis('Indiquez votre ville pour la livraison.'); return $('#ville').focus(); }
  const rate = () => dis('La copie n’a pas marché : appuyez longuement sur le message pour le copier.');
  try { navigator.clipboard.writeText(texte()).then(() => dis('Message copié. Collez-le dans la conversation TikTok.'), rate); } catch { rate(); }
});

/* ---------- En-tête et barre du bas ---------- */
let surCommande = false;
const barre = () => { $('#barre').hidden = !total() || surCommande; };
new IntersectionObserver(([x]) => { surCommande = x.isIntersecting || x.boundingClientRect.top < 0; barre(); }, { rootMargin:'0px 0px -30% 0px' }).observe($('#commande'));
new IntersectionObserver(([x]) => $('#haut').classList.toggle('pose', !x.isIntersecting), { rootMargin:'-60px 0px 0px' }).observe($('#enseigne'));
$('.jours').innerHTML = Array.from({ length: DELAI_JOURS + 1 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
new IntersectionObserver(([x], o) => { if (x.isIntersecting) { $('.course').classList.add('vu'); o.disconnect(); } }, { threshold:.6 }).observe($('.course'));

const demarre = d => { if (d?.sac) charge(d); champs(); rend(); };
const hot = window.claude?.hot;
hot?.snapshot?.(() => etat);
if (hot?.ready) hot.ready(demarre); else demarre(hot?.data);

/* ---------- L'eau du bassin : la ville et l'enseigne s'y reflètent ---------- */
const FS = `precision highp float;uniform sampler2D uV,uL;uniform vec2 uR;uniform float uT,uE,uK;uniform vec4 uS,uG;uniform vec3 uD[4];
float ville(vec2 p){vec2 q=(p-uS.xy)/uS.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;return texture2D(uV,q).r;}
float mot(vec2 p){vec2 q=(p-uG.xy)/uG.zw;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 0.;return texture2D(uL,q).r;}
void main(){vec2 p=vec2(gl_FragCoord.x,uR.y*uK-gl_FragCoord.y)/uK;float eau=uS.y+uS.w;float c=0.;
 if(p.y<eau){c=ville(p);}else{float d=p.y-eau;float f=log(d+9.)*17.;
  float w=sin(f-uT*1.5+sin(p.x*.011+uT*.35)*2.2)*.55+sin(f*2.3-uT*2.6+p.x*.027)*.3+sin(p.x*.05+uT*.9+f*.6)*.15;
  float g=0.;for(int i=0;i<4;i++){float a=uD[i].z;if(a>0.&&a<3.){vec2 v=(p-uD[i].xy)*vec2(1.,2.3);float r=length(v);g+=sin(r*.16-a*11.)*exp(-abs(r-a*105.)*.035)*exp(-a*1.5);}}
  w+=g*2.4;float ax=1.+d*.045;
  float s=0.;for(int i=0;i<7;i++){float k=float(i)/6.;float o=(k-.5)*(8.+d*.5);s+=ville(vec2(p.x+w*ax*(1.+k*.5),eau-d*.92-o+w*2.5));}s/=7.;
  c=s*1.5*exp(-d/150.)+s*s*1.2*exp(-d/260.);
  float b=uG.y+uG.w;float e=p.y-b;if(e>0.&&e<uG.w*1.25){float m=0.;float am=1.5+e*.075;for(int i=0;i<5;i++){float k=float(i)/4.-.5;m+=mot(vec2(p.x+w*am,b-e*.95+k*(2.+e*.12)+w*1.4));}c+=m/5.*uE*.46*exp(-e/(uG.w*.55));}
  c+=max(g,0.)*.05;}
 gl_FragColor=vec4(vec3(c),1.);}`;
const cv = $('#eau'), hero = $('#accueil');
const image = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
let G = {};
const place = () => {
  const W = hero.clientWidth, H = hero.clientHeight, r = 396 / 1026;
  let sw, haut, lw;
  if (W < 1000) { sw = Math.min(W * 1.5, H * .37 / r); sw = Math.max(sw, W * 1.02); haut = 44; lw = Math.min(W * .86, H * .56); }
  else { sw = Math.min(W, 1560); haut = Math.min(0, H * .56 - sw * r); lw = Math.min(W * .42, H * .72); }
  const eau = haut + sw * r, lh = lw * 276 / 830, lx = (W - lw) / 2, ly = eau + (W < 1000 ? H * .035 : H * .03);
  const vx = W < 1000 ? Math.min(0, Math.max(W - sw, W / 2 - sw * .58)) : (W - sw) / 2;
  G = { W, H, ville:[vx, haut, sw, sw * r], mot:[lx, ly, lw, lh] };
  hero.style.setProperty('--lx', lx + 'px'); hero.style.setProperty('--ly', ly + 'px'); hero.style.setProperty('--lw', lw + 'px');
};
place();
const eau = async () => {
  const chemins = [...$('#enseigne').querySelectorAll('path')].map(p => `<path fill="${p.getAttribute('fill')}" d="${p.getAttribute('d')}"/>`).join('');
  const [iv, il] = await Promise.all([image('img/havre.jpg'), image('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="341" viewBox="14 12 830 276" preserveAspectRatio="none"><g fill-rule="evenodd">${chemins}</g></svg>`))]);
  const cl = document.createElement('canvas'); cl.width = 1024; cl.height = 341; const xl = cl.getContext('2d'); xl.fillRect(0, 0, 1024, 341); xl.drawImage(il, 0, 0, 1024, 341);
  const gl = cv.getContext('webgl', { antialias:false, alpha:false });
  if (!gl) { // sans WebGL : la même scène, immobile
    const fige = () => { place(); const k = Math.min(devicePixelRatio, 2), x = cv.getContext('2d'); cv.width = G.W * k; cv.height = G.H * k; x.scale(k, k); x.fillRect(0, 0, G.W, G.H); const [a, b, c, d] = G.ville; x.drawImage(iv, a, b, c, d); x.save(); x.globalAlpha = .35; x.translate(0, 2 * (b + d)); x.scale(1, -1); x.drawImage(iv, a, b, c, d); x.restore(); };
    fige(); addEventListener('resize', fige); return;
  }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n);
  [[iv, 'uV'], [cl, 'uL']].forEach(([im, n], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(u(n), i); });
  const U = { R:u('uR'), T:u('uT'), E:u('uE'), K:u('uK'), S:u('uS'), G:u('uG'), D:u('uD[0]') };
  let k = 1; const gouttes = Array.from({ length:4 }, () => ({ x:0, y:0, t:-9 })); let ig = 0;
  const taille = () => { place(); k = Math.min(devicePixelRatio || 1, G.W < 700 ? 2 : 1.5); cv.width = Math.round(G.W * k); cv.height = Math.round(G.H * k); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, G.W, G.H); gl.uniform1f(U.K, k); gl.uniform4f(U.S, ...G.ville); gl.uniform4f(U.G, ...G.mot); };
  const t0 = performance.now(); let visible = true, boucle = 0;
  const dessine = n => { const t = (n - t0) / 1000; gl.uniform1f(U.T, calme ? 2 : t); gl.uniform1f(U.E, calme ? 1 : Math.min(1, Math.max(0, (t - .3) / 1.1))); gl.uniform3fv(U.D, gouttes.flatMap(g => [g.x, g.y, g.t < 0 ? 0 : (n - g.t) / 1000])); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const tourne = n => { boucle = 0; dessine(n); if (visible && !calme && !document.hidden) boucle = requestAnimationFrame(tourne); };
  const relance = () => { if (!boucle) boucle = requestAnimationFrame(tourne); };
  taille(); relance();
  new ResizeObserver(() => { taille(); relance(); }).observe(hero);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) relance(); }).observe(hero);
  document.addEventListener('visibilitychange', relance);
  let dernier = 0;
  const goutte = (e, pause) => { if (calme || e.timeStamp - dernier < pause) return; const b = hero.getBoundingClientRect(), y = e.clientY - b.top; if (y < G.ville[1] + G.ville[3]) return; dernier = e.timeStamp; gouttes[ig++ % 4] = { x:e.clientX - b.left, y, t:performance.now() }; };
  hero.addEventListener('pointerdown', e => goutte(e, 0));
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') goutte(e, 420); });
};
eau().catch(e => console.warn('Eau immobile :', e));
}
