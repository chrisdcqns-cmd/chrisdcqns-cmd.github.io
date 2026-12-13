/* EPS – Autonomie et numérique : 🥇 « Partenaire en or » (échauffement), commun à toutes les applis d'activité (chargé par eps-home.js).
   D'après la situation d'EPS Régal (R. Galek) : par deux, réussir un contrat en 3 essais au maximum, puis changer obligatoirement de partenaire ;
   le plus grand total de points désigne le partenaire en or (filles / garçons).
   - Enseignant : bouton 🥇 dans la barre → réglages (contrats par activité, barème, règles, fin, note), lancement, suivi en direct, podium, notes.
   - Lancement = TOUTES les tablettes de l'appli (même celles des groupes) passent en saisie libre « Partenaire en or » : n'importe quel binôme
     saisit sur la tablette la plus proche. « Repasser en tablettes de groupe » rend chaque tablette à son écran habituel (rien n'y est perdu).
   Données : eps.or.v1 (synchronisées, chiffrées, préfixe « or| ») : cf-<appli> (réglages), se-<id> (partie : app, cls, d, on, t0, stop, cfg), en-<id> (contrat saisi). */
(function () {
  if (window.EPSOR) return;
  var MA = location.pathname.match(/\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//); if (!MA) return;
  var APP = MA[1], K = "eps.or.v1", VUE = !!window.EPS_VUE_ELEVE;
  var NOMS = { escalade: "Escalade", relais: "Relais Vitesse", volley: "Volley-ball", badminton: "Badminton", danse: "Danse", acrosport: "Acrosport", orientation: "Course d'orientation", ccf: "CCF", crosstraining: "Cross-training", basket: "Basket-ball", biathlon: "Biathlon", natation: "Natation", tennistable: "Tennis de table", handball: "Handball", ultimate: "Ultimate", step: "Step" };
  /* bibliothèques de contrats [texte, précision] ; modifiables dans les réglages */
  var LIB = {
    badminton: ["Badminton", [["10 services courts d'affilée", "Le volant tombe entre la ligne de service court et 1 m derrière"], ["10 dégagés d'affilée sans faute", "Le volant passe au-dessus de la raquette du partenaire"], ["8 échanges amorti – contre-amorti", "Le volant reste dans la zone avant"], ["10 échanges raquette haute", "Coude haut, frapper devant soi"], ["6 échanges drive en revers", "Échanges à plat à mi-court"]]],
    tt: ["Tennis de table", [["8 échanges en coup droit uniquement", "Balles lentes, au milieu de la table"], ["8 échanges en revers uniquement", "Raquette devant soi, coude près du corps"], ["6 échanges coup droit – revers alternés", "Le partenaire alterne les côtés"], ["5 services réussis d'affilée chacun", "Rebond dans la moitié adverse, service réglementaire"]]],
    volley: ["Volley-ball", [["10 passes à 10 doigts au-dessus du filet", "Ballon haut, frappe au-dessus du front"], ["8 manchettes d'affilée à deux", "Plan de frappe stable, jambes fléchies"], ["6 enchaînements manchette – passe", "Une manchette pour soi, une passe au partenaire"], ["5 services réussis d'affilée dans la moitié adverse", "Chacun son tour, le partenaire renvoie le ballon"]]],
    basket: ["Basket-ball", [["10 passes à deux en course sans faute", "Le ballon ne touche pas le sol"], ["5 paniers en double pas (un passeur, un tireur)", "On inverse les rôles à chaque panier"], ["8 passes à terre d'affilée", "Le rebond arrive à la taille du partenaire"], ["3 paniers d'affilée au lancer franc à deux", "Le rebondeur renvoie au tireur"]]],
    ultimate: ["Ultimate", [["10 revers à plat d'affilée à 8 m", "Le disque ne touche pas le sol"], ["10 coups droits d'affilée à 6 m", "Deux doigts sous le disque, coup de poignet"], ["8 passes d'affilée, le receveur en mouvement", "Je lance devant sa course"], ["6 réceptions d'affilée à une main", "Main droite, puis main gauche"], ["5 passes longues attrapées à 15 m", "Le receveur part avant le lancer"]]],
    handball: ["Handball", [["10 passes à deux en course sans faute", "Le ballon ne touche pas le sol, on reçoit en courant"], ["8 passes d'affilée à trois, un joueur par couloir", "Traversée du terrain sans dribble"], ["5 tirs cadrés d'affilée à 7 m", "Un passeur, un tireur, un gardien ; on tourne"], ["4 buts d'affilée en tir en appui à 6 m", "Bras armé au-dessus de l'épaule, je vise un coin"], ["3 arrêts du gardien sur 6 tirs", "Tirs à mi-hauteur, jamais vers la tête"]]],
    hand: ["Handball / football", [["10 passes à deux en course sans faute", "Le ballon ne sort pas du couloir"], ["5 tirs cadrés d'affilée à deux", "Un passeur, un tireur, on inverse"], ["8 contrôles – passes du pied faible", "Contrôle orienté puis passe"]]],
    autre: ["Autre activité", [["10 échanges d'affilée sans faute", "À adapter à l'activité"], ["8 réalisations réussies d'affilée", "Le partenaire compte à voix haute"]]]
  };
  var DEFLIB = { badminton: "badminton", volley: "volley", basket: "basket", ultimate: "ultimate", handball: "handball", tennistable: "tt" }[APP] || "autre";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function ld() { var v = jget(K, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
  function put(it) { var V = ld(), o = V.items[it.id]; it.u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; try { localStorage.setItem(K, JSON.stringify(V)); } catch (e) {} if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); if (window.EPSD && EPSD.syncOne) setTimeout(function () { try { EPSD.syncOne(K); } catch (e) {} }, 300); }
  function get(id) { var o = ld().items[id]; return o && !o.del ? o : null; }
  function all() { var V = ld(); return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (o) { return o && !o.del; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function frD(d) { var p = String(d || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] : d; }
  function teach() { try { return !!(window.EPSD && EPSD.isTeacher && EPSD.isTeacher()); } catch (e) { return false; } }
  function toast(t) { var d = document.createElement("div"); d.className = "eor-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }
  function nf(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }

  /* ---------- réglages ---------- */
  function defCfg() { return { id: "cf-" + APP, app: APP, lib: DEFLIB, contrats: LIB[DEFLIB][1].slice(0, 3).map(function (c) { return { t: c[0], d: c[1], on: 1 }; }), ordre: "seq", modele: "deg", essais: 3, pts: [10, 6, 3], rate: 1, noRep: 1, maxSame: 2, fin: "part", finN: 12, finMin: 15, cls: "fg", note: 0, sur: 2, nmode: "pal", pal: [[90, 2], [60, 1.5], [30, 1], [0, 0.5]] }; }
  function cfg() { var c = get("cf-" + APP), d = defCfg(); if (!c) return d; Object.keys(d).forEach(function (k) { if (c[k] == null) c[k] = d[k]; }); return c; }
  function setCfg(f) { var c = cfg(); f(c); fixPts(c); put(c); }
  function fixPts(c) { c.essais = Math.max(1, Math.min(5, +c.essais || 3)); var p = (c.pts || []).slice(0, c.essais); while (p.length < c.essais) p.push(Math.max(1, (p[p.length - 1] || 4) - 2)); c.pts = p; }
  function ptsOf(cf, r, win) { /* r : 1..essais = réussi à l'essai r ; 0 = raté */ if (!r) return cf.modele === "point" ? 1 : (cf.modele === "regal" ? 1 : cf.rate); if (cf.modele === "regal") return 10; if (cf.modele === "point") return win ? 100 : 10; return cf.pts[r - 1] != null ? cf.pts[r - 1] : 1; }

  /* ---------- classes et élèves (listes communes) ---------- */
  function classes() { try { return window.EPSL ? EPSL.items() : []; } catch (e) { return []; } }
  function clsObj(n) { var k = norm(n); return classes().filter(function (o) { return norm(o.nom) === k; })[0] || null; }
  function eleves(n) {
    var o = clsObj(n); if (!o || !window.EPSL) return []; var P = EPSL.people(o), cnt = {};
    P.forEach(function (p) { var f = norm(p.prenom); cnt[f] = (cnt[f] || 0) + 1; });
    return P.map(function (p) { var g = ""; try { g = EPSD.genre.get(p.full).g; } catch (e) {} return { full: p.full, k: norm(p.full), lab: (p.prenom || p.full) + (cnt[norm(p.prenom)] > 1 && p.nom ? " " + p.nom.charAt(0).toUpperCase() + "." : ""), prenom: p.prenom || p.full, nom: p.nom || "", g: g }; })
      .sort(function (a, b) { return a.lab.localeCompare(b.lab, "fr"); });
  }
  function curCls() { try { var c = window.epsCurrentClass && window.epsCurrentClass(); return c && c.nom || ""; } catch (e) { return ""; } }
  function tabCls() { var o = {}; try { if (typeof window.epsTabInfo === "function") o = window.epsTabInfo() || {}; } catch (e) {} return o.cls || curCls(); }

  /* ---------- parties et résultats ---------- */
  function sessions() { return all().filter(function (o) { return o.id.indexOf("se-") === 0 && o.app === APP; }).sort(function (a, b) { return (b.t0 || 0) - (a.t0 || 0); }); }
  function active() { return sessions().filter(function (s) { return s.on; })[0] || null; }
  function entries(sid) { return all().filter(function (o) { return o.id.indexOf("en-") === 0 && o.se === sid; }).sort(function (a, b) { return a.at - b.at; }); }
  function stats(s) {
    var E = entries(s.id), L = eleves(s.cls), M = {};
    L.forEach(function (e) { M[e.k] = { e: e, pts: 0, part: {}, n: 0, r1: 0, ok: 0, mid: 0, ko: 0, last: null, seq: [], byC: {} }; });
    function row(k, full) { if (!M[k]) M[k] = { e: { full: full, k: k, lab: full, g: "" }, pts: 0, part: {}, n: 0, r1: 0, ok: 0, mid: 0, ko: 0, last: null, seq: [], byC: {} }; return M[k]; }
    E.forEach(function (x) {
      [[x.a, x.b, x.pa], [x.b, x.a, x.pb]].forEach(function (z) {
        var R = row(norm(z[0]), z[0]), pk = norm(z[1]); R.pts += z[2]; R.n++; R.part[pk] = R.part[pk] || { full: z[1], n: 0, pts: 0, r: [] }; R.part[pk].n++; R.part[pk].pts += z[2]; R.part[pk].r.push(x.r);
        if (x.r === 1) R.r1++; if (x.r && x.r < (s.cfg.essais || 3)) R.ok++; else if (x.r) R.mid++; else R.ko++; if (x.r && (s.cfg.essais || 3) === 1) { R.ok++; R.mid--; }
        R.last = pk; R.seq.push(x.r); var ck = x.ct || "?"; R.byC[ck] = R.byC[ck] || []; R.byC[ck].push(x.r);
      });
    });
    var rows = Object.keys(M).map(function (k) { var R = M[k]; R.np = Object.keys(R.part).length; return R; });
    return { rows: rows, E: E, M: M };
  }
  function rank(rows, g) { return rows.filter(function (r) { return !g || r.e.g === g; }).slice().sort(function (a, b) { return b.pts - a.pts || b.r1 - a.r1 || a.e.lab.localeCompare(b.e.lab, "fr"); }); }
  function noteOf(cf, R, rows) {
    if (!cf.note) return null; var sur = +cf.sur || 2;
    if (cf.nmode === "rang") { var mx = Math.max.apply(null, rows.map(function (r) { return r.pts; }).concat([1])); return Math.round(sur * R.pts / mx * 4) / 4; }
    var P = (cf.pal || []).slice().sort(function (a, b) { return b[0] - a[0]; }); for (var i = 0; i < P.length; i++) if (R.pts >= P[i][0]) return Math.min(sur, P[i][1]); return 0;
  }
  function checkEnd(s) {
    if (!s || !s.on || s.stop) return; var cf = s.cfg || cfg(), fin = false;
    if (cf.fin === "part") fin = stats(s).rows.some(function (r) { return r.np >= cf.finN; });
    else if (cf.fin === "chrono") fin = Date.now() - s.t0 >= cf.finMin * 60000;
    if (fin) { s.stop = Date.now(); put(s); }
  }

  /* ---------- styles ---------- */
  function css() {
    if (document.getElementById("eor-css")) return; var st = document.createElement("style"); st.id = "eor-css";
    st.textContent = ".eor{position:fixed;inset:0;z-index:2147483000;background:#F4F1EA;color:#14171C;overflow:auto;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-user-select:none;user-select:none}" +
      ".eor *{box-sizing:border-box}.eor-top{position:sticky;top:0;z-index:2;background:#14171C;color:#fff;display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:4px solid #C99A06;flex-wrap:wrap}" +
      ".eor-top b{font-size:1.15rem}.eor-top small{color:#c7ccd4;font-weight:600}.eor-top .sp{flex:1}" +
      ".eor-bd{max-width:1180px;margin:0 auto;padding:14px 18px 60px}.eor-band{background:#fff8e1;border-bottom:1px solid #eadca6;padding:8px 18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}" +
      ".eor-prog{height:10px;background:#e4dfd4;position:relative;flex:1;min-width:120px;max-width:320px}.eor-prog i{position:absolute;left:0;top:0;bottom:0;background:#0B7A75}" +
      ".eor-lbl{font-size:.74rem;font-weight:800;letter-spacing:.06em;color:#0B7A75;text-transform:uppercase;margin:14px 0 6px}" +
      ".eor-card{background:#fff;border:1px solid #E2DDD2;border-radius:4px;padding:14px 16px;margin-bottom:12px}.eor-card h3{margin:0 0 6px;font-size:1.05rem}" +
      ".eor-m{color:#6A6F78;font-size:.86rem}.eor-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:760px){.eor-g2{grid-template-columns:1fr}}" +
      ".eor-names{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));border-top:1px solid #E2DDD2;border-left:1px solid #E2DDD2}" +
      ".eor-names button{background:#fff;border:0;border-right:1px solid #E2DDD2;border-bottom:1px solid #E2DDD2;padding:10px 4px;min-height:62px;font:800 .98rem system-ui,sans-serif;color:#14171C;cursor:pointer}" +
      ".eor-names button small{display:block;font-weight:600;font-size:.72rem;color:#6A6F78}.eor-names .on{background:#0B7A75;color:#fff}.eor-names .on small{color:#d6efec}" +
      ".eor-names button:disabled{background:#ece8df;color:#a7a196;cursor:default}" +
      ".eor-seg{display:inline-flex;flex-wrap:wrap}.eor-seg button{border:1px solid #E2DDD2;border-left-width:0;background:#fff;padding:9px 13px;font:700 .88rem system-ui,sans-serif;color:#14171C;cursor:pointer;min-height:40px}" +
      ".eor-seg button:first-child{border-left-width:1px;border-radius:3px 0 0 3px}.eor-seg button:last-child{border-radius:0 3px 3px 0}.eor-seg .on{background:#0B7A75;border-color:#0B7A75;color:#fff}" +
      ".eor-b{background:#0B7A75;color:#fff;border:1px solid #0B7A75;font:800 .92rem system-ui,sans-serif;padding:10px 15px;border-radius:3px;cursor:pointer;min-height:42px}.eor-b.alt{background:#fff;color:#0B7A75}.eor-b.red{background:#b02a2a;border-color:#b02a2a}.eor-b.gold{background:#C99A06;border-color:#C99A06}.eor-b:disabled{opacity:.45}" +
      ".eor-top .eor-b{background:#1f232a;border-color:#3a3f48;color:#fff}" +
      ".eor-step{display:inline-flex;border:1px solid #E2DDD2;border-radius:3px;background:#fff;vertical-align:middle}.eor-step button{border:0;background:#fff;color:#0B7A75;font:900 1.15rem system-ui;padding:4px 13px;cursor:pointer;min-height:38px}.eor-step span{min-width:46px;text-align:center;font-weight:800;padding:8px 4px;border-left:1px solid #E2DDD2;border-right:1px solid #E2DDD2}" +
      ".eor-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}" +
      ".eor-chk{display:flex;align-items:center;gap:10px;font-weight:700;cursor:pointer;margin:8px 0;background:none;border:0;font-size:.92rem;color:#14171C;text-align:left;padding:0}.eor-chk i{width:26px;height:26px;flex:none;border:2px solid #b9b3a6;border-radius:3px;display:flex;align-items:center;justify-content:center;font-style:normal;color:#fff;background:#fff}.eor-chk.on i{background:#0B7A75;border-color:#0B7A75}" +
      ".eor-ctr{border:1px solid #E2DDD2;border-left:5px solid #0B7A75;padding:8px 10px;margin-bottom:6px;display:flex;align-items:center;gap:8px;background:#fff}.eor-ctr.off{border-left-color:#b9b3a6;opacity:.6}.eor-ctr input{flex:1;min-width:0;border:1px solid #E2DDD2;padding:7px;font:inherit;-webkit-user-select:text;user-select:text}" +
      ".eor-ctr .n{font-weight:900;color:#0B7A75;width:20px}.eor-ctr button{border:1px solid #E2DDD2;background:#fff;min-width:38px;min-height:38px;cursor:pointer;font-weight:800}" +
      ".eor-res{display:grid;grid-template-columns:1fr 1fr;border:1px solid #E2DDD2}.eor-res button{border:0;border-right:1px solid #E2DDD2;border-bottom:1px solid #E2DDD2;padding:18px 8px;font:900 1.2rem system-ui,sans-serif;cursor:pointer;min-height:96px}" +
      ".eor-res button small{display:block;font-size:.82rem;font-weight:700;margin-top:4px}.eor-res .sh{display:block;font-size:1.9rem;line-height:1}" +
      ".eor-ok{background:#e7f5ec;color:#1e7a45}.eor-mid{background:#fff4e0;color:#a26300}.eor-ko{background:#fbe9e9;color:#a83232}" +
      ".eor-big{font-size:1.55rem;font-weight:900;margin:4px 0}" +
      ".eor-pod{display:flex;align-items:flex-end;justify-content:center;margin:10px 0}.eor-pod div{width:31%;max-width:170px;text-align:center;color:#fff;font-weight:900;padding:8px 4px}.eor-pod small{display:block;font-weight:700;font-size:.8rem}" +
      ".eor table{border-collapse:collapse;width:100%;font-size:.86rem}.eor th{background:#14171C;color:#fff;text-align:left;padding:6px 8px;font-size:.75rem}.eor td{padding:6px 8px;border-bottom:1px solid #E2DDD2;background:#fff}" +
      ".eor .mx td{text-align:center;padding:3px;font-size:.7rem;min-width:26px;height:24px;border:1px solid #fff}.eor .mx th{padding:3px;font-size:.68rem;text-align:center}" +
      ".eor-note{background:#fff8e1;border-left:4px solid #C99A06;padding:8px 12px;font-size:.86rem;margin-top:8px}" +
      ".eor-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483600;background:#14171C;color:#fff;padding:12px 18px;font:700 1rem system-ui,sans-serif;border-left:5px solid #C99A06}" +
      ".eor-dlg{position:fixed;inset:0;z-index:2147483500;background:rgba(20,23,28,.6);display:flex;align-items:center;justify-content:center;padding:16px}.eor-dlg>div{background:#fff;max-width:520px;width:100%;padding:18px;border-top:5px solid #C99A06}" +
      "#eor-tb{font-size:1.05rem}";
    document.head.appendChild(st);
  }
  function dlg(html, btns) { var d = document.createElement("div"); d.className = "eor-dlg"; d.innerHTML = "<div>" + html + '<div class="eor-row" style="justify-content:flex-end;margin-top:14px">' + btns.map(function (b, i) { return '<button class="eor-b ' + (b[2] || "") + '" data-i="' + i + '">' + b[0] + "</button>"; }).join("") + "</div></div>"; d.querySelectorAll("[data-i]").forEach(function (x) { x.onclick = function () { d.remove(); var f = btns[+x.dataset.i][1]; if (f) f(); }; }); document.body.appendChild(d); return d; }
  function stepper(k, v) { return '<span class="eor-step"><button data-st="' + k + '" data-d="-1">−</button><span>' + esc(nf(v)) + '</span><button data-st="' + k + '" data-d="1">+</button></span>'; }
  function seg(k, opts, v) { return '<span class="eor-seg">' + opts.map(function (o) { return '<button data-sg="' + k + '" data-v="' + esc(o[0]) + '" class="' + (String(v) === String(o[0]) ? "on" : "") + '">' + esc(o[1]) + "</button>"; }).join("") + "</span>"; }
  function chk(k, on, t) { return '<button class="eor-chk' + (on ? " on" : "") + '" data-ck="' + k + '"><i>✓</i>' + t + "</button>"; }

  /* ================= TABLETTE (élèves) ================= */
  var TS = { me: "", pa: "", ct: -1, step: 1, view: "", sid: "" }, TEL = null, PREVIEW = false;
  var TSIG = "";
  function tabShow(force) {
    var s = active(); if (s) checkEnd(s); s = active();
    var want = s && !VUE && dispo() && (PREVIEW || !teach()) && (PREVIEW || !tabCls() || norm(tabCls()) === norm(s.cls) || !clsObj(tabCls()));
    if (!want) { if (TEL) { TEL.remove(); TEL = null; } PREVIEW = false; return; }
    if (TS.sid !== s.id) TS = { me: "", pa: "", ct: -1, step: 1, view: "", sid: s.id };
    css(); if (!TEL) { TEL = document.createElement("div"); TEL.className = "eor"; TEL.id = "eor-tab"; document.body.appendChild(TEL); TSIG = ""; }
    var sig = (localStorage.getItem(K) || "").length + "|" + (localStorage.getItem(K) || "").slice(-200) + "|" + JSON.stringify(TS) + "|" + PREVIEW + "|" + (s.cfg.fin === "chrono" ? Math.floor(Date.now() / 30000) : 0);
    if (sig === TSIG && !force) return; TSIG = sig;
    var y = TEL.scrollTop; TEL.innerHTML = tabHtml(s); TEL.scrollTop = y; tabBind(s);
  }
  function tabHtml(s) {
    var cf = s.cfg, S = stats(s), me = TS.me && S.M[TS.me], top = Math.max.apply(null, S.rows.map(function (r) { return r.np; }).concat([0]));
    var h = '<div class="eor-top"><b>🥇 Partenaire en or</b><small>' + esc(NOMS[APP] + " · " + s.cls) + ' · tablette libre : n\'importe quel binôme saisit ici</small><span class="sp"></span>' +
      (PREVIEW ? '<button class="eor-b" data-tx>✕ Fermer l\'aperçu</button>' : "") + "</div>";
    if (s.stop) return h + podiumHtml(s, S, true);
    var fin = cf.fin === "part" ? "STOP à " + cf.finN + " partenaires" : cf.fin === "chrono" ? "STOP à " + cf.finMin + " min (" + Math.max(0, Math.ceil((s.t0 + cf.finMin * 60000 - Date.now()) / 60000)) + " min restantes)" : "STOP donné par l'enseignant";
    var pc = cf.fin === "part" ? Math.min(100, top / cf.finN * 100) : cf.fin === "chrono" ? Math.min(100, (Date.now() - s.t0) / (cf.finMin * 600)) : 0;
    h += '<div class="eor-band"><span class="eor-m">' + (me ? "<b>" + esc(me.e.lab) + "</b> : " + me.np + " partenaire(s) · " : "") + esc(fin) + '</span><div class="eor-prog"><i style="width:' + pc + '%"></i></div>' + (me ? '<b style="margin-left:auto;font-size:1.25rem;color:#C99A06">' + me.pts + " pts</b>" : "") + "</div>";
    h += '<div class="eor-bd">';
    if (TS.view === "bilan" && me) return h + bilanHtml(s, S, me) + "</div>";
    var L = eleves(s.cls); if (!L.length) return h + '<div class="eor-card">Aucun élève dans la liste de ' + esc(s.cls) + ".</div></div>";
    h += '<div class="eor-g2" style="grid-template-columns:1.25fr 1fr"><div>';
    h += '<div class="eor-lbl">1. Qui es-tu ?</div><div class="eor-names">' + L.map(function (e) { var R = S.M[e.k]; return '<button data-me="' + esc(e.k) + '" class="' + (TS.me === e.k ? "on" : "") + '">' + esc(e.lab) + "<small>" + (R ? R.pts : 0) + " pts</small></button>"; }).join("") + "</div>";
    if (TS.me) {
      h += '<div class="eor-lbl">2. Avec qui tu joues ce contrat ?</div><div class="eor-names">' + L.filter(function (e) { return e.k !== TS.me; }).map(function (e) {
        var why = whyNot(s, S, TS.me, e.k), n = me && me.part[e.k] ? me.part[e.k].n : 0;
        return '<button data-pa="' + esc(e.k) + '" class="' + (TS.pa === e.k ? "on" : "") + '"' + (why ? " disabled" : "") + ">" + esc(e.lab) + "<small>" + (why || (n ? n + " fois" : "jamais joué")) + "</small></button>"; }).join("") + "</div>";
      h += '<div class="eor-m" style="margin-top:6px">Grisé : impossible (même partenaire qu\'au contrat précédent, ou maximum atteint).</div>';
      h += '<div style="margin-top:12px"><button class="eor-b alt" data-bil>Voir mon bilan</button></div>';
    }
    h += "</div><div>";
    if (TS.me && TS.pa) {
      var C = (cf.contrats || []).filter(function (c) { return c.on; }), ci = TS.ct >= 0 && TS.ct < C.length ? TS.ct : propCt(s, S, TS.me, C.length), c = C[ci] || { t: "Contrat", d: "" }; TS.ct = ci;
      var A = S.M[TS.me], B = S.M[TS.pa];
      h += '<div class="eor-lbl">3. Votre contrat</div><div class="eor-card" style="border-left:5px solid #0B7A75"><div class="eor-m" style="font-weight:700">' + esc((A ? A.e.lab : "") + " + " + (B ? B.e.lab : "")) + " · contrat " + (ci + 1) + " / " + C.length + '</div><p class="eor-big">' + esc(c.t) + '</p><div class="eor-m">' + esc(c.d || "") + '</div><div class="eor-m" style="margin-top:6px"><b>' + cf.essais + " essai(s) maximum.</b> Une faute = on recommence à 0 (essai suivant).</div>" +
        (C.length > 1 ? '<div class="eor-row">' + seg("ct", C.map(function (x, i) { return [i, String(i + 1)]; }), ci) + '<span class="eor-m">changer de contrat</span></div>' : "") + "</div>";
      h += '<div class="eor-lbl">4. Résultat (un appui)</div><div class="eor-res">';
      for (var r = 1; r <= cf.essais; r++) { var mid = r === cf.essais && cf.essais > 1; h += '<button data-r="' + r + '" class="' + (mid ? "eor-mid" : "eor-ok") + '"><span class="sh">' + (mid ? "~" : "✓") + "</span>" + (r === 1 ? "1er" : r + "e") + " essai<small>" + (cf.modele === "point" ? "puis on joue un point" : "+" + ptsOf(cf, r) + " pts chacun") + "</small></button>"; }
      h += '<button data-r="0" class="eor-ko"><span class="sh">✗</span>Raté<small>+' + ptsOf(cf, 0) + " pt chacun</small></button></div>";
      h += '<div class="eor-m" style="margin-top:8px">Enregistré pour vous deux, sur toutes les tablettes. Puis chacun va chercher un nouveau partenaire.</div>';
    } else h += '<div class="eor-card" style="margin-top:34px"><h3>Comment ça marche ?</h3><div class="eor-m" style="font-size:.95rem;line-height:1.5">Par deux, réussissez le contrat en <b>' + cf.essais + " essai(s) maximum</b>.<br>Touchez ton nom, puis celui de ton partenaire, puis le résultat.<br>Ensuite, <b>change obligatoirement de partenaire</b>.<br>Le plus grand total de points désigne le partenaire en or" + (cf.cls === "fg" ? " (filles et garçons)" : "") + ".</div></div>";
    return h + "</div></div></div>";
  }
  function whyNot(s, S, a, b) {
    var cf = s.cfg, A = S.M[a], B = S.M[b];
    if (cf.noRep && ((A && A.last === b) || (B && B.last === a))) return "contrat précédent";
    if (cf.maxSame && A && A.part[b] && A.part[b].n >= cf.maxSame) return A.part[b].n + " fois (max)";
    return "";
  }
  function propCt(s, S, a, n) { if (!n) return 0; var A = S.M[a], k = A ? A.n : 0; if (s.cfg.ordre === "rnd") { var h = 0, t = s.id + a + k; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h) % n; } return k % n; }
  function tabBind(s) {
    var q = function (sel, f) { TEL.querySelectorAll(sel).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    q("[data-tx]", function () { PREVIEW = false; tabShow(true); });
    q("[data-me]", function (b) { TS.me = TS.me === b.dataset.me ? "" : b.dataset.me; TS.pa = ""; TS.ct = -1; tabShow(true); });
    q("[data-pa]", function (b) { TS.pa = TS.pa === b.dataset.pa ? "" : b.dataset.pa; TS.ct = -1; tabShow(true); });
    q("[data-sg=ct]", function (b) { TS.ct = +b.dataset.v; tabShow(true); });
    q("[data-bil]", function () { TS.view = "bilan"; tabShow(true); TEL.scrollTop = 0; });
    q("[data-back]", function () { TS.view = ""; tabShow(true); });
    q("[data-pme]", function (b) { TS.me = b.dataset.pme; TS.view = "bilan"; tabShow(true); TEL.scrollTop = 0; });
    q("[data-r]", function (b) { var r = +b.dataset.r; if (s.cfg.modele === "point" && r) return pointWin(s, r); save(s, r, ""); });
  }
  function pointWin(s, r) { var S = stats(s), A = S.M[TS.me], B = S.M[TS.pa]; dlg('<h3 style="margin:0 0 6px">Contrat réussi ! Jouez un point.</h3><p class="eor-m">Le gagnant marque 100 points, l\'autre 10.</p><b>Qui a gagné le point ?</b>', [[esc(A.e.lab), function () { save(s, r, "a"); }, ""], [esc(B.e.lab), function () { save(s, r, "b"); }, ""], ["Annuler", null, "alt"]]); }
  function save(s, r, w) {
    var S = stats(s), A = S.M[TS.me], B = S.M[TS.pa]; if (!A || !B) return; var C = (s.cfg.contrats || []).filter(function (c) { return c.on; }), c = C[TS.ct] || {};
    var dup = S.E.filter(function (x) { return Date.now() - x.at < 90000 && ((norm(x.a) === A.e.k && norm(x.b) === B.e.k) || (norm(x.a) === B.e.k && norm(x.b) === A.e.k)); })[0];
    function go() {
      var pa = ptsOf(s.cfg, r, w === "a"), pb = ptsOf(s.cfg, r, w === "b");
      put({ id: "en-" + uid(), se: s.id, app: APP, cls: s.cls, d: s.d, a: A.e.full, b: B.e.full, r: r, w: w, pa: pa, pb: pb, ct: c.t || "", at: Date.now(), dev: (window.EPSD && EPSD.devId && EPSD.devId()) || "" });
      toast("✓ Enregistré : +" + pa + " pts pour " + A.e.lab + ", +" + pb + " pour " + B.e.lab + ". Changez de partenaire !");
      TS.me = ""; TS.pa = ""; TS.ct = -1; tabShow(true); if (TEL) TEL.scrollTop = 0;
    }
    if (dup) dlg("<h3 style=\"margin:0 0 6px\">Déjà saisi ?</h3><p>" + esc(A.e.lab + " et " + B.e.lab) + " ont déjà un contrat enregistré il y a moins de 2 minutes" + (dup.dev && window.EPSD && EPSD.devId && dup.dev !== EPSD.devId() ? " (sur une autre tablette)" : "") + ".</p>", [["Ne pas compter", function () { TS.pa = ""; tabShow(true); }, "alt"], ["C'est un nouveau contrat", go, ""]]);
    else go();
  }
  function podiumHtml(s, S, tab) {
    var cf = s.cfg, h = '<div class="eor-bd">' + (tab ? '<div class="eor-card" style="text-align:center;border-top:5px solid #b02a2a"><div class="eor-big">STOP !</div><div class="eor-m">Le Partenaire en or est terminé. Attendez la suite de la leçon.</div></div>' : "");
    var G = cf.cls === "fg" ? [["f", "Filles"], ["g", "Garçons"]] : [["", "Toute la classe"]];
    h += '<div class="eor-g2">' + G.map(function (g) { var R = rank(S.rows, g[0]).filter(function (r) { return r.n; }); return '<div class="eor-card"><h3>🥇 ' + g[1] + "</h3>" + pod(R) + "</div>"; }).join("") + "</div>";
    if (tab) { var L = eleves(s.cls); h += '<div class="eor-lbl">Voir mon bilan : touche ton nom</div><div class="eor-names">' + L.map(function (e) { var R = S.M[e.k]; return '<button data-pme="' + esc(e.k) + '">' + esc(e.lab) + "<small>" + (R ? R.pts : 0) + " pts</small></button>"; }).join("") + "</div>"; }
    return h + "</div>";
  }
  function pod(R) {
    if (!R.length) return '<div class="eor-m">Aucun résultat.</div>';
    function c(r, col, hh, m) { return r ? '<div style="background:' + col + ";height:" + hh + 'px">' + esc(r.e.lab) + "<small>" + m + " " + r.pts + " pts</small></div>" : '<div style="height:' + hh + 'px"></div>'; }
    return '<div class="eor-pod">' + c(R[1], "#8b93a1", 86, "🥈") + c(R[0], "#C99A06", 116, "🥇") + c(R[2], "#a8643a", 68, "🥉") + "</div>";
  }
  function bilanHtml(s, S, me) {
    var cf = s.cfg, all2 = rank(S.rows, cf.cls === "fg" ? me.e.g : ""), rk = all2.indexOf(me) + 1, nt = noteOf(cf, me, S.rows);
    var gl = cf.cls === "fg" ? (me.e.g === "f" ? "filles" : "garçons") : "élèves", fe = me.e.g === "f";
    var h = '<div class="eor-card" style="display:flex;align-items:center;gap:20px;border-left:6px solid #C99A06;flex-wrap:wrap"><div style="background:' + (rk === 1 ? "#C99A06" : rk === 2 ? "#8b93a1" : rk === 3 ? "#a8643a" : "#0B7A75") + ';color:#fff;width:96px;height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;border-radius:4px"><span style="font-size:2rem">' + rk + (rk === 1 ? (fe ? "re" : "er") : "e") + '</span><span style="font-size:.78rem">sur ' + all2.length + " " + gl + "</span></div>" +
      '<div style="flex:1;min-width:220px"><div class="eor-m" style="font-weight:700">Partenaire en or · ' + frD(s.d) + '</div><p class="eor-big">' + (s.stop && rk === 1 ? esc(me.e.prenom) + ", tu es " + (fe ? "la partenaire" : "le partenaire") + " en or !" : esc(me.e.prenom) + ", ton bilan") + '</p><div class="eor-m">' + me.pts + " points · " + me.np + " partenaire(s) · " + me.r1 + " contrat(s) réussi(s) du 1er coup" + (nt != null && s.stop ? " · noté <b>" + nf(nt) + " / " + nf(cf.sur) + "</b>" : "") + "</div></div>" +
      '<div style="text-align:center"><div class="eor-lbl" style="margin:0">Tes contrats</div><div style="font-size:1.7rem;font-weight:900"><span style="color:#1e7a45">✓ ' + me.ok + '</span> <span style="color:#a26300">~ ' + me.mid + '</span> <span style="color:#a83232">✗ ' + me.ko + "</span></div></div></div>";
    var P = Object.keys(me.part).map(function (k) { var p = me.part[k]; p.k = k; return p; }).sort(function (a, b) { return b.pts - a.pts; }), lab = function (k, f) { var R = S.M[k]; return R ? R.e.lab : f; };
    h += '<div class="eor-g2"><div class="eor-card"><h3>Avec qui tu as le mieux réussi</h3>' + (P.length ? P.map(function (p, i) { var bad = p.r.every(function (x) { return !x; }); return '<div class="eor-ctr" style="' + (i === 0 ? "border-left-color:#C99A06;background:#fffaf0" : bad ? "border-left-color:#d64545" : "") + '"><span class="n">' + (i === 0 ? "🥇" : bad ? "✗" : i + 1) + '</span><div style="flex:1"><b>' + esc(lab(p.k, p.full)) + '</b><div class="eor-m">' + p.n + " contrat(s) · " + p.r.map(function (x) { return x === 1 ? "1er essai" : x ? x + "e essai" : "raté"; }).join(", ") + '</div></div><b>' + p.pts + " pts</b></div>"; }).join("") : '<div class="eor-m">Pas encore de contrat.</div>') + "</div>";
    var CK = Object.keys(me.byC), weak = null, wv = 9;
    h += '<div class="eor-card"><h3>Par contrat</h3>' + (CK.length ? "<table data-eps-nosort><tr><th>Contrat</th><th>Tentés</th><th>Réussite</th></tr>" + CK.map(function (k) { var a = me.byC[k], ok = a.filter(function (x) { return x; }).length / a.length; if (ok < wv) { wv = ok; weak = k; } return "<tr><td>" + esc(k) + "</td><td>" + a.length + '</td><td style="font-weight:800">' + a.map(function (x) { return x === 1 || (x && x < cf.essais) ? '<span style="color:#1e7a45">✓</span>' : x ? '<span style="color:#a26300">~</span>' : '<span style="color:#a83232">✗</span>'; }).join(" ") + "</td></tr>"; }).join("") + "</table>" : '<div class="eor-m">—</div>') +
      (weak && wv < 1 ? '<div class="eor-note"><b>Ton point à travailler :</b> ' + esc(weak) + ".</div>" : "");
    var H = sessions().filter(function (x) { return norm(x.cls) === norm(s.cls); }).slice(0, 8).reverse().map(function (x) { var R = x.id === s.id ? me : stats(x).M[me.e.k]; return [x.d, R ? R.pts : null]; }).filter(function (x) { return x[1] != null; });
    if (H.length > 1) h += '<div class="eor-lbl">Sur la séquence</div><div class="eor-row" style="font-size:.88rem">' + H.map(function (x) { return frD(x[0]) + " : <b>" + x[1] + "</b>"; }).join(" · ") + ' · record : <b>' + Math.max.apply(null, H.map(function (x) { return x[1]; })) + " pts</b></div>";
    return h + '</div></div><button class="eor-b alt" data-back>‹ Retour</button>';
  }

  /* ================= ENSEIGNANT ================= */
  var TW = null, TT = "set", TG = "f", TCLS = "";
  function tOpen() { css(); if (!TW) { TW = document.createElement("div"); TW.className = "eor"; TW.id = "eor-teach"; document.body.appendChild(TW); } TW.style.display = ""; TT = active() ? "suivi" : "set"; tDraw(); }
  function tDraw() {
    if (!TW || TW.style.display === "none") return; var s = active(), cf = cfg(); if (s) checkEnd(s); s = active();
    var y = TW.scrollTop, h = '<div class="eor-top"><b>🥇 Partenaire en or</b><small>' + esc(NOMS[APP]) + (s ? " · " + esc(s.cls) + (s.stop ? " · terminé" : " · en cours " + Math.floor((Date.now() - s.t0) / 60000) + " min") : "") + '</small><span class="sp"></span>' +
      '<span class="eor-seg">' + [["set", "Réglages"], ["suivi", "Suivi"], ["hist", "Historique"]].map(function (t) { return '<button data-tt="' + t[0] + '" class="' + (TT === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("") + '</span><button class="eor-b" data-tx>✕ Fermer</button></div>';
    h += '<div class="eor-bd">' + (TT === "set" ? setHtml(cf, s) : TT === "suivi" ? suiviHtml(s) : histHtml()) + "</div>";
    TW.innerHTML = h; TW.scrollTop = y; tBind();
  }
  function ctlHtml(s) {
    if (!s) { var L = classes(), cc = [TCLS, curCls()].filter(function (x) { return x && clsObj(x); })[0] || (L[0] && L[0].nom) || ""; TCLS = cc;
      return '<div class="eor-card" style="border-left:5px solid #C99A06"><h3>Lancer sur toutes les tablettes</h3><div class="eor-m">Toutes les tablettes de ' + esc(NOMS[APP]) + ' (même celles des groupes) passent en saisie libre. Tu les rends ensuite à leur groupe d\'un appui.</div><div class="eor-row">' +
        (L.length ? seg("cls", L.map(function (o) { return [o.nom, o.nom]; }), cc) : '<span class="eor-m">Aucune classe : importe d\'abord une liste.</span>') + '</div><div class="eor-row"><button class="eor-b gold" data-go' + (cc ? "" : " disabled") + '>▶ Lancer le Partenaire en or · ' + esc(cc) + "</button></div></div>"; }
    return '<div class="eor-card" style="border-left:5px solid #C99A06"><div class="eor-row" style="margin:0">' + seg("mode", [["on", "Toutes les tablettes : Partenaire en or"], ["off", "Repasser en tablettes de groupe"]], "on") +
      (s.stop ? '<button class="eor-b alt" data-restart>↺ Reprendre la saisie</button>' : '<button class="eor-b red" data-stop>■ STOP · podium</button>') + '<button class="eor-b alt" data-prev>👁 Voir la tablette</button></div></div>';
  }
  function setHtml(cf, s) {
    var C = cf.contrats || [], h = ctlHtml(s);
    h += '<div class="eor-g2"><div class="eor-card"><h3>Contrats</h3><div class="eor-m">Un nouveau contrat à chaque partenaire. Touche ✓ pour garder ou masquer un contrat.</div><div class="eor-row">' + seg("ordre", [["seq", "Dans l'ordre"], ["rnd", "Au hasard"]], cf.ordre) + "</div>" +
      C.map(function (c, i) { return '<div class="eor-ctr' + (c.on ? "" : " off") + '"><span class="n">' + (i + 1) + '</span><div style="flex:1;display:grid;gap:4px"><input data-ct="' + i + '" data-f="t" value="' + esc(c.t) + '" placeholder="Contrat"><input data-ct="' + i + '" data-f="d" value="' + esc(c.d || "") + '" placeholder="Précision (critère de réussite)"></div><button data-con="' + i + '" title="Garder / masquer">' + (c.on ? "✓" : "–") + '</button><button data-cup="' + i + '" title="Monter">▲</button><button data-cdel="' + i + '" title="Supprimer">✕</button></div>'; }).join("") +
      '<div class="eor-row"><button class="eor-b alt" data-cadd>+ Contrat</button></div><div class="eor-lbl">Bibliothèque</div><div class="eor-row">' + seg("lib", Object.keys(LIB).map(function (k) { return [k, LIB[k][0]]; }), cf.lib) + '</div><div class="eor-row"><button class="eor-b alt" data-libuse>Remplacer par les contrats « ' + esc(LIB[cf.lib] ? LIB[cf.lib][0] : "") + ' »</button><button class="eor-b alt" data-libadd>Ajouter ceux qui manquent</button></div></div>';
    h += '<div><div class="eor-card"><h3>Barème</h3><div class="eor-row">' + seg("modele", [["deg", "Dégressif"], ["regal", "EPS Régal (10 / 1)"], ["point", "Point joué (100 / 10)"]], cf.modele) + '</div><div class="eor-row"><span class="eor-m">Essais maximum</span>' + stepper("essais", cf.essais) + "</div>" +
      (cf.modele === "deg" ? cf.pts.map(function (p, i) { return '<div class="eor-row"><span class="eor-m" style="width:150px">✓ Réussi au ' + (i ? i + 1 + "e" : "1er") + " essai</span>" + stepper("p" + i, p) + "</div>"; }).join("") + '<div class="eor-row"><span class="eor-m" style="width:150px">✗ Raté</span>' + stepper("rate", cf.rate) + "</div>" : '<div class="eor-m">' + (cf.modele === "regal" ? "Réussi (quel que soit l'essai) : 10 points chacun · raté : 1 point." : "Réussi : on joue un point, le gagnant marque 100, l'autre 10 · raté : 1 point.") + "</div>") + "</div>";
    h += '<div class="eor-card"><h3>Règles et fin</h3>' + chk("noRep", cf.noRep, "Pas deux contrats d'affilée avec le même partenaire") + '<div class="eor-row">' + chk("maxOn", cf.maxSame > 0, "Même partenaire : maximum sur la partie") + (cf.maxSame > 0 ? stepper("maxSame", cf.maxSame) : "") + "</div>" +
      '<div class="eor-row"><span class="eor-m">STOP quand</span>' + seg("fin", [["part", "un élève a N partenaires"], ["chrono", "chrono"], ["main", "à la main"]], cf.fin) + "</div>" +
      (cf.fin === "part" ? '<div class="eor-row"><span class="eor-m">N =</span>' + stepper("finN", cf.finN) + "</div>" : cf.fin === "chrono" ? '<div class="eor-row"><span class="eor-m">Minutes</span>' + stepper("finMin", cf.finMin) + "</div>" : "") +
      '<div class="eor-row"><span class="eor-m">Classement</span>' + seg("cls2", [["all", "Toute la classe"], ["fg", "Filles · Garçons"]], cf.cls) + "</div></div>";
    h += '<div class="eor-card"><h3>Note</h3>' + chk("note", cf.note, "Noter l'échauffement") + (cf.note ? '<div class="eor-row"><span class="eor-m">sur</span>' + stepper("sur", cf.sur) + seg("nmode", [["pal", "Paliers de points"], ["rang", "Proportionnelle au meilleur"]], cf.nmode) + "</div>" +
      (cf.nmode === "pal" ? (cf.pal || []).map(function (p, i) { return '<div class="eor-row"><span class="eor-m">à partir de</span>' + stepper("pa" + i, p[0]) + '<span class="eor-m">pts →</span>' + stepper("pn" + i, p[1]) + "</div>"; }).join("") : "") : "") + "</div></div></div>";
    return h;
  }
  function suiviHtml(s) {
    if (!s) s = sessions()[0]; if (!s) return ctlHtml(null) + '<div class="eor-card">Aucune partie pour l\'instant.</div>';
    var cf = s.cfg, S = stats(s), top = rank(S.rows, "")[0], mxp = Math.max.apply(null, S.rows.map(function (r) { return r.np; }).concat([0]));
    var h = (s.on ? ctlHtml(s) : '<div class="eor-card"><b>Partie du ' + frD(s.d) + " · " + esc(s.cls) + "</b> (terminée)</div>");
    h += '<div class="eor-row"><span class="eor-m">' + S.E.length + " contrat(s) saisi(s) · le plus avancé : " + mxp + (cf.fin === "part" ? " / " + cf.finN : "") + ' partenaires</span><div class="eor-prog"><i style="width:' + (cf.fin === "part" ? Math.min(100, mxp / cf.finN * 100) : 0) + '%"></i></div>' + (cf.note ? '<button class="eor-b alt" data-pron>📋 Notes pour Pronote</button>' : "") + "</div>";
    var gs = cf.cls === "fg" ? [["f", "Filles"], ["g", "Garçons"], ["", "Tous"]] : [["", "Tous"]]; if (!gs.some(function (g) { return g[0] === TG; })) TG = gs[0][0];
    var R = rank(S.rows, TG);
    h += '<div class="eor-g2"><div class="eor-card"><div class="eor-row" style="justify-content:space-between;margin:0"><h3>Classement</h3>' + seg("tg", gs, TG) + "</div>" + pod(R.filter(function (r) { return r.n; })) +
      "<table data-eps-nosort><tr><th>#</th><th>Élève</th><th>Pts</th><th>Partenaires</th><th>✓ 1er essai</th>" + (cf.note ? "<th>Note /" + nf(cf.sur) + "</th>" : "") + "</tr>" + R.map(function (r, i) { var nt = noteOf(cf, r, S.rows); return "<tr><td>" + (i + 1) + '</td><td data-eps-eleve="' + esc(r.e.full + "|" + s.cls) + '">' + (i === 0 ? "<b>" + esc(r.e.lab) + "</b>" : esc(r.e.lab)) + "</td><td>" + r.pts + "</td><td>" + r.np + "</td><td>" + r.r1 + "</td>" + (cf.note ? "<td>" + (r.n ? nf(nt) : "—") + "</td>" : "") + "</tr>"; }).join("") + "</table></div>";
    var L = S.rows.filter(function (r) { return r.n; }).sort(function (a, b) { return a.e.lab.localeCompare(b.e.lab, "fr"); }), col = function (r) { return r === 1 || (r && r < cf.essais) ? "#2e9e5b" : r ? "#f6c26b" : "#e88"; };
    h += '<div><div class="eor-card"><h3>Qui a joué avec qui</h3><div class="eor-m">Points obtenus ensemble · case vide = jamais joué</div><div style="overflow:auto;margin-top:8px"><table class="mx" data-eps-nosort data-eps-nofreeze style="width:auto"><tr><th></th>' + L.map(function (r) { return "<th>" + esc(r.e.lab.slice(0, 3)) + "</th>"; }).join("") + "</tr>" +
      L.map(function (a) { return '<tr><td style="text-align:left;font-weight:800">' + esc(a.e.lab) + "</td>" + L.map(function (b) { if (a === b) return '<td style="background:#ddd"></td>'; var p = a.part[b.e.k]; if (!p) return "<td></td>"; var last = p.r[p.r.length - 1]; return '<td style="background:' + col(last) + ';color:' + (last && last < cf.essais ? "#fff" : "#14171C") + '">' + p.pts + "</td>"; }).join("") + "</tr>"; }).join("") + '</table></div><div class="eor-m" style="margin-top:6px">✓ vert = réussi tôt · ~ orange = dernier essai · ✗ rouge = raté</div></div>';
    var W = [];
    S.rows.forEach(function (r) { var k = 0; for (var i = r.seq.length - 1; i >= 0 && !r.seq[i]; i--) k++; if (k >= 3) W.push('<span style="color:#a83232">✗</span> <b>' + esc(r.e.lab) + "</b> : " + k + " contrats ratés de suite"); });
    S.rows.forEach(function (r) { if (mxp >= 6 && r.np <= mxp / 3) W.push('<span style="color:#a26300">~</span> <b>' + esc(r.e.lab) + "</b> : seulement " + r.np + " partenaire(s)"); });
    S.rows.forEach(function (r) { Object.keys(r.part).forEach(function (k) { var p = r.part[k]; if (p.n >= 2 && p.r.every(function (x) { return !x; }) && r.e.k < k) W.push('<span style="color:#a83232">✗</span> <b>' + esc(r.e.lab + " + " + (S.M[k] ? S.M[k].e.lab : p.full)) + "</b> : " + p.n + " fois ensemble, toujours raté"); }); });
    return h + '<div class="eor-card"><h3>À surveiller</h3><div style="font-size:.9rem;line-height:1.6">' + (W.length ? W.join("<br>") : '<span class="eor-m">Rien à signaler.</span>') + "</div></div></div></div>";
  }
  function histHtml() {
    var L = sessions(); if (!L.length) return '<div class="eor-card">Aucune partie pour l\'instant.</div>';
    return '<div class="eor-card"><h3>Parties</h3><table data-eps-nosort><tr><th>Date</th><th>Classe</th><th>Contrats saisis</th><th>Partenaire en or</th><th></th></tr>' + L.map(function (s) { var S = stats(s), f = rank(S.rows, "f")[0], g = rank(S.rows, "g")[0], t = rank(S.rows, "")[0];
      return "<tr><td>" + frD(s.d) + "</td><td>" + esc(s.cls) + "</td><td>" + S.E.length + "</td><td>" + (s.cfg.cls === "fg" ? (f && f.n ? "🥇 " + esc(f.e.lab) : "") + (g && g.n ? " · 🥇 " + esc(g.e.lab) : "") : t && t.n ? "🥇 " + esc(t.e.lab) : "—") + '</td><td><button class="eor-b alt" data-hs="' + s.id + '">Voir</button> <button class="eor-b alt" data-hdel="' + s.id + '">✕</button></td></tr>'; }).join("") + "</table></div>" + (HS ? suiviHtml(get(HS)) : "");
  }
  var HS = "";
  function tBind() {
    var q = function (sel, f) { TW.querySelectorAll(sel).forEach(function (b) { b.onclick = function (ev) { f(b, ev); }; }); };
    q("[data-tx]", function () { TW.style.display = "none"; });
    q("[data-tt]", function (b) { TT = b.dataset.tt; HS = ""; tDraw(); TW.scrollTop = 0; });
    q("[data-sg=cls]", function (b) { TCLS = b.dataset.v; tDraw(); });
    q("[data-go]", function () { launch(TCLS); });
    q("[data-stop]", function () { var s = active(); if (s) { s.stop = Date.now(); put(s); toast("■ STOP : le podium s'affiche sur les tablettes."); tDraw(); } });
    q("[data-restart]", function () { var s = active(); if (s) { s.stop = 0; put(s); tDraw(); } });
    q("[data-sg=mode]", function (b) { if (b.dataset.v !== "off") return; var s = active(); if (!s) return; s.on = 0; if (!s.stop) s.stop = Date.now(); put(s); toast("⇄ Les tablettes reviennent à leur groupe."); TT = "suivi"; HS = s.id; TT = "hist"; tDraw(); });
    q("[data-prev]", function () { PREVIEW = true; tabShow(true); });
    q("[data-sg=tg]", function (b) { TG = b.dataset.v; tDraw(); });
    q("[data-pron]", function () { pronote(); });
    q("[data-hs]", function (b) { HS = HS === b.dataset.hs ? "" : b.dataset.hs; tDraw(); });
    q("[data-hdel]", function (b) { var s = get(b.dataset.hdel); if (!s) return; dlg("<h3 style=\"margin:0 0 6px\">Supprimer cette partie ?</h3><p>" + esc(frD(s.d) + " · " + s.cls) + " et ses " + entries(s.id).length + " contrat(s).</p>", [["Annuler", null, "alt"], ["Supprimer", function () { try { if (EPSD.trash) EPSD.trash.keep({ type: "Partenaire en or", label: frD(s.d) + " · " + s.cls, sub: NOMS[APP], items: [{ key: K, id: s.id }].concat(entries(s.id).map(function (e) { return { key: K, id: e.id }; })) }); } catch (e) {} entries(s.id).forEach(function (e) { put({ id: e.id, del: 1 }); }); put({ id: s.id, del: 1 }); HS = ""; tDraw(); }, "red"]]); });
    /* réglages */
    TW.querySelectorAll("[data-sg]").forEach(function (b) { if (["cls", "mode", "tg", "ct"].indexOf(b.dataset.sg) >= 0) return; b.onclick = function () { var k = b.dataset.sg, v = b.dataset.v; setCfg(function (c) { if (k === "cls2") c.cls = v; else c[k] = v; }); tDraw(); }; });
    q("[data-ck]", function (b) { var k = b.dataset.ck; setCfg(function (c) { if (k === "maxOn") c.maxSame = c.maxSame > 0 ? 0 : 2; else c[k] = c[k] ? 0 : 1; }); tDraw(); });
    q("[data-st]", function (b) { var k = b.dataset.st, d = +b.dataset.d; setCfg(function (c) {
      var m;
      if ((m = k.match(/^p(\d)$/))) c.pts[+m[1]] = Math.max(0, c.pts[+m[1]] + d);
      else if ((m = k.match(/^pa(\d)$/))) c.pal[+m[1]][0] = Math.max(0, c.pal[+m[1]][0] + d * 5);
      else if ((m = k.match(/^pn(\d)$/))) c.pal[+m[1]][1] = Math.max(0, c.pal[+m[1]][1] + d * 0.25);
      else if (k === "sur") c.sur = Math.max(1, c.sur + d);
      else if (k === "finMin") c.finMin = Math.max(1, c.finMin + d);
      else if (k === "finN") c.finN = Math.max(2, c.finN + d);
      else if (k === "maxSame") c.maxSame = Math.max(1, c.maxSame + d);
      else if (k === "rate") c.rate = Math.max(0, c.rate + d);
      else c[k] = (+c[k] || 0) + d; }); tDraw(); });
    TW.querySelectorAll("[data-ct]").forEach(function (inp) { inp.onchange = function () { var i = +inp.dataset.ct, f = inp.dataset.f; setCfg(function (c) { if (c.contrats[i]) c.contrats[i][f] = inp.value.trim(); }); }; });
    q("[data-con]", function (b) { setCfg(function (c) { var x = c.contrats[+b.dataset.con]; x.on = x.on ? 0 : 1; }); tDraw(); });
    q("[data-cup]", function (b) { var i = +b.dataset.cup; if (!i) return; setCfg(function (c) { var x = c.contrats.splice(i, 1)[0]; c.contrats.splice(i - 1, 0, x); }); tDraw(); });
    q("[data-cdel]", function (b) { var i = +b.dataset.cdel, c0 = cfg().contrats[i]; dlg("<h3 style=\"margin:0 0 6px\">Supprimer ce contrat ?</h3><p>" + esc(c0 && c0.t) + "</p>", [["Annuler", null, "alt"], ["Supprimer", function () { setCfg(function (c) { c.contrats.splice(i, 1); }); tDraw(); }, "red"]]); });
    q("[data-cadd]", function () { setCfg(function (c) { c.contrats.push({ t: "Nouveau contrat", d: "", on: 1 }); }); tDraw(); });
    q("[data-libuse]", function () { var c0 = cfg(); dlg("<h3 style=\"margin:0 0 6px\">Remplacer les contrats ?</h3><p>Tes " + c0.contrats.length + " contrat(s) seront remplacés par ceux de la bibliothèque « " + esc(LIB[c0.lib][0]) + " ».</p>", [["Annuler", null, "alt"], ["Remplacer", function () { setCfg(function (c) { c.contrats = LIB[c.lib][1].map(function (x) { return { t: x[0], d: x[1], on: 1 }; }); }); tDraw(); }, ""]]); });
    q("[data-libadd]", function () { setCfg(function (c) { LIB[c.lib][1].forEach(function (x) { if (!c.contrats.some(function (y) { return norm(y.t) === norm(x[0]); })) c.contrats.push({ t: x[0], d: x[1], on: 0 }); }); }); tDraw(); toast("Ajoutés masqués : touche ✓ pour les garder."); });
  }
  function launch(cls, quiet) {
    if (!cls) return; var cf = cfg(); if (!(cf.contrats || []).some(function (c) { return c.on; })) { toast("Garde au moins un contrat."); return; }
    sessions().forEach(function (s) { if (s.on) { s.on = 0; if (!s.stop) s.stop = Date.now(); put(s); } });
    var s = { id: "se-" + uid(), app: APP, cls: cls, d: today(), on: 1, t0: Date.now(), stop: 0, cfg: JSON.parse(JSON.stringify(cf)) }; delete s.cfg.id; delete s.cfg.u; put(s);
    TT = "suivi"; if (!quiet || (TW && TW.style.display !== "none")) tDraw(); toast("▶ Partenaire en or lancé sur toutes les tablettes de " + NOMS[APP] + ".");
  }
  function pronote() {
    var s = HS ? get(HS) : (active() || sessions()[0]); if (!s || !window.EPSR || !EPSR.pronote) return; var S = stats(s), cf = s.cfg;
    EPSR.pronote({ app: NOMS[APP], classe: s.cls, titre: "Partenaire en or · " + frD(s.d), color: "#C99A06", cols: [{ t: "Échauffement /" + nf(cf.sur) }], rows: eleves(s.cls).map(function (e) { var R = S.M[e.k]; return { nom: e.nom || e.full, prenom: e.prenom || "", st: R && R.n ? "" : "N", v: [R && R.n ? noteOf(cf, R, S.rows) : null] }; }) });
  }

  /* ---------- inclus ou non (paramètres de l'activité, ⚙ Réglages → 🎛 Paramètres → « Partenaire en or ») ---------- */
  function prm(id, label, def) { try { if (window.EPSP && EPSP.p) { var v = EPSP.p({ id: id, sec: "Partenaire en or", label: label, type: "number", def: def }); return +v; } } catch (e) {} return def; }
  function dispo() { return prm("or_actif", "Partenaire en or proposé dans cette activité (1 = oui, 0 = non)", 1) !== 0; }
  function auto() { return prm("or_auto", "Lancer tout seul quand la leçon l'inclut et que tu passes à l'échauffement (1 = oui, 0 = non)", 0) === 1; }
  /* cadre de la phase 🧰 Installation et échauffement (eps-lecons.js phDecor), quand la leçon l'inclut */
  var AUTO_DONE = {};
  function phaseHtml(cls) {
    css(); var s = active(), mine = s && norm(s.cls) === norm(cls), today0 = sessions().some(function (x) { return norm(x.cls) === norm(cls) && x.d === today(); });
    if (!mine && !today0 && auto() && !AUTO_DONE[cls]) { AUTO_DONE[cls] = 1; setTimeout(function () { launch(cls, true); }, 50); }
    var B = "display:inline-block;border:1px solid #C99A06;padding:9px 13px;font:800 14px system-ui,sans-serif;cursor:pointer;border-radius:3px;margin:0 6px 6px 0;min-height:42px;";
    var h = '<div data-eor-phase="' + esc(cls) + '" style="border:1px solid #E2DDD2;border-left:5px solid #C99A06;background:#fffaf0;padding:10px 12px;margin:0 0 10px;font-family:system-ui,sans-serif"><div style="font:800 16px system-ui;margin:0 0 6px">🥇 Partenaire en or · prévu à l\'échauffement</div>';
    if (mine) { var S = stats(s); h += '<div style="margin:0 0 8px;color:#6A6F78">' + (s.stop ? "Terminé (podium sur les tablettes)" : "En cours sur toutes les tablettes") + " · " + S.E.length + ' contrat(s) saisi(s)</div><button type="button" data-eor-act="open" style="' + B + 'background:#fff;color:#8a6a00">Suivi et classement</button>' + (s.stop ? "" : '<button type="button" data-eor-act="stop" style="' + B + 'background:#b02a2a;border-color:#b02a2a;color:#fff">■ STOP · podium</button>') + '<button type="button" data-eor-act="off" style="' + B + 'background:#fff;color:#14171C;border-color:#B9B3A6">⇄ Repasser en tablettes de groupe</button>'; }
    else h += '<div style="margin:0 0 8px;color:#6A6F78">' + (today0 ? "Déjà joué aujourd'hui. " : "") + 'Toutes les tablettes passent en saisie libre, puis tu les rends à leur groupe.</div><button type="button" data-eor-act="go" data-cls="' + esc(cls) + '" style="' + B + 'background:#C99A06;color:#fff">▶ Lancer le Partenaire en or</button><button type="button" data-eor-act="set" style="' + B + 'background:#fff;color:#8a6a00">Réglages</button>';
    return h + "</div>";
  }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eor-act]"); if (!b) return; e.preventDefault(); e.stopPropagation(); var a = b.getAttribute("data-eor-act"), s = active();
    if (a === "go") { launch(b.getAttribute("data-cls")); }
    else if (a === "set") { tOpen(); TT = "set"; tDraw(); }
    else if (a === "open") { tOpen(); TT = "suivi"; tDraw(); }
    else if (a === "stop" && s) { s.stop = Date.now(); put(s); toast("■ STOP : le podium s'affiche sur les tablettes."); }
    else if (a === "off" && s) { s.on = 0; if (!s.stop) s.stop = Date.now(); put(s); toast("⇄ Les tablettes reviennent à leur groupe."); }
    phaseRedraw(); }, true);
  function phaseRedraw() { document.querySelectorAll("[data-eor-phase]").forEach(function (w) { var t = document.createElement("div"); t.innerHTML = phaseHtml(w.getAttribute("data-eor-phase")); if (t.firstChild && t.firstChild.outerHTML !== w.outerHTML) w.replaceWith(t.firstChild); }); }

  /* ---------- bouton 🥇 de la barre (mode enseignant) ---------- */
  function btn() {
    var b = document.getElementById("eor-tb"), sl = null, L = document.querySelectorAll("[data-eps-bar]");
    for (var i = 0; i < L.length; i++) if (L[i].getClientRects().length) { sl = L[i]; break; }
    var on = teach() && !VUE && !window.EPS_CONSOLE && dispo();
    if (!b) { if (!sl || !on) return; b = document.createElement("button"); b.type = "button"; b.id = "eor-tb"; b.className = "epsb"; b.title = "Partenaire en or (échauffement)"; b.setAttribute("aria-label", "Partenaire en or"); b.textContent = "🥇"; b.onclick = tOpen; sl.insertBefore(b, sl.firstChild); }
    else if (sl && b.parentNode !== sl) sl.insertBefore(b, sl.firstChild);
    b.style.display = on ? "" : "none"; b.style.outline = active() ? "3px solid #C99A06" : "";
  }

  function boot() {
    if (!window.EPSD || !EPSD.store) return setTimeout(boot, 500);
    EPSD.store({ pre: "or|", key: K, onChange: function () { try { tabShow(true); } catch (e) {} try { phaseRedraw(); } catch (e) {} try { if (TW && TW.style.display !== "none" && !(document.activeElement && TW.contains(document.activeElement) && document.activeElement.tagName === "INPUT")) tDraw(); } catch (e) {} } });
    /* une seule minuterie légère (2 s) : rien quand la page est cachée ; relevé du magasin toutes les 4 s pendant une partie, 12 s sinon */
    var n = 0; setInterval(function () { if (document.visibilityState === "hidden") return; n++; try { btn(); } catch (e) {} try { tabShow(); } catch (e) {} if (n % 3 === 0) try { if (TW && TW.style.display !== "none" && !(document.activeElement && TW.contains(document.activeElement))) tDraw(); } catch (e) {}
      var live = !!active() || (TW && TW.style.display !== "none"); if (window.EPSD && EPSD.syncOne && navigator.onLine !== false && (live ? n % 2 === 0 : n % 6 === 0)) try { EPSD.syncOne(K); } catch (e) {} }, 2000);
    addEventListener("eps-bar", function () { try { btn(); } catch (e) {} });
  }
  boot();
  window.EPSOR = { dispo: dispo, phaseHtml: phaseHtml, open: tOpen, active: active, stats: stats, sessions: sessions, launch: launch, _cfg: cfg, _put: put, _all: all, preview: function () { PREVIEW = true; tabShow(true); } };
})();
