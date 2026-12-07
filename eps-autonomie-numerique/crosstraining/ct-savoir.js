/* Cross-training · 📖 Connaissances, affiches à imprimer et WOD généré (07/12/2026, demandes de l'enseignant)
   - Connaissances (mode enseignant) : Mobiles · PASER · Formes de travail · Fréquence cardiaque · Lexique, un seul endroit, sans passer par Exercices.
   - Affiches : SAV.imprimer(sorte) fabrique une vraie page (jamais l'écran), A3 paysage par défaut, toujours sur UNE feuille : la taille du texte
     est cherchée pour remplir la feuille sans en sortir. Tout nouveau contenu imprimable passe par DOCS, jamais par window.print() de l'appli.
   - SAV.generer(leçon) : WOD proposé pour le thème et la forme choisis (exercices du thème seulement).
   Chargé avant le script de la page : S, THEMES, FORMATS… ne sont lus qu'au moment de l'appel. */
(function () {
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PAGES = [["mobiles", "🎯 Mobiles"], ["paser", "🔍 PASER"], ["formes", "⏱ Formes de travail"], ["fc", "❤️ Fréquence cardiaque"], ["lexique", "📖 Lexique et règles"]];
const COL = { R: "#1F63C9", M: "#7A33B8", C: "#C62E26" };
const FORME = {
  circuit: ["Je passe d'un atelier à l'autre à mon rythme, avec une récupération entre les exercices.", "Répétitions justes"],
  emom: ["Au début de chaque minute, je fais mes répétitions. Le temps qui reste est mon repos.", "Minutes réussies"],
  e2mom: ["Toutes les 2 minutes, je fais ma série. Le temps qui reste est mon repos.", "Blocs réussis"],
  amrap: ["Je fais le plus de tours possible dans le temps donné, à une allure que je peux tenir.", "Tours et répétitions"],
  fortime: ["Je termine tous les tours le plus vite possible, avant le temps limite (time cap).", "Temps"],
  intervalles: ["Je travaille puis je récupère, au signal : 30/30, 40/20, Tabata 20/10.", "Répétitions justes"],
  echelle: ["Les répétitions changent à chaque tour, par exemple 21, puis 15, puis 9.", "Temps"],
  montante: ["J'ajoute des répétitions à chaque tour.", "Paliers terminés"],
  deathby: ["J'ajoute des répétitions chaque minute, jusqu'à ne plus finir dans la minute.", "Minutes réussies"] };
const formesOn = () => Object.keys(FORMATS).filter(f => CTP.fmtOn(f));
const themesDe = f => Object.keys(THEMES).filter(k => THEMES[k].formats.includes(f));
const regl = f => FORMATS[f].p.map(([, l, v]) => l.replace(/ \((s|min|tours)\)/, "") + " : " + v + (/\((s|min)\)/.exec(l) ? " " + /\((s|min)\)/.exec(l)[1] : "")).join(" · ");

/* ---------- pages Connaissances ---------- */
const tete = (t, af) => BIB.nav() + `<div class="mo-h"><h2 style="margin:0 0 8px">${t}</h2>${af ? `<button class="btn clair petit" data-act="moPrint" data-af="${af}">🖨 Affiche à imprimer</button>` : ""}</div>`;
function vueFormes() {
  $("#vue").innerHTML = tete("⏱ Formes de travail", "formes") + Object.keys(THEMES).map(k => { const T = THEMES[k], L = formesDe(k);
    return `<section class="bloc" style="border-left:6px solid var(--${k})"><div class="mo-t"><b class="m" style="background:var(--${k}-c);color:var(--${k})">${esc(T.nom)}</b><b>${esc(T.fc)}</b></div>
      <div class="bb-tw"><table class="bb-t" data-eps-nosort data-eps-nofreeze><thead><tr><th>Forme</th><th>Ce que je fais</th><th>Réglages de départ</th></tr></thead><tbody>${L.map(f => `<tr><td><b>${esc(FORMATS[f].nom)}</b><div class="bb-doux">${esc(FORMATS[f].fr)}</div></td><td>${esc((FORME[f] || [""])[0])}</td><td class="bb-doux">${esc(regl(f))}</td></tr>`).join("")}</tbody></table></div></section>`; }).join("") +
    `<p class="petit doux">Les formes de chaque thème se modifient dans Réglages → Paramètres → Thèmes et formes de travail.</p>`;
}
function vueLexique() { S.hub = "savoir"; CTP.vueHub(); const v = $("#vue"), t = v.querySelector("h2"); while (v.firstChild && v.firstChild !== t) v.firstChild.remove(); if (t) t.remove(); v.insertAdjacentHTML("afterbegin", tete("📖 Lexique et règles", "lexique")); }

/* ---------- WOD généré pour un thème et une forme ---------- */
const mel = A => { const a = A.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function generer(l0) {
  const th = l0.theme, f = THEMES[th].formats.includes(l0.format) || !formesDe(th).length ? l0.format : formesDe(th)[0], ex0 = CTP.EXIGEANT || [], dur = id => Array.isArray(ex0) ? ex0.includes(id) : !!(ex0.has ? ex0.has(id) : ex0[id]);
  const repSeul = ["echelle", "montante", "deathby"].includes(f), n = { circuit: 6, intervalles: 4, emom: 4, e2mom: 4, amrap: 4, fortime: 4, echelle: 2, montante: 3, deathby: 1 }[f] || 4;
  let P = S.fiches.exercices.filter(e => visibleEleve(e) && (e.themes || []).includes(th) && (e.materiel || "PC") === "PC" && (e.niveaux || []).length && (!repSeul || e.mesure === "reps"));
  const sage = P.filter(e => !dur(e.id)); if (sage.length >= n) P = sage;
  const zone = e => zonesDe(e)[0] || "", R = [], pris = new Set(); P = mel(P);
  const prend = e => { if (e && !pris.has(e.id)) { pris.add(e.id); R.push(e); } };
  if (th === "C") P.filter(e => e.famille === "M").slice(0, Math.ceil(n / 2)).forEach(prend); /* cardio : au moins la moitié d'exercices métaboliques */
  ["Jambes", "Haut du corps", "Tronc"].forEach(z => { if (R.length < n && !R.some(e => zone(e) === z)) prend(P.find(e => zone(e) === z && !pris.has(e.id))); });
  P.forEach(e => { if (R.length < n) prend(e); });
  /* ordre : jamais deux fois la même zone de suite quand c'est possible */
  const O = [], reste = R.slice(); while (reste.length) { const i = O.length ? reste.findIndex(e => zone(e) !== zone(O[O.length - 1])) : 0; O.push(reste.splice(i < 0 ? 0 : i, 1)[0]); }
  const q = e => { const b = +CTP.repQte(e, 2) || +e.qte || 10; if (e.mesure !== "reps") return b; if (f === "deathby" || f === "montante") return 3; if (f === "echelle") return 1; if (f === "emom") return th === "R" ? 12 : Math.min(12, Math.max(6, b)); return th === "R" ? Math.min(15, Math.max(12, b)) : b; };
  return Object.assign(nouvelleLecon(), { theme: th, format: f, params: f === l0.format ? Object.assign({}, l0.params) : {}, gen: 1, titre: l0.titre && !l0.gen && !l0.test ? l0.titre : THEMES[th].nom + " · " + FORMATS[f].nom, items: O.map(e => ({ exId: e.id, niv: Math.min(2, e.niveaux.length), qte: q(e) })) }, f === "echelle" ? { ech: /^x/i.test(l0.ech || "") ? "21-15-9" : l0.ech || "21-15-9" } : {});
}
/* WOD déjà enregistrés pour ce thème et cette forme (bibliothèque : documents de l'enseignant, WOD à lui) */
function wodsDuTheme(l) { const L = WODS.filter(w => w.theme === l.theme && w.format === l.format && CTP.wodOn(w) && !w.adapt); return L.length ? `<label class="champ">WOD enregistrés en ${esc(THEMES[l.theme].nom)} · ${esc(FORMATS[l.format].nom)}</label><div class="mo-ex" style="margin-bottom:12px">${L.map(w => `<button data-prendrew="${esc(w.id)}">${esc(w.nom)}</button>`).join("")}</div>` : ""; }

/* ---------- affiches ---------- */
/* ressenti de l'effort sur 10 selon le % de FC max : table ACSM reprise dans PMC11222904 (57-63 % : 3-4 ; 64-76 % : 5-6 ; 77-95 % : 7-8, plus de phrases complètes ; 96 % et plus : 9 et plus).
   Muscles : pas de note sur 10 (aucune correspondance publiée avec la FC), seulement des mots. Indicateurs : protocole CCF AFLP3 (FC, ressenti respiratoire et musculaire). */
const RES = {
  R: { s: [4, 5, "Je peux parler en faisant des phrases."], m: [0, 0, "Ça chauffe sur les dernières répétitions. J'en garde 2 ou 3 en réserve."], aj: "Trop facile : je passe au niveau au-dessus. Geste moins propre : je passe au niveau en dessous." },
  M: { s: [6, 7, "Je parle par phrases courtes."], m: [0, 0, "C'est lourd, mais mon geste reste propre."], aj: "Je ralentis : je réduis les répétitions pour garder la même allure jusqu'au bout." },
  C: { s: [7, 8, "Je ne dis plus que quelques mots."], m: [0, 0, "Mes muscles suivent. C'est le souffle qui me limite."], aj: "Je ne récupère plus : je garde le rythme avec un exercice plus simple." } };
const DOSE = {
  R: { circuit: "12 à 15 répétitions par exercice, puis 30 s de récupération au maximum.", emom: "Répétitions contrôlées, finies en 40 s environ. Je récupère jusqu'à la minute suivante." },
  M: { amrap: "Je vise un nombre de tours et je tiens l'allure.", fortime: "Je finis tous les tours avant le temps limite.", echelle: "21, puis 15, puis 9 répétitions, le plus vite possible.", montante: "Une répétition de plus à chaque tour.", deathby: "Une répétition de plus chaque minute, tant que je finis à temps." },
  C: { intervalles: "30 s de travail, 30 s de repos, ou 40 s et 20 s.", emom: "Exercices rapides, finis en 40 s environ. Je récupère jusqu'à la minute suivante.", e2mom: "Une longue série, finie en 1 min 30 environ. Je récupère jusqu'aux 2 minutes." } };
const DOCS = {
  paser: () => ({ t: "PASER : observer et conseiller", h: `<div class="c5">${BIB.PASER_F.map(([l, m, , q, ok, ko, dit], i) => `<section style="--c:${["#1F63C9", "#7A33B8", "#C62E26", "#0B7F78", "#A86A00"][i]}"><div class="let"><b>${l}</b><span>${m}</span></div><p class="q">${esc(q)}</p><h3 class="ok">Je vois</h3><p>${esc(ok)}</p><h3 class="ko">Erreurs fréquentes</h3><p>${esc(ko)}</p><h3>Ce que je dis</h3><p>${esc(dit)}</p></section>`).join("")}</div>
    <div class="pas"><div><b>1. Je me place</b>de côté, à 2 ou 3 m</div><div><b>2. Une lettre à la fois</b>P, puis A, puis S…</div><div><b>3. Je compte juste</b>P, A ou S non respecté = no rep</div><div><b>4. Un seul conseil</b>court, pendant le repos</div><div><b>5. J'encourage</b>d'abord ce qui est réussi</div></div>` }),
  paserex: () => { const e = exParId(BIB.BB.px) || S.fiches.exercices[0], p = e.paser || {}, C = ["#1F63C9", "#7A33B8", "#C62E26", "#0B7F78", "#A86A00"];
    return { t: (e.fr || e.en) + " : PASER", h: `<div class="lig">${BIB.PASER_F.map(([l, m], i) => `<div style="--c:${C[i]}"><b>${l}</b><i>${m}</i><span>${esc(p[l] || "—")}</span></div>`).join("")}</div>
      <table><tr><th>Niveau</th><th>Rep : ça compte</th><th>No rep : ça ne compte pas</th></tr>${(e.niveaux || []).map((n, i) => `<tr><td><b>${i + 1}. ${esc(n.nom)}</b></td><td>${esc(n.rep || "—")}</td><td>${esc(n.norep || "—")}</td></tr>`).join("")}</table>` }; },
  /* fiche refaite le 07/12/2026 (l'enseignant : « repère de travail » faux pour un EMOM, ressentis absents) : une ligne par indicateur, le dosage est donné forme par forme */
  mobiles: () => ({ t: "Mon mobile d'entraînement", h: (K => `<table class="mbl"><tr><td class="v"></td>${K.map(k => `<th style="background:${COL[k]}">${esc(THEMES[k].nom)}<small>${esc(THEMES[k].accroche)}</small></th>`).join("")}</tr>
    <tr><th>Mon cœur</th>${K.map(k => `<td><b class="g" style="color:${COL[k]}">${ZONES_FC[k].map(x => Math.round(x * 100)).join(" à ")} %</b> de ma FC max</td>`).join("")}</tr>
    ${[["Mon effort et mon souffle", "s"], ["Mes muscles", "m"]].map(([t, q]) => `<tr><th>${t}${q === "s" ? '<small style="font-size:.75em">ressenti sur 10</small>' : ""}</th>${K.map(k => { const [a, b, x] = RES[k][q]; return `<td>${!a ? "" : `<div class="jg">${Array.from({ length: 10 }, (_, n) => `<i${n + 1 >= a && n + 1 <= b ? ` style="background:${COL[k]};color:#fff"` : ""}>${n + 1}</i>`).join("")}</div>`}${esc(x)}</td>`; }).join("")}</tr>`).join("")}
    <tr><th>Mes formes de travail</th>${K.map(k => `<td class="fo">${formesDe(k).map(f => `<p><b style="color:${COL[k]}">${esc(FORMATS[f].nom)}</b> ${esc((DOSE[k] || {})[f] || FORMATS[f].fr)}</p>`).join("")}</td>`).join("")}</tr>
    <tr><th>J'ajuste</th>${K.map(k => `<td>${esc(RES[k].aj)}</td>`).join("")}</tr></table>`)(Object.keys(THEMES)) }),
  /* les trois sur une seule feuille A3 (demande de l'enseignant, 07/12/2026) : mobiles, PASER expliqué, exemple sur l'exercice choisi */
  tout: () => { const e = DOCS.paserex(); return { t: "S'entraîner et observer en cross-training", po: 1, cl: "tout", h: `<h2>Mon mobile : pourquoi je m'entraîne</h2>${DOCS.mobiles().h}<h2>PASER : j'observe et je conseille</h2>${DOCS.paser().h}<h2>Exemple : ${esc(e.t.replace(" : PASER", ""))}</h2>${e.h}` }; },
  formes: () => ({ t: "Les formes de travail", h: `<table class="gr"><tr><th>Forme</th><th>Ce que je fais</th><th>Mon résultat</th><th>Mobile</th></tr>${formesOn().map(f => `<tr><td><b>${esc(FORMATS[f].nom)}</b></td><td>${esc((FORME[f] || [""])[0])}</td><td>${esc((FORME[f] || ["", ""])[1])}</td><td>${themesDe(f).map(k => `<span class="mb" style="background:${COL[k]}">${esc(THEMES[k].nom)}</span>`).join("") || "—"}</td></tr>`).join("")}</table>` }),
  fc: () => { const A = [14, 15, 16, 17, 18, 19], K = Object.keys(THEMES), X = fcSexe() ? ["F", "G"] : [""], z = (k, a, s) => ZONES_FC[k].map(x => fcCible(x, a, 0, s)).join(" à ");
    return { t: "Ma zone de fréquence cardiaque", h: `<table class="gr ctr"><tr><th rowspan="2">Âge</th>${X.map((s, i) => `<th colspan="4" style="background:${i ? "#5B626C" : "#33383F"}">${{ F: "Filles · ", G: "Garçons · " }[s] || ""}FC max = ${esc(fcFormTxt(s))}</th>`).join("")}</tr><tr>${X.map(() => `<th style="background:#14171C">FC max</th>` + K.map(k => `<th style="background:${COL[k]}">${esc(THEMES[k].nom)}<br><small>${ZONES_FC[k].map(x => Math.round(x * 100)).join(" à ")} %</small></th>`).join("")).join("")}</tr>
      ${A.map(a => `<tr><td><b>${a} ans</b></td>${X.map(s => `<td>${fcm(a, s)}</td>` + K.map(k => `<td><b>${z(k, a, s)}</b></td>`).join("")).join("")}</tr>`).join("")}</table>
      <div class="pas"><div><b>1. Je trouve mon pouls</b>deux doigts sur le poignet ou sur le cou</div><div><b>2. Je compte 30 secondes</b>dès la fin de l'effort</div><div><b>3. Je multiplie par 2</b>= mes battements par minute</div><div><b>4. Je compare</b>avec la zone de mon mobile</div></div><p class="nt">Valeurs estimées : la FC max réelle change d'une personne à l'autre. Mon ressenti compte aussi.</p>` }; },
  lexique: () => ({ t: "Les mots du cross-training", h: `<div class="lex">${CTP.LEXIQUE.filter((x, i) => !CTP.isOff("lex:" + i)).map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div><h3 class="rg">Les règles d'or</h3><ol class="reg">${CTP.REGLES.filter((x, i) => !CTP.isOff("reg:" + i)).map(r => `<li>${esc(r)}</li>`).join("")}</ol>` }),
  wod: l => { const w = texteWod(l), T = THEMES[l.theme]; return { t: l.titre || "WOD", h: `<div class="wt" style="--c:${COL[l.theme]}"><b>${esc(T.nom)}</b><span>${esc(w.tete)}</span></div><div class="wl">${l.items.map((it, i) => { const e = exParId(it.exId); if (!e) return ""; const N = (e.niveaux || [])[it.niv - 1] || {}, m = /^(Min \S+|\S+ min|•)\s+(.*?)  /.exec(w.lignes[i] || "") || []; return `<div><i>${m[1] && m[1] !== "•" ? esc(m[1]) : i + 1}</i><b>${esc(m[2] || "")}</b><span>${esc(e.fr || e.en)}<small>niveau ${it.niv} : ${esc(N.nom || "")}</small></span></div>`; }).join("")}</div><p class="nt big">Zone visée : ${esc(T.fc.replace("FCM", "FC max"))} · ${esc(T.indic)}</p>` }; }
};
const CSS = `*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}html{background:#8A9099}body{font-family:"Segoe UI",system-ui,Roboto,Arial,sans-serif;color:#14171C;line-height:1.28}
.sheet{background:#fff;overflow:hidden;margin:0 auto}.in{width:100%;height:100%;display:flex;flex-direction:column;gap:.7em}
h1{font-size:2.3em;line-height:1.05;border-bottom:.12em solid #4D7C0F;padding-bottom:.15em}.bd{flex:1;min-height:0;display:flex;flex-direction:column;gap:.8em}
.c5,.c3{flex:1;display:grid;border:.12em solid #14171C}.c5{grid-template-columns:repeat(5,1fr)}.c3{grid-template-columns:repeat(3,1fr)}section{border-left:.08em solid #14171C;padding:0 .7em .6em}section:first-child{border-left:0}
h2{font-size:1.35em;line-height:1.1;margin-top:.15em}.tout{gap:.45em}.tout .c5,.tout .lig{flex:none}.tout .let b{font-size:2.6em}.tout .let.mob b{font-size:1.7em}.tout .let.mob{padding:.3em .7em}.tout .fc{font-size:1.4em}.tout h3{margin-top:.4em}.tout{justify-content:space-between}.tout .lig b{font-size:1.5em}.tout .lig span{padding:.25em .7em}
.let{background:var(--c);color:#fff;margin:0 -.7em .5em;padding:.25em .4em;display:flex;align-items:center;gap:.4em}.let b{font-size:3.4em;line-height:1}.let span{font-size:1.35em;font-weight:700}.let.mob{flex-direction:column;align-items:flex-start;padding:.5em .7em;gap:.1em}.let.mob b{font-size:2em}.let.mob span{font-size:1.1em;font-weight:500}
.q{font-weight:700;font-size:1.15em}.fc{font-size:1.6em;white-space:nowrap;font-weight:800;color:var(--c)}h3{font-size:.95em;margin:.7em 0 .1em;color:#4A5058}h3.ok{color:#1E7A3C}h3.ko{color:#C0281D}.f b{color:var(--c)}
.mbl{flex:1;table-layout:fixed}.mbl th{font-size:1.1em}.mbl tr:first-child th{font-size:1.9em;line-height:1.1}.mbl tr+tr th{border-top:.07em solid #fff}.mbl th small{display:block;font-size:.55em;font-weight:500}.mbl .v{border:0;width:15%}.mbl td{vertical-align:top}.mbl .g{font-size:1.7em;line-height:1}.jg{display:flex;margin-bottom:.25em}.jg i{flex:1;font-style:normal;font-weight:700;text-align:center;border:.06em solid #5B626C;margin-right:-.06em;color:#8A9099}.fo p{margin-bottom:.15em}.tout .mbl{flex:none}.tout .mbl tr:first-child th{font-size:1.5em}
.pas{display:flex;border:.1em solid #14171C}.pas div{flex:1;padding:.45em .6em;border-left:.08em solid #14171C}.pas div:first-child{border-left:0}.pas b{display:block}
table{width:100%;border-collapse:collapse}th,td{border:.07em solid #14171C;padding:.4em .6em;text-align:left;vertical-align:middle}th{background:#14171C;color:#fff}table.gr{flex:1}.ctr th,.ctr td{text-align:center}.mb{color:#fff;font-weight:700;padding:.1em .5em;display:inline-block;margin:0 .2em .1em 0}
.lig{flex:1;display:flex;flex-direction:column;border:.1em solid #14171C}.lig div{flex:1;display:grid;grid-template-columns:4em 9em 1fr;align-items:center;border-top:.07em solid #14171C}.lig div:first-child{border-top:0}.lig b{background:var(--c);color:#fff;align-self:stretch;display:grid;place-items:center;font-size:2.2em}.lig i{font-style:normal;font-weight:800;color:var(--c);padding-left:.7em;font-size:1.15em}.lig span{font-size:1.15em;padding:.35em .7em}
.lex{flex:1;display:grid;grid-template-columns:repeat(3,1fr);border:.1em solid #14171C}.lex div{padding:.4em .7em;border:.04em solid #8A9099}.lex b{display:block;color:#3F6A0B;font-size:1.15em}.rg{font-size:1.3em;margin:0;color:#14171C}.reg{columns:2;column-gap:2em;padding-left:1.3em}.reg li{break-inside:avoid;margin-bottom:.2em}
.wt{background:var(--c);color:#fff;padding:.35em .7em;font-size:1.25em}.wt b{margin-right:.8em}.wl{flex:1;display:flex;flex-direction:column;border:.1em solid #14171C}.wl div{flex:1;display:grid;grid-template-columns:auto auto 1fr;gap:.8em;align-items:center;padding:.15em .6em;border-top:.06em solid #8A9099}.wl div:first-child{border-top:0}.wl i{font-style:normal;color:#5B626C;min-width:1.4em}.wl b{font-size:1.6em;white-space:nowrap}.wl span{font-size:1.5em;font-weight:700}.wl small{display:block;font-size:.55em;font-weight:500;color:#4A5058}.nt{font-size:.85em;color:#4A5058}.nt.big{font-size:1em;font-weight:700}
@media print{html{background:#fff}.sheet{zoom:1!important}}`;
const MM = { A3: [297, 420], A4: [210, 297] };
function page(D, fm, pay) {
  let [w, H] = MM[fm] || MM.A3; if (pay) [w, H] = [H, w]; const m = fm === "A3" ? 11 : 9;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(D.t)}</title><style>@page{size:${w}mm ${H}mm;margin:0}${CSS}.sheet{width:${w}mm;height:${H - 1}mm;padding:${m}mm}${pay || D.cl === "tout" ? "" : ".c5{grid-template-columns:1fr}.c5 section{border-left:0;border-top:.08em solid #14171C}.lex{grid-template-columns:repeat(2,1fr)}"}</style></head><body><div class="sheet" id="sh"><div class="in" id="in"><h1>${esc(D.t)}</h1><div class="bd ${D.cl || ""}">${D.h.replace(/« /g, "«\u00a0").replace(/ ([»;:?!])/g, "\u00a0$1")}</div></div></div>
<script>(function(){var s=document.getElementById("sh"),n=document.getElementById("in");function ok(){var r=n.getBoundingClientRect();if(n.scrollHeight>n.clientHeight+1||n.scrollWidth>n.clientWidth+1)return false;return [].every.call(n.querySelectorAll(".bd,.bd>*,.bd section"),function(e){var b=e.getBoundingClientRect();return b.bottom<=r.bottom+1&&b.right<=r.right+1&&e.scrollWidth<=e.clientWidth+2&&e.scrollHeight<=e.clientHeight+2})}
var a=6,b=64;for(var i=0;i<14;i++){var c=(a+b)/2;n.style.fontSize=c+"px";if(ok())a=c;else b=c}n.style.fontSize=(a*.975)+"px";document.documentElement.dataset.px=a.toFixed(1);
var W=s.offsetWidth;function zz(){s.style.zoom=Math.min(1.2,(document.documentElement.clientWidth-12)/W)}zz();addEventListener("resize",zz)})()<\/script></body></html>`;
}
function imprimer(k, arg) {
  const D = DOCS[k] && DOCS[k](arg); if (!D) return; let fm = "A3", pay = !D.po; const old = document.getElementById("ctImp"); if (old) old.remove();
  const o = document.createElement("div"); o.id = "ctImp"; o.setAttribute("data-eps-noinv", ""); document.body.appendChild(o);
  o.innerHTML = `<style>#ctImp{position:fixed;inset:0;z-index:2147483500;background:#1C1D21;color:#fff;display:flex;flex-direction:column}#ctImp .h{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 12px;font:700 16px system-ui}#ctImp .h>b{flex:1;min-width:150px}#ctImp .sg{display:flex}#ctImp button{min-height:44px;padding:0 14px;border:1.5px solid #5B626C;background:#26282D;color:#fff;font:700 15px system-ui;border-radius:0;margin-right:-1.5px;cursor:pointer}#ctImp button.on{background:#F1F2F4;color:#14171C}#ctImp .go{background:#86CB45;border-color:#86CB45;color:#0E1A06;border-radius:4px;margin:0}#ctImp .x{border-radius:4px}#ctImp iframe{flex:1;border:0;background:#8A9099;width:100%}</style>
    <div class="h"><b>${esc(D.t)}</b><span class="sg" data-g="fm"><button data-v="A3">A3</button><button data-v="A4">A4</button></span><span class="sg" data-g="or"><button data-v="1">Paysage</button><button data-v="0">Portrait</button></span><button class="go">Imprimer / PDF</button><button class="x">Fermer</button></div><iframe title="Aperçu de l'affiche"></iframe>`;
  const f = o.querySelector("iframe"), maj = () => { o.querySelectorAll("[data-g=fm] button").forEach(b => b.classList.toggle("on", b.dataset.v === fm)); o.querySelectorAll("[data-g=or] button").forEach(b => b.classList.toggle("on", (b.dataset.v === "1") === pay)); f.srcdoc = page(D, fm, pay); };
  o.onclick = e => { e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; const g = b.parentNode.dataset.g;
    if (g === "fm") { fm = b.dataset.v; return maj(); } if (g === "or") { pay = b.dataset.v === "1"; return maj(); }
    if (b.classList.contains("x")) return o.remove();
    try { f.contentWindow.focus(); f.contentWindow.print(); } catch (er) { const w = window.open("", "_blank"); if (w) { w.document.write(page(D, fm, pay)); w.document.close(); setTimeout(() => w.print(), 500); } } };
  maj();
}
window.SAV = { PAGES, vueFormes, vueLexique, generer, wodsDuTheme, imprimer, page, DOCS };
})();
