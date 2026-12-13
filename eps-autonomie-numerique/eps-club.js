/* EPS – Autonomie et numérique : 🏟 Mode club des sports collectifs (06/12/2026, demandes de l'enseignant).
   D'après les fonctionnements en club décrits en EPS (bac pro basket-ball de l'académie de Dijon, AEEPS, Sport Education de Siedentop) :
   - des CLUBS stables sur la séquence, chacun avec une équipe A et une équipe B (C en option) ; l'enseignant compose, puis des changements
     restent possibles (entre A et B, ou entre clubs = mercato), chacun noté avec son motif une fois la composition validée ;
   - une rencontre de clubs = A contre A et B contre B ; le score du club est la somme ; classement des clubs sur la séquence ;
   - déroulement au choix : A et B jouent en même temps, ou A puis B (pendant que l'une joue, l'autre s'entraîne sur sa situation) ;
   - côté élèves (bouton « 🏟 Mon club » de la tablette d'équipe) : feuille de match du club (A / B, motif noté), élément à travailler
     choisi d'après les matchs + situation d'entraînement, demande de transfert (mercato, validée par l'enseignant), classement.
   L'appli fournit window.epsClubApp = { sport, color, code, members(cls) → [{k, n}], absent(cls, k), teams(cls) → [{id, club, nom}],
     setTeams(cls, [{club, nom, col, k:[clés]}]), results(cls) → [{day, a, b, sa, sb}], plan(cls), redraw() }.
   Données : eps.club.v1 (préfixe « cb| », synchronisées) : c|<appli>|<classe> (clubs), p|<appli>|<classe>|<id> (demandes de transfert),
     w|<appli>|<classe>|<club:lettre>|<jour> (élément à travailler et situation d'entraînement). */
(function () {
  if (window.EPSCLUB) return;
  var MA = location.pathname.match(/\/([a-z0-9-]+)\/(index\.html)?$/), APP = MA ? MA[1] : "app", K = "eps.club.v1", L3 = "ABC";
  function A() { return window.epsClubApp || null; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function ld() { var v = jget(K, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
  function put(it) { var V = ld(), o = V.items[it.id]; it.u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; try { localStorage.setItem(K, JSON.stringify(V)); } catch (e) {} try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} }
  function items(pre) { var V = ld(); return Object.keys(V.items).filter(function (k) { return k.indexOf(pre) === 0; }).map(function (k) { return V.items[k]; }).filter(function (o) { return o && !o.del; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function frD(d) { var p = String(d || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : d; }
  function toast(t) { var d = document.createElement("div"); d.className = "ecb-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  function teach() { try { return !!(window.EPSD && EPSD.isTeacher && EPSD.isTeacher()); } catch (e) { return false; } }
  function sport() { var a = A(); return (a && a.sport) || APP; }

  /* ---------- paramètres (⚙ Réglages → 🎛 Paramètres, section « Mode club ») ---------- */
  function P(id, def, type, label) { try { return window.EPSP ? EPSP.p({ id: id, sec: "Mode club", label: label, type: type, def: def }) : def; } catch (e) { return def; } }
  function noms() { return P("club_noms", ["Les Aigles", "Les Lynx", "Les Requins", "Les Panthères", "Les Faucons", "Les Loups", "Les Ours", "Les Cobras"], "list", "Noms proposés pour les clubs (un par ligne ; modifiables ensuite dans chaque club)"); }
  function couleurs() { var L = P("club_couleurs", ["#D64545", "#2F6FDB", "#E0A800", "#2E9E5B", "#E8701A", "#8A3FD1", "#14171C", "#0E7490"], "list", "Couleurs des clubs (#RRVVBB, une par ligne)"); return (L || []).filter(function (c) { return /^#[0-9a-f]{6}$/i.test(String(c).trim()); }).map(function (c) { return String(c).trim(); }); }
  function motifs() { return P("club_motifs", ["Mi-temps : choix du club", "Rééquilibrer le rapport de force", "Ce qu'on a vu pendant le match", "Absence", "Blessure ou dispense", "Mercato entre clubs", "Entente dans l'équipe"], "list", "Motifs proposés pour un changement de joueur"); }
  function pts() { var v = String(P("club_pts", "3 ; 2 ; 1", "text", "Points d'une rencontre de clubs : victoire ; nul ; défaite")).split(/[;,\s]+/).map(function (x) { return parseFloat(String(x).replace(",", ".")); }).filter(function (x) { return !isNaN(x); }); while (v.length < 3) v.push([3, 2, 1][v.length]); return v.slice(0, 3); }
  function mercato() { return +P("club_mercato", 1, "number", "Mercato : échanger un joueur entre deux clubs après validation de la composition (1 = oui, 0 = non) ; demandé par les élèves, validé par l'enseignant") !== 0; }
  function elevesFeuille() { return +P("club_eleves", 1, "number", "Les élèves modifient la feuille de match de leur club (A / B, motif noté) depuis leur tablette (1 = oui, 0 = lecture seule)") !== 0; }
  var ELDEF = { basket: ["Arriver au tir en position favorable", "Conserver la balle (moins de pertes)", "Se démarquer pour recevoir", "Contre-attaquer vite", "Prendre le rebond", "Défendre son panier", "Gêner le porteur sans faute"],
    handball: ["Arriver au tir en position favorable", "Conserver la balle (moins de pertes)", "Se démarquer pour recevoir", "Monter la balle vite (contre-attaque)", "Jouer le surnombre quand le gardien monte", "Se replier dès la perte du ballon", "Défendre sans faute", "Tenir le but"],
    ultimate: ["Marquer dans plus de possessions", "Perdre moins de disques", "Se démarquer pour recevoir", "Jouer long après une récupération", "Défendre sur son joueur", "Compter le lanceur à voix haute", "Mieux régler nos désaccords"],
    volley: ["Construire en 3 touches", "Renvoyer dans les espaces libres", "Réception en manchette", "Réussir son service", "Couvrir le terrain en défense", "Communiquer (« J'ai ! »)", "Attaquer près du filet"] };
  function elements() { var s = sport(); return P("club_elements_" + s, ELDEF[s] || ["Conserver le ballon", "Progresser vers la cible", "Marquer", "Défendre", "Communiquer"], "list", "Éléments que les équipes peuvent choisir de travailler après leurs matchs (" + s + ")"); }
  var BQ = { basket: "bk", biathlon: "bia", natation: "nat", tennistable: "tt", volley: "vol", handball: "hb", football: "foot", ultimate: "ult", rugby: "rug" };

  /* ---------- données ---------- */
  function idOf(cls) { return "c|" + APP + "|" + norm(cls); }
  function getC(cls) { var o = ld().items[idOf(cls)]; o = o && !o.del ? JSON.parse(JSON.stringify(o)) : { id: idOf(cls), app: APP, cls: cls, on: 0, k: 2, ab: "niv", lock: 0, alt: 0, clubs: [], hist: [] };
    o.clubs = Array.isArray(o.clubs) ? o.clubs.filter(function (c) { return c && c.id; }) : []; o.hist = Array.isArray(o.hist) ? o.hist : []; o.k = o.k === 3 ? 3 : 2;
    o.clubs.forEach(function (c) { c.t = Array.isArray(c.t) ? c.t : []; while (c.t.length < o.k) c.t.push([]); c.t = c.t.map(function (x) { return Array.isArray(x) ? x : []; }); }); return o; }
  function members(cls) { var a = A(); try { return a ? (a.members(cls) || []).filter(function (m) { return m && m.k != null; }) : []; } catch (e) { return []; } }
  function absent(cls, k) { var a = A(); try { return !!(a && a.absent && a.absent(cls, k)); } catch (e) { return false; } }
  function where(c, k) { for (var i = 0; i < c.clubs.length; i++) for (var j = 0; j < c.clubs[i].t.length; j++) if (c.clubs[i].t[j].indexOf(k) >= 0) return { ci: i, ti: j }; return null; }
  function take(c, k) { c.clubs.forEach(function (cl) { cl.t.forEach(function (t) { var i = t.indexOf(k); if (i >= 0) t.splice(i, 1); }); if (cl.cap === k) cl.cap = ""; }); }
  function place(c, k, ci, ti) { var w = where(c, k), cap = w && c.clubs[w.ci].cap === k && w.ci === ci; take(c, k); if (ci >= 0 && c.clubs[ci]) { c.clubs[ci].t[ti].push(k); if (cap) c.clubs[ci].cap = k; } }
  function lab(c, w) { return w ? c.clubs[w.ci].nom + " " + L3[w.ti] : "Sans club"; }
  function teamsOf(c) { var out = []; c.clubs.forEach(function (cl) { cl.t.forEach(function (t, j) { if (j < c.k && t.length) out.push({ club: cl.id + ":" + L3[j], nom: cl.nom + " " + L3[j], col: cl.col, k: t.slice() }); }); }); return out; }
  function save(c, quiet) { put(c); if (c.on) { var a = A(); try { if (a && a.setTeams) a.setTeams(c.cls, teamsOf(c)); } catch (e) { console.warn(e); } try { if (a && a.redraw && !quiet) a.redraw(); } catch (e) {} } }
  function setClubs(c, n) { var N = noms(), C = couleurs(); while (c.clubs.length < n) { var i = c.clubs.length, used = c.clubs.map(function (x) { return x.nom; }), nm = N.filter(function (x) { return used.indexOf(x) < 0; })[0] || ("Club " + (i + 1)); c.clubs.push({ id: "k" + uid(), nom: nm, col: C[i % C.length] || "#6A6F78", cap: "", t: [[], [], []].slice(0, c.k) }); } c.clubs = c.clubs.slice(0, n); }
  function nameOf(cls) { var o = {}; members(cls).forEach(function (m) { o[m.k] = m.n; }); return o; }
  function reqs(cls) { return items("p|" + APP + "|" + norm(cls) + "|").sort(function (a, b) { return a.at - b.at; }); }
  function workId(cls, team, d) { return "w|" + APP + "|" + norm(cls) + "|" + team + "|" + (d || today()); }
  function work(cls, team, d) { var o = ld().items[workId(cls, team, d)]; return o && !o.del ? o : null; }

  /* 🎲 proposition : clubs équilibrés (serpentin par niveau), puis A / B de niveau ou équivalentes */
  function proposer(c) { var M = members(c.cls), lv = {}; try { if (window.EPSGR && EPSGR.levels) lv = EPSGR.levels(APP, c.cls, M.map(function (m) { return m.n; })) || {}; } catch (e) {}
    var ek = function (s) { return norm(s).split(" ").filter(Boolean).sort().join(" "); };
    var L = M.map(function (m) { var o = lv[ek(m.n)] || {}; return { k: m.k, v: (+o.v || 2.5) + Math.random() * 0.3 }; }).sort(function (a, b) { return b.v - a.v; });
    var n = Math.max(2, c.clubs.length || 2); setClubs(c, n); c.clubs.forEach(function (cl) { cl.t = []; for (var j = 0; j < c.k; j++) cl.t.push([]); cl.cap = ""; });
    var G = c.clubs.map(function () { return []; }); L.forEach(function (x, i) { var r = Math.floor(i / n), p = i % n; G[r % 2 ? n - 1 - p : p].push(x); });
    G.forEach(function (g, ci) { g.sort(function (a, b) { return b.v - a.v; }); var T = c.clubs[ci].t;
      if (c.ab === "eq") g.forEach(function (x, i) { var r = Math.floor(i / c.k), p = i % c.k; T[r % 2 ? c.k - 1 - p : p].push(x.k); });
      else { var per = Math.ceil(g.length / c.k); g.forEach(function (x, i) { T[Math.min(c.k - 1, Math.floor(i / per))].push(x.k); }); } });
    c.hist = []; c.lock = 0; }

  /* ---------- rencontres : A contre A, B contre B ; ensemble, ou A puis B (l'autre équipe s'entraîne) ---------- */
  function clubOfTeam(c, teams) { var m = {}; teams.forEach(function (t) { var p = String(t.club || "").split(":"); var ci = c.clubs.findIndex(function (x) { return x.id === p[0]; }); if (ci >= 0) m[t.id] = { ci: ci, L: p[1] }; }); return m; }
  function schedule(cls, nt, allowed) { var c = getC(cls), a = A(), T = []; try { T = a ? a.teams(cls) || [] : []; } catch (e) {} if (allowed) T = T.filter(function (t) { return allowed.indexOf(t.id) >= 0; });
    nt = Math.max(1, nt || 2); var byClub = c.clubs.map(function (cl) { var o = {}; T.forEach(function (t) { var p = String(t.club || "").split(":"); if (p[0] === cl.id) o[p[1]] = t.id; }); return o; });
    var idx = c.clubs.map(function (x, i) { return i; }).filter(function (i) { return Object.keys(byClub[i]).length; }); if (idx.length < 2) return [];
    var R = idx.slice(); if (R.length % 2) R.push(-1); var n = R.length, rounds = [];
    for (var r = 0; r < n - 1; r++) { var pr = []; for (var i = 0; i < n / 2; i++) { var x = R[i], y = R[n - 1 - i]; if (x >= 0 && y >= 0) pr.push([x, y]); } rounds.push(pr); R.splice(1, 0, R.pop()); }
    var ROT = [], allIds = T.filter(function (t) { return t.club; }).map(function (t) { return t.id; });
    var pack = function (M) { var cur = []; M.forEach(function (m) { cur.push(m); if (cur.length >= nt) { ROT.push(cur); cur = []; } }); if (cur.length) ROT.push(cur); };
    rounds.forEach(function (pr) {
      if (c.alt) { L3.split("").forEach(function (l) { pack(pr.map(function (p) { var u = byClub[p[0]][l], v = byClub[p[1]][l]; return u && v ? [u, v] : null; }).filter(Boolean)); }); return; }
      var cur = []; var flush = function () { if (cur.length) { ROT.push(cur); cur = []; } };
      pr.forEach(function (p) { var M = []; L3.split("").forEach(function (l) { var u = byClub[p[0]][l], v = byClub[p[1]][l]; if (u && v) M.push([u, v]); }); if (!M.length) return;
        if (cur.length && cur.length + M.length > nt) flush(); while (M.length) { cur.push(M.shift()); if (cur.length >= nt) flush(); } });
      flush(); });
    var map = clubOfTeam(c, T);
    return ROT.map(function (m) { var on = {}, clubsOn = {}; m.forEach(function (x) { on[x[0]] = on[x[1]] = 1; [x[0], x[1]].forEach(function (id) { if (map[id]) clubsOn[map[id].ci] = 1; }); });
      /* A puis B : les équipes des clubs qui jouent s'entraînent pendant ce temps (pas d'arbitrage d'office) ; les autres arbitrent */
      var off = allIds.filter(function (id) { return !on[id] && !(c.alt && map[id] && clubsOn[map[id].ci]); }).map(function (id, k) { return [id, (k % m.length) + 1]; });
      return { m: m, off: off }; }); }
  function rencontres(cls) { var c = getC(cls), a = A(), T = [], R = []; try { T = a ? a.teams(cls) || [] : []; R = a && a.results ? a.results(cls) || [] : []; } catch (e) {}
    var map = clubOfTeam(c, T), G = {};
    R.forEach(function (r) { var x = map[r.a], y = map[r.b]; if (!x || !y || x.ci === y.ci) return; var lo = Math.min(x.ci, y.ci), hi = Math.max(x.ci, y.ci), key = r.day + "|" + lo + "|" + hi;
      var g = G[key] = G[key] || { day: r.day, c1: lo, c2: hi, s1: 0, s2: 0, L: [] }; var s1 = x.ci === lo ? +r.sa || 0 : +r.sb || 0, s2 = x.ci === lo ? +r.sb || 0 : +r.sa || 0; g.s1 += s1; g.s2 += s2; g.L.push({ L: x.L === y.L ? x.L : x.L + "/" + y.L, s1: s1, s2: s2 }); });
    return Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return String(b.day).localeCompare(a.day) || a.c1 - b.c1; }); }
  function ranking(cls) { var c = getC(cls), Pt = pts(), rows = c.clubs.map(function (cl, i) { return { i: i, cl: cl, pts: 0, J: 0, V: 0, N: 0, D: 0, p: 0, c: 0 }; });
    rencontres(cls).forEach(function (g) { [[g.c1, g.s1, g.s2], [g.c2, g.s2, g.s1]].forEach(function (z) { var r = rows[z[0]]; if (!r) return; r.J++; r.p += z[1]; r.c += z[2]; if (z[1] > z[2]) { r.V++; r.pts += Pt[0]; } else if (z[1] === z[2]) { r.N++; r.pts += Pt[1]; } else { r.D++; r.pts += Pt[2]; } }); });
    return rows.sort(function (a, b) { return b.pts - a.pts || (b.p - b.c) - (a.p - a.c) || b.p - a.p; }); }
  /* résultats d'une équipe (pour choisir quoi travailler) */
  function teamResults(cls, team) { var a = A(), T = [], R = []; try { T = a.teams(cls) || []; R = a.results ? a.results(cls) || [] : []; } catch (e) {}
    var me = T.filter(function (t) { return t.club === team; })[0]; if (!me) return []; var nomOf = {}; T.forEach(function (t) { nomOf[t.id] = t.nom; });
    return R.filter(function (r) { return r.a === me.id || r.b === me.id; }).map(function (r) { var nous = r.a === me.id; return { day: r.day, adv: nomOf[nous ? r.b : r.a] || "?", n: nous ? r.sa : r.sb, e: nous ? r.sb : r.sa }; }).sort(function (x, y) { return String(y.day).localeCompare(x.day); }); }
  /* situations d'entraînement : leçon du jour d'abord, puis la banque de l'activité */
  function sits(cls) { var out = [], seen = {}; var add = function (s, src) { if (!s || !s.t || seen[norm(s.t)]) return; seen[norm(s.t)] = 1; out.push({ t: s.t, cons: s.cons || "", crQ: s.crQ || "", crR: s.crR || "", src: src }); };
    try { var L = window.EPSLC && EPSLC.liveLec ? EPSLC.liveLec(cls) : null; (L && L.sits || []).forEach(function (s) { add(s, "Leçon du jour"); }); } catch (e) {}
    try { var a = A(), code = (a && a.code) || BQ[sport()]; ((window.EPSBQ && EPSBQ.SITS && EPSBQ.SITS[code]) || []).forEach(function (s) { add(s, "Banque"); }); } catch (e) {}
    return out; }
  function rankSits(L, el) { var W = norm(el).split(" ").filter(function (w) { return w.length > 3; }); return L.map(function (s) { var t = norm(s.t + " " + s.cons + " " + s.crQ), sc = W.filter(function (w) { return t.indexOf(w.slice(0, 5)) >= 0; }).length; return { s: s, sc: sc + (s.src === "Leçon du jour" ? 0.5 : 0) }; }).sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.s; }); }

  /* ---------- fenêtre (enseignant et élèves) ---------- */
  var U = { cls: "", tab: "comp", sel: null, ren: -1, pal: -1, me: null }, W = null;
  function css() { if (document.getElementById("ecb-css")) return; var s = document.createElement("style"); s.id = "ecb-css"; s.textContent = [
    "#ecb{position:fixed;inset:0;z-index:2147482900;background:#F5F3EE;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C;-webkit-user-select:none;user-select:none;--fs:clamp(15px,calc(1.05vw + 5px),19px)}",
    "#ecb input,#ecb textarea{-webkit-user-select:text;user-select:text}",
    /* en-tête clair (06/12/2026, remarque de l'enseignant : la barre noire ressemblait au bandeau principal) */
    "#ecb .ecb-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;padding:10px 16px;border-bottom:1px solid #E6E1D6;box-shadow:0 2px 0 var(--ecb,#A4161A)}",
    "#ecb .ecb-logo{display:flex;align-items:center;gap:10px;min-width:0}#ecb .ecb-logo i{font-style:normal;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:6px;background:var(--ecb,#A4161A);color:#fff;font-size:21px;flex:none}",
    "#ecb .ecb-logo b{font-size:calc(var(--fs) + 3px);display:block;line-height:1.1}#ecb .ecb-logo small{display:block;color:#6A6F78;font-weight:700;font-size:13px}",
    "#ecb .ecb-tabs{display:flex;flex-wrap:wrap;margin-left:auto;border:1px solid #D9D3C7;border-radius:6px;overflow:hidden;background:#F7F5F0}#ecb .ecb-tabs button{border:0;border-right:1px solid #D9D3C7;background:transparent;color:#4A4F57;font:700 var(--fs) system-ui;padding:0 clamp(10px,1.2vw,20px);min-height:46px;cursor:pointer;white-space:nowrap}#ecb .ecb-tabs button:last-child{border-right:0}",
    "#ecb .ecb-tabs button.on{background:var(--ecb,#A4161A);color:#fff}",
    "#ecb .ecb-x{min-height:46px;border:1px solid #D9D3C7;background:#fff;color:#14171C;font:700 var(--fs) system-ui;padding:0 14px;border-radius:6px;cursor:pointer}",
    "#ecb .ecb-body{flex:1;overflow:auto;padding:clamp(12px,1.4vw,22px) clamp(12px,1.6vw,26px) 110px;font-size:var(--fs)}",
    "#ecb .ecb-row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin:0 0 12px}",
    "#ecb .ecb-grp{display:flex;align-items:stretch}#ecb .ecb-grp>span{display:flex;align-items:center;padding:0 10px;background:#EAE6DD;font:800 12px system-ui;text-transform:uppercase;letter-spacing:.04em;color:#4A4F57;border-radius:4px 0 0 4px}",
    "#ecb .ecb-grp>button{min-width:48px;min-height:46px;border:1px solid #D9D3C7;border-left:0;background:#fff;font:700 var(--fs) system-ui;color:#14171C;padding:0 12px;cursor:pointer}#ecb .ecb-grp>button:last-child{border-radius:0 4px 4px 0}#ecb .ecb-grp>button.on{background:#14171C;color:#fff;border-color:#14171C}",
    "#ecb .ecb-b{min-height:46px;border:2px solid var(--ecb,#A4161A);background:#fff;color:#14171C;font:800 var(--fs) system-ui;padding:0 16px;border-radius:4px;cursor:pointer}#ecb .ecb-b.pl{background:var(--ecb,#A4161A);color:#fff}#ecb .ecb-b.gh{border-color:#D9D3C7}#ecb .ecb-b:disabled{opacity:.45}",
    "#ecb .ecb-hint{background:#fff;border:1px solid #E6E1D6;border-left:5px solid var(--ecb,#A4161A);border-radius:4px;padding:10px 12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}#ecb .ecb-hint .sp{margin-left:auto}",
    "#ecb .ecb-zone{min-height:62px;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;padding:8px;border:2px dashed transparent;border-radius:4px;cursor:pointer}",
    "#ecb.selon .ecb-zone{border-color:#C9C2B4;background:#FBFAF7}#ecb.selon .ecb-zone:hover{border-color:var(--ecb,#A4161A)}",
    "#ecb .ecb-free{background:#fff;border:1px solid #E6E1D6;border-radius:4px;margin:0 0 12px}#ecb .ecb-free h4{width:100%;margin:0 0 2px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#6A6F78}",
    /* tout à l'échelle : les clubs occupent toute la largeur (une colonne par club tant qu'elles font au moins 300 px) */
    "#ecb .ecb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:clamp(10px,1.2vw,18px)}",
    "#ecb .ecb-club{background:#fff;border:1px solid #E6E1D6;border-radius:4px;overflow:hidden}",
    "#ecb .ecb-ch{display:flex;align-items:center;gap:8px;padding:8px 10px;color:#fff}#ecb .ecb-ch .nm{flex:1;min-width:0;border:0;background:transparent;color:#fff;font:800 calc(var(--fs) + 3px) system-ui;text-align:left;padding:6px 0;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#ecb .ecb-ch input{flex:1;min-width:0;font:800 var(--fs) system-ui;height:42px;border:0;border-radius:4px;padding:0 8px}#ecb .ecb-ch .ic{min-height:42px;min-width:46px;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.15);color:#fff;border-radius:4px;font:700 var(--fs) system-ui;cursor:pointer}",
    "#ecb .ecb-pal{display:flex;flex-wrap:wrap;padding:6px 10px;background:#F5F3EE}#ecb .ecb-pal button{width:46px;height:38px;border:2px solid #fff;cursor:pointer}",
    "#ecb .ecb-teams{display:grid;gap:0}#ecb .ecb-teams>div{border-top:1px solid #EFEBE3}#ecb .ecb-teams>div+div{border-left:1px solid #EFEBE3}",
    "#ecb .ecb-th{display:flex;align-items:center;gap:6px;padding:6px 10px 0;font:800 calc(var(--fs) - 2px) system-ui;color:#4A4F57}#ecb .ecb-th i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:4px;color:#fff;font-size:15px}",
    "#ecb .ecb-chip{min-height:46px;border:1px solid #D9D3C7;background:#F7F5F0;border-radius:4px;font:700 var(--fs) system-ui;color:#14171C;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}",
    "#ecb .ecb-chip.ab{color:#8A8F98;text-decoration:line-through}#ecb .ecb-chip.sel{background:#14171C;color:#fff;border-color:#14171C;text-decoration:none;box-shadow:0 0 0 3px var(--ecb,#A4161A)}#ecb .ecb-chip.on{background:var(--ecb,#A4161A);color:#fff;border-color:var(--ecb,#A4161A)}",
    "#ecb .ecb-bar{position:absolute;left:0;right:0;bottom:0;background:#fff;border-top:3px solid var(--ecb,#A4161A);display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;box-shadow:0 -4px 16px rgba(0,0,0,.12);font-size:var(--fs)}#ecb .ecb-bar .sp{margin-left:auto}#ecb .ecb-bar button{min-height:46px;border:1px solid #D9D3C7;background:#F7F5F0;color:#14171C;font:700 var(--fs) system-ui;padding:0 14px;border-radius:4px;cursor:pointer}",
    "#ecb .ecb-card{background:#fff;border:1px solid #E6E1D6;border-radius:4px;padding:12px 14px;margin:0 0 10px}#ecb .ecb-card h4{margin:0 0 8px;font-size:calc(var(--fs) - 1px)}",
    "#ecb .ecb-match{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px}#ecb .ecb-match .t{display:flex;align-items:center;gap:8px;font:800 calc(var(--fs) + 2px) system-ui}#ecb .ecb-match .t.r{justify-content:flex-end;text-align:right}",
    "#ecb .ecb-sq{display:inline-block;width:16px;height:16px;border-radius:3px;flex:none}#ecb .ecb-sc{font:900 calc(var(--fs) + 12px) system-ui;min-width:110px;text-align:center}",
    "#ecb .ecb-sub{display:flex;justify-content:center;gap:16px;color:#4A4F57;font:700 calc(var(--fs) - 2px) system-ui;margin-top:6px;flex-wrap:wrap}",
    "#ecb table.ecb-t{width:100%;border-collapse:collapse;background:#fff;border:1px solid #E6E1D6}#ecb .ecb-t th,#ecb .ecb-t td{padding:10px;border-bottom:1px solid #EFEBE3;text-align:center;font-size:var(--fs)}#ecb .ecb-t th{background:#F7F5F0;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#4A4F57}#ecb .ecb-t td:nth-child(2){text-align:left;font-weight:800}",
    "#ecb .ecb-step{display:flex;align-items:stretch}#ecb .ecb-step>span{display:flex;align-items:center;padding:0 10px;background:#EAE6DD;font:800 13px system-ui;border-radius:4px 0 0 4px}#ecb .ecb-step>button{width:46px;min-height:46px;border:1px solid #D9D3C7;border-left:0;background:#fff;font:800 20px system-ui;cursor:pointer}#ecb .ecb-step>b{display:flex;align-items:center;justify-content:center;min-width:42px;border-top:1px solid #D9D3C7;border-bottom:1px solid #D9D3C7;background:#fff}#ecb .ecb-step>button:last-child{border-radius:0 4px 4px 0}",
    "#ecb .ecb-mut{color:#6A6F78}#ecb .ecb-chips{display:flex;flex-wrap:wrap;gap:6px}",
    "#ecb .ecb-sit{display:block;width:100%;text-align:left;background:#fff;border:1px solid #E6E1D6;border-left:5px solid #D9D3C7;border-radius:4px;padding:10px 12px;margin:0 0 8px;font:inherit;color:inherit;cursor:pointer}#ecb .ecb-sit.on{border-left-color:var(--ecb,#A4161A);background:#FFF8F0}#ecb .ecb-sit b{display:block}#ecb .ecb-sit small{display:block;color:#6A6F78;margin-top:3px}",
    "#ecb .ecb-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:clamp(10px,1.2vw,18px)}",
    "#ecb .ecb-res{display:flex;flex-wrap:wrap;gap:6px}#ecb .ecb-res span{padding:6px 10px;background:#F7F5F0;border-radius:4px;font-weight:700}",
    ".ecb-mod{position:fixed;inset:0;z-index:2147483300;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none}",
    ".ecb-mod>div{background:#fff;border-radius:6px;max-width:580px;width:100%;max-height:90vh;overflow:auto;padding:16px;box-shadow:0 18px 40px rgba(0,0,0,.3)}.ecb-mod h3{margin:0 0 6px;font-size:19px}.ecb-mod p{margin:0 0 12px;color:#4A4F57}",
    ".ecb-mod .ls{display:flex;flex-direction:column}.ecb-mod .ls button{min-height:50px;border:1px solid #E6E1D6;border-top:0;background:#fff;font:700 16px system-ui;text-align:left;padding:0 14px;cursor:pointer}.ecb-mod .ls button:first-child{border-top:1px solid #E6E1D6;border-radius:4px 4px 0 0}.ecb-mod .ls button:last-child{border-radius:0 0 4px 4px}.ecb-mod .ls button:hover{background:#F7F5F0}",
    ".ecb-mod .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}.ecb-mod .ft button{min-height:46px;border:1px solid #D9D3C7;background:#fff;border-radius:4px;font:700 15px system-ui;padding:0 16px;cursor:pointer}.ecb-mod .ft button.pl{background:#14171C;color:#fff;border-color:#14171C}",
    ".ecb-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483400;background:#14171C;color:#fff;padding:12px 18px;border-radius:4px;font:700 15px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.25)}",
    ".ecb-mini{background:#fff;border:1px solid #E6E1D6;border-left:5px solid var(--ecb,#A4161A);border-radius:4px;padding:10px 12px;margin:0 0 12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-family:system-ui,sans-serif}.ecb-mini b.h{font-size:16px}.ecb-mini span.r{display:inline-flex;align-items:center;gap:6px;font-weight:700;padding:4px 8px;background:#F7F5F0;border-radius:4px}.ecb-mini button{margin-left:auto;min-height:42px;border:2px solid var(--ecb,#A4161A);background:#fff;border-radius:4px;font:800 14px system-ui;padding:0 12px;cursor:pointer}"
  ].join("\n"); document.head.appendChild(s); }
  function modal(html, bind) { var m = document.createElement("div"); m.className = "ecb-mod"; m.innerHTML = "<div>" + html + "</div>"; document.body.appendChild(m); m.addEventListener("click", function (e) { if (e.target === m) m.remove(); }); bind(m, function () { m.remove(); }); return m; }
  function ask(t, txt, ok) { return new Promise(function (res) { modal("<h3>" + esc(t) + "</h3><p>" + esc(txt) + "</p><div class=\"ft\"><button data-n>Annuler</button><button class=\"pl\" data-y>" + esc(ok || "Continuer") + "</button></div>", function (m, close) { m.querySelector("[data-n]").onclick = function () { close(); res(false); }; m.querySelector("[data-y]").onclick = function () { close(); res(true); }; }); }); }
  function pick(t, sub, L, none) { return new Promise(function (res) { modal("<h3>" + esc(t) + "</h3>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "<div class=\"ls\">" + L.map(function (x, i) { return "<button data-i=\"" + i + "\">" + esc(x) + "</button>"; }).join("") + (none ? "<button data-i=\"-1\">" + esc(none) + "</button>" : "") + "</div><div class=\"ft\"><button data-n>Annuler</button></div>", function (m, close) {
      m.querySelectorAll("[data-i]").forEach(function (b) { b.onclick = function () { close(); res(+b.dataset.i); }; }); m.querySelector("[data-n]").onclick = function () { close(); res(null); }; }); }); }
  async function askMotif(titre) { var M = motifs(), i = await pick("Motif du changement", titre, M, "Sans motif"); return i == null ? null : i >= 0 ? M[i] : ""; }

  function chip(c, k, N) { var cap = c.clubs.some(function (cl) { return cl.cap === k; }); return "<button type=\"button\" class=\"ecb-chip" + (U.sel === k ? " sel" : "") + (absent(c.cls, k) ? " ab" : "") + "\" data-k=\"" + esc(k) + "\">" + (cap ? "★ " : "") + esc(N[k] || k) + "</button>"; }
  function seg(label, a, opts, cur) { return "<div class=\"ecb-grp\"><span>" + esc(label) + "</span>" + opts.map(function (o) { return "<button type=\"button\" data-a=\"" + a + "\" data-v=\"" + o[0] + "\" class=\"" + (String(cur) === String(o[0]) ? "on" : "") + "\">" + esc(o[1]) + "</button>"; }).join("") + "</div>"; }
  function clubCard(c, cl, ci, N, edit) { var n = cl.t.reduce(function (s, t) { return s + t.length; }, 0);
    return "<div class=\"ecb-club\"><div class=\"ecb-ch\" style=\"background:" + esc(cl.col) + "\">" + (edit && U.ren === ci ? "<input type=\"text\" data-ren=\"" + ci + "\" value=\"" + esc(cl.nom) + "\" maxlength=\"30\" aria-label=\"Nom du club\"><button type=\"button\" class=\"ic\" data-a=\"renok\">✓</button>" : "<button type=\"button\" class=\"nm\" " + (edit ? "data-a=\"ren\" data-ci=\"" + ci + "\" title=\"Renommer\"" : "") + ">" + esc(cl.nom) + "</button>") + "<span style=\"font-weight:700\">" + n + "</span>" + (edit ? "<button type=\"button\" class=\"ic\" data-a=\"pal\" data-ci=\"" + ci + "\" aria-label=\"Couleur\">🎨</button>" : "") + "</div>"
      + (edit && U.pal === ci ? "<div class=\"ecb-pal\">" + couleurs().map(function (col) { return "<button type=\"button\" data-a=\"col\" data-ci=\"" + ci + "\" data-v=\"" + col + "\" style=\"background:" + col + "\" aria-label=\"" + col + "\"></button>"; }).join("") + "</div>" : "")
      + "<div class=\"ecb-teams\" style=\"grid-template-columns:repeat(" + c.k + ",1fr)\">" + cl.t.slice(0, c.k).map(function (t, ti) { return "<div><div class=\"ecb-th\"><i style=\"background:" + esc(cl.col) + "\">" + L3[ti] + "</i>Équipe " + L3[ti] + " · " + t.length + "</div><div class=\"ecb-zone\" data-z=\"" + ci + ":" + ti + "\">" + t.map(function (k) { return chip(c, k, N); }).join("") + "</div></div>"; }).join("") + "</div></div>"; }
  function vComp(c) { var M = members(c.cls), N = nameOf(c.cls), placed = {}; c.clubs.forEach(function (cl) { cl.t.forEach(function (t) { t.forEach(function (k) { placed[k] = 1; }); }); });
    var free = M.filter(function (m) { return !placed[m.k]; });
    var h = "<div class=\"ecb-row\">" + seg("Mode club", "on", [[1, "Activé"], [0, "Désactivé"]], c.on ? 1 : 0) + seg("Clubs", "n", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]], c.clubs.length) + seg("Équipes", "k", [[2, "A · B"], [3, "A · B · C"]], c.k) + seg("A et B", "ab", [["niv", "De niveau"], ["eq", "Équivalentes"]], c.ab) + "<button type=\"button\" class=\"ecb-b gh\" data-a=\"prop\">🎲 Proposer</button></div>";
    h += c.lock ? "<div class=\"ecb-hint\"><span>🔒 <b>Composition validée.</b> Touche un élève, puis une équipe pour le déplacer, ou un autre élève pour les échanger : le motif est noté.</span><button type=\"button\" class=\"ecb-b gh sp\" data-a=\"unlock\">✎ Recomposer librement</button></div>"
      : "<div class=\"ecb-hint\"><span>Touche un élève, puis l'équipe où le placer (ou un autre élève pour les échanger).</span><button type=\"button\" class=\"ecb-b pl sp\" data-a=\"lock\" " + (c.clubs.length ? "" : "disabled") + ">✓ Valider la composition</button></div>";
    if (!c.on) h += "<div class=\"ecb-hint\" style=\"border-left-color:#E0A800\"><span>Le mode club est désactivé : les équipes de l'appli ne changent pas. Active-le pour que les tablettes, les matchs et les terrains utilisent les équipes des clubs.</span></div>";
    var pq = reqs(c.cls).filter(function (r) { return !r.st; }).length; if (pq) h += "<div class=\"ecb-hint\" style=\"border-left-color:#E0A800\"><span>📨 " + pq + " demande" + (pq > 1 ? "s" : "") + " de transfert des clubs à valider.</span><button type=\"button\" class=\"ecb-b pl sp\" data-a=\"tab\" data-v=\"hist\">Voir</button></div>";
    if (free.length || !c.clubs.length) h += "<div class=\"ecb-zone ecb-free\" data-z=\"-1:0\"><h4>Sans club · " + free.length + "</h4>" + free.map(function (m) { return chip(c, m.k, N); }).join("") + "</div>";
    h += "<div class=\"ecb-grid\">" + c.clubs.map(function (cl, ci) { return clubCard(c, cl, ci, N, true); }).join("") + "</div>";
    if (!c.clubs.length) h += "<p class=\"ecb-mut\">Choisis le nombre de clubs, puis « 🎲 Proposer » pour une répartition équilibrée d'après les niveaux des élèves (🧩 Niveaux & groupes), ou place les élèves toi-même.</p>";
    return h; }
  function workLines(c) { var L = []; c.clubs.forEach(function (cl) { for (var j = 0; j < c.k; j++) { var w = work(c.cls, cl.id + ":" + L3[j]); if (w && (w.el || w.sit)) L.push("<div class=\"ecb-card\" style=\"border-left:5px solid " + esc(cl.col) + "\"><b>" + esc(cl.nom + " " + L3[j]) + "</b> · 🎯 " + esc(w.el || "—") + (w.sit ? "<br><span class=\"ecb-mut\">Situation : " + esc(w.sit.t) + "</span>" : "") + "</div>"); } }); return L.join(""); }
  function vRenc(c) { var G = rencontres(c.cls), a = A(), h = "<div class=\"ecb-row\">" + seg("Déroulement", "alt", [[0, "A et B en même temps"], [1, "A puis B : l'autre s'entraîne"]], c.alt ? 1 : 0) + (a && a.plan && c.on ? "<button type=\"button\" class=\"ecb-b pl\" data-a=\"plan\">🗓 Créer les rencontres du jour</button>" : "") + "</div>"
      + "<div class=\"ecb-hint\"><span>Rencontre de clubs = <b>A contre A</b> et <b>B contre B</b> ; le score du club est la somme. " + (c.alt ? "Pendant que les équipes A jouent, les équipes B s'entraînent sur la situation qu'elles ont choisie (🏟 Mon club, sur leur tablette), puis on inverse." : "Les équipes au repos arbitrent, observent ou coachent.") + "</span></div>";
    if (!c.on) h += "<p class=\"ecb-mut\">Active le mode club (🧩 Composition) pour créer les rencontres.</p>";
    var wl = workLines(c); if (wl) h += "<h3 style=\"margin:14px 0 8px\">🎯 Ce que les équipes travaillent aujourd'hui</h3><div class=\"ecb-two\">" + wl + "</div>";
    if (!G.length) return h + "<p class=\"ecb-mut\">Aucune rencontre jouée pour l'instant : les scores arrivent ici dès que les matchs sont terminés sur les tablettes.</p>";
    var days = []; G.forEach(function (g) { if (days.indexOf(g.day) < 0) days.push(g.day); });
    return h + days.map(function (d) { return "<h3 style=\"margin:14px 0 8px\">" + (d === today() ? "Aujourd'hui" : frD(d)) + "</h3><div class=\"ecb-two\">" + G.filter(function (g) { return g.day === d; }).map(function (g) { var x = c.clubs[g.c1], y = c.clubs[g.c2]; if (!x || !y) return "";
      return "<div class=\"ecb-card\"><div class=\"ecb-match\"><div class=\"t\"><span class=\"ecb-sq\" style=\"background:" + esc(x.col) + "\"></span>" + esc(x.nom) + "</div><div class=\"ecb-sc\">" + g.s1 + " – " + g.s2 + "</div><div class=\"t r\">" + esc(y.nom) + "<span class=\"ecb-sq\" style=\"background:" + esc(y.col) + "\"></span></div></div><div class=\"ecb-sub\">" + g.L.sort(function (p, q) { return p.L.localeCompare(q.L); }).map(function (l) { return "<span>Équipes " + esc(l.L) + " : " + l.s1 + " – " + l.s2 + "</span>"; }).join("") + "</div></div>"; }).join("") + "</div>"; }).join(""); }
  function vClas(c, ro) { var R = ranking(c.cls), Pt = pts(), st = function (l, i) { return "<div class=\"ecb-step\"><span>" + l + "</span><button type=\"button\" data-a=\"pt\" data-i=\"" + i + "\" data-d=\"-1\" aria-label=\"moins\">−</button><b>" + String(Pt[i]).replace(".", ",") + "</b><button type=\"button\" data-a=\"pt\" data-i=\"" + i + "\" data-d=\"1\" aria-label=\"plus\">+</button></div>"; };
    return (ro ? "<p class=\"ecb-mut\">Victoire " + Pt[0] + " pts · nul " + Pt[1] + " · défaite " + Pt[2] + "</p>" : "<div class=\"ecb-row\">" + st("Victoire", 0) + st("Nul", 1) + st("Défaite", 2) + "</div>") + (c.clubs.length ? "<table class=\"ecb-t\" data-eps-nosort><tr><th>#</th><th>Club</th><th>Pts</th><th>J</th><th>V</th><th>N</th><th>D</th><th>Marqués</th><th>Encaissés</th><th>±</th></tr>" + R.map(function (r, i) { return "<tr" + (U.me && c.clubs[U.me.ci] === r.cl ? " style=\"background:#FFF8F0\"" : "") + "><td>" + (i + 1) + "</td><td><span class=\"ecb-sq\" style=\"background:" + esc(r.cl.col) + ";vertical-align:-3px;margin-right:8px\"></span>" + esc(r.cl.nom) + "</td><td><b>" + String(r.pts).replace(".", ",") + "</b></td><td>" + r.J + "</td><td>" + r.V + "</td><td>" + r.N + "</td><td>" + r.D + "</td><td>" + r.p + "</td><td>" + r.c + "</td><td>" + (r.p - r.c > 0 ? "+" : "") + (r.p - r.c) + "</td></tr>"; }).join("") + "</table>" : "<p class=\"ecb-mut\">Pas encore de clubs.</p>"); }
  function vHist(c) { var N = nameOf(c.cls), RQ = reqs(c.cls), pend = RQ.filter(function (r) { return !r.st; });
    var h = pend.length ? "<h3 style=\"margin:0 0 8px\">📨 Demandes de transfert des clubs</h3>" + pend.map(function (r) { return "<div class=\"ecb-card\"><b>" + esc(r.fromNom) + "</b> propose : " + esc(N[r.k] || r.k) + " ⇄ " + esc(N[r.k2] || r.k2) + " (" + esc(r.toNom) + ")" + (r.m ? "<br><span class=\"ecb-mut\">Motif : " + esc(r.m) + "</span>" : "") + "<div class=\"ecb-row\" style=\"margin:8px 0 0\"><button type=\"button\" class=\"ecb-b pl\" data-a=\"rqok\" data-id=\"" + esc(r.id) + "\">✓ Accepter</button><button type=\"button\" class=\"ecb-b gh\" data-a=\"rqno\" data-id=\"" + esc(r.id) + "\">✕ Refuser</button></div></div>"; }).join("") : "";
    return h + "<div class=\"ecb-hint\"><span>Changements notés depuis la validation de la composition (mi-temps, rééquilibrage, mercato…), par toi ou par les clubs.</span>" + (c.hist.length ? "<button type=\"button\" class=\"ecb-b gh sp\" data-a=\"undo\">↩ Annuler le dernier</button>" : "") + "</div>"
      + (c.hist.length ? "<table class=\"ecb-t\" data-eps-nosort><tr><th>Date</th><th>Élève</th><th>De</th><th>Vers</th><th>Motif</th><th>Par</th></tr>" + c.hist.slice().reverse().map(function (x) { return "<tr><td>" + frD(x.d) + "</td><td>" + esc(N[x.k] || x.n || x.k) + "</td><td>" + esc(x.f) + "</td><td>" + esc(x.t) + "</td><td>" + esc(x.m || "—") + "</td><td>" + esc(x.by || "Enseignant") + "</td></tr>"; }).join("") + "</table>" : "<p class=\"ecb-mut\">Aucun changement pour l'instant.</p>"); }

  /* ----- côté élèves : 🏟 Mon club ----- */
  function vFeuille(c) { var cl = c.clubs[U.me.ci], N = nameOf(c.cls), ed = elevesFeuille();
    return "<div class=\"ecb-hint\"><span>" + (ed ? "Feuille de match du club : touche un joueur, puis l'autre équipe pour le faire passer (ou un autre joueur pour les échanger). Le motif est noté et l'enseignant le voit." : "Feuille de match du club (lecture seule : l'enseignant fait les changements).") + "</span></div><div class=\"ecb-grid\">" + clubCard(c, cl, U.me.ci, N, false) + "</div>"; }
  function vWork(c) { var cl = c.clubs[U.me.ci], h = "";
    for (var j = 0; j < c.k; j++) { var team = cl.id + ":" + L3[j], w = work(c.cls, team) || {}, R = teamResults(c.cls, team).slice(0, 4), S = rankSits(sits(c.cls), w.el || ""), mine = U.me.L === L3[j];
      h += "<div class=\"ecb-card\" style=\"border-left:5px solid " + esc(cl.col) + "\"><h3 style=\"margin:0 0 6px\">Équipe " + L3[j] + (mine ? " · c'est nous" : "") + "</h3>"
        + (R.length ? "<div class=\"ecb-res\" style=\"margin:0 0 10px\">" + R.map(function (r) { return "<span>" + (r.n > r.e ? "✅" : r.n === r.e ? "🟰" : "❌") + " " + r.n + " – " + r.e + " contre " + esc(r.adv) + "</span>"; }).join("") + "</div>" : "<p class=\"ecb-mut\" style=\"margin:0 0 10px\">Pas encore de match terminé.</p>")
        + "<h4>1 · Ce qu'on a vu pendant les matchs : on travaille…</h4><div class=\"ecb-chips\">" + elements().map(function (e) { return "<button type=\"button\" class=\"ecb-chip" + (w.el === e ? " on" : "") + "\" data-a=\"wel\" data-t=\"" + esc(team) + "\" data-v=\"" + esc(e) + "\">" + esc(e) + "</button>"; }).join("") + "</div>"
        + "<h4 style=\"margin-top:12px\">2 · Notre situation d'entraînement" + (c.alt ? " (pendant que l'autre équipe joue)" : "") + "</h4>"
        + (S.length ? S.slice(0, w.el ? 4 : 3).map(function (s) { return "<button type=\"button\" class=\"ecb-sit" + (w.sit && w.sit.t === s.t ? " on" : "") + "\" data-a=\"wsit\" data-t=\"" + esc(team) + "\" data-v=\"" + esc(s.t) + "\"><b>" + (w.sit && w.sit.t === s.t ? "✓ " : "") + esc(s.t) + " <span class=\"ecb-mut\" style=\"font-weight:600\">· " + esc(s.src) + "</span></b><small>" + esc(s.cons) + "</small>" + (s.crQ ? "<small>✅ Réussi si : " + esc(s.crQ) + "</small>" : "") + "</button>"; }).join("") : "<p class=\"ecb-mut\">Aucune situation proposée pour l'instant (leçon du jour ou banque de l'activité).</p>")
        + "</div>"; }
    return "<div class=\"ecb-hint\"><span>Choisissez ensemble ce que vous voulez améliorer d'après vos matchs, puis la situation pour vous entraîner. L'enseignant le voit dans les rencontres.</span></div><div class=\"ecb-two\">" + h + "</div>"; }
  function vMerc(c) { var cl = c.clubs[U.me.ci], N = nameOf(c.cls), mine = reqs(c.cls).filter(function (r) { return r.from === cl.id; }).slice(-5).reverse();
    return "<div class=\"ecb-hint\"><span>Proposer un échange de joueurs avec un autre club : l'enseignant accepte ou refuse.</span><button type=\"button\" class=\"ecb-b pl sp\" data-a=\"mreq\">📨 Proposer un transfert</button></div>"
      + (mine.length ? mine.map(function (r) { return "<div class=\"ecb-card\">" + esc(N[r.k] || r.k) + " ⇄ " + esc(N[r.k2] || r.k2) + " (" + esc(r.toNom) + ") · <b>" + (r.st === 1 ? "✅ accepté" : r.st === 2 ? "❌ refusé" : "⏳ en attente") + "</b></div>"; }).join("") : "<p class=\"ecb-mut\">Aucune demande.</p>"); }

  function draw() { if (!W) return; var c = getC(U.cls), a = A(); var col = (a && a.color) || "#A4161A"; W.style.setProperty("--ecb", col);
    var EL = !!U.me, me = EL ? c.clubs[U.me.ci] : null; if (EL && !me) { close(); return; }
    W.classList.toggle("selon", !!U.sel && (U.tab === "comp" || U.tab === "feuille"));
    var T = EL ? [["feuille", "📋 Feuille de match"], ["work", "🎯 À travailler"]].concat(mercato() ? [["merc", "🔁 Transferts"]] : []).concat([["clas", "🏆 Classement"]]) : [["comp", "🧩 Composition"], ["renc", "🗓 Rencontres"], ["clas", "🏆 Classement"], ["hist", "🔁 Changements"]];
    if (!T.some(function (t) { return t[0] === U.tab; })) U.tab = T[0][0];
    var st = W.querySelector(".ecb-body") ? W.querySelector(".ecb-body").scrollTop : 0;
    W.innerHTML = "<div class=\"ecb-top\"><div class=\"ecb-logo\"><i style=\"" + (me ? "background:" + esc(me.col) : "") + "\">🏟</i><span><b>" + (me ? esc(me.nom) : "Clubs") + "</b><small>" + esc(U.cls) + (me ? " · équipe " + U.me.L : " · " + c.clubs.length + " club" + (c.clubs.length > 1 ? "s" : "")) + "</small></span></div><div class=\"ecb-tabs\">" + T.map(function (t) { return "<button type=\"button\" data-a=\"tab\" data-v=\"" + t[0] + "\" class=\"" + (U.tab === t[0] ? "on" : "") + "\">" + t[1] + "</button>"; }).join("") + "</div><button type=\"button\" class=\"ecb-x\" data-a=\"close\">✕ Fermer</button></div><div class=\"ecb-body\">"
      + (EL ? (U.tab === "work" ? vWork(c) : U.tab === "merc" ? vMerc(c) : U.tab === "clas" ? vClas(c, 1) : vFeuille(c)) : (U.tab === "renc" ? vRenc(c) : U.tab === "clas" ? vClas(c) : U.tab === "hist" ? vHist(c) : vComp(c))) + "</div>"
      + (U.sel && (U.tab === "comp" || U.tab === "feuille") ? "<div class=\"ecb-bar\"><span><b>" + esc(nameOf(U.cls)[U.sel] || U.sel) + "</b> : touche une équipe, ou un autre élève pour les échanger</span><span class=\"sp\"></span>" + (!EL && where(c, U.sel) ? "<button type=\"button\" data-a=\"cap\">★ Capitaine</button>" : "") + (!EL && !c.lock ? "<button type=\"button\" data-a=\"free\">↩ Sans club</button>" : "") + "<button type=\"button\" data-a=\"desel\">✕ Annuler</button></div>" : "");
    var b = W.querySelector(".ecb-body"); if (b) b.scrollTop = st; var inp = W.querySelector("[data-ren]"); if (inp) { inp.focus(); inp.select(); } }
  async function moveTo(c, k, ci, ti) { var w = where(c, k), EL = !!U.me; if (w && w.ci === ci && w.ti === ti) { U.sel = null; return draw(); }
    if (EL && (!w || w.ci !== U.me.ci || ci !== U.me.ci)) { toast("Un transfert vers un autre club se demande dans 🔁 Transferts"); return; }
    if (c.lock && w && ci >= 0 && w.ci !== ci && !mercato()) { toast("Mercato fermé : change-le dans ⚙ Paramètres (Mode club)"); return; }
    if (c.lock && ci < 0) return;
    var to = ci >= 0 ? c.clubs[ci].nom + " " + L3[ti] : "Sans club", m = "";
    if (c.lock || EL) { m = await askMotif((nameOf(c.cls)[k] || k) + " : " + lab(c, w) + " → " + to); if (m === null) return; c = getC(U.cls); w = where(c, k); c.hist.push({ at: Date.now(), d: today(), k: k, f: lab(c, w), t: to, m: m, w: w, to: [ci, ti], by: EL ? "Club " + c.clubs[U.me.ci].nom : "" }); }
    place(c, k, ci, ti); U.sel = null; save(c); draw(); }
  async function swap(c, k1, k2) { var w1 = where(c, k1), w2 = where(c, k2), EL = !!U.me; if (!w1 && !w2) { U.sel = k2; return draw(); }
    if (EL && (!w1 || !w2 || w1.ci !== U.me.ci || w2.ci !== U.me.ci)) { toast("Un transfert vers un autre club se demande dans 🔁 Transferts"); return; }
    if (c.lock && w1 && w2 && w1.ci !== w2.ci && !mercato()) { toast("Mercato fermé : change-le dans ⚙ Paramètres (Mode club)"); return; }
    if (c.lock && (!w1 || !w2)) { toast("Composition validée : place d'abord l'élève sans club dans une équipe"); return; }
    if (c.lock || EL) { var N = nameOf(c.cls), m = await askMotif((N[k1] || k1) + " ⇄ " + (N[k2] || k2)); if (m === null) return; c = getC(U.cls); w1 = where(c, k1); w2 = where(c, k2); if (!w1 || !w2) return; var by = EL ? "Club " + c.clubs[U.me.ci].nom : "";
      c.hist.push({ at: Date.now(), d: today(), k: k1, f: lab(c, w1), t: lab(c, w2), m: m, w: w1, to: [w2.ci, w2.ti], by: by }); c.hist.push({ at: Date.now(), d: today(), k: k2, f: lab(c, w2), t: lab(c, w1), m: m, w: w2, to: [w1.ci, w1.ti], by: by }); }
    var cap1 = w1 && c.clubs[w1.ci].cap === k1, cap2 = w2 && c.clubs[w2.ci].cap === k2;
    take(c, k1); take(c, k2); if (w2) c.clubs[w2.ci].t[w2.ti].push(k1); if (w1) c.clubs[w1.ci].t[w1.ti].push(k2);
    if (cap1 && w2 && w1.ci === w2.ci) c.clubs[w1.ci].cap = k1; if (cap2 && w1 && w1.ci === w2.ci) c.clubs[w2.ci].cap = k2;
    U.sel = null; save(c); draw(); }
  function setWork(c, team, f) { var id = workId(c.cls, team), o = ld().items[id]; o = o && !o.del ? o : { id: id, app: APP, cls: c.cls, team: team, d: today() }; f(o); put(o); }
  async function mercReq(c) { var me = c.clubs[U.me.ci], N = nameOf(c.cls); var mineK = [].concat.apply([], me.t.slice(0, c.k));
    if (!mineK.length) return; var i1 = await pick("Qui part ?", "Joueur de " + me.nom, mineK.map(function (k) { return N[k] || k; })); if (i1 == null) return;
    var others = c.clubs.map(function (cl, i) { return i; }).filter(function (i) { return i !== U.me.ci; }); if (!others.length) return; var i2 = await pick("Avec quel club ?", "", others.map(function (i) { return c.clubs[i].nom; })); if (i2 == null) return;
    var oc = c.clubs[others[i2]], oK = [].concat.apply([], oc.t.slice(0, c.k)); if (!oK.length) return; var i3 = await pick("Qui arrive ?", "Joueur de " + oc.nom, oK.map(function (k) { return N[k] || k; })); if (i3 == null) return;
    var m = await askMotif((N[mineK[i1]] || "") + " ⇄ " + (N[oK[i3]] || "")); if (m === null) return;
    put({ id: "p|" + APP + "|" + norm(c.cls) + "|" + uid(), app: APP, cls: c.cls, at: Date.now(), from: me.id, fromNom: me.nom, to: oc.id, toNom: oc.nom, k: mineK[i1], k2: oK[i3], m: m, st: 0 });
    toast("Demande envoyée à l'enseignant"); draw(); }
  async function act(e) { var t = e.target.closest("[data-a],[data-k],[data-z]"); if (!t || !W.contains(t)) return; var c = getC(U.cls), a = t.dataset.a, EL = !!U.me;
    if (t.dataset.k != null && !a) { if (EL && !elevesFeuille()) return; var k = t.dataset.k; if (U.sel == null) { U.sel = k; return draw(); } if (U.sel === k) { U.sel = null; return draw(); } return swap(c, U.sel, k); }
    if (t.dataset.z && !a) { if (U.sel == null) return; var z = t.dataset.z.split(":"); return moveTo(c, U.sel, +z[0], +z[1]); }
    if (a === "close") return close();
    if (a === "tab") { U.tab = t.dataset.v; U.sel = null; return draw(); }
    if (a === "desel") { U.sel = null; return draw(); }
    if (a === "wel") { setWork(c, t.dataset.t, function (o) { o.el = o.el === t.dataset.v ? "" : t.dataset.v; }); return draw(); }
    if (a === "wsit") { var S = sits(c.cls).filter(function (s) { return s.t === t.dataset.v; })[0]; setWork(c, t.dataset.t, function (o) { o.sit = o.sit && o.sit.t === t.dataset.v ? null : S || { t: t.dataset.v }; }); return draw(); }
    if (a === "mreq") return mercReq(c);
    if (EL) return;
    if (a === "free") { var k0 = U.sel; take(c, k0); U.sel = null; save(c); return draw(); }
    if (a === "cap") { var w = where(c, U.sel); if (w) c.clubs[w.ci].cap = c.clubs[w.ci].cap === U.sel ? "" : U.sel; U.sel = null; save(c, 1); return draw(); }
    if (a === "on") { var on = +t.dataset.v; if (on && !c.on) { var T0 = []; try { T0 = A() ? A().teams(c.cls) || [] : []; } catch (er) {} if (T0.filter(function (x) { return !x.club; }).length && !(await ask("Activer le mode club ?", "Les équipes actuelles de " + c.cls + " seront remplacées par les équipes des clubs (les matchs déjà joués restent enregistrés).", "Activer"))) return; }
      c.on = on; save(c); return draw(); }
    if (a === "n") { var n = +t.dataset.v; if (n < c.clubs.length) { var lost = c.clubs.slice(n).reduce(function (s, cl) { return s + cl.t.reduce(function (x, y) { return x + y.length; }, 0); }, 0); if (lost && !(await ask("Retirer des clubs ?", lost + " élève(s) repasseront « Sans club ».", "Retirer"))) return; } setClubs(c, n); save(c); return draw(); }
    if (a === "k") { var k2 = +t.dataset.v; if (k2 < c.k) { c.clubs.forEach(function (cl) { while (cl.t.length > k2) { var x = cl.t.pop(); cl.t[k2 - 1] = cl.t[k2 - 1].concat(x); } }); } c.k = k2; c.clubs.forEach(function (cl) { while (cl.t.length < k2) cl.t.push([]); }); save(c); return draw(); }
    if (a === "ab") { c.ab = t.dataset.v; put(c); return draw(); }
    if (a === "alt") { c.alt = +t.dataset.v; put(c); return draw(); }
    if (a === "prop") { var has = c.clubs.some(function (cl) { return cl.t.some(function (x) { return x.length; }); }); if (has && !(await ask("Nouvelle proposition ?", "La composition actuelle sera remplacée (clubs équilibrés d'après les niveaux, équipes " + (c.ab === "eq" ? "équivalentes" : "de niveau") + ").", "Proposer"))) return; if (!c.clubs.length) setClubs(c, 2); proposer(c); U.sel = null; save(c); return draw(); }
    if (a === "lock") { c.lock = 1; U.sel = null; save(c); toast("Composition validée" + (c.on ? " : les tablettes ont les équipes des clubs" : "")); return draw(); }
    if (a === "unlock") { if (!(await ask("Recomposer librement ?", "Les déplacements ne seront plus notés dans les changements jusqu'à la prochaine validation.", "Recomposer"))) return; c.lock = 0; put(c); return draw(); }
    if (a === "ren") { U.ren = +t.dataset.ci; U.pal = -1; return draw(); }
    if (a === "renok") { return renOk(); }
    if (a === "pal") { U.pal = U.pal === +t.dataset.ci ? -1 : +t.dataset.ci; return draw(); }
    if (a === "col") { var ci = +t.dataset.ci; if (c.clubs[ci]) c.clubs[ci].col = t.dataset.v; U.pal = -1; save(c); return draw(); }
    if (a === "pt") { var P0 = pts(), i = +t.dataset.i; P0[i] = Math.max(0, Math.min(10, P0[i] + (+t.dataset.d))); try { EPSP.set("club_pts", P0.join(" ; ")); } catch (er) {} return draw(); }
    if (a === "plan") { try { A().plan(c.cls); toast("Rencontres du jour créées : A contre A, B contre B" + (c.alt ? ", l'une après l'autre" : "")); } catch (er) { toast("Impossible de créer les rencontres"); } return draw(); }
    if (a === "rqok" || a === "rqno") { var r = ld().items[t.dataset.id]; if (!r) return; if (a === "rqok") { var w1 = where(c, r.k), w2 = where(c, r.k2); if (!w1 || !w2) { toast("Un des joueurs a déjà changé d'équipe"); r.st = 2; put(r); return draw(); }
        c.hist.push({ at: Date.now(), d: today(), k: r.k, f: lab(c, w1), t: lab(c, w2), m: r.m || "Mercato", w: w1, to: [w2.ci, w2.ti], by: "Club " + r.fromNom }); c.hist.push({ at: Date.now(), d: today(), k: r.k2, f: lab(c, w2), t: lab(c, w1), m: r.m || "Mercato", w: w2, to: [w1.ci, w1.ti], by: "Club " + r.fromNom });
        take(c, r.k); take(c, r.k2); c.clubs[w2.ci].t[w2.ti].push(r.k); c.clubs[w1.ci].t[w1.ti].push(r.k2); save(c); }
      r.st = a === "rqok" ? 1 : 2; put(r); return draw(); }
    if (a === "undo") { var hx = c.hist.pop(); if (hx && hx.w) { place(c, hx.k, hx.w.ci, hx.w.ti); var prev = c.hist[c.hist.length - 1]; if (prev && prev.at === hx.at && prev.m === hx.m && prev.k !== hx.k) { c.hist.pop(); if (prev.w) place(c, prev.k, prev.w.ci, prev.w.ti); } } save(c); return draw(); } }
  function renOk() { var inp = W && W.querySelector("[data-ren]"); if (!inp) return; var c = getC(U.cls), ci = +inp.dataset.ren, v = inp.value.trim(); if (v && c.clubs[ci]) { c.clubs[ci].nom = v.slice(0, 30); save(c); } U.ren = -1; draw(); }
  function mount() { css(); if (!W) { W = document.createElement("div"); W.id = "ecb"; W.addEventListener("click", act); W.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.dataset.ren != null) renOk(); if (e.key === "Escape") { if (U.sel) { U.sel = null; draw(); } else close(); } }); } document.body.appendChild(W); try { document.documentElement.classList.add("ecb-on"); } catch (e) {} draw(); }
  function open(cls) { cls = cls || (function () { try { var x = window.epsCurrentClass && window.epsCurrentClass(); return x && x.nom; } catch (e) { return ""; } })(); if (!cls) { toast("Choisis d'abord une classe"); return; }
    U = { cls: cls, tab: "comp", sel: null, ren: -1, pal: -1, me: null }; mount(); }
  /* tablette d'équipe : son club (d'après epsTabInfo : classe + nom d'équipe) */
  function myTeam() { var o = {}; try { o = (window.epsTabInfo && window.epsTabInfo()) || {}; } catch (e) {} if (!o.cls || !o.eq || !on(o.cls)) return null; var a = A(), T = []; try { T = a.teams(o.cls) || []; } catch (e) {}
    var t = T.filter(function (x) { return x.nom === o.eq && x.club; })[0]; if (!t) return null; var p = t.club.split(":"), c = getC(o.cls), ci = c.clubs.findIndex(function (x) { return x.id === p[0]; }); return ci < 0 ? null : { cls: o.cls, ci: ci, L: p[1] }; }
  function openEleve() { var m = myTeam(); if (!m) { toast("Cette tablette n'est pas celle d'une équipe de club"); return; } U = { cls: m.cls, tab: "feuille", sel: null, ren: -1, pal: -1, me: { ci: m.ci, L: m.L } }; mount(); }
  function close() { if (W) W.remove(); W = null; try { document.documentElement.classList.remove("ecb-on"); } catch (e) {} var a = A(); try { if (a && a.redraw) a.redraw(); } catch (e) {} }
  function on(cls) { var c = getC(cls); return !!(c.on && c.clubs.length); }
  /* encart du 📡 Suivi : classement des clubs, un appui ouvre la fenêtre */
  function mini(cls) { if (!on(cls)) return ""; css(); var R = ranking(cls), a = A(), pq = reqs(cls).filter(function (r) { return !r.st; }).length; return "<div class=\"ecb-mini\" style=\"--ecb:" + esc((a && a.color) || "#A4161A") + "\"><b class=\"h\">🏟 Clubs</b>" + R.map(function (r, i) { return "<span class=\"r\"><span class=\"ecb-sq\" style=\"background:" + esc(r.cl.col) + ";width:12px;height:12px;border-radius:2px;display:inline-block\"></span>" + (i + 1) + ". " + esc(r.cl.nom) + " · " + String(r.pts).replace(".", ",") + " pt" + (r.pts > 1 ? "s" : "") + "</span>"; }).join("") + (pq ? "<span class=\"r\" style=\"background:#FFF1C2\">📨 " + pq + " transfert" + (pq > 1 ? "s" : "") + " à valider</span>" : "") + "<button type=\"button\" data-epsclub-open=\"" + esc(cls) + "\">Ouvrir</button></div>"; }
  /* carte d'entrée (👥 Classe) */
  function card(cls) { css(); var c = getC(cls), n = c.clubs.length, a = A(); return "<div class=\"ecb-mini\" style=\"--ecb:" + esc((a && a.color) || "#A4161A") + "\"><b class=\"h\">🏟 Mode club</b><span class=\"r\">" + (c.on && n ? n + " clubs · équipes " + L3.slice(0, c.k).split("").join(" · ") + (c.lock ? " · composition validée" : "") : "Clubs stables, équipes A et B, rencontres A contre A et B contre B") + "</span><button type=\"button\" data-epsclub-open=\"" + esc(cls) + "\">" + (c.on && n ? "Ouvrir" : "Créer les clubs") + "</button></div>"; }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-epsclub-open]"); if (b) { e.preventDefault(); e.stopPropagation(); open(b.getAttribute("data-epsclub-open")); } }, true);
  /* bouton « 🏟 Mon club » des tablettes d'équipe (élèves) : dans le bandeau, à côté de « ✋ Enseignant » */
  function btn() { var b = document.getElementById("ecb-mb"), m = !teach() && myTeam(), host = null, call = document.getElementById("eps-callb");
    if (W) return; /* fenêtre du club ouverte : rien à poser */
    if (call && call.getClientRects().length && !call.closest("#ecb")) host = call.parentNode; else { var L = document.querySelectorAll("[data-eps-bar]"); for (var i = 0; i < L.length; i++) if (L[i].getClientRects().length) { host = L[i]; break; } }
    if (!m || !host) { if (b) b.style.display = "none"; return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "ecb-mb"; b.className = "epsb"; b.textContent = "🏟 Mon club"; b.onclick = openEleve; }
    if (b.parentNode !== host) { if (call && call.parentNode === host) host.insertBefore(b, call); else host.appendChild(b); } b.style.display = ""; }
  function boot() { if (!window.EPSD || !EPSD.store) return setTimeout(boot, 500); EPSD.store({ pre: "cb|", key: K, onChange: function () { if (W && !U.sel && U.ren < 0 && !document.querySelector(".ecb-mod")) draw(); } }); noms(); couleurs(); motifs(); pts(); mercato(); elevesFeuille(); elements();
    var n = 0; setInterval(function () { if (document.visibilityState === "hidden") return; n++; try { btn(); } catch (e) {} if (W && n % 3 === 0 && window.EPSD && EPSD.syncOne && navigator.onLine !== false) try { EPSD.syncOne(K); } catch (e) {} }, 2000); }
  window.EPSCLUB = { open: open, openEleve: openEleve, close: close, on: on, schedule: schedule, ranking: ranking, rencontres: rencontres, mini: mini, card: card, get: getC, teamsOf: teamsOf, proposer: proposer, myTeam: myTeam, sits: sits };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
