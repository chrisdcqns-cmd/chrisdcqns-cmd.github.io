// Commun à toutes les applications EPS (et à la page d'accueil) :
//  - pas de glissé pour actualiser ;
//  - dispenses partagées (window.EPSD) : pastille « 🩹 dispensés » dans chaque application, gestion depuis la page d'accueil ;
//  - pavé de code enseignant window.epsPin({title,text,len,min,max,letters,check}) → Promise<code|null> (pas de clavier du système, rien d'affiché) ;
//  - bouton « Accueil », petit, en bas à gauche : un appui = accueil de l'application en cours (window.epsAppHome), maintenir 3 s = page commune (/), glisser = déplacer.
(function () {
  try {
    var st = document.createElement("style");
    st.textContent = "html,body{overscroll-behavior-y:contain!important}";
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  /* Pavé de code enseignant (commun aux applications EPS) : pas de clavier du système, aucun chiffre affiché (seulement des points), aucune touche mise en surbrillance. */
  function epsPin(o){return (window.epsPinCommon||window.epsPin)(o)}
  if (window.__epsHome) return;
  window.__epsHome = true;
  var BASE = "/eps-autonomie-numerique/"; /* adresse de la page d'accueil commune */
  /* écritures sans effet quand rien ne change (29/11/2026 : les boutons du bandeau étaient réécrits toutes les 2 s, ce qui relançait
     les observateurs de la page et donnait une impression de « chargement constant ») */
  function stT(e, v) { v = String(v); if (e && e.textContent !== v) e.textContent = v; }
  function stH(e, v) { v = String(v); if (e && e.__h !== v) { e.__h = v; e.innerHTML = v; } }
  function stTi(e, v) { v = String(v); if (e && e.title !== v) e.title = v; }
  function stS(e, k, v) { v = String(v); if (e && e.style[k] !== v) e.style[k] = v; }
  function stA(e, a, v) { v = String(v); if (e && e.getAttribute(a) !== v) e.setAttribute(a, v); }
  /* ⏱ UNE seule minuterie pour tout ce fichier (29/11/2026, demande de l'enseignant : « des actualisations intempestives, des chargements
     constants ») : setInterval / clearInterval sont remplacés, dans ce fichier seulement, par un ordonnanceur qui tourne toutes les 500 ms,
     ne fait RIEN quand l'écran est caché ou la page en arrière-plan, n'exécute jamais deux fois une tâche en retard, et ne descend
     jamais sous 800 ms par tâche. Une tâche qui plante n'arrête pas les autres. Ne pas rappeler window.setInterval ici. */
  var TK = [], TKN = 0, TKR = 0;
  function setInterval(fn, ms) { var t = { id: ++TKN, fn: fn, ms: Math.max(800, +ms || 0), next: Date.now() + Math.max(800, +ms || 0) }; TK.push(t);
    if (!TKR) TKR = window.setInterval(function () { if (document.hidden) return; var now = Date.now(); TK.slice().forEach(function (x) { if (x.dead || now < x.next) return; x.next = now + x.ms; try { x.fn(); } catch (e) {} }); }, 500);
    return "tk" + t.id; }
  function clearInterval(id) { if (typeof id === "string" && id.indexOf("tk") === 0) { var n = +id.slice(2); TK = TK.filter(function (x) { if (x.id === n) { x.dead = 1; return false; } return true; }); return; } try { window.clearInterval(id); } catch (e) {} }
  var HUB = location.pathname === BASE || location.pathname === BASE + "index.html" || location.pathname === "/" || location.pathname === "/index.html";
  /* 🔘 Icônes de la barre commune posées tout de suite (29/11/2026, remarque de l'enseignant : « les icônes mettent du temps à charger ») :
     chaque fonction qui pose un bouton de la barre (☀ 🌙 📖 ✋ ✅ 👀 🔍 📣 📊, partage) s'inscrit avec barReg ; barNow() les lance toutes
     dès que la page est prête, puis à 150 ms et 600 ms (barres dessinées un peu plus tard par l'appli), au lieu d'attendre leur minuterie
     (1,5 à 3,5 s). Les minuteries restent pour les écrans affichés plus tard. Toute nouvelle icône de barre : barReg(fonction). */
  /* 30/11/2026 : une mutation d'attribut qui peut faire apparaître un bloc (classe, hidden, open, ou display / visibility dans style) */
  function visMut(m) { if (m.type !== "attributes") return false; if (m.attributeName !== "style") return true; var t = m.target, o = String(m.oldValue || ""), n = (t.getAttribute && t.getAttribute("style")) || "";
    var d = function (x) { var r = /(?:^|;)\s*(display|visibility)\s*:[^;]*/g, a = [], z; while ((z = r.exec(x))) a.push(z[0].trim()); return a.join(); }; return d(o) !== d(n); }
  var BARF = [];
  function barReg(f) { BARF.push(f); return f; }
  function barNow() { BARF.forEach(function (f) { try { f(); } catch (e) {} }); }

  /* ================= Dispenses ================= */
  var KD = "eps.disp.v1";
  function ld() { try { var v = JSON.parse(localStorage.getItem(KD) || "null"); if (v && v.items) return v; } catch (e) {} return { items: {}, pend: {}, since: 0, maxU: 0 }; }
  function sv(d) { try { localStorage.setItem(KD, JSON.stringify(d)); } catch (e) {} }
  /* listes de classes partagées entre tablettes (import / modification depuis la page d'accueil) : enregistrements « lst|<id> » */
  var KL = "eps.lists.v1";
  function lld() { try { var v = JSON.parse(localStorage.getItem(KL) || "null"); if (v && v.items) { v.app = v.app || {}; return v; } } catch (e) {} return { items: {}, pend: {}, since: 0, app: {} }; }
  function lsv(v) { try { localStorage.setItem(KL, JSON.stringify(v)); } catch (e) {} }
  var D = ld(); D.pend = D.pend || {};
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function nkey(s) { return norm(s).split(" ").filter(Boolean).sort().join(" "); } // « Léa MARTIN » = « MARTIN Léa »
  var JOURS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  function fmt(iso) { if (!iso) return ""; var d = new Date(iso + "T12:00:00"); return JOURS[d.getDay()] + " " + ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function all() { return Object.values(D.items).filter(function (x) { return x && !x.del; }); }
  function activeOn(day) { day = day || today(); return all().filter(function (x) { return x.du <= day && day <= x.au; }); }
  function upcoming() { var t = today(); return all().filter(function (x) { return x.du > t; }).sort(function (a, b) { return a.du < b.du ? -1 : 1; }); }
  function label(x) {
    if (!x) return "";
    var t = today();
    if (x.du > t) return "dispensé(e) du " + fmt(x.du) + " au " + fmt(x.au);
    return x.au === t ? "dispensé(e) aujourd'hui" : "dispensé(e) jusqu'au " + fmt(x.au);
  }
  /* un élève (classe + nom, dans n'importe quel ordre) est-il dispensé aujourd'hui ? */
  function find(classe, nom, prenom) {
    var full = prenom != null ? prenom + " " + nom : nom, k = nkey(full), c = norm(classe);
    var L = activeOn().filter(function (x) { return nkey(x.nom) === k; });
    return L.filter(function (x) { return !c || !x.classe || norm(x.classe) === c; })[0] || L[0] || null;
  }

  /* -------- partage entre tablettes : même canal que Relais Vitesse (onglet « Sync » de la feuille), chiffré -------- */
  /* réglage commun à toutes les applications (racine) : adresse du script Google + clé secrète, une fois par tablette */
  /* script commun (apps-script/Code.gs), indépendant de celui de Relais Vitesse (RELAIS_URL) */
  var KS = "eps.share.v1", RELAIS_URL = "https://script.google.com/macros/s/AKfycbxx2iiF_YauPOeCrmBBuNp2Szn4s8qnifLbvuDUCCYCD8djF7egfH3oSg2XEfSIVJjg/exec";
  var GUIDE_COMMUN = "https://github.com/chrisdcqns-cmd/chrisdcqns-cmd.github.io/blob/main/eps-autonomie-numerique/apps-script/README.md";
  /* adresse du script commun déployé (publique : seule la clé secrète, saisie sur chaque tablette, donne accès aux données) */
  var DEF_URL = "https://script.google.com/macros/s/AKfycbzMC68J_J-iKj6mCi9sIkxYTQoW8w5Qsool00ng1mwwRN4BVOAu9l0FN8_pVSPp0oh1lQ/exec";
  function shareGet() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KS) || "null"); } catch (e) {}
    return s || { url: DEF_URL, key: "" };
  }
  /* enregistre le réglage ; Relais Vitesse garde son propre script (recopie de l'ancien réglage s'il n'avait pas sa clé) */
  function saveShare(v) {
    try { var old = shareGet(), rs = JSON.parse(localStorage.getItem("relais-vitesse-sheets-v1") || "null") || {};
      if (old.url && old.key && old.url !== v.url && !rs.key) { rs.url = old.url; rs.key = old.key; localStorage.setItem("relais-vitesse-sheets-v1", JSON.stringify(rs)); } } catch (e) {}
    try { localStorage.setItem(KS, JSON.stringify(v)); } catch (e) {}
    D.since = 0; sv(D);
  }
  /* « Régler une autre tablette » : lien + QR code contenant le réglage (adresse si différente + clé) */
  function u64(t) { var b = new TextEncoder().encode(t), x = ""; b.forEach(function (c) { x += String.fromCharCode(c); }); return btoa(x).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function d64(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return new TextDecoder().decode(Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); })); }
  /* [clé, adresse (vide = script par défaut), empreinte du code enseignant] : la tablette neuve reprend le même code enseignant au lieu d'en faire créer un autre (29/11/2026) */
  function lienPartage(c) { var h = null; try { h = JSON.parse(localStorage.getItem("relais-vitesse-code-v1") || "null"); } catch (e) {} var a = [c.key, c.url === DEF_URL ? "" : c.url, h ? String(h) : "", Date.now()]; /* 11/12/2026 : date du lien, valable 10 min */ return location.origin + BASE + "#partage=" + u64(JSON.stringify(a)); }
  function loadQR() {
    if (window.QRLib) return Promise.resolve(window.QRLib);
    return new Promise(function (res, rej) { var sc = document.createElement("script"); sc.src = BASE + "eps-qr.js"; sc.onload = function () { res(window.QRLib); }; sc.onerror = rej; document.head.appendChild(sc); });
  }
  /* deux étapes (29/11/2026) : 1) installer l'appli Android (page installer/, APK sur le site), 2) régler le partage (QR qui contient la clé) */
  function qrDraw(L, cv, txt) { var q = new L.QRCode(-1, L.ECL.M); q.addData(txt); q.make();
    var n = q.getModuleCount(), sz = Math.floor(cv.width / (n + 8)), off = Math.floor((cv.width - sz * n) / 2), g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
    for (var r = 0; r < n; r++) for (var cc = 0; cc < n; cc++) if (q.isDark(r, cc)) g.fillRect(off + cc * sz, off + r * sz, sz, sz); }
  /* 📱 Lien pour les téléphones des élèves (29/11/2026, demande de l'enseignant) : page eleves/ (iPhone : Safari → Partager → Sur l'écran
     d'accueil ; Android : installer ou APK), QR code à projeter, lien et message à coller dans Pronote / l'ENT. Aucun secret dedans. */
  function telOpen() { var d = appDir(), act = /^(escalade|relais|volley|badminton|danse|acrosport|orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)$/.test(d) ? d : "",
      url = location.origin + BASE + "eleves/" + (act ? "?a=" + act : ""),
      msg = "EPS sur ton téléphone : ouvre ce lien" + " (sur iPhone, dans Safari), puis ajoute-le à ton écran d'accueil :\n" + url;
    var o = overlay('<h3>📱 Lien pour les téléphones des élèves</h3><p class="m">Les élèves scannent le QR code (ou ouvrent le lien reçu sur Pronote / l\'ENT). La page leur explique comment mettre l\'appli sur leur écran d\'accueil, iPhone comme Android' + (act ? ", et met l'activité en cours en premier" : "") + '.</p>' +
      '<div style="text-align:center"><canvas id="epsd-tqr" width="260" height="260" style="width:260px;height:260px;max-width:100%"></canvas><div style="font:700 14px system-ui;word-break:break-all">' + esc(url) + '</div></div>' +
      '<p class="m">Aucune clé ni aucun nom d\'élève dans ce lien : il peut être donné à tous. Sur le téléphone, les élèves ont leur espace EPS (code personnel) et le contenu des activités ; les listes et les résultats de la leçon restent sur les tablettes du gymnase.</p>' +
      '<div class="epsd-act"><button data-x>Fermer</button><button id="epsd-tcl">Copier le lien</button><button id="epsd-tcm" class="p">Copier le message pour Pronote</button></div>');
    var cp = function (t, ok) { try { navigator.clipboard.writeText(t).then(function () { toastHub(ok); }, function () { prompt("Copie :", t); }); } catch (e) { prompt("Copie :", t); } };
    o.querySelector("#epsd-tcl").onclick = function () { cp(url, "Lien copié"); }; o.querySelector("#epsd-tcm").onclick = function () { cp(msg, "Message copié : colle-le dans Pronote ou l'ENT"); };
    loadQR().then(function (L) { qrDraw(L, o.querySelector("#epsd-tqr"), url); }).catch(function () { var cv = o.querySelector("#epsd-tqr"); if (cv) cv.replaceWith(document.createTextNode("QR code indisponible : copie le lien.")); }); }
  function shareQR() {
    var c = shCfg(); if (!c) return;
    var url = lienPartage(c), inst = location.origin + BASE + "installer/", box = "flex:1 1 230px;min-width:0;text-align:center;border:1px solid #E6E1D6;border-radius:6px;padding:10px";
    var o = overlay('<h3>📲 Régler une autre tablette</h3><p class="m">Deux scans avec l\'appareil photo de l\'autre tablette : d\'abord installer l\'appli (une seule fois), puis régler le partage.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:8px 0">' +
      '<div style="' + box + '"><b>1 · 📥 Installer l\'appli</b><br><canvas id="epsd-qri" width="200" height="200" style="width:200px;height:200px;margin:6px 0"></canvas><p class="m" style="margin:0">Android. Déjà installée : passe à l\'étape 2.</p></div>' +
      '<div style="' + box + '"><b>2 · 🔑 Régler le partage</b><br><canvas id="epsd-qr" width="200" height="200" style="width:200px;height:200px;margin:6px 0"></canvas><p class="m" style="margin:0">Puis tape ton code enseignant.</p></div></div>' +
      '<p class="m" style="color:#C0392B;font-weight:700">⚠ Le QR code 2 contient ta clé secrète : ne le montre pas aux élèves (il ne sert que 10 minutes). Le 1 peut être montré à tous.</p>' +
      '<div class="epsd-act"><button data-x>Fermer</button><button id="epsd-qci">Copier le lien d\'installation</button><button id="epsd-qcp">Copier le lien de réglage</button></div>');
    o.querySelector("#epsd-qcp").onclick = function () { try { navigator.clipboard.writeText(url).then(function () { toastHub("Lien de réglage copié"); }); } catch (e) {} };
    o.querySelector("#epsd-qci").onclick = function () { try { navigator.clipboard.writeText(inst).then(function () { toastHub("Lien d'installation copié"); }); } catch (e) {} };
    loadQR().then(function (L) { qrDraw(L, o.querySelector("#epsd-qr"), url); qrDraw(L, o.querySelector("#epsd-qri"), inst); })
      .catch(function () { ["#epsd-qr", "#epsd-qri"].forEach(function (k) { var cv = o.querySelector(k); if (cv) cv.replaceWith(document.createTextNode("QR code indisponible : copie le lien.")); }); });
  }
  /* arrivée par le lien / QR code « #partage=… » (page d'accueil) : code enseignant, puis réglage enregistré */
  /* texte collé (29/11/2026, console installée sur iPhone : ses données sont à part, le lien ouvert dans Safari n'y arrive pas) :
     EPSD.partage(lien collé) → Promise<bool> (vrai = code enseignant tapé et partage réglé) */
  function partageDepuisLien(txt) {
    var colle = typeof txt === "string", m = colle ? /#partage=([A-Za-z0-9_-]+)/.exec(txt) : /^#partage=([A-Za-z0-9_-]+)$/.exec(location.hash || ""); if (!m) return Promise.resolve(false);
    if (!colle) try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    var a; try { a = JSON.parse(d64(m[1])); } catch (e) { toastHub("Lien de partage illisible"); return Promise.resolve(false); }
    var v = { key: String(a[0] || ""), url: String(a[1] || DEF_URL) }; if (!v.key) return Promise.resolve(false);
    /* 11/12/2026 (sécurité) : un lien de réglage ne sert que 10 minutes après son affichage ; un ancien lien (sans date) n'est plus accepté */
    if (!(+a[3] > 0) || Date.now() - +a[3] > 10 * 60000 || +a[3] > Date.now() + 5 * 60000) { toastHub("Lien de réglage expiré : affiche un nouveau QR code depuis ta tablette (Réglages → Partage entre tablettes)."); return Promise.resolve(false); }
    /* tablette neuve (aucun code) : on y met le code enseignant de la tablette d'origine, qu'il faut alors taper */
    try { if (a[2] && /^-?\d+$/.test(String(a[2])) && !localStorage.getItem("relais-vitesse-code-v1")) localStorage.setItem("relais-vitesse-code-v1", JSON.stringify(String(a[2]))); } catch (e) {}
    return askCode().then(function (ok) {
      if (!ok) return false;
      saveShare(v); sync(); if (colle) { try { window.dispatchEvent(new CustomEvent("eps-reglages")); } catch (e) {} return true; }
      var o = overlay('<h3>✓ Partage réglé</h3><p class="m">Cette tablette utilise maintenant le script commun : les réglages, dispenses et listes des autres tablettes arrivent dans quelques secondes.</p><div class="epsd-act"><button class="p" data-x>OK</button></div>');
      try { window.dispatchEvent(new CustomEvent("eps-reglages")); } catch (e) {} return true;
    });
  }
  /* empreinte du canal (adresse + clé) : quand elle change, tout ce qui est sur la tablette est renvoyé au nouveau script */
  function chSig(c) { var h = 5381, t = c.url + "|" + c.key; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h); }
  function migrer(cfg) {
    var sig = chSig(cfg); if (D.ch === sig) return;
    D.ch = sig; D.since = 0; /* u = 1 : ne remplace jamais une version plus récente déjà présente dans le script */
    Object.keys(D.items).forEach(function (id) { if (!D.pend[id]) D.pend[id] = 1; }); sv(D);
    var LL = lld(); LL.since = 0; Object.keys(LL.items).forEach(function (id) { if (!LL.pend[id]) LL.pend[id] = 1; }); lsv(LL);
    try { var r = rget(); r.since = 0; if (!r.pend && r.u) r.pend = r.u; localStorage.setItem(KR, JSON.stringify(r)); } catch (e) {}
    try { var ee = eget(); ee.since = 0; if (ee.data && !ee.pend) ee.pend = ee.u || Date.now(); eset(ee); } catch (e) {}
  }
  function shCfg() { var s = shareGet(); return s.url && s.key ? s : null; }
  function shareSettings(back) {
    var s = shareGet();
    var o = overlay('<h3>⚙ Partage entre tablettes</h3><p class="m">Réglage commun à toutes les applications : réglages, dispenses et listes passent par le <b>script commun EPS</b> (ta feuille Google), chiffrés avec la clé secrète. À faire <b>une fois sur chaque tablette</b>. <a href="' + GUIDE_COMMUN + '" target="_blank" rel="noopener">Installer le script commun</a></p>' +
      (s.url === RELAIS_URL ? '<p class="m" style="color:#B26B00;font-weight:700">⚠ Cette tablette utilise encore le script de Relais Vitesse : installe le script commun, puis colle ici sa nouvelle adresse et sa clé.</p>' : "") +
      '<span class="epsd-lab">Adresse du script commun (…/exec)</span><input class="epsd-in" id="epsd-surl" placeholder="https://script.google.com/macros/s/…/exec" value="' + esc(s.url && s.url !== RELAIS_URL ? s.url : DEF_URL) + '">' +
      '<span class="epsd-lab">Clé secrète (la même que dans le script)</span><input class="epsd-in" id="epsd-skey" type="password" autocomplete="off" value="' + esc(s.key || "") + '">' +
      /* 06/12/2026 : la clé se copie pour la coller dans les propriétés du script (SECRET), sans la publier dans Code.gs */
      '<div class="epsd-act" style="justify-content:flex-start;margin-top:6px"><button id="epsd-kshow">👁 Afficher la clé</button><button id="epsd-kcp">📋 Copier la clé</button></div>' +
      '<p class="m" id="epsd-sst" style="margin-top:10px"></p>' +
      '<div class="epsd-act"><button data-x>Fermer</button>' + (shCfg() && s.url !== RELAIS_URL ? '<button id="epsd-sqr">📲 Régler une autre tablette</button>' : "") + '<button id="epsd-ctest">🤖 Tester Claude</button><button id="epsd-stest">Tester</button><button class="p" id="epsd-ssave">Enregistrer</button></div>');
    var bq = o.querySelector("#epsd-sqr"); if (bq) bq.onclick = function () { o.remove(); shareQR(); };
    o.querySelector("#epsd-kshow").onclick = function () { var f = o.querySelector("#epsd-skey"), on = f.type === "password"; f.type = on ? "text" : "password"; this.textContent = on ? "🙈 Masquer la clé" : "👁 Afficher la clé"; };
    o.querySelector("#epsd-kcp").onclick = function () { var k = o.querySelector("#epsd-skey").value.trim(), b = this, ok = function () { b.textContent = "✓ Clé copiée"; setTimeout(function () { b.textContent = "📋 Copier la clé"; }, 2500); };
      if (!k) { b.textContent = "Aucune clé sur cette tablette"; return; }
      try { navigator.clipboard.writeText(k).then(ok, function () { var f = o.querySelector("#epsd-skey"); f.type = "text"; f.select(); try { document.execCommand("copy"); ok(); } catch (e) {} }); } catch (e) { var f = o.querySelector("#epsd-skey"); f.type = "text"; f.select(); try { document.execCommand("copy"); ok(); } catch (e2) {} } };
    function val() { return { url: o.querySelector("#epsd-surl").value.trim(), key: o.querySelector("#epsd-skey").value.trim() }; }
    async function test() {
      var v = val(), st = o.querySelector("#epsd-sst"); if (!v.url || !v.key) { st.textContent = "Indique l'adresse et la clé."; return false; }
      st.textContent = "Test…"; var r = await jsonp(v, {});
      st.textContent = !r ? "✕ Impossible de joindre le script (adresse ou déploiement)." : !r.keyOk ? "✕ La clé ne correspond pas à celle du script." : !r.sync ? "⚠ Le script doit être mis à jour (nouvelle version de Code.gs)." : r.app === "Relais Vitesse EPS" ? "⚠ Connexion réussie, mais c'est le script de Relais Vitesse : installe le script commun (lien ci-dessus)." : "✓ Connexion réussie au script commun.";
      if (r && r.app === "Danse EPS") st.textContent = "✕ Cette adresse est celle du script de Danse : il faut celle du script commun.";
      return !!(r && r.keyOk);
    }
    o.querySelector("#epsd-stest").onclick = test;
    o.querySelector("#epsd-ctest").onclick = function () { var b = this, m = o.querySelector("#epsd-cmsg"); if (!m) { m = document.createElement("div"); m.id = "epsd-cmsg"; m.style.cssText = "margin-top:10px;padding:10px 12px;border-radius:12px;background:#F5F3EE;font:15px/1.4 system-ui;white-space:pre-wrap"; b.parentNode.parentNode.appendChild(m); }
      b.disabled = true; m.textContent = "Test de Claude en cours (jusqu'à 40 s)…"; testClaude().then(function (t) { m.textContent = t; b.disabled = false; }); };
    o.querySelector("#epsd-ssave").onclick = async function () { var v = val(); saveShare(v); var ok = await test(); if (ok) { sync(); setTimeout(function () { o.remove(); if (back) back(); }, 700); } };
  }
  var KEY = null, KEYSRC = null;
  function key(k) {
    if (KEY && KEYSRC === k) return Promise.resolve(KEY);
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(k), "PBKDF2", false, ["deriveKey"]).then(function (b) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode("relais-vitesse-sync-v1"), iterations: 120000, hash: "SHA-256" }, b, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    }).then(function (x) { KEY = x; KEYSRC = k; return x; });
  }
  function b64(u) { var s = "", B = new Uint8Array(u); for (var i = 0; i < B.length; i += 0x8000) s += String.fromCharCode.apply(null, B.subarray(i, i + 0x8000)); return btoa(s); }
  function enc(k, str) { var iv = crypto.getRandomValues(new Uint8Array(12)); return key(k).then(function (K) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, K, new TextEncoder().encode(str)); }).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv); o.set(new Uint8Array(ct), 12); return b64(o); }); }
  function dec(k, s) { var b = Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); return key(k).then(function (K) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, K, b.slice(12)); }).then(function (pt) { return new TextDecoder().decode(pt); }); }
  function jsonp(cfg, params, ms) {
    return new Promise(function (res) {
      var cb = "epsdCb" + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement("script"), t;
      function end(d) { clearTimeout(t); try { delete window[cb]; } catch (e) {} s.remove(); try { if (d && d.keyOk) fastSet(!!d.fastv); } catch (e) {} res(d); }
      window[cb] = end; s.charset = "utf-8"; s.onerror = function () { end(null); }; t = setTimeout(function () { end(null); }, ms || 15000);
      params.key = cfg.key; params.callback = cb;
      s.src = cfg.url + (cfg.url.indexOf("?") >= 0 ? "&" : "?") + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&");
      document.head.appendChild(s);
    });
  }
  /* ⚡ Direct plus rapide (05/12/2026, demande de l'enseignant : « l'élève doit voir ce que j'envoie le plus rapidement possible ») :
     un script commun à jour (fastv) répond tout de suite quand un magasin n'a rien de nouveau ; on relève alors le direct (signaux,
     messages, planche, leçon en cours) toutes les 2,5 s au lieu de 6 à 8 s, et le relevé général demande d'abord, en un seul appel,
     quels magasins ont changé (chg). Ancien script : rythme d'avant, rien ne change. */
  var FASTV = (function () { try { return localStorage.getItem("eps.fastv") === "1"; } catch (e) { return false; } })();
  function fastSet(v) { if (v === FASTV) return; FASTV = v; try { localStorage.setItem("eps.fastv", v ? "1" : "0"); } catch (e) {} }
  function fastMs(rapide, lent) { return FASTV ? rapide : lent; }
  var busy = false, timer = null, lastErr = "", lastOk = 0, lastBackup = null, lastBackupJ = 0;
  function stamp() { return Math.max(Date.now(), (D.maxU || 0) + 1); }
  /* lance fn sur chaque élément, n à la fois (une erreur n'arrête pas les autres) */
  async function parN(L, n, fn) { var i = 0; async function w() { while (i < L.length) { var x = L[i++]; try { await fn(x); } catch (e) {} } } var W = []; for (var k = 0; k < Math.min(n, L.length); k++) W.push(w()); await Promise.all(W); }
  async function sync() {
    if (window.EPS_SIM) return; /* 🧪 simulation : rien ne part */
    var cfg = shCfg();
    if (!cfg || busy || !(window.crypto && crypto.subtle) || navigator.onLine === false) { sched(); return; }
    busy = true;
    try {
      migrer(cfg);
      /* ⚡ 17/12/2026 (l'enseignant voyait souvent « le script commun répond lentement, l'échange continue ») : les échanges avec le script
         partaient l'un après l'autre (dispenses, listes, réglages, emploi du temps, puis chaque magasin), chacun attendant 1 à 3 s de Google :
         10 à 30 s pour un tour. Ces parties ne touchent pas aux mêmes données : elles partent maintenant en même temps (4 magasins à la fois). */
      var changed = false, lch = false, CHG = null;
      var pDisp = (async function () {
      var ks = Object.keys(D.pend);
      if (ks.length) {
        var recs = [];
        for (var i = 0; i < ks.length; i++) {
          var id = ks[i], it = D.items[id], u = D.pend[id];
          if (!it) { delete D.pend[id]; continue; }
          recs.push(it.del ? { k: "disp|" + id, u: u, d: 1 } : { k: "disp|" + id, u: u, d: 0, x: await enc(cfg.key, JSON.stringify(it)) });
        }
        if (recs.length) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, sync: { dev: "dispenses", recs: recs } }) });
        await new Promise(function (r) { setTimeout(r, 1200); });
        /* 30/11/2026 (« partage : 6 à envoyer » qui ne passait jamais au vert) : l'attente n'était levée qu'en revoyant l'élément au relevé ;
           un envoi refusé par le script (version plus récente déjà là) restait « à envoyer » pour toujours. Comme pour les listes : réception
           confirmée par le script, sinon abandon après ESSAIS_MAX tours (la donnée reste sur la tablette). */
        var dw = {}, dcf = null; recs.forEach(function (r0) { dw[r0.k] = r0.u; });
        try { dcf = recs.length ? await confirmes(cfg, dw) : {}; } catch (e) { dcf = null; }
        D.essais = D.essais || {};
        ks.forEach(function (id) { if (!D.pend[id]) return; if (dcf === "ancien" || (dcf && dcf["disp|" + id])) { delete D.pend[id]; delete D.essais[id]; return; }
          D.essais[id] = (D.essais[id] || 0) + 1; if (D.essais[id] >= ESSAIS_MAX) { delete D.pend[id]; delete D.essais[id]; abandon("disp"); } });
        sv(D);
      }
      for (var loop = 0; loop < 20; loop++) {
        var r = await jsonp(cfg, { pull: 1, since: D.since || 0, pre: "disp|" });
        if (!r || !r.keyOk || !r.sync) { lastErr = !r ? "pas de connexion" : !r.keyOk ? "clé" : "script à mettre à jour"; break; }
        lastErr = ""; lastOk = Date.now(); if (r.sauv != null) lastBackup = r.sauv; lastBackupJ = r.sauvj ? 1 : 0;
        try { localStorage.setItem("eps.share.dropv", r.dropv ? "1" : "0"); } catch (e) {} /* le script commun sait-il recevoir les auto-positionnements ? */
        var L = r.recs || [];
        for (var j = 0; j < L.length; j++) {
          var k = L[j][1], uu = +L[j][2], del = +L[j][3], x = L[j][4];
          D.maxU = Math.max(D.maxU || 0, uu);
          if (k.indexOf("disp|") !== 0) continue;
          var did = k.slice(5);
          if (D.pend[did] && D.pend[did] > uu) continue;
          delete D.pend[did];
          if (del) { if (D.items[did] && !D.items[did].del) { D.items[did].del = 1; changed = true; } continue; }
          try { var o = JSON.parse(await dec(cfg.key, x)); if (JSON.stringify(D.items[did]) !== JSON.stringify(o)) { D.items[did] = o; changed = true; } } catch (e) {}
        }
        D.since = L.length ? +L[L.length - 1][0] : Math.max(D.since || 0, +r.seq || 0);
        if (!r.more) break;
      }
      sv(D);
      if (changed) fire();
      })();
      var pLst = (async function () {
      var LL = lld(), lk = Object.keys(LL.pend);
      if (lk.length) {
        var lr = [];
        for (var li = 0; li < lk.length; li++) { var lo = LL.items[lk[li]]; if (!lo) continue; lr.push(lo.del ? { k: "lst|" + lk[li], u: LL.pend[lk[li]], d: 1 } : { k: "lst|" + lk[li], u: LL.pend[lk[li]], d: 0, x: await enc(cfg.key, JSON.stringify(lo)) }); }
        if (lr.length) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, sync: { dev: "listes", recs: lr } }) });
        await new Promise(function (r) { setTimeout(r, 1200); });
        var lw = {}, lcf = null; lk.forEach(function (k) { if (LL.items[k]) lw["lst|" + k] = LL.pend[k]; });
        try { lcf = lr.length ? await confirmes(cfg, lw) : {}; } catch (e) { lcf = null; }
        var LN = lld(); LN.essais = LN.essais || {};
        lk.forEach(function (k) { if (LN.pend[k] !== LL.pend[k]) return;
          if (!LL.items[k] || lcf === "ancien" || (lcf && lcf["lst|" + k])) { delete LN.pend[k]; delete LN.essais[k]; return; }
          LN.essais[k] = (LN.essais[k] || 0) + 1; if (LN.essais[k] >= ESSAIS_MAX) { delete LN.pend[k]; delete LN.essais[k]; abandon("lst"); } });
        lsv(LN);
      }
      /* listes de classes reçues d'une autre tablette → appliquées dans Escalade, Relais Vitesse, OrienRun */
      for (var lp = 0; lp < 20; lp++) {
        var LS2 = lld(), rr = await jsonp(cfg, { pull: 1, since: LS2.since || 0, pre: "lst|" });
        if (!rr || !rr.keyOk || !rr.sync) break;
        var RL = rr.recs || [];
        for (var q = 0; q < RL.length; q++) {
          var lid = String(RL[q][1]).slice(4), ldel = +RL[q][3], su = +RL[q][2] || 0;
          /* envoi en attente sur cette tablette : gardé s'il est plus récent ; sinon la version reçue (plus récente) l'emporte (avant : elle était
             sautée pour toujours, et cette tablette gardait — puis renvoyait — une ancienne liste) */
          if (LS2.pend[lid]) { if (su > +LS2.pend[lid]) { delete LS2.pend[lid]; if (LS2.essais) delete LS2.essais[lid]; } else continue; }
          if (ldel) { var lo2 = LS2.items[lid]; if (lo2 && !lo2.del) { lo2.del = true; lo2.ts = Date.now(); LS2.app[lid] = JSON.stringify(lo2); lsv(LS2); lch = true; } continue; } /* liste supprimée sur une autre tablette */
          try { var ob = JSON.parse(await dec(cfg.key, RL[q][4])), sig = JSON.stringify(ob);
            if (LS2.app[lid] !== sig) { LS2.items[lid] = ob; LS2.app[lid] = sig; lsv(LS2); lch = true; } } catch (e) {}
        }
        LS2.since = RL.length ? +RL[RL.length - 1][0] : Math.max(LS2.since || 0, +rr.seq || 0); lsv(LS2);
        if (!rr.more) break;
      }
      })();
      var pReg = (async function () { try { await syncReg(cfg); } catch (e) {} })();
      var pEdt = (async function () { try { await syncEdt(cfg); } catch (e) {} })();
      /* ⚡ un seul appel « qu'est-ce qui a changé ? » : seuls ces magasins (et ceux qui ont des envois en attente) sont relevés */
      var pChg = (async function () { if (!FASTV) { try { await pDisp; } catch (e) {} } /* tablette neuve : le premier relevé dit si le script connaît « chg » */ if (FASTV && !FULLPULL) { try { var rc = await jsonp(cfg, { chg: JSON.stringify(STORES.map(function (x) { return [x.pre, stLd(x.key).since || 0]; })) }, 15000); if (rc && rc.keyOk && Array.isArray(rc.chg)) CHG = rc.chg; } catch (e) { CHG = null; } } })();
      await Promise.all([pDisp, pLst, pReg, pEdt, pChg]);
      if (lch) { try { await applyLocal(); } catch (e) {} if (HUB) try { window.dispatchEvent(new CustomEvent("eps-lists")); } catch (e) {} }
      try { edtApply(); } catch (e) {}
      var todo = [];
      for (var si = 0; si < STORES.length; si++) { var st0 = STORES[si]; if (CHG && CHG.indexOf(st0.pre) < 0 && !Object.keys(stLd(st0.key).pend || {}).length) continue; todo.push(st0); }
      /* magasins des autres applis présents sur la tablette : leurs données en attente partent d'ici aussi (sinon elles ne partaient
         qu'appli ouverte, et une saisie suivie d'une sortie rapide restait sur la tablette). Envoi seulement, sauf « Tout récupérer ». */
      var AU = autoStores(FULLPULL); for (var ai = 0; ai < AU.length; ai++) { if (!FULLPULL && !Object.keys(stLd(AU[ai].key).pend || {}).length) continue; todo.push(Object.assign({ pushOnly: !FULLPULL }, AU[ai])); }
      await parN(todo, 4, function (st) { return syncStore(cfg, st); });
    } catch (e) { lastErr = "réseau"; }
    finally { busy = false; sched(); try { syncBadge(); } catch (e) {} if (ABAN.n) setTimeout(function () { try { if (!MAJ_BUSY) abandonMsg(); } catch (e) {} }, 400); }
  }
  /* magasins de données génériques (ex. évaluations d'eps-eval.js) : {pre, key, onChange} ;
     localStorage[key] = {items:{id:{…, u}}, pend:{id:u}, since} ; le plus récent (u) l'emporte, élément par élément */
  /* 14/12/2026 (proposition 3, acceptée) : un envoi abandonné après ESSAIS_MAX tours sans confirmation n'est plus silencieux : la tablette le dit
     (abandonMsg) et propose « Tout renvoyer » (les éléments repartent avec leur date d'origine). */
  var ABAN = { n: 0, k: {}, shown: 0 };
  function abandon(key) { ABAN.n++; ABAN.k[key] = 1; }
  function resendAbandoned(ks) {
    Object.keys(ks).forEach(function (key) {
      if (key === "disp") { D.ch = ""; sv(D); return; }
      if (key === "lst") { D.ch = ""; sv(D); return; }
      var V = stLd(key); Object.keys(V.items || {}).forEach(function (id) { var o = V.items[id]; if (o && !o.demo && !/^demo-/.test(id)) V.pend[id] = (+o.u || 1); }); V.essais = {}; jsetS(key, V); });
    clearTimeout(timer); timer = setTimeout(sync, 300); }
  function abandonMsg() {
    if (!ABAN.n || window.EPS_SIM || !isTeacher() || document.getElementById("eps-aban")) return;
    var n = ABAN.n, ks = ABAN.k; ABAN.n = 0; ABAN.k = {};
    var o = overlay('<h3>⚠ Envoi abandonné</h3><p class="m">' + n + " élément" + (n > 1 ? "s n'ont" : " n'a") + " pas pu partir vers les autres tablettes après plusieurs essais : le script commun ne les a pas confirmés. Ils restent enregistrés sur cette tablette.</p>" +
      '<div class="epsd-act"><button data-x>Fermer</button><button class="p" data-r>🔄 Tout renvoyer</button></div>');
    o.id = "eps-aban";
    o.querySelector("[data-x]").onclick = function () { o.remove(); };
    o.querySelector("[data-r]").onclick = function () { o.remove(); resendAbandoned(ks); toastHub("🔄 Renvoi en cours…"); }; }
  var STORES = [], ESSAIS_MAX = 8; /* essais sans confirmation avant de lever l'attente quand même (évite de renvoyer sans fin) */
  function stLd(k) { var v = jget(k, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
  var AUTOPAT = [[/^eps\.attest\.v1$/, "at|"], [/^eps\.quiz\.v1$/, "qz|"], [/^eps\.carnet\.v1$/, "cn|"], [/^eps\.ref\.v1$/, "rf|"], [/^eps\.ico\.v1$/, "iq|"], [/^eps\.cdc\.v1$/, "kc|"], [/^eps\.terrain\.v1$/, "tz|"], [/^eps\.coeval\.v1$/, "cv|"], [/^eps\.trash\.v1$/, "tk|"], [/^eps\.genre\.v1$/, "gn|"], [/^eps\.analyse\.v1$/, "an|"], [/^eps\.eval\.([a-z]+)\.v1$/, "ev.$1|"], [/^eps\.lecons\.([a-z]+)\.v1$/, "lc.$1|"], [/^eps\.lcimg\.([a-z]+)\.v1$/, "li.$1|"], [/^eps\.lcdocs\.([a-z]+)\.v1$/, "ld.$1|"],
    [/^eps\.live\.([a-z]+)\.v1$/, "lv.$1|"], [/^eps\.leceval\.([a-z]+)\.v1$/, "le.$1|"], [/^eps\.lecres\.([a-z]+)\.v1$/, "lr.$1|"], [/^eps\.obsnum\.([a-z]+)\.v1$/, "on.$1|"], [/^eps\.lecroles\.([a-z]+)\.v1$/, "lo.$1|"], [/^eps\.evmod\.([a-z]+)\.v1$/, "em.$1|"], [/^eps\.valid\.([a-z]+)\.v1$/, "va.$1|"], [/^eps\.obs\.v1$/, "ob|"], [/^eps\.rang\.v1$/, "rg|"], [/^ct\.v1$/, "ct|"], [/^step\.v1$/, "sp|"], [/^bk\.v1$/, "bk|"], [/^bia\.v1$/, "bia|"], [/^nat\.v1$/, "nat|"], [/^tt\.v1$/, "tt|"], [/^hb\.v1$/, "hb|"], [/^ult\.v1$/, "ult|"], [/^eps\.niv\.v1$/, "nv|"], [/^eps\.remed\.v1$/, "rm|"], [/^eps\.avis\.v1$/, "av|"], [/^eps\.grphist\.v1$/, "gh|"], [/^eps\.console\.v1$/, "cs|"]], FULLPULL = false;
  function autoStores(all) { var out = [], seen = {}; STORES.forEach(function (s) { seen[s.key] = 1; });
    var keys = []; for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    if (all) { ["escalade", "relais", "volley", "badminton", "danse", "acrosport", "orientation", "ccf", "crosstraining", "basket", "biathlon", "natation", "tennistable", "handball", "ultimate", "step"].forEach(function (d) { ["lecons", "lcimg", "lcdocs", "live", "leceval", "lecres", "lecroles"].forEach(function (t) { keys.push("eps." + t + "." + d + ".v1"); }); });
      ["esc", "acro", "ori", "ct", "bk", "hb", "bia", "nat", "tt", "ult", "step"].forEach(function (a) { keys.push("eps.eval." + a + ".v1"); }); keys.push("eps.lcdocs.commun.v1", "eps.obs.v1", "eps.rang.v1", "ct.v1", "bk.v1", "hb.v1", "ult.v1", "bia.v1", "nat.v1", "tt.v1", "step.v1"); }
    keys.forEach(function (k) { if (!k || seen[k]) return; for (var j = 0; j < AUTOPAT.length; j++) if (AUTOPAT[j][0].test(k)) { seen[k] = 1; out.push({ key: k, pre: k.replace(AUTOPAT[j][0], AUTOPAT[j][1]) }); break; } });
    return out; }
  /* 📥 restauration d'une tablette neuve : relevé complet de tous les magasins communs, puis chaque appli ouverte en arrière-plan
     (cadre invisible) pour qu'elle relève ses propres données (Volley, Badminton, Danse, Relais, Escalade, Acrosport, OrienRun…). */
  async function restoreAll() {
    if (!shCfg()) { alert("Règle d'abord le partage entre tablettes (même script et même clé que tes autres tablettes)."); return; }
    var DIRS = ["escalade", "relais", "volley", "badminton", "danse", "acrosport", "orientation", "crosstraining", "basket", "biathlon", "natation", "tennistable", "handball", "ultimate", "step", "ccf", "edt", "appel-as"];
    var o = overlay('<h3>📥 Récupération de toutes les données</h3><p class="m" id="rs-m">Relevé des données communes…</p><div style="height:10px;background:#EEE;border-radius:6px;overflow:hidden"><div id="rs-b" style="height:100%;width:3%;background:#2E7D4F"></div></div><div class="epsd-act"><button data-x>Fermer</button></div>');
    var m = o.querySelector("#rs-m"), bar = o.querySelector("#rs-b"), step = function (i, t) { m.textContent = t; bar.style.width = Math.round(100 * i / (DIRS.length + 1)) + "%"; };
    FULLPULL = true; try { await sync(); } catch (e) {} FULLPULL = false;
    for (var i = 0; i < DIRS.length; i++) { if (!document.body.contains(o)) return; step(i + 1, "Ouverture de " + (NAPP[DIRS[i]] || DIRS[i]) + " (" + (i + 1) + " / " + DIRS.length + ")…");
      await new Promise(function (res) { var f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:1024px;height:768px;opacity:0;pointer-events:none"; f.setAttribute("aria-hidden", "true"); f.src = BASE + DIRS[i] + "/?restauration=1";
        /* chaque appli relève aussi ses propres données tout de suite (Danse : synchroniser ; toute appli peut fournir window.epsSyncNow) */
        f.onload = function () { setTimeout(function () { try { var w = f.contentWindow; ["epsSyncNow", "synchroniser"].forEach(function (n) { if (typeof w[n] === "function") try { w[n](); } catch (x) {} }); } catch (x) {} }, 2500); };
        document.body.appendChild(f); setTimeout(function () { f.remove(); res(); }, 14000); }); }
    try { await applyLocal(); } catch (e) {}
    step(DIRS.length + 1, "✓ Terminé. Les données des autres tablettes sont sur celle-ci. Ouvre une appli pour vérifier ; si une donnée manque, attends une minute puis touche 🔄."); }
  /* ✔ Confirmation de réception. Les envois partent « à l'aveugle » (no-cors : la réponse du script n'est pas lisible) ; si le
     script échoue (trop de tablettes en même temps, quota Google…), l'ancien code croyait l'envoi fait. confirmes(cfg, {clé: u})
     demande au script la version qu'il détient et rend {clé: true} pour les envois bien reçus ; null si la question n'a pas
     abouti (réseau) ; "ancien" si le script n'a pas encore cette fonction (ancien comportement : envoi supposé reçu). */
  async function confirmes(cfg, want) {
    var keys = Object.keys(want), ok = {};
    for (var i = 0; i < keys.length; i += 30) {
      var lot = keys.slice(i, i + 30), r = await jsonp(cfg, { chk: JSON.stringify(lot) }, 20000);
      if (!r || !r.keyOk) return null;
      if (!r.chkv || !r.chk) return "ancien";
      lot.forEach(function (k) { if ((+r.chk[k] || 0) >= (+want[k] || 0)) ok[k] = true; });
    }
    return ok;
  }
  async function syncStore(cfg, st) {
    /* magasin avec fusion : lire (et fusionner) AVANT d'envoyer, sinon notre version écrase sur le serveur celle d'un autre appareil sans l'avoir vue */
    if (st.merge && !st._po && !st.pushOnly) { try { await syncStore(cfg, { key: st.key, pre: st.pre, merge: st.merge, onChange: st.onChange, _po: 1 }); } catch (e) {} }
    var V = stLd(st.key), pk = st._po ? [] : Object.keys(V.pend), sent = {};
    /* 13/12/2026 : la classe fictive (🧪 leçon simulée, 👁 vue élève, outils) reste sur la tablette : jamais envoyée au script, donc jamais « en attente d'envoi » */
    if (pk.length) { var dm = pk.filter(function (k) { var o = V.items[k]; return o && !o.del && (o.demo || /^demo-/.test(k)); }); if (dm.length) { dm.forEach(function (k) { delete V.pend[k]; if (V.essais) delete V.essais[k]; }); jsetS(st.key, V); pk = pk.filter(function (k) { return dm.indexOf(k) < 0; }); } }
    if (pk.length) { var recs = [];
      for (var i = 0; i < pk.length; i++) { var it = V.items[pk[i]]; if (!it) continue; sent[pk[i]] = V.pend[pk[i]]; recs.push({ k: st.pre + pk[i], u: V.pend[pk[i]], d: 0, x: await enc(cfg.key, JSON.stringify(it)) }); }
      if (recs.length) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, sync: { dev: "eval", recs: recs } }) });
      await new Promise(function (r) { setTimeout(r, 1200); });
      /* l'attente n'est levée que pour ce que le script confirme avoir reçu ; le reste repart au prochain tour */
      var want = {}, cf = null; Object.keys(sent).forEach(function (k) { want[st.pre + k] = sent[k]; });
      try { cf = recs.length ? await confirmes(cfg, want) : {}; } catch (e) { cf = null; }
      V = stLd(st.key); V.essais = V.essais || {};
      Object.keys(sent).forEach(function (k) { if (V.pend[k] !== sent[k]) return; /* modifié entre-temps : reste en attente */
        if (cf === "ancien" || (cf && cf[st.pre + k])) { delete V.pend[k]; delete V.essais[k]; return; }
        V.essais[k] = (V.essais[k] || 0) + 1; if (V.essais[k] >= ESSAIS_MAX) { delete V.pend[k]; delete V.essais[k]; abandon(st.key); } });
      pk.forEach(function (k) { if (!V.items[k] && V.pend[k]) { delete V.pend[k]; delete V.essais[k]; } }); /* élément disparu : plus rien à envoyer */
      jsetS(st.key, V); }
    var ch = false;
    if (st.pushOnly) return;
    for (var loop = 0; loop < 20; loop++) {
      V = stLd(st.key); var r = await jsonp(cfg, { pull: 1, since: V.since || 0, pre: st.pre });
      if (!r || !r.keyOk || !r.sync) break;
      var L = r.recs || [];
      for (var j = 0; j < L.length; j++) { var k = String(L[j][1]); if (k.indexOf(st.pre) !== 0 || +L[j][3]) continue; var id = k.slice(st.pre.length);
        try { var o = JSON.parse(await dec(cfg.key, L[j][4])), cur = V.items[id];
          /* 30/11/2026 : magasin avec fusion (relevés des notes du carnet, eps-ref.js) : on fusionne au lieu de garder le plus récent ;
             si la fusion apporte quelque chose que l'autre appareil n'a pas, elle repart (nouvelle date) pour que tous convergent */
          if (st.merge && cur) { var mg = null; try { mg = st.merge(cur, o); } catch (e2) { mg = null; }
            if (mg) { var sm = JSON.stringify(mg), sc = JSON.stringify(cur), so = JSON.stringify(o);
              if (sm !== sc) { if (sm !== so) { mg.u = Math.max(Date.now(), (o.u || 0) + 1, (cur.u || 0) + 1); V.pend[id] = mg.u; } else if (V.pend[id]) delete V.pend[id]; V.items[id] = mg; ch = true; }
              else if (V.pend[id] && sm === so) delete V.pend[id];
              continue; } }
          if (V.pend[id] && (!o.u || V.pend[id] >= o.u)) continue;
          if (!cur || (o.u || 0) > (cur.u || 0)) { V.items[id] = o; ch = true; } } catch (e) {} }
      V.since = L.length ? +L[L.length - 1][0] : Math.max(V.since || 0, +r.seq || 0); jsetS(st.key, V);
      if (!r.more) break;
    }
    if (ch && st.onChange) try { st.onChange(); } catch (e) {}
  }
  function jsetS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* 📶 retour du réseau : envoi tout de suite (sans attendre le prochain tour) */
  window.addEventListener("online", function () { clearTimeout(timer); timer = setTimeout(sync, 1500); });
  function sched() { clearTimeout(timer); timer = setTimeout(sync, document.visibilityState === "hidden" ? 60000 : 20000); }
  function fire() { try { window.dispatchEvent(new CustomEvent("epsd-change")); } catch (e) {} draw(); }
  function put(it) { it.upd = Date.now(); D.items[it.id] = it; D.pend[it.id] = stamp(); sv(D); fire(); setTimeout(sync, 200); }
  function remove(id) { var it = D.items[id]; if (!it) return; it.del = 1; put(it); }
  window.addEventListener("storage", function (e) { if (e.key === KD) { D = ld(); fire(); } });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") setTimeout(sync, 300); });

  /* -------- listes de classes déjà présentes sur la tablette (toutes applications) -------- */
  function rosters() {
    var R = {};
    function addC(c) { c = String(c || "").trim(); if (!c) return null; var n = norm(c); for (var k in R) if (norm(k) === n) return k; R[c] = []; return c; }
    function addE(c, name) { c = addC(c); name = String(name || "").replace(/\s+/g, " ").trim(); if (!c || !name) return; if (!R[c].some(function (x) { return nkey(x) === nkey(name); })) R[c].push(name); }
    try { var rv = JSON.parse(localStorage.getItem("relais-vitesse-data-v3") || "null"); (rv && rv.classes || []).forEach(function (c) { addC(c.name); (c.eleves || []).forEach(function (e) { addE(c.name, (e.prenom || "") + " " + (e.nom || "")); }); }); } catch (e) {}
    try { (JSON.parse(localStorage.getItem("escalade.cl") || "[]") || []).forEach(function (c) { addC(c.nom); (c.el || []).forEach(function (n) { addE(c.nom, n); }); }); } catch (e) {}
    try { var ac = JSON.parse(localStorage.getItem("acro.cache.v1") || "{}") || {}; (ac.__classes || []).forEach(function (c) { var nm = typeof c === "string" ? c : (c && (c.classe || c.nom || c.name)); addC(nm); (ac["st|" + norm(nm)] || []).forEach(function (s) { addE(nm, (s.prenom || "") + " " + (s.nom || "")); }); }); } catch (e) {}
    all().forEach(function (x) { addE(x.classe, x.nom); });
    return new Promise(function (res) {
      try {
        var q = indexedDB.open("orienrun", 1);
        q.onupgradeneeded = function () { try { q.result.createObjectStore("kv"); } catch (e) {} };
        q.onerror = function () { res(R); };
        q.onsuccess = function () {
          try {
            var g = q.result.transaction("kv").objectStore("kv").get("classes");
            g.onsuccess = function () { var C = g.result || {}; Object.keys(C).forEach(function (c) { addC(c); (C[c] || []).forEach(function (n) { addE(c, n); }); }); res(R); };
            g.onerror = function () { res(R); };
          } catch (e) { res(R); }
        };
      } catch (e) { res(R); }
    });
  }

  /* -------- interface -------- */
  var css = "#epsd-pill{position:fixed;z-index:2147482999;left:calc(64px + env(safe-area-inset-left,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));display:none;align-items:center;gap:6px;height:38px;padding:0 14px;border-radius:999px;border:0;background:#C0392B;color:#fff;font:700 15px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)}" +
    "#epsd-pill.on{display:flex}" +
    "[data-eps-bar]{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}" +
    "[data-eps-bar] .epsb{position:relative;height:40px;min-width:40px;padding:0 12px;border-radius:10px;border:1.5px solid #3A3F47;background:transparent;color:#D5D8DE;font:700 14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
    "[data-eps-bar] .epsb:active{background:#ffffff14}[data-eps-bar] .epsb svg{width:20px;height:20px;flex:none}" +
    "#eps-home.eps-homei{position:relative;flex:none;height:40px;min-width:40px;padding:0 10px;margin:0 2px;border-radius:8px;border:1.5px solid rgba(255,255,255,.35);background:transparent;color:inherit;font:700 14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;-webkit-user-select:none;user-select:none}" +
    "#eps-home.eps-homei.lt{border-color:#C9C4B8;color:#1B1E24}#eps-home.eps-homei svg{width:20px;height:20px;flex:none}#eps-home.eps-homei span{display:none}@media print{#eps-home{display:none!important}}" +
    "[data-eps-bar] #epsd-pill{position:static;height:40px;border-radius:10px;box-shadow:none;padding:0 12px}" +
    "@media (max-width:620px){[data-eps-bar] .epsb span:not(.eps-e):not(.eps-et):not(:has(svg)){display:none}}@media (max-width:620px){.pp-hs{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch}.pp-hs>button{flex:0 0 112px!important;min-width:112px!important}.epst-nav:not(.in-bar){flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none}.epst-nav:not(.in-bar)>*{flex-shrink:0!important}}" +
    ".epsd-ov{position:fixed;inset:0;z-index:2147483250;background:rgba(27,30,36,.55);display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}.epsd-ov.eps-sigdd{background:rgba(20,23,28,.25);align-items:flex-start;justify-content:flex-end;padding:56px 14px 14px}.epsd-ov.eps-sigdd .epsd-box{border-radius:0!important;width:400px;max-width:100%;max-height:calc(100vh - 70px);overflow:auto;padding:0!important;border-top:4px solid #6A3FA0;box-shadow:0 10px 30px rgba(0,0,0,.3)}.epsd-ov.eps-sigdd .epsd-box>h2{font-size:16px!important;padding:12px 14px 0}.epsd-ov.eps-sigdd .epsd-box>p.m,.epsd-ov.eps-sigdd .epsd-box>.m,.epsd-ov.eps-sigdd .epsd-box>label{padding:0 14px}.epsd-ov.eps-sigdd [data-ter]{margin:0 14px 8px!important}.epsd-ov.eps-sigdd [data-sgl]{gap:0!important;margin:6px 0!important;border-top:1px solid #E3E5E8}.epsd-ov.eps-sigdd [data-sgl] button{border-radius:0!important;border:0!important;border-bottom:1px solid #E3E5E8!important;background:#fff!important;min-height:48px!important;font-size:16px!important;font-weight:600}.epsd-ov.eps-sigdd [data-sgl] button:active{background:#F2F3F5!important}.epsd-ov.eps-sigdd input{border-radius:0!important}.epsd-ov.eps-sigdd .epsd-box>div:has(input[data-t]){padding:0 14px}.epsd-ov.eps-sigdd .epsd-b2,.epsd-ov.eps-sigdd .epsd-act button{border-radius:0!important}.epsd-ov.eps-sigdd .epsd-act{padding:8px 14px 12px}.epsd-ov.eps-sigdd label{display:flex!important;align-items:center;gap:10px;margin:8px 0 0!important}.epsd-ov.eps-sigdd label input{width:22px!important;height:22px!important;min-height:0!important;flex:none;margin:0}.epsd-ov.eps-sigdd .epsd-box>p.m:last-of-type{display:none}" +
    ".epsd-box{background:#fff;color:#1B1E24;border-radius:20px;width:min(720px,100%);max-height:92vh;overflow:auto;padding:22px 24px;box-shadow:0 10px 40px rgba(0,0,0,.3)}" +
    ".epsd-box h3{margin:0 0 6px;font-size:24px;font-weight:900}.epsd-box .m{color:#6A6F78;font-size:15px;margin:0 0 12px}" +
    ".epsd-cls{margin-top:12px;font-weight:800;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#6A6F78}" +
    ".epsd-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:#FDF0EE;margin-top:6px;font-size:17px}" +
    ".epsd-row b{flex:1}.epsd-row span{color:#9C2B10;font-weight:700;font-size:15px}.epsd-row small{color:#6A6F78}" +
    ".epsd-row button{border:0;background:#fff;border-radius:10px;width:40px;height:40px;font-size:18px}" +
    ".epsd-chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}" +
    ".epsd-chips button{min-height:46px;padding:0 16px;border-radius:999px;border:2px solid #E2DDD2;background:#FBFAF7;font:700 17px system-ui,sans-serif;color:#1B1E24}" +
    ".epsd-chips button.on{border-color:#C0392B;background:#FDF0EE;color:#9C2B10}" +
    ".epsd-in{width:100%;height:48px;border-radius:12px;border:2px solid #E2DDD2;background:#FBFAF7;font:500 17px system-ui,sans-serif;padding:0 12px;color:#1B1E24}" +
    ".epsd-lab{display:block;font-weight:800;font-size:14px;color:#6A6F78;margin:14px 0 6px}" +
    ".epsd-b2{min-height:44px;padding:0 14px;border-radius:12px;border:2px solid #E6E1D6;background:#fff;color:#14171C;font:800 15px system-ui,sans-serif;cursor:pointer}.epsd-b2:active{transform:scale(.98)}" +
    ".epsd-win{position:fixed;inset:0;z-index:2147483100;background:#F5F3EE;color:#1B1E24;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    ".epsd-wtop{display:flex;align-items:center;gap:10px;padding:10px 18px;background:#fff;border-bottom:1.5px solid #E6E1D6}.epsd-wtop b{flex:1;font-size:19px;font-weight:900}" +
    ".epsd-wtop button{height:44px;padding:0 16px;border-radius:12px;border:2px solid #1B1E24;background:#fff;font:800 16px system-ui,sans-serif;color:#1B1E24;cursor:pointer}" +
    ".epsd-wbody{flex:1;overflow:auto;padding:14px 18px 30px}.epsd-win .epsd-box{width:100%;max-height:none;overflow:visible;margin:0 auto;box-shadow:none;border:1.5px solid #E6E1D6;border-radius:16px}" +
    ".epst-dock.epsd-win>.epsd-wtop{display:none!important}.epsd-ok{color:#1E7B45;font-weight:700}" +
    ".epsd-cpw{display:flex;gap:8px;align-items:stretch}.epsd-cpw textarea{flex:1;min-width:0;margin:0!important}.epsd-cp{flex:none;width:auto;min-width:96px;margin:0;padding:0 12px;border-radius:10px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui,sans-serif;color:#14171C;cursor:pointer}.epsd-cp.ok{border-color:#1E7B45;color:#1E7B45}" +
    ".epsd-gn{height:34px;padding:0 10px;border-radius:999px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui,sans-serif;color:#14171C;cursor:pointer;flex:none;width:auto;margin:0}" +
    ".epsd-one{height:34px;padding:0 10px;border-radius:10px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;flex:none;width:auto;margin:0}.epsd-cnt{font-size:12px;color:#6A6F78;text-align:right;margin-top:2px}.epsd-cnt.over{color:#B42318;font-weight:700}" +
    ".epsd-mots{font-size:12.5px;color:#5B4A12;background:#FFF8D6;border-left:3px solid #E0B400;padding:3px 8px;margin-top:4px;border-radius:3px}.epsd-mots button{border:0;background:none;cursor:pointer;font-size:12px;padding:0 4px;width:auto;margin:0;height:auto}" +
    ".epsd-vr{margin-top:8px;border:1.5px solid #C9C2B3;border-radius:6px;overflow:hidden;background:#FAF8F3}.epsd-vh{display:flex;gap:10px;align-items:center;padding:6px 10px;background:#EFEBE2}.epsd-vh .m{flex:1;font-size:12.5px}.epsd-vh button{width:auto;height:28px;margin:0;padding:0 10px;border:1px solid #C9C2B3;border-radius:4px;background:#fff;cursor:pointer}" +
    ".epsd-v{display:block;width:100%;margin:0;text-align:left;padding:8px 12px;border:0;border-top:1px solid #DDD6C8;border-radius:0;background:#fff;font:14px/1.4 system-ui,sans-serif;cursor:pointer;height:auto}.epsd-v:hover{background:#EEF6EF}.epsd-v b{display:block;font-size:12px;color:#5A6270;margin-bottom:2px}.epsd-v span{display:block}.epsd-v small{display:block;text-align:right;color:#1F7A3A;font-weight:700;margin-top:2px}.epsd-v small.over{color:#B42318}.epsd-v.w{cursor:default;color:#6A6F78}.epsd-v.w:hover{background:#fff}" +
    ".epsd-vre{display:block;width:100%;margin:0;height:36px;border:0;border-top:1px solid #DDD6C8;border-radius:0;background:#EFEBE2;font:700 13px system-ui,sans-serif;cursor:pointer}" +
    ".epsd-act{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.epsd-act button{height:50px;padding:0 20px;border-radius:14px;border:2px solid #1B1E24;background:#fff;font:800 17px system-ui,sans-serif;color:#1B1E24}" +
    ".epsd-act .p{background:#C0392B;border-color:#C0392B;color:#fff}.epsd-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}" +
    ".epsd-steps{display:flex;gap:8px;margin:4px 0 8px;font-weight:800;font-size:14px;color:#6A6F78}.epsd-steps .on{color:#C0392B}" +
    "@media print{#epsd-pill{display:none!important}}";
  function addCss() { var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); }
  var pill = null;
  /* classe affichée dans l'application (facultatif) : window.epsCurrentClass() → {nom, eleves:["Prénom Nom", …]}.
     La pastille compte alors seulement les dispensés de cette classe (même classe, ou élève présent dans sa liste) ; la liste permet de voir tous les autres. */
  function curClass() { try { var c = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); return c && c.nom ? c : null; } catch (e) { return null; } }
  function inClass(x, cc) { if (x.classe && norm(x.classe) === norm(cc.nom)) return true; var k = nkey(x.nom); return (cc.eleves || []).some(function (e) { return nkey(e) === k; }); }
  function draw() {
    if (!pill) return;
    var all0 = activeOn(), cc = curClass(), n = cc ? all0.filter(function (x) { return inClass(x, cc); }).length : all0.length;
    pill.classList.toggle("on", n > 0 && !HUB && pillTeach()); /* mode enseignant seulement ; classe choisie : ses dispensés uniquement, sinon tous */
    stT(pill, "🩹 " + n); /* logo + nombre ; le détail est dans l'infobulle et la liste */
    var ptx = n + " élève" + (n > 1 ? "s" : "") + " dispensé" + (n > 1 ? "s" : "") + " aujourd'hui" + (cc ? " (" + cc.nom + ")" : ""); stTi(pill, ptx); stA(pill, "aria-label", ptx);
    var hc = document.getElementById("epsd-hubcount");
    if (hc) stT(hc, !hubTeach() ? "Mode enseignant pour voir les dispenses" : n ? n + " élève" + (n > 1 ? "s" : "") + " dispensé" + (n > 1 ? "s" : "") + " aujourd'hui" : "Aucun élève dispensé aujourd'hui");
  }
  /* 🪟 Fenêtre plein écran, PAS un pop-up (demande de l'enseignant, 27/11/2026 : « je risque de cliquer à côté et ça ne va pas se sauvegarder ») :
     aucun fond à toucher, rien ne se ferme par un appui à côté ; seul « ✕ Fermer » la cache (contenu et travail en cours gardés, la même
     fenêtre revient à la réouverture). Dans une appli d'activité, elle se range sous le bandeau comme .lc-ov (AUTO d'eps-shell.js).
     À utiliser pour tout écran où l'on saisit ou génère quelque chose de long. */
  function win(id, titre, html) {
    var w = document.createElement("div"); w.id = id; w.className = "epsd-win";
    w.innerHTML = '<div class="epsd-wtop"><b>' + titre + '</b><button type="button" data-x>✕ Fermer</button></div><div class="epsd-wbody"><div class="epsd-box">' + html + "</div></div>";
    w.querySelector(".epsd-wtop [data-x]").onclick = function () { w.style.display = "none"; };
    document.body.appendChild(w); return w;
  }
  /* 13/12/2026 (remarque de l'enseignant : l'import de liste des Réglages « se ferme après avoir renseigné la classe, et des fois elle reste ») :
     un appui à côté de la fenêtre la fermait toujours, même pour rentrer le clavier après la saisie ; et dans une appli, la fenêtre ouverte
     moins de 2,5 s après « Réglages communs » est rangée sous le bandeau (eps-shell.js run → look) : son fond ressemble alors à la page.
     Un appui à côté ne ferme plus : si un champ de saisie de la fenêtre a la main (l'appui sert à rentrer le clavier), si l'appui a commencé
     dans la fenêtre (glisser jusqu'au fond), si la fenêtre est rangée sous le bandeau (.epst-dock) ou si elle est marquée { keep: 1 }. */
  function overlay(html, opt) {
    var o = document.createElement("div"); o.className = "epsd-ov"; o.innerHTML = '<div class="epsd-box">' + html + "</div>";
    var bg = false, saisie = function () { var a = document.activeElement; return !!(a && a !== o && o.contains(a) && (a.tagName === "TEXTAREA" || a.isContentEditable || (a.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|file|range|color|image|hidden)$/i.test(a.type || "")))); };
    o.addEventListener("pointerdown", function (e) { bg = e.target === o && !saisie(); }, true);
    o.addEventListener("click", function (e) { var dehors = e.target === o && bg; bg = false;
      if (e.target.closest("[data-x]") || (dehors && !(opt && opt.keep) && !o.classList.contains("epst-dock"))) o.remove(); });
    document.body.appendChild(o); return o;
  }
  function byClass(L) { var g = {}; L.forEach(function (x) { (g[x.classe || "Sans classe"] = g[x.classe || "Sans classe"] || []).push(x); }); return g; }
  function listHTML(L, admin) {
    if (!L.length) return '<p class="m">Aucun élève.</p>';
    var g = byClass(L), h = "";
    Object.keys(g).sort().forEach(function (c) {
      h += '<div class="epsd-cls">' + esc(c) + "</div>";
      g[c].sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr"); }).forEach(function (x) {
        h += '<div class="epsd-row"><b>' + esc(x.nom) + "</b><span>" + (admin ? (x.ty === "partiel" ? "Inapte partiel · " : "Inapte total · ") : "") + esc(label(x)) + "</span>" + (admin && x.motif ? "<small>" + esc(x.motif) + "</small>" : "") + (admin ? '<button data-del="' + esc(x.id) + '" aria-label="Supprimer">🗑</button>' : "") + "</div>";
      });
    });
    return h;
  }
  /* vue pour tous (dans chaque application) : qui est dispensé, jusqu'à quand — sans le motif */
  function showList(ev, everyone) { var cc = everyone === true ? null : curClass(); dispOpen({ cls: cc ? cc.nom : "" }); }
  function addDays(iso, n) { var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  /* code enseignant : le même que celui de Relais Vitesse */
  function hashCode(c) { var h = 5381, s = "relais:" + c; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
  var unlockedUntil = 0;
  /* mode enseignant : celui de l'application (window.epsIsTeacher), ou celui de la page d'accueil (code enseignant) */
  /* 🩹 pastille des dispensés : jamais vue par un élève (30/11/2026, remarque de l'enseignant). Appli qui a son propre mode enseignant
     (window.epsIsTeacher) : seulement quand il est ouvert — le mode commun (eps.teach.until) peut rester valable alors que la tablette
     est repassée en mode élève ; jamais dans la 👁 vue élève ; applis sans mode propre (Basket, Step, outils…) : mode enseignant commun. */
  function pillTeach() { if (window.EPS_VUE_ELEVE) return false;
    if (typeof window.epsIsTeacher === "function") { try { return !!window.epsIsTeacher(); } catch (e) { return false; } } return hubTeach(); }
  function hubTeach() { try { return Date.now() < +(localStorage.getItem("eps.teach.until") || 0); } catch (e) { return false; } }
  setInterval(function () { try { draw(); } catch (e) {} }, 2000);
  function isTeacher() { try { if (typeof window.epsIsTeacher === "function" && window.epsIsTeacher()) return true; } catch (e) {} return HUB && hubTeach(); }
  function setHubTeach(on) { try { localStorage.setItem("eps.teach.until", on ? String(Date.now() + (rget().teachMin || 60) * 60000) : "0"); } catch (e) {} applyTeach(); }
  function applyTeach() {
    var t = isTeacher();
    try { placeUpd(); } catch (e) {}
    document.querySelectorAll("[data-eps-teach]").forEach(function (el) { el.style.display = t ? "" : "none"; });
    try { document.documentElement.classList.toggle("eps-teach", !!t); } catch (e) {}
    var b = document.getElementById("eps-teachbtn"); if (b) { b.textContent = innerWidth < 620 && HUB ? "🔓" : innerWidth < 1100 ? "🔓 Quitter" : "🔓 Quitter le mode enseignant"; /* 04/12/2026 : libellé court sur tablette, le titre de l'accueil garde sa place */ b.title = "Quitter le mode enseignant"; b.style.display = t ? "" : "none"; }
    try { applyReg(); } catch (e) {}
  }
  function askCode() {
    if (Date.now() < unlockedUntil || hubTeach()) return Promise.resolve(true);
    var stored = null; try { stored = JSON.parse(localStorage.getItem("relais-vitesse-code-v1") || "null"); } catch (e) {}
    var pin = window.epsPin || epsPin;
    function done() { unlockedUntil = Date.now() + 10 * 60000; setHubTeach(true); return true; }
    if (stored) return pin({ title: "🔒 Code enseignant", len: 4, check: function (v) { return hashCode(v) === stored; } }).then(function (v) { return v === null ? false : done(); });
    return pin({ title: "🔒 Crée ton code enseignant", text: "4 chiffres, pour toutes les applications.", len: 4 }).then(function (v) {
      if (v === null) return false;
      return pin({ title: "🔒 Confirme le code", text: "Tape le même code une 2e fois.", len: 4, check: function (w) { return w === v || "Les deux codes sont différents."; } }).then(function (w) {
        if (w === null) return false;
        try { localStorage.setItem("relais-vitesse-code-v1", JSON.stringify(hashCode(v))); } catch (e) {}
        return done();
      });
    });
  }

  /* ================= Import d'une liste d'élèves (page d'accueil, mode enseignant) ================= */
  function loadX() {
    if (window.XLSX) return Promise.resolve(window.XLSX); if (window.epsLoadXLSX) return epsLoadXLSX();
    return new Promise(function (res, rej) { var sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; sc.onload = function () { res(window.XLSX); }; sc.onerror = function () { rej(new Error("x")); }; document.head.appendChild(sc); });
  }
  function readRows(file) {
    var low = file.name.toLowerCase();
    if (/\.(csv|txt)$/.test(low)) return file.arrayBuffer().then(function (b) { var t = new TextDecoder("utf-8").decode(b); if (t.indexOf("�") >= 0) t = new TextDecoder("windows-1252").decode(b); return t.split(/\r?\n/).map(function (l) { return l.split(/[;\t,]/).map(function (c) { return String(c).trim().replace(/^"([\s\S]*)"$/, "$1").replace(/""/g, "\"").trim(); }); }); });
    return Promise.all([loadX(), file.arrayBuffer()]).then(function (a) { var wb = a[0].read(a[1], { type: "array" }); return a[0].utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: "" }); });
  }
  function cap(w) { return w.toLowerCase().replace(/(^|[\s'-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  /* « DUPONT Marie » ou « Marie Dupont » → {nom, prenom} */
  function splitFull(t) {
    var w = String(t).replace(/\s+/g, " ").trim().split(" "); if (!w[0]) return null;
    var up = function (x) { return x.length > 1 && x === x.toUpperCase() && x !== x.toLowerCase(); };
    var i = 0; while (i < w.length - 1 && up(w[i])) i++;
    if (i > 0) return { nom: w.slice(0, i).join(" "), prenom: cap(w.slice(i).join(" ")) };
    if (w.length === 1) return { nom: "", prenom: w[0] };
    return { prenom: w[0], nom: w.slice(1).join(" ") };
  }
  function parseList(rows) {
    rows = (rows || []).map(function (r) { return Array.prototype.map.call(r || [], function (v) { return String(v == null ? "" : v).trim(); }); }).filter(function (r) { return r.some(Boolean); });
    var h = -1, iN = -1, iP = -1, iF = -1, iC = -1, iS = -1; /* iS : colonne « Sortie » de l'export Pronote (élève sorti de la classe, date passée = écarté, 18/12/2026) */
    for (var r = 0; r < Math.min(rows.length, 12) && h < 0; r++) {
      rows[r].forEach(function (c, j) { var n = norm(c);
        if (/^(nom|nom de famille|nom eleve|nom de l eleve)$/.test(n)) iN = j;
        else if (/^prenom/.test(n)) iP = j;
        else if (/^(eleve|eleves|nom prenom|prenom nom|nom et prenom|nom et prenoms|identite|nom complet)$/.test(n)) iF = j;
        else if (/^(classe|division|classe eleve)$/.test(n)) iC = j;
        else if (/^(sortie|date de sortie)$/.test(n)) iS = j; });
      if (iN >= 0 || iF >= 0 || iP >= 0) h = r; else { iC = -1; iS = -1; }
    }
    var out = [], seen = {};
    var td = new Date(); td = td.getFullYear() + "-" + String(td.getMonth() + 1).padStart(2, "0") + "-" + String(td.getDate()).padStart(2, "0");
    rows.slice(h + 1).forEach(function (r) {
      var e = null;
      if (iS >= 0) { var ms = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(r[iS] || ""); if (ms && ms[3] + "-" + ms[2].padStart(2, "0") + "-" + ms[1].padStart(2, "0") <= td) return; }
      if (iN >= 0 || iP >= 0) { var nm = iN >= 0 ? r[iN] : "", pr = iP >= 0 ? r[iP] : ""; if (nm && !pr && iP < 0) e = splitFull(nm); else if (nm || pr) e = { nom: nm, prenom: pr }; }
      else e = splitFull(iF >= 0 ? r[iF] : r[0]);
      if (!e || !(e.nom || e.prenom) || /^(total|effectif)/i.test(e.nom + e.prenom)) return;
      e.classe = iC >= 0 ? (r[iC] || "") : "";
      var k = nkey(e.prenom + " " + e.nom); if (seen[k]) return; seen[k] = 1; out.push(e);
    });
    return out;
  }
  /* identifiant de classe tiré du nom (même calcul que dans Escalade) : la même classe importée sur plusieurs tablettes a le même identifiant */
  function clsId(n) { var h = 5381, t = String(n).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " "); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return "n" + (h >>> 0).toString(36); }
  function freeId(list, id) { return list.some(function (x) { return x.id === id; }) ? "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) : id; }
  function full(e) { return (e.prenom + " " + e.nom).replace(/\s+/g, " ").trim(); }
  var TARGETS = [["esc", "Escalade"], ["rel", "Relais Vitesse"], ["ori", "Course d'orientation"], ["vol", "Volley-ball"], ["bad", "Badminton"], ["dan", "Danse"], ["acro", "Acrosport"]];
  /* Danse (évaluation CA3) : localStorage « danse-eps-v1 » = {classes:[{id,nom,eleves:[{id,nom,prenom,groupeId,ev,comm,statut}],groupes}], classeId, …} (grille et réglages créés par l'application) */
  function toDan(cl, L) {
    var D = jget("danse-eps-v1", null); if (!D || typeof D !== "object") D = { classes: [] };
    D.classes = (D.classes || []).filter(function (c) { return !(c.nom === "Ma classe" && !(c.eleves || []).length); });
    var c = D.classes.filter(function (x) { return norm(x.nom) === norm(cl); })[0], n = 0;
    if (!c) { c = { id: freeId(D.classes, clsId(cl)), nom: cl, eleves: [], groupes: [] }; D.classes.push(c); }
    L.forEach(function (e) { if (c.eleves.some(function (x) { return nkey(x.prenom + " " + x.nom) === nkey(e.prenom + " " + e.nom); })) return;
      c.eleves.push({ id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: e.nom, prenom: e.prenom, groupeId: "", ev: {}, comm: "", statut: "" }); n++; });
    D.classeId = c.id; localStorage.setItem("danse-eps-v1", JSON.stringify(D)); return n;
  }
  /* Volley-ball (évaluation) : localStorage « eps_volley_eval_v1 » = {bareme, classes:[{id,nom,eleves:[{id,nom,prenom,ev,choix,statut,comment}]}], cur} (le barème est créé par l'application) */
  function h32v(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); } /* même identifiant d'élève que dans l'appli Volley */
  function toVol(cl, L) {
    var V = jget("eps_volley_eval_v1", null); if (!V || typeof V !== "object") V = { classes: [], cur: 0 };
    V.classes = (V.classes || []).filter(function (c) { return !(c.nom === "Ma classe" && !(c.eleves || []).length); });
    var c = V.classes.filter(function (x) { return norm(x.nom) === norm(cl); })[0], n = 0;
    if (!c) { c = { id: freeId(V.classes, clsId(cl)), nom: cl, eleves: [] }; V.classes.push(c); }
    L.forEach(function (e) { if (c.eleves.some(function (x) { return nkey(x.prenom + " " + x.nom) === nkey(e.prenom + " " + e.nom); })) return;
      c.eleves.push({ id: "e" + h32v(nkey(e.prenom + " " + e.nom) + "|" + c.id), nom: e.nom, prenom: e.prenom, ev: {}, choix: "4-4", statut: "", comment: "" }); n++; });
    c.eleves.sort(function (a, b) { return (a.nom + " " + a.prenom).localeCompare(b.nom + " " + b.prenom, "fr"); });
    V.cur = V.classes.indexOf(c); localStorage.setItem("eps_volley_eval_v1", JSON.stringify(V)); return n;
  }
  /* Badminton : localStorage « eps_badminton_v1 » = {voie, prof, tech, presets, classes:[{id,nom,voie,eleves:[{id,nom,prenom,ev,choix,statut,comment,rout}],matchs,poules}], cur} (grilles, séquence et situations créées par l'application) */
  function toBad(cl, L) {
    var V = jget("eps_badminton_v1", null); if (!V || typeof V !== "object") V = { classes: [], cur: 0 };
    V.classes = (V.classes || []).filter(function (c) { return !(c.nom === "Ma classe" && !(c.eleves || []).length && !Object.keys(c.matchs || {}).length); });
    var voie = V.voie === "pro" ? "pro" : "gt";
    var c = V.classes.filter(function (x) { return norm(x.nom) === norm(cl); })[0], n = 0;
    if (!c) { c = { id: freeId(V.classes, clsId(cl)), nom: cl, voie: window.epsVoie ? epsVoie(cl) : voie, eleves: [], matchs: {}, poules: {} }; V.classes.push(c); }
    L.forEach(function (e) { if (c.eleves.some(function (x) { return nkey(x.prenom + " " + x.nom) === nkey(e.prenom + " " + e.nom); })) return;
      c.eleves.push({ id: "e" + h32v(nkey(e.prenom + " " + e.nom) + "|" + c.id), nom: e.nom, prenom: e.prenom, ev: {}, choix: "4-4", statut: "", comment: "", rout: {} }); n++; });
    c.eleves.sort(function (a, b) { return (a.nom + " " + a.prenom).localeCompare(b.nom + " " + b.prenom, "fr"); });
    V.voie = c.voie || voie; V.cur = V.classes.indexOf(c); localStorage.setItem("eps_badminton_v1", JSON.stringify(V)); return n;
  }
  function toEsc(cl, L) {
    var a = []; try { a = JSON.parse(localStorage.getItem("escalade.cl") || "[]") || []; } catch (e) {}
    var c = a.filter(function (x) { return norm(x.nom) === norm(cl); })[0], n = 0;
    if (!c) { c = { id: freeId(a, clsId(cl)), nom: cl, el: [] }; a.push(c); }
    L.forEach(function (e) { var f = full(e); if (!c.el.some(function (x) { return nkey(x) === nkey(f); })) { c.el.push(f); n++; } });
    localStorage.setItem("escalade.cl", JSON.stringify(a)); return n;
  }
  function toRel(cl, L) {
    var D = null; try { D = JSON.parse(localStorage.getItem("relais-vitesse-data-v3") || "null"); } catch (e) {}
    if (!D || !D.classes) D = { classes: [], cur: null };
    var c = D.classes.filter(function (x) { return norm(x.name) === norm(cl); })[0], n = 0;
    if (!c) { c = { id: freeId(D.classes, clsId(cl)), name: cl, eleves: [], groupes: [], courses: [], lecons: [], curg: "all" }; D.classes.push(c); }
    var id = Math.max.apply(null, [-1].concat(c.eleves.map(function (e) { return +e.id || 0; }))) + 1;
    L.forEach(function (e) { if (c.eleves.some(function (x) { return norm(x.nom) === norm(e.nom) && norm(x.prenom) === norm(e.prenom); })) return;
      c.eleves.push({ id: id++, nom: e.nom, prenom: e.prenom, ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0, orig: { ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0 }, imported: true }); n++; });
    if (!D.cur) D.cur = c.id;
    localStorage.setItem("relais-vitesse-data-v3", JSON.stringify(D)); return n;
  }
  function toOri(cl, L) {
    return new Promise(function (res, rej) {
      var q = indexedDB.open("orienrun", 1);
      q.onupgradeneeded = function () { try { q.result.createObjectStore("kv"); } catch (e) {} };
      q.onerror = function () { rej(q.error); };
      q.onsuccess = function () {
        var db = q.result, st = db.transaction("kv", "readwrite").objectStore("kv"), g = st.get("classes");
        g.onsuccess = function () {
          var C = g.result || {}, key = Object.keys(C).filter(function (k) { return norm(k) === norm(cl); })[0] || cl, A = C[key] || [], n = 0;
          L.forEach(function (e) { var f = full(e); if (!A.some(function (x) { return nkey(x) === nkey(f); })) { A.push(f); n++; } });
          C[key] = A; var p = st.put(C, "classes"); p.onsuccess = function () { res(n); }; p.onerror = function () { rej(p.error); };
        };
        g.onerror = function () { rej(g.error); };
      };
    });
  }
  var ACRO_API = "https://script.google.com/macros/s/AKfycbzCW8b2vq-REokxUCdkbKyHf_nHJf4khfcCueu1AKKGlJVAiiSsiB7I-beOmjsUpE25Qg/exec";
  async function toAcro(cl, L) {
    var prof = {}; try { prof = JSON.parse(localStorage.getItem("acro.prof.v1") || "{}") || {}; } catch (e) {}
    var url = (prof.api || ACRO_API).trim(), code = "";
    try { var m = JSON.parse(localStorage.getItem("acro.codes.v1") || "{}") || {}; Object.keys(m).forEach(function (k) { if (norm(k) === norm(cl)) code = m[k]; }); } catch (e) {}
    var pw = await (window.epsPin || epsPin)({ title: "🔒 Mot de passe enseignant d'Acrosport", text: "Touche ABC pour les lettres.", min: 1, letters: true,
      check: async function (v) {
        try { var r = await fetch(url, { method: "POST", body: JSON.stringify({ action: "teacherCheck", teacher: v }), redirect: "follow" }); var j = await r.json(); return j.ok ? true : "Mot de passe incorrect."; }
        catch (e) { return "Pas de connexion internet."; } } });
    if (pw === null) throw new Error("annulé");
    var r = await fetch(url, { method: "POST", body: JSON.stringify({ action: "teacherSetStudents", teacher: pw, classe: cl, code: code, students: L.map(function (e) { return { nom: e.nom, prenom: e.prenom, classe: e.classe || "" }; }) }), redirect: "follow" });
    var j = await r.json(); if (!j.ok) throw new Error(j.error || "erreur");
    return j.count;
  }

  /* ================= Modifier les listes (page d'accueil) : renommer une classe, corriger ses élèves dans les applications ================= */
  function oriGet() {
    return new Promise(function (res) {
      try { var q = indexedDB.open("orienrun", 1); q.onupgradeneeded = function () { try { q.result.createObjectStore("kv"); } catch (e) {} };
        q.onerror = function () { res({}); };
        q.onsuccess = function () { try { var g = q.result.transaction("kv").objectStore("kv").get("classes"); g.onsuccess = function () { res(g.result || {}); }; g.onerror = function () { res({}); }; } catch (e) { res({}); } };
      } catch (e) { res({}); }
    });
  }
  function oriPut(C) {
    return new Promise(function (res, rej) { var q = indexedDB.open("orienrun", 1); q.onupgradeneeded = function () { try { q.result.createObjectStore("kv"); } catch (e) {} };
      q.onerror = function () { rej(q.error); }; q.onsuccess = function () { var p = q.result.transaction("kv", "readwrite").objectStore("kv").put(C, "classes"); p.onsuccess = function () { res(); }; p.onerror = function () { rej(p.error); }; }; });
  }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  async function allLists() {
    var M = {}, put = function (app, name, list) { var k = norm(name); if (!k) return; var x = M[k] || (M[k] = { name: name, apps: {} }); x.apps[app] = list; };
    (jget("escalade.cl", []) || []).forEach(function (c) { put("esc", c.nom, (c.el || []).slice()); });
    ((jget("relais-vitesse-data-v3", {}) || {}).classes || []).forEach(function (c) { put("rel", c.name, (c.eleves || []).map(full)); });
    var O = await oriGet(); Object.keys(O).forEach(function (k) { put("ori", k, (O[k] || []).slice()); });
    [["vol", "eps_volley_eval_v1"], ["bad", "eps_badminton_v1"], ["dan", "danse-eps-v1"]].forEach(function (a) {
      ((jget(a[1], {}) || {}).classes || []).forEach(function (c) { if (c.nom === "Ma classe" && !(c.eleves || []).length) return; put(a[0], c.nom, (c.eleves || []).map(full)); }); });
    /* Acrosport : classes de son Google Sheet (cache de la tablette) */
    try { var ac = jget("acro.cache.v1", {}) || {}; (ac.__classes || []).forEach(function (c) { var nm = typeof c === "string" ? c : (c && (c.classe || c.nom || c.name)); if (!nm) return;
      put("acro", nm, (ac["st|" + norm(nm)] || []).map(function (x) { return full({ prenom: x.prenom || "", nom: x.nom || "" }); })); }); } catch (e) {}
    /* listes communes : classes importées sur les autres tablettes ou dans une appli pas encore ouverte ici */
    try { if (window.EPSL) EPSL.items().forEach(function (o) { var k = norm(o.nom), x = M[k] || (o.old && M[norm(o.old)]); if (x && !M[k]) { M[k] = x; delete M[norm(o.old)]; x.name = o.nom; }
      put("com", o.nom, (o.el || []).slice()); }); } catch (e) {}
    return M;
  }
  /* après un import ou une modification ici : la liste finale part vers les autres tablettes */
  async function shareList(nom, old, apps, exact, off) {
    var M = await allLists(), x = M[norm(nom)]; if (!x && !exact) return;
    var names = exact ? exact.slice() : [];
    if (!exact) Object.keys(x.apps).forEach(function (a) { if (apps[a]) x.apps[a].forEach(function (n) { if (!names.some(function (y) { return nkey(y) === nkey(n); })) names.push(n); }); });
    var L = lld(), it = null;
    Object.keys(L.items).forEach(function (k) { var o = L.items[k]; if (o && !o.del && (norm(o.nom) === norm(old || nom) || norm(o.nom) === norm(nom))) it = it || o; });
    if (!it) { it = { id: clsId(nom), nom: nom, el: [], st: {}, rm: [] }; L.items[it.id] = it; }
    var keep = {}; names.forEach(function (n) { keep[nkey(n)] = 1; });
    it.rm = (it.rm || []).filter(function (k) { return !keep[k]; });
    if (exact) (it.el || []).forEach(function (n) { var k = nkey(n); if (!keep[k] && it.rm.indexOf(k) < 0) { it.rm.push(k); if (!it.demo) trKeep({ type: "Élève", label: n, sub: it.nom, el: { lid: it.id, nom: n } }); /* 🗑 corbeille */ } });
    else (it.el || []).forEach(function (n) { if (!keep[nkey(n)]) { names.push(n); keep[nkey(n)] = 1; } });
    /* ✏ orthographe corrigée (majuscule, accent, espaces, ordre NOM / prénom) : même clé d'élève, donc même profil partout ;
       seule l'écriture change (st = prénom / nom gardés), puis EPSL.apply la reporte dans chaque appli (demande de l'enseignant, 27/11/2026) */
    if (exact) { it.st = it.st || {}; names.forEach(function (n) { var k = nkey(n), s = it.st[k], sp = splitFull(n); if (!sp) return;
      var was = (it.el || []).filter(function (x) { return nkey(x) === k; })[0];
      if (was == null || was === n) return;
      /* garder le découpage prénom / nom déjà connu (noms composés) : on ne change que l'écriture de chaque partie */
      if (s) { var lo = function (x) { return norm(x).replace(/ /g, ""); }, W = n.replace(/\s+/g, " ").trim(), pf = function (part) { var t = lo(part); if (!t) return ""; for (var a = 0; a < W.length; a++) for (var b = W.length; b > a; b--) { var c = W.slice(a, b).trim(); if (lo(c) === t) return c; } return part; };
        it.st[k] = [pf(s[0] || ""), pf(s[1] || "")]; } else it.st[k] = [sp.prenom, sp.nom]; }); }
    it.old = old && norm(old) !== norm(nom) ? old : ""; it.nom = nom; it.el = names; it.ts = Date.now(); it.del = false;
    if (off) { it.off = off.slice(); it.man = 1; } /* activités choisies à la main : l'emploi du temps ne les change plus */
    L.pend[it.id] = stamp(); L.app[it.id] = JSON.stringify(it); lsv(L);
    applyLocal(); setTimeout(sync, 300);
  }
  /* activités des classes déduites de l'emploi du temps (appli EDT, enseignant choisi dans « Qui es-tu ? » ou nom de l'enseignant des réglages).
     Une classe dont les activités ont été choisies à la main dans Réglages (it.man) n'est jamais modifiée. */
  function actCode(a) { a = norm(a); if (/escalad/.test(a)) return "esc"; if (/relais|vitesse/.test(a)) return "rel"; if (/orientation|^co$|^co /.test(a)) return "ori"; if (/volley/.test(a)) return "vol"; if (/badminton|^bad/.test(a)) return "bad"; if (/danse/.test(a)) return "dan"; if (/acro/.test(a)) return "acro"; if (/basket/.test(a)) return "bk"; if (/biathlon/.test(a)) return "bia"; if (/natation|savoir.nager/.test(a)) return "nat"; if (/tennis.?de.?table|ping/.test(a)) return "tt"; if (/hand/.test(a)) return "hb"; if (/ultimate/.test(a)) return "ult"; if (/cross|^ct$/.test(a)) return "ct"; if (/^step/.test(a)) return "step"; return null; }
  function cmp(x) { return norm(x).replace(/ /g, ""); }
  function edtActs() {
    var D = (eget() || {}).data; if (!D || !D.R || !D.T) return null;
    var moi = edtMoiN(D);
    var ti = D.T.map(function (t) { return t[0]; }).indexOf(moi); if (ti < 0) return { moi: null, map: {} };
    var out = {};
    D.R.forEach(function (r) { if (r[3] !== ti) return; String(r[6] || "").split(",").forEach(function (t) { if (!t || /^[scou]$/.test(t)) return; var c = actCode((D.acts || [])[+t.split("~")[0].split(".")[0]]); if (c) (out[r[4]] = out[r[4]] || {})[c] = 1; }); });
    return { moi: moi, map: out };
  }

  /* créneaux de l'emploi du temps (appli EDT) d'un enseignant : prochains cours d'une classe (ou de toutes) pour une activité.
     → [{at, end, cls, act}] triés, ou null s'il n'y a pas d'emploi du temps sur la tablette. Vacances et jours fériés exclus. */
  /* 👤 enseignant de l'emploi du temps : window.epsEdtMoi d'eps-lists.js (prénom fixé dans le code, 15/12/2026), sinon ancien choix de l'appareil */
  function edtMoiN(D) { if (window.epsEdtMoi) return window.epsEdtMoi(D.T);
    var moi = null; try { moi = localStorage.getItem("eps.edt.moi"); } catch (e) {}
    if (!moi) { var prof = String(rget().prof || "").toLowerCase(); D.T.forEach(function (t) { if (!moi && prof && prof.indexOf(String(t[0]).toLowerCase()) >= 0) moi = t[0]; }); }
    return moi; }
  function edtMe(D) {
    var moi = edtMoiN(D);
    return D.T.map(function (t) { return t[0]; }).indexOf(moi);
  }
  function clsMatch(edtName, nom) { if (!nom) return true; var parts = [edtName].concat(String(edtName).split(/[\/+,&]| et /)); if (parts.some(function (p) { return p.trim() && cmp(p) === cmp(nom); })) return true; var al = aliasMap().m[cmp(edtName)]; return !!(al && al.indexOf(cmp(nom)) >= 0); }
  /* 🔗 classe de l'emploi du temps reliée à des listes d'élèves (13/12/2026, demande de l'enseignant : « TPRO » de l'emploi du temps = ses listes TMELEC et TTBMA) :
     eps.console.v1 (« cs| », synchronisé) : al|<nom EDT> {k:"al", edt, cls:[noms des listes]} ; lu par clsMatch, donc par tout ce qui suit l'emploi du temps
     (CCF, accueil, prochains cours, activités des classes). EPSD.edtAlias.get / set / list. */
  var ALC = { raw: 0, m: {}, n: {} };
  function aliasMap() { var raw = null; try { raw = localStorage.getItem("eps.console.v1"); } catch (e) {} if (raw === ALC.raw) return ALC; ALC.raw = raw; ALC.m = {}; ALC.n = {};
    try { var V = JSON.parse(raw || "null"), I = (V && V.items) || {}; Object.keys(I).forEach(function (k) { var o = I[k]; if (k.indexOf("al|") === 0 && o && !o.del && Array.isArray(o.cls) && o.cls.length) { ALC.m[k.slice(3)] = o.cls.map(cmp); ALC.n[k.slice(3)] = { edt: o.edt || k.slice(3), cls: o.cls.slice() }; } }); } catch (e) {} return ALC; }
  /* 🗓 01/12/2026 (demande de l'enseignant : « dans les applications, ne voir que les classes qui ont cette activité », avec une remarque quand elle n'a
     pas encore commencé ou qu'elle est finie) : période de l'activité pour une classe d'après MON emploi du temps → {a, b, n} (jours AAAA-MM-JJ), null sans
     emploi du temps, {n: 0} si la classe n'a pas cette activité. actEtat → {k: "encours" | "avenir" | "fini" | "sans", t: remarque} ; marge d'une semaine. */
  function actRange(nom, act) { var D = (eget() || {}).data; if (!D || !D.R || !D.T || !D.w || !nom || !act) return null; var ti = edtMe(D), a = "", b = "", n = 0, any = false;
    var RW = D.R.filter(function (r) { return clsMatch(r[4], nom); }), MW = ti >= 0 ? RW.filter(function (r) { return r[3] === ti; }) : []; if (MW.length) RW = MW;   /* mes cours de la classe ; sinon tous ses cours */
    RW.forEach(function (r) { any = true; var cells = String(r[6] || "").split(",");
      for (var w = 0; w < D.w.length; w++) { if ((D.vac || []).indexOf(w) >= 0 || (D.fer || []).some(function (x) { return x[0] === r[0] && x[1] === w; })) continue;
        var t = cells[w]; if (!t || /^[scou]$/.test(t)) continue; if (actCode((D.acts || [])[+t.split("~")[0].split(".")[0]]) !== act) continue;
        var d = new Date(D.w[w] + "T12:00:00"); d.setDate(d.getDate() + (+r[0] || 0)); var k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); n++; if (!a || k < a) a = k; if (!b || k > b) b = k; } });
    return any ? { a: a, b: b, n: n } : null; }
  function actEtat(nom, act) { var r = actRange(nom, act); if (!r) return null; var f = function (d) { return d.slice(8, 10) + "/" + d.slice(5, 7); }, t = today(), sh = function (d, j) { var x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + j); return x.toISOString().slice(0, 10); };
    if (!r.n) return { k: "sans", t: "pas cette activité à l'emploi du temps" };
    if (t < sh(r.a, -7)) return { k: "avenir", t: "commence le " + f(r.a), a: r.a, b: r.b };
    if (t > sh(r.b, 7)) return { k: "fini", t: "activité terminée le " + f(r.b), a: r.a, b: r.b };
    return { k: "encours", t: (t < r.a ? "commence le " + f(r.a) : "en cours") + " · jusqu'au " + f(r.b), a: r.a, b: r.b }; }
  /* 📅 Agenda Pronote pris en compte partout (07/12/2026, remarque de l'enseignant : « je t'ai envoyé le lien Pronote et tu affiches encore mes classes jeudi et
     vendredi alors que je suis absent ») : la copie de l'agenda (eps.edt.ical.v1 = {at, ev:[[début, fin, intitulé, catégories]]}, écrite par l'Emploi du temps et,
     depuis ce jour, relue aussi ici en mode enseignant : icalRefresh) dit quels cours n'ont pas lieu. icalOff(début, fin) → "Cours annulé" | "Classe absente" |
     "Absence" | "" pour un créneau ; edtSlots, l'accueil (Prochains cours, Cette semaine, ancienne carte du jour) n'affichent plus ces cours.
     ⚠ Mêmes mots que icKind() d'edt/index.html : à modifier ensemble. */
  var KIC = "eps.edt.ical.v1", KICS = "eps.icalcfg.v1", KICU = "eps.edt.ical.url", ICM = { raw: null, ev: [] };
  function icalEv() { var raw = null; try { raw = localStorage.getItem(KIC); } catch (e) {} if (raw === ICM.raw) return ICM.ev; ICM.raw = raw; ICM.ev = [];
    try { var C = JSON.parse(raw || "null"); if (C && Array.isArray(C.ev)) ICM.ev = C.ev.filter(function (e) { return Array.isArray(e) && icalKind(e); }); } catch (e) {} return ICM.ev; }
  function icalKind(e) { var t = String(e[2] || "") + " " + String(e[3] || ""); if (/Cours maintenu/i.test(t)) return "";
    return /Cours annul/i.test(t) ? "Cours annulé" : /Classe absente/i.test(t) ? "Classe absente" : /Abs(ence)?\.? (administrative|personnelle)|Prof\.? ?(\/ ?pers\.?)? ?absent|Enseignant absent/i.test(t) ? "Absence" : ""; }
  function icalOff(at, end) { var E = icalEv(); for (var i = 0; i < E.length; i++) if (E[i][0] < end && Math.max(E[i][1], E[i][0] + 60e3) > at) return icalKind(E[i]); return ""; }
  function icalUrl() { try { var V = JSON.parse(localStorage.getItem(KICS) || "null"), o = V && V.items && V.items.u; if (o && !o.del && o.v) return String(o.v); return localStorage.getItem(KICU) || ""; } catch (e) { return ""; } }
  function icalDate(v) { var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(v || ""); if (!m) return NaN; if (m[7]) return Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime(); }
  function icalParse(t) { var L = String(t).replace(/\r?\n[ \t]/g, "").split(/\r?\n/), E = [], c = null;
    L.forEach(function (l) { if (l === "BEGIN:VEVENT") c = {}; else if (l === "END:VEVENT") { if (c && c.s) E.push([c.s, c.e || c.s, c.t || "", c.c || ""]); c = null; } else if (c) { var i = l.indexOf(":"); if (i < 0) return; var k = l.slice(0, i).split(";")[0], v = l.slice(i + 1).replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
      if (k === "DTSTART") c.s = icalDate(v); else if (k === "DTEND") c.e = icalDate(v); else if (k === "SUMMARY") c.t = v; else if (k === "CATEGORIES") c.c = v; } });
    return E.filter(function (e) { return !isNaN(e[0]); }); }
  /* relue hors de l'Emploi du temps (qui a sa propre relecture) : mode enseignant, lien connu de l'appareil, copie de plus de 30 min ; jamais sur une tablette d'élèves */
  function icalRefresh(force) { if (icalRefresh.busy || appDir() === "edt" || !isTeacher()) return; var u = icalUrl(); if (!u) return; var at = 0; try { at = +(JSON.parse(localStorage.getItem(KIC) || "{}").at) || 0; } catch (e) {} if (!force && Date.now() - at < 30 * 60000) return;
    var save = function (t) { var E = icalParse(t); if (!E.length) throw 0; try { localStorage.setItem(KIC, JSON.stringify({ at: Date.now(), ev: E })); } catch (e) {} try { dispatchEvent(new Event("eps-edt")); } catch (e) {} };
    icalRefresh.busy = fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(save).catch(function () { return EPSD.ask({ ical: u }, 45000).then(function (r) { if (r && r.icalv && !r.icalErr) save(r.ical || ""); }); }).catch(function () {}).then(function () { icalRefresh.busy = null; }); }
  function edtSlots(nom, act, from, max) {
    var D = (eget() || {}).data; if (!D || !D.R || !D.T || !D.w) return null;
    var ti = edtMe(D), out = []; from = from || Date.now();
    D.R.forEach(function (r) {
      if (ti >= 0 && r[3] !== ti) return; if (!clsMatch(r[4], nom)) return;
      var cells = String(r[6] || "").split(",");
      for (var w = 0; w < D.w.length; w++) {
        if ((D.vac || []).indexOf(w) >= 0 || (D.fer || []).some(function (x) { return x[0] === r[0] && x[1] === w; })) continue;
        var t = cells[w]; if (!t || /^[scou]$/.test(t)) continue;
        var a = actCode((D.acts || [])[+t.split("~")[0].split(".")[0]]); if (act && a !== act) continue;
        var d = new Date(D.w[w] + "T00:00:00"); d.setDate(d.getDate() + (+r[0] || 0)); d.setHours(Math.floor(r[1]), Math.round((r[1] % 1) * 60), 0, 0);
        if (d.getTime() + (r[2] - r[1]) * 3600e3 < from) continue;
        if (icalOff(d.getTime(), d.getTime() + (r[2] - r[1]) * 3600e3)) continue; /* annulé, classe absente ou absence dans Pronote */
        out.push({ at: d.getTime(), end: d.getTime() + (r[2] - r[1]) * 3600e3, cls: r[4], act: a });
      }
    });
    out.sort(function (a, b) { return a.at - b.at; }); return out.slice(0, max || 40);
  }

  /* 📅 CCF de l'emploi du temps (13/12/2026, demande de l'enseignant : « depuis l'emploi du temps, identifier les dates des CCF ») : cases « c » (CCF)
     de mes cours ; l'activité est celle de la séquence que le CCF termine (cours précédents de la même ligne, sinon les suivants). → [{at, end, cls, act}] */
  function edtCcf(from, max) {
    var D = (eget() || {}).data; if (!D || !D.R || !D.T || !D.w) return [];
    var ti = edtMe(D), out = []; from = from == null ? Date.now() : from;
    D.R.forEach(function (r) {
      if (ti >= 0 && r[3] !== ti) return; var cells = String(r[6] || "").split(",");
      var actAt = function (w, dir) { for (var k = w + dir; k >= 0 && k < cells.length; k += dir) { var t = cells[k]; if (!t || /^[sou]$/.test(t)) continue; if (t === "c") continue; return actCode((D.acts || [])[+t.split("~")[0].split(".")[0]]); } return null; };
      for (var w = 0; w < D.w.length; w++) {
        if (cells[w] !== "c" || (D.vac || []).indexOf(w) >= 0) continue;
        var d = new Date(D.w[w] + "T00:00:00"); d.setDate(d.getDate() + (+r[0] || 0)); d.setHours(Math.floor(r[1]), Math.round((r[1] % 1) * 60), 0, 0);
        var end = d.getTime() + (r[2] - r[1]) * 3600e3; if (end < from) continue;
        /* 14/12/2026 : un CCF n'est plus caché par l'agenda Pronote (cours annulé, classe absente…) : il reste affiché avec la mention (off) */
        out.push({ at: d.getTime(), end: end, cls: r[4], act: actAt(w, -1) || actAt(w, 1), off: icalOff(d.getTime(), end) || "" });
      }
    });
    out.sort(function (a, b) { return a.at - b.at; }); return out.slice(0, max || 60);
  }

  /* ✅ « Tout est prêt ? » : contrôle avant la leçon, commun à toutes les applis (onglet Séquence).
     L'appli peut ajouter ses propres vérifications : window.epsCheck(classe, heure) → [{ok:true|false|null, t, d, fix:{label, go}}] */
  var CK_APP = { escalade: "esc", relais: "rel", volley: "vol", badminton: "bad", danse: "dan", acrosport: "acro", orientation: "ori", crosstraining: "ct", basket: "bk", biathlon: "bia", natation: "nat", tennistable: "tt", handball: "hb", ultimate: "ult", step: "step", ccf: null };
  function check() {
    var dir = (location.pathname.match(/\/eps-autonomie-numerique\/([^\/]+)\//) || [])[1] || "", code = CK_APP[dir];
    var o = overlay('<h3>✅ Tout est prêt pour la leçon ?</h3><div id="epsd-ck"><p class="m">Vérification…</p></div><div class="epsd-act"><button data-x>Fermer</button><button id="epsd-ckr">↻ Revérifier</button></div>');
    o.querySelector("#epsd-ckr").onclick = function () { run(); };
    var FIX = [];
    function line(ok, t, d, fix) { var i = fix ? FIX.push(fix) - 1 : -1;
      return '<div style="display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-top:1px solid #E6E1D6"><span style="font-size:20px;width:26px;text-align:center;color:' + (ok === true ? "#2E7D4F" : ok === false ? "#C0392B" : "#6A6F78") + '">' + (ok === true ? "✓" : ok === false ? "⚠" : "○") + '</span><div style="flex:1"><b>' + esc(t) + "</b>" + (d ? '<div class="m" style="margin:2px 0 0">' + esc(d) + "</div>" : "") + "</div>" + (i >= 0 ? '<button data-ckfix="' + i + '" style="white-space:nowrap;min-height:40px;padding:0 12px;border:1.5px solid #E6E1D6;border-radius:10px;background:#fff;font:700 14px system-ui;cursor:pointer">' + esc(fix.label) + "</button>" : "") + "</div>"; }
    function hh(t) { var d = new Date(t); return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); }
    function run() {
      FIX = []; var box = o.querySelector("#epsd-ck"), h = "", cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
      var S = code ? edtSlots(null, code, Date.now() - 45 * 60e3, 1) : null, next = S && S[0], cls = next ? next.cls : (cc && cc.nom) || "", at = next ? next.at : null;
      if (S === null) h += line(null, "Pas d'emploi du temps sur cette tablette", "Ouvre l'appli EDT en mode enseignant et choisis ton prénom : l'appli saura quel est ton prochain cours.");
      else if (!next) h += line(null, "Aucun cours à venir dans l'emploi du temps pour cette activité", cc && cc.nom ? "Vérifications faites pour la classe choisie : " + cc.nom + "." : "");
      else h += line(true, "Prochain cours : " + next.cls, hh(next.at) + (next.at <= Date.now() ? " (en cours)" : ""));
      if (window.EPSLC && cls) { var p = EPSLC.nextProg(cls), n = EPSLC.count(cls);
        if (p && (!at || Math.abs(p.at - at) < 3 * 3600e3)) h += line(true, "Fiche de leçon programmée", p.titre + " · " + hh(p.at) + " : elle s'ouvrira toute seule sur les tablettes.");
        else if (n) h += line(false, "Aucune fiche de leçon programmée pour ce cours", n + " fiche(s) validée(s) disponible(s).", { label: "📅 Programmer", go: function () { o.remove(); EPSLC.open("lec"); } });
        else h += line(null, "Pas de fiche de leçon pour cette classe", "Facultatif : les fiches s'affichent sur les tablettes élèves.", { label: "📝 Fiches", go: function () { o.remove(); EPSLC.open("lec"); } }); }
      if (cls) { var day = at ? new Date(at - new Date(at).getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : today(), dl = activeOn(day).filter(function (x) { return !x.classe || norm(x.classe) === norm(cls) || clsMatch(cls, x.classe); });
        h += line(null, dl.length ? dl.length + " dispensé(s) ce jour-là" : "Aucun dispensé saisi pour ce jour-là", dl.map(function (x) { return x.nom; }).join(", "), { label: "🩹 Dispenses", go: function () { o.remove(); try { manage(); } catch (e) {} } }); }
      if (cls) { var vo = window.epsVoie ? epsVoie(cls) : "";
        if (vo) h += line(null, (vo === "pro" ? "🛠 Voie professionnelle" : "🎓 Voie générale et technologique") + " : " + cls, vo === "pro" ? "Textes AFLP, barème CCF Bac pro, grille de la voie pro." : "Textes AFL, barème du bac général, grille de la voie générale.");
        var apd = abGet(cls), nP = 0; try { EPSL.items().forEach(function (it) { if (norm(it.nom) === norm(cls)) nP = EPSL.people(it).length; }); } catch (e) {}
        if (!at || new Date(at).toDateString() === new Date().toDateString()) h += apd ? line(true, "Appel fait : " + (nP - (apd.abs || []).length) + " présent(s)" + ((apd.abs || []).length ? ", absent(s) : " + apd.abs.join(", ") : ""), "Groupes, matériel et évaluations ne comptent que les présents.") : line(null, "Appel pas encore fait", "À faire au début de la leçon (📡 Leçon en cours) : groupes, matériel et évaluations s'adaptent aux présents.", window.EPSLC ? { label: "🙋 Faire l'appel", go: function () { o.remove(); EPSLC.open("live", cls); } } : null); }
      var TW = tabsWaiting(); if (TW.length) h += line(false, TW.length + " tablette(s) avec des données pas encore envoyées", TW.map(function (x) { return tabName(x) + " (" + x.pend + ", vue " + ago(x.at) + ")"; }).join(" ; ") + ". Allume-les avec le Wi-Fi et ouvre l'appli.", { label: "📱 Tablettes", go: function () { o.remove(); tablets(); } });
      var app = []; try { if (window.epsCheck) app = window.epsCheck(cls, at) || []; } catch (e) { app = [{ ok: false, t: "Vérification de l'appli impossible", d: String(e && e.message || e) }]; }
      app.forEach(function (x) { h += line(x.ok, x.t, x.d, x.fix ? { label: x.fix.label, go: function () { o.remove(); x.fix.go(); } } : null); });
      h += line(navigator.onLine !== false, navigator.onLine !== false ? "Connexion Internet" : "Pas de connexion Internet", navigator.onLine !== false ? "" : "Les données seront envoyées au retour de la connexion.");
      var cfg = shCfg(), p0 = cfg ? nPend() : 0;
      if (!cfg) h += line(false, "Partage entre tablettes non réglé", "Sans lui, chaque tablette garde ses données pour elle.", { label: "Régler", go: function () { o.remove(); try { shareSettings(); } catch (e) {} } });
      else h += line(!p0, p0 ? p0 + " modification(s) pas encore envoyée(s)" : "Toutes les données de cette tablette sont envoyées", lastOk ? "Dernier échange à " + new Date(lastOk).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "", p0 ? { label: "Envoyer", go: function () { sync(); setTimeout(run, 3000); } } : null) + '<div id="epsd-ckscript">' + line(null, "Script commun : vérification…", "") + "</div>";
      box.innerHTML = h;
      box.querySelectorAll("[data-ckfix]").forEach(function (b) { b.onclick = function () { FIX[+b.dataset.ckfix].go(); }; });
      if (cfg) jsonp(cfg, {}, 12000).then(function (r) { var el = o.querySelector("#epsd-ckscript"); if (!el) return; var t = "";
        if (!r) t = line(false, "Le script commun ne répond pas", "Vérifie la connexion ; sinon, dans le script : Déployer > Gérer les déploiements, accès « Tout le monde ».");
        else if (!r.keyOk) t = line(false, "Le script refuse la clé du partage", "La clé de cette tablette doit être celle de Code.gs (SECRET).");
        else { t = line(!(r.aiv < 2) && "aiv" in r, "aiv" in r && r.aiv >= 2 ? "Script commun à jour" : "Script commun à mettre à jour", "aiv" in r && r.aiv >= 2 ? "" : "Colle le dernier Code.gs (dossier apps-script) puis Déployer > Nouvelle version.");
          var b = r.sauv ? Math.floor((Date.now() - new Date(r.sauv).getTime()) / 864e5) : null;
          t += line(b != null && b <= (r.sauvj ? 2 : 9), b == null ? "Pas de sauvegarde Drive" : "Sauvegarde Drive il y a " + b + " jour(s)", b == null || b > (r.sauvj ? 2 : 9) ? "Dans le script, exécute une fois « installerSauvegarde » : une copie chaque nuit." : (r.sauvj ? "" : "Pour une copie chaque nuit (et plus chaque semaine) : colle le dernier Code.gs, Déployer > Nouvelle version, puis exécute une fois « installerSauvegarde ».")); }
        el.innerHTML = t; });
    }
    run();
  }
  function edtApply() {
    var E = edtActs(); if (!E || !E.moi) return { n: 0, moi: E && E.moi, edt: !!E };
    var ALL = ["esc", "rel", "ori", "vol", "bad", "dan", "acro", "ct"].concat(Object.keys(E.map).some(function (c) { return E.map[c].bk; }) ? ["bk"] : []) /* basket : seulement si l'emploi du temps en contient */.concat(Object.keys(E.map).some(function (c) { return E.map[c].bia; }) ? ["bia"] : []).concat(Object.keys(E.map).some(function (c) { return E.map[c].nat; }) ? ["nat"] : []).concat(Object.keys(E.map).some(function (c) { return E.map[c].tt; }) ? ["tt"] : []).concat(Object.keys(E.map).some(function (c) { return E.map[c].hb; }) ? ["hb"] : []).concat(Object.keys(E.map).some(function (c) { return E.map[c].ult; }) ? ["ult"] : []).concat(Object.keys(E.map).some(function (c) { return E.map[c].step; }) ? ["step"] : []) /* step : même règle */, L = lld(), n = 0;
    Object.keys(L.items).forEach(function (k) { var it = L.items[k]; if (!it || it.del || it.man || !it.nom) return;
      var S = {}; Object.keys(E.map).forEach(function (c) { if (clsMatch(c, it.nom)) Object.keys(E.map[c]).forEach(function (a) { S[a] = 1; }); }); /* 🔗 avec les classes reliées (EPSD.edtAlias) */
      if (!Object.keys(S).length) return;
      var off = ALL.filter(function (a) { return !S[a]; }); if (JSON.stringify(off) === JSON.stringify(it.off || [])) return;
      it.off = off; it.ts = Date.now(); L.pend[it.id] = stamp(); L.app[it.id] = JSON.stringify(it); n++; });
    if (n) { lsv(L); try { applyLocal(); } catch (e) {} setTimeout(sync, 300); }
    return { n: n, moi: E.moi, edt: true };
  }
  /* suppression d'une liste commune (partout) : la classe disparaît des applis où elle n'a pas encore de données */
  async function deleteList(nom) {
    var L = lld(), it = null;
    Object.keys(L.items).forEach(function (k) { var o = L.items[k]; if (o && !o.del && (norm(o.nom) === norm(nom) || (o.old && norm(o.old) === norm(nom)))) it = it || o; });
    if (!it) { it = { id: clsId(nom), nom: nom, el: [], st: {}, rm: [] }; L.items[it.id] = it; }
    else if (!it.del && !it.demo) trKeep({ type: "Classe", label: it.nom, sub: (it.el || []).length + " élèves", lst: JSON.parse(JSON.stringify(it)) });   /* 🗑 corbeille */
    it.del = true; it.ts = Date.now(); L.pend[it.id] = stamp(); L.app[it.id] = JSON.stringify(it); lsv(L);
    try { var A = jget("escalade.cl", []) || []; localStorage.setItem("escalade.cl", JSON.stringify(A.filter(function (c) { return norm(c.nom) !== norm(nom); }))); } catch (e) {}
    try { var O = await oriGet(); Object.keys(O).forEach(function (k) { if (norm(k) === norm(nom)) delete O[k]; }); await oriPut(O); } catch (e) {}
    await applyLocal(); setTimeout(sync, 300);
  }
  /* page d'accueil (aucune appli ouverte) : les listes communes sont écrites dans toutes les applis de la tablette ;
     dans une appli : seulement OrienRun (IndexedDB) ici, l'appli elle-même les reçoit à sa prochaine ouverture (eps-lists.js) */
  async function applyLocal() {
    if (!window.EPSL) return;
    /* 02/12/2026 (remarque de l'enseignant : « je modifie une liste, elle revient à son état initial ») : la liste commune est reportée dans
       TOUTES les applis de l'appareil, quelle que soit la page (accueil, console, activité) ; avant, seulement depuis l'accueil, et les autres
       applis gardaient l'ancienne liste (l'élève retiré réapparaissait dans l'éditeur des listes, qui les réunit). */
    ["esc", "rel", "vol", "bad", "dan"].forEach(function (a) { if (a === EPSL.app) return; try { if (localStorage.getItem({ esc: "escalade.cl", rel: "relais-vitesse-data-v3", vol: "eps_volley_eval_v1", bad: "eps_badminton_v1", dan: "danse-eps-v1" }[a]) != null) EPSL.apply(a); } catch (e) {} });
    if (EPSL.app) { /* appli ouverte : ses données sont enregistrées, la liste est ajoutée, puis l'appli se recharge (mise à jour en direct) */
      var H = window.epsListsHook, ch = false;
      try { if (H && H.save) H.save(); } catch (e) {}
      try { ch = EPSL.apply(EPSL.app); } catch (e) {}
      if (ch) { if (H && H.reload) { try { H.reload(); } catch (e) {} } else try { window.dispatchEvent(new CustomEvent("eps-lists")); } catch (e) {} }
    }
    else if (window.epsListsHook && window.epsListsHook.reload) { try { window.epsListsHook.reload(); } catch (e) {} } /* Acrosport, OrienRun… */
    try { /* OrienRun */
      var O = await oriGet(), ch = false, V = JSON.parse(localStorage.getItem(KL) || "{}"), skip = V.skip || {};
      Object.keys(V.items || {}).map(function (k) { return V.items[k]; }).filter(function (o) { return o && o.nom && (o.del || (o.off || []).indexOf("ori") >= 0); }).forEach(function (o) {
        Object.keys(O).forEach(function (k) { if (norm(k) === norm(o.nom)) { delete O[k]; ch = true; } }); });
      EPSL.items().forEach(function (o) {
        if (skip["ori|" + norm(o.nom)] || (o.off || []).indexOf("ori") >= 0) return;
        var key = Object.keys(O).filter(function (k) { return norm(k) === norm(o.nom) || (o.old && norm(k) === norm(o.old)); })[0];
        if (key && key !== o.nom) { O[o.nom] = O[key]; delete O[key]; ch = true; }
        if (!key && !Object.keys(O).length && !/\/orientation\//.test(location.pathname) && !HUB) return;
        var A = O[o.nom] || (O[o.nom] = []), have = {}; A.forEach(function (n) { have[nkey(n)] = 1; }); if (!key) ch = true;
        (o.el || []).forEach(function (n) { if (!have[nkey(n)]) { A.push(n); have[nkey(n)] = 1; ch = true; } });
        (o.rm || []).forEach(function (k) { if (have[k]) { O[o.nom] = A = A.filter(function (n) { return nkey(n) !== k; }); ch = true; } });
      });
      if (ch) await oriPut(O);
    } catch (e) {}
  }
  /* ce qui a été importé ou modifié dans une appli de cette tablette → listes communes (puis autres tablettes) */
  async function collectLists() {
    if (!window.EPSL) return;
    var O = await oriGet(), ex = { ori: Object.keys(O).map(function (k) { return { nom: k, ppl: (O[k] || []).map(function (n) { return { full: n }; }) }; }) };
    try { var ac = JSON.parse(localStorage.getItem("acro.cache.v1") || "{}") || {}; /* Acrosport : listes de son Google Sheet (cache de la tablette) */
      ex.acro = (ac.__classes || []).map(function (c) { var nm = typeof c === "string" ? c : (c && (c.classe || c.nom || c.name)); var st = ac["st|" + norm(nm)];
        return st && st.length ? { nom: nm, ppl: st.map(function (x) { return { full: full({ prenom: x.prenom || "", nom: x.nom || "" }), prenom: x.prenom || "", nom: x.nom || "" }; }) } : null; }).filter(Boolean); } catch (e) {}
    var n = 0; try { n = EPSL.collect(ex); } catch (e) {}
    if (n) { if (HUB) applyLocal(); clearTimeout(timer); timer = setTimeout(sync, 1500); }
  }
  /* liste reçue : même nom (ou ancien nom) → la classe prend exactement cette liste */
  async function applyList(o) {
    var L = o.el || [], nn = o.nom, old = o.old || o.nom, same = function (y) { return norm(y) === norm(nn) || norm(y) === norm(old); };
    if (o.apps.esc) {
      var A = jget("escalade.cl", []) || [], c = A.filter(function (y) { return same(y.nom); })[0];
      if (!c) { c = { id: freeId(A, clsId(nn)), nom: nn, el: [] }; A.push(c); }
      if (c.nom !== nn) { var R = jget("escalade.r", []) || []; R.forEach(function (r) { if ((r.cl || "") === c.nom) r.cl = nn; }); localStorage.setItem("escalade.r", JSON.stringify(R)); }
      c.nom = nn; c.el = L.slice(); localStorage.setItem("escalade.cl", JSON.stringify(A));
    }
    if (o.apps.rel) {
      var D2 = jget("relais-vitesse-data-v3", null); if (!D2 || !D2.classes) D2 = { classes: [], cur: null };
      var k = D2.classes.filter(function (y) { return same(y.name); })[0];
      if (!k) { k = { id: freeId(D2.classes, clsId(nn)), name: nn, eleves: [], groupes: [], courses: [], lecons: [], curg: "all" }; D2.classes.push(k); }
      var id2 = Math.max.apply(null, [-1].concat(k.eleves.map(function (e) { return +e.id || 0; }))) + 1;
      k.eleves = L.map(function (l) { var e = k.eleves.filter(function (y) { return nkey(full(y)) === nkey(l); })[0]; if (e) return e; var p = splitFull(l) || { prenom: l, nom: "" };
        return { id: id2++, nom: p.nom, prenom: p.prenom, ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0, orig: { ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0 }, imported: true }; });
      k.name = nn; if (!D2.cur) D2.cur = k.id; localStorage.setItem("relais-vitesse-data-v3", JSON.stringify(D2));
    }
    if (o.apps.ori) { var O = await oriGet(); Object.keys(O).forEach(function (kk) { if (same(kk)) delete O[kk]; }); O[nn] = L.slice(); await oriPut(O); }
  }
  /* editLists(clé) (13/12/2026, Réglages → 👥 Classes) : ouvre directement la fiche de cette classe ; « ← Retour », l'enregistrement
     ou la suppression referment alors la fenêtre (retour aux Réglages, message en bas de l'écran) ; { keep: 1 } : saisie en cours */
  async function editLists(pre) {
    if (!(await askCode())) return;
    var o = overlay('<div id="epsl"></div>', { keep: 1 }), box = o.querySelector("#epsl"), M = await allLists(), cur = null, solo = null;
    var APPS = [["esc", "Escalade"], ["rel", "Relais Vitesse"], ["ori", "Course d'orientation"], ["vol", "Volley-ball"], ["bad", "Badminton"], ["dan", "Danse"], ["acro", "Acrosport"], ["bk", "Basket-ball"], ["bia", "Biathlon"], ["nat", "Natation"], ["tt", "Tennis de table"], ["hb", "Handball"], ["ult", "Ultimate"], ["ct", "Cross-training"], ["step", "Step"]];
    function itemOf(name) { var r = null; try { (window.EPSL ? EPSL.items() : []).forEach(function (it) { if (!r && (norm(it.nom) === norm(name) || (it.old && norm(it.old) === norm(name)))) r = it; }); } catch (e) {} return r; }
    function offOf(name) { var it = itemOf(name); return (it && it.off) || []; }
    /* la liste commune fait foi (02/12/2026) ; la réunion des listes des applis ne sert que pour une classe qui n'a pas encore de liste commune */
    function namesOf(x) { if (x.apps.com) return x.apps.com.slice(); var names = []; Object.keys(x.apps).forEach(function (a) { x.apps[a].forEach(function (n) { if (!names.some(function (y) { return nkey(y) === nkey(n); })) names.push(n); }); }); return names; }
    /* listes très proches (beaucoup d'élèves en commun) : fusion proposée */
    function similar() {
      var keys = Object.keys(M), out = [];
      for (var a = 0; a < keys.length; a++) for (var b = a + 1; b < keys.length; b++) {
        var A = namesOf(M[keys[a]]).map(nkey), B = namesOf(M[keys[b]]).map(nkey); if (A.length < 3 || B.length < 3) continue;
        var setB = {}; B.forEach(function (k) { setB[k] = 1; }); var n = A.filter(function (k) { return setB[k]; }).length;
        if (n >= 3 && n / Math.min(A.length, B.length) >= 0.6) out.push([keys[a], keys[b], n]);
      }
      return out;
    }
    async function writeClass(nn, old, L, sel, off) {
      if (sel.esc) {
        var A = jget("escalade.cl", []) || [], c = A.filter(function (y) { return norm(y.nom) === norm(old); })[0];
        if (!c) { c = { id: freeId(A, clsId(nn)), nom: nn, el: [] }; A.push(c); }
        if (c.nom !== nn) { var R = jget("escalade.r", []) || []; R.forEach(function (r) { if ((r.cl || "") === c.nom) r.cl = nn; }); localStorage.setItem("escalade.r", JSON.stringify(R)); }
        c.nom = nn; c.el = L.slice(); localStorage.setItem("escalade.cl", JSON.stringify(A));
      }
      if (sel.rel) {
        var D = jget("relais-vitesse-data-v3", null); if (!D || !D.classes) D = { classes: [], cur: null };
        var k = D.classes.filter(function (y) { return norm(y.name) === norm(old); })[0];
        if (!k) { k = { id: freeId(D.classes, clsId(nn)), name: nn, eleves: [], groupes: [], courses: [], lecons: [], curg: "all" }; D.classes.push(k); }
        var id = Math.max.apply(null, [-1].concat(k.eleves.map(function (e) { return +e.id || 0; }))) + 1;
        k.eleves = L.map(function (l) { var e = k.eleves.filter(function (y) { return nkey(full(y)) === nkey(l); })[0]; if (e) return e; var p = splitFull(l) || { prenom: l, nom: "" };
          return { id: id++, nom: p.nom, prenom: p.prenom, ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0, orig: { ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0 }, imported: true }; });
        k.name = nn; localStorage.setItem("relais-vitesse-data-v3", JSON.stringify(D));
      }
      if (sel.ori) { var O = await oriGet(); Object.keys(O).forEach(function (kk) { if (norm(kk) === norm(old)) delete O[kk]; }); O[nn] = L.slice(); await oriPut(O); }
      await shareList(nn, old, sel, L, off);
    }
    function after(msg) { return (shCfg() ? msg + " Les autres tablettes suivent." : msg + " (Partage entre tablettes non réglé : seulement sur cette tablette.)"); }
    function listView(msg, bad) {
      if (solo) { o.remove(); if (msg) toastHub(msg); return; }
      var keys = Object.keys(M).sort(function (a, b) { return M[a].name.localeCompare(M[b].name, "fr"); }), sim = similar();
      box.innerHTML = "<h3>✏️ Listes d'élèves</h3><p class=\"m\">Touche une classe pour la renommer, corriger ses élèves, choisir ses activités ou la supprimer. Les changements s'appliquent dans toutes les applications et sur toutes les tablettes.</p>" +
        (msg ? '<p class="m" style="color:' + (bad ? "#C0392B" : "#2E7D4F") + ';font-weight:800">' + esc(msg) + "</p>" : "") +
        (sim.length ? '<div style="background:#FFF6E0;border:1px solid #F0D58A;border-radius:12px;padding:10px 12px;margin:8px 0 12px"><b>Listes en double ?</b>' + sim.map(function (p, i) {
          return '<div style="display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap"><span style="flex:1;min-width:200px">« ' + esc(M[p[0]].name) + " » et « " + esc(M[p[1]].name) + " » ont <b>" + p[2] + "</b> élèves en commun.</span><button data-m=\"" + i + '" style="height:40px;border-radius:10px;border:1.5px solid #B7791F;background:#fff;color:#8A5A1F;font-weight:800;padding:0 14px">Fusionner…</button></div>'; }).join("") + "</div>" : "") +
        (keys.length ? '<div class="epsd-chips">' + keys.map(function (k) { var x = M[k], n = namesOf(x).length, off = offOf(x.name);
          var act = APPS.filter(function (a) { return off.indexOf(a[0]) < 0; });
          return '<button data-k="' + esc(k) + '">' + esc(x.name) + " <small>(" + n + " · " + (act.length === APPS.length ? "toutes les activités" : act.length ? act.map(function (a) { return a[1].split(" ")[0]; }).join(", ") : "aucune activité") + ")</small></button>"; }).join("") + "</div>"
          : '<p class="m">Aucune liste pour l\'instant. Importe d\'abord une liste d\'élèves.</p>') +
        '<div class="epsd-act"><button data-x>Fermer</button><button data-edt>📅 Activités depuis l\'emploi du temps</button></div><p class="m" style="margin-top:8px">Les activités de chaque classe sont déduites de ton emploi du temps (appli EDT) ; une classe dont tu as choisi les activités à la main garde ton choix.</p>';
      box.querySelector("[data-edt]").onclick = function () { var r = edtApply(); listView(!r.edt ? "Aucun emploi du temps sur cette tablette (appli EDT)." : !r.moi ? "Ouvre l'appli EDT et choisis ton prénom (« Qui es-tu ? »)." : r.n ? r.n + " classe(s) mise(s) à jour d'après l'emploi du temps de " + r.moi + "." : "Tout est déjà à jour d'après l'emploi du temps de " + r.moi + ".", !r.edt || !r.moi); };
      box.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { cur = b.dataset.k; editView(); }; });
      box.querySelectorAll("[data-m]").forEach(function (b) { b.onclick = function () { mergeView(sim[+b.dataset.m]); }; });
    }
    function mergeView(p, keepK) {
      var a = M[p[0]], b = M[p[1]], keep = keepK ? M[keepK] : null, gone = keep ? (keep === a ? b : a) : null;
      var U = namesOf(a).slice(); namesOf(b).forEach(function (n) { if (!U.some(function (y) { return nkey(y) === nkey(n); })) U.push(n); });
      U.sort(function (x, y) { return x.localeCompare(y, "fr"); });
      box.innerHTML = "<h3>🔗 Fusionner deux listes</h3>" +
        '<p class="m">« ' + esc(a.name) + " » (" + namesOf(a).length + " élèves) et « " + esc(b.name) + " » (" + namesOf(b).length + " élèves) → une seule liste de <b>" + U.length + " élèves</b>.</p>" +
        (!keep ? '<span class="epsd-lab">Quel nom garder ?</span><div class="epsd-chips"><button data-keep="' + esc(p[0]) + '">' + esc(a.name) + '</button><button data-keep="' + esc(p[1]) + '">' + esc(b.name) + "</button></div>"
          : '<p class="m">La liste « <b>' + esc(keep.name) + "</b> » reçoit tous les élèves ; la liste « " + esc(gone.name) + " » est supprimée partout (sauf dans une activité où elle a déjà des évaluations, qui restent consultables).</p>") +
        '<div class="epsd-act"><button id="epsl-b">← Retour</button>' + (keep ? '<button class="p" id="epsl-ok">Fusionner</button>' : "") + "</div>";
      box.querySelector("#epsl-b").onclick = function () { listView(); };
      box.querySelectorAll("[data-keep]").forEach(function (x) { x.onclick = function () { mergeView(p, x.dataset.keep); }; });
      if (keep) box.querySelector("#epsl-ok").onclick = async function () {
        var off = offOf(keep.name).slice(), sel = {}; /* la liste gardée conserve ses activités */
        APPS.forEach(function (x) { sel[x[0]] = off.indexOf(x[0]) < 0 ? 1 : 0; });
        try { await writeClass(keep.name, keep.name, U, sel, off); await deleteList(gone.name); } catch (e) { return listView("Fusion impossible : " + (e && e.message || e), true); }
        M = await allLists(); listView(after("✓ Listes fusionnées dans « " + keep.name + " » (" + U.length + " élèves)."));
      };
    }
    function delView(step) {
      var x = M[cur];
      box.innerHTML = "<h3>🗑 Supprimer « " + esc(x.name) + " »</h3>" +
        (step === 1 ? '<p class="m">La liste de <b>' + namesOf(x).length + " élèves</b> sera retirée de toutes les applications et de toutes les tablettes.</p>" +
          '<div class="epsd-act"><button id="epsl-b">Annuler</button><button id="epsl-ok" style="background:#C0392B;color:#fff;border-color:#C0392B">Supprimer…</button></div>'
          : '<p class="m" style="color:#C0392B;font-weight:800">Dernière confirmation : supprimer définitivement la liste « ' + esc(x.name) + " » ?</p>" +
          '<p class="m">Les évaluations déjà faites ne sont pas effacées : une activité où la classe a des données la garde.</p>' +
          '<div class="epsd-act"><button id="epsl-b">Non, garder</button><button id="epsl-ok" style="background:#C0392B;color:#fff;border-color:#C0392B">Oui, supprimer définitivement</button></div>');
      box.querySelector("#epsl-b").onclick = function () { editView(); };
      box.querySelector("#epsl-ok").onclick = async function () {
        if (step === 1) return delView(2);
        var nm = x.name; try { await deleteList(nm); } catch (e) { return editView("Suppression impossible : " + (e && e.message || e)); }
        M = await allLists(); var still = M[norm(nm)];
        listView(after("✓ Liste « " + nm + " » supprimée." + (still ? " Gardée dans " + APPS.filter(function (a) { return still.apps[a[0]]; }).map(function (a) { return a[1]; }).join(", ") + " car des évaluations y sont enregistrées." : "")));
      };
    }
    function editView(err) {
      var x = M[cur], names = namesOf(x);
      names.sort(function (a, b) { return a.localeCompare(b, "fr"); });
      var sel = x.sel; if (!sel) { var off0 = offOf(x.name); sel = x.sel = {}; APPS.forEach(function (a) { sel[a[0]] = off0.indexOf(a[0]) < 0 ? 1 : 0; }); }
      box.innerHTML = "<h3>✏️ " + esc(x.name) + "</h3>" +
        '<span class="epsd-lab">Nom de la classe</span><input class="epsd-in" id="epsl-n" value="' + esc(x.draftName != null ? x.draftName : x.name) + '">' +
        '<span class="epsd-lab">Activités de cette classe <small style="font-weight:600;color:#6A6F78">(touche pour retirer ou ajouter)</small></span><div class="epsd-chips">' +
          APPS.map(function (a) { return '<button data-a="' + a[0] + '"' + (sel[a[0]] ? ' style="border-color:#2E7D4F;background:#E4F1E8;color:#21603B"' : ' style="opacity:.55;text-decoration:line-through"') + ">" + (sel[a[0]] ? "✓ " : "") + a[1] + "</button>"; }).join("") + "</div>" +
        (function () { if (x.voie == null) x.voie = window.epsVoie ? epsVoie(x.name) : "gt"; return '<span class="epsd-lab">Voie <small style="font-weight:600;color:#6A6F78">(textes officiels AFL / AFLP, barèmes CCF, leçons proposées par Claude)</small></span><div class="epsd-chips">' + [["gt", "🎓 Générale et technologique"], ["pro", "🛠 Professionnelle"]].map(function (v) { return '<button data-voie="' + v[0] + '"' + (x.voie === v[0] ? ' style="border-color:#1F5F8B;background:#E3EEF6;color:#174A6C"' : "") + ">" + (x.voie === v[0] ? "✓ " : "") + v[1] + "</button>"; }).join("") + "</div>"; })() +
        '<span class="epsd-lab">Élèves (un par ligne : Prénom Nom)</span><textarea class="epsd-in" id="epsl-t" data-eps-kbd style="height:min(34vh,300px);padding:10px 12px;line-height:1.45">' + esc(x.draft != null ? x.draft : names.join("\n")) + "</textarea>" +
        '<p class="m" id="epsl-c" style="margin-top:6px"></p>' +
        '<p class="m">La liste est commune à toutes les tablettes. Une activité décochée ne propose plus cette classe (elle n\'y est gardée que si des évaluations y sont déjà enregistrées). Un élève retiré n\'apparaît plus ; ce qu\'il a déjà fait reste dans les résultats.</p>' +
        (err ? '<p class="m" style="color:#C0392B;font-weight:800">' + esc(err) + "</p>" : "") +
        '<div class="epsd-act"><button id="epsl-del" style="color:#C0392B;margin-right:auto">🗑 Supprimer la liste</button><button id="epsl-b">← Retour</button><button class="p" id="epsl-ok">Enregistrer</button></div>';
      var ti = box.querySelector("#epsl-t"), ni = box.querySelector("#epsl-n");
      var cnt = function () { var n = ti.value.split("\n").filter(function (l) { return l.trim(); }).length; box.querySelector("#epsl-c").textContent = n + " élève" + (n > 1 ? "s" : ""); };
      ti.oninput = function () { x.draft = ti.value; cnt(); }; ni.oninput = function () { x.draftName = ni.value; }; cnt();
      box.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { sel[b.dataset.a] = sel[b.dataset.a] ? 0 : 1; editView(); }; });
      box.querySelectorAll("[data-voie]").forEach(function (b) { b.onclick = function () { x.voie = b.dataset.voie; editView(); }; });
      box.querySelector("#epsl-b").onclick = function () { x.draft = x.draftName = null; x.sel = null; x.voie = null; listView(); };
      box.querySelector("#epsl-del").onclick = function () { delView(1); };
      box.querySelector("#epsl-ok").onclick = async function () {
        var nn = ni.value.replace(/\s+/g, " ").trim(), old = x.name;
        if (!nn) return editView("Donne un nom à la classe.");
        if (norm(nn) !== norm(old) && M[norm(nn)]) return editView("Une classe « " + M[norm(nn)].name + " » existe déjà.");
        var L = []; ti.value.split("\n").forEach(function (l) { l = l.replace(/\s+/g, " ").trim(); if (l && !L.some(function (y) { return nkey(y) === nkey(l); })) L.push(l); });
        var off = APPS.filter(function (a) { return !sel[a[0]]; }).map(function (a) { return a[0]; });
        try { await writeClass(nn, old, L, sel, off); } catch (e) { return editView("Enregistrement impossible : " + (e && e.message || e)); }
        try { var LV = lld(), rule = /^(TGT|2GT|1GT)/.test(String(nn).replace(/[\s._-]+/g, "").toUpperCase()) ? "gt" : "pro"; Object.keys(LV.items).forEach(function (k) { var o = LV.items[k]; if (!o || o.del || norm(o.nom) !== norm(nn)) return; var want = x.voie && x.voie !== rule ? x.voie : undefined; if (o.voie === want) return; if (want) o.voie = want; else delete o.voie; o.ts = Date.now(); LV.pend[o.id] = stamp(); LV.app[o.id] = JSON.stringify(o); }); lsv(LV); setTimeout(sync, 300); } catch (e) {}
        x.voie = null; x.sel = null; M = await allLists();
        listView(after("✓ « " + nn + " » enregistrée" + (off.length ? " (" + (APPS.length - off.length) + " activité" + (APPS.length - off.length > 1 ? "s" : "") + ")." : " dans toutes les activités.")));
      };
    }
    if (typeof pre === "string" && M[pre]) { solo = pre; cur = pre; editView(); } else listView();
  }
  async function importList() {
    if (!(await askCode())) return;
    /* keep : saisie en plusieurs étapes (fichier, classe, activités) : seuls ses boutons la ferment (13/12/2026) */
    var o = overlay('<div id="epsi"></div>', { keep: 1 }), box = o.querySelector("#epsi"), L = [], cl = "", sel = { esc: 1, rel: 1, ori: 1, vol: 1, bad: 1, dan: 1, acro: 0 };
    function step1(msg) {
      box.innerHTML = "<h3>👥 Importer une liste d'élèves</h3><p class=\"m\">Fichier Excel (.xlsx, .xls, .ods) ou CSV : colonnes « Nom » et « Prénom », ou « Élève », ou les noms dans la première colonne (export Pronote accepté).</p>" +
        (msg ? '<p class="m" style="color:#C0392B;font-weight:700">' + esc(msg) + "</p>" : "") +
        '<div class="epsd-act" style="justify-content:flex-start;margin-top:8px"><label class="p" style="display:inline-grid;place-items:center;cursor:pointer;height:50px;padding:0 20px;border-radius:14px;background:#1F5F8B;color:#fff;font:800 17px system-ui,sans-serif">📄 Choisir le fichier<input type="file" id="epsi-f" hidden></label></div>' +
        '<div class="epsd-act"><button data-x>Annuler</button></div>';
      box.querySelector("#epsi-f").onchange = async function (e) {
        var f = e.target.files[0]; if (!f) return;
        try { L = parseList(await readRows(f)); } catch (x) { return step1("Impossible de lire ce fichier (pour un fichier Excel, la première ouverture demande internet). Enregistre-le en .csv si besoin."); }
        if (!L.length) return step1("Aucun élève trouvé dans ce fichier.");
        cl = f.name.replace(/\.[^.]+$/, ""); step2();
      };
    }
    function step2(msg) {
      box.innerHTML = "<h3>👥 " + L.length + " élève" + (L.length > 1 ? "s" : "") + " trouvé" + (L.length > 1 ? "s" : "") + "</h3>" +
        '<span class="epsd-lab">Nom de la classe</span><input class="epsd-in" id="epsi-c" value="' + esc(cl) + '">' +
        '<span class="epsd-lab">Ajouter dans</span><div class="epsd-chips">' + TARGETS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (sel[t[0]] ? "on" : "") + '">' + (sel[t[0]] ? "✓ " : "") + t[1] + "</button>"; }).join("") + "</div>" +
        (sel.acro ? '<p class="m">Acrosport : la liste de cette classe est <b>remplacée</b> en ligne (internet et mot de passe enseignant d\'Acrosport demandés).</p>' : "") +
        '<p class="m">Les élèves déjà présents dans une classe du même nom ne sont pas ajoutés deux fois.</p>' +
        (msg ? '<p class="m" style="color:#C0392B;font-weight:700">' + esc(msg) + "</p>" : "") +
        '<div class="epsd-chips" style="max-height:30vh;overflow:auto">' + L.map(function (e) { return '<span style="padding:6px 12px;border-radius:999px;background:#F3F0EA;font-weight:600">' + esc(full(e)) + (e.classe ? " <small>(" + esc(e.classe) + ")</small>" : "") + "</span>"; }).join("") + "</div>" +
        '<div class="epsd-act"><button data-x>Annuler</button><button id="epsi-b">Autre fichier</button><button class="p" id="epsi-go">Importer</button></div>';
      var ci = box.querySelector("#epsi-c"); ci.oninput = function () { cl = ci.value; };
      box.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { sel[b.dataset.t] = sel[b.dataset.t] ? 0 : 1; step2(); }; });
      box.querySelector("#epsi-b").onclick = function () { step1(); };
      box.querySelector("#epsi-go").onclick = async function () {
        cl = String(cl).replace(/\s+/g, " ").trim(); if (!cl) return step2("Donne un nom à la classe.");
        if (!TARGETS.some(function (t) { return sel[t[0]]; })) return step2("Choisis au moins une application.");
        var res = [];
        for (var i = 0; i < TARGETS.length; i++) { var t = TARGETS[i]; if (!sel[t[0]]) continue;
          try {
            var n = t[0] === "esc" ? toEsc(cl, L) : t[0] === "rel" ? toRel(cl, L) : t[0] === "ori" ? await toOri(cl, L) : t[0] === "vol" ? toVol(cl, L) : t[0] === "bad" ? toBad(cl, L) : t[0] === "dan" ? toDan(cl, L) : await toAcro(cl, L);
            res.push("✓ " + t[1] + " : " + (t[0] === "acro" ? n + " élève(s) dans la liste en ligne" : n + " élève(s) ajouté(s)"));
          } catch (x) { res.push("✕ " + t[1] + " : " + (x && x.message === "annulé" ? "annulé" : "échec (" + esc(x && x.message || "erreur") + ")")); }
        }
        await collectLists(); await shareList(cl, "", { esc: 1, rel: 1, ori: 1, vol: 1, bad: 1, dan: 1 });
        res.push(shCfg() ? "↗ Envoi vers les autres tablettes en cours." : "⚠ Partage entre tablettes non réglé (bouton « ⚙ Partage entre tablettes » de la carte Listes d'élèves) : la classe reste sur cette tablette.");
        box.innerHTML = "<h3>Classe « " + esc(cl) + " »</h3>" + res.map(function (r) { return '<p class="m" style="font-size:17px;color:#1B1E24">' + r + "</p>"; }).join("") +
          '<div class="epsd-act"><button class="p" data-x>✓ Terminé</button></div>'; /* pas « Fermer » : rangée sous le bandeau, la fenêtre cache son « Fermer » (eps-shell.js closer) */
      };
    }
    step1();
  }
  /* gestion (page d'accueil) : liste + nouvelle dispense en 3 étapes : classe, élève, période et motif */
  /* 🔔 Rappel des dispensés sur le téléphone (13/12/2026, demande de l'enseignant : « tous les jours, 15 min avant le cours du dispensé ; indiquer la fin
     de la dispense et préciser le motif s'il y a »). Web Push (iPhone : appli ouverte depuis l'écran d'accueil, iOS 16.4 ou plus ; Android, ordinateur).
     · Abonnement (rapAbonner, appui dans ⚙ Réglages → 📱 Tablettes) : l'appareil s'inscrit (rp|s|… dans eps.console.v1, synchronisé, chiffré) ;
       clé VAPID commune rp|vapid (créée une fois, synchronisée chiffrée).
     · Plan (rapPlan, sur toute tablette en mode enseignant, à l'ouverture et à chaque changement de dispense ou d'emploi du temps) : pour les cours des
       21 prochains jours (emploi du temps « moi », cours annulés de Pronote écartés) qui ont un dispensé, une notification rédigée (élèves, inapte total
       ou partiel, fin, motif), CHIFFRÉE pour chaque appareil abonné (RFC 8291) et signée (VAPID ES256), à envoyer 15 min avant le début.
     · Le script commun garde ces envois et les poste à l'heure (rapEnvoi, toutes les 5 min) : il ne peut rien lire. Le plan le plus récent (u) l'emporte. */
  var RAPK = "eps.console.v1", RAPJ = 21, RAPMIN = 15;
  /* réglages communs (13/12/2026, demande de l'enseignant : « un rappel 5 minutes avant quand j'ai cours », avec les horaires des sonneries) */
  function rapP(id, label, type, def) { var v = pCommun({ id: id, sec: "Rappels sur le téléphone", label: label, type: type, def: def }); return v; }
  function rapDispMin() { var v = +rapP("rap_disp_min", "🩹 Rappel des dispensés : minutes avant le cours (0 = jamais)", "number", 15); return isFinite(v) && v >= 0 ? v : 15; }
  function rapCoursMin() { var v = +rapP("rap_cours_min", "🔔 Rappel de chaque cours : minutes avant la sonnerie (0 = jamais)", "number", 5); return isFinite(v) && v >= 0 ? v : 5; }
  /* horaires du lycée à partir du 30/11/2026 (affiche des sonneries) : « 1re sonnerie-début (2e sonnerie)-fin » de chaque cours ;
     après une récréation, la 1re sonnerie est la fin de la récréation (10:07, 16:06) */
  var RAP_SON = ["7:55-8:00-8:55", "8:55-8:59-9:54", "10:07-10:09-11:04", "11:04-11:08-12:03", "12:03-12:06-13:00", "13:00-13:01-13:56", "13:56-14:00-14:55", "14:55-14:59-15:54", "16:06-16:08-17:03", "17:03-17:05-18:00"];
  function rapSonneries() { var v = rapP("sonneries2", "🔔 Sonneries de chaque cours : 1re sonnerie, début (2e sonnerie), fin (« 7:55-8:00-8:55 », un cours par ligne ; vide = heures de l'emploi du temps)", "list", RAP_SON);
    function mn(t) { var m = String(t || "").match(/(\d{1,2})\s*[h:]\s*(\d{2})?/); return m ? +m[1] * 60 + (+m[2] || 0) : -1; }
    return (Array.isArray(v) ? v : []).map(function (x) { var p = String(x).split(/\s*[-–]\s*/).map(mn).filter(function (y) { return y >= 0 && y < 1440; });
      if (p.length >= 3) return { s1: p[0], d: p[1], f: p[2] > p[1] ? p[2] : -1 }; if (p.length === 2) return p[1] > p[0] ? { s1: p[0], d: p[0], f: p[1] } : null; return p.length ? { s1: p[0], d: p[0], f: -1 } : null; })
      .filter(function (x) { return x && x.d >= 0; }); }
  /* cours réel : le créneau dont le début est le plus proche de l'heure de l'emploi du temps (20 min au plus d'écart) → sonneries du créneau */
  function rapCreneau(h) { var mn = Math.round(h * 60), best = null; rapSonneries().forEach(function (b) { if (Math.abs(b.d - mn) <= 20 && (!best || Math.abs(b.d - mn) < Math.abs(best.d - mn))) best = b; }); return best; }
  function rapT(d, mn) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(mn / 60), mn % 60).getTime(); }
  function rapSonne(d, h) { var b = rapCreneau(h); return rapT(d, b ? b.d : Math.round(h * 60)); }
  function rapSonne1(d, h) { var b = rapCreneau(h); return rapT(d, b ? b.s1 : Math.round(h * 60)); }
  function rapFin(d, hs, he) { var b = rapCreneau(hs), mn = Math.round(he * 60); if (b && b.f > 0 && Math.abs(b.f - mn) <= 20) mn = b.f; return rapT(d, mn); }
  function rU8(b) { return new Uint8Array(b); }
  function rB64u(b) { return b64(new Uint8Array(b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function rUnb64u(s) { s = String(s || "").replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function rCat() { var a = [].slice.call(arguments), n = 0, i = 0; a.forEach(function (x) { n += x.length; }); var o = new Uint8Array(n); a.forEach(function (x) { o.set(x, i); i += x.length; }); return o; }
  function rHash(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function rapSubs() { var V = stLd(RAPK).items; return Object.keys(V).map(function (k) { return V[k]; }).filter(function (x) { return x && !x.del && x.k === "rps" && x.ep && x.p256dh && x.auth; }); }
  async function rapVapid(create) {
    var v = stLd(RAPK).items["rp|vapid"];
    if ((!v || v.del || !v.jwk) && create) { var kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
      v = { id: "rp|vapid", k: "rpv", pub: rB64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey) }; stPutRaw(RAPK, v); setTimeout(sync, 300); }
    if (!v || v.del || !v.jwk) return null;
    return { pub: v.pub, key: await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]) };
  }
  async function rapJwt(V, aud, exp) { var te = new TextEncoder(), t = rB64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + rB64u(te.encode(JSON.stringify({ aud: aud, exp: Math.floor(exp / 1000), sub: "https://chrisdcqns-cmd.github.io" })));
    return t + "." + rB64u(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, V.key, te.encode(t))); }
  async function rHkdf(salt, ikm, info, n) { var k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]); return rU8(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt, info: info }, k, n * 8)); }
  /* corps chiffré pour un abonné (RFC 8291, aes128gcm : sel 16 · taille de bloc 4096 · clé éphémère 65 · texte chiffré) */
  async function rapChiffre(s, txt) { var te = new TextEncoder(), ua = rUnb64u(s.p256dh), auth = rUnb64u(s.auth);
    var as = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), asPub = rU8(await crypto.subtle.exportKey("raw", as.publicKey));
    var uk = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []), sec = rU8(await crypto.subtle.deriveBits({ name: "ECDH", public: uk }, as.privateKey, 256));
    var ikm = await rHkdf(auth, sec, rCat(te.encode("WebPush: info\0"), ua, asPub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
    var cek = await rHkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), nonce = await rHkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
    var k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]), ct = rU8(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, rCat(te.encode(txt), new Uint8Array([2]))));
    return rCat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPub, ct); }
  async function rapEnvoi1(V, s, at, p) { var b = await rapChiffre(s, JSON.stringify(p)), jwt = await rapJwt(V, new URL(s.ep).origin, Math.max(at, Date.now()) + 12 * 3600e3);
    return { id: rHash(s.ep + "|" + at + "|" + (p.g || "")), at: at, url: s.ep, h: { Authorization: "vapid t=" + jwt + ", k=" + V.pub, TTL: "1800", Urgency: "high", "Content-Encoding": "aes128gcm" }, b: b64(b) }; }
  /* cours des prochains jours (emploi du temps de l'enseignant) qui ont au moins un dispensé ; la classe de la dispense suit les classes reliées (TPRO = TMELEC + TTBMA) */
  function rapCours(from, n) { var D = (eget() || {}).data; if (!D || !D.R || !D.w || !D.T) return []; var ti = edtMe(D); if (ti < 0) return []; var out = [], now = Date.now();
    h2Days(D, ti, from, n).forEach(function (x) { var d = x.d, ymd = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2), A = activeOn(ymd);
      x.L.forEach(function (c) { var st = rapSonne(d, c.s), s1 = rapSonne1(d, c.s), en = rapFin(d, c.s, c.e); if (st < now - 5 * 6e4) return;
        var L = A.filter(function (y) { return y.classe && clsMatch(c.cls, y.classe); }); out.push({ at: st - RAPMIN * 6e4, st: st, s1: s1, en: en, day: ymd, cls: c.cls, act: c.ccf ? "CCF" : c.act || "", inf: c.inf || "", L: L }); }); });
    return out; }
  /* tous les envois du plan : dispensés (rap_disp_min avant, seulement s'il y en a) et cours (rap_cours_min avant la sonnerie) ; s / e = début et fin du cours, en clair, pour que le script vérifie Pronote juste avant */
  /* 14/12/2026 (demande de l'enseignant : « attention, fin du cours dans 5 minutes… ou plutôt 10 ») : rappel de fin de cours sur le téléphone, réglable (10 ; 0 = jamais) */
  function rapFinMin() { var v = +rapP("rap_fin_min", "⏳ Rappel de fin de cours : minutes avant la fin (0 = jamais)", "number", 10); return isFinite(v) && v >= 0 ? v : 10; }
  function rapTexteFin(c, mn) { return { t: "⏳ Fin du cours dans " + mn + " min · " + c.cls + (c.act ? " (" + c.act + ")" : ""), b: "Fin à " + rapHm(c.en) + (c.inf ? "\n📍 " + c.inf : ""), g: "eps-fin-" + c.en + "-" + rHash(c.cls), u: "/eps-autonomie-numerique/" }; }
  function rapEnvois(C) { var dm = rapDispMin(), cm = rapCoursMin(), fm = rapFinMin(), now = Date.now(), out = [];
    C.forEach(function (c) { if (dm && c.L.length && c.st - dm * 6e4 > now - 5 * 6e4) out.push({ at: c.st - dm * 6e4, c: c, p: rapTexte(c) });
      if (cm && c.st - cm * 6e4 > now - 5 * 6e4) out.push({ at: c.st - cm * 6e4, c: c, p: rapTexteCours(c, cm) });
      if (fm && c.en > c.st + fm * 6e4 && c.en - fm * 6e4 > now - 5 * 6e4) out.push({ at: c.en - fm * 6e4, c: c, p: rapTexteFin(c, fm) }); });
    return out.sort(function (a, b) { return a.at - b.at; }); }
  function rapTexteCours(c, mn) { var d = new Date(c.st), hh = d.getHours() + " h " + ("0" + d.getMinutes()).slice(-2);
    var N = c.L.slice().sort(function (a, z) { return a.nom.localeCompare(z.nom, "fr"); }).map(function (x) { return x.nom + (x.ty === "partiel" ? " (partiel)" : ""); });
    return { t: "🔔 " + c.cls + " à " + hh + (c.act ? " · " + c.act : "") + " (dans " + mn + " min)", b: (rapHoraires(c) + "\n" + (c.inf ? "📍 " + c.inf + "\n" : "") + (N.length ? "🩹 Dispensé" + (N.length > 1 ? "s" : "") + " : " + N.join(", ") : "Aucun dispensé.")).slice(0, 2500), g: "eps-cours-" + c.st + "-" + rHash(c.cls), u: N.length ? "/eps-autonomie-numerique/?ouvrir=dispenses&cls=" + encodeURIComponent(c.cls) : "/eps-autonomie-numerique/" }; }
  /* « 1re sonnerie 10 h 07 · début 10 h 09 · fin 11 h 04 » (demande du 13/12/2026 : rappeler la 1re, la 2e sonnerie et la fin du cours, même après la récréation) */
  function rapHm(t) { var d = new Date(t); return d.getHours() + " h " + ("0" + d.getMinutes()).slice(-2); }
  function rapHoraires(c) { return "⏱ " + (c.s1 && c.s1 < c.st ? "1re sonnerie " + rapHm(c.s1) + " · " : "") + "début " + rapHm(c.st) + (c.en > c.st ? " · fin " + rapHm(c.en) : ""); }
  function rapTexte(c) { var d = new Date(c.st), hh = d.getHours() + " h " + ("0" + d.getMinutes()).slice(-2);
    var b = c.L.slice().sort(function (a, z) { return a.nom.localeCompare(z.nom, "fr"); }).map(function (x) { return "• " + x.nom + " : " + (x.ty === "partiel" ? "inapte partiel" : "inapte total") + ", " + (x.au === c.day ? "aujourd'hui seulement" : "jusqu'au " + fmt(x.au)) + (x.motif ? " — " + x.motif : ""); }).join("\n");
    return { t: "🩹 " + c.cls + " à " + hh + (c.act ? " · " + c.act : "") + " : " + c.L.length + " dispensé" + (c.L.length > 1 ? "s" : ""), b: (rapHoraires(c) + "\n" + b).slice(0, 2500), g: "eps-disp-" + c.st + "-" + rHash(c.cls), u: "/eps-autonomie-numerique/?ouvrir=dispenses&cls=" + encodeURIComponent(c.cls) }; }
  async function rapPost(cfg, rap) { await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, rap: rap }) }); }
  var rapBusy = false;
  async function rapPlan(force) {
    var cfg = shCfg(); if (!cfg || window.EPS_SIM || rapBusy || !(window.crypto && crypto.subtle) || !isTeacher() || navigator.onLine === false) return null;
    rapBusy = true;
    try { var S = rapSubs(), V = S.length ? await rapVapid(false) : null, t0 = new Date(); t0.setHours(0, 0, 0, 0);
      var C = V ? rapEnvois(rapCours(t0, RAPJ)) : [], u = 0; Object.keys(D.items).forEach(function (k) { u = Math.max(u, +(D.items[k] && D.items[k].upd) || 0); }); u = Math.max(u, +((eget() || {}).u) || 0); S.forEach(function (s) { u = Math.max(u, +s.at || 0); });
      var ic = icalUrl(), sig = JSON.stringify([u, ic, S.map(function (s) { return s.ep; }), C.map(function (x) { return [x.at, x.p.t, x.p.b]; })]), old = ""; try { old = localStorage.getItem("eps.rap.sig") || ""; } catch (e) {}
      if (!force && sig === old) return null; if (!S.length && !old) return null;
      var list = []; for (var i = 0; i < C.length; i++) for (var j = 0; j < S.length; j++) { var it = await rapEnvoi1(V, S[j], C[i].at, C[i].p); it.s = C[i].c.st; it.e = C[i].c.en; list.push(it); }
      await rapPost(cfg, { u: u, list: list, ical: ic || "" }); try { localStorage.setItem("eps.rap.sig", sig); localStorage.setItem("eps.rap.next", C.length ? JSON.stringify({ at: C[0].at, st: C[0].c.st, cls: C[0].c.cls, n: C[0].c.L.length }) : ""); } catch (e) {}
      return list.length;
    } finally { rapBusy = false; } }
  function rapReg() { return navigator.serviceWorker.getRegistration("/eps-autonomie-numerique/").then(function (r) { return r || navigator.serviceWorker.register("/sw.js"); }).then(function (r) {
    return r.active ? r : new Promise(function (res) { var w = r.installing || r.waiting; if (!w) return res(r); w.addEventListener("statechange", function () { if (w.state === "activated") res(r); }); }); }); }
  function rapPossible() { var ios = /iPhone|iPad|iPod/.test(navigator.userAgent), st = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return ios && !st ? "Sur iPhone, ouvre l'appli depuis son icône de l'écran d'accueil (iOS 16.4 ou plus récent)." : "Cet appareil ne permet pas les notifications de l'appli.";
    if (ios && !st) return "Sur iPhone, ouvre l'appli depuis son icône de l'écran d'accueil (pas depuis Safari)."; return ""; }
  async function rapMoi() { try { if (rapPossible()) return null; var r = await navigator.serviceWorker.getRegistration("/eps-autonomie-numerique/"); var s = r && await r.pushManager.getSubscription(); return s && rapSubs().some(function (x) { return x.ep === s.endpoint; }) ? s : null; } catch (e) { return null; } }
  async function rapAbonner() {
    var perm = await Notification.requestPermission(); /* en premier : l'iPhone ne demande que pendant l'appui */
    if (perm !== "granted") throw new Error("Notifications refusées. Sur iPhone : Réglages → Notifications → l'appli EPS → Autoriser.");
    if (!shCfg()) throw new Error("Règle d'abord le partage entre tablettes sur cet appareil.");
    var V = await rapVapid(true), reg = await rapReg(), s = await reg.pushManager.getSubscription();
    if (s) { var k = s.options && s.options.applicationServerKey ? rB64u(s.options.applicationServerKey) : ""; if (k && k !== V.pub) { await s.unsubscribe(); s = null; } }
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: rUnb64u(V.pub) });
    var j = s.toJSON(), ua = navigator.userAgent, dev = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : "Ordinateur";
    stPutRaw(RAPK, { id: "rp|s|" + rHash(j.endpoint), k: "rps", ep: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, at: Date.now(), dev: dev }); setTimeout(sync, 300);
    return rapPlan(true); }
  async function rapDesabonner() { var s = await rapMoi(); if (s) { stPutRaw(RAPK, { id: "rp|s|" + rHash(s.endpoint), del: 1 }); try { await s.unsubscribe(); } catch (e) {} setTimeout(sync, 300); } return rapPlan(true); }
  async function rapTest() { var cfg = shCfg(), S = rapSubs(), V = await rapVapid(false); if (!cfg || !S.length || !V) throw new Error("Aucun appareil abonné.");
    var L = []; for (var i = 0; i < S.length; i++) L.push(await rapEnvoi1(V, S[i], Date.now(), { t: "🔔 Rappel test", b: "Les rappels des dispensés arriveront ici, " + RAPMIN + " min avant tes cours.", g: "eps-test" }));
    await rapPost(cfg, { test: 1, list: L }); await new Promise(function (r) { setTimeout(r, 7000); });
    var d = await jsonp(cfg, { rapEtat: 1 }, 15000); return d && d.rapEtat ? d.rapEtat : (d && d.keyOk ? { vieux: 1 } : null); }
  window.EPSRAP = { envois: rapEnvois, sonne: rapSonne, sonne1: rapSonne1, fin: rapFin, horaires: rapHoraires, plan: rapPlan, abonner: rapAbonner, desabonner: rapDesabonner, test: rapTest, subs: rapSubs, moi: rapMoi, possible: rapPossible, cours: rapCours, texte: rapTexte, chiffre: rapChiffre, jwt: rapJwt, vapid: rapVapid };
  (function () { var tm = 0, go = function (ms) { clearTimeout(tm); tm = setTimeout(function () { rapPlan(false).catch(function () {}); }, ms); };
    setTimeout(function () { go(0); }, 9000); window.addEventListener("epsd-change", function () { go(5000); }); window.addEventListener("eps-edt", function () { go(5000); });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") go(4000); }); })();
  /* lien de la notification : <accueil>/?ouvrir=dispenses[&cls=…] ouvre la fenêtre 🩹 Dispenses sur la classe du cours */
  (function () { var m = location.search.match(/[?&]ouvrir=dispenses(?:&cls=([^&]*))?/); if (!m) return; var cls = ""; try { cls = m[1] ? decodeURIComponent(m[1]) : ""; } catch (e) {}
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    setTimeout(function () { if (isTeacher()) dispOpen({ manage: 1, cls: cls }); else manage({ cls: cls }); }, 800); })();
  /* gestion : même fenêtre que la liste, en mode enseignant (code demandé) ; opt = {cls, nouveau} */
  async function manage(opt) {
    if (!(await askCode())) return;
    var cc = curClass(); dispOpen(Object.assign({ manage: 1, cls: cc ? cc.nom : "" }, opt && typeof opt === "object" && !opt.target ? opt : {}));
  }
  /* 🩹 Dispenses restructurées (13/12/2026, demande de l'enseignant : « et l'onglet dispense », après les Réglages) : une seule fenêtre au même
     modèle que les Réglages (regCss : menu à gauche, détail à droite). Menu : 📅 Aujourd'hui (toutes les classes), puis chaque classe avec son
     nombre de dispensés du jour. Une classe : aujourd'hui, à venir, récemment terminées, et ses élèves en cases : un appui sur un élève = nouvelle
     dispense pour lui. Nouvelle dispense sur UNE page (avant : 3 étapes) : classe, un ou plusieurs élèves, durée en un appui (ou dates),
     inapte total / partiel, motif. ✎ modifie une dispense (prolonger, corriger), 🗑 la supprime (confirmation). Sans mode enseignant : lecture
     seule, sans motif, « 🔒 Gérer les dispenses » demande le code. EPSD.show / pastille 🩹 / EPSD.manage ouvrent cette fenêtre (classe de l'appli
     en cours si elle en a une). Identifiants gardés pour les tests : #epsd-new, [data-c], [data-n], [data-q], [data-ty], #epsd-save. */
  function dispCss() { regCss(); if (document.getElementById("epsd-css2")) return; var st = document.createElement("style"); st.id = "epsd-css2";
    st.textContent = ".epsr .epsd-pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));padding-left:1.5px;margin:0 0 6px}" +
      ".epsr .epsd-pk>button{position:relative;min-height:50px;padding:4px 12px;margin:0 0 -1.5px -1.5px;border:1.5px solid #D8D2C4;border-radius:0;background:#fff;text-align:left;font:700 15px system-ui,sans-serif;color:#14171C;cursor:pointer;box-shadow:none;line-height:1.2}" +
      ".epsr .epsd-pk>button.on{background:#232830;border-color:#232830;color:#fff;z-index:1}.epsr .epsd-pk>button.on::before{content:'✓ '}" +
      ".epsr .epsd-pk>button small{display:block;font:600 12px system-ui,sans-serif;color:#B4532A}.epsr .epsd-pk>button.on small{color:#F5C9A8}" +
      ".epsr .epsd-dr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.5fr) auto;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-bottom:1px solid #EEEAE1;min-height:54px;background:#fff}" +
      ".epsr .epsd-dr:last-child{border-bottom:0}.epsr .epsd-dr b{font-weight:800;font-size:16px;overflow:hidden;text-overflow:ellipsis}.epsr .epsd-dr b small{display:block;font:600 12.5px system-ui,sans-serif;color:#6A6F78}" +
      ".epsr .epsd-dr span{color:#3A3F47;font-size:14.5px;line-height:1.35}.epsr .epsd-dr span em{display:block;font-style:normal;color:#8A5A1F;font-size:13.5px}" +
      ".epsr .epsd-dr .epsd-tt{display:inline-block;padding:1px 7px;border-radius:3px;font:800 12.5px system-ui,sans-serif;margin-right:6px;background:#FDF0EE;color:#9C2B10}.epsr .epsd-dr .epsd-tt.p{background:#FFF4DB;color:#8A5A1F}" +
      ".epsr .epsd-ac{display:flex}.epsr .epsd-ac>button{width:44px;height:44px;margin-left:-1.5px;border:1.5px solid #D8D2C4;border-radius:0;background:#fff;font:700 17px system-ui,sans-serif;cursor:pointer;box-shadow:none}" +
      ".epsr .epsd-ac>button:first-child{border-radius:4px 0 0 4px;margin-left:0}.epsr .epsd-ac>button:last-child{border-radius:0 4px 4px 0}" +
      ".epsr .epsd-sec{display:block;font:800 13.5px system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#6A6F78;margin:18px 0 8px}" +
      ".epsr .epsd-in2{display:flex;gap:8px}.epsr .epsd-in2>.epsr-in{flex:1}" +
      "#epsd-w .epsd-wbody{padding:12px 14px 24px}#epsd-w .epsd-box{padding:0;border:0;border-radius:0;background:none;box-shadow:none;max-width:1180px}" +
      "@media (max-width:719px){.epsr .epsd-dr{grid-template-columns:minmax(0,1fr) auto}.epsr .epsd-dr>span{grid-column:1/-1;grid-row:2}}";
    (document.head || document.documentElement).appendChild(st); }
  async function dispOpen(opt) {
    opt = opt || {}; dispCss();
    var R = {}; try { R = await rosters(); } catch (e) {}
    var man = !!opt.manage || isTeacher(), cur = opt.cls ? "c:" + opt.cls : "jour", F = null, msg = "", T0 = today();
    var old = document.getElementById("epsd-w"); if (old) old.remove();
    var w = win("epsd-w", "🩹 Dispenses", "<div data-epsd></div>"), host = w.querySelector("[data-epsd]");
    w.querySelector(".epsd-wtop [data-x]").onclick = function () { w.remove(); };
    function classes() { var L = Object.keys(R); all().forEach(function (x) { if (x.classe && !L.some(function (c) { return norm(c) === norm(x.classe); })) L.push(x.classe); });
      if (opt.cls && !L.some(function (c) { return norm(c) === norm(opt.cls); })) L.push(opt.cls); return L.sort(function (a, b) { return a.localeCompare(b, "fr"); }); }
    function rKey(c) { var k = Object.keys(R).filter(function (x) { return norm(x) === norm(c); })[0]; return k || c; }
    function ofCls(x, c) { return inClass(x, { nom: c, eleves: R[rKey(c)] || [] }); }
    function tt(x) { return '<i class="epsd-tt' + (x.ty === "partiel" ? " p" : "") + '">' + (x.ty === "partiel" ? "Inapte partiel" : "Inapte total") + "</i>"; }
    function rows(L, withCls) { if (!L.length) return '<p class="epsr-mut" style="padding:12px 14px;margin:0">Aucun élève.</p>';
      return L.sort(function (a, b) { return (withCls ? String(a.classe || "").localeCompare(String(b.classe || ""), "fr") : 0) || a.nom.localeCompare(b.nom, "fr"); }).map(function (x) {
        return '<div class="epsd-dr"><b>' + esc(x.nom) + (withCls && x.classe ? "<small>" + esc(x.classe) + "</small>" : "") + "</b><span>" + tt(x) + esc(label(x)) + (man && x.motif ? "<em>" + esc(x.motif) + "</em>" : "") + "</span>" +
          (man ? '<div class="epsd-ac"><button type="button" data-ed="' + esc(x.id) + '" title="Modifier (prolonger, corriger)" aria-label="Modifier">✎</button><button type="button" data-del="' + esc(x.id) + '" title="Supprimer" aria-label="Supprimer">🗑</button></div>' : "<div></div>") + "</div>"; }).join(""); }
    function nav() { var A = activeOn(), C = classes();
      var it = function (id, ico, lab, sub) { return '<button type="button" class="epsr-i' + (id === cur || (F && id === "new") ? " on" : "") + '" data-rs="' + esc(id) + '"><i>' + ico + "</i><span><b>" + esc(lab) + "</b><small>" + esc(sub) + "</small></span></button>"; };
      return '<div class="epsr-g">Vue d\'ensemble</div>' + it("jour", "📅", "Aujourd'hui", A.length ? A.length + " dispensé" + (A.length > 1 ? "s" : "") : "Aucun dispensé") +
        (C.length ? '<div class="epsr-g">Classes</div>' + C.map(function (c) { var n = A.filter(function (x) { return ofCls(x, c); }).length; return it("c:" + c, "👥", c, n ? n + " dispensé" + (n > 1 ? "s" : "") + " aujourd'hui" : "—"); }).join("") : ""); }
    function head(t, help) { var h = '<div class="epsr-h"><h3>' + t + "</h3>" + (help ? '<button type="button" class="epsr-q" data-q-aide aria-label="Aide" title="Aide">?</button>' : "") + "</div>" + (help ? '<p class="epsr-help" data-help hidden>' + help + "</p>" : "") + (msg ? '<p class="epsr-st ok">' + esc(msg) + "</p>" : ""); msg = ""; return h; }
    function shareLine() { var c = shCfg(); return man ? '<p class="epsr-mut" style="margin-top:18px">' + (c ? "✓ Partagées avec toutes tes tablettes et toutes les applis (chiffrées)." + (lastErr ? " ⚠ Dernier échange : " + esc(lastErr) + "." : "") : "⚠ Partage entre tablettes pas réglé : les dispenses restent sur cette tablette.") + ' <button type="button" class="epsr-btn" id="epsd-share" style="min-height:40px;margin-left:6px">⚙ Partage</button></p>' : ""; }
    function bar(c) { return '<div class="epsr-bar">' + (man ? '<button type="button" class="epsr-btn p" id="epsd-new">＋ Nouvelle dispense</button>' + (c ? '<button type="button" class="epsr-btn" id="epsd-mis">🎯 Donner une mission</button>' : "") : '<button type="button" class="epsr-btn p" id="epsd-unl">🔒 Gérer les dispenses</button>') + "</div>"; }
    function vJour() { var A = activeOn(), U = upcoming().filter(function (x) { return man || x.du <= addDays(T0, 7); });
      return head("📅 Aujourd'hui · " + fmt(T0), "Les dispenses sont communes à toutes les applis et à toutes tes tablettes. Le motif n'est visible qu'ici, jamais par les élèves. ✎ pour prolonger ou corriger une dispense.") + bar("") +
        '<span class="epsd-sec">Dispensés aujourd\'hui</span><div class="epsr-tab">' + rows(A, true) + "</div>" +
        '<span class="epsd-sec">' + (man ? "À venir" : "Dans les 7 prochains jours") + '</span><div class="epsr-tab">' + rows(U, true) + "</div>" + shareLine(); }
    function vCls(c) { var A = activeOn().filter(function (x) { return ofCls(x, c); }), U = upcoming().filter(function (x) { return ofCls(x, c) && (man || x.du <= addDays(T0, 7)); }),
        P = man ? all().filter(function (x) { return ofCls(x, c) && x.au < T0 && x.au >= addDays(T0, -30); }).sort(function (a, b) { return a.au < b.au ? 1 : -1; }).slice(0, 10) : [], E = (R[rKey(c)] || []).slice().sort(function (a, b) { return a.localeCompare(b, "fr"); });
      var dis = function (n) { return A.some(function (x) { return nkey(x.nom) === nkey(n); }); };
      return head("👥 " + esc(c), "Touche un élève pour le dispenser. ✎ pour prolonger ou corriger une dispense, 🗑 pour la supprimer.") + bar(c) +
        '<span class="epsd-sec">Aujourd\'hui</span><div class="epsr-tab">' + rows(A, false) + "</div>" +
        (U.length ? '<span class="epsd-sec">À venir</span><div class="epsr-tab">' + rows(U, false) + "</div>" : "") +
        (P.length ? '<span class="epsd-sec">Terminées depuis moins de 30 jours</span><div class="epsr-tab">' + rows(P, false) + "</div>" : "") +
        (man && E.length ? '<span class="epsd-sec">Dispenser un élève</span><div class="epsd-pk">' + E.map(function (n) { return '<button type="button" data-pn="' + esc(n) + '">' + esc(n) + (dis(n) ? "<small>🩹 dispensé(e)</small>" : "") + "</button>"; }).join("") + "</div>" : ""); }
    function vForm() { var ed = !!F.id, C = classes(), E = F.classe ? (R[rKey(F.classe)] || []).slice().sort(function (a, b) { return a.localeCompare(b, "fr"); }) : [], nSel = Object.keys(F.sel).length;
      F.extra.forEach(function (n) { if (!E.some(function (y) { return nkey(y) === nkey(n); })) E.push(n); });
      return head(ed ? "✎ Dispense de " + esc(F.nom) : "＋ Nouvelle dispense", "Une dispense par élève choisi. Le motif reste sur tes tablettes, jamais affiché aux élèves.") +
        (ed ? '<p class="epsr-mut"><b>' + esc(F.nom) + "</b> · " + esc(F.classe || "") + "</p>" :
          '<div class="epsr-f"><label>Classe</label><div class="epsd-pk">' + C.map(function (c) { return '<button type="button" data-c="' + esc(c) + '"' + (F.classe && norm(c) === norm(F.classe) ? ' class="on"' : "") + ">" + esc(c) + "</button>"; }).join("") + "</div>" +
          '<div class="epsd-in2"><input class="epsr-in" id="epsd-oc" placeholder="Autre classe (ex. 1G2)"><button type="button" class="epsr-btn" id="epsd-ocok">OK</button></div></div>' +
          (F.classe ? '<div class="epsr-f"><label>Élève(s) <small>(' + (nSel ? nSel + " choisi" + (nSel > 1 ? "s" : "") : "touche un ou plusieurs noms") + ")</small></label>" +
            (E.length ? '<div class="epsd-pk">' + E.map(function (n) { return '<button type="button" data-n="' + esc(n) + '"' + (F.sel[n] ? ' class="on"' : "") + ">" + esc(n) + "</button>"; }).join("") + "</div>" : '<p class="epsr-mut">Pas de liste d\'élèves pour cette classe sur la tablette : écris le nom.</p>') +
            '<div class="epsd-in2"><input class="epsr-in" id="epsd-on" placeholder="Autre élève : Prénom Nom"><button type="button" class="epsr-btn" id="epsd-onok">Ajouter</button></div></div>' : "")) +
        '<div class="epsr-f"><label>Durée</label><div class="epsr-seg" id="epsd-q">' + [[0, "Aujourd'hui"], [6, "1 semaine"], [13, "2 semaines"], [20, "3 semaines"], [30, "1 mois"], [90, "3 mois"]].map(function (q) { return '<button type="button" data-q="' + q[0] + '"' + (F.q === q[0] ? ' class="on"' : "") + ">" + q[1] + "</button>"; }).join("") + "</div></div>" +
        '<div class="epsr-2"><div class="epsr-f"><label>Du</label><input class="epsr-in" type="date" id="epsd-du" value="' + esc(F.du) + '"></div><div class="epsr-f"><label>Au (inclus)</label><input class="epsr-in" type="date" id="epsd-au" value="' + esc(F.au) + '"></div></div>' +
        '<div class="epsr-f"><label>Inaptitude</label><div class="epsr-seg" id="epsd-ty"><button type="button" data-ty="total"' + (F.ty !== "partiel" ? ' class="on"' : "") + '>Inapte total</button><button type="button" data-ty="partiel"' + (F.ty === "partiel" ? ' class="on"' : "") + ">Inapte partiel</button></div></div>" +
        '<div class="epsr-f"><label>Motif <small>(facultatif, visible seulement ici)</small></label><input class="epsr-in" id="epsd-mo" placeholder="ex. certificat médical, entorse…" value="' + esc(F.motif || "") + '"></div>' +
        '<p class="epsr-st warn" id="epsd-err" hidden></p>' +
        '<div class="epsr-bar">' + (ed ? '<button type="button" class="epsr-btn" id="epsd-del" style="color:#C0392B;border-color:#C0392B">🗑 Supprimer</button>' : "") + '<button type="button" class="epsr-btn" id="epsd-cancel">Annuler</button><button type="button" class="epsr-btn p" id="epsd-save">✓ Enregistrer' + (!ed && nSel > 1 ? " les " + nSel + " dispenses" : " la dispense") + "</button></div>"; }
    function keepF() { if (!F) return; var g = function (id) { var e = host.querySelector("#" + id); return e ? e.value : null; }; var v;
      if ((v = g("epsd-du")) != null) F.du = v; if ((v = g("epsd-au")) != null) F.au = v; if ((v = g("epsd-mo")) != null) F.motif = v; }
    function newF(c, n) { F = { classe: c || "", sel: {}, extra: [], du: T0, au: T0, q: 0, ty: "total", motif: "" }; if (n) F.sel[n] = 1; }
    function draw() {
      host.innerHTML = '<div class="epsr" data-eps-compact style="--epsr-c:var(--app,#1F5F8B)"><div class="epsr-nav" role="navigation" aria-label="Classes">' + nav() + '</div><div class="epsr-main" role="region">' + (F ? vForm() : cur === "jour" ? vJour() : vCls(cur.slice(2))) + "</div></div>";
      var root = host.firstChild, $ = function (q) { return root.querySelector(q); }, $$ = function (q) { return [].slice.call(root.querySelectorAll(q)); };
      root.querySelector(".epsr-nav").onclick = function (e) { var b = e.target.closest("[data-rs]"); if (!b) return; F = null; cur = b.getAttribute("data-rs"); draw(); };
      var q = $("[data-q-aide]"), hp = $("[data-help]"); if (q && hp) q.onclick = function () { hp.hidden = !hp.hidden; };
      var nb = $("#epsd-new"); if (nb) nb.onclick = function () { newF(cur.indexOf("c:") === 0 ? cur.slice(2) : ""); draw(); };
      var ul = $("#epsd-unl"); if (ul) ul.onclick = function () { askCode().then(function (ok) { if (ok) { man = true; draw(); } }); };
      var mi = $("#epsd-mis"); if (mi) mi.onclick = function () { location.href = BASE + "espace/?cls=" + encodeURIComponent(cur.slice(2)) + "#missions"; };
      var sh = $("#epsd-share"); if (sh) sh.onclick = function () { shareSettings(function () { if (w.isConnected) draw(); }); };
      $$("[data-pn]").forEach(function (b) { b.onclick = function () { newF(cur.slice(2), b.getAttribute("data-pn")); draw(); }; });
      $$("[data-ed]").forEach(function (b) { b.onclick = function () { var x = D.items[b.getAttribute("data-ed")]; if (!x) return; F = { id: x.id, classe: x.classe || "", nom: x.nom, sel: {}, extra: [], du: x.du, au: x.au, q: -1, ty: x.ty || "total", motif: x.motif || "" }; F.sel[x.nom] = 1; draw(); }; });
      $$("[data-del]").forEach(function (b) { b.onclick = function () { var x = D.items[b.getAttribute("data-del")]; if (x && confirm("Supprimer la dispense de " + x.nom + " ?")) { remove(x.id); msg = "🗑 Dispense de " + x.nom + " supprimée."; draw(); } }; });
      if (!F) return;
      $$("[data-c]").forEach(function (b) { b.onclick = function () { keepF(); F.classe = b.getAttribute("data-c"); F.sel = {}; F.extra = []; draw(); }; });
      var oc = $("#epsd-ocok"); if (oc) oc.onclick = function () { var v = $("#epsd-oc").value.replace(/\s+/g, " ").trim(); if (!v) return; keepF(); if (!R[rKey(v)]) R[v] = []; F.classe = v; F.sel = {}; F.extra = []; draw(); };
      $$("[data-n]").forEach(function (b) { b.onclick = function () { var n = b.getAttribute("data-n"); if (F.sel[n]) delete F.sel[n]; else F.sel[n] = 1; keepF(); draw(); }; });
      var on = $("#epsd-onok"); if (on) on.onclick = function () { var v = $("#epsd-on").value.replace(/\s+/g, " ").trim(); if (!v) return; keepF(); F.extra.push(v); F.sel[v] = 1; draw(); };
      $$("[data-q]").forEach(function (b) { b.onclick = function () { keepF(); F.q = +b.getAttribute("data-q"); F.au = addDays(F.du || T0, F.q); draw(); }; });
      $$("[data-ty]").forEach(function (b) { b.onclick = function () { keepF(); F.ty = b.getAttribute("data-ty"); $$("[data-ty]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
      $("#epsd-du").onchange = function () { keepF(); if (F.q >= 0) { F.au = addDays(F.du, F.q); $("#epsd-au").value = F.au; } }; $("#epsd-au").onchange = function () { keepF(); F.q = -1; $$("[data-q]").forEach(function (x) { x.classList.remove("on"); }); };
      $("#epsd-cancel").onclick = function () { F = null; draw(); };
      var dl = $("#epsd-del"); if (dl) dl.onclick = function () { if (!confirm("Supprimer la dispense de " + F.nom + " ?")) return; remove(F.id); msg = "🗑 Dispense de " + F.nom + " supprimée."; F = null; draw(); };
      $("#epsd-save").onclick = function () { keepF(); var er = $("#epsd-err"), N = Object.keys(F.sel), bad = function (t) { er.textContent = t; er.hidden = false; };
        if (!F.id && !F.classe) return bad("Choisis la classe.");
        if (!N.length) return bad("Choisis au moins un élève.");
        if (!F.du || !F.au || F.au < F.du) return bad("Vérifie les dates : la fin doit être le jour du début ou après.");
        var mo = (F.motif || "").trim();
        if (F.id) { var x = D.items[F.id]; if (x) { x.du = F.du; x.au = F.au; x.ty = F.ty; x.motif = mo; put(x); } msg = "✓ Dispense de " + F.nom + " modifiée (" + label(x) + ")."; }
        else { N.forEach(function (n) { put({ id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), classe: F.classe, nom: n, du: F.du, au: F.au, ty: F.ty, motif: mo }); });
          msg = "✓ " + (N.length > 1 ? N.length + " dispenses enregistrées" : "Dispense de " + N[0] + " enregistrée") + "."; cur = "c:" + F.classe; }
        F = null; draw(); };
    }
    /* une dispense saisie sur une autre tablette arrive : la liste se met à jour (jamais pendant la saisie d'une nouvelle dispense) */
    var onCh = function () { if (!w.isConnected) { window.removeEventListener("epsd-change", onCh); return; } if (!F) draw(); }; window.addEventListener("epsd-change", onCh);
    if (opt.nouveau && man) newF(opt.cls || "");
    draw(); return w;
  }
  /* ================= Réglages communs (page d'accueil, mode enseignant) =================
     localStorage « eps.reglages.v1 » : {etab, ville, annee, prof, ca, masque:[dossiers], teachMin, u} → tous partagés entre les tablettes
     (un seul utilisateur ; enregistrement chiffré « cfg|commun »). « equipe » est gardé pour une future version partageable.
     window.EPSR.get() → réglages ; EPSR.pdfHead(doc, o) → en-tête commun des bilans PDF (générateurs EPDF / PDFDoc) ;
     EPSR.htmlHead(o) → même en-tête en HTML (Volley-ball). */
  var KR = "eps.reglages.v1", SHARED = ["etab", "ville", "annee", "equipe", "prof", "ca", "masque", "teachMin", "asSheet"];
  function anneeDef() { var d = new Date(), y = d.getFullYear() - (d.getMonth() < 7 ? 1 : 0); return y + "-" + (y + 1); }
  function rget() {
    var r = null; try { r = JSON.parse(localStorage.getItem(KR) || "null"); } catch (e) {}
    r = r || {};
    if (!r.etab || !r.prof) { /* reprise des réglages déjà saisis dans Danse */
      try { var dz = JSON.parse(localStorage.getItem("danse-eps-v1") || "null"), dr = dz && dz.reglages || {}; if (!r.etab && dr.etab) r.etab = dr.etab; if (!r.prof && dr.prof) r.prof = dr.prof; } catch (e) {}
    }
    r.equipe = Array.isArray(r.equipe) ? r.equipe : [];
    if (r.prof && r.equipe.indexOf(r.prof) < 0) r.equipe.push(r.prof);
    if (!r.annee) r.annee = anneeDef();
    if (r.ca === undefined) r.ca = true;
    r.masque = Array.isArray(r.masque) ? r.masque : [];
    r.teachMin = +r.teachMin || 60;
    return r;
  }
  function rset(r, shared) {
    if (shared) { r.u = Math.max(Date.now(), (+r.u || 0) + 1); r.pend = r.u; }
    try { localStorage.setItem(KR, JSON.stringify(r)); } catch (e) {}
    applyReg(); try { window.dispatchEvent(new CustomEvent("eps-reglages")); } catch (e) {}
    if (shared) setTimeout(sync, 300);
  }
  var regSig = "";
  function applyReg() {
    if (!HUB) return;
    var t = isTeacher(), sig = t + "|" + (localStorage.getItem(KR) || "");
    if (sig === regSig) return; regSig = sig;
    var r = rget();
    document.querySelectorAll("a.app[href]").forEach(function (a) {
      var k = a.getAttribute("href").replace(/\/.*$/, ""), off = r.masque.indexOf(k) >= 0;
      a.style.opacity = off && t ? ".45" : "";
      if (off && !t) a.style.display = "none"; else if (!a.hasAttribute("data-eps-teach")) a.style.display = "";
    });
    var h = document.getElementById("eps-etab"); if (h) h.textContent = r.etab ? r.etab + (r.ville ? " · " + r.ville : "") + " — " : "";
    var rs = document.getElementById("eps-regsum"); if (rs) rs.textContent = (r.etab || "Établissement à renseigner") + " · " + (r.prof || "enseignant à choisir") + " · " + r.annee + " — listes d'élèves, partage, sauvegarde";
  }
  /* synchronisation des réglages communs (établissement, année, équipe) */
  async function syncReg(cfg) {
    var r = rget();
    if (r.pend) {
      var x = {}; SHARED.forEach(function (k) { x[k] = r[k]; }); x.u = r.u;
      await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, sync: { dev: "reglages", recs: [{ k: "cfg|commun", u: r.pend, d: 0, x: await enc(cfg.key, JSON.stringify(x)) }] } }) });
      r = rget(); delete r.pend; try { localStorage.setItem(KR, JSON.stringify(r)); } catch (e) {}
      await new Promise(function (res) { setTimeout(res, 1200); });
    }
    for (var lp = 0; lp < 10; lp++) {
      r = rget(); var q = await jsonp(cfg, { pull: 1, since: r.since || 0, pre: "cfg|" });
      if (!q || !q.keyOk || !q.sync) break;
      var L = q.recs || [], ch = false;
      for (var i = 0; i < L.length; i++) {
        if (String(L[i][1]) !== "cfg|commun" || +L[i][3]) continue;
        try { var o = JSON.parse(await dec(cfg.key, L[i][4])); if ((+o.u || 0) > (+r.u || 0) && !r.pend) { SHARED.forEach(function (k) { if (o[k] !== undefined) r[k] = o[k]; }); r.u = o.u; ch = true; } } catch (e) {}
      }
      r.since = L.length ? +L[L.length - 1][0] : Math.max(r.since || 0, +q.seq || 0);
      try { localStorage.setItem(KR, JSON.stringify(r)); } catch (e) {}
      if (ch) { applyReg(); try { window.dispatchEvent(new CustomEvent("eps-reglages")); } catch (e) {} }
      if (!q.more) break;
    }
  }
  /* ================= Emploi du temps (application edt/, mode enseignant) =================
     localStorage « eps.edt.v1 » : {data (export « Appli EPS » de Planif EPS), u, pend, since} → enregistrement chiffré « edt|equipe » partagé entre les tablettes */
  var KE = "eps.edt.v1";
  function eget() { try { return JSON.parse(localStorage.getItem(KE) || "null") || {}; } catch (e) { return {}; } }
  function eset(v) { try { localStorage.setItem(KE, JSON.stringify(v)); } catch (e) {} }
  /* 17/12/2026 (l'enseignant : « mes cours d'aujourd'hui mettent parfois 15 secondes à arriver ») : sur une tablette qui n'a pas encore l'emploi du temps,
     « Aujourd'hui » attendait la fin de tout l'échange (dispenses, listes, magasins…). Un seul relevé de l'emploi du temps à la fois, et lancé tout seul à
     l'ouverture de l'accueil (voir plus bas), sans attendre le reste. */
  function syncEdt(cfg) { if (syncEdt.p) return syncEdt.p; var f = function (x) { syncEdt.p = null; return x; }; syncEdt.p = syncEdt0(cfg).then(f, function (e) { syncEdt.p = null; throw e; }); return syncEdt.p; }
  async function syncEdt0(cfg) {
    var E = eget();
    if (E.pend && (E.data || E.add)) {
      var x = await enc(cfg.key, JSON.stringify({ data: E.data, add: E.add || [], u: E.u }));
      if (x.length < 48000) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, sync: { dev: "edt", recs: [{ k: "edt|equipe", u: E.pend, d: 0, x: x }] } }) });
      E = eget(); delete E.pend; eset(E);
      await new Promise(function (res) { setTimeout(res, 1200); });
    }
    for (var lp = 0; lp < 10; lp++) {
      /* 14/12/2026 : emploi du temps absent de la tablette (« Ton emploi du temps n'est pas encore renseigné ») : on relit tout depuis le début, même si l'ancien repère « since » est resté */
      E = eget(); var q = await jsonp(cfg, { pull: 1, since: (E.data || E.add) ? (E.since || 0) : 0, pre: "edt|" });
      if (!q || !q.keyOk || !q.sync) break;
      var L = q.recs || [], ch = false;
      for (var i = 0; i < L.length; i++) {
        if (String(L[i][1]) !== "edt|equipe" || +L[i][3]) continue;
        try { var o = JSON.parse(await dec(cfg.key, L[i][4])); if (((+o.u || 0) > (+E.u || 0) || !E.data) && !E.pend) { if (o.data) E.data = o.data; if (o.add) E.add = o.add; E.u = o.u; ch = true; } } catch (e) {}
      }
      E.since = L.length ? +L[L.length - 1][0] : Math.max(E.since || 0, +q.seq || 0); eset(E);
      if (ch) try { window.dispatchEvent(new CustomEvent("eps-edt")); } catch (e) {}
      if (!q.more) break;
    }
  }
  /* emploi du temps : get / set ajoutés à window.EPSE sans écraser le module d'évaluation (eps-eval.js : create, store, libs) */
  window.EPSE = Object.assign(window.EPSE || {}, { get: eget, set: function (data) { var E = eget(); E.data = data; E.u = Math.max(Date.now(), (+E.u || 0) + 1); E.pend = E.u; eset(E); setTimeout(sync, 300); },
    /* cours ajoutés dans l'appli (edt/) : gardés quand l'emploi du temps est remis à jour depuis Planif EPS */
    getAdd: function () { return eget().add || []; },
    setAdd: function (L) { var E = eget(); E.add = L; E.u = Math.max(Date.now(), (+E.u || 0) + 1); E.pend = E.u; eset(E); setTimeout(sync, 300); } });
  var APPS = [["acrosport", "Acrosport"], ["escalade", "Escalade"], ["orientation", "Course d'orientation"], ["relais", "Relais Vitesse"], ["volley", "Volley-ball"], ["badminton", "Badminton"], ["danse", "Danse"], ["co-eval", "CO Course"], ["crosstraining", "Cross-training"], ["basket", "Basket-ball"], ["biathlon", "Biathlon"], ["natation", "Natation"], ["tennistable", "Tennis de table"], ["handball", "Handball"], ["ultimate", "Ultimate"], ["step", "Step"]];
  /* ⚙ Réglages restructurés (13/12/2026, demande de l'enseignant : « restructure l'onglet Réglages pour le rendre plus ergonomique ») :
     avant, une longue fenêtre à faire défiler (neuf rubriques mêlées) avec un bouton « Enregistrer » (fermée sans cet appui, la saisie était perdue)
     et des boutons qui fermaient les Réglages pour ouvrir autre chose. Maintenant : menu à gauche (liste), détail à droite, comme iDoceo ;
     cinq rubriques communes (Établissement, Classes, Tablettes, Sauvegarde, Simulation) ; tout s'enregistre seul ; import, listes, corbeille,
     partage s'ouvrent PAR-DESSUS et la rubrique se met à jour quand ils se ferment.
     regView(hôte, {app:[{id, ico, label, sub, view(el, arg) | go()}], nom, color, key, sec, msg}) → {sel(id, arg), flush(), root} :
     dans l'onglet ⚙ Réglages d'une appli (eps-shell.js), les entrées de l'appli viennent en tête ; sur l'accueil, reglages(msg, sec) l'ouvre
     dans une fenêtre win(). Identifiants d'avant gardés (er-etab, er-imp, er-fin…). Sous 720 px, le menu passe en haut. */
  var REG_SECS = [["etab", "🏫", "Établissement", "Bilans, enseignant, AS"], ["cls", "👥", "Classes", "Listes d'élèves"], ["tab", "📱", "Tablettes", "Partage, accueil des élèves"], ["sav", "💾", "Sauvegarde", "Fichier, fin d'année"], ["sim", "🧪", "Simulation", "Bac à sable"]];
  function regCss() { if (document.getElementById("epsr-css")) return; var st = document.createElement("style"); st.id = "epsr-css";
    st.textContent = ".epsr{--epsr-c:#1F5F8B}.epsr{display:grid;grid-template-columns:minmax(200px,250px) minmax(0,1fr);background:#fff;border:1px solid #E6E1D6;border-radius:4px;min-height:min(560px,calc(100vh - 150px));color:#14171C;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:left}" +
      ".epsr .epsr-nav{display:block!important;position:static!important;background:#F7F5F0!important;border-right:1px solid #E6E1D6;padding:6px 0 14px;overflow:visible!important;height:auto!important;flex-direction:column}" +
      ".epsr .epsr-g{font:800 12px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6A6F78;padding:14px 16px 6px}" +
      ".epsr .epsr-i{display:flex!important;flex-direction:row!important;align-items:center;gap:12px;width:100%!important;height:auto!important;min-height:54px;padding:6px 14px 6px 12px!important;margin:0!important;border:0!important;border-left:4px solid transparent!important;border-radius:0!important;background:none!important;text-align:left;font:700 16px system-ui,sans-serif!important;color:#14171C!important;cursor:pointer;box-shadow:none!important;flex:none}" +
      ".epsr .epsr-i>i{font-style:normal;width:26px;text-align:center;flex:none;font-size:19px}.epsr .epsr-i>span{min-width:0;display:block}.epsr .epsr-i b{display:block;font-weight:800}" +
      ".epsr .epsr-i small{display:block;font:500 12.5px system-ui,sans-serif;color:#6A6F78;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".epsr .epsr-i:hover{background:#EFECE4!important}.epsr .epsr-i.on{background:#fff!important;border-left-color:var(--epsr-c)!important;box-shadow:inset 0 1px 0 #E6E1D6,inset 0 -1px 0 #E6E1D6!important}" +
      ".epsr .epsr-main{display:block!important;padding:20px 24px 28px;min-width:0}" +
      ".epsr .epsr-h{display:flex;align-items:center;gap:10px;margin:0 0 16px}.epsr .epsr-h h3{margin:0;flex:1;font:800 22px system-ui,sans-serif;color:#14171C}" +
      ".epsr .epsr-ok{color:#1E7B45;font:700 13px system-ui,sans-serif;opacity:0;transition:opacity .25s}.epsr-ok.v{opacity:1}" +
      ".epsr .epsr-q{flex:none;width:38px;height:38px;border:1.5px solid #C9C2B4;border-radius:4px;background:#fff;font:800 17px system-ui,sans-serif;color:#3A3F47;cursor:pointer}" +
      ".epsr .epsr-help{margin:-6px 0 16px;padding:10px 12px;background:#F5F3EE;border-left:3px solid #C9C2B4;font-size:14.5px;line-height:1.45;color:#3A3F47}" +
      ".epsr .epsr-f{margin:0 0 16px}.epsr .epsr-f>label,.epsr .epsr-ct{display:block;font:800 13.5px system-ui,sans-serif;color:#6A6F78;margin:0 0 7px}" +
      ".epsr .epsr-in{display:block;width:100%;box-sizing:border-box;height:48px;border:1.5px solid #D8D2C4;border-radius:4px;background:#FBFAF7;padding:0 12px;font:500 17px system-ui,sans-serif;color:#14171C}" +
      ".epsr .epsr-in:focus{outline:none;border-color:var(--epsr-c);background:#fff}.epsr-2{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}" +
      ".epsr .epsr-seg{display:flex;flex-wrap:wrap}.epsr .epsr-seg>button,.epsr .epsr-tg>button{min-height:46px;padding:0 18px;margin:0 0 -1.5px -1.5px;border:1.5px solid #D8D2C4;border-radius:0;background:#fff;font:700 15.5px system-ui,sans-serif;color:#14171C;cursor:pointer;box-shadow:none}" +
      ".epsr .epsr-seg>button:first-child{margin-left:0;border-radius:4px 0 0 4px}.epsr .epsr-seg>button:last-child{border-radius:0 4px 4px 0}" +
      ".epsr .epsr-seg>button.on{background:#232830;border-color:#232830;color:#fff;position:relative;z-index:1}" +
      ".epsr .epsr-tg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));padding-left:1.5px}.epsr .epsr-tg>button{text-align:left;padding:0 12px;color:#8A8F98;text-decoration:line-through}" +
      ".epsr .epsr-tg>button.on{color:#14171C;text-decoration:none;background:#EEF4EF;border-color:#B9D3C0;position:relative;z-index:1}.epsr .epsr-tg>button.on::before{content:'✓ ';color:#1E7B45;font-weight:900}" +
      ".epsr .epsr-bar{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}" +
      ".epsr .epsr-btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border:1.5px solid #14171C;border-radius:4px;background:#fff;font:800 15.5px system-ui,sans-serif;color:#14171C;cursor:pointer;box-shadow:none;box-sizing:border-box}" +
      ".epsr .epsr-btn.p{background:var(--epsr-c);border-color:var(--epsr-c);color:#fff}.epsr .epsr-btn:disabled{opacity:.5}" +
      ".epsr .epsr-card{border:1px solid #E6E1D6;border-radius:4px;padding:14px 16px;margin:0 0 16px}" +
      ".epsr .epsr-st{margin:0 0 12px;padding:10px 12px;border-radius:4px;font-weight:700;font-size:15px}.epsr-st.ok{background:#E7F3EC;color:#1E5A37}.epsr-st.warn{background:#FDF0E1;color:#7A4A06}" +
      ".epsr .epsr-mut{color:#6A6F78;font-size:15px;line-height:1.45;margin:0 0 12px}.epsr-warn{color:#7A4A06;font-size:14px;margin:4px 0 0}" +
      ".epsr .epsr-tab{border:1px solid #E6E1D6;border-radius:4px}.epsr-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto 96px 20px;align-items:center;gap:12px;width:100%;min-height:54px;padding:6px 14px;margin:0;border:0!important;border-bottom:1px solid #EEEAE1!important;border-radius:0!important;background:#fff;text-align:left;font:500 16px system-ui,sans-serif;color:#14171C;cursor:pointer;box-shadow:none}" +
      ".epsr .epsr-row:last-child{border-bottom:0!important}.epsr .epsr-row:hover{background:#FAF8F4}.epsr .epsr-row b{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.epsr .epsr-row span{color:#6A6F78;font-size:14.5px;white-space:nowrap}.epsr .epsr-row i{font-style:normal;color:#9AA0A8;font-size:22px}" +
      ".epsr .epsr-tab .epsr-mut{padding:14px;margin:0}" +
      "#epsr-w .epsd-wbody{padding:12px 14px 24px}#epsr-w .epsd-box{padding:0;border:0;border-radius:0;background:none;box-shadow:none;max-width:1180px}" +
      "@media (max-width:719px){.epsr{grid-template-columns:minmax(0,1fr);min-height:0}.epsr .epsr-nav{display:flex!important;flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid #E6E1D6;padding:0}.epsr .epsr-g{display:none}" +
      ".epsr .epsr-i{flex:1 1 30%;width:auto!important;justify-content:center;min-height:48px;padding:4px 8px!important;border-left:0!important;border-bottom:3px solid transparent!important;font-size:14.5px!important;gap:6px}.epsr .epsr-i small{display:none}.epsr .epsr-i>i{width:auto;font-size:17px}" +
      ".epsr .epsr-i.on{border-bottom-color:var(--epsr-c)!important;box-shadow:none!important}.epsr .epsr-main{padding:16px 14px 22px}.epsr .epsr-2{grid-template-columns:minmax(0,1fr)}.epsr .epsr-row{grid-template-columns:minmax(0,1fr) auto 20px}.epsr .epsr-row .epsr-v{display:none}}";
    (document.head || document.documentElement).appendChild(st); }
  /* 🔔 carte « Rappel des dispensés » de ⚙ Réglages → 📱 Tablettes (activer sur cet appareil, test, prochain rappel) */
  function rapUi(el) { if (!el) return; var poss = rapPossible(), S = rapSubs(), nx = null; try { nx = JSON.parse(localStorage.getItem("eps.rap.next") || "null"); } catch (e) {}
    rapMoi().then(function (me) { if (!el.isConnected) return;
      var nd = nx && nx.at ? new Date(nx.st || nx.at + RAPMIN * 6e4) : null, iso = nd ? nd.getFullYear() + "-" + ("0" + (nd.getMonth() + 1)).slice(-2) + "-" + ("0" + nd.getDate()).slice(-2) : "";
      el.innerHTML = (poss ? '<p class="epsr-st warn">' + esc(poss) + "</p>" : "") + (!shCfg() ? '<p class="epsr-st warn">Règle d\'abord le partage entre tablettes (ci-dessus).</p>' : "") +
        '<p class="epsr-mut">' + (me ? "✅ Activé sur cet appareil." : "Pas activé sur cet appareil.") + (S.length ? " Appareils qui reçoivent les rappels : " + esc(S.map(function (x) { return x.dev || "appareil"; }).join(", ")) + "." : "") +
        (nd ? " Prochain rappel : " + esc(fmt(iso)) + " avant le cours de " + nd.getHours() + " h " + ("0" + nd.getMinutes()).slice(-2) + " (" + esc(nx.cls) + ")." : "") + "</p>" +
        '<div class="epsr-bar">' + (!poss && shCfg() ? (me ? '<button type="button" class="epsr-btn" id="er-rap-off">🔕 Désactiver sur cet appareil</button>' : '<button type="button" class="epsr-btn p" id="er-rap-on">🔔 Activer sur cet appareil</button>') : "") +
        (S.length && shCfg() ? '<button type="button" class="epsr-btn" id="er-rap-test">📨 Envoyer un rappel test</button>' : "") + '</div><p class="epsr-mut" data-rapm></p>';
      var m = el.querySelector("[data-rapm]"), say = function (t, bad) { m.textContent = t; m.style.color = bad ? "#9C2B10" : "#1E5A37"; m.style.fontWeight = "700"; };
      var on = el.querySelector("#er-rap-on"); if (on) on.onclick = function () { on.disabled = true; rapAbonner().then(function () { rapUi(el); }, function (e) { on.disabled = false; say(e && e.message || String(e), true); }); };
      var off = el.querySelector("#er-rap-off"); if (off) off.onclick = function () { if (!confirm("Ne plus recevoir les rappels des dispensés sur cet appareil ?")) return; rapDesabonner().then(function () { rapUi(el); }, function () { rapUi(el); }); };
      var ts = el.querySelector("#er-rap-test"); if (ts) ts.onclick = function () { ts.disabled = true; say("Envoi en cours…");
        rapTest().then(function (r) { ts.disabled = false; var L = r && r.last && r.last.test && r.last.res || [];
          if (!r) say("Pas de réponse du script commun (réseau ?).", true);
          else if (r.vieux) say("Ton script Google n'est pas encore à jour : recolle Code.gs dans Apps Script puis « Gérer les déploiements » → nouvelle version.", true);
          else if (L.length && L.every(function (x) { return x[0] >= 200 && x[0] < 300; })) say("✅ Envoyé : la notification doit arriver dans la minute sur " + L.length + " appareil" + (L.length > 1 ? "s" : "") + ".");
          else say("⚠ Envoi refusé : " + (L.map(function (x) { return x[0] + " " + x[1]; }).join(" · ") || "aucune réponse"), true);
        }, function (e) { ts.disabled = false; say(e && e.message || String(e), true); }); };
    }); }
  function regView(host, opt) {
    opt = opt || {}; regCss();
    var A = opt.app || [], KS = "eps.regsec." + (opt.key || "hub"), cur = "", tm = 0, flush = null, msg = opt.msg || "";
    var ids = A.map(function (x) { return x.id; }).concat(REG_SECS.map(function (x) { return x[0]; }));
    var vue = ids.filter(function (id) { return !A.some(function (x) { return x.id === id && !x.view; }); }); /* rubriques qui s'affichent ici (pas les entrées qui ouvrent un autre écran) */
    var item = function (id, ico, lab, sub) { return '<button type="button" class="epsr-i" data-rs="' + esc(id) + '"><i>' + ico + "</i><span><b>" + esc(lab) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span></button>"; };
    host.innerHTML = '<div class="epsr" data-eps-compact style="--epsr-c:' + esc(opt.color || "#1F5F8B") + '"><div class="epsr-nav" role="navigation" aria-label="Rubriques des réglages">' +
      (A.length ? '<div class="epsr-g">' + esc(opt.nom || "Cette appli") + "</div>" + A.map(function (x) { return item(x.id, x.ico || "•", x.label, x.sub); }).join("") + '<div class="epsr-g">Toutes les applis</div>' : "") +
      REG_SECS.map(function (x) { return item(x[0], x[1], x[2], x[3]); }).join("") + '</div><div class="epsr-main" role="region"></div></div>';
    var root = host.querySelector(".epsr"), main = root.querySelector(".epsr-main");
    var $ = function (q) { return main.querySelector(q); };
    function head(t, help) { var h = '<div class="epsr-h"><h3>' + t + '</h3><span class="epsr-ok" data-ok>✓ Enregistré</span>' + (help ? '<button type="button" class="epsr-q" data-q aria-label="Aide" title="Aide">?</button>' : "") + "</div>" +
        (help ? '<p class="epsr-help" data-help hidden>' + help + "</p>" : "") + (msg ? '<p class="epsr-st ok">' + esc(msg) + "</p>" : ""); msg = ""; return h; }
    function fld(l, h) { return '<div class="epsr-f"><label>' + l + "</label>" + h + "</div>"; }
    function seg(id, L, on) { return '<div class="epsr-seg" id="' + id + '">' + L.map(function (x) { return '<button type="button" data-v="' + esc(x[0]) + '"' + (String(x[0]) === String(on) ? ' class="on"' : "") + ">" + esc(x[1]) + "</button>"; }).join("") + "</div>"; }
    function segBind(id, fn) { var g = $("#" + id); if (g) g.onclick = function (e) { var b = e.target.closest("button[data-v]"); if (!b) return; [].forEach.call(g.children, function (x) { x.classList.toggle("on", x === b); }); fn(b.getAttribute("data-v")); }; }
    function okFlash() { var o = $("[data-ok]"); if (!o) return; o.classList.add("v"); clearTimeout(o._t); o._t = setTimeout(function () { o.classList.remove("v"); }, 1500); }
    /* enregistrement automatique : relit les réglages enregistrés, applique le changement, partage seulement ce qui a changé */
    function upd(fn) { var s = rget(), av = JSON.stringify(SHARED.map(function (k) { return s[k]; })); fn(s); var ch = JSON.stringify(SHARED.map(function (k) { return s[k]; })) !== av; if (!ch) return; rset(s, true); okFlash(); }
    function secEtab() { var s = rget();
      main.innerHTML = head("🏫 Établissement", "Ces informations figurent dans l'en-tête de tous les bilans (PDF), dans toutes les applis et sur toutes tes tablettes. Tout s'enregistre seul.") +
        fld("Nom exact de l'établissement", '<input class="epsr-in" id="er-etab" placeholder="Lycée …" value="' + esc(s.etab || "") + '">') +
        '<div class="epsr-2">' + fld("Ville <small>(facultatif)</small>", '<input class="epsr-in" id="er-ville" value="' + esc(s.ville || "") + '">') + fld("Année scolaire", '<input class="epsr-in" id="er-annee" value="' + esc(s.annee) + '">') + "</div>" +
        fld("Enseignant (tel qu'il apparaît sur les bilans)", '<input class="epsr-in" id="er-prof" placeholder="M. …" value="' + esc(s.prof || "") + '">') +
        fld("Champ d'apprentissage (CA) dans l'en-tête des bilans", seg("er-ca", [["1", "Afficher"], ["0", "Masquer"]], s.ca ? "1" : "0")) +
        fld("Fichier d'appel de l'association sportive (lien Google Sheets)", '<input class="epsr-in" id="er-as" placeholder="https://docs.google.com/spreadsheets/d/…" value="' + esc(s.asSheet || "") + '">');
      var F = { etab: $("#er-etab"), ville: $("#er-ville"), annee: $("#er-annee"), prof: $("#er-prof"), asSheet: $("#er-as") };
      flush = function () { clearTimeout(tm); upd(function (s) { s.etab = F.etab.value.trim(); s.ville = F.ville.value.trim(); s.annee = F.annee.value.trim() || anneeDef(); s.prof = F.prof.value.replace(/\s+/g, " ").trim(); s.asSheet = F.asSheet.value.trim(); }); };
      Object.keys(F).forEach(function (k) { F[k].oninput = function () { clearTimeout(tm); tm = setTimeout(flush, 800); }; F[k].onchange = flush; });
      segBind("er-ca", function (v) { upd(function (s) { s.ca = v === "1"; }); }); }
    function secCls() {
      main.innerHTML = head("👥 Classes", "Les listes d'élèves sont communes : une classe importée ici ou dans une appli apparaît dans toutes les applis et sur toutes tes tablettes. Touche une classe pour la renommer, corriger ses élèves, choisir ses activités ou la supprimer.") +
        '<div class="epsr-bar"><button type="button" class="epsr-btn p" id="er-imp">📥 Importer une liste</button><button type="button" class="epsr-btn" id="er-edit">✏️ Modifier les listes</button><button type="button" class="epsr-btn" id="er-trash">🗑 Corbeille</button></div>' +
        '<div class="epsr-tab" id="er-cls"><p class="epsr-mut">Chargement…</p></div>';
      $("#er-imp").onclick = function () { importList(); }; $("#er-edit").onclick = function () { editLists(); }; $("#er-trash").onclick = function () { trOpen(); };
      var el = $("#er-cls"), draw = function () { return allLists().then(function (M) { if (!el.isConnected) return;
        var L = Object.keys(M).map(function (k) { var x = M[k], n = 0; if (x.apps.com) n = x.apps.com.length; else Object.keys(x.apps).forEach(function (a) { n = Math.max(n, (x.apps[a] || []).length); }); return { k: k, nom: x.name, n: n }; })
          .sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr"); });
        el.innerHTML = L.length ? L.map(function (c) { var v = ""; try { v = window.epsVoie ? (epsVoie(c.nom) === "pro" ? "Voie pro" : "Voie générale") : ""; } catch (e) {}
          return '<button type="button" class="epsr-row" data-k="' + esc(c.k) + '"><b>' + esc(c.nom) + "</b><span>" + c.n + " élève" + (c.n > 1 ? "s" : "") + '</span><span class="epsr-v">' + v + "</span><i>›</i></button>"; }).join("")
          : '<p class="epsr-mut">Aucune classe pour l\'instant : importe une liste d\'élèves (Excel, CSV ou export Pronote).</p>';
        [].forEach.call(el.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { editLists(b.getAttribute("data-k")); }; }); }); };
      draw().catch(function () {}); collectLists().catch(function () {}).then(draw).then(function () { return sync(); }).then(draw).catch(function () {}); }
    function secTab() { var s = rget(), on = shCfg();
      main.innerHTML = head("📱 Tablettes", "Le partage relie tes tablettes et ton ordinateur (réglages, listes, résultats) par ton script Google commun, chiffré avec ta clé secrète. À régler une fois sur chaque tablette.") +
        '<div class="epsr-card"><span class="epsr-ct">Partage entre tablettes</span><p class="epsr-st ' + (on ? "ok" : "warn") + '">' + (on ? "✅ Actif : réglages et listes d'élèves communs à toutes tes tablettes." : "⚠️ Pas réglé sur cette tablette : ce que tu enregistres reste sur elle.") + "</p>" +
        '<button type="button" class="epsr-btn' + (on ? "" : " p") + '" id="er-share">⚙ ' + (on ? "Partage entre tablettes" : "Régler le partage") + "</button></div>" +
        '<div class="epsr-card"><span class="epsr-ct">Tablette neuve ou remplacée</span><p class="epsr-mut">Récupère tout sur cette tablette : classes, leçons, évaluations, résultats et données de chaque appli (environ 2 minutes, partage réglé).</p><button type="button" class="epsr-btn" id="er-rest">📥 Tout récupérer sur cette tablette</button></div>' +
        '<div class="epsr-card"><span class="epsr-ct">🔔 Rappel des dispensés sur le téléphone</span><p class="epsr-mut">' + rapDispMin() + ' min avant chaque cours où un élève est dispensé : les élèves, la fin de leur dispense et le motif. ' + rapCoursMin() + ' min avant chaque cours (à la sonnerie) : la classe, la salle et les dispensés. ' + (rapFinMin() ? rapFinMin() + ' min avant la fin de chaque cours : « Fin du cours dans ' + rapFinMin() + ' min ». ' : '') + 'Rédigé et chiffré par tes appareils pour ton téléphone seul ; un cours annulé dans Pronote ne sonne pas. Minutes et sonneries des cours (1re sonnerie, début, fin) : 🎛 Paramètres → « Rappels sur le téléphone ».</p><div data-rap><p class="epsr-mut">…</p></div></div>' +
        fld("Mode enseignant ouvert depuis l'accueil pendant", seg("er-tm", [["30", "30 min"], ["60", "1 h"], ["120", "2 h"], ["240", "4 h"]], s.teachMin)) +
        fld("Activités proposées aux élèves sur l'accueil <small>(touche pour masquer ou afficher)</small>", '<div class="epsr-tg" id="er-apps">' + APPS.map(function (a) { return '<button type="button" data-a="' + a[0] + '"' + (s.masque.indexOf(a[0]) < 0 ? ' class="on"' : "") + ">" + esc(a[1]) + "</button>"; }).join("") + "</div>");
      $("#er-share").onclick = function () { shareSettings(function () { if (root.isConnected && cur === "tab") show("tab"); }); };
      $("#er-rest").onclick = function () { restoreAll(); };
      rapUi($("[data-rap]"));
      segBind("er-tm", function (v) { upd(function (s) { s.teachMin = +v; }); });
      $("#er-apps").onclick = function (e) { var b = e.target.closest("button[data-a]"); if (!b) return; var k = b.getAttribute("data-a"), vis = !b.classList.contains("on"); b.classList.toggle("on", vis);
        upd(function (s) { var i = s.masque.indexOf(k); if (vis && i >= 0) s.masque.splice(i, 1); if (!vis && i < 0) s.masque.push(k); }); }; }
    function secSav() { var s = rget(), f = +s.lastBackup || 0, dd = function (t) { return new Date(t).toLocaleDateString("fr-FR"); }, old = function (t) { return !t || Date.now() - t > (lastBackupJ ? 2 : 9) * 864e5; }, xl = 0; try { xl = +localStorage.getItem("eps.cn.xlsx") || 0; } catch (e) {}
      var drv = lastBackup ? new Date(lastBackup).getTime() : 0, ok = !old(drv) || !old(f);
      main.innerHTML = head("💾 Sauvegarde", "Le fichier réunit toutes les applis de cette tablette (classes, leçons, évaluations, réglages), à garder sur ton ordinateur ou ta clé USB. Les vidéos et les cartes d'OrienRun n'y sont pas.") +
        '<p class="epsr-st ' + (ok ? "ok" : "warn") + '">' + (ok ? "💾 " : "⚠️ ") + "Sauvegarde Drive : " + (drv ? dd(drv) : lastBackup === 0 ? "non installée" : "inconnue") + " · fichier sur cette tablette : " + (f ? dd(f) : "jamais") + (xl ? " · carnet Excel : " + dd(xl) : "") + "</p>" +
        '<div class="epsr-bar"><button type="button" class="epsr-btn p" id="er-save">💾 Enregistrer une sauvegarde</button><label class="epsr-btn" id="er-loadl">♻️ Restaurer…<input type="file" accept=".json,.eps,application/json" id="er-load" hidden></label><button type="button" class="epsr-btn" id="er-fin">📦 Fin d\'année…</button></div>' +
        '<p class="epsr-warn">⚠ Ce fichier contient les données personnelles de tes élèves (noms, notes, dispenses) : garde-le sur un support à toi, ne l\'envoie pas.</p>';
      $("#er-save").onclick = function () { backupSave(); setTimeout(function () { if (root.isConnected && cur === "sav") show("sav"); }, 1300); };
      $("#er-load").onchange = function (e) { var fl = e.target.files[0]; if (fl) backupLoad(fl, null); };
      $("#er-fin").onclick = function () { finAnnee(); }; }
    function secSim() { var sim = !!window.EPS_SIM;
      main.innerHTML = head("🧪 Simulation", sim ? "" : "Tes données sont mises de côté, le partage est coupé, une classe fictive de 8 élèves est installée avec une leçon, des observations et des évaluations. Tu passes librement d'enseignant à élève.") +
        '<p class="epsr-mut">' + (sim ? "Tu es en simulation : rien n'est partagé ni gardé. Quitte-la pour retrouver tes vraies données." : "Explore toutes les applis comme un bac à sable. En quittant, la tablette retrouve exactement ses données.") + "</p>" +
        '<div class="epsr-bar">' + (sim ? '<button type="button" class="epsr-btn p" id="er-sim-x">⏹ Quitter la simulation</button>' : '<button type="button" class="epsr-btn p" id="er-sim">🧪 Entrer en simulation</button>') +
        (demoOn() && !sim ? '<button type="button" class="epsr-btn" id="er-demo-x">🗑 Retirer l\'ancienne classe de démonstration</button>' : "") + "</div>";
      var sm = $("#er-sim"); if (sm) sm.onclick = function () { sm.disabled = true; simEnter(); };
      var sx = $("#er-sim-x"); if (sx) sx.onclick = function () { if (confirm("Quitter la simulation ? Tout ce qui a été fait pendant la simulation est effacé.")) simExit(); };
      var dx = $("#er-demo-x"); if (dx) dx.onclick = function () { if (!confirm("Retirer la classe de démonstration et tout ce qui la concerne (évaluations, leçons, observations), sur toutes les tablettes ?")) return; dx.disabled = true; demoRemove().then(function () { msg = "🗑 Classe de démonstration retirée."; if (root.isConnected) show("sim"); }); }; }
    var SEC = { etab: secEtab, cls: secCls, tab: secTab, sav: secSav, sim: secSim };
    function show(id, arg) {
      if (ids.indexOf(id) < 0) id = vue[0];
      var a = A.filter(function (x) { return x.id === id; })[0];
      if (a && !a.view) { if (flush) { try { flush(); } catch (e) {} } try { a.go(); } catch (e) { console.warn(e); } return; } /* entrée qui ouvre un écran de l'appli */
      if (flush) { try { flush(); } catch (e) {} flush = null; }
      cur = id; try { sessionStorage.setItem(KS, id); } catch (e) {}
      [].forEach.call(root.querySelectorAll("[data-rs]"), function (b) { b.classList.toggle("on", b.getAttribute("data-rs") === id); });
      if (a) { main.innerHTML = ""; try { a.view(main, arg); } catch (e) { console.warn(e); } }
      else SEC[id]();
      var q = $("[data-q]"), hp = $("[data-help]"); if (q && hp) q.onclick = function () { hp.hidden = !hp.hidden; };
      if (root.getBoundingClientRect().top < 0) try { root.scrollIntoView({ block: "start" }); } catch (e) {}
    }
    root.querySelector(".epsr-nav").onclick = function (e) { var b = e.target.closest("[data-rs]"); if (b) show(b.getAttribute("data-rs")); };
    /* une fenêtre ouverte par-dessus (import, listes, corbeille, partage, fin d'année…) qui se ferme → la rubrique se met à jour */
    var mo = new MutationObserver(function (L) { if (!root.isConnected) { mo.disconnect(); if (flush) try { flush(); } catch (e) {} return; }
      if (/^(cls|tab|sav|sim)$/.test(cur) && L.some(function (m) { return [].some.call(m.removedNodes, function (n) { return n.nodeType === 1 && n.classList && n.classList.contains("epsd-ov"); }); })) show(cur); });
    try { mo.observe(document.body, { childList: true }); } catch (e) {}
    var s0 = opt.sec; if (!s0 || vue.indexOf(s0) < 0) { try { s0 = sessionStorage.getItem(KS); } catch (e) {} } if (!s0 || vue.indexOf(s0) < 0) s0 = vue[0];
    show(s0, opt.arg);
    return { sel: show, root: root, flush: function () { if (flush) try { flush(); } catch (e) {} } };
  }
  function reglages(msg, sec) {
    var old = document.getElementById("epsr-w"); if (old) { try { old._ctl.flush(); } catch (e) {} old.remove(); }
    var w = win("epsr-w", "⚙️ Réglages", "<div data-epsr></div>"), ctl = regView(w.querySelector("[data-epsr]"), { msg: msg, sec: sec, key: "hub" }); w._ctl = ctl;
    w.querySelector(".epsd-wtop [data-x]").onclick = function () { ctl.flush(); w.remove(); };
    return w;
  }
  function toastHub(t) {
    var d = document.createElement("div"); d.textContent = t;
    d.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483646;background:#1B1E24;color:#fff;font:700 16px system-ui,sans-serif;padding:12px 20px;border-radius:14px";
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200);
  }  /* message discret commun (disparaît seul) : window.epsToast(texte), pour les applis (30/11/2026) */
  window.epsToast = function (t) { try { toastHub(t); } catch (e) {} };

  /* sauvegarde complète de la tablette (toutes les clés localStorage des applications EPS) */
  /* 📦 Fin d'année (04/12/2026, demande de l'enseignant) : 1) sauvegarde complète ; 2) garder le carnet de chaque élève (résumé de l'année,
     lisible l'année suivante dans le carnet) ; 3) archiver les classes : elles disparaissent des choix de classe de toutes les applis (comme la classe
     démo), sur toutes les tablettes, mais rien n'est effacé ; le carnet et le suivi les montrent toujours (📦), et on peut les réactiver. */
  function archSet(id, on) { var L = lld(), it = L.items[id]; if (!it) return; it.arch = on ? (new Date().getFullYear() - (new Date().getMonth() < 7 ? 1 : 0)) + "" : ""; it.ts = Date.now(); L.pend = L.pend || {}; L.pend[id] = stamp(); L.app[id] = JSON.stringify(it); lsv(L); try { clearTimeout(timer); timer = setTimeout(sync, 1500); } catch (e) {} }
  window.epsArch = function () { var L = lld(), o = []; Object.keys(L.items).forEach(function (k) { var x = L.items[k]; if (x && !x.del && x.arch) o.push(x.nom); }); return o; };
  function finAnnee() { var L = lld(), C = Object.keys(L.items).map(function (k) { return L.items[k]; }).filter(function (x) { return x && !x.del && x.nom && !x.demo; }).sort(function (a, b) { return String(a.nom).localeCompare(String(b.nom), "fr"); });
    var o = overlay('<h3>📦 Fin d\'année</h3>' +
      '<p class="m"><b>1. Sauvegarde complète</b> de cette tablette (toutes les applis), à garder sur ton ordinateur ou ta clé USB.</p><div class="epsd-act" style="justify-content:flex-start"><button type="button" id="fa-save">💾 Enregistrer la sauvegarde</button></div>' +
      '<p class="m" style="margin-top:14px"><b>2. Garder les carnets</b> : un résumé de l\'année de chaque élève (activités, réussites, objectifs) reste lisible l\'année prochaine dans le carnet.</p><div class="epsd-act" style="justify-content:flex-start"><a href="' + BASE + 'carnet/?garder=tout" style="display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border:2px solid #1B1E24;border-radius:4px;font:800 16px system-ui,sans-serif;color:#1B1E24;text-decoration:none">📒 Garder le carnet de toutes les classes</a></div>' +
      '<p class="m" style="margin-top:14px"><b>3. Archiver les classes</b> de l\'année : elles ne sont plus proposées dans les applis (rien n\'est effacé ; elles restent dans le carnet et le suivi, et se réactivent d\'un appui).</p>' +
      '<div id="fa-cls" style="display:flex;flex-wrap:wrap;gap:0">' + C.map(function (x) { return '<button type="button" data-fa="' + esc(x.id) + '" style="min-height:44px;padding:0 14px;margin:0 -2px -2px 0;border:2px solid #1B1E24;border-radius:0;font:800 15px system-ui,sans-serif;background:' + (x.arch ? "#E6E1D6;color:#6A6F78" : "#fff;color:#1B1E24") + '">' + (x.arch ? "📦 " : "") + esc(x.nom) + "</button>"; }).join("") + "</div>" +
      '<p class="m" style="font-size:13px">Touche une classe pour l\'archiver (📦) ou la réactiver.</p><div class="epsd-act"><button class="p" data-x>Fermer</button></div>');
    try { o.style.zIndex = "2147483300"; } catch (e) {}
    o.querySelector("#fa-save").onclick = backupSave;
    [].forEach.call(o.querySelectorAll("[data-fa]"), function (b) { b.onclick = function () { var it = lld().items[b.dataset.fa]; if (!it) return; var on = !it.arch; if (on && !confirm("Archiver la classe « " + it.nom + " » ? Elle ne sera plus proposée dans les applis (rien n'est effacé).")) return; archSet(it.id, on); o.remove(); finAnnee(); }; }); }
  function backupSave() {
    var data = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k === "eps.teach.until") continue; data[k] = localStorage.getItem(k); }
    var r = rget(), d = new Date(), dd = ("0" + d.getDate()).slice(-2) + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + d.getFullYear();
    var blob = new Blob([JSON.stringify({ type: "eps-autonomie-numerique", v: 1, date: d.toISOString(), etab: r.etab || "", prof: r.prof || "", data: data })], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "EPS_sauvegarde_" + (r.prof ? norm(r.prof).replace(/ /g, "-") + "_" : "") + dd + ".json";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    try { var rr = rget(); rr.lastBackup = Date.now(); localStorage.setItem(KR, JSON.stringify(rr)); } catch (e) {}
  }
  function backupLoad(file, o) {
    var fr = new FileReader();
    fr.onload = function () {
      var j = null; try { j = JSON.parse(fr.result); } catch (e) {}
      if (!j || j.type !== "eps-autonomie-numerique" || !j.data) { alert("Ce fichier n'est pas une sauvegarde EPS – Autonomie et Numérique."); return; }
      var n = Object.keys(j.data).length, when = new Date(j.date).toLocaleString("fr-FR");
      if (!confirm("Restaurer la sauvegarde du " + when + (j.prof ? " (" + j.prof + ")" : "") + " ?\n\n" + n + " éléments. Les données actuelles de cette tablette seront remplacées par celles du fichier.")) return;
      Object.keys(j.data).forEach(function (k) { try { localStorage.setItem(k, j.data[k]); } catch (e) {} });
      if (o) o.remove(); toastHub("Sauvegarde restaurée"); setTimeout(function () { location.reload(); }, 900);
    };
    fr.readAsText(file);
  }
  /* en-tête commun des bilans PDF (même présentation que Danse) */
  function headInfo(o) {
    var r = rget();
    return { l1: (o.act || "") + (o.titre ? " — " + o.titre : ""), l2: [r.etab, r.prof, "EPS" + (r.ca && o.ca ? " · " + o.ca : "")].filter(Boolean).join(" · "),
      r1: o.nom || "", r2: [o.classe, o.lecon, o.date].filter(Boolean).join(" · ") };
  }
  function pdfHead(doc, o) {
    var h = headInfo(o), M = doc.M, W = doc.W - 2 * M, top = 26, HH = 58, half = W * 0.58;
    if (!o.noPage) doc.page();
    doc.rect(M, top, W, HH, "#14171C"); doc.rect(M, top, 6, HH, o.ac || "#D9481F");
    doc.text(M + 18, top + 25, h.l1, { size: 14.5, bold: true, color: "#ffffff", max: half - 20 });
    doc.text(M + 18, top + 44, h.l2, { size: 9, color: "#A9AEB8", max: half - 20 });
    doc.text(M + W - 14, top + 25, h.r1, { size: 14.5, bold: true, color: "#ffffff", align: "right", max: W - half - 20 });
    doc.text(M + W - 14, top + 44, h.r2, { size: 9, color: "#A9AEB8", align: "right", max: W - half - 20 });
    if (o.info) doc.text(M, top + HH + 18, o.info, { size: 9.5, bold: true, color: "#1B1E24", max: W });
    doc.y = top + HH + (o.info ? 34 : 24);
    return doc;
  }
  function htmlHead(o) {
    var h = headInfo(o);
    return '<div style="display:flex;background:#14171C;color:#fff;margin:0 0 14px;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Arial,Helvetica,sans-serif">' +
      '<div style="width:7px;background:' + esc(o.ac || "#7A3E9D") + '"></div><div style="flex:1;display:flex;justify-content:space-between;gap:14px;align-items:center;padding:9px 14px">' +
      '<div><div style="font-size:17px;font-weight:700">' + esc(h.l1) + '</div><div style="font-size:12px;color:#A9AEB8">' + esc(h.l2) + "</div></div>" +
      '<div style="text-align:right"><div style="font-size:17px;font-weight:700">' + esc(h.r1) + '</div><div style="font-size:12px;color:#A9AEB8">' + esc(h.r2) + "</div></div></div></div>";
  }
  /* ================= Écran élève commun : « Choisis ta classe » + ressources sans classe =================
     Chaque application enregistre sa configuration (avant ou après le chargement de ce fichier) :
       (window.EPSG_Q = window.EPSG_Q || []).push({ app, sub, color, icon(svg), classes(): [{id, nom, n, note}],
         current(): id, select(id), resources: [{ico, label, sub, open()}], teacher(), when(): bool, noClass: {label, sub, open()} });
     L'écran s'affiche au chargement de l'application, en mode élève seulement (when() permet de l'éviter). */
  var GATE = null, DEMO_NOM = "DÉMO (fictive)";
  function gateCss() {
    if (document.getElementById("epsg-css")) return;
    var st = document.createElement("style"); st.id = "epsg-css";
    st.textContent = ".epsg{position:fixed;inset:0;z-index:2147483000;background:#F5F3EE;overflow:auto;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#1B1E24;-webkit-font-smoothing:antialiased}" +
      ".epsg *{box-sizing:border-box}.epsg-hd{color:#fff;padding:calc(env(safe-area-inset-top) + 18px) 22px 20px;display:flex;align-items:center;gap:14px}" +
      ".epsg-ic{width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;flex:none}.epsg-ic svg{width:30px;height:30px}" +
      ".epsg-hd h1{margin:0;font-size:26px;font-weight:800;letter-spacing:-.01em;line-height:1.1}.epsg-hd p{margin:3px 0 0;font-size:14px;opacity:.82;font-weight:600}" +
      ".epsg-home{margin-left:auto;display:inline-flex;align-items:center;gap:7px;height:40px;color:#D5D8DE;text-decoration:none;font-weight:700;font-size:14px;border:1.5px solid #3A3F47;border-radius:10px;padding:0 12px;white-space:nowrap}" +
      ".epsg-in{max-width:1100px;margin:0 auto;padding:22px 22px 120px}.epsg h2{font-size:22px;font-weight:800;margin:4px 0 12px}" +
      ".epsg-lab{font-size:12px;letter-spacing:.09em;text-transform:uppercase;color:#6A6F78;font-weight:800;margin:26px 0 10px}" +
      ".epsg-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}" +
      ".epsg-c{background:#fff;border:2px solid #E6E1D6;border-radius:14px;padding:16px;text-align:left;cursor:pointer;font:inherit;color:inherit;min-height:84px;transition:border-color .15s}" +
      ".epsg-c b{display:block;font-size:21px;font-weight:800}.epsg-c span{display:block;font-size:13px;color:#6A6F78;margin-top:4px;font-weight:600}" +
      ".epsg-c.on{border-width:3px}.epsg-c.nl{border-style:dashed;background:transparent}" +
      ".epsg-r{display:flex;align-items:center;gap:10px;border:0;border-radius:12px;padding:13px 14px;text-align:left;cursor:pointer;font:inherit;font-weight:700;font-size:15px}" +
      ".epsg-r i{font-style:normal;font-size:20px}.epsg-r small{display:block;font-weight:600;font-size:12px;opacity:.8}" +
      ".epsg-ft{margin-top:34px;text-align:center}.epsg-ft button{font:inherit;font-weight:700;font-size:15px;color:#6A6F78;background:#fff;border:1.5px solid #DDD7CA;border-radius:12px;padding:11px 18px;cursor:pointer}" +
      ".epsg-empty{background:#fff;border-radius:14px;padding:18px;color:#6A6F78;font-weight:600}" + /* téléphone (07/12/2026) : bandeau sur une ligne, plus rien de coupé à droite */
      "@media(max-width:560px){.epsg-hd{padding:calc(env(safe-area-inset-top) + 12px) 10px 12px;gap:6px}.epsg-hd>.epsb{margin:0!important}.epsg-hd>[data-eps-upd-slot]:empty{display:none}.epsg-hd h1{font-size:17px}.epsg-hd p{display:none}.epsg-home{font-size:0!important;gap:0;padding:0 10px}}";
    document.head.appendChild(st);
  }
  function tint(hex, a) { var h = String(hex || "#444").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h, 16); return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function gateClose() { var g = document.querySelector(".epsg"); if (g) g.remove(); try { document.documentElement.style.overflow = ""; } catch (e) {} }
  window.EPSG_REFRESH = function () { gateOpen(); };
  function gateOpen() {
    var G = GATE; if (!G) return;
    /* une ressource élève en plein écran est ouverte (multicompteur, « je m'entraîne en autonomie ») : l'écran « Choisis ta classe » ne doit pas la recouvrir
       (Badminton le rouvre à chaque rafraîchissement tant qu'aucune classe n'est choisie : un élève en train de compter était bloqué, 29/11/2026) ; il revient à la fermeture */
    if (document.getElementById("lc-on") || document.getElementById("lc-au")) { clearTimeout(gateOpen._w); gateOpen._w = setTimeout(gateOpen, 1200); return; }
    gateCss(); var OLD = document.querySelector(".epsg"); /* 🎬 29/11/2026 : écran redessiné seulement si son contenu change, et en place (avant : retiré puis remis 2 à 3 fois au chargement) */
    var col = G.color || "#1B1E24", L = [];
    try { L = (G.classes && G.classes()) || []; } catch (e) {}
    if (window.EPS_VUE_LIBRE) L = L.filter(function (c) { return cmp(c.nom) === cmp(DEMO_NOM); }); /* 🔓 vue élève, mode libre (05/12/2026) : l'écran « Choisis ta classe » de la tablette hors leçon, avec la seule classe fictive */
    if (!window.EPS_VUE_ELEVE && !window.EPS_SIM) L = L.filter(function (c) { return cmp(c.nom) !== cmp(DEMO_NOM); }); /* les élèves ne voient jamais la classe fictive (demande de l'enseignant, 27/11/2026) : elle n'est proposée que dans la 👁 Vue élève et en 🧪 simulation */
    var cur = ""; try { cur = G.current ? G.current() : ""; } catch (e) {}
    /* 🗓 période de l'activité (01/12/2026) : classes en cours d'abord ; à venir et terminées repliées sous « Autres classes », avec leur remarque */
    var ACO = CK_APP[appDir()], ETA = {}, HORS = []; if (ACO && !window.EPS_VUE_ELEVE && !window.EPS_SIM) { L.forEach(function (c) { var e = null; try { e = actEtat(c.nom, ACO); } catch (er) {} if (e) ETA[c.id] = e; });
      if (Object.keys(ETA).length) { HORS = L.filter(function (c) { return ETA[c.id] && ETA[c.id].k !== "encours" && c.id !== cur; }); L = L.filter(function (c) { return HORS.indexOf(c) < 0; }); } }
    var R = (G.resources || []).concat(G.noCommon ? [] : (window.EPSG_COMMON || []).filter(function (r) { try { return !r.when || r.when(); } catch (e) { return false; } })); /* noCommon (CCF, 07/12/2026) : le jour de l'épreuve, aucune ressource commune sur l'écran des classes */
    var d = document.createElement("div"); d.className = "epsg";
    d.innerHTML = '<div class="epsg-hd" style="background:#14171C;box-shadow:inset 0 -4px 0 ' + col + '"><div class="epsg-ic" style="background:' + col + '">' + (G.icon || "") + '</div><div style="flex:1"><h1>' + esc(G.app || "") + '</h1>' + (G.sub ? "<p>" + esc(G.sub) + "</p>" : "") + '</div><span data-eps-upd-slot></span><a class="epsg-home" href="' + BASE + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>Accueil</a></div>' +
      '<div class="epsg-in">' + (function () { /* classe déjà choisie aujourd'hui sur cette tablette : un seul appui pour continuer */
        var last = null; try { last = JSON.parse(localStorage.getItem("eps.gate.last." + appDir()) || "null"); } catch (e) {}
        var c = last && last.day === today() ? L.filter(function (x) { return String(x.id) === String(last.id); })[0] : null;
        /* 🏠 Accueil de l'élève, le même dans toutes les activités (28/11/2026) : trois tuiles dès que la classe du jour est connue : ma leçon, mon activité, mon bilan.
           Aucun appui de plus : au premier passage l'élève choisit sa classe comme avant ; les tuiles l'attendent quand il revient par « Accueil ». */
        /* 📅 classe déjà sélectionnée d'après l'emploi du temps (05/12/2026, demande de l'enseignant : « en fonction de mon emploi du temps, tu mets
           déjà la sélection de la classe avec la possibilité de changer ») : cours de cette activité en ce moment (ou dans 15 min) → grande tuile
           « ▶ C'est ma classe » ; la liste reste dessous pour changer. Les ressources sans classe restent accessibles avant tout choix. */
        if (!c) { var nowC = null; try { var t0 = Date.now(); L.forEach(function (x) { if (nowC) return; var S0 = edtSlots(x.nom, ACO || null, t0 - 5 * 6e4, 1) || []; if (S0[0] && S0[0].at - 15 * 6e4 <= t0 && t0 <= S0[0].end) nowC = x; }); } catch (e) { nowC = null; }
          if (!nowC || window.EPS_VUE_ELEVE) return "";
          return '<div class="epsg-g" data-eps-edtc style="grid-template-columns:1fr;margin:0 0 18px"><button class="epsg-c on" data-c="' + esc(nowC.id) + '" style="border-color:' + col + ';margin:0;display:block;text-align:left"><b>▶ ' + esc(nowC.nom) + '</b><span>📅 Cours en ce moment d\'après l\'emploi du temps · touche pour commencer, ou choisis une autre classe ci-dessous</span></button></div>'; }
        var lvT = ""; try { var LV = window.EPSLC && EPSLC.liveFor ? EPSLC.liveFor(c.nom) : null; lvT = LV ? String(LV.titre || "Leçon du jour") : ""; } catch (e) {}
        var carOn = false; try { var CV = JSON.parse(localStorage.getItem("eps.carnet.v1") || "null"); carOn = !!(CV && CV.items && CV.items.cfg && CV.items.cfg.on); } catch (e) {}
        var T3 = "border-color:" + col + ";margin:0;display:block;text-align:left";
        return '<div class="epsg-g" data-eps-accueil style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));margin:0 0 18px">' +
          '<button class="epsg-c' + (lvT ? " on" : "") + '" data-lec="' + esc(c.id) + '" style="' + (lvT ? T3 : "margin:0;display:block;text-align:left") + '"><b>📅 Ma leçon</b><span>' + esc(lvT || "Pas de leçon lancée pour l'instant") + "</span></button>" +
          '<button class="epsg-c on" data-c="' + esc(c.id) + '" style="' + T3 + '"><b>▶ Continuer : ' + esc(c.nom) + "</b><span>Mon activité, mes résultats</span></button>" +
          '<button class="epsg-c" data-bil="' + (carOn ? "carnet" : "mon-bilan") + '" style="margin:0;display:block;text-align:left"><b>📒 Mon bilan</b><span>' + (carOn ? "Mon carnet, mes progrès" : "Mon espace EPS, avec mon code") + "</span></button></div>"; })() + '<h2>Choisis ta classe</h2>' +
      (L.length || G.noClass ? '<div class="epsg-g">' + L.map(function (c) {
        return '<button class="epsg-c' + (c.id === cur ? " on" : "") + '" data-c="' + esc(c.id) + '" style="box-shadow:inset 0 7px 0 ' + (window.EPSWHO && EPSWHO.voieCol ? EPSWHO.voieCol(c.nom) : "#1F5FBF") + (c.id === cur ? ";border-color:" + col : "") + '"><b>' + esc(c.nom) + '</b><span>' + esc(c.note || (c.n != null ? c.n + " élève" + (c.n > 1 ? "s" : "") : "")) + (ETA[c.id] && ETA[c.id].k !== "encours" ? " · " + esc(ETA[c.id].t) : "") + "</span></button>";
      }).join("") + (HORS.length ? '<details class="epsg-hors" style="grid-column:1/-1;margin-top:6px"><summary style="cursor:pointer;font-weight:800;color:#6A6F78;padding:8px 0">Autres classes (' + HORS.length + ") : pas cette activité en ce moment</summary>" + '<div class="epsg-g" style="margin-top:8px">' + HORS.map(function (c) {
        return '<button class="epsg-c" data-c="' + esc(c.id) + '" style="opacity:.7"><b>' + esc(c.nom) + "</b><span>" + esc(ETA[c.id].t) + "</span></button>"; }).join("") + "</div></details>" : "") + (G.noClass ? '<button class="epsg-c nl" data-nl="1"><b style="font-size:17px">' + esc(G.noClass.label || "Sans liste") + "</b><span>" + esc(G.noClass.sub || "") + "</span></button>" : "") + "</div>"
        : '<div class="epsg-empty">Aucune classe sur cette tablette pour l\'instant : demande à ton enseignant.' + (function () { try { return G.vide ? G.vide() : ""; } catch (e) { return ""; } })() + "</div>") +
      (R.length ? '<div class="epsg-lab">Ressources · sans classe</div><div class="epsg-g">' + R.map(function (r, i) {
        return '<button class="epsg-r" data-r="' + i + '" style="background:' + tint(col, .12) + ';color:' + col + '"><i>' + (r.ico || "📘") + "</i><span>" + esc(r.label) + (r.sub ? "<small>" + esc(r.sub) + "</small>" : "") + "</span></button>";
      }).join("") + "</div>" : "") +
      "</div>"; /* accès enseignant : 3 appuis rapides (ou appui long) sur le logo de l'appli, sans bouton visible pour les élèves */
    /* 🏟 style « Terrain » (01/01/2027, eps-terrain.js) : le même écran, dessiné sur le sol de l'activité, avec trois portes : ma leçon, m'entraîner, mon bilan */
    if (window.EPSSOL && EPSSOL.on) { var TI = d.querySelector(".epsg-in"); if (TI) TI.outerHTML = EPSSOL.gate((function () { var o = { app: G.app || "", dir: appDir(), L: L.map(function (c) { return { id: c.id, nom: c.nom, n: c.n, note: c.note, eta: ETA[c.id] && ETA[c.id].k !== "encours" ? ETA[c.id].t : "" }; }), cur: cur, noClass: G.noClass, R: R, voie: function (n) { return window.EPSWHO && EPSWHO.voieCol ? EPSWHO.voieCol(n) : "#1F5FBF"; } };
      try { o.vide = G.vide ? G.vide() : ""; } catch (e) {} var H0 = d.querySelector(".epsg-hors"); o.hors = H0 ? H0.outerHTML : "";
      var t3 = d.querySelector("[data-eps-accueil]"), e1 = d.querySelector("[data-eps-edtc] [data-c]"), id; if (t3) { id = (t3.querySelector("[data-c]") || t3.querySelector("[data-lec]")).getAttribute(t3.querySelector("[data-c]") ? "data-c" : "data-lec"); o.c = L.filter(function (x) { return String(x.id) === String(id); })[0]; try { var lv = window.EPSLC && EPSLC.liveFor ? EPSLC.liveFor(o.c.nom) : null; o.lec = lv ? String(lv.titre || "Leçon du jour") : ""; } catch (e) {} o.car = !!t3.querySelector('[data-bil="carnet"]'); }
      else { if (e1) { id = e1.getAttribute("data-c"); o.edt = L.filter(function (x) { return String(x.id) === String(id); })[0]; } try { var cv = JSON.parse(localStorage.getItem("eps.carnet.v1") || "null"); o.car = !!(cv && cv.items && cv.items.cfg && cv.items.cfg.on); } catch (e) {} } return o; })()); }
    d.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (window.EPSSOL && EPSSOL.appui(d, b)) return;
      if (b.dataset.c != null) { try { localStorage.setItem("eps.gate.last." + appDir(), JSON.stringify({ id: b.dataset.c, day: today(), nom: ((L.filter(function (x) { return String(x.id) === String(b.dataset.c); })[0] || {}).nom) || "" })); } catch (er) {} gateClose(); try { G.select(b.dataset.c); } catch (er) {} }
      else if (b.dataset.lec != null) { var idL = b.dataset.lec, nomL = ((L.filter(function (x) { return String(x.id) === String(idL); })[0] || {}).nom) || ""; gateClose(); try { G.select(idL); } catch (er) {}
        setTimeout(function () { try { var LV2 = window.EPSLC && EPSLC.liveFor ? EPSLC.liveFor(nomL) : null; if (LV2 && LV2.open) LV2.open(); } catch (er) {} }, 700); }
      else if (b.dataset.bil) { try { location.href = BASE + b.dataset.bil + "/"; } catch (er) {} }
      else if (b.dataset.vd != null) { try { G.recharger && G.recharger(); } catch (er) {} }
      else if (b.dataset.nl) { gateClose(); try { G.noClass.open(); } catch (er) {} }
      else if (b.dataset.r != null) { gateClose(); try { R[+b.dataset.r].open(); } catch (er) {} }
      else if (b.dataset.t) { gateClose(); try { G.teacher(); } catch (er) {} }
    });
    var hh = d.innerHTML, hk = hh.length + ":" + (function (t) { var h = 5381; for (var q = 0; q < t.length; q++) h = ((h << 5) + h + t.charCodeAt(q)) | 0; return h; })(hh);
    if (OLD && OLD.isConnected && OLD.getAttribute("data-h") === hk) { try { document.documentElement.style.overflow = "hidden"; } catch (e) {} return; }
    d.setAttribute("data-h", hk);
    try { var TV = OLD && window.EPSSOL && EPSSOL.on ? OLD.querySelector("[data-tr-pan]:not([hidden])") : null; if (TV && d.querySelector('[data-tr-pan="' + TV.getAttribute("data-tr-pan") + '"]')) EPSSOL.appui(d, { dataset: { tr: TV.getAttribute("data-tr-pan") } }); } catch (e) {}
    if (OLD && OLD.isConnected) { var sy = OLD.scrollTop; OLD.replaceWith(d); d.scrollTop = sy; try { barNow(); } catch (e) {} } else document.body.appendChild(d);
    try { document.documentElement.style.overflow = "hidden"; } catch (e) {}
  }
  /* 👁 Vue élève (cadre ?vue=eleve) : on arrive toujours sur la classe fictive, prête à être parcourue, jamais sur une vraie classe
     (demande de l'enseignant, 27/11/2026). La classe fictive est créée au besoin ; sa fiche de leçon est remise « du jour » ;
     l'appli prépare ce qu'il lui faut avec cfg.demo(nom de la classe) (leçon du jour, groupes, équipes…) puis cfg.select(id).
     Le choix reste dans le cadre (voir eps-lists.js) : la tablette et les élèves ne sont pas touchés. « Changer de classe » reste possible. */
  var VUE_DEMO = 0;
  function vueDemoFiche() { try { var a = appDir(); if (!DEMO_APPS[a] || window.EPS_VUE_LIBRE) return; var k = "eps.lecons." + a + ".v1", V = stLd(k), l = V.items["demo-" + a], now = Date.now();
    /* 15/12/2026 (Cross-training : « dans la vue élève, je ne vois pas la leçon que j'ai prévue ») : une appli qui montre sa propre leçon prévue
       (window.epsVueFiche() === false) n'a pas la fiche de démonstration par-dessus ; une ancienne programmation de cette fiche est retirée */
    var sans = false; try { sans = typeof window.epsVueFiche === "function" && window.epsVueFiche() === false; } catch (e) {}
    if (sans) { if (l && !l.del && (l.prog || []).some(function (p) { return p && cmp(p.c) === cmp(DEMO_NOM); })) { l.prog = l.prog.filter(function (p) { return p && cmp(p.c) !== cmp(DEMO_NOM); }); stPutRaw(k, l); } return; }
    if (!l || l.del) { stPutRaw(k, demoLesson(a, DEMO_APPS[a], now - 30000)); return; }
    var ok = (l.prog || []).some(function (p) { return p && cmp(p.c) === cmp(DEMO_NOM) && p.at > now - 90 * 60000 && p.at <= now; });
    if (!ok) { l.prog = (l.prog || []).filter(function (p) { return p && cmp(p.c) !== cmp(DEMO_NOM); }).concat([{ c: DEMO_NOM, at: now - 30000 }]); stPutRaw(k, l); } } catch (e) {} }
  function vueDemo(n) {
    var G = GATE; if (!G || VUE_DEMO === 2) return;
    if (!n) { VUE_DEMO = 1; try { gateCss(); gateClose(); var w = document.createElement("div"); w.className = "epsg"; w.innerHTML = '<div class="epsg-in"><div class="epsg-empty" style="margin-top:40px;text-align:center">👁 Vue élève · ouverture de la classe fictive…</div></div>'; document.body.appendChild(w); } catch (e) {}
      if (!demoOn()) { demoCreate().then(function () { vueDemo(1); }, function () { vueDemo(1); }); return; } }
    if (n <= 1) vueDemoFiche();
    try { if (G.demo) G.demo(DEMO_NOM); } catch (e) { console.warn(e); }
    var L = []; try { L = (G.classes && G.classes()) || []; } catch (e) {}
    var d = L.filter(function (c) { return cmp(c.nom) === cmp(DEMO_NOM); })[0];
    if (!d) { if (n < 20) setTimeout(function () { vueDemo(n + 1); }, 400); else { VUE_DEMO = 2; gateOpen(); } return; } /* classe fictive absente de cette appli : écran habituel */
    VUE_DEMO = 2; gateClose(); try { G.select(d.id); } catch (e) { console.warn(e); }
  }
  /* 🧩 Outils à manipuler (13/12/2026) : dans la vue élève « Outils », la liste des outils propres à l'activité (window.epsOutils = function → [{id, ico, nom, sub, go}]).
     Chaque outil s'ouvre directement, sur la classe fictive, sans choisir de groupe ni d'élève : go() fait les choix à la place de l'élève.
     On revient à la liste par « 🧩 Outils » de la barre de l'enseignant (le cadre est rechargé). Rien n'est proposé aux élèves. */
  /* 🎬 gestes en 3D et jeux (01/01/2027, eps-gestes.js) : ajoutés à la liste des outils de chaque appli qui a des gestes */
  var G3A = /^(acrosport|volley|badminton|handball|basket|tennistable|escalade|relais|danse|step|natation|orientation|co-eval|course-orientation)$/.test(appDir());
  if (G3A || /^(biathlon|crosstraining)$/.test(appDir())) { var g3 = document.createElement("script"); g3.src = BASE + "eps-gestes.js"; document.head.appendChild(g3);
    if (G3A) (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "🎬", label: appDir() === "acrosport" ? "Pyramides en 3D" : "Gestes en 3D", sub: appDir() === "acrosport" ? "Tourner autour des duos et des trios" : "Les techniques au ralenti", when: function () { return !window.EPSG3 || EPSG3.vu(); }, open: function () { if (window.EPSG3) EPSG3.ouvrir("", !EPSG3.jeuVu()); } }); }
  function outilsListe() { var L = []; try { L = (typeof window.epsOutils === "function" ? window.epsOutils() : window.epsOutils) || []; } catch (e) { console.warn(e); } try { if (window.EPSG3) L = L.concat(EPSG3.outils()); } catch (e) {} return L; }
  function outilsOpen() {
    var L = outilsListe();
    var w = document.getElementById("eps-outils"); if (w) w.remove(); try { gateClose(); } catch (e) {}
    if (!document.getElementById("eps-outils-css")) { var st = document.createElement("style"); st.id = "eps-outils-css";
      st.textContent = "#eps-outils{position:fixed;inset:0;z-index:2147482000;background:#F3F1EA;overflow:auto;-webkit-overflow-scrolling:touch;font:16px system-ui,-apple-system,'Segoe UI',sans-serif;color:#14171C}" +
        "#eps-outils .eo-in{max-width:820px;margin:0 auto;padding:22px 16px 40px}#eps-outils h2{margin:0 0 4px;font-size:24px}#eps-outils p{margin:0 0 16px;color:#5B6270}" +
        "#eps-outils .eo-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:0}" +
        "#eps-outils .eo-t{display:flex;align-items:center;gap:14px;min-height:92px;padding:14px 16px;margin:0 -1px -1px 0;border:1px solid #CFCABC;background:#fff;text-align:left;font:inherit;color:inherit;cursor:pointer;border-radius:0}" +
        "#eps-outils .eo-t:active{background:#EFEBDD}#eps-outils .eo-t i{font-style:normal;font-size:34px;flex:none;width:46px;text-align:center}#eps-outils .eo-t b{display:block;font-size:19px}#eps-outils .eo-t small{display:block;margin-top:3px;font-size:14.5px;color:#5B6270}";
      document.head.appendChild(st); }
    w = document.createElement("div"); w.id = "eps-outils"; w.setAttribute("style", "display:block!important;visibility:visible!important;opacity:1!important"); /* certaines applis masquent les blocs étrangers de la page en mode élève (Volley, tablette du coach) */
    w.innerHTML = '<div class="eo-in"><h2>🧩 Outils à manipuler</h2><p>' + (L.length ? "Touche un outil : il s'ouvre tout de suite sur la classe fictive, sans rien renseigner. Pour revenir à cette liste : « ← Tous les outils », juste au-dessus." : "Pas d'outil à part pour cette activité : passe par « 🔓 Mode libre ».") + '</p><div class="eo-l">' +
      L.map(function (o, i) { return '<button type="button" class="eo-t" data-eo="' + i + '"' + (o.prof ? ' data-prof="1"' : "") + '><i>' + esc(o.ico || "🧩") + '</i><span><b>' + esc(o.nom || "") + '</b><small>' + esc(o.sub || "") + '</small></span></button>'; }).join("") + '</div></div>';
    w.addEventListener("click", function (e) { var b = e.target.closest("[data-eo]"); if (!b) return; var o = L[+b.dataset.eo]; window.EPS_OUTIL = o.id;
      if (o.prof) { try { if (window.parent && window.parent !== window) window.parent.postMessage({ epsOutilProf: o.prof }, location.origin); } catch (x) {} return; } /* outil de l'enseignant (ex. créer un terrain) : la page de l'enseignant l'ouvre et quitte la vue élève */
      outilDit((o.ico || "🧩") + " " + (o.nom || ""));
      if (o.seq) { w.querySelector(".eo-in").innerHTML = '<h2>' + esc(o.ico || "🧩") + " " + esc(o.nom || "") + '</h2><p>Ouverture de l\'outil…</p>'; outilSeq(o.seq.slice(), function () { w.remove(); try { scrollTo(0, 0); } catch (x) {} }); return; }
      w.remove(); try { o.go(); } catch (x) { console.warn(x); } try { scrollTo(0, 0); } catch (x) {} });
    document.body.appendChild(w); outilDit("");
  }
  /* la barre de l'enseignant (eps-shell.js, bande « 🧩 Outils à manipuler ») affiche le nom de l'outil ouvert et le retour à la liste ; page ouverte seule (sans cadre) : bouton de secours */
  function outilDit(nom) { try { if (window.parent && window.parent !== window) { window.parent.postMessage({ epsOutil: nom || "" }, location.origin); return; } } catch (e) {} if (nom) outilBtn(); }
  /* « 🧩 Outils » dans le bandeau de la tablette simulée (à côté de « ✋ Enseignant », jamais flottant) : un appui revient à la liste */
  function outilBtn() { try { var b = document.getElementById("eps-outilb"), vis = function (e) { return e && e.getClientRects().length; }; if (b && vis(b)) return; if (b) b.remove();
      var c = document.getElementById("eps-callb"), h = (vis(c) && c.parentNode) || [].filter.call(document.querySelectorAll("[data-eps-callhost],[data-eps-bar],header"), vis)[0] || null;
      b = document.createElement("button"); b.type = "button"; b.id = "eps-outilb"; b.className = "epsb"; b.textContent = "🧩 Outils"; b.title = "Revenir à la liste des outils"; b.setAttribute("data-eps-a11y-h", "0");
      b.style.cssText = "background:#F0A030;color:#14171C;border:1px solid #F0A030;font-weight:800;border-radius:4px;min-height:36px;padding:0 12px;cursor:pointer" + (h ? "" : ";position:fixed;top:6px;right:6px;z-index:2147481000"); /* sans bandeau à l'écran (plein écran d'une appli) : coin haut droit, seulement dans cette vue de démonstration */
      b.onclick = function () { try { location.replace(window.EPS_VUE_URL || location.href); } catch (e) { outilsOpen(); } }; /* cadre rechargé : l'appli repart de zéro, puis la liste */
      if (h && vis(c) && c.parentNode === h) h.insertBefore(b, c); else if (h) h.insertBefore(b, h.firstChild); else document.body.appendChild(b);
      if (!outilBtn.t) outilBtn.t = setInterval(outilBtn, 700); /* un écran qui redessine son bandeau : le bouton y revient */ } catch (e) {} }
  /* Outil ouvert par une suite d'appuis (applis dont l'écran se construit par étapes) : seq = [fonction, …]. Chaque fonction rend l'élément à toucher
     (touché à la place de l'élève), ou true quand elle a fait le travail elle-même, ou rien tant que l'écran n'est pas prêt (nouvel essai, 5 s au plus par étape). */
  function outilSeq(Q, fin, n) { if (!Q.length) { setTimeout(fin, 150); return; } var r = null; try { r = Q[0](); } catch (e) { r = null; }
    if (!r) { if ((n || 0) > 40) { console.warn("outil : étape sans suite", Q.length); fin(); return; } setTimeout(function () { outilSeq(Q, fin, (n || 0) + 1); }, 125); return; }
    try { if (r !== true && r.click) r.click(); } catch (e) { console.warn(e); } Q.shift(); setTimeout(function () { outilSeq(Q, fin, 0); }, 160); }
  /* aides pour écrire les étapes : éléments visibles hors de la liste des outils */
  window.EPSO = { vis: function (sel) { return [].filter.call(document.querySelectorAll(sel), function (e) { return e.getClientRects().length && !e.closest("#eps-outils") && !e.disabled; }); },
    un: function (sel, i) { var L = window.EPSO.vis(sel); return L[i < 0 ? L.length + i : (i || 0)] || null; },
    txt: function (t, sel) { return window.EPSO.vis(sel || "button,a,[onclick],[data-act]").filter(function (e) { return (e.innerText || e.textContent || "").replace(/\s+/g, " ").indexOf(t) >= 0; })[0] || null; } };
  window.epsOutilsOpen = outilsOpen;
  /* 📲 outils ouverts aux élèves (13/12/2026) : tant que l'enseignant les a ouverts (EPSP « outils_eleves », heure de fin), la tablette d'élève a
     « 🧩 Outils » dans son bandeau ; un appui ouvre la liste dans un cadre plein écran (même vue que l'aperçu de l'enseignant : classe fictive,
     rien de la vraie classe n'est touché). À l'heure de fin, le bouton et le cadre disparaissent. */
  function outilsEleve() { try {
      var u = 0; try { u = +(window.EPSP && EPSP.get("outils_eleves", 0)) || 0; } catch (e) {}
      var on = u > Date.now() && (typeof window.epsOutils !== "undefined" || window.EPSG3) && !window.EPS_VUE_ELEVE && !callT(), b = document.getElementById("eps-outile"), f = document.getElementById("eps-outilf");
      if (!on) { if (b) b.remove(); if (f) f.remove(); return; }
      if (!b) { var c = document.getElementById("eps-callb"); if (!c || !c.parentNode || !c.getClientRects().length) return;
        b = document.createElement("button"); b.type = "button"; b.id = "eps-outile"; b.className = "epsb"; b.textContent = "🧩 Outils"; b.setAttribute("data-eps-a11y-h", "0");
        b.style.cssText = "background:#F0A030;color:#14171C;border:1px solid #F0A030;font-weight:800";
        b.onclick = function () { if (document.getElementById("eps-outilf")) return; var w = document.createElement("div"); w.id = "eps-outilf";
          w.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#F3F1EA;display:flex;flex-direction:column";
          w.innerHTML = '<div style="display:flex;align-items:center;gap:12px;min-height:48px;padding:0 12px;background:#14171C;color:#fff;font:800 16px system-ui,sans-serif"><span style="flex:1">🧩 Outils · pour t\'entraîner (rien n\'est noté)</span><button type="button" style="min-height:40px;padding:0 16px;border:0;border-radius:4px;background:#F0A030;color:#14171C;font:800 15px system-ui,sans-serif">✕ Fermer</button></div><iframe title="Outils" style="flex:1;border:0;width:100%"></iframe>';
          w.querySelector("button").onclick = function () { w.remove(); };
          w.querySelector("iframe").src = location.pathname + "?vue=eleve&libre=1&outils=1&t=" + Date.now(); document.body.appendChild(w); };
        c.parentNode.insertBefore(b, c); }
    } catch (e) {} }
  setInterval(outilsEleve, 3000); setTimeout(outilsEleve, 1500);
  /* 👋 Tutoriel en 3 écrans (13/12/2026, demande de l'enseignant) : à la première ouverture d'une appli d'activité sur une tablette d'élève,
     une fois la classe choisie. 1 · ce qu'on fait ici (window.epsTuto de l'appli, sinon le sous-titre de l'écran « Choisis ta classe »),
     2 · les boutons du bandeau (✋ Enseignant, ✅ On a fini, ⌂ Accueil), 3 · les outils de l'activité (window.epsOutils). Une seule fois par
     tablette et par appli (eps.tuto.v1, non partagé) ; paramètre commun « tuto_eleves » (1 = affiché, 0 = jamais) ; « Passer » à chaque écran. */
  function tutoOn() { var a = appDir(); if ((navigator.webdriver && !window.EPS_TUTO_TEST) /* tests automatiques : pas de tutoriel, sauf celui qui le vérifie */ || CALL_APPS.indexOf(a) < 0 || window.EPS_VUE_ELEVE || callT() || document.querySelector(".epsg,#eps-tuto,#eps-outilf")) return false;
    var p = 1; try { p = +EPSP.p({ id: "tuto_eleves", sec: "Tablettes", label: "👋 Tutoriel en 3 écrans à la première ouverture sur une tablette d'élève (1 = oui, 0 = non)", type: "number", def: 1 }); } catch (e) {} if (p === 0) return false;
    try { return !(JSON.parse(localStorage.getItem("eps.tuto.v1") || "{}")[a]); } catch (e) { return false; } }
  function tutoFait() { try { var o = JSON.parse(localStorage.getItem("eps.tuto.v1") || "{}"); o[appDir()] = Date.now(); localStorage.setItem("eps.tuto.v1", JSON.stringify(o)); } catch (e) {} }
  function tutoOpen(force) { if (!force && !tutoOn()) return; var G = GATE || {}, nom = G.app || document.title.split("·")[0].trim(), T = null, O = [];
    try { T = typeof window.epsTuto === "function" ? window.epsTuto() : window.epsTuto; } catch (e) {} O = outilsListe();
    O = O.filter(function (o) { return !o.prof; }).slice(0, 6);
    var E = [{ t: "👋 Bienvenue dans " + nom, h: (T && T.intro) ? "<p>" + esc(T.intro) + "</p>" : "<p>" + esc(G.sub || "") + "</p><p>Cette tablette sert à ton groupe pendant la leçon : tu y trouves ce que tu dois faire, tu y notes tes résultats, tu observes tes camarades.</p>" },
      { t: "🔘 Les boutons du bandeau", h: '<ul style="margin:0;padding-left:20px;line-height:1.6"><li><b>✋ Enseignant</b> : tu appelles ton enseignant, il voit ton appel sur sa tablette.</li><li><b>✅ On a fini</b> : ton groupe a terminé ce qui était demandé.</li><li><b>⌂ Accueil</b> : tu reviens à l\'écran de départ.</li></ul>' + ((T && T.boutons) ? "<p>" + esc(T.boutons) + "</p>" : "") },
      { t: "🧩 Ce que tu vas manipuler", h: O.length ? '<ul style="margin:0;padding-left:20px;line-height:1.6">' + O.map(function (o) { return "<li><b>" + esc((o.ico || "") + " " + (o.nom || "")) + "</b> : " + esc(o.sub || "") + "</li>"; }).join("") + "</ul>" : "<p>Ton enseignant te montrera les écrans de la leçon.</p>" }];
    var i = 0, w = document.createElement("div"); w.id = "eps-tuto";
    w.style.cssText = "position:fixed;inset:0;z-index:2147482500;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    var draw = function () { var x = E[i]; w.innerHTML = '<div style="background:#fff;max-width:560px;width:100%;border-radius:6px;padding:22px 22px 16px;font:16px system-ui,sans-serif;color:#14171C;box-shadow:0 10px 40px rgba(0,0,0,.3)">' +
        '<div style="display:flex;gap:0;margin:0 0 14px">' + E.map(function (_, k) { return '<span style="flex:1;height:6px;margin-right:' + (k < E.length - 1 ? 4 : 0) + 'px;background:' + (k <= i ? "#1E8449" : "#E2DED3") + '"></span>'; }).join("") + "</div>" +
        '<h2 style="margin:0 0 10px;font-size:21px">' + esc(x.t) + "</h2>" + x.h +
        '<div style="display:flex;gap:0;margin-top:18px"><button type="button" data-tp style="flex:1;min-height:48px;border:1px solid #CFCABC;background:#fff;font:700 16px system-ui;border-radius:4px 0 0 4px;color:#5B6270">Passer</button>' +
        '<button type="button" data-tn style="flex:2;min-height:48px;border:0;background:#1E8449;color:#fff;font:800 17px system-ui;border-radius:0 4px 4px 0;margin-left:-1px">' + (i < E.length - 1 ? "Suivant →" : "C'est parti !") + "</button></div></div>";
      w.querySelector("[data-tp]").onclick = function () { tutoFait(); w.remove(); };
      w.querySelector("[data-tn]").onclick = function () { if (i < E.length - 1) { i++; draw(); } else { tutoFait(); w.remove(); } }; };
    draw(); document.body.appendChild(w); }
  window.epsTutoOpen = function () { tutoOpen(true); };
  setTimeout(function () { var n = 0, t = setInterval(function () { n++; if (n > 40) { clearInterval(t); return; } var c = document.getElementById("eps-callb"); if (c && c.getClientRects().length && tutoOn()) { clearInterval(t); setTimeout(function () { tutoOpen(false); }, 800); } }, 1500); }, 2500);
  function gateRegister(cfg) {
    GATE = cfg;
    /* 🔓 vue élève en mode libre (05/12/2026, « le mode libre n'est pas accessible » : il ouvrait directement la classe fictive, comme « Avec la leçon ») :
       la tablette telle que les élèves la trouvent hors leçon → écran « Choisis ta classe » (classe fictive seule) et ressources sans classe */
    if (window.EPS_VUE_LIBRE && !VUE_DEMO && !/[?&](sim|reel)=1\b/.test(location.search)) { VUE_DEMO = 2; var go = function (n) { n = +n || 0; var G = GATE, has = false; try { if (G && G.demo) G.demo(DEMO_NOM); } catch (e) {}
        try { has = ((G.classes && G.classes()) || []).some(function (c) { return cmp(c.nom) === cmp(DEMO_NOM); }); } catch (e) {}
        if (!has && n < 20) { setTimeout(function () { go(n + 1); }, 400); return; } /* la classe fictive arrive dans la liste de l'appli (comme vueDemo) */
        if (window.EPS_VUE_OUTILS) { var d = null; try { d = ((G.classes && G.classes()) || []).filter(function (c) { return cmp(c.nom) === cmp(DEMO_NOM); })[0]; } catch (e) {}
          gateClose(); try { if (d) G.select(d.id); } catch (e) { console.warn(e); } setTimeout(outilsOpen, 60); return; }
        if (document.body) gateOpen(); else document.addEventListener("DOMContentLoaded", gateOpen); };
      setTimeout(function () { if (!demoOn()) demoCreate().then(go, function (e) { console.warn(e); go(); }); else go(); }, 0); return; } /* après le chargement complet du script (classe fictive définie plus bas) */
    if (window.EPS_VUE_ELEVE && !VUE_DEMO && !/[?&](sim|reel)=1\b/.test(location.search)) { VUE_DEMO = 1; setTimeout(function () { vueDemo(0); }, 0); return; }
    var show = true; try { show = !(cfg.isTeacher ? cfg.isTeacher() : isTeacher()) && (!cfg.when || cfg.when()); } catch (e) { show = false; }
    if (show) { if (document.body) gateOpen(); else document.addEventListener("DOMContentLoaded", gateOpen); }
  }
  /* Fiche ressource plein écran pour une appli dont les écrans ne s'ouvrent pas sans classe (Volley, Badminton, Acrosport) :
     EPSG.sheet({titre, html, color}) ; « ← Retour » ramène à « Choisis ta classe ». Classe .epsgs (et non .epsg) pour ne pas
     être fermée par un rafraîchissement de l'écran de classe. Contenu : h3, p, img, ul, .epsgs-card, .epsgs-grid. */
  function gateSheet(o) {
    o = o || {}; gateCss();
    if (!document.getElementById("epsgs-css")) { var st = document.createElement("style"); st.id = "epsgs-css";
      st.textContent = ".epsgs{position:fixed;inset:0;z-index:2147483000;background:#F5F3EE;overflow:auto;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C;-webkit-font-smoothing:antialiased}.epsgs *{box-sizing:border-box}" +
        ".epsgs-in{max-width:900px;margin:0 auto;padding:18px 22px 120px;font-size:16px;line-height:1.45}.epsgs-in h3{font-size:19px;font-weight:800;margin:22px 0 10px}.epsgs-in p{margin:0 0 10px}.epsgs-in ul{margin:6px 0 10px;padding-left:22px}.epsgs-in li{margin:3px 0}" +
        ".epsgs-in img{max-width:100%;height:auto;border-radius:12px;display:block;background:#fff}.epsgs-in video{width:100%;max-height:60vh;border-radius:12px;background:#000;display:block;margin-top:8px}" +
        ".epsgs-card{background:#fff;border:1px solid #E6E1D6;border-radius:14px;padding:14px 16px;margin:0 0 12px}.epsgs-card b.t{display:block;font-size:17px;font-weight:800;margin-bottom:4px}.epsgs-card .m{color:#6A6F78;font-size:14px}" +
        ".epsgs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.epsgs-grid figure{margin:0;background:#fff;border:1px solid #E6E1D6;border-radius:12px;padding:8px;text-align:center;font-weight:700;font-size:14px}.epsgs-grid figure img{margin:0 auto 6px}" +
        ".epsgs-back{margin-left:auto;display:inline-flex;align-items:center;gap:7px;height:40px;color:#D5D8DE;background:transparent;font:700 14px system-ui,sans-serif;border:1.5px solid #3A3F47;border-radius:10px;padding:0 14px;white-space:nowrap;cursor:pointer}";
      document.head.appendChild(st); }
    var G = GATE || {}, col = o.color || G.color || "#1B1E24", old = document.querySelector(".epsgs"); if (old) old.remove();
    var d = document.createElement("div"); d.className = "epsgs";
    d.innerHTML = '<div class="epsg-hd" style="background:#14171C;box-shadow:inset 0 -4px 0 ' + col + '"><div class="epsg-ic" style="background:' + col + '">' + (G.icon || "") + '</div><div style="flex:1;min-width:0"><h1>' + esc(o.titre || "") + "</h1>" + (G.app ? "<p>" + esc(G.app) + "</p>" : "") + '</div><button type="button" class="epsgs-back">← Retour</button></div><div class="epsgs-in">' + (o.html || "") + "</div>";
    d.querySelector(".epsgs-back").onclick = function () { d.remove(); try { document.documentElement.style.overflow = ""; } catch (e) {} gateOpen(); };
    document.body.appendChild(d); try { document.documentElement.style.overflow = "hidden"; } catch (e) {} d.scrollTop = 0;
    return d;
  }
  window.EPSG = { register: gateRegister, open: gateOpen, close: gateClose, sheet: gateSheet };

  /* ================= Commentaires : 🎤 dictée (reconnaissance vocale de la tablette) et ✨ Reformuler (Claude, par le script commun) =================
     Toute appli marque ses champs de commentaire avec l'attribut data-eps-comment (facultatif : data-eps-ctx = éléments d'évaluation, data-eps-mode = "fiche" | "bulletin", data-eps-eleve = nom complet de l'élève pour le prénom et les accords d'une appréciation de bulletin).
     Le texte envoyé ne contient jamais le nom de l'élève. Barre visible seulement en mode enseignant. */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, DICT = null;
  function setVal(ta, v) { ta.value = v; ["input", "change"].forEach(function (ev) { try { ta.dispatchEvent(new Event(ev, { bubbles: true })); } catch (e) {} }); }
  function actName() { return (GATE && GATE.app) || String(document.title || "EPS").split(/[–—·|-]/)[0].trim(); }
  /* 🤖 diagnostic de la liaison avec Claude (Réglages → Partage) : dit précisément ce qui bloque et quoi faire */
  function testClaude() {
    var cfg = shCfg(); if (!cfg) return Promise.resolve("○ Le partage entre tablettes n'est pas réglé : Claude passe par le script commun. Règle d'abord l'adresse et la clé.");
    return jsonp(cfg, { ai: "fiche", t: "Test : pieds précis, lit bien la voie, assurage encore hésitant.", act: "Escalade", ctx: "", lang: "" }, 90000).then(function (r) {
      if (!r) return "⚠ Pas de réponse du script.\n→ Vérifie la connexion, puis dans le script : Déployer > Gérer les déploiements : « Exécuter en tant que : moi » et « Qui a accès : Tout le monde ».";
      if (!r.keyOk) return "⚠ Le script refuse la clé du partage.\n→ Dans Apps Script : Paramètres du projet → Propriétés du script → propriété SECRET = TA clé (⚙ Partage entre tablettes → « 📋 Copier la clé »). Enregistre, puis redéploie (nouvelle version).";
      var e = String(r.aiErr || "");
      if (!e && r.ai == null) return "⚠ Le script en ligne est une ancienne version : il ne connaît pas encore Claude.\n→ Colle le dernier Code.gs, puis Déployer > Gérer les déploiements > ✏️ > Version : Nouvelle version > Déployer (enregistrer ne suffit pas).";
      if (e) { var how = /ANTHROPIC_KEY/.test(e) ? "La clé Claude n'est pas dans le script.\n→ Paramètres du projet (⚙ à gauche) > Propriétés du script > ajouter ANTHROPIC_KEY = ta clé sk-ant-…"
          : /permission|autoris|UrlFetchApp|external_request/i.test(e) ? "Le script n'a pas encore l'autorisation d'appeler Claude.\n→ Dans l'éditeur, choisis la fonction « testerClaude » puis ▶ Exécuter, et accepte toutes les autorisations. Puis redéploie (nouvelle version)."
          : /API 401|invalid x-api-key|authentication/i.test(e) ? "La clé Claude est refusée par Anthropic.\n→ Recopie-la sans espace depuis console.anthropic.com (API Keys) dans la propriété ANTHROPIC_KEY."
          : /credit|billing|balance|API 402/i.test(e) ? "Le crédit de l'API Claude est épuisé ou non activé.\n→ console.anthropic.com > Billing : ajoute du crédit."
          : /API 404|model/i.test(e) ? "Le modèle demandé n'est pas disponible pour ta clé.\n→ Envoie-moi ce message, je changerai le modèle dans Code.gs."
          : /API 429|rate/i.test(e) ? "Trop de demandes en même temps.\n→ Réessaie dans une minute."
          : /API 5\d\d|overloaded/i.test(e) ? "Le service Claude est momentanément surchargé.\n→ Réessaie dans quelques minutes." : "Erreur inattendue.";
        return "⚠ " + how + "\n\nMessage exact : " + e; }
      var t = String(r.ai); if (/Ã|Â/.test(t)) return "⚠ Claude répond mais les accents sont mal lus.\n→ Le script en ligne n'est pas la dernière version : colle le dernier Code.gs et redéploie (nouvelle version).\n\nRéponse : " + t;
      return "✓ Claude répond correctement.\n\nExemple de reformulation : « " + t + " »";
    });
  }
  /* 📝 Appréciation de bulletin (demandes de l'enseignant, 27/11/2026, pour toutes les évaluations) : GÉNÉRALE (jamais l'activité, aucun chiffre,
     critère, degré, nombre de leçons…), avec le PRÉNOM de l'élève et les accords fille / garçon, sur le modèle :
     « Très bon trimestre, Héloïse a su s'investir tout au long de la séquence pour réaliser des progrès. Les résultats et l'attitude sont remarquables. »
     Règle posée ICI pour tout appel mode "bulletin" (applis actuelles et futures) : l'activité n'est pas envoyée (act = "EPS"), la consigne part
     dans le contexte (elle s'applique même avec un script Google pas encore redéployé ; le script à jour, aiv ≥ 5, porte la même), les données
     de l'appli passent dans le texte. Le prénom n'est JAMAIS envoyé : Claude écrit [Prénom], remplacé ici sur la tablette.
     Options : eleve (nom complet : prénom et genre retrouvés), prenom, genre ("f" | "g"). */
  /* 🎯 Niveau d'ensemble d'après la NOTE de l'enseignant (demande du 27/11/2026 : « très bon trimestre » à un 13, « bon trimestre » à un 19,75) :
     le début de l'appréciation est fixé ici, sur la tablette, selon des seuils réglables (paramètre « bul_niveaux », section « Appréciations de
     bulletin » ; la dernière valeur modifiée, dans n'importe quelle appli, vaut pour toutes) ; Claude reçoit le niveau et doit commencer par ce début,
     sinon il est remis à la place du sien. La note vient de l'évaluation (barème, répartition CCF comprise : M.prop d'eps-eval.js). */
  /* paramètre COMMUN à toutes les activités : déclaré dans 🎛 Paramètres de l'appli ouverte ; la dernière valeur modifiée, dans n'importe quelle appli, vaut partout */
  function pCommun(d) { var v = d.def;
    try { if (window.EPSP && EPSP.p && EPSP.app) EPSP.p(d); } catch (e) {}
    try { var S = jget("eps.param.v1", {}), I = (S && S.items) || {}, best = null, re = new RegExp("\\|" + d.id + "$"); Object.keys(I).forEach(function (k) { var x = I[k]; if (re.test(k) && x && !x.del && x.v != null && (!best || (x.u || 0) > (best.u || 0))) best = x; });
      if (best && (Array.isArray(d.def) ? Array.isArray(best.v) && best.v.length : typeof d.def === "number" ? isFinite(+best.v) : true)) v = best.v; } catch (e) {}
    return v; }
  /* ⚡ plusieurs demandes à Claude en même temps (demande de l'enseignant, 27/11/2026 : « c'est 1 par 1, donc c'est long ») : appréciations, avis…
     n à la fois (paramètre commun « ia_simultanees », 4 par défaut, de 1 à 8 ; le script commun réessaie seul en cas de « trop de demandes ») ;
     une erreur n'arrête pas les autres. pool(liste, fn(élément, i) → promesse, chaque(faits, total)) → promesse des messages d'erreur. */
  function iaPar() { var n = Math.round(+pCommun({ id: "ia_simultanees", sec: "Appréciations de bulletin", label: "Demandes à Claude en même temps (1 à 8 ; plus = plus rapide)", type: "number", def: 4 })); return isFinite(n) ? Math.max(1, Math.min(8, n)) : 4; }
  function pool(L, fn, chaque) { return new Promise(function (res) { var i = 0, act = 0, fin = 0, errs = [], N = iaPar(); if (!L.length) return res(errs);
    function go() { while (act < N && i < L.length) (function (x, k) { act++; Promise.resolve().then(function () { return fn(x, k); }).catch(function (e) { errs.push(e && e.message || String(e)); })
      .then(function () { act--; fin++; try { if (chaque) chaque(fin, L.length); } catch (e) {} if (fin >= L.length) res(errs); else go(); }); })(L[i], i++); }
    go(); }); }
  var BUL_NIV = ["17 : Excellent trimestre.", "14 : Un très bon trimestre.", "12 : Un bon trimestre.", "10 : Trimestre satisfaisant.", "8 : Trimestre encourageant.", "0 : Trimestre trop juste."];
  /* 06/12/2026 (débuts de l'enseignant) : « Trimestre trop juste. » sous 8 ; « en deçà de ses réelles capacités » quand ses mots parlent de capacités
     ou de potentiel et que la note est sous `bul_deca_max` (12) ; réglables. */
  function bulDeca() { try { return { t: String(pCommun({ id: "bul_deca", sec: "Appréciations de bulletin", label: "Début quand mes mots parlent de capacités ou de potentiel (note faible)", type: "text", def: "Trimestre en deçà de ses réelles capacités." }) || "").trim(),
      max: +pCommun({ id: "bul_deca_max", sec: "Appréciations de bulletin", label: "Note sous laquelle ce début « en deçà de ses capacités » s'applique (0 = jamais)", type: "number", def: 12 }) }; } catch (e) { return { t: "", max: 0 }; } }
  /* modèles de l'enseignant (27/11/2026), un par niveau (du plus haut au plus bas), prénoms remplacés : la consigne reprend celui du niveau de l'élève */
  var BUL_EX = ["Excellent trimestre. [Prénom] s'est dépassée tout au long de la séquence et a démontré de grandes qualités physiques. Ses résultats et son implication sont remarquables. Continue ainsi !",
    "Un très bon trimestre dans l'ensemble. [Prénom] dispose toutefois d'une belle marge de progression : avec un travail plus régulier et davantage de rigueur, il a toutes les capacités pour atteindre l'excellence.",
    "Un bon trimestre. [Prénom] possède de belles qualités et un niveau solide, mais ses résultats manquent encore de régularité. En gagnant en rigueur, il a tout le potentiel pour progresser davantage.",
    "Trimestre satisfaisant. [Prénom] a montré du sérieux dans son travail, mais son implication est restée trop irrégulière. En gagnant en constance dans sa pratique, il pourra réellement progresser.",
    "Trimestre encourageant. [Prénom] s'est montré volontaire à plusieurs reprises. En s'impliquant plus régulièrement, il pourra prendre confiance et progresser."];
  /* 💬 appréciations que l'enseignant aime (recueil du 06/12/2026), de la meilleure à la plus faible, prénoms remplacés : modèle de TON (pas de début)
     choisi d'après le niveau de l'élève ; réglable « bul_modeles ». */
  var BUL_MOD = ["Excellent trimestre. [Prénom] s'implique avec sérieux et fait preuve d'une adaptation remarquable dans le travail en groupe. Continue ainsi !",
    "Excellent trimestre. [Prénom] sait s'investir dans le groupe et contribue positivement à la dynamique de travail. Continue ainsi, avec la même rigueur.",
    "Un bon trimestre dans l'ensemble, mais [Prénom] a le potentiel pour faire beaucoup mieux. En gagnant en concentration et en évitant les distractions, elle pourra exploiter toutes ses capacités.",
    "Trimestre en deçà de ses réelles capacités. [Prénom] doit désormais gagner en maturité en écoutant davantage les conseils donnés et en adoptant une attitude plus studieuse. Il a les moyens de bien mieux faire.",
    "Trimestre trop juste. [Prénom] doit se sentir davantage concerné par l'activité afin de se saisir des attentes."];
  function bulModeles() { try { return pCommun({ id: "bul_modeles", sec: "Appréciations de bulletin", label: "Appréciations que j'aime (modèles de ton pour Claude, [Prénom] à la place du prénom ; de la meilleure à la plus faible)", type: "list", def: BUL_MOD }).map(function (x) { return String(x || "").trim(); }).filter(Boolean); } catch (e) { return BUL_MOD; } }
  function bulNiveaux() { var L = pCommun({ id: "bul_niveaux", sec: "Appréciations de bulletin", label: "Début de l'appréciation selon la note sur 20 (« note minimale : début », un par ligne ; vaut pour toutes les activités)", type: "list", def: BUL_NIV });
    return L.map(function (x) { var m = /^\s*(\d+(?:[.,]\d+)?)\s*[:=–-]\s*(.+)$/.exec(String(x)); return m ? { min: +m[1].replace(",", "."), t: m[2].trim() } : null; }).filter(Boolean).sort(function (a, b) { return b.min - a.min; }); }
  /* moyenne de la classe (demande du 27/11/2026 : « difficile de parler de résultats solides avec 14 alors que la moyenne de classe est beaucoup plus
     élevée ») : un élève en dessous de la moyenne de sa classe d'au moins « bul_ecart » points (2 par défaut, 0 = jamais) descend d'un niveau ;
     sa place (au-dessus, dans, en dessous de la moyenne) est donnée à Claude. */
  function bulNiveau(note, moy) { if (note == null || note === "" || !isFinite(+note)) return null; var L = bulNiveaux(), q = Math.round(+note * 4) / 4; if (!L.length) return null;
    var i = 0; while (i < L.length - 1 && q < L[i].min) i++;
    var ec = +pCommun({ id: "bul_ecart", sec: "Appréciations de bulletin", label: "Écart sous la moyenne de la classe qui fait descendre d'un niveau (points ; 0 = jamais)", type: "number", def: 2 }), m = moy != null && isFinite(+moy) ? Math.round(+moy * 4) / 4 : null;
    if (m != null && ec > 0 && q <= m - ec && i < L.length - 1) i++;
    return { t: L[i].t, i: i, n: L.length, top: i === 0, note: q, moy: m, pos: m == null ? "" : q >= m + 1 ? "au-dessus de la moyenne de la classe" : q <= m - 1 ? "en dessous de la moyenne de la classe" : "dans la moyenne de la classe" }; }
  /* 🎨 varier les appréciations (demande du 27/11/2026 : « tu me parles tout le temps de méthode de travail et de progrès ») : pour chaque élève,
     deux thèmes tirés d'une liste réglable (« bul_themes »), en tournant pour que deux élèves de suite n'aient pas les mêmes. */
  var BUL_TH = ["progrès", "attitude", "sérieux", "engagement", "consolidation des acquis", "régularité", "investissement", "autonomie", "coopération avec les autres", "persévérance", "écoute", "implication dans les rôles", "efforts fournis", "participation", "confiance en soi", "maîtrise"], THD = [];
  /* thèmes propres au champ d'apprentissage des activités de l'élève (demande du 27/11/2026 : « en danse ou en acrosport, on parle de s'exprimer,
     de collaborer avec le groupe ; en relais vitesse, CA1, de se dépasser, de répéter, comme en CA4 ») : un thème du (des) CA + un thème général. */
  /* registre scolaire (demande du 04/12/2026 : « le vocabulaire sportif n'est pas adapté à un conseil de classe ») : thèmes = compétences méthodologiques,
     sociales et personnelles utiles à toute la scolarité, jamais de mot technique ou sportif. */
  var BUL_CA = { CA1: ["dépassement de soi", "persévérance", "régularité de l'effort", "volonté de progresser", "connaissance de soi", "concentration"],
    CA2: ["autonomie", "prise de décision réfléchie", "sens des responsabilités", "confiance en soi", "entraide", "maîtrise de ses émotions"],
    CA3: ["s'exprimer devant les autres", "travail en groupe", "créativité", "oser", "concentration", "écoute des autres"],
    CA4: ["coopération", "respect des autres", "esprit d'équipe", "prise d'initiative", "capacité d'adaptation", "engagement"],
    CA5: ["régularité", "connaissance de soi", "autonomie dans le travail", "se fixer des objectifs", "persévérance", "attention à sa santé"] };
  var CA_APP = { esc: "CA2", ori: "CA2", orientation: "CA2", escalade: "CA2", rel: "CA1", relais: "CA1", vol: "CA4", volley: "CA4", bad: "CA4", badminton: "CA4", bk: "CA4", basket: "CA4", bia: "CA1", nat: "CA1", tt: "CA4", biathlon: "CA1", natation: "CA1", tennistable: "CA4", hb: "CA4", handball: "CA4", ult: "CA4", ultimate: "CA4", dan: "CA3", danse: "CA3", acro: "CA3", acrosport: "CA3", ct: "CA5", crosstraining: "CA5", step: "CA5" }, THC = {};
  function caDe(x) { x = String(x || ""); var m = /CA\s*([1-5])/i.exec(x); if (m) return "CA" + m[1]; var n = norm(x).replace(/\s+/g, ""); if (CA_APP[n]) return CA_APP[n];
    return /relais|course|vitesse|demi.?fond|saut|lancer|natation/.test(n) ? "CA1" : /escalade|orientation|orienrun|sauvetage/.test(n) ? "CA2" : /danse|acro|cirque|gymnast/.test(n) ? "CA3" : /volley|badminton|basket|hand|foot|rugby|tennis|ultimate|boxe|lutte|judo/.test(n) ? "CA4" : /cross|step|muscu|course en duree|yoga|pilates/.test(n) ? "CA5" : ""; }
  function deck(key, L) { var D = THC[key]; if (!D || !D.length) D = THC[key] = L.slice().sort(function () { return Math.random() - .5; }); return D.shift(); }
  function bulThemes(cas) { var L = pCommun({ id: "bul_themes", sec: "Appréciations de bulletin", label: "Thèmes généraux à faire varier d'un élève à l'autre (un par ligne)", type: "list", def: BUL_TH }).filter(function (x) { return String(x).trim(); }), out = [];
    var C = []; (cas || []).forEach(function (c) { c = caDe(c); if (!c || C.indexOf(c) >= 0) return; C.push(c); });
    var LC = []; C.forEach(function (c) { pCommun({ id: "bul_themes_" + c.toLowerCase(), sec: "Appréciations de bulletin", label: "Thèmes du champ d'apprentissage " + c.charAt(2) + " (un par ligne)", type: "list", def: BUL_CA[c] }).forEach(function (t) { if (String(t).trim() && LC.indexOf(t) < 0) LC.push(t); }); });
    if (LC.length) out.push(deck(C.join("+"), LC));
    for (var k = 0; out.length < 2 && k < 4 && L.length; k++) { var t = deck("_", L); if (out.indexOf(t) < 0) out.push(t); }
    return out; }
  function noteDans(s) { var m = /note[^0-9\n]{0,25}(\d{1,2}(?:[.,]\d+)?)\s*\/\s*20/i.exec(String(s || "")); return m ? +m[1].replace(",", ".") : null; }
  /* longueur (demande du 27/11/2026 : « concises, courtes, valorisantes pour Pronote ou le livret scolaire, uniques… aux alentours de 150, 200 caractères ») :
     paramètre commun « bul_long » (« 120-160 » depuis le 01/12/2026 ; ancien identifiant « bul_longueur » à 150-200 abandonné pour que la nouvelle valeur s'applique), BUL_MAX (255) au plus ; « uniques » : formules déjà écrites pour d'autres élèves de la classe à ne pas reprendre (o.eviter). */
  /* 📏 longueur maximale d'une appréciation (demande du 01/12/2026 : limite de 255 caractères, « mais en général, j'utilise 160 caractères maximum ») : une seule valeur pour le compteur, la consigne et Suivi et compétences (EPSD.bulMax). */
  var BUL_MAX = 255;
  /* 🚫 mots sportifs contrôlés après chaque proposition (demande du 04/12/2026 : registre scolaire du conseil de classe) : liste réglable « bul_interdits » ;
     un mot trouvé → une seule nouvelle demande à Claude en lui nommant ces mots, puis, s'il en reste, avertissement rouge sous la case (compteur). */
  var BUL_SPORT = ["ballon", "balle", "volant", "match", "matchs", "terrain", "adversaire", "adversaires", "attaque", "attaquer", "défense", "défendre", "passes", "tir", "tirs", "smash", "score", "chrono", "chronomètre", "performance", "performances", "tactique", "tactiques", "geste technique", "gestes techniques", "motricité", "motrice", "arbitre", "arbitrage", "coach", "combativité", "pyramide", "pyramides", "enchaînement", "enchaînements", "grimpe", "sprint", "chorégraphie", "jeu", "jeu collectif", "collectif de jeu"];
  function bulInterdits() { try { return pCommun({ id: "bul_interdits", sec: "Appréciations de bulletin", label: "Mots sportifs interdits dans les appréciations (un par ligne ; contrôlés après chaque proposition de Claude)", type: "list", def: BUL_SPORT }).map(function (w) { return String(w || "").trim(); }).filter(Boolean); } catch (e) { return BUL_SPORT; } }
  function bulSport(t) { var s0 = " " + norm(t) + " ", out = []; if (!String(t || "").trim()) return out; bulInterdits().forEach(function (w) { var k = norm(w); if (k && s0.indexOf(" " + k + " ") >= 0 && out.indexOf(w) < 0) out.push(w); }); return out; }
  /* 📅 trimestre ou semestre (demande du 04/12/2026 : « pour la voie pro, on ne parle pas de trimestre mais de semestre ») : d'après le nom de la période,
     sinon la voie de la classe (pro → semestre). */
  function perMot(periode, voie) { var p = String(periode || ""); return /semestre/i.test(p) ? "semestre" : /trimestre/i.test(p) ? "trimestre" : voie === "pro" ? "semestre" : "trimestre"; }
  function perSwap(s, w) { return String(s || "").replace(/(tri|se)mestre/gi, function (m) { return m.charAt(0) === m.charAt(0).toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w; }); }
  /* 🎓 registre selon la voie (demande du 04/12/2026) : réglable, paramètres « bul_voie_pro » / « bul_voie_gt » */
  function bulVoie(v) { if (v !== "pro" && v !== "gt") return ""; try { return String(pCommun(v === "pro"
      ? { id: "bul_voie_pro", sec: "Appréciations de bulletin", label: "Angle de l'appréciation en voie professionnelle", type: "text", def: "Élève de lycée professionnel : relie aussi son attitude aux savoir-être professionnels (ponctualité, tenue, posture, fiabilité dans les tâches confiées, respect des consignes et de la sécurité)." }
      : { id: "bul_voie_gt", sec: "Appréciations de bulletin", label: "Angle de l'appréciation en voie générale et technologique", type: "text", def: "Élève de voie générale ou technologique : angle de la poursuite d'études (autonomie, rigueur, capacité à analyser son travail, prise de parole)." }) || ""); } catch (e) { return ""; } }
  function bulLong() { var m = /(\d+)\D+(\d+)/.exec(String(pCommun({ id: "bul_long", sec: "Appréciations de bulletin", label: "Longueur visée en caractères (ex. 120-160 ; " + BUL_MAX + " au plus)", type: "text", def: "120-160" }) || "")); var a = m ? +m[1] : 120, b = m ? +m[2] : 160; b = Math.min(BUL_MAX, Math.max(60, b)); a = Math.min(b, Math.max(40, a)); return [a, b]; }
  /* mots trop employés dans les appréciations déjà écrites de la classe (demande du 28/11/2026 : « constance » revenait toutes les 3 ou 4 appréciations) */
  var MOTS_VIDES = " alors aussi autres avait avec avoir cette cours dans depuis encore entre leurs leçon leçons pendant pour pourra quand sans selon séquence toujours toute toutes tout trimestre très faire fait bien plus elle elles nous vous sont être était ainsi dont celle celui chez comme donc lors même moins notre votre peut prénom ";
  function motsUses(T) { var C = {}; (T || []).forEach(function (t) { var vu = {}; norm(String(t).replace(/\[pr[ée]nom\]/gi, " ")).split(" ").forEach(function (w) { if (w.length < 5 || MOTS_VIDES.indexOf(" " + w + " ") >= 0 || vu[w]) return; vu[w] = 1; C[w] = (C[w] || 0) + 1; }); });
    var lim = Math.max(2, Math.ceil((T || []).length / 5)); return Object.keys(C).filter(function (w) { return C[w] >= lim; }).sort(function (a, b) { return C[b] - C[a]; }).slice(0, 12); }
  /* 08/12/2026 : la consigne dépassait les 1500 caractères acceptés par le script et perdait sa fin (registre scolaire, mots trop employés, formules déjà écrites) :
     texte resserré, morceaux facultatifs (k) laissés de côté du moins utile au plus utile s'il n'y a plus la place ; mots et formules à éviter passent en tête des données (bulEviter). */
  function bulConsigne(pr, g, nv, th, voie, pw) {
    var LG = bulLong(), ex = nv ? BUL_EX[Math.min(BUL_EX.length - 1, Math.round(nv.i * (BUL_EX.length - 1) / Math.max(1, nv.n - 1)))] : BUL_EX[1]; pw = pw || "trimestre"; ex = perSwap(ex, pw);
    var MD = bulModeles(), md = MD.length ? perSwap(MD[nv ? Math.min(MD.length - 1, Math.round(nv.i * (MD.length - 1) / Math.max(1, nv.n - 1))) : Math.floor(MD.length / 2)], pw) : "", vo = bulVoie(voie);
    var P = [[0, "Consigne : appréciation de bulletin simple et naturelle, concise et valorisante, prête pour Pronote : entre " + LG[0] + " et " + LG[1] + " caractères (jamais plus). Une courte phrase de bilan, puis une ou deux phrases ; une nuance bienveillante si les données la justifient (irrégularité, oublis, absences, remarque du professeur), puis un conseil concret ou un encouragement."],
      [0, nv ? "Niveau fixé par la note (" + String(nv.note).replace(".", ",") + "/20" + (nv.moy != null ? ", moyenne de la classe " + String(nv.moy).replace(".", ",") + "/20 : " + nv.pos : "") + ") : " + (nv.libre ? "niveau « " + nv.t + " »" : "commence par « " + nv.t.replace(/[.!\s]*$/, ".") + " »") + (nv.top ? "" : " ; « remarquable », « excellent » réservés aux meilleures notes") + (nv.moy != null && !/au-dessus/.test(nv.pos) ? " ; pas de « résultats solides »" : "") + "." : ""],
      [0, pr ? "Écris [Prénom] à la place du prénom (une fois)." : "Ne nomme pas l'élève."],
      [0, g === "f" ? "Élève : une fille, accorde au féminin." : g === "g" ? "Élève : un garçon, accorde au masculin." : "Évite les accords liés au genre."],
      [0, "Période : dis « " + pw + " », jamais « " + (pw === "semestre" ? "trimestre" : "semestre") + " »."],
      [0, "Ne cite ni l'activité, ni chiffre, note, critère, pourcentage. Registre scolaire, lu en conseil de classe : compétences méthodologiques, sociales et personnelles (engagement, coopération, autonomie, écoute…), aucun mot sportif ou technique (ballon, jeu, match, adversaire, tactique…)."],
      [3, th && th.length ? "Thèmes pour cet élève : " + th.join(", ") + " (si les données le permettent)." : ""],
      [2, vo], [4, md && md !== ex ? "Ton que l'enseignant aime (direct, naturel, sans recopier) : « " + md + " »" : ""], [1, "Exemple de ce niveau : « " + ex + " »"]];
    var txt = function () { return P.map(function (x) { return x[1]; }).filter(Boolean).join(" "); };
    for (var k = 1; k <= 4 && txt().length > 1500; k++) P = P.filter(function (x) { return x[0] !== k; });
    return txt(); }
  function bulEviter(ev, us) { return (us && us.length ? "MOTS DÉJÀ TROP EMPLOYÉS dans la classe, à ne pas utiliser : " + us.join(", ") + "\n" : "") +
    (ev && ev.length ? "FORMULES DÉJÀ ÉCRITES pour d'autres élèves, à ne pas reprendre : " + ev.map(function (t) { return "« " + String(t).replace(/\s+/g, " ").slice(0, 100) + " »"; }).join(" ").slice(0, 230) + "\n" : ""); }



  /* 👧 / 👦 fille ou garçon : deviné d'après le prénom, corrigé d'un appui (bouton [data-eps-genre], n'importe où) et alors gardé dans
     « eps.genre.v1 » (gn|, synchronisé et chiffré comme les listes) : {id: clé de l'élève (nkey), g: "f" | "g"}. À Claude ne part que « fille » / « garçon ». */
  var KGN = "eps.genre.v1";
  var GN_F = " ines agnes lou manon margaux anais maelys maylis mailys nais thais alix lilou elif nour myriam maryam meryem mariam sarah deborah hannah judith ruth esther carmen romy lily lilly emily abigail rachel lys louann nell maud gwen alison allison ashley kelly jenny cindy wendy fanny lucy mary nelly emy amy ilham siham aylin evy ivy shirin farah yasmin jasmin lilas marion ninon louison lison suzon eden kim rym rim dounia ", 
      GN_M = " baptiste jerome maxime guillaume pierre antoine alexandre theophile philippe christophe stephane jeremie andre rene noe jose aime timothee elie emile luca louka luka nicola nikola joshua elia ilia ilya mustapha moussa issa hamza yahya zakaria zacharia ibrahima souleymane lamine amine yassine yacine sofiane rayane ilyane achille auguste eugene gustave octave maxence ange basile cyrille hippolyte lazare theodore arsene ambroise come anthime leandre evariste moise abdoulaye ousmane redouane marwane marouane zinedine nordine nourdine lassana idrissa sacha steve mike dave kyle clyde blaise aristide alcide jeremy remy anthony tony jimmy teddy eddy andy harry henry willy rudy ";
  function prenomDe(full) { var w = String(full || "").trim().split(/\s+/).filter(Boolean), up = function (x) { return x.length > 1 && x === x.toUpperCase() && /[A-ZÀ-Ý]/.test(x); }, p = w.filter(function (x) { return !up(x); });
    var r = p.length && p.length < w.length ? p.join(" ") : (w[0] || ""); if (r === r.toUpperCase()) r = r.toLowerCase();
    return r.replace(/(^|[\s-])([a-zà-ÿ])/g, function (m, a, c) { return a + c.toUpperCase(); }); }
  function gnDevine(full) { var p = norm(prenomDe(full)).split(" ")[0] || ""; if (!p) return ""; if (GN_M.indexOf(" " + p + " ") >= 0) return "g"; if (GN_F.indexOf(" " + p + " ") >= 0) return "f"; return /[ae]$/.test(p) ? "f" : "g"; }
  function gnGet(full) { var o = stLd(KGN).items[nkey(full)]; return o && !o.del && (o.g === "f" || o.g === "g") ? { g: o.g, sure: true } : { g: gnDevine(full), sure: false }; }
  function gnSet(full, g) { stPutRaw(KGN, { id: nkey(full), g: g }); try { clearTimeout(timer); timer = setTimeout(sync, 2000); } catch (e) {} }
  function gnLab(g) { return g === "f" ? "👧 Fille" : "👦 Garçon"; }
  function gnBtn(full) { return '<button type="button" class="epsd-gn" data-eps-genre="' + esc(full) + '" title="Fille ou garçon (accords de l\'appréciation) : touche pour changer">' + gnLab(gnGet(full).g) + "</button>"; }
  /* 📋 Copier à côté de chaque appréciation (demande de l'enseignant, 27/11/2026) : <div class="epsd-cpw"><textarea>…</textarea>` + cpBtn() + `</div>,
     n'importe où (bulletin, 🏫 Ma classe) ; un écouteur commun copie le texte de la zone voisine, pour le coller dans Pronote élève par élève. */
  function copyTxt(t) { return new Promise(function (res) { function fb() { var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) {} ta.remove(); res(ok); }
    try { navigator.clipboard.writeText(t).then(function () { res(true); }, fb); } catch (e) { fb(); } }); }
  function cpBtn() { return '<button type="button" class="epsd-cp" data-eps-copy title="Copier cette appréciation">📋 Copier</button>'; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-copy]"); if (!b) return; var w = b.closest(".epsd-cpw"), ta = w && w.querySelector("textarea"), t = ta ? ta.value.replace(/\s+/g, " ").trim() : "";
    if (!t) { b.textContent = "Rien à copier"; } else { copyTxt(t).then(function (ok) { b.textContent = ok ? "✓ Copié" : "⚠ Copie impossible"; b.classList.toggle("ok", ok); }); }
    clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = "📋 Copier"; b.classList.remove("ok"); }, 1600); });
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-genre]"); if (!b) return; var n = b.getAttribute("data-eps-genre"), g = gnGet(n).g === "f" ? "g" : "f"; gnSet(n, g); b.textContent = gnLab(g); });
  /* 🕶 Noms masqués avant tout envoi à Claude (29/11/2026, demande de l'enseignant : « oui, à condition que je retrouve le nom de l'élève dans mes
     appréciations ») : tout prénom ou nom des listes communes écrit dans un texte libre (remarques, observations dictées, éléments d'évaluation)
     part sous la forme [Élève 1], [Élève 2]… (le prénom de l'élève de l'appréciation devient [Prénom]) ; la réponse de Claude est remise en clair
     ici, sur la tablette. Seuls les mots qui commencent par une majuscule sont pris (« Rose », pas « rose »). */
  function nomsListes() { var S = {};
    try { if (window.EPSL) EPSL.items().forEach(function (o) { EPSL.people(o).forEach(function (p) { [p.prenom, p.nom].concat(String(p.prenom || "").split(/[\s-]+/)).forEach(function (w) { w = String(w || "").trim(); if (w.length >= 3) S[w] = 1; }); }); }); } catch (e) {}
    return Object.keys(S).sort(function (a, b) { return b.length - a.length; }); }
  function reEsc(x) { return String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function masque(T, pr, M) { M = M || { n: 0, tok: {}, back: {} }; var N = nomsListes(); if (!N.length) return { t: T, M: M };
    var L = "A-Za-zÀ-ÖØ-öø-ÿ", prN = pr ? norm(pr) : "";
    var out = T.map(function (t) { t = String(t || ""); N.forEach(function (w) { var V = [w.charAt(0).toUpperCase() + w.slice(1), w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()].filter(function (x, i, A) { return A.indexOf(x) === i; }); V.forEach(function (cap) {
        t = t.replace(new RegExp("(^|[^" + L + "])(" + reEsc(cap) + ")(?![" + L + "])", "g"), function (m, a, nm) {
          if (prN && (norm(nm) === prN || prN.split(" ").indexOf(norm(nm)) >= 0)) return a + "[Prénom]";
          var k = norm(nm); if (!M.tok[k]) { M.n++; M.tok[k] = "[Élève " + M.n + "]"; M.back[M.tok[k]] = nm; } return a + M.tok[k]; }); }); }); return t; });
    return { t: out, M: M }; }
  function demasque(t, M) { if (!M || !M.n) return t; Object.keys(M.back).forEach(function (k) { t = String(t).split(k).join(M.back[k]); t = t.replace(new RegExp("\\[\\s*[ée]l[èe]ve\\s*" + k.replace(/\D/g, "") + "\\s*\\]", "gi"), M.back[k]); }); return t; }
  /* exportés avec EPSD (plus bas) : EPSD.masque, EPSD.demasque */
  function reformuler(texte, o) {
    o = o || {}; var cfg = shCfg(), bul = o.mode === "bulletin", ctx = String(o.ctx || ""), pr = "", T0 = texte;
    var nv = null, voie = "", pw = "trimestre";
    if (bul) { pr = o.prenom || (o.eleve ? prenomDe(o.eleve) : ""); texte = (o._re ? "MOTS INTERDITS (vocabulaire sportif, à ne surtout pas employer) : " + o._re.join(", ") + "\n" : "") + (ctx ? "Éléments d'évaluation : " + ctx + "\n" : "") + String(texte || "");
      try { voie = o.voie || (o.classe && window.epsVoie ? epsVoie(o.classe) : ""); } catch (e) {} pw = perMot(o.periode, voie);
      nv = bulNiveau("note" in o ? o.note : noteDans(texte), o.moyClasse); if (nv && /ann[ée]e/i.test(String(o.periode || ""))) nv.libre = true; 
      if (nv && !nv.libre) { var DC = bulDeca(), mm = /MOTS DU PROFESSEUR[^«]*«\s*([^»]*)»/.exec(String(T0 || "")); if (DC.t && DC.max > 0 && +nv.note < DC.max && mm && /capacit|potentiel|peu[tx] (bien |beaucoup |faire )?mieux|en de[çc][àa]/i.test(mm[1])) { nv.t = DC.t; nv.deca = 1; } }
      if (nv) nv.t = perSwap(nv.t, pw);
      ctx = bulConsigne(pr, o.genre || (o.eleve ? gnGet(o.eleve).g : ""), nv, bulThemes(o.ca || (o.act ? [o.act] : [])), voie, pw);
      texte = bulEviter((o.eviter || []).filter(function (x) { return x && (x.t || typeof x === "string"); }).slice(-2).map(function (x) {
        /* jamais de prénom envoyé : celui de l'autre élève redevient [Prénom] */
        var t = String(x.t || x), p0 = x.n ? prenomDe(x.n) : ""; return p0 ? t.split(p0).join("[Prénom]") : t; }), motsUses((o.textesClasse || []).map(function (x) { return String(x.t || x); }))) + texte; }
    if (!cfg) return Promise.reject(new Error("Règle d'abord le partage entre tablettes (Réglages), qui donne accès au script commun."));
    var MK = masque([texte, bul ? "" : ctx], bul ? pr : ""); texte = MK.t[0]; if (!bul) ctx = MK.t[1];
    if (MK.M.n) texte = "(Les repères [Élève 1], [Élève 2]… désignent des camarades : garde-les tels quels.)\n" + texte;
    return jsonp(cfg, { ai: o.mode || "fiche", v3: bul && o.n3 ? 1 : "", t: String(texte || "").slice(0, o.mode === "lecon" ? 3200 : (bul || o.mode === "avis") ? 2200 : 1500), act: bul ? "EPS" : (o.act || actName()), ctx: ctx.slice(0, bul ? 1500 : 600), lang: o.lang || "" }, 90000).then(function (r) {
      if (!r) throw new Error("Pas de réponse du script en 90 s (connexion ? Claude surchargé ?) : réessaie.");
      if (!r.keyOk) throw new Error("Clé du partage refusée par le script");
      if (r.aiErr) throw new Error(/ANTHROPIC_KEY/.test(r.aiErr) ? "Clé Claude absente du script (Propriétés du script → ANTHROPIC_KEY)" : r.aiErr);
      if (r.ai == null) throw new Error("Le script n'est pas encore à jour : colle le nouveau Code.gs et redéploie (nouvelle version)");
      if (o.mode === "classe" && !(r.aiv >= 9)) throw new Error("Le script Google doit être mis à jour pour l'appréciation de la classe : colle le nouveau Code.gs (dossier apps-script) et redéploie (nouvelle version)");
      if (o.mode === "indic" && !(r.aiv >= 3)) throw new Error("Le script Google doit être mis à jour pour proposer des indicateurs : colle le nouveau Code.gs (dossier apps-script) et redéploie (nouvelle version)");
      if (o.mode === "lecon" && !(r.aiv >= 2)) throw new Error("Le script Google doit être mis à jour pour le bilan de leçon : colle le nouveau Code.gs (dossier apps-script) et redéploie (nouvelle version)");
      r.ai = demasque(r.ai, MK.M);
      if (bul && o.n3 && !(r.aiv >= 13)) throw new Error("__V1__");
      if (bul) { var fix = function (t) { t = String(t).replace(/\s*[\[{(]\s*pr[ée]nom( de l'élève)?\s*[\]})]/gi, function (m) { return (/^\s/.test(m) ? " " : "") + (pr || "l'élève"); }).replace(/^\s+/, "");
        /* début imposé par la note : remis à la place de celui de Claude s'il l'a changé */
        if (nv && !nv.libre) { var op = nv.t.replace(/[.!\s]*$/, ""), opP = op + ".";
          if (t.toLowerCase().indexOf(op.toLowerCase()) !== 0) { var m0 = /^[^,.!;]*\b(trimestre|semestre|ann[ée]e|s[ée]quence)\b[^,.!;]*[,.!;]\s*/i.exec(t); var rest = m0 ? t.slice(m0[0].length) : t; t = opP + " " + rest.charAt(0).toUpperCase() + rest.slice(1); } }
        t = t.replace(pw === "semestre" ? /trimestre/gi : /semestre/gi, function (m) { return perSwap(m, pw); });
        return t; };
        if (o.n3) { /* ⚡ 3 propositions en une seule demande (06/12/2026) : lignes « 1| … », « 2| … », « 3| … » */
          var P3 = []; String(r.ai).split(/\n+/).forEach(function (l) { var m = /^\s*\**\s*([1-3])\s*[|.):–-]\s*(.+)$/.exec(l); if (m && !P3[+m[1] - 1]) P3[+m[1] - 1] = fix(m[2].replace(/^[«"\s]+|[»"\s]+$/g, "")); });
          if (!P3.filter(Boolean).length) P3 = [fix(r.ai)];
          var B3 = P3.map(function (x) { return x ? bulSport(x) : []; }), U3 = []; B3.forEach(function (b) { b.forEach(function (w) { if (U3.indexOf(w) < 0) U3.push(w); }); });
          if (U3.length && !o._re) return reformuler(T0, Object.assign({}, o, { _re: U3 })).then(function (Q) { return P3.map(function (x, k) { return B3[k].length && Q[k] && !bulSport(Q[k]).length ? Q[k] : x; }); }, function () { return P3; });
          return P3; }
        var t = fix(r.ai), bad = bulSport(t); if (bad.length && !o._re) return reformuler(T0, Object.assign({}, o, { _re: bad }));
        return t; }
      return r.ai; });
  }
  function dicter(ta, b) {
    if (DICT) { try { DICT.stop(); } catch (e) {} return; }
    var r = new SR(); r.lang = "fr-FR"; r.continuous = true; r.interimResults = false; DICT = r;
    var base = ta.value; b.classList.add("on"); b.innerHTML = "⏹ Arrêter";
    r.onresult = function (ev) { var t = ""; for (var i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) t += ev.results[i][0].transcript; if (!t) return;
      t = t.trim(); base = (base ? base.replace(/\s*$/, "") + (/[.!?]$/.test(base.trim()) ? " " : (base.trim() ? ". " : "")) : "") + t.charAt(0).toUpperCase() + t.slice(1); setVal(ta, base); };
    r.onend = function () { DICT = null; b.classList.remove("on"); b.innerHTML = "🎤 Dicter"; };
    r.onerror = function (e) { if (e.error === "not-allowed") alert("Autorise le micro pour ce site dans les réglages de la tablette."); };
    try { r.start(); } catch (e) { DICT = null; }
  }
  /* 🤖 mention « Proposition IA, relue et validée par l'enseignant » (29/11/2026, demande de l'enseignant, cadre d'usage de l'IA : transparence) :
     affichée sous les textes proposés par Claude ; masquable par le paramètre commun « ia_mention » (section « Appréciations de bulletin », 1 = oui, 0 = non). */
  function iaMention() { try { return +pCommun({ id: "ia_mention", sec: "Appréciations de bulletin", label: "Afficher « 🤖 Proposition IA, relue et validée par l'enseignant » sous les textes de Claude (1 = oui, 0 = non)", type: "number", def: 1 }) !== 0; } catch (e) { return true; } }
  window.epsIaMention = function () { return iaMention(); };
  function commentBars() {
    var t = isTeacher() || HUB;
    document.querySelectorAll("textarea[data-eps-comment]").forEach(function (ta) {
      var bar = ta.nextElementSibling && ta.nextElementSibling.classList && ta.nextElementSibling.classList.contains("eps-cbar") ? ta.nextElementSibling : null;
      if (!bar) {
        bar = document.createElement("div"); bar.className = "eps-cbar";
        bar.innerHTML = (SR ? '<button type="button" data-cb="dict">🎤 Dicter</button>' : "") + '<button type="button" data-cb="ai">✨ Reformuler</button><button type="button" data-cb="undo" hidden>↶ Annuler</button><span></span>';
        ta.insertAdjacentElement("afterend", bar); var prev = null, msg = bar.querySelector("span");
        bar.addEventListener("click", function (e) {
          var b = e.target.closest("button"); if (!b) return; e.preventDefault();
          if (b.dataset.cb === "dict") return dicter(ta, b);
          if (b.dataset.cb === "undo") { if (prev != null) setVal(ta, prev); prev = null; b.hidden = true; msg.textContent = ""; return; }
          if (!ta.value.trim() && !ta.dataset.epsCtx) { msg.textContent = "Dicte ou tape d'abord quelques notes."; return; }
          b.disabled = true; msg.textContent = "Claude reformule…";
          reformuler(ta.value, { mode: ta.dataset.epsMode, ctx: ta.dataset.epsCtx, eleve: ta.dataset.epsEleve || "" }).then(function (v) {
            prev = ta.value; setVal(ta, v); bar.querySelector('[data-cb="undo"]').hidden = false; msg.textContent = iaMention() ? "🤖 Proposition IA, à relire et valider par l'enseignant" : "✓ Reformulé (vérifie avant d'enregistrer)"; })
            .catch(function (err) { msg.textContent = "⚠ " + (err && err.message || err); })
            .then(function () { b.disabled = false; });
        });
      }
      bar.style.display = t ? "" : "none";
    });
  }
  (function () {
    var st = document.createElement("style");
    st.textContent = ".eps-cbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0 4px}.eps-cbar button{height:36px;border-radius:10px;border:1.5px solid #D8D2C4;background:#fff;color:#14171C;font:700 14px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:0 12px;cursor:pointer}" +
      ".eps-cbar button.on{background:#C0392B;border-color:#C0392B;color:#fff}.eps-cbar button:disabled{opacity:.5}.eps-cbar span{font:600 13px system-ui,sans-serif;color:#6A6F78}";
    (document.head || document.documentElement).appendChild(st);
    setInterval(commentBars, 1200);
  })();

  /* ================= 🔒 Mode élève : pas de retour arrière, pas de sélection de texte =================
     - Retour arrière (bouton ou geste Android, Chrome) : bloqué tant qu'on n'est pas en mode enseignant (une entrée d'historique est remise à chaque retour).
     - Sélection de texte, loupe et menu « Copier / Rechercher » de Chrome : désactivés, sauf dans les champs de saisie.
     En mode enseignant (html.eps-teach), tout redevient normal. Le cadre « Vue élève » n'est pas concerné. */
  (function eleveLock() {
    try { var st = document.createElement("style"); st.id = "eps-nosel";
      st.textContent = "html:not(.eps-teach) body,html:not(.eps-teach) body *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}" +
        "html:not(.eps-teach) input,html:not(.eps-teach) textarea,html:not(.eps-teach) select,html:not(.eps-teach) [contenteditable],html:not(.eps-teach) [contenteditable] *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}";
      (document.head || document.documentElement).appendChild(st); } catch (e) {}
    function eleve() { return !document.documentElement.classList.contains("eps-teach") && !isTeacher(); }
    document.addEventListener("contextmenu", function (e) { if (!eleve()) return; var t = e.target; if (t && t.closest && t.closest("input,textarea,[contenteditable]")) return; e.preventDefault(); }, true);
    document.addEventListener("selectstart", function (e) { if (!eleve()) return; var t = e.target; if (t && t.closest && t.closest("input,textarea,[contenteditable]")) return; e.preventDefault(); }, true);
    if (window.top !== window) return; /* aperçu « Vue élève » dans un cadre : pas d'historique à bloquer */
    function arm() { try { if (!(history.state && history.state.epsLock)) history.pushState(Object.assign({}, history.state || {}, { epsLock: 1 }), "", location.href); } catch (e) {} }
    /* ↩ Geste « retour » d'Android (glisser depuis le bord de l'écran) en mode enseignant aussi (14/12/2026, remarque de l'enseignant :
       « des fois, toucher simplement sur le côté fait bugger l'application ») : le geste faisait revenir le navigateur à la page d'avant
       (une autre appli, l'accueil) au milieu du travail. Dans une appli, il agit maintenant comme dans l'appli : il ferme la fenêtre
       ouverte par-dessus, sinon il fait « ← Retour » (écran d'avant), sinon il ne fait rien. Page d'accueil commune : seulement les fenêtres. */
    function retourAppli() {
      var top = haut(); if (top) { fermer(top); return true; }
      if (HUB) return false;
      try { var t = typeof bkTarget === "function" ? bkTarget() : null; if (t) { t.f(); setTimeout(function () { try { backBtn(); } catch (e) {} }, 150); } } catch (e) {}
      return true; }
    function haut() { var W = innerWidth, H = innerHeight, best = null, bz = -1;
      [].forEach.call(document.querySelectorAll("body > *"), function (el) { if (el.id === "eps-1bar" || el.matches(".eps-1b,.epst-dock,script,style,link")) return; /* .epst-dock : écran rangé sous le bandeau, pas une fenêtre */
        var cs = getComputedStyle(el); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) return;
        var r = el.getBoundingClientRect(); if (r.width < W * .6 || r.height < H * .5) return;
        if (!el.querySelector("[data-x],button") && !el.matches(".epsd-ov,.mdl")) return;
        var z = parseInt(cs.zIndex, 10) || 0; if (z >= bz) { bz = z; best = el; } });
      return best; }
    function fermer(el) { var x = el.querySelector("[data-x]") || [].filter.call(el.querySelectorAll("button"), function (b) { return /^\s*(✕|×|✖|Fermer|Annuler)/.test(b.textContent || "") && b.getClientRects().length; })[0];
      if (x) { x.click(); return; } if (el.matches(".epsd-ov,.mdl")) el.remove(); }
    /* 26/12/2026 : Danse change d'écran par l'adresse (#bilan, #classe…) ; le navigateur le signale comme un retour, et l'appli repartait aussitôt à l'écran
       d'avant (« Bilan et export » ramenait à Séquence). Nouvelle adresse # et entrée neuve = navigation voulue, pas un geste retour. */
    var HASH0 = location.hash;
    window.addEventListener("popstate", function () { var h0 = HASH0; HASH0 = location.hash; if (HASH0 !== h0 && history.state == null) { arm(); return; } if (eleve()) { retourAppli(); arm(); return; } if (retourAppli()) arm(); }, true);
    /* Chrome ne compte une entrée d'historique que si elle suit un geste : on la (re)pose au premier appui */
    document.addEventListener("pointerdown", function () { if (eleve() || !HUB) arm(); }, true);
    setTimeout(function () { if (eleve() || !HUB) arm(); }, 600);
    window.EPSRET = { retour: retourAppli, haut: haut };
  })();
  /* ================= Accès enseignant caché : 3 appuis rapides sur le logo (ou le maintenir 2 s) =================
     Logos : barre de l'accueil (.mark), barre de chaque appli, écran « Choisis ta classe ».
     L'appli peut fournir window.epsTeacherEntry() ; sinon : celle de l'écran de classe, sinon le code enseignant commun. */
  var LOGOS = ".mark,.epsg-ic,header .mk,.ebar .ei,.top h1 .ei,.brand .ei,.topline .ei,.chd h1,[data-eps-logo]";
  function teacherEntry() {
    if (window.EPS_VUE_ELEVE) return; /* cadre « Vue élève » : pas d'accès enseignant */
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
    if (HUB) { if (!isTeacher()) window.EPSD.teacherToggle(); return; }
    if (typeof window.epsTeacherEntry === "function") { gateClose(); try { window.epsTeacherEntry(); } catch (e) {} return; }
    if (GATE && GATE.teacher) { gateClose(); try { GATE.teacher(); } catch (e) {} return; }
    askCode().then(function (ok) { if (ok) { setHubTeach(true); location.reload(); } });
  }
  (function () {
    var st = document.createElement("style");
    st.textContent = ".mark,.epsg-ic,header .mk,.ebar .ei,.top h1 .ei,.brand .ei,.topline .ei,.chd h1,[data-eps-logo]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}" +
      ".eps-hold{animation:epshold 1.8s linear forwards}@keyframes epshold{from{box-shadow:0 0 0 0 rgba(255,201,60,.0)}to{box-shadow:0 0 0 5px rgba(255,201,60,.9)}}";
    (document.head || document.documentElement).appendChild(st);
    var tm = 0, t2 = 0, el = null, sx = 0, sy = 0;
    function stop() { clearTimeout(tm); clearTimeout(t2); if (el) el.classList.remove("eps-hold"); el = null; }
    document.addEventListener("pointerdown", function (e) {
      var l = e.target.closest && e.target.closest(LOGOS); if (!l) return;
      stop(); el = l; sx = e.clientX; sy = e.clientY;
      t2 = setTimeout(function () { if (el) el.classList.add("eps-hold"); }, 1200);
      tm = setTimeout(function () { stop(); teacherEntry(); }, 2000);
    }, true);
    document.addEventListener("pointermove", function (e) { if (el && Math.hypot(e.clientX - sx, e.clientY - sy) > 14) { stop(); taps = []; } }, true);
    /* 👆👆👆 3 appuis rapides sur le logo (en moins de 1,2 s) : accès enseignant, sans attendre */
    var taps = [], tapEl = null;
    document.addEventListener("pointerup", function (e) {
      var l = el; if (!l || !(e.target.closest && e.target.closest(LOGOS))) { taps = []; return; }
      var now = Date.now(); if (tapEl !== l) { taps = []; tapEl = l; } taps = taps.filter(function (t) { return now - t < 1200; }); taps.push(now);
      if (taps.length >= 3) { taps = []; stop(); teacherEntry(); }
    }, true);
    ["pointerup", "pointercancel"].forEach(function (ev) { document.addEventListener(ev, stop, true); });
    document.addEventListener("contextmenu", function (e) { if (e.target.closest && e.target.closest(LOGOS)) e.preventDefault(); }, true);
  })();
  (window.EPSG_Q || []).forEach(gateRegister);
  window.EPSG_Q = { push: gateRegister };
  /* ================= Export Pronote (commun à toutes les applis) =================
     EPSR.pronote({app, classe, titre, cols:[{t:'Note /20'}, …], rows:[{nom, prenom, v:[valeurs], st:'ABS'|'DISP'|''}]})
     → fenêtre : élèves dans l'ordre alphabétique de Pronote (NOM puis prénom), notes à la virgule, codes Pronote
       A (absent), D (dispensé / inapte), N (non noté) ; copie de la colonne à coller dans le devoir, copie noms + notes,
       fichier .csv (Excel) pour l'import du Client PRONOTE. */
  function pnCode(v, st) {
    st = String(st || "");
    if (/disp|inap|^d$/i.test(st)) return "D";
    if (/abs|^a$/i.test(st)) return "A";
    if (v == null || v === "" || isNaN(v)) return "N";
    return String(Math.round(+v * 100) / 100).replace(".", ",");
  }
  function pronote(o) {
    o = o || {}; var cols = o.cols && o.cols.length ? o.cols : [{ t: "Note /20" }];
    var col = new Intl.Collator("fr", { sensitivity: "base" });
    var rows = (o.rows || []).slice().sort(function (a, b) { return col.compare(a.nom || "", b.nom || "") || col.compare(a.prenom || "", b.prenom || ""); });
    var cell = function (r, i) { return pnCode(r.v ? r.v[i] : null, r.st); };
    var sel = 0, avecNoms = false;
    if (!document.getElementById("epspn-css")) { var st = document.createElement("style"); st.id = "epspn-css"; st.textContent =
      ".epspn{position:fixed;inset:0;z-index:2147483300;background:rgba(20,22,27,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C}" +
      ".epspn .bx{background:#fff;border-radius:18px;max-width:760px;width:100%;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.3);overflow:hidden}" +
      ".epspn .hd{background:#14171C;color:#fff;padding:14px 18px;box-shadow:inset 0 -4px 0 var(--pn,#666);display:flex;align-items:center;gap:10px}.epspn .hd b{font-size:18px}.epspn .hd small{display:block;color:#A9AEB8}" +
      ".epspn .hd button{margin-left:auto;background:transparent;border:1.5px solid #3A3F47;color:#D5D8DE;border-radius:10px;height:38px;padding:0 12px;font:700 14px system-ui,sans-serif;cursor:pointer}" +
      ".epspn .bd{padding:14px 18px;overflow:auto}.epspn .m{color:#6A6F78;font-size:14px;margin:4px 0 10px}" +
      ".epspn .cs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.epspn .cs button{border:2px solid #E6E1D6;background:#fff;border-radius:999px;padding:6px 12px;font:700 14px system-ui,sans-serif;cursor:pointer}.epspn .cs button.on{border-color:var(--pn,#666);background:var(--pn,#666);color:#fff}" +
      ".epspn table{border-collapse:collapse;width:100%;font-size:14px}.epspn th,.epspn td{border-bottom:1px solid #E6E1D6;padding:5px 8px;text-align:left}.epspn th{background:#F5F3EE;font-size:12px;color:#6A6F78}.epspn td.n{text-align:center;font-weight:800;font-variant-numeric:tabular-nums}.epspn td.k{color:#9aa0a8;width:28px}.epspn td.hl{background:#f3eef8}" +
      ".epspn .cd{display:inline-block;min-width:22px;border-radius:6px;padding:0 5px;font-size:12px;background:#F5F3EE;color:#6A6F78}" +
      ".epspn .ft{padding:12px 18px;border-top:1px solid #E6E1D6;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.epspn .ft button{height:42px;border-radius:12px;border:2px solid var(--pn,#666);background:#fff;font:800 14px system-ui,sans-serif;padding:0 14px;cursor:pointer;color:#14171C}.epspn .ft button.p{background:var(--pn,#666);color:#fff}" +
      ".epspn ol{margin:6px 0 0;padding-left:20px;font-size:14px;color:#3a3f47}.epspn ol li{margin:3px 0}.epspn label{font-size:14px;display:flex;align-items:center;gap:6px}";
      document.head.appendChild(st); }
    var ov = document.createElement("div"); ov.className = "epspn"; ov.style.setProperty("--pn", o.color || "#6B3FA0");
    var nb = { A: 0, D: 0, N: 0 }; rows.forEach(function (r) { var c = cell(r, 0); if (nb[c] != null) nb[c]++; });
    function texte(tout) {
      return rows.map(function (r) {
        var v = tout ? cols.map(function (c, i) { return cell(r, i); }) : [cell(r, sel)];
        return (avecNoms ? [r.nom || "", r.prenom || ""] : []).concat(v).join("\t");
      }).join("\r\n");
    }
    function copier(t, msg) {
      var ok = function () { var b = ov.querySelector("[data-msg]"); if (b) b.textContent = "✓ " + msg; };
      try { navigator.clipboard.writeText(t).then(ok, function () { fb(); }); } catch (e) { fb(); }
      function fb() { var ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (x) { prompt("Copie ces notes :", t); } ta.remove(); }
    }
    function csv() {
      var q = function (x) { x = String(x == null ? "" : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
      var lines = [["Nom", "Prénom"].concat(cols.map(function (c) { return c.t; })).map(q).join(";")].concat(rows.map(function (r) { return [r.nom, r.prenom].concat(cols.map(function (c, i) { return cell(r, i); })).map(q).join(";"); }));
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
      var sf = function (x) { return String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_-]+/g, "_"); };
      a.download = sf(o.app || "EPS") + "_" + sf(o.classe) + "_Pronote.csv"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }
    function render() {
      ov.innerHTML = '<div class="bx"><div class="hd"><div><b>📋 Notes pour Pronote</b><small>' + esc((o.app || "") + (o.classe ? " · " + o.classe : "") + (o.titre ? " · " + o.titre : "")) + '</small></div><button data-x>✕ Fermer</button></div><div class="bd">' +
        (cols.length > 1 ? '<div class="m">Colonne à copier (un devoir Pronote par colonne) :</div><div class="cs">' + cols.map(function (c, i) { return '<button data-c="' + i + '" class="' + (i === sel ? "on" : "") + '">' + esc(c.t) + "</button>"; }).join("") + "</div>" : "") +
        '<p class="m">Élèves dans l\'ordre de Pronote (NOM puis prénom). Codes : <span class="cd">A</span> absent · <span class="cd">D</span> dispensé · <span class="cd">N</span> non noté.' + (nb.N ? " <b>" + nb.N + " élève(s) non noté(s).</b>" : "") + "</p>" +
        '<table><tr><th></th><th>NOM Prénom</th>' + cols.map(function (c, i) { return "<th style=\"text-align:center\">" + esc(c.t) + "</th>"; }).join("") + "</tr>" +
        rows.map(function (r, k) { return '<tr><td class="k">' + (k + 1) + "</td><td><b>" + esc(r.nom || "") + "</b> " + esc(r.prenom || "") + "</td>" + cols.map(function (c, i) { return '<td class="n' + (i === sel ? " hl" : "") + '">' + esc(cell(r, i)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table>" +
        '<ol><li>Dans Pronote : <b>Notes › Saisie des notes</b>, crée le devoir (sur 20, ou sur le barème de la colonne).</li><li>Ici : <b>Copier la colonne</b>.</li><li>Dans Pronote, clique dans la case de note du <b>premier élève</b> puis <b>Ctrl + V</b> (ou appui long › Coller). Vérifie 2 ou 3 élèves : l\'ordre doit être le même.</li><li>Si le collage ne prend pas sur ton navigateur : <b>Fichier Excel</b>, puis « Importer des notes » depuis le Client PRONOTE.</li></ol>' +
        '</div><div class="ft"><button class="p" data-cp>📋 Copier la colonne</button>' + (cols.length > 1 ? "<button data-all>📋 Copier toutes les colonnes</button>" : "") + '<button data-csv>⬇ Fichier Excel (.csv)</button><label><input type="checkbox" data-nm ' + (avecNoms ? "checked" : "") + "> avec les noms</label><span data-msg style=\"font-weight:700;color:#2e7d4f\"></span></div></div>";
      ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
      ov.querySelectorAll("[data-c]").forEach(function (b) { b.onclick = function () { sel = +b.dataset.c; render(); }; });
      ov.querySelector("[data-cp]").onclick = function () { copier(texte(false), rows.length + " notes copiées (" + cols[sel].t + ")"); };
      var al = ov.querySelector("[data-all]"); if (al) al.onclick = function () { copier(texte(true), rows.length + " lignes copiées (" + cols.length + " colonnes)"); };
      ov.querySelector("[data-csv]").onclick = csv;
      ov.querySelector("[data-nm]").onchange = function (e) { avecNoms = e.target.checked; };
    }
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    render(); document.body.appendChild(ov);
  }
  window.EPSR = { pronote: pronote, get: rget, set: function (o) { var r = rget(), ch = false; Object.keys(o || {}).forEach(function (k) { if (JSON.stringify(r[k]) !== JSON.stringify(o[k])) { r[k] = o[k]; if (SHARED.indexOf(k) >= 0) ch = true; } }); rset(r, ch); }, open: function (sec) { askCode().then(function (ok) { if (ok) reglages(null, typeof sec === "string" ? sec : ""); }); }, view: function (h, o) { return regView(h, o); }, secs: function () { return REG_SECS.map(function (x) { return x[0]; }); }, pdfHead: pdfHead, htmlHead: htmlHead, head: headInfo, save: backupSave };
  /* ===== Boîte de dépôt des auto-positionnements (lien personnel des fiches élèves) =====
     Un seul script : le script commun (dès qu'il a la version qui reçoit les dépôts, drapeau « dropv »).
     Le script de Danse (ancien réglage de Danse) n'est plus utilisé pour les nouveaux liens, mais il est encore relevé
     tant qu'il est réglé, pour ne pas perdre les positionnements des liens déjà distribués.
     boite(propre) → {envoi: cfg|null (pour les nouveaux liens), lire: [cfg…] (à relever)} ; cfg = {url, key, src, id} */
  function boite(propre) {
    function ok(c, src) { return c && /^https:\/\/\S+\/exec$/.test(String(c.url || "").trim()) && String(c.key || "").trim() ? { url: String(c.url).trim(), key: String(c.key).trim(), src: src, id: (function (t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); })(String(c.url).trim()) } : null; }
    var pr = ok(propre, "appli"), dv = false; try { dv = localStorage.getItem("eps.share.dropv") === "1"; } catch (e) {}
    var co = dv ? ok(shareGet(), "commun") : null, R = {}; try { R = (JSON.parse(localStorage.getItem("danse-eps-v1") || "{}") || {}).reglages || {}; } catch (e) {}
    var da = ok({ url: R.envoiUrl, key: R.envoiCle }, "danse"), lire = [];
    [pr, co, da].forEach(function (c) { if (c && !lire.some(function (x) { return x.url === c.url; })) lire.push(c); });
    return { envoi: pr || co || da, lire: lire };
  }
  /* renommer une classe depuis une appli : la liste commune suit (ancien nom gardé), ainsi que les dispenses de cette classe */
  async function renameClass(old, nom) {
    if (!old || !nom || norm(old) === norm(nom)) return;
    all().forEach(function (x) { if (x.classe && norm(x.classe) === norm(old)) { x.classe = nom; put(x); } });
    try { await shareList(nom, old, { esc: 1, rel: 1, ori: 1, vol: 1, bad: 1, dan: 1 }); } catch (e) {}
  }
  window.EPSD = { inaptes: function () { showList(); }, masque: masque, demasque: demasque, refresh: function () { try { draw(); } catch (e) {} },
    boite: boite, renameClass: renameClass, partage: function (t) { return partageDepuisLien(String(t || "")); },
    reformuler: function (t, o) { return reformuler(t, o); },
    shareSettings: function () { return shareSettings(); }, devId: function () { return devInfo().id; }, devName: function () { return devInfo().nom || ""; },
    msgGroupe: function (cls, eq) { dmOpen({ grp: 1, cls: cls, eq: eq, nom: eq }); },
    tabList: function (app) { var V = stLd(KTB), L = Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.at && (!app || x.app === app) && x.mode !== "enseignant" && Date.now() - x.at < 60 * 864e5; }); return L.sort(function (a, b) { return String(a.nom || "zz").localeCompare(String(b.nom || "zz"), "fr", { numeric: true }) || b.at - a.at; }); }, sigCheck: function () { sigCheck(); },
    tablets: function () { return tablets(); }, majTablettes: function (ids) { return majOpen(ids); }, telEleves: function () { telOpen(); }, sigCheck: function () { try { sigCheck(); } catch (e) {} }, signal: function (t, min, tout, ter) { return t ? sigSend(t, min, tout, ter) : signal(); },
    store: function (o) { if (!STORES.some(function (x) { return x.key === o.key; })) STORES.push(o); clearTimeout(timer); timer = setTimeout(sync, 2000); },
    /* ✨ version élève d'un critère (éditeurs de grille propres à Volley, Badminton, Danse) : Claude propose les 4 descripteurs « Je… »
       dans les champs élève (en jaune, non enregistrés) ; enregistrement seulement au 2e appui « ✓ Valider » après relecture. */
    versionEleve: function (btn, srcs, dsts, save) {
      dsts = Array.prototype.slice.call(dsts || []);
      if (btn.dataset.pending === "1") { save(dsts.map(function (t) { return t.value; })); dsts.forEach(function (t) { t.style.background = ""; }); btn.dataset.pending = ""; btn.textContent = "✓ Version élève enregistrée"; setTimeout(function () { btn.textContent = "✨ Proposer la version élève"; }, 2500); return; }
      btn.disabled = true; btn.textContent = "Claude rédige…"; var out = [], i = 0;
      (function next() {
        if (i >= dsts.length) { dsts.forEach(function (t, k) { t.value = out[k]; t.style.background = "#FFF6E0"; }); btn.disabled = false; btn.dataset.pending = "1"; btn.textContent = "✓ Valider la version élève (après relecture)"; return; }
        reformuler(String(srcs[i] || ""), { mode: "eleve" }).then(function (t) { out.push(String(t || "").trim()); i++; next(); },
          function (e) { btn.disabled = false; btn.textContent = "✨ Proposer la version élève"; alert("⚠ " + (e && e.message || e)); });
      })();
    },
    demo: { on: function () { return demoOn(); }, create: function () { return demoCreate(); }, remove: function () { return demoRemove(); }, nom: "DÉMO (fictive)" },
    appel: { get: function (c, d) { var o = abGet(c, d); return o ? (o.abs || []).slice() : []; }, fait: function (c, d) { return !!abGet(c, d); }, set: function (c, abs) { abSet(c, abs); },
      absent: function (c, n, d) { return abIs(c, n, d); }, dispense: function (c, n) { return !!find(c, n); },
      /* 🩹 07/12/2026 : dispensé pour la leçon (aujourd'hui seulement), d'un appui depuis le Suivi ou l'appel ; même rangement que les dispenses (partagé) */
      dispJour: function (c, n, on) { var id = "dj" + norm(c).replace(/ /g, "") + "_" + nkey(n).replace(/ /g, "_") + "_" + today(); if (on) put({ id: id, classe: c, nom: n, du: today(), au: today(), ty: "total", motif: "Dispensé pour la leçon" }); else if (D.items[id]) remove(id); else { var x = find(c, n); if (x && x.du === today() && x.au === today()) remove(x.id); } },
      dispJourIs: function (c, n) { var x = find(c, n); return !!(x && x.du === today() && x.au === today()); },
      presents: function (c, R) { return (R || []).filter(function (n) { return !abIs(c, n); }); } },
    sim: { on: function () { return !!window.EPS_SIM; }, enter: function (n) { return simEnter(n); }, exit: function () { return simExit(); } },
    testClaude: function () { return testClaude(); },
    msgEleve: function (n, c) { return msgEleve(n, c); }, search: function () { searchStudents(); }, sigStrip: function (c) { return sigStrip(c); }, dash: function (c) { return dash(c); }, callGrp: function (c, g, n, t) { callGrp(c, g, n, t); }, callState: function (c, g) { var o = sigOf(c, g); return { at: callOf(c, g), ack: (o && o.ack) || 0 }; }, grpMe: function () { return gMe(); }, finInfo: function () { return finInfo(); }, planShow: function (m) { planShow(m); }, offShow: function () { return offShow(); }, offRecv: function () { return offRecv(); }, _off: { collect: offCollect, pack: offPack, unpack: offUnpack, imp: offImport }, classe: function (c) { return classeBord(c); }, conseil: function (c) { return conseilPrint(c); }, bilanSeq: function (c, n) { bilanPrint(c, n); },
    evalsOf: function (n, c) { return evalsOf(n, c); }, fiche: function (n, c) { return ficheEleve(n, c); }, look: function (on) { lookSet(!!on); }, lookOn: function () { var c = lookCur(); return !!(c && c.from === devInfo().id); }, qr: function () { return loadQR(); },
    overview: function () { return overview(); },
    edtSlots: function (c, a, f, n) { return edtSlots(c, a, f, n); }, edtCcf: function (f, n) { return edtCcf(f, n); }, prepSend: function (a, c) { return prepSend(a, c); }, clsMatch: function (e, n) { return clsMatch(e, n); },
    edtAlias: { get: function (e) { var o = aliasMap().n[cmp(e)]; return o ? o.cls.slice() : []; }, list: function () { var N = aliasMap().n; return Object.keys(N).map(function (k) { return N[k]; }); },
      set: function (e, noms) { noms = (noms || []).filter(Boolean); stPutRaw("eps.console.v1", noms.length ? { id: "al|" + cmp(e), k: "al", edt: e, cls: noms } : { id: "al|" + cmp(e), del: 1 }); ALC.raw = 0; try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (x) {} } }, actRange: function (c, a) { return actRange(c, a); }, actEtat: function (c, a) { return actEtat(c, a || CK_APP[appDir()]); },
    edtInfo: function () { var D = (eget() || {}).data; return D && D.w ? { w: D.w.slice(), vac: (D.vac || []).slice() } : null; },
    check: function () { check(); },
    restoreAll: function () { return restoreAll(); },
    publish: function (o) { publish(o); }, bilLink: function () { return bilLink(); }, bilans: function (c) { bilans(c); },
    /* 🔑 codes personnels des élèves pour le carnet « Suivi et compétences » (29/11/2026) : liste (créés au besoin), impression, nouveau code */
    codes: { list: function (cls) { return codesPeople(cls).map(function (n) { return { n: n, c: codeFor(cls, n).c }; }); }, print: function (cls) { codesPrint(cls, codesPeople(cls)); }, renew: function (cls, n) { return codeFor(cls, n, true).c; }, link: function () { return bilLink(); } },
    bulletin: function (c, o) { bulletin(c, o); }, bulGo: function (c) { bulGo(c); }, bulNiv: function (n, m) { return bulNiveau(n, m); }, bul: { all: function (c, a, b) { return bulAll(c, bulPk(a, b)); }, list: function (c) { var V = stLd(KBU), pre = cmp(c) + "|"; return Object.keys(V.items).map(function (id) { return V.items[id]; }).filter(function (x) { return x && !x.del && x.el && String(x.id).indexOf(pre) === 0 && x.t; }); }, set: function (c, a, b, nom, n, r) { return bulPut(c, bulPk(a, b), nom, n, r); }, pk: bulPk }, fenetre: function (id, titre, html) { return win(id, titre, html); }, pool: function (L, fn, chaque) { return pool(L || [], fn, chaque); },
    copier: function (t) { return copyTxt(String(t || "")); }, copyBtn: function () { return cpBtn(); }, bulMax: BUL_MAX, bulSport: function (t) { return bulSport(t); },
    note: { get: function (c) { return npGet(c); }, set: function (c, t) { npSet(c, t); } },
    genre: { get: function (n) { return gnGet(n); }, set: function (n, g) { gnSet(n, g); }, btn: function (n) { return gnBtn(n); }, prenom: function (n) { return prenomDe(n); } },
    fast: function () { return FASTV; }, fastMs: function (r, l) { return fastMs(r, l); },
    syncSoon: function () { clearTimeout(timer); timer = setTimeout(sync, 4000); },
    /* synchro immédiate d'un seul magasin (ex. leçon en cours : relevé toutes les quelques secondes) */
    syncOne: function (k) { var cfg = shCfg(), st = STORES.filter(function (x) { return x.key === k; })[0]; if (!cfg || !st || st._busy || navigator.onLine === false) return Promise.resolve(false);
      st._busy = true; return syncStore(cfg, st).then(function () { st._busy = false; return true; }, function () { st._busy = false; return false; }); },
    /* requête longue au script commun (POST, réponse lisible) : ex. {lc:{…}} pour les leçons (Claude) */
    post: function (body) { var cfg = shCfg(); if (!cfg) return Promise.reject(new Error("Règle d'abord le partage entre tablettes (Réglages), qui donne accès au script commun."));
      body = Object.assign({ key: cfg.key }, body);
      /* attente plafonnée à 4 min (un long document peut prendre du temps), message clair au lieu d'une attente sans fin */
      var ac = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { try { ac && ac.abort(); } catch (e) {} }, 240000);
      return fetch(cfg.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), signal: ac ? ac.signal : undefined }).then(function (r) { clearTimeout(tm); return r.json(); },
        function (e) { clearTimeout(tm); throw new Error(e && e.name === "AbortError" ? "pas de réponse après 4 min : réessaie, ou découpe le document" : (navigator.onLine === false ? "pas de connexion Internet" : "réseau : " + (e && e.message || e))); }); },
    shared: function () { return !!shCfg(); }, applyLists: function () { return applyLocal(); }, share: shareSettings,  list: all, active: activeOn, find: find, label: label, manage: manage, importList: importList, editLists: editLists, shareSettings: function () { askCode().then(function (ok) { if (ok) shareSettings(); }); }, show: showList, sync: sync,
    /* console ordinateur : enregistrer une liste commune (noms exacts, activités) et sa voie */
    listSave: function (nom, names, off, old) { return shareList(nom, old || "", { esc: 1, rel: 1, ori: 1, vol: 1, bad: 1, dan: 1 }, names, off); },
    listVoie: function (nom, voie) { var LV = lld(), rule = /^(TGT|2GT|1GT)/.test(String(nom).replace(/[\s._-]+/g, "").toUpperCase()) ? "gt" : "pro";
      Object.keys(LV.items).forEach(function (k) { var o = LV.items[k]; if (!o || o.del || norm(o.nom) !== norm(nom)) return; var want = voie && voie !== rule ? voie : undefined; if (o.voie === want) return; if (want) o.voie = want; else delete o.voie; o.ts = Date.now(); LV.pend[o.id] = stamp(); LV.app[o.id] = JSON.stringify(o); }); lsv(LV); setTimeout(sync, 300); },
    askCode: function () { return askCode(); },
    listDelete: function (nom) { return deleteList(nom); }, syncNow: function () { return sync(); }, isTeacher: function () { return isTeacher(); },
    /* 🩺 14/12/2026 (« je ne vois toujours pas les classes pour les élèves ») : savoir où ça bloque. ping() : le partage est-il réglé, le script répond-il, la clé est-elle acceptée ;
       checkSrv(magasin, ids) : le script a-t-il reçu ces éléments (même vérification que l'envoi) ; fullPull(magasin) : relève tout depuis le début (since = 0). */
    ping: function () { var cfg = shCfg(); if (!cfg) return Promise.resolve({ cfg: 0 }); return jsonp(cfg, {}, 15000).then(function (r) { return { cfg: 1, online: navigator.onLine !== false, reach: !!r, keyOk: !!(r && r.keyOk) }; }); },
    checkSrv: function (key, ids) { var cfg = shCfg(), st = STORES.filter(function (x) { return x.key === key; })[0]; if (!cfg) return Promise.resolve({ cfg: 0 }); if (!st) return Promise.resolve({ cfg: 1, store: 0 });
      var V = stLd(key), want = {}, pend = Object.keys(V.pend || {}).length; (ids || []).forEach(function (id) { var it = V.items[id]; if (it && !it.del) want[st.pre + id] = +it.u || 0; });
      return confirmes(cfg, want).then(function (cf) { var ok = {}; Object.keys(want).forEach(function (k) { ok[k.slice(st.pre.length)] = cf === "ancien" ? true : !!(cf && cf[k]); }); return { cfg: 1, store: 1, reach: cf !== null, ok: ok, n: Object.keys(want).length, pend: pend }; }, function () { return { cfg: 1, store: 1, reach: false, pend: pend }; }); },
    fullPull: function (key) { var st = STORES.filter(function (x) { return x.key === key; })[0]; if (!st) return Promise.resolve(false); var V = stLd(key); V.since = 0; jsetS(key, V); return EPSD.syncOne(key); },
    teacherToggle: function () { if (isTeacher()) { unlockedUntil = 0; setHubTeach(false); } else askCode().then(function (ok) { if (ok) setHubTeach(true); }); } };

  /* ================= 🗑 Corbeille (commune) =================
     Magasin « eps.trash.v1 » (tk|), synchronisé : {id:"t<date>", k:"t", type, label, sub, at, its:[{key, data}], lst:<liste de classe>, el:{lid, nom}}.
     EPSD.trash.keep({type, label, sub, items:[{key, id}]}) AVANT d'effacer un élément d'un magasin commun : sa copie est gardée 30 jours.
     Classes supprimées et élèves retirés d'une liste y passent d'office (deleteList, shareList). Restaurer = réécrire la copie avec une date neuve
     (elle l'emporte sur l'effacement, sur toutes les tablettes). Toute nouvelle suppression définitive côté enseignant doit passer par keep(). */
  var KTR = "eps.trash.v1", TR_J = 30;
  function trKeep(o) { try { o = o || {}; var its = []; (o.items || []).forEach(function (x) { var d = stLd(x.key).items[x.id]; if (d && !d.del) its.push({ key: x.key, data: JSON.parse(JSON.stringify(d)) }); });
      if (!its.length && !o.lst && !o.el) return false; var tid = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); setTimeout(function () { undoBar("🗑 " + (o.label || o.type || "Élément") + " supprimé", function () { return trRestore(tid); }); }, 60); stPutRaw(KTR, { id: tid, k: "t", type: String(o.type || "Élément"), label: String(o.label || "").slice(0, 120), sub: String(o.sub || "").slice(0, 120), at: Date.now(), its: its, lst: o.lst || null, el: o.el || null }); try { timer && clearTimeout(timer); timer = setTimeout(sync, 2000); } catch (e) {} return true; } catch (e) { return false; } }
  function trList() { var V = stLd(KTR), L = [], lim = Date.now() - TR_J * 864e5; Object.keys(V.items).forEach(function (k) { var o = V.items[k]; if (!o || o.del || o.k !== "t") return; if ((o.at || 0) < lim) { stPutRaw(KTR, { id: k, del: 1 }); return; } L.push(o); }); return L.sort(function (a, b) { return b.at - a.at; }); }
  async function trRestore(id) { var o = stLd(KTR).items[id]; if (!o || o.del) return false;
    (o.its || []).forEach(function (x) { if (x && x.key && x.data && x.data.id != null) { var d = JSON.parse(JSON.stringify(x.data)); delete d.del; stPutRaw(x.key, d); } });
    if (o.lst && o.lst.id) { var L = lld(), it = JSON.parse(JSON.stringify(o.lst)); it.del = false; it.ts = Date.now(); L.items[it.id] = it; L.pend[it.id] = stamp(); L.app[it.id] = JSON.stringify(it); lsv(L); await applyLocal(); }
    if (o.el && o.el.lid && o.el.nom) { var L2 = lld(), it2 = L2.items[o.el.lid]; if (it2 && !it2.del) { var k = nkey(o.el.nom); it2.rm = (it2.rm || []).filter(function (x) { return x !== k; }); if (!(it2.el || []).some(function (n) { return nkey(n) === k; })) (it2.el = it2.el || []).push(o.el.nom); it2.ts = Date.now(); L2.pend[it2.id] = stamp(); L2.app[it2.id] = JSON.stringify(it2); lsv(L2); await applyLocal(); } else return false; }
    stPutRaw(KTR, { id: id, del: 1 }); try { document.dispatchEvent(new CustomEvent("eps-ref")); document.dispatchEvent(new CustomEvent("eps-trash")); } catch (e) {}
    /* l'écran ouvert se redessine tout de suite (05/12/2026, « ↩ Annuler ») */
    (o.its || []).forEach(function (x) { STORES.forEach(function (st) { if (st.key === x.key && st.onChange) try { st.onChange(); } catch (e) {} }); }); if (o.lst || o.el) try { EPSD.refresh(); } catch (e) {}
    setTimeout(sync, 300); return true; }
  function trOpen() { var o = overlay('<div id="epstr"></div>'), box = o.querySelector("#epstr");
    function draw() { var L = trList();
      box.innerHTML = "<h3>🗑 Corbeille</h3><p class=\"m\">Ce que tu as effacé depuis " + TR_J + " jours. Restaurer le remet en place sur toutes les tablettes.</p>" +
        (L.length ? L.map(function (x, i) { var j = Math.floor((Date.now() - x.at) / 864e5); return '<div class="epsd-row"><b>' + esc(x.label || x.type) + "</b><span>" + esc(x.type) + (x.sub ? " · " + esc(x.sub) : "") + " · " + (j ? "il y a " + j + " j" : "aujourd'hui") + '</span><button type="button" data-tr="' + i + '" style="min-height:40px;padding:0 12px;border-radius:10px;border:1.5px solid #14171C;background:#fff;font-weight:800">↺ Restaurer</button></div>'; }).join("") : '<p class="m">La corbeille est vide.</p>') +
        '<div class="epsd-act"><button data-x>✕ Fermer</button></div>';
      box.querySelectorAll("[data-tr]").forEach(function (b) { b.onclick = function () { var x = L[+b.dataset.tr]; b.disabled = true; trRestore(x.id).then(function (ok) { if (!ok) alert("Impossible de restaurer : la classe de cet élève n'existe plus. Restaure d'abord la classe."); draw(); }); }; }); }
    draw(); try { EPSD.store({ key: KTR, pre: "tk|", onChange: function () { if (document.body.contains(box)) draw(); } }); } catch (e) {} return o; }
  /* ↩ Bandeau « Annuler » après une suppression (05/12/2026, proposition acceptée) : 8 s en bas de l'écran, au-dessus de tout.
     Toute suppression qui passe par EPSD.trash.keep() l'affiche d'office ; EPSD.undo(texte, fonction) pour les autres (listes des paramètres…). */
  function undoBar(t, fn) { try { var old = document.getElementById("eps-undo"); if (old) old.remove(); var d = document.createElement("div"); d.id = "eps-undo"; d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483600;display:flex;align-items:center;gap:14px;background:#14171C;color:#fff;border-radius:6px;padding:8px 8px 8px 16px;font:600 15px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:92vw";
      d.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(String(t).slice(0, 90)) + '</span><button type="button" style="height:40px;padding:0 16px;border:0;border-radius:4px;background:#F5C04A;color:#14171C;font:800 15px system-ui;cursor:pointer;flex:none">↩ Annuler</button>';
      d.querySelector("button").onclick = function () { d.remove(); Promise.resolve().then(fn).then(function (ok) { if (ok === false) alert("Impossible d'annuler : voir 🗑 Corbeille."); }); };
      document.body.appendChild(d); setTimeout(function () { if (d.parentNode) d.remove(); }, 8000); } catch (e) {} }
  EPSD.undo = undoBar;
  /* question au script commun (JSONP, clé du partage) : null si le partage n'est pas réglé ou sans réponse (05/12/2026, 📅 agenda Pronote) */
  EPSD.ask = function (params, ms) { var c = shCfg(); return c ? jsonp(c, params || {}, ms) : Promise.resolve(null); };
  EPSD.trash = { keep: trKeep, list: trList, restore: trRestore, open: trOpen };

  /* ================= Bouton « Accueil » (sauf sur la page d'accueil) =================
     Un appui : accueil de l'application en cours (window.epsAppHome() si l'application le fournit, sinon sa page de départ).
     Maintenir 2 secondes : menu général (/), avec un anneau qui se remplit.
     Toujours FIXE dans le bandeau du haut (30/11/2026, demande de l'enseignant : « il est toujours mobile ») : barre commune [data-eps-bar],
     sinon à côté de l'emplacement 🔄 [data-eps-upd-slot] du bandeau de la page (CO Course, outils, espace élève, quiz…) ; un bandeau dessiné
     après le chargement le récupère (redock). Sans aucun bandeau : coin bas gauche, sans glisser. */
  function homeHost() { var sl = epsSlot(); if (sl) return { el: sl, bar: 1 };
    var L = document.querySelectorAll("[data-eps-upd-slot]"); for (var i = 0; i < L.length; i++) if (L[i].parentElement && L[i].parentElement.getClientRects().length) return { el: L[i], light: L[i].getAttribute("data-eps-upd-slot") === "light" };
    return null; }
  function appRoot() { var p = location.pathname, pre = p.indexOf(BASE) === 0 ? BASE : "/", seg = p.slice(pre.length).split("/").filter(Boolean)[0]; return seg && !/\./.test(seg) ? pre + seg + "/" : BASE; }
  /* 08/12/2026 : window.epsAppHome appartient à l'appli ; le remplacer ici faisait recharger la page au lieu d'ouvrir son accueil */
  function appHome() {
    /* mode enseignant (30/11 et 01/12/2026, demande de l'enseignant) : un appui ramène TOUJOURS à 📅 Séquence de l'espace enseignant, dans
       toutes les applis (fenêtres communes de leçon refermées), jamais à l'onglet Classe ni à l'accueil du site ; mode élève : « Choisis ta classe » */
    try { if (window.EPST && EPST.cur && typeof EPST.cur.go === "function" && document.documentElement.classList.contains("epst-on")) {
      document.querySelectorAll(".lc-ov").forEach(function (o) { if (o.style.display !== "none") o.style.display = "none"; }); try { if (window.EPSLC && EPSLC.close) EPSLC.close(); } catch (e) {}
      EPST.cur.go("seq"); try { window.scrollTo(0, 0); } catch (e) {} return; } } catch (e) {}
    if (typeof window.epsAppHome === "function") { try { window.epsAppHome(); return; } catch (e) {} }
    location.href = appRoot();
  }
  function addHome() {
    var HOLD = 2000;
    var b = document.createElement("button");
    b.type = "button"; b.id = "eps-home";
    b.setAttribute("aria-label", "Accueil de l'application (maintenir 2 secondes : toutes les applications EPS)");
    /* 02/12/2026 : plus de bulle d'aide (« Maintenir… » s'affichait à l'appui long sur tablette) ; le geste reste */
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="position:relative"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>';
    var s = b.style, BG = "rgba(27,30,36,.78)", host = homeHost(), slot = host && host.el;
    var old = document.getElementById("eps-home-tip"); if (old) old.remove();
    if (slot) { /* bouton logé dans la barre du haut de l'appli (charte commune) ou dans le bandeau de la page */
      BG = "transparent"; b.className = host.bar ? "epsb" : "epsb eps-homei" + (host.light ? " lt" : "");
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg><span>Accueil</span>';
    } else {
    s.position = "fixed"; s.zIndex = "2147483000"; s.border = "0"; s.padding = "0"; s.cursor = "pointer";
    s.left = "calc(10px + env(safe-area-inset-left, 0px))"; s.bottom = "calc(10px + env(safe-area-inset-bottom, 0px))";
    s.width = "46px"; s.height = "46px"; s.borderRadius = "10px";
    s.display = "grid"; s.placeItems = "center";
    s.background = BG; s.color = "#fff";
    s.boxShadow = "0 2px 8px rgba(0,0,0,.25)";
    s.webkitTapHighlightColor = "transparent"; s.touchAction = "none"; s.userSelect = "none"; s.webkitUserSelect = "none"; s.webkitTouchCallout = "none";
    }
    var tip = document.createElement("div"); tip.id = "eps-home-tip";
    tip.textContent = "Maintiens pour toutes les applications…";
    var ts = tip.style; ts.position = "fixed"; ts.zIndex = "2147483001"; ts.background = "rgba(27,30,36,.92)"; ts.color = "#fff"; ts.font = "600 14px system-ui,sans-serif";
    ts.padding = "7px 12px"; ts.borderRadius = "10px"; ts.pointerEvents = "none"; ts.display = "none"; ts.whiteSpace = "nowrap";
    var pre = false;
    /* départ immédiat vers la page commune : écran « Toutes les applications… » tout de suite, sans attendre le chargement */
    function goHub() {
      var o = document.createElement("div");
      o.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#F4F1EA;display:grid;place-items:center;font:800 22px system-ui,sans-serif;color:#1B1E24";
      o.textContent = "Toutes les applications…"; document.body.appendChild(o);
      location.href = BASE;
    }
    var down = false, drag = false, fired = false, sx = 0, sy = 0, ox = 0, oy = 0, t0 = 0, raf = 0, pid = null;
    function ring(f) { s.background = f > 0 ? "conic-gradient(#ffc93c " + (f * 360) + "deg, " + BG + " 0)" : BG; }
    function showTip() { var r = b.getBoundingClientRect(); ts.left = Math.min(r.right + 8, innerWidth - 270) + "px"; ts.top = (r.top + 10) + "px"; ts.display = "block"; }
    function stop() { cancelAnimationFrame(raf); raf = 0; ring(0); ts.display = "none"; }
    function tick() {
      if (!down || drag) return;
      var f = Math.min(1, (performance.now() - t0) / HOLD);
      ring(f); if (f > 0.12) showTip();
      if (f > 0.4 && !pre) { pre = true; try { var l = document.createElement("link"); l.rel = "prefetch"; l.href = BASE; document.head.appendChild(l); } catch (x) {} }
      if (f >= 1) { fired = true; stop(); goHub(); return; }
      raf = requestAnimationFrame(tick);
    }
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    b.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      down = true; drag = false; fired = false; pid = e.pointerId;
      sx = e.clientX; sy = e.clientY; ox = e.clientX - b.offsetLeft; oy = e.clientY - b.offsetTop;
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      t0 = performance.now(); raf = requestAnimationFrame(tick);
    });
    b.addEventListener("pointermove", function (e) {
      if (!down) return;
      return; /* plus de déplacement du bouton (30/11/2026) */
      if (!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { drag = true; stop(); s.background = "rgba(217,72,31,.9)"; }
      if (!drag) return; e.preventDefault();
      var x = Math.max(4, Math.min(innerWidth - 50, e.clientX - ox)), y = Math.max(4, Math.min(innerHeight - 50, e.clientY - oy));
      s.left = x + "px"; s.top = y + "px"; s.bottom = "auto";
    });
    function end(e, cancel) {
      if (!down) return; down = false; stop();
      try { b.releasePointerCapture(pid); } catch (x) {}
      if (drag) { s.background = BG; try { localStorage.setItem("eps.homeBtn", JSON.stringify({ x: b.offsetLeft, y: b.offsetTop })); } catch (x) {} return; }
      if (!fired && !cancel) appHome();
    }
    b.addEventListener("pointerup", function (e) { end(e, false); });
    b.addEventListener("pointercancel", function (e) { end(e, true); });
    b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); appHome(); } });
    if (slot && !host.bar) slot.parentNode.insertBefore(b, slot); else (slot || document.body).appendChild(b); document.body.appendChild(tip);
  }
  /* ================= Bouton « Mise à jour » : récupère les nouveautés (données et application) sans quitter ================= */
  function addUpdate() {
    var b = document.createElement("button");
    b.type = "button"; b.id = "eps-upd"; b.title = "Tout mettre à jour : données des tablettes et appli (appui long : recharger l'appli)"; b.setAttribute("aria-label", "Mettre à jour");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.9-4M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4"/></svg>';
    var s = b.style, slot = epsSlot();
    /* 🔄 réservé à l'enseignant (masqué côté élève : html:not(.eps-teach)) : dans la barre du haut si elle est visible, sinon bouton rond en haut à droite (placeUpd) */
    try { var cs = document.createElement("style"); cs.textContent = "#eps-upd.eps-upd-n{margin-left:auto;align-self:center;flex:none;position:sticky;right:4px;z-index:3;background:#14171C!important}#eps-upd.eps-upd-l{background:#fff!important;color:#14171C!important;border:1.5px solid #E6E1D6!important}[data-eps-upd-slot]{display:inline-flex;align-items:center;gap:6px}[data-eps-upd-slot]:not([data-eps-upd-slot=light]) #eps-upd:not(.eps-upd-l){height:40px;min-width:40px;padding:0 10px;border-radius:10px;border:1.5px solid rgba(255,255,255,.28);background:transparent;color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}html:not(.eps-teach):not(.eps-tool) #eps-upd{display:none!important}html.eps-tous:not(.eps-teach) #eps-upd{display:none!important}@media print{#eps-upd{display:none!important}}"; document.head.appendChild(cs); } catch (e) {}
    /* outils réservés à l'enseignant (pas de mode élève) : 🔄 toujours affiché */
    if (/\/(edt|appel-as|co-eval|terrain|console|attestation|guide|tactique|boite|quiz|carnet|espace|referentiel|tournoi)\//.test(location.pathname)) document.documentElement.classList.add("eps-tool");
    /* pages ouvertes aux élèves (planche, boîte à outils, quiz, carnet) : jamais de 🔄 côté élève (demande de l'enseignant) */
    if (/\/(tactique|boite|quiz|carnet|tournoi)\//.test(location.pathname)) document.documentElement.classList.add("eps-tous");
    b.className = "epsb"; b.style.display = "none"; document.body.appendChild(b); setTimeout(function () { try { placeUpd(); } catch (e) {} }, 50);
    /* un appui = tout mettre à jour (syncMenu) ; appui long 1 s = rechargement forcé (dépannage) */
    var lpT = 0, lpDone = false;
    b.addEventListener("pointerdown", function () { lpDone = false; clearTimeout(lpT); lpT = setTimeout(function () { lpDone = true; try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {} b.epsForce(); }, 1000); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(lpT); }); });
    b.onclick = function () { if (lpDone) { lpDone = false; return; } syncMenu(); };
    b.epsForce = async function () {
      if (b.dataset.busy) return; b.dataset.busy = "1"; s.opacity = ".6";
      var tip = document.createElement("div");
      tip.textContent = "Mise à jour…";
      tip.style.cssText = "position:fixed;z-index:2147483002;left:50%;bottom:24px;transform:translateX(-50%);background:#1B1E24;color:#fff;padding:12px 20px;border-radius:999px;font:700 16px system-ui,sans-serif";
      document.body.appendChild(tip);
      var wait = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]); };
      try { if (typeof window.epsBeforeUpdate === "function") await wait(Promise.resolve(window.epsBeforeUpdate()), 8000); } catch (e) {}
      try { await wait(sync(), 6000); } catch (e) {}
      await forceUpd(wait);
    };
    (slot || document.body).appendChild(b);
  }
  /* 🔄 un seul bouton pour synchroniser et mettre à jour (29/11/2026, demande de l'enseignant : toutes les applis et la console) */
  /* 🔄 = une seule action, sans fenêtre de choix (29/11/2026, demande de l'enseignant : « simplifie » ; avant : fenêtre « Synchroniser maintenant »
     + « Mettre à jour l'application ») : 1) échange des données avec les autres tablettes (si le partage est réglé), 2) vérifie la version publiée ;
     nouvelle version → installée (epsForce : epsBeforeUpdate, caches, rechargement) ; sinon pas de rechargement, juste « ✓ Tout est à jour ».
     Appui long (1 s) = rechargement forcé de l'appli même sans nouvelle version (dépannage). Partage non réglé : dit dans le message, réglage
     dans ⚙ Réglages (bouton « Régler » du message). */
  var MAJ_BUSY = false;
  /* ⏳ détail de ce qui attend d'être envoyé (30/11/2026) : affiché par 🔄 quand il reste des envois après la synchro */
  var STLBL = { "eps.ref.v1": "Carnet de notes et compétences", "eps.avis.v1": "Avis et appréciations", "eps.param.v1": "Paramètres des applis", "eps.niv.v1": "Niveaux des élèves", "eps.grphist.v1": "Groupes", "eps.obs.v1": "Fiches d'observation", "eps.console.v1": "Console", "eps.ccfcfg.v1": "Réglages CCF" };
  function pendDetail() { var L = [], a = Object.keys(D.pend || {}).length, b = Object.keys(lld().pend || {}).length; if (a) L.push(["Dispenses et réglages communs", a]); if (b) L.push(["Listes d'élèves", b]);
    STORES.concat(autoStores(false)).forEach(function (st, i, A) { if (A.findIndex(function (x) { return x.key === st.key; }) !== i || PEND_HORS[st.key]) return; var n = Object.keys(stLd(st.key).pend || {}).length; if (!n) return;
      var m = /^eps\.(leceval|evmod|lecons?|eval)\.([a-z-]+)/.exec(st.key); L.push([STLBL[st.key] || (m ? ({ leceval: "Évaluations de leçon", evmod: "Modalités", lecon: "Leçons", lecons: "Leçons", eval: "Évaluations" }[m[1]] || m[1]) + " · " + m[2] : st.key), n]); });
    try { if (typeof window.epsSyncState === "function") { var A2 = window.epsSyncState() || {}; if (A2.on && A2.pend) L.push(["Appli ouverte (sa propre file)", A2.pend]); } } catch (e) {}
    return L; }
  function pendClear() { D.pend = {}; D.essais = {}; sv(D); var LL = lld(); LL.pend = {}; LL.essais = {}; lsv(LL); STORES.concat(autoStores(false)).forEach(function (st) { try { var V = stLd(st.key); if (Object.keys(V.pend || {}).length) { V.pend = {}; V.essais = {}; jsetS(st.key, V); } } catch (e) {} }); }
  function pendShow() { var L = pendDetail(); if (!L.length) return false;
    var o = overlay('<h3>⏳ En attente d\'envoi</h3><p class="m">La synchro est passée, mais ces données ne sont pas encore confirmées par le script commun. Elles restent enregistrées sur cette tablette.</p><ul style="margin:6px 0 10px;padding-left:20px">' + L.map(function (x) { return "<li><b>" + esc(x[0]) + "</b> : " + x[1] + "</li>"; }).join("") + '</ul><p class="m" style="font-size:.9em;color:#666">« Ne plus attendre » lève l\'attente : rien n\'est effacé sur cette tablette, mais ces modifications ne partiront plus vers les autres appareils (sauf si tu les refais).</p><div class="epsd-act"><button data-x>Fermer</button><button data-c>Ne plus attendre</button><button class="p" data-r>↻ Renvoyer</button></div>');
    o.querySelector("[data-x]").onclick = function () { o.remove(); };
    o.querySelector("[data-r]").onclick = function () { o.remove(); syncMenu(); };
    o.querySelector("[data-c]").onclick = function () { if (!confirm("Lever l'attente ? Les données restent sur cette tablette, sans partir vers les autres.")) return; pendClear(); o.remove(); try { syncBadge(); } catch (e) {} toastHub("✓ Plus rien en attente"); };
    return true; }
  /* 🔎 pourquoi l'échange a échoué : la raison connue (clé, script, réseau) puis un essai chronométré du script commun */
  async function syncDiag(cfg, lent) {
    var why = lent ? "L'échange a duré plus de 3 minutes." : lastErr === "clé" ? "Le script commun refuse la clé de cette tablette." : lastErr === "script à mettre à jour" ? "Le script commun n'a pas la bonne version." : lastErr === "réseau" ? "La connexion a été coupée pendant l'échange." : "Le script commun n'a pas répondu.";
    var o = overlay('<h3>⚠ Données non échangées</h3><p class="m">' + esc(why) + ' Rien n\'est perdu : tout reste sur cette tablette et partira au prochain échange réussi.</p><p class="m" data-d>🔎 Essai du script commun…</p><div class="epsd-act"><button data-x>Fermer</button><button class="p" data-r>🔄 Réessayer</button></div>');
    o.querySelector("[data-x]").onclick = function () { o.remove(); }; o.querySelector("[data-r]").onclick = function () { o.remove(); syncMenu(); };
    var d = o.querySelector("[data-d]"), t = Date.now(), r = null; try { r = await jsonp(cfg, { pull: 1, since: Date.now(), pre: "disp|" }, 30000); } catch (e) {} var s = Math.round((Date.now() - t) / 100) / 10;
    var txt = navigator.onLine === false ? "📴 Cette tablette est hors ligne : vérifie le Wi-Fi." :
      !r ? "❌ Pas de réponse du script en 30 s. Causes possibles : Wi-Fi du lycée qui filtre Google (script.google.com), script supprimé ou déploiement dont l'accès n'est plus « Tout le monde ». Essaie avec le partage de connexion de ton téléphone : si ça marche, c'est le réseau du lycée." :
      !r.keyOk ? "🔑 Le script répond (" + s + " s) mais refuse la clé : refais « ⚙ Réglages → Partage entre tablettes » avec le lien de réglage." :
      !r.sync ? "🧩 Le script répond (" + s + " s) mais n'est pas à jour : dans Apps Script, Déployer → Gérer les déploiements → ✏️ → Nouvelle version." :
      "✅ Le script répond maintenant (" + s + " s)" + (s > 8 ? ", lentement (démarrage du script Google)" : "") + " : touche « Réessayer ».";
    if (d) d.textContent = txt; }
  async function syncMenu() { if (MAJ_BUSY) return; MAJ_BUSY = true; var ub = document.getElementById("eps-upd"); if (ub) ub.style.opacity = ".6";
    var wait = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r("délai"); }, ms); })]); };
    var tip = document.createElement("div"); tip.textContent = "🔄 Mise à jour…"; tip.setAttribute("role", "status");
    tip.style.cssText = "position:fixed;z-index:2147483002;left:50%;bottom:24px;transform:translateX(-50%);background:#1B1E24;color:#fff;padding:12px 20px;border-radius:6px;font:700 16px system-ui,sans-serif";
    document.body.appendChild(tip);
    var fin = function () { MAJ_BUSY = false; tip.remove(); if (ub) ub.style.opacity = ""; try { syncBadge(); } catch (e) {} };
    try {
      var cfg = shCfg() && !window.EPS_SIM, dOk = null;
      /* 02/12/2026 (capture de l'enseignant : « ⚠ Données non échangées (connexion ?) » alors que l'appli était à jour) : l'attente était de 8 s, or le
         script Google met souvent 5 à 15 s à répondre au premier appel (démarrage) et l'échange en enchaîne plusieurs : un échange lent passait pour
         une panne. Plus de limite courte : après 8 s, « répond lentement, l'échange continue », résultat à la fin (3 min au plus), puis, en cas d'échec, une fenêtre qui dit la vraie raison (syncDiag). */
      if (cfg) { var t0 = Date.now(), pS = Promise.resolve(sync()), r = await wait(pS, 8000);
        /* 17/12/2026 (demande de l'enseignant : message trop fréquent) : plus de texte quand Google est lent ; le bandeau se retire, 🔄 reste
           grisé jusqu'à la fin (tout est déjà enregistré sur la tablette) ; un message seulement à la fin, ou une vraie panne (syncDiag) */
        if (r === "délai") { tip.style.display = "none"; try { r = await wait(pS, 170000); } catch (e) { r = "erreur"; } tip.style.display = ""; }
        dOk = r !== "délai" && r !== "erreur"; if (dOk && lastErr && (!lastOk || lastOk < t0)) dOk = false; if (!dOk) { fin(); syncDiag(cfg, r === "délai"); return; } }
      /* 04/12/2026 : la synchro propre de l'appli ouverte (Volley, Badminton, Relais, Escalade : syCycle ; Danse, Cross-training : synchroniser ;
         Step, Quiz… : epsSyncNow) est attendue, plus seulement demandée : « ✓ Tout est à jour » ne s'affiche qu'une fois ses données échangées */
      try { var AS = typeof window.syCycle === "function" ? function () { return window.syCycle(); } : typeof window.synchroniser === "function" ? function () { return window.synchroniser(true); } : typeof window.epsSyncNow === "function" ? function () { return window.epsSyncNow(); } : null;
        if (AS && !window.EPS_SIM) { tip.textContent = "🔄 Mise à jour des données de l'appli…"; await wait(Promise.resolve(AS()), 25000); } } catch (e) {}
      try { await wait(verCheck(), 5000); } catch (e) {}
      var mine = mineV();
      if (navigator.onLine !== false && UPD.net && (!mine || mine < UPD.net)) { tip.remove(); MAJ_BUSY = false; if (ub && ub.epsForce) return ub.epsForce(); }
      var app = navigator.onLine === false ? "hors ligne" : UPD.net ? "appli à jour" : "version non vérifiée";
      var msg = window.EPS_SIM ? "🧪 Simulation : partage coupé · " + app : !cfg ? "✓ " + app.charAt(0).toUpperCase() + app.slice(1) + " · partage entre tablettes non réglé" : dOk ? "✓ Tout est à jour (données des tablettes et appli)" : "⚠ Données non échangées (connexion ?) · " + app;
      fin(); if (cfg && dOk && nPend() && pendShow()) return; toastHub(msg);
      if (!cfg && !window.EPS_SIM && isTeacher()) { var o = overlay('<p class="m" style="margin:0 0 10px">Le partage entre tablettes n\'est pas réglé : chaque tablette garde ses données.</p><div class="epsd-act"><button data-x>Plus tard</button><button class="p" data-c>⚙ Régler le partage</button></div>'); var bc = o.querySelector("[data-c]"); if (bc) bc.onclick = function () { o.remove(); try { shareSettings(); } catch (e) {} }; }
    } catch (e) { fin(); toastHub("⚠ Mise à jour impossible pour l'instant."); } }
  /* 🔄 toujours dans un bandeau : emplacement réservé visible ([data-eps-upd-slot] : écran « Choisis ta classe », pages sans barre commune,
     valeur "light" pour un bandeau clair), sinon la barre commune [data-eps-bar] ; si aucun bandeau n'est visible (écran plein recouvrant), masqué. */
  function visibleFree(el) { if (!el || !el.getClientRects().length) return false; var r = el.getBoundingClientRect(); if (!r.width && !r.height) { var p = el.parentElement; if (!p) return false; r = p.getBoundingClientRect(); }
    var y = r.top + Math.max(4, r.height / 2), x = Math.max(r.left + 4, Math.min(r.right - 4, r.left + r.width / 2)); if (y < 0 || y > innerHeight) return false; var t = document.elementFromPoint(x, y); return !!t && (el.contains(t) || t.contains(el) || (el.parentElement && el.parentElement.contains(t) && !t.closest(".epse,.lc-ov,.epsd-win,.lc-modal,.epsd-ov,.epspn,.lc-st"))); }
  /* 🟢 / 🔴 la tablette est-elle à jour ? version installée (cache « eps-core-vN » du service worker) comparée à celle publiée (/sw.js relu sans cache) ;
     pastille sur le bouton 🔄 : verte = à jour, rouge = nouvelle version publiée → toucher 🔄. Vérifié au chargement puis toutes les 5 min. */
  var UPD = { loc: 0, net: 0, at: 0, boot: 0 };
  /* 04/12/2026 (remarque de l'enseignant : « depuis une appli d'activité, 🔄 ne met souvent pas tout à jour ») : la version qui a servi la page
     était lue au service worker (UPD.page) ou, à défaut, dans les caches de la tablette (UPD.loc). Or Escalade, Acrosport, OrienRun… ont leur propre
     service worker, qui ne répond pas : UPD.loc donnait la version que la racine avait déjà téléchargée en arrière-plan → « ✓ Tout est à jour » alors
     que la page affichée était l'ancienne, et rien n'était rechargé. Désormais : version publiée relue dès l'ouverture de la page (UPD.boot, la page
     venant d'être lue sur le réseau), puis service worker, puis caches. */
  function mineV() { return UPD.boot || UPD.page || UPD.loc; }
  if (navigator.onLine !== false && location.protocol !== "file:") try { fetch("/sw.js?v=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) { var m = /eps-core-v(\d+)/.exec(t); if (m && !UPD.boot) UPD.boot = +m[1]; }).catch(function () {}); } catch (e) {}
  async function verCheck() {
    /* version qui a servi CETTE page : demandée une fois au service worker qui la contrôle (une version téléchargée en arrière-plan ne compte qu'après rechargement) */
    if (!UPD.page && navigator.serviceWorker && navigator.serviceWorker.controller) { try { UPD.page = await new Promise(function (res) { var t = setTimeout(function () { res(0); }, 2500);
      navigator.serviceWorker.addEventListener("message", function h(ev) { if (ev.data && ev.data.epsVer) { clearTimeout(t); navigator.serviceWorker.removeEventListener("message", h); var vs = String(ev.data.epsVer); UPD.pk = (vs.match(/^([a-z-]+)-v\d+$/) || [])[1] || ""; res(+vs.replace(/\D/g, "") || 0); } });
      navigator.serviceWorker.controller.postMessage("eps-ver"); }); } catch (e) {} }
    try { var ks = await caches.keys(); UPD.loc = Math.max.apply(null, [0].concat(ks.filter(function (x) { return /^eps-core-v\d+$/.test(x); }).map(function (x) { return +x.slice(10); }))); } catch (e) {}
    if (!UPD.loc && navigator.serviceWorker && location.protocol !== "file:") { try { await navigator.serviceWorker.register("/sw.js"); } catch (e) {} }
    try { var t = await (await fetch("/sw.js?v=" + Date.now(), { cache: "no-store" })).text(), m = /eps-core-v(\d+)/.exec(t); if (m) UPD.net = +m[1]; } catch (e) {}
    /* 07/12/2026 : une appli avec sa propre copie hors ligne (Escalade : escalade-core-vN) se compare à SA version publiée, pas à celle de l'accueil
       (avant : 🔄 vert alors que la page de l'appli était ancienne) */
    if (UPD.pk && UPD.pk !== "eps-core") { try { var t2 = await (await fetch("sw.js?v=" + Date.now(), { cache: "no-store" })).text(), m2 = new RegExp(UPD.pk + "-v(\\d+)").exec(t2); UPD.anet = m2 ? +m2[1] : 0; } catch (e) {} }
    UPD.at = Date.now(); updDot(); }
  /* 🔄 plus de pastille : c'est la couleur du bouton qui parle (demande du 28/11/2026) : vert un peu sombre = à jour, rouge = nouvelle version / problème, inchangé = non vérifié */
  function updDot() { var b = document.getElementById("eps-upd"); if (!b) return; var d = b.querySelector(".eps-dot"); if (d) d.remove();
    var own = UPD.pk && UPD.pk !== "eps-core", mine = own ? UPD.page : mineV(), ref = own ? UPD.anet : UPD.net, st = !ref || !mine ? "?" : mine >= ref ? "ok" : "old", sy = SYNC_ST || { lvl: "off" };
    /* 🔄 = LE bouton de synchronisation et de mise à jour (29/11/2026) : rouge = nouvelle version ou problème de partage, orange = envois en attente,
       vert sombre = tout est à jour ; un appui ouvre le petit menu (synchroniser, mettre à jour, réglages du partage) */
    var lv = st === "old" || sy.lvl === "err" ? "old" : sy.lvl === "pend" ? "pend" : st === "ok" && (sy.lvl === "ok" || sy.lvl === "off") ? "ok" : "";
    b.classList.toggle("eps-upd-ok", lv === "ok"); b.classList.toggle("eps-upd-old", lv === "old"); b.classList.toggle("eps-upd-pend", lv === "pend");
    var t = (st === "ok" ? "Application à jour (version " + mine + ")" : st === "old" ? "Nouvelle version publiée (" + ref + ") : elle s'installe seule quand la tablette est au repos" : "Version non vérifiée (hors ligne ?)") + " · Partage : " + (sy.t || "non réglé") + " · toucher pour synchroniser ou mettre à jour";
    stTi(b, t); stA(b, "aria-label", t); }
  try { var bk = document.createElement("style"); bk.textContent = "@keyframes epsblink{50%{opacity:.25}}#eps-upd.eps-upd-ok{background:#1E6B3F!important;border-color:#1E6B3F!important;color:#fff!important}#eps-upd.eps-upd-old{background:#C62828!important;border-color:#C62828!important;color:#fff!important}#eps-upd.eps-upd-pend{background:#B7791F!important;border-color:#B7791F!important;color:#fff!important}#eps-sync,#syncIc,#sydot{display:none!important}" +
    /* 04/12/2026 (Appel AS, EDT : 🔄 « arrondi sur les côtés », icône décalée, case blanche) : dans un bandeau clair, même forme que ⌂ et couleur d'état */
    "[data-eps-upd-slot=light] #eps-upd.eps-upd-l{-webkit-appearance:none;appearance:none;box-sizing:border-box;height:40px!important;min-width:42px!important;padding:0 10px!important;margin:0!important;border-radius:4px!important;border:1.5px solid #C9C4B8!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;line-height:1!important;font:700 14px system-ui,sans-serif;cursor:pointer;vertical-align:middle}[data-eps-upd-slot=light] #eps-upd.eps-upd-l svg{width:20px;height:20px;flex:none;display:block}[data-eps-upd-slot=light] #eps-upd.eps-upd-l.eps-upd-ok{background:#1E6B3F!important;border-color:#1E6B3F!important;color:#fff!important}[data-eps-upd-slot=light] #eps-upd.eps-upd-l.eps-upd-old{background:#C62828!important;border-color:#C62828!important;color:#fff!important}[data-eps-upd-slot=light] #eps-upd.eps-upd-l.eps-upd-pend{background:#B7791F!important;border-color:#B7791F!important;color:#fff!important}"; document.head.appendChild(bk); } catch (e) {}
  /* ⬇ mise à jour forcée (bouton 🔄, enseignant) : données envoyées, service workers relancés, et si une version plus récente est publiée
     et la tablette en ligne, tous les caches de fichiers vidés (les données des élèves sont ailleurs : rien n'est perdu) puis rechargement */
  async function forceUpd(wait) {
    wait = wait || function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]); };
    try { await wait(sync(), 6000); } catch (e) {}
    try { if (navigator.serviceWorker) { var regs = await navigator.serviceWorker.getRegistrations(); await wait(Promise.all(regs.map(function (r) { return r.update().catch(function () {}); })), 4000); } } catch (e) {}
    try { await wait(verCheck(), 4000); var mine = mineV(), cib = Math.max(UPD.net || 0, MAJ_CIBLE || 0); if (navigator.onLine !== false && ((cib && (!mine || mine < cib)) || (UPD.pk && UPD.pk !== "eps-core" && UPD.anet && UPD.page < UPD.anet))) { var ks = await caches.keys(); await Promise.all(ks.map(function (k) { return caches.delete(k); })); } } catch (e) {}
    /* 04/12/2026 : la page et ses fichiers communs relus sur le serveur (et non dans le cache du navigateur, gardé 10 min par GitHub Pages),
       service worker prévenu (« eps-fresh » : 1 min sans copie rapide) : après rechargement, tout est la version publiée */
    if (navigator.onLine !== false) try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage("eps-fresh");
      var U = [location.pathname, "/sw.js"].concat(Array.prototype.map.call(document.querySelectorAll("script[src]"), function (x) { return x.src; }).filter(function (u) { return u.indexOf(location.origin) === 0; }));
      await wait(Promise.all(U.map(function (u) { return fetch(u, { cache: "reload" }).catch(function () {}); })), 8000); } catch (e) {}
    location.reload();
  }
  window.epsForceUpdate = function () { return forceUpd(); };
  var MAJ_CIBLE = 0; /* version demandée à distance par l'enseignant (⬇ Mettre à jour les tablettes) */
  /* 🔄 automatique (élèves ET enseignant) : une nouvelle version publiée s'installe seule, sans rien interrompre :
     au retour sur la tablette après au moins 1 min en veille / sur une autre appli, ou après 2 min sans toucher l'écran ;
     jamais pendant une saisie ni avec une fenêtre ouverte (fiche, évaluation, leçon en cours…) */
  var hidAt = 0, lastAct = Date.now(), autoBusy = false;
  ["pointerdown", "keydown", "input"].forEach(function (ev) { document.addEventListener(ev, function () { lastAct = Date.now(); }, true); });
  /* 📡 leçon lancée sur cette tablette (29/11/2026, demande de l'enseignant : « les mises à jour en fin de leçon, sauf si je demande ») :
     aucune mise à jour automatique tant qu'une leçon est lancée dans une appli (eps.live.<appli>.v1, on = 1, lancée depuis moins de 3 h) ;
     dès qu'elle est terminée, la mise à jour en attente s'installe. Le 🔄 de l'enseignant (forceUpd) reste possible à tout moment. */
  function leconEnCours() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!/^eps\.live\..+\.v1$/.test(k)) continue; var V = jget(k, null), I = V && V.items || {};
        for (var id in I) { var v = I[id]; if (v && !v.del && v.on && (!v.st || Date.now() - v.st < 3 * 3600e3)) return true; } } } catch (e) {} return false; }
  var finLec = false; setInterval(function () { var on = leconEnCours(); if (finLec && !on) setTimeout(function () { autoUpd("fin"); }, 20000); finLec = on; }, 60000);
  /* 🔆 Écran toujours allumé (29/11/2026, demande de l'enseignant) : dans les applis d'activité et les outils de terrain, l'écran
     ne se met pas en veille tant qu'une leçon est lancée, ou pendant « ecran_allume_min » minutes après le dernier appui (20 ;
     0 = jamais). Wake Lock du navigateur, repris au retour sur la page ; rien sur l'accueil ni dans la 👁 vue élève. */
  (function () {
    var WL = null, last = Date.now(), DIRS = /^(escalade|relais|volley|badminton|danse|acrosport|orientation|course-orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step|ccf|co-eval|terrain|tournoi|boite|tactique)$/;
    if (!("wakeLock" in navigator) || window.EPS_VUE_ELEVE || window.top !== window || !DIRS.test(appDir())) return;
    ["pointerdown", "keydown"].forEach(function (e) { document.addEventListener(e, function () { last = Date.now(); if (!WL) wl(); }, { capture: true, passive: true }); });
    function want() { var mn = +pCommun({ id: "ecran_allume_min", sec: "Tablettes", label: "Écran toujours allumé : minutes après le dernier appui (0 = jamais ; toujours allumé pendant une leçon lancée)", type: "number", def: 20 });
      if (!(mn > 0)) return false; return document.visibilityState === "visible" && (leconEnCours() || Date.now() - last < mn * 6e4); }
    function wl() { if (!want()) { if (WL) { try { WL.release(); } catch (e) {} WL = null; } return; } if (WL) return;
      navigator.wakeLock.request("screen").then(function (x) { WL = x; x.addEventListener("release", function () { WL = null; }); }, function () {}); }
    document.addEventListener("visibilitychange", wl); setInterval(wl, 30000); setTimeout(wl, 1500);
    window.EPSWL = { on: function () { return !!WL; } };
  })();
  /* ⏰ Rappel de fin de cours, tablette de l'enseignant seulement (29/11/2026) : d'après l'emploi du temps (EPSD.edtSlots, cours en cours),
     « rappel_fin_min » minutes avant la fin (5 ; 0 = jamais) : bandeau + son « fin », une seule fois par cours (eps.finrap). */
  (function () {
    if (window.EPS_VUE_ELEVE || window.top !== window) return;
    function tick() { try { if (!(isTeacher() || hubTeach())) return; var mn = +pCommun({ id: "rappel_fin_min", sec: "Leçon en cours", label: "Rappel de fin de cours sur ta tablette : minutes avant la fin (0 = jamais)", type: "number", def: 5 });
        if (!(mn > 0)) return; var now = Date.now(), L = (edtSlots(null, null, now, 4) || []).map(function (x) { var d = new Date(x.at), hs = d.getHours() + d.getMinutes() / 60, e = new Date(x.end), he = e.getHours() + e.getMinutes() / 60; return { at: x.at, end: rapFin(d, hs, he), cls: x.cls, act: x.act }; }), c = L.filter(function (x) { return x.at <= now && x.end > now; })[0]; /* 14/12/2026 : fin = sonnerie du lycée (12 h 03), comme le tableau et le téléphone, pas 13 h de la grille */
        if (!c || c.end - now > mn * 6e4) return; var k = "eps.finrap"; if (localStorage.getItem(k) === String(c.at)) return; localStorage.setItem(k, String(c.at));
        var hh = new Date(c.end).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), el = document.createElement("div"); el.id = "eps-finrap";
        el.style.cssText = "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483260;background:#14171C;color:#fff;border-left:6px solid #F0A030;border-radius:6px;padding:12px 14px;display:flex;gap:12px;align-items:center;font:700 16px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);max-width:92vw";
        el.innerHTML = "<span>⏰ Fin du cours à " + esc(hh) + (c.cls ? " (" + esc(c.cls) + ")" : "") + " : bilan et rangement.</span><button type=\"button\" style=\"min-height:44px;padding:0 16px;border-radius:4px;border:0;background:#F0A030;color:#14171C;font:800 15px system-ui;cursor:pointer\">OK</button>";
        el.querySelector("button").onclick = function () { el.remove(); }; var o = document.getElementById("eps-finrap"); if (o) o.remove(); document.body.appendChild(el); bip("fin"); } catch (e) {} }
    setInterval(tick, 30000); setTimeout(tick, 4000);
  })();
  /* 30/11/2026 (CO Course : « au bout de quelques minutes, un rafraîchissement, je perds ce que j'ai écrit ») : dans la console, l'appli est
     dans un cadre ; la console ne voyait ni les appuis ni les fenêtres ouvertes dedans → « inactive » 10 min → mise à jour = rechargement.
     Activité et saisie des cadres (même site) comptées ; fenêtres « .modal » (CO Course…) comptées aussi. */
  var BUSY_SEL = ".lc-ov,.lc-modal,.epse-ov,.epst-vue,#lc-cl,#lc-ctl,[role=dialog],.modal";
  function busyDoc(d) { var a = d.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "button") return true; if (a && a.isContentEditable) return true;
    var w = d.defaultView || window; return Array.prototype.some.call(d.querySelectorAll(BUSY_SEL), function (e) { return e.getClientRects().length && w.getComputedStyle(e).display !== "none" && w.getComputedStyle(e).visibility !== "hidden"; }); }
  function frames() { var L = []; Array.prototype.forEach.call(document.querySelectorAll("iframe"), function (f) { try { var d = f.contentDocument; if (d && f.getClientRects().length && f.offsetWidth > 50) L.push(d); } catch (e) {} }); return L; }
  setInterval(function () { frames().forEach(function (d) { if (d.__epsAct) return; d.__epsAct = 1; ["pointerdown", "keydown", "input"].forEach(function (ev) { d.addEventListener(ev, function () { lastAct = Date.now(); }, true); }); }); }, 5000);
  function busyNow() { if (leconEnCours()) return true; if (busyDoc(document)) return true;
    return frames().some(function (d) { try { return busyDoc(d); } catch (e) { return false; } }); }
  window.epsBusyNow = busyNow; window.epsIdleMs = function () { return Date.now() - lastAct; };
  /* mise à jour automatique (29/11/2026 : l'enseignant voyait des rechargements intempestifs) : seulement en fin de leçon, ou après
     « maj_auto_min » minutes sans aucun appui (10 ; 0 = jamais automatique, 🔄 rouge à toucher soi-même), ou au retour sur l'appli
     après 30 minutes en arrière-plan ; jamais pendant une saisie, une leçon lancée ou une fenêtre ouverte (busyNow). */
  function majMin() { var v = +pCommun({ id: "maj_auto_min", sec: "Tablettes", label: "Mise à jour automatique après … minutes sans appui (0 = jamais : toucher 🔄)", type: "number", def: 10 }); return isFinite(v) && v >= 0 ? v : 10; }
  function autoUpd(why) { if (autoBusy || location.protocol === "file:" || window.top !== window) return; var mn = majMin(); if (!mn && why !== "fin") return;
    verCheck().then(function () { var mine = mineV();
    if (!(UPD.net && mine && mine < UPD.net) || busyNow()) return; if (why === "idle" && Date.now() - lastAct < mn * 60000) return;
    if (document.querySelector(".epsd-ov,.epsd-win:not([hidden]),.lc-ov,#eps-sig,#eps-look,#eps-plan")) return; autoBusy = true; forceUpd(); }); }
  document.addEventListener("visibilitychange", function () { if (document.hidden) { hidAt = Date.now(); return; } if (hidAt && Date.now() - hidAt >= 2 * 60000) { hidAt = 0; autoUpd("retour"); } /* 04/12/2026 : 2 min (avant 30) : en revenant sur l'appli, la nouvelle version est déjà là */ else hidAt = 0; });
  /* 07/12/2026 (« je ne vois pas les icônes ») : sur l'accueil, la nouvelle version s'installait en silence pendant que la page affichait encore l'ancienne copie (🔄 déjà vert) :
     dès qu'elle est installée, l'accueil se recharge une fois (jamais pendant une saisie, une fenêtre ouverte ou une leçon) */
  try { if (HUB && window.top === window && navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener("controllerchange", function () { var k = "eps.hubmaj", l = +(sessionStorage.getItem(k) || 0); if (autoBusy || window.EPS_SRC === "net" || Date.now() - l < 60000) return;
    if (busyDoc(document) || document.querySelector(".epsd-ov,.epsd-win:not([hidden]),.lc-ov,#eps-sig")) return; sessionStorage.setItem(k, String(Date.now())); location.reload(); }); } catch (e) {}
  setTimeout(verCheck, 2500); setInterval(function () { verCheck().then(function () { autoUpd("idle"); }); }, 5 * 60000); window.addEventListener("online", function () { setTimeout(verCheck, 2000); });
  /* 30/11/2026 : on garde la couleur d'état (eps-upd-ok / -old / -pend) en changeant la place du 🔄 : avant, la classe était remise à zéro
     toutes les 800 ms puis recolorée par updDot → le bouton clignotait */
  function updCls(b, base) { var st = (b.className.match(/\beps-upd-(ok|old|pend)\b/g) || []).join(" "), c = base + (st ? " " + st : ""); if (b.className !== c) b.className = c; }
  addEventListener("eps-bar", function () { try { placeUpd(); } catch (e) {} barNow(); });
  /* 30/11/2026 (tablette en portrait, « la page saute ») : quand la barre de l'appli sort de l'écran, 🔄 🎙 ✋ passent dans les onglets ;
     une barre qui défile avec la page (Escalade…) rapetissait alors de 48 px et tout le contenu remontait, puis redescendait au retour.
     Sa hauteur est figée tant que ces boutons sont ailleurs, libérée quand ils sont revenus (même hauteur : rien ne bouge). */
  var HDL = null;
  try { var hdc = document.createElement("style"); hdc.textContent = ".epst-nav>#eps-upd,.epst-nav>#eps-callb,.epst-nav>#eob-btn,.epst-nav>#eps-finib{height:36px!important;min-height:0!important;max-height:36px!important;padding-top:0!important;padding-bottom:0!important;align-self:center!important}"; document.head.appendChild(hdc); } catch (e) {}
  function hdLock() { var sl = epsSlot(), hd = sl ? (sl.closest("header") || sl.parentElement) : HDL && HDL.isConnected ? HDL : null;
    if (!hd || hd === document.body || hd === document.documentElement) return; if (hd !== HDL) { if (HDL && HDL.isConnected) HDL.style.minHeight = ""; HDL = hd; hd._w = 0; }
    if (hd._w !== innerWidth) { hd._w = innerWidth; hd._mx = 0; hd.style.minHeight = ""; }
    var nv = document.querySelector(".epst-nav"), out = nv && nv.querySelector("#eps-upd,#eob-btn,#eps-callb"), r = sl ? sl.getBoundingClientRect() : null, vis = r && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight;
    if (!out && vis) { if (hd.style.minHeight) hd.style.minHeight = ""; var cs = getComputedStyle(hd); hd._mx = cs.boxSizing === "border-box" ? hd.offsetHeight : Math.round(hd.getBoundingClientRect().height - [cs.paddingTop, cs.paddingBottom, cs.borderTopWidth, cs.borderBottomWidth].reduce(function (a, v) { return a + (parseFloat(v) || 0); }, 0)); }
    else if (hd._mx && hd.style.minHeight !== hd._mx + "px") hd.style.minHeight = hd._mx + "px"; }
  barReg(hdLock); setInterval(function () { try { hdLock(); } catch (e) {} }, 800);
  addEventListener("scroll", function () { try { hdLock(); } catch (e) {} }, { passive: true, capture: true }); addEventListener("resize", function () { try { hdLock(); } catch (e) {} });
  /* 30/11/2026 (demande de l'enseignant : en descendant, 🎙 apparaissait dans les onglets puis se recalait dans la barre en remontant, avec
     un rechargement à chaque fois) : quand l'espace enseignant a sa barre d'onglets (collée en haut, toujours visible), 🔄 🎙 ✋ ✅ y restent
     EN PERMANENCE ; ils ne bougent plus au défilement. Sans barre d'onglets (mode élève…), règle d'avant : barre de l'appli. */
  function navHost() { var n = document.querySelector("html.epst-on .epst-nav"); if (!n || !n.getClientRects().length) return null; var cs = getComputedStyle(n); return cs.display === "none" || cs.visibility === "hidden" ? null : n; }
  window.epsNavHost = navHost;
  /* 📌 02/12/2026 (remarque de l'enseignant : « le cadenas n'apparaît pas ou apparaît sur le côté et il faut bouger ; le bouton Accueil n'est pas
     toujours visible ») : en mode enseignant, 🔄 · ⌂ Accueil · 🔓 Quitter sont réunis au bout de la barre des onglets, dans un bloc épinglé à
     droite (position sticky) : toujours à l'écran, même quand les onglets débordent ou que la barre de l'appli se cache en descendant.
     Ils ne sont plus dans la barre de l'appli (pas de double). Mode élève : inchangé. */
  /* 02/12/2026 (demande de l'enseignant) : en mode enseignant, 🔄 ⌂ 🔓 se placent À CÔTÉ DU NOM de l'activité, dans la barre du titre, à la place
     du sous-titre (« CA3 · Figures et pyramides » : inutile en mode enseignant, masqué) ; quand cette barre sort de l'écran en descendant,
     ils passent au bout de la barre des onglets (toujours visible), puis reviennent. Titre = texte le plus grand de l'en-tête (hors boutons). */
  var SUBC = [], TGRO = null;
  function titleSpot() { var sl = epsSlot(), hd = sl && (sl.closest("header") || sl.parentElement); if (!hd || hd === document.body) return null;
    var r = hd.getBoundingClientRect(); if (!r.height || getComputedStyle(hd).visibility === "hidden") return null;
    /* sans va-et-vient (déplacer le bloc change la hauteur des barres et faisait sauter la page) : il quitte la barre du titre seulement quand
       il sort lui-même de l'écran, et n'y revient qu'en haut de page */
    var ne = document.getElementById("eps-navend"), inT = ne && ne.classList.contains("eps-nt") && hd.contains(ne);
    if (inT) { if (ne.getBoundingClientRect().top < 0) return null; } else if ((window.scrollY || 0) > 2 || r.top < -1) return null;
    var ok = function (x) { return !x.closest("[data-eps-bar],#eps-navend,button,select,nav,a,label,input") && x.getClientRects().length; }, T = null, fs = 0;
    Array.prototype.forEach.call(hd.querySelectorAll("*"), function (x) { if (!ok(x)) return; var own = Array.prototype.some.call(x.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); }); if (!own) return; var f = parseFloat(getComputedStyle(x).fontSize) || 0; if (f > fs + .5) { fs = f; T = x; } });
    if (!T) return null; var B = T;
    while (B.parentElement && B.parentElement !== hd) { var p = B.parentElement, cs = getComputedStyle(p); if (/flex/.test(cs.display) && !/^column/.test(cs.flexDirection) && p.querySelector("[data-eps-bar],button,select")) break; B = p; }
    var S = [], small = function (x) { return x.children.length === 0 && x.textContent.trim() && (x.classList.contains("eps-subt") ? !x.closest("[data-eps-bar],#eps-navend,button,select,nav,a,label,input") : ok(x)) && (parseFloat(getComputedStyle(x).fontSize) || 0) < fs * .85; };
    Array.prototype.forEach.call(B.querySelectorAll("*"), function (x) { if (small(x)) S.push(x); }); var nx = B.nextElementSibling; if (nx && nx.id === "eps-navend") nx = nx.nextElementSibling; if (nx && small(nx)) S.push(nx);
    return { B: B, S: S }; }
  function subHide(L) { SUBC.forEach(function (x) { if (L.indexOf(x) < 0) x.classList.remove("eps-subt"); }); L.forEach(function (x) { x.classList.add("eps-subt"); }); SUBC = L; }
  function navEnd(NV) { NV = NV || navHost(); if (!NV) return null; var e = document.getElementById("eps-navend");
    if (!e) { e = document.createElement("span"); e.id = "eps-navend"; }
    var T = null; try { T = !HUB && !window.EPS_VUE_ELEVE ? titleSpot() : null; } catch (x) {}
    if (T) { if (e.parentNode !== T.B.parentNode || e.previousElementSibling !== T.B) T.B.parentNode.insertBefore(e, T.B.nextSibling); e.classList.add("eps-nt"); subHide(T.S);
      /* titre qui s'étire (Volley, Badminton, CCF) : il prend sa largeur naturelle, le bloc vient juste après le nom */
      if (TGRO && TGRO !== T.B) { TGRO.style.flex = TGRO.style.minWidth = ""; TGRO = null; } if (!TGRO && parseFloat(getComputedStyle(T.B).flexGrow) > 0) { T.B.style.flex = "none"; T.B.style.minWidth = "0"; TGRO = T.B; } return e; }
    if (TGRO) { TGRO.style.flex = TGRO.style.minWidth = ""; TGRO = null; } e.classList.remove("eps-nt"); subHide([]);
    if (e.parentNode !== NV || NV.lastElementChild !== e) NV.appendChild(e); return e; }
  function navPin() { var NV = navHost(), q = document.getElementById("eps-quitb"), h = document.getElementById("eps-home"), e = document.getElementById("eps-navend");
    if (NV && !HUB && !window.EPS_VUE_ELEVE) { e = navEnd(NV); var nar = innerWidth < 1100;
      if (h && h.parentNode !== e) e.appendChild(h); if (h) { var ht = nar ? "⌂" : "⌂ Accueil"; if (h.getAttribute("data-nt") !== ht) { h.setAttribute("data-nt", ht); h.title = "Accueil : 📅 Séquence"; } h.classList.add("eps-navb"); }
      if (q && q.style.display !== "none") { if (q.parentNode !== e || e.lastElementChild !== q) e.appendChild(q); q.classList.add("eps-navb"); var qt = nar ? "🔓" : "🔓 Quitter"; if (q.textContent !== qt) q.textContent = qt; }
      return; }
    if (e && e.parentNode) { /* plus de barre d'onglets : retour dans la barre de l'appli */
      if (h && h.parentNode === e) { h.classList.remove("eps-navb"); var hh = homeHost(); if (hh) hh.el.appendChild(h); }
      if (q && q.parentNode === e) { q.classList.remove("eps-navb"); var sl = epsSlot(); if (sl) sl.appendChild(q); }
      var u = document.getElementById("eps-upd"); if (u && u.parentNode === e) { var nv0 = e.parentNode; nv0.appendChild(u); }
      e.remove(); } }
  try { var npc = document.createElement("style"); npc.textContent = "#eps-navend{margin-left:auto;position:sticky;right:0;z-index:4;flex:none;display:inline-flex;align-items:center;gap:4px;padding:0 6px 0 10px;background:#14171C;align-self:stretch}#eps-navend.eps-nt{margin:0 12px 0 16px;position:static;background:transparent;padding:0;align-self:center;flex:1 1 auto;min-width:0;justify-content:flex-start;gap:0;display:inline-flex;vertical-align:middle;font-size:14px}#eps-navend.eps-nt>*{height:40px!important;min-height:40px!important;max-height:40px!important;border:1px solid #3A3F47!important;border-radius:0!important;margin:0 0 0 -1px!important;padding:0 12px!important;font:700 14px system-ui,sans-serif!important;box-shadow:none!important;display:inline-flex!important;align-items:center;gap:6px;width:auto!important;line-height:1!important;text-transform:none!important;letter-spacing:0!important}#eps-navend.eps-nt>*:not(.eps-upd-ok):not(.eps-upd-old):not(.eps-upd-pend){background:#1F232A!important;color:#fff!important}#eps-navend.eps-nt>*:first-child{border-radius:6px 0 0 6px!important;margin-left:0!important}#eps-navend.eps-nt>*:last-child{border-radius:0 6px 6px 0!important}#eps-navend.eps-nt svg{stroke:currentColor}.eps-subt{display:none!important}#eps-navend #eps-upd.eps-upd-n{margin-left:0!important;position:relative!important;right:auto!important}#eps-navend .eps-navb{height:36px!important;min-height:36px!important;padding:0 10px!important;font-size:14px!important;white-space:nowrap;flex:none;position:relative!important;left:auto!important;top:auto!important;bottom:auto!important;margin:0!important}#eps-navend #eps-home.eps-navb{display:inline-flex!important;align-items:center;gap:6px;width:auto!important}#eps-navend #eps-home svg{width:20px!important;height:20px!important;flex:none}#eps-navend #eps-home.eps-navb>*:not(svg){display:none!important}@media (min-width:1100px){#eps-navend #eps-home.eps-navb::after{content:'Accueil';font:700 14px system-ui,sans-serif}}"+
    /* 04/12/2026 (remarque de l'enseignant : « le bouton de mise à jour n'est pas à la même taille que les autres ») : 🔄 ⌂ 🔓 de la même hauteur, côte à côte */
    "#eps-navend:not(.eps-nt)>#eps-backb{position:static!important;display:inline-flex;align-items:center;justify-content:center;width:auto;overflow:hidden}#eps-navend:not(.eps-nt)>#eps-backb svg{width:20px!important;height:20px!important;flex:none}#eps-navend:not(.eps-nt)>#eps-backb span{display:none!important}#eps-navend.eps-nt>.eps-navb,#eps-navend.eps-nt>#eps-upd{height:40px!important;min-height:40px!important;max-height:40px!important;box-sizing:border-box!important}#eps-navend:not(.eps-nt)>#eps-upd,#eps-navend:not(.eps-nt)>.eps-navb{height:36px!important;min-height:36px!important;max-height:36px!important;box-sizing:border-box!important;align-self:center}#eps-navend>#eps-upd{min-width:44px!important;justify-content:center!important;padding:0 10px!important}#eps-navend>#eps-upd svg{width:20px!important;height:20px!important}#eps-navend>#eps-upd.eps-upd-ok{background:#1E6B3F!important;border-color:#1E6B3F!important}#eps-navend>#eps-upd.eps-upd-old{background:#C62828!important;border-color:#C62828!important}#eps-navend>#eps-upd.eps-upd-pend{background:#B7791F!important;border-color:#B7791F!important}"; (document.head || document.documentElement).appendChild(npc); } catch (e) {}
  function placeUpd() {
    var b = document.getElementById("eps-upd"); if (!b) return; if (window.EPS_VUE_ELEVE && window.top !== window) { b.style.display = "none"; return; }
    var NV = !(document.documentElement.classList.contains("eps-tool") && !isTeacher() && !hubTeach()) && navHost();
    if (NV) { var NE = navEnd(NV) || NV; if (b.parentNode !== NE) NE.insertBefore(b, NE.firstChild); updCls(b, "epsb eps-upd-n"); if (b.style.display !== "inline-flex") b.style.display = "inline-flex"; return; }
    /* pages outils (console, emploi du temps, appel AS, CO Course, pose des balises…) : 🔄 seulement pour l'enseignant (code donné), jamais pour un élève (29/11/2026) */
    if (document.documentElement.classList.contains("eps-tool") && !isTeacher() && !hubTeach()) { b.style.display = "none"; return; }
    var S = Array.prototype.filter.call(document.querySelectorAll("[data-eps-upd-slot]"), function (x) { return visibleFree(x); })[0], sl = S || (function () { var e = epsSlot(); return e && (visibleFree(e) || (b.parentNode === e && visibleFree(b))) ? e : null; })();
    if (!sl) { var nv = Array.prototype.filter.call(document.querySelectorAll(".epst-nav"), function (x) { return visibleFree(x); })[0]; /* barre de l'appli cachée en descendant : le 🔄 passe dans la barre des onglets, toujours visible */
      if (nv) { if (b.parentNode !== nv) nv.appendChild(b); updCls(b, "epsb eps-upd-n"); b.style.display = "inline-flex"; return; }
      b.style.display = "none"; return; }
    if (b.parentNode !== sl) sl.appendChild(b);
    var cls = S && S.getAttribute("data-eps-upd-slot") === "light" ? "epsb eps-upd-l" : "epsb"; updCls(b, cls); b.style.display = "inline-flex"; b.style.position = "relative"; if (!b.querySelector(".eps-dot") && UPD.at) updDot();
  }
  /* emplacement(s) des boutons communs dans la barre du haut de l'appli : on utilise celui qui est visible
     (une appli peut en avoir plusieurs, par exemple un par écran) */
  /* ⚡ réponse gardée 60 ms (29/11/2026) : chaque icône de la barre la demandait à son tour, et chaque demande forçait un recalcul de la mise en page */
  var SLOT_C = null, SLOT_T = 0;
  function epsSlot() {
    var now = Date.now(); if (SLOT_C !== null && now - SLOT_T < 60 && (!SLOT_C || SLOT_C.isConnected)) return SLOT_C;
    var L = document.querySelectorAll("[data-eps-bar]"), r = null;
    for (var i = 0; i < L.length; i++) if (L[i].getClientRects().length) { r = L[i]; break; }
    SLOT_C = r || L[0] || null; SLOT_T = now; return SLOT_C;
  }
  /* pastille d'état du partage entre tablettes (mode enseignant) : ✓ à jour · ⏳ envoi en attente · ⚠ problème · ○ non réglé */
  /* 01/12/2026 (remarque de l'enseignant : 🔄 souvent orange « eps.tabs.v1 : 1 » qui freine la mise à jour) : le signe de vie de la tablette (eps.tabs.v1)
     n'est pas une donnée de l'enseignant ; il se réécrit toutes les minutes et comptait lui-même dans « pend » qu'il envoie (sig → nouvelle écriture → en attente,
     sans fin). Il ne compte plus dans les envois en attente ni dans le détail ⏳, et n'empêche plus la mise à jour. */
  var PEND_HORS = { "eps.tabs.v1": 1 };
  function nPend() { var n = Object.keys(D.pend || {}).length + Object.keys(lld().pend || {}).length; STORES.forEach(function (st) { if (!PEND_HORS[st.key]) n += Object.keys(stLd(st.key).pend || {}).length; }); return n; }
  var SYNC_ST = { st: "○", t: "", lvl: "off" };
  function syncBadge() {
    var b = document.getElementById("eps-sync"), sl = epsSlot();
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-sync"; b.className = "epsb"; sl.insertBefore(b, sl.firstChild);
      b.onclick = function () { if (!shCfg()) { try { shareSettings(); } catch (e) {} return; } stH(b, "⟳ <span>Synchro…</span>"); sync(); }; }
    var cfg = shCfg(), p = cfg ? nPend() : 0, ago = lastOk ? Math.round((Date.now() - lastOk) / 60000) : -1, st, t;
    if (window.EPS_SIM) { st = "🧪"; t = "Simulation : partage coupé"; }
    else if (!cfg) { st = "○"; t = "Partage non réglé"; }
    else if (lastErr && (!lastOk || Date.now() - lastOk > 120000)) { st = "⚠"; t = lastErr === "clé" ? "Clé refusée" : lastErr === "script à mettre à jour" ? "Script à mettre à jour" : "Hors ligne"; }
    else if (p) { st = "⏳"; t = p + " à envoyer"; }
    else if (lastOk) { st = "✓"; t = ago < 1 ? "À jour" : "À jour (" + ago + " min)"; }
    if (st === "✓" && lastBackup != null && (!lastBackup || Date.now() - lastBackup > (lastBackupJ ? 2 : 9) * 864e5)) { st = "⚠"; t = lastBackup ? "Sauvegarde Drive en retard" : "Sauvegarde Drive à installer"; }
    else if (!st) { st = "⟳"; t = "Première synchro…"; } /* corrigé le 29/11/2026 : ce « sinon » remplaçait TOUS les états par « Synchro… » (chargement permanent) */
    /* état de l'appli ouverte (Volley, Badminton, Relais : leur propre file d'envoi) */
    try { if (typeof window.epsSyncState === "function") { var A = window.epsSyncState() || {}; if (A.on && A.err && st === "✓") { st = "⚠"; t = "Envoi de l'appli : problème"; } else if (A.on && A.pend && (st === "✓" || st === "⟳")) { st = "⏳"; t = A.pend + " à envoyer"; } } } catch (e) {}
    SYNC_ST = { st: st, t: t, lvl: st === "✓" ? "ok" : st === "⏳" || st === "⟳" ? "pend" : st === "⚠" ? "err" : "off" };
    b.style.display = "none"; /* un seul bouton (demande du 29/11/2026) : l'état passe sur 🔄 (updDot) */
    try { updDot(); } catch (e) {}
    b.style.color = st === "✓" ? "#7FD49A" : st === "⚠" ? "#FF8A7A" : st === "⏳" ? "#F5C76B" : "#D5D8DE";
    stTi(b, "Partage entre tablettes : " + t + (lastOk ? " · dernier échange " + new Date(lastOk).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : "") + " · " + (lastBackup ? "sauvegarde Drive du " + new Date(lastBackup).toLocaleDateString("fr-FR") : lastBackup === 0 ? "sauvegarde Drive non installée (script : installerSauvegarde)" : "") + " · toucher pour synchroniser");
    stH(b, st + " <span>" + t + "</span>");
  }
  barReg(syncBadge); setInterval(function () { try { syncBadge(); } catch (e) {} }, 3000);
  /* 📶 Envoi sûr hors ligne (04/12/2026, demande de l'enseignant) : sur CHAQUE tablette (élèves et groupes aussi), un bandeau carré
     « ✓ Tout est envoyé » / « ⏳ 3 en attente » ; avant de fermer l'appli avec des données non envoyées, le navigateur prévient ;
     leçon arrêtée alors que la tablette a encore des données → grand bandeau « Ne ferme pas l'appli ». Toucher le bandeau relance l'envoi. */
  function pendAll() { var n = 0; try { if (shCfg()) n += nPend(); } catch (e) {} try { if (typeof window.epsSyncState === "function") { var A = window.epsSyncState() || {}; if (A.on) n += +A.pend || 0; } } catch (e) {} return n; }
  window.epsPendTotal = pendAll;
  function netOn() { try { return !!shCfg() || (typeof window.epsSyncState === "function" && (window.epsSyncState() || {}).on); } catch (e) { return false; } }
  function netBadge() { if (window.EPS_SIM || !document.body) return; var b = document.getElementById("eps-net"); if (isTeacher() || !netOn()) { if (b) b.style.display = "none"; return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "eps-net"; b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:2147483200;border:1px solid rgba(0,0,0,.15);border-radius:3px;padding:6px 10px;font:600 13px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.15);cursor:pointer;user-select:none;-webkit-user-select:none";
      b.onclick = function () { var n0 = pendAll(); try { sync(); } catch (e) {} try { if (typeof window.epsSyncNow === "function") window.epsSyncNow(); } catch (e) {} b.textContent = "⟳ Envoi…"; if (n0 && (navigator.onLine === false || lastErr)) offShow(); }; document.body.appendChild(b); }
    var n = pendAll(), off = navigator.onLine === false || (lastErr && (!lastOk || Date.now() - lastOk > 120000)), stopped = false;
    try { var lc = window.EPSLC && EPSLC.ctl && EPSLC.ctl.mine && EPSLC.ctl.mine(); stopped = !!(lc && lc.stopAt && !lc.on); } catch (e) {}
    b.style.display = "block";
    if (!n) { b.style.background = "#E7F5EC"; b.style.color = "#1E7B45"; b.style.fontSize = "13px"; b.textContent = "✓ Tout est envoyé"; }
    else { var big = stopped || off; b.style.background = off ? "#FDECEA" : "#FFF4DB"; b.style.color = off ? "#B03A2E" : "#8A5A00"; b.style.fontSize = big && stopped ? "18px" : "13px";
      b.textContent = (off ? "⚠ Hors ligne · " : "⏳ ") + n + " en attente d'envoi" + (stopped ? " — ne ferme pas l'appli, reste sur le wifi" : off ? " (garde la tablette allumée)" : ""); } }
  /* 📷 Sans réseau (04/12/2026, demande de l'enseignant) : quand le wifi du gymnase tombe, la tablette d'un groupe montre ses données en attente
     sous forme de QR codes qui défilent ; la tablette de l'enseignant les lit avec sa caméra (📡 Leçon en cours › « 📷 Recevoir sans réseau »,
     ou EPSD.offRecv()) et les garde « en attente d'envoi » : elle les envoie dès que le réseau revient. Magasins communs (résultats des
     situations, validations des groupes, notes de passage, appel, évaluation de leçon, observations…) ; les files propres de Volley, Badminton
     et Relais n'y sont pas. Les données restent aussi sur la tablette élève (renvoyées au retour du réseau, sans doublon). */
  function offStores() { var L = [], seen = {}; STORES.concat(autoStores(false)).forEach(function (st) { if (st && st.key && !seen[st.key]) { seen[st.key] = 1; L.push(st.key); } }); return L; }
  function offCollect() { var out = []; offStores().forEach(function (k) { var V = stLd(k), I = Object.keys(V.pend || {}).map(function (id) { return V.items[id]; }).filter(Boolean); if (I.length) out.push({ k: k, i: I }); }); return out; }
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
  function unb64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function offPack(obj) { var u = new TextEncoder().encode(JSON.stringify(obj)); if (window.CompressionStream) { try { var cs = new Blob([u]).stream().pipeThrough(new CompressionStream("deflate-raw")); return "z" + b64(new Uint8Array(await new Response(cs).arrayBuffer())); } catch (e) {} } return "j" + b64(u); }
  async function offUnpack(t) { var u = unb64(t.slice(1)); if (t[0] === "z") { var ds = new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw")); u = new Uint8Array(await new Response(ds).arrayBuffer()); } return JSON.parse(new TextDecoder().decode(u)); }
  async function offShow() { var D = offCollect(), n = D.reduce(function (a, x) { return a + x.i.length; }, 0); if (!n) { toastHub("✓ Rien en attente sur cette tablette."); return; }
    var L = await loadQR(), t = await offPack({ v: 1, dev: (devInfo() || {}).nom || "", at: Date.now(), d: D }), sid = Math.random().toString(36).slice(2, 7), CH = 700, F = []; for (var i = 0; i < t.length; i += CH) F.push(t.slice(i, i + CH)); F = F.map(function (c, j) { return "EPSX1|" + sid + "|" + j + "|" + F.length + "|" + c; });
    var o = overlay('<h3 style="margin:0 0 4px">📷 Sans réseau : montre cet écran au professeur</h3><p class="m" style="margin:0 0 8px">' + n + " donnée(s) en attente · " + F.length + ' QR code(s) qui défilent. Le professeur touche « 📷 Recevoir sans réseau » et vise l\'écran.</p><div style="text-align:center"><canvas id="offcv" style="width:min(78vw,60vh);height:auto;image-rendering:pixelated;background:#fff"></canvas><div id="offnb" style="font:800 18px system-ui;margin-top:6px"></div></div><div class="epsd-act"><button class="p" data-x>Fermer</button></div>');
    o.style.zIndex = "2147483400"; var cv = o.querySelector("#offcv"), nb = o.querySelector("#offnb"), j = 0;
    var dw = function () { if (!document.body.contains(o)) { clearInterval(tm); return; } try { var q = new L.QRCode(-1, L.ECL.L); q.addData(F[j]); q.make(); var m = q.getModuleCount(), sc = 6, W = (m + 8) * sc; cv.width = W; cv.height = W; var g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, W); g.fillStyle = "#000"; for (var r = 0; r < m; r++) for (var c = 0; c < m; c++) if (q.isDark(r, c)) g.fillRect((c + 4) * sc, (r + 4) * sc, sc, sc); } catch (e) {} nb.textContent = (j + 1) + " / " + F.length; j = (j + 1) % F.length; };
    dw(); var tm = setInterval(dw, F.length > 1 ? 900 : 4000); }
  function offImport(P) { var ok = {}, n = 0; offStores().forEach(function (k) { ok[k] = 1; }); (P.d || []).forEach(function (x) { if (!x || !/^(eps\.|bk\.v1$|bia\.v1$|nat\.v1$|tt\.v1$|hb\.v1$|ult\.v1$|ct\.v1$|step\.v1$)/.test(x.k)) return; var V = stLd(x.k), ch = 0;
      (x.i || []).forEach(function (it) { if (!it || !it.id) return; var o = V.items[it.id]; if (!o || (+it.u || 0) > (+o.u || 0)) { V.items[it.id] = it; V.pend[it.id] = +it.u || Date.now(); ch++; n++; } }); if (ch) try { localStorage.setItem(x.k, JSON.stringify(V)); } catch (e) {} });
    try { clearTimeout(timer); timer = setTimeout(sync, 1500); } catch (e) {} return n; }
  async function offRecv() { if (!("BarcodeDetector" in window)) { alert("Cette tablette ne sait pas lire les QR codes avec l'appli (mets Chrome à jour)."); return; }
    var det; try { det = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) { alert("Lecture des QR codes indisponible sur cette tablette."); return; }
    var st; try { st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }); } catch (e) { alert("Caméra refusée : autorise la caméra pour l'appli, puis recommence."); return; }
    var o = overlay('<h3 style="margin:0 0 4px">📷 Recevoir sans réseau</h3><p class="m" style="margin:0 0 6px">Vise l\'écran de la tablette du groupe (« 📷 Sans réseau »). Les QR codes défilent : garde-la dans le cadre jusqu\'à 100 %.</p><video playsinline muted style="width:100%;max-height:55vh;background:#000"></video><div id="offrx" style="font:800 18px system-ui;margin-top:6px">En attente…</div><div class="epsd-act"><button class="p" data-x>Fermer</button></div>');
    o.style.zIndex = "2147483400"; var vd = o.querySelector("video"), rx = o.querySelector("#offrx"), G = {}, tot = 0; vd.srcObject = st; try { await vd.play(); } catch (e) {}
    var stop = function () { clearInterval(tm); try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }, busy = false;
    var tm = setInterval(async function () { if (!document.body.contains(o)) { stop(); return; } if (busy || vd.readyState < 2) return; busy = true;
      try { var R = await det.detect(vd); R.forEach(function (c) { var m = /^EPSX1\|(\w+)\|(\d+)\|(\d+)\|(.*)$/.exec(c.rawValue || ""); if (!m) return; var g = G[m[1]] = G[m[1]] || { n: +m[3], p: {} }; if (!g.p[m[2]]) { g.p[m[2]] = m[4]; try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} } });
        for (var sid in G) { var g = G[sid], k = Object.keys(g.p).length; rx.textContent = "Reçu " + k + " / " + g.n + " (" + Math.round(k / g.n * 100) + " %)"; if (k === g.n && !g.done) { g.done = 1; var t = ""; for (var i = 0; i < g.n; i++) t += g.p[i];
          var P = await offUnpack(t), n = offImport(P); tot += n; rx.innerHTML = "✓ " + n + " donnée(s) reçue(s)" + (P.dev ? " de « " + esc(P.dev) + " »" : "") + ". Elles partiront au retour du réseau. Tu peux viser une autre tablette."; try { if (navigator.vibrate) navigator.vibrate([30, 60, 30]); } catch (e) {} } } } catch (e) {} busy = false; }, 250);
    o.querySelector("[data-x]").addEventListener("click", stop); }
  /* 🚦⏱📍🏁 Tablettes de groupe (05/12/2026, demandes de l'enseignant) — magasin synchronisé eps.gsig.v1 (gs|) :
     d|jour|appli|classe|groupe = {cls, g, nom, ter, feu:{c:"v"|"o"|"r", at}, eff:{iv:[[début, fin]], run: début|0}, rg:1}.
     Groupe de la tablette : window.epsGrpMeApp() (Volley : équipe du coach ; Badminton : groupe du terrain) ou EPSLC.ctl.grpMe() (leçon commune) ;
     groupes de la classe : epsGrpAllApp(cls) / EPSLC.ctl.grpAll(cls).
     - 📍 Plan de la salle sur la tablette élève : appui TRÈS long (4 s par défaut, paramètre plan_appui_s) sur « 📍 Plan » → plan (🗺 Plan de ma salle), son terrain en surbrillance.
     - 🚦 Feu : 🟢 ça va · 🟠 on bloque · 🔴 besoin du prof → pastilles sur le plan des terrains de l'enseignant, bandeau sous la barre de leçon, alerte pour 🔴.
     - ⏱ Temps de pratique : ▶ / ⏸ sur la tablette, compté à la seconde à partir de l'heure exacte (tient aux rechargements et à la mise en veille) ; total et part du temps de leçon chez l'enseignant.
     - 🏁 Fin de leçon : dès que l'enseignant termine la leçon, les tablettes de groupe affichent « Fin de leçon » : 1. ranger (tâche du groupe, ou paramètre fin_ranger),
       2. la leçon en un appui, réussi ou à revoir (02/01/2027, `bl`, lu dans le 📊 bilan), 3. ramener la tablette au professeur (avec l'état d'envoi). Fermeture : appui long 4 s, ou toute seule au lancement de la leçon suivante. */
  var KGS = "eps.gsig.v1"; STORES.push({ pre: "gs|", key: KGS, onChange: function () { try { sigTeach(); } catch (e) {} } });
  function ymdN() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function gMe() { try { var m = typeof window.epsGrpMeApp === "function" ? window.epsGrpMeApp() : null; if (!m && window.EPSLC && EPSLC.ctl && EPSLC.ctl.grpMe) m = EPSLC.ctl.grpMe(); return m && m.cls && m.g ? m : null; } catch (e) { return null; } }
  function gAll(cls) { try { var L = typeof window.epsGrpAllApp === "function" ? window.epsGrpAllApp(cls) || [] : []; if (!L.length && window.EPSLC && EPSLC.ctl && EPSLC.ctl.grpAll) L = EPSLC.ctl.grpAll(cls) || []; return L; } catch (e) { return []; } }
  function sid(cls, g) { return "d|" + ymdN() + "|" + appDir() + "|" + cmp(cls) + "|" + g; }
  function sigOf(cls, g) { var o = stLd(KGS).items[sid(cls, g)]; return o && !o.del ? o : null; }
  function sigPut(m, f) { var o = JSON.parse(JSON.stringify(sigOf(m.cls, m.g) || { id: sid(m.cls, m.g), d: ymdN(), app: appDir(), cls: m.cls, g: m.g })); o.nom = m.nom; o.ter = m.ter || null; f(o); stPutRaw(KGS, o); try { clearTimeout(timer); timer = setTimeout(sync, 600); } catch (e) {} }
  function effMs(o) { var e = o && o.eff; if (!e) return 0; var t = (e.iv || []).reduce(function (a, x) { return a + Math.max(0, (x[1] || 0) - (x[0] || 0)); }, 0); if (e.run) t += Math.max(0, Date.now() - e.run); return t; }
  function mmss(ms) { var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + " h " + ("0" + m).slice(-2) : m) + ":" + ("0" + x).slice(-2); }
  var FEU = { v: ["🟢", "Ça va", "#1E8449"], o: ["🟠", "On bloque", "#E67E22"], r: ["🔴", "Besoin du prof", "#C0392B"] };
  function holdMs() { var v = 4; try { v = +callP("plan_appui_s", "📍 Plan de la salle sur les tablettes élèves : durée de l'appui (secondes)", "number", 4) || 4; } catch (e) {} return Math.max(1, Math.min(10, v)) * 1000; }
  /* appui très long générique (avec remplissage) */
  function longHold(btn, ms, fn) { var t = 0, st = 0, raf = 0, bar = btn.querySelector(".eps-hold"); if (!bar) { bar = document.createElement("i"); bar.className = "eps-hold"; bar.style.cssText = "position:absolute;left:0;bottom:0;height:5px;width:0;background:#1F5F8B;pointer-events:none"; btn.style.position = "relative"; btn.style.overflow = "hidden"; btn.appendChild(bar); }
    var stop = function () { clearTimeout(t); cancelAnimationFrame(raf); bar.style.width = "0"; st = 0; }, tick = function () { if (!st) return; bar.style.width = Math.min(100, (Date.now() - st) / ms * 100) + "%"; raf = requestAnimationFrame(tick); };
    btn.addEventListener("pointerdown", function (e) { e.preventDefault(); st = Date.now(); tick(); t = setTimeout(function () { stop(); try { if (navigator.vibrate) navigator.vibrate(30); } catch (x) {} fn(); }, ms); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { btn.addEventListener(ev, stop); }); btn.addEventListener("contextmenu", function (e) { e.preventDefault(); }); }
  function planShow(m) { var L = null; try { var v = window.EPSP ? EPSP.p({ id: "plan_salle", sec: "Plan des terrains", label: "🗺 Plan de ma salle", type: "text", def: "" }) : ""; L = v ? JSON.parse(v) : null; } catch (e) {}
    var G = gAll(m.cls), N = 0; G.forEach(function (x) { N = Math.max(N, +x.ter || 0); }); N = Math.max(N, +m.ter || 0); if (L && L.p) Object.keys(L.p).forEach(function (k) { if (k[0] === "t") N = Math.max(N, +k.slice(1)); }); N = Math.max(N, 1);
    var cell = function (n) { var mine = +m.ter === n, who = G.filter(function (x) { return +x.ter === n; }).map(function (x) { return x.nom; }); return '<div style="' + (L && L.p && L.p["t" + n] ? "grid-row:" + (L.p["t" + n][0] + 1) + ";grid-column:" + (L.p["t" + n][1] + 1) + ";" : "") + "min-height:110px;padding:10px;border:" + (mine ? "5px solid #14171C" : "3px solid #fff") + ";outline:" + (mine ? "4px solid #F1C40F" : "0") + ";background:#E08E45;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:800 18px system-ui;box-shadow:inset 0 0 0 3px rgba(255,255,255,.8)\">Terrain " + n + (who.length ? '<small style="font-weight:600;font-size:13px">' + who.map(esc).join(" · ") + "</small>" : "") + (mine ? '<span style="margin-top:6px;background:#F1C40F;color:#14171C;padding:4px 10px;font-size:16px">📍 Vous êtes ici</span>' : "") + "</div>"; };
    var dec = function (k, lab, col) { var p = L && L.p && L.p[k]; return p ? '<div style="grid-row:' + (p[0] + 1) + ";grid-column:" + (p[1] + 1) + ";align-self:center;justify-self:center;background:" + col + ';color:#fff;padding:8px 16px;font:900 15px system-ui">' + lab + "</div>" : ""; };
    var T = []; for (var n = 1; n <= N; n++) T.push(n);
    var grid = L && L.c ? '<div style="display:grid;grid-template-columns:repeat(' + L.c + ',minmax(0,1fr));gap:10px;grid-auto-flow:row dense">' + T.map(cell).join("") + dec("B", "🟥 BUREAU", "#C0392B") + dec("P", "🚪 Porte", "#7A5230") + dec("L", "📦 Local matériel", "#6A6F78") + "</div>"
      : '<div style="display:grid;grid-template-columns:repeat(' + Math.min(N, 4) + ',minmax(0,1fr));gap:10px">' + T.map(cell).join("") + '</div><div style="text-align:center;margin-top:10px"><b style="display:inline-block;background:#C0392B;color:#fff;padding:8px 18px;font:900 15px system-ui">🟥 BUREAU</b></div>';
    var o = overlay('<h2 style="margin:0 0 4px">📍 Plan de la salle</h2><p class="m" style="margin:0 0 10px">' + esc(m.nom) + (m.ter ? " · terrain " + m.ter : " · pas encore de terrain attribué") + "</p>" + grid + '<div class="epsd-act"><button class="p" data-x>Fermer</button></div>'); o.style.zIndex = "2147483450"; var b = o.querySelector(".epsd-box"); if (b) b.style.maxWidth = "900px"; }
  var GBH = "";
  function gbar() { if (window.EPS_SIM || !document.body) return; var b = document.getElementById("eps-gbar"), m = isTeacher() ? null : gMe(), fin = document.getElementById("eps-fin");
    if (!m || fin) { if (b) b.style.display = "none"; return; }
    if (!b) { b = document.createElement("div"); b.id = "eps-gbar"; b.style.cssText = "position:fixed;right:8px;bottom:8px;z-index:2147483150;display:flex;align-items:stretch;gap:0;background:#fff;border:1.5px solid #C9C3B6;box-shadow:0 2px 10px rgba(0,0,0,.18);font:700 14px system-ui,sans-serif;user-select:none;-webkit-user-select:none"; document.body.appendChild(b); }
    b.style.display = "flex"; var o = sigOf(m.cls, m.g), f = o && o.feu && Date.now() - o.feu.at < 3 * 36e5 ? o.feu.c : "", run = !!(o && o.eff && o.eff.run), ox = !!(window.EPSLC && EPSLC.ctl && EPSLC.ctl.obsxMe && EPSLC.ctl.obsxMe()), key = m.cls + m.g + f + run + ox;
    if (GBH !== key || !b.firstChild) { GBH = key; var BS = "min-height:52px;min-width:52px;padding:0 10px;border:0;border-left:1.5px solid #E6E1D6;background:#fff;font:800 14px system-ui;cursor:pointer;border-radius:0";
      b.innerHTML = '<button type="button" data-gpl style="' + BS + ';border-left:0" title="Appui long : plan de la salle">📍 Plan</button>' +
        Object.keys(FEU).map(function (k) { var on = f === k; return '<button type="button" data-gfe="' + k + '" title="' + FEU[k][1] + '" style="' + BS + (on ? ";background:" + FEU[k][2] + ";color:#fff" : "") + '">' + FEU[k][0] + (on ? " " + FEU[k][1] : "") + "</button>"; }).join("") +
        (window.EPSLC && EPSLC.ctl && EPSLC.ctl.obsxMe && EPSLC.ctl.obsxMe() ? '<button type="button" data-gox style="' + BS + '" title="Observation croisée">👀 Observer</button>' : "") +
        '<button type="button" data-gef style="' + BS + ";min-width:118px;" + (run ? "background:#1E8449;color:#fff" : "") + '" title="Temps de pratique effective : ▶ quand on pratique, ⏸ à l\'arrêt">' + (run ? "⏸ " : "▶ ") + '<span data-gtm>0:00</span></button>';
      longHold(b.querySelector("[data-gpl]"), holdMs(), function () { planShow(gMe() || m); });
      [].forEach.call(b.querySelectorAll("[data-gfe]"), function (x) { x.onclick = function () { var c = x.dataset.gfe, mm = gMe(); if (!mm) return; sigPut(mm, function (z) { z.feu = (z.feu && z.feu.c === c) ? null : { c: c, at: Date.now() }; }); GBH = ""; gbar(); }; });
      var gx = b.querySelector("[data-gox]"); if (gx) gx.onclick = function () { var f2 = EPSLC.ctl.obsxMe(); if (f2) f2(); };
      b.querySelector("[data-gef]").onclick = function () { var mm = gMe(); if (!mm) return; sigPut(mm, function (z) { var e = z.eff = z.eff || { iv: [], run: 0 }; if (e.run) { e.iv.push([e.run, Date.now()]); e.run = 0; } else e.run = Date.now(); }); GBH = ""; gbar(); }; }
    var tm = b.querySelector("[data-gtm]"); if (tm) tm.textContent = mmss(effMs(o)); }
  /* 🏁 fin de leçon sur la tablette du groupe */
  function finInfo() { if (isTeacher()) return null; try { var lc = window.EPSLC && EPSLC.ctl && EPSLC.ctl.endMe ? EPSLC.ctl.endMe() : null; if (lc) return lc; var m = typeof window.epsGrpMeApp === "function" ? window.epsGrpMeApp() : null; if (!m || !window.EPSLC || !EPSLC.ctl.stopOf) return null; var st = EPSLC.ctl.stopOf(m.cls);
      if (st && !st.on && st.stopAt && Date.now() - st.stopAt < 45 * 6e4) return { cls: m.cls, at: st.stopAt, nom: m.nom, g: m.g, tasks: m.tasks || [] }; } catch (e) {} return null; }
  function finScreen() { if (window.EPS_SIM || !document.body) return; var I = finInfo(), o = document.getElementById("eps-fin"), dk = "eps.finok";
    if (!I || sessionStorage.getItem(dk) === String(I.at)) { if (o) o.remove(); return; }
    var pend = pendAll(), T = (I.tasks && I.tasks.length ? I.tasks : [String(callP("fin_ranger", "🏁 Fin de leçon : consigne de rangement par défaut sur les tablettes", "text", "Votre terrain et le matériel utilisé"))]);
    var key = I.at + "|" + pend; if (o && o._k === key) return; var SO = window.EPSSOL && EPSSOL.on ? EPSSOL.pal(EPSSOL.app) : null, FN = SO ? SO.sol : "#14171C";
    if (!o) { o = document.createElement("div"); o.id = "eps-fin"; o.style.cssText = "position:fixed;inset:0;z-index:2147483500;background:" + FN + ";color:#fff;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none;overflow:auto";
      var fc = document.createElement("style"); fc.textContent = "#eps-fin .f0{position:relative;min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:14px;max-width:1120px;margin:0 auto;padding:18px}#eps-fin h2{font-weight:800;font-size:clamp(2.2rem,5.4vw,3.6rem)!important;line-height:1.05;margin:0;color:#fff!important}#eps-fin .fg{font:700 1.2rem system-ui;margin:4px 0 0;opacity:.9}#eps-fin .f3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}#eps-fin .fc{background:#fff;color:#14171C;border-radius:10px;padding:18px;display:flex;flex-direction:column;gap:12px;text-align:left}#eps-fin .fc h3{margin:0;font:800 1.35rem/1.2 system-ui;color:#14171C}#eps-fin .fc h3 i{font-style:normal;opacity:.45;margin-right:8px}#eps-fin .fc p{margin:0;font:800 1.5rem/1.3 system-ui}#eps-fin .fc p.e{font-size:1.1rem;font-weight:700}#eps-fin .fb{margin-top:auto;display:grid;gap:8px}#eps-fin .fb button{min-height:60px;border:2px solid #14171C;border-radius:8px;background:#fff;color:#14171C;font:800 1.15rem system-ui;cursor:pointer}#eps-fin .fb button.on{background:#1E8449;border-color:#1E8449;color:#fff}#eps-fin .fb button.rv.on{background:#D9771A;border-color:#D9771A}#eps-fin .fx{align-self:center;min-height:44px;padding:0 14px;border:0;background:transparent;color:#fff;opacity:.65;font:600 14px system-ui}#eps-fin>.tr-sol{position:fixed;inset:0;width:100%;height:100%;opacity:.5}@media(max-width:860px){#eps-fin .f3{grid-template-columns:1fr}#eps-fin .f0{justify-content:flex-start}}"; document.head.appendChild(fc); document.body.appendChild(o); }
    o._k = key; var done = false, avis = 0; try { var s0 = I.g ? sigOf(I.cls, I.g) : null; done = !!(s0 && s0.rg); avis = s0 && s0.bl || 0; } catch (e) {}
    /* 02/01/2027 : un seul écran, trois gestes. 1. le rangement que l'enseignant a attribué au groupe (« qui range quoi »), 2. la leçon en un appui (réussie / à revoir, lu dans le bilan), 3. la tablette */
    o.innerHTML = (SO ? EPSSOL.sol(EPSSOL.app) : "") + '<div class="f0"><div><h2>Fin de leçon</h2>' + (I.nom ? '<div class="fg">' + esc(I.nom) + "</div>" : "") + '</div><div class="f3">' +
      '<section class="fc"><h3><i>1</i>Rangez</h3><p>' + T.map(esc).join("<br>") + '</p><div class="fb"><button type="button" data-frg class="' + (done ? "on" : "") + '">' + (done ? "✓ C'est rangé" : "C'est rangé") + "</button></div></section>" +
      (I.g ? '<section class="fc"><h3><i>2</i>Votre leçon</h3><p class="e">Ce que vous deviez apprendre aujourd\'hui, c\'est :</p><div class="fb"><button type="button" data-fbl="r" class="' + (avis === "r" ? "on" : "") + '">Réussi</button><button type="button" data-fbl="v" class="rv' + (avis === "v" ? " on" : "") + '">À revoir</button></div></section>' : "") +
      '<section class="fc"><h3><i>' + (I.g ? 3 : 2) + '</i>Ramenez la tablette</h3><p class="e" style="color:' + (pend ? "#B03A2E" : "#1E7B45") + '">' + (pend ? pend + " donnée" + (pend > 1 ? "s" : "") + " encore à envoyer : gardez l'appli ouverte, près du wifi." : "✓ Tout est envoyé.") + "</p></section></div>" +
      '<button type="button" data-fx class="fx">Professeur : appui long pour fermer</button></div>';
    var rb = o.querySelector("[data-frg]"); rb.onclick = function () { if (!I.g) { rb.textContent = "✓ C'est rangé"; rb.className = "on"; return; } sigPut({ cls: I.cls, g: I.g, nom: I.nom, ter: null }, function (z) { z.rg = z.rg ? 0 : 1; }); o._k = ""; finScreen(); };
    [].forEach.call(o.querySelectorAll("[data-fbl]"), function (b) { b.onclick = function () { var k = b.getAttribute("data-fbl"); sigPut({ cls: I.cls, g: I.g, nom: I.nom, ter: null }, function (z) { z.bl = z.bl === k ? 0 : k; }); o._k = ""; finScreen(); }; });
    longHold(o.querySelector("[data-fx]"), 4000, function () { try { sessionStorage.setItem(dk, String(I.at)); } catch (e) {} o.remove(); }); }
  /* côté enseignant : pastilles sur le plan des terrains, bandeau sous la barre de leçon, alerte 🔴 */
  var FEUSEEN = {};
  function sigTeach() { if (!isTeacher() || !document.body) return; var cc = ""; try { cc = (typeof window.epsCurrentClass === "function" && (window.epsCurrentClass() || {}).nom) || ""; } catch (e) {}
    var I = stLd(KGS).items, D = ymdN(), A = appDir(), L = Object.keys(I).map(function (k) { return I[k]; }).filter(function (o) { return o && !o.del && o.d === D && o.app === A; });
    L.forEach(function (o) { if (o.feu && o.feu.c === "r" && Date.now() - o.feu.at < 10 * 6e4 && !FEUSEEN[o.id + o.feu.at]) { FEUSEEN[o.id + o.feu.at] = 1; toastHub("🔴 " + (o.nom || "Un groupe") + " a besoin de toi" + (o.ter ? " · terrain " + o.ter : "")); try { if (navigator.vibrate) navigator.vibrate([60, 80, 60]); } catch (e) {} } });
    [].forEach.call(document.querySelectorAll("[data-plan] > [data-ter]"), function (t) { var n = +t.getAttribute("data-ter"), M = L.filter(function (o) { return (!cc || cmp(o.cls) === cmp(cc)) && +o.ter === n && o.feu && Date.now() - o.feu.at < 3 * 36e5; }), bx = t.querySelector(":scope > .eps-feu");
      var h = M.map(function (o) { var F = FEU[o.feu.c]; return '<span style="display:inline-block;background:' + F[2] + ';color:#fff;padding:2px 7px;margin:0 0 2px 2px;font:800 12px system-ui">' + F[0] + " " + esc(o.nom || "") + "</span>"; }).join("");
      if (!h) { if (bx) bx.remove(); return; } if (!bx) { bx = document.createElement("div"); bx.className = "eps-feu"; bx.style.cssText = "position:absolute;top:4px;right:4px;z-index:3;text-align:right;pointer-events:none"; if (getComputedStyle(t).position === "static") t.style.position = "relative"; t.appendChild(bx); } if (bx.__h !== h) { bx.__h = h; bx.innerHTML = h; } }); }
  function sigStrip(cls) { var G = gAll(cls); if (!G.length) return ""; var st = null; try { st = window.EPSLC && EPSLC.ctl.stopOf ? EPSLC.ctl.stopOf(cls) : null; } catch (e) {} var t0 = st && st.at ? st.at : 0, el = t0 ? Math.max(1, Date.now() - t0) : 0;
    var R = G.map(function (g) { var o = sigOf(cls, g.g) || {}, F = o.feu && Date.now() - o.feu.at < 3 * 36e5 ? FEU[o.feu.c] : null, ms = effMs(o), run = o.eff && o.eff.run;
      return '<span style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;margin:0 -1px -1px 0;border:1px solid #E6E1D6;background:' + (F ? F[2] + "1A" : "#fff") + ';font:700 13px system-ui"><b>' + esc(g.nom) + "</b>" + (g.ter ? "<small>T" + g.ter + "</small>" : "") + (F ? " " + F[0] : "") + (ms || run ? ' <span style="color:' + (run ? "#1E8449" : "#4A4F58") + '">⏱ ' + mmss(ms) + (el ? " · " + Math.round(ms / el * 100) + " %" : "") + "</span>" : "") + (o.rg ? " 🧹✓" : "") + (o.bl ? ' <b style="color:' + (o.bl === "r" ? "#1E8449" : "#B45309") + '">' + (o.bl === "r" ? "réussi" : "à revoir") + "</b>" : "") + "</span>"; }).join("");
    return '<div class="eps-sigs" data-eps-sigs="' + esc(cls) + '" style="display:flex;flex-wrap:wrap;margin:4px 0 0;font-family:system-ui">' + R + "</div>"; }
  /* 📣 Appeler un groupe (05/12/2026) : l'enseignant touche « 📣 Appeler » (tableau de bord, bandeau des groupes) → la tablette du groupe affiche en grand
     « Venez voir le professeur » avec un son répété, jusqu'à « 👍 On arrive » (remonte à l'enseignant). Élément gs| <groupe>|call = {at} ; réponse : ack dans l'élément du groupe. */
  function callGrp(cls, g, nom, ter) { var id = sid(cls, g) + "|call"; stPutRaw(KGS, { id: id, d: ymdN(), app: appDir(), cls: cls, g: g, nom: nom, ter: ter || null, call: { at: Date.now() } }); try { clearTimeout(timer); timer = setTimeout(sync, 300); } catch (e) {} toastHub("📣 " + nom + " : appelé"); }
  function callOf(cls, g) { var o = stLd(KGS).items[sid(cls, g) + "|call"]; return o && !o.del && o.call ? o.call.at : 0; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-dash]"); if (!b) return; e.preventDefault(); e.stopPropagation(); dash(b.getAttribute("data-eps-dash")); }, true);
  var CALLT = 0;
  function callScreen() { if (isTeacher() || !document.body) return; var m = gMe(), o = document.getElementById("eps-call"); if (!m) { if (o) o.remove(); return; }
    var at = callOf(m.cls, m.g), me = sigOf(m.cls, m.g), ack = me && me.ack || 0; if (!at || at <= ack || Date.now() - at > 10 * 6e4) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement("div"); o.id = "eps-call"; o.style.cssText = "position:fixed;inset:0;z-index:2147483550;background:#C0392B;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none";
      o.innerHTML = '<div style="font:900 clamp(3rem,12vw,7rem)/1 system-ui">📣</div><div style="font:900 clamp(2rem,7vw,4rem)/1.1 system-ui;margin:10px 0">' + esc(m.nom) + '</div><div style="font:800 clamp(1.4rem,5vw,2.6rem) system-ui;margin-bottom:24px">Venez voir le professeur</div><button type="button" data-cok style="min-height:76px;padding:0 34px;border:0;border-radius:0;background:#fff;color:#C0392B;font:900 26px system-ui">👍 On arrive</button>';
      document.body.appendChild(o); o.querySelector("[data-cok]").onclick = function () { sigPut(m, function (z) { z.ack = at; }); o.remove(); }; }
    if (Date.now() - CALLT > 4000) { CALLT = Date.now(); try { bip("appel"); } catch (e) {} try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {} } }
  /* 📊 Tableau de bord de la leçon (05/12/2026) : un seul écran pour l'enseignant : plan de la salle (groupes sur leurs terrains, feux), temps de pratique,
     rangement, scores en direct, temps écoulé, 👀 Regardez-moi et 📣 Appeler un groupe ; mis à jour toutes les 2 s. EPSD.dash(classe) ; bouton dans la barre de la leçon. */
  function dash(cls) { var old = document.getElementById("eps-dash"); if (old) old.remove(); var o = document.createElement("div"); o.id = "eps-dash"; o.style.cssText = "position:fixed;inset:0;z-index:2147483300;background:#F4F2EC;display:flex;flex-direction:column;font-family:system-ui,sans-serif;user-select:none;-webkit-user-select:none"; document.body.appendChild(o);
    var BB = "min-height:46px;padding:0 14px;border:0;border-radius:0;font:800 15px system-ui;cursor:pointer";
    var dw = function () { if (!document.body.contains(o)) { clearInterval(tm); return; } var G = gAll(cls), st = null; try { st = window.EPSLC && EPSLC.ctl.stopOf ? EPSLC.ctl.stopOf(cls) : null; } catch (e) {} var t0 = st && st.at, el = t0 ? Date.now() - t0 : 0, look = false; try { look = EPSD.lookOn(); } catch (e) {}
      var L = null; try { var v = window.EPSP ? EPSP.p({ id: "plan_salle", sec: "Plan des terrains", label: "🗺 Plan de ma salle", type: "text", def: "" }) : ""; L = v ? JSON.parse(v) : null; } catch (e) {}
      var card = function (g) { var s0 = sigOf(cls, g.g) || {}, F = s0.feu && Date.now() - s0.feu.at < 3 * 36e5 ? FEU[s0.feu.c] : null, ms = effMs(s0), run = s0.eff && s0.eff.run, ca = callOf(cls, g.g), wait = ca && ca > (s0.ack || 0) && Date.now() - ca < 10 * 6e4;
        return '<div style="background:#fff;border:2px solid ' + (F ? F[2] : "#E6E1D6") + ';margin:0 -2px -2px 0;padding:8px 10px;min-width:0"><div style="display:flex;align-items:center;gap:6px"><b style="flex:1;font-size:16px">' + esc(g.nom) + "</b>" + (F ? '<span style="background:' + F[2] + ';color:#fff;padding:2px 8px;font:800 13px system-ui">' + F[0] + " " + F[1] + "</span>" : "") + "</div>" +
          '<div style="font:700 14px system-ui;margin:4px 0;color:' + (run ? "#1E8449" : "#4A4F58") + '">⏱ ' + mmss(ms) + (el ? " · " + Math.round(ms / el * 100) + " % de la leçon" : "") + (run ? " · en pratique" : "") + (s0.rg ? " · 🧹 rangé" : "") + "</div>" +
          '<button type="button" data-dcall="' + esc(g.g) + '" style="' + BB + ";min-height:40px;width:100%;background:" + (wait ? "#F5B7B1;color:#922B21" : "#14171C;color:#fff") + '">' + (wait ? "📣 Appelé… (pas encore de réponse)" : s0.ack && ca && s0.ack >= ca ? "📣 Appeler (« on arrive » ✓)" : "📣 Appeler") + "</button></div>"; };
      var byT = {}; G.forEach(function (g) { if (g.ter) (byT[g.ter] = byT[g.ter] || []).push(g); });
      var N = 0; G.forEach(function (g) { N = Math.max(N, +g.ter || 0); }); if (L && L.p) Object.keys(L.p).forEach(function (k) { if (k[0] === "t") N = Math.max(N, +k.slice(1)); });
      var plan = "";
      if (N) { var T = []; for (var n = 1; n <= N; n++) T.push(n);
        var cellT = function (n) { var p = L && L.p && L.p["t" + n]; return '<div style="' + (p ? "grid-row:" + (p[0] + 1) + ";grid-column:" + (p[1] + 1) + ";" : "") + 'background:#E08E45;padding:8px;box-shadow:inset 0 0 0 3px rgba(255,255,255,.85);min-width:0"><div style="color:#fff;font:900 15px system-ui;margin:0 0 6px">🏟 Terrain ' + n + "</div>" + ((byT[n] || []).map(card).join("") || '<div style="color:#fff;opacity:.8;font-size:13px">libre</div>') + "</div>"; };
        var dec = function (k, lab, col) { var p = L && L.p && L.p[k]; return p ? '<div style="grid-row:' + (p[0] + 1) + ";grid-column:" + (p[1] + 1) + ";align-self:center;justify-self:center;background:" + col + ';color:#fff;padding:8px 16px;font:900 14px system-ui">' + lab + "</div>" : ""; };
        plan = '<div style="display:grid;grid-template-columns:repeat(' + (L && L.c ? L.c : Math.min(N, 3)) + ',minmax(0,1fr));gap:10px;grid-auto-flow:row dense">' + T.map(cellT).join("") + dec("B", "🟥 BUREAU", "#C0392B") + dec("P", "🚪 Porte", "#7A5230") + dec("L", "📦 Local matériel", "#6A6F78") + "</div>" + (L && L.p && L.p.B ? "" : '<div style="text-align:center;margin:8px 0"><b style="background:#C0392B;color:#fff;padding:6px 16px;font:900 14px system-ui">🟥 BUREAU</b></div>'); }
      var sans = G.filter(function (g) { return !g.ter || !N; });
      var SC = []; try { SC = typeof window.epsLiveScores === "function" ? window.epsLiveScores(cls) || [] : []; } catch (e) {}
      o.innerHTML = '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:0;padding:8px 12px;background:#14171C;color:#fff"><b style="flex:1;font-size:19px">📊 ' + esc(cls) + (el ? ' · <span style="font-variant-numeric:tabular-nums">⏲ ' + mmss(el) + "</span>" : "") + '</b><button type="button" data-dlook style="' + BB + ";background:" + (look ? "#B4232B" : "#fff") + ";color:" + (look ? "#fff" : "#14171C") + '">' + (look ? "👀 Libérer les tablettes" : "👀 Regardez-moi") + '</button><button type="button" data-dx style="' + BB + ';background:#4A4F58;color:#fff;margin-left:-1px">✕ Fermer</button></div>' +
        '<div style="flex:1;overflow:auto;padding:12px">' + (plan || "") + (sans.length ? '<h3 style="margin:12px 0 6px">' + (plan ? "Groupes sans terrain" : "Groupes") + '</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0">' + sans.map(card).join("") + "</div>" : (G.length ? "" : '<p style="color:#6A6F78">Pas encore de groupes pour cette leçon.</p>')) +
        (SC.length ? '<h3 style="margin:14px 0 6px">🏟 Scores</h3><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:0">' + SC.map(function (m) { return '<div style="background:#fff;border:2px solid ' + (m.live ? "#C0392B" : "#E6E1D6") + ';margin:0 -2px -2px 0;padding:8px 10px"><small style="font-weight:800;color:' + (m.live ? "#C0392B" : "#6A6F78") + '">' + (m.live ? "● EN COURS" : "✓ Terminé") + (m.ter ? " · T" + m.ter : "") + '</small><div style="display:flex;justify-content:space-between;gap:6px;font:800 15px system-ui"><span>' + esc(m.a) + '</span><span style="font:900 20px system-ui">' + (m.sa || 0) + " – " + (m.sb || 0) + "</span><span>" + esc(m.b) + "</span></div></div>"; }).join("") + "</div>" : "") + "</div>";
      o.querySelector("[data-dx]").onclick = function () { clearInterval(tm); o.remove(); };
      o.querySelector("[data-dlook]").onclick = function () { try { EPSD.look(!EPSD.lookOn()); } catch (e) {} dw(); };
      [].forEach.call(o.querySelectorAll("[data-dcall]"), function (b) { b.onclick = function () { var g = G.filter(function (x) { return x.g === b.dataset.dcall; })[0]; if (g) callGrp(cls, g.g, g.nom, g.ter); dw(); }; }); };
    dw(); var tm = setInterval(dw, 2000); return o; }
  setInterval(function () { try { gbar(); } catch (e) {} try { finScreen(); } catch (e) {} try { callScreen(); } catch (e) {} try { sigTeach(); } catch (e) {} try { [].forEach.call(document.querySelectorAll("[data-eps-sigs]"), function (x) { var h = sigStrip(x.getAttribute("data-eps-sigs")), d = document.createElement("div"); d.innerHTML = h; var n = d.firstChild; if (n && x.innerHTML !== n.innerHTML) x.innerHTML = n.innerHTML; }); } catch (e) {} }, 1000);
  setInterval(function () { try { netBadge(); } catch (e) {} }, 3000); setTimeout(function () { try { netBadge(); } catch (e) {} }, 1500);
  window.addEventListener("beforeunload", function (ev) { try { if (pendAll() > 0) { ev.preventDefault(); ev.returnValue = "Des données ne sont pas encore envoyées."; return ev.returnValue; } } catch (e) {} });
  /* 🔍 recherche rapide d'un élève (mode enseignant) : classes, activités de la classe, dispense du jour, évaluations et commentaires dans chaque appli */
  var ACTDIR = { esc: "escalade", rel: "relais", ori: "orientation", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate", step: "step" };
  var ACTN = { esc: "Escalade", rel: "Relais Vitesse", ori: "Course d'orientation", vol: "Volley-ball", bad: "Badminton", dan: "Danse", acro: "Acrosport", ct: "Cross-training", bk: "Basket-ball", bia: "Biathlon", nat: "Natation", tt: "Tennis de table", hb: "Handball", ult: "Ultimate", step: "Step" };
  /* 🎯 notes de l'enseignant d'un élève, toutes activités, pour le bulletin : relevés du référentiel (eps.ref.v1, « sn|<année>|<appli>|<classe> »,
     faits par chaque appli ouverte en mode enseignant : nt = note sur 20 de M.prop, barème et répartition CCF compris ; af = [[AFL, niveau 0 à 4]]).
     Période : relevé mis à jour après le début et commencé avant la fin. Le plus récent par activité. → [{app, nom, nt, rep}] */
  function notesOf(full, classe, from, to) { var k = nkey(full).toUpperCase(), c = cmp(classe), best = {};
    try { var I = stLd("eps.ref.v1").items; Object.keys(I).forEach(function (id) { var s = I[id]; if (!s || s.del || s.k !== "sn" || !s.el || (c && cmp(s.cls) !== c)) return;
      if (from && s.d && s.d < from) return; if (to && s.d0 && s.d0 > to) return; var e = s.el[k]; if (!e) return; var nt = e.nt, af = Array.isArray(e.af) ? e.af : null;
      if (nt == null || !isFinite(+nt)) { /* relevé plus ancien (sans note) : note approchée d'après les degrés et le barème de la grille */
        var sp = 0, sm = 0, G = {}; (s.crit || []).forEach(function (cr) { var v = e.p && e.p[cr.id], mx = +cr.max > 0 ? +cr.max : 1; if (!Array.isArray(v) || !isFinite(+v[0])) return; var m = Math.min(4, +v[0] + (isFinite(+v[1]) ? +v[1] : .5)); sp += mx * m / 4; sm += mx;
          var g = G[cr.afl || "AFL1"] || (G[cr.afl || "AFL1"] = [0, 0]); g[0] += mx * m; g[1] += mx; });
        if (!sm) return; nt = sp / sm * 20; af = Object.keys(G).map(function (a) { return [a, G[a][0] / G[a][1]]; }); }
      /* ✎ note modifiée dans le carnet de notes (11/12/2026) : « cx|<année>|<classe>|f|<appli>[|<éval>]|<élève> » {f:1, n20} l'emporte */
      try { var cz = function (t) { return norm(t).replace(/[^a-z0-9]/gi, "").toLowerCase(); }, col = "f|" + s.app + (s.ev ? "|" + s.ev : ""), kk = cz(k.split(" ").sort().join(" "));
        Object.keys(I).forEach(function (cid) { var o = I[cid]; if (!o || o.del || o.k !== "cx" || !o.f || o.n20 == null) return; var p = String(cid).split("|"); if (p.length < 5 || p[1] !== s.an || cz(p[2]) !== cz(s.cls) || p.slice(3, -1).join("|") !== col || cz(p[p.length - 1]) !== kk) return; nt = +o.n20; }); } catch (e) {}
      if (best[s.app] && (best[s.app].d || "") >= (s.d || "")) return; best[s.app] = { app: s.app, ca: s.ca || CA_APP[s.app] || "", nom: String(s.nom || s.app), nt: Math.round(+nt * 4) / 4, af: af || [], d: s.d || "" }; }); } catch (e) {}
    var lv = function (m) { return m >= 3.25 ? "très bon niveau" : m >= 2.5 ? "bon niveau" : m >= 1.75 ? "niveau correct" : "niveau en construction"; };
    return Object.keys(best).map(function (a) { var x = best[a], R = [], M = []; x.af.forEach(function (z) { if (!z || !isFinite(+z[1])) return; (/^AFLP?1$|^AFLP2$/i.test(String(z[0]).replace(/\s+/g, "")) ? R : M).push(+z[1]); });
      var avg = function (L) { return L.reduce(function (a, b) { return a + b; }, 0) / L.length; };
      x.rep = [R.length ? "résultats : " + lv(avg(R)) : "", M.length ? "attitude et implication : " + lv(avg(M)) : ""].filter(Boolean).join(" ; "); return x; }); }
  try { if (window.EPSD) EPSD.notesOf = notesOf; } catch (e) {} /* lecture seule (contrôles) */
  function leTrend(n, c, inPer) { inPer = inPer || function () { return true; };
      /* 📊 évaluations de leçon CRITÈRE PAR CRITÈRE (11/12/2026, demande de l'enseignant : « s'il respecte toujours le thème mais n'est jamais sérieux,
         ou participe peu mais sérieux, que cela guide l'appréciation ») : moyenne, régularité et évolution de chaque critère (Participation, Sérieux,
         Thème du jour : noms du réglage leceval), notes modifiées dans le carnet comprises (cx … |l|<leçon>|<critère>| … f:1, n20) ; tendance à retenir. */
      var LE = [], LC = { p: [], s: [], t: [], m: [] }, LN = null, kk = String(n).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" ");
      try { var CXI = (stLd("eps.ref.v1").items) || {}, cz = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, ""); }, kz = cz(kk), cxF = {};
        Object.keys(CXI).forEach(function (cid) { var o = CXI[cid]; if (!o || o.del || o.k !== "cx" || !o.f || o.n20 == null) return; var p = String(cid).split("|"); if (p.length < 6 || p[3] !== "l" || cz(p[2]) !== cz(c) || cz(p[p.length - 1]) !== kz) return; cxF[p.slice(4, -1).join("|")] = +o.n20; });
        for (var li = 0; li < localStorage.length; li++) { var lk = localStorage.key(li), lm = /^eps\.leceval\.([a-z]+)\.v1$/.exec(lk || ""); if (!lm) continue; var LV = jget(lk, {});
          if (!LN) try { var PI = (jget("eps.param.v1", {}).items || {})[lm[1] + "|leceval"]; if (PI && !PI.del && Array.isArray(PI.v) && PI.v.length >= 3) LN = PI.v.map(String); } catch (e) {}
          Object.keys((LV && LV.items) || {}).forEach(function (id) { var o = LV.items[id]; if (!o || o.del || cmp(o.cls) !== cmp(c) || !inPer(o.day)) return; var E = o.el || {}, x = E[kk]; if (!x) Object.keys(E).some(function (z) { if (cz(String(z).split(/[^A-Za-z0-9À-ÿ]+/).map(function (w) { return w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }).filter(Boolean).sort().join(" ")) === kz) { x = E[z]; return true; } return false; }); if (!x) return;
            var y = {}; ["p", "s", "t", "m"].forEach(function (q) { var f = cxF[id + "|" + q]; if (f != null) y[q] = f / 20 * 3; else if (x[q] != null && isFinite(+x[q])) y[q] = Math.max(0, Math.min(3, +x[q])); });
            var Q = Object.keys(y); if (!Q.length) return; Q.forEach(function (q) { LC[q].push({ d: o.day, v: y[q] }); }); LE.push(window.epsLeAvg ? window.epsLeAvg(y) : Q.reduce(function (a, q) { return a + y[q]; }, 0) / Q.length); }); } } catch (e) {}
      /* sens scolaire des critères (11/12/2026, définitions de l'enseignant) : eps-lists.js EPS_LE_SENS */
      var LN0 = ["Participation", "Sérieux", "Thème du jour", "Moteur"], LNm = (function () { try { if (window.epsLeCfg) { var c = epsLeCfg(), r = LN0.slice(); c.noms.forEach(function (x, i) { r[i] = x; }); return r; } } catch (e) {} var r2 = LN0.slice(); (LN || []).forEach(function (x, i) { if (i < 4 && x) r2[i] = x; }); return r2; })(), SCO = window.EPS_LE_SENS || {};
      var crit = ["p", "s", "t", "m"].map(function (q, i) { var A = LC[q].sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); }); if (!A.length) return null; var m = A.reduce(function (a, z) { return a + z.v; }, 0) / A.length, bas = A.filter(function (z) { return z.v < 1.5; }).length, haut = A.filter(function (z) { return z.v >= 2.5; }).length;
          var ev = ""; if (A.length >= 4) { var h = Math.floor(A.length / 2), a1 = A.slice(0, h).reduce(function (a, z) { return a + z.v; }, 0) / h, a2 = A.slice(h).reduce(function (a, z) { return a + z.v; }, 0) / (A.length - h); ev = a2 - a1 >= .6 ? "en progrès" : a1 - a2 >= .6 ? "en baisse" : ""; }
          var lv = haut === A.length && A.length >= 2 ? "toujours très bien" : m >= 2.5 ? "très bien" : m >= 2 ? "bien" : bas === A.length && A.length >= 2 ? "jamais satisfaisant" : m < 1.25 ? "insuffisant" : bas >= A.length / 2 ? "souvent insuffisant" : "irrégulier";
          return { q: q, nom: LNm[i], sco: SCO[LNm[i]] || "", m: m, n: A.length, lv: lv, ev: ev }; }).filter(Boolean);
      var le = ""; if (crit.length) { le = "\nÉvaluations de leçon critère par critère (" + LE.length + " leçon(s), de 0 à 3) : " + crit.map(function (x) { return x.nom + " " + String(Math.round(x.m * 10) / 10).replace(".", ",") + "/3 : " + x.lv + (x.ev ? ", " + x.ev : "") + (x.sco ? " [" + x.sco + "]" : ""); }).join(" ; ");
        var hi = crit.filter(function (x) { return x.m >= 2.3; }), lo = crit.filter(function (x) { return x.m < 1.6; });
        if (hi.length && lo.length) le += "\nTENDANCE À FAIRE RESSORTIR dans l'appréciation : point fort = " + hi.map(function (x) { return x.sco || x.nom; }).join(", ") + " ; point à travailler = " + lo.map(function (x) { return x.sco || x.nom; }).join(", ") + " (dire les deux, en registre scolaire, le point à travailler en conseil).";
        else if (lo.length) le += "\nTENDANCE : " + lo.map(function (x) { return x.sco || x.nom; }).join(", ") + " insuffisant(s) d'une leçon à l'autre : le dire avec tact et donner un conseil.";
        else if (hi.length === crit.length && crit.length > 1) le += "\nTENDANCE : très bon sur tous les critères des leçons, de façon régulière.";
        var pg = crit.filter(function (x) { return x.ev; }); if (pg.length) le += "\nÉVOLUTION au fil des leçons : " + pg.map(function (x) { return (x.sco || x.nom) + " " + x.ev; }).join(" ; ") + "."; }
    return { le: le, LE: LE, crit: crit }; }
  try { if (window.EPSD) EPSD.leTrend = leTrend; } catch (e) {} /* lecture seule (contrôles) */
  function reperesOf(full, cls, from, to) { var k = nkey(full), c = cmp(cls), C = {}; try { var I = stLd("eps.ico.v1").items; Object.keys(I).forEach(function (id) { var r = I[id]; if (!r || r.del || !r.el || cmp(r.cls) !== c || (from && r.day < from) || (to && r.day > to)) return; (Array.isArray(r.el[k]) ? r.el[k] : []).forEach(function (x) { if (x && x.i) C[x.i] = (C[x.i] || 0) + 1; }); }); } catch (e) {}
    return Object.keys(C).map(function (i) { return { i: i, n: C[i] }; }).sort(function (a, b) { return b.n - a.n; }); }
  function absOf(full, cls, from, to) { var k = nkey(full), c = cmp(cls), n = 0, a = 0; try { var I = stLd("eps.appel.v1").items; Object.keys(I).forEach(function (id) { var o = I[id]; if (!o || o.del || cmp(o.cls) !== c || (from && o.day < from) || (to && o.day > to)) return; n++; if ((o.abs || []).some(function (x) { return nkey(x) === k; })) a++; }); } catch (e) {} return { n: n, a: a }; }
  function evalsOf(nomComplet, classe) {
    var out = [], k = nkey(nomComplet), c = cmp(classe);
    for (var i = 0; i < localStorage.length; i++) { var key = localStorage.key(i), m = /^eps\.eval\.([a-z]+)\.v1$/.exec(key || ""); if (!m) continue;
      var V = jget(key, {}), I = (V && V.items) || {};
      Object.keys(I).forEach(function (id) { var r = I[id]; if (!r || id === "cfg" || nkey((r.p || "") + " " + (r.n || "")) !== k || (c && r.c && cmp(r.c) !== c)) return;
        var n = r.ev ? Object.keys(r.ev).filter(function (x) { return r.ev[x] && r.ev[x].d != null; }).length : 0;
        out.push({ app: ACTN[m[1]] || ({ escalade: "Escalade", acrosport: "Acrosport", orientation: "Course d'orientation", ori: "Course d'orientation" }[m[1]]) || m[1], n: n, comm: r.comm || "", st: r.st || "", auto: !!(r.ap && r.ap.ev), apr: (r.ap && (r.ap.r || r.ap.reussi)) || "", apm: (r.ap && (r.ap.m || r.ap.ameliorer)) || "" }); }); }
    /* applis à évaluation propre : Volley, Badminton, Danse (e.ev, commentaire, auto-positionnement), Relais (évaluations de course) */
    [["eps_volley_eval_v1", "Volley-ball"], ["eps_badminton_v1", "Badminton"], ["danse-eps-v1", "Danse"], ["relais-vitesse-data-v3", "Relais Vitesse"]].forEach(function (A) {
      var d = jget(A[0], null); ((d && d.classes) || []).forEach(function (cl) { if (c && cmp(cl.nom || cl.name) !== c) return;
        (cl.eleves || []).forEach(function (e) { if (nkey((e.prenom || "") + " " + (e.nom || "")) !== k) return;
          /* Relais range son évaluation à part (classe.evals[id élève] : prof, comm, st, ap) : lue aussi (01/12/2026, audit « tout est relié ») */
          var rv = A[0] === "relais-vitesse-data-v3" && cl.evals && e.id != null ? cl.evals[e.id] : null;
          if (rv && typeof rv === "object") { var nr = Object.keys(rv.prof || {}).filter(function (x) { return rv.prof[x] && rv.prof[x].d != null; }).length, sr = String(rv.st || "").toUpperCase(), apr = rv.ap || null;
            if (nr || rv.comm || sr || apr) { out.push({ app: A[1], n: nr, comm: rv.comm || "", st: /ABS/.test(sr) ? "ABS" : /DISP/.test(sr) ? "DISP" : "", auto: !!(apr && apr.ev), apr: (apr && (apr.reussi || apr.r)) || "", apm: (apr && (apr.ameliorer || apr.m)) || "" }); return; } }
          var n = e.ev ? Object.keys(e.ev).filter(function (x) { return e.ev[x] != null && e.ev[x] !== ""; }).length : (e.ea || []).concat(e.el || []).filter(function (x) { return x != null; }).length;
          var st = String(e.statut || "").toUpperCase(); st = /ABS/.test(st) ? "ABS" : /DISP/.test(st) ? "DISP" : "";
          var ap = e.ap || e.auto || null;
          if (n || e.comment || e.comm || st || ap) out.push({ app: A[1], n: n, comm: e.comment || e.comm || "", st: st, auto: !!(ap && ap.ev), apr: (ap && (ap.reussi || ap.r)) || "", apm: (ap && (ap.ameliorer || ap.m)) || "" }); }); });
    });
    return out;
  }
  /* 🗂 Fiche élève unique (04/12/2026, demande de l'enseignant : « un appui sur un nom ouvre tout sur lui ») : EPSD.fiche(nom complet, classe) ;
     tout élément [data-eps-eleve="nom|classe"] l'ouvre en mode enseignant (🔍 recherche, 📊 Évaluer la leçon…). Lu en direct, rien n'est recopié :
     assiduité (appel commun), dispense, évaluations et notes par activité (relevés eps-ref), compétences, parcours en leçon (eps.lecres.*),
     matchs / séances / passages (eps.lcgv.*), observations dictées, lien vers son carnet complet. */
  function ficheEleve(full, cls) { var k = nkey(full), ab = absOf(full, cls), d = find(cls, full), E = evalsOf(full, cls), h = "";
    h += '<div style="display:flex;align-items:center;gap:10px;margin:0 0 8px"><h2 style="margin:0;flex:1">🗂 ' + esc(full) + ' <span style="color:#6A6F78;font-size:16px">· ' + esc(cls) + '</span></h2><button type="button" data-x style="min-height:44px;padding:0 14px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font:700 15px system-ui">✕ Fermer</button></div>';
    var sec = function (t, x) { return x ? '<div style="border:1.5px solid #E6E1D6;border-radius:4px;padding:8px 12px;margin:0 0 8px;background:#fff"><b style="display:block;margin-bottom:4px">' + t + "</b>" + x + "</div>" : ""; };
    h += sec("🙋 Assiduité", (ab.n ? ab.a + " absence" + (ab.a > 1 ? "s" : "") + " sur " + ab.n + " appel" + (ab.n > 1 ? "s" : "") : "Pas encore d'appel enregistré.") + (d ? '<div style="color:#9C2B10;font-weight:700;margin-top:4px">🩹 ' + esc(label(d)) + "</div>" : ""));
    var R = window.EPSREF, notes = ""; try { if (R) R.snaps({ cls: cls, key: R.nk(full) }).forEach(function (x) { var e = x.el[R.nk(full)] || {}; notes += '<div style="margin:3px 0"><b>' + esc(x.nom || x.app) + "</b>" + (e.n != null && e.n !== "" ? " · note <b>" + esc(String(e.n).replace(".", ",")) + "</b>" : "") + (e.st ? " · " + esc(e.st) : "") + " " + (x.crit || []).map(function (c) { var v = R.val((e.p || {})[c.id]); return v == null ? "" : R.pill(v); }).join("") + "</div>"; }); } catch (x) {}
    h += sec("📋 Évaluations et notes", notes + E.map(function (e) { return '<div style="font-size:14px;margin-top:3px;color:#4A4F57">' + esc(e.app) + " : " + (e.st === "ABS" ? "absent(e)" : e.st === "DISP" ? "dispensé(e)" : e.n + " critère(s) évalué(s)") + (e.auto ? " · auto-positionnement reçu" : "") + (e.comm ? " · « " + esc(e.comm.slice(0, 140)) + " »" : "") + "</div>"; }).join("") || '<span style="color:#6A6F78">Pas encore d\'évaluation.</span>');
    try { if (R) { R.css && R.css(); var pf = R.htmlProfil(R.nk(full), {}); if (pf) h += sec("🧭 Compétences", pf); } } catch (x) {}
    var par = ""; Object.keys(ACTDIR).forEach(function (a) { var I = stLd("eps.lecres." + ACTDIR[a] + ".v1").items || {}, n = 0, ok = 0, tot = 0; Object.keys(I).forEach(function (id) { var o = I[id]; if (!o || o.del || cmp(o.cls) !== cmp(cls) || nkey(String(o.ek || "").split(" ").join(" ")) !== k && nkey(o.ek || "") !== k) return; n++; Object.keys(o.r || {}).forEach(function (q) { tot++; if (o.r[q] === 2) ok++; }); });
      var G = stLd("eps.lcgv." + ACTDIR[a] + ".v1").items || {}, W = Object.keys(G).map(function (x) { return G[x]; }).filter(function (x) { return x && x.k === "wod" && cmp(x.cls) === cmp(cls) && nkey(x.eleve) === k; }), P = Object.keys(G).map(function (x) { return G[x]; }).filter(function (x) { return x && x.k === "note" && cmp(x.cls) === cmp(cls) && (x.tgN || []).some(function (y) { return nkey(y) === k; }); });
      if (n || W.length || P.length) par += '<div style="margin:3px 0"><b>' + esc(ACTN[a]) + "</b>" + (n ? " · " + n + " leçon" + (n > 1 ? "s" : "") + " · " + ok + " situation(s) réussie(s) sur " + tot : "") + (W.length ? " · " + W.length + " séance(s)" : "") + (P.length ? " · " + P.length + " note(s) de spectateurs" : "") + "</div>"; });
    h += sec("🏃 Parcours en leçon", par || '<span style="color:#6A6F78">Rien encore.</span>');
    try { var ap = typeof window.epsCarnetApp === "function" ? window.epsCarnetApp(cls, full) : ""; if (ap) h += sec("🏆 Dans cette activité", ap); } catch (x) {}
    try { var O = window.EPSOB ? EPSOB.of(full, cls) : []; if (O.length) h += sec("🎙 Observations (" + O.length + ")", O.slice(-5).reverse().map(function (o) { return '<div style="font-size:14px">' + new Date(o.t).toLocaleDateString("fr-FR") + " · " + esc(String(o.txt || "").slice(0, 200)) + "</div>"; }).join("")); } catch (x) {}
    try { var apx = appFiche(full, cls); if (apx) h += sec("📝 Appréciation", apx); } catch (x) {}
    h += '<button type="button" data-fmsg style="min-height:44px;padding:0 14px;margin:0 6px 8px 0;border:1.5px solid #5B2F94;background:#5B2F94;color:#fff;border-radius:0;font-weight:800">Lui écrire un message</button>';
    h += '<button type="button" data-bp1 style="min-height:44px;padding:0 14px;margin:0 0 8px;border:1.5px solid #1F5F8B;background:#fff;color:#1F5F8B;border-radius:3px;font-weight:800">🖨 Son bilan de fin de séquence</button><br>';
    h += '<a href="' + BASE + 'carnet/" style="font-weight:800">📒 Son carnet complet (toutes les activités) →</a>';
    var o = overlay('<div class="eps-fiche">' + h + "</div>"); o.style.zIndex = "2147483300";
    [].forEach.call(o.querySelectorAll("[data-apcp]"), function (b) { b.onclick = function () { var t = b.getAttribute("data-apcp"); try { navigator.clipboard.writeText(t); } catch (e) {} b.textContent = "✓ Copiée"; setTimeout(function () { b.textContent = "📋 Copier"; }, 1500); }; });
    var bp1 = o.querySelector("[data-bp1]"); if (bp1) bp1.onclick = function () { bilanPrint(cls, full); };
    var fm = o.querySelector("[data-fmsg]"); if (fm) fm.onclick = function () { o.remove(); msgEleve(full, cls); };
    var ag = o.querySelector("[data-apgo]"); if (ag) ag.onclick = function () { o.remove(); bulGo(cls); };
    return o; }
  /* 📝 appréciation dans la fiche élève (04/12/2026) : celle du trimestre si elle est déjà écrite (📝 Appréciations, Suivi et compétences), sinon une
     proposition courte (≤ 160 caractères), registre du conseil de classe, sans vocabulaire sportif ni accord fille / garçon ; niveau d'après la moyenne
     des notes (relevés de toutes les activités) et l'assiduité ; dispensé sans note → « Dispensé ». À copier ou à reprendre dans 📝 Appréciations. */
  function appFiche(full, cls) { var t = new Date(), m = t.getMonth() + 1, tr = m >= 9 && m <= 11 ? 1 : (m === 12 || m <= 2) ? 2 : 3, d = bulTR(tr), pk = bulPk(d[0], d[1]), ex = "";
    try { var S = bulAll(cls, pk), r = S[full] || S[Object.keys(S).filter(function (x) { return nkey(x) === nkey(full); })[0]]; if (r && r.t) ex = r.t; } catch (e) {}
    var N = notesOf(full, cls, d[0], d[1]).filter(function (x) { return x.nt != null && isFinite(+x.nt); }), ab = absOf(full, cls, d[0], d[1]), dsp = find(cls, full), avg = N.length ? N.reduce(function (a, x) { return a + +x.nt; }, 0) / N.length : null;
    var P = String(full).split(/\s+/).filter(function (w) { return w && w !== w.toUpperCase(); }).join(" ") || String(full).split(/\s+/)[0], h0 = 0; for (var i = 0; i < full.length; i++) h0 = (h0 * 31 + full.charCodeAt(i)) >>> 0;
    var pick = function (L) { return L[h0 % L.length]; }, txt;
    if (avg == null && dsp) txt = "Dispensé";
    else { var lv = avg == null ? (ab.n && ab.a / ab.n > .3 ? 3 : 1) : avg >= 16 ? 0 : avg >= 13 ? 1 : avg >= 10 ? 2 : 3;
      var B = [["Très bon trimestre.", "Excellent trimestre."], ["Bon trimestre.", "Un bon trimestre."], ["Trimestre correct.", "Un trimestre satisfaisant."], ["Trimestre insuffisant.", "Un trimestre en demi-teinte."]][lv];
      var F = [[P + " a su s'investir pleinement et faire preuve d'un bel esprit de coopération.", P + " montre un engagement remarquable et une grande régularité dans le travail.", "Résultats solides et attitude exemplaire : " + P + " mobilise ses ressources avec efficacité."],
        [P + " a su s'investir avec sérieux et réalise des progrès réguliers.", P + " fait preuve d'une bonne motivation et d'un réel sens du collectif.", "Implication sérieuse : " + P + " progresse et sait écouter les conseils."],
        [P + " montre de la bonne volonté, mais l'engagement doit gagner en régularité.", P + " progresse, même si les résultats manquent encore de régularité.", "Des efforts visibles chez " + P + ", à poursuivre avec plus de rigueur."],
        [P + " doit s'impliquer davantage pour progresser.", "L'implication de " + P + " reste irrégulière : des efforts sont attendus.", P + " peut mieux faire en s'engageant avec plus de constance."]][lv];
      var C = [["Il faut poursuivre ainsi.", "Continuer dans cette voie."], ["Viser encore plus d'ambition.", "Continuer ainsi."], ["Oser s'engager davantage.", "Viser plus de régularité."], ["Il faut se mobiliser dès la reprise.", "Un sursaut est attendu."]][lv];
      txt = pick(B) + " " + pick(F); var cs = pick(C); if (ab.n && ab.a / ab.n > .25 && lv < 3 && (txt + " Des absences à limiter.").length <= 160) txt += " Des absences à limiter."; else if ((txt + " " + cs).length <= 160) txt += " " + cs; }
    var box = function (lab, t) { return '<div style="display:flex;gap:8px;align-items:flex-start;margin:4px 0"><div style="flex:1;background:#FAF8F3;border:1.5px solid #E6E1D6;border-radius:3px;padding:8px 10px">' + (lab ? '<small style="color:#6A6F78">' + lab + "</small><br>" : "") + esc(t) + ' <small style="color:#6A6F78">(' + t.length + ' car.)</small></div><button type="button" data-apcp="' + esc(t) + '" style="min-height:44px;padding:0 12px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font-weight:800">📋 Copier</button></div>'; };
    return (ex ? box("Écrite pour le trimestre " + tr, ex) : "") + box(ex ? "Autre proposition" : "Proposition (trimestre " + tr + (avg != null ? ", moyenne " + (Math.round(avg * 10) / 10 + "").replace(".", ",") : "") + ")", txt) + '<button type="button" data-apgo style="min-height:40px;padding:0 12px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font-weight:700;margin-top:4px">📝 Toutes les appréciations de la classe →</button>'; }
  /* 📊 Bilan de la séquence d'une classe (04/12/2026) : leçons faites et à venir (toutes activités), élèves absents plusieurs fois, élèves sans note
     (ni relevé d'évaluation ni note de leçon). EPSD.classe(nom) ; bouton dans 📅 Leçons préparées, la carte « Aujourd'hui » et la recherche. */
  function classeBord(cls) { var it = null; try { (window.EPSL ? EPSL.items() : []).forEach(function (o) { if (!it && cmp(o.nom) === cmp(cls)) it = o; }); } catch (e) {}
    var R = it ? EPSL.people(it).map(function (p) { return p.full; }) : [], T = new Date(), td = T.getFullYear() + "-" + ("0" + (T.getMonth() + 1)).slice(-2) + "-" + ("0" + T.getDate()).slice(-2), fait = [], avenir = [], LE = {};
    Object.keys(ACTDIR).forEach(function (a) { var dir = ACTDIR[a], LL = stLd("eps.lecons." + dir + ".v1").items || {}, J = stLd("eps.lecjour." + dir + ".v1").items || {}, nm = function (id) { var l = LL[id]; return l ? (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || "") : ""; }, seen = {};
      Object.keys(J).forEach(function (id) { var j = J[id]; if (!j || j.del || cmp(j.cls) !== cmp(cls)) return; var t = (j.mode === "fiche" ? nm(j.lec) : "") || String(j.titre || j.obj || (j.mode === "matchs" ? "Matchs" : "Leçon")).split("\n")[0]; seen[j.d] = 1; (j.lu || j.d < td ? fait : avenir).push({ d: j.d, a: ACTN[a], t: t }); });
      Object.keys(LL).forEach(function (id) { var l = LL[id]; if (!l || l.del) return; (l.prog || []).forEach(function (p) { if (cmp(p.c) !== cmp(cls)) return; var dt = new Date(p.at), d = dt.getFullYear() + "-" + ("0" + (dt.getMonth() + 1)).slice(-2) + "-" + ("0" + dt.getDate()).slice(-2); if (seen[d]) return; seen[d] = 1; (d < td ? fait : avenir).push({ d: d, a: ACTN[a], t: nm(id) }); }); });
      var E = stLd("eps.leceval." + dir + ".v1").items || {}; Object.keys(E).forEach(function (id) { var o = E[id]; if (!o || o.del || cmp(o.cls) !== cmp(cls)) return; Object.keys(o.el || {}).forEach(function (k) { var x = o.el[k]; if (x && (x.p != null || x.s != null || x.t != null)) LE[nkey(k)] = (LE[nkey(k)] || 0) + 1; }); }); });
    fait.sort(function (a, b) { return a.d < b.d ? 1 : -1; }); avenir.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    var fd = function (d) { return new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); }, row = function (x) { return '<div style="padding:3px 0;border-top:1px solid #EEE9DE"><b>' + esc(fd(x.d)) + "</b> · " + esc(x.a) + (x.t ? " · " + esc(x.t) : "") + "</div>"; };
    var AB = R.map(function (n) { var a = absOf(n, cls); return { n: n, a: a.a, t: a.n }; }).filter(function (x) { return x.a >= 2; }).sort(function (a, b) { return b.a - a.a; });
    var SN = R.filter(function (n) { return !notesOf(n, cls).length && !LE[nkey(n)]; });
    var nom = function (n) { return '<button type="button" data-eps-eleve="' + esc(n + "|" + cls) + '" style="min-height:40px;padding:0 10px;margin:0 -1.5px -1.5px 0;border:1.5px solid #C9C3B6;background:#fff;border-radius:0;font-weight:700">' + esc(n) + "</button>"; };
    var sec = function (t, x) { return '<div style="border:1.5px solid #E6E1D6;border-radius:4px;padding:8px 12px;margin:0 0 8px;background:#fff"><b style="display:block;margin-bottom:4px">' + t + "</b>" + x + "</div>"; };
    var h = '<div style="display:flex;align-items:center;gap:10px;margin:0 0 8px"><h2 style="margin:0;flex:1">📊 ' + esc(cls) + ' · bilan de la séquence</h2><button type="button" data-x style="min-height:44px;padding:0 14px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font-weight:800">✕</button></div>' +
      '<p style="margin:0 0 8px;color:#4A4F58">' + R.length + " élèves · " + fait.length + " leçon(s) faite(s) · " + avenir.length + " à venir</p>" +
      sec("⏭ À venir (" + avenir.length + ")", avenir.length ? avenir.slice(0, 12).map(row).join("") : '<span style="color:#6A6F78">Rien de préparé : 📚 Préparer toute la séquence, dans l\'appli de l\'activité.</span>') +
      sec("✓ Faites (" + fait.length + ")", fait.length ? fait.slice(0, 12).map(row).join("") : '<span style="color:#6A6F78">Aucune encore.</span>') +
      sec("🙋 Absents 2 fois ou plus (" + AB.length + ")", AB.length ? '<div style="display:flex;flex-wrap:wrap">' + AB.map(function (x) { return nom(x.n).replace("</button>", " · " + x.a + "/" + x.t + "</button>"); }).join("") + "</div>" : '<span style="color:#6A6F78">Personne.</span>') +
      '<div style="display:flex;flex-wrap:wrap;margin:0 0 8px"><button type="button" data-cprint style="min-height:48px;padding:0 14px;margin:0 -1.5px 0 0;border:1.5px solid #1F5F8B;background:#1F5F8B;color:#fff;border-radius:0;font-weight:800">🖨 Conseil de classe</button><button type="button" data-bprint style="min-height:48px;padding:0 14px;border:1.5px solid #1F5F8B;background:#fff;color:#1F5F8B;border-radius:0;font-weight:800">🖨 Bilans de fin de séquence (élèves)</button></div>' +
      sec("📋 Sans aucune note (" + SN.length + ")", SN.length ? '<div style="display:flex;flex-wrap:wrap">' + SN.map(nom).join("") + "</div>" : '<span style="color:#6A6F78">Tout le monde a au moins une note.</span>');
    var o = overlay('<div class="eps-fiche">' + h + "</div>"); o.style.zIndex = "2147483300";
    o.querySelector("[data-cprint]").onclick = function () { conseilPrint(cls); }; o.querySelector("[data-bprint]").onclick = function () { bilanPrint(cls); }; return o; }
  /* 🖨 aperçu imprimable commun (cadre + « Imprimer / enregistrer en PDF ») */
  function printDocH(html, titre) { var o = overlay('<div style="display:flex;align-items:center;gap:8px;margin:0 0 8px"><h3 style="margin:0;flex:1">🖨 ' + esc(titre) + '</h3><button type="button" data-pp style="min-height:44px;padding:0 14px;border:0;background:#1F5F8B;color:#fff;border-radius:3px;font-weight:800">🖨 Imprimer / PDF</button><button type="button" data-x style="min-height:44px;padding:0 14px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font-weight:800">✕</button></div><iframe title="Aperçu" style="width:100%;height:70vh;border:1.5px solid #E6E1D6;background:#fff"></iframe>');
    o.style.zIndex = "2147483400"; var b = o.querySelector(".epsd-box"); if (b) b.style.maxWidth = "980px"; var f = o.querySelector("iframe"); f.srcdoc = html;
    o.querySelector("[data-pp]").onclick = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { var w = window.open("", "_blank"); if (w) { w.document.write(html); w.document.close(); setTimeout(function () { w.print(); }, 400); } } }; return o; }
  function trCur() { var m = new Date().getMonth() + 1, tr = m >= 9 && m <= 11 ? 1 : (m === 12 || m <= 2) ? 2 : 3, d = bulTR(tr); return { tr: tr, d: d, pk: bulPk(d[0], d[1]) }; }
  /* 🖨 Conseil de classe (04/12/2026) : une page par classe (A4 paysage) : moyenne du trimestre et notes par activité, absences, dispense,
     appréciation (📝 Appréciations, sinon la proposition de la fiche élève, en gris). */
  function conseilPrint(cls) { var it = null; try { (window.EPSL ? EPSL.items() : []).forEach(function (o) { if (!it && cmp(o.nom) === cmp(cls)) it = o; }); } catch (e) {} if (!it) return;
    var T = trCur(), S = {}; try { S = bulAll(cls, T.pk); } catch (e) {} var r = rget(), P = EPSL.people(it).map(function (p) { return p.full; }).sort(function (a, b) { return a.localeCompare(b, "fr"); }), A = {}, tot = [];
    var rows = P.map(function (n) { var N = notesOf(n, cls, T.d[0], T.d[1]).filter(function (x) { return x.nt != null && isFinite(+x.nt); }), ab = absOf(n, cls, T.d[0], T.d[1]), dsp = find(cls, n), av = N.length ? N.reduce(function (a, x) { return a + +x.nt; }, 0) / N.length : null;
      N.forEach(function (x) { A[x.nom] = 1; }); if (av != null) tot.push(av); var ap = S[n] || S[Object.keys(S).filter(function (x) { return nkey(x) === nkey(n); })[0]], apt = ap && ap.t ? esc(ap.t) : "";
      if (!apt) { var tmp = document.createElement("div"); try { tmp.innerHTML = appFiche(n, cls); var bx = tmp.querySelector("[data-apcp]"); if (bx) apt = '<span style="color:#888">' + esc(bx.getAttribute("data-apcp")) + "</span>"; } catch (e) {} }
      return { n: n, N: N, av: av, ab: ab, dsp: dsp, apt: apt }; });
    var AC = Object.keys(A).sort(), f = function (x) { return x == null ? "" : (Math.round(x * 100) / 100 + "").replace(".", ","); }, moyC = tot.length ? tot.reduce(function (a, b) { return a + b; }, 0) / tot.length : null;
    var html = '<!doctype html><meta charset="utf-8"><title>Conseil de classe ' + esc(cls) + '</title><style>@page{size:A4 landscape;margin:10mm}body{font:12px system-ui,sans-serif;color:#14171C}h1{font-size:18px;margin:0}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #999;padding:4px 6px;vertical-align:top;text-align:left}th{background:#EEE}td.n{text-align:center;white-space:nowrap}</style>' +
      "<h1>EPS · " + esc(cls) + " · Trimestre " + T.tr + "</h1><div>" + esc(r.etab || "") + (r.prof ? " · " + esc(r.prof) : "") + " · " + P.length + " élèves · moyenne de la classe : <b>" + (moyC == null ? "—" : f(moyC)) + "</b></div>" +
      "<table><tr><th>Élève</th><th>Moyenne</th>" + AC.map(function (a) { return "<th>" + esc(a) + "</th>"; }).join("") + "<th>Absences</th><th>Dispense</th><th style=\"width:42%\">Appréciation</th></tr>" +
      rows.map(function (x) { return "<tr><td><b>" + esc(x.n) + '</b></td><td class="n"><b>' + (x.av == null ? "—" : f(x.av)) + "</b></td>" + AC.map(function (a) { var z = x.N.filter(function (y) { return y.nom === a; })[0]; return '<td class="n">' + (z ? f(z.nt) : "") + "</td>"; }).join("") + '<td class="n">' + (x.ab.n ? x.ab.a + "/" + x.ab.n : "") + "</td><td>" + (x.dsp ? esc(label(x.dsp)) : "") + "</td><td>" + x.apt + "</td></tr>"; }).join("") + "</table>";
    return printDocH(html, "Conseil de classe · " + cls); }
  /* 🖨 Bilan de fin de séquence de l'élève (04/12/2026) : « Ce que j'ai appris » (situations réussies en leçon), « Mes progrès » (première et
     dernière note de leçon, notes d'évaluation), « Mon objectif » (carnet, sinon lignes à remplir), QR vers « Mon bilan en ligne » si réglé. Une page par élève. */
  function bilanPage(full, cls) { var k = nkey(full), ap = [], LE = [], ev = notesOf(full, cls);
    Object.keys(ACTDIR).forEach(function (a) { var dir = ACTDIR[a], LL = stLd("eps.lecons." + dir + ".v1").items || {}, I = stLd("eps.lecres." + dir + ".v1").items || {};
      Object.keys(I).forEach(function (id) { var o = I[id]; if (!o || o.del || cmp(o.cls) !== cmp(cls) || nkey(o.ek || "") !== k) return; Object.keys(o.r || {}).forEach(function (sk) { if (o.r[sk] !== 2) return; var p = sk.split(":s"), l = LL[p[0]], st = l && l.sits && l.sits[+p[1]]; var t = st && st.t ? st.t : ""; if (t && ap.indexOf(t) < 0) ap.push(t); }); });
      var E = stLd("eps.leceval." + dir + ".v1").items || {}; Object.keys(E).forEach(function (id) { var o = E[id]; if (!o || o.del || cmp(o.cls) !== cmp(cls)) return; var x = null; Object.keys(o.el || {}).forEach(function (kk) { if (nkey(kk) === k) x = o.el[kk]; }); var m = x ? window.epsLeAvg(x) : null; if (m != null) LE.push({ d: o.day, m: m, a: ACTN[a] }); }); });
    LE.sort(function (a, b) { return a.d < b.d ? -1 : 1; }); var obj = ""; try { var CI = stLd("eps.carnet.v1").items || {}, best = null; Object.keys(CI).forEach(function (id) { var o = CI[id]; if (o && !o.del && o.k === "obj" && nkey(o.nom || "") === k && (!best || (o.an || "") > (best.an || ""))) best = o; }); if (best && best.o) obj = Object.keys(best.o).map(function (a) { return a + " : " + best.o[a]; }).join(" · "); } catch (e) {}
    var f = function (x) { return (Math.round(x / 3 * 20 * 4) / 4 + "").replace(".", ","); }, pr = LE.length >= 2 ? "Note de leçon : " + f(LE[0].m) + "/20 à la première leçon, " + f(LE[LE.length - 1].m) + "/20 à la dernière" + (LE[LE.length - 1].m > LE[0].m + .1 ? " : en progrès 📈" : LE[LE.length - 1].m < LE[0].m - .1 ? " : à relancer" : " : stable") + "." : LE.length ? "Note de leçon : " + f(LE[0].m) + "/20." : "";
    var lines = '<div class="ln"></div><div class="ln"></div>';
    return '<section class="pg"><h1>Mon bilan de fin de séquence</h1><div class="who"><b>' + esc(full) + "</b> · " + esc(cls) + " · " + new Date().toLocaleDateString("fr-FR") + "</div>" +
      "<h2>✅ Ce que j'ai appris</h2>" + (ap.length ? "<ul>" + ap.slice(0, 10).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : lines) +
      "<h2>📈 Mes progrès</h2>" + (pr || ev.length ? "<p>" + esc(pr) + "</p>" + (ev.length ? "<p>" + ev.map(function (x) { return esc(x.nom) + " : " + (x.nt + "").replace(".", ",") + "/20"; }).join(" · ") + "</p>" : "") : lines) + "<p>Ce que je fais mieux qu'au début :</p>" + lines +
      "<h2>🎯 Mon objectif pour la suite</h2>" + (obj ? "<p>" + esc(obj) + "</p>" : "") + lines + "</section>"; }
  function bilanPrint(cls, only) { var it = null; try { (window.EPSL ? EPSL.items() : []).forEach(function (o) { if (!it && cmp(o.nom) === cmp(cls)) it = o; }); } catch (e) {}
    var P = only ? [only] : it ? EPSL.people(it).map(function (p) { return p.full; }).sort(function (a, b) { return a.localeCompare(b, "fr"); }) : []; if (!P.length) return;
    var go = function (L) { var link = bilLink(), qr = ""; if (link && L) { try { var q = new L.QRCode(-1, L.ECL.M); q.addData(link); q.make(); var n = q.getModuleCount(), p = ""; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) p += "M" + (c + 2) + " " + (r + 2) + "h1v1h-1z"; qr = '<svg viewBox="0 0 ' + (n + 4) + " " + (n + 4) + '" width="90" height="90"><rect width="100%" height="100%" fill="#fff"/><path d="' + p + '"/></svg>'; } catch (e) {} }
      var html = '<!doctype html><meta charset="utf-8"><title>Bilans ' + esc(cls) + '</title><style>@page{size:A4;margin:14mm}body{font:14px system-ui,sans-serif;color:#14171C}.pg{page-break-after:always;break-after:page;position:relative}.pg:last-child{page-break-after:auto}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:16px 0 6px;border-bottom:2px solid #14171C;padding-bottom:2px}.ln{border-bottom:1px solid #999;height:26px}.qr{position:absolute;top:0;right:0;text-align:center;font-size:10px}</style>' +
        P.map(function (n) { return bilanPage(n, cls).replace('<section class="pg">', '<section class="pg">' + (qr ? '<div class="qr">' + qr + "<br>Mon bilan en ligne</div>" : "")); }).join("");
      printDocH(html, "Bilan de fin de séquence · " + (only || cls)); };
    loadQR().then(go, function () { go(null); }); }
  /* ✋ appui long sur un nom d'élève, n'importe où (mode enseignant, 04/12/2026) → sa fiche ; un appui court garde son rôle habituel (absent, déplacer…) */
  (function () { var T = null, X = 0, Y = 0, fired = false;
    function idx() { var M = {}; try { (window.EPSL ? EPSL.items() : []).forEach(function (it) { EPSL.people(it).forEach(function (p) { var k = nkey(p.full); (M[k] = M[k] || []).push({ full: p.full, cls: it.nom }); }); }); } catch (e) {} return M; }
    function hit(el) { var M = null; for (var i = 0; el && i < 4; i++, el = el.parentElement) { if (el.closest && el.closest("input,textarea,select,[contenteditable]")) return null; var a = el.getAttribute && el.getAttribute("data-eps-eleve"); if (a) { var p = a.split("|"); return { full: p[0], cls: p[1] || "" }; }
        var t = (el.textContent || "").replace(/[^A-Za-zÀ-ÿ' -]+/g, " ").replace(/\s+/g, " ").trim(); if (!t || t.length > 45) continue; M = M || idx(); var L = M[nkey(t)]; if (L && L.length) { var cc = ""; try { cc = (typeof window.epsCurrentClass === "function" && (window.epsCurrentClass() || {}).nom) || ""; } catch (e) {} return L.filter(function (x) { return cmp(x.cls) === cmp(cc); })[0] || L[0]; } } return null; }
    document.addEventListener("pointerdown", function (e) { fired = false; clearTimeout(T); if (e.button > 0 || !isTeacher()) return; X = e.clientX; Y = e.clientY; var tg = e.target; T = setTimeout(function () { var h = hit(tg); if (!h) return; fired = true; try { if (navigator.vibrate) navigator.vibrate(25); } catch (x) {} ficheEleve(h.full, h.cls); }, 650); }, true);
    document.addEventListener("pointermove", function (e) { if (T && Math.abs(e.clientX - X) + Math.abs(e.clientY - Y) > 10) { clearTimeout(T); T = null; } }, true);
    ["pointerup", "pointercancel"].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(T); T = null; }, true); });
    document.addEventListener("click", function (e) { if (fired) { fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener("contextmenu", function (e) { if (isTeacher() && hit(e.target)) e.preventDefault(); }, true); })();
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-eps-eleve]"); if (!b || !isTeacher()) return; var p = String(b.getAttribute("data-eps-eleve")).split("|"); if (!p[0]) return; e.preventDefault(); e.stopPropagation(); ficheEleve(p[0], p[1] || ""); }, true);
  function searchStudents() {
    var o0 = document.getElementById("epss"); if (o0) { var q0 = o0.querySelector("#epss-q"); if (q0) q0.focus(); return; }
    var o = overlay('<div id="epss"><h3>🔍 Rechercher un élève, une leçon, un outil, un réglage</h3><input class="epsd-in" id="epss-q" placeholder="Nom d\'élève, titre de leçon, réglage…" autocomplete="off"><div id="epss-r" style="margin-top:10px"></div><div class="epsd-act"><button data-x>Fermer</button></div></div>');
    var q = o.querySelector("#epss-q"), res = o.querySelector("#epss-r"), P = [];
    try { (window.EPSL ? EPSL.items() : []).forEach(function (it) { EPSL.people(it).forEach(function (p) { P.push({ full: p.full, cls: it.nom, off: it.off || [] }); }); }); } catch (e) {}
    /* 📘 leçons de toutes les activités (eps.lecons.<dossier>.v1) : titre, séquence, numéro, classes programmées */
    var LE = []; try { Object.keys(ACTDIR).forEach(function (a) { var I = stLd("eps.lecons." + ACTDIR[a] + ".v1").items || {}; Object.keys(I).forEach(function (id) { var l = I[id]; if (!l || l.del || l.demo || !l.titre) return;
      LE.push({ a: a, dir: ACTDIR[a], titre: String(l.titre), sits: (Array.isArray(l.sits) ? l.sits : []).filter(function (x) { return x && x.t; }).map(function (x) { return { t: String(x.t), k: norm(x.t + " " + (x.th || "") + " " + (x.cons || "")) }; }), seq: String(l.seq || ""), num: String(l.num || ""), prog: (Array.isArray(l.prog) ? l.prog : []).map(function (p) { return p && p.c ? p.c + (p.at ? " le " + new Date(p.at).toLocaleDateString("fr-FR") : "") : ""; }).filter(Boolean), k: norm(l.titre + " " + (l.seq || "") + " " + ACTN[a]) }); }); }); } catch (e) {}
    function draw() {
      var t = norm(q.value); if (t.length < 2) { res.innerHTML = '<p class="m">' + P.length + " élèves dans tes listes, " + LE.length + " leçons dans tes activités, et les réglages de tes applis. Tape au moins 2 lettres.</p>"; return; }
      var W0 = t.split(" "), LL = LE.filter(function (l) { return W0.every(function (w) { return l.k.indexOf(w) >= 0; }); }).slice(0, 10);
      var lh = LL.length ? '<h4 style="margin:12px 0 6px">📘 Leçons</h4>' + LL.map(function (l) { return '<a href="' + BASE + l.dir + '/?console=lecons" style="display:block;text-decoration:none;color:inherit;border:1px solid #E6E1D6;border-radius:6px;padding:8px 12px;margin:0 0 6px"><b>' + esc(l.titre) + '</b> <span style="color:#6A6F78">· ' + esc(ACTN[l.a]) + (l.seq ? " · " + esc(l.seq) + (l.num ? " n° " + esc(l.num) : "") : "") + "</span>" + (l.prog.length ? '<div style="font-size:13px;color:#6A6F78;margin-top:2px">🗓 ' + esc(l.prog.slice(0, 4).join(" · ")) + "</div>" : "") + "</a>"; }).join("") : "";
      var CL = []; try { (window.EPSL ? EPSL.items() : []).forEach(function (it) { if (W0.every(function (w) { return norm(it.nom).indexOf(w) >= 0; })) CL.push(it.nom); }); } catch (e) {}
      var SI = []; LE.forEach(function (l) { (l.sits || []).forEach(function (st) { if (SI.length < 8 && st.k && W0.every(function (w) { return st.k.indexOf(w) >= 0; })) SI.push({ t: st.t, l: l }); }); });
      lh = (CL.length ? '<h4 style="margin:12px 0 6px">👥 Classes</h4>' + CL.slice(0, 6).map(function (c) { return '<button type="button" data-scl="' + esc(c) + '" style="display:block;width:100%;text-align:left;border:1px solid #E6E1D6;border-radius:3px;padding:10px 12px;margin:0 0 6px;background:#fff;font:700 16px system-ui">📊 ' + esc(c) + ' <span style="color:#6A6F78;font-weight:400">· bilan de la séquence, absents, élèves sans note</span></button>'; }).join("") : "") + lh +
        (SI.length ? '<h4 style="margin:12px 0 6px">🏃 Situations</h4>' + SI.map(function (x) { return '<a href="' + BASE + x.l.dir + '/?console=lecons" style="display:block;text-decoration:none;color:inherit;border:1px solid #E6E1D6;border-radius:3px;padding:8px 12px;margin:0 0 6px"><b>' + esc(x.t) + '</b> <span style="color:#6A6F78">· ' + esc(ACTN[x.l.a]) + " · " + esc(x.l.titre) + "</span></a>"; }).join("") : "");
      var W = t.split(" "), L = P.filter(function (p) { var n = norm(p.full); return W.every(function (w) { return n.indexOf(w) >= 0; }); }).slice(0, 12);
      res.innerHTML = L.length ? L.map(function (p) {
        var acts = Object.keys(ACTN).filter(function (a) { return p.off.indexOf(a) < 0; }).map(function (a) { return ACTN[a]; }), d = find(p.cls, p.full), E = evalsOf(p.full, p.cls);
        return '<div style="border:1px solid #E6E1D6;border-radius:14px;padding:10px 14px;margin:0 0 8px"><b style="font-size:18px">' + esc(p.full) + '</b> <span style="color:#6A6F78">· ' + esc(p.cls) + '</span> <button type="button" data-eps-eleve="' + esc(p.full + "|" + p.cls) + '" style="min-height:40px;padding:0 12px;border:1.5px solid #14171C;background:#fff;border-radius:3px;font:800 14px system-ui;cursor:pointer">🗂 Fiche complète</button>' +
          (d ? '<div style="color:#9C2B10;font-weight:700;margin-top:4px">🩹 ' + esc(label(d)) + "</div>" : "") +
          '<div style="color:#6A6F78;font-size:14px;margin-top:4px">Activités de la classe : ' + esc(acts.join(", ") || "aucune") + "</div>" +
          (function () { var O = window.EPSOB ? EPSOB.of(p.full, p.cls) : []; return O.length ? '<div style="font-size:14px;margin-top:4px">🎙 <b>' + O.length + " observation(s)</b>, dernière le " + new Date(O[O.length - 1].t).toLocaleDateString("fr-FR") + ' : <span style="color:#6A6F78">« ' + esc(O[O.length - 1].txt.slice(0, 140)) + " »</span></div>" : ""; })() +
          (E.length ? E.map(function (e) { return '<div style="font-size:14px;margin-top:4px">📋 <b>' + esc(e.app) + "</b> : " + (e.st === "ABS" ? "absent(e)" : e.st === "DISP" ? "dispensé(e)" : e.n + " critère(s) évalué(s)") + (e.auto ? " · auto-positionnement reçu" : "") + (e.comm ? '<div style="color:#6A6F78;margin-left:22px">« ' + esc(e.comm.slice(0, 160)) + (e.comm.length > 160 ? "…" : "") + " »</div>" : "") + "</div>"; }).join("") : '<div style="color:#6A6F78;font-size:14px;margin-top:4px">Pas encore d\'évaluation sur cette tablette.</div>') + "</div>"; }).join("")
        : (LL.length || CL.length || SI.length ? "" : '<p class="m">Aucun élève ni aucune leçon trouvés.</p>');
      res.innerHTML += lh; 
      /* ⚙ réglages de toutes les applis déjà ouvertes sur cet appareil (eps.paramdefs.v1) : intitulé, section */
      var PD = jget("eps.paramdefs.v1", {}) || {}, RG = []; Object.keys(PD).forEach(function (a) { var nm = DEMO_APPS[a]; if (!nm || !PD[a] || !Array.isArray(PD[a].defs)) return; PD[a].defs.forEach(function (d) { var k = norm((d.label || "") + " " + (d.sec || "") + " " + (d.aide || "")); if (W0.every(function (w) { return k.indexOf(w) >= 0; })) RG.push({ a: a, nm: nm, d: d }); }); });
      if (RG.length) res.innerHTML += '<h4 style="margin:12px 0 6px">⚙ Réglages</h4>' + RG.slice(0, 12).map(function (r) { return '<a href="' + BASE + r.a + "/?ouvrir=param&q=" + encodeURIComponent(q.value.trim()) + '" style="display:block;text-decoration:none;color:inherit;border:1px solid #E6E1D6;border-radius:6px;padding:8px 12px;margin:0 0 6px"><b>' + esc(String(r.d.label).slice(0, 110)) + '</b> <span style="color:#6A6F78">· ' + esc(r.nm) + " · " + esc(r.d.sec || "Général") + "</span></a>"; }).join("") + (RG.length > 12 ? '<p class="m">… et ' + (RG.length - 12) + " autres : précise ta recherche.</p>" : "");
      if (!L.length && !LL.length && RG.length) { var pm = res.querySelector("p.m"); if (pm && /Aucun/.test(pm.textContent)) pm.remove(); }
      /* 🧰 outils et pages (01/01/2027) : tout se retrouve ici, même ce qui n'a pas de tuile sur l'accueil (textes officiels, QR code, savoir-nager, console) */
      var OT = [["Textes officiels", "programmes bo notes de service circulaires referentiel afl aflp", "referentiel/#txt"], ["Savoir-nager", "attestation parcours natation asns", "natation/?asns=1"], ["QR code et lien pour les téléphones", "telephone eleves qr lien partager", "espace/"], ["Carnet de l'élève", "bilan annee objectifs", "carnet/"], ["Espace élève", "mon bilan a faire missions code telephone", "espace/"], ["Console ordinateur", "ordinateur tablettes commander", "console/"], ["Suivi et compétences", "carnet de notes competences conseil de classe cahier de textes", "referentiel/"], ["Emploi du temps", "semaine cours classes edt", "edt/"], ["Appel AS", "association sportive presents", "appel-as/"], ["Attestation numérique", "familles signature", "attestation/"], ["Traceur de schéma", "terrain dessin trajectoire", "traceur/"], ["Planche tactique", "dessin joueurs fleches", "tactique/"], ["Boîte à outils", "chrono compteur video sifflet", "boite/"], ["Tournoi", "poules montee descente ronde suisse", "tournoi/"], ["Quiz", "questions connaissances", "quiz/"], ["EVARS", "questions anonymes sexualite", "evars/"], ["CCF", "certificative epreuve notes", "ccf/"], ["Guide", "aide mode emploi", "guide/"]].filter(function (x) { var k = norm(x[0] + " " + x[1]); return W0.every(function (w) { return k.indexOf(w) >= 0; }); });
      if (OT.length && isTeacher()) res.innerHTML = '<h4 style="margin:12px 0 6px">🧰 Outils</h4>' + OT.slice(0, 6).map(function (x) { return '<a href="' + BASE + x[2] + '" data-outil style="display:flex;align-items:center;min-height:48px;text-decoration:none;color:inherit;border:1px solid #E6E1D6;border-radius:6px;padding:4px 12px;margin:0 0 6px"><b>' + esc(x[0]) + "</b></a>"; }).join("") + res.innerHTML.replace(/<p class="m">Aucun[^<]*<\/p>/, "");
      [].forEach.call(res.querySelectorAll("[data-scl]"), function (b) { b.onclick = function () { o.remove(); classeBord(b.getAttribute("data-scl")); }; }); /* après tout le reste : chaque ajout d'HTML efface les actions déjà posées */
    }
    q.oninput = draw; draw(); setTimeout(function () { q.focus(); }, 50);
    var bb = document.createElement("button"); bb.type = "button"; bb.textContent = "📝 Appréciations de bulletin"; bb.onclick = function () { o.remove(); bulletin(); };
    var bn = document.createElement("button"); bn.type = "button"; bn.textContent = "🌐 Bilans en ligne"; bn.onclick = function () { o.remove(); bilans(); };
    var act = o.querySelector(".epsd-act"); if (act) { act.insertBefore(bb, act.firstChild); act.insertBefore(bn, act.firstChild); }
  }
  /* ================= 🧪 Classe de démonstration (Réglages communs) =================
     Classe fictive attribuée à toutes les activités, fiche de leçon validée programmée dans 2 minutes dans chaque appli,
     quelques observations ; évaluations et auto-positionnements fictifs semés par eps-eval.js (Escalade, Acrosport, OrienRun).
     « Retirer » efface tout ce qui concerne la classe, partout (même ce que tu y as saisi). */
  var DEMO = "DÉMO (fictive)", DEMO_EL = ["Léa Démo", "Hugo Démo", "Inès Démo", "Tom Démo", "Sarah Démo", "Noah Démo", "Jade Démo", "Yanis Démo"];
  var DEMO_APPS = { escalade: "Escalade", relais: "Relais Vitesse", volley: "Volley-ball", badminton: "Badminton", danse: "Danse", acrosport: "Acrosport", orientation: "Course d'orientation", ccf: "CCF", crosstraining: "Cross-training", basket: "Basket-ball", biathlon: "Biathlon", natation: "Natation", tennistable: "Tennis de table", handball: "Handball", ultimate: "Ultimate", step: "Step" };
  function demoOn() { return !!jget("eps.demo.v1", null); }
  function stPutRaw(k, it) { var V = stLd(k), o = V.items[it.id]; it.u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[it.id] = it; V.pend[it.id] = it.u; try { localStorage.setItem(k, JSON.stringify(V)); } catch (e) {} }
  function demoLesson(a, nom, at) {
    return { id: "demo-" + a, demo: 1, seq: "Séquence de démonstration", num: "1", titre: "Leçon de démonstration", duree: "1 h 45", statut: "ok", ai: {}, cr: Date.now(), prog: [{ c: DEMO, at: at }],
      objM: "Enchaîner les actions clés de l'activité avec plus de précision.", objMe: "Observer un camarade et lui donner un conseil.", objS: "Respecter les règles de sécurité et les rôles.",
      but: "Réussir 3 fois de suite l'action travaillée dans la situation 1.", disp: "Classe en 4 groupes, un atelier par groupe, rotation toutes les 10 minutes.", mat: "Matériel habituel de " + nom + ", plots, chasubles, tablettes.",
      ech: "Échauffement général 8 minutes (course, mobilisation articulaire), puis 5 minutes d'échauffement spécifique par deux.",
      sits: [{ t: "Situation 1 · l'action de base", cons: "Par deux : l'un réalise l'action, l'autre observe avec la fiche. On change toutes les 5 réussites.", crQ: "5 réussites sur 8 essais.", crQl: "Action fluide, sans arrêt.", crR: "Regarder loin, s'organiser avant d'agir.", simp: "Réduire la distance ou la vitesse.", comp: "Ajouter une contrainte de temps." },
        { t: "Situation 2 · en opposition ou en enchaînement", cons: "Par groupes de 4 : enchaîner l'action dans une situation proche du jeu ou de la performance.", crQ: "3 enchaînements réussis.", crQl: "Choix adapté à la situation.", crR: "Prendre l'information avant d'agir.", simp: "Supprimer l'opposition.", comp: "Réduire l'espace ou le temps." }],
      rem: "Situation de référence : match ou épreuve complète, avec un observateur par élève.", remCr: "Réussir au moins une fois l'action travaillée dans la situation complète.", bilan: "Chacun dit ce qu'il a réussi et ce qu'il travaillera la prochaine fois." };
  }
  async function demoCreate() {
    var L = lld(), id = clsId(DEMO), it = { id: id, nom: DEMO, el: DEMO_EL.slice(), st: {}, rm: [], ts: Date.now(), man: 1, demo: 1, off: [] };
    L.items[id] = it; L.pend[id] = stamp(); L.app[id] = JSON.stringify(it); lsv(L);
    try { localStorage.setItem("eps.demo.v1", JSON.stringify({ t: Date.now() })); } catch (e) {}
    var at = Date.now() + 2 * 60000, today = new Date(), dk = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    Object.keys(DEMO_APPS).forEach(function (a) {
      stPutRaw("eps.lecons." + a + ".v1", demoLesson(a, DEMO_APPS[a], at));
      [["Hugo Démo", "Très actif, encourage ses camarades."], ["Inès Démo", "Bonne lecture de la situation, manque de vitesse dans l'exécution."], ["Tom Démo", "S'arrête souvent ; à relancer sur la situation 1."]].forEach(function (x, i) {
        stPutRaw("eps.obs.v1", { id: "demo-" + a + "-" + i, demo: 1, app: a, cls: DEMO, el: x[0], txt: x[1], raw: x[1], t: Date.now() - (3 - i) * 600000, day: dk }); });
      /* 🏁 résultats des situations notés par les élèves (bilan de séquence) : la situation 2 « pèche » */
      var V0 = [2, 2, 1, 0, 2, 2, 1, 2], V1 = [2, 1, 0, 0, 1, 2, 0, 1], V2 = [2, 1, 1, 0, 2, 1, 0, 1], cn = (window.EPSL ? EPSL.norm(DEMO) : norm(DEMO)).replace(/\s+/g, "");
      DEMO_EL.forEach(function (n, i) { if (n === "Jade Démo") return; /* absente à l'appel du jour */ var k = nkey(n), r = {}; r["demo-" + a + ":s0"] = V0[i]; r["demo-" + a + ":s1"] = V1[i]; r["demo-" + a + ":rem"] = V2[i];
        stPutRaw("eps.lecres." + a + ".v1", { id: cn + "|" + dk + "|" + k, demo: 1, cls: DEMO, day: dk, ek: k, r: r }); });
      /* 📊 évaluation de leçon du jour (participation, sérieux, thème) : reprise par la note proposée et le bulletin */
      var LE = [[3, 3, 2], [3, 2, 2], [2, 2, 1], [1, 1, 0], [3, 3, 3], [2, 3, 2], [1, 2, 1], [2, 2, 2]], el = {};
      DEMO_EL.forEach(function (n, i) { if (n !== "Jade Démo") el[nkey(n)] = { p: LE[i][0], s: LE[i][1], t: LE[i][2] }; });
      stPutRaw("eps.leceval." + a + ".v1", { id: cn + "|" + dk, demo: 1, cls: DEMO, day: dk, lec: "demo-" + a, theme: "Situation de la leçon de démonstration", el: el });
    });
    try { abSet(DEMO, ["Jade Démo"]); } catch (e) {}
    await applyLocal(); setTimeout(sync, 300);
  }
  async function demoRemove() {
    STORES.concat([{ key: "eps.obs.v1" }, { key: KC }, { key: "eps.ref.v1" }]).forEach(function (st) { var V = stLd(st.key), ch = false;
      Object.keys(V.items).forEach(function (k) { var o = V.items[k]; if (!o || o.del) return;
        if (o.demo || /^demo-/.test(k) || (o.cls && cmp(o.cls) === cmp(DEMO)) || (o.c && cmp(o.c) === cmp(DEMO))) { V.items[k] = { id: k, del: 1, u: Date.now() }; V.pend[k] = Date.now(); ch = true; } });
      if (ch) try { localStorage.setItem(st.key, JSON.stringify(V)); } catch (e) {} });
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (!/^eps\.(lecons|eval|leceval|lecres|lecroles|obsnum)\.[a-z]+\.v1$/.test(k || "")) continue; var V = stLd(k), ch = false;
      Object.keys(V.items).forEach(function (id) { var o = V.items[id]; if (o && !o.del && (o.demo || /^demo-/.test(id) || (o.c && cmp(o.c) === cmp(DEMO)) || (o.cls && cmp(o.cls) === cmp(DEMO)))) { V.items[id] = { id: id, del: 1, u: Date.now() }; V.pend[id] = Date.now(); ch = true; } });
      if (ch) try { localStorage.setItem(k, JSON.stringify(V)); } catch (e) {} }
    var L = lld(); Object.keys(L.items).forEach(function (k) { var o = L.items[k]; if (o && o.nom && cmp(o.nom) === cmp(DEMO)) { o.demo = 1; L.app[k] = JSON.stringify(o); } }); lsv(L);
    try { localStorage.removeItem("eps.demo.v1"); } catch (e) {}
    await deleteList(DEMO);
  }
  /* 🧹 classe fictive retirée toute seule (14/12/2026, proposition 7, acceptée) : sur l'accueil, en mode enseignant, quand elle a plus de `demo_jours` jours
     (7 ; 0 = jamais). Elle se recrée d'elle-même à la prochaine ouverture de la 👁 vue élève, de la leçon simulée ou des outils. */
  async function demoAuto() {
    if (!HUB || window.EPS_SIM || !isTeacher() || !demoOn()) return;
    var j = 7; try { j = +EPSP.p({ id: "demo_jours", sec: "Tablettes", label: "🧪 Retirer la classe fictive après (jours, 0 = jamais)", type: "number", def: 7 }); } catch (e) {}
    if (!(j > 0)) return; var d = jget("eps.demo.v1", null), t = d && +d.t; if (!t || Date.now() - t < j * 864e5) return;
    try { await demoRemove(); } catch (e) {} }
  if (HUB) setTimeout(function () { try { demoAuto(); } catch (e) {} }, 8000);
  /* ================= ♿ accessibilité commune (toutes les applis, y compris futures) =================
     contour de focus visible au clavier ; boutons-icônes nommés pour les lecteurs d'écran ; petites cibles agrandies ; champs sans étiquette nommés. */
  /* ⓘ moins de texte à l'écran (demande de l'enseignant) : les paragraphes d'explication longs (classes mut, lc-mut, gr-mut,
     epse-mut, m, muted, sans identifiant ni attribut data-) sont raccourcis à leur début + « ⓘ » ; un appui ouvre le texte
     entier dans une petite fenêtre. Messages d'état, champs, liens et boutons ne sont jamais touchés. Un conteneur
     [data-eps-longtext] garde ses textes entiers (fiche d'utilisation…). */
  (function tips() {
    var SEL = "p.mut,p.lc-mut,p.gr-mut,p.epse-mut,p.m,p.muted,div.lc-mut,div.mut,span.gr-mut,p.mc", LIM = 110;
    try { var st = document.createElement("style"); st.textContent = ".eps-tipb{border:0;background:none;padding:11px 10px 11px 12px;margin:-11px -6px -11px -8px;cursor:pointer;vertical-align:middle;min-height:0!important;min-width:0!important;position:relative}.eps-tipb::after{content:'';position:absolute;inset:-11px -9px}.eps-tipb i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#E6E1D6;color:#14171C;font:800 13px system-ui,sans-serif}" +
      ".eps-tipo{position:fixed;inset:0;z-index:2147483600;background:rgba(20,23,28,.35);display:flex;align-items:center;justify-content:center;padding:16px}.eps-tipo>div{background:#fff;color:#14171C;border-radius:16px;max-width:520px;width:100%;padding:16px 18px;font:16px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.25)}.eps-tipo button{margin-top:12px;min-height:42px;border-radius:10px;border:0;background:#14171C;color:#fff;font:800 15px system-ui;padding:0 18px;cursor:pointer}";
      (document.head || document.documentElement).appendChild(st); } catch (e) {}
    function plain(el) { if (el.attributes.length > 2 || el.id) return false; for (var i = 0; i < el.attributes.length; i++) { var n = el.attributes[i].name; if (n !== "class" && n !== "style") return false; }
      return !el.querySelector("a,button,input,select,textarea,label,img,svg,table,canvas,[data-msg],[contenteditable]") && !el.closest("[data-eps-longtext],.eps-tipo,[contenteditable],.epsg,.lc-st,#lc-au,#lc-st"); }
    function short(t) { var m = t.match(/^(.{25,80}?[.:!?])(\s|$)/); if (m) return m[1].replace(/\s*:$/, ""); var s = t.slice(0, 80), c = Math.max(s.lastIndexOf(", "), s.lastIndexOf(" ("), s.lastIndexOf(" ;"));
      if (c >= 30) return s.slice(0, c) + "…"; return s.slice(0, Math.max(30, s.lastIndexOf(" "))) + "…"; }
    function open(html) { var o = document.createElement("div"); o.className = "eps-tipo"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
      o.innerHTML = '<div><div class="t"></div><button type="button">OK</button></div>'; o.querySelector(".t").innerHTML = html;
      var x = function () { o.remove(); }; o.onclick = function (e) { if (e.target === o) x(); }; o.querySelector("button").onclick = x; document.body.appendChild(o); o.querySelector("button").focus(); }
    /* 🏷 CA1 à CA5, OG1 à OG5 : intitulé officiel complet au survol et d'un appui (29/11/2026, demande de l'enseignant : « les vraies appellations ») ;
       le code court reste à l'écran (peu de texte). Pris : tout élément sans enfant dont le texte est exactement « CA4 » ou « OG2 ». */
    var CAN = { CA1: "Réaliser une performance motrice maximale mesurable à une échéance donnée", CA2: "Adapter son déplacement à des environnements variés et/ou incertains", CA3: "Réaliser une prestation corporelle destinée à être vue et appréciée", CA4: "Conduire et maîtriser un affrontement individuel ou collectif pour gagner", CA5: "Réaliser et orienter son activité physique pour développer ses ressources et s'entretenir",
      OG1: "Développer sa motricité", OG2: "Savoir se préparer et s'entraîner", OG3: "Exercer sa responsabilité individuelle et au sein d'un collectif", OG4: "Construire durablement sa santé", OG5: "Accéder au patrimoine culturel" };
    function codes(root) { try { (root || document).querySelectorAll("span,b,small,td,th,em,strong,i").forEach(function (el) { if (el.dataset.epsCa || el.children.length) return; var t = (el.textContent || "").trim(); if (!CAN[t]) return;
        el.dataset.epsCa = t; if (!el.title) el.title = t + " · " + CAN[t]; if (el.closest("a,button,label")) return; el.style.cursor = "help";
        el.addEventListener("click", function (e) { e.stopPropagation(); open("<b>" + t + "</b><br>" + CAN[t]); }); }); } catch (e) {} }
    window.EPS_CA_NOMS = CAN;
    function run(root) { if (!document.documentElement.classList.contains("eps-teach")) return; /* côté élève, rien n'est caché (consignes, sécurité) */
      var L; try { L = (root || document).querySelectorAll(SEL); } catch (e) { return; }
      Array.prototype.forEach.call(L, function (el) { if (el.dataset.epsTip) return; var t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (t.length <= LIM || !plain(el)) return;
        var html = el.innerHTML; el.dataset.epsTip = "1"; el.textContent = short(t); var b = document.createElement("button"); b.type = "button"; b.className = "eps-tipb"; b.setAttribute("aria-label", "Lire l'explication"); b.title = "Lire l'explication"; b.innerHTML = "<i>i</i>";
        b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); open(html); }; el.appendChild(b); }); }
    /* 30/11/2026 (« des textes se remettent en forme », « l'ancien style puis le nouveau ») : le texte entier s'affichait, puis était raccourci
       60 ms plus tard, à chaque redessin. Maintenant raccourci dans le rappel du MutationObserver (avant que le navigateur ne dessine) : nœuds
       ajoutés, et blocs qui deviennent visibles (classe, style, hidden). Le passage périodique reste pour le reste. */
    var T = null; function soon() { if (T) return; T = setTimeout(function () { T = null; run(document); codes(document); }, 60); }
    function now(M) { var R = []; M.forEach(function (m) { if (m.type === "attributes") { if (!visMut(m)) return; var t = m.target; if (t && t.nodeType === 1 && t.querySelector && R.indexOf(t) < 0) R.push(t); return; }
        Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) R.push(n); else if (n.parentElement) R.push(n.parentElement); }); });
      R.forEach(function (n) { if (!n.isConnected) return; try { var p = n.matches && n.matches(SEL) ? n.parentNode : n; run(p); codes(p); } catch (e) {} }); }
    function start() { run(document); codes(document); try { new MutationObserver(now).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "hidden", "style", "open"] }); } catch (e) {} setInterval(soon, 2500); }
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
    window.EPSTIP = { run: run, open: open };
  })();
  /* 🕘 Roue de date / d'heure qui se fermait toute seule (29/11/2026, signalé par l'enseignant : « la fenêtre de l'heure de début de la leçon
     des fois se ferme ») : sur iPhone / iPad, le système envoie « change » à chaque cran de la roue ; l'appli redessinait alors l'écran
     et la roue disparaissait. Ce « change » est retenu tant que le champ a la main, puis envoyé une seule fois quand
     l'enseignant valide (le champ perd la main). */
  /* iPhone / iPad seulement : sur Android, « change » n'arrive qu'au « OK » de la fenêtre, déjà fermée */
  (function () { try { var ua = navigator.userAgent || ""; if (!(/iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))) return; } catch (e) { return; }
    var SEL = 'input[type="date"],input[type="time"],input[type="datetime-local"],input[type="month"],input[type="week"]';
    document.addEventListener("change", function (e) { var t = e.target; if (!t || !t.matches || !t.matches(SEL) || t._epsRel || document.activeElement !== t) return;
      e.stopImmediatePropagation(); t._epsPend = 1; }, true);
    document.addEventListener("focusout", function (e) { var t = e.target; if (!t || !t._epsPend) return; t._epsPend = 0;
      setTimeout(function () { if (!t.isConnected) return; t._epsRel = 1; try { t.dispatchEvent(new Event("change", { bubbles: true })); } finally { t._epsRel = 0; } }, 0); }, true);
  })();
  /* 📱 téléphone : la barre du haut d'une appli passe à la ligne au lieu de déborder (boutons communs, 🎙, 🔄…) */
  (function narrow() {
    function fix() { if (innerWidth >= 700) return; document.querySelectorAll("[data-eps-bar]").forEach(function (sl) { var p = sl.parentElement; for (var i = 0; p && i < 2; i++, p = p.parentElement) { var cs = getComputedStyle(p); if (cs.display.indexOf("flex") >= 0 && cs.flexDirection.indexOf("row") === 0) { if (cs.flexWrap === "nowrap") { p.style.flexWrap = "wrap"; p.style.rowGap = "6px"; } if (p.scrollWidth > p.clientWidth + 2) { p.style.flexWrap = "wrap"; } } } });
      var tb = document.getElementById("eps-teachbtn"); if (tb && tb.style.display !== "none") tb.textContent = innerWidth < 620 && HUB ? "🔓" : "🔓 Quitter"; }
    setTimeout(fix, 600); setTimeout(fix, 2000); setInterval(fix, 4000); addEventListener("resize", fix);
  })();
  (function a11y() {
    try { var st = document.createElement("style"); st.id = "eps-a11y";
      st.textContent = ":focus-visible{outline:3px solid #1F5F8B!important;outline-offset:2px!important}[data-eps-a11y-sm]{min-width:44px!important;min-height:44px!important}[data-eps-a11y-h='1'][data-eps-a11y-h][data-eps-a11y-h]{min-height:44px!important}a[data-eps-a11y-h='1']{display:inline-flex!important;align-items:center}.btn.sm,button.sm,.back{min-height:36px!important}@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;transition-duration:.01ms!important}}";
      (document.head || document.documentElement).appendChild(st); } catch (e) {}
    var NOMS = { "↑": "Monter", "↓": "Descendre", "▲": "Monter", "▼": "Descendre", "←": "Retour", "→": "Suivant", "◀": "Précédent", "▶": "Suivant", "✕": "Fermer", "×": "Fermer", "🗑": "Supprimer", "✎": "Modifier", "✏": "Modifier", "✏️": "Modifier", "🖨": "Imprimer", "🖨️": "Imprimer", "⟳": "Synchroniser", "🔍": "Rechercher", "🎙": "Dicter une observation", "🎤": "Dicter", "🔊": "Écouter", "＋": "Ajouter", "+": "Ajouter", "−": "Retirer", "-": "Retirer", "⧉": "Dupliquer", "⚙": "Réglages", "⚙️": "Réglages", "⌂": "Accueil", "📋": "Copier", "↺": "Rétablir", "↶": "Annuler", "✓": "Valider", "★": "Favori" };
    var TOUCH = false; try { TOUCH = navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches; } catch (e) {}
    var A11Y_SEL = "button,[role=button],a.btn,a.back,a.hb,a.lien44,select";
    /* éléments pas encore décidés (un bouton décidé porte data-eps-a11y-h) */
    var A11Y_SEL_NEW = "button:not([data-eps-a11y-h]),[role=button]:not([data-eps-a11y-h]),a.btn:not([data-eps-a11y-h]),a.back:not([data-eps-a11y-h]),select:not([data-eps-a11y-h])";
    /* 30/11/2026 (« le texte bouge quand on touche Accueil ») : un écran redessiné montrait ses petits boutons à 40 px, puis ce passage
       (toutes les 1,5 s) les passait à 44 px et tout descendait. Les boutons ajoutés sont maintenant traités tout de suite (MutationObserver,
       avant l'affichage) ; le passage périodique reste pour le reste. */
    /* décide sans rien écrire (lectures seulement), puis applique : pas de recalcul de mise en page entre deux boutons */
    function dec(b) { var w = [];
      if (b.tagName === "SELECT") { if (TOUCH && !b.hasAttribute("data-eps-a11y-h") && !b.multiple) { var rs = b.getBoundingClientRect(); if (rs.height >= 16 && rs.height < 43.5) w.push(["data-eps-a11y-h", "1"]); } return w; }
      if (!b.offsetParent) return w; var txt = (b.innerText || "").trim(), letters = txt.replace(/[^A-Za-zÀ-ÿ0-9]/g, "");
      if (!letters && !b.getAttribute("aria-label")) { var n = b.title || NOMS[txt] || NOMS[txt.replace(/️/g, "")]; if (n) w.push(["aria-label", n]); }
      var r = null; if (!letters && !b.hasAttribute("data-eps-a11y-sm")) { r = b.getBoundingClientRect(); if (r.width && (r.width < 32 || r.height < 32)) w.push(["data-eps-a11y-sm", ""]); }
      /* écran tactile (tablette, téléphone) : aucun bouton de moins de 44 px de haut (demande de l'enseignant, 27/11/2026) ; les boutons posés à un endroit précis (plan, carte) et les ⓘ ne bougent pas */
      if (TOUCH && !b.hasAttribute("data-eps-a11y-h")) { var r2 = r || b.getBoundingClientRect(); if (r2.height >= 16 && r2.height < 43.5) { var cs = getComputedStyle(b), ok = cs.position !== "absolute" && cs.position !== "fixed" && !/eps-tipb/.test(b.className) && !b.closest("svg,[data-eps-compact]"); w.push(["data-eps-a11y-h", ok ? "1" : "0"]); } }
      return w; }
    function many(L) { var D = []; for (var i = 0; i < L.length; i++) { try { D.push(dec(L[i])); } catch (e) { D.push([]); } }
      for (var k = 0; k < L.length; k++) D[k].forEach(function (a) { L[k].setAttribute(a[0], a[1]); }); }
    var CK_SEL = "input[type=checkbox]:not([data-eps-a11y-c]),input[type=radio]:not([data-eps-a11y-c])";
    function manyC(L) { var D = []; for (var i = 0; i < L.length; i++) { var f = L[i], r = f.getBoundingClientRect(); D.push(!r.width ? -1 : r.width < 24 && r.height < 24 && +getComputedStyle(f).opacity > .2 && !f.closest("[data-eps-compact]") ? 1 : 0); }
      for (var k = 0; k < L.length; k++) { if (D[k] < 0) continue; var g = L[k]; g.setAttribute("data-eps-a11y-c", "1"); if (D[k]) { g.style.width = "26px"; g.style.height = "26px"; g.style.flex = "none"; } } }
    try { new MutationObserver(function (M) { var L = [], C = []; for (var i = 0; i < M.length; i++) { var N = M[i].addedNodes; for (var k = 0; k < N.length; k++) { var n = N[k]; if (n.nodeType !== 1) continue;
        try { if (n.matches(A11Y_SEL)) L.push(n); var Q = n.querySelectorAll(A11Y_SEL); for (var q = 0; q < Q.length; q++) L.push(Q[q]);
          if (n.matches(CK_SEL)) C.push(n); var Q2 = n.querySelectorAll(CK_SEL); for (var q2 = 0; q2 < Q2.length; q2++) C.push(Q2[q2]); } catch (e) {} } }
        /* 30/11/2026 : un onglet déjà construit mais caché qui devient visible (classe, style, hidden) : ses boutons sont traités avant l'affichage
           (avant : au passage suivant, jusqu'à 1,5 s plus tard, et tout descendait de quelques pixels) */
        for (var a = 0; a < M.length; a++) { if (!visMut(M[a])) continue; var tg = M[a].target; if (!tg || tg.nodeType !== 1 || !tg.offsetParent && tg !== document.body) continue;
          try { var Q3 = tg.querySelectorAll(A11Y_SEL_NEW); for (var q3 = 0; q3 < Q3.length; q3++) if (L.indexOf(Q3[q3]) < 0) L.push(Q3[q3]); } catch (e) {} }
        if (L.length) many(L); if (C.length) try { manyC(C); } catch (e) {} }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "hidden", "style", "open"] }); } catch (e) {}
    function pass() {
      try { many(document.querySelectorAll(A11Y_SEL));
        /* cases à cocher et boutons radio visibles de moins de 24 px : agrandis à 26 px (tour des écrans élèves du 28/11/2026 : cases de 13 et 22 px en Badminton et Volley) */
        manyC(document.querySelectorAll(CK_SEL));
        document.querySelectorAll("input:not([type=hidden]),select,textarea").forEach(function (f) {
          if (f.getAttribute("aria-label") || f.getAttribute("aria-labelledby") || (f.labels && f.labels.length) || f.placeholder || f.title) return;
          var pv = f.previousElementSibling, t = pv && /LABEL|SPAN|B|STRONG|DIV|SMALL/.test(pv.tagName) ? (pv.innerText || "").trim() : "";
          if (!t) { var c = f.closest("td,th,.field,.row,div"); var h = c && c.querySelector("label,b,strong,span"); t = h && h !== f ? (h.innerText || "").trim() : ""; }
          if (t) f.setAttribute("aria-label", t.slice(0, 80)); }); } catch (e) {}
    }
    setInterval(pass, 1500); pass(); /* 30/11/2026 : premier passage tout de suite (avant : 0,4 s après l'ouverture, boutons de la barre 40 → 44 px sous les yeux) */
  })();
  /* ================= 🧪 SIMULATION (bac à sable) =================
     Entrer : toutes les données de la tablette (localStorage + base d'OrienRun) sont mises de côté dans IndexedDB « eps-sim »,
     le partage est coupé (garde d'eps-lists.js), une classe fictive est créée ; on circule librement, en enseignant ou en élève.
     Quitter : la tablette retrouve exactement ses données d'avant. Rien de la simulation n'est partagé ni gardé. */
  function idb(name, ver, up) { return new Promise(function (res, rej) { var r = indexedDB.open(name, ver); if (up) r.onupgradeneeded = function () { up(r.result); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function tx(db, st, mode, f) { return new Promise(function (res, rej) { var t = db.transaction(st, mode), out = f(t); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { rej(t.error); }; }); }
  async function idbDump(name) { var db; try { db = await idb(name); } catch (e) { return null; } var out = {}, S = Array.prototype.slice.call(db.objectStoreNames);
    for (var i = 0; i < S.length; i++) { out[S[i]] = await new Promise(function (res) { var o = [], t = db.transaction(S[i], "readonly"), c = t.objectStore(S[i]).openCursor(); c.onsuccess = function () { var x = c.result; if (x) { o.push([x.primaryKey, x.value]); x.continue(); } else res(o); }; c.onerror = function () { res(o); }; }); }
    db.close(); return out; }
  async function idbLoad(name, dump) { if (!dump) return; var db; try { db = await idb(name); } catch (e) { return; }
    var S = Array.prototype.slice.call(db.objectStoreNames).filter(function (x) { return dump[x]; });
    for (var i = 0; i < S.length; i++) await tx(db, S[i], "readwrite", function (t) { var st = t.objectStore(S[i]); st.clear(); dump[S[i]].forEach(function (kv) { try { st.keyPath ? st.put(kv[1]) : st.put(kv[1], kv[0]); } catch (e) {} }); });
    db.close(); }
  function simDb() { return idb("eps-sim", 1, function (db) { db.createObjectStore("snap"); }); }
  async function simEnter(next) {
    if (window.EPS_SIM) return;
    var ls = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    var snap = { t: Date.now(), ls: ls, ori: await idbDump("orienrun") };
    var db = await simDb(); await tx(db, "snap", "readwrite", function (t) { t.objectStore("snap").put(snap, "snap"); });
    var back = await tx(db, "snap", "readonly", function (t) { return t.objectStore("snap").get("snap"); }); db.close();
    if (!back || Object.keys(back.ls || {}).length !== Object.keys(ls).length) { alert("Impossible de mettre tes données de côté : simulation annulée (rien n'a changé)."); return; }
    localStorage.setItem("eps.sim.v1", JSON.stringify({ t: Date.now(), init: 1, next: next || null }));
    localStorage.setItem("eps.teach.until", String(Date.now() + 12 * 3600e3));
    location.reload();
  }
  async function simExit() {
    var db = await simDb(), snap = await tx(db, "snap", "readonly", function (t) { return t.objectStore("snap").get("snap"); });
    if (!snap || !snap.ls) { db.close(); if (!confirm("Aucune copie de tes données n'a été trouvée. Quitter quand même la simulation (les données actuelles de la tablette restent) ?")) return; localStorage.removeItem("eps.sim.v1"); location.reload(); return; }
    localStorage.clear(); Object.keys(snap.ls).forEach(function (k) { try { localStorage.setItem(k, snap.ls[k]); } catch (e) {} });
    await idbLoad("orienrun", snap.ori);
    await tx(db, "snap", "readwrite", function (t) { t.objectStore("snap").delete("snap"); }); db.close();
    location.reload();
  }
  function simBar() {
    if (!window.EPS_SIM || document.getElementById("eps-simbar")) return;
    var b = document.createElement("div"); b.id = "eps-simbar"; b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483400;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 100px);background:repeating-linear-gradient(135deg,#FFB020 0 14px,#FFC54D 14px 28px);color:#14171C;border:2px solid #14171C;border-radius:16px;padding:6px 8px;font:800 14px system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25)";
    var t = isTeacher();
    b.innerHTML = '<span style="background:#fff;border-radius:10px;padding:4px 8px">🧪 SIMULATION · rien n\'est partagé ni gardé</span>' +
      '<button type="button" data-r style="height:38px;border-radius:10px;border:2px solid #14171C;background:#fff;font:800 14px system-ui;padding:0 10px">' + (t ? "👁 Passer en élève" : "🎓 Passer en enseignant") + '</button>' +
      '<button type="button" data-q style="height:38px;border-radius:10px;border:2px solid #14171C;background:#14171C;color:#fff;font:800 14px system-ui;padding:0 10px">⏹ Quitter la simulation</button>';
    b.querySelector("[data-r]").onclick = function () { if (isTeacher()) localStorage.setItem("eps.teach.until", "0"); else localStorage.setItem("eps.teach.until", String(Date.now() + 12 * 3600e3)); location.reload(); };
    b.querySelector("[data-q]").onclick = function () { if (confirm("Quitter la simulation ? Tout ce que tu as fait pendant la simulation est effacé et la tablette retrouve ses vraies données.")) simExit(); };
    document.body.appendChild(b);
  }
  async function simBoot() {
    if (!window.EPS_SIM) return; simBar();
    var F = jget("eps.sim.v1", {}); if (!F.init) return;
    F.init = 0; localStorage.setItem("eps.sim.v1", JSON.stringify(F));
    try { await demoCreate(); } catch (e) {}
    if (!F.next) setTimeout(function () { alert("🧪 Simulation lancée.\n\nLa classe « " + DEMO + " » (8 élèves fictifs) est dans toutes les applis, avec une fiche de leçon, des observations et des évaluations. Circule librement, passe en élève avec le bandeau en bas à gauche, puis « Quitter la simulation » : tes vraies données reviennent telles quelles."); }, 300);
  }
  /* ================= 🌐 Bilans en ligne (codes personnels, page « Mon bilan ») =================
     Code personnel de 6 caractères par élève (commun à toutes les applis, partagé entre tablettes : eps.codes.v1).
     Chaque fiche PDF est chiffrée AVEC LE CODE DE L'ÉLÈVE (PBKDF2 + AES-GCM) puis déposée sur le script commun (feuille « Bilans ») :
     sans le code, personne (ni le script) ne peut la lire. Lien unique à envoyer par Pronote : …/mon-bilan/#s=<script>. */
  var KC = "eps.codes.v1", ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  /* 🙋 appel du jour, commun à toutes les applis et tablettes : eps.appel.v1 (abs|), id = classe|jour → {cls, day, abs:[noms complets], at}.
     Les applis en tiennent compte : groupes (travail, rangement), matériel pour les présents, évaluation de leçon, élèves proposés sur les tablettes. */
  var KAB = "eps.appel.v1";
  STORES.push({ pre: "abs|", key: KAB });
  /* ⚠ Élèves à surveiller (13/12/2026, demande de l'enseignant : « alerte élève décroché », pour l'enseignant seulement) : d'après les appels partagés
     (eps.appel.v1) des 6 dernières leçons de la classe : absent au moins 3 fois, ou absent aux 2 dernières ; dispense en cours depuis plus de 14 jours.
     Seuils réglables (paramètres communs « surv_abs », « surv_disp_j »). Affiché dans « À faire » de l'accueil, pour les cours du jour. */
  function decroches(cls) { var I = stLd(KAB).items, c = cmp(cls), L = [], R = [], nA = 3, nJ = 14;
    try { nA = +EPSP.p({ id: "surv_abs", sec: "Alertes", label: "⚠ À surveiller : absences sur les 6 dernières leçons (0 = jamais)", type: "number", def: 3 }); nJ = +EPSP.p({ id: "surv_disp_j", sec: "Alertes", label: "⚠ À surveiller : dispense en cours depuis (jours, 0 = jamais)", type: "number", def: 14 }); } catch (e) {}
    Object.keys(I).forEach(function (k) { var o = I[k]; if (o && !o.del && o.day && cmp(o.cls || k.split("|")[0]) === c && o.day <= today()) L.push(o); });
    L.sort(function (a, b) { return a.day < b.day ? 1 : -1; }); L = L.slice(0, 6); if (!L.length) return R;
    var N = {}; L.forEach(function (o, i) { (o.abs || []).forEach(function (n) { var x = N[n] = N[n] || { n: n, a: 0, d: [] }; x.a++; x.d.push(i); }); });
    Object.keys(N).forEach(function (n) { var x = N[n], why = []; if (nA > 0 && x.a >= nA) why.push("absent " + x.a + " fois sur les " + L.length + " dernières leçons"); else if (L.length >= 2 && x.d.indexOf(0) >= 0 && x.d.indexOf(1) >= 0) why.push("absent aux 2 dernières leçons");
      if (why.length) R.push({ n: n, why: why }); });
    try { if (nJ > 0) Object.keys(D.items || {}).forEach(function (k) { var o = D.items[k]; if (!o || o.del || cmp(o.classe) !== c || !o.du || o.du > today() || (o.au && o.au < today())) return; var j = Math.round((new Date(today() + "T12:00") - new Date(o.du + "T12:00")) / 864e5); if (j < nJ) return;
        var x = R.filter(function (r) { return cmp(r.n) === cmp(o.nom); })[0], t = "dispensé depuis " + j + " jours" + (o.au ? " (jusqu'au " + o.au.split("-").reverse().slice(0, 2).join("/") + ")" : ""); if (x) x.why.push(t); else R.push({ n: o.nom, why: [t] }); }); } catch (e) {}
    return R.slice(0, 8); }
  window.epsDecroches = decroches;
  function abGet(c, d) { var o = stLd(KAB).items[cmp(c) + "|" + (d || today())]; return o && !o.del ? o : null; }
  function abSet(c, abs) { stPutRaw(KAB, { id: cmp(c) + "|" + today(), cls: c, day: today(), abs: (abs || []).slice(), at: Date.now() }); clearTimeout(timer); timer = setTimeout(sync, 1500); }
  function abIs(c, n, d) { var o = abGet(c, d), k = nkey(n); return !!o && (o.abs || []).some(function (x) { return nkey(x) === k; }); }
  STORES.push({ pre: "cd|", key: KC });
  STORES.push({ pre: "pa|", key: "eps.param.v1" });
  STORES.push({ pre: "av|", key: "eps.avis.v1" }, { pre: "rm|", key: "eps.remed.v1" }, { pre: "nv|", key: "eps.niv.v1" }, { pre: "gh|", key: "eps.grphist.v1" }, { pre: "cs|", key: "eps.console.v1" });
  STORES.push({ pre: "cc|", key: "eps.ccfcfg.v1" }); /* 🎯 réglages CCF des évaluations (eps-eval.js) */ /* 🎛 paramètres des applis (EPSP, eps-lists.js) */
  function codeId(cls, full) { return cmp(cls) + "|" + nkey(full); }
  function codeGet(cls, full) { var o = stLd(KC).items[codeId(cls, full)]; return o && !o.del ? o : null; }
  function codePut(o) { var V = stLd(KC), old = V.items[o.id]; o.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[o.id] = o; V.pend[o.id] = o.u; try { localStorage.setItem(KC, JSON.stringify(V)); } catch (e) {} if (window.EPSD) EPSD.syncSoon(); }
  /* code élève : tiré au hasard ET jamais déjà pris (ni code actuel ni ancien code d'un autre élève), sinon deux élèves partageraient un espace */
  function codesPris() { var I = stLd(KC).items, P = {}; Object.keys(I).forEach(function (k) { var o = I[k]; if (o && !o.del) { if (o.c) P[o.c] = k; if (o.old) P[o.old] = P[o.old] || k; } }); return P; }
  function newCode() { var P = codesPris(), c = ""; for (var t = 0; t < 50; t++) { var r = crypto.getRandomValues(new Uint8Array(6)); c = ""; r.forEach(function (x) { c += ALPH[x % ALPH.length]; }); if (!P[c]) return c; } return c; }
  /* deux élèves avec le même code (créés au même moment sur deux tablettes avant la synchro) : le plus récent reçoit un nouveau code */
  function codesUniques() { var I = stLd(KC).items, vu = {}, refaits = [];
    Object.keys(I).map(function (k) { return I[k]; }).filter(function (o) { return o && !o.del && o.c; }).sort(function (a, b) { return (a.u || 0) - (b.u || 0); })
      .forEach(function (o) { if (vu[o.c] && vu[o.c] !== o.id) { var n = codeFor(o.cls, o.n, true); refaits.push(o.n + " (" + o.cls + ") : " + n.c); } else vu[o.c] = o.id; });
    if (refaits.length) try { toastHub("🔑 Code en double corrigé : " + refaits.join(" · ") + ". Donne-lui ce nouveau code."); } catch (e) {}
    return refaits; }
  function codeFor(cls, full, renew) { var o = codeGet(cls, full); if (o && !renew) return o; o = { id: codeId(cls, full), cls: cls, n: full, c: newCode(), pub: (o && o.pub) || {}, old: o ? o.c : "" }; codePut(o); return o; }
  function b64url(u8) { var x = ""; for (var i = 0; i < u8.length; i += 0x8000) x += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(x).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function bilHid(code) { return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("eps-bilan|" + code)))).slice(0, 22); }
  async function bilKey(code, hid) { var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: new TextEncoder().encode("eps-bilan|" + hid), iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]); }
  async function bilPack(code, obj) { var hid = await bilHid(code), k = await bilKey(code, hid), iv = crypto.getRandomValues(new Uint8Array(12));
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, new TextEncoder().encode(JSON.stringify(obj)))), all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    var t = b64url(all), parts = []; for (var i = 0; i < t.length; i += 40000) parts.push(t.slice(i, i + 40000)); return { hid: hid, parts: parts }; }
  /* ================= ☀ Contraste fort (soleil), pour tous : gardé sur la tablette (eps.fort) =================
     Filtre posé sur <html> (la racine : les fenêtres en position fixe ne bougent pas), bouton ☀ dans la barre commune et sur « Choisis ta classe ». */
  function fortOn() { try { return localStorage.getItem("eps.fort") === "1"; } catch (e) { return false; } }
  function fortApply() { var on = fortOn(); document.documentElement.classList.toggle("eps-fort", on); Array.prototype.forEach.call(document.querySelectorAll(".eps-fortb"), function (b) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.style.background = on ? "#FFD54A" : "none"; b.style.color = on ? "#14171C" : (b.closest(".epsg-hd") ? "#D5D8DE" : ""); }); }
  /* 🌙 thème sombre (28/11/2026 : la console le soir) : inversion douce des couleurs posée sur <html>, photos, vidéos et dessins remis à l'endroit ; gardé sur l'appareil (eps.nuit) */
  /* 05/12/2026 (proposition acceptée) : eps.nuit = "1" sombre · "0" clair · "auto" selon l'heure (eps.nuit.h, « 19-7 » par défaut) · "sys" comme l'appareil.
     Revu chaque minute ; un appui sur 🌙 / 🌞 repasse en choix fixe. */
  function nuitMode() { try { return localStorage.getItem("eps.nuit") || "0"; } catch (e) { return "0"; } }
  function nuitH() { var m = /^(\d{1,2})-(\d{1,2})$/.exec((function () { try { return localStorage.getItem("eps.nuit.h") || ""; } catch (e) { return ""; } })()); return m ? [+m[1], +m[2]] : [19, 7]; }
  function nuitOn() { var m = nuitMode(); if (m === "1") return true; if (m === "auto") { var h = new Date().getHours(), H = nuitH(); return H[0] > H[1] ? (h >= H[0] || h < H[1]) : (h >= H[0] && h < H[1]); }
    if (m === "sys") { try { return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) { return false; } } return false; }
  setInterval(function () { try { if (/^(auto|sys)$/.test(nuitMode()) && document.documentElement.classList.contains("eps-nuit") !== nuitOn()) nuitApply(); } catch (e) {} }, 60000);
  try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (nuitMode() === "sys") nuitApply(); }); } catch (e) {}
  window.addEventListener("storage", function (e) { if (e.key === "eps.nuit" || e.key === "eps.nuit.h") nuitApply(); if (e.key === "eps.fort") try { fortApply(); } catch (x) {} });
  function nuitApply() { var on = nuitOn(); document.documentElement.classList.toggle("eps-nuit", on); Array.prototype.forEach.call(document.querySelectorAll(".eps-nuitb"), function (b) { b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "🌞" : "🌙"; b.title = on ? "Revenir au thème clair" : "Thème sombre (le soir)"; }); }
  setTimeout(function () { try { EPSP.p({ id: "style_terrain", sec: "Affichage", label: "🏟 Style « Terrain » sur toutes les tablettes (1 = oui, 0 = style d'avant)", type: "number", def: 1 }); } catch (e) {} }, 1200);
  function dispBtn() { var b = document.createElement("button"); b.type = "button"; b.className = "epsb eps-dispb"; b.textContent = "🔆"; b.title = "Affichage : contraste fort (soleil), thème sombre"; b.setAttribute("aria-label", b.title);
    b.onclick = function (e) { e.stopPropagation(); var o = overlay('<h2 style="margin:0 0 10px">🔆 Affichage</h2><div style="display:grid;gap:10px"><button class="epsd-b2" data-f style="min-height:56px;font-size:18px"></button><div data-n style="display:grid;grid-template-columns:repeat(4,1fr);gap:0"></div><div data-ess style="display:grid;grid-template-columns:1fr 1fr;gap:0"></div><div data-sty style="display:grid;grid-template-columns:1fr 1fr;gap:0"></div></div><div class="epsd-act"><button data-x>Fermer</button></div>');
      /* 🏟 style « Terrain » ou style d'avant (01/01/2027, demande de l'enseignant : « mais sauvegarde ») : sur cet appareil, pour l'enseignant */
      var bs = o.querySelector("[data-sty]"); if (window.EPSSOL && isTeacher()) { bs.innerHTML = [[1, "Style Terrain"], [0, "Style d'avant"]].map(function (x, i) { var a = !!x[0] === !!EPSSOL.on; return '<button type="button" data-st="' + x[0] + '" aria-pressed="' + a + '" style="min-height:56px;font:800 15px system-ui;border:1.5px solid ' + (a ? "#14171C" : "#C9C4B8") + ";background:" + (a ? "#14171C" : "#fff") + ";color:" + (a ? "#fff" : "#14171C") + ";margin-left:" + (i ? "-1.5px" : "0") + ';cursor:pointer">' + x[1] + "</button>"; }).join("");
        bs.onclick = function (ev) { var t = ev.target.closest("[data-st]"); if (t && (t.dataset.st === "1") !== !!EPSSOL.on) EPSSOL.mettre(t.dataset.st === "1"); }; } else bs.style.display = "none";
      /* Mode complet / Mode essentiel (06/12/2026) : seulement dans l'espace enseignant d'une activité (eps-shell.js window.epsEss) */
      var be = o.querySelector("[data-ess]"), essLab = function () { if (!window.epsEss || !document.documentElement.classList.contains("epst-on")) { be.style.display = "none"; return; } var on = epsEss.on();
        be.innerHTML = [[0, "Mode complet", "tout est visible"], [1, "Mode essentiel", "le quotidien seulement"]].map(function (x, i) { var a = !!x[0] === on; return '<button type="button" data-em="' + x[0] + '" aria-pressed="' + a + '" style="min-height:56px;font:800 15px system-ui;line-height:1.2;border:1.5px solid ' + (a ? "#14171C" : "#C9C4B8") + ";background:" + (a ? "#14171C" : "#fff") + ";color:" + (a ? "#fff" : "#14171C") + ";border-radius:" + (i ? "0 4px 4px 0" : "4px 0 0 4px") + ";margin-left:" + (i ? "-1.5px" : "0") + ';cursor:pointer">' + x[1] + '<small style="display:block;font-weight:600;opacity:.8">' + x[2] + "</small></button>"; }).join(""); };
      essLab(); be.onclick = function (ev) { var t = ev.target.closest("[data-em]"); if (!t || !window.epsEss) return; epsEss.set(t.dataset.em === "1"); essLab(); };
      var bf = o.querySelector("[data-f]"), bn = o.querySelector("[data-n]"), lab = function () { bf.textContent = "☀ Contraste fort (soleil) : " + (fortOn() ? "activé" : "désactivé"); var M = nuitMode(); bn.innerHTML = [["0", "☀ Clair"], ["1", "🌙 Sombre"], ["auto", "🕖 Selon l'heure"], ["sys", "📱 Comme l'appareil"]].map(function (x, i) { var on = M === x[0]; return '<button type="button" data-nm="' + x[0] + '" aria-pressed="' + on + '" style="min-height:52px;font:700 14px system-ui;border:1.5px solid ' + (on ? "#14171C" : "#C9C4B8") + ";background:" + (on ? "#14171C" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ";border-radius:" + (i === 0 ? "4px 0 0 4px" : i === 3 ? "0 4px 4px 0" : "0") + ";margin-left:" + (i ? "-1.5px" : "0") + ';cursor:pointer">' + x[1] + "</button>"; }).join(""); };
      lab(); bf.onclick = function () { try { localStorage.setItem("eps.fort", fortOn() ? "0" : "1"); } catch (er) {} fortApply(); lab(); }; bn.onclick = function (ev) { var t = ev.target.closest("[data-nm]"); if (!t) return; try { localStorage.setItem("eps.nuit", t.dataset.nm); } catch (er) {} nuitApply(); lab(); }; };
    return b; }
  function nuitBtn() { var b = document.createElement("button"); b.type = "button"; b.className = "epsb eps-nuitb"; b.setAttribute("aria-label", "Thème sombre ou clair"); b.textContent = "🌙";
    b.onclick = function (e) { e.stopPropagation(); try { localStorage.setItem("eps.nuit", nuitOn() ? "0" : "1"); } catch (er) {} nuitApply(); }; return b; }
  try { var nst = document.createElement("style"); nst.textContent = "html.eps-nuit{filter:invert(.9) hue-rotate(180deg);background:#fff}html.eps-nuit.eps-fort{filter:invert(.92) hue-rotate(180deg) contrast(1.12) saturate(1.2)}html.eps-nuit img,html.eps-nuit video,html.eps-nuit canvas,html.eps-nuit picture,html.eps-nuit iframe,html.eps-nuit [data-eps-noinv]{filter:invert(1) hue-rotate(180deg)}"; document.head.appendChild(nst); nuitApply(); } catch (e) {}
  /* 🔍 chercher partout (enseignant) : bouton 🔍 de la barre commune (#eps-find), et Ctrl+K / ⌘K sur ordinateur, depuis n'importe quelle appli */
  document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "k" || e.key === "K") && isTeacher()) { e.preventDefault(); searchStudents(); } });
  /* ▤ Plus de liste déroulante Android (04/12/2026, demande de l'enseignant ; charte : pas de listes déroulantes) : un appui sur une liste
     <select> ouvre une fenêtre de boutons collés, au-dessus de tout (groupes <optgroup> en intertitres, choix en cours coloré) ;
     le choix est écrit dans la liste et les événements input / change partent comme avant : rien à changer dans les applis.
     Exceptions : listes multiples, désactivées, ou marquées data-eps-native. */
  (function () { if (window.EPSSELP) return; /* 11/12/2026 : installé par eps-lists.js (aussi sur les pages sans eps-home.js) */ var last = 0;
    function lab(sel) { var t = sel.getAttribute("aria-label") || sel.title || ""; if (!t && sel.id) { var l = document.querySelector('label[for="' + sel.id + '"]'); if (l) t = l.textContent; }
      if (!t) { var p = sel.previousElementSibling; if (p && /^(LABEL|B|SPAN|H3|H4|SMALL)$/.test(p.tagName)) t = p.textContent; } if (!t && sel.options[0] && sel.options[0].value === "") t = sel.options[0].textContent; return String(t || "Choisir").replace(/[:…]+\s*$/, "").trim(); }
    function open(sel) { var o = document.getElementById("eps-selp"); if (o) o.remove(); o = document.createElement("div"); o.id = "eps-selp";
      o.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(20,23,28,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif";
      var h = '<div role="dialog" aria-modal="true" style="background:#fff;color:#14171C;max-width:640px;width:100%;max-height:86vh;overflow:auto;border-radius:4px;padding:14px 16px;border-top:5px solid #14171C"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><b style="flex:1;font-size:18px">' + esc(lab(sel)) + '</b><button type="button" data-x style="min-height:44px;padding:0 14px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font:700 15px system-ui">✕ Fermer</button></div>';
      var grp = null, body = "";
      [].forEach.call(sel.options, function (op, i) { if (op.hidden) return; var g = op.parentNode && op.parentNode.tagName === "OPTGROUP" ? op.parentNode.label : null;
        if (g !== grp) { grp = g; if (g) body += '<div style="font:800 13px system-ui;color:#6A6F78;margin:10px 0 4px;text-transform:uppercase">' + esc(g) + "</div>"; }
        var on = i === sel.selectedIndex; body += '<button type="button" data-i="' + i + '"' + (op.disabled ? " disabled" : "") + ' style="display:block;width:100%;text-align:left;min-height:50px;padding:8px 14px;margin:0 0 -1.5px;border:1.5px solid ' + (on ? "#14171C" : "#E6E1D6") + ";background:" + (on ? "#14171C" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';font:700 16px system-ui;border-radius:0;cursor:pointer;opacity:' + (op.disabled ? ".45" : "1") + '">' + (on ? "✓ " : "") + esc(op.textContent) + "</button>"; });
      o.innerHTML = h + body + "</div>"; document.body.appendChild(o);
      o.onclick = function (e) { var b = e.target.closest && e.target.closest("button"); if (e.target === o || (b && b.hasAttribute("data-x"))) { o.remove(); return; } if (!b || !b.hasAttribute("data-i")) return;
        var i = +b.getAttribute("data-i"); o.remove(); if (i === sel.selectedIndex) return; sel.selectedIndex = i;
        try { sel.dispatchEvent(new Event("input", { bubbles: true })); } catch (er) {} try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (er) {} };
      var cur = o.querySelector('[data-i="' + sel.selectedIndex + '"]'); if (cur) try { cur.scrollIntoView({ block: "center" }); } catch (e) {} }
    function ok(t) { var sel = t && t.closest && t.closest("select"); return sel && !sel.multiple && !sel.disabled && !sel.hasAttribute("data-eps-native") && sel.options.length ? sel : null; }
    ["mousedown", "pointerdown", "touchend", "click"].forEach(function (ev) { document.addEventListener(ev, function (e) { var sel = ok(e.target); if (!sel) return; if (ev !== "pointerdown" || e.pointerType === "mouse") e.preventDefault();
      if (ev === "click" || ev === "touchend" || ev === "mousedown") { if (Date.now() - last < 500) return; last = Date.now(); try { sel.blur(); } catch (er) {} open(sel); } }, { capture: true, passive: false }); });
    document.addEventListener("keydown", function (e) { var sel = ok(e.target); if (sel && (e.key === " " || e.key === "Enter" || e.key === "ArrowDown" && e.altKey)) { e.preventDefault(); open(sel); } }, true);
    window.EPSSELP = { open: open }; })();
  /* 🙈 classe DÉMO (fictive) cachée côté enseignant (04/12/2026, demande de l'enseignant : « dans la liste des élèves ou la sélection des classes,
     je ne veux pas voir la classe démo ») : hors 👁 Vue élève et simulation, ses <option> et ses boutons de choix de classe sont masqués dans
     toutes les applis ; si elle était la classe ouverte, l'appli repasse sur une vraie classe. window.epsHideDemo() → vrai quand on la cache. */
  window.epsHideDemo = function () { if (window.EPS_VUE_ELEVE || window.EPS_SIM || /[?&]vue=eleve\b/.test(location.search)) return false; try { if (EPSD.sim && EPSD.sim.on && EPSD.sim.on()) return false; } catch (e) {} try { return !!isTeacher(); } catch (e) { return false; } };
  (function () { var RX = /^\s*(🎓\s*)?D[ÉE]MO \(fictive\)/i, busy = 0, did = 0;
    function run() { busy = 0; if (!window.epsHideDemo()) return;
      [].forEach.call(document.querySelectorAll("option"), function (o) { if (RX.test(o.textContent) && !o.selected) o.hidden = true; });
      var AR = {}; try { if (!/\/(carnet|referentiel)\//.test(location.pathname)) window.epsArch().forEach(function (n) { AR[norm(n)] = 1; }); } catch (e) {}
      if (Object.keys(AR).length) { [].forEach.call(document.querySelectorAll("option"), function (o) { if (AR[norm((o.textContent || "").replace(/^[^\wÀ-ÿ]+/, ""))] && !o.selected) o.hidden = true; });
        [].forEach.call(document.querySelectorAll("button,.tile,.tuile,.chip"), function (b) { if (b.closest("#eps-selp,[data-fa],.epsd-ov")) return; if (AR[norm((b.textContent || "").replace(/^[^\wÀ-ÿ]+/, "").trim())] && b.style.display !== "none") b.style.display = "none"; }); }
      [].forEach.call(document.querySelectorAll("button,.tile,.tuile,.chip"), function (b) { if (b.closest("#eps-selp,.epsg-sim,[data-eps-demo]")) return; var t = (b.textContent || "").trim(); if (RX.test(t) && t.replace(RX, "").length < 40 && b.style.display !== "none") b.style.display = "none"; });
      /* titre de carte de classe (Relais) ou ligne d'une liste (« DÉMO (fictive) · 8 élèves » + bouton) : la carte ou la ligne entière */
      [].forEach.call(document.querySelectorAll("h3,h4,b,strong"), function (e) { if (!RX.test((e.textContent || "").trim()) || (e.textContent || "").trim().replace(RX, "").length > 3) return; var box = e.closest("button,li,tr,.tabcl,.tile,.tuile"); if (!box && e.parentElement && e.parentElement.parentElement && /flex/.test(getComputedStyle(e.parentElement.parentElement).display) && e.parentElement.parentElement.children.length <= 4) box = e.parentElement.parentElement; if (box && !box.closest("#eps-selp,[data-eps-demo]") && box.style.display !== "none") box.style.display = "none"; });
      if (did < 6) { did++; try { var c = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); if (c && RX.test(c.nom || "") && window.epsSelectClass && window.EPSL) { var o = EPSL.items().filter(function (x) { return !RX.test(x.nom || "") && !x.demo; })[0]; if (o) window.epsSelectClass(o.nom); } } catch (e) {} } }
    function sched() { if (busy) return; busy = 1; setTimeout(run, 120); }
    try { new MutationObserver(sched).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} [1500, 4000, 8000].forEach(function (t) { setTimeout(run, t); }); })();
  /* ⚖ note de leçon : coefficients des 3 critères (participation, sérieux, thème), réglés dans 📊 Évaluer la leçon (paramètre « leceval_coef »
     de l'appli ; le réglage le plus récent, toutes applis confondues, vaut pour tout). window.epsLeW() → [cp, cs, ct] ; epsLeAvg(x, Q) → moyenne pondérée 0-3. */
  window.epsLeW = function () { try { var I = (jget("eps.param.v1", {}) || {}).items || {}, best = null; Object.keys(I).forEach(function (k) { var o = I[k]; if (!o || o.del || !/\|leceval_coef$/.test(k) || !Array.isArray(o.v)) return; if (!best || (o.u || 0) > (best.u || 0)) best = o; });
      if (best && (best.v.length === 3 || best.v.length === 4)) { var w = best.v.map(function (x) { x = parseFloat(String(x).replace(",", ".")); return isFinite(x) && x >= 0 ? x : 1; }); while (w.length < 4) w.push(1); if (w.some(function (x) { return x > 0; })) return w; } } catch (e) {} return [1, 1, 1, 1]; };
  /* 11/12/2026 : 4e critère « Moteur » (clé m) */
  window.epsLeAvg = function (x, Q) { if (!x) return null; var W = window.epsLeW(), s = 0, w = 0, K = ["p", "s", "t", "m"]; (Q || K).forEach(function (q) { if (x[q] == null || !isFinite(+x[q])) return; var c = W[K.indexOf(q)]; if (c == null) c = 1; s += +x[q] * c; w += c; }); return w ? s / w : null; };
  /* 🏟 Terrains dessinés (04/12/2026, demande de l'enseignant : « je vois vraiment une forme de terrain ») : classe .eps-court (+ data-sp="vol|bad|bk")
     sur la zone où l'on glisse les équipes (Volley, Badminton, Basket) : sol coloré, lignes blanches, ligne médiane ou filet ; les places restent lisibles.
     🟥 Bureau du professeur : window.epsBureau() → repère rouge « BUREAU » sous le plan des terrains (en bas, au milieu) ; réglable dans 🎛 Paramètres
     (plan_bureau : bas, haut ou aucun), pour que les élèves se repèrent dans l'espace. */
  (function () { function css() { if (document.getElementById("eps-court-css")) return; if (!document.head) { setTimeout(css, 100); return; } var st = document.createElement("style"); st.id = "eps-court-css";
      st.textContent = ".eps-court{--fl:var(--eps-tf,#D9874A);position:relative;display:flex!important;flex-direction:row!important;align-items:stretch!important;gap:0!important;padding:12px 10px!important;min-height:96px;background-color:var(--fl)!important;border:3px solid var(--fl)!important;box-shadow:inset 0 0 0 3px #fff;border-radius:2px!important;" +
        "background-image:linear-gradient(90deg,transparent calc(50% - 2px),rgba(255,255,255,.95) calc(50% - 2px),rgba(255,255,255,.95) calc(50% + 2px),transparent calc(50% + 2px))!important}" +
        ".eps-court[data-sp=vol]{--fl:var(--eps-tf,#2E6DB4);background-image:linear-gradient(90deg,transparent calc(50% - 3px),#14171C calc(50% - 3px),#14171C calc(50% + 3px),transparent calc(50% + 3px)),linear-gradient(90deg,transparent 33%,rgba(255,255,255,.8) 33%,rgba(255,255,255,.8) calc(33% + 2px),transparent calc(33% + 2px),transparent calc(67% - 2px),rgba(255,255,255,.8) calc(67% - 2px),rgba(255,255,255,.8) 67%,transparent 67%)!important}" +
        ".eps-court[data-sp=bad]{--fl:var(--eps-tf,#2F7D5B);background-image:linear-gradient(90deg,transparent 12%,rgba(255,255,255,.8) 12%,rgba(255,255,255,.8) calc(12% + 2px),transparent calc(12% + 2px),transparent calc(88% - 2px),rgba(255,255,255,.8) calc(88% - 2px),rgba(255,255,255,.8) 88%,transparent 88%),linear-gradient(0deg,transparent calc(50% - 1px),rgba(255,255,255,.8) calc(50% - 1px),rgba(255,255,255,.8) calc(50% + 1px),transparent calc(50% + 1px))!important}" +
        ".eps-court[data-sp=bk]{--fl:var(--eps-tf,#C98A52);background-image:radial-gradient(circle at 50% 50%,transparent 26px,rgba(255,255,255,.95) 26px,rgba(255,255,255,.95) 29px,transparent 29px),linear-gradient(90deg,transparent calc(50% - 2px),rgba(255,255,255,.95) calc(50% - 2px),rgba(255,255,255,.95) calc(50% + 2px),transparent calc(50% + 2px)),radial-gradient(ellipse 22% 40% at 0 50%,transparent 98%,rgba(255,255,255,.9) 98%,rgba(255,255,255,.9) 100%,transparent 100%),radial-gradient(ellipse 22% 40% at 100% 50%,transparent 98%,rgba(255,255,255,.9) 98%,rgba(255,255,255,.9) 100%,transparent 100%)!important}" +
        ".eps-court[data-sp=hb]>.eps-net{background:none!important;flex:0 0 2px!important}.eps-court[data-sp=hb]{--fl:var(--eps-tf,#3E78B8);background-image:linear-gradient(90deg,transparent calc(50% - 2px),rgba(255,255,255,.95) calc(50% - 2px),rgba(255,255,255,.95) calc(50% + 2px),transparent calc(50% + 2px)),radial-gradient(ellipse 17% 62% at 0 50%,rgba(255,255,255,.16) 97%,rgba(255,255,255,.9) 97%,rgba(255,255,255,.9) 100%,transparent 100%),radial-gradient(ellipse 17% 62% at 100% 50%,rgba(255,255,255,.16) 97%,rgba(255,255,255,.9) 97%,rgba(255,255,255,.9) 100%,transparent 100%)!important}" +
        ".eps-court[data-sp=ult]>.eps-net{background:none!important;flex:0 0 2px!important}.eps-court[data-sp=ult]{--fl:var(--eps-tf,#3F8F58);background-image:linear-gradient(90deg,transparent 15%,rgba(255,255,255,.9) 15%,rgba(255,255,255,.9) calc(15% + 3px),transparent calc(15% + 3px),transparent calc(85% - 3px),rgba(255,255,255,.9) calc(85% - 3px),rgba(255,255,255,.9) 85%,transparent 85%)!important}" +
        ".eps-court>*{flex:1 1 0;min-width:0;margin:0!important}.eps-court>.eps-net{flex:0 0 10px!important;font-size:0!important;color:transparent!important;margin:-12px 6px!important;background:repeating-linear-gradient(0deg,#14171C 0 3px,#F4F2EC 3px 7px)!important;border:0!important;padding:0!important}" +
        ".eps-court .vms,.eps-court .bslot,.eps-court .kslot{background:rgba(255,255,255,.88)!important;border:1.5px dashed rgba(20,23,28,.35)!important;min-height:56px;margin:8px 10px!important}.eps-court.vslot{padding:18px 14px!important;min-height:110px}" +
        ".eps-court.vslot{flex-wrap:wrap!important;align-content:center;justify-content:space-around;gap:6px!important}.eps-court.vslot>*{flex:0 0 auto}.eps-court.vslot>.muted{background:rgba(255,255,255,.85);padding:4px 8px}" +
        ".eps-bureau{display:flex;justify-content:center;margin:10px 0 2px}.eps-bureau b{display:inline-flex;align-items:center;gap:6px;background:#C0392B;color:#fff;padding:6px 18px;font:900 14px system-ui,sans-serif;letter-spacing:.08em;border-radius:2px;box-shadow:0 2px 6px rgba(0,0,0,.2)}";
      document.head.appendChild(st); } css();
    window.epsBureau = function (where) { try { var L0 = planGet(); if (L0 && L0.p && L0.p.B) return ""; } catch (e) {} var p = "bas"; try { p = String(callP("plan_bureau", "🟥 Plan des terrains : bureau du professeur (bas, haut, ou aucun)", "text", "bas") || "bas").toLowerCase().trim(); } catch (e) {} if (where && p !== where) return ""; if (/aucun|non|0/.test(p)) return ""; return '<div class="eps-bureau" aria-label="Bureau du professeur"><b>🟥 BUREAU</b></div>'; };
    /* 🗺 Plan de ma salle (04/12/2026, demande de l'enseignant) : les terrains placés comme dans le gymnase (colonnes × rangées), avec le bureau,
       la porte et le local matériel ; réglé une fois par activité (paramètre « plan_salle » : {c, r, p:{t1:[rangée, colonne], B, P, L}}),
       appliqué à tous les plans de terrains marqués data-plan (enfants data-ter="n"). Bouton « 🗺 Plan de ma salle » au-dessus du plan. */
    var DEC = { B: ["🟥 BUREAU", "#C0392B", "#fff"], P: ["🚪 Porte", "#7A5230", "#fff"], L: ["📦 Local matériel", "#6A6F78", "#fff"] };
    function planGet() { try { var v = window.EPSP ? EPSP.p({ id: "plan_salle", sec: "Plan des terrains", label: "🗺 Plan de ma salle (réglé avec « 🗺 Plan de ma salle » au-dessus des terrains)", type: "text", def: "" }) : ""; var o = v ? JSON.parse(v) : null; return o && o.c ? o : null; } catch (e) { return null; } }
    function planApply(el) { var L = planGet(); [].forEach.call(el.querySelectorAll(":scope > .eps-pdec"), function (d) { d.remove(); });
      if (!L) { el.style.removeProperty("grid-template-columns"); [].forEach.call(el.querySelectorAll(":scope > [data-ter]"), function (t) { t.style.gridRow = ""; t.style.gridColumn = ""; }); }
      else { el.style.setProperty("display", "grid", "important"); el.style.setProperty("grid-template-columns", "repeat(" + L.c + ",minmax(0,1fr))", "important"); el.style.gridAutoFlow = "row dense";
        [].forEach.call(el.querySelectorAll(":scope > [data-ter]"), function (t) { var p = L.p["t" + t.getAttribute("data-ter")]; t.style.gridRow = p ? String(p[0] + 1) : ""; t.style.gridColumn = p ? String(p[1] + 1) : ""; });
        Object.keys(DEC).forEach(function (k) { var p = L.p[k]; if (!p) return; var d = document.createElement("div"); d.className = "eps-pdec"; d.style.cssText = "grid-row:" + (p[0] + 1) + ";grid-column:" + (p[1] + 1) + ";display:flex;align-items:center;justify-content:center;min-height:48px;align-self:center;justify-self:center;padding:8px 18px;background:" + DEC[k][1] + ";color:" + DEC[k][2] + ";font:900 14px system-ui,sans-serif;letter-spacing:.05em;border-radius:2px"; d.textContent = DEC[k][0]; el.appendChild(d); }); }
      if (!isTeacher()) return; var pv = el.previousElementSibling; if (pv && pv.classList && pv.classList.contains("eps-planb")) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "eps-planb"; b.textContent = "🗺 Plan de ma salle"; b.style.cssText = "display:inline-block;min-height:38px;padding:0 12px;margin:4px 0 6px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font:700 14px system-ui,sans-serif;cursor:pointer";
      b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); planEdit(); }; el.parentNode.insertBefore(b, el); }
    function planAll() { var L0 = planGet(); [].forEach.call(document.querySelectorAll(".eps-bureau"), function (b) { b.style.display = L0 && L0.p && L0.p.B ? "none" : ""; });
      [].forEach.call(document.querySelectorAll("[data-plan]"), function (el) { if (el._pl === el.innerHTML.length && el.querySelector(":scope > .eps-pdec,:scope > [data-ter]") && el._plv === planVer) return; planApply(el); el._pl = el.innerHTML.length; el._plv = planVer; }); }
    var planVer = 0, ptm = 0; try { new MutationObserver(function () { if (!ptm) ptm = setTimeout(function () { ptm = 0; try { planAll(); } catch (e) {} }, 120); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
    function planEdit() { var L = planGet() || { c: 3, r: 2, p: {} }, N = 0, sel = ""; [].forEach.call(document.querySelectorAll("[data-plan] > [data-ter]"), function (t) { N = Math.max(N, +t.getAttribute("data-ter") || 0); }); N = Math.max(N, 2);
      var o = overlay('<div id="eps-pled"></div>'); o.style.zIndex = "2147483400"; var bx = o.querySelector(".epsd-box"); if (bx) bx.style.maxWidth = "900px"; var host = o.querySelector("#eps-pled");
      var B = "min-height:44px;padding:0 12px;margin:0 -1.5px -1.5px 0;border:1.5px solid #C9C3B6;border-radius:0;font:700 14px system-ui,sans-serif;cursor:pointer;background:#fff;color:#14171C";
      var at = function (r, c) { var k = Object.keys(L.p).filter(function (x) { return L.p[x][0] === r && L.p[x][1] === c; })[0]; return k || ""; }, lab = function (k) { return k[0] === "t" ? "🏟 Terrain " + k.slice(1) : DEC[k][0]; };
      var dw = function () { Object.keys(L.p).forEach(function (k) { if (L.p[k][0] >= L.r || L.p[k][1] >= L.c) delete L.p[k]; });
        var items = []; for (var i = 1; i <= N; i++) items.push("t" + i); items = items.concat(["B", "P", "L"]);
        host.innerHTML = '<h3 style="margin:0 0 6px">🗺 Plan de ma salle</h3><p class="m" style="margin:0 0 8px">Touche un élément puis la case où il se trouve dans ton gymnase (touche une case occupée pour la vider). Vaut pour tous les plans de terrains de cette activité.</p>' +
          '<div style="display:flex;flex-wrap:wrap;gap:12px;margin:0 0 8px"><div><b style="font-size:13px">Colonnes</b><div style="display:flex">' + [1, 2, 3, 4, 5, 6].map(function (n) { return '<button type="button" data-plc="' + n + '" style="' + B + (L.c === n ? ";background:#14171C;color:#fff" : "") + '">' + n + "</button>"; }).join("") + '</div></div><div><b style="font-size:13px">Rangées</b><div style="display:flex">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" data-plr="' + n + '" style="' + B + (L.r === n ? ";background:#14171C;color:#fff" : "") + '">' + n + "</button>"; }).join("") + "</div></div></div>" +
          '<div style="display:flex;flex-wrap:wrap;margin:0 0 8px">' + items.map(function (k) { var on = sel === k, pl = !!L.p[k]; return '<button type="button" data-pli="' + k + '" style="' + B + (on ? ";background:#1F5F8B;color:#fff" : pl ? ";color:#6A6F78" : "") + '">' + (pl && !on ? "✓ " : "") + lab(k) + "</button>"; }).join("") + "</div>" +
          '<div style="display:grid;grid-template-columns:repeat(' + L.c + ',minmax(0,1fr));gap:6px;padding:10px;background:#EFEBE2;border:1.5px solid #C9C3B6">' + (function () { var h = ""; for (var r = 0; r < L.r; r++) for (var c = 0; c < L.c; c++) { var k = at(r, c); h += '<button type="button" data-plx="' + r + "," + c + '" style="min-height:70px;border:2px ' + (k ? "solid" : "dashed") + " " + (k ? (k[0] === "t" ? "#E08E45" : DEC[k][1]) : "#B9B2A3") + ";background:" + (k ? (k[0] === "t" ? "#E08E45;color:#fff" : DEC[k][1] + ";color:#fff") : "#FAF8F3;color:#8A8478") + ';border-radius:2px;font:800 15px system-ui,sans-serif">' + (k ? lab(k) : sel ? "＋" : "") + "</button>"; } return h; })() + "</div>" +
          '<div class="epsd-act"><button type="button" data-plz>Effacer le plan</button><button type="button" data-x>Fermer</button><button type="button" class="p" data-plok>✓ Enregistrer</button></div>';
        [].forEach.call(host.querySelectorAll("[data-plc]"), function (b) { b.onclick = function () { L.c = +b.dataset.plc; dw(); }; });
        [].forEach.call(host.querySelectorAll("[data-plr]"), function (b) { b.onclick = function () { L.r = +b.dataset.plr; dw(); }; });
        [].forEach.call(host.querySelectorAll("[data-pli]"), function (b) { b.onclick = function () { sel = sel === b.dataset.pli ? "" : b.dataset.pli; dw(); }; });
        [].forEach.call(host.querySelectorAll("[data-plx]"), function (b) { b.onclick = function () { var p = b.dataset.plx.split(",").map(Number), k = at(p[0], p[1]); if (sel) { if (k && k !== sel) delete L.p[k]; L.p[sel] = p; var I = items, n = I.indexOf(sel); sel = ""; for (var j = n + 1; j < I.length; j++) if (!L.p[I[j]]) { sel = I[j]; break; } } else if (k) delete L.p[k]; dw(); }; });
        host.querySelector("[data-plz]").onclick = function () { if (!confirm("Effacer le plan de ta salle ?")) return; try { EPSP.set("plan_salle", ""); } catch (e) {} planVer++; o.remove(); planAll(); };
        host.querySelector("[data-plok]").onclick = function () { try { EPSP.set("plan_salle", JSON.stringify(L)); } catch (e) {} planVer++; o.remove(); planAll(); toastHub("🗺 Plan de ta salle enregistré"); }; };
      sel = "t1"; dw(); }
    window.epsPlanEdit = planEdit; })();
  /* ✋ Un seul geste de glisser, partout (04/12/2026, demande de l'enseignant) : élèves, équipes, situations, ordre de passage.
     Appui long ou glisser au doigt → une vignette suit le doigt, la zone visée s'encadre (même couleur dans toutes les applis), la page défile
     près des bords, petite vibration au dépôt ; « ↩ Annuler » (commun, 10 s) défait le dépôt. Toucher puis toucher la zone marche toujours.
     window.EPSDND.bind(racine, { item: "sélecteur", zone: "sélecteur", drop: function (élément, zone) {} }) */
  (function () { var D = null, CSS = 0;
    function css() { if (CSS) return; CSS = 1; var st = document.createElement("style"); st.id = "eps-dnd-css";
      st.textContent = ".eps-dnd-g,.vghost,.bghost,.kghost,.lc-dnd-g{position:fixed;z-index:2147483640!important;pointer-events:none;opacity:.93;box-shadow:0 10px 28px rgba(0,0,0,.3)!important;transform:translate(-50%,-50%) rotate(1.5deg);border-radius:3px}" +
        ".lc-dnd-g{transform:rotate(1.5deg)}.eps-dnd-on,.vover,.bover,.kover,.gr-col.over,.lc-dnd-on{outline:3px solid #1F5F8B!important;outline-offset:2px;background-color:rgba(31,95,139,.08)!important}.eps-dnd-src{opacity:.35}html.eps-dnd,html.eps-dnd *{user-select:none!important;-webkit-user-select:none!important}";
      (document.head || document.documentElement).appendChild(st); }
    function scroller(el) { for (var e = el; e && e !== document.body; e = e.parentElement) { var o = getComputedStyle(e).overflowY; if ((o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight) return e; } return null; }
    function clear() { [].forEach.call(document.querySelectorAll(".eps-dnd-on"), function (x) { x.classList.remove("eps-dnd-on"); }); }
    function target(x, y) { var d = D; d.g.style.display = "none"; var el = document.elementFromPoint(x, y); d.g.style.display = ""; if (!el) return null; var z = el.closest(d.o.zone); if (!z || z === d.it || !d.root.contains(z)) return null; return z; }
    document.addEventListener("pointermove", function (e) { var d = D; if (!d || e.pointerId !== d.pid) return;
      if (!d.g) { if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 8) return; css(); d.g = d.it.cloneNode(true); d.g.classList.add("eps-dnd-g"); d.g.style.width = d.it.getBoundingClientRect().width + "px"; document.body.appendChild(d.g); d.it.classList.add("eps-dnd-src"); document.documentElement.classList.add("eps-dnd"); d.sc = scroller(d.it); try { d.it.setPointerCapture(d.pid); } catch (x) {} }
      e.preventDefault(); d.g.style.left = e.clientX + "px"; d.g.style.top = e.clientY + "px";
      var sc = d.sc, b = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight }, ed = 70; if (e.clientY < b.top + ed) { if (sc) sc.scrollTop -= 14; else scrollBy(0, -14); } else if (e.clientY > b.bottom - ed) { if (sc) sc.scrollTop += 14; else scrollBy(0, 14); }
      clear(); d.t = target(e.clientX, e.clientY); if (d.t) d.t.classList.add("eps-dnd-on"); }, { passive: false });
    function end(e, ok) { var d = D; if (!d || (e && e.pointerId !== d.pid)) return; D = null; if (!d.g) return; clear(); d.g.remove(); d.it.classList.remove("eps-dnd-src"); document.documentElement.classList.remove("eps-dnd");
      var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener("click", stop, true); setTimeout(function () { document.removeEventListener("click", stop, true); }, 60);
      if (ok && d.t) { try { if (navigator.vibrate) navigator.vibrate(15); } catch (x) {} try { d.o.drop(d.it, d.t); } catch (x) {} } }
    document.addEventListener("pointerup", function (e) { end(e, true); }); document.addEventListener("pointercancel", function (e) { end(e, false); });
    window.EPSDND = { bind: function (root, o) { if (!root || !o || !o.item || !o.zone) return; css();
      [].forEach.call(root.querySelectorAll(o.item), function (it) { if (it._epsdnd) return; it._epsdnd = 1; it.setAttribute("draggable", "false"); it.style.touchAction = "none";
        it.addEventListener("pointerdown", function (e) { if (e.button > 0 || D) return; D = { it: it, o: o, root: root, x: e.clientX, y: e.clientY, pid: e.pointerId, g: null, t: null }; }); }); } };
    (function w(n) { if (document.head) css(); else if (n < 50) setTimeout(function () { w(n + 1); }, 100); })(0); /* même allure des vignettes glissées dans les applis (Volley, Badminton, Basket, leçons) */
  })();
  /* ↩ Annuler la dernière action, partout (28/11/2026) : les écritures de l'enseignant (juste après un appui, un clic ou une frappe) sont regroupées ;
     pendant 10 s, « ↩ Annuler » (ou Ctrl+Z hors d'un champ) remet les valeurs d'avant, élément par élément pour les magasins synchronisés
     (date neuve + en attente d'envoi : l'annulation part aussi vers les autres tablettes), puis recharge la page. Les listes d'élèves en sont exclues
     (elles ont la 🗑 corbeille), ainsi que les réglages d'affichage. */
  (function () { var lastU = 0, B = null, U = null, tm = null, ut = null, BUSY = false, SKIP = /^(eps\.teach\.until|eps\.nuit|eps\.fort|eps\.lists\.v1|eps\.cn\.(ui|xlsx|ech)|eps\.tbl(sort|w)|eps\.eval\.(pli|mode\..*|cls\..*|scope\..*|txel\..*)|eps\.evtab\..*|eps\.lcfold|eps\.lcseen|eps\.gate\.last\..*|eps\.dev\.v1|eps\.paramdefs\.v1|eps\.sim\.v1|eps\.grphist\.v1|eps\.lasttab\..*|eps\.undo.*|eps\.console\.(navmin|ask)|eps\.share\.v1|.*\.since|.*sync.*|relais-vitesse-code-v1)$/;
    /* 07/12/2026 : plus de « pointerdown » : faire défiler la page (téléphone) pendant une synchronisation affichait « ↩ Annuler » sans raison */ ["pointerup", "keydown", "change", "input"].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted && !(e.target && e.target.closest && e.target.closest("#eps-undo"))) lastU = Date.now(); }, true); });
    var oset = Storage.prototype.setItem, orem = Storage.prototype.removeItem;
    function note(k) { if (BUSY || SKIP.test(k) || Date.now() - lastU > 1500) return; try { if (!isTeacher() && !(Date.now() < +(localStorage.getItem("eps.teach.until") || 0))) return; } catch (e) { return; } if (!B || Date.now() - B.t > 1500) B = { t: Date.now(), old: {} }; B.t = Date.now(); if (!(k in B.old)) B.old[k] = localStorage.getItem(k); clearTimeout(tm); tm = setTimeout(show, 600); }
    Storage.prototype.setItem = function (k, v) { try { if (this === window.localStorage) note(String(k)); } catch (e) {} return oset.apply(this, arguments); };
    Storage.prototype.removeItem = function (k) { try { if (this === window.localStorage) note(String(k)); } catch (e) {} return orem.apply(this, arguments); };
    function show() { var b = B; B = null; if (!b) return; var ch = Object.keys(b.old).filter(function (k) { var v = localStorage.getItem(k); return b.old[k] !== v && (/^(escalade\.cl|relais-vitesse-data-v3|eps_volley_eval_v1|eps_badminton_v1|danse-eps-v1|eps\.edt\.v1)$/.test(k) || /"items"\s*:\s*\{/.test(String(v == null ? b.old[k] : v).slice(0, 4000))); }); if (!ch.length) return; U = { old: b.old, keys: ch, at: Date.now() };
      /* 30/11/2026 (demande de l'enseignant : « enregistré » trop visible à chaque geste) : plus de « ✓ Enregistré », un petit « ↩ » discret
         pendant 6 s ; paramètre « undo_bar » (0 = jamais affiché, Ctrl+Z reste possible sur ordinateur) */
      var ub = 1; try { ub = +pCommun({ id: "undo_bar", sec: "Tablettes", label: "Petit bouton « ↩ Annuler » après une modification (1 = affiché, 0 = masqué ; Ctrl+Z reste possible)", type: "number", def: 1 }); } catch (e) {} if (ub === 0) return;
      var el = document.getElementById("eps-undo"); if (!el) { el = document.createElement("div"); el.id = "eps-undo"; el.setAttribute("role", "status"); el.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:2147483200;display:flex;align-items:center;opacity:.85"; document.body.appendChild(el); }
      el.innerHTML = '<button type="button" title="Annuler la dernière modification" aria-label="Annuler la dernière modification" data-eps-a11y-h="0" style="height:30px;padding:0 10px;border:1px solid #3A3F47;border-radius:3px;background:#14171C;color:#fff;font:700 12px system-ui,sans-serif;cursor:pointer">↩ Annuler</button>'; el.style.display = "flex";
      el.style.bottom = document.getElementById("lc-on") ? "84px" : "12px"; if (document.querySelector("#lc-on [data-ogrid]") || document.querySelector("[data-eps-ownundo].on")) el.style.display = "none"; /* barre « ↩ Annuler » propre à l'écran (Volley 📡 Suivi, 04/12/2026) : pas deux boutons ; multicompteur : sa barre a déjà « ↩ Annuler », le bandeau cacherait une touche */ el.querySelector("button").onclick = undo; clearTimeout(ut); ut = setTimeout(function () { el.style.display = "none"; U = null; }, 6000); }
    function undo() { var u = U; U = null; if (!u) return; BUSY = true; try { u.keys.forEach(function (k) { var o = u.old[k], c = localStorage.getItem(k), po = null, pc = null; try { po = JSON.parse(o); } catch (e) {} try { pc = JSON.parse(c); } catch (e) {}
          if (po && pc && po.items && pc.items && typeof pc.items === "object") { pc.pend = pc.pend || {}; var ids = {}; Object.keys(po.items).concat(Object.keys(pc.items)).forEach(function (i) { ids[i] = 1; });
            Object.keys(ids).forEach(function (i) { var a = po.items[i], z = pc.items[i]; if (JSON.stringify(a) === JSON.stringify(z)) return; var it = a ? JSON.parse(JSON.stringify(a)) : { id: i, del: 1 }; it.u = Math.max(Date.now(), ((z && z.u) || 0) + 1); pc.items[i] = it; pc.pend[i] = it.u; });
            oset.call(localStorage, k, JSON.stringify(pc)); }
          else if (o == null) orem.call(localStorage, k); else oset.call(localStorage, k, o); }); } catch (e) {}
      try { sessionStorage.setItem("eps.undo.msg", "1"); } catch (e) {} try { clearTimeout(timer); sync(); } catch (e) {} setTimeout(function () { location.reload(); }, 400); }
    document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "z" || e.key === "Z") && U) { var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return; e.preventDefault(); undo(); } });
    try { if (sessionStorage.getItem("eps.undo.msg")) { sessionStorage.removeItem("eps.undo.msg"); setTimeout(function () { var d = document.createElement("div"); d.textContent = "↩ Dernière action annulée"; d.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483200;background:#14171C;color:#fff;border-radius:4px;padding:12px 16px;font:700 14px system-ui,sans-serif"; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000); }, 600); } } catch (e) {}
    window.EPSUNDO = { last: function () { return U; }, undo: undo }; })();
  /* ✕ notifications de l'accueil (30/11/2026, demande de l'enseignant : « une petite croix pour retirer les notifications ») :
     📅 Prochains cours, ⏳ Échéances, ▶ Leçon en cours. Masquage gardé sur l'appareil (eps.notif.off = {clé: signature}) ; la notification revient
     d'elle-même quand son contenu change : autre jour de cours, nouvelle échéance ou échéance à 3 jours ou moins, autre leçon lancée.
     Toast « ↩ Réafficher » pendant 6 s. window.EPSNX = {off(clé, signature), btn(clé, signature), bind(hôte, redessin)}. */
  function nxGet() { var o = jget("eps.notif.off", {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function nxOff(k, sig) { return nxGet()[k] === sig; }
  var NXB = "margin-left:auto;flex:none;width:36px;height:32px;border:1.5px solid #C9C3B6;border-radius:4px;background:#fff;color:#4A4F58;font:800 15px system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-transform:none;letter-spacing:0";
  function nxBtn(k, sig, lab) { return '<button type="button" data-nx="' + esc(k) + '" data-nxs="' + esc(sig) + '" aria-label="' + esc(lab || "Masquer") + '" title="' + esc(lab || "Masquer") + '" style="' + NXB + '">✕</button>'; }
  function nxToast(back) { var el = document.getElementById("eps-nxt"); if (!el) { el = document.createElement("div"); el.id = "eps-nxt"; el.setAttribute("role", "status"); el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483200;background:#14171C;color:#fff;border-radius:4px;box-shadow:0 4px 18px rgba(0,0,0,.3);display:flex;align-items:center;gap:10px;padding:6px 6px 6px 14px;font:600 14px system-ui,sans-serif"; document.body.appendChild(el); }
    el.innerHTML = '<span>✓ Notification masquée</span><button type="button" style="min-height:40px;padding:0 14px;border:0;border-radius:4px;background:#FFD54A;color:#14171C;font:800 14px system-ui,sans-serif;cursor:pointer">↩ Réafficher</button>'; el.style.display = "flex";
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.display = "none"; }, 6000); el.querySelector("button").onclick = function () { el.style.display = "none"; back(); }; }
  function nxSet(k, sig, redraw) { var o = nxGet(), prev = o[k], now = Date.now();
    Object.keys(o).forEach(function (x) { var m = /^live\|.*\|(\d+)$/.exec(x); if (m && now - +m[1] > 864e5) delete o[x]; }); /* vieux masquages de leçons lancées */
    o[k] = sig; jsetS("eps.notif.off", o); try { redraw(); } catch (e) {}
    nxToast(function () { var o2 = nxGet(); if (prev == null) delete o2[k]; else o2[k] = prev; jsetS("eps.notif.off", o2); try { redraw(); } catch (e) {} }); }
  function nxBind(host, redraw) { [].forEach.call(host.querySelectorAll("[data-nx]"), function (b) { b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); nxSet(b.getAttribute("data-nx"), b.getAttribute("data-nxs"), redraw); }; }); }
  window.EPSNX = { off: nxOff, btn: nxBtn, bind: nxBind };
  /* 📅 accueil enseignant : mes cours du jour (ou du prochain jour de cours) d'après l'emploi du temps, avec la classe, l'activité, l'installation,
     la leçon programmée, et en un appui : l'activité, la fiche de leçon, l'appel et la leçon en cours */
  function dayCard() { if (!HUB) return; var host = document.getElementById("eps-day"), lab = document.querySelector(".wrap > .lab"); if (!isTeacher()) { if (host) host.remove(); return; }
    var D = (eget() || {}).data; if (!D || !D.R || !D.w) { if (host) host.remove(); return; } var ti = edtMe(D); if (ti < 0) { if (host) host.remove(); return; }
    var hm = function (x) { var h = Math.floor(x), m = Math.round((x - h) * 60); return h + "h" + (m ? ("0" + m).slice(-2) : ""); }, now = new Date(), L = [], day = null;
    for (var k = 0; k < 10 && !L.length; k++) { var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), dow = (d0.getDay() + 6) % 7, w = -1;
      D.w.forEach(function (m, i) { var a = new Date(m + "T00:00:00"); if (d0 >= a && d0 - a < 7 * 864e5) w = i; }); if (w < 0 || (D.vac || []).indexOf(w) >= 0) continue;
      D.R.forEach(function (r) { if (r[3] !== ti || +r[0] !== dow || (D.fer || []).some(function (x) { return x[0] === dow && x[1] === w; })) return; var t = String(r[6] || "").split(",")[w]; if (!t || /^[scou]$/.test(t)) return;
        var p = t.split("~")[0].split("."), act = (D.acts || [])[+p[0]] || "", inf = p[1] != null && D.inf && D.inf[+p[1]] ? D.inf[+p[1]][1] || D.inf[+p[1]][2] : "";
        if (k === 0 && new Date(d0.getTime() + r[2] * 3600e3) < now) return; if (icalOff(d0.getTime() + r[1] * 3600e3, d0.getTime() + r[2] * 3600e3)) return; L.push({ s: r[1], e: r[2], cls: r[4], act: act, code: actCode(act), inf: inf }); });
      if (L.length) day = d0; }
    if (!L.length) { if (host) host.remove(); return; } L.sort(function (a, b) { return a.s - b.s; });
    var nxs = day.getFullYear() + "-" + (day.getMonth() + 1) + "-" + day.getDate(); if (nxOff("day", nxs)) { if (host) host.remove(); return; }
    if (!host) { host = document.createElement("div"); host.id = "eps-day"; if (lab) lab.parentNode.insertBefore(host, document.getElementById("eps-ech") || lab); else return; }
    var today = day.toDateString() === now.toDateString(), ymd = day.getFullYear() + "-" + ("0" + (day.getMonth() + 1)).slice(-2) + "-" + ("0" + day.getDate()).slice(-2);
    /* ▶ Écran « Aujourd'hui » (06/12/2026, demande de l'enseignant : « prochaine classe, sa leçon, lancer en un appui ») : en tête, le prochain cours
       (ou celui en cours) en grand avec sa leçon préparée / programmée et un seul gros bouton ; les autres cours du jour restent dessous */
    var hero = (function (c) { var dir = ACTDIR[c.code]; if (!dir) return ""; var u = BASE + dir + "/", cl = encodeURIComponent(c.cls), t = "", nowIn = today && c.s <= now.getHours() + now.getMinutes() / 60;
      try { var JJ = stLd("eps.lecjour." + dir + ".v1").items || {}, LL = stLd("eps.lecons." + dir + ".v1").items || {}; Object.keys(JJ).some(function (id) { var j = JJ[id]; if (!j || j.del || j.lu || j.d !== ymd || cmp(j.cls) !== cmp(c.cls)) return false; var l = j.mode === "fiche" && LL[j.lec]; t = l ? (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || "") : j.mode === "matchs" ? "Matchs" : String(j.titre || j.obj || "Leçon du jour").split("\n")[0]; return true; });
        if (!t) Object.keys(LL).some(function (id) { var l = LL[id]; if (!l || l.del) return false; return (l.prog || []).some(function (p) { if (cmp(p.c) === cmp(c.cls) && new Date(p.at).toDateString() === day.toDateString()) { t = (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || ""); return true; } return false; }); }); } catch (e) {}
      return '<div class="eps-hero" style="display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;background:#14171C;color:#fff;border-radius:6px;padding:16px 18px;margin:0 0 10px;box-shadow:inset 6px 0 0 #1E8449">' +
        '<div style="flex:1;min-width:230px"><div style="font:700 13px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#A9AEB8">' + (nowIn ? "En ce moment" : today ? "Prochain cours" : "Prochain cours · " + day.toLocaleDateString("fr-FR", { weekday: "long" })) + "</div>" +
        '<div style="font:800 24px/1.2 system-ui;margin:2px 0">' + esc(c.cls) + " · " + esc(c.act || "Cours") + '</div><div style="color:#D5D8DE;font-size:15px">' + hm(c.s) + "–" + hm(c.e) + (c.inf ? " · 📍 " + esc(c.inf) : "") + (t ? " · " + esc(t) : " · leçon sans fiche") + "</div></div>" +
        (today ? '<a href="' + u + '?ouvrir=go&cls=' + cl + '" data-eps-hero style="display:inline-flex;align-items:center;justify-content:center;min-height:64px;min-width:220px;padding:0 26px;background:#1E8449;color:#fff;text-decoration:none;border-radius:4px;font:800 21px system-ui">▶ Lancer la leçon</a>'
          : '<a href="' + prepUrl(dir, c, day) + '" style="display:inline-flex;align-items:center;justify-content:center;min-height:56px;padding:0 22px;background:#fff;color:#14171C;text-decoration:none;border-radius:4px;font:800 18px system-ui">📋 Préparer la leçon</a>') + "</div>"; })(L[0]);
    var hh = '<div class="lab" style="display:flex;align-items:center;gap:8px"><span>' + (today ? "📅 Aujourd'hui" : "📅 Prochains cours · " + day.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })) + '</span>' + nxBtn("day", nxs, "Masquer mes cours jusqu'au prochain jour de cours") + '</div>' + hero + '<div style="display:grid;gap:8px;margin:0 0 14px">' + L.map(function (c) { var dir = ACTDIR[c.code], lt = "";
        if (dir) { try { var I = stLd("eps.lecons." + dir + ".v1").items || {}; Object.keys(I).some(function (id) { var l = I[id]; if (!l || l.del) return false; return (l.prog || []).some(function (p) { var pd = new Date(p.at); if (cmp(p.c) === cmp(c.cls) && pd.toDateString() === day.toDateString()) { lt = (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || ""); return true; } return false; }); }); } catch (e) {} }
        var pj = ""; if (dir) { try { var JJ = stLd("eps.lecjour." + dir + ".v1").items || {}, LL = stLd("eps.lecons." + dir + ".v1").items || {}; Object.keys(JJ).some(function (id) { var j = JJ[id]; if (!j || j.del || j.lu || j.d !== ymd || cmp(j.cls) !== cmp(c.cls)) return false; var l = j.mode === "fiche" && LL[j.lec]; pj = l ? (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || "") : j.mode === "matchs" ? "Matchs" + (j.m && j.m.forme ? " en " + j.m.forme : "") : String(j.titre || j.obj || "Leçon du jour").split("\n")[0]; return true; }); } catch (e) {} }
        var u = dir ? BASE + dir + "/" : "", cl = encodeURIComponent(c.cls);
        return '<div style="background:#fff;border:1.5px solid #E6E1D6;border-left:6px solid ' + (dir ? "#1F5F8B" : "#A9AEB8") + ';border-radius:6px;padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center"><div style="flex:1;min-width:220px"><b style="font-size:18px">' + hm(c.s) + "–" + hm(c.e) + " · " + esc(c.cls) + '</b><div style="color:#4A4F58">' + esc(c.act || "Cours") + (c.inf ? " · 📍 " + esc(c.inf) : "") + "</div>" + (pj ? '<div style="font-size:14px;margin-top:2px">✅ Leçon préparée : ' + esc(pj) + "</div>" : lt ? '<div style="font-size:14px;margin-top:2px">📋 ' + esc(lt) + "</div>" : dir ? '<div style="font-size:14px;color:#B45F06;margin-top:2px">Aucune leçon préparée</div>' : "") + (today && dir ? '<div style="font-size:13px;color:#4A4F58;margin-top:2px">📱 ' + (function () { var n = 0; try { n = EPSD.tabList().filter(function (t) { return Date.now() - t.at < 15 * 6e4; }).length; } catch (e) {} return n ? n + " tablette(s) en ligne" : "aucune tablette en ligne pour l'instant"; })() + "</div>" : "") + "</div>" +
          (function () { var np = npGet(c.cls); return '<div style="flex:1 1 100%;order:3"><textarea data-np="' + esc(c.cls) + '" rows="1" maxlength="400" aria-label="Note pour la prochaine fois, ' + esc(c.cls) + '" placeholder="📝 Note pour la prochaine fois…" style="width:100%;box-sizing:border-box;font:600 15px system-ui,sans-serif;padding:8px 10px;border:1.5px solid ' + (np ? "#E0A23C" : "#E6E1D6") + ";border-radius:4px;background:" + (np ? "#FFF8D6" : "#FAF8F3") + ';resize:vertical">' + esc(np ? np.t : "") + "</textarea>" + (np && np.d ? '<div style="font-size:12px;color:#6A6F78">📝 notée le ' + np.d.slice(8) + "/" + np.d.slice(5, 7) + " · efface le texte quand c'est fait</div>" : "") + "</div>"; })() +
          (dir ? '<div style="display:flex;gap:0">' + (today && !(hero && c === L[0]) ? '<a href="' + u + '?ouvrir=go&cls=' + cl + '" style="' + DBTN + ';background:#1E8449;color:#fff;border-color:#1E8449;border-radius:4px 0 0 4px">▶ Lancer</a>' : "") + '<a href="' + u + '?ouvrir=live&cls=' + cl + '" style="' + DBTN + ';background:#1F5F8B;color:#fff;border-color:#1F5F8B;' + (today && !(hero && c === L[0]) ? "margin-left:-1.5px;border-radius:0" : "border-radius:4px 0 0 4px") + '">🙋 Appel et leçon</a><a href="' + prepUrl(dir, c, day) + '" style="' + DBTN + ';margin-left:-1.5px;border-radius:0">📋 Préparer</a><a href="#" data-dbord="' + esc(c.cls) + '" style="' + DBTN + ';margin-left:-1.5px;border-radius:0">📊 Bilan</a><a href="' + u + '" style="' + DBTN + ';margin-left:-1.5px;border-radius:0 4px 4px 0">▶ Ouvrir</a></div>' : "") + "</div>"; }).join("") + "</div>";
    var ae = document.activeElement; if (ae && ae.getAttribute && ae.getAttribute("data-np") != null && host.contains(ae)) return; if (host._h === hh) return; host._h = hh; host.innerHTML = hh;
    nxBind(host, function () { host._h = ""; dayCard(); });
    [].forEach.call(host.querySelectorAll("[data-dbord]"), function (a) { a.onclick = function (e) { e.preventDefault(); classeBord(a.getAttribute("data-dbord")); }; });
    /* ⚡ démarrage plus rapide (04/12/2026) : l'appli du prochain cours est préchargée dès l'accueil (page, scripts communs) */
    try { var nx = L[0] && L[0].code && ACTDIR[L[0].code]; if (nx && !dayCard._pre) { dayCard._pre = 1; [BASE + nx + "/", BASE + "eps-lecons.js", BASE + "eps-eval.js", BASE + "eps-ref.js"].forEach(function (h) { var l = document.createElement("link"); l.rel = "prefetch"; l.href = h; document.head.appendChild(l); try { fetch(h, { credentials: "same-origin" }).catch(function () {}); } catch (e) {} }); } } catch (e) {}
    [].forEach.call(host.querySelectorAll("[data-np]"), function (t) { var tm = 0, sv = function () { clearTimeout(tm); npSet(t.getAttribute("data-np"), t.value.trim()); }; t.oninput = function () { clearTimeout(tm); tm = setTimeout(sv, 900); }; t.onchange = sv; }); }
  /* 🏠 Accueil enseignant selon la maquette validée (07/12/2026) : « Aujourd'hui » en tableau (heure, classe, activité, leçon, salle, Lancer la leçon / Préparer
     + Appel · Fiche · Bilan · Note), « À faire » (échéances, leçons sans fiche, notes pour la prochaine fois, cases à cocher), « Mes activités » en cases jointes,
     panneau Dispenses · Cette semaine. Les cartes d'avant (raccourcis, outils, réglages, dispenses) restent dessous. Réglage « accueil_refonte » (0 = ancien accueil). */
  function h2On() { if (navigator.webdriver && !window.EPS_H2) return false; /* tests automatiques : ancien accueil, sauf t_accueil_h2 */ try { return isTeacher() && +callP("accueil_refonte", "🏠 Accueil enseignant : 1 = tableau « Aujourd'hui » (maquette), 0 = ancien accueil", "number", 1) !== 0; } catch (e) { return isTeacher(); } }
  function h2Days(D, ti, from, n) { var out = [], now = new Date(); for (var k = 0; k < n; k++) { var d0 = new Date(from.getFullYear(), from.getMonth(), from.getDate() + k), dow = (d0.getDay() + 6) % 7, w = -1, L = [], X = [];
      D.w.forEach(function (m, i) { var a = new Date(m + "T00:00:00"); if (d0 >= a && d0 - a < 7 * 864e5) w = i; }); if (w < 0 || (D.vac || []).indexOf(w) >= 0) { out.push({ d: d0, L: L, X: X }); continue; }
      D.R.forEach(function (r) { if (r[3] !== ti || +r[0] !== dow || (D.fer || []).some(function (x) { return x[0] === dow && x[1] === w; })) return; var t = String(r[6] || "").split(",")[w]; if (!t || /^[sou]$/.test(t)) return;
        var q = edtSeqN(D, r, w), cf = t === "c", p = t.split("~")[0].split("."), act = cf ? (q && q.act) || "" : (D.acts || [])[+p[0]] || "", inf = !cf && p[1] != null && D.inf && D.inf[+p[1]] ? D.inf[+p[1]][1] || D.inf[+p[1]][2] : "";
        var off = icalOff(d0.getTime() + r[1] * 3600e3, d0.getTime() + r[2] * 3600e3); if (off) { X.push({ cls: r[4], why: off }); return; } L.push({ s: r[1], e: r[2], cls: r[4], act: act, code: actCode(act), inf: inf, n: q && q.n, of: q && q.of, cf: q && q.cf || "", ccf: cf ? 1 : 0 }); });
      L.sort(function (a, b) { return a.s - b.s; }); out.push({ d: d0, L: L, X: X }); } return out; }
  /* n° de la leçon dans la séquence (13/12/2026, demande de l'enseignant : « l'activité et le nombre de la leçon, par exemple 8 sur 10 ») : même calcul que l'appli
     Emploi du temps (seqs / lesson) : cours consécutifs de la même activité sur la ligne, vacances, fériés, stages et cases vides sautés ; une case CCF termine la séquence. */
  function edtSeqN(D, r, w) { var cells = String(r[6] || "").split(","), cur = null, out = [];
    for (var k = 0; k < D.w.length; k++) { if ((D.vac || []).indexOf(k) >= 0 || (D.fer || []).some(function (x) { return x[0] === +r[0] && x[1] === k; })) continue; var t = cells[k]; if (!t || /^[sou]$/.test(t)) continue;
      if (t === "c") { if (cur) cur.c.push(k); continue; } var a = (D.acts || [])[+t.split("~")[0].split(".")[0]] || ""; if (!cur || cur.t !== a) { cur = { t: a, w: [], c: [] }; out.push(cur); } cur.w.push(k); }
    /* 13/12/2026 (demande de l'enseignant : « en escalade tu affiches juste 9/9 ») : la dernière leçon d'une séquence suivie d'un CCF dans
       l'emploi du temps porte la date de ce CCF (cf = « 12/01 ») */
    var cfd = function (k) { var a = new Date(D.w[k] + "T00:00:00"); a.setDate(a.getDate() + (+r[0] || 0)); return ("0" + a.getDate()).slice(-2) + "/" + ("0" + (a.getMonth() + 1)).slice(-2); };
    for (var i = 0; i < out.length; i++) { var j = out[i].w.indexOf(w); if (j >= 0) return { n: j + 1, of: out[i].w.length, act: out[i].t, cf: j + 1 === out[i].w.length && out[i].c.length ? cfd(out[i].c[0]) : "" }; if (out[i].c.indexOf(w) >= 0) return { ccf: 1, of: out[i].w.length, act: out[i].t }; } return null; }
  /* 📋 « Préparer » d'un cours (14/12/2026) : la classe, la date, l'heure et le n° de leçon partent avec le lien ; l'appli ouvre le choix de la leçon de CE cours */
  function prepUrl(dir, c, day) { var y = day.getFullYear() + "-" + ("0" + (day.getMonth() + 1)).slice(-2) + "-" + ("0" + day.getDate()).slice(-2), s = +c.s || 0, hh = Math.floor(s), mn = Math.round((s - hh) * 60);
    return BASE + dir + "/?ouvrir=lec&cls=" + encodeURIComponent(c.cls) + "&d=" + y + (s ? "&h=" + ("0" + hh).slice(-2) + ":" + ("0" + mn).slice(-2) : "") + (c.n ? "&n=" + c.n : ""); }
  function h2Nof(c) { return c.ccf ? "" : c.n && c.of ? c.n + "/" + c.of : ""; }
  /* fin de séquence suivie d'un CCF : « · CCF le 12/01 », en or comme les cases CCF */
  function h2Ccf(c) { return !c.ccf && c.cf ? ' <span class="h2cf" style="color:#B8860B;font-weight:800">· CCF le ' + esc(c.cf) + "</span>" : ""; }
  /* cours écartés d'après Pronote, en clair : « absent » (toute la journée), « 2GT1 annulé »… */
  function h2Why(X) { var k = {}; X.forEach(function (x) { (k[x.why] = k[x.why] || []).push(x.cls); }); return Object.keys(k).map(function (w) { return w === "Absence" ? "absent (Pronote)" : k[w].join(", ") + (w === "Classe absente" ? " : classe absente" : " : annulé"); }).join(" · "); }
  function h2Lec(dir, cls, day) { var t = "", ymd = day.getFullYear() + "-" + ("0" + (day.getMonth() + 1)).slice(-2) + "-" + ("0" + day.getDate()).slice(-2); if (!dir) return "";
    try { var JJ = stLd("eps.lecjour." + dir + ".v1").items || {}, LL = stLd("eps.lecons." + dir + ".v1").items || {};
      Object.keys(JJ).some(function (id) { var j = JJ[id]; if (!j || j.del || j.lu || j.d !== ymd || cmp(j.cls) !== cmp(cls)) return false; var l = j.mode === "fiche" && LL[j.lec]; t = l ? (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || "") : String(j.t || j.titre || "Leçon du jour"); return true; });
      if (!t) Object.keys(LL).some(function (id) { var l = LL[id]; if (!l || l.del) return false; return (l.prog || []).some(function (p) { if (cmp(p.c) === cmp(cls) && new Date(p.at).toDateString() === day.toDateString()) { t = (l.num ? "Leçon " + l.num + " · " : "") + (l.titre || ""); return true; } return false; }); }); } catch (e) {}
    return t; }
  function h2Col(code) { try { var cl = { esc: "esc", rel: "rel", ori: "ori", vol: "vol", bad: "bad", dan: "dan", acro: "acro", ct: "ct", step: "stp", bk: "bk", ult: "ult", hb: "hb", bia: "bia", nat: "nat", tt: "tt" }[code], x = cl && document.querySelector(".app." + cl + " .ico"); return x ? getComputedStyle(x).backgroundColor : "#5A6270"; } catch (e) { return "#5A6270"; } }
  function h2Css() { if (document.getElementById("eps-h2css")) return; var st = document.createElement("style"); st.id = "eps-h2css"; st.textContent = [
    /* 07/12/2026 (remarque de l'enseignant : « la barre du haut n'est pas bien placée ») : le bandeau suit les bords du contenu (plus de bloc de 1100 px centré au-dessus d'une page pleine largeur) */ "html.eps-h2 .top{padding-left:calc(env(safe-area-inset-left) + 16px);padding-right:calc(env(safe-area-inset-right) + 16px)}html.eps-h2 .top .in{max-width:none}" +
    "html.eps-h2 .wrap{max-width:none;padding:14px 16px 30px}#eps-h2{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;align-items:start;margin:0 0 18px;font-family:system-ui,sans-serif;color:#14171C}@media(max-width:900px){#eps-h2{grid-template-columns:minmax(0,1fr)}}",
    "#eps-h2 .bx{background:#fff;border:1px solid #D3D6DB;margin:0 0 14px}#eps-h2 .bh{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #E3E5E8}#eps-h2 .bh b{font-size:17px}#eps-h2 .bh span{color:#5A6270;font-size:14px}",
    "#eps-h2 table{width:100%;border-collapse:collapse;font-size:15px}#eps-h2 th{background:#F5F6F8;text-align:left!important;font:700 12px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#5A6270;padding:9px 12px}#eps-h2 td{border-top:1px solid #E3E5E8;padding:10px 12px;text-align:left!important;vertical-align:middle}#eps-h2 td.hh{font-weight:800;white-space:nowrap}",
    "#eps-h2 .ac{display:inline-block;border:1.5px solid;padding:1px 8px;font-weight:800;font-size:14px;white-space:nowrap}#eps-h2 .act{display:flex;flex-wrap:nowrap;gap:0;justify-content:flex-end}#eps-h2 td:last-child{width:1%}#eps-h2 .act a,#eps-h2 .act button{display:inline-flex;align-items:center;min-height:40px;padding:0 10px;border:1px solid #C9CDD3;margin-left:-1px;background:#fff;color:#14171C;font:600 14px system-ui;text-decoration:none;border-radius:0;cursor:pointer;white-space:nowrap}",
    "#eps-h2 .act a.go{background:#6A3FA0;border-color:#6A3FA0;color:#fff;font-weight:800;min-width:140px;justify-content:center}#eps-h2 .act a.pr{font-weight:800;min-width:140px;justify-content:center}#eps-h2 tr.past td{color:#8A9099}#eps-h2 tr.np td{border-top:0;padding-top:0}#eps-h2 textarea{width:100%;box-sizing:border-box;min-height:44px;border:1px solid #C9CDD3;border-radius:0;padding:8px;font:500 15px system-ui}",
    "#eps-h2 .todo td:first-child{width:30px}#eps-h2 .todo input{width:20px;height:20px}#eps-h2 .todo tr.ok td{color:#8A9099;text-decoration:line-through}#eps-h2 .todo td:last-child{color:#5A6270;white-space:nowrap}#eps-h2 .todo a{color:#14171C}",
    "#eps-h2 .h2oth>summary{padding:12px 16px;font:700 15px system-ui,sans-serif;color:#5A6270;cursor:pointer;border-top:1px solid #D3D6DB;list-style:none}#eps-h2 .h2oth>summary::-webkit-details-marker{display:none}#eps-h2 .h2oth>summary::before{content:'▸ '}#eps-h2 .h2oth[open]>summary::before{content:'▾ '}#eps-h2 .acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:0}#eps-h2 .acts i{flex:none;width:40px;height:40px;display:grid;place-items:center;color:#fff;border-radius:3px}#eps-h2 .acts svg{width:26px;height:26px}#eps-h2 .acts span{min-width:0}#eps-h2 .acts a{display:flex;gap:12px;align-items:center;min-width:0;padding:12px;border-top:0;border-right:1px solid #E3E5E8;border-bottom:1px solid #E3E5E8;color:#14171C;text-decoration:none}#eps-h2 .acts a b{display:block;font-size:16px}#eps-h2 .acts a small{color:#5A6270;font-size:14px}",
    "#eps-h2 aside{background:#fff;border:1px solid #D3D6DB}#eps-h2 aside .sh{display:flex;justify-content:space-between;background:#F5F6F8;border-bottom:1px solid #E3E5E8;padding:11px 16px;font-weight:800}#eps-h2 aside .h2wsh{align-items:center;gap:6px;padding:6px 4px}#eps-h2 aside .h2wsh .h2wt{flex:1;min-width:0;white-space:nowrap;cursor:default}#eps-h2 aside .h2wsh .h2wt[data-h2wk]{cursor:pointer}#eps-h2 aside .h2wsh .h2wt small{color:#6A6F78;font-weight:700}#eps-h2 aside .h2wsh>b{white-space:nowrap}#eps-h2 aside .h2wa{flex:none;width:38px;height:40px;border:1px solid #D3D6DB;border-radius:4px;background:#fff;color:#14171C;font:800 24px/1 system-ui,sans-serif;cursor:pointer;padding:0 0 3px}#eps-h2 aside .h2wa:active{background:#E9EBEE}#eps-h2 aside .sr{display:flex;gap:10px;padding:9px 16px;border-bottom:1px solid #E3E5E8;align-items:center}#eps-h2 aside .sr span{flex:1}#eps-h2 aside .sr small{color:#5A6270}#eps-h2 aside button{border:0;background:none;color:#6A3FA0;font:700 15px system-ui;cursor:pointer}#eps-h2 aside .wk{padding:10px 16px;line-height:1.8}#eps-h2 aside .wk .t{font-weight:800}#eps-h2 aside .wk .wl{display:block;padding-left:14px;font-weight:500;font-size:14px;line-height:1.5;color:#3A3F47}#eps-h2 aside .wk .wl b{font-weight:800;color:#14171C}#eps-h2 aside .wk .wl .nof{font-variant-numeric:tabular-nums}",
    "html.eps-h2 #eps-day,html.eps-h2 #eps-ech,html.eps-h2 .wrap>.lab.h2act,html.eps-h2 .wrap>.grid.h2act{display:none!important}",
    "html.eps-h2 .wrap>.lab:not(.h2act),html.eps-h2 #eps-fav>.lab{margin:0;padding:12px 16px;background:#fff;border:1px solid #D3D6DB;border-bottom:0;color:#14171C;font:700 17px system-ui,sans-serif;letter-spacing:0;text-transform:none}html.eps-h2 .wrap>.grid:not(.h2act){display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))!important;gap:0!important;margin:0 0 14px;background:#fff;border:1px solid #D3D6DB}html.eps-h2 .wrap>.grid[style*=none]{display:none}html.eps-h2 .wrap>.grid:not(.h2act)>a.app{flex-direction:row;align-items:center;justify-content:flex-start;text-align:left;gap:12px;min-height:66px;padding:10px 12px;border:0;border-top:0;border-right:1px solid #E3E5E8;border-bottom:1px solid #E3E5E8;border-radius:0}html.eps-h2 .wrap>.grid:not(.h2act)>a.app[style*=\"display:none\"],html.eps-h2 .wrap>.grid:not(.h2act)>a.app[style*=\"display: none\"]{display:none}html.eps-h2 .wrap>.grid:not(.h2act)>a.app .ico{width:40px;height:40px;border-radius:3px;flex:none;display:grid;place-items:center;align-self:center}html.eps-h2 .wrap>.grid:not(.h2act)>a.app .ico svg{width:26px;height:26px}html.eps-h2 .wrap>.grid:not(.h2act)>a.app .tx{padding:0;min-width:0}html.eps-h2 .wrap>.grid:not(.h2act)>a.app h2{font-size:16px;margin:0}html.eps-h2 .wrap>.grid:not(.h2act)>a.app p{font-size:13.5px}html.eps-h2 #eps-fav{margin:0 0 14px}html.eps-h2 #eps-fav>.lab{border-bottom:1px solid #E3E5E8}html.eps-h2 #eps-fav #favgrid{margin:0;padding:10px 12px;background:#fff;border:1px solid #D3D6DB;border-top:0}html.eps-h2 #eps-fav .vide{margin:0;grid-column:1/-1}html.eps-h2 #eps-fav .lab button{border-radius:0!important}html.eps-h2 #eps-fav:has(.vide) .favseg{display:none}html.eps-h2 #eps-fav:has(.vide) #favedit{margin-left:auto}html.eps-h2 .wrap>.cards{grid-template-columns:1fr;margin-bottom:14px}html.eps-h2 .cards .disp:not(.reg){display:none}html.eps-h2 .cards .disp{border-radius:0;border-color:#D3D6DB;padding:14px 16px}html.eps-h2 .cards .ico{width:40px;height:40px;border-radius:3px}html.eps-h2 .cards .ico svg{width:24px;height:24px}html.eps-h2 .dbtns{gap:0}html.eps-h2 .dbtns button{border-radius:0;margin-left:-1px;min-height:44px}",
    /* téléphone (07/12/2026, captures de l'enseignant : accueil qui débordait en largeur) : un cours = un bloc, activités sur deux colonnes */
    /* tablette (07/12/2026, tableau coupé et page trop large) : chaque cours se replie sur deux lignes au lieu de déborder */
    "@media(min-width:621px) and (max-width:1400px){#eps-h2 .bx:not(.todo) table,#eps-h2 .bx:not(.todo) tbody{display:block}#eps-h2 .bx:not(.todo) tr:first-child{display:none}#eps-h2 .bx:not(.todo) tr:not([hidden]):not(:first-child){display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:11px 16px;border-top:1px solid #E3E5E8}#eps-h2 .bx:not(.todo) td{border:0;padding:0;width:auto!important;min-width:0}#eps-h2 .bx:not(.todo) td:nth-child(1):not([colspan]){flex:0 0 auto;min-width:7.2em}#eps-h2 .bx:not(.todo) td:nth-child(2):not([colspan]){flex:0 0 auto;min-width:3.6em;font-weight:800}#eps-h2 .bx:not(.todo) td:nth-child(3){flex:0 0 auto}#eps-h2 .bx:not(.todo) td:nth-child(4){flex:1 1 7em}#eps-h2 .bx:not(.todo) td:nth-child(5){flex:0 1 auto;color:#5A6270}#eps-h2 .bx:not(.todo) td:nth-child(6){flex:0 0 auto;max-width:100%;margin-left:auto}#eps-h2 .bx:not(.todo) td[colspan]{flex:1 1 100%}#eps-h2 .act{flex-wrap:wrap}}",
    "@media(max-width:400px){#eps-h2 .act a,#eps-h2 .act button{min-width:0!important;padding-left:6px!important;padding-right:6px!important}#eps-h2 .bx:not(.todo) td{min-width:0}}" +
    "@media(max-width:620px){#eps-h2{grid-template-columns:minmax(0,1fr)}#eps-h2 .bh{padding:10px 12px}#eps-h2 .bh span{font-size:13px;text-align:right}#eps-h2 .bx:first-child .bh span{display:none}#eps-h2 .bx:not(.todo) table,#eps-h2 .bx:not(.todo) tbody{display:block}#eps-h2 .bx:not(.todo) tr:first-child{display:none}#eps-h2 .bx:not(.todo) tr:not([hidden]):not(:first-child){display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:10px 12px;border-top:1px solid #E3E5E8}#eps-h2 .bx:not(.todo) td{border:0;padding:0;width:auto!important}#eps-h2 .bx:not(.todo) tr.np td:first-child{display:none}#eps-h2 .bx:not(.todo) td:nth-child(2):not([colspan]){font-weight:800}#eps-h2 .bx:not(.todo) td[colspan],#eps-h2 .bx:not(.todo) td:nth-child(4),#eps-h2 .bx:not(.todo) td:nth-child(6){flex:1 1 100%}#eps-h2 .bx:not(.todo) td:nth-child(5){flex:1 1 100%;color:#5A6270;font-size:14px}#eps-h2 .act{margin-top:6px}#eps-h2 .act a,#eps-h2 .act button{flex:1 1 auto;justify-content:center;min-height:44px;padding:0 6px}#eps-h2 .act a.go,#eps-h2 .act a.pr{min-width:0;flex-grow:2}#eps-h2 .todo td:last-child{white-space:normal}#eps-h2 .acts{grid-template-columns:repeat(2,minmax(0,1fr))}#eps-h2 .acts a{padding:10px 8px;gap:8px}#eps-h2 .acts i{width:32px;height:32px}#eps-h2 .acts svg{width:21px;height:21px}#eps-h2 .acts a b{font-size:14.5px;line-height:1.2}#eps-h2 .acts a small{font-size:12.5px;overflow-wrap:anywhere}html.eps-h2 .wrap>.grid:not(.h2act){grid-template-columns:repeat(2,minmax(0,1fr))!important}html.eps-h2 .wrap>.grid:not(.h2act)>a.app{padding:10px 8px;gap:8px}html.eps-h2 .wrap>.grid:not(.h2act)>a.app .ico{width:32px;height:32px}html.eps-h2 .wrap>.grid:not(.h2act)>a.app .ico svg{width:21px;height:21px}html.eps-h2 .wrap>.grid:not(.h2act)>a.app h2{font-size:14.5px;line-height:1.2}html.eps-h2 .wrap>.grid:not(.h2act)>a.app p{display:none}html.eps-h2 .wrap>.lab:not(.h2act),html.eps-h2 #eps-fav>.lab{padding:10px 12px}html.eps-h2 .dbtns button{flex:1 1 auto}#eps-hsrch{font-size:15px!important}#eps-hsrch span:last-child{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}"].join("\n"); document.head.appendChild(st); }
  /* ‹ › semaine affichée (13/12/2026, demande de l'enseignant : « passer d'une semaine à une autre avec des flèches sur les côtés ») :
     décalage en semaines par rapport à la semaine montrée d'office, remis à zéro par un appui sur le titre ou au rechargement */
  var h2Wk = 0;
  function h2Card() { if (!HUB) return; var host = document.getElementById("eps-h2"), H = document.documentElement;
    if (!h2On()) { if (host) host.remove(); H.classList.remove("eps-h2"); return; } h2Css(); H.classList.add("eps-h2");
    try { var la = [].filter.call(document.querySelectorAll(".wrap > .lab"), function (x) { return /^Activités$/.test(x.textContent.trim()); })[0]; if (la) { la.classList.add("h2act"); var g = la.nextElementSibling; if (g && g.classList.contains("grid")) g.classList.add("h2act"); } } catch (e) {}
    var now = new Date(), D = (eget() || {}).data, ti = D && D.R && D.w ? edtMe(D) : -1, hm = function (x) { var h = Math.floor(x), m = Math.round((x - h) * 60); return ("0" + h).slice(-2) + ":" + ("0" + m).slice(-2); };
    var JOURL = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"], dayL = null, day = now, wk = [], wkNext = false, todo = [];
    if (ti >= 0) { var DD = h2Days(D, ti, now, 10); for (var i = 0; i < DD.length; i++) { var Lf = DD[i].L; /* après 18 h, ou le vendredi dès l'heure de « semaine prochaine » (16 h), cours du jour finis : on montre les prochains */ if (i === 0 && (now.getHours() >= 18 || ((now.getDay() + 6) % 7 === 4 && +pCommun({ id: "semaine_suivante_h", sec: "Accueil", label: "🏠 « Cette semaine » passe à la semaine suivante le vendredi à partir de … h (0 = seulement le lundi)", type: "number", def: 16 }) > 0 && now.getHours() + now.getMinutes() / 60 >= +pCommun({ id: "semaine_suivante_h", sec: "Accueil", label: "🏠 « Cette semaine » passe à la semaine suivante le vendredi à partir de … h (0 = seulement le lundi)", type: "number", def: 16 }))) && !Lf.some(function (c) { return c.e > now.getHours() + now.getMinutes() / 60; })) continue; if (Lf.length) { dayL = Lf; day = DD[i].d; break; } }
      /* 13/12/2026 (demande de l'enseignant) : dès le vendredi 16 h (réglable, 0 = seulement le lundi), et le week-end, « Semaine prochaine » */
      var jw = (now.getDay() + 6) % 7, hs = +pCommun({ id: "semaine_suivante_h", sec: "Accueil", label: "🏠 « Cette semaine » passe à la semaine suivante le vendredi à partir de … h (0 = seulement le lundi)", type: "number", def: 16 });
      wkNext = !!hs && isFinite(hs) && (jw > 4 || (jw === 4 && now.getHours() + now.getMinutes() / 60 >= hs));
      var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - jw + 7 * ((wkNext ? 1 : 0) + h2Wk)); wk = h2Days(D, ti, mon, 5); }
    var wkRel = (wkNext ? 1 : 0) + h2Wk, MOISC = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
      wkTit = wkRel === 0 ? "Cette semaine" : wkRel === 1 ? "Semaine prochaine" : wkRel === -1 ? "Semaine dernière" : wk.length ? "Semaine du " + wk[0].d.getDate() + " " + MOISC[wk[0].d.getMonth()] : "Semaine";
    var isT = dayL && day.toDateString() === now.toDateString(), ymd = function (d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
    var first = dayL ? dayL.filter(function (c) { return !isT || new Date(day.getTime() + c.e * 3600e3) > now; })[0] : null;
    var rows = dayL ? dayL.map(function (c, k) { var dir = c.ccf ? "ccf" : ACTDIR[c.code], u = dir ? BASE + dir + "/" : "", cl = encodeURIComponent(c.cls), lt = c.ccf ? "CCF" + (c.act ? " · " + c.act : "") : h2Lec(dir, c.cls, day), past = isT && new Date(day.getTime() + c.e * 3600e3) < now, np = npGet(c.cls), col = h2Col(c.code);
        if (!lt && dir && !past && !c.ccf) todo.push({ k: "lec|" + c.cls + "|" + ymd(day), t: "Préparer la leçon de " + (c.act || "EPS") + " (" + c.cls + ") : pas encore de fiche", w: isT ? "aujourd'hui" : day.toLocaleDateString("fr-FR", { weekday: "long" }), h: dir ? prepUrl(dir, c, day) : "" });
        if (np) todo.push({ k: "np|" + c.cls + "|" + np.d, t: c.cls + " : " + np.t, w: "note pour cette leçon" });
        try { if (!past) decroches(c.cls).forEach(function (x) { todo.push({ k: "dec|" + c.cls + "|" + x.n + "|" + ymd(day), t: "⚠ " + x.n + " (" + c.cls + ") : " + x.why.join(", "), w: "à surveiller · pour toi seulement" }); }); } catch (e) {}
        var pri = c.ccf ? BASE + "ccf/" : dir ? (isT && c === first ? u + "?ouvrir=go&cls=" + cl : prepUrl(dir, c, day)) : "";
        return '<tr class="' + (past ? "past" : "") + '"' + (pri ? ' data-h2r="' + esc(pri) + '" style="cursor:pointer"' : "") + '><td class="hh">' + hm(c.s) + " – " + hm(c.e) + "</td><td>" + esc(c.cls) + '</td><td><span class="ac" style="color:' + (c.ccf ? "#B8860B" : col) + ';border-color:' + (c.ccf ? "#B8860B" : col) + '">' + esc(c.ccf ? "CCF" : c.act || "Cours") + (h2Nof(c) ? " " + h2Nof(c) : "") + h2Ccf(c) + "</span></td><td>" + (lt ? esc(lt) : '<span style="color:#8A9099">pas de fiche</span>') + "</td><td>" + esc(c.inf || "—") + '</td><td><div class="act">' +
          (c.ccf ? '<a class="pr" href="' + BASE + 'ccf/">Ouvrir le CCF</a>' : dir ? (isT && c === first ? '<a class="go" href="' + u + "?ouvrir=go&cls=" + cl + '">Lancer la leçon</a>' : '<a class="pr" href="' + prepUrl(dir, c, day) + '">Préparer</a>') + '<a href="' + u + "?ouvrir=live&cls=" + cl + '" title="Appel et leçon en cours">Appel</a><a href="#" data-dbord="' + esc(c.cls) + '">Bilan</a>' : "") + '<button type="button" data-npt="' + k + '" title="Note pour la prochaine fois">Note</button></div></td></tr>' +
          '<tr class="np" data-npr="' + k + '"' + (np ? "" : " hidden") + '><td></td><td colspan="5"><textarea data-np="' + esc(c.cls) + '" maxlength="400" placeholder="Note pour la prochaine fois…">' + esc(np ? np.t : "") + "</textarea></td></tr>"; }).join("") : "";
    try { var C = jget("eps.cn.ech", null), T0 = today(); ((C && C.L) || []).forEach(function (x) { var n = Math.round((new Date(x.d + "T12:00:00") - new Date(T0 + "T12:00:00")) / 864e5); if (n < 0 || n > 21) return; var b = [];
        if (x.sans) b.push(x.sans + " élève" + (x.sans > 1 ? "s" : "") + " sans note"); if (x.manq) b.push(x.manq + " note" + (x.manq > 1 ? "s" : "") + " manquante" + (x.manq > 1 ? "s" : ""));
        todo.push({ k: "ech|" + x.k + "|" + x.cls + "|" + x.d, t: (x.k === "cc" ? "Conseil de classe " : "Fin de période ") + x.cls + (b.length ? " : " + b.join(", ") : ""), w: n === 0 ? "aujourd'hui" : n === 1 ? "demain" : "dans " + n + " jours", h: BASE + "referentiel/#cc=" + encodeURIComponent(x.cls) }); }); } catch (e) {}
    /* 🗓 Mes activités (11/12/2026, demande de l'enseignant) : la classe qui a l'activité en ce moment en premier et en foncé ; celle qui l'aura plus tard en gris avec « dès le jj/mm » ; celle qui l'a finie en bordeaux, à la fin (d'après l'emploi du temps : actEtat) */ var h2ClsEtat = function (L, code) { var R = { encours: 0, avenir: 1, fini: 2, sans: 3 }, X = L.map(function (c, i) { var e = null; try { e = code ? actEtat(c, code) : null; } catch (er) {} return { c: c, e: e, i: i }; }); X.sort(function (x, y) { return (x.e ? R[x.e.k] : 0) - (y.e ? R[y.e.k] : 0) || (x.e && y.e && x.e.a && y.e.a ? (x.e.a < y.e.a ? -1 : x.e.a > y.e.a ? 1 : 0) : 0) || x.i - y.i; }); var dj = function (d) { return d ? d.slice(8, 10) + "/" + d.slice(5, 7) : ""; }; return X.map(function (x) { var k = x.e ? x.e.k : "encours"; if (k === "avenir") return '<span style="color:#8A8F98;font-weight:500" title="' + esc(x.e.t) + '">' + esc(x.c) + " (dès le " + esc(dj(x.e.a)) + ")</span>"; if (k === "fini") return '<span style="color:#7B1E2B;font-weight:600" title="' + esc(x.e.t) + '">' + esc(x.c) + " (fini)</span>"; return '<span style="color:#1B1E24;font-weight:800">' + esc(x.c) + "</span>"; }).join(" · "); }; var OK = jget("eps.h2.ok", {}) || {};
    var acts = [].slice.call(document.querySelectorAll(".wrap > .grid.h2act > a.app"));
    var actH = acts.map(function (a) { var code = Object.keys(ACTDIR).filter(function (k) { return a.getAttribute("href") === ACTDIR[k] + "/" || a.getAttribute("href") === (k === "ori" ? "course-orientation/" : "") ; })[0], h2 = a.querySelector("h2"), ico = a.querySelector(".ico"), col = ico ? getComputedStyle(ico).backgroundColor : "#5A6270";
      var cls = []; try { if (ti >= 0) D.R.forEach(function (r) { if (r[3] !== ti) return; String(r[6] || "").split(",").some(function (t) { if (!t || /^[scou]$/.test(t)) return false; var ac = (D.acts || [])[+t.split("~")[0].split(".")[0]] || ""; var hr = a.getAttribute("href") || ""; if (ACTDIR[actCode(ac)] && hr.indexOf(ACTDIR[actCode(ac)]) === 0 || (actCode(ac) === "ori" && /orientation/.test(hr))) { if (cls.indexOf(r[4]) < 0) cls.push(r[4]); return true; } return false; }); }); } catch (e) {}
      return { n: cls.length, h: '<a href="' + esc(a.getAttribute("href")) + '" style="border-top-color:' + col + '">' + (ico ? '<i class="ico tch" style="background:' + col + '">' + ico.innerHTML + "</i>" : "") + "<span><b>" + esc(h2 ? h2.textContent : "") + "</b><small>" + (cls.length ? h2ClsEtat(cls, code) : "—") + "</small></span></a>" }; }).map(function (x, i) { x.i = i; return x; }).sort(function (a, b) { return (b.n > 0) - (a.n > 0) || a.i - b.i; }).map(function (x, i, A) { return x; });
    /* 14/12/2026 : « Mes activités » ne montre que celles où j'ai une classe ; les autres sont repliées sous « Autres activités » (tout reste affiché si aucune n'a de classe, ex. emploi du temps pas encore choisi) */
    var actMine = actH.filter(function (x) { return x.n > 0; }), actOth = actH.filter(function (x) { return !(x.n > 0); });
    if (!actMine.length) { actMine = actH; actOth = []; }
    var actOthH = actOth.length ? '<details class="h2oth"><summary>Autres activités (' + actOth.length + ')</summary><div class="acts">' + actOth.map(function (x) { return x.h; }).join("") + "</div></details>" : "";
    actH = actMine.map(function (x) { return x.h; }).join("");
    /* bas de l'accueil : même présentation que « Mes activités » (liseré de la couleur de l'outil) */
    [].forEach.call(document.querySelectorAll(".wrap>.grid:not(.h2act)>a.app"), function (a) { var i = a.querySelector(".ico"); if (i && !a._h2c) { a._h2c = 1; a.style.borderTopColor = getComputedStyle(i).backgroundColor; } });
    var dsp = []; try { dsp = activeOn(); } catch (e) {}
    var html = '<div><div class="bx"><div class="bh"><b>' + (dayL ? (isT ? "Aujourd'hui" : "Prochains cours") + " · " + day.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "Aujourd'hui · " + now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })) + "</b><span>d'après ton emploi du temps</span></div>" +
      (dayL ? "<table data-eps-nosort><tr><th>Heure</th><th>Classe</th><th>Activité</th><th>Leçon</th><th>Salle</th><th></th></tr>" + rows + "</table>" : '<p style="margin:0;padding:14px 16px;color:#5A6270">' + (ti < 0 ? 'Ton emploi du temps n\'est pas encore renseigné : <a href="' + BASE + 'edt/" style="color:#6A3FA0;font-weight:700">ouvrir l\'emploi du temps</a>.' : "Pas de cours dans les 10 prochains jours.") + "</p>") + "</div>" +
      '<div class="bx todo"><div class="bh"><b>À faire</b><span>' + todo.filter(function (x) { return !OK[x.k]; }).length + "</span></div>" + (todo.length ? "<table data-eps-nosort>" + todo.map(function (x) { return '<tr class="' + (OK[x.k] ? "ok" : "") + '"><td><input type="checkbox" data-tdk="' + esc(x.k) + '"' + (OK[x.k] ? " checked" : "") + "></td><td>" + (x.h ? '<a href="' + esc(x.h) + '">' + esc(x.t) + "</a>" : esc(x.t)) + "</td><td>" + esc(x.w || "") + "</td></tr>"; }).join("") + "</table>" : '<p style="margin:0;padding:12px 16px;color:#5A6270">Rien à faire pour l\'instant.</p>') + "</div>" +
      '<div class="bx"><div class="bh"><b>Mes activités</b><span>touche pour ouvrir</span></div><div class="acts">' + actH + "</div>" + actOthH + "</div></div>" +
      '<aside><div class="sh">Dispensés aujourd\'hui<b>' + dsp.length + "</b></div>" + (dsp.length ? dsp.slice(0, 8).map(function (x) { return '<div class="sr"><span><b>' + esc(String(x.nom || x.eleve || "").replace(/["“”]+/g, " ").replace(/\s+/g, " ").trim()) + "</b>" + (x.cls || x.classe ? " (" + esc(x.cls || x.classe) + ")" : "") + "<br><small>jusqu'au " + esc(fmt(x.au)) + "</small></span></div>"; }).join("") : '<div class="sr"><small>Aucun élève dispensé aujourd\'hui</small></div>') +
      '<div class="sr"><span><i class="ico tch" data-dsi style="--t:46px;cursor:pointer" title="Saisir une dispense"><span class="fc"><img src="' + BASE + 'icones/dispenses.webp" alt="Dispenses" width="40" height="40"></span></i></span><button type="button" data-dsv>Voir</button><button type="button" data-dsm>Gérer</button></div>' +
      (wk.length ? '<div class="sh h2wsh"><button type="button" class="h2wa" data-h2wk="-1" aria-label="Semaine précédente">‹</button><span class="h2wt"' + (h2Wk ? ' data-h2wk="0" title="Revenir à la semaine en cours"' : "") + ">" + wkTit + (h2Wk ? ' <small>↺</small>' : "") + '</span><b>' + (function (n) { return n + " leçon" + (n > 1 ? "s" : ""); })(wk.reduce(function (s, x) { return s + x.L.filter(function (c) { return !c.ccf; }).length; }, 0)) + '</b><button type="button" class="h2wa" data-h2wk="1" aria-label="Semaine suivante">›</button></div><div class="wk">' + wk.map(function (x, i) { var t = x.d.toDateString() === now.toDateString(); return '<div class="' + (t ? "t" : "") + '">' + JOURL[i] + " " + x.d.getDate() + (x.L.length ? "" : " · ") + (x.L.length ? x.L.map(function (c) { var dr = !c.ccf && ACTDIR[c.code], fut = x.d >= new Date(now.getFullYear(), now.getMonth(), now.getDate()), tg = dr && fut ? 'a href="' + prepUrl(dr, c, x.d) + '" title="Préparer la leçon de ce cours" style="color:inherit;text-decoration:none"' : "span"; return '<' + tg + ' class="wl"><b>' + esc(c.cls) + "</b> · " + (c.ccf ? '<span style="color:#B8860B;font-weight:800">CCF</span> ' + esc(c.act || "") : esc(c.act || "Cours") + (h2Nof(c) ? ' <b class="nof">' + h2Nof(c) + "</b>" : "") + h2Ccf(c)) + "</" + (dr && fut ? "a" : "span") + ">"; }).join("") : (x.X && x.X.length ? "" : "—")) + (x.X && x.X.length ? (x.L.length ? " · " : "") + '<small style="color:#8A8F98">' + esc(h2Why(x.X)) + "</small>" : "") + "</div>"; }).join("") + "</div>" : "") + "</aside>";
    /* 🏟 style « Terrain » (01/01/2027) : la prochaine leçon sur son sol et la semaine en couloirs, au-dessus du tableau du jour */
    if (window.EPSSOL && EPSSOL.on) try { var fc = first || (dayL && dayL[0]) || null, fdi = fc && !fc.ccf ? ACTDIR[fc.code] : "", fl = !!(first && isT && fdi); html = EPSSOL.jour({ c: fc, lec: fc && !fc.ccf ? h2Lec(fdi, fc.cls, day) : "", jour: day, isT: isT, now: now, go: fc ? (fc.ccf ? BASE + "ccf/" : fdi ? (fl ? BASE + fdi + "/?ouvrir=go&cls=" + encodeURIComponent(fc.cls) : prepUrl(fdi, fc, day)) : "") : "", lancer: fl, appel: fl ? BASE + fdi + "/?ouvrir=live&cls=" + encodeURIComponent(fc.cls) : "", wk: wk, pq: h2Why, tit: wkTit, dec: h2Wk, dir: function (k) { return ACTDIR[k] || ""; }, prep: function (k, d) { return prepUrl(ACTDIR[k.code], k, d); } }) + html; } catch (e) { console.warn(e); }
    if (window.EPSSOL && EPSSOL.liens) try { var fl2 = (document.querySelector("#live-now a[href]") || {}).getAttribute ? document.querySelector("#live-now a[href]").getAttribute("href") : ""; EPSSOL.liens({ prep: dayL && (first || dayL[0]) && !(first || dayL[0]).ccf && ACTDIR[(first || dayL[0]).code] ? prepUrl(ACTDIR[(first || dayL[0]).code], first || dayL[0], day) : "", live: fl2 || (first && isT && ACTDIR[first.code] ? BASE + ACTDIR[first.code] + "/?ouvrir=live&cls=" + encodeURIComponent(first.cls) : "") }); } catch (e) {}
    var ae = document.activeElement; if (host && ae && host.contains(ae) && ae.tagName === "TEXTAREA") return;
    if (!host) { host = document.createElement("div"); host.id = "eps-h2"; var w = document.querySelector(".wrap"), sr = document.getElementById("eps-hsrch"); if (!w) return; w.insertBefore(host, sr ? sr.nextSibling : w.firstChild); }
    if (host._h === html) return; host._h = html; host.innerHTML = html;
    [].forEach.call(host.querySelectorAll("[data-dbord]"), function (a) { a.onclick = function (e) { e.preventDefault(); classeBord(a.getAttribute("data-dbord")); }; });
    [].forEach.call(host.querySelectorAll("[data-npt]"), function (b) { b.onclick = function () { var r = host.querySelector('[data-npr="' + b.getAttribute("data-npt") + '"]'); if (r) { r.hidden = !r.hidden; if (!r.hidden) try { r.querySelector("textarea").focus(); } catch (e) {} } }; });
    [].forEach.call(host.querySelectorAll("[data-np]"), function (t) { var tm = 0, sv = function () { clearTimeout(tm); npSet(t.getAttribute("data-np"), t.value.trim()); }; t.oninput = function () { clearTimeout(tm); tm = setTimeout(sv, 900); }; t.onchange = sv; });
    [].forEach.call(host.querySelectorAll("[data-tdk]"), function (c) { c.onchange = function () { var O = jget("eps.h2.ok", {}) || {}, k = c.getAttribute("data-tdk"); if (c.checked) O[k] = Date.now(); else delete O[k]; jsetS("eps.h2.ok", O); host._h = ""; h2Card(); }; });
    /* 14/12/2026 : un appui sur un cours d'« Aujourd'hui » = son action principale (Lancer la leçon ou Préparer), sans passer par « Choisis ta classe » */
    [].forEach.call(host.querySelectorAll("tr[data-h2r]"), function (r) { r.onclick = function (e) { if (e.target.closest("a,button,input,textarea")) return; location.href = r.getAttribute("data-h2r"); }; });
    [].forEach.call(host.querySelectorAll("[data-h2wk]"), function (b) { b.onclick = function () { var v = +b.getAttribute("data-h2wk"); h2Wk = v ? h2Wk + v : 0; host._h = ""; h2Card(); }; });
    var dv = host.querySelector("[data-dsv]"); if (dv) dv.onclick = function () { try { EPSD.show(); } catch (e) {} }; var dm = host.querySelector("[data-dsm]"), di = host.querySelector("[data-dsi]"); if (di && dm) di.onclick = function () { dm.click(); }; if (dm) dm.onclick = function () { try { EPSD.manage(); } catch (e) {} }; }
  /* 📝 note pour la prochaine fois (28/11/2026) : une note par classe, écrite après la leçon (accueil ou 📡 Leçon en cours), réaffichée au prochain cours ;
     magasin eps.console.v1 (« cs| », synchronisé) : np|<classe> {k:"np", cls, t, d} */
  function npGet(c) { var o = stLd("eps.console.v1").items["np|" + cmp(c)]; return o && !o.del && o.t ? { t: String(o.t), d: o.d || "" } : null; }
  function npSet(c, t) { var old = npGet(c); if ((old ? old.t : "") === (t || "")) return; stPutRaw("eps.console.v1", t ? { id: "np|" + cmp(c), k: "np", cls: c, t: t, d: today() } : { id: "np|" + cmp(c), del: 1 }); try { clearTimeout(timer); timer = setTimeout(sync, 1500); } catch (e) {} }
  /* ⏳ échéances sur l'accueil (28/11/2026) : conseil de classe (date posée dans Suivi et compétences → 🎓 Conseil de classe) ou fin de période qui approche,
     avec les élèves sans note et les notes manquantes. Le calcul est fait par la page referentiel/ (seule à savoir lire toutes les notes), ouverte dans un cadre
     invisible quand le résumé a plus de 3 min (?ech=1), qui écrit le résumé dans eps.cn.ech ; délai réglable (⚙ Paramètres du carnet, 0 = jamais). */
  var ECH_T = 0;
  function echCard() { if (!HUB) return; var host = document.getElementById("eps-ech"); if (!isTeacher()) { if (host) host.remove(); return; }
    var cf = stLd("eps.ref.v1").items["cn|cfg"] || {}, win = cf.ech != null && isFinite(+cf.ech) ? +cf.ech : 14; if (!(win > 0)) { if (host) host.remove(); return; }
    var C = jget("eps.cn.ech", null);
    if ((!C || !C.at || Date.now() - C.at > 3 * 60e3) && Date.now() - ECH_T > 3 * 60e3) { ECH_T = Date.now(); try { var f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.style.cssText = "position:fixed;left:-9999px;top:0;width:900px;height:600px;opacity:0;pointer-events:none"; f.src = BASE + "referentiel/?ech=1"; document.body.appendChild(f); setTimeout(function () { f.remove(); try { echCard(); } catch (e) {} }, 9000); } catch (e) {} }
    var T = today(), dj = function (d) { return Math.round((new Date(d + "T12:00:00") - new Date(T + "T12:00:00")) / 864e5); }, L = ((C && C.L) || []).filter(function (x) { var n = dj(x.d); return n >= 0 && n <= win; }).sort(function (a, b) { return a.d.localeCompare(b.d) || String(a.cls).localeCompare(String(b.cls)); });
    var nxs = L.map(function (x) { return x.k + "|" + x.cls + "|" + x.per + "|" + x.d + "|" + (dj(x.d) <= 3 ? 1 : 0); }).join(";");
    if (!L.length || nxOff("ech", nxs)) { if (host) host.remove(); return; }
    if (!host) { host = document.createElement("div"); host.id = "eps-ech"; var l0 = document.querySelector(".wrap > .lab"); if (l0) l0.parentNode.insertBefore(host, l0); else return; }
    var hh = '<div class="lab" style="display:flex;align-items:center;gap:8px"><span>⏳ Échéances</span>' + nxBtn("ech", nxs, "Masquer les échéances (elles reviennent à la prochaine nouveauté)") + '</div><div style="display:grid;gap:6px;margin:0 0 14px">' + L.map(function (x) { var n = dj(x.d), q = n === 0 ? "aujourd'hui" : n === 1 ? "demain" : "dans " + n + " jours", bits = [];
        if (x.sans) bits.push(x.sans + " élève" + (x.sans > 1 ? "s" : "") + " sans note"); if (x.manq) bits.push(x.manq + " note" + (x.manq > 1 ? "s" : "") + " manquante" + (x.manq > 1 ? "s" : "")); if (x.al) bits.push(x.al + " leçon" + (x.al > 1 ? "s" : "") + " sans évaluation");
        return '<a href="' + BASE + "referentiel/#cc=" + encodeURIComponent(x.cls) + '" style="display:block;text-decoration:none;color:#14171C;background:#fff;border:1.5px solid #E6E1D6;border-left:6px solid ' + (n <= 3 ? "#C62828" : "#E0A23C") + ';border-radius:6px;padding:8px 14px"><b>' + (x.k === "cc" ? "🎓 Conseil de classe" : "📅 Fin du " + esc(x.per)) + " · " + esc(x.cls) + (x.k === "cc" ? " · " + esc(x.per) : "") + "</b> " + q + " (" + x.d.slice(8) + "/" + x.d.slice(5, 7) + ")" + (bits.length ? '<span style="color:#9C2B10;font-weight:700"> · ' + esc(bits.join(" · ")) + "</span>" : '<span style="color:#1B7A2E;font-weight:700"> · ✓ notes complètes</span>') + "</a>"; }).join("") + "</div>";
    if (host._h !== hh) { host._h = hh; host.innerHTML = hh; nxBind(host, function () { host._h = ""; echCard(); }); } }
  if (HUB) { setTimeout(function () { try { echCard(); } catch (e) {} }, 2500); setInterval(function () { try { echCard(); } catch (e) {} }, 20000); addEventListener("storage", function (e) { if (e && e.key === "eps.cn.ech") try { echCard(); } catch (x) {} }); }
  var DBTN = "display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1.5px solid #14171C;color:#14171C;background:#fff;text-decoration:none;font:800 15px system-ui,sans-serif";
  /* 🔍 une seule barre de recherche sur l'accueil (mode enseignant, 04/12/2026) : élève, classe, situation, leçon, réglage */
  function hubSearch() { if (!HUB) return; var b = document.getElementById("eps-hsrch"); if (!isTeacher()) { if (b) b.style.display = "none"; return; } if (b) { if (b.style.display !== "flex") b.style.display = "flex"; return; }
    var w = document.querySelector(".wrap"); if (!w) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-hsrch";
    b.style.cssText = "display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0 0 14px;padding:0 16px;border:1.5px solid #C9C3B6;border-radius:3px;background:#fff;color:#6A6F78;font:600 17px system-ui,sans-serif;text-align:left;cursor:pointer";
    b.innerHTML = '<span style="font-size:20px">🔍</span><span>Rechercher…</span>'; b.onclick = function () { searchStudents(); }; w.insertBefore(b, w.firstChild); }
  /* 08/12/2026 : recherche, cartes du jour et échéances posées avant l'affichage de l'accueil (avant : 0,9 à 2,5 s après, tout descendait) */
  /* ⚡ emploi du temps absent de la tablette (neuve, données effacées) : relevé tout de suite, avant l'échange complet */
  if (HUB) setTimeout(function () { try { var cf = shCfg(); if (cf && !window.EPS_SIM && navigator.onLine !== false && !(eget().data) && window.crypto && crypto.subtle) syncEdt(cf).then(function () { try { edtApply(); } catch (e) {} }).catch(function () {}); } catch (e) {} }, 0);
  if (HUB) setTimeout(function () { [hubSearch, dayCard, h2Card, echCard].forEach(function (f) { try { f(); } catch (e) {} }); window.EPSHUBOK = true; }, 0);
  if (HUB) { setTimeout(function () { try { hubSearch(); } catch (e) {} }, 900); setInterval(function () { try { hubSearch(); } catch (e) {} }, 3000); }
  if (HUB) { setTimeout(function () { try { dayCard(); } catch (e) {} }, 1200); setInterval(function () { try { dayCard(); } catch (e) {} }, 60000); document.addEventListener("visibilitychange", function () { if (!document.hidden) try { dayCard(); } catch (e) {} }); }
  if (HUB) { setTimeout(function () { try { h2Card(); } catch (e) {} }, 1300); setInterval(function () { try { h2Card(); } catch (e) {} }, 30000); document.addEventListener("visibilitychange", function () { if (!document.hidden) try { h2Card(); } catch (e) {} }); window.addEventListener("eps-teach", function () { try { h2Card(); } catch (e) {} }); }
  /* 📅 Agenda Pronote (07/12/2026) : relu en mode enseignant sur l'accueil, dans la console et dans les applis (lien reçu par le partage : magasin ic|, suivi ici
     sur l'accueil et la console, pas seulement dans l'Emploi du temps) ; l'accueil se redessine quand l'agenda ou l'emploi du temps change. */
  (function () { var reg = false; function go() { try { if (!isTeacher() || window.EPS_VUE_ELEVE) return; if (!reg && (HUB || window.EPS_CONSOLE) && appDir() !== "edt") { reg = true; var last = icalUrl(); EPSD.store({ key: KICS, pre: "ic|", onChange: function () { var u = icalUrl(); if (u !== last) { last = u; icalRefresh(true); } } }); } icalRefresh(false); } catch (e) {} }
    setTimeout(go, 2500); setInterval(go, 60000); window.addEventListener("eps-edt", function () { try { if (HUB) { h2Card(); dayCard(); } } catch (e) {} }); })();
  /* 💾 accueil : date de la dernière sauvegarde, en clair sous « Réglages » (enseignant) */
  function bkLine() { if (!HUB) return; var rs = document.getElementById("eps-regsum"); if (!rs) return; var p = document.getElementById("eps-bk"); if (!isTeacher()) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.id = "eps-bk"; p.style.cssText = "margin:4px 0 0;font-size:14px;font-weight:700"; rs.parentNode.insertBefore(p, rs.nextSibling); }
    var r = rget(), f = +r.lastBackup || 0, d = function (t) { return new Date(t).toLocaleDateString("fr-FR"); }, old = function (t) { return !t || Date.now() - t > (lastBackupJ ? 2 : 9) * 864e5; }, xl = 0; try { xl = +localStorage.getItem("eps.cn.xlsx") || 0; } catch (e) {}
    var drv = lastBackup ? new Date(lastBackup).getTime() : 0, ok = !old(drv) || !old(f);
    p.style.color = ok ? "#1B7A2E" : "#9C2B10";
    p.textContent = (ok ? "💾 " : "⚠ ") + "Sauvegarde Drive : " + (drv ? d(drv) : lastBackup === 0 ? "non installée" : "inconnue") + " · fichier sur l'appareil : " + (f ? d(f) : "jamais") + (xl ? " · carnet Excel : " + d(xl) : ""); }
  if (HUB) setInterval(function () { try { bkLine(); } catch (e) {} }, 3000);
  function fortBtn(extra) { var b = document.createElement("button"); b.type = "button"; b.className = "epsb eps-fortb"; b.setAttribute("aria-label", "Contraste fort, pour le soleil"); b.title = "Contraste fort (soleil)"; b.textContent = "☀"; if (extra) b.style.cssText = extra;
    b.onclick = function (e) { e.stopPropagation(); try { localStorage.setItem("eps.fort", fortOn() ? "0" : "1"); } catch (er) {} fortApply(); }; return b; }
  try { var fst = document.createElement("style"); fst.textContent = "html.eps-fort{filter:contrast(1.12) saturate(1.2)}html.eps-fort body *:not(svg):not(path):not(circle):not(rect):not(line){border-color:#14171C!important}html.eps-fort button,html.eps-fort .btn,html.eps-fort .tab{font-weight:800}html.eps-fort .mut,html.eps-fort small,html.eps-fort .m{color:#3B4047!important}"; document.head.appendChild(fst); fortApply();
    /* 🔆 Affichage : ☀ contraste fort et 🌙 thème sombre réunis en UN bouton du bandeau (29/11/2026, demande de l'enseignant : moins d'icônes) ;
       un appui ouvre les deux réglages. L'écran « Choisis ta classe » garde son ☀ seul. */
    setInterval(barReg(function () { try { if (HUB) return; var sl = epsSlot(); if (sl && !sl.querySelector(".eps-dispb")) { sl.appendChild(dispBtn()); fortApply(); nuitApply(); }
      var gh = document.querySelector(".epsg .epsg-hd"); if (gh && !gh.querySelector(".eps-fortb")) { var hm = gh.querySelector(".epsg-home"), fb = fortBtn("height:40px;min-width:44px;border-radius:10px;border:1.5px solid #3A3F47;background:none;color:#D5D8DE;font-size:18px;cursor:pointer;margin-right:8px"); if (hm) gh.insertBefore(fb, hm); else gh.appendChild(fb); fortApply(); } } catch (e) {} }), 1500); } catch (e) {}

  /* ⋯ Téléphone (05/12/2026, proposition acceptée) : sous 600 px, les outils peu utilisés de la barre (📣 📊 🔍 🔆 📖) passent dans un seul
     bouton « ⋯ » ; la fenêtre qu'il ouvre (au-dessus de tout) touche le vrai bouton. Au-delà de 600 px, rien ne change. */
  (function () {
    var SEL = "#eps-sigb,#eps-ovw,#eps-find,.eps-dispb,.eps-cultb", st = document.createElement("style");
    st.textContent = "#eps-more{display:none}@media(max-width:600px){[data-eps-bar] .eps-mh{display:none!important}#eps-more{display:inline-flex!important;align-items:center;justify-content:center;font-size:20px;font-weight:900;min-width:44px}}" +
      ".eps-more-ov{position:fixed;inset:0;z-index:2147483600;background:rgba(10,12,16,.45);display:flex;align-items:flex-start;justify-content:flex-end;padding:64px 10px 10px}.eps-more-ov>div{background:#fff;border-radius:6px;min-width:250px;max-width:92vw;box-shadow:0 12px 40px rgba(0,0,0,.35);overflow:hidden}" +
      ".eps-more-ov button{display:flex;align-items:center;gap:12px;width:100%;height:52px;padding:0 16px;border:0;border-bottom:1px solid #EEE9DF;background:#fff;font:600 16px system-ui,sans-serif;color:#14171C;text-align:left;cursor:pointer}.eps-more-ov button:last-child{border-bottom:0}.eps-more-ov button span{width:26px;font-size:20px;text-align:center}";
    (document.head || document.documentElement).appendChild(st);
    function open() { var bar = document.querySelector("#eps-more") && document.querySelector("#eps-more").closest("[data-eps-bar]") || document; var L = [].slice.call(bar.querySelectorAll(SEL)).filter(function (b) { return b.style.display !== "none"; });
      if (!L.length) return; var o = document.createElement("div"); o.className = "eps-more-ov"; o.innerHTML = '<div role="menu" aria-label="Autres outils">' + L.map(function (b, i) { var ic = (b.textContent || "").trim().split(/\s+/)[0] || "•", lab = (b.getAttribute("aria-label") || b.title || ic).split(" (")[0].split(" : ")[0]; if (!/[A-Za-zÀ-ÿ]{3}/.test(lab)) lab = ({ "🔍": "Rechercher un élève ou une leçon", "🔆": "Affichage", "📣": "Message aux tablettes", "📖": "Culture et lexique", "📊": "Vue d'ensemble des classes", "🏅": "Récompenses", "🔄": "Mettre à jour" })[ic] || b.title || lab; /* 07/12/2026 : un bouton sans nom n'apparaît plus comme une simple icône */ return '<button type="button" role="menuitem" data-k="' + i + '"><span>' + ic + "</span>" + lab.replace(/</g, "&lt;") + "</button>"; }).join("") + "</div>";
      o.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); o.remove(); if (b) { var t = L[+b.dataset.k]; setTimeout(function () { try { t.click(); } catch (x) {} }, 30); } }); document.body.appendChild(o); }
    setInterval(barReg(function () { try { if (HUB) return; var sl = epsSlot(); if (!sl) return; [].forEach.call(sl.querySelectorAll(SEL), function (b) { if (!b.classList.contains("eps-mh")) b.classList.add("eps-mh"); });
      var m = sl.querySelector("#eps-more"); if (!m) { m = document.createElement("button"); m.type = "button"; m.id = "eps-more"; m.className = "epsb"; m.textContent = "⋯"; m.title = "Autres outils"; m.setAttribute("aria-label", "Autres outils"); m.onclick = open; }
      if (sl.lastElementChild !== m) sl.appendChild(m); } catch (e) {} }), 1500);
  })();

  /* ================= ▦ Style « emboîté et lissé » à l'intérieur des applis (28/11/2026, demande de l'enseignant : « je n'aime pas les éléments ronds »,
     modèle iDoceo ; pas sur l'accueil) =================
     1) feuille commune : onglets enseignant en blocs jointifs, segments collés (.epse-seg), onglet / segment actif en couleur pleine ;
     2) passe légère : tout élément dont l'arrondi dépasse 6 px passe à 4 px (les petits repères de couleur de 14 px ou moins restent ronds) ;
     3) boutons voisins seuls sur une ligne (barre de choix ou d'actions) collés en une barre.
     Une seule fois par élément (data-eps-sq / data-eps-seg). */
  /* Moteur dans eps-lists.js (window.EPSBOXY), chargé en tête : il agit avant l'affichage (29/11/2026 : les boutons ne passent plus
     de rond à carré). Ici, seulement un relais si la page l'a désactivé puis réactivé. */
  (function boxy() {
    if (HUB || window.EPS_NO_BOXY) return;
    if (window.EPSBOXY) window.EPSBOXY.start();
  })();

  /* ================= ↕ Tableaux : tri par colonne et largeur réglable, partout (28/11/2026, demande de l'enseignant) =================
     Un appui sur un titre de colonne trie (▲ puis ▼ puis sans tri) ; plusieurs critères : le dernier titre touché passe en premier, les précédents
     départagent (1, 2, 3 à côté des flèches). Les lignes de bilan (« Moyenne… », « Classe », « Total ») restent en bas. Poignée au bord droit d'un
     titre : glisser pour régler la largeur (double appui : largeur d'origine). Tri gardé le temps de la session, largeurs gardées sur l'appareil.
     Tableaux concernés : 1 à 3 rangées de titres (cases fusionnées comprises), au moins 3 lignes ; [data-eps-nosort] pour en exclure un.
     Tableau plus large que son cadre : barre de défilement horizontal collée en bas de l'écran sur ordinateur (.eps-hs), glisser au doigt sur tablette. */
  (function tables() {
    var KS = "eps.tblsort", KW = "eps.tblw";
    function jg(st, k) { try { return JSON.parse(st.getItem(k) || "{}") || {}; } catch (e) { return {}; } }
    function js(st, k, v) { try { st.setItem(k, JSON.stringify(v)); } catch (e) {} }
    try { var cs = document.createElement("style"); cs.textContent = "th.eps-ths{cursor:pointer;user-select:none;-webkit-user-select:none}th.eps-ths .eps-ar{font-size:11px;margin-left:3px;color:#6A6F78;white-space:nowrap}th.eps-ths.eps-on .eps-ar{color:#14171C}" +
      "th.eps-thw{position:relative}th .eps-rz{position:absolute;top:0;right:-4px;width:9px;height:100%;cursor:col-resize;z-index:3;touch-action:none}th:last-child>.eps-rz{right:0}th .eps-rz:hover,th .eps-rz.on{background:rgba(31,95,139,.35)}" +
      "td.eps-cut,th.eps-cut{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      /* ⇆ défilement horizontal : barre de défilement collée en bas de l'écran sur ordinateur, glisser au doigt sur tablette */
      ".eps-hsw{-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}" +
      ".eps-hs{position:sticky;bottom:0;z-index:20;height:18px;overflow-x:auto;overflow-y:hidden;background:rgba(245,243,238,.94);border-top:1px solid #E6E1D6}.eps-hs>div{height:1px}" +
      ".eps-hs::-webkit-scrollbar{height:14px}.eps-hs::-webkit-scrollbar-thumb{background:#8A8478;border-radius:3px;border:3px solid rgba(245,243,238,.94)}.eps-hs::-webkit-scrollbar-track{background:transparent}.eps-hs{scrollbar-width:auto;scrollbar-color:#8A8478 transparent}" +
      "@media (pointer:coarse){.eps-hs{display:none!important}}" +
      /* colonne des noms figée quand le tableau défile de gauche à droite */
      ".eps-hsx table tr>td:first-child,.eps-hsx table tr>th:first-child{position:sticky;left:0;z-index:2;background-color:#fff;box-shadow:2px 0 0 rgba(0,0,0,.06)}.eps-hsx table thead tr>th:first-child{background-color:#FAF8F3;z-index:4}"; (document.head || document.documentElement).appendChild(cs); } catch (e) {}
    /* titres : rangées de titres (thead, sinon premières rangées faites de th), positions réelles des colonnes (cases fusionnées comprises) ;
       un titre « feuille » = une seule colonne et qui descend jusqu'à la dernière rangée de titres : c'est lui qui trie et règle la largeur */
    function head(t) { var H = t.tHead && t.tHead.rows.length ? Array.prototype.slice.call(t.tHead.rows) : [], i;
      if (!H.length) for (i = 0; i < t.rows.length; i++) { var r = t.rows[i]; if (r.cells.length && Array.prototype.every.call(r.cells, function (c) { return c.tagName === "TH"; })) H.push(r); else break; }
      if (!H.length || H.length > 3) return null; var occ = [], leaves = [], ncol = 0;
      H.forEach(function (r, ri) { occ[ri] = occ[ri] || []; var col = 0; Array.prototype.forEach.call(r.cells, function (c) { while (occ[ri][col]) col++; var cspan = Math.max(1, c.colSpan || 1), rspan = Math.max(1, c.rowSpan || 1);
          for (var a = 0; a < rspan; a++) { occ[ri + a] = occ[ri + a] || []; for (var b = 0; b < cspan; b++) occ[ri + a][col + b] = 1; }
          if (cspan === 1 && ri + rspan >= H.length) leaves.push({ th: c, col: col }); col += cspan; if (col > ncol) ncol = col; }); });
      return leaves.length >= 2 ? { H: H, leaves: leaves, n: ncol } : null; }
    function body(t, h) { var R = []; Array.prototype.forEach.call(t.tBodies.length ? t.tBodies : [t], function (b) { Array.prototype.forEach.call(b.rows, function (r) { if (h.H.indexOf(r) < 0 && r.parentNode !== t.tHead) R.push(r); }); }); return R; }
    function cellAt(r, col) { var x = 0; for (var i = 0; i < r.cells.length; i++) { var c = r.cells[i]; if (x === col) return c; x += Math.max(1, c.colSpan || 1); if (x > col) return null; } return null; }
    function cols(r) { var n = 0; Array.prototype.forEach.call(r.cells, function (c) { n += Math.max(1, c.colSpan || 1); }); return n; }
    function keyOf(h) { return location.pathname + "|" + h.leaves.map(function (l) { return (l.th.textContent || "").replace(/[▲▼↕\d·]/g, "").trim().slice(0, 18); }).join("|"); }
    function isFoot(r) { var c = r.cells[0]; return r.classList.contains("cn-cl") || (c && c.tagName === "TH") || /^(moyenne|moy\.|classe|total|bilan)\b/i.test(((c && c.textContent) || "").trim()); }
    function val(c) { if (!c) return null; var t = (c.getAttribute("data-sort") || c.textContent || "").trim(); if (!t || /^[–—·-]$/.test(t)) return null; var m = /^(-?\d+(?:[.,]\d+)?)\s*(?:\/\s*\d+(?:[.,]\d+)?|%|h|pts?|s)?$/i.exec(t); return m ? parseFloat(m[1].replace(",", ".")) : t.toLowerCase(); }
    function sortT(t, h, S) { var R = body(t, h), rows = R.filter(function (r) { return cols(r) === h.n && !isFoot(r); }), foot = R.filter(function (r) { return rows.indexOf(r) < 0; });
      if (rows.length >= 2) { rows.forEach(function (r, i) { if (r._o == null) r._o = i; });
        rows.sort(function (a, b) { for (var i = 0; i < S.length; i++) { var c = S[i].c, x = val(cellAt(a, c)), y = val(cellAt(b, c)); if (x === y) continue; if (x == null) return 1; if (y == null) return -1;
            var d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true }); if (d) return S[i].d * d; } return a._o - b._o; });
        var par = rows[0].parentNode; rows.concat(foot.filter(function (r) { return r.parentNode === par; })).forEach(function (r) { par.appendChild(r); }); }
      h.leaves.forEach(function (l) { var a = l.th.querySelector(".eps-ar"), k = -1; S.forEach(function (s, j) { if (s.c === l.col) k = j; }); l.th.classList.toggle("eps-on", k >= 0); if (a) a.textContent = k < 0 ? "↕" : (S[k].d > 0 ? "▲" : "▼") + (S.length > 1 ? k + 1 : ""); l.th.setAttribute("aria-sort", k === 0 ? (S[0].d > 0 ? "ascending" : "descending") : "none"); }); }
    function width(t, h, l, w) { var set = function (el) { if (!el) return; if (w) { el.style.width = w + "px"; el.style.minWidth = w + "px"; el.style.maxWidth = w + "px"; el.classList.add("eps-cut"); } else { el.style.width = el.style.minWidth = el.style.maxWidth = ""; el.classList.remove("eps-cut"); } };
      set(l.th); body(t, h).forEach(function (r) { set(cellAt(r, l.col)); }); }
    function prep(t) { if (t._epsT || t.closest("[data-eps-nosort],.epp,svg") || t.hasAttribute("data-eps-nosort")) return; var h = head(t); if (!h) return; var R = body(t, h); if (R.filter(function (r) { return cols(r) === h.n; }).length < 3) return;
      t._epsT = 1; var key = keyOf(h), S0 = jg(sessionStorage, KS)[key] || [], W = jg(localStorage, KW)[key] || {};
      h.leaves.forEach(function (l) { var c = l.th, i = l.col; c.classList.add("eps-ths", "eps-thw"); if (!c.querySelector(".eps-ar")) { var a = document.createElement("span"); a.className = "eps-ar"; a.textContent = "↕"; c.appendChild(a); }
        c.addEventListener("click", function (e) { if (e.target.closest("button,a,input,select,.eps-rz") && !e.target.classList.contains("eps-ar")) return;
          var A = jg(sessionStorage, KS), S = (A[key] || []).slice(), k = -1; S.forEach(function (s, j) { if (s.c === i) k = j; });
          if (k === 0) { if (S[0].d > 0) S[0].d = -1; else S.shift(); } else { if (k > 0) S.splice(k, 1); S.unshift({ c: i, d: 1 }); } S = S.slice(0, 3);
          A[key] = S; js(sessionStorage, KS, A); sortT(t, h, S); });
        var z = document.createElement("span"); z.className = "eps-rz"; z.title = "Glisser pour régler la largeur (double appui : largeur d'origine)"; c.appendChild(z);
        var x0 = 0, w0 = 0, last = 0;
        z.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); var now = Date.now(); if (now - last < 350) { width(t, h, l, 0); var A = jg(localStorage, KW); if (A[key]) delete A[key][i]; js(localStorage, KW, A); return; } last = now;
          x0 = e.clientX; w0 = c.getBoundingClientRect().width; z.classList.add("on"); try { z.setPointerCapture(e.pointerId); } catch (er) {} });
        z.addEventListener("pointermove", function (e) { if (!z.classList.contains("on")) return; width(t, h, l, Math.max(36, Math.round(w0 + e.clientX - x0))); });
        z.addEventListener("pointerup", function () { if (!z.classList.contains("on")) return; z.classList.remove("on"); var A = jg(localStorage, KW); (A[key] = A[key] || {})[i] = Math.round(c.getBoundingClientRect().width); js(localStorage, KW, A); });
        z.addEventListener("click", function (e) { e.stopPropagation(); }); });
      h.leaves.forEach(function (l) { if (W[l.col]) width(t, h, l, W[l.col]); }); if (S0.length) sortT(t, h, S0); }
    /* ⇆ barre de défilement horizontal collée en bas de l'écran (ordinateur) pour tout tableau plus large que son cadre */
    function wrapOf(t) { for (var e = t.parentElement; e && e !== document.body; e = e.parentElement) { var ox = getComputedStyle(e).overflowX; if (ox === "auto" || ox === "scroll") return e; } return null; }
    function hs(t) { var w = wrapOf(t); if (!w) return; w.classList.add("eps-hsw"); var b = w._epsHs;
      var need = w.scrollWidth > w.clientWidth + 8; w.classList.toggle("eps-hsx", need && !t.closest("[data-eps-nofreeze]") && !t.querySelector(".cn-n"));
      if (!need) { if (b) b.style.display = "none"; return; }
      if (!b) { b = document.createElement("div"); b.className = "eps-hs"; b.setAttribute("aria-hidden", "true"); b.innerHTML = "<div></div>"; w.parentNode.insertBefore(b, w.nextSibling); w._epsHs = b;
        b.addEventListener("scroll", function () { if (Math.abs(w.scrollLeft - b.scrollLeft) > 1) w.scrollLeft = b.scrollLeft; });
        w.addEventListener("scroll", function () { if (Math.abs(w.scrollLeft - b.scrollLeft) > 1) b.scrollLeft = w.scrollLeft; }); }
      if (!b.isConnected) { w.parentNode.insertBefore(b, w.nextSibling); }
      b.style.display = ""; b.style.width = w.clientWidth + "px"; b.style.marginLeft = (w.getBoundingClientRect().left - w.parentNode.getBoundingClientRect().left) + "px"; b.firstChild.style.width = w.scrollWidth + "px"; b.scrollLeft = w.scrollLeft; }
    function hsAll() { Array.prototype.forEach.call(document.querySelectorAll("table"), function (t) { if (t.offsetParent) try { hs(t); } catch (e) {} }); }
    function scan(root) { var L = root.querySelectorAll ? root.querySelectorAll("table") : []; Array.prototype.forEach.call(L, function (t) { try { prep(t); } catch (e) {} }); if (root.tagName === "TABLE") try { prep(root); } catch (e) {} }
    var pend = [], tm = 0;
    function go() { if (!document.body) return; scan(document.body); hsAll();
      /* 30/11/2026 (« les colonnes bougent en largeur », « le nom passe sur une ligne puis revient sur deux ») : flèches ↕ et poignées ajoutées
         0,3 s après chaque redessin → largeurs recalculées sous les yeux. Les tableaux ajoutés sont maintenant préparés tout de suite (avant l'affichage). */
      try { new MutationObserver(function (M) { var T = []; M.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1 || n.classList.contains("eps-hs")) return;
          if (n.tagName === "TABLE" || (n.querySelector && n.querySelector("table"))) T.push(n); }); });
        T.forEach(function (n) { if (n.isConnected) { scan(n); try { (n.tagName === "TABLE" ? [n] : Array.prototype.slice.call(n.querySelectorAll("table"))).forEach(function (t) { if (t.offsetParent) hs(t); }); } catch (e) {} } });
        if (T.length && !tm) tm = setTimeout(function () { tm = 0; hsAll(); }, 300); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
      addEventListener("resize", function () { clearTimeout(go._r); go._r = setTimeout(hsAll, 200); }); setInterval(function () { if (!document.hidden) hsAll(); }, 2500); }
    if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
    window.EPSTBL = { scan: scan, hs: hsAll };
  })();

  /* ================= 📖 Lexique de l'activité (ressource sans classe, modifiable : ⚙ Réglages → 🎛 Paramètres → Lexique) ================= */
  var LEX = {
    volley: ["Manchette : frappe à deux bras tendus, mains jointes, pour une balle basse", "Passe haute : frappe au-dessus du front, à dix doigts", "Smash : attaque frappée fort vers le bas, au-dessus du filet", "Contre : mains au-dessus du filet pour arrêter l'attaque adverse", "Rotation : chaque joueur avance d'un poste quand l'équipe récupère le service", "Service : mise en jeu, de derrière la ligne de fond", "Réception : premier contact de l'équipe sur le service adverse", "Passeur : le joueur qui fait la deuxième touche pour l'attaquant", "Soutien : se placer près d'un partenaire pour rattraper un ballon mal contrôlé"],
    badminton: ["Dégagé : frappe haute et longue vers le fond du terrain adverse", "Amorti : frappe douce qui tombe juste derrière le filet", "Smash : frappe forte vers le bas pour finir le point", "Lob : frappe haute par-dessus l'adversaire", "Replacement : revenir au centre après chaque frappe", "Service : mise en jeu frappée sous la taille, en diagonale", "Drive : frappe à plat, rapide, à mi-hauteur", "Contre-amorti : réponse courte à un amorti, tout près du filet", "Fixer : faire croire à une frappe pour retarder le déplacement de l'adversaire"],
    escalade: ["Assurer : retenir la corde pour protéger le grimpeur", "Moulinette : la corde passe en haut de la voie avant de grimper", "Dégaine : deux mousquetons reliés par une sangle", "Prise : endroit où poser la main ou le pied", "Cotation : difficulté de la voie (4, 5, 6… puis a, b, c)", "Baudrier : harnais porté par le grimpeur et par l'assureur", "Nœud de huit : nœud d'encordement, toujours vérifié à deux", "Voie : itinéraire de prises à suivre du bas jusqu'en haut", "Relais : point d'ancrage en haut de la voie, où passe la corde"],
    acrosport: ["Porteur : celui qui soutient", "Voltigeur : celui qui monte sur le porteur", "Pareur : celui qui aide et sécurise le montage et le démontage", "Pyramide : figure tenue à plusieurs", "Gainage : corps tenu, solide, sans se relâcher", "Figure statique : figure tenue 3 secondes sans bouger", "Figure dynamique : figure avec un mouvement ou une phase d'envol", "Liaison : déplacement ou élément gymnique entre deux figures", "Montage et démontage : monter et descendre sans chute, dans un ordre prévu"],
    relais: ["Témoin : le bâton qu'on se transmet", "Zone de transmission : espace où le témoin doit changer de main", "Marque : repère au sol qui dit au receveur quand partir", "Donneur : celui qui arrive avec le témoin", "Receveur : celui qui part et reçoit le témoin", "Couloir : la piste de chaque équipe, dont on ne sort pas", "Prise d'élan : la course du receveur avant de recevoir le témoin", "Signal : mot bref du donneur (« Hop ! ») pour que le receveur tende la main", "Vitesse du témoin : ce qui compte, c'est que le témoin ne ralentisse jamais"],
    danse: ["Unisson : tous le même mouvement en même temps", "Canon : le même mouvement repris en décalé", "Accumulation : on reprend la phrase en ajoutant un mouvement à chaque fois", "Énergie : la qualité du mouvement (fluide, saccadé, fort, léger)", "Espace scénique : l'endroit où l'on danse, face au public", "Phrase : suite de mouvements qui forme un tout", "Intention : ce que l'on veut dire ou faire ressentir", "Regard : il fait partie de la danse, il se choisit", "Contraste : opposition entre deux qualités (vite et lent, haut et bas, fort et léger)"],
    crosstraining: ["Répétition : un mouvement fait une fois", "Série : plusieurs répétitions à la suite", "Récupération : temps de repos entre deux efforts", "AMRAP : le plus de tours possible dans un temps donné", "EMOM : un exercice à refaire au début de chaque minute", "WOD : l'entraînement du jour", "Charge : le poids ou la difficulté de l'exercice", "No rep : répétition non valable, sans l'amplitude demandée", "Tabata : 8 fois 20 s d'effort et 10 s de repos"],
    orientation: ["Balise : repère orange et blanc à trouver, avec un code", "Légende : explication des couleurs et des symboles de la carte", "Orienter sa carte : la tourner pour qu'elle corresponde au terrain", "Ligne d'arrêt : limite à ne pas dépasser (route, clôture, rivière)", "Point d'attaque : repère facile près de la balise, d'où l'on part pour la trouver", "Azimut : direction donnée par la boussole", "Courbe de niveau : ligne brune qui relie les points de même altitude", "Poinçonner : valider son passage à la balise", "Main courante : ligne du terrain facile à suivre (chemin, clôture, ruisseau)"],
    step: ["Bloc : suite de pas sur 32 temps", "Basic : monter un pied, puis l'autre, redescendre un pied, puis l'autre", "Tempo : vitesse de la musique, en battements par minute (BPM)", "Lead : le pied qui monte en premier", "Fréquence cardiaque : nombre de battements du cœur par minute, repère de l'intensité", "Phrase : 8 temps de musique", "Symétrie : refaire le bloc en partant de l'autre pied", "Impact : force du contact avec le sol (bas : un pied touche toujours le sol)", "Récupération : temps de repos entre deux efforts, qui se mesure aussi au cœur"],
    basket: ["Dribble : faire rebondir le ballon pour se déplacer", "Marcher : faute, plus de deux appuis ballon en main sans dribbler", "Reprise de dribble : faute, redribbler après s'être arrêté", "Démarquage : se libérer de son défenseur pour recevoir", "Rebond : récupérer le ballon après un tir manqué", "Écran : se placer, sans bouger, sur le chemin du défenseur d'un partenaire", "Contre-attaque : attaque rapide après une récupération", "Passe décisive : passe qui amène directement un panier", "Raquette : zone peinte sous le panier"],
    tennistable: ["Montée-descente : le gagnant monte d'une table, le perdant descend", "Service : balle lancée verticalement de la main ouverte, frappée derrière la table", "Poussette : renvoi court qui coupe la balle", "Coupé : effet qui fait plonger la balle", "Lift (top) : effet qui fait avancer la balle", "Rupture : coup qui fait gagner le point (placement, vitesse, effet)", "Let : service qui touche le filet, à rejouer"],
    natation: ["Cycle de bras : les deux bras sont passés une fois (on compte la main droite)", "Amplitude : distance parcourue à chaque cycle de bras", "Fréquence : nombre de cycles de bras par minute", "Indice de nage : vitesse × amplitude", "Coulée : glisse après la poussée ou le plongeon", "Virage : demi-tour au mur pour repartir", "Respiration latérale : respirer sur le côté, sans lever la tête", "Savoir-nager en sécurité : parcours de 50 m de l'attestation officielle"],
    biathlon: ["Biathlon : épreuve qui enchaîne une course et des tirs", "Pas de tir : endroit où l'on s'installe pour tirer", "Série : suite de tirs sur les cibles, 5 le plus souvent", "Boucle : partie de course entre deux tirs", "Tour de pénalité : petit tour à courir en plus pour chaque tir raté", "Tir couché, tir debout : les deux positions du biathlon de compétition", "Allure : vitesse de course que l'on peut tenir", "Lâcher : moment où le doigt presse la détente", "Visée : alignement de l'œil, du viseur et de la cible", "Apnée de tir : courte pause du souffle, juste le temps de tirer"],
    handball: ["Zone : surface réservée au gardien, devant le but ; un joueur de champ n'y pose pas le pied", "Marcher : faute, plus de trois pas ballon en main", "Reprise de dribble : faute, redribbler après s'être arrêté", "Jet franc : remise en jeu après une faute, à l'endroit de la faute", "Jet de 7 mètres : tir seul face au gardien, après une faute qui empêche un but tout fait", "Suspension : tir pris en l'air, après un saut", "Fixer : attirer un défenseur sur soi pour libérer un partenaire", "Intervalle : espace entre deux défenseurs", "Montée de balle : faire avancer le ballon vite, à plusieurs, vers le but adverse", "Repli : revenir défendre dès que le ballon est perdu", "Pivot : attaquant placé dos au but, au milieu de la défense", "Surnombre : avoir un attaquant de plus que de défenseurs"],
    ultimate: ["Disque : l'objet du jeu (175 grammes), qu'on appelle aussi frisbee", "En-but : la zone où il faut attraper le disque pour marquer", "Revers : lancer de base, le disque part du côté opposé à la main qui lance", "Coup droit : lancer du côté de la main qui lance, avec un coup de poignet", "Pied de pivot : le pied qui reste au sol quand on a le disque", "Compté : le défenseur compte à voix haute le temps du lanceur", "Disque perdu : le disque change d'équipe (tombé, sorti, intercepté, lanceur compté)", "Esprit du jeu : jouer sans arbitre, en respectant les règles et l'adversaire", "Appel : course pour se démarquer et demander le disque"] };
  /* 📖 Culture de l'activité (demande de l'enseignant, 28/11/2026 : « un petit icône, pas quelque chose d'imposant », à consulter en cas de temps mort ou depuis
     l'espace EPS, sans interférer avec la leçon). Texte dans eps-culture.js (EPSCULT), modifiable : paramètre culture_<dossier> (section « Culture de l'activité »),
     une ligne « Titre : texte ». Trois accès, tous discrets : la ressource « 📖 Culture et lexique » de « Choisis ta classe » (elle remplace « Lexique »),
     une petite icône 📖 dans le bandeau commun (paramètre culture_icone : 1 = affichée, 0 = masquée), et l'icône 📖 de l'espace EPS de l'élève (mon-bilan/).
     Jamais dans la fiche de leçon, jamais en plein écran sans que l'élève l'ait demandé. */
  try { if (LEX[appDir()] && window.EPSP && EPSP.p) { var LEXV = function () { try { return EPSP.p({ id: "lexique_" + appDir(), sec: "Lexique", label: "Les mots de l'activité (« mot : définition », un par ligne)", type: "list", def: LEX[appDir()] }) || []; } catch (e) { return LEX[appDir()]; } }; LEXV();
    var CULTD = function () { return (window.EPSCULT && EPSCULT.data[appDir()]) ? EPSCULT.data[appDir()].l : []; },
      CULTV = function () { var d = CULTD(); try { return d.length ? (EPSP.p({ id: "culture_" + appDir(), sec: "Culture de l'activité", label: "Repères de culture (« Titre : texte », un par ligne)", type: "list", def: d, aide: "Consultés par les élèves derrière la petite icône 📖 : jamais affichés dans la leçon." }) || []) : []; } catch (e) { return d; } },
      CULTON = function () { try { return +EPSP.p({ id: "culture_icone", sec: "Culture de l'activité", label: "Petite icône 📖 dans le bandeau (1 = affichée, 0 = masquée)", type: "number", def: 1 }) !== 0; } catch (e) { return true; } },
      cultHtml = function () { var L = CULTV(); return window.EPSCULT ? EPSCULT.html(appDir(), { lignes: L, lex: LEXV() }) : ""; };
    var cultLoad = function () { if (window.EPSCULT) { try { CULTV(); CULTON(); } catch (e) {} return; } var sc = document.createElement("script"); sc.src = BASE + "eps-culture.js"; sc.onload = function () { try { CULTV(); CULTON(); } catch (e) {} }; document.head.appendChild(sc); }; cultLoad(); /* pas de chargement retardé : la 📖 du bandeau arriverait après coup et ferait glisser les boutons (06/12/2026) */
    var cultOpen = function () { var old = document.getElementById("eps-cult"); if (old) old.remove(); var nomA = (window.EPSCULT && EPSCULT.data[appDir()] && EPSCULT.data[appDir()].nom) || "";
      var w = win("eps-cult", "📖 Culture et lexique" + (nomA ? " · " + esc(nomA) : ""), '<div data-eps-longtext style="max-width:760px;margin:0 auto"><div style="display:flex;justify-content:flex-end;margin:0 0 10px"><button type="button" data-x2 style="min-height:44px;padding:0 16px;border-radius:10px;border:2px solid #E6E1D6;background:#fff;font:800 16px system-ui">✕ Fermer</button></div>' + cultHtml() + "</div>");
      Array.prototype.forEach.call(w.querySelectorAll(".epsd-wtop [data-x],[data-x2]"), function (x) { x.onclick = function () { w.remove(); }; }); };
    window.EPSD_CULT = { open: cultOpen, html: cultHtml };
    (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "📖", label: "Culture et lexique", sub: "Repères et mots de l'activité", when: function () { return LEXV().length > 0 || CULTV().length > 0; }, open: function () { var col = (GATE && GATE.color) || "#14171C";
      window.EPSG.sheet({ titre: "📖 Culture et lexique", color: col, html: cultHtml() }); } });
    /* petite icône du bandeau : même gabarit que ☀, pour tous (élèves et enseignant) ; rien d'autre n'apparaît à l'écran */
    setInterval(barReg(function () { try { if (HUB) return; var sl = epsSlot(), b0 = document.querySelector(".eps-cultb"); if (!CULTON() || !(LEXV().length || CULTV().length)) { if (b0) b0.remove(); return; }
      if (sl && !sl.querySelector(".eps-cultb")) { if (b0) b0.remove(); var b = document.createElement("button"); b.type = "button"; b.className = "epsb eps-cultb"; b.setAttribute("aria-label", "Culture et lexique de l'activité"); b.title = "Culture et lexique de l'activité"; b.textContent = "📖"; b.onclick = function (e) { e.stopPropagation(); cultOpen(); }; sl.appendChild(b); } } catch (e) {} }), 1500); } } catch (e) {}

  /* ================= 🎒 Espace élève (page mon-bilan/, sur le téléphone de l'élève) =================
     Aucun changement du script : l'espace d'un élève est un « bilan » de plus (id <empreinte du code>|espace), chiffré avec son code personnel :
     {kind:"espace", eleve, classe, date, todo:[{id, ty:'quiz'|'lien'|'txt', t, qz, url}], quiz:{id:{nom, q}}, acts:[…], rid, rk}.
     Retours du téléphone (quiz faits, tâches cochées) : dépôt « dan|E<rid> » (une ligne par élève, la dernière remplace), chiffré avec la clé rk
     gardée avec le code de l'élève (eps.codes.v1) ; relever() les range dans eps.quiz.v1 (résultats) et eps.espace.v1 (ep|, r|<classe>|<clé>). */
  var KEP = "eps.espace.v1";
  STORES.push({ pre: "ep|", key: KEP });
  function espRid(cls, full) { var o = codeFor(cls, full); if (!o.rid || !o.rk) { o.rid = b64url(crypto.getRandomValues(new Uint8Array(10))); o.rk = b64url(crypto.getRandomValues(new Uint8Array(32))); codePut(o); } return o; }
  async function espPublier(cls, eleves, make, prog) {
    try { codesUniques(); } catch (e) {}
    var cfg = shCfg(); if (!cfg) throw new Error("Règle d'abord le partage entre tablettes (Réglages communs).");
    var put = [], n = 0;
    for (var i = 0; i < eleves.length; i++) { var o = espRid(cls, eleves[i]), obj = make(eleves[i]); obj.kind = "espace"; obj.eleve = eleves[i]; obj.classe = cls; obj.date = new Date().toLocaleDateString("fr-FR"); obj.rid = o.rid; obj.rk = o.rk;
      var pk = await bilPack(o.c, obj); put.push({ id: pk.hid + "|espace", parts: pk.parts }); n++; if (prog) prog(n, eleves.length);
      if (put.length >= 6 || i === eleves.length - 1) { await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, bil: { put: put } }) }); put = []; } }
    /* contrôle : le premier élève doit retrouver son espace */
    if (eleves.length) { var ok = false; for (var k = 0; k < 4 && !ok; k++) { await new Promise(function (r) { setTimeout(r, 1500); }); try { ok = (await bilFetch(codeGet(cls, eleves[0]).c)).some(function (x) { return x && x.kind === "espace"; }); } catch (e) {} } if (!ok) throw new Error("L'envoi n'a pas pu être vérifié : réessaie avec du réseau."); }
    return n; }
  /* 📲 Auto-positionnement proposé dans l'espace élève (27/11/2026, eps-eval.js apOpen) : un bilan de plus par élève et par activité,
     id « <empreinte>|auto|<appli> », chiffré avec son code, À CÔTÉ de son espace (ne le remplace pas, Code.gs inchangé) :
     {kind:"auto", app, act, eleve, classe, url, jusqua, date} ; url = lien personnel de la grille (celui du QR, M.lien d'eps-eval.js).
     mon-bilan en fait une tâche « 🎯 M'auto-positionner » d'« À faire ». Suivi local et synchronisé : ep| « a|<classe>|<appli> » {el:[noms]}. */
  async function espAuto(cls, app, act, items, jusqua, prog) {
    try { codesUniques(); } catch (e) {}
    var cfg = shCfg(); if (!cfg) throw new Error("Règle d'abord le partage entre tablettes (Réglages communs).");
    var put = [], n = 0, neuf = 0, first = null;
    for (var i = 0; i < items.length; i++) { var x = items[i]; if (!x || !x.full || !/^https?:\/\//.test(String(x.url || ""))) continue; if (!codeGet(cls, x.full)) neuf++;
      var o = codeFor(cls, x.full), obj = { kind: "auto", app: app, act: String(act || ""), eleve: x.full, classe: cls, url: x.url, jusqua: jusqua || "", date: new Date().toLocaleDateString("fr-FR") };
      var pk = await bilPack(o.c, obj); put.push({ id: pk.hid + "|auto|" + app, parts: pk.parts }); n++; if (!first) first = o.c; if (prog) prog(n, items.length);
      if (put.length >= 8) { await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, bil: { put: put } }) }); put = []; } }
    if (put.length) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, bil: { put: put } }) });
    /* contrôle (envoi en no-cors, réponse illisible) : le premier élève doit retrouver sa tâche */
    if (first) { var ok = false; for (var k = 0; k < 4 && !ok; k++) { await new Promise(function (r) { setTimeout(r, 1500); }); try { ok = (await bilFetch(first)).some(function (y) { return y && y.kind === "auto" && y.app === app; }); } catch (e) {} } if (!ok) throw new Error("L'envoi n'a pas pu être vérifié : réessaie avec du réseau."); }
    stPutRaw(KEP, { id: "a|" + cls + "|" + app, k: "auto", cls: cls, app: app, act: String(act || ""), at: Date.now(), jusqua: jusqua || "", el: items.map(function (y) { return y && y.full; }).filter(Boolean) }); try { EPSD.syncSoon(); } catch (e) {}
    return { n: n, nouveaux: neuf }; }
  async function espAutoStop(cls, app) {
    var cfg = shCfg(); if (!cfg) throw new Error("Règle d'abord le partage entre tablettes (Réglages communs).");
    var a = stLd(KEP).items["a|" + cls + "|" + app], el = (a && !a.del && Array.isArray(a.el)) ? a.el : [], del = [];
    for (var i = 0; i < el.length; i++) { var o = codeGet(cls, el[i]); if (o) del.push((await bilHid(o.c)) + "|auto|" + app); }
    for (var j = 0; j < del.length; j += 40) await fetch(cfg.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cfg.key, bil: { del: del.slice(j, j + 40) } }) });
    if (a) { a.del = true; a.at = Date.now(); stPutRaw(KEP, a); try { EPSD.syncSoon(); } catch (e) {} }
    return del.length; }
  async function espRelever() {
    var cfg = shCfg(); if (!cfg) return 0; var since = +(localStorage.getItem("eps.espace.since") || 0), more = true, garde = 0, n = 0, I = stLd(KC).items, byRid = {};
    Object.keys(I).forEach(function (id) { var o = I[id]; if (o && !o.del && o.rid && o.rk) byRid[o.rid] = o; });
    while (more && garde++ < 20) { var r = await jsonp(cfg, { key: cfg.key, drops: 1, since: since }, 30000); if (!r || !r.keyOk || !Array.isArray(r.drops)) break;
      for (var i = 0; i < r.drops.length; i++) { var x = r.drops[i]; since = Math.max(since, +x[0] || 0); var m = /^dan\|E(.+)$/.exec(String(x[1])); if (!m || !byRid[m[1]]) continue; var o = byRid[m[1]];
        try { var key = await crypto.subtle.importKey("raw", unb64u(o.rk), "AES-GCM", false, ["decrypt"]), b = unb64u(String(x[3])), d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12))));
          if (!d || typeof d !== "object") continue; var ek = norm(o.n).toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().split(" ").sort().join(" ");
          stPutRaw(KEP, { id: "r|" + o.cls + "|" + ek, k: "ret", cls: o.cls, nom: o.n, fait: (d.fait && typeof d.fait === "object") ? d.fait : {}, obs: (d.obs && typeof d.obs === "object") ? d.obs : {}, at: +d.at || Date.now() });
          var Q = d.quiz && typeof d.quiz === "object" ? d.quiz : {}, QV = stLd("eps.quiz.v1");
          Object.keys(Q).forEach(function (qid) { var q = Q[qid]; if (!q || !QV.items[qid] || QV.items[qid].del) return; var qn = function (t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, ""); }, pk = qn(o.n);
            try { EPSL.items().forEach(function (it) { if (it.nom === o.cls) EPSL.people(it).forEach(function (pp) { if (nkey(pp.full) === nkey(o.n)) pk = pp.k || qn(pp.full); }); }); } catch (e) {}
            var rid2 = "r|" + qid + "|" + qn(o.cls) + "|" + pk, old = QV.items[rid2];
            if (old && (old.nb || 0) >= (+q.nb || 1) && old.d === q.d) return;
            stPutRaw("eps.quiz.v1", { id: rid2, k: "res", qz: qid, cls: o.cls, nom: o.n, s: +q.s || 0, n: +q.n || 0, a: Array.isArray(q.a) ? q.a.slice(0, 60) : [], d: String(q.d || ""), nb: +q.nb || 1, src: "espace" }); });
          n++; } catch (e) {} }
      more = !!r.more; }
    try { localStorage.setItem("eps.espace.since", String(since)); } catch (e) {} if (n) try { EPSD.syncSoon(); } catch (e) {} return n; }
  setTimeout(function () { EPSD.espace = { publier: espPublier, relever: espRelever, lien: bilLink, pret: function () { return !!shCfg(); },
    code: function (cls, full) { var o = codeGet(cls, full); return o ? o.c : ""; },
    dispenses: function (cls) { try { return activeOn().filter(function (x) { return x && x.classe && norm(x.classe) === norm(cls); }).map(function (x) { return x.nom; }); } catch (e) { return []; } },
    get: function (id) { return stLd(KEP).items[id] || null; }, put: function (it) { stPutRaw(KEP, it); try { EPSD.syncSoon(); } catch (e) {} },
    retours: function (cls) { var V = stLd(KEP); return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.k === "ret" && x.cls === cls; }); },
    auto: espAuto, autoStop: espAutoStop, codesUniques: function () { return codesUniques(); }, autoEtat: function (cls, app) { var a = stLd(KEP).items["a|" + cls + "|" + app]; return a && a.k === "auto" ? a : null; } };
    EPSD.apSignal = apSignal; }, 0);
  function bilLink() { var cfg = shCfg(), m = cfg && /\/macros\/s\/([^/]+)\/exec/.exec(cfg.url); return m ? location.origin + BASE + "mon-bilan/#s=" + m[1] : ""; }
  function u8b64plain(u8) { var x = ""; for (var i = 0; i < u8.length; i += 0x8000) x += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(x); }
  /* ================= 🌐 Bilans en ligne, côté enseignant =================
     Accès : mode enseignant (ton code à 4 chiffres). Par classe : chaque élève, son code personnel (créé au besoin), les applis où sa fiche est en ligne ;
     👁 télécharge ses fiches et les déchiffre avec son code (gardé, chiffré, sur tes tablettes) ; 🖨 codes à distribuer ; lien « Mon bilan » à envoyer par Pronote.
     Entrée : bouton de la recherche 🔍, EPSD.bilans(), ou « Espace enseignant » de la page Mon bilan (accueil#bilans). */
  async function bilKeyD(code, hid) { var base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: new TextEncoder().encode("eps-bilan|" + hid), iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]); }
  function unb64u(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function bilFetch(code) { var cfg = shCfg(), h = await bilHid(code), r = await jsonp(cfg, { bil: h }, 40000); if (!r) throw new Error("pas de réponse du script"); if (r.bilErr) throw new Error("script : " + r.bilErr);
    var k = await bilKeyD(code, h), out = []; for (var i = 0; i < (r.bil || []).length; i++) { try { var b = unb64u(r.bil[i].parts.join("")), pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12)); out.push(JSON.parse(new TextDecoder().decode(pt))); } catch (e) {} } return out; }
  function pdfOpen(o) { var u = unb64u(String(o.pdf || "").replace(/\+/g, "-").replace(/\//g, "_")), bl = new Blob([u], { type: "application/pdf" }), url = URL.createObjectURL(bl), w = window.open(url, "_blank");
    if (!w) { var a = document.createElement("a"); a.href = url; a.download = "Bilan_" + String(o.app || "").replace(/[^A-Za-z0-9]+/g, "_") + "_" + String(o.eleve || "").replace(/[^A-Za-z0-9À-ÿ]+/g, "_") + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); } }
  function codesPeople(c) { var P = []; try { EPSL.items().forEach(function (it) { if (it.nom === c) P = EPSL.people(it).map(function (p) { return p.full; }); }); } catch (e) {} return P.sort(function (a, b) { return a.localeCompare(b, "fr"); }); }
  function codesPrint(cls, P) { var link = bilLink(), w = window.open("", "_blank"); if (!w) { alert("Autorise les fenêtres pour imprimer les codes."); return; }
    w.document.write('<!doctype html><meta charset="utf-8"><title>Codes ' + esc(cls) + '</title><style>body{font-family:system-ui,sans-serif;margin:10mm}.g{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.e{border:1px dashed #999;border-radius:6px;padding:4mm;break-inside:avoid}.c{font:800 22px ui-monospace,monospace;letter-spacing:.2em;margin:2mm 0}.l{font-size:11px;word-break:break-all;color:#444}</style><div class="g">' +
      P.map(function (n) { var c = codeFor(cls, n); return '<div class="e"><b>' + esc(n) + "</b> · " + esc(cls) + "<div>Ton code pour voir tes bilans d'EPS (le même pour toutes les activités, ne le donne à personne) :</div><div class=\"c\">" + esc(c.c) + '</div><div class="l">' + esc(link) + "</div></div>"; }).join("") + "</div><script>setTimeout(function(){print()},300)<\/script>"); w.document.close(); }
  function bilans(want, sur) {
    /* « sur » : le code vient d'être donné. Hors de l'accueil (carnet, espace élève…), isTeacher() reste faux : sans ce repère la fonction se rappelait sans fin et figeait la tablette (corrigé le 27/11/2026) */
    if (!sur && !isTeacher()) { askCode().then(function (ok) { if (ok) { setHubTeach(true); bilans(want, true); } }); return; }
    if (!shCfg()) { alert("Règle d'abord le partage entre tablettes (Réglages) : les bilans en ligne passent par le script commun."); return; }
    var CL = []; try { CL = EPSL.items().map(function (it) { return it.nom; }).sort(function (a, b) { return a.localeCompare(b, "fr", { numeric: true }); }); } catch (e) {}
    var cur = want && CL.indexOf(want) >= 0 ? want : CL[0], link = bilLink();
    var o = overlay('<div id="epsbp"><h3>🌐 Bilans en ligne des élèves</h3><p class="m">Les élèves ouvrent la page « Mon bilan » (lien ci-dessous, à envoyer par Pronote) et tapent leur code personnel de 6 caractères : ils voient les fiches publiées de toutes les activités. Ici, en mode enseignant, tu vois et ouvres les fiches de chacun.</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0"><select class="epsd-in" id="bp-c" style="width:auto;margin:0">' + CL.map(function (c) { return "<option" + (c === cur ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + '</select><button type="button" id="bp-cp">📋 Copier le lien Mon bilan</button><button type="button" id="bp-pr">🖨 Codes à distribuer</button></div>' +
      '<input class="epsd-in" readonly value="' + esc(link) + '" style="margin:0 0 8px"><p class="m" id="bp-m"></p><div id="bp-l"></div><div class="epsd-act"><button data-x>Fermer</button></div></div>');
    var bx = o.querySelector(".epsd-box"); if (bx) { bx.style.maxWidth = "820px"; bx.style.width = "96vw"; }
    var sel = o.querySelector("#bp-c"), list = o.querySelector("#bp-l"), msg = o.querySelector("#bp-m");
    function people(c) { var P = []; try { EPSL.items().forEach(function (it) { if (it.nom === c) P = EPSL.people(it).map(function (p) { return p.full; }); }); } catch (e) {} return P; }
    function draw() { var c = sel.value, P = people(c);
      list.innerHTML = P.length ? '<table style="width:100%;border-collapse:collapse;font-size:15px;text-align:left"><tr class="m"><th style="padding:4px">Élève</th><th>Code</th><th>Fiches en ligne</th><th></th></tr>' + P.map(function (n, i) { var k = codeGet(c, n), pub = k && k.pub ? Object.keys(k.pub) : [];
        return '<tr style="border-top:1px solid #E6E1D6"><td style="padding:6px 4px"><b>' + esc(n) + '</b></td><td style="font:800 15px ui-monospace,monospace;letter-spacing:.1em">' + (k ? esc(k.c) : '<span class="m">—</span>') + '</td><td class="m" style="font-size:13px">' + (pub.length ? esc(pub.map(function (a) { return ACTN[a] || OV_NOM[a] || a; }).join(", ")) : "aucune") + '</td><td style="white-space:nowrap">' + (k ? '<button type="button" data-v="' + i + '">👁 Voir</button>' : '<button type="button" data-k="' + i + '">🔑 Créer son code</button>') + "</td></tr>" + '<tr><td colspan="4" data-f="' + i + '"></td></tr>'; }).join("") + "</table>"
        : '<p class="m">Aucun élève dans cette classe.</p>';
      list.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { codeFor(c, P[+b.dataset.k]); draw(); }; });
      list.querySelectorAll("[data-v]").forEach(function (b) { b.onclick = async function () { var n = P[+b.dataset.v], k = codeGet(c, n), box = list.querySelector('[data-f="' + b.dataset.v + '"]'); b.disabled = true; box.innerHTML = '<span class="m">Recherche et déchiffrement…</span>';
        try { var F = await bilFetch(k.c); box.innerHTML = F.length ? F.map(function (f, j) { return '<button type="button" data-o="' + j + '" style="margin:4px 6px 4px 0">📄 ' + esc(f.app) + " · " + esc(f.date || "") + "</button>"; }).join("") : '<span class="m">Aucune fiche en ligne pour ce code : publie-la depuis le bilan de l\'activité (🌐 Publier en ligne).</span>';
          box.querySelectorAll("[data-o]").forEach(function (x) { x.onclick = function () { pdfOpen(F[+x.dataset.o]); }; }); } catch (e) { box.innerHTML = '<span style="color:#C0392B">⚠ ' + esc(e.message || e) + "</span>"; } b.disabled = false; }; });
    }
    sel.onchange = draw; draw();
    o.querySelector("#bp-cp").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { msg.textContent = "📋 Lien copié : colle-le dans un message Pronote à la classe."; }, function () { prompt("Copie ce lien :", link); }); };
    o.querySelector("#bp-pr").onclick = function () { var c = sel.value; codesPrint(c, people(c)); draw(); };
  }
  /* o = {app, nom, color, classe, eleves:[{full, bytes: () => Promise<Uint8Array>}]} (appelé par eps-eval.js : « 🌐 Publier en ligne ») */
  function publish(o) {
    if (!shCfg()) { alert("Règle d'abord le partage entre tablettes (Réglages) : la publication passe par le script commun."); return; }
    var link = bilLink();
    var ov = overlay('<div id="epsbil"><h3>🌐 Bilans en ligne · ' + esc(o.nom) + " · " + esc(o.classe) + '</h3><p class="m">Chaque fiche est chiffrée avec le code personnel de l\'élève : sans son code, personne ne peut la lire. Envoie le lien ci-dessous par Pronote et donne à chaque élève son code (étiquettes à imprimer). Le code est le même pour toutes les activités.</p>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input class="epsd-in" readonly value="' + esc(link) + '" style="flex:1;min-width:240px;margin:0"></div>' +
      '<div class="epsd-act" style="justify-content:flex-start;flex-wrap:wrap"><button type="button" id="bil-go">🌐 Publier les fiches</button><button type="button" id="bil-cp">📋 Copier le lien</button><button type="button" id="bil-pr">🖨 Codes à distribuer</button><button type="button" id="bil-rm">🗑 Retirer en ligne</button></div><p class="m" id="bil-m"></p><div id="bil-l"></div><div class="epsd-act"><button data-x>Fermer</button></div></div>');
    var msg = ov.querySelector("#bil-m"), list = ov.querySelector("#bil-l");
    function draw() { list.innerHTML = '<table style="width:100%;border-collapse:collapse;font-size:15px">' + o.eleves.map(function (e, i) { var c = codeGet(o.classe, e.full), p = c && c.pub && c.pub[o.app];
      return '<tr style="border-top:1px solid #E6E1D6"><td style="padding:6px 4px;text-align:left">' + esc(e.full) + '</td><td style="font:800 16px ui-monospace,monospace;letter-spacing:.12em">' + (c ? esc(c.c) : "—") + '</td><td class="m" style="font-size:13px">' + (p ? "en ligne le " + new Date(p).toLocaleDateString("fr-FR") : "non publié") + '</td><td><button type="button" data-rn="' + i + '" title="Code perdu : nouveau code" style="height:34px;border-radius:10px;border:1.5px solid #ccc;background:#fff;padding:0 8px">↻ Nouveau code</button></td></tr>'; }).join("") + "</table>";
      list.querySelectorAll("[data-rn]").forEach(function (b) { b.onclick = function () { var e = o.eleves[+b.dataset.rn]; if (!confirm("Donner un nouveau code à " + e.full + " ? L'ancien ne marchera plus (toutes activités) : republie ensuite ses bilans.")) return; renew(e); }; }); }
    async function renew(e) { var c = codeGet(o.classe, e.full), del = []; if (c && c.c) { var h = await bilHid(c.c); Object.keys(c.pub || {}).forEach(function (a) { del.push(h + "|" + a); }); }
      var n = codeFor(o.classe, e.full, true); n.pub = {}; codePut(n); if (del.length) { try { await EPSD.post({ bil: { del: del } }); } catch (x) {} }
      msg.textContent = "Nouveau code pour " + e.full + " : " + n.c + ". Republie ses fiches (« 🌐 Publier les fiches »)."; draw(); }
    ov.querySelector("#bil-cp").onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { msg.textContent = "📋 Lien copié : colle-le dans un message Pronote à la classe."; }, function () { msg.textContent = "Sélectionne le lien et copie-le."; }); };
    ov.querySelector("#bil-pr").onclick = function () { o.eleves.forEach(function (e) { codeFor(o.classe, e.full); }); draw();
      var w = window.open("", "_blank"); if (!w) { msg.textContent = "Autorise les fenêtres pour imprimer."; return; }
      w.document.write('<!doctype html><meta charset="utf-8"><title>Codes ' + esc(o.classe) + '</title><style>body{font-family:system-ui,sans-serif;margin:10mm}.g{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.e{border:1px dashed #999;border-radius:6px;padding:4mm;break-inside:avoid}.c{font:800 22px ui-monospace,monospace;letter-spacing:.2em;margin:2mm 0}.l{font-size:10px;color:#555;word-break:break-all}</style><div class="g">' +
        o.eleves.map(function (e) { var c = codeGet(o.classe, e.full); return '<div class="e"><b>' + esc(e.full) + "</b> · " + esc(o.classe) + '<div>Ton code pour voir tes bilans d\'EPS :</div><div class="c">' + esc(c.c) + '</div><div class="l">' + esc(link) + "</div></div>"; }).join("") + "</div><script>print()<\/script>"); w.document.close(); };
    ov.querySelector("#bil-rm").onclick = async function () { if (!confirm("Retirer en ligne les fiches " + o.nom + " de " + o.classe + " ?")) return; var del = [];
      for (var i = 0; i < o.eleves.length; i++) { var c = codeGet(o.classe, o.eleves[i].full); if (c && c.pub && c.pub[o.app]) { del.push((await bilHid(c.c)) + "|" + o.app); delete c.pub[o.app]; codePut(c); } }
      if (!del.length) { msg.textContent = "Rien en ligne."; return; } try { await EPSD.post({ bil: { del: del } }); msg.textContent = "🗑 " + del.length + " fiche(s) retirée(s)."; } catch (e) { msg.textContent = "⚠ " + e.message; } draw(); };
    ov.querySelector("#bil-go").onclick = async function () { var b = this; b.disabled = true; var batch = [], done = 0, date = new Date().toLocaleDateString("fr-FR");
      try {
        for (var i = 0; i < o.eleves.length; i++) { var e = o.eleves[i], c = codeFor(o.classe, e.full); msg.textContent = "Chiffrement " + (i + 1) + " / " + o.eleves.length + "…";
          var bytes = await e.bytes(), pk = await bilPack(c.c, { app: o.nom, color: o.color, classe: o.classe, eleve: e.full, date: date, pdf: u8b64plain(new Uint8Array(bytes)) });
          batch.push({ id: pk.hid + "|" + o.app, parts: pk.parts, e: e }); var size = batch.reduce(function (s, x) { return s + x.parts.join("").length; }, 0);
          if (size > 400000 || i === o.eleves.length - 1) { msg.textContent = "Envoi au script…"; var r = await EPSD.post({ bil: { put: batch.map(function (x) { return { id: x.id, parts: x.parts }; }) } });
            if (!r || !r.ok) throw new Error(r && r.error === "requête" ? "le script n'est pas à jour : colle le nouveau Code.gs et redéploie" : (r && r.error) || "pas de réponse");
            batch.forEach(function (x) { var cc = codeGet(o.classe, x.e.full); cc.pub = cc.pub || {}; cc.pub[o.app] = Date.now(); codePut(cc); done++; }); batch = []; } }
        msg.textContent = "✓ " + done + " fiche(s) en ligne. Envoie le lien par Pronote et distribue les codes.";
      } catch (x) { msg.textContent = "⚠ " + (x.message || x) + (done ? " (" + done + " déjà en ligne)" : ""); }
      b.disabled = false; draw(); };
    draw();
  }
  /* 🙋 bulle d'auto-positionnement (pastilles créées par window.epsApChip d'eps-lists.js, dans l'onglet Évaluation de chaque appli) */
  function apPop(el) {
    var o; try { o = JSON.parse(el.getAttribute("data-eps-ap")); } catch (e) { return; }
    var old = document.getElementById("eps-appop"); if (old) old.remove();
    var DC = ["", "#C0392B", "#E67E22", "#2E86C1", "#1E8449"], deg = function (d) { return d ? '<b style="display:inline-block;min-width:30px;text-align:center;border-radius:8px;padding:1px 6px;color:#fff;background:' + (DC[d] || "#888") + '">D' + d + "</b>" : '<span style="color:#6A6F78">–</span>'; };
    var p = document.createElement("div"); p.id = "eps-appop";
    p.style.cssText = "position:fixed;z-index:2147483600;max-width:min(440px,92vw);background:#fff;color:#14171C;border:1px solid #E6E1D6;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:14px 16px;font:15px/1.4 system-ui,sans-serif";
    p.innerHTML = '<div style="display:flex;gap:8px;align-items:center"><b style="font-size:17px;flex:1">🙋 ' + esc(o.nom || "Auto-positionnement") + '</b><button type="button" data-c style="border:0;background:#F1EEE6;border-radius:10px;height:32px;padding:0 10px;font-weight:800">✕</button></div>' +
      (o.date ? '<div style="color:#6A6F78;font-size:13px">envoyé le ' + esc(o.date) + "</div>" : "") +
      ((o.crit || []).length ? '<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:14px"><tr style="color:#6A6F78;font-size:12px"><td></td><td style="text-align:center">Toi (prof)</td><td style="text-align:center">Élève</td></tr>' + o.crit.map(function (c) { var g = c.p && c.e ? c.e - c.p : 0;
        return '<tr style="border-top:1px solid #F0ECE3"><td style="padding:5px 4px">' + esc(c.l) + '</td><td style="text-align:center">' + deg(c.p) + '</td><td style="text-align:center">' + deg(c.e) + (g > 0 ? " ▲" : g < 0 ? " ▼" : "") + "</td></tr>"; }).join("") + "</table>" : "") +
      (o.r ? '<div style="margin-top:10px"><div style="font-weight:800;color:#1D6B3A;font-size:13px">✓ CE QUE J\'AI RÉUSSI</div>' + esc(o.r) + "</div>" : "") +
      (o.m ? '<div style="margin-top:8px"><div style="font-weight:800;color:#9A5B00;font-size:13px">→ CE QUE JE DOIS AMÉLIORER</div>' + esc(o.m) + "</div>" : "") +
      (!o.r && !o.m ? '<div style="margin-top:8px;color:#6A6F78">Pas de commentaire de l\'élève.</div>' : "");
    document.body.appendChild(p);
    var r = el.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + "px"; p.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 6 : Math.max(8, r.top - h - 6)) + "px";
    p.querySelector("[data-c]").onclick = function () { p.remove(); };
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("[data-eps-ap]");
    if (c) { e.preventDefault(); e.stopPropagation(); apPop(c); return; }
    var p = document.getElementById("eps-appop"); if (p && !p.contains(e.target)) p.remove();
  }, true);
  /* 📝 appréciations de bulletin : Claude rédige à partir de TES commentaires et évaluations (toutes activités), sans aucun nom d'élève ;
     tu relis, corriges, coches ✓, puis copies vers Pronote. Gardées sur cette tablette seulement (eps.bulletin.v1). */
  /* 📝 01/12/2026 (demande de l'enseignant : « gérer les appréciations depuis Suivi et compétences et le conseil de classe », celles faites en Danse
     doivent s'y retrouver) : les appréciations de bulletin sont SYNCHRONISÉES (avant : eps.bulletin.v1, sur une seule tablette) dans eps.bul.v1 (bu|),
     un élément par élève et par période : id = <classe>|<début>_<fin>|<élève> ({k:"bu", cls, pk, pn, a, b, el, t, ok, ai}) ; « _classe » = appréciation
     de la classe. Même rangement pour la fenêtre 📝 de toutes les applis, Suivi et compétences (📝 Appréciations, 🎓 Conseil de classe) et la console. */
  var KBU = "eps.bul.v1";
  STORES.push({ pre: "bu|", key: KBU, onChange: function () { try { var w = document.getElementById("epsbu-w"); if (w && w._sync) w._sync(); } catch (e) {} try { window.dispatchEvent(new CustomEvent("eps-bul")); } catch (e) {} } });
  function bulPk(a, b) { return String(a || "") + "_" + String(b || ""); }
  function bulIdOf(c, pk, n) { return cmp(c) + "|" + pk + "|" + (n === "_classe" ? "_classe" : nkey(n)); }
  function bulAll(c, pk) { var V = stLd(KBU), o = {}, pre = cmp(c) + "|" + pk + "|"; Object.keys(V.items).forEach(function (id) { var x = V.items[id]; if (!x || x.del || id.indexOf(pre) !== 0 || !x.el) return; o[x.el] = { t: x.t || "", ok: !!x.ok, ai: x.ai ? 1 : 0, mots: x.m || "", u: x.u || 0 }; }); return o; }
  function bulPut(c, pk, pn, n, r) { var ab = String(pk).split("_"), it = { id: bulIdOf(c, pk, n), k: "bu", cls: c, pk: pk, pn: pn || "", a: ab[0] || "", b: ab[1] || "", el: n, t: String((r && r.t) || ""), ok: !!(r && r.ok), ai: r && r.ai ? 1 : 0, m: String((r && r.mots) || "") };
    stPutRaw(KBU, it); clearTimeout(timer); timer = setTimeout(sync, 2500); clearTimeout(bulEvT); bulEvT = setTimeout(function () { try { window.dispatchEvent(new CustomEvent("eps-bul")); } catch (e) {} }, 400); return it.u; }
  var bulEvT = 0;
  function bulTR(t) { var SY = new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1, pd = function (y, m, d) { return y + "-" + ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2); };
    return { 1: [pd(SY, 9, 1), pd(SY, 11, 30)], 2: [pd(SY, 12, 1), pd(SY + 1, 2, new Date(SY + 1, 2, 0).getDate())], 3: [pd(SY + 1, 3, 1), pd(SY + 1, 7, 10)], 0: [pd(SY, 8, 20), pd(SY + 1, 7, 10)] }[t]; }
  /* reprise, une fois par appareil, des appréciations rangées avant sur la tablette (eps.bulletin.v1 : « classe|trimestre ») */
  function bulMig() { try { if (localStorage.getItem("eps.bul.mig")) return; var B = jget("eps.bulletin.v1", {}) || {}, n = 0;
      Object.keys(B).forEach(function (k) { var m = /^(.*)\|([0-3])$/.exec(k), R = B[k]; if (!m || !R || typeof R !== "object") return; var d = bulTR(+m[2]), pk = bulPk(d[0], d[1]), S = bulAll(m[1], pk);
        Object.keys(R).forEach(function (el) { var r = R[el]; if ((el.charAt(0) === "_" && el !== "_classe") || !r || !r.t || S[el]) return; bulPut(m[1], pk, +m[2] ? "Trimestre " + m[2] : "Toute l'année", el, r); n++; }); });
      localStorage.setItem("eps.bul.mig", String(Date.now())); } catch (e) {} }
  setTimeout(bulMig, 1500);
  /* 📝 « Appréciations de bulletin » des applis (01/12/2026, demande de l'enseignant : l'option est délocalisée) : ouvre Suivi et compétences →
     🎓 Conseil de classe (les appréciations) sur la classe (dans la console si l'appli y est ouverte) */
  function bulGo(c) { var q = "ap=" + encodeURIComponent(c || ""); try { if (window.parent !== window && /\/console\//.test(window.parent.location.pathname)) { window.parent.location.hash = "app:referentiel?" + q; return; } } catch (e) {} location.href = BASE + "referentiel/?" + q; }
  function bulletin(want, opt) {
    var W0 = document.getElementById("epsbu-w"); if (W0 && W0._open) { W0._open(want, opt); return; } /* génération en cours, saisies : tout est gardé */
    bulMig();
    try { EPSD.store({ key: KGN, pre: "gn|", onChange: function () { var w = document.getElementById("epsbu-w"); if (w) w.querySelectorAll("[data-eps-genre]").forEach(function (b) { b.textContent = gnLab(gnGet(b.getAttribute("data-eps-genre")).g); }); } }); } catch (e) {}
    var KB = "eps.bulletin.v1", B = jget(KB, {}), C = [];
    /* période : trimestre (année scolaire en cours) ou année ; les données datées (observations, évaluations de leçon, résultats, remédiation) sont filtrées */
    var SY = new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1, pd = function (y, m, d) { return y + "-" + ("0" + m).slice(-2) + "-" + ("0" + d).slice(-2); };
    var TR = { 1: [pd(SY, 9, 1), pd(SY, 11, 30)], 2: [pd(SY, 12, 1), pd(SY + 1, 2, new Date(SY + 1, 2, 0).getDate())], 3: [pd(SY + 1, 3, 1), pd(SY + 1, 7, 10)], 0: [pd(SY, 8, 20), pd(SY + 1, 7, 10)] }, TCUR = [1, 2, 3].filter(function (t) { return today() >= TR[t][0] && today() <= TR[t][1]; })[0] || 0;
    var PER = TR[TCUR], inPer = function (d) { return !d || (d >= PER[0] && d <= PER[1]); }, dOf = function (t) { var x = new Date(t); return pd(x.getFullYear(), x.getMonth() + 1, x.getDate()); }; try { C = (window.EPSL ? EPSL.items() : []).map(function (it) { return it.nom; }); } catch (e) {}
    var cur = want && C.indexOf(want) >= 0 ? want : B._cls && C.indexOf(B._cls) >= 0 ? B._cls : C[0];
    /* périodes proposées : celles du carnet de la classe (trimestres ou semestres, opt.pers = [{nom, a, b}]) sinon les trimestres ; valeur = <début>_<fin> */
    var PL = [], plOf = function (o) { var L = o && Array.isArray(o.pers) && o.pers.length ? o.pers.map(function (p) { return { v: bulPk(p.a, p.b), nom: p.nom, a: p.a, b: p.b }; }) : [1, 2, 3, 0].map(function (t) { return { v: bulPk(TR[t][0], TR[t][1]), nom: t ? "Trimestre " + t : "Toute l'année", a: TR[t][0], b: TR[t][1] }; });
      if (o && Array.isArray(o.pers) && o.pers.length) L.push({ v: bulPk(TR[0][0], TR[0][1]), nom: "Toute l'année", a: TR[0][0], b: TR[0][1] }); return L; };
    PL = plOf(opt); var selV = opt && opt.per ? bulPk(opt.per.a, opt.per.b) : bulPk(TR[TCUR][0], TR[TCUR][1]); if (!PL.some(function (p) { return p.v === selV; })) selV = PL[0].v; PER = [PL.filter(function (p) { return p.v === selV; })[0].a, PL.filter(function (p) { return p.v === selV; })[0].b];
    var o = win("epsbu-w", "📝 Appréciations de bulletin", '<div id="epsbu"><p class="m">Générales et positives, avec le prénom (accords fille / garçon : 👧 / 👦 à toucher pour corriger) ; aucun nom envoyé à Claude. Relis, corrige, coche ✓ : seules les cochées sont copiées.</p>' +
      '<div class="epsd-act" style="justify-content:flex-start;flex-wrap:wrap;align-items:center;margin-top:6px"><select class="epsd-in" id="bu-c" style="width:auto;margin:0">' + C.map(function (c) { return "<option" + (c === cur ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + '</select><select class="epsd-in" id="bu-p" style="width:auto;margin:0" aria-label="Période">' + PL.map(function (p) { return '<option value="' + esc(p.v) + '"' + (p.v === selV ? " selected" : "") + ">" + esc(p.nom) + "</option>"; }).join("") + '</select><button type="button" id="bu-go">✨ Proposer les appréciations</button><button type="button" id="bu-cp">📋 Copier (✓)</button><button type="button" id="bu-cl">🏫 Appréciation de la classe</button></div><div id="bu-cls"></div><p class="m" id="bu-m"></p><p class="m" id="bu-s" style="margin-top:-6px">💾 Tout est enregistré au fur et à mesure et suit sur tes autres appareils (Suivi et compétences → 🎓 Conseil de classe), même si tu fermes la fenêtre pendant que Claude rédige.</p><div id="bu-l"></div></div>');
    var sel = o.querySelector("#bu-c"), list = o.querySelector("#bu-l"), msg = o.querySelector("#bu-m"), psel = o.querySelector("#bu-p");
    var pCur = function () { return PL.filter(function (p) { return p.v === psel.value; })[0] || PL[0]; };
    /* cache de la fenêtre : B["classe|début_fin"] = {élève: {t, ok, ai, _u}}, relu du magasin synchronisé à chaque dessin, écrit élément par élément */
    var RKI = {}, rk = function (c) { var p = pCur(), k = c + "|" + p.v; RKI[k] = { c: c, v: p.v, nom: p.nom }; var R = B[k] = B[k] || {}, S = bulAll(c, p.v);
      Object.keys(S).forEach(function (n) { var x = R[n]; if (!x || (S[n].u > (x._u || 0) && document.activeElement !== list.querySelector('[data-t="' + people(c).indexOf(n) + '"]'))) R[n] = { t: S[n].t, ok: S[n].ok, ai: S[n].ai, _u: S[n].u }; });
      return k; };
    psel.onchange = function () { var p = pCur(); PER = [p.a, p.b]; save(); draw(); clsDraw(); };
    function people(c) { var P = []; try { EPSL.items().forEach(function (it) { if (it.nom === c) P = EPSL.people(it).map(function (p) { return p.full; }); }); } catch (e) {} return P; }
    function notes(c, n) { var O = (window.EPSOB ? EPSOB.of(n, c) : []).filter(function (o) { return inPer(o.day); }), fs = people(c).map(function (x) { return x.split(" ")[0]; });
      var LT = leTrend(n, c, inPer), LE = LT.LE, le = LT.le, kk = String(n).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" ");
      var RS = [0, 0]; try { for (var lj = 0; lj < localStorage.length; lj++) { var rk = localStorage.key(lj); if (!/^eps\.lecres\.[a-z]+\.v1$/.test(rk || "")) continue; var RV = jget(rk, {}); Object.keys((RV && RV.items) || {}).forEach(function (id) { var o = RV.items[id]; if (!o || o.del || o.ek !== kk || cmp(o.cls) !== cmp(c) || !inPer(o.day)) return; Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; RS[0] += o.r[q] === 2 ? 1 : o.r[q] === 1 ? .5 : 0; RS[1]++; }); }); } } catch (e) {}
      var RM = []; try { var RMV = jget("eps.remed.v1", {}); Object.keys((RMV && RMV.items) || {}).forEach(function (id) { var o = RMV.items[id]; if (o && !o.del && cmp(o.cls) === cmp(c) && nkey(o.el) === nkey(n) && inPer(dOf(o.at))) RM.push(o); }); } catch (e) {}
      var rm = RM.length ? "\nRemédiation en autonomie : " + RM.length + " situation(s) proposée(s) (" + RM.map(function (o) { return o.tag; }).filter(Boolean).join(", ") + "), " + RM.filter(function (o) { return o.st === 3; }).length + " réussie(s), " + RM.filter(function (o) { return o.st === 2; }).length + " en partie, " + RM.filter(function (o) { return !o.st; }).length + " pas encore essayée(s)" : "";
      var rs = RS[1] ? "\nSituations des leçons (résultats notés par l'élève) : " + Math.round(RS[0] / RS[1] * 100) + " % de réussite sur " + RS[1] + " situation(s)" : "";
      var ob = O.length ? "\nObservations du professeur pendant les leçons : " + O.slice(-12).map(function (o) { var t = o.txt; fs.forEach(function (f) { if (f) t = t.replace(new RegExp("\\b" + f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi"), "un camarade"); }); return t; }).join(" ; ") : "";
      /* notes de l'enseignant (relevés « sn| » du référentiel, faits par chaque appli : note = barème et répartition CCF, niveaux par AFL) */
      /* ⚡ repères rapides (tenue oubliée, entraide…) et absences de la période : tendances pour Claude */
      var rq = reperesOf(n, c, PER[0], PER[1]), ab = absOf(n, c, PER[0], PER[1]);
      rm += (rq.length ? "\nRepères notés par le professeur : " + rq.map(function (x) { return x.i.replace(/^[^A-Za-zÀ-ÿ]+/, "") + (x.n > 1 ? " (" + x.n + " fois)" : ""); }).join(", ") : "") + (ab.n ? "\nPrésence aux leçons : " + (ab.n - ab.a) + " sur " + ab.n : "");
      var NT = notesOf(n, c, PER[0], PER[1]), vu = {}, mv = function (L) { return L.reduce(function (a, b) { return a + b; }, 0) / L.length; };
      REF[n] = NT.length ? mv(NT.map(function (x) { return x.nt; })) : LE.length ? mv(LE) / 3 * 20 : RS[1] ? RS[0] / RS[1] * 20 : null;
      var lnN = NT.map(function (x) { vu[norm(x.nom)] = 1; return x.nom + " : note " + String(x.nt).replace(".", ",") + "/20" + (x.rep ? " ; " + x.rep : ""); });
      return lnN.concat(evalsOf(n, c).filter(function (e) { return !vu[norm(e.app)] || e.comm; }).map(function (e) { return e.app + " : " + (vu[norm(e.app)] ? "" : e.st === "ABS" ? "absent(e)" : e.st === "DISP" ? "dispensé(e)" : "évalué(e)") + (e.comm ? ". Commentaire du professeur : " + e.comm : ""); })).join("\n") + ob + le + rs + rm; }
    var stat = o.querySelector("#bu-s"), sT = 0;
    var REF = {}; try { if (window.EPSREF && EPSREF.snap) EPSREF.snap(); } catch (e) {} /* relevé frais de l'appli ouverte */
    function save() { B._cls = sel.value; var ok = true; try { localStorage.setItem(KB, JSON.stringify({ _cls: B._cls })); } catch (e) { ok = false; }
      Object.keys(RKI).forEach(function (k) { var I = RKI[k], R = B[k]; if (!R) return; var S = bulAll(I.c, I.v);
        Object.keys(R).forEach(function (n) { var r = R[n]; if (!r || typeof r !== "object" || (n.charAt(0) === "_" && n !== "_classe")) return; var o = S[n];
          if (o ? (o.t === String(r.t || "") && o.ok === !!r.ok && o.ai === (r.ai ? 1 : 0) && (o.mots || "") === String(r.mots || "")) : !r.t && !r.ok && !r.mots) return; try { r._u = bulPut(I.c, I.v, I.nom, n, r); } catch (e) { ok = false; } }); });
      stat.className = ok ? "m epsd-ok" : "m"; stat.textContent = ok ? "💾 Enregistré (" + new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + ")" : "⚠ Enregistrement impossible sur cette tablette (mémoire pleine ?) : copie tes appréciations.";
      clearTimeout(sT); if (ok) sT = setTimeout(function () { stat.className = "m"; }, 1500); }
    function draw() {
      var c = sel.value, R = B[rk(c)] = B[rk(c)] || {}, P = people(c);
      list.innerHTML = P.map(function (n, i) { var r = R[n] || {}, has = !!notes(c, n);
        return '<div style="border:1px solid #E6E1D6;border-radius:12px;padding:8px 12px;margin:0 0 8px"><div style="display:flex;gap:8px;align-items:center"><label style="display:flex;flex:1;gap:10px;align-items:center;justify-content:flex-start;font-weight:800;text-align:left;margin:0"><input type="checkbox" style="width:24px;height:24px;flex:none;margin:0" data-ok="' + i + '"' + (r.ok ? " checked" : "") + "> " + esc(n) + (has ? "" : ' <span class="m" style="font-weight:400">(aucune donnée)</span>') + "</label>" + gnBtn(n) + (has ? '<button type="button" class="epsd-one" data-one="' + i + '" title="Trois propositions pour cet élève (tes mots tapés dans la case sont pris en compte)">✨ 3 propositions</button>' : "") + '</div><div class="epsd-cpw" style="margin-top:6px"><textarea class="epsd-in" data-t="' + i + '" data-eps-comment data-eps-mode="bulletin" data-eps-eleve="' + esc(n) + '" style="min-height:58px' + (r.ai && !r.ok ? ";background:#FFF8D6" : "") + '" placeholder="Appréciation…">' + esc(r.t || "") + "</textarea>" + cpBtn() + '</div><div class="epsd-cnt" data-cn="' + i + '"></div>' + (r.mots ? '<div class="epsd-mots">✍ Tes mots : « ' + esc(r.mots) + ' » <button type="button" data-mx="' + i + '" title="Ne plus tenir compte de ces mots">✕</button></div>' : "") + '<div data-vr="' + i + '"></div></div>'; }).join("") || '<p class="m">Aucun élève dans cette classe.</p>';
      P.forEach(function (n, i) { cnt(i); });
      /* ✍ écrire soi-même : 🎤 Dicter et ✨ Reformuler sous chaque appréciation (comme Relais Vitesse), en plus de « ✨ » qui la génère */
      try { commentBars(); } catch (e) {}
      list.querySelectorAll("[data-t]").forEach(function (ta) { ta.oninput = function () { var n = P[+ta.dataset.t]; R[n] = R[n] || {}; R[n].t = ta.value; R[n].ai = 0; ta.style.background = ""; cnt(ta.dataset.t); save(); }; });
      list.querySelectorAll("[data-one]").forEach(function (b) { b.onclick = function () { vari(P[+b.dataset.one], +b.dataset.one, b); }; });
      list.querySelectorAll("[data-mx]").forEach(function (b) { b.onclick = function () { var n = P[+b.dataset.mx]; if (R[n]) { R[n].mots = ""; save(); draw(); } }; });
      list.querySelectorAll("[data-ok]").forEach(function (cb) { cb.onchange = function () { var n = P[+cb.dataset.ok]; R[n] = R[n] || {}; R[n].ok = cb.checked; if (cb.checked) R[n].ai = 0; save(); draw(); }; });
    }
    sel.onchange = function () { save(); draw(); clsDraw(); };
    /* génération : toute la classe (« ✨ Proposer les appréciations ») ou un seul élève (✨ de sa ligne, qui remplace sa proposition) */
    function cnt(i) { var ta = list.querySelector('[data-t="' + i + '"]'), d = list.querySelector('[data-cn="' + i + '"]'); if (!ta || !d) return; var L = ta.value.length, bad = bulSport(ta.value); d.textContent = (L ? L + " / " + BUL_MAX : "") + (bad.length ? " · ⚠ mot sportif : " + bad.join(", ") : ""); d.classList.toggle("over", L > BUL_MAX || bad.length > 0); }
    /* une ligne seulement (génération en parallèle : on ne redessine pas toute la liste pendant que l'enseignant tape) */
    function upd(c, n) { if (sel.value !== c) return; var i = people(c).indexOf(n), ta = list.querySelector('[data-t="' + i + '"]'), cb = list.querySelector('[data-ok="' + i + '"]'), r = (B[rk(c)] || {})[n];
      if (!ta || !r) return; if (document.activeElement !== ta) ta.value = r.t || ""; ta.style.background = r.ai && !r.ok ? "#FFF8D6" : ""; if (cb) cb.checked = !!r.ok; cnt(i); }
    var GO = false;
    /* ✍ mots de l'enseignant (demande du 01/12/2026 : « prendre en compte les quelques mots que je pourrais saisir ») : ce qu'il a tapé ou dicté dans la
       case (texte qui n'est pas une proposition de Claude) ; pour « ✨ Proposer les appréciations », seulement un texte court (moins de 90 caractères),
       un texte plus long étant une appréciation écrite par lui, jamais remplacée. Gardés avec l'appréciation (champ m) pour les propositions suivantes. */
    function motsDe(R, n, tout) { var r = R[n]; if (!r) return ""; var t = String(r.t || "").replace(/\s+/g, " ").trim();
      if (t && !r.ai && !r.ok && (tout || t.length < 90)) return t.slice(0, 400); return String(r.mots || ""); }
    function moyCl(c) { try { var vs = people(c).map(function (x) { var L = notesOf(x, c, PER[0], PER[1]); return L.length ? L.reduce(function (a, z) { return a + z.nt; }, 0) / L.length : null; }).filter(function (v) { return v != null; }); if (vs.length >= 3) return vs.reduce(function (a, v) { return a + v; }, 0) / vs.length; } catch (e) {} return null; }
    function ask(c, n, R, MC, per, mots, style, n3) { var dn = notes(c, n);
      var CAS = notesOf(n, c, PER[0], PER[1]).map(function (x) { return x.ca || x.nom; }).concat(evalsOf(n, c).map(function (x) { return x.app; }));
      var tete = (mots ? "MOTS DU PROFESSEUR, à prendre en compte en priorité (idées à intégrer fidèlement, avec tact et ses propres termes quand c'est possible, sans changer le début imposé) : « " + mots + " »\n" : "") + (style ? "STYLE DEMANDÉ : " + style + "\n" : "");
      return reformuler(tete + "Période : " + per + "\n" + dn, { mode: "bulletin", n3: !!n3, classe: c, eleve: n, note: REF[n], moyClasse: MC, periode: per, ca: CAS, eviter: Object.keys(R).filter(function (x) { return x !== n && R[x] && R[x].t; }).map(function (x) { return { t: R[x].t, n: x }; }).slice(-3), textesClasse: Object.keys(R).filter(function (x) { return x !== n && R[x] && R[x].t && R[x].t.length > 20; }).map(function (x) { return R[x].t; }), ctx: "Classe de lycée. Données du professeur pour un élève, activité par activité." }); }
    /* ✨ 3 propositions pour un élève (demande du 01/12/2026, structure reprise de Gemini) : trois styles demandés en même temps,
       l'enseignant touche celle qu'il garde (elle remplace la case, en jaune, à relire et cocher ✓) ; « ↻ 3 autres » relance. */
    var VSTY = [["Équilibrée et institutionnelle", "formulation standard idéale pour un bulletin officiel."],
      ["Méthode et compétences", "met l'accent sur les compétences utiles au lycée et dans le supérieur (autonomie, rigueur, gestion de l'effort, prise de parole, coopération)."],
      ["Courte et percutante", "deux phrases brèves, 110 caractères au plus (plus court que la longueur indiquée)."]];
    function vari(n, i, b) { var c = sel.value, R = B[rk(c)] = B[rk(c)] || {}, bx = list.querySelector('[data-vr="' + i + '"]'); if (!bx || bx._go) return;
      var E0 = evalsOf(n, c); if (!notesOf(n, c, PER[0], PER[1]).length && E0.length && E0.every(function (x) { return x.st === "DISP"; })) { R[n] = { t: gnGet(n).g === "f" ? "Dispensée" : "Dispensé", ai: 1, ok: false }; save(); upd(c, n); return; }
      var mots = motsDe(R, n, true); R[n] = R[n] || {}; if (mots !== String(R[n].mots || "")) { R[n].mots = mots; save(); }
      var per = psel.options[psel.selectedIndex].text, MC = moyCl(c), V = VSTY.map(function () { return null; }); bx._go = true; if (b) b.disabled = true;
      try { if (window.EPSREF && EPSREF.snap) EPSREF.snap(); } catch (e) {}
      function paint() { bx.innerHTML = '<div class="epsd-vr"><div class="epsd-vh"><b>3 propositions' + (mots ? " (avec tes mots)" : "") + '</b><span class="m">touche celle à garder</span><button type="button" data-vx>✕</button></div>' +
        VSTY.map(function (s, k) { var v = V[k]; return v && v.t ? '<button type="button" class="epsd-v" data-pick="' + k + '"><b>' + (k + 1) + " · " + esc(s[0]) + "</b><span>" + esc(v.t) + "</span><small" + (v.t.length > BUL_MAX ? ' class="over"' : "") + ">" + v.t.length + " caractères · ✓ Garder</small></button>"
          : '<div class="epsd-v w"><b>' + (k + 1) + " · " + esc(s[0]) + "</b><span>" + (v && v.e ? "⚠ " + esc(v.e) : "Claude rédige…") + "</span></div>"; }).join("") +
        (bx._go ? "" : '<button type="button" class="epsd-vre" data-vre>↻ 3 autres propositions</button>') + "</div>";
        bx.querySelector("[data-vx]").onclick = function () { bx.innerHTML = ""; };
        var re = bx.querySelector("[data-vre]"); if (re) re.onclick = function () { vari(n, i, list.querySelector('[data-one="' + i + '"]')); };
        bx.querySelectorAll("[data-pick]").forEach(function (q) { q.onclick = function () { var r0 = R[n] || {}; R[n] = { t: V[+q.dataset.pick].t, ai: 1, ok: false, mots: r0.mots || "" }; save(); bx.innerHTML = ""; draw(); }; }); }
      paint();
      var fin3 = function () { bx._go = false; if (b) b.disabled = false; if (bx.isConnected) paint(); };
      ask(c, n, R, MC, per, mots, "TROIS VERSIONS DIFFÉRENTES, une par ligne, chacune précédée de « 1| », « 2| », « 3| » (rien d'autre) : " + VSTY.map(function (s, k) { return (k + 1) + " = " + s[0] + " (" + s[1] + ")"; }).join(" ; "), true).then(function (L) {
        VSTY.forEach(function (s, k) { V[k] = L[k] ? { t: String(L[k]).trim() } : { e: "proposition manquante : ↻ 3 autres" }; }); fin3(); }, function (e) {
        if (!/__V1__/.test(e && e.message || "")) { VSTY.forEach(function (s, k) { V[k] = { e: e && e.message || String(e) }; }); fin3(); return; }
      /* script pas encore à jour (aiv < 13) : 3 demandes comme avant */
      Promise.all(VSTY.map(function (s, k) { return ask(c, n, R, MC, per, mots, s[0] + " : " + s[1]).then(function (t) { V[k] = { t: String(t || "").trim() }; }, function (e) { V[k] = { e: e && e.message || String(e) }; }).then(function () { if (bx.isConnected) paint(); }); }))
        .then(fin3); }); }
    function gen(P, b) {
      var c = sel.value, R = B[rk(c)], per = psel.options[psel.selectedIndex].text, bb = o.querySelector("#bu-go");
      if (!P.length) { msg.textContent = "Rien à proposer : appréciations déjà écrites ou validées, ou aucune donnée."; return; }
      if (GO) { msg.textContent = "Claude rédige déjà : attends la fin."; return; }
      GO = true; bb.disabled = true; if (b) b.disabled = true; try { if (window.EPSREF && EPSREF.snap) EPSREF.snap(); } catch (e) {}
      msg.textContent = "Claude rédige 0 / " + P.length + "… (" + Math.min(iaPar(), P.length) + " à la fois)";
      var MC = moyCl(c);
      pool(P, function (n) {
        /* dispensé à l'évaluation finale sans autre note : « Dispensé(e) », sans Claude (demande du 28/11/2026) */
        var E0 = evalsOf(n, c); if (!notesOf(n, c, PER[0], PER[1]).length && E0.length && E0.every(function (x) { return x.st === "DISP"; })) { R[n] = { t: gnGet(n).g === "f" ? "Dispensée" : "Dispensé", ai: 1, ok: false }; save(); upd(c, n); return null; }
        var mots = motsDe(R, n, false);
        return ask(c, n, R, MC, per, mots, "")
          .then(function (t) { R[n] = { t: String(t || "").trim(), ai: 1, ok: false, mots: mots }; save(); upd(c, n); }); },
        function (f, N) { msg.textContent = "Claude rédige " + f + " / " + N + "…"; })
        .then(function (errs) { GO = false; bb.disabled = false; save(); draw();
          msg.textContent = (P.length - errs.length ? "✓ " + (P.length - errs.length) + " proposition(s) en jaune : relis, corrige et coche ✓." : "") + (errs.length ? " ⚠ " + errs.length + " non rédigée(s) (" + errs[0] + ") : touche ✨ sur leur ligne pour réessayer." : ""); });
    }
    o.querySelector("#bu-go").onclick = function () {
      var c = sel.value, R = B[rk(c)] = B[rk(c)] || {};
      gen(people(c).filter(function (n) { var r = R[n]; return notes(c, n) && !(r && (r.ok || (r.t && !r.ai && String(r.t).trim().length >= 90))); }));
    };
    o.querySelector("#bu-cp").onclick = function () { var c = sel.value, R = B[rk(c)] || {}, txt = people(c).filter(function (n) { return R[n] && R[n].ok && R[n].t; }).map(function (n) { return n + " : " + R[n].t; }).join("\n");
      if (!txt) { msg.textContent = "Coche ✓ les appréciations relues pour les copier."; return; }
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { msg.textContent = "📋 Copié : colle dans Pronote ou un document."; }, function () { var ta = document.createElement("textarea"); ta.value = txt; o.appendChild(ta); ta.select(); try { document.execCommand("copy"); msg.textContent = "📋 Copié."; } catch (e) {} ta.remove(); }); };
    /* 🏫 appréciation globale de la classe (demande du 28/11/2026) : moyenne, répartition des niveaux, présence, repères, tendances ; aucun nom envoyé */
    function clsDraw() { var c = sel.value, R = B[rk(c)] || {}, x = R._classe, bx = o.querySelector("#bu-cls"); bx.innerHTML = x && x.t ? '<div style="border:1.5px solid #E6E1D6;border-radius:12px;padding:8px 12px;margin:8px 0"><b>🏫 Appréciation de la classe</b><div class="epsd-cpw" style="margin-top:6px"><textarea class="epsd-in" id="bu-clt" style="min-height:58px">' + esc(x.t) + "</textarea>" + cpBtn() + "</div></div>" : "";
      var ta = bx.querySelector("#bu-clt"); if (ta) ta.oninput = function () { R._classe = { t: ta.value }; B[rk(c)] = R; save(); }; }
    o.querySelector("#bu-cl").onclick = function () { var b = this, c = sel.value, R = B[rk(c)] = B[rk(c)] || {}, P0 = people(c), V = [], ND = { "17": 0 }, nAb = 0, nLe = 0, rq = {};
      P0.forEach(function (n) { notes(c, n); if (REF[n] != null) V.push(REF[n]); var a = absOf(n, c, PER[0], PER[1]); nAb += a.a; nLe = Math.max(nLe, a.n); reperesOf(n, c, PER[0], PER[1]).forEach(function (x) { rq[x.i] = (rq[x.i] || 0) + x.n; }); });
      if (!V.length) { msg.textContent = "Pas encore de notes pour cette classe sur la période."; return; }
      var moy = V.reduce(function (a, v) { return a + v; }, 0) / V.length, L = bulNiveaux(), rep = L.map(function (l, i) { var hi = i ? L[i - 1].min : 99; return { t: l.t, n: V.filter(function (v) { return v >= l.min && v < hi; }).length }; }).filter(function (x) { return x.n; });
      var nv = bulNiveau(moy), dat = "Classe de " + P0.length + " élèves, " + V.length + " évalués. Moyenne : " + String(Math.round(moy * 4) / 4).replace(".", ",") + "/20 (" + (nv ? nv.t : "") + "). Répartition : " + rep.map(function (x) { return x.n + " « " + x.t.replace(/[.!]$/, "") + " »"; }).join(", ") + "." +
        (nLe ? " Leçons avec appel : " + nLe + ", absences cumulées : " + nAb + "." : "") + (Object.keys(rq).length ? " Repères du professeur : " + Object.keys(rq).map(function (i) { return i.replace(/^[^A-Za-zÀ-ÿ]+/, "") + " (" + rq[i] + ")"; }).join(", ") + "." : "");
      b.disabled = true; msg.textContent = "Claude rédige l'appréciation de la classe…";
      reformuler(dat, { mode: "classe", act: "EPS", ctx: "Appréciation générale de la classe en EPS pour le bulletin : 2 ou 3 phrases simples et naturelles, 255 caractères au plus, dynamique d'ensemble, ambiance de travail, points forts, puis une piste pour la suite ; sans chiffres, sans nom d'élève ni d'activité. Exemple : « Un bon trimestre pour cette classe dynamique et volontaire. L'investissement est réel pour la majorité ; un travail plus régulier permettra à chacun de progresser. »" })
        .then(function (t) { R._classe = { t: String(t || "").trim() }; save(); clsDraw(); msg.textContent = "✓ Appréciation de la classe proposée : relis-la."; }, function (e) { msg.textContent = "⚠ " + e.message; }).then(function () { b.disabled = false; }); };
    o._open = function (w2, op2) { o.style.display = "flex"; var chg = false;
      if (op2 && (op2.pers || op2.per)) { save(); if (op2.pers) { PL = plOf(op2); } var v2 = op2.per ? bulPk(op2.per.a, op2.per.b) : psel.value; if (!PL.some(function (p) { return p.v === v2; })) v2 = PL[0].v;
        psel.innerHTML = PL.map(function (p) { return '<option value="' + esc(p.v) + '"' + (p.v === v2 ? " selected" : "") + ">" + esc(p.nom) + "</option>"; }).join(""); psel.value = v2; var p2 = pCur(); PER = [p2.a, p2.b]; chg = true; }
      if (typeof w2 === "string" && w2 !== sel.value && C.indexOf(w2) >= 0) { save(); sel.value = w2; chg = true; } if (chg) { draw(); clsDraw(); } };
    /* reçu d'un autre appareil (ou de Suivi et compétences) : lignes mises à jour, sauf celle en cours de frappe */
    o._sync = function () { if (o.style.display === "none") return; var c = sel.value; rk(c); people(c).forEach(function (n) { upd(c, n); }); };
    draw(); clsDraw();
  }
  function searchBtn() {
    var b = document.getElementById("eps-find"), sl = epsSlot();
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-find"; b.className = "epsb"; b.title = "Rechercher un élève ou une leçon (Ctrl+K)"; b.innerHTML = "🔍"; b.onclick = searchStudents; var sy = document.getElementById("eps-sync"); sl.insertBefore(b, sy && sy.parentNode === sl ? sy : sl.firstChild); }
    b.style.display = isTeacher() ? "" : "none";
  }
  barReg(searchBtn); setInterval(function () { try { searchBtn(); } catch (e) {} }, 3000);
  /* ← Retour dans le bandeau (05/12/2026, demande de l'enseignant : « les élèves n'ont pas forcément le réflexe de cliquer sur Accueil, et pour
     revenir en arrière on est obligé de passer par l'accueil ») : bouton #eps-backb posé juste avant ⌂ Accueil, dans toutes les applis d'activité,
     élève comme enseignant ; il n'apparaît que s'il y a vraiment un écran d'avant (pas de doublon avec ⌂) :
       1. window.epsBack() de l'appli, quand window.epsCanBack() est vrai (Cross-training : écrans de la bibliothèque, minuteurs…) ;
       2. sinon le bouton « ← Retour » visible de l'écran affiché (règle des mots des boutons : « ← Retour » = écran précédent dans la même appli) ;
       3. sinon, en mode enseignant, l'onglet de l'espace enseignant ouvert juste avant (pile des onglets). */
  var BK_TABS = [], BK_LAST = "";
  function bkTabTrack() { try { var c = window.EPST && EPST.cur && document.documentElement.classList.contains("epst-on") ? EPST.cur.cur : ""; if (!c || c === BK_LAST) return; if (BK_LAST && c !== "vue") { BK_TABS.push(BK_LAST); if (BK_TABS.length > 20) BK_TABS.shift(); } if (c !== "vue") BK_LAST = c; } catch (e) {} }
  function bkVisible(x) { if (!x || !x.getClientRects().length) return false; var r = x.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false; var st = getComputedStyle(x); if (st.visibility === "hidden" || st.display === "none") return false;
    for (var p = x; p && p !== document.body; p = p.parentElement) { var s2 = getComputedStyle(p); if (s2.display === "none" || s2.visibility === "hidden" || +s2.opacity === 0) return false; } return true; }
  function bkInPage() { var me = document.getElementById("eps-backb"), L = [].filter.call(document.querySelectorAll("button,a[role=button],a.btn"), function (x) { return x !== me && !x.closest("[data-eps-bar],.epst-nav,#eps-backb") && /^\s*←\s*Retour\b/.test(x.textContent || "") && bkVisible(x); }); return L.length ? L[L.length - 1] : null; }
  function bkTarget() { var own = typeof window.epsBack === "function"; try { if (own && (typeof window.epsCanBack !== "function" || window.epsCanBack())) return { f: function () { window.epsBack(); } }; } catch (e) {} /* l'appli gère son retour (Cross-training) : pas de pile d'onglets en plus */
    var x = bkInPage(); if (x) return { f: function () { x.click(); } };
    try { if (!own && BK_TABS.length && document.documentElement.classList.contains("epst-on") && window.EPST && EPST.cur) return { f: function () { var t = BK_TABS.pop(); BK_LAST = t; EPST.cur.go(t); } }; } catch (e) {}
    return null; }
  function backBtn() { if (HUB) return; if (!/\/(escalade|relais|volley|badminton|danse|acrosport|orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step|co-eval)\//.test(location.pathname)) return; bkTabTrack();
    var h = document.getElementById("eps-home"), b = document.getElementById("eps-backb");
    if (!h || !h.parentNode || h.parentNode === document.body) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "eps-backb"; b.setAttribute("aria-label", "Écran d'avant"); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span>Retour</span>';
      b.addEventListener("click", function (e) { e.stopPropagation(); var t = bkTarget(); if (t) try { t.f(); } catch (er) {} setTimeout(backBtn, 120); setTimeout(backBtn, 500); }); }
    if (b.className !== h.className) b.className = h.className;
    if (b.parentNode !== h.parentNode || b.nextSibling !== h) h.parentNode.insertBefore(b, h);
    var on = !!bkTarget(); if (b.style.display !== (on ? "" : "none")) b.style.display = on ? "" : "none"; }
  barReg(backBtn); setInterval(function () { try { backBtn(); } catch (e) {} }, 900); document.addEventListener("click", function () { setTimeout(function () { try { backBtn(); } catch (e) {} }, 150); }, true);
  /* ================= 📊 Vue d'ensemble (mode enseignant, bouton 📊 de l'en-tête) =================
     Une carte par classe : appel du jour, dispensés, et pour chaque activité de la classe : leçon en cours ou prochaine leçon programmée,
     élèves évalués, auto-positionnements reçus, leçons évaluées, réussite des situations notées par les élèves, observations dictées.
     Tout est lu sur la tablette (données déjà synchronisées) : rien n'est envoyé. Toucher une activité ouvre l'appli. */
  var OV_DIR = { esc: "escalade", rel: "relais", ori: "orientation", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate", step: "step" };
  var OV_NOM = { esc: "Escalade", rel: "Relais Vitesse", ori: "Course d'orientation", vol: "Volley-ball", bad: "Badminton", dan: "Danse", acro: "Acrosport", ct: "Cross-training", bk: "Basket-ball", bia: "Biathlon", nat: "Natation", tt: "Tennis de table", hb: "Handball", ult: "Ultimate", step: "Step" };
  function ovItems(k) { var V = jget(k, null); return V && V.items ? Object.keys(V.items).map(function (i) { return V.items[i]; }).filter(function (o) { return o && !o.del; }) : []; }
  function overview() {
    var CL = []; try { CL = (window.EPSL ? EPSL.items() : []).slice().sort(function (a, b) { return String(a.nom).localeCompare(String(b.nom), "fr", { numeric: true }); }); } catch (e) {}
    CL = CL.filter(function (it) { return !it.demo && cmp(it.nom) !== cmp(DEMO_NOM); }); /* la classe fictive ne se voit que dans la 👁 Vue élève (demande du 28/11/2026) */
    var root = location.pathname.replace(/(\/eps-autonomie-numerique\/).*$/, "$1"), now = Date.now(), d0 = today();
    var obs = ovItems("eps.obs.v1"), cards = CL.map(function (it) {
      var P = []; try { P = EPSL.people(it).map(function (p) { return p.full; }); } catch (e) {}
      var acts = Object.keys(OV_DIR).filter(function (a) { return (it.off || []).indexOf(a) < 0; });
      var ab = abGet(it.nom), dp = P.filter(function (n) { return !!find(it.nom, n); }).length;
      var EV = {}; P.forEach(function (n) { evalsOf(n, it.nom).forEach(function (e) { var x = EV[e.app] = EV[e.app] || { n: 0, auto: 0 }; if (e.n > 0 || e.st) x.n++; if (e.auto) x.auto++; }); });
      var rows = acts.map(function (a) {
        var dir = OV_DIR[a], live = ovItems("eps.live." + dir + ".v1").filter(function (v) { return v.on && cmp(v.cls) === cmp(it.nom) && v.st > now - 4 * 3600e3; })[0];
        var nx = null; ovItems("eps.lecons." + dir + ".v1").forEach(function (l) { if (l.statut === "brouillon") return; (l.prog || []).forEach(function (p) { if (cmp(p.c) === cmp(it.nom) && p.at > now && (!nx || p.at < nx.at)) nx = { at: p.at, t: l.titre || "Leçon" }; }); });
        var le = ovItems("eps.leceval." + dir + ".v1").filter(function (o) { return cmp(o.cls) === cmp(it.nom); }).length;
        var rs = [0, 0]; ovItems("eps.lecres." + dir + ".v1").forEach(function (o) { if (cmp(o.cls) !== cmp(it.nom)) return; Object.keys(o.r || {}).forEach(function (q) { rs[0] += o.r[q] === 2 ? 1 : o.r[q] === 1 ? .5 : 0; rs[1]++; }); });
        var ob = obs.filter(function (o) { return o.app === dir && cmp(o.cls) === cmp(it.nom); }).length, ev = EV[OV_NOM[a]] || EV[a === "vol" ? "Volley-ball" : OV_NOM[a]] || { n: 0, auto: 0 };
        var bits = [live ? '<b style="color:#1E8449">● leçon en cours</b>' : nx ? "📅 " + esc((new Date(nx.at).toDateString() === new Date().toDateString() ? "aujourd'hui" : new Date(nx.at).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })) + " à " + new Date(nx.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })) + " : " + esc(nx.t) : '<span class="m">pas de leçon programmée</span>',
          "📋 " + ev.n + "/" + P.length + " évalué" + (ev.n > 1 ? "s" : ""), ev.auto ? "🙋 " + ev.auto + " auto-positionnement" + (ev.auto > 1 ? "s" : "") : "", le ? "📊 " + le + " leçon" + (le > 1 ? "s" : "") + " évaluée" + (le > 1 ? "s" : "") : "",
          rs[1] ? "🏁 " + Math.round(rs[0] / rs[1] * 100) + " % de réussite (" + rs[1] + ")" : "", ob ? "🎙 " + ob + " observation" + (ob > 1 ? "s" : "") : ""].filter(Boolean);
        return '<a href="' + root + dir + '/" style="display:block;text-decoration:none;color:inherit;border-top:1px solid #F0ECE3;padding:7px 2px"><b>' + esc(OV_NOM[a]) + " ›</b><div style=\"font-size:14px;display:flex;flex-wrap:wrap;gap:4px 12px\">" + bits.map(function (b) { return "<span>" + b + "</span>"; }).join("") + "</div></a>"; }).join("");
      return '<div style="border:1px solid #E6E1D6;border-radius:14px;padding:10px 14px;background:#fff"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap"><h4 style="margin:0;font-size:18px">' + esc(it.nom) + '</h4><span class="m" style="margin:0">' + P.length + " élève" + (P.length > 1 ? "s" : "") + "</span></div>" +
        '<div style="font-size:14px;margin:4px 0 2px">' + (ab ? "🙋 Appel : <b>" + (P.length - (ab.abs || []).length) + " présent" + (P.length - (ab.abs || []).length > 1 ? "s" : "") + "</b>" + ((ab.abs || []).length ? " · absent" + ((ab.abs || []).length > 1 ? "s" : "") + " : " + esc(ab.abs.join(", ")) : "") : '<span class="m">🙋 Appel pas encore fait aujourd\'hui</span>') + (dp ? " · 🩹 " + dp + " dispensé" + (dp > 1 ? "s" : "") : "") + "</div>" +
        (rows || '<p class="m">Aucune activité attribuée (⚙ Réglages → Listes).</p>') + "</div>"; });
    var o = overlay("<h3>📊 Vue d'ensemble · " + esc(new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })) + '</h3><p class="m">Tes classes et leurs activités d\'après ce qui est sur cette tablette. Touche une activité pour l\'ouvrir.</p>' +
      (cards.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;text-align:left;align-items:start">' + cards.join("") + "</div>" : '<p class="m">Aucune classe : ajoute tes listes dans ⚙ Réglages.</p>') + '<div class="epsd-act"><button data-x>Fermer</button></div>');
    var bx = o.querySelector(".epsd-box"); if (bx) { bx.style.maxWidth = "1100px"; bx.style.width = "96vw"; }
    return o;
  }
  /* ================= 📱 Tablettes connectées et 📣 signal général (communs) =================
     Chaque tablette (partage réglé) envoie un signe de vie « tb|<id> » : {id, nom, app, mode, cls, eq, at, ok, err, ver}
     (toutes les 60 s quand l'écran est allumé, si quelque chose a changé ou toutes les 3 min) → EPSD.tablets().
     Signal « sg|cur » : {txt, at, until, from, app ('*' = toutes les applis)} envoyé par l'enseignant (EPSD.signal()),
     relevé toutes les 8 s par les tablettes, affiché en plein écran avec un son ; « J'ai compris » le ferme sur la tablette. */
  var KTB = "eps.tabs.v1", KSG = "eps.sig.v1";
  STORES.push({ pre: "tb|", key: KTB });
  STORES.push({ pre: "sg|", key: KSG, onChange: function () { sigCheck(); } });
  function devInfo() { var d = jget("eps.dev.v1", null); if (!d || !d.id) { d = { id: "d" + Math.random().toString(36).slice(2, 10), nom: "" }; try { localStorage.setItem("eps.dev.v1", JSON.stringify(d)); } catch (e) {} } return d; }
  function appDir() { var m = /\/eps-autonomie-numerique\/([^\/]+)\//.exec(location.pathname); return m ? m[1] : "accueil"; }
  var VER = ""; try { caches.keys().then(function (k) { var v = k.filter(function (x) { return /^eps-core-v\d+$/.test(x); }).map(function (x) { return +x.slice(10); }).sort(function (a, b) { return b - a; })[0]; if (v) VER = v; }); } catch (e) {}
  var tbLast = { s: "", t: 0 };
  function beat() {
    if (!shCfg() || window.EPS_SIM || document.visibilityState === "hidden") return;
    var o = {}; try { if (typeof window.epsTabInfo === "function") o = window.epsTabInfo() || {}; } catch (e) {}
    var cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
    var d = devInfo(), it = { id: d.id, nom: d.nom || "", app: appDir(), mode: isTeacher() ? "enseignant" : (o.mode || "élève"), cls: o.cls || (cc && cc.nom) || "", eq: o.eq || "", ok: lastOk || 0, err: lastErr || "", ver: VER || "", pend: 0 };
    try { it.pend = nPend(); } catch (e) {}
    var sig = JSON.stringify([it.app, it.mode, it.cls, it.eq, it.nom, it.err, it.ver, it.pend > 0]);
    if (sig === tbLast.s && Date.now() - tbLast.t < 180000) return;
    tbLast = { s: sig, t: Date.now() }; it.at = Date.now(); stPutRaw(KTB, it);
  }
  setInterval(function () { try { beat(); } catch (e) {} }, 60000); setTimeout(function () { try { beat(); } catch (e) {} }, 8000);
  document.addEventListener("visibilitychange", function () { try { beat(); } catch (e) {} });
  var NAPP = { accueil: "Accueil", volley: "Volley-ball", badminton: "Badminton", danse: "Danse", relais: "Relais", escalade: "Escalade", acrosport: "Acrosport", orientation: "Course d'orientation", ccf: "CCF", crosstraining: "Cross-training", basket: "Basket-ball", biathlon: "Biathlon", natation: "Natation", tennistable: "Tennis de table", handball: "Handball", ultimate: "Ultimate", step: "Step" };
  function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? "à l'instant" : s < 3600 ? "il y a " + Math.round(s / 60) + " min" : s < 86400 ? "il y a " + Math.round(s / 3600) + " h" : new Date(t).toLocaleDateString("fr-FR"); }
  /* ⏳ tablettes qui avaient des données pas encore envoyées à leur dernier signe de vie, et silencieuses depuis plus de 10 min */
  function tabsWaiting() { var me = devInfo().id, V = stLd(KTB); return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.id !== me && x.pend > 0 && x.at && Date.now() - x.at > 10 * 60000 && Date.now() - x.at < 7 * 864e5; }).sort(function (a, b) { return b.at - a.at; }); }
  function tabName(x) { return x.nom || (NAPP[x.app] || x.app) + (x.cls ? " · " + x.cls : "") + (x.eq ? " · " + x.eq : ""); }
  var tbWarned = jget("eps.tabs.warned", {});
  setInterval(function () { try { if (!isTeacher() || document.hidden) return; var W = tabsWaiting().filter(function (x) { return tbWarned[x.id] !== x.at; }); if (!W.length) return;
    W.forEach(function (x) { tbWarned[x.id] = x.at; }); try { localStorage.setItem("eps.tabs.warned", JSON.stringify(tbWarned)); } catch (e) {}
    toastHub("⏳ " + W.map(tabName).join(", ") + " : des données (résultats, positionnements…) n'ont pas encore été envoyées. Allume la tablette avec le Wi-Fi et ouvre l'appli."); } catch (e) {} }, 5 * 60000);
  function tablets() {
    var V = stLd(KTB), me = devInfo().id, hide = jget("eps.tabs.hide", {}), L = Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.at && !hide[x.id]; }).sort(function (a, b) { return b.at - a.at; });
    var vmax = Math.max.apply(null, [+VER || 0].concat(L.map(function (x) { return +x.ver || 0; })));
    var row = function (x) {
      var old = Date.now() - x.at > 5 * 60000, st = (x.pend > 0 ? '<b style="color:#B4232B">⏳ ' + x.pend + " donnée(s) pas encore envoyée(s)</b> · " : "") + (x.err ? "⚠ partage : " + esc(x.err) : x.ok ? "✓ synchronisée " + ago(x.ok) : "○ pas encore synchronisée");
      var maj = x.ver && +x.ver < vmax ? '<b style="color:#B4232B">⚠ ancienne version (v' + esc(x.ver) + ") : touche ⬇</b>" : x.ver ? "version à jour (v" + esc(x.ver) + ")" : "";
      return '<div style="display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid #E6E1D6;' + (old ? "opacity:.6" : "") + '"><div style="font-size:26px">' + (x.mode === "enseignant" ? "🧑‍🏫" : x.mode === "coach" ? "🧢" : "📱") + '</div><div style="flex:1;text-align:left">' +
        "<b>" + esc(x.nom || (NAPP[x.app] || x.app) + (x.eq ? " · " + x.eq : "")) + "</b>" + (x.id === me ? ' <small style="color:#6B3FA0">(cette tablette)</small>' : "") +
        '<div class="m" style="margin:2px 0">' + esc((NAPP[x.app] || x.app) + " · " + x.mode + (x.cls ? " · " + x.cls : "") + (x.eq ? " · équipe " + x.eq : "")) + "</div>" +
        '<div class="m" style="margin:0">' + (old ? "⏸ plus de signe de vie depuis " + ago(x.at).replace("il y a ", "") : "🟢 active " + ago(x.at)) + " · " + st + (maj ? " · " + maj : "") + "</div></div>" +
        (x.id !== me ? '<button class="epsd-b2" data-majt="' + esc(x.id) + '" title="Mettre à jour cette tablette">⬇</button>' : "") + (x.id !== me && x.mode !== "enseignant" ? '<button class="epsd-b2" data-dm="' + esc(x.id) + '" title="Message à cette tablette">🎯</button><button class="epsd-b2" data-asg="' + esc(x.id) + '" title="Transférer vers une autre tablette (batterie vide…)">🔁</button>' : "") +
        '<button class="epsd-b2" data-hide="' + esc(x.id) + '" title="Retirer de la liste">✕</button></div>';
    };
    var act = L.filter(function (x) { return Date.now() - x.at < 15 * 60000; }), anc = L.filter(function (x) { return Date.now() - x.at >= 15 * 60000; });
    var o = overlay('<h2 style="margin:0 0 4px">📱 Tablettes connectées</h2><p class="m">Chaque tablette se signale toutes les minutes quand elle est allumée (partage entre tablettes réglé). Une tablette « ancienne version » : touche ⬇ sur sa ligne, ou ⬇ Mettre à jour toutes les tablettes.</p>' +
      '<div style="display:flex;gap:8px;align-items:center;margin:8px 0"><label class="m" style="margin:0">Nom de cette tablette</label><input data-nom value="' + esc(devInfo().nom || "") + '" placeholder="Ex. : Tablette 3" style="flex:1;min-height:40px;border:1.5px solid #E6E1D6;border-radius:10px;padding:0 10px;font:inherit"><button class="epsd-b2" data-sv>Enregistrer</button></div>' +
      (shCfg() ? "" : '<p style="background:#fff4dc;border-radius:10px;padding:8px">⚠ Partage entre tablettes non réglé sur cette tablette : rien ne peut s\'afficher.</p>') +
      "<h3 style=\"margin:10px 0 0\">Actives (" + act.length + ")</h3>" + (act.map(row).join("") || '<p class="m">Aucune tablette active depuis 15 min.</p>') +
      (anc.length ? '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">Plus anciennes (' + anc.length + ")</summary>" + anc.map(row).join("") + "</details>" : "") +
      '<div class="epsd-act"><button data-maj>⬇ Mettre à jour toutes les tablettes</button><button data-r>⟳ Actualiser</button><button data-x>Fermer</button></div>');
    o.querySelector("[data-maj]").onclick = function () { o.remove(); majOpen(); };
    o.querySelectorAll("[data-majt]").forEach(function (b) { b.onclick = function () { var x = L.filter(function (t) { return t.id === b.dataset.majt; })[0]; if (x) { o.remove(); majOpen([x.id], tabName(x)); } }; });
    o.querySelector("[data-sv]").onclick = function () { var d = devInfo(); d.nom = o.querySelector("[data-nom]").value.trim(); try { localStorage.setItem("eps.dev.v1", JSON.stringify(d)); } catch (e) {} tbLast.s = ""; beat(); o.remove(); tablets(); };
    o.querySelector("[data-r]").onclick = function () { var k = KTB; EPSD.syncOne(k).then(function () { o.remove(); tablets(); }); };
    o.querySelectorAll("[data-dm]").forEach(function (b) { b.onclick = function () { var x = V.items["tb|" + b.dataset.dm] || L.filter(function (t) { return t.id === b.dataset.dm; })[0]; if (x) { o.remove(); dmOpen(x); } }; });
    o.querySelectorAll("[data-asg]").forEach(function (b) { b.onclick = function () { var x = L.filter(function (t) { return t.id === b.dataset.asg; })[0]; if (x) { o.remove(); asgOpen(x); } }; });
    o.querySelectorAll("[data-hide]").forEach(function (b) { b.onclick = function () { var h = jget("eps.tabs.hide", {}); h[b.dataset.hide] = 1; try { localStorage.setItem("eps.tabs.hide", JSON.stringify(h)); } catch (e) {} o.remove(); tablets(); }; });
    var bx = o.querySelector(".epsd-box"); if (bx) { bx.style.maxWidth = "720px"; bx.style.width = "96vw"; }
    return o;
  }
  function sigPresets() { try { if (window.EPSP) return EPSP.p({ id: "signaux", sec: "Signal général", label: "Messages prêts à envoyer à toutes les tablettes", type: "list", def: ["📣 Rassemblement auprès de l'enseignant", "⏱ Rotation dans 1 minute", "🔄 Rotation : changez de terrain", "🤫 Silence : écoutez la consigne", "💧 Pause eau", "🧰 Rangement du matériel", "🏁 Fin de la leçon"] }); } catch (e) {} return ["📣 Rassemblement auprès de l'enseignant", "⏱ Rotation dans 1 minute", "🧰 Rangement du matériel"]; }
  /* 07/12/2026 (demande de l'enseignant : « envoyer des messages par terrain ou à tout le monde ») : ter = numéro du terrain visé (0 = toutes les tablettes) ;
     la tablette compare avec epsTabInfo().lieu (« Terrain n »). Les terrains proposés viennent du dernier plan dessiné (EPSD.courts → window.EPS_CT_N). */
  function sigTer() { try { var o = typeof window.epsTabInfo === "function" ? window.epsTabInfo() || {} : {}, m = /terrain\s*(\d+)/i.exec(String(o.lieu || "")); return m ? +m[1] : 0; } catch (e) { return 0; } }
  function sigSend(txt, min, tout, ter, el, cls) {
    var d = devInfo(), it = { id: "cur", txt: String(txt || "").trim(), at: Date.now(), until: Date.now() + (min || 2) * 60000, from: d.id, app: tout ? "*" : appDir(), ter: +ter || 0 };
    if (el) { it.el = String(el); it.cls = String(cls || ""); } /* 07/12/2026 : message à un seul élève */
    if (!it.txt) return; stPutRaw(KSG, it); EPSD.syncOne(KSG);
  }
  /* 📲 demande d'auto-positionnement sur les tablettes de la leçon (eps-eval.js apOpen) : même signal « cur » (relevé toutes les 8 s),
     marqué ap:1 avec l'appli d'évaluation (aapp) et la classe ; la tablette affiche « tu » (un seul élève, epsTabInfo().who)
     ou « vous », et un bouton qui ouvre la grille (M.modeEleve). Messages réglables (Pilotage de leçon). */
  function apMsgs() { var d = { tu: "🎯 L'enseignant veut que tu t'auto-positionnes", vous: "🎯 L'enseignant veut que vous vous auto-positionniez" };
    try { if (window.EPSP) { d.tu = String(EPSP.p({ id: "ap_msg_tu", sec: "Pilotage de leçon", label: "Demande d'auto-positionnement : tablette d'un seul élève", type: "text", def: d.tu }) || d.tu);
      d.vous = String(EPSP.p({ id: "ap_msg_vous", sec: "Pilotage de leçon", label: "Demande d'auto-positionnement : tablette de groupe ou toute la classe", type: "text", def: d.vous }) || d.vous); } } catch (e) {} return d; }
  function apSignal(cls, app) { var d = devInfo(); stPutRaw(KSG, { id: "cur", txt: apMsgs().vous, at: Date.now(), until: Date.now() + 15 * 60000, from: d.id, app: appDir(), ap: 1, aapp: String(app || ""), cls: String(cls || "") }); return EPSD.syncOne(KSG); }
  function apOuvrir(c, cls) { var X = null; try { X = window.EPSE && EPSE.apAdapt && EPSE.apAdapt(c.aapp); } catch (e) {}
    if (!X) { ["evvol", "evdan"].forEach(function (g) { try { if (typeof window[g] === "function") window[g](); } catch (e) {} }); try { X = window.EPSE && EPSE.apAdapt && EPSE.apAdapt(c.aapp); } catch (e) {} }
    if (!X || !X.tablette) { toastHub("Ouvre l'appli de l'activité pour t'auto-positionner."); return; }
    var go = function () { X.tablette(cls || c.cls); };
    /* tablette pas encore à jour (ouverture faite à l'instant par l'enseignant) : relever les réglages d'évaluation avant d'ouvrir */
    var n = 0, essai = function () { if (!X.sync || !X.ouvert || X.ouvert() || n >= 5) return go(); if (!n) toastHub("Un instant…"); n++; X.sync().then(function () { setTimeout(essai, n > 1 ? 2500 : 0); }, function () { setTimeout(essai, 2500); }); };
    essai(); }
  /* 🧹 « Rangement du matériel » → la fin de la leçon est proposée (07/12/2026, maquette validée) :
     Ranger puis finir (message + qui range quoi envoyé ; « Finir la leçon » apparaît dans la barre), Ranger seulement, Finir tout de suite. */
  function finProp(t, all) { var cls = "", LC = window.EPSLC, st = null; try { var cc = window.epsCurrentClass ? window.epsCurrentClass() : null; cls = cc ? (typeof cc === "string" ? cc : cc.nom || "") : ""; if (!cls && LC && LC.rg && LC.rg.on) { var ON = LC.rg.on(); if (ON.length === 1) cls = ON[0]; } } catch (e) {}
    try { st = cls && LC && LC.ctl && LC.ctl.state ? LC.ctl.state(cls) : null; } catch (e) {} if (!cls || !st || !st.on) return false;
    var R = LC.rg ? LC.rg.rows(cls) : null, B = "min-height:52px;padding:0 16px;border:1px solid #C4C8CF;background:#fff;color:#14171C;font:700 16px system-ui,sans-serif;border-radius:3px;text-align:left";
    var tab = R && R.rows.length ? '<table style="width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:15px"><tr><th style="text-align:left;padding:8px;background:#F2F3F5;border-bottom:1px solid #D3D6DB">Matériel</th><th style="text-align:left;padding:8px;background:#F2F3F5;border-bottom:1px solid #D3D6DB">Qui range' + (R.sent ? "" : " (proposé)") + "</th></tr>" +
      R.rows.map(function (r) { return '<tr><td style="padding:8px;border-bottom:1px solid #E3E5E8;font-weight:700">' + esc(r.item) + '</td><td style="padding:8px;border-bottom:1px solid #E3E5E8">' + (r.grp.length ? r.grp.map(function (g) { return "<b>" + esc(g.nom) + "</b>" + (g.noms.length ? " · " + esc(g.noms.slice(0, 4).join(", ")) + (g.noms.length > 4 ? "…" : "") : "") + (g.ok ? " ✓" : ""); }).join("<br>") : "—") + "</td></tr>"; }).join("") + "</table>" : '<p class="m">Pas de groupes du jour : le message part sans répartition du matériel.</p>';
    var o = overlay('<h2 style="margin:0 0 4px">🧹 Rangement du matériel</h2><p class="m">La leçon se termine bientôt. Que veux-tu faire ?</p>' + tab +
      '<div style="display:grid;gap:8px"><button data-f="rf" style="' + B + ';background:#14171C;color:#fff;border-color:#14171C">🧹 Ranger puis finir la leçon<br><small style="font-weight:500;opacity:.8">Le message et le rangement partent sur les tablettes ; « Finir la leçon » apparaît dans la barre.</small></button>' +
      '<button data-f="r" style="' + B + '">🧹 Ranger seulement</button><button data-f="f" style="' + B + ';color:#B3261E">🏁 Finir la leçon tout de suite</button></div><div class="epsd-act"><button data-x>Annuler</button></div>');
    o.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { var f = b.dataset.f; o.remove();
      if (f !== "f") { sigSend(t, 2, all, 0); try { if (LC.rg) LC.rg.send(cls); } catch (e) {} try { (window.toast || function () {})("🧹 Rangement envoyé aux tablettes"); } catch (e) {} }
      if (f === "rf") { try { localStorage.setItem("eps.finapres", JSON.stringify({ cls: cls, at: Date.now() })); } catch (e) {} }
      if (f === "f") finNow(cls); }; });
    return true; }
  function finNow(cls) { try { localStorage.removeItem("eps.finapres"); } catch (e) {} var x = document.createElement("button"); x.type = "button"; x.setAttribute("data-eps-lstop", cls); x.style.display = "none"; document.body.appendChild(x); x.click(); setTimeout(function () { x.remove(); }, 50); }
  EPSD.finNow = finNow; EPSD.finProp = finProp;
  function signal() {
    try { if (!(+window.EPS_CT_N > 1)) { var TS = {}; document.querySelectorAll("[data-plan] [data-ter],[data-vdrop^='t:']").forEach(function (x) { var n = +(x.getAttribute("data-ter") || String(x.getAttribute("data-vdrop")).split(":")[1]); if (n > 0) TS[n] = 1; }); var K = Object.keys(TS).map(Number); if (K.length > 1) window.EPS_CT_N = Math.max.apply(null, K); } } catch (e) {}
    var P = sigPresets(), cur = stLd(KSG).items.cur, on = cur && cur.until > Date.now();
    /* 07/12/2026 (maquette « Suivi bouton Appeler · Message ») : avec la barre unique, menu en rubriques — À qui · Faire venir (Rassemblement, Regardez-moi)
       · Messages rapides (les messages prêts, + Écrire) · Montrer sur les tablettes (situation, planche tactique). Mêmes boutons, mêmes envois. */
    if (document.documentElement.classList.contains("eps-1bar")) {
      var NT = +window.EPS_CT_N > 1 ? Math.min(20, +window.EPS_CT_N) : 0, iR = -1; P.forEach(function (t, i) { if (iR < 0 && /rassembl/i.test(t)) iR = i; });
      var H6 = function (t) { return '<div class="sdd-h">' + t + "</div>"; }, lkOn = EPSD.lookOn && EPSD.lookOn(), CLS = "";
      try { var cc = window.epsCurrentClass && window.epsCurrentClass(); CLS = cc && typeof cc === "object" ? cc.nom || "" : cc || ""; } catch (e) {}
      /* les messages de la leçon en cours (« Il vous reste 5 minutes », « Changement de situation »…) s'ajoutent aux messages rapides : un seul endroit pour écrire aux élèves */
      try { var LMs = window.EPSLC && EPSLC.ctl && CLS ? EPSLC.ctl.state(CLS) : null; if (LMs && LMs.on && Array.isArray(LMs.msgs)) { P = P.slice(); LMs.msgs.forEach(function (t) { t = String(t || "").trim(); if (t && P.indexOf(t) < 0) P.push(t); }); } } catch (e) {}
      var canSit = !!(window.EPSLC && EPSLC.ctl && EPSLC.ctl.sitSend), canPl = !!(EPSD.planche && /^(volley|badminton|basket|ultimate)$/.test(appDir()));
      var html = '<div class="sdd">' + (NT ? H6("À qui") + '<div class="sdd-seg" data-ter>' + ["Tous"].concat(Array.apply(null, { length: NT }).map(function (x, i) { return "T" + (i + 1); })).map(function (t, i) { return '<button type="button" data-tv="' + i + '" class="' + (i ? "" : "on") + '">' + t + "</button>"; }).join("") + "</div>" : "") +
        (on ? '<div class="sdd-cur">En cours : <b>' + esc(cur.txt) + '</b><button type="button" data-stop>Arrêter</button></div>' : "") +
        H6("Faire venir") + '<div class="sdd-big">' + (iR >= 0 ? '<button type="button" class="r" data-p="' + iR + '"><b>Rassemblement</b><small>' + esc(P[iR].replace(/^[^A-Za-zÀ-ÿ]+/, "").replace(/^rassemblement\s*/i, "") || "temps de consigne") + "</small></button>" : "") + (EPSD.look ? '<button type="button" class="l" data-look><b>' + (lkOn ? "Libérer les tablettes" : "Regardez-moi") + "</b><small>" + (lkOn ? "fin de « Regardez-moi »" : "écrans bloqués, je montre quelque chose") + "</small></button>" : "") + "</div>" +
        H6("Messages rapides") + '<div class="sdd-ch">' + P.map(function (t, i) { return i === iR ? "" : '<button type="button" data-p="' + i + '">' + esc(t) + "</button>"; }).join("") + '<button type="button" data-wr>+ Écrire</button></div>' +
        '<div class="sdd-w" data-wbox hidden><input data-t placeholder="Ton message…"><button type="button" data-s>Envoyer</button></div>' +
        (canSit || canPl ? H6("Montrer sur les tablettes") + '<div class="sdd-ch">' + (canSit ? '<button type="button" data-msit>Schéma de la situation</button>' : "") + (canPl ? '<button type="button" data-mpl>Planche tactique</button>' : "") + "</div>" : "") +
        '<div class="sdd-f"><label><input type="checkbox" data-all> sur toutes les applis</label><button type="button" data-x>Fermer</button></div></div>';
      if (!document.getElementById("eps-sdd-css")) { var sc = document.createElement("style"); sc.id = "eps-sdd-css"; sc.textContent = ".eps-sigdd .epsd-box:has(.sdd){width:600px}.sdd{font-family:system-ui,sans-serif;color:#14171C;padding:6px 16px 12px}.sdd-h{font:700 13px system-ui;letter-spacing:.07em;text-transform:uppercase;color:#5A6270;margin:14px 0 8px}.sdd-h:first-child{margin-top:2px}" +
        ".sdd-seg{display:flex;border:1px solid #C9CDD3}.sdd-seg button{flex:1;min-height:46px;border:0;border-left:1px solid #C9CDD3;background:#fff;font:700 16px system-ui;color:#14171C;border-radius:0;cursor:pointer}.sdd-seg button:first-child{border-left:0}.sdd-seg button.on{background:#232830;color:#fff}" +
        ".sdd-big{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sdd-big button{min-height:70px;border:0;border-radius:0;text-align:left;padding:8px 16px;color:#fff;cursor:pointer}.sdd-big button.r{background:#6A3FA0}.sdd-big button.l{background:#232830}.sdd-big b{display:block;font:800 19px system-ui}.sdd-big small{font:500 14px system-ui;opacity:.95;color:inherit!important}.eps-sigdd .epsd-box{color-scheme:light}" +
        ".sdd-ch{display:flex;flex-wrap:wrap;gap:6px}.sdd-ch button{min-height:44px;padding:0 14px;border:1px solid #C9CDD3;background:#fff;font:600 16px system-ui;color:#14171C;border-radius:0;cursor:pointer}.sdd-w{display:flex;gap:6px;margin-top:8px}.sdd-w[hidden]{display:none}.sdd-w input{flex:1;min-height:44px;border:1px solid #C9CDD3;border-radius:0;padding:0 10px;font:inherit}.sdd-w button{min-height:44px;padding:0 16px;border:0;background:#6A3FA0;color:#fff;font:700 15px system-ui;border-radius:0}" +
        ".sdd-cur{display:flex;gap:10px;align-items:center;background:#FFF4E6;border:1px solid #EC8C2A;padding:8px 10px;margin-top:10px}.sdd-cur b{flex:1}.sdd-cur button{min-height:36px;border:1px solid #14171C;background:#fff;border-radius:0;font-weight:700}" +
        ".sdd-f{display:flex;justify-content:space-between;align-items:center;margin-top:14px;padding-top:10px;border-top:1px solid #E3E5E8;color:#5A6270;font-size:14px}.sdd-f label{display:flex;gap:6px;align-items:center}.sdd-f button{min-height:38px;padding:0 14px;border:1px solid #C9CDD3;background:#fff;border-radius:0;font-weight:700}"; document.head.appendChild(sc); }
      var o = overlay(html);
      o.querySelector("[data-wr]").onclick = function () { var w = o.querySelector("[data-wbox]"); w.hidden = !w.hidden; if (!w.hidden) try { w.querySelector("input").focus(); } catch (e) {} };
      var ms = o.querySelector("[data-msit]"); if (ms) ms.onclick = function () { o.remove(); try { EPSLC.ctl.sitSend(CLS); } catch (e) {} };
      var mp = o.querySelector("[data-mpl]"); if (mp) mp.onclick = function () { o.remove(); try { EPSD.planche({}); } catch (e) {} };
    } else
    var o = overlay('<h2 style="margin:0 0 4px">📣 Signal à toutes les tablettes</h2><p class="m">Le message s\'affiche en plein écran, avec un son, sur les tablettes ' + (NAPP[appDir()] ? "de " + esc(NAPP[appDir()]) : "") + " (8 à 20 s selon la connexion).</p>" +
      (+window.EPS_CT_N > 1 ? '<div class="m" style="font-weight:800;margin:6px 0 4px">À qui</div><div data-ter style="display:flex;flex-wrap:wrap;border-left:1px solid #C4C8CF;margin:0 0 8px">' + ["Tous"].concat(Array.apply(null, { length: Math.min(20, +window.EPS_CT_N) }).map(function (x, i) { return "Terrain " + (i + 1); })).map(function (t, i) { return '<button type="button" data-tv="' + i + '" aria-pressed="' + (!i) + '" style="min-height:44px;padding:0 14px;border:1px solid #C4C8CF;border-left-width:0;border-radius:0;font:700 14px system-ui,sans-serif;' + (i ? "background:#fff;color:#14171C" : "background:#14171C;color:#fff") + '">' + t + "</button>"; }).join("") + "</div>" : "") + (on ? '<p style="background:#fff4dc;border-radius:10px;padding:8px">En cours : <b>' + esc(cur.txt) + '</b> <button class="epsd-b2" data-stop>■ Arrêter</button></p>' : "") +
      '<div data-sgl style="display:grid;gap:8px;margin:10px 0">' + (EPSD.look ? '<button class="epsd-b2" style="min-height:52px;font-size:17px;text-align:left;padding:0 14px" data-look>' + (EPSD.lookOn && EPSD.lookOn() ? "👀 Libérer les tablettes (fin de « Regardez-moi »)" : "👀 Regardez-moi : écrans bloqués, je montre") + "</button>" : "") + P.map(function (t, i) { return '<button class="epsd-b2" style="min-height:52px;font-size:17px;text-align:left;padding:0 14px" data-p="' + i + '">' + esc(t) + "</button>"; }).join("") + "</div>" +
      '<div style="display:flex;gap:8px"><input data-t placeholder="Autre message…" style="flex:1;min-height:44px;border:1.5px solid #E6E1D6;border-radius:10px;padding:0 10px;font:inherit"><button class="epsd-b2" data-s>Envoyer</button></div>' +
      '<label class="m" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" data-all> sur toutes les applis (pas seulement celle-ci)</label>' +
      '<p class="m">Les messages prêts se modifient dans ⚙ Réglages › Paramètres (Signal général).</p><div class="epsd-act"><button data-x>Fermer</button></div>');
    var TER = 0; o.querySelectorAll("[data-tv]").forEach(function (b) { b.onclick = function () { TER = +b.dataset.tv; o.querySelectorAll("[data-tv]").forEach(function (x) { var on = x === b; x.setAttribute("aria-pressed", on); if (x.closest(".sdd-seg")) { x.classList.toggle("on", on); return; } x.style.background = on ? "#14171C" : "#fff"; x.style.color = on ? "#fff" : "#14171C"; }); }; });
    var go = function (t) { if (!TER && /rang/i.test(t) && finProp(t, o.querySelector("[data-all]").checked)) { o.remove(); return; } sigSend(t, 2, o.querySelector("[data-all]").checked, TER); o.remove(); try { (window.toast || function (m) { alert(m); })("Signal envoyé" + (TER ? " au terrain " + TER : "") + " : " + t); } catch (e) {} };
    o.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { go(P[+b.dataset.p]); }; });
    /* 07/12/2026 (maquette validée) : avec la barre unique, la fenêtre se déplie sous « Appeler · Message » (menu carré, pas de fenêtre au milieu) */
    if (document.documentElement.classList.contains("eps-1bar")) o.classList.add("eps-sigdd");
    var lk = o.querySelector("[data-look]"); if (lk) lk.onclick = function () { var on = EPSD.lookOn && EPSD.lookOn(); try { EPSD.look(!on); } catch (e) {} o.remove(); try { (window.toast || function () {})(on ? "Tablettes libérées" : "👀 Les tablettes affichent « Regardez-moi »"); } catch (e) {} };
    o.querySelector("[data-s]").onclick = function () { var t = o.querySelector("[data-t]").value.trim(); if (t) go(t); };
    var st = o.querySelector("[data-stop]"); if (st) st.onclick = function () { var c = stLd(KSG).items.cur; if (c) { c.until = Date.now(); stPutRaw(KSG, c); EPSD.syncOne(KSG); } o.remove(); };
    return o;
  }
  /* ✉ Écrire à un seul élève depuis le Suivi (07/12/2026, demande de l'enseignant : « généralise le message à un seul élève ») :
     EPSD.msgEleve(nom, classe) → petite fenêtre carrée (messages prêts réglables + texte libre). Tout élément [data-eps-msg="Nom|classe"]
     l'ouvre d'un appui en mode enseignant. La fiche élève a aussi son bouton. */
  function msgElPresets() { var D = ["Bravo, continue comme ça !", "Viens me voir", "Relis la consigne", "Aide ton groupe", "Change de rôle", "Pense à ton critère de réussite"]; try { if (window.EPSP) { var L = EPSP.p({ id: "messages_eleve", sec: "Signal général", label: "Messages prêts pour un seul élève (un par ligne)", type: "list", def: D }); if (Array.isArray(L) && L.length) return L; } } catch (e) {} return D; }
  function msgEleve(nom, cls) { nom = String(nom || "").trim(); if (!nom) return; if (!cls) { try { var cc = window.epsCurrentClass && window.epsCurrentClass(); cls = (cc && cc.nom) || ""; } catch (e) {} }
    var old = document.getElementById("eps-msgel"); if (old) old.remove(); var P = msgElPresets(), o = document.createElement("div"); o.id = "eps-msgel";
    o.style.cssText = "position:fixed;inset:0;z-index:2147483620;background:rgba(20,23,28,.6);display:flex;align-items:flex-start;justify-content:center;padding:70px 14px 14px;overflow:auto;font-family:system-ui,sans-serif";
    o.innerHTML = '<div style="background:#fff;max-width:560px;width:100%;border:1px solid #14171C"><div style="background:#5B2F94;color:#fff;padding:12px 16px;font:800 14px system-ui;letter-spacing:.05em;text-transform:uppercase;display:flex;justify-content:space-between;align-items:center"><span>Message pour ' + esc(nom) + '</span><button type="button" data-c aria-label="Fermer" style="background:none;border:0;color:#fff;font-size:22px;min-width:44px;min-height:36px">✕</button></div>' +
      P.map(function (t, i) { return '<button type="button" data-i="' + i + '" style="display:block;width:100%;text-align:left;min-height:52px;padding:0 16px;border:0;border-bottom:1px solid #E3E5E8;background:#fff;font:700 17px system-ui;color:#14171C;border-radius:0">' + esc(t) + "</button>"; }).join("") +
      '<div style="display:flex;border-bottom:1px solid #E3E5E8"><input data-t maxlength="160" placeholder="Écrire un autre message…" style="flex:1;min-width:0;min-height:52px;border:0;padding:0 16px;font:16px system-ui;border-radius:0;-webkit-user-select:text;user-select:text"><button type="button" data-s style="min-height:52px;padding:0 18px;border:0;border-left:1px solid #E3E5E8;background:#232830;color:#fff;font:800 16px system-ui;border-radius:0">Envoyer</button></div>' +
      '<p style="margin:0;padding:10px 16px;color:#5A6270;font-size:13.5px">Le message s\'affiche en grand sur la tablette de ' + esc(nom.split(" ")[0]) + " (celle de son groupe ou de son terrain).</p></div>";
    var go = function (t) { t = String(t || "").trim(); if (!t) return; sigSend(t, 3, false, 0, nom, cls); o.remove(); try { (window.toast || toastHub)("Message envoyé à " + nom.split(" ")[0] + " : " + t); } catch (e) {} };
    o.addEventListener("click", function (e) { if (e.target === o || e.target.closest("[data-c]")) { o.remove(); return; } var b = e.target.closest("[data-i]"); if (b) go(P[+b.dataset.i]); else if (e.target.closest("[data-s]")) go(o.querySelector("[data-t]").value); });
    o.querySelector("[data-t]").addEventListener("keydown", function (e) { if (e.key === "Enter") go(this.value); });
    document.body.appendChild(o); return o; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest("[data-eps-msg]") : null; if (!b) return; var tc = false; try { tc = isTeacher() || document.documentElement.classList.contains("eps-teach") || document.documentElement.classList.contains("epst-on"); } catch (x) {} if (!tc) return;
    e.preventDefault(); e.stopPropagation(); var p = String(b.getAttribute("data-eps-msg")).split("|"); msgEleve(p[0], p[1] || ""); }, true);
  function bip(k) { if (window.EPSSON) { EPSSON(k || "message"); return; } try { var A = window.AudioContext || window.webkitAudioContext, a = new A(); [0, .28, .56].forEach(function (t) { var g = a.createGain(), os = a.createOscillator(); os.frequency.value = 880; os.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.4, a.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t + .22); os.start(a.currentTime + t); os.stop(a.currentTime + t + .24); }); } catch (e) {} }
  function sigCheck() {
    var c = stLd(KSG).items.cur, seen = +(localStorage.getItem("eps.sig.seen") || 0), el = document.getElementById("eps-sig");
    var show = c && c.at > seen && c.until > Date.now() && c.from !== devInfo().id && (c.app === "*" || c.app === appDir()), W = null, txt = c && c.txt;
    if (show && c.ter && !document.documentElement.classList.contains("eps-teach") && sigTer() !== +c.ter) show = false;
    /* ✉ message à un seul élève (07/12/2026) : affiché sur la tablette qui porte cet élève (epsTabInfo().who) ; une tablette qui ne sait pas
       qui la tient (tablette partagée) l'affiche si c'est la bonne classe. Jamais sur la tablette de l'enseignant. */
    var pour = ""; if (show && c.el) { if (document.documentElement.classList.contains("eps-teach")) show = false; else { var W1 = { cls: "", who: [] }; try { W1 = callWho(); } catch (e) {}
      if (c.cls && W1.cls && cmp(W1.cls) !== cmp(c.cls)) show = false; else { var nk2 = function (x) { return norm(x).split(" ").filter(Boolean).sort().join(" "); }; if ((W1.who || []).length && !W1.who.some(function (n) { return nk2(n) === nk2(c.el); })) show = false; } pour = String(c.el).split(" ")[0]; } }
    /* demande d'auto-positionnement : tablettes élèves seulement, de la classe visée (classe inconnue de la tablette → affiché) */
    if (show && c.ap) { if (document.documentElement.classList.contains("eps-teach")) show = false;
      else { try { W = callWho(); } catch (e) { W = { cls: "", who: [] }; } if (c.cls && W.cls && cmp(W.cls) !== cmp(c.cls)) show = false; var AM = apMsgs(); txt = (W.who || []).length === 1 ? AM.tu : AM.vous; } }
    if (!show) { if (el && (!c || c.until <= Date.now() || c.at <= seen)) el.remove(); return; }
    if (el && +el.dataset.at === c.at) return; if (el) el.remove();
    el = document.createElement("div"); el.id = "eps-sig"; el.dataset.at = c.at;
    el.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:#5B2F94;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding:24px;text-align:center;font-family:system-ui,sans-serif"; /* 07/12/2026 : écran de la maquette validée (violet plein, angles droits) */
    var BS = "min-height:64px;padding:0 34px;border-radius:0;border:2px solid #fff;background:#fff;color:#3B1F66;font:900 22px system-ui,sans-serif";
    el.innerHTML = '<div style="font-size:clamp(2rem,7vw,5rem);font-weight:900;line-height:1.15;max-width:1000px">' + esc(txt) + '</div><div style="color:#E4D9F5;font-size:18px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;order:-1">Message de ton enseignant' + (pour ? " pour " + esc(pour) : "") + " · " + new Date(c.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + "</div>" +
      (c.ap ? '<div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center"><button data-ap style="' + BS + '">🎯 M\'auto-positionner</button><button data-ok style="' + BS + ';background:none;color:#D5D8DE;border:2px solid #3A3F47">Plus tard</button></div>' : '<button data-ok style="' + BS + '">✓ J\'ai compris</button>');
    var vu = function () { try { localStorage.setItem("eps.sig.seen", String(c.at)); } catch (e) {} el.remove(); };
    el.querySelector("[data-ok]").onclick = vu;
    if (c.ap) el.querySelector("[data-ap]").onclick = function () { vu(); apOuvrir(c, W && W.cls); };
    document.body.appendChild(el); bip("message");
    setTimeout(function () { var x = document.getElementById("eps-sig"); if (x && +x.dataset.at === c.at) x.remove(); }, Math.max(5000, c.until - Date.now()));
  }
  /* ⚡ signaux (📣 messages, planche, appels, sondage…) : toutes les 2,5 s avec un script à jour, sinon toutes les 8 s */
  var sgLast = 0; setInterval(function () { var now = Date.now(); if (now - sgLast < fastMs(2500, 8000)) return; if (shCfg() && document.visibilityState !== "hidden" && !window.EPS_SIM && (!HUB || !isTeacher())) { sgLast = now; EPSD.syncOne(KSG).then(sigCheck, sigCheck); } }, 1000);
  /* 🔇 Couper le son des tablettes à distance (29/11/2026, demande de l'enseignant) : élément « mute » du magasin des signaux {on, at, from}
     (relevé du signal) ; window.EPSMUTED() → vrai sur les tablettes élèves tant qu'il est posé : EPSSON (eps-lists.js) ne joue plus rien, vibre seulement. */
  function muteCur() { var c = stLd(KSG).items.mute; return !!(c && !c.del && c.on); }
  function muteSet(on) { stPutRaw(KSG, { id: "mute", on: on ? 1 : 0, at: Date.now(), from: devInfo().id }); try { EPSD.syncOne(KSG); } catch (e) {} }
  window.EPSMUTED = function () { if (!muteCur()) return false; try { if (isTeacher() || hubTeach() || document.documentElement.classList.contains("eps-teach")) return false; } catch (e) {} return true; };
  /* 📲 Préparer les tablettes (29/11/2026, demande de l'enseignant) : l'enseignant envoie l'activité et la classe ; chaque tablette élève
     (accueil ou autre appli) ouvre l'activité puis choisit d'elle-même la classe sur « Choisis ta classe ». Élément « prep » du magasin
     des signaux {app, cls, at, until (+20 min), from} ; appliqué une fois par tablette (eps.prep.seen). */
  var PREP_APPS = { escalade: "Escalade", relais: "Relais Vitesse", volley: "Volley-ball", badminton: "Badminton", danse: "Danse", acrosport: "Acrosport", crosstraining: "Cross-training", basket: "Basket-ball", biathlon: "Biathlon", natation: "Natation", tennistable: "Tennis de table", handball: "Handball", ultimate: "Ultimate", step: "Step", ccf: "CCF", tournoi: "Tournoi" };
  function prepOpen() {
    var cur = appDir(), cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
    var CL = []; try { CL = EPSL.items().map(function (x) { return x.nom; }).filter(function (n) { return !/fictive/i.test(n); }); } catch (e) {}
    var o = overlay('<h2 style="margin:0 0 6px">📲 Préparer les tablettes</h2><p class="m">Les tablettes élèves allumées (accueil ou une appli) ouvrent l\'activité et la classe choisies, en 8 à 20 s.</p>' +
      '<label class="m">Activité</label><select data-a style="width:100%;min-height:44px;margin:4px 0 10px">' + Object.keys(PREP_APPS).map(function (k) { return '<option value="' + k + '"' + (k === cur ? " selected" : "") + ">" + esc(PREP_APPS[k]) + "</option>"; }).join("") + "</select>" +
      '<label class="m">Classe</label><select data-c style="width:100%;min-height:44px;margin:4px 0 10px"><option value="">— (les élèves choisissent)</option>' + CL.map(function (n) { return '<option' + (cc && cc.nom === n ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select>" +
      '<div class="epsd-act"><button data-go style="background:#14171C;color:#fff">📲 Envoyer</button><button data-x>Fermer</button></div>');
    o.querySelector("[data-go]").onclick = function () { var a = o.querySelector("[data-a]").value, c = o.querySelector("[data-c]").value; stPutRaw(KSG, { id: "prep", app: a, cls: c, at: Date.now(), until: Date.now() + 20 * 60000, from: devInfo().id }); try { EPSD.syncOne(KSG); } catch (e) {} o.remove(); toastHub("📲 Envoyé : " + PREP_APPS[a] + (c ? " · " + c : "")); };
  }
  /* 📲 envoi direct depuis une appli (13/12/2026, CCF : « Envoyer le CCF sur les tablettes ») : même signal que « Préparer les tablettes » */
  function prepSend(a, c) { if (!PREP_APPS[a]) return false; stPutRaw(KSG, { id: "prep", app: a, cls: c || "", at: Date.now(), until: Date.now() + 20 * 60000, from: devInfo().id }); try { EPSD.syncOne(KSG); } catch (e) {} return true; }
  function prepCheck() {
    var c = stLd(KSG).items.prep; if (!c || c.del || !c.at || c.until <= Date.now() || c.from === devInfo().id || window.EPS_VUE_ELEVE || window.top !== window) return;
    if (isTeacher() || hubTeach()) return; if (localStorage.getItem("eps.prep.seen") === String(c.at)) return; if (!PREP_APPS[c.app]) return;
    if (appDir() !== c.app) { try { localStorage.setItem("eps.prep.go", String(c.at)); } catch (e) {} location.href = BASE + c.app + "/"; return; }
    if (!c.cls) { try { localStorage.setItem("eps.prep.seen", String(c.at)); } catch (e) {} return; }
    var G = GATE; if (!G || !G.classes) return; var L = []; try { L = G.classes() || []; } catch (e) {} var d = L.filter(function (x) { return cmp(x.nom) === cmp(c.cls); })[0];
    /* 14/12/2026 (CCF : « je ne vois pas le CCF que j'ai lancé sur les applications des élèves ») : le signal arrive souvent avant les données de l'appli
       (CCF ouvert pour la classe) ; tant que la classe n'est pas dans la liste, on relève les données (toutes les 5 s, 3 min au plus) au lieu d'abandonner */
    if (!d) { if (!prepCheck.w || prepCheck.w.at !== c.at) prepCheck.w = { at: c.at, t0: Date.now(), ls: 0 }; var W = prepCheck.w;
      if (Date.now() - W.t0 < 180000) { if (Date.now() - W.ls > 5000) { W.ls = Date.now(); try { EPSD.syncNow(); } catch (e) {} try { if (window.EPSG_REFRESH && document.querySelector(".epsg")) window.EPSG_REFRESH(); } catch (e) {} } return; } }
    try { localStorage.setItem("eps.prep.seen", String(c.at)); } catch (e) {}
    if (!d) return; var cu = ""; try { cu = G.current ? G.current() : ""; } catch (e) {} if (cu === d.id) return;
    try { gateClose(); G.select(d.id); toastHub("📲 " + c.cls + " : ta tablette est prête."); } catch (e) { console.warn(e); } }
  setInterval(function () { try { prepCheck(); } catch (e) {} }, 2000);
  /* 🙋 Sondage éclair (29/11/2026, demande de l'enseignant) : élément « poll » du magasin des signaux {q, ch[], at, until (+ poll_min), from, app} ;
     chaque tablette élève répond une fois : « pa|<at du sondage>|<tablette> » {k:"pa", p, r, who[], eq, cls, tab, at} ; résultats en direct chez l'enseignant. */
  function pollQs() { return callP("sondage_q", "🙋 Sondage éclair : questions prêtes (une par ligne)", "list", ["Avez-vous réussi la situation ?", "La situation est-elle trop facile, juste bien ou trop difficile ?", "Avez-vous besoin d'aide ?", "Êtes-vous prêts à passer à la suite ?"]); }
  var POLLCH = { emo: ["😀 Oui", "😐 En partie", "🙁 Non"], dif: ["🟢 Trop facile", "🟡 Juste bien", "🔴 Trop difficile"], on: ["👍 Oui", "👎 Non"] };
  function pollCur() { var c = stLd(KSG).items.poll; return c && !c.del && c.on && c.until > Date.now() ? c : null; }
  function pollOpen() {
    var Q = pollQs(), o = overlay('<h2 style="margin:0 0 6px">🙋 Sondage éclair</h2><p class="m">La question s\'affiche sur les tablettes élèves de ' + esc(NAPP[appDir()] || "l'activité") + ' ; tu vois les réponses arriver.</p>' +
      '<label class="m">Question</label><select data-q style="width:100%;min-height:44px;margin:4px 0 6px">' + Q.map(function (q) { return "<option>" + esc(q) + "</option>"; }).join("") + '</select><input data-qt placeholder="…ou écris ta question" style="width:100%;min-height:44px;border:1.5px solid #E6E1D6;border-radius:4px;padding:0 10px;font:inherit;box-sizing:border-box">' +
      '<label class="m" style="display:block;margin-top:10px">Réponses</label><select data-c style="width:100%;min-height:44px;margin:4px 0"><option value="emo">😀 Oui · 😐 En partie · 🙁 Non</option><option value="dif">🟢 Trop facile · 🟡 Juste bien · 🔴 Trop difficile</option><option value="on">👍 Oui · 👎 Non</option><option value="lib">Mes réponses (séparées par ;)</option></select><input data-ct placeholder="Ex. : Zone avant ; Zone arrière ; Les deux" style="width:100%;min-height:44px;border:1.5px solid #E6E1D6;border-radius:4px;padding:0 10px;font:inherit;box-sizing:border-box;display:none">' +
      '<div class="epsd-act"><button data-go style="background:#14171C;color:#fff">🙋 Envoyer</button><button data-x>Fermer</button></div>');
    var cs = o.querySelector("[data-c]"), ct = o.querySelector("[data-ct]"); cs.onchange = function () { ct.style.display = cs.value === "lib" ? "" : "none"; };
    o.querySelector("[data-go]").onclick = function () { var q = o.querySelector("[data-qt]").value.trim() || o.querySelector("[data-q]").value, ch = cs.value === "lib" ? ct.value.split(";").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6) : POLLCH[cs.value];
      if (!q || !ch || ch.length < 2) { alert("Une question et au moins deux réponses."); return; }
      var mn = +callP("poll_min", "🙋 Sondage éclair : durée d'affichage sur les tablettes (minutes)", "number", 3) || 3; stPutRaw(KSG, { id: "poll", on: 1, q: q, ch: ch, at: Date.now(), until: Date.now() + mn * 60000, from: devInfo().id, app: appDir() }); try { EPSD.syncOne(KSG); } catch (e) {} o.remove(); pollRes(); };
  }
  function pollAns(c) { var V = stLd(KSG); return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (a) { return a && !a.del && a.k === "pa" && a.p === c.at; }); }
  function pollRes() {
    var c = pollCur() || stLd(KSG).items.poll; if (!c || !c.q) return; var o = overlay('<div data-pr></div><div class="epsd-act"><button data-stop>■ Arrêter le sondage</button><button data-x>Fermer</button></div>');
    var draw = function () { var A = pollAns(c), n = c.ch.map(function (_, i) { return A.filter(function (a) { return a.r === i; }); }), tot = A.length || 1, el = o.querySelector("[data-pr]"); if (!el) return;
      el.innerHTML = '<h2 style="margin:0 0 4px">🙋 ' + esc(c.q) + '</h2><p class="m">' + A.length + " réponse" + (A.length > 1 ? "s" : "") + (pollCur() ? " · en cours" : " · terminé") + "</p>" +
        c.ch.map(function (t, i) { var L = n[i], pc = Math.round(100 * L.length / tot); return '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-weight:800"><span>' + esc(t) + "</span><span>" + L.length + '</span></div><div style="height:12px;background:#EEE9DF;border-radius:2px"><div style="height:12px;width:' + pc + '%;background:#14171C;border-radius:2px"></div></div><div class="m" style="margin:2px 0 0">' + esc(L.map(function (a) { return a.eq || (a.who || []).join(", ") || a.tab || "Une tablette"; }).join(" · ")) + "</div></div>"; }).join(""); };
    draw(); var iv = setInterval(function () { if (!document.body.contains(o)) { clearInterval(iv); return; } try { EPSD.syncOne(KSG).then(draw, draw); } catch (e) { draw(); } }, 4000);
    o.querySelector("[data-stop]").onclick = function () { var x = stLd(KSG).items.poll; if (x) { x.until = Date.now(); x.on = 0; stPutRaw(KSG, x); try { EPSD.syncOne(KSG); } catch (e) {} } draw(); };
  }
  function pollCheck() {
    var c = pollCur(), el = document.getElementById("eps-poll"); if (callT() || HUB || window.EPS_VUE_ELEVE || !c || c.from === devInfo().id || (c.app && c.app !== appDir()) || localStorage.getItem("eps.poll.done") === String(c.at)) { if (el) el.remove(); return; }
    if (el && +el.dataset.at === c.at) return; if (el) el.remove();
    el = document.createElement("div"); el.id = "eps-poll"; el.dataset.at = c.at;
    el.style.cssText = "position:fixed;inset:0;z-index:2147483590;background:#14171C;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;text-align:center;font-family:system-ui,sans-serif;box-shadow:inset 0 0 0 10px #7C3AED";
    el.innerHTML = '<div style="color:#C4B5FD;font-weight:800;font-size:18px">🙋 Sondage de ton enseignant</div><div style="font-size:clamp(1.8rem,6vw,3.6rem);font-weight:900;max-width:1000px;line-height:1.15">' + esc(c.q) + '</div><div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">' +
      c.ch.map(function (t, i) { return '<button type="button" data-r="' + i + '" style="min-height:72px;min-width:180px;padding:0 24px;border-radius:6px;border:0;background:#fff;color:#14171C;font:900 22px system-ui,sans-serif">' + esc(t) + "</button>"; }).join("") + "</div>";
    el.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { var w = callWho(), d = devInfo(); stPutRaw(KSG, { id: "pa|" + c.at + "|" + d.id, k: "pa", p: c.at, r: +b.dataset.r, who: w.who, eq: w.eq, cls: w.cls, tab: d.nom || "", at: Date.now() }); try { EPSD.syncOne(KSG); } catch (e) {} try { localStorage.setItem("eps.poll.done", String(c.at)); } catch (e) {} el.remove(); toastHub("✓ Réponse envoyée."); }; });
    document.body.appendChild(el); bip("info");
  }
  setInterval(function () { try { pollCheck(); } catch (e) {} }, 2000);

  /* 🎯 Message à une seule tablette et 🔁 transfert d'un groupe vers une autre tablette (29/11/2026, demande de l'enseignant ; sans QR code) :
     depuis 📱 Tablettes connectées. « dm|<tablette> » {k:"dm", to, txt, at, from} : plein écran sur cette tablette seulement ;
     « asg|<tablette> » {k:"asg", to, app, cls, eq, at, from} : la tablette visée ouvre l'activité, la classe et le groupe (window.epsAssign(eq) de l'appli). */
  function dmOpen(x) { var P = callP("consignes", "🎯 Messages prêts pour un groupe (une par ligne)", "list", ["🎯 Passez à la variable +", "🔽 Simplifiez : variable −", "🔁 Changez de rôle", "🧰 Rangez votre terrain", "📣 Venez me voir"]);
    var o = overlay('<h2 style="margin:0 0 6px">🎯 Message à ' + esc(tabName(x)) + '</h2><div style="display:grid;gap:8px;margin:8px 0">' + P.map(function (t, i) { return '<button class="epsd-b2" style="min-height:52px;font-size:17px;text-align:left;padding:0 14px" data-i="' + i + '">' + esc(t) + "</button>"; }).join("") + '</div><div style="display:flex;gap:8px"><input data-t placeholder="Autre message…" style="flex:1;min-height:44px;border:1.5px solid #E6E1D6;border-radius:4px;padding:0 10px;font:inherit"><button class="epsd-b2" data-s>Envoyer</button></div><div class="epsd-act"><button data-x>Fermer</button></div>');
    var go = function (t) { if (x.grp) { var at0 = Date.now(); try { if (window.epsMsgGroupeHook) window.epsMsgGroupeHook(x.cls, x.eq, t, at0); } catch (e) {} /* 2e chemin propre à l'appli (Acrosport : son script) */ stPutRaw(KSG, { id: "gm|" + appDir() + "|" + cmp(x.cls) + "|" + cmp(x.eq), k: "gm", app: appDir(), cls: x.cls, eq: x.eq, txt: t, at: at0, from: devInfo().id }); try { EPSD.syncOne(KSG); } catch (e) {} o.remove(); toastHub("🎯 Envoyé au groupe " + x.eq); return; }
      stPutRaw(KSG, { id: "dm|" + x.id, k: "dm", to: x.id, txt: t, at: Date.now(), from: devInfo().id }); try { EPSD.syncOne(KSG); } catch (e) {} o.remove(); toastHub("🎯 Envoyé à " + tabName(x)); };
    o.querySelectorAll("[data-i]").forEach(function (b) { b.onclick = function () { go(P[+b.dataset.i]); }; }); o.querySelector("[data-s]").onclick = function () { var t = o.querySelector("[data-t]").value.trim(); if (t) go(t); }; }
  /* 💬 09/12/2026 (demande de l'enseignant : « envoyer un message à un groupe ») : « gm|<appli>|<classe>|<groupe> » {k:"gm", cls, eq, txt, at} ;
     toute tablette dont window.epsTabInfo() donne cette classe et ce groupe l'affiche en plein écran. EPSD.msgGroupe(classe, groupe) ouvre le choix du message. */
  /* affichage commun d'un message (aussi appelé par une appli qui reçoit le message par son propre chemin) */
  window.epsShowMsg = function (txt, at) { if (document.getElementById("eps-dm") || localStorage.getItem("eps.dm.seen") === String(at)) return; var el = document.createElement("div"); el.id = "eps-dm"; el.style.cssText = "position:fixed;inset:0;z-index:2147483595;background:#14171C;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;text-align:center;font-family:system-ui,sans-serif;box-shadow:inset 0 0 0 12px #0E7490";
    el.innerHTML = '<div style="color:#A5F3FC;font-weight:800;font-size:18px">🎯 Pour ton groupe</div><div style="font-size:clamp(2rem,7vw,4.5rem);font-weight:900;max-width:1000px;line-height:1.15">' + esc(txt) + '</div><div style="color:#9CA3AF;font-size:15px">' + (function () { var hm = function (t) { var d = new Date(+t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }; return (at ? "Envoyé à " + hm(at) + " · " : "") + "reçu à " + hm(Date.now()); })() /* 11/12/2026 (audit g14) : témoin envoyé / reçu */ + '</div><button type="button" style="min-height:64px;padding:0 34px;border-radius:6px;border:0;background:#A5F3FC;color:#14171C;font:900 22px system-ui,sans-serif">✓ J\'ai compris</button>';
    el.querySelector("button").onclick = function () { try { localStorage.setItem("eps.dm.seen", String(at)); } catch (e) {} el.remove(); }; document.body.appendChild(el);
    /* son court + vibration, répétés une fois 4 s plus tard si personne n'a touché */ try { bip("message"); navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} setTimeout(function () { if (document.body.contains(el)) try { bip("message"); } catch (e) {} }, 4000); };
  function dmCheck() { if (HUB || window.EPS_VUE_ELEVE) return; var me = devInfo().id, c = callT() ? null : stLd(KSG).items["dm|" + me];
    try { var ti = typeof window.epsTabInfo === "function" ? window.epsTabInfo() || {} : {}; if (ti.eq && ti.cls) { var g = stLd(KSG).items["gm|" + appDir() + "|" + cmp(ti.cls) + "|" + cmp(ti.eq)]; if (g && !g.del && g.at && g.from !== me && (!c || c.del || g.at > c.at)) c = Object.assign({}, g, { to: me }); } } catch (e) {}
    if (c && window.epsShowMsg && c.at && Date.now() - c.at <= 10 * 60000 && localStorage.getItem("eps.dm.seen") !== String(c.at) && !document.getElementById("eps-dm")) { window.epsShowMsg(c.txt, c.at); return; }
    if (!c || c.del || c.to !== me || !c.at || Date.now() - c.at > 10 * 60000 || localStorage.getItem("eps.dm.seen") === String(c.at) || document.getElementById("eps-dm")) return;
    var el = document.createElement("div"); el.id = "eps-dm"; el.style.cssText = "position:fixed;inset:0;z-index:2147483595;background:#14171C;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;text-align:center;font-family:system-ui,sans-serif;box-shadow:inset 0 0 0 12px #0E7490";
    el.innerHTML = '<div style="color:#A5F3FC;font-weight:800;font-size:18px">🎯 Pour ton groupe</div><div style="font-size:clamp(2rem,7vw,4.5rem);font-weight:900;max-width:1000px;line-height:1.15">' + esc(c.txt) + '</div><button type="button" style="min-height:64px;padding:0 34px;border-radius:6px;border:0;background:#A5F3FC;color:#14171C;font:900 22px system-ui,sans-serif">✓ J\'ai compris</button>';
    el.querySelector("button").onclick = function () { try { localStorage.setItem("eps.dm.seen", String(c.at)); } catch (e) {} el.remove(); }; document.body.appendChild(el); bip("message"); }
  setInterval(function () { try { dmCheck(); } catch (e) {} }, 2000);
  function asgOpen(x) { var V = stLd(KTB), me = devInfo().id, L = Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (t) { return t && t.id !== x.id && t.id !== me && t.mode !== "enseignant" && t.at && Date.now() - t.at < 15 * 60000; });
    var o = overlay('<h2 style="margin:0 0 6px">🔁 Transférer vers une autre tablette</h2><p class="m">La tablette choisie ouvre ' + esc((NAPP[x.app] || x.app) + (x.cls ? " · " + x.cls : "") + (x.eq ? " · " + x.eq : "")) + ', comme ' + esc(tabName(x)) + '.</p><div style="display:grid;gap:8px;margin:8px 0">' + (L.map(function (t, i) { return '<button class="epsd-b2" style="min-height:52px;font-size:17px;text-align:left;padding:0 14px" data-i="' + i + '">📱 ' + esc(tabName(t)) + ' <small style="color:#6A6F78">' + esc(ago(t.at)) + "</small></button>"; }).join("") || '<p class="m">Aucune autre tablette active depuis 15 min : allume la tablette de remplacement, ouvre l\'appli, puis reviens ici.</p>') + '</div><div class="epsd-act"><button data-x>Fermer</button></div>');
    o.querySelectorAll("[data-i]").forEach(function (b) { b.onclick = function () { var t = L[+b.dataset.i]; stPutRaw(KSG, { id: "asg|" + t.id, k: "asg", to: t.id, app: x.app, cls: x.cls || "", eq: x.eq || "", at: Date.now(), from: me }); try { EPSD.syncOne(KSG); } catch (e) {} o.remove(); toastHub("🔁 " + tabName(t) + " reprend " + (x.eq || x.cls || "la tablette") + " (8 à 20 s)."); }; }); }
  function asgCheck() { if (callT() || HUB && hubTeach() || window.EPS_VUE_ELEVE || window.top !== window) return; var me = devInfo().id, c = stLd(KSG).items["asg|" + me]; if (!c || c.del || c.to !== me || !c.at || Date.now() - c.at > 20 * 60000 || localStorage.getItem("eps.asg.seen") === String(c.at)) return;
    if (appDir() !== c.app) { if (PREP_APPS[c.app] || NAPP[c.app]) location.href = BASE + c.app + "/"; return; }
    var G = GATE, done = false; if (c.cls && G && G.classes) { var L = []; try { L = G.classes() || []; } catch (e) {} var d = L.filter(function (x) { return cmp(x.nom) === cmp(c.cls); })[0]; var cu = ""; try { cu = G.current ? G.current() : ""; } catch (e) {} if (d && cu !== d.id) { try { gateClose(); G.select(d.id); } catch (e) {} return; } }
    try { if (c.eq && typeof window.epsAssign === "function") done = window.epsAssign(c.eq, c.cls) !== false; else done = true; } catch (e) { done = true; }
    if (done) { try { localStorage.setItem("eps.asg.seen", String(c.at)); } catch (e) {} toastHub("🔁 Cette tablette reprend " + (c.eq || c.cls) + "."); } }
  setInterval(function () { try { asgCheck(); } catch (e) {} }, 2500);
  /* ⬇ Mettre à jour les tablettes à distance (02/12/2026, demande de l'enseignant : « éviter d'aller dans le mode enseignant de chaque tablette ») :
     élément « maj » du magasin des signaux {at, until (+60 min), from, v (dernière version connue de l'enseignant), to ('*' ou [id de tablette])},
     relevé avec le signal (8 à 20 s). Chaque tablette visée (élève ou enseignant, sauf celle qui envoie) l'applique une fois (eps.majr.seen) :
     déjà à jour → rien ne bouge ; sinon, attend qu'aucune saisie ne soit en cours (3 min au plus), bandeau 5 s, puis la même mise à jour que 🔄 appui long
     (données de l'appli enregistrées et envoyées, caches vidés, rechargement). Depuis 📣 → Toutes les tablettes, 📱 Tablettes connectées et la console. */
  function majVer() { return Math.max(+UPD.net || 0, +UPD.page || 0, +UPD.loc || 0, +VER || 0); }
  function majSend(ids) { var d = devInfo(); stPutRaw(KSG, { id: "maj", at: Date.now(), until: Date.now() + 60 * 60000, from: d.id, v: majVer(), to: ids && ids.length ? ids : "*" }); return EPSD.syncOne(KSG); }
  function majOpen(ids, nom) { var V = stLd(KTB), me = devInfo().id, L = Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (t) { return t && t.id !== me && t.at && Date.now() - t.at < 15 * 60000 && (!ids || ids.indexOf(t.id) >= 0); }), vm = majVer();
    var vieux = L.filter(function (t) { return t.ver && vm && +t.ver < vm; }).length;
    var o = overlay('<h2 style="margin:0 0 6px">⬇ Mettre à jour ' + (nom ? esc(nom) : "les tablettes") + '</h2><p class="m" style="text-align:left">' + (nom ? "Cette tablette" : "Les tablettes allumées") + " se mettent à jour d'elles-mêmes en 8 à 20 s" + (nom ? "" : " (" + L.length + " active" + (L.length > 1 ? "s" : "") + " depuis 15 min" + (vieux ? ", dont " + vieux + " avec une ancienne version" : "") + ")") + ".</p>" +
      '<ul class="m" style="text-align:left;margin:4px 0 8px;padding-left:20px"><li>Les données sont enregistrées et envoyées avant ; rien n\'est perdu.</li><li>Une tablette déjà à jour ne bouge pas.</li><li>Une saisie en cours est attendue (3 min au plus).</li><li>Une tablette éteinte ou en veille se met à jour en se rallumant (dans l\'heure).</li></ul>' +
      '<div class="epsd-act"><button data-x>Annuler</button><button class="p" data-go style="background:#14171C;color:#fff">⬇ Mettre à jour</button></div>');
    o.querySelector("[data-go]").onclick = function () { o.remove(); majSend(ids); toastHub("⬇ Demande envoyée : " + (nom || "les tablettes allumées") + " se mettent à jour (8 à 20 s). Vérifie dans 📱 Tablettes connectées."); }; return o; }
  var majWait = 0;
  function majCheck() { if (window.EPS_VUE_ELEVE || window.top !== window || location.protocol === "file:") return; var c = stLd(KSG).items.maj, me = devInfo().id;
    if (!c || c.del || !c.at || c.until <= Date.now() || c.from === me || (c.to !== "*" && !(Array.isArray(c.to) && c.to.indexOf(me) >= 0))) return;
    if (localStorage.getItem("eps.majr.seen") === String(c.at) || document.getElementById("eps-majr")) return;
    var tape = function () { var a = document.activeElement; return !!(a && ((/^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(button|checkbox|radio|range)$/.test(a.type)) || a.isContentEditable) || document.querySelector(".epp")); };
    if (tape() && (!majWait || Date.now() - majWait < 180000)) { if (!majWait) majWait = Date.now(); return; }
    try { localStorage.setItem("eps.majr.seen", String(c.at)); } catch (e) {} majWait = 0;
    verCheck().then(function () { var mine = mineV(), cib = Math.max(+c.v || 0, UPD.net || 0); if (mine && cib && mine >= cib) { tbLast.s = ""; try { beat(); } catch (e) {} return; }
      MAJ_CIBLE = cib; var el = document.createElement("div"); el.id = "eps-majr"; el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;inset:0;z-index:2147483640;background:rgba(20,23,28,.92);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font:800 clamp(1.4rem,4vw,2.4rem) system-ui,sans-serif";
      el.innerHTML = "<div>⬇ Mise à jour demandée par l'enseignant</div><div style=\"font-size:18px;font-weight:600;color:#A9AEB8\">L'appli se recharge dans quelques secondes. Tes données sont enregistrées.</div>"; document.body.appendChild(el);
      setTimeout(function () { var b = document.getElementById("eps-upd"); if (b && b.epsForce) b.epsForce(); else forceUpd(); }, 5000); }, function () {}); }
  setInterval(function () { try { majCheck(); } catch (e) {} }, 3000);
  function sigBtn() {
    var b = document.getElementById("eps-sigb"), sl = epsSlot();
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-sigb"; b.className = "epsb"; b.title = "Signal général et tablettes"; b.setAttribute("aria-label", "Signal général et tablettes connectées"); b.innerHTML = "📣";
      b.onclick = function () { var o = overlay('<h2 style="margin:0 0 10px">Toutes les tablettes</h2><div style="display:grid;gap:10px"><button class="epsd-b2" style="min-height:56px;font-size:18px" data-look>👀 Regardez-moi (bloquer les tablettes élèves)</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-a>📣 Envoyer un signal (rassemblement, rotation…)</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-b>📱 Tablettes connectées</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-c>📋 Planche tactique (envoyer un schéma)</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-p>🙋 Sondage éclair' + (pollCur() ? " · résultats" : "") + '</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-d>📲 Préparer les tablettes (activité et classe)</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-maj>⬇ Mettre à jour toutes les tablettes</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-tel>📱 Lien pour les téléphones des élèves</button><button class="epsd-b2" style="min-height:56px;font-size:18px" data-e>' + (muteCur() ? "🔊 Remettre le son des tablettes" : "🔇 Couper le son des tablettes") + '</button></div><div class="epsd-act"><button data-x>Fermer</button></div>');
        o.querySelector("[data-look]").onclick = function () { o.remove(); lookSet(true); toastHub("👀 Les tablettes affichent « Regarde ton enseignant » (8 s environ). Touche 👀 Libérer dans le bandeau pour les rendre."); };
        o.querySelector("[data-d]").onclick = function () { o.remove(); prepOpen(); };
        o.querySelector("[data-tel]").onclick = function () { o.remove(); telOpen(); };
        o.querySelector("[data-maj]").onclick = function () { o.remove(); majOpen(); };
        o.querySelector("[data-p]").onclick = function () { o.remove(); if (pollCur()) pollRes(); else pollOpen(); };
        o.querySelector("[data-e]").onclick = function () { var on = !muteCur(); o.remove(); muteSet(on); toastHub(on ? "🔇 Son coupé sur les tablettes élèves (8 s environ). Elles vibrent encore." : "🔊 Son remis sur les tablettes élèves."); };
        o.querySelector("[data-a]").onclick = function () { o.remove(); signal(); }; o.querySelector("[data-b]").onclick = function () { o.remove(); tablets(); }; o.querySelector("[data-c]").onclick = function () { o.remove(); var cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {} EPSD.planche({ cls: cc && cc.nom }); }; };
      var f = document.getElementById("eps-ovw"); sl.insertBefore(b, f && f.parentNode === sl ? f : sl.firstChild); }
    b.style.display = isTeacher() && !HUB ? "" : "none";
  }
  barReg(sigBtn); setInterval(function () { try { sigBtn(); } catch (e) {} }, 3000);

  /* 📋 Planche tactique (eps-tactique.js, page tactique/) : mes planches « eps.plan.v1 » (pl|), {id, nom, d:{sport, items}} ;
     planche envoyée aux tablettes : élément « plan » du magasin des signaux (sg|plan, relevé toutes les 8 s avec le signal, aucun trafic en plus) :
     {nom, d, to:'*' | [id de tablette…], at, until, from}. Les élèves la voient en plein écran (lecture seule). */
  var KPL = "eps.plan.v1";
  STORES.push({ pre: "pl|", key: KPL });
  function tacLoad(cb) { if (window.EPSTAC) { cb(); return; } var s = document.getElementById("eps-tac-js"); if (!s) { s = document.createElement("script"); s.id = "eps-tac-js"; s.src = BASE + "eps-tactique.js"; document.head.appendChild(s); } s.addEventListener("load", function () { cb(); }); }
  function planCheck() {
    var c = stLd(KSG).items.plan, seen = +(localStorage.getItem("eps.plan.seen") || 0), el = document.getElementById("eps-plan"), me = devInfo().id;
    if (c && c.live) seen = (localStorage.getItem("eps.plan.seenrv") === c.at + ":" + (c.rv || 0)) ? c.at : 0;
    var show = c && c.d && c.at > seen && c.until > Date.now() && c.from !== me && !isTeacher() && (c.to === "*" || (Array.isArray(c.to) && c.to.indexOf(me) >= 0));
    if (!show) { if (el) el.remove(); planFast(!!(c && c.live && c.until > Date.now() && c.from !== me && !isTeacher())); return; }
    planFast(!!c.live);
    if (el && +el.dataset.at === c.at) { if (c.live && +el.dataset.rv !== (c.rv || 0)) { el.dataset.rv = c.rv || 0; planDraw(el, c); } return; } if (el) el.remove();
    el = document.createElement("div"); el.id = "eps-plan"; el.dataset.at = c.at; el.dataset.rv = c.rv || 0;
    el.style.cssText = "position:fixed;inset:0;z-index:2147483590;background:#fff;color:#14171C;display:flex;flex-direction:column;font-family:system-ui,sans-serif;box-shadow:inset 0 0 0 8px #F0A030";
    el.innerHTML = '<div style="display:flex;align-items:center;gap:12px;padding:14px 18px 6px"><b style="font-size:clamp(18px,3vw,28px);flex:1">' + (c.live ? "🔴 En direct · " : "📋 ") + esc(c.nom || "Planche de ton enseignant") + '</b><button type="button" style="min-height:52px;padding:0 24px;border-radius:14px;border:0;background:#F0A030;color:#14171C;font:900 18px system-ui,sans-serif">✓ Vu</button></div><div data-pl style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 14px 14px"></div>';
    el.querySelector("button").onclick = function () { var x = stLd(KSG).items.plan || c; try { if (x.live) localStorage.setItem("eps.plan.seenrv", x.at + ":" + (x.rv || 0)); else localStorage.setItem("eps.plan.seen", String(c.at)); } catch (e) {} el.remove(); };
    document.body.appendChild(el); bip("info");
    planDraw(el, c);
  }
  function planDraw(el, c) { tacLoad(function () { var bx = el.querySelector("[data-pl]"); if (!bx || !window.EPSTAC) return; var w = bx.firstChild || bx.appendChild(document.createElement("div")); w.style.cssText = "width:100%;max-width:" + Math.round((window.innerHeight - 110) * 1.9) + "px"; /* 🎬 planche animée (plusieurs temps) : lecteur avec ◀ ▶ et ▶ Lecture, lancé tout seul ; une image seule sinon */
      try { if (w._pl) w._pl.stop(); } catch (e) {} w._pl = null;
      if (EPSTAC.player && c.d && Array.isArray(c.d.fr) && c.d.fr.length > 1) w._pl = EPSTAC.player(w, c.d, { maxh: (window.innerHeight - 190) + "px", auto: true });
      else w.innerHTML = EPSTAC.svg(c.d, { maxh: (window.innerHeight - 100) + "px" }); }); }
  /* planche en direct : la tablette élève relève le signal toutes les 3 s tant que la planche est en cours */
  var planFastT = 0;
  function planFast(on) { if (on && !planFastT) planFastT = setInterval(function () { if (!document.hidden && shCfg()) try { EPSD.syncOne(KSG); } catch (e) {} }, 3000); else if (!on && planFastT) { clearInterval(planFastT); planFastT = 0; } }
  STORES.forEach(function (st) { if (st.key === KSG) { var f0 = st.onChange; st.onChange = function () { try { f0 && f0(); } catch (e) {} try { planCheck(); } catch (e) {} }; } });
  setInterval(function () { try { planCheck(); } catch (e) {} }, 4000);
  EPSD.plan = {
    list: function () { var V = stLd(KPL); return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.d && !x.del; }).sort(function (a, b) { return (b.u || 0) - (a.u || 0); }); },
    save: function (b) { var id = b.id || "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); stPutRaw(KPL, { id: id, nom: String(b.nom || "Planche").slice(0, 60), d: b.d }); try { EPSD.syncSoon(); } catch (e) {} return id; },
    del: function (id) { stPutRaw(KPL, { id: id, del: 1 }); try { EPSD.syncSoon(); } catch (e) {} },
    send: function (b, to, min, live) { stPutRaw(KSG, { id: "plan", nom: String(b.nom || "").slice(0, 60), d: b.d, to: to === "*" ? "*" : (to || []).slice(0, 40), at: Date.now(), until: Date.now() + (min || 10) * 60000, from: devInfo().id, live: live ? 1 : 0, rv: 0 }); return EPSD.syncOne(KSG); },
    /* en direct : le dessin en cours remplace celui des tablettes (mêmes destinataires, même durée) */
    live: function (b) { var c = stLd(KSG).items.plan; if (!c || !c.live || c.until <= Date.now() || c.from !== devInfo().id) return Promise.resolve(false); c.d = b.d; c.nom = String(b.nom || "").slice(0, 60); c.rv = (c.rv || 0) + 1; stPutRaw(KSG, c); return EPSD.syncOne(KSG); },
    stop: function () { var c = stLd(KSG).items.plan; if (c) { c.until = Date.now(); stPutRaw(KSG, c); return EPSD.syncOne(KSG); } return Promise.resolve(false); },
    cur: function () { var c = stLd(KSG).items.plan; return c && c.d && c.until > Date.now() ? c : null; },
    ready: function () { return !!shCfg(); },
    tabs: function () { var V = stLd(KTB), me = devInfo().id; return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.at && x.id !== me && x.mode !== "enseignant" && Date.now() - x.at < 20 * 60000; }).sort(function (a, b) { return tabName(a).localeCompare(tabName(b), "fr", { numeric: true }); }).map(function (x) { return { id: x.id, nom: [x.nom, x.eq, x.cls, NAPP[x.app] || x.app].filter(Boolean).join(" · "), cls: x.cls || "", eq: x.eq || "", at: x.at }; }); }
  };
  /* ✋ Appeler l'enseignant (27/11/2026) : bouton « ✋ Enseignant » dans le bandeau des tablettes élèves des applis d'activité
     (jamais flottant). Un appui : « Où es-tu ? » (zones du 🗺 plan de terrain, facultatif) puis le motif (liste réglable appel_motifs).
     L'appel est un élément du magasin des signaux (sg|call|<id tablette>, relevé toutes les 8 s avec le signal : aucun autre relevé) :
     {k:"call", app, cls, who[], eq, tab, lieu, motif, at, st: 0 envoyé · 1 « J'y vais » · 2 terminé, from}. Un seul appel par tablette.
     Côté enseignant : pastille « ✋ N » dans le bandeau (son réglable), file d'attente dans 🧭 Pilotage de leçon (eps-lecons.js). */
  var CALL_APPS = ["escalade", "relais", "volley", "badminton", "danse", "acrosport", "orientation", "crosstraining", "basket", "biathlon", "natation", "tennistable", "handball", "ultimate", "step"];
  function callP(id, label, type, def) { try { if (window.EPSP) return EPSP.p({ id: id, sec: "Pilotage de leçon", label: label, type: type, def: def }); } catch (e) {} return def; }
  function callMotifs() { var d = ["🆘 Je suis bloqué", "🛡 Vérification sécurité", "✅ J'ai terminé", "🧰 Problème de matériel", "❓ J'ai une question"], v = callP("appel_motifs", "✋ Appeler l'enseignant : motifs proposés aux élèves (une icône puis l'intitulé)", "list", d);
    v = (Array.isArray(v) ? v : d).map(function (x) { return String(x).trim(); }).filter(Boolean); return v.length ? v : d; }
  function callMin() { var v = +callP("appel_duree", "✋ Un appel sans réponse s'efface après (minutes)", "number", 20); return isFinite(v) && v > 0 ? v : 20; }
  function callSon() { var v = +callP("appel_son", "✋ Son et vibration à l'arrivée d'un appel (1 = oui, 0 = non)", "number", 1); return v !== 0; }
  function callOn() { var v = +callP("appel_actif", "✋ Bouton « Enseignant » sur les tablettes élèves (1 = affiché, 0 = masqué)", "number", 1); return v !== 0; }
  function callAll() { var V = stLd(KSG), lim = Date.now() - callMin() * 60000; return Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (c) { return c && c.k === "call" && !c.del && (c.st || 0) < 2 && c.at > lim; }).sort(function (a, b) { return a.at - b.at; }); }
  function callMine() { return callAll().filter(function (c) { return c.id === "call|" + devInfo().id; })[0] || null; }
  function finiMine() { return callAll().filter(function (c) { return c.id === "call|fini|" + devInfo().id; })[0] || null; }
  function callSet(id, st) { var c = stLd(KSG).items[id]; if (!c || c.k !== "call") return Promise.resolve(false); c.st = st; if (st === 1) c.tk = Date.now(); stPutRaw(KSG, c); return EPSD.syncOne(KSG); }
  function callWho() { var o = {}, cc = null, n = []; try { if (typeof window.epsTabInfo === "function") o = window.epsTabInfo() || {}; } catch (e) {} try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
    try { var w = JSON.parse(sessionStorage.getItem("eps.lcwho." + appDir()) || "null"); if (w && Array.isArray(w.n)) n = w.n.slice(0, 6); } catch (e) {}
    if (!n.length && Array.isArray(o.who)) n = o.who.map(function (x) { return String(x); }).filter(Boolean).slice(0, 6);
    var R = []; try { R = ((cc && cc.eleves) || []).map(function (x) { return String(typeof x === "string" ? x : (x && (x.full || ((x.prenom || "") + " " + (x.nom || "")))) || "").trim(); }).filter(Boolean); } catch (e) {}
    var cl = o.cls || (cc && cc.nom) || "";
    /* à défaut, la classe choisie aujourd'hui sur l'écran « Choisis ta classe » de cette tablette */
    if (!cl) try { var gl = JSON.parse(localStorage.getItem("eps.gate.last." + appDir()) || "null"); if (gl && gl.day === today() && gl.nom) cl = String(gl.nom); } catch (e) {}
    if (!R.length && cl && window.EPSL) try { EPSL.items().forEach(function (it) { if (EPSL.norm(it.nom) === EPSL.norm(cl)) R = EPSL.people(it).map(function (x) { return x.full; }); }); } catch (e) {}
    return { cls: cl, eq: String(o.eq || ""), who: n, liste: R, lieu: String(o.lieu || "") }; }
  function callZones() { try { var o = stLd("eps.terrain.v1").items["lay|" + appDir()]; if (o && !o.del && Array.isArray(o.zones)) return o.zones.map(function (z) { return String(z.nom || "").trim(); }).filter(Boolean).slice(0, 16); } catch (e) {} return []; }
  /* envoi d'un appel ; window.epsCallExtra (facultatif, par appli) = () => {t, go(appeler)} : motif en tête de liste que l'appli traite d'abord elle-même,
     puis appeler(motif) si l'élève confirme (29/12/2026, cross-training : « J'ai mal ou je ne peux pas faire un exercice ») */
  function callSend(motif, lieu, qui) { if (window.EPS_VUE_ELEVE) { toastHub("Aperçu : en vue élève, aucun appel n'est envoyé."); return; }
    var w = callWho(), d = devInfo(); if (!w.who.length && qui && qui.length) w.who = qui.slice(); stPutRaw(KSG, { id: "call|" + d.id, k: "call", app: appDir(), cls: w.cls, who: w.who, eq: w.eq, tab: d.nom || "", lieu: lieu || "", motif: motif, at: Date.now(), st: 0, from: d.id });
    try { EPSD.syncOne(KSG); } catch (e) {} toastHub(shCfg() ? "✋ Appel envoyé à ton enseignant." : "✋ Appel noté. Sans partage entre tablettes, lève aussi la main."); callDraw(); }
  function callExtra() { try { return (typeof window.epsCallExtra === "function" && window.epsCallExtra()) || null; } catch (e) { return null; } }
  function callAsk() {
    var XT = callExtra();
    var mine = callMine(), M = callMotifs(), Z = callZones(), W = callWho(), lieu = (mine && mine.lieu) || W.lieu || "", QUI = [], ask = !W.who.length && !W.eq && W.liste.length > 0 && W.liste.length <= 45;
    var o = overlay('<h2 style="margin:0 0 6px">✋ Appeler l\'enseignant</h2>' +
      (mine ? '<p style="background:' + (mine.st === 1 ? "#E3F4E8" : "#fff4dc") + ';border-radius:10px;padding:10px;font-weight:700;margin:0 0 10px">' + (mine.st === 1 ? "👍 Ton enseignant arrive." : "⏳ Appel envoyé : " + esc(mine.motif) + ". Ton enseignant le voit sur sa tablette.") + '</p><div class="epsd-act"><button data-stop>✕ Annuler mon appel</button><button data-x>✕ Fermer</button></div>' :
      (ask ? '<p class="m" style="margin:0 0 4px">Qui appelle ?</p><div style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;max-height:150px;overflow:auto">' + W.liste.map(function (n, i) { return '<button type="button" class="epsd-b2" data-qi="' + i + '" aria-pressed="false" style="min-height:40px">' + esc(n) + "</button>"; }).join("") + "</div>" : "") +
      (Z.length && !W.lieu ? '<p class="m" style="margin:0 0 4px">Où es-tu ?</p><div data-z style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px">' + Z.map(function (z, i) { return '<button type="button" class="epsd-b2" data-zi="' + i + '" aria-pressed="false" style="min-height:44px">' + esc(z) + "</button>"; }).join("") + "</div>" : "") +
      '<p class="m" style="margin:0 0 4px">Pourquoi ?</p><div style="display:grid;gap:8px">' + (XT ? '<button type="button" class="epsd-b2" data-xt style="min-height:56px;font-size:18px;text-align:left;padding:0 14px">' + esc(XT.t) + "</button>" : "") + M.map(function (t, i) { return '<button type="button" class="epsd-b2" data-mi="' + i + '" style="min-height:56px;font-size:18px;text-align:left;padding:0 14px">' + esc(t) + "</button>"; }).join("") + '</div><div class="epsd-act"><button data-x>✕ Fermer</button></div>'));
    var st = o.querySelector("[data-stop]"); if (st) st.onclick = function () { callSet(mine.id, 2); o.remove(); callDraw(); };
    var xb = o.querySelector("[data-xt]"); if (xb) xb.onclick = function () { o.remove(); XT.go(function (m) { callSend(m, lieu, QUI); }); };
    Array.prototype.forEach.call(o.querySelectorAll("[data-zi]"), function (b) { b.onclick = function () { lieu = lieu === Z[+b.dataset.zi] ? "" : Z[+b.dataset.zi]; Array.prototype.forEach.call(o.querySelectorAll("[data-zi]"), function (x) { var on = Z[+x.dataset.zi] === lieu; x.setAttribute("aria-pressed", on ? "true" : "false"); x.style.background = on ? "#14171C" : ""; x.style.color = on ? "#fff" : ""; }); }; });
    Array.prototype.forEach.call(o.querySelectorAll("[data-qi]"), function (b) { b.onclick = function () { var n = W.liste[+b.dataset.qi], i = QUI.indexOf(n); if (i >= 0) QUI.splice(i, 1); else if (QUI.length < 6) QUI.push(n); var on = QUI.indexOf(n) >= 0; b.setAttribute("aria-pressed", on ? "true" : "false"); b.style.background = on ? "#14171C" : ""; b.style.color = on ? "#fff" : ""; }; });
    Array.prototype.forEach.call(o.querySelectorAll("[data-mi]"), function (b) { b.onclick = function () { o.remove(); callSend(M[+b.dataset.mi], lieu, QUI); }; });
    return o;
  }
  var callSeen = +(sessionStorage.getItem("eps.call.seen") || 0) || Date.now() - 60000, callAck = 0;
  function callT() { if (window.EPS_VUE_ELEVE) return false; if (isTeacher()) return true; var H = document.documentElement.classList; return H.contains("eps-teach") || H.contains("epst-on"); }
  function callDraw() {
    var T = callT(), okApp = CALL_APPS.indexOf(appDir()) >= 0, b = document.getElementById("eps-callb"), sl = navHost() || callHost() || (b && b.parentNode);
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-callb"; b.className = "epsb"; b.setAttribute("data-eps-a11y-h", "0"); }
    if (sl && b.parentNode !== sl) { var slot = sl.hasAttribute("data-eps-bar");
      /* hors de la barre commune (écran plein écran d'une appli) : le bouton porte lui-même son style, à la fin du bandeau de cet écran */
      b.style.cssText = slot ? "" : "flex:none;height:40px;min-width:40px;padding:0 12px;margin:0 6px;border-radius:10px;border:1.5px solid #3A3F47;background:transparent;color:#14171C;font:700 14px system-ui,sans-serif;white-space:nowrap";
      b.dataset.out = slot ? "" : callSombre(sl) ? "d" : "c"; if (slot) sl.insertBefore(b, sl.firstChild); else sl.insertBefore(b, sl.lastElementChild && sl.children.length > 1 ? sl.lastElementChild : null); }
    var D0 = b.dataset.out === "c" ? "#fff" : b.dataset.out ? "transparent" : "", D1 = b.dataset.out === "c" ? "#14171C" : b.dataset.out ? "#D5D8DE" : "", D2 = b.dataset.out ? "#3A3F47" : "";
    if (T) { var L = callAll().filter(function (c) { return c.from !== devInfo().id && (HUB || c.app === appDir()); }), n0 = L.filter(function (c) { return !c.st && !c.fini; }).length;
      b.style.display = L.length && (HUB || okApp) ? "" : "none"; stT(b, "✋ " + L.length); stTi(b, "Appels des élèves"); stA(b, "aria-label", L.length + " appel" + (L.length > 1 ? "s" : "") + " d'élèves");
      b.style.background = n0 ? "#B4232B" : "#1E8449"; b.style.color = "#fff"; b.style.borderColor = "transparent"; b.style.fontWeight = "800";
      b.onclick = function () { if (window.EPSLC && EPSLC.controle) EPSLC.controle({ cls: (L[0] && L[0].cls) || undefined }); else if (window.epsCtlOwn && window.epsCtlOwn.open) window.epsCtlOwn.open((L[0] && L[0].cls) || ""); else callListe(); };
      var nv = L.filter(function (c) { return !c.st && c.at > callSeen; });
      if (nv.length) { callSeen = Math.max.apply(null, nv.map(function (c) { return c.at; })); try { sessionStorage.setItem("eps.call.seen", String(callSeen)); } catch (e) {}
        if (callSon()) bip(nv.some(function (c) { return !c.fini; }) ? "appel" : "info");
        toastHub("✋ " + nv.map(function (c) { return callNom(c) + " : " + c.motif; }).join(" · ")); }
      return; }
    var mine = callMine(); b.style.display = okApp && !HUB && callOn() ? "" : "none";
    stT(b, mine ? (mine.st === 1 ? "👍 Il arrive" : "⏳ Appel envoyé") : "✋ Enseignant"); stTi(b, "Appeler l'enseignant"); stA(b, "aria-label", "Appeler l'enseignant");
    b.style.background = mine ? (mine.st === 1 ? "#1E8449" : "#F0A030") : D0; b.style.color = mine ? (mine.st === 1 ? "#fff" : "#14171C") : D1; b.style.borderColor = mine ? "transparent" : D2; b.style.fontWeight = mine ? "800" : "";
    b.onclick = callAsk;
    if (mine && mine.st === 1 && callAck !== mine.at) { callAck = mine.at; bip("info"); toastHub("👍 Ton enseignant arrive."); }
  }
  /* ✅ « On a fini » (29/11/2026, demande de l'enseignant) : un appui, sans menu, à côté de « ✋ Enseignant » (tablettes élèves des
     applis d'activité) ; même file que les appels (sg|call|fini|<tablette>, fini:1), son doux côté enseignant, jamais en rouge.
     Paramètre fini_actif (1 = affiché). Un second appui l'annule. */
  /* 29/12/2026, demande de l'enseignant : « On a fini » seulement quand les élèves ont rempli tout ce qui est à remplir, dans toutes les applis.
     1) l'appli le dit : window.epsFiniPret() → nombre de choses qui restent (0 = tout est rempli, null = elle ne sait pas) ;
     2) sinon la fiche de la leçon lancée : EPSLC.reste(classe, élèves) = résultats de situations qui manquent (jusqu'à la situation lancée) ;
     3) sinon, appli qui a le point 1 (matchs, épreuves) : prêt dès qu'une saisie commencée sur cette tablette est terminée (finiVu, pour la journée) ;
     4) rien à remplir de connu : le bouton reste proposé, comme avant. */
  function finiCle(W) { var d = new Date(); return [appDir(), d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(), W.cls || "", W.eq || ""].join("|"); }
  function finiVu(W) { try { return sessionStorage.getItem("eps.fini.vu") === finiCle(W); } catch (e) { return false; } }
  function finiPret(W) { var h = typeof window.epsFiniPret === "function", r = null, f = null; try { r = h ? window.epsFiniPret() : null; } catch (e) { r = null; }
    if (r > 0) { try { if (!finiVu(W)) sessionStorage.setItem("eps.fini.vu", finiCle(W)); } catch (e) {} return false; } if (r === 0) return true;
    try { f = window.EPSLC && EPSLC.reste ? EPSLC.reste(W.cls, W.who) : null; } catch (e) { f = null; }
    if (f != null) return f === 0; return h ? finiVu(W) : true; }
  function finiDraw() {
    var c = document.getElementById("eps-callb"), b = document.getElementById("eps-finib"), on = c && c.parentNode && c.style.display !== "none" && !callT() && !HUB && CALL_APPS.indexOf(appDir()) >= 0 && +callP("fini_actif", "✅ Bouton « On a fini » sur les tablettes élèves, quand tout est rempli (1 = affiché, 0 = masqué)", "number", 1) !== 0;
    /* 30/11/2026, demande de l'enseignant : « On a fini » seulement quand un groupe est choisi sur la tablette (noms du groupe, équipe) ou
       quand la tablette est attribuée à un groupe dans 📡 Leçon en cours ; plus jamais affiché partout. Un message déjà envoyé reste visible (pour l'annuler). */
    if (on && !finiMine()) { var W = callWho(), gi = -1; try { gi = W.cls && window.EPSLC && EPSLC.tabGroup ? EPSLC.tabGroup(W.cls) : -1; } catch (e) {}
      on = !!(W.eq || W.who.length || gi >= 0) && finiPret(W); if (!on && finiVu(W) && !(W.eq || W.who.length || gi >= 0)) on = finiPret(W); }
    if (!on) { if (b) b.style.display = "none"; return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "eps-finib"; b.className = c.className; b.setAttribute("data-eps-a11y-h", "0"); }
    if (b.parentNode !== c.parentNode || b.nextSibling !== c) c.parentNode.insertBefore(b, c);
    if (b.__src !== c.style.cssText) { b.__src = c.style.cssText; b.style.cssText = c.style.cssText; } if (b.style.display) b.style.display = ""; var m = finiMine();
    var nar = innerWidth < 640; stT(b, m ? (m.st === 1 ? "👍" + (nar ? "" : " Vu") : "✅" + (nar ? "" : " Envoyé")) : "✅" + (nar ? "" : " On a fini")); stA(b, "aria-label", m ? "Prévenu : touche pour annuler" : "On a fini"); stTi(b, "Prévenir l'enseignant que la situation est finie"); if (m) { stS(b, "background", "#1E8449"); stS(b, "color", "#fff"); stS(b, "borderColor", "transparent"); stS(b, "fontWeight", "800"); b.__g = 1; } else if (b.__g) { b.__g = 0; b.style.cssText = b.__src || ""; }
    b.onclick = function () { if (window.EPS_VUE_ELEVE) { toastHub("Aperçu : en vue élève, rien n'est envoyé."); return; } var mm = finiMine(), d = devInfo();
      if (mm) { callSet(mm.id, 2); toastHub("Annulé."); finiDraw(); return; }
      var w = callWho(); stPutRaw(KSG, { id: "call|fini|" + d.id, k: "call", fini: 1, app: appDir(), cls: w.cls, who: w.who, eq: w.eq, tab: d.nom || "", lieu: w.lieu || "", motif: "✅ On a fini", at: Date.now(), st: 0, from: d.id });
      try { EPSD.syncOne(KSG); } catch (e) {} toastHub("✅ Ton enseignant est prévenu."); finiDraw(); };
  }
  barReg(finiDraw); setInterval(function () { try { finiDraw(); } catch (e) {} }, 2000);

  /* 👀 « Regardez-moi » (29/11/2026, demande de l'enseignant) : d'un appui (bouton 👀 du bandeau, mode enseignant), toutes les tablettes
     élèves passent sur un écran plein « Regarde ton enseignant », sans bouton, jusqu'à ce qu'il les libère (ou au bout de look_min minutes,
     10). Élément « look » du magasin des signaux (relevé toutes les 8 s avec le signal : aucun autre relevé), toutes les applis. */
  function lookMin() { var v = +callP("look_min", "👀 Regardez-moi : libération automatique après (minutes)", "number", 10); return isFinite(v) && v > 0 ? v : 10; }
  function lookCur() { var c = stLd(KSG).items.look; return c && !c.del && c.on && c.until > Date.now() ? c : null; }
  function lookSet(on) { var d = devInfo(); stPutRaw(KSG, { id: "look", on: on ? 1 : 0, at: Date.now(), until: on ? Date.now() + lookMin() * 60000 : Date.now(), from: d.id }); try { EPSD.syncOne(KSG); } catch (e) {}
    /* ⏸ les minuteurs de la leçon (rotations comprises) s'arrêtent pendant « Regardez-moi » et repartent à la libération (29/11/2026) */
    try { if (window.EPSLC && EPSLC.ctl && EPSLC.ctl.pauseAll) EPSLC.ctl.pauseAll(!!on); } catch (e) {} lookDraw(); }
  function lookDraw() {
    try { var lk = stLd(KSG).items.look; if (lk && lk.on && lk.from === devInfo().id && lk.until <= Date.now()) { lookSet(false); return; } } catch (e) {}
    var c = lookCur(), T = callT() || HUB, el = document.getElementById("eps-look"), b = document.getElementById("eps-lookb"), sl = epsSlot();
    if (T) { if (el) el.remove(); if (!sl || HUB || !isTeacher()) { if (b) b.style.display = "none"; return; }
      var mine = c && c.from === devInfo().id;
      /* 👀 dans le menu 📣 (29/11/2026 : moins d'icônes) ; le bouton du bandeau n'apparaît que pendant « Regardez-moi », pour libérer d'un appui */
      if (!mine) { if (b) b.style.display = "none"; return; }
      if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "eps-lookb"; b.className = "epsb"; var sg = document.getElementById("eps-sigb"); sl.insertBefore(b, sg && sg.parentNode === sl ? sg : sl.firstChild); }
      b.style.display = ""; stT(b, mine ? "👀 Libérer" : "👀"); stTi(b, mine ? "Rendre les tablettes aux élèves" : "Regardez-moi : bloquer les tablettes élèves"); stA(b, "aria-label", b.title);
      b.style.background = mine ? "#B4232B" : ""; b.style.color = mine ? "#fff" : ""; b.style.borderColor = mine ? "transparent" : "";
      b.onclick = function () { lookSet(!mine); toastHub(mine ? "Tablettes libérées." : "👀 Les tablettes affichent « Regarde ton enseignant » (8 s environ)."); }; return; }
    if (b) b.style.display = "none";
    if (!c || window.EPS_VUE_ELEVE || c.from === devInfo().id) { if (el) el.remove(); return; }
    if (el && +el.dataset.at === c.at) return; if (el) el.remove();
    el = document.createElement("div"); el.id = "eps-look"; el.dataset.at = c.at;
    el.style.cssText = "position:fixed;inset:0;z-index:2147483640;background:#14171C;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;font-family:system-ui,sans-serif;touch-action:none;user-select:none";
    el.innerHTML = '<div style="font-size:clamp(4rem,14vw,9rem);line-height:1">👀</div><div style="font-size:clamp(2rem,7vw,4.5rem);font-weight:900">Regarde ton enseignant</div><div style="color:#A9AEB8;font-size:18px">La tablette revient toute seule quand il a fini.</div>';
    ["pointerdown", "click", "touchstart", "keydown"].forEach(function (e) { el.addEventListener(e, function (ev) { ev.stopPropagation(); ev.preventDefault(); }, { passive: false }); });
    document.body.appendChild(el); bip("info");
  }
  barReg(lookDraw); setInterval(function () { try { lookDraw(); } catch (e) {} }, 2000);
  STORES.forEach(function (st) { if (st.key === KSG) { var f2 = st.onChange; st.onChange = function () { try { f2 && f2(); } catch (e) {} try { lookDraw(); finiDraw(); } catch (e) {} }; } });

  /* 📴 Tablettes silencieuses (29/11/2026, demande de l'enseignant) : pendant une leçon lancée, la tablette de l'enseignant signale une
     tablette élève de l'appli ouverte qui s'est montrée dans les 90 dernières minutes mais plus depuis « tab_silence_min » minutes (6 ;
     0 = jamais) : éteinte, en veille, sortie de l'appli ou sans Wi-Fi. Une fois par silence. */
  var tbSil = {};
  setInterval(function () { try { if (!isTeacher() || HUB || document.hidden || !leconEnCours()) return; var mn = +pCommun({ id: "tab_silence_min", sec: "Tablettes", label: "Tablette silencieuse pendant une leçon : prévenir après (minutes, 0 = jamais)", type: "number", def: 6 }); if (!(mn > 0)) return;
      EPSD.syncOne(KTB).then(function () { var V = stLd(KTB), me = devInfo().id, now = Date.now(), L = Object.keys(V.items).map(function (k) { return V.items[k]; }).filter(function (x) { return x && x.id !== me && x.mode !== "enseignant" && x.app === appDir() && x.at && now - x.at > mn * 60000 && now - x.at < 90 * 60000 && tbSil[x.id] !== x.at; });
        if (!L.length) return; L.forEach(function (x) { tbSil[x.id] = x.at; }); bip("info"); toastHub("📴 " + L.map(function (x) { return tabName(x) + " (" + ago(x.at).replace("il y a ", "") + ")"; }).join(", ") + " : plus de nouvelles. Tablette éteinte, en veille ou sans Wi-Fi ?"); }, function () {}); } catch (e) {} }, 60000);
  /* où poser le bouton : la barre commune si elle est vraiment à l'écran ; si un écran plein écran de l'appli la recouvre
     (tablette du coach de Volley, groupes de Badminton, Acrosport, fiche de leçon), le bandeau du haut de cet écran. */
  window.epsCallHost = function () { return callHost(); };
  function callHost() { /* 04/12/2026 : un écran peut réserver la place de « ✋ Enseignant » / « ✅ On a fini » ([data-eps-callhost]) : plus de devinette
       sur la hauteur du bandeau (un bandeau sur plusieurs lignes, téléphone, faisait partir puis revenir le bouton : l'écran grandissait et rétrécissait) */
    var HL = document.querySelectorAll("[data-eps-callhost]"); for (var h = 0; h < HL.length; h++) if (HL[h].getClientRects().length) return HL[h];
    var sl = epsSlot();
    if (sl) { var r = sl.getBoundingClientRect(), t = r.width ? document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2))) : null; if (!r.width && sl.getClientRects().length) return sl; if (t && (sl.contains(t) || (sl.parentNode && sl.parentNode.contains(t)))) return sl; }
    var e = document.elementFromPoint(Math.max(1, innerWidth - 24), 26); if (e && e.id === "eps-callb") e = e.parentNode;
    while (e && e !== document.body && e.nodeType === 1) { if (e.closest && e.closest(".epsd-ov,#eps-sig,#eps-plan,#lc-ico,#lc-det,#ecb")) return null; var q = e.getBoundingClientRect(); if (q.top <= 6 && q.top >= -2 && q.width >= innerWidth * .8 && q.height <= 130 && q.height >= 36 && /flex/.test(getComputedStyle(e).display)) return e; e = e.parentNode; }
    return null; }
  function callSombre(e) { while (e && e.nodeType === 1) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(getComputedStyle(e).backgroundColor || ""); if (m && (m[4] == null || +m[4] > .5)) return (+m[1] * .299 + +m[2] * .587 + +m[3] * .114) < 120; e = e.parentNode; } return false; }
  function callNom(c) { return ((c.who && c.who.length ? c.who.join(", ") : c.eq || c.tab || (c.cls ? "Une tablette · " + c.cls : "Une tablette")) + (c.lieu ? " · " + c.lieu : "")); }
  function callListe() { var L = callAll(); var o = overlay('<h2 style="margin:0 0 8px">✋ Appels des élèves</h2>' + (L.map(function (c) { return '<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #E6E1D6"><div style="flex:1;text-align:left"><b>' + esc(callNom(c)) + '</b><div class="m" style="margin:0">' + esc((NAPP[c.app] || c.app) + (c.cls ? " · " + c.cls : "") + " · " + c.motif + " · " + ago(c.at)) + '</div></div><button class="epsd-b2" data-go="' + esc(c.id) + '">' + (c.st ? "✓ Fait" : "J'y vais") + "</button></div>"; }).join("") || '<p class="m">Aucun appel.</p>') + '<div class="epsd-act"><button data-x>✕ Fermer</button></div>');
    Array.prototype.forEach.call(o.querySelectorAll("[data-go]"), function (b) { b.onclick = function () { var c = stLd(KSG).items[b.dataset.go]; callSet(b.dataset.go, c && c.st ? 2 : 1); o.remove(); callDraw(); if (callAll().length) callListe(); }; }); return o; }
  STORES.forEach(function (st) { if (st.key === KSG) { var f1 = st.onChange; st.onChange = function () { try { f1 && f1(); } catch (e) {} try { callDraw(); } catch (e) {} try { window.dispatchEvent(new CustomEvent("eps-appels")); } catch (e) {} }; } });
  barReg(callDraw); setInterval(function () { try { callDraw(); } catch (e) {} }, 2000); setTimeout(function () { try { callDraw(); } catch (e) {} }, 1200);
  /* les appels en cours, prêts à poser en tête de l'écran de suivi propre à une appli (Escalade, Step) : EPSD.appels.html(dossier).
     Rien quand il n'y a pas d'appel. Les boutons [data-eps-call] sont gérés ici, pour toute la page. */
  function callHtml(app) { var L = callAll().filter(function (c) { return !app || c.app === app; }), now = Date.now(); if (!L.length) return "";
    return '<div data-eps-appels style="display:grid;gap:6px;margin:0 0 10px">' + L.map(function (c) { var mn = Math.max(0, Math.round((now - c.at) / 6e4));
      return '<div style="display:flex;gap:10px;align-items:center;background:#fff;border:2px solid ' + (c.st ? "#1E8449" : "#B4232B") + ';border-radius:12px;padding:8px 10px"><div style="flex:1;min-width:0;text-align:left"><b>✋ ' + esc(callNom(c)) + '</b><div style="font-size:13px;color:#5b6a72">' + esc(c.motif) + " · " + (mn ? mn + " min" : "à l'instant") + (c.st ? " · pris en charge" : "") + '</div></div><button type="button" data-eps-call="' + esc(c.id) + '" data-st="' + (c.st ? 2 : 1) + '" style="min-height:44px;padding:0 16px;border-radius:10px;border:0;font:800 15px system-ui,sans-serif;color:#fff;background:' + (c.st ? "#1E8449" : "#B4232B") + '">' + (c.st ? "✓ Fait" : "J'y vais") + "</button></div>"; }).join("") + "</div>"; }
  document.addEventListener("click", function (e) { var b = e.target && e.target.closest ? e.target.closest("[data-eps-call]") : null; if (!b || !callT()) return; callSet(b.getAttribute("data-eps-call"), b.getAttribute("data-st") === "2" ? 2 : 1); callDraw();
    var bx = b.closest("[data-eps-appels]"); if (bx) bx.outerHTML = callHtml(bx.getAttribute("data-app") || appDir()); try { window.dispatchEvent(new CustomEvent("eps-appels")); } catch (x) {} });
  /* 🏟 Plan des terrains d'un écran de suivi (Volley 3 terrains, Badminton 5, Basket 2 ; demande de l'enseignant, 27/11/2026) :
     EPSD.courts({cfg:1 (bouton « 🏟 Terrains » : fermer / rouvrir), redraw:"nomDeFonctionGlobale", dispo:"ligne"|"vert"|"bad5"|"duo"|"demi4", color, click:"nomDeFonctionGlobale", app, cts:[{n, a, b, sc, sub, etat:"jeu"|"attente"|"libre", al, obs:["nom"…]}]})
     → HTML. bad5 = 2 terrains de chaque côté en parallèle, 1 au centre à la verticale ; 👁 observateurs (obs) : sur le côté des terrains 1, 2, 4, 5,
     sous le terrain 3 (demande de l'enseignant), sous le terrain dans les autres dispositions. Un terrain d'où part un ✋ appel (lieu « Terrain n ») le montre ;
     al = à regarder (le terrain clignote). L'appli fournit seulement ses données ; aucun autre écran, aucune autre ligne. */
  /* bad7 (29/11/2026, demande de l'enseignant, en option dans Badminton) : 3 terrains de chaque côté à l'horizontale (1-2-3 à gauche, 5-6-7 à droite)
     et 1 au centre à la verticale (4), tous de la même taille ; observateurs sur le côté extérieur, sous le terrain 4. */
  function courtsCss7() { if (document.getElementById("eps-ct7-css")) return; var st = document.createElement("style"); st.id = "eps-ct7-css"; var B = ".epsct.bad7";
    st.textContent = B + "{--h:clamp(66px,10vw,118px);grid-template-columns:auto auto auto;grid-template-rows:auto auto auto;justify-content:center;align-items:center}" + B + " .epsct-t{flex:none;min-height:0;box-sizing:border-box;width:calc(2*var(--h) + 10px);height:var(--h)}" +
      [1, 2, 3].map(function (i) { return B + ">:nth-child(" + i + "){grid-column:1;grid-row:" + i + ";flex-direction:row-reverse;justify-content:flex-start}" + B + ">:nth-child(" + (i + 4) + "){grid-column:3;grid-row:" + i + ";flex-direction:row;justify-content:flex-start}"; }).join("") +
      B + ">:nth-child(4){grid-column:2;grid-row:1/span 3;align-items:center}" +
      [1, 2, 3, 5, 6, 7].map(function (i) { return B + ">:nth-child(" + i + ") .epsct-o"; }).join(",") + "{flex-direction:column;flex-wrap:nowrap;max-width:96px}" + B + " .epsct-o span{max-width:92px;overflow:hidden;text-overflow:ellipsis}" +
      B + ">:nth-child(4) .epsct-t{width:var(--h);height:calc(2*var(--h) + 10px)}" + B + ">:nth-child(4) .epsct-o{max-width:calc(var(--h) + 40px)}" +
      B + ">:nth-child(4) .epsct-m{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto 1fr;justify-items:center}" + B + ">:nth-child(4) .epsct-t:before{top:50%;bottom:auto;left:8px;right:8px;border-left:0;border-top:2px dashed var(--ct,#14171C)}" + B + ">:nth-child(4) .epsct-h{flex-wrap:wrap;justify-content:center}" + B + ">:nth-child(4) .epsct-h span{margin-left:0}" +
      "@media (max-width:620px){" + B + " .epsct-bg.v1{display:none}" + B + " .epsct-bg.v2{display:block}" + B + "{grid-template-columns:minmax(0,1fr);grid-template-rows:none}" + B + ">*{grid-column:auto!important;grid-row:auto!important;flex-direction:column!important}" + B + " .epsct-t," + B + ">:nth-child(4) .epsct-t{width:auto;height:auto;min-height:132px}" + B + " .epsct-o{flex-direction:row!important;flex-wrap:wrap!important;max-width:none!important}" +
      B + ">:nth-child(4) .epsct-m{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:none}" + B + ">:nth-child(4) .epsct-t:before{top:34px;bottom:8px;left:50%;right:auto;border-top:0;border-left:2px dashed var(--ct,#14171C)}}";
    document.head.appendChild(st); }
  function courtsCss() { courtsCss7(); if (document.getElementById("eps-ct-css")) return; var st = document.createElement("style"); st.id = "eps-ct-css";
    st.textContent = ".epsct{display:grid;gap:10px;margin:0 0 12px}.epsct.ligne{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));align-items:start}.epsct.duo{grid-template-columns:repeat(2,minmax(0,1fr))}" +
      /* chaque terrain est dans une enveloppe .epsct-w : le terrain + ses 👁 observateurs (.epsct-o), dessous par défaut */
      ".epsct-w{display:flex;flex-direction:column;gap:6px;min-width:0}.epsct-w>.epsct-t{flex:1}.epsct-o{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:center;font:700 12.5px system-ui,sans-serif;color:#14171C}.epsct-o i{font-style:normal}.epsct-o span{background:#fff;border:1.5px solid #E6E1D6;border-radius:999px;padding:2px 8px;white-space:nowrap}" +
      /* badminton : 5 terrains de même taille, 1-2 à gauche, 3 au centre à la verticale, 4-5 à droite ; observateurs sur le côté extérieur des terrains 1, 2, 4, 5 et sous le terrain 3 */
      ".epsct.bad5{--h:clamp(84px,13vw,140px);grid-template-columns:auto auto auto;grid-template-rows:auto auto;justify-content:center;align-items:center}.epsct.bad5 .epsct-t{flex:none;min-height:0;box-sizing:border-box;width:calc(2*var(--h) + 10px);height:var(--h)}" +
      ".epsct.bad5>:nth-child(1){grid-column:1;grid-row:1}.epsct.bad5>:nth-child(2){grid-column:1;grid-row:2}.epsct.bad5>:nth-child(3){grid-column:2;grid-row:1/span 2}.epsct.bad5>:nth-child(4){grid-column:3;grid-row:1}.epsct.bad5>:nth-child(5){grid-column:3;grid-row:2}" +
      ".epsct.bad5>:nth-child(1),.epsct.bad5>:nth-child(2){flex-direction:row-reverse;justify-content:flex-start}.epsct.bad5>:nth-child(4),.epsct.bad5>:nth-child(5){flex-direction:row;justify-content:flex-start}" +
      ".epsct.bad5>:nth-child(1) .epsct-o,.epsct.bad5>:nth-child(2) .epsct-o,.epsct.bad5>:nth-child(4) .epsct-o,.epsct.bad5>:nth-child(5) .epsct-o{flex-direction:column;flex-wrap:nowrap;max-width:96px}.epsct.bad5 .epsct-o span{max-width:92px;overflow:hidden;text-overflow:ellipsis}" +
      ".epsct.bad5>:nth-child(3) .epsct-t{width:var(--h);height:calc(2*var(--h) + 10px)}.epsct.bad5>:nth-child(3) .epsct-o{max-width:calc(var(--h) + 40px)}.epsct.bad5>:nth-child(3){align-items:center}" +
      ".epsct.bad5>:nth-child(3) .epsct-m{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto 1fr;justify-items:center}.epsct.bad5>:nth-child(3) .epsct-t:before{top:50%;bottom:auto;left:8px;right:8px;border-left:0;border-top:2px dashed var(--ct,#14171C)}.epsct.bad5>:nth-child(3) .epsct-h{flex-wrap:wrap;justify-content:center}.epsct.bad5>:nth-child(3) .epsct-h span{margin-left:0}" +
      ".epsct.duo>.epsct-w{flex-direction:row}.epsct.duo>.epsct-w:first-child{flex-direction:row-reverse}.epsct.duo .epsct-o{flex-direction:column;flex-wrap:nowrap;max-width:110px}.epsct.duo .epsct-o span{max-width:104px;overflow:hidden;text-overflow:ellipsis}" +
      /* vert : terrains à la verticale (Volley), répartis sur toute la largeur : chacun au-dessus de sa colonne de détail ; filet à l'horizontale, observateurs dessous */
      ".epsct.vert{--w:clamp(100px,19vw,210px);grid-template-columns:repeat(var(--n,3),minmax(0,1fr));justify-items:center;align-items:start;gap:14px}.epsct.vert .epsct-t{flex:none;min-height:0;box-sizing:border-box;width:var(--w);height:calc(var(--w)*1.55);padding:10px}.epsct.vert .epsct-w{align-items:center;width:100%}.epsct.vert .epsct-o{max-width:100%}" +
      ".epsct.vert .epsct-m{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto 1fr;justify-items:center}.epsct.vert .epsct-t:before{top:calc(50% + 14px);bottom:auto;left:8px;right:8px;border-left:0;border-top:2px dashed var(--ct,#14171C)}.epsct.vert .epsct-h{flex-direction:column;gap:2px}.epsct.vert .epsct-h span{margin-left:0}" +
      ".epsct.vert .epsct-m b{font-size:17px}.epsct.vert .epsct-m i{font-size:30px}" +
      /* terrain fermé par l'enseignant : toujours dessiné à sa place, grisé, sans équipe */
      ".epsct-t.ferme{background:repeating-linear-gradient(135deg,#EFECE6 0 10px,#F7F5F0 10px 20px);border-color:#C9C3B6;border-style:solid;color:#6A6F78;cursor:default}.epsct-t.ferme:before{display:none}.epsct-t.ferme .epsct-h span{background:#14171C;color:#fff}" +
      ".epsct-cfg{display:flex;justify-content:flex-end;margin:0 0 6px}.epsct-cfg button{min-height:40px;padding:0 12px;border-radius:10px;border:1.5px solid #E6E1D6;background:#fff;color:#14171C;font:700 14px system-ui,sans-serif}" +
      /* fond « vrai terrain » : tracé discret, sous le texte ; le terrain de basket prend ses proportions réelles (28 × 15) */
      ".epsct-bg{position:absolute;inset:5px;width:calc(100% - 10px);height:calc(100% - 10px);stroke:var(--ct,#14171C);opacity:.22;pointer-events:none}.epsct-bg *{vector-effect:non-scaling-stroke;stroke-width:1.5px}.epsct-bg [stroke-width]{stroke-width:3px}.epsct-t.sp:before{display:none}.epsct-t.sp>:not(.epsct-bg){position:relative}.epsct-t.ferme .epsct-bg{display:none}" +
      ".epsct-bg.v2{display:none}@media (max-width:620px){.epsct.bad5 .epsct-bg.v1{display:none}.epsct.bad5 .epsct-bg.v2{display:block}}" +
      ".epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball){align-items:center}.epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-t{flex:0 0 auto;width:min(460px,calc(100% - 106px));aspect-ratio:28/15;min-height:0;padding:10px 14px}.epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-o{flex:0 0 96px;max-width:96px}.epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball)>.epsct-w{justify-content:flex-start}.epsct:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-m b{font-size:17px}.epsct:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-m i{font-size:30px}" +
      /* demi4 : 4 demi-terrains de basket (3 contre 3), par paires accolées qui forment 2 terrains ; équipes l'une au-dessus de l'autre */
      ".epsct.demi4{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 16px minmax(0,1fr) minmax(0,1fr);gap:10px 4px;align-items:start}.epsct.demi4>:nth-child(1){grid-column:1}.epsct.demi4>:nth-child(2){grid-column:2}.epsct.demi4>:nth-child(3){grid-column:4}.epsct.demi4>:nth-child(4){grid-column:5}.epsct.demi4>.epsct-w{align-items:flex-start}.epsct.demi4>:nth-child(odd){align-items:flex-end}" +
      ".epsct.demi4 .epsct-t{flex:none;width:100%;max-width:240px;aspect-ratio:14/15;min-height:0;box-sizing:border-box}.epsct.demi4 .epsct-o{max-width:240px;width:100%}.epsct.demi4 .epsct-m{grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto 1fr;justify-items:center}.epsct.demi4 .epsct-m b{font-size:16px}.epsct.demi4 .epsct-m i{font-size:28px}.epsct.demi4 .epsct-h{flex-wrap:wrap}" +
      "@media (max-width:620px){.epsct.demi4{grid-template-columns:repeat(2,minmax(0,1fr))}.epsct.demi4>*{grid-column:auto!important}}" +
      ".epsct-eq{cursor:pointer;text-decoration:underline dotted;text-underline-offset:4px;padding:6px 4px;margin:-6px -4px;border-radius:8px}.epsct-eq:active{background:#14171C14}" +
      "div.epsct-t{cursor:default}.epsct-t{position:relative;display:flex;flex-direction:column;gap:4px;min-height:132px;padding:8px 10px;border-radius:12px;border:3px solid var(--ct,#14171C);background:#fff;color:#14171C;font:inherit;text-align:center;cursor:pointer;overflow:hidden}" +
      ".epsct-t:before{content:'';position:absolute;top:34px;bottom:8px;left:50%;border-left:2px dashed var(--ct,#14171C);opacity:.25}.epsct-t.libre{background:#F5F3EE;border-style:dashed;color:#6A6F78}" +
      ".epsct-h{display:flex;align-items:center;gap:6px;font:800 14px system-ui,sans-serif;position:relative}.epsct-h span{margin-left:auto;font-weight:700;font-size:12px;border-radius:999px;padding:2px 8px;background:#EFECE6;color:#14171C}.epsct-t.jeu .epsct-h span{background:#E3F4E8;color:#1D6B3A}" +
      ".epsct-m{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px;flex:1;position:relative}.epsct-m b{font:800 15px system-ui,sans-serif;overflow-wrap:anywhere}.epsct-m i{font:900 24px system-ui,sans-serif;font-style:normal;background:#fff;padding:0 6px;border-radius:8px;white-space:nowrap}" +
      ".epsct-s{font-size:12.5px;color:#5b6a72;position:relative;background:#ffffffcc;border-radius:6px}.epsct-t.al{border-color:#B4232B;animation:epsctal 1.2s ease-in-out infinite}.epsct-t.call{border-color:#B4232B;background:#FDECEC}" +
      "@keyframes epsctal{50%{box-shadow:0 0 0 5px #B4232B40;border-color:#F3B4B4}}@media (prefers-reduced-motion:reduce){.epsct-t.al{animation:none;box-shadow:0 0 0 4px #B4232B40}}" +
      "@media (max-width:620px){.epsct.bad5,.epsct.duo{grid-template-columns:minmax(0,1fr);grid-template-rows:none}.epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-t{width:100%}.epsct.duo:is(.sp-basket,.sp-ultimate,.sp-handball) .epsct-o{flex:none;max-width:none}.epsct.duo>.epsct-w{flex-direction:column!important}.epsct.duo .epsct-o{flex-direction:row;flex-wrap:wrap;max-width:none}.epsct.bad5>*{grid-column:auto!important;grid-row:auto!important;flex-direction:column!important}.epsct.bad5 .epsct-t,.epsct.bad5>:nth-child(3) .epsct-t{width:auto;height:auto;min-height:132px}.epsct.bad5 .epsct-o{flex-direction:row!important;flex-wrap:wrap!important;max-width:none!important}" +
      ".epsct.bad5>:nth-child(3) .epsct-m{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:none}.epsct.bad5>:nth-child(3) .epsct-t:before{top:34px;bottom:8px;left:50%;right:auto;border-top:0;border-left:2px dashed var(--ct,#14171C)}}";
    document.head.appendChild(st); }
  /* 🚫 terrains fermés (demande de l'enseignant : pouvoir désactiver des terrains) : élément ct|<dossier> du magasin des signaux
     ({off:[numéros]}, relevé toutes les 8 s par toutes les tablettes, aucun autre relevé). EPSD.courtsOff(dossier) → numéros fermés ;
     EPSD.courtsCfg({app, n, color, redraw}) → petite fenêtre : un bouton par terrain. Les applis écartent ces terrains de leurs
     répartitions et de leurs choix ; le terrain reste dessiné à sa place, grisé. */
  function courtsOff(app) { try { var o = stLd(KSG).items["ct|" + (app || appDir())]; return o && !o.del && Array.isArray(o.off) ? o.off.map(Number).filter(function (n) { return n > 0; }) : []; } catch (e) { return []; } }
  /* 🎨 Aspect des terrains (06/12/2026, demande de l'enseignant : « le sol de notre gymnase est bleu », pouvoir changer les couleurs) :
     sol de la salle, sol des terrains, lignes, observateurs affichés ou non ; réglés dans « 🏟 Terrains » au-dessus du plan (EPSD.courtsCfg)
     ou dans 🎛 Paramètres (section « Plan des terrains »). Terrains pleins aux vraies proportions, étiquettes carrées, salle en fond, bureau. */
  var CT_SAL = [["Bleu", "#3A78BD"], ["Bleu foncé", "#23599A"], ["Vert", "#3E8E5E"], ["Gris", "#8A9099"], ["Bois", "#D8B98A"], ["Orange", "#D9793F"]],
    CT_LI = [["Blanc", "#FFFFFF"], ["Jaune", "#F2C230"], ["Noir", "#14171C"]];
  function ctP(id, lab, def) { try { var v = window.EPSP ? EPSP.p({ id: id, sec: "Plan des terrains", label: lab, type: "text", def: def }) : def; v = String(v == null ? def : v).trim(); return v || def; } catch (e) { return def; } }
  function ctLook() { var col = function (v, d) { return /^#[0-9a-f]{6}$/i.test(v) ? v : d; };
    return { sal: col(ctP("terrain_sol_salle", "🏟 Couleur du sol de la salle (#RRVVBB)", "#3A78BD"), "#3A78BD"), tf: col(ctP("terrain_sol", "🏟 Couleur du sol des terrains (#RRVVBB)", "#23599A"), "#23599A"),
      li: col(ctP("terrain_lignes", "🏟 Couleur des lignes des terrains (#RRVVBB)", "#FFFFFF"), "#FFFFFF"), obs: !/^(non|0|aucun)/i.test(ctP("terrain_obs", "🏟 Observateurs à côté des terrains (oui / non)", "oui")),
      bur: (function () { var b = ctP("plan_bureau", "🟥 Plan des terrains : bureau du professeur (bas, haut, ou aucun)", "bas").toLowerCase(); return /aucun|non|^0/.test(b) ? "" : /haut/.test(b) ? "haut" : "bas"; })() }; }
  function ctVars() { try { var L = ctLook(), r = document.documentElement.style; r.setProperty("--eps-tf", L.tf); r.setProperty("--eps-sal", L.sal); r.setProperty("--eps-li", L.li); } catch (e) {} }
  ctVars();
  function courtsCssLook() { if (document.getElementById("eps-ctl-css")) return; var st = document.createElement("style"); st.id = "eps-ctl-css"; var L = ".epsct.look";
    st.textContent = ".epsct-sal{background:var(--sal,#3A78BD);border:3px solid rgba(0,0,0,.22);padding:14px 12px 10px;margin:0 0 12px;background-image:repeating-linear-gradient(0deg,transparent 0 15px,rgba(0,0,0,.05) 15px 16px)}.epsct-sal>.epsct{margin:0}" +
      ".epsct-bur{display:flex;justify-content:center;margin:12px 0 2px}.epsct-bur b{background:#F5F1E6;color:#14171C;border:2px solid #14171C;padding:5px 26px;font:800 13px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}.epsct-bur.haut{margin:0 0 12px}" +
      L + " .epsct-t{background:var(--tf,#23599A);border:2px solid var(--li,#fff);border-radius:0;color:#fff;box-shadow:0 1px 0 rgba(0,0,0,.25)}" + L + " .epsct-t:before{display:none}" +
      L + " .epsct-bg{inset:0;width:100%;height:100%;opacity:.95;stroke:var(--li,#fff)}" + L + " .epsct-bg *{stroke-width:2px}" + L + " .epsct-bg [stroke-width]{stroke:#14171C;stroke-width:5px}" +
      L + " .epsct-h{align-self:flex-start;display:inline-flex;align-items:stretch;gap:0;background:#14171C;color:#fff;font:800 12.5px system-ui,sans-serif;padding:0 0 0 8px;min-height:24px;line-height:24px;border:1px solid #14171C}" +
      L + " .epsct-h span{margin-left:8px!important;border-radius:0;background:#fff;color:#14171C;padding:0 8px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;line-height:24px}" + L + " .epsct-t.jeu .epsct-h span{background:#fff;color:#1D6B3A}" +
      L + " .epsct-m b{background:#fff;color:#14171C;border:1px solid #14171C;padding:3px 9px;justify-self:center;font-size:15px}" + L + " .epsct-m i{background:#14171C;color:#fff;border-radius:0;padding:2px 9px}" +
      L + " .epsct-s{align-self:center;background:rgba(255,255,255,.94);color:#3A3F48;border-radius:0;padding:2px 8px;border:1px solid #C4C8CF}" +
      L + " .epsct-t.libre{background:var(--tf,#23599A);border-style:dashed;color:#fff;opacity:.8}" + L + " .epsct-t.call{background:var(--tf,#23599A);border-color:#fff;outline:4px solid #D24A40;outline-offset:2px}" + L + " .epsct-t.call .epsct-h{background:#D24A40;border-color:#D24A40}" +
      /* 15/12/2026 : terrains en colonne (vert) : « Terrain n » centré et l'état (EN ATTENTE…) sur toute la largeur de l'étiquette, pas décalé */
      L + ".vert .epsct-h{align-self:center;align-items:stretch;text-align:center;padding:0;line-height:22px}" + L + ".vert .epsct-h span{margin:3px 5px 5px!important;text-align:center;line-height:20px}" + L + " .epsct-t.call .epsct-s{background:#D24A40;color:#fff!important;border-color:#D24A40}" +
      L + " .epsct-t.al{outline:4px solid #EE8C2A;outline-offset:2px}" + L + " .epsct-t.ferme{border-radius:0;outline:0}" +
      L + " .epsct-o{color:#fff}" + L + " .epsct-o span{border-radius:0;border:1px solid #14171C;background:#fff;color:#14171C;padding:2px 7px}" +
      /* vraies proportions du badminton (13,40 × 6,10) */
      ".epsct.look.bad5,.epsct.look.bad7{--h:clamp(80px,12.5vw,165px);gap:max(40px,calc(.28*var(--h))) 28px}" + /* 15/12/2026 : terrains un peu plus espacés ; colonnes de côté de même largeur (place des observateurs réservée des deux côtés) → terrains et bureau centrés */
      "@media (min-width:621px){.epsct.look.bad5>:not(:nth-child(3)),.epsct.look.bad7>:not(:nth-child(4)){min-width:calc(2.2*var(--h) + 84px)}}" + /* 15/12/2026 : place sous chaque terrain pour les observateurs */
      ".epsct.look.bad5>:nth-child(3) .epsct-h,.epsct.look.bad7>:nth-child(4) .epsct-h{flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center;margin:0 auto;width:100%;gap:2px}.epsct.look.bad5>:nth-child(3) .epsct-h span,.epsct.look.bad7>:nth-child(4) .epsct-h span{margin:0 auto!important}" + /* étiquette du terrain central centrée (« Terrain 3 » puis « En jeu ») */
      ".epsct-sal .epsct-bur b{background:#C0392B!important;color:#fff!important;border-color:#8E2A20!important}"  /* 15/12/2026 : le bureau de l'enseignant en rouge */ + ".epsct.look.bad5>:nth-child(3),.epsct.look.bad7>:nth-child(4){position:relative}.epsct.look.bad5>:nth-child(3) .epsct-o,.epsct.look.bad7>:nth-child(4) .epsct-o{position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);flex-wrap:nowrap;max-width:none!important;white-space:nowrap}.epsct-sal.c-mid .epsct-bur{margin-top:46px}" + L + " .epsct-m b:empty{visibility:hidden}" + L + " .epsct-t:not(.jeu) .epsct-m i{visibility:hidden}" + ".epsct.look.bad5 .epsct-t,.epsct.look.bad7 .epsct-t{width:calc(2.2*var(--h))}" +
      ".epsct.look.bad5>:nth-child(3) .epsct-t,.epsct.look.bad7>:nth-child(4) .epsct-t{width:var(--h);height:calc(2.2*var(--h))}" +
      "@media (max-width:620px){.epsct.look.bad5 .epsct-t,.epsct.look.bad7 .epsct-t,.epsct.look.bad5>:nth-child(3) .epsct-t,.epsct.look.bad7>:nth-child(4) .epsct-t{width:auto;height:auto}}";
    document.head.appendChild(st); }
  function courtsCfg(o) { o = o || {}; var app = o.app || appDir(), n = Math.max(1, Math.min(20, +o.n || 3)), off = courtsOff(app);
    var ov = overlay('<h2 style="margin:0 0 4px">🏟 Terrains</h2><div data-nb></div><p class="m" style="margin:0 0 10px">Touche un terrain pour le fermer ou le rouvrir.</p><div data-g style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px"></div><div data-look style="margin-top:14px"></div><div class="epsd-act"><button data-x>✕ Fermer</button></div>');
    function draw() { ov.querySelector("[data-g]").innerHTML = Array.apply(null, { length: n }).map(function (x, i) { var k = i + 1, f = off.indexOf(k) >= 0; return '<button type="button" data-k="' + k + '" aria-pressed="' + (!f) + '" style="min-height:64px;border-radius:0;font:800 16px system-ui,sans-serif;border:2px solid ' + (f ? "#C9C3B6" : esc(o.color || "#14171C")) + ";background:" + (f ? "#EFECE6" : "#fff") + ";color:" + (f ? "#6A6F78" : "#14171C") + '">Terrain ' + k + '<br><small style="font-weight:700">' + (f ? "🚫 fermé" : "✓ utilisé") + "</small></button>"; }).join("");
      Array.prototype.forEach.call(ov.querySelectorAll("[data-k]"), function (b) { b.onclick = function () { var k = +b.dataset.k, i = off.indexOf(k); if (i >= 0) off.splice(i, 1); else { if (off.length >= n - 1) { toastHub("Garde au moins un terrain."); return; } off.push(k); }
        off.sort(function (a, c) { return a - c; }); stPutRaw(KSG, { id: "ct|" + app, off: off.slice() }); try { EPSD.syncOne(KSG); } catch (e) {} draw(); try { if (o.redraw && typeof window[o.redraw] === "function") window[o.redraw](); } catch (e) {} try { window.dispatchEvent(new CustomEvent("eps-terrains")); } catch (e) {} }; }); }
    function rd() { ctVars(); try { if (o.redraw && typeof window[o.redraw] === "function") window[o.redraw](); } catch (e) {} }
    var SEGB = "min-height:44px;padding:0 12px;border:1px solid #C4C8CF;border-left-width:0;background:#fff;color:#14171C;font:700 14px system-ui,sans-serif;display:inline-flex;align-items:center;gap:8px;border-radius:0";
    function seg(id, L, cur, cl) { return '<div style="display:flex;flex-wrap:wrap;border-left:1px solid #C4C8CF;margin:4px 0 12px">' + L.map(function (x) { var on = String(cur).toLowerCase() === String(x[1]).toLowerCase(); return '<button type="button" data-set="' + id + '" data-v="' + esc(x[1]) + '" aria-pressed="' + on + '" style="' + SEGB + (on ? ";background:#14171C;color:#fff" : "") + '">' + (cl ? '<i style="display:inline-block;width:16px;height:16px;background:' + esc(x[1]) + ';border:1px solid rgba(0,0,0,.35)"></i>' : "") + esc(x[0]) + "</button>"; }).join("") + "</div>"; }
    function look() { var L = ctLook(), lb = function (t) { return '<div style="font:800 12px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6a72">' + t + "</div>"; };
      var nb = ov.querySelector("[data-nb]"); if (nb) nb.innerHTML = Array.isArray(o.ns) && o.ns.length && /^[A-Za-z_$][\w$]*$/.test(o.setN || "") ? lb("Nombre de terrains") + seg("nb", o.ns.map(function (k) { return [k + " terrains", String(k)]; }), String(n)) : "";
      ov.querySelector("[data-look]").innerHTML = lb("Sol de la salle") + seg("terrain_sol_salle", CT_SAL, L.sal, 1) + lb("Sol des terrains") + seg("terrain_sol", CT_SAL, L.tf, 1) + lb("Lignes") + seg("terrain_lignes", CT_LI, L.li, 1) +
        lb("Observateurs") + seg("terrain_obs", [["Affichés", "oui"], ["Masqués", "non"]], L.obs ? "oui" : "non") + lb("Bureau du professeur") + seg("plan_bureau", [["En bas", "bas"], ["En haut", "haut"], ["Aucun", "aucun"]], L.bur || "aucun");
      Array.prototype.forEach.call(ov.querySelectorAll("[data-set]"), function (b) { b.onclick = function () { var id = b.getAttribute("data-set"), v = b.getAttribute("data-v");
        if (id === "nb") { n = +v; try { window[o.setN](n); } catch (e) {} draw(); look(); return; }
        try { EPSP.set(id, v); } catch (e) {} look(); rd(); }; }); }
    draw(); look(); return ov; }
  /* tracé du terrain en fond, discret (demande de l'enseignant : « un vrai terrain », plus agréable à l'œil) : lignes à la couleur de l'appli,
     dimensions réelles en décimètres ; v = terrain dessiné à la verticale. Le tracé remplace le trait pointillé du filet. */
  var COURT_SVG = {
    basket: [280, 150, '<rect x="2" y="2" width="276" height="146"/><path d="M140 2V148"/><circle cx="140" cy="75" r="18"/>' +
      '<rect x="2" y="50.5" width="58" height="49"/><path d="M60 57a18 18 0 0 1 0 36"/><path d="M2 9H30A67.5 67.5 0 0 1 30 141H2"/><circle cx="15.8" cy="75" r="2.3"/>' +
      '<rect x="220" y="50.5" width="58" height="49"/><path d="M220 57a18 18 0 0 0 0 36"/><path d="M278 9H250A67.5 67.5 0 0 0 250 141H278"/><circle cx="264.2" cy="75" r="2.3"/>'],
    /* demi-terrain du 3 contre 3 (14 × 15 m), panier à gauche ; retourné une fois sur deux pour que deux demi-terrains forment un terrain */
    basket3: [140, 150, '<rect x="2" y="2" width="136" height="146"/><rect x="2" y="50.5" width="58" height="49"/><path d="M60 57a18 18 0 0 1 0 36"/><path d="M2 9H30A67.5 67.5 0 0 1 30 141H2"/><circle cx="15.8" cy="75" r="2.3"/><path d="M138 57a18 18 0 0 0 0 36"/>'],
    /* handball (40 × 20 m) : ligne médiane, deux zones à 6 m, buts de 3 m */
    handball: [400, 200, '<rect x="2" y="2" width="396" height="196"/><path d="M200 2V198"/><path d="M2 25A60 60 0 0 1 62 85V115A60 60 0 0 1 2 175"/><path d="M398 25A60 60 0 0 0 338 85V115A60 60 0 0 0 398 175"/><path d="M2 85V115M398 85V115" stroke-width="5"/>'],
    /* ultimate en salle (40 × 20 m), deux en-buts de 6 m */
    ultimate: [400, 200, '<rect x="2" y="2" width="396" height="196"/><path d="M60 2V198M340 2V198"/>'],
    /* tennis de table (13/12/2026) : table de 2,74 × 1,525 m, filet, ligne médiane (double) */
    tennistable: [274, 153, '<rect x="2" y="2" width="270" height="149"/><path d="M137 0V153" stroke-width="4"/><path d="M2 76.5H272"/>'],
    volley: [180, 90, '<rect x="2" y="2" width="176" height="86"/><path d="M90 2V88" stroke-width="3"/><path d="M60 2V88M120 2V88"/>'],
    badminton: [134, 61, '<rect x="1.5" y="1.5" width="131" height="58"/><path d="M67 1.5V59.5" stroke-width="2.4"/><path d="M47.2 1.5V59.5M86.8 1.5V59.5"/><path d="M1.5 6.1H132.5M1.5 54.9H132.5"/><path d="M9.1 1.5V59.5M124.9 1.5V59.5"/><path d="M1.5 30.5H47.2M86.8 30.5H132.5"/>']
  };
  function courtSvg(sport, v, cls, flip) { var S = COURT_SVG[sport]; if (!S) return "";
    if (flip && !v) return '<svg class="epsct-bg' + (cls ? " " + cls : "") + '" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 ' + S[0] + " " + S[1] + '" fill="none"><g transform="translate(' + S[0] + ' 0) scale(-1 1)">' + S[2] + "</g></svg>";
    return '<svg class="epsct-bg' + (cls ? " " + cls : "") + '" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 ' + (v ? S[1] + " " + S[0] : S[0] + " " + S[1]) + '" fill="none">' + (v ? '<g transform="matrix(0 1 1 0 0 0)">' + S[2] + "</g>" : S[2]) + "</svg>"; }
  function courtsHtml(o) { courtsCss(); courtsCssLook(); o = o || {}; var LK = ctLook(); try { window.EPS_CT_N = Array.isArray(o.cts) ? o.cts.length : 0; } catch (e) {} var C = Array.isArray(o.cts) ? o.cts : [], OFF = o.app ? courtsOff(o.app) : [], dispo = o.dispo === "bad5" && C.length === 5 ? "bad5" : o.dispo === "bad7" && C.length === 7 ? "bad7" : o.dispo === "duo" && C.length === 2 ? "duo" : o.dispo === "vert" ? "vert" : o.dispo === "demi4" && C.length === 4 ? "demi4" : "ligne", LB = { jeu: "en jeu", attente: "en attente", libre: "libre" };
    var appels = {}; try { callAll().forEach(function (c) { var m = /^terrain\s*(\d+)$/i.exec(String(c.lieu || "").trim()); if (m && (!o.app || c.app === o.app)) appels[+m[1]] = c; }); } catch (e) {}
    var fn = /^[A-Za-z_$][\w$]*$/.test(o.click || "") ? o.click : "";
    var rd = /^[A-Za-z_$][\w$]*$/.test(o.redraw || "") ? o.redraw : "";
    /* nom d'équipe touchable : ma / mb (ou obs:[{n, m}]) = noms des élèves → petite fenêtre avec la composition (demande de l'enseignant) */
    function mem(m) { m = (Array.isArray(m) ? m : []).map(function (x) { return String(x || "").trim(); }).filter(Boolean).slice(0, 40); return m.length ? m : null; }
    function eq(n, m) { m = mem(m); return m && n ? '<b class="epsct-eq" role="button" tabindex="0" data-eps-team="' + esc(JSON.stringify({ n: String(n), m: m })) + '">' + esc(n) + "</b>" : "<b>" + esc(n || "") + "</b>"; }
    return (o.cfg && o.app ? '<div class="epsct-cfg"><button type="button" data-eps-a11y-h="0" onclick="EPSD.courtsCfg({app:&quot;' + esc(o.app) + '&quot;,n:' + C.length + ',color:&quot;' + esc(o.color || "#14171C") + '&quot;,redraw:&quot;' + rd + '&quot;' + (Array.isArray(o.ns) && /^[A-Za-z_$][\w$]*$/.test(o.setN || "") ? ",ns:[" + o.ns.map(Number).filter(function (k) { return k > 0; }).join(",") + "],setN:&quot;" + o.setN + "&quot;" : "") + '})">🏟 Terrains' + (OFF.length ? " · " + OFF.length + " fermé" + (OFF.length > 1 ? "s" : "") : "") + "</button></div>" : "") +
      '<div class="epsct-sal' + (dispo === "bad5" || dispo === "bad7" ? " c-mid" : "") + '" style="--sal:' + LK.sal + '">' + (LK.bur === "haut" ? '<div class="epsct-bur haut"><b>Bureau</b></div>' : "") + '<div class="epsct look ' + dispo + (COURT_SVG[o.sport] ? " sp-" + o.sport : "") + '" style="--ct:' + esc(o.color || "#14171C") + ";--tf:" + LK.tf + ";--li:" + LK.li + ";--n:" + C.length + '">' + C.map(function (t, ix) { var sp = !!COURT_SVG[o.sport], vt = dispo === "vert" || (dispo === "bad5" && ix === 2) || (dispo === "bad7" && ix === 3), bg = sp ? ((dispo === "bad5" && ix === 2) || (dispo === "bad7" && ix === 3) ? courtSvg(o.sport, true, "v1") + courtSvg(o.sport, false, "v2") : courtSvg(o.sport, vt, "", dispo === "demi4" && ix % 2 === 1)) : ""; var et = LB[t.etat] ? t.etat : "libre", ap = appels[+t.n];
      if (OFF.indexOf(+t.n) >= 0) return '<div class="epsct-w"><div class="epsct-t ferme"><div class="epsct-h">Terrain ' + (+t.n) + '<span>fermé</span></div><div class="epsct-m"></div></div></div>';
      var tg = fn ? "button" : "div", ob = (Array.isArray(t.obs) && LK.obs ? t.obs : []).map(function (x) { return x && typeof x === "object" ? { n: String(x.n || "").trim(), m: mem(x.m) } : { n: String(x || "").trim(), m: null }; }).filter(function (x) { return x.n; }).slice(0, 8); return '<div class="epsct-w">' + "<" + tg + (fn ? ' type="button"' : "") + ' class="epsct-t ' + et + (sp ? " sp" : "") + (t.al ? " al" : "") + (ap ? " call" : "") + '" data-eps-a11y-h="0"' + (fn ? ' onclick="' + fn + "(" + (+t.n) + ')"' : "") + ">" + bg + '<div class="epsct-h">' + (ap ? "✋ " : "") + "Terrain " + (+t.n) + "<span>" + LB[et] + '</span></div><div class="epsct-m">' + eq(t.a, t.ma) + "<i>" + esc(t.sc || (t.a || t.b ? "–" : "")) + "</i>" + eq(t.b, t.mb) + "</div>" + (ap ? '<div class="epsct-s" style="color:#B4232B;font-weight:800">' + esc(ap.motif) + "</div>" : t.sub ? '<div class="epsct-s">' + esc(t.sub) + "</div>" : "") + "</" + tg + ">" + (ob.length ? '<div class="epsct-o" aria-label="Observateurs du terrain ' + (+t.n) + '">' + (o.obsIco === "" ? "" : '<i aria-hidden="true">' + esc(o.obsIco || "👁") + "</i>") + ob.map(function (x) { return x.m ? '<span class="epsct-eq" role="button" tabindex="0" data-eps-team="' + esc(JSON.stringify({ n: x.n, m: x.m })) + '">' + esc(x.n) + "</span>" : "<span>" + esc(x.n) + "</span>"; }).join("") + "</div>" : "") + "</div>"; }).join("") + "</div>" + (LK.bur === "bas" ? '<div class="epsct-bur"><b>Bureau</b></div>' : "") + "</div>"; }
  /* composition d'une équipe : un appui sur son nom (terrain ou observateurs). Écoute en phase de capture pour ne pas déclencher le terrain lui-même. */
  /* 🙋 07/12/2026 (demande de l'enseignant : « l'appel sur le plan ») : en mode enseignant, la composition ouverte depuis le plan sert d'appel —
     un appui sur un élève le note absent (ou présent) pour aujourd'hui, comme dans l'appel commun (eps.appel.v1) ; le plan se redessine. */
  function teamPop(d) { var m = (d && d.m) || [], T = false, cls = ""; try { T = isTeacher() || document.documentElement.classList.contains("epst-on"); var cc = window.epsCurrentClass && window.epsCurrentClass(); cls = (cc && cc.nom) || ""; } catch (e) {}
    var nm = function (x) { return String(x).replace(/\s*\(absent\)$/, ""); }, isA = function (x) { return /\(absent\)$/.test(x) || (cls && abIs(cls, nm(x))); };
    var o = overlay('<h2 style="margin:0 0 4px">' + esc(d.n || "Équipe") + '</h2><p class="m" style="margin:0 0 10px">' + m.length + " élève" + (m.length > 1 ? "s" : "") + (T && cls ? " · touche un élève pour le noter absent ou présent" : "") + '</p><div data-tp style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:0;border-top:1px solid #C9CDD3;border-left:1px solid #C9CDD3"></div><div class="epsd-act"><button data-x>✕ Fermer</button></div>');
    var draw = function () { o.querySelector("[data-tp]").innerHTML = m.map(function (x, i) { var ab = isA(x); return "<" + (T && cls ? 'button type="button" data-i="' + i + '"' : "div") + ' style="min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:0;border:0;border-right:1px solid #C9CDD3;border-bottom:1px solid #C9CDD3;background:' + (ab ? "#F5F3EE" : "#fff") + ";color:" + (ab ? "#8A9099" : "#14171C") + ';font:700 16px system-ui,sans-serif;padding:4px 8px;text-align:center">' + (ab ? "<s>" + esc(nm(x)) + '</s><small style="font-weight:700;color:#B4232B">absent</small>' : esc(nm(x)) + (T && cls ? '<small style="font-weight:600;color:#1E8449">présent</small>' : "")) + "</" + (T && cls ? "button" : "div") + ">"; }).join(""); };
    draw(); if (T && cls) o.querySelector("[data-tp]").addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (!b) return; var x = m[+b.dataset.i], n = nm(x), A = (abGet(cls) || {}).abs || [], k = nkey(n), was = isA(x);
      A = A.filter(function (y) { return nkey(y) !== k; }); if (!was) A.push(n); abSet(cls, A); m[+b.dataset.i] = n + (was ? "" : " (absent)"); draw();
      try { window.dispatchEvent(new CustomEvent("eps-appel")); ["renderLive", "renderEquipes", "rendre", "render"].some(function (f) { if (typeof window[f] === "function") { try { window[f](); } catch (er) {} return true; } return false; }); } catch (er) {} });
    return o; }
  function teamEvt(e) { var b = e.target && e.target.closest ? e.target.closest("[data-eps-team]") : null; if (!b || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return; e.preventDefault(); e.stopPropagation(); try { teamPop(JSON.parse(b.getAttribute("data-eps-team"))); } catch (x) {} }
  document.addEventListener("click", teamEvt, true); document.addEventListener("keydown", teamEvt, true);
  EPSD.courts = courtsHtml; EPSD.courtsOff = courtsOff; EPSD.courtsCfg = courtsCfg;
  /* 07/12/2026 : réglages du plan utilisables dans l'étape « Salle » de la préparation (eps-lecons.js), sans fenêtre en plus */
  EPSD.courtsUi = { look: ctLook, vars: ctVars, SAL: CT_SAL, LI: CT_LI,
    toggle: function (app, k, n) { app = app || appDir(); var off = courtsOff(app), i = off.indexOf(+k); if (i >= 0) off.splice(i, 1); else { if (off.length >= n - 1) { toastHub("Garde au moins un terrain."); return off; } off.push(+k); }
      off.sort(function (a, c) { return a - c; }); stPutRaw(KSG, { id: "ct|" + app, off: off.slice() }); try { EPSD.syncOne(KSG); } catch (e) {} try { window.dispatchEvent(new CustomEvent("eps-terrains")); } catch (e) {} return off; } };
  EPSD.appels = { html: callHtml, list: function (app) { return callAll().filter(function (c) { return !app || c.app === app; }); }, take: function (id) { var p = callSet(id, 1); callDraw(); return p; }, done: function (id) { var p = callSet(id, 2); callDraw(); return p; }, nom: callNom, ask: callAsk };
  /* ouvre la planche par-dessus la page (cadre), sans quitter la leçon en cours */
  EPSD.planche = function (o) { o = o || {}; var old = document.getElementById("eps-planche"); if (old) old.remove();
    var sp = o.sport || ({ volley: "volley", badminton: "badminton", basket: "basket3", ultimate: "ultimate", handball: "handball" }[appDir()] || ""), f = document.createElement("div"); f.id = "eps-planche"; f.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#F5F3EE";
    f.innerHTML = '<iframe title="Planche tactique" src="' + BASE + "tactique/?embed=1" + (sp ? "&sport=" + encodeURIComponent(sp) : "") + (o.cls ? "&cls=" + encodeURIComponent(o.cls) : "") + '" style="border:0;width:100%;height:100%;display:block"></iframe>'; document.body.appendChild(f); return f; };
  window.addEventListener("message", function (ev) { if (ev.origin === location.origin && ev.data && ev.data.epsPlanche === "close") { var f = document.getElementById("eps-planche"); if (f) f.remove(); } });
  function overviewBtn() {
    var b = document.getElementById("eps-ovw"), sl = epsSlot();
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-ovw"; b.className = "epsb"; b.title = "Vue d'ensemble des classes"; b.setAttribute("aria-label", "Vue d'ensemble des classes"); b.innerHTML = "📊"; b.onclick = overview; var f = document.getElementById("eps-find"); sl.insertBefore(b, f && f.parentNode === sl ? f : sl.firstChild); }
    /* 📊 seulement là où l'on configure (accueil, console), plus dans les applis d'activité (demande de l'enseignant, 29/11/2026) */
    b.style.display = isTeacher() && (HUB || appDir() === "console") ? "" : "none";
  }
  /* 🔓 Quitter le mode enseignant : UN bouton commun, le dernier du bandeau, dans toutes les applis (29/11/2026, demande de l'enseignant :
     avant, cinq boutons différents : « Quitter mode prof », « 🔒 Verrouiller », « 🔒 », « 👟 Mode élève », badge « Mode enseignant »).
     Un appui : sortie propre de l'appli (window.epsTeacherExit) puis mode enseignant commun fermé (eps.teach.until = 0) et page rechargée :
     la tablette revient à « Choisis ta classe ». Les anciens boutons portent data-eps-ownquit et sont masqués en mode enseignant.
     Pas sur l'accueil (il a le sien), ni dans la console (« Verrouiller la console »), ni dans la vue élève. */
  try { var oq = document.createElement("style"); oq.textContent = "html.eps-teach [data-eps-ownquit]{display:none!important}#eps-quitb{font-weight:700}"; (document.head || document.documentElement).appendChild(oq); } catch (e) {}
  function quitBtn() {
    var b = document.getElementById("eps-quitb"), sl = epsSlot(), on = !HUB && !window.EPS_CONSOLE && !window.EPS_VUE_ELEVE && (isTeacher() || hubTeach()); /* Basket, Step, Cross-training, OrienRun, outils : mode enseignant commun seulement */
    if (!on) { if (b) b.style.display = "none"; return; }
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-quitb"; b.className = "epsb"; b.title = "Quitter le mode enseignant (la tablette revient au mode élève)"; b.setAttribute("aria-label", "Quitter le mode enseignant");
      b.onclick = function () { try { if (typeof window.epsTeacherExit === "function") window.epsTeacherExit(); } catch (e) {} try { localStorage.setItem("eps.teach.until", "0"); } catch (e) {} setTimeout(function () { location.reload(); }, 60); }; }
    if (b.parentNode && b.parentNode.id === "eps-navend" && navHost()) { if (b.style.display === "none") b.style.display = ""; navPin(); return; }
    var t = innerWidth < 700 ? "🔓" : "🔓 Quitter"; if (b.textContent !== t) b.textContent = t;
    if (sl && (b.parentNode !== sl || sl.lastElementChild !== b)) sl.appendChild(b);
    if (b.style.display === "none") b.style.display = ""; }
  /* 👥 Classe en cours : UN sélecteur commun, le premier du bandeau, en mode enseignant (29/11/2026, demande de l'enseignant : avant, liste
     déroulante en Volley et Badminton, lien « Ma classe · n élèves ▾ » en Danse, rien ailleurs). Il montre la classe de l'appli
     (window.epsCurrentClass) ; un appui ouvre la liste des classes de l'activité (GATE.classes) : l'appli change de classe par
     window.epsSelectClass(nom) (Volley, Badminton, Danse), sinon on ouvre l'onglet 👥 Classe de l'espace enseignant. Anciens sélecteurs :
     data-eps-ownclass, masqués en mode enseignant. */
  try { var oc = document.createElement("style"); oc.textContent = "html.eps-teach [data-eps-ownclass]{display:none!important}#eps-clsb{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"; (document.head || document.documentElement).appendChild(oc); } catch (e) {}
  function clsPick() { var G = GATE, L = []; try { L = (G && G.classes && G.classes()) || []; } catch (e) {}
    L = L.filter(function (c) { return cmp(c.nom) !== cmp(DEMO_NOM) || window.EPS_SIM; });
    var cur = ""; try { cur = (window.epsCurrentClass && window.epsCurrentClass() || {}).nom || ""; } catch (e) {}
    if (!window.epsSelectClass || !L.length) { try { if (window.EPST && EPST.cur) { EPST.cur.go("cls"); return; } } catch (e) {} }
    /* 🗓 01/12/2026 : classes de l'activité en ce moment d'abord, puis à venir, puis terminées (grisées), avec la remarque de l'emploi du temps */
    var ACO = CK_APP[appDir()], ET = L.map(function (c) { var e = null; try { e = ACO ? actEtat(c.nom, ACO) : null; } catch (er) {} return e; }), RG = { encours: 0, avenir: 1, fini: 2, sans: 3 };
    var IX = L.map(function (c, i) { return i; }).sort(function (x, y) { return (ET[x] ? RG[ET[x].k] : 0) - (ET[y] ? RG[ET[y].k] : 0) || x - y; });
    var o = overlay('<h2 style="margin:0 0 10px">👥 Classe</h2>' + (cur && window.epsAppelOpen ? '<button class="epsd-b2" data-ap style="min-height:52px;font-size:17px;width:100%;margin:0 0 12px;background:#14171C;color:#fff">🙋 Appel du jour · ' + esc(cur) + "</button>" : "") + '<div style="display:grid;gap:8px">' + IX.map(function (i) { var c = L[i], on = cmp(c.nom) === cmp(cur), e = ET[i], hors = e && e.k !== "encours"; return '<button class="epsd-b2" data-ci="' + i + '" style="min-height:52px;font-size:17px;text-align:left;padding:0 14px' + (on ? ";outline:3px solid #14171C" : "") + (hors ? ";opacity:.65" : "") + '">' + (on ? "✓ " : "") + esc(c.nom) + (c.note ? ' <small style="font-weight:500;color:#6A6F78">· ' + esc(c.note) + "</small>" : "") + (e ? ' <small style="font-weight:700;color:' + (hors ? "#8A6D1F" : "#2E7D4F") + '">· ' + esc(e.t) + "</small>" : "") + "</button>"; }).join("") + '</div><div class="epsd-act"><button data-x>Fermer</button>' + (window.EPST && EPST.cur ? '<button data-cl>👥 Gérer les classes</button>' : "") + "</div>");
    Array.prototype.forEach.call(o.querySelectorAll("[data-ci]"), function (b) { b.onclick = function () { var c = L[+b.dataset.ci]; o.remove(); try { window.epsSelectClass(c.nom); } catch (e) {} setTimeout(clsBtn, 50); }; });
    var ap = o.querySelector("[data-ap]"); if (ap) ap.onclick = function () { o.remove(); window.epsAppelOpen(cur); };
    var g = o.querySelector("[data-cl]"); if (g) g.onclick = function () { o.remove(); try { EPST.cur.go("cls"); } catch (e) {} }; }
  function clsBtn() {
    var b = document.getElementById("eps-clsb"), sl = epsSlot(), on = !HUB && !window.EPS_VUE_ELEVE /* 06/12/2026 : aussi dans la console (l'enseignant n'y avait plus aucun choix de classe) */ && (isTeacher() || hubTeach()) && !!GATE && typeof window.epsCurrentClass === "function";
    if (!on) { if (b) b.style.display = "none"; return; }
    if (!b) { if (!sl) return; b = document.createElement("button"); b.type = "button"; b.id = "eps-clsb"; b.className = "epsb"; b.title = "Classe en cours : changer de classe"; b.onclick = clsPick; }
    var cur = null; try { cur = window.epsCurrentClass(); } catch (e) {}
    var t = "👥 " + (cur && cur.nom ? cur.nom : "Classe") + " ▾"; if (b.textContent !== t) b.textContent = t;
    if (sl && (b.parentNode !== sl || sl.firstElementChild !== b)) sl.insertBefore(b, sl.firstChild);
    if (b.style.display === "none") b.style.display = ""; }
  barReg(clsBtn); setInterval(function () { try { clsBtn(); } catch (e) {} }, 300); /* 30/11/2026 : 2 s → 0,3 s, le nom de la classe arrivait une seconde après (n'écrit que si le texte change) */
  barReg(quitBtn); setInterval(function () { try { quitBtn(); } catch (e) {} }, 2000);
  barReg(navPin); setInterval(function () { try { navPin(); } catch (e) {} }, 700); var NPR = 0; addEventListener("scroll", function () { if (NPR) return; NPR = requestAnimationFrame(function () { NPR = 0; try { navPin(); } catch (e) {} }); }, { passive: true, capture: true }); addEventListener("eps-bar", function () { try { navPin(); } catch (e) {} });
  barReg(overviewBtn); setInterval(function () { try { overviewBtn(); } catch (e) {} }, 3000);

  function redock() {
    var hb = document.getElementById("eps-home"); if (!hb && !HUB && document.body) { addHome(); hb = document.getElementById("eps-home"); } if (hb && hb.parentNode && hb.parentNode.id === "eps-navend" && navHost()) hb = null; if (hb && !HUB && (hb.parentNode === document.body || (hb.classList.contains("eps-homei") && epsSlot()))) { var hh = homeHost(); if (hh && (hh.bar || hb.parentNode === document.body)) { hb.remove(); addHome(); } }
    var L = document.querySelectorAll("[data-eps-bar]"); if (L.length < 2) return;
    var sl = epsSlot();
    ["eps-find", "eps-sync", "epsd-pill", "eps-upd", "eps-home"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e && e.parentNode && e.parentNode !== sl && e.parentNode.hasAttribute && e.parentNode.hasAttribute("data-eps-bar")) sl.appendChild(e);
    });
  }
  function init() {
    addCss();
    if (HUB && /[#&]bilans\b/.test(location.hash)) setTimeout(function () { try { history.replaceState(null, "", location.pathname); } catch (e) {} bilans(); }, 900);
    addUpdate();
    applyTeach(); setInterval(applyTeach, 1000);
    setInterval(redock, 800); BARF.unshift(redock); /* 30/11/2026 : bouton Accueil reposé avec les autres boutons de la barre, avant l'affichage (en premier : « Quitter » se range ensuite en dernier) */
    pill = document.createElement("button"); pill.id = "epsd-pill"; pill.type = "button"; pill.onclick = showList;
    var sl = epsSlot(); if (sl) sl.insertBefore(pill, sl.firstChild); else document.body.appendChild(pill);
    if (!HUB) addHome();
    draw();
    setTimeout(sync, 1500);
    /* listes de classes communes (eps-lists.js) : chargé ici s'il ne l'est pas déjà par l'appli */
    var goL = function () { setTimeout(function () { collectLists().then(applyLocal).catch(function () {}); }, 600); setInterval(function () { collectLists().catch(function () {}); }, 5000); };
    try { simBoot(); } catch (e) {} /* 🧪 simulation : bandeau, classe fictive au premier chargement */
    /* leçons communes (eps-lecons.js) : dans les applis d'activité seulement */
    if (!HUB && /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(location.pathname) && !window.EPSLC) { var lc = document.createElement("script"); lc.src = BASE + "eps-lecons.js"; document.head.appendChild(lc); }
    /* 🥇 Partenaire en or (eps-or.js) : toutes les tablettes des applis d'activité (élèves et enseignant), 06/12/2026 */
    if (!HUB && /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(location.pathname) && !window.EPSOR && !document.getElementById("eps-or-js")) { var orj = document.createElement("script"); orj.id = "eps-or-js"; orj.src = BASE + "eps-or.js"; document.head.appendChild(orj); }
    /* ⚡ allègement (29/11/2026) : observations dictées (eps-obs.js) et relevé du référentiel (eps-ref.js) ne servent qu'à l'enseignant :
       chargés seulement en mode enseignant (tout de suite, ou dès qu'il le devient), jamais sur une tablette d'élèves */
    var teachMods = function () { if (HUB || window.EPS_VUE_ELEVE || !(isTeacher() || hubTeach())) return false;
      if (/\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(location.pathname) && !window.EPSOB && !document.getElementById("eps-obs-js")) { var ob = document.createElement("script"); ob.id = "eps-obs-js"; ob.src = BASE + "eps-obs.js"; document.head.appendChild(ob); }
      if (/\/(escalade|relais|volley|badminton|danse|acrosport|orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step|co-eval)\//.test(location.pathname) && !window.EPSREF && !document.getElementById("eps-ref-js")) { var rf = document.createElement("script"); rf.id = "eps-ref-js"; rf.src = BASE + "eps-ref.js"; document.head.appendChild(rf); }
      return true; };
    if (!teachMods()) { var tmI = setInterval(function () { if (teachMods()) clearInterval(tmI); }, 3000); }
    if (window.EPSL) goL(); else { var ls = document.createElement("script"); ls.src = BASE + "eps-lists.js"; ls.onload = goL; document.head.appendChild(ls); }
  }
  /* 📶 Vrai hors ligne (06/12/2026, l'enseignant a vu « site inaccessible » sur des tablettes qui avaient perdu la connexion) :
     1. le navigateur peut effacer les copies d'une tablette quand la place manque : on demande qu'elles soient gardées (navigator.storage.persist) ;
     2. une appli à service worker propre (Acrosport, Escalade, Course d'orientation, CO Course, Terrain) n'était prête hors ligne qu'après une
        ouverture en ligne : depuis l'accueil, avec du réseau, on installe leur service worker (une fois par jour), qui garde leurs fichiers.
     Le reste est dans les service workers (/sw.js et ceux des applis : réseau limité à quelques secondes, puis la copie ; page « Pas de réseau »). */
  (function () { try { if (location.protocol !== "https:" && location.hostname !== "localhost") return; var go = function () {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) navigator.storage.persist().catch(function () {}); }).catch(function () {}); } catch (e) {}
      if (!HUB || !navigator.serviceWorker || !navigator.onLine || window.EPS_VUE_ELEVE) return; var k = "eps.swwarm", d = new Date().toDateString(); try { if (localStorage.getItem(k) === d) return; } catch (e) {}
      ["acrosport", "escalade", "orientation", "co-eval", "terrain"].forEach(function (a, i) { setTimeout(function () { try { navigator.serviceWorker.register(BASE + a + "/sw.js", { scope: BASE + a + "/" }).catch(function () {}); } catch (e) {} }, 4000 + i * 2500); });
      try { localStorage.setItem(k, d); } catch (e) {} };
    if (document.readyState === "complete") setTimeout(go, 1500); else addEventListener("load", function () { setTimeout(go, 1500); }); } catch (e) {} })();
  /* 📥 Ressources hors ligne en Wi-Fi (10/12/2026, demande de l'enseignant : « dès qu'il y a du wifi, les ressources se téléchargent sur la
     tablette, et pas que pour l'acrosport », pour un vrai mode hors ligne). Sur toute page de la suite, tablette élève comprise :
     1. les applis à service worker propre (Acrosport, Escalade, Course d'orientation, CO Course, Terrain) sont installées si elles ne le sont
        pas encore (elles gardent alors leurs fichiers et images) ;
     2. les ressources lourdes listées dans hors-ligne.json (vidéos de l'Acrosport…) qui manquent sur la tablette sont téléchargées une par une,
        sans rien bloquer. Seulement en Wi-Fi : jamais en données mobiles, ni en « économie de données », ni sur un téléphone quand le type de
        réseau est inconnu ; arrêt dès que le réseau change. Relancé à chaque ouverture et au retour du réseau ; une seule page à la fois. */
  (function () { try {
    if (location.protocol !== "https:" && location.hostname !== "localhost") return;
    if (!("caches" in window) || window.EPS_VUE_ELEVE || window.EPS_SIM || /[?&](vue=eleve|sim=1)\b/.test(location.search)) return;
    var busy = 0, LK = "eps.hl.lock";
    function wifi() { if (navigator.onLine === false) return false; var c = navigator.connection;
      if (c && (c.saveData || c.type === "cellular")) return false;
      if ((!c || !c.type) && Math.min(screen.width, screen.height) < 600) return false; return true; }
    function lock() { try { var t = +(localStorage.getItem(LK) || 0); if (Date.now() - t < 90000 && !busy) return false; localStorage.setItem(LK, String(Date.now())); } catch (e) {} return true; }
    function run() {
      if (busy || !wifi() || !lock()) return; busy = 1;
      if (navigator.serviceWorker) ["acrosport", "escalade", "orientation", "co-eval", "terrain"].forEach(function (a, i) { setTimeout(function () { try {
        navigator.serviceWorker.getRegistration(BASE + a + "/").then(function (r) { if (!r || r.scope.indexOf(BASE + a + "/") < 0) return navigator.serviceWorker.register(BASE + a + "/sw.js", { scope: BASE + a + "/" }); }).catch(function () {}); } catch (e) {} }, i * 2000); });
      var todo = [], fait = 0, err = 0, fin = function () { busy = 0; try { localStorage.removeItem(LK); } catch (e) {}
        if (fait && !err) try { toastHub("📥 Ressources enregistrées sur la tablette : prêtes hors ligne ✓"); } catch (e) {} };
      fetch(BASE + "hors-ligne.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
        return Promise.all((j.lots || []).map(function (lot) { return caches.open(lot.cache).then(function (c) {
          return Promise.all((lot.files || []).map(function (f) { var u = new URL(BASE + lot.dir + f, location.origin).href;
            return c.match(u).then(function (h) { if (!h) todo.push([c, u]); }); })); }); }));
      }).then(function next() {
        if (!todo.length || !wifi()) return fin(); lock(); var x = todo.shift();
        return fetch(x[1], { cache: "no-store" }).then(function (r) { if (!r.ok || r.redirected) throw 0; return x[0].put(x[1], r); })
          .then(function () { fait++; }, function () { err++; }).then(next);
      }).catch(fin);
    }
    addEventListener("online", function () { setTimeout(run, 8000); });
    try { if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener("change", function () { setTimeout(run, 8000); }); } catch (e) {}
    var go = function () { setTimeout(run, 20000); }; if (document.readyState === "complete") go(); else addEventListener("load", go);
  } catch (e) {} })();
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
  (function () { function barGo() { barNow(); setTimeout(barNow, 150); setTimeout(barNow, 600); }   /* 🔘 icônes de la barre tout de suite (voir barReg) */
    if (document.readyState !== "loading") barGo(); else document.addEventListener("DOMContentLoaded", barGo); addEventListener("load", barNow);
    /* 30/11/2026 (« des appuis sur des boutons font bouger », « l'ancien style puis le nouveau ») : après un appui, ou quand le mode change
       (classe de <html> : enseignant / élève, vue élève), la barre est remise à jour AVANT l'affichage (micro-tâche) : nom de la classe, boutons
       Accueil / Quitter… n'arrivent plus un par un pendant la seconde qui suit (minuteries de 1,5 à 3 s). */
    var bq = 0; function barSoon() { if (bq) return; bq = 1; Promise.resolve().then(function () { bq = 0; barNow(); }); }
    addEventListener("click", barSoon); addEventListener("eps-bar", barSoon);
    try { new MutationObserver(function () { barSoon(); try { if (window.EPSTIP) EPSTIP.run(document); } catch (e) {} }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    /* une barre d'appli (re)dessinée (CCF, Badminton… redessinent leur en-tête) : boutons communs posés tout de suite, pas un par un */
    try { new MutationObserver(function (M) { for (var i = 0; i < M.length; i++) { var N = M[i].addedNodes; for (var k = 0; k < N.length; k++) { var n = N[k];
        if (n.nodeType === 1 && !(n.id && /^eps-/.test(n.id)) && (n.hasAttribute("data-eps-bar") || (n.querySelector && n.querySelector("[data-eps-bar],header")) || n.tagName === "HEADER")) { barNow(); return; } } } }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} })();
  if (HUB) { var goP = function () { setTimeout(partageDepuisLien, 300); }; if (document.readyState === "complete") goP(); else addEventListener("load", goP); addEventListener("hashchange", partageDepuisLien); }
})();
/* 🔓 Mode enseignant prolongé tant qu'on s'en sert (06/12/2026, remarque de l'enseignant : « j'ai été basculé sur le mode élève » en pleine
   préparation) : le code donne 1 h (Volley, Badminton, Danse, CCF…) ; chaque appui ou frappe repousse la fin à 1 h après ce moment
   (au plus une écriture par 30 s). Jamais dans la 👁 vue élève ; rien si le mode enseignant est déjà fermé. */
(function () { if (/[?&]vue=eleve/.test(location.search)) return; var last = 0;
  function ext() { var n = Date.now(); if (n - last < 30000) return; last = n;
    try { var u = +(localStorage.getItem("eps.teach.until") || 0); if (u > n && u - n < 55 * 60000) localStorage.setItem("eps.teach.until", String(n + 60 * 60000)); } catch (e) {} }
  document.addEventListener("pointerdown", ext, true); document.addEventListener("keydown", ext, true); })();

/* 🔒 Épreuve de CCF (07/12/2026, demande de l'enseignant : « l'élève n'a pas accès à d'autres éléments dont il n'a pas l'autorisation pour le CCF ») :
   une tablette élève entrée dans un CCF ouvert (ccf/, réglage « Tablette gardée sur le CCF ») porte eps.ccf.verrou = {cls, t}. Tant qu'il est là,
   toute autre page de la suite ramène au CCF. Levé par le CCF lui-même (CCF refermé, autre classe, code enseignant) ; sans nouvelle depuis 4 h il tombe. */
(function () { try {
  var v = JSON.parse(localStorage.getItem("eps.ccf.verrou") || "null"); if (!v || !v.t) return;
  if (Date.now() - v.t > 4 * 3600e3) { localStorage.removeItem("eps.ccf.verrou"); return; }
  if (Date.now() < +(localStorage.getItem("eps.teach.until") || 0)) return;
  if (window.EPS_VUE_ELEVE || window.EPS_SIM || /[?&](vue=eleve|sim=1)\b/.test(location.search)) return;
  var m = /^(.*\/eps-autonomie-numerique\/)(.*)$/.exec(location.pathname); if (!m || /^ccf\//.test(m[2])) return;
  location.replace(m[1] + "ccf/");
} catch (e) {} })();
