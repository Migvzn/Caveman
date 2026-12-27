{
  const L = window.LOGEMENT, $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const icone = n => `<svg class="i i-${esc(n)}" aria-hidden="true"><use href="#i-${esc(n)}"/></svg>`;
  const maps = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

  /* contenu du logement */
  for (const e of document.querySelectorAll("[data-v]")) e.textContent = e.dataset.v.split(".").reduce((o, k) => o[k], L);
  document.querySelector("[data-v=adresse]").innerHTML = L.adresse.split(", ").map(m => `<i>${esc(m)}</i>`).join(", ");   // coupe à la virgule, jamais dans le nom de rue
  $("carte").href = maps(L.adresse);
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

  /* mot de passe Wi-Fi */
  let minuteur;
  const avis = t => { $("avis").textContent = t; $("avis").classList.add("vu"); clearTimeout(minuteur); minuteur = setTimeout(() => $("avis").classList.remove("vu"), 2200); };
  $("copier").onclick = async () => {
    try { await navigator.clipboard.writeText(L.wifi.motDePasse); avis("Mot de passe copié"); }
    catch { getSelection().selectAllChildren(document.querySelector('[data-v="wifi.motDePasse"]')); avis("Mot de passe sélectionné"); }
  };

  /* fiches de recommandations */
  const fiche = $("fiche"), ligne = (t, s, q) => `<li><a href="${maps(q)}" target="_blank" rel="noopener"><span>${esc(t)}${s ? `<span>${esc(s)}</span>` : ""}</span>${icone("droite")}</a></li>`;
  $("l-recos").onclick = e => {
    const b = e.target.closest("[data-fiche]"); if (!b) return;
    const r = L.recommandations[b.dataset.fiche];
    $("f-titre").textContent = r.titre;
    $("f-intro").textContent = "Autour du logement, dans Google Maps";
    $("f-liste").innerHTML = r.adresses.map(a => ligne(a.nom, a.lieu, `${a.nom}, ${a.lieu}`)).join("") + r.recherches.map(([t, q]) => ligne(t, "", `${q} près de ${L.adresse}`)).join("");
    fiche.showModal();
  };
  $("fermer").onclick = () => fiche.close();
  fiche.onclick = e => { if (e.target === fiche) fiche.close(); };

  /* navigation : doigt, repères, flèches, clavier, lien direct (#informations…) */
  const livret = $("livret"), pages = [...livret.children];
  $("points").innerHTML = pages.map(p => `<button type="button" data-aller="${p.id}" aria-label="${esc(p.getAttribute("aria-label"))}"><i></i></button>`).join("");
  const points = [...$("points").children], calme = matchMedia("(prefers-reduced-motion:reduce)");
  let ici = -1;
  const aller = (n, doux = true) => {
    const p = pages[Math.max(0, Math.min(pages.length - 1, n))];
    livret.scrollTo({ left: p.offsetLeft - (livret.clientWidth - p.offsetWidth) / 2, behavior: doux && !calme.matches ? "smooth" : "instant" });
  };
  const suivre = () => {
    const m = livret.scrollLeft + livret.clientWidth / 2;
    const n = pages.reduce((a, p, i) => Math.abs(p.offsetLeft + p.offsetWidth / 2 - m) < Math.abs(pages[a].offsetLeft + pages[a].offsetWidth / 2 - m) ? i : a, 0);
    if (n === ici) return;
    ici = n;
    points.forEach((b, i) => i === n ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
    $("avant").disabled = n === 0; $("apres").disabled = n === pages.length - 1;
    try { history.replaceState(null, "", "#" + pages[n].id); } catch {}
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-aller]"); if (b) aller(pages.indexOf($(b.dataset.aller))); });
  $("avant").onclick = () => aller(ici - 1);
  $("apres").onclick = () => aller(ici + 1);
  addEventListener("keydown", e => {
    if (fiche.open || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault(); aller(ici + (e.key === "ArrowRight" ? 1 : -1));
  });
  const parLien = () => { const n = pages.indexOf($(location.hash.slice(1))); if (n >= 0 && n !== ici) aller(n, false); };
  addEventListener("hashchange", parLien);
  addEventListener("resize", () => aller(ici, false));
  parLien(); suivre();
  livret.addEventListener("scroll", suivre, { passive: true });
}
