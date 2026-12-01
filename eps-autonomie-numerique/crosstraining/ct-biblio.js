/* Cross-training · Bibliothèque harmonisée (1/12/2026, demande de l'enseignant)
   ▦ Exercices · 🎯 Mobiles · 📚 WOD · ⏱ Minuteurs : une barre commune en tête des quatre écrans.
   📚 WOD : liste par mobile, fiche structurée, ▶ chrono lancé sur place (le même chrono que l'échauffement : lancerGC),
            ✎ modifier / ⧉ dupliquer (enseignant), exercices remplacés par une grille de cartes (jamais une liste déroulante).
   ⏱ Minuteurs : Mes minuteurs (enseignant, synchronisés : éléments x|chr|<id> du magasin ct.v1) et Modèles, éditeur en lignes
            (Préparer, Exercice, Repos, Rounds, Cycles, Repos entre les cycles, Récupération).
   Chargé AVANT le script de la page : les fonctions ne lisent S, $, h, WODS, lancerGC… qu'au moment de l'appel. */
(function () {
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const M2 = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const COLS = ["#3F8F14", "#2F6FDB", "#C8372D", "#E0A800", "#8A3FD1", "#E8701A", "#0F766E", "#14171C"];
const THC = { R: "#2f6fdb", M: "#8a3fd1", C: "#d93a3a" };

/* ======================= barre commune de la bibliothèque ======================= */
const NAV = [["biblio", "▦ Exercices"], ["mobiles", "🎯 Mobiles"], ["wods", "📚 WOD"], ["chrono", "⏱ Minuteurs"]];
function nav() { return `<div class="bb-nav">${NAV.map(([k, t]) => `<button class="${S.onglet === k ? "on" : ""}" data-onglet="${k}">${t}</button>`).join("")}</div>`; }

/* ======================= WOD → chrono (le même que l'échauffement) ======================= */
const nomEx = id => { const e = exParId(id); return e ? (e.fr || e.en) : ""; };
const unite = (e, q) => !q ? "" : e && e.mesure === "temps" ? q + " s" : e && e.mesure === "distance" ? q + " A/R" : "× " + q;
function parW(w) { const F = FORMATS[w.format], p = {}; (F ? F.p : []).forEach(([k, , d]) => { p[k] = w.params && w.params[k] != null ? +w.params[k] : d; }); return p; }
function echW(w) { const s = String(w.ech || "21-15-9"); return s; }
function chronoWod(w) {
  const p = parW(w), it = (w.items || []).filter(([id]) => exParId(id)), col = THC[w.theme] || "#3F8F14";
  const lig = ([id, , q]) => (nomEx(id) + " " + unite(exParId(id), q)).trim();
  const base = { nom: w.nom, col, wod: w.id };
  switch (w.format) {
    case "intervalles": return Object.assign(base, { type: "int", travail: +p.travail, repos: +p.repos, stations: Math.max(1, it.length), tours: +p.tours, recupTour: 0, ex: it.map(([id]) => nomEx(id)) });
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

/* ======================= 📚 WOD : liste ======================= */
const wodsVis = () => WODS.filter(w => CTP.wodOn(w) && CTP.fmtOn(w.format) && (S.prof || !w.adapt));
const dureeW = w => { try { const c = chronoWod(w); if (c.type === "seq" && (c.etapes || []).some(e => e.man)) return "libre"; const t = gcTot(c); return t ? M2(t) : "--:--"; } catch (e) { return ""; } };
const formeTxt = w => { const F = FORMATS[w.format], p = parW(w); if (!F) return "";
  const d = { circuit: `${p.tours} tours`, emom: `${p.minutes} min`, e2mom: `${p.minutes} min`, amrap: `${p.minutes} min`, fortime: `${p.tours} tours · cap ${p.cap} min`,
    intervalles: `${p.travail}/${p.repos} · ${p.tours} tours`, echelle: `${echW(w)} · cap ${p.cap} min`, montante: `${p.minutes} min`, deathby: `${p.minutes} min max` }[w.format] || "";
  return F.nom + (d ? " · " + d : ""); };
function carteW(w) {
  const c = THC[w.theme] || "#4D7C0F", ex = (w.items || []).map(([id]) => nomEx(id)).filter(Boolean);
  return `<div class="bb-c" style="--c:${c}"><button class="bb-go" data-bw="${esc(w.id)}"><span class="bb-l1"><span class="bb-d">${dureeW(w)}</span><span class="bb-n">${esc(w.nom)}</span>${w.mod ? `<span class="bb-tag">modifié</span>` : w.perso ? `<span class="bb-tag">à moi</span>` : ""}${w.test ? `<span class="bb-tag">test</span>` : ""}${w.duo ? `<span class="bb-tag">à 2</span>` : ""}</span>
    <small>${esc(formeTxt(w))} · ${esc(ex.slice(0, 4).join(", "))}${ex.length > 4 ? "…" : ""}</small></button>
    <button class="bb-run" data-bwgo="${esc(w.id)}" aria-label="Lancer le chrono">▶</button></div>`;
}
function vueWods() {
  const f = S.filtreW || (S.filtreW = { mat: "", theme: "" });
  const L = wodsVis().filter(w => (!f.mat || (w.mat || []).includes(f.mat)) && (!f.theme || w.theme === f.theme) && (!f.genre || !!w[f.genre]));
  const seg = (cle, val, txt) => `<button class="${f[cle] === val ? "on" : ""}" data-fw="${cle}" data-val="${val}">${txt}</button>`;
  const groupes = Object.keys(THEMES).filter(k => !f.theme || f.theme === k).map(k => { const G = L.filter(w => w.theme === k); return G.length ? `<h3 class="bb-h" style="--c:${THC[k]}">${esc(THEMES[k].nom)} <small>${G.length} WOD</small></h3>${G.map(carteW).join("")}` : ""; }).join("");
  $("#vue").innerHTML = nav() + `<div class="bb-head"><h2>📚 WOD</h2>${S.prof ? `<button class="btn clair petit" data-bwnew="1">＋ Nouveau WOD</button>` : ""}</div>
    <p class="petit doux" style="margin:0 0 8px">Touche un WOD pour tout voir ; ▶ lance son chrono ici, sans quitter la bibliothèque.</p>
    <div class="bb-segs"><div class="bb-seg">${seg("theme", "R", "Renforcement")}${seg("theme", "M", "Mental")}${seg("theme", "C", "Cardio")}</div>
    <div class="bb-seg">${Object.entries(MATERIELS).map(([k, t]) => seg("mat", k, t)).join("")}</div>
    <div class="bb-seg">${seg("genre", "duo", "À 2")}${seg("genre", "ext", "Extérieur")}${seg("genre", "test", "WOD test")}${S.prof ? seg("genre", "adapt", "Adapté") : ""}${S.prof ? seg("genre", "mod", "Modifiés") + seg("genre", "perso", "À moi") : ""}</div></div>
    ${groupes || `<p class="doux">Aucun WOD avec ces filtres.</p>`}`;
}

/* ======================= 📚 WOD : fiche ======================= */
let FW = null;
function ficheWod(id) {
  const w = WODS.find(x => x.id === id); if (!w) return; FW = id;
  const T = THEMES[w.theme] || {}, F = FORMATS[w.format] || { p: [] }, p = parW(w), c = THC[w.theme] || "#4D7C0F", ch = chronoWod(w);
  const it = (w.items || []).filter(([x]) => exParId(x));
  const lignes = it.map(([x, niv, q, o], i) => { const e = exParId(x), N = (e.niveaux || [])[Math.max(0, Math.min((e.niveaux || []).length, niv) - 1)] || {};
    return `<tr><td class="bb-i">${i + 1}</td><td><button class="bb-lk" data-fiche="${esc(x)}" data-n="${niv}">${esc(e.fr || e.en)}</button><div class="petit doux">${esc(e.en)}</div></td>
      <td><b>N${niv}</b> <span class="petit">${esc(N.nom || "")}</span></td><td class="bb-q">${esc(unite(e, q) || "—")}${o && o.fixe ? " <small>fixe</small>" : ""}${o && o.g ? ` <small>minute ${o.g}</small>` : ""}</td></tr>`; }).join("");
  const mats = (w.mat || []).map(m => MATERIELS[m] || m).join(", ") || "Poids du corps";
  $("#calque").innerHTML = `<div class="voile" data-act="fermer-fond"><div class="feuille bb-f">
    <div class="tete" style="border-top:6px solid ${c}"><div class="t"><div class="en">${esc(w.nom)}</div><div class="doux">${esc(formeTxt(w))} · ${dureeW(w)}</div></div><button class="fermer" data-act="fermer">✕</button></div>
    <div class="corps">
      <div class="bb-kv">
        <div><span>Mobile</span><b style="color:${c}">${esc(T.nom || "")}</b><small>${esc(T.accroche || "")}</small></div>
        <div><span>Forme</span><b>${esc(F.nom || "")}</b><small>${esc(F.fr || "")}</small></div>
        <div><span>Zone FC</span><b>${esc(T.fc || "")}</b><small>${typeof FCT !== "undefined" && FCT.age ? esc(zoneTxt(w.theme)) : esc(T.indic || "")}</small></div>
        <div><span>Durée</span><b>${dureeW(w)}</b><small>${ch.type === "seq" ? "travail à ton rythme, récupérations au chrono" : ch.type === "fortime" ? "le plus vite possible" : "au chrono"}</small></div>
      </div>
      <section class="bloc"><div class="bloc-t">Réglages</div><div class="bb-kv">${F.p.map(([k, l]) => `<div><span>${esc(l)}</span><b>${esc(p[k])}</b></div>`).join("")}${w.ech ? `<div><span>Échelle</span><b>${esc(w.ech)}</b></div>` : ""}${w.duo ? `<div><span>À 2</span><b>${esc((CTP.DUO || {})[w.duo] || w.duo)}</b></div>` : ""}</div></section>
      <section class="bloc"><div class="bloc-t">Exercices <small>${it.length}</small></div><div style="overflow-x:auto"><table class="bb-t" data-eps-nosort data-eps-nofreeze><thead><tr><th></th><th>Exercice</th><th>Niveau</th><th>Quantité</th></tr></thead><tbody>${lignes}</tbody></table></div></section>
      <section class="bloc"><div class="bloc-t">À savoir</div><div class="bb-kv"><div><span>Matériel</span><b>${esc(mats)}</b></div>${w.test ? `<div><span>WOD test</span><b>à refaire en fin de séquence</b></div>` : ""}${w.ext ? `<div><span>Lieu</span><b>en extérieur</b></div>` : ""}${w.adapt ? `<div><span>Adapté</span><b>masqué aux élèves</b></div>` : ""}</div>
        ${w.note ? `<p class="petit" style="margin:8px 0 0">${esc(w.note)}</p>` : ""}${w.origine && S.prof ? `<p class="petit doux" style="margin:6px 0 0">Origine : ${esc(w.origine)}</p>` : ""}</section>
      ${S.prof ? `<div class="bb-seg bb-acts"><button data-bwed="${esc(w.id)}">✎ Modifier</button><button data-bwdup="${esc(w.id)}">⧉ Dupliquer</button>${w.mod ? `<button data-bwori="${esc(w.id)}">↺ Version d'origine</button>` : ""}${w.perso ? `<button data-bwdel="${esc(w.id)}">🗑 Supprimer</button>` : ""}</div>` : ""}
    </div></div></div>
    <div class="barre-action"><div class="in">
      <button class="btn ct" data-bwgo="${esc(w.id)}">▶ Lancer le chrono · ${dureeW(w)}</button>
      ${S.prof || (typeof aClasse === "function" && aClasse()) ? `<button class="btn clair" data-prendrew="${esc(w.id)}">${S.prof ? "Mettre dans le WOD" : "Faire avec le comptage"}</button>` : ""}
    </div></div>`;
}
function lancerWod(id) { const w = WODS.find(x => x.id === id); if (!w) return; const c = chronoWod(w); if (!c.etapes && !(c.ex || []).length && w.format !== "fortime") return toast("Ce WOD n'a pas d'exercice"); lancerGC(c); }

/* ======================= ✎ éditeur de WOD (enseignant) ======================= */
let ED = null;
function editWod(id, dup) {
  const w = id ? WODS.find(x => x.id === id) : null;
  if (w) { ED = JSON.parse(JSON.stringify(w)); ["mod", "perso", "_o"].forEach(k => delete ED[k]); if (dup) { ED.id = "u" + Date.now().toString(36); ED.nom = w.nom + " (copie)"; delete ED.test; } }
  else ED = { id: "u" + Date.now().toString(36), nom: "", theme: "R", format: "circuit", params: {}, items: [], note: "", mat: ["PC"] };
  ED.params = Object.assign({}, parW(ED)); dessinerEd();
}
const formesOn = () => Object.keys(FORMATS).filter(k => CTP.fmtOn(k) || (ED && ED.format === k));
function dessinerEd() {
  const F = FORMATS[ED.format], it = ED.items, emom = ED.format === "emom" || ED.format === "e2mom";
  const rows = it.map(([x, niv, q, o], i) => { const e = exParId(x); if (!e) return "";
    const nN = Math.max(1, (e.niveaux || []).length), v = typeof vignetteEx === "function" ? vignetteEx(e) : "";
    return `<div class="bb-er"><span class="bb-i">${i + 1}</span>
      <button class="bb-ex" data-bwrep="${i}" title="Remplacer"><span class="bb-v" style="${v ? `background-image:url('${v}')` : ""}"></span><span><b>${esc(e.fr || e.en)}</b><small>⇄ toucher pour remplacer</small></span></button>
      <div class="bb-seg bb-niv">${Array.from({ length: nN }, (_, k) => `<button class="${niv === k + 1 ? "on" : ""}" data-bwniv="${i}:${k + 1}">N${k + 1}</button>`).join("")}</div>
      <label class="bb-qt">${e.mesure === "temps" ? "Durée (s)" : e.mesure === "distance" ? "Allers-retours" : "Répétitions"}<span class="bb-qi"><input type="number" min="0" data-qte data-bwq="${i}" value="${+q || 0}"><span>${e.mesure === "temps" ? "s" : e.mesure === "distance" ? "A/R" : "rép."}</span></span></label>
      ${emom ? `<div class="bb-seg bb-g"><span>Minute</span>${["", 1, 2, 3].map(g => `<button class="${((o && o.g) || "") == g ? "on" : ""}" data-bwg="${i}:${g}">${g || "—"}</button>`).join("")}</div>` : ""}
      <div class="bb-seg bb-mv"><button data-bwup="${i}" ${i ? "" : "disabled"} aria-label="Monter">↑</button><button data-bwdn="${i}" ${i < it.length - 1 ? "" : "disabled"} aria-label="Descendre">↓</button><button data-bwrm="${i}" aria-label="Retirer">✕</button></div></div>`; }).join("");
  $("#calque").innerHTML = `<div class="voile"><div class="feuille bb-f">
    <div class="tete" style="border-top:6px solid ${THC[ED.theme]}"><div class="t"><div class="en">${WODS.some(w => w.id === ED.id) ? "✎ Modifier le WOD" : "＋ Nouveau WOD"}</div><div class="doux">${esc(ED.nom || "Sans nom")}</div></div><button class="fermer" data-bwedx="1">✕</button></div>
    <div class="corps" id="bbEd">
      <label class="champ">Nom du WOD</label><input type="text" id="bbNom" maxlength="40" value="${esc(ED.nom)}" placeholder="ex. Circuit 2nde">
      <label class="champ" style="margin-top:10px">Mobile</label><div class="bb-seg">${Object.entries(THEMES).map(([k, t]) => `<button class="${ED.theme === k ? "on" : ""}" data-bwth="${k}" style="--c:${THC[k]}">${esc(t.nom)}</button>`).join("")}</div>
      <label class="champ" style="margin-top:10px">Forme de travail</label><div class="bb-seg">${formesOn().map(k => `<button class="${ED.format === k ? "on" : ""}" data-bwfm="${k}">${esc(FORMATS[k].nom)}</button>`).join("")}</div>
      <div class="params" style="margin-top:10px">${F.p.map(([k, l]) => `<div><label>${esc(l)}</label><input type="number" min="0" data-bwp="${k}" value="${ED.params[k] != null ? ED.params[k] : ""}"></div>`).join("")}</div>
      ${ED.format === "echelle" ? `<label class="champ" style="margin-top:10px">Échelle</label><div class="bb-seg">${["21-15-9", "15-10-5", "10-8-6-4-2", "x1-x2-x3"].map(s => `<button class="${(ED.ech || "21-15-9") === s ? "on" : ""}" data-bwech="${s}">${s}</button>`).join("")}</div>` : ""}
      <div class="bb-head" style="margin-top:14px"><b>Exercices</b><small class="doux">${it.length}</small></div>
      <div class="bb-ers">${rows || `<p class="doux petit">Aucun exercice : ajoute-en un.</p>`}</div>
      <button class="btn contour plein" data-bwadd="1" style="margin-top:8px">＋ Ajouter un exercice</button>
      <label class="champ" style="margin-top:12px">Consigne, note</label><textarea id="bbNote" rows="3" placeholder="Ce qu'il faut savoir pour réaliser ce WOD">${esc(ED.note || "")}</textarea>
      <p class="petit doux" id="bbDur">Durée estimée : ${dureeW(edWod())}</p>
    </div></div></div>
    <div class="barre-action"><div class="in"><button class="btn clair" data-bwedx="1">Annuler</button><button class="btn ct" data-bwsave="1">✓ Enregistrer</button></div></div>`;
  const n = document.getElementById("bbNom"); if (n) n.oninput = () => { ED.nom = n.value; };
  const t = document.getElementById("bbNote"); if (t) t.oninput = () => { ED.note = t.value; };
  document.querySelectorAll("#bbEd [data-bwp]").forEach(el => el.addEventListener("change", () => { ED.params[el.dataset.bwp] = +String(el.value).replace(",", ".") || 0; majDur(); }));
  document.querySelectorAll("#bbEd [data-bwq]").forEach(el => el.addEventListener("change", () => { const i = +el.dataset.bwq; ED.items[i][2] = Math.max(0, Math.round(+String(el.value).replace(",", ".") || 0)); majDur(); }));
}
const edWod = () => Object.assign({}, ED, { items: ED.items.filter(([x]) => exParId(x)) });
const majDur = () => { const d = document.getElementById("bbDur"); if (d) d.textContent = "Durée estimée : " + dureeW(edWod()); };
function sauverEd() {
  const nom = String(ED.nom || "").trim(); if (!nom) return toast("Donne un nom au WOD");
  const items = ED.items.filter(([x]) => exParId(x)); if (!items.length) return toast("Ajoute au moins un exercice");
  const mats = [...new Set(items.map(([x]) => (exParId(x).materiel || "PC")))]; const mat = mats.filter(m => m !== "PC" || mats.length === 1);
  const o = Object.assign({}, ED, { nom, items: items.map(x => x.slice(0, 3).concat(x[3] && (x[3].g || x[3].fixe) ? [x[3]] : [])), mat: mat.length ? mat : ["PC"] });
  CTP.xPut("wod", o); CTP.perso(WODS); toast("WOD enregistré"); ED = null; vueWods(); ficheWod(o.id);
}

/* ======================= grille d'exercices (remplacer / ajouter, sans liste déroulante) ======================= */
let PK = null;
function choisirEx(titre, cb) { PK = { titre, cb, q: "", th: "", mat: "" }; dessinerPk(); }
function dessinerPk() {
  let el = document.getElementById("bbPick"); if (!el) { el = document.createElement("div"); el.id = "bbPick"; document.body.appendChild(el); }
  const q = (typeof norm === "function" ? norm : s => String(s).toLowerCase())(PK.q || "");
  const L = S.fiches.exercices.filter(e => (!PK.th || (e.themes || []).includes(PK.th)) && (!PK.mat || (e.materiel || "PC") === PK.mat) && (!q || (typeof norm === "function" ? norm : s => s.toLowerCase())((e.fr || "") + " " + (e.en || "")).includes(q)))
    .sort((a, b) => (a.fr || a.en).localeCompare(b.fr || b.en));
  const seg = (k, v, t) => `<button class="${PK[k] === v ? "on" : ""}" data-pkf="${k}:${v}">${t}</button>`;
  el.innerHTML = `<div class="bb-pk"><div class="bb-pkh"><b>${esc(PK.titre)}</b><button class="btn clair petit" data-pkx="1">✕ Fermer</button></div>
    <input type="search" id="bbPkQ" placeholder="Chercher un exercice…" value="${esc(PK.q)}" data-clavier>
    <div class="bb-seg">${seg("th", "", "Tous")}${seg("th", "R", "Renforcement")}${seg("th", "M", "Mental")}${seg("th", "C", "Cardio")}</div>
    <div class="bb-seg">${seg("mat", "", "Tout matériel")}${Object.entries(MATERIELS).map(([k, t]) => seg("mat", k, t)).join("")}</div>
    <div class="bb-pg">${L.map(e => { const v = typeof vignetteEx === "function" ? vignetteEx(e) : ""; return `<button data-pkex="${esc(e.id)}"><span class="bb-v" style="${v ? `background-image:url('${v}')` : ""}"></span><b>${esc(e.fr || e.en)}</b><small>${esc(e.en)} · ${(e.themes || []).join(" ")}</small></button>`; }).join("") || `<p class="doux">Aucun exercice.</p>`}</div></div>`;
  const i = document.getElementById("bbPkQ"); if (i) i.oninput = () => { PK.q = i.value; const p = i.selectionStart; dessinerPk(); const j = document.getElementById("bbPkQ"); j.focus(); try { j.setSelectionRange(p, p); } catch (e) {} };
}
function fermerPk() { const el = document.getElementById("bbPick"); if (el) el.innerHTML = ""; PK = null; }

/* ======================= ⏱ MINUTEURS ======================= */
const TYPES = { int: "Intervalles", emom: "EMOM", amrap: "AMRAP", fortime: "For Time", chrono: "Chronomètre", decompte: "Compte à rebours", seq: "Étapes" };
const M = (id, nom, desc, col, o) => Object.assign({ id: "m-" + id, nom, desc, col, prep: 10, modele: 1 }, o);
const MODELES = [
  ["HIIT et cardio", [
    M("tabata", "Tabata", "Le classique : 20 s / 10 s, 8 rounds.", "#2F6FDB", { type: "int", travail: 20, repos: 10, tours: 8, cycles: 1 }),
    M("i3030", "Intervalles 30/30", "30 s / 30 s, 10 rounds.", "#3F8F14", { type: "int", travail: 30, repos: 30, tours: 10, cycles: 1 }),
    M("i4020", "Intervalles 40/20", "40 s / 20 s, 10 rounds.", "#3F8F14", { type: "int", travail: 40, repos: 20, tours: 10, cycles: 1 }),
    M("hiitd", "HIIT débutant", "30 s / 30 s, 8 rounds et 2 cycles.", "#E0A800", { type: "int", travail: 30, repos: 30, tours: 8, cycles: 2, recupCycle: 60 }),
    M("hiita", "HIIT avancé", "45 s / 15 s, 10 rounds et 2 cycles.", "#C8372D", { type: "int", travail: 45, repos: 15, tours: 10, cycles: 2, recupCycle: 60 }),
    M("tab3", "Tabata × 3", "Trois Tabata, 1 min entre chaque.", "#8A3FD1", { type: "int", travail: 20, repos: 10, tours: 8, cycles: 3, recupCycle: 60 })]],
  ["Renforcement", [
    M("ct6", "Circuit · 6 ateliers", "40 s / 20 s, 6 ateliers, 2 tours.", "#3F8F14", { type: "int", travail: 40, repos: 20, stations: 6, tours: 2, recupTour: 60 }),
    M("ct8", "Circuit · 8 ateliers", "30 s / 30 s, 8 ateliers, 2 tours.", "#2F6FDB", { type: "int", travail: 30, repos: 30, stations: 8, tours: 2, recupTour: 90 }),
    M("rc", "Repos court", "1 minute entre les séries.", "#E8701A", { type: "decompte", duree: 60, phase: "rest", prep: 0 }),
    M("rs", "Repos standard", "1 min 30 pour le renforcement.", "#8A3FD1", { type: "decompte", duree: 90, phase: "rest", prep: 0 }),
    M("rl", "Repos long", "3 minutes avant de repartir.", "#E0A800", { type: "decompte", duree: 180, phase: "rest", prep: 0 })]],
  ["EMOM, AMRAP, For Time", [
    M("emom10", "EMOM 10", "Une série au début de chaque minute.", "#E0A800", { type: "emom", minutes: 10, every: 60 }),
    M("emom12", "EMOM 12", "Une série au début de chaque minute.", "#E0A800", { type: "emom", minutes: 12, every: 60 }),
    M("e2mom16", "E2MOM 16", "Une série toutes les 2 minutes.", "#E8701A", { type: "emom", minutes: 16, every: 120 }),
    M("amrap8", "AMRAP 8", "Le plus de tours possible en 8 min.", "#C8372D", { type: "amrap", minutes: 8 }),
    M("amrap12", "AMRAP 12", "Le plus de tours possible en 12 min.", "#C8372D", { type: "amrap", minutes: 12 }),
    M("amrap20", "AMRAP 20", "Le plus de tours possible en 20 min.", "#C8372D", { type: "amrap", minutes: 20 }),
    M("ft15", "For Time · cap 15", "Le plus vite possible, 15 min au plus.", "#2F6FDB", { type: "fortime", cap: 15 })]],
  ["Chronomètre", [
    M("chrono", "Chronomètre", "Sans limite de temps.", "#8A3FD1", { type: "chrono", prep: 3 })]]
];
const tousModeles = () => MODELES.flatMap(g => g[1]);
const mesMin = () => { try { return CTP.xItems("chr").map(x => x.o).filter(o => o && o.id && TYPES[o.type]); } catch (e) { return []; } };
const parIdM = id => mesMin().find(c => c.id === id) || tousModeles().find(c => c.id === id) || chauds().find(c => c.id === id);
function chauds() { /* échauffements et retours au calme guidés : lancés de la même façon */
  const L = []; try { [["ech", CTP.ECHAUF, "#E8701A"], ["cal", CTP.CALME, "#0F766E"]].forEach(([p, T, col]) => (T || []).forEach(o => { if (o.chrono && !CTP.isOff(p + ":" + o.id) && (S.prof || p === "cal" || o.eleve)) L.push(Object.assign({}, JSON.parse(JSON.stringify(o.chrono)), { id: "z-" + p + "-" + o.id, nom: o.nom, desc: o.texte, col, modele: 1, guide: 1 })); })); } catch (e) {}
  return L; }
const dureeC = c => { try { if (c.type === "chrono" || (c.type === "fortime" && !+c.cap)) return "∞"; return M2(gcTot(c)); } catch (e) { return ""; } };
function resumeC(c) {
  if (c.desc) return c.desc;
  if (c.type === "int") return `${c.travail} s / ${c.repos} s · ${c.tours} round${c.tours > 1 ? "s" : ""}${(c.stations || 1) > 1 ? ` · ${c.stations} ateliers` : ""}${(c.cycles || 1) > 1 ? ` · ${c.cycles} cycles` : ""}`;
  if (c.type === "emom") return `une série toutes les ${c.every === 60 ? "minutes" : c.every / 60 + " min"} · ${c.minutes} min`;
  if (c.type === "amrap") return `le plus de tours possible en ${c.minutes} min`;
  if (c.type === "fortime") return +c.cap ? `le plus vite possible, cap ${c.cap} min` : "le plus vite possible, sans limite";
  if (c.type === "decompte") return `compte à rebours de ${M2(c.duree)}`;
  if (c.type === "seq") return `${(c.etapes || []).length} étapes${c.tours > 1 ? ` · ${c.tours} tours` : ""}`;
  return "sans limite de temps"; }
let MN = { tab: "", open: "" };
function carteM(c, perso) {
  const o = MN.open === c.id;
  return `<div class="bb-c${o ? " ouvert" : ""}" style="--c:${c.col || "#3F8F14"}"><button class="bb-go" data-mgo="${esc(c.id)}"><span class="bb-l1"><span class="bb-d">${dureeC(c)}</span><span class="bb-n">${esc(c.nom)}</span></span><small>${esc(resumeC(c))}${(c.ex || []).length ? " · " + esc(c.ex.slice(0, 3).join(", ")) + (c.ex.length > 3 ? "…" : "") : ""}</small></button>
    ${S.prof ? `<button class="bb-run bb-mm" data-mmenu="${esc(c.id)}" aria-label="Plus">⋯</button>` : `<button class="bb-run" data-mgo="${esc(c.id)}" aria-label="Lancer">▶</button>`}</div>
    ${o ? `<div class="bb-seg bb-menu">${perso ? `<button data-med="${esc(c.id)}">✎ Modifier</button><button data-mdup="${esc(c.id)}">⧉ Dupliquer</button><button data-mdel="${esc(c.id)}">🗑 Supprimer</button>` : `<button data-mdup="${esc(c.id)}">⧉ Copier dans mes minuteurs</button>`}<button data-mgo="${esc(c.id)}">▶ Lancer</button></div>` : ""}`;
}
function vueMinuteurs() {
  migrerLS(); const mes = mesMin();
  if (!MN.tab) MN.tab = mes.length ? "mes" : "mod";
  const tabs = `<div class="bb-seg bb-tabs"><button class="${MN.tab === "mes" ? "on" : ""}" data-mtab="mes">★ Mes minuteurs <small>${mes.length}</small></button><button class="${MN.tab === "mod" ? "on" : ""}" data-mtab="mod">Modèles</button><button class="${MN.tab === "ech" ? "on" : ""}" data-mtab="ech">Échauffement · calme</button></div>`;
  let corps;
  if (MN.tab === "mes") corps = (mes.length ? mes.map(c => carteM(c, true)).join("") : `<p class="doux">${S.prof ? "Aucun minuteur pour l'instant : crée le tien ou copie un modèle." : "Ton enseignant n'a pas encore créé de minuteur."}</p>`);
  else if (MN.tab === "ech") { const Z = chauds(); corps = Z.length ? Z.map(c => carteM(c, false)).join("") : `<p class="doux">Aucun échauffement guidé.</p>`; }
  else corps = MODELES.map(([g, L]) => `<h3 class="bb-h">${esc(g)}</h3>${L.map(c => carteM(c, false)).join("")}`).join("");
  $("#vue").innerHTML = nav() + `<div class="bb-head"><h2>⏱ Minuteurs</h2>${S.prof ? `<button class="btn ct petit" data-mnew="1">＋ Nouveau minuteur</button>` : ""}</div>${tabs}${corps}`;
}
function migrerLS() { /* anciens « Mes chronos » (localStorage de la tablette) → minuteurs synchronisés, une fois */
  if (!S.prof) return; try { if (LS.get("chrMig", false)) return; const A = LS.get("chronos", []); (Array.isArray(A) ? A : []).forEach((c, i) => { if (c && c.type) CTP.xPut("chr", Object.assign({}, c, { id: "c" + Date.now().toString(36) + i, col: "#3F8F14" })); }); LS.set("chrMig", true); } catch (e) {} }

/* ---------- éditeur de minuteur (lignes à la façon d'une appli de chrono) ---------- */
let ME = null;
const ROWS = {
  int: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["travail", "Exercice", "faire l'exercice pendant", "work", "s"], ["repos", "Repos", "se reposer pendant", "rest", "s"],
        ["stations", "Ateliers", "exercices différents dans un round (1 = le même)", "num", "tours"], ["tours", "Rounds", "un round = exercice + repos", "rd", "tours"], ["cycles", "Cycles", "un cycle = tous les rounds", "cy", "tours"],
        ["recupCycle", "Repos entre les cycles", "récupération entre deux cycles", "cyc", "s"], ["recupTour", "Repos entre les rounds", "si les ateliers tournent (0 = repos normal)", "cyc", "s"], ["recupFin", "Récupération", "retour au calme après l'entraînement", "recup", "s"]],
  emom: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["minutes", "Durée", "durée totale", "work", "min"], ["every", "Une série toutes les", "60 = EMOM, 120 = E2MOM", "rd", "s"], ["recupFin", "Récupération", "après l'entraînement", "recup", "s"]],
  amrap: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["minutes", "Durée", "le plus de tours possible pendant", "work", "min"], ["recupFin", "Récupération", "après l'entraînement", "recup", "s"]],
  fortime: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["cap", "Time cap", "temps maximum (0 = sans limite)", "work", "min"], ["recupFin", "Récupération", "après l'entraînement", "recup", "s"]],
  chrono: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"]],
  decompte: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["duree", "Durée", "le temps à décompter", "rest", "s"]],
  seq: [["prep", "Préparer", "compte à rebours avant de commencer", "pret", "s"], ["tours", "Tours", "les étapes se répètent", "rd", "tours"], ["recupTour", "Repos entre les tours", "récupération entre deux tours", "cyc", "s"], ["recupFin", "Récupération", "après l'entraînement", "recup", "s"]]
};
const PC = { pret: "#F2D21B", work: "#3F8F14", rest: "#C8372D", cyc: "#2F6FDB", recup: "#2F6FDB", rd: "#2F6FDB", cy: "#F2D21B", num: "#8B9099" };
const DEF = { prep: 10, travail: 20, repos: 10, stations: 1, tours: 8, cycles: 1, recupCycle: 30, recupTour: 0, recupFin: 0, minutes: 12, every: 60, cap: 15, duree: 60 };
function editMin(id, dup) {
  const c = id ? parIdM(id) : null;
  ME = c ? JSON.parse(JSON.stringify(c)) : { nom: "", desc: "", col: "#3F8F14", type: "int", ex: [] };
  if (!c || dup || c.modele) { ME.id = "c" + Date.now().toString(36); if (c) ME.nom = c.nom + (dup || c.modele ? " (copie)" : ""); delete ME.modele; delete ME.guide; }
  Object.keys(DEF).forEach(k => { if (ME[k] == null) ME[k] = DEF[k]; }); ME.ex = ME.ex || []; ME.etapes = ME.etapes || [{ ex: "", travail: 30, repos: 10 }];
  dessinerMe();
}
function dessinerMe() {
  const R = ROWS[ME.type] || [];
  const row = ([k, t, s, pc, u]) => `<label class="bb-mr"><i style="background:${PC[pc]}"></i><span><b>${esc(t)}</b><small>${esc(s)}</small><span class="bb-vh">(${u})${u === "tours" ? " tours" : ""}</span></span><input type="number" min="0" data-mf="${k}" value="${ME[k]}"><em>${u === "tours" ? "" : u}</em>${u === "s" && +ME[k] >= 60 ? `<small class="bb-mm2">${M2(ME[k])}</small>` : ""}</label>`;
  const etapes = ME.type === "seq" ? `<div class="bb-head" style="margin-top:12px"><b>Étapes</b></div>${ME.etapes.map((e, i) => `<div class="bb-er"><span class="bb-i">${i + 1}</span>
      <button class="bb-ex" data-mset="${i}"><span><b>${esc(e.ex || "Choisir l'exercice")}</b><small>⇄ toucher pour choisir</small></span></button>
      <label class="bb-qt">Travail (s)<span class="bb-qi"><input type="number" min="0" data-mse="${i}|travail" value="${+e.travail || 0}"><span>s</span></span></label>
      <label class="bb-qt">Repos (s)<span class="bb-qi"><input type="number" min="0" data-mse="${i}|repos" value="${+e.repos || 0}"><span>s</span></span></label>
      <div class="bb-seg bb-mv"><button data-msup="${i}" ${i ? "" : "disabled"}>↑</button><button data-msrm="${i}">✕</button></div></div>`).join("")}<button class="btn contour plein" data-msadd="1" style="margin-top:6px">＋ Étape</button>` : "";
  const exs = ME.type === "seq" || ME.type === "decompte" ? "" : `<div class="bb-head" style="margin-top:12px"><b>Exercices affichés</b><small class="doux">facultatif, dans l'ordre : un par round ou par atelier</small></div>
    <div class="bb-chips">${ME.ex.map((x, i) => `<span>${esc(x)}<button data-mexrm="${i}" aria-label="Retirer">✕</button></span>`).join("")}<button class="btn clair petit" data-mexadd="1">＋ Exercice</button></div>`;
  $("#calque").innerHTML = `<div class="voile"><div class="feuille bb-f">
    <div class="tete" style="border-top:6px solid ${ME.col}"><div class="t"><div class="en">${mesMin().some(c => c.id === ME.id) ? "✎ Modifier le minuteur" : "＋ Nouveau minuteur"}</div><div class="doux" id="bbMeD">${esc(resumeC(Object.assign({}, ME, { desc: "" })))} · ${dureeC(ME)}</div></div><button class="fermer" data-mex="1">✕</button></div>
    <div class="corps" id="bbMe">
      <label class="champ">Nom</label><input type="text" id="bbMnom" maxlength="32" value="${esc(ME.nom)}" placeholder="ex. Tabata 2nde">
      <label class="champ" style="margin-top:8px">Description <span class="doux">(facultatif)</span></label><input type="text" id="bbMdesc" maxlength="80" value="${esc(ME.desc || "")}" placeholder="ex. Minuteur classique 20/10">
      <label class="champ" style="margin-top:8px">Couleur</label><div class="bb-cols">${COLS.map(c => `<button class="${ME.col === c ? "on" : ""}" style="background:${c}" data-mcol="${c}" aria-label="Couleur"></button>`).join("")}</div>
      <label class="champ" style="margin-top:10px">Type</label><div class="bb-seg">${Object.entries(TYPES).map(([k, t]) => `<button class="${ME.type === k ? "on" : ""}" data-mtype="${k}">${t}</button>`).join("")}</div>
      <div class="bb-mrs">${R.map(row).join("")}</div>${etapes}${exs}
    </div></div></div>
    <div class="barre-action"><div class="in"><button class="btn clair" data-mex="1">Annuler</button><button class="btn contour" data-mtry="1">▶ Essayer</button><button class="btn ct" data-msave="1">✓ Enregistrer</button></div></div>`;
  const n = document.getElementById("bbMnom"); if (n) n.oninput = () => { ME.nom = n.value; };
  const d = document.getElementById("bbMdesc"); if (d) d.oninput = () => { ME.desc = d.value; };
  document.querySelectorAll("#bbMe [data-mf]").forEach(el => el.addEventListener("change", () => { ME[el.dataset.mf] = Math.max(0, Math.round(+String(el.value).replace(",", ".") || 0)); dessinerMe(); }));
  document.querySelectorAll("#bbMe [data-mse]").forEach(el => el.addEventListener("change", () => { const [i, k] = el.dataset.mse.split("|"); ME.etapes[+i][k] = Math.max(0, Math.round(+String(el.value).replace(",", ".") || 0)); majMe(); }));
}
const majMe = () => { const d = document.getElementById("bbMeD"); if (d) d.textContent = resumeC(Object.assign({}, ME, { desc: "" })) + " · " + dureeC(ME); };
function propreMe() { const c = Object.assign({}, ME); c.nom = String(c.nom || "").trim() || TYPES[c.type];
  ["travail", "tours", "cycles", "stations", "minutes", "every", "duree"].forEach(k => { if (c[k] != null) c[k] = Math.max(k === "every" ? 10 : 1, +c[k] || 0); });
  if (c.type === "seq") c.etapes = c.etapes.filter(e => +e.travail > 0); return c; }
function sauverMe() { const c = propreMe(); if (c.type === "seq" && !c.etapes.length) return toast("Ajoute au moins une étape avec un temps de travail");
  CTP.xPut("chr", c); ME = null; MN.tab = "mes"; MN.open = ""; fermer(); toast("Minuteur enregistré"); vueMinuteurs(); }

/* ---------- minuteurs dans la page Échauffements ---------- */
function hubMinuteurs() { const L = mesMin(); return `<div class="bloc"><div class="bloc-t">⏱ Mes minuteurs<small>${L.length}</small></div>${L.slice(0, 6).map(c => carteM(c, false)).join("") || `<p class="petit doux" style="margin:0">Aucun minuteur à toi pour l'instant.</p>`}
  <button class="btn clair petit" data-onglet="chrono" style="margin-top:8px">Tous les minuteurs et modèles</button></div>`; }

/* ======================= clics ======================= */
document.addEventListener("click", ev => {
  const b = ev.target.closest("button,[data-mgo]"); if (!b) return; const d = b.dataset;
  const stop = () => { ev.stopPropagation(); ev.preventDefault(); };
  if (d.pkx) { stop(); return fermerPk(); }
  if (d.pkf && PK) { stop(); const [k, v] = d.pkf.split(":"); PK[k] = v; return dessinerPk(); }
  if (d.pkex && PK) { stop(); const cb = PK.cb; fermerPk(); return cb(d.pkex); }
  if (d.bw) { stop(); return ficheWod(d.bw); }
  if (d.bwgo) { stop(); return lancerWod(d.bwgo); }
  if (d.bwnew) { stop(); return editWod(null); }
  if (d.bwed) { stop(); return editWod(d.bwed); }
  if (d.bwdup) { stop(); return editWod(d.bwdup, true); }
  if (d.bwori) { stop(); const w = WODS.find(x => x.id === d.bwori);
    return Promise.resolve(window.epsConfirm ? epsConfirm("Revenir à la version d'origine de « " + (w ? w.nom : "") + " » ? Tes modifications seront effacées.", { titre: "Version d'origine", oui: "↺ Revenir" }) : confirm("Revenir à la version d'origine ?")).then(ok => { if (!ok) return; CTP.xDel("wod", d.bwori, w && w.nom); CTP.perso(WODS); fermer(); vueWods(); ficheWod(d.bwori); }); }
  if (d.bwdel) { stop(); const w = WODS.find(x => x.id === d.bwdel);
    return Promise.resolve(window.epsConfirm ? epsConfirm("Supprimer le WOD « " + (w ? w.nom : "") + " » ?", { titre: "Supprimer", oui: "🗑 Supprimer" }) : confirm("Supprimer ce WOD ?")).then(ok => { if (!ok) return; CTP.xDel("wod", d.bwdel, w && w.nom); CTP.perso(WODS); fermer(); vueWods(); }); }
  if (d.bwedx) { stop(); const id = ED && ED.id; ED = null; fermer(); if (id && WODS.some(w => w.id === id)) ficheWod(id); return; }
  if (d.bwsave && ED) { stop(); return sauverEd(); }
  if (ED) {
    if (d.bwth) { stop(); ED.theme = d.bwth; return dessinerEd(); }
    if (d.bwfm) { stop(); ED.format = d.bwfm; ED.params = parW(Object.assign({}, ED, { params: {} })); return dessinerEd(); }
    if (d.bwech) { stop(); ED.ech = d.bwech; return dessinerEd(); }
    if (d.bwniv) { stop(); const [i, n] = d.bwniv.split(":").map(Number); ED.items[i][1] = n; const e = exParId(ED.items[i][0]); const q = CTP.repQte ? CTP.repQte(e, n) : null; if (q) ED.items[i][2] = q; return dessinerEd(); }
    if (d.bwg != null && d.bwg !== undefined && b.hasAttribute("data-bwg")) { stop(); const [i, g] = d.bwg.split(":"); const o = Object.assign({}, ED.items[+i][3] || {}); if (g) o.g = +g; else delete o.g; ED.items[+i][3] = o; return dessinerEd(); }
    if (d.bwup) { stop(); const i = +d.bwup; [ED.items[i - 1], ED.items[i]] = [ED.items[i], ED.items[i - 1]]; return dessinerEd(); }
    if (d.bwdn) { stop(); const i = +d.bwdn; [ED.items[i + 1], ED.items[i]] = [ED.items[i], ED.items[i + 1]]; return dessinerEd(); }
    if (d.bwrm) { stop(); ED.items.splice(+d.bwrm, 1); return dessinerEd(); }
    if (d.bwrep) { stop(); const i = +d.bwrep; return choisirEx("Remplacer « " + nomEx(ED.items[i][0]) + " »", id => { const e = exParId(id), niv = Math.min(ED.items[i][1] || 2, (e.niveaux || []).length || 3); ED.items[i] = [id, niv, (CTP.repQte && CTP.repQte(e, niv)) || ED.items[i][2] || e.qte || 10].concat(ED.items[i][3] ? [ED.items[i][3]] : []); dessinerEd(); }); }
    if (d.bwadd) { stop(); return choisirEx("Ajouter un exercice", id => { const e = exParId(id), niv = Math.min(2, (e.niveaux || []).length || 2); ED.items.push([id, niv, (CTP.repQte && CTP.repQte(e, niv)) || e.qte || 10]); dessinerEd(); }); }
  }
  if (d.mtab) { stop(); MN.tab = d.mtab; MN.open = ""; return vueMinuteurs(); }
  if (d.mmenu) { stop(); MN.open = MN.open === d.mmenu ? "" : d.mmenu; return vueMinuteurs(); }
  if (d.mgo) { stop(); const c = parIdM(d.mgo); if (c) lancerGC(JSON.parse(JSON.stringify(c))); return; }
  if (d.mnew) { stop(); return editMin(null); }
  if (d.med) { stop(); return editMin(d.med); }
  if (d.mdup) { stop(); return editMin(d.mdup, true); }
  if (d.mdel) { stop(); const c = parIdM(d.mdel);
    return Promise.resolve(window.epsConfirm ? epsConfirm("Supprimer le minuteur « " + (c ? c.nom : "") + " » ?", { titre: "Supprimer", oui: "🗑 Supprimer" }) : confirm("Supprimer ce minuteur ?")).then(ok => { if (!ok) return; CTP.xDel("chr", d.mdel, c && c.nom); MN.open = ""; vueMinuteurs(); }); }
  if (ME) {
    if (d.mex) { stop(); ME = null; return fermer(); }
    if (d.msave) { stop(); return sauverMe(); }
    if (d.mtry) { stop(); const c = propreMe(), back = JSON.parse(JSON.stringify(ME)); lancerGC(c); window.__bbRetour = () => { ME = back; dessinerMe(); }; return; }
    if (d.mcol) { stop(); ME.col = d.mcol; return dessinerMe(); }
    if (d.mtype) { stop(); ME.type = d.mtype; return dessinerMe(); }
    if (d.mexadd) { stop(); return choisirEx("Exercice à afficher", id => { ME.ex.push(nomEx(id)); dessinerMe(); }); }
    if (d.mexrm) { stop(); ME.ex.splice(+d.mexrm, 1); return dessinerMe(); }
    if (d.msadd) { stop(); ME.etapes.push({ ex: "", travail: 30, repos: 10 }); return dessinerMe(); }
    if (d.msrm) { stop(); ME.etapes.splice(+d.msrm, 1); return dessinerMe(); }
    if (d.msup) { stop(); const i = +d.msup; [ME.etapes[i - 1], ME.etapes[i]] = [ME.etapes[i], ME.etapes[i - 1]]; return dessinerMe(); }
    if (d.mset) { stop(); const i = +d.mset; return choisirEx("Exercice de l'étape " + (i + 1), id => { ME.etapes[i].ex = nomEx(id); dessinerMe(); }); }
  }
}, true);

/* ======================= PASER : S = Sécurité (1/12/2026) =======================
   Ancien « S » (Symétrie) remplacé par les repères de sécurité de l'exercice (champ secu), seulement s'il n'a pas été modifié. */
const OLD_S = {"squat": "Genoux dans l'axe des pieds, poids réparti sur tout le pied.", "fente": "Alterner les jambes, même amplitude des deux côtés.", "pompe": "Coudes à 45° du corps, des deux côtés pareil.", "situp": "Monter droit, sans tourner.", "planche": "Poids réparti sur les deux bras.", "hollow": "Corps en forme de banane, symétrique.", "superman": "Lever les deux côtés à la même hauteur.", "pont": "Bassin horizontal, genoux écartés largeur de hanches.", "chaise": "Poids égal sur les deux pieds.", "ours": "Main et pied opposés avancent ensemble.", "shouldertap": "Alterner gauche/droite.", "chenille": "Avancer une main puis l'autre.", "russiantwist": "Même amplitude à gauche et à droite.", "jumpingjack": "Bras et jambes ensemble.", "grimpeur": "Alterner gauche/droite.", "burpee": "Pieds qui partent et reviennent ensemble.", "montees": "Alterner, bras opposés qui accompagnent.", "navette": "Changer de pied d'appui au demi-tour.", "patineur": "Même distance des deux côtés.", "saut": "Décollage et réception pieds joints.", "wallball": "Pousser avec les deux mains.", "slam": "Deux mains, ballon devant les pieds.", "mbclean": "Mains de chaque côté du ballon.", "chestpass": "Deux mains.", "corde": "Deux poignets qui tournent.", "cordecourse": "Alterner droite et gauche.", "doubleunder": "Deux poignets ensemble.", "kbdeadlift": "Deux mains sur la poignée.", "goblet": "Genoux dans l'axe des pieds.", "swing": "Deux mains.", "kbclean": "Changer de bras à chaque série.", "farmer": "Même charge des deux côtés (sauf niveau 3).", "gainagelat": "Même durée des deux côtés.", "birddog": "Alterner droite et gauche.", "donkey": "Même nombre de chaque côté.", "bicyclette": "Alterner droite et gauche.", "relevejambes": "Les deux jambes ensemble.", "mollets": "Poids réparti sur les deux pieds.", "hrpu": "Pousser des deux bras en même temps.", "pompedeclinee": "Coudes à 45° du corps.", "fentemarchee": "Un pas à droite, un pas à gauche.", "talonsfesses": "Alterner droite et gauche.", "sautgroupe": "Décollage et réception sur les deux pieds.", "fentebulgare": "Même nombre de chaque côté.", "echelle": "Départ pied droit puis pied gauche.", "boxjump": "Décollage et réception sur les deux pieds.", "dips": "Descendre droit, coudes vers l'arrière.", "tirageelas": "Tirer des deux côtés pareil.", "ecarteelas": "Les deux bras s'écartent en même temps.", "thruster": "Pousser des deux bras.", "pushpress": "Pousser des deux bras.", "twistmb": "Tourner autant à droite qu'à gauche."};
function migrerS(F) { let n = 0; (F.exercices || []).forEach(e => { if (e && e.paser && e.secu && OLD_S[e.id] && e.paser.S === OLD_S[e.id]) { e.paser.S = e.secu; n++; } }); return n; }

window.BIB = { nav, vueWods, ficheWod, lancerWod, chronoWod, editWod, vueMinuteurs, hubMinuteurs, migrerS, MODELES, parIdM, TYPES };
})();
