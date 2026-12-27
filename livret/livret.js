{
  const L = window.LOGEMENT, $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const icone = n => `<svg class="i i-${esc(n)}" aria-hidden="true"><use href="#i-${esc(n)}"/></svg>`;
  const maps = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

  /* les pages, dans l'ordre : titre et détail dans le menu, image et hauteur du cadrage,
     puis nom et icône dans la barre d'onglets ; « tel » = onglet montré aussi sur téléphone */
  const PAGES = [
    { id: "couverture", titre: "Couverture", detail: "Livret d’accueil", img: "couverture", y: 78 },
    { id: "bienvenue", titre: "Bienvenue", detail: "Chez vous !", img: "bienvenue", y: 98, onglet: "Bienvenue", icone: "canape" },
    { id: "informations", titre: "Informations", detail: "Adresse et Wi-Fi", img: "infos", y: 56, onglet: "Logement", icone: "maison", tel: true },
    { id: "arrivee", titre: "Arrivée & Départ", detail: `${L.arrivee.heure} et ${L.depart.heure}`, img: "arrivee", y: 100, onglet: "Arrivée", icone: "porte", tel: true },
    { id: "equipements", titre: "Équipements", detail: "À votre disposition", img: "equipements", y: 100, onglet: "Équipements", icone: "lit" },
    { id: "regles", titre: "Règles", detail: "Du logement", img: "regles", y: 7, onglet: "Règles", icone: "liste" },
    { id: "recommandations", titre: "Recommandations", detail: "Restaurants, activités", img: "recos", y: 100, onglet: "Adresses", icone: "boussole", tel: true },
    { id: "aide", titre: "Besoin d’aide ?", detail: "WhatsApp, téléphone", img: "aide", y: 31, onglet: "Aide", icone: "bulle", tel: true }
  ];

  /* contenu du logement */
  for (const e of document.querySelectorAll("[data-v]")) e.textContent = e.dataset.v.split(".").reduce((o, k) => o[k], L);
  document.querySelector("[data-v=adresse]").innerHTML = L.adresse.split(/(?<=,) /).map(m => `<i>${esc(m)}</i>`).join(" ");   // coupe à la virgule, jamais dans le nom de rue
  $("carte").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(L.adresse);
  $("l-equipements").innerHTML = L.equipements.map(e => `<li class="verre tuile">${icone(e.icone)}<span><b>${esc(e.titre)}</b>${esc(e.detail)}</span></li>`).join("");
  $("l-regles").innerHTML = L.regles.map(r => `<li class="verre regle">${icone(r.icone)}<span>${esc(r.texte)}</span></li>`).join("");
  $("l-recos").innerHTML = Object.entries(L.recommandations).map(([k, r]) => `<button type="button" class="verre reco" data-fiche="${esc(k)}"><img src="img/${esc(k)}.webp" alt="" width="312" height="288" loading="lazy"><span><b>${esc(r.titre)}</b>${esc(r.detail)}</span>${icone("droite")}</button>`).join("");

  /* contacts */
  const c = L.contact;
  $("c-whatsapp").href = "https://wa.me/" + c.whatsapp.replace(/\D/g, "");
  $("c-tel").href = "tel:" + c.telephone;
  $("t-tel").textContent = c.telephone.replace(/^\+33(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "0$1 $2 $3 $4 $5");
  $("c-mail").href = "mailto:" + c.email;
  $("t-mail").innerHTML = esc(c.email).replace("@", "<br>@");

  /* mot de passe Wi-Fi : le bouton répond lui-même */
  for (const b of document.querySelectorAll("[data-copier]")) b.onclick = async () => {
    let mot = "Copié";
    try { await navigator.clipboard.writeText(L.wifi.motDePasse); }
    catch { getSelection().selectAllChildren(b.parentElement.querySelector("strong[data-v='wifi.motDePasse']")); mot = "Sélectionné"; }
    (b.closest("dialog") || document.body).append($("dit"));   // l’annonce vocale doit être dans la feuille ouverte
    b.textContent = mot; b.classList.add("fait"); $("dit").textContent = "Mot de passe " + mot.toLowerCase();
    clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = "Copier"; b.classList.remove("fait"); $("dit").textContent = ""; }, 1900);
  };

  /* feuilles : s'ouvrent du bas, se ferment à la croix, à côté, ou en les tirant vers le bas */
  const menu = $("menu"), fiche = $("fiche");
  for (const f of [menu, fiche]) {
    f.onclick = e => {
      const r = f.getBoundingClientRect(), dehors = e.target === f && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
      if (dehors || e.target.closest("[data-fermer]")) f.close();
    };
    f.addEventListener("close", () => f.classList.remove("tenue"));
    const tete = f.querySelector("header"); let y0 = null, dy = 0, t0 = 0;
    tete.onpointerdown = e => { if (e.target.closest("button") || innerWidth >= 600) return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; tete.setPointerCapture(e.pointerId); f.classList.add("tenue"); };
    tete.onpointermove = e => { if (y0 === null) return; dy = e.clientY - y0; f.style.setProperty("--dy", (dy > 0 ? dy : dy / 6) + "px"); };
    tete.onpointerup = tete.onpointercancel = e => {
      if (y0 === null) return; y0 = null; f.classList.remove("tenue");
      if (dy > 110 || dy / (e.timeStamp - t0) > .55) f.close();
      f.style.setProperty("--dy", "0px");
    };
  }
  const ligne = (t, s, q) => `<li><a href="${maps(q)}" target="_blank" rel="noopener"><span>${esc(t)}${s ? `<span>${esc(s)}</span>` : ""}</span>${icone("sortie")}</a></li>`;
  $("l-recos").onclick = e => {
    const b = e.target.closest("[data-fiche]"); if (!b) return;
    const r = L.recommandations[b.dataset.fiche];
    $("f-titre").textContent = r.titre;
    $("f-liste").innerHTML = r.adresses.map(a => ligne(a.nom, a.lieu, `${a.nom}, ${a.lieu}`)).join("") + r.recherches.map(([t, q]) => ligne(t, "", `${q} près de ${L.adresse}`)).join("");
    fiche.showModal();
  };

  /* navigation */
  const livret = $("livret"), pages = PAGES.map(p => $(p.id)), barre = $("barre"), onglets = $("onglets");
  $("m-pages").innerHTML = PAGES.map(p => `<li><a href="#${p.id}" data-aller="${p.id}" style="--y:${p.y}%;background-image:url(img/${p.img}.webp)"><span>${esc(p.titre)}<span>${esc(p.detail)}</span></span></a></li>`).join("");
  onglets.innerHTML = `<i id="bulle"></i>` + PAGES.map(p => p.onglet ? `<button type="button" data-aller="${p.id}"${p.tel ? "" : ` class="plus"`}>${icone(p.icone)}${esc(p.onglet)}</button>` : "").join("");
  const boutons = PAGES.map(p => onglets.querySelector(`[data-aller=${p.id}]`)), tuiles = [...$("m-pages").querySelectorAll("a")], tous = barre.querySelector("[data-menu]");
  const calme = matchMedia("(prefers-reduced-motion:reduce)");
  let ici = -1, centres = [], places = [], image = 0;

  const mesurer = () => {
    centres = pages.map(p => p.offsetLeft + p.offsetWidth / 2);
    places = boutons.map(b => b && b.offsetWidth ? { x: b.offsetLeft, l: b.offsetWidth } : null);
  };
  const aller = (n, doux = true) => {
    n = Math.max(0, Math.min(pages.length - 1, n));
    livret.scrollTo({ left: centres[n] - livret.clientWidth / 2, behavior: doux && !calme.matches ? "smooth" : "instant" });
  };
  /* tout suit le doigt : la barre qui monte, la bulle qui glisse, les titres */
  const suivre = () => {
    image = 0;
    const m = livret.scrollLeft + livret.clientWidth / 2;
    let i = 0; while (i < centres.length - 2 && centres[i + 1] <= m) i++;
    const f = Math.max(0, Math.min(centres.length - 1, i + (m - centres[i]) / (centres[i + 1] - centres[i]))), n = Math.round(f);
    const p = innerWidth < 600 ? Math.min(1, f * 1.4) : 1;
    barre.style.setProperty("--p", p); barre.classList.toggle("cachee", p < .05);
    const a = Math.floor(f), t = f - a, A = places[a], B = places[a + 1] || null, pris = A && B ? null : A || B;
    const s = $("bulle").style;
    if (A && B) { s.setProperty("--x", A.x + (B.x - A.x) * t + "px"); s.setProperty("--w", A.l + (B.l - A.l) * t + "px"); s.setProperty("--v", 1); }
    else if (pris) { s.setProperty("--x", pris.x + "px"); s.setProperty("--w", pris.l + "px"); s.setProperty("--v", Math.max(0, 1 - 1.6 * (pris === A ? t : 1 - t))); }
    else s.setProperty("--v", 0);
    pages.forEach((q, k) => { const d = k - f; if (Math.abs(d) <= 1.2) q.style.setProperty("--d", innerWidth < 600 ? d.toFixed(3) : 0); });
    if (n === ici) return;
    ici = n;
    const marque = (e, oui) => e && (oui ? e.setAttribute("aria-current", "page") : e.removeAttribute("aria-current"));
    boutons.forEach((b, k) => marque(b, k === n)); tuiles.forEach((b, k) => marque(b, k === n)); marque(tous, !places[n]);
    $("avant").disabled = n === 0; $("apres").disabled = n === pages.length - 1;
    try { history.replaceState(null, "", "#" + PAGES[n].id); } catch {}
  };

  document.addEventListener("click", e => {
    if (e.target.closest("[data-menu]")) return menu.showModal();
    const b = e.target.closest("[data-aller]"); if (!b) return;
    e.preventDefault();
    const n = PAGES.findIndex(p => p.id === b.dataset.aller), duMenu = menu.contains(b);
    aller(n, !duMenu);                       // depuis le menu, la page change derrière la feuille qui descend
    if (duMenu) menu.close();
  });
  $("avant").onclick = () => aller(ici - 1);
  $("apres").onclick = () => aller(ici + 1);
  addEventListener("keydown", e => {
    if (menu.open || fiche.open || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault(); aller(ici + (e.key === "ArrowRight" ? 1 : -1));
  });
  const parLien = () => { const n = PAGES.findIndex(p => "#" + p.id === location.hash); if (n >= 0 && n !== ici) aller(n, false); };
  addEventListener("hashchange", parLien);
  addEventListener("resize", () => { const n = ici; mesurer(); aller(n, false); ici = -1; suivre(); });
  mesurer(); parLien(); suivre();
  document.fonts?.ready.then(() => { mesurer(); suivre(); });
  livret.addEventListener("scroll", () => { image ||= requestAnimationFrame(suivre); }, { passive: true });
}
