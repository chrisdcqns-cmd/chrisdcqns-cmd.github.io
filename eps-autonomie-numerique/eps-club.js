/* EPS – Autonomie et numérique : 🏟 Mode club des sports collectifs (06/12/2026, demande de l'enseignant).
   D'après les fonctionnements en club décrits en EPS (bac pro basket-ball de l'académie de Dijon, AEEPS, Sport Education de Siedentop) :
   - des CLUBS stables sur la séquence, chacun avec une équipe A et une équipe B (C en option) ; l'enseignant compose, puis des changements
     restent possibles (entre A et B, ou entre clubs = mercato), chacun noté avec son motif une fois la composition validée ;
   - une rencontre de clubs = A contre A et B contre B ; le score du club est la somme ; classement des clubs sur la séquence ;
   - l'équipe qui ne joue pas observe, coache ou arbitre (rotation des rencontres de l'appli).
   L'appli fournit window.epsClubApp = { sport, members(cls) → [{k, n}], absent(cls, k), teams(cls) → [{id, club, nom}],
     setTeams(cls, [{club, nom, col, k:[clés]}]), results(cls) → [{day, a, b, sa, sb}], plan(cls), redraw() }.
   Ses équipes deviennent celles des clubs (tablettes, matchs, terrains : rien à refaire) ; ses rencontres se font par EPSCLUB.schedule.
   Données : eps.club.v1 (préfixe « cb| », synchronisées) : c|<appli>|<classe> = {on, k, ab, lock, clubs:[{id, nom, col, cap, t:[[clés A],[clés B]…]}], hist:[…]}. */
(function () {
  if (window.EPSCLUB) return;
  var MA = location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/), APP = MA ? MA[1] : "app", K = "eps.club.v1", L3 = "ABC";
  function A() { return window.epsClubApp || null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function ld() { var v = jget(K, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
  function put(it) { var V = ld(), o = V.items[it.id]; it.u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; try { localStorage.setItem(K, JSON.stringify(V)); } catch (e) {} try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function frD(d) { var p = String(d || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : d; }
  function toast(t) { var d = document.createElement("div"); d.className = "ecb-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }

  /* ---------- paramètres (⚙ Réglages → 🎛 Paramètres, section « Mode club ») ---------- */
  function P(id, def, type, label) { try { return window.EPSP ? EPSP.p({ id: id, sec: "Mode club", label: label, type: type, def: def }) : def; } catch (e) { return def; } }
  function noms() { return P("club_noms", ["Les Aigles", "Les Lynx", "Les Requins", "Les Panthères", "Les Faucons", "Les Loups", "Les Ours", "Les Cobras"], "list", "Noms proposés pour les clubs (un par ligne ; modifiables ensuite dans chaque club)"); }
  function couleurs() { var L = P("club_couleurs", ["#D64545", "#2F6FDB", "#E0A800", "#2E9E5B", "#E8701A", "#8A3FD1", "#14171C", "#0E7490"], "list", "Couleurs des clubs (#RRVVBB, une par ligne)"); return (L || []).filter(function (c) { return /^#[0-9a-f]{6}$/i.test(String(c).trim()); }).map(function (c) { return String(c).trim(); }); }
  function motifs() { return P("club_motifs", ["Mi-temps : choix du club", "Rééquilibrer le rapport de force", "Absence", "Blessure ou dispense", "Mercato entre clubs", "Entente dans l'équipe"], "list", "Motifs proposés pour un changement de joueur"); }
  function pts() { var v = String(P("club_pts", "3 ; 2 ; 1", "text", "Points d'une rencontre de clubs : victoire ; nul ; défaite")).split(/[;,\s]+/).map(function (x) { return parseFloat(String(x).replace(",", ".")); }).filter(function (x) { return !isNaN(x); }); while (v.length < 3) v.push([3, 2, 1][v.length]); return v.slice(0, 3); }
  function mercato() { return +P("club_mercato", 1, "number", "Mercato : échanger un joueur entre deux clubs après validation de la composition (1 = oui, 0 = non)") !== 0; }

  /* ---------- données ---------- */
  function idOf(cls) { return "c|" + APP + "|" + norm(cls); }
  function getC(cls) { var o = ld().items[idOf(cls)]; o = o && !o.del ? JSON.parse(JSON.stringify(o)) : { id: idOf(cls), app: APP, cls: cls, on: 0, k: 2, ab: "niv", lock: 0, clubs: [], hist: [] };
    o.clubs = Array.isArray(o.clubs) ? o.clubs.filter(function (c) { return c && c.id; }) : []; o.hist = Array.isArray(o.hist) ? o.hist : []; o.k = o.k === 3 ? 3 : 2;
    o.clubs.forEach(function (c) { c.t = Array.isArray(c.t) ? c.t : []; while (c.t.length < o.k) c.t.push([]); c.t = c.t.map(function (x) { return Array.isArray(x) ? x : []; }); }); return o; }
  function members(cls) { var a = A(); try { return a ? (a.members(cls) || []).filter(function (m) { return m && m.k != null; }) : []; } catch (e) { return []; } }
  function absent(cls, k) { var a = A(); try { return !!(a && a.absent && a.absent(cls, k)); } catch (e) { return false; } }
  function where(c, k) { for (var i = 0; i < c.clubs.length; i++) for (var j = 0; j < c.clubs[i].t.length; j++) if (c.clubs[i].t[j].indexOf(k) >= 0) return { ci: i, ti: j }; return null; }
  function take(c, k) { c.clubs.forEach(function (cl) { cl.t.forEach(function (t) { var i = t.indexOf(k); if (i >= 0) t.splice(i, 1); }); if (cl.cap === k) cl.cap = ""; }); }
  function place(c, k, ci, ti) { var w = where(c, k), cap = w && c.clubs[w.ci].cap === k && w.ci === ci; take(c, k); if (ci >= 0 && c.clubs[ci]) { c.clubs[ci].t[ti].push(k); if (cap) c.clubs[ci].cap = k; } }
  function lab(c, w) { return w ? c.clubs[w.ci].nom + " · " + L3[w.ti] : "Sans club"; }
  function teamsOf(c) { var out = []; c.clubs.forEach(function (cl) { cl.t.forEach(function (t, j) { if (j < c.k && t.length) out.push({ club: cl.id + ":" + L3[j], nom: cl.nom + " " + L3[j], col: cl.col, k: t.slice() }); }); }); return out; }
  function save(c, quiet) { put(c); if (c.on) { var a = A(); try { if (a && a.setTeams) a.setTeams(c.cls, teamsOf(c)); } catch (e) { console.warn(e); } try { if (a && a.redraw && !quiet) a.redraw(); } catch (e) {} } }
  function setClubs(c, n) { var N = noms(), C = couleurs(); while (c.clubs.length < n) { var i = c.clubs.length, used = c.clubs.map(function (x) { return x.nom; }), nm = N.filter(function (x) { return used.indexOf(x) < 0; })[0] || ("Club " + (i + 1)); c.clubs.push({ id: "k" + uid(), nom: nm, col: C[i % C.length] || "#6A6F78", cap: "", t: [[], [], []].slice(0, c.k) }); } c.clubs = c.clubs.slice(0, n); }

  /* 🎲 proposition : clubs équilibrés (serpentin par niveau), puis A / B de niveau ou équivalentes */
  function proposer(c) { var M = members(c.cls), lv = {}; try { if (window.EPSGR && EPSGR.levels) lv = EPSGR.levels(APP === "volley" ? "volley" : APP, c.cls, M.map(function (m) { return m.n; })) || {}; } catch (e) {}
    var ek = function (s) { return norm(s).split(" ").filter(Boolean).sort().join(" "); };
    var L = M.map(function (m) { var o = lv[ek(m.n)] || {}; return { k: m.k, v: (+o.v || 2.5) + Math.random() * 0.3 }; }).sort(function (a, b) { return b.v - a.v; });
    var n = Math.max(2, c.clubs.length || 2); setClubs(c, n); c.clubs.forEach(function (cl) { cl.t = []; for (var j = 0; j < c.k; j++) cl.t.push([]); cl.cap = ""; });
    var G = c.clubs.map(function () { return []; }); L.forEach(function (x, i) { var r = Math.floor(i / n), p = i % n; G[r % 2 ? n - 1 - p : p].push(x); });
    G.forEach(function (g, ci) { g.sort(function (a, b) { return b.v - a.v; }); var T = c.clubs[ci].t;
      if (c.ab === "eq") g.forEach(function (x, i) { var r = Math.floor(i / c.k), p = i % c.k; T[r % 2 ? c.k - 1 - p : p].push(x.k); });
      else { var per = Math.ceil(g.length / c.k); g.forEach(function (x, i) { T[Math.min(c.k - 1, Math.floor(i / per))].push(x.k); }); } });
    c.hist = []; c.lock = 0; }

  /* ---------- rencontres : A contre A, B contre B ; programme pour les terrains de l'appli ---------- */
  function clubOfTeam(c, teams) { var m = {}; teams.forEach(function (t) { var p = String(t.club || "").split(":"); var ci = c.clubs.findIndex(function (x) { return x.id === p[0]; }); if (ci >= 0) m[t.id] = { ci: ci, L: p[1] }; }); return m; }
  function schedule(cls, nt, allowed) { var c = getC(cls), a = A(), T = []; try { T = a ? a.teams(cls) || [] : []; } catch (e) {} if (allowed) T = T.filter(function (t) { return allowed.indexOf(t.id) >= 0; });
    nt = Math.max(1, nt || 2); var byClub = c.clubs.map(function (cl) { var o = {}; T.forEach(function (t) { var p = String(t.club || "").split(":"); if (p[0] === cl.id) o[p[1]] = t.id; }); return o; });
    var idx = c.clubs.map(function (x, i) { return i; }).filter(function (i) { return Object.keys(byClub[i]).length; }); if (idx.length < 2) return [];
    var R = idx.slice(); if (R.length % 2) R.push(-1); var n = R.length, rounds = [];
    for (var r = 0; r < n - 1; r++) { var pr = []; for (var i = 0; i < n / 2; i++) { var x = R[i], y = R[n - 1 - i]; if (x >= 0 && y >= 0) pr.push([x, y]); } rounds.push(pr); R.splice(1, 0, R.pop()); }
    var ROT = [], allIds = T.filter(function (t) { return t.club; }).map(function (t) { return t.id; });
    rounds.forEach(function (pr) { var cur = []; var flush = function () { if (cur.length) { ROT.push(cur); cur = []; } };
      pr.forEach(function (p) { var M = []; L3.split("").forEach(function (l) { var u = byClub[p[0]][l], v = byClub[p[1]][l]; if (u && v) M.push([u, v]); }); if (!M.length) return;
        if (cur.length && cur.length + M.length > nt) flush(); while (M.length) { cur.push(M.shift()); if (cur.length >= nt) flush(); } });
      flush(); });
    return ROT.map(function (m) { var on = {}; m.forEach(function (x) { on[x[0]] = on[x[1]] = 1; }); var off = allIds.filter(function (id) { return !on[id]; }).map(function (id, k) { return [id, (k % m.length) + 1]; }); return { m: m, off: off }; }); }
  function rencontres(cls) { var c = getC(cls), a = A(), T = [], R = []; try { T = a ? a.teams(cls) || [] : []; R = a && a.results ? a.results(cls) || [] : []; } catch (e) {}
    var map = clubOfTeam(c, T), G = {};
    R.forEach(function (r) { var x = map[r.a], y = map[r.b]; if (!x || !y || x.ci === y.ci) return; var lo = Math.min(x.ci, y.ci), hi = Math.max(x.ci, y.ci), key = r.day + "|" + lo + "|" + hi;
      var g = G[key] = G[key] || { day: r.day, c1: lo, c2: hi, s1: 0, s2: 0, L: [] }; var s1 = x.ci === lo ? +r.sa || 0 : +r.sb || 0, s2 = x.ci === lo ? +r.sb || 0 : +r.sa || 0; g.s1 += s1; g.s2 += s2; g.L.push({ L: x.L === y.L ? x.L : x.L + "/" + y.L, s1: s1, s2: s2 }); });
    return Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return String(b.day).localeCompare(a.day) || a.c1 - b.c1; }); }
  function ranking(cls) { var c = getC(cls), Pt = pts(), rows = c.clubs.map(function (cl, i) { return { i: i, cl: cl, pts: 0, J: 0, V: 0, N: 0, D: 0, p: 0, c: 0 }; });
    rencontres(cls).forEach(function (g) { [[g.c1, g.s1, g.s2], [g.c2, g.s2, g.s1]].forEach(function (z) { var r = rows[z[0]]; if (!r) return; r.J++; r.p += z[1]; r.c += z[2]; if (z[1] > z[2]) { r.V++; r.pts += Pt[0]; } else if (z[1] === z[2]) { r.N++; r.pts += Pt[1]; } else { r.D++; r.pts += Pt[2]; } }); });
    return rows.sort(function (a, b) { return b.pts - a.pts || (b.p - b.c) - (a.p - a.c) || b.p - a.p; }); }

  /* ---------- fenêtre ---------- */
  var U = { cls: "", tab: "comp", sel: null, ren: -1, pal: -1 }, W = null;
  function css() { if (document.getElementById("ecb-css")) return; var s = document.createElement("style"); s.id = "ecb-css"; s.textContent = [
    "#ecb{position:fixed;inset:0;z-index:2147482900;background:#F5F3EE;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C;-webkit-user-select:none;user-select:none}",
    "#ecb input{-webkit-user-select:text;user-select:text}",
    "#ecb .ecb-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#14171C;color:#fff;padding:8px 14px;box-shadow:inset 0 -4px 0 var(--ecb,#A4161A)}",
    "#ecb .ecb-top b{font-size:19px}#ecb .ecb-top .cl{color:#A9AEB8;font-weight:700}",
    "#ecb .ecb-tabs{display:flex;margin-left:auto}#ecb .ecb-tabs button{border:0;background:#2A2F37;color:#D5D8DE;font:700 15px system-ui;padding:0 16px;height:44px;border-right:1px solid #14171C;cursor:pointer}#ecb .ecb-tabs button:first-child{border-radius:4px 0 0 4px}#ecb .ecb-tabs button:last-child{border-radius:0 4px 4px 0;border-right:0}#ecb .ecb-tabs button.on{background:var(--ecb,#A4161A);color:#fff}",
    "#ecb .ecb-x{height:44px;border:1px solid #3A3F47;background:transparent;color:#D5D8DE;font:700 15px system-ui;padding:0 14px;border-radius:4px;cursor:pointer}",
    "#ecb .ecb-body{flex:1;overflow:auto;padding:14px 16px 110px}",
    "#ecb .ecb-row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:0 0 12px}",
    "#ecb .ecb-grp{display:flex;align-items:stretch}#ecb .ecb-grp>span{display:flex;align-items:center;padding:0 10px;background:#EAE6DD;font:800 12px system-ui;text-transform:uppercase;letter-spacing:.04em;color:#4A4F57;border-radius:4px 0 0 4px}",
    "#ecb .ecb-grp>button{min-width:48px;height:44px;border:1px solid #D9D3C7;border-left:0;background:#fff;font:700 15px system-ui;color:#14171C;padding:0 12px;cursor:pointer}#ecb .ecb-grp>button:last-child{border-radius:0 4px 4px 0}#ecb .ecb-grp>button.on{background:#14171C;color:#fff;border-color:#14171C}",
    "#ecb .ecb-b{height:44px;border:2px solid var(--ecb,#A4161A);background:#fff;color:#14171C;font:800 15px system-ui;padding:0 16px;border-radius:4px;cursor:pointer}#ecb .ecb-b.pl{background:var(--ecb,#A4161A);color:#fff}#ecb .ecb-b.gh{border-color:#D9D3C7}",
    "#ecb .ecb-hint{background:#fff;border:1px solid #E6E1D6;border-left:5px solid var(--ecb,#A4161A);border-radius:4px;padding:10px 12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px;font-size:15px}#ecb .ecb-hint .sp{margin-left:auto}",
    "#ecb .ecb-zone{min-height:58px;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;padding:8px;border:2px dashed transparent;border-radius:4px;cursor:pointer}",
    "#ecb.selon .ecb-zone{border-color:#C9C2B4;background:#FBFAF7}#ecb.selon .ecb-zone:hover{border-color:var(--ecb,#A4161A)}",
    "#ecb .ecb-free{background:#fff;border:1px solid #E6E1D6;border-radius:4px;margin:0 0 12px}#ecb .ecb-free h4{width:100%;margin:0 0 2px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#6A6F78}",
    "#ecb .ecb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px}",
    "#ecb .ecb-club{background:#fff;border:1px solid #E6E1D6;border-radius:4px;overflow:hidden}",
    "#ecb .ecb-ch{display:flex;align-items:center;gap:8px;padding:8px 10px;color:#fff}#ecb .ecb-ch .nm{flex:1;min-width:0;border:0;background:transparent;color:#fff;font:800 18px system-ui;text-align:left;padding:6px 0;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#ecb .ecb-ch input{flex:1;min-width:0;font:800 17px system-ui;height:40px;border:0;border-radius:4px;padding:0 8px}#ecb .ecb-ch .ic{height:40px;min-width:44px;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.15);color:#fff;border-radius:4px;font:700 15px system-ui;cursor:pointer}",
    "#ecb .ecb-pal{display:flex;flex-wrap:wrap;gap:0;padding:6px 10px;background:#F5F3EE}#ecb .ecb-pal button{width:44px;height:36px;border:2px solid #fff;cursor:pointer}",
    "#ecb .ecb-teams{display:grid;gap:0}#ecb .ecb-teams>div{border-top:1px solid #EFEBE3}#ecb .ecb-teams>div+div{border-left:1px solid #EFEBE3}",
    "#ecb .ecb-th{display:flex;align-items:center;gap:6px;padding:6px 10px 0;font:800 13px system-ui;color:#4A4F57}#ecb .ecb-th i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:4px;color:#fff;font-size:14px}",
    "#ecb .ecb-chip{min-height:44px;border:1px solid #D9D3C7;background:#F7F5F0;border-radius:4px;font:700 15px system-ui;color:#14171C;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}",
    "#ecb .ecb-chip.ab{color:#8A8F98;text-decoration:line-through}#ecb .ecb-chip.sel{background:#14171C;color:#fff;border-color:#14171C;text-decoration:none;box-shadow:0 0 0 3px var(--ecb,#A4161A)}",
    "#ecb .ecb-bar{position:absolute;left:0;right:0;bottom:0;background:#14171C;color:#fff;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;box-shadow:0 -4px 16px rgba(0,0,0,.2)}#ecb .ecb-bar .sp{margin-left:auto}#ecb .ecb-bar button{height:44px;border:1px solid #3A3F47;background:#2A2F37;color:#fff;font:700 15px system-ui;padding:0 14px;border-radius:4px;cursor:pointer}",
    "#ecb .ecb-card{background:#fff;border:1px solid #E6E1D6;border-radius:4px;padding:12px;margin:0 0 10px}",
    "#ecb .ecb-match{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px}#ecb .ecb-match .t{display:flex;align-items:center;gap:8px;font:800 17px system-ui}#ecb .ecb-match .t.r{justify-content:flex-end;text-align:right}",
    "#ecb .ecb-sq{display:inline-block;width:16px;height:16px;border-radius:3px;flex:none}#ecb .ecb-sc{font:900 26px system-ui;min-width:110px;text-align:center}",
    "#ecb .ecb-sub{display:flex;justify-content:center;gap:16px;color:#4A4F57;font:700 14px system-ui;margin-top:6px;flex-wrap:wrap}",
    "#ecb table.ecb-t{width:100%;border-collapse:collapse;background:#fff;border:1px solid #E6E1D6}#ecb .ecb-t th,#ecb .ecb-t td{padding:10px;border-bottom:1px solid #EFEBE3;text-align:center;font-size:15px}#ecb .ecb-t th{background:#F7F5F0;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#4A4F57}#ecb .ecb-t td:nth-child(2){text-align:left;font-weight:800}",
    "#ecb .ecb-step{display:flex;align-items:stretch}#ecb .ecb-step>span{display:flex;align-items:center;padding:0 10px;background:#EAE6DD;font:800 13px system-ui;border-radius:4px 0 0 4px}#ecb .ecb-step>button{width:44px;height:44px;border:1px solid #D9D3C7;border-left:0;background:#fff;font:800 20px system-ui;cursor:pointer}#ecb .ecb-step>b{display:flex;align-items:center;justify-content:center;min-width:40px;border-top:1px solid #D9D3C7;border-bottom:1px solid #D9D3C7;background:#fff;font-size:17px}#ecb .ecb-step>button:last-child{border-radius:0 4px 4px 0}",
    "#ecb .ecb-mut{color:#6A6F78;font-size:14px}",
    ".ecb-mod{position:fixed;inset:0;z-index:2147483300;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none}",
    ".ecb-mod>div{background:#fff;border-radius:4px;max-width:560px;width:100%;padding:16px;box-shadow:0 18px 40px rgba(0,0,0,.3)}.ecb-mod h3{margin:0 0 6px;font-size:19px}.ecb-mod p{margin:0 0 12px;color:#4A4F57}",
    ".ecb-mod .ls{display:flex;flex-direction:column;gap:0}.ecb-mod .ls button{min-height:50px;border:1px solid #E6E1D6;border-top:0;background:#fff;font:700 16px system-ui;text-align:left;padding:0 14px;cursor:pointer}.ecb-mod .ls button:first-child{border-top:1px solid #E6E1D6;border-radius:4px 4px 0 0}.ecb-mod .ls button:last-child{border-radius:0 0 4px 4px}.ecb-mod .ls button:hover{background:#F7F5F0}",
    ".ecb-mod .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}.ecb-mod .ft button{height:44px;border:1px solid #D9D3C7;background:#fff;border-radius:4px;font:700 15px system-ui;padding:0 16px;cursor:pointer}.ecb-mod .ft button.pl{background:#14171C;color:#fff;border-color:#14171C}",
    ".ecb-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483400;background:#14171C;color:#fff;padding:12px 18px;border-radius:4px;font:700 15px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.25)}",
    ".ecb-mini{background:#fff;border:1px solid #E6E1D6;border-left:5px solid var(--ecb,#A4161A);border-radius:4px;padding:10px 12px;margin:0 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-family:system-ui,sans-serif}.ecb-mini b.h{font-size:16px}.ecb-mini span.r{display:inline-flex;align-items:center;gap:6px;font-weight:700;padding:4px 8px;background:#F7F5F0;border-radius:4px}.ecb-mini button{margin-left:auto;height:40px;border:2px solid var(--ecb,#A4161A);background:#fff;border-radius:4px;font:800 14px system-ui;padding:0 12px;cursor:pointer}"
  ].join("\n"); document.head.appendChild(s); }
  function modal(html, bind) { var m = document.createElement("div"); m.className = "ecb-mod"; m.innerHTML = "<div>" + html + "</div>"; document.body.appendChild(m); m.addEventListener("click", function (e) { if (e.target === m) m.remove(); }); bind(m, function () { m.remove(); }); return m; }
  function ask(t, txt, ok) { return new Promise(function (res) { modal("<h3>" + esc(t) + "</h3><p>" + esc(txt) + "</p><div class=\"ft\"><button data-n>Annuler</button><button class=\"pl\" data-y>" + esc(ok || "Continuer") + "</button></div>", function (m, close) { m.querySelector("[data-n]").onclick = function () { close(); res(false); }; m.querySelector("[data-y]").onclick = function () { close(); res(true); }; }); }); }
  function askMotif(titre) { return new Promise(function (res) { var M = motifs(); modal("<h3>Motif du changement</h3><p>" + esc(titre) + "</p><div class=\"ls\">" + M.map(function (x, i) { return "<button data-i=\"" + i + "\">" + esc(x) + "</button>"; }).join("") + "<button data-i=\"-1\">Sans motif</button></div><div class=\"ft\"><button data-n>Annuler</button></div>", function (m, close) {
      m.querySelectorAll("[data-i]").forEach(function (b) { b.onclick = function () { close(); var i = +b.dataset.i; res(i >= 0 ? M[i] : ""); }; }); m.querySelector("[data-n]").onclick = function () { close(); res(null); }; }); }); }

  function nameOf(cls) { var o = {}; members(cls).forEach(function (m) { o[m.k] = m.n; }); return o; }
  function chip(c, k, N) { var cap = c.clubs.some(function (cl) { return cl.cap === k; }); return "<button type=\"button\" class=\"ecb-chip" + (U.sel === k ? " sel" : "") + (absent(c.cls, k) ? " ab" : "") + "\" data-k=\"" + esc(k) + "\">" + (cap ? "★ " : "") + esc(N[k] || k) + "</button>"; }
  function seg(label, a, opts, cur) { return "<div class=\"ecb-grp\"><span>" + esc(label) + "</span>" + opts.map(function (o) { return "<button type=\"button\" data-a=\"" + a + "\" data-v=\"" + o[0] + "\" class=\"" + (String(cur) === String(o[0]) ? "on" : "") + "\">" + esc(o[1]) + "</button>"; }).join("") + "</div>"; }
  function vComp(c) { var M = members(c.cls), N = nameOf(c.cls), placed = {}; c.clubs.forEach(function (cl) { cl.t.forEach(function (t) { t.forEach(function (k) { placed[k] = 1; }); }); });
    var free = M.filter(function (m) { return !placed[m.k]; });
    var h = "<div class=\"ecb-row\">" + seg("Mode club", "on", [[1, "Activé"], [0, "Désactivé"]], c.on ? 1 : 0) + seg("Clubs", "n", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]], c.clubs.length) + seg("Équipes", "k", [[2, "A · B"], [3, "A · B · C"]], c.k) + seg("A et B", "ab", [["niv", "De niveau"], ["eq", "Équivalentes"]], c.ab) + "<button type=\"button\" class=\"ecb-b gh\" data-a=\"prop\">🎲 Proposer</button></div>";
    h += c.lock ? "<div class=\"ecb-hint\"><span>🔒 <b>Composition validée.</b> Touche un élève, puis une équipe pour le déplacer, ou un autre élève pour les échanger : le motif est noté.</span><button type=\"button\" class=\"ecb-b gh sp\" data-a=\"unlock\">✎ Recomposer librement</button></div>"
      : "<div class=\"ecb-hint\"><span>Touche un élève, puis l'équipe où le placer (ou un autre élève pour les échanger).</span><button type=\"button\" class=\"ecb-b pl sp\" data-a=\"lock\" " + (c.clubs.length ? "" : "disabled") + ">✓ Valider la composition</button></div>";
    if (!c.on) h += "<div class=\"ecb-hint\" style=\"border-left-color:#E0A800\"><span>Le mode club est désactivé : les équipes de l'appli ne changent pas. Active-le pour que les tablettes, les matchs et les terrains utilisent les équipes des clubs.</span></div>";
    if (free.length || !c.clubs.length) h += "<div class=\"ecb-zone ecb-free\" data-z=\"-1:0\"><h4>Sans club · " + free.length + "</h4>" + free.map(function (m) { return chip(c, m.k, N); }).join("") + "</div>";
    h += "<div class=\"ecb-grid\">" + c.clubs.map(function (cl, ci) { var n = cl.t.reduce(function (s, t) { return s + t.length; }, 0);
      return "<div class=\"ecb-club\"><div class=\"ecb-ch\" style=\"background:" + esc(cl.col) + "\">" + (U.ren === ci ? "<input type=\"text\" data-ren=\"" + ci + "\" value=\"" + esc(cl.nom) + "\" maxlength=\"30\" aria-label=\"Nom du club\"><button type=\"button\" class=\"ic\" data-a=\"renok\">✓</button>" : "<button type=\"button\" class=\"nm\" data-a=\"ren\" data-ci=\"" + ci + "\" title=\"Renommer\">" + esc(cl.nom) + "</button>") + "<span style=\"font-weight:700\">" + n + "</span><button type=\"button\" class=\"ic\" data-a=\"pal\" data-ci=\"" + ci + "\" aria-label=\"Couleur\">🎨</button></div>"
        + (U.pal === ci ? "<div class=\"ecb-pal\">" + couleurs().map(function (col) { return "<button type=\"button\" data-a=\"col\" data-ci=\"" + ci + "\" data-v=\"" + col + "\" style=\"background:" + col + "\" aria-label=\"" + col + "\"></button>"; }).join("") + "</div>" : "")
        + "<div class=\"ecb-teams\" style=\"grid-template-columns:repeat(" + c.k + ",1fr)\">" + cl.t.slice(0, c.k).map(function (t, ti) { return "<div><div class=\"ecb-th\"><i style=\"background:" + esc(cl.col) + "\">" + L3[ti] + "</i>Équipe " + L3[ti] + " · " + t.length + "</div><div class=\"ecb-zone\" data-z=\"" + ci + ":" + ti + "\">" + t.map(function (k) { return chip(c, k, N); }).join("") + "</div></div>"; }).join("") + "</div></div>"; }).join("") + "</div>";
    if (!c.clubs.length) h += "<p class=\"ecb-mut\">Choisis le nombre de clubs, puis « 🎲 Proposer » pour une répartition équilibrée d'après les niveaux des élèves (🧩 Niveaux & groupes), ou place les élèves toi-même.</p>";
    return h; }
  function vRenc(c) { var G = rencontres(c.cls), a = A(), h = "<div class=\"ecb-hint\"><span>Rencontre de clubs = <b>A contre A</b> et <b>B contre B</b> ; le score du club est la somme. Les équipes au repos arbitrent, observent ou coachent.</span>" + (a && a.plan && c.on ? "<button type=\"button\" class=\"ecb-b pl sp\" data-a=\"plan\">🗓 Créer les rencontres du jour</button>" : "") + "</div>";
    if (!c.on) h += "<p class=\"ecb-mut\">Active le mode club (🧩 Composition) pour créer les rencontres.</p>";
    if (!G.length) return h + "<p class=\"ecb-mut\">Aucune rencontre jouée pour l'instant : les scores arrivent ici dès que les matchs sont terminés sur les tablettes.</p>";
    var days = []; G.forEach(function (g) { if (days.indexOf(g.day) < 0) days.push(g.day); });
    return h + days.map(function (d) { return "<h3 style=\"margin:14px 0 8px\">" + (d === today() ? "Aujourd'hui" : frD(d)) + "</h3>" + G.filter(function (g) { return g.day === d; }).map(function (g) { var x = c.clubs[g.c1], y = c.clubs[g.c2]; if (!x || !y) return "";
      return "<div class=\"ecb-card\"><div class=\"ecb-match\"><div class=\"t\"><span class=\"ecb-sq\" style=\"background:" + esc(x.col) + "\"></span>" + esc(x.nom) + "</div><div class=\"ecb-sc\">" + g.s1 + " – " + g.s2 + "</div><div class=\"t r\">" + esc(y.nom) + "<span class=\"ecb-sq\" style=\"background:" + esc(y.col) + "\"></span></div></div><div class=\"ecb-sub\">" + g.L.sort(function (p, q) { return p.L.localeCompare(q.L); }).map(function (l) { return "<span>Équipes " + esc(l.L) + " : " + l.s1 + " – " + l.s2 + "</span>"; }).join("") + "</div></div>"; }).join(""); }).join(""); }
  function vClas(c) { var R = ranking(c.cls), Pt = pts(), st = function (l, i) { return "<div class=\"ecb-step\"><span>" + l + "</span><button type=\"button\" data-a=\"pt\" data-i=\"" + i + "\" data-d=\"-1\" aria-label=\"moins\">−</button><b>" + String(Pt[i]).replace(".", ",") + "</b><button type=\"button\" data-a=\"pt\" data-i=\"" + i + "\" data-d=\"1\" aria-label=\"plus\">+</button></div>"; };
    return "<div class=\"ecb-row\">" + st("Victoire", 0) + st("Nul", 1) + st("Défaite", 2) + "</div>" + (c.clubs.length ? "<table class=\"ecb-t\" data-eps-nosort><tr><th>#</th><th>Club</th><th>Pts</th><th>J</th><th>V</th><th>N</th><th>D</th><th>Marqués</th><th>Encaissés</th><th>±</th></tr>" + R.map(function (r, i) { return "<tr><td>" + (i + 1) + "</td><td><span class=\"ecb-sq\" style=\"background:" + esc(r.cl.col) + ";vertical-align:-3px;margin-right:8px\"></span>" + esc(r.cl.nom) + "</td><td><b>" + String(r.pts).replace(".", ",") + "</b></td><td>" + r.J + "</td><td>" + r.V + "</td><td>" + r.N + "</td><td>" + r.D + "</td><td>" + r.p + "</td><td>" + r.c + "</td><td>" + (r.p - r.c > 0 ? "+" : "") + (r.p - r.c) + "</td></tr>"; }).join("") + "</table>" : "<p class=\"ecb-mut\">Pas encore de clubs.</p>"); }
  function vHist(c) { var N = nameOf(c.cls); return "<div class=\"ecb-hint\"><span>Changements notés depuis la validation de la composition (mi-temps, rééquilibrage, mercato…).</span>" + (c.hist.length ? "<button type=\"button\" class=\"ecb-b gh sp\" data-a=\"undo\">↩ Annuler le dernier</button>" : "") + "</div>"
    + (c.hist.length ? "<table class=\"ecb-t\" data-eps-nosort><tr><th>Date</th><th>Élève</th><th>De</th><th>Vers</th><th>Motif</th></tr>" + c.hist.slice().reverse().map(function (x) { return "<tr><td>" + frD(x.d) + "</td><td>" + esc(N[x.k] || x.n || x.k) + "</td><td>" + esc(x.f) + "</td><td>" + esc(x.t) + "</td><td>" + esc(x.m || "—") + "</td></tr>"; }).join("") + "</table>" : "<p class=\"ecb-mut\">Aucun changement pour l'instant.</p>"); }
  function draw() { if (!W) return; var c = getC(U.cls), a = A(); var col = (a && a.color) || "#A4161A"; W.style.setProperty("--ecb", col); W.classList.toggle("selon", !!U.sel && U.tab === "comp");
    var T = [["comp", "🧩 Composition"], ["renc", "🗓 Rencontres"], ["clas", "🏆 Classement"], ["hist", "🔁 Changements"]];
    var st = W.querySelector(".ecb-body") ? W.querySelector(".ecb-body").scrollTop : 0;
    W.innerHTML = "<div class=\"ecb-top\"><b>🏟 Clubs</b><span class=\"cl\">" + esc(U.cls) + "</span><div class=\"ecb-tabs\">" + T.map(function (t) { return "<button type=\"button\" data-a=\"tab\" data-v=\"" + t[0] + "\" class=\"" + (U.tab === t[0] ? "on" : "") + "\">" + t[1] + "</button>"; }).join("") + "</div><button type=\"button\" class=\"ecb-x\" data-a=\"close\">✕ Fermer</button></div><div class=\"ecb-body\">"
      + (U.tab === "renc" ? vRenc(c) : U.tab === "clas" ? vClas(c) : U.tab === "hist" ? vHist(c) : vComp(c)) + "</div>"
      + (U.sel && U.tab === "comp" ? "<div class=\"ecb-bar\"><span><b>" + esc(nameOf(U.cls)[U.sel] || U.sel) + "</b> : touche une équipe, ou un autre élève pour les échanger</span><span class=\"sp\"></span>" + (where(c, U.sel) ? "<button type=\"button\" data-a=\"cap\">★ Capitaine</button>" : "") + (c.lock ? "" : "<button type=\"button\" data-a=\"free\">↩ Sans club</button>") + "<button type=\"button\" data-a=\"desel\">✕ Annuler</button></div>" : "");
    var b = W.querySelector(".ecb-body"); if (b) b.scrollTop = st; var inp = W.querySelector("[data-ren]"); if (inp) { inp.focus(); inp.select(); } }
  async function moveTo(c, k, ci, ti) { var w = where(c, k); if (w && w.ci === ci && w.ti === ti) { U.sel = null; return draw(); }
    if (c.lock && w && ci >= 0 && w.ci !== ci && !mercato()) { toast("Mercato fermé : change-le dans ⚙ Paramètres (Mode club)"); return; }
    if (c.lock && ci < 0) return;
    var to = ci >= 0 ? c.clubs[ci].nom + " · " + L3[ti] : "Sans club", m = "";
    if (c.lock) { m = await askMotif((nameOf(c.cls)[k] || k) + " : " + lab(c, w) + " → " + to); if (m === null) return; c.hist.push({ at: Date.now(), d: today(), k: k, f: lab(c, w), t: to, m: m, w: w, to: [ci, ti] }); }
    place(c, k, ci, ti); U.sel = null; save(c); draw(); }
  async function swap(c, k1, k2) { var w1 = where(c, k1), w2 = where(c, k2); if (!w1 && !w2) { U.sel = k2; return draw(); }
    if (c.lock && w1 && w2 && w1.ci !== w2.ci && !mercato()) { toast("Mercato fermé : change-le dans ⚙ Paramètres (Mode club)"); return; }
    if (c.lock && (!w1 || !w2)) { toast("Composition validée : place d'abord l'élève sans club dans une équipe"); return; }
    if (c.lock) { var N = nameOf(c.cls), m = await askMotif((N[k1] || k1) + " ⇄ " + (N[k2] || k2)); if (m === null) return;
      c.hist.push({ at: Date.now(), d: today(), k: k1, f: lab(c, w1), t: lab(c, w2), m: m, w: w1, to: [w2.ci, w2.ti] }); c.hist.push({ at: Date.now(), d: today(), k: k2, f: lab(c, w2), t: lab(c, w1), m: m, w: w2, to: [w1.ci, w1.ti] }); }
    var cap1 = w1 && c.clubs[w1.ci].cap === k1, cap2 = w2 && c.clubs[w2.ci].cap === k2;
    take(c, k1); take(c, k2); if (w2) c.clubs[w2.ci].t[w2.ti].push(k1); if (w1) c.clubs[w1.ci].t[w1.ti].push(k2);
    if (cap1 && w2 && w1.ci === w2.ci) c.clubs[w1.ci].cap = k1; if (cap2 && w1 && w1.ci === w2.ci) c.clubs[w2.ci].cap = k2;
    U.sel = null; save(c); draw(); }
  async function act(e) { var t = e.target.closest("[data-a],[data-k],[data-z]"); if (!t || !W.contains(t)) return; var c = getC(U.cls), a = t.dataset.a;
    if (t.dataset.k != null && !a) { var k = t.dataset.k; if (U.sel == null) { U.sel = k; return draw(); } if (U.sel === k) { U.sel = null; return draw(); } return swap(c, U.sel, k); }
    if (t.dataset.z && !a) { if (U.sel == null) return; var z = t.dataset.z.split(":"); return moveTo(c, U.sel, +z[0], +z[1]); }
    if (a === "close") return close();
    if (a === "tab") { U.tab = t.dataset.v; U.sel = null; return draw(); }
    if (a === "desel") { U.sel = null; return draw(); }
    if (a === "free") { var k0 = U.sel; take(c, k0); U.sel = null; save(c); return draw(); }
    if (a === "cap") { var w = where(c, U.sel); if (w) c.clubs[w.ci].cap = c.clubs[w.ci].cap === U.sel ? "" : U.sel; U.sel = null; save(c, 1); return draw(); }
    if (a === "on") { var on = +t.dataset.v; if (on && !c.on) { var T0 = []; try { T0 = A() ? A().teams(c.cls) || [] : []; } catch (er) {} if (T0.filter(function (x) { return !x.club; }).length && !(await ask("Activer le mode club ?", "Les équipes actuelles de " + c.cls + " seront remplacées par les équipes des clubs (les matchs déjà joués restent enregistrés).", "Activer"))) return; }
      c.on = on; save(c); return draw(); }
    if (a === "n") { var n = +t.dataset.v; if (n < c.clubs.length) { var lost = c.clubs.slice(n).reduce(function (s, cl) { return s + cl.t.reduce(function (x, y) { return x + y.length; }, 0); }, 0); if (lost && !(await ask("Retirer des clubs ?", lost + " élève(s) repasseront « Sans club ».", "Retirer"))) return; } setClubs(c, n); save(c); return draw(); }
    if (a === "k") { var k2 = +t.dataset.v; if (k2 < c.k) { c.clubs.forEach(function (cl) { while (cl.t.length > k2) { var x = cl.t.pop(); cl.t[k2 - 1] = cl.t[k2 - 1].concat(x); } }); } c.k = k2; c.clubs.forEach(function (cl) { while (cl.t.length < k2) cl.t.push([]); }); save(c); return draw(); }
    if (a === "ab") { c.ab = t.dataset.v; put(c); return draw(); }
    if (a === "prop") { var has = c.clubs.some(function (cl) { return cl.t.some(function (x) { return x.length; }); }); if (has && !(await ask("Nouvelle proposition ?", "La composition actuelle sera remplacée (clubs équilibrés d'après les niveaux, équipes " + (c.ab === "eq" ? "équivalentes" : "de niveau") + ").", "Proposer"))) return; if (!c.clubs.length) setClubs(c, 2); proposer(c); U.sel = null; save(c); return draw(); }
    if (a === "lock") { c.lock = 1; U.sel = null; save(c); toast("Composition validée" + (c.on ? " : les tablettes ont les équipes des clubs" : "")); return draw(); }
    if (a === "unlock") { if (!(await ask("Recomposer librement ?", "Les déplacements ne seront plus notés dans les changements jusqu'à la prochaine validation.", "Recomposer"))) return; c.lock = 0; put(c); return draw(); }
    if (a === "ren") { U.ren = +t.dataset.ci; U.pal = -1; return draw(); }
    if (a === "renok") { return renOk(); }
    if (a === "pal") { U.pal = U.pal === +t.dataset.ci ? -1 : +t.dataset.ci; return draw(); }
    if (a === "col") { var ci = +t.dataset.ci; if (c.clubs[ci]) c.clubs[ci].col = t.dataset.v; U.pal = -1; save(c); return draw(); }
    if (a === "pt") { var P0 = pts(), i = +t.dataset.i; P0[i] = Math.max(0, Math.min(10, P0[i] + (+t.dataset.d))); try { EPSP.set("club_pts", P0.join(" ; ")); } catch (er) {} return draw(); }
    if (a === "plan") { try { A().plan(c.cls); toast("Rencontres du jour créées : A contre A, B contre B"); } catch (er) { toast("Impossible de créer les rencontres"); } return draw(); }
    if (a === "undo") { var hx = c.hist.pop(); if (hx && hx.w) { place(c, hx.k, hx.w.ci, hx.w.ti); var prev = c.hist[c.hist.length - 1]; if (prev && prev.at === hx.at && prev.m === hx.m && prev.k !== hx.k) { c.hist.pop(); if (prev.w) place(c, prev.k, prev.w.ci, prev.w.ti); } } save(c); return draw(); } }
  function renOk() { var inp = W && W.querySelector("[data-ren]"); if (!inp) return; var c = getC(U.cls), ci = +inp.dataset.ren, v = inp.value.trim(); if (v && c.clubs[ci]) { c.clubs[ci].nom = v.slice(0, 30); save(c); } U.ren = -1; draw(); }
  function open(cls) { cls = cls || (function () { try { var x = window.epsCurrentClass && window.epsCurrentClass(); return x && x.nom; } catch (e) { return ""; } })(); if (!cls) { toast("Choisis d'abord une classe"); return; }
    css(); U = { cls: cls, tab: "comp", sel: null, ren: -1, pal: -1 }; if (!W) { W = document.createElement("div"); W.id = "ecb"; W.addEventListener("click", act); W.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.dataset.ren != null) renOk(); if (e.key === "Escape") { if (U.sel) { U.sel = null; draw(); } else close(); } }); }
    document.body.appendChild(W); try { document.documentElement.classList.add("ecb-on"); } catch (e) {} draw(); }
  function close() { if (W) W.remove(); W = null; try { document.documentElement.classList.remove("ecb-on"); } catch (e) {} var a = A(); try { if (a && a.redraw) a.redraw(); } catch (e) {} }
  function on(cls) { var c = getC(cls); return !!(c.on && c.clubs.length); }
  /* encart du 📡 Suivi : classement des clubs, un appui ouvre la fenêtre */
  function mini(cls) { if (!on(cls)) return ""; css(); var R = ranking(cls), a = A(); return "<div class=\"ecb-mini\" style=\"--ecb:" + esc((a && a.color) || "#A4161A") + "\"><b class=\"h\">🏟 Clubs</b>" + R.map(function (r, i) { return "<span class=\"r\"><span class=\"ecb-sq\" style=\"background:" + esc(r.cl.col) + ";width:12px;height:12px;border-radius:2px;display:inline-block\"></span>" + (i + 1) + ". " + esc(r.cl.nom) + " · " + String(r.pts).replace(".", ",") + " pt" + (r.pts > 1 ? "s" : "") + "</span>"; }).join("") + "<button type=\"button\" data-epsclub-open=\"" + esc(cls) + "\">Ouvrir</button></div>"; }
  /* carte d'entrée (👥 Classe) */
  function card(cls) { css(); var c = getC(cls), n = c.clubs.length, a = A(); return "<div class=\"ecb-mini\" style=\"--ecb:" + esc((a && a.color) || "#A4161A") + "\"><b class=\"h\">🏟 Mode club</b><span class=\"r\">" + (c.on && n ? n + " clubs · équipes " + L3.slice(0, c.k).split("").join(" · ") + (c.lock ? " · composition validée" : "") : "Clubs stables, équipes A et B, rencontres A contre A et B contre B") + "</span><button type=\"button\" data-epsclub-open=\"" + esc(cls) + "\">" + (c.on && n ? "Ouvrir" : "Créer les clubs") + "</button></div>"; }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-epsclub-open]"); if (b) { e.preventDefault(); e.stopPropagation(); open(b.getAttribute("data-epsclub-open")); } }, true);
  function boot() { if (!window.EPSD || !EPSD.store) return setTimeout(boot, 500); EPSD.store({ pre: "cb|", key: K, onChange: function () { if (W && !U.sel && U.ren < 0) draw(); } }); noms(); couleurs(); motifs(); pts(); mercato(); }
  window.EPSCLUB = { open: open, close: close, on: on, schedule: schedule, ranking: ranking, rencontres: rencontres, mini: mini, card: card, get: getC, teamsOf: teamsOf, proposer: proposer };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
