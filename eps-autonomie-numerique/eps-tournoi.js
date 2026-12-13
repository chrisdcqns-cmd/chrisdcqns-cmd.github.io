/* EPS – Autonomie et numérique : 🏆 MOTEUR COMMUN DU TOURNOI (sorti de tournoi/index.html le 13/12/2026, demande de l'enseignant :
   « pas de doublons, relier ce qui doit l'être »). Même code qu'avant, sans l'affichage : la page Tournoi et les applis d'activité
   (Tennis de table : montée-descente et compteur de l'arbitre) s'en servent. Magasin « eps.tournoi.v1 » (tn|) ; voir l'en-tête de tournoi/index.html.
   Une tablette de terrain n'écrit jamais le tournoi : elle dépose le score de son match dans s|<tournoi>|<match> (scPut / scSet),
   la tablette de l'enseignant le reprend (applyScores) et fait avancer le tournoi (finish → rotation de la montée-descente…). */
(function () {
  "use strict";
  if (window.EPSTN && window.EPSTN.applyScores) return;
  var K = "eps.tournoi.v1", PRE = "tn|";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function ld() { var V; try { V = JSON.parse(localStorage.getItem(K) || "null"); } catch (e) {} if (!V || !V.items) V = { items: {}, pend: {}, since: 0 }; V.pend = V.pend || {}; return V; }
  function put(it) { var V = ld(), old = V.items[it.id]; it.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; try { localStorage.setItem(K, JSON.stringify(V)); } catch (e) {} try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} }
  function all() { var I = ld().items; return Object.keys(I).map(function (k) { return I[k]; }).filter(function (o) { return o && !o.del && o.k === "t"; }); }
  function one(id) { var o = ld().items[id]; return o && !o.del ? o : null; }
  /* tablette de l'enseignant = mode enseignant ouvert (même règle que quiz/ et tactique/ : eps-home.js ne pose pas
     « eps-teach » sur les pages outils, l'ancien test ne voyait donc jamais l'enseignant) */
  function isT() { try { if (document.documentElement.classList.contains("eps-teach")) return true; return Date.now() < +(localStorage.getItem("eps.teach.until") || 0); } catch (e) { return false; } }
  /* ---------- 🧭 pilotage par la tablette de l'enseignant (29/11/2026) ----------
     Seule la tablette de l'enseignant fait avancer le tournoi (élément t…). Une tablette de terrain (élève) n'écrit
     jamais le tournoi : elle dépose le score de SON match dans un élément à part s|<tournoi>|<match>
     {k:"sc", t, m, c, sa, sb, bo, or, fin} (valeurs absolues), que la tablette de l'enseignant reprend (applyScores)
     puis efface. Deux terrains qui marquent en même temps ne s'écrasent donc plus. */
  function scId(tid, mid) { return "s|" + tid + "|" + mid; }
  function scOf(tid, mid) { var o = ld().items[scId(tid, mid)]; return o && !o.del && o.k === "sc" ? o : null; }
  function vw(T, m) { var s = m.st === "jeu" ? scOf(T.id, m.id) : null; if (!s) return m;
    return { id: m.id, a: m.a, b: m.b, c: m.c, at: m.at, st: m.st, rd: m.rd, sa: +s.sa || 0, sb: +s.sb || 0, bo: s.bo || { a: 0, b: 0 }, or: s.or || "", fin: s.fin || 0, pend: 1 }; }
  function scPut(T, m, f) { var v = vw(T, m), s = { id: scId(T.id, m.id), k: "sc", t: T.id, m: m.id, c: m.c, sa: +v.sa || 0, sb: +v.sb || 0, bo: { a: (v.bo && v.bo.a) || 0, b: (v.bo && v.bo.b) || 0 }, or: v.or || "", fin: v.fin || 0, at: Date.now() };
    if (s.fin) return; f(s); put(s); }
  function applyScores() { if (!isT()) return 0; var I = ld().items, by = {}, n = 0;
    Object.keys(I).forEach(function (k) { var s = I[k]; if (s && !s.del && s.k === "sc" && s.t) (by[s.t] = by[s.t] || []).push(s); });
    Object.keys(by).forEach(function (tid) { var T = one(tid), L = by[tid].sort(function (a, b) { return (a.u || 0) - (b.u || 0); }), mod = 0;
      if (T && !T.fin) L.forEach(function (s) { var m = T.M.filter(function (x) { return x.id === s.m; })[0]; if (!m || m.st !== "jeu") return;
        m.sa = +s.sa || 0; m.sb = +s.sb || 0; m.bo = s.bo || m.bo; if (s.or) m.or = s.or; if (s.fin || s.or) finish(T, m); mod = 1; });
      if (mod) put(T); L.forEach(function (s) { put({ id: s.id, del: 1 }); }); n += L.length; });
    return n; }
  /* terrain de cette tablette (élève) : gardé sur l'appareil, par tournoi */
  function terGet(tid) { try { return +(JSON.parse(localStorage.getItem("eps.tournoi.ter") || "{}")[tid] || 0); } catch (e) { return 0; } }
  function terSet(tid, n) { try { var o = JSON.parse(localStorage.getItem("eps.tournoi.ter") || "{}"); o[tid] = n; localStorage.setItem("eps.tournoi.ter", JSON.stringify(o)); } catch (e) {} }
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1800); }
  function shuffle(A) { A = A.slice(); for (var i = A.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = A[i]; A[i] = A[j]; A[j] = t; } return A; }
  /* ---------- moteur ---------- */
  function nm(T, id) { var p = T.P.filter(function (x) { return x.id === id; })[0]; return p ? p.n : "?"; }
  function free(T) { var busy = {}; T.M.forEach(function (m) { if (m.st === "jeu") { busy[m.a] = 1; busy[m.b] = 1; } }); return busy; }
  function courtsBusy(T) { var c = {}; T.M.forEach(function (m) { if (m.st === "jeu" && m.c) c[m.c] = 1; }); return c; }
  function newMatch(T, a, b, c, rd) { var m = { id: uid(), a: a, b: b, sa: 0, sb: 0, c: c || 0, st: c ? "jeu" : "att", rd: rd || T.rd || 1, bo: { a: 0, b: 0 }, at: Date.now() }; T.M.push(m); return m; }
  function freeCourt(T) { var b = courtsBusy(T); for (var c = 1; c <= T.o.terrains; c++) if (!b[c]) return c; return 0; }
  /* lance les matchs en attente sur les terrains libres (poules, suisse) */
  function fill(T) { var busy = free(T), cb = courtsBusy(T); T.M.forEach(function (m) { if (m.st !== "att" || busy[m.a] || busy[m.b]) return; var c = T.o.pt && m.pl != null ? (cb[m.pl + 1] ? 0 : m.pl + 1) : freeCourt(T); if (!c) return; cb[c] = 1; m.c = c; m.st = "jeu"; m.at = Date.now(); busy[m.a] = busy[m.b] = 1; }); }
  function start(T) { T.M = []; T.rd = 1; var ids = shuffle(T.P.map(function (p) { return p.id; }));
    if (T.fmt === "roi") { T.q = ids.slice(); for (var c = 1; c <= T.o.terrains && T.q.length >= 2; c++) newMatch(T, T.q.shift(), T.q.shift(), c); }
    else if (T.fmt === "md") { T.q = []; var n = Math.min(T.o.terrains, Math.floor(ids.length / 2)); T.o.terrains = n; for (var k = 1; k <= n; k++) newMatch(T, ids[(k - 1) * 2], ids[(k - 1) * 2 + 1], k); T.q = ids.slice(n * 2); }
    else if (T.fmt === "poule") { var g = Math.max(1, Math.min(T.o.pt ? +T.o.terrains || 1 : +T.o.poules || 1, Math.floor(ids.length / 2))), G = []; /* o.pt (13/12/2026) : une poule par terrain, chacun reste sur son terrain : on compte facilement */ for (var i = 0; i < g; i++) G.push([]);
      ids.forEach(function (id, i) { var r = Math.floor(i / g), x = r % 2 ? g - 1 - (i % g) : i % g; G[x].push(id); }); T.G = G;
      /* méthode de Berger : rondes de la poule, matchs mis à la suite */
      var rounds = []; G.forEach(function (gp, gi) { var L = gp.slice(); if (L.length % 2) L.push(null); var n2 = L.length; for (var r = 0; r < n2 - 1; r++) { rounds[r] = rounds[r] || []; for (var j = 0; j < n2 / 2; j++) { var a = L[j], b = L[n2 - 1 - j]; if (a && b) rounds[r].push([a, b, gi]); } L.splice(1, 0, L.pop()); } });
      rounds.forEach(function (R, r) { R.forEach(function (p) { newMatch(T, p[0], p[1], 0, r + 1).pl = p[2]; }); }); fill(T); }
    else if (T.fmt === "suisse") { pairSwiss(T); }
    else if (T.fmt === "atp") { T.lad = ids.slice(); }
    T.fin = 0; }
  function pairSwiss(T) { var C = classement(T).map(function (r) { return r.id; }), met = {}, out = [], used = {};
    T.M.forEach(function (m) { met[m.a + "|" + m.b] = met[m.b + "|" + m.a] = 1; });
    for (var i = 0; i < C.length; i++) { var a = C[i]; if (used[a]) continue; var b = null;
      for (var j = i + 1; j < C.length; j++) if (!used[C[j]] && !met[a + "|" + C[j]]) { b = C[j]; break; }
      if (!b) for (var j2 = i + 1; j2 < C.length; j2++) if (!used[C[j2]]) { b = C[j2]; break; }
      used[a] = 1; if (b) { used[b] = 1; out.push([a, b]); } else T.bye = (T.bye || []).concat([{ id: a, rd: T.rd }]); }
    out.forEach(function (p) { newMatch(T, p[0], p[1], 0, T.rd); }); fill(T); }
  function ptsOf(T, m, side) { var o = T.o, w = winner(m); if (!w) return +o.pn || 0; if (w !== side) return +o.pd || 0; return m.or === side && o.or && o.or.on ? (+o.or.pts || 2) : (+o.pv || 0); }
  function winner(m) { if (m.or) return m.or; return m.sa > m.sb ? "a" : m.sb > m.sa ? "b" : ""; }
  function classement(T) { var R = {}; T.P.forEach(function (p) { R[p.id] = { id: p.id, n: p.n, j: 0, v: 0, nul: 0, d: 0, pts: 0, pp: 0, pc: 0, or: 0, bo: 0 }; });
    T.M.forEach(function (m) { if (m.st !== "fin") return; ["a", "b"].forEach(function (s) { var r = R[m[s]]; if (!r) return; var o = s === "a" ? "b" : "a", w = winner(m);
      r.j++; r.pp += +m["s" + s] || 0; r.pc += +m["s" + o] || 0; if (!w) r.nul++; else if (w === s) { r.v++; if (m.or === s) r.or++; } else r.d++;
      r.pts += ptsOf(T, m, s); var b = (m.bo && m.bo[s]) || 0; r.bo += b; if (T.o.bonus && T.o.bonus.on) r.pts += b * (+T.o.bonus.pts || 1); }); });
    (T.bye || []).forEach(function (x) { if (R[x.id]) { R[x.id].pts += +T.o.pv || 0; R[x.id].v++; } });
    var L = Object.keys(R).map(function (k) { return R[k]; });
    if (T.fmt === "atp" && T.lad) return T.lad.map(function (id) { return R[id]; }).filter(Boolean);
    if (T.fmt === "md") { var lvl = {}; T.M.filter(function (m) { return m.st === "jeu" || m.st === "fin"; }).forEach(function (m) { lvl[m.a] = lvl[m.b] = m.c; }); L.forEach(function (r) { r.lv = lvl[r.id] || 99; }); }
    return L.sort(function (a, b) { return (T.fmt === "md" ? a.lv - b.lv : 0) || b.pts - a.pts || b.v - a.v || (b.pp - b.pc) - (a.pp - a.pc) || b.pp - a.pp || a.n.localeCompare(b.n, "fr"); }); }
  /* fin d'un match : suite selon le format */
  function finish(T, m) { m.st = "fin"; m.end = Date.now(); var w = winner(m), W = w ? m[w] : null, Lz = w ? m[w === "a" ? "b" : "a"] : null, c = m.c;
    if (T.fmt === "roi") { if (!W) { T.q.push(m.a, m.b); } else {
        var st = (T.streak = T.streak || {}); st[W] = (st[W] || []).concat([Lz]).filter(function (x, i, A) { return A.indexOf(x) === i; }); st[Lz] = [];
        T.q.push(Lz); var tdm = T.o.tdm && st[W].length >= T.P.length - 1;
        if (tdm) { st[W] = []; T.q.push(W); toast("🌍 Tour du monde : " + nm(T, W) + " a battu tout le monde !"); if (T.q.length >= 2) newMatch(T, T.q.shift(), T.q.shift(), c); }
        else if (T.q.length) newMatch(T, W, T.q.shift(), c); } }
    else if (T.fmt === "md") { if (T.M.filter(function (x) { return x.st === "jeu"; }).length === 0) rotMD(T); }
    else if (T.fmt === "poule") fill(T);
    else if (T.fmt === "suisse") { fill(T); if (!T.M.some(function (x) { return x.st !== "fin"; }) && T.rd < (+T.o.rondes || 3)) { T.rd++; pairSwiss(T); } }
    else if (T.fmt === "atp" && W && m.def === W) { var ia = T.lad.indexOf(W), ib = T.lad.indexOf(Lz); if (ia > ib) { T.lad.splice(ia, 1); T.lad.splice(ib, 0, W); } } }
  function rotMD(T) { var n = T.o.terrains, last = {}; T.M.forEach(function (m) { if (m.rd === T.rd) last[m.c] = m; }); var up = {}, down = {};
    for (var c = 1; c <= n; c++) { var m = last[c]; if (!m) continue; var w = winner(m) || (Math.random() < .5 ? "a" : "b"), W = m[w], L = m[w === "a" ? "b" : "a"];
      (up[c === 1 ? 1 : c - 1] = up[c === 1 ? 1 : c - 1] || []).push(W); (down[c === n ? n : c + 1] = down[c === n ? n : c + 1] || []).push(L); }
    T.rd++; var bench = T.q || [];
    for (var k = 1; k <= n; k++) { var A = (up[k] || []).concat(down[k] || []);
      if (k === n && bench.length) { var out = A.pop(); A.push(bench.shift()); bench.push(out); }
      if (A.length >= 2) newMatch(T, A[0], A[1], k, T.rd); }
    T.q = bench; }
  function undoLast(T) { var L = T.M.filter(function (m) { return m.st === "fin"; }).sort(function (a, b) { return (b.end || 0) - (a.end || 0); })[0]; if (!L) return false;
    if (T.fmt !== "poule" && T.fmt !== "suisse" && T.fmt !== "atp") { toast("Annulation possible seulement pour le dernier score en poules, ronde suisse et défis."); return false; }
    if (T.fmt === "suisse" && T.M.some(function (m) { return m.rd > L.rd; })) { toast("La ronde suivante a commencé."); return false; }
    L.st = L.c ? "jeu" : "att"; delete L.end; return true; }
  /* score absolu déposé par une appli (Tennis de table) pour le match mid du tournoi tid : {sa, sb, fin} */
  function scSet(tid, mid, o) { var T = one(tid); if (!T) return false; var m = T.M.filter(function (x) { return x.id === mid; })[0]; if (!m || m.st !== "jeu") return false;
    put({ id: scId(tid, mid), k: "sc", t: tid, m: mid, c: m.c, sa: +o.sa || 0, sb: +o.sb || 0, bo: o.bo || { a: 0, b: 0 }, or: o.or || "", fin: o.fin ? 1 : 0, at: Date.now() }); return true; }
  function boot() { try { if (window.EPSD && EPSD.store) { EPSD.store({ pre: PRE, key: K }); return; } } catch (e) {} setTimeout(boot, 400); }
  boot();
  window.EPSTN = { K: K, PRE: PRE, esc: esc, uid: uid, ld: ld, put: put, all: all, one: one, isT: isT, scId: scId, scOf: scOf, vw: vw, scPut: scPut, applyScores: applyScores, terGet: terGet, terSet: terSet, toast: toast, shuffle: shuffle, nm: nm, free: free, courtsBusy: courtsBusy, newMatch: newMatch, freeCourt: freeCourt, fill: fill, start: start, pairSwiss: pairSwiss, ptsOf: ptsOf, winner: winner, classement: classement, finish: finish, rotMD: rotMD, undoLast: undoLast, scSet: scSet };
})();
