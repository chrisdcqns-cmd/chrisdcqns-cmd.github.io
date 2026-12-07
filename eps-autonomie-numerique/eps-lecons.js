/* EPS – Autonomie et numérique : leçons communes à toutes les applis d'activité (chargé par eps-home.js).
   Enseignant (espace enseignant → Séquence : « 📝 Leçons », « 📡 Leçon en cours » ; Bibliothèque : « 📂 Mes documents ») :
   - fiches de leçon à la structure de l'enseignant : objectifs (moteur, méthodologique, social), but, dispositif et matériel,
     échauffement (consigne, schéma), situations (consigne, critères de réussite quantitatifs / qualitatifs, critères de réalisation,
     variables : simplification / complexification), remise en action (match ou situation plus large), bilan ;
   - dépôt de documents (docx, pptx, odt, txt lus sur la tablette ; pdf et photos transcrits par Claude) : Claude s'en sert EN PRIORITÉ
     pour mettre en forme une leçon, proposer la suivante, compléter les rubriques vides, ou une séquence parallèle plus simple / plus difficile ;
   - toute proposition de Claude est un BROUILLON (champs en jaune), jamais visible par les élèves tant que l'enseignant ne l'a pas validée ;
   - leçons programmées (classe, date, heure) : compte à rebours côté élève, ouverture automatique à l'heure ;
   - leçon en cours (tablette de contrôle) : messages en grand avec son sur toutes les tablettes, minuteur, étape en cours,
     groupes de rangement (trace de qui a rangé, rotation proposée).
   Données (chiffrées dans le partage, comme le reste) : eps.lecons.<appli>.v1, eps.lcimg.<appli>.v1 (schémas), eps.lcdocs.<appli>.v1,
   eps.live.<appli>.v1 (leçon en cours), eps.leceval.<appli>.v1 (évaluation de leçon), eps.lecres.<appli>.v1 (résultats des situations notés par les élèves), eps.rang.v1 (groupes de rangement, communs à toutes les applis). */
(function () {
  if (window.EPSLC) return;
  var APPS = { escalade: ["esc", "Escalade", "#2E7D4F"], relais: ["rel", "Relais Vitesse", "#D9481F"], volley: ["vol", "Volley-ball", "#6B3FA0"], badminton: ["bad", "Badminton", "#0B7A75"], danse: ["dan", "Danse", "#C2185B"], acrosport: ["acro", "Acrosport", "#1F4FA3"], orientation: ["ori", "Course d'orientation", "#E8701A"], ccf: ["ccf", "CCF", "#B8860B"], crosstraining: ["ct", "Cross-training", "#4D7C0F"], basket: ["bk", "Basket-ball", "#A4161A"], step: ["step", "Step", "#A21CAF"] };
  var m = location.pathname.match(/\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|step)\//);
  if (!m) return;
  var APP = m[1], CODE = APPS[APP][0], NOM = APPS[APP][1], COL = APPS[APP][2];
  var BASE = ((document.currentScript && document.currentScript.src) || "").replace(/eps-lecons\.js.*$/, "");
  var KL = "eps.lecons." + APP + ".v1", KI = "eps.lcimg." + APP + ".v1", KD = "eps.lcdocs." + APP + ".v1", KV = "eps.live." + APP + ".v1", KR = "eps.rang.v1";
  var VUE = !!window.EPS_VUE_ELEVE;
  if (!VUE && !window.EPSGR) try { var gsc = document.createElement("script"); gsc.src = BASE + "eps-groupes.js"; gsc.defer = true; document.head.appendChild(gsc); } catch (e) {}
  /* 📅 classe du cours en cours ou du prochain cours de l'activité (emploi du temps), pour ouvrir directement sur la bonne classe */
  function edtClass() { try { var S = window.EPSD && EPSD.edtSlots ? EPSD.edtSlots(null, CODE, Date.now() - 2 * 3600e3, 1) : null, x = S && S[0]; if (!x || x.at > Date.now() + 14 * 3600e3) return null;
    var parts = [x.cls].concat(String(x.cls).split(/[\/+,&]| et /)); return classes().filter(function (c) { return parts.some(function (p) { return p.trim() && same(p.trim(), c); }); })[0] || null; } catch (e) { return null; } }
  function grOpen(cls, tab) { if (!window.EPSGR) { alert("Module en cours de chargement : réessaie dans un instant."); return; } EPSGR.open({ dir: APP, cls: cls || (cur() || {}).nom, tab: tab || "rang", onClose: function () { try { drawLive(); } catch (e) {} } }); }

  /* ---------- outils ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert("Mémoire de la tablette pleine : supprime des documents ou des schémas."); return false; } }
  function ld(k) { var v = jget(k, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
  function all(k) { var V = ld(k); return Object.keys(V.items).map(function (i) { return V.items[i]; }).filter(function (o) { return o && !o.del; }); }
  function get(k, id) { var o = ld(k).items[id]; return o && !o.del ? o : null; }
  function put(k, it, fast) { var V = ld(k), old = V.items[it.id]; it.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; jset(k, V);
    if (window.EPSD) { if (fast && EPSD.syncOne) EPSD.syncOne(k); else if (EPSD.syncSoon) EPSD.syncSoon(); }
    if (k === KL) { clearTimeout(put.t); put.t = setTimeout(function () { try { window.dispatchEvent(new Event("eps-lecons")); } catch (e) {} }, 300); } /* les applis qui affichent les fiches (Séquence de Badminton, Volley) se mettent à jour */ }
  function del(k, id) { put(k, { id: id, del: 1 }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function nn(s) { return (window.EPSL ? EPSL.norm(s) : String(s || "").toLowerCase()).replace(/\s+/g, ""); }
  function same(a, b) { return !!a && !!b && nn(a) === nn(b); }
  function isT() { if (VUE) return false; try { if (typeof window.epsIsTeacher === "function" && window.epsIsTeacher()) return true; } catch (e) {} var H = document.documentElement.classList; return H.contains("eps-teach") || H.contains("epst-on") || !!(OV && OV.style.display !== "none"); }
  function hm(ts) { var d = new Date(ts); return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
  /* 🔁 rotation en cours d'un minuteur à rotations : {k: passage (1 à n), n, m, left: ms restantes du passage}, null sinon */
  function rotNow(t, now) { if (!t || !t.rot || !t.st) return null; var n = +t.rot.n || 0, m = +t.rot.m || 0, P = m * 6e4; if (!n || !P) return null; var e = now - t.st; if (e < 0) e = 0; var k = Math.floor(e / P) + 1; if (k > n) return { k: n, n: n, m: m, left: 0 }; return { k: k, n: n, m: m, left: P - (e % P) }; }
  function mmss(ms) { ms = Math.max(0, Math.round(ms / 1000)); var h = Math.floor(ms / 3600), mn = Math.floor(ms % 3600 / 60), s = ms % 60; return (h ? h + " h " + (mn < 10 ? "0" : "") : "") + mn + " min " + (s < 10 ? "0" : "") + s + " s"; }
  function classes() {
    var L = [], hd = false; try { hd = !VUE && window.epsHideDemo && epsHideDemo(); } catch (e) {} try { (window.EPSL ? EPSL.items() : []).forEach(function (o) { if ((o.off || []).indexOf(CODE) < 0 && !(hd && (o.demo || /fictive/i.test(o.nom || "")))) L.push(o.nom); }); } catch (e) {}
    var c = cur(); if (c && !L.some(function (x) { return same(x, c.nom); })) L.unshift(c.nom);
    /* 02/12/2026 (demande de l'enseignant : « je vois souvent les 1GT alors qu'on a terminé la séquence ») : la classe de la leçon la plus récente
       de cette appli d'abord (leçon lancée, évaluée ou programmée jusqu'à aujourd'hui), puis les autres par ordre alphabétique */
    var RC = recents(); return L.sort(function (a, b) { return (RC[nn(b)] || 0) - (RC[nn(a)] || 0) || a.localeCompare(b, "fr", { numeric: true }); });
  }
  function recents() { var R = {}, now = Date.now(), up = function (c, t) { var k = nn(c); t = +t || 0; if (k && t && t <= now + 864e5 && t > (R[k] || 0)) R[k] = t; };
    try { all(KV).forEach(function (v) { up(v.cls, v.on ? now : v.stopAt || v.st); }); } catch (e) {}
    try { all("eps.leceval." + APP + ".v1").forEach(function (o) { var n = 0; for (var k in (o.el || {})) { n++; break; } if (n) up(o.cls, new Date(o.day + "T18:00").getTime()); }); } catch (e) {}
    try { all(KL).forEach(function (l) { (l.prog || []).forEach(function (p) { if (p.at && +new Date(p.at) <= now) up(p.c, +new Date(p.at)); }); }); } catch (e) {}
    return R; }
  function recentCls() { var C = classes(), RC = recents(); return C.filter(function (c) { return RC[nn(c)]; })[0] || ""; }
  function cur() { try { var c = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); return c && c.nom ? c : null; } catch (e) { return null; } }
  function roster(cls) {
    var R = []; try { (window.EPSL ? EPSL.items() : []).forEach(function (o) { if (same(o.nom, cls)) R = EPSL.people(o).map(function (p) { return p.full; }); }); } catch (e) {}
    if (!R.length) { var c = cur(); if (c && same(c.nom, cls)) R = (c.eleves || []).slice(); }
    return R;
  }

  /* ---------- structure d'une leçon ---------- */
  var F = [["objM", "Objectif moteur"], ["objMe", "Objectif méthodologique"], ["objS", "Objectif social"], ["but", "But de la leçon"], ["cont", "Contenus (trame de séquence)"], ["disp", "Dispositif"], ["mat", "Matériel"], ["ech", "Échauffement : consigne"]];
  var SF = [["t", "Titre de la situation"], ["cons", "Consigne"], ["crQ", "Critères de réussite (pour être en réussite) : quantitatifs"], ["crQl", "Critères de réussite (pour être en réussite) : qualitatifs"], ["crR", "Critères de réalisation (ce qu'il y a à faire pour faire)"], ["simp", "Variables : simplification"], ["comp", "Variables : complexification"], ["mat", "Matériel de la situation (ex. « 1 ballon pour 2 », « 4 plots par groupe »)"]];
  var RF = [["rem", "Remise en action : consigne (match ou situation plus large)"], ["remCr", "Remise en action : critères de réussite"], ["bilan", "Bilan de la leçon"]];
  function blank(seq) { return { id: uid(), seq: seq || "", num: "", titre: "", duree: "", statut: "ok", ai: {}, sits: [{}, {}], prog: [] }; }
  /* trames de séquence fournies par l'appli (window.EPS_TRAMES, ex. acrosport/trame-1gt.js) : fiches créées en brouillon, sans situations */
  function trames(withAuto) { var L = lecons(), TB = []; try { TB = window.EPSBQ && EPSBQ.trames ? EPSBQ.trames(CODE) : []; } catch (e) {} /* + séquence type de la banque (eps-banque.js) pour les activités sans trame */
    var ET = (window.EPS_TRAMES || []).filter(function (t) { return t && (withAuto || !t.auto); });
    return ET.concat(ET.some(function (t) { return !t.auto; }) ? [] : TB).filter(function (t) { return t && t.id && (t.lecons || []).length && !L.some(function (l) { return l.trame === t.id; }); }); }
  /* 📥 leçons déjà écrites dans l'appli (séquence de Badminton, Volley, Relais, OrienRun…) reprises une fois pour toutes dans les fiches communes.
     L'appli fournit window.EPS_APP_LECONS() → [{key, seq, voie, num, titre, objM, objMe, objS, but, disp, mat, ech, rem, bilan, sits:[{t, cons, crQ, crQl, crR, simp, comp, ap}], prop}].
     Identifiant fixe « app-<appli>-<key> » : jamais en double d'une tablette à l'autre ; une fiche supprimée ne revient pas (trace gardée) ;
     date d'écriture ancienne (u petit) : une fiche déjà modifiée par l'enseignant n'est jamais écrasée par la reprise faite sur une autre tablette.
     Leçons de l'enseignant → validées ; leçons proposées par Claude (prop) → brouillon à valider. Mode enseignant seulement. */
  function seedApp() { if (!isT() || typeof window.EPS_APP_LECONS !== "function") return 0; var L; try { L = window.EPS_APP_LECONS() || []; } catch (e) { return 0; }
    var V = ld(KL), n = 0;
    /* seules les leçons rédigées par l'enseignant sont reprises ; les propositions (de Claude) restent à ajouter par une trame, avec confirmation.
       Nettoyage : une proposition reprise auparavant et jamais modifiée (u d'origine) est retirée. */
    Object.keys(V.items).forEach(function (id) { var o = V.items[id]; if (o && !o.del && o.src === "appli" && o.statut === "brouillon" && (o.u || 0) < 5000) { V.items[id] = { id: id, del: 1, u: 4000 }; V.pend[id] = 4000; n++; } });
    L.forEach(function (x, i) { if (!x || !x.key || x.prop) return; var id = "app-" + APP + "-" + x.key; if (V.items[id]) return;
      var l = blank(x.seq || NOM); l.id = id; l.num = String(x.num || i + 1); l.titre = x.titre || ""; l.duree = x.duree || ""; l.ai = {};
      l.sits = (x.sits || []).map(function (y) { var o = {}; SF.forEach(function (f) { if (y[f[0]]) o[f[0]] = String(y[f[0]]); }); if (y.ap) o.ap = String(y.ap); if (y.img) o.img = y.img; return o; });
      F.concat(RF).forEach(function (f) { var v = x[f[0]]; if (v) l[f[0]] = Array.isArray(v) ? v.join("\n") : String(v); });
      if (x.prop) { l.statut = "brouillon"; F.concat(RF).forEach(function (f) { if (l[f[0]]) l.ai[f[0]] = 1; }); } else { l.statut = "ok"; l.val = 1; }
      if (x.voie) l.voie = x.voie; l.src = "appli"; l.cr = 1000 + i; l.u = 1000 + i; V.items[id] = l; V.pend[id] = l.u; n++; });
    if (n) jset(KL, V); return n; }
  /* 📥 trames « auto » (04/12/2026, fiches de situation de l'enseignant déjà prêtes, ex. volley/trame-situations.js) : créées d'office en
     brouillon, une seule fois, avec des identifiants fixes (aucun doublon entre tablettes) et une écriture datée ancienne (toute modification
     ou suppression de l'enseignant l'emporte, une fiche supprimée ne revient pas) ; rien si une fiche de même titre existe déjà dans la séquence. */
  function seedTrames() { if (!isT()) return 0; var n = 0; try { trames(true).forEach(function (T) { if (!T || !T.auto) return; var V = ld(KL), I = ld(KI), ch = false;
      T.lecons.forEach(function (x, i) { var id = "tr-" + T.id + "-" + (x.num || i + 1); if (V.items[id]) return;
        var seq = T.seq || T.nom, dup = Object.keys(V.items).some(function (k) { var o = V.items[k]; return o && !o.del && tnorm(o.seq || "") === tnorm(seq) && tnorm(o.titre || "") === tnorm(x.titre || ""); }); if (dup) return;
        var l = blank(seq); l.id = id; l.num = String(x.num || i + 1); l.titre = x.titre || ""; l.ai = {}; l.statut = "brouillon"; l.trame = T.id; if (T.sources) l.sources = T.sources;
        F.concat(RF).forEach(function (f) { if (x[f[0]]) l[f[0]] = String(x[f[0]]); });
        l.sits = (x.sits || []).map(function (y, k) { var o = {}; SF.forEach(function (f) { if (y[f[0]]) o[f[0]] = String(y[f[0]]); }); ["ap", "org", "secu", "th", "info", "ind"].forEach(function (q) { if (y[q]) o[q] = String(y[q]); });
          if (typeof y.img === "string" && /^data:image\//.test(y.img)) { var iid = id + "-s" + k; if (!I.items[iid]) { I.items[iid] = { id: iid, d: y.img, u: 1000 + i }; I.pend[iid] = 1000 + i; } o.img = iid; } return o; });
        l.cr = 1000 + i; l.u = 1000 + i; V.items[id] = l; V.pend[id] = l.u; ch = true; n++; });
      if (ch) { jset(KI, I); jset(KL, V); } }); } catch (e) {} return n; }
  function addTrame(T) {
    if (!T || !confirm("Créer les " + T.lecons.length + " fiches de « " + T.nom + " » en brouillon ?\nTu pourras tout modifier" + (T.lecons.some(function (x) { return (x.sits || []).length; }) ? "" : ", ajouter les situations") + ", puis « ✓ Valider » chaque fiche.")) return;
    var now = Date.now();
    T.lecons.forEach(function (x, i) {
      var l = blank(T.seq || T.nom); l.num = String(x.num || i + 1); l.titre = x.titre || ""; l.duree = x.duree || ""; l.ai = {};
      /* situations fournies par la trame (facultatif) : champs SF + ap (apprentissage) */
      l.sits = (x.sits || []).map(function (y) { var o = {}; SF.forEach(function (f) { if (y[f[0]]) o[f[0]] = String(y[f[0]]); }); if (y.ap) o.ap = String(y.ap);
        /* 03/12/2026 : une trame peut aussi fournir organisation, sécurité, thème, compléments et le schéma (image en data:, rangée comme un schéma déposé) */
        ["org", "secu", "th", "info", "ind"].forEach(function (k) { if (y[k]) o[k] = String(y[k]); });
        if (typeof y.img === "string" && /^data:image\//.test(y.img)) { var iid = uid(); put(KI, { id: iid, d: y.img }); o.img = iid; }
        return o; });
      F.concat(RF).forEach(function (f) { var v = x[f[0]]; if (v) { l[f[0]] = String(v); l.ai[f[0]] = 1; } });
      ["num", "titre"].forEach(function (k) { if (l[k]) l.ai[k] = 1; });
      l.statut = "brouillon"; l.trame = T.id; if (T.voie) l.voie = T.voie; l.cr = now + i; if (T.sources) l.sources = T.sources;
      put(KL, l);
    });
    draw();
  }
  function imgSrcOf(v) { if (!v) return ""; v = String(v); if (/^(data:|https?:)/.test(v)) return v; var x = get(KI, v.replace(/^\[?SCH[ÉE]MA:/i, "").replace(/\]$/, "")); return x && x.d ? x.d : ""; }
  function lecons() { var hd = false; try { hd = !VUE && !window.EPS_SIM && window.epsHideDemo && epsHideDemo(); } catch (e) {} return all(KL).filter(function (l) { return !(hd && l.demo); }).sort(function (a, b) { return String(a.seq).localeCompare(String(b.seq), "fr") || (parseFloat(a.num) || 0) - (parseFloat(b.num) || 0) || (a.cr || 0) - (b.cr || 0); }); }
  /* attribution aux classes : l.cls = [noms]. Une classe qui a au moins une leçon attribuée a sa propre séquence (seulement ses leçons) ;
     une classe sans aucune leçon attribuée garde toutes les leçons non attribuées. */
  function expl(l, c) { return (l.cls || []).some(function (x) { return same(x, c); }); }
  function hasSeq(c) { return all(KL).some(function (l) { return expl(l, c); }); }
  function forCls(l, c) { return !c || ((l.cls || []).length ? expl(l, c) : !hasSeq(c)); }
  function clsTxt(l) { return (l.cls || []).length ? l.cls.join(", ") : "pas encore attribuée"; }
  function setCls(l, C, on) { /* ajoute (on) ou retire les classes C de la leçon l */
    var cur0 = (l.cls || []).slice();
    C.forEach(function (c) { cur0 = cur0.filter(function (x) { return !same(x, c); }); if (on) cur0.push(c); });
    l.cls = cur0.sort(function (a, b) { return a.localeCompare(b, "fr", { numeric: true }); }); }
  var SELC = null;
  function seqs() { var S = []; lecons().forEach(function (l) { var s = l.seq || "Sans séquence"; if (S.indexOf(s) < 0) S.push(s); }); return S; }
  /* 06/12/2026 : « Mes situations » et « Remédiations » sont des banques, pas des séquences : hors du choix de séquence (🗂 Séquence, période de Ma classe) */
  function isBankSeq(s) { return /^(mes situations|r[ée]m[ée]diations)$/i.test(String(s || "").trim()); }
  function pseqs() { return seqs().filter(function (s) { return !isBankSeq(s); }); }
  /* fiche de situation (séquence « Mes situations », 04/12/2026, remarque de l'enseignant : « ce sont des situations, pas des leçons ») */
  function isSitF(l) { return !!l && String(l.seq || "").trim().toLowerCase() === "mes situations"; }
  function motL(l) { return isSitF(l) ? "Situation" : "Leçon"; }
  function titreL(l) { return (l.num ? motL(l) + " " + l.num + " · " : "") + (l.titre || motL(l) + " sans titre"); }
  /* ⚡ Leçon du jour sans fiche (29/11/2026, demande de l'enseignant, toutes les activités) : au lancement de 📡 Leçon en cours, « — sans fiche — »
     peut porter un titre, un but et des situations prises dans la banque ou écrites sur place ; rangés dans la leçon lancée (v.quick), jamais dans
     les fiches. Les élèves la voient comme une fiche (même écran, résultats notés sous l'id v.quick.id). lecOf(v) = fiche lancée, sinon cette leçon rapide. */
  function quickLec(v) { var q = v && v.quick; if (!q) return null; return { id: q.id, titre: q.titre || "Leçon du jour", but: q.but || "", sits: Array.isArray(q.sits) ? q.sits : [], rem: q.rem || "", remCr: q.remCr || "", statut: "valide", seq: "", quick: 1 }; }
  function lecOf(v) { if (!v) return null; var l = v.lec ? get(KL, v.lec) : null; return l || quickLec(v); }
  var QK = {};
  function compact(l) { var o = {}; ["seq", "num", "titre", "duree"].concat(F.map(function (x) { return x[0]; })).concat(RF.map(function (x) { return x[0]; })).forEach(function (k) { if (l[k]) o[k] = l[k]; });
    if (l.echImg) o.echImg = l.echImg; o.sits = (l.sits || []).map(function (s) { var r = {}; SF.forEach(function (x) { if (s[x[0]]) r[x[0]] = s[x[0]]; }); if (s.img) r.img = s.img; if (s.ap) r.ap = s.ap; if (s.ind) r.ind = s.ind; return r; }); return o; }

  /* ---------- styles ---------- */
  function css() {
    if (document.getElementById("eplc-css")) return;
    var st = document.createElement("style"); st.id = "eplc-css";
    st.textContent = [
      /* 📱 Leçons du jour sur téléphone seulement (29/11/2026, remarque de l'enseignant : « tout ne s'affiche pas ») : le tableau sortait de l'écran
         (note et degré invisibles) ; sous 600 px chaque élève devient une carte : nom, note, degré, puis les critères avec leur intitulé. */
      "@media (max-width:600px){table.lc-ej,table.lc-ej tbody{display:block;width:100%}table.lc-ej tr:first-child{display:none}" +
      "table.lc-ej tr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:10px 2px;border-bottom:1px solid #E6E1D6}" +
      "table.lc-ej td{display:block;border:0!important;padding:0!important;position:static!important;background:none!important;box-shadow:none!important;min-width:0!important;width:auto!important}" +
      "table.lc-ej td[data-r=n]{flex:1 1 50%;order:1;font-size:16px}table.lc-ej td[data-r=note]{order:2}table.lc-ej td[data-r=deg]{order:3}" +
      "table.lc-ej td[data-l]{order:4;flex:1 1 30%;font-size:13px}table.lc-ej td[data-l]::before{content:attr(data-l);display:block;color:#6A6F78;font-size:12px;font-weight:600;margin:0 0 2px}" +
      "table.lc-ej td[colspan]{order:4;flex:1 1 100%;font-size:14px}}",
      /* multicompteur : touches arrondies, texte centré qui remplit la case (unités de conteneur, repli en px pour les vieux navigateurs) */
      ".omc-t{position:relative;flex:1 1 0;min-width:0;border-radius:26px;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.18);container-type:size}",
      ".omc-p{position:absolute;inset:0;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;border:0;background:none;color:inherit;text-align:center;cursor:pointer;touch-action:manipulation;padding:6px 8px 78px;padding-bottom:calc(clamp(52px,32cqmin,104px) + 14px);font-family:system-ui,sans-serif}",
      ".omc-t .omc-c{color:inherit;margin:0;font-size:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;max-width:100%}",
      ".omc-t .omc-n{display:block;color:inherit;margin:0;font-weight:800;line-height:1.1;font-size:18px;font-size:clamp(14px,min(12cqh,9cqw),44px);overflow-wrap:anywhere}",
      ".omc-t .omc-v{display:block;color:inherit;margin:0;font-weight:900;line-height:.95;font-size:64px;font-size:clamp(40px,min(42cqh,56cqw),280px)}",
      ".omc-t .omc-b{margin:0;position:absolute;bottom:7px;left:9px;box-sizing:border-box;width:64px;height:64px;width:clamp(52px,32cqmin,104px);height:clamp(52px,32cqmin,104px);padding:0;border:4px solid currentColor;border-radius:50%;background:rgba(255,255,255,.16);color:inherit;font:900 38px/1 system-ui,sans-serif;font-size:clamp(34px,20cqmin,66px);display:grid;place-items:center;cursor:pointer;touch-action:manipulation}",
      ".omc-t span.omc-b{left:auto;right:9px;pointer-events:none}",
      ".omc-t .omc-oki,.omc-t .omc-okw{display:inline;font:inherit;color:inherit;margin:0}",
      ".omc-t .omc-ok{color:inherit;margin:0;position:absolute;left:0;right:0;bottom:7px;height:64px;height:clamp(52px,32cqmin,104px);display:flex;align-items:center;justify-content:center;font:800 14px system-ui,sans-serif;font-size:clamp(13px,6.5cqmin,22px);pointer-events:none}",
      "@container (max-width:250px){.omc-t .omc-okw{display:none}}",
      /* case large et basse : le nombre occupe toute la hauteur, entre le − et le + */
      "@container (min-aspect-ratio:8/5){.omc-t:not(.l) .omc-p{padding-bottom:6px}.omc-t:not(.l) .omc-n{font-size:clamp(14px,min(16cqh,7cqw),44px)}.omc-t:not(.l) .omc-v{font-size:clamp(40px,min(64cqh,38cqw),280px)}.omc-t:not(.l) .omc-ok{top:8px;right:14px;left:auto;bottom:auto;height:auto}}",
      ".omc-t.l{display:flex;align-items:center;gap:10px;padding:0 12px;border-radius:44px}",
      /* ± mode « boutons » : nom et nombre en haut, rangée de boutons de valeurs en bas (sur deux lignes si la case est étroite) ; en liste, les boutons à droite */
      ".omc-t.omc-x{display:flex;flex-direction:column;gap:6px;padding:8px}",
      ".omc-t.omc-x .omc-p{position:static;flex:1 1 auto;min-height:0;padding:2px 4px;cursor:default}",
      ".omc-t.omc-x .omc-ok{position:static;height:auto}",
      ".omc-t .omc-bb{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:6px;flex:0 0 auto}",
      ".omc-t .omc-s{margin:0;min-width:0;height:56px;height:clamp(44px,24cqh,96px);padding:0 2px;border:3px solid currentColor;border-radius:14px;background:rgba(255,255,255,.2);color:inherit;font:900 22px/1 system-ui,sans-serif;font-size:clamp(16px,min(11cqh,calc(60cqw / var(--n))),40px);cursor:pointer;touch-action:manipulation;white-space:nowrap}",
      ".omc-t .omc-s.m{background:rgba(0,0,0,.2)}",
      ".omc-t .omc-s:active{transform:scale(.94)}",
      "@container (max-width:380px){.omc-t:not(.l) .omc-bb{grid-template-columns:repeat(var(--h),minmax(0,1fr))}.omc-t:not(.l) .omc-s{height:clamp(40px,17cqh,72px);font-size:clamp(16px,min(8cqh,calc(80cqw / var(--h))),34px)}}",
      ".omc-t.omc-x.l{flex-direction:row;align-items:center;padding:6px 10px}",
      ".omc-t.omc-x.l .omc-p{align-self:stretch}",
      ".omc-t.omc-x.l .omc-bb{width:58%;flex:0 0 auto}",
      ".omc-t.omc-x.l .omc-s{height:clamp(40px,74cqh,90px);font-size:clamp(15px,min(30cqh,calc(32cqw / var(--n))),34px)}",
      "@container (max-width:560px){.omc-t.omc-x.l .omc-bb{grid-template-columns:repeat(var(--h),minmax(0,1fr))}.omc-t.omc-x.l .omc-s{height:clamp(34px,40cqh,60px);font-size:clamp(14px,min(18cqh,calc(50cqw / var(--h))),26px)}}",
      ".omc-t.l .omc-p{position:static;flex:1;align-self:stretch;width:auto;flex-direction:row;gap:10px;padding:0}",
      ".omc-t.l .omc-c{flex:1;flex-direction:row;gap:18px}",
      ".omc-t.l .omc-n{font-size:18px;font-size:clamp(15px,32cqh,36px)}",
      ".omc-t.l .omc-v{font-size:44px;font-size:clamp(30px,68cqh,130px)}",
      ".omc-t.l .omc-b,.omc-t.l span.omc-b{position:static;flex:0 0 auto;width:60px;height:60px;width:clamp(50px,84cqh,100px);height:clamp(50px,84cqh,100px);font-size:clamp(34px,52cqh,64px)}",
      ".omc-t.l .omc-ok{position:static;height:auto;font-size:clamp(13px,20cqh,20px)}",
      /* ligne étroite (deux élèves côte à côte, téléphone) : touches et nom un peu moins grands pour que le nom tienne sur deux lignes */
      "@container (max-width:560px){.omc-t.l{gap:6px;padding:0 8px}.omc-t.l .omc-c{gap:10px}.omc-t.l .omc-n{font-size:clamp(14px,19cqh,24px)}.omc-t.l .omc-v{font-size:clamp(30px,56cqh,92px)}.omc-t.l .omc-b,.omc-t.l span.omc-b{width:clamp(48px,62cqh,80px);height:clamp(48px,62cqh,80px);font-size:clamp(32px,40cqh,52px)}}",
      /* 07/12/2026 : multicompteur au style commun (angles droits, case blanche, nom grand et centré, + coloré carré, − gris) */
      ".omc-t,.omc-t.l{border-radius:3px;box-shadow:none;background:#fff;color:#14171C;border:1px solid #C4C8CF;border-top:6px solid var(--oc,#6B3FA0)}",
      ".omc-t .omc-n{font-weight:700;font-size:20px;font-size:clamp(16px,min(15cqh,10cqw),50px);text-align:center}",
      ".omc-t .omc-v{font-weight:800;font-variant-numeric:tabular-nums}",
      ".omc-t .omc-b{border-radius:0;border:0;border-right:1px solid #C4C8CF;border-top:1px solid #C4C8CF;background:#F3F4F6;color:#4A505A;left:0;bottom:0}",
      ".omc-t span.omc-b{left:auto;right:0;border:0;background:var(--oc,#6B3FA0);color:var(--oi,#fff);font-weight:400}",
      ".omc-t.l .omc-b,.omc-t.l span.omc-b{border-radius:0;align-self:stretch;height:auto!important;border-top:0}",
      ".omc-t.l{padding:0;gap:0}.omc-t.l .omc-p{padding:0 0 0 10px}",
      "#lc-on button:not(.omc-b):not(.omc-s){border-radius:3px!important}",
      ".omc-t .omc-s{border-radius:0;border:1px solid #C4C8CF;background:#fff;color:#14171C}.omc-t .omc-s.m{background:#F3F4F6}.omc-t .omc-s:not(.m){background:var(--oc,#6B3FA0);color:var(--oi,#fff);border-color:var(--oc,#6B3FA0)}",
      ".omc-t .omc-ok{color:#2F8442}",
      ".lc-ov{position:fixed;inset:0;z-index:2147481200;background:#F5F3EE;color:#14171C;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
      ".lc-top{display:flex;align-items:center;gap:8px;background:#14171C;color:#fff;padding:10px 14px;box-shadow:inset 0 -4px 0 " + COL + ";flex-wrap:wrap}",
      ".lc-suiv>.lc-top{display:none!important}", /* 📡 onglets du Suivi : la barre de leçon et les onglets suffisent */
      ".lc-top b{font-size:19px;margin-right:8px}.lc-top button{height:40px;border-radius:10px;border:1.5px solid #3A3F47;background:transparent;color:#D5D8DE;font:700 14px system-ui,sans-serif;padding:0 12px;cursor:pointer}",
      ".lc-top button.on{background:" + COL + ";border-color:" + COL + ";color:#fff}.lc-top .x{margin-left:auto}.lc-top button{width:auto;min-width:44px;flex:none;white-space:nowrap}",
      /* fenêtre ouverte DANS la page, sous les onglets de l'espace enseignant (inl(), modalités d'évaluation) : pas de bandeau noir, les onglets restent visibles */
      ".lc-ov.lc-inl{box-shadow:none}.lc-inl .lc-top{background:transparent;color:#14171C;box-shadow:none;padding:4px 18px 0;max-width:1100px;width:100%;box-sizing:border-box;margin:0 auto}.lc-inl .lc-top b{font-size:18px}" +
      /* 06/12/2026 : bandeau d'une fenêtre rangée dans l'espace enseignant (🏫 Ma classe…) : plus de bande noire, onglets en segments clairs collés */
      ".lc-ov.epst-dock>.lc-top{background:transparent;color:#14171C;box-shadow:none;padding:10px 18px 4px;max-width:1300px;width:100%;box-sizing:border-box;margin:0 auto;gap:0}.lc-ov.epst-dock>.lc-top>b{display:none}" +
      ".lc-ov.epst-dock>.lc-top button,.lc-inl .lc-top button{border:1px solid #D8D2C4;border-radius:0;margin:0 0 0 -1px;background:#fff;color:#14171C;height:44px}.lc-ov.epst-dock>.lc-top button:first-of-type{border-radius:4px 0 0 4px;margin-left:0}" +
      ".lc-ov.epst-dock>.lc-top button.on,.lc-inl .lc-top button.on{background:" + COL + ";border-color:" + COL + ";color:#fff}.lc-ov.epst-dock>.lc-top .x{border-radius:4px;margin-left:auto}" +
      ".lc-inl .lc-top button{border-color:#D8D2C4;background:#fff;color:#14171C}.lc-inl .lc-body .lc-in{max-width:1100px!important}.epst-tb>button.lc-act::after{content:'';position:absolute;left:14px;right:14px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--epst,#666)}",
      ".lc-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin:8px 0}.lc-kpi>div{background:#fff;border:1.5px solid #E6E1D6;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column}.lc-kpi i{font-style:normal;font-size:20px}.lc-kpi b{font-size:22px}.lc-kpi span{color:#6A6F78;font-size:13px}" +
      ".lc-tab{border-collapse:collapse;background:#fff;width:100%}.lc-tab th,.lc-tab td{border-bottom:1px solid #E6E1D6;padding:7px 9px;text-align:left;vertical-align:top;font-size:14.5px}.lc-tab th{background:#FBFAF7;font-size:13px;color:#4A4F58}.lc-tab tr[data-el]:hover{background:#F5F3EE}" +
      ".lc-carte{border-collapse:collapse;background:#fff;min-width:100%}.lc-carte th,.lc-carte td{border:1px solid #E6E1D6;padding:4px 7px;text-align:center;font-size:14px}.lc-carte td:first-child,.lc-carte th:first-child{text-align:left;min-width:200px}.lc-carte td small{font-size:10px;color:#6A6F78;margin-left:2px}.lc-carte tr.vide td:first-child{background:#FDECEA}.lc-carte tr.une td:first-child{background:#FFF1BF}" +
      ".lc-au-c{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;text-align:left;border:1.5px solid #E6E1D6;background:#fff;border-radius:14px;padding:12px 14px;margin:6px 0;font:600 17px system-ui;cursor:pointer;position:relative}.lc-au-c span{font-weight:500;font-size:14.5px;color:#4A4F58}.lc-au-c i{position:absolute;right:12px;top:12px;font-style:normal}.lc-ap{border-top:1.5px dashed #E6E1D6;margin-top:8px;padding-top:6px}" +
      ".lc-body{flex:1;overflow:auto;padding:16px 18px 80px}.lc-in{max-width:1000px;margin:0 auto}.lc-in.lc-wide,.lc-inl .lc-body .lc-in.lc-wide{max-width:none!important}.lc-gh td{padding:12px 8px 6px;background:#F4F1EA;font-size:15px;color:#14171C;box-shadow:inset 0 2px 0 #D9D3C7}@media(max-width:1250px){.lc-evt button[data-d]{width:28px!important}.lc-evt button[data-s],.lc-evt button[data-mk]{width:24px!important}.lc-evt td{padding:3px!important}.lc-evt [data-v]{min-width:30px!important}.lc-evt td:first-child{min-width:0;max-width:120px}.lc-evt th{padding:4px!important}.lc-evt [data-moy]{min-width:36px!important}}",
      ".lc-st-g{display:grid;grid-template-columns:250px minmax(0,1fr) 210px;gap:18px;max-width:1600px;margin:0 auto;align-items:start}.lc-studio .lc-st-g .lc-in{max-width:none;margin:0}" +
      ".lc-st-l,.lc-st-r{position:sticky;top:0;max-height:calc(100vh - 110px);overflow:auto;background:#fff;border:1.5px solid #E6E1D6;border-radius:14px;padding:10px}" +
      ".lc-st-h{font:800 11.5px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#6A6F78;margin:8px 4px 4px}" +
      ".lc-ov .lc-st-i,.lc-ov .lc-st-t{display:flex;gap:8px;align-items:center;width:100%;text-align:left;border:0;background:none;border-radius:9px;padding:7px 8px;font:600 14px system-ui;color:#14171C;cursor:pointer;min-height:36px}.lc-st-i:hover,.lc-st-t:hover{background:#F5F3EE}" +
      ".lc-st-i b{min-width:22px;color:#6A6F78}.lc-st-i span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc-st-i i{font-style:normal}.lc-st-l,.lc-st-r{display:block!important}.lc-ov .lc-st-i.lc-cur,.lc-ov .lc-st-t.lc-cur{color:#14171C;background:" + COL + "1F;box-shadow:inset 3px 0 0 " + COL + "}",
      ".lc-ov h2{font-size:22px;margin:4px 0}.lc-ov h3{font-size:17px;margin:18px 0 8px}.lc-mut{color:#6A6F78;font-size:14px;margin:2px 0 12px}",
      ".lc-b{height:42px;border-radius:12px;border:2px solid " + COL + ";background:#fff;color:#14171C;font:800 14px system-ui,sans-serif;padding:0 14px;cursor:pointer}.lc-b.p{background:" + COL + ";color:#fff}.lc-b:disabled{opacity:.45}",
      ".lc-b.s{height:34px;border-radius:10px;font-size:13px;padding:0 10px;border-width:1.5px}.lc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}",
      "@media (min-width:1400px){.lc-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}.lc-cards .lc-card{margin:0}}@media (min-width:2100px){.lc-cards{grid-template-columns:repeat(3,minmax(0,1fr))}}",
      /* atelier de la console : les onglets de la barre disent déjà où l'on est (pas de titre « Fiches de leçon · … », ni titre ni phrase en tête d'écran) */
      ".lc-atel>.lc-top>b{display:none}.lc-atel .lc-in>h2:first-child,.lc-atel .lc-in>h2:first-child+p.lc-mut{display:none}",
      ".lc-card{background:#fff;border:1px solid #E6E1D6;border-left:5px solid " + COL + ";border-radius:14px;padding:12px 14px;margin:0 0 8px;display:flex;gap:10px;align-items:center;cursor:pointer}",
      ".lc-card .t{flex:1}.lc-card b{display:block;font-size:16px}.lc-card small{color:#6A6F78}",
      ".lc-tag{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:800;margin-left:6px}.lc-tag.br{background:#FFF1BF;color:#7A5A00}.lc-tag.ok{background:#E3F4E8;color:#1D6B3A}.lc-tag.pg{background:#E6EEF9;color:#1F4F8B}",
      ".lc-box{background:#fff;border:1px solid #E6E1D6;border-radius:16px;padding:12px 16px;margin:0 0 12px}",
      ".lc-f{display:block;margin:8px 0}.lc-f span{display:block;font-weight:800;font-size:13px;color:#6A6F78;margin:0 0 4px}",
      ".lc-f textarea,.lc-f input,.lc-sel{width:100%;box-sizing:border-box;border:2px solid #E6E1D6;border-radius:12px;padding:9px 11px;font:15px/1.4 system-ui,sans-serif;background:#FBFAF7;color:#14171C}",
      ".lc-sel{width:auto;height:42px;padding:0 10px}.lc-f textarea{min-height:58px;resize:vertical}",
      ".lc-f.ai textarea,.lc-f.ai input{background:#FFF8D6;border-color:#E9CF6A}.lc-f.ai span:after{content:' ✨ proposé par Claude : à relire';color:#9A7400;font-weight:700}",
      ".lc-g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0 12px}",
      ".lc-warn{background:#FFF6E0;border:1px solid #F0D58A;color:#6b4e00;border-radius:12px;padding:10px 12px;margin:8px 0;font-weight:600}",
      ".lc-img{max-width:100%;max-height:320px;border-radius:10px;border:1px solid #E6E1D6;display:block;margin:6px 0}",
      ".lc-modal{position:fixed;inset:0;z-index:2147481300;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px}",
      ".lc-modal>div{background:#fff;border-radius:18px;max-width:640px;width:100%;max-height:92vh;overflow:auto;padding:18px 20px}",
      ".lc-chip{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147481100;border:0;border-radius:999px;background:" + COL + ";color:#fff;font:800 16px system-ui,sans-serif;padding:12px 18px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;display:none}",
      ".lc-tim{position:fixed;left:50%;transform:translateX(-50%);top:calc(8px + env(safe-area-inset-top,0px));z-index:2147481350;background:#14171C;color:#fff;border-radius:16px;padding:8px 18px;font:900 26px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);display:none;border:3px solid " + COL + "}",
      ".lc-tim small{display:block;font:700 13px system-ui,sans-serif;color:#C9CDD3;text-align:center}.lc-tim.end{background:#C0392B}",
      ".lc-tb{border-collapse:collapse;width:100%;font-size:15px}.lc-tb th,.lc-tb td{border-bottom:1px solid #E6E1D6;padding:6px;text-align:left;vertical-align:top}.lc-tb i{color:#6A6F78}",
      ".lc-repc{display:flex;gap:16px;align-items:center;width:100%;text-align:left;min-height:76px;margin:8px 0;padding:10px 16px;border:2px solid #E6E1D6;border-radius:8px;background:#fff;font:inherit;font-size:17px;cursor:pointer}.lc-repc b{font-size:30px;min-width:70px}.lc-repc.on{border-color:" + COL + ";background:" + COL + "18}",
      ".lc-msg{position:fixed;inset:0;z-index:2147483200;background:" + COL + ";color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6vw;text-align:center;font-family:system-ui,sans-serif}",
      ".lc-msg p{font:900 clamp(30px,6vw,68px)/1.2 system-ui,sans-serif;margin:0 0 30px;white-space:pre-wrap}.lc-msg button{height:64px;border-radius:18px;border:0;background:#fff;color:#14171C;font:900 22px system-ui;padding:0 34px}",
      ".lc-st{position:fixed;inset:0;z-index:2147481250;background:#F5F3EE;overflow:auto;font-family:system-ui,sans-serif;color:#14171C}",
      ".lc-st .hd{position:sticky;top:0;background:#14171C;color:#fff;padding:12px 16px;display:flex;gap:10px;align-items:center;box-shadow:inset 0 -4px 0 " + COL + "}",
      ".lc-oin{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0;padding:8px 10px;background:#EEF4FF;border-left:5px solid #1565C0;border-radius:4px;font-size:15px}.lc-oin button{min-height:40px;padding:0 12px;border:1.5px solid #1565C0;background:#fff;color:#1565C0;font:800 14px system-ui,sans-serif;border-radius:4px;cursor:pointer}.lc-secu{margin:6px 0;padding:8px 10px;border-left:5px solid #B91C1C;background:#FEF2F2;color:#B91C1C;font-weight:800;border-radius:4px}.lc-sx{margin:6px 0;border:1.5px solid #E6E1D6;border-radius:6px;padding:6px 10px;background:#FBFAF7}.lc-sx>summary{cursor:pointer;font-weight:700;min-height:32px;display:flex;align-items:center;gap:6px}.lc-st .hd{flex-wrap:wrap}.lc-st .hd b{font-size:20px;flex:1 1 240px}.lc-st .hd button{white-space:nowrap}.lc-st.lc-inl .hd{position:static;background:transparent;color:#14171C;box-shadow:none}.lc-st.lc-inl .hd [data-x]{display:none}.lc-st.lc-inl .hd button{color:#14171C;border-color:#D8D2C4;background:#fff}.lc-st .hd button{height:44px;border-radius:12px;border:1.5px solid #3A3F47;background:transparent;color:#fff;font:800 15px system-ui;padding:0 14px}",
      ".lc-st .in{max-width:900px;margin:0 auto;padding:16px 16px 60px}.lc-st .bk{background:#fff;border:1px solid #E6E1D6;border-radius:16px;padding:14px 16px;margin:0 0 12px;font-size:18px;line-height:1.45}",
      ".lc-st .bk.now{border:3px solid " + COL + ";box-shadow:0 0 0 4px " + COL + "22}.lc-st .bk h3{margin:0 0 6px;font-size:20px}.lc-st .bk .k{font-weight:800;color:" + COL + ";font-size:14px;text-transform:uppercase;letter-spacing:.04em;margin-top:10px}",
      ".lc-st .now-tag{background:" + COL + ";color:#fff;border-radius:999px;padding:2px 10px;font-size:13px;margin-left:8px;vertical-align:middle}",
      ".lc-st .rang{background:#FFF6E0;border:2px solid #F0D58A}.lc-pre{white-space:pre-wrap}",
      /* 📊 Évaluer la leçon sans défilement horizontal (04/12/2026) : une ligne par élève qui passe à la ligne si l'écran est étroit, intitulé au-dessus de chaque critère */
      ".lc-evc,.lc-evc tbody,.lc-evc thead{display:block}.lc-evc tr:first-child,.lc-evc tr:has(th){display:none!important}.lc-evc [data-adj][style*=hidden]{display:none!important}.lc-evc tr{display:flex!important;flex-wrap:wrap;width:auto!important;align-items:center;gap:2px 16px;padding:6px 4px}.lc-evc td{display:block;width:auto!important;min-width:0!important;max-width:none!important;padding:2px 4px!important;border:0!important;box-shadow:none!important;text-align:left!important}.lc-evc td:first-child{flex:1 1 100%!important}@media(min-width:1100px){.lc-evc td:first-child{flex:1 1 170px!important}}.lc-evc td[data-lab]::before{text-align:left}.lc-evc td[data-lab]::before{content:attr(data-lab);display:block;font:700 11px system-ui,sans-serif;color:#6A6F78;margin-bottom:2px}.lc-evc tr.lc-gh{display:flex;background:#F4F1EA}.lc-evc tr.lc-gh td{flex:1 1 100%!important;width:auto!important;background:transparent!important}.lc-evc tr.lc-gh .lc-b{margin-left:6px}",
      ".lc-st .res{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px;padding-top:10px;border-top:1px dashed #E6E1D6;font:800 15px system-ui}",
      ".lc-st .res button,.lc-st .lc-who button{min-height:44px;border-radius:12px;border:2px solid #E6E1D6;background:#fff;font:800 15px system-ui;padding:0 12px;color:#14171C}",
      ".lc-st .res button.on[data-rv='2'],.res button.on[data-av='2']{background:#1E8449;border-color:#1E8449;color:#fff}.lc-st .res button.on[data-rv='1'],.res button.on[data-av='1']{background:#E67E22;border-color:#E67E22;color:#fff}.lc-st .res button.on[data-rv='0'],.res button.on[data-av='0']{background:#C0392B;border-color:#C0392B;color:#fff}",
      ".lc-st.pas .in>.bk[data-st]:not(.cur){display:none}.lc-st.pas .in{padding-bottom:110px}.lc-st .bk.now.cur{box-shadow:none}",
      ".lc-pasnav{position:sticky;bottom:0;display:flex;gap:10px;align-items:center;background:#fff;border-top:1.5px solid #E6E1D6;padding:10px 14px;max-width:900px;margin:0 auto;box-shadow:0 -4px 12px rgba(0,0,0,.06)}",
      ".lc-pasnav button{min-height:56px;padding:0 18px;border-radius:6px;border:2px solid #14171C;background:#fff;font:800 17px system-ui;color:#14171C;cursor:pointer}.lc-pasnav [data-pn]{background:" + COL + ";border-color:" + COL + ";color:#fff}.lc-pasnav button:disabled{opacity:.35}",
      ".lc-pasnav [data-pl]{flex:1;min-width:0;text-align:center;line-height:1.2}.lc-pasnav [data-pl] b{display:block;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc-pasnav [data-pl] small{color:#6A6F78;font-size:13px}",
      ".lc-moi{position:sticky;top:68px;z-index:2;display:flex;gap:0;flex-wrap:wrap;align-items:stretch;margin:0 0 12px;background:#F5F3EE;padding:4px 0}",
      ".lc-moi button{min-height:52px;padding:0 16px;margin:0 -1.5px 0 0;border:2px solid #14171C;border-radius:0;background:#fff;font:800 17px system-ui;color:#14171C;cursor:pointer}.lc-moi button:first-of-type{border-radius:5px 0 0 5px}.lc-moi button.last{border-radius:0 5px 5px 0}",
      ".lc-moi button.on{background:" + COL + ";border-color:" + COL + ";color:#fff;position:relative;z-index:1}.lc-moi .chg{margin-left:12px!important;border-radius:5px!important;border-style:dashed;font-size:15px}.lc-moi .lab{align-self:center;margin-right:10px;font:800 14px system-ui;color:#4A4F58}",
      ".lc-moi .fin{border-style:solid!important;background:#1E8449!important;border-color:#1E8449!important;color:#fff!important}.lc-moi .fin.pulse{animation:lcpulse 1.2s ease-in-out 3}@keyframes lcpulse{50%{transform:scale(1.06);box-shadow:0 0 0 6px #1E844955}}",
      "@media (max-width:640px){.lc-st .hd{flex-wrap:wrap;gap:6px;padding:8px 10px}.lc-st .hd b{flex:1 1 100%;font-size:17px}.lc-st .hd button{flex:1 1 auto;height:40px;padding:0 8px;font-size:13px}.lc-pasnav{padding:8px}.lc-pasnav button{padding:0 10px;font-size:15px}.lc-moi button{padding:0 10px;font-size:15px}.lc-moi .lab{flex:1 1 100%;margin:0 0 4px}}",
      ".lc-st .bk.who.fold{display:none}.lc-sv{display:block;width:100%;font:700 14px system-ui;color:#4A4F58}.lc-sv.ok{color:#1E8449}.lc-sv.w{color:#9A6700}.lc-sv.off{color:#B3261E}.lc-sv.p{color:#6A6F78}",
      ".lc-st .lc-who{display:flex;gap:8px;flex-wrap:wrap}.lc-st .lc-who button.on{background:" + COL + ";border-color:" + COL + ";color:#fff}.lc-st .bk.who.need{border:3px solid #C0392B}.lc-st .bk.today{background:#F7FBFF}",
      ".lc-more{position:relative;display:inline-block}.lc-more>summary{list-style:none;display:inline-flex;align-items:center;cursor:pointer}.lc-more>summary::-webkit-details-marker{display:none}.lc-more>div{position:absolute;z-index:20;top:calc(100% + 6px);left:0;background:#fff;border:1px solid #E6E1D6;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.16);padding:8px;display:flex;flex-direction:column;gap:6px;min-width:280px}.lc-more>div .lc-b{width:100%;text-align:left}",
      "@media print{.lc-ov .lc-top,.lc-b{display:none!important}html.lc-print body>*:not(.lc-ov){display:none!important}html.lc-print .lc-ov{position:static!important;display:block!important;height:auto!important}html.lc-print .lc-body{overflow:visible!important;height:auto!important}}"
    ].join("\n");
    document.head.appendChild(st);
  }

  /* ---------- son ---------- */
  var AC = null;
  document.addEventListener("pointerdown", function () { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) {} }, true);
  function bip(n, k) { if (window.EPSSON) { EPSSON(k || (n >= 5 ? "temps" : n === 2 ? "info" : "message")); return; } try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); var t = AC.currentTime; for (var i = 0; i < (n || 3); i++) { var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = i % 2 ? 660 : 880; o.connect(g); g.connect(AC.destination); g.gain.setValueAtTime(0.0001, t + i * 0.35); g.gain.exponentialRampToValueAtTime(0.5, t + i * 0.35 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.35 + 0.3); o.start(t + i * 0.35); o.stop(t + i * 0.35 + 0.32); } } catch (e) {} try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} }

  /* ---------- 🎓 voie (générale / professionnelle) : textes officiels de référence ---------- */
  function vClasse(c) { try { return window.epsVoie ? epsVoie(c) : "gt"; } catch (e) { return "gt"; } }
  function voieDe(l) { if (l && (l.voie === "pro" || l.voie === "gt")) return l.voie; var p = l && (l.prog || [])[0]; if (p && p.c) return vClasse(p.c); var c = cur(); if (c) return vClasse(c.nom); if (LIVECLS) return vClasse(LIVECLS); var C = classes(); return C.length ? vClasse(C[0]) : "gt"; }
  var VOIE_TXT = {
    gt: "VOIE GÉNÉRALE ET TECHNOLOGIQUE. Appuie-toi sur le programme d'EPS du lycée général et technologique (arrêté du 17 janvier 2019) : champs d'apprentissage et attendus de fin de lycée AFL1, AFL2, AFL3 (écris « AFL », jamais « AFLP »). Évaluation : référentiel du baccalauréat général et technologique (AFL1 sur 12 points ; AFL2 et AFL3 sur 8 points répartis 4-4, 6-2 ou 2-6 au choix de l'élève).",
    pro: "VOIE PROFESSIONNELLE (CAP / baccalauréat professionnel). Appuie-toi sur le programme d'EPS de la voie professionnelle (arrêté du 3 avril 2019) : champs d'apprentissage et attendus de fin de lycée professionnel AFLP1 à AFLP6 (écris « AFLP »). Évaluation : référentiel CCF de la voie professionnelle (circulaire du 29 décembre 2020) : situation de fin de séquence sur 12 points (AFLP1 sur 7, AFLP2 sur 5), évaluation au fil de la séquence sur 8 points (2 AFLP parmi AFLP3 à AFLP6, répartis 4-4, 6-2 ou 2-6)." };
  var VOIE_ASK = null;
  /* ---------- Claude (script commun) ---------- */
  function ask(lc) {
    if (lc && lc.op === "lecon" && lc.mode !== "inventaire") { var vv = lc.voie || VOIE_ASK || voieDe(WORK); lc.voie = vv; lc.consigne = VOIE_TXT[vv] + (lc.consigne ? "\n" + lc.consigne : ""); }
    if (!window.EPSD || !EPSD.post) return Promise.reject(new Error("Module commun indisponible"));
    return EPSD.post({ lc: lc }).then(function (r) {
      if (!r) throw new Error("Pas de réponse du script");
      if (r.error === "key") throw new Error("Clé du partage refusée par le script");
      if (r.error === "requête") throw new Error("Le script n'est pas encore à jour : colle le nouveau Code.gs et redéploie (nouvelle version)");
      if (!r.ok) throw new Error(/ANTHROPIC_KEY/.test(r.error || "") ? "Clé Claude absente du script (Propriétés du script → ANTHROPIC_KEY)" : (r.error || "erreur"));
      return r;
    }, function (e) { throw new Error("Pas de connexion au script (" + (e && e.message || e) + ")"); });
  }
  function docsFor(onlyId) {
    var D = {}; all(KD).forEach(function (p) { if (onlyId ? p.doc !== onlyId : p.use === false) return; (D[p.doc] = D[p.doc] || { nom: p.nom, parts: [] }).parts[p.part || 0] = p.txt || ""; });
    var out = [], tot = 0;
    Object.keys(D).forEach(function (k) { var t = D[k].parts.join("\n"); if (tot + t.length > 150000) t = t.slice(0, Math.max(0, 150000 - tot)); tot += t.length; if (t) out.push({ nom: D[k].nom, txt: t }); });
    /* 📎 compléments des situations (03/12/2026) : ce qui ne rentrait dans aucune case des fiches scannées sert à Claude (conseils, propositions) */
    if (!onlyId) { try { var X = []; lecons().forEach(function (l) { (l.sits || []).forEach(function (x) { if (x.info) X.push("• " + (x.t || l.titre || "Situation") + " : " + x.info); }); });
      bqMine("bqs").forEach(function (o) { if (o.s && o.s.info) X.push("• " + (o.s.t || "Situation") + " : " + o.s.info); });
      var tx = X.join("\n").slice(0, Math.max(0, Math.min(30000, 160000 - tot))); if (tx) out.push({ nom: "Compléments de mes fiches de situation (conseils, repères)", txt: tx }); } catch (e) {} }
    return out;
  }
  /* ✋ confirmation avant tout ajout rédigé par Claude (demande de l'enseignant) : aperçu, puis « ✓ Ajouter » ou « ✕ Ne rien ajouter » */
  function aiSum(l) { var t = []; if (l.objM) t.push("🎯 " + l.objM); if (l.but) t.push("🏁 " + String(l.but).split("\n")[0]); (l.sits || []).forEach(function (x, i) { t.push("🏃 Situation " + (i + 1) + (x.t ? " · " + x.t : "") + (x.cons ? " : " + String(x.cons).slice(0, 140) + (String(x.cons).length > 140 ? "…" : "") : "")); });
    return { titre: (l.num ? motL(l) + " " + l.num + " · " : "") + (l.titre || l.seq || "Fiche"), lignes: t }; }
  function aiConfirm(items, o) { o = o || {}; css(); return new Promise(function (res) {
    var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483500";
    md.innerHTML = '<div style="max-width:760px"><h2 style="margin:0 0 4px">✋ ' + esc(o.titre || "Ajouter ce que Claude propose ?") + '</h2><p class="lc-mut" style="margin:0 0 10px">Rien n\'est enregistré tant que tu n\'as pas confirmé. Ensuite, tout reste en brouillon à relire et valider.' + (window.epsIaMention && !window.epsIaMention() ? "" : " 🤖 Proposition IA, relue et validée par l\'enseignant.") + '</p>' +
      '<div style="max-height:55vh;overflow:auto">' + items.map(function (x) { return '<div class="lc-box" style="margin:0 0 8px"><b>' + esc(x.titre) + "</b>" + (x.lignes || []).map(function (y) { return '<div style="font-size:14px;margin-top:3px">' + esc(y) + "</div>"; }).join("") + "</div>"; }).join("") + "</div>" +
      '<div class="lc-row" style="margin-top:10px"><button type="button" class="lc-b p" data-y>✓ ' + esc(o.oui || "Ajouter") + '</button><button type="button" class="lc-b" data-n>✕ Ne rien ajouter</button></div></div>';
    document.body.appendChild(md); md.querySelector("[data-y]").onclick = function () { md.remove(); res(true); }; md.querySelector("[data-n]").onclick = function () { md.remove(); res(false); }; }); }
  function fromAI(base, r, keepEmpty, whole) { /* r : leçon renvoyée par Claude ; les champs remplis sont marqués « ai » ; whole = remise en forme (tout est réécrit) */
    var l = base || blank(); l.ai = l.ai || {};
    var okImg = function (id) { return id && get(KI, String(id).replace(/^\[?SCH[ÉE]MA:/i, "").replace(/\]$/, "")) ? String(id).replace(/^\[?SCH[ÉE]MA:/i, "").replace(/\]$/, "") : null; };
    if (whole) { F.concat(RF).forEach(function (x) { l[x[0]] = ""; }); var keepImg = (l.sits || []).map(function (q) { return q.img; }); l.sits = (r.sits || []).map(function (q, i) { return keepImg[i] && !q.img ? { img: keepImg[i] } : {}; }); }
    if (okImg(r.echImg) && !(keepEmpty && l.echImg)) l.echImg = okImg(r.echImg);
    ["seq", "num", "titre", "duree"].concat(F.map(function (x) { return x[0]; })).concat(RF.map(function (x) { return x[0]; })).forEach(function (k) {
      var v = r[k]; if (v == null || v === "") return; v = String(v).trim(); if (!v) return;
      if (keepEmpty && l[k]) return; if (l[k] !== v) { l[k] = v; l.ai[k] = 1; } });
    var S = Array.isArray(r.sits) ? r.sits : []; l.sits = l.sits || [];
    S.forEach(function (s, i) { var t = l.sits[i] = l.sits[i] || {}; if (s && okImg(s.img) && !(keepEmpty && t.img)) t.img = okImg(s.img); if (s && s.ap && !(keepEmpty && t.ap)) { t.ap = String(s.ap).trim(); l.ai["s" + i + ".ap"] = 1; } SF.forEach(function (x) { var v = s && s[x[0]]; if (v == null || v === "") return; v = String(v).trim(); if (!v || (keepEmpty && t[x[0]])) return; if (t[x[0]] !== v) { t[x[0]] = v; l.ai["s" + i + "." + x[0]] = 1; } }); });
    if (r.sources) l.sources = String(r.sources);
    l.statut = "brouillon"; return l;
  }

  /* ---------- extraction de texte des documents déposés ---------- */
  function loadJS(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { rej(new Error("chargement " + src)); }; document.head.appendChild(s); }); }
  function zip() { return window.JSZip ? Promise.resolve(window.JSZip) : loadJS(BASE + "vendor/jszip.min.js").then(function () { return window.JSZip; }); }
  function xmlTxt(x, para, tab) { return x.replace(tab || /<w:tab\/>/g, "\t").replace(para, "\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/\n{3,}/g, "\n\n").trim(); }
  function b64(buf) { var s = "", B = new Uint8Array(buf); for (var i = 0; i < B.length; i += 0x8000) s += String.fromCharCode.apply(null, B.subarray(i, i + 0x8000)); return btoa(s); }
  function shrink(file, max, q) { return new Promise(function (res, rej) { var im = new Image(), u = URL.createObjectURL(file); im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", q)); }; im.onerror = function () { rej(new Error("image illisible")); }; im.src = u; }); }
  function extract(file, msg) {
    var n = file.name.toLowerCase();
    if (/\.(txt|md|csv)$/.test(n)) return file.text();
    if (/\.(docx|pptx|odt|odp)$/.test(n)) return Promise.all([zip(), file.arrayBuffer()]).then(function (a) { return a[0].loadAsync(a[1]); }).then(function (z) {
      if (/\.docx$/.test(n)) { var rf = z.file("word/_rels/document.xml.rels");
        return Promise.all([z.file("word/document.xml").async("string"), rf ? rf.async("string") : ""]).then(function (a) {
          var x = a[0], R = {}, J = [], pre = "dx" + uid(); (a[1].match(/<Relationship\b[^>]*>/g) || []).forEach(function (t) { var i = (t.match(/\bId="([^"]+)"/) || [])[1], g = (t.match(/\bTarget="([^"]+)"/) || [])[1]; if (i && g) R[i] = g; });
          x = x.replace(/<w:drawing>[\s\S]*?<\/w:drawing>|<w:pict>[\s\S]*?<\/w:pict>/g, function (d) { var r = (d.match(/r:(?:embed|id)="([^"]+)"/) || [])[1], t = r && R[r]; if (!t || !/\.(png|jpe?g|gif|bmp|webp)$/i.test(t)) return ""; var kid = pre + "-" + J.length; J.push({ kid: kid, path: "word/" + t.replace(/^\/?word\//, "") }); return "<w:t>[SCHÉMA:" + kid + "]</w:t>"; });
          return Promise.all(J.map(function (j) { var f = z.file(j.path); if (!f) return null; return f.async("blob").then(imgData).then(function (d) { put(KI, { id: j.kid, d: d }); return j.kid; }, function () { return null; }); })).then(function (ok) {
            var t = xmlTxt(x.replace(/<\/w:p>\s*<\/w:tc>/g, " | ").replace(/<\/w:tr>/g, "\n"), /<\/w:p>/g).replace(/ \| *(\n|$)/g, "$1");
            J.forEach(function (j, i) { if (!ok[i]) t = t.split("[SCHÉMA:" + j.kid + "]").join(""); }); if (ok.filter(Boolean).length) msg("« " + file.name + " » : " + ok.filter(Boolean).length + " schéma(s) repris."); return t; }); }); }
      if (/\.(odt|odp)$/.test(n)) return z.file("content.xml").async("string").then(function (x) { return xmlTxt(x, /<\/text:(p|h)>/g, /<text:tab\/>/g); });
      var S = Object.keys(z.files).filter(function (k) { return /^ppt\/slides\/slide\d+\.xml$/.test(k); }).sort(function (a, b) { return parseInt(a.replace(/\D/g, "")) - parseInt(b.replace(/\D/g, "")); });
      return Promise.all(S.map(function (k) { return z.file(k).async("string"); })).then(function (L) { return L.map(function (x, i) { return "--- Diapositive " + (i + 1) + " ---\n" + xmlTxt(x, /<\/a:p>/g, /<a:tab\/>/g); }).join("\n\n"); });
    });
    if (/\.pdf$/.test(n) || /^image\//.test(file.type)) {
      if (file.size > 9e6) return Promise.reject(new Error("fichier trop lourd (9 Mo au plus) : coupe-le en plusieurs PDF"));
      msg("Claude lit « " + file.name + " » (peut prendre une minute)…");
      var p = /\.pdf$/.test(n) ? file.arrayBuffer().then(function (b) { return { mime: "application/pdf", b64: b64(b) }; })
        : shrink(file, 1800, 0.85).then(function (d) { return { mime: "image/jpeg", b64: d.split(",")[1] }; });
      return p.then(function (o) { return ask({ op: "transcrire", act: NOM, nom: file.name, mime: o.mime, b64: o.b64 }); }).then(function (r) { return r.texte || ""; });
    }
    return Promise.reject(new Error("format non lu (docx, pptx, odt, pdf, txt ou photo)"));
  }
  function imgData(blob) { return new Promise(function (res, rej) { (function go(max, q) { shrink(blob, max, q).then(function (d) { if (d.length > 30000 && max > 240) return go(Math.round(max * 0.8), Math.max(0.35, q - 0.08)); res(d); }, rej); })(900, 0.8); }); }
  function saveDoc(nom, txt, type) {
    var id = uid(), CH = 26000, n = Math.max(1, Math.ceil(txt.length / CH));
    for (var i = 0; i < n; i++) put(KD, { id: id + "." + i, doc: id, nom: nom, type: type || "", part: i, of: n, txt: txt.slice(i * CH, (i + 1) * CH), use: true, cr: Date.now() });
    return id;
  }
  function docList() { var D = {}; all(KD).forEach(function (p) { var d = D[p.doc] = D[p.doc] || { id: p.doc, nom: p.nom, type: p.type, n: 0, use: p.use !== false, cr: p.cr || 0, parts: [] }; d.n += (p.txt || "").length; d.parts.push(p); }); return Object.keys(D).map(function (k) { return D[k]; }).sort(function (a, b) { return b.cr - a.cr; }); }

  /* ================= espace enseignant ================= */
  var OV = null, TAB = "lec", EDIT = null, LIVECLS = null;
  var ATEL = /[?&]console=lecons/.test(location.search); /* atelier de la console : les fiches SONT la page, rien à fermer */
  function open(tab, arg) {
    css(); seedApp(); seedTrames(); TAB = tab || "lec"; EDIT = null;
    if (tab === "edit") { TAB = "lec"; EDIT = arg; }
    if (tab === "live" && arg) LIVECLS = arg;
    LIVEMIN = false; /* « Plus » d'un écran de suivi (EPSLC.plus) : remis à faux par toute autre ouverture */
    if (!OV) { OV = document.createElement("div"); OV.className = "lc-ov" + (ATEL ? " lc-atel" : ""); document.body.appendChild(OV); }
    OV.classList.remove("lc-suiv"); OV.style.display = "flex"; draw();
  }
  var ONCLOSE = null; /* à la fermeture des fiches : l'écran qui les a ouvertes se redessine (📅 Leçons du jour de l'onglet Évaluer) */
  function close() { PH = null; try { if (OV) OV.classList.remove("lc-suiv"); } catch (e) {} try { saveEdit(); } catch (e) {} if (OV) { OV.style.display = "none"; OV.innerHTML = ""; } EDIT = null; if (ONCLOSE) { var f = ONCLOSE; ONCLOSE = null; try { f(); } catch (e) { console.warn(e); } } }
  var SH_K = "";
  function shell(body) {
    /* même écran redessiné (appel, case cochée…) : on reste au même endroit, l'écran ne remonte pas (demande du 28/11/2026) */
    var b0 = OV.querySelector(".lc-body"), k0 = TAB + "|" + (EDIT || ""), y0 = b0 && SH_K === k0 ? b0.scrollTop : 0; SH_K = k0;
    setTimeout(function () { var b1 = OV.querySelector(".lc-body"); if (b1 && y0 && Math.abs(b1.scrollTop - y0) > 2) b1.scrollTop = y0; }, 0);
    OV.innerHTML = '<div class="lc-top"><b>📝 Fiches de leçon · ' + esc(NOM) + '</b>' +
      [["plan", "🗂 Séquence"], ["lec", "📝 Fiches de leçon"], ["docs", "📂 Mes documents"], ["live", "📅 Leçon du jour"], ["eval", "📊 Évaluer la leçon"], ["bil", "🏁 Bilan de séquence"]].map(function (t) { return '<button type="button" data-tab="' + t[0] + '"' + (TAB === t[0] ? ' class="on"' : "") + ">" + t[1] + "</button>"; }).join("") +
      (ATEL ? "" : '<button type="button" class="x" data-x>✕ Fermer</button>') + '</div><div class="lc-body"><div class="lc-in' + (TAB === "eval" ? " lc-wide" : "") + '">' + body + "</div></div>";
    var bx = OV.querySelector("[data-x]"); if (bx) bx.onclick = close;
    OV.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { saveEdit(); TAB = b.dataset.tab; EDIT = null; draw(); }; });
    return OV.querySelector(".lc-in");
  }
  function draw() { if (!OV || OV.style.display === "none") return; if (TAB === "docs") return drawDocs(); if (TAB === "live") return drawLive(); if (TAB === "eval") return drawLEval(); if (TAB === "bil") return drawBilan(); if (TAB === "tech") return drawTech(); if (TAB === "ech") return drawEch(); if (TAB === "afl") return drawAfl(); if (TAB === "idees") return drawIdees(); if (EDIT) { drawEdit(); studio(); return; } if (TAB === "plan") return drawPlan(); drawList(); }

  /* 🖥 atelier sur grand écran (≥ 1200 px : ordinateur, console) : liste des fiches à gauche (on passe d'une leçon à l'autre sans
     revenir en arrière), fiche au centre, sommaire à droite (aller directement à une partie, valider) — au lieu d'une longue page seule */
  function studio() {
    if (!OV || window.innerWidth < 1200) { if (OV) OV.classList.remove("lc-studio"); return; }
    var body = OV.querySelector(".lc-body"), inn = OV.querySelector(".lc-in"); if (!body || !inn) return;
    OV.classList.add("lc-studio");
    var L = lecons(), S = [], ls = document.createElement("div"), toc = document.createElement("div"); ls.className = "lc-st-l"; toc.className = "lc-st-r"; toc.setAttribute("role", "navigation"); toc.setAttribute("aria-label", "Sommaire de la fiche");
    L.forEach(function (l) { var q = l.seq || "Sans séquence"; if (S.indexOf(q) < 0) S.push(q); });
    ls.innerHTML = '<div class="lc-row" style="margin:0 0 8px"><button type="button" class="lc-b s p" data-stnew>＋ Nouvelle leçon</button></div>' + S.map(function (q) { var sv = q === "Sans séquence" ? "" : q; return '<div data-dnd-s="' + esc(sv) + '"><div class="lc-st-h">' + esc(q) + "</div>" + L.filter(function (l) { return (l.seq || "Sans séquence") === q; }).map(function (l) {
      return '<button type="button" class="lc-st-i' + (l.id === EDIT ? " lc-cur" : "") + '" data-stl="' + esc(l.id) + '" data-dnd-l="' + esc(l.id) + '" data-dnd-seq="' + esc(sv) + '"><span class="lc-grip" title="Glisser dans une séquence">⠿</span><b>' + esc(l.num || "·") + "</b><span>" + esc(l.titre || motL(l) + " sans titre") + "</span>" + (l.statut === "brouillon" ? '<i title="brouillon">✨</i>' : "") + "</button>"; }).join("") + "</div>"; }).join("") + '<div data-dnd-new>＋ Nouvelle séquence</div>';
    var boxes = Array.prototype.filter.call(inn.querySelectorAll(".lc-box"), function (b) { return b.querySelector("h3") || b === inn.querySelector(".lc-box"); });
    toc.innerHTML = '<div class="lc-st-h">Sommaire</div>' + boxes.map(function (b, i) { var h = b.querySelector("h3"); return '<button type="button" class="lc-st-t" data-sto="' + i + '">' + esc(h ? h.textContent.replace(/✕ Retirer/, "").trim() : "📋 En-tête") + "</button>"; }).join("") +
      '<div class="lc-st-h" style="margin-top:14px">Actions</div><div data-stact></div>';
    var grid = document.createElement("div"); grid.className = "lc-st-g"; body.innerHTML = ""; grid.appendChild(ls); grid.appendChild(inn); grid.appendChild(toc); body.appendChild(grid);
    /* boutons d'action de la fiche (valider, Claude, programmer…) repris dans le sommaire : toujours à portée */
    var act = toc.querySelector("[data-stact]");
    ["[data-ok]", "[data-fill]", "[data-refmt]", "[data-modfill]", "[data-print]", "[data-see]", "[data-launch]", "[data-dup]", "[data-modsave]", "[data-unok]"].map(function (q) { return inn.querySelector(q); }).filter(Boolean).forEach(function (b) { var c = document.createElement("button"); c.type = "button"; c.className = "lc-st-t"; c.textContent = b.textContent; c.onclick = function () { b.scrollIntoView({ block: "center" }); b.click(); }; act.appendChild(c); });
    dndBind(ls);
    ls.querySelectorAll("[data-stl]").forEach(function (b) { b.onclick = function () { saveEdit(); EDIT = b.dataset.stl; draw(); OV.querySelector(".lc-body").scrollTop = 0; }; });
    ls.querySelector("[data-stnew]").onclick = function () { saveEdit(); var last = L[L.length - 1], l = fromModel(last ? last.seq || "" : ""); l.cr = Date.now(); l.num = String(L.filter(function (x) { return x.seq === l.seq; }).length + 1); put(KL, l); EDIT = l.id; draw(); };
    var T = toc.querySelectorAll("[data-sto]");
    T.forEach(function (b) { b.onclick = function () { var x = boxes[+b.dataset.sto]; body.scrollTo({ top: x.offsetTop - 10, behavior: "smooth" }); }; });
    body.onscroll = function () { var y = body.scrollTop + 60, k = 0; boxes.forEach(function (x, i) { if (x.offsetTop <= y) k = i; }); T.forEach(function (b, i) { b.classList.toggle("lc-cur", i === k); }); };
    body.onscroll();
  }
  /* ↕ Glisser une leçon dans une séquence (29/11/2026, demande de l'enseignant : « glisser mes leçons dans des séquences plutôt que de
     réattribuer le nom de séquence ») : liste des fiches (tablette) et atelier (ordinateur). Poignée ⠿ de chaque leçon (doigt, stylet,
     souris : le glissé part tout de suite, touch-action:none) ; à la souris, toute la carte se glisse aussi (au-delà de 6 px). On lâche sur
     le titre d'une séquence ou sa liste (en fin de séquence), ou sur une autre leçon (avant ou après elle : on range aussi l'ordre) ; la zone
     « ＋ Nouvelle séquence » n'apparaît que pendant le glissé. seqMove renumérote les leçons des deux séquences quand leurs numéros sont
     de simples nombres (ou vides) ; rien d'autre ne change (classes, programmation). Repères : [data-dnd-l] = leçon, [data-dnd-s] = séquence
     ("" = Sans séquence), [data-dnd-new] = nouvelle séquence. Annulable par ↩ (écriture juste après un appui). */
  function seqMove(id, seq, before) { var l = get(KL, id); if (!l) return; var old = l.seq || ""; seq = seq || "";
    var T = lecons().filter(function (x) { return (x.seq || "") === seq && x.id !== id; }), k = before ? T.map(function (x) { return x.id; }).indexOf(before) : -1; if (k < 0) k = T.length;
    T.splice(k, 0, l); if ((l.seq || "") !== seq) l.seq = seq;
    var renum = function (A) { if (!A.every(function (x) { return !x.num || /^\d+$/.test(String(x.num).trim()); })) return false; A.forEach(function (x, i) { x.num = String(i + 1); }); return true; };
    var R = renum(T); if (!R && old === seq) { put(KL, l); return; }
    T.forEach(function (x) { put(KL, x); });
    if (old !== seq) { var O = lecons().filter(function (x) { return (x.seq || "") === old && x.id !== id; }); if (renum(O)) O.forEach(function (x) { put(KL, x); }); } }
  /* 🔗 ordre des leçons d'une appli (page 📋 Leçons de Volley, Badminton : ↑ ↓) reporté sur les fiches : les fiches de ces leçons reprennent cet ordre
     dans leur séquence, aux places qu'elles occupent, les autres fiches ne bougent pas ; numéros refaits s'ils sont de simples nombres (03/12/2026) */
  function ficheOrdre(ids) { var F = (ids || []).map(function (id) { return get(KL, id); }).filter(Boolean), n = 0; if (F.length < 2) return 0;
    var bySeq = {}; F.forEach(function (f) { (bySeq[f.seq || ""] = bySeq[f.seq || ""] || []).push(f); });
    Object.keys(bySeq).forEach(function (sq) { var W = bySeq[sq], T = lecons().filter(function (x) { return (x.seq || "") === sq; }), k = 0, ch = false;
      var R = T.map(function (x) { return W.some(function (w) { return w.id === x.id; }) ? W[k++] : x; });
      R.forEach(function (x, i) { if (x.id !== T[i].id) ch = true; }); if (!ch) return;
      var simple = R.every(function (x) { return !x.num || /^\d+$/.test(String(x.num).trim()); });
      R.forEach(function (x, i) { var nv = simple ? String(i + 1) : x.num; if (nv !== x.num || !simple) { x.num = nv; put(KL, x); n++; } }); });
    return n; }
  var DND = null;
  function dndCss() { if (document.getElementById("lc-dnd-css")) return; var st = document.createElement("style"); st.id = "lc-dnd-css";
    st.textContent = ".lc-grip{flex:0 0 auto;align-self:stretch;display:flex;align-items:center;justify-content:center;width:30px;margin:-12px 0 -12px -8px;font-size:20px;color:#8A8478;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}" +
      ".lc-st-i .lc-grip{width:22px;margin:-6px 0 -6px -6px;font-size:16px}.lc-grip:active{cursor:grabbing}" +
      ".lc-dnd-g{position:fixed;z-index:2147483200;pointer-events:none;opacity:.92;box-shadow:0 10px 28px rgba(0,0,0,.28);transform:rotate(1.5deg);background:#fff;border-radius:4px}" +
      "[data-dnd-l].lc-dnd-src{opacity:.35}[data-dnd-s].lc-dnd-on{outline:3px solid " + COL + ";outline-offset:2px;background:" + COL + "14}" +
      "[data-dnd-l].lc-dnd-b{box-shadow:0 -4px 0 " + COL + "}[data-dnd-l].lc-dnd-a{box-shadow:0 4px 0 " + COL + "}" +
      "[data-dnd-new]{display:none;margin:10px 0;padding:16px;border:2px dashed " + COL + ";border-radius:4px;text-align:center;font-weight:800;color:" + COL + "}html.lc-dnd [data-dnd-new]{display:block}[data-dnd-new].lc-dnd-on{background:" + COL + "1F}" +
      "html.lc-dnd,html.lc-dnd *{user-select:none!important;-webkit-user-select:none!important}";
    (document.head || document.documentElement).appendChild(st); }
  function dndBind(root) { if (!root) return; dndCss();
    root.querySelectorAll("[data-dnd-l]").forEach(function (it) { if (it._dnd) return; it._dnd = 1;
      it.addEventListener("pointerdown", function (e) { if (e.button > 0) return; var grip = e.target.closest(".lc-grip"); if (!grip && (e.pointerType !== "mouse" || e.target.closest("button:not([data-dnd-l]),a,input,select,textarea,[data-att]"))) return;
        DND = { it: it, id: it.getAttribute("data-dnd-l"), x: e.clientX, y: e.clientY, on: false, pid: e.pointerId, root: root, grip: !!grip }; if (grip) { e.preventDefault(); dndStart(e); } }); }); }
  function dndScroller(el) { for (var e = el; e && e !== document.body; e = e.parentElement) { var o = getComputedStyle(e).overflowY; if ((o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight) return e; } return null; }
  function dndStart(e) { var d = DND, r = d.it.getBoundingClientRect(); d.on = true; d.dx = e.clientX - r.left; d.dy = e.clientY - r.top; d.sc = dndScroller(d.it);
    var g = d.it.cloneNode(true); g.className += " lc-dnd-g"; g.removeAttribute("data-dnd-l"); g.style.width = r.width + "px"; g.style.left = r.left + "px"; g.style.top = r.top + "px"; document.body.appendChild(g); d.g = g;
    d.it.classList.add("lc-dnd-src"); document.documentElement.classList.add("lc-dnd"); try { d.it.setPointerCapture(d.pid); } catch (x) {}
    clearInterval(d.tm); d.tm = setInterval(function () { if (!d.sc || d.py == null) return; var b = d.sc.getBoundingClientRect(); if (d.py < b.top + 60) d.sc.scrollTop -= 14; else if (d.py > b.bottom - 60) d.sc.scrollTop += 14; }, 30); }
  function dndClear() { document.querySelectorAll(".lc-dnd-on,.lc-dnd-b,.lc-dnd-a").forEach(function (x) { x.classList.remove("lc-dnd-on", "lc-dnd-b", "lc-dnd-a"); }); }
  function dndTarget(x, y) { var d = DND; d.g.style.display = "none"; var el = document.elementFromPoint(x, y); d.g.style.display = ""; if (!el) return null;
    var nw = el.closest("[data-dnd-new]"); if (nw) return { z: nw, nw: 1 };
    var li = el.closest("[data-dnd-l]"); if (li && li !== d.it && d.root.contains(li)) { var r = li.getBoundingClientRect(), af = y > r.top + r.height / 2, sq = li.getAttribute("data-dnd-seq") || "";
      var nx = af ? li.nextElementSibling : li; while (nx && !nx.hasAttribute("data-dnd-l")) nx = nx.nextElementSibling; if (nx === d.it) { nx = nx.nextElementSibling; while (nx && !nx.hasAttribute("data-dnd-l")) nx = nx.nextElementSibling; }
      return { z: li, cls: af ? "lc-dnd-a" : "lc-dnd-b", seq: sq, before: nx && (nx.getAttribute("data-dnd-seq") || "") === sq ? nx.getAttribute("data-dnd-l") : "" }; }
    var sz = el.closest("[data-dnd-s]"); if (sz && d.root.contains(sz)) return { z: sz, cls: "lc-dnd-on", seq: sz.getAttribute("data-dnd-s") || "", before: "" };
    return null; }
  document.addEventListener("pointermove", function (e) { var d = DND; if (!d || e.pointerId !== d.pid) return;
    if (!d.on) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return; dndStart(e); }
    e.preventDefault(); d.g.style.left = (e.clientX - d.dx) + "px"; d.g.style.top = (e.clientY - d.dy) + "px"; d.py = e.clientY;
    dndClear(); var t = dndTarget(e.clientX, e.clientY); d.t = t; if (t) t.z.classList.add(t.nw ? "lc-dnd-on" : t.cls); }, { passive: false });
  function dndEnd(e, ok) { var d = DND; if (!d || (e && e.pointerId !== d.pid)) return; DND = null; if (!d.on) return; clearInterval(d.tm); dndClear();
    if (d.g) d.g.remove(); d.it.classList.remove("lc-dnd-src"); document.documentElement.classList.remove("lc-dnd");
    /* le clic qui suit un glissé n'ouvre pas la fiche */
    var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", stop, true); setTimeout(function () { document.removeEventListener("click", stop, true); }, 50);
    var t = ok && d.t; if (!t) return; var seq = t.seq, bd = OV && OV.querySelector(".lc-body"), y = bd ? bd.scrollTop : 0, sl0 = OV && OV.querySelector(".lc-st-l"), ly = sl0 ? sl0.scrollTop : 0;
    if (t.nw) { var nm = prompt("Nom de la nouvelle séquence :", ""); if (nm == null || !String(nm).trim()) return; seq = String(nm).trim(); }
    var l = get(KL, d.id); if (!l) return; var was = l.seq || ""; saveEdit(); seqMove(d.id, seq, t.before); draw();
    try { var b = OV.querySelector(".lc-body"); if (b) b.scrollTop = y; var sl = OV.querySelector(".lc-st-l"); if (sl) sl.scrollTop = ly; } catch (x) {}
    if (was !== seq) try { toast("↕ « " + titreL(l) + " » rangée dans " + (seq || "Sans séquence")); } catch (x) {} }
  document.addEventListener("pointerup", function (e) { dndEnd(e, true); }); document.addEventListener("pointercancel", function (e) { dndEnd(e, false); });
  /* console ordinateur, section « 📝 Leçons » : l'appli s'ouvre directement sur les fiches (…/?console=lecons) */
  /* lien direct depuis l'accueil (📅 mes cours du jour) : ?ouvrir=live&cls=<classe> (appel et leçon en cours) ou ?ouvrir=lec (fiches de leçon) */
  if (/[?&]ouvrir=(live|lec|go)\b/.test(location.search) && !VUE) (function w(n) { if (window.EPSD && document.body && isT()) { var m = location.search.match(/[?&]ouvrir=(live|lec|go)/), c = location.search.match(/[?&]cls=([^&]+)/); if (c) LIVECLS = decodeURIComponent(c[1]); try { history.replaceState(null, "", location.pathname); } catch (e) {}
      /* ▶ Lancer depuis l'accueil « Aujourd'hui » (04/12/2026) : la leçon préparée du jour est lancée directement ; sinon la fenêtre de lancement */
      if (m[1] === "go" && LIVECLS) { open("live", LIVECLS); setTimeout(function () { try { var v = live(LIVECLS); if (v && v.on) return; var r = jRows(LIVECLS).filter(function (x) { return x.d === today(); })[0]; if (r) jLaunch(r, !!r.ns); else launchPop(LIVECLS); } catch (e) {} }, 400); return; }
      open(m[1]); return; } if (n < 80) setTimeout(function () { w(n + 1); }, 200); })(0);
  if (/[?&]console=lecons/.test(location.search) && !VUE) (function w(n) { if (window.EPSD && document.body) { var pm = location.search.match(/[?&]prog=([^&]+)/); if (pm) SELC = [decodeURIComponent(pm[1])]; open("lec"); if (pm) setTimeout(function () { var bx = OV && OV.querySelector("[data-apbox]"); if (bx) { autoProg(bx); bx.scrollIntoView({ block: "start" }); } }, 300); return; } if (n < 40) setTimeout(function () { w(n + 1); }, 150); })(0);
  /* ================= 🏫 Ma classe (vue d'ensemble d'une classe dans l'activité) =================
     EPSCL : vue générale (leçons faites, présence, réussite, évaluations), élèves (général et par leçon), bilans et avis
     par séquence / année / trimestre / dates, avis de bilan ou appréciations de bulletin (positives) proposés par Claude
     sans aucun nom, relus et validés (eps.avis.v1, « av| »). Ouvert depuis 📅 Séquence, ou la console (…/?console=classe&cls=). */
  var KAV = "eps.avis.v1";
  function evInit() { ["evvol", "evdan"].forEach(function (f) { try { if (typeof window[f] === "function") window[f](); } catch (e) {} }); }
  function schoolYear() { var d = new Date(), y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; return y; }
  function trim(n) { var y = schoolYear(), p = function (Y, m, j) { return Y + "-" + String(m).padStart(2, "0") + "-" + String(j).padStart(2, "0"); };
    return n === 1 ? [p(y, 9, 1), p(y, 11, 30)] : n === 2 ? [p(y, 12, 1), p(y + 1, 2, new Date(y + 1, 2, 0).getDate())] : n === 3 ? [p(y + 1, 3, 1), p(y + 1, 7, 10)] : [p(y, 8, 20), p(y + 1, 7, 10)]; }
  function dayOf(t) { var d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fr(d) { return d ? d.split("-").reverse().join("/") : ""; }
  function inst(cls) { evInit(); var I = window.EPSE_INST || []; for (var i = 0; i < I.length; i++) { try { if (typeof I[i].A.classes === "function" && (I[i].A.classes() || []).some(function (c) { return same(c.nom, cls); })) return I[i]; } catch (e) {} } return I[0] || null; }
  /* P = {kind:'seq'|'dates', seq, from, to} */
  function inP(P, day, lecId) { if (P.kind === "seq") { if (!lecId) return false; var l = get(KL, lecId); return !!l && (l.seq || "Sans séquence") === P.seq; } return (!P.from || day >= P.from) && (!P.to || day <= P.to); }
  function classData(cls, P) {
    var R = roster(cls), X = inst(cls), now = Date.now();
    var LS = lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, cls) && (P.kind !== "seq" || (l.seq || "Sans séquence") === P.seq); });
    var EVL = all(KE).filter(function (o) { return same(o.cls, cls) && (P.kind === "seq" ? inP(P, o.day, o.lec) : inP(P, o.day)); });
    var RES = all(KS).filter(function (o) { return same(o.cls, cls) && (P.kind !== "seq" ? inP(P, o.day) : true); });
    var seqIds = P.kind === "seq" ? LS.map(function (l) { return l.id; }) : null, keyOk = function (k) { if (/@auto$/.test(k)) return false; return !seqIds || seqIds.indexOf(String(k).split(":")[0]) >= 0; };
    var AP = []; try { var AV = jget("eps.appel.v1", {}); Object.keys((AV && AV.items) || {}).forEach(function (id) { var o = AV.items[id]; if (!o || o.del) return; var p = id.split("|"); if (nn(p[0]) !== nn(cls)) return; AP.push({ day: p[1], abs: o.abs || [] }); }); } catch (e) {}
    /* leçons faites : jours avec appel, évaluation de leçon ou résultats ; leçon programmée ce jour-là */
    var days = {}; AP.forEach(function (a) { days[a.day] = days[a.day] || {}; days[a.day].abs = a.abs; }); EVL.forEach(function (o) { days[o.day] = days[o.day] || {}; days[o.day].ev = o; }); RES.forEach(function (o) { if (Object.keys(o.r || {}).some(keyOk)) { days[o.day] = days[o.day] || {}; (days[o.day].res = days[o.day].res || []).push(o); } });
    LS.forEach(function (l) { (l.prog || []).forEach(function (p) { if (!same(p.c, cls) || p.at > now) return; var d = dayOf(p.at); if (P.kind !== "seq" && !inP(P, d)) return; days[d] = days[d] || {}; days[d].lec = l; }); });
    Object.keys(days).forEach(function (d) { var x = days[d]; if (!x.lec && x.ev && x.ev.lec) x.lec = get(KL, x.ev.lec); if (!x.lec && x.res) { var k = Object.keys(x.res[0].r || {}).filter(keyOk)[0]; if (k) x.lec = get(KL, String(k).split(":")[0]); }
      if (P.kind === "seq" && !(x.lec && (x.lec.seq || "Sans séquence") === P.seq)) delete days[d]; else if (P.kind !== "seq" && !inP(P, d)) delete days[d]; });
    var D = Object.keys(days).sort(), RM = all(KRM).filter(function (r) { return r.app === APP && same(r.cls, cls) && (P.kind === "seq" || inP(P, dayOf(r.at))); });
    var OB = []; try { OB = (window.EPSOB ? EPSOB._all() : []).filter(function (o) { return o.app === APP && same(o.cls, cls) && (P.kind === "seq" ? !!days[o.day] : inP(P, o.day)); }); } catch (e) {}
    var EL = R.map(function (n) { var k = ekey(n), E = null, pr = null, comm = "", ap = null, st = "";
      if (X && typeof X.A.classes === "function") try { var c = (X.A.classes() || []).filter(function (c) { return same(c.nom, cls); })[0]; E = c ? window.epsMatchNom(c.eleves, n, function (e) { var m = X.A.name(e); return (m.prenom || "") + " " + (m.nom || ""); }) : null;
        if (E) { pr = X.M.prop(E, cls); comm = (X.A.comment && X.A.comment(E)) || ""; ap = X.A.getAp && X.A.getAp(E); st = (X.A.absent && X.A.absent(E)) || ""; } } catch (e) {}
      var L = D.map(function (d) { var x = days[d], abs = (x.abs || []).some(function (a) { return ekey(a) === k; }), ev = x.ev && x.ev.el ? x.ev.el[k] : null, rs = {};
        (x.res || []).forEach(function (o) { if (o.ek !== k) return; Object.keys(o.r || {}).filter(keyOk).forEach(function (q) { rs[q] = o.r[q]; }); });
        return { d: d, lec: x.lec, abs: abs, ev: ev, rs: rs, ob: OB.filter(function (o) { return o.day === d && ekey(o.el) === k; }) }; });
      var evs = [], rv = [0, 0], nAbs = 0; L.forEach(function (x) { if (x.abs) nAbs++; if (x.ev) { var v = ["p", "s", "t"].filter(function (q) { return x.ev[q] != null; }).map(function (q) { return +x.ev[q]; }); if (v.length) evs.push(v.reduce(function (a, b) { return a + b; }, 0) / v.length); } Object.keys(x.rs).forEach(function (q) { rv[0] += x.rs[q] === 2 ? 1 : x.rs[q] === 1 ? .5 : 0; rv[1]++; }); });
      var rm = RM.filter(function (r) { return ekey(r.el) === k; });
      return { n: n, k: k, E: E, pr: pr, comm: comm, ap: ap, st: st, L: L, nAbs: nAbs, le: evs.length ? evs.reduce(function (a, b) { return a + b; }, 0) / evs.length : null, nle: evs.length, sit: rv[1] ? rv[0] / rv[1] : null, nsit: rv[1], rm: rm, ob: OB.filter(function (o) { return ekey(o.el) === k; }) }; });
    return { cls: cls, P: P, D: D, days: days, EL: EL, X: X, grid: X ? (function () { try { return X.A.grid(); } catch (e) { return null; } })() : null };
  }
  function isTerm(c) { c = String(c || ""); try { if (window.EPSD && EPSD.demo && same(c, EPSD.demo.nom)) return true; } catch (e) {} /* classe fictive : pour voir l'onglet en simulation */
    return /^\s*T(?!\d)/i.test(c) || /terminale/i.test(c); }
  function pcs(x) { return x == null ? "—" : Math.round(x * 100) + " %"; }
  function n20(x) { return x == null ? "—" : String(Math.round(x * 4) / 4).replace(".", ","); }
  /* 📈 bilan des leçons (01/12/2026, demande de l'enseignant : « des bilans sur des leçons qui ne reprennent pas les points de l'évaluation,
     uniquement qui témoignent des résultats et du progrès ») : leçon par leçon, réussite aux situations, évolution début → fin, engagement,
     présence, remédiations, observations ; jamais la note, le degré, le positionnement ni l'auto-positionnement de l'évaluation */
  function lecRates(e) { return e.L.map(function (x) { var k = Object.keys(x.rs || {}); if (!k.length) return null; return { d: x.d, r: k.reduce(function (a, q) { return a + (x.rs[q] === 2 ? 1 : x.rs[q] === 1 ? .5 : 0); }, 0) / k.length, n: k.length }; }).filter(Boolean); }
  function factsLec(D, e) { var fs = roster(D.cls).map(function (x) { return x.split(" ")[0]; }), t = ["CONSIGNE : bilan des leçons seulement. Parle uniquement des résultats obtenus pendant les leçons et des progrès. Ne mentionne aucune note, aucun degré, aucune évaluation ni aucun barème.", "Activité : " + NOM, "Période : " + perLabel(D.P)];
    var R = lecRates(e); if (R.length) { t.push("Réussite aux situations, leçon par leçon : " + R.map(function (x) { return fr(x.d) + " " + Math.round(100 * x.r) + " %"; }).join(" ; "));
      if (R.length >= 2) { var h = Math.floor(R.length / 2), m = function (a) { return a.reduce(function (s, x) { return s + x.r; }, 0) / a.length; }, a0 = m(R.slice(0, Math.max(1, h))), a1 = m(R.slice(h)), dlt = Math.round(100 * (a1 - a0)); t.push("Évolution : " + Math.round(100 * a0) + " % en début de période, " + Math.round(100 * a1) + " % en fin de période (" + (dlt > 4 ? "en progrès" : dlt < -4 ? "en baisse" : "stable") + ")"); } }
    else t.push("Aucun résultat de situation noté sur la période.");
    if (e.le != null) t.push("Engagement en leçon (participation, sérieux) : " + (e.le >= 2.5 ? "très bon" : e.le >= 1.8 ? "bon" : e.le >= 1.2 ? "correct" : "à renforcer") + " sur " + e.nle + " leçon(s)");
    t.push("Présence : " + (D.D.length - e.nAbs) + " leçon(s) sur " + D.D.length);
    if (e.rm.length) t.push("Travail en autonomie : " + e.rm.length + " situation(s) proposée(s), " + e.rm.filter(function (r) { return r.st === 3; }).length + " réussie(s)");
    if (e.ob.length) t.push("Observations du professeur pendant les leçons : " + e.ob.slice(-8).map(function (o) { var x = o.txt; fs.forEach(function (f) { if (f) x = x.replace(new RegExp("\\b" + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), "un camarade"); }); return x; }).join(" ; "));
    return t.join("\n"); }
  function factsOf(D, e) { /* faits pour Claude, sans aucun nom (prénoms des camarades remplacés) */
    var fs = roster(D.cls).map(function (x) { return x.split(" ")[0]; }), t = ["Activité : " + NOM, "Période : " + perLabel(D.P)];
    if (e.st) t.push("Statut à l'évaluation : " + e.st);
    if (e.pr && e.pr.note != null) t.push("Note proposée : " + n20(e.pr.note) + "/20");
    if (e.pr && e.pr.afl) t.push("Positionnement : " + e.pr.afl.filter(function (a) { return a.deg != null; }).map(function (a) { return a.code + " degré " + (a.deg + 1) + "/4"; }).join(" ; "));
    if (e.le != null) t.push("Évaluations de leçon (participation, sérieux, thème) : " + String(Math.round(e.le * 10) / 10).replace(".", ",") + "/3 sur " + e.nle + " leçon(s)");
    if (e.sit != null) t.push("Situations des leçons : " + pcs(e.sit) + " de réussite sur " + e.nsit + " résultat(s)");
    t.push("Présence : " + (D.D.length - e.nAbs) + " leçon(s) sur " + D.D.length);
    if (e.rm.length) t.push("Remédiation en autonomie : " + e.rm.length + " situation(s) proposée(s), " + e.rm.filter(function (r) { return r.st === 3; }).length + " réussie(s)");
    if (e.comm) t.push("Commentaire du professeur : " + e.comm);
    if (e.ap && (e.ap.r || e.ap.reussi)) t.push("L'élève dit avoir réussi : " + (e.ap.r || e.ap.reussi));
    if (e.ap && (e.ap.m || e.ap.ameliorer)) t.push("L'élève veut améliorer : " + (e.ap.m || e.ap.ameliorer));
    if (e.ob.length) t.push("Observations du professeur : " + e.ob.slice(-8).map(function (o) { var x = o.txt; fs.forEach(function (f) { if (f) x = x.replace(new RegExp("\\b" + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), "un camarade"); }); return x; }).join(" ; "));
    return t.join("\n"); }
  function perLabel(P) { return P.kind === "seq" ? "séquence « " + P.seq + " »" : P.lab || ("du " + fr(P.from) + " au " + fr(P.to)); }
  /* ================= 🧭 Pilotage de leçon, ancienne « tablette de contrôle » (commun à toutes les activités) =================
     Retour en direct sur l'activité des élèves de la classe, actualisé toutes les 8 s à partir des données partagées :
     appel, tablettes actives, résultats des situations du jour (eps.lecres), remédiation (eps.remed.v1), observations (eps.obs.v1),
     groupes du jour. Lecture seule : le pilotage reste dans 📡 Leçon en cours. */
  function ctlSeuil() { var v = 40; try { v = +(window.EPSP ? EPSP.p({ id: "ctl_seuil", sec: "Pilotage de leçon", label: "« À reprendre » quand la part de ❌ dépasse (%)", type: "number", def: 40 }) : 40); } catch (e) {} return (isFinite(v) ? v : 40) / 100; }
  /* ⚡ Repères rapides (icônes) posés depuis le pilotage de leçon : eps.ico.v1 (iq|), id = classe|jour|appli,
     {cls, day, app, el:{<clé élève>:[{i:"👕 Tenue oubliée", t}]}} ; palette réglable (paramètre ctl_icones). Lus par le référentiel (eps-ref.js). */
  var KQ = "eps.ico.v1";
  function icoList() { var d = ["👕 Tenue oubliée", "🎒 Matériel oublié", "🤝 Entraide", "💡 Initiative", "👏 Effort remarquable", "🔔 Rappel au calme"]; try { var v = window.EPSP ? EPSP.p({ id: "ctl_icones", sec: "Pilotage de leçon", label: "Repères rapides : une icône puis son intitulé, un par ligne", type: "list", def: d }) : d; return (v || d).map(function (x) { return String(x).trim(); }).filter(Boolean); } catch (e) { return d; } }
  function icoRec(cls, day) { var id = nn(cls) + "|" + day + "|" + APP, r = get(KQ, id); if (!r || typeof r.el !== "object" || !r.el) r = { id: id, cls: cls, day: day, app: APP, el: {} }; return r; }
  function icoOf(cls, n, day) { var x = icoRec(cls, day || today()).el[ekey(n)]; return Array.isArray(x) ? x : []; }
  function icoEmo(l) { return String(l || "").trim().split(/\s+/)[0] || "•"; }
  function icoPop(cls, n, after) { var old = document.getElementById("lc-ico"); if (old) old.remove(); var m = document.createElement("div"); m.id = "lc-ico"; m.style.cssText = "position:fixed;inset:0;z-index:2147483200;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
    function shut() { m.remove(); if (after) after(); }
    function draw() { var L = icoList(), T = icoOf(cls, n);
      m.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Repères rapides" style="background:#fff;border-radius:16px;padding:16px 18px;max-width:560px;width:100%;max-height:90vh;overflow:auto"><h2 style="margin:0 0 4px;font:800 20px system-ui">⚡ ' + esc(n) + '</h2><p class="lc-mut" style="margin:0 0 10px">Un appui = un repère daté d\'aujourd\'hui.</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">' + L.map(function (l, i) { return '<button type="button" data-i="' + i + '" style="min-height:64px;border-radius:14px;border:1.5px solid #E6E1D6;background:#FBFAF7;font:700 15px system-ui;padding:6px 8px"><span style="font-size:24px;display:block">' + esc(icoEmo(l)) + "</span>" + esc(l.replace(icoEmo(l), "").trim()) + "</button>"; }).join("") + "</div>" +
        '<p style="font:800 14px system-ui;margin:14px 0 6px">Aujourd\'hui</p>' + (T.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + T.map(function (x, j) { return '<button type="button" data-rm="' + j + '" aria-label="Retirer ' + esc(x.i) + '" style="min-height:40px;border-radius:999px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui;padding:0 12px">' + esc(x.i) + " ✕</button>"; }).join("") + "</div>" : '<p class="lc-mut" style="margin:0">Aucun repère.</p>') +
        '<div class="lc-row" style="margin-top:14px"><button type="button" class="lc-b" data-undo' + (T.length ? "" : " disabled") + '>↩ Annuler le dernier</button><span style="flex:1"></span><button type="button" class="lc-b p" data-x>✕ Fermer</button></div></div>';
      m.querySelector("[data-x]").onclick = shut;
      m.querySelectorAll("[data-i]").forEach(function (b) { b.onclick = function () { var r = icoRec(cls, today()), k = ekey(n); (r.el[k] = Array.isArray(r.el[k]) ? r.el[k] : []).push({ i: L[+b.dataset.i], t: Date.now() }); put(KQ, r); draw(); }; });
      var del1 = function (j) { var r = icoRec(cls, today()), k = ekey(n); if (Array.isArray(r.el[k])) { r.el[k].splice(j, 1); put(KQ, r); } draw(); };
      m.querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { del1(+b.dataset.rm); }; }); m.querySelector("[data-undo]").onclick = function () { del1(T.length - 1); }; }
    m.addEventListener("click", function (e) { if (e.target === m) shut(); }); document.body.appendChild(m); draw(); }
  /* nom d'un groupe du jour : celui de sa zone quand les groupes viennent du 🗺 plan de terrain (v.grp.nm), sinon « Groupe n » */
  function gNom(v, i) { var n = v && v.grp && Array.isArray(v.grp.nm) ? v.grp.nm[i] : ""; return n ? String(n) : "Groupe " + (i + 1); }
  function ctlNum(id, label, def) { var v = def; try { v = +(window.EPSP ? EPSP.p({ id: id, sec: "Pilotage de leçon", label: label, type: "number", def: def }) : def); } catch (e) {} return isFinite(v) && v >= 0 ? v : def; }
  /* 🧭 Pilotage de leçon (ancienne « tablette de contrôle », renommée et triée le 27/11/2026). Trois étages, toujours dans cet ordre :
     1 · ce qui demande l'enseignant : ✋ appels des élèves (EPSD.appels, eps-home.js) et alertes de sécurité de l'appli ;
     2 · la classe : une carte par élève, UNE ligne, couleur = état (🆘 en échec, ⏳ inactif, ✅ en réussite, en cours, absent), filtres ;
     3 · le détail d'un élève dans une petite fenêtre (ctlDet), jamais sur la carte. Les chiffres d'ensemble sont repliés (📊).
     Une appli dit qui est en échec avec window.epsCtlAlerts(classe) → [{n:"nom de l'élève", niv:"echec"|"secu"|"ok"|"", t:"ligne courte",
     d:["lignes de détail"], at: date (ms) de sa dernière action}] ; sans cela : ❌ des situations (ctl_echec_n) et inactivité (ctl_inactif_min). */
  var CTL_F = "tous", CTL_VUE = false, CTL_XA = true;
  var CTL_ST = { echec: ["🆘", "En échec", "#B4232B", "#FDECEC"], inactif: ["⏳", "Inactifs", "#B45F06", "#FFF4DC"], cours: ["🏃", "En cours", "#6A6F78", "#fff"], ok: ["✅", "En réussite", "#1D6B3A", "#E3F4E8"], abs: ["🚫", "Absents", "#6A6F78", "#F5F3EE"] };
  function ctlDet(cls, e, SL, after) { var old = document.getElementById("lc-det"); if (old) old.remove(); var m = document.createElement("div"); m.id = "lc-det"; m.style.cssText = "position:fixed;inset:0;z-index:2147483200;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
    var S = CTL_ST[e.st], L = [];
    if (e.x && e.x.t) L.push("<b>" + esc(e.x.t) + "</b>"); (e.x && Array.isArray(e.x.d) ? e.x.d : []).forEach(function (t) { L.push(esc(t)); });
    if (SL.length) SL.forEach(function (s) { var x = e.r[s.k]; L.push((x == null ? "·" : RES_I[x]) + " " + esc(s.t)); }); else if (e.ks.length) L.push(e.ks.map(function (q) { return RES_I[e.r[q]]; }).join(" "));
    if (e.au) L.push("🎯 " + e.au + " résultat" + (e.au > 1 ? "s" : "") + " en autonomie");
    e.rm.forEach(function (r) { L.push("🎯 " + esc(r.tag || "remédiation") + " (" + REC_ST[r.st || 0] + ")"); });
    e.ob.slice(-3).forEach(function (x) { L.push("👁 " + esc(x.txt)); });
    if (e.ic.length) L.push(e.ic.map(function (x) { return esc(x.i); }).join(" · "));
    m.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Détail de l\'élève" style="background:#fff;border-radius:16px;padding:16px 18px;max-width:520px;width:100%;max-height:90vh;overflow:auto"><h2 style="margin:0 0 6px;font:800 20px system-ui">' + esc(e.n) + ' <span class="lc-tag" style="background:' + S[3] + ";color:" + S[2] + ';border:1px solid ' + S[2] + '">' + S[0] + " " + esc(e.st === "abs" ? "Absent" : S[1].replace(/s$/, "")) + "</span></h2>" +
      (e.call ? '<p style="background:#FDECEC;border-radius:10px;padding:8px;margin:0 0 8px;font-weight:700">✋ ' + esc(e.call.motif) + "</p>" : "") +
      (L.length ? L.map(function (t) { return '<p style="margin:4px 0;font-size:15px">' + t + "</p>"; }).join("") : '<p class="lc-mut" style="margin:0">Rien de noté aujourd\'hui.</p>') +
      '<div class="lc-row" style="margin-top:14px">' + (e.st === "abs" ? "" : '<button type="button" class="lc-b" data-ico>⚡ Repères rapides</button>') + '<span style="flex:1"></span><button type="button" class="lc-b p" data-x>✕ Fermer</button></div></div>';
    function shut() { m.remove(); if (after) after(); }
    m.querySelector("[data-x]").onclick = shut; var bi = m.querySelector("[data-ico]"); if (bi) bi.onclick = function () { m.remove(); icoPop(cls, e.n, after); };
    m.addEventListener("click", function (ev) { if (ev.target === m) shut(); }); document.body.appendChild(m); }
  /* ⏱ Chrono d'un élève sur sa carte (demande de l'enseignant, 27/11/2026, Cross-training : le timer du WOD sous le nom, avec ce que fait l'élève).
     Une appli le donne dans epsCtlAlerts : tm = {e: ms écoulées à l'envoi, at: heure de l'envoi, s: durée en s (0 = libre), up: 1 chrono montant,
     run: 1 s'il tourne, lab: étiquette (Travail, Repos…), col: couleur}. La carte garde alors le nom, le chrono, puis la ligne t sur 2 lignes au plus.
     Le chrono avance à la seconde entre deux relevés (ctlTmTick), sans redessiner la fenêtre. */
  function ctlTmTxt(tm, now) { var e = ((+tm.e || 0) + (tm.run ? Math.max(0, now - (+tm.at || now)) : 0)) / 1000, s = tm.up || !tm.s ? e : Math.max(0, Math.ceil(tm.s - e)); s = Math.max(0, Math.floor(s));
    return (s >= 3600 ? Math.floor(s / 3600) + ":" + ("0" + Math.floor(s % 3600 / 60)).slice(-2) : Math.floor(s / 60)) + ":" + ("0" + s % 60).slice(-2); }
  function ctlTm(tm) { var c = /^#[0-9a-f]{3,8}$/i.test(tm.col || "") ? tm.col : "#14171C";
    return '<span style="display:flex;align-items:center;gap:6px;margin:3px 0 2px"><span data-tm="' + esc(JSON.stringify({ e: +tm.e || 0, at: +tm.at || 0, s: +tm.s || 0, up: tm.up ? 1 : 0, run: tm.run ? 1 : 0 })) + '" style="font:800 22px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.5px;color:#14171C">' + ctlTmTxt(tm, Date.now()) + '</span><span style="font:800 11px system-ui;text-transform:uppercase;color:#fff;background:' + c + ';border-radius:999px;padding:2px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60%">' + esc(tm.lab || "") + "</span></span>"; }
  function ctlTmTick(ov) { var now = Date.now(); [].forEach.call(ov.querySelectorAll("[data-tm]"), function (n) { try { var t = ctlTmTxt(JSON.parse(n.getAttribute("data-tm")), now); if (n.textContent !== t) n.textContent = t; } catch (e) {} }); }
  function ctlOpen(o) { css(); o = o || {};
    var C = classes(), lv = all(KV).filter(function (v) { return v.on; })[0], cls = o.cls || (lv && lv.cls) || (cur() && cur().nom) || edtClass() || C[0] || "", T = null;
    var ov = document.getElementById("lc-ctl"); if (!ov) { ov = document.createElement("div"); ov.id = "lc-ctl"; ov.className = "lc-ov"; document.body.appendChild(ov); } ov.style.display = "flex"; ov.style.zIndex = "2147483100";
    if (o.dock) { try { inl(ov, "📡 Suivi"); } catch (e) {} }
    ov._hh = null; if (ov._t) clearInterval(ov._t); if (ov._h) { window.removeEventListener("eps-appels", ov._h); window.removeEventListener("eps-live", ov._h); }
    function close() { if (ov._inlOff) ov._inlOff(); ov.style.display = "none"; clearInterval(T); window.removeEventListener("eps-appels", ov._h); window.removeEventListener("eps-live", ov._h); }
    function draw() { if (ov.style.display === "none") { clearInterval(T); return; }
      var R = roster(cls), d = today(), v = live(cls), lec = v && v.on ? lecOf(v) : null, SL = lec ? sitList(lec) : [], now = Date.now(), on = !!(v && v.on);
      var res = {}, lastU = {}; all(KS).filter(function (x) { return same(x.cls, cls) && x.day === d; }).forEach(function (x) { res[x.ek] = Object.assign(res[x.ek] || {}, x.r || {}); lastU[x.ek] = Math.max(lastU[x.ek] || 0, x.u || 0); });
      var obs = []; try { var OV = jget("eps.obs.v1", {}); Object.keys((OV && OV.items) || {}).forEach(function (k) { var x = OV.items[k]; if (x && !x.del && same(x.cls, cls) && x.day === d && (!x.app || x.app === APP)) obs.push(x); }); } catch (e) {}
      var tabs = []; try { tabs = (EPSD.tabList(APP) || []).filter(function (t) { return Date.now() - t.at < 5 * 6e4; }); } catch (e) {}
      /* ce que l'appli sait de chaque élève : rattaché à la liste par le nom entier, sinon par un prénom porté par un seul élève */
      var XL = []; try { if (typeof window.epsCtlAlerts === "function") XL = window.epsCtlAlerts(cls) || []; } catch (e) { XL = []; } if (!Array.isArray(XL)) XL = [];
      var RK = R.map(function (n) { return ekey(n); }), XM = {}; XL.forEach(function (a) { if (!a || !a.n) return; var k = ekey(a.n), w = k.split(" "); if (RK.indexOf(k) >= 0) { XM[k] = a; return; }
        var c = RK.filter(function (r) { var t = r.split(" "); return w.length && w.every(function (x) { return t.indexOf(x) >= 0; }); }); if (c.length === 1 && !XM[c[0]]) XM[c[0]] = a; });
      var CA = []; try { CA = (window.EPSD && EPSD.appels ? EPSD.appels.list(APP) : []); } catch (e) {} var CK = {}; CA.forEach(function (c) { (c.who || []).forEach(function (n) { if (!c.cls || same(c.cls, cls)) CK[ekey(n)] = c; }); });
      var nE = ctlNum("ctl_echec_n", "« En échec » à partir de combien de ❌ dans la leçon", 2), nI = ctlNum("ctl_inactif_min", "« Inactif » après combien de minutes sans rien noter (0 = jamais)", 10), suivi = XL.length || Object.keys(res).length;
      var EL = R.map(function (n) { var k = ekey(n), r = res[k] || {}, ks = Object.keys(r).filter(function (q) { return !/@auto$/.test(q); }), au = Object.keys(r).filter(function (q) { return /@auto$/.test(q); });
        var ok = ks.filter(function (q) { return r[q] === 2; }).length, ko = ks.filter(function (q) { return r[q] === 0; }).length, rm = recsOf(cls, n).filter(function (x) { return (x.st || 0) < 3; }), x = XM[k] || null, abs = isAbs(cls, n), disp = false;
        try { disp = !!(window.EPSD && EPSD.appel && EPSD.appel.dispense(cls, n)); } catch (e) {}
        var last = Math.max(lastU[k] || 0, (x && +x.at) || 0, (v && v.st) || 0), st = abs ? "abs" : (x && (x.niv === "echec" || x.niv === "secu")) || (nE > 0 && ko >= nE && ko > ok) ? "echec" : on && !(v && v.ns) && nI > 0 && suivi && !disp && now - last > nI * 6e4 ? "inactif" : (x && x.niv === "ok") || ok ? "ok" : "cours";
        var li = st === "abs" ? "absent" : st === "inactif" ? "Rien depuis " + Math.round((now - last) / 6e4) + " min" : x && x.t ? x.t : st === "echec" ? ko + " ❌ aujourd'hui" : SL.length && ks.length ? SL.map(function (s) { var y = r[s.k]; return y == null ? "·" : RES_I[y]; }).join(" ") : ks.length ? ks.map(function (q) { return RES_I[r[q]]; }).join(" ") : disp ? "🩹 dispensé" : "Pas encore de retour";
        return { n: n, k: k, abs: abs, r: r, ks: ks, ok: ok, ko: ko, au: au.length, rm: rm, x: x, st: st, li: li, call: CK[k] || null, ic: icoOf(cls, n, d), ob: obs.filter(function (y) { return ekey(y.el) === k; }) }; });
      var pres = EL.filter(function (e) { return !e.abs; }), act = pres.filter(function (e) { return e.ks.length || e.au; }), ORD = ["echec", "inactif", "cours", "ok", "abs"], NB = {}; ORD.forEach(function (s) { NB[s] = EL.filter(function (e) { return e.st === s; }).length; });
      if (CTL_F !== "tous" && !NB[CTL_F]) CTL_F = "tous";
      var grpOf = function (n) { var g = v && v.grp && v.grp.g; if (!g) return ""; for (var i = 0; i < g.length; i++) if (g[i].some(function (m) { return ekey(m) === ekey(n); })) return gNom(v, i); return ""; };
      var h = '<div class="lc-top"><b>🧭 Pilotage de leçon · ' + esc(NOM) + '</b><span style="flex:1"></span><button type="button" class="x" data-x>✕ Fermer</button></div><div class="lc-body"><div class="lc-in" style="max-width:1400px">' +
        (on && !phOwn() ? "" : '<div class="lc-row"><b>Classe</b>' + clsPick(C, cls, on).replace("data-cls", "data-c") +
        (on ? '<span class="lc-tag ok">● ' + esc(lec ? titreL(lec) : "leçon sans fiche") + (v.part ? " · " + esc({ ech: "échauffement", rem: "remise en action", bilan: "bilan" }[v.part] || "situation " + (+String(v.part).slice(1) + 1)) : "") + " · " + Math.max(1, Math.round((now - v.st) / 6e4)) + " min</span>" : '<span class="lc-tag">Pas de leçon lancée</span>') +
        '<span style="flex:1"></span><button type="button" class="lc-b s" data-live>🙋 Appel · groupes · messages</button><button type="button" class="lc-b" data-sig>📣 Message à tous</button><button type="button" class="lc-b" data-plan>📋 Planche</button><button type="button" class="lc-b" data-terr>🗺 Plan</button></div>') + liveBar(cls); /* 05/12/2026 : leçon lancée → barre de leçon + onglets seulement (Appel, Messages, Planche, Plan sont dans les onglets) */
      /* 1 · appels et sécurité */
      var SEC = EL.filter(function (e) { return e.x && e.x.niv === "secu" && !e.abs; });
      h += '<h3 style="margin-bottom:6px">✋ Appels' + (CA.length ? " (" + CA.length + ")" : "") + "</h3>" + (CA.length || SEC.length ? CA.map(function (c) { var lieu = c.lieu || ((c.who || [])[0] ? grpOf(c.who[0]) : "") || "", qui = (c.who && c.who.length ? c.who.join(", ") : c.eq || c.tab || (c.cls ? "Une tablette · " + c.cls : "Une tablette")), mn = Math.max(0, Math.round((now - c.at) / 6e4));
          return '<div class="lc-row" style="margin:4px 0;background:#fff;border:1.5px solid ' + (c.st ? "#1E8449" : "#B4232B") + ';border-radius:12px;padding:8px 10px"><div style="flex:1;min-width:0"><b>' + esc(qui) + (lieu ? " · " + esc(lieu) : "") + '</b><div class="lc-mut" style="margin:0">' + esc(c.motif) + " · " + (mn ? mn + " min" : "à l'instant") + (c.cls && !same(c.cls, cls) ? " · " + esc(c.cls) : "") + (c.st ? " · pris en charge" : "") + '</div></div><button type="button" class="lc-b' + (c.st ? "" : " p") + '" data-call="' + esc(c.id) + '" data-st="' + (c.st ? 2 : 1) + '">' + (c.st ? "✓ Fait" : "J'y vais") + "</button></div>"; }).join("") +
        SEC.map(function (e) { return '<div class="lc-row" style="margin:4px 0;background:#FDECEC;border:1.5px solid #B4232B;border-radius:12px;padding:8px 10px"><b>🛡 ' + esc(e.n) + "</b><span>" + esc(e.x.t || "sécurité à vérifier") + "</span></div>"; }).join("") : '<p class="lc-mut" style="margin:0">Aucun appel en cours.</p>');
      /* 2 · la classe, filtrée */
      h += '<h3 style="margin-bottom:6px">👥 La classe</h3><div class="lc-row" style="gap:6px">' + [["tous", "", "Tous", "#14171C", "#fff", EL.length]].concat(ORD.map(function (s) { return [s].concat(CTL_ST[s]).concat([NB[s]]); })).filter(function (f) { return f[0] === "tous" || f[5]; }).map(function (f) { var sel = CTL_F === f[0];
          return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + sel + '" style="min-height:40px;border-radius:999px;padding:0 14px;font:800 14px system-ui;border:1.5px solid ' + f[3] + ";background:" + (sel ? f[3] : f[4]) + ";color:" + (sel ? "#fff" : f[3]) + '">' + (f[1] ? f[1] + " " : "") + f[2] + " " + f[5] + "</button>"; }).join("") + "</div>";
      var SH = EL.filter(function (e) { return CTL_F === "tous" || e.st === CTL_F; }).sort(function (a, b) { return ORD.indexOf(a.st) - ORD.indexOf(b.st); });
      h += EL.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(' + (EL.some(function (e) { return e.x && e.x.tm; }) ? 210 : 170) + 'px,1fr));gap:8px;margin-top:8px">' + SH.map(function (e) { var S = CTL_ST[e.st], tm = e.x && e.x.tm && e.x.t === e.li ? e.x.tm : null;
          return '<button type="button" data-el="' + esc(e.k) + '" style="text-align:left;background:' + S[3] + ";border:1.5px solid " + (e.st === "cours" ? "#E6E1D6" : S[2]) + ";border-radius:12px;padding:8px 10px;min-height:58px;font:inherit;color:#14171C" + (e.abs ? ";opacity:.6" : "") + '"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (e.call ? "✋ " : "") + esc(e.n) + (e.ic.length ? " " + e.ic.map(function (x) { return esc(icoEmo(x.i)); }).join("") : "") + "</b>" + (tm ? ctlTm(tm) : "") + '<span style="display:block;font-size:13px;color:' + (e.st === "cours" ? "#6A6F78" : S[2]) + ";overflow:hidden;" + (tm ? "display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25" : "text-overflow:ellipsis;white-space:nowrap") + '">' + esc(e.li) + "</span></button>"; }).join("") + "</div>" : '<p class="lc-mut">Pas de liste d\'élèves pour cette classe.</p>';
      /* suivi propre à l'appli : window.epsCtlApp = {label, html(classe), open(classe)} (Step : groupes, blocs, fréquence cardiaque) ; déplié, repliable */
      var XA = window.epsCtlApp; if (XA && typeof XA.html === "function") { try { var xh = XA.html(cls); h += '<details data-xad style="margin-top:14px"' + (CTL_XA ? " open" : "") + '><summary style="font:800 16px system-ui;min-height:40px;cursor:pointer">' + esc(XA.label || NOM) + '</summary><div class="lc-row" style="margin:4px 0"><button type="button" class="lc-b s" data-xa>Ouvrir en grand</button></div>' + xh + "</details>"; } catch (e) {} }
      /* les chiffres d'ensemble, repliés */
      h += '<details data-vue style="margin-top:14px"' + (CTL_VUE ? " open" : "") + '><summary style="font:800 16px system-ui;min-height:40px;cursor:pointer">📊 Vue d\'ensemble de la leçon</summary>' +
        '<div class="lc-kpi">' + [["🙋", pres.length + "/" + EL.length, "présents"], ["📱", tabs.length, "tablette" + (tabs.length > 1 ? "s" : "") + " active" + (tabs.length > 1 ? "s" : "") + " (5 min)"], ["🏃", act.length + "/" + pres.length, "élèves avec un résultat aujourd'hui"],
          ["✅", EL.reduce(function (a, e) { return a + e.ok; }, 0), "situations réussies"], ["❌", EL.reduce(function (a, e) { return a + e.ko; }, 0), "pas encore réussies"], ["🎯", EL.reduce(function (a, e) { return a + e.rm.length; }, 0), "remédiations en cours"], ["👁", obs.length, "observations du jour"]].map(function (k) { return "<div><i>" + k[0] + "</i><b>" + k[1] + "</b><span>" + k[2] + "</span></div>"; }).join("") + "</div>";
      if (SL.length) h += "<h3>🏃 Situations de la leçon</h3>" + '<div class="lc-kpi">' + SL.map(function (s) { var c = [0, 0, 0]; EL.forEach(function (e) { var x = e.r[s.k]; if (x != null) c[x]++; }); var n = c[0] + c[1] + c[2];
          return '<div style="' + (n && c[0] / n > ctlSeuil() ? "border-color:#C0392B" : "") + '"><b style="font-size:15px">' + esc(s.t) + "</b><span>✅ " + c[2] + " · 🟠 " + c[1] + " · ❌ " + c[0] + (n ? "" : " · aucun retour") + (n && c[0] / n > ctlSeuil() ? ' · <b style="color:#C0392B">à reprendre</b>' : "") + "</span></div>"; }).join("") + "</div>";
      if (v && v.grp && v.grp.g && v.grp.g.length) h += "<h3>🧩 Groupes du jour</h3>" + v.grp.g.map(function (g, i) { return '<div class="lc-row" style="margin:3px 0"><b style="min-width:86px">' + esc(gNom(v, i)) + "</b><span>" + g.map(function (n) { var e = EL.filter(function (x) { return x.n === n; })[0]; return esc(n) + (e ? " " + (e.st === "echec" ? "🆘" : e.ok ? "✅" : e.ko ? "❌" : e.ks.length ? "🟠" : "") : ""); }).join(", ") + "</span></div>"; }).join("");
      h += (tabs.length ? "<h3>📱 Tablettes actives</h3>" + tabs.map(function (t) { return '<div class="lc-mut">' + esc(t.nom || t.id || "tablette") + " · " + new Date(t.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + (t.mode ? " · " + esc(t.mode) : "") + "</div>"; }).join("") : "") + "</details>" +
        '<p class="lc-mut" style="margin-top:10px">Actualisé à <span data-ctlts></span></p>';
      /* 30/11/2026 : la fenêtre était reconstruite toutes les 8 s même sans changement (écran qui clignote) : seule l'heure est mise à jour */
      var hts = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }), tsE = ov.querySelector("[data-ctlts]");
      if (h === ov._hh && tsE) { tsE.textContent = hts; return; } ov._hh = h; /* ov._h = écouteur d'événements, pas le cache (bug : 2e ouverture du pilotage) */
      var sy = ov.querySelector(".lc-body"), top = sy ? sy.scrollTop : 0; ov.innerHTML = h + "</div></div>"; try { ov.querySelector("[data-ctlts]").textContent = hts; } catch (e) {} var sy2 = ov.querySelector(".lc-body"); if (sy2) sy2.scrollTop = top;
      ov.querySelector("[data-x]").onclick = close; var cse = ov.querySelector("[data-c]"); if (cse) cse.onchange = function () { cls = this.value; CTL_F = "tous"; CLS_ALL = 0; draw(); };
      var csa = ov.querySelector("[data-clsall]"); if (csa) csa.onclick = function () { CLS_ALL = 1; draw(); };
      if (ov.querySelector("[data-live]")) ov.querySelector("[data-live]").onclick = function () { close(); LIVECLS = cls; open("live"); };
      if (ov.querySelector("[data-sig]")) ov.querySelector("[data-sig]").onclick = function () { try { EPSD.signal(); } catch (e) {} };
      if (ov.querySelector("[data-plan]")) ov.querySelector("[data-plan]").onclick = function () { if (window.EPSD && EPSD.planche) EPSD.planche({ cls: cls }); };
      if (ov.querySelector("[data-terr]")) ov.querySelector("[data-terr]").onclick = function () { terrOpen(cls); };
      ov.querySelector("[data-vue]").ontoggle = function () { CTL_VUE = this.open; };
      var xd = ov.querySelector("[data-xad]"); if (xd) xd.ontoggle = function () { CTL_XA = this.open; };
      ov.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { CTL_F = b.dataset.f; draw(); }; });
      ov.querySelectorAll("[data-call]").forEach(function (b) { b.onclick = function () { try { EPSD.appels[b.dataset.st === "2" ? "done" : "take"](b.dataset.call); } catch (e) {} draw(); }; });
      ov.querySelectorAll("[data-el]").forEach(function (b) { b.onclick = function () { var e = EL.filter(function (x) { return x.k === b.dataset.el; })[0]; if (!e) return;
        /* écran propre à l'appli pour cet élève (Cross-training : miroir de son timer) ; elle reçoit de quoi ouvrir la fiche commune */
        if (e.x && typeof e.x.open === "function" && e.x.t === e.li) { try { e.x.open(function () { ctlDet(cls, e, SL, draw); }); return; } catch (er) {} } ctlDet(cls, e, SL, draw); }; });
      var xb = ov.querySelector("[data-xa]"); if (xb) xb.onclick = function () { close(); try { window.epsCtlApp.open(cls); } catch (e) {} };  ctlTmTick(ov); }
    /* ⚡ 05/12/2026 : script à jour → résultats des élèves et retours des groupes relevés toutes les 3 s (relevé général toutes les 8 s) */
    var ctlN = 0; draw(); T = ov._t = setInterval(function () { var fs = window.EPSD && EPSD.fast && EPSD.fast(); ctlN++; if (!fs && ctlN % 3) return;
      try { if (window.EPSD && EPSD.syncSoon && (!fs || ctlN % 3 === 0)) EPSD.syncSoon(); } catch (e) {}
      if (fs && window.EPSD && EPSD.syncOne) { try { Promise.all([EPSD.syncOne(KS), EPSD.syncOne(KGV)]).then(function () { try { draw(); } catch (e) {} }, function () {}); } catch (e) {} }
      draw(); }, 2700);
    if (ov._tm) clearInterval(ov._tm); ov._tm = setInterval(function () { if (ov.style.display === "none") { clearInterval(ov._tm); return; } ctlTmTick(ov); }, 500);
    ov._h = function () { try { draw(); } catch (e) {} }; window.addEventListener("eps-appels", ov._h); window.addEventListener("eps-live", ov._h);
  }
  /* 🗺 Plan de terrain (eps-groupes.js `EPSGR.terrain`) : groupes du jour posés sur les installations, déplacés au doigt, envoyés aux tablettes */
  function terrOpen(cls) { if (!window.EPSGR || !EPSGR.terrain) { alert("Module en cours de chargement : réessaie dans un instant."); return; } EPSGR.terrain({ dir: APP, cls: cls || (cur() && cur().nom) || edtClass() || classes()[0] || "" }); }
  /* ================= 🧪 Modalités d'évaluation personnalisées + 🧮 notes (leçon, séquence, évaluation) =================
     eps.evmod.<appli>.v1 (synchronisé « em.<appli>| ») :
       modalité {id:"m<uid>", k:"mod", nom, cls:[classes, vide = toutes], total (20), crit:[{id, t, afl, ty:"deg"|"pts"|"ok"|"perf", max, w, best, worst, unit}]}
       résultats {id:"r|<modalité>|<classe>", k:"res", mod, cls, el:{<clé élève>:{<critère>: valeur}}}
     Note d'un critère (0 à 1) : degré 1 à 4 (demi-degrés possibles) → (d − 0,5) / 4 ; points → v / max ; réussi → 0 ou 1 ;
     performance → place entre « moins bonne » et « meilleure » ; note = Σ poids × part / Σ poids × total. Tout est réglable. */
  var KM = "eps.evmod." + APP + ".v1";
  function prm(id, label, def, type) { try { return window.EPSP ? EPSP.p({ id: id, sec: "Notes et évaluation", label: label, type: type || "number", def: def }) : def; } catch (e) { return def; } }
  function noteCfg() { var th = prm("note_seuils", "Seuils des degrés en % (degré 2, 3, 4)", ["25", "50", "75"], "list").map(Number);
    return { jourSit: +prm("note_jour_sit", "Note d'une leçon : part des résultats aux situations (%), le reste = évaluation de leçon", 70), seqLec: +prm("note_seq_lec", "Note de séquence : part de la moyenne des leçons (%), le reste = évaluations", 50), th: th.length === 3 && th.every(isFinite) ? th : [25, 50, 75] }; }
  function degOf(sc) { var t = noteCfg().th; return sc * 100 < t[0] ? 0 : sc * 100 < t[1] ? 1 : sc * 100 < t[2] ? 2 : 3; }
  var CTY = { deg: "Degré 1 à 4", pts: "Points", ok: "Réussi / pas encore", perf: "Performance (chrono, distance…)" };
  function modPart(c, v) { if (v == null || v === "") return null; v = +v; if (!isFinite(v)) return null;
    if (c.ty === "deg") return Math.max(0, Math.min(1, (v - .5) / 4)); if (c.ty === "pts") return c.max > 0 ? Math.max(0, Math.min(1, v / c.max)) : null; if (c.ty === "ok") return v ? 1 : 0;
    if (c.ty === "perf") { var b = +c.best, w = +c.worst; if (!isFinite(b) || !isFinite(w) || b === w) return null; return Math.max(0, Math.min(1, (v - w) / (b - w))); } return null; }
  function modNote(m, r) { var sw = 0, s = 0, n = 0; (m.crit || []).forEach(function (c) { var p = modPart(c, r && r[c.id]), w = +c.w || 1; if (p == null) return; s += w * p; sw += w; n++; });
    return n ? { sc: s / sw, note: Math.round(s / sw * (+m.total || 20) * 4) / 4, n: n } : null; }
  function mods(cls) { return all(KM).filter(function (x) { return x.k === "mod" && (!cls || !(x.cls || []).length || (x.cls || []).some(function (c) { return same(c, cls); })); }); }
  function modRes(m, cls) { return get(KM, "r|" + m.id + "|" + nn(cls)) || { id: "r|" + m.id + "|" + nn(cls), k: "res", mod: m.id, cls: cls, el: {} }; }
  function modTpl(kind) { var c = function (t, afl, ty, w, max) { return { id: uid(), t: t, afl: afl || "", ty: ty, w: w || 1, max: max || "" }; };
    if (kind === "ccf") return { nom: "Épreuve type CCF", total: 20, crit: [c("AFL1 : motricité / performance", "AFL1", "deg", 12), c("AFL2 : s'entraîner, s'engager", "AFL2", "deg", 4), c("AFL3 : rôles, coopération", "AFL3", "deg", 4)] };
    if (kind === "perf") return { nom: "Performance chronométrée", total: 20, crit: [Object.assign(c("Temps réalisé", "AFL1", "perf", 12), { best: "", worst: "", unit: "s" }), c("Respect de la technique", "AFL1", "deg", 4), c("Gestion de l'effort / échauffement", "AFL2", "deg", 4)] };
    return { nom: "Nouvelle modalité", total: 20, crit: [c("Critère 1", "", "deg", 1)] }; }
  /* Ouvre une fenêtre .lc-ov DANS la page quand l'espace enseignant est affiché (demande du 27/11/2026 : les modalités s'ouvrent simplement, pas dans une fenêtre) :
     posée sous la barre d'actions, onglets visibles ; un appui sur un onglet ou une autre action la referme. Sans espace enseignant (console, autre écran) : plein écran comme avant.
     Renvoie { on, close } ; `close` est à appeler par le bouton ✕ Fermer. */
  function inl(ov, label) {
    var bar = document.querySelector(".epst-acts"), on = !!(bar && bar.offsetParent && document.documentElement.classList.contains("epst-on"));
    ov.classList.toggle("lc-inl", on); if (ov._inlOff) ov._inlOff();
    if (!on) { ov.style.top = ""; ov.style.zIndex = "2147483100"; return { on: false, close: function () { ov.style.display = "none"; } }; }
    try { window.scrollTo(0, 0); } catch (e) {}
    var btn = function () { return [].filter.call(bar.querySelectorAll(".epst-tb>button"), function (b) { return b.title === label; })[0]; };
    function fit() { if (ov.style.display === "none") return; var r = bar.getBoundingClientRect(), nv = document.querySelector(".epst-nav"), nb = nv ? nv.getBoundingClientRect().bottom : 0; ov.style.top = Math.max(0, Math.round(Math.max(nb, r.bottom + 6))) + "px"; var b = btn(); if (b) b.classList.add("lc-act"); }
    function out(e) { var t = e.target; if (t && t.closest && t.closest(".epst-nav button,.epst-tb button,.epst-mn button")) close(); }
    function close() { ov.style.display = "none"; ov.classList.remove("lc-inl"); ov.style.top = ""; clearInterval(iv); removeEventListener("resize", fit); removeEventListener("scroll", fit, true); document.removeEventListener("click", out, true); var b = btn(); if (b) b.classList.remove("lc-act"); ov._inlOff = null; }
    ov.style.zIndex = "60"; var iv = setInterval(fit, 500); addEventListener("resize", fit); addEventListener("scroll", fit, true); document.addEventListener("click", out, true); ov._inlOff = close; ov.style.display = "flex"; fit();
    return { on: true, close: close };
  }
  function modOpen(o) { css(); o = o || {}; var C = classes(), cls = o.cls || (cur() && cur().nom) || edtClass() || C[0] || "", ED = null, EV = null;
    var ov = document.getElementById("lc-em"); if (!ov) { ov = document.createElement("div"); ov.id = "lc-em"; ov.className = "lc-ov"; document.body.appendChild(ov); } ov.style.display = "flex"; var INL = inl(ov, "Modalités d'évaluation");
    var top = function (t) { return '<div class="lc-top"><b>🧪 ' + t + " · " + esc(NOM) + '</b><span style="flex:1"></span>' + (ED || EV ? '<button type="button" class="x" data-bk>← Retour</button>' : "") + '<button type="button" class="x" data-x>✕ Fermer</button></div><div class="lc-body"><div class="lc-in" style="max-width:1300px">'; };
    function draw() { if (ED) return edit(); if (EV) return evals();
      var M = mods(), h = top("Modalités d'évaluation") + '<p class="lc-mut">Crée tes propres modalités : critères en degrés, en points, réussi / pas encore ou en performance, avec leur poids. La note se calcule toute seule.</p>' +
        '<div class="lc-row"><button type="button" class="lc-b p" data-new="vide">＋ Nouvelle modalité</button><button type="button" class="lc-b" data-new="ccf">📜 Partir d\'une épreuve type CCF</button><button type="button" class="lc-b" data-new="perf">⏱ Partir d\'une performance</button></div>' +
        (M.length ? M.map(function (m) { return '<div class="lc-box"><div class="lc-row" style="margin:0"><b style="flex:1">' + esc(m.nom) + '</b><span class="lc-mut" style="margin:0">' + (m.crit || []).length + " critère(s) · sur " + (m.total || 20) + ((m.cls || []).length ? " · " + esc(m.cls.join(", ")) : " · toutes les classes") + '</span><button type="button" class="lc-b p s" data-ev="' + m.id + '">✍ Évaluer</button><button type="button" class="lc-b s" data-ed="' + m.id + '">✎ Modifier</button><button type="button" class="lc-b s" data-dup="' + m.id + '">⧉ Dupliquer</button></div></div>'; }).join("") : '<p class="lc-mut">Aucune modalité pour l\'instant.</p>');
      ov.innerHTML = h + "</div></div>"; bindTop();
      ov.querySelectorAll("[data-new]").forEach(function (b) { b.onclick = function () { var t = modTpl(b.dataset.new); ED = Object.assign({ id: "m" + uid(), k: "mod", cls: [] }, t); draw(); }; });
      ov.querySelectorAll("[data-ed]").forEach(function (b) { b.onclick = function () { ED = JSON.parse(JSON.stringify(get(KM, b.dataset.ed))); draw(); }; });
      ov.querySelectorAll("[data-dup]").forEach(function (b) { b.onclick = function () { var m = JSON.parse(JSON.stringify(get(KM, b.dataset.dup))); m.id = "m" + uid(); m.nom += " (copie)"; delete m.u; put(KM, m); draw(); }; });
      ov.querySelectorAll("[data-ev]").forEach(function (b) { b.onclick = function () { EV = b.dataset.ev; draw(); }; }); }
    function bindTop() { ov.querySelector("[data-x]").onclick = function () { INL.close(); }; var bk = ov.querySelector("[data-bk]"); if (bk) bk.onclick = function () { ED = null; EV = null; draw(); }; }
    function edit() { var m = ED, tw = (m.crit || []).reduce(function (a, c) { return a + (+c.w || 0); }, 0);
      var h = top("Modalité") + '<div class="lc-row"><b>Nom</b><input class="lc-sel" style="flex:1;min-width:240px" data-f="nom" value="' + esc(m.nom) + '"><b>Note sur</b><input class="lc-sel" type="number" style="width:80px" data-f="total" value="' + esc(m.total || 20) + '"></div>' +
        '<div class="lc-row"><b>Classes</b>' + C.map(function (c) { var on = (m.cls || []).some(function (x) { return same(x, c); }); return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-cl="' + esc(c) + '">' + (on ? "✓ " : "") + esc(c) + "</button>"; }).join("") + '<span class="lc-mut" style="margin:0">aucune cochée = toutes</span></div>' +
        '<div style="overflow:auto"><table class="lc-tab"><tr><th>Critère</th><th>AFL</th><th>Type</th><th>Réglage</th><th>Poids</th><th></th></tr>' + (m.crit || []).map(function (c, i) {
          return '<tr><td><input class="lc-sel" style="width:100%;min-width:200px" data-c="' + i + '" data-k="t" value="' + esc(c.t) + '"></td><td><input class="lc-sel" style="width:80px" data-c="' + i + '" data-k="afl" value="' + esc(c.afl || "") + '" placeholder="AFL1"></td>' +
            '<td><select class="lc-sel" data-c="' + i + '" data-k="ty">' + Object.keys(CTY).map(function (k) { return '<option value="' + k + '"' + (c.ty === k ? " selected" : "") + ">" + CTY[k] + "</option>"; }).join("") + "</select></td><td>" +
            (c.ty === "pts" ? 'sur <input class="lc-sel" type="number" style="width:70px" data-c="' + i + '" data-k="max" value="' + esc(c.max || "") + '">' : c.ty === "perf" ? 'meilleure <input class="lc-sel" style="width:70px" data-c="' + i + '" data-k="best" value="' + esc(c.best || "") + '"> moins bonne <input class="lc-sel" style="width:70px" data-c="' + i + '" data-k="worst" value="' + esc(c.worst || "") + '"> unité <input class="lc-sel" style="width:60px" data-c="' + i + '" data-k="unit" value="' + esc(c.unit || "") + '">' : '<span class="lc-mut" style="margin:0">' + (c.ty === "deg" ? "degré 1 à 4 (demi-degrés possibles)" : "✓ ou ✗") + "</span>") +
            '</td><td><input class="lc-sel" type="number" step="0.5" style="width:70px" data-c="' + i + '" data-k="w" value="' + esc(c.w) + '"> <small class="lc-mut">' + (tw ? Math.round((+c.w || 0) / tw * (+m.total || 20) * 10) / 10 + " pts" : "") + '</small></td><td><button type="button" class="lc-b s" data-del="' + i + '" aria-label="Retirer">✕</button></td></tr>'; }).join("") + "</table></div>" +
        '<div class="lc-row"><button type="button" class="lc-b" data-add>＋ Critère</button><span style="flex:1"></span>' + (get(KM, m.id) ? '<button type="button" class="lc-b" data-rm style="color:#B4232B">🗑 Supprimer la modalité</button>' : "") + '<button type="button" class="lc-b p" data-save>✓ Enregistrer</button></div>' +
        '<p class="lc-mut">Le poids règle la part de chaque critère dans la note (ex. 12 / 4 / 4 pour un barème CCF). Performance : la note va de 0 (moins bonne valeur) au maximum (meilleure valeur) ; pour un chrono, la meilleure est la plus petite.</p>';
      ov.innerHTML = h + "</div></div>"; bindTop();
      ov.querySelectorAll("[data-f]").forEach(function (x) { x.oninput = function () { m[x.dataset.f] = x.dataset.f === "total" ? +x.value : x.value; }; });
      ov.querySelectorAll("[data-cl]").forEach(function (b) { b.onclick = function () { var c = b.dataset.cl, L = m.cls || [], i = L.findIndex(function (x) { return same(x, c); }); if (i >= 0) L.splice(i, 1); else L.push(c); m.cls = L; edit(); }; });
      ov.querySelectorAll("[data-c]").forEach(function (x) { x.onchange = function () { var c = m.crit[+x.dataset.c]; c[x.dataset.k] = x.dataset.k === "w" ? +x.value : x.value; if (x.dataset.k === "ty" || x.dataset.k === "w") edit(); }; x.oninput = function () { m.crit[+x.dataset.c][x.dataset.k] = x.dataset.k === "w" ? +x.value : x.value; }; });
      ov.querySelectorAll("[data-del]").forEach(function (b) { b.onclick = function () { m.crit.splice(+b.dataset.del, 1); edit(); }; });
      ov.querySelector("[data-add]").onclick = function () { m.crit.push({ id: uid(), t: "Critère " + (m.crit.length + 1), afl: "", ty: "deg", w: 1 }); edit(); };
      ov.querySelector("[data-save]").onclick = function () { if (!(m.crit || []).length) { alert("Ajoute au moins un critère."); return; } m.nom = (m.nom || "").trim() || "Modalité"; put(KM, m); ED = null; draw(); };
      var rm = ov.querySelector("[data-rm]"); if (rm) rm.onclick = function () { if (confirm("Supprimer « " + m.nom + " » et ses résultats ?")) { del(KM, m.id); all(KM).filter(function (x) { return x.k === "res" && x.mod === m.id; }).forEach(function (x) { del(KM, x.id); }); ED = null; draw(); } }; }
    function evals() { var m = get(KM, EV); if (!m) { EV = null; return draw(); } var CL = (m.cls || []).length ? m.cls : C; if (!CL.some(function (c) { return same(c, cls); })) cls = CL[0] || cls;
      var R = roster(cls), res = modRes(m, cls);
      var inp = function (c, k) { var v = (res.el[k] || {})[c.id]; v = v == null ? "" : v;
        if (c.ty === "deg") return '<select class="lc-sel" data-v="' + c.id + '|' + esc(k) + '"><option value=""></option>' + ["1", "1.5", "2", "2.5", "3", "3.5", "4"].map(function (d) { return '<option value="' + d + '"' + (String(v) === d ? " selected" : "") + ">D" + d.replace(".5", "+") + "</option>"; }).join("") + "</select>";
        if (c.ty === "ok") return '<select class="lc-sel" data-v="' + c.id + '|' + esc(k) + '"><option value=""></option><option value="1"' + (String(v) === "1" ? " selected" : "") + '>✓</option><option value="0"' + (String(v) === "0" ? " selected" : "") + ">✗</option></select>";
        return '<input class="lc-sel" type="number" step="any" style="width:80px" data-v="' + c.id + '|' + esc(k) + '" value="' + esc(v) + '">' + (c.ty === "perf" && c.unit ? " " + esc(c.unit) : c.ty === "pts" ? " /" + esc(c.max) : ""); };
      var h = top(esc(m.nom)) + '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-cls>' + CL.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select></div>" +
        '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th>' + m.crit.map(function (c) { return "<th>" + esc(c.t) + (c.afl ? " <small>(" + esc(c.afl) + ")</small>" : "") + "</th>"; }).join("") + "<th>Note /" + (m.total || 20) + "</th><th>Degré</th></tr>" +
        R.map(function (n) { var k = ekey(n), N = modNote(m, res.el[k]); return "<tr><td><b>" + esc(n) + "</b>" + (isAbs(cls, n) ? ' <span class="lc-tag">absent</span>' : "") + "</td>" + m.crit.map(function (c) { return "<td>" + inp(c, k) + "</td>"; }).join("") +
          '<td><b data-n="' + esc(k) + '">' + (N ? n20(N.note) : "—") + '</b></td><td data-d="' + esc(k) + '">' + (N ? "D" + (degOf(N.sc) + 1) : "—") + "</td></tr>"; }).join("") + "</table></div>" +
        '<div class="lc-row"><button type="button" class="lc-b" data-cp>📋 Copier les notes (Pronote)</button><span class="lc-mut" data-msg style="margin:0">Enregistré à chaque saisie.</span></div>';
      ov.innerHTML = h + "</div></div>"; bindTop();
      ov.querySelector("[data-cls]").onchange = function () { cls = this.value; evals(); };
      ov.querySelectorAll("[data-v]").forEach(function (x) { x.onchange = function () { var p = x.dataset.v.split("|"), c = p[0], k = p.slice(1).join("|"), r = modRes(m, cls); r.el[k] = r.el[k] || {}; if (x.value === "") delete r.el[k][c]; else r.el[k][c] = +x.value; put(KM, r); res = r;
        var N = modNote(m, r.el[k]), nb = ov.querySelector('[data-n="' + k + '"]'), db = ov.querySelector('[data-d="' + k + '"]'); if (nb) nb.textContent = N ? n20(N.note) : "—"; if (db) db.textContent = N ? "D" + (degOf(N.sc) + 1) : "—"; }; });
      ov.querySelector("[data-cp]").onclick = function () { var t = R.map(function (n) { var N = modNote(m, modRes(m, cls).el[ekey(n)]); return N ? n + "\t" + n20(N.note) : ""; }).filter(Boolean).join("\n"); if (!t) return;
        try { navigator.clipboard.writeText(t).then(function () { ov.querySelector("[data-msg]").textContent = "✓ Notes copiées."; }, function () { prompt("Copie :", t); }); } catch (e) { prompt("Copie :", t); } }; }
    draw(); }
  /* ================= 🥋 Validations d'apprentissages (reprise des ceintures d'Acrosport, pour toutes les activités) =================
     eps.valid.<appli>.v1 (synchronisé « va.<appli>| ») : {id: <classe>|<clé élève>, cls, k, n, v:{<apprentissage normalisé>:{st:1 en cours|2 validé, at}}}
     Liste des apprentissages réglable (🎛 Paramètres « Validations ») ; proposition ⭐ quand l'élève a noté ✅ au moins N fois
     sur des situations rattachées à cet apprentissage (champ « apprentissage » de la situation) ; l'enseignant valide. */
  var KVA = "eps.valid." + APP + ".v1";
  var VDEF = { badminton: ["Service long", "Service court", "Dégagé", "Amorti", "Smash", "Kill au filet", "Replacement au centre"], volley: ["Passe à dix doigts", "Manchette", "Service par en dessous", "Service par en haut", "Attaque", "Réception et relance"],
    relais: ["Départ du donneur", "Marque de départ", "Transmission à l'arrêt", "Transmission en course", "Course à vitesse maximale"], escalade: ["Nœud de huit", "Assurage en moulinette", "Contre-assurage", "Lecture de voie", "Grimpe en tête"],
    danse: ["Mémoriser sa chorégraphie", "Procédés de composition", "Qualité du geste", "Occupation de l'espace scénique"], orientation: ["Orienter sa carte", "Lire la légende", "Choisir un itinéraire", "Poinçonner sans erreur"],
    crosstraining: ["Squat", "Gainage", "Burpee", "Gérer son effort (FC)", "Construire son WOD"], step: ["Rester en rythme", "Pied entier sur le step", "Mémoriser un bloc", "Réaliser des deux côtés", "Composer un bloc"], basket: ["Dribble de progression", "Passe à terre et passe directe", "Tir en course", "Tir à l'arrêt", "Démarquage", "Défense sur son joueur", "Rebond"], acrosport: [] /* Acrosport a déjà ses ceintures */ };
  function vlist() { var d = VDEF[APP] || []; try { return window.EPSP ? EPSP.p({ id: "valid_list", sec: "Validations", label: "Apprentissages à valider (un par ligne)", type: "list", def: d }) : d; } catch (e) { return d; } }
  function vN() { var n = 3; try { n = +(window.EPSP ? EPSP.p({ id: "valid_n", sec: "Validations", label: "Nombre de ✅ pour proposer la validation ⭐", type: "number", def: 3 }) : 3); } catch (e) {} return isFinite(n) && n > 0 ? n : 3; }
  function vGet(cls, n) { return get(KVA, nn(cls) + "|" + ekey(n)) || { id: nn(cls) + "|" + ekey(n), cls: cls, k: ekey(n), n: n, v: {} }; }
  function vCount(cls, n) { var C = {}, k = ekey(n); allSits(false).forEach(function (o) { if (!o.tags.length) return; all(KS).forEach(function (x) { if (x.ek !== k || !same(x.cls, cls)) return; var r = x.r || {};
      [o.k, o.k + "@auto"].forEach(function (q) { if (r[q] === 2) o.tags.forEach(function (t) { var tk = tnorm(t); C[tk] = (C[tk] || 0) + 1; }); }); }); }); return C; }
  function vHtml(cls) { var L = vlist(), R = roster(cls), N = vN(), IC = ["", "🟡", "✅"];
    if (!L.length) return '<p class="lc-mut">Aucun apprentissage à valider : ajoute-les dans ⚙ Réglages → 🎛 Paramètres → Validations.</p>';
    return '<p class="lc-mut" style="margin:0 0 8px">Touche une case : vide → 🟡 en cours → ✅ validé → vide. ⭐ = proposé (' + N + " ✅ ou plus sur les situations de cet apprentissage). Les élèves voient leurs validations sur leur tablette.</p>" +
      '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th>' + L.map(function (t) { return "<th>" + esc(t) + "</th>"; }).join("") + "<th>Validés</th></tr>" +
      R.map(function (n) { var V = vGet(cls, n).v || {}, C = vCount(cls, n), nv = 0;
        return "<tr><td><b>" + esc(n) + "</b></td>" + L.map(function (t, i) { var tk = tnorm(t), st = (V[tk] || {}).st || 0, pro = !st && (C[tk] || 0) >= N; if (st === 2) nv++;
          return '<td><button type="button" class="lc-b s" style="min-width:52px' + (st === 2 ? ";background:#def1e5" : pro ? ";border-style:dashed" : "") + '" data-vt="' + i + '" data-vn="' + esc(n) + '" title="' + (C[tk] || 0) + ' ✅">' + (IC[st] || (pro ? "⭐" : "·")) + "</button></td>"; }).join("") + "<td><b>" + nv + "/" + L.length + "</b></td></tr>"; }).join("") + "</table></div>"; }
  function vBind(ov, cls, redraw) { var L = vlist(); ov.querySelectorAll("[data-vt]").forEach(function (b) { b.onclick = function () { var n = b.dataset.vn, o = vGet(cls, n), tk = tnorm(L[+b.dataset.vt]), st = ((o.v[tk] || {}).st || 0);
      var pro = !st && (vCount(cls, n)[tk] || 0) >= vN(); st = pro ? 2 : (st + 1) % 3; if (st) o.v[tk] = { st: st, at: Date.now() }; else delete o.v[tk]; put(KVA, o); redraw(); }; }); }
  function vMine(cls, n) { var V = vGet(cls, n).v || {}, L = vlist(); return L.filter(function (t) { return ((V[tnorm(t)] || {}).st) === 2; }); }
  function clOpen(o) {
    css(); o = o || {}; var C = classes(), cls = o.cls || (cur() && cur().nom) || edtClass() || C[0] || "", TAB = o.tab || "gen", PV = o.pv || "jour", SEL = o.sel || null, S0 = pseqs(), P = S0.length ? { kind: "seq", seq: S0[S0.length - 1] } : { kind: "dates", from: trim(0)[0], to: trim(0)[1], lab: "année" }, MODE = "lecons";
    var PH = []; try { PH = window.EPSP ? EPSP.p({ id: "avis_phrases", sec: "Bilans et avis", label: "Banque de phrases (bilans, bulletin) : à toucher sous chaque avis", type: "list", def: ["Élève investi(e) et volontaire.", "Progrès réguliers tout au long de la séquence.", "Bonne compréhension des consignes et des critères de réussite.", "Sait s'organiser en autonomie avec son groupe.", "Assume ses rôles (arbitre, observateur, coach) avec sérieux.", "Persévère face à la difficulté.", "Contribue positivement au travail collectif."] }) : []; } catch (e) {}
    var ov = document.getElementById("lc-cl"); if (!ov) { ov = document.createElement("div"); ov.id = "lc-cl"; ov.className = "lc-ov"; document.body.appendChild(ov); } ov.style.display = "flex"; ov.style.zIndex = "2147483100";
    function head() { return '<div class="lc-top"><b>🏫 ' + esc(cls) + " · " + esc(NOM) + "</b>" + [["gen", "📊 Vue générale"], ["el", "👤 Élèves"], ["bil", "📝 Bilans & avis"]].concat([["val", "🥋 Validations"]]).concat(isTerm(cls) || TAB === "proto" ? [["proto", "📜 CCF"]] : []).map(function (t) { return '<button type="button" data-t="' + t[0] + '"' + (TAB === t[0] ? ' class="on"' : "") + ">" + t[1] + "</button>"; }).join("") + (o.noClose ? "" : '<button type="button" class="x" data-x>✕ Fermer</button>') + "</div>"; }
    function perBar() { var S = pseqs();
      return '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-c>' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select><b>Période</b>" +
        S.map(function (q) { var on = P.kind === "seq" && P.seq === q; return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-ps="' + esc(q) + '">' + esc(/^s[ée]quence/i.test(q) ? q : "Séquence " + q) + "</button>"; }).join("") +
        [[1, "Trimestre 1"], [2, "Trimestre 2"], [3, "Trimestre 3"], [0, "Année"]].map(function (t) { var r = trim(t[0]), on = P.kind === "dates" && P.from === r[0] && P.to === r[1]; return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-pt="' + t[0] + '">' + t[1] + "</button>"; }).join("") +
        '<span class="lc-mut" style="margin:0">du</span><input type="date" class="lc-sel" data-pf value="' + (P.kind === "dates" ? P.from : "") + '"><span class="lc-mut" style="margin:0">au</span><input type="date" class="lc-sel" data-pto value="' + (P.kind === "dates" ? P.to : "") + '"></div>'; }
    function draw() {
      var X0 = TAB === "proto" ? inst(cls) : null; if (X0 && !X0.M.ccf(cls).on) X0.M.setCcf(cls, { on: true }); /* terminale : barème du protocole par défaut */
      var D = classData(cls, P), h = head() + '<div class="lc-body"><div class="lc-in" style="max-width:1300px">' + perBar();
      if (TAB === "val") { h += vHtml(cls); ov.innerHTML = h + "</div></div>"; bind(D, null); vBind(ov, cls, draw); return; }
      if (TAB === "proto") { h += '<div class="lc-row">' + [["jour", "📅 Note de leçon"], ["seq", "🏁 Note de séquence"], ["syn", "📋 Protocole CCF"], ["mod", "🧪 Mes modalités"]].map(function (t) { return '<button type="button" class="lc-b' + (PV === t[0] ? " p" : "") + '" data-pv2="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>" +
          (PV === "jour" ? jourHtml(D) : PV === "seq" ? seqNoteHtml(D, X0) : PV === "mod" ? modNotesHtml(D) : protoHtml(D, X0)); ov.innerHTML = h + "</div></div>"; bind(D, null); var mo = ov.querySelector("[data-modopen]"); if (mo) mo.onclick = function () { modOpen({ cls: cls }); };
        ov.querySelectorAll("[data-pv2]").forEach(function (b) { b.onclick = function () { PV = b.dataset.pv2; draw(); }; }); if (PV === "syn") protoBind(D, X0); else if (PV === "jour") jourBind(D); else seqBind(D, X0); return; }
      var noted = D.EL.filter(function (e) { return e.pr && e.pr.note != null; }), notes = noted.map(function (e) { return e.pr.note; });
      if (TAB === "gen") {
        var sitAll = D.EL.filter(function (e) { return e.sit != null; }), leAll = D.EL.filter(function (e) { return e.le != null; });
        h += '<div class="lc-kpi">' + [["👥", D.EL.length, "élèves"], ["📅", D.D.length, "leçon(s) faite(s)"], ["🙋", D.D.length ? pcs(1 - D.EL.reduce(function (a, e) { return a + e.nAbs; }, 0) / (D.D.length * Math.max(1, D.EL.length))) : "—", "présence"],
          ["🏃", sitAll.length ? pcs(sitAll.reduce(function (a, e) { return a + e.sit; }, 0) / sitAll.length) : "—", "réussite aux situations"], ["📊", leAll.length ? String(Math.round(leAll.reduce(function (a, e) { return a + e.le; }, 0) / leAll.length * 10) / 10).replace(".", ",") + "/3" : "—", "évaluation de leçon"],
          ["🎯", noted.length ? n20(notes.reduce(function (a, b) { return a + b; }, 0) / notes.length) + "/20" : "—", "note proposée moyenne (" + noted.length + " élève" + (noted.length > 1 ? "s" : "") + (notes.length ? ", " + n20(Math.min.apply(null, notes)) + " à " + n20(Math.max.apply(null, notes)) : "") + ")"]].map(function (k) { return '<div><i>' + k[0] + "</i><b>" + k[1] + "</b><span>" + k[2] + "</span></div>"; }).join("") + "</div>";
        h += "<h3>📅 Leçons</h3>" + (D.D.length ? '<div style="overflow:auto"><table class="lc-tab"><tr><th>Date</th><th>Leçon</th><th>Présents</th><th>Réussite situations</th><th>Éval. leçon</th></tr>' + D.D.map(function (d) { var x = D.days[d], pres = D.EL.filter(function (e) { return !e.L.filter(function (y) { return y.d === d; })[0].abs; }).length, rv = [0, 0], evs = [];
          (x.res || []).forEach(function (o) { Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; rv[0] += o.r[q] === 2 ? 1 : o.r[q] === 1 ? .5 : 0; rv[1]++; }); }); if (x.ev) Object.keys(x.ev.el || {}).forEach(function (k) { var v = x.ev.el[k], a = ["p", "s", "t"].filter(function (q) { return v[q] != null; }).map(function (q) { return +v[q]; }); if (a.length) evs.push(a.reduce(function (p, q) { return p + q; }, 0) / a.length); });
          return "<tr><td>" + fr(d) + "</td><td>" + esc(x.lec ? titreL(x.lec) : "—") + "</td><td>" + pres + "/" + D.EL.length + "</td><td>" + (rv[1] ? pcs(rv[0] / rv[1]) : "—") + "</td><td>" + (evs.length ? String(Math.round(evs.reduce(function (p, q) { return p + q; }, 0) / evs.length * 10) / 10).replace(".", ",") + "/3" : "—") + "</td></tr>"; }).join("") + "</table></div>" : '<p class="lc-mut">Aucune leçon faite sur cette période (appel, évaluation de leçon ou résultats des élèves).</p>');
        if (D.grid && noted.length) h += "<h3>📋 Positionnement par AFL</h3>" + '<div class="lc-kpi">' + (noted[0].pr.afl || []).map(function (a, i) { var dg = [0, 0, 0, 0]; noted.forEach(function (e) { var x = e.pr.afl[i]; if (x && x.deg != null) dg[x.deg]++; }); return "<div><b>" + esc(a.code) + "</b><span>" + dg.map(function (n, j) { return "D" + (j + 1) + " : " + n; }).join(" · ") + "</span></div>"; }).join("") + "</div>";
      } else if (TAB === "el") {
        if (SEL) { var e = D.EL.filter(function (x) { return x.k === SEL; })[0]; if (!e) SEL = null; else {
          h += '<div class="lc-row"><button type="button" class="lc-b s" data-back>← Retour</button><h2 style="margin:0;flex:1">👤 ' + esc(e.n) + "</h2></div>" +
            '<div class="lc-kpi">' + [["🎯", e.pr && e.pr.note != null ? n20(e.pr.note) + "/20" : "—", "note proposée" + (e.pr && e.pr.detail ? " (" + e.pr.detail + ")" : "")], ["📊", e.le != null ? String(Math.round(e.le * 10) / 10).replace(".", ",") + "/3" : "—", "évaluation de leçon (" + e.nle + ")"], ["🏃", pcs(e.sit), "réussite aux situations (" + e.nsit + ")"], ["🙋", (D.D.length - e.nAbs) + "/" + D.D.length, "présence"], ["🎯", e.rm.length ? e.rm.filter(function (r) { return r.st === 3; }).length + "/" + e.rm.length : "—", "remédiations réussies"]].map(function (k) { return "<div><i>" + k[0] + "</i><b>" + k[1] + "</b><span>" + esc(k[2]) + "</span></div>"; }).join("") + "</div>" +
            (e.pr && e.pr.afl ? '<p>' + e.pr.afl.map(function (a) { return '<span class="lc-tag">' + esc(a.code) + (a.deg != null ? " · degré " + (a.deg + 1) : " · non évalué") + "</span>"; }).join(" ") + "</p>" : "") +
            (e.comm ? '<div class="lc-box"><b>💬 Ton commentaire</b><div class="lc-pre">' + esc(e.comm) + "</div></div>" : "") +
            (e.ap && (e.ap.r || e.ap.m || e.ap.reussi || e.ap.ameliorer) ? '<div class="lc-box"><b>🙋 Auto-positionnement</b><div>✅ ' + esc(e.ap.r || e.ap.reussi || "—") + "</div><div>🔧 " + esc(e.ap.m || e.ap.ameliorer || "—") + "</div></div>" : "") +
            "<h3>📅 Par leçon</h3>" + (e.L.length ? '<div style="overflow:auto"><table class="lc-tab"><tr><th>Date</th><th>Leçon</th><th>Présence</th><th>Éval. leçon</th><th>Situations</th><th>Observations</th></tr>' + e.L.map(function (x) {
              var sl = x.lec ? sitList(x.lec) : [], rs = Object.keys(x.rs).map(function (q) { var s = sl.filter(function (z) { return z.k === q; })[0]; return RES_I[x.rs[q]] + " " + esc(s ? s.t : q.split(":")[1]); });
              return "<tr><td>" + fr(x.d) + "</td><td>" + esc(x.lec ? titreL(x.lec) : "—") + "</td><td>" + (x.abs ? '<b style="color:#C0392B">absent</b>' : "présent") + "</td><td>" + (x.ev ? ["p", "s", "t"].map(function (q) { return x.ev[q] != null ? x.ev[q] : "·"; }).join(" / ") : "—") + "</td><td>" + (rs.join("<br>") || "—") + "</td><td>" + (x.ob.map(function (o) { return esc(o.txt); }).join("<br>") || "") + "</td></tr>"; }).join("") + "</table></div>" : '<p class="lc-mut">Aucune leçon sur cette période.</p>') +
            (e.rm.length ? "<h3>🎯 Remédiation</h3>" + e.rm.map(function (r) { return "<div>" + esc(r.tag || r.k) + " · " + REC_ST[r.st || 0] + "</div>"; }).join("") : ""); } }
        if (!SEL) h += '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th><th>Note proposée</th><th>AFL</th><th>Éval. leçon</th><th>Situations</th><th>Présence</th><th>🎯</th><th>Obs.</th></tr>' + D.EL.map(function (e) {
            return '<tr data-el="' + esc(e.k) + '" style="cursor:pointer"><td><b>' + esc(e.n) + "</b>" + (e.st ? ' <span class="lc-tag">' + esc(e.st) + "</span>" : "") + "</td><td>" + (e.pr && e.pr.note != null ? n20(e.pr.note) + "/20" : "—") + "</td><td>" + (e.pr && e.pr.afl ? e.pr.afl.map(function (a) { return a.deg != null ? '<span class="lc-tag" title="' + esc(a.code) + '">' + esc(a.code.replace(/^AFLP?/, "")) + ":" + (a.deg + 1) + "</span>" : ""; }).join("") : "") + "</td><td>" + (e.le != null ? String(Math.round(e.le * 10) / 10).replace(".", ",") + "/3" : "—") + "</td><td>" + pcs(e.sit) + "</td><td>" + (D.D.length - e.nAbs) + "/" + D.D.length + "</td><td>" + (e.rm.length || "") + "</td><td>" + (e.ob.length || "") + "</td></tr>"; }).join("") + '</table></div><p class="lc-mut">Touche un élève pour son détail, leçon par leçon.</p>';
      } else {
        var A = all(KAV), per = P.kind === "seq" ? "seq:" + P.seq : P.from + "_" + P.to, aid = function (k) { return APP + "|" + nn(cls) + "|" + MODE + "|" + per + "|" + k; };
        if (MODE === "bulletin") MODE = "lecons"; /* 01/12/2026 : les appréciations de bulletin ne se font plus ici (doublon) : Suivi et compétences → 🎓 Conseil de classe */
        h += '<div class="lc-row"><b>Type</b><button type="button" class="lc-b s' + (MODE === "lecons" ? " p" : "") + '" data-m="lecons">📈 Bilan des leçons</button><button type="button" class="lc-b s' + (MODE === "avis" ? " p" : "") + '" data-m="avis">🏁 Bilan d\'évaluation</button>' + (MODE === "avis" ? '<span style="flex:1"></span><button type="button" class="lc-b s" data-bpos>🎯 Positionner (Évaluation finale)</button><button type="button" class="lc-b s" data-bauto>📲 Demander l\'auto-positionnement</button>' : "") + "</div>" +
          '<p class="lc-mut">' + (MODE === "lecons" ? "Résultats et progrès au fil des leçons seulement (réussite aux situations, évolution, engagement, présence) : aucune note ni aucun point de l'évaluation." : "Bilan de l'évaluation : positionnement, auto-positionnement de l'élève et commentaire, puis un axe de progrès.") + " Les appréciations de bulletin se rédigent dans Suivi et compétences → 🎓 Conseil de classe." + " Claude reçoit les données de l'élève sans son nom (" + perLabel(P) + "). Relis, corrige, coche ✓ : seuls les avis cochés sont copiés.</p>" +
          '<div class="lc-row"><button type="button" class="lc-b p" data-gen>✨ Proposer pour toute la classe</button><button type="button" class="lc-b" data-cpy>📋 Copier les avis cochés (Pronote)</button><button type="button" class="lc-b" data-prt>🖨 Imprimer le bilan</button><span class="lc-mut" data-msg style="margin:0"></span></div>' +
          D.EL.map(function (e) { var a = get(KAV, aid(e.k)) || {}; return '<div class="lc-box" data-av="' + esc(e.k) + '" data-aid="' + esc(aid(e.k)) + '"><div class="lc-row" style="margin:0"><b style="flex:1">' + esc(e.n) + '</b><span class="lc-mut" style="margin:0">' + (e.pr && e.pr.note != null ? n20(e.pr.note) + "/20 · " : "") + pcs(e.sit) + " situations · " + (D.D.length - e.nAbs) + "/" + D.D.length + ' présences</span>' + '<button type="button" class="lc-b s" data-one>✨</button><label style="font-weight:700"><input type="checkbox" data-ok' + (a.ok ? " checked" : "") + "> ✓</label></div><div class=\"epsd-cpw\" style=\"margin-top:6px\"><textarea data-tx style=\"width:100%;min-height:62px;border:1.5px solid #E6E1D6;border-radius:10px;padding:8px;font:15px/1.4 system-ui\">" + esc(a.t || "") + "</textarea>" + (window.EPSD && EPSD.copyBtn ? EPSD.copyBtn() : "") + "</div>" + (PH.length ? '<details class="lc-ph"><summary class="lc-mut" style="margin:2px 0;cursor:pointer">💬 Phrases à ajouter</summary><div class="lc-row" style="margin:4px 0">' + PH.map(function (t, i) { return '<button type="button" class="lc-b s" data-ph="' + i + '">' + esc(t) + "</button>"; }).join("") + "</div></details>" : "") + "</div>"; }).join("");
      }
      ov.innerHTML = h + "</div></div>"; bind(D, aid);
    }
    function bind(D, aid) {
      var q = function (s) { return ov.querySelector(s); }, qa = function (s) { return ov.querySelectorAll(s); };
      qa("[data-t]").forEach(function (b) { b.onclick = function () { TAB = b.dataset.t; SEL = null; draw(); }; }); var x = q("[data-x]"); if (x) x.onclick = function () { ov.style.display = "none"; };
      q("[data-c]").onchange = function () { cls = this.value; SEL = null; draw(); };
      qa("[data-ps]").forEach(function (b) { b.onclick = function () { P = { kind: "seq", seq: b.dataset.ps }; draw(); }; });
      qa("[data-pt]").forEach(function (b) { b.onclick = function () { var r = trim(+b.dataset.pt); P = { kind: "dates", from: r[0], to: r[1], lab: +b.dataset.pt ? "trimestre " + b.dataset.pt : "année" }; draw(); }; });
      var pf = q("[data-pf]"), pt = q("[data-pto]"), upd = function () { if (pf.value && pt.value) { P = { kind: "dates", from: pf.value, to: pt.value }; draw(); } }; pf.onchange = upd; pt.onchange = upd;
      qa("[data-el]").forEach(function (r) { r.onclick = function () { SEL = r.dataset.el; draw(); }; }); var bk = q("[data-back]"); if (bk) bk.onclick = function () { SEL = null; draw(); };
      qa("[data-m]").forEach(function (b) { b.onclick = function () { MODE = b.dataset.m; draw(); }; });
      var bpos = q("[data-bpos]"); if (bpos) bpos.onclick = function () { try { if (window.EPST && EPST.cur && EPST.cur.evGo) { ov.style.display = "none"; EPST.cur.evGo("fin"); return; } } catch (er) {} alert("Ouvre l'onglet 📋 Évaluer → 🏁 Évaluation finale."); };
      var bauto = q("[data-bauto]"); if (bauto) bauto.onclick = function () { if (window.EPSE && EPSE.autopos) EPSE.autopos({ app: CODE, nom: NOM, color: COL, cls: cls }); else alert("Auto-positionnement indisponible sur cet écran : recharge la page."); };
      if (TAB !== "bil") return;
      var msg = q("[data-msg]"), save = function (k) { var bx = ov.querySelector('[data-av="' + k + '"]'); put(KAV, { id: aid(k), app: APP, cls: cls, mode: MODE, per: perLabel(P), k: k, t: bx.querySelector("[data-tx]").value, ok: bx.querySelector("[data-ok]").checked }); };
      qa("[data-av]").forEach(function (bx) { var k = bx.dataset.av; bx.querySelectorAll("[data-ph]").forEach(function (b) { b.onclick = function () { var ta = bx.querySelector("[data-tx]"); ta.value = (ta.value.trim() ? ta.value.trim() + " " : "") + PH[+b.dataset.ph]; save(k); }; });
        var tx = bx.querySelector("[data-tx]"), tT = 0; tx.onchange = function () { clearTimeout(tT); save(k); }; tx.oninput = function () { clearTimeout(tT); tT = setTimeout(function () { if (tx.isConnected) save(k); }, 500); }; bx.querySelector("[data-ok]").onchange = function () { save(k); };
        bx.querySelector("[data-one]").onclick = function () { gen([k]); }; });
      /* génération : chaque texte est enregistré dès qu'il arrive, même si l'écran a été fermé ou a changé d'onglet entre-temps (27/11/2026) */
      /* plusieurs élèves en même temps (EPSD.pool, demande du 27/11/2026 : « c'est 1 par 1, donc c'est long ») ; une erreur n'arrête pas les autres */
      function gen(K) { var C0 = cls, M0 = MODE, PL0 = perLabel(P), ID = {}, ok = function (e) { return e && e.pr && e.pr.note != null && /^(eval|mixte)$/.test(e.pr.src || ""); }; K.forEach(function (k) { ID[k] = aid(k); });
        var NS = D.EL.filter(ok).map(function (e) { return +e.pr.note; }), MC = NS.length >= 3 ? NS.reduce(function (a, v) { return a + v; }, 0) / NS.length : null;
        if (!(window.EPSD && EPSD.reformuler && EPSD.pool)) { msg.textContent = "⚠ module commun indisponible (recharge la page)"; return; }
        msg.textContent = "Claude rédige (0 / " + K.length + ")…";
        EPSD.pool(K, function (k) { var e = D.EL.filter(function (z) { return z.k === k; })[0]; if (!e) return null;
          /* dispensé à l'évaluation sans note : « Dispensé(e) », sans Claude (demande du 28/11/2026) */
          if (M0 === "bulletin" && /DISP/i.test(String(e.st || "")) && !ok(e)) { var g0 = EPSD.genre ? EPSD.genre.get(e.n).g : ""; put(KAV, { id: ID[k], app: APP, cls: C0, mode: M0, per: PL0, k: k, t: g0 === "f" ? "Dispensée" : "Dispensé", ok: false }); var bd = ov.querySelector('[data-av="' + k + '"]'); if (bd && bd.getAttribute("data-aid") === ID[k]) bd.querySelector("[data-tx]").value = g0 === "f" ? "Dispensée" : "Dispensé"; return null; }
          return EPSD.reformuler(M0 === "lecons" ? factsLec(D, e) : factsOf(D, e), { mode: M0 === "lecons" ? "avis" : M0, act: NOM, eleve: e.n, periode: PL0, moyClasse: MC, eviter: D.EL.filter(function (z) { return z.k !== k; }).map(function (z) { var a = get(KAV, ID[z.k] || aid(z.k)); return a && a.t ? { t: a.t, n: z.n } : null; }).filter(Boolean).slice(-3), textesClasse: D.EL.filter(function (z) { return z.k !== k; }).map(function (z) { var a = get(KAV, ID[z.k] || aid(z.k)); return a && a.t; }).filter(function (t) { return t && t.length > 20; }), note: ok(e) ? e.pr.note : null }).then(function (t) { t = String(t || "").trim(); put(KAV, { id: ID[k], app: APP, cls: C0, mode: M0, per: PL0, k: k, t: t, ok: false });
            var bx = ov.querySelector('[data-av="' + k + '"]'); if (bx && bx.getAttribute("data-aid") === ID[k]) { var tx = bx.querySelector("[data-tx]"); if (document.activeElement !== tx) tx.value = t; bx.querySelector("[data-ok]").checked = false; } }); },
          function (f, N) { msg.textContent = "Claude rédige (" + f + " / " + N + ")…"; })
          .then(function (errs) { msg.textContent = (errs.length < K.length ? "✓ Terminé : relis et coche ✓." : "") + (errs.length ? " ⚠ " + errs.length + " non rédigé(s) (" + errs[0] + ") : ✨ sur la ligne pour réessayer." : ""); }); }
      q("[data-gen]").onclick = function () { var K = D.EL.filter(function (e) { var a = get(KAV, aid(e.k)); return !(a && a.ok); }).map(function (e) { return e.k; }); if (!K.length) { msg.textContent = "Tous les avis sont déjà validés."; return; } gen(K); };
      q("[data-cpy]").onclick = function () { var L = D.EL.map(function (e) { var a = get(KAV, aid(e.k)); if (!a || !a.ok || !a.t) return null; var p = e.n.split(" "), up = p.filter(function (w) { return w === w.toUpperCase() && /[A-Z]/.test(w); }); return (up.length ? up.join(" ") + " " + p.filter(function (w) { return up.indexOf(w) < 0; }).join(" ") : e.n) + "\t" + a.t.replace(/\s+/g, " "); }).filter(Boolean).sort(function (a, b) { return a.localeCompare(b, "fr"); });
        if (!L.length) { msg.textContent = "Aucun avis coché ✓."; return; } var t = L.join("\n"); try { navigator.clipboard.writeText(t).then(function () { msg.textContent = "✓ " + L.length + " avis copiés (NOM Prénom, tabulation, avis)."; }, function () { prompt("Copie :", t); }); } catch (er) { prompt("Copie :", t); } };
      q("[data-prt]").onclick = function () { var hh = ""; try { hh = window.EPSR && EPSR.htmlHead ? EPSR.htmlHead({ act: NOM, titre: "Bilan de classe", ac: COL, nom: cls, classe: perLabel(D.P), date: new Date().toLocaleDateString("fr-FR") }) : ""; } catch (er) {}
        var t = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bilan ' + esc(cls) + '</title><style>@page{size:A4 landscape;margin:10mm}body{font:10.5pt Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{border-collapse:collapse;width:100%}td,th{border:1px solid #C9C3B6;padding:4px 6px;vertical-align:top;text-align:left}th{background:#F5F3EE}</style></head><body>' + hh +
          "<table><tr><th>Élève</th><th>Note proposée</th><th>Éval. leçon</th><th>Situations</th><th>Présence</th><th>" + (MODE === "lecons" ? "Bilan des leçons" : "Bilan d'évaluation") + "</th></tr>" + D.EL.map(function (e) { var a = get(KAV, aid(e.k)) || {}; return "<tr><td>" + esc(e.n) + "</td><td>" + (e.pr && e.pr.note != null ? n20(e.pr.note) + "/20" : "—") + "</td><td>" + (e.le != null ? String(Math.round(e.le * 10) / 10).replace(".", ",") + "/3" : "—") + "</td><td>" + pcs(e.sit) + "</td><td>" + (D.D.length - e.nAbs) + "/" + D.D.length + "</td><td>" + esc(a.ok ? a.t : "") + "</td></tr>"; }).join("") + "</table></body></html>";
        var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400"; md.innerHTML = '<div style="max-width:1000px;width:100%"><div class="lc-row"><h2 style="flex:1;margin:0">🖨 Bilan de classe</h2><button type="button" class="lc-b p" data-p>🖨 Imprimer / PDF</button><button type="button" class="lc-b" data-x>Fermer</button></div><iframe title="Bilan" style="width:100%;height:70vh;border:1.5px solid #E6E1D6;border-radius:10px;background:#fff"></iframe></div>';
        document.body.appendChild(md); var f = md.querySelector("iframe"); f.srcdoc = t; md.querySelector("[data-x]").onclick = function () { md.remove(); }; md.querySelector("[data-p]").onclick = function () { try { f.contentWindow.print(); } catch (er) {} }; };
    }
    /* 📜 Protocole (classes de terminale) : interprétation du référentiel national du CCF à partir de la grille de l'appli :
       fin de séquence 12 pts (Bac général : AFL1 ; Bac pro : AFLP1 7 pts + AFLP2 5 pts), fil de la séquence 8 pts sur 2 AFL / AFLP,
       répartition 4-4 / 6-2 / 2-6 choisie par l'élève ; degrés d'après l'évaluation, sinon l'auto-positionnement (eps-eval.js M.prop, case CCF). */
    /* 📅 Leçons du jour : pour chaque leçon (jour) de la classe, positionnement et note par élève d'après ses résultats aux situations
       (✅ = 2, 🟠 = 1, ❌ = 0 → taux de réussite) et l'évaluation de leçon de l'enseignant (participation, sérieux, thème, 0 à 3) :
       score = 70 % réussite + 30 % évaluation de leçon (ou l'un des deux s'il manque) ; degré 1 < 25 % ≤ degré 2 < 50 % ≤ degré 3 < 75 % ≤ degré 4 ; note = score × 20. */
    function jourData(D) { var R = {}, days = {};
      all(KS).filter(function (x) { return same(x.cls, cls) && inP(x.day); }).forEach(function (x) { days[x.day] = days[x.day] || {}; var r = R[x.ek + "|" + x.day] = R[x.ek + "|" + x.day] || { s: 0, n: 0 };
        Object.keys(x.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; var v = x.r[q]; if (v === 0 || v === 1 || v === 2) { r.s += v; r.n += 2; } }); });
      all(KE).filter(function (x) { return same(x.cls, cls) && inP(x.day); }).forEach(function (x) { days[x.day] = days[x.day] || {}; if (x.lec) days[x.day].lec = x.lec; if (x.theme) days[x.day].th = x.theme;
        Object.keys(x.el || {}).forEach(function (k) { var e = x.el[k], V = ["p", "s", "t"].map(function (f) { return e[f]; }).filter(function (v) { return v != null; }); if (!V.length) return; var r = R[k + "|" + x.day] = R[k + "|" + x.day] || { s: 0, n: 0 }; r.le = V.reduce(function (a, b) { return a + b; }, 0) / (3 * V.length); }); });
      var DS = Object.keys(days).sort(), cell = function (k, d) { var r = R[k + "|" + d]; if (!r) return null; var t = r.n ? r.s / r.n : null, a = Math.max(0, Math.min(100, noteCfg().jourSit)) / 100, sc = t != null && r.le != null ? a * t + (1 - a) * r.le : t != null ? t : r.le; if (sc == null) return null;
        return { sc: sc, deg: degOf(sc), note: Math.round(sc * 80) / 4 }; };
      return { DS: DS, days: days, cell: cell }; }
    function inP(d) { return P && P.from ? d >= P.from && d <= (P.to || "9999") : true; }
    function jourHtml(D) { var J = jourData(D), DEG = ["#fbe3e3", "#fdf0d9", "#e1f0f9", "#def1e5"];
      if (!J.DS.length) return '<p class="lc-mut">Aucun résultat de leçon sur la période : les élèves notent leurs situations pendant 📡 Leçon en cours, et tu évalues la leçon avec 📊 Évaluer la leçon.</p>';
      var h = '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th>' + J.DS.map(function (d) { var x = J.days[d], l = x.lec && get(KL, x.lec); return '<th title="' + esc(l ? titreL(l) : x.th || "") + '">' + d.slice(8, 10) + "/" + d.slice(5, 7) + (l && l.num ? "<br><small>L" + esc(l.num) + "</small>" : "") + "</th>"; }).join("") + "<th>Moyenne</th><th>Degré</th></tr>";
      h += D.EL.map(function (e) { var C = J.DS.map(function (d) { return J.cell(e.k, d); }), ok = C.filter(Boolean), m = ok.length ? ok.reduce(function (a, c) { return a + c.sc; }, 0) / ok.length : null;
        return "<tr><td><b>" + esc(e.n) + "</b></td>" + C.map(function (c) { return "<td>" + (c ? '<span class="lc-tag" style="background:' + DEG[c.deg] + '">D' + (c.deg + 1) + "</span> " + n20(c.note) : '<span class="lc-mut">—</span>') + "</td>"; }).join("") +
          "<td><b>" + (m != null ? n20(Math.round(m * 40) / 2) : "—") + "</b></td><td>" + (m != null ? '<span class="lc-tag" style="background:' + DEG[degOf(m)] + '">D' + (degOf(m) + 1) + "</span>" : "—") + "</td></tr>"; }).join("") + "</table></div>";
      return h + '<div class="lc-row"><button type="button" class="lc-b" data-jcp>📋 Copier les moyennes (Pronote)</button><span class="lc-mut" data-jmsg style="margin:0"></span></div>' +
        '<p class="lc-mut">Calcul : ' + noteCfg().jourSit + ' % réussite aux situations (✅ 2 · 🟠 1 · ❌ 0) + ' + (100 - noteCfg().jourSit) + ' % évaluation de leçon (participation, sérieux, thème). Degrés : seuils ' + noteCfg().th.join(" / ") + ' % ; note = score × 20. Réglable dans ⚙ Réglages → 🎛 Paramètres. Proposition : tu gardes la décision.</p>'; }
    function jourBind(D) { var b = ov.querySelector("[data-jcp]"); if (!b) return; b.onclick = function () { var J = jourData(D), t = D.EL.map(function (e) { var ok = J.DS.map(function (d) { return J.cell(e.k, d); }).filter(Boolean); return ok.length ? e.n + "\t" + n20(Math.round(ok.reduce(function (a, c) { return a + c.sc; }, 0) / ok.length * 40) / 2) : ""; }).filter(Boolean).join("\n");
      if (!t) return; try { navigator.clipboard.writeText(t).then(function () { ov.querySelector("[data-jmsg]").textContent = "✓ Copié."; }, function () { prompt("Copie :", t); }); } catch (er) { prompt("Copie :", t); } }; }
    /* 🏁 note de séquence = part « leçons » (moyenne des notes de leçon de la période) + part « évaluations » (protocole CCF et modalités notées) ; parts réglables */
    function seqRows(D, X) { var J = jourData(D), a = Math.max(0, Math.min(100, noteCfg().seqLec)) / 100, M = mods(cls);
      return D.EL.map(function (e) { var ok = J.DS.map(function (d) { return J.cell(e.k, d); }).filter(Boolean), L = ok.length ? ok.reduce(function (s, c) { return s + c.sc; }, 0) / ok.length : null;
        var E = []; if (e.pr && e.pr.note != null) E.push(e.pr.note / 20); M.forEach(function (m) { var N = modNote(m, (modRes(m, cls).el || {})[e.k]); if (N) E.push(N.sc); });
        var Ev = E.length ? E.reduce(function (s, x) { return s + x; }, 0) / E.length : null, sc = L != null && Ev != null ? a * L + (1 - a) * Ev : L != null ? L : Ev;
        return { e: e, L: L, Ev: Ev, nE: E.length, sc: sc }; }); }
    function seqNoteHtml(D, X) { var R = seqRows(D, X), c = noteCfg(), DEG = ["#fbe3e3", "#fdf0d9", "#e1f0f9", "#def1e5"], f = function (x) { return x == null ? "—" : n20(Math.round(x * 80) / 4); };
      return '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th><th>Leçons (' + c.seqLec + ' %)</th><th>Évaluations (' + (100 - c.seqLec) + ' %)</th><th>Note de séquence /20</th><th>Degré</th></tr>' +
        R.map(function (r) { return "<tr><td><b>" + esc(r.e.n) + "</b></td><td>" + f(r.L) + "</td><td>" + f(r.Ev) + (r.nE > 1 ? ' <small class="lc-mut">(' + r.nE + ")</small>" : "") + "</td><td><b>" + f(r.sc) + "</b></td><td>" + (r.sc != null ? '<span class="lc-tag" style="background:' + DEG[degOf(r.sc)] + '">D' + (degOf(r.sc) + 1) + "</span>" : "—") + "</td></tr>"; }).join("") + "</table></div>" +
        '<div class="lc-row"><button type="button" class="lc-b" data-scp>📋 Copier les notes (Pronote)</button><span class="lc-mut" data-smsg style="margin:0"></span></div>' +
        '<p class="lc-mut">Leçons : moyenne des notes de leçon de la période choisie. Évaluations : note du protocole et de tes modalités notées (moyenne). Parts réglables dans ⚙ Réglages → 🎛 Paramètres (Notes et évaluation).</p>'; }
    function seqBind(D, X) { var b = ov.querySelector("[data-scp]"); if (!b) return; b.onclick = function () { var t = seqRows(D, X).filter(function (r) { return r.sc != null; }).map(function (r) { return r.e.n + "\t" + n20(Math.round(r.sc * 80) / 4); }).join("\n"); if (!t) return;
      try { navigator.clipboard.writeText(t).then(function () { ov.querySelector("[data-smsg]").textContent = "✓ Copié."; }, function () { prompt("Copie :", t); }); } catch (e) { prompt("Copie :", t); } }; }
    function modNotesHtml(D) { var M = mods(cls); if (!M.length) return '<p class="lc-mut">Aucune modalité pour cette classe.</p><button type="button" class="lc-b p" data-modopen>🧪 Créer une modalité d\'évaluation</button>';
      return '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th>' + M.map(function (m) { return "<th>" + esc(m.nom) + " <small>/" + (m.total || 20) + "</small></th>"; }).join("") + "</tr>" +
        D.EL.map(function (e) { return "<tr><td><b>" + esc(e.n) + "</b></td>" + M.map(function (m) { var N = modNote(m, (modRes(m, cls).el || {})[e.k]); return "<td>" + (N ? n20(N.note) + ' <small class="lc-mut">D' + (degOf(N.sc) + 1) + "</small>" : "—") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>" +
        '<div class="lc-row"><button type="button" class="lc-b" data-modopen>🧪 Ouvrir mes modalités (évaluer, modifier)</button></div>'; }
    function protoHtml(D, X) {
      if (!X) return '<p class="lc-mut">Pas de grille d\'évaluation dans cette appli : le positionnement selon le protocole n\'est pas disponible.</p>';
      var cc = X.M.ccf(cls), FIN = /^AFL1\b|^AFLP[12]\b/i, codes = ((D.EL.filter(function (e) { return e.pr && e.pr.afl; })[0] || {}).pr || { afl: [] }).afl.map(function (a) { return a.code; });
      var CC = { escalade: "esc", badminton: "bad", crosstraining: "ct", orientation: "ori" }[APP];
      var h = '<div class="lc-row"><b>Protocole</b><select class="lc-sel" data-pv><option value="gt"' + (cc.voie !== "pro" ? " selected" : "") + '>🎓 Bac général</option><option value="pro"' + (cc.voie === "pro" ? " selected" : "") + '>🛠 Bac pro</option></select>' +
        '<span class="lc-mut" style="margin:0">' + (cc.voie === "pro" ? "Fin de séquence 12 pts (AFLP1 7 + AFLP2 5) · au fil de la séquence 8 pts sur 2 AFLP" : "Fin de séquence 12 pts (AFL1) · au fil de la séquence 8 pts (AFL2 + AFL3)") + ", répartition 4-4, 6-2 ou 2-6 choisie par l\'élève.</span>" +
        (CC ? '<a class="lc-b s" href="../ccf/" target="_top" style="text-decoration:none;display:inline-flex;align-items:center">📜 Protocole de l\'établissement (appli CCF) ↗</a>' : "") + "</div>";
      if (!codes.length) return h + '<p class="lc-mut">Aucun élève évalué ni auto-positionné pour l\'instant : évalue dans l\'onglet Évaluation (critères rattachés à un AFL), le positionnement apparaîtra ici.</p>';
      var tot = function (e, f) { var t = 0, ok = false; (e.pr.afl || []).forEach(function (a) { if (f(a.code) && a.ccf != null) { t += a.ccf; ok = true; } }); return ok ? t : null; };
      h += '<div style="overflow:auto"><table class="lc-tab"><tr><th>Élève</th>' + codes.map(function (c) { return "<th>" + esc(c) + (FIN.test(c) ? " <small>(fin)</small>" : " <small>(fil)</small>") + "</th>"; }).join("") + '<th>Répartition (fil)</th><th>🙋 Auto-pos.</th><th>Fin /12</th><th>Fil /8</th><th>Note /20</th><th>Source</th></tr>' +
        D.EL.map(function (e) { if (!e.pr || !e.pr.afl) return '<tr><td><b>' + esc(e.n) + '</b></td><td colspan="' + (codes.length + 6) + '" class="lc-mut">' + (e.st || "non évalué") + "</td></tr>";
          var ch = e.E ? X.M.choix(cls, e.E) : "4-4", fi = tot(e, function (c) { return FIN.test(c); }), fl = tot(e, function (c) { return !FIN.test(c); }), ap = e.ap && (e.ap.ev || e.ap.r || e.ap.m);
          return "<tr><td><b>" + esc(e.n) + "</b>" + (e.st ? ' <span class="lc-tag">' + esc(e.st) + "</span>" : "") + "</td>" + codes.map(function (c) { var a = e.pr.afl.filter(function (x) { return x.code === c; })[0];
              return "<td>" + (a && a.deg != null ? '<span class="lc-tag" style="background:' + ["#fbe3e3", "#fdf0d9", "#e1f0f9", "#def1e5"][a.deg] + '">D' + (a.deg + 1) + "</span> " + (a.ccf != null ? n20(a.ccf) + "/" + n20(a.ccfMax) : "") : "—") + "</td>"; }).join("") +
            '<td><select class="lc-sel" data-ch="' + esc(e.k) + '"' + (e.E ? "" : " disabled") + ">" + ["4-4", "6-2", "2-6"].map(function (o) { return "<option" + (o === ch ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></td>" +
            "<td>" + (ap ? "✓" : "—") + "</td><td>" + n20(fi) + "</td><td>" + n20(fl) + "</td><td><b>" + (e.pr.note != null ? n20(e.pr.note) : "—") + "</b></td><td class=\"lc-mut\">" + ({ eval: "évaluation", mixte: "évaluation + auto-pos.", auto: "auto-positionnement" }[e.pr.src] || "") + "</td></tr>"; }).join("") + "</table></div>" +
        '<div class="lc-row"><button type="button" class="lc-b" data-pcp>📋 Copier les notes (Pronote)</button><span class="lc-mut" data-pmsg style="margin:0"></span></div>' +
        '<p class="lc-mut">Interprétation du protocole : chaque critère de la grille compte pour son AFL. Fin de séquence : degré + position dans le degré. Fil de la séquence : barème officiel selon la répartition choisie. L\'enseignant garde la décision.</p>';
      return h; }
    function protoBind(D, X) { if (!X) return; var q = function (s) { return ov.querySelector(s); };
      var pv = q("[data-pv]"); if (pv) pv.onchange = function () { X.M.setCcf(cls, { on: true, voie: pv.value }); draw(); };
      ov.querySelectorAll("[data-ch]").forEach(function (sl) { sl.onchange = function () { var e = D.EL.filter(function (z) { return z.k === sl.dataset.ch; })[0]; if (e && e.E) { X.M.setChoix(cls, e.E, sl.value); draw(); } }; });
      var cp = q("[data-pcp]"); if (cp) cp.onclick = function () { var t = D.EL.filter(function (e) { return e.pr && e.pr.note != null; }).map(function (e) { return e.n + "\t" + n20(e.pr.note); }).join("\n"); if (!t) { q("[data-pmsg]").textContent = "Aucune note."; return; }
        try { navigator.clipboard.writeText(t).then(function () { q("[data-pmsg]").textContent = "✓ Notes copiées (élève, tabulation, note)."; }, function () { prompt("Copie :", t); }); } catch (er) { prompt("Copie :", t); } }; }
    draw();
  }
  if (/[?&]console=classe/.test(location.search) && !VUE) (function w(n) { if (window.EPSD && document.body && (window.EPSE_INST || n > 20)) { var m = location.search.match(/[?&]cls=([^&]+)/); clOpen({ cls: m ? decodeURIComponent(m[1]) : "", noClose: true }); return; } if (n < 60) setTimeout(function () { w(n + 1); }, 150); })(0);
  window.addEventListener("resize", function () { clearTimeout(studio.t); studio.t = setTimeout(function () { if (OV && OV.style.display !== "none" && EDIT && TAB === "lec") { saveEdit(); draw(); } }, 300); });


  /* ---- programmation d'après l'emploi du temps (appli EDT, EPSD.edtSlots) ---- */
  function edtSlots(c, n) { try { return window.EPSD && EPSD.edtSlots ? EPSD.edtSlots(c, CODE, Date.now(), n || 40) : null; } catch (e) { return null; } }
  function progPlan(c) {
    var S = edtSlots(c, 60); if (S === null) return null;
    var used = []; lecons().forEach(function (l) { (l.prog || []).forEach(function (p) { if (same(p.c, c)) used.push(p.at); }); });
    S = S.filter(function (x) { return !used.some(function (u) { return Math.abs(u - x.at) < 3600e3; }); });
    var L = lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, c) && !(l.prog || []).some(function (p) { return same(p.c, c); }); }); /* déjà programmée pour cette classe (à venir ou faite) : non reprise */
    var out = []; for (var i = 0; i < L.length && i < S.length; i++) out.push({ l: L[i], at: S[i].at });
    return { plan: out, rest: L.length - out.length, slots: S.length };
  }
  function autoProg(box) {
    if (!box) return; var CC = (SELC && SELC.length ? SELC : (cur() ? [cur().nom] : [])).slice();
    if (!CC.length) { var K = classes(); box.innerHTML = '<div class="lc-box"><b>📅 Pour quelle classe ?</b><div class="lc-row">' + (K.length ? K.map(function (c) { return '<button type="button" class="lc-b s" data-apc="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") : '<span class="lc-mut">Aucune classe : importe d\'abord ta liste.</span>') + "</div></div>";
      box.querySelectorAll("[data-apc]").forEach(function (b) { b.onclick = function () { SELC = [b.dataset.apc]; autoProg(box); }; }); return; }
    var P = CC.map(function (c) { return { c: c, r: progPlan(c) }; });
    if (P.every(function (x) { return x.r === null; })) { box.innerHTML = '<div class="lc-warn">Pas d\'emploi du temps sur cette tablette : ouvre l\'appli EDT (mode enseignant) et choisis ton prénom (« Qui es-tu ? »), puis reviens ici.</div>'; return; }
    var n = 0, h = '<div class="lc-box"><h3 style="margin-top:4px">📅 Programmer d\'après l\'emploi du temps</h3><p class="lc-mut">Les leçons validées, dans l\'ordre de la séquence, sont placées sur les prochains cours de ' + esc(NOM) + ' de la classe. Le jour venu, chacune s\'ouvre toute seule sur les tablettes élèves (compte à rebours avant). Déjà programmées et brouillons : non touchés.</p>';
    P.forEach(function (x) { var r = x.r; h += "<p><b>" + esc(x.c) + "</b></p>";
      if (!r) { h += '<p class="lc-mut">Pas d\'emploi du temps.</p>'; return; }
      if (!r.plan.length) { h += '<p class="lc-mut">' + (r.slots ? "Aucune leçon validée à programmer (toutes déjà programmées ?)." : "Aucun cours de " + esc(NOM) + " à venir dans l'emploi du temps.") + "</p>"; return; }
      n += r.plan.length; h += r.plan.map(function (p) { return '<div class="lc-row"><span class="lc-tag pg">📅 ' + esc(hm(p.at)) + "</span> " + esc(titreL(p.l)) + "</div>"; }).join("") + (r.rest > 0 ? '<p class="lc-mut">' + r.rest + " leçon(s) sans cours disponible dans l'emploi du temps.</p>" : ""); });
    h += '<div class="lc-row">' + (n ? '<button type="button" class="lc-b p" data-apok>✓ Programmer ces ' + n + " leçon(s)</button>" : "") + '<button type="button" class="lc-b" data-apx>Fermer</button></div></div>';
    box.innerHTML = h;
    box.querySelector("[data-apx]").onclick = function () { box.innerHTML = ""; };
    var ok = box.querySelector("[data-apok]"); if (ok) ok.onclick = function () { P.forEach(function (x) { if (!x.r) return; x.r.plan.forEach(function (p) { var l = get(KL, p.l.id) || p.l; l.prog = (l.prog || []).filter(function (q) { return !(same(q.c, x.c) && Math.abs(q.at - p.at) < 6e4); }); l.prog.push({ c: x.c, at: p.at }); put(KL, l); }); });
      box.innerHTML = '<div class="lc-box">✓ ' + n + " leçon(s) programmée(s). Elles s'ouvriront toutes seules à l'heure du cours.</div>"; setTimeout(draw, 1500); };
  }
  /* prochaine leçon programmée pour une classe (contrôle « Tout est prêt ? ») */
  function nextProg(c) { var best = null; lecons().forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (same(p.c, c) && p.at > Date.now() - 2 * 3600e3 && (!best || p.at < best.at)) best = { at: p.at, l: l }; }); }); return best; }
  /* ---- liste des leçons ---- */
  function drawList() {
    var L = lecons(), S = seqs(), br = L.filter(function (l) { return l.statut === "brouillon"; }).length, CC = classes();
    if (SELC === null) { var c0 = cur(); SELC = c0 ? [c0.nom] : []; }
    SELC = SELC.filter(function (c) { return CC.some(function (x) { return same(x, c); }); });
    var nd = docList().filter(function (d) { return d.use && !L.some(function (l) { return l.doc === d.id; }); }).length;
    /* barre des fiches : seuls les boutons choisis restent visibles, les autres vont dans ⋯ Plus (28/11/2026, demande de l'enseignant ; réglable :
       ⚙ Réglages → 🎛 Paramètres → Fiches de leçon → « lec_barre », un début d'intitulé par ligne) */
    var BAR = []; try { if (window.EPSP && EPSP.p) BAR = EPSP.p({ id: "lec_barre", sec: "Fiches de leçon", label: "Boutons visibles de la barre des fiches de leçon, un par ligne (les autres vont dans ⋯ Plus)", type: "list", def: ["Nouvelle leçon", "Importer mes leçons rédigées", "Mettre en fiches mes documents"] }) || []; } catch (e) {}
    var barN = function (t) { return String(t).replace(/^[^A-Za-zÀ-ÿ0-9]+/, "").trim().toLowerCase(); }, inBar = function (lab) { var l = barN(lab); return BAR.some(function (x) { x = barN(x); return x && l.indexOf(x) === 0; }); };
    var BTN = [['<button type="button" class="lc-b p" data-new>＋ Nouvelle leçon</button>', "Nouvelle leçon"], ['<button type="button" class="lc-b" data-ai>✨ Proposer avec Claude</button>', "Proposer avec Claude"]]
      .concat(trames().map(function (t, k) { return ['<button type="button" class="lc-b" data-trame="' + k + '" title="Trame proposée : ' + esc(t.nom) + '" aria-label="Trame proposée : ' + esc(t.nom) + '">📥 Trame proposée</button>', "Trame proposée"]; }))
      .concat(nd ? [['<button type="button" class="lc-b" data-imall>📥 Mettre en fiches mes documents (' + nd + ")</button>", "Mettre en fiches mes documents"]] : [])
      /* 🏦 Banque & apprentissages : seulement dans 📚 Bibliothèque (doublon retiré de cette barre, demande du 28/11/2026) */
      .concat([['<button type="button" class="lc-b" data-roles title="Fiches rôles à imprimer : mission, ce que je regarde, ce que je dis ; QR code vers une vidéo de démonstration">🎭 Fiches rôles</button>', "Fiches rôles"]])
      .concat([['<button type="button" class="lc-b" data-autoprog>📅 Programmer d\'après l\'emploi du temps</button>', "Programmer d'après l'emploi du temps"],
        ['<button type="button" class="lc-b" data-docs title="Tes leçons rédigées (Word, PDF, photo…) : dépose-les, puis « Mettre en fiches » les range selon ton modèle, dans la séquence de ton choix">📥 Importer mes leçons rédigées' + (docList().length ? " (" + docList().length + ")" : "") + "</button>", "Importer mes leçons rédigées"]])
      .concat(L.length ? [['<button type="button" class="lc-b" data-printseq>🖨 Imprimer une séquence</button>', "Imprimer une séquence"], ['<button type="button" class="lc-b" data-refall title="Toutes les fiches de l\'activité rangées selon ton modèle (importées de Word, de documents…)">🔁 Remettre en forme toutes les fiches</button>', "Remettre en forme toutes les fiches"]] : []);
    if (!BTN.some(function (b) { return inBar(b[1]); })) BAR = ["Nouvelle leçon"];
    var h = '<h2>Mes fiches de leçon</h2><p class="lc-mut">Fiches de leçon de ' + esc(NOM) + ". Les élèves ne voient que les leçons validées ✓, programmées ou lancées.</p>" +
      '<div class="lc-row">' + BTN.filter(function (b) { return inBar(b[1]); }).sort(function (a, b) { var p = function (z) { var l = barN(z[1]), k = -1; BAR.some(function (x, i) { x = barN(x); if (x && l.indexOf(x) === 0) { k = i; return true; } return false; }); return k; }; return p(a) - p(b); }).map(function (b) { return b[0]; }).join("") +
      '<details class="lc-more"><summary class="lc-b">⋯ Plus</summary><div>' + BTN.filter(function (b) { return !inBar(b[1]); }).map(function (b) { return b[0]; }).join("") + "</div></details></div>" +
      (CC.length ? '<div class="lc-box"><b>👥 Séquence par classe</b><p class="lc-mut" style="margin:2px 0 6px">Touche une ou plusieurs classes, puis « ＋ Attribuer » sur les leçons à leur proposer : chaque classe a sa propre séquence. Une classe sans leçon attribuée garde toutes les leçons.</p><div class="lc-row">' +
        CC.map(function (c) { var on = SELC.some(function (x) { return same(x, c); }); return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-selc="' + esc(c) + '" title="' + (vClasse(c) === "pro" ? "Voie professionnelle" : "Voie générale") + '">' + (on ? "✓ " : "") + esc(c) + "</button>"; }).join("") +
        (SELC.length ? '<button type="button" class="lc-b s" data-selc0>✕ Aucune</button>' : "") + "</div></div>" : "") +
      (br ? '<div class="lc-warn">✨ ' + br + " brouillon" + (br > 1 ? "s" : "") + " de Claude à relire : invisible" + (br > 1 ? "s" : "") + " pour les élèves tant que tu n'as pas validé.</div>" : "");
    h += '<div data-apbox></div>';
    if (!L.length) h += '<div class="lc-box">Aucune leçon pour l\'instant. Crée-en une, ou dépose tes documents (séquence, fiches de leçon) puis demande à Claude de les mettre en forme.</div>';
    function card(l, k) {
      var pg = (l.prog || []).filter(function (p) { return p.at > Date.now() - 3 * 3600e3; }).sort(function (a, b) { return a.at - b.at; })[0];
      var n = SELC.filter(function (c) { return expl(l, c); }).length, all0 = SELC.length && n === SELC.length;
      var sv = l.seq || "";
      return '<div class="lc-card" data-id="' + l.id + '"' + (SELC.length ? "" : ' data-dnd-l="' + esc(l.id) + '" data-dnd-seq="' + esc(sv) + '"') + '>' + (SELC.length ? "" : '<span class="lc-grip" title="Glisser dans une séquence">⠿</span>') + '<div class="t"><b>' + (k ? '<span class="lc-tag pg">' + k + "</span> " : "") + esc(titreL(l)) + (l.statut === "brouillon" ? '<span class="lc-tag br">✨ brouillon à relire</span>' : '<span class="lc-tag ok">✓ validée</span>') + (l.voie ? '<span class="lc-tag">' + (l.voie === "pro" ? "🛠 voie pro" : "🎓 voie GT") + "</span>" : "") + (pg ? '<span class="lc-tag pg">📅 ' + esc(pg.c) + " · " + esc(hm(pg.at)) + "</span>" : "") + "</b><small>" + esc(l.but || l.objM || "") + '</small><small style="display:block">👥 ' + esc(clsTxt(l)) + "</small></div>" +
        (SELC.length ? '<button type="button" class="lc-b s' + (all0 ? " p" : "") + '" data-att="' + l.id + '">' + (all0 ? "✓ Attribuée" : n ? "◐ " + n + "/" + SELC.length + " · compléter" : "＋ Attribuer") + "</button>" : "<span>›</span>") + "</div>";
    }
    if (SELC.length) {
      var A = L.filter(function (l) { return SELC.every(function (c) { return expl(l, c); }); }), O = L.filter(function (l) { return A.indexOf(l) < 0; });
      h += '<h3 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">📚 Séquence de ' + esc(SELC.join(" + ")) + " (" + A.length + " leçon" + (A.length > 1 ? "s" : "") + ")" + (A.length ? ' <button type="button" class="lc-b s" data-sqdup="@cls:' + esc(SELC.join("|")) + '" style="font-size:13px">⧉ Pour une autre classe</button>' : "") + "</h3>" + (A.length ? '<div class="lc-cards">' + A.map(function (l, i) { return card(l, "L" + (i + 1)); }).join("") + "</div>" : '<div class="lc-box">Aucune leçon attribuée : touche « ＋ Attribuer » sur les leçons ci-dessous.</div>');
      if (O.length) h += "<h3>Autres leçons</h3>" + '<div class="lc-cards">' + O.map(function (l) { return card(l); }).join("") + "</div>";
    } else { S.forEach(function (s) { var sv = s === "Sans séquence" ? "" : s;
      h += '<div data-dnd-s="' + esc(sv) + '"><h3 style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">📚 ' + esc(s) + (sv ? ' <button type="button" class="lc-b s" data-sqdup="' + esc(sv) + '" style="font-size:13px">⧉ Pour une autre classe</button>' : "") + "</h3>";
      h += '<div class="lc-cards">'; L.filter(function (l) { return (l.seq || "Sans séquence") === s; }).forEach(function (l) { h += card(l); }); h += "</div></div>";
    }); if (L.length) h += '<div data-dnd-new>＋ Nouvelle séquence</div>'; }
    var el = shell(h);
    var apb = el.querySelector("[data-autoprog]"); if (apb) apb.onclick = function () { autoProg(el.querySelector("[data-apbox]")); };
    var rlb = el.querySelector("[data-roles]"); if (rlb) rlb.onclick = function () { rolesSheets(); };
    el.querySelector("[data-new]").onclick = function () { var l = fromModel(S[S.length - 1] && S[S.length - 1] !== "Sans séquence" ? S[S.length - 1] : ""); l.cr = Date.now(); l.num = String(L.filter(function (x) { return x.seq === l.seq; }).length + 1); put(KL, l); EDIT = l.id; draw(); };
    el.querySelector("[data-ai]").onclick = function () { aiDialog(); };
    el.querySelector("[data-docs]").onclick = function () { TAB = "docs"; draw(); };
    el.querySelectorAll("[data-id]").forEach(function (c) { c.onclick = function () { EDIT = c.dataset.id; draw(); }; });
    if (!SELC.length) dndBind(el);

    el.querySelectorAll("[data-selc]").forEach(function (b) { b.onclick = function () { var c = b.dataset.selc; SELC = SELC.some(function (x) { return same(x, c); }) ? SELC.filter(function (x) { return !same(x, c); }) : SELC.concat([c]); draw(); }; });
    var s0 = el.querySelector("[data-selc0]"); if (s0) s0.onclick = function () { SELC = []; draw(); };
    el.querySelectorAll("[data-att]").forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var l = get(KL, b.dataset.att); if (!l) return; var allIn = SELC.every(function (c) { return expl(l, c); });
      var autres = l.voie ? SELC.filter(function (c) { return vClasse(c) !== l.voie; }) : []; if (!allIn && autres.length && !confirm("Cette leçon est écrite pour la " + (l.voie === "pro" ? "voie professionnelle (AFLP)" : "voie générale (AFL)") + ", mais " + autres.join(", ") + (autres.length > 1 ? " sont" : " est") + " en " + (l.voie === "pro" ? "voie générale" : "voie professionnelle") + ". L'attribuer quand même ?")) return;
      setCls(l, SELC, !allIn); put(KL, l); var y = OV.querySelector(".lc-body").scrollTop; draw(); OV.querySelector(".lc-body").scrollTop = y; }; });
    var im = el.querySelector("[data-imall]"); if (im) im.onclick = importAll;
    el.querySelectorAll("[data-trame]").forEach(function (b) { b.onclick = function () { addTrame(trames()[+b.dataset.trame]); }; });
    var bko = el.querySelector("[data-bankopen]"); if (bko) bko.onclick = function () { bankOpen(); };
    var pq = el.querySelector("[data-printseq]"); if (pq) pq.onclick = function () { var md = document.createElement("div"); md.className = "lc-modal";
      md.innerHTML = '<div><h2>🖨 Quelle séquence ?</h2><div class="lc-row">' + S.map(function (q, i) { return '<button type="button" class="lc-b" data-q="' + i + '">' + esc(q) + " (" + L.filter(function (l) { return (l.seq || "Sans séquence") === q; }).length + ")</button>"; }).join("") + '</div><div class="lc-row"><button type="button" class="lc-b" data-x>Annuler</button></div></div>';
      document.body.appendChild(md); md.querySelector("[data-x]").onclick = function () { md.remove(); };
      md.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { var q = S[+b.dataset.q]; md.remove(); printOpen(L.filter(function (l) { return (l.seq || "Sans séquence") === q; }), NOM + " · " + q); }; }); };
    var rfa = el.querySelector("[data-refall]"); if (rfa) rfa.onclick = refmtAll;
  }

  /* 🗂 Séquence (03/12/2026, demande de l'enseignant : « quand j'importe une fiche de séquence, un projet de séquence, j'aimerais un onglet qui me
     montre cette séquence et non pas juste l'enchaînement des leçons ; je clique et je vois ce que j'ai prévu leçon par leçon, je rajoute des leçons
     ou je modifie l'ordre ; ces leçons reliées aux fiches de leçon et aux leçons ; elles se déroulent, la leçon principale ouverte »).
     Segment commun « 🗂 Séquence » de l'onglet 📅 Séquence de toutes les applis d'activité (EPSLC.segs, ouvert d'office à l'arrivée sur l'onglet).
     En tête, la fiche de séquence (magasin eps.lcseq.<appli>.v1, « lq.<appli>| ») : objectifs, AFL, évaluation, notes, document source ; puis les
     leçons de la séquence dans l'ordre, repliées, la leçon principale (prochaine leçon de la classe) dépliée ; ✎ Fiche de leçon (la fiche commune),
     📋 Leçon (page détaillée de l'appli : window.epsSeqLecon(id fiche) → fonction), ↑ ↓ ou ⠿ pour l'ordre, ＋ pour insérer une leçon. */
  function ovTab() { return OV && OV.style.display !== "none" && OV.isConnected ? (EDIT && TAB !== "tech" ? "edit" : TAB) : ""; }
  function segMark() { try { if (window.EPST && EPST.cur && EPST.cur.mark && EPST.cur.cur === "seq") EPST.cur.mark("seq"); } catch (e) {} }
  /* segments communs de l'onglet 📅 Séquence, les mêmes dans toutes les applis d'activité : 🗂 Séquence · 📋 Leçons · (🔥 Échauffement) · 📘 Technique · (🎯 AFL · 💡 Idées)
     — les entrées entre parenthèses viennent de l'appli (Volley, Badminton) ; ord : -3 Séquence, -2.5 Leçons, -1.5 Échauffement, -1 Technique, -0.8 AFL, -0.7 Idées */
  function segs() { if (VUE) return []; var A = [{ seg: 1, ord: -3, ico: "🗂", label: "Séquence", get on() { var t = ovTab(); return t === "plan" || t === "lec" || (t === "edit" && (TAB === "plan" || TAB === "lec")); }, go: function () { open("plan"); segMark(); } }];
    /* 📋 Leçons : plus de segment en tête (06/12/2026) : les fiches sont dans 🗂 Séquence → 🧭 Trame · 📋 Leçons · ▶ Situations */
    if (!window.epsOwnTechSeg) A.push({ seg: 1, ord: -1, ico: "📘", label: "Techniques", get on() { return ovTab() === "tech"; }, go: function () { open("tech"); segMark(); } });
    /* 🔥 Échauffement (05/12/2026, demande de l'enseignant) : segment commun à toutes les activités = partie commune + partie spécifique ;
       Volley et Badminton gardent leur écran (window.epsOwnEchSeg), qui reprend la partie commune en tête (EPSLC.echCommunHtml) */
    if (!window.epsOwnEchSeg) A.push({ seg: 1, ord: -1.5, ico: "🔥", label: "Échauffement", get on() { return ovTab() === "ech"; }, go: function () { open("ech"); segMark(); } });
    return A; }
  /* ================= 🔥 Échauffement · 🎯 AFL · 💡 Idées, communs à toutes les activités (05/12/2026, demandes de l'enseignant :
     « une partie commune à toutes les activités et une partie spécifique », AFL et Idées rangés dans ⋯ Plus et généralisés) ================= */
  var ECH_DEF = ["Course progressive : 3 à 5 min (pas chassés, pas croisés, talons-fesses, montées de genoux)", "Mobilisation articulaire : chevilles, genoux, hanches, épaules, poignets, nuque", "Gainage : planche de face et de côté, 2 × 20 s", "Accélérations progressives : 3 × 15 m"];
  /* partie commune : paramètre « ech_commun » ; la dernière version enregistrée dans n'importe quelle appli vaut pour toutes */
  function echCommun() { try { if (window.EPSP) EPSP.reg({ id: "ech_commun", sec: "Échauffement", label: "Partie commune à toutes les activités (une étape par ligne ; la dernière version modifiée vaut pour toutes les activités)", type: "list", def: ECH_DEF }); } catch (e) {}
    var loc = echLocal(); if (loc.length) return loc; /* version propre à cette activité */
    var I = (jget("eps.param.v1", {}) || {}).items || {}, best = null; Object.keys(I).forEach(function (k) { var o = I[k]; if (/\|ech_commun$/.test(k) && o && !o.del && Array.isArray(o.v) && (!best || (o.u || 0) > (best.u || 0))) best = o; });
    return best ? best.v.map(String).filter(Boolean) : ECH_DEF.slice(); }
  /* 05/12/2026 (demande de l'enseignant) : la partie commune se désactive par activité (« ech_commun_on ») ou se modifie pour cette activité
     seulement (« ech_commun_local », vide = la version commune) */
  function echOn() { try { return !window.EPSP || EPSP.p({ id: "ech_commun_on", sec: "Échauffement", label: "Partie commune affichée dans cette activité (1 = oui, 0 = non)", type: "number", def: 1 }) !== 0; } catch (e) { return true; } }
  function echLocal() { try { var v = window.EPSP ? EPSP.p({ id: "ech_commun_local", sec: "Échauffement", label: "Partie commune modifiée pour cette activité seulement (vide = version commune à toutes les activités)", type: "list", def: [] }) : []; return Array.isArray(v) ? v.map(String).filter(Boolean) : []; } catch (e) { return []; } }
  function echSpecDef(B) { var L = ((B && B.ECH && B.ECH[CODE]) || []).map(function (t) { var m = String(t).split(/\. (?=\d+ min :)/); return m.length > 1 ? m[m.length - 1] : ""; }).filter(Boolean); return L.length ? L : []; }
  function echSpec(B) { var d = echSpecDef(B); try { return window.EPSP ? EPSP.p({ id: "ech_spec", sec: "Échauffement", label: "Partie spécifique à " + NOM + " (une étape par ligne)", type: "list", def: d }) : d; } catch (e) { return d; } }
  function echCommunHtml() { css(); var on = echOn(), loc = echLocal().length;
    if (!on) return '<div class="lc-box" data-echc><div class="lc-row" style="margin:0"><span class="lc-mut" style="flex:1">🌐 Partie commune désactivée dans ' + esc(NOM) + '</span><button type="button" class="lc-b s" data-echon>✓ La réactiver</button></div></div>';
    return '<div class="lc-box" data-echc><div class="lc-row" style="margin:0"><h3 style="flex:1;margin:4px 0">🌐 Partie commune · ' + (loc ? "modifiée pour " + esc(NOM) : "toutes les activités") + '</h3><button type="button" class="lc-b s" data-echce>✎ Modifier</button><button type="button" class="lc-b s" data-echoff>🚫 Désactiver ici</button></div><ol style="margin:6px 0 2px;padding-left:22px">' + echCommun().map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol><p class="lc-mut" style="margin:4px 0 0">' + (loc ? "Version propre à " + esc(NOM) + " : les autres activités gardent la version commune." : "La même dans toutes les activités, sauf celles où tu l'as modifiée ou désactivée.") + "</p></div>"; }
  function echEdit(id, titre, L, after) { var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div style="max-width:720px;width:100%"><h2 style="margin:0 0 8px">' + esc(titre) + '</h2><p class="lc-mut">Une étape par ligne.</p><textarea class="lc-sel" data-et rows="8" style="width:100%;font-size:16px">' + esc(L.join("\n")) + '</textarea>' + (id === "ech_commun" ? '<div class="lc-row" style="margin:8px 0 0"><button type="button" class="lc-b s" data-sc="all" aria-pressed="' + !echLocal().length + '">🌐 Pour toutes les activités</button><button type="button" class="lc-b s" data-sc="loc" aria-pressed="' + !!echLocal().length + '">🎯 Pour ' + esc(NOM) + ' seulement</button></div>' : "") + '<div class="lc-row"><button type="button" class="lc-b p" data-ok>✓ Enregistrer</button><button type="button" class="lc-b" data-def>↺ D\'origine</button><button type="button" class="lc-b" data-x>Annuler</button></div></div>';
    document.body.appendChild(md); var cl = function () { md.remove(); };
    md.querySelector("[data-x]").onclick = cl;
    md.querySelector("[data-def]").onclick = function () { if (id === "ech_commun" && echLocal().length) { try { EPSP.set("ech_commun_local", null); } catch (e) {} cl(); after(); return; } try { EPSP.set(id, null); if (id === "ech_commun") { var S0 = jget("eps.param.v1", null); if (S0 && S0.items) { Object.keys(S0.items).forEach(function (k) { if (/\|ech_commun$/.test(k) && !S0.items[k].del) { S0.items[k] = { id: k, del: 1, u: Math.max(Date.now(), (S0.items[k].u || 0) + 1) }; S0.pend = S0.pend || {}; S0.pend[k] = S0.items[k].u; } }); jset("eps.param.v1", S0); } } } catch (e) {} cl(); after(); };
    var SC = echLocal().length ? "loc" : "all"; md.querySelectorAll("[data-sc]").forEach(function (b) { b.onclick = function () { SC = b.dataset.sc; md.querySelectorAll("[data-sc]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
    md.querySelector("[data-ok]").onclick = function () { var v = md.querySelector("[data-et]").value.split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      try { if (id === "ech_commun" && SC === "loc") EPSP.set("ech_commun_local", v.length ? v : null); else { EPSP.set(id, v.length ? v : null); if (id === "ech_commun") EPSP.set("ech_commun_local", null); } } catch (e) {} cl(); after(); }; }
  function echBind(root, redraw) { var b = root.querySelector("[data-echce]"); if (b) b.onclick = function () { echEdit("ech_commun", "🌐 Échauffement · partie commune", echCommun(), redraw); };
    b = root.querySelector("[data-echoff]"); if (b) b.onclick = function () { try { EPSP.set("ech_commun_on", 0); } catch (e) {} redraw(); };
    b = root.querySelector("[data-echon]"); if (b) b.onclick = function () { try { EPSP.set("ech_commun_on", null); } catch (e) {} redraw(); }; }
  function drawEch() { var el = shell('<h2>🔥 Échauffement · ' + esc(NOM) + '</h2><div data-eh><p class="lc-mut">Chargement…</p></div>'), h = el.querySelector("[data-eh]");
    bqLoad().then(function (B) { if (!h.isConnected) return; var S = echSpec(B), c = cur(), L = c ? lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, c.nom); }) : lecons().filter(function (l) { return l.statut !== "brouillon"; }), m = L.length ? planMain(L, c && c.nom) : null, E = (B && B.ECH && B.ECH[CODE]) || [], D = (B && B.DUR) || [8, 12, 15];
      h.innerHTML = echCommunHtml() +
        '<div class="lc-box"><div class="lc-row" style="margin:0"><h3 style="flex:1;margin:4px 0">🎯 Partie spécifique · ' + esc(NOM) + '</h3><button type="button" class="lc-b s" data-eshe>✎ Modifier</button></div>' + (S.length ? '<ol style="margin:6px 0 2px;padding-left:22px">' + S.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" : '<p class="lc-mut">Rien encore : touche ✎ Modifier.</p>') +
        (window.epsEchApp && epsEchApp.open ? '<div class="lc-row"><button type="button" class="lc-b p" data-eapp>' + esc(epsEchApp.label || "🔥 Échauffement de l'activité") + "</button></div>" : "") + "</div>" +
        (m && m.ech ? '<div class="lc-box"><h3 style="margin:4px 0">📝 Dans la fiche de la leçon · ' + esc(titreL(m)) + '</h3><div class="lc-pre" style="white-space:pre-wrap">' + esc(m.ech) + "</div></div>" : "") +
        (E.length ? '<details class="lc-box"><summary style="cursor:pointer;font-weight:800">📚 Échauffements types · 8, 12, 15 min</summary>' + E.map(function (t, i) { return '<div style="margin:8px 0"><b>' + (D[i] || "") + ' min</b><div class="lc-pre" style="white-space:pre-wrap;font-size:14px">' + esc(t) + "</div></div>"; }).join("") + "</details>" : "");
      echBind(h, drawEch);
      var eb = h.querySelector("[data-eshe]"); if (eb) eb.onclick = function () { echEdit("ech_spec", "🎯 Échauffement · partie spécifique à " + NOM, S, drawEch); };
      var ea = h.querySelector("[data-eapp]"); if (ea) ea.onclick = function () { close(); try { epsEchApp.open(); } catch (e) {} }; }); }
  /* ================= 🧩 Groupes de la classe (onglet 👥 Classe, segment commun « 🧩 Groupes », 05/12/2026, demande de l'enseignant :
     « d'un clic voir les élèves et la façon dont ils ont constitué les groupes ») : groupes actuels de l'appli (window.epsGroupes(classe),
     sinon groupes de l'évaluation, sinon groupes du jour), élèves sans groupe, puis l'historique de constitution (eps.grphist.v1, epsGroupesLog). */
  var GRSRC = { jour: "🧑‍🏫 Groupes du jour faits par l'enseignant (📅 Leçon du jour)", niv: "🧩 Niveaux & groupes (proposition automatique)", equipes: "📱 Équipes de l'appli", groupes: "📱 Groupes de l'appli" };
  function grSrc(s) { s = String(s || ""); if (GRSRC[s]) return GRSRC[s]; if (/^g/.test(s) || /^step:/.test(s)) return "📱 Groupe formé sur une tablette d'élèves"; return "📱 Constitués dans l'appli"; }
  function grNow(cls) { var G = null;
    try { if (typeof window.epsGroupes === "function") G = window.epsGroupes(cls); } catch (e) { G = null; }
    if (!(Array.isArray(G) && G.length)) { try { var I = (window.EPSE_INST || []).filter(function (x) { return x && x.A && x.A.app === CODE && typeof x.A.groups === "function"; })[0];
      if (I) { var L = I.A.groups(cls) || []; G = L.map(function (g) { return { nom: g.nom, membres: (g.membres || (g.eleves || []).map(function (E) { var n = I.A.name ? I.A.name(E) : E; return typeof n === "string" ? n : ((n.prenom || "") + " " + (n.nom || "")).trim(); })) }; }).filter(function (g) { return g.membres.length; }); } } catch (e) { G = null; } }
    if (!(Array.isArray(G) && G.length)) { var J = null; try { J = window.epsGroupesJour && epsGroupesJour(cls); } catch (e) {} if (Array.isArray(J)) G = J.map(function (g, i) { return { nom: "Groupe " + (i + 1), membres: g, jour: 1 }; }); }
    return Array.isArray(G) ? G : []; }
  function groupesPanel(el, cls) { css(); cls = cls || (cur() || {}).nom || ""; var R = roster(cls) || [], G = grNow(cls);
    var nk = function (x) { return String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" "); };
    var pris = {}; G.forEach(function (g) { (g.membres || []).forEach(function (n) { pris[nk(n)] = 1; }); }); var sans = R.filter(function (n) { return !pris[nk(n)]; });
    var H = all("eps.grphist.v1").filter(function (h) { return h.app === APP && same(h.cls, cls) && h.g && h.g.length; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).slice(0, 10);
    var dt = function (t) { try { return new Date(t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + " · " + new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } };
    var sig = function (g) { return JSON.stringify((g || []).map(function (x) { return x.map(nk).sort(); }).sort()); };
    var chip = function (n) { return '<span style="display:inline-block;margin:2px 6px 2px 0;padding:3px 8px;background:#F3F1EC;border-radius:4px">' + esc(n) + "</span>"; };
    el.innerHTML = '<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🧩 Groupes · ' + esc(cls || "choisis une classe") + "</h2>" +
      (typeof window.epsGroupesOpen === "function" ? '<button type="button" class="lc-b p" data-gmod>✎ Modifier les groupes</button>' : "") +
      '<button type="button" class="lc-b" data-gjour>📅 Groupes du jour</button><button type="button" class="lc-b" data-gniv>🧩 Niveaux & groupes</button></div>' +
      (!cls ? '<p class="lc-mut">Choisis une classe dans 👥 du bandeau.</p>' :
      '<div class="lc-box"><h3 style="margin:4px 0">Groupes actuels' + (G.length && G[0].jour ? " (groupes du jour)" : "") + ' <span class="lc-mut" style="font-weight:500">· ' + G.length + " groupe" + (G.length > 1 ? "s" : "") + "</span></h3>" +
        (G.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:6px">' + G.map(function (g) { return '<div style="border:1px solid #E6E1D6;border-left:4px solid ' + COL + ';border-radius:4px;padding:8px 10px"><b>' + esc(g.nom || "Groupe") + '</b> <span class="lc-mut">· ' + (g.membres || []).length + "</span><div style=\"margin-top:4px\">" + (g.membres || []).map(chip).join("") + "</div></div>"; }).join("") + "</div>" : '<p class="lc-mut">Pas encore de groupe pour cette classe.</p>') +
        (sans.length && G.length ? '<p style="margin:10px 0 2px"><b>Sans groupe (' + sans.length + ")</b></p><div>" + sans.map(chip).join("") + "</div>" : "") + "</div>" +
      '<div class="lc-box"><h3 style="margin:4px 0">Comment les groupes ont été constitués</h3>' + (H.length ? H.map(function (h, i) { var nx = H[i + 1], same0 = nx && sig(nx.g) === sig(h.g);
          return '<details style="border-top:1px solid #EFEBE3;padding:6px 0"' + (i ? "" : " open") + '><summary style="cursor:pointer"><b>' + esc(dt(h.at)) + "</b> · " + esc(grSrc(h.src)) + ' <span class="lc-mut">· ' + h.g.length + " groupe" + (h.g.length > 1 ? "s" : "") + (nx ? (same0 ? " · inchangés" : " · composition changée") : "") + "</span></summary>" +
            h.g.map(function (g, j) { return '<div style="margin:4px 0"><b>' + (j + 1) + ".</b> " + g.map(esc).join(", ") + "</div>"; }).join("") + "</details>"; }).join("") : '<p class="lc-mut">Aucune constitution enregistrée pour cette classe dans ' + esc(NOM) + ".</p>") + "</div>");
    var b = el.querySelector("[data-gmod]"); if (b) b.onclick = function () { try { window.epsGroupesOpen(cls); } catch (e) {} };
    b = el.querySelector("[data-gjour]"); if (b) b.onclick = function () { open("live", cls); };
    b = el.querySelector("[data-gniv]"); if (b) b.onclick = function () { if (window.EPSGR) EPSGR.open({ dir: APP, cls: cls, tab: "grp", onClose: function () { if (el.isConnected) groupesPanel(el, cls); } }); }; }
  function drawAfl() { var el = shell('<h2>🎯 AFL · ' + esc(NOM) + '</h2><div data-ah><p class="lc-mut">Chargement…</p></div>'), h = el.querySelector("[data-ah]");
    var need = []; if (!window.EPSREF) need.push(loadJS(BASE + "eps-ref.js").catch(function () {})); need.push(bqLoad());
    Promise.all(need).then(function () { if (!h.isConnected) return; var B = window.EPSBQ, ca = B && B.CA[CODE], c = cur(), v0 = c ? vClasse(c.nom) : "gt", vo = drawAfl.v || v0, R = window.EPSREF;
      var L = R && ca ? R.aflList(vo, ca) : [], cr = []; try { var I = (window.EPSE_INST || []).filter(function (x) { return x && x.A && x.A.app === CODE; })[0]; var G = I && (I.A.gridFor && c ? I.A.gridFor(c.nom) : I.A.grid()); cr = (G && G.criteres) || []; } catch (e) {}
      var sq = null; try { var m = planMain(c ? lecons().filter(function (l) { return forCls(l, c.nom); }) : lecons(), c && c.nom); if (m) sq = sqGet(m.seq || "Sans séquence"); } catch (e) {}
      var el2 = (B && B.AFL && B.AFL[vo === "pro" ? "pro" : "gt"] || {})[ca] || [];
      h.innerHTML = '<div class="lc-row" style="margin:0 0 8px"><button type="button" class="lc-b s" data-av="gt" aria-pressed="' + (vo !== "pro") + '">Lycée général</button><button type="button" class="lc-b s" data-av="pro" aria-pressed="' + (vo === "pro") + '">Lycée professionnel</button>' + (ca ? '<span class="lc-mut">' + esc(ca) + "</span>" : "") + "</div>" +
        (sq && (sq.afl || sq.afl1 || sq.afl2 || sq.afl3) ? '<div class="lc-box"><h3 style="margin:4px 0">📌 AFL visés dans la séquence « ' + esc(sq.seq) + ' »</h3><div class="lc-pre" style="white-space:pre-wrap">' + esc([sq.afl1 && "AFL 1 : " + sq.afl1, sq.afl2 && "AFL 2 : " + sq.afl2, sq.afl3 && "AFL 3 : " + sq.afl3, sq.afl].filter(Boolean).join("\n")) + "</div></div>" : "") +
        (L.length ? L.map(function (a, i) { var C = cr.filter(function (x) { return String(x.afl || "").toUpperCase().replace(/\s+/g, "").indexOf(a.code) === 0; });
          return '<div class="lc-box"><h3 style="margin:4px 0">' + esc(a.code) + "</h3><p style=\"margin:4px 0\">" + esc(a.t) + "</p>" + (el2[i] ? '<p class="lc-mut" style="margin:4px 0">🧑‍🎓 Pour l\'élève : ' + esc(el2[i]) + "</p>" : "") +
            (C.length ? '<p style="margin:6px 0 2px"><b>Mes critères :</b></p><ul style="margin:0;padding-left:20px">' + C.map(function (x) { return "<li>" + esc(x.nom || x.t || "") + (x.max != null ? ' <span class="lc-mut">· ' + esc(String(x.max)) + " pts</span>" : "") + "</li>"; }).join("") + "</ul>" : "") + "</div>"; }).join("") : '<p class="lc-mut">Textes officiels indisponibles pour cette activité.</p>');
      h.querySelectorAll("[data-av]").forEach(function (b) { b.onclick = function () { drawAfl.v = b.dataset.av; drawAfl(); }; }); }); }
  function drawIdees() { var el = shell('<h2>💡 Idées · ' + esc(NOM) + '</h2><div data-ih><p class="lc-mut">Chargement…</p></div>'), h = el.querySelector("[data-ih]");
    bqLoad().then(function (B) { if (!h.isConnected) return; var X = []; try { X = (typeof window.epsIdees === "function" ? epsIdees() : []) || []; } catch (e) {}
      var IND = (B && B.IND && B.IND[CODE]) || [], RO = (B && B.ROLES && B.ROLES[CODE]) || [], RR = (window.EPS_REMED_REF && EPS_REMED_REF[APP]) || [];
      var card = function (t, d, act) { return '<div class="lc-box"><h3 style="margin:4px 0">' + t + "</h3>" + d + (act || "") + "</div>"; };
      h.innerHTML = (X.length ? X.map(function (x, i) { return card(esc(x.t), "<p style=\"margin:4px 0\">" + esc(x.d || "") + "</p>", x.go ? '<div class="lc-row"><button type="button" class="lc-b s" data-ix="' + i + '">' + esc(x.lab || "Ouvrir") + "</button></div>" : ""); }).join("") : "") +
        (IND.length ? card("📈 Indicateurs de performance", '<p class="lc-mut" style="margin:4px 0">Relevés simples par les élèves, à cocher dans une fiche de leçon (« 📈 Indicateurs »).</p><ul style="margin:0;padding-left:20px">' + IND.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>") : "") +
        (RO.length ? card("🎭 Rôles à faire tenir", '<ul style="margin:0;padding-left:20px">' + RO.map(function (r) { return "<li><b>" + esc(r.n || r.nom || r.t || "") + "</b> " + esc(r.m || r.mission || "") + "</li>"; }).join("") + "</ul>", '<div class="lc-row"><button type="button" class="lc-b s" data-iro>🎭 Fiches rôles</button></div>') : "") +
        (RR.length ? card("🎯 Remédiations vérifiées", '<ul style="margin:0;padding-left:20px">' + RR.map(function (x) { return "<li>" + esc(x.t || x.titre || "") + (x.ap ? ' <span class="lc-mut">· ' + esc(x.ap) + "</span>" : "") + "</li>"; }).join("") + "</ul>", '<div class="lc-row"><button type="button" class="lc-b s" data-ibq>🏦 Banque & apprentissages</button></div>') : "") +
        card("🧩 Organisation", "<p style=\"margin:4px 0\">Groupes de niveau ou affinitaires, rotations minutées, tablette par groupe, coach désigné, ✅ On a fini : tout se règle dans 📅 Leçon du jour.</p>");
      h.querySelectorAll("[data-ix]").forEach(function (b) { b.onclick = function () { var x = X[+b.dataset.ix]; close(); try { x.go(); } catch (e) {} }; });
      var r = h.querySelector("[data-iro]"); if (r) r.onclick = function () { try { if (typeof rolesSheets === "function") rolesSheets(); else bankOpen(); } catch (e) {} };
      var q = h.querySelector("[data-ibq]"); if (q) q.onclick = function () { try { bankOpen(); } catch (e) {} }; }); }
  var KSQ = "eps.lcseq." + APP + ".v1", PLANSEQ = null, PLANOPEN = {}, PLANED = false;
  /* 🗂 fiche de séquence = le projet de séquence de l'enseignant (06/12/2026, son modèle : CA, AFL 1-2-3, temps de pratique, axes de
     transformation moteur / méthodo / social, démarche d'enseignement, évaluation des AFL) ; anciennes rubriques (obj, afl, eval) gardées */
  var SQF = [["tps", "⏱ Temps de pratique", "ex. 8 leçons soit 16 heures de pratique"], ["afl1", "📌 AFL 1", "Attendu de fin de lycée 1, tel que tu le vises"], ["afl2", "📌 AFL 2", ""], ["afl3", "📌 AFL 3", ""],
    ["axM", "🎯 Axe moteur", "Transformation prioritaire visée"], ["axMe", "🎯 Axe méthodologique", ""], ["axS", "🎯 Axe social", ""], ["dem", "🧭 Démarche d'enseignement", ""],
    ["ev1", "🏁 Évaluation AFL 1", ""], ["ev2", "🏁 Évaluation AFL 2", ""], ["ev3", "🏁 Évaluation AFL 3", ""], ["obj", "🎯 Objectifs, problématique", ""], ["afl", "📌 AFL (ancienne rubrique)", ""], ["eval", "🏁 Évaluation prévue", ""], ["notes", "📝 Notes", "Installations, matériel, particularités des classes…"]];
  var SQF_OLD = { obj: 1, afl: 1, eval: 1 };
  function sqId(s) { return "s|" + nn(s || "Sans séquence"); }
  function sqGet(s) { return get(KSQ, sqId(s)) || { id: sqId(s), seq: s }; }
  function sqLecs(s) { return lecons().filter(function (l) { return (l.seq || "Sans séquence") === s; }); }
  function dayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function progFor(l, c) { return (l.prog || []).filter(function (p) { return !c || same(p.c, c); }).map(function (p) { return { c: p.c, at: +new Date(p.at) || 0 }; }).filter(function (p) { return p.at; }).sort(function (a, b) { return a.at - b.at; }); }
  function lDone(l, c) { var t0 = dayStart(); return progFor(l, c).some(function (p) { return p.at < t0; }); }
  function lNext(l, c) { var t0 = dayStart(); return progFor(l, c).filter(function (p) { return p.at >= t0; })[0] || null; }
  function planMain(L, c) { var A = c ? L.filter(function (l) { return forCls(l, c); }) : L; if (!A.length) A = L;
    return A.filter(function (l) { return lNext(l, c); })[0] || A.filter(function (l) { return !lDone(l, c); })[0] || A[A.length - 1] || null; }
  function planSeqDef() { var S = pseqs(), c = cur(); if (!S.length) return null; if (PLANSEQ && S.indexOf(PLANSEQ) >= 0) return PLANSEQ;
    if (c) { var m = planMain(lecons().filter(function (l) { return forCls(l, c.nom) && !isBankSeq(l.seq); }), c.nom); if (m) return m.seq || "Sans séquence"; }
    return S.filter(function (s) { return s !== "Sans séquence"; })[0] || S[0]; }
  function cut(t, n) { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
  function lines(t) { return String(t || "").split(/\n+/).map(function (x) { return x.replace(/^[-•*·]\s*/, "").trim(); }).filter(Boolean); }
  function planCss() { if (document.getElementById("lc-plan-css")) return; var st = document.createElement("style"); st.id = "lc-plan-css";
    st.textContent = ".lc-pvt{display:flex;margin:0}.lc-pvt>button{min-height:44px;padding:4px 16px;border:1px solid #D8D2C4;background:#fff;color:#14171C;margin:0 0 0 -1px;font:700 15px system-ui,sans-serif;cursor:pointer;border-radius:0}.lc-pvt>button:first-child{margin:0;border-radius:4px 0 0 4px}.lc-pvt>button:last-child{border-radius:0 4px 4px 0}.lc-pvt>button.on{background:" + COL + ";border-color:" + COL + ";color:#fff;position:relative}" +
      ".lc-pl>.lc-plh{width:auto;min-width:0}" +
      ".lc-sqh{background:#fff;border:1px solid #E6E1D6;border-left:5px solid " + COL + ";border-radius:4px;padding:14px 16px;margin:0 0 12px}" +
      ".lc-sqh h2{margin:0 0 2px;font-size:22px}.lc-sqg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px 18px;margin:10px 0 4px}" +
      ".lc-sqg>div b{display:block;font-size:12.5px;color:#5A5F68;letter-spacing:.02em}.lc-sqg>div p{margin:2px 0 0;white-space:pre-line}" +
      ".lc-sqs{display:flex;flex-wrap:wrap;gap:0;margin:0 0 12px}.lc-sqs>button{border:1px solid #D9D3C7;background:#fff;font:700 14px system-ui;padding:9px 14px;margin:0 -1px 0 0;cursor:pointer;white-space:nowrap}" +
      ".lc-sqs>button.on{background:" + COL + ";border-color:" + COL + ";color:#fff}.lc-sqs>button:first-child{border-radius:4px 0 0 4px}.lc-sqs>button:last-child{border-radius:0 4px 4px 0}" +
      ".lc-pl{background:#fff;border:1px solid #E6E1D6;border-radius:4px;margin:0 0 8px}.lc-pl.main{border-color:" + COL + ";box-shadow:0 0 0 1px " + COL + "}" +
      ".lc-plh{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;text-align:left;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}" +
      ".lc-plh .n{flex:0 0 40px;height:40px;border-radius:4px;background:#14171C;color:#fff;font-weight:900;font-size:18px;display:flex;align-items:center;justify-content:center}" +
      ".lc-pl.done .lc-plh .n{background:#2E9E5B}.lc-pl.main .lc-plh .n{background:" + COL + "}.lc-pl.br .lc-plh .n{background:#B88A00}" +
      ".lc-plh .tt{flex:1;min-width:0;display:flex;flex-direction:column}.lc-plh .tt b{font-size:16.5px}.lc-plh .tt small{color:#6A6F78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".lc-plh .bd{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;font-size:12.5px;color:#6A6F78}.lc-plh .ch{font-size:22px;color:#8A8F98;width:24px;text-align:center}" +
      ".lc-plb{padding:2px 16px 14px 64px;border-top:1px solid #EFEBE3}.lc-plb h4{margin:12px 0 4px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:" + COL + "}" +
      ".lc-plb ul{margin:2px 0;padding-left:20px}.lc-plb li{margin:2px 0}.lc-plb .si{border-left:3px solid #E6E1D6;padding:4px 0 4px 10px;margin:6px 0}.lc-plb .si small{display:block;color:#6A6F78}" +
      ".lc-pla{display:flex;flex-wrap:wrap;gap:0;margin-top:12px}.lc-pla .lc-b{border-radius:0;margin:0 -1px 0 0}.lc-pla .lc-b:first-child{border-radius:4px 0 0 4px}.lc-pla .lc-b:last-child{border-radius:0 4px 4px 0}" +
      ".lc-plh .lc-grip{margin:-10px -4px -10px -6px}@media(max-width:700px){.lc-plb{padding-left:14px}.lc-plh .bd{display:none}}";
    (document.head || document.documentElement).appendChild(st); }
  function planBody(l) {
    var h = "", o = [["objM", "moteur"], ["objMe", "méthodologique"], ["objS", "social"]].filter(function (x) { return l[x[0]]; });
    if (o.length) h += "<h4>Objectifs</h4><ul>" + o.map(function (x) { return "<li><b>" + x[1] + " :</b> " + esc(l[x[0]]) + "</li>"; }).join("") + "</ul>";
    if (l.but) h += "<h4>But</h4><p style=\"margin:2px 0;white-space:pre-line\">" + esc(l.but) + "</p>";
    if (l.ech) h += "<h4>Échauffement</h4><p style=\"margin:2px 0\">" + esc(cut(l.ech, 260)) + "</p>";
    var S = (l.sits || []).filter(function (s) { return s && (s.t || s.cons); });
    if (S.length) h += "<h4>Situations (" + S.length + ")</h4>" + S.map(function (s, i) { var cr = lines(s.crQ).concat(lines(s.crQl)); return '<div class="si"><b>' + (i + 1) + ". " + esc(s.t || "Situation " + (i + 1)) + "</b>" + (s.cons ? "<small>" + esc(cut(s.cons, 220)) + "</small>" : "") + (cr.length ? "<small>✅ " + esc(cut(cr.join(" · "), 160)) + "</small>" : "") + "</div>"; }).join("");
    if (l.rem) h += "<h4>Remise en action</h4><p style=\"margin:2px 0\">" + esc(cut(l.rem, 220)) + "</p>";
    if (l.bilan) h += "<h4>Bilan</h4><p style=\"margin:2px 0\">" + esc(cut(l.bilan, 220)) + "</p>";
    if (!h) h = '<p class="lc-mut" style="margin:10px 0 0">Rien d\'écrit pour l\'instant : « ✎ Fiche de leçon » pour la remplir.</p>';
    return h; }
  function drawPlan() {
    planCss(); var S = pseqs(), c = cur(), cn = c && c.nom, s0 = planSeqDef(); PLANSEQ = s0;
    var h = '<h2>🗂 Séquence</h2>';
    if (!S.length) {
      h += '<div class="lc-sqh"><h2>Aucune séquence pour l\'instant</h2><p class="lc-mut">Importe ta fiche de séquence (projet de séquence, leçons rédigées : Word, PDF, photo…) : elle est mise en fiches de leçon, dans l\'ordre, et apparaît ici. Tu peux aussi partir d\'une séquence vide.</p><div class="lc-pla"><button type="button" class="lc-b p" data-pimp>📥 Importer ma fiche de séquence</button><button type="button" class="lc-b" data-pnew>＋ Nouvelle séquence</button>' + (trames().length ? '<button type="button" class="lc-b" data-ptr>📥 Trame proposée</button>' : "") + "</div></div>";
      var e0 = shell(h); e0.querySelector("[data-pimp]").onclick = function () { TAB = "docs"; draw(); }; e0.querySelector("[data-pnew]").onclick = planNewSeq;
      var t0 = e0.querySelector("[data-ptr]"); if (t0) t0.onclick = function () { addTrame(trames()[0]); TAB = "plan"; draw(); }; return; }
    var L = sqLecs(s0), Q = sqGet(s0), sv = s0 === "Sans séquence" ? "" : s0, main = planMain(L, cn);
    var CLS = []; L.forEach(function (l) { (l.cls || []).forEach(function (x) { if (!CLS.some(function (y) { return same(x, y); })) CLS.push(x); }); });
    var DOCS = docList().filter(function (d) { return L.some(function (l) { return l.doc === d.id; }) || d.id === Q.doc; });
    var nb = L.filter(function (l) { return l.statut === "brouillon"; }).length, nd = cn ? L.filter(function (l) { return lDone(l, cn); }).length : 0;
    if (S.length > 1) h += '<div class="lc-sqs" role="tablist">' + S.map(function (s, i) { return '<button type="button" data-psq="' + i + '"' + (s === s0 ? ' class="on" aria-pressed="true"' : "") + ">" + esc(s) + " (" + sqLecs(s).length + ")</button>"; }).join("") + "</div>";
    /* 06/12/2026 (capture de l'enseignant) : plus de grand cadre d'en-tête : les onglets 🧭 Trame · 📋 Leçons · ▶ Situations d'abord,
       « ✎ Fiche de séquence » et « ⋯ » (importer, imprimer, autre classe, nouvelle séquence) au bout de la même ligne */
    var nSit = L.reduce(function (n, l) { return n + (l.sits || []).filter(function (x) { return x && (x.t || x.cons); }).length; }, 0) + bankSits().length;
    h += '<div class="lc-row" style="align-items:center;margin:0 0 10px;gap:8px"><div class="lc-pvt" role="tablist">' + [["trame", "🧭 Trame"], ["lec", "📋 Leçons (" + L.length + ")"], ["sit", "▶ Situations (" + nSit + ")"]].map(function (x) { return '<button type="button" data-pv="' + x[0] + '" class="' + (PLANV === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>" +
      '<span class="lc-mut" style="flex:1;min-width:120px;margin:0">' + (S.length > 1 ? "" : "<b>" + esc(s0) + "</b> · ") + (cn ? nd + "/" + L.length + " faite" + (nd > 1 ? "s" : "") + " avec " + esc(cn) : L.length + " leçon" + (L.length > 1 ? "s" : "")) + (nb ? ' · <span class="lc-tag br">✨ ' + nb + " brouillon" + (nb > 1 ? "s" : "") + "</span>" : "") + "</span>" +
      '<button type="button" class="lc-b s' + (PLANED ? " p" : "") + '" data-ped>' + (PLANED ? "✕ Fermer la fiche" : "✎ Fiche de séquence") + "</button>" +
      '<details class="lc-pmore" style="position:relative"><summary class="lc-b s" style="list-style:none;display:inline-flex;align-items:center">⋯</summary><div style="position:absolute;right:0;top:44px;z-index:5;background:#fff;border:1px solid #D8D2C4;border-radius:4px;padding:6px;display:flex;flex-direction:column;gap:4px;min-width:250px;box-shadow:0 6px 18px rgba(0,0,0,.12)">' +
        DOCS.map(function (d) { return '<button type="button" class="lc-b s" data-pdoc="' + esc(d.id) + '">📄 ' + esc(cut(d.nom, 40)) + "</button>"; }).join("") +
        '<button type="button" class="lc-b s" data-pimp>📥 Importer ma fiche de séquence</button><button type="button" class="lc-b s" data-pprint>🖨 Imprimer</button>' + (sv ? '<button type="button" class="lc-b s" data-sqdup="' + esc(sv) + '">⧉ Pour une autre classe</button>' : "") + '<button type="button" class="lc-b s" data-pnew>＋ Nouvelle séquence</button></div></details></div>';
    if (PLANED) h += '<div class="lc-box"><h3 style="margin:4px 0">✎ Fiche de séquence · ' + esc(s0) + "</h3>" + SQF.filter(function (f) { return !SQF_OLD[f[0]] || Q[f[0]]; }).map(function (f) { return '<label class="lc-f"><span>' + f[1] + '</span><textarea data-sqf="' + f[0] + '" rows="3" placeholder="' + esc(f[2]) + '">' + esc(Q[f[0]] || "") + "</textarea></label>"; }).join("") +
      '<label class="lc-f"><span>Nom de la séquence</span><input data-sqn value="' + esc(sv) + '" placeholder="Sans séquence"></label><div class="lc-pla"><button type="button" class="lc-b p" data-psv>✓ Enregistrer</button>' + (DOCS.length ? '<button type="button" class="lc-b" data-pfill>📄 Reprendre de mon document</button>' : "") + "</div></div>";
    if (PLANV === "trame") h += trameHtml(L, cn, main, sv);
    else if (PLANV === "sit") h += planSitHtml(L) + bankSitHtml();
    /* 📋 Leçons (06/12/2026, demande de l'enseignant : « je veux pouvoir modifier mes leçons, tout simplement ») : un appui = la fiche s'ouvre pour la modifier */
    else h += '<div data-dnd-s="' + esc(sv) + '">' + (L.length ? L.map(function (l, i) {
      var nx = cn ? lNext(l, cn) : null, dn = cn && lDone(l, cn), br = l.statut === "brouillon", go = null;
      try { go = typeof window.epsSeqLecon === "function" ? window.epsSeqLecon(l.id) : null; } catch (e) { go = null; }
      var ns = (l.sits || []).filter(function (s) { return s && (s.t || s.cons); }).length;
      return '<div class="lc-pl' + (dn ? " done" : "") + (br ? " br" : "") + '" data-dnd-l="' + esc(l.id) + '" data-dnd-seq="' + esc(sv) + '" style="display:flex;align-items:stretch">' +
        '<button type="button" class="lc-plh" data-pfi="' + esc(l.id) + '" style="flex:1" title="Modifier cette leçon"><span class="lc-grip" title="Glisser pour changer l\'ordre">⠿</span><span class="n">' + esc(l.num || i + 1) + '</span><span class="tt"><b>' + esc(l.titre || "Leçon sans titre") + "</b><small>" + esc(trSplit(l).obj || trSplit(l).cont.join(" · ")) + '</small></span><span class="bd">' +
        (br ? '<span class="lc-tag br">✨ brouillon</span>' : "") + (dn ? '<span class="lc-tag ok">✓ faite</span>' : "") + (nx ? '<span class="lc-tag pg">📅 ' + esc(hm(nx.at)) + "</span>" : "") + "<span>" + ns + " situation" + (ns > 1 ? "s" : "") + '</span></span><span class="ch">✎</span></button>' +
        (go ? '<button type="button" class="lc-b s" data-pgo="' + esc(l.id) + '" title="Ouvrir la leçon dans l\'appli (terrains, lancement)" style="align-self:center;margin:0 6px">📋</button>' : "") + "</div>";
    }).join("") : '<div class="lc-box">Aucune leçon dans cette séquence.</div>') + "</div>" +
      '<div class="lc-pla" style="margin-top:4px"><button type="button" class="lc-b p" data-pins="' + (L.length - 1) + '">＋ Ajouter une leçon</button><button type="button" class="lc-b" data-plist>📝 Toutes les fiches de leçon</button></div>';
    var el = shell(h);
    el.querySelectorAll("[data-psq]").forEach(function (b) { b.onclick = function () { PLANSEQ = S[+b.dataset.psq]; PLANOPEN = {}; PLANED = false; draw(); }; });
    el.querySelectorAll("[data-plt]").forEach(function (b) { b.onclick = function () { var id = b.dataset.plt, l = get(KL, id), op = PLANOPEN[id] === 1 || (l && l === main && PLANOPEN[id] !== -1) || (main && main.id === id && PLANOPEN[id] !== -1); PLANOPEN[id] = op ? -1 : 1; draw(); }; });
    el.querySelectorAll("[data-pfi]").forEach(function (b) { b.onclick = function () { EDIT = b.dataset.pfi; draw(); }; });
    el.querySelectorAll("[data-pgo]").forEach(function (b) { b.onclick = function () { var f = null; try { f = window.epsSeqLecon(b.dataset.pgo); } catch (e) {} if (typeof f !== "function") return; close(); try { f(); } catch (e) { console.warn(e); } try { if (window.EPST && EPST.cur && EPST.cur.mark) EPST.cur.mark("seq"); } catch (e) {} }; });
    var mv = function (i, d) { var a = L[i], b = L[i + d]; if (!a || !b) return; var bef = d < 0 ? b.id : (L[i + 2] ? L[i + 2].id : ""); seqMove(a.id, sv, bef); draw(); };
    el.querySelectorAll("[data-pup]").forEach(function (b) { b.onclick = function () { mv(+b.dataset.pup, -1); }; });
    el.querySelectorAll("[data-pdn]").forEach(function (b) { b.onclick = function () { mv(+b.dataset.pdn, 1); }; });
    el.querySelectorAll("[data-pins]").forEach(function (b) { b.onclick = function () { var i = +b.dataset.pins, l = fromModel(sv); l.cr = Date.now(); l.num = String(L.length + 1);
      if (cn && L.some(function (x) { return (x.cls || []).length; })) l.cls = CLS.slice(); put(KL, l); seqMove(l.id, sv, L[i + 1] ? L[i + 1].id : ""); PLANOPEN = {}; PLANOPEN[l.id] = 1; EDIT = l.id; draw(); }; });
    el.querySelectorAll("[data-pimp]").forEach(function (b) { b.onclick = function () { TAB = "docs"; draw(); }; });
    el.querySelectorAll("[data-pnew]").forEach(function (b) { b.onclick = planNewSeq; });
    el.querySelectorAll("[data-plist]").forEach(function (pl) { pl.onclick = function () { TAB = "lec"; draw(); }; });
    var pp = el.querySelector("[data-pprint]"); if (pp) pp.onclick = function () { printOpen(L, NOM + " · " + s0); };
    var pe = el.querySelector("[data-ped]"); if (pe) pe.onclick = function () { PLANED = !PLANED; draw(); };
    el.querySelectorAll("[data-pdoc]").forEach(function (b) { b.onclick = function () { planDoc(b.dataset.pdoc); }; });
    var ps = el.querySelector("[data-psv]"); if (ps) ps.onclick = function () { var o = sqGet(s0); el.querySelectorAll("[data-sqf]").forEach(function (t) { var v = t.value.trim(); if (v) o[t.dataset.sqf] = v; else delete o[t.dataset.sqf]; });
      var nm = (el.querySelector("[data-sqn]").value || "").trim(); if (nm !== sv) { if (seqs().indexOf(nm || "Sans séquence") >= 0 && !confirm("La séquence « " + (nm || "Sans séquence") + " » existe déjà : y regrouper ces leçons ?")) return;
        L.forEach(function (l) { l.seq = nm; put(KL, l); }); var o2 = JSON.parse(JSON.stringify(o)); o2.id = sqId(nm || "Sans séquence"); o2.seq = nm || "Sans séquence"; put(KSQ, o2); del(KSQ, o.id); PLANSEQ = nm || "Sans séquence"; } else put(KSQ, o);
      PLANED = false; draw(); toast("🗂 Fiche de séquence enregistrée"); };
    var pf = el.querySelector("[data-pfill]"); if (pf) pf.onclick = function () { var X = planExtract(DOCS), n = 0; el.querySelectorAll("[data-sqf]").forEach(function (t) { if (!t.value.trim() && X[t.dataset.sqf]) { t.value = X[t.dataset.sqf]; n++; } }); toast(n ? "📄 " + n + " rubrique" + (n > 1 ? "s" : "") + " reprise" + (n > 1 ? "s" : "") + " de ton document : relis, puis ✓ Enregistrer" : "Rien de plus trouvé dans le document"); };
    el.querySelectorAll("[data-pv]").forEach(function (b) { b.onclick = function () { PLANV = b.dataset.pv; draw(); }; });
    trameBind(el, L, sv, cn);
    el.querySelectorAll("[data-psi]").forEach(function (b) { b.onclick = function () { EDIT = b.dataset.psi; draw(); }; });
    var psn = el.querySelector("[data-psnew]"); if (psn) psn.onclick = function () { try { sitManual(""); } catch (e) { console.warn(e); } };
    el.querySelectorAll("[data-psput]").forEach(function (b) { b.onclick = function () { var k = b.dataset.psput.split("|"), src = get(KL, k[0]), sit = src && (src.sits || [])[+k[1]]; if (!sit) return; sitPut(sit, L); }; });
    dndBind(el);
  }
  var PLANV = "trame", TRSEL = null, TRED = false;
  function lState(l) { var has = (l.sits || []).some(function (x) { return x && (x.t || x.cons); }) || l.ech || l.objM || l.disp; return l.statut === "brouillon" ? ["br", "brouillon"] : has ? ["ok", "prête"] : ["no", "à écrire"]; }
  function lDate(l, cn) { var P = progFor(l, cn); if (!P.length) return ""; var t0 = dayStart(), nx = P.filter(function (p) { return p.at >= t0; })[0], p = nx || P[P.length - 1]; var d = new Date(p.at); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); }
  /* Contenus / objectif d'une fiche pour la trame : `cont`, sinon le bloc « Contenus : - … » écrit dans le but (fiches reprises de Volley) */
  function trSplit(l) { var b = String(l.but || ""), m = b.match(/(^|\n)\s*contenus\s*:\s*([\s\S]*)$/i), obj = m ? b.slice(0, m.index).trim() : b.trim(), C = lines(l.cont);
    if (!C.length && m) C = lines(m[2]); return { obj: obj || String(l.objM || "").trim(), cont: C }; }
  function trameHtml(L, cn, main, sv) { var ed = TRED;
    var css0 = '<style>.lc-tr{width:100%;border-collapse:collapse;font-size:14px;background:#fff}.lc-tr th{background:#14171C;color:#fff;text-align:left!important;padding:8px;font-size:12.5px}.lc-tr td{border-bottom:1px solid #EFEBE3;padding:8px;vertical-align:top;text-align:left!important}.lc-tr td:nth-child(5){min-width:260px}.lc-tr td:nth-child(3){min-width:140px}.lc-tr tr[data-trl]{cursor:pointer}.lc-tr tr[data-trl]:hover td{background:#F7F5F0}.lc-tr tr.today td{background:#FCEFF4}.lc-tr tr.sel td{box-shadow:inset 0 2px 0 ' + COL + ',inset 0 -2px 0 ' + COL + '}.lc-tr tr.done td{color:#6A6F78}.lc-tr ul{margin:0;padding-left:16px}.lc-tr textarea,.lc-tr input{width:100%;font:inherit;font-size:14px;border:1px solid #D9D3C7;border-radius:4px;padding:6px}.lc-tst{display:inline-block;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:3px}.lc-tst.ok{background:#E3F4E8;color:#1D6B3A}.lc-tst.br{background:#FFF1BF;color:#7A5A00}.lc-tst.no{background:#F1EEE7;color:#6A6F78}</style>';
    var rows = L.map(function (l, i) { var st = lState(l), dn = cn && lDone(l, cn), td = cn && lNext(l, cn) && lNext(l, cn).at < dayStart() + 864e5, C = trSplit(l).cont;
      if (ed) return '<tr data-tre="' + esc(l.id) + '"><td style="width:46px"><input data-tf="num" value="' + esc(l.num || i + 1) + '"></td><td style="width:62px">' + esc(lDate(l, cn)) + '</td><td><input data-tf="titre" value="' + esc(l.titre || "") + '" placeholder="Résumé"></td><td><textarea data-tf="but" rows="3" placeholder="Objectif">' + esc(trSplit(l).obj) + '</textarea></td><td><textarea data-tf="cont" rows="4" placeholder="Un contenu par ligne">' + esc(trSplit(l).cont.join("\n")) + '</textarea></td><td style="width:90px"><button type="button" class="lc-b s" data-trup="' + i + '"' + (i ? "" : " disabled") + '>↑</button><button type="button" class="lc-b s" data-trdn="' + i + '"' + (i < L.length - 1 ? "" : " disabled") + ">↓</button></td></tr>";
      return '<tr data-trl="' + esc(l.id) + '" class="' + (dn ? "done " : "") + (td ? "today " : "") + (TRSEL === l.id ? "sel" : "") + '"><td><b>' + esc(l.num || i + 1) + "</b></td><td>" + esc(lDate(l, cn)) + "</td><td><b>" + esc(l.titre || "—") + "</b></td><td>" + esc(trSplit(l).obj) + "</td><td>" + (C.length ? "<ul>" + C.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : '<span class="lc-mut">' + esc(((l.sits || []).filter(function (x) { return x && x.t; }).map(function (x) { return x.t; }).join(" · ")) || "") + "</span>") + '</td><td><span class="lc-tst ' + st[0] + '">' + st[1] + "</span></td></tr>"; }).join("");
    var sel = TRSEL && L.filter(function (l) { return l.id === TRSEL; })[0];
    return css0 + '<div class="lc-box" style="padding:0;overflow:auto"><table class="lc-tr"><tr><th>N°</th><th>Date</th><th>Résumé</th><th>Objectif</th><th>Contenus</th><th>' + (ed ? "" : "Fiche") + "</th></tr>" + (rows || '<tr><td colspan="6" class="lc-mut">Aucune leçon : « ＋ Ligne ».</td></tr>') + "</table></div>" +
      '<div class="lc-pla" style="margin:6px 0 10px">' + (ed ? '<button type="button" class="lc-b p" data-tred>✓ Terminer</button>' : '<button type="button" class="lc-b p" data-tred>✎ Modifier la trame</button>') + '<button type="button" class="lc-b" data-tradd>＋ Ligne</button>' + (ed ? "" : '<button type="button" class="lc-b" data-trdate>📅 Dater d\'après l\'emploi du temps</button><button type="button" class="lc-b" data-trprint>🖨 Projet de séquence</button>') + '<button type="button" class="lc-b" data-pimp>📥 Importer mon projet de séquence</button></div><div data-trmsg></div>' +
      (!ed ? '<p class="lc-mut" style="margin:0 0 8px">Une ligne = une fiche de leçon : un appui l\'ouvre en aperçu. « ✎ Modifier la trame » modifie directement les fiches. Ligne rose = leçon du jour.</p>' : "") +
      (sel && !ed ? '<div class="lc-box" data-trprev style="border:2px solid ' + COL + '"><div class="lc-row" style="margin:0"><h3 style="flex:1;margin:4px 0">👁 ' + esc(titreL(sel)) + '</h3><button type="button" class="lc-b p" data-pfi="' + esc(sel.id) + '">✎ Modifier la fiche</button><button type="button" class="lc-b" data-trai="' + esc(sel.id) + '" title="Claude rédige, en brouillon, les situations qui correspondent aux contenus">✨ Proposer les situations</button><button type="button" class="lc-b s" data-trx>✕</button></div><div class="lc-plb" style="padding-left:4px;border:0">' + (trSplit(sel).cont.length ? "<h4>Contenus</h4><ul>" + trSplit(sel).cont.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + planBody(sel) + "</div></div>" : ""); }
  /* 📅 dater la trame (06/12/2026) : les leçons validées de la séquence, dans l'ordre, sur les prochains cours de la classe (emploi du temps) ;
     les dates à venir déjà posées pour cette classe sont remplacées, les leçons faites gardent la leur ; brouillons laissés de côté */
  function trDate(L, cls, box) { if (!cls) { box.innerHTML = '<div class="lc-warn">Choisis d\'abord la classe (👥 du bandeau).</div>'; return; }
    var S = edtSlots(cls, 60); if (S === null) { box.innerHTML = '<div class="lc-warn">Pas d\'emploi du temps sur cette tablette : ouvre l\'appli EDT (mode enseignant) et choisis ton prénom, puis reviens ici.</div>'; return; }
    var now = Date.now(), A = L.filter(function (l) { return l.statut !== "brouillon" && !(l.prog || []).some(function (p) { return same(p.c, cls) && p.at < now - 3 * 3600e3; }); }),
      busy = []; lecons().forEach(function (l) { if (L.indexOf(l) >= 0) return; (l.prog || []).forEach(function (p) { if (same(p.c, cls)) busy.push(p.at); }); });
    S = S.filter(function (x) { return !busy.some(function (u) { return Math.abs(u - x.at) < 3600e3; }); });
    var P = []; for (var i = 0; i < A.length && i < S.length; i++) P.push({ l: A[i], at: S[i].at });
    var nb = L.filter(function (l) { return l.statut === "brouillon"; }).length;
    if (!P.length) { box.innerHTML = '<div class="lc-warn">' + (A.length ? "Aucun cours de " + esc(NOM) + " à venir pour " + esc(cls) + " dans l'emploi du temps." : "Aucune leçon validée à dater" + (nb ? " (" + nb + " brouillon" + (nb > 1 ? "s" : "") + " à valider d'abord)" : "") + ".") + "</div>"; return; }
    box.innerHTML = '<div class="lc-box"><h3 style="margin-top:4px">📅 Dates pour ' + esc(cls) + "</h3>" + P.map(function (p) { return '<div class="lc-row" style="margin:2px 0"><span class="lc-tag pg">' + esc(hm(p.at)) + "</span> " + esc(titreL(p.l)) + "</div>"; }).join("") +
      (A.length > P.length ? '<p class="lc-mut">' + (A.length - P.length) + " leçon(s) sans cours disponible.</p>" : "") + (nb ? '<p class="lc-mut">' + nb + " brouillon" + (nb > 1 ? "s" : "") + " non daté" + (nb > 1 ? "s" : "") + " (à valider d'abord).</p>" : "") +
      '<div class="lc-row"><button type="button" class="lc-b p" data-trdok>✓ Dater ces ' + P.length + " leçon" + (P.length > 1 ? "s" : "") + '</button><button type="button" class="lc-b" data-trdx>Annuler</button></div><p class="lc-mut" style="margin:4px 0 0">Le jour venu, chaque leçon s\'ouvre toute seule sur les tablettes élèves.</p></div>';
    box.querySelector("[data-trdx]").onclick = function () { box.innerHTML = ""; };
    box.querySelector("[data-trdok]").onclick = function () { P.forEach(function (p) { var l = get(KL, p.l.id); if (!l) return; l.prog = (l.prog || []).filter(function (q) { return !(same(q.c, cls) && q.at >= now - 3 * 3600e3); }); l.prog.push({ c: cls, at: p.at });
      if ((l.cls || []).length && !l.cls.some(function (c) { return same(c, cls); })) l.cls.push(cls); put(KL, l); }); toast("📅 " + P.length + " leçon(s) datée(s) pour " + cls); draw(); }; }
  /* 🖨 projet de séquence au format de l'enseignant : fiche de séquence + trame (N° · Date · Résumé · Objectif · Contenus) ; PDF ou Word */
  function trDoc(L, s0, cn) { var Q = sqGet(s0), R = window.EPSR && EPSR.get ? EPSR.get() : {};
    var F = SQF.filter(function (f) { return Q[f[0]]; }), rows = L.map(function (l, i) { var T = trSplit(l); return "<tr><td>" + esc(l.num || i + 1) + "</td><td>" + esc(lDate(l, cn)) + "</td><td><b>" + esc(l.titre || "") + "</b></td><td>" + esc(T.obj) + "</td><td>" + (T.cont.length ? "<ul>" + T.cont.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</td></tr>"; }).join("");
    return '<style>.ps h1{font-size:18pt;margin:0 0 2mm;color:' + COL + '}.ps .m{color:#4A4F58;margin:0 0 4mm}.ps table{width:100%;border-collapse:collapse}.ps th,.ps td{border:1px solid #6A6F78;padding:4px 6px;text-align:left;vertical-align:top;font-size:10.5pt}.ps th{background:' + COL + ';color:#fff}.ps ul{margin:0;padding-left:14px}.ps .f{border:1px solid #C9C3B6;padding:2mm 3mm;margin:0 0 2mm}.ps .f b{display:block;color:' + COL + '}</style>' +
      '<div class="ps pg"><h1>Projet de séquence · ' + esc(NOM) + " · " + esc(s0) + '</h1><p class="m">' + esc([R.etab || R.etablissement, R.enseignant || R.prof, cn].filter(Boolean).join(" · ")) + "</p>" +
      (F.length ? F.map(function (f) { return '<div class="f"><b>' + esc(f[1].replace(/^[^A-Za-zÀ-ÿ]+/, "")) + "</b>" + esc(Q[f[0]]).replace(/\n/g, "<br>") + "</div>"; }).join("") : '<p class="m">Fiche de séquence non remplie (✎ Fiche de séquence).</p>') + "</div>" +
      '<div class="ps pg"><h1>Trame de la séquence</h1><table><tr><th style="width:9%">Leçon n°</th><th style="width:9%">Date</th><th style="width:20%">Résumé</th><th style="width:27%">Objectif</th><th>Contenus</th></tr>' + rows + "</table></div>"; }
  function trPrint(L, s0, cn) { var body = trDoc(L, s0, cn), html = printPage(body, true);
    printDoc(html, "Projet de séquence · " + s0);
    setTimeout(function () { var md = [].slice.call(document.querySelectorAll(".lc-modal")).pop(); if (!md) return; var row = md.querySelector(".lc-row"); if (!row || row.querySelector("[data-wd]")) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "lc-b"; b.dataset.wd = 1; b.textContent = "⬇ Word (.doc)"; row.insertBefore(b, row.querySelector("[data-x]"));
      b.onclick = function () { var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Projet de séquence</title><style>@page{size:29.7cm 21cm;mso-page-orientation:landscape;margin:1.5cm}body{font:11pt Arial}.pg{page-break-after:always}</style></head><body>' + body + "</body></html>";
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + doc], { type: "application/msword" })); a.download = "Projet de sequence " + String(s0).replace(/[^A-Za-zÀ-ÿ0-9 _.-]+/g, " ").trim() + ".doc"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }; }, 30); }
  /* ✨ situations d'après les contenus de la ligne (brouillon, confirmation commune) */
  function trAi(id, b, box) { var l = get(KL, id); if (!l) return; var T = trSplit(l); if (!T.cont.length && !T.obj) { box.innerHTML = '<div class="lc-warn">Écris d\'abord l\'objectif ou les contenus de cette leçon.</div>'; return; }
    b.disabled = true; box.innerHTML = '<p class="lc-mut">✨ Claude rédige les situations d\'après les contenus de la leçon…</p>';
    ask({ op: "lecon", mode: "completer", act: NOM, base: compact(l), docs: docsFor(), consigne: "Rédige les situations (« sits », 2 à 4) qui font travailler les contenus de la leçon (« cont » : " + T.cont.join(" ; ") + ") et son objectif, en reprenant d'abord les situations de mes documents ; ne change pas les rubriques déjà écrites.",
      lecons: lecons().filter(function (x) { return x.seq === l.seq && x.id !== l.id; }).map(compact) })
      .then(function (r) { var n = fromAI(get(KL, id), r.lecon || {}, true); return aiConfirm([aiSum(n)], { titre: "Ajouter ces situations à la leçon ?", oui: "Ajouter" }).then(function (ok) { b.disabled = false; if (ok) { put(KL, n); box.innerHTML = ""; toast("✨ Situations ajoutées en brouillon : à relire dans la fiche"); draw(); } else box.innerHTML = '<p class="lc-mut">Rien n\'a été ajouté.</p>'; }); })
      .catch(function (e) { b.disabled = false; box.innerHTML = '<div class="lc-warn">⚠ ' + esc(e.message) + "</div>"; }); }
  function trameBind(el, L, sv, cn) {
    var tmsg = el.querySelector("[data-trmsg]");
    var td = el.querySelector("[data-trdate]"); if (td) td.onclick = function () { trDate(L, cn, tmsg); };
    var tp = el.querySelector("[data-trprint]"); if (tp) tp.onclick = function () { trPrint(L, sv || "Sans séquence", cn); };
    var ta = el.querySelector("[data-trai]"); if (ta) ta.onclick = function () { trAi(ta.dataset.trai, ta, tmsg); };
    el.querySelectorAll("[data-trl]").forEach(function (r) { r.onclick = function () { TRSEL = TRSEL === r.dataset.trl ? null : r.dataset.trl; draw(); setTimeout(function () { var p = document.querySelector("[data-trprev]"); if (p && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30); }; });
    var x = el.querySelector("[data-trx]"); if (x) x.onclick = function () { TRSEL = null; draw(); };
    var e = el.querySelector("[data-tred]"); if (e) e.onclick = function () { TRED = !TRED; draw(); };
    el.querySelectorAll("[data-tre] [data-tf]").forEach(function (f) { f.addEventListener("change", function () { var id = f.closest("[data-tre]").dataset.tre, l = get(KL, id); if (!l) return; var v = f.value.trim(), k = f.dataset.tf;
      if (k === "but" || k === "cont") { var T = trSplit(l), row = f.closest("[data-tre]"), ob = k === "but" ? v : T.obj, co = k === "cont" ? v : T.cont.join("\n"); if (ob) l.but = ob; else delete l.but; if (co) l.cont = co; else delete l.cont; }
      else if (v) l[k] = v; else delete l[k]; put(KL, l); }); });
    var mv = function (i, d) { var a = L[i], b = L[i + d]; if (!a || !b) return; var bef = d < 0 ? b.id : (L[i + 2] ? L[i + 2].id : ""); seqMove(a.id, sv, bef); draw(); };
    el.querySelectorAll("[data-trup]").forEach(function (b) { b.onclick = function () { mv(+b.dataset.trup, -1); }; });
    el.querySelectorAll("[data-trdn]").forEach(function (b) { b.onclick = function () { mv(+b.dataset.trdn, 1); }; });
    var a = el.querySelector("[data-tradd]"); if (a) a.onclick = function () { var l = blank(sv); l.cr = Date.now(); l.num = String(L.length + 1); l.titre = ""; var CLS = []; L.forEach(function (q) { (q.cls || []).forEach(function (c) { if (!CLS.some(function (y) { return same(c, y); })) CLS.push(c); }); }); if (CLS.length) l.cls = CLS; put(KL, l); seqMove(l.id, sv, ""); TRED = true; draw(); }; }
  /* ＋ Dans une leçon (06/12/2026) : copie d'une situation de ⭐ Mes situations dans une leçon de la séquence (1re situation vide, sinon à la fin) */
  function sitPut(sit, L) { css(); var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div style="max-width:560px;width:100%"><div class="lc-row"><h2 style="flex:1;margin:0">＋ « ' + esc(sit.t || "Situation") + ' » dans quelle leçon ?</h2><button type="button" class="lc-b" data-x>✕ Fermer</button></div>' +
      (L.length ? L.map(function (l) { return '<button type="button" class="lc-snr" data-to="' + esc(l.id) + '"><b>' + esc(titreL(l)) + '</b><small class="lc-mut">' + ((l.sits || []).filter(function (x) { return x && (x.t || x.cons); }).length) + " situation(s)</small></button>"; }).join("") : '<p class="lc-mut">Aucune leçon dans cette séquence.</p>') + "</div>";
    document.body.appendChild(md); md.querySelector("[data-x]").onclick = function () { md.remove(); }; md.addEventListener("click", function (e) { if (e.target === md) md.remove(); });
    md.querySelectorAll("[data-to]").forEach(function (b) { b.onclick = function () { var l = get(KL, b.dataset.to); if (!l) return; var c = JSON.parse(JSON.stringify(sit)); l.sits = l.sits || []; var i = l.sits.findIndex(function (x) { return !x || !(x.t || x.cons); }); if (i >= 0) l.sits[i] = c; else l.sits.push(c); put(KL, l); md.remove(); toast("＋ Situation ajoutée à " + titreL(l)); draw(); }; }); }
  function bankSits() { var R = []; lecons().filter(function (l) { return isBankSeq(l.seq) && !/^r/i.test(String(l.seq).trim()); }).forEach(function (l) { (l.sits || []).forEach(function (s, i) { if (s && (s.t || s.cons)) R.push({ l: l, s: s, i: i }); }); }); return R; }
  function bankSitHtml() { var R = bankSits();
    return '<h3 style="margin:14px 0 6px">⭐ Mes situations (hors leçons)</h3><div class="lc-box" style="padding:4px 10px">' + (R.length ? R.map(function (o) { var cr = lines(o.s.crQ).concat(lines(o.s.crQl)); return '<div style="display:flex;align-items:center;gap:6px"><button type="button" class="lc-snr" style="flex:1" data-psi="' + esc(o.l.id) + '"><b>' + esc(o.s.t || "Situation") + '</b><small class="lc-mut">' + (o.l.statut === "brouillon" ? "brouillon · à valider" : "") + (cr.length ? (o.l.statut === "brouillon" ? " · " : "") + "✅ " + esc(cut(cr.join(" · "), 70)) : "") + '</small><span class="lc-snx">✎</span></button><button type="button" class="lc-b s" data-psput="' + esc(o.l.id) + "|" + o.i + '" title="Mettre cette situation dans une leçon de la séquence">＋ Dans une leçon</button></div>'; }).join("") : '<p class="lc-mut">Aucune situation hors leçons.</p>') + "</div>" +
      '<div class="lc-pla" style="margin-top:4px"><button type="button" class="lc-b p" data-psnew>＋ Nouvelle situation</button></div>'; }
  function planSitHtml(L) { var R = []; L.forEach(function (l) { (l.sits || []).forEach(function (s, i) { if (s && (s.t || s.cons)) R.push({ l: l, s: s, i: i }); }); });
    if (!R.length) return '<div class="lc-box lc-mut">Aucune situation dans les fiches de cette séquence.</div>';
    return '<div class="lc-box" style="padding:4px 10px">' + R.map(function (o) { var cr = lines(o.s.crQ).concat(lines(o.s.crQl)); return '<button type="button" class="lc-snr" data-psi="' + esc(o.l.id) + '"><b>' + esc(o.s.t || "Situation " + (o.i + 1)) + '</b><small class="lc-mut">' + esc((o.l.num ? "Leçon " + o.l.num + " · " : "") + (o.l.titre || "")) + (cr.length ? " · ✅ " + esc(cut(cr.join(" · "), 70)) : "") + '</small><span class="lc-snx">✎</span></button>'; }).join("") + "</div>"; }
  function planNewSeq() { var nm = prompt("Nom de la nouvelle séquence (ex. Volley-ball · 2GT) :", ""); if (nm == null || !String(nm).trim()) return; nm = String(nm).trim();
    if (seqs().indexOf(nm) < 0) { var l = fromModel(nm); l.cr = Date.now(); l.num = "1"; var c = cur(); if (c && hasSeq(c.nom)) l.cls = [c.nom]; put(KL, l); }
    PLANSEQ = nm; PLANOPEN = {}; PLANED = true; TAB = "plan"; draw(); }
  function docTxt(id) { return docList().filter(function (d) { return d.id === id; }).map(function (d) { return d.parts.slice().sort(function (a, b) { return a.part - b.part; }).map(function (p) { return p.txt || ""; }).join(""); })[0] || ""; }
  /* 📄 rubriques de la fiche de séquence retrouvées dans le document déposé (titres usuels d'un projet de séquence), sans Claude : à relire */
  function planExtract(D) { var T = D.map(function (d) { return docTxt(d.id); }).join("\n").replace(/\[SCHÉMA:[^\]]*\]/g, ""), R = {}, Ls = T.split(/\n/);
    var K = { obj: /^(objectifs?( de (la )?séquence)?|probl[ée]matique|intentions?|enjeux?)\b/i, afl: /^(afl|aflp|attendus?( de fin de lyc[ée]e)?|comp[ée]tences? vis[ée]es?)\b/i, eval: /^([ée]valuation|ccf|modalit[ée]s d'[ée]valuation)\b/i, notes: /^(installations?|mat[ée]riel|organisation|contraintes?)\b/i };
    Ls.forEach(function (ln, i) { var t = ln.trim(); Object.keys(K).forEach(function (k) { if (R[k] || !K[k].test(t)) return; var after = t.replace(/^[^:]*:\s*/, t.indexOf(":") >= 0 ? "" : t), out = after && after !== t ? [after] : [];
      for (var j = i + 1; j < Ls.length && out.length < 6; j++) { var u = Ls[j].trim(); if (!u) { if (out.length) break; continue; } if (Object.keys(K).some(function (q) { return K[q].test(u); }) || /^le[çc]on\s*\d/i.test(u)) break; out.push(u); }
      if (out.length) R[k] = out.join("\n"); }); });
    return R; }
  function planDoc(id) { var d = docList().filter(function (x) { return x.id === id; })[0]; if (!d) return; css(); var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483300";
    md.innerHTML = '<div style="max-width:860px;width:100%;max-height:88vh;overflow:auto"><div class="lc-row"><h2 style="flex:1;margin:0">📄 ' + esc(d.nom) + '</h2><button type="button" class="lc-b s" data-x>✕ Fermer</button></div><div style="white-space:pre-wrap;font-size:15px;line-height:1.45;margin-top:10px">' + esc(docTxt(id).replace(/\[SCHÉMA:[^\]]*\]/g, "🖼")) + "</div></div>";
    document.body.appendChild(md); md.querySelector("[data-x]").onclick = function () { md.remove(); }; md.addEventListener("click", function (e) { if (e.target === md) md.remove(); }); }
  function drawTech() { var el = shell('<h2>📘 Technique</h2><div data-thost><p class="lc-mut">Chargement…</p></div>'); techOpen(el.querySelector("[data-thost]")); }

  /* ---- éditeur ---- */
  var WORK = null, SAVE_T = null;
  /* 📋 modèle de fiche : aide grisée dans chaque rubrique (structure de l'enseignant) + modèle enregistré, appliqué à toute nouvelle leçon */
  var PHF = { objM: "Ce que l'élève apprend à faire (ex. éloigner l'adversaire en jouant en longueur)", objMe: "Comment il s'organise pour apprendre (observer, se fixer un projet, répéter…)", objS: "Rôle, entraide, règles (arbitre, coach, observateur…)",
    but: "Ce que l'élève doit réussir à la fin de la leçon, dit simplement", cont: "Un contenu par ligne (ex. Découverte de la passe 10 doigts · Introduction du rôle d'arbitre)", disp: "Organisation : groupes, terrains ou ateliers, rotations, espace", mat: "ex. 1 volant pour 2 · 1 chasuble par élève · 1 plot par groupe (les quantités se calculent avec les présents)",
    ech: "Consigne de l'échauffement (routine, durée, organisation)", t: "Titre court de la situation", cons: "Consigne : ce que font les élèves, organisation, durée, rotations",
    crQ: "Ce qu'il y a à faire pour être en réussite, qui se compte (ex. 8 réussites sur 10)", crQl: "Ce qu'il y a à faire pour être en réussite, qui s'observe (ex. le volant tombe au fond du terrain)", crR: "Ce qu'il y a à faire pour faire : comment faire (placements, gestes, prises d'information…)",
    simp: "− Pour simplifier (espace, distance, matériel, opposition…)", comp: "+ Pour complexifier", rem: "Situation plus large ou match qui reprend les acquis", remCr: "Je réussis si…", bilan: "Questions de bilan, ce qu'on retient, lien avec la leçon suivante", ap: "ex. smash, frappe haute (avec les mots que tu emploies dans tes conseils)" };
  var KMOD = "eps.console.v1";
  function modele() { return get(KMOD, "lcmod." + APP) || get(KMOD, "lcmod") || null; }
  function fromModel(seq) { var l = blank(seq), M = modele(); if (!M || !M.f) return l; var f = JSON.parse(JSON.stringify(M.f)); Object.keys(f).forEach(function (k) { l[k] = f[k]; }); if (!l.sits || !l.sits.length) l.sits = [{}, {}]; return l; }
  function modFields(l) { var f = {}; F.concat(RF).forEach(function (x) { if (l[x[0]]) f[x[0]] = l[x[0]]; }); if (l.duree) f.duree = l.duree; if (l.echImg) f.echImg = l.echImg;
    f.sits = (l.sits || []).map(function (s) { var o = {}; SF.forEach(function (x) { if (s[x[0]]) o[x[0]] = s[x[0]]; }); if (s.img) o.img = s.img; if (s.ind) o.ind = s.ind; return o; }); return f; }
  /* 🏦 banque de leçons et 🎯 apprentissages : chaque situation porte les apprentissages qu'elle travaille (s.ap, mots-clés) ;
     l'enseignant propose une situation à des élèves (eps.remed.v1, « rm| ») ou ses conseils écrits (commentaire validé d'évaluation)
     et le « à améliorer » de l'élève citent un apprentissage → l'élève retrouve la situation dans « 🎯 Travailler en autonomie ». */
  var KRM = "eps.remed.v1";
  function tnorm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function tagsOf(x) { return String((x && x.ap) || "").split(/[,;\n]/).map(function (t) { return t.trim(); }).filter(Boolean); }
  /* withDraft (🏦 Banque, enseignant seulement, 04/12/2026) : on y voit aussi les fiches de situation encore en brouillon
     (séquence « Mes situations » ou rangées dans la banque), marquées « à valider » ; jamais côté élève ni en autonomie */
  function sitDraftOk(l) { return l.banque || String(l.seq || "").trim().toLowerCase() === "mes situations"; }
  function allSits(onlyAuto, withDraft) { var out = []; lecons().forEach(function (l) { if (l.statut === "brouillon" && !(withDraft && !onlyAuto && sitDraftOk(l))) return; (l.sits || []).forEach(function (x, i) { if (onlyAuto && x.noauto) return; var T = tagsOf(x); if (!T.length && onlyAuto) return; out.push({ l: l, i: i, s: x, k: l.id + ":s" + i, tags: T }); }); }); return out; }
  function allTags() { var M = {}; allSits(false, true).forEach(function (o) { o.tags.forEach(function (t) { var k = tnorm(t); if (!k) return; (M[k] = M[k] || { t: t, n: 0 }).n++; }); }); return Object.keys(M).map(function (k) { return M[k]; }).sort(function (a, b) { return a.t.localeCompare(b.t, "fr"); }); }
  function sitTitle(o) { var t = o.s.t ? o.s.t : "Situation " + (o.i + 1); if (String(o.l.seq || "").trim().toLowerCase() === "mes situations") return t + (o.l.titre && tnorm(o.l.titre) !== tnorm(t) ? " · " + o.l.titre : ""); return t + " · " + titreL(o.l); }
  /* conseils écrits pour un élève (commentaire validé de l'enseignant, « à améliorer » de l'élève) qui citent un apprentissage */
  function conseils(cls, nom) {
    var E = []; try { E = (window.EPSD && EPSD.evalsOf) ? EPSD.evalsOf(nom, cls) : []; } catch (e) {}
    var P = tnorm(E.map(function (x) { return x.comm || ""; }).join(" ")), M = tnorm(E.map(function (x) { return x.apm || ""; }).join(" ")), out = [];
    allSits(true).forEach(function (o) { var why = ""; o.tags.forEach(function (t) { var k = tnorm(t); if (k.length < 3) return; if (!why && (" " + P + " ").indexOf(" " + k) >= 0) why = "Conseil de ton professeur : " + t; else if (!why && (" " + M + " ").indexOf(" " + k) >= 0) why = "Tu as écrit vouloir améliorer : " + t; }); if (why) out.push({ o: o, why: why }); });
    return out; }
  function recsOf(cls, nom) { return all(KRM).filter(function (r) { return r.app === APP && same(r.cls, cls) && ekey(r.el) === ekey(nom); }).sort(function (a, b) { return b.at - a.at; }); }
  function recOpen(L) {
    css();
    var C = classes(), c0 = (cur() && cur().nom) || C[0] || "", md = document.createElement("div"); md.className = "lc-modal";
    function draw(cls) { var R = roster(cls);
      md.innerHTML = '<div><h2>🎯 Proposer en autonomie</h2><p class="lc-mut">' + L.map(function (o) { return esc(sitTitle(o)); }).join("<br>") + '</p><label class="lc-f"><span>Classe</span><select class="lc-sel" data-c>' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select></label>" +
        '<p class="lc-mut">Touche les élèves concernés : ils retrouveront la situation dans « 🎯 Travailler en autonomie » sur les tablettes.</p><div class="lc-row" style="gap:6px">' + R.map(function (n, i) { var has = L.every(function (o) { return all(KRM).some(function (r) { return r.k === o.k && same(r.cls, cls) && ekey(r.el) === ekey(n); }); }); return '<button type="button" class="lc-b s" data-n="' + i + '" aria-pressed="' + has + '"' + (has ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">" + esc(n) + "</button>"; }).join("") + "</div>" +
        '<label class="lc-f"><span>Petit mot pour l\'élève (facultatif)</span><input data-t placeholder="ex. Travaille ton smash : frappe haute, devant toi"></label><div class="lc-row"><button type="button" class="lc-b p" data-ok>✓ Enregistrer</button><button type="button" class="lc-b" data-x>Fermer</button></div></div>';
      md.querySelector("[data-c]").onchange = function () { draw(this.value); }; md.querySelector("[data-x]").onclick = function () { md.remove(); };
      md.querySelectorAll("[data-n]").forEach(function (b) { b.onclick = function () { var on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); b.style.cssText = on ? "background:" + COL + ";color:#fff;border-color:" + COL : ""; }; });
      md.querySelector("[data-ok]").onclick = function () { var t = md.querySelector("[data-t]").value.trim(), n = 0;
        md.querySelectorAll("[data-n]").forEach(function (b) { var nom = R[+b.dataset.n], on = b.getAttribute("aria-pressed") === "true";
          L.forEach(function (o) { var id = nn(cls) + "|" + ekey(nom) + "|" + o.k, ex = get(KRM, id);
            if (on && !ex) { put(KRM, { id: id, app: APP, cls: cls, el: nom, k: o.k, tag: o.tags ? o.tags.join(", ") : tagsOf(o.s).join(", "), txt: t, at: Date.now(), st: 0 }); n++; }
            else if (on && ex && t) { ex.txt = t; put(KRM, ex); }
            else if (!on && ex) { ex.del = 1; put(KRM, ex); } }); });
        md.remove(); try { EPSD.syncSoon(); } catch (e) {} }; }
    document.body.appendChild(md); draw(c0);
  }
  function bankOpen(m0) {
    try { seedTrames(); } catch (e) {}
    css();
    var md = document.createElement("div"), Q = "", TG = "", THF = null, MODE = m0 || "banque", CSEQ = null, CCLS = (cur() && cur().nom) || edtClass() || classes()[0] || ""; md.className = "lc-modal";
    function modes() { return '<div class="lc-row" role="tablist" style="gap:6px">' + [["banque", "🏦 Banque"], ["sugg", "💡 Suggestions de remédiation"], ["carte", "🗺 Carte des apprentissages"]].map(function (m) { return '<button type="button" role="tab" class="lc-b s" data-mode="' + m[0] + '" aria-selected="' + (MODE === m[0]) + '"' + (MODE === m[0] ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">" + m[1] + "</button>"; }).join("") + '<span style="flex:1"></span><button type="button" class="lc-b s" data-ref>📚 Propositions vérifiées</button><button type="button" class="lc-b s" data-sman>＋ Nouvelle situation</button><button type="button" class="lc-b s" data-snew>✨ Préparer avec Claude</button></div>'; }
    function bindModes() { md.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { MODE = b.dataset.mode; draw(); }; }); md.querySelector("[data-ref]").onclick = function () { refOpen(TG || Q); }; md.querySelector("[data-snew]").onclick = function () { sitNew(TG || Q, null); }; md.querySelector("[data-sman]").onclick = function () { md.remove(); sitManual(TG || Q); }; }
    function drawOther() {
      var C = classes(), h = '<div style="max-width:1100px"><div class="lc-row"><h2 style="flex:1;margin:0">🏦 Banque & apprentissages · ' + esc(NOM) + '</h2><button type="button" class="lc-b" data-x>✕ Fermer</button></div>' + modes() + '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-cc>' + C.map(function (c) { return "<option" + (same(c, CCLS) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>";
      if (MODE === "carte") { var SQ = seqs(); if (!CSEQ || SQ.indexOf(CSEQ) < 0) CSEQ = SQ[0]; h += '<b>Séquence</b><select class="lc-sel" data-cs>' + SQ.map(function (q) { return "<option" + (q === CSEQ ? " selected" : "") + ">" + esc(q) + "</option>"; }).join("") + "</select></div>" + (CSEQ ? carteHtml(CSEQ, CCLS) : '<p class="lc-mut">Aucune séquence.</p>'); }
      else { var LW = lowsFor(CCLS); h += "</div>" + (!(window.EPSE_INST || []).length ? '<p class="lc-mut">Pas de grille d\'évaluation dans cette appli.</p>' : LW.length ? LW.map(function (e, ei) { return '<div class="lc-card"><div class="t"><b>' + esc(e.nom) + "</b></div>" + e.lows.map(function (x, xi) { var S = sitsForCrit(x.cr);
          return '<div style="margin:4px 0">📋 ' + esc(x.cr.nom || x.cr.id) + ' <span class="lc-mut" style="margin:0">degré ' + (x.d + 1) + "</span> → " + (S.length ? S.map(function (o, oi) { var ex = get(KRM, nn(CCLS) + "|" + ekey(e.nom) + "|" + o.k); return esc(o.s.t || "Situation " + (o.i + 1)) + (ex ? ' <span class="lc-tag">' + REC_ST[ex.st || 0] + "</span>" : ' <button type="button" class="lc-b s" data-sp="' + ei + ":" + xi + ":" + oi + '">🎯 Proposer</button>'); }).join(" · ") : '<span class="lc-mut" style="margin:0">aucune situation liée</span> <button type="button" class="lc-b s" data-sn="' + ei + ":" + xi + '">✨ Préparer</button>') + "</div>"; }).join("") + "</div>"; }).join("") +
          '<div class="lc-row"><button type="button" class="lc-b p" data-spall>🎯 Tout proposer</button></div>' : '<p class="lc-mut">Aucun élève avec un critère au degré 1 ou 2 dans cette classe (ou pas encore d\'évaluation).</p>'); 
        md._LW = LW; }
      md.innerHTML = h + "</div>"; bindModes(); md.querySelector("[data-x]").onclick = function () { md.remove(); };
      md.querySelector("[data-cc]").onchange = function () { CCLS = this.value; draw(); }; var cs = md.querySelector("[data-cs]"); if (cs) cs.onchange = function () { CSEQ = this.value; draw(); };
      md.querySelectorAll("[data-sp]").forEach(function (b) { b.onclick = function () { var p = b.dataset.sp.split(":"), e = md._LW[+p[0]], x = e.lows[+p[1]], o = sitsForCrit(x.cr)[+p[2]]; recAdd(CCLS, e.nom, o, "", "Critère « " + (x.cr.nom || "") + " » (degré " + (x.d + 1) + ")"); draw(); }; });
      md.querySelectorAll("[data-sn]").forEach(function (b) { b.onclick = function () { var p = b.dataset.sn.split(":"), x = md._LW[+p[0]].lows[+p[1]]; sitNew(x.cr.nom || "", x.cr); }; });
      var sa = md.querySelector("[data-spall]"); if (sa) sa.onclick = function () { var n = 0; md._LW.forEach(function (e) { e.lows.forEach(function (x) { var o = sitsForCrit(x.cr)[0]; if (o && recAdd(CCLS, e.nom, o, "", "Critère « " + (x.cr.nom || "") + " » (degré " + (x.d + 1) + ")")) n++; }); }); alert(n + " proposition(s) faite(s)."); draw(); };
    }
    function draw() { if (MODE !== "banque") return drawOther();
      var T = allTags(), S0 = allSits(false, true), TH = {}, nth = 0; S0.forEach(function (o) { if (o.s.th) { var k = tnorm(o.s.th); TH[k] = TH[k] || { t: o.s.th, n: 0 }; TH[k].n++; } else nth++; });
      var S = S0.filter(function (o) { var q = tnorm(Q); return (THF == null || (THF === "~" ? !o.s.th : tnorm(o.s.th || "") === THF)) && (!TG || o.tags.some(function (t) { return tnorm(t) === TG; })) && (!q || tnorm(sitTitle(o) + " " + o.tags.join(" ") + " " + (o.s.cons || "")).indexOf(q) >= 0); });
      var B = lecons().filter(function (l) { var q = tnorm(Q); return l.banque && !TG && (!q || tnorm(titreL(l) + " " + (l.seq || "") + " " + (l.but || "")).indexOf(q) >= 0); });
      var RC = all(KRM).filter(function (r) { return r.app === APP; });
      md.innerHTML = '<div style="max-width:980px"><div class="lc-row"><h2 style="flex:1;margin:0">🏦 Banque & apprentissages · ' + esc(NOM) + '</h2><button type="button" class="lc-b" data-x>✕ Fermer</button></div>' + modes() +
        '<input class="lc-sel" data-q placeholder="Chercher : smash, service, relais…" value="' + esc(Q) + '" style="width:100%;margin:6px 0">' +
        '<div class="lc-row" style="gap:6px">' + (T.length ? T.map(function (t) { var on = tnorm(t.t) === TG; return '<button type="button" class="lc-b s" data-tg="' + esc(tnorm(t.t)) + '"' + (on ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">🎯 " + esc(t.t) + " <small>(" + t.n + ")</small></button>"; }).join("") : '<span class="lc-mut">Aucun apprentissage noté : dans une fiche, remplis « 🎯 Apprentissage travaillé » sous chaque situation (ex. smash).</span>') + "</div>" +
        (Object.keys(TH).length ? '<div class="lc-row" style="gap:6px">' + Object.keys(TH).sort().map(function (k) { var on = THF === k; return '<button type="button" class="lc-b s" data-thf="' + esc(k) + '"' + (on ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">🏷 " + esc(TH[k].t) + " <small>(" + TH[k].n + ")</small></button>"; }).join("") + (nth ? '<button type="button" class="lc-b s" data-thf="~"' + (THF === "~" ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">Sans thème <small>(" + nth + ")</small></button>" : "") + "</div>" : "") +
        "<h3>🏃 Situations (" + S.length + ")</h3>" + (S.map(function (o, j) { return '<div class="lc-card"><div class="t"><b>' + esc(sitTitle(o)) + "</b>" + (o.s.th ? ' <span class="lc-tag">🏷 ' + esc(o.s.th) + "</span>" : "") + o.tags.map(function (t) { return ' <span class="lc-tag">🎯 ' + esc(t) + "</span>"; }).join("") + (o.s.noauto ? ' <span class="lc-tag">pas en autonomie</span>' : "") + (o.l.statut === "brouillon" ? ' <span class="lc-tag" style="background:#FFF6E0;color:#8A5A00">brouillon · à valider</span>' : "") + '</div><div class="lc-row" style="margin:4px 0 0"><button type="button" class="lc-b s" data-op="' + esc(o.l.id) + '">Ouvrir la fiche</button>' + (o.s.noauto || o.l.statut === "brouillon" ? "" : '<button type="button" class="lc-b s" data-rec="' + j + '">🎯 Proposer à des élèves</button>') + "</div></div>"; }).join("") || '<p class="lc-mut">Aucune situation.</p>') +
        (TG ? "" : "<h3>⭐ Leçons de ma banque (" + B.length + ")</h3>" + (B.map(function (l) { return '<div class="lc-card"><div class="t"><b>' + esc(titreL(l)) + '</b> <span class="lc-mut">' + esc(l.seq || "") + '</span></div><div class="lc-row" style="margin:4px 0 0"><button type="button" class="lc-b s" data-op="' + esc(l.id) + '">Ouvrir</button><button type="button" class="lc-b s" data-cp="' + esc(l.id) + '">⧉ Copier dans une séquence</button></div></div>'; }).join("") || '<p class="lc-mut">Range une leçon avec « ☆ Ranger dans ma banque » en haut de sa fiche : elle reste disponible d\'une année et d\'une séquence à l\'autre.</p>')) +
        "<h3>📬 Propositions en cours (" + RC.length + ")</h3>" + (RC.sort(function (a, b) { return b.at - a.at; }).slice(0, 60).map(function (r) { var l = get(KL, String(r.k).split(":")[0]); return '<div class="lc-row" style="margin:3px 0"><b>' + esc(r.el) + '</b> <span class="lc-mut">' + esc(r.cls) + "</span> · " + esc(r.tag || (l ? titreL(l) : "")) + " · " + REC_ST[r.st || 0] + ' <button type="button" class="lc-b s" data-rmr="' + esc(r.id) + '" aria-label="Retirer">✕</button></div>'; }).join("") || '<p class="lc-mut">Aucune.</p>') + "</div>";
      var q = md.querySelector("[data-q]"); q.oninput = function () { Q = q.value; var p = q.selectionStart; draw(); var q2 = md.querySelector("[data-q]"); q2.focus(); q2.setSelectionRange(p, p); };
      md.querySelector("[data-x]").onclick = function () { md.remove(); }; bindModes();
      md.querySelectorAll("[data-tg]").forEach(function (b) { b.onclick = function () { TG = TG === b.dataset.tg ? "" : b.dataset.tg; draw(); }; });
      md.querySelectorAll("[data-thf]").forEach(function (b) { b.onclick = function () { THF = THF === b.dataset.thf ? null : b.dataset.thf; draw(); }; });
      md.querySelectorAll("[data-op]").forEach(function (b) { b.onclick = function () { md.remove(); if (!OV || OV.style.display === "none") open("edit", b.dataset.op); else { saveEdit(); TAB = "lec"; EDIT = b.dataset.op; draw(); } }; });
      md.querySelectorAll("[data-rec]").forEach(function (b) { b.onclick = function () { recOpen([S[+b.dataset.rec]]); }; });
      md.querySelectorAll("[data-rmr]").forEach(function (b) { b.onclick = function () { var r = get(KRM, b.dataset.rmr); if (r) { r.del = 1; put(KRM, r); } draw(); }; });
      md.querySelectorAll("[data-cp]").forEach(function (b) { b.onclick = function () { var l = get(KL, b.dataset.cp), sq = prompt("Dans quelle séquence ?", l.seq || ""); if (sq == null) return; var c = JSON.parse(JSON.stringify(l)); c.id = uid(); c.seq = sq; c.prog = []; c.cls = []; c.banque = false; c.cr = Date.now(); c.num = String(lecons().filter(function (x) { return x.seq === sq; }).length + 1); put(KL, c); md.remove(); open("edit", c.id); }; });
    }
    document.body.appendChild(md); draw();
  }
  /* 🎯 côté élève : « Travailler en autonomie » (aussi aperçu enseignant) */
  function autoOpen() {
    css(); var o = document.getElementById("lc-au"); if (!o) { o = document.createElement("div"); o.id = "lc-au"; o.className = "lc-st"; o.style.zIndex = "2147481500"; document.body.appendChild(o); }
    var C = classes(), cls = (cur() && cur().nom) || (C.length === 1 ? C[0] : ""), nom = "", view = null, TG = "";
    var img = function (id) { var im = id && get(KI, id); return im ? '<img class="lc-img" src="' + im.d + '" alt="schéma">' : ""; }, k = function (lab, t) { return t ? '<div class="k">' + lab + '</div><div class="lc-pre">' + esc(t) + "</div>" : ""; };
    function card(x, why, rec) { return '<button type="button" class="lc-au-c" data-k="' + esc(x.k) + '"><b>' + esc(x.s.t || "Situation " + (x.i + 1)) + "</b><span>" + esc(why || x.tags.join(" · ")) + "</span>" + (rec && rec.st ? "<i>" + ["", "essayée", "🟠", "✅"][rec.st] + "</i>" : "") + "</button>"; }
    function draw() {
      var h = '<div class="hd"><b>🎯 Travailler en autonomie</b><button type="button" data-x>✕ Fermer</button></div><div class="in">', S = allSits(true);
      if (!cls) h += '<div class="bk"><h3>Ta classe</h3><div class="lc-who">' + C.map(function (c) { return '<button type="button" data-cl="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") + "</div></div>";
      else if (!nom) h += '<div class="bk"><h3>👤 Qui es-tu ?</h3><div class="lc-who">' + whoList(cls).map(function (n) { return '<button type="button" data-nm="' + esc(n) + '">' + esc(n) + "</button>"; }).join("") + "</div></div>";
      else if (view) { var x = S.filter(function (z) { return z.k === view; })[0] || allSits(false).filter(function (z) { return z.k === view; })[0]; if (!x) { view = null; return draw(); } var s = x.s, rec = recsOf(cls, nom).filter(function (r) { return r.k === x.k; })[0];
        h += '<div class="lc-row"><button type="button" class="lc-b s" data-back>← Retour</button></div><div class="bk"><h3>🏃 ' + esc(s.t || "Situation") + "</h3>" + (rec && rec.txt ? '<div class="lc-warn">💬 ' + esc(rec.txt) + "</div>" : "") + (s.secu ? '<div class="lc-secu">⚠ ' + esc(s.secu) + "</div>" : "") + (s.cons ? '<div class="lc-pre">' + esc(s.cons) + "</div>" : "") + img(s.img) +
          k("✅ Je suis en réussite si…", [s.crQ, s.crQl].filter(Boolean).join("\n")) + k("💡 Comment faire…", s.crR) + k("⬇ Plus facile", s.simp) + k("⬆ Plus difficile", s.comp) +
          '<div class="res"><span>Mon résultat :</span>' + [2, 1, 0].map(function (v) { return '<button type="button" data-av="' + v + '">' + RES_I[v] + " " + RES_L[v] + "</button>"; }).join("") + '</div><div data-am style="color:#1E8449;font-weight:700"></div></div>'; }
      else { var R = recsOf(cls, nom), mine = [];
        R.forEach(function (r) { var x = S.filter(function (z) { return z.k === r.k; })[0]; if (x) mine.push({ x: x, why: (r.txt ? "💬 " + r.txt : "Proposée par ton professeur") + (r.tag ? " · " + r.tag : ""), r: r }); });
        conseils(cls, nom).forEach(function (c) { if (!mine.some(function (m) { return m.x.k === c.o.k; })) mine.push({ x: c.o, why: c.why }); });
        var T = allTags().filter(function (t) { return S.some(function (z) { return z.tags.some(function (u) { return tnorm(u) === tnorm(t.t); }); }); });
        h += '<div class="lc-row"><b style="flex:1;font-size:18px">👤 ' + esc(nom) + '</b><button type="button" class="lc-b s" data-chg>Changer</button></div>' +
          '<div class="bk"><h3>🎯 Pour toi</h3>' + (mine.length ? mine.map(function (m) { return card(m.x, m.why, m.r); }).join("") : "<div>Rien de proposé pour l'instant. Choisis ci-dessous ce que tu veux améliorer.</div>") + "</div>" +
          '<div class="bk"><h3>🔎 Je veux progresser sur…</h3><div class="lc-who">' + T.map(function (t) { return '<button type="button" data-tg="' + esc(tnorm(t.t)) + '" aria-pressed="' + (tnorm(t.t) === TG) + '"' + (tnorm(t.t) === TG ? ' class="on"' : "") + ">" + esc(t.t) + "</button>"; }).join("") + "</div>" +
          (TG ? S.filter(function (z) { return z.tags.some(function (u) { return tnorm(u) === TG; }); }).map(function (z) { return card(z, titreL(z.l)); }).join("") : "") + "</div>"; }
      o.innerHTML = h + "</div>"; o.style.display = "block";
      o.querySelector("[data-x]").onclick = function () { o.style.display = "none"; };
      o.querySelectorAll("[data-cl]").forEach(function (b) { b.onclick = function () { cls = b.dataset.cl; draw(); }; });
      o.querySelectorAll("[data-nm]").forEach(function (b) { b.onclick = function () { nom = b.dataset.nm; draw(); }; });
      o.querySelectorAll("[data-tg]").forEach(function (b) { b.onclick = function () { TG = TG === b.dataset.tg ? "" : b.dataset.tg; draw(); }; });
      o.querySelectorAll(".lc-au-c").forEach(function (b) { b.onclick = function () { view = b.dataset.k; draw(); o.scrollTop = 0; }; });
      var bb = o.querySelector("[data-back]"); if (bb) bb.onclick = function () { view = null; draw(); };
      var ch = o.querySelector("[data-chg]"); if (ch) ch.onclick = function () { nom = ""; view = null; draw(); };
      o.querySelectorAll("[data-av]").forEach(function (b) { b.onclick = function () { var v = +b.dataset.av; o.querySelectorAll("[data-av]").forEach(function (z) { z.classList.toggle("on", z === b); });
        if (!isT()) { resSet(cls, nom, view + "@auto", v); var r = recsOf(cls, nom).filter(function (z) { return z.k === view; })[0]; if (r) { r.st = v === 2 ? 3 : v === 1 ? 2 : 1; r.tried = Date.now(); put(KRM, r); } }
        o.querySelector("[data-am]").textContent = v === 2 ? "Bravo ! Ton professeur le verra." : "Continue : essaie la version « plus facile », puis reviens à la situation."; }; });
    }
    draw();
  }
  (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "🎯", label: "Travailler en autonomie", sub: "Les situations pour progresser", when: function () { return allSits(true).length > 0; }, open: function () { autoOpen(); } });
  try { if (window.EPSG_REFRESH && document.querySelector(".epsg")) window.EPSG_REFRESH(); } catch (e) {}
  /* 🖨 fiche de leçon imprimable (A4, modèle de l'enseignant) : en-tête commun, objectifs, but, dispositif, matériel, échauffement,
     puis chaque situation : schéma à côté de la consigne, critères de réussite / de réalisation / variables en colonnes. */
  function ficheHtml(l, o) {
    var im = function (id) { var x = id && get(KI, id); return x ? '<img src="' + x.d + '" alt="schéma">' : ""; }, t = function (v) { return esc(v || "").replace(/\n/g, "<br>"); };
    var cell = function (lab, v) { return '<td><div class="lab">' + lab + '</div>' + (v ? t(v) : '<span class="vide">—</span>') + "</td>"; };
    var head = ""; try { head = window.EPSR && EPSR.htmlHead ? EPSR.htmlHead({ act: NOM, titre: titreL(l), ac: COL, nom: l.seq || "", classe: (l.cls || []).join(", "), lecon: l.duree ? "Durée : " + l.duree : "", date: "" }) : ""; } catch (e) {}
    var sitH = function (x, i) { if (!x.t && !x.cons && !x.crR) return "";
        return '<div class="sit"><h2>🏃 ' + (x.t && /^situation\s*\d/i.test(x.t) ? esc(x.t) : "Situation " + (i + 1) + (x.t ? " · " + esc(x.t) : "")) + (x.ap ? ' <small>🎯 ' + esc(x.ap) + "</small>" : "") + (x.th ? ' <small>🏷 ' + esc(x.th) + "</small>" : "") + '</h2><div class="cs">' + (x.img ? '<div class="sch">' + im(x.img) + "</div>" : "") + '<div class="cons"><div class="lab">Consigne</div>' + (x.cons ? t(x.cons) : '<span class="vide">—</span>') + "</div></div>" +
          '<table class="g"><tr>' + cell("Critères de réussite<br><i>(pour être en réussite)</i>", [x.crQ ? "Quantitatif : " + x.crQ : "", x.crQl ? "Qualitatif : " + x.crQl : ""].filter(Boolean).join("\n")) + cell("Critères de réalisation<br><i>(ce qu'il y a à faire pour faire)</i>", x.crR) + cell("Variables", [x.simp ? "− " + x.simp : "", x.comp ? "+ " + x.comp : ""].filter(Boolean).join("\n")) + "</tr></table>" + (x.org || x.secu ? '<table class="g"><tr>' + (x.org ? cell("Organisation et rôles", x.org) : "") + (x.secu ? cell("⚠ Sécurité", x.secu) : "") + "</tr></table>" : "") + "</div>"; };
    if (o && o.sit != null) { var sx = (l.sits || [])[o.sit]; return '<section class="fiche">' + (head || '<h1>' + esc(NOM) + " · " + esc(titreL(l)) + "</h1>") + (sx ? sitH(sx, o.sit) : "") + "</section>"; }
    return '<section class="fiche">' + (head || '<h1>' + esc(NOM) + " · " + esc(titreL(l)) + "</h1>") +
      '<table class="g"><tr>' + cell("Objectif moteur", l.objM) + cell("Objectif méthodologique", l.objMe) + cell("Objectif social", l.objS) + "</tr></table>" +
      '<table class="g"><tr>' + cell("But de la leçon", l.but) + "</tr></table>" +
      '<table class="g"><tr>' + cell("Dispositif", l.disp) + cell("Matériel", l.mat) + "</tr></table>" +
      '<h2>🔥 Échauffement</h2><div class="cs">' + (l.echImg ? '<div class="sch">' + im(l.echImg) + "</div>" : "") + '<div class="cons">' + (l.ech ? t(l.ech) : '<span class="vide">—</span>') + (l.por ? "<p><b>🥇 Partenaire en or</b> : par deux, réussir un contrat, puis changer de partenaire.</p>" : "") + "</div></div>" +
      (l.sits || []).map(sitH).join("") +
      (l.rem || l.remCr ? '<h2>🏆 Remise en action</h2><table class="g"><tr>' + cell("Consigne", l.rem) + cell("Critères de réussite", l.remCr) + "</tr></table>" : "") +
      ((l.indic || []).length ? '<h2>📈 Indicateurs de performance</h2><div class="cs"><div class="cons">' + l.indic.map(esc).join(" · ") + "</div></div>" : "") +
      (l.bilan ? '<h2>💬 Bilan</h2><div class="cs"><div class="cons">' + t(l.bilan) + "</div></div>" : "") + "</section>"; }
  function ficheCss() { return "@page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;font:11pt/1.35 Arial,Helvetica,sans-serif;color:#14171C;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
      ".fiche{page-break-after:always}.fiche:last-child{page-break-after:auto}h1{font-size:16pt}h2{font-size:12.5pt;margin:10px 0 4px;padding:3px 8px;border-left:5px solid " + COL + ";background:" + COL + "14}h2 small{font-weight:400;font-size:9.5pt;color:#4A4F58}" +
      "table.g{width:100%;border-collapse:collapse;margin:4px 0;table-layout:fixed}table.g td{border:1px solid #C9C3B6;padding:5px 7px;vertical-align:top}.lab{font-size:8.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:" + COL + ";margin-bottom:2px}.lab i{text-transform:none;font-weight:400;color:#4A4F58}" +
      ".cs{display:flex;gap:10px;align-items:flex-start;border:1px solid #C9C3B6;padding:6px 8px}.sch{flex:0 0 45%}.sch img{width:100%;max-height:70mm;object-fit:contain}.cons{flex:1}.vide{color:#B8BDC6}.sit,h2+table.g{page-break-inside:avoid}h2{page-break-after:avoid}"; }
  function printFiches(L, titre, o) { var css = ficheCss();
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(titre) + "</title><style>" + css + "</style></head><body>" + L.map(function (l) { return ficheHtml(l, o); }).join("") + "</body></html>"; }
  function printOpen(L, titre, o) {
    css();
    var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div style="max-width:900px;width:100%"><div class="lc-row"><h2 style="flex:1;margin:0">🖨 ' + esc(titre) + '</h2><button type="button" class="lc-b p" data-p>🖨 Imprimer / enregistrer en PDF</button><button type="button" class="lc-b" data-x>Fermer</button></div><iframe title="Aperçu de la fiche" style="width:100%;height:72vh;border:1.5px solid #E6E1D6;border-radius:10px;background:#fff"></iframe><p class="lc-mut">Dans la fenêtre d\'impression, choisis « Enregistrer au format PDF » pour garder le fichier.</p></div>';
    document.body.appendChild(md); var f = md.querySelector("iframe"); f.srcdoc = printFiches(L, titre, o);
    md.querySelector("[data-x]").onclick = function () { md.remove(); };
    md.querySelector("[data-p]").onclick = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { var w = window.open("", "_blank"); if (w) { w.document.write(printFiches(L, titre, o)); w.document.close(); setTimeout(function () { w.print(); }, 400); } } };
  }
  /* 📋 critères des grilles d'évaluation de l'appli (eps-eval.js enregistre ses instances dans window.EPSE_INST) */
  function grids() { evInit(); var out = [], seen = {}; (window.EPSE_INST || []).forEach(function (x) { try { (x.A.grid().criteres || []).forEach(function (cr) { if (!seen[cr.id]) { seen[cr.id] = 1; out.push(cr); } }); } catch (e) {} }); return out; }
  function critTxt(cr) { return tnorm([cr.nom, cr.but, cr.nomEl, cr.butEl].filter(Boolean).join(" ")); }
  /* situations qui travaillent un critère : lien explicite (s.crit) ou mot-clé d'apprentissage présent dans l'intitulé du critère */
  function sitsForCrit(cr) { var T = critTxt(cr); return allSits(true).filter(function (o) { return (o.s.crit || []).indexOf(cr.id) >= 0 || o.tags.some(function (t) { var k = tnorm(t); return k.length >= 3 && (" " + T + " ").indexOf(" " + k) >= 0; }); }); }
  function recAdd(cls, nom, o, txt, why) { var id = nn(cls) + "|" + ekey(nom) + "|" + o.k; if (get(KRM, id)) return false; put(KRM, { id: id, app: APP, cls: cls, el: nom, k: o.k, tag: (o.tags || tagsOf(o.s)).join(", "), txt: txt || "", why: why || "", at: Date.now(), st: 0 }); try { EPSD.syncSoon(); } catch (e) {} return true; }
  var REC_ST = ["proposée", "❌ pas encore", "🟠 en partie", "✅ réussie"];
  /* 💡 carte « Remédiation » sous la proposition de note (eps-eval.js propBlock) : critères au degré 1 ou 2 → situations liées */
  function remCard(cls, nom, lows) {
    if (!lows || !lows.length) return null;
    var rows = lows.map(function (x) { return { cr: x.cr, d: x.d, S: sitsForCrit(x.cr) }; });
    var h = '<div class="epse-card"><h3 style="margin:0 0 4px">🎯 Remédiation en autonomie</h3><p class="epse-mut" style="margin:0 0 6px">Critères au degré 1 ou 2 : la situation liée peut être proposée à l\'élève (il la retrouve dans « 🎯 Travailler en autonomie »).</p>' +
      rows.map(function (r, i) { return '<div style="margin:6px 0"><b>' + esc(r.cr.nom || r.cr.id) + "</b> · degré " + (r.d + 1) + "<br>" + (r.S.length ? r.S.map(function (o, j) { var ex = get(KRM, nn(cls) + "|" + ekey(nom) + "|" + o.k);
        return '<span style="display:inline-flex;gap:6px;align-items:center;margin:3px 6px 0 0">' + esc(o.s.t || "Situation " + (o.i + 1)) + (ex ? ' <span class="epse-mut">· ' + REC_ST[ex.st || 0] + "</span>" : ' <button type="button" class="epse-btn" data-rp="' + i + ":" + j + '">🎯 Proposer</button>') + "</span>"; }).join("")
        : '<span class="epse-mut">Aucune situation liée à ce critère.</span> <button type="button" class="epse-btn" data-rnew="' + i + '">✨ Préparer une situation</button>') + "</div>"; }).join("") + "</div>";
    return { html: h, bind: function (root, redraw) {
      root.querySelectorAll("[data-rp]").forEach(function (b) { b.onclick = function () { var p = b.dataset.rp.split(":"), r = rows[+p[0]], o = r.S[+p[1]]; recAdd(cls, nom, o, "", "Critère « " + (r.cr.nom || "") + " » (degré " + (r.d + 1) + ")"); b.outerHTML = '<span class="epse-mut">· proposée ✓</span>'; }; });
      root.querySelectorAll("[data-rnew]").forEach(function (b) { b.onclick = function () { var r = rows[+b.dataset.rnew]; sitNew(r.cr.nom || "", r.cr); }; }); } };
  }
  /* ✨ situation de remédiation manquante : Claude la rédige (documents de l'enseignant d'abord) → fiche brouillon « Remédiations » */
  function sitNew(ap, cr) {
    css();
    var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div><h2>✨ Préparer une situation de remédiation</h2><label class="lc-f"><span>Apprentissage à travailler</span><input data-ap value="' + esc(ap || "") + '" placeholder="ex. smash"></label>' + (cr ? '<p class="lc-mut">Critère : ' + esc(cr.nom || "") + (cr.desc ? " · degré 3 visé : " + esc(cr.desc[2] || "") : "") + "</p>" : "") +
      '<label class="lc-f"><span>Précisions (facultatif)</span><input data-pr placeholder="ex. en autonomie, par deux, sans lanceur expert"></label><div class="lc-row"><button type="button" class="lc-b p" data-go>✨ Demander à Claude</button><button type="button" class="lc-b" data-man>✍ Je l\'écris moi-même</button><button type="button" class="lc-b" data-ref>📚 Voir les propositions vérifiées</button><button type="button" class="lc-b" data-x>Fermer</button></div><p class="lc-mut" data-m>Claude s\'appuie d\'abord sur tes documents. La situation arrive en brouillon dans la séquence « Remédiations » : relis, corrige, valide.</p></div>';
    document.body.appendChild(md); var m = md.querySelector("[data-m]");
    md.querySelector("[data-x]").onclick = function () { md.remove(); };
    md.querySelector("[data-ref]").onclick = function () { md.remove(); refOpen(md.querySelector("[data-ap]").value); };
    md.querySelector("[data-man]").onclick = function () { var a = md.querySelector("[data-ap]").value.trim(); md.remove(); var l = sitManual(a); if (cr && l) { l.sits[0].crit = [cr.id]; put(KL, l); } };
    md.querySelector("[data-go]").onclick = function () { var b = this, a = md.querySelector("[data-ap]").value.trim(); if (!a) { alert("Indique l'apprentissage."); return; } b.disabled = true; m.textContent = "Claude rédige la situation…";
      ask({ op: "lecon", mode: "situation", act: NOM, docs: docsFor(), lecons: [], consigne: "Apprentissage à travailler en autonomie (remédiation) : " + a + (cr ? "\nCritère d'évaluation : " + (cr.nom || "") + (cr.desc ? " ; niveau visé : " + (cr.desc[2] || "") : "") : "") + (md.querySelector("[data-pr]").value ? "\nPrécisions : " + md.querySelector("[data-pr]").value : "") })
        .then(function (r) { var R = r.lecon || {}, s0 = (R.sits || [])[0] || {}; s0.ap = s0.ap || a;
          return aiConfirm([{ titre: "🏃 " + (s0.t || "Situation") + " · apprentissage : " + a, lignes: [s0.cons, s0.crQ && "✅ " + s0.crQ, s0.crR && "💡 " + s0.crR].filter(Boolean).map(String) }], { titre: "Ranger cette situation dans ta banque ?" }).then(function (ok) { if (!ok) { md.remove(); return; } var l = remLesson(a, s0, true); if (cr) { l.sits[l.sits.length - 1].crit = [cr.id]; put(KL, l); } md.remove(); open("edit", l.id); }); })
        .catch(function (e) { m.textContent = "⚠ " + e.message; b.disabled = false; }); };
  }
  /* ＋ Nouvelle situation écrite par l'enseignant, sans Claude (03/12/2026) : fiche validée d'une seule situation, séquence « Mes situations »,
     rangée dans la banque ; s'ouvre tout de suite dans l'éditeur (consigne, schéma, critères, variables). */
  function sitManual(ap) { var l = blank("Mes situations"); l.titre = ap ? "Situation · " + ap : "Nouvelle situation"; l.num = String(lecons().filter(function (x) { return x.seq === "Mes situations"; }).length + 1); l.cr = Date.now(); l.statut = "ok"; l.ai = {};
    l.sits = [ap ? { ap: ap } : {}]; l.banque = true; put(KL, l); open("edit", l.id);
    /* on arrive directement sur la situation (titre), pas en haut de la fiche */
    setTimeout(function () { var f = document.querySelector('[data-s="0"][data-f="t"]') || document.querySelector('[data-s="0"][data-f="cons"]'); if (f) { try { f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); } catch (e) {} } }, 350); return l; }
  /* fiche « Remédiation · <apprentissage> » (séquence « Remédiations ») : une situation par apprentissage, en brouillon */
  function remLesson(ap, s0, ai) { var l = blank("Remédiations"); l.titre = "Remédiation · " + ap; l.num = String(lecons().filter(function (x) { return x.seq === "Remédiations"; }).length + 1); l.cr = Date.now(); l.statut = "brouillon"; l.ai = {};
    var x = {}; SF.forEach(function (f) { if (s0[f[0]]) { x[f[0]] = String(s0[f[0]]); if (ai) l.ai["s0." + f[0]] = 1; } }); x.ap = s0.ap || ap; if (s0.src) l.sources = s0.src; l.sits = [x]; l.banque = true; put(KL, l); return l; }
  /* 📚 propositions vérifiées (eps-remed-ref.js, recherche sur des sources institutionnelles) : à ajouter en brouillon */
  function refOpen(q) {
    css(); var go = function () { var R = (window.EPS_REMED_REF || {})[APP] || [], Q = tnorm(q || ""), md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
      function draw() { var L = R.filter(function (x) { return !Q || tnorm(x.ap + " " + x.t + " " + (x.cons || "")).indexOf(Q) >= 0; });
        md.innerHTML = '<div style="max-width:900px"><div class="lc-row"><h2 style="flex:1;margin:0">📚 Situations de remédiation proposées · ' + esc(NOM) + '</h2><button type="button" class="lc-b" data-x>Fermer</button></div><p class="lc-mut">Propositions de Claude vérifiées sur des sources institutionnelles (programmes, éduscol, académies). Rien n\'est montré aux élèves avant ta validation : « ＋ Ajouter » crée une fiche brouillon dans la séquence « Remédiations ».</p>' +
          '<input class="lc-sel" data-q placeholder="Chercher un apprentissage…" value="' + esc(q || "") + '" style="width:100%;margin:6px 0">' +
          (L.map(function (x, i) { var have = allSits(false).some(function (o) { return tnorm(o.s.t || "") === tnorm(x.t); });
            return '<div class="lc-card"><div class="t"><b>' + esc(x.t) + '</b> <span class="lc-tag">🎯 ' + esc(x.ap) + "</span>" + (x.afl ? ' <span class="lc-tag">' + esc(x.afl) + "</span>" : "") + '</div><div class="lc-pre" style="margin:4px 0">' + esc(x.cons) + '</div><div class="lc-mut" style="margin:0">✅ ' + esc([x.crQ, x.crQl].filter(Boolean).join(" · ")) + "<br>💡 " + esc(x.crR) + "<br>− " + esc(x.simp) + " · + " + esc(x.comp) + (x.src ? "<br>Source : " + esc(x.src) : "") + '</div><div class="lc-row" style="margin:4px 0 0">' + (have ? '<span class="lc-tag ok">✓ déjà dans tes fiches</span>' : '<button type="button" class="lc-b s p" data-add="' + R.indexOf(x) + '">＋ Ajouter à mes fiches (brouillon)</button>') + "</div></div>"; }).join("") || '<p class="lc-mut">Aucune proposition pour cette recherche.</p>') + "</div>";
        md.querySelector("[data-x]").onclick = function () { md.remove(); }; var qi = md.querySelector("[data-q]"); qi.oninput = function () { q = qi.value; Q = tnorm(q); var p = qi.selectionStart; draw(); var q2 = md.querySelector("[data-q]"); q2.focus(); q2.setSelectionRange(p, p); };
        md.querySelectorAll("[data-add]").forEach(function (b) { b.onclick = function () { var x = R[+b.dataset.add]; remLesson(x.ap, x, true); b.outerHTML = '<span class="lc-tag ok">✓ ajoutée en brouillon (séquence « Remédiations »)</span>'; }; }); }
      document.body.appendChild(md); draw(); };
    if (window.EPS_REMED_REF) go(); else loadJS(BASE + "eps-remed-ref.js").then(go, function () { alert("Propositions indisponibles hors ligne pour l'instant."); });
  }
  /* élèves de la classe et leurs critères au degré 1 ou 2 (évaluations de l'appli, toutes grilles) */
  function lowsFor(cls) { evInit(); var out = [];
    (window.EPSE_INST || []).forEach(function (x) { var A = x.A, G; try { G = A.grid().criteres || []; } catch (e) { return; }
      ((typeof A.classes === "function" ? A.classes() || [] : []).filter(function (c) { return same(c.nom, cls); })[0] || { eleves: [] }).eleves.forEach(function (E) { var n = A.name(E), nom = ((n.prenom || "") + " " + (n.nom || "")).trim(), lows = [];
        G.forEach(function (cr) { var v = null; try { v = A.prof(cr, E); } catch (e) {} if (v && v.d != null && v.d <= 1) lows.push({ cr: cr, d: v.d }); });
        if (lows.length) out.push({ nom: nom, lows: lows }); }); });
    return out; }
  /* 🗺 carte des apprentissages d'une séquence : lignes = apprentissages et critères de la grille, colonnes = leçons */
  function carteHtml(seq, cls) {
    var L = lecons().filter(function (l) { return (l.seq || "Sans séquence") === seq && (!cls || forCls(l, cls)); }), rows = {}, order = [];
    var row = function (key, lab, kind) { if (!rows[key]) { rows[key] = { lab: lab, kind: kind, c: {} }; order.push(key); } return rows[key]; };
    L.forEach(function (l, li) { (l.sits || []).forEach(function (x, i) { tagsOf(x).forEach(function (t) { var r = row("t:" + tnorm(t), t, "ap"); (r.c[li] = r.c[li] || []).push(i + 1); }); }); });
    var G = grids(); G.forEach(function (cr) { var r = row("c:" + cr.id, (cr.afl ? cr.afl + " · " : "") + (cr.nom || cr.id), "crit"), T = critTxt(cr);
      L.forEach(function (l, li) { (l.sits || []).forEach(function (x, i) { if ((x.crit || []).indexOf(cr.id) >= 0 || tagsOf(x).some(function (t) { var k = tnorm(t); return k.length >= 3 && (" " + T + " ").indexOf(" " + k) >= 0; })) (r.c[li] = r.c[li] || []).push(i + 1); }); }); });
    var RM = all(KRM).filter(function (r) { return r.app === APP && (!cls || same(r.cls, cls)); });
    var h = '<div style="overflow:auto"><table class="lc-carte"><tr><th>Apprentissage / critère</th>' + L.map(function (l) { return '<th title="' + esc(titreL(l)) + '">' + esc(l.num || "·") + (l.statut === "brouillon" ? "✨" : "") + "</th>"; }).join("") + "<th>Total</th><th>🎯</th></tr>" +
      order.map(function (k) { var r = rows[k], n = Object.keys(r.c).length, rm = r.kind === "ap" ? RM.filter(function (x) { return tnorm(x.tag || "").indexOf(k.slice(2)) >= 0; }).length : 0;
        return '<tr class="' + (n === 0 ? "vide" : n === 1 ? "une" : "") + '"><td>' + (r.kind === "crit" ? "📋 " : "🎯 ") + esc(r.lab) + "</td>" + L.map(function (l, li) { return "<td>" + (r.c[li] ? "●<small>" + r.c[li].join(",") + "</small>" : "") + "</td>"; }).join("") + "<td><b>" + n + "</b>" + (n === 0 ? " ⚠" : "") + "</td><td>" + (rm || "") + "</td></tr>"; }).join("") + "</table></div>" +
      '<p class="lc-mut">● = travaillé dans la leçon (n° des situations). ⚠ ligne rouge : critère de ta grille jamais travaillé ; orange : une seule leçon. 🎯 = propositions de remédiation faites. Leçons sans apprentissage noté : ' + (L.filter(function (l) { return !(l.sits || []).some(function (x) { return tagsOf(x).length; }); }).map(function (l) { return esc(l.num || l.titre || "?"); }).join(", ") || "aucune") + ".</p>";
    return L.length ? h : '<p class="lc-mut">Aucune leçon dans cette séquence.</p>';
  }
  function fld(k, lab, v, ai, attrs, input) { if (PHF[k] && !/placeholder=/.test(attrs || "")) attrs = (attrs || "") + ' placeholder="' + esc(PHF[k]) + '"'; return '<label class="lc-f' + (ai ? " ai" : "") + '"><span>' + esc(lab) + "</span>" + (input ? '<input ' + attrs + ' value="' + esc(v || "") + '">' : "<textarea " + attrs + ">" + esc(v || "") + "</textarea>") + "</label>"; }
  function imgBox(kind, ref) { var im = ref && get(KI, ref); return '<div class="lc-row">' + (im ? '<img class="lc-img" src="' + im.d + '" alt="schéma">' : "") + '<label class="lc-b s" style="display:inline-flex;align-items:center">🖼 ' + (im ? "Changer" : "Ajouter") + ' le schéma<input type="file" accept="image/*" data-img="' + kind + '" hidden></label>' + (im ? '<button type="button" class="lc-b s" data-noimg="' + kind + '">✕ Retirer</button>' : "") + "</div>"; }
  function saveEdit() { if (WORK) { clearTimeout(SAVE_T); put(KL, WORK); } }
  function drawEdit() {
    var l = get(KL, EDIT); if (!l) { EDIT = null; return drawList(); }
    WORK = JSON.parse(JSON.stringify(l)); var A = WORK.ai || {}, br = WORK.statut === "brouillon"; var GR = grids();
    var h = '<div class="lc-row"><button type="button" class="lc-b s" data-back>← Retour</button><span style="flex:1"></span>' + '<button type="button" class="lc-b s" data-bank aria-pressed="' + !!WORK.banque + '">' + (WORK.banque ? "⭐ Dans ma banque" : "☆ Ranger dans ma banque") + "</button>" + (br ? '<span class="lc-tag br">✨ brouillon : invisible pour les élèves</span>' : '<span class="lc-tag ok">✓ validée</span>') + "</div>" +
      (br ? '<div class="lc-warn">Relis et corrige les champs en jaune (proposés par Claude), puis « ✓ Valider ». Tant que la leçon n\'est pas validée, elle ne peut être ni programmée ni montrée aux élèves.' + (WORK.sources ? "<br><small>Sources indiquées par Claude : " + esc(WORK.sources) + "</small>" : "") + "</div>" : "") +
      '<div class="lc-box"><div class="lc-g3">' + fld("seq", "Séquence", WORK.seq, A.seq, 'data-f="seq" list="lc-seqs"', true) + fld("num", isSitF(WORK) ? "N° de situation" : "N° de leçon", WORK.num, A.num, 'data-f="num"', true) + fld("duree", "Durée", WORK.duree, A.duree, 'data-f="duree" placeholder="ex. 1 h 45"', true) + "</div>" +
      fld("titre", "Titre", WORK.titre, A.titre, 'data-f="titre"', true) + '<label class="lc-f"><span>Voie</span><select class="lc-sel" data-voie style="width:100%"><option value="gt"' + (voieDe(WORK) === "gt" ? " selected" : "") + '>🎓 Générale et technologique (AFL)</option><option value="pro"' + (voieDe(WORK) === "pro" ? " selected" : "") + '>🛠 Professionnelle (AFLP)</option></select></label>' + '<datalist id="lc-seqs">' + seqs().map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("") + "</datalist></div>" +
      '<div class="lc-box"><h3 style="margin-top:4px">🎯 Objectifs et but</h3><div class="lc-g3">' + F.slice(0, 3).map(function (x) { return fld(x[0], x[1], WORK[x[0]], A[x[0]], 'data-f="' + x[0] + '"'); }).join("") + "</div>" + fld("but", "But de la leçon", WORK.but, A.but, 'data-f="but"') + fld("cont", "Contenus (trame de séquence)", WORK.cont, A.cont, 'data-f="cont"') + "</div>" +
      '<div class="lc-box"><h3 style="margin-top:4px">🧰 Dispositif et matériel</h3>' + fld("disp", "Dispositif", WORK.disp, A.disp, 'data-f="disp"') + fld("mat", "Matériel", WORK.mat, A.mat, 'data-f="mat"') + "</div>" +
      '<div class="lc-box"><h3 style="margin-top:4px">🔥 Échauffement</h3>' + fld("ech", "Consigne", WORK.ech, A.ech, 'data-f="ech"') + imgBox("ech", WORK.echImg) + '<div class="lc-row" style="margin:6px 0 0"><button type="button" class="lc-b s" data-echbq>🔥 Échauffements types (8, 12, 15 min)</button><button type="button" class="lc-b s" data-echkeep title="Garder cet échauffement dans ma banque">⭐ Garder dans ma banque</button></div>' + (orDispo() ? '<div class="lc-row" style="margin:6px 0 0"><button type="button" class="lc-b s" data-por aria-pressed="' + !!WORK.por + '" style="' + (WORK.por ? "background:#C99A06;border-color:#C99A06;color:#fff" : "") + '">' + (WORK.por ? "✓ " : "") + "🥇 Partenaire en or à l'échauffement</button><small class=\"lc-mut\">" + (WORK.por ? "inclus : proposé dans 🧰 Installation et échauffement du Suivi" : "non inclus") + "</small></div>" : "") + '</div>' +
      (WORK.sits || []).map(function (s, i) { return '<div class="lc-box"><div class="lc-row" style="margin:0"><h3 style="margin:4px 0;flex:1">🏃 Situation ' + (i + 1) + "</h3>" + '<button type="button" class="lc-b s" data-sitkeep="' + i + '" title="Garder cette situation dans ma banque">⭐ Banque</button><button type="button" class="lc-b s" data-sitprt="' + i + '" title="Imprimer cette situation seule">🖨</button><button type="button" class="lc-b s" data-rmsit="' + i + '">✕ Retirer</button></div>' + fld("t", SF[0][1], s.t, A["s" + i + ".t"], 'data-s="' + i + '" data-f="t"', true) + fld("cons", SF[1][1], s.cons, A["s" + i + ".cons"], 'data-s="' + i + '" data-f="cons"') + imgBox("s" + i, s.img) +
        '<div class="lc-g3">' + SF.slice(2, 4).map(function (x) { return fld(x[0], x[1], s[x[0]], A["s" + i + "." + x[0]], 'data-s="' + i + '" data-f="' + x[0] + '"'); }).join("") + "</div>" + fld("crR", SF[4][1], s.crR, A["s" + i + ".crR"], 'data-s="' + i + '" data-f="crR"') +
        '<div class="lc-g3">' + SF.slice(5).map(function (x) { return fld(x[0], x[1], s[x[0]], A["s" + i + "." + x[0]], 'data-s="' + i + '" data-f="' + x[0] + '"'); }).join("") + "</div>" +
        fld("ind", "🎨 Indicateur coloré (facultatif) : intitulé ; seuil orange ; seuil vert ; unité — ex. « Services réussis sur 10 ; 6 ; 8 » ou « Temps sur 30 m ; 6,2 ; 5,6 ; s » (plus petit = mieux si le vert est sous l'orange)", s.ind, A["s" + i + ".ind"], 'data-s="' + i + '" data-f="ind"') +
        fld("th", "🏷 Thème (pour classer tes situations)", s.th, A["s" + i + ".th"], 'data-s="' + i + '" data-f="th" list="lc-ths" placeholder="Ex. : rompre l\'échange, défendre sa cible…"', true) +
        '<details class="lc-sx"' + (s.org || s.secu || s.info ? " open" : "") + '><summary>👥 Organisation et rôles · ⚠ Sécurité · 📎 Compléments <small>(facultatif)</small></summary>' + fld("org", "👥 Organisation et rôles de cette situation (vide = ceux de la leçon)", s.org, A["s" + i + ".org"], 'data-s="' + i + '" data-f="org" rows="2" placeholder="Ex. : par 4 : 2 joueurs, 1 arbitre, 1 observateur ; on tourne toutes les 3 min"') +
        fld("secu", "⚠ Sécurité (affichée en rouge à l'élève)", s.secu, A["s" + i + ".secu"], 'data-s="' + i + '" data-f="secu" placeholder="Une ligne, ou touche une proposition"', true) + '<div class="lc-row" style="gap:6px;margin:4px 0 0">' + secuList().map(function (x, j) { return '<button type="button" class="lc-b s" data-secu="' + i + "|" + j + '">＋ ' + esc(x) + "</button>"; }).join("") + "</div>" +
        fld("info", "📎 Compléments (conseils, repères, contenus, erreurs fréquentes…) : pour toi et pour Claude, jamais montrés aux élèves", s.info, A["s" + i + ".info"], 'data-s="' + i + '" data-f="info" rows="3" placeholder="Ce qui ne rentre dans aucune case : Claude s\'en sert pour ses conseils et ses propositions"') + "</details>" +
        '<div class="lc-ap">' + fld("ap", "🎯 Apprentissage travaillé (mots-clés séparés par des virgules)", s.ap, A["s" + i + ".ap"], 'data-s="' + i + '" data-f="ap" list="lc-aps"', true) +
        (function () { var F = [], ct = null; try { F = onFiches(); ct = ctCfg(); } catch (e) {} if (!F.length && !ct) return ""; return '<label class="lc-f"><span>📊 Fiche d\'observation liée (bouton « Observer » de la situation côté élève : il arrive directement sur cette fiche)</span><select class="lc-sel" data-sobs="' + i + '" style="width:100%">' + (function () { var k = oLink(oLabelOf(s)); return '<option value="">' + (k ? "— automatique : " + esc(k.f.t) + " (compteur « " + esc(k.t) + " ») —" : "— automatique : aucun compteur reconnu —") + '</option><option value="~"' + (s.obs === "~" ? " selected" : "") + ">Aucune</option>"; })() + (ct ? '<option value="ct"' + (s.obs === "ct" ? " selected" : "") + ">🟩 " + esc(ct.t || "Gagner avec la manière") + " : contrat</option>" : "") + F.map(function (f) { return '<option value="' + esc(f.id) + '"' + (s.obs === f.id ? " selected" : "") + ">" + esc(f.t) + "</option>"; }).join("") + "</select></label>"; })() +
        (function () { var G = techAll(), au = s.tech ? null : techFor(s); if (!G.length) return ""; return '<label class="lc-f"><span>📘 Fiche technique liée (bouton « Le geste » côté élève)</span><select class="lc-sel" data-stech="' + i + '" style="width:100%"><option value="">— automatique d\'après le titre' + (au ? " : " + esc(au.t) : " (aucune trouvée)") + ' —</option><option value="~"' + (s.tech === "~" ? " selected" : "") + ">Aucune</option>" + G.map(function (g) { return '<optgroup label="' + esc(g.grp) + '">' + g.L.map(function (f) { return '<option value="' + esc(f.t) + '"' + (s.tech && nn(s.tech) === nn(f.t) ? " selected" : "") + ">" + esc(f.t) + "</option>"; }).join("") + "</optgroup>"; }).join("") + "</select></label>"; })() +
        '<div class="lc-row" style="margin:2px 0 0"><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" data-sauto="' + i + '"' + (s.noauto ? "" : " checked") + ' style="width:20px;height:20px"> Les élèves la retrouvent en autonomie (remédiation)</label><span style="flex:1"></span><button type="button" class="lc-b s" data-recsit="' + i + '">🎯 Proposer à des élèves</button></div>' + (GR.length ? '<div class="lc-row" style="gap:6px;margin:4px 0 0"><span class="lc-mut" style="margin:0">📋 Critères d\'évaluation travaillés :</span>' + GR.map(function (cr) { var on = (s.crit || []).indexOf(cr.id) >= 0; return '<button type="button" class="lc-b s" data-crit="' + i + "|" + esc(cr.id) + '" aria-pressed="' + on + '"' + (on ? ' style="background:' + COL + ';color:#fff;border-color:' + COL + '"' : "") + ">" + esc((cr.afl ? cr.afl + " · " : "") + (cr.nom || cr.id)) + "</button>"; }).join("") + "</div>" : "") + '</div></div>'; }).join("") +
      '<datalist id="lc-ths">' + themeList().map(function (t) { return "<option>" + esc(t) + "</option>"; }).join("") + "</datalist>" +
      '<datalist id="lc-aps">' + allTags().map(function (t) { return "<option>" + esc(t.t) + "</option>"; }).join("") + "</datalist>" +
      '<div class="lc-row"><button type="button" class="lc-b s" data-addsit>＋ Ajouter une situation</button><button type="button" class="lc-b s" data-sitbq>📚 Banque de situations</button></div>' +
      (function () { var IL = indList(), on = WORK.indic || [], extra = on.filter(function (x) { return IL.indexOf(x) < 0; }); return '<div class="lc-box"><h3 style="margin-top:4px">📈 Indicateurs de performance</h3><p class="lc-mut">Ce que les élèves relèvent pendant la leçon. Liste réglable : ⚙ Réglages → 🎛 Paramètres → Fiches de leçon.</p><div class="lc-row" style="gap:6px">' +
        IL.concat(extra).map(function (t) { var o = on.indexOf(t) >= 0; return '<button type="button" class="lc-b s' + (o ? " p" : "") + '" data-indic="' + esc(t) + '" aria-pressed="' + o + '">' + (o ? "✓ " : "") + esc(t) + "</button>"; }).join("") + '<button type="button" class="lc-b s" data-indicadd>＋ Autre</button></div>' + (on.length ? '<p class="lc-mut" style="margin:6px 0 0">🔗 Multicompteur : ' + on.map(function (t) { var k = null; try { k = oLink(t); } catch (e) {} return esc(t) + " → " + (k ? "« " + esc(k.t) + " » (" + esc(k.f.t) + ")" : "—"); }).join(" · ") + "</p>" : "") + "</div>"; })() +
      '<div class="lc-box"><h3 style="margin-top:4px">🏆 Remise en action et bilan</h3>' + RF.map(function (x) { return fld(x[0], x[1], WORK[x[0]], A[x[0]], 'data-f="' + x[0] + '"'); }).join("") + "</div>" +
      '<div class="lc-box"><h3 style="margin-top:4px">👥 Classes concernées</h3><p class="lc-mut">La leçon fait partie de la séquence de ces classes (une classe qui a des leçons attribuées ne voit que les siennes).</p><div class="lc-row">' +
        classes().map(function (c) { var on = (WORK.cls || []).some(function (x) { return same(x, c); }); return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-ecl="' + esc(c) + '">' + (on ? "✓ " : "") + esc(c) + "</button>"; }).join("") +
        ((WORK.cls || []).length ? '<button type="button" class="lc-b s" data-ecl0>Toutes les classes</button>' : "") + "</div></div>" +
      '<div class="lc-box"><h3 style="margin-top:4px">📅 Programmer pour une classe</h3><p class="lc-mut">À l\'heure prévue, la leçon s\'ouvre toute seule sur les tablettes élèves de la classe (compte à rebours avant).</p>' +
      (br ? '<div class="lc-warn">Valide d\'abord la leçon pour pouvoir la programmer.</div>' : '<div class="lc-row"><select class="lc-sel" data-pc>' + classes().sort(function (a, b) { return forCls(WORK, b) - forCls(WORK, a); }).map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + '</select><input type="datetime-local" class="lc-sel" data-pt><button type="button" class="lc-b s" data-padd>📅 Programmer</button><button type="button" class="lc-b s" data-launch>▶ Lancer maintenant…</button></div><div class="lc-row" data-slots></div>') +
      (WORK.prog || []).sort(function (a, b) { return a.at - b.at; }).map(function (p, i) { return '<div class="lc-row"><span class="lc-tag pg">📅 ' + esc(p.c) + " · " + esc(hm(p.at)) + (p.at < Date.now() ? " (passée)" : "") + '</span><button type="button" class="lc-b s" data-prm="' + p.at + "|" + esc(p.c) + '">✕</button></div>'; }).join("") + "</div>" +
      '<div class="lc-row"><button type="button" class="lc-b" data-fill>✨ Compléter les rubriques vides avec Claude</button><button type="button" class="lc-b" data-refmt title="Claude range chaque élément de la fiche dans la bonne rubrique, sans rien inventer">🔁 Remettre en forme (modèle)</button>' + (WORK.avant ? '<button type="button" class="lc-b" data-undo>↺ Annuler la remise en forme</button>' : "") + (br ? '<button type="button" class="lc-b p" data-ok>✓ Valider (relu et corrigé)</button>' : '<button type="button" class="lc-b" data-unok>Repasser en brouillon</button>') + '<button type="button" class="lc-b" data-modfill title="Remplit seulement les rubriques vides avec ton modèle">📋 Compléter avec mon modèle</button><button type="button" class="lc-b" data-modsave title="Toute nouvelle leçon partira de cette fiche (sans séquence, numéro ni titre)">📋 En faire mon modèle</button><button type="button" class="lc-b" data-dup>⧉ Dupliquer</button><button type="button" class="lc-b" data-print>🖨 Imprimer la fiche</button><button type="button" class="lc-b" data-pack title="Fiche de leçon, fiches techniques, fiche d\'observation et fiches rôles en un seul document">🖨 Dossier de la leçon</button><button type="button" class="lc-b" data-see>👁 Voir comme un élève</button><span style="flex:1"></span><button type="button" class="lc-b" data-del style="border-color:#C0392B;color:#C0392B">🗑 Supprimer</button></div><p class="lc-mut" data-msg></p>';
    var el = shell(h), msg = el.querySelector("[data-msg]");
    function later() { clearTimeout(SAVE_T); SAVE_T = setTimeout(function () { if (WORK) put(KL, WORK); /* fiche supprimée ou fermée entre-temps : rien à enregistrer */ }, 700); }
    el.addEventListener("input", function (e) {
      var t = e.target, f = t.dataset.f; if (!f) return; var s = t.dataset.s;
      if (s != null) { WORK.sits[+s][f] = t.value; if (WORK.ai) delete WORK.ai["s" + s + "." + f]; } else { WORK[f] = t.value; if (WORK.ai) delete WORK.ai[f]; }
      var lab = t.closest(".lc-f"); if (lab) lab.classList.remove("ai"); later();
    });
    el.querySelector("[data-back]").onclick = function () { saveEdit(); EDIT = null; draw(); };
    el.querySelectorAll("[data-ecl]").forEach(function (b) { b.onclick = function () { saveEdit(); var c = b.dataset.ecl, on = (WORK.cls || []).some(function (x) { return same(x, c); });
      WORK.cls = on ? WORK.cls.filter(function (x) { return !same(x, c); }) : (WORK.cls || []).concat([c]); put(KL, WORK); draw(); }; });
    var e0 = el.querySelector("[data-ecl0]"); if (e0) e0.onclick = function () { saveEdit(); WORK.cls = []; put(KL, WORK); draw(); };
    el.querySelector("[data-bank]").onclick = function () { WORK.banque = !WORK.banque; put(KL, WORK); this.textContent = WORK.banque ? "⭐ Dans ma banque" : "☆ Ranger dans ma banque"; this.setAttribute("aria-pressed", String(!!WORK.banque)); };
    el.querySelectorAll("[data-crit]").forEach(function (b) { b.onclick = function () { var p = b.dataset.crit.split("|"), x = WORK.sits[+p[0]], c = x.crit = x.crit || [], j = c.indexOf(p[1]); if (j >= 0) c.splice(j, 1); else c.push(p[1]); put(KL, WORK); var on = j < 0; b.setAttribute("aria-pressed", String(on)); b.style.cssText = on ? "background:" + COL + ";color:#fff;border-color:" + COL : ""; }; });
    el.querySelectorAll("[data-secu]").forEach(function (b) { b.onclick = function () { var p = b.dataset.secu.split("|"), x = WORK.sits[+p[0]], L = secuList()[+p[1]]; if (!x || !L) return; var cur0 = String(x.secu || "").trim(); if (cur0.indexOf(L) >= 0) return; x.secu = cur0 ? cur0 + " ; " + L : L; var f = el.querySelector('[data-s="' + p[0] + '"][data-f="secu"]'); if (f) f.value = x.secu; put(KL, WORK); }; });
    el.querySelectorAll("[data-sitprt]").forEach(function (b) { b.onclick = function () { saveEdit(); var l = get(KL, EDIT) || WORK, i = +b.dataset.sitprt, x = (l.sits || [])[i]; if (!x || (!x.t && !x.cons)) { alert("Remplis d'abord la situation."); return; } printOpen([l], (x.t || "Situation " + (i + 1)), { sit: i }); }; });
    el.querySelectorAll("[data-sauto]").forEach(function (c) { c.onchange = function () { var x = WORK.sits[+c.dataset.sauto]; if (c.checked) delete x.noauto; else x.noauto = 1; put(KL, WORK); }; });
    el.querySelectorAll("[data-recsit]").forEach(function (b) { b.onclick = function () { saveEdit(); var x = WORK.sits[+b.dataset.recsit]; if (!x.t && !x.cons) { alert("Remplis d'abord la situation."); return; } if (WORK.statut === "brouillon") { alert("Valide d'abord la leçon : un brouillon n'est jamais montré aux élèves."); return; } recOpen([{ l: WORK, i: +b.dataset.recsit, s: x, k: WORK.id + ":s" + b.dataset.recsit }]); }; });
    el.querySelector("[data-refmt]").onclick = function () { var b = this; saveEdit(); b.disabled = true; msg.textContent = "Claude remet la fiche en forme selon ton modèle (sans rien inventer)…";
      refmt(get(KL, EDIT), true).then(function () { draw(); }).catch(function (e) { msg.textContent = "⚠ " + e.message; b.disabled = false; }); };
    var un = el.querySelector("[data-undo]"); if (un) un.onclick = function () { if (!confirm("Revenir à la fiche d'avant la remise en forme ?")) return; var A0 = WORK.avant; F.concat(RF).forEach(function (x) { WORK[x[0]] = ""; }); WORK.sits = []; delete WORK.echImg; Object.keys(A0).forEach(function (k) { WORK[k] = A0[k]; }); if (!WORK.sits.length) WORK.sits = [{}, {}]; delete WORK.avant; WORK.ai = {}; put(KL, WORK); draw(); };
    el.querySelector("[data-modsave]").onclick = function () { saveEdit(); /* 06/12/2026 : fenêtre de l'appli, deux choix nommés (plus « OK / Annuler ») */
      var modAsk = window.epsConfirm && !(navigator.webdriver && !window.EPS_DLG_FORCE) ? epsConfirm("Ce modèle sert pour toutes tes activités, ou seulement pour " + NOM + " ?", { titre: "📋 Mon modèle de fiche", oui: "Toutes les activités", non: "Seulement " + NOM }) : Promise.resolve(confirm("Ce modèle sert pour toutes tes activités ?\n\nOK = toutes les activités · Annuler = seulement " + NOM));
      modAsk.then(function (both) {
      put(KMOD, { id: both ? "lcmod" : "lcmod." + APP, f: modFields(WORK), from: titreL(WORK), at: Date.now() }); if (both) { var o = get(KMOD, "lcmod." + APP); if (o) { o.del = 1; put(KMOD, o); } }
      msg.textContent = "✓ Modèle enregistré" + (both ? " pour toutes les activités" : " pour " + NOM) + " : chaque « ＋ Nouvelle leçon » part de cette fiche (sans séquence, numéro ni titre). Les schémas sont repris."; }); };
    el.querySelector("[data-modfill]").onclick = function () { var M = modele(); if (!M || !M.f) { alert("Pas encore de modèle : remplis une fiche comme tu les fais d'habitude, puis « 📋 En faire mon modèle »."); return; } var f = M.f, n = 0;
      Object.keys(f).forEach(function (k) { if (k === "sits") return; if (!WORK[k]) { WORK[k] = f[k]; n++; } });
      (f.sits || []).forEach(function (fs, i) { var w = WORK.sits[i] || (WORK.sits[i] = {}); Object.keys(fs).forEach(function (k) { if (!w[k]) { w[k] = fs[k]; n++; } }); });
      put(KL, WORK); draw(); var m2 = OV.querySelector("[data-msg]"); if (m2) m2.textContent = n ? "✓ " + n + " rubrique(s) vide(s) remplie(s) avec ton modèle." : "Rien à compléter : toutes les rubriques du modèle sont déjà remplies."; };
    el.querySelector("[data-addsit]").onclick = function () { saveEdit(); WORK.sits.push({}); put(KL, WORK); draw(); };
    el.querySelectorAll("[data-sobs]").forEach(function (sl) { sl.onchange = function () { var x = WORK.sits[+sl.dataset.sobs]; if (!x) return; if (sl.value) x.obs = sl.value; else delete x.obs; put(KL, WORK); }; });
    el.querySelectorAll("[data-stech]").forEach(function (sl) { sl.onchange = function () { var x = WORK.sits[+sl.dataset.stech]; if (!x) return; if (sl.value) x.tech = sl.value; else delete x.tech; put(KL, WORK); }; });
    var pkb = el.querySelector("[data-pack]"); if (pkb) pkb.onclick = function () { saveEdit(); packOpen(get(KL, EDIT) || WORK); };
    var sbq = el.querySelector("[data-sitbq]"); if (sbq) sbq.onclick = function () { saveEdit(); sitBank(function (x) { var w = get(KL, EDIT); if (!w) return; w.sits = w.sits || []; var j = w.sits.findIndex(function (z) { return !z.t && !z.cons && !z.crQ && !z.crR; }); if (j >= 0) w.sits[j] = x; else w.sits.push(x); put(KL, w); draw(); }); };
    var ebq = el.querySelector("[data-echbq]"); if (ebq) ebq.onclick = function () { saveEdit(); echBank(function (t, add) { var w = get(KL, EDIT); if (!w) return; w.ech = add && w.ech ? w.ech + "\n" + t : t; if (w.ai) delete w.ai.ech; put(KL, w); draw(); }); };
    var por = el.querySelector("[data-por]"); if (por) por.onclick = function () { saveEdit(); WORK.por = WORK.por ? 0 : 1; put(KL, WORK); draw(); };
    var ekp = el.querySelector("[data-echkeep]"); if (ekp) ekp.onclick = function () { saveEdit(); if (!String(WORK.ech || "").trim()) { alert("Écris d'abord l'échauffement."); return; } var keep = function (v) { var d = parseInt(v || "", 10); put(KMOD, { id: "bqe|" + uid(), k: "bqe", app: APP, d: d > 0 ? d : 0, t: WORK.ech }); ekp.textContent = "✓ Gardé dans ma banque"; };
      /* 06/12/2026 : pavé de l'appli (jamais le clavier Android) ; « Annuler » = gardé sans durée, comme avant */
      if (window.epsPin && !(navigator.webdriver && !window.EPS_DLG_FORCE)) epsPin({ title: "🔢 Durée en minutes (facultatif)", letters: false, min: 1, max: 3, noAuto: true, show: true }).then(keep); else keep(prompt("Durée en minutes (facultatif) :", "")); };
    el.querySelectorAll("[data-sitkeep]").forEach(function (b) { b.onclick = function () { saveEdit(); var x = WORK.sits[+b.dataset.sitkeep]; if (!x || (!x.t && !x.cons)) { alert("Remplis d'abord la situation."); return; } var c = {}; ["t", "cons", "crQ", "crQl", "crR", "simp", "comp", "ap", "ind", "th", "org", "secu", "info"].forEach(function (k) { if (x[k]) c[k] = x[k]; }); put(KMOD, { id: "bqs|" + uid(), k: "bqs", app: APP, s: c }); b.textContent = "✓ Gardée"; }; });
    el.querySelectorAll("[data-indic]").forEach(function (b) { b.onclick = function () { saveEdit(); var t = b.dataset.indic, L = WORK.indic = WORK.indic || [], j = L.indexOf(t); if (j >= 0) L.splice(j, 1); else L.push(t); put(KL, WORK); draw(); }; });
    var ia = el.querySelector("[data-indicadd]"); if (ia) ia.onclick = function () { var t = (prompt("Indicateur de performance (ex. « Services réussis sur 10 ») :", "") || "").trim(); if (!t) return; saveEdit(); WORK.indic = (WORK.indic || []).concat([t]); put(KL, WORK); draw(); };
    el.querySelectorAll("[data-rmsit]").forEach(function (b) { b.onclick = function () { if (!confirm("Retirer la situation " + (+b.dataset.rmsit + 1) + " ?")) return; WORK.sits.splice(+b.dataset.rmsit, 1); WORK.ai = {}; put(KL, WORK); draw(); }; });
    el.querySelectorAll("[data-img]").forEach(function (inp) { inp.onchange = function () { var f = inp.files[0]; if (!f) return; var k = inp.dataset.img;
      (function go(max, q) { shrink(f, max, q).then(function (d) { if (d.length > 30000 && max > 240) return go(Math.round(max * 0.8), Math.max(0.35, q - 0.08)); var id = uid(); put(KI, { id: id, d: d }); if (k === "ech") WORK.echImg = id; else WORK.sits[+k.slice(1)].img = id; put(KL, WORK); draw(); }).catch(function (e) { msg.textContent = "⚠ " + e.message; }); })(620, 0.6); }; });
    el.querySelectorAll("[data-noimg]").forEach(function (b) { b.onclick = function () { var k = b.dataset.noimg; if (k === "ech") WORK.echImg = ""; else WORK.sits[+k.slice(1)].img = ""; put(KL, WORK); draw(); }; });
    var vs = el.querySelector("[data-voie]"); if (vs) vs.onchange = function () { WORK.voie = vs.value; saveEdit(); };
    var ok = el.querySelector("[data-ok]"); if (ok) ok.onclick = function () { WORK.statut = "ok"; WORK.ai = {}; WORK.val = Date.now(); put(KL, WORK); draw(); };
    var un = el.querySelector("[data-unok]"); if (un) un.onclick = function () { WORK.statut = "brouillon"; put(KL, WORK); draw(); };
    el.querySelector("[data-dup]").onclick = function () { saveEdit(); var c = JSON.parse(JSON.stringify(WORK)); c.id = uid(); c.cr = Date.now(); c.prog = []; c.titre = (c.titre || "") + " (copie)"; put(KL, c); EDIT = c.id; draw(); };
    el.querySelector("[data-del]").onclick = function () { if (!confirm("Supprimer cette leçon ?")) return; if (!confirm("Elle disparaîtra sur toutes les tablettes. Tu pourras la retrouver 30 jours dans la corbeille (Réglages de l'accueil).")) return; try { var lt = get(KL, EDIT); if (window.EPSD && EPSD.trash && lt) EPSD.trash.keep({ type: "Fiche de leçon", label: titreL(lt), sub: NOM, items: [{ key: KL, id: EDIT }] }); } catch (e) {} WORK = null; del(KL, EDIT); EDIT = null; draw(); };
    el.querySelector("[data-see]").onclick = function () { saveEdit(); showStudent(WORK, null, true); };
    el.querySelector("[data-print]").onclick = function () { saveEdit(); printOpen([get(KL, EDIT) || WORK], titreL(WORK)); };
    var pa = el.querySelector("[data-padd]"); if (pa) {
      var pt = el.querySelector("[data-pt]"), d0 = new Date(Date.now() + 864e5); d0.setHours(8, 0, 0, 0); pt.value = new Date(d0 - d0.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
      pa.onclick = function () { var c = el.querySelector("[data-pc]").value, at = new Date(pt.value).getTime(); if (!c || !at) { msg.textContent = "Choisis la classe, la date et l'heure."; return; } saveEdit(); WORK.prog = (WORK.prog || []).filter(function (p) { return !(same(p.c, c) && Math.abs(p.at - at) < 6e4); }); WORK.prog.push({ c: c, at: at }); put(KL, WORK); draw(); };
      var pcs = el.querySelector("[data-pc]"), sb = el.querySelector("[data-slots]");
      var drawSlots = function () { var S = edtSlots(pcs.value, 6); sb.innerHTML = S === null ? '<span class="lc-mut">Pas d\'emploi du temps sur cette tablette (appli EDT) : choisis la date et l\'heure.</span>' : S.length ? '<span class="lc-mut">Prochains cours (emploi du temps) :</span>' + S.map(function (x) { return '<button type="button" class="lc-b s" data-slot="' + x.at + '">' + esc(hm(x.at)) + "</button>"; }).join("") : '<span class="lc-mut">Aucun cours de ' + esc(NOM) + " à venir pour cette classe dans l'emploi du temps.</span>";
        sb.querySelectorAll("[data-slot]").forEach(function (b) { b.onclick = function () { var d = new Date(+b.dataset.slot); pt.value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); sb.querySelectorAll("[data-slot]").forEach(function (x) { x.classList.toggle("p", x === b); }); }; }); };
      pcs.onchange = drawSlots; drawSlots();
      el.querySelector("[data-launch]").onclick = function () { saveEdit(); var c = el.querySelector("[data-pc]").value; startLive(c, WORK.id); TAB = "live"; EDIT = null; LIVECLS = c; draw(); };
    }
    el.querySelectorAll("[data-prm]").forEach(function (b) { b.onclick = function () { var p = b.dataset.prm.split("|"); WORK.prog = (WORK.prog || []).filter(function (x) { return !(String(x.at) === p[0] && x.c === p.slice(1).join("|")); }); put(KL, WORK); draw(); }; });
    el.querySelector("[data-fill]").onclick = function () { var b = this; saveEdit(); b.disabled = true; msg.textContent = "Claude complète les rubriques vides à partir de tes documents…";
      ask({ op: "lecon", mode: "completer", act: NOM, base: compact(WORK), docs: docsFor(), lecons: lecons().filter(function (x) { return x.seq === WORK.seq && x.id !== WORK.id; }).map(compact) })
        .then(function (r) { var l = fromAI(get(KL, EDIT), r.lecon || {}, true); return aiConfirm([aiSum(l)], { titre: "Compléter la fiche avec ces propositions ?", oui: "Compléter" }).then(function (ok) { if (ok) put(KL, l); else msg.textContent = "Rien n'a été ajouté."; b.disabled = false; draw(); }); }).catch(function (e) { msg.textContent = "⚠ " + e.message; b.disabled = false; }); };
  }

  /* ---- Claude : propositions ---- */
  function aiDialog() {
    var S = seqs().filter(function (s) { return s !== "Sans séquence"; }), D = docList();
    var md = document.createElement("div"); md.className = "lc-modal";
    md.innerHTML = '<div><h2>✨ Proposer avec Claude</h2><p class="lc-mut">Claude s\'appuie d\'abord sur tes documents déposés (' + D.filter(function (d) { return d.use; }).length + " utilisé" + (D.length > 1 ? "s" : "") + ") et sur tes leçons. Tout arrive en brouillon, à relire et valider.</p>" +
      '<label class="lc-f"><span>Ce que tu veux</span><select class="lc-sel" data-mode style="width:100%">' +
      (D.length ? '<option value="importer">Mettre en forme une leçon de mes documents (sans rien inventer)</option>' : "") +
      '<option value="suivante">La leçon suivante d\'une séquence</option><option value="nouvelle">Une nouvelle leçon (thème libre)</option>' +
      (S.length ? '<option value="simple">Une séquence parallèle plus simple</option><option value="difficile">Une séquence parallèle plus difficile</option><option value="variante">Une séquence parallèle de même niveau (autres situations)</option>' : "") + "</select></label>" +
      '<label class="lc-f" data-wdoc><span>Document</span><select class="lc-sel" data-doc style="width:100%">' + D.map(function (d) { return '<option value="' + d.id + '">' + esc(d.nom) + "</option>"; }).join("") + "</select></label>" +
      '<label class="lc-f" data-wseq><span>Séquence</span><input data-seq list="lc-seq2" value="' + esc(S[S.length - 1] || "") + '"><datalist id="lc-seq2">' + S.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("") + "</datalist></label>" +
      '<label class="lc-f"><span>Voie (textes officiels utilisés)</span><select class="lc-sel" data-voie style="width:100%"><option value="gt"' + (voieDe(null) === "gt" ? " selected" : "") + '>🎓 Voie générale et technologique (AFL, bac général)</option><option value="pro"' + (voieDe(null) === "pro" ? " selected" : "") + '>🛠 Voie professionnelle (AFLP, CCF Bac pro / CAP)</option></select></label>' +
      '<label class="lc-f"><span>Précisions (facultatif)</span><textarea data-cons placeholder="ex. leçon 3 du document ; classe de 2de ; 24 élèves ; gymnase avec 4 terrains…"></textarea></label>' +
      '<div class="lc-row"><button type="button" class="lc-b p" data-go>✨ Proposer</button><button type="button" class="lc-b" data-cancel>Annuler</button></div><p class="lc-mut" data-msg></p></div>';
    document.body.appendChild(md);
    var sel = md.querySelector("[data-mode]"), msg = md.querySelector("[data-msg]");
    function vis() { var v = sel.value; md.querySelector("[data-wdoc]").style.display = v === "importer" ? "" : "none"; md.querySelector("[data-wseq]").querySelector("span").textContent = /simple|difficile|variante/.test(v) ? "Séquence de départ" : "Séquence"; }
    sel.onchange = vis; vis();
    md.querySelector("[data-cancel]").onclick = function () { md.remove(); };
    md.querySelector("[data-go]").onclick = function () {
      var b = this, mode = sel.value, seq = md.querySelector("[data-seq]").value.trim(), cons = md.querySelector("[data-cons]").value, L = lecons().filter(function (x) { return x.seq === seq; });
      VOIE_ASK = md.querySelector("[data-voie]").value; setTimeout(function () { VOIE_ASK = null; }, 600000);
      b.disabled = true;
      if (/simple|difficile|variante/.test(mode)) {
        if (!L.length) { msg.textContent = "Cette séquence n'a pas encore de leçon."; b.disabled = false; return; }
        var nseq = seq + (mode === "simple" ? " (plus simple)" : mode === "difficile" ? " (plus difficile)" : " (variante)"), i = 0, done = 0, PEND = [];
        (function next() {
          if (i >= L.length) { aiConfirm(PEND.map(aiSum), { titre: "Ajouter ces " + PEND.length + " leçon(s) dans « " + nseq + " » ?" }).then(function (ok) { if (ok) PEND.forEach(function (l) { put(KL, l); });
            msg.textContent = ok ? "✓ " + done + " leçon(s) en brouillon dans « " + nseq + " »." : "Rien n'a été ajouté."; b.disabled = false; if (ok) setTimeout(function () { md.remove(); draw(); }, 900); }); return; }
          var src = L[i++]; msg.textContent = "Claude adapte la leçon " + i + " / " + L.length + "…";
          ask({ op: "lecon", mode: mode, act: NOM, consigne: cons, base: compact(src), docs: docsFor(), lecons: [] }).then(function (r) { var l = fromAI(blank(nseq), r.lecon || {}); l.voie = VOIE_ASK || voieDe(src); l.seq = nseq; l.num = src.num; l.cr = Date.now(); l.src = src.id; PEND.push(l); done++; next(); })
            .catch(function (e) { msg.textContent = "⚠ " + e.message; b.disabled = false; });
        })();
        return;
      }
      msg.textContent = "Claude prépare la proposition…";
      ask({ op: "lecon", mode: mode, act: NOM, consigne: cons, docs: mode === "importer" ? docsFor(md.querySelector("[data-doc]").value) : docsFor(), lecons: (mode === "suivante" ? L : lecons()).slice(-12).map(compact) })
        .then(function (r) { var l = fromAI(blank(seq), r.lecon || {}); l.voie = VOIE_ASK || voieDe(null); if (!l.seq) l.seq = seq; if (mode === "suivante" && !l.num) l.num = String(L.length + 1); l.cr = Date.now(); return aiConfirm([aiSum(l)], { titre: "Ajouter cette leçon proposée par Claude ?" }).then(function (ok) { if (!ok) { msg.textContent = "Rien n'a été ajouté."; b.disabled = false; return; } put(KL, l); md.remove(); EDIT = l.id; draw(); }); })
        .catch(function (e) { msg.textContent = "⚠ " + e.message; b.disabled = false; });
    };
  }

  /* ---- 📥 tous les documents → fiches (brouillons, sans rien inventer) ---- */
  /* 🔁 remise en forme d'une fiche selon le modèle (structure de l'enseignant) : Claude redistribue le texte dans les rubriques,
     sans rien inventer (document source joint s'il existe) ; fiche d'avant gardée (« ↺ Annuler »), résultat en brouillon à relire. */
  function refmt(l, conf) { if (!l) return Promise.reject(new Error("fiche introuvable"));
    return ask({ op: "lecon", mode: "reformater", act: NOM, base: compact(l), docs: l.doc ? docsFor(l.doc) : [], lecons: [], consigne: l.titre || l.num ? "Leçon concernée : " + (l.num ? "n° " + l.num + " " : "") + (l.titre ? "« " + l.titre + " »" : "") : "" })
      .then(function (r) { var L0 = get(KL, l.id) || l, av = JSON.parse(JSON.stringify(compact(L0))); if (L0.statut) av.statut = L0.statut; var n = fromAI(L0, r.lecon || {}, false, true); n.avant = av; if (!conf) { put(KL, n); return n; }
        return aiConfirm([aiSum(n)], { titre: "Remplacer la fiche par cette version remise en forme ?", oui: "Remplacer" }).then(function (ok) { if (!ok) throw new Error("rien n'a été changé"); put(KL, n); return n; }); }); }
  /* ⏳ travail long de Claude en arrière-plan (29/11/2026, demande de l'enseignant : « continuer à me balader » pendant la mise en fiches) :
     plus de fenêtre bloquante, une petite bande en bas de l'écran (avancement, « Arrêter », puis « Voir mes fiches ») ; on continue
     d'utiliser l'appli. Une page rechargée ou rouverte reprend toute seule où elle en était (eps.lcjob.<appli> ; les fiches déjà faites
     sont reconnues et sautées). Une seule tâche à la fois. */
  var JOBK = "eps.lcjob." + APP;
  function jobBar(titre) {
    css(); var o = document.getElementById("lc-job"); if (o) o.remove(); o = document.createElement("div"); o.id = "lc-job"; o.setAttribute("role", "status");
    o.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483200;background:#14171C;color:#fff;border-left:6px solid #F0A030;border-radius:4px;padding:10px 12px;display:flex;gap:10px;align-items:center;max-width:min(94vw,760px);box-shadow:0 6px 24px rgba(0,0,0,.3);font:600 14px system-ui,sans-serif";
    o.innerHTML = '<span style="font-size:18px">⏳</span><div style="flex:1;min-width:0"><b>' + esc(titre) + '</b><div data-m style="color:#D5D8DE;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div></div><button type="button" data-go style="display:none;min-height:44px;padding:0 12px;border:0;border-radius:4px;background:#F0A030;color:#14171C;font:800 14px system-ui">📝 Voir mes fiches</button><button type="button" data-stop style="min-height:44px;padding:0 12px;border:1.5px solid #3A3F47;border-radius:4px;background:none;color:#D5D8DE;font:700 14px system-ui">Arrêter</button>';
    document.body.appendChild(o);
    var J = { stop: false, el: o, set: function (t) { var m = o.querySelector("[data-m]"); if (m) m.textContent = t; },
      done: function (t) { J.set(t); o.querySelector("span").textContent = "✓"; o.style.borderLeftColor = "#1E8449"; var g = o.querySelector("[data-go]"); g.style.display = ""; g.onclick = function () { o.remove(); open("lec"); }; var b = o.querySelector("[data-stop]"); b.textContent = "✕ Fermer"; b.onclick = function () { o.remove(); }; try { localStorage.removeItem(JOBK); } catch (e) {} try { bip(2); } catch (e) {} } };
    o.querySelector("[data-stop]").onclick = function () { J.stop = true; try { localStorage.removeItem(JOBK); } catch (e) {} o.remove(); };
    return J; }
  function refmtAll() {
    var L = lecons().filter(function (l) { return compact(l) && (l.doc || l.titre || l.disp || l.ech || (l.sits || []).some(function (x) { return x.cons; })); }), md = document.createElement("div"), stop = false, i = 0, ok = 0;
    if (!L.length) { alert("Aucune fiche à remettre en forme."); return; }
    if (!confirm(L.length + " fiche(s) de " + NOM + " vont être remises en forme selon ton modèle par Claude (sans rien inventer). Chacune repasse en brouillon à relire ; « ↺ Annuler la remise en forme » dans la fiche rend l'ancienne version. Continuer ?")) return;
    var J = jobBar("🔁 Remise en forme des fiches");
    (function next() { if (J.stop) return; if (i >= L.length) { J.done("✓ " + ok + " fiche(s) remise(s) en forme, en brouillon : relis-les puis « ✓ Valider »."); return; }
      var l = L[i++]; J.set("Fiche " + i + " / " + L.length + " : " + titreL(l) + "…");
      refmt(l).then(function () { ok++; next(); }, function (e) { J.set("⚠ " + e.message); setTimeout(next, 2000); }); })();
  }
  function importAll(reprise) {
    var D = docList().filter(function (d) { return d.use; }), made = 0;
    if (!D.length) { if (reprise === true) try { localStorage.removeItem(JOBK); } catch (e) {} return; }
    if (reprise !== true && !confirm("Claude va créer des fiches de leçon (en brouillon, à relire et valider) à partir de " + D.length + " document(s). Compte environ 30 s par leçon : tu peux continuer à utiliser l'appli pendant ce temps. Continuer ?")) return;
    try { localStorage.setItem(JOBK, JSON.stringify({ k: "import", at: Date.now() })); } catch (e) {}
    var J = jobBar("📥 Mise en fiches de tes documents" + (reprise === true ? " (reprise)" : "")), M = { set textContent(t) { J.set(t); } }, stop = false;
    Object.defineProperty(J, "stopped", { get: function () { return J.stop; } });
    function key(x) { return nn((x.seq || "") + "|" + (x.num || "") + "|" + (x.titre || "")); }
    function fin(t) { if (/^⚠/.test(t)) { J.set(t); try { localStorage.removeItem(JOBK); } catch (e) {} return; } J.done(t); }
    var di = 0;
    (function nextDoc() {
      if (J.stop) return; if (di >= D.length) return fin("✓ " + made + " fiche" + (made > 1 ? "s" : "") + " créée" + (made > 1 ? "s" : "") + " en brouillon.");
      var d = D[di++], have = lecons().filter(function (l) { return l.doc === d.id; });
      M.textContent = "Claude repère les leçons de « " + d.nom + " » (" + di + " / " + D.length + ")…";
      /* repérage sur la tablette (« Leçon 3 », « L3 », « Séance 3 »…) : pas besoin du script ; sinon inventaire par Claude */
      var tx = (docsFor(d.id)[0] || {}).txt || "", nums = [], re = /(?:^|\n)[ \t#*•-]*(?:le[çc]on|s[ée]ance|L)\s*(?:n\s*[°o]\s*)?(\d{1,2})\b[ \t]*[:.\-–—)]?[ \t]*([^\n]{0,80})/gi, mm;
      while ((mm = re.exec(tx))) { if (!nums.some(function (x) { return x.num === mm[1]; })) nums.push({ num: mm[1], titre: mm[2].replace(/[|*_#]+/g, " ").trim().slice(0, 70) }); }
      (nums.length ? Promise.resolve({ liste: nums.map(function (x) { return { num: x.num, titre: x.titre }; }) }) : ask({ op: "lecon", mode: "inventaire", act: NOM, docs: docsFor(d.id) })).then(function (r) {
        var Q = (r.liste || []).filter(function (x) { return !have.some(function (l) { return l.dkey === key(x); }); }), qi = 0;
        if (!r.liste) Q = have.length ? [] : [{ titre: "" }];
        (function nextL() {
          if (J.stop) return; if (qi >= Q.length) return nextDoc();
          var x = Q[qi++]; M.textContent = "« " + d.nom + " » : leçon " + qi + " / " + Q.length + (x.titre ? " (" + x.titre + ")" : "") + "…";
          ask({ op: "lecon", mode: "importer", act: NOM, docs: docsFor(d.id), lecons: [], consigne: x.titre || x.num ? "Mets en forme uniquement la leçon " + (x.num ? "n° " + x.num + " " : "") + (x.titre ? "« " + x.titre + " »" : "") + (x.seq ? " de la séquence « " + x.seq + " »" : "") + "." : "" })
            .then(function (r2) { var l = fromAI(blank(x.seq || ""), r2.lecon || {}); if (!l.seq) l.seq = x.seq || d.nom.replace(/\.[a-z0-9]+$/i, ""); if (!l.num && x.num) l.num = String(x.num); l.cr = Date.now(); l.doc = d.id; l.dkey = key(x); put(KL, l); made++; nextL(); })
            .catch(function (e) { M.textContent = "⚠ " + e.message; setTimeout(nextL, 2000); });
        })();
      }).catch(function (e) { fin("⚠ " + e.message); });
    })();
  }

  /* ---- documents ---- */
  function drawDocs() {
    var D = docList();
    var h = '<h2>📂 Mes documents</h2><p class="lc-mut">Dépose ici ce que tu as construit (séquence, fiches de leçon, situations, grilles…). Claude s\'en sert en priorité pour tes leçons ; il ne fait des suggestions que pour les rubriques vides ou quand tu le lui demandes. Word, PowerPoint, LibreOffice et texte sont lus sur la tablette ; les PDF et les photos sont lus par Claude.</p>' +
      '<div class="lc-row">' + (D.some(function (d) { return d.use; }) ? '<button type="button" class="lc-b" data-imall>📥 Mettre en fiches tous mes documents</button>' : "") + '<label class="lc-b p" style="display:inline-flex;align-items:center">⬆ Déposer des documents<input type="file" multiple accept=".docx,.pptx,.odt,.odp,.pdf,.txt,.md,image/*" data-up hidden></label><button type="button" class="lc-b" data-paste>✍ Coller un texte</button></div><p class="lc-mut" data-msg></p>' +
      (D.length ? "" : '<div class="lc-box">Aucun document déposé.</div>') +
      D.map(function (d) { return '<div class="lc-box"><div class="lc-row" style="margin:0"><b style="flex:1">📄 ' + esc(d.nom) + '</b><small class="lc-mut" style="margin:0">' + Math.round(d.n / 100) / 10 + ' k caractères</small><label style="font-weight:700"><input type="checkbox" data-use="' + d.id + '"' + (d.use ? " checked" : "") + '> utilisé par Claude</label><button type="button" class="lc-b s" data-see="' + d.id + '">Voir</button><button type="button" class="lc-b s" data-rm="' + d.id + '">🗑</button></div><pre class="lc-pre" data-txt="' + d.id + '" style="display:none;max-height:300px;overflow:auto;background:#FBFAF7;border-radius:10px;padding:10px;font:13px/1.4 system-ui"></pre></div>'; }).join("");
    var el = shell(h), msg = el.querySelector("[data-msg]"), ia = el.querySelector("[data-imall]");
    if (ia) ia.onclick = importAll;
    el.querySelector("[data-up]").onchange = function () {
      var files = Array.prototype.slice.call(this.files), i = 0, ok = 0;
      (function next() {
        if (i >= files.length) { msg.textContent = ok ? "✓ " + ok + " document(s) déposé(s)." : msg.textContent; if (ok) setTimeout(draw, 600); return; }
        var f = files[i++]; msg.textContent = "Lecture de « " + f.name + " »…";
        extract(f, function (t) { msg.textContent = t; }).then(function (t) { t = String(t || "").trim(); if (!t) throw new Error("aucun texte trouvé"); saveDoc(f.name, t, f.type); ok++; next(); })
          .catch(function (e) { msg.textContent = "⚠ « " + f.name + " » : " + e.message; setTimeout(next, 1800); });
      })();
    };
    el.querySelector("[data-paste]").onclick = function () {
      var md = document.createElement("div"); md.className = "lc-modal";
      md.innerHTML = '<div><h2>✍ Coller un texte</h2><label class="lc-f"><span>Nom</span><input data-n placeholder="ex. Séquence volley 2de"></label><label class="lc-f"><span>Texte</span><textarea data-t style="min-height:220px"></textarea></label><div class="lc-row"><button type="button" class="lc-b p" data-ok>Enregistrer</button><button type="button" class="lc-b" data-c>Annuler</button></div></div>';
      document.body.appendChild(md); md.querySelector("[data-c]").onclick = function () { md.remove(); };
      md.querySelector("[data-ok]").onclick = function () { var t = md.querySelector("[data-t]").value.trim(); if (!t) return; saveDoc(md.querySelector("[data-n]").value.trim() || "Texte collé", t, "text/plain"); md.remove(); draw(); };
    };
    D.forEach(function (d) {
      el.querySelector('[data-use="' + d.id + '"]').onchange = function () { var v = this.checked; d.parts.forEach(function (p) { p.use = v; put(KD, p); }); };
      el.querySelector('[data-see="' + d.id + '"]').onclick = function () { var p = el.querySelector('[data-txt="' + d.id + '"]'); if (p.style.display === "none") { p.textContent = d.parts.sort(function (a, b) { return a.part - b.part; }).map(function (x) { return x.txt; }).join(""); p.style.display = ""; } else p.style.display = "none"; };
      el.querySelector('[data-rm="' + d.id + '"]').onclick = function () { if (!confirm("Supprimer « " + d.nom + " » ?")) return; d.parts.forEach(function (p) { del(KD, p.id); }); draw(); };
    });
  }

  /* ================= 🙋 appel du jour (absents) et ses effets =================
     Absents communs à toutes les applis et tablettes (EPSD.appel, eps.appel.v1). Les présents servent : groupes du jour, matériel calculé,
     rangement, évaluation de leçon, noms proposés sur les tablettes élèves. 🩹 dispensé = présent, ne pratique pas (rôles). */
  function APL() { return window.EPSD && EPSD.appel; }
  function isAbs(cls, n, d) { var A = APL(); try { return !!(A && A.absent(cls, n, d)); } catch (e) { return false; } }
  function isDisp(cls, n) { var A = APL(); try { return !!(A && A.dispense(cls, n)); } catch (e) { return false; } }
  function presents(cls) { return roster(cls).filter(function (n) { return !isAbs(cls, n); }); }
  function pratiquants(cls) { return presents(cls).filter(function (n) { return !isDisp(cls, n); }); }
  /* 🙋 appel : 30/11/2026, remarque de l'enseignant (Escalade) : « à chaque fois que je sélectionne un élève, ça bouge ». Avant, chaque appui
     redessinait toute la fenêtre et le bouton s'allongeait (« · absent » ajouté au nom), décalant les suivants. Désormais l'appui change le
     bouton sur place (couleur, barré, même largeur), les compteurs et le bouton de validation se mettent à jour, sans redessin ; la fenêtre
     n'est redessinée qu'à la validation (« ✓ Valider l'appel », « Personne d'absent »). */
  function apHead(cls) { var A = APL(), R = roster(cls); var ab = R.filter(function (n) { return isAbs(cls, n); }), dp = R.filter(function (n) { return !isAbs(cls, n) && isDisp(cls, n); }), fait = A.fait(cls);
    return "🙋 Appel · <b>" + (R.length - ab.length) + " présent" + (R.length - ab.length > 1 ? "s" : "") + "</b> / " + R.length + (ab.length ? " · " + ab.length + " absent" + (ab.length > 1 ? "s" : "") : "") + (dp.length ? " · 🩹 " + dp.length + " dispensé" + (dp.length > 1 ? "s" : "") : "") + (fait ? "" : ' <span class="lc-tag" style="background:#FFF1BF;color:#7A5A00">à faire</span>'); }
  function apOkLab(cls) { var A = APL(), R = roster(cls), n = R.filter(function (x) { return isAbs(cls, x); }).length; return A.fait(cls) && !A._chg ? "✓ Appel enregistré" : (n ? "✓ Valider l'appel" : "✓ Tout le monde est là"); }
  var AB_ON = "background:#C0392B;border-color:#C0392B;color:#fff;text-decoration:line-through";
  function appelBox(cls, compact) {
    var A = APL(), R = roster(cls); if (!A || !R.length) return "";
    var ab = R.filter(function (n) { return isAbs(cls, n); }), fait = A.fait(cls); A._chg = 0;
    var head = '<span data-aphd>' + apHead(cls) + "</span>";
    /* 🙋 appel en un geste (04/12/2026) : tous présents par défaut ; grand bouton « Tout le monde est là » en premier, élèves en grandes cases jointives */
    var body = '<div class="lc-row" style="margin:4px 0 8px"><button type="button" class="lc-b p" data-abok style="min-height:52px;font-size:17px;flex:1 1 260px">' + apOkLab(cls) + '</button><button type="button" class="lc-b s" data-ab0' + (ab.length ? "" : ' style="display:none"') + '>Personne d\'absent</button></div>' +
      '<p class="lc-mut" style="margin:0 0 6px">Tous présents par défaut : touche seulement les absents (🩹 dispensé : présent, ne pratique pas). Commun à toutes les applis et tablettes.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0">' +
      R.map(function (n, i) { var a = isAbs(cls, n), d = isDisp(cls, n); return '<button type="button" class="lc-b s" data-ab="' + i + '" aria-pressed="' + a + '" title="' + (a ? "Absent : toucher pour le remettre présent" : "Présent : toucher s'il est absent") + '" style="min-height:50px;margin:0 -1.5px -1.5px 0;border-radius:0;justify-content:flex-start;text-align:left;' + (a ? AB_ON : "") + '">' + esc(n) + (d ? " 🩹" : "") + "</button>"; }).join("") + "</div>";
    return compact && fait ? '<details class="lc-box" data-appel><summary style="cursor:pointer;font-size:16px">' + head + " <small class=\"lc-mut\">(modifier)</small></summary>" + body + "</details>" : '<div class="lc-box" data-appel><div style="font-size:16px">' + head + "</div>" + body + "</div>";
  }
  function bindAppel(el, cls, redraw) {
    var A = APL(); if (!A) return; var R = roster(cls);
    var maj = function () { var n = A.get(cls).length; el.querySelectorAll("[data-aphd]").forEach(function (h) { h.innerHTML = apHead(cls); }); var ok = el.querySelector("[data-abok]"); if (ok) ok.textContent = apOkLab(cls); var z = el.querySelector("[data-ab0]"); if (z) z.style.display = n ? "" : "none"; };
    el.querySelectorAll("[data-ab]").forEach(function (b) { b.onclick = function () { var n = R[+b.dataset.ab], L = A.get(cls), i = L.indexOf(n); if (i >= 0) L.splice(i, 1); else L.push(n); A.set(cls, L); A._chg = 1;
      var a = i < 0; b.setAttribute("aria-pressed", a); ["background", "borderColor", "color", "textDecoration"].forEach(function (k, j) { b.style[k] = a ? ["#C0392B", "#C0392B", "#fff", "line-through"][j] : ""; }); /* seulement ces quatre : les autres réglages du bouton (barre collée) restent */ b.title = a ? "Absent : toucher pour le remettre présent" : "Présent : toucher s'il est absent"; maj(); }; });
    var ok = el.querySelector("[data-abok]"); if (ok) ok.onclick = function () { A.set(cls, A.get(cls)); A._chg = 0; redraw(); };
    var z = el.querySelector("[data-ab0]"); if (z) z.onclick = function () { A.set(cls, []); A._chg = 0; redraw(); };
  }

  /* 🧰 matériel recalculé : « 1 ballon pour 2 », « 1 chasuble par élève », « 1 plot par groupe », « 1 corde par binôme » */
  function nGroupes(lec) { var m = lec && String(lec.disp || "").match(/(\d+)\s*(groupes|ateliers|équipes|equipes|terrains|poules)/i); return m ? +m[1] : 0; }
  function matCalc(txt, N, G) {
    return String(txt || "").split(/\n|;/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
      var q = null, m = x.match(/(\d+)\s*[^\d]*?\s+pour\s+(\d+)/i);
      if (m) q = Math.ceil(N / +m[2]) * +m[1];
      else if (/par\s+(élève|eleve|personne|joueur|joueuse|grimpeur|danseur|coureur|enfant)/i.test(x)) q = N * ((x.match(/^(\d+)/) || [0, 1])[1]);
      else if (/par\s+(binôme|binome|deux|paire|cordée|cordee|doublette)/i.test(x)) q = Math.ceil(N / 2) * ((x.match(/^(\d+)/) || [0, 1])[1]);
      else if (/par\s+(trinôme|trinome|trois|triplette)/i.test(x)) q = Math.ceil(N / 3) * ((x.match(/^(\d+)/) || [0, 1])[1]);
      else if (G && /par\s+(groupe|atelier|équipe|equipe|terrain|poule)/i.test(x)) q = G * ((x.match(/^(\d+)/) || [0, 1])[1]);
      return { t: x, q: q }; });
  }
  /* 🧰 04/12/2026 : le matériel de la leçon + celui de chaque situation (champ « Matériel de la situation »), à cocher ; « Confier à un groupe »
     envoie la liste (quantités calculées) à la tablette de ce groupe, qui installe. */
  function matTxt(lec) { var T = String((lec && lec.mat) || "").trim(); ((lec && lec.sits) || []).forEach(function (s) { if (s && String(s.mat || "").trim()) T += (T ? "\n" : "") + String(s.mat).trim().split(/\n|;/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return x + (s.t ? " (" + s.t + ")" : ""); }).join("\n"); }); return T; }
  function matBox(cls, lec, G) {
    var MT = matTxt(lec); if (!MT) return ""; var v0 = live(cls), P = presents(cls), N = pratiquants(cls).length, M = matCalc(MT, N, G), calc = M.some(function (x) { return x.q != null; });
    return '<div class="lc-box"><h3 style="margin-top:4px">🧰 Matériel à installer · ' + N + " élève" + (N > 1 ? "s" : "") + " qui pratiquent" + (P.length !== N ? " (" + P.length + " présents)" : "") + (G ? " · " + G + " groupes" : "") + "</h3>" +
      M.map(function (x, i) { var K = "eps.matck." + APP + "|" + nn(cls) + "|" + today(), ck = false; try { ck = !!(JSON.parse(localStorage.getItem(K) || "{}"))[i]; } catch (e) {}
        return '<label style="display:flex;gap:8px;align-items:center;padding:3px 0;cursor:pointer"><input type="checkbox" style="width:20px;height:20px"' + (ck ? " checked" : "") + ' onchange="try{var K=\'' + esc(K.replace(/\\/g, "\\\\").replace(/'/g, "\\'")) + '\',o=JSON.parse(localStorage.getItem(K)||\'{}\');o[' + i + ']=this.checked;localStorage.setItem(K,JSON.stringify(o))}catch(e){}"><span' + (ck ? ' style="text-decoration:line-through;color:#6A6F78"' : "") + ">" + esc(x.t) + (x.q != null ? ' → <b style="font-size:17px">' + x.q + "</b>" : "") + "</span></label>"; }).join("") + /* liste à cocher (reprise de Volley-ball), gardée sur la tablette pour la journée */
      (calc ? "" : '<p class="lc-mut">Astuce : écris dans ta fiche « 1 ballon pour 2 », « 1 chasuble par élève », « 1 plot par groupe » : les quantités se calculent avec les présents.</p>') +
      (v0 && v0.on && v0.grp && v0.grp.g && v0.grp.g.length ? '<div class="lc-row" style="margin-top:6px;align-items:center"><b>📤 Confier l\'installation à</b><div class="lc-seg">' + v0.grp.g.map(function (_, i) { return '<button type="button" data-matg="' + i + '">' + esc(gNom(v0, i)) + "</button>"; }).join("") + "</div></div>" : "") + "</div>";
  }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-matg]"); if (!b) return; var cls = LIVECLS, v = live(cls), lec = v && lecOf(v); if (!v || !lec) return; e.preventDefault();
    var G = (v.grp && v.grp.g && v.grp.g.length) || nGroupes(lec), M = matCalc(matTxt(lec), pratiquants(cls).length, G), gi = +b.dataset.matg;
    sendMsg(cls, "🧰 Votre mission : installer le matériel\n" + M.map(function (x) { return "☐ " + (x.q != null ? x.q + " × " : "") + x.t; }).join("\n"), gi); toast("🧰 Liste envoyée à " + gNom(v, gi)); }, true);
  /* 👥 groupes du jour, avec les présents seulement (dispensés à part : rôles) */
  function niveau(cls, n) { var k = ekey(n), L = []; all(KE).forEach(function (o) { if (!same(o.cls, cls)) return; var x = (o.el || {})[k]; if (!x) return; ["p", "s", "t"].forEach(function (q) { if (x[q] != null) L.push(+x[q]); }); }); return L.length ? L.reduce(function (a, b) { return a + b; }, 0) / L.length : null; }
  function makeWork(cls, n, mode) {
    if (window.EPSGR && mode !== "hasard") { var R = EPSGR.make({ dir: APP, cls: cls, names: pratiquants(cls), n: n, mode: mode }); try { window.epsGroupesLog && epsGroupesLog(APP, cls, R.g, "jour"); } catch (e) {} return { g: R.g, disp: presents(cls).filter(function (x) { return isDisp(cls, x); }), mode: mode, sans: R.sans, at: Date.now() }; }
    var P = pratiquants(cls).map(function (x) { return { n: x, v: niveau(cls, x), r: Math.random() }; }), G = []; n = Math.max(1, Math.min(n, P.length || 1)); for (var i = 0; i < n; i++) G.push([]);
    if (mode === "hasard" || !P.some(function (x) { return x.v != null; })) { P.sort(function (a, b) { return a.r - b.r; }); P.forEach(function (x, i) { G[i % n].push(x.n); }); }
    else { P.sort(function (a, b) { return ((b.v == null ? 1.5 : b.v) - (a.v == null ? 1.5 : a.v)) || a.r - b.r; });
      if (mode === "niveau") { var per = Math.ceil(P.length / n); P.forEach(function (x, i) { G[Math.min(n - 1, Math.floor(i / per))].push(x.n); }); }
      else P.forEach(function (x, i) { var row = Math.floor(i / n), c = i % n; G[row % 2 ? n - 1 - c : c].push(x.n); }); }
    var sans = mode !== "hasard" && !P.some(function (x) { return x.v != null; });
    return { g: G, disp: presents(cls).filter(function (x) { return isDisp(cls, x); }), mode: mode, sans: sans ? 1 : 0, at: Date.now() };
  }

  /* 📂 cadres repliables : un titre h3 en tête d'un cadre .lc-box se touche pour replier / déplier ; l'état est gardé sur la tablette (eps.lcfold) */
  function foldBoxes(root) {
    var F = jget("eps.lcfold", {});
    root.querySelectorAll(".lc-box").forEach(function (bx) { var h = bx.firstElementChild; if (!h || h.tagName !== "H3") return; var key = h.textContent.replace(/[^\p{L}\s]/gu, "").trim().slice(0, 40); if (!key) return;
      var set = function (closed) { Array.prototype.forEach.call(bx.children, function (c) { if (c !== h) c.style.display = closed ? "none" : ""; }); h.setAttribute("aria-expanded", closed ? "false" : "true"); var ar = h.querySelector(".lc-fold"); if (ar) ar.textContent = closed ? "▸" : "▾"; };
      h.style.cursor = "pointer"; h.setAttribute("role", "button"); h.tabIndex = 0; h.insertAdjacentHTML("afterbegin", '<span class="lc-fold" aria-hidden="true" style="display:inline-block;width:20px;color:#6A6F78">▾</span>');
      var tog = function () { var c = !F[key]; if (c) F[key] = 1; else delete F[key]; jset("eps.lcfold", F); set(c); };
      h.onclick = tog; h.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tog(); } }; set(!!F[key]); });
  }
  /* ---- leçon en cours (tablette de contrôle) ---- */
  /* 📱 tablette attribuée à un groupe du jour (29/11/2026, demande de l'enseignant, toutes les activités) : v.gtab = {idTablette: n° du groupe} */
  function gtabList() { try { return (EPSD.tabList() || []).filter(function (t) { return Date.now() - t.at < 864e5; }); } catch (e) { return []; } }
  function gtabSel(v, i) { var T = gtabList(), G = v.gtab || {}, cur = Object.keys(G).filter(function (k) { return G[k] === i; })[0] || "";
    return '<select class="lc-sel" data-gtab="' + i + '" style="max-width:220px"><option value="">📱 Tablette partagée</option>' + T.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === cur ? " selected" : "") + ">📱 " + esc(t.nom || "Tablette " + String(t.id).slice(-4)) + "</option>"; }).join("") + (cur && !T.some(function (t) { return t.id === cur; }) ? '<option value="' + esc(cur) + '" selected>📱 tablette attribuée</option>' : "") + "</select>"; }
  /* 📱 téléphone personnel de l'élève (29/11/2026) : l'appareil appartient à un élève, il garde ses noms après « ✓ Fini ».
     Par défaut : un téléphone (petit écran) est personnel, une tablette est partagée ; l'élève peut changer (choix gardé sur l'appareil). */
  function perso() { try { var x = localStorage.getItem("eps.perso"); if (x === "1") return true; if (x === "0") return false; return Math.min(screen.width, screen.height) < 600; } catch (e) { return false; } }
  function persoSet(on) { try { localStorage.setItem("eps.perso", on ? "1" : "0"); } catch (e) {} }
  function myGi(cls) { try { var v = live(cls), id = EPSD.devId(); if (!v || !v.on || !v.gtab || !v.grp || !v.grp.g) return -1; var i = v.gtab[id]; return typeof i === "number" && v.grp.g[i] ? i : -1; } catch (e) { return -1; } }
  function live(cls) { return all(KV).filter(function (v) { return same(v.cls, cls); })[0] || null; }
  function startLive(cls, lec, opt) { try { if (typeof window.epsOnLiveStart === "function") window.epsOnLiveStart(cls, lec ? get(KL, lec) : null); } catch (e) {} /* l'appli prépare aussi sa propre leçon du jour (un seul bouton) */
    var v = live(cls) || { id: nn(cls) || uid() };
    /* 📋 garder l'organisation de la leçon précédente (groupes, rôles) pour « Reprendre la dernière organisation » (29/11/2026) */
    if ((v.grp && v.grp.g) || (v.roles && v.roles.on && v.roles.on.length)) v.prev = { at: v.st || Date.now(), grp: v.grp || null, roles: v.roles || null };
    v.cls = cls; v.on = 1; v.st = Date.now(); v.lec = lec || ""; v.part = ""; v.quick = null; delete v.jid; delete v.mode; delete v.match; v.msgs = []; v.tim = null; v.rang = null; v.grp = null;
    /* 📵 leçon sans suivi (01/12/2026, demande de l'enseignant : « des fois je lance des leçons sans utiliser les tablettes et les téléphones ») :
       v.ns = 1 → rien ne s'ouvre sur les tablettes élèves, pas d'« inactif » au pilotage ; appel, évaluation de la leçon (participation) et bilan restent */
    if (opt && opt.ns) v.ns = 1; else delete v.ns; put(KV, v, true); }
  function liveSet(cls, f) { var v = live(cls); if (!v) return; f(v); put(KV, v, true); drawLive(); }
  /* ⏹ / ↩ arrêter et reprendre la leçon (30/11/2026, demande de l'enseignant) : une leçon arrêtée aujourd'hui (v.stopAt) se reprend telle quelle
     (fiche, étape, groupes, rôles) ; le lendemain, on repart d'une nouvelle leçon. EPSLC.liveBar(classe) : bandeau compact à poser en tête
     de l'écran de suivi d'une appli (boutons [data-eps-lstop] / [data-eps-lres], gérés ici pour toutes les applis) ; événement « eps-live ». */
  function hhmm(t) { return new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
  function stoppedAt(v) { if (!v || v.on || !v.stopAt) return 0; var a = new Date(v.stopAt), b = new Date(); return a.toDateString() === b.toDateString() ? v.stopAt : 0; }
  function liveEvt(cls) { try { window.dispatchEvent(new CustomEvent("eps-live", { detail: { cls: cls } })); } catch (e) {} }
  function resumeLive(cls) { var v = live(cls); if (!stoppedAt(v)) return false; v.on = 1; delete v.stopAt; put(KV, v, true); try { drawLive(); } catch (e) {} liveEvt(cls); try { var r = document.getElementById("lc-recap"); if (r) r.remove(); } catch (e) {} return true; }
  /* ▶ lancer la leçon, partout pareil (01/12/2026, demande de l'enseignant : « que toutes les applications aient la même structure, lancer une leçon
     avec ou sans fiche, avec ou sans suivi ») : rien de lancé → le même bandeau « ▶ Lancer la leçon » dans tous les écrans de suivi et le pilotage
     commun ; petite fenêtre : fiche (ou sans fiche), 📱 avec les tablettes (suivi) ou 📵 sans tablettes. Une appli qui a son propre bouton de
     lancement dans le même écran (Relais : ▶ Démarrer) pose window.epsLiveNoLaunch = 1. */
  function launchPop(cls) { jEditor(cls, null, { launch: 1 }); } /* 04/12/2026 : même fenêtre que « Préparer une leçon » (fiche, objectif + situations, matchs) */
  /* 📅 Leçons du jour préparées (04/12/2026, demande de l'enseignant : « en escalade je crée et programme une leçon du jour avec une fiche ou non ;
     pas en volley ; je veux piocher dans ma séquence, ou lancer sans fiche avec juste un objectif et des situations, ou simplement des matchs »).
     Toutes les activités (fenêtre commune). Une leçon préparée = une classe, un jour (heure facultative), avec / sans tablettes, et un contenu :
       📄 fiche : une fiche de leçon piochée dans les séquences (programmée ce jour-là, comme en Escalade) ;
       🎯 sans fiche : un objectif + des situations (piochées dans les fiches, la banque ou écrites sur place), matchs en fin de leçon en option ;
       🏆 matchs : forme de jeu, durée, thème (« gagner ou perdre avec la manière »…), objectif facultatif.
     Magasin KJ (lj.<appli>|, synchronisé) ; au lancement : fiche lancée telle quelle, sinon v.quick (titre, but, situations, matchs en
     « Remise en action ») ; v.jid, v.mode, v.match. La même fenêtre sert à préparer et à ▶ Lancer (#lc-launch). Rien n'est rangé dans les fiches. */
  var KJ = "eps.lecjour." + APP + ".v1";
  var MFORMES = { volley: ["4 contre 4", "3 contre 3", "2 contre 2"], badminton: ["Simple", "Double"], basket: ["4 contre 4", "3 contre 3"] };
  function mFormes() { var d = MFORMES[APP] || []; try { var v = window.EPSP ? EPSP.p({ id: "match_formes_" + CODE, sec: "Leçon du jour", label: "Matchs · " + NOM + " : formes de jeu proposées (liste vide = pas de bouton « Matchs »)", type: "list", def: d }) : d; return Array.isArray(v) ? v.filter(function (x) { return String(x).trim(); }) : d; } catch (e) { return d; } }
  function mThemes() { var d = ["Match libre", "Gagner ou perdre avec la manière", "Match à thème"]; try { var v = window.EPSP ? EPSP.p({ id: "match_themes", sec: "Leçon du jour", label: "Matchs : thèmes proposés", type: "list", def: d }) : d; return Array.isArray(v) ? v : d; } catch (e) { return d; } }
  function mDurees() { var d = ["5", "7", "10", "12", "15"]; try { var v = window.EPSP ? EPSP.p({ id: "match_durees", sec: "Leçon du jour", label: "Matchs : durées proposées (minutes)", type: "list", def: d }) : d; return (Array.isArray(v) ? v : d).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; }); } catch (e) { return [5, 7, 10, 12, 15]; } }
  function jFrDay(d) { if (!d) return ""; var t = today(), dm = new Date(Date.now() + 864e5), dem = dayOf(dm.getTime()); if (d === t) return "Aujourd'hui"; if (d === dem) return "Demain";
    var x = new Date(d + "T12:00"); return x.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); }
  function jHas(j) { return !!(String(j.titre || "").trim() || String(j.obj || "").trim() || (j.sits || []).some(function (s) { return s && (s.t || s.cons); })); }
  function jMatch(j) { return j && (j.mode === "matchs" || (j.mode === "libre" && j.mf)) ? (j.m || {}) : null; }
  function jMatchTxt(m) { return m ? "Matchs" + (m.forme ? " en " + m.forme : "") + (m.min ? " · " + m.min + " min" : "") : ""; }
  function jLabel(j) { if (j.mode === "fiche") { var l = j.lec && get(KL, j.lec); return "📄 " + (l ? (l.seq ? l.seq + " · " : "") + titreL(l) : "Fiche introuvable"); }
    var m = jMatch(j), t = String(j.titre || "").trim() || String(j.obj || "").trim().split("\n")[0];
    if (j.mode === "matchs") return "🏆 " + jMatchTxt(m) + (m.theme ? " · " + m.theme : "") + (t ? " · " + t : "");
    var n = (j.sits || []).filter(function (s) { return s && (s.t || s.cons); }).length; return "🎯 " + (t || "Sans fiche") + (n ? " · " + n + " situation" + (n > 1 ? "s" : "") : "") + (m ? " · 🏆 matchs" : ""); }
  function jQuick(j) { var m = jMatch(j), q = { id: "q" + (j.id || uid()), titre: String(j.titre || "").trim() || (j.mode === "matchs" ? "Matchs" : "Leçon du jour"), but: String(j.obj || "").trim(),
      sits: j.mode === "libre" ? (j.sits || []).filter(function (s) { return s && (s.t || s.cons); }).slice(0, 10).map(function (s) { return JSON.parse(JSON.stringify(s)); }) : [] };
    if (m) { q.rem = jMatchTxt(m); q.remCr = String(m.theme || "").trim(); } return q; }
  /* lignes affichées : leçons préparées à venir + fiches programmées ailleurs (fiches, Escalade…) sans leçon préparée ce jour-là */
  function jRows(cls) { var t = today(), R = all(KJ).filter(function (j) { return same(j.cls, cls) && !j.lu && j.d >= t; });
    lecons().forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (!same(p.c, cls)) return; var d = dayOf(p.at); if (d < t || R.some(function (j) { return j.d === d; })) return;
      var dt = new Date(p.at); R.push({ id: "", virt: 1, cls: cls, d: d, h: String(dt.getHours()).padStart(2, "0") + ":" + String(dt.getMinutes()).padStart(2, "0"), mode: "fiche", lec: l.id, sits: [], m: {} }); }); });
    return R.sort(function (a, b) { return (a.d + (a.h || "")).localeCompare(b.d + (b.h || "")); }); }
  function jDone(cls) { return all(KJ).filter(function (j) { return same(j.cls, cls) && j.lu; }).sort(function (a, b) { return b.lu - a.lu; }).slice(0, 8); }
  function jDays(cls) { var D = [{ d: today(), h: "" }]; try { (window.EPSD && EPSD.edtSlots ? EPSD.edtSlots(cls, CODE, new Date(today() + "T00:00").getTime(), 30) || [] : []).forEach(function (s) { var d = dayOf(s.at), h = String(new Date(s.at).getHours()).padStart(2, "0") + ":" + String(new Date(s.at).getMinutes()).padStart(2, "0"), x = D.filter(function (y) { return y.d === d; })[0];
      if (x) { if (!x.h) x.h = h; } else if (D.length < 7) D.push({ d: d, h: h }); }); } catch (e) {} return D; }
  function jProg(j, off) { /* fiche programmée ce jour-là (même mécanisme qu'Escalade et les fiches) */ try { if (!j || !j.d || !window.EPSLC || !EPSLC.progSet) return; var at = new Date(j.d + "T" + (j.h || "08:00")).getTime(); EPSLC.progSet(j.cls, j.d, off ? "" : j.lec, at); } catch (e) {} }
  function jSave(J) { var o = JSON.parse(JSON.stringify(J)); delete o.virt; if (!o.id) o.id = uid(); o.cr = o.cr || Date.now(); if (o.mode !== "fiche") o.lec = ""; if (o.mode !== "libre") { o.sits = []; o.mf = 0; }
    var old = get(KJ, o.id); if (old && old.mode === "fiche" && old.lec && (o.mode !== "fiche" || old.d !== o.d)) jProg(old, true);
    put(KJ, o); if (o.mode === "fiche" && o.lec && !o.lu) jProg(o); return o; }
  function jLaunch(J, ns) { var cls = J.cls, v; if (J.mode === "fiche" && !(J.lec && get(KL, J.lec))) { alert("Choisis d'abord la fiche de leçon."); return false; }
    var keep = J.mode === "fiche" || jHas(J) || !!jMatch(J), o = J; if (keep) { o = JSON.parse(JSON.stringify(J)); o.d = today(); o.lu = Date.now(); o.ns = ns ? 1 : 0; o = jSave(o); }
    startLive(cls, J.mode === "fiche" ? J.lec : "", { ns: !!ns }); v = live(cls); if (!v) return false;
    if (J.mode !== "fiche") { var q = jQuick(o); v.quick = jHas(J) || q.rem ? q : null; }
    if (keep) { v.jid = o.id; v.mode = J.mode; }
    if (J.por != null) v.por = +J.por ? 1 : 0; /* 🥇 Partenaire en or inclus ou non (sinon : réglage de la fiche) */
    try { if (J.grp && J.grp.g) { var GG = JSON.parse(JSON.stringify(J.grp)); GG.g = GG.g.map(function (g) { return g.filter(function (n) { return !isAbs(cls, n); }); }); v.grp = GG; } else if (J.grpPrev && v.prev && v.prev.grp) v.grp = JSON.parse(JSON.stringify(v.prev.grp));
      if (J.p4 && J.p4.wod) v.wod = Object.assign({}, J.p4.wod); if (J.p4 && J.p4.stp) v.stp = Object.assign({}, J.p4.stp); } catch (e) {}
    var m = jMatch(J); if (m) v.match = { forme: m.forme || "", min: +m.min || 0, theme: m.theme || "" }; if (J.mode === "matchs") v.part = "rem";
    put(KV, v, true); try { drawLive(); } catch (e) {} liveEvt(cls); try { if (window.epsToast) epsToast("▶ Leçon lancée pour " + cls + (ns ? " · sans tablettes" : "")); } catch (e) {} return true; }
  /* 📝 piocher une situation dans les fiches de leçon (séquences) */
  function jPioche(cls, onPick) { var L = lecons().filter(function (l) { return (l.sits || []).some(function (s) { return s && (s.t || s.cons); }); }), C = L.filter(function (l) { return forCls(l, cls); });
    L = C.concat(L.filter(function (l) { return C.indexOf(l) < 0; }));
    bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">📝 Piocher dans mes leçons</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div>' +
      (L.length > 3 ? '<input class="lc-sel" data-pq placeholder="Chercher : service, attaque, relance…" style="width:100%;margin:0 0 6px">' : "") +
      (L.length ? L.map(function (l, i) { return '<div class="lc-box" data-pl="' + i + '" style="margin:8px 0"><b>' + esc((l.seq ? l.seq + " · " : "") + titreL(l)) + "</b>" + (l.statut === "brouillon" ? ' <small class="lc-mut">brouillon</small>' : "") +
        (l.sits || []).map(function (s, k) { return s && (s.t || s.cons) ? '<div class="lc-row" data-ps="' + esc(tnorm([s.t, s.cons, s.crQ, s.th].join(" "))) + '" style="margin:6px 0 0"><span style="flex:1"><b>' + esc(s.t || "Situation " + (k + 1)) + "</b>" + (s.cons ? '<br><small class="lc-mut">' + esc(String(s.cons).slice(0, 160)) + "</small>" : "") + '</span><button type="button" class="lc-b s p" data-pk="' + i + ":" + k + '">＋ Ajouter</button></div>' : ""; }).join("") + "</div>"; }).join("")
        : '<p class="lc-mut">Aucune situation dans tes fiches de leçon pour l\'instant.</p>'),
      function (md) { var q = md.querySelector("[data-pq]"); if (q) q.oninput = function () { var f = tnorm(q.value); md.querySelectorAll("[data-pl]").forEach(function (b) { var n = 0; b.querySelectorAll("[data-ps]").forEach(function (r) { var ok = !f || r.dataset.ps.indexOf(f) >= 0; r.style.display = ok ? "" : "none"; if (ok) n++; }); b.style.display = n ? "" : "none"; }); };
        md.querySelectorAll("[data-pk]").forEach(function (b) { b.onclick = function () { var p = b.dataset.pk.split(":"), s = L[+p[0]].sits[+p[1]], o = {}; SF.forEach(function (f) { if (s[f[0]]) o[f[0]] = String(s[f[0]]); }); ["ap", "img", "th", "org", "secu"].forEach(function (k) { if (s[k]) o[k] = s[k]; }); md.remove(); onPick(o); }; }); }); }
  function jEditor(cls, j0, op) { op = op || {}; if (!cls) return; css(); var wid = op.launch ? "lc-launch" : "lc-jed", old = document.getElementById(wid); if (old) old.remove();
    var F = lecons().filter(function (x) { return x.statut !== "brouillon" && forCls(x, cls); }), np = nextProg(cls), MF = mFormes(), MT = mThemes(), MD = mDurees(), DY = jDays(cls), T0 = today();
    var J = j0 ? JSON.parse(JSON.stringify(j0)) : null, ns = !!(j0 && j0.ns);
    if (!J) { J = { id: "", cls: cls, d: T0, h: "", mode: "libre", lec: "", titre: "", obj: "", sits: [], mf: 0, m: {} };
      var pf = np && np.l ? np.l.id : ""; if (pf && (!op.launch || dayOf(np.at) === T0)) { J.mode = "fiche"; J.lec = pf; } else if (!op.launch && F.length) J.mode = "fiche"; }
    J.sits = J.sits || []; J.m = J.m || {}; if (!J.m.forme && MF.length) J.m.forme = MF[0]; if (J.mode === "matchs" && !MF.length) J.mode = "libre";
    if (!J.h) { var dx = DY.filter(function (y) { return y.d === J.d; })[0]; if (dx) J.h = dx.h; }
    var PR = op.launch ? jRows(cls).filter(function (r) { return r.d === T0; }) : [];
    var m = document.createElement("div"); m.id = wid; m.style.cssText = "position:fixed;inset:0;z-index:2147483150;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:12px";
    var B = "min-height:44px;padding:6px 12px;border-radius:4px;font:800 14px system-ui,sans-serif;cursor:pointer;";
    var seg = function (on, attr, val, txt, w) { return '<button type="button" ' + attr + '="' + esc(val) + '" aria-pressed="' + on + '" style="' + B + (w ? "flex:1;min-width:" + w + "px;" : "") + "border:2px solid " + (on ? "#14171C" : "#E6E1D6") + ";background:" + (on ? "#14171C" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';margin:0 -2px 0 0">' + txt + "</button>"; };
    var opt = function (on, val, ico, t, sub) { return '<button type="button" data-su="' + val + '" aria-pressed="' + on + '" style="flex:1;min-width:150px;min-height:60px;text-align:left;padding:8px 12px;border-radius:4px;border:2px solid ' + (on ? "#14171C" : "#E6E1D6") + ";background:" + (on ? "#F4F2EC" : "#fff") + ';font:800 15px system-ui;color:#14171C">' + ico + " " + t + '<br><span style="font:500 13px system-ui;color:#6A6F78">' + sub + "</span></button>"; };
    var IN = "width:100%;box-sizing:border-box;border:2px solid #E6E1D6;border-radius:4px;padding:8px 10px;font:15px/1.4 system-ui,sans-serif;background:#FBFAF7;color:#14171C;";
    var H3 = "margin:12px 0 6px;font:800 15px system-ui";
    function matchBlock() { var M = J.m; return '<div style="border:2px solid #E6E1D6;border-left:6px solid ' + COL + ';border-radius:4px;padding:8px 10px;margin:8px 0">' +
      '<div style="' + H3 + ';margin-top:0">🏆 Matchs</div>' + (MF.length ? '<div style="display:flex;flex-wrap:wrap;margin:0 0 8px">' + MF.map(function (f) { return seg(M.forme === f, "data-jmo", f, esc(f)); }).join("") + "</div>" : "") +
      '<div style="display:flex;flex-wrap:wrap;margin:0 0 8px">' + seg(!+M.min, "data-jmd", "0", "Durée libre") + MD.map(function (x) { return seg(+M.min === x, "data-jmd", String(x), x + " min"); }).join("") + "</div>" +
      '<div style="display:flex;flex-wrap:wrap;margin:0 0 6px">' + MT.map(function (x) { return seg(M.theme === x, "data-jtc", x, esc(x)); }).join("") + "</div>" +
      '<input data-jth style="' + IN + '" placeholder="Thème ou consigne des matchs (ex. marquer en zone arrière)" value="' + esc(M.theme || "") + '"></div>'; }
    function body() { var h = "";
      if (J.mode === "fiche") { var S = []; F.forEach(function (l) { var q = l.seq || "Sans séquence"; if (S.indexOf(q) < 0) S.push(q); });
        h += F.length ? '<div style="max-height:38vh;overflow:auto;border:1.5px solid #E6E1D6;border-radius:4px;padding:4px 8px">' + S.map(function (q) { return '<div style="font:800 13px system-ui;color:#6A6F78;margin:8px 0 4px">' + esc(q) + "</div>" + F.filter(function (l) { return (l.seq || "Sans séquence") === q; }).map(function (l) {
            var on = J.lec === l.id, pg = (l.prog || []).filter(function (p) { return same(p.c, cls); }).map(function (p) { return dayOf(p.at); }).sort(), nx = pg.filter(function (d) { return d >= T0; })[0], last = pg.filter(function (d) { return d < T0; }).pop();
            return '<button type="button" data-jf="' + esc(l.id) + '" aria-pressed="' + on + '" style="display:block;width:100%;text-align:left;margin:0 0 -2px;' + B + "border:2px solid " + (on ? "#14171C" : "#E6E1D6") + ";background:" + (on ? "#F4F2EC" : "#fff") + ';color:#14171C">' + (on ? "✓ " : "") + esc(titreL(l)) +
              (nx ? ' <small style="font-weight:600;color:' + COL + '">· prévue ' + esc(jFrDay(nx).toLowerCase()) + "</small>" : last ? ' <small style="font-weight:600;color:#6A6F78">· faite le ' + esc(fr(last)) + "</small>" : "") + "</button>"; }).join(""); }).join("") + "</div>"
          : '<p class="lc-mut">Aucune fiche de leçon validée pour ' + esc(cls) + ' : crée-les dans 📝 Fiches de leçon, ou lance sans fiche.</p>';
      } else {
        h += '<input data-jt style="' + IN + 'margin:0 0 6px" placeholder="' + (J.mode === "matchs" ? "Titre (facultatif, ex. « Tournoi »)" : "Titre (facultatif, ex. « Réception et relance »)") + '" value="' + esc(J.titre || "") + '">' +
          '<textarea data-jo rows="2" style="' + IN + '" placeholder="🎯 Objectif de la leçon' + (J.mode === "matchs" ? " (facultatif)" : "") + '">' + esc(J.obj || "") + "</textarea>";
        if (J.mode === "libre") { h += '<div style="' + H3 + '">🏃 Situations</div>' + J.sits.map(function (s, i) { return '<div style="border:1.5px solid #E6E1D6;border-radius:4px;padding:6px 8px;margin:0 0 6px"><div style="display:flex;gap:6px;align-items:center"><b style="min-width:22px">' + (i + 1) + '.</b><input data-jst="' + i + '" style="' + IN + 'flex:1" placeholder="Intitulé" value="' + esc(s.t || "") + '"><button type="button" data-jsx="' + i + '" aria-label="Retirer" style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#C0392B">✕</button></div>' +
            '<textarea data-jsc="' + i + '" rows="2" style="' + IN + 'margin:6px 0 0" placeholder="Consigne (ce que les élèves font)">' + esc(s.cons || "") + '</textarea><input data-jsr="' + i + '" style="' + IN + 'margin:6px 0 0" placeholder="Critère de réussite (ce qu\'il y a à faire pour être en réussite)" value="' + esc(s.crQ || "") + '"></div>'; }).join("") +
          '<div style="display:flex;flex-wrap:wrap;gap:6px"><button type="button" data-jsp style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C">📝 Piocher dans mes leçons</button><button type="button" data-jsb style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C">📚 Banque</button><button type="button" data-jsn style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C">✏ Nouvelle situation</button></div>' +
          (MF.length ? '<div style="margin:10px 0 0">' + seg(!!J.mf, "data-jmf", "1", (J.mf ? "✓ " : "") + "🏆 Finir par des matchs") + "</div>" + (J.mf ? matchBlock() : "") : ""); }
        else h += matchBlock(); }
      return h; }
    /* 📡 préparer les phases (04/12/2026) : groupes du jour formés à l'avance (J.grp), phase 4 préparée (séance de cross-training, enchaînement de step) ;
       au lancement : v.grp = J.grp (absents retirés), v.wod / v.stp prêts à envoyer */
    function jOrOn() { if (J.por != null) return +J.por ? 1 : 0; var l = J.mode === "fiche" && J.lec ? get(KL, J.lec) : null; return l && l.por ? 1 : 0; }
    function jOr() { if (!orDispo()) return ""; var on = jOrOn(); return '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0"><span style="font:800 14px system-ui">🔥 Échauffement</span><span style="display:inline-flex">' + seg(!!on, "data-jpor", "1", "🥇 Avec Partenaire en or", 150) + seg(!on, "data-jpor", "0", "Sans", 70) + "</span></div>"; }
    function jPhases() { if (phOwn()) return ""; var k = p4k(), G = J.grp && J.grp.g ? J.grp.g : null, P4 = J.p4 || {};
      var h = '<div style="border:2px solid #E6E1D6;border-radius:4px;padding:8px 10px;margin:8px 0"><div style="' + H3 + ';margin-top:0">📡 Préparer les phases</div><div style="font:700 14px system-ui;margin:0 0 4px">👥 Groupes du jour</div><div style="display:flex;flex-wrap:wrap;margin:0 0 6px">' + seg(!G && !J.grpPrev, "data-jg", "0", "À l'appel") + seg(!!J.grpPrev, "data-jg", "prev", "Comme la dernière leçon") + [2, 3, 4, 5, 6, 8].map(function (n) { return seg(!!G && G.length === n, "data-jg", String(n), n + " groupes"); }).join("") + "</div>" +
        (G ? '<div class="lc-mut" style="font-size:13px">' + G.map(function (g, i) { return "<div><b>Groupe " + (i + 1) + "</b> : " + esc(g.join(", ")) + "</div>"; }).join("") + '<button type="button" data-jgr style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C;margin-top:4px">🎲 Refaire</button></div>' : "");
      if (k === "wod") h += '<div style="font:700 14px system-ui;margin:8px 0 4px">🏋 Séance (WOD) de la phase 4</div><input data-jwn style="' + IN + '" placeholder="Nom de la séance" value="' + esc((P4.wod || {}).nom || "") + '"><textarea data-jwt rows="3" style="' + IN + 'margin-top:6px" placeholder="Exercices, un par ligne">' + esc((P4.wod || {}).txt || "") + "</textarea>";
      if (k === "step") h += '<div style="font:700 14px system-ui;margin:8px 0 4px">🎵 Enchaînement de la phase 4</div><input data-jp4n style="' + IN + '" placeholder="Nom de l\'enchaînement" value="' + esc((P4.stp || {}).nom || "") + '"><textarea data-jp4t rows="3" style="' + IN + 'margin-top:6px" placeholder="Blocs, un par ligne">' + esc((P4.stp || {}).txt || "") + "</textarea>";
      return h + "</div>"; }
    function draw() { var box = m.querySelector("[role=dialog]"), y = box ? box.scrollTop : 0, isT0 = J.d === T0;
      m.innerHTML = '<div role="dialog" aria-modal="true" aria-label="' + (op.launch ? "Lancer la leçon" : "Préparer une leçon") + '" style="background:#fff;border-radius:6px;padding:16px 18px;max-width:640px;width:100%;max-height:94vh;overflow:auto;font-family:system-ui,sans-serif;color:#14171C">' +
        '<h2 style="margin:0 0 10px;font:800 20px system-ui">' + (op.launch ? "▶ Lancer la leçon · " : J.id ? "✎ Leçon préparée · " : "📅 Préparer une leçon · ") + esc(cls) + "</h2>" +
        (PR.length ? '<div style="margin:0 0 10px"><div style="font:800 14px system-ui;margin:0 0 4px">Préparée pour aujourd\'hui</div>' + PR.map(function (r, i) { var on = (r.id && r.id === J.id) || (r.virt && J.mode === "fiche" && J.lec === r.lec && !J.id); return '<button type="button" data-jpick="' + i + '" aria-pressed="' + on + '" style="display:block;width:100%;text-align:left;margin:0 0 -2px;' + B + "border:2px solid " + (on ? "#14171C" : "#E6E1D6") + ";background:" + (on ? "#F4F2EC" : "#fff") + ';color:#14171C">' + (on ? "✓ " : "") + (r.h ? r.h + " · " : "") + esc(jLabel(r)) + "</button>"; }).join("") + "</div>" : "") +
        (!op.launch ? '<div style="font:800 14px system-ui;margin:0 0 4px">Jour</div><div style="display:flex;flex-wrap:wrap;gap:0;margin:0 0 6px">' + DY.map(function (y) { return seg(J.d === y.d, "data-jd", y.d, esc(jFrDay(y.d)) + (y.h ? " · " + y.h : "")); }).join("") + "</div>" +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px"><label style="display:flex;gap:6px;align-items:center;font-weight:700">Autre jour <input type="date" data-jdi value="' + esc(J.d) + '" style="' + IN + 'width:auto"></label><label style="display:flex;gap:6px;align-items:center;font-weight:700">Heure <input type="time" data-jh value="' + esc(J.h || "") + '" style="' + IN + 'width:auto"></label></div>' : "") +
        '<div style="display:flex;flex-wrap:wrap;margin:0 0 8px">' + seg(J.mode === "fiche", "data-jm", "fiche", "📄 Avec une fiche", 120) + seg(J.mode === "libre", "data-jm", "libre", "🎯 Sans fiche : objectif et situations", 170) + (MF.length ? seg(J.mode === "matchs", "data-jm", "matchs", "🏆 Matchs", 100) : "") + "</div>" +
        body() + jPhases() + jOr() +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">' + opt(!ns, 0, "📱", "Avec les tablettes", "La leçon s'ouvre chez les élèves, suivi en direct") + opt(ns, 1, "📵", "Sans tablettes", "Rien chez les élèves : appel, participation, bilan") + "</div>" +
        '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="lc-b" data-x>Annuler</button>' + (J.id && !J.lu ? '<button type="button" class="lc-b" data-jdel style="border-color:#C0392B;color:#C0392B">🗑 Supprimer</button>' : "") +
        '<button type="button" class="lc-b' + (op.launch ? "" : " p") + '" data-jsave>💾 ' + (op.launch ? "Garder pour plus tard" : "Enregistrer") + '</button><button type="button" class="lc-b' + (op.launch ? " p" : "") + '" data-go>▶ ' + (op.launch || isT0 ? "Lancer" : "Lancer maintenant") + "</button></div></div>";
      var nb = m.querySelector("[role=dialog]"); if (y) nb.scrollTop = y; bind(); }
    function bind() { var q = function (s) { return m.querySelector(s); }, qa = function (s) { return m.querySelectorAll(s); };
      qa("[data-jpick]").forEach(function (b) { b.onclick = function () { var r = PR[+b.dataset.jpick]; J = JSON.parse(JSON.stringify(r)); J.sits = J.sits || []; J.m = J.m || {}; if (!J.m.forme && MF.length) J.m.forme = MF[0]; ns = !!r.ns; draw(); }; });
      qa("[data-jd]").forEach(function (b) { b.onclick = function () { J.d = b.dataset.jd; var y = DY.filter(function (x) { return x.d === J.d; })[0]; if (y && y.h) J.h = y.h; draw(); }; });
      var di = q("[data-jdi]"); if (di) di.onchange = function () { if (di.value) { J.d = di.value; draw(); } };
      var hi = q("[data-jh]"); if (hi) hi.onchange = function () { J.h = hi.value; };
      qa("[data-jm]").forEach(function (b) { b.onclick = function () { J.mode = b.dataset.jm; draw(); }; });
      qa("[data-jpor]").forEach(function (b) { b.onclick = function () { J.por = +b.dataset.jpor; draw(); }; });
      qa("[data-jg]").forEach(function (b) { b.onclick = function () { var x = b.dataset.jg; J.grpPrev = x === "prev" ? 1 : 0; J.grp = null; if (+x > 0) { if (!pratiquants(cls).length && !roster(cls).length) { alert("Aucune liste d'élèves pour cette classe."); return; } J.grp = makeWork(cls, +x, "hasard"); } draw(); }; });
      var jgr = q("[data-jgr]"); if (jgr) jgr.onclick = function () { J.grp = makeWork(cls, J.grp.g.length, "hasard"); draw(); };
      var jwn = q("[data-jwn]"), jwt = q("[data-jwt]"); if (jwn && jwt) jwn.oninput = jwt.oninput = function () { J.p4 = J.p4 || {}; J.p4.wod = { nom: jwn.value, txt: jwt.value, fmt: "AMRAP", min: 10 }; };
      var jsn = q("[data-jp4n]"), jstt = q("[data-jp4t]"); if (jsn && jstt) jsn.oninput = jstt.oninput = function () { J.p4 = J.p4 || {}; J.p4.stp = { nom: jsn.value, txt: jstt.value, bpm: 125 }; };
      qa("[data-jf]").forEach(function (b) { b.onclick = function () { J.lec = b.dataset.jf; draw(); }; });
      var t = q("[data-jt]"); if (t) t.oninput = function () { J.titre = t.value; }; var o = q("[data-jo]"); if (o) o.oninput = function () { J.obj = o.value; };
      qa("[data-jst]").forEach(function (x) { x.oninput = function () { J.sits[+x.dataset.jst].t = x.value; }; });
      qa("[data-jsc]").forEach(function (x) { x.oninput = function () { J.sits[+x.dataset.jsc].cons = x.value; }; });
      qa("[data-jsr]").forEach(function (x) { x.oninput = function () { J.sits[+x.dataset.jsr].crQ = x.value; }; });
      qa("[data-jsx]").forEach(function (x) { x.onclick = function () { J.sits.splice(+x.dataset.jsx, 1); draw(); }; });
      var add = function (s) { J.sits.push(s); draw(); setTimeout(function () { var r = m.querySelector("[role=dialog]"), z = m.querySelector('[data-jst="' + (J.sits.length - 1) + '"]'); if (r && z) r.scrollTop = Math.max(0, z.offsetTop - 80); }, 0); };
      var sp = q("[data-jsp]"); if (sp) sp.onclick = function () { jPioche(cls, add); };
      var sb = q("[data-jsb]"); if (sb) sb.onclick = function () { sitBank(function (x) { add(JSON.parse(JSON.stringify(x))); }); };
      var sn = q("[data-jsn]"); if (sn) sn.onclick = function () { add({ t: "", cons: "", crQ: "" }); var z = m.querySelector('[data-jst="' + (J.sits.length - 1) + '"]'); if (z) z.focus(); };
      var mf = q("[data-jmf]"); if (mf) mf.onclick = function () { J.mf = J.mf ? 0 : 1; draw(); };
      qa("[data-jmo]").forEach(function (b) { b.onclick = function () { J.m.forme = b.dataset.jmo; draw(); }; });
      qa("[data-jmd]").forEach(function (b) { b.onclick = function () { J.m.min = +b.dataset.jmd; draw(); }; });
      qa("[data-jtc]").forEach(function (b) { b.onclick = function () { J.m.theme = J.m.theme === b.dataset.jtc ? "" : b.dataset.jtc; draw(); }; });
      var th = q("[data-jth]"); if (th) th.oninput = function () { J.m.theme = th.value; };
      qa("[data-su]").forEach(function (b) { b.onclick = function () { ns = b.dataset.su === "1"; draw(); }; });
      q("[data-x]").onclick = function () { m.remove(); };
      var dl = q("[data-jdel]"); if (dl) dl.onclick = function () { if (!confirm("Supprimer cette leçon préparée (" + jFrDay(J.d) + ") ?")) return; var ol = get(KJ, J.id); if (ol && ol.mode === "fiche") jProg(ol, true); del(KJ, J.id); m.remove(); try { drawLive(); } catch (e) {} };
      q("[data-jsave]").onclick = function () { if (J.mode === "fiche" && !J.lec) { alert("Choisis la fiche de leçon."); return; } if (J.mode !== "fiche" && !jHas(J) && !jMatch(J)) { alert("Donne au moins un objectif ou une situation."); return; }
        if (op.launch) J.d = J.d || T0; J.ns = ns ? 1 : 0; var s = jSave(J); m.remove(); toast("💾 Leçon " + (s.d === T0 ? "d'aujourd'hui" : "du " + jFrDay(s.d).toLowerCase()) + " enregistrée pour " + cls); try { drawLive(); } catch (e) {} };
      q("[data-go]").onclick = function () { if (J.d !== T0 && !confirm("Cette leçon est prévue " + jFrDay(J.d).toLowerCase() + " : la lancer maintenant ?")) return; if (jLaunch(J, ns)) m.remove(); }; }
    draw(); m.addEventListener("click", function (e) { if (e.target === m) m.remove(); }); document.body.appendChild(m); }
  function jPrev(cls, lec) { var r = null, T0 = today(); if (!lec) { r = jRows(cls)[0]; if (r && r.mode === "fiche") lec = get(KL, r.lec); }
    var when = r ? (r.d === T0 ? "aujourd'hui" : jFrDay(r.d).toLowerCase()) : "aujourd'hui";
    if (lec) return '<div class="lc-box" data-jprev><div class="lc-row" style="margin:0"><h3 style="flex:1;margin:4px 0">👁 Aperçu · ' + esc(titreL(lec)) + ' <small class="lc-mut">(' + esc(when) + ')</small></h3>' + (r ? '<button type="button" class="lc-b s p" data-jgo="0">▶ Lancer</button>' : "") + '<button type="button" class="lc-b s" data-jpfi="' + esc(lec.id) + '">✎ Modifier la fiche</button></div><div class="lc-plb" style="padding-left:4px;border:0">' + (planCss(), (trSplit(lec).cont.length ? "<h4>Contenus</h4><ul>" + trSplit(lec).cont.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + planBody(lec)) + "</div></div>";
    if (r) return '<div class="lc-box" data-jprev><div class="lc-row" style="margin:0"><h3 style="flex:1;margin:4px 0">👁 Aperçu · ' + esc(jLabel(r)) + ' <small class="lc-mut">(' + esc(when) + ')</small></h3><button type="button" class="lc-b s p" data-jgo="0">▶ Lancer</button></div>' + (r.obj ? '<div class="lc-pre" style="white-space:pre-wrap">' + esc(r.obj) + "</div>" : "") + ((r.sits || []).filter(function (s) { return s && (s.t || s.cons); }).map(function (s) { return "<div>▶ <b>" + esc(s.t || "Situation") + "</b>" + (s.cons ? " · " + esc(cut(s.cons, 120)) : "") + "</div>"; }).join("")) + "</div>";
    return ""; }
  function jBox(cls) { var R = jRows(cls), Dn = jDone(cls), T0 = today();
    var row = function (r, i, done) { return '<div class="lc-row" style="align-items:center;margin:0;padding:6px 0;border-top:1px solid #EEE9DE"><span style="min-width:118px"><b>' + esc(done ? fr(r.d) : jFrDay(r.d)) + "</b>" + (r.h && !done ? " · " + esc(r.h) : "") + '</span><span style="flex:1;min-width:160px">' + esc(jLabel(r)) + (r.ns ? " · 📵" : "") + (r.virt ? ' <small class="lc-mut">(fiche programmée)</small>' : "") + "</span>" +
      (done ? '<button type="button" class="lc-b s" data-jre="' + i + '">↻ Refaire</button>' : '<button type="button" class="lc-b s' + (r.d === T0 ? " p" : "") + '" data-jgo="' + i + '">▶ Lancer</button><button type="button" class="lc-b s" data-jed="' + i + '" aria-label="Modifier">✎</button><button type="button" class="lc-b s" data-jdl="' + i + '" aria-label="Supprimer">🗑</button>') + "</div>"; };
    return '<div class="lc-box" data-dup data-jbox><h3 style="margin-top:4px">📅 Leçons préparées · ' + esc(cls) + "</h3>" + (R.length ? R.map(function (r, i) { return row(r, i); }).join("") : '<p class="lc-mut" style="margin:0 0 6px">Aucune leçon préparée. Prépare-la à l\'avance (fiche de ta séquence, objectif et situations, ou matchs), ou lance-la directement.</p>') +
      '<div class="lc-row" style="margin-top:8px"><button type="button" class="lc-b p" data-jnew>＋ Préparer une leçon</button><button type="button" class="lc-b" data-jlaunch>▶ Lancer la leçon…</button><button type="button" class="lc-b" data-jseq>📚 Préparer toute la séquence</button>' + (window.EPSD && EPSD.classe ? '<button type="button" class="lc-b" data-jbord>📊 Bilan de la séquence</button>' : "") + "</div>" +
      (Dn.length ? '<details style="margin-top:6px"><summary class="lc-mut">Leçons déjà lancées</summary>' + Dn.map(function (r, i) { return row(r, i, 1); }).join("") + "</details>" : "") + "</div>"; }
  /* 📚 Préparer toute la séquence d'un coup (04/12/2026, demande de l'enseignant) : les fiches validées de la séquence, dans l'ordre, sont posées
     sur les prochains cours de l'activité (emploi du temps ; sans EDT : une par semaine, même jour qu'aujourd'hui), avec les groupes
     (à l'appel / comme la dernière leçon) et la tablette du jour : chaque leçon préparée s'ouvre sur les tablettes le jour venu (fiche programmée)
     et se lance d'un appui (▶ Lancer applique groupes et phases). Chaque leçon reste modifiable ensuite (✎). */
  /* ⧉ Dupliquer une séquence pour une autre classe (04/12/2026) : « Mêmes fiches » (la classe s'ajoute aux fiches : une modification vaut pour
     toutes les classes) ou « Copie à part » (nouvelles fiches, séquence « nom · classe », modifiables sans toucher l'original). Les groupes sont
     refaits pour la nouvelle classe ; ensuite 📚 Préparer toute la séquence pose les leçons sur ses cours. */
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-sqdup]"); if (!b) return; e.preventDefault(); e.stopPropagation(); seqDup(b.getAttribute("data-sqdup")); }, true);
  function seqDup(seq) { css(); var SC = /^@cls:/.test(seq) ? seq.slice(5).split("|") : null, L = lecons().filter(function (l) { return SC ? SC.every(function (c) { return expl(l, c); }) : (l.seq || "") === seq; }).sort(function (a, b) { return (parseFloat(a.num) || 0) - (parseFloat(b.num) || 0); }), C = classes(), cl = "", mode = "copie";
    if (SC) seq = (L[0] && L[0].seq) || SC.join(" + ");
    var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483300"; document.body.appendChild(md);
    var seg = function (on, a, v, t) { return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" ' + a + '="' + esc(v) + '" style="border-radius:0;margin:0 -1px -1px 0">' + t + "</button>"; };
    function dw() { md.innerHTML = '<div style="max-width:720px;width:96vw;background:#fff;padding:14px 16px;border-radius:4px"><h3 style="margin:0 0 6px">⧉ « ' + esc(seq) + " » pour une autre classe</h3><p class=\"lc-mut\">" + L.length + " leçon(s).</p>" +
        '<div style="font:700 14px system-ui;margin:6px 0 4px">Pour quelle classe ?</div><div style="display:flex;flex-wrap:wrap">' + C.map(function (c) { return seg(same(c, cl), "data-sdc", c, esc(c)); }).join("") + "</div>" +
        '<div style="font:700 14px system-ui;margin:10px 0 4px">Comment ?</div><div style="display:flex;flex-wrap:wrap">' + seg(mode === "copie", "data-sdm", "copie", "📄 Copie à part (modifiable seule)") + seg(mode === "meme", "data-sdm", "meme", "🔗 Mêmes fiches (une modification vaut pour les deux)") + "</div>" +
        '<div class="lc-row" style="margin-top:12px">' + (cl ? '<button type="button" class="lc-b p" data-sdok>✓ Dupliquer pour ' + esc(cl) + " et placer sur ses cours…</button>" : "") + '<button type="button" class="lc-b" data-sdx>Annuler</button></div></div>';
      md.querySelectorAll("[data-sdc]").forEach(function (b) { b.onclick = function () { cl = b.dataset.sdc; dw(); }; });
      md.querySelectorAll("[data-sdm]").forEach(function (b) { b.onclick = function () { mode = b.dataset.sdm; dw(); }; });
      md.querySelector("[data-sdx]").onclick = function () { md.remove(); };
      var ok = md.querySelector("[data-sdok]"); if (ok) ok.onclick = function () { var n = 0;
        L.forEach(function (l) { if (mode === "meme") { if (!expl(l, cl)) { var base = (l.cls || []).length ? l.cls : C.filter(function (c) { return !same(c, cl) && !hasSeq(c); }); /* fiche sans classe : elle gardait les classes sans séquence */ l.cls = base.concat([cl]); put(KL, l); n++; } return; }
          var c2 = JSON.parse(JSON.stringify(l)); c2.id = uid(); c2.seq = seq + " · " + cl; c2.cls = [cl]; c2.prog = []; c2.cr = Date.now(); delete c2.demo; put(KL, c2); n++; });
        md.remove(); toast("✓ " + n + " leçon(s) pour " + cl); draw();
        /* 05/12/2026 : enchaîne sur 📚 Préparer toute la séquence pour la nouvelle classe (dates prises sur SON emploi du temps), à valider */
        setTimeout(function () { try { jSeq(cl); } catch (e) {} }, 250); }; }
    dw(); }
  function jSeqPlan(cls, n) { var T0 = today(), have = {}; all(KJ).forEach(function (j) { if (same(j.cls, cls) && !j.lu && j.d >= T0) have[j.d] = 1; });
    var S = edtSlots(cls, 60), edt = S !== null, D = [];
    if (edt) S.forEach(function (x) { var d = dayOf(x.at); if (!have[d] && !D.some(function (y) { return y.d === d; })) D.push({ d: d, h: String(new Date(x.at).getHours()).padStart(2, "0") + ":" + String(new Date(x.at).getMinutes()).padStart(2, "0") }); });
    else for (var w = 0; D.length < n && w < 60; w++) { var d0 = dayOf(Date.now() + w * 7 * 864e5); if (!have[d0]) D.push({ d: d0, h: "" }); }
    var usedL = {}; all(KJ).forEach(function (j) { if (same(j.cls, cls) && j.lec && (j.lu || j.d >= T0)) usedL[j.lec] = 1; });
    var L = lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, cls) && !usedL[l.id] && !lDone(l, cls); });
    var out = []; for (var i = 0; i < L.length && i < D.length && out.length < n; i++) out.push({ d: D[i].d, h: D[i].h, l: L[i] });
    return { plan: out, edt: edt, nl: L.length }; }
  function jSeq(cls) { css(); var old = document.getElementById("lc-jseq"); if (old) old.remove(); var N = 8, G = "prev";
    var md = document.createElement("div"); md.className = "lc-modal"; md.id = "lc-jseq"; md.style.zIndex = "2147483300"; document.body.appendChild(md);
    var seg = function (on, a, v, t) { return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" ' + a + '="' + v + '" style="border-radius:0;margin:0 -1px 0 0">' + t + "</button>"; };
    function draw() { var P = jSeqPlan(cls, N);
      md.innerHTML = '<div class="lc-mbox" style="max-width:720px;width:96vw;max-height:90vh;overflow:auto;background:#fff;padding:14px 16px;border-radius:4px"><h3 style="margin:0 0 6px">📚 Préparer toute la séquence · ' + esc(cls) + "</h3>" +
        '<p class="lc-mut" style="margin:0 0 8px">' + (P.edt ? "Les fiches validées, dans l'ordre, sur les prochains cours de " + esc(NOM) + " (emploi du temps)." : "Pas d'emploi du temps : une leçon par semaine, même jour qu'aujourd'hui.") + " Le jour venu, la fiche s'ouvre sur les tablettes ; ▶ Lancer applique les groupes et les phases.</p>" +
        '<div style="font:700 14px system-ui;margin:6px 0 4px">Nombre de leçons</div><div style="display:flex;flex-wrap:wrap">' + [4, 6, 8, 10, 12].map(function (k) { return seg(N === k, "data-sqn", k, k); }).join("") + "</div>" +
        '<div style="font:700 14px system-ui;margin:8px 0 4px">👥 Groupes</div><div style="display:flex;flex-wrap:wrap">' + seg(G === "0", "data-sqg", "0", "À l'appel") + seg(G === "prev", "data-sqg", "prev", "Comme la dernière leçon") + "</div>" +
        '<div style="margin:10px 0">' + (P.plan.length ? P.plan.map(function (p, i) { return '<div class="lc-row" style="margin:0;padding:6px 0;border-top:1px solid #EEE9DE"><span style="min-width:150px"><b>' + esc(jFrDay(p.d)) + "</b>" + (p.h ? " · " + esc(p.h) : "") + '</span><span style="flex:1">' + (i + 1) + ". " + esc((p.l.seq ? p.l.seq + " · " : "") + titreL(p.l)) + ((p.l.sits || []).length ? ' <small class="lc-mut">· ' + p.l.sits.length + " situation(s)</small>" : "") + "</span></div>"; }).join("")
          : '<p class="lc-warn">' + (P.nl ? "Aucun cours libre à venir pour cette classe." : "Aucune fiche de leçon validée à placer : écris d'abord les leçons de ta séquence (onglet Leçons), puis reviens ici.") + "</p>") + "</div>" +
        '<div class="lc-row">' + (P.plan.length ? '<button type="button" class="lc-b p" data-sqok>✓ Préparer ces ' + P.plan.length + " leçons</button>" : "") + '<button type="button" class="lc-b" data-sqx>Fermer</button></div></div>';
      md.querySelectorAll("[data-sqn]").forEach(function (b) { b.onclick = function () { N = +b.dataset.sqn; draw(); }; });
      md.querySelectorAll("[data-sqg]").forEach(function (b) { b.onclick = function () { G = b.dataset.sqg; draw(); }; });
      md.querySelector("[data-sqx]").onclick = function () { md.remove(); };
      var ok = md.querySelector("[data-sqok]"); if (ok) ok.onclick = function () { P.plan.forEach(function (p) { jSave({ id: "", cls: cls, d: p.d, h: p.h, mode: "fiche", lec: p.l.id, titre: "", obj: "", sits: [], mf: 0, m: {}, grpPrev: G === "prev" ? 1 : 0, seqp: 1 }); });
        md.remove(); toast("✓ " + P.plan.length + " leçons préparées pour " + cls); try { drawLive(); } catch (e) {} }; }
    draw(); }
  function jBind(el, cls) { var R = jRows(cls), Dn = jDone(cls);
    var q = function (s, f) { el.querySelectorAll(s).forEach(function (b) { b.onclick = function () { f(b); }; }); };
    q("[data-jnew]", function () { jEditor(cls, null, {}); });
    q("[data-jlaunch]", function () { jEditor(cls, null, { launch: 1 }); });
    q("[data-jseq]", function () { jSeq(cls); });
    q("[data-jbord]", function () { EPSD.classe(cls); });
    q("[data-jed]", function (b) { jEditor(cls, R[+b.dataset.jed], {}); });
    q("[data-jgo]", function (b) { var r = R[+b.dataset.jgo]; if (r.d !== today() && !confirm("Cette leçon est prévue " + jFrDay(r.d).toLowerCase() + " : la lancer maintenant ?")) return; jLaunch(r, !!r.ns); });
    q("[data-jdl]", function (b) { var r = R[+b.dataset.jdl]; if (!confirm("Supprimer " + (r.virt ? "la programmation de cette fiche" : "cette leçon préparée") + " (" + jFrDay(r.d) + ") ?")) return; if (r.mode === "fiche") jProg(r, true); if (r.id) del(KJ, r.id); drawLive(); });
    q("[data-jre]", function (b) { var r = JSON.parse(JSON.stringify(Dn[+b.dataset.jre])); r.id = ""; delete r.lu; r.d = today(); r.h = ""; jEditor(cls, r, {}); }); }
  function plusOpen(cls) { PH = null; open("live", cls); LIVEMIN = true; drawLive(); }
  function liveBar(cls) { var v = live(cls); if (!cls) return "";
    var B = "min-height:36px;padding:0 12px;border-radius:4px;font:800 14px system-ui,sans-serif;cursor:pointer;";
    if ((!v || (!v.on && !stoppedAt(v))) && isT() && !VUE && !window.epsLiveNoLaunch) return '<div class="eps-lbar" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 8px;padding:6px 6px 6px 12px;background:#fff;border:1.5px solid #E6E1D6;border-radius:4px;font:700 14px system-ui,sans-serif;color:#14171C"><span style="flex:1;min-width:0">Pas de leçon lancée · ' + esc(cls) + '</span><button type="button" data-eps-lpanel="' + esc(cls) + '" style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C">🙋 Appel · groupes</button><button type="button" data-eps-llaunch="' + esc(cls) + '" style="' + B + 'border:0;background:#1E8449;color:#fff">▶ Lancer la leçon</button></div>';
    if (!v) return "";
    if (v.on) return '<div class="eps-lbar" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 8px;padding:6px 6px 6px 12px;background:#E9F6EE;border:1.5px solid #1E8449;border-radius:4px;font:700 14px system-ui,sans-serif;color:#14171C"><span style="flex:1;min-width:0">● Leçon en cours · ' + esc(cls) + " · depuis " + hhmm(v.st) + (v.ns ? " · 📵 sans tablettes" : "") + "</span>" + (phOwn() || !isT() ? '<button type="button" data-eps-lpanel="' + esc(cls) + '" style="' + B + 'border:1.5px solid #C9C3B6;background:#fff;color:#14171C">🙋 Appel · groupes · messages</button>' : "") + (isT() && window.EPSD && EPSD.dash ? '<button type="button" data-eps-dash="' + esc(cls) + '" style="' + B + 'border:1.5px solid #1F5F8B;background:#fff;color:#1F5F8B">📊 Tableau de bord</button>' : "") + (window.EPSD && EPSD.look && !v.ns ? (function () { var on = EPSD.lookOn(); return '<button type="button" data-eps-look style="' + B + "border:1.5px solid " + (on ? "#B4232B;background:#B4232B;color:#fff" : "#14171C;background:#14171C;color:#fff") + '">' + (on ? "👀 Libérer les tablettes" : "👀 Regardez-moi") + "</button>"; })() : "") + '<button type="button" data-eps-lstop="' + esc(cls) + '" style="' + B + 'border:1.5px solid #C0392B;background:#fff;color:#C0392B">⏹ Arrêter la leçon</button></div>' + phStrip(cls, v);
    if (stoppedAt(v)) return '<div class="eps-lbar" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 8px;padding:6px 6px 6px 12px;background:#F4F2EC;border:1.5px solid #B9B2A3;border-radius:4px;font:700 14px system-ui,sans-serif;color:#14171C"><span style="flex:1;min-width:0">⏹ Leçon arrêtée à ' + hhmm(v.stopAt) + " · " + esc(cls) + '</span><button type="button" data-eps-lres="' + esc(cls) + '" style="' + B + 'border:1.5px solid #1E8449;background:#fff;color:#1E8449">↩ Reprendre la leçon</button></div>';
    return ""; }
  /* 👀 « Regardez-moi » directement dans la barre de la leçon en cours (04/12/2026 : il était rangé dans le menu 📣) */
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-look]"); if (!b || !window.EPSD || !EPSD.look) return; e.preventDefault(); e.stopPropagation(); var on = EPSD.lookOn(); EPSD.look(!on); toast(on ? "Tablettes libérées" : "👀 Les tablettes affichent « Regarde ton enseignant »"); document.querySelectorAll("[data-eps-look]").forEach(function (x) { x.textContent = on ? "👀 Regardez-moi" : "👀 Libérer les tablettes"; x.style.background = on ? "#14171C" : "#B4232B"; x.style.borderColor = x.style.background; }); }, true);
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-lstop],[data-eps-lres],[data-eps-llaunch],[data-eps-lpanel]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (b.hasAttribute("data-eps-lpanel")) { var pc = b.getAttribute("data-eps-lpanel"); try { var cx = document.getElementById("lc-ctl"); if (cx && cx.style.display !== "none" && cx._inlOff) cx._inlOff(); } catch (er) {} if (window.epsCtlOwn && window.epsCtlOwn.ctl) plusOpen(pc); else { LIVECLS = pc; open("live"); } return; }
    if (b.hasAttribute("data-eps-llaunch")) { launchPop(b.getAttribute("data-eps-llaunch")); return; }
    var c = b.getAttribute("data-eps-lstop"); /* 🧹 une appli peut proposer sa propre fenêtre d'arrêt (ex. volley : rangement des terrains / ballons) ; elle appelle go() pour arrêter */
    if (c != null && typeof window.epsStopAsk === "function") { var cc = c; try { if (window.epsStopAsk(cc, function () { window.EPSLC.ctl.stop(cc); }) !== false) return; } catch (er) {} }
    if (c != null && typeof window.epsStopAsk !== "function") { var c2 = c; try { if (phStopDlg(c2, function () { window.EPSLC.ctl.stop(c2); })) return; } catch (er) {} }
    if (c != null) { if (!confirm("Arrêter la leçon pour " + c + " ?\nLes tablettes élèves quittent la leçon. Tu pourras la reprendre aujourd'hui si c'est une erreur.")) return; window.EPSLC.ctl.stop(c); return; }
    c = b.getAttribute("data-eps-lres"); if (c != null && resumeLive(c)) { try { if (window.epsToast) epsToast("↩ Leçon reprise pour " + c); } catch (er) {} } }, true);
  /* classe d'une leçon lancée : seule cette classe est proposée (30/11/2026, demande de l'enseignant : ne pas voir les autres classes) ;
     « ⇄ » rouvre la liste complète pour changer de classe */
  var CLS_ALL = 0;
  function clsPick(C, cls, on) { var L = all(KV).filter(function (v) { return v.on && v.cls; }).map(function (v) { return v.cls; });
    if (!CLS_ALL && (on || L.length) && (on || L.some(function (c) { return same(c, cls); }))) { L = C.filter(function (c) { return same(c, cls) || L.some(function (x) { return same(x, c); }); }); if (!L.length) L = [cls]; }
    else L = C;
    if (L.length === 1) return '<b class="lc-tag" style="font-size:15px">' + esc(L[0]) + "</b>" + (L !== C && C.length > 1 ? '<button type="button" class="lc-b s" data-clsall title="Changer de classe" style="min-height:36px">⇄</button>' : "");
    return '<select class="lc-sel" data-cls>' + L.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>" + (L !== C ? '<button type="button" class="lc-b s" data-clsall title="Voir toutes les classes" style="min-height:36px">⇄</button>' : ""); }
  /* 📣 message à un seul groupe (04/12/2026) : mto()[classe] = n° du groupe visé (-1 = toutes les tablettes) ; m.gi lu par les tablettes de groupe */
  var MSGTO; function mto() { return MSGTO || (MSGTO = {}); }
  function sendMsg(cls, txt, gi) { if (gi == null) gi = mto()[cls] == null ? -1 : mto()[cls]; var v0 = live(cls); if (!(v0 && v0.grp && v0.grp.g && v0.grp.g[gi])) gi = -1;
    liveSet(cls, function (v) { var m = { id: uid(), at: Date.now(), t: txt }; if (gi >= 0) { m.gi = gi; m.t = "👥 " + gNom(v, gi) + " · " + txt; } v.msgs = (v.msgs || []).filter(function (x) { return x.at > Date.now() - 15 * 6e4; }).concat([m]); }); }
  function rang(cls) { return all(KR).filter(function (r) { return same(r.cls, cls); })[0] || null; }
  function makeGroups(cls, n) { var R = roster(cls).slice(); for (var i = R.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = R[i]; R[i] = R[j]; R[j] = t; } var G = []; for (var k = 0; k < n; k++) G.push([]); R.forEach(function (x, i) { G[i % n].push(x); }); var r = rang(cls) || { id: nn(cls) || uid(), cls: cls, h: [] }; r.g = G; put(KR, r); }
  function proposal(r, cls) { if (!r || !r.g || !r.g.length) return -1; var last = r.g.map(function (_, i) { var t = 0; (r.h || []).forEach(function (x) { if (x.g === i) t = Math.max(t, x.at); }); return t; }); var ok = function (i) { return !cls || r.g[i].filter(function (n) { return !isAbs(cls, n); }).length >= 2; }, best = -1; last.forEach(function (t, i) { if (ok(i) && (best < 0 || t < last[best])) best = i; }); return best < 0 ? 0 : best; }
  function qmsgs() { var d = ["Il vous reste 5 minutes", "Il vous reste 2 minutes", "Changement de situation", "Regroupement auprès du professeur", "Fin de la leçon : on range le matériel", "Arrêtez-vous et écoutez"]; try { return window.EPSP ? EPSP.p({ id: "live_msgs", sec: "Leçon en cours", label: "Messages rapides envoyés à toutes les tablettes", type: "list", def: d }) : d; } catch (e) { return d; } }
  /* 🎭 rôles du jour (proposés, l'enseignant choisit) : catalogue réglable « Nom : mission » ; v.roles = {on:[noms], who:{élève: rôle}} dans la leçon en cours ;
     attribution automatique parmi les présents (dispensés en priorité), par groupe si groupes du jour ; « ↻ Faire tourner » ; l'élève voit son rôle et sa mission */
  function rolesCat() { var d = ["Arbitre : fait respecter les règles et annonce le score", "Observateur : relève un critère sur la fiche et le dit à son camarade", "Coach : donne un conseil précis entre deux essais ou deux points", "Chronométreur : mesure et annonce les temps", "Juge : positionne la prestation selon les critères", "Pareur / contre-assureur : sécurise le pratiquant", "Responsable du matériel : installe et range", "Statisticien : remplit la tablette (scores, réussites)", "Capitaine : organise le groupe et rappelle les consignes", "Échauffeur : mène l'échauffement du groupe"];
    try { return window.EPSP ? EPSP.p({ id: "roles_cat", sec: "Rôles", label: "Rôles proposés (« Nom : mission », un par ligne) : tu choisis ceux du jour dans 📡 Leçon en cours", type: "list", def: d }) : d; } catch (e) { return d; } }
  /* ================= 📚 Banque de situations, 🔥 échauffements types, 📈 indicateurs, 🎭 fiches rôles, 📖 attendus pour l'élève (28/11/2026) =================
     Contenus communs : eps-banque.js (window.EPSBQ, chargé au démarrage). Banque personnelle de l'enseignant : magasin des modèles (KMOD, synchronisé),
     éléments `bqs|<id>` {k:"bqs", app, s:{situation}} et `bqe|<id>` {k:"bqe", app, d:minutes, t}. Tout se modifie une fois inséré dans la fiche. */
  function bqLoad() { return window.EPSBQ ? Promise.resolve(window.EPSBQ) : loadJS(BASE + "eps-banque.js").then(function () { return window.EPSBQ; }); }
  try { bqLoad().then(function () { try { if (window.EPSG_REFRESH && document.querySelector(".epsg")) window.EPSG_REFRESH(); } catch (e) {} try { if (OV && OV.style.display !== "none" && TAB === "lec" && !EDIT && isT()) draw(); } catch (e) {} }).catch(function () {}); } catch (e) {}
  function bqMine(k) { return all(KMOD).filter(function (x) { return x.k === k && x.app === APP; }); }
  /* 🏷 thèmes, 👥 organisation, ⚠ sécurité par situation (29/11/2026, comparaison avec BRK-EPS) : champs facultatifs s.th, s.org, s.secu */
  var SECDEF = { vol: ["Terrain dégagé : aucun ballon ne traîne sous les pieds", "On ne passe pas sous le filet pendant le jeu", "On attend que le terrain voisin soit dégagé pour récupérer un ballon"], bad: ["Une seule personne frappe ; les autres restent hors de portée de la raquette", "On ne passe pas sous le filet pendant le jeu", "On ramasse le volant à la main, jamais en le frappant au sol"], bk: ["Bras et coudes près du corps : pas de contact volontaire", "Aucun ballon ne traîne sur le terrain", "Bijoux retirés, lacets attachés"], esc: ["Vérification croisée avant chaque montée : nœud, baudrier, mousqueton", "L'assureur ne lâche jamais le brin du bas", "Personne sous le grimpeur"], rel: ["On reste dans son couloir jusqu'à l'arrêt complet", "On traverse la piste seulement quand elle est dégagée", "On ralentit progressivement après la transmission"], dan: ["Espace dégagé autour de chaque danseur", "Porter : on prévient avant, on contrôle la descente", "Sol sans objet, pieds nus ou chaussures adaptées"], acro: ["Un pareur placé avant chaque montage", "Appuis sur le bassin et les épaules, jamais au milieu du dos", "On démonte dans l'ordre inverse, sans sauter"], ori: ["On reste en binôme, dans la zone", "Retour à l'heure fixée, même sans avoir fini", "En cas de problème : trois coups de sifflet"], ct: ["Dos plat, charge adaptée : on allège avant de forcer", "Espace dégagé autour de l'atelier", "On s'arrête dès qu'une douleur apparaît"], step: ["Step bien posé, antidérapant vers le bas", "Pied entier posé sur le step", "On boit et on s'arrête en cas de vertige"] };
  function secuList() { var d = SECDEF[CODE] || []; try { return window.EPSP ? EPSP.p({ id: "secu_lignes", sec: "Fiches de leçon", label: "⚠ Lignes de sécurité proposées sous chaque situation (une par ligne)", type: "list", def: d }) || d : d; } catch (e) { return d; } }
  function themeList() { var P = [], seen = {}, out = []; try { P = (window.EPSP ? EPSP.p({ id: "sit_themes", sec: "Fiches de leçon", label: "🏷 Thèmes pour classer tes situations (un par ligne ; les thèmes déjà écrits dans tes situations sont aussi proposés)", type: "list", def: [] }) : []) || []; } catch (e) {}
    var U = []; try { lecons().forEach(function (l) { (l.sits || []).forEach(function (x) { if (x.th) U.push(x.th); }); }); bqMine("bqs").forEach(function (o) { if (o.s && o.s.th) U.push(o.s.th); }); } catch (e) {}
    P.concat(U).forEach(function (t) { t = String(t || "").trim(); var k = tnorm(t); if (t && !seen[k]) { seen[k] = 1; out.push(t); } }); return out; }
  function indList() { var d = (window.EPSBQ && EPSBQ.IND[CODE]) || []; try { return window.EPSP ? EPSP.p({ id: "indic_perf", sec: "Fiches de leçon", label: "📈 Indicateurs de performance proposés dans la fiche de leçon (un par ligne)", type: "list", def: d }) || d : d; } catch (e) { return d; } }
  function bqModal(html, bind) { css(); var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483300"; md.innerHTML = '<div class="lc-bqm" style="max-width:820px;width:100%;max-height:88vh;overflow:auto;background:#fff;border-radius:6px;padding:16px 18px">' + html + "</div>"; document.body.appendChild(md);
    md.addEventListener("click", function (e) { if (e.target === md || (e.target.closest && e.target.closest("[data-bqx]"))) md.remove(); }); if (bind) bind(md); return md; }
  function sitTxt(x) { return [x.cons, x.crQ ? "✅ " + x.crQ : "", x.crR ? "💡 " + x.crR : "", x.org ? "👥 " + x.org : "", x.secu ? "⚠ " + x.secu : ""].filter(Boolean).join("\n"); }
  function sitBank(onPick) { bqLoad().then(function (B) { var L = ((B && B.SITS[CODE]) || []).map(function (x) { return { s: x, src: "Proposée" }; }).concat(bqMine("bqs").map(function (o) { return { s: o.s, src: "⭐ Ma banque", id: o.id }; }));
      bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">📚 Banque de situations · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><p class="lc-mut">Touche « ＋ Ajouter » : la situation est copiée dans la fiche, toutes ses rubriques restent modifiables. « ⭐ » sous une situation de ta fiche la range ici.</p>' +
        (L.length > 2 ? '<input class="lc-sel" data-bqq placeholder="Chercher : service, smash, relance…" style="width:100%;margin:0 0 6px"><div class="lc-row" style="gap:6px;margin:0 0 4px"><button type="button" class="lc-b s" data-bqs="" aria-pressed="true">Toutes</button><button type="button" class="lc-b s" data-bqs="p" aria-pressed="false">Proposées</button><button type="button" class="lc-b s" data-bqs="m" aria-pressed="false">⭐ Ma banque</button></div>' + (function () { var T = {}; L.forEach(function (z) { if (z.s.th) T[tnorm(z.s.th)] = z.s.th; }); var K = Object.keys(T); return K.length ? '<div class="lc-row" style="gap:6px;margin:0 0 4px">' + K.map(function (k) { return '<button type="button" class="lc-b s" data-bqt="' + esc(k) + '" aria-pressed="false">🏷 ' + esc(T[k]) + "</button>"; }).join("") + "</div>" : ""; })() + '<p class="lc-mut" data-bqn style="margin:2px 0"></p>' : "") +
        (L.length ? L.map(function (z, i) { var x = z.s; return '<div class="lc-box" data-bqi="' + i + '" style="margin:8px 0"><div class="lc-row" style="margin:0"><b style="flex:1">' + esc(x.t || "Situation") + ' <small class="lc-mut">· ' + esc(z.src) + (x.th ? " · 🏷 " + esc(x.th) : "") + '</small></b><button type="button" class="lc-b s p" data-bqa="' + i + '">＋ Ajouter</button>' + (z.id ? '<button type="button" class="lc-b s" data-bqd="' + i + '" title="Retirer de ma banque">🗑</button>' : "") + '</div><div class="lc-pre" style="font-size:14px;margin-top:4px">' + esc(sitTxt(x)) + "</div></div>"; }).join("") : '<p class="lc-mut">Rien pour cette activité.</p>'),
        function (md) { var FQ = "", FS = "", FT = ""; function flt() { var n = 0; L.forEach(function (z, i) { var b = md.querySelector('[data-bqi="' + i + '"]'), x = z.s, ok = (!FS || (FS === "m") === !!z.id) && (!FT || tnorm(x.th || "") === FT) && (!FQ || tnorm([x.t, x.th, x.ap, x.cons, x.crQ, x.crR].join(" ")).indexOf(FQ) >= 0); if (b) b.style.display = ok ? "" : "none"; if (ok) n++; }); var c = md.querySelector("[data-bqn]"); if (c) c.textContent = n + " situation(s) sur " + L.length; }
          var qi = md.querySelector("[data-bqq]"); if (qi) qi.oninput = function () { FQ = tnorm(qi.value); flt(); };
          md.querySelectorAll("[data-bqs]").forEach(function (b) { b.onclick = function () { FS = b.dataset.bqs; md.querySelectorAll("[data-bqs]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); flt(); }; });
          md.querySelectorAll("[data-bqt]").forEach(function (b) { b.onclick = function () { FT = FT === b.dataset.bqt ? "" : b.dataset.bqt; md.querySelectorAll("[data-bqt]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.bqt === FT)); }); flt(); }; }); flt();
          md.querySelectorAll("[data-bqa]").forEach(function (b) { b.onclick = function () { var x = JSON.parse(JSON.stringify(L[+b.dataset.bqa].s)); md.remove(); onPick(x); }; });
          md.querySelectorAll("[data-bqd]").forEach(function (b) { b.onclick = function () { var z = L[+b.dataset.bqd]; if (!confirm("Retirer « " + (z.s.t || "cette situation") + " » de ta banque ?")) return; del(KMOD, z.id); md.remove(); sitBank(onPick); }; }); }); }); }
  function echBank(onPick) { bqLoad().then(function (B) { var E = (B && B.ECH[CODE]) || [], D = (B && B.DUR) || [8, 12, 15], L = E.map(function (t, i) { return { t: t, src: D[i] + " min" }; }).concat(bqMine("bqe").map(function (o) { return { t: o.t, src: "⭐ Ma banque" + (o.d ? " · " + o.d + " min" : ""), id: o.id }; }));
      bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🔥 Échauffements types · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><p class="lc-mut">8, 12 ou 15 minutes : « Remplacer » ou « Ajouter à la suite » de la consigne, puis modifie à ta guise.</p>' +
        L.map(function (z, i) { return '<div class="lc-box" style="margin:8px 0"><div class="lc-row" style="margin:0"><b style="flex:1">' + esc(z.src) + '</b><button type="button" class="lc-b s p" data-bqr="' + i + '">Remplacer</button><button type="button" class="lc-b s" data-bqp="' + i + '">＋ À la suite</button>' + (z.id ? '<button type="button" class="lc-b s" data-bqd="' + i + '" title="Retirer de ma banque">🗑</button>' : "") + '</div><div class="lc-pre" style="font-size:14px;margin-top:4px">' + esc(z.t) + "</div></div>"; }).join(""),
        function (md) { md.querySelectorAll("[data-bqr],[data-bqp]").forEach(function (b) { b.onclick = function () { var i = +(b.dataset.bqr != null ? b.dataset.bqr : b.dataset.bqp); md.remove(); onPick(L[i].t, b.dataset.bqp != null); }; });
          md.querySelectorAll("[data-bqd]").forEach(function (b) { b.onclick = function () { if (!confirm("Retirer cet échauffement de ta banque ?")) return; del(KMOD, L[+b.dataset.bqd].id); md.remove(); echBank(onPick); }; }); }); }); }
  function printDoc(html, titre) { css(); var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div style="max-width:900px;width:100%"><div class="lc-row"><h2 style="flex:1;margin:0">🖨 ' + esc(titre) + '</h2><button type="button" class="lc-b p" data-p>🖨 Imprimer / enregistrer en PDF</button><button type="button" class="lc-b" data-x>✕ Fermer</button></div><iframe title="Aperçu" style="width:100%;height:72vh;border:1.5px solid #E6E1D6;border-radius:6px;background:#fff"></iframe></div>';
    document.body.appendChild(md); var f = md.querySelector("iframe"); f.srcdoc = html; md.querySelector("[data-x]").onclick = function () { md.remove(); };
    md.querySelector("[data-p]").onclick = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { var w = window.open("", "_blank"); if (w) { w.document.write(html); w.document.close(); setTimeout(function () { w.print(); }, 400); } } }; }
  function qrSvg(t) { try { var q = new QRLib.QRCode(-1, QRLib.ECL.M); q.addData(unescape(encodeURIComponent(t))); q.make(); var n = q.getModuleCount(), p = ""; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) p += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z"; return '<svg viewBox="0 0 ' + (n + 4) + " " + (n + 4) + '" width="96" height="96" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + p + '" fill="#000"/></svg>'; } catch (e) { return ""; } }
  /* 🖨 styles communs des documents imprimables (fiches rôles, fiches d'observation, fiches techniques, dossier de la leçon) : deux cartes par page dans un bloc .pg */
  function packCss() { return "*{box-sizing:border-box}.pg{page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto;break-after:auto}" +
      ".rl{height:134mm;border:2px solid " + COL + ";border-radius:4px;padding:8mm;margin-bottom:5mm;display:flex;gap:6mm;overflow:hidden;font:12pt/1.35 Arial,sans-serif}.rl .t{flex:1}.rl h1{margin:0 0 2mm;font-size:22pt;color:" + COL + "}.rl h2{font-size:12pt;margin:4mm 0 1mm;padding:0;border:0;background:none;text-transform:uppercase;letter-spacing:.03em;color:#4A4F58}.rl .m{font-size:14pt;font-weight:700}.rl ul{margin:0;padding-left:6mm}.rl .q{text-align:center;font-size:9pt;color:#4A4F58}.rl .a{font-size:10pt;color:#6A6F78;margin-top:3mm}" +
      ".ob{height:134mm;border:2px solid " + COL + ";border-radius:4px;padding:6mm;margin-bottom:5mm;overflow:hidden;font:11pt/1.3 Arial,sans-serif}.ob h1,.oc h1{font-size:14pt;margin:0;color:" + COL + "}.ob table,.oc table{width:100%;border-collapse:collapse;margin-top:6px}.ob td,.oc td,.oc th{border:1px solid #6A6F78;padding:3px 5px;text-align:left}.oc th{background:#F3F1EC;font-size:9.5pt}.ob .i,.oc .i{display:flex;flex-wrap:wrap;gap:4px 18px;margin:6px 0;font-size:10.5pt}.ob .i b,.oc .i b{font-weight:400;border-bottom:1px solid #6A6F78;min-width:42mm;display:inline-block}.ob .bx{width:6.2mm;height:6.2mm;padding:0}.ob .m{color:#4A4F58;font-size:10pt}" +
      ".tk{font:11.5pt/1.35 Arial,sans-serif}.tk h1{font-size:16pt;margin:0 0 8px}"; }
  function pairs(A) { var o = ""; for (var i = 0; i < A.length; i += 2) o += '<div class="pg">' + A[i] + (A[i + 1] || "") + "</div>"; return o; }
  function printPage(body, landscape) { return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Impression</title><style>@page{size:A4' + (landscape ? " landscape" : "") + ";margin:10mm}body{margin:0;font:11pt/1.35 Arial,Helvetica,sans-serif;color:#14171C;-webkit-print-color-adjust:exact;print-color-adjust:exact}" + packCss() + "</style></head><body>" + body + "</body></html>"; }
  /* 🎭 fiches rôles imprimables : rôles propres à l'activité (eps-banque.js) + catalogue de l'enseignant (roles_cat) ; lien vidéo de démonstration par rôle → QR code */
  function rolesAll() { var B = window.EPSBQ, R0 = ((B && B.ROLES[CODE]) || []).slice(), have = {}, VID = {}; R0.forEach(function (r) { have[nn(r.n)] = 1; });
    rolesCat().forEach(function (t) { var x = roleSplit(t); if (!have[nn(x.n)]) { R0.push({ n: x.n, m: x.m, o: [], d: [] }); have[nn(x.n)] = 1; } });
    try { (window.EPSP ? EPSP.p({ id: "roles_videos", sec: "Rôles", label: "Vidéos de démonstration des rôles (« Rôle : lien », une par ligne) : QR code sur la fiche rôle", type: "list", def: [] }) : []).forEach(function (l) { var i = String(l).indexOf(":"); if (i > 0) VID[nn(l.slice(0, i))] = l.slice(i + 1).trim(); }); } catch (e) {}
    return { R: R0, V: VID }; }
  function roleCards(sel, vid) { var li = function (A) { return A && A.length ? "<ul>" + A.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; };
    return sel.map(function (r) { var u = vid(r); return '<div class="rl"><div class="t"><div class="a">' + esc(NOM) + '</div><h1>🎭 ' + esc(r.n) + '</h1><p class="m">' + esc(r.m) + "</p>" + (r.o && r.o.length ? "<h2>👀 Ce que je regarde</h2>" + li(r.o) : "") + (r.d && r.d.length ? "<h2>🗣 Ce que je dis, ce que je fais</h2>" + li(r.d) : "") + "</div>" + (u ? '<div class="q">' + qrSvg(u) + "<br>Vidéo de démonstration</div>" : "") + "</div>"; }); }
  function rolesSheets() { bqLoad().then(function () { var RA = rolesAll(), R0 = RA.R, VID = RA.V;
      bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🎭 Fiches rôles · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><p class="lc-mut">Coche les rôles, ajoute au besoin le lien d\'une vidéo de démonstration (QR code sur la fiche), puis imprime : deux fiches par page.</p>' +
        R0.map(function (r, i) { return '<div class="lc-box" style="margin:6px 0"><label style="display:flex;gap:10px;align-items:center;font-weight:800"><input type="checkbox" data-rk="' + i + '"' + (i < 3 ? " checked" : "") + ' style="width:22px;height:22px">' + esc(r.n) + '<span class="lc-mut" style="font-weight:500">' + esc(r.m) + '</span></label><input class="lc-sel" data-rv="' + i + '" placeholder="Lien de la vidéo (facultatif)" value="' + esc(VID[nn(r.n)] || "") + '" style="width:100%;margin-top:6px"></div>'; }).join("") +
        '<div class="lc-row"><button type="button" class="lc-b p" data-rp>🖨 Imprimer les fiches cochées</button></div>',
        function (md) { md.querySelector("[data-rp]").onclick = function () { var sel = [], lines = [], vids = {};
          md.querySelectorAll("[data-rv]").forEach(function (f) { var r = R0[+f.dataset.rv], u = f.value.trim(); if (u) { vids[r.n] = u; lines.push(r.n + " : " + u); } });
          try { var old = {}; (EPSP.get("roles_videos", []) || []).forEach(function (l) { var i = String(l).indexOf(":"); if (i > 0) old[nn(l.slice(0, i))] = l; }); R0.forEach(function (r) { delete old[nn(r.n)]; }); EPSP.set("roles_videos", Object.keys(old).map(function (k) { return old[k]; }).concat(lines)); } catch (e) {}
          md.querySelectorAll("[data-rk]").forEach(function (c) { if (c.checked) sel.push(R0[+c.dataset.rk]); }); if (!sel.length) { alert("Coche au moins un rôle."); return; }
          var go = function () { md.remove(); printDoc(printPage(pairs(roleCards(sel, function (r) { return vids[r.n]; }))), "Fiches rôles · " + NOM); };
          if (Object.keys(vids).length && !window.QRLib) loadJS(BASE + "vendor/qrlib.js").then(go, go); else go(); }; }); }); }
  /* 📘 fiches techniques illustrées (eps-banque.js TECH) : schémas dessinés ici ; l'enseignant peut en masquer (tech_masquees) et en ajouter (tech_plus, « Titre : texte ») */
  var POSE = { debout: { h: [0, -37], s: [[[0, -33], [0, -16]], [[0, -16], [-4, 0]], [[0, -16], [4, 0]], [[0, -30], [-6, -20]], [[0, -30], [6, -20]]] },
    haut: { h: [1, -36], s: [[[0, -32], [0, -16]], [[0, -16], [-5, -8], [-3, 0]], [[0, -16], [5, -8], [3, 0]], [[0, -30], [4, -36], [6, -43]], [[0, -30], [7, -35], [10, -41]]] },
    manchette: { h: [7, -32], s: [[[5, -28], [0, -14]], [[0, -14], [7, -7], [2, 0]], [[0, -14], [-3, -6], [-7, 0]], [[5, -27], [15, -17]], [[5, -26], [14, -16]]] },
    frappe: { h: [1, -37], s: [[[0, -33], [0, -16]], [[0, -16], [-4, 0]], [[0, -16], [5, 0]], [[0, -30], [6, -37], [10, -45]], [[0, -30], [-6, -24]]] },
    squat: { h: [2, -33], s: [[[1, -29], [-6, -14]], [[-6, -14], [6, -13], [2, 0]], [[1, -27], [13, -27]]] },
    planche: { h: [43, -14], s: [[[0, 0], [18, -7], [37, -12]], [[37, -12], [37, 0]]] },
    fente: { h: [0, -40], s: [[[0, -36], [0, -18]], [[0, -18], [11, -12], [11, 0]], [[0, -18], [-8, -7], [-17, -1]], [[0, -33], [-3, -22]], [[0, -33], [4, -22]]] },
    quadru: { h: [27, -17], s: [[[0, -14], [21, -14]], [[21, -14], [21, 0]], [[0, -14], [0, 0], [-10, 0]]] },
    course: { h: [6, -37], s: [[[5, -33], [0, -16]], [[0, -16], [8, -9], [5, 0]], [[0, -16], [-6, -9], [-13, -7]], [[5, -30], [11, -24], [15, -28]], [[5, -30], [-2, -24]]] },
    receveur: { h: [6, -37], s: [[[5, -33], [0, -16]], [[0, -16], [8, -9], [5, 0]], [[0, -16], [-6, -9], [-13, -7]], [[5, -30], [11, -24]], [[5, -30], [-11, -28]]] },
    grimpe: { h: [-2, -39], s: [[[0, -34], [3, -18]], [[0, -32], [12, -45]], [[0, -32], [12, -33]], [[3, -18], [5, -8], [12, -4]], [[3, -18], [9, -21], [12, -14]]] } };
  function techFig(x, y, pose) { var m = /<$/.test(pose), Pz = POSE[String(pose).replace("<", "")] || POSE.debout, k = m ? -1 : 1, pt = function (p) { return (x + k * p[0]).toFixed(1) + "," + (y + p[1]).toFixed(1); };
    return '<circle cx="' + (x + k * Pz.h[0]) + '" cy="' + (y + Pz.h[1]) + '" r="4.2" fill="' + COL + '"/>' + Pz.s.map(function (Lg) { return '<polyline points="' + Lg.map(pt).join(" ") + '" fill="none" stroke="' + COL + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'; }).join(""); }
  function techSvg(S) { var o = "", INK = "#14171C", ar = function (x0, y0, x1, y1, c) { var a = Math.atan2(y1 - y0, x1 - x0), Lh = 6.5; return '<path d="M' + x1 + " " + y1 + "L" + (x1 - Lh * Math.cos(a - .42)).toFixed(1) + " " + (y1 - Lh * Math.sin(a - .42)).toFixed(1) + "L" + (x1 - Lh * Math.cos(a + .42)).toFixed(1) + " " + (y1 - Lh * Math.sin(a + .42)).toFixed(1) + 'Z" fill="' + c + '"/>'; },
      tx = function (x, y, t, w) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5"' + (w ? ' font-weight="700"' : "") + ' fill="' + INK + '">' + esc(t) + "</text>"; };
    (S || []).forEach(function (e) { var k = e[0];
      if (k === "sol") o += '<line x1="4" y1="95" x2="196" y2="95" stroke="#8A8478" stroke-width="2"/>';
      else if (k === "filet") o += '<line x1="' + e[1] + '" y1="95" x2="' + e[1] + '" y2="' + (95 - e[2]) + '" stroke="' + INK + '" stroke-width="1.6"/><rect x="' + (e[1] - 1.6) + '" y="' + (95 - e[2]) + '" width="3.2" height="10" fill="' + INK + '"/>';
      else if (k === "pan") o += '<line x1="' + (e[1] + 5) + '" y1="46" x2="' + (e[1] + 5) + '" y2="95" stroke="#8A8478" stroke-width="2"/><line x1="' + e[1] + '" y1="46" x2="' + (e[1] + 5) + '" y2="46" stroke="#8A8478" stroke-width="2"/><line x1="' + e[1] + '" y1="34" x2="' + e[1] + '" y2="58" stroke="' + INK + '" stroke-width="3"/><line x1="' + (e[1] - 13) + '" y1="54" x2="' + e[1] + '" y2="54" stroke="#D9481F" stroke-width="2.6"/>';
      else if (k === "mur") o += '<rect x="' + e[1] + '" y="-8" width="10" height="103" fill="#D9D3C7"/>' + [8, 30, 52, 74].map(function (y) { return '<circle cx="' + e[1] + '" cy="' + y + '" r="2.6" fill="#8A8478"/>'; }).join("");
      else if (k === "step") o += '<rect x="' + (e[1] - e[2] / 2) + '" y="88" width="' + e[2] + '" height="7" rx="1" fill="#6A6F78"/>';
      else if (k === "f") o += techFig(e[1], 95 + (e[3] || 0), e[2]);
      else if (k === "t") o += '<path d="M' + e[1] + " " + e[2] + "Q" + e[3] + " " + e[4] + " " + e[5] + " " + e[6] + '" fill="none" stroke="#B45F06" stroke-width="2" stroke-dasharray="5 4"/>' + ar(e[3], e[4], e[5], e[6], "#B45F06");
      else if (k === "fl") o += '<line x1="' + e[1] + '" y1="' + e[2] + '" x2="' + e[3] + '" y2="' + e[4] + '" stroke="' + INK + '" stroke-width="1.8"/>' + ar(e[1], e[2], e[3], e[4], INK);
      else if (k === "l") { var pts = []; for (var i = 1; i + 1 < e.length; i += 2) pts.push(e[i] + "," + e[i + 1]); o += '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/>'; }
      else if (k === "z") o += '<rect x="' + e[1] + '" y="' + e[2] + '" width="' + e[3] + '" height="' + e[4] + '" fill="' + COL + '" fill-opacity=".22" stroke="' + COL + '" stroke-width="1.2"/>' + (e[5] ? tx(e[1] + e[3] / 2, e[4] < 10 ? e[2] + e[4] + 9 : e[2] + e[4] / 2 + 3, e[5]) : "");
      else if (k === "r") o += '<rect x="' + e[1] + '" y="' + e[2] + '" width="' + e[3] + '" height="' + e[4] + '" fill="#fff" stroke="#8A8478" stroke-width="1.5"/>';
      else if (k === "pt") o += '<circle cx="' + e[1] + '" cy="' + e[2] + '" r="6.5" fill="#fff" stroke="' + COL + '" stroke-width="2"/>' + (e[3] ? tx(e[1], e[2] + 3, e[3], 1) : "");
      else if (k === "tx") o += tx(e[1], e[2], e[3]);
      else if (k === "b") o += '<circle cx="' + e[1] + '" cy="' + e[2] + '" r="3.4" fill="#E8701A"/>'; });
    return '<svg viewBox="0 -12 200 126" role="img" aria-label="Schéma" style="width:100%;height:auto;display:block;background:#FAF8F3;border:1px solid #E6E1D6;border-radius:4px">' + o + "</svg>"; }
  function techPrm(id, label) { try { return window.EPSP ? EPSP.p({ id: id, sec: "Fiches techniques", label: label, type: "list", def: [] }) || [] : []; } catch (e) { return []; } }
  function techList() { var B = window.EPSBQ, T = (B && B.TECH && B.TECH[CODE]) || [], off = techPrm("tech_masquees", "📘 Fiches techniques à masquer (titre exact, un par ligne)").map(nn);
    var plus = techPrm("tech_plus", "📘 Mes fiches techniques en plus (« Titre : texte », une par ligne)").map(function (l) { var i = String(l).indexOf(":"); return i > 0 ? { t: l.slice(0, i).trim(), but: l.slice(i + 1).trim(), faire: [], err: [], sch: null } : null; }).filter(Boolean);
    return T.filter(function (f) { return off.indexOf(nn(f.t)) < 0; }).concat(plus); }
  /* toutes les fiches, par groupe : ⭐ gestes clés (banque + les miennes), puis les techniques de l'appli elle-même (une seule source, 28/11/2026) :
     window.epsTech() → [{t, but, faire[], err[], secu, astuce, img, video, grp}] (Step : pas ; Cross-training : exercices ; Acrosport : figures et prises ; Badminton : ses fiches) */
  function techAll() { var G = [], K = techList(), off = techPrm("tech_masquees", "").map(nn); if (K.length) G.push({ grp: "⭐ Gestes clés", L: K });
    var A = []; try { A = typeof window.epsTech === "function" ? window.epsTech() || [] : []; } catch (e) { A = []; }
    A.forEach(function (f) { if (!f || !f.t || off.indexOf(nn(f.t)) >= 0) return; var g = String(f.grp || NOM), x = G.filter(function (z) { return z.grp === g; })[0]; if (!x) G.push(x = { grp: g, L: [] }); x.L.push(f); }); return G; }
  function techFind(t) { var k = nn(t), r = null; if (!k) return null; techAll().some(function (g) { return g.L.some(function (f) { if (nn(f.t) === k) { r = f; return true; } return false; }); }); return r; }
  /* 📘 fiche technique d'une situation : celle choisie dans la fiche de leçon (s.tech ; « ~ » = aucune), sinon celle dont le titre figure dans le titre ou l'apprentissage de la situation */
  /* 📊 fiche d'observation liée à la situation (s.obs = identifiant de la fiche, « ct » = contrat) : un bouton qui ouvre le multicompteur directement dessus */
  /* 🔗 observables ↔ compteurs du multicompteur (29/11/2026, demande de l'enseignant) : un observable écrit dans une leçon
     (indicateur coloré, critère de réussite quantitatif, indicateurs de performance) est relié au compteur qui porte le même sens
     (mots communs, pluriels et accents ignorés, « arrière » = « fond »). Les nombres comptés au multicompteur pour l'élève, le jour même,
     sont affichés dans sa situation et repris d'un appui. */
  var OSTOP = { sans: 1, non: 1, hors: 1, jamais: 1, les: 1, des: 1, dans: 1, sur: 1, par: 1, pour: 1, avec: 1, une: 1, un: 1, le: 1, la: 1, du: 1, de: 1, au: 1, aux: 1, en: 1, et: 1, nombre: 1, son: 1, ses: 1, qui: 1, est: 1, total: 1, fois: 1, nb: 1 }, OSYN = { arrie: "fond", ballo: "balle" };
  function oStems(t) { var seen = {}, out = []; tnorm(String(t || "").replace(/\bsur\s+\d+/gi, " ").replace(/\(.*?\)/g, " ")).split(" ").forEach(function (w) { if (!w || OSTOP[w] || (w.length < 3 && !/^\d+$/.test(w))) return; if (w.length > 3 && !/^\d+$/.test(w)) w = w.replace(/[sx]$/, ""); var k = /^\d+$/.test(w) ? w : (OSYN[w.slice(0, 5)] || w.slice(0, 5)); if (!seen[k]) { seen[k] = 1; out.push(k); } }); return out; }
  function oNeg(t) { return /\b(sans|non|hors|jamais)\b/.test(tnorm(t)); }
  function oBase(a, b) { if (oNeg(a) !== oNeg(b)) return 0; var A = oStems(a), Bs = oStems(b); if (!A.length || !Bs.length) return 0; var c = A.filter(function (x) { return Bs.indexOf(x) >= 0; }).length, mx = Math.max(A.length, Bs.length);
    if (!c || (c < 2 && mx > 2)) return 0; return c / Math.min(A.length, Bs.length) + 0.1 * c / mx; }
  function oScore(a, b) { var v = oBase(a, b); return v ? v + (oStems(a)[0] === oStems(b)[0] ? 0.2 : 0) : 0; }
  function oBest(label, L) { var best = -1, bs = 0, tie = false; (L || []).forEach(function (t, j) { var v = oBase(label, t) >= 0.75 ? oScore(label, t) : 0; if (v > bs + 1e-9) { bs = v; best = j; tie = false; } else if (v > 0 && Math.abs(v - bs) < 1e-9 && tnorm(t) !== tnorm(L[best])) tie = true; }); return bs > 0 && !tie ? best : -1; }
  function oLabelOf(s) { var I = indParse(s && s.ind); if (I && I.t) return I.t; return s && s.crQ && /\d/.test(s.crQ) ? s.crQ : ""; }
  function oLink(label, pref) { if (!label) return null; var F = []; try { F = onFiches(); } catch (e) {} if (pref) F = F.filter(function (f) { return f.id === pref; }).concat(F.filter(function (f) { return f.id !== pref; }));
    var R = null, bs = 0; F.forEach(function (f) { var j = oBest(label, f.l); if (j < 0) return; var v = oScore(label, f.l[j]); if (v > bs + 1e-9) { bs = v; R = { f: f, j: j, t: f.l[j] }; } }); return R; }
  function oCount(cls, nom, label, day) { var n = 0, by = [], hit = 0; all(KON).forEach(function (r) { if (r.k !== "on" || !same(r.cls, cls) || r.day !== (day || today()) || ekey(r.n) !== ekey(nom)) return; var j = oBest(label, r.l || []); if (j < 0) return; hit = 1; n += +(r.c || [])[j] || 0; if (r.by && by.indexOf(r.by) < 0) by.push(r.by); }); return hit ? { n: n, by: by } : null; }
  function obsAuto(s) { if (!s || s.obs) return ""; var k = oLink(oLabelOf(s)); return k ? k.f.id : ""; }
  function obsBtn(s) { if (s && !s.obs) { var au = obsAuto(s); if (au) s = Object.assign({}, s, { obs: au }); } if (s && s.obs === "~") return ""; if (!s || !s.obs) return ""; var t = ""; try { if (s.obs === "ct") { var c = ctCfg(); t = c ? "🟩 " + (c.t || "Gagner avec la manière") + " : contrat" : ""; } else { var f = onFiches().filter(function (x) { return x.id === s.obs; })[0]; t = f ? f.t : ""; } } catch (e) {}
    return t ? '<div style="margin:8px 0 0"><button type="button" data-sobsgo="' + esc(s.obs) + '" data-scons="' + esc(String(s.cons || "").slice(0, 400)) + '" style="min-height:48px;padding:0 16px;border:0;background:' + COL + ';color:#fff;font:800 16px system-ui,sans-serif;border-radius:6px;cursor:pointer">📊 Observer : ' + esc(t) + "</button></div>" : ""; }
  function gesteBtn(s) { var f = null; try { f = techFor(s); } catch (e) {} return f ? '<div style="margin:8px 0 0"><button type="button" data-geste="' + esc(f.t) + '" style="min-height:44px;padding:0 14px;border:1.5px solid ' + COL + ";background:#fff;color:" + COL + ';font:800 15px system-ui,sans-serif;border-radius:6px;cursor:pointer">📘 Le geste : ' + esc(f.t) + '</button><div data-gestebox style="margin-top:8px" hidden></div></div>' : ""; }
  function techFor(s) { if (!s || s.tech === "~") return null; if (s.tech) return techFind(s.tech); var hay = nn((s.t || "") + " " + (s.ap || "")), best = null; if (hay.length < 5) return null;
    techAll().forEach(function (g) { g.L.forEach(function (f) { var k = nn(f.t); if (k.length >= 5 && hay.indexOf(k) >= 0 && (!best || k.length > nn(best.t).length)) best = f; }); }); return best; }
  /* 🖼 image ou vidéo de l'enseignant à la place du schéma : eps.console.v1 « tk|<appli>|<titre> » {img: id du magasin des schémas (synchronisé), vid: lien} */
  function techOvId(f) { return "tk|" + APP + "|" + nn(f.t); }
  function techMedia(f) { var o = get(KMOD, techOvId(f)), im = o && o.img ? get(KI, o.img) : null, okU = function (u) { return /^(https?:\/\/|\.{0,2}\/|[a-z0-9_-]+\/)/i.test(String(u || "")); };
    var src = im && im.d ? im.d : (f.img && (/^data:image\//.test(f.img) || okU(f.img)) ? f.img : ""), vid = (o && o.vid) || f.video || "";
    return { img: src, own: !!((im && im.d) || (o && o.vid)), vid: okU(vid) ? vid : "" }; }
  function techCard(f, edit) { var li = function (A) { return A && A.length ? '<ul style="margin:2px 0 6px;padding-left:20px">' + A.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }, kk = "font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:" + COL + ";margin-top:6px", M = techMedia(f), key = esc(f.t);
    var media = M.img ? '<img src="' + esc(M.img) + '" alt="' + key + '" style="width:100%;height:auto;display:block;border:1px solid #E6E1D6;border-radius:4px;background:#fff">' : (f.sch ? techSvg(f.sch) : "");
    var ed = edit ? '<div class="lc-row" style="gap:0;margin:6px 0 0"><label class="lc-b s" style="cursor:pointer" title="Ta photo ou ton schéma à la place de celui-ci">🖼 Ma photo<input type="file" accept="image/*" data-tki="' + key + '" hidden></label><button type="button" class="lc-b s" data-tkv="' + key + '" title="Lien d\'une vidéo de démonstration">🎬 Vidéo</button>' + (M.own ? '<button type="button" class="lc-b s" data-tkr="' + key + '">↺ D\'origine</button>' : "") + "</div>" : "";
    return '<div style="display:flex;flex-wrap:wrap;gap:12px;background:#fff;border:1px solid #E6E1D6;border-radius:6px;padding:12px 14px;margin:0 0 12px;page-break-inside:avoid;break-inside:avoid">' + (media || edit || M.vid ? '<div style="flex:1 1 220px;max-width:300px">' + media + (M.vid ? '<a href="' + esc(M.vid) + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;font-weight:800;color:' + COL + '">▶ Voir la vidéo</a>' : "") + ed + "</div>" : "") +
      '<div style="flex:2 1 260px"><b style="display:block;font-size:18px">' + esc(f.t) + "</b>" + (f.but ? '<div style="color:#4A4F58;margin:2px 0 4px">' + esc(f.but) + "</div>" : "") + (f.faire && f.faire.length ? '<div style="' + kk + '">💡 Comment faire</div>' + li(f.faire) : "") + (f.err && f.err.length ? '<div style="' + kk + ';color:#B3261E">⚠ À éviter</div>' + li(f.err) : "") + (f.secu ? '<div style="' + kk + ';color:#B45F06">🛡 Sécurité</div><div>' + esc(f.secu) + "</div>" : "") + (f.astuce ? '<div style="margin-top:4px;color:#4A4F58">💬 ' + esc(f.astuce) + "</div>" : "") + "</div></div>"; }
  function techLourd(g) { return g.L.length > 40 && g.L.some(function (f) { return f.img && f.img.length > 500; }); }
  function techHtml() { return techAll().filter(function (g) { return !techLourd(g); }).map(function (g, i) { var c = g.L.map(function (f) { return techCard(f); }).join(""); return i === 0 ? c : '<details style="margin:0 0 10px"><summary style="cursor:pointer;font-weight:800;font-size:17px;padding:10px 12px;background:#fff;border:1px solid #E6E1D6;border-radius:6px">' + esc(g.grp) + " (" + g.L.length + ')</summary><div style="margin-top:10px">' + c + "</div></details>"; }).join(""); }
  /* host : élément où dessiner (segment « 📘 Technique » de l'onglet Séquence, 03/12/2026) ; sans host : fenêtre (Bibliothèque, ancienne entrée) */
  function techOpen(host) { bqLoad().then(function () { var OPENG = {};
      var TH = '<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">📘 Fiches techniques · ' + esc(NOM) + '</h2><button type="button" class="lc-b s p" data-tp>🖨 Imprimer</button>' + (host ? "" : '<button type="button" class="lc-b s" data-bqx>✕ Fermer</button>') + '</div><p class="lc-mut">« 🖼 Ma photo » remplace le schéma par ton image, « 🎬 Vidéo » ajoute un lien. Les élèves les trouvent sur « Choisis ta classe » et dans les situations (📘 Le geste). Masquer ou ajouter des fiches : ⚙ Réglages → 🎛 Paramètres → Fiches techniques.</p><div data-tb></div>';
      if (host && !host.isConnected) return; var md = host ? (host.innerHTML = TH, host) : bqModal(TH);
      var box = md.querySelector("[data-tb]"), sc = host ? (OV && OV.querySelector(".lc-body")) : md.querySelector(".lc-bqm");
      function ov(t) { var f = techFind(t) || { t: t }, id = techOvId(f); return get(KMOD, id) || { id: id, k: "tk", app: APP, t: f.t }; }
      function bind(root) {
        [].forEach.call(root.querySelectorAll("[data-tki]"), function (inp) { inp.onchange = function () { var fl = inp.files && inp.files[0]; if (!fl) return; imgData(fl).then(function (d) { var o = ov(inp.dataset.tki), old = o.img, id = uid(); put(KI, { id: id, d: d }); o.img = id; put(KMOD, o); if (old) del(KI, old); fill(); }).catch(function (e) { alert("Image non reprise : " + (e && e.message || "réessaie avec une autre photo")); }); }; });
        [].forEach.call(root.querySelectorAll("[data-tkv]"), function (b) { b.onclick = function () { var o = ov(b.dataset.tkv), v = prompt("Lien de la vidéo de démonstration (laisser vide pour le retirer) :", o.vid || ""); if (v == null) return; v = v.trim(); if (v && !/^https?:\/\//i.test(v)) { alert("Le lien doit commencer par http:// ou https://"); return; } if (v) o.vid = v; else delete o.vid; put(KMOD, o); fill(); }; });
        [].forEach.call(root.querySelectorAll("[data-tkr]"), function (b) { b.onclick = function () { var o = ov(b.dataset.tkr); if (!confirm("Revenir au schéma et à la vidéo d'origine pour « " + o.t + " » ?")) return; if (o.img) del(KI, o.img); del(KMOD, o.id); fill(); }; }); }
      function fill() { var y = sc ? sc.scrollTop : 0, G = techAll();
        box.innerHTML = G.length ? G.map(function (g, i) { return i === 0 ? "<h3 style=\"margin:8px 0\">" + esc(g.grp) + "</h3>" + g.L.map(function (f) { return techCard(f, true); }).join("") : '<details data-tg="' + i + '"' + (OPENG[g.grp] ? " open" : "") + ' style="margin:0 0 10px"><summary style="cursor:pointer;font-weight:800;font-size:17px;padding:10px 12px;background:#FAF8F3;border:1px solid #E6E1D6;border-radius:6px">' + esc(g.grp) + " (" + g.L.length + ')</summary><div style="margin-top:10px">' + (OPENG[g.grp] ? g.L.map(function (f) { return techCard(f, true); }).join("") : "") + "</div></details>"; }).join("") : '<p class="lc-mut">Pas de fiche technique pour cette activité.</p>';
        bind(box); [].forEach.call(box.querySelectorAll("[data-tg]"), function (d) { d.addEventListener("toggle", function () { var g = G[+d.dataset.tg]; OPENG[g.grp] = d.open; if (d.open && !d.lastChild.innerHTML) { d.lastChild.innerHTML = g.L.map(function (f) { return techCard(f, true); }).join(""); bind(d.lastChild); } }); });
        if (sc) sc.scrollTop = y; }
      fill();
      md.querySelector("[data-tp]").onclick = function () { var G = techAll().filter(function (g, i) { return i === 0 || OPENG[g.grp]; }); if (!host) md.remove(); printDoc(printPage('<div class="tk"><h1>' + esc(NOM) + " · Fiches techniques</h1>" + G.map(function (g) { return g.L.map(function (f) { return techCard(f); }).join(""); }).join("") + "</div>"), "Fiches techniques · " + NOM); }; }); }
  (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "📘", label: "Fiches techniques", sub: "Les gestes clés, en images", when: function () { return !!window.EPSBQ && !window.epsTechOwn && techAll().some(function (g) { return !techLourd(g); }); }, open: function () { window.EPSG.sheet({ titre: "📘 Fiches techniques", color: COL, html: techHtml() }); } });
  /* 🖨 fiches d'observation : celles de l'activité (eps-banque.js OBSF) + celles de l'enseignant (paramètre obs_fiches, « Titre : observable 1 ; observable 2 ») ;
     sur papier (obsSheets) ou sur tablette en multicompteur (onOpen) */
  /* 📊 multicompteur réglable (29/11/2026, sur le modèle montré par l'enseignant) : chaque fiche = des compteurs {n: nom, c: couleur, inc: pas, cible},
     une disposition (grille, liste, duo = deux grands compteurs face à face) ; fiches de l'activité pré-réglées (couleur d'après le sens du mot),
     modifiables par l'enseignant : eps.console.v1 « of|<appli>|<id> » {k:"of", app, t, cons, disp, obs[], off} (id b<n> = fiche de l'activité modifiée ou masquée) */
  var OPAL = ["#2E7D32", "#558B2F", "#00695C", "#00838F", "#0277BD", "#1565C0", "#283593", "#6A1B9A", "#8E24AA", "#AD1457", "#C62828", "#D84315", "#EF6C00", "#F9A825", "#7CB342", "#00ACC1", "#1E88E5", "#3949AB", "#D81B60", "#E53935", "#FB8C00", "#6D4C41", "#4E342E", "#455A64", "#37474F", "#14171C", "#8A8478"];
  function oInk(c) { var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 170 ? "#14171C" : "#fff"; }
  function oAuto(n, i) { var k = nn(n), R = ["#C62828", "#D84315", "#AD1457", "#6D4C41"], G = ["#2E7D32", "#1565C0", "#00838F", "#6A1B9A"], O = ["#1565C0", "#EF6C00", "#6A1B9A", "#00838F", "#455A64", "#AD1457"];
    if (/sans(arret|faute|mou|chute|erreur|bruit)|toujours|amelior|al.?heure|ensemble/.test(k)) return G[i % G.length];
    if (/rate|perdu|faute|chute|nontenu|erreur|hors|tombe|arret|trop|abandon|mal|rond|incompl|desequil|hesit|rentrent|restesurplace|pause|retourne|renvoy|lache|laisse|non.?touche|oubli|retard|sortie.?des|saute.?en|regarde.?ses|a.?coups|trembl|non.?control|regroupe|ralentit|rattrape|demi.?tour|temps.?mort|sur.?l.?adversaire|commise/.test(k)) return R[i % R.length];
    if (/reussi|gagn|tenu|juste|termin|trouve|verifi|control|lance|bonmoment|oriente|adapte|coordonn|marque|visible|place|recuper|revient|respect|utilis|ajout|annonc|comme.?prevu|ample|precis|gaine|stable|realis|entier|droit|loin.?de|gene|avale/.test(k)) return G[i % G.length]; return O[i % O.length]; }
  function oNorm(f, id) { var obs = Array.isArray(f.obs) && f.obs.length ? f.obs : (f.l || []).map(function (n) { return { n: n }; });
    obs = obs.filter(function (o) { return o && String(o.n || "").trim(); }).slice(0, 12).map(function (o, i) { return { n: String(o.n).trim().slice(0, 60), c: /^#[0-9a-f]{6}$/i.test(o.c || "") ? o.c : oAuto(o.n, i), inc: +o.inc > 0 ? +o.inc : 1, cible: +o.cible > 0 ? +o.cible : 0 }; });
    return { id: id, t: String(f.t || "Fiche d'observation").slice(0, 80), cons: String(f.cons || ""), disp: /^(grille|liste|duo)$/.test(f.disp) ? f.disp : (obs.length === 2 ? "duo" : obs.length <= 6 ? "grille" : "liste"), obs: obs, l: obs.map(function (o) { return o.n; }), dur: +f.dur > 0 ? Math.min(180, +f.dur) : 0, sai: f.sai === "btn" ? "btn" : "", bt: oSteps(f.bt), zn: f.zn ? 1 : 0 }; }
  /* ± mode « boutons » (demande de l'enseignant, 29/11/2026, sur le modèle « Boutons par défaut n°1 : −10 −5 −1 +1 +5 +10 » de son appli de score) : chaque compteur
     a une rangée de boutons de valeurs (ex. −100 −10 −1 +1 +10 +100) au lieu de l'appui sur la case. Jeux de boutons réglables (paramètre obs_boutons, « Nom : −10 ; −5 ; … »),
     choisis par fiche (✏️ Fiches et compteurs → Mode de saisie) ; l'observateur peut changer de mode à l'écran. Un compteur ne descend jamais sous 0. */
  function oSteps(v) { var A = Array.isArray(v) ? v : String(v == null ? "" : v).replace(/[−–]/g, "-").replace(/,/g, ".").split(/[;\s]+/), R = [];
    A.forEach(function (x) { var n = Math.round(parseFloat(String(x).replace(/[−–]/g, "-").replace(",", ".")) * 100) / 100; if (isFinite(n) && n !== 0 && Math.abs(n) <= 100000 && R.indexOf(n) < 0) R.push(n); });
    return R.sort(function (a, b) { return a - b; }).slice(0, 8); }
  function oStepTxt(d) { return (d > 0 ? "+" : "−") + String(Math.abs(d)).replace(".", ","); }
  /* libellé court d'un jeu de boutons : « ±1 ±5 ±10 » quand il est symétrique, sinon les valeurs */
  function oSaiLab(v) { var P = v.filter(function (d) { return d > 0; }); return P.length && P.length * 2 === v.length && P.every(function (d) { return v.indexOf(-d) >= 0; }) ? P.map(function (d) { return "±" + String(d).replace(".", ","); }).join(" ") : v.map(oStepTxt).join(" "); }
  var OBTDEF = ["Boutons n°1 : −10 ; −5 ; −1 ; +1 ; +5 ; +10", "Boutons n°2 : −100 ; −10 ; −1 ; +1 ; +10 ; +100"];
  function oPresets() { var L = OBTDEF; try { L = (window.EPSP ? EPSP.p({ id: "obs_boutons", sec: "Fiches d'observation", label: "± Multicompteur, mode « boutons » : jeux de boutons proposés (« Nom : −10 ; −5 ; −1 ; +1 ; +5 ; +10 », un par ligne, 8 boutons au plus)", type: "list", def: OBTDEF }) : OBTDEF) || OBTDEF; } catch (e) {}
    var R = []; L.forEach(function (l, i) { l = String(l || ""); var j = l.indexOf(":"), nm = j > 0 ? l.slice(0, j).trim() : "Boutons n°" + (i + 1), v = oSteps(j > 0 ? l.slice(j + 1) : l); if (v.length) R.push({ nom: nm.slice(0, 40), v: v }); });
    if (!R.length) R.push({ nom: "Boutons n°1", v: oSteps(OBTDEF[0].split(":")[1]) }); return R; }
  /* 🟩 multicompteur à contrat (forme de pratique du type « Gagner avec la manière ») : la configuration vient de l'appli (window.epsContrat, Badminton), sinon des
     réglages de l'enseignant dans les applis d'opposition (CTOPP) : il l'active et écrit ses contrats lui-même, sans code (demande du 29/11/2026).
     Nouvelle appli d'opposition : ajouter son code à CTOPP (et, si on veut, des contrats proposés dans CTDEF). */
  var CTOPP = { vol: 1, bk: 1 }, CTSEC = "Multicompteur à contrat", CTLAB = ["Match gagné + zone verte", "Match gagné sans zone verte, ou l'adversaire a aussi atteint la zone verte", "Match perdu + zone verte", "Match perdu à 1 point de la zone verte", "Tous les autres cas"];
  var CTDEF = { vol: ["Équipe qui construit : Marquer après trois touches de balle nous donne un point de contrat.", "Équipe qui attaque : Marquer sur une attaque frappée ou placée depuis la zone avant nous donne un point de contrat.", "Équipe du service : Marquer directement sur notre service nous donne un point de contrat.", "Équipe qui vise le fond : Marquer en envoyant le ballon dans la zone arrière adverse nous donne un point de contrat."],
    bk: ["Équipe du jeu rapide : Marquer sur contre-attaque, en moins de 8 secondes, nous donne un point de contrat.", "Équipe du jeu placé : Marquer après au moins trois passes nous donne un point de contrat.", "Équipe près du panier : Marquer depuis la raquette nous donne un point de contrat.", "Équipe de tous les joueurs : Marquer après que tous les joueurs ont touché le ballon nous donne un point de contrat."] };
  function ctHas() { return typeof window.epsContrat === "function" || !!CTOPP[CODE]; }
  function ctCfg() { if (typeof window.epsContrat === "function") { try { return window.epsContrat(); } catch (e) { return null; } } if (!CTOPP[CODE] || !window.EPSP) return null;
    try { var num = function (id, label, def) { var v = +EPSP.p({ id: id, sec: CTSEC, label: label, type: "number", def: def }); return isFinite(v) && v >= 0 ? v : def; };
      var on = num("ct_on", "🟩 Fiche « contrat » dans le multicompteur des élèves (📊 Observer) : 1 = oui, 0 = non", 0),
        t = String(EPSP.p({ id: "ct_titre", sec: CTSEC, label: "Nom de la forme de pratique", type: "text", def: "Gagner avec la manière" }) || "").trim() || "Gagner avec la manière",
        L = EPSP.p({ id: "ct_contrats", sec: CTSEC, label: "Les contrats au choix des joueurs ou des équipes : « Nom : ce qui donne un point de contrat », un par ligne", type: "list", def: (CTDEF[CODE] || ["Contrat n°1 : Marquer de la façon choisie me donne un point de contrat."]).slice() }) || [],
        v = num("ct_verte", "Zone verte : nombre de points de contrat à atteindre", 7), cible = num("ct_cible", "Match en combien de points (0 = match au temps)", CODE === "vol" ? 15 : 0),
        B = String(EPSP.p({ id: "ct_bareme", sec: CTSEC, label: "Points de match, dans l'ordre : gagné + zone verte ; gagné sans zone verte (ou l'adversaire l'a aussi atteinte) ; perdu + zone verte ; perdu à 1 point de la zone verte ; autres cas", type: "text", def: "4 ; 3 ; 2 ; 1 ; 0" }) || "").split(/[;\/\s]+/).map(function (x) { return parseFloat(String(x).replace(",", ".")); }).filter(function (x) { return isFinite(x); });
      if (!on) return null; var D = [4, 3, 2, 1, 0], C = [];
      (Array.isArray(L) ? L : []).forEach(function (l) { l = String(l || "").trim(); if (!l) return; var k = l.indexOf(":"), nom = (k > 0 ? l.slice(0, k) : l).trim().slice(0, 60); if (nom) C.push({ id: "p" + C.length, n: C.length + 1, nom: nom, txt: k > 0 ? l.slice(k + 1).trim() : "" }); });
      return C.length ? { t: t.slice(0, 60), cible: cible, v: v || 7, contrats: C, pts: CTLAB.map(function (lab, i) { return [lab, B.length === 5 ? B[i] : D[i]]; }) } : null; } catch (e) { return null; } }
  function ctDur() { if (!ctHas() || !window.EPSP) return 0; try { var v = +EPSP.p({ id: "ct_duree", sec: CTSEC, label: "⏱ Minuteur du match, en minutes (0 = sans minuteur)", type: "number", def: 0 }); return isFinite(v) && v > 0 ? Math.min(180, v) : 0; } catch (e) { return 0; } }
  function ctNoms() { ctDur(); var N = ["Point marqué avec la manière", "Point marqué sans la manière", "Point de l'adversaire"]; if (!ctHas()) return N;
    try { var P = window.EPSP ? EPSP.p({ id: "obs_contrat", sec: CTSEC, label: "Noms des trois compteurs, dans l'ordre (point avec la manière, point sans la manière, point de l'adversaire), un par ligne", type: "list", def: N.slice() }) : null; if (Array.isArray(P)) P.forEach(function (x, i) { if (i < 3 && String(x || "").trim()) N[i] = String(x).trim().slice(0, 60); }); } catch (e) {} return N; }
  /* 🟩 fiche contrat reliée au multicompteur (toutes les applis qui ont le contrat, 29/11/2026) : chaque match validé est une ligne de eps.obsnum (c = points marqués, points de
     contrat, contrat rempli, match gagné, points de match ; ct, adv, as, zv, cib) ; la fiche d'un joueur ou d'une équipe = ses matchs, chacun avec le tableau de la fiche papier,
     et son total de points de match. Vue par les élèves (fiches du jour), par l'enseignant (jour ou tous les jours), imprimable remplie ou vierge. */
  function ctCol(i, v) { return i >= v ? "#00B050" : i >= v - 2 ? "#92D050" : i <= 1 ? "#FF4B4B" : i === 2 ? "#FFC000" : "#FFFF66"; }
  function ctTab(r) { var N = Math.max(r.cib || (r.v + 4), r.sc || 0, r.mn || 0), th = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:800 13px system-ui,Arial,sans-serif", td = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:700 13px system-ui,Arial,sans-serif;min-width:22px", a = "", b = "";
    for (var i = 1; i <= N; i++) { a += '<td style="' + td + (i <= r.sc ? ";background:#14171C;color:#fff;font-weight:900" : "") + '">' + i + "</td>"; b += '<td style="' + td + ";background:" + ctCol(i, r.v) + (r.blank ? "" : i <= r.mn ? ";font-weight:900;box-shadow:inset 0 0 0 3px #14171C" : ";opacity:.4") + '">' + i + "</td>"; }
    return '<div style="overflow-x:auto"><table data-eps-nosort style="width:100%;border-collapse:collapse"><tr><th colspan="' + N + '" style="' + th + ';background:#D9D9D9">Points marqués</th><th style="' + th + ';background:#C9D5E8;width:130px">Adversaire + score</th></tr><tr>' + a + '<td style="' + td + ';background:#C9D5E8">' + (r.blank ? "&nbsp;<br>&nbsp;" : "<b>" + esc(r.adv || "Adversaire") + "</b><br>" + (+r.as || 0)) + '</td></tr><tr><th colspan="' + N + '" style="' + th + ';background:#D9D9D9;text-align:left;padding-left:8px">' + (r.blank ? "Contrat numéro : ……………………" : esc(r.ct || "Contrat")) + '</th><th style="' + th + ';background:#C9D5E8">Points de match</th></tr><tr>' + b + '<td data-ctp style="' + td + ';font-size:22px;font-weight:900">' + (r.blank ? "" : r.pm == null ? "–" : r.pm) + "</td></tr></table></div>"; }
  function ctLegend(cfg) { var th = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:800 12px system-ui,Arial,sans-serif;background:#C9D5E8", td = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:800 15px system-ui,Arial,sans-serif;background:#fff";
    return (cfg.pts || []).length ? '<div style="overflow-x:auto;margin:10px 0"><table data-eps-nosort style="width:100%;border-collapse:collapse"><tr>' + cfg.pts.map(function (x) { return '<th style="' + th + '">' + esc(x[0]) + "</th>"; }).join("") + "</tr><tr>" + cfg.pts.map(function (x) { return '<td style="' + td + '">' + x[1] + " point" + (x[1] > 1 ? "s" : "") + "</td>"; }).join("") + "</tr></table></div>" : ""; }
  function ctData(cls, day) { var M = {}, ord = [];
    all(KON).filter(function (r) { return r.k === "on" && same(r.cls, cls) && typeof r.ct === "string" && r.adv != null && Array.isArray(r.c) && r.c.length >= 5 && (!day || r.day === day); }).sort(function (a, b) { return (a.t || 0) - (b.t || 0); })
      .forEach(function (r) { var k = ekey(r.n); if (!M[k]) { M[k] = { n: r.n, L: [] }; ord.push(k); } M[k].L.push(r); }); return ord.map(function (k) { return M[k]; }); }
  function ctFichesHtml(cls, day) { var cfg = ctCfg() || {}, v0 = +cfg.v || 7, c0 = cfg.cible == null ? 11 : +cfg.cible || 0, s = function (L, i) { return L.reduce(function (a, r) { return a + (+r.c[i] || 0); }, 0); };
    return ctData(cls, day).map(function (p) { var n = p.L.length, w = s(p.L, 3), ok = s(p.L, 2);
      return '<div data-ctf style="background:#fff;border:1px solid #E6E1D6;border-radius:6px;padding:10px 12px;margin:0 0 12px;page-break-inside:avoid;break-inside:avoid"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 4px"><b style="flex:1 1 160px;font-size:19px">' + esc(p.n) + '</b><span data-ctt style="padding:6px 12px;border-radius:4px;font:800 15px system-ui,Arial,sans-serif;color:#fff;background:#14171C">' + s(p.L, 4) + " point" + (s(p.L, 4) > 1 ? "s" : "") + ' de match</span></div><p style="margin:0 0 6px;color:#4A4F58;font-size:14px">' + n + " match" + (n > 1 ? "s" : "") + " · " + w + " gagné" + (w > 1 ? "s" : "") + " · " + ok + " contrat" + (ok > 1 ? "s" : "") + " rempli" + (ok > 1 ? "s" : "") + " (zone verte)</p>" +
        p.L.map(function (r, i) { return '<p style="margin:8px 0 3px;font-weight:700;font-size:14px">Match ' + (i + 1) + (day ? "" : " · " + esc(fr(r.day))) + (r.c[2] ? " · ✅ contrat rempli" : " · ❌ contrat non rempli") + (r.by ? ' <span style="font-weight:400;color:#6A6F78">· compté par ' + esc(r.by) + "</span>" : "") + "</p>" + ctTab({ sc: +r.c[0] || 0, mn: +r.c[1] || 0, as: +r.as || 0, adv: r.adv, v: +r.zv || v0, cib: r.cib != null ? +r.cib || 0 : c0, ct: "Contrat " + r.ct, pm: (+r.c[0] || 0) === (+r.as || 0) ? null : +r.c[4] || 0 }) + (r.cs ? '<p style="margin:4px 0 0;font-size:14px">💬 ' + esc(r.cs) + "</p>" : ""); }).join("") + "</div>"; }).join(""); }
  function ctBlank(cfg) { var one = '<div style="page-break-after:always;break-after:page"><h1 style="font-size:15pt;margin:0 0 6px">' + esc(NOM) + " · " + esc(cfg.t) + ' : fiche contrat</h1><p style="margin:0 0 8px">Prénom et nom, ou équipe : ……………………………………………… Classe : ………………</p>' + [1, 2, 3, 4].map(function (i) { return '<p style="margin:8px 0 3px;font-weight:700">Match ' + i + "</p>" + ctTab({ blank: 1, sc: 0, mn: 0, v: +cfg.v || 7, cib: cfg.cible == null ? 11 : +cfg.cible || 0 }); }).join("") + ctLegend(cfg) + "</div>";
    return one + '<div><h1 style="font-size:15pt;margin:0 0 6px">Les contrats</h1><p style="margin:0 0 8px">Zone verte à ' + (+cfg.v || 7) + " points de contrat" + (cfg.cible ? " · match en " + cfg.cible + " points" : "") + ".</p>" + (cfg.contrats || []).map(function (c) { return '<table style="width:100%;border-collapse:collapse;margin:0 0 6px"><tr><th style="border:1.5px solid #333;padding:5px 8px;text-align:left;background:#D9D9D9">Contrat n°' + c.n + " : " + esc(c.nom) + '</th></tr><tr><td style="border:1.5px solid #333;padding:8px">' + esc(c.txt || "") + "</td></tr></table>"; }).join("") + "</div>"; }
  function ctOpen(cls, day0) { var cfg = ctCfg(); if (!cfg) return; var tous = false, day = day0 || today();
    var md = bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🟩 Fiches contrat · ' + esc(cls) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><div data-cb></div>'), box = md.querySelector("[data-cb]");
    function draw() { var h = ctFichesHtml(cls, tous ? "" : day);
      box.innerHTML = '<div class="lc-row"><select class="lc-sel" data-cd aria-label="Période"><option value="j"' + (tous ? "" : " selected") + ">Le " + esc(fr(day)) + '</option><option value="t"' + (tous ? " selected" : "") + '>Tous les jours</option></select><span style="flex:1"></span>' + (h ? '<button type="button" class="lc-b s p" data-cp>🖨 Imprimer ces fiches</button>' : "") + '<button type="button" class="lc-b s" data-cv>🖨 Fiche vierge (papier)</button></div>' +
        (h || '<p class="lc-mut" style="margin-top:12px">Aucun match compté ' + (tous ? "" : "ce jour-là ") + "pour cette classe. Les élèves ouvrent 📊 Observer → « 🟩 " + esc(cfg.t) + " : contrat ».</p>") + ctLegend(cfg);
      box.querySelector("[data-cd]").onchange = function () { tous = this.value === "t"; draw(); };
      var cp = box.querySelector("[data-cp]"); if (cp) cp.onclick = function () { printDoc(printPage('<h1 style="font-size:15pt;margin:0 0 8px">' + esc(NOM) + " · " + esc(cfg.t) + " · " + esc(cls) + (tous ? "" : " · " + esc(fr(day))) + "</h1>" + h + ctLegend(cfg)), "Fiches contrat · " + NOM); };
      box.querySelector("[data-cv]").onclick = function () { printDoc(printPage(ctBlank(cfg)), "Fiche contrat vierge · " + NOM); }; }
    draw(); var sg = onSig(); onSync(function () { if (onSig() !== sg && document.body.contains(md)) draw(); }); }
  /* 👀 les observations qu'un élève a reçues (toutes les fiches, les plus récentes d'abord) : compteurs, qui l'a observé, conseil ; un match à contrat est montré avec son tableau.
     Vu par l'élève observé depuis 📊 Observer → « 👀 Mes observations reçues » (demande du 29/11/2026) ; le carnet de l'élève et l'espace EPS (téléphone) en donnent le résumé. */
  function onSync(cb) { try { if (window.EPSD && EPSD.syncOne) EPSD.syncOne(KON).then(function () { try { cb && cb(); } catch (e) {} }, function () {}); } catch (e) {} }
  function onSig() { var n = 0, u = 0; all(KON).forEach(function (r) { n++; if (r.u > u) u = r.u; }); return n + ":" + u; }
  /* 🧪 test de la synchronisation en conditions réelles (demande du 29/11/2026) : lancé par l'enseignant depuis 📊 Observations, avec SON script Google et SES tablettes en wifi.
     1) cette tablette envoie une ligne d'essai (k « test », invisible ailleurs) : l'attente n'est levée que si le script confirme l'avoir reçue ;
     2) toute autre tablette où la même appli est ouverte répond toute seule (k « ack », onRepond ci-dessous) : on affiche qui a répondu, et en combien de temps.
     Les lignes d'essai sont effacées à la fin. */
  function onDev() { var id = "", nom = ""; try { id = String(EPSD.devId() || ""); nom = String(EPSD.devName() || ""); } catch (e) {} if (!id) { try { id = sessionStorage.getItem("eps.obsdev") || ""; if (!id) { id = uid(); sessionStorage.setItem("eps.obsdev", id); } } catch (e) { id = "x"; } } return { id: id, nom: nom || "Tablette " + id.slice(-4) }; }
  function onRepond() { try { if (!window.EPSD || !EPSD.syncOne) return; var me = onDev(), V = ld(KON), did = false;
      Object.keys(V.items).forEach(function (k) { var r = V.items[k]; if (!r || r.del || r.k !== "test" || r.dev === me.id) return; var aid = "a|" + r.id + "|" + me.id; if (V.items[aid] || onRepond.vu[aid]) return; onRepond.vu[aid] = 1;
        if (Math.abs(Date.now() - (+r.t || 0)) > 20 * 60000) return; /* vieil essai resté en mémoire */ put(KON, { id: aid, k: "ack", ref: r.id, dev: me.id, nom: me.nom, mode: isT() ? "enseignant" : "élève", t: Date.now() }); did = true; });
      if (did) onSync(); } catch (e) {} }
  onRepond.vu = {};
  function onTest() { var me = onDev(), cfg = null; try { cfg = JSON.parse(localStorage.getItem("eps.share.v1") || "null"); } catch (e) {}
    var md = bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🧪 Tester la synchronisation</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><div data-tb></div>'), box = md.querySelector("[data-tb]");
    if (!cfg || !/^https?:\/\/\S+\/exec$/.test(String(cfg.url || "").trim()) || !String(cfg.key || "").trim()) { box.innerHTML = '<p data-tres="0">❌ Le partage entre tablettes n\'est pas réglé sur cette tablette (accueil → ⚙ Réglages → partage entre tablettes). Sans lui, rien n\'est envoyé.</p>'; return; }
    if (navigator.onLine === false) { box.innerHTML = '<p data-tres="0">❌ Cette tablette n\'est pas connectée à Internet (wifi).</p>'; return; }
    /* ménage : anciens essais de cette tablette */
    all(KON).forEach(function (r) { if ((r.k === "test" && r.dev === me.id) || (r.k === "ack" && String(r.ref || "").indexOf("t|" + me.id + "|") === 0)) del(KON, r.id); });
    var id = "t|" + me.id + "|" + Date.now().toString(36), t0 = Date.now(), ok1 = 0, fin = false, A = {}, n = 0;
    function draw() { var L = Object.keys(A).map(function (k) { return A[k]; }).sort(function (a, b) { return a.s - b.s; });
      box.innerHTML = '<p style="margin:0 0 10px;color:#4A4F58">Essai fait avec ton script Google et ta connexion, depuis « ' + esc(me.nom) + " » · " + esc(NOM) + ". Laisse la même appli ouverte, écran allumé, sur les autres tablettes : elles répondent toutes seules.</p>" +
        '<p data-t1="' + (ok1 > 0 ? 1 : ok1 < 0 ? 0 : "") + '" style="font-size:17px;margin:0 0 8px">' + (ok1 > 0 ? "✅ Ton script Google a bien reçu l'envoi de cette tablette, en " + ok1 + " s." : ok1 < 0 ? "❌ Le script n'a pas confirmé l'envoi de cette tablette. Vérifie le wifi, puis l'adresse et la clé du partage dans les réglages." : "⏳ Envoi d'une ligne d'essai au script…") + "</p>" +
        (ok1 > 0 ? '<p style="font-size:17px;margin:0 0 6px"><b data-tn>' + L.length + "</b> autre" + (L.length > 1 ? "s" : "") + " tablette" + (L.length > 1 ? "s ont" : " a") + " répondu" + (fin ? "." : " pour l'instant… (jusqu'à 2 minutes)") + "</p>" + (L.length ? '<table data-eps-nosort style="width:100%;border-collapse:collapse">' + L.map(function (a) { return '<tr><td style="padding:8px;border:1px solid #E6E1D6;font-weight:800">✅ ' + esc(a.nom) + '</td><td style="padding:8px;border:1px solid #E6E1D6">' + esc(a.mode || "") + '</td><td style="padding:8px;border:1px solid #E6E1D6;text-align:right">aller-retour en ' + a.s + " s</td></tr>"; }).join("") + "</table>" : "") +
          (fin ? '<p data-tres="' + (L.length ? 1 : 2) + '" style="margin:10px 0 0;font-size:16px">' + (L.length ? "Les observations comptées sur ces tablettes arrivent donc bien jusqu'ici, et tes réglages jusqu'à elles." : "Aucune autre tablette n'a répondu : ouvre la même appli sur une autre tablette (wifi, écran allumé, même partage réglé) et relance l'essai.") + '</p><div class="lc-row" style="margin-top:10px"><button type="button" class="lc-b s p" data-tre>🔁 Refaire l\'essai</button></div>' : "") : "") +
        (ok1 < 0 ? '<div class="lc-row" style="margin-top:10px"><button type="button" class="lc-b s p" data-tre>🔁 Refaire l\'essai</button></div>' : "");
      var re = box.querySelector("[data-tre]"); if (re) re.onclick = function () { clean(); md.remove(); onTest(); }; }
    function clean() { fin = true; clearInterval(iv); try { del(KON, id); Object.keys(A).forEach(function (k) { del(KON, k); }); onSync(); } catch (e) {} }
    function acks() { all(KON).forEach(function (r) { if (r.k === "ack" && r.ref === id && !A[r.id]) A[r.id] = { nom: r.nom || "Tablette", mode: r.mode || "", s: Math.max(1, Math.round((Date.now() - t0) / 1000)) }; }); }
    put(KON, { id: id, k: "test", dev: me.id, nom: me.nom, app: APP, t: Date.now() }); draw();
    var iv = setInterval(function () { if (!document.body.contains(md)) { clean(); return; } if (fin) return; n++;
      EPSD.syncOne(KON).then(function () { if (fin) return; if (!ok1 && !ld(KON).pend[id]) ok1 = Math.max(1, Math.round((Date.now() - t0) / 1000)); if (!ok1 && n >= 10) { ok1 = -1; fin = true; clearInterval(iv); try { del(KON, id); } catch (e) {} } acks(); if (ok1 > 0 && Date.now() - t0 > 120000) { fin = true; clearInterval(iv); try { del(KON, id); Object.keys(A).forEach(function (k) { del(KON, k); }); onSync(); } catch (e) {} } draw(); }, function () {}); }, 3000);
    md.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-bqx]")) clean(); }); }
  function obsMineHtml(cls, who) { var cfg = null; try { cfg = ctCfg(); } catch (e) {} var v0 = (cfg && +cfg.v) || 7, c0 = cfg && cfg.cible != null ? +cfg.cible || 0 : 11, k = ekey(who), D = [], th = "padding:6px 4px;font:800 12px system-ui,sans-serif;text-align:center;border:1px solid #fff", td = "padding:8px 4px;text-align:center;border:1px solid #E6E1D6;font:800 18px system-ui,sans-serif";
    var A = all(KON).filter(function (r) { return r.k === "on" && same(r.cls, cls) && ekey(r.n) === k && Array.isArray(r.c) && Array.isArray(r.l); }).sort(function (a, b) { return (b.t || 0) - (a.t || 0); }); A.forEach(function (r) { if (D.indexOf(r.day) < 0) D.push(r.day); });
    return D.map(function (d) { return '<h3 style="margin:14px 0 6px">' + esc(fr(d)) + "</h3>" + A.filter(function (r) { return r.day === d; }).map(function (r) { var ct = typeof r.ct === "string" && r.adv != null && r.c.length >= 5;
        return '<div data-mine style="background:#fff;border:1px solid #E6E1D6;border-radius:6px;padding:10px 12px;margin:0 0 10px"><p style="margin:0 0 6px;font-weight:800;font-size:17px">' + esc(r.f || "Observation") + (r.by ? ' <span style="font-weight:500;font-size:14px;color:#6A6F78">· observé(e) par ' + esc(r.by) + "</span>" : "") + "</p>" +
          (ct ? '<p style="margin:0 0 6px;font-weight:700">' + (r.c[2] ? "✅ Contrat rempli" : "❌ Contrat non rempli") + "</p>" + ctTab({ sc: +r.c[0] || 0, mn: +r.c[1] || 0, as: +r.as || 0, adv: r.adv, v: +r.zv || v0, cib: r.cib != null ? +r.cib || 0 : c0, ct: "Contrat " + r.ct, pm: (+r.c[0] || 0) === (+r.as || 0) ? null : +r.c[4] || 0 })
            : '<div style="overflow-x:auto"><table data-eps-nosort style="width:100%;border-collapse:collapse"><tr>' + r.l.map(function (t, i) { var c = /^#[0-9a-f]{6}$/i.test((r.col || [])[i] || "") ? r.col[i] : "#14171C"; return '<th style="' + th + ";background:" + c + ";color:" + oInk(c) + '">' + esc(t) + "</th>"; }).join("") + "</tr><tr>" + r.l.map(function (t, i) { return '<td style="' + td + '">' + (Math.round((+r.c[i] || 0) * 100) / 100) + "</td>"; }).join("") + "</tr></table></div>") +
          (r.cs ? '<p style="margin:8px 0 0;padding:8px 10px;background:#FFF8E1;border-left:5px solid #FFB300;font-size:16px">💬 ' + esc(r.cs) + "</p>" : "") + "</div>"; }).join(""); }).join(""); }
  try { if (CTOPP[CODE]) { ctCfg(); ctNoms(); } } catch (e) {} /* déclarés dès le chargement : visibles tout de suite dans ⚙ Réglages */
  function onFiches() { if (ctHas() && !ctCfg.did) { ctCfg.did = 1; ctCfg(); ctNoms(); } /* les réglages du contrat apparaissent dans ⚙ Réglages */ var B = window.EPSBQ, OVR = {}, extra = [], F = [];
    all(KMOD).forEach(function (x) { if (x.k !== "of" || x.app !== APP) return; var id = String(x.id).split("|")[2] || ""; if (/^b\d+$/.test(id)) OVR[id] = x; else extra.push(x); });
    ((B && B.OBSF && B.OBSF[CODE]) || []).forEach(function (f, i) { var id = "b" + i, o = OVR[id]; if (o && o.off) return; var z = oNorm(o || f, id); z.base = 1; z.mod = !!o; F.push(z); });
    var P = []; try { P = window.EPSP ? EPSP.p({ id: "obs_fiches", sec: "Fiches d'observation", label: "📊 Fiches d'observation en plus, forme rapide (« Titre : observable 1 ; observable 2 ; … », une par ligne). Couleurs, disposition et pas : 📚 Bibliothèque → 📊 Observations → ✏️ Fiches et compteurs", type: "list", def: [] }) || [] : []; } catch (e) {}
    P.forEach(function (l, i) { var j = String(l).indexOf(":"); if (j < 1) return; var Lz = l.slice(j + 1).split(";").map(function (x) { return x.trim(); }).filter(Boolean); if (Lz.length) { var z = oNorm({ t: l.slice(0, j).trim(), cons: "Compte à chaque fois que tu vois l'action.", l: Lz }, "p" + i); z.prm = 1; F.push(z); } });
    /* 📈 indicateurs de performance sans compteur correspondant : une fiche de plus, pour que chaque observable listé ait son compteur (29/11/2026) */
    if (!extra.some(function (x) { return /\|ix$/.test(String(x.id)); })) { try { var LL = F.reduce(function (a, f) { return a.concat(f.l); }, []), IX = (function () { var U = indList().slice(), sn = {}; try { lecons().forEach(function (l) { (l.indic || []).forEach(function (t) { U.push(t); }); (l.sits || []).forEach(function (x) { var I = indParse(x.ind); if (I && I.t) U.push(I.t); }); }); } catch (e) {} return U.filter(function (t) { var k = tnorm(t); if (!k || sn[k]) return false; sn[k] = 1; return true; }); })().filter(function (t) { return !/^(temps|score|duree|ressenti|frequence|niveau|charge|ecart|vitesse|gain|moyenne)\b/.test(tnorm(t).replace(/^nombre (de |d )?/, "")) && !LL.some(function (x) { return oBase(t, x) >= 0.75; }); });
      if (IX.length) { var zi = oNorm({ t: "📈 Indicateurs de performance", cons: "Compte à chaque fois que tu vois l'action.", l: IX.slice(0, 12) }, "ix"); zi.base = 1; F.push(zi); } } catch (e) {} }
    extra.sort(function (a, b) { return (a.cr || 0) - (b.cr || 0); }).forEach(function (x) { if (x.off) return; var z = oNorm(x, String(x.id).split("|")[2]); z.own = 1; F.push(z); });
    /* 🎯 Carte des zones de marque (06/12/2026, demande de l'enseignant : « toucher l'endroit du terrain où se passe l'action ») : Volley-ball,
       Badminton, Basket-ball ; fiche à 10 compteurs (9 zones + point perdu / tir raté) remplis en touchant le terrain (znMount), donc rangée,
       synchronisée, relue et imprimée comme toute fiche d'observation. Masquable : paramètre « zones_actif » (0). */
    try { var ZD = ZNDEF[CODE]; if (ZD && +(window.EPSP ? EPSP.p({ id: "zones_actif", sec: "Fiches d'observation", label: "Fiche « 🎯 Carte des zones de marque » (toucher le terrain) : 1 = proposée, 0 = masquée", type: "number", def: 1 }) : 1) !== 0) {
      var zz = oNorm({ t: "Carte des zones de marque", cons: ZD.cons, disp: "grille", zn: 1, obs: ZD.l.map(function (n, i) { return { n: n, c: i < 9 ? ["#2E7D4F", "#2E7D4F", "#2E7D4F", "#1565C0", "#1565C0", "#1565C0", "#6A1B9A", "#6A1B9A", "#6A1B9A"][i] : "#B3261E" }; }) }, "zn"); zz.base = 1; F.push(zz); } } catch (e) {}
    return F; }
  var ZNDEF = {
    vol: { cons: "Touche l'endroit où le ballon tombe chez l'adversaire quand ton camarade marque. Touche « Point perdu » à chaque faute.", net: "bas", l: ["Fond gauche", "Fond centre", "Fond droite", "Milieu gauche", "Milieu centre", "Milieu droite", "Avant gauche", "Avant centre", "Avant droite", "Point perdu (faute)"] },
    bad: { cons: "Touche l'endroit où le volant tombe chez l'adversaire quand ton camarade marque. Touche « Point perdu » à chaque faute.", net: "bas", l: ["Fond gauche", "Fond centre", "Fond droite", "Milieu gauche", "Milieu centre", "Milieu droite", "Avant gauche", "Avant centre", "Avant droite", "Point perdu (faute)"] },
    bk: { cons: "Touche l'endroit d'où ton camarade tire quand il marque. Touche « Tir raté » quand le tir ne rentre pas.", net: "haut", l: ["Près du panier gauche", "Sous le panier", "Près du panier droite", "Mi-distance gauche", "Mi-distance face", "Mi-distance droite", "Loin à gauche", "Loin face", "Loin à droite", "Tir raté"] } };
  /* la fiche zones à l'écran : un terrain par élève observé (moitié adverse, filet en bas ; en basket, panier en haut), 3 × 3 zones ; un appui = + 1 dans la zone
     (même compteur, même ↩ Annuler, même enregistrement que les cases), point posé là où le doigt a touché, zones colorées selon le nombre de points */
  function znMount(o, f, T, SH) { var ZD = ZNDEF[CODE] || ZNDEF.vol, ST2 = znMount.S = znMount.S || {}; o.querySelectorAll("[data-disp]").forEach(function (b) { var g = b.parentNode; if (g) g.style.display = "none"; });
    SH.forEach(function (k) { var hv = o.querySelector('[data-half="' + k + '"]'); if (!hv) return; var t = T[k], D = ST2[t.n] = ST2[t.n] || []; if (!t.c.some(function (x) { return x > 0; })) D.length = 0;
      [].forEach.call(hv.querySelectorAll("[data-otile]"), function (x) { x.style.display = "none"; }); var g0 = hv.querySelector("[data-ogrid]"); if (g0) g0.style.display = "none";
      var ar = CODE === "bad" ? "1/1.05" : CODE === "bk" ? "15/14" : "1/1", cell = function (i) { return '<button type="button" data-zi="' + i + '" style="position:relative;border:0;border-right:1.5px dashed rgba(20,23,28,.35);border-bottom:1.5px dashed rgba(20,23,28,.35);background:transparent;cursor:pointer;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 12px system-ui,sans-serif;color:#14171C;touch-action:manipulation"><small style="opacity:.75">' + esc(ZD.l[i]) + '</small><b data-zc style="font:900 26px system-ui,sans-serif"></b></button>'; };
      var w = document.createElement("div"); w.setAttribute("data-zn", k); w.setAttribute("data-eps-round", "");
      w.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;justify-content:center"><div>' + (ZD.net === "haut" ? '<div style="height:10px;width:40%;margin:0 auto;background:#14171C;border-radius:0 0 6px 6px" aria-hidden="true"></div>' : "") +
        '<div data-zg style="position:relative;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);width:300px;height:300px;margin:0 auto;background:#EAF2F8;border:3px solid #14171C;border-radius:3px;overflow:hidden">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(cell).join("") + '<div data-zd style="position:absolute;inset:0;pointer-events:none"></div></div>' +
        (ZD.net === "bas" ? '<div data-znet style="width:300px;margin:0 auto;height:8px;box-sizing:border-box;background:repeating-linear-gradient(90deg,#14171C 0 8px,#fff 8px 12px);border:1.5px solid #14171C" aria-label="filet"></div><div style="text-align:center;font:700 12px system-ui;color:#4A4F58">filet</div>' : "") +
        '</div><div><button type="button" data-zko style="min-height:56px;padding:0 24px;border:2px solid #B3261E;border-radius:6px;background:#fff;color:#B3261E;font:800 17px system-ui,sans-serif;cursor:pointer">❌ ' + esc(ZD.l[9]) + ' · <span data-zk></span></button></div></div>';
      if (g0 && g0.parentNode) g0.parentNode.insertBefore(w, g0); else hv.appendChild(w);
      var draw = function () { var mx = Math.max(1, Math.max.apply(null, t.c.slice(0, 9)));
        [].forEach.call(w.querySelectorAll("[data-zi]"), function (b) { var i = +b.dataset.zi, v = t.c[i] || 0; b.querySelector("[data-zc]").textContent = v || ""; b.style.background = v ? "rgba(30,132,73," + (0.12 + 0.5 * v / mx).toFixed(2) + ")" : "transparent"; });
        w.querySelector("[data-zk]").textContent = t.c[9] || 0;
        w.querySelector("[data-zd]").innerHTML = D.slice(-60).map(function (p) { return '<span style="position:absolute;left:' + p.x + "%;top:" + p.y + '%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#14171C;border:2px solid #fff" data-eps-round></span>'; }).join(""); };
      w.querySelector("[data-zg]").addEventListener("click", function (e) { var b = e.target.closest("[data-zi]"); if (!b) return; var i = +b.dataset.zi, pl = hv.querySelector('[data-plus="' + i + '"]'); if (!pl) return; var r = w.querySelector("[data-zg]").getBoundingClientRect();
        D.push({ x: Math.round(1000 * (e.clientX - r.left) / r.width) / 10, y: Math.round(1000 * (e.clientY - r.top) / r.height) / 10, i: i }); (znMount.G = znMount.G || []).push(t.n); pl.click(); draw(); });
      w.querySelector("[data-zko]").onclick = function () { var pl = hv.querySelector('[data-plus="9"]'); if (pl) { (znMount.G = znMount.G || []).push(""); pl.click(); draw(); } };
      /* le terrain tient entre le haut de la fenêtre et la barre du bas (jamais sous « Valider ») */
      var fit = function () { var g = w.querySelector("[data-zg]"); if (!g || !g.isConnected) { removeEventListener("resize", fit); return; } var bar = o.querySelector("[data-obar]"), bt = bar ? bar.getBoundingClientRect().top : innerHeight, top = g.getBoundingClientRect().top, rr = CODE === "bad" ? 1.05 : CODE === "bk" ? 14 / 15 : 1,
          hw = hv.getBoundingClientRect().width, side = hw >= 520, avH = Math.max(180, bt - top - (ZD.net === "bas" ? 40 : 16) - (side ? 0 : 80)), avW = Math.max(180, Math.min(620, hw - (side ? 250 : 4))), wd = Math.min(avW, avH / rr); g.style.width = Math.round(wd) + "px"; g.style.height = Math.round(wd * rr) + "px";
        [].forEach.call(w.querySelectorAll("[data-znet]"), function (x) { x.style.width = Math.round(wd) + "px"; }); };
      fit(); requestAnimationFrame(fit); addEventListener("resize", fit);
      w._draw = draw; draw(); });
    var ub = o.querySelector("[data-undo]"); if (ub) ub.addEventListener("click", function () { var n = (znMount.G || []).pop(); if (n && ST2[n]) ST2[n].pop(); [].forEach.call(o.querySelectorAll("[data-zn]"), function (w) { if (w._draw) w._draw(); }); }); }
  function obsCards(f, cls, N, nk) { return N.map(function (n) { return '<div class="ob"><h1>' + esc(NOM) + " · " + esc(f.t) + '</h1><div class="i">Classe : <b>' + esc(cls) + "</b> Date : <b></b> J'observe : <b>" + esc(n) + '</b> Observateur : <b></b></div><p class="m" style="margin:4px 0">' + esc(f.cons) + "</p><table>" + f.l.map(function (t) { var b = ""; for (var i = 0; i < nk; i++) b += '<td class="bx"></td>'; return '<tr><td style="width:34%;font-weight:700">' + esc(t) + "</td>" + b + '<td style="width:12mm;font-size:9pt;color:#6A6F78">total</td></tr>'; }).join("") + '</table><p style="margin:8px 0 0"><b>Mon conseil :</b></p><div style="border-bottom:1px solid #6A6F78;height:9mm"></div><div style="border-bottom:1px solid #6A6F78;height:9mm"></div></div>'; }); }
  function obsSheets() { bqLoad().then(function () { var F = onFiches(), C = classes(), c0 = (cur() && cur().nom) || "";
      bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🖨 Fiches d\'observation papier · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><p class="lc-mut">Pour les jours sans tablette. Les noms ne sont imprimés que si tu choisis une classe ; rien n\'est envoyé. Tes propres fiches : 📊 Observations des élèves → ✏️ Fiches et compteurs.</p>' +
        '<label class="lc-f"><span>Fiche</span><select class="lc-sel" data-of style="width:100%">' + F.map(function (f, i) { return '<option value="' + i + '">👤 ' + esc(f.t) + "</option>"; }).join("") + '<option value="cls">👥 Fiche de classe : élèves × indicateurs de performance</option></select></label>' +
        '<label class="lc-f"><span>Classe</span><select class="lc-sel" data-oc style="width:100%"><option value="">— sans noms —</option>' + C.map(function (c) { return "<option" + (same(c, c0) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select></label>" +
        '<label style="display:flex;gap:10px;align-items:center;font-weight:700;margin:8px 0"><input type="checkbox" data-on style="width:22px;height:22px">Une fiche par élève, avec son nom (fiches individuelles)</label>' +
        '<label class="lc-f"><span>Nombre de cases par ligne</span><input class="lc-sel" data-ok inputmode="numeric" value="12" style="width:100px"></label>' +
        '<div class="lc-row"><button type="button" class="lc-b p" data-op>🖨 Aperçu et impression</button></div>',
        function (md) { md.querySelector("[data-op]").onclick = function () { var v = md.querySelector("[data-of]").value, cls = md.querySelector("[data-oc]").value, per = md.querySelector("[data-on]").checked, nk = Math.max(4, Math.min(20, parseInt(md.querySelector("[data-ok]").value, 10) || 12)), N = cls ? (roster(cls) || []).filter(Boolean) : [], html;
          if (v === "cls") { var I = indList().slice(0, 6), rows = N.length ? N : new Array(30).fill("");
            html = '<div class="oc"><h1>' + esc(NOM) + " · Fiche d'observation de classe</h1><div class=\"i\">Classe : <b>" + esc(cls) + "</b> Date : <b></b> Leçon : <b></b></div><table><tr><th style=\"width:26%\">Élève</th>" + I.map(function (t) { return "<th>" + esc(t) + "</th>"; }).join("") + "<th>Remarque</th></tr>" + rows.map(function (n) { return '<tr><td style="height:7.2mm">' + esc(n) + "</td>" + I.map(function () { return "<td></td>"; }).join("") + "<td></td></tr>"; }).join("") + "</table></div>"; }
          else { var f = F[+v]; if (!f) return; html = pairs(obsCards(f, cls, per && N.length ? N : ["", ""], nk)); }
          md.remove(); printDoc(printPage(html, v === "cls"), "Fiche d'observation · " + NOM); }; }); }); }
  /* 📊 fiches d'observation numériques : l'élève choisit la fiche et qui il observe (plusieurs élèves possibles, un onglet chacun, chacun sa fiche) ;
     magasin eps.obsnum.<appli>.v1 (« on.<appli>| », synchronisé) : {id: classe|jour|observé|session, k:"on", cls, day, n, by, f, l[], col[], c[], cs: conseil, t} */
  var KON = "eps.obsnum." + APP + ".v1";
  var ODISP = [["grille", "▦ Grille"], ["liste", "☰ Liste"], ["duo", "◫ Duo"]];
  /* un compteur à l'écran : toute la case = + (pas du compteur). 07/12/2026 (demande de l'enseignant : « pas beau, aligne-le sur la ligne directrice ») : case blanche à angles droits, liseré et grand + à la couleur du compteur (--oc), − gris carré, nom centré en grand ; avant : Touches arrondies, texte centré qui grandit avec la case (unités cq, repli en px) :
     demande de l'enseignant, 29/11/2026 ; data-eps-round les garde rondes malgré le style « emboîté ». Les tailles sont dans css() (.omc-t…), la mise en page dans oFit */
  function oTile(o, i, v, disp, bt) { var ink = oInk(o.c), ok = o.cible && v >= o.cible, L = disp === "liste";
    if (bt && bt.length) { var bg = o.cible ? '<span class="omc-ok" data-ok="' + i + '" style="' + (ok ? "" : "visibility:hidden") + '"><span class="omc-oki">✓ <span class="omc-okw">objectif </span>' + o.cible + "</span></span>" : "";
      return '<div class="omc-t omc-x' + (L ? " l" : "") + '" data-otile data-eps-round style="--oc:' + o.c + ";--oi:" + ink + ";--n:" + bt.length + ";--h:" + Math.ceil(bt.length / 2) + '"><div class="omc-p"><span class="omc-c"><span class="omc-n">' + esc(o.n) + '</span><span class="omc-v" data-cnt="' + i + '">' + v + "</span>" + bg + '</span></div><div class="omc-bb">' +
        bt.map(function (d) { return '<button type="button" class="omc-s' + (d < 0 ? " m" : "") + '" data-st="' + i + '" data-d="' + d + '" data-eps-round aria-label="' + esc(o.n) + " : " + oStepTxt(d) + '">' + oStepTxt(d) + "</button>"; }).join("") + "</div></div>"; }
    var badge = o.cible ? '<span class="omc-ok" data-ok="' + i + '" style="' + (ok ? "" : "visibility:hidden") + '"><span class="omc-oki">✓ <span class="omc-okw">objectif </span>' + o.cible + "</span></span>" : "";
    var minus = '<button type="button" class="omc-b" data-minus="' + i + '" aria-label="Retirer : ' + esc(o.n) + '">−</button>', plus = '<span class="omc-b" aria-hidden="true">+</span>';
    return '<div class="omc-t' + (L ? " l" : "") + '" data-otile data-eps-round style="--oc:' + o.c + ";--oi:" + ink + '">' + (L ? minus : "") + '<button type="button" class="omc-p" data-plus="' + i + '"><span class="omc-c"><span class="omc-n">' + esc(o.n) + '</span><span class="omc-v" data-cnt="' + i + '">' + v + "</span>" + (L ? badge : "") + "</span>" + (L ? plus : "") + "</button>" + (L ? "" : minus + plus + badge) + "</div>"; }
  /* tout tient sur une page (tablette) : les cases se partagent la hauteur libre, la dernière ligne s'élargit ; si elles deviendraient trop petites, on garde une taille confortable et la page défile.
     Deux élèves observés : deux moitiés côte à côte (l'une sous l'autre sur un écran étroit), chacune remplie de la même façon */
  function oFit(o) { var sp = o.querySelector("[data-osplit]"); if (!sp) return; var HV = [].slice.call(sp.querySelectorAll("[data-half]")), bar = o.querySelector("[data-obar]"), gap = 10, bh = bar ? bar.offsetHeight : 72; if (!HV.length) return;
    sp.parentNode.style.paddingBottom = (bh + 10) + "px"; sp.parentNode.style.maxWidth = HV.length > 1 ? "none" : ""; var cote = HV.length < 2 || sp.clientWidth >= 640; sp.style.flexDirection = cote ? "row" : "column";
    var tot = o.clientHeight - (sp.getBoundingClientRect().top - o.getBoundingClientRect().top + o.scrollTop) - bh - 10, hh = cote ? tot : (tot - 12 * (HV.length - 1)) / HV.length;
    HV.forEach(function (hv) { var g = hv.querySelector("[data-ogrid]"); if (!g) return; var T = [].slice.call(g.querySelectorAll("[data-otile]")), n = T.length, d = g.getAttribute("data-ogrid"); if (!n) return;
      var W = g.clientWidth, H = hh - (g.getBoundingClientRect().top - hv.getBoundingClientRect().top), bx = !!g.querySelector(".omc-x"), min = d === "liste" ? (bx ? 96 : 60) : (bx ? 190 : 130), mw = bx ? 190 : 130, c = 0, k, r, w, h, sc, best = -1;
      if (d === "liste" || d === "duo") { k = d === "duo" ? Math.min(2, n) : 1; r = Math.ceil(n / k); if ((H - (r - 1) * gap) / r >= min) c = k; }
      else for (k = 1; k <= n; k++) { r = Math.ceil(n / k); w = (W - (k - 1) * gap) / k; h = (H - (r - 1) * gap) / r; sc = Math.min(w, h * 1.25); if (w >= mw && h >= min && sc > best) { best = sc; c = k; } }
      var fit = c > 0; if (!fit) c = d === "liste" ? 1 : d === "duo" ? Math.min(2, n) : Math.max(1, Math.min(n, Math.floor((W + gap) / ((bx ? 220 : 160) + gap))));
      var frag = document.createDocumentFragment(); for (r = 0; r * c < n; r++) { var row = document.createElement("div"); row.style.cssText = "display:flex;gap:" + gap + "px;flex:1 1 0;min-height:" + (fit ? 0 : d === "liste" ? (bx ? 110 : 84) : (bx ? 220 : 170)) + "px"; T.slice(r * c, r * c + c).forEach(function (x) { row.appendChild(x); }); frag.appendChild(row); }
      g.innerHTML = ""; g.style.cssText = "display:flex;flex-direction:column;gap:" + gap + "px" + (fit ? ";height:" + Math.floor(H) + "px" : ""); g.appendChild(frag); T.forEach(oTxt); }); }
  /* le nom et le nombre ne sont jamais coupés : s'ils dépassent (nom sur deux lignes, nombre à trois chiffres), on les réduit juste ce qu'il faut */
  function oTxt(x) { var c = x.querySelector(".omc-c"), p = x.querySelector(".omc-p"); if (!c || !p) return; c.style.zoom = ""; var cs = getComputedStyle(p), ah = p.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), z = Math.min(1, ah / (c.offsetHeight || 1), c.clientWidth / (c.scrollWidth || 1)); if (z < 1 && z > 0) c.style.zoom = Math.max(.4, Math.floor(z * 100) / 100); }
  function onOpen(a) { a = a || {}; css(); bqLoad().then(function () { var F = onFiches(), ST = { scons: String(a.cons || ""), cls: a.cls || (cur() && cur().nom) || ((jget("eps.gate.last." + APP, null) || {}).nom) || "", f: null, T: [], G: [], k: 0, k2: -1, two: 0, disp: "", ctm: "" }, tm = 0, CT = null;
      try { CT = ctCfg(); if (!CT || !Array.isArray(CT.contrats) || !CT.contrats.length) CT = null; else { CT.v = +CT.v || 7; CT.cible = CT.cible == null ? 11 : Math.max(0, +CT.cible || 0); CT.t = CT.t || "Gagner avec la manière"; } } catch (e) { CT = null; }
      var o = document.getElementById("lc-on"); if (o) o.remove(); o = document.createElement("div"); o.id = "lc-on"; o.setAttribute("role", "dialog"); o.style.cssText = "position:fixed;inset:0;z-index:2147481600;background:#F5F3EE;overflow:auto;font-family:system-ui,sans-serif;color:#14171C"; document.body.appendChild(o);
      function saveOne(t) { if (!t || !t.id || !(t.c.some(function (x) { return x > 0; }) || t.cs)) return; if (window.EPS_VUE_ELEVE && !same(ST.cls, "DÉMO (fictive)")) return; var by = []; try { by = whoGet(ST.cls) || []; } catch (e) {}
        if (ST.f.ct) { var r = ctRes(ST.T.indexOf(t)); /* contrat : une ligne par match, que l'enseignant additionne (points de match, contrats remplis…) */
          put(KON, { id: t.id, k: "on", cls: ST.cls, day: today(), n: t.n, by: by.join(", "), f: ST.f.t, l: ["Points marqués", "Points de contrat", "Contrats remplis (zone verte)", "Matchs gagnés", "Points de match"], col: ["#1565C0", "#2E7D32", "#00838F", "#6A1B9A", "#14171C"], c: [r.sc, r.mn, r.g ? 1 : 0, r.won ? 1 : 0, r.pm || 0], ct: t.ct ? "n°" + t.ct.n + " : " + t.ct.nom : "", adv: r.adv, as: r.as, zv: r.v, cib: CT.cible, cs: t.cs || "", t: Date.now() }); return; }
        put(KON, { id: t.id, k: "on", cls: ST.cls, day: today(), n: t.n, by: by.join(", "), f: ST.f.t, l: ST.f.l.slice(), col: ST.f.obs.map(function (x) { return x.c; }), c: t.c.slice(), cs: t.cs || "", t: Date.now() }); }
      function save() { clearTimeout(tm); ST.T.forEach(function (t) { if (t.dirty) { saveOne(t); t.dirty = 0; } }); }
      function shut() { save(); onSync(); o.remove(); }
      var hb = "height:44px;padding:0 14px;border:1.5px solid #3A3F47;background:none;color:#D5D8DE;font:700 15px system-ui,sans-serif;border-radius:6px;cursor:pointer";
      if (!o._ocons) { o._ocons = 1; o.addEventListener("click", function (e) { var c = e.target.closest && e.target.closest("[data-ocons]"); if (!c) return; var t = c.querySelector("[data-oconst]"); if (t) t.style.webkitLineClamp = t.style.webkitLineClamp === "unset" ? "3" : "unset"; }); }
      function frame(title, inner, back) { o.innerHTML = '<div style="position:sticky;top:0;z-index:2;display:flex;gap:8px;align-items:center;background:#14171C;color:#fff;padding:10px 14px;box-shadow:inset 0 -4px 0 ' + COL + '">' + (back ? '<button type="button" data-ob style="' + hb + '">← Retour</button>' : "") + '<b style="flex:1;font-size:18px">📊 ' + esc(title) + '</b><button type="button" data-ox style="' + hb + '">✕ Fermer</button></div><div style="max-width:1000px;margin:0 auto;padding:14px 14px 120px">' + inner + "</div>";
        o.querySelector("[data-ox]").onclick = shut; var bb = o.querySelector("[data-ob]"); if (bb) bb.onclick = back; }
      var big = "display:block;width:100%;text-align:left;min-height:60px;margin:0 0 8px;padding:10px 16px;border:1.5px solid #E6E1D6;border-radius:6px;background:#fff;font:800 18px system-ui,sans-serif;color:#14171C;cursor:pointer";
      function sCls() { var C = classes().filter(function (c) { return isT() || window.EPS_VUE_ELEVE || !same(c, "DÉMO (fictive)"); }); frame("J'observe · ma classe", "<h2 style=\"margin:0 0 10px\">Quelle est ta classe ?</h2>" + C.map(function (c, i) { return '<button type="button" data-oc="' + i + '" style="' + big + '">' + esc(c) + "</button>"; }).join(""));
        [].forEach.call(o.querySelectorAll("[data-oc]"), function (b) { b.onclick = function () { ST.cls = C[+b.dataset.oc]; sFiche(); }; }); }
      /* 👀 « Mes observations reçues » : l'élève touche son nom (ceux de la tablette d'abord) et voit ses fiches remplies et les conseils */
      function sMe(who) { var R0 = [], N0 = [], prof = isT(); try { R0 = whoList(ST.cls); } catch (e) { R0 = roster(ST.cls) || []; } try { N0 = (whoGet(ST.cls) || []).filter(function (n) { return R0.some(function (x) { return ekey(x) === ekey(n); }); }); } catch (e) {}
        /* seuls les élèves de la tablette (« 👥 Qui utilise cette tablette ? ») voient leurs observations ; l'enseignant, lui, voit tous les élèves (demande du 29/11/2026) */
        var mine = function (n) { return N0.some(function (x) { return ekey(x) === ekey(n); }); };
        if (who && !prof && !mine(who)) who = "";
        if (!who && !prof && N0.length === 1) who = N0[0];
        if (!who) { var L = prof ? R0 : N0, N = [];
          frame("Mes observations · " + ST.cls, L.length ? "<h2 style=\"margin:0 0 10px\">" + (prof ? "Quel élève ?" : "Qui es-tu ?") + '</h2><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px">' + L.map(function (n) { var i = N.push(n) - 1; return '<button type="button" data-mn="' + i + '" style="' + big + ';margin:0">' + esc(n) + "</button>"; }).join("") + "</div>" + (prof ? "" : '<p data-menote style="margin:14px 0 0;color:#4A4F58;font-size:15px">Tu ne vois que les élèves de cette tablette.</p>')
            : '<h2 style="margin:0 0 10px">Qui utilise cette tablette ?</h2><p data-menone style="font-size:17px;line-height:1.45">Pour voir tes observations, indique d\'abord qui utilise cette tablette : dans la leçon du jour, touche ton nom sous « 👥 Qui utilise cette tablette ? », puis reviens ici.</p>', sFiche);
          [].forEach.call(o.querySelectorAll("[data-mn]"), function (b) { b.onclick = function () { sMe(N[+b.dataset.mn]); }; }); return; }
        var sg0 = onSig(); if (!sMe.pull) { sMe.pull = 1; onSync(function () { sMe.pull = 0; if (onSig() !== sg0 && o.querySelector("[data-mewho]") && document.body.contains(o)) { sMe.pull = 1; sMe(who); sMe.pull = 0; } }); }
        var h = obsMineHtml(ST.cls, who); frame("Mes observations · " + who, "<h2 data-mewho style=\"margin:0 0 4px\">" + esc(who) + '</h2><p style="margin:0 0 4px;color:#4A4F58">Ce que tes camarades ont compté en t\'observant, et leurs conseils.</p>' + (h || '<p style="margin-top:14px">Personne ne t\'a encore observé(e) avec les compteurs.</p>'), !prof && N0.length === 1 ? sFiche : function () { sMe(""); }); }
      function pick(f) { ST.tim = null; ST.f = f; ST.T = []; ST.G = []; ST.k = 0; ST.k2 = -1; ST.disp = f.disp; ST.bt = f.sai === "btn" ? (f.bt.length ? f.bt : oPresets()[0].v) : null; sWho(false); }
      function sFiche() { if (!F.length && !CT) { frame("J'observe", "<p>Pas de fiche d'observation pour cette activité.</p>"); return; }
        frame("J'observe · " + ST.cls, "<h2 style=\"margin:0 0 10px\">Quelle fiche ?</h2>" + (CT ? '<button type="button" data-ofc style="' + big + ';box-shadow:inset 10px 0 0 #00B050;padding-left:24px">🟩 ' + esc(CT.t) + ' : contrat<span style="display:block;font:500 14px/1.35 system-ui,sans-serif;color:#4A4F58;margin-top:4px">Un match, deux joueurs (ou deux équipes) sur la même tablette : chacun choisit son contrat, tu comptes ses points avec ou sans la manière, et le tableau dit à la fin si le contrat est rempli.</span></button><button type="button" data-ofj style="' + big + ';min-height:48px;font-size:16px;box-shadow:inset 10px 0 0 #00B050;padding-left:24px">📋 Voir les fiches contrat du jour (tous les matchs comptés)</button>' : "") + F.map(function (f, i) { return '<button type="button" data-of="' + i + '" style="' + big + '">' + esc(f.t) + '<span style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">' + f.obs.map(function (x) { return '<i style="font:700 13px system-ui,sans-serif;font-style:normal;background:' + x.c + ";color:" + oInk(x.c) + ';padding:3px 8px;border-radius:3px">' + esc(x.n) + "</i>"; }).join("") + "</span></button>"; }).join("") + '<button type="button" data-ome style="' + big + ';margin-top:10px;background:#F5F3EE;border-style:dashed">👀 Mes observations reçues<span style="display:block;font:500 14px/1.35 system-ui,sans-serif;color:#4A4F58;margin-top:3px">Ce que mes camarades ont compté en m\'observant, et leurs conseils.</span></button>', a.cls ? null : sCls);
        [].forEach.call(o.querySelectorAll("[data-of]"), function (b) { b.onclick = function () { pick(F[+b.dataset.of]); }; }); var oc = o.querySelector("[data-ofc]"); if (oc) oc.onclick = ctStart; var of2 = o.querySelector("[data-ofj]"); if (of2) of2.onclick = function () { sCtF(sFiche); }; o.querySelector("[data-ome]").onclick = function () { sMe(""); }; }
      /* 🟩 forme de pratique « Gagner avec la manière » (contrat), fournie par l'appli (window.epsContrat : contrats, zone verte, match en n points, barème des points de match) :
         un match, deux joueurs sur la même tablette (ou un seul joueur et le score de l'adversaire) ; chacun choisit son contrat, on compte « point avec la manière » /
         « point sans la manière », le tableau de la fiche contrat se remplit en direct et dit à la fin si le contrat est rempli (zone verte) et les points de match */
      function ctFiche() { var N = ctNoms(), obs = [{ n: N[0], c: "#2E7D32", inc: 1, cible: CT.v }, { n: N[1], c: "#1565C0", inc: 1, cible: 0 }, { n: N[2], c: "#C62828", inc: 1, cible: 0 }];
        return { id: "ct", ct: 1, t: CT.t + " : contrat", cons: "Touche le compteur du joueur à chaque point qu'il marque : avec la manière (son contrat) ou sans.", disp: "grille", obs: obs, l: obs.map(function (x) { return x.n; }), dur: ctDur() }; }
      function ctStart() { ST.tim = null; ST.f = ctFiche(); ST.T = []; ST.G = []; ST.k = 0; ST.k2 = -1; ST.disp = "grille"; ST.two = 1; ST.ctm = ""; sWho(false); }
      function ctRes(k) { var T = ST.T, t = T[k], o2 = T.length > 1 ? T[k ? 0 : 1] : null, v = (t.ct && t.ct.v) || CT.v, sc = t.c[0] + t.c[1], mn = t.c[0], as = o2 ? o2.c[0] + o2.c[1] : t.c[2], g = mn >= v, og = !!(o2 && o2.c[0] >= ((o2.ct && o2.ct.v) || CT.v)),
          P = (CT.pts || []).map(function (x) { return +x[1] || 0; }), won = sc > as, pm = sc === as ? null : won ? (g && !og ? P[0] : P[1]) : g ? P[2] : mn === v - 1 ? P[3] : P[4];
        return { sc: sc, mn: mn, as: as, v: v, g: g, won: won, pm: pm == null || isNaN(pm) ? null : pm, adv: o2 ? o2.n : "Adversaire" }; }
      /* les deux lignes de la fiche contrat, en direct : points marqués (cases noircies), points de contrat (jauge colorée jusqu'à la zone verte) */
      function ctLive(k) { var r = ctRes(k), N = Math.max(CT.cible || r.v + 4, r.sc, r.mn), cell = "flex:1 1 0;min-width:0;height:24px;display:grid;place-items:center;font:800 12px system-ui,sans-serif;border:1px solid #14171C;margin-left:-1px;box-sizing:border-box", a = "", b = "";
        for (var i = 1; i <= N; i++) { a += '<span style="' + cell + (i <= r.sc ? ";background:#14171C;color:#fff" : ";background:#fff;color:#14171C") + '">' + i + "</span>"; b += '<span style="' + cell + ";background:" + ctCol(i, r.v) + ";color:#14171C" + (i <= r.mn ? ";box-shadow:inset 0 0 0 3px #14171C" : ";opacity:.45") + '">' + i + "</span>"; }
        return '<div style="display:flex;margin:0 0 3px 1px" aria-label="Points marqués : ' + r.sc + '">' + a + '</div><div style="display:flex;margin:0 0 8px 1px" aria-label="Points de contrat : ' + r.mn + " sur " + r.v + '">' + b + "</div>"; }
      function sCt() { var T = ST.T, y = o.scrollTop, cnt = T.some(function (t) { return t.c.some(function (v) { return v > 0; }); });
        frame(ST.f.t, '<h2 style="margin:0 0 4px">Quel contrat ?</h2><p style="margin:0 0 12px;color:#4A4F58">🟩 Zone verte à ' + CT.v + " points de contrat · " + (CT.cible ? "match en " + CT.cible + " points" : "match au temps") + '. Chaque joueur (ou chaque équipe) choisit son contrat.</p><div style="display:flex;flex-wrap:wrap;gap:14px">' +
          T.map(function (t, k) { return '<div style="flex:1 1 300px;min-width:0"><div data-eps-round style="display:flex;align-items:center;min-height:42px;margin:0 0 8px;padding:0 18px;border-radius:21px;background:' + (k ? "#14171C" : COL) + ';color:#fff;font:800 18px system-ui,sans-serif">' + esc(t.n) + "</div>" +
            CT.contrats.map(function (c, j) { var on = t.ct && t.ct.id === c.id; return '<button type="button" data-cc="' + k + "|" + j + '" aria-pressed="' + !!on + '" style="' + big + (on ? ";border-color:#00B050;background:#E8F7EE;box-shadow:inset 8px 0 0 #00B050" : "") + '">' + (on ? "✓ " : "") + "n°" + c.n + " · " + esc(c.nom) + (c.txt ? '<span style="display:block;font:500 14px/1.35 system-ui,sans-serif;color:#4A4F58;margin-top:3px">' + esc(c.txt) + "</span>" : "") + "</button>"; }).join("") + "</div>"; }).join("") + "</div>" +
          '<div data-eps-round style="position:fixed;left:0;right:0;bottom:0;z-index:3;display:flex;gap:8px;align-items:center;background:#fff;border-top:1.5px solid #E6E1D6;padding:10px 14px"><span data-cm style="flex:1;font-weight:700;color:#4A4F58"></span><button type="button" data-cgo data-eps-round style="height:52px;padding:0 24px;border:0;border-radius:26px;background:' + COL + ';color:#fff;font:800 17px system-ui,sans-serif;cursor:pointer">' + (cnt ? "▶ Reprendre le match" : "▶ Commencer le match") + "</button></div>", function () { if (cnt && T.every(function (t) { return t.ct; })) sCount(); else sFiche(); });
        o.scrollTop = y;
        [].forEach.call(o.querySelectorAll("[data-cc]"), function (b) { b.onclick = function () { var p = b.dataset.cc.split("|"), t = T[+p[0]], c = CT.contrats[+p[1]]; if (!t || !c) return; t.ct = { id: c.id, n: c.n, nom: c.nom, v: CT.v }; if (cnt) t.dirty = 1; sCt(); }; });
        o.querySelector("[data-cgo]").onclick = function () { var miss = T.filter(function (t) { return !t.ct; }); if (miss.length) { o.querySelector("[data-cm]").textContent = "Choisis un contrat pour " + miss.map(function (t) { return t.n; }).join(" et pour ") + "."; return; } if (T.length > 1) { ST.k = 0; ST.k2 = 1; } sCount(); }; }
      /* ✓ la fiche contrat de chaque joueur (comme la fiche papier) : points marqués, adversaire + score, contrat, points de match ; elle va aussi dans la fiche de l'élève de l'appli (CT.save) */
      function sEndCt() { var f = ST.f, T = ST.T, th = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:800 13px system-ui,sans-serif", td = "border:1.5px solid #333;padding:5px 2px;text-align:center;font:700 13px system-ui,sans-serif;min-width:24px", saved = false;
        try { var rA = ctRes(0), rB = T.length > 1 ? ctRes(1) : null; if (CT.save && rA.sc + rA.as > 0 && T.every(function (t) { return t.ct; }) && !(window.EPS_VUE_ELEVE && !same(ST.cls, "DÉMO (fictive)"))) { var id = CT.save({ cls: ST.cls, id: ST.ctm || "", A: { n: T[0].n, num: T[0].ct.id, v: rA.v, sc: rA.sc, mn: rA.mn }, B: rB ? { n: T[1].n, num: T[1].ct.id, v: rB.v, sc: rB.sc, mn: rB.mn } : { n: "", num: "", v: 0, sc: rA.as, mn: 0 } }); if (id) { ST.ctm = id; saved = true; } } } catch (e) {}
        frame("Fiche contrat remplie", "<h2 style=\"margin:0 0 4px\">" + esc(f.t) + '</h2><p style="margin:0 0 12px;color:#4A4F58">' + esc(ST.cls) + " · " + esc(fr(today())) + '<span data-onsv></span>' + (saved ? " · ajouté à la fiche contrat de chaque joueur" : "") + "</p>" +
          T.map(function (t, k) { var r = ctRes(k);
            return '<div style="background:#fff;border:1px solid #E6E1D6;border-radius:6px;padding:10px 12px;margin:0 0 12px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 6px"><b style="flex:1 1 160px;font-size:19px">' + esc(t.n) + '</b><span data-ctv="' + (r.g ? 1 : 0) + '" style="padding:6px 12px;border-radius:4px;font:800 15px system-ui,sans-serif;color:#fff;background:' + (r.g ? "#1B7A2E" : "#B3261E") + '">' + (r.g ? "✅ Contrat rempli : zone verte atteinte" : "❌ Contrat non rempli") + " (" + r.mn + " / " + r.v + ")</span></div>" +
              ctTab({ sc: r.sc, mn: r.mn, as: r.as, adv: r.adv, v: r.v, cib: CT.cible, ct: "Contrat n°" + t.ct.n + " : " + t.ct.nom, pm: r.pm }) +
              (r.pm == null ? '<p style="margin:6px 0 0;color:#6A6F78;font-size:14px">Égalité : le match n\'est pas terminé, pas encore de points de match.</p>' : "") + "</div>"; }).join("") + ctLegend(CT) +
          '<h3 style="margin:16px 0 6px">Mon conseil</h3>' + T.map(function (t, i) { return '<label style="display:block;margin:0 0 8px;font-weight:700">' + esc(t.n) + '<input data-cs="' + i + '" maxlength="200" value="' + esc(t.cs || "") + '" placeholder="Ce que tu as bien fait… Un conseil pour la prochaine fois…" style="display:block;width:100%;box-sizing:border-box;height:50px;margin-top:4px;border:1.5px solid #E6E1D6;border-radius:6px;padding:0 12px;font:16px system-ui,sans-serif"></label>'; }).join("") +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><button type="button" data-more style="height:52px;padding:0 18px;border:1.5px solid #14171C;border-radius:6px;background:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">＋ Continuer à compter</button><button type="button" data-again style="height:52px;padding:0 18px;border:0;border-radius:6px;background:' + COL + ';color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">🔁 Nouveau match</button><button type="button" data-ctfj style="height:52px;padding:0 18px;border:1.5px solid #14171C;border-radius:6px;background:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">📋 Fiches contrat du jour</button></div>');
        [].forEach.call(o.querySelectorAll("[data-cs]"), function (inp) { inp.oninput = function () { var t = T[+inp.dataset.cs]; t.cs = inp.value.trim(); t.dirty = 1; clearTimeout(tm); tm = setTimeout(save, 1500); }; inp.onchange = save; });
        o.querySelector("[data-more]").onclick = sCount; o.querySelector("[data-again]").onclick = function () { save(); ctStart(); }; o.querySelector("[data-ctfj]").onclick = function () { save(); sCtF(sEndCt); }; }
      /* 📋 les fiches contrat du jour de la classe : tous les matchs comptés de chaque joueur ou équipe, et son total de points de match */
      function sCtF(back) { var sg0 = onSig(); if (!sCtF.pull) { sCtF.pull = 1; onSync(function () { sCtF.pull = 0; if (onSig() !== sg0 && o.querySelector("[data-ctfh]") && document.body.contains(o)) { sCtF.pull = 1; sCtF(back); sCtF.pull = 0; } }); }
        var h = ctFichesHtml(ST.cls, today()); frame("Fiches contrat · " + ST.cls, "<h2 data-ctfh style=\"margin:0 0 4px\">" + esc(CT.t) + ' : fiches contrat</h2><p style="margin:0 0 12px;color:#4A4F58">' + esc(fr(today())) + " · un tableau par match compté.</p>" + (h || "<p>Aucun match compté aujourd'hui dans cette classe.</p>") + ctLegend(CT), back || sFiche); }
      /* qui j'observe : un élève, une équipe. « 👥 Deux élèves en même temps » : on en touche deux, l'écran est partagé en deux (une moitié par élève, chacun sa fiche).
         Les élèves sont rangés par groupe du jour (📡 Leçon en cours) : « Mon groupe » d'abord, puis les autres groupes. « ＋ Observer aussi » ajoute un élève sans quitter les compteurs */
      function mk(n) { n = String(n || "").trim(); if (!n) return -1; var j = -1; ST.T.forEach(function (t, i) { if (ekey(t.n) === ekey(n)) j = i; });
        if (j < 0) { ST.T.push({ n: n, c: ST.f.obs.map(function () { return 0; }), H: [], id: nn(ST.cls) + "|" + today() + "|" + ekey(n) + "|" + uid(), cs: "" }); j = ST.T.length - 1; } return j; }
      function sWho(add) { var R0 = []; try { R0 = whoList(ST.cls); } catch (e) { R0 = roster(ST.cls) || []; } var has = function (n) { return ST.T.some(function (t) { return ekey(t.n) === ekey(n); }); };
        var G = null, me = [], S = [], used = {}, N = []; try { var v = live(ST.cls); G = v && v.grp && Array.isArray(v.grp.g) && v.grp.g.length ? v.grp.g : null; me = (whoGet(ST.cls) || []).map(ekey); } catch (e) {}
        if (G) { var mine = -1; G.forEach(function (g, i) { if (mine < 0 && (g || []).some(function (x) { return me.indexOf(ekey(x)) >= 0; })) mine = i; });
          var sec = function (g, lab) { var L = R0.filter(function (n) { return !used[ekey(n)] && (g || []).some(function (x) { return ekey(x) === ekey(n); }); }); L.forEach(function (n) { used[ekey(n)] = 1; }); if (L.length) S.push([lab, L]); };
          if (mine >= 0) sec(G[mine], "Mon groupe"); G.forEach(function (g, i) { if (i !== mine) sec(g, "Groupe " + (i + 1)); });
          var rest = R0.filter(function (n) { return !used[ekey(n)]; }); if (rest.length) S.push([S.length ? "Autres élèves" : "", rest]); }
        else S.push(["", R0]);
        var two = !add && ST.two, sg = "min-height:48px;padding:0 16px;border:1.5px solid #14171C;margin-left:-1.5px;background:#fff;font:800 15px system-ui,sans-serif;cursor:pointer";
        frame(ST.f.t, "<h2 style=\"margin:0 0 10px\">" + (ST.f.ct ? (ST.T.length ? "Et son adversaire ?" : "Qui joue ?") : add ? "Qui observes-tu aussi ?" : two && ST.T.length ? "Et le deuxième élève ?" : "Qui observes-tu ?") + "</h2>" +
          (add ? "" : '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px"><span style="display:inline-flex;margin-left:1.5px"><button type="button" data-two="0" aria-pressed="' + !two + '" style="' + sg + ";border-radius:5px 0 0 5px" + (two ? "" : ";background:#14171C;color:#fff") + '">' + (ST.f.ct ? "👤 Un joueur (et le score de l'adversaire)" : "👤 Un élève") + '</button><button type="button" data-two="1" aria-pressed="' + !!two + '" style="' + sg + ";border-radius:0 5px 5px 0" + (two ? ";background:#14171C;color:#fff" : "") + '">' + (ST.f.ct ? "👥 Les deux joueurs du match" : "👥 Deux élèves en même temps") + "</button></span>" + (two ? '<span style="flex:1 1 220px;color:#4A4F58;font-size:14px">Touche les deux élèves : l\'écran est partagé en deux, une moitié et une fiche pour chacun.</span>' : "") + "</div>") +
          S.map(function (s) { return (s[0] ? '<p style="margin:12px 0 6px;font-weight:800">' + esc(s[0]) + "</p>" : "") + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px">' + s[1].map(function (n) { var i = N.push(n) - 1; return '<button type="button" data-on="' + i + '"' + (has(n) ? " disabled" : "") + ' style="' + big + ";margin:0" + (has(n) ? ";opacity:.45" : "") + '">' + esc(n) + (has(n) ? " ✓" : "") + "</button>"; }).join("") + "</div>"; }).join("") +
          '<p style="margin:16px 0 6px;font-weight:700">ou une équipe, un groupe :</p><div style="display:flex;gap:8px"><input data-oe maxlength="40" placeholder="Nom de l\'équipe ou du groupe" style="flex:1;height:52px;border:1.5px solid #E6E1D6;border-radius:6px;padding:0 12px;font:16px system-ui,sans-serif"><button type="button" data-oeok style="height:52px;padding:0 18px;border:0;border-radius:6px;background:' + COL + ';color:#fff;font:800 16px system-ui,sans-serif">OK</button></div>', add ? sCount : sFiche);
        var aft = function () { if (ST.f.ct) sCt(); else sCount(); };
        var go = function (n) { if (ST.f.ct && ST.T.length >= 2 && !has(n)) return; var j = mk(n); if (j < 0) return;
          if (add) { if (ST.k2 >= 0 || ST.T.length === 2) { if (j !== ST.k) ST.k2 = j; } else ST.k = j; aft(); }
          else if (ST.two) { if (ST.T.length < 2) { ST.k = j; ST.k2 = -1; sWho(false); } else { ST.k = 0; ST.k2 = j || 1; aft(); } }
          else { ST.k = j; ST.k2 = -1; aft(); } };
        [].forEach.call(o.querySelectorAll("[data-two]"), function (b) { b.onclick = function () { ST.two = +b.dataset.two; if (!ST.two && ST.T.length) { ST.k = 0; ST.k2 = -1; aft(); } else sWho(false); }; });
        [].forEach.call(o.querySelectorAll("[data-on]"), function (b) { b.onclick = function () { go(N[+b.dataset.on]); }; }); o.querySelector("[data-oeok]").onclick = function () { go(o.querySelector("[data-oe]").value); }; }
      /* les compteurs : un élève à l'écran, ou deux côte à côte (ST.k et ST.k2), chacun avec ses compteurs et sa fiche */
      function sCount() { var f = ST.f, d = ST.disp, T = ST.T, bt = f.ct ? null : ST.bt, PR = f.ct ? [] : oPresets(); ST.G = ST.G || [];
        /* ± mode de saisie à l'écran : appui sur la case, ou un des jeux de boutons (ceux des paramètres, et celui de la fiche s'il est différent) */
        /* la barre de mode n'apparaît que sur une fiche réglée en mode boutons (demande de l'enseignant, 29/11/2026 : le « + / − » reste le mode habituel) */
        var SAI = f.ct || f.sai !== "btn" ? [] : [{ k: "", lab: "＋ Appui", v: null }].concat(PR.map(function (x, i) { return { k: "p" + i, lab: oSaiLab(x.v), tit: x.nom, v: x.v }; }));
        if (SAI.length && f.bt.length && !PR.some(function (x) { return x.v.join() === f.bt.join(); })) SAI.push({ k: "f", lab: oSaiLab(f.bt), tit: "Boutons de la fiche", v: f.bt });
        var saiK = !bt ? "" : (SAI.filter(function (x) { return x.v && x.v.join() === bt.join(); })[0] || {}).k; if (f.ct) { if (T.some(function (t) { return !t.ct; })) return sCt(); ST.k = 0; ST.k2 = T.length > 1 ? 1 : -1; } if (!T[ST.k]) ST.k = 0; if (ST.k2 === ST.k || !T[ST.k2]) ST.k2 = -1;
        var SH = ST.k2 >= 0 ? [ST.k, ST.k2] : [ST.k], split = SH.length > 1, tot = function (t) { return f.ct ? t.c[0] + t.c[1] : Math.round(t.c.reduce(function (x, y) { return x + y; }, 0) * 100) / 100; },
          totTxt = function () { return f.ct ? (split ? T[0].n + "  " + tot(T[0]) + " – " + tot(T[1]) + "  " + T[1].n : T[0].n + "  " + tot(T[0]) + " – " + T[0].c[2] + "  adversaire") : split ? SH.map(function (k) { return T[k].n + " · " + tot(T[k]); }).join("   |   ") : T[ST.k].n + " · " + tot(T[ST.k]) + (bt ? "" : " action(s)"); },
          finTxt = function () { return ST.tim && ST.tim.done ? "🏁 Temps écoulé · Valider" : f.ct && SH.some(function (k) { var r = ctRes(k); return CT.cible && Math.max(r.sc, r.as) >= CT.cible && r.sc !== r.as; }) ? "🏁 Match terminé · Valider" : "✓ Valider"; },
          seg = "min-height:44px;padding:0 12px;border:1.5px solid #14171C;margin-left:-1.5px;background:#fff;font:800 14px system-ui,sans-serif;cursor:pointer";
        /* 📌 consigne visible pendant toute l'observation (06/12/2026, demande de l'enseignant ; principe d'ObservEPS) : la consigne de la fiche était déjà
           écrite au-dessus des compteurs ; on y ajoute celle de la situation quand la fiche est ouverte depuis une situation (trois lignes, un appui pour tout lire). */
        var CONS = [ST.scons ? ["Consigne de la situation", ST.scons] : null].filter(Boolean), /* la consigne de la fiche est déjà écrite sous les élèves observés */
          CB = CONS.length ? '<div data-ocons role="note" style="display:flex;gap:10px;align-items:flex-start;background:#FFF8D6;border:1.5px solid #E0A23C;border-radius:4px;padding:8px 12px;margin:0 0 10px;font:600 16px/1.35 system-ui,sans-serif;cursor:pointer"><span aria-hidden="true">📌</span><div data-oconst style="flex:1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">' + CONS.map(function (x) { return "<div><b>" + x[0] + " :</b> " + esc(x[1]) + "</div>"; }).join("") + "</div></div>" : "";
        frame(f.t, CB + '<div data-eps-round style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px">' + T.map(function (x, i) { var on = SH.indexOf(i) >= 0; return '<button type="button" data-tab="' + i + '" data-eps-round aria-pressed="' + on + '" style="min-height:48px;padding:0 18px;border:2px solid ' + COL + ";border-radius:24px;font:800 16px system-ui,sans-serif;cursor:pointer;background:" + (on ? COL : "#fff") + ";color:" + (on ? "#fff" : COL) + '">' + esc(x.n) + ' <small style="font-weight:700;opacity:.85">· ' + tot(x) + "</small></button>"; }).join("") + '<button type="button" data-addw data-eps-round style="min-height:48px;padding:0 18px;border:2px dashed #6A6F78;border-radius:24px;background:#fff;font:800 15px system-ui,sans-serif;color:#14171C;cursor:pointer">' + (f.ct ? "＋ Ajouter l'adversaire (écran partagé)" : T.length === 1 ? "＋ Observer un 2e élève (écran partagé)" : "＋ Observer aussi…") + "</button></div>" +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px"><span style="display:inline-flex;margin-left:1.5px">' + ODISP.map(function (x, i) { return '<button type="button" data-disp="' + x[0] + '" aria-pressed="' + (d === x[0]) + '" style="' + seg + (d === x[0] ? ";background:#14171C;color:#fff" : "") + (i === 0 ? ";border-radius:5px 0 0 5px" : i === 2 ? ";border-radius:0 5px 5px 0" : "") + '">' + x[1] + "</button>"; }).join("") + "</span>" +
          (SAI.length ? '<span role="group" aria-label="Mode de saisie" style="display:inline-flex;margin-left:1.5px">' + SAI.map(function (x, i) { return '<button type="button" data-sai="' + x.k + '" title="' + esc(x.tit || "Toucher la case ajoute le pas du compteur") + '" aria-pressed="' + (saiK === x.k) + '" style="' + seg + (saiK === x.k ? ";background:#14171C;color:#fff" : "") + (SAI.length === 1 ? ";border-radius:5px" : i === 0 ? ";border-radius:5px 0 0 5px" : i === SAI.length - 1 ? ";border-radius:0 5px 5px 0" : "") + '">' + esc(x.lab) + "</button>"; }).join("") + "</span>" : "") +
          (f.ct ? '<button type="button" data-ctc style="' + seg + ';margin:0;border-radius:5px">🟩 Contrats</button>' : "") + (T.length > 1 && !f.ct ? '<button type="button" data-split aria-pressed="' + split + '" style="' + seg + ";margin:0;border-radius:5px" + (split ? ";background:#14171C;color:#fff" : "") + '">◧ Deux côte à côte</button>' : "") +
          (f.dur ? '<span style="display:inline-flex;margin-left:1.5px"><button type="button" data-tgo aria-label="Lancer ou arrêter le minuteur" style="' + seg + ';border-radius:5px 0 0 5px;min-width:112px;font-size:17px"></button><button type="button" data-trz aria-label="Remettre le minuteur à zéro" style="' + seg + ';border-radius:0 5px 5px 0;font-size:17px">↺</button></span>' : "") +
          '<span style="flex:1 1 240px;color:#4A4F58;font-size:14px">' + esc(String(f.cons || "").replace(/Coche une case/g, "Touche le compteur").replace(/Coche ou compte/g, "Touche le compteur")) + '</span><button type="button" data-raz style="' + seg + ';margin:0;border-radius:5px">⟲ Remettre à zéro</button></div>' +
          '<div data-osplit style="display:flex;gap:12px">' + SH.map(function (k, s) { var t = T[k]; return '<div data-half="' + k + '" style="flex:1 1 0;min-width:0">' + (split || f.ct ? '<div data-eps-round style="display:flex;align-items:center;gap:8px;min-height:42px;margin:0 0 8px;padding:0 18px;border-radius:21px;background:' + (s ? "#14171C" : COL) + ';color:#fff;font:800 18px system-ui,sans-serif"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(t.n) + (f.ct ? ' <small style="font-weight:600;opacity:.9">· contrat n°' + t.ct.n + " " + esc(t.ct.nom) + "</small>" : "") + '</span><span data-ht style="font-size:22px">' + tot(t) + "</span></div>" : "") + (f.ct ? '<div data-ctl="' + k + '">' + ctLive(k) + "</div>" : "") + '<div data-ogrid="' + d + '">' + f.obs.map(function (x, i) { return f.ct && split && i > 1 ? "" : oTile(x, i, t.c[i], d, bt); }).join("") + "</div></div>"; }).join("") + "</div>" +
          '<div data-obar data-eps-round style="position:fixed;left:0;right:0;bottom:0;z-index:3;display:flex;gap:8px;align-items:center;background:#fff;border-top:1.5px solid #E6E1D6;padding:10px 14px"><button type="button" data-undo data-eps-round style="height:52px;padding:0 20px;border:1.5px solid #14171C;border-radius:26px;background:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">↩ Annuler</button><span data-tot style="flex:1;min-width:0;text-align:center;font-weight:700;color:#4A4F58">' + esc(totTxt()) + '</span><button type="button" data-fin data-eps-round style="height:52px;padding:0 24px;border:0;border-radius:26px;background:' + COL + ';color:#fff;font:800 17px system-ui,sans-serif;cursor:pointer">' + finTxt() + "</button></div>", function () { save(); if (T.length && T.some(function (x) { return x.c.some(function (v) { return v > 0; }); }) && !confirm("Revenir au choix de la fiche ? Les observations déjà comptées sont gardées.")) return; sFiche(); });
        try { var ut0 = document.getElementById("eps-undo"); if (ut0) ut0.style.display = "none"; } catch (e) {} /* un bandeau « Enregistré » encore affiché cacherait une touche */
        oFit(o); window.removeEventListener("resize", ST.rz); ST.rz = function () { if (document.body.contains(o)) oFit(o); else window.removeEventListener("resize", ST.rz); }; window.addEventListener("resize", ST.rz);
        /* ⏱ minuteur de la fiche (option, réglé par l'enseignant) : l'observateur le lance et l'arrête ; il continue pendant qu'on change d'écran ; à la fin, signal sonore et vibration */
        if (f.dur) { if (!ST.tim) ST.tim = { left: Math.round(f.dur * 60000), end: 0, done: 0 }; var TM = ST.tim, tgo = o.querySelector("[data-tgo]"), mmss = function (ms) { var x = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(x / 60) + ":" + ("0" + x % 60).slice(-2); },
            tdraw = function () { var run = TM.end > 0, left = run ? TM.end - Date.now() : TM.left; if (run && left <= 0) { TM.end = 0; TM.left = 0; TM.done = 1; run = false; try { bip(3, "temps"); } catch (e) {} try { if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) {} var fb = o.querySelector("[data-fin]"); if (fb) fb.textContent = finTxt(); }
              tgo.textContent = TM.done ? "⏱ Temps écoulé" : (run ? "⏸ " : "▶ ") + mmss(left); tgo.style.background = TM.done ? "#B3261E" : run ? "#14171C" : "#fff"; tgo.style.color = TM.done || run ? "#fff" : "#14171C"; };
          tgo.onclick = function () { if (TM.done) return; if (TM.end) { TM.left = Math.max(0, TM.end - Date.now()); TM.end = 0; } else TM.end = Date.now() + TM.left; tdraw(); };
          o.querySelector("[data-trz]").onclick = function () { if ((TM.end || TM.done || TM.left < f.dur * 60000) && !confirm("Remettre le minuteur à zéro ?")) return; ST.tim = TM = { left: Math.round(f.dur * 60000), end: 0, done: 0 }; tdraw(); o.querySelector("[data-fin]").textContent = finTxt(); };
          clearInterval(ST.tiv); ST.tiv = setInterval(function () { if (!document.body.contains(tgo)) { clearInterval(ST.tiv); return; } tdraw(); }, 250); tdraw(); }
        var dec = function (t, i) { t.c[i] = Math.max(0, Math.round((t.c[i] - f.obs[i].inc) * 100) / 100); },
          /* un appui défait : un numéro de compteur (appui sur la case, + pas) ou {i, d} (bouton de valeur, d = ce qui a vraiment été ajouté ou retiré) */
          undo1 = function (t) { var e = t.H.pop(); if (e && typeof e === "object") { t.c[e.i] = Math.max(0, Math.round((t.c[e.i] - e.d) * 100) / 100); return e.i; } dec(t, e); return e; }, kOf = function (b) { return +b.closest("[data-half]").dataset.half; };
        var up = function (k, i) { var t = T[k], x = f.obs[i], hv = o.querySelector('[data-half="' + k + '"]'); if (hv) { var c = hv.querySelector('[data-cnt="' + i + '"]'); if (c) c.textContent = t.c[i]; var b = hv.querySelector('[data-ok="' + i + '"]'); if (b) b.style.visibility = x.cible && t.c[i] >= x.cible ? "visible" : "hidden"; if (c && String(t.c[i]).length !== c._l) { c._l = String(t.c[i]).length; oTxt(c.closest("[data-otile]")); } var ht = hv.querySelector("[data-ht]"); if (ht) ht.textContent = tot(t); }
          if (f.ct) { SH.forEach(function (k3) { var e3 = o.querySelector('[data-ctl="' + k3 + '"]'); if (e3) e3.innerHTML = ctLive(k3); T[k3].dirty = 1; }); o.querySelector("[data-fin]").textContent = finTxt(); }
          o.querySelector("[data-tot]").textContent = totTxt(); var tb = o.querySelector('[data-tab="' + k + '"] small'); if (tb) tb.textContent = "· " + tot(t); t.dirty = 1; clearTimeout(tm); tm = setTimeout(save, 2500); };
        [].forEach.call(o.querySelectorAll("[data-plus]"), function (b) { b.onclick = function () { var k = kOf(b), t = T[k], i = +b.dataset.plus, x = f.obs[i], av = t.c[i]; t.c[i] = Math.round((t.c[i] + x.inc) * 100) / 100; t.H.push(i); ST.G.push(k); try { if (navigator.vibrate) navigator.vibrate(x.cible && av < x.cible && t.c[i] >= x.cible ? 120 : 12); } catch (e) {} up(k, i); }; });
        /* ± boutons de valeur : le compteur ne descend pas sous 0 ; on garde ce qui a vraiment changé pour ↩ Annuler */
        [].forEach.call(o.querySelectorAll("[data-st]"), function (b) { b.onclick = function (e) { e.stopPropagation(); var k = kOf(b), t = T[k], i = +b.dataset.st, x = f.obs[i], av = t.c[i], nv = Math.max(0, Math.round((av + +b.dataset.d) * 100) / 100), dd = Math.round((nv - av) * 100) / 100; if (!dd) return; t.c[i] = nv; t.H.push({ i: i, d: dd }); ST.G.push(k); try { if (navigator.vibrate) navigator.vibrate(x.cible && av < x.cible && nv >= x.cible ? 120 : 12); } catch (e2) {} up(k, i); }; });
        [].forEach.call(o.querySelectorAll("[data-sai]"), function (b) { b.onclick = function () { var z = SAI.filter(function (x) { return x.k === b.dataset.sai; })[0]; ST.bt = z && z.v ? z.v.slice() : null; sCount(); }; });
        [].forEach.call(o.querySelectorAll("[data-minus]"), function (b) { b.onclick = function (e) { e.stopPropagation(); var k = kOf(b), t = T[k], i = +b.dataset.minus; if (t.c[i] > 0) { dec(t, i); var j = t.H.lastIndexOf(i); if (j >= 0) t.H.splice(j, 1); up(k, i); } }; });
        /* ↩ Annuler : le dernier appui, quel que soit le côté */
        o.querySelector("[data-undo]").onclick = function () { var k, t, i; while (ST.G.length) { k = ST.G.pop(); t = T[k]; if (SH.indexOf(k) < 0 || !t || !t.H.length) continue; i = undo1(t); up(k, i); return; }
          SH.some(function (k2) { var t2 = T[k2]; if (!t2.H.length) return false; var i2 = undo1(t2); up(k2, i2); return true; }); };
        o.querySelector("[data-raz]").onclick = function () { if (!SH.some(function (k) { return tot(T[k]); }) || !confirm("Remettre à zéro les compteurs de " + SH.map(function (k) { return T[k].n; }).join(" et de ") + " ?")) return; clearTimeout(tm); SH.forEach(function (k) { var t = T[k]; t.c = f.obs.map(function () { return 0; }); t.H = []; t.dirty = 0; if (t.id) del(KON, t.id); }); ST.tim = null; save(); sCount(); };
        [].forEach.call(o.querySelectorAll("[data-tab]"), function (b) { b.onclick = function () { var i = +b.dataset.tab; if (SH.indexOf(i) >= 0) return; if (split) { if (ST.rep) ST.k = i; else ST.k2 = i; ST.rep = !ST.rep; } else ST.k = i; sCount(); }; });
        [].forEach.call(o.querySelectorAll("[data-disp]"), function (b) { b.onclick = function () { ST.disp = b.dataset.disp; sCount(); }; });
        var sb = o.querySelector("[data-split]"); if (sb) sb.onclick = function () { if (split) ST.k2 = -1; else { ST.k2 = ST.k === 0 ? 1 : 0; } sCount(); };
        var aw = o.querySelector("[data-addw]"); if (f.ct && T.length > 1) aw.style.display = "none"; aw.onclick = function () { save(); sWho(true); };
        var cb = o.querySelector("[data-ctc]"); if (cb) cb.onclick = function () { save(); sCt(); };
        o.querySelector("[data-fin]").onclick = function () { save(); onSync(); sEnd(); };
        if (f.zn) try { znMount(o, f, T, SH); } catch (e) { console.warn(e); } }
      /* ✓ validation : la fiche d'observation remplie, en tableau (un élève observé par ligne), et un conseil pour chacun */
      function onSv() { var z = o.querySelector("[data-onsv]"); if (!z) return; var ids = ST.T.filter(function (t) { return t.id; }).map(function (t) { return t.id; }); z.innerHTML = svState(KON, ids, false).replace('class="lc-sv', 'style="display:inline;font-weight:800;margin-left:6px" class="lc-sv').replace(">✓ ", "> · ✓ ").replace(">📴 ", "> · 📴 ");
        clearTimeout(onSv.t); onSv.t = setTimeout(onSv, 2000); }
      function sEnd() { setTimeout(onSv, 50); if (ST.f.ct) return sEndCt(); var f = ST.f, T = ST.T, th = "padding:8px 6px;font:800 13px system-ui,sans-serif;text-align:center;border:1px solid #fff", td = "padding:10px 6px;text-align:center;border:1px solid #E6E1D6;font:800 18px system-ui,sans-serif";
        frame("Fiche d'observation remplie", "<h2 style=\"margin:0 0 4px\">" + esc(f.t) + '</h2><p style="margin:0 0 12px;color:#4A4F58">' + esc(ST.cls) + " · " + esc(fr(today())) + '<span data-onsv></span></p><div style="overflow-x:auto;background:#fff;border:1px solid #E6E1D6;border-radius:6px"><table data-eps-nosort style="width:100%;border-collapse:collapse"><thead><tr><th style="' + th + ';text-align:left;background:#14171C;color:#fff">Observé</th>' + f.obs.map(function (x) { return '<th style="' + th + ";background:" + x.c + ";color:" + oInk(x.c) + '">' + esc(x.n) + "</th>"; }).join("") + '<th style="' + th + ';background:#14171C;color:#fff">Total</th></tr></thead><tbody>' +
          T.map(function (t) { return '<tr><td style="' + td + ';text-align:left">' + esc(t.n) + "</td>" + t.c.map(function (v, i) { var x = f.obs[i]; return '<td style="' + td + '">' + v + (x.cible ? '<small style="display:block;font-weight:700;font-size:12px;color:' + (v >= x.cible ? "#1B7A2E" : "#6A6F78") + '">' + (v >= x.cible ? "✓ " : "") + "objectif " + x.cible + "</small>" : "") + "</td>"; }).join("") + '<td style="' + td + ';background:#FAF8F3">' + t.c.reduce(function (p, q) { return p + q; }, 0) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
          '<h3 style="margin:16px 0 6px">Mon conseil</h3>' + T.map(function (t, i) { return '<label style="display:block;margin:0 0 8px;font-weight:700">' + esc(t.n) + '<input data-cs="' + i + '" maxlength="200" value="' + esc(t.cs || "") + '" placeholder="Ce que tu as bien fait… Un conseil pour la prochaine fois…" style="display:block;width:100%;box-sizing:border-box;height:50px;margin-top:4px;border:1.5px solid #E6E1D6;border-radius:6px;padding:0 12px;font:16px system-ui,sans-serif"></label>'; }).join("") +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px"><button type="button" data-more style="height:52px;padding:0 18px;border:1.5px solid #14171C;border-radius:6px;background:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">＋ Continuer à compter</button><button type="button" data-again style="height:52px;padding:0 18px;border:0;border-radius:6px;background:' + COL + ';color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer">👀 Nouvelle observation</button></div>');
        [].forEach.call(o.querySelectorAll("[data-cs]"), function (inp) { inp.oninput = function () { var t = T[+inp.dataset.cs]; t.cs = inp.value.trim(); t.dirty = 1; clearTimeout(tm); tm = setTimeout(save, 1500); }; inp.onchange = save; });
        o.querySelector("[data-more]").onclick = sCount; o.querySelector("[data-again]").onclick = function () { save(); ST.T = []; ST.G = []; ST.k = 0; ST.k2 = -1; sFiche(); }; }
      if (!ST.cls || !classes().some(function (c) { return same(c, ST.cls); })) sCls(); else if (a.me) sMe(typeof a.me === "string" ? a.me : ""); else if ((a.ct || a.f === "ct") && CT) ctStart(); else if (a.f && F.some(function (x) { return x.id === a.f; })) pick(F.filter(function (x) { return x.id === a.f; })[0]); /* fiche liée à la situation : on arrive dessus */ else sFiche(); }); }
  /* ✏️ réglage des fiches et de leurs compteurs (enseignant) : nom, couleur, pas, objectif, disposition */
  function onEdit(done) { bqLoad().then(function () { var ED = null, PK = -1;
      var md = bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">✏️ Fiches et compteurs · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><div data-eb></div>'), box = md.querySelector("[data-eb]"), sc = md.querySelector(".lc-bqm");
      md.addEventListener("click", function (e) { if ((e.target === md || (e.target.closest && e.target.closest("[data-bqx]"))) && done) setTimeout(done, 0); });
      var idOf = function (f) { return "of|" + APP + "|" + f.id; };
      function list() { ED = null; var F = onFiches(), hid = all(KMOD).filter(function (x) { return x.k === "of" && x.app === APP && x.off; }).length;
        box.innerHTML = '<p class="lc-mut">Les fiches de l\'activité sont déjà réglées (noms et couleurs) : modifie-les, ou crée les tiennes. Elles servent sur tablette (compteurs) et sur papier.</p>' + F.map(function (f, i) { return '<div class="lc-box" style="margin:8px 0"><div class="lc-row" style="margin:0"><b style="flex:1">' + esc(f.t) + ' <small class="lc-mut">· ' + (f.own ? "à moi" : f.prm ? "forme rapide (paramètres)" : f.mod ? "modifiée" : "de l'activité") + " · " + ({ grille: "grille", liste: "liste", duo: "duo" })[f.disp] + (f.sai === "btn" ? " · boutons " + esc(oSaiLab(f.bt.length ? f.bt : oPresets()[0].v)) : "") + "</small></b>" + (f.prm ? "" : '<button type="button" class="lc-b s p" data-ee="' + i + '">✏️ Modifier</button>') + (f.own ? '<button type="button" class="lc-b s" data-ed="' + i + '">🗑 Supprimer</button>' : f.mod ? '<button type="button" class="lc-b s" data-er="' + i + '">↺ D\'origine</button>' : f.base ? '<button type="button" class="lc-b s" data-eh="' + i + '">Masquer</button>' : "") + '</div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">' + f.obs.map(function (x) { return '<span style="font:700 13px system-ui,sans-serif;background:' + x.c + ";color:" + oInk(x.c) + ';padding:4px 8px;border-radius:3px">' + esc(x.n) + (x.inc !== 1 ? " (+" + x.inc + ")" : "") + (x.cible ? " → " + x.cible : "") + "</span>"; }).join("") + "</div></div>"; }).join("") +
          '<div class="lc-row"><button type="button" class="lc-b p" data-en>＋ Nouvelle fiche</button>' + (hid ? '<button type="button" class="lc-b" data-eall>↺ Réafficher les fiches masquées (' + hid + ")</button>" : "") + "</div>";
        var q = function (s, fn) { [].forEach.call(box.querySelectorAll(s), function (b) { b.onclick = function () { fn(F[+b.dataset[s.replace(/[^a-z]/g, "").replace("data", "")]]); }; }); };
        q("[data-ee]", function (f) { edit(JSON.parse(JSON.stringify(f))); });
        q("[data-ed]", function (f) { if (!confirm("Supprimer la fiche « " + f.t + " » ? Les observations déjà faites restent enregistrées.")) return; try { if (window.EPSD && EPSD.trash) EPSD.trash.keep({ type: "Fiche d'observation", label: f.t, sub: NOM, items: [{ key: KMOD, id: idOf(f) }] }); } catch (e) {} del(KMOD, idOf(f)); list(); });
        q("[data-er]", function (f) { if (!confirm("Revenir à la fiche d'origine pour « " + f.t + " » ?")) return; del(KMOD, idOf(f)); list(); });
        q("[data-eh]", function (f) { put(KMOD, { id: idOf(f), k: "of", app: APP, off: 1 }); list(); });
        box.querySelector("[data-en]").onclick = function () { edit({ id: "c" + uid(), t: "", cons: "Compte à chaque fois que tu vois l'action.", disp: "grille", obs: [{ n: "Réussi", c: "#2E7D32", inc: 1, cible: 0 }, { n: "Raté", c: "#C62828", inc: 1, cible: 0 }], own: 1, neuf: 1 }); };
        var ea = box.querySelector("[data-eall]"); if (ea) ea.onclick = function () { all(KMOD).forEach(function (x) { if (x.k === "of" && x.app === APP && x.off) del(KMOD, x.id); }); list(); }; }
      function edit(f) { ED = f; PK = -1; draw(); }
      function read() { var f = ED; f.t = box.querySelector("[data-ft]").value.trim(); f.cons = box.querySelector("[data-fc]").value.trim(); var du = parseFloat(String((box.querySelector("[data-fdur]") || {}).value || "0").replace(",", ".")); f.dur = du > 0 ? Math.min(180, du) : 0; var bi = box.querySelector("[data-fbt]"); if (bi) f.bt = oSteps(bi.value); [].forEach.call(box.querySelectorAll("[data-fn]"), function (inp) { var x = f.obs[+inp.dataset.fn]; if (x) x.n = inp.value; });
        [].forEach.call(box.querySelectorAll("[data-fi]"), function (inp) { var x = f.obs[+inp.dataset.fi], v = parseFloat(String(inp.value).replace(",", ".")); if (x) x.inc = v > 0 ? v : 1; }); [].forEach.call(box.querySelectorAll("[data-fg]"), function (inp) { var x = f.obs[+inp.dataset.fg], v = parseFloat(String(inp.value).replace(",", ".")); if (x) x.cible = v > 0 ? v : 0; }); }
      function draw() { var f = ED, y = sc ? sc.scrollTop : 0, inS = "height:46px;border:1.5px solid #E6E1D6;border-radius:4px;padding:0 10px;font:16px system-ui,sans-serif;box-sizing:border-box";
        box.innerHTML = '<label class="lc-f"><span>Titre de la fiche</span><input data-ft maxlength="80" value="' + esc(f.t) + '" placeholder="Ex. : Service et attaque d\'un joueur" style="' + inS + ';width:100%"></label><label class="lc-f"><span>Consigne pour l\'observateur</span><input data-fc maxlength="200" value="' + esc(f.cons) + '" style="' + inS + ';width:100%"></label>' +
          '<div class="lc-f"><span>Disposition des compteurs</span><div class="lc-row" style="gap:0;margin:0">' + [["grille", "▦ Grille (4 à 6 compteurs)"], ["duo", "◫ Duo (2 grands compteurs)"], ["liste", "☰ Liste"]].map(function (x) { return '<button type="button" class="lc-b s' + (f.disp === x[0] ? " p" : "") + '" data-fd="' + x[0] + '" aria-pressed="' + (f.disp === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
          '<div class="lc-f"><span>Mode de saisie des compteurs</span><div class="lc-row" style="gap:0;margin:0">' + [["", "＋ Appui sur la case (le pas du compteur)"], ["btn", "± Boutons de valeur (−10 −5 −1 +1 +5 +10…)"]].map(function (x) { return '<button type="button" class="lc-b s' + ((f.sai || "") === x[0] ? " p" : "") + '" data-fsai="' + x[0] + '" aria-pressed="' + ((f.sai || "") === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>" +
            (f.sai === "btn" ? '<div class="lc-row" style="margin:6px 0 0;flex-wrap:wrap;gap:6px">' + oPresets().map(function (x, i) { var on = (f.bt || []).join() === x.v.join(); return '<button type="button" class="lc-b s' + (on ? " p" : "") + '" data-fpr="' + i + '" title="' + esc(x.nom) + '">' + esc(x.nom) + " · " + esc(x.v.map(oStepTxt).join(" ")) + "</button>"; }).join("") + '</div><input data-fbt value="' + esc((f.bt || []).map(oStepTxt).join(" ; ")) + '" placeholder="−100 ; −10 ; −1 ; +1 ; +10 ; +100" aria-label="Valeurs des boutons" style="' + inS + ';width:100%;margin-top:6px"><small class="lc-mut">Valeurs séparées par « ; » (8 au plus). Les jeux proposés se règlent dans ⚙ Paramètres → Fiches d\'observation. L\'observateur peut aussi changer de mode à l\'écran.</small>' : "") + "</div>" +
          '<label class="lc-f"><span>⏱ Minuteur de l\'observation, en minutes (0 = sans minuteur). L\'observateur le lance ; un signal sonne à la fin.</span><input data-fdur inputmode="decimal" value="' + String(f.dur || 0).replace(".", ",") + '" style="' + inS + ';width:110px;text-align:center"></label>' +
          '<div class="lc-f"><span>Compteurs : couleur, nom, pas (ce que vaut un appui), objectif (0 = aucun)</span></div>' + f.obs.map(function (x, i) { return '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 6px"><button type="button" data-fk="' + i + '" aria-label="Couleur de ' + esc(x.n || "ce compteur") + '" title="Changer la couleur" style="width:46px;height:46px;border:2px solid #14171C;border-radius:4px;background:' + x.c + ';cursor:pointer" data-eps-round></button><input data-fn="' + i + '" maxlength="60" value="' + esc(x.n) + '" placeholder="Nom de l\'observable" aria-label="Nom" style="' + inS + ';flex:1;min-width:160px"><input data-fi="' + i + '" inputmode="decimal" value="' + String(x.inc).replace(".", ",") + '" aria-label="Pas" title="Pas : ce que vaut un appui" style="' + inS + ';width:64px;text-align:center"><input data-fg="' + i + '" inputmode="decimal" value="' + String(x.cible || 0).replace(".", ",") + '" aria-label="Objectif" title="Objectif (0 = aucun)" style="' + inS + ';width:64px;text-align:center"><button type="button" class="lc-b s" data-fu="' + i + '" aria-label="Monter"' + (i ? "" : " disabled") + '>↑</button><button type="button" class="lc-b s" data-fx="' + i + '" aria-label="Retirer ce compteur">✕</button>' +
            (PK === i ? '<div style="flex:1 1 100%;display:grid;grid-template-columns:repeat(9,1fr);gap:4px;padding:6px;background:#FAF8F3;border:1px solid #E6E1D6;border-radius:4px">' + OPAL.map(function (c) { return '<button type="button" data-fp="' + c + '" aria-label="Couleur ' + c + '" style="height:40px;border:' + (c.toLowerCase() === String(x.c).toLowerCase() ? "3px solid #14171C" : "1px solid rgba(0,0,0,.2)") + ";border-radius:4px;background:" + c + ';cursor:pointer" data-eps-round>' + (c.toLowerCase() === String(x.c).toLowerCase() ? '<span style="color:' + oInk(c) + ';font-weight:900">✓</span>' : "") + "</button>"; }).join("") + "</div>" : "") + "</div>"; }).join("") +
          '<div class="lc-row"><button type="button" class="lc-b s" data-fa' + (f.obs.length >= 12 ? " disabled" : "") + '>＋ Compteur</button></div>' +
          (function () { var have = {}, L = []; f.obs.forEach(function (x) { have[nn(x.n)] = 1; }); (((window.EPSBQ || {}).OBSF || {})[CODE] || []).forEach(function (z) { (z.l || []).forEach(function (n) { if (!have[nn(n)]) { have[nn(n)] = 1; L.push(n); } }); });
            return L.length && f.obs.length < 12 ? '<div class="lc-f"><span>Observables proposés pour ' + esc(NOM) + ' (touche pour ajouter)</span><div style="display:flex;flex-wrap:wrap;gap:6px">' + L.map(function (n) { return '<button type="button" class="lc-b s" data-fsg="' + esc(n) + '">＋ ' + esc(n) + "</button>"; }).join("") + "</div></div>" : ""; })() +
          '<div class="lc-f"><span>Aperçu</span><div style="display:grid;gap:8px;grid-auto-rows:' + (f.disp === "liste" ? "84px" : f.disp === "duo" ? "220px" : "170px") + ";grid-template-columns:" + (f.disp === "liste" ? "1fr" : f.disp === "duo" ? "repeat(2,minmax(0,1fr))" : "repeat(auto-fit,minmax(150px,1fr))") + ';pointer-events:none;zoom:.6">' + f.obs.filter(function (x) { return String(x.n).trim(); }).map(function (x, i) { return oTile(x, i, 0, f.disp, f.sai === "btn" ? (f.bt.length ? f.bt : oPresets()[0].v) : null); }).join("") + "</div></div>" +
          '<div class="lc-row"><button type="button" class="lc-b p" data-fs>✓ Enregistrer la fiche</button><button type="button" class="lc-b" data-fz>← Retour sans enregistrer</button><span class="lc-mut" data-fm role="alert" style="color:#B3261E"></span></div>';
        if (sc) sc.scrollTop = y;
        var each = function (s, fn) { [].forEach.call(box.querySelectorAll(s), function (b) { b.onclick = function () { read(); fn(b); draw(); }; }); };
        each("[data-fd]", function (b) { f.disp = b.dataset.fd; }); each("[data-fsai]", function (b) { f.sai = b.dataset.fsai; if (f.sai === "btn" && !(f.bt || []).length) f.bt = oPresets()[0].v.slice(); }); each("[data-fpr]", function (b) { var z = oPresets()[+b.dataset.fpr]; if (z) f.bt = z.v.slice(); }); each("[data-fk]", function (b) { PK = PK === +b.dataset.fk ? -1 : +b.dataset.fk; }); each("[data-fp]", function (b) { if (f.obs[PK]) f.obs[PK].c = b.dataset.fp; PK = -1; });
        each("[data-fx]", function (b) { f.obs.splice(+b.dataset.fx, 1); PK = -1; }); each("[data-fu]", function (b) { var i = +b.dataset.fu; if (i > 0) { var z = f.obs[i]; f.obs[i] = f.obs[i - 1]; f.obs[i - 1] = z; PK = -1; } });
        each("[data-fsg]", function (b) { if (f.obs.length < 12) { var e0 = f.obs.filter(function (x) { return !String(x.n).trim(); })[0], n0 = b.dataset.fsg; if (e0) { e0.n = n0; e0.c = oAuto(n0, f.obs.indexOf(e0)); } else f.obs.push({ n: n0, c: oAuto(n0, f.obs.length), inc: 1, cible: 0 }); } }); each("[data-fa]", function () { f.obs.push({ n: "", c: OPAL[(f.obs.length * 5) % OPAL.length], inc: 1, cible: 0 }); });
        box.querySelector("[data-fz]").onclick = list;
        box.querySelector("[data-fs]").onclick = function () { read(); var O = f.obs.filter(function (x) { return String(x.n).trim(); }), m = box.querySelector("[data-fm]"); if (!f.t) { m.textContent = "Donne un titre à la fiche."; return; } if (!O.length) { m.textContent = "Il faut au moins un compteur avec un nom."; return; }
          var old = get(KMOD, idOf(f)); put(KMOD, { id: idOf(f), k: "of", app: APP, t: f.t, cons: f.cons, disp: f.disp, dur: f.dur || 0, sai: f.sai === "btn" ? "btn" : "", bt: f.sai === "btn" ? (f.bt.length ? f.bt : oPresets()[0].v) : [], obs: O.map(function (x) { return { n: String(x.n).trim(), c: x.c, inc: x.inc, cible: x.cible }; }), cr: (old && old.cr) || Date.now() }); list(); }; }
      list(); }); }
  /* côté enseignant : observations de la classe par jour, additionnées par élève observé et par fiche */
  function onView(cls0) { bqLoad().then(function () { var C = classes(), cls = cls0 || (cur() && cur().nom) || edtClass() || C[0] || "", day = "";
      var md = bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">📊 Observations des élèves · ' + esc(NOM) + '</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><div data-vb></div>'), box = md.querySelector("[data-vb]");
      function draw() { var A = all(KON).filter(function (r) { return r.k === "on" && same(r.cls, cls) && Array.isArray(r.c) && Array.isArray(r.l); }), D = []; A.forEach(function (r) { if (D.indexOf(r.day) < 0) D.push(r.day); }); D.sort().reverse(); if (D.indexOf(day) < 0) day = D[0] || "";
        var J = A.filter(function (r) { return r.day === day; }), FS = []; J.forEach(function (r) { if (FS.indexOf(r.f) < 0) FS.push(r.f); });
        box.innerHTML = '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-vc>' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>" + (D.length ? '<b>Jour</b><select class="lc-sel" data-vd>' + D.map(function (d) { return '<option value="' + d + '"' + (d === day ? " selected" : "") + ">" + esc(fr(d)) + "</option>"; }).join("") + "</select>" : "") + '<span style="flex:1"></span>' + (ctCfg() ? '<button type="button" class="lc-b s" data-vct>🟩 Fiches contrat</button>' : "") + '<button type="button" class="lc-b s" data-vts>🧪 Tester la synchronisation</button><button type="button" class="lc-b s" data-ve>✏️ Fiches et compteurs</button><button type="button" class="lc-b s p" data-vo>👀 Observer moi-même</button>' + (J.length ? '<button type="button" class="lc-b s" data-vdel>🗑 Effacer ce jour</button>' : "") + "</div>" +
          (J.length ? FS.map(function (ft) { var R = J.filter(function (r) { return r.f === ft; }), Lz = R[0].l, CL = R[0].col || [], M = {}, ord = []; R.forEach(function (r) { var k = ekey(r.n), x = M[k]; if (!x) { x = M[k] = { n: r.n, c: Lz.map(function () { return 0; }), nb: 0, by: [], cs: [] }; ord.push(k); } x.nb++; r.c.forEach(function (v, i) { if (i < x.c.length) x.c[i] += +v || 0; }); String(r.by || "").split(",").forEach(function (b) { b = b.trim(); if (b && x.by.indexOf(b) < 0) x.by.push(b); }); if (r.cs) x.cs.push(r.cs); });
              return '<h3 style="margin:14px 0 6px">' + esc(ft) + '</h3><div style="overflow-x:auto"><table class="lc-tab" style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr><th style="text-align:left">Élève ou équipe observé</th>' + Lz.map(function (t, i) { var c = /^#[0-9a-f]{6}$/i.test(CL[i] || "") ? CL[i] : ""; return "<th" + (c ? ' style="background:' + c + ";color:" + oInk(c) + '"' : "") + ">" + esc(t) + "</th>"; }).join("") + "<th>Fiches</th><th style=\"text-align:left\">Observé par</th><th style=\"text-align:left\">Conseils reçus</th></tr></thead><tbody>" + ord.map(function (k) { var x = M[k]; return "<tr><td style=\"text-align:left;font-weight:700\">" + esc(x.n) + "</td>" + x.c.map(function (v) { return '<td style="text-align:center">' + (Math.round(v * 100) / 100) + "</td>"; }).join("") + '<td style="text-align:center">' + x.nb + '</td><td style="text-align:left;color:#6A6F78">' + esc(x.by.join(", ")) + '</td><td style="text-align:left">' + esc(x.cs.join(" · ")) + "</td></tr>"; }).join("") + "</tbody></table></div>"; }).join("")
            : '<p class="lc-mut" style="margin-top:12px">Aucune observation pour cette classe. Les élèves ouvrent « 📊 J\'observe avec les compteurs » depuis « Choisis ta classe » ou depuis la leçon (bouton 📊 Observer).</p>');
        box.querySelector("[data-vc]").onchange = function () { cls = this.value; day = ""; draw(); }; var vd = box.querySelector("[data-vd]"); if (vd) vd.onchange = function () { day = vd.value; draw(); };
        box.querySelector("[data-vo]").onclick = function () { md.remove(); onOpen({ cls: cls }); };
        box.querySelector("[data-ve]").onclick = function () { md.remove(); onEdit(function () { onView(cls); }); }; var vct = box.querySelector("[data-vct]"); if (vct) vct.onclick = function () { ctOpen(cls, day || today()); }; box.querySelector("[data-vts]").onclick = onTest;
        var dl = box.querySelector("[data-vdel]"); if (dl) dl.onclick = function () { if (!confirm("Effacer les " + J.length + " observation(s) du " + fr(day) + " pour " + cls + " ? Tu pourras les retrouver 30 jours dans la corbeille.")) return; try { if (window.EPSD && EPSD.trash) EPSD.trash.keep({ type: "Observations (compteurs)", label: cls + " · " + fr(day), sub: NOM, items: J.map(function (r) { return { key: KON, id: r.id }; }) }); } catch (e) {} J.forEach(function (r) { del(KON, r.id); }); draw(); };
        try { if (window.EPSTBL) EPSTBL.scan(); } catch (e) {} }
      draw();
      /* en direct : les observations des tablettes arrivent sans attendre le tour général (relevé à l'ouverture, puis toutes les 8 s) ; on ne redessine que s'il y a du nouveau */
      var sg = onSig(), iv = setInterval(function () { if (!document.body.contains(md)) { clearInterval(iv); return; } if (document.hidden || document.querySelectorAll(".lc-modal").length > 1) return; onSync(function () { var s2 = onSig(); if (s2 !== sg && document.body.contains(md)) { sg = s2; var a = document.activeElement; if (!(a && md.contains(a) && /^(SELECT|INPUT)$/.test(a.tagName))) draw(); } }); }, 8000);
      onSync(function () { var s2 = onSig(); if (s2 !== sg && document.body.contains(md)) { sg = s2; draw(); } }); }); }
  (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "📊", label: "J'observe avec les compteurs", sub: "Fiche d'observation sur la tablette", when: function () { return !!window.EPSBQ && (onFiches().length > 0 || !!ctCfg()); }, open: function () { onOpen({}); } });
  /* 🖨 dossier de la leçon : fiche de leçon, fiches techniques liées aux situations, fiche d'observation, fiches rôles, en un seul document */
  function packOpen(l) { bqLoad().then(function () { var F = onFiches(), RA = rolesAll(), C = classes(), c0 = (l.cls || [])[0] || (cur() && cur().nom) || "", TK = []; (l.sits || []).forEach(function (s) { var f = techFor(s); if (f && TK.indexOf(f) < 0) TK.push(f); });
      var ck = function (k, on, t) { return '<label style="display:flex;gap:10px;align-items:center;font-weight:800;margin:10px 0 4px"><input type="checkbox" data-pk="' + k + '"' + (on ? " checked" : "") + ' style="width:22px;height:22px">' + t + "</label>"; };
      bqModal('<div class="lc-row" style="margin:0 0 8px"><h2 style="flex:1;margin:0">🖨 Dossier de la leçon</h2><button type="button" class="lc-b s" data-bqx>✕ Fermer</button></div><p class="lc-mut">' + esc(titreL(l)) + " : tout ce qu'il faut imprimer, en un seul document.</p>" +
        ck("lec", 1, "📋 Fiche de leçon") +
        ck("tech", TK.length, "📘 Fiches techniques des situations" + (TK.length ? ' <span class="lc-mut" style="font-weight:500">' + esc(TK.map(function (f) { return f.t; }).join(", ")) + "</span>" : ' <span class="lc-mut" style="font-weight:500">aucune fiche liée aux situations de cette leçon</span>')) +
        (F.length ? ck("obs", 1, "👀 Fiche d'observation") + '<div class="lc-row" style="margin:0 0 0 32px"><select class="lc-sel" data-pf>' + F.map(function (f, i) { return '<option value="' + i + '">' + esc(f.t) + "</option>"; }).join("") + '</select><select class="lc-sel" data-pc><option value="">— sans noms, 2 fiches —</option>' + C.map(function (c) { return '<option value="' + esc(c) + '"' + (same(c, c0) ? " selected" : "") + ">Une par élève · " + esc(c) + "</option>"; }).join("") + "</select></div>" : "") +
        ck("rol", 1, "🎭 Fiches rôles") + '<div class="lc-row" style="margin:0 0 0 32px;gap:6px">' + RA.R.map(function (r, i) { return '<label style="display:inline-flex;gap:6px;align-items:center;min-height:40px"><input type="checkbox" data-pr="' + i + '"' + (i < 3 ? " checked" : "") + ' style="width:20px;height:20px">' + esc(r.n) + "</label>"; }).join("") + "</div>" +
        '<div class="lc-row" style="margin-top:14px"><button type="button" class="lc-b p" data-pgo>🖨 Aperçu et impression</button></div>',
        function (md) { md.querySelector("[data-pgo]").onclick = function () { var on = function (k) { var c = md.querySelector('[data-pk="' + k + '"]'); return !!(c && c.checked); }, parts = [], roles = [];
          if (on("rol")) [].forEach.call(md.querySelectorAll("[data-pr]"), function (c) { if (c.checked) roles.push(RA.R[+c.dataset.pr]); });
          var pf = md.querySelector("[data-pf]"), pc = md.querySelector("[data-pc]"), fo = pf ? F[+pf.value] : null, pcl = pc ? pc.value : "";
          var go = function () { if (on("lec")) parts.push(ficheHtml(l));
            if (on("tech") && TK.length) parts.push('<div class="tk"><h1>' + esc(NOM) + " · Fiches techniques</h1>" + TK.map(function (f) { return techCard(f); }).join("") + "</div>");
            if (on("obs") && fo) { var N = pcl ? (roster(pcl) || []).filter(Boolean) : []; parts.push(pairs(obsCards(fo, pcl, N.length ? N : ["", ""], 12))); }
            if (roles.length) parts.push(pairs(roleCards(roles, function (r) { return RA.V[nn(r.n)]; })));
            if (!parts.length) { alert("Coche au moins un document."); return; }
            md.remove(); printDoc('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>' + esc(titreL(l)) + "</title><style>" + ficheCss() + packCss() + "</style></head><body>" + parts.map(function (p, i) { return i ? '<div style="page-break-before:always;break-before:page">' + p + "</div>" : p; }).join("") + "</body></html>", "Dossier · " + titreL(l)); };
          if (roles.some(function (r) { return RA.V[nn(r.n)]; }) && !window.QRLib) loadJS(BASE + "vendor/qrlib.js").then(go, go); else go(); }; }); }); }
  /* 📖 ce qu'on attend de moi : attendus de fin de lycée de l'activité reformulés pour l'élève (réglables, section « Vue élève ») */
  function aflEleve(voie) { var B = window.EPSBQ, ca = B && B.CA[CODE]; if (!ca) return null; var v = voie === "pro" ? "pro" : "gt", d = (B.AFL[v] || {})[ca] || [];
    try { d = window.EPSP ? EPSP.p({ id: "afl_eleve_" + v, sec: "Vue élève", label: "📖 « Ce qu'on attend de moi » (" + (v === "pro" ? "voie professionnelle, AFLP1 à AFLP6" : "voie générale, AFL1 à AFL3") + "), une ligne par attendu, avec les mots des élèves", type: "list", def: d }) || d : d; } catch (e) {}
    return { ca: ca, v: v, L: d }; }
  function roleSplit(t) { var i = String(t).indexOf(":"); return i > 0 ? { n: t.slice(0, i).trim(), m: t.slice(i + 1).trim() } : { n: String(t).trim(), m: "" }; }
  /* 🎭 trace des rôles tenus (28/11/2026 : les rôles sont évalués, ils doivent rester visibles après la leçon) : eps.lecroles.<appli>.v1 (lo.<appli>|),
     id classe|jour, {cls, day, who:{élève:[rôles tenus ce jour-là]}} ; écrit à chaque attribution ou rotation, lu par la fiche d'évaluation (eps-eval.js) et le carnet. */
  var KRO = "eps.lecroles." + APP + ".v1";
  function rolesLog(cls, who) { try { var id = nn(cls) + "|" + today(), o = get(KRO, id) || { id: id, cls: cls, day: today(), who: {} }, ch = false; o.who = o.who || {};
    Object.keys(who || {}).forEach(function (n) { var r = who[n]; if (!r) return; var L = o.who[n] = o.who[n] || []; if (L.indexOf(r) < 0) { L.push(r); ch = true; } }); if (ch) put(KRO, o); } catch (e) {} }
  function rolesAssign(cls, v) { var ON = (v.roles && v.roles.on) || []; if (!ON.length) return {}; var who = {}, G = v.grp && v.grp.g && v.grp.g.length ? v.grp.g.map(function (g) { return g.slice(); }) : [pratiquants(cls)], D = presents(cls).filter(function (n) { return isDisp(cls, n); }), sh = (v.roles.sh || 0);
    G.forEach(function (g) { var L = D.concat(g.filter(function (n) { return D.indexOf(n) < 0; })); ON.forEach(function (r, i) { var n = L.length ? L[(i + sh) % L.length] : null; if (n && !who[n]) who[n] = r; }); }); return who; }
  /* LIVEMIN (demande de l'enseignant, 27/11/2026, Relais : pas de doublon entre 📡 Suivi et 📡 Leçon en cours) : l'écran ne montre que ce que
     l'écran de suivi de l'appli n'a pas (appel, matériel, groupes du jour, rôles, rangement) ; les cadres [data-dup] (classe, démarrer, étape,
     message, minuteur, terminer) sont masqués, pas retirés : leurs boutons restent reliés. */
  var LIVEMIN = false;
  /* ⚖ Choix de répartition des points envoyé aux tablettes (29/11/2026, demande de l'enseignant : « pendant une leçon, envoyer sur les tablettes :
     choisissez votre répartition, avec une description brève des attendus, enregistré, consultable et appliqué à l'évaluation finale ») :
     📡 Leçon en cours → « ⚖ Choix de répartition » pose v.rep = {id, at, lock} sur la leçon lancée ; chaque tablette élève ouvre l'écran de choix
     (une fois par demande) ; le choix est écrit dans eps.ccfcfg.v1 (cc|, même élément que M.setChoix d'eps-eval.js : <code appli>|<classe>|<clé élève>
     = {choix, at, by:"eleve", lock}), donc repris tel quel par la fiche d'évaluation et la note CCF. lock = choix définitif (CA2 et CA5 : annoncé avant
     l'épreuve, note de service du 20-2-2026) : l'élève ne peut plus le changer, l'enseignant oui (fiche d'évaluation). */
  var KCC = "eps.ccfcfg.v1";
  /* petite confirmation qui ne bloque rien (≠ showMsg, message plein écran de l'enseignant) */
  function toast(t) { var d = document.createElement("div"); d.textContent = t; d.setAttribute("role", "status"); d.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#14171C;color:#fff;padding:12px 18px;border-radius:6px;font:800 16px system-ui,sans-serif;z-index:2147483500;pointer-events:none;max-width:90vw"; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }
  function ek(n) { return window.EPSL ? EPSL.nkey(n) : nn(n); }
  function repGet(cls, n) { return get(KCC, CODE + "|" + cls + "|" + ek(n)); }
  function repSet(cls, n, ch, lock) { put(KCC, { id: CODE + "|" + cls + "|" + ek(n), choix: ch, at: Date.now(), by: "eleve", lock: lock ? 1 : 0 }, true); }
  /* les deux attendus du fil de la séquence : ceux de la grille d'évaluation de l'appli (hors AFL1, AFLP1, AFLP2), dans leur ordre ; sinon AFL2 / AFL3 */
  function repAfl(cls) { var v = vClasse(cls), codes = [];
    try { (window.EPSE_INST || []).forEach(function (x) { if (codes.length || !x || !x.A || !x.A.grid) return; var G = (x.A.gridFor ? x.A.gridFor(cls) : x.A.grid()) || {}; (G.criteres || []).forEach(function (c) { var a = String(c.afl || "").trim().toUpperCase().replace(/\s+/g, ""); if (a && !/^AFL1$|^AFLP[12]$/.test(a) && codes.indexOf(a) < 0) codes.push(a); }); }); } catch (e) {}
    if (codes.length < 2) codes = v === "pro" ? codes.concat(["AFLP3", "AFLP4"]).slice(0, 2) : ["AFL2", "AFL3"];
    var A = aflEleve(v), L = (A && A.L) || [];
    return codes.slice(0, 2).map(function (c) { var n = +(/(\d+)$/.exec(c) || [0, 0])[1]; return { code: c, t: L[n - 1] || "" }; }); }
  function repTxt(ch) { var p = String(ch).split("-"); return p[0] + " pts / " + p[1] + " pts"; }
  function repOpen(V, prev) { css(); var cls = V.cls, rq = V.rep || {}, AF = repAfl(cls), o = document.getElementById("lc-rep"); if (o) o.remove();
    o = document.createElement("div"); o.id = "lc-rep"; o.className = "lc-st"; o.style.zIndex = "2147483150"; document.body.appendChild(o);
    var W = whoGet(cls), sel = W.length === 1 ? W[0] : "";
    function draw() { var R = whoList(cls), h = '<div class="in"><div class="hd"><b>⚖ Choisis ta répartition des points</b><button type="button" data-x>✕ Fermer</button></div>' +
        '<div class="bk"><p style="margin:0 0 8px">Pour l\'évaluation finale, 8 points se partagent entre deux attendus. Choisis où tu veux qu\'il y ait le plus de points.</p>' +
        AF.map(function (a, i) { return '<div style="margin:8px 0"><b>' + esc(a.code) + "</b>" + (a.t ? " · " + esc(a.t) : "") + "</div>"; }).join("") + "</div>";
      if (!sel) h += '<div class="bk"><h3>👤 Qui choisit ?</h3><div class="lc-who">' + R.map(function (n, i) { var c = repGet(cls, n); return '<button type="button" data-rn="' + i + '">' + esc(n) + (c && c.by === "eleve" ? " ✓" : "") + "</button>"; }).join("") + "</div></div>";
      else { var c = repGet(cls, sel), locked = c && c.lock && c.by === "eleve";
        h += '<div class="bk"><h3>👤 ' + esc(sel) + (W.length === 1 ? "" : ' <button type="button" class="lc-b s" data-rch>Changer</button>') + "</h3>" +
          (locked ? '<p style="font-size:18px">🔒 Ton choix est définitif : <b>' + esc(c.choix) + "</b> (" + esc(AF[0].code) + " " + repTxt(c.choix).replace(" / ", ", " + esc(AF[1].code) + " ") + ").</p>"
          : ["4-4", "6-2", "2-6"].map(function (ch) { var p = ch.split("-"), on = c && c.choix === ch && c.by === "eleve";
              return '<button type="button" class="lc-repc' + (on ? " on" : "") + '" data-rc="' + ch + '"><b>' + ch + "</b><span>" + esc(AF[0].code) + " : " + p[0] + " points<br>" + esc(AF[1].code) + " : " + p[1] + " points</span></button>"; }).join("") +
            (rq.lock ? '<p class="lc-mut">⚠ Une fois validé, ton choix ne pourra plus être changé.</p>' : "")) + "</div>"; }
      o.innerHTML = h + "</div>"; o.style.display = "block";
      o.querySelector("[data-x]").onclick = function () { o.remove(); };
      [].forEach.call(o.querySelectorAll("[data-rn]"), function (b) { b.onclick = function () { sel = R[+b.dataset.rn]; draw(); }; });
      var chg = o.querySelector("[data-rch]"); if (chg) chg.onclick = function () { sel = ""; draw(); };
      [].forEach.call(o.querySelectorAll("[data-rc]"), function (b) { b.onclick = function () { if (prev) { toast("👁 Aperçu : rien n'est enregistré."); return; }
        repSet(cls, sel, b.dataset.rc, rq.lock); try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {}
        toast("✓ " + sel + " : " + b.dataset.rc + " enregistré"); if (W.length !== 1) sel = ""; draw(); }; }); }
    draw(); }
  function repBox(cls, v) { var rq = v.rep, R = roster(cls), ch = R.map(function (n) { var c = repGet(cls, n); return { n: n, c: c }; }), nb = ch.filter(function (x) { return x.c && x.c.choix; }).length;
    return '<div class="lc-box"><h3 style="margin-top:4px">⚖ Choix de répartition des points (CCF)</h3>' +
      (rq ? '<div class="lc-mut" style="margin:0 0 6px">Demandé à ' + new Date(rq.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + (rq.lock ? " · 🔒 choix définitif" : "") + " · " + nb + " / " + R.length + ' élèves ont un choix</div><div class="lc-row" style="flex-wrap:wrap">' +
          ch.map(function (x) { return '<span class="lc-tag' + (x.c && x.c.by === "eleve" ? " ok" : "") + '">' + esc(x.n) + " · " + (x.c && x.c.choix ? esc(x.c.choix) + (x.c.by === "eleve" ? " 🙋" : " ✎") : "—") + "</span>"; }).join(" ") +
          '</div><div class="lc-row"><button type="button" class="lc-b s" data-repagain>📲 Redemander</button><button type="button" class="lc-b s" data-repstop>⏹ Clore la demande</button></div>'
        : '<p class="lc-mut">Les élèves choisissent sur leur tablette la répartition des 8 points (4-4, 6-2, 2-6), avec ce que veut dire chaque attendu. Le choix est enregistré et repris par l\'évaluation finale.</p><div class="lc-row"><label class="lc-mut" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-replock> Choix définitif (CA2, CA5 : annoncé avant l\'épreuve)</label><button type="button" class="lc-b p" data-repask>📲 Demander aux élèves</button></div>') + "</div>"; }
  /* 🎯 Temps de remédiation (29/11/2026, demande de l'enseignant : « de temps en temps, un temps de remédiation : chaque élève choisit un élément qui
     le bloque, dans une liste que j'ai définie, et une petite situation lui correspond ; on le retrouve dans le carnet d'entraînement ») :
     liste par activité = paramètre « rem_blocages » (section « Temps de remédiation ») : « Ce qui me bloque | Situation | Je réussis si… », une par ligne
     (défauts BLDEF rédigés par Claude, à adapter). 📡 Leçon en cours → « 🎯 Temps de remédiation » pose v.remt = {id, at, min} ; chaque tablette élève
     ouvre l'écran de choix (une fois par temps lancé). Choix et résultat : magasin eps.blocage.v1 (bl|, synchronisé) =
     {id: classe|jour|clé élève|n° du blocage, k:"bl", app, cls, day, n, i, b (blocage), s (situation), r (0 ❌ · 1 🟠 · 2 ✅ · null = pas encore), at}. */
  var KBL = "eps.blocage.v1";
  var BLDEF = {
    bad: ["J'ai du mal à envoyer mon adversaire au fond du terrain | Dégagé contre le mur de fond : en 2, l'un sert haut, l'autre renvoie en dégagé ; le volant doit tomber dans la zone du fond (derrière la ligne de service double). 10 essais puis on change. | 6 volants sur 10 dans la zone du fond",
      "Je perds le point quand je suis près du filet | Amorti / contre-amorti : en 2, échanges courts au filet, le volant ne doit pas dépasser la ligne de service court. | 8 échanges de suite sans faute",
      "Je ne sais pas quand smasher | Volant haut, je conclus : le partenaire lance le volant haut au milieu du terrain ; je smashe s'il est devant ma tête, sinon je dégage. | 4 bons choix sur 5 (smash quand c'est possible)",
      "Je suis souvent mal placé après ma frappe | Retour au centre : après chaque frappe, je touche le plot du centre avant le volant suivant (partenaire qui lance à gauche, à droite, devant, au fond). | 10 volants frappés en revenant à chaque fois au centre",
      "Je rate mon service | Service ciblé : 3 cerceaux posés dans la zone de service adverse ; je sers court ou long selon le cerceau annoncé. | 7 services réussis sur 10"],
    vol: ["Je n'arrive pas à faire une passe haute précise | Passe à 10 doigts en 2 : je me place sous le ballon et je renvoie au-dessus de la tête de mon partenaire. | 10 passes de suite sans que le ballon ne tombe",
      "Je rate ma réception (manchette) | Manchette vers la cible : le partenaire lance le ballon en cloche, je renvoie en manchette vers un cerceau tenu au-dessus de sa tête. | 6 ballons sur 10 attrapés sans bouger",
      "Je ne fais pas 3 touches dans mon camp | Jeu en 3 touches : réception, passe, renvoi ; le point ne compte que si l'équipe a fait 3 touches. | 3 points construits en 3 touches",
      "Je n'arrive pas à faire passer mon service | Service de plus en plus loin : je sers d'abord à 3 m du filet, puis je recule d'un pas après 2 réussites. | Service réussi depuis la ligne de fond",
      "Je ne sais pas où renvoyer le ballon | Zones libres : 4 zones au sol de l'autre côté ; je renvoie dans la zone où personne ne se trouve. | 5 renvois dans une zone libre"],
    bk: ["Je perds le ballon quand je dribble | Dribble protégé : dans un carré, je dribble en gardant mon corps entre le défenseur et le ballon pendant 20 s. | Ballon gardé 20 s, 3 fois",
      "Je rate mes tirs près du panier | Tir en course : 3 départs (gauche, face, droite), double pas puis tir avec la planche. | 6 paniers sur 10",
      "Je ne trouve pas de partenaire démarqué | 3 contre 1 sur demi-terrain, sans dribble : on fait 5 passes puis on tire. | 3 attaques réussies sur 5 sans perte de balle",
      "Je ne sais pas où me placer en attaque | Appel de balle : à chaque passe, le joueur sans ballon change de place (coupe vers le panier ou s'écarte). | 5 passes reçues après un déplacement",
      "Je laisse passer mon adversaire en défense | Défense en miroir : 1 contre 1 sans tir, je reste entre mon adversaire et le panier. | Adversaire gardé hors de la raquette 3 fois sur 4"],
    esc: ["J'ai peur de grimper haut | Traversée basse : je grimpe à l'horizontale, pieds à moins d'un mètre du sol, un partenaire pare à côté. | Une traversée complète sans poser le pied au sol",
      "Je fatigue vite des bras | Bras tendus : je grimpe une voie facile en gardant les bras tendus dès que je ne bouge pas, je pousse sur les jambes. | Voie finie sans m'asseoir dans le baudrier",
      "Je pose mal mes pieds | Pieds silencieux : sur une voie facile, je pose chaque pied sans bruit, en regardant la prise. | Voie finie avec des pieds silencieux (avis du partenaire)",
      "Je ne sais pas lire la voie avant de grimper | Lecture de voie : au sol, je montre à mon partenaire les prises que je vais prendre, puis je grimpe. | Voie grimpée comme je l'avais lue",
      "Je suis lent pour mousquetonner | Mousquetonnage au sol : dégaines au mur à hauteur d'épaules, je passe la corde vite et dans le bon sens. | 10 mousquetonnages corrects en moins d'une minute"],
    rel: ["Je ralentis au moment de la transmission | Course de vitesse : je cours vite jusqu'au bout de la zone, bras tendu seulement au signal. | 3 transmissions sans ralentir (avis du partenaire)",
      "Je pars trop tôt ou trop tard | Marque de départ : on règle la marque au sol, je pars quand mon partenaire la touche. | 3 transmissions dans la zone",
      "Je fais tomber le témoin | Transmission en marchant puis en trottinant : signal « hop », main ouverte en arrière, témoin posé dans la main. | 10 transmissions sans faire tomber le témoin",
      "Je ne cours pas vite au départ | Départs : 5 départs de 10 m, position de départ choisie, au signal. | Temps sur 10 m amélioré"],
    dan: ["Je n'ose pas me montrer devant les autres | Duo miroir : face à face, l'un mène, l'autre suit, puis on montre à un seul autre duo. | Montré une fois devant un autre duo",
      "J'oublie l'enchaînement | Enchaînement en morceaux : je découpe en 3 parties, je répète chaque partie puis tout. | Enchaînement entier sans arrêt",
      "Mes gestes sont trop petits | Amplifier : je refais un geste en le rendant 2 fois plus grand, avec tout le corps. | 3 gestes transformés vus par l'observateur",
      "Je ne suis pas en rythme avec le groupe | Compter ensemble : on danse en comptant tout haut, puis en silence. | 2 passages ensemble sur les comptes"],
    acro: ["Le porteur n'est pas assez stable | Base solide : position du porteur tenue 5 s, dos plat, appuis écartés, le pareur vérifie. | Position tenue 5 s, 3 fois",
      "Je monte mal sur mon porteur | Montée par étapes : prise de mains, pied sur la zone autorisée (bassin, cuisse), montée avec le pareur. | Montée sans aide du pareur",
      "Je ne tiens pas la figure 3 secondes | Gainage : je tiens la position seul au sol 10 s, puis dans la figure. | Figure tenue 3 s",
      "Je descends mal de la figure | Descente contrôlée : je descends par l'avant, avec le pareur, réception sur 2 pieds. | 3 descentes contrôlées"],
    ct: ["Je n'arrive pas à tenir l'effort jusqu'au bout | Fractionné : 20 s d'effort, 10 s de repos, 4 fois, au rythme que je peux tenir. | Les 4 répétitions au même rythme",
      "Ma technique se dégrade quand je suis fatigué | Moins vite, mieux : je fais l'exercice au niveau en dessous, le partenaire dit Rep ou No rep. | 10 Rep de suite",
      "Je ne sais pas choisir mon niveau | Test de niveau : 30 s à chaque niveau de l'exercice, je garde celui où je fais au moins 8 répétitions propres. | Niveau choisi et noté",
      "Je ne sais pas construire mon entraînement | Mon WOD guidé : 3 exercices du carnet, 1 par groupe musculaire, forme AMRAP 6 min. | WOD écrit et réalisé"],
    step: ["Je perds le rythme de la musique | Pas de base en comptant : 8 temps à voix haute sur le métronome, puis en silence. | 4 × 8 temps sans décalage",
      "J'oublie l'ordre des pas | Bloc par morceaux : je répète les 2 premiers pas, puis j'ajoute le suivant. | Bloc entier sans m'arrêter",
      "Je pose mal le pied sur le step | Pied entier : je pose tout le pied au centre du step, talon compris. | 16 montées sans talon dans le vide (avis du partenaire)",
      "Je m'essouffle trop vite | Tempo adapté : je baisse le tempo du métronome, puis je l'augmente de 4 battements. | Bloc fini au tempo choisi"],
    ori: ["Je n'arrive pas à orienter ma carte | Carte orientée : à chaque changement de direction, je tourne la carte pour qu'elle soit dans le sens du terrain. | 3 balises trouvées sans me tromper de direction",
      "Je ne retrouve pas où je suis sur la carte | Pouce sur la carte : je garde le pouce sur ma position et je l'avance à chaque repère. | Position montrée juste à l'enseignant 3 fois",
      "Je cours trop vite et je me perds | Je ralentis près de la balise : je repère un élément proche (point d'appui) avant d'arriver. | 3 balises sans demi-tour",
      "Je ne sais pas choisir mon itinéraire | Deux chemins : je compare deux itinéraires sur la carte et je choisis le plus sûr. | Itinéraire choisi et expliqué"]
  };
  function blList() { var d = BLDEF[CODE] || ["Ce qui me bloque | Situation pour progresser | Je réussis si…"];
    try { d = window.EPSP ? EPSP.p({ id: "rem_blocages", sec: "Temps de remédiation", label: "🎯 Ce qui peut bloquer un élève : « Ce qui me bloque | Situation | Je réussis si… », une par ligne", type: "list", def: d }) || d : d; } catch (e) {}
    return (d || []).map(function (l) { var p = String(l).split("|").map(function (x) { return x.trim(); }); return p[0] ? { b: p[0], s: p[1] || "", c: p[2] || "" } : null; }).filter(Boolean); }
  function blOf(cls, n, day) { var k = ekey(n); return all(KBL).filter(function (x) { return x.k === "bl" && x.app === CODE && same(x.cls, cls) && ekey(x.n) === k && (!day || x.day === day); }).sort(function (a, b) { return (a.at || 0) - (b.at || 0); }); }
  function blBox(cls, v) { var rq = v.remt, d = today(), R = roster(cls), ch = R.map(function (n) { return { n: n, L: blOf(cls, n, d) }; }), nb = ch.filter(function (x) { return x.L.length; }).length;
    return '<div class="lc-box"><h3 style="margin-top:4px">🎯 Temps de remédiation</h3>' +
      (rq ? '<div class="lc-mut" style="margin:0 0 6px">Lancé à ' + new Date(rq.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + (rq.min ? " · " + rq.min + " min" : "") + " · " + nb + " / " + R.length + " élèves ont choisi</div>" +
          ch.filter(function (x) { return x.L.length; }).map(function (x) { return '<div style="padding:2px 0"><b>' + esc(x.n) + "</b> : " + x.L.map(function (y) { return esc(y.b) + " " + (y.r === 2 ? "✅" : y.r === 1 ? "🟠" : y.r === 0 ? "❌" : "⏳"); }).join(" · ") + "</div>"; }).join("") +
          '<div class="lc-row"><button type="button" class="lc-b s" data-bltstop>⏹ Terminer le temps de remédiation</button></div>'
        : '<p class="lc-mut">Chaque élève choisit sur sa tablette ce qui le bloque, dans ta liste (🎛 Paramètres → Temps de remédiation), et reçoit la situation qui correspond. Tout est gardé dans son carnet d\'entraînement.</p><div class="lc-row"><select class="lc-sel" data-blmin aria-label="Durée">' + [0, 5, 8, 10, 15].map(function (m) { return '<option value="' + m + '"' + (m === 8 ? " selected" : "") + ">" + (m ? m + " min" : "sans minuteur") + "</option>"; }).join("") + '</select><button type="button" class="lc-b p" data-blgo>▶ Lancer le temps de remédiation</button></div>') + "</div>"; }
  function blOpen(V, prev) { css(); var cls = V.cls, L = blList(), o = document.getElementById("lc-bl"); if (o) o.remove();
    o = document.createElement("div"); o.id = "lc-bl"; o.className = "lc-st"; o.style.zIndex = "2147483140"; document.body.appendChild(o);
    var W = whoGet(cls), sel = W.length === 1 ? W[0] : "", pick = -1, day = today();
    function draw() { var R = whoList(cls), h = '<div class="in"><div class="hd"><b>🎯 Temps de remédiation</b><button type="button" data-x>✕ Fermer</button></div>';
      if (!sel) h += '<div class="bk"><h3>👤 Qui es-tu ?</h3><div class="lc-who">' + R.map(function (n, i) { return '<button type="button" data-bn="' + i + '">' + esc(n) + (blOf(cls, n, day).length ? " ✓" : "") + "</button>"; }).join("") + "</div></div>";
      else if (pick < 0) { var mine = blOf(cls, sel, day);
        h += '<div class="bk"><h3>👤 ' + esc(sel) + (W.length === 1 ? "" : ' <button type="button" class="lc-b s" data-bch>Changer</button>') + '</h3><p style="margin:0 0 6px">Qu\'est-ce qui te bloque aujourd\'hui ? Choisis un seul élément.</p>' +
          L.map(function (x, i) { var m = mine.filter(function (y) { return y.i === i; })[0]; return '<button type="button" class="lc-repc' + (m ? " on" : "") + '" data-bp="' + i + '"><b style="font-size:24px;min-width:40px">' + (m ? (m.r === 2 ? "✅" : m.r === 1 ? "🟠" : m.r === 0 ? "❌" : "⏳") : "🎯") + "</b><span>" + esc(x.b) + "</span></button>"; }).join("") + "</div>"; }
      else { var x = L[pick], m = blOf(cls, sel, day).filter(function (y) { return y.i === pick; })[0];
        h += '<div class="lc-row"><button type="button" class="lc-b s" data-bback>← Retour</button></div><div class="bk now"><h3>🎯 ' + esc(x.b) + '</h3><div class="k">🏃 Ma situation</div><div class="lc-pre">' + esc(x.s || "Demande à ton professeur.") + "</div>" + (x.c ? '<div class="k">✅ Je réussis si…</div><div class="lc-pre">' + esc(x.c) + "</div>" : "") +
          '<div class="k">Mon résultat</div><div class="lc-row">' + [[2, "✅ Réussi"], [1, "🟠 En partie"], [0, "❌ Pas encore"]].map(function (r) { return '<button type="button" class="lc-b' + (m && m.r === r[0] ? " p" : "") + '" data-br="' + r[0] + '">' + r[1] + "</button>"; }).join("") + "</div></div>"; }
      o.innerHTML = h + "</div>"; o.style.display = "block";
      o.querySelector("[data-x]").onclick = function () { o.remove(); };
      [].forEach.call(o.querySelectorAll("[data-bn]"), function (b) { b.onclick = function () { sel = R[+b.dataset.bn]; draw(); }; });
      var bc = o.querySelector("[data-bch]"); if (bc) bc.onclick = function () { sel = ""; pick = -1; draw(); };
      var bb = o.querySelector("[data-bback]"); if (bb) bb.onclick = function () { pick = -1; draw(); };
      [].forEach.call(o.querySelectorAll("[data-bp]"), function (b) { b.onclick = function () { pick = +b.dataset.bp; if (!prev) { var x2 = L[pick], id = nn(cls) + "|" + day + "|" + ekey(sel) + "|" + pick, old = get(KBL, id);
        put(KBL, { id: id, k: "bl", app: CODE, cls: cls, day: day, n: sel, i: pick, b: x2.b, s: x2.s, r: old ? old.r : null, at: Date.now(), lec: V.lec || "" }, true); } draw(); }; });
      [].forEach.call(o.querySelectorAll("[data-br]"), function (b) { b.onclick = function () { if (prev) { toast("👁 Aperçu : rien n'est enregistré."); return; } var id = nn(cls) + "|" + day + "|" + ekey(sel) + "|" + pick, it = get(KBL, id); if (!it) return; it.r = +b.dataset.br; it.at = Date.now(); put(KBL, it, true);
        try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} toast("✓ Enregistré dans ton carnet d'entraînement"); if (W.length !== 1) { sel = ""; } pick = -1; draw(); }; }); }
    draw(); }

  /* 📒 Carnet d'entraînement de l'activité (29/11/2026, demande de l'enseignant : « propre à chaque activité : le parcours de l'élève, ce qu'il a fait,
     ses retours sur la réussite des situations, ses choix de remédiation ; en badminton, son profil de badiste ») : lu en direct, rien n'est recopié :
     leçons et situations (eps.lecres), travail en autonomie (<situation>@auto), temps de remédiation (eps.blocage.v1), rôles tenus (eps.lecroles),
     observations reçues (eps.obsnum), puis le bloc propre à l'appli : window.epsCarnetApp(classe, nom) → HTML (Badminton : profil de joueur).
     Pièce utilisable pour l'AFL2 (« carnet d'entraînement ou outil de recueil de données ») : imprimable. */
  function carnetHtml(cls, n) { var k = ekey(n), h = "", S = all(KS).filter(function (o) { return same(o.cls, cls) && (o.ek === k || ekey(String(o.id).split("|")[2] || "") === k); }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); });
    var lab = function (r) { return r === 2 ? "✅" : r === 1 ? "🟠" : r === 0 ? "❌" : "·"; }, dte = function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || "")); return m ? m[3] + "/" + m[2] : esc(d); };
    var nOk = 0, nT = 0, rows = S.map(function (o) { var items = Object.keys(o.r || {}).map(function (q) { var auto = /@auto$/.test(q), base = q.replace(/@auto$/, ""), p = base.split(":"), l = get(KL, p[0]), si = /^s(\d+)$/.exec(p[1] || ""), sit = l && si ? (l.sits || [])[+si[1]] : null;
        var t = sit ? (sit.t || "Situation " + (+si[1] + 1)) : p[1] === "rem" ? "Remise en action" : "Situation"; if (o.r[q] === 2) nOk++; nT++; return { t: t, r: o.r[q], auto: auto, l: l }; });
      var l0 = items.filter(function (x) { return x.l; })[0]; return "<tr><td>" + dte(o.day) + "</td><td>" + esc(l0 ? titreL(l0.l) : "Leçon") + "</td><td>" + items.map(function (x) { return lab(x.r) + " " + esc(x.t) + (x.auto ? " <i>(autonomie)</i>" : ""); }).join("<br>") + "</td></tr>"; }).join("");
    h += '<div class="bk"><h3>🏃 Mon parcours · leçons et situations</h3>' + (rows ? '<div style="font-size:15px;margin:0 0 6px">' + S.length + " leçon(s) · " + nOk + " situation(s) réussie(s) sur " + nT + '</div><table class="lc-tb"><tr><th>Jour</th><th>Leçon</th><th>Mes résultats</th></tr>' + rows + "</table>" : '<p class="lc-mut">Pas encore de résultat noté sur la tablette.</p>') + "</div>";
    var B = all(KBL).filter(function (x) { return x.k === "bl" && x.app === CODE && same(x.cls, cls) && ekey(x.n) === k; }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); });
    h += '<div class="bk"><h3>🎯 Mes temps de remédiation</h3>' + (B.length ? B.map(function (x) { return '<div style="padding:4px 0">' + dte(x.day) + " · " + lab(x.r) + " <b>" + esc(x.b) + "</b>" + (x.s ? '<div class="lc-mut" style="margin:2px 0 0">' + esc(x.s) + "</div>" : "") + "</div>"; }).join("") : '<p class="lc-mut">Aucun temps de remédiation pour l\'instant.</p>') + "</div>";
    var RO = []; all(KRO).forEach(function (o) { if (!same(o.cls, cls)) return; Object.keys(o.who || {}).forEach(function (nm) { if (ekey(nm) === k) RO.push(dte(o.day) + " : " + (o.who[nm] || []).join(", ")); }); });
    if (RO.length) h += '<div class="bk"><h3>🎭 Mes rôles</h3><div class="lc-pre">' + esc(RO.join("\n")) + "</div></div>";
    try { var ob = typeof obsMineHtml === "function" ? obsMineHtml(cls, n) : ""; if (ob) h += '<div class="bk"><h3>👀 Ce que mes camarades ont observé</h3>' + ob + "</div>"; } catch (e) {}
    try { var ap = typeof window.epsCarnetApp === "function" ? window.epsCarnetApp(cls, n) : ""; if (ap) h += '<div class="bk">' + ap + "</div>"; } catch (e) {}
    return h; }
  function carnetOpen(o0) { css(); o0 = o0 || {}; var C = classes(), cls = o0.cls || (cur() && cur().nom) || (C.length === 1 ? C[0] : ""), n = o0.nom || "", W, o = document.getElementById("lc-cnt"); if (o) o.remove();
    o = document.createElement("div"); o.id = "lc-cnt"; o.className = "lc-st"; o.style.zIndex = "2147481600"; document.body.appendChild(o);
    var INL = isT() ? inl(o, "Carnets d'entraînement") : { on: false }; if (!INL.on) o.style.zIndex = "2147481600";
    function draw() { var h = '<div class="in"><div class="hd"><b>📒 Carnet d\'entraînement · ' + esc(NOM) + "</b>" + (n ? '<button type="button" data-cprt>🖨 Imprimer</button>' : "") + '<button type="button" data-x>✕ Fermer</button></div>';
      if (!cls) h += '<div class="bk"><h3>Ta classe</h3><div class="lc-who">' + C.map(function (c, i) { return '<button type="button" data-ccl="' + i + '">' + esc(c) + "</button>"; }).join("") + "</div></div>";
      else if (!n) { W = isT() ? roster(cls) : whoList(cls); h += '<div class="bk"><h3>👤 ' + (isT() ? "Quel élève ?" : "Qui es-tu ?") + '</h3><div class="lc-who">' + W.map(function (x, i) { return '<button type="button" data-cnm="' + i + '">' + esc(x) + "</button>"; }).join("") + "</div></div>"; }
      else h += '<div class="bk"><h3>👤 ' + esc(n) + " · " + esc(cls) + ' <button type="button" class="lc-b s" data-cch>Changer</button></h3></div>' + carnetHtml(cls, n) + phCarnet(cls, n);
      o.innerHTML = h + "</div>"; o.style.display = "block";
      o.querySelector("[data-x]").onclick = function () { o.remove(); };
      [].forEach.call(o.querySelectorAll("[data-ccl]"), function (b) { b.onclick = function () { cls = C[+b.dataset.ccl]; draw(); }; });
      [].forEach.call(o.querySelectorAll("[data-cnm]"), function (b) { b.onclick = function () { n = W[+b.dataset.cnm]; draw(); }; });
      var cc = o.querySelector("[data-cch]"); if (cc) cc.onclick = function () { n = ""; draw(); };
      var cp = o.querySelector("[data-cprt]"); if (cp) cp.onclick = function () { printDoc(printPage('<div class="lc-cnp"><h1>📒 Carnet d\'entraînement · ' + esc(NOM) + "</h1><h2>" + esc(n) + " · " + esc(cls) + "</h2>" + carnetHtml(cls, n) + "</div>"), "Carnet d'entraînement · " + n); }; }
    draw(); }
  (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "📒", label: "Mon carnet d'entraînement", sub: "Mes leçons, mes réussites, mes remédiations", when: function () { return true; }, open: function () { carnetOpen({}); } });
  /* 🏟 Scores en direct de tous les terrains (04/12/2026) : window.epsLiveScores(classe) des applis à matchs (Volley, Badminton, Basket)
     → [{ter, a, b, sa, sb, live, t0, info}] ; encadré dans 📡 Leçon en cours et plein écran qui se met à jour seul (3 s). */
  function scoresList(cls) { try { return typeof window.epsLiveScores === "function" ? (window.epsLiveScores(cls) || []) : null; } catch (e) { return []; } }
  function scoresHtml(L, big) { if (!L.length) return '<p class="lc-mut" style="margin:0">Aucun match aujourd\'hui pour l\'instant : les scores apparaissent dès qu\'une tablette compte un match.</p>';
    L = L.slice().sort(function (a, b) { return (b.live ? 1 : 0) - (a.live ? 1 : 0) || (a.ter || 99) - (b.ter || 99) || (b.t0 || 0) - (a.t0 || 0); });
    return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(' + (big ? 300 : 220) + 'px,1fr));gap:0">' + L.map(function (m) { var w = !m.live && m.sa !== m.sb ? (m.sa > m.sb ? "a" : "b") : "";
      return '<div style="border:2px solid ' + (m.live ? "#C0392B" : "#E6E1D6") + ';margin:0 -2px -2px 0;padding:' + (big ? "14px" : "8px 10px") + ';background:#fff"><div style="font:800 ' + (big ? 16 : 13) + 'px system-ui;color:' + (m.live ? "#C0392B" : "#6A6F78") + '">' + (m.live ? "● EN COURS" : "✓ Terminé") + (m.ter ? " · Terrain " + m.ter : "") + (m.info ? " · " + esc(m.info) : "") + "</div>" +
        '<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;margin-top:4px"><b style="font-size:' + (big ? 22 : 15) + 'px;' + (w === "a" ? "color:#1E8449" : "") + '">' + esc(m.a) + '</b><b style="font:900 ' + (big ? 44 : 24) + 'px system-ui;font-variant-numeric:tabular-nums">' + (m.sa == null ? 0 : m.sa) + " – " + (m.sb == null ? 0 : m.sb) + '</b><b style="font-size:' + (big ? 22 : 15) + "px;text-align:right;" + (w === "b" ? "color:#1E8449" : "") + '">' + esc(m.b) + "</b></div></div>"; }).join("") + "</div>"; }
  /* 👀 Observation croisée (05/12/2026, demande de l'enseignant ; sur le modèle de l'acrosport) : un groupe observe un autre groupe sur sa tablette,
     avec la grille de coévaluation de l'activité (Évaluation › 🙋 Coévaluation : la tienne, ou celle de l'évaluation) ; chaque relevé va dans la
     coévaluation de l'élève observé (eps.coeval.v1 → proposition de note, référentiel, carnet). v.obsx = {at, p:{n° groupe observateur: n° groupe observé}}. */
  function obsxCrits() { try { return window.EPSE && EPSE.coeval ? EPSE.coeval.crits(CODE) || [] : []; } catch (e) { return []; } }
  function obsxBox(cls, v) { var G = (v.grp && v.grp.g) || []; if (G.length < 2) return ""; var X = v.obsx, CR = obsxCrits(), B = "border-radius:0;margin:0 -1px -1px 0";
    return '<div class="lc-box" data-dup><h3 style="margin-top:4px">👀 Observation croisée entre groupes</h3>' +
      (CR.length ? '<p class="lc-mut" style="margin:0 0 6px">Un groupe observe un autre groupe sur sa tablette avec ta grille de coévaluation (' + CR.length + " critère" + (CR.length > 1 ? "s" : "") + ") ; les relevés vont dans la coévaluation de chaque élève observé.</p>" : '<p class="lc-warn">Crée d\'abord ta grille de coévaluation (ou reprends celle de l\'évaluation).</p>') +
      '<div class="lc-row">' + (CR.length ? '<button type="button" class="lc-b s' + (X && X.m === "bin" ? " p" : "") + '" data-oxm="bin" style="' + B + '">👥 En binômes (1↔2, 3↔4…)</button><button type="button" class="lc-b s' + (X && X.m === "rot" ? " p" : "") + '" data-oxm="rot" style="' + B + '">🔁 En rotation (1→2→3→…→1)</button>' + (X ? '<button type="button" class="lc-b s" data-oxm="off" style="' + B + '">⏹ Arrêter</button>' : "") : "") + '<button type="button" class="lc-b s" data-oxg style="' + B + '">✎ Grille de coévaluation</button></div>' +
      (X ? '<div class="lc-mut" style="margin-top:6px">' + Object.keys(X.p).map(function (a) { return "👀 " + esc(gNom(v, +a)) + " observe " + esc(gNom(v, X.p[a])); }).join("<br>") + "</div>" : "") + "</div>"; }
  function obsxSet(cls, m) { var v = live(cls), n = (v && v.grp && v.grp.g || []).length; if (m === "off") { liveSet(cls, function (x) { delete x.obsx; }); return; } var p = {};
    for (var i = 0; i < n; i++) { if (m === "bin") { var j = i % 2 ? i - 1 : i + 1; p[i] = j < n ? j : (i === n - 1 && n > 1 ? 0 : i); } else p[i] = (i + 1) % n; }
    liveSet(cls, function (x) { x.obsx = { at: Date.now(), m: m, p: p }; }); toast("👀 Observation croisée envoyée aux tablettes"); }
  function obsxOpen(V, gi) { var tg = V.obsx && V.obsx.p[gi]; if (tg == null || !V.grp.g[tg]) return; var CR = obsxCrits(), M = V.grp.g[tg].filter(function (n) { return !isAbs(V.cls, n); }), i = 0, EV = {};
    if (!CR.length || !window.EPSE || !EPSE.coeval || !EPSE.coeval.add) { popC("ox", COL, "👀 Observation", "<p>La grille d'observation n'est pas prête : demandez au professeur.</p>", "OK", function () {}); return; }
    phCss(); var o = document.getElementById("lc-obsx"); if (o) o.remove(); o = document.createElement("div"); o.id = "lc-obsx"; o.style.cssText = "position:fixed;inset:0;z-index:2147483400;background:#F4F2EC;display:flex;flex-direction:column;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none"; document.body.appendChild(o);
    var obs = gNom(V, gi) + " · " + new Date().toLocaleDateString("fr-FR"), DC = ["#E57373", "#F0A04B", "#7CB342", "#2E7D4F"];
    var dw = function () { var n = M[i], ev = EV[n] = EV[n] || {}, ok = CR.every(function (c) { return ev[c.id]; });
      o.innerHTML = '<div style="display:flex;align-items:center;padding:10px 12px;background:#fff;border-bottom:1.5px solid #E6E1D6"><b style="flex:1">👀 ' + esc(gNom(V, gi)) + " observe " + esc(gNom(V, tg)) + " · " + (i + 1) + " / " + M.length + '</b><button type="button" data-ox style="min-height:48px;padding:0 16px;border:1.5px solid #C9C3B6;background:#fff;border-radius:0;font:800 16px system-ui">✕ Fermer</button></div>' +
        '<div style="display:flex;flex-wrap:wrap;padding:6px 12px 0">' + M.map(function (x, k) { var d = EV[x] && CR.every(function (c) { return EV[x][c.id]; }); return '<button type="button" data-oxi="' + k + '" style="min-height:44px;padding:0 12px;margin:0 -1.5px -1.5px 0;border:1.5px solid #C9C3B6;border-radius:0;font:700 14px system-ui;background:' + (k === i ? "#14171C;color:#fff" : d ? "#E7F5EC;color:#1E7B45" : "#fff;color:#14171C") + '">' + (d ? "✓ " : "") + esc(x) + "</button>"; }).join("") + "</div>" +
        '<div style="flex:1;overflow:auto;padding:12px 14px"><div style="font:900 clamp(1.6rem,5vw,2.6rem)/1.1 system-ui;margin:4px 0 12px">' + esc(n) + "</div>" +
        CR.map(function (c) { var d = ev[c.id] ? ev[c.id].d : -1; return '<div style="margin:0 0 14px"><div style="font:800 18px system-ui;margin:0 0 6px">' + esc(c.nom) + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0">' + [0, 1, 2, 3].map(function (k) { var on = d === k; return '<button type="button" data-oxd="' + esc(c.id) + "|" + k + '" style="min-height:70px;margin:0 -1.5px 0 0;padding:6px;border:2px solid ' + (on ? DC[k] : "#C9C3B6") + ";background:" + (on ? DC[k] : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';border-radius:0;font:800 14px/1.2 system-ui">' + esc((c.desc || [])[k] || "Degré " + (k + 1)) + "</button>"; }).join("") + "</div></div>"; }).join("") + "</div>" +
        '<button type="button" data-oxs style="min-height:72px;border:0;border-radius:0;background:' + (ok ? "#1E8449" : "#B8BDC6") + ';color:#fff;font:900 20px system-ui"' + (ok ? "" : " disabled") + ">" + (ok ? "💾 Enregistrer " + esc(n) + (i < M.length - 1 ? " · élève suivant ▶" : " · terminé") : "Pose un degré pour chaque critère") + "</button>";
      o.querySelector("[data-ox]").onclick = function () { o.remove(); };
      [].forEach.call(o.querySelectorAll("[data-oxi]"), function (b) { b.onclick = function () { i = +b.dataset.oxi; dw(); }; });
      [].forEach.call(o.querySelectorAll("[data-oxd]"), function (b) { b.onclick = function () { var p = b.dataset.oxd.split("|"); ev[p[0]] = { d: +p[1], pos: .5 }; dw(); }; });
      var sv = o.querySelector("[data-oxs]"); if (sv && ok) sv.onclick = function () { try { EPSE.coeval.add(CODE, V.cls, n, obs, JSON.parse(JSON.stringify(ev)), EPSE.coeval.grid(CODE).src || "own"); } catch (e) {} toast("✓ Observation de " + n + " enregistrée"); if (i < M.length - 1) { i++; dw(); } else { o.remove(); popC("oxf", COL, "👀 Observation terminée", "<p>Merci ! Vos observations sont envoyées au professeur.</p>", "👍", function () {}); } }; };
    dw(); }
  function scoresBox(cls) { var L = scoresList(cls); if (L === null) return ""; return '<div class="lc-box" data-dup><div class="lc-row" style="margin:0 0 6px;align-items:center"><h3 style="margin:0;flex:1">🏟 Scores de tous les terrains</h3><button type="button" class="lc-b s p" data-scfull>⛶ Plein écran</button></div>' + scoresHtml(L) + "</div>"; }
  function scoresFull(cls) { var md = document.createElement("div"); md.style.cssText = "position:fixed;inset:0;z-index:2147483300;background:#F4F2EC;display:flex;flex-direction:column;font-family:system-ui,sans-serif";
    var dw = function () { md.innerHTML = '<div style="display:flex;align-items:center;padding:10px 14px;background:#14171C;color:#fff"><b style="flex:1;font-size:20px">🏟 ' + esc(cls) + " · scores en direct</b><span style=\"margin-right:12px;color:#A9AEB8\">" + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + '</span><button type="button" data-x style="min-height:48px;padding:0 16px;border:0;border-radius:3px;font:800 16px system-ui">✕ Fermer</button></div><div style="flex:1;overflow:auto;padding:12px">' + scoresHtml(scoresList(cls) || [], 1) + "</div>"; md.querySelector("[data-x]").onclick = function () { clearInterval(t); md.remove(); }; };
    document.body.appendChild(md); dw(); var t = setInterval(dw, 3000); }
  function drawLive() { try { phCss(); } catch (e) {}
    if (!OV || OV.style.display === "none" || TAB !== "live") return;
    var C = classes(); if (!LIVECLS) { var c0 = cur(); LIVECLS = all(KV).filter(function (v) { return v.on; }).map(function (v) { return v.cls; })[0] || edtClass() || recentCls() || (c0 && c0.nom) || C[0] || ""; }
    var cls = LIVECLS, v = live(cls), on = v && v.on, L = lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, cls); }), lec = on && lecOf(v);
    var h = (LIVEMIN && !PH ? '<div class="lc-row" style="margin-bottom:10px"><button type="button" class="lc-b p" data-minback>← Suivi</button><h2 style="margin:0">Appel, matériel, groupes, rôles, rangement · ' + esc(cls) + "</h2></div>" + (on ? "" : '<p class="lc-mut">Démarre la leçon dans Suivi pour le matériel, les groupes du jour, les rôles et le rangement.</p>')
      : '<h2>📅 Leçon du jour</h2><p class="lc-mut">Aperçu de la fiche du jour, groupes, rôles, matériel, puis ▶ Démarrer (l\'appel se fait dans 📡 Suivi) ; pendant la leçon : messages en grand avec un son, minuteur, étape, rangement. On le retrouve dans 📡 Suivi.</p>') +
      '<div class="lc-row" data-dup><b>Classe</b>' + clsPick(C, cls, on) + (on ? '<span class="lc-tag ok">● en cours depuis ' + Math.max(1, Math.round((Date.now() - v.st) / 6e4)) + " min</span>" + (v.ns ? '<span class="lc-tag">📵 sans tablettes</span>' : "") : "") + "</div>";
    if (!on) h += jBox(cls); /* 04/12/2026 : les leçons préparées d'abord */
    /* 📅 Leçon du jour (06/12/2026, demande de l'enseignant) : plus d'appel ici (il se fait dans 📡 Suivi → 👥 Appel et groupes),
       à la place un aperçu de la leçon du jour (ou de la prochaine) avec ✎ Modifier la fiche ; l'appel reste dans le Suivi (PH / LIVEMIN) */
    h += (PH || LIVEMIN) ? appelBox(cls, on) : jPrev(cls, on && lec);
    try { if (window.EPSD && EPSD.note) { var np = EPSD.note.get(cls); h += '<div class="lc-box"><h3 style="margin-top:4px">📝 Note pour la prochaine fois' + (np && np.t ? " · 1" : "") + '</h3><textarea data-np rows="2" maxlength="400" aria-label="Note pour la prochaine fois" placeholder="Ex. : reprendre le service, rappeler les tenues… Elle réapparaît sur l\'accueil au prochain cours de la classe." style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:8px;border:2px solid #E6E1D6;border-radius:6px;background:' + (np && np.t ? "#FFF8D6" : "#fff") + '">' + esc(np ? np.t : "") + "</textarea>" + (np && np.t && np.d ? '<p class="lc-mut" style="margin:4px 0 0">Notée le ' + esc(fr(np.d)) + ".</p>" : "") + "</div>"; } } catch (e) {}
    if (!on) h += (stoppedAt(v) ? '<div class="lc-row" data-dup><button type="button" class="lc-b" data-eps-lres="' + esc(cls) + '">↩ Reprendre la leçon arrêtée à ' + hhmm(v.stopAt) + "</button></div>" : "");
    else {
      var parts = [["", "—"], ["ech", "🔥 Échauffement"]].concat(((lec && lec.sits) || [{}, {}]).map(function (s, i) { return ["s" + i, "🏃 Situation " + (i + 1)]; })).concat([["rem", "🏆 Remise en action"], ["bilan", "💬 Bilan"]]);
      h += '<div class="lc-box" data-dup><b>' + (lec ? esc(titreL(lec)) : "Sans fiche de leçon") + '</b><div class="lc-row">' + parts.map(function (p) { return '<button type="button" class="lc-b s' + (v.part === p[0] ? " p" : "") + '" data-part="' + p[0] + '">' + p[1] + "</button>"; }).join("") + '</div><p class="lc-mut">Étape mise en avant sur les tablettes élèves.</p></div>' +
        matBox(cls, lec, (v.grp && v.grp.g && v.grp.g.length) || nGroupes(lec)) +
        '<div class="lc-box"><h3 style="margin-top:4px">👥 Groupes du jour</h3>' + (v.grp && v.grp.g && v.grp.g.length ? v.grp.g.map(function (g, i) { return '<div class="lc-row" style="align-items:flex-start;margin:4px 0"><b style="min-width:86px">' + esc(gNom(v, i)) + '</b><span style="flex:1">' + esc(g.join(", ") || "—") + ' <small class="lc-mut">(' + g.length + ")</small></span>" + gtabSel(v, i) + "</div>"; }).join("") + '<p class="lc-mut">📱 Tablette attribuée : elle garde son groupe (« ✓ Fini » ne la rend pas) ; sans tablette attribuée, la tablette revient au choix des élèves.</p>' +
          (v.grp.disp && v.grp.disp.length ? '<div class="lc-mut">🩹 Dispensés (rôles : observateur, arbitre, chrono…) : ' + esc(v.grp.disp.join(", ")) + "</div>" : "") + '<p class="lc-mut">Affichés sur les tablettes élèves. ' + ((v.grp.lib ? v.grp.lib + " (🧩 Niveaux & groupes)." : { hasard: "Au hasard.", melange: "Niveaux mélangés (d'après ton classement et tes évaluations).", niveau: "Groupes de niveau (d'après ton classement et tes évaluations).", affinite: "Par affinités.", casser: "En cassant les habitudes." }[v.grp.mode]) || "") + (v.grp.sans ? " Faute d'évaluation de leçon pour cette classe, ils ont été faits au hasard." : "") + "</p>"
          : '<p class="lc-mut">Formés avec les présents qui pratiquent (' + pratiquants(cls).length + ").</p>") +
        '<div class="lc-row"><select class="lc-sel" data-gn aria-label="Nombre de groupes">' + [2, 3, 4, 5, 6, 7, 8, 10, 12].map(function (n) { return '<option value="' + n + '"' + (n === ((v.grp && v.grp.g && v.grp.g.length) || nGroupes(lec) || 4) ? " selected" : "") + ">" + n + " groupes</option>"; }).join("") + '</select><select class="lc-sel" data-gm aria-label="Façon de former les groupes">' + [["hasard", "Au hasard"], ["melange", "Niveaux mélangés"], ["niveau", "Groupes de niveau"]].concat(window.EPSGR ? [["affinite", "Par affinités"], ["casser", "Casser les habitudes"]] : []).map(function (m) { return '<option value="' + m[0] + '"' + ((v.grp && v.grp.mode) === m[0] ? " selected" : "") + ">" + m[1] + "</option>"; }).join("") +
        '</select><button type="button" class="lc-b s p" data-gmk>' + (v.grp && v.grp.g ? "↻ Refaire" : "Former les groupes") + "</button>" + '<button type="button" class="lc-b s" data-gniv>🧩 Classement & affinités</button>' + (!(v.grp && v.grp.g) && v.prev && (v.prev.grp || v.prev.roles) ? '<button type="button" class="lc-b s" data-gprev>📋 Reprendre l\'organisation du ' + new Date(v.prev.at).toLocaleDateString("fr-FR", { day: "numeric", month: "numeric" }) + "</button>" : "") + (v.grp && v.grp.g ? '<button type="button" class="lc-b s" data-ged>✏ Modifier</button><button type="button" class="lc-b s" data-gsay>📣 Annoncer</button><button type="button" class="lc-b s" data-gdel>Effacer</button>' : "") + "</div></div>" +
        (on ? '<div class="lc-box"><h3 style="margin-top:4px">🎭 Rôles du jour</h3><div class="lc-mut" style="margin:0 0 6px">Touche les rôles à utiliser aujourd\'hui (catalogue modifiable dans 🎛 Paramètres → Rôles).</div><div class="lc-row">' + rolesCat().map(function (t, i) { var r = roleSplit(t), act = ((v.roles && v.roles.on) || []).indexOf(r.n) >= 0; return '<button type="button" class="lc-b s' + (act ? " p" : "") + '" data-role="' + i + '" title="' + esc(r.m) + '">' + (act ? "✓ " : "") + esc(r.n) + "</button>"; }).join("") + "</div>" +
          (v.roles && (v.roles.on || []).length ? '<div class="lc-row"><button type="button" class="lc-b" data-rot>↻ Faire tourner les rôles</button></div>' + (function () { var W = v.roles.who || {}; return Object.keys(W).map(function (n) { return '<div style="padding:2px 0">🎭 <b>' + esc(W[n]) + "</b> : " + esc(n) + "</div>"; }).join(""); })() : "") + "</div>" : "") +
        repBox(cls, v) + blBox(cls, v) + scoresBox(cls) + obsxBox(cls, v) + (function () { var h = window.EPSD && EPSD.sigStrip ? EPSD.sigStrip(cls) : ""; return h ? '<div class="lc-box" data-dup><h3 style="margin-top:4px">🚦 Groupes : signaux et ⏱ temps de pratique</h3>' + h + '<p class="lc-mut" style="margin:6px 0 0">🟢 ça va · 🟠 on bloque · 🔴 besoin du prof · ⏱ pratique effective (et part du temps de leçon), comptés sur les tablettes des groupes.</p></div>' : ""; })() +
        '<div class="lc-box" data-dup><h3 style="margin-top:4px">📣 Message ' + (v.grp && v.grp.g && v.grp.g[mto()[cls]] ? "au groupe « " + esc(gNom(v, mto()[cls])) + " »" : "à toutes les tablettes") + "</h3>" + (v.grp && v.grp.g && v.grp.g.length ? '<div class="lc-seg" style="display:flex;flex-wrap:wrap;margin:0 0 6px">' + [-1].concat(v.grp.g.map(function (_, i) { return i; })).map(function (i) { var on = (mto()[cls] == null ? -1 : mto()[cls]) === i; return '<button type="button" data-mto="' + i + '" class="' + (on ? "on" : "") + '">' + (i < 0 ? "Tous" : esc(gNom(v, i))) + "</button>"; }).join("") + "</div>" : "") + '<div class="lc-row">' + qmsgs().map(function (t) { return '<button type="button" class="lc-b s" data-q="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") +
        '</div><div class="lc-row"><input class="lc-sel" data-mt style="flex:1;min-width:220px" placeholder="Ton message…">' + ((window.SpeechRecognition || window.webkitSpeechRecognition) ? '<button type="button" class="lc-b s" data-dict>🎤</button>' : "") + '<button type="button" class="lc-b p" data-send>📣 Envoyer</button></div>' +
        (v.msgs || []).slice(-3).reverse().map(function (x) { return '<div class="lc-mut">' + new Date(x.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + " · " + esc(x.t) + "</div>"; }).join("") + "</div>" +
        '<div class="lc-box" data-dup><h3 style="margin-top:4px">⏱ Minuteur</h3><div class="lc-row"><input class="lc-sel" data-tl placeholder="Intitulé (facultatif)" value="' + esc((v.tim && v.tim.lab) || "") + '">' + [1, 2, 3, 5, 8, 10, 15, 20].map(function (n) { return '<button type="button" class="lc-b s" data-tm="' + n + '">' + n + " min</button>"; }).join("") + (v.tim ? '<button type="button" class="lc-b s" data-tstop>⏹ Arrêter</button>' : "") + "</div>" +
          '<div class="lc-row"><b>🔁 Rotations</b><input class="lc-sel" data-rn type="number" min="2" max="12" value="' + EPSP.p({ id: "rot_n", sec: "Leçon en cours", label: "Rotations : nombre de passages par défaut", type: "number", def: 4 }) + '" style="width:70px" aria-label="Nombre de rotations"> × <input class="lc-sel" data-rm type="number" min="1" max="30" value="' + EPSP.p({ id: "rot_min", sec: "Leçon en cours", label: "Rotations : minutes par passage par défaut", type: "number", def: 6 }) + '" style="width:70px" aria-label="Minutes par rotation"> min<button type="button" class="lc-b s" data-rgo>▶ Lancer sur toutes les tablettes</button></div>' +
          (v.tim ? '<div class="lc-mut" data-tleft></div>' : "") + "</div>";
      var R = rang(cls), pr = proposal(R, cls);
      h += '<div class="lc-box"><h3 style="margin-top:4px">🧹 Rangement</h3>' + (R && R.g && R.g.length ? R.g.map(function (g, i) { var lst = (R.h || []).filter(function (x) { return x.g === i; }).sort(function (a, b) { return b.at - a.at; })[0];
        return '<div class="lc-row" style="align-items:flex-start"><b style="min-width:86px">Groupe ' + (i + 1) + (i === pr ? " 👉" : "") + '</b><span style="flex:1">' + (g.map(function (n) { return isAbs(cls, n) ? '<s style="color:#6A6F78">' + esc(n) + "</s>" : esc(n); }).join(", ") || "—") + (g.length && g.filter(function (n) { return !isAbs(cls, n); }).length < 2 ? ' <b style="color:#C0392B">⚠ ' + g.filter(function (n) { return !isAbs(cls, n); }).length + " présent</b>" : "") + '<br><small class="lc-mut">' + (lst ? "a rangé le " + esc(hm(lst.at)) + " (" + esc(lst.app) + ")" : "n'a pas encore rangé") + '</small></span><button type="button" class="lc-b s' + (i === pr ? " p" : "") + '" data-rg="' + i + '">🧹 Range aujourd\'hui</button></div>'; }).join("") +
        '<p class="lc-mut">👉 = proposition (le groupe qui n\'a pas rangé depuis le plus longtemps, toutes activités confondues). ' + ((v.rang && v.rang.g != null) ? "Aujourd'hui : groupe " + (v.rang.g + 1) + "." : "") + "</p>" : '<p class="lc-mut">Pas encore de groupes de rangement pour cette classe.</p>') +
        '<div class="lc-row"><select class="lc-sel" data-ng>' + [2, 3, 4, 5, 6].map(function (n) { return "<option" + (n === ((R && R.g && R.g.length) || 4) ? " selected" : "") + ">" + n + "</option>"; }).join("") + '</select><button type="button" class="lc-b s" data-mk>' + (R && R.g ? "↻ Refaire les groupes" : "Former les groupes") + "</button>" + (R && R.g ? '<button type="button" class="lc-b s" data-edg>✏ Modifier</button>' : "") + "</div>" +
        ((R && R.h && R.h.length) ? '<details><summary class="lc-mut">Trace des rangements</summary>' + R.h.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 30).map(function (x) { return '<div class="lc-mut">' + esc(hm(x.at)) + " · groupe " + (x.g + 1) + " · " + esc(x.app) + "</div>"; }).join("") + "</details>" : "") + "</div>" +
        '<div class="lc-row" data-dup>' + (window.EPST && EPST.openVue ? '<button type="button" class="lc-b p" data-vue>👁 Voir côté élève</button>' : "") + '<button type="button" class="lc-b" data-offrx title="Le wifi est tombé : lire avec la caméra les QR codes d\'une tablette de groupe">📷 Recevoir sans réseau</button><button type="button" class="lc-b" data-stop style="border-color:#C0392B;color:#C0392B">⏹ Terminer la leçon</button></div>';
    }
    var el = shell(h); foldBoxes(el); OV.classList.toggle("lc-min", !!LIVEMIN);
    var npf = el.querySelector("[data-np]"); if (npf) { var npT = 0, npS = function () { clearTimeout(npT); try { EPSD.note.set(cls, npf.value.trim()); } catch (e) {} }; npf.oninput = function () { clearTimeout(npT); npT = setTimeout(npS, 800); }; npf.onchange = npS; }
    if (LIVEMIN) { [].forEach.call(el.querySelectorAll("[data-dup]"), function (n) { n.style.display = "none"; }); var mb = el.querySelector("[data-minback]"); if (mb) mb.onclick = function () { close(); try { if (window.epsCtlOwn) window.epsCtlOwn.open(cls); } catch (e) {} }; }
    try { phDecor(el, cls, v); } catch (e) { console.warn(e); }
    var lcs = el.querySelector("[data-cls]"); if (lcs) lcs.onchange = function () { LIVECLS = this.value; CLS_ALL = 0; drawLive(); };
    var lca = el.querySelector("[data-clsall]"); if (lca) lca.onclick = function () { CLS_ALL = 1; drawLive(); };
    bindAppel(el, cls, drawLive);
    if (!on) jBind(el, cls);
    el.querySelectorAll("[data-jpfi]").forEach(function (b) { b.onclick = function () { EDIT = b.dataset.jpfi; TAB = "plan"; draw(); }; });
    if (!on) return;
    var gm = el.querySelector("[data-gmk]"); if (gm) gm.onclick = function () { if (!pratiquants(cls).length) { alert("Aucun élève présent dans la liste de cette classe."); return; } var W = makeWork(cls, +el.querySelector("[data-gn]").value, el.querySelector("[data-gm]").value); try { window.epsGroupesLog && epsGroupesLog(APP, cls, W.g, "jour"); } catch (e) {} liveSet(cls, function (x) { x.grp = W; }); };
    var gnv = el.querySelector("[data-gniv]"); if (gnv) gnv.onclick = function () { grOpen(cls, "grp"); };
    var gp = el.querySelector("[data-gprev]"); if (gp) gp.onclick = function () { liveSet(cls, function (x) { var P = x.prev || {}; if (P.grp) x.grp = JSON.parse(JSON.stringify(P.grp)); if (P.roles) x.roles = JSON.parse(JSON.stringify(P.roles)); }); toast("📋 Groupes et rôles de la dernière leçon repris : vérifie les absents."); };
    var gd = el.querySelector("[data-gdel]"); if (gd) gd.onclick = function () { liveSet(cls, function (x) { x.grp = null; }); };
    el.querySelectorAll("[data-gtab]").forEach(function (se) { se.onchange = function () { var i = +se.dataset.gtab, id = se.value; liveSet(cls, function (x) { var G = x.gtab = x.gtab || {}; Object.keys(G).forEach(function (k) { if (G[k] === i || k === id) delete G[k]; }); if (id) G[id] = i; }); }; });
    var gs = el.querySelector("[data-gsay]"); if (gs) gs.onclick = function () { sendMsg(cls, "👥 Groupes du jour\n" + v.grp.g.map(function (g, i) { return "Groupe " + (i + 1) + " : " + g.join(", "); }).join("\n")); };
    var ge = el.querySelector("[data-ged]"); if (ge) ge.onclick = function () { var md = document.createElement("div"); md.className = "lc-modal";
      md.innerHTML = '<div><h2>✏ Groupes du jour · ' + esc(cls) + '</h2><p class="lc-mut">Un groupe par cadre, noms séparés par des virgules.</p>' + v.grp.g.map(function (g, i) { return '<label class="lc-f"><span>Groupe ' + (i + 1) + '</span><textarea data-g="' + i + '">' + esc(g.join(", ")) + "</textarea></label>"; }).join("") + '<div class="lc-row"><button type="button" class="lc-b p" data-ok>Enregistrer</button><button type="button" class="lc-b" data-c>Annuler</button></div></div>';
      document.body.appendChild(md); md.querySelector("[data-c]").onclick = function () { md.remove(); };
      md.querySelector("[data-ok]").onclick = function () { var G = v.grp.g.map(function (_, i) { return md.querySelector('[data-g="' + i + '"]').value.split(",").map(function (s) { return s.trim(); }).filter(Boolean); }); md.remove(); try { window.epsGroupesLog && epsGroupesLog(APP, cls, G, "jour"); } catch (e) {} liveSet(cls, function (x) { x.grp = Object.assign({}, x.grp, { g: G }); }); }; };
    el.querySelectorAll("[data-part]").forEach(function (b) { b.onclick = function () { liveSet(cls, function (x) { x.part = b.dataset.part; }); }; });
    el.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { sendMsg(cls, b.dataset.q); }; });
    var ofr = el.querySelector("[data-offrx]"); if (ofr) ofr.onclick = function () { if (window.EPSD && EPSD.offRecv) EPSD.offRecv(); };
    el.querySelectorAll("[data-oxm]").forEach(function (b) { b.onclick = function () { obsxSet(cls, b.dataset.oxm); }; });
    var oxg = el.querySelector("[data-oxg]"); if (oxg) oxg.onclick = function () { try { EPSE.coeval.edit({ app: CODE, nom: NOM, color: COL, cls: cls }); } catch (e) { alert("Module d'évaluation en cours de chargement : réessaie."); } };
    var scf = el.querySelector("[data-scfull]"); if (scf) scf.onclick = function () { scoresFull(cls); };
    el.querySelectorAll("[data-mto]").forEach(function (b) { b.onclick = function () { mto()[cls] = +b.dataset.mto; drawLive(); }; });
    el.querySelectorAll("[data-role]").forEach(function (b) { b.onclick = function () { var r = roleSplit(rolesCat()[+b.dataset.role]).n; liveSet(cls, function (v) { v.roles = v.roles || { on: [], sh: 0 }; var i = v.roles.on.indexOf(r); if (i >= 0) v.roles.on.splice(i, 1); else v.roles.on.push(r); v.roles.who = rolesAssign(cls, v); rolesLog(cls, v.roles.who); }); }; });
    var blg = el.querySelector("[data-blgo]"); if (blg) blg.onclick = function () { var mn = +((el.querySelector("[data-blmin]") || {}).value || 0); liveSet(cls, function (v) { v.remt = { id: uid(), at: Date.now(), min: mn }; if (mn) v.tim = { end: Date.now() + mn * 6e4, lab: "🎯 Temps de remédiation" }; }); };
    var bls = el.querySelector("[data-bltstop]"); if (bls) bls.onclick = function () { liveSet(cls, function (v) { v.remt = null; }); };
    var rqa = el.querySelector("[data-repask]"); if (rqa) rqa.onclick = function () { var lk = el.querySelector("[data-replock]"); liveSet(cls, function (v) { v.rep = { id: uid(), at: Date.now(), lock: lk && lk.checked ? 1 : 0 }; }); };
    var rqg = el.querySelector("[data-repagain]"); if (rqg) rqg.onclick = function () { liveSet(cls, function (v) { v.rep = { id: uid(), at: Date.now(), lock: v.rep && v.rep.lock ? 1 : 0 }; }); };
    var rqs = el.querySelector("[data-repstop]"); if (rqs) rqs.onclick = function () { liveSet(cls, function (v) { v.rep = null; }); };
    var rt = el.querySelector("[data-rot]"); if (rt) rt.onclick = function () { liveSet(cls, function (v) { v.roles.sh = (v.roles.sh || 0) + 1; v.roles.who = rolesAssign(cls, v); rolesLog(cls, v.roles.who); }); };
    var mt = el.querySelector("[data-mt]"); el.querySelector("[data-send]").onclick = function () { if (mt.value.trim()) sendMsg(cls, mt.value.trim()); };
    var dc = el.querySelector("[data-dict]"); if (dc) dc.onclick = function () { var r = new (window.SpeechRecognition || window.webkitSpeechRecognition)(); r.lang = "fr-FR"; dc.textContent = "⏺"; r.onresult = function (e) { mt.value = e.results[0][0].transcript; }; r.onend = function () { dc.textContent = "🎤"; }; try { r.start(); } catch (e) {} };
    el.querySelectorAll("[data-tm]").forEach(function (b) { b.onclick = function () { var lab = el.querySelector("[data-tl]").value.trim(); liveSet(cls, function (x) { x.tim = { end: Date.now() + (+b.dataset.tm) * 6e4, lab: lab }; }); }; });
    /* 🔁 chrono de rotation commun (29/11/2026, demande de l'enseignant) : n passages de m minutes, même compte à rebours
       sur toutes les tablettes de la classe, signal sonore et message « on change » à chaque rotation (v.tim.rot) */
    var rg = el.querySelector("[data-rgo]"); if (rg) rg.onclick = function () { var n = Math.round(+String(el.querySelector("[data-rn]").value).replace(",", ".")), m = +String(el.querySelector("[data-rm]").value).replace(",", ".");
      if (!(n >= 2 && n <= 12) || !(m > 0 && m <= 30)) { alert("Rotations : de 2 à 12 passages, de 1 à 30 minutes."); return; }
      var lab = el.querySelector("[data-tl]").value.trim(), now = Date.now(); liveSet(cls, function (x) { x.tim = { st: now, end: now + n * m * 6e4, lab: lab, rot: { n: n, m: m } }; }); };
    var ts = el.querySelector("[data-tstop]"); if (ts) ts.onclick = function () { liveSet(cls, function (x) { x.tim = null; }); };
    el.querySelector("[data-mk]").onclick = function () { var R = rang(cls); if (R && R.g && !confirm("Refaire les groupes de rangement de " + cls + " ? (la trace est gardée)")) return; if (!roster(cls).length) { alert("Aucune liste d'élèves pour cette classe."); return; } makeGroups(cls, +el.querySelector("[data-ng]").value); drawLive(); };
    var eg = el.querySelector("[data-edg]"); if (eg) eg.onclick = function () { var R = rang(cls), md = document.createElement("div"); md.className = "lc-modal";
      md.innerHTML = '<div><h2>✏ Groupes de rangement · ' + esc(cls) + '</h2><p class="lc-mut">Un groupe par cadre, noms séparés par des virgules.</p>' + R.g.map(function (g, i) { return '<label class="lc-f"><span>Groupe ' + (i + 1) + '</span><textarea data-g="' + i + '">' + esc(g.join(", ")) + "</textarea></label>"; }).join("") + '<div class="lc-row"><button type="button" class="lc-b p" data-ok>Enregistrer</button><button type="button" class="lc-b" data-c>Annuler</button></div></div>';
      document.body.appendChild(md); md.querySelector("[data-c]").onclick = function () { md.remove(); };
      md.querySelector("[data-ok]").onclick = function () { R.g = R.g.map(function (_, i) { return md.querySelector('[data-g="' + i + '"]').value.split(",").map(function (s) { return s.trim(); }).filter(Boolean); }); put(KR, R); md.remove(); drawLive(); }; };
    el.querySelectorAll("[data-rg]").forEach(function (b) { b.onclick = function () { var R = rang(cls), i = +b.dataset.rg; R.h = (R.h || []).concat([{ at: Date.now(), g: i, app: NOM }]); put(KR, R);
      var NP = R.g[i].filter(function (n) { return !isAbs(cls, n); }); liveSet(cls, function (x) { x.rang = { g: i, noms: NP }; x.msgs = (x.msgs || []).concat([{ id: uid(), at: Date.now(), t: "🧹 Rangement : groupe " + (i + 1) + "\n" + NP.join(", ") }]); }); }; });
    var vu = el.querySelector("[data-vue]"); if (vu) vu.onclick = function () { close(); EPST.openVue(); };
    el.querySelector("[data-stop]").onclick = function () { var np = 0; try { np = window.epsPendTotal ? window.epsPendTotal() : 0; } catch (e) {} if (!confirm("Terminer la leçon pour " + cls + " ?" + (np ? "\n\n⚠ " + np + " donnée(s) de cette tablette pas encore envoyée(s) : reste connecté quelques secondes après l'arrêt. Les tablettes des élèves affichent aussi « ⏳ en attente » : ne les fermez pas avant « ✓ Tout est envoyé »." : ""))) return; var v0 = live(cls); liveSet(cls, function (x) { x.on = 0; x.tim = null; x.stopAt = Date.now(); }); recapOpen(cls, v0); };
  }

  /* ================== 📡 PHASES COMMUNES (04/12/2026, demande de l'enseignant : généraliser le suivi du volley à toutes les activités) ==================
     Leçon lancée (eps.live.<appli>) : v.ph = {k, at} (phase en cours : appel · ech · sit · p4 · fin), v.sn = {all, g:{n° groupe}} (situations
     envoyées), v.grp.co = {n° groupe: coach}, v.rg = {at, it:{n° objet: [groupes]}} (rangement), et selon l'activité v.pass (ordre de passage),
     v.stp (enchaînement + tempo), v.wod (séance de cross-training). Retours des tablettes de groupe : magasin eps.lcgv.<appli> (lg.<appli>|),
     {id, cls, d, gi, k: vu | val | rg | note | wod, …}.
     Enseignant : bandeau de phases dans la barre de leçon (liveBar) ; une phase ouvre le panneau de leçon (drawLive) filtré sur cette phase,
     avec ses cadres propres (coachs, situations en vignettes, phase 4 de l'activité, rangement). Phase 4 « own » : l'écran de l'activité
     (window.epsCtlOwn). Le volley garde ses propres phases (window.epsPhasesOwn) ; une appli qui a ses propres tablettes de groupe
     (Badminton : tablettes de terrain) pose window.epsGroupTabOwn.
     Tablette de groupe (tablette attribuée à un groupe, v.gtab) : grand écran du coach (« C'est bien moi »), onglets 📋 Leçon · ▶ Situations ·
     phase 4 · 🧹 Rangement qui suivent la phase de l'enseignant, situation reçue en plein écran, grand affichage (13). */
  var KGV = "eps.lcgv." + APP + ".v1", PH = null, GTAB = {}, PSEL = null, PNEW = 0;
  var P4K = { danse: "pass", acrosport: "pass", step: "step", crosstraining: "wod" };
  var P4L = { badminton: ["🏸", "Matchs"], basket: ["🏀", "Matchs"], escalade: ["🧗", "Voies"], relais: ["🏃", "Courses"], orientation: ["🧭", "Circuits"], danse: ["🎭", "Passages"], acrosport: ["🤸", "Passages"], step: ["🎵", "Enchaînement"], crosstraining: ["🏋", "Séance (WOD)"], volley: ["🏐", "Matchs"] };
  function phOwn() { return !!window.epsPhasesOwn; }
  function gtOwn() { return !!window.epsGroupTabOwn || phOwn(); }
  function p4k() { return window.epsPhase4Kind || P4K[APP] || "own"; }
  /* 📡 Suivi en onglets (05/12/2026, demande de l'enseignant : « un écran épuré avec des onglets classés qui m'amènent vers des possibilités ») :
     📡 En direct (l'écran de suivi de l'appli, ouvert d'office) · 👥 Appel et groupes · 🧰 Installation (échauffement et rangement) · ▶ Situations ·
     phase de l'activité (sauf quand c'est déjà l'écran en direct : Escalade, Badminton, Basket, Relais, OrienRun) · 📣 Messages · 🏁 Fin de leçon.
     Un onglet = son contenu seulement. Les onglets de phase règlent aussi ce que voient les tablettes de groupe (v.ph) ; En direct et Messages non. */
  var SUIVK = {};
  /* 🥇 Partenaire en or (eps-or.js) : disponible dans l'activité (paramètre or_actif) ; inclus ou non dans l'échauffement d'une leçon (fiche l.por, leçon du jour J.por → v.por) */
  function orDispo() { try { return !!(window.EPSOR && EPSOR.dispo()); } catch (e) { return false; } }
  function orLec(v) { if (!v) return 0; if (v.por != null) return +v.por ? 1 : 0; var l = null; try { l = lecOf(v); } catch (e) {} return l && l.por ? 1 : 0; }
  function phList() { var l = P4L[APP] || ["🏆", "Activité"], A = [["direct", "📡", "En direct"], ["appel", "👥", "Appel et groupes"], ["ech", "🧰", "Installation"], ["sit", "▶", "Situations"]];
    if (p4k() !== "own") A.push(["p4", l[0], l[1]]); return A.concat([["msg", "📣", "Messages"], ["fin", "🏁", "Fin de leçon"]]); }
  function suivK(cls) { return SUIVK[nn(cls)] || "direct"; }
  function phCur(v) { return (v && v.ph && v.ph.k) || ""; }
  function phP(id, label, type, def) { try { return window.EPSP ? EPSP.p({ id: id, sec: "Leçon en cours", label: label, type: type, def: def }) : def; } catch (e) { return def; } }
  function phSet(cls, k) { liveSet(cls, function (x) { x.ph = { k: k, at: Date.now() }; }); liveEvt(cls); }
  function phOpen(cls, k) { var v = live(cls); if (!v || !v.on) return; SUIVK[nn(cls)] = k;
    if (k === "direct") { PH = null; try { if (OV && OV.style.display !== "none") close(); } catch (e) {} try { if (window.epsCtlOwn && typeof window.epsCtlOwn.open === "function") window.epsCtlOwn.open(cls); else ctlOpen({ cls: cls, dock: 1 }); } catch (e) { console.warn(e); } return; }
    try { var cx = document.getElementById("lc-ctl"); if (cx && cx.style.display !== "none") { if (cx._inlOff) cx._inlOff(); cx.style.display = "none"; } } catch (e) {}
    if (k !== "msg" && phCur(v) !== k) phSet(cls, k);
    if (k === "p4" && p4k() === "own" && window.epsCtlOwn && typeof window.epsCtlOwn.open === "function") { PH = null; try { if (OV && OV.style.display !== "none") close(); } catch (e) {} try { window.epsCtlOwn.open(cls); } catch (e) {} return; }
    LIVECLS = cls; if (window.epsCtlOwn) plusOpen(cls); else open("live"); PH = k; drawLive(); try { OV.classList.add("lc-suiv"); } catch (e) {} }
  function phStrip(cls, v) { phCss(); if (!v || !v.on || phOwn() || !isT()) return ""; var k = PH && OV && OV.style.display !== "none" ? suivK(cls) : "direct", cur = phCur(v), L = phList(), nC = 0; try { nC = window.EPSD && EPSD.appels ? EPSD.appels.list(APP).filter(function (c) { return !c.st && !c.fini; }).length : 0; } catch (e) {}
    return '<div class="eps-phs" role="tablist" style="display:flex;flex-wrap:wrap;margin:0 0 10px;border:1px solid #E6E1D6;background:#fff">' + L.map(function (p) { var on = p[0] === k, ph = p[0] === cur && !on;
      return '<button type="button" role="tab" aria-selected="' + on + '" data-eps-ph="' + p[0] + '" data-cls="' + esc(cls) + '" title="' + esc(p[2]) + (ph ? " · étape en cours sur les tablettes" : "") + '" style="flex:1 1 90px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:54px;padding:6px 4px;margin:0;border:0;border-right:1px solid #E6E1D6;background:' + (on ? COL : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';font:800 13px system-ui,sans-serif;cursor:pointer;border-radius:0;position:relative"><span style="font-size:19px;line-height:1">' + p[1] + "</span><span>" + esc(p[2]) + (p[0] === "direct" && nC ? ' <b style="background:#C0392B;color:#fff;padding:0 5px;border-radius:3px">' + nC + "</b>" : "") + "</span>" + (ph ? '<i style="position:absolute;top:4px;right:6px;width:8px;height:8px;background:#1E8449;border-radius:50%" data-eps-round></i>' : "") + "</button>"; }).join("") + "</div>"; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-ph]"); if (!b) return; e.preventDefault(); e.stopPropagation(); phOpen(b.getAttribute("data-cls"), b.getAttribute("data-eps-ph")); }, true);

  /* ---- fiche de situation compartimentée (même présentation que le volley) ---- */
  function snKeyW() { var L = phP("sn_cles", "Mots qui font ressortir une phrase de la consigne dans « 🔁 À retenir »", "list", ["change de rôle", "changent de rôle", "change d'atelier", "change de place", "on tourne", "rotation", "les rôles tournent", "inverse", "permute", "prend la place"]); return (Array.isArray(L) ? L : []).map(function (w) { return String(w).trim().toLowerCase(); }).filter(Boolean); }
  function snSentC(v) { return String(v || "").split(/\n+/).reduce(function (a, l) { return a.concat(l.split(/(?<=[.!?…])\s+(?=[A-ZÀÂÉÈÊÎÔÙÇ0-9«])/)); }, []).map(function (y) { return y.replace(/^[-•*·]\s*/, "").trim(); }).filter(Boolean); }
  function phFiche(x, big) { var cons = String(x.cons || "").trim(), but = String(x.but || "").trim(), m = cons.match(/^\s*(?:🎯\s*)?but\s*:\s*([^\n]+)\n?/i); if (m) { if (!but) but = m[1].trim(); cons = cons.slice(m[0].length).trim(); }
    var KW = snKeyW(), isK = function (y) { var l = y.toLowerCase(); return KW.some(function (w) { return l.indexOf(w) >= 0; }); }, C = snSentC(cons), O = snSentC(x.org), K = [];
    C.concat(O).forEach(function (y) { if (isK(y) && K.indexOf(y) < 0) K.push(y); });
    var ls = function (L) { return L.length > 1 ? "<ul>" + L.map(function (y) { return "<li>" + esc(y) + "</li>"; }).join("") + "</ul>" : "<p>" + esc(L[0]) + "</p>"; };
    var box = function (cl, n, L) { return L.length ? '<div class="lc-sfb ' + cl + '"><b>' + n + "</b>" + ls(L) + "</div>" : ""; };
    var steps = C.filter(function (y) { return !isK(y); }), G = [["cr", "✅ Je réussis si", snSentC(x.crQ || x.cr)], ["org", "🧭 Organisation", O.filter(function (y) { return !isK(y); })], ["simp", "➖ Plus facile", snSentC(x.simp)], ["comp", "➕ Plus difficile", snSentC(x.comp)], ["rr", "💡 Comment faire", snSentC(x.crR || x.rr)], ["secu", "⚠ Sécurité", snSentC(x.secu)]].filter(function (g) { return g[2].length; });
    var im = x.src ? '<div class="lc-sch"><img src="' + esc(x.src) + '" alt="Schéma de la situation"><div class="lc-svg" hidden></div>' + (/^data:image\/svg/.test(x.src) ? '<button type="button" class="lc-b s" data-snplay>▶ Lecture</button>' : "") + "</div>" : "";
    var h = im + (but ? '<div class="lc-sfb but"><b>🎯 But</b><p>' + esc(but) + "</p></div>" : "") + (steps.length ? '<div class="lc-sfb cons"><b>📋 Consigne</b>' + (steps.length > 1 ? "<ol>" + steps.map(function (y) { return "<li>" + esc(y) + "</li>"; }).join("") + "</ol>" : "<p>" + esc(steps[0]) + "</p>") + "</div>" : "") +
      (K.length ? '<div class="lc-sfb key"><b>🔁 À retenir</b>' + ls(K) + "</div>" : "") + (G.length ? '<div class="lc-sfg">' + G.map(function (g) { return box(g[0], g[1], g[2]); }).join("") + "</div>" : "");
    return '<div class="lc-snf' + (big ? " big" : "") + '">' + (h || '<p class="lc-mut">Pas de consigne écrite pour cette situation.</p>') + "</div>"; }
  /* ▶ Lecture : les flèches du schéma (éléments à pointe, hors légende) se dessinent une à une */
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-snplay]"); if (!b) return; var w = b.closest(".lc-sch"), im = w && w.querySelector("img"), bx = w && w.querySelector(".lc-svg"); if (!im || !bx) return;
    try { var u = im.getAttribute("src"), i = u.indexOf(","), t = u.slice(i + 1); t = /;base64/.test(u.slice(0, i)) ? decodeURIComponent(escape(atob(t))) : decodeURIComponent(t); var n = "s" + uid();
      t = t.replace(/id="([^"]+)"/g, 'id="' + n + '$1"').replace(/url\(#([^)]+)\)/g, "url(#" + n + "$1)"); bx.innerHTML = t; bx.hidden = false; im.hidden = true; var sv = bx.querySelector("svg"); if (sv) { sv.removeAttribute("width"); sv.removeAttribute("height"); sv.style.cssText = "display:block;width:100%;max-height:46vh"; }
      var d = 300; [].filter.call(bx.querySelectorAll("[marker-end]"), function (x) { return !x.closest("g[font-size]") && x.getTotalLength; }).forEach(function (x) { var L = x.getTotalLength(), da = x.getAttribute("stroke-dasharray"); x.style.strokeDasharray = L + " " + L; x.style.strokeDashoffset = L;
        var a = x.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 900, delay: d, fill: "forwards", easing: "ease-in-out" }); d += 1100; a.onfinish = function () { x.style.strokeDasharray = da || ""; x.style.strokeDashoffset = ""; try { a.cancel(); } catch (er) {} }; });
      b.textContent = "↺ Revoir"; } catch (er) { toast("Lecture impossible pour ce schéma"); } }, true);

  /* ---- sources des situations (leçon lancée, banque, fiches) ---- */
  function phSources(cls) { var L = [], seen = {}, add = function (x, src, ref, th) { var t = String(x.t || "").trim(); if (!t || seen[t]) return; seen[t] = 1; L.push({ t: t, but: String(x.but || ""), cons: String(x.cons || ""), crQ: String(x.crQ || ""), crR: String(x.crR || ""), org: String(x.org || ""), secu: String(x.secu || ""), simp: String(x.simp || ""), comp: String(x.comp || ""), ref: ref || "", src: src, th: th || String(x.th || "") }); };
    try { var LL = window.EPSLC.liveLec(cls); if (LL) LL.sits.forEach(function (s, i) { add(s, "Leçon du jour", s.img ? "liv:" + i : "", "Leçon du jour"); }); } catch (e) {}
    try { var FA = window.EPSLC.sitsAll() || []; FA.filter(function (x) { return x.bq; }).forEach(function (x) { add(x, "Banque", x.img ? "fic:" + x.k : ""); }); FA.filter(function (x) { return !x.bq; }).forEach(function (x) { add(x, "Leçon : " + x.lec, x.img ? "fic:" + x.k : "", x.th || x.seq); }); } catch (e) {}
    return L; }
  function phImg(ref, cls) { ref = String(ref || ""); try { if (ref.indexOf("liv:") === 0) { var v = live(cls), l = lecOf(v), s = l && (l.sits || []).filter(function (s) { return s && (s.t || s.cons); })[+ref.slice(4)]; return s && s.img ? imgSrcOf(s.img) : ""; } if (ref.indexOf("fic:") === 0) return window.EPSLC.sitImg(ref.slice(4)) || ""; } catch (e) {} return ""; }
  function snOfG(v, gi) { var S = v && v.sn; if (!S) return null; var x = gi >= 0 && S.g && S.g[gi]; return x ? Object.assign({ moi: 1 }, x) : S.all || null; }
  function gvAll(cls, d) { return all(KGV).filter(function (x) { return same(x.cls, cls) && x.d === (d || today()); }); }
  function gvPut(o) { o.id = o.id || uid(); o.d = o.d || today(); o.at = Date.now(); put(KGV, o, true); try { EPSD.syncOne(KGV); } catch (e) {} }

  /* ---- coach d'un groupe : choisi par l'enseignant (v.grp.co) ou à tour de rôle (jour de l'année), parmi les présents ---- */
  function coachOfG(v, gi) { if (!v || !v.grp || !v.grp.g || !v.grp.g[gi]) return ""; var co = v.grp.co && v.grp.co[gi]; if (co) return co; var M = v.grp.g[gi].filter(function (n) { return !isAbs(v.cls, n); }); if (!M.length) return "";
    var d = new Date(), j = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return M[j % M.length]; }

  /* ---- cadres du panneau, par phase ---- */
  function phCoachBox(cls, v) { var G = (v.grp && v.grp.g) || []; if (!G.length) return '<div class="lc-box"><h3 style="margin-top:4px">🧢 Coachs des groupes</h3><p class="lc-mut">Forme d\'abord les groupes du jour (ci-dessous) : chaque tablette de groupe affichera son coach en grand.</p></div>';
    return '<div class="lc-box"><h3 style="margin-top:4px">🧢 Coachs des groupes <button type="button" class="lc-b s" data-gcoh>🎲 Au hasard</button></h3><p class="lc-mut" style="margin:0 0 6px">Leur nom s\'affiche en grand sur la tablette du groupe (« C\'est bien moi »). Attribue les tablettes aux groupes dans « Groupes du jour ».</p>' +
      G.map(function (g, i) { var cur = (v.grp.co || {})[i] || ""; return '<div class="lc-row" style="margin:4px 0"><b style="min-width:86px">' + esc(gNom(v, i)) + '</b><div class="lc-seg">' + '<button type="button" data-gco="' + i + '|" class="' + (cur ? "" : "on") + '">Tour de rôle</button>' + g.filter(function (n) { return !isAbs(cls, n); }).map(function (n) { return '<button type="button" data-gco="' + i + "|" + esc(n) + '" class="' + (cur === n ? "on" : "") + '">' + esc(n) + "</button>"; }).join("") + "</div></div>"; }).join("") + "</div>"; }
  function phSitBox(cls, v) { var SR = phSources(cls), G = (v.grp && v.grp.g) || [], S = v.sn || {}, GV = gvAll(cls);
    var st = function (o, gi) { if (!o) return ""; var vu = GV.some(function (x) { return x.k === "vu" && x.at0 === o.at && x.gi === gi; }), va = GV.some(function (x) { return x.k === "val" && x.at0 === o.at && x.gi === gi; }); return va ? "✅ validée" : vu ? "👍 vue" : "⏳ en route"; };
    var rows = S.all ? ['<div>📣 <b>Tous</b> : ' + esc(S.all.t) + (G.length ? " · " + G.map(function (g, i) { return esc(gNom(v, i)) + " " + st(S.all, i); }).join(" · ") : "") + "</div>"] : [];
    Object.keys(S.g || {}).forEach(function (i) { rows.push("<div>👥 <b>" + esc(gNom(v, +i)) + "</b> : " + esc(S.g[i].t) + " · " + st(S.g[i], +i) + "</div>"); });
    /* 05/12/2026 (demande de l'enseignant : « un écran épuré, des onglets classés ») : situations rangées en 4 familles (Leçon du jour · Autres leçons ·
       Remédiation · Banque), liste courte de titres ; un appui ouvre la situation en grand avec l'envoi (phSitOpen). */
    var fam = function (x) { return x.src === "Leçon du jour" ? "jour" : x.src === "Banque" ? "bq" : /médiation/i.test(x.th + " " + x.src) ? "rem" : "lec"; }, F = [["jour", "Leçon du jour"], ["lec", "Autres leçons"], ["rem", "Remédiation"], ["bq", "Banque"]], N = {};
    SR.forEach(function (x) { var f = fam(x); N[f] = (N[f] || 0) + 1; }); var f0 = SNF[nn(cls)] && N[SNF[nn(cls)]] ? SNF[nn(cls)] : (F.filter(function (x) { return N[x[0]]; })[0] || ["jour"])[0];
    var sent = {}; if (S.all) sent[S.all.t] = 1; Object.keys(S.g || {}).forEach(function (i) { sent[S.g[i].t] = 1; });
    return '<div class="lc-box" data-snbox="' + esc(cls) + '"><div class="lc-row" style="margin:0 0 8px"><div class="lc-seg" style="flex:1">' + F.map(function (x) { return '<button type="button" data-snf="' + x[0] + '" class="' + (x[0] === f0 ? "on" : "") + '"' + (N[x[0]] ? "" : " disabled") + ">" + x[1] + " (" + (N[x[0]] || 0) + ")</button>"; }).join("") + '</div><button type="button" class="lc-b s" data-snv="new">✏ Autre situation</button>' + (rows.length ? '<button type="button" class="lc-b s" data-snstop>⏹ Tout retirer</button>' : "") + "</div>" +
      SR.map(function (x, i) { var f = fam(x); return '<button type="button" class="lc-snr" data-snv="' + i + '" data-snfam="' + f + '"' + (f === f0 ? "" : ' style="display:none"') + '><b>' + esc(x.t) + '</b><small class="lc-mut">' + esc(f === "jour" ? "" : (x.th || x.src).replace(/^Leçon : /, "")) + "</small>" + (sent[x.t] ? '<span class="lc-tag ok">📤 envoyée</span>' : '<span class="lc-snx">📤 Envoyer ›</span>') + "</button>"; }).join("") +
      (SR.length ? "" : '<p class="lc-mut">Aucune situation : la leçon est sans fiche. « ✏ Autre situation » pour en écrire une sur place.</p>') +
      (rows.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">📤 Envoyées aux groupes (' + rows.length + ")</summary>" + '<div class="lc-mut" style="margin-top:6px">' + rows.join("") + "</div></details>" : "") +
      (G.length ? '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">🤔 Demander à un groupe quel est le problème</summary>' + diagBox(cls, v) + "</details>" : "") + "</div>"; }
  var SNF = {};
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-snf]"); if (!b) return; var bx = b.closest("[data-snbox]"); if (!bx) return; e.preventDefault(); var f = b.dataset.snf; SNF[nn(bx.dataset.snbox)] = f;
    bx.querySelectorAll("[data-snf]").forEach(function (x) { x.classList.toggle("on", x === b); }); bx.querySelectorAll("[data-snfam]").forEach(function (x) { x.style.display = x.dataset.snfam === f ? "" : "none"; }); }, true);
  /* 🤔 « Selon vous, quel est le problème ? » (04/12/2026, demande de l'enseignant) : l'enseignant pose la question à un groupe (v.diag[n° groupe] = date) ;
     la tablette du groupe affiche de gros boutons de problèmes (liste réglable « diag_pbs », sinon les apprentissages de remédiation de l'activité),
     puis les situations validées qui y répondent (mots communs) pour la revoir et corriger. Réponse : KGV k « diag » {pb, t}, visible ici. */
  function diagPbs() { var d = []; try { (window.EPS_REMED_REF && EPS_REMED_REF[APP] || []).forEach(function (x) { var a = String(x.ap || "").split(",")[0].trim(); if (a) { a = a.charAt(0).toUpperCase() + a.slice(1); if (d.indexOf(a) < 0) d.push(a); } }); } catch (e) {}
    if (!d.length) d = ["On ne réussit pas le critère de réussite", "On manque de précision", "On ne s'organise pas bien ensemble", "On n'a pas compris la consigne"];
    try { var v = window.EPSP ? EPSP.p({ id: "diag_pbs_" + CODE, sec: "Leçon en cours", label: "🤔 « Quel est le problème ? » · " + NOM + " : problèmes proposés aux groupes (un par ligne)", type: "list", def: d.slice(0, 8) }) : d; return (Array.isArray(v) ? v : d).map(function (x) { return String(x).trim(); }).filter(Boolean); } catch (e) { return d.slice(0, 8); } }
  function diagBox(cls, v) { var G = (v.grp && v.grp.g) || []; if (!G.length) return ""; var GV = gvAll(cls).filter(function (x) { return x.k === "diag"; }), D = v.diag || {};
    return '<div style="margin-top:10px;border-top:1.5px solid #E6E1D6;padding-top:8px"><b>🤔 Demander à un groupe : « selon vous, quel est le problème ? »</b><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:0;margin-top:6px">' +
      G.map(function (_, i) { var r = GV.filter(function (x) { return x.gi === i && (!D[i] || x.at0 === D[i]); }).sort(function (a, b) { return b.at - a.at; })[0]; return '<button type="button" class="lc-b" data-dgq="' + i + '" style="margin:0 -1.5px -1.5px 0;border-radius:0;text-align:left;display:block;min-height:54px"><b>🤔 ' + esc(gNom(v, i)) + "</b><br><small>" + (r ? "💬 « " + esc(r.pb) + " » → " + esc(r.t || "?") : D[i] ? "⏳ question posée…" : "") + "</small></button>"; }).join("") + "</div></div>"; }
  function diagSits(cls, pb) { var SR = phSources(cls), P = oStems(pb), sc = function (x) { var S = oStems([x.t, x.th, x.cons, x.crR, x.crQ, x.but].join(" ")); return P.filter(function (w) { return S.indexOf(w) >= 0; }).length; };
    var M = SR.map(function (x) { return { x: x, s: sc(x) }; }).filter(function (o) { return o.s > 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (o) { return o.x; }); return { M: M.slice(0, 4), A: SR.filter(function (x) { return M.slice(0, 4).indexOf(x) < 0; }) }; }
  function diagOpen(V, gi) { diagUI(V.cls, gNom(V, gi), function (pb, x) { gvPut({ cls: V.cls, gi: gi, k: "diag", pb: pb, t: x.t, at0: V.diag[gi] }); }); }
  /* même fenêtre pour les applis à tablettes de groupe propres (Badminton) : EPSLC.diagAsk(classe, nom du groupe, rappel(problème, situation)) */
  function diagUI(cls, gname, cb) { var V = { cls: cls }; phCss(); var o = document.getElementById("lc-diag"); if (o) o.remove(); o = document.createElement("div"); o.id = "lc-diag"; o.className = "lc-modal"; o.style.zIndex = "2147483450"; document.body.appendChild(o); bip(2);
    var PB = diagPbs(), pb = "", B = "min-height:64px;margin:0 -2px -2px 0;border:2px solid #14171C;border-radius:0;font:800 17px system-ui;text-align:left;padding:8px 12px;cursor:pointer";
    var dw = function () { var S = pb ? diagSits(V.cls, pb) : null, sit = function (x, i, k) { return '<button type="button" data-dgs="' + k + ":" + i + '" style="' + B + ';background:#fff;display:block;width:100%"><b>▶ ' + esc(x.t) + "</b>" + (x.crQ ? '<br><small style="font-weight:600">✅ ' + esc(x.crQ) + "</small>" : "") + "</button>"; };
      o.innerHTML = '<div style="max-width:860px;width:96vw;background:#fff;padding:16px;border-radius:4px"><h2 style="margin:0 0 4px">🤔 Votre enseignant vous demande : selon vous, quel est le problème ?</h2><p class="lc-mut" style="margin:0 0 10px">' + esc(gname) + " · discutez ensemble, choisissez le problème, puis une situation pour le corriger.</p>" +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:0">' + PB.map(function (p, i) { return '<button type="button" data-dgp="' + i + '" style="' + B + ";background:" + (pb === p ? COL + ";color:#fff" : "#fff") + '">' + (pb === p ? "✓ " : "") + esc(p) + "</button>"; }).join("") + "</div>" +
        (S ? '<h3 style="margin:14px 0 6px">2. On revoit une situation pour corriger</h3>' + (S.M.length ? S.M.map(function (x, i) { return sit(x, i, "M"); }).join("") : '<p class="lc-mut">Pas de situation qui parle de ce problème : choisissez-en une ci-dessous.</p>') + (S.A.length ? '<details style="margin-top:8px"' + (S.M.length ? "" : " open") + '><summary class="lc-mut">Autres situations (' + S.A.length + ")</summary>" + S.A.map(function (x, i) { return sit(x, i, "A"); }).join("") + "</details>" : "") : "") + "</div>";
      [].forEach.call(o.querySelectorAll("[data-dgp]"), function (b) { b.onclick = function () { pb = PB[+b.dataset.dgp]; dw(); }; });
      [].forEach.call(o.querySelectorAll("[data-dgs]"), function (b) { b.onclick = function () { var p = b.dataset.dgs.split(":"), x = S[p[0]][+p[1]]; try { cb(pb, x); } catch (e) {} o.remove(); var src = phImg(x.ref, V.cls); popC("dg", COL, "🔁 On revoit cette situation", '<h2 style="margin:10px 0">' + esc(x.t) + '</h2><p class="lc-mut">Pour corriger : « ' + esc(pb) + " »</p>" + phFiche(Object.assign({ src: src }, x), 1), "👍 On y va", function () {}); }; }); };
    dw(); }
  function phSitOpen(cls, i) { phCss(); var v = live(cls); if (!v) return; var SR = phSources(cls), x = i === "new" ? null : SR[+i], G = (v.grp && v.grp.g) || []; if (i !== "new" && !x) return; PSEL = PSEL || { all: 1, g: {} };
    var md = document.getElementById("lc-snm"); if (md) md.remove(); md = document.createElement("div"); md.id = "lc-snm"; md.className = "lc-modal"; md.style.zIndex = "2147483300";
    var draw = function () { var src = x ? phImg(x.ref, cls) : "";
      md.innerHTML = '<div style="max-width:880px"><div class="lc-row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="margin:0">▶ ' + esc(x ? x.t : "Autre situation") + '</h2><button type="button" class="lc-b" data-c>✕ Fermer</button></div>' + (x ? '<p class="lc-mut" style="margin:2px 0 6px">' + esc((x.th ? x.th + " · " : "") + x.src) + "</p>" + phFiche(Object.assign({ src: src }, x), 1)
        : '<input class="lc-sel" data-snt style="width:100%;margin:6px 0" placeholder="Intitulé (ex. Passe en mouvement)"><textarea class="lc-sel" data-snc rows="3" style="width:100%" placeholder="Consigne et critère de réussite"></textarea>') +
        '<div class="lc-row" style="margin-top:10px"><b>Destinataires</b><div class="lc-seg"><button type="button" data-snto="all" class="' + (PSEL.all ? "on" : "") + '">' + (PSEL.all ? "☑" : "☐") + " Tous les groupes</button>" + G.map(function (g, k) { var on = !PSEL.all && PSEL.g[k]; return '<button type="button" data-snto="' + k + '" class="' + (on ? "on" : "") + '">' + (on ? "☑ " : "☐ ") + esc(gNom(v, k)) + "</button>"; }).join("") + "</div></div>" +
        '<button type="button" class="lc-b p" data-snsend style="width:100%;min-height:54px;margin-top:10px;font-size:17px">📤 Envoyer</button></div>';
      md.querySelector("[data-c]").onclick = function () { md.remove(); };
      [].forEach.call(md.querySelectorAll("[data-snto]"), function (b) { b.onclick = function () { var k = b.dataset.snto; if (k === "all") PSEL = { all: 1, g: {} }; else { PSEL.all = 0; PSEL.g[k] = !PSEL.g[k]; if (!Object.keys(PSEL.g).some(function (z) { return PSEL.g[z]; })) PSEL = { all: 1, g: {} }; } var t0 = md.querySelector("[data-snt]"), c0 = md.querySelector("[data-snc]"), tv = t0 && t0.value, cv = c0 && c0.value; draw(); if (tv != null) { md.querySelector("[data-snt]").value = tv; md.querySelector("[data-snc]").value = cv; } }; });
      md.querySelector("[data-snsend]").onclick = function () { var o; if (x) o = { t: x.t, but: x.but, cons: x.cons, crQ: x.crQ, crR: x.crR, org: x.org, secu: x.secu, simp: x.simp, comp: x.comp, ref: x.ref };
        else { var tt = (md.querySelector("[data-snt]").value || "").trim(); if (!tt) { toast("Donne d'abord un intitulé à la situation"); return; } o = { t: tt, cons: (md.querySelector("[data-snc]").value || "").trim() }; }
        o.at = Date.now(); try { var vv = live(cls), ll = lecOf(vv); if (o.ref && o.ref.indexOf("fic:") === 0) o.key = o.ref.slice(4); else if (o.ref && o.ref.indexOf("liv:") === 0 && ll && ll.id) o.key = ll.id + ":s" + o.ref.slice(4); else if (x && x.src === "Leçon du jour" && ll && ll.id) { var ix = (ll.sits || []).findIndex(function (z) { return z && z.t === x.t; }); if (ix >= 0) o.key = ll.id + ":s" + ix; } } catch (e) {}
        var P = PSEL; liveSet(cls, function (w) { w.sn = w.sn || {}; if (P.all) w.sn = { all: o, g: {} }; else { w.sn.g = w.sn.g || {}; Object.keys(P.g).forEach(function (k) { if (P.g[k]) w.sn.g[k] = o; }); } }); PSEL = null; md.remove(); toast("📤 Situation envoyée"); try { EPSD.syncOne(KV); } catch (e) {} }; };
    draw(); document.body.appendChild(md); }
  /* phase 4 : ordre de passage (danse, acrosport, step) */
  function passCrit() { var D = { danse: ["Espace", "Temps et rythme", "Énergie", "Originalité", "Synchronisation"], acrosport: ["Figures tenues 3 s", "Parades et sécurité", "Liaisons", "Synchronisation", "Originalité"], step: ["Respect du tempo", "Mémorisation", "Amplitude", "Synchronisation"] }[APP] || ["Réalisation", "Maîtrise", "Originalité"];
    var L = phP("pass_crit", "Passages : critères notés par les spectateurs (1 à 4)", "list", D); return (Array.isArray(L) ? L : D).filter(function (x) { return String(x).trim(); }); }
  function passBox(cls, v) { var G = (v.grp && v.grp.g) || [], P = v.pass || {}, ord = (P.ord && P.ord.length === G.length) ? P.ord : G.map(function (_, i) { return i; }), cur = P.cur == null ? -1 : P.cur, GV = gvAll(cls).filter(function (x) { return x.k === "note"; }), CR = passCrit();
    if (!G.length) return '<div class="lc-box"><h3 style="margin-top:4px">🎭 Ordre de passage</h3><p class="lc-mut">Forme d\'abord les groupes du jour (phase 1).</p></div>';
    var moy = function (gi) { var N = GV.filter(function (x) { return x.tgt === gi; }); if (!N.length) return ""; return " · " + N.length + " note" + (N.length > 1 ? "s" : "") + " · " + CR.map(function (c, k) { var a = N.map(function (x) { return +((x.n || {})[k]) || 0; }).filter(Boolean); return a.length ? esc(c) + " " + (Math.round(a.reduce(function (s, y) { return s + y; }, 0) / a.length * 10) / 10) : ""; }).filter(Boolean).join(" · "); };
    return '<div class="lc-box"><h3 style="margin-top:4px">🎭 Ordre de passage <small class="lc-mut">glisse les groupes pour changer l\'ordre</small></h3><div class="lc-pord">' + ord.map(function (gi, k) { return '<div class="lc-pr' + (k === cur ? " now" : k === cur + 1 ? " next" : k < cur ? " done" : "") + '" data-pr="' + k + '"><span class="h">⠿</span><b>' + (k + 1) + ". " + esc(gNom(v, gi)) + '</b><span class="lc-mut">' + (k === cur ? "🎭 en scène" : k === cur + 1 ? "⏳ prochain" : k < cur ? "✓ passé" : "") + moy(gi) + "</span></div>"; }).join("") + "</div>" +
      '<div class="lc-row" style="margin-top:8px"><button type="button" class="lc-b s" data-prand>🎲 Au hasard</button>' + (cur < 0 ? '<button type="button" class="lc-b p" data-pgo="0">▶ ' + esc(gNom(v, ord[0])) + " en scène</button>" : cur < ord.length - 1 ? '<button type="button" class="lc-b p" data-pgo="' + (cur + 1) + '">Suivant : ' + esc(gNom(v, ord[cur + 1])) + " →</button>" : "") + (cur >= 0 ? '<button type="button" class="lc-b s" data-pgo="-1">⏹ Fin des passages</button>' : "") + "</div>" +
      '<p class="lc-mut">Le groupe en scène est prévenu en grand, le suivant se prépare ; les autres groupes notent depuis leur tablette (critères dans 🎛 Paramètres).</p></div>'; }
  /* phase 4 : enchaînement + tempo (step) */
  function stepBox(cls, v) { var X = v.stp || {}, B = [110, 120, 125, 130, 135, 140];
    return '<div class="lc-box"><h3 style="margin-top:4px">🎵 Enchaînement et tempo</h3><input class="lc-sel" data-stn style="width:100%" placeholder="Nom de l\'enchaînement" value="' + esc(X.nom || "") + '"><textarea class="lc-sel" data-stt rows="3" style="width:100%;margin-top:6px" placeholder="Blocs, dans l\'ordre (un par ligne)">' + esc(X.txt || "") + "</textarea>" +
      '<div class="lc-row" style="margin-top:6px"><b>Tempo</b><div class="lc-seg">' + B.map(function (b) { return '<button type="button" data-stb="' + b + '" class="' + ((+X.bpm || 125) === b ? "on" : "") + '">' + b + " BPM</button>"; }).join("") + "</div></div>" +
      '<div class="lc-row" style="margin-top:8px"><button type="button" class="lc-b p" data-stsend>📤 Envoyer à tous les groupes</button>' + (X.at ? (X.go && X.go > X.stop0 ? '<button type="button" class="lc-b s" data-ststop>⏹ Arrêter la musique</button>' : '<button type="button" class="lc-b s" data-stgo>▶ Départ ensemble (3 s)</button>') : "") + "</div>" + (X.at ? '<p class="lc-mut">Envoyé à ' + hhmm(X.at) + " · " + (+X.bpm || 125) + " BPM : chaque tablette joue le métronome au même tempo.</p>" : "") + "</div>" + passBox(cls, v); }
  /* phase 4 : séance de cross-training (WOD) */
  function wodBox(cls, v) { var X = v.wod || {}, F = ["AMRAP", "EMOM", "For time", "Tabata"], M = [5, 8, 10, 12, 15, 20], R = gvAll(cls).filter(function (x) { return x.k === "wod" && x.at0 === X.at; });
    return '<div class="lc-box"><h3 style="margin-top:4px">🏋 Séance du jour (WOD)</h3><input class="lc-sel" data-wn style="width:100%" placeholder="Nom (ex. Mobile volley · gainage)" value="' + esc(X.nom || "") + '">' +
      '<div class="lc-row" style="margin-top:6px"><div class="lc-seg">' + F.map(function (f) { return '<button type="button" data-wf="' + f + '" class="' + ((X.fmt || "AMRAP") === f ? "on" : "") + '">' + f + "</button>"; }).join("") + '</div><div class="lc-seg">' + M.map(function (m) { return '<button type="button" data-wm="' + m + '" class="' + ((+X.min || 10) === m ? "on" : "") + '">' + m + " min</button>"; }).join("") + "</div></div>" +
      '<textarea class="lc-sel" data-wt rows="4" style="width:100%;margin-top:6px" placeholder="Exercices, un par ligne (ex. 10 squats)">' + esc(X.txt || "") + "</textarea>" +
      '<div class="lc-row" style="margin-top:8px"><button type="button" class="lc-b p" data-wsend>📤 Envoyer aux groupes</button>' + (X.at ? '<button type="button" class="lc-b s" data-wgo>▶ Top départ (5 s)</button>' : "") + "</div>" +
      (R.length ? '<div style="margin-top:8px"><b>Résultats (' + R.length + ")</b>" + R.sort(function (a, b) { return (b.val || 0) - (a.val || 0); }).map(function (x) { var rec = wodBest(cls, X.nom, x.eleve, X.at); return '<div class="lc-row" style="margin:2px 0"><span style="min-width:180px">' + esc(x.eleve) + "</span><b>" + esc(wodFmt(x)) + "</b>" + (rec != null ? '<span class="lc-mut"> · avant : ' + esc(wodFmt({ val: rec, unit: x.unit })) + (x.unit === "s" ? (x.val < rec ? " 📈" : "") : (x.val > rec ? " 📈" : "")) + "</span>" : "") + "</div>"; }).join("") + "</div>" : "") + "</div>"; }
  function wodFmt(x) { return x.unit === "s" ? Math.floor(x.val / 60) + ":" + String(x.val % 60).padStart(2, "0") : (x.val || 0) + " rép."; }
  function wodBest(cls, nom, el, at0) { var L = all(KGV).filter(function (x) { return x.k === "wod" && same(x.cls, cls) && x.eleve === el && x.nom === nom && x.at0 !== at0; }); if (!L.length) return null; var s = L[0].unit === "s"; return L.reduce(function (b, x) { return b == null ? x.val : s ? Math.min(b, x.val) : Math.max(b, x.val); }, null); }
  /* phase 5 : rangement (objets de l'activité, 1 ou 2 groupes chacun, proposition : groupes dont les élèves ont rangé le moins souvent) */
  function rgItems() { var D = { escalade: ["Cordes", "Baudriers et dégaines"], relais: ["Plots et repères", "Témoins"], danse: ["Enceinte et câbles", "Matériel de décor"], acrosport: ["Tapis", "Petit matériel"], step: ["Steps", "Enceinte"], crosstraining: ["Kettlebells et haltères", "Tapis et cordes à sauter"], badminton: ["Filets et poteaux", "Volants"], basket: ["Ballons", "Chasubles et plots"], orientation: ["Balises", "Cartes et boussoles"] }[APP] || ["Matériel"];
    var L = phP("rang_items", "Rangement : matériel à confier aux groupes (un par ligne)", "list", D); return (Array.isArray(L) ? L : D).filter(function (x) { return String(x).trim(); }); }
  function rgPropC(cls, v) { var G = (v.grp && v.grp.g) || [], R = rang(cls), H = (R && R.h2) || [], N = {}; H.forEach(function (x) { (x.noms || []).forEach(function (n) { N[n] = (N[n] || 0) + 1; }); });
    var sc = G.map(function (g, i) { return [i, g.length ? g.reduce(function (s, n) { return s + (N[n] || 0); }, 0) / g.length : 99]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[0]; }), it = {}; rgItems().forEach(function (_, k) { if (sc[k] != null) it[k] = [sc[k]]; }); return it; }
  var RGC = null;
  function rgBoxC(cls, v, stop) { var G = (v.grp && v.grp.g) || [], IT = rgItems(); if (!RGC || RGC.cls !== cls) RGC = { cls: cls, it: v.rg ? JSON.parse(JSON.stringify(v.rg.it || {})) : rgPropC(cls, v), prop: !v.rg };
    if (!G.length) return '<div class="lc-box"><h3 style="margin-top:4px">🧹 Rangement</h3><p class="lc-mut">Pas de groupes du jour : utilise les groupes de rangement ci-dessous.</p></div>';
    var GV = gvAll(cls).filter(function (x) { return x.k === "rg" && v.rg && x.at0 === v.rg.at; });
    return '<div class="lc-box" data-rgc><h3 style="margin-top:4px">🧹 Qui range quoi ? <button type="button" class="lc-b s" data-rgprop>🎲 Proposer</button></h3>' + (RGC.prop ? '<p class="lc-mut" style="margin:0 0 6px">Proposé : les groupes qui ont rangé le moins souvent. Change si besoin.</p>' : "") +
      IT.map(function (n, k) { var L = RGC.it[k] || []; return '<div class="lc-row" style="margin:4px 0"><b style="min-width:150px">' + esc(n) + '</b><div class="lc-seg">' + G.map(function (g, i) { var on = L.indexOf(i) >= 0; return '<button type="button" data-rgt="' + k + "|" + i + '" class="' + (on ? "on" : "") + '">' + (on ? "☑ " : "☐ ") + esc(gNom(v, i)) + "</button>"; }).join("") + "</div></div>"; }).join("") +
      (stop ? "" : '<button type="button" class="lc-b p" data-rgsend style="width:100%;min-height:50px;margin-top:8px">📤 ' + (v.rg ? "Renvoyer" : "Envoyer") + " le rangement aux tablettes</button>") +
      (v.rg ? '<p class="lc-mut">' + Object.keys(v.rg.it || {}).map(function (k) { return esc(IT[k] || "") + " : " + (v.rg.it[k] || []).map(function (i) { return esc(gNom(v, i)) + (GV.some(function (x) { return x.gi === i; }) ? " ✓ rangé" : " ⏳"); }).join(", "); }).join(" · ") + "</p>" : "") + "</div>"; }
  function rgSendC(cls) { var R0 = RGC; if (!R0) return; var it = {}; Object.keys(R0.it).forEach(function (k) { if ((R0.it[k] || []).length) it[k] = R0.it[k].slice(); }); if (!Object.keys(it).length) return false; var v = live(cls), G = (v && v.grp && v.grp.g) || [];
    var R = rang(cls); if (R) { var noms = []; Object.keys(it).forEach(function (k) { it[k].forEach(function (i) { noms = noms.concat(G[i] || []); }); }); R.h2 = (R.h2 || []).concat([{ at: Date.now(), noms: noms.filter(function (n) { return !isAbs(cls, n); }) }]).slice(-60); put(KR, R); }
    liveSet(cls, function (x) { x.rg = { at: Date.now(), it: it }; }); RGC = null; toast("🧹 Rangement envoyé aux tablettes"); return true; }
  function phRecapBox(cls) { return '<div class="lc-box"><h3 style="margin-top:4px">📋 Résumé du jour</h3><p class="lc-mut">Appel, situations, résultats, passages, rangement : à lire ou imprimer, rien n\'est enregistré.</p><button type="button" class="lc-b s" data-phrecap>📋 Ouvrir le résumé</button></div>'; }
  function p4Box(cls, v) { var k = p4k(); if (k === "pass") return passBox(cls, v); if (k === "step") return stepBox(cls, v); if (k === "wod") return wodBox(cls, v);
    var l = phList()[3]; return '<div class="lc-box"><h3 style="margin-top:4px">' + l[1] + " " + esc(l[2]) + '</h3><p class="lc-mut">Cette phase se pilote dans l\'écran de l\'activité.</p>' + (window.epsCtlOwn ? '<button type="button" class="lc-b p" data-p4own>Ouvrir l\'écran ' + l[1] + "</button>" : "") + "</div>"; }

  /* filtre du panneau de leçon sur la phase PH, cadres propres à la phase, liaisons */
  /* 📣 onglet Messages : message à toutes les tablettes (cadre du panneau), plus signal général, planche tactique, sondage */
  function msgTools(cls) { return '<div class="lc-box"><h3 style="margin:4px 0">📣 Autres envois</h3><div class="lc-row" style="margin:0"><button type="button" class="lc-b" data-msgsig>📣 Signal plein écran</button><button type="button" class="lc-b" data-msgpl>📋 Planche tactique</button></div></div>'; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-msgsig],[data-msgpl]"); if (!b) return; e.preventDefault(); try { if (b.hasAttribute("data-msgsig")) { if (window.EPSD && EPSD.signal) EPSD.signal(); } else if (window.EPSD && EPSD.planche) EPSD.planche({ cls: LIVECLS || "" }); } catch (er) {} }, true);
  function phDecor(el, cls, v) { if (!v || !v.on || phOwn()) return; phCss(); if (!PH) { var t0 = document.createElement("div"); t0.innerHTML = phStrip(cls, v); if (t0.firstChild) el.insertBefore(t0.firstChild, el.firstChild); return; } var k = PH;
    var cat = function (b) { if (b.querySelector && b.querySelector("[data-minback]")) return "*"; if (b.querySelector && b.querySelector("[data-part]")) return "ech sit p4"; if (b.querySelector && b.querySelector("[data-stop],[data-vue]")) return "fin"; if (b.querySelector && b.querySelector("[data-cls],[data-clsall]")) return "*";
      var t = ((b.querySelector && b.querySelector("h3")) || b).textContent || "";
      if (/Appel|absents|Groupes du jour|Rôles du jour|Qui est là/i.test(t)) return "appel"; if (/Matériel/i.test(t)) return "ech"; if (/Message à toutes/i.test(t)) return "msg"; if (/Minuteur/i.test(t)) return "ech sit p4";
      if (/Rangement/i.test(t)) return "ech"; if (/Note pour la prochaine/i.test(t)) return "fin"; if (/médiation|épartition/i.test(t)) return "sit p4"; return "*"; };
    [].forEach.call(el.children, function (b) { if (!/^(DIV|P|H2|DETAILS|SECTION)$/.test(b.tagName)) return; var c = cat(b);
      /* 05/12/2026 : en onglet, plus de doublons en tête (titre « Leçon du jour », ligne de classe) : la barre de leçon et les onglets suffisent */
      if (b.tagName === "H2" || (b.tagName === "P" && b.previousElementSibling && b.previousElementSibling.tagName === "H2") || (b.querySelector && b.querySelector("[data-cls],[data-clsall]") && !b.querySelector("[data-eps-ph]")) || (b.firstElementChild && b.firstElementChild.tagName === "B" && /^Classe$/.test(b.firstElementChild.textContent.trim()))) c = "-";
      b.style.display = c === "*" || c.split(" ").indexOf(k) >= 0 ? "" : "none"; });
    var L = phList().filter(function (x) { return x[0] !== "direct" && x[0] !== "msg"; }), ix = L.map(function (x) { return x[0]; }).indexOf(k), top = document.createElement("div"); top.innerHTML = '<div class="eps-phtop">' + liveBar(cls).replace(phStrip(cls, live(cls)), "") + phStrip(cls, live(cls)) + "</div>";
    var extra = document.createElement("div"); extra.innerHTML = k === "appel" ? phCoachBox(cls, v) : k === "sit" ? phSitBox(cls, v) : k === "p4" ? p4Box(cls, v) : k === "ech" ? (orLec(v) && orDispo() ? EPSOR.phaseHtml(cls) : "") + rgBoxC(cls, v) : k === "fin" ? phRecapBox(cls) : k === "msg" ? msgTools(cls) : "";
    var nav = document.createElement("div"); nav.className = "lc-row"; nav.style.cssText = "justify-content:space-between;margin:12px 0 4px"; nav.innerHTML = (ix > 0 ? '<button type="button" class="lc-b" data-eps-ph="' + L[ix - 1][0] + '" data-cls="' + esc(cls) + '">← ' + L[ix - 1][1] + " " + esc(L[ix - 1][2]) + "</button>" : "<span></span>") + (ix < L.length - 1 ? '<button type="button" class="lc-b p" style="min-height:52px;font-size:16px" data-eps-ph="' + L[ix + 1][0] + '" data-cls="' + esc(cls) + '">Phase ' + (ix + 2) + " · " + L[ix + 1][1] + " " + esc(L[ix + 1][2]) + " →</button>" : "");
    var first = el.querySelector("[data-minback]"); first = first ? first.closest(".lc-row") : null; if (first && first.parentNode === el) el.insertBefore(top.firstChild || top, first.nextSibling); else el.insertBefore(top.firstChild || top, el.firstChild);
    var after = el.querySelector(".eps-phtop") || el.querySelector(".eps-phs"); while (extra.firstChild) el.insertBefore(extra.firstChild, after ? after.nextSibling : null), after = after && after.nextSibling;
    if (k !== "msg") el.appendChild(nav);
    var q = function (s) { return el.querySelectorAll(s); };
    [].forEach.call(q("[data-gco]"), function (b) { b.onclick = function () { var p = b.dataset.gco.split("|"), i = +p[0], n = p.slice(1).join("|"); liveSet(cls, function (x) { x.grp.co = x.grp.co || {}; if (n) x.grp.co[i] = n; else delete x.grp.co[i]; }); }; });
    var gh = el.querySelector("[data-gcoh]"); if (gh) gh.onclick = function () { liveSet(cls, function (x) { x.grp.co = {}; x.grp.g.forEach(function (g, i) { var M = g.filter(function (n) { return !isAbs(cls, n); }); if (M.length) x.grp.co[i] = M[Math.floor(Math.random() * M.length)]; }); }); toast("🧢 Coachs tirés au sort"); };
    [].forEach.call(q("[data-snv]"), function (b) { b.onclick = function () { phSitOpen(cls, b.dataset.snv); }; });
    [].forEach.call(q("[data-dgq]"), function (b) { b.onclick = function () { var i = +b.dataset.dgq; liveSet(cls, function (x) { x.diag = x.diag || {}; x.diag[i] = Date.now(); }); toast("🤔 Question envoyée à " + gNom(live(cls), i)); }; });
    var ss = el.querySelector("[data-snstop]"); if (ss) ss.onclick = function () { liveSet(cls, function (x) { x.sn = null; }); };
    var po = el.querySelector("[data-p4own]"); if (po) po.onclick = function () { close(); try { window.epsCtlOwn.open(cls); } catch (e) {} };
    var rc = el.querySelector("[data-phrecap]"); if (rc) rc.onclick = function () { recapOpen(cls, live(cls)); };
    rgBindC(el, cls, function () { drawLive(); });
    passBind(el, cls); stepBind(el, cls); wodBind(el, cls); }
  function rgBindC(el, cls, redraw) { [].forEach.call(el.querySelectorAll("[data-rgt]"), function (b) { b.onclick = function () { var p = b.dataset.rgt.split("|"), k = +p[0], i = +p[1], L = RGC.it[k] = RGC.it[k] || [], j = L.indexOf(i); if (j >= 0) L.splice(j, 1); else { L.push(i); if (L.length > 2) L.shift(); } RGC.prop = 0; redraw(); }; });
    var pr = el.querySelector("[data-rgprop]"); if (pr) pr.onclick = function () { RGC.it = rgPropC(cls, live(cls)); RGC.prop = 1; redraw(); };
    var sd = el.querySelector("[data-rgsend]"); if (sd) sd.onclick = function () { if (rgSendC(cls) === false) toast("Coche au moins un groupe"); }; }
  function passBind(el, cls) { var v = live(cls); if (!v) return; var G = (v.grp && v.grp.g) || [], ordOf = function (x) { return (x.pass && x.pass.ord && x.pass.ord.length === G.length) ? x.pass.ord.slice() : G.map(function (_, i) { return i; }); };
    [].forEach.call(el.querySelectorAll("[data-pgo]"), function (b) { b.onclick = function () { var c = +b.dataset.pgo; liveSet(cls, function (x) { x.pass = x.pass || {}; x.pass.ord = ordOf(x); x.pass.cur = c; x.pass.at = Date.now(); }); }; });
    var pr = el.querySelector("[data-prand]"); if (pr) pr.onclick = function () { liveSet(cls, function (x) { var o = ordOf(x); for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = o[i]; o[i] = o[j]; o[j] = t; } x.pass = { ord: o, cur: -1, at: Date.now() }; }); };
    /* glisser une ligne pour changer l'ordre */
    var box = el.querySelector(".lc-pord"); if (!box) return; var D = null;
    if (window.EPSDND) { EPSDND.bind(box, { item: "[data-pr]", zone: "[data-pr]", drop: function (it, z) { var fr = +it.dataset.pr, to = +z.dataset.pr; if (fr === to) return; liveSet(cls, function (x) { var o = ordOf(x), g = o.splice(fr, 1)[0]; o.splice(to, 0, g); x.pass = x.pass || {}; x.pass.ord = o; }); } }); return; } /* ✋ même geste que partout (04/12/2026) */
    box.onpointerdown = function (e) { var r = e.target.closest("[data-pr]"); if (!r) return; D = { from: +r.dataset.pr, el: r }; r.classList.add("drag"); try { r.setPointerCapture(e.pointerId); } catch (er) {} };
    box.onpointermove = function (e) { if (!D) return; e.preventDefault(); [].forEach.call(box.querySelectorAll("[data-pr]"), function (x) { x.classList.remove("over"); }); var u = document.elementFromPoint(e.clientX, e.clientY), r = u && u.closest && u.closest("[data-pr]"); if (r) r.classList.add("over"); };
    box.onpointerup = function (e) { if (!D) return; var d = D; D = null; d.el.classList.remove("drag"); var u = document.elementFromPoint(e.clientX, e.clientY), r = u && u.closest && u.closest("[data-pr]"); if (!r) return; var to = +r.dataset.pr; if (to === d.from) return;
      liveSet(cls, function (x) { var o = ordOf(x), g = o.splice(d.from, 1)[0]; o.splice(to, 0, g); x.pass = x.pass || {}; x.pass.ord = o; }); }; }
  function stepBind(el, cls) { var q = function (s) { return el.querySelector(s); }, val = function () { return { nom: (q("[data-stn]") || {}).value || "", txt: (q("[data-stt]") || {}).value || "" }; };
    [].forEach.call(el.querySelectorAll("[data-stb]"), function (b) { b.onclick = function () { var o = val(); liveSet(cls, function (x) { x.stp = Object.assign(x.stp || {}, o, { bpm: +b.dataset.stb }); }); }; });
    var sd = q("[data-stsend]"); if (sd) sd.onclick = function () { var o = val(); liveSet(cls, function (x) { x.stp = Object.assign(x.stp || {}, o, { bpm: (x.stp && x.stp.bpm) || 125, at: Date.now(), go: 0, stop0: 0 }); }); toast("📤 Enchaînement envoyé"); };
    var go = q("[data-stgo]"); if (go) go.onclick = function () { liveSet(cls, function (x) { x.stp.go = Date.now() + 3000; x.stp.stop0 = 0; }); };
    var st = q("[data-ststop]"); if (st) st.onclick = function () { liveSet(cls, function (x) { x.stp.stop0 = Date.now(); }); }; }
  function wodBind(el, cls) { var q = function (s) { return el.querySelector(s); }, val = function () { return { nom: (q("[data-wn]") || {}).value || "", txt: (q("[data-wt]") || {}).value || "" }; };
    [].forEach.call(el.querySelectorAll("[data-wf]"), function (b) { b.onclick = function () { var o = val(); liveSet(cls, function (x) { x.wod = Object.assign(x.wod || {}, o, { fmt: b.dataset.wf }); }); }; });
    [].forEach.call(el.querySelectorAll("[data-wm]"), function (b) { b.onclick = function () { var o = val(); liveSet(cls, function (x) { x.wod = Object.assign(x.wod || {}, o, { min: +b.dataset.wm }); }); }; });
    var sd = q("[data-wsend]"); if (sd) sd.onclick = function () { var o = val(); if (!o.nom.trim() && !o.txt.trim()) { toast("Écris d'abord la séance"); return; } liveSet(cls, function (x) { x.wod = Object.assign({ fmt: "AMRAP", min: 10 }, x.wod || {}, o, { at: Date.now(), go: 0 }); }); toast("📤 Séance envoyée"); };
    var go = q("[data-wgo]"); if (go) go.onclick = function () { liveSet(cls, function (x) { x.wod.go = Date.now() + 5000; }); }; }

  /* ---- arrêt de la leçon (applis sans fenêtre propre) : rangement des groupes, puis arrêt ---- */
  function phStopDlg(cls, go) { phCss(); var v = live(cls); if (!v || !v.grp || !v.grp.g || !v.grp.g.length || phOwn()) return false; RGC = null; var md = document.createElement("div"); md.className = "lc-modal"; md.id = "lc-stopdlg"; md.style.zIndex = "2147483300";
    var draw = function () { md.innerHTML = '<div style="max-width:760px"><h2 style="margin:0 0 4px">⏹ Arrêter la leçon · ' + esc(cls) + '</h2><p class="lc-mut">Les tablettes quittent la leçon (reprise possible aujourd\'hui). Le rangement s\'affiche en grand sur la tablette des groupes choisis.</p>' + rgBoxC(cls, live(cls), 1) +
      '<div class="lc-row" style="margin-top:12px"><button type="button" class="lc-b" data-c>Annuler</button><button type="button" class="lc-b p" data-ok style="flex:1;min-height:52px;background:#C0392B;border-color:#C0392B">⏹ Arrêter et envoyer le rangement</button><button type="button" class="lc-b s" data-ok0>Arrêter sans rangement</button></div></div>';
      md.querySelector("[data-c]").onclick = function () { md.remove(); RGC = null; }; md.querySelector("[data-ok]").onclick = function () { rgSendC(cls); md.remove(); go(); }; md.querySelector("[data-ok0]").onclick = function () { RGC = null; md.remove(); go(); };
      rgBindC(md, cls, draw); };
    draw(); document.body.appendChild(md); return true; }

  /* ---- tablette de groupe (élèves) ---- */
  function gtabKey(v, gi) { return "eps.lcco." + APP + "." + v.st + "." + gi; }
  function bigOn(gi) { try { var x = localStorage.getItem("eps.lcbig"); return x == null ? gi >= 0 : x === "1"; } catch (e) { return gi >= 0; } }
  function coachScreen(v, gi) { var o = document.getElementById("lc-coach"); try { if (localStorage.getItem(gtabKey(v, gi))) { if (o) o.remove(); return; } } catch (e) {} var co = coachOfG(v, gi), key = gi + "|" + co; if (o && o.dataset.k === key) return; if (o) o.remove();
    o = document.createElement("div"); o.id = "lc-coach"; o.dataset.k = key; o.style.cssText = "position:fixed;inset:0;z-index:2147483400;background:#F4F2EC;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;font-family:system-ui,sans-serif;color:#14171C";
    var M = (v.grp.g[gi] || []).filter(function (n) { return !isAbs(v.cls, n); });
    o.innerHTML = '<div style="font:900 clamp(2.6rem,9vw,5.5rem)/1.05 system-ui;color:' + COL + '">' + esc(gNom(v, gi)) + '</div><div style="font:800 clamp(1.6rem,6vw,3.4rem) system-ui;margin:14px 0">🧢 Coach : ' + esc(co || "à choisir") + '</div><p style="font-size:1.2rem;color:#6A6F78">' + esc(M.join(", ")) + "</p>" +
      '<button type="button" data-ok style="min-height:90px;width:min(620px,100%);margin:18px 0;border:0;border-radius:4px;background:#1E8449;color:#fff;font:900 clamp(1.4rem,4vw,2rem) system-ui">✋ C\'est bien moi</button>' +
      '<details style="max-width:760px;width:100%;text-align:left"><summary style="font-weight:800;padding:10px 0;cursor:pointer">Ce n\'est pas moi · le coach est absent</summary><div class="lc-seg" style="flex-wrap:wrap">' + M.map(function (n) { return '<button type="button" data-co="' + esc(n) + '">' + esc(n) + "</button>"; }).join("") + "</div><p class=\"lc-mut\">Ton enseignant le voit et peut le changer.</p></details>";
    o.querySelector("[data-ok]").onclick = function () { try { localStorage.setItem(gtabKey(v, gi), "1"); } catch (e) {} o.remove(); tutoGrp(); };
    [].forEach.call(o.querySelectorAll("[data-co]"), function (b) { b.onclick = function () { try { localStorage.setItem(gtabKey(v, gi), "1"); localStorage.setItem("eps.lccoN." + APP + "." + v.st + "." + gi, b.dataset.co); } catch (e) {} o.remove(); tutoGrp(); gvPut({ cls: v.cls, gi: gi, k: "coach", n: b.dataset.co }); }; });
    document.body.appendChild(o); bip(2); }
  /* 👋 tutoriel de 30 s (04/12/2026, demande de l'enseignant) : à la première utilisation d'une tablette de groupe, juste après « C'est bien moi » ;
     une seule fois par tablette (eps.tuto.grp.v1) ; désactivable dans 🎛 Paramètres (tuto_grp). EPSLC.tuto() le remontre. */
  function tutoGrp(force) { try { if (!force && (localStorage.getItem("eps.tuto.grp.v1") || (window.EPSP && +EPSP.p({ id: "tuto_grp", sec: "Leçon en cours", label: "👋 Tutoriel de 30 s à la première ouverture d'une tablette de groupe (1 = oui, 0 = non)", type: "number", def: 1 }) === 0))) return; } catch (e) {}
    var st = function (i, t, d) { return '<div style="display:flex;gap:14px;align-items:flex-start;text-align:left;margin:12px 0;font-size:1.15rem"><b style="flex:0 0 46px;height:46px;display:flex;align-items:center;justify-content:center;background:' + COL + ';color:#fff;font-size:1.5rem;border-radius:3px">' + i + "</b><div><b>" + t + "</b><br>" + d + "</div></div>"; };
    popC("tuto", "#1F5F8B", "👋 Votre tablette de groupe en 30 secondes",
      st("1", "Les onglets en haut", "📋 Leçon · ▶ Situations · 🏆 Matchs ou passages · 🧹 Rangement : la tablette change d'onglet toute seule quand le professeur passe à la phase suivante.") +
      st("2", "Valider", "Quand votre groupe réussit une situation, touchez ✅ : la réussite est notée pour chaque élève présent du groupe.") +
      st("3", "Les messages", "Une grande fenêtre = un message du professeur ou une nouvelle situation : lisez-la ensemble, puis touchez le bouton vert.") +
      st("4", "L'envoi", "En bas à gauche : « ✓ Tout est envoyé ». Si « ⏳ en attente » s'affiche, ne fermez pas l'appli et restez sur le wifi."),
      "👍 C'est compris", function () { try { localStorage.setItem("eps.tuto.grp.v1", String(Date.now())); } catch (e) {} }); }
  var POPQ = [];
  function popC(id, col, title, html, okTxt, onOk) { phCss(); var o = document.getElementById("lc-pop"); if (o) { POPQ.push([id, col, title, html, okTxt, onOk]); return; } /* une fenêtre à la fois : les suivantes attendent « OK » */ o = document.createElement("div"); o.id = "lc-pop"; o.style.cssText = "position:fixed;inset:0;z-index:2147483450;background:rgba(20,23,28,.9);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;font-family:system-ui,sans-serif";
    o.innerHTML = '<div style="background:#fff;color:#14171C;max-width:900px;width:100%;margin:auto 0;padding:18px;border-top:8px solid ' + col + ';border-radius:4px"><div style="text-align:center;font:900 clamp(1.6rem,5vw,2.6rem) system-ui;color:' + col + '">' + title + "</div>" + html + '<button type="button" data-ok style="display:block;width:100%;min-height:64px;margin-top:14px;border:0;border-radius:4px;background:' + col + ';color:#fff;font:900 20px system-ui">' + okTxt + "</button></div>";
    o.querySelector("[data-ok]").onclick = function () { o.remove(); if (onOk) onOk(); var nx = POPQ.shift(); if (nx) setTimeout(function () { popC.apply(null, nx); }, 150); }; document.body.appendChild(o); try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} bip(3); }
  var MET = { t: null, key: "" };
  function metro(bpm, go) { if (MET.t) { clearInterval(MET.t); MET.t = null; } if (!bpm) return; var ac; try { ac = AC || (AC = new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { return; } var per = 60 / bpm, next = 0, n = 0;
    MET.t = setInterval(function () { var now = Date.now(); if (now < go) return; if (!next) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.2) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = n % 4 === 0 ? 1320 : 880; g.gain.setValueAtTime(0.4, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.05); o.connect(g); g.connect(ac.destination); o.start(next); o.stop(next + 0.06); next += per; n++; } }, 50); }
  /* 📢 Changements vus par les élèves (07/12/2026, demande de l'enseignant : « quand je déplace ou scinde les groupes, ou change les rôles, les élèves le voient ») :
     la tablette du groupe garde la dernière composition vue (élèves, terrain, rôles). Si l'enseignant change quelque chose, une fenêtre s'ouvre
     (arrivées, départs, terrain, rôles) et chaque élève touche « Vu » ; la tablette de contrôle liste dans « À traiter » ceux qui n'ont pas confirmé.
     o = { cls, key (identifiant du groupe), label (nom du groupe), names [élèves], ter (numéro de terrain ou ""), roles { élève: rôle } } */
  function gwSnap() { try { return JSON.parse(localStorage.getItem("eps.gw." + APP) || "{}"); } catch (e) { return {}; } }
  function grpWatch(o) { try { if (!o || !o.cls || o.key == null || !Array.isArray(o.names)) return; var A = gwSnap(), k = o.cls + "|" + o.key, d = today(), cur = { names: o.names.slice().sort(), ter: o.ter || "", roles: o.roles || {}, d: d }, pv = A[k];
      var save = function () { A[k] = cur; Object.keys(A).forEach(function (x) { if (A[x].d !== d) delete A[x]; }); try { localStorage.setItem("eps.gw." + APP, JSON.stringify(A)); } catch (e) {} };
      if (!pv || pv.d !== d) { save(); return; } var add = cur.names.filter(function (n) { return pv.names.indexOf(n) < 0; }), rem = pv.names.filter(function (n) { return cur.names.indexOf(n) < 0; }), terC = String(pv.ter || "") !== String(cur.ter || ""),
        rol = cur.names.filter(function (n) { return (cur.roles[n] || "") !== (pv.roles[n] || "") && pv.names.indexOf(n) >= 0; });
      if (!add.length && !rem.length && !terC && !rol.length) return; save(); var at0 = Date.now(), who = cur.names.filter(function (n) { return !isAbs(o.cls, n); });
      gvPut({ cls: o.cls, gi: String(o.key), k: "gchg", at0: at0, g: o.label || "", noms: who });
      var L = (add.length ? '<p style="font:800 1.35rem system-ui;margin:10px 0">➕ Arrive' + (add.length > 1 ? "nt" : "") + " dans le groupe : " + esc(add.join(", ")) + "</p>" : "") + (rem.length ? '<p style="font:800 1.35rem system-ui;margin:10px 0">➖ Part' + (rem.length > 1 ? "ent" : "") + " dans un autre groupe : " + esc(rem.join(", ")) + "</p>" : "") +
        (terC ? '<p style="font:900 1.6rem system-ui;margin:10px 0;color:#B3261E">🏟 ' + (cur.ter ? "Allez au terrain " + esc(cur.ter) : "Plus de terrain attribué") + (pv.ter ? " <small>(avant : terrain " + esc(pv.ter) + ")</small>" : "") + "</p>" : "") +
        (rol.length ? rol.map(function (n) { return '<p style="font:800 1.3rem system-ui;margin:8px 0">🎭 ' + esc(n) + " : " + esc(cur.roles[n] || "joueur") + "</p>"; }).join("") : "");
      var B = '<p style="margin:14px 0 6px;font-weight:700">Chacun touche son nom quand il a vu :</p><div data-gvu style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px">' + who.map(function (n) { return '<button type="button" data-n="' + esc(n) + '" style="min-height:56px;border:2px solid #C4C8CF;background:#fff;font:800 17px system-ui;border-radius:3px">' + esc(n) + (cur.roles[n] ? '<br><small style="font-weight:600">' + esc(cur.roles[n]) + "</small>" : "") + "</button>"; }).join("") + "</div>";
      popC("gw", "#B3261E", "📢 Changement de l'enseignant", (o.label ? '<p style="text-align:center;font-weight:700;margin:4px 0">' + esc(o.label) + "</p>" : "") + L + B, "✓ Tout le monde a vu");
      var P = document.getElementById("lc-pop"); if (P) P.querySelectorAll("[data-gvu] [data-n]").forEach(function (b) { b.onclick = function () { if (b.dataset.v) return; b.dataset.v = 1; b.style.background = "#2E8540"; b.style.color = "#fff"; b.style.borderColor = "#2E8540"; b.insertAdjacentHTML("afterbegin", "✓ "); gvPut({ cls: o.cls, gi: String(o.key), k: "gvu", at0: at0, el: b.dataset.n }); }; });
    } catch (e) {} }
  /* élèves qui n'ont pas encore touché « Vu » après un changement (40 dernières minutes) : [{ g, nom }] */
  function grpPend(cls) { try { var L = gvAll(cls), now = Date.now(), R = [], last = {}; L.filter(function (x) { return x.k === "gchg" && x.at0 > now - 40 * 6e4; }).forEach(function (x) { if (!last[x.gi] || last[x.gi].at0 < x.at0) last[x.gi] = x; });
      Object.keys(last).forEach(function (gi) { var x = last[gi]; (x.noms || []).forEach(function (n) { if (!L.some(function (y) { return y.k === "gvu" && y.gi === gi && y.at0 === x.at0 && y.el === n; })) R.push({ g: x.g || "", nom: n }); }); }); return R; } catch (e) { return []; } }
  /* relevé de la leçon sur une tablette élève (appelé par tickStudent) */
  function phTick(V, L) { if (phOwn()) return; var gi = gtOwn() ? -1 : myGi(V.cls), now = Date.now();
    var sn = snOfG(V, gi); if (sn && !seen("sn" + V.id + sn.at + "|" + gi)) { markSeen("sn" + V.id + sn.at + "|" + gi); if (sn.at > now - 15 * 6e4) { var src = phImg(sn.ref, V.cls); popC("sn", "#F0A030", "▶ Nouvelle situation", '<h2 style="margin:10px 0">' + esc(sn.t) + "</h2>" + phFiche(Object.assign({ src: src }, sn), 1), "👍 On y va", function () { if (gi >= 0) gvPut({ cls: V.cls, gi: gi, k: "vu", at0: sn.at }); GTAB[V.id] = "sit"; var so = document.getElementById("lc-st"); if (so && so.style.display !== "none") showStudent(L, V); }); } }
    if (gi >= 0 && V.diag && V.diag[gi] && !seen("dg" + V.id + V.diag[gi])) { markSeen("dg" + V.id + V.diag[gi]); if (V.diag[gi] > now - 20 * 6e4) diagOpen(V, gi); }
    if (gi >= 0 && V.obsx && V.obsx.p && V.obsx.p[gi] != null && !seen("ox" + V.id + V.obsx.at + gi)) { markSeen("ox" + V.id + V.obsx.at + gi); var tgn = gNom(V, V.obsx.p[gi]); popC("oxs", COL, "👀 Observation croisée", '<p style="font-size:1.3em">Votre groupe observe <b>' + esc(tgn) + "</b>.</p><p>Un critère après l'autre, pour chaque élève de ce groupe.</p>", "👀 On commence", function () { obsxOpen(V, gi); }); }
    if (gi < 0) return;
    if (V.grp && V.grp.g && V.grp.g[gi]) coachScreen(V, gi);
    if (V.grp && V.grp.g && V.grp.g[gi]) { var CO = V.grp.co && V.grp.co[gi], RL = {}; if (CO) RL[CO] = "Coach"; /* coach choisi par l'enseignant seulement (le coach proposé change tout seul) */ grpWatch({ cls: V.cls, key: gi, label: gNom(V, gi), names: V.grp.g[gi], ter: V.grp.ter && V.grp.ter[gi] != null ? V.grp.ter[gi] : "", roles: RL }); }
    if (V.ph && !seen("ph" + V.id + V.ph.at)) { markSeen("ph" + V.id + V.ph.at); var t = { sit: "sit", p4: "p4", fin: "rang" }[V.ph.k] || "lecon"; if (GTAB[V.id] !== t) { GTAB[V.id] = t; var so = document.getElementById("lc-st"); if (so && so.style.display !== "none") showStudent(L, V); } }
    if (V.rg && Object.keys(V.rg.it || {}).some(function (k) { return (V.rg.it[k] || []).indexOf(gi) >= 0; }) && !seen("rg" + V.id + V.rg.at + "|" + gi)) { markSeen("rg" + V.id + V.rg.at + "|" + gi); var IT = rgItems(), mine0 = Object.keys(V.rg.it).filter(function (k) { return V.rg.it[k].indexOf(gi) >= 0; });
      popC("rg", "#1F5F8B", "🧹 Rangement", mine0.map(function (k) { var av = V.rg.it[k].filter(function (i) { return i !== gi; }).map(function (i) { return gNom(V, i); }); return '<p style="font:800 1.4rem system-ui;margin:10px 0">' + esc(IT[k] || "Matériel") + (av.length ? ' <small style="font-weight:600">avec ' + esc(av.join(", ")) + "</small>" : "") + "</p>"; }).join(""), "👍 On y va", function () { GTAB[V.id] = "rang"; }); }
    if (V.pass && V.pass.cur != null && V.pass.cur >= 0 && !seen("pa" + V.id + V.pass.at + "|" + gi)) { markSeen("pa" + V.id + V.pass.at + "|" + gi); var o = V.pass.ord || [], c = V.pass.cur;
      if (o[c] === gi) popC("pa", "#B45309", "🎭 C'est à vous !", '<p style="text-align:center;font-size:1.3rem">' + esc(gNom(V, gi)) + " : en place, on passe maintenant.</p>", "👍 On y va");
      else if (o[c + 1] === gi) popC("pa", "#1F5F8B", "⏳ Préparez-vous", '<p style="text-align:center;font-size:1.3rem">Vous passez après <b>' + esc(gNom(V, o[c])) + "</b>.</p>", "👍 Compris"); }
    if (V.stp && V.stp.at) { var k2 = V.stp.go + "|" + V.stp.stop0 + "|" + V.stp.bpm; if (MET.key !== k2) { MET.key = k2; metro(V.stp.go && !(V.stp.stop0 > V.stp.go) ? +V.stp.bpm || 125 : 0, V.stp.go || 0); } }
    if (V.wod && V.wod.at && !seen("wd" + V.id + V.wod.at)) { markSeen("wd" + V.id + V.wod.at); GTAB[V.id] = "p4"; popC("wd", "#B45309", "🏋 Séance du jour", '<h2 style="margin:10px 0">' + esc(V.wod.nom || "WOD") + " · " + esc(V.wod.fmt || "") + " " + (V.wod.min || "") + ' min</h2><p style="white-space:pre-line;font-size:1.2rem">' + esc(V.wod.txt || "") + "</p>", "👍 On y va", function () { var so = document.getElementById("lc-st"); if (so && so.style.display !== "none") showStudent(L, V); }); } }
  /* onglets de la tablette de groupe, posés sur la fiche de leçon élève (showStudent) */
  var WODR = {};
  function grpFrame(o, l, v) { phCss(); if (!v || !v.on || gtOwn()) return; var gi = myGi(v.cls); o.classList.toggle("lc-big", bigOn(gi)); var hd = o.querySelector(".hd");
    if (hd && !hd.querySelector("[data-big]")) { var bb = document.createElement("button"); bb.type = "button"; bb.setAttribute("data-big", ""); bb.textContent = o.classList.contains("lc-big") ? "🔍 Normal" : "🔍 Grand"; bb.onclick = function () { var on = !o.classList.contains("lc-big"); try { localStorage.setItem("eps.lcbig", on ? "1" : "0"); } catch (e) {} o.classList.toggle("lc-big", on); bb.textContent = on ? "🔍 Normal" : "🔍 Grand"; }; hd.insertBefore(bb, hd.querySelector("[data-x]")); }
    if (gi < 0) return; if (!o.dataset.prev) o.style.zIndex = "2147483050"; /* tablette de groupe : la leçon passe au-dessus de l'accueil élève */ var l4 = phList()[3], T = [["lecon", "📋 Leçon"], ["sit", "▶ Situations"], ["p4", l4[1] + " " + l4[2]], ["rang", "🧹 Rangement"]], cur = GTAB[v.id] || "lecon", inn = o.querySelector(".in");
    var bar = document.createElement("div"); bar.className = "lc-gtabs"; bar.innerHTML = '<span class="g">' + esc(gNom(v, gi)) + (coachOfG(v, gi) ? " · 🧢 " + esc(coachOfG(v, gi)) : "") + "</span>" + T.map(function (x) { return '<button type="button" data-gt="' + x[0] + '" class="' + (x[0] === cur ? "on" : "") + '">' + x[1] + "</button>"; }).join("");
    if (hd) hd.parentNode.insertBefore(bar, hd.nextSibling); else o.insertBefore(bar, o.firstChild);
    [].forEach.call(bar.querySelectorAll("[data-gt]"), function (b) { b.onclick = function () { GTAB[v.id] = b.dataset.gt; showStudent(l, v); }; });
    if (cur === "lecon" || !inn) return; [].forEach.call(inn.children, function (c) { if (!c.classList.contains("hd") && !c.classList.contains("lc-gtabs")) c.style.display = "none"; });
    var box = document.createElement("div"); box.className = "lc-gtc"; inn.appendChild(box);
    if (cur === "sit") { var sn = snOfG(v, gi), GV = gvAll(v.cls).filter(function (x) { return x.gi === gi && x.k === "val"; }), sits = (l && l.sits || []).filter(function (s) { return s && (s.t || s.cons); });
      var vb = function (key) { var ok = GV.some(function (x) { return x.key === key; }); return ok ? '<div class="lc-gok">✓ Situation validée</div>' : '<button type="button" class="lc-gval" data-gval="' + esc(key) + '">✓ Situation validée</button>'; };
      box.innerHTML = (sn ? '<div class="bk now"><h3>▶ ' + (sn.moi ? "Pour votre groupe" : "Situation en cours") + " : " + esc(sn.t) + "</h3>" + phFiche(Object.assign({ src: phImg(sn.ref, v.cls) }, sn)) + vb("sn" + sn.at) + "</div>" : "") +
        sits.map(function (s, i) { return '<div class="bk"><h3>🏃 Situation ' + (i + 1) + (s.t ? " · " + esc(s.t) : "") + "</h3>" + phFiche(Object.assign({ src: s.img ? imgSrcOf(s.img) : "" }, s)) + vb((l.id || "") + ":s" + i) + "</div>"; }).join("") + (!sn && !sits.length ? '<div class="bk"><p>Ton enseignant enverra les situations ici.</p></div>' : "");
      [].forEach.call(box.querySelectorAll("[data-gval]"), function (b) { b.onclick = function () { var k0 = b.dataset.gval, isSn = sn && k0 === "sn" + sn.at; gvPut({ cls: v.cls, gi: gi, k: "val", key: k0, at0: isSn ? sn.at : 0 });
        /* 🔗 relié (04/12/2026) : chaque présent du groupe reçoit la réussite de la situation (eps.lecres) → 📒 carnet (mon parcours) et 🧭 compétences (critères travaillés par la situation) */
        var rk = isSn ? sn.key : k0; if (rk && /:s\d+$/.test(rk)) (v.grp.g[gi] || []).forEach(function (n) { if (!isAbs(v.cls, n)) try { resSet(v.cls, n, rk, 2); } catch (e) {} });
        b.outerHTML = '<div class="lc-gok">✓ Situation validée</div>'; }; }); }
    else if (cur === "p4") box.innerHTML = p4Stu(v, gi, box, l);
    else { var IT = rgItems(), mine0 = v.rg ? Object.keys(v.rg.it || {}).filter(function (k) { return (v.rg.it[k] || []).indexOf(gi) >= 0; }) : [], done = v.rg && gvAll(v.cls).some(function (x) { return x.k === "rg" && x.gi === gi && x.at0 === v.rg.at; });
      box.innerHTML = '<div class="bk' + (mine0.length && !done ? " now" : "") + '"><h3>🧹 Rangement</h3>' + (mine0.length ? mine0.map(function (k) { return '<p style="font-weight:800;font-size:1.2em">' + esc(IT[k] || "Matériel") + "</p>"; }).join("") + (done ? '<div class="lc-gok">✓ C\'est rangé</div>' : '<button type="button" class="lc-gval" data-grg>✓ C\'est rangé</button>') : "<p>Pas de rangement pour votre groupe aujourd'hui" + (v.rg ? "" : " (ton enseignant le dira en fin de leçon)") + ".</p>") + "</div>" + (v.rang && v.rang.g != null ? '<div class="bk rang"><h3>🧹 Groupe de rangement : ' + (v.rang.g + 1) + "</h3><div>" + esc((v.rang.noms || []).join(", ")) + "</div></div>" : "") + '<div class="bk"><h3>🏁 Bilan</h3><p>Fais ton bilan dans 📋 Leçon (en bas) ou dans 📒 Mon carnet.</p></div>';
      var rb = box.querySelector("[data-grg]"); if (rb) rb.onclick = function () { gvPut({ cls: v.cls, gi: gi, k: "rg", at0: v.rg.at }); rb.outerHTML = '<div class="lc-gok">✓ C\'est rangé</div>'; }; } }
  function p4Stu(v, gi, box, l) { var k = p4k(), h = "";
    if (k === "wod") { var X = v.wod; if (!X || !X.at) return '<div class="bk"><p>Ton enseignant enverra la séance ici.</p></div>'; var M = ((v.grp && v.grp.g[gi]) || []).filter(function (n) { return !isAbs(v.cls, n); }), key = v.id + X.at; WODR[key] = WODR[key] || {};
      h = '<div class="bk now"><h3>🏋 ' + esc(X.nom || "Séance") + " · " + esc(X.fmt || "") + " " + (X.min || "") + ' min</h3><p style="white-space:pre-line;font-size:1.2em">' + esc(X.txt || "") + '</p><div class="lc-wt" data-wt>' + (X.go ? "" : "En attente du top départ") + "</div></div>" +
        '<div class="bk"><h3>📝 Résultats ' + (X.fmt === "For time" ? "(temps : touche « J'ai fini »)" : "(répétitions)") + "</h3>" + M.map(function (n) { var r = WODR[key][n] || 0, sent = gvAll(v.cls).some(function (x) { return x.k === "wod" && x.at0 === X.at && x.eleve === n; });
          return '<div class="lc-wr"><b>' + esc(n) + "</b>" + (X.fmt === "For time" ? '<button type="button" class="lc-b" data-wfin="' + esc(n) + '">' + (r ? wodFmt({ val: r, unit: "s" }) : "🏁 J'ai fini") + "</button>" : '<span class="pad">' + [-1, 1, 5, 10].map(function (d) { return '<button type="button" data-wp="' + esc(n) + "|" + d + '">' + (d > 0 ? "+" : "−") + Math.abs(d) + "</button>"; }).join("") + '</span><span class="v">' + r + "</span>") + '<button type="button" class="lc-b p" data-wsv="' + esc(n) + '"' + (r ? "" : " disabled") + ">" + (sent ? "✓ Renvoyer" : "📤 Envoyer") + "</button></div>"; }).join("") + "</div>";
      setTimeout(function () { var t = box.querySelector("[data-wt]"); if (!t || !X.go) return; var tick = function () { if (!t.isConnected) return; var s = Math.floor((Date.now() - X.go) / 1000), lim = (+X.min || 10) * 60; t.textContent = s < 0 ? "Départ dans " + (-s) + " s" : X.fmt === "For time" ? "⏱ " + wodFmt({ val: s, unit: "s" }) : s >= lim ? "⏰ Terminé" : "⏱ " + wodFmt({ val: lim - s, unit: "s" }) + (X.fmt === "EMOM" ? " · minute " + (Math.floor(s / 60) + 1) : ""); setTimeout(tick, 500); }; tick(); }, 0);
      setTimeout(function () { [].forEach.call(box.querySelectorAll("[data-wp]"), function (b) { b.onclick = function () { var p = b.dataset.wp.split("|"); WODR[key][p[0]] = Math.max(0, (WODR[key][p[0]] || 0) + (+p[1])); showStudent(l, v); }; });
        [].forEach.call(box.querySelectorAll("[data-wfin]"), function (b) { b.onclick = function () { if (!X.go) { toast("Attends le top départ"); return; } WODR[key][b.dataset.wfin] = Math.max(1, Math.floor((Date.now() - X.go) / 1000)); showStudent(l, v); }; });
        [].forEach.call(box.querySelectorAll("[data-wsv]"), function (b) { b.onclick = function () { var n = b.dataset.wsv, r = WODR[key][n]; if (!r) return; gvPut({ id: "w" + X.at + nn(n), cls: v.cls, gi: gi, k: "wod", at0: X.at, nom: X.nom || "", eleve: n, val: r, unit: X.fmt === "For time" ? "s" : "rep" }); toast("📤 Résultat envoyé"); showStudent(l, v); }; }); }, 0);
      return h; }
    if (k === "step" && v.stp && v.stp.at) h += '<div class="bk now"><h3>🎵 ' + esc(v.stp.nom || "Enchaînement") + " · " + (+v.stp.bpm || 125) + ' BPM</h3><p style="white-space:pre-line;font-size:1.2em">' + esc(v.stp.txt || "") + "</p><p>" + (v.stp.go && !(v.stp.stop0 > v.stp.go) ? "🔊 Le métronome joue sur toutes les tablettes." : "Le métronome démarre au signal de ton enseignant.") + "</p></div>";
    if (k === "pass" || k === "step") { var P = v.pass || {}, o = P.ord || [], c = P.cur == null ? -1 : P.cur, CR = passCrit(), cg = o[c];
      h += '<div class="bk"><h3>🎭 Ordre de passage</h3>' + (o.length ? o.map(function (g, i) { return '<div style="padding:4px 8px;' + (g === gi ? "background:" + COL + "22;font-weight:800" : "") + '">' + (i + 1) + ". " + esc(gNom(v, g)) + (i === c ? " · 🎭 en scène" : i === c + 1 ? " · ⏳ prochain" : i < c ? " · ✓" : "") + (g === gi ? " 👈" : "") + "</div>"; }).join("") : "<p>Ton enseignant donnera l'ordre de passage.</p>") + "</div>";
      if (c >= 0 && cg != null && cg !== gi) { var nk0 = "pn" + v.id + P.at + "|" + cg, done = gvAll(v.cls).some(function (x) { return x.k === "note" && x.gi === gi && x.tgt === cg && x.pa === P.at; });
        h += '<div class="bk now"><h3>👀 Notez ' + esc(gNom(v, cg)) + "</h3>" + (done ? '<div class="lc-gok">✓ Note envoyée</div>' : CR.map(function (cr, j) { return '<div class="lc-wr"><b>' + esc(cr) + '</b><span class="lc-seg">' + [1, 2, 3, 4].map(function (n) { return '<button type="button" data-pn="' + j + "|" + n + '" class="' + (((WODR[nk0] || {})[j]) === n ? "on" : "") + '">' + n + "</button>"; }).join("") + "</span></div>"; }).join("") + '<button type="button" class="lc-gval" data-pns>📤 Envoyer notre note</button>') + "</div>";
        setTimeout(function () { [].forEach.call(box.querySelectorAll("[data-pn]"), function (b) { b.onclick = function () { var p = b.dataset.pn.split("|"); WODR[nk0] = WODR[nk0] || {}; WODR[nk0][+p[0]] = +p[1]; showStudent(l, v); }; });
          var s = box.querySelector("[data-pns]"); if (s) s.onclick = function () { var N = WODR[nk0] || {}; if (Object.keys(N).length < CR.length) { toast("Note chaque critère (1 à 4)"); return; } gvPut({ cls: v.cls, gi: gi, k: "note", tgt: cg, tgN: (v.grp.g[cg] || []).slice(), pa: P.at, n: N }); toast("📤 Note envoyée"); showStudent(l, v); }; }, 0); }
      return h; }
    return '<div class="bk"><h3>' + phList()[3][1] + " " + esc(phList()[3][2]) + "</h3><p>Suis les consignes de ton enseignant dans l'écran de l'activité.</p></div>"; }
  /* résumé du jour (14) et carnet : ce que les tablettes de groupe ont renvoyé */
  function phRecap(cls, v) { if (!v) return ""; var G = (v.grp && v.grp.g) || [], GV = gvAll(cls), h = "";
    if (v.sn && (v.sn.all || Object.keys(v.sn.g || {}).length)) { var L = []; if (v.sn.all) L.push("Tous : " + v.sn.all.t); Object.keys(v.sn.g || {}).forEach(function (i) { L.push(gNom(v, +i) + " : " + v.sn.g[i].t); }); h += '<div class="lc-box"><h3>▶ Situations envoyées</h3>' + L.map(function (x) { return "<div>" + esc(x) + "</div>"; }).join("") + "</div>"; }
    var VA = GV.filter(function (x) { return x.k === "val"; }); if (VA.length) h += '<div class="lc-box"><h3>✅ Situations validées par les groupes</h3>' + G.map(function (g, i) { var n = VA.filter(function (x) { return x.gi === i; }).length; return n ? "<div>" + esc(gNom(v, i)) + " : " + n + "</div>" : ""; }).join("") + "</div>";
    var NO = GV.filter(function (x) { return x.k === "note"; }), CR = passCrit(); if (NO.length) h += '<div class="lc-box"><h3>🎭 Passages : notes des spectateurs</h3><table><tr><th>Groupe</th>' + CR.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>" + G.map(function (g, i) { var N = NO.filter(function (x) { return x.tgt === i; }); if (!N.length) return ""; return "<tr><td>" + esc(gNom(v, i)) + " (" + N.length + ")</td>" + CR.map(function (c, k) { var a = N.map(function (x) { return +((x.n || {})[k]) || 0; }).filter(Boolean); return "<td>" + (a.length ? Math.round(a.reduce(function (s, y) { return s + y; }, 0) / a.length * 10) / 10 : "—") + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
    var WD = GV.filter(function (x) { return x.k === "wod"; }); if (WD.length) h += '<div class="lc-box"><h3>🏋 Séance : résultats</h3>' + WD.map(function (x) { var b = wodBest(cls, x.nom, x.eleve, x.at0); return "<div>" + esc(x.eleve) + " · " + esc(x.nom) + " : <b>" + esc(wodFmt(x)) + "</b>" + (b != null ? " (avant " + esc(wodFmt({ val: b, unit: x.unit })) + ")" : "") + "</div>"; }).join("") + "</div>";
    if (v.rg) { var IT = rgItems(); h += '<div class="lc-box"><h3>🧹 Rangement</h3>' + Object.keys(v.rg.it || {}).map(function (k) { return "<div>" + esc(IT[k] || "") + " : " + (v.rg.it[k] || []).map(function (i) { return esc(gNom(v, i)) + (GV.some(function (x) { return x.k === "rg" && x.gi === i && x.at0 === v.rg.at; }) ? " ✓" : " ⏳"); }).join(", ") + "</div>"; }).join("") + "</div>"; }
    return h; }
  /* 🔗 « tout relié » (04/12/2026, demande de l'enseignant : une note de l'évaluation va dans le carnet de l'élève et dans les compétences) :
     le carnet d'entraînement de l'activité montre aussi l'évaluation de l'activité (relevé eps-ref « sn| » : note et degré par critère),
     les compétences (EPSREF.htmlProfil, visibles de l'élève si l'enseignant l'a permis), les notes de passage reçues par son groupe, et ouvre
     le carnet complet (toutes activités) */
  function evCarnet(cls, n) { var R = window.EPSREF, h = ""; if (!R) return ""; var key = R.nk(n);
    try { var S = R.snaps({ cls: cls, key: key }).filter(function (x) { return x.app === APP || x.app === CODE || same(x.nom, NOM) || String(x.nom || "").indexOf(NOM) === 0; });
      if (S.length) h += '<div class="bk"><h3>📋 Mon évaluation en ' + esc(NOM) + "</h3>" + S.map(function (x) { var e = x.el[key] || {}, P = e.p || {};
        return "<div style=\"margin:4px 0 8px\"><b>" + esc(x.nom || NOM) + "</b>" + (e.n != null && e.n !== "" ? ' · note <b>' + esc(String(e.n).replace(".", ",")) + "</b>" : "") + (e.st ? " · " + esc(e.st) : "") +
          (x.crit || []).map(function (c) { var v0 = R.val(P[c.id]); return v0 == null ? "" : '<div style="display:flex;gap:8px;align-items:center;padding:2px 0">' + R.pill(v0) + "<span>" + esc(c.nom || "") + "</span></div>"; }).join("") + "</div>"; }).join("") + "</div>"; } catch (e) {}
    try { if (isT() || (R.cfg && R.cfg().carnet)) { R.css && R.css(); var pf = R.htmlProfil(key, { eleve: !isT() }); if (pf) h += '<div class="bk">' + pf + "</div>"; } } catch (e) {}
    var base = (document.querySelector('script[src*="eps-lecons.js"]') || {}).src || ""; base = base.replace(/eps-lecons\.js.*$/, "");
    if (base) h += '<div class="bk"><a href="' + esc(base + "carnet/") + '" style="font-weight:800">📒 Mon carnet complet : toutes les activités, notes et compétences →</a></div>';
    return h; }
  /* 🏆 taux d'activité d'un élève pour la proposition de degré (eps-eval.js, source « activite ») : notes des spectateurs reçues par son groupe (/4),
     séances (résultat / meilleur de la classe ce jour-là ; temps : meilleur / le sien), et ce que l'appli ajoute (window.epsActRateApp : matchs gagnés…) */
  window.epsActRate = function (cls, n) { var k0 = ekey(n), V = [];
    try { all(KGV).forEach(function (x) { if (!same(x.cls, cls)) return; if (x.k === "note" && (x.tgN || []).some(function (y) { return ekey(y) === k0; })) { var a = Object.keys(x.n || {}).map(function (j) { return +x.n[j]; }).filter(Boolean); if (a.length) V.push(a.reduce(function (s, y) { return s + y; }, 0) / a.length / 4); }
      if (x.k === "wod" && ekey(x.eleve) === k0 && x.val > 0) { var L = all(KGV).filter(function (y) { return y.k === "wod" && y.at0 === x.at0 && y.val > 0; }), b = x.unit === "s" ? Math.min.apply(null, L.map(function (y) { return y.val; })) : Math.max.apply(null, L.map(function (y) { return y.val; })); V.push(x.unit === "s" ? b / x.val : x.val / b); } }); } catch (e) {}
    try { var ap = window.epsActRateApp ? epsActRateApp(cls, n) : null; if (ap != null && isFinite(+ap)) V.push(+ap); } catch (e) {}
    return V.length ? Math.max(0, Math.min(1, V.reduce(function (s, y) { return s + y; }, 0) / V.length)) : null; };
  function phCarnet(cls, n) { var k0 = ekey(n), NO = all(KGV).filter(function (x) { return x.k === "note" && same(x.cls, cls) && (x.tgN || []).some(function (y) { return ekey(y) === k0; }); }), CR = passCrit(), hp = "";
    if (NO.length) { var D = {}; NO.forEach(function (x) { (D[x.d] = D[x.d] || []).push(x); }); hp = '<div class="bk"><h3>🎭 Ce que les spectateurs ont noté (mon groupe)</h3>' + Object.keys(D).sort().reverse().map(function (d) { return "<div><b>" + esc(fr(d)) + "</b> · " + CR.map(function (c, j) { var a = D[d].map(function (x) { return +((x.n || {})[j]) || 0; }).filter(Boolean); return a.length ? esc(c) + " " + (Math.round(a.reduce(function (s, y) { return s + y; }, 0) / a.length * 10) / 10) + "/4" : ""; }).filter(Boolean).join(" · ") + "</div>"; }).join("") + "</div>"; }
    return evCarnet(cls, n) + hp + phCarnet0(cls, n); }
  function phCarnet0(cls, n) { var L = all(KGV).filter(function (x) { return x.k === "wod" && same(x.cls, cls) && x.eleve === n; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); if (!L.length) return "";
    return '<div class="bk"><h3>🏋 Mes séances</h3>' + L.slice(0, 20).map(function (x) { return "<div>" + esc(fr(x.d)) + " · " + esc(x.nom || "Séance") + " : <b>" + esc(wodFmt(x)) + "</b></div>"; }).join("") + "</div>"; }
  function phCss2() { if (document.getElementById("lc-phcss2")) return; var st = document.createElement("style"); st.id = "lc-phcss2"; st.textContent = ".lc-snr{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff;border:0;border-top:1px solid #EFEBE3;padding:11px 6px;font:600 15px system-ui,sans-serif;color:#14171C;cursor:pointer}.lc-snr b{flex:0 1 auto}.lc-snr small{flex:1}.lc-snr:hover{background:#F7F5F0}.lc-snx{border:1px solid #C9C3B6;padding:4px 8px;border-radius:4px;font-weight:700;font-size:13px;white-space:nowrap}"; document.head.appendChild(st); }
  function phCss() { phCss2(); if (document.getElementById("lc-phcss")) return; var st = document.createElement("style"); st.id = "lc-phcss"; st.textContent = [
    ".lc-seg{display:flex;flex-wrap:wrap}.lc-seg>button{min-height:44px;padding:4px 12px;border:1.5px solid #C9C3B6;background:#fff;color:#14171C;margin:0 -1.5px -1.5px 0;font:700 14px system-ui,sans-serif;cursor:pointer;border-radius:0}.lc-seg>button.on{background:#14171C;border-color:#14171C;color:#fff;position:relative}",
    ".lc-snv{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));margin-top:6px}.lc-vig{display:flex;align-items:center;gap:8px;min-height:70px;padding:6px 8px;border:1.5px solid #C9C3B6;background:#fff;margin:0 -1.5px -1.5px 0;text-align:left;cursor:pointer;font:inherit;color:#14171C;border-radius:0}.lc-vig img{flex:none;width:60px;height:44px;object-fit:contain;border:1px solid #E6E1D6;background:#fff}.lc-vig i{flex:none;width:60px;height:44px;display:flex;align-items:center;justify-content:center;background:#FFF4E0;font-style:normal;font-size:1.3rem}.lc-vig span{display:flex;flex-direction:column;min-width:0}.lc-vig .th{font:800 11px system-ui;color:#B45309;text-transform:uppercase}",
    ".lc-snf{display:flex;flex-direction:column;gap:8px;margin:8px 0;text-align:left}.lc-snf.big{font-size:1.1em}.lc-sfb{border:1.5px solid #E6E1D6;border-left-width:6px;background:#fff;padding:8px 12px;border-radius:4px}.lc-sfb>b{display:block;font-size:.95em;margin-bottom:2px}.lc-sfb p{margin:0;white-space:pre-line}.lc-sfb ol,.lc-sfb ul{margin:2px 0 0;padding-left:22px}",
    ".lc-sfb.but{border-left-color:#6B3FA0;background:#F5F0FB}.lc-sfb.but p{font-weight:700}.lc-sfb.cons{border-left-color:#1F5F8B}.lc-sfb.key{border:2px solid #F0A030;border-left-width:8px;background:#FFF4E0}.lc-sfb.key b{color:#B45309}.lc-sfb.key li,.lc-sfb.key p{font-weight:800}",
    ".lc-sfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.lc-sfg .lc-sfb{margin:0 -1.5px -1.5px 0;border-radius:0}.lc-sfb.cr{border-left-color:#1E8449}.lc-sfb.org{border-left-color:#1F5F8B}.lc-sfb.simp{border-left-color:#7FB77E}.lc-sfb.comp{border-left-color:#C0392B}.lc-sfb.rr{border-left-color:#F0A030}.lc-sfb.secu{border-left-color:#C0392B;background:#FDF0EE}",
    ".lc-sch{position:relative;margin:6px 0}.lc-sch img{display:block;max-width:100%;max-height:46vh;margin:0 auto;border:1.5px solid #E6E1D6;background:#fff}.lc-sch [data-snplay]{position:absolute;right:6px;bottom:6px}",
    ".lc-pord{display:flex;flex-direction:column}.lc-pr{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1.5px solid #E6E1D6;margin-bottom:-1.5px;background:#fff;touch-action:none;user-select:none}.lc-pr .h{cursor:grab;font-size:1.2em;color:#6A6F78}.lc-pr.now{background:#FFF4E0;border-color:#F0A030}.lc-pr.next{background:#EAF2F8}.lc-pr.done{opacity:.6}.lc-pr.drag{opacity:.5}.lc-pr.over{box-shadow:inset 0 3px 0 #14171C}",
    ".lc-gtabs{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;align-items:center;gap:0;background:#14171C;padding:6px 8px}.lc-gtabs .g{color:#fff;font-weight:900;margin-right:10px}.lc-gtabs button{min-height:46px;padding:0 14px;border:0;background:transparent;color:#B9BEC7;font:800 15px system-ui;cursor:pointer}.lc-gtabs button.on{background:" + COL + ";color:#fff}",
    ".lc-gval{display:block;width:100%;min-height:56px;margin-top:8px;border:0;border-radius:4px;background:#1E8449;color:#fff;font:900 18px system-ui;cursor:pointer}.lc-gok{margin-top:8px;font-weight:900;color:#1E8449}",
    ".lc-wr{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 0;border-top:1px solid #eee}.lc-wr>b{min-width:150px}.lc-wr .pad{display:flex}.lc-wr .pad button{min-width:56px;min-height:52px;border:1.5px solid #C9C3B6;background:#fff;margin-right:-1.5px;font:900 18px system-ui}.lc-wr .v{min-width:60px;text-align:center;font:900 26px system-ui}.lc-wt{font:900 clamp(2rem,8vw,4rem) system-ui;text-align:center;margin:10px 0}",
    ".lc-st.lc-big{font-size:1.22em}.lc-st.lc-big .bk h3{font-size:1.25em}"].join("\n"); document.head.appendChild(st); }
  /* 🧪 leçon simulée : classe fictive (créée au besoin), fiche de démonstration de l'appli lancée tout de suite, pilotage ouvert */
  function simulate() {
    var D = window.EPSD && EPSD.demo; if (!D) { alert("Module commun indisponible : recharge la page."); return; }
    function go() { var l = get(KL, "demo-" + APP); startLive(D.nom, l ? l.id : ""); LIVECLS = D.nom; open("live"); }
    if (EPSD.sim && EPSD.sim.on()) { if (D.on()) return go(); return D.create().then(function () { setTimeout(go, 400); }); }
    if (!confirm("Entrer en simulation ? Tes données sont mises de côté et le partage est coupé ; une classe fictive est installée et la leçon simulée se lance. Bandeau en bas à gauche pour passer en élève ou quitter.")) return;
    EPSD.sim.enter({ app: APP, act: "lesson" });
  }
  /* ================= 📊 évaluation de leçon (participation, sérieux, thème du jour) =================
     eps.leceval.<appli>.v1 : {id: classe|jour, cls, day, lec, theme, el:{<clé élève>:{p, s, t}}} (0 à 3) ; reprise par eps-eval.js (proposition) et le bulletin. */
  var KE = "eps.leceval." + APP + ".v1";
  var LEV_L = ["Degré 1", "Degré 2", "Degré 3", "Degré 4"], LEV_C = ["#C0392B", "#E67E22", "#2E86C1", "#1E8449"];
  /* 📊 quatre degrés ajustables, moyenne sur 10 (demande de l'enseignant, 28/11/2026). La valeur enregistrée reste sur l'échelle 0 à 3 lue partout
     (proposition de note, bulletin, référentiel) mais peut être décimale : valeur = 3 × (degré + position) / 4, degré 0 à 3, position 0 à 1
     (un appui sur un degré = milieu du degré, puis − / + par quarts). Anciennes valeurs entières (0, 1, 2, 3) : lues telles quelles. */
  function leDeg(v) { return v == null || !isFinite(+v) ? null : Math.max(0, Math.min(3, Math.floor(+v / 3 * 4 + 1e-9))); }
  function lePos(v) { var d = leDeg(v); return d == null ? null : Math.max(0, Math.min(1, +v / 3 * 4 - d)); }
  function leVal(d, pos) { return Math.round(3 * (d + Math.max(0, Math.min(1, pos))) / 4 * 10000) / 10000; }
  /* barème de la note de leçon : 10 par défaut, réglable (paramètre « leceval_sur », demande du 28/11/2026) */
  function leSur() { var n = 10; try { if (window.EPSP && EPSP.p) n = +EPSP.p({ id: "leceval_sur", sec: "Notes et évaluation", label: "Note de leçon : sur combien (10, 20…)", type: "number", def: 10 }); } catch (e) {} return isFinite(n) && n > 0 ? n : 10; }
  /* ⚖ coefficients des 3 critères de la note de leçon (04/12/2026, demande de l'enseignant) : moyenne pondérée partout (window.epsLeAvg, eps-home.js) */
  function leW() { try { if (window.epsLeW) return epsLeW(); } catch (e) {} return [1, 1, 1]; }
  function leAvg(x, Q) { try { if (window.epsLeAvg) return epsLeAvg(x, Q); } catch (e) {} var L = (Q || ["p", "s", "t"]).filter(function (q) { return x && x[q] != null; }); return L.length ? L.reduce(function (s, q) { return s + +x[q]; }, 0) / L.length : null; }
  function le10(v) { return v == null ? null : Math.round(+v / 3 * leSur() * 4) / 4; }
  function f10(x) { return x == null ? "—" : String(x).replace(".", ","); }
  function lecCrit() { var d = ["Participation", "Sérieux", "Thème du jour"]; try { return window.EPSP ? EPSP.p({ id: "leceval", sec: "Évaluation de leçon", label: "Les 3 critères de l'évaluation de leçon (le 3e reprend le thème du jour)", type: "list", fixed: 3, def: d }) : d; } catch (e) { return d; } }
  function ekey(full) { return String(full || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" "); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  var LEC_DAY = null;
  /* ✎ équipes et groupes depuis 📊 Évaluer la leçon (04/12/2026, demande de l'enseignant : « renommer les équipes et modifier la liste des joueurs ») :
     équipes de l'appli (window.epsLecGroupesEdit = {rename(classe, i, nom), move(classe, nom complet, i | -1)}) ou groupes du jour de la leçon (v.grp) */
  function grpEditable(src) { return src === "jour" || (src === "app" && !!window.epsLecGroupesEdit); }
  function grpRename(cls, src, i, nom, redraw) { var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483300";
    md.innerHTML = '<div style="max-width:480px"><h2 style="margin:0 0 8px">✎ Renommer</h2><input class="lc-sel" data-gnn style="width:100%" maxlength="30" value="' + esc(nom) + '"><div class="lc-row" style="margin-top:10px;justify-content:flex-end"><button type="button" class="lc-b" data-c>Annuler</button><button type="button" class="lc-b p" data-ok>Enregistrer</button></div></div>';
    document.body.appendChild(md); var inp = md.querySelector("[data-gnn]"); inp.focus(); md.querySelector("[data-c]").onclick = function () { md.remove(); };
    md.querySelector("[data-ok]").onclick = function () { var v = inp.value.trim(); if (!v) return; md.remove();
      if (src === "app") { try { window.epsLecGroupesEdit.rename(cls, i, v); } catch (e) {} } else liveSet(cls, function (x) { x.grp.nm = x.grp.nm || []; x.grp.nm[i] = v; }); redraw(); }; }
  function grpPlayers(cls, src, GL, R, redraw) { var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483300";
    var gOf = function (n) { var k = ekey(n), g = GL.filter(function (x) { return (x.m || []).some(function (y) { return ekey(typeof y === "string" ? y : y && (y.full || ((y.prenom || "") + " " + (y.nom || "")))) === k; }); })[0]; return g ? g.i : -1; };
    var draw = function () { md.innerHTML = '<div style="max-width:900px"><div class="lc-row" style="justify-content:space-between"><h2 style="margin:0">👥 Joueurs des équipes</h2><button type="button" class="lc-b" data-c>✓ Terminé</button></div><p class="lc-mut">Glisse un élève d\'une équipe à l\'autre, ou touche son équipe dans la liste.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px">' + GL.concat([{ i: -1, nom: "Sans équipe" }]).map(function (g) { var M = R.filter(function (n) { return gOf(n) === g.i; }); return '<div data-gpz="' + g.i + '" style="flex:1 1 160px;min-height:60px;border:2px solid #E6E1D6;border-radius:3px;padding:6px;background:#FAF8F3"><b style="display:block;margin:0 0 4px">' + esc(g.nom) + " · " + M.length + "</b>" + M.map(function (n) { return '<span data-gpc="' + esc(n) + '" style="display:inline-block;margin:2px;padding:6px 10px;border:2px solid #14171C;background:#fff;font-weight:700;cursor:grab;user-select:none">' + esc(n) + "</span>"; }).join("") + "</div>"; }).join("") + "</div>" +
      R.map(function (n) { var cur = gOf(n); return '<div class="lc-row" style="margin:4px 0;align-items:center"><b style="min-width:170px">' + esc(n) + '</b><div class="lc-seg">' + GL.map(function (g) { return '<button type="button" data-mv="' + esc(n) + "|" + g.i + '" class="' + (cur === g.i ? "on" : "") + '">' + esc(g.nom) + "</button>"; }).join("") + '<button type="button" data-mv="' + esc(n) + '|-1" class="' + (cur < 0 ? "on" : "") + '">Sans équipe</button></div></div>'; }).join("") + "</div>";
      md.querySelector("[data-c]").onclick = function () { md.remove(); redraw(); };
      if (window.EPSDND) EPSDND.bind(md, { item: "[data-gpc]", zone: "[data-gpz]", drop: function (it, z) { mv(it.dataset.gpc, +z.dataset.gpz); } });
      [].forEach.call(md.querySelectorAll("[data-mv]"), function (b) { b.onclick = function () { var p = b.dataset.mv.split("|"), to = +p.pop(); mv(p.join("|"), to); }; }); };
    var mv = function (n, to) { var k = ekey(n);
        if (src === "app") { try { window.epsLecGroupesEdit.move(cls, n, to); } catch (e) {} }
        else liveSet(cls, function (x) { x.grp.g = x.grp.g.map(function (g) { return g.filter(function (y) { return ekey(y) !== k; }); }); if (to >= 0 && x.grp.g[to]) x.grp.g[to].push(n); });
        GL.forEach(function (g) { g.m = (g.m || []).filter(function (y) { return ekey(typeof y === "string" ? y : y && (y.full || ((y.prenom || "") + " " + (y.nom || "")))) !== k; }); if (g.i === to) g.m.push(n); }); draw(); };
    phCss(); draw(); document.body.appendChild(md); }
  /* ⚖ coefficients : 3 critères de la note de leçon (paramètre leceval_coef) et poids des sources dans la moyenne de période (Suivi et compétences, cn|cfg) */
  function leCoefBox() { var W = leW(), CR = lecCrit(), V = [0, 0.5, 1, 2, 3], cf = { fin: 2, lec: 1, mod: 1, man: 1 }; try { var o = window.EPSREF && EPSREF.one("cn|cfg"); if (o && o.coef) Object.keys(cf).forEach(function (k) { if (isFinite(+o.coef[k])) cf[k] = +o.coef[k]; }); } catch (e) {}
    var seg = function (attr, cur) { return '<div class="lc-seg">' + V.map(function (x) { return '<button type="button" ' + attr + '="' + x + '" class="' + (+cur === x ? "on" : "") + '">×' + String(x).replace(".", ",") + "</button>"; }).join("") + "</div>"; };
    return '<details class="lc-box" style="margin:8px 0"><summary style="cursor:pointer;font-weight:800">⚖ Coefficients <span class="lc-mut" style="font-weight:600">· ' + CR.map(function (c, i) { return esc(c) + " ×" + String(W[i]).replace(".", ","); }).join(" · ") + " · leçons ×" + String(cf.lec).replace(".", ",") + "</span></summary>" +
      '<p class="lc-mut" style="margin:6px 0">Note de la leçon : moyenne des 3 critères pondérée par ces coefficients (toutes les activités, partout où la note de leçon compte).</p>' + CR.map(function (c, i) { return '<div class="lc-row" style="margin:4px 0"><b style="min-width:150px">' + esc(c) + "</b>" + seg("data-lcw=\"" + i + "\" data-v", W[i]) + "</div>"; }).join("") +
      '<p class="lc-mut" style="margin:10px 0 6px">Poids de chaque source dans la moyenne de la période (carnet de notes, relevé, bulletin) :</p>' + [["fin", "🏁 Évaluations finales"], ["lec", "📅 Notes de leçon"], ["mod", "🧪 Modalités d'évaluation"], ["man", "✏️ Mes colonnes"]].map(function (x) { return '<div class="lc-row" style="margin:4px 0"><b style="min-width:150px">' + x[1] + "</b>" + seg("data-lcs=\"" + x[0] + "\" data-v", cf[x[0]]) + "</div>"; }).join("") +
      '<p class="lc-mut" style="margin:8px 0 0">Coefficient d\'une colonne précise : « ✏️ Mes colonnes » du carnet de notes (Suivi et compétences) ; coefficient d\'une leçon dans la proposition de note : 📋 Évaluer → 📊 Ses résultats.</p></details>'; }
  function leCoefBind(el, redraw) { [].forEach.call(el.querySelectorAll("[data-lcw]"), function (b) { b.onclick = function () { var W = leW().slice(); W[+b.dataset.lcw] = +b.dataset.v; try { EPSP.set("leceval_coef", W.map(String)); } catch (e) {} redraw(); var d = document.querySelector("details.lc-box"); }; });
    [].forEach.call(el.querySelectorAll("[data-lcs]"), function (b) { b.onclick = function () { try { var R = window.EPSREF, o = R.one("cn|cfg") || {}; o = JSON.parse(JSON.stringify(o)); o.id = "cn|cfg"; o.k = "cncfg"; o.coef = Object.assign({ fin: 2, lec: 1, mod: 1, man: 1 }, o.coef || {}); o.coef[b.dataset.lcs] = +b.dataset.v; R.put(o); } catch (e) {} redraw(); }; });
    var dd = el.querySelector("details.lc-box"); if (dd && LECOEFO) dd.open = true; if (dd) dd.ontoggle = function () { LECOEFO = dd.open; }; }
  var LECOEFO = false;
  function drawLEval() {
    var C = classes(); if (!LIVECLS) { var c0 = cur(); LIVECLS = all(KV).filter(function (v) { return v.on; }).map(function (v) { return v.cls; })[0] || recentCls() || (c0 && c0.nom) || C[0] || ""; }
    var cls = LIVECLS, day = LEC_DAY || today(), id = nn(cls) + "|" + day, rec = get(KE, id) || { id: id, cls: cls, day: day, el: {} };
    var v = live(cls), lec = (v && lecOf(v)) || lecons().filter(function (l) { return (l.prog || []).some(function (p) { return same(p.c, cls) && dayOf(p.at) === day; }); })[0] || null;
    var theme = rec.theme || (lec && (lec.but || lec.objM || lec.titre)) || "", CR = lecCrit(), R = roster(cls);
    var days = all(KE).filter(function (o) { return same(o.cls, cls); }).map(function (o) { return o.day; }); if (days.indexOf(day) < 0) days.push(day); days.sort().reverse();
    /* 👥 élèves rangés par groupe, avec le nom du groupe (demande du 02/12/2026) : groupes de l'appli (window.epsLecGroupes(classe) → [{nom, membres}],
       ex. Acrosport), sinon groupes du jour formés dans la leçon ; élèves sans groupe à la fin */
    var ORD = R, GL = [], GSRC = ""; try { if (window.epsLecGroupes) GL = (epsLecGroupes(cls) || []).map(function (g, i) { return { nom: g.nom, m: g.membres || g.eleves || [], i: i }; }); if (GL.length) GSRC = "app"; } catch (e) {}
    if (!GL.length) try { var J = window.epsGroupesJour && epsGroupesJour(cls); if (J) { GL = J.map(function (g, i) { return { nom: gNom(live(cls), i), m: g, i: i }; }); GSRC = "jour"; } } catch (e) {}
    if (GL.length) { var pris = {}, O = []; GL.forEach(function (g) { var K = (g.m || []).map(function (x) { return ekey(typeof x === "string" ? x : x && (x.full || ((x.prenom || "") + " " + (x.nom || "")))); }), N = R.filter(function (n) { var k = ekey(n); return !pris[k] && K.indexOf(k) >= 0; });
        if (!N.length) return; N.forEach(function (n) { pris[ekey(n)] = 1; }); O.push({ nom: g.nom, nb: N.length, i: g.i }); O = O.concat(N); });
      if (O.length) { var RS = R.filter(function (n) { return !pris[ekey(n)]; }); if (RS.length) O = O.concat([{ nom: "Sans groupe", nb: RS.length }], RS); ORD = O; } }
    var h = '<h2>📊 Évaluer la leçon</h2><p class="lc-mut">Une note rapide par élève, valorisant ' + esc(CR[0].toLowerCase()) + ", " + esc(CR[1].toLowerCase()) + " et " + esc(CR[2].toLowerCase()) + '. Elle compte dans la note proposée (à titre indicatif) et dans les appréciations.</p>' +
      '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-cls>' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + '</select><b>Jour</b><select class="lc-sel" data-day>' + days.map(function (d) { return '<option value="' + d + '"' + (d === day ? " selected" : "") + ">" + new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + "</option>"; }).join("") + "</select></div>" +
      (day === today() ? appelBox(cls, true) : "") + '<label class="lc-f"><span>' + esc(CR[2]) + " : intitulé de cette leçon</span><input data-theme value=\"" + esc(theme) + '" placeholder="ex. Prendre l\'information avant d\'agir"></label>' +
      leCoefBox() + (R.length ? '<div class="lc-row"><button type="button" class="lc-b s p" data-walk>🚶 Évaluer en marchant</button><button type="button" class="lc-b s" data-all="2">Tous au degré 3</button><button type="button" class="lc-b s" data-clear>Tout effacer</button><button type="button" class="lc-b s" data-pn>📋 Pronote (cette leçon)</button><span class="lc-mut" style="margin:0">Touche un degré (milieu du degré), puis − / + pour ajuster.</span></div>' +
        '<div><table class="lc-evt lc-evc" style="width:100%;border-collapse:collapse;background:#fff;border-radius:4px"><tr style="text-align:left;color:#6A6F78;font-size:13px"><th style="padding:8px">Élève</th>' + CR.map(function (c) { return '<th style="padding:8px">' + esc(c) + "</th>"; }).join("") + '<th style="padding:8px">Moy. /' + leSur() + "</th></tr>" +
        ORD.map(function (n) { if (typeof n !== "string") return '<tr class="lc-gh"><td colspan="5">👥 <b>' + esc(n.nom) + "</b> · " + n.nb + " élève" + (n.nb > 1 ? "s" : "") + (n.i != null && grpEditable(GSRC) ? ' <button type="button" class="lc-b s" data-grn="' + n.i + '">✎ Renommer</button><button type="button" class="lc-b s" data-gpl>👥 Joueurs</button>' : "") + "</td></tr>"; var k = ekey(n), x = rec.el[k] || {}, vals = ["p", "s", "t"].map(function (q) { return x[q]; }), done = vals.filter(function (z) { return z != null; });
          if (isAbs(cls, n, day) && !done.length) return '<tr style="border-top:1px solid #F0ECE3;color:#6A6F78"><td style="padding:6px 8px;font-weight:700"><s>' + esc(n) + '</s></td><td colspan="4" style="padding:6px 8px">Absent(e) à l\'appel : pas évalué(e)</td></tr>';
          return '<tr style="border-top:1px solid #F0ECE3"><td style="padding:6px 8px;font-weight:700"><span data-eps-eleve="' + esc(n + "|" + cls) + '" style="cursor:pointer;text-decoration:underline dotted" title="Fiche de l\'élève">' + esc(n) + "</span></td>" + ["p", "s", "t"].map(function (q) { var z = x[q], dg = leDeg(z), nmc = esc(n) + " : " + esc(CR[["p", "s", "t"].indexOf(q)]);
            return '<td style="padding:4px" data-lab="' + esc(CR[["p", "s", "t"].indexOf(q)]) + (leW()[["p", "s", "t"].indexOf(q)] !== 1 ? " ×" + String(leW()[["p", "s", "t"].indexOf(q)]).replace(".", ",") : "") + '"><div data-eps-compact style="display:flex;gap:3px;align-items:center;white-space:nowrap">' + [0, 1, 2, 3].map(function (d) { var on = dg === d; return '<button type="button" data-k="' + esc(k) + '" data-q="' + q + '" data-d="' + d + '" aria-pressed="' + on + '" aria-label="' + nmc + " : degré " + (d + 1) + '" style="width:32px;height:40px;padding:0;border-radius:4px;border:2px solid ' + (on ? LEV_C[d] : "#E6E1D6") + ";background:" + (on ? LEV_C[d] : "#FBFAF7") + ";color:" + (on ? "#fff" : "#6A6F78") + ';font:800 15px system-ui">' + (d + 1) + "</button>"; }).join("") +
              '<span data-adj="' + esc(k) + "|" + q + '" style="display:inline-flex;gap:2px;align-items:center;margin-left:4px;visibility:' + (dg == null ? "hidden" : "visible") + '"><button type="button" data-k="' + esc(k) + '" data-q="' + q + '" data-s="-1" aria-label="' + nmc + ' : baisser" style="width:28px;height:40px;padding:0;border-radius:4px;border:1.5px solid #E6E1D6;background:#fff;font:800 16px system-ui">−</button><b data-v style="min-width:34px;text-align:center;font-size:13.5px">' + f10(le10(z)) + '</b><button type="button" data-k="' + esc(k) + '" data-q="' + q + '" data-s="1" aria-label="' + nmc + ' : monter" style="width:28px;height:40px;padding:0;border-radius:4px;border:1.5px solid #E6E1D6;background:#fff;font:800 16px system-ui">+</button></span></div></td>'; }).join("") +
            '<td style="padding:4px 8px" data-lab="Moy. /' + leSur() + '"><div data-eps-compact style="display:flex;gap:3px;align-items:center;white-space:nowrap"><button type="button" data-mk="' + esc(k) + '" data-ms="-1" aria-label="' + esc(n) + ' : baisser la moyenne" style="width:28px;height:40px;padding:0;border-radius:4px;border:1.5px solid #E6E1D6;background:#fff;font:800 16px system-ui">−</button><b data-moy="' + esc(k) + '" style="min-width:44px;text-align:center;font-size:16px">' + (done.length ? f10(le10(leAvg(x))) : "—") + '</b><button type="button" data-mk="' + esc(k) + '" data-ms="1" aria-label="' + esc(n) + ' : monter la moyenne" style="width:28px;height:40px;padding:0;border-radius:4px;border:1.5px solid #E6E1D6;background:#fff;font:800 16px system-ui">+</button></div></td></tr>'; }).join("") + "</table></div>"
        : '<div class="lc-box">Aucune liste d\'élèves pour cette classe.</div>') + '<p class="lc-mut" data-msg></p>';
    var el = shell(h);
    function saveRec() { rec.cls = cls; rec.day = day; rec.lec = lec ? lec.id : rec.lec || ""; put(KE, rec); }
    el.querySelector("[data-cls]").onchange = function () { LIVECLS = this.value; drawLEval(); };
    el.querySelector("[data-day]").onchange = function () { LEC_DAY = this.value; drawLEval(); };
    bindAppel(el, cls, drawLEval);
    leCoefBind(el, drawLEval);
    [].forEach.call(el.querySelectorAll("[data-grn]"), function (b) { b.onclick = function () { var i = +b.dataset.grn, g = GL.filter(function (x) { return x.i === i; })[0]; grpRename(cls, GSRC, i, g ? g.nom : "", drawLEval); }; });
    [].forEach.call(el.querySelectorAll("[data-gpl]"), function (b) { b.onclick = function () { grpPlayers(cls, GSRC, GL, R, drawLEval); }; });
    var th = el.querySelector("[data-theme]"); th.onchange = function () { rec.theme = th.value.trim(); saveRec(); };
    var al = el.querySelector("[data-all]"); if (al) al.onclick = function () { R.forEach(function (n) { if (isAbs(cls, n, day)) return; var k = ekey(n), x = rec.el[k] = rec.el[k] || {}; ["p", "s", "t"].forEach(function (q) { if (x[q] == null) x[q] = leVal(2, .5); }); }); saveRec(); drawLEval(); };
    var pnb = el.querySelector("[data-pn]"); if (pnb) pnb.onclick = function () { if (!(window.EPSR && EPSR.pronote)) { alert("Export Pronote indisponible : recharge la page."); return; }
      var CRn = lecCrit(), rows = R.map(function (n) { var k = ekey(n), x = rec.el[k] || {}, q = ["p", "s", "t"].map(function (z) { return x[z] == null ? null : +x[z]; }), d = q.filter(function (z) { return z != null; }), sp = n.split(" ");
        return { nom: sp.slice(1).join(" ") || n, prenom: sp[0], st: isAbs(cls, n, day) && !d.length ? "ABS" : "", v: [d.length ? le10(leAvg(x)) : null].concat(q.map(function (z) { return le10(z); })) }; });
      EPSR.pronote({ app: NOM, classe: cls, titre: "Leçon du " + new Date(day + "T12:00").toLocaleDateString("fr-FR") + (rec.theme ? " · " + rec.theme : ""), color: COL, cols: [{ t: "Note de la leçon /" + leSur() }].concat(CRn.map(function (c) { return { t: c + " /" + leSur() }; })), rows: rows }); };
    /* 🚶 Évaluer en marchant (04/12/2026) : un élève à la fois, grand nom, gros boutons de degré pour chaque critère, une main ;
       « Suivant » passe à l'élève suivant (absents sautés), on avance tout seul quand les critères sont posés. */
    var wk = el.querySelector("[data-walk]"); if (wk) wk.onclick = function () { var L = ORD.filter(function (n) { return typeof n === "string" && !isAbs(cls, n, day); }), gOf = {}, gcur = ""; ORD.forEach(function (n) { if (typeof n !== "string") gcur = n.nom; else gOf[n] = gcur; });
      if (!L.length) return; var i = 0; for (var z = 0; z < L.length; z++) { var xx = rec.el[ekey(L[z])]; if (!xx || ["p", "s", "t"].some(function (q) { return xx[q] == null; })) { i = z; break; } }
      var md = document.createElement("div"); md.style.cssText = "position:fixed;inset:0;z-index:2147483300;background:#F4F2EC;display:flex;flex-direction:column;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none"; document.body.appendChild(md);
      var tm = 0, dw = function () { var n = L[i], k = ekey(n), x = rec.el[k] || {};
        md.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1.5px solid #E6E1D6"><b style="flex:1;color:#6A6F78">' + (i + 1) + " / " + L.length + (gOf[n] ? " · 👥 " + esc(gOf[n]) : "") + '</b><button type="button" data-wx style="min-height:48px;padding:0 16px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font:800 16px system-ui">✕ Fermer</button></div>' +
          '<div style="flex:1;overflow:auto;padding:12px 14px"><div style="font:900 clamp(1.8rem,6vw,3rem)/1.1 system-ui;margin:6px 0 14px">' + esc(n) + "</div>" +
          CR.map(function (c, qi) { var q = ["p", "s", "t"][qi], dg = leDeg(x[q]); return '<div style="margin:0 0 14px"><div style="font:800 18px system-ui;margin:0 0 6px">' + esc(c) + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0">' + [0, 1, 2, 3].map(function (d) { var on = dg === d; return '<button type="button" data-wd="' + q + "|" + d + '" style="min-height:72px;margin:0 -1.5px 0 0;border:2px solid ' + (on ? LEV_C[d] : "#C9C3B6") + ";background:" + (on ? LEV_C[d] : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';border-radius:0;font:900 clamp(1.1rem,3.5vw,1.6rem) system-ui">' + LEV_L[d] + "</button>"; }).join("") + "</div></div>"; }).join("") +
          '<div style="font:700 17px system-ui;color:#4A4F58">Moyenne : ' + (["p", "s", "t"].some(function (q) { return x[q] != null; }) ? f10(le10(leAvg(x))) + " / " + leSur() : "—") + "</div></div>" +
          '<div style="display:grid;grid-template-columns:1fr 2fr;gap:0;padding:0"><button type="button" data-wp style="min-height:76px;border:0;border-top:1.5px solid #C9C3B6;background:#fff;font:900 20px system-ui"' + (i ? "" : " disabled") + '>◀ Précédent</button><button type="button" data-wn style="min-height:76px;border:0;background:#1E8449;color:#fff;font:900 22px system-ui">' + (i < L.length - 1 ? "Suivant : " + esc(L[i + 1]) + " ▶" : "✓ Terminé") + "</button></div>";
        md.querySelector("[data-wx]").onclick = function () { clearTimeout(tm); md.remove(); drawLEval(); };
        md.querySelector("[data-wp]").onclick = function () { clearTimeout(tm); if (i) { i--; dw(); } };
        md.querySelector("[data-wn]").onclick = function () { clearTimeout(tm); if (i < L.length - 1) { i++; dw(); } else { md.remove(); drawLEval(); } };
        [].forEach.call(md.querySelectorAll("[data-wd]"), function (b) { b.onclick = function () { clearTimeout(tm); var p = b.dataset.wd.split("|"), y = rec.el[k] = rec.el[k] || {}; y[p[0]] = leVal(+p[1], .5); saveRec(); try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} dw();
          if (["p", "s", "t"].every(function (q) { return y[q] != null; }) && i < L.length - 1) tm = setTimeout(function () { i++; dw(); }, 900); }; }); };
      dw(); };
    var cl = el.querySelector("[data-clear]"); if (cl) cl.onclick = function () { if (confirm("Effacer l'évaluation de cette leçon pour toute la classe ?")) { rec.el = {}; saveRec(); drawLEval(); } };
    /* un appui ne redessine que la case (l'écran ne bouge plus) : degré = milieu du degré, second appui sur le même = effacer, − / + = quart de degré */
    function cell(k, q) { var x = rec.el[k] || {}, z = x[q], dg = leDeg(z);
      el.querySelectorAll('[data-d]').forEach(function (b) { if (b.dataset.k !== k || b.dataset.q !== q) return; var d = +b.dataset.d, on = dg === d; b.setAttribute("aria-pressed", on); b.style.borderColor = on ? LEV_C[d] : "#E6E1D6"; b.style.background = on ? LEV_C[d] : "#FBFAF7"; b.style.color = on ? "#fff" : "#6A6F78"; });
      el.querySelectorAll("[data-adj]").forEach(function (sp) { if (sp.dataset.adj !== k + "|" + q) return; sp.style.visibility = dg == null ? "hidden" : "visible"; sp.querySelector("[data-v]").textContent = f10(le10(z)); });
      var done = ["p", "s", "t"].map(function (f) { return x[f]; }).filter(function (v) { return v != null; });
      el.querySelectorAll("[data-moy]").forEach(function (td) { if (td.dataset.moy === k) td.textContent = done.length ? f10(le10(leAvg(rec.el[k] || {}))) : "—"; }); }
    /* − / + sur la moyenne (demande du 28/11/2026 : « je veux régler la moyenne ») : un quart de point ; les critères déjà posés bougent tous du même
       écart (la moyenne est leur moyenne) ; sans aucun critère posé, les trois partent de la moyenne choisie */
    el.querySelectorAll("[data-mk]").forEach(function (b) { b.onclick = function () { var k = b.dataset.mk, x = rec.el[k] = rec.el[k] || {}, Q = ["p", "s", "t"].filter(function (q) { return x[q] != null; }), st = +b.dataset.ms * .25 / leSur() * 3;
      if (!Q.length) { Q = ["p", "s", "t"]; Q.forEach(function (q) { x[q] = leVal(2, .5); }); }
      else { var m = leAvg(x, Q), cible = Math.max(0, Math.min(3, Math.round((m / 3 * leSur() + +b.dataset.ms * .25) * 4) / 4 / leSur() * 3)), d = cible - m;
        Q.forEach(function (q) { x[q] = Math.round(Math.max(0, Math.min(3, +x[q] + d)) * 10000) / 10000; }); }
      saveRec(); ["p", "s", "t"].forEach(function (q) { cell(k, q); }); }; });
    el.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { var k = b.dataset.k, x = rec.el[k] = rec.el[k] || {}, q = b.dataset.q, d = +b.dataset.d; if (leDeg(x[q]) === d) delete x[q]; else x[q] = leVal(d, .5); saveRec(); cell(k, q); }; });
    el.querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { var k = b.dataset.k, x = rec.el[k] = rec.el[k] || {}, q = b.dataset.q; if (x[q] == null) return; var t = Math.round((+x[q] / 3 * 4) * 4) / 4 + (+b.dataset.s) * .25; x[q] = Math.round(3 * Math.max(0, Math.min(4, t)) / 4 * 10000) / 10000; saveRec(); cell(k, q); }; });
  }
  /* ================= 🏁 résultats des situations (déclarés par les élèves) et bilan de fin de séquence =================
     Côté élève : à la fin de chaque situation (et de la remise en action), « Mon résultat » ✅ Réussi / 🟠 En partie / ❌ Pas encore,
     pour le ou les élèves qui utilisent la tablette (plusieurs noms si groupe). Un enregistrement par élève et par jour :
     eps.lecres.<appli>.v1 (pre lr.<appli>|), id = classe|jour|clé du nom, r = { "<idLeçon>:s0": 2, "<idLeçon>:rem": 1 }.
     Côté enseignant : onglet « 🏁 Bilan de séquence » (situations, taux de réussite, ce qui a péché, bilan par élève, impression). */
  var KS = "eps.lecres." + APP + ".v1", RES_L = ["Pas encore", "En partie", "Réussi"], RES_I = ["❌", "🟠", "✅"], RES_C = ["#C0392B", "#E67E22", "#1E8449"];
  function sitList(l) { var S = (l.sits || []).map(function (s, i) { return { k: l.id + ":s" + i, t: s.t && /^situation\s*\d/i.test(s.t) ? s.t : "Situation " + (i + 1) + (s.t ? " · " + s.t : ""), crR: s.crR || "", simp: s.simp || "" }; });
    if (l.rem || l.remCr) S.push({ k: l.id + ":rem", t: "Remise en action", crR: "", simp: "" }); return S; }
  function resId(cls, day, k) { return nn(cls) + "|" + day + "|" + k; }
  var PREVRES = {};
  function resGet(cls, nom, sk, prev) { if (prev) return PREVRES[nom + "|" + sk]; var o = get(KS, resId(cls, today(), ekey(nom))); return o && o.r ? o.r[sk] : undefined; }
  /* 🧗 Ligne propre à l'activité dans chaque situation (demande du 28/11/2026, Escalade : mur, difficulté de la voie, dégaine atteinte) :
     l'appli fournit window.epsSitChamps(classe) → [{id, label, opts:[…]}] ; valeurs gardées avec le résultat de l'élève (« x » du même enregistrement :
     x[situation] = {id: valeur}), pour chaque élève de la tablette. */
  function champsApp(cls) { try { var L = typeof window.epsSitChamps === "function" ? window.epsSitChamps(cls) : null; return Array.isArray(L) ? L.filter(function (c) { return c && c.id && Array.isArray(c.opts) && c.opts.length; }) : []; } catch (e) { return []; } }
  function xRow(sk, CH) { return CH.length ? '<div class="res xf" data-xsk="' + esc(sk) + '" style="align-items:center">' + CH.map(function (c) { return '<label style="display:inline-flex;gap:6px;align-items:center;font-weight:700">' + esc(c.label) + ' <select data-xf="' + esc(c.id) + '" style="font:700 17px system-ui;padding:8px;border-radius:10px;border:2px solid #E6E1D6;background:#fff;min-height:44px"><option value="">—</option>' + c.opts.map(function (o) { return '<option>' + esc(o) + "</option>"; }).join("") + "</select></label>"; }).join("") + "</div>" : ""; }
  var PREVX = {};
  function xGet(cls, nom, sk, prev) { if (prev) return PREVX[nom + "|" + sk] || {}; var o = get(KS, resId(cls, today(), ekey(nom))); return (o && o.x && o.x[sk]) || {}; }
  function xSet(cls, nom, sk, f, v, prev) { if (prev) { var p = PREVX[nom + "|" + sk] = PREVX[nom + "|" + sk] || {}; p[f] = v; return; }
    var k = ekey(nom), id = resId(cls, today(), k), o = get(KS, id) || { id: id, cls: cls, day: today(), ek: k, r: {} }; o.x = o.x || {}; var x = o.x[sk] = o.x[sk] || {}; if (v === "" || v == null) delete x[f]; else x[f] = v; put(KS, o); }
  function resSet(cls, nom, sk, v, prev) { if (prev) { if (v == null) delete PREVRES[nom + "|" + sk]; else PREVRES[nom + "|" + sk] = v; return; }
    var k = ekey(nom), id = resId(cls, today(), k), o = get(KS, id) || { id: id, cls: cls, day: today(), ek: k, r: {} }; o.r = o.r || {}; if (v == null) delete o.r[sk]; else o.r[sk] = v; put(KS, o); }
  function whoList(cls) { return roster(cls).filter(function (n) { return !isAbs(cls, n); }); }
  /* 👥 Les élèves gardent leur groupe constitué (demande de l'enseignant, 28/11/2026, toutes les applis) : « Qui utilise cette tablette ? » est rempli
     tout seul, dans cet ordre : 1) ce que la tablette a déjà choisi (gardé pour la journée, même après une fermeture : « eps.lcwho.<appli>.j ») ;
     2) le groupe / l'équipe de la tablette dans l'appli (window.epsTabInfo().who = noms des élèves) ; 3) au premier nom touché, tout son groupe du jour
     (v.grp). Les élèves peuvent toujours retirer ou ajouter un nom. */
  function whoApp(cls) { try { var t = typeof window.epsTabInfo === "function" ? window.epsTabInfo() : null; if (!t || !Array.isArray(t.who) || !t.who.length || (t.cls && !same(t.cls, cls))) return [];
      var R = whoList(cls), out = []; t.who.forEach(function (n) { var m = typeof window.epsMatchNom === "function" ? window.epsMatchNom(R, String(n).replace(/\s*\(absent\)$/, "")) : R.filter(function (x) { return ekey(x) === ekey(n); })[0]; if (m && out.indexOf(m) < 0) out.push(m); }); return out; } catch (e) { return []; } }
  function whoSig(cls) { return whoApp(cls).map(ekey).sort().join("+"); } /* le groupe de l'appli a changé (« Changer de groupe ») → il reprend la main */
  function whoGet(cls) { try { var gi = myGi(cls); if (gi >= 0) { var R0 = whoList(cls), out0 = []; live(cls).grp.g[gi].forEach(function (x) { var m = R0.filter(function (r) { return ekey(r) === ekey(x); })[0]; if (m && out0.indexOf(m) < 0) out0.push(m); }); if (out0.length) return out0; } } catch (e) {}
    try { var A = whoApp(cls), sg = A.map(ekey).sort().join("+"), ok = function (x) { return x && same(x.cls, cls) && (!sg || (x.g || "") === sg); };
      var w = JSON.parse(sessionStorage.getItem("eps.lcwho." + APP) || "null"); if (ok(w)) return w.n || [];
      var j = JSON.parse(localStorage.getItem("eps.lcwho." + APP + ".j") || "null"); if (j && j.day === today() && ok(j) && Array.isArray(j.n) && j.n.length) return j.n.slice();
      return A; } catch (e) { return []; } }
  function whoSet(cls, n) { try { var g = whoSig(cls); sessionStorage.setItem("eps.lcwho." + APP, JSON.stringify({ cls: cls, n: n, g: g })); localStorage.setItem("eps.lcwho." + APP + ".j", JSON.stringify({ cls: cls, day: today(), n: n, g: g })); } catch (e) {} }
  function whoGroupe(cls, n) { try { var v = live(cls), G = v && v.grp && v.grp.g; if (!Array.isArray(G)) return [n]; var R = whoList(cls), g = G.filter(function (g) { return (g || []).some(function (x) { return ekey(x) === ekey(n); }); })[0]; if (!g) return [n];
      var out = [n]; g.forEach(function (x) { var m = R.filter(function (r) { return ekey(r) === ekey(x); })[0]; if (m && out.indexOf(m) < 0 && !isAbs(cls, m, today())) out.push(m); }); return out; } catch (e) { return [n]; } }
  /* 🎨 indicateur coloré d'une situation (repris d'Escalade) : « intitulé ; seuil orange ; seuil vert ; unité » ; l'élève saisit sa valeur,
     la couleur (vert = réussi, orange = en partie, rouge = pas encore) devient son résultat de la situation */
  function indParse(t) { var p = String(t || "").split(";").map(function (x) { return x.trim(); }); if (p.length < 3) return null; var o = parseFloat(p[1].replace(",", ".")), g = parseFloat(p[2].replace(",", "."));
    return isFinite(o) && isFinite(g) && o !== g ? { t: p[0], o: o, g: g, u: p[3] || "", up: g > o } : null; }
  function indVal(I, x) { return I.up ? (x >= I.g ? 2 : x >= I.o ? 1 : 0) : (x <= I.g ? 2 : x <= I.o ? 1 : 0); }
  function indRow(sk, I) { return '<div class="res" data-sk="' + esc(sk) + '"><span>' + esc(I.t || "Ma valeur") + " :</span>" + '<input type="number" step="any" inputmode="decimal" data-iv style="width:110px;font:700 18px system-ui;padding:8px;border-radius:10px;border:2px solid #E6E1D6"> ' + esc(I.u) +
      '<button type="button" data-ivok data-o="' + I.o + '" data-g="' + I.g + '">Valider</button><span data-ivr style="font-weight:800"></span><span style="display:none">' + [2, 1, 0].map(function (v) { return '<button type="button" data-rv="' + v + '"></button>'; }).join("") + "</span>" +
      '<div style="width:100%;font-size:13px;color:#6A6F78">🟢 ' + (I.up ? "≥ " : "≤ ") + String(I.g).replace(".", ",") + " · 🟠 " + (I.up ? "≥ " : "≤ ") + String(I.o).replace(".", ",") + " · 🔴 sinon</div></div>"; }
  function resRow(sk) { return '<div class="res" data-sk="' + esc(sk) + '"><span>Mon résultat :</span>' + [2, 1, 0].map(function (v) { return '<button type="button" data-rv="' + v + '">' + RES_I[v] + " " + RES_L[v] + "</button>"; }).join("") + "</div>"; }
  function bindRes(o, l, cls, prev) {
    var R = cls ? whoList(cls) : [], SL = sitList(l);
    var SVK = {}, svT = 0;
    function sv() { o.querySelectorAll(".res[data-sv]").forEach(function (r) { var ids = (r.getAttribute("data-sv") || "").split(",").filter(Boolean), z = r.querySelector(".lc-sv"), hz = svState(KS, ids, prev); if (z) z.outerHTML = hz; else r.insertAdjacentHTML("beforeend", hz); }); }
    function noted(r) { o._noted = 1; var fb = o.querySelector("[data-fin]"); if (fb) fb.classList.add("pulse"); var ids = whoAct(cls).map(function (n) { return resId(cls, today(), ekey(n)); }); r.setAttribute("data-sv", ids.join(",")); sv();
      if (!prev) { clearTimeout(svT); svT = setTimeout(function () { try { if (window.EPSD && EPSD.syncOne) EPSD.syncOne(KS).then(sv, sv); } catch (e) {} }, 800); } }
    clearInterval(o._svIv); o._svIv = setInterval(function () { if (o.style.display === "none" || !document.body.contains(o)) return; sv();
      /* envoi en attente et réseau revenu : on relance tout de suite (au plus toutes les 8 s) au lieu d'attendre le tour général */
      if (!prev && navigator.onLine !== false && Date.now() - (o._svLast || 0) > 8000 && o.querySelector(".lc-sv.w,.lc-sv.off")) { o._svLast = Date.now(); try { if (window.EPSD && EPSD.syncOne) EPSD.syncOne(KS).then(sv, sv); } catch (e) {} } }, 2000);
    function moi() { var M = o.querySelector("[data-moi]"); if (!M) return; var W = whoGet(cls), a = actGet(cls), wb = o.querySelector(".bk.who");
      if (wb) wb.classList.toggle("fold", W.length > 0 && !wb._open);
      if (!W.length) { M.style.display = "none"; return; } M.style.display = ""; var hd0 = o.querySelector(".hd"); if (hd0) M.style.top = hd0.offsetHeight + "px";
      if (a && W.indexOf(a) < 0) { actSet(cls, ""); a = ""; }
      var B = W.length > 1 ? W.map(function (n) { return '<button type="button" data-act="' + esc(n) + '" aria-pressed="' + (a === n) + '"' + (a === n ? ' class="on"' : "") + ">" + esc(court(n, W)) + "</button>"; }).join("") + '<button type="button" data-act="" class="last' + (a ? "" : " on") + '" aria-pressed="' + !a + '">👥 Ensemble</button>'
        : '<button type="button" class="on last" aria-pressed="true" data-act="' + esc(W[0]) + '">' + esc(court(W[0], W)) + "</button>";
      M.innerHTML = (myGi(cls) >= 0 ? '<span class="lab">📱 Tablette du ' + esc(gNom(live(cls), myGi(cls))) + "</span>" : "") + '<span class="lab">' + (W.length > 1 ? "Qui note ?" : "C'est moi :") + "</span>" + B + '<button type="button" class="chg" data-chg>' + (wb && wb._open ? "✓ OK" : "✎ Groupe") + "</button>";
      /* ✓ Fini (29/11/2026, demande de l'enseignant : « la tablette n'appartient pas à un élève ») : le groupe rend la tablette ; elle revient au choix
         des élèves (ou à l'écran de groupe de l'appli : window.epsSitDone) pour le groupe suivant */
      M.insertAdjacentHTML("beforeend", '<button type="button" class="chg fin' + (o._noted ? " pulse" : "") + '" data-fin>✓ Fini</button>');
      M.querySelector("[data-fin]").onclick = function () { actSet(cls, ""); o._noted = 0;
        if (myGi(cls) >= 0 || perso()) { upd(); try { showMsg("✓ C'est noté."); } catch (e) {} return; } /* tablette attribuée à ce groupe, ou téléphone de l'élève : il garde ses noms */
        whoSet(cls, []);
        if (typeof window.epsSitDone === "function" && !prev) { o.style.display = "none"; try { window.epsSitDone(cls); } catch (e) {} return; }
        var wb2 = o.querySelector(".bk.who"); if (wb2) wb2._open = true; upd(); o.scrollTop = 0; if (wb2) wb2.scrollIntoView({ block: "start" });
        try { showMsg("✓ C'est noté."); } catch (e) {} };
      M.querySelectorAll("[data-act]").forEach(function (b) { b.onclick = function () { var n = b.getAttribute("data-act"); actSet(cls, n === actGet(cls) ? "" : n); upd(); }; });
      M.querySelector("[data-chg]").onclick = function () { if (!wb) return; wb._open = !wb._open; upd(); if (wb._open) wb.scrollIntoView({ block: "nearest" }); }; }
    function oFill() { if (prev) return; var W = whoAct(cls); if (!W.length) W = whoGet(cls);
      o.querySelectorAll("[data-oinfo]").forEach(function (d) { var x = (l.sits || [])[+d.dataset.oinfo], lab = oLabelOf(x), I = indParse(x && x.ind), N = !I && x && x.crQ ? parseFloat((String(x.crQ).match(/\d+(?:[.,]\d+)?/) || [""])[0].replace(",", ".")) : NaN, h = "";
        if (lab) W.forEach(function (n) { var c = oCount(cls, n, lab); if (!c) return; var v = I ? indVal(I, c.n) : isFinite(N) ? (c.n >= N ? 2 : c.n >= .6 * N ? 1 : 0) : null;
          h += '<div class="lc-oin"><span>📊 <b>' + esc(court(n, W)) + "</b> : " + c.n + " compté" + (c.n > 1 ? "s" : "") + " au multicompteur" + (c.by.length ? " <small>(observé par " + esc(c.by.join(", ")) + ")</small>" : "") + "</span>" + (v != null ? '<button type="button" data-otake="' + esc(n) + '" data-ov="' + v + '" data-on="' + c.n + '">↧ Reprendre : ' + RES_I[v] + "</button>" : "") + "</div>"; });
        d.innerHTML = h;
        d.querySelectorAll("[data-otake]").forEach(function (b) { b.onclick = function () { var sk = l.id + ":s" + d.dataset.oinfo, r = d.closest(".bk") && d.closest(".bk").querySelector('.res[data-sk="' + sk + '"]'), iv = r && r.querySelector("[data-iv]"); if (iv) iv.value = b.dataset.on; resSet(cls, b.dataset.otake, sk, +b.dataset.ov, prev); upd(); if (r) noted(r); }; }); });
      var oi = o.querySelector("[data-oind]"); if (oi) { var h2 = ""; (l.indic || []).forEach(function (t) { var P = W.map(function (n) { var c = oCount(cls, n, t); return c ? esc(court(n, W)) + " " + c.n : ""; }).filter(Boolean); if (P.length) h2 += "<div>📊 " + esc(t) + " : <b>" + P.join(" · ") + "</b></div>"; }); oi.innerHTML = h2 ? '<div class="lc-oin" style="display:block"><small>Compté au multicompteur aujourd\'hui</small>' + h2 + "</div>" : ""; } }
    function upd() { var W = whoAct(cls); moi(); try { oFill(); } catch (e) {}
      o.querySelectorAll("[data-xsk]").forEach(function (r) { var x = W.length ? xGet(cls, W[0], r.dataset.xsk, prev) : {}; r.querySelectorAll("[data-xf]").forEach(function (se) { if (document.activeElement !== se) se.value = x[se.dataset.xf] || ""; }); });
      o.querySelectorAll(".lc-who button").forEach(function (b) { var on = W.indexOf(R[+b.dataset.who]) >= 0; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      o.querySelectorAll(".res").forEach(function (r) { var vals = W.map(function (n) { return resGet(cls, n, r.dataset.sk, prev); }), v = vals.length && vals.every(function (x) { return x === vals[0]; }) ? vals[0] : undefined;
        r.querySelectorAll("[data-rv]").forEach(function (b) { var on = v != null && +b.dataset.rv === v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
        var ir = r.querySelector("[data-ivr]"); if (ir) { ir.textContent = v == null ? "" : ["🔴 pas encore", "🟠 presque", "🟢 réussi !"][v]; ir.style.color = v == null ? "" : ["#C0392B", "#D35400", "#1E8449"][v]; } });
      var t = o.querySelector("[data-today]"); if (!t) return; W = whoGet(cls);
      if (!W.length) { t.innerHTML = "<h3>📈 Mon bilan du jour</h3><div>Touche ton nom en haut, puis note ton résultat à la fin de chaque situation.</div>"; return; }
      var h = "<h3>📈 Mon bilan du jour</h3>", worst = null;
      W.forEach(function (n) { var c = [0, 0, 0], nb = 0; SL.forEach(function (s) { var v = resGet(cls, n, s.k, prev); if (v != null) { c[v]++; nb++; if (v < 2 && (!worst || v < worst.v)) worst = { s: s, v: v }; } });
        h += "<div><b>" + esc(n.split(" ")[0]) + "</b> : " + (nb ? "✅ " + c[2] + " réussie" + (c[2] > 1 ? "s" : "") + " · 🟠 " + c[1] + " en partie · ❌ " + c[0] + " pas encore (" + nb + "/" + SL.length + " situations notées)" : "rien de noté pour l'instant") + "</div>"; });
      if (worst) h += '<div style="margin-top:8px;padding:10px 12px;background:#FFF6E0;border-radius:12px">🎯 <b>Pour la prochaine fois</b> : retravaille « ' + esc(worst.s.t) + " »." + (worst.s.crR ? "<br>💡 " + esc(worst.s.crR) : "") + (worst.v === 0 && worst.s.simp ? "<br>⬇ Pour commencer : " + esc(worst.s.simp) : "") + "</div>";
      else if (SL.some(function (s) { return W.some(function (n) { return resGet(cls, n, s.k, prev) != null; }); })) h += '<div style="margin-top:8px;padding:10px 12px;background:#E3F4E8;border-radius:12px">👏 Tout est réussi ! La prochaine fois, essaie la variante « plus difficile ».</div>';
      try { var VB = W.map(function (n) { var m = vMine(cls, n); return m.length ? "<div>🥋 <b>" + esc(n.split(" ")[0]) + "</b> : " + m.map(esc).join(" · ") + "</div>" : ""; }).join(""); if (VB) h += '<div style="margin-top:8px;padding:10px 12px;background:#EEF4FF;border-radius:12px"><b>🥋 Mes validations</b>' + VB + "</div>"; } catch (e) {}
      t.innerHTML = h; }
    o.querySelectorAll(".lc-who button").forEach(function (b) { b.onclick = function () { var W = whoGet(cls), n = R[+b.dataset.who], i = W.indexOf(n); if (i >= 0) W.splice(i, 1); else if (!W.length) W = whoGroupe(cls, n); else W.push(n); whoSet(cls, W); upd(); }; });
    o.querySelectorAll(".res [data-ivok]").forEach(function (b) { b.onclick = function () { var r = b.parentNode, x = parseFloat(String(r.querySelector("[data-iv]").value).replace(",", ".")); if (!isFinite(x)) return;
      var I = { o: +b.dataset.o, g: +b.dataset.g }; I.up = I.g > I.o; var v = indVal(I, x), out = r.querySelector("[data-ivr]"); out.textContent = ["🔴 pas encore", "🟠 presque", "🟢 réussi !"][v]; out.style.color = ["#C0392B", "#D35400", "#1E8449"][v];
      var W = whoAct(cls); if (!W.length) { needWho(); return; }
      W.forEach(function (n) { resSet(cls, n, r.dataset.sk, v, prev); }); upd(); noted(r); }; });
    o.querySelectorAll("[data-xsk] [data-xf]").forEach(function (se) { se.onchange = function () { var W = whoAct(cls), sk = se.closest("[data-xsk]").dataset.xsk;
      if (!W.length) { se.value = ""; needWho(); return; }
      W.forEach(function (n) { xSet(cls, n, sk, se.dataset.xf, se.value, prev); }); }; });
    o.querySelectorAll(".res [data-rv]").forEach(function (b) { b.onclick = function () { var W = whoAct(cls), r = b.closest(".res"), sk = r.dataset.sk, v = +b.dataset.rv;
      if (!W.length) { needWho(); return; }
      var allSame = W.every(function (n) { return resGet(cls, n, sk, prev) === v; }); W.forEach(function (n) { resSet(cls, n, sk, allSame ? null : v, prev); }); upd(); noted(r); }; });
    /* compteurs du multicompteur relevés pendant que la fiche est ouverte (observations faites sur une autre tablette) */
    if (o._oT) clearInterval(o._oT); if (!prev && o.querySelector("[data-oinfo],[data-oind]")) o._oT = setInterval(function () { if (!document.body.contains(o) || o.style.display === "none") { clearInterval(o._oT); return; } try { if (Date.now() - (o._oSync || 0) > 30000 && window.EPSD && EPSD.syncOne) { o._oSync = Date.now(); EPSD.syncOne(KON).then(oFill, oFill); } else oFill(); } catch (e) {} }, 10000);
    /* personne n'a touché son nom : on montre « Qui utilise cette tablette ? » (dans l'étape affichée en mode « une à la fois ») */
    function needWho() { var wb = o.querySelector(".bk.who"); if (!wb) return; wb._open = true; moi(); wb.scrollIntoView({ block: "center" }); wb.classList.add("need"); setTimeout(function () { wb.classList.remove("need"); }, 1600); }
    upd();
  }

  var BSEQ = null;
  function bilanData(cls, seq) {
    var L = lecons().filter(function (l) { return (l.seq || "Sans séquence") === seq && l.statut !== "brouillon" && forCls(l, cls); }), ids = L.map(function (l) { return l.id; });
    var recs = all(KS).filter(function (o) { return same(o.cls, cls); }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); });
    var SIT = []; L.forEach(function (l, li) { sitList(l).forEach(function (s) { s.l = l; s.li = li; s.n = [0, 0, 0]; SIT.push(s); }); });
    SIT.forEach(function (s) { recs.forEach(function (o) { var v = o.r && o.r[s.k]; if (v != null) s.n[v]++; }); s.tot = s.n[0] + s.n[1] + s.n[2]; s.taux = s.tot ? (s.n[2] + .5 * s.n[1]) / s.tot : null; });
    var EV = all(KE).filter(function (o) { return same(o.cls, cls) && (!o.lec || ids.indexOf(o.lec) >= 0); });
    var EL = roster(cls).map(function (n) { var k = ekey(n), last = {}; recs.forEach(function (o) { if (o.ek !== k) return; Object.keys(o.r || {}).forEach(function (sk) { last[sk] = o.r[sk]; }); });
      var done = SIT.filter(function (s) { return last[s.k] != null; }), pts = done.reduce(function (a, s) { return a + (last[s.k] === 2 ? 1 : last[s.k] === 1 ? .5 : 0); }, 0);
      var LE = []; EV.forEach(function (o) { var x = (o.el || {})[k]; if (!x) return; var a0 = leAvg(x); if (a0 != null) LE.push(a0); });
      return { n: n, last: last, done: done.length, taux: done.length ? pts / done.length : null, le: LE.length ? Math.round(LE.reduce(function (a, b) { return a + b; }, 0) / LE.length / 3 * 20 * 4) / 4 : null, nle: LE.length,
        rate: done.filter(function (s) { return last[s.k] === 0; }), partiel: done.filter(function (s) { return last[s.k] === 1; }) }; });
    var noted = SIT.filter(function (s) { return s.tot; }), glob = noted.length ? noted.reduce(function (a, s) { return a + s.n[2] + .5 * s.n[1]; }, 0) / noted.reduce(function (a, s) { return a + s.tot; }, 0) : null;
    var ok = noted.filter(function (s) { return s.taux >= .7; }).sort(function (a, b) { return b.taux - a.taux; }), ko = noted.filter(function (s) { return s.taux < .5; }).sort(function (a, b) { return a.taux - b.taux; });
    return { L: L, SIT: SIT, EL: EL, glob: glob, ok: ok, ko: ko, nrec: noted.reduce(function (a, s) { return a + s.tot; }, 0) };
  }
  function pc(x) { return x == null ? "—" : Math.round(x * 100) + " %"; }
  function sitName(s) { return "L" + (s.li + 1) + " · " + s.t; }
  function bilanTexte(cls, seq, B) {
    var t = "Bilan de séquence · " + NOM + " · " + seq + " · " + cls + "\n" + B.L.length + " leçon(s), " + B.SIT.length + " situation(s), " + B.nrec + " résultat(s) notés par les élèves. Réussite globale : " + pc(B.glob) + ".\n";
    if (B.ok.length) t += "Ce qui a marché : " + B.ok.slice(0, 3).map(function (s) { return sitName(s) + " (" + pc(s.taux) + ")"; }).join(" ; ") + ".\n";
    if (B.ko.length) t += "Ce qui a péché : " + B.ko.slice(0, 3).map(function (s) { return sitName(s) + " (" + pc(s.taux) + ", " + s.n[0] + " « pas encore »)"; }).join(" ; ") + ".\n";
    t += "\nPar élève :\n" + B.EL.map(function (e) { return "- " + e.n + " : " + e.done + "/" + B.SIT.length + " situations notées, réussite " + pc(e.taux) + (e.le != null ? ", évaluation de leçon " + String(e.le).replace(".", ",") + "/20" : "") + (e.rate.length ? ". À retravailler : " + e.rate.map(sitName).join(", ") : "") + "."; }).join("\n");
    return t;
  }
  /* 🖨 fiches élèves de fin de séquence (aperçu puis impression) : situations, réussite, leçons évaluées, auto-positionnement,
     mot validé du professeur (commentaire de l'évaluation), classement ATP (Badminton), lien « Mon bilan » si les bilans sont en ligne. */
  function qrSvg(txt) { try { var L = window.QRLib; if (!L || !txt) return ""; var q = new L.QRCode(-1, L.ECL.M); q.addData(txt); q.make(); var n = q.getModuleCount(), p = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) p += "M" + c + " " + r + "h1v1h-1z"; return '<svg viewBox="-2 -2 ' + (n + 4) + " " + (n + 4) + '" width="110" height="110" xmlns="http://www.w3.org/2000/svg"><rect x="-2" y="-2" width="' + (n + 4) + '" height="' + (n + 4) + '" fill="#fff"/><path d="' + p + '" fill="#000"/></svg>'; } catch (e) { return ""; } }
  function fichesEleves(cls, seq, B) {
    var link = ""; try { link = window.EPSD && EPSD.bilLink ? EPSD.bilLink() : ""; } catch (e) {}
    var atp = null; try { var bS = (0, eval)("typeof S!=='undefined'?S:null"); if (APP === "badminton" && typeof window.atpRank === "function" && bS && bS.classes) { var bc = bS.classes.filter(function (c) { return same(c.nom, cls); })[0]; if (bc) { var AR = atpRank(bc); atp = {}; AR.forEach(function (x) { var e = bc.eleves.filter(function (y) { return y.id === x.id; })[0]; if (e && (x.v + x.d)) atp[ekey((e.prenom || "") + " " + (e.nom || ""))] = { rk: x.rk, pts: x.pts, n: AR.length, v: x.v, d: x.d }; }); } } } catch (e) {}
    var IC = { 2: "✅ Réussi", 1: "🟠 En partie", 0: "❌ Pas encore" }, today_ = new Date().toLocaleDateString("fr-FR");
    var pages = B.EL.map(function (e) {
      var ev = []; try { ev = (EPSD.evalsOf ? EPSD.evalsOf(e.n, cls) : []).filter(function (x) { return x.app === NOM; }); } catch (x) {}
      var apr = ev.map(function (x) { return x.apr; }).filter(Boolean)[0] || "", apm = ev.map(function (x) { return x.apm; }).filter(Boolean)[0] || "", comm = ev.map(function (x) { return x.comm; }).filter(Boolean)[0] || "", a = atp && atp[ekey(e.n)];
      var sits = B.SIT.map(function (s) { var v = e.last[s.k]; return "<tr><td>" + esc(sitName(s)) + "</td><td>" + (v == null ? '<span style="color:#888">non noté</span>' : IC[v]) + "</td></tr>"; }).join("");
      var aRet = e.rate.concat(e.partiel).slice(0, 3);
      return '<section class="lc-fiche"><div class="hd" style="border-bottom:4px solid ' + COL + '"><div><b style="font-size:20px">🏁 Bilan de fin de séquence · ' + esc(NOM) + "</b><br>" + esc(e.n) + " · " + esc(cls) + " · " + esc(seq) + '</div><div style="text-align:right;font-size:13px">' + today_ + "<br>" + (window.epsVoie ? (epsVoie(cls) === "pro" ? "Voie professionnelle" : "Voie générale et technologique") : "") + "</div></div>" +
        '<div class="g"><div class="k"><b>' + (e.taux == null ? "—" : Math.round(e.taux * 100) + " %") + "</b><span>de réussite aux situations (" + e.done + "/" + B.SIT.length + " notées)</span></div>" +
        (e.le != null ? '<div class="k"><b>' + String(e.le).replace(".", ",") + " / 20</b><span>évaluation des leçons (" + e.nle + ")</span></div>" : "") +
        (a ? '<div class="k"><b>n° ' + a.rk + " / " + a.n + "</b><span>classement ATP · " + a.pts + " pts · " + a.v + " V - " + a.d + " D</span></div>" : "") + "</div>" +
        "<h3>Mes situations</h3><table>" + sits + "</table>" +
        ((apr || apm) ? "<h3>🙋 Ce que j'ai dit de moi</h3>" + (apr ? "<p>✓ J'ai réussi : " + esc(apr) + "</p>" : "") + (apm ? "<p>→ Je veux améliorer : " + esc(apm) + "</p>" : "") : "") +
        (comm ? "<h3>💬 Le mot de mon professeur</h3><p>" + esc(comm) + "</p>" : "") +
        (aRet.length ? "<h3>🎯 Pour la suite</h3><ul>" + aRet.map(function (s) { return "<li>Retravailler « " + esc(sitName(s)) + " »" + (s.crR ? " : " + esc(s.crR) : "") + "</li>"; }).join("") + "</ul>" : "<h3>🎯 Pour la suite</h3><p>Bravo : continue avec les variantes plus difficiles.</p>") +
        (link ? '<div class="ln">' + qrSvg(link) + "<div><b>Mon bilan en ligne</b><br>" + esc(link) + "<br><small>avec le code personnel donné par ton professeur</small></div></div>" : "") + "</section>"; });
    var ov = document.createElement("div"); ov.className = "lc-modal lc-fiches"; ov.style.zIndex = "2147483400";
    ov.innerHTML = '<div style="max-width:860px"><div class="lc-row lc-noprint"><b style="flex:1">🖨 Fiches de fin de séquence · ' + esc(cls) + " (" + pages.length + ')</b><button type="button" class="lc-b p" data-pr>🖨 Imprimer</button><button type="button" class="lc-b" data-x>✕ Fermer</button></div><p class="lc-mut lc-noprint">Une page par élève. Seul ce qui a été validé (ton commentaire) et ce que l\'élève a saisi y figure.</p>' + pages.join("") + "</div>";
    if (!document.getElementById("lc-fiche-css")) { var st = document.createElement("style"); st.id = "lc-fiche-css"; st.textContent =
      ".lc-fiche{background:#fff;border:1px solid #E6E1D6;border-radius:14px;padding:16px 20px;margin:12px 0;font:15px/1.45 system-ui,sans-serif;color:#14171C}.lc-fiche .hd{display:flex;justify-content:space-between;gap:10px;padding-bottom:8px;margin-bottom:10px}" +
      ".lc-fiche .g{display:flex;gap:10px;flex-wrap:wrap}.lc-fiche .k{border:1px solid #E6E1D6;border-radius:12px;padding:8px 12px;min-width:150px}.lc-fiche .k b{display:block;font-size:22px}.lc-fiche .k span{font-size:13px;color:#555}" +
      ".lc-fiche h3{margin:12px 0 4px;font-size:16px}.lc-fiche table{border-collapse:collapse;width:100%}.lc-fiche td{border-bottom:1px solid #EEE;padding:4px 6px}.lc-fiche .ln{display:flex;gap:12px;align-items:center;margin-top:12px;border-top:1px dashed #CCC;padding-top:10px;font-size:13px;word-break:break-all}" +
      "@media print{html.lc-fprint body>*:not(.lc-fiches){display:none!important}html.lc-fprint .lc-fiches{position:static!important;background:none!important;padding:0!important;display:block!important;overflow:visible!important}html.lc-fprint .lc-noprint{display:none!important}html.lc-fprint .lc-fiche{break-after:page;border:0;margin:0}}";
      document.head.appendChild(st); }
    document.body.appendChild(ov);
    ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
    ov.querySelector("[data-pr]").onclick = function () { document.documentElement.classList.add("lc-fprint"); setTimeout(function () { window.print(); setTimeout(function () { document.documentElement.classList.remove("lc-fprint"); }, 600); }, 60); };
  }
  function drawBilan() {
    var C = classes(); if (!LIVECLS) { var c0 = cur(); LIVECLS = recentCls() || (c0 && c0.nom) || C[0] || ""; }
    var cls = LIVECLS, S = seqs().filter(function (s) { return lecons().some(function (l) { return (l.seq || "Sans séquence") === s && l.statut !== "brouillon"; }); });
    if (!BSEQ || S.indexOf(BSEQ) < 0) { var best = null, bn = -1; S.forEach(function (s) { var n = bilanData(cls, s).nrec; if (n > bn) { bn = n; best = s; } }); BSEQ = best; }
    var seq = BSEQ, B = seq ? bilanData(cls, seq) : null;
    var bar = function (x) { return x == null ? '<span class="lc-mut" style="margin:0">non notée</span>' : '<span style="display:inline-block;width:110px;height:12px;border-radius:6px;background:#F0ECE3;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + Math.round(x * 100) + "%;background:" + (x >= .7 ? RES_C[2] : x >= .5 ? RES_C[1] : RES_C[0]) + '"></span></span> <b>' + pc(x) + "</b>"; };
    var th = function (t) { return '<th style="padding:8px;text-align:left;color:#6A6F78;font-size:13px">' + t + "</th>"; }, td = function (t, b) { return '<td style="padding:6px 8px;' + (b ? "font-weight:800" : "") + '">' + t + "</td>"; };
    var h = '<h2>🏁 Bilan de fin de séquence</h2><p class="lc-mut">À partir des résultats que les élèves notent sur leur tablette à la fin de chaque situation (✅ réussi, 🟠 en partie, ❌ pas encore) et de tes évaluations de leçon.</p>' +
      '<div class="lc-row"><b>Classe</b><select class="lc-sel" data-cls>' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>" +
      (S.length ? '<b>Séquence</b><select class="lc-sel" data-seq>' + S.map(function (s) { return "<option" + (s === seq ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") + "</select>" : "") +
      (B ? '<button type="button" class="lc-b s" data-copy>📋 Copier le bilan</button><button type="button" class="lc-b s" data-print>🖨 Imprimer</button><button type="button" class="lc-b s p" data-fiches>🖨 Fiches élèves</button>' : "") + "</div>";
    if (!B) h += '<div class="lc-box">Aucune leçon validée pour l\'instant : crée et valide tes fiches de leçon, les élèves pourront y noter leurs résultats.</div>';
    else {
      h += '<div class="lc-box" style="font-size:16px;line-height:1.5"><b>' + B.L.length + " leçon" + (B.L.length > 1 ? "s" : "") + ", " + B.SIT.length + " situations, " + B.nrec + " résultats notés.</b> Réussite globale : " + bar(B.glob) +
        (B.ok.length ? "<div>👍 <b>Ce qui a marché</b> : " + B.ok.slice(0, 3).map(function (s) { return esc(sitName(s)) + " (" + pc(s.taux) + ")"; }).join(" ; ") + "</div>" : "") +
        (B.ko.length ? '<div style="color:#8E2B1F">⚠ <b>Ce qui a péché</b> : ' + B.ko.slice(0, 3).map(function (s) { return esc(sitName(s)) + " (" + pc(s.taux) + ", " + s.n[0] + " « pas encore »)"; }).join(" ; ") + "</div>" : "") +
        (!B.nrec ? '<div class="lc-mut" style="margin:6px 0 0">Aucun résultat noté pour cette classe : les élèves le font dans la fiche de leçon (côté élève), à la fin de chaque situation.</div>' : "") + "</div>" +
        "<h3>🏃 Situations</h3><div style=\"overflow:auto\"><table style=\"width:100%;border-collapse:collapse;background:#fff;border-radius:14px\"><tr>" + th("Leçon") + th("Situation") + th("✅") + th("🟠") + th("❌") + th("Réussite") + "</tr>" +
        B.SIT.map(function (s) { return '<tr style="border-top:1px solid #F0ECE3">' + td(esc((s.l.num ? "n° " + s.l.num : "L" + (s.li + 1)) + (s.l.titre ? " · " + s.l.titre : "")), 0) + td(esc(s.t), 1) + td(s.n[2]) + td(s.n[1]) + td(s.n[0]) + td(bar(s.taux)) + "</tr>"; }).join("") + "</table></div>" +
        "<h3>👤 Par élève</h3><div style=\"overflow:auto\"><table style=\"width:100%;border-collapse:collapse;background:#fff;border-radius:14px\"><tr>" + th("Élève") + th("Notées") + th("Réussite") + th("Éval. leçon") + th("À retravailler") + "</tr>" +
        B.EL.map(function (e) { return '<tr style="border-top:1px solid #F0ECE3">' + td(esc(e.n), 1) + td(e.done + "/" + B.SIT.length) + td(bar(e.taux)) + td(e.le != null ? String(e.le).replace(".", ",") + "/20" : "—") +
          td((e.rate.length ? "❌ " + e.rate.map(function (s) { return esc(sitName(s)); }).join(", ") : "") + (e.partiel.length ? (e.rate.length ? "<br>" : "") + '<span style="color:#6A6F78">🟠 ' + e.partiel.map(function (s) { return esc(sitName(s)); }).join(", ") + "</span>" : "") || "—") + "</tr>"; }).join("") + "</table></div>" +
        (function () { var RM = all(KRM).filter(function (r) { return r.app === APP && same(r.cls, cls); }); if (!RM.length) return "";
          var by = {}; RM.forEach(function (r) { (by[ekey(r.el)] = by[ekey(r.el)] || { n: r.el, L: [] }).L.push(r); });
          return "<h3>🎯 Remédiation en autonomie</h3><div style=\"overflow:auto\"><table style=\"width:100%;border-collapse:collapse;background:#fff;border-radius:14px\"><tr>" + th("Élève") + th("Proposées") + th("✅") + th("🟠") + th("❌") + th("Pas essayées") + th("Apprentissages") + "</tr>" +
            Object.keys(by).map(function (k) { var e = by[k], c = [0, 0, 0, 0]; e.L.forEach(function (r) { c[r.st || 0]++; }); return '<tr style="border-top:1px solid #F0ECE3">' + td(esc(e.n), 1) + td(e.L.length) + td(c[3]) + td(c[2]) + td(c[1]) + td(c[0]) + td(esc(e.L.map(function (r) { return r.tag; }).filter(Boolean).join(" · "))) + "</tr>"; }).join("") + "</table></div>"; })() +
        '<p class="lc-mut">Résultats déclarés par les élèves (dernier résultat noté pour chaque situation). Ce bilan reste sur tes tablettes ; il n\'est pas montré aux élèves.</p>';
    }
    var el = shell(h);
    el.querySelector("[data-cls]").onchange = function () { LIVECLS = this.value; BSEQ = null; drawBilan(); };
    var sq = el.querySelector("[data-seq]"); if (sq) sq.onchange = function () { BSEQ = this.value; drawBilan(); };
    var cp = el.querySelector("[data-copy]"); if (cp) cp.onclick = function () { var t = bilanTexte(cls, seq, B); try { navigator.clipboard.writeText(t).then(function () { cp.textContent = "✓ Copié"; }, function () { prompt("Copie ce bilan :", t); }); } catch (e) { prompt("Copie ce bilan :", t); } };
    var fi = el.querySelector("[data-fiches]"); if (fi) fi.onclick = function () { var go = function () { fichesEleves(cls, seq, B); }; if (window.QRLib || !(window.EPSD && EPSD.qr && EPSD.bilLink && EPSD.bilLink())) go(); else EPSD.qr().then(go, go); };
    var pr = el.querySelector("[data-print]"); if (pr) pr.onclick = function () { document.documentElement.classList.add("lc-print"); setTimeout(function () { window.print(); setTimeout(function () { document.documentElement.classList.remove("lc-print"); }, 500); }, 50); };
  }

  /* ================= côté élève ================= */
  /* ▶ « Une situation à la fois » (demande de l'enseignant, 29/11/2026, amélioration 55) : la fiche élève en étapes (Pour commencer · Échauffement ·
     Situation 1… · Remise en action · Mon bilan), une à l'écran, barre « ← Précédente · n/N · Suivante → » en bas ; quand l'enseignant change la partie
     en cours (📡 Leçon en cours), la tablette va à cette étape. « 📄 Tout voir » / « ▶ Une à la fois » : choix gardé par tablette (eps.lcpas),
     défaut = paramètre eleve_pas (section « Vue élève »). */
  var PASI = {}, PASP = {};
  function pasDef() { var d = 1; try { if (window.EPSP) d = +EPSP.p({ id: "eleve_pas", sec: "Vue élève", label: "Fiche de leçon des élèves : 1 = une situation à la fois (étapes), 0 = tout sur une page", type: "number", def: 1 }) ? 1 : 0; } catch (e) {} var t = jget("eps.lcpas", null); return t === 0 || t === 1 ? t : d; }
  function pasSteps(o) { var S = [], intro = null; [].forEach.call(o.querySelectorAll(".in>.bk"), function (b) { if (b.classList.contains("who") || b.hasAttribute("data-aflbox")) return;
      var p = b.getAttribute("data-p"), td = b.hasAttribute("data-today"); if (!p && !td) { if (!intro) { intro = { t: "Pour commencer", b: [] }; S.unshift(intro); } intro.b.push(b); return; }
      var h = b.querySelector("h3"), t = td ? "📈 Mon bilan" : h ? (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent : h.textContent).replace(/maintenant$/, "").trim() : "Étape"; S.push({ t: t, p: p, b: [b] }); });
    return S; }
  function pasApply(o, l, v) { var on = pasDef(), hd = o.querySelector(".hd"), old = o.querySelector(".lc-pasnav"); if (old) old.remove(); o.classList.toggle("pas", !!on);
    var tg = hd.querySelector("[data-pas]"); if (!tg) { tg = document.createElement("button"); tg.type = "button"; tg.setAttribute("data-pas", ""); hd.insertBefore(tg, hd.querySelector("[data-x]")); }
    tg.textContent = on ? "📄 Tout voir" : "▶ Une à la fois"; tg.onclick = function () { jset("eps.lcpas", on ? 0 : 1); pasApply(o, l, v); };
    [].forEach.call(o.querySelectorAll(".in>.bk[data-st]"), function (b) { b.removeAttribute("data-st"); b.classList.remove("cur"); });
    if (!on) return; var S = pasSteps(o); if (S.length < 2) { o.classList.remove("pas"); return; }
    S.forEach(function (s, i) { s.b.forEach(function (b) { b.setAttribute("data-st", i); }); });
    var id = (l && l.id) || "x", part = (v && v.part) || "", jp = -1; S.forEach(function (s, i) { if (part && s.p === part) jp = i; });
    if (PASP[id] !== part && jp >= 0) PASI[id] = jp; PASP[id] = part; var i0 = Math.max(0, Math.min(S.length - 1, PASI[id] || 0));
    var nav = document.createElement("div"); nav.className = "lc-pasnav"; nav.setAttribute("data-eps-compact", ""); nav.innerHTML = '<button type="button" data-pp>← Précédente</button><span data-pl></span><button type="button" data-pn>Suivante →</button>'; o.appendChild(nav);
    function go(i) { i = Math.max(0, Math.min(S.length - 1, i)); PASI[id] = i; [].forEach.call(o.querySelectorAll(".in>.bk[data-st]"), function (b) { b.classList.toggle("cur", +b.getAttribute("data-st") === i); });
      nav.querySelector("[data-pl]").innerHTML = "<b>" + esc(S[i].t) + "</b><small>" + (i + 1) + " / " + S.length + "</small>"; nav.querySelector("[data-pp]").disabled = i === 0;
      var nx = nav.querySelector("[data-pn]"); nx.disabled = i === S.length - 1; nx.textContent = i === S.length - 2 && S[S.length - 1].b[0].hasAttribute("data-today") ? "Mon bilan →" : "Suivante →"; o.scrollTop = 0; }
    nav.querySelector("[data-pp]").onclick = function () { go(PASI[id] - 1); }; nav.querySelector("[data-pn]").onclick = function () { go(PASI[id] + 1); };
    o._pasGo = function (i) { go(i); }; go(i0); }
  /* 👆 « Changer d'élève en un appui » (amélioration 63) : les élèves de la tablette en cases en haut de la fiche ; toucher un nom = c'est lui qui note
     (le résultat ne va qu'à lui), « 👥 Ensemble » = tout le groupe, comme avant ; « ✎ Groupe » rouvre « Qui utilise cette tablette ? ». */
  function actGet(cls) { try { var a = JSON.parse(sessionStorage.getItem("eps.lcact." + APP) || "null"); return a && same(a.cls, cls) ? a.n || "" : ""; } catch (e) { return ""; } }
  function actSet(cls, n) { try { sessionStorage.setItem("eps.lcact." + APP, JSON.stringify({ cls: cls, n: n || "" })); } catch (e) {} }
  function whoAct(cls) { var W = whoGet(cls), a = actGet(cls); return a && W.indexOf(a) >= 0 ? [a] : W; }
  function court(n, W) { var p = String(n).split(" "), f = p[0], same1 = W.filter(function (x) { return String(x).split(" ")[0] === f; }).length > 1; return same1 && p[1] ? f + " " + p[1].charAt(0) + "." : f; }
  /* ✓ Enregistré · envoyé (amélioration 62) : sous chaque résultat noté, l'élève voit s'il est gardé sur la tablette et s'il est bien parti au script */
  function svState(key, ids, prev) { if (prev) return '<span class="lc-sv p">👁 Aperçu : rien n\'est enregistré</span>'; var P = ld(key).pend, att = ids.some(function (id) { return P[id]; }), sh = false; try { sh = !!(window.EPSD && EPSD.shared && EPSD.shared()); } catch (e) {}
    if (!sh) return '<span class="lc-sv">✓ Enregistré sur la tablette</span>';
    if (!att) return '<span class="lc-sv ok">✓ Enregistré et envoyé</span>';
    return navigator.onLine === false ? '<span class="lc-sv off">📴 Enregistré sur la tablette · envoi au retour du wifi</span>' : '<span class="lc-sv w">✓ Enregistré · envoi en cours…</span>'; }
  function showStudent(l, v, prev) {
    css(); var o = document.getElementById("lc-st"); if (!o) { o = document.createElement("div"); o.id = "lc-st"; o.className = "lc-st"; document.body.appendChild(o); }
    o.dataset.lec = l ? l.id : ""; o.dataset.prev = prev ? "1" : ""; o.style.zIndex = prev ? "2147481400" : ""; var part = (v && v.part) || "", img = function (id) { var im = id && get(KI, id); return im ? '<img class="lc-img" src="' + im.d + '" alt="schéma">' : ""; };
    var say = window.speechSynthesis ? '<button type="button" class="say" title="Écouter la consigne" style="float:right;height:40px;min-width:44px;border-radius:12px;border:1.5px solid #E6E1D6;background:#fff;font-size:20px">🔊</button>' : "";
    var bk = function (key, title, inner) { return inner ? '<div class="bk' + (part === key ? " now" : "") + '" data-p="' + key + '">' + say + "<h3>" + title + (part === key ? '<span class="now-tag">maintenant</span>' : "") + "</h3>" + inner + "</div>" : ""; };
    var k = function (lab, t) { return t ? '<div class="k">' + lab + '</div><div class="lc-pre">' + esc(t) + "</div>" : ""; };
    var h = '<div class="hd"><b>📅 ' + esc(l ? titreL(l) : "Leçon") + '</b>' + (allSits(true).length ? '<button type="button" data-auto>🎯 En autonomie</button>' : "") + (window.EPSBQ && onFiches().length ? '<button type="button" data-onum>📊 Observer</button>' : "") + '<button type="button" data-cnt>📒 Mon carnet</button><button type="button" data-afl>📖 Ce qu\'on attend de moi</button><button type="button" data-x>✕ Fermer</button></div><div class="in">';
    var rcls = (v && v.cls) || (cur() && cur().nom) || (l && (l.prog || []).map(function (p) { return p.c; })[0]) || "", RR = l && rcls ? whoList(rcls) : [];
    if (RR.length) h += '<div class="lc-moi" data-moi data-eps-round></div>';
    if (RR.length) h += '<div class="bk who"><h3>👥 Qui utilise cette tablette ?</h3><div class="lc-who">' + RR.map(function (n, i) { return '<button type="button" data-who="' + i + '" aria-pressed="false">' + esc(n) + "</button>"; }).join("") + '</div><div style="font-size:15px;color:#6A6F78;margin-top:6px">Touche ton nom (plusieurs si vous êtes en groupe), puis note ton résultat à la fin de chaque situation.' + (prev ? " <b>Aperçu : rien n'est enregistré.</b>" : "") + '</div><button type="button" data-perso style="margin-top:8px;min-height:44px;border:1.5px solid #E6E1D6;border-radius:5px;background:' + (perso() ? "#E3F4E8" : "#fff") + ';font:700 15px system-ui;padding:0 12px">' + (perso() ? "☑ C'est mon téléphone : je garde mon nom" : "☐ C'est mon téléphone (je garde mon nom)") + "</button></div>";
    if (v && v.grp && v.grp.g && v.grp.g.length) { var Wg = rcls ? whoGet(rcls) : []; h += '<div class="bk"><h3>👥 Groupes du jour</h3>' + v.grp.g.map(function (g, i) { var me = g.some(function (n) { return Wg.indexOf(n) >= 0; }); return '<div style="padding:4px 8px;border-radius:10px;' + (me ? "background:" + COL + "22;font-weight:800" : "") + '">' + esc(gNom(v, i)) + " : " + esc(g.join(", ")) + (me ? " 👈" : "") + "</div>"; }).join("") + (v.grp.disp && v.grp.disp.length ? '<div style="font-size:15px;color:#6A6F78">🩹 Rôles : ' + esc(v.grp.disp.join(", ")) + "</div>" : "") + "</div>"; }
    if (v && v.roles && v.roles.who && Object.keys(v.roles.who).length) { var WR = rcls ? whoGet(rcls) : [], CAT = {}; rolesCat().forEach(function (t) { var r = roleSplit(t); CAT[r.n] = r.m; });
      h += '<div class="bk"><h3>🎭 Rôles du jour</h3>' + Object.keys(v.roles.who).map(function (n) { var me = WR.indexOf(n) >= 0, r = v.roles.who[n]; return '<div style="padding:4px 8px;border-radius:10px;' + (me ? "background:" + COL + "22;font-weight:800" : "") + '">' + (me ? "👉 " : "") + esc(n) + " : <b>" + esc(r) + "</b>" + (me && CAT[r] ? '<div style="font-weight:500">' + esc(CAT[r]) + "</div>" : "") + "</div>"; }).join("") + "</div>"; }
    if (v && v.remt && v.remt.id) h += '<div class="bk now"><h3>🎯 Temps de remédiation</h3><button type="button" class="lc-b p" data-blo>Choisir ce qui me bloque</button></div>';
    if (v && v.rep && v.rep.id) h += '<div class="bk now"><h3>⚖ Choisis ta répartition des points</h3><button type="button" class="lc-b p" data-repo>Choisir</button></div>';
    if (v && v.rang && v.rang.g != null) h += '<div class="bk rang"><h3>🧹 Rangement aujourd\'hui : groupe ' + (v.rang.g + 1) + '</h3><div>' + esc((v.rang.noms || []).join(", ")) + "</div></div>";
    var CHX = rcls ? champsApp(rcls) : [];
    if (l) {
      h += (l.but || l.mat) ? '<div class="bk">' + k("But de la leçon", l.but) + k("Matériel", l.mat) + "</div>" : "";
      if ((l.indic || []).length) h += '<div class="bk"><h3>📈 Ce que l\'on mesure aujourd\'hui</h3><div class="lc-pre">' + l.indic.map(function (x) { return "• " + esc(x); }).join("\n") + '</div><div data-oind></div></div>';
      h += bk("ech", "🔥 Échauffement", (l.ech ? '<div class="lc-pre">' + esc(l.ech) + "</div>" : "") + (l.por ? '<div class="lc-pre"><b>🥇 Partenaire en or</b> : par deux, réussissez le contrat, puis changez de partenaire.</div>' : "") + img(l.echImg));
      (l.sits || []).forEach(function (s, i) { h += bk("s" + i, "🏃 Situation " + (i + 1) + (s.t ? " · " + esc(s.t) : ""), (s.secu ? '<div class="lc-secu">⚠ ' + esc(s.secu) + "</div>" : "") + (s.cons ? '<div class="lc-pre">' + esc(s.cons) + "</div>" : "") + img(s.img) + k("👥 Organisation", s.org) + k("✅ Je réussis si…", [s.crQ, s.crQl].filter(Boolean).join("\n")) + k("💡 Comment faire…", s.crR) + gesteBtn(s) + obsBtn(s) + '<div data-oinfo="' + i + '"></div>' + k("⬇ Plus facile", s.simp) + k("⬆ Plus difficile", s.comp) + (RR.length ? xRow(l.id + ":s" + i, CHX) + (indParse(s.ind) ? indRow(l.id + ":s" + i, indParse(s.ind)) : resRow(l.id + ":s" + i)) : "")); });
      h += bk("rem", "🏆 Remise en action", (l.rem ? '<div class="lc-pre">' + esc(l.rem) + "</div>" : "") + k("✅ Je réussis si…", l.remCr) + (RR.length && (l.rem || l.remCr) ? resRow(l.id + ":rem") : ""));
      if (RR.length) h += '<div class="bk today" data-today></div>';
    } else h += '<div class="bk">La leçon a commencé. Écoute les consignes de ton professeur.</div>';
    o.innerHTML = h + "</div>"; o.style.display = "block";
    o.querySelector("[data-x]").onclick = function () { try { speechSynthesis.cancel(); } catch (e) {} o.style.display = "none"; };
    var pso = o.querySelector("[data-perso]"); if (pso) pso.onclick = function () { var on = !perso(); persoSet(on); pso.textContent = on ? "☑ C'est mon téléphone : je garde mon nom" : "☐ C'est mon téléphone (je garde mon nom)"; pso.style.background = on ? "#E3F4E8" : "#fff"; };
    var au = o.querySelector("[data-auto]"); if (au) au.onclick = function () { autoOpen(); };
    var cnb = o.querySelector("[data-cnt]"); if (cnb) cnb.onclick = function () { var W1 = rcls ? whoGet(rcls) : []; carnetOpen({ cls: rcls, nom: W1.length === 1 ? W1[0] : "" }); };
    var blo = o.querySelector("[data-blo]"); if (blo) blo.onclick = function () { blOpen(v, prev); };
    var rpo = o.querySelector("[data-repo]"); if (rpo) rpo.onclick = function () { repOpen(v, prev); };
    var onb = o.querySelector("[data-onum]"); if (onb) onb.onclick = function () { onOpen({ cls: rcls || "" }); };
    [].forEach.call(o.querySelectorAll("[data-sobsgo]"), function (b) { b.onclick = function () { onOpen({ cls: rcls || "", f: b.getAttribute("data-sobsgo"), cons: b.getAttribute("data-scons") || "" }); }; });
    [].forEach.call(o.querySelectorAll("[data-geste]"), function (b) { b.onclick = function () { var bx = b.nextElementSibling; if (!bx) return; if (!bx.hidden) { bx.hidden = true; return; } var f = techFind(b.getAttribute("data-geste")); bx.innerHTML = f ? techCard(f) : ""; bx.hidden = false; }; });
    var af = o.querySelector("[data-afl]"); if (af) af.onclick = function () { bqLoad().then(function () { var A = aflEleve(voieDe(l)); var bx = o.querySelector("[data-aflbox]"); if (bx) { bx.remove(); return; }
      bx = document.createElement("div"); bx.className = "bk"; bx.setAttribute("data-aflbox", ""); bx.innerHTML = "<h3>📖 Ce qu'on attend de moi en " + esc(NOM) + (A ? " <small>(" + A.ca + ")</small>" : "") + "</h3>" + (A && A.L.length ? '<ol style="margin:0;padding-left:22px;font-size:17px;line-height:1.5">' + A.L.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" : "<p>Ton professeur te l'expliquera.</p>");
      var inn = o.querySelector(".in"); inn.insertBefore(bx, inn.firstChild); bx.scrollIntoView({ block: "start" }); }); };
    /* 🔊 lecture à voix haute par la tablette elle-même (aucune donnée envoyée) */
    o.querySelectorAll(".say").forEach(function (b) { b.onclick = function () { try { var S = window.speechSynthesis; if (S.speaking) { S.cancel(); return; }
      var cl = b.parentNode.cloneNode(true); cl.querySelectorAll(".res").forEach(function (z) { z.remove(); }); var t = (cl.innerText || cl.textContent).replace(/🔊/g, "").replace(/maintenant/g, "").replace(/[✅💡⬇⬆🔥🏃🏆]/g, ""), u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; u.rate = 0.95;
      var v = S.getVoices().filter(function (x) { return /^fr/i.test(x.lang); })[0]; if (v) u.voice = v; S.speak(u); } catch (e) {} }; });
    if (l && RR.length) bindRes(o, l, rcls, prev);
    pasApply(o, l, v);
    try { grpFrame(o, l, v); } catch (e) { console.warn(e); }
    var n = o.querySelector(".bk.now"); if (n && !o.classList.contains("pas")) n.scrollIntoView({ block: "center" });
  }
  var CHIP = null, TIM = null, SEEN = jget("eps.lcseen", {}), LASTPART = {}, FAST = 0;
  function seen(id) { return !!SEEN[id]; }
  function markSeen(id) { SEEN[id] = Date.now(); Object.keys(SEEN).forEach(function (k) { if (SEEN[k] < Date.now() - 2 * 864e5) delete SEEN[k]; }); jset("eps.lcseen", SEEN); }
  function showMsg(t) { css(); var o = document.createElement("div"); o.className = "lc-msg"; o.innerHTML = "<p>" + esc(t) + '</p><button type="button">OK</button>'; o.querySelector("button").onclick = function () { o.remove(); }; document.body.appendChild(o); bip(3); setTimeout(function () { if (o.parentNode) o.remove(); }, 45000); }
  function mine(list) { if (VUE && window.EPS_VUE_LIBRE) return []; /* 👁 vue élève en mode libre : aucune leçon */ if (!VUE && !window.EPS_SIM) list = list.filter(function (x) { return !same(x.cls || x.c, "DÉMO (fictive)"); }); /* la leçon de la classe fictive ne s'ouvre jamais sur une tablette d'élèves */ var c = cur(); if (c) return list.filter(function (x) { return same(x.cls || x.c, c.nom); }); return list.length === 1 ? list : []; }
  /* 📊 Récap de fin de leçon (29/11/2026, demande de l'enseignant) : à « Terminer la leçon », une fenêtre (pas un pop-up) résume la leçon du jour :
     présents / absents, résultats notés aux situations (par élève : nombre, réussite), élèves sans aucun résultat, rôles tenus, rangement,
     puis ce que l'appli sait en plus (window.epsRecapApp(classe) → HTML : matchs, installation…). Imprimable. Rien n'est enregistré. */
  /* 🙋 participation en fin de leçon (01/12/2026) : le bilan de la leçon commence par l'évaluation de la leçon (participation, sérieux, thème) :
     état (faite ou non) et bouton qui ouvre 📊 Évaluer la leçon sur ce jour et cette classe (même saisie qu'ailleurs, une seule) */
  function recapPart(cls) { var rec = get(KE, nn(cls) + "|" + today()), n = rec && rec.el ? Object.keys(rec.el).filter(function (k) { var x = rec.el[k]; return x && (x.p != null || x.s != null || x.t != null); }).length : 0;
    return '<div class="lc-box" style="border-left:4px solid #1E8449"><h3>🙋 Participation</h3><p>' + (n ? "Évaluation de la leçon faite pour <b>" + n + "</b> élève" + (n > 1 ? "s" : "") + "." : "Pas encore notée aujourd'hui.") + '</p><div class="lc-row"><button type="button" class="lc-b p" data-rpart>📊 ' + (n ? "Revoir la participation" : "Noter la participation") + "</button></div></div>"; }
  function recapHtml(cls, v) { var d = today(), R = roster(cls), P = presents(cls), A = R.filter(function (n) { return P.indexOf(n) < 0; }), rows = [], none = [];
    P.forEach(function (n) { var o = get(KS, resId(cls, d, ekey(n))), r = o && o.r ? Object.keys(o.r).filter(function (k) { return !/@auto$/.test(k); }).map(function (k) { return +o.r[k]; }) : [];
      if (!r.length) { none.push(n); return; } var ok = r.filter(function (x) { return x === 2; }).length, pt = r.filter(function (x) { return x === 1; }).length; rows.push([n, r.length, ok, pt, r.length - ok - pt]); });
    var ro = get(KRO, nn(cls) + "|" + d), RW = ro && ro.who ? Object.keys(ro.who).map(function (n) { return n + " : " + (ro.who[n] || []).join(", "); }) : [];
    var tot = rows.reduce(function (a, r) { return a + r[1]; }, 0), okT = rows.reduce(function (a, r) { return a + r[2]; }, 0), app = "";
    try { if (typeof window.epsRecapApp === "function") app = window.epsRecapApp(cls) || ""; } catch (e) {}
    var h = '<div class="lc-box"><h3>👥 Présence</h3><p><b>' + P.length + "</b> présent" + (P.length > 1 ? "s" : "") + " sur " + R.length + (A.length ? " · absents : " + esc(A.join(", ")) : "") + "</p></div>" +
      '<div class="lc-box"><h3>✅ Situations notées par les élèves</h3>' + (rows.length ? "<p>" + tot + " résultat" + (tot > 1 ? "s" : "") + " · réussite " + Math.round(100 * okT / Math.max(1, tot)) + ' %</p><table class="lc-t"><thead><tr><th>Élève</th><th>Notés</th><th>✅</th><th>🟠</th><th>❌</th></tr></thead><tbody>' + rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td><td>" + r[4] + "</td></tr>"; }).join("") + "</tbody></table>" : '<p class="lc-mut">Aucun résultat noté aujourd\'hui.</p>') +
      (none.length && rows.length ? '<p><b>Rien noté :</b> ' + esc(none.join(", ")) + "</p>" : "") + "</div>" +
      (RW.length ? '<div class="lc-box"><h3>🎭 Rôles tenus</h3><p>' + RW.map(esc).join("<br>") + "</p></div>" : "") +
      (v && v.rang && v.rang.g != null ? '<div class="lc-box"><h3>🧹 Rangement</h3><p>Groupe ' + (v.rang.g + 1) + (v.rang.noms ? " : " + esc(v.rang.noms.join(", ")) : "") + "</p></div>" : "") + app;
    return h; }
  /* ✨ Bilan de la leçon préparé par Claude (06/12/2026, demande de l'enseignant) : depuis le 📊 bilan de fin de leçon, un appui envoie les
     résultats du jour (situations, élèves, présence, rôles ; noms masqués par EPSD.reformuler, mode « lecon » du script commun) et revient avec
     « Ce qui marche · À aider en priorité · Pour la prochaine leçon · Un mot pour la classe ». Rien n'est gardé sans l'enseignant : il relit,
     corrige, puis « 📝 Garder pour la prochaine fois » (note de la classe, réaffichée sur l'accueil au prochain cours) ou « 📋 Copier ». */
  function bilAiText(cls, v) { var d = today(), R = roster(cls), P = presents(cls), L = lecOf(v), SL = L ? sitList(L) : [], ST = {}, out = [];
    if (L) out.push("Leçon : " + String(L.titre || "leçon du jour").slice(0, 120) + (L.but ? " — objectif : " + String(L.but).replace(/\s+/g, " ").slice(0, 300) : ""));
    out.push("Présents : " + P.length + " sur " + R.length + ".");
    var EL = [], none = [];
    P.forEach(function (n) { var o = get(KS, resId(cls, d, ekey(n))), r = o && o.r ? o.r : {}, K = Object.keys(r).filter(function (k) { return !/@auto$/.test(k); }); if (!K.length) { none.push(n); return; }
      var c = [0, 0, 0], ko = []; K.forEach(function (k) { var x = +r[k]; if (x >= 0 && x <= 2) c[x]++; ST[k] = ST[k] || [0, 0, 0]; if (x >= 0 && x <= 2) ST[k][x]++; if (x === 0) { var s = SL.filter(function (y) { return y.k === k; })[0]; ko.push(s ? s.t : k.split(":").pop()); } });
      EL.push(n + " : ✅ " + c[2] + ", 🟠 " + c[1] + ", ❌ " + c[0] + (ko.length ? " (à reprendre : " + ko.slice(0, 4).join(" ; ") + ")" : "")); });
    var SK = Object.keys(ST); if (SK.length) { out.push("Situations (✅ réussi / 🟠 en partie / ❌ pas encore) :"); SK.forEach(function (k) { var s = SL.filter(function (y) { return y.k === k; })[0]; out.push("- " + (s ? s.t : k.split(":").pop()) + " : " + ST[k][2] + " / " + ST[k][1] + " / " + ST[k][0]); }); }
    if (EL.length) { out.push("Élèves :"); EL.forEach(function (x) { out.push("- " + x); }); }
    if (none.length) out.push("Rien noté : " + none.length + " élève" + (none.length > 1 ? "s" : "") + ".");
    try { var ro = get(KRO, nn(cls) + "|" + d); if (ro && ro.who) out.push("Rôles tenus : " + Object.keys(ro.who).map(function (n) { return n + " (" + (ro.who[n] || []).join(", ") + ")"; }).join(" ; ")); } catch (e) {}
    try { if (window.EPSOB && EPSOB._all) { var ob = EPSOB._all().filter(function (o) { return o.day === d && same(o.cls, cls); }); if (ob.length) { out.push("Observations de l'enseignant :"); ob.slice(0, 12).forEach(function (o) { out.push("- " + o.el + " : " + String(o.txt || "").slice(0, 160)); }); } } } catch (e) {}
    return { t: out.join("\n"), ctx: SL.map(function (s) { return s.t; }).join(" ; ").slice(0, 560), n: EL.length }; }
  function bilAi(cls, v, box) { var D = bilAiText(cls, v); if (!D.n) { box.innerHTML = '<p class="lc-mut">Aucun résultat noté aujourd\'hui : Claude n\'a rien à analyser. Le bilan se prépare quand les élèves ont noté leurs situations.</p>'; return; }
    if (!window.EPSD || !EPSD.reformuler) { box.innerHTML = '<p class="lc-mut">Indisponible pour l\'instant (partage entre tablettes à régler).</p>'; return; }
    box.innerHTML = '<p class="lc-mut">✨ Claude prépare le bilan… (15 à 40 s)</p>';
    EPSD.reformuler(D.t, { mode: "lecon", act: NOM, ctx: D.ctx }).then(function (r) { var txt = String(r || "").trim(); if (!txt) throw new Error("Réponse vide");
      box.innerHTML = '<p class="lc-mut" style="margin:0 0 6px">🤖 Proposition de Claude, à relire et corriger : rien n\'est gardé sans toi.</p><textarea data-bai rows="12" style="width:100%;box-sizing:border-box;font:15px/1.45 system-ui;padding:10px;border:1.5px solid #E6E1D6;border-radius:4px">' + esc(txt) + "</textarea>" +
        '<div class="lc-row" style="margin-top:8px"><button type="button" class="lc-b" data-baik style="background:#1E8449;color:#fff;border-color:#1E8449">📝 Garder pour la prochaine fois</button><button type="button" class="lc-b" data-baic>📋 Copier</button><button type="button" class="lc-b" data-bair>↻ Recommencer</button></div><p class="lc-mut" data-baim></p>';
      var ta = box.querySelector("[data-bai]"), mm = box.querySelector("[data-baim]");
      box.querySelector("[data-baik]").onclick = function () { var t = ta.value.trim(); if (!t) return; var nx = (t.match(/Pour la prochaine leçon[\s\S]*?(?=\n\s*Un mot pour la classe|$)/i) || [t])[0].trim(); try { var old = EPSD.note && EPSD.note.get ? EPSD.note.get(cls) : null; EPSD.note.set(cls, ((old && old.t ? old.t + "\n" : "") + nx).slice(0, 400)); mm.textContent = "✓ Gardé : la note s'affichera sur l'accueil au prochain cours de " + cls + "."; } catch (e) { mm.textContent = "Impossible de garder la note : " + e.message; } };
      box.querySelector("[data-baic]").onclick = function () { try { navigator.clipboard.writeText(ta.value).then(function () { mm.textContent = "✓ Copié"; }); } catch (e) { ta.select(); } };
      box.querySelector("[data-bair]").onclick = function () { bilAi(cls, v, box); };
    }).catch(function (e) { box.innerHTML = '<p style="color:#B42318">⚠ ' + esc(e && e.message || e) + '</p><button type="button" class="lc-b" data-bair>↻ Réessayer</button>'; box.querySelector("[data-bair]").onclick = function () { bilAi(cls, v, box); }; }); }
  function recapOpen(cls, v) { if (!cls) return; var t = "📊 Bilan de la leçon · " + cls + " · " + new Date().toLocaleDateString("fr-FR");
    var html = '<style>.lc-recap table{border-collapse:collapse;width:100%}.lc-recap td,.lc-recap th{border-bottom:1px solid #E6E1D6;padding:6px 8px;text-align:left}.lc-recap .lc-box{margin:0 0 12px}.lc-recap>h2.lc-rt{margin:0 0 12px;font-size:20px}.epsd-win:not(.epst-dock) .lc-recap>h2.lc-rt{display:none}</style><div class="lc-recap"><h2 class="lc-rt">' + esc(t) + "</h2>" + recapPart(cls) + '<div class="lc-box" data-baibox><h3>✨ Bilan préparé par Claude</h3><p class="lc-mut" style="margin:0 0 8px">Ce qui a marché, élèves à aider, proposition pour la leçon suivante. Les noms ne partent pas.</p><button type="button" class="lc-b" data-baigo>✨ Préparer le bilan avec Claude</button></div>' + recapHtml(cls, v) + phRecap(cls, v) + '<div class="lc-row" style="margin-top:12px"><button type="button" class="lc-b" data-rprint>🖨 Imprimer</button></div></div>';
    try { css(); var old = document.getElementById("lc-recap"); if (old) old.remove(); var w = window.EPSD && EPSD.fenetre ? EPSD.fenetre("lc-recap", esc(t), html) : null; var bg = document.querySelector("#lc-recap [data-baigo]"); if (bg) bg.onclick = function () { bilAi(cls, v, bg.closest("[data-baibox]")); }; var rp = document.querySelector("#lc-recap [data-rpart]"); if (rp) rp.onclick = function () { var r = document.getElementById("lc-recap"); if (r) r.remove(); LIVECLS = cls; LEC_DAY = null; open("eval"); }; if (w) { var b = w.querySelector ? w.querySelector("[data-rprint]") : document.querySelector("[data-rprint]"); if (b) b.onclick = function () { var x = window.open("", "_blank"); if (!x) return; x.document.write("<meta charset=utf-8><title>" + esc(t) + "</title><style>body{font:14px system-ui;margin:20px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}button{display:none}</style><h2>" + esc(t) + "</h2>" + recapHtml(cls, v)); x.document.close(); x.print(); }; } } catch (e) { console.warn(e); } }
  /* ⏳ reprise d'une mise en fiches interrompue (page rechargée, appli rouverte) : en mode enseignant, 4 s après l'ouverture, si elle date de moins de 2 h */
  setTimeout(function () { try { var j = JSON.parse(localStorage.getItem(JOBK) || "null"); if (!j || j.k !== "import") return; if (Date.now() - j.at > 2 * 3600e3 || !isT() || VUE) { if (Date.now() - j.at > 2 * 3600e3) localStorage.removeItem(JOBK); return; } importAll(true); } catch (e) {} }, 4000);
  /* l'appli affiche elle-même les situations (Escalade : saisie par groupe) : la fiche ne s'ouvre plus toute seule, la pastille « 📅 Leçon » reste */
  function noAuto() { try { return typeof window.epsLcNoAuto === "function" ? !!window.epsLcNoAuto() : !!window.epsLcNoAuto; } catch (e) { return false; } }
  var TSP = { t: 0, P: [] };
  function tickStudent() {
    var t = isT(); if (t) { if (CHIP) CHIP.style.display = "none"; if (TIM) TIM.style.display = "none"; var so = document.getElementById("lc-st"); if (so && !so.dataset.prev) so.style.display = "none"; return; }
    css(); var now = Date.now();
    if (!CHIP) { CHIP = document.createElement("button"); CHIP.type = "button"; CHIP.className = "lc-chip"; document.body.appendChild(CHIP); }
    if (!TIM) { TIM = document.createElement("div"); TIM.className = "lc-tim"; document.body.appendChild(TIM); }
    var V = mine(all(KV).filter(function (v) { return v.on && !v.ns && v.st > now - 4 * 3600e3; }))[0];
    /* fiches programmées relues toutes les 5 s seulement (29/11/2026 : relire toutes les fiches, schémas compris, chaque seconde ralentissait les tablettes) */
    var P = []; if (now - TSP.t > 5000) { TSP.t = now; TSP.P = []; lecons().forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (p.at > now - 2 * 3600e3 && p.at < now + 14 * 3600e3) TSP.P.push({ c: p.c, at: p.at, l: l }); }); }); } P = TSP.P.slice();
    P = mine(P).sort(function (a, b) { return Math.abs(a.at - now) - Math.abs(b.at - now); });
    var next = P.filter(function (p) { return p.at > now; }).sort(function (a, b) { return a.at - b.at; })[0], past = P.filter(function (p) { return p.at <= now; }).sort(function (a, b) { return b.at - a.at; })[0];
    var st = document.getElementById("lc-st"), stOpen = st && st.style.display !== "none";
    if (V) {
      var L = lecOf(V); if (L && L.statut === "brouillon") L = null;
      var key = "lv" + V.id + V.st; if (!seen(key)) { markSeen(key); if (!noAuto()) showStudent(L, V); }
      var lpk = (V.part || "") + "|" + JSON.stringify(V.rang || "") + JSON.stringify(V.grp || "") + JSON.stringify([V.sn || 0, V.rg || 0, V.pass || 0, V.stp || 0, V.wod || 0]);
      if (stOpen && LASTPART[V.id] !== lpk) showStudent(L, V);
      LASTPART[V.id] = lpk; try { phTick(V, L); } catch (e) { console.warn(e); }
      (V.msgs || []).forEach(function (m) { if (!seen(m.id)) { markSeen(m.id); if (m.gi != null && m.gi >= 0 && myGi(V.cls) !== m.gi) return; if (m.at > now - 10 * 6e4) showMsg(m.t); } });
      if (V.rep && V.rep.id && !seen("rp" + V.rep.id)) { markSeen("rp" + V.rep.id); bip(2); repOpen(V); }
      if (V.remt && V.remt.id && !seen("bl" + V.remt.id)) { markSeen("bl" + V.remt.id); bip(2); blOpen(V); }
      CHIP.textContent = "📅 Leçon en cours"; CHIP.style.display = "block"; CHIP.onclick = function () { showStudent(L, V); };
      if (V.tim) { var tnow = V.tim.pz || now, rq = rotNow(V.tim, tnow), left = rq ? rq.left : V.tim.end - tnow; TIM.style.display = "block"; TIM.classList.toggle("end", left <= 0); TIM.innerHTML = (V.tim.pz ? "⏸ " : "") + (rq && left > 0 ? "🔁 " + rq.k + "/" + rq.n + " · " : "") + (left > 0 ? "⏱ " + mmss(left).replace(/ min /, ":").replace(/ s$/, "").replace(/ h /, ":") : "⏰ Temps écoulé") + (V.tim.lab ? "<small>" + esc(V.tim.lab) + "</small>" : "");
        if (rq && rq.k > 1 && left > 0) { var rk = "rt" + V.id + V.tim.st + "|" + rq.k; if (!seen(rk)) { markSeen(rk); if (now - (V.tim.st + (rq.k - 1) * rq.m * 6e4) < 6e4) { bip(3, "rotation"); showMsg("🔁 Rotation " + rq.k + "/" + rq.n + " : on change d'atelier !"); } } }
        var tk = "tm" + V.id + V.tim.end; if (left <= 0 && left > -6e4 && !seen(tk)) { markSeen(tk); bip(5); } if (left < -3 * 6e4) TIM.style.display = "none"; }
      else TIM.style.display = "none";
      FAST = now + 6e4;
    } else {
      TIM.style.display = "none";
      if (past && past.at > now - 2 * 3600e3) { var pk = "pg" + past.l.id + past.at; if (!seen(pk)) { markSeen(pk); if (!noAuto()) { showStudent(past.l, null); bip(2); } } CHIP.textContent = "📅 Leçon du jour"; CHIP.style.display = "block"; CHIP.onclick = function () { showStudent(past.l, null); }; }
      else if (next) { var d = next.at - now; CHIP.textContent = d < 3600e3 ? "⏳ Leçon dans " + mmss(d) : "📅 Prochaine leçon : " + new Date(next.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); CHIP.style.display = "block"; CHIP.onclick = null; }
      else CHIP.style.display = "none";
      if (next && next.at - now < 15 * 6e4) FAST = now + 6e4;
    }
    /* pendant une leçon (ou juste avant) : relevé rapide de la leçon en cours */
    /* ⚡ 05/12/2026 : avec un script à jour (EPSD.fast), relevé toutes les 2,5 s pendant la leçon, et toutes les 8 s sinon (une leçon lancée
       sans être programmée arrive vite sur les tablettes) ; ancien script : 6 s, seulement pendant ou juste avant une leçon */
    var fs = window.EPSD && EPSD.fast && EPSD.fast(), per = FAST > now ? (fs ? 2500 : 6000) : (fs ? 8000 : 0);
    if (per && window.EPSD && EPSD.syncOne && now - (tickStudent.last || 0) > per) { tickStudent.last = now; EPSD.syncOne(KV); }
  }

  /* ---------- démarrage ---------- */
  function boot() {
    if (!window.EPSD || !EPSD.store) return setTimeout(boot, 500);
    var redraw = function () { if (OV && OV.style.display !== "none" && !(document.activeElement && OV.contains(document.activeElement) && /TEXTAREA|INPUT/.test(document.activeElement.tagName))) draw(); };
    EPSD.store({ pre: "lc." + APP + "|", key: KL, onChange: redraw });
    EPSD.store({ pre: "li." + APP + "|", key: KI, onChange: redraw });
    EPSD.store({ pre: "ld." + APP + "|", key: KD, onChange: redraw });
    EPSD.store({ pre: "lj." + APP + "|", key: KJ, onChange: function () { if (TAB === "live") redraw(); } });
    EPSD.store({ pre: "lq." + APP + "|", key: KSQ, onChange: function () { if (TAB === "plan") redraw(); } }); /* 🗂 fiches de séquence */
    EPSD.store({ pre: "lg." + APP + "|", key: KGV, onChange: function () { if (TAB === "live" && PH) redraw(); } }); /* 📡 retours des tablettes de groupe (phases) */
    EPSD.store({ pre: "lv." + APP + "|", key: KV, onChange: function () { if (TAB === "live") redraw(); try { window.dispatchEvent(new Event("eps-live-sync")); } catch (e) {} } }); /* « eps-live-sync » : leçon lancée reçue d'une autre tablette (tablette du coach en Volley) */
    EPSD.store({ pre: "iq|", key: KQ, onChange: function () {} });
    EPSD.store({ pre: "le." + APP + "|", key: KE, onChange: function () { if (TAB === "eval") redraw(); } });
    EPSD.store({ pre: "lo." + APP + "|", key: KRO });
    EPSD.store({ pre: "on." + APP + "|", key: KON }); setTimeout(function () { try { if (ctHas()) { ctCfg.did = 1; ctCfg(); ctNoms(); } } catch (e) {} }, 1200); setInterval(onRepond, 5000); /* 🧪 essai de synchronisation lancé par une autre tablette : celle-ci répond toute seule */ /* réglages du multicompteur à contrat visibles dans ⚙ Réglages dès l'ouverture */
    EPSD.store({ pre: "lr." + APP + "|", key: KS, onChange: function () { if (TAB === "bil") redraw(); } });
    EPSD.store({ pre: "rg|", key: KR, onChange: function () { if (TAB === "live") redraw(); } });
    EPSD.store({ pre: "bl|", key: KBL, onChange: function () { if (TAB === "live") redraw(); } }); /* 🎯 temps de remédiation */
    try { var SF = JSON.parse(localStorage.getItem("eps.sim.v1") || "null"); if (SF && SF.next && SF.next.app === APP && SF.next.act === "lesson") { SF.next = null; localStorage.setItem("eps.sim.v1", JSON.stringify(SF)); setTimeout(simulate, 1500); } } catch (e) {}
    setInterval(function () { try { tickStudent(); } catch (e) { console.warn(e); } }, 1000);
    setInterval(function () { if (OV && OV.style.display !== "none" && TAB === "live") { var tl = OV.querySelector("[data-tleft]"), v = live(LIVECLS); if (tl && v && v.tim) { var tn = v.tim.pz || Date.now(), rq2 = rotNow(v.tim, tn); tl.textContent = (v.tim.pz ? "⏸ En pause (Regardez-moi) · " : "") + (v.tim.end > tn ? (rq2 ? "🔁 Rotation " + rq2.k + "/" + v.tim.rot.n + " · reste " + mmss(rq2.left) : "Reste " + mmss(v.tim.end - tn)) + (v.tim.lab ? " · " + v.tim.lab : "") : "⏰ Temps écoulé"); } } }, 1000);
  }
  boot();
  setTimeout(function () { try { seedApp(); } catch (e) {} try { seedTrames(); } catch (e) {} }, 2500);
  /* ================= 📅 Leçons du jour (onglet Évaluer de l'espace enseignant, demande du 27/11/2026) =================
     Les évaluations de leçon (📊 Évaluer la leçon : participation, sérieux, thème) et les résultats des situations notés par les élèves se
     retrouvent ICI, leçon par leçon, en CONSULTATION : rien ne se modifie d'un appui. Pour modifier toute l'évaluation d'un jour : double appui
     sur sa date (un seul accès pour la leçon, pas un bouton par ligne ; un appui simple rappelle le geste). La saisie reste celle de
     📊 Évaluer la leçon, ouverte sur ce jour. Note et degré du jour : même calcul que 📜 CCF → « 📅 Note de leçon » (note_jour_sit, note_seuils).
     📤 Exporter : fenêtre commune EPSR.pronote (copie d'une colonne, de tout, fichier .csv). */
  var EJ = { cls: "", shut: {}, tap: { d: "", t: 0, tm: 0 } };
  function ejData(cls) { var D = {};
    all(KE).filter(function (o) { return same(o.cls, cls) && o.day && o.el && typeof o.el === "object"; }).forEach(function (o) { (D[o.day] = D[o.day] || { res: {} }).le = o; });
    all(KS).filter(function (o) { return same(o.cls, cls) && o.day && o.ek; }).forEach(function (o) { var s = 0, n = 0, ok = 0; Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; var v = o.r[q]; if (v === 0 || v === 1 || v === 2) { s += v; n += 2; if (v === 2) ok++; } }); if (n) { var X = (D[o.day] = D[o.day] || { res: {} }); X.res[o.ek] = { t: s / n, ok: ok, n: n / 2 }; (X.raw = X.raw || {})[o.ek] = o.r; } if (o.x && Object.keys(o.x).length) { var X2 = (D[o.day] = D[o.day] || { res: {} }); (X2.xs = X2.xs || {})[o.ek] = o.x; } });
    return D; }
  function ejCell(d, k) { var x = d.le && d.le.el && d.le.el[k], V = x ? ["p", "s", "t"].map(function (f) { return x[f]; }).filter(function (v) { return v != null && isFinite(+v); }).map(Number) : [], le = V.length ? V.reduce(function (a, b) { return a + b; }, 0) / (3 * V.length) : null, r = d.res[k] || null, t = r ? r.t : null;
    var a = Math.max(0, Math.min(100, noteCfg().jourSit)) / 100, sc = t != null && le != null ? a * t + (1 - a) * le : t != null ? t : le;
    return { x: x || {}, r: r, sc: sc, deg: sc == null ? null : degOf(sc), note: sc == null ? null : Math.round(sc * 80) / 4 }; }
  function ejFr(d, long) { return new Date(d + "T12:00").toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "2-digit", month: "2-digit" }); }
  function ejEdit(cls, day, redraw) { LIVECLS = cls; LEC_DAY = day; ONCLOSE = function () { LEC_DAY = null; redraw(); }; open("eval"); }
  function ejExport(cls) { if (!(window.EPSR && EPSR.pronote)) { alert("Export indisponible : recharge la page."); return; }
    var D = ejData(cls), DS = Object.keys(D).sort(), R = roster(cls);
    var rows = R.map(function (n) { var k = ekey(n), C = DS.map(function (d) { return ejCell(D[d], k); }), ok = C.filter(function (c) { return c.sc != null; }), sp = String(n).split(" "), ini = /^[A-ZÀ-Ý' -]+$/, nom = sp.filter(function (w) { return ini.test(w) && w.length > 1; }).join(" "), pre = sp.filter(function (w) { return !(ini.test(w) && w.length > 1); }).join(" ");
      return { nom: nom || n, prenom: nom ? pre : "", st: "", v: C.map(function (c) { return c.sc == null ? null : Math.round(c.sc * leSur() * 4) / 4; }).concat([ok.length ? Math.round(ok.reduce(function (a, c) { return a + c.sc; }, 0) / ok.length * leSur() * 4) / 4 : null]) }; });
    EPSR.pronote({ app: NOM, classe: cls, titre: NOM + " · leçons du jour", color: COL, cols: DS.map(function (d) { return { t: "Leçon du " + ejFr(d) + " /" + leSur() }; }).concat([{ t: "Moyenne des leçons /" + leSur() }]), rows: rows }); }
  function evalJour(el, o) { css(); o = o || {};
    var C = classes(); if (o.cls && C.some(function (c) { return same(c, o.cls); })) EJ.cls = o.cls; if (!EJ.cls || !C.some(function (c) { return same(c, EJ.cls); })) { var c0 = cur(); EJ.cls = (c0 && C.filter(function (c) { return same(c, c0.nom); })[0]) || C[0] || ""; }
    var cls = EJ.cls, redraw = function () { if (el.isConnected) evalJour(el, {}); };
    if (!cls) { el.innerHTML = '<h2>📅 Leçons du jour</h2><p class="mut">Aucune classe pour cette activité : importe une liste d\'élèves dans ⚙ Réglages.</p>'; return; }
    var D = ejData(cls), DS = Object.keys(D).sort().reverse(), R = roster(cls), CR = lecCrit(), go1 = o.day && D[o.day] ? o.day : "";
    if (go1) DS.forEach(function (d) { EJ.shut[cls + "|" + d] = d !== go1; }); /* arrivée depuis le carnet de notes : cette leçon dépliée, les autres repliées */
    var DEG = ["#fbe3e3", "#fdf0d9", "#e1f0f9", "#def1e5"], tj = today(), fait = !!(D[tj] && D[tj].le && Object.keys(D[tj].le.el || {}).length);
    var pill = function (z) { var dg = leDeg(z); return dg == null ? '<span class="lc-mut" style="margin:0">—</span>' : '<span style="display:inline-block;border-radius:8px;padding:2px 8px;font:700 12.5px system-ui;color:#fff;background:' + LEV_C[dg] + '">D' + (dg + 1) + " · " + f10(le10(z)) + "</span>"; };
    var h = '<div class="lc-row" style="margin:0 0 4px"><h2 style="flex:1;margin:0">📅 Leçons du jour</h2>' + (C.length > 1 ? '<select class="lc-sel" data-ejc aria-label="Classe" style="min-height:44px">' + C.map(function (c) { return "<option" + (same(c, cls) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>" : '<b>' + esc(cls) + "</b>") +
      (fait ? "" : '<button type="button" class="lc-b p" data-ejnew>📊 Évaluer la leçon d\'aujourd\'hui</button>') + (DS.length ? '<button type="button" class="lc-b" data-ejx>📤 Exporter</button>' : "") + "</div>" +
      '<p class="mut">' + (DS.length ? "Consultation. Double appui sur une date pour modifier la leçon." : "Aucune leçon évaluée pour cette classe : évalue la leçon du jour, ou laisse les élèves noter leurs situations pendant 📡 Leçon en cours.") + "</p>";
    h += DS.map(function (d, i) { var x = D[d], l = x.le && x.le.lec && get(KL, x.le.lec), th = (x.le && x.le.theme) || "", shut = EJ.shut[cls + "|" + d] != null ? EJ.shut[cls + "|" + d] : i > 0, hasR = Object.keys(x.res).length > 0;
      var rows = R.map(function (n) { return { n: n, c: ejCell(x, ekey(n)) }; }), ok = rows.filter(function (r) { return r.c.sc != null; }), moy = ok.length ? ok.reduce(function (a, r) { return a + r.c.sc; }, 0) / ok.length : null;
      var top = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" data-ejd="' + d + '" title="Double appui pour modifier cette leçon" style="border:0;background:#F1EEE6;border-radius:10px;min-height:44px;padding:0 12px;font:800 16px system-ui;color:#14171C;cursor:pointer">' + esc(ejFr(d, true).replace(/^./, function (c) { return c.toUpperCase(); })) + "</button>" +
        '<span style="flex:1;min-width:120px;font-weight:700">' + esc(l ? titreL(l) : "") + (th ? ' <span class="lc-mut" style="margin:0;font-weight:500">' + (l ? "· " : "") + esc(th) + "</span>" : "") + "</span>" +
        '<span class="lc-mut" style="margin:0">' + ok.length + " / " + R.length + " élèves</span>" + (!shut && ejRem(x, R).length ? '<button type="button" class="lc-b s" data-ejrem="' + d + '" title="Situations ❌ / 🟠 de cette leçon à proposer en autonomie">🎯 Remédiation</button>' : "") + (moy != null ? '<span class="lc-tag" style="background:' + DEG[degOf(moy)] + ';margin:0">D' + (degOf(moy) + 1) + '</span><b>' + f10(Math.round(moy * leSur() * 4) / 4) + ' / ' + leSur() + '</b>' : "") +
        '<button type="button" class="lc-b s" data-ejf="' + d + '" aria-expanded="' + !shut + '" aria-label="' + (shut ? "Déplier" : "Replier") + ' cette leçon" style="min-width:44px;min-height:44px">' + (shut ? "▸" : "▾") + "</button></div>";
      if (shut) return '<div class="lc-box">' + top + "</div>";
      var tab = '<div style="overflow:auto;margin-top:8px"><table class="lc-tab lc-ej"><tr><th>Élève</th>' + (x.le ? CR.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") : "") + (hasR ? "<th>Situations réussies</th>" : "") + "<th>Note /" + leSur() + "</th><th>Degré</th></tr>" +
        rows.map(function (r) { var c = r.c, ab = isAbs(cls, r.n, d);
          if (c.sc == null) return '<tr style="color:#6A6F78"><td>' + (ab ? "<s>" + esc(r.n) + "</s>" : esc(r.n)) + '</td><td colspan="' + ((x.le ? 3 : 0) + (hasR ? 1 : 0) + 2) + '">' + (ab ? "Absent(e) à l'appel" : "Pas évalué(e)") + "</td></tr>";
          return '<tr><td data-r="n"><b>' + esc(r.n) + "</b></td>" + (x.le ? ["p", "s", "t"].map(function (q, qi) { return '<td data-l="' + esc(CR[qi] || "") + '">' + pill(c.x[q]) + "</td>"; }).join("") : "") + (hasR ? '<td data-l="Situations réussies">' + (c.r ? "✅ " + c.r.ok + " / " + c.r.n + ' <span class="lc-mut" style="margin:0">· ' + Math.round(c.r.t * 100) + " %</span>" : '<span class="lc-mut" style="margin:0">—</span>') +
              /* ce que l'élève a renseigné dans chaque situation (Escalade : mur · difficulté · dégaine) */
              (function () { var xs = x.xs && x.xs[ekey(r.n)]; if (!xs) return ""; return Object.keys(xs).sort().map(function (sk) { var v = xs[sk], t = Object.keys(v).map(function (f) { return v[f]; }).join(" · "); return t ? '<div class="lc-mut" style="margin:2px 0 0;font-size:13px">S' + ((+(/:s(\d+)$/.exec(sk) || [0, 0])[1]) + 1) + " : " + esc(t) + "</div>" : ""; }).join(""); })() + "</td>" : "") +
            '<td data-r="note"><b>' + f10(Math.round(c.sc * leSur() * 4) / 4) + ' / ' + leSur() + '</b></td><td data-r="deg"><span class="lc-tag" style="background:' + DEG[c.deg] + ';margin:0">D' + (c.deg + 1) + "</span></td></tr>"; }).join("") + "</table></div>";
      return '<div class="lc-box">' + top + (R.length ? tab : '<p class="lc-mut">Aucune liste d\'élèves pour cette classe.</p>') + "</div>"; }).join("");
    el.innerHTML = h;
    var q = function (x) { return el.querySelector(x); }, qa = function (x) { return [].slice.call(el.querySelectorAll(x)); };
    if (go1) setTimeout(function () { var b = el.querySelector('[data-ejd="' + go1 + '"]'); if (b) { try { b.scrollIntoView({ block: "center" }); } catch (e) {} b.style.outline = "3px solid #E65100"; setTimeout(function () { b.style.outline = ""; }, 2500); } }, 60);
    if (q("[data-ejc]")) q("[data-ejc]").onchange = function () { EJ.cls = this.value; redraw(); };
    if (q("[data-ejnew]")) q("[data-ejnew]").onclick = function () { ejEdit(cls, tj, redraw); };
    if (q("[data-ejx]")) q("[data-ejx]").onclick = function () { ejExport(cls); };
    qa("[data-ejrem]").forEach(function (b) { b.onclick = function () { ejRemOpen(cls, b.dataset.ejrem, D[b.dataset.ejrem], R); }; });
    qa("[data-ejf]").forEach(function (b) { b.onclick = function () { var k = cls + "|" + b.dataset.ejf; EJ.shut[k] = b.getAttribute("aria-expanded") === "true"; redraw(); }; });
    /* double appui sur la date = modifier toute la leçon (reconnu ici, car « dblclick » n'arrive pas sur toutes les tablettes) ; un appui seul rappelle le geste */
    qa("[data-ejd]").forEach(function (b) { b.onclick = function () { var T = EJ.tap, now = Date.now(), d = b.dataset.ejd; clearTimeout(T.tm);
      if (T.d === d && now - T.t < 450) { T.d = ""; ejEdit(cls, d, redraw); return; }
      T.d = d; T.t = now; T.tm = setTimeout(function () { T.d = ""; ejHint(b); }, 460); }; });
  }
  /* 🎯 remédiation en autonomie : proposée depuis les leçons du jour (situations ❌ / 🟠), jamais depuis l'évaluation finale qui clôt la séquence (demande de l'enseignant, 27/11/2026) */
  function ejRem(x, R) { var out = []; if (!x || !x.raw) return out; var S = allSits(false).filter(function (o) { return !o.s.noauto && o.l.statut !== "brouillon"; }), byK = {}; S.forEach(function (o) { byK[o.k] = o; });
    R.forEach(function (n) { var r = x.raw[ekey(n)]; if (!r) return; var L = Object.keys(r).filter(function (q) { return !/@auto$/.test(q) && (r[q] === 0 || r[q] === 1) && byK[q]; }).map(function (q) { return { o: byK[q], v: r[q] }; }); if (L.length) out.push({ n: n, L: L }); }); return out; }
  function ejRemOpen(cls, day, x, R) { var rows = ejRem(x, R); if (!rows.length) return;
    var md = document.createElement("div"); md.className = "lc-modal"; md.style.zIndex = "2147483400";
    md.innerHTML = '<div><h2>🎯 Remédiation · ' + esc(ejFr(day, true)) + '</h2><p class="lc-mut">Situations notées ❌ ou 🟠 par l\'élève : un appui la lui propose (il la retrouve dans « 🎯 Travailler en autonomie »).</p>' +
      rows.map(function (r, i) { return '<div class="lc-box" style="margin:6px 0;padding:8px 10px"><b>' + esc(r.n) + "</b><br>" + r.L.map(function (z, j) { var ex = get(KRM, nn(cls) + "|" + ekey(r.n) + "|" + z.o.k);
        return '<span style="display:inline-flex;gap:6px;align-items:center;margin:4px 8px 0 0">' + RES_I[z.v] + " " + esc(z.o.s.t || "Situation " + (z.o.i + 1)) + (ex ? ' <span class="lc-mut" style="margin:0">· ' + REC_ST[ex.st || 0] + "</span>" : ' <button type="button" class="lc-b s" data-rp="' + i + ":" + j + '">🎯 Proposer</button>') + "</span>"; }).join("") + "</div>"; }).join("") +
      '<div class="lc-row"><button type="button" class="lc-b" data-x>✕ Fermer</button></div></div>';
    document.body.appendChild(md); md.onclick = function (e) { if (e.target === md) md.remove(); }; md.querySelector("[data-x]").onclick = function () { md.remove(); };
    md.querySelectorAll("[data-rp]").forEach(function (b) { b.onclick = function () { var p = b.dataset.rp.split(":"), r = rows[+p[0]], z = r.L[+p[1]]; recAdd(cls, r.n, z.o, "", "Leçon du " + ejFr(day) + " : " + RES_L[z.v]); b.outerHTML = '<span class="lc-mut" style="margin:0">· proposée ✓</span>'; }; }); }
  function ejHint(b) { var old = document.getElementById("lc-ejh"); if (old) old.remove(); if (!b.isConnected) return; var t = document.createElement("div"); t.id = "lc-ejh"; t.setAttribute("role", "status"); t.textContent = "Double appui pour modifier";
    var r = b.getBoundingClientRect(); t.style.cssText = "position:fixed;z-index:2147483000;left:" + Math.max(8, Math.round(r.left)) + "px;top:" + Math.round(r.bottom + 6) + "px;background:#14171C;color:#fff;border-radius:10px;padding:8px 12px;font:700 14px system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25)"; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800); }
  /* 👆 Appui long sur un élève (06/12/2026, demande de l'enseignant : « un petit menu rapide sans aller chercher l'élève dans un autre onglet ») :
     en mode enseignant, dans toute l'appli (terrains, équipes, groupes, listes, pilotage…), un appui de 0,6 s sur un nom d'élève de la classe en cours
     ouvre une petite fenêtre : ⚡ Repère rapide (icoPop), 📝 Observation (eps-obs.js, rangée pour l'élève ce jour-là), 👤 Fiche de l'élève (🏫 Ma classe).
     L'élève est reconnu dans le texte du bloc touché (nom entier, ou prénom porté par un seul élève) ; rien ne se passe si le bloc nomme plusieurs élèves.
     Le simple appui garde son effet habituel. Jamais côté élève ni dans la vue élève ; jamais sur un champ de saisie. */
  (function () { if (VUE) return; var T0 = 0, TM = 0, X = 0, Y = 0, TG = null, SW = 0;
    function lpCls() { var c = cur(); if (c && c.nom) return c.nom; try { var v = all(KV).filter(function (x) { return x.on; })[0]; if (v) return v.cls; } catch (e) {} return LIVECLS || ""; }
    function who(el, cls) { var R = roster(cls); if (!R.length) return null; var nz = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }, pre = {};
      R.forEach(function (n) { var p = nz(String(n).split(" ")[0]); pre[p] = (pre[p] || 0) + 1; });
      for (var i = 0, e = el; e && e !== document.body && i < 6; i++, e = e.parentElement) { var t = nz(e.innerText || e.textContent || ""); if (!t.trim()) continue; if (t.length > 600) break;
        var hit = R.filter(function (n) { var f = nz(n), p = f.split(" ")[0], w = f.split(" "); if (t.indexOf(f) >= 0) return true; var rev = w.slice(1).join(" ") + " " + p; if (w.length > 1 && t.indexOf(rev) >= 0) return true;
          if (pre[p] === 1 && new RegExp("(^|[^a-z])" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)").test(t)) return true;
          return w.length > 1 && t.indexOf(p + " " + w[1].charAt(0) + ".") >= 0; });
        if (hit.length === 1) return hit[0]; if (hit.length > 1) return null; }
      return null; }
    function menu(n, cls) { var old = document.getElementById("lc-lp"); if (old) old.remove(); var m = document.createElement("div"); m.id = "lc-lp"; m.setAttribute("role", "dialog");
      m.style.cssText = "position:fixed;inset:0;z-index:2147483300;background:rgba(20,23,28,.45);display:flex;align-items:center;justify-content:center;padding:14px";
      var bt = "display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:0 16px;border:1.5px solid #E6E1D6;background:#fff;font:800 17px system-ui,sans-serif;text-align:left;cursor:pointer;margin-top:-1.5px;color:#14171C";
      m.innerHTML = '<div style="background:#fff;border-radius:6px;max-width:380px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.3);overflow:hidden"><div style="background:#14171C;color:#fff;padding:12px 16px;box-shadow:inset 0 -4px 0 ' + COL + '"><b style="font-size:18px">👤 ' + esc(n) + '</b><div style="color:#A9AEB8;font-size:13px">' + esc(cls) + " · " + esc(NOM) + '</div></div><div style="padding:12px">' +
        '<button type="button" data-lp="ico" style="' + bt + ';border-radius:4px 4px 0 0">⚡ Repère rapide</button><button type="button" data-lp="obs" style="' + bt + '">📝 Observation</button><button type="button" data-lp="fiche" style="' + bt + ';border-radius:0 0 4px 4px">👤 Fiche de l\'élève</button>' +
        '<button type="button" data-lp="x" style="margin-top:10px;width:100%;min-height:46px;border:0;background:#F5F3EE;border-radius:4px;font:700 15px system-ui;cursor:pointer">✕ Fermer</button></div></div>';
      m.addEventListener("click", function (e) { if (e.target === m) m.remove(); var b = e.target.closest("[data-lp]"); if (!b) return; var k = b.getAttribute("data-lp"); m.remove();
        if (k === "ico") icoPop(cls, n);
        else if (k === "fiche") clOpen({ cls: cls, tab: "el", sel: ekey(n) });
        else if (k === "obs") { var save = function (t) { t = String(t || "").trim(); if (!t) return; try { if (window.EPSOB && EPSOB.add) { EPSOB.add(cls, n, t); if (window.EPSD && EPSD.undo) EPSD.undo("📝 Observation rangée pour " + n, function () {}); return; } } catch (er) {} alert("Observation impossible pour l'instant (mode enseignant à rouvrir)."); };
          if (window.EPSDLG) EPSDLG.open({ titre: "📝 Observation · " + n, champ: { val: "", multi: true }, oui: "Enregistrer", non: "Annuler" }, save); else save(prompt("Observation pour " + n + " :", "")); } });
      document.body.appendChild(m); }
    function cancel() { clearTimeout(TM); TM = 0; TG = null; }
    document.addEventListener("pointerdown", function (e) { cancel(); if (e.button > 0 || !isT()) return; var t = e.target; if (!t || !t.closest || t.closest("input,textarea,select,[contenteditable],#lc-lp,#lc-ico,.epp,#eps-dlg,[data-eps-nolp]")) return;
      X = e.clientX; Y = e.clientY; TG = t; T0 = Date.now();
      TM = setTimeout(function () { TM = 0; var cls = lpCls(); if (!cls || !TG || !TG.isConnected) return; var n = who(TG, cls); if (!n) return; SW = Date.now(); try { if (navigator.vibrate) navigator.vibrate(25); } catch (x) {} menu(n, cls); }, 600); }, true);
    document.addEventListener("pointermove", function (e) { if (TM && (Math.abs(e.clientX - X) > 10 || Math.abs(e.clientY - Y) > 10)) cancel(); }, true);
    ["pointerup", "pointercancel", "scroll"].forEach(function (k) { document.addEventListener(k, function () { if (TM) cancel(); }, true); });
    /* l'appui long qui a ouvert le menu ne déclenche pas en plus l'appui simple du bouton touché */
    document.addEventListener("click", function (e) { if (SW && Date.now() - SW < 900 && !(e.target.closest && e.target.closest("#lc-lp"))) { e.preventDefault(); e.stopPropagation(); SW = 0; } }, true);
  })();
  window.EPSLC = {
    /* 🧹 fin de leçon depuis « Rangement du matériel » (07/12/2026, maquette validée) : qui range quoi (envoyé ou proposé) et envoi aux tablettes */
    grpWatch: function (o) { grpWatch(o); }, grpPend: function (cls) { return grpPend(cls); },
    rg: { on: function () { try { return all(KV).filter(function (v) { return v && v.on; }).map(function (v) { return v.cls; }); } catch (e) { return []; } }, rows: function (cls) { try { var v = live(cls); if (!v) return null; var G = (v.grp && v.grp.g) || [], IT = rgItems(), it = v.rg ? v.rg.it || {} : rgPropC(cls, v), GV = v.rg ? gvAll(cls).filter(function (x) { return x.k === "rg" && x.at0 === v.rg.at; }) : [];
        return { sent: !!v.rg, rows: IT.map(function (n, k) { return { item: n, grp: (it[k] || []).map(function (i) { return { nom: gNom(v, i), noms: (G[i] || []).filter(function (e) { return !isAbs(cls, e); }), ok: GV.some(function (x) { return x.gi === i; }) }; }) }; }) }; } catch (e) { return null; } },
      send: function (cls) { try { var v = live(cls); if (!v || v.rg || !((v.grp && v.grp.g) || []).length) return false; RGC = { cls: cls, it: rgPropC(cls, v), prop: true }; return rgSendC(cls); } catch (e) { return false; } } },
    /* toutes les situations des fiches (🏦 banque et « Mes situations » d'abord, brouillons de la banque compris) : pour les écrans qui envoient
       une situation en direct (Volley 📡 Suivi, 04/12/2026 : l'enseignant ne retrouvait pas ses situations de la banque) */
    /* 🖼 schéma d'une situation : id d'image (eps.lcimg, synchronisé), adresse data: ou http ; sitImg(clé « fiche:sN » de sitsAll) */
    imgSrc: function (v) { return imgSrcOf(v); },
    sitImg: function (k) { try { var m = String(k || "").match(/^(.*):s(\d+)$/), l = m && get(KL, m[1]), x = l && l.sits && l.sits[+m[2]]; return x ? imgSrcOf(x.img) : ""; } catch (e) { return ""; } },
    sitsAll: function () { try { return allSits(false, true).map(function (o) { var l = o.l, b = sitDraftOk(l); return { t: String(o.s.t || "Situation " + (o.i + 1)), cons: String(o.s.cons || ""), crQ: String(o.s.crQ || ""), crR: String(o.s.crR || ""), org: String(o.s.org || ""), secu: String(o.s.secu || ""), simp: String(o.s.simp || ""), comp: String(o.s.comp || ""), bq: b ? 1 : 0, img: o.s.img ? 1 : 0, lec: b ? "" : titreL(l), seq: String(l.seq || ""), br: l.statut === "brouillon" ? 1 : 0, th: String(o.s.th || ""), k: o.k }; }).sort(function (x, y) { return y.bq - x.bq; }); } catch (e) { return []; } },
    /* 📅 leçons du jour préparées (04/12/2026) : prepare(classe) ouvre la fenêtre, lancer(classe) celle du lancement, lecons(classe) les leçons à venir */
    jour: { prepare: function (cls, j) { jEditor(cls, j || null, {}); }, lancer: function (cls) { jEditor(cls, null, { launch: 1 }); }, lecons: function (cls) { return jRows(cls).map(function (r) { return { id: r.id, d: r.d, h: r.h, mode: r.mode, label: jLabel(r), ns: !!r.ns }; }); } },
    /* ce que la leçon lancée demande aux élèves (applis à écran propre : Volley, tablette du coach) ; null si rien de lancé (ou sans tablettes) */
    liveLec: function (cls) { try { var v = cls && live(cls); if (!v || !v.on || v.ns || !(v.st > Date.now() - 4 * 3600e3)) return null; var l = lecOf(v); if (l && l.statut === "brouillon") l = null;
      return { id: l ? l.id : "", fiche: v.lec && get(KL, v.lec) ? v.lec : "", mode: v.mode || (v.lec ? "fiche" : l ? "libre" : ""), titre: l ? (l.quick ? l.titre : titreL(l)) : "", but: l ? String(l.objM || l.but || "") : "",
        sits: ((l && l.sits) || []).filter(function (s) { return s && (s.t || s.cons); }).map(function (s) { return { t: s.t || "", cons: s.cons || "", crQ: s.crQ || "", crR: s.crR || "", org: s.org || "", secu: s.secu || "", simp: s.simp || "", comp: s.comp || "", img: imgSrcOf(s.img) }; }), ech: (l && l.ech) || "", rem: (l && l.rem) || "", remCr: (l && l.remCr) || "", match: v.match || null, part: v.part || "" }; } catch (e) { return null; } },
    /* 📱 n° du groupe auquel cette tablette est attribuée pour la leçon en cours de la classe (-1 sinon) : sert au bouton ✅ « On a fini » */
    tabGroup: function (cls) { return myGi(cls); },
    /* 📄 fiche programmée pour une classe un jour donné (29/11/2026 : l'écran « Leçon du jour » d'Escalade montre et règle la fiche et l'heure) */
    progFor: function (cls, day) { var r = null; lecons().forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (same(p.c, cls) && dayOf(p.at) === day) r = { id: l.id, titre: titreL(l), at: p.at }; }); }); return r; },
    progFiches: function (cls) { return lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, cls); }).map(function (l) { return { id: l.id, titre: (l.seq ? l.seq + " · " : "") + titreL(l) }; }); },
    progSet: function (cls, day, id, at) { lecons().forEach(function (l) { var P = (l.prog || []).filter(function (p) { return !(same(p.c, cls) && dayOf(p.at) === day); }); if (l.id === id) P.push({ c: cls, at: at }); if (P.length !== (l.prog || []).length || l.id === id) { l.prog = P; put(KL, l); } }); },
    /* onglet Évaluer (eps-shell.js) : 📅 Leçons du jour, et les actions de « 📤 Bilan et export » (génération du bilan et de l'appréciation : 🏫 Ma classe → 📝 Bilans & avis) */
    evalJour: function (el, o) { evalJour(el, o); },
    evalBilActions: function () { return [{ ico: "📝", label: "Bilans des élèves", sub: "Bilan des leçons (résultats, progrès) ou bilan d'évaluation (positionnement, auto-positionnement) : toute la classe ou élève par élève", main: 1, go: function () { clOpen({ tab: "bil", cls: (cur() && cur().nom) || undefined }); } }, { ico: "🏁", label: "Bilan de séquence", sub: "Résultats des situations, leçon par leçon", main: 1, go: function () { open("bil"); } }]; },
    seedApp: seedApp,
    fiche: function (id) { return get(KL, id); }, ordre: function (ids) { return ficheOrdre(ids); }, perso: function () { return perso(); }, persoSet: function (on) { persoSet(on); },
    /* résultat d'une situation de fiche noté par l'appli elle-même (Escalade, 29/11/2026 : saisie par groupe « qui grimpe, corde, couleur, dégaine ») */
    sitRes: function (cls, nom, sk, v, x) { if (!cls || !nom || !sk) return; resSet(cls, nom, sk, v == null ? null : +v); if (x) Object.keys(x).forEach(function (f) { xSet(cls, nom, sk, f, x[f]); }); try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} },
    /* leçon commune lancée pour cette classe (📡 Leçon en cours) : les écrans « pas encore de leçon » des applis renvoient vers elle au lieu de se contredire */
    sitNom: function (k) { try { var o = allSits(false).filter(function (x) { return x.k === k; })[0]; return o ? String(o.s.titre || "") : ""; } catch (e) { return ""; } }, /* titre d'une situation d'après sa clé « leçon:sN » */
    sitsFor: function (cr) { try { return sitsForCrit(cr).map(function (o) { return o.k; }); } catch (e) { return []; } }, /* situations liées à un critère (eps-eval.js : proposition par critère) */
    liveFor: function (cls) { try { var v = cls && live(cls);
      /* 29/11/2026 (bug signalé en Escalade : « 📅 Ma leçon » ouvrait « La leçon a commencé… » sans leçon programmée) : une leçon lancée il y a
         plus de 4 h (oubliée, jamais arrêtée) ou sans fiche lisible (pas de fiche, fiche effacée ou en brouillon) ne compte pas : l'appli garde
         alors son propre écran (Escalade : « Pas encore de leçon aujourd'hui »), comme l'affichage automatique des tablettes (tickStudent) */
      if (v && v.on) { var lf = lecOf(v); if (!(v.st > Date.now() - 4 * 3600e3) || !lf || lf.statut === "brouillon" || v.ns) v = null; }
      /* pas de leçon lancée : la leçon programmée qui a commencé depuis moins de 2 h (« 📅 Leçon du jour » de l'élève) compte aussi */
      if (!v || !v.on) { var now = Date.now(), pp = null; lecons().forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (same(p.c, cls) && p.at <= now && p.at > now - 2 * 3600e3 && (!pp || p.at > pp.at)) pp = { at: p.at, l: l }; }); });
        if (!pp || (same(cls, "DÉMO (fictive)") && !VUE && !window.EPS_SIM)) return null; var l0 = pp.l; return { titre: titreL(l0), sits: Array.isArray(l0.sits) ? l0.sits.length : 0, prog: 1, open: function () { showStudent(l0, null); } }; } var l = v.lec ? get(KL, v.lec) : null; return { titre: l ? titreL(l) : "Leçon du jour", sits: l && Array.isArray(l.sits) ? l.sits.length : 0, open: function () { showStudent(l, v); } }; } catch (e) { return null; } },
    open: open, close: close, app: APP, code: CODE, repartition: repOpen, remediation: blOpen, carnet: carnetOpen, carnetHtml: carnetHtml, blocages: blList, nextProg: function (c) { var p = nextProg(c); return p ? { at: p.at, titre: titreL(p.l), id: p.l.id } : null; }, count: function (c) { return lecons().filter(function (l) { return l.statut !== "brouillon" && forCls(l, c); }).length; },
    /* ord : place dans l'onglet Séquence (0 préparer, 1 actions propres de l'appli, 2 faire la leçon, 3 simuler) */
    /* un seul écran de suivi par activité (demande de l'enseignant) : l'appli qui a le sien (window.epsCtlOwn = {open(classe)}) le garde */
    /* l'écran commun lui-même (applis sans écran de suivi propre, tests, captures du guide) */
    pilotage: function (o) { ctlOpen(o); },
    /* ⚡ repères rapides sans passer par le pilotage commun (applis qui ont leur écran de suivi) : choix de l'élève, puis la palette */
    reperes: function (o) { css(); var cls = (o && o.cls) || (cur() && cur().nom) || edtClass() || classes()[0] || "", R = roster(cls).filter(function (n) { return !isAbs(cls, n); }), old = document.getElementById("lc-rep"); if (old) old.remove();
      var m = document.createElement("div"); m.id = "lc-rep"; m.style.cssText = "position:fixed;inset:0;z-index:2147483150;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
      m.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Repères rapides" style="background:#fff;border-radius:16px;padding:16px 18px;max-width:640px;width:100%;max-height:90vh;overflow:auto"><h2 style="margin:0 0 4px;font:800 20px system-ui">⚡ Repères rapides · ' + esc(cls) + '</h2><p class="lc-mut" style="margin:0 0 10px">Touche un élève.</p><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">' + (R.map(function (n, i) { var ic = icoOf(cls, n, today()); return '<button type="button" data-r="' + i + '" style="min-height:48px;border-radius:12px;border:1.5px solid #E6E1D6;background:#FBFAF7;font:700 15px system-ui;padding:4px 8px;text-align:left">' + esc(n) + (ic.length ? " " + ic.map(function (x) { return esc(icoEmo(x.i)); }).join("") : "") + "</button>"; }).join("") || '<p class="lc-mut">Pas de liste d\'élèves pour cette classe.</p>') + '</div><div class="lc-row" style="margin-top:14px"><span style="flex:1"></span><button type="button" class="lc-b p" data-x>✕ Fermer</button></div></div>';
      m.querySelector("[data-x]").onclick = function () { m.remove(); }; m.addEventListener("click", function (e) { if (e.target === m) m.remove(); });
      m.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { var n = R[+b.dataset.r]; m.remove(); icoPop(cls, n, function () { EPSLC.reperes({ cls: cls }); }); }; }); document.body.appendChild(m); },
    /* 🎛 Commandes de « 📡 Leçon en cours » pour l'écran de suivi d'une appli (demande de l'enseignant, 27/11/2026, Relais : tout piloter depuis
       un seul onglet, sans aller-retour). state(classe) → {on, since, titre, part, tim, parts[[id, libellé]], fiches[{id, t}], msgs[]} ;
       start / stop / part / timer / timerStop / msg : les mêmes effets que les boutons de 📡 Leçon en cours (mêmes données, rien en double). */
    ctl: { state: function (cls) { var v = live(cls), on = !!(v && v.on), l = on ? lecOf(v) : null;
        return { on: on, end: on && v.st ? +v.st + Math.max(20, Math.min(240, +phP("lecon_duree", "Durée d'une leçon (minutes) : « fin dans … min » dans la barre du haut", "number", 110) || 110)) * 60000 : 0, ns: !!(on && v.ns), stopped: stoppedAt(v) ? v.stopAt : 0, since: on ? v.st : 0, titre: l ? titreL(l) : "", part: on ? v.part || "" : "", tim: on && v.tim && v.tim.end > Date.now() ? v.tim : null,
          parts: [["ech", "🔥 Échauffement"]].concat(((l && l.sits) || [{}, {}]).map(function (s, i) { return ["s" + i, "🏃 Situation " + (i + 1)]; })).concat([["rem", "🏆 Remise en action"], ["bilan", "💬 Bilan"]]),
          fiches: lecons().filter(function (x) { return x.statut !== "brouillon" && forCls(x, cls); }).map(function (x) { return { id: x.id, t: (x.seq ? x.seq + " · " : "") + titreL(x) }; }), msgs: qmsgs() }; },
      start: function (cls, lec, opt) { startLive(cls, lec || "", opt); liveEvt(cls); }, stop: function (cls) { var v0 = live(cls); setTimeout(function () { try { recapOpen(cls, v0); } catch (e) {} }, 300); liveSet(cls, function (x) { x.on = 0; x.tim = null; x.stopAt = Date.now(); }); liveEvt(cls); },
      /* ↩ reprendre une leçon arrêtée par erreur (30/11/2026) : le jour même, tout est gardé (fiche, étape, groupes, rôles, messages) */
      tuto: function () { tutoGrp(true); }, obsxMe: function () { var m = null; try { all(KV).forEach(function (v) { if (v && v.on && v.obsx && v.gtab && typeof v.gtab[EPSD.devId()] === "number") { var gi = v.gtab[EPSD.devId()]; if (v.obsx.p[gi] != null) m = function () { obsxOpen(v, gi); }; } }); } catch (e) {} return m; },
      /* 🚦⏱📍🏁 (05/12/2026) : groupe de cette tablette, groupes de la classe, fin de leçon (eps-home) */
      grpMe: function () { if (isT()) return null; var b = null; try { all(KV).forEach(function (v) { if (v && v.on && v.grp && v.grp.g && v.gtab && typeof v.gtab[EPSD.devId()] === "number" && (!b || (v.u || 0) > (b.u || 0))) b = v; }); } catch (e) {} if (!b) return null; var gi = b.gtab[EPSD.devId()]; return b.grp.g[gi] ? { cls: b.cls, g: "g" + gi, nom: gNom(b, gi), ter: (b.grp.ter && b.grp.ter[gi]) || null } : null; },
      grpAll: function (cls) { var v = live(cls); return v && v.grp && v.grp.g ? v.grp.g.map(function (_, i) { return { g: "g" + i, nom: gNom(v, i), ter: (v.grp.ter && v.grp.ter[i]) || null }; }) : []; },
      endMe: function () { var b = null, id = ""; try { id = EPSD.devId(); all(KV).forEach(function (v) { if (v && !v.on && v.stopAt && Date.now() - v.stopAt < 45 * 6e4 && v.gtab && typeof v.gtab[id] === "number" && (!b || v.stopAt > b.stopAt)) b = v; }); } catch (e) {} if (!b) return null;
        var gi = b.gtab[id], IT = rgItems(), T = b.rg ? Object.keys(b.rg.it || {}).filter(function (k) { return (b.rg.it[k] || []).indexOf(gi) >= 0; }).map(function (k) { return IT[k] || "Matériel"; }) : []; return { cls: b.cls, at: b.stopAt, g: "g" + gi, nom: b.grp && b.grp.g && b.grp.g[gi] ? gNom(b, gi) : "", tasks: T }; },
      stopOf: function (cls) { var v = live(cls); return v ? { on: !!v.on, stopAt: v.stopAt || 0, at: v.st || 0 } : null; }, diagAsk: function (c, g, cb) { diagUI(c, g, cb); }, diagPbs: function () { return diagPbs(); },
      mine: function () { var b = null; try { all(KV).forEach(function (v) { if (v && (v.on || (v.stopAt && Date.now() - v.stopAt < 3 * 36e5)) && (!b || (v.u || 0) > (b.u || 0))) b = v; }); } catch (e) {} return b; },
      resume: function (cls) { resumeLive(cls); }, stopped: function (cls) { var v = live(cls); return stoppedAt(v) ? v.stopAt : 0; },
      part: function (cls, p) { liveSet(cls, function (x) { x.part = x.part === p ? "" : p; }); },
      /* ⏸ « Regardez-moi » (eps-home.js lookSet) : arrête / relance tous les minuteurs de leçon lancés de cette appli ; à la reprise, le temps de pause est rendu */
      recap: function (cls) { recapOpen(cls, live(cls)); },
      pauseAll: function (on) { var now = Date.now(); all(KV).forEach(function (v) { if (!v.on || !v.tim) return; if (on && !v.tim.pz) { v.tim.pz = now; put(KV, v, true); } else if (!on && v.tim.pz) { var d = now - v.tim.pz; if (v.tim.st) v.tim.st += d; v.tim.end += d; delete v.tim.pz; put(KV, v, true); } }); try { drawLive(); } catch (e) {} },
      timer: function (cls, min, lab) { liveSet(cls, function (x) { x.tim = { end: Date.now() + (+min) * 6e4, lab: lab || "" }; }); }, timerStop: function (cls) { liveSet(cls, function (x) { x.tim = null; }); },
      msg: function (cls, t) { var v = live(cls); if (v && v.on) sendMsg(cls, t); else if (window.EPSD && EPSD.signal) EPSD.signal(t); } },
    liveBar: function (cls) { var h = liveBar(cls), v = null; try { v = live(cls); } catch (e) {} if (v && v.on && window.EPSD && EPSD.sigStrip) try { h += (false ? '<button type="button" data-eps-dash="' + esc(cls) + '" style="display:block;width:100%;min-height:48px;margin:4px 0 0;border:0;border-radius:0;background:#1F5F8B;color:#fff;font:800 16px system-ui;cursor:pointer">📊 Tableau de bord de la leçon (plan, feux, temps, scores, 📣 appeler un groupe)</button>' : "") + EPSD.sigStrip(cls); } catch (e) {} return h; }, /* 🚦⏱ signaux et temps de pratique des groupes (05/12/2026) */ phases: { open: function (cls, k) { phOpen(cls, k); }, sources: function (cls) { return phSources(cls); }, sitOpen: function (cls, i) { phSitOpen(cls, i); } }, lancer: function (cls) { launchPop(cls); },
    controle: function (o) { if (window.epsCtlOwn && typeof window.epsCtlOwn.open === "function") { try { if (OV && OV.style.display !== "none") close(); } catch (e) {} /* 06/12/2026 : la 🗂 Séquence ouverte ne recouvre plus l'écran de suivi */ try { window.epsCtlOwn.open((o && o.cls) || ""); return; } catch (e) {} } ctlOpen(o); },
    /* onglet 📜 CCF de l'espace enseignant (eps-shell.js) : choix de la classe (terminales en premier), puis 🏫 Ma classe → 📜 CCF */
    ccfPanel: function (el) { css(); var C = classes().filter(function (c) { return !/fictive/i.test(c); }) /* classe DÉMO : seulement dans 👁 Vue élève */, T = C.filter(isTerm), O = C.filter(function (c) { return !isTerm(c); });
      var card = function (c) { return '<button type="button" class="lc-b' + (isTerm(c) ? " p" : "") + '" data-cc="' + esc(c) + '" style="min-height:56px;font-size:16px">' + (isTerm(c) ? "🎓 " : "") + esc(c) + "</button>"; };
      el.innerHTML = '<h2>📜 CCF et notes</h2><p class="mut">Note de leçon, note de séquence, protocole CCF et tes modalités d\'évaluation, avec le degré.</p>' +
        (T.length ? '<h3>Terminales</h3><div class="lc-row">' + T.map(card).join("") + "</div>" : '<p class="mut">Aucune classe de terminale (nom commençant par T) : choisis une autre classe ci-dessous.</p>') +
        (O.length ? '<h3>Autres classes</h3><div class="lc-row">' + O.map(card).join("") + "</div>" : "");
      el.querySelectorAll("[data-cc]").forEach(function (b) { b.onclick = function () { clOpen({ cls: b.dataset.cc, tab: "proto" }); }; }); },
    evalActions: function () { /* 📋 Pronote : pas dans l'appli CCF, qui a son propre export dans la notation de chaque activité */ return [{ ico: "🧪", label: "Modalités d'évaluation", sub: "Crée tes propres épreuves : critères, types, poids, note automatique", main: 1, ord: -1, go: function () { modOpen({}); } }, { ico: "👥", label: "Coévaluation", sub: "Ta grille pour qu'un élève observe un camarade : critères, ouverture, résultats", main: 1, ord: -0.5, go: function () { if (window.EPSE && EPSE.coeval) EPSE.coeval.edit({ app: CODE, nom: NOM, color: COL, cls: (cur() && cur().nom) || "" }); else alert("Coévaluation indisponible sur cet écran : recharge la page."); } }, { ico: "📲", label: "Auto-positionnement", sub: "Sans QR : dans l'espace EPS des élèves, sur les tablettes de la leçon, ou par lien", main: 1, ord: -0.45, go: function () { if (window.EPSE && EPSE.autopos) EPSE.autopos({ app: CODE, nom: NOM, color: COL, cls: (cur() && cur().nom) || "" }); else alert("Auto-positionnement indisponible sur cet écran : recharge la page."); } }, { ico: "📋", label: "Pronote", sub: "Toutes les notes de la classe, prêtes à coller dans Pronote : une colonne par évaluation", main: 1, ord: -0.4, go: function () { if (window.EPSE && EPSE.pronote) EPSE.pronote({ app: CODE, color: COL, cls: (cur() && cur().nom) || "" }); else alert("Export Pronote indisponible sur cet écran : recharge la page."); } }].filter(function (x) { return !(APP === "ccf" && (x.label === "Pronote" || x.label === "Auto-positionnement")); }); },
    modalites: function (o) { modOpen(o); },
    /* onglet Bilans des applis : les bilans et avis (séquence, trimestre, bulletin) se font au même endroit, 🏫 Ma classe ; l'onglet de l'appli garde ses chiffres propres */
    bilActions: function () { return [{ ico: "📝", label: "Bilans & avis de la classe", main: 1, ord: -1, go: function () { clOpen({ tab: "bil" }); } }, { ico: "🏁", label: "Bilan de séquence (situations)", main: 1, ord: -0.5, go: function () { open("bil"); } }]; },
    actions: function () { return [].concat(segs(), /^(vol|bad|bk)$/.test(CODE) ? [{ ico: "🏆", label: "Tournoi", sub: "Moteur commun : Volant d'or, montée-descente, poules, ronde suisse, défis", ord: 2.3, go: function () { var c = cur(); location.href = "../tournoi/?act=" + APP + "&back=1&new=1" + (c && c.nom ? "&cls=" + encodeURIComponent(c.nom) : ""); } }] : [], [{ ico: "📝", label: "Fiches de leçon", ord: 0, go: function () { open("lec"); } }, { ico: "✅", label: "Tout est prêt ?", ord: 0.5, go: function () { if (window.EPSD && EPSD.check) EPSD.check(); } }, { ico: "📅", label: "Leçon du jour", sub: "Fiche du jour, appel, groupes, rôles, matériel, puis ▶ Lancer", ord: 2, go: function () { /* 06/12/2026 : appel, groupes, rôles, rangement = 📡 Suivi (EPSLC.plus), jamais 📅 Leçon du jour (Relais) */ open("live"); } }, { ico: "🥋", label: "Validations", sub: "Apprentissages validés par élève (comme les ceintures d'Acrosport)", ord: 2.7, go: function () { clOpen({ tab: "val" }); } }, { ico: "🧭", label: "Pilotage de leçon", sub: "Appels, élèves en échec, classe en direct", main: 1, ord: 2.1, go: function () { ctlOpen({}); } }, { ico: "⚡", label: "Repères rapides", sub: "Tenue, entraide, initiative…", ord: 2.15, go: function () { EPSLC.reperes({}); } }, { ico: "📊", label: "Évaluer la leçon", ord: 2.2, go: function () { open("eval"); } }, { ico: "🏁", label: "Bilan de séquence", ord: 2.4, go: function () { open("bil"); } }, { ico: "📂", label: "Mes documents", sub: "Ta séquence, tes fiches : Claude s'en sert en priorité", ord: 2.45, go: function () { open("docs"); } }, { ico: "🧩", label: "Niveaux & groupes", sub: "Classement par niveau, affinités, groupes", ord: 2.6, go: function () { grOpen(null, "rang"); } }, { ico: "🗺", label: "Plan de terrain", sub: "Groupes du jour posés sur tes installations, envoyés aux tablettes", ord: 2.65, go: function () { terrOpen(); } }, { ico: "🏫", label: "Ma classe : vue d'ensemble", sub: "Leçons, élèves, bilans et avis", ord: 2.5, go: function () { clOpen({}); } }, { ico: "🧪", label: "Leçon simulée", ord: 3, go: simulate }, { ico: "🎯", label: "AFL", sub: "Attendus de fin de lycée, tes critères, ce qu'on attend de l'élève", ord: 2.62, go: function () { if (window.epsOwnAfl) return epsOwnAfl(); open("afl"); } }, { ico: "💡", label: "Idées", sub: "Indicateurs, rôles, remédiations, idées de l'activité", ord: 2.63, go: function () { if (window.epsOwnIdees) return epsOwnIdees(); open("idees"); } }, { ico: "📒", label: "Carnets d'entraînement", sub: "Parcours, réussites et remédiations de chaque élève", ord: 2.55, go: function () { carnetOpen({}); } }]).filter(function (a) { return window.epsCtlOwn ? a.label !== "Pilotage de leçon" : a.label !== "Repères rapides"; })
        /* l'écran de suivi de l'appli porte déjà les commandes de la leçon en cours (epsCtlOwn.ctl, Relais) : pas de « Leçon en cours » en double dans Séquence */
        /* 02/12/2026 (demande de l'enseignant : « Séquence pour construire, Leçon du jour pour la paramétrer, Suivi pour suivre et faire l'appel ») :
           une seule « Leçon du jour » (celle de l'appli si elle en a une : window.epsOwnJour ; le bouton « 🙋 Appel · groupes · messages » du 📡 Suivi
           ouvre alors la fenêtre commune) ; plus de « 🧭 Pilotage de leçon » en action : c'est l'onglet 📡 Suivi */
        .filter(function (a) { return !(a.label === "Leçon du jour" && window.epsOwnJour) && !(a.label === "Pilotage de leçon" && window.EPST); })
        /* 03/12/2026 : « 📋 Leçons » est un segment (les fiches, ou la page de l'appli qui les reprend : Volley, Badminton → window.epsOwnLecons) ;
           « Fiches de leçon » ne reste en action, rangée dans ⋯ Plus, que dans ces deux applis */
        .filter(function (a) { return a.label !== "Fiches de leçon" || window.epsOwnLecons; }).map(function (a) { return a.label === "Fiches de leçon" ? Object.assign({}, a, { label: "Fiches de leçon (toutes)" }) : a; }); },
    suivPanel: function () { return !!(PH && OV && OV.style.display !== "none" && OV.isConnected && TAB === "live"); }, suivTab: function (cls) { return suivK(cls); },
    segs: segs, ovTab: ovTab, echCommunHtml: echCommunHtml, echBind: echBind, groupesPanel: groupesPanel,
    /* « Plus » de l'écran de suivi d'une appli : ce que 📡 Leçon en cours a en plus (appel, matériel, groupes du jour, rôles, rangement), sans les commandes en double */
    plus: function (cls) { open("live", cls); LIVEMIN = true; drawLive(); },
    classe: function (o) { clOpen(o || {}); }, classData: function (c, P) { return classData(c, P); },
    banque: function (m) { bankOpen(m); }, autonomie: function () { autoOpen(); }, remCard: remCard, grids: grids, recAdd: recAdd, carte: carteHtml, sitNew: sitNew, sitManual: sitManual, refOpen: refOpen, print: function (id) { var l = get(KL, id); if (l) printOpen([l], titreL(l)); },
    biblio: function () { return [].concat( /* 📘 Fiches techniques : segment « 📘 Technique » de 📅 Séquence (03/12/2026), plus en double ici */[{ ico: "📊", label: "Observations des élèves (compteurs)", sub: "Fiches d'observation sur tablette : ce que les élèves ont compté, par élève observé", go: function () { onView(); } }, { ico: "🖨", label: "Fiches d'observation papier", sub: "Pour les jours sans tablette : fiches individuelles de l'activité, fiche de classe", go: function () { obsSheets(); } }, { ico: "🎭", label: "Fiches rôles", sub: "Mission, ce que je regarde, ce que je dis ; QR code vers une vidéo", go: function () { rolesSheets(); } }]).concat([{ ico: "🏦", label: "Banque & apprentissages", sub: "Leçons gardées, situations par apprentissage (smash, service…), propositions aux élèves", go: function () { bankOpen(); } }, { ico: "📂", label: "Mes documents", sub: "Ta séquence, tes fiches : Claude s'en sert en priorité pour tes leçons", go: function () { open("docs"); } }, { ico: "📝", label: "Mes fiches de leçon", sub: "Fiches de leçon, brouillons de Claude à valider, programmation", go: function () { open("lec"); } }]); },
    techSvg: techSvg, techOpen: techOpen, obsSheets: obsSheets, techAll: techAll, techFor: techFor, observer: function (o) { onOpen(o || {}); }, observations: function (c) { onView(c); }, fichesObs: function () { onEdit(); }, _obs: function () { return onFiches(); }, dossier: function (id) { var l = get(KL, id); if (l) packOpen(l); },
    _test: { showStudent: showStudent, whoSet: whoSet, oFiches: function () { return onFiches(); }, oBest: oBest, oLink: oLink, oCount: oCount, KON: KON, KS: KS, bilanData: bilanData, lecons: lecons, put: put, all: all, KL: KL, KV: KV, KD: KD, KR: KR, fromAI: fromAI, startLive: startLive, sendMsg: sendMsg, extract: extract, docsFor: docsFor }
  };
  /* 🎬 prévenir l'espace enseignant (eps-shell.js) tout de suite : sa barre d'actions se complète sans attendre sa minuterie (29/11/2026) */
  try { window.dispatchEvent(new Event("epslc-ready")); } catch (e) {}
})();
