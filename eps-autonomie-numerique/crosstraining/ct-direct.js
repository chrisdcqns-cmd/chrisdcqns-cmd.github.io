/* Cross-training · WOD en direct sur les téléphones des élèves (07/12/2026, demande de l'enseignant : « je le lance depuis ma tablette et eux, via le lien,
   le voient sur leur écran en direct, renseignent leur nom et comptent les no rep »)
   Même principe que EVARS, sans changer Code.gs : la tablette publie l'état (`<sid>|st`) et le WOD (`<sid>c|ct`) comme des bilans, chiffrés par une clé de session
   tirée au hasard et portée par le lien (jamais la clé du partage) ; chaque téléphone dépose ses comptes dans `dan|0CT<téléphone>` (une seule ligne par téléphone,
   réutilisée d'une leçon à l'autre). En ligne : prénom + initiale seulement, effacés à « Terminer le partage ». Téléphone = direct.html.
   Le chrono est calculé sur chaque appareil depuis le départ commun (écart d'horloge mesuré sur l'en-tête Date du site) ; les comptes remontent toutes les 8 s ou plus
   (selon le nombre de téléphones : le script Google écrit une ligne à la fois).
   Deux départs (07/12/2026, « de façon indépendante en renseignant leur nom ») : « Chacun son départ » (S.lib = 1, par défaut) : le WOD est ouvert dès le partage, chaque téléphone
   a son propre chrono (at0, pz envoyés avec les comptes), sans lancement sur la tablette ; « Départ ensemble » : l'enseignant lance, même chrono pour tous.
   Un téléphone pour deux (07/12/2026 : « lorsque l'un est en repos, l'autre pratique selon les WOD ») : seulement avec « Chacun son départ » ; celui qui récupère tient le téléphone et compte.
   relais(C) prépare C.D (phases alternées) et C.u2 (échange à chaque tour, exercice ou minute). Chacun fait tout le WOD, sauf AMRAP et échelle montante (durée du WOD, réglable) et WOD
   écrits « à 2, moitié-moitié / à tour de rôle / répartition libre » (partagés). Le paquet d'un téléphone porte l'autre élève dans `d`.
   choisir(cb) : fenêtre « Choisir un WOD » (Mes WOD, puis WOD types par mobile), partagée avec le Suivi et le lancement de leçon. Résultats rangés dans les carnets (`w|tel…`) et cartes du Suivi (lives()). */
(function () {
"use strict";
const DEF = "https://script.google.com/macros/s/AKfycbzMC68J_J-iKj6mCi9sIkxYTQoW8w5Qsool00ng1mwwRN4BVOAu9l0FN8_pVSPp0oh1lQ/exec", KS = "ct_tel";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const b64 = u => { let s = ""; u.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb = t => { t = String(t).replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return Uint8Array.from(atob(t), c => c.charCodeAt(0)); };
const rnd = n => { const A = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"; return [...crypto.getRandomValues(new Uint8Array(n))].map(x => A[x % 62]).join(""); };
const cle = (sk, u) => crypto.subtle.importKey("raw", unb(sk), "AES-GCM", false, [u]);
async function enc(sk, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cle(sk, "encrypt"), new TextEncoder().encode(JSON.stringify(o)))), a = new Uint8Array(12 + ct.length); a.set(iv); a.set(ct, 12); return b64(a); }
async function dec(sk, x) { const u = unb(x); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, await cle(sk, "decrypt"), u.slice(12)))); }
const jsonp = (url, p, ms) => new Promise(res => { const cb = "ctCb" + Date.now() + Math.floor(Math.random() * 1e5), s = document.createElement("script"), fin = d => { clearTimeout(t); delete window[cb]; s.remove(); res(d); }, t = setTimeout(() => fin(null), ms || 12000);
  window[cb] = fin; s.onerror = () => fin(null); s.src = url + "?" + Object.keys(p).map(k => k + "=" + encodeURIComponent(p[k])).join("&") + "&callback=" + cb; document.head.appendChild(s); });
const post = (url, b) => fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(b) });
async function horloge() { try { const a = Date.now(), r = await fetch(location.pathname + "?h=" + rnd(6), { method: "HEAD", cache: "no-store" }), d = Date.parse(r.headers.get("date") || ""), o = (a + Date.now()) / 2 - d - 500; return isFinite(o) && Math.abs(o) < 36e5 * 14 ? Math.round(o) : null; } catch (e) { return null; } }
const cfg = () => { const s = partage(); return s.key ? { url: /^https?:\/\/\S+\/exec$/.test(String(s.url || "").trim()) ? String(s.url).trim() : DEF, key: String(s.key).trim() } : null; };

/* D = {sid, sk, at, since, cls, noms:[…complets], l:leçon, C:contenu publié, S:état, got:{téléphone:{…}}, runs:{k:{l, cls, noms, dur}}, sav:{id:empreinte}} */
let D = null; try { D = JSON.parse(localStorage.getItem(KS) || "null"); } catch (e) {} if (D && (!D.sid || !D.S || Date.now() - D.at > 8 * 36e5)) D = null;
const garder = () => { try { D ? localStorage.setItem(KS, JSON.stringify(D)) : localStorage.removeItem(KS); } catch (e) {} };
let net = "", qr = false, iv = 0, dern = "", sons = [];

/* ---------- le WOD tel que les téléphones le déroulent ---------- */
function contenu(l, j, r) { /* j, r : WOD suivant de la leçon, précédé de r secondes de repos */
  const p = params(l), it = l.items.filter(x => exParId(x.exId)), f = l.format, prep = Math.max(10, +prm("ct_tel_prep", "Durée de « Préparer » avant un WOD lancé sur les téléphones (s)", 20) || 20), P = [j && r > prep ? { t: "rest", s: r, lab: "Repos avant le WOD " + (j + 1) } : { t: "pret", s: prep, lab: "Préparer" }], w = texteWod(l);
  const C = { nom: l.titre || "WOD", th: THEMES[l.theme].nom, tc: l.theme, fc: THEMES[l.theme].fc.replace("FCM", "FC max"), tete: w.tete, f, mode: "liste", T: 0, pas: 0, pr: prep, j: j || 0,
    it: it.map(x => { const e = exParId(x.exId), N = e.niveaux[x.niv - 1] || {}; return { n: e.fr || e.en, v: x.niv, vn: N.nom || "", q: +x.qte || 1, u: e.mesure, fx: x.fixe ? 1 : 0, r: String(N.rep || "").slice(0, 110), nr: String(N.norep || "").slice(0, 110) }; }) };
  const mn = (n, d, g) => { C.mode = "phase"; for (let m = 0; m < n; m++) P.push({ t: "work", s: d, lab: (d === 60 ? "Minute " : "Bloc ") + (m + 1) + "/" + n, it: g(m) }); };
  if (f === "intervalles") { C.mode = "phase"; for (let t = 0; t < p.tours; t++) it.forEach((x, i) => { P.push({ t: "work", s: +p.travail, lab: "Tour " + (t + 1) + "/" + p.tours, it: [[i, 0]] }); if (+p.repos && !(t === p.tours - 1 && i === it.length - 1)) P.push({ t: "rest", s: +p.repos, lab: "Repos" }); }); }
  else if (f === "emom" || f === "e2mom") { const G = new Map(); it.forEach((x, i) => { const k = x.g ? "g" + x.g : "i" + i; if (!G.has(k)) G.set(k, []); G.get(k).push([i, +x.qte || 1]); }); const L = [...G.values()], d = f === "emom" ? 60 : 120; mn(Math.max(1, Math.floor(p.minutes * 60 / d)), d, m => L[m % L.length]); }
  else if (f === "deathby") mn(Math.max(1, Math.floor(p.minutes)), 60, m => it.map((x, i) => [i, (+x.qte || 1) + (x.fixe ? 0 : m * Math.max(1, +p.pas || 1))]));
  else if (f === "echelle") { const E = CTP.echelle(l); C.T = E.length; C.tg = E.map(v => it.map(x => x.fixe ? +x.qte || 1 : v.m ? Math.max(1, Math.round(x.qte * v.m)) : v.n)); P.push({ t: "work", s: p.cap * 60, up: 1, lab: "Le plus vite possible" }); }
  else if (f === "fortime") { C.T = +p.tours; P.push({ t: "work", s: p.cap * 60, up: 1, lab: "Le plus vite possible" }); }
  else if (f === "amrap" || f === "montante") { if (f === "montante") C.pas = Math.max(1, +p.pas || 1); P.push({ t: "work", s: p.minutes * 60, lab: f === "amrap" ? "Le plus de tours possible" : "+" + C.pas + " à chaque tour" }); }
  else { C.T = +p.tours; C.rE = +p.recupEx || 0; C.rT = +p.recupTour || 0; P.push({ t: "work", s: 0, up: 1, lab: "À ton rythme" }); }
  C.P = P; relais(C, /^(moitie|tour|libre)$/.test(l.rep || "") && f !== "echelle"); return C;
}
function relais(C, pt) { const f = C.f, w = C.P.filter(x => x.t === "work"), D = [Object.assign({ w: 0 }, C.P[0])]; C.pt = pt ? 1 : 0;
  if (C.mode === "phase") { const ch = f === "intervalles" ? Math.max(0, +prm("ct_tel_chg", "Un téléphone pour deux, intervalles : temps pour échanger (s)", 10) || 0) : 0; C.u2 = f === "intervalles" ? "effort" : f === "e2mom" ? "bloc" : "minute"; let n = 0;
    w.forEach((x, i) => (pt ? [i % 2] : [0, 1]).forEach(q => { if (n++ && ch) D.push({ t: "rest", s: ch, lab: "Échange", w: q }); D.push(Object.assign({}, x, { w: q })); })); }
  else { C.u2 = f === "circuit" || (f === "fortime" && C.T === 1) ? "exercice" : f === "montante" || f === "echelle" ? "palier" : "tour"; const k = f === "amrap" || f === "montante" ? Math.max(1, +prm("ct_tel_relais", "Un téléphone pour deux, AMRAP et échelle montante : durée du WOD multipliée par (1 = même durée, 2 = doublée)", 1) || 1) : pt ? 1 : 2; w.forEach(x => D.push(Object.assign({}, x, { s: Math.round(x.s * k) }))); }
  C.D = D; }
const prm = (id, label, def) => { try { return EPSP.p({ id, sec: "Chrono et minuteurs", label, type: "number", def }); } catch (e) { return def; } };
/* prénom + initiale du nom, allongée si deux élèves se confondent */
function etiquettes(cls) { const it = classesCT().find(c => c.nom === cls); let P = []; try { P = it ? EPSL.people(it) : []; } catch (e) {}
  const A = P.map(p => ({ f: p.full, pr: (p.prenom || String(p.full).split(" ")[0] || "").trim(), nm: (p.nom || String(p.full).split(" ").slice(1).join(" ") || "").trim() })), lab = (x, n) => (x.pr + (x.nm ? " " + x.nm.slice(0, n) + (n < x.nm.length ? "." : "") : "")).trim();
  A.forEach(x => { let n = 1; while (n < x.nm.length && A.some(y => y !== x && lab(y, n) === lab(x, n))) n++; x.l = lab(x, n); }); A.sort((a, b) => a.l.localeCompare(b.l, "fr")); return A; }
/* où en est le chrono (heure de cette tablette) */
function pos(S, C, now, L) { L = L || C.P; let t = (S.pz || (S.on === 2 ? S.fin : 0) || now) - S.at0; for (let i = 0; i < L.length; i++) { const s = L[i].s * 1000; if (!s || t < s) return { i, ph: L[i], e: Math.max(0, t) / 1000 }; t -= s; } return { i: L.length, ph: null, e: 0 }; }
const enCours = () => !!(D && D.S.on === 1 && !D.S.lib);
/* départ individuel, plusieurs WOD : le WOD j a la clé « <départ>_j » ; chaque téléphone avance seul */
const actK = g => !!(D && D.S.k && (g.k === D.S.k || (D.S.lib && String(g.k).indexOf(D.S.k + "_") === 0))), CdG = g => (actK(g) && (D.runs[g.k] || {}).C) || D.C, CH = () => D.CH || (D.CH = chaine(D.l));
const vif = g => !!(D && D.S.lib && g.at0 && g.n && !g.done && actK(g) && Date.now() - Math.max(g.rx || 0, g.at0) < 20 * 6e4), nVifs = () => tous().filter(vif).length;
const posG = (g, now) => pos({ at0: g.at0, pz: g.pz }, CdG(g), now, g.rl && CdG(g).D);
/* élèves comptés : un téléphone partagé en donne deux */
const tous = () => D ? Object.values(D.got).flatMap(g => g.d ? [g, g.d] : [g]) : [];

/* ---------- réseau ---------- */
let pubN = 0;
const setNet = v => { if (net !== v) { net = v; dessin(); } };
async function publier(avecC) { const c = cfg(); if (!c || !D) return; const d = D, my = ++pubN; D.S.at = Math.max(Date.now(), (D.S.at || 0) + 1); D.S.n = Object.keys(D.got).length; garder();
  try { const put = [{ id: d.sid + "|st", parts: [await enc(d.sk, d.S)] }]; if (avecC) { const x = await enc(d.sk, d.C), P = []; for (let i = 0; i < x.length; i += 20000) P.push(x.slice(i, i + 20000)); put.unshift({ id: d.sid + "c|ct", parts: P }); }
    const at = d.S.at; await post(c.url, { key: c.key, bil: { put } });
    for (let n = 0; n < 4; n++) { await new Promise(r => setTimeout(r, 1200)); if (my !== pubN) return; const r = await jsonp(c.url, { bil: d.sid }), b = r && Array.isArray(r.bil) && r.bil.find(y => y.id === d.sid + "|st"); let ok = false; if (b) try { ok = (await dec(d.sk, b.parts.join(""))).at >= at; } catch (e) {}
      if (my !== pubN) return; if (ok) return setNet("ok"); await post(c.url, { key: c.key, bil: { put } }); }
    setNet("ko");
  } catch (e) { setNet("ko"); } }
let pulling = false, gap = 1500, pT = 0;
const nb = (x, m) => Math.max(0, Math.min(m, Math.round(+x) || 0)), txt = (x, n) => String(x == null ? "" : x).replace(/[<>]/g, "").slice(0, n);
function propre(o) { const r = { k: txt(o.k, 20), i: nb(o.i, 40), tr: nb(o.tr, 500), f: nb(o.f, 999), ok: nb(o.ok, 500), end: o.end == null ? null : nb(o.end, 36000), at0: Math.abs((+o.at0 || 0) - Date.now()) < 432e5 ? Math.round(+o.at0) : 0, pz: Math.abs((+o.pz || 0) - Date.now()) < 432e5 ? Math.round(+o.pz) : 0, du: nb(o.du, 36000), rl: o.rl ? 1 : 0, rp: o.rp ? 1 : 0, done: o.done ? 1 : 0, env: o.env ? 1 : 0, ra: o.ra == null ? null : nb(o.ra, 10), ro: o.ro == null ? null : nb(o.ro, 10), c: {}, px: {}, s: +o.s || 0, rx: Date.now() };
  ["n", "o"].forEach(k => { r[k] = Array.isArray(o[k]) ? [o[k][0] == null ? null : nb(o[k][0], 200), txt(o[k][1], 40)] : null; });
  Object.keys(o.c || {}).slice(0, 40).forEach(i => { if (Array.isArray(o.c[i])) r.c[nb(i, 40)] = [nb(o.c[i][0], 9999), nb(o.c[i][1], 9999)]; });
  Object.keys(o.px || {}).slice(0, 60).forEach(k => { if (/^\d{1,2}[PASER]$/.test(k)) r.px[k] = nb(o.px[k], 999); }); ["h", "d", "hd"].forEach(k => { if (o[k] && typeof o[k] === "object") r[k] = propre(Object.assign({}, o[k], { h: null, d: null, hd: null })); }); return r; }
async function relever() { const c = cfg(); if (!c || !D || pulling) return false; pulling = true; let ok = false, ch = false; const d = D;
  try { for (let g = 0, more = true; more && g < 20; g++) { const r = await jsonp(c.url, { key: c.key, drops: 1, since: d.since || 0 }); if (!r) { setNet("ko"); break; } if (!r.keyOk) { setNet("cle"); break; } if (!Array.isArray(r.drops)) break; ok = true; if (net !== "ok") setNet("ok");
      for (const x of r.drops) { d.since = Math.max(d.since || 0, +x[0] || 0); const m = /^dan\|0CT([A-Za-z0-9]{16})$/.exec(String(x[1])); if (!m) continue; try { const o = await dec(d.sk, String(x[3])); if (o && typeof o === "object") { d.got[m[1]] = propre(o); ch = true; } } catch (e) {} }
      more = !!r.more; } LS.set("telSince", d.since || 0); } catch (e) {}
  pulling = false; if (D === d && ch) { garder(); enregistrer(); dessin(); } return ok; }
async function boucle() { clearTimeout(pT); if (!D) return; if (document.hidden) { pT = setTimeout(boucle, 2000); return; } let okR = false; try { okR = await relever(); } catch (e) { console.warn(e); } gap = okR ? 1500 : Math.min(8000, gap * 1.7); pT = setTimeout(boucle, gap); }

/* ---------- résultats → carnets ---------- */
const qui = (x, noms) => x ? (x[0] != null && noms[x[0]]) || x[1] : "";
function score(g, C) { const tr = g.tr, s = n => n > 1 ? "s" : "";
  if (C.f === "amrap" || C.f === "circuit") return `${tr} tour${s(tr)}${C.T ? " sur " + C.T : ""}${g.i && !(C.T && tr >= C.T) ? ` + ${g.i} exercice${s(g.i)}` : ""}`;
  if (C.f === "fortime" || C.f === "echelle") return g.end != null ? mmss(g.end) : `time cap atteint · ${tr} tour${s(tr)}`;
  if (C.f === "montante") return `${tr} palier${s(tr)} terminé${s(tr)}`; if (C.f === "intervalles") { const n = Object.values(g.c).reduce((a, x) => a + x[0], 0); return `${n} répétition${s(n)} valable${s(n)}`; }
  return `${g.ok} ${C.f === "e2mom" ? "bloc" : "minute"}${s(g.ok)} réussi${C.f === "e2mom" ? "" : "e"}${s(g.ok)}`; }
function enregistrer() { if (!D) return; let n = 0;
  /* deux téléphones pour le même athlète : celui qui a le plus compté */
  const tot = g => Object.values(g.c).reduce((a, x) => a + x[0] + x[1], 0), T = {}; Object.keys(D.got).forEach(d => { T[d] = D.got[d]; ["h", "d", "hd"].forEach(k => { if (D.got[d][k]) T[d + k] = D.got[d][k]; }); });
  Object.keys(T).forEach(d => { const g = T[d], R = D.runs[g.k]; if (!R || !g.n || !(g.done || R.fin) || !(tot(g) || g.end != null)) return; const ath = qui(g.n, R.noms); if (!ath) return;
    if (Object.keys(T).some(e => { const x = T[e]; return e !== d && x.k === g.k && x.n && qui(x.n, R.noms) === ath && (tot(x) > tot(g) || (tot(x) === tot(g) && e < d)); })) return;
    const l = R.l, C = R.C, coach = g.o ? qui(g.o, R.noms) : "", it = l.items.filter(x => exParId(x.exId)), nm = i => { const e = it[i] && exParId(it[i].exId); return e ? e.en : ""; };
    const res = { cpt: Object.keys(g.c).filter(i => it[i]).map(i => ({ ex: nm(i), niv: it[i].niv, rep: g.c[i][0], no: g.c[i][1] })), score: score(g, C) + (g.rl ? " · relais à deux" : ""), duree: g.end != null ? g.end : g.du || R.dur || 0, rpe: g.ra, fc: null, comm: "", tel: 1 };
    if (!g.rl && g.end != null && (C.f === "fortime" || C.f === "echelle")) res.sec = g.end; if (g.rl) res.relais = 1;
    if (coach && coach !== ath) res.duo = { ath, coach, paser: Object.keys(g.px).filter(k => g.px[k] && it[parseInt(k, 10)]).map(k => ({ ex: nm(parseInt(k, 10)), l: k.slice(-1), n: g.px[k] })), rpeCoach: g.ro };
    const id = "w|tel" + g.k + norm(ath).slice(0, 24), o = { c: R.cls, date: R.date, noms: coach && coach !== ath ? [ath, coach] : [ath], wod: l, texte: texteWod(l), res }, h = JSON.stringify([o.noms, res]); if (D.sav[id] === h) return; D.sav[id] = h; stPut(id, o); n++; });
  if (n) garder(); return n; }
/* cartes du Suivi : un téléphone qui compte = une carte, comme une tablette d'élève */
function lives() { const lib = !!(D && D.S.lib); if (!lib && !enCours()) return []; const now = Date.now(), p0 = lib ? null : pos(D.S, D.C, now); if (!lib && !p0.ph) return []; const R = [];
  tous().forEach(g => { if (!g.n || g.done || (lib && !vif(g))) return; const C = CdG(g), p = lib ? posG(g, now) : p0, t0 = lib ? g.at0 : D.S.at0, pz = lib ? g.pz : D.S.pz; if (!p.ph) return; const act = actK(g), c = act ? g.c : {}, L = p.ph.it, i = L ? (L[act ? Math.min(g.i, L.length - 1) : 0] || [0])[0] : act ? g.i : 0, x = C.it[i] || {}, cib = L ? (L.find(y => y[0] === i) || [0, 0])[1] : cible(C, act ? g.tr : 0, i), T = Object.values(c);
    const ath = qui(g.n, D.noms), ob = g.o ? qui(g.o, D.noms) : "", wk = p.ph.t === "work" && !g.rp;
    R.push({ c: D.cls, date: auj(), noms: ob && ob !== ath ? [ath, ob] : [ath], duo: ob && ob !== ath ? 1 : 0, st: pz ? "pause" : "run", titre: C.nom, tete: C.tete, ph: g.rp ? "rest" : !wk ? p.ph.t : L ? "work" : "bloc", lab: g.rp ? "Récupère et compte" : p.ph.lab, up: p.ph.up ? 1 : 0, s: p.ph.s, e: p.e * 1000, at: now, tot: now - t0, tours: act ? g.tr : 0, nt: C.T || 0, ex: wk ? x.n : "", niv: x.v, mes: x.u, lib: wk && !cib ? 1 : 0, cib: wk ? cib : 0, fait: act ? g.f : 0, q: cib ? cib + " " + (MESURE[x.u] || "") : "", rep: T.reduce((a, y) => a + y[0], 0), no: T.reduce((a, y) => a + y[1], 0), cr: (c[i] || [0])[0], cn: (c[i] || [0, 0])[1], suite: [], u: g.rx + p.i }); }); return R; }
const cible = (C, tr, i) => C.tg ? (C.tg[Math.min(tr, C.tg.length - 1)] || [])[i] || 0 : ((C.it[i] || {}).q || 0) + (C.it[i] && C.it[i].fx ? 0 : C.pas * tr);

/* ---------- session, lancement ---------- */
const lien = () => location.origin + location.pathname.replace(/[^/]*$/, "") + "direct.html#j=" + D.sid + "." + D.sk + (cfg() && cfg().url !== DEF ? "&u=" + encodeURIComponent(cfg().url) : "");
/* contenu publié, sans toucher au départ en cours */
function batir(l, cls, j) { const L = JSON.parse(JSON.stringify(l)); delete L.jour; delete L.gen; if (L.params) L.params = params(L); D.l = L; D.CH = chaine(L); D.CH.forEach(x => { x.l.params = params(x.l); }); D.j = D.lib ? 0 : Math.min(j || 0, D.CH.length - 1); const X = D.CH[D.j]; if (cls) D.cls = cls; const E = etiquettes(D.cls); D.noms = E.map(x => x.f); D.C = Object.assign(contenu(X.l, D.j, X.r), { E: E.map(x => x.l), cls: D.cls, cv: Math.max(Date.now(), (D.S.cv || 0) + 1), nw: D.CH.length }); if (D.lib && D.CH.length > 1) D.C.su = D.CH.slice(1).map((x, i) => contenu(x.l, i + 1, x.r)); D.S.cv = D.C.cv; }
function poserWod(l, cls, j) { batir(l, cls, j); if (D.S.on === 2 || D.S.lib) D.S.on = 0; D.S.lib = D.lib ? 1 : 0; D.S.k = D.S.on ? D.S.k : "";
  if (D.lib) { const now = Date.now(); Object.assign(D.S, { on: 1, k: "r" + now.toString(36), at0: 0, pz: 0, fin: 0 }); noterRun(); } }
function noterRun() { const met = (k, l, C) => { D.runs[k] = { l, C, cls: D.cls, noms: D.noms, date: auj(), fin: 0, dur: 0 }; }, C1 = Object.assign({}, D.C); delete C1.su; met(D.S.k, CH()[D.j || 0].l, C1); (D.C.su || []).forEach((C, i) => met(D.S.k + "_" + (i + 1), CH()[i + 1].l, C)); const K = Object.keys(D.runs); while (K.length > 16) delete D.runs[K.shift()]; }
function ouvrir(l, cls) {
  if (!cfg()) return toast("Règle d'abord le partage entre tablettes (accueil → Réglages)");
    if (D && l && enCours()) { toast("Un WOD est en cours sur les téléphones : arrête-le avant d'en changer"); l = null; }
  const cl = cls || (typeof CTS !== "undefined" && CTS && CTS.cls) || nomClasse() || (D && D.cls) || (classesCT()[0] || {}).nom || "";
  /* 07/12/2026 (« ça me renvoie n'importe où ») : sans WOD, on le choisit ici même ; avec un WOD de la leçon du jour, c'est lui */
  if (!l && !D) { const J = stLd().items["j|" + cl + "|" + auj()]; if (J && !J.del && J.wod && (J.wod.items || []).length) l = J.wod; else return enchainer(null, x => ouvrir(x, cl), { titre: "Quel WOD sur les téléphones ?" }); }
  if (l) { if (!D) { D = { lib: +LS.get("telLib", 1) ? 1 : 0, sid: rnd(20), sk: b64(crypto.getRandomValues(new Uint8Array(32))), at: Date.now(), since: +LS.get("telSince", 0) || 0, got: {}, runs: {}, sav: {}, S: { on: 0, at0: 0, pz: 0, k: "", o0: Date.now() } }; qr = true; horloge().then(o => { if (D) { D.S.of = o; garder(); } }); }
    poserWod(l, cl); garder(); publier(true); }
  panneau(); boucle();
}
/* WOD de la leçon choisi dans le Suivi (08/12/2026 : « il ne reste pas dans la leçon lancée ») : tablettes du jour + leçon lancée + sa fiche + téléphones */
function wodLecon(l, cls) { poserJour(cls, l); try { if (window.EPSLC && EPSLC.wodSet) EPSLC.wodSet(cls, infoW(l)); } catch (e) { console.warn(e); } maj(l, cls); }
/* WOD de la leçon changé pendant un partage : les téléphones suivent, sauf si des élèves sont en plein WOD */
/* même WOD, réglages ou exercices retouchés : modifié en direct, sans arrêter personne (08/12/2026, « modifier le WOD en direct, sans arrêter leur WOD ») */
function proche(a, b) { const A = chaine(a), B = chaine(b), m = D && D.S.k ? Math.max(D.j || 0, 0, ...tous().filter(actK).map(g => CdG(g).j || 0)) : 0; return B.length > m && A.every((x, i) => !B[i] || (x.l.format === B[i].l.format && x.l.items.filter(y => B[i].l.items.some(z => z.exId === y.exId)).length * 2 >= x.l.items.length)); }
function direct(l) { const now = Date.now(), run = enCours(), p = run ? pos(D.S, D.C, now) : null, F = D.runs[D.S.k]; enregistrer(); batir(l, D.cls, D.j);
  if (p && p.ph && D.C.P[p.i]) { const P = D.C.P, s = P[p.i].s; D.S.at0 = (D.S.pz || now) - (P.slice(0, p.i).reduce((a, x) => a + x.s, 0) + (s ? Math.min(p.e, s - 1) : p.e)) * 1000; dern = ""; }
  if (D.S.k && F) { noterRun(); Object.assign(D.runs[D.S.k], { fin: F.fin, dur: F.dur }); } garder(); publier(true); dessin(); toast("WOD modifié en direct : les téléphones suivent dans quelques secondes"); }
function maj(l, cls) { if (!D || D.cls !== cls) return; if (D.S.k && proche(D.l, l)) return direct(l); if (enCours() || nVifs()) return setTimeout(() => toast("Des élèves sont en plein WOD, et celui-ci est différent : les téléphones gardent l'ancien (« Modifier le WOD » pour l'envoyer)"), 1500); enregistrer(); poserWod(l, cls); garder(); publier(true); }
/* d0 : fin du WOD précédent (le repos est compté depuis là) ; lancé à la main, on ne refait pas tout le repos */
function lancer(d0) { const now = Date.now(); if (!D.C.it.length) return; enregistrer(); D.S.on = 1; D.S.k = "r" + now.toString(36); D.S.at0 = d0 || now - Math.max(0, D.C.P[0].s - D.C.pr) * 1000; D.S.pz = 0; D.S.fin = 0; noterRun(); qr = false; dern = ""; publier(!!d0); bip(880, .15); dessin(); horloge().then(o => { if (D && o != null) D.S.of = o; }); }
function finir() { if (!enCours()) return; const now = Date.now(), p = pos(D.S, D.C, now); if (D.j && !p.i) { D.S.on = 0; D.S.k = ""; D.S.pz = 0; taire(); publier(); garder(); return dessin(); } /* arrêt pendant le repos : le WOD suivant attend */ const tot = D.C.P.reduce((a, x) => a + x.s, 0); D.S.fin = p.ph ? (D.S.pz || now) : D.S.at0 + tot * 1000; D.S.on = 2; D.S.pz = 0; taire(); const R = D.runs[D.S.k]; if (R) { R.fin = 1; R.dur = Math.max(0, Math.round((D.S.fin - D.S.at0) / 1000) - D.C.P[0].s); } bip(1200, .7); enregistrer(); const nx = CH()[(D.j || 0) + 1], f = D.S.fin; if (nx && !fermeture) { poserWod(D.l, D.cls, D.j + 1); lancer(Date.now() - f < (nx.r - 10) * 1000 ? f : 0); garder(); return; } publier(); garder(); dessin(); }
/* ↩ départ ensemble, WOD arrêté trop tôt : il repart où il en était (pas après un enchaînement : le WOD suivant est déjà parti) */
const reprenable = () => !!(D && !D.S.lib && D.S.on === 2 && D.runs[D.S.k] && pos(D.S, D.C, 0).ph);
function reprendre() { if (!reprenable()) return; D.S.at0 += Date.now() - D.S.fin; D.S.on = 1; D.S.fin = 0; D.runs[D.S.k].fin = 0; dern = ""; publier(); garder(); dessin(); clearInterval(iv); iv = setInterval(battre, 200); }
function pause() { if (!enCours()) return; const now = Date.now(); if (D.S.pz) { D.S.at0 += now - D.S.pz; D.S.pz = 0; } else D.S.pz = now; taire(); dern = ""; publier(); dessin(); }
let fermeture = false;
async function fermerPartage() { const ok = window.epsConfirm ? await epsConfirm("Le lien ne marchera plus. Les résultats reçus restent dans les carnets.", { titre: "Terminer le partage ?", oui: "Terminer" }) : confirm("Terminer le partage ?"); if (!ok || !D) return;
  fermeture = true; if (enCours()) finir(); fermeture = false; if (D.S.lib) Object.keys(D.runs).forEach(k => { if (actK({ k })) D.runs[k].fin = 1; }); enregistrer(); const d = D, c = cfg(); clearTimeout(pT); ++pubN; D = null; garder(); reduire(); toast("Partage terminé");
  /* les téléphones affichent « C'est terminé », puis plus rien n'est gardé en ligne */
  try { d.S.x = 1; d.S.at = Date.now(); await post(c.url, { key: c.key, bil: { put: [{ id: d.sid + "|st", parts: [await enc(d.sk, d.S)] }], del: [d.sid + "c|ct"] } }); } catch (e) {} }

/* ---------- sons de la tablette (programmés à l'entrée d'une phase) ---------- */
const taire = () => { sons.forEach(o => { try { o && o.stop(); } catch (e) {} }); sons = []; };
function sonner(p) { taire(); if (D.S.pz || !p.ph || !p.ph.s) return; const r = p.ph.s - p.e, nx = D.C.P[p.i + 1]; [3, 2, 1].forEach(k => { if (r - k > .05) sons.push(bip(660, .12, r - k)); }); sons.push(bip(!nx ? 1200 : nx.t === "rest" ? 440 : 990, nx ? .4 : .7, r)); }

/* ---------- écran de l'enseignant ---------- */
function panneau() { let o = document.getElementById("ctDir"); if (!o) { o = document.createElement("div"); o.id = "ctDir"; document.body.appendChild(o); o.addEventListener("click", clic); } o.style.display = ""; o._h = ""; dessin(); clearInterval(iv); iv = setInterval(battre, 200); try { navigator.wakeLock && navigator.wakeLock.request("screen").then(w => { o._wl = w; }).catch(() => {}); } catch (e) {} }
function reduire() { const o = document.getElementById("ctDir"); if (o) { o.style.display = "none"; try { o._wl && o._wl.release(); } catch (e) {} } if (!enCours()) clearInterval(iv); }
function battre() { if (!D) return clearInterval(iv); if (D.S.lib) { const L = tous(); document.querySelectorAll("#ctDir [data-ct]").forEach(z => { const g = L.find(x => x.n && x.n[1] === z.dataset.ct && vif(x)), t = g ? chrG(g) : "—"; if (z.textContent !== t) z.textContent = t; }); return; } if (!enCours()) return; const p = pos(D.S, D.C, Date.now()); if (!p.ph) return finir(); const k = D.S.k + p.i + (D.S.pz ? "p" : ""); if (k !== dern) { dern = k; sonner(p); dessin(); } const z = document.getElementById("ctdT"); if (z) z.textContent = p.ph.up ? mmss(p.e) : mmss(Math.ceil(p.ph.s - p.e)); }
const chrG = g => { const p = posG(g, Date.now()); return !p.ph ? "—" : (g.pz ? "Pause " : "") + (p.ph.up ? mmss(p.e) : mmss(Math.ceil(p.ph.s - p.e))); };
const COLP = { pret: "#FCE83A", work: "#8EE54A", rest: "#EE3A2C" };
const qte = (x, q) => q ? q + " " + (MESURE[x.u] || "") : "";
function dessin() { const o = document.getElementById("ctDir"); if (!o || o.style.display === "none" || !D) return; const Z = D.S, C = D.C, lib = !!Z.lib, run = enCours(), p = run ? pos(Z, C, Date.now()) : null, G = Object.values(D.got), GE = tous(), nt = p && C.P.slice(p.i + 1).find(x => x.t === "work");
  const exs = ph => ph && ph.it ? ph.it.map(([i, q]) => esc(C.it[i].n) + (q ? " <small>" + esc(qte(C.it[i], q)) + "</small>" : "")).join(" + ") : "";
  const K = CH(), liste = (K.length > 1 ? `<div class="cl md">${K.map((x, i) => `<button ${lib || run ? "disabled" : ""} data-j="${i}" class="${!lib && i === (D.j || 0) ? "on" : ""}">WOD ${i + 1} · ${esc(x.l.titre || "")}${i ? "<br><small>après " + mmss(x.r) + " de repos</small>" : ""}</button>`).join("")}</div>` : "") + (lib && K.length > 1 ? [D.C].concat(D.C.su || []) : [C]).map((C, i, A) => (A.length > 1 ? `<p style="margin:12px 0 4px"><b>WOD ${i + 1}</b> · ${esc(C.tete)}</p>` : "") + `<div class="wl">${C.it.map((x, i) => `<div><i>${i + 1}</i><b>${esc(x.n)}</b><span>${C.f === "intervalles" || C.tg && !x.fx ? "" : esc(qte(x, x.q))} N${x.v}</span></div>`).join("")}</div>`).join("");
  const g1 = run && p.ph ? `<div class="chr" style="background:${Z.pz ? "#8A9099" : COLP[p.ph.t]};color:${p.ph.t === "rest" && !Z.pz ? "#fff" : "#14171C"}"><small>${Z.pz ? "En pause" : esc(p.ph.lab)}</small><div class="t" id="ctdT">${p.ph.up ? mmss(p.e) : mmss(Math.ceil(p.ph.s - p.e))}</div><b>${p.ph.t === "work" ? exs(p.ph) || esc(C.tete) : nt && nt.it ? "Ensuite : " + exs(nt) : esc(C.tete)}</b></div>` : Z.on === 2 ? `<div class="chr" style="background:#26282D;color:#fff"><small>${esc(C.tete)}</small><div class="t" style="font-size:clamp(40px,6vw,80px)">Terminé</div><b>Les élèves notent leur ressenti</b></div>` : "";
  const rows = GE.filter(x => x.n).sort((a, b) => qui(a.n, D.noms).localeCompare(qui(b.n, D.noms), "fr")).map(x => { const C = CdG(x), act = actK(x), T = act ? Object.values(x.c) : [], r = T.reduce((a, y) => a + y[0], 0), n = T.reduce((a, y) => a + y[1], 0), pg = lib ? (act && x.at0 ? posG(x, Date.now()) : null) : p, ex = C.it[pg && pg.ph && pg.ph.it ? (pg.ph.it[Math.min(x.i, pg.ph.it.length - 1)] || [0])[0] : x.i] || {};
    const ou = !Z.k || (lib && act && !x.at0 && !x.done) ? "Prêt" : !act ? "En attente" : x.done || Z.on === 2 ? score(x, C) : x.rp ? "Récupère et compte" : (pg && !pg.i && C.j ? "Repos" : C.mode === "phase" ? esc(ex.n || "") : `Tour ${x.tr + 1} · ${esc(ex.n || "")}`);
    return `<tr><td><b>${esc(qui(x.n, D.noms))}</b></td><td>${x.o ? esc(x.o[1]) : "lui-même"}</td><td>${act && CH().length > 1 ? "WOD " + ((C.j || 0) + 1) + " · " : ""}${ou}</td>${lib ? `<td class="r" data-ct="${esc(x.n[1])}">${vif(x) ? chrG(x) : "—"}</td>` : ""}<td class="r">${r}</td><td class="n ${n ? "ko" : ""}">${n}</td><td class="r">${act && x.ra != null ? x.ra + "/10" : "—"}</td></tr>`; }).join("");
  const sans = G.filter(x => !x.n).length, pb = net === "ko" ? "Pas de réseau : nouvel essai en cours" : net === "cle" ? "Clé du partage refusée" : "";
  const html = `<div class="hd"><b>${K.length > 1 ? (lib ? K.length + " WOD" : "WOD " + ((D.j || 0) + 1) + "/" + K.length + " · " + esc(C.nom)) : esc(C.nom)}</b><span>${esc(C.th)} · ${esc(C.tete)}</span><em class="${pb ? "ko" : ""}">${pb || G.length + " téléphone" + (G.length > 1 ? "s" : "") + " connecté" + (G.length > 1 ? "s" : "")}</em><button data-c="min">Réduire</button><button data-c="fin">Terminer le partage</button></div>
   <div class="cp"><div class="g">${g1}
     ${run ? "" : `<div class="cl md"><button data-m="1" class="${lib ? "on" : ""}">Chacun son départ</button><button data-m="0" class="${lib ? "" : "on"}">Départ ensemble</button></div>`}
     <div class="bt">${lib ? "" : run ? `<button data-c="pause">${Z.pz ? "Reprendre" : "Pause"}</button><button data-c="stop" class="ko">Arrêter le WOD</button>` : `${reprenable() ? `<button data-c="rep" class="go">Reprendre</button>` : ""}<button data-c="go" class="${reprenable() ? "" : "go"}">${Z.on === 2 ? "Relancer le WOD" : "Lancer le WOD"}</button>`}<button data-c="qr" class="${qr ? "on" : ""}">QR code</button><button data-c="wod">Modifier le WOD</button></div>
     ${qr ? `<div class="qr"><div id="ctdQ"></div><p>Les élèves scannent ce code avec l'appareil photo, ${lib ? "choisissent leur nom et lancent leur chrono quand ils sont prêts. Un téléphone suffit pour deux" : "choisissent leur nom et l'élève qu'ils observent"}.</p><button data-c="copie">Copier le lien</button></div>` : ""}
     ${run ? "" : `<div class="cl">${classesCT().map(c => `<button data-cl="${esc(c.nom)}" class="${c.nom === D.cls ? "on" : ""}">${esc(c.nom)}</button>`).join("")}</div>`}${liste}</div>
   <div class="d">${rows ? `<table data-eps-nosort data-eps-nofreeze><tr><th>Élève</th><th>Compté par</th><th>Où il en est</th>${lib ? "<th>Chrono</th>" : ""}<th>Rep</th><th>No rep</th><th>Ressenti</th></tr>${rows}</table>` : `<p class="vd">Les élèves apparaissent ici dès qu'ils ont choisi leur nom.</p>`}${sans ? `<p class="vd">${sans} téléphone${sans > 1 ? "s" : ""} sans élève à compter.</p>` : ""}</div></div>`;
  if (o._h === html) return; o._h = html; const y = (o.querySelector(".d") || {}).scrollTop || 0; o.innerHTML = STY + html; const d = o.querySelector(".d"); if (d) d.scrollTop = y; if (qr) qrDessin(); }
let QSVG = "", QL = "";
function qrDessin() { const z = document.getElementById("ctdQ"); if (!z) return; const L = lien(); if (QSVG && QL === L) { z.innerHTML = QSVG; return; }
  const mk = () => { try { const q = new QRLib.QRCode(-1, QRLib.ECL.M); q.addData(L); q.make(); const n = q.getModuleCount(); let p = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z"; QL = L; QSVG = `<svg viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${p}"/></svg>`; const y = document.getElementById("ctdQ"); if (y) y.innerHTML = QSVG; } catch (e) { z.textContent = "QR code indisponible : copie le lien."; } };
  if (window.QRLib) mk(); else { const s = document.createElement("script"); s.src = "../vendor/qrlib.js"; s.onload = s.onerror = mk; document.head.appendChild(s); } }
async function clic(e) { e.stopPropagation(); const b = e.target.closest("button"); if (!b || !D) return; const c = b.dataset.c;
  if (b.dataset.cl) { if (b.dataset.cl === D.cls || (nVifs() && !confirm("Des élèves sont en plein WOD. Changer de classe ?"))) return; enregistrer(); D.got = {}; /* autre classe : les téléphones rechoisissent leur nom */ poserWod(D.l, b.dataset.cl); garder(); publier(true); return dessin(); }
  const sur = async t => !nVifs() || (window.epsConfirm ? await epsConfirm(nVifs() + " élève(s) en plein WOD : leur chrono s'arrête, ce qui est compté est gardé.", { titre: t, oui: "Continuer" }) : confirm(t));
  if (b.dataset.m) { const v = +b.dataset.m; if (v === (D.lib ? 1 : 0) || !(await sur("Changer de départ ?"))) return; enregistrer(); D.lib = v; LS.set("telLib", v); qr = true; poserWod(D.l, D.cls); garder(); publier(true); return dessin(); }
  if (b.dataset.j) { enregistrer(); poserWod(D.l, D.cls, +b.dataset.j); garder(); publier(true); return dessin(); }
  if (c === "wod") return enchainer(D.l, async l => { if (proche(D.l, l) && D.S.k) { const J = stLd().items["j|" + D.cls + "|" + auj()]; return J && !J.del && J.wod && (J.wod.items || []).length && proche(J.wod, l) ? wodLecon(l, D.cls) : direct(l); } if (await sur("Changer de WOD ?")) { enregistrer(); ouvrir(l, D.cls); } });
  if (c === "min") return reduire(); if (c === "go") return lancer(); if (c === "rep") return reprendre(); if (c === "pause") return pause(); if (c === "qr") { qr = !qr; return dessin(); } if (c === "fin") return fermerPartage();
  if (c === "stop") { const ok = window.epsConfirm ? await epsConfirm("Le chrono s'arrête sur tous les téléphones.", { titre: "Arrêter le WOD ?", oui: "Arrêter" }) : confirm("Arrêter le WOD ?"); if (ok) finir(); return; }
  if (c === "copie") { try { await navigator.clipboard.writeText(lien()); b.textContent = "Lien copié"; } catch (er) { const t = document.createElement("textarea"); t.value = lien(); document.body.appendChild(t); t.select(); try { document.execCommand("copy"); b.textContent = "Lien copié"; } catch (x) {} t.remove(); } } }
const STY = `<style>#ctDir{position:fixed;inset:0;z-index:2147483500;background:#1C1D21;color:#F1F2F4;font:15px/1.35 system-ui;display:flex;flex-direction:column}#ctDir button{min-height:46px;padding:0 16px;border:1.5px solid #4A4E57;background:#26282D;color:#F1F2F4;font:700 15px system-ui;border-radius:4px;cursor:pointer}#ctDir button.go{background:#86CB45;border-color:#86CB45;color:#0E1A06}#ctDir button.ko{background:#B3261E;border-color:#B3261E;color:#fff}#ctDir button.on{background:#F1F2F4;color:#14171C}
#ctDir .hd{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:8px 12px;background:#14171C}#ctDir .hd b{font-size:18px}#ctDir .hd span{color:#A3A8B1;flex:1;min-width:140px}#ctDir .hd em{font-style:normal;font-weight:700;color:#86CB45}#ctDir .hd em.ko{color:#FF8A7C}
#ctDir .cp{flex:1;min-height:0;display:grid;grid-template-columns:minmax(300px,5fr) 7fr}#ctDir .g,#ctDir .d{overflow:auto;padding:12px}#ctDir .d{border-left:1px solid #3A3D44}
#ctDir .chr{padding:12px 14px;text-align:center}#ctDir .chr small{font-size:17px;font-weight:700}#ctDir .chr .t{font:800 clamp(64px,11vw,150px)/1 system-ui;font-variant-numeric:tabular-nums}#ctDir .chr b{font-size:clamp(18px,2.2vw,28px);display:block;line-height:1.15}
#ctDir .bt,#ctDir .cl{display:flex;margin:10px 0}#ctDir .bt button{flex:1;border-radius:0;margin-right:-1.5px;min-height:56px;font-size:17px}#ctDir .cl{flex-wrap:wrap}#ctDir .md button{flex:1}#ctDir .cl button{border-radius:0;margin:0 -1.5px -1.5px 0}
#ctDir .qr{text-align:center}#ctDir #ctdQ{background:#fff;color:#14171C;max-width:min(100%,46vh);margin:0 auto;padding:6px}#ctDir #ctdQ svg{display:block;width:100%}#ctDir .qr p{margin:8px 0}
#ctDir .wl div{display:flex;gap:10px;padding:8px 2px;border-top:1px solid #3A3D44;font-size:16px}#ctDir .wl i{font-style:normal;color:#A3A8B1}#ctDir .wl b{flex:1}#ctDir .wl span{color:#A3A8B1}
#ctDir table{width:100%;border-collapse:collapse}#ctDir th{text-align:left;color:#A3A8B1;font-size:13px;padding:6px 8px}#ctDir td{padding:10px 8px;border-top:1px solid #3A3D44}#ctDir td.r,#ctDir td.n{font-weight:800;font-size:18px;font-variant-numeric:tabular-nums}#ctDir td.ko{color:#FF8A7C}#ctDir .vd{color:#A3A8B1}
@media(max-width:820px){#ctDir .cp{display:block;overflow:auto}#ctDir .g,#ctDir .d{overflow:visible}#ctDir .d{border:0;overflow-x:auto}}</style>`;
/* ---------- choisir un WOD ---------- */
const exsT = l => l.items.map(x => { const e = exParId(x.exId); return (+x.qte && l.format !== "intervalles" ? x.qte + (e.mesure === "temps" ? " s " : " ") : "") + (e.fr || e.en); });
function mesWod() { const X = CTP.xItems("wod").map(x => x.o).filter(w => w && Array.isArray(w.items)), L = X.map(wodEnLecon).concat(S.lecons), l = S.lecon; if (l.items.length && !S.lecons.some(x => x.id === l.id)) L.unshift(Object.assign({}, l, { titre: l.titre || "WOD en préparation" }));
  const ok = L.map(x => Object.assign({}, x, { items: (x.items || []).filter(i => exParId(i.exId)) })).filter(x => x.items.length && THEMES[x.theme] && FORMATS[x.format]), vu = new Set(); return { L: ok.filter(x => { const k = JSON.stringify([x.titre, x.format, x.items]); return !vu.has(k) && vu.add(k); }), ids: X.map(w => w.id) }; }
function choisir(cb, o) { o = o || {}; const M = mesWod(); let v = M.L.length ? "" : "R", L = []; const z = document.createElement("div"); z.id = "ctCh"; const old = document.getElementById("ctCh"); if (old) old.remove(); document.body.appendChild(z);
  const dw = () => { L = v ? WODS.filter(w => w.theme === v && !M.ids.includes(w.id) && CTP.wodOn(w) && !w.adapt).map(wodEnLecon).filter(l => l.items.length) : M.L;
    z.innerHTML = `<style>#ctCh{position:fixed;inset:0;z-index:2147483600;background:#1C1D21;color:#F1F2F4;font:16px/1.35 system-ui;display:flex;flex-direction:column}#ctCh button{font:700 16px system-ui;color:#F1F2F4;background:#26282D;border:1px solid #4A4E57;border-radius:0;min-height:48px;padding:0 14px;cursor:pointer}#ctCh .h{display:flex;gap:10px;align-items:center;padding:8px 12px;background:#14171C}#ctCh .h b{flex:1;font-size:19px}#ctCh .s{display:flex;padding:10px 12px 0}#ctCh .s button{flex:1;margin-right:-1px;padding:0 6px}#ctCh .s .on{background:#F1F2F4;color:#14171C}#ctCh .l{flex:1;overflow:auto;padding:10px 12px}#ctCh .l button{display:block;width:100%;text-align:left;margin:0 0 -1px;padding:10px 14px;border-left:6px solid var(--c)}#ctCh .l b{display:block;font-size:18px}#ctCh .l span{display:block;font-weight:500;color:#C9CDD3;font-size:15px}</style>
    <div class="h"><b>${esc(o.titre || "Choisir un WOD")}</b>${o.creer === false ? "" : `<button data-k="cr">Créer un WOD</button>`}<button data-k="x">Fermer</button></div><div class="s">${[["", "Mes WOD"]].concat(Object.keys(THEMES).map(k => [k, THEMES[k].nom])).map(([k, t]) => `<button data-v="${k}" class="${k === v ? "on" : ""}">${esc(t)}</button>`).join("")}</div>
    <div class="l">${L.map((l, i) => `<button data-i="${i}" style="--c:${{ R: "#3F86E8", M: "#A45BE0", C: "#E5493F" }[l.theme]}"><b>${esc(l.titre || "Sans nom")}</b><span>${esc(THEMES[l.theme].nom + " · " + texteWod(l).tete)}</span><span>${esc(exsT(l).join(", "))}</span></button>`).join("") || `<p>Tu n'as pas encore enregistré de WOD.</p>`}</div>`; };
  z.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if (d.v != null) { v = d.v; return dw(); } if (d.k === "x") return z.remove(); if (d.k === "cr") { z.remove(); reduire(); return voir("lecon"); } const l = L[+d.i]; if (l) { z.remove(); cb(seul(l)); } });
  dw(); }
/* ---------- plusieurs WOD dans la leçon (08/12/2026, « mettre plusieurs WOD dans la leçon avec un temps de repos entre les deux ») ----------
   Un WOD porte la suite de la leçon : l.suite = [{ r: repos en secondes avant ce WOD, l: WOD }]. Le même objet passe partout (leçon du jour `j|`, préparation, lancement, téléphones).
   seul(l) = le WOD sans sa suite ; chaine(l) = [{ r, l }] ; enchainer(l, cb, o) = fenêtre « WOD de la leçon » (ajouter, monter, retirer, régler le repos). */
/* WOD de la leçon en cours de modification dans « Créer un WOD » : finMod(true) le remet dans la leçon */
let WL = null; function finMod(ok) { const W = WL; if (!W) return; if (ok && !S.lecon.items.length) return toast("Ajoute d'abord des exercices"); WL = null; const w = ok ? S.lecon : null; S.lecon = W.old; sauver(); W.fin(w); }
const seul = l => { const x = JSON.parse(JSON.stringify(l)); delete x.suite; return x; };
const chaine = l => [{ r: 0, l: seul(l) }].concat((Array.isArray(l.suite) ? l.suite : []).filter(x => x && x.l && (x.l.items || []).length).map(x => ({ r: Math.max(0, +x.r || 0), l: seul(x.l) })));
const dureeW = l => contenu(l).P.slice(1).reduce((a, x) => a + x.s, 0), dureeT = l => { const m = Math.round(dureeW(l) / 60); return !m ? "à son rythme" : (/^(fortime|echelle)$/.test(l.format) ? "jusqu'à " : "") + m + " min"; };
function enchainer(l, cb, o) { o = o || {}; if (!l || !(l.items || []).length) return choisir(x => enchainer(x, cb, o), o); const L = chaine(l), PAS = t => /travail/i.test(t) ? 5 : /\(s\)/.test(t) ? 10 : 1, RP = Math.max(0, +prm("ct_repos_wod", "Repos proposé entre deux WOD de la leçon (s)", 180) || 0), old = document.getElementById("ctEn"); if (old) old.remove(); const z = document.createElement("div"); z.id = "ctEn"; document.body.appendChild(z);
  const dw = () => { const y = (z.querySelector(".l") || {}).scrollTop || 0, tot = Math.round(L.reduce((a, x, i) => a + (i ? x.r : 0) + dureeW(x.l), 0) / 60), sr = L.some(x => !dureeW(x.l));
    z.innerHTML = `<style>#ctEn{position:fixed;inset:0;z-index:2147483590;background:#1C1D21;color:#F1F2F4;font:16px/1.35 system-ui;display:flex;flex-direction:column}#ctEn button{font:700 16px system-ui;color:#F1F2F4;background:#26282D;border:1px solid #4A4E57;border-radius:0;min-height:48px;padding:0 14px;cursor:pointer}#ctEn button:disabled{opacity:.35}#ctEn .h{display:flex;align-items:center;gap:10px;padding:8px 12px;background:#14171C}#ctEn .h b{flex:1;font-size:19px}#ctEn .l{flex:1;overflow:auto;padding:12px;width:100%;max-width:820px;margin:0 auto;box-sizing:border-box}#ctEn .w{border:1px solid #4A4E57;border-left:6px solid var(--c);background:#26282D;padding:10px 14px}#ctEn .w>b{display:block;font-size:18px}#ctEn .w>span{display:block;color:#C9CDD3;font-size:15px}#ctEn .s{display:flex;margin-top:8px}#ctEn .s button{margin-right:-1px;min-height:44px;background:#1C1D21;font-size:15px}#ctEn .r{display:flex;align-items:center;padding:10px 0 10px 20px}#ctEn .r span{flex:1;font-weight:700}#ctEn .r button{width:60px;font-size:24px;padding:0}#ctEn .r b{min-width:86px;text-align:center;font:800 24px/46px system-ui;border:1px solid #4A4E57;border-width:1px 0;font-variant-numeric:tabular-nums}#ctEn .p{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:8px}#ctEn .p div{display:flex;align-items:center}#ctEn .p span{margin-right:8px;font-size:15px;color:#C9CDD3}#ctEn .p button{width:48px;min-height:44px;padding:0;font-size:22px;background:#1C1D21}#ctEn .p b{min-width:54px;text-align:center;font:800 18px/42px system-ui;border:1px solid #4A4E57;border-width:1px 0;font-variant-numeric:tabular-nums}#ctEn .a{width:100%;margin-top:12px;min-height:56px}#ctEn .b{display:flex;align-items:center;gap:12px;padding:10px 12px;background:#14171C}#ctEn .b span{flex:1;color:#C9CDD3}#ctEn .b button{background:#86CB45;border-color:#86CB45;color:#0E1A06;min-height:56px;padding:0 34px;font-size:18px}</style>
    <div class="h"><b>${esc(o.titre || "WOD de la leçon")}</b><button data-k="x">Annuler</button></div><div class="l">${L.map((x, i) => (i ? `<div class="r"><span>Repos avant le WOD ${i + 1}</span><button data-m="${i}" aria-label="Moins 30 s">−</button><b>${mmss(x.r)}</b><button data-p="${i}" aria-label="Plus 30 s">+</button></div>` : "") +
      `<div class="w" style="--c:${{ R: "#3F86E8", M: "#A45BE0", C: "#E5493F" }[x.l.theme]}"><b>${L.length > 1 ? "WOD " + (i + 1) + " · " : ""}${esc(x.l.titre || "Sans nom")}</b><span>${esc(THEMES[x.l.theme].nom + " · " + texteWod(x.l).tete)} · ${dureeT(x.l)}</span><span>${esc(exsT(x.l).join(", "))}</span><div class="p">${FORMATS[x.l.format].p.map(([k, t]) => `<div><span>${esc(t.replace(/ \((s|min)\)/, ""))}</span><button data-q="${i}:${k}:-1" aria-label="Moins">−</button><b>${params(x.l)[k]}${/\(s\)/.test(t) ? " s" : /\(min\)/.test(t) ? " min" : ""}</b><button data-q="${i}:${k}:1" aria-label="Plus">+</button></div>`).join("")}</div><div class="s">${o.mod ? `<button data-e="${i}">Modifier les exercices</button>` : ""}<button data-c="${i}">Changer</button>${L.length > 1 ? `<button data-u="${i}" ${i ? "" : "disabled"}>Monter</button><button data-d="${i}" ${i < L.length - 1 ? "" : "disabled"}>Descendre</button><button data-s="${i}">Retirer</button>` : ""}</div></div>`).join("")}
      <button class="a" data-k="add" ${L.length >= 6 ? "disabled" : ""}>Ajouter un WOD</button></div>
    <div class="b"><span>${L.length > 1 ? L.length + " WOD · " : ""}${tot ? tot + " min" + (L.length > 1 ? " repos compris" : "") : ""}${sr && tot ? ", hors circuit à son rythme" : ""}</span><button data-k="ok">Valider</button></div>`; z.querySelector(".l").scrollTop = y; };
  const ech = (i, j) => { const t = L[i].l; L[i].l = L[j].l; L[j].l = t; };
  z.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.k === "x") return z.remove(); if (d.k === "ok") { const r = L[0].l; if (L.length > 1) r.suite = L.slice(1); z.remove(); return cb(r); }
    if (d.k === "add") return choisir(w => { L.push({ r: RP, l: w }); dw(); z.querySelector(".l").scrollTop = 1e5; }, { titre: "Ajouter le WOD " + (L.length + 1), creer: false });
    if (d.c) return choisir(w => { L[+d.c].l = w; dw(); }, { creer: false });
    if (d.e) { const i = +d.e; WL = { i, n: L.length, old: S.lecon, fin: w => { if (w) L[i].l = seul(w); const r = L[0].l; delete r.suite; if (L.length > 1) r.suite = L.slice(1); try { EPST.cur.go("suivi"); } catch (er) {} setTimeout(() => enchainer(r, cb, o), 700); } }; S.lecon = JSON.parse(JSON.stringify(L[i].l)); S.conseil = null; sauver(); z.remove(); return voir("lecon"); }
    if (d.q) { const [i, k, v] = d.q.split(":"), w = L[+i].l, t = (FORMATS[w.format].p.find(x => x[0] === k) || [])[1] || "", s = PAS(t), P = w.params = Object.assign({}, w.params, params(w)); P[k] = Math.max(/r[ée]cup|repos/i.test(t) ? 0 : s, (+P[k] || 0) + s * +v); }
    if (d.m) L[+d.m].r = Math.max(0, L[+d.m].r - 30); if (d.p) L[+d.p].r = Math.min(1200, L[+d.p].r + 30); if (d.u) ech(+d.u, +d.u - 1); if (d.d) ech(+d.d, +d.d + 1); if (d.s) L.splice(+d.s, 1); dw(); });
  dw(); }
const nomCh = l => chaine(l).map(x => x.l.titre || "WOD").join(" + ");
/* ouvre un écran de l'appli depuis le Suivi, sans l'écran Leçons par-dessus */
function voir(o) { try { ctsFermer(); EPST.cur.go("seq"); } catch (e) {} setTimeout(() => { try { if (window.EPSLC && EPSLC.close) EPSLC.close(); } catch (e) {} aller(o); scrollTo(0, 0); }, 250); }
/* WOD de la leçon d'une classe : imposé aux tablettes ce jour-là (même enregistrement que « WOD de la leçon ») */
function poserJour(cls, l, date) { const id = "j|" + cls + "|" + (date || auj()), a = stLd().items[id], w = JSON.parse(JSON.stringify(l)); delete w.jour; delete w.gen; stPut(id, Object.assign({ consigne: "" }, a && !a.del ? a : {}, { c: cls, date: date || auj(), titre: l.titre || "WOD", mode: "impose", theme: w.theme, format: w.format, wod: w })); }
/* lancement et préparation de leçon (eps-lecons.js) : {nom, txt, fmt, min, l} */
window.epsWodChoix = (cb, l0) => { if (typeof l0 === "string") { const J = stLd().items["j|" + l0 + "|" + auj()]; l0 = J && !J.del ? J.wod : null; }
  enchainer(l0, l => cb(infoW(l)), { creer: false }); };
function infoW(l) { const K = chaine(l), f = x => ({ fortime: "For time" }[x.format] || FORMATS[x.format].nom), n = K.length > 1;
    return { nom: nomCh(l), txt: K.map((x, i) => (n ? (i ? "Repos " + mmss(x.r) + "\n" : "") + "WOD " + (i + 1) + " · " + f(x.l) + " :\n" : "") + exsT(x.l).join("\n")).join("\n"), fmt: n ? K.length + " WOD" : f(l), min: Math.round(K.reduce((a, x) => a + x.r + (dureeW(x.l) || 900), 0) / 60), l }; }
window.epsWodJour = poserJour; window.epsWodLecon = wodLecon;
/* reprise après un rechargement de la page : le relevé continue, un WOD en cours garde son chrono */
setTimeout(() => { if (D && typeof estProf === "function" && estProf()) { boucle(); if (enCours()) iv = setInterval(battre, 200); } }, 3000);
window.CTD = { ouvrir, choisir, enchainer, modif: () => WL, finMod, chaine, seul, wodLecon, poserJour, voir, lives, actif: () => !!D, lien, contenu, pos, _d: () => D };
})();
