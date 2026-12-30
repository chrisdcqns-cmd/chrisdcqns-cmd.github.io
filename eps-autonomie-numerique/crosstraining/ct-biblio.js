/* Cross-training · Bibliothèque harmonisée (1/12/2026, demandes de l'enseignant, d'après les captures de son appli de minuteurs)
   ▦ Exercices · 🎯 Mobiles · 📚 WOD · ⏱ Minuteurs : une barre commune en tête des quatre écrans.
   Tout s'ouvre DANS la page (#vue), jamais en fenêtre : fiche et éditeur de WOD, grille d'exercices, minuteurs (Mes minuteurs · Modèles ·
   Échauffement · Créer, barre de boutons en bas), éditeur en lignes, réglage d'une valeur par roues (min / s) avec la couleur de la phase.
   Seul le chrono (lancerGC) se pose par-dessus, en plein écran.
   Chargé AVANT le script de la page : les fonctions ne lisent S, $, h, WODS, lancerGC… qu'au moment de l'appel. */
(function () {
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M2 = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const CT = s => { s = Math.max(0, Math.round(+s || 0)); return s < 60 ? ":" + String(s).padStart(2, "0") : M2(s); }; /* « :20 », « 1:30 » */
const THC = { R: "#3EB0EA", M: "#B04DE0", C: "#EE3A2C" };
const PAL = ["#FCE83A", "#8EE54A", "#EE3A2C", "#3EB0EA", "#FF9F1A", "#B04DE0", "#FF5DA2", "#2DD4BF", "#8B9099"];
const lum = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return 0; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
const txtSur = c => /^#F2561A$/i.test(c || "") ? "#1B1206" : lum(c) > 0.6 ? "#14171C" : "#fff";
/* 🎨 minuteurs au style « Affiche » (30/12/2026, demande de l'enseignant : « leur donner un style comme l'appli ») */
const affOn = () => /\bct-affp?\b/.test(document.documentElement.className);
const PALA = ["#F2561A", "#1E2A38", "#E9EAEA", "#4A5C70", "#17693A", "#C81E12", "#FFE9A8", "#7A33B8"], pal = () => affOn() ? PALA : PAL;
const BB = { wp: null, mn: "", mo: "", ME: null, mv: null, PK: null };

/* ---------- thème de l'appli (paramètre « Thème » : clair par défaut depuis le 08/12/2026, sombre possible) ---------- */
function theme() { let v = "clair"; try { if (window.EPSP) v = EPSP.p({ id: "ct_theme", sec: "Affichage", label: "Thème de l'appli : sombre ou clair", type: "text", def: "clair" }); } catch (e) {}
  document.documentElement.classList.toggle("ct-sombre", String(v || "").trim().toLowerCase() !== "clair"); }
theme(); document.addEventListener("DOMContentLoaded", theme);

/* ---------- barre commune de la bibliothèque ---------- */
const NAV = [["biblio", "▦ Exercices"], ["mobiles", "🎯 Mobiles"], ["paser", "🔍 PASER"], ["wods", "📚 WOD"], ["chrono", "⏱ Minuteurs"]];
/* 2/12/2026 : en mode enseignant, la barre du bas a ses propres entrées (Exercices · WOD · Leçon du jour · Échauffement · Minuteurs) :
   la barre du haut ne montre que les petits onglets de l'entrée en cours (Exercices · Mobiles · PASER, ou Créer un WOD · WOD types) */
function navListe() {
  if (!S.prof) return NAV;
  if (["wods", "lecon"].includes(S.onglet)) return [["lecon", "🏋 Créer un WOD"], ["wods", "📚 WOD types"]];
  if (SAV.PAGES.some(x => x[0] === S.onglet)) return SAV.PAGES; /* 📖 Connaissances (07/12/2026) : mobiles, PASER, formes, FC, lexique */
  return [];
}
function nav() { const L = navListe(); return L.length ? `<div class="bb-nav">${L.map(([k, t]) => `<button class="${S.onglet === k ? "on" : ""}" data-onglet="${k}">${t}</button>`).join("")}</div>` : ""; }
/* une page de la bibliothèque : barre commune, contenu centré, barre du bas collée au-dessus des onglets de l'appli */
function peindre(cle, html, garder) {
  const v = $("#vue"); if (!v) return;
  if (garder) { const p = v.querySelector("[data-bbpage]"); if (p && p.dataset.bbpage === cle) return; } /* page en cours de saisie : un redessin de l'appli ne l'efface pas */
  v.innerHTML = nav() + `<div class="bb-page" data-bbpage="${esc(cle)}">${html}</div>`; basBarres(); setTimeout(basBarres, 80); setTimeout(basBarres, 600); /* icônes posées après coup : la hauteur des onglets change (08/12/2026) */
}
function basBarres() { const n = document.querySelector("nav.onglets"); let b = 0;
  if (n && getComputedStyle(n).display !== "none" && getComputedStyle(n).position === "fixed") b = n.getBoundingClientRect().height;
  document.documentElement.style.setProperty("--bbBas", b + "px");  }
window.addEventListener("resize", basBarres);

/* ======================= WOD → chrono (le même que l'échauffement) ======================= */
const nomEx = id => { const e = exParId(id); return e ? (e.en || e.fr) : ""; };
const unite = (e, q) => !q ? "" : e && e.mesure === "temps" ? q + " s" : e && e.mesure === "distance" ? q + " A/R" : "× " + q;
function parW(w) { const F = FORMATS[w.format], p = {}; (F ? F.p : []).forEach(([k, , d]) => { p[k] = w.params && w.params[k] != null ? +w.params[k] : d; }); return p; }
const echW = w => String(w.ech || "21-15-9");
function chronoWod(w) {
  const p = parW(w), it = (w.items || []).filter(([id]) => exParId(id)), col = THC[w.theme] || "#8EE54A";
  const lig = ([id, , q]) => (nomEx(id) + " " + unite(exParId(id), q)).trim();
  const base = { nom: w.nom, col, wod: w.id, mq: Object.fromEntries(it.map(([id, niv]) => [nomEx(id), window.A5 && A5.src ? A5.src(exParId(id), +niv || 2) : ""])) };
  switch (w.format) {
    case "ctraining": case "intervalles": return Object.assign(base, { type: "int", travail: +p.travail, repos: +p.repos, stations: Math.max(1, it.length), tours: +p.tours, recupTour: 0, ex: it.map(([id]) => nomEx(id)) });
    case "emom": case "e2mom": { const every = w.format === "emom" ? 60 : 120, n = Math.max(1, Math.floor(p.minutes * 60 / every)); let L;
      if (it.some(x => x[3] && x[3].g)) { const G = new Map(); it.forEach((x, i) => { const k = x[3] && x[3].g ? "g" + x[3].g : "i" + i; if (!G.has(k)) G.set(k, []); G.get(k).push(lig(x)); }); L = [...G.values()].map(g => g.join(" + ")); }
      else L = it.map(lig);
      return Object.assign(base, { type: "emom", minutes: +p.minutes, every, ex: Array.from({ length: n }, (_, i) => L[i % L.length]) }); }
    case "deathby": { const n = Math.max(1, Math.floor(p.minutes)), pas = Math.max(1, +p.pas || 1);
      return Object.assign(base, { type: "emom", minutes: n, every: 60, ex: Array.from({ length: n }, (_, m) => it.map(([id, , q]) => nomEx(id) + " × " + ((+q || 1) + m * pas)).join(" + ")) }); }
    case "amrap": return Object.assign(base, { type: "amrap", minutes: +p.minutes, ex: it.map(lig) });
    case "montante": return Object.assign(base, { type: "amrap", minutes: +p.minutes, ex: it.map(x => lig(x) + " (+" + (p.pas || 1) + " par tour)") });
    case "fortime": return Object.assign(base, { type: "fortime", cap: +p.cap, ex: it.map(lig), sousTitre: p.tours + " tours" });
    case "echelle": { const E = echW(w); return Object.assign(base, { type: "fortime", cap: +p.cap, ex: it.map(([id, , q, o]) => { const e = exParId(id);
        if (o && o.fixe) return lig([id, 0, q]);
        if (/^x/i.test(E)) return nomEx(id) + " " + E.split("-").map(m => (+q || 1) * (+m.replace(/\D/g, "") || 1)).join("-");
        return nomEx(id) + " " + E + (e && e.mesure === "temps" ? " s" : ""); }) }); }
    default: /* circuit : travail au rythme de l'élève (✓ Fait), récupérations au chrono */
      return Object.assign(base, { type: "seq", tours: Math.max(1, +p.tours || 1), recupTour: +p.recupTour || 0,
        etapes: it.map((x, i) => ({ ex: lig(x), travail: 0, man: 1, repos: i < it.length - 1 ? (+p.recupEx || 0) : 0 })) });
  }
}
const dureeW = w => { try { const c = chronoWod(w); if (c.type === "seq" && (c.etapes || []).some(e => e.man)) return "libre"; const t = gcTot(c); return t ? M2(t) : "--:--"; } catch (e) { return ""; } };
const formeTxt = w => { const F = FORMATS[w.format], p = parW(w); if (!F) return "";
  const d = { circuit: `${p.tours} tours`, emom: `${p.minutes} min`, e2mom: `${p.minutes} min`, amrap: `${p.minutes} min`, fortime: `${p.tours} tours · cap ${p.cap} min`,
    intervalles: `${p.travail}/${p.repos} · ${p.tours} tours`, ctraining: `${p.travail}/${p.repos} · ${p.tours} tours`, echelle: `${echW(w)} · cap ${p.cap} min`, montante: `${p.minutes} min`, deathby: `${p.minutes} min max` }[w.format] || "";
  return F.nom + (d ? " · " + d : ""); };
function lancerWod(id) { const w = WODS.find(x => x.id === id); if (!w) return; const c = chronoWod(w); if (!c.etapes && !(c.ex || []).length && w.format !== "fortime") return toast("Ce WOD n'a pas d'exercice"); lancerGC(c); }

/* ======================= 📚 WOD ======================= */
const wodsVis = () => WODS.filter(w => CTP.wodOn(w) && CTP.fmtOn(w.format) && (S.prof || !w.adapt));
const mnqW = (id, niv) => { const e = exParId(id), u = affOn() && e && window.A5 && A5.src ? A5.src(e, +niv || 2) || A5.src(e, 1) : ""; return u ? `<img class="mq" src="${u}" alt="" loading="lazy" draggable="false">` : ""; };
function carteW(w, i) {
  const c = THC[w.theme] || "#8EE54A", ex = (w.items || []).map(([id]) => nomEx(id)).filter(Boolean);
  const pm = (w.items || []).reduce((r, x) => r || mnqW(x[0], x[1]), "");
  return `<div class="bb-c mnb bbw k${Math.max(0, +i || 0) % 3}" style="--c:${c}">${pm}<button class="bb-go" data-bw="${esc(w.id)}"><span class="bb-l1"><span class="bb-d">${dureeW(w)}</span><span class="bb-n">${esc(w.nom)}</span>${w.mod ? `<span class="bb-tag">modifié</span>` : w.perso ? `<span class="bb-tag">à moi</span>` : ""}${w.test ? `<span class="bb-tag">test</span>` : ""}${w.duo ? `<span class="bb-tag">à 2</span>` : ""}</span>
    <small>${esc(formeTxt(w))} · ${esc(ex.slice(0, 4).join(", "))}${ex.length > 4 ? "…" : ""}</small></button>
    <button class="bb-run" data-bwgo="${esc(w.id)}" aria-label="Lancer le chrono">▶</button></div>`;
}
function vueWods() {
  if (BB.wp && BB.wp.k === "temps") return pageTemps();
  if (BB.wp && BB.wp.k === "fiche") return ficheWod(BB.wp.id);
  if (BB.wp && BB.wp.k === "edit") return BB.PK ? pagePk(true) : pageEd(true);
  const f = S.filtreW || (S.filtreW = { mat: "", theme: "" });
  const L = wodsVis().filter(w => (!f.mat || (w.mat || []).includes(f.mat)) && (!f.theme || w.theme === f.theme) && (!f.genre || !!w[f.genre]));
  const seg = (cle, val, txt) => `<button class="${f[cle] === val ? "on" : ""}" data-fw="${cle}" data-val="${val}">${txt}</button>`;
  const groupes = Object.keys(THEMES).filter(k => !f.theme || f.theme === k).map(k => { const G = L.filter(w => w.theme === k); return G.length ? `<h3 class="bb-h" style="--c:${THC[k]}">${esc(THEMES[k].nom)}${A5.q("m", k)} <small>${G.length} WOD</small></h3>${G.map((w, i) => carteW(w, i)).join("")}` : ""; }).join("");
  peindre("wods", `<div class="bb-head"><h2>${affOn() ? "" : "📚 "}WOD</h2><span class="bb-seg">${CTP.optOn && CTP.optOn("wodtemps") ? `<button data-bwtemps="1">⏱ WOD pour mon temps</button>` : ""}${S.prof ? `<button class="on" data-bwnew="1">＋ Nouveau WOD</button>` : ""}</span></div>
    <p class="bb-doux">Touche un WOD pour tout voir ; ▶ lance son chrono ici.</p>
    <div class="bb-segs"><div class="bb-seg">${seg("theme", "R", "Renforcement")}${seg("theme", "M", "Mental")}${seg("theme", "C", "Cardio")}</div>
    <div class="bb-seg">${Object.entries(MATERIELS).map(([k, t]) => seg("mat", k, t)).join("")}</div>
    <div class="bb-seg">${seg("genre", "duo", "À 2")}${seg("genre", "ext", "Extérieur")}${seg("genre", "test", "WOD test")}${S.prof ? seg("genre", "adapt", "Adapté") + seg("genre", "mod", "Modifiés") + seg("genre", "perso", "À moi") : ""}</div></div>
    ${groupes || `<p class="bb-doux">Aucun WOD avec ces filtres.</p>`}`);
}
function ficheWod(id) {
  const w = WODS.find(x => x.id === id); if (!w) { BB.wp = null; return vueWods(); }
  BB.wp = { k: "fiche", id }; if (S.onglet !== "wods") { S.onglet = "wods"; return rendre(); }
  const T = THEMES[w.theme] || {}, F = FORMATS[w.format] || { p: [] }, p = parW(w), c = THC[w.theme] || "#8EE54A", ch = chronoWod(w);
  const it = (w.items || []).filter(([x]) => exParId(x));
  const lignes = it.map(([x, niv, q, o], i) => { const e = exParId(x), N = (e.niveaux || [])[Math.max(0, Math.min((e.niveaux || []).length, niv) - 1)] || {};
    return `<tr><td class="bb-i">${i + 1}</td><td>${mnqW(x, niv)}<button class="bb-lk" data-fiche="${esc(x)}" data-n="${niv}">${esc(e.en || e.fr)}</button><div class="bb-doux">${esc(e.en && e.fr !== e.en ? e.fr : "")}</div></td>
      <td><b>N${niv}</b> <span class="bb-doux">${esc(N.nom || "")}</span></td><td class="bb-q">${esc(unite(e, q) || "—")}${o && o.fixe ? " <small>fixe</small>" : ""}${o && o.g ? ` <small>minute ${o.g}</small>` : ""}</td></tr>`; }).join("");
  const mats = (w.mat || []).filter(m => m !== "BANC").map(m => MATERIELS[m] || m).join(", ") || "Poids du corps";
  peindre("fiche:" + id, `<div class="bb-top"><button class="bb-b" data-bwback="1">← Retour</button><span class="bb-tt" style="color:${c}">${esc(T.nom || "")}</span><span></span></div>
    <div class="bb-hero" style="--c:${c}">${it.reduce((r, x) => r || mnqW(x[0], x[1]), "")}<span class="bb-d">${dureeW(w)}</span><h2>${esc(w.nom)}</h2><p>${esc(formeTxt(w))}</p></div>
    <div class="bb-kv">
      <div><span>Mobile</span><b style="color:${c}">${esc(T.nom || "")}</b><small>${esc(T.accroche || "")}</small></div>
      <div><span>Forme</span><b>${esc(F.nom || "")}</b><small>${esc(F.fr || "")}</small></div>
      <div><span>Zone FC</span><b>${esc(T.fc || "")}</b><small>${typeof FCT !== "undefined" && FCT.age ? esc(zoneTxt(w.theme)) : esc(T.indic || "")}</small></div>
      <div><span>Durée</span><b>${dureeW(w)}</b><small>${ch.type === "seq" ? "travail à ton rythme, récupérations au chrono" : ch.type === "fortime" ? "le plus vite possible" : "au chrono"}</small></div>
    </div>
    <h3 class="bb-h">Réglages</h3><div class="bb-kv">${F.p.map(([k, l]) => `<div><span>${esc(l)}</span><b>${esc(p[k])}</b></div>`).join("")}${w.ech ? `<div><span>Échelle</span><b>${esc(w.ech)}</b></div>` : ""}${w.duo ? `<div><span>À 2</span><b>${esc((CTP.DUO || {})[w.duo] || w.duo)}</b></div>` : ""}</div>
    <h3 class="bb-h">Exercices <small>${it.length}</small></h3><div class="bb-tw"><table class="bb-t" data-eps-nosort data-eps-nofreeze><thead><tr><th></th><th>Exercice</th><th>Niveau</th><th>Quantité</th></tr></thead><tbody>${lignes}</tbody></table></div>
    <h3 class="bb-h">À savoir</h3><div class="bb-kv"><div><span>Matériel</span><b>${esc(mats)}</b></div>${w.test ? `<div><span>WOD test</span><b>à refaire en fin de séquence</b></div>` : ""}${w.ext ? `<div><span>Lieu</span><b>en extérieur</b></div>` : ""}${w.adapt ? `<div><span>Adapté</span><b>masqué aux élèves</b></div>` : ""}</div>
    ${w.note ? `<p class="bb-note">${esc(w.note)}</p>` : ""}${w.origine && S.prof ? `<p class="bb-doux">Origine : ${esc(w.origine)}</p>` : ""}
    ${S.prof ? `<div class="bb-seg bb-acts">${typeof diffOk === "function" && diffOk(ch) ? `<button data-bwdiff="${esc(w.id)}">📡 Sur toutes les tablettes</button>` : ""}<button data-bwtel="${esc(w.id)}">Téléphones des élèves</button><button data-bwaf="${esc(w.id)}">🖨 Imprimer</button><button data-bwed="${esc(w.id)}">✎ Modifier</button><button data-bwdup="${esc(w.id)}">⧉ Dupliquer</button>${w.mod ? `<button data-bwori="${esc(w.id)}">↺ Version d'origine</button>` : ""}${w.perso ? `<button data-bwdel="${esc(w.id)}">🗑 Supprimer</button>` : ""}</div>` : ""}
    <div class="bb-bas"><button class="bb-b ct gros" data-bwgo="${esc(w.id)}">▶ Lancer le chrono · ${dureeW(w)}</button>
      ${S.prof || (typeof aClasse === "function" && aClasse()) ? `<button class="bb-b" data-prendrew="${esc(w.id)}">${S.prof ? "Mettre dans le WOD" : "Faire avec le comptage"}</button>` : ""}</div>`);
}

/* ---------- ⏱ WOD selon le temps disponible (option « wodtemps », 2/12/2026) : durée + mobile (+ matériel) → un WOD qui tient dans ce temps ---------- */
const melange = A => { const a = A.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function genTemps(T) {
  const min = Math.max(4, +T.min || 12), cible = min * 60, vis = e => (S.prof || typeof visibleEleve !== "function" || visibleEleve(e));
  let pool = S.fiches.exercices.filter(e => vis(e) && (e.themes || []).includes(T.th) && (!T.mat || (e.materiel || "PC") === T.mat) && (e.niveaux || []).length);
  if (pool.length < 3) pool = S.fiches.exercices.filter(e => vis(e) && (!T.mat || (e.materiel || "PC") === T.mat) && (e.niveaux || []).length);
  const formes = formesDe(T.th).filter(f => ["emom", "amrap", "intervalles"].includes(f)); /* formes du thème dont la durée se règle à la minute */ const format = (formes.length ? melange(formes) : ["emom"])[0];
  const n = IVF(format) ? Math.min(6, Math.max(3, Math.round(min / 3))) : min >= 12 ? 4 : 3;
  const ex = melange(pool).slice(0, n), qte = e => (CTP.repQte && CTP.repQte(e, 2)) || e.qte || (e.mesure === "temps" ? 30 : e.mesure === "distance" ? 2 : format === "emom" ? 8 : 10);
  const w = { id: "t" + Date.now().toString(36), nom: (THEMES[T.th] || {}).nom + " · " + min + " min", theme: T.th, format, params: {}, items: ex.map(e => [e.id, Math.min(2, (e.niveaux || []).length || 2), qte(e)]), mat: [T.mat || "PC"], note: "Proposé pour " + min + " min." };
  if (format === "emom") w.params = { minutes: min };
  else if (format === "amrap") w.params = { minutes: min, cible: 4 };
  else { const [tr, rp] = T.th === "R" ? [40, 20] : T.th === "C" ? [30, 30] : [40, 20]; let best = null;
    for (let t = 1; t <= 20; t++) { const o = Object.assign({}, w, { params: { travail: tr, repos: rp, tours: t } }); const d = Math.abs(gcTot(chronoWod(o)) - cible); if (!best || d < best[0]) best = [d, t]; }
    w.params = { travail: tr, repos: rp, tours: best[1] }; }
  return w;
}
function pageTemps() {
  const T = BB.tp || (BB.tp = { min: 12, th: "C", mat: "" }); if (!T.w) T.w = genTemps(T); const w = T.w;
  const seg = (k, v, t) => `<button class="${String(T[k]) === String(v) ? "on" : ""}" data-btp="${k}:${v}">${t}</button>`;
  const L = w.items.map(([id, niv, q]) => { const e = exParId(id); return e ? `<tr><td><button class="bb-lk" data-fiche="${esc(id)}" data-n="${niv}">${esc(e.en || e.fr)}</button></td><td>N${niv}</td><td class="bb-q">${esc(unite(e, q))}</td></tr>` : ""; }).join("");
  peindre("temps", `<div class="bb-top"><button class="bb-b" data-bwback="1">← Retour</button><span class="bb-tt">WOD pour mon temps</span><span></span></div>
    <label class="bb-lab">J'ai</label><div class="bb-seg">${[6, 8, 10, 12, 15, 20, 25, 30].map(m => seg("min", m, m + " min")).join("")}</div>
    <label class="bb-lab">Mon mobile</label><div class="bb-seg">${Object.entries(THEMES).map(([k, t]) => seg("th", k, esc(t.nom))).join("")}</div>
    <label class="bb-lab">Matériel</label><div class="bb-seg">${seg("mat", "", "Sans matériel")}${Object.entries(MATERIELS).filter(([k]) => k !== "PC").map(([k, t]) => seg("mat", k, esc(t))).join("")}</div>
    <div class="bb-hero" style="--c:${THC[w.theme] || "#8EE54A"};margin-top:16px"><span class="bb-d">${dureeW(w)}</span><h2>${esc(w.nom)}</h2><p>${esc(formeTxt(w))}</p></div>
    <div class="bb-tw"><table class="bb-t" data-eps-nosort data-eps-nofreeze><thead><tr><th>Exercice</th><th>Niveau</th><th>Quantité</th></tr></thead><tbody>${L}</tbody></table></div>
    <button class="bb-b plein" data-btpre="1">↻ Une autre proposition</button>
    <div class="bb-bas"><button class="bb-b ct gros" data-btpgo="1">▶ Lancer le chrono · ${dureeW(w)}</button>${S.prof ? `<button class="bb-b" data-btpsave="1">Enregistrer dans mes WOD</button>` : ""}</div>`);
}

/* ---------- ✎ éditeur de WOD (enseignant), dans la page ---------- */
let ED = null;
function editWod(id, dup) {
  const w = id ? WODS.find(x => x.id === id) : null;
  if (w) { ED = JSON.parse(JSON.stringify(w)); ["mod", "perso", "_o"].forEach(k => delete ED[k]); if (dup) { ED.id = "u" + Date.now().toString(36); ED.nom = w.nom + " (copie)"; delete ED.test; } }
  else ED = { id: "u" + Date.now().toString(36), nom: "", theme: "R", format: "circuit", params: {}, items: [], note: "", mat: ["PC"] };
  ED.params = Object.assign({}, parW(ED)); BB.wp = { k: "edit", id: ED.id }; BB.PK = null;
  if (S.onglet !== "wods") { S.onglet = "wods"; return rendre(); } pageEd();
}
const formesOn = () => formesDe(ED.theme, ED.format);
function pageEd(garder) {
  if (!ED) { BB.wp = null; return vueWods(); }
  const F = FORMATS[ED.format], it = ED.items, emom = ED.format === "emom" || ED.format === "e2mom";
  const rows = it.map(([x, niv, q, o], i) => { const e = exParId(x); if (!e) return "";
    const nN = Math.max(1, (e.niveaux || []).length), v = typeof vgStyle === "function" ? vgStyle(e) : "";
    return `<div class="bb-er"><span class="bb-i">${i + 1}</span>
      <button class="bb-ex" data-bwrep="${i}" title="Remplacer"><span class="bb-v" style="${v}"></span><span><b>${esc(e.en || e.fr)}</b><small>⇄ toucher pour remplacer</small></span></button>
      <div class="bb-seg bb-niv">${Array.from({ length: nN }, (_, k) => `<button class="${niv === k + 1 ? "on" : ""}" data-bwniv="${i}:${k + 1}">N${k + 1}</button>`).join("")}</div>
      <label class="bb-qt">${e.mesure === "temps" ? "Durée (s)" : e.mesure === "distance" ? "Allers-retours" : "Répétitions"}<span class="bb-qi"><input type="number" min="0" data-qte data-bwq="${i}" value="${+q || 0}"><span>${e.mesure === "temps" ? "s" : e.mesure === "distance" ? "A/R" : "rép."}</span></span></label>
      ${emom ? `<div class="bb-seg bb-g"><span>Minute</span>${["", 1, 2, 3].map(g => `<button class="${((o && o.g) || "") == g ? "on" : ""}" data-bwg="${i}:${g}">${g || "—"}</button>`).join("")}</div>` : ""}
      <div class="bb-seg bb-mv"><button data-bwup="${i}" ${i ? "" : "disabled"} aria-label="Monter">↑</button><button data-bwdn="${i}" ${i < it.length - 1 ? "" : "disabled"} aria-label="Descendre">↓</button><button data-bwrm="${i}" aria-label="Retirer">✕</button></div></div>`; }).join("");
  peindre("edit:" + ED.id, `<div class="bb-top"><button class="bb-b" data-bwedx="1">Annuler</button><span class="bb-tt">${WODS.some(w => w.id === ED.id) ? "Modifier le WOD" : "Nouveau WOD"}</span><button class="bb-b vert" data-bwsave="1">Enregistrer</button></div>
    <div id="bbEd">
      <label class="bb-lab">Nom du WOD</label><input type="text" id="bbNom" maxlength="40" value="${esc(ED.nom)}" placeholder="ex. Circuit 2nde">
      <label class="bb-lab">Mobile</label><div class="bb-seg">${Object.entries(THEMES).map(([k, t]) => `<button class="${ED.theme === k ? "on" : ""}" data-bwth="${k}">${esc(t.nom)}</button>`).join("")}</div>
      <label class="bb-lab">Forme de travail</label><div class="bb-seg">${formesOn().map(k => `<button class="${ED.format === k ? "on" : ""}" data-bwfm="${k}">${esc(FORMATS[k].nom)}</button>`).join("")}</div>
      <div class="params bb-par">${F.p.map(([k, l]) => `<div><label>${esc(l)}</label><input type="number" min="0" data-bwp="${k}" value="${ED.params[k] != null ? ED.params[k] : ""}"></div>`).join("")}</div>
      ${ED.format === "echelle" ? `<label class="bb-lab">Échelle</label><div class="bb-seg">${["21-15-9", "15-10-5", "10-8-6-4-2", "x1-x2-x3"].map(s => `<button class="${(ED.ech || "21-15-9") === s ? "on" : ""}" data-bwech="${s}">${s}</button>`).join("")}</div>` : ""}
      <h3 class="bb-h">Exercices <small>${it.length}</small></h3>
      <div class="bb-ers">${rows || `<p class="bb-doux">Aucun exercice : ajoute-en un.</p>`}</div>
      <button class="bb-b plein" data-bwadd="1">＋ Ajouter un exercice</button>
      <label class="bb-lab">Consigne, note</label><textarea id="bbNote" rows="3" placeholder="Ce qu'il faut savoir pour réaliser ce WOD">${esc(ED.note || "")}</textarea>
      <p class="bb-doux" id="bbDur">Durée estimée : ${dureeW(edWod())}</p>
    </div>`, garder);
  const n = document.getElementById("bbNom"); if (n) n.oninput = () => { ED.nom = n.value; };
  const t = document.getElementById("bbNote"); if (t) t.oninput = () => { ED.note = t.value; };
  document.querySelectorAll("#bbEd [data-bwp]").forEach(el => el.onchange = () => { ED.params[el.dataset.bwp] = +String(el.value).replace(",", ".") || 0; majDur(); });
  document.querySelectorAll("#bbEd [data-bwq]").forEach(el => el.onchange = () => { const i = +el.dataset.bwq; ED.items[i][2] = Math.max(0, Math.round(+String(el.value).replace(",", ".") || 0)); majDur(); });
}
const edWod = () => Object.assign({}, ED, { items: ED.items.filter(([x]) => exParId(x)) });
const majDur = () => { const d = document.getElementById("bbDur"); if (d) d.textContent = "Durée estimée : " + dureeW(edWod()); };
function sauverEd() {
  const nom = String(ED.nom || "").trim(); if (!nom) return toast("Donne un nom au WOD");
  const items = ED.items.filter(([x]) => exParId(x)); if (!items.length) return toast("Ajoute au moins un exercice");
  const mats = [...new Set(items.map(([x]) => (exParId(x).materiel || "PC")))]; const mat = mats.filter(m => m !== "PC" || mats.length === 1);
  const o = Object.assign({}, ED, { nom, items: items.map(x => x.slice(0, 3).concat(x[3] && (x[3].g || x[3].fixe) ? [x[3]] : [])), mat: mat.length ? mat : ["PC"] });
  CTP.xPut("wod", o); CTP.perso(WODS); toast("WOD enregistré"); ED = null; ficheWod(o.id);
}

/* ---------- grille d'exercices (remplacer / ajouter), dans la page, jamais une liste déroulante ---------- */
function choisirEx(titre, cb) { BB.PK = { titre, cb, q: "", th: "", mat: "" }; pagePk(); }
const nz = s => (typeof norm === "function" ? norm(s) : String(s).toLowerCase());
const listePk = P => { const q = nz(P.q || ""); return S.fiches.exercices.filter(e => (!P.th || (e.themes || []).includes(P.th)) && (!P.mat || (e.materiel || "PC") === P.mat) && (!P.mu || cible(e).k === P.mu) && (!P.zn || zoneDe(e) === P.zn) && (!q || nz((e.fr || "") + " " + (e.en || "")).includes(q))).sort((a, b) => (a.en || a.fr).localeCompare(b.en || b.fr)); };
function pagePk(garder) {
  const P = BB.PK; if (!P) return;
  const seg = (k, v, t) => `<button class="${P[k] === v ? "on" : ""}" data-pkf="${k}:${v}">${t}</button>`;
  peindre("pick", `<div class="bb-top"><button class="bb-b" data-pkx="1">← Retour</button><span class="bb-tt">${esc(P.titre)}</span><span></span></div>
    <input type="search" id="bbPkQ" placeholder="Chercher un exercice…" value="${esc(P.q)}" data-clavier>
    <div class="bb-segs"><div class="bb-seg">${seg("th", "", "Tous")}${seg("th", "R", "Renforcement")}${seg("th", "M", "Mental")}${seg("th", "C", "Cardio")}</div>
    <div class="bb-seg">${seg("mat", "", "Tout matériel")}${Object.entries(MATERIELS).map(([k, t]) => seg("mat", k, t)).join("")}</div></div>
    <div class="bb-pg" id="bbPkG">${grillePk(listePk(P))}</div>`, garder);
  const i = document.getElementById("bbPkQ"); if (i) i.oninput = () => { P.q = i.value; const g = document.getElementById("bbPkG"); if (g) g.innerHTML = grillePk(listePk(P)); };
}
const grillePk = L => L.map(e => { const v = typeof vgStyle === "function" ? vgStyle(e) : ""; return `<button data-pkex="${esc(e.id)}"><span class="bb-v" style="${v}"></span><b>${esc(e.en || e.fr)}</b><small>${esc(e.en)} · ${(e.themes || []).map(t => (THEMES[t] || {}).nom || t).join(", ")}</small></button>`; }).join("") || `<p class="bb-doux">Aucun exercice.</p>`;
function finPk(id) { const P = BB.PK; BB.PK = null; if (id && P) P.cb(id); else if (S.onglet === "wods") pageEd(); else pageMe(); }

/* ---------- muscle principal de chaque exercice (08/12/2026, demande de l'enseignant : « en fonction de données réelles ») ----------
   12 groupes (sa liste + Fessiers, que les sources donnent comme cible du pont, du donkey kick et du soulevé de terre au kettlebell).
   CIBLE[id] = [groupe, source]. Sources : Free Exercise DB (domaine public, github.com/yuhonas/free-exercise-db, champ primaryMuscles,
   exercice de même nom ou même mouvement) ; à défaut exercise.com (« primarily targets »), Muscle & Strength (« Target Muscle Group »), ExRx, NASM.
   Un groupe « autres » garde le vrai muscle quand la source en donne un hors de la liste (adducteurs, avant-bras). L'enseignant peut changer
   le muscle principal d'un exercice dans sa fiche (champ cible) ; un exercice qu'il crée prend le groupe de son premier muscle principal. */
const GRP = [["pecs", "Pectoraux"], ["dos", "Dos"], ["lombaires", "Lombaires"], ["abdos", "Abdominaux"], ["quadri", "Quadriceps"], ["ischio", "Ischio-jambiers"], ["fessiers", "Fessiers"],
  ["mollets", "Mollets"], ["epaules", "Épaules"], ["triceps", "Triceps"], ["biceps", "Biceps"], ["trapezes", "Trapèzes"]];
const GRPN = Object.fromEntries(GRP), DE_MUSC = { Pectoraux: "pecs", Dorsaux: "dos", Dos: "dos", Lombaires: "lombaires", Abdominaux: "abdos", Obliques: "abdos", Transverse: "abdos",
  Quadriceps: "quadri", "Ischio-jambiers": "ischio", Fessiers: "fessiers", Mollets: "mollets", "Épaules": "epaules", Triceps: "triceps", Biceps: "biceps", "Trapèzes": "trapezes" };
const FED = "Free Exercise DB · ", EXC = "exercise.com · ", MAS = "Muscle & Strength · ";
const CIBLE = { squat: ["quadri", FED + "Bodyweight Squat"], fente: ["quadri", FED + "Dumbbell Lunges"], pompe: ["pecs", FED + "Pushups"], situp: ["abdos", FED + "Sit-Up"],
  planche: ["abdos", FED + "Plank"], hollow: ["abdos", MAS + "Hollow Body Hold"], superman: ["lombaires", FED + "Superman"], pont: ["fessiers", FED + "Butt Lift (Bridge)"],
  chaise: ["quadri", "NASM · Wall Sit"], ours: ["epaules", EXC + "Bear Crawl"], shouldertap: ["abdos", MAS + "Shoulder Taps"], chenille: ["ischio", FED + "Inchworm"],
  russiantwist: ["abdos", FED + "Russian Twist"], jumpingjack: ["quadri", FED + "Jumping Jacks"], grimpeur: ["quadri", FED + "Mountain Climbers"], burpee: ["quadri", FED + "Burpees"],
  montees: ["quadri", EXC + "High Knees in Place"], navette: ["quadri", EXC + "Shuttle Run"], patineur: ["autres", FED + "Lateral Bound", "Adducteurs"],
  saut: ["quadri", FED + "Standing Long Jump"], wallball: ["quadri", MAS + "Wall Ball"], slam: ["dos", FED + "Overhead Slam"], mbclean: ["quadri", EXC + "Medicine Ball Clean"],
  chestpass: ["pecs", FED + "Medicine Ball Chest Pass"], corde: ["quadri", FED + "Rope Jumping"], cordecourse: ["quadri", FED + "Rope Jumping"], doubleunder: ["quadri", FED + "Rope Jumping"],
  kbdeadlift: ["fessiers", EXC + "Kettlebell Deadlift"], goblet: ["quadri", FED + "Goblet Squat"], swing: ["ischio", FED + "One-Arm Kettlebell Swings"],
  kbclean: ["ischio", FED + "One-Arm Kettlebell Clean"], farmer: ["autres", FED + "Farmer's Walk", "Avant-bras"], gainagelat: ["abdos", FED + "Side Bridge"],
  birddog: ["lombaires", "ExRx · Bird Dog (érecteurs du rachis)"], donkey: ["fessiers", FED + "Glute Kickback"], bicyclette: ["abdos", FED + "Air Bike"],
  relevejambes: ["abdos", FED + "Flat Bench Lying Leg Raise"], mollets: ["mollets", FED + "Calf Raises"], hrpu: ["pecs", FED + "Pushups"], pompedeclinee: ["pecs", FED + "Decline Push-Up"],
  fentemarchee: ["quadri", FED + "Bodyweight Walking Lunge"], talonsfesses: ["quadri", FED + "Butt Kick"], sautgroupe: ["ischio", FED + "Knee Tuck Jump"],
  fentebulgare: ["quadri", FED + "Split Squat with Dumbbells"], echelle: ["mollets", EXC + "Agility Ladder Run Through"], boxjump: ["ischio", FED + "Front Box Jump"],
  dips: ["triceps", FED + "Bench Dips"], tirageelas: ["dos", FED + "Seated Cable Rows (même tirage horizontal)"], ecarteelas: ["epaules", FED + "Band Pull Apart"],
  thruster: ["epaules", FED + "Kettlebell Thruster"], pushpress: ["epaules", FED + "Push Press"], twistmb: ["abdos", FED + "Medicine Ball Full Twist"] };
/* Zone du corps (08/12/2026, demande de l'enseignant : blocs ciblés « haut du corps », « bas du corps », « sangle abdominale ») : déduite du muscle principal. */
const ZN = [["haut", "Haut du corps"], ["bas", "Bas du corps"], ["sangle", "Sangle abdominale"]], ZNN = Object.fromEntries(ZN);
const ZNG = { pecs: "haut", dos: "haut", epaules: "haut", triceps: "haut", biceps: "haut", trapezes: "haut", quadri: "bas", ischio: "bas", fessiers: "bas", mollets: "bas", abdos: "sangle", lombaires: "sangle" };
function zoneDe(e) { const c = cible(e); if (ZNG[c.k]) return ZNG[c.k]; if (/adducteur/i.test(c.t)) return "bas"; if (/avant-bras/i.test(c.t)) return "haut";
  const m = (e && e.prim || [])[0]; return ZONES["Bas du corps"].includes(m) ? "bas" : ZONES["Haut du corps"].includes(m) ? "haut" : ZONES["Sangle abdominale"].includes(m) ? "sangle" : ""; }
/* {k : groupe, t : nom affiché, src : source ou "", perso : choisi par l'enseignant} */
function cible(e) { if (!e) return { k: "autres", t: "Autres", src: "" };
  if (e.cible && (GRPN[e.cible] || e.cible === "autres")) return { k: e.cible, t: GRPN[e.cible] || "Autres", src: "", perso: 1 };
  const c = CIBLE[e.id]; if (c) return { k: c[0], t: GRPN[c[0]] || c[2] || "Autres", src: c[1] };
  const m = (e.prim || [])[0], k = DE_MUSC[m] || "autres"; return { k, t: GRPN[k] || m || "Autres", src: "" }; }
/* exercices rangés par muscle principal : [[« Quadriceps », [exercices], clé], …] dans l'ordre de la liste de l'enseignant */
function muscles(L) { const M = {}; L.forEach(e => { const k = cible(e).k; (M[k] = M[k] || []).push(e); });
  return GRP.map(x => x[0]).concat(["autres"]).filter(k => M[k]).map(k => [GRPN[k] || "Autres", M[k].sort((a, b) => (a.en || a.fr).localeCompare(b.en || b.fr)), k]); }
/* ---------- choisir des exercices pour le WOD en cours (08/12/2026 : « je ne peux pas modifier les exercices ») ----------
   fenêtre au-dessus de tout ; o = {titre, th (mobile proposé d'abord), un : un seul exercice, choisi d'un appui} ; cb([ids]) */
function choisirExs(o, cb) { const P = { q: "", th: o.th || "", mat: "", mu: "", zn: o.zn || "" }, sel = []; let z = document.getElementById("ctPx"); if (z) z.remove(); z = document.createElement("div"); z.id = "ctPx"; document.body.appendChild(z);
  const L = () => listePk(P).filter(e => S.prof || visibleEleve(e)), seg = (k, v, t) => `<button data-f="${k}:${v}" class="${P[k] === v ? "on" : ""}">${t}</button>`;
  /* rangés par muscle principal (08/12/2026) : le premier muscle de la fiche */
  const cartes = () => { const A = L(); return BIB.muscles(A).map(([t, G]) => `<h5>${esc(t)}</h5>` + G.map(carte).join("")).join("") || "<p>Aucun exercice avec ces filtres.</p>"; }, carte = (e => { const v = vgStyle(e), n = sel.indexOf(e.id) + 1; return `<button data-x="${esc(e.id)}" class="${n ? "on" : ""}">${v ? `<i style="${v}"></i>` : ""}<span><b>${esc(e.en || e.fr)}</b><small>${esc(e.fr || "")}</small></span><em>${n || (o.un ? "" : "+")}</em></button>`; });
  const bas = () => o.un ? "" : `<button data-k="ok" ${sel.length ? "" : "disabled"}>${sel.length ? "Ajouter " + sel.length + " exercice" + (sel.length > 1 ? "s" : "") : "Touche les exercices à ajouter"}</button>`;
  const maj = () => { z.querySelector(".g").innerHTML = cartes(); z.querySelector(".b").innerHTML = bas(); z.querySelectorAll("[data-f]").forEach(b => { const [k, v] = b.dataset.f.split(":"); b.className = P[k] === v ? "on" : ""; }); };
  z.innerHTML = `<style>#ctPx{position:fixed;inset:0;z-index:2147483600;background:var(--wf);color:var(--wt);font:16px/1.3 system-ui;display:flex;flex-direction:column}#ctPx button{font:700 16px system-ui;color:var(--wt);background:var(--wc);border:1px solid var(--wl);border-radius:0;min-height:48px;padding:0 14px;cursor:pointer}#ctPx .h{display:flex;gap:10px;align-items:center;padding:8px 12px;background:var(--wh)}#ctPx .h b{flex:1;font-size:19px}#ctPx input{margin:10px 12px 0;min-height:46px;padding:0 12px;background:var(--wc);color:var(--wt);border:1px solid var(--wl);border-radius:0;font:16px system-ui}#ctPx .s{display:flex;flex-wrap:wrap;padding:8px 12px 0}#ctPx .s button{flex:1 1 auto;margin:0 -1px -1px 0;padding:0 5px;font-size:14px;min-height:44px}#ctPx .s .on{background:var(--ws);color:var(--wst)}#ctPx .g{flex:1;overflow:auto;padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:0;align-content:start}#ctPx .g h5{grid-column:1/-1;margin:14px 0 6px;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:var(--wa)}#ctPx .g h5:first-child{margin-top:0}#ctPx .g button{display:flex;align-items:center;gap:10px;min-height:62px;margin:0 -1px -1px 0;text-align:left;padding:6px 12px}#ctPx .g i{width:50px;height:50px;background:var(--wh) center/cover}#ctPx .g span{flex:1;min-width:0}#ctPx .g b{display:block;font-size:17px}#ctPx .g small{font-weight:500;color:var(--wm);font-size:14px}#ctPx .g em{font:800 22px system-ui;color:var(--wa)}#ctPx .g .on{background:var(--wp);color:var(--wpt)}#ctPx .g .on small,#ctPx .g .on em{color:var(--wpt)}#ctPx .b button{width:100%;min-height:60px;border:0;background:var(--wp);color:var(--wpt);font-size:18px}#ctPx .b button:disabled{background:var(--wc);color:var(--wm)}</style>
    <div class="h"><b>${esc(o.titre)}</b><button data-k="x">Annuler</button></div><input type="search" placeholder="Chercher un exercice" data-clavier><div class="s">${seg("th", "", "Tous")}${Object.keys(THEMES).map(k => seg("th", k, THEMES[k].nom)).join("")}</div><div class="s">${seg("zn", "", "Tout le corps")}${ZN.map(([k, t]) => seg("zn", k, t)).join("")}</div><div class="s">${seg("mu", "", "Tous les muscles")}${GRP.map(([k, t]) => seg("mu", k, t)).join("")}${seg("mu", "autres", "Autres")}</div><div class="s">${seg("mat", "", "Tout matériel")}${Object.entries(MATERIELS).map(([k, t]) => seg("mat", k, t)).join("")}</div><div class="g"></div><div class="b"></div>`;
  maj(); z.querySelector("input").oninput = e => { P.q = e.target.value; maj(); };
  z.addEventListener("click", ev => { ev.stopPropagation(); const b = ev.target.closest("button"); if (!b) return; const d = b.dataset; if (d.k === "x") return z.remove(); if (d.k === "ok") { z.remove(); return cb(sel); }
    if (d.f) { const [k, v] = d.f.split(":"); P[k] = v; maj(); z.querySelector(".g").scrollTop = 0; return; }
    if (d.x) { if (o.un) { z.remove(); return cb([d.x]); } const i = sel.indexOf(d.x); if (i < 0) sel.push(d.x); else sel.splice(i, 1); maj(); } }); }

/* ======================= ⇄ REMPLACER PAR (29/12/2026, demande de l'enseignant : « pour les élèves qui sont blessés ou qui ne peuvent pas ») =======================
   L'élève dit ce qui le gêne, l'appli propose jusqu'à 4 exercices : même muscle d'abord, puis même zone du corps, puis une autre zone.
   CHARGE[id] = parties sollicitées : g genou ou cheville, d dos, e épaule ou poignet. Repères : « Marguerite cross-training », académie de Nice, 2023
   (genou : pas de saut, de choc, de déplacement latéral ni de grande flexion ; dos : posture contrôlée, dos en contact avec une surface) ; le reste est à relire par l'enseignant.
   L'enseignant retire (✕) ou ajoute (＋) des exercices sur la fiche : champ remp = {off:{gêne:[ids]}, add:{gêne:[ids]}}.
   ⚠ La gêne n'est JAMAIS enregistrée (donnée de santé d'un élève) : seul l'exercice d'origine est gardé (item.rp), pour pouvoir le remettre. */
const GENES = [["dur", "Trop dur"], ["saut", "Pas de saut"], ["g", "Genou, cheville"], ["d", "Dos"], ["e", "Épaule, poignet"]];
const CHARGE = { squat: "g", fente: "g", pompe: "e", situp: "d", planche: "e", hollow: "d", superman: "d", pont: "", chaise: "g", ours: "ge", shouldertap: "e", chenille: "gde", russiantwist: "d", jumpingjack: "ge", grimpeur: "ge", burpee: "gde",
  montees: "g", navette: "g", patineur: "g", saut: "gd", wallball: "ge", slam: "gde", mbclean: "gd", chestpass: "e", corde: "ge", cordecourse: "ge", doubleunder: "ge", kbdeadlift: "d", goblet: "gd", swing: "gde", kbclean: "gde", farmer: "gde",
  gainagelat: "e", birddog: "ge", donkey: "ge", bicyclette: "d", relevejambes: "d", mollets: "g", hrpu: "e", pompedeclinee: "e", fentemarchee: "g", talonsfesses: "g", sautgroupe: "gd", fentebulgare: "g", echelle: "g", boxjump: "gd", dips: "e",
  tirageelas: "e", ecarteelas: "e", thruster: "gde", pushpress: "gde", twistmb: "d" };
/* exercice créé par l'enseignant : sans fiche dans la table, on déduit de ses muscles (prudent) */
const charge = e => CHARGE[e.id] != null ? CHARGE[e.id] : [...e.prim || [], ...e.sec || []].reduce((a, m) => a + (/Quadriceps|Mollets|Ischio|Adducteurs/.test(m) ? "g" : /Épaules|Pectoraux|Triceps|Biceps|Dorsaux/.test(m) ? "e" : /Lombaires|Abdominaux|Obliques|Fléchisseurs/.test(m) ? "d" : ""), "") + (e.impact === "faible" ? "" : "g");
const rempListe = (e, g, k) => ((e.remp || {})[k] || {})[g] || [];
function remplacer(e, g, o) { o = o || {}; const n0 = +o.niv || 2, L = o.items || [], pris = new Set(L.map(x => x.exId).concat(e.id)), mats = new Set(["PC", e.materiel || "PC"].concat(L.map(x => (exParId(x.exId) || {}).materiel || "PC")));
  const reps = /^(echelle|montante|deathby)$/.test(o.format || ""), off = rempListe(e, g, "off"), add = rempListe(e, g, "add"), c0 = cible(e).k, z0 = zoneDe(e), R = [];
  const bas = Math.max(1, g === "dur" ? n0 - 1 : 2); if (n0 > 1 && (g === "dur" || (g === "saut" && e.impact === "faible" && n0 > 2))) R.push([e, bas]);
  const N = x => Math.min(g === "saut" ? Math.min(2, n0) : 1, (x.niveaux || []).length || 1);
  const ok = x => !pris.has(x.id) && !off.includes(x.id) && visibleEleve(x) && (x.niveaux || []).length && (!reps || x.mesure === "reps");
  add.map(exParId).filter(x => x && ok(x)).forEach(x => R.push([x, N(x)]));
  S.fiches.exercices.filter(x => ok(x) && !add.includes(x.id) && mats.has(x.materiel || "PC") && (g === "dur" ? x.impact === "faible" && zoneDe(x) === z0 : g === "saut" ? x.impact === "faible" : x.impact === "faible" && !charge(x).includes(g)))
    .map((x, i) => [x, (cible(x).k === c0 ? 0 : zoneDe(x) === z0 ? 4 : 8) + (o.theme && !(x.themes || []).includes(o.theme) ? 2 : 0) + (x.mesure === e.mesure ? 0 : 1) + i / 1000]).sort((a, b) => a[1] - b[1]).forEach(([x]) => R.push([x, N(x)]));
  return R.slice(0, 4); }
const rempOn = () => CTP.opt("remplacer");
/* bouton et panneau sous l'exercice, dans la page (jamais une fenêtre) ; S.rempl = {i, g} */
function rempHtml(it, i, l) { if (S.prof || !rempOn()) return ""; const e = exParId(it.exId), P = S.rempl && S.rempl.i === i ? S.rempl : null, o = it.rp && exParId(it.rp);
  if (!P && !o) return ""; let t = `<div class="rmp">${o ? `<div class="ligne"><span class="petit doux">à la place de ${esc(o.en || o.fr)}${it.rn ? " · niveau " + it.rn : ""}</span><button class="btn clair petit" data-remp0="${i}">Remettre</button></div>` : ""}`;
  if (P) { t += `<p class="petit" style="margin:10px 0 6px"><b>Qu'est-ce qui te gêne ?</b></p><div class="bb-seg">${GENES.map(([k, n]) => `<button data-rempg="${i}:${k}" class="${P.g === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    if (P.g) { const R = remplacer(e, P.g, { niv: it.niv, items: l.items, theme: l.theme, format: l.format });
      t += (/^[gde]$/.test(P.g) ? `<div class="alerte" style="margin-top:8px"><b>Tu as mal ? Arrête et préviens ton enseignant</b> avant de continuer.</div>` : "") +
        (R.length ? `<div class="rmp-l">${R.map(([x, n]) => `<button data-rempx="${i}:${esc(x.id)}:${n}"><b>${esc(x.en || x.fr)}</b><small>${esc(x.fr !== x.en ? x.fr : "")}</small><small>Niveau ${n} · ${esc((x.niveaux[n - 1] || {}).nom || "")}</small></button>`).join("")}</div>` : `<p class="petit">Pas d'exercice à proposer : demande à ton enseignant.</p>`) +
        (S.groupe && (S.groupe.noms || []).length > 1 ? `<p class="petit doux" style="margin:6px 0 0">Même tablette : le changement compte aussi pour ton partenaire. Il peut toucher « Remettre » à son tour.</p>` : ""); } }
  return t + "</div>"; }
const rempBtn = i => S.prof || !rempOn() ? "" : `<button class="btn contour petit" data-remp="${i}" style="padding:4px 10px;min-height:40px">${S.rempl && S.rempl.i === i ? "Fermer" : "Remplacer par…"}</button>`;
function rempClic(d) { const l = S.lecon;
  if (d.remp != null) { S.rempl = S.rempl && S.rempl.i === +d.remp ? null : { i: +d.remp, g: "" }; return 1; }
  if (d.rempg) { const [i, g] = d.rempg.split(":"); S.rempl = { i: +i, g }; return 1; }
  if (d.rempx) { const [i, id, n] = d.rempx.split(":"), it = l.items[+i], e = exParId(id); if (!it || !e) return 1; const org = it.rp || it.exId, on = it.rp ? it.rn : it.niv, oq = it.rp ? it.rq : it.qte;
    l.items[+i] = Object.assign({}, it, { exId: id, niv: +n, qte: qteDe(e, +n, l), rp: org, rn: on, rq: oq }); S.rempl = null; sauver(); toast((e.en || e.fr) + " · niveau " + n); return 1; }
  if (d.remp0 != null) { const it = l.items[+d.remp0]; if (it && it.rp) { const { rp, rn, rq, ...r } = it; l.items[+d.remp0] = Object.assign(r, { exId: rp, niv: rn || r.niv, qte: rq }); S.rempl = null; sauver(); } return 1; }
  return 0; }
/* ✋ depuis l'appel à l'enseignant, avant ou PENDANT le WOD (29/12/2026, demande de l'enseignant) : l'élève choisit l'exercice, la gêne, le remplaçant ; le chrono est en pause ;
   puis il confirme l'appel ou reprend sans appeler. TM.P est refait avec le nouvel exercice : même forme, même nombre d'exercices, donc même place dans le WOD.
   MAL = {i, g, fait, appel} reste en mémoire vive (jamais gardé ni envoyé) ; le motif envoyé dit seulement « J'ai mal ou je ne peux pas » ou « Exercice changé », sans la partie du corps. */
let MAL = null;
const enWod = () => { try { return !!(TM && !TM.res); } catch (e) { return false; } };
function malExtra() { if (S.prof || !rempOn() || MAL || !(S.lecon.items || []).length || !(enWod() ? !TM.fcAsk : S.onglet === "lecon" && !document.querySelector("#calque .voile"))) return null;
  return { t: "🤕 J'ai mal ou je ne peux pas faire un exercice", go: malOuvrir }; }
function malOuvrir(appel) { let i = -1; if (enWod()) { const x = exCourant(); if (x) i = S.lecon.items.findIndex(y => y.exId === x.exId && y.niv === x.niv); if (!TM.enPause) { TM.pause = Date.now(); TM.enPause = true; } livePub(); }
  MAL = { i, g: "", appel }; malDessin(); }
function malDessin() { const M = MAL, l = S.lecon, it = M.i >= 0 ? l.items[M.i] : null, e = it && exParId(it.exId), nom = x => esc(x.en || x.fr); let c;
  if (M.fait) c = `<h2>C'est changé</h2><p><b>${nom(M.fait[0])}</b> est remplacé par <b>${nom(M.fait[1])}</b> · niveau ${M.fait[2]}.</p>${/^[gde]$/.test(M.g) ? `<div class="alerte"><b>Tu as mal ?</b> Appelle ton enseignant, même si l'exercice est changé.</div>` : ""}
    <button class="btn ct plein" data-mal="appel" style="margin-top:14px;padding:16px;font-size:19px">✋ Appeler l'enseignant</button><button class="btn contour plein" data-mal="fin" style="margin-top:8px;padding:14px">${enWod() ? "▶ Reprendre le WOD sans appeler" : "Continuer sans appeler"}</button>`;
  else { c = `<h2>Quel exercice ?</h2><div class="rmp-l">${l.items.map((y, k) => { const x = exParId(y.exId); return x ? `<button data-mali="${k}" class="${M.i === k ? "on" : ""}"><b>${nom(x)}</b><small>Niveau ${y.niv}</small></button>` : ""; }).join("")}</div>`;
    if (e) { c += `<h2 style="margin-top:16px">Qu'est-ce qui te gêne ?</h2><div class="bb-seg">${GENES.map(([k, n]) => `<button data-malg="${k}" class="${M.g === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
      if (M.g) { const R = remplacer(e, M.g, { niv: it.niv, items: l.items, theme: l.theme, format: l.format });
        c += `<h2 style="margin-top:16px">Je remplace par</h2>` + (R.length ? `<div class="rmp-l">${R.map(([x, n]) => `<button data-malx="${esc(x.id)}:${n}"><b>${nom(x)}</b><small>${esc(x.fr !== x.en ? x.fr : "")}</small><small>Niveau ${n} · ${esc((x.niveaux[n - 1] || {}).nom || "")}</small></button>`).join("")}</div>` : `<p>Pas d'exercice à proposer : appelle ton enseignant.</p>`); } }
    c += `<div class="ligne" style="margin-top:18px;gap:8px"><button class="btn contour" data-mal="appel" style="flex:1;padding:14px">✋ Appeler sans changer</button><button class="btn contour" data-mal="fin" style="flex:1;padding:14px">${enWod() ? "▶ Reprendre le WOD" : "Annuler"}</button></div>`; }
  document.getElementById("calque").innerHTML = `<div class="voile" style="align-items:stretch"><div class="feuille tm tm-rest"><div class="tm-haut" style="background:#C0392B"><span>${enWod() ? "WOD EN PAUSE" : "MON WOD"}</span></div><div class="corps mal">${c}</div></div></div>`; }
function malClic(d) { const M = MAL; if (!M) return 0; const l = S.lecon;
  if (d.mali != null) { M.i = +d.mali; M.g = ""; } else if (d.malg) M.g = d.malg;
  else if (d.malx) { const [id, n] = d.malx.split(":"), a = exParId(l.items[M.i].exId), x = enWod() ? exCourant() : null, cour = !!x && x.exId === l.items[M.i].exId && x.niv === l.items[M.i].niv;
    rempClic({ rempx: M.i + ":" + d.malx }); M.fait = [a, exParId(id), n];
    if (enWod()) { const p0 = TM.P[0], P = phases(l); TM.P = TM.eqm === "alt" ? altPhases(P) : P; TM.P[0] = p0; TM.und = null; TM.dern = null; if (cour) razFait(); } }
  else if (d.mal) { const f = M.fait, dl = /^[gde]$/.test(M.g); MAL = null; if (d.mal === "appel" && M.appel) M.appel((dl || !f ? "🤕 J'ai mal ou je ne peux pas" : "⇄ Exercice changé") + (f ? " : " + (f[0].en || f[0].fr) + " → " + (f[1].en || f[1].fr) : ""));
    if (enWod()) { if (d.mal === "fin" && TM.enPause) { TM.debut += Date.now() - TM.pause; TM.enPause = false; bip(880, .15); } dessinerTimer(); } else { document.getElementById("calque").innerHTML = ""; rendre(); } return 1; }
  malDessin(); return 1; }
window.epsCallExtra = malExtra;
/* WOD modifié par l'enseignant : les remplacements de l'élève sont gardés quand l'exercice d'origine y est encore */
const rempGarder = (vieux, neufs) => neufs.map(y => (vieux || []).find(z => z.rp && z.rp === y.exId) || y);
/* fiche de l'exercice, enseignant : liste proposée pour chaque gêne, à corriger d'un appui */
function rempFiche(e) { if (!S.prof || !rempOn()) return ""; const g = S.rempF || "g";
  return `<section class="bloc"><div class="bloc-t">Remplacer par… <small>proposé aux élèves</small></div><div class="bb-seg">${GENES.map(([k, n]) => `<button data-rempfg="${k}" class="${g === k ? "on" : ""}">${n}</button>`).join("")}</div>
    <div class="rmp-l prof">${remplacer(e, g, { niv: FICHE.niv }).map(([x, n]) => `<div><span><b>${esc(x.en || x.fr)}</b><small>Niveau ${n}</small></span>${x.id === e.id ? "" : `<button data-rempoff="${esc(x.id)}" aria-label="Retirer ${esc(x.en || x.fr)}">✕</button>`}</div>`).join("") || `<p class="petit">Aucun exercice proposé.</p>`}</div>
    <div class="ligne" style="margin-top:8px"><button class="btn contour petit" data-rempadd="1">＋ Ajouter un exercice</button>${e.remp ? `<button class="btn clair petit" data-rempraz="1">Liste d'origine</button>` : ""}</div></section>`; }
function rempFClic(d) { const e = exParId(FICHE.id), g = S.rempF || "g"; if (!e) return 0;
  const met = (k, id, k2) => { const r = e.remp = e.remp || {}; [k, k2].forEach(q => { r[q] = r[q] || {}; r[q][g] = (r[q][g] || []).filter(x => x !== id); }); r[k][g].push(id); S.nonPublie = true; sauver(); };
  if (d.rempfg) { S.rempF = d.rempfg; rendreFiche(); return 1; }
  if (d.rempoff) { met("off", d.rempoff, "add"); rendreFiche(); return 1; }
  if (d.rempraz) { delete e.remp; S.nonPublie = true; sauver(); rendreFiche(); return 1; }
  if (d.rempadd) { choisirExs({ titre: "Peut remplacer « " + (e.en || e.fr) + " »", un: 1 }, ([id]) => { if (id !== e.id) met("add", id, "off"); rendreFiche(); }); return 1; }
  return 0; }

/* ======================= ⏱ MINUTEURS ======================= */
const TYPES = { int: ["Intervalles", "⏱"], circuit: ["Circuit", "⟳"], emom: ["EMOM", "◷"], amrap: ["AMRAP", "∞"], fortime: ["For Time", "⚑"], chrono: ["Chrono", "◉"], decompte: ["Rebours", "⧗"], seq: ["Étapes", "☰"] };
const Mo = (id, nom, desc, col, o) => Object.assign({ id: "m-" + id, nom, desc, col, prep: 10, modele: 1 }, o);
/* modèles : formats courants des applis et sites de minuteurs (Tabata, HIIT, circuit training, EMOM, AMRAP, For Time, intervalles de course, repos) */
const MODELES = [
  ["Circuit training", [
    Mo("c3030", "Circuit 30/30", "30 s de travail, 30 s de repos · 8 ateliers · 3 tours, 1 min entre les tours.", "#8EE54A", { type: "circuit", travail: 30, repos: 30, stations: 8, tours: 3, recupTour: 60 }),
    Mo("c4020", "Circuit 40/20", "40 s / 20 s · 6 ateliers · 3 tours, 1 min entre les tours.", "#3EB0EA", { type: "circuit", travail: 40, repos: 20, stations: 6, tours: 3, recupTour: 60 }),
    Mo("c4515", "Circuit 45/15", "45 s / 15 s · 10 ateliers · 2 tours, 2 min entre les tours.", "#EE3A2C", { type: "circuit", travail: 45, repos: 15, stations: 10, tours: 2, recupTour: 120 }),
    Mo("c2040", "Circuit débutant 20/40", "20 s / 40 s · 6 ateliers · 2 tours, 1 min entre les tours.", "#FCE83A", { type: "circuit", travail: 20, repos: 40, stations: 6, tours: 2, recupTour: 60 }),
    Mo("c6030", "Circuit renforcement 60/30", "1 min / 30 s · 5 ateliers · 3 tours, 2 min entre les tours.", "#B04DE0", { type: "circuit", travail: 60, repos: 30, stations: 5, tours: 3, recupTour: 120 })]],
  ["Tabata et HIIT", [
    Mo("tabata", "Tabata", "Le classique : 20 s / 10 s, 8 rounds.", "#3EB0EA", { type: "int", travail: 20, repos: 10, tours: 8, cycles: 1 }),
    Mo("tab4", "Tabata × 4", "4 Tabata, 1 min entre chaque.", "#B04DE0", { type: "int", travail: 20, repos: 10, tours: 8, cycles: 4, recupCycle: 60 }),
    Mo("i3030", "HIIT 30/30", "30 s / 30 s, 10 rounds.", "#8EE54A", { type: "int", travail: 30, repos: 30, tours: 10, cycles: 1 }),
    Mo("i4020", "HIIT 40/20", "40 s / 20 s, 10 rounds et 3 cycles.", "#8EE54A", { type: "int", travail: 40, repos: 20, tours: 10, cycles: 3, recupCycle: 60 }),
    Mo("hiitd", "HIIT débutant", "30 s / 30 s, 8 rounds et 2 cycles.", "#FCE83A", { type: "int", travail: 30, repos: 30, tours: 8, cycles: 2, recupCycle: 60 }),
    Mo("hiita", "HIIT avancé", "45 s / 15 s, 10 rounds et 2 cycles.", "#EE3A2C", { type: "int", travail: 45, repos: 15, tours: 10, cycles: 2, recupCycle: 60 })]],
  ["EMOM, AMRAP, For Time", [
    Mo("emom10", "EMOM 10", "Une série au début de chaque minute, 10 min.", "#FCE83A", { type: "emom", minutes: 10, every: 60 }),
    Mo("emom20", "EMOM 20", "Chaque minute pendant 20 minutes.", "#FCE83A", { type: "emom", minutes: 20, every: 60 }),
    Mo("e2mom16", "E2MOM 16", "Une série toutes les 2 minutes, 16 min.", "#FF9F1A", { type: "emom", minutes: 16, every: 120 }),
    Mo("amrap8", "AMRAP 8", "Le plus de tours possible en 8 min.", "#EE3A2C", { type: "amrap", minutes: 8 }),
    Mo("amrap12", "AMRAP 12", "Le plus de tours possible en 12 min.", "#EE3A2C", { type: "amrap", minutes: 12 }),
    Mo("amrap20", "AMRAP 20", "Un maximum de rounds en 20 minutes.", "#EE3A2C", { type: "amrap", minutes: 20 }),
    Mo("ft15", "For Time · cap 15", "Le plus vite possible, 15 min au plus.", "#3EB0EA", { type: "fortime", cap: 15 })]],
  ["Course et endurance", [
    Mo("run11", "Intervalles de course", "1 min de course / 1 min de marche × 10.", "#EE3A2C", { type: "int", travail: 60, repos: 60, tours: 10, cycles: 1 }),
    Mo("run3030", "30/30 en course", "30 s vite / 30 s lent × 10, 2 séries, 3 min entre.", "#8EE54A", { type: "int", travail: 30, repos: 30, tours: 10, cycles: 2, recupCycle: 180 }),
    Mo("fartlek", "Fartlek", "2 min allure soutenue / 1 min facile × 6.", "#3EB0EA", { type: "int", travail: 120, repos: 60, tours: 6, cycles: 1 }),
    Mo("pyr", "Course en pyramide", "1-2-3-2-1 min vite, 1 min facile entre.", "#B04DE0", { type: "seq", tours: 1, recupTour: 0, etapes: [60, 120, 180, 120, 60].map((t, i, A) => ({ ex: "Allure vive", travail: t, repos: i < A.length - 1 ? 60 : 0, reposNom: "Allure facile" })) })]],
  ["Repos entre les séries", [
    Mo("r30", "Repos 30 s", "Entre deux séries courtes.", "#FF9F1A", { type: "decompte", duree: 30, phase: "rest", prep: 0 }),
    Mo("r60", "Repos court", "1 minute de repos entre les séries.", "#FF9F1A", { type: "decompte", duree: 60, phase: "rest", prep: 0 }),
    Mo("r90", "Repos standard", "90 secondes de repos pour le renforcement.", "#B04DE0", { type: "decompte", duree: 90, phase: "rest", prep: 0 }),
    Mo("r180", "Repos long", "3 minutes avant de repartir.", "#FCE83A", { type: "decompte", duree: 180, phase: "rest", prep: 0 })]],
  ["Chronomètre", [
    Mo("chrono", "Chronomètre", "Minuteur sans limite de temps.", "#B04DE0", { type: "chrono", prep: 3 }),
    Mo("chrono60", "Chrono · bip chaque minute", "Sans limite de temps, un bip à chaque minute pour se repérer.", "#2DD4BF", { type: "chrono", prep: 3, bipTous: 60 })]]
];
const tousModeles = () => MODELES.flatMap(g => g[1]);
const mesMin = () => { try { return CTP.xItems("chr").map(x => x.o).filter(o => o && o.id && TYPES[o.type]); } catch (e) { return []; } };
function chauds() { /* échauffements et retours au calme guidés : lancés par le même chrono */
  const L = []; try { [["ech", CTP.ECHAUF, "#FF9F1A"], ["cal", CTP.CALME, "#2DD4BF"]].forEach(([p, T, col]) => (T || []).forEach(o => { if (o.chrono && !CTP.isOff(p + ":" + o.id) && (S.prof || p === "cal" || o.eleve)) L.push(Object.assign({}, JSON.parse(JSON.stringify(o.chrono)), { id: "z-" + p + "-" + o.id, nom: o.nom, desc: o.texte, col, modele: 1, guide: 1 })); })); } catch (e) {}
  return L; }
const parIdM = id => mesMin().find(c => c.id === id) || tousModeles().find(c => c.id === id) || chauds().find(c => c.id === id);
/* un « circuit » = des intervalles avec ateliers : le chrono l'affiche par ateliers et par tours */
const versChrono = c => { const o = JSON.parse(JSON.stringify(c)); if (o.type === "circuit") { o.type = "int"; o.cycles = 1; } else if (o.type === "int" && !o.wod && !(+o.stations > 1)) { o.stations = 1; o.recupTour = 0; } return o; };
const dureeC = c => { try { if (c.type === "chrono" || (c.type === "fortime" && !+c.cap)) return "∞"; return M2(gcTot(versChrono(c))); } catch (e) { return ""; } };
function resumeC(c) {
  if (c.desc) return c.desc;
  if (c.type === "int") return `${c.travail} s / ${c.repos} s · ${c.tours} round${c.tours > 1 ? "s" : ""}${(c.cycles || 1) > 1 ? ` · ${c.cycles} cycles` : ""}`;
  if (c.type === "circuit") return `${c.travail} s / ${c.repos} s · ${c.stations} ateliers · ${c.tours} tour${c.tours > 1 ? "s" : ""}`;
  if (c.type === "emom") return `une série toutes les ${+c.every === 60 ? "minutes" : M2(c.every)} · ${c.minutes} min`;
  if (c.type === "amrap") return `le plus de tours possible en ${c.minutes} min`;
  if (c.type === "fortime") return +c.cap ? `le plus vite possible, cap ${c.cap} min` : "le plus vite possible, sans limite";
  if (c.type === "decompte") return `compte à rebours de ${M2(c.duree)}`;
  if (c.type === "seq") return `${(c.etapes || []).length} étape${(c.etapes || []).length > 1 ? "s" : ""}${c.tours > 1 ? ` · ${c.tours} tours` : ""}`;
  return "sans limite de temps"; }
const bipTxt = c => +c.bipTous > 0 && ["amrap", "fortime", "chrono"].includes(c.type) ? " · bip toutes les " + (c.bipTous % 60 ? c.bipTous + " s" : c.bipTous / 60 + " min") : "";
function carteM(c, perso, i) {
  const o = BB.mo === c.id, k = PALA.includes(c.col) ? c.col : "", nb = Math.max(0, +i || 0) % 3; /* nouveau style : couleur choisie par l'enseignant, sinon bandes bleu nuit, grise, orange */
  return `<div class="bb-c mnb ${k ? "kc" : "k" + nb}" style="--c:${c.col || "#8EE54A"}${k ? `;--k:${k};--kt:${txtSur(k)}` : ""}"><button class="bb-go" data-mgo="${esc(c.id)}"><span class="bb-l1"><span class="bb-d">${dureeC(c)}</span><span class="bb-n">${esc(c.nom)}</span></span><small>${esc(resumeC(c) + (c.desc ? "" : bipTxt(c)))}</small></button>
    ${S.prof ? `<button class="bb-run bb-mm" data-mmenu="${esc(c.id)}" aria-label="Plus">•••</button>` : ""}</div>
    ${o ? `<div class="bb-seg bb-menu">${perso ? `<button data-med="${esc(c.id)}">✎ Modifier</button><button data-mdup="${esc(c.id)}">⧉ Dupliquer</button><button data-mdel="${esc(c.id)}">🗑 Supprimer</button>` : `<button data-mdup="${esc(c.id)}">✎ Modifier une copie</button>`}<button data-mgo="${esc(c.id)}">▶ Lancer</button>${typeof diffOk === "function" && diffOk(versChrono(c)) ? `<button data-mdiff="${esc(c.id)}">📡 Sur toutes les tablettes</button>` : ""}</div>` : ""}`;
}
function barreMn() { const T = [["mes", "★", "Mes minuteurs"], ["mod", "▤", "Modèles"], ["ech", "☀", "Échauffement"]].concat(S.prof ? [["cree", "＋", "Créer"]] : []);
  return `<div class="bb-tabbar">${T.map(([k, i, t]) => `<button class="${BB.mn === k ? "on" : ""}" data-mtab="${k}"><span>${i}</span>${t}</button>`).join("")}</div>`; }
function vueMinuteurs() {
  migrerLS(); const mes = mesMin();
  if (!BB.mn) BB.mn = mes.length ? "mes" : "mod";
  if (BB.mn === "cree" && S.prof) { if (!BB.ME) nouveauMe(); return BB.mv ? pageVal(true) : (BB.PK ? pagePk(true) : pageMe(true)); }
  if (BB.mn === "cree") BB.mn = "mes";
  let corps; const titre = { mes: "Mes minuteurs", mod: "Modèles", ech: "Échauffement · retour au calme" }[BB.mn];
  if (BB.mn === "mes") corps = mes.length ? mes.map((c, i) => carteM(c, true, i)).join("") : `<p class="bb-doux bb-vide">${S.prof ? "Aucun minuteur pour l'instant.<br>Touche « ＋ Créer » en bas, ou copie un modèle." : "Ton enseignant n'a pas encore créé de minuteur.<br>Regarde les modèles."}</p>`;
  else if (BB.mn === "ech") { const Z = chauds(); corps = Z.length ? Z.map((c, i) => carteM(c, false, i)).join("") : `<p class="bb-doux">Aucune forme guidée.</p>`; }
  else corps = MODELES.map(([g, L]) => `<h3 class="bb-h">${esc(g)}</h3>${L.map((c, i) => carteM(c, false, i)).join("")}`).join("");
  peindre("mn:" + BB.mn + ":" + BB.mo, `<div class="bb-top"><span></span><span class="bb-tt">${esc(titre)}</span><span></span></div>${corps}${barreMn()}`);
}
function migrerLS() { /* anciens « Mes chronos » (localStorage de la tablette) → minuteurs synchronisés, une fois */
  if (!S.prof) return; try { if (LS.get("chrMig", false)) return; const A = LS.get("chronos", []); (Array.isArray(A) ? A : []).forEach((c, i) => { if (c && c.type) CTP.xPut("chr", Object.assign({}, c, { id: "c" + Date.now().toString(36) + i, col: "#8EE54A" })); }); LS.set("chrMig", true); } catch (e) {} }

/* ---------- ＋ Créer / ✎ modifier un minuteur : une ligne par réglage, roues pour la valeur, couleur de la phase ---------- */
/* [clé, titre, sous-titre, phase colorée (ou ""), sorte : s = durée, min = minutes, n = nombre] */
const ROWS = {
  int: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["travail", "Exercice", "Faire l'exercice pendant", "work", "s"], ["repos", "Repos", "Se reposer pendant", "rest", "s"],
        ["tours", "Rounds", "Un round = un exercice + repos", "", "n"], ["cycles", "Cycles", "Un cycle = tous les rounds", "", "n"], ["recupCycle", "Repos entre les cycles", "Intervalle de récupération", "cyc", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]],
  circuit: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["travail", "Exercice", "Travail à chaque atelier", "work", "s"], ["repos", "Changement d'atelier", "Repos entre deux ateliers", "rest", "s"],
        ["stations", "Ateliers", "Nombre d'exercices du circuit", "", "n"], ["tours", "Tours", "Un tour = tous les ateliers", "", "n"], ["recupTour", "Repos entre les tours", "Récupération à la fin d'un tour", "cyc", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]],
  emom: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["minutes", "Durée", "Durée totale du travail", "work", "min"], ["every", "Une série toutes les", "1:00 = EMOM, 2:00 = E2MOM", "", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]],
  amrap: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["minutes", "Durée", "Le plus de tours possible pendant", "work", "min"], ["bipTous", "Bip repère", "Un bip toutes les … (0 = aucun)", "", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]],
  fortime: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["cap", "Time cap", "Temps maximum (0 = sans limite)", "work", "min"], ["bipTous", "Bip repère", "Un bip toutes les … (0 = aucun)", "", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]],
  chrono: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["bipTous", "Bip repère", "Un bip toutes les … (0 = aucun)", "", "s"]],
  decompte: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["duree", "Durée", "Le temps à décompter", "rest", "s"]],
  seq: [["prep", "Préparer", "Compte à rebours avant de commencer", "pret", "s"], ["tours", "Tours", "Les étapes se répètent", "", "n"], ["recupTour", "Repos entre les tours", "Récupération entre deux tours", "cyc", "s"], ["recupFin", "Récupération", "Récupération après l'entraînement", "recup", "s"]]
};
const DEF = { prep: 10, travail: 20, repos: 10, stations: 1, tours: 8, cycles: 1, recupCycle: 30, recupTour: 60, recupFin: 0, minutes: 12, every: 60, cap: 15, duree: 60, bipTous: 0 };
const COUL0 = () => (typeof gcPal !== "undefined" ? Object.assign({}, gcPal()) : { pret: "#FCE83A", work: "#8EE54A", rest: "#EE3A2C", cyc: "#3EB0EA", recup: "#3EB0EA" });
const MIN_N = { tours: 1, cycles: 1, stations: 1 }, MAX_N = { tours: 50, cycles: 20, stations: 20 };
function nouveauMe(id, dup) {
  const c = id ? parIdM(id) : null;
  const ME = c ? JSON.parse(JSON.stringify(c)) : { nom: "", desc: "", col: "#8EE54A", type: "int", ex: [] };
  ME.edit = !!(c && !dup && !c.modele);
  if (!ME.edit) { ME.id = "c" + Date.now().toString(36); if (c) ME.nom = c.nom + " (copie)"; delete ME.modele; delete ME.guide; }
  Object.keys(DEF).forEach(k => { if (ME[k] == null) ME[k] = DEF[k]; }); ME.ex = ME.ex || []; ME.etapes = ME.etapes || [{ ex: "", travail: 30, repos: 10 }];
  { const V = ME.couleurs || {}, N = COUL0(); Object.keys(V).forEach(k => { if (!(affOn() && V[k] === GC_COL[k])) N[k] = V[k]; }); ME.couleurs = N; } /* les couleurs d'origine de l'ancien style suivent le nouveau ; celles choisies restent */ BB.ME = ME; BB.mv = null; BB.PK = null;
}
const vTxt = (ME, k, sorte) => k === "bipTous" && !+ME[k] ? "Aucun" : sorte === "s" ? CT(ME[k]) : sorte === "min" ? (+ME[k] || 0) + " min" : String(+ME[k] || 0);
function pageMe(garder) {
  const ME = BB.ME; if (!ME) return vueMinuteurs(); const R = ROWS[ME.type] || [];
  const row = ([k, t, s, ph, so]) => `<button class="bb-mr" data-mrow="${k}"><i style="background:${ph ? ME.couleurs[ph] : "#5B606A"}"></i><span><b>${esc(t)}</b><small>${esc(s)}</small></span><em>${esc(vTxt(ME, k, so))}</em><span class="bb-chev">›</span></button>`;
  const etapes = ME.type === "seq" ? `<h3 class="bb-h">Étapes</h3><div class="bb-ers">${ME.etapes.map((e, i) => `<div class="bb-er"><span class="bb-i">${i + 1}</span>
      <button class="bb-ex" data-mset="${i}"><span><b>${esc(e.ex || "Choisir l'exercice")}</b><small>⇄ toucher pour choisir</small></span></button>
      <button class="bb-mini" data-msv="${i}|travail"><small>Travail</small><b>${CT(e.travail)}</b></button><button class="bb-mini" data-msv="${i}|repos"><small>Repos</small><b>${CT(e.repos)}</b></button>
      <div class="bb-seg bb-mv"><button data-msup="${i}" ${i ? "" : "disabled"}>↑</button><button data-msrm="${i}">✕</button></div></div>`).join("")}</div><button class="bb-b plein" data-msadd="1">＋ Étape</button>` : "";
  const exs = ME.type === "seq" || ME.type === "decompte" || ME.type === "chrono" ? "" : `<h3 class="bb-h">Exercices affichés <small>facultatif, dans l'ordre</small></h3>
    <div class="bb-chips">${ME.ex.map((x, i) => `<span>${esc(x)}<button data-mexrm="${i}" aria-label="Retirer">✕</button></span>`).join("")}<button class="bb-b" data-mexadd="1">＋ Exercice</button></div>`;
  peindre("cree:" + ME.id + ":" + ME.type, `<div class="bb-top"><button class="bb-b" data-mex="1">Annuler</button><span class="bb-tt">${esc(ME.nom || TYPES[ME.type][0])}</span><button class="bb-b vert" data-msave="1">Enregistrer</button></div>
    <div id="bbMe">
      <div class="bb-sum"><span class="bb-d" style="${affOn() ? "" : "color:" + ME.col}">${dureeC(ME)}</span><span>${esc(resumeC(Object.assign({}, ME, { desc: "" })) + bipTxt(ME))}</span><button class="bb-b" data-mtry="1">▶ Essayer</button></div>
      <label class="bb-lab">Nom</label><input type="text" id="bbMnom" maxlength="32" value="${esc(ME.nom)}" placeholder="ex. Tabata 2nde">
      <label class="bb-lab">Description <span class="bb-doux">(facultatif)</span></label><input type="text" id="bbMdesc" maxlength="80" value="${esc(ME.desc || "")}" placeholder="ex. Minuteur classique 20/10 avec 8 rounds">
      <label class="bb-lab">Couleur de la carte</label><div class="bb-cols">${pal().map(c => `<button class="${ME.col === c ? "on" : ""}" style="background:${c};color:${txtSur(c)}" data-mcol="${c}" aria-label="Couleur">${ME.col === c ? "✓" : ""}</button>`).join("")}</div>
      <h3 class="bb-h">${esc(TYPES[ME.type][0])}</h3>
      <div class="bb-mrs">${R.map(row).join("")}</div>${etapes}${exs}
    </div>
    <div class="bb-tabbar bb-types">${Object.entries(TYPES).map(([k, [t, i]]) => `<button class="${ME.type === k ? "on" : ""}" data-mtype="${k}"><span>${i}</span>${t}</button>`).join("")}</div>`, garder);
  const n = document.getElementById("bbMnom"); if (n) n.oninput = () => { ME.nom = n.value; };
  const d = document.getElementById("bbMdesc"); if (d) d.oninput = () => { ME.desc = d.value; };
}
/* réglage d'une valeur : roues (minutes / secondes, ou un nombre), et pour une phase, la couleur — dans la page, « Retour » / « Fait » */
const ITEM = 72;
function infoVal() { const ME = BB.ME, V = BB.mv;
  if (V.etape != null) return { titre: (V.k === "travail" ? "Travail" : "Repos") + " · étape " + (V.etape + 1), sorte: "s", ph: "", val: +ME.etapes[V.etape][V.k] || 0 };
  const r = (ROWS[ME.type] || []).find(x => x[0] === V.k) || [V.k, V.k, "", "", "n"]; return { titre: r[1], sorte: r[4], ph: r[3], val: +ME[V.k] || 0 }; }
function pageVal(garder) {
  const ME = BB.ME, V = BB.mv, I = infoVal(); const cle = "val:" + V.k + ":" + (V.etape == null ? "" : V.etape);
  if (V.v == null) V.v = I.val; if (I.ph && !V.col) V.col = ME.couleurs[I.ph];
  if (garder) { const p = document.querySelector("#vue [data-bbpage]"); if (p && p.dataset.bbpage === cle) return; }
  const roue = (id, n0, n1, lab) => `<div class="bb-wcol"><div class="bb-wheel" id="${id}" data-n0="${n0}">${Array.from({ length: n1 - n0 + 1 }, (_, i) => `<div class="bb-wi" data-wv="${n0 + i}">${String(n0 + i).padStart(2, "0")}</div>`).join("")}</div><span class="bb-wl">${lab}</span></div>`;
  let roues;
  if (I.sorte === "s") roues = roue("bbW1", 0, 59, "MIN") + roue("bbW2", 0, 59, "SEC");
  else if (I.sorte === "min") roues = roue("bbW1", 0, 120, "MIN");
  else roues = roue("bbW1", MIN_N[V.k] || 0, MAX_N[V.k] || 60, V.k === "cycles" ? "CYCLES" : V.k === "stations" ? "ATELIERS" : V.k === "tours" ? (ME.type === "int" ? "ROUNDS" : "TOURS") : "");
  peindre(cle, `<div class="bb-top"><button class="bb-b" data-mvx="1">Retour</button><span class="bb-tt">${esc(I.titre)}</span><button class="bb-b vert" data-mvok="1">Fait</button></div>
    <div class="bb-wheels"><div class="bb-wband"></div>${roues}</div>
    ${I.ph ? `<div class="bb-wcolors">${pal().slice(0, 8).map(c => `<button style="background:${c};color:${txtSur(c)}" data-mvcol="${c}" aria-label="Couleur de la phase">${V.col === c ? "✓" : ""}</button>`).join("")}</div>` : ""}`);
  const regle = (id, v) => { const w = document.getElementById(id); if (!w) return; const n0 = +w.dataset.n0;
    w.scrollTop = (v - n0) * ITEM; requestAnimationFrame(() => { w.scrollTop = (v - n0) * ITEM; marque(w); }); marque(w);
    let t = 0; w.addEventListener("scroll", () => { marque(w); clearTimeout(t); t = setTimeout(lire, 90); }, { passive: true }); };
  function lire() { const a = valRoue("bbW1"), b = valRoue("bbW2"); V.v = I.sorte === "s" ? a * 60 + b : a; }
  if (I.sorte === "s") { regle("bbW1", Math.floor(V.v / 60)); regle("bbW2", V.v % 60); } else regle("bbW1", V.v);
}
const valRoue = id => { const w = document.getElementById(id); if (!w) return 0; const n0 = +w.dataset.n0, n = w.children.length; return n0 + Math.max(0, Math.min(n - 1, Math.round(w.scrollTop / ITEM))); };
const marque = w => { const i = Math.round(w.scrollTop / ITEM); [...w.children].forEach((c, k) => { c.classList.toggle("on", k === i); c.classList.toggle("pres", Math.abs(k - i) === 1); }); };
function finVal(ok) {
  const ME = BB.ME, V = BB.mv; if (!V) return;
  if (ok) { const I = infoVal(), a = valRoue("bbW1"), b = valRoue("bbW2"); let v = I.sorte === "s" ? a * 60 + b : a;
    if (V.etape != null) ME.etapes[V.etape][V.k] = v; else { if (V.k === "every" && v < 10) v = 60; ME[V.k] = v; }
    if (I.ph && V.col) ME.couleurs[I.ph] = V.col; }
  BB.mv = null; pageMe();
}
function propreMe() { const c = JSON.parse(JSON.stringify(BB.ME)); delete c.edit; c.nom = String(c.nom || "").trim() || TYPES[c.type][0];
  ["travail", "tours", "cycles", "stations", "minutes", "duree"].forEach(k => { if (c[k] != null) c[k] = Math.max(1, +c[k] || 0); }); c.every = Math.max(10, +c.every || 60);
  if (c.type === "int") { c.stations = 1; c.recupTour = 0; } if (c.type === "circuit") { c.cycles = 1; c.recupCycle = 0; }
  if (c.type === "seq") c.etapes = c.etapes.filter(e => +e.travail > 0); return c; }
function sauverMe() { const c = propreMe(); if (c.type === "seq" && !c.etapes.length) return toast("Ajoute au moins une étape avec un temps de travail");
  CTP.xPut("chr", c); BB.ME = null; BB.mv = null; BB.mn = "mes"; BB.mo = ""; toast("Minuteur enregistré"); vueMinuteurs(); }

/* ---------- minuteurs dans la page Échauffements ---------- */
function hubMinuteurs() { const L = mesMin(); return `<div class="bloc"><div class="bloc-t">⏱ Mes minuteurs<small>${L.length}</small></div>${L.slice(0, 6).map((c, i) => carteM(c, false, i)).join("") || `<p class="petit doux" style="margin:0">Aucun minuteur à toi pour l'instant.</p>`}
  <button class="btn clair petit" data-onglet="chrono" style="margin-top:8px">Tous les minuteurs et modèles</button></div>`; }

/* ======================= clics ======================= */
const confirmer = (msg, titre, oui) => Promise.resolve(window.epsConfirm ? epsConfirm(msg, { titre, oui }) : confirm(msg));
document.addEventListener("click", ev => {
  const b = ev.target.closest("button,[data-mgo]"); if (!b) return; const d = b.dataset;
  const stop = () => { ev.stopPropagation(); ev.preventDefault(); };
  if (d.onglet) { BB.wp = null; BB.PK = null; BB.mv = null; if (BB.mn === "cree") { BB.mn = ""; BB.ME = null; } return; } /* barre commune : retour aux listes */
  if (d.bwtel || d.bwaf) { stop(); const w = WODS.find(x => x.id === (d.bwtel || d.bwaf)); if (!w) return; const l = wodEnLecon(w); if (d.bwtel) CTD.ouvrir(l); else SAV.imprimer("wod", l); return; }
  if (d.pxex) { stop(); BB.px = d.pxex; if (window.ctFermer) ctFermer(); return vuePaser(); }
  if (d.pxl) { stop(); BB.pxl = d.pxl; return vuePaser(); }
  if (d.pxch) { stop(); return paserChoix(); }
  if (d.pxobs) { stop(); return paserObs(); }
  if (d.pkx) { stop(); return finPk(null); }
  if (d.pkf && BB.PK) { stop(); const [k, v] = d.pkf.split(":"); BB.PK[k] = v; return pagePk(); }
  if (d.pkex && BB.PK) { stop(); return finPk(d.pkex); }
  if (d.bw) { stop(); return ficheWod(d.bw); }
  if (d.bwback) { stop(); BB.wp = null; return vueWods(); }
  if (d.bwgo) { stop(); return lancerWod(d.bwgo); }
  if (d.bwnew) { stop(); return editWod(null); }
  if (d.bwed) { stop(); return editWod(d.bwed); }
  if (d.bwdup) { stop(); return editWod(d.bwdup, true); }
  if (d.bwori) { stop(); const w = WODS.find(x => x.id === d.bwori);
    return confirmer("Revenir à la version d'origine de « " + (w ? w.nom : "") + " » ? Tes modifications seront effacées.", "Version d'origine", "↺ Revenir").then(ok => { if (!ok) return; CTP.xDel("wod", d.bwori, w && w.nom); CTP.perso(WODS); ficheWod(d.bwori); }); }
  if (d.bwdel) { stop(); const w = WODS.find(x => x.id === d.bwdel);
    return confirmer("Supprimer le WOD « " + (w ? w.nom : "") + " » ?", "Supprimer", "🗑 Supprimer").then(ok => { if (!ok) return; CTP.xDel("wod", d.bwdel, w && w.nom); CTP.perso(WODS); BB.wp = null; vueWods(); }); }
  if (d.bwedx) { stop(); const id = ED && ED.id; ED = null; BB.PK = null; if (id && WODS.some(w => w.id === id)) return ficheWod(id); BB.wp = null; return vueWods(); }
  if (d.bwsave && ED) { stop(); return sauverEd(); }
  if (ED && BB.wp && BB.wp.k === "edit") {
    if (d.bwth) { stop(); ED.theme = d.bwth; const L = formesDe(d.bwth); if (L.length && !L.includes(ED.format)) { ED.format = L[0]; ED.params = parW(Object.assign({}, ED, { params: {} })); } return pageEd(); }
    if (d.bwfm) { stop(); ED.format = d.bwfm; ED.params = parW(Object.assign({}, ED, { params: {} })); return pageEd(); }
    if (d.bwech) { stop(); ED.ech = d.bwech; return pageEd(); }
    if (d.bwniv) { stop(); const [i, n] = d.bwniv.split(":").map(Number); ED.items[i][1] = n; const e = exParId(ED.items[i][0]); const q = CTP.repQte ? CTP.repQte(e, n) : null; if (q) ED.items[i][2] = q; return pageEd(); }
    if (b.hasAttribute("data-bwg")) { stop(); const [i, g] = d.bwg.split(":"); const o = Object.assign({}, ED.items[+i][3] || {}); if (g) o.g = +g; else delete o.g; ED.items[+i][3] = o; return pageEd(); }
    if (d.bwup) { stop(); const i = +d.bwup; [ED.items[i - 1], ED.items[i]] = [ED.items[i], ED.items[i - 1]]; return pageEd(); }
    if (d.bwdn) { stop(); const i = +d.bwdn; [ED.items[i + 1], ED.items[i]] = [ED.items[i], ED.items[i + 1]]; return pageEd(); }
    if (d.bwrm) { stop(); ED.items.splice(+d.bwrm, 1); return pageEd(); }
    if (d.bwrep) { stop(); const i = +d.bwrep; return choisirEx("Remplacer « " + nomEx(ED.items[i][0]) + " »", id => { const e = exParId(id), niv = Math.min(ED.items[i][1] || 2, (e.niveaux || []).length || 3); ED.items[i] = [id, niv, (CTP.repQte && CTP.repQte(e, niv)) || ED.items[i][2] || e.qte || 10].concat(ED.items[i][3] ? [ED.items[i][3]] : []); pageEd(); }); }
    if (d.bwadd) { stop(); return choisirEx("Ajouter un exercice", id => { const e = exParId(id), niv = Math.min(2, (e.niveaux || []).length || 2); ED.items.push([id, niv, (CTP.repQte && CTP.repQte(e, niv)) || e.qte || 10]); pageEd(); }); }
  }
  if (d.mtab) { stop(); if (d.mtab === "cree" && !BB.ME) nouveauMe(); BB.mn = d.mtab; BB.mo = ""; BB.mv = null; BB.PK = null; return vueMinuteurs(); }
  if (d.mmenu) { stop(); BB.mo = BB.mo === d.mmenu ? "" : d.mmenu; return vueMinuteurs(); }
  if (d.bwtemps) { stop(); BB.wp = { k: "temps" }; if (BB.tp) BB.tp.w = null; return pageTemps(); }
  if (d.btp && BB.tp) { stop(); const [k, v] = d.btp.split(":"); BB.tp[k] = k === "min" ? +v : v; BB.tp.w = null; return pageTemps(); }
  if (d.btpre && BB.tp) { stop(); BB.tp.w = null; return pageTemps(); }
  if (d.btpgo && BB.tp && BB.tp.w) { stop(); return lancerGC(chronoWod(BB.tp.w)); }
  if (d.btpsave && BB.tp && BB.tp.w) { stop(); const o = Object.assign({}, BB.tp.w, { id: "u" + Date.now().toString(36) }); CTP.xPut("wod", o); CTP.perso(WODS); toast("WOD enregistré dans tes WOD"); BB.tp.w = null; return ficheWod(o.id); }
  if (d.mdiff) { stop(); const c = parIdM(d.mdiff); BB.mo = ""; if (c) diffuser(versChrono(c)); return; }
  if (d.bwdiff) { stop(); const w = WODS.find(x => x.id === d.bwdiff); if (w) diffuser(chronoWod(w)); return; }
  if (d.mgo) { stop(); const c = parIdM(d.mgo); if (c) lancerGC(versChrono(c)); return; }
  if (d.med) { stop(); nouveauMe(d.med); BB.mn = "cree"; return vueMinuteurs(); }
  if (d.mdup) { stop(); nouveauMe(d.mdup, true); BB.mn = "cree"; return vueMinuteurs(); }
  if (d.mdel) { stop(); const c = parIdM(d.mdel);
    return confirmer("Supprimer le minuteur « " + (c ? c.nom : "") + " » ?", "Supprimer", "🗑 Supprimer").then(ok => { if (!ok) return; CTP.xDel("chr", d.mdel, c && c.nom); BB.mo = ""; vueMinuteurs(); }); }
  if (BB.ME && BB.mn === "cree") {
    const ME = BB.ME;
    if (d.mex) { stop(); BB.ME = null; BB.mv = null; BB.mn = "mes"; return vueMinuteurs(); }
    if (d.msave) { stop(); return sauverMe(); }
    if (d.mtry) { stop(); lancerGC(versChrono(propreMe())); window.__bbRetour = () => vueMinuteurs(); return; }
    if (d.mcol) { stop(); ME.col = d.mcol; return pageMe(); }
    if (d.mtype) { stop(); ME.type = d.mtype; if (ME.type === "circuit" && ME.stations < 2) ME.stations = 8; if (ME.type === "int") ME.stations = 1; return pageMe(); }
    if (d.mrow) { stop(); BB.mv = { k: d.mrow }; return pageVal(); }
    if (d.msv) { stop(); const [i, k] = d.msv.split("|"); BB.mv = { k, etape: +i }; return pageVal(); }
    if (d.mvx) { stop(); return finVal(false); }
    if (d.mvok) { stop(); return finVal(true); }
    if (d.mvcol && BB.mv) { stop(); BB.mv.col = d.mvcol; document.querySelectorAll("[data-mvcol]").forEach(x => x.textContent = x.dataset.mvcol === d.mvcol ? "✓" : ""); return; }
    if (d.mexadd) { stop(); return choisirEx("Exercice à afficher", id => { ME.ex.push(nomEx(id)); pageMe(); }); }
    if (d.mexrm) { stop(); ME.ex.splice(+d.mexrm, 1); return pageMe(); }
    if (d.msadd) { stop(); ME.etapes.push({ ex: "", travail: 30, repos: 10 }); return pageMe(); }
    if (d.msrm) { stop(); ME.etapes.splice(+d.msrm, 1); return pageMe(); }
    if (d.msup) { stop(); const i = +d.msup; [ME.etapes[i - 1], ME.etapes[i]] = [ME.etapes[i], ME.etapes[i - 1]]; return pageMe(); }
    if (d.mset) { stop(); const i = +d.mset; return choisirEx("Exercice de l'étape " + (i + 1), id => { ME.etapes[i].ex = nomEx(id); pageMe(); }); }
  }
}, true);
/* un appui sur un chiffre de la roue l'amène au centre */
document.addEventListener("click", ev => { const it = ev.target.closest(".bb-wheel .bb-wi"); if (!it) return; const w = it.parentNode; w.scrollTo({ top: [...w.children].indexOf(it) * ITEM, behavior: "smooth" }); });

/* ======================= 🔍 Fiche PASER (2/12/2026, demande de l'enseignant : une fiche sur PASER dans la bibliothèque) =======================
   Les cinq repères d'observation du coach, comment observer, et les repères PASER de chaque exercice lus dans la bibliothèque (rien n'est recopié). */
const PASER_F = [
  ["P", "Placement", "#3EB0EA", "Le corps est-il bien placé ?", "Appuis (pieds, mains), alignement tête-dos-bassin, genoux dans l'axe des pieds, dos droit et gainé.", "Dos rond, genoux qui rentrent, bassin qui s'affaisse ou monte.", "« Pieds largeur d'épaules », « dos plat », « regarde devant »."],
  ["A", "Amplitude", "#B04DE0", "Le mouvement est-il complet ?", "Le trajet va jusqu'au bout, dans les deux sens (en bas et en haut), à chaque répétition.", "Demi-mouvements, descente trop courte, bras ou jambes pas tendus en fin de mouvement.", "« Plus bas », « tends les bras en haut », « touche la cible »."],
  ["S", "Sécurité", "#EE3A2C", "Le mouvement est-il sans danger ?", "Le mouvement est contrôlé, sans à-coup ; les articulations sont protégées ; la charge et le niveau sont adaptés ; l'espace autour est libre.", "Mouvement brusque, dos qui se cambre, réception bruyante, douleur, charge trop lourde.", "« Ralentis », « réception souple », « prends le niveau en dessous »."],
  ["E", "Expiration", "#2DD4BF", "La respiration suit-elle l'effort ?", "On souffle pendant l'effort (la poussée, la montée), on inspire au retour ; jamais en apnée.", "Bloquer sa respiration, souffler au mauvais moment, rougir en apnée.", "« Souffle en poussant », « inspire en descendant »."],
  ["R", "Rythme", "#FCE83A", "L'allure est-elle régulière ?", "Une vitesse constante du début à la fin, adaptée au mobile (contrôlée en renforcement, soutenue en cardio).", "Partir trop vite puis s'arrêter, accélérer en perdant la technique, pauses de plus en plus longues.", "« Garde la même allure », « 2 s pour descendre », « respire et repars »."]];
/* 14/12/2026 (remarque de l'enseignant : « dans l'outil PASER, les exercices sont tous à la suite sur plusieurs lignes ; des éléments
   pourraient être dans une fenêtre ou une catégorie ») : les 5 lettres = 5 onglets (une lettre à la fois) ; « Comment observer » dans
   une fenêtre ; l'exercice se choisit dans une fenêtre rangée par partie du corps (BB.pxl = lettre affichée). */
const PX_OBS = [["1 · Se placer", "De côté, à 2-3 m, pour voir tout le corps."], ["2 · Une lettre à la fois", "Une répétition pour P, la suivante pour A… puis on recommence."],
  ["3 · Compter juste", "Une répétition qui ne respecte pas P, A ou S = No rep."], ["4 · Un conseil", "Un seul conseil à la fois, court, pendant le repos."], ["5 · Encourager", "Dire ce qui est réussi avant ce qui est à corriger."]];
function paserExs() { return (S.fiches && S.fiches.exercices || []).filter(e => e.paser && Object.keys(e.paser).length); }
function paserChoix() {
  const L = paserExs(), G = {}; L.forEach(x => { let z = "autre"; try { z = zoneDe(x) || "autre"; } catch (e) {} (G[z] = G[z] || []).push(x); });
  const ord = ZN.map(z => z[0]).concat(Object.keys(G).filter(k => !ZNN[k]));
  const corps = ord.filter(k => G[k]).map(k => `<h3 class="bb-h" style="margin:12px 0 6px">${esc(ZNN[k] || "Autres")} <small>${G[k].length}</small></h3>
    <div class="bb-pxg">${G[k].map(x => `<button class="${x.id === BB.px ? "on" : ""}" data-pxex="${esc(x.id)}">${esc(x.en || x.fr)}</button>`).join("")}</div>`).join("");
  if (window.ctFenetre) ctFenetre("Choisir un exercice", corps); }
function paserObs() { if (window.ctFenetre) ctFenetre("Comment observer", `<div class="bb-kv">${PX_OBS.map(([t, x]) => `<div><span>${esc(t)}</span><b>${esc(x)}</b></div>`).join("")}</div>`); }
function vuePaser() {
  const L = paserExs();
  if (!BB.px || !L.some(e => e.id === BB.px)) BB.px = (L.find(e => e.id === "squat") || L[0] || {}).id;
  if (!BB.pxl || !PASER_F.some(f => f[0] === BB.pxl)) BB.pxl = PASER_F[0][0];
  const e = L.find(x => x.id === BB.px), p = (e && e.paser) || {}, F = PASER_F.find(f => f[0] === BB.pxl);
  /* nouveau style : les cinq couleurs des affiches PASER (ct-savoir.js) */
  const CP = affOn() ? { P: "#1F63C9", A: "#7A33B8", S: "#C62E26", E: "#0B7F78", R: "#A86A00" } : {}, [l, m, c0, q, ok, ko, dit] = F, c = CP[l] || c0;
  peindre("paser", `<div class="bb-head"><h2>${affOn() ? "" : "🔍 "}PASER</h2><span class="bb-seg"><button data-pxobs="1">👀 Comment observer</button><button data-act="moPrint" data-af="paser">🖨 Affiche</button></span></div>
    <p class="bb-doux">Cinq repères pour observer un camarade et lui donner un conseil utile. Touche une lettre.</p>
    <div class="bb-px bb-pxt">${PASER_F.map(([l2, m2, c2]) => `<button style="--c:${CP[l2] || c2}" class="${l2 === BB.pxl ? "on" : ""}" data-pxl="${l2}"><b>${l2}</b><span>${m2}</span></button>`).join("")}</div>
    <div class="bb-c bb-pxc" style="--c:${c}"><div class="bb-go"><span class="bb-l1"><span class="bb-d">${l}</span><span class="bb-n">${m}</span></span><small>${esc(q)}</small>
      <div class="bb-kv bb-pxkv"><div><span>✅ Je vois</span><b>${esc(ok)}</b></div><div><span>❌ Erreurs fréquentes</span><b>${esc(ko)}</b></div><div><span>💬 Ce que je dis</span><b>${esc(dit)}</b></div></div></div></div>
    <h3 class="bb-h">PASER d'un exercice</h3>
    <div class="bb-pxsel"><button class="bb-b" data-pxch="1">${e ? esc(e.en || e.fr) : "Choisir"} <small>· changer d'exercice (${L.length})</small></button>${e ? `<button class="bb-b" data-fiche="${esc(e.id)}" data-n="1">Fiche de l'exercice</button><button class="bb-b" data-act="moPrint" data-af="paserex">🖨</button>` : ""}</div>
    ${e ? `<div class="bb-tw" style="margin-top:8px"><table class="bb-t" data-eps-nosort data-eps-nofreeze><tbody>${PASER_F.map(([l2, m2, c2]) => `<tr class="${l2 === BB.pxl ? "bb-pxon" : ""}"><td class="bb-i" style="color:${CP[l2] || c2};--c:${CP[l2] || c2}">${l2}</td><td><b>${m2}</b><div>${esc(p[l2] || "—")}</div></td></tr>`).join("")}</tbody></table></div>` : ""}
    <p class="bb-doux" style="margin-top:14px">Pendant le WOD, le coach touche P, A, S, E ou R sous le chrono pour noter un repère ; le bilan les reprend.</p>`);
}

/* ======================= PASER : S = Sécurité (1/12/2026) =======================
   Ancien « S » (Symétrie) remplacé par les repères de sécurité de l'exercice (champ secu), seulement s'il n'a pas été modifié. */
const OLD_S = {"squat": "Genoux dans l'axe des pieds, poids réparti sur tout le pied.", "fente": "Alterner les jambes, même amplitude des deux côtés.", "pompe": "Coudes à 45° du corps, des deux côtés pareil.", "situp": "Monter droit, sans tourner.", "planche": "Poids réparti sur les deux bras.", "hollow": "Corps en forme de banane, symétrique.", "superman": "Lever les deux côtés à la même hauteur.", "pont": "Bassin horizontal, genoux écartés largeur de hanches.", "chaise": "Poids égal sur les deux pieds.", "ours": "Main et pied opposés avancent ensemble.", "shouldertap": "Alterner gauche/droite.", "chenille": "Avancer une main puis l'autre.", "russiantwist": "Même amplitude à gauche et à droite.", "jumpingjack": "Bras et jambes ensemble.", "grimpeur": "Alterner gauche/droite.", "burpee": "Pieds qui partent et reviennent ensemble.", "montees": "Alterner, bras opposés qui accompagnent.", "navette": "Changer de pied d'appui au demi-tour.", "patineur": "Même distance des deux côtés.", "saut": "Décollage et réception pieds joints.", "wallball": "Pousser avec les deux mains.", "slam": "Deux mains, ballon devant les pieds.", "mbclean": "Mains de chaque côté du ballon.", "chestpass": "Deux mains.", "corde": "Deux poignets qui tournent.", "cordecourse": "Alterner droite et gauche.", "doubleunder": "Deux poignets ensemble.", "kbdeadlift": "Deux mains sur la poignée.", "goblet": "Genoux dans l'axe des pieds.", "swing": "Deux mains.", "kbclean": "Changer de bras à chaque série.", "farmer": "Même charge des deux côtés (sauf niveau 3).", "gainagelat": "Même durée des deux côtés.", "birddog": "Alterner droite et gauche.", "donkey": "Même nombre de chaque côté.", "bicyclette": "Alterner droite et gauche.", "relevejambes": "Les deux jambes ensemble.", "mollets": "Poids réparti sur les deux pieds.", "hrpu": "Pousser des deux bras en même temps.", "pompedeclinee": "Coudes à 45° du corps.", "fentemarchee": "Un pas à droite, un pas à gauche.", "talonsfesses": "Alterner droite et gauche.", "sautgroupe": "Décollage et réception sur les deux pieds.", "fentebulgare": "Même nombre de chaque côté.", "echelle": "Départ pied droit puis pied gauche.", "boxjump": "Décollage et réception sur les deux pieds.", "dips": "Descendre droit, coudes vers l'arrière.", "tirageelas": "Tirer des deux côtés pareil.", "ecarteelas": "Les deux bras s'écartent en même temps.", "thruster": "Pousser des deux bras.", "pushpress": "Pousser des deux bras.", "twistmb": "Tourner autant à droite qu'à gauche."};
function migrerS(F) { let n = 0; (F.exercices || []).forEach(e => { if (e && e.paser && e.secu && OLD_S[e.id] && e.paser.S === OLD_S[e.id]) { e.paser.S = e.secu; n++; } }); return n; }

window.BIB = { malClic, malOuvert: () => !!MAL, remplacer, rempHtml, rempBtn, rempClic, rempGarder, rempFiche, rempFClic, GENES, CHARGE, paserChoix, paserObs, choisirExs, muscles, cible, GRP, CIBLE, ZN, ZNN, zoneDe, PASER_F, nav, vuePaser, vueWods, ficheWod, lancerWod, chronoWod, editWod, vueMinuteurs, hubMinuteurs, migrerS, MODELES, parIdM, TYPES, BB, versChrono, theme, txtSur };
})();
