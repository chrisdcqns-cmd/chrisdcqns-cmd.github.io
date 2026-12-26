/* EPS – Autonomie et numérique : évaluation commune au format Danse / Volley-ball.
   - Grille par degrés (4 degrés par critère, curseur dans le degré), note /20.
   - Auto-positionnement de l'élève : QR code + lien personnel sur sa fiche (#auto=<jeton>), envoi chiffré au dépôt
     (script Google de Danse, clé « dan|<préfixe>… »), code de repli à coller, ou tablette passée en mode élève.
   - Fiches PDF (pdf-lib) : une page paysage par élève, récapitulatif de classe, .zip.
   Deux façons de l'utiliser :
   1) EPSE.create(A) avec un adaptateur A fourni par une appli qui a déjà son évaluation (Badminton…) ;
   2) EPSE.store(o) : évaluation complète gérée ici (données « eps.eval.<appli>.v1 », synchronisées entre tablettes
      par eps-home.js), avec un écran Évaluation ouvert par EPSE.open() (Escalade, Acrosport, OrienRun…).
   Les bibliothèques (vendor/pdf-lib.min.js, jszip.min.js, qrlib.js) sont chargées seulement au premier export. */
(function () {
  /* ⋯ Outils de l'évaluation (14/12/2026, demande de l'enseignant : « simplifier, moins de surcharge visuelle », tablette en portrait) :
     sous 1000 px, la barre de l'évaluation finale garde la façon d'évaluer, la classe et l'évaluation ; Bilans, Export Pronote, Éléments à évaluer,
     Dates, Nouvelle, Dupliquer, Compte dans les notes et 🗑 passent derrière « ⋯ Outils » (un appui les montre, un autre les range ; gardé le temps
     de la session). Les boutons restent à leur place : rien ne change dans leur fonctionnement. */
  /* 👥 Choisir un élève (14/12/2026, demande de l'enseignant : « l'ergonomie des prénoms ou des éléments à la suite » ; pas de défilement pour
     trouver un nom) : sous 781 px, la bande d'élèves qui défilait de côté garde l'avancement, l'élève en cours et « 👥 Tous les élèves » ;
     ce bouton ouvre une fenêtre avec tous les prénoms d'un coup (grille, par groupe s'il y en a, couleur : à évaluer / évalué / absent),
     un appui = l'élève. Les boutons d'origine restent : la fenêtre ne fait que les toucher. */
  (function choixEleve() {
    try { var st = document.createElement("style"); st.id = "epse-chx-css";
      st.textContent = ".epse-chx{display:none}@media(max-width:780px){.epse-host .epse-col{flex-wrap:wrap!important;overflow:visible!important}.epse-host .epse-col>.epse-li:not(.on){display:none!important}.epse-host .epse-col>.epse-prog{flex:1 1 100%}.epse-host .epse-col>.epse-li.on{flex:1 1 auto;max-width:none!important}.epse-chx{display:flex;align-items:center;justify-content:center;flex:1 1 auto;min-height:48px;padding:0 14px;border:1.5px solid #232830;background:#fff;color:#14171C;font:800 15px system-ui,sans-serif;border-radius:4px;cursor:pointer}}" +
        ".epse-pk{position:fixed;inset:0;z-index:2147483500;background:rgba(20,23,28,.55);display:flex;align-items:flex-start;justify-content:center;padding:56px 10px 10px}.epse-pk>div{display:block!important;background:#F4F2EE;width:100%;max-width:760px;max-height:calc(100vh - 70px);overflow:auto;border-radius:4px;box-shadow:0 10px 30px rgba(0,0,0,.3)}" +
        ".epse-pk .hd{position:sticky;top:0;z-index:1;display:flex!important;align-items:center;gap:8px;background:#14171C;color:#fff;padding:8px 10px 8px 14px;font:800 16px system-ui,sans-serif}.epse-pk .hd>span{flex:1 1 auto}.epse-pk .hd>button{display:inline-flex!important;align-items:center;min-height:38px;padding:0 12px;border:1px solid #fff!important;background:transparent!important;color:#fff!important;font:700 14px system-ui,sans-serif;border-radius:3px;visibility:visible!important}" +
        ".epse-pk h4{margin:12px 12px 6px;font:800 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5A6270}.epse-pk .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0;margin:0 12px 6px;border-top:1px solid #D3D6DB;border-left:1px solid #D3D6DB}" +
        ".epse-pk .g button{min-height:52px;padding:6px 10px;border:0;border-right:1px solid #D3D6DB;border-bottom:1px solid #D3D6DB;background:#fff;color:#14171C;text-align:left;font:700 14.5px system-ui,sans-serif;cursor:pointer;border-left:5px solid #E0A33A;border-radius:0}.epse-pk .g button small{display:block;font-weight:600;font-size:12px;color:#6A6F78}" +
        ".epse-pk .g button.ok{border-left-color:#2E7D32}.epse-pk .g button.st{border-left-color:#9AA0A8;color:#6A6F78}.epse-pk .g button.on{background:#232830;color:#fff}.epse-pk .g button.on small{color:#C9CDD3}.epse-pk .lg{display:block!important;width:auto!important;max-width:none!important;margin:4px 12px 12px;font:600 12.5px system-ui,sans-serif;color:#5A6270}";
      (document.head || document.documentElement).appendChild(st); } catch (e) {}
    function pose() { [].forEach.call(document.querySelectorAll(".epse-host .epse-col"), function (c) { if (c.querySelector(".epse-chx") || !c.querySelector(".epse-li")) return;
      var n = c.querySelectorAll(".epse-li").length, b = document.createElement("button"); b.type = "button"; b.className = "epse-chx"; b.textContent = "👥 Tous les élèves (" + n + ")"; c.appendChild(b); }); }
    function ouvre(col) { var old = document.querySelector(".epse-pk"); if (old) old.remove();
      var o = document.createElement("div"); o.className = "epse-pk"; var h = '<div role="dialog" aria-label="Choisir un élève"><div class="hd"><span>Choisir un élève</span><button type="button" data-x>✕ Fermer</button></div>', g = "", L = [];
      [].forEach.call(col.children, function (x) { if (x.tagName === "H3") { if (g) h += '<div class="g">' + g + "</div>"; g = ""; h += "<h4>" + x.textContent.replace(/[<>&]/g, "") + "</h4>"; }
        else if (x.classList.contains("epse-li")) { L.push(x); var sp = x.querySelector("span"), nm = sp ? sp.firstChild && sp.firstChild.textContent : x.textContent, sm = x.querySelector("small");
          g += '<button type="button" data-i="' + (L.length - 1) + '" class="' + ["on", "ok", "st"].filter(function (k) { return x.classList.contains(k); }).join(" ") + '">' + String(nm || "").replace(/[<>&]/g, "") + "<small>" + (sm ? sm.textContent.replace(/[<>&]/g, "") : "") + "</small></button>"; } });
      if (g) h += '<div class="g">' + g + "</div>"; h += '<p class="lg">Orange : à évaluer · vert : évalué · gris : absent ou dispensé</p></div>'; o.innerHTML = h;
      o.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (b) { o.remove(); var x = L[+b.dataset.i]; if (x) x.click(); return; } if (e.target === o || e.target.closest("[data-x]")) o.remove(); });
      document.body.appendChild(o); }
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".epse-chx"); if (!b) return; e.preventDefault(); e.stopPropagation(); ouvre(b.closest(".epse-col")); }, true);
    try { new MutationObserver(function () { pose(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
    setTimeout(pose, 500);
  })();
  (function outilsReplies() {
    var SEL = "[data-phrall],[data-pnall],[data-tab=grille],[data-sesdt],[data-sesnew],[data-sesdup],[data-seshn],[data-sesdel],[data-asesbox]";
    try { var st = document.createElement("style"); st.id = "epse-outils-css";
      /* 26/12/2026 (demande de l'enseignant, « les degrés visibles dès l'ouverture ») : aussi sur grand écran ; Bilans et Export Pronote y restent visibles */
      var SELG = SEL.replace("[data-phrall],[data-pnall],", "") + ",label:has(>select[data-cls])";
      st.textContent = ".epse-sub.epse-ox .epse-oxb{display:inline-flex;align-items:center}.epse-sub.epse-ox.epse-oxo .epse-oxb{background:#232830!important;color:#fff!important;border-color:#232830!important}@media(min-width:1000px){.epse-sub.epse-ox:not(.epse-oxo)>:is(" + SELG + "){display:none!important}}@media(max-width:999px){.epse-sub.epse-ox:not(.epse-oxo)>:is(" + SEL + "){display:none!important}}";
      (document.head || document.documentElement).appendChild(st); } catch (e) {}
    function ouvert() { try { return sessionStorage.getItem("epse.outils") === "1"; } catch (e) { return false; } }
    function pose() { var CT = [].slice.call(document.querySelectorAll(".epse-sub")); [].forEach.call(document.querySelectorAll("[data-asesbox]"), function (z) { var p = z.parentNode; if (p && !z.closest(".epse-sub") && z.children.length) { p.classList.add("epse-sub"); CT.push(p); } }); /* Danse : sa propre barre */
      CT.forEach(function (b) { if (!b.querySelector(SEL)) return; if (!b.classList.contains("epse-ox")) b.classList.add("epse-ox");
      if (b.classList.contains("epse-oxo") !== ouvert()) b.classList.toggle("epse-oxo", ouvert());
      if (!b.querySelector(".epse-oxb")) { var x = document.createElement("button"); x.type = "button"; x.className = "epse-oxb"; x.textContent = "⋯ Outils"; x.title = "Bilans, export Pronote, éléments à évaluer, dates, nouvelle évaluation…";
        var seg = b.querySelector(".epse-seg"); if (seg && seg.nextSibling) b.insertBefore(x, seg.nextSibling); else b.appendChild(x); } }); }
    document.addEventListener("click", function (e) { var x = e.target.closest && e.target.closest(".epse-oxb"); if (!x) return; e.preventDefault(); e.stopPropagation();
      try { sessionStorage.setItem("epse.outils", ouvert() ? "" : "1"); } catch (er) {} pose(); }, true);
    try { new MutationObserver(function () { pose(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
    setTimeout(pose, 500);
  })();

  var SRC = (document.currentScript && document.currentScript.src) || "", BASE = SRC.replace(/eps-eval\.js.*$/, "");
  var DCOL = ["#D24A40", "#EC8C2A", "#7DB443", "#2E8540"], DTINT = ["#fbe3e3", "#fdf0d9", "#eaf5dc", "#def1e5"]; /* 07/12/2026 : rouge, orange, vert clair, vert foncé (demande de l'enseignant) */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nk(s) { return String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " "); }
  function nkey(s) { return nk(s).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" "); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function plusJours(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dIso(s) { return s ? new Date(s + "T12:00").toLocaleDateString("fr-FR") : ""; }
  function dateFR() { return new Date().toLocaleDateString("fr-FR"); }
  function fr(x) { return x == null || isNaN(x) ? "—" : String(Math.round(x * 100) / 100).replace(".", ","); }
  function safe(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, ""); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function h32(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function toast(m) { var t = document.createElement("div"); t.className = "epse-toast"; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
  function download(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function b64e(str) { var b = new TextEncoder().encode(str), s = ""; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64d(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  var TE8 = new TextEncoder();
  function u8b64(u8) { var x = ""; u8.forEach(function (c) { x += String.fromCharCode(c); }); return btoa(x).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64u8(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); }
  function cryptoOk() { return !!(window.crypto && crypto.subtle); }
  async function hmac(cle, msg) { var k = await crypto.subtle.importKey("raw", TE8.encode(cle), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, TE8.encode(msg))); }
  async function aes(k) { return crypto.subtle.importKey("raw", b64u8(k), "AES-GCM", false, ["encrypt", "decrypt"]); }
  async function chiffrer(k, obj) { var iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, await aes(k), TE8.encode(JSON.stringify(obj)))), o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return u8b64(o); }
  async function dechiffrer(k, x) { var b = b64u8(x), pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, await aes(k), b.slice(12)); return JSON.parse(new TextDecoder().decode(pt)); }
  function sidDe(url) { var m = /^https:\/\/script\.google\.com\/macros\/s\/([^/]+)\/exec$/.exec(url || ""); return m ? m[1] : ""; }
  function urlScript(sid) { return /^https:\/\//.test(sid) ? sid : "https://script.google.com/macros/s/" + sid + "/exec"; }
  function jsonpGet(url, params) { return new Promise(function (res) { var cb = "epseCb" + Date.now() + Math.floor(Math.random() * 1e4), sc = document.createElement("script"), t;
    var fin = function (d) { clearTimeout(t); try { delete window[cb]; } catch (e) {} sc.remove(); res(d); }; window[cb] = fin; sc.onerror = function () { fin(null); }; t = setTimeout(function () { fin(null); }, 15000);
    params.callback = cb; sc.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + Object.keys(params).map(function (k) { return k + "=" + encodeURIComponent(params[k]); }).join("&"); document.head.appendChild(sc); }); }
  function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function loadJs(src) { return new Promise(function (ok, ko) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  async function libs() { if (!window.PDFLib) await loadJs(BASE + "vendor/pdf-lib.min.js"); if (!window.JSZip) await loadJs(BASE + "vendor/jszip.min.js"); if (!window.QRLib) await loadJs(BASE + "vendor/qrlib.js"); }
  /* 📏 Répartition des points dans les degrés (demande de l'enseignant, 28/11/2026 : « le haut du degré 2 ne doit jamais donner la même note que le bas
     du degré 3 ») : chaque degré couvre une plage en % des points du critère, avec un écart entre deux degrés (valeurs de Badminton) ; paramètre
     « eval_bandes » (🎛 Paramètres → Notes et évaluation), 4 lignes « début-fin ». Part des points = début + position × (fin − début).
     Volley, Badminton, Relais ont leurs propres plages (déjà avec écart) ; Danse reprend les valeurs d'Additio. */
  var BANDES0 = ["0-20", "25-45", "50-70", "75-100"];
  function bandes() { var L = BANDES0; try { if (window.EPSP && EPSP.p) L = EPSP.p({ id: "eval_bandes", sec: "Notes et évaluation", label: "Part des points par degré, en % (« début-fin », du degré 1 au degré 4 ; laisse un écart entre deux degrés)", type: "list", fixed: 4, def: BANDES0 }) || BANDES0; } catch (e) {}
    var B = [0, 1, 2, 3].map(function (i) { var m = /(\d+(?:[.,]\d+)?)\D+(\d+(?:[.,]\d+)?)/.exec(String(L[i] || "")), d = /(\d+)\D+(\d+)/.exec(BANDES0[i]); var a = m ? +m[1].replace(",", ".") : +d[1], b = m ? +m[2].replace(",", ".") : +d[2]; a = Math.max(0, Math.min(100, a)); b = Math.max(a, Math.min(100, b)); return [a, b]; });
    return B; }
  function partPts(d, pos) { var b = bandes()[Math.max(0, Math.min(3, Math.round(+d)))], p = pos == null || !isFinite(+pos) ? .5 : Math.max(0, Math.min(1, +pos)); return (b[0] + p * (b[1] - b[0])) / 100; }
  function posLbl(d, pos) { return pos < .2 ? "au début du niveau" : pos < .45 ? "plutôt au début" : pos < .7 ? "au milieu" : pos < .9 ? "bien avancé" : d === 3 ? "au top" : "presque au niveau suivant"; }
  /* envoi automatique : script Google de Danse (réglé dans Danse, ou propre à l'appli) */
  function envoiDanse() { var R = ((jget("danse-eps-v1", {}) || {}).reglages) || {}; return { url: (R.envoiUrl || "").trim(), key: (R.envoiCle || "").trim() }; }

  /* ---------------- styles communs (charte) ---------------- */
  function css(col) {
    if (document.getElementById("epse-css")) return;
    var st = document.createElement("style"); st.id = "epse-css";
    st.textContent = [
      ".epse-gw{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:0;background:#fff;border:1px solid #D3D6DB;align-items:start}.epse-gl{min-width:0;border-right:1px solid #D3D6DB}.epse-gf{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #D3D6DB}.epse-gf .epse-seg{background:none;padding:0;gap:0;border-radius:0}.epse-gf .epse-seg button{border:1px solid #C9CDD3;background:#fff;border-radius:0;min-height:42px;padding:0 16px;font:600 15px system-ui,sans-serif;margin-right:-1px}.epse-gf .epse-seg button.on{background:#232830;color:#fff;border-color:#232830}.epse-glg{display:inline-flex;align-items:center;gap:5px;font-size:13px;color:#3A4048}.epse-glg i{width:13px;height:13px;display:inline-block}",
      ".epse-gt-w{overflow:auto;max-height:calc(100vh - 230px)}.epse-gt{border-collapse:collapse;width:100%;font-size:15px}.epse-gt th{position:sticky;top:0;z-index:1;background:#fff;font-weight:600;font-size:14px;padding:8px 6px;border-bottom:1px solid #D3D6DB;vertical-align:bottom;text-align:center;min-width:92px}.epse-gth{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;max-width:150px;margin:0 auto}.epse-gt th small{display:block;font-size:11px;color:#6B727C;letter-spacing:.05em;text-transform:uppercase}.epse-gt th.l,.epse-gt td.l{text-align:left;min-width:190px;white-space:nowrap}.epse-gt td{border-top:1px solid #E3E5E8;padding:0;height:46px}.epse-gt td.l{padding:0 10px}.epse-gt td.l span{display:inline-block;width:26px;color:#8A9099;font-size:13px}",
      ".epse-gt td.gd{text-align:center;font-weight:700;cursor:pointer;border-left:2px solid #fff;color:#9AA0A8}.epse-gt td.gd.d1{background:linear-gradient(160deg,#EE7A70,#D24A40);color:#fff}.epse-gt td.gd.d2{background:linear-gradient(160deg,#F8B567,#EC8C2A);color:#3A2406}.epse-gt td.gd.d3{background:linear-gradient(160deg,#B8DD80,#8FC653);color:#1F3A0C}.epse-gt td.gd.d4{background:linear-gradient(160deg,#5DAE6A,#2E8540);color:#fff}.epse-gt td.gd.sel{box-shadow:inset 0 0 0 3px #14171C}.epse-gt tr.on td{border-top:2px solid #6A3FA0;border-bottom:2px solid #6A3FA0}.epse-gt td.gn{text-align:center;font-weight:800;font-size:17px;min-width:80px}.epse-gt tr.st td.gd{background:#F2F3F5;color:#8A9099;font-weight:500}",
      ".epse-gr{position:sticky;top:60px;padding:0 0 0}.epse-gh{padding:14px 16px;border-bottom:1px solid #D3D6DB}.epse-gh small{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#5B626C;font-weight:700}.epse-gh b{display:block;font-size:22px;margin:4px 0 2px}.epse-gh span{color:#5B626C;font-size:14px}.epse-gs{padding:14px 16px 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5B626C;font-weight:700}",
      ".epse-gdeg{display:grid;grid-template-columns:repeat(4,1fr);margin:0 16px;border:1px solid #14171C}.epse-gdeg button{min-height:74px;border:0;color:#fff;font:600 14px system-ui,sans-serif;border-radius:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}.epse-gdeg button b{font-size:22px}.epse-gdeg .d1{background:linear-gradient(160deg,#EE7A70,#D24A40)}.epse-gdeg .d2{background:linear-gradient(160deg,#F8B567,#EC8C2A);color:#3A2406}.epse-gdeg .d3{background:linear-gradient(160deg,#B8DD80,#8FC653);color:#1F3A0C}.epse-gdeg .d4{background:linear-gradient(160deg,#5DAE6A,#2E8540)}.epse-gdeg button.on{box-shadow:inset 0 0 0 4px #14171C}.epse-gdeg button:disabled{opacity:.4}",
      ".epse-gpos{display:grid;grid-template-columns:repeat(3,1fr);margin:10px 16px 0;border:1px solid #C9CDD3}.epse-gpos button{min-height:48px;border:0;border-right:1px solid #C9CDD3;background:#fff;font:600 16px system-ui,sans-serif;border-radius:0;cursor:pointer}.epse-gpos button:last-child{border-right:0}.epse-gpos button.on{background:#232830;color:#fff}.epse-gdesc{margin:14px 16px 0;border:1px solid #D3D6DB;border-left:6px solid;padding:10px 14px}.epse-gdesc p{margin:6px 0 0;font-size:15px;line-height:1.45}",
      ".epse-grm{display:block;width:calc(100% - 32px);margin:0 16px;min-height:80px;border:1px solid #C9CDD3;border-radius:0;padding:10px;font:15px system-ui,sans-serif;box-sizing:border-box}.epse-gft{display:flex;align-items:center;gap:8px;padding:12px 16px;border-top:1px solid #D3D6DB;margin-top:16px;color:#6B727C;font-size:14px}.epse-gft button{min-height:44px;padding:0 16px;border:1px solid #C9CDD3;background:#fff;font:700 15px system-ui,sans-serif;border-radius:3px;cursor:pointer}.epse-gft button.p{background:#6A3FA0;color:#fff;border-color:#6A3FA0}.epse-gft button:disabled{opacity:.4}",
      "@media(max-width:1000px){.epse-gw{grid-template-columns:1fr}.epse-gl{border-right:0}.epse-gr{position:static;border-top:1px solid #D3D6DB}}",
      ".epse-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#14171C;color:#fff;padding:12px 18px;border-radius:12px;font:700 15px system-ui,sans-serif;z-index:2147483600;box-shadow:0 8px 24px #0004}",
      ".epse{position:fixed;inset:0;z-index:2147482000;background:#F5F3EE;overflow:auto;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C;-webkit-overflow-scrolling:touch}",
      ".epse-bar{position:sticky;top:0;z-index:2;background:#14171C;color:#fff;box-shadow:inset 0 -4px 0 var(--app);padding:12px 18px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}",
      ".epse-bar .ei{width:36px;height:36px;border-radius:10px;background:var(--app);display:grid;place-items:center;flex:none}.epse-bar .ei svg{width:22px;height:22px}",
      ".epse-bar b{font-size:20px;font-weight:800}.epse-bar small{color:#A9AEB8;font-weight:600;font-size:14px;flex:1}",
      ".epse-bar button,.epse-bar select{height:40px;border-radius:10px;border:1.5px solid #3A3F47;background:transparent;color:#D5D8DE;font:700 14px system-ui,sans-serif;padding:0 12px}",
      ".epse-bar select option{color:#14171C}",
      ".epse-bar select,.epse-bar button{width:auto!important;max-width:45%;flex:none;margin:0}",
      ".epse-tabs{display:flex;gap:6px;padding:0 18px;background:#14171C}.epse-tabs button{border:0;background:transparent;color:#B9BEC7;font:700 15px system-ui,sans-serif;padding:10px 16px;border-radius:10px 10px 0 0}.epse-tabs button.on{background:var(--app);color:#fff}",
      ".epse-in{max-width:1100px;margin:0 auto;padding:16px 18px 60px}",
      ".epse-card input[type=checkbox],.epse input[type=checkbox]{width:22px!important;height:22px!important;min-height:0!important;margin:0 6px 0 0;vertical-align:middle;accent-color:var(--app)}.epse-card label,.epse-sub label{display:inline-flex;align-items:center;gap:6px;width:auto;font-weight:700}.epse-card input[type=date]{width:auto!important;display:inline-block}",
      ".epse-host .epse-in{padding:8px 0 40px}.epse-sub{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 6px}.epse-sub button{height:40px;border-radius:10px;border:2px solid #E2DDD2;background:#fff;font:800 14px system-ui,sans-serif;padding:0 14px;cursor:pointer}.epse-sub button.on{background:var(--app);border-color:var(--app);color:#fff}.epse-sub select{height:40px;border-radius:10px;border:2px solid #E2DDD2;padding:0 10px;font:700 14px system-ui,sans-serif;margin-left:6px}",
      ".epse-card{background:#fff;border:1px solid #E6E1D6;border-radius:16px;padding:14px 16px;margin:0 0 14px;box-shadow:0 1px 0 #E6E1D6}",
      ".epse-card h2{margin:0 0 10px;font-size:18px}.epse-mut{color:#6A6F78;font-size:14px}",
      ".epse-btn{height:44px;border-radius:12px;border:2px solid #E2DDD2;background:#FBFAF7;font:800 15px system-ui,sans-serif;color:#14171C;padding:0 14px;cursor:pointer}",
      ".epse-btn.p{background:var(--app);border-color:var(--app);color:#fff}.epse-btn:disabled{opacity:.45}",
      ".epse-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}",
      ".epse-chips{display:flex;flex-wrap:wrap;gap:8px}.epse-chip{min-height:44px;padding:6px 12px;border-radius:12px;border:2px solid #E6E1D6;background:#fff;font:700 15px system-ui,sans-serif;text-align:left;cursor:pointer}",
      ".epse-chip.ok{border-color:#2e9e5b;background:#EEF8F1}.epse-chip small{display:block;color:#6A6F78;font-weight:600;font-size:12px}",
      ".epse-crit{border:1px solid #E6E1D6;border-radius:14px;padding:10px;margin:0 0 12px;background:#fff}",
      ".epse-ch{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin:0 0 8px}.epse-ch b{font-size:16px}.epse-ch span{color:var(--app);font-weight:800;font-size:13px}",
      ".epse-degs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.epse-degs>*{min-width:0}@media(max-width:700px){.epse-degs{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      /* éditeur de grille : il s'affiche aussi hors de .epse (onglet Évaluation des applis) : ses champs portent leurs propres styles, sinon les zones de texte gardent leur largeur d'origine et le degré 4 sort de l'écran */
      ".epse-ged textarea,.epse-ged input[type=text]{box-sizing:border-box;min-width:0;max-width:100%;border:2px solid #E6E1D6;border-radius:10px;padding:8px 10px;font:500 14px/1.35 system-ui,sans-serif;background:#FBFAF7;color:#14171C}.epse-ged textarea{display:block;width:100%;margin:2px 0 6px;resize:vertical;min-height:4.6em;field-sizing:content}.epse-ged .epse-crit>input[type=text]{display:block;width:100%}.epse-ged .epse-degs small{display:block}@media(max-width:860px){.epse-ged .epse-degs{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      ".epse-deg{display:flex;flex-direction:column;justify-content:flex-start;border:2px solid #E6E1D6;border-radius:12px;background:#fff;padding:8px;text-align:left;font:500 13px/1.35 system-ui,sans-serif;color:#14171C;cursor:pointer;min-height:70px}",
      ".epse-deg b{display:block;font-size:13px;color:var(--dc);margin-bottom:3px}.epse-deg.on{border-color:var(--dc);background:var(--dt)}",
      ".epse-deg .me{display:inline-block;margin-left:6px;border:1.5px solid var(--app);color:var(--app);border-radius:6px;padding:0 5px;font-size:11px;font-weight:800}",
      ".epse-intra{display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap}.epse-intra input[type=range]{flex:1;min-width:180px;accent-color:var(--dc)}",
      ".epse-prog{display:flex;gap:6px;align-items:center;margin:4px 0 14px}.epse-prog i{flex:1;height:8px;border-radius:4px;background:#E6E1D6}.epse-prog i.ok{background:var(--app)}.epse-prog i.on{background:var(--app);opacity:.45}.epse-prog span{flex:none;font-weight:800;color:#6A6F78;margin-left:8px}",
      ".epse-nav{display:flex;justify-content:space-between;gap:12px;margin:16px 0 40px}.epse-nav .epse-btn{height:54px;font-size:17px;min-width:160px}.epse-nav .epse-btn[disabled]{opacity:.45}",
      ".epse-ri{display:flex;justify-content:space-between;gap:12px;width:100%;text-align:left;background:#fff;border:2px solid #E6E1D6;border-left:8px solid var(--dc);border-radius:12px;padding:12px 14px;margin:8px 0;font:inherit;cursor:pointer}.epse-ri b{color:var(--dc);white-space:nowrap}",
      ".epse textarea,.epse input[type=text],.epse input[type=date],.epse input[type=password],.epse select.f{width:100%;border:2px solid #E6E1D6;border-radius:12px;padding:10px 12px;font:500 15px system-ui,sans-serif;background:#FBFAF7}",
      ".epse input[type=date]{width:auto}",
      ".epse table,.epse-card table{border-collapse:collapse;width:100%;font-size:14px}.epse th,.epse td,.epse-card th,.epse-card td{border-bottom:1px solid #EEE9DF;padding:7px 8px;text-align:center}.epse th.l,.epse td.l,.epse-card th.l,.epse-card td.l{text-align:left}",
      ".epse-d{display:inline-block;min-width:28px;padding:2px 6px;border-radius:7px;color:#fff;font-weight:800;font-size:12px}.epse-d.e{background:#fff;border:1.8px solid;}",
      ".epse-note{font-size:28px;font-weight:900}",
      /* Évaluation finale (27/11/2026, modèle Danse) : 3 modes, colonne d'élèves à gauche, fiche à droite ; saisie rapide par critère / par groupe */
      ".epse-seg{display:inline-flex;gap:4px;background:#ECE8DF;border-radius:12px;padding:4px;flex-wrap:wrap}.epse-seg button{height:42px;border:0;border-radius:9px;background:transparent;font:700 14px system-ui,sans-serif;color:#4A4F57;padding:0 12px;cursor:pointer;white-space:nowrap}.epse-seg button.on{background:#fff;color:#14171C;box-shadow:0 1px 2px rgba(0,0,0,.12)}",
      ".epse-two{display:grid;grid-template-columns:250px minmax(0,1fr);gap:14px;align-items:start}.epse-two>*{min-width:0}",
      ".epse-col{position:sticky;top:8px;max-height:calc(100vh - 150px);overflow:auto;background:#fff;border:1px solid #E6E1D6;border-radius:16px;padding:6px;-webkit-overflow-scrolling:touch}.epse-host .epse-col{top:118px;max-height:calc(100vh - 136px)}",
      ".epse-col h3{margin:10px 8px 2px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#8A8F98}",
      ".epse-li{display:flex;align-items:center;gap:8px;width:100%;min-height:50px;border:0;border-radius:11px;background:transparent;text-align:left;font:700 15px system-ui,sans-serif;color:#14171C;padding:5px 8px;cursor:pointer}.epse-li.on{background:color-mix(in srgb,var(--app) 13%,#fff)}",
      ".epse-li i{flex:none;width:9px;height:9px;border-radius:50%;background:#D9D5CB}.epse-li.ok i{background:#2e9e5b}.epse-li.st i{background:#8A8F98}.epse-li>span:not(.eps-apc){flex:1;min-width:0}.epse-li>.eps-apc{flex:none;margin-left:0!important}.epse-li small{display:block;color:#6A6F78;font-weight:600;font-size:12px}",
      "@media(max-width:780px){.epse-two{grid-template-columns:minmax(0,1fr)}.epse-col,.epse-host .epse-col{position:static;max-height:none;display:flex;gap:4px;overflow-x:auto}.epse-col h3{display:none}.epse-li{flex:none;width:auto;max-width:190px}}",
      ".epse-ql{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid #F0ECE3;padding:7px 0}.epse-ql:first-child{border-top:0}.epse-ql>b{flex:1 1 150px;min-width:0;font-size:15px}.epse-ql.off{opacity:.5}.epse-ql>span:last-child{flex:none;min-width:64px;text-align:right;font-weight:800}",
      ".epse-q{position:relative;width:52px;height:44px;border-radius:11px;border:2px solid var(--dc);background:#fff;color:var(--dc);font:800 15px system-ui,sans-serif;cursor:pointer}.epse-q.on{background:var(--dc);color:#fff}.epse-q:disabled{cursor:default}.epse-q u{position:absolute;top:-9px;right:-7px;font-size:14px;text-decoration:none}",
      ".epse-ap .ap-in{max-width:820px;margin:0 auto;padding:16px 16px 40px}.epse-ap h1{font-size:22px;margin:0 0 8px}",
      ".epse-code{font:700 14px ui-monospace,monospace;word-break:break-all;background:#F1EFE8;border-radius:10px;padding:10px;margin:10px 0}",
      ".epse-spin{width:42px;height:42px;border-radius:50%;border:5px solid #E6E1D6;border-top-color:var(--app);animation:epsespin 1s linear infinite;margin:10px auto}@keyframes epsespin{to{transform:rotate(360deg)}}",
      "body.epse-lock>*:not(.epse):not(.epse-toast):not(script){display:none!important}"
    ].join("\n");
    document.head.appendChild(st);
  }

  /* =====================================================================
     Moteur : auto-positionnement + PDF pour un adaptateur A
     A = { app, nom, ca, color, icon, pfx (2 lettres), code ('BAD1'), url,
           grid() → {criteres:[{id, afl, nom, but, nomEl, butEl, desc:[4], descEl:[4], max}], degres:[4], degresEl:[4]},
           classes() → [{nom, eleves:[E]}], name(E) → {nom, prenom},
           prof(cr, E) → {d, pos, pts} | null,  note(E) → nombre | null,  absent(E) → '' | 'ABS' | 'DISP',
           comment(E), extras(c, E) → [texte], getAp(E), setAp(E, ap) (puis enregistre),
           settings() → {apOuvert, apJusqua, envoiUrl, envoiCle}, setSettings(o),
           isTeacher(), unlock() → Promise, changed() (réaffichage) }
     ===================================================================== */
  /* ================= 👥 Coévaluation entre élèves (commune à toutes les activités, Volley et Danse compris) =================
     L'enseignant crée SA grille de coévaluation par activité (ou choisit de reprendre la grille d'évaluation) : elle ne dépend pas de l'évaluation finale.
     Magasin eps.coeval.v1 (cv|), synchronisé :
       g|<appli>                    {k:"g", app, on:0|1, src:"own"|"eval", crit:[{id:"k…", nom, desc:["","","",""]}]}   grille et ouverture aux élèves
       <appli>|<classe>|<clé élève> {k:"co", app, cls, n, by:{<clé observateur>:{n, g:"own"|"eval", ev:{critère:{d, pos}}, t}}}   observations reçues
     Côté élève : ressource commune « 👥 J'observe un camarade » de l'écran « Choisis ta classe » (seulement si la grille est ouverte) : classe, « Je suis »,
     « J'observe », un critère par écran, récapitulatif. Côté enseignant : EPSE.coeval.edit({app, nom, color, cls}) (action de l'onglet Évaluation, carte 🙋).
     Niveaux par défaut réglables (paramètre co_niveaux). Lu aussi par le référentiel (eps-ref.js). */
  var KCO = "eps.coeval.v1", CODIR = { esc: "escalade", rel: "relais", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ori: "orientation", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate", step: "step" };
  var ARCH0_FIN = "2026-12-15", ARCH0_NOM = "Évaluation déjà enregistrée";
  /* 📅 Début et fin d'une évaluation, ↩ reprise (01/12/2026, demande de l'enseignant : « un début et une fin de l'évaluation, que je puisse reprendre », et
     « tout communique » : chaque évaluation a son relevé pour le carnet de notes, daté de son début, sous « sn|<année>|<appli>|<classe>|<id> »). */
  function sesId0() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function jourIso() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  /* relevé de la classe sans évaluation (ancien rangement) → relevé de l'évaluation « to » (quand elle part dans la liste des anciennes) ; sinon nom et dates mis à jour */
  function relMove(app, appNom, cls, to, it) { var R = window.EPSREF; if (!R || !R.one || !R.put || !to) return; try { var an = R.annee(), base = "sn|" + an + "|" + app + "|" + R.ck(cls), o = R.one(base + "|" + to), lg = R.one(base);
      if (!o && lg && !lg.del) { o = JSON.parse(JSON.stringify(lg)); o.id = base + "|" + to; if (R.del) R.del(base); }
      if (!o || o.del) return; o.ev = to; o.nom = String(appNom || app) + (it && it.nom ? " · " + it.nom : ""); if (it && it.d) o.d0 = it.d; if (it && it.fin) o.d = it.fin; if (it && "hn" in it) { if (it.hn) o.hn = 1; else delete o.hn; } R.put(o); } catch (e) {} }
  /* ⧉ Dupliquer · 📒 Compter dans les notes (01/12/2026, demande de l'enseignant, toutes les applis) : la copie reprend tous les degrés,
     commentaires et auto-positionnements de l'évaluation affichée et devient l'évaluation en cours (l'actuelle est gardée dans la liste) ;
     une copie ne compte pas dans les notes au départ (pas de note en double dans le carnet) ; « 📒 / 🚫 » change ce choix pour l'évaluation
     affichée, relu par le carnet de notes de Suivi et compétences (relevés sn| : champ hn, EPSREF.hnSet). */
  function dupAsk(nom0, color, cb) { var j = "Copie de " + (nom0 || "l'évaluation"); var old = document.getElementById("epse-sesd"); if (old) old.remove(); var d = document.createElement("div"); d.id = "epse-sesd"; d.style.cssText = "position:fixed;inset:0;z-index:2147483260;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
    d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Dupliquer l\'évaluation" style="background:#fff;border-radius:6px;padding:16px 18px;max-width:460px;width:100%;font-family:system-ui,sans-serif;color:#14171C"><h2 style="margin:0 0 8px;font:800 20px system-ui">⧉ Dupliquer l\'évaluation</h2><p style="margin:0 0 10px;font-size:15px;line-height:1.4">La copie reprend les degrés, commentaires et auto-positionnements de « ' + esc(nom0 || "l'évaluation") + ' » et devient l\'évaluation en cours. L\'original est gardé dans la liste.</p><input type="text" data-n value="' + esc(j) + '" aria-label="Nom de la copie" style="width:100%;box-sizing:border-box;font:700 17px system-ui;padding:10px;border:2px solid #E6E1D6;border-radius:4px"><label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:15px"><input type="checkbox" data-c style="width:22px;height:22px"> La copie compte aussi dans les notes</label><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" data-ok style="min-height:44px;padding:0 16px;border-radius:4px;border:0;background:' + (color || "#14171C") + ';color:#fff;font:800 16px system-ui">⧉ Dupliquer</button><button type="button" data-x style="min-height:44px;padding:0 16px;border-radius:4px;border:2px solid #E6E1D6;background:#fff;font:800 16px system-ui">✕ Fermer</button></div></div>';
    document.body.appendChild(d); d.querySelector("[data-x]").onclick = function () { d.remove(); };
    d.querySelector("[data-ok]").onclick = function () { var v = d.querySelector("[data-n]").value.trim() || j, c = d.querySelector("[data-c]").checked; d.remove(); cb(v, c); }; }
  function hnBtn(attr, hn) { return '<button type="button" ' + attr + ' aria-pressed="' + (!hn) + '" title="Un appui : compter ou non cette évaluation dans les notes du carnet (moyennes)" style="' + (hn ? "background:#F3F4F6;color:#6B7280;border-color:#D1D5DB" : "background:#E7F6EC;border-color:#7BC79A") + '">' + (hn ? "🚫 Hors notes" : "📒 Compte dans les notes") + "</button>"; }
  function hnRel(app, cls, ev, on) { try { if (window.EPSREF && EPSREF.hnSet) { EPSREF.hnSet(app, cls, ev, on); if (window.EPSD && EPSD.syncOne) EPSD.syncOne("eps.ref.v1"); } } catch (e) {} }
  /* fenêtre : nom, début, fin de l'évaluation affichée ; « ↩ Reprendre » pour une ancienne évaluation (elle redevient celle en cours) */
  function sesEdit(clsNom, x, arch, onSave, onResume) { var old = document.getElementById("epse-sesd"); if (old) old.remove(); var d = document.createElement("div"); d.id = "epse-sesd"; d.style.cssText = "position:fixed;inset:0;z-index:2147483260;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
    var inp = "width:100%;box-sizing:border-box;min-height:46px;border:2px solid #E6E1D6;border-radius:6px;padding:0 10px;font:600 16px system-ui;margin:4px 0 10px";
    d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Dates de l\'évaluation" style="background:#fff;border-radius:8px;padding:16px 18px;max-width:460px;width:100%;font-family:system-ui,sans-serif;color:#14171C"><h2 style="margin:0 0 8px;font:800 20px system-ui">📅 ' + (arch ? "Ancienne évaluation" : "Évaluation en cours") + " · " + esc(clsNom) + "</h2>" +
      '<label style="font-weight:700">Nom<input type="text" data-n style="' + inp + '" value="' + esc(x.nom || "") + '"></label>' +
      '<div style="display:flex;gap:10px"><label style="flex:1;font-weight:700">Début<input type="date" data-d style="' + inp + '" value="' + esc(x.d || "") + '"></label><label style="flex:1;font-weight:700">Fin<input type="date" data-f style="' + inp + '" value="' + esc(x.f || "") + '"></label></div>' +
      '<p style="margin:0 0 10px;font-size:14px;color:#6A6F78">Le carnet de notes range cette évaluation à sa date de début (trimestre ou semestre) ; absents et dispensés sont repérés entre le début et la fin.' + (arch ? " « ↩ Reprendre » en fait de nouveau l'évaluation en cours (celle en cours est gardée dans la liste)." : " Fin vide = évaluation en cours.") + "</p>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' + (!arch ? (x.f ? '<button type="button" data-rouv style="min-height:44px;padding:0 14px;border:2px solid #1E8449;background:#fff;color:#1E8449;border-radius:6px;font:800 15px system-ui">▶ Rouvrir l\'évaluation</button>' : '<button type="button" data-fin style="min-height:44px;padding:0 14px;border:2px solid #C0392B;background:#fff;color:#C0392B;border-radius:6px;font:800 15px system-ui">⏹ Terminer aujourd\'hui</button>') : "") + (arch ? '<button type="button" data-r style="min-height:44px;padding:0 14px;border:2px solid #E9CF6A;background:#FFF8D6;border-radius:6px;font:800 15px system-ui">↩ Reprendre cette évaluation</button>' : "") + '<button type="button" data-x style="min-height:44px;padding:0 14px;border:2px solid #E6E1D6;background:#fff;border-radius:6px;font:800 15px system-ui">Annuler</button><button type="button" data-ok style="min-height:44px;padding:0 16px;border:0;background:#14171C;color:#fff;border-radius:6px;font:800 15px system-ui">✓ Enregistrer</button></div></div>';
    document.body.appendChild(d); var g = function (k) { return d.querySelector("[data-" + k + "]"); };
    g("x").onclick = function () { d.remove(); }; d.addEventListener("keydown", function (e) { if (e.key === "Escape") d.remove(); });
    g("ok").onclick = function () { var v = { nom: g("n").value.trim(), d: g("d").value || "", f: g("f").value || "" }; if (v.d && v.f && v.f < v.d) { g("f").style.borderColor = "#C0392B"; return; } d.remove(); onSave(v); };
    if (arch) g("r").onclick = function () { d.remove(); onResume(); };
    /* ⏹ / ▶ (01/12/2026, demande de l'enseignant : « les évaluations peuvent être lancées et arrêtées ») : ＋ Nouvelle évaluation la lance ;
       « ⏹ Terminer aujourd'hui » pose la fin (carnet, absents, dispensés) ; « ▶ Rouvrir » efface la fin. Rien d'autre ne change. */
    var fb = g("fin"), rb = g("rouv"), td = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (fb) fb.onclick = function () { var v = { nom: g("n").value.trim(), d: g("d").value || td, f: td }; if (v.d > v.f) v.d = v.f; d.remove(); onSave(v); };
    if (rb) rb.onclick = function () { var v = { nom: g("n").value.trim(), d: g("d").value || "", f: "" }; d.remove(); onSave(v); }; }
  function arch0Fini() { return new Date().toISOString().slice(0, 10) > ARCH0_FIN; }
  function coLd() { var v = jget(KCO, null); if (!v || !v.items || typeof v.items !== "object" || Array.isArray(v.items)) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend && typeof v.pend === "object" ? v.pend : {}; return v; }
  function coPut(o) { var V = coLd(), old = V.items[o.id]; o.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[o.id] = o; V.pend[o.id] = o.u; jset(KCO, V); try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} }
  function coId(app, cls, full) { return app + "|" + nk(cls) + "|" + nkey(full); }
  function coGet(app, cls, full) { var o = coLd().items[coId(app, cls, full)]; return o && !o.del && o.by && typeof o.by === "object" ? o : null; }
  function coGrid(app) { var o = coLd().items["g|" + app]; if (!o || o.del || o.k !== "g") o = { id: "g|" + app, k: "g", app: app, on: 0, src: "own", crit: [] }; if (!Array.isArray(o.crit)) o.crit = []; o.src = o.src === "eval" ? "eval" : "own"; return o; }
  function coNiv() { var d = ["Pas encore", "Parfois", "Souvent", "Toujours"]; try { var v = window.EPSP ? EPSP.p({ id: "co_niveaux", sec: "Coévaluation", label: "Les 4 niveaux proposés à l'élève observateur (du plus faible au plus fort)", type: "list", def: d, fixed: 4 }) : d; return Array.isArray(v) && v.length === 4 ? v.map(String) : d; } catch (e) { return d; } }
  function coInst(app) { ["evvol", "evdan"].forEach(function (f) { try { if (typeof window[f] === "function") window[f](); } catch (e) {} }); var L = (window.EPSE_INST || []).filter(function (x) { return x && x.A && x.A.app === app; }); return L[0] || null; }
  /* 📋 Pronote depuis l'onglet Évaluation de TOUTE appli (action commune d'eps-lecons.js `evalActions`, 27/11/2026) : la classe en cours,
     sinon la seule classe qui a des élèves, sinon on la demande ; puis `M.pronoteAll` (une colonne par évaluation). */
  function pnOpen(o) { o = o || {}; var I = coInst(o.app), C = []; try { C = ((I && I.A.classes && I.A.classes()) || []).filter(function (c) { return c && c.nom && (c.eleves || []).length; }); } catch (e) {}
    if (!I || !I.M || !I.M.pronoteAll) { toast("Export Pronote indisponible sur cet écran : recharge la page."); return; }
    if (!C.length) { toast("Aucune classe avec des élèves pour l'instant."); return; }
    var c = C.filter(function (x) { return nk(x.nom) === nk(o.cls); })[0] || (C.length === 1 ? C[0] : null);
    if (c) { I.M.pronoteAll(c.nom, c.eleves); return; }
    coCss(); var old = document.getElementById("co-pn"); if (old) old.remove(); var ov = document.createElement("div"); ov.className = "co-ov"; ov.id = "co-pn"; document.body.appendChild(ov);
    ov.innerHTML = '<div role="dialog" aria-modal="true"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2 style="flex:1">📋 Pronote : quelle classe ?</h2><button type="button" class="co-t" data-x>✕ Fermer</button></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 4px">' + C.map(function (x, i) { return '<button type="button" class="co-t p" data-pncl="' + i + '">' + esc(x.nom) + "</button>"; }).join("") + "</div></div>";
    ov.addEventListener("click", function (e) { var t = e.target; if (t === ov || (t.closest && t.closest("[data-x]"))) { ov.remove(); return; } var b = t.closest && t.closest("[data-pncl]"); if (!b) return; var x = C[+b.dataset.pncl]; ov.remove(); I.M.pronoteAll(x.nom, x.eleves); }); }
  /* 📲 Auto-positionnement SANS QR (27/11/2026, action commune de l'onglet Évaluation, EPSE.autopos({app, nom, color, cls})) :
     la grille ouverte est proposée 1) dans l'espace EPS de chaque élève (EPSD.espace.auto : lien personnel chiffré avec son code,
     tâche « 🎯 M'auto-positionner » de mon-bilan), 2) sur les tablettes de la leçon (EPSD.apSignal : message plein écran
     « L'enseignant veut que tu t'auto-positionnes / que vous vous auto-positionniez » + bouton qui ouvre la grille, M.modeEleve),
     3) par liens personnels à copier. Le lien est TOUJOURS celui du QR de la fiche (M.lien) : jamais de seconde fabrique de jetons. */
  function apCopy(t, b) { var ok = function () { if (b) { var o = b.textContent; b.textContent = "✓ Copié"; setTimeout(function () { b.textContent = o; }, 1500); } };
    try { navigator.clipboard.writeText(t).then(ok, function () { apCopy2(t); ok(); }); } catch (e) { apCopy2(t); ok(); } }
  function apCopy2(t) { var x = document.createElement("textarea"); x.value = t; x.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(x); x.select(); try { document.execCommand("copy"); } catch (e) {} x.remove(); }
  /* adaptateur d'auto-positionnement d'une appli : celui que fournit l'appli (window.epsApAdapt : Volley, Danse, écrans propres en #eleve=),
     sinon l'instance commune (create / store, lien en #auto=) quand elle a ses réglages. {app, nom, classes(), name(E), absent(E),
     ouvert(c), jusqua(c), ouvrir(c), envoiOk(), lien(E, c) → Promise<url>, tablette(classe) : ouvre la grille sur la tablette en mode élève}. */
  function apAdapt(app) { var W = window.epsApAdapt; if (W && W.app === app && typeof W.lien === "function") return W;
    var I = coInst(app); if (!I || !I.M || !I.M.lien || !I.M.modeEleve) return null; try { I.A.settings(); } catch (e) { return null; }
    return { app: app, nom: I.A.nom, classes: function () { return I.A.classes(); }, name: function (E) { return I.A.name(E); }, absent: function (E) { return I.A.absent ? I.A.absent(E) : false; },
      ouvert: function () { return I.M.ouvert(); }, jusqua: function () { return I.M.jusqua(); }, ouvrir: function () { I.M.ouvrir(); }, envoiOk: function () { return I.M.envoiOk(); },
      lien: function (E, c) { return I.M.lien(E, c); }, tablette: function (cls) { I.M.modeEleve(cls); },
      sync: function () { try { return window.EPSD && EPSD.syncOne ? Promise.resolve(EPSD.syncOne("eps.eval." + app + ".v1")) : Promise.resolve(); } catch (e) { return Promise.resolve(); } } }; }
  function apOpen(o) { o = o || {}; var X = apAdapt(o.app), C = [];
    try { C = ((X && X.classes()) || []).filter(function (c) { return c && c.nom && (c.eleves || []).length; }); } catch (e) {}
    if (!X) { toast("Auto-positionnement indisponible sur cet écran : recharge la page."); return; }
    if (!C.length) { toast("Aucune classe avec des élèves pour l'instant."); return; }
    coCss(); var old = document.getElementById("co-ap"); if (old) old.remove();
    var ov = document.createElement("div"); ov.className = "co-ov"; ov.id = "co-ap"; document.body.appendChild(ov);
    var nom = String(o.nom || X.nom || "l'activité"), c = C.filter(function (x) { return nk(x.nom) === nk(o.cls); })[0] || (C.length === 1 ? C[0] : null), msg = "", liens = "", busy = false;
    var E = function () { return window.EPSD && EPSD.espace; };
    function full(e) { var n = X.name(e); return ((n.prenom || "") + " " + (n.nom || "")).trim(); }
    function abs(e) { try { return !!(X.absent && X.absent(e)); } catch (er) { return false; } }
    function dFr(d) { return d ? d.split("-").reverse().join("/") : ""; }
    function mail() { var L = E() && E().pret() ? E().lien() : ""; return "Bonjour,\n\nDepuis votre espace EPS" + (L ? " (" + L + ")" : "") + ", vous pouvez vous auto-positionner en " + nom + (X.jusqua(c) ? " jusqu'au " + dFr(X.jusqua(c)) : "") + ".\nEntrez votre code personnel, puis touchez « 🎯 M'auto-positionner » dans « À faire ».\n\nBonne journée."; }
    function card(t, s, btns) { return '<div style="border:1px solid #E6E1D6;border-radius:14px;padding:12px;margin-top:10px;background:#fff"><b style="font-size:17px">' + t + '</b><p style="margin:4px 0 8px;color:#6A6F78;font-size:14px">' + s + '</p><div style="display:flex;gap:8px;flex-wrap:wrap">' + btns + "</div></div>"; }
    function draw() { var on = c && X.ouvert(c), st = c && E() && E().autoEtat ? E().autoEtat(c.nom, o.app) : null, dis = on && !busy ? "" : " disabled";
      var h = '<div role="dialog" aria-modal="true" aria-label="Auto-positionnement sans QR"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2 style="flex:1">📲 Auto-positionnement · ' + esc(nom) + '</h2><button type="button" class="co-t" data-x>✕ Fermer</button></div>';
      if (C.length > 1) h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0">' + C.map(function (x, i) { return '<button type="button" class="co-t' + (c === x ? " on" : "") + '" data-apcl="' + i + '">' + esc(x.nom) + "</button>"; }).join("") + "</div>";
      if (!c) { h += '<p style="margin-top:12px">Choisis la classe.</p></div>'; ov.innerHTML = h; return; }
      h += '<p style="margin:10px 0 0;font-weight:700">' + (on ? "✅ Ouvert jusqu'au " + esc(dFr(X.jusqua(c)) || "—") : "🔒 Fermé : les élèves ne peuvent pas se positionner.") + (on ? "" : ' <button type="button" class="co-t p" data-apopen>Ouvrir pour 14 jours</button>') + "</p>";
      if (!X.envoiOk()) h += '<p style="color:#B3261E;margin:6px 0 0">⚠ Envoi des positionnements non réglé (partage entre tablettes) : ils ne te reviendraient pas.</p>';
      h += card("📱 Dans leur espace EPS", "Chaque élève voit « 🎯 M'auto-positionner » dans « À faire » : un appui ouvre sa grille, sans QR. Puis un simple mail à la classe suffit." + (st && !st.del ? " <b>Proposé le " + esc(new Date(st.at).toLocaleDateString("fr-FR")) + " à " + (st.el || []).length + " élèves.</b>" : ""),
          '<button type="button" class="co-t p" data-apesp' + dis + ">" + (st && !st.del ? "↻ Proposer de nouveau" : "Proposer à la classe") + "</button>" + (st && !st.del ? '<button type="button" class="co-t" data-apespx' + (busy ? " disabled" : "") + ">Retirer de l'espace</button>" : "") + '<button type="button" class="co-t" data-apmail>📧 Copier le texte du mail</button>') +
        card("📣 Sur les tablettes de la leçon", "Message plein écran avec son sur les tablettes de la classe : « L'enseignant veut que vous vous auto-positionniez » (« que tu t'auto-positionnes » sur la tablette d'un seul élève), avec un bouton qui ouvre la grille.",
          '<button type="button" class="co-t p" data-apsig' + dis + ">Envoyer aux tablettes</button>") +
        card("🔗 Par lien", "Un lien personnel par élève (le même que le QR de sa fiche), à envoyer à chacun.",
          '<button type="button" class="co-t" data-aplien' + dis + ">Préparer les liens</button>" + (liens ? '<button type="button" class="co-t p" data-apcp>📋 Copier tous les liens</button>' : "")) +
        (liens ? '<textarea readonly style="width:100%;min-height:140px;margin-top:8px;border:1.5px solid #E6E1D6;border-radius:10px;padding:8px;font:13px ui-monospace,monospace" aria-label="Liens personnels">' + esc(liens) + "</textarea>" : "") +
        '<p role="status" style="margin:10px 0 0;font-weight:700">' + esc(msg) + "</p></div>";
      ov.innerHTML = h; }
    async function links(fn) { var R = []; for (var i = 0; i < c.eleves.length; i++) { var e = c.eleves[i]; if (abs(e)) continue; var u = await X.lien(e, c); R.push({ full: full(e), url: u }); if (fn) fn(i + 1, c.eleves.length); } return R; }
    ov.addEventListener("click", async function (ev) { var t = ev.target, b = t.closest && t.closest("button"); if (t === ov || (t.closest && t.closest("[data-x]"))) { ov.remove(); return; } if (!b || b.disabled) return;
      if (b.dataset.apcl != null) { c = C[+b.dataset.apcl]; msg = ""; liens = ""; draw(); return; }
      if (b.hasAttribute("data-apopen")) { X.ouvrir(c); msg = ""; draw(); return; }
      if (b.hasAttribute("data-apmail")) { apCopy(mail(), b); return; }
      if (b.hasAttribute("data-apcp")) { apCopy(liens, b); return; }
      if (b.hasAttribute("data-apsig")) { if (!(window.EPSD && EPSD.apSignal)) { msg = "Signal indisponible : recharge la page."; draw(); return; } busy = true; msg = "Envoi…"; draw(); try { if (X.sync) await X.sync(); } catch (er) {} /* réglages (ouverture) partis avant le signal */ busy = false; EPSD.apSignal(c.nom, o.app); msg = "✓ Envoyé aux tablettes de " + c.nom + " (8 à 20 s)."; draw(); return; }
      if (b.hasAttribute("data-aplien")) { busy = true; msg = "Préparation des liens…"; draw(); try { liens = (await links()).map(function (x) { return x.full + " : " + x.url; }).join("\n"); msg = ""; } catch (er) { msg = "Liens impossibles : " + (er && er.message || er); } busy = false; draw(); return; }
      if (b.hasAttribute("data-apesp") || b.hasAttribute("data-apespx")) { if (!E() || !E().pret()) { msg = "Règle d'abord le partage entre tablettes (Réglages communs)."; draw(); return; }
        busy = true; msg = "Envoi…"; draw();
        try { if (b.hasAttribute("data-apespx")) { var k = await E().autoStop(c.nom, o.app); msg = "✓ Retiré de l'espace de " + k + " élève" + (k > 1 ? "s" : "") + "."; }
          else { var R = await links(function (i, n) { msg = "Liens… " + i + " / " + n; draw(); }), r = await E().auto(c.nom, o.app, nom, R, X.jusqua(c), function (i, n) { msg = "Envoi… " + i + " / " + n; draw(); });
            msg = "✓ Proposé dans l'espace EPS de " + r.n + " élève" + (r.n > 1 ? "s" : "") + "." + (r.nouveaux ? " " + r.nouveaux + " n'avaient pas encore de code : donne-le-leur (Espace élève → 🔑 Codes des élèves)." : " Envoie maintenant le mail à la classe."); } }
        catch (er) { msg = String((er && er.message) || er); }
        busy = false; draw(); } });
    draw(); }
  /* critères proposés à l'observateur : la grille de l'enseignant, ou celle de l'évaluation (formulée pour l'élève quand elle existe) */
  function coCrits(app) { var g = coGrid(app), N = coNiv(); if (g.src === "eval") { var I = coInst(app), G = null; try { G = I && I.A.grid(); } catch (e) {} return ((G && G.criteres) || []).map(function (cr) { var d = (cr.descEl && cr.descEl.length === 4 && cr.descEl.join("").trim() ? cr.descEl : cr.desc) || []; return { id: String(cr.id), nom: String(cr.nomEl || cr.nom || ""), desc: [0, 1, 2, 3].map(function (i) { return String(d[i] || N[i]); }) }; }); }
    return g.crit.filter(function (c) { return c && c.id && String(c.nom || "").trim(); }).map(function (c) { var d = Array.isArray(c.desc) ? c.desc : []; return { id: String(c.id), nom: String(c.nom), desc: [0, 1, 2, 3].map(function (i) { return String(d[i] || "").trim() || N[i]; }) }; }); }
  function coAdd(app, cls, cible, obs, ev, src) { var id = coId(app, cls, cible), o = coLd().items[id]; if (!o || o.del || !o.by || typeof o.by !== "object") o = { id: id, k: "co", app: app, cls: cls, n: cible, by: {} }; o.by[nkey(obs)] = { n: obs, g: src, ev: ev, t: Date.now() }; coPut(o); }
  /* moyenne des camarades par critère : {n: nombre d'observateurs, ev:{critère:{d, pos, v}}, qui} */
  function coMoy(app, cls, full) { var o = coGet(app, cls, full); if (!o) return null; var B = Object.keys(o.by).map(function (k) { return o.by[k]; }).filter(function (x) { return x && x.ev && typeof x.ev === "object"; }), T = {}; if (!B.length) return null;
    B.forEach(function (x) { Object.keys(x.ev).forEach(function (c) { var z = x.ev[c]; if (!z || z.d == null || isNaN(+z.d)) return; var t = T[c] || (T[c] = { s: 0, n: 0 }); t.s += +z.d + (z.pos == null ? .5 : +z.pos); t.n++; }); });
    var ev = {}; Object.keys(T).forEach(function (c) { var v = T[c].s / T[c].n, d = Math.max(0, Math.min(3, Math.floor(v))); ev[c] = { d: d, pos: Math.max(0, Math.min(1, v - d)), v: v, n: T[c].n }; }); return { n: B.length, ev: ev, qui: B.map(function (x) { return x.n; }) }; }
  function coClasses(app) { var L = []; try { if (window.EPSL) L = EPSL.items().filter(function (it) { return it && it.nom && (it.off || []).indexOf(app) < 0; }).map(function (it) { return { nom: it.nom, el: EPSL.people(it).map(function (p) { return p.full || ((p.prenom || "") + " " + (p.nom || "")).trim(); }).filter(Boolean) }; }); } catch (e) {} return L.sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr", { numeric: true }); }); }
  function coAbs(n, cls) { try { return !!(window.epsAbsJour && epsAbsJour(n, cls)); } catch (e) { return false; } }
  var COCSS = ".co-b{min-height:54px;border-radius:14px;border:2px solid #E2DDD2;background:#FBFAF7;font:800 17px system-ui,sans-serif;color:#14171C;padding:8px 14px;cursor:pointer;text-align:left;width:100%;display:block;margin:0 0 8px}.co-b.on{border-color:#14171C;background:#14171C;color:#fff}.co-b small{display:block;font-weight:600;font-size:14px;opacity:.85}.co-s{width:100%;min-height:54px;border-radius:12px;border:2px solid #E2DDD2;background:#fff;font:700 17px system-ui;padding:0 10px;margin:4px 0 12px}.co-n{display:flex;gap:10px;margin-top:14px}.co-n button{flex:1;min-height:54px;border-radius:14px;border:2px solid #14171C;background:#fff;font:800 17px system-ui;cursor:pointer}.co-n button.p{background:#14171C;color:#fff}.co-n button[disabled]{opacity:.4}.co-ban{background:#FFF4D6;border:1.5px solid #E0B040;border-radius:12px;padding:8px 12px;font-weight:800;margin:0 0 12px}" +
    ".co-ov{position:fixed;inset:0;z-index:2147483100;background:rgba(20,23,28,.55);display:flex;align-items:flex-start;justify-content:center;padding:3vh 12px;overflow:auto;font-family:system-ui,sans-serif;color:#14171C}.co-ov>div{background:#fff;border-radius:16px;padding:16px 18px;width:100%;max-width:820px}.co-ov h2{margin:0 0 6px;font-size:20px}.co-ov h3{margin:16px 0 6px;font-size:16px}.co-ov .m{color:#6A6F78;font-size:14px;margin:4px 0}.co-ov input[type=text]{width:100%;border:1.5px solid #E6E1D6;border-radius:10px;padding:8px 10px;font:inherit;min-height:44px}.co-ov table{border-collapse:collapse;width:100%;font-size:14px}.co-ov th,.co-ov td{border:1px solid #E6E1D6;padding:6px 8px;text-align:center}.co-ov th:first-child,.co-ov td:first-child{text-align:left}.co-ed{border:1.5px solid #E6E1D6;border-radius:12px;padding:10px;margin:0 0 8px}.co-ed .g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px}@media(max-width:640px){.co-ed .g{grid-template-columns:1fr 1fr}}.co-t{min-height:44px;padding:0 14px;border-radius:12px;border:1.5px solid #14171C;background:#fff;font:800 15px system-ui;cursor:pointer}.co-t.p{background:#14171C;color:#fff}.co-t.on{background:#1E6B3A;border-color:#1E6B3A;color:#fff}.co-t[disabled]{opacity:.45;cursor:default}";
  function coCss() { if (document.getElementById("co-css")) return; var st = document.createElement("style"); st.id = "co-css"; st.textContent = COCSS; document.head.appendChild(st); }
  /* ---- côté élève : un critère par écran ---- */
  function coEleve(o) { o = o || {}; coCss(); var app = o.app, CR = coCrits(app), CL = coClasses(app), P = { cls: o.cls && CL.some(function (c) { return c.nom === o.cls; }) ? o.cls : (CL.length === 1 ? CL[0].nom : ""), moi: "", cible: "", step: 0, ev: {}, fin: false };
    if (!window.EPSG || !EPSG.sheet) return null; var sh = EPSG.sheet({ titre: "👥 J'observe un camarade", color: o.color, html: "" }), box = sh.querySelector(".epsgs-in");
    function draw() { var c = CL.filter(function (x) { return x.nom === P.cls; })[0], E = c ? c.el.filter(function (n) { return !coAbs(n, c.nom); }) : [], N = CR.length, h = "";
      if (!coGrid(app).on || !N) { box.innerHTML = '<div class="epsgs-card"><p>La coévaluation n\'est pas ouverte pour cette activité.</p></div>'; return; }
      if (P.fin) h = '<div class="epsgs-card" style="text-align:center"><div style="font-size:44px">✅</div><h3 style="margin-top:6px">Merci ' + esc(P.moi.split(" ")[0]) + " !</h3><p>Ton observation de <b>" + esc(P.cible) + '</b> est enregistrée. Seul ton enseignant la voit.</p><div class="co-n"><button type="button" class="p" data-new>Observation suivante</button></div></div>';
      else if (P.step === 0) h = '<div class="epsgs-card">' + (CL.length > 1 ? '<label><b>Ma classe</b><select class="co-s" data-f="cls"><option value="">— choisis —</option>' + CL.map(function (x) { return "<option" + (x.nom === P.cls ? " selected" : "") + ">" + esc(x.nom) + "</option>"; }).join("") + "</select></label>" : "") +
        (c ? '<label><b>Je suis</b><select class="co-s" data-f="moi"><option value="">— choisis ton nom —</option>' + E.map(function (n) { return "<option" + (n === P.moi ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></label>" +
          (P.moi ? '<label><b>J\'observe</b><select class="co-s" data-f="cible"><option value="">— choisis ton camarade —</option>' + E.filter(function (n) { return n !== P.moi; }).map(function (n) { return "<option" + (n === P.cible ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("") + "</select></label>" : "") : "") +
        "<p>Tu vas répondre à <b>" + N + " question" + (N > 1 ? "s" : "") + '</b> sur ce que tu as vu. Sois juste et bienveillant : c\'est pour l\'aider à progresser.</p><div class="co-n"><button type="button" class="p" data-go' + (P.moi && P.cible ? "" : " disabled") + ">Commencer →</button></div></div>";
      else if (P.step <= N) { var cr = CR[P.step - 1], v = P.ev[cr.id];
        h = '<p class="co-ban">👥 Tu observes ' + esc(P.cible) + '</p><div class="epsgs-card"><p class="m">Question ' + P.step + " sur " + N + '</p><h3 style="margin-top:0">' + esc(cr.nom) + "</h3>" + cr.desc.map(function (t, i) { return '<button type="button" class="co-b' + (v === i ? " on" : "") + '" data-d="' + i + '">' + esc(t) + "</button>"; }).join("") +
          '<div class="co-n"><button type="button" data-prev>← Retour</button><button type="button" class="p" data-next' + (v == null ? " disabled" : "") + ">" + (P.step === N ? "Voir mes réponses →" : "Suivant →") + "</button></div></div>"; }
      else h = '<p class="co-ban">👥 Tu observes ' + esc(P.cible) + '</p><div class="epsgs-card"><h3 style="margin-top:0">Mes réponses</h3>' + CR.map(function (cr, i) { return '<button type="button" class="co-b" data-jump="' + (i + 1) + '">' + esc(cr.nom) + "<small>" + esc(cr.desc[P.ev[cr.id]]) + "</small></button>"; }).join("") + '<div class="co-n"><button type="button" data-prev>← Retour</button><button type="button" class="p" data-ok>Valider mon observation</button></div></div>';
      box.innerHTML = h; sh.scrollTop = 0;
      [].forEach.call(box.querySelectorAll("[data-f]"), function (f) { f.onchange = function () { var k = f.dataset.f; P[k] = f.value; if (k === "cls") { P.moi = ""; P.cible = ""; } if (k === "moi" && P.cible === P.moi) P.cible = ""; draw(); }; });
      var q = function (x) { return box.querySelector(x); };
      if (q("[data-go]")) q("[data-go]").onclick = function () { P.step = 1; draw(); };
      [].forEach.call(box.querySelectorAll("[data-d]"), function (b) { b.onclick = function () { P.ev[CR[P.step - 1].id] = +b.dataset.d; draw(); }; });
      if (q("[data-prev]")) q("[data-prev]").onclick = function () { P.step = Math.max(0, P.step - 1); draw(); };
      if (q("[data-next]")) q("[data-next]").onclick = function () { P.step++; draw(); };
      [].forEach.call(box.querySelectorAll("[data-jump]"), function (b) { b.onclick = function () { P.step = +b.dataset.jump; draw(); }; });
      if (q("[data-ok]")) q("[data-ok]").onclick = function () { var ev = {}; CR.forEach(function (cr) { if (P.ev[cr.id] != null) ev[cr.id] = { d: P.ev[cr.id], pos: .5 }; }); coAdd(app, P.cls, P.cible, P.moi, ev, coGrid(app).src); P.fin = true; draw(); };
      if (q("[data-new]")) q("[data-new]").onclick = function () { P.moi = ""; P.cible = ""; P.step = 0; P.ev = {}; P.fin = false; draw(); }; }
    draw(); return sh; }
  /* ---- côté enseignant : ma grille, ouverture, résultats ---- */
  function coEdit(o) { o = o || {}; coCss(); var app = o.app, G = coGrid(app), tab = "g", cls = o.cls || "", old = document.getElementById("co-ov"); if (old) old.remove();
    var ov = document.createElement("div"); ov.className = "co-ov"; ov.id = "co-ov"; document.body.appendChild(ov);
    function save() { coPut({ id: "g|" + app, k: "g", app: app, on: G.on ? 1 : 0, src: G.src, crit: G.crit.map(function (c) { return { id: c.id, nom: String(c.nom || "").slice(0, 160), desc: [0, 1, 2, 3].map(function (i) { return String((c.desc || [])[i] || "").slice(0, 200); }) }; }) }); }
    function draw() { var N = coNiv(), CR = coCrits(app), CL = coClasses(app), h = '<div role="dialog" aria-modal="true"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2 style="flex:1">👥 Coévaluation · ' + esc(o.nom || app) + '</h2><button type="button" class="co-t" data-x>✕ Fermer</button></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 12px"><button type="button" class="co-t' + (tab === "g" ? " on" : "") + '" data-tab="g">🧩 Ma grille</button><button type="button" class="co-t' + (tab === "r" ? " on" : "") + '" data-tab="r">📊 Résultats</button><span style="flex:1"></span><button type="button" class="co-t' + (G.on ? " on" : "") + '" data-on aria-pressed="' + !!G.on + '">' + (G.on ? "✓ Ouverte aux élèves" : "Fermée aux élèves") + "</button></div>";
      if (tab === "g") { h += '<p class="m">Les élèves la trouvent sur « Choisis ta classe » : 👥 J\'observe un camarade. Elle ne change rien à ton évaluation.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button type="button" class="co-t' + (G.src === "own" ? " on" : "") + '" data-src="own">Ma grille de coévaluation</button><button type="button" class="co-t' + (G.src === "eval" ? " on" : "") + '" data-src="eval">Reprendre ma grille d\'évaluation</button></div>';
        if (G.src === "eval") h += (CR.length ? '<p class="m">Les élèves verront ces ' + CR.length + " critères, dans leur version élève :</p><ul>" + CR.map(function (c) { return "<li>" + esc(c.nom) + "</li>"; }).join("") + "</ul>" : '<p class="m">Grille d\'évaluation introuvable sur cet écran : ouvre l\'onglet Évaluation de l\'activité, puis reviens.</p>');
        else h += G.crit.map(function (c, i) { return '<div class="co-ed"><div style="display:flex;gap:8px;align-items:center"><input type="text" data-nom="' + i + '" maxlength="160" value="' + esc(c.nom || "") + '" placeholder="Ce que l\'observateur regarde. Ex. Il / elle se replace après son action" aria-label="Critère ' + (i + 1) + '"><button type="button" class="co-t" data-rm="' + i + '" aria-label="Supprimer le critère ' + (i + 1) + '">✕</button></div><div class="g">' + [0, 1, 2, 3].map(function (j) { return '<input type="text" data-desc="' + i + "|" + j + '" maxlength="200" value="' + esc((c.desc || [])[j] || "") + '" placeholder="' + esc(N[j]) + '" aria-label="Niveau ' + (j + 1) + '">'; }).join("") + "</div></div>"; }).join("") +
          (G.crit.length ? "" : '<p class="m">Aucun critère pour l\'instant.</p>') + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="co-t p" data-add>＋ Critère</button></div><p class="m">Sous chaque critère, les 4 niveaux : laisse vide pour garder « ' + esc(N.join(" · ")) + " » (réglable dans les paramètres).</p>";
        if (G.on && !CR.length) h += '<p class="m" style="color:#B3261E;font-weight:800">Ouverte, mais sans critère : les élèves ne verront rien.</p>'; }
      else { h += '<select data-cls aria-label="Classe" style="min-height:44px;border-radius:10px;border:1.5px solid #E6E1D6;padding:0 8px;font:700 15px system-ui;margin-bottom:10px"><option value="">— classe —</option>' + CL.map(function (c) { return "<option" + (c.nom === cls ? " selected" : "") + ">" + esc(c.nom) + "</option>"; }).join("") + "</select>";
        var c = CL.filter(function (x) { return x.nom === cls; })[0];
        if (c) { var ids = {}, rows = c.el.map(function (n) { var m = coMoy(app, c.nom, n); if (m) Object.keys(m.ev).forEach(function (k) { ids[k] = 1; }); return { n: n, m: m }; }), K = CR.filter(function (x) { return ids[x.id]; }), autres = Object.keys(ids).filter(function (k) { return !CR.some(function (x) { return x.id === k; }); }).length, nb = rows.filter(function (r) { return r.m; }).length;
          h += nb ? '<div style="overflow-x:auto"><table><tr><th>Élève observé</th><th>👥</th>' + K.map(function (x) { return '<th title="' + esc(x.nom) + '">' + esc(x.nom.length > 26 ? x.nom.slice(0, 25) + "…" : x.nom) + "</th>"; }).join("") + "</tr>" + rows.map(function (r) { return "<tr><td>" + esc(r.n) + "</td><td" + (r.m ? ' title="Observé par : ' + esc(r.m.qui.join(", ")) + '"' : "") + ">" + (r.m ? r.m.n : "–") + "</td>" + K.map(function (x) { var z = r.m && r.m.ev[x.id]; return "<td>" + (z ? '<b style="color:' + DCOL[z.d] + '" title="' + esc(x.desc[z.d]) + '">' + (z.d + 1) + " / 4</b>" : "") + "</td>"; }).join("") + "</tr>"; }).join("") + '</table></div><p class="m">👥 = nombre de camarades qui l\'ont observé (leur nom au survol). Niveau moyen de 1 à 4.' + (autres ? " D'anciennes observations portent sur des critères que la grille n'a plus." : "") + "</p>" : '<p class="m">Aucune observation pour cette classe.</p>'; } }
      ov.innerHTML = h + "</div>";
      var q = function (x) { return ov.querySelector(x); }, qa = function (x) { return [].slice.call(ov.querySelectorAll(x)); };
      q("[data-x]").onclick = function () { ov.remove(); if (o.onClose) try { o.onClose(); } catch (e) {} };
      qa("[data-tab]").forEach(function (b) { b.onclick = function () { tab = b.dataset.tab; draw(); }; });
      q("[data-on]").onclick = function () { G.on = G.on ? 0 : 1; save(); draw(); };
      qa("[data-src]").forEach(function (b) { b.onclick = function () { G.src = b.dataset.src; save(); draw(); }; });
      qa("[data-nom]").forEach(function (f) { f.onchange = function () { G.crit[+f.dataset.nom].nom = f.value.trim(); save(); }; });
      qa("[data-desc]").forEach(function (f) { f.onchange = function () { var p = f.dataset.desc.split("|"), c = G.crit[+p[0]]; c.desc = Array.isArray(c.desc) ? c.desc : ["", "", "", ""]; c.desc[+p[1]] = f.value.trim(); save(); }; });
      if (q("[data-add]")) q("[data-add]").onclick = function () { if (G.crit.length >= 8) return; G.crit.push({ id: "k" + Date.now().toString(36) + G.crit.length, nom: "", desc: ["", "", "", ""] }); save(); draw(); var L = qa("[data-nom]"); if (L.length) try { L[L.length - 1].focus(); } catch (e) {} };
      qa("[data-rm]").forEach(function (b) { b.onclick = function () { var c = G.crit[+b.dataset.rm]; if (String(c.nom || "").trim() && !confirm("Supprimer ce critère de ta grille de coévaluation ?")) return; G.crit.splice(+b.dataset.rm, 1); save(); draw(); }; });
      if (q("[data-cls]")) q("[data-cls]").onchange = function () { cls = this.value; draw(); }; }
    draw(); return ov; }
  try { (function reg(n) { if (window.EPSD && EPSD.store) { EPSD.store({ key: KCO, pre: "cv|", onChange: function () {} }); return; } if ((n || 0) < 60) setTimeout(function () { reg((n || 0) + 1); }, 500); })(0); } catch (e) {}
  /* ressource commune de « Choisis ta classe » : visible seulement quand la grille de l'activité est ouverte et a des critères */
  (function () { var m = /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.exec(location.pathname); if (!m) return; var app = Object.keys(CODIR).filter(function (k) { return CODIR[k] === m[1]; })[0]; if (!app) return;
    (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "👥", label: "J'observe un camarade", sub: "Coévaluation", when: function () { var g = coGrid(app); return !!g.on && (g.src === "eval" || g.crit.some(function (c) { return String(c.nom || "").trim(); })); }, open: function () { var c = null; try { c = window.epsCurrentClass && epsCurrentClass(); } catch (e) {} coEleve({ app: app, cls: c && c.nom, color: (window.EPSG_Q && EPSG_Q[0] && EPSG_Q[0].color) || "#14171C" }); } }); })();

  function create(A) {
    var HASH = "#auto=", SEQ = "eps.eval.seq." + A.app;
    if (document.head) css(); else document.addEventListener("DOMContentLoaded", function () { css(); });
    var M = {};
    function S() { return (typeof A.settings === "function" ? A.settings() : null) || {}; }
    /* appli qui a SON écran d'auto-positionnement (window.epsApAdapt : Volley, Danse, liens en #eleve=) : les fiches PDF communes portent son lien et suivent son ouverture */
    function apW() { var W = window.epsApAdapt; return W && W.app === A.app && typeof W.lien === "function" ? W : null; }
    function apWc(c) { var W = apW(); try { var L = W.classes() || []; return L.filter(function (x) { return x && x.nom === (c && c.nom); })[0] || c; } catch (e) { return c; } }
    function ouvert(c) { var W = apW(); if (W) { try { return !!W.ouvert(c ? apWc(c) : undefined); } catch (e) { return false; } } var s = S(); return !!s.apOuvert && (!s.apJusqua || today() <= s.apJusqua); }
    function jusquaDe(c) { var W = apW(); if (W) { try { return W.jusqua(c ? apWc(c) : undefined) || ""; } catch (e) { return ""; } } return S().apJusqua || ""; }
    function etat() { var s = S(); if (ouvert()) return s.apJusqua ? "Ouvert jusqu'au " + dIso(s.apJusqua) + " : un lien personnel figure sur chaque fiche PDF." : "Ouvert : un lien personnel figure sur chaque fiche PDF.";
      return s.apOuvert ? "Date dépassée : les liens ne fonctionnent plus." : "Fermé : aucun lien sur les fiches, les élèves ne peuvent pas se positionner."; }
    function pageUrl() { if (/^https?:$/.test(location.protocol)) return location.href.split("#")[0].split("?")[0]; return A.url; }
    /* boîte de dépôt : réglage propre à l'appli, sinon le script commun (EPSD.boite), sinon l'ancien script de Danse */
    function boite() { var s = S(); try { if (window.EPSD && EPSD.boite) return EPSD.boite({ url: s.envoiUrl, key: s.envoiCle }); } catch (e) {}
      var url = (s.envoiUrl || "").trim(), key = (s.envoiCle || "").trim(), src = "appli"; if (!url || !key) { var d = envoiDanse(); url = d.url; key = d.key; src = "danse"; }
      var c = /^https:\/\/\S+\/exec$/.test(url) && key ? { url: url, key: key, src: src, id: src } : null; return { envoi: c, lire: c ? [c] : [] }; }
    function envoi() { return boite().envoi; }
    async function cle(secret, id) { return u8b64((await hmac(secret, A.app + "|k|" + id)).slice(0, 16)); }
    async function depot(cfg, cnom, n) { var id = A.pfx + u8b64((await hmac(cfg.key, A.app + "|id|" + nk(cnom) + "|" + nk(n.nom) + "|" + nk(n.prenom))).slice(0, 12)); return { id: id, k: await cle(cfg.key, id) }; }
    async function lien(E, c) {
      var W = apW(); if (W) return W.lien(E, apWc(c));
      var n = A.name(E), t = [n.nom, n.prenom || "", c.nom, (S().apJusqua || "").replace(/-/g, "")], cfg = envoi();
      if (cfg && cryptoOk()) { try { var d = await depot(cfg, c.nom, n); t.push(d.id, d.k, sidDe(cfg.url) || cfg.url); } catch (e) {} }
      return pageUrl() + HASH + b64e(JSON.stringify(t));
    }
    function trouver(nom, prenom, classe) {
      var cible = nk(nom + " " + prenom), inv = nk(prenom + " " + nom), C = A.classes();
      var ordre = C.filter(function (c) { return nk(c.nom) === nk(classe); }).concat(C.filter(function (c) { return nk(c.nom) !== nk(classe); }));
      for (var i = 0; i < ordre.length; i++) { var c = ordre[i]; for (var j = 0; j < c.eleves.length; j++) { var n = A.name(c.eleves[j]), a = nk(n.nom + " " + (n.prenom || "")); if (a === cible || a === inv) return { c: c, e: c.eleves[j] }; } }
      return null;
    }
    function payload(P) { var a = {}; A.grid().criteres.forEach(function (cr) { var x = P.ev[cr.id]; if (x) a[cr.id] = [x.d + 1, Math.round(x.pos * 100) / 100]; }); return { n: P.nom.trim(), p: P.prenom.trim(), c: P.classe.trim(), a: a, r: (P.reussi || "").trim(), m: (P.ameliorer || "").trim(), t: Date.now() }; }
    function depuis(d, via) { var ev = {}; Object.keys(d.a || {}).forEach(function (id) { var v = d.a[id]; if (v && v[0]) ev[id] = { d: v[0] - 1, pos: +v[1] || 0 }; }); return { ev: ev, r: d.r || "", m: d.m || "", t: d.t || Date.now(), via: via }; }
    function poser(f, d, via) { var a = A.getAp(f.e); if (a && (a.t || 0) >= (d.t || 0)) return false; A.setAp(f.e, depuis(d, via)); return true; }
    var releve = false, dernier = 0;
    async function relever(force) {
      var srcs = boite().lire; if (!srcs.length) return { err: "reglage" };
      if (!cryptoOk() || releve || (!force && Date.now() - dernier < 15000)) return null;
      releve = true; dernier = Date.now();
      var n = 0, inconnus = 0, err = null, okUn = false, re = new RegExp("^dan\\|" + A.pfx), seqs = {}; try { seqs = JSON.parse(localStorage.getItem(SEQ + ".m") || "{}") || {}; } catch (e) {}
      try {
        for (var si = 0; si < srcs.length; si++) { var cfg = srcs[si], since = seqs[cfg.id] != null ? seqs[cfg.id] : (cfg.src !== "commun" ? +(localStorage.getItem(SEQ) || 0) : 0), more = true, garde = 0, e1 = null;
          while (more && garde++ < 20) {
            var r = await jsonpGet(cfg.url, { key: cfg.key, drops: 1, since: since });
            if (!r) { e1 = "connexion"; break; } if (!r.keyOk) { e1 = "cle"; break; } if (!Array.isArray(r.drops)) { e1 = "script"; break; }
            for (var i = 0; i < r.drops.length; i++) { var x = r.drops[i]; since = Math.max(since, +x[0] || 0); if (!re.test(String(x[1]))) continue;
              try { var d = await dechiffrer(await cle(cfg.key, String(x[1]).slice(4)), x[3]), f = trouver(d.n, d.p, d.c); if (!f) { inconnus++; continue; } if (poser(f, d, "lien")) n++; } catch (e) {} }
            more = !!r.more;
          }
          if (e1) err = err || e1; else okUn = true; seqs[cfg.id] = since;
        }
        try { localStorage.setItem(SEQ + ".m", JSON.stringify(seqs)); } catch (e) {}
        return okUn ? { n: n, inconnus: inconnus } : { err: err };
      } finally { releve = false; }
    }
    function msg(r) { return !r ? "" : r.err === "connexion" ? "Pas de connexion au script Google." : r.err === "cle" ? "Clé secrète refusée par le script." : r.err === "script" ? "Ce n'est pas le script des auto-positionnements." : r.err === "reglage" ? "Envoi automatique non réglé." : r.n ? r.n + " nouveau(x) positionnement(s) reçu(s)" + (r.inconnus ? ", " + r.inconnus + " élève(s) non reconnu(s)" : "") + "." : "Rien de nouveau."; }
    setInterval(function () { if (!isT_() || apW() || !boite().lire.length || document.hidden || !ouvert()) return; relever(false).then(function (r) { if (r && r.n) { toast("🙋 " + r.n + " auto-positionnement" + (r.n > 1 ? "s" : "") + " reçu" + (r.n > 1 ? "s" : "")); try { A.changed(); } catch (e) {} } }); }, 30000);
    function codeDe(P) { return A.code + "." + b64e(JSON.stringify(payload(P))); }
    function importer(txt) {
      var codes = String(txt || "").match(new RegExp(A.code.replace(/\./g, "\\.") + "\\.[A-Za-z0-9_-]+", "g")) || []; if (!codes.length) { toast("Aucun code trouvé"); return; }
      var ok = 0, inc = []; codes.forEach(function (k) { var d; try { d = JSON.parse(b64d(k.slice(A.code.length + 1))); } catch (e) { inc.push("code illisible"); return; }
        var f = trouver(d.n, d.p, d.c); if (!f) { inc.push((d.p + " " + d.n).trim() + (d.c ? " (" + d.c + ")" : "")); return; } poser(f, d, "code"); ok++; });
      alert(ok + " auto-positionnement(s) importé(s)." + (inc.length ? "\nNon reconnus (vérifie l'orthographe) : " + inc.join(", ") : "")); try { A.changed(); } catch (e) {}
    }
    function ecart(cr, E) { var v = A.prof(cr, E), a = A.getAp(E), x = a && a.ev && a.ev[cr.id]; if (!v || v.d == null || !x) return null; return (x.d + x.pos) - (v.d + v.pos); }

    /* ---------- vue élève (lien personnel ou tablette en mode élève) ---------- */
    var LIEN = (function () { var m = /^#auto=(.+)$/.exec(location.hash); if (m) { try { sessionStorage.setItem("epse.lien." + A.app, m[1]); } catch (e) {} return m[1]; } try { return sessionStorage.getItem("epse.lien." + A.app) || ""; } catch (e) { return ""; } })();
    var TAB = "epse.tab." + A.app; /* tablette passée en mode élève : classe choisie */
    var P = null;
    function ctx() {
      var tok = LIEN || ((/^#auto=(.+)$/.exec(location.hash) || [])[1]);
      if (tok) { var t; try { t = JSON.parse(b64d(tok)); } catch (e) { return { err: "Ce lien est incomplet : vérifie que tu l'as bien ouvert en entier depuis ta fiche." }; }
        if (!Array.isArray(t)) return { err: "Ce lien n'est pas valide." }; var x = String(t[3] || ""), fin = x.length === 8 ? x.slice(0, 4) + "-" + x.slice(4, 6) + "-" + x.slice(6) : "";
        if (fin && today() > fin) return { err: "Ce lien était valable jusqu'au " + dIso(fin) + ". Demande à ton enseignant s'il peut rouvrir l'auto-positionnement." };
        return { ident: { n: t[0] || "", p: t[1] || "", c: t[2] || "", x: fin, drop: t[4] && t[5] && t[6] ? { id: t[4], k: t[5], sid: t[6] } : null } }; }
      if (!ouvert()) return { err: "L'auto-positionnement n'est pas ouvert pour le moment." };
      var cl = null; try { cl = sessionStorage.getItem(TAB); } catch (e) {}
      var c = A.classes().filter(function (x) { return x.nom === cl; })[0];
      return { ident: null, classe: c || null };
    }
    function apActif() { if (LIEN || /^#auto=/.test(location.hash)) return true; try { return !!sessionStorage.getItem(TAB); } catch (e) { return false; } }
    function vue() { var v = document.getElementById("epse-ap-" + A.app); if (!v) { css(); v = document.createElement("div"); v.id = "epse-ap-" + A.app; v.className = "epse epse-ap"; v.style.setProperty("--app", A.color); v.style.zIndex = "2147483300"; document.body.appendChild(v); } return v; }
    function apShow() { if (!apActif()) return; document.body.classList.add("epse-lock"); document.querySelectorAll(".epsg").forEach(function (x) { x.remove(); }); renderAp(); }
    function bar(sub, quit) { return '<div class="epse-bar"><span class="ei">' + (A.icon || "") + "</span><b>" + esc(A.nom) + "</b><small>" + esc(sub) + "</small>" + (quit ? '<button data-q="1">🔒 Quitter</button>' : "") + "</div>"; }
    function renderAp() {
      var V = vue(), C = ctx(), G = A.grid(), top = bar("Je me positionne · " + A.ca, !C.ident);
      if (C.err) { V.innerHTML = top + '<div class="ap-in"><div class="epse-card" style="text-align:center"><div style="font-size:44px">🔒</div><h1>Auto-positionnement fermé</h1><p>' + esc(C.err) + "</p></div></div>"; bindQ(V); return; }
      if (!P) { P = { etape: "form", eleve: -1, nom: "", prenom: "", classe: "", ev: {}, reussi: "", ameliorer: "", code: "" }; if (C.ident) { P.nom = C.ident.n; P.prenom = C.ident.p; P.classe = C.ident.c; } }
      var recap = function () { return '<div class="epse-chips" style="justify-content:center;margin:12px 0">' + G.criteres.map(function (cr) { var x = P.ev[cr.id]; return '<span class="epse-chip" style="border-color:' + (x ? DCOL[x.d] : "#ccc") + '"><b>' + esc(cr.nomEl || cr.nom) + "</b><small>" + (x ? esc((G.degresEl || G.degres)[x.d]) : "—") + "</small></span>"; }).join("") + "</div>"; };
      var fin = function (h) { V.innerHTML = top + '<div class="ap-in"><div class="epse-card" style="text-align:center">' + h + "</div></div>"; bindQ(V); var b = V.querySelector("[data-next]"); if (b) b.onclick = function () { P = null; renderAp(); };
        var r = V.querySelector("[data-retry]"); if (r) r.onclick = envoyer; var cp = V.querySelector("[data-copy]"); if (cp) cp.onclick = function () { copier(P.code); }; var md = V.querySelector("[data-mod]"); if (md) md.onclick = function () { P.etape = "form"; renderAp(); }; };
      if (P.etape === "merci") return fin('<div style="font-size:44px">✅</div><h1>Merci ' + esc(P.prenom) + " !</h1><p>Ton positionnement est enregistré.</p>" + recap() + '<button class="epse-btn p" data-next="1">Élève suivant</button>');
      if (P.etape === "envoi") return fin('<div class="epse-spin"></div><h1>Envoi en cours…</h1><p>Ne ferme pas cette page.</p>');
      if (P.etape === "envoye") return fin('<div style="font-size:44px">✅</div><h1>Merci ' + esc(P.prenom) + " !</h1><p>Ton positionnement a bien été <b>envoyé à ton enseignant</b>. Tu n'as rien d'autre à faire.</p>" + recap());
      if (P.etape === "code") return fin("<h1>C'est presque fini, " + esc(P.prenom) + " !</h1>" + (P.echec ? '<p style="color:#C0392B;font-weight:700">L\'envoi automatique n\'a pas fonctionné (connexion ?). Réessaie, ou utilise le code ci-dessous.</p><button class="epse-btn" data-retry="1">Réessayer l\'envoi</button>' : "") +
        "<p>Copie ce code et <b>envoie-le à ton enseignant</b> par la messagerie Pronote :</p><div class=\"epse-code\">" + esc(P.code) + '</div><div class="epse-row" style="justify-content:center"><button class="epse-btn p" data-copy="1">Copier mon code</button><button class="epse-btn" data-mod="1">Modifier mes réponses</button></div>' + recap());
      /* pas à pas (règle commune) : 0 = qui es-tu, 1…N = un critère par écran, N+1 = mes mots + récapitulatif */
      var N = G.criteres.length, DGL = G.degresEl || G.degres; if (P.step == null) P.step = 0; P.step = Math.max(0, Math.min(N + 1, P.step));
      var ident, ok1 = true, corps;
      if (C.ident) ident = '<p>Bonjour <b>' + esc((P.prenom + " " + P.nom).trim()) + "</b>" + (P.classe ? " · " + esc(P.classe) : "") + "</p>";
      else if (C.classe && C.classe.eleves.length) { ident = '<label class="epse-mut" style="font-weight:800;font-size:17px">Je suis<select class="f" data-who="1" style="min-height:54px;font-size:17px"><option value="-1">— choisis ton nom —</option>' + C.classe.eleves.map(function (e, i) { var n = A.name(e); return '<option value="' + i + '"' + (P.eleve === i ? " selected" : "") + ">" + esc((n.prenom + " " + n.nom).trim()) + "</option>"; }).join("") + "</select></label>"; ok1 = P.eleve >= 0; }
      else { ident = '<p class="epse-mut">Aucune liste d\'élèves pour cette classe : demande à ton enseignant.</p>'; ok1 = false; }
      var prog = '<div class="epse-prog">' + Array.apply(null, Array(N + 2)).map(function (_, i) { return '<i class="' + (i < P.step ? "ok" : i === P.step ? "on" : "") + '"></i>'; }).join("") + "<span>Étape " + (P.step + 1) + " / " + (N + 2) + "</span></div>";
      if (P.step === 0) corps = '<div class="epse-card"><h1>Je me positionne · ' + esc(A.nom) + "</h1>" + ident +
        "<p>Tu vas répondre à <b>" + N + " question" + (N > 1 ? "s" : "") + "</b>, une à la fois. Pour chacune : <b>1.</b> lis les 4 niveaux et touche celui qui te ressemble le plus ; <b>2.</b> précise avec le curseur où tu en es dans ce niveau. Sois honnête : c'est pour t'aider à progresser !</p></div>";
      else if (P.step <= N) { var cr = G.criteres[P.step - 1], x = P.ev[cr.id]; ok1 = !!x;
        corps = '<p class="epse-mut" style="font-weight:800;margin:0 0 6px">Question ' + P.step + " sur " + N + '</p><div class="epse-crit" id="epse-c-' + esc(cr.id) + '"><div class="epse-ch"><b>' + esc(cr.nomEl || cr.nom) + "</b><span>" + esc(cr.afl || "") + "</span></div>" + (cr.butEl || cr.but ? '<p class="epse-mut" style="margin:0 0 8px">' + esc(cr.butEl || cr.but) + "</p>" : "") +
          '<div class="epse-degs">' + [0, 1, 2, 3].map(function (d) { return '<button class="epse-deg' + (x && x.d === d ? " on" : "") + '" style="--dc:' + DCOL[d] + ";--dt:" + DTINT[d] + '" data-c="' + esc(cr.id) + '" data-d="' + d + '"><b>Niveau ' + (d + 1) + " · " + esc(DGL[d]) + "</b>" + esc((cr.descEl || cr.desc)[d] || "") + "</button>"; }).join("") + "</div>" +
          (x ? '<div class="epse-intra" style="--dc:' + DCOL[x.d] + '"><span>Dans ce niveau, je suis…</span><input type="range" min="0" max="4" step="1" value="' + Math.round(x.pos * 4) + '" data-p="' + esc(cr.id) + '"><b id="epse-pv-' + esc(cr.id) + '" style="color:' + DCOL[x.d] + '">' + esc(posLbl(x.d, x.pos)) + "</b></div>" : "") + "</div>"; }
      else corps = '<div class="epse-card"><h2 style="margin-top:0">Pour finir, avec tes mots</h2><label class="epse-mut" style="font-weight:800">Ce que je pense avoir réussi<textarea rows="3" data-t="reussi" placeholder="J\'ai réussi à…">' + esc(P.reussi) + '</textarea></label><label class="epse-mut" style="font-weight:800">Ce que je veux améliorer<textarea rows="3" data-t="ameliorer" placeholder="Je voudrais…">' + esc(P.ameliorer) + "</textarea></label></div>" +
        '<div class="epse-card"><b>Mes réponses</b> <span class="epse-mut">(touche une réponse pour la changer)</span>' + G.criteres.map(function (cr, i) { var x = P.ev[cr.id];
          return '<button class="epse-ri" data-go="' + (i + 1) + '" style="--dc:' + (x ? DCOL[x.d] : "#bbb") + '"><span>' + esc(cr.nomEl || cr.nom) + "</span><b>" + (x ? "Niveau " + (x.d + 1) + " · " + esc(posLbl(x.d, x.pos)) : "à faire") + "</b></button>"; }).join("") + "</div>";
      var nav = '<div class="epse-nav">' + (P.step ? '<button class="epse-btn" data-prev="1">← Retour</button>' : "<span></span>") + (P.step <= N ? '<button class="epse-btn p" data-suiv="1"' + (ok1 ? "" : " disabled") + ">Suivant →</button>" : '<button class="epse-btn p" data-ok="1">Valider mon positionnement</button>') + "</div>";
      V.innerHTML = top + '<div class="ap-in">' + prog + corps + nav + "</div>";
      bindQ(V);
      var go = function (k) { P.step = k; renderAp(); V.scrollTop = 0; };
      var w = V.querySelector("[data-who]"); if (w) w.onchange = function () { var i = +w.value, e = C.classe && C.classe.eleves[i], a = e && A.getAp(e);
        if (a && a.ev && Object.keys(a.ev).length && !confirm((A.name(e).prenom || A.name(e).nom) + ", tu t'es déjà positionné(e)" + (a.t ? " le " + new Date(a.t).toLocaleDateString("fr-FR") : "") + ".\nSi tu continues, ta nouvelle réponse remplacera l'ancienne.\n\nOK = c'est moi, je recommence · Annuler = ce n'est pas moi")) { P.eleve = -1; renderAp(); return; }
        P.eleve = i; renderAp(); };
      V.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { var id = b.dataset.c, d = +b.dataset.d; if (!P.ev[id] || P.ev[id].d !== d) P.ev[id] = { d: d, pos: .5 }; renderAp(); }; });
      V.querySelectorAll("[data-p]").forEach(function (r) { r.oninput = function () { var x = P.ev[r.dataset.p]; x.pos = (+r.value) / 4; var s = document.getElementById("epse-pv-" + r.dataset.p); if (s) s.textContent = posLbl(x.d, x.pos); }; });
      V.querySelectorAll("[data-t]").forEach(function (t) { t.oninput = function () { P[t.dataset.t] = t.value; }; });
      /* débuts de phrase à toucher pour aider l'élève à écrire (modifiables : 🎛 Paramètres → Auto-positionnement) */
      try { var AID = { reussi: ["J'ai réussi à ", "Je sais maintenant ", "Je suis fier de "], ameliorer: ["Je veux améliorer ", "La prochaine fois, je ", "J'ai encore du mal à "] };
        if (window.EPSP && EPSP.p) { AID.reussi = EPSP.p({ id: "ap_aide_reussi", sec: "Auto-positionnement", label: "Débuts de phrase : ce que j'ai réussi", type: "list", def: AID.reussi }) || AID.reussi; AID.ameliorer = EPSP.p({ id: "ap_aide_ameliorer", sec: "Auto-positionnement", label: "Débuts de phrase : ce que je veux améliorer", type: "list", def: AID.ameliorer }) || AID.ameliorer; }
        V.querySelectorAll('textarea[data-t="reussi"], textarea[data-t="ameliorer"]').forEach(function (t) { var L = AID[t.dataset.t] || []; if (!L.length || t.parentNode.querySelector(".epse-aide")) return; var d = document.createElement("div"); d.className = "epse-aide"; d.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 2px";
          L.forEach(function (x) { var b = document.createElement("button"); b.type = "button"; b.textContent = String(x).trim() + "…"; b.style.cssText = "min-height:40px;padding:0 12px;border-radius:999px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui,sans-serif;color:#14171C";
            b.onclick = function (ev) { ev.preventDefault(); var s = String(x).replace(/\s*$/, " "); t.value = (t.value && !/\s$/.test(t.value) ? t.value + " " : t.value) + s; P[t.dataset.t] = t.value; t.focus(); }; d.appendChild(b); });
          t.parentNode.insertBefore(d, t); }); } catch (e) {}
      V.querySelectorAll("[data-go]").forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
      var bp = V.querySelector("[data-prev]"); if (bp) bp.onclick = function () { go(P.step - 1); };
      var bs = V.querySelector("[data-suiv]"); if (bs) bs.onclick = function () { if (ok1) go(P.step + 1); };
      var bo = V.querySelector("[data-ok]"); if (bo) bo.onclick = valider;
    }
    function bindQ(V) { var q = V.querySelector("[data-q]"); if (q) q.onclick = quitter; }
    async function quitter() { await A.unlock(); if (!isT_()) return; try { sessionStorage.removeItem(TAB); } catch (e) {} P = null; document.body.classList.remove("epse-lock"); var v = document.getElementById("epse-ap-" + A.app); if (v) v.remove(); try { A.changed(); } catch (e) {} }
    function copier(t) { try { navigator.clipboard.writeText(t).then(function () { toast("Copié !"); }, function () { prompt("Copie ce code :", t); }); } catch (e) { prompt("Copie ce code :", t); } }
    function valider() {
      var G = A.grid(), C = ctx(), manque = G.criteres.filter(function (cr) { return !P.ev[cr.id]; });
      if (manque.length) { toast("Il te manque une réponse"); P.step = G.criteres.indexOf(manque[0]) + 1; renderAp(); vue().scrollTop = 0; return; }
      if (!C.ident) { var c = C.classe, e = c && c.eleves[P.eleve]; if (!e) { toast("Choisis ton nom dans la liste"); P.step = 0; renderAp(); return; } var nn = A.name(e); P.nom = nn.nom; P.prenom = nn.prenom || ""; P.classe = c.nom;
        poser({ e: e }, payload(P), "tablette"); try { A.changed(); } catch (x) {} P.etape = "merci"; renderAp(); vue().scrollTop = 0; return; }
      P.code = codeDe(P);
      if (C.ident.drop && cryptoOk()) { envoyer(); return; }
      P.etape = "code"; renderAp(); vue().scrollTop = 0;
    }
    async function envoyer() {
      var C = ctx(), drop = C.ident && C.ident.drop; if (!drop) return; P.etape = "envoi"; renderAp(); var ok = false, x = "";
      try { var url = urlScript(drop.sid), k = "dan|" + drop.id; x = await chiffrer(drop.k, payload(P));
        await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ drop: { k: k, x: x } }) });
        for (var i = 0; i < 5 && !ok; i++) { await pause(i ? 2000 : 800); var r = await jsonpGet(url, { dropchk: k }); if (r && r.drop && r.drop === x.slice(0, 16)) ok = true; } } catch (e) {}
      P.echec = !ok; P.etape = ok ? "envoye" : "code"; renderAp();
    }
    M.modeEleve = function (classe) { if (!ouvert()) { toast("Ouvre d'abord l'auto-positionnement"); return; } try { sessionStorage.setItem(TAB, classe); } catch (e) {} P = null; apShow(); };
    if (LIEN && location.hash !== HASH + LIEN) try { history.replaceState(null, "", location.pathname + location.search + HASH + LIEN); } catch (e) {}
    if (apActif()) { if (document.body) apShow(); else document.addEventListener("DOMContentLoaded", apShow); }
    addEventListener("hashchange", function () { if (/^#auto=/.test(location.hash)) apShow(); });
    M.actif = apActif;

    /* ---------- carte « Auto-positionnement » (bilan, côté enseignant) ---------- */
    M.card = function (c) {
      var s = S(), cfg = envoi(), G = A.grid(), cs = G.criteres, recu = c.eleves.filter(function (e) { var a = A.getAp(e); return a && a.ev && Object.keys(a.ev).length; });
      var rows = c.eleves.map(function (e) { var a = A.getAp(e), n = A.name(e);
        var co = coMoy(A.app, c.nom, ((n.prenom || "") + " " + (n.nom || "")).trim());
        return '<tr><td class="l">' + esc((n.prenom + " " + n.nom).trim()) + (co ? ' <small class="epse-mut" title="Observé par : ' + esc(co.qui.join(", ")) + '">👥 ' + co.n + "</small>" : "") + "</td>" + cs.map(function (cr) { var v = A.prof(cr, e), x = a && a.ev && a.ev[cr.id], g = ecart(cr, e), z = co && co.ev[cr.id];
          return "<td>" + (v && v.d != null ? '<span class="epse-d" style="background:' + DCOL[v.d] + '">D' + (v.d + 1) + "</span>" : "–") + (x ? ' <span class="epse-d e" style="border-color:' + DCOL[x.d] + ";color:" + DCOL[x.d] + '">🙋 D' + (x.d + 1) + "</span>" : "") + (z ? ' <span class="epse-d e" style="border-style:dashed;border-color:' + DCOL[z.d] + ";color:" + DCOL[z.d] + '">👥 D' + (z.d + 1) + "</span>" : "") + (g != null && Math.abs(g) > .6 ? (g > 0 ? " ▲" : " ▼") : "") + "</td>"; }).join("") +
          '<td class="l"><small>' + (a ? new Date(a.t || Date.now()).toLocaleDateString("fr-FR") + " · " + ({ lien: "lien", code: "code", tablette: "tablette" }[a.via] || "") : '<span class="epse-mut">pas encore</span>') + "</small>" + (a && (a.r || a.m) ? '<div class="epse-mut" style="font-size:12px">' + (a.r ? "✓ " + esc(a.r) : "") + (a.r && a.m ? "<br>" : "") + (a.m ? "→ " + esc(a.m) : "") + "</div>" : "") + "</td></tr>"; }).join("");
      return '<div class="epse-card"><h2>🙋 Auto-positionnement des élèves</h2>' +
        '<div class="epse-row"><label><input type="checkbox" data-ap-on' + (s.apOuvert ? " checked" : "") + "> Autoriser l'auto-positionnement</label><label>jusqu'au <input type=\"date\" data-ap-date value=\"" + esc(s.apJusqua || "") + '" min="' + today() + '"></label></div>' +
        '<p class="epse-mut">' + esc(etat()) + "</p>" +
        '<div class="epse-row"><button class="epse-btn" data-co-open>👥 Coévaluation entre élèves : ma grille, ouverture, résultats</button></div>' +
        '<p class="epse-mut">' + (cfg ? "✓ Envoi automatique actif (" + (cfg.src === "commun" ? "ton script commun" : cfg.src === "danse" ? "ancien script de Danse" : "script réglé ici") + ", chiffré) : les positionnements arrivent tout seuls." : "⚠ Envoi automatique inactif : règle le partage entre tablettes (script commun, à jour). En attendant, l'élève obtient un code à t'envoyer.") + "</p>" +
        '<div class="epse-row"><button class="epse-btn p" data-ap-tab' + (ouvert() ? "" : " disabled") + ">🙋 Passer cette tablette en mode élève (" + esc(c.nom) + ")</button>" + (cfg ? '<button class="epse-btn" data-ap-rel>Relever maintenant</button>' : "") + "</div>" +
        '<details><summary class="epse-mut" style="cursor:pointer">Codes reçus (si l\'envoi a échoué) · réglage de l\'envoi</summary><textarea rows="2" data-ap-codes placeholder="' + esc(A.code) + '.eyJu…"></textarea><div class="epse-row"><button class="epse-btn" data-ap-imp>Importer les codes</button></div>' +
        '<div class="epse-row"><input type="text" data-ap-u placeholder="https://script.google.com/macros/s/…/exec (vide = ton script commun)" value="' + esc(s.envoiUrl || "") + '" style="flex:2"><input type="password" data-ap-k placeholder="Clé secrète" value="' + esc(s.envoiCle || "") + '" style="flex:1"><button class="epse-btn" data-ap-save>Enregistrer</button></div></details>' +
        '<h3 style="margin:14px 0 6px">Suivi : ' + recu.length + " / " + c.eleves.length + ' élève(s) positionné(s)</h3><p class="epse-mut">D = toi · 🙋 = l\'élève · 👥 = moyenne des camarades (quand la coévaluation reprend cette grille).</p><div style="overflow:auto"><table><tr><th class="l">Élève</th>' + cs.map(function (cr) { return "<th>" + esc(cr.nomEl || cr.nom) + "</th>"; }).join("") + '<th class="l">Reçu · ses mots</th></tr>' + rows + "</table></div></div>";
    };
    M.bindCard = function (root, c) {
      var q = function (s) { return root.querySelector(s); }, ch = function () { try { A.changed(); } catch (e) {} };
      if (q("[data-ap-on]")) q("[data-ap-on]").onchange = function (e) { var s = S(), o = { apOuvert: e.target.checked }; if (e.target.checked && (!s.apJusqua || s.apJusqua < today())) o.apJusqua = plusJours(14); A.setSettings(o); ch(); };
      if (q("[data-co-open]")) q("[data-co-open]").onclick = function () { coEdit({ app: A.app, nom: A.nom, color: A.color, cls: c && c.nom }); };
      if (q("[data-ap-date]")) q("[data-ap-date]").onchange = function (e) { A.setSettings({ apJusqua: e.target.value }); ch(); };
      if (q("[data-ap-tab]")) q("[data-ap-tab]").onclick = function () { M.modeEleve(c.nom); };
      if (q("[data-ap-rel]")) q("[data-ap-rel]").onclick = function (e) { e.target.disabled = true; relever(true).then(function (r) { e.target.disabled = false; toast(msg(r)); if (r && r.n) ch(); }); };
      if (q("[data-ap-imp]")) q("[data-ap-imp]").onclick = function () { importer(q("[data-ap-codes]").value); };
      if (q("[data-ap-save]")) q("[data-ap-save]").onclick = function () { A.setSettings({ envoiUrl: q("[data-ap-u]").value.trim(), envoiCle: q("[data-ap-k]").value.trim() }); toast("Enregistré"); ch(); };
    };

    /* ---------- PDF ---------- */
    var sanCache = new Map();
    function rgbH(h) { var n = parseInt(h.slice(1), 16); return PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }
    function san(font, s) { s = String(s == null ? "" : s).replace(/[   ​]/g, " ").replace(/[‑]/g, "-").replace(/\t/g, " ").replace(/[’]/g, "'");
      var ok = sanCache.get(font); if (!ok) { ok = new Map(); sanCache.set(font, ok); } var out = "";
      for (var ch of s) { if (ch === "\n") { out += ch; continue; } var v = ok.get(ch); if (v === undefined) { try { font.encodeText(ch); v = true; } catch (e) { v = false; } ok.set(ch, v); } if (v) out += ch; } return out; }
    function wrap(s, font, size, w) { s = san(font, s); var out = [];
      s.split("\n").forEach(function (para) { var words = para.split(/\s+/).filter(Boolean), line = "";
        words.forEach(function (wd) { var t = line ? line + " " + wd : wd; if (font.widthOfTextAtSize(t, size) <= w) { line = t; return; } if (line) out.push(line);
          if (font.widthOfTextAtSize(wd, size) > w) { var part = ""; for (var ch of wd) { if (font.widthOfTextAtSize(part + ch, size) > w) { out.push(part); part = ch; } else part += ch; } line = part; } else line = wd; });
        out.push(line); }); return out.length ? out : [""]; }
    async function doc0() { await libs(); var doc = await PDFLib.PDFDocument.create(); doc.setTitle(A.nom + " EPS — positionnement"); doc.setCreator(A.nom + " EPS");
      return { doc: doc, F: { r: await doc.embedFont(PDFLib.StandardFonts.Helvetica), b: await doc.embedFont(PDFLib.StandardFonts.HelveticaBold), o: await doc.embedFont(PDFLib.StandardFonts.HelveticaOblique) } }; }
    function PT(page, s, x, y, size, font, color) { page.drawText(san(font, s), { x: x, y: y, size: size, font: font, color: color || PDFLib.rgb(.106, .118, .141) }); }
    function PLn(page, arr, x, y, size, font, lh, color) { arr.forEach(function (l, i) { PT(page, l, x, y - i * lh, size, font, color); }); return arr.length * lh; }
    function headTxt(o) { try { if (window.EPSR && EPSR.head) return EPSR.head(o); } catch (e) {} return { l1: o.act + (o.titre ? " — " + o.titre : ""), l2: "EPS · " + o.ca, r1: o.nom || "", r2: [o.classe, o.date].filter(Boolean).join(" · ") }; }
    function conseil(E, el) { var G = A.grid(), cs = G.criteres.filter(function (cr) { var v = A.prof(cr, E); return v && v.d != null; }); if (!cs.length) return "";
      var w = cs.slice().sort(function (a, b) { var va = A.prof(a, E), vb = A.prof(b, E); return (va.d + va.pos) - (vb.d + vb.pos); })[0], v = A.prof(w, E);
      if (v.d >= 3) return el ? "Je continue ainsi : j'ai atteint le meilleur niveau sur tous les critères." : "Très bonne maîtrise sur tous les critères.";
      var D = el ? (w.descEl || w.desc) : w.desc; return el ? "Je travaille « " + (w.nomEl || w.nom) + " ». Mon prochain objectif : " + (D[v.d + 1] || "") : w.nom + (w.afl ? " (" + w.afl + ")" : "") + " — pour atteindre le degré " + (v.d + 2) + " : " + (D[v.d + 1] || ""); }
    function qrPdf(page, texte, x, y, size) { var qr = new QRLib.QRCode(-1, QRLib.ECL.L); qr.addData(unescape(encodeURIComponent(texte))); qr.make();
      var n = qr.getModuleCount(), s = size / (n + 4), ink = PDFLib.rgb(0, 0, 0); page.drawRectangle({ x: x, y: y, width: size, height: size, color: PDFLib.rgb(1, 1, 1) }); var x0 = x + 2 * s, y0 = y + 2 * s;
      for (var r = 0; r < n; r++) { var k = 0; while (k < n) { if (!qr.isDark(r, k)) { k++; continue; } var k2 = k; while (k2 < n && qr.isDark(r, k2)) k2++; page.drawRectangle({ x: x0 + k * s, y: y0 + (n - r - 1) * s, width: (k2 - k) * s + .02, height: s + .02, color: ink }); k = k2; } } return size; }
    function lienPdf(doc, page, url, x, y, w, h) { var cx = doc.context, an = cx.register(cx.obj({ Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFLib.PDFString.of(url) } }));
      var ex = page.node.lookupMaybe(PDFLib.PDFName.of("Annots"), PDFLib.PDFArray); if (ex) ex.push(an); else page.node.set(PDFLib.PDFName.of("Annots"), cx.obj([an])); }
    function fullN(E) { var n = A.name(E); return ((n.prenom || "") + " " + (n.nom || "")).trim(); }
    function pageEleve(ctx, c, E, url, el) {
      var doc = ctx.doc, F = ctx.F, G = A.grid(), PW = 841.89, PH = 595.28, Mg = 26, W = PW - 2 * Mg, ink = PDFLib.rgb(.106, .118, .141), grey = PDFLib.rgb(.42, .43, .47), light = PDFLib.rgb(.86, .85, .82), white = PDFLib.rgb(1, 1, 1), app = rgbH(A.color);
      var LW = 170, CW = (W - LW) / 4, pad = 5, abs = A.absent(E), n20 = abs ? null : A.note(E), ap = A.getAp(E), a = ap && ap.ev && Object.keys(ap.ev).length ? ap.ev : null;
      var avecLien = !abs && ((!!url && ouvert(c)) || !!a), HL = avecLien ? 90 : 0, comm = (A.comment(E) || "").trim(), obj = abs ? "" : conseil(E, el), extra = (A.extras ? A.extras(c, E) : []) || [];
      var DG = el ? (G.degresEl || G.degres) : G.degres;
      function mesure(fs) { var lh = fs * 1.22;
        var rows = G.criteres.map(function (cr) { var nm = el ? (cr.nomEl || cr.nom) : cr.nom, bt = el ? (cr.butEl || cr.but || "") : (cr.but || ""), D = el ? (cr.descEl || cr.desc) : cr.desc;
          var tl = wrap(nm, F.b, fs + 1.2, LW - 2 * pad), sl = wrap(bt, F.o, fs - .8, LW - 2 * pad), labelH = tl.length * (fs + 1.2) * 1.2 + 11 + sl.length * (fs - .8) * 1.22, cells = [0, 1, 2, 3].map(function (d) { return wrap(D[d] || "", F.r, fs, CW - 2 * pad); });
          return { cr: cr, tl: tl, sl: sl, cells: cells, h: Math.max(labelH, 12 + Math.max.apply(null, cells.map(function (l) { return l.length; })) * lh) + 2 * pad, gauge: 24 }; });
        var footW = (W - 120 - 16) / 2, cl1 = wrap(comm || "—", F.r, fs + .4, footW - 14), cl2 = wrap(obj || "—", F.r, fs + .4, footW - 14), footH = Math.max(58, 24 + Math.max(cl1.length, cl2.length) * (fs + .4) * 1.25);
        return { fs: fs, lh: lh, rows: rows, footW: footW, cl1: cl1, cl2: cl2, footH: footH, total: rows.reduce(function (s, r) { return s + r.h + r.gauge; }, 0) + footH }; }
      var dispo = PH - 2 * Mg - 58 - 18 - 18 - 14 - 10 - HL, L = null; for (var fs = 9.6; fs >= 5.6; fs -= .2) { L = mesure(fs); if (L.total <= dispo) break; }
      var page = doc.addPage([PW, PH]), y = PH - Mg, H = headTxt({ act: A.nom, titre: el ? "Mon positionnement" : "Évaluation", ca: A.ca, nom: fullN(E), classe: c.nom, date: dateFR() });
      page.drawRectangle({ x: Mg, y: y - 52, width: W, height: 52, color: rgbH("#14171C") }); page.drawRectangle({ x: Mg, y: y - 52, width: 6, height: 52, color: app });
      PT(page, H.l1, Mg + 18, y - 22, 15, F.b, white); PT(page, H.l2, Mg + 18, y - 40, 9, F.r, PDFLib.rgb(.663, .682, .722));
      PT(page, H.r1, Mg + W - 16 - F.b.widthOfTextAtSize(san(F.b, H.r1), 15), y - 22, 15, F.b, white); PT(page, H.r2, Mg + W - 16 - F.r.widthOfTextAtSize(san(F.r, H.r2), 9), y - 40, 9, F.r, PDFLib.rgb(.663, .682, .722));
      y -= 70;
      PT(page, (abs ? (abs === "ABS" ? "ABSENT(E)" : "DISPENSÉ(E)") + "   ·   " : "") + (extra.join("   ·   ") || " "), Mg, y, 9.5, F.b, ink);
      var lx = Mg + W - 300; page.drawSvgPath("M0 0 L10 0 L5 8 Z", { x: lx, y: y + 8, color: ink }); PT(page, el ? "Positionnement de mon enseignant" : "Positionnement du professeur", lx + 14, y, 8, F.r, grey);
      if (a) { lx += 165; page.drawCircle({ x: lx + 5, y: y + 3, size: 4, borderColor: app, borderWidth: 1.6, color: white }); PT(page, el ? "Mon auto-positionnement" : "Auto-positionnement de l'élève", lx + 14, y, 8, F.r, grey); }
      y -= 18; PT(page, el ? "Ce qui est évalué" : "Critères", Mg + pad, y, 8, F.b, grey);
      for (var d0 = 0; d0 < 4; d0++) { var x0 = Mg + LW + d0 * CW; page.drawRectangle({ x: x0 + 1, y: y - 4, width: CW - 2, height: 3, color: rgbH(DCOL[d0]) }); PT(page, (el ? "" : "D" + (d0 + 1) + " · ") + DG[d0], x0 + pad, y + 2, 8.6, F.b, rgbH(DCOL[d0])); }
      y -= 10; var fsz = L.fs, lh = L.lh;
      L.rows.forEach(function (r) { var cr = r.cr, top = y, h = r.h, sel = A.prof(cr, E), au = a ? a[cr.id] : null; if (sel && sel.d == null) sel = null;
        page.drawRectangle({ x: Mg, y: top - h, width: W, height: h, borderColor: light, borderWidth: .7 }); page.drawRectangle({ x: Mg, y: top - h, width: LW, height: h, color: PDFLib.rgb(.965, .957, .98) });
        var ty = top - pad - fsz - 1; PLn(page, r.tl, Mg + pad, ty, fsz + 1.2, F.b, (fsz + 1.2) * 1.2, ink); ty -= r.tl.length * (fsz + 1.2) * 1.2;
        var mx = A.max ? A.max(cr, E) : cr.max; PT(page, (cr.afl ? cr.afl + " · " : "") + (mx != null ? fr(mx) + " pts" : ""), Mg + pad, ty, fsz - .6, F.b, app); ty -= 11; PLn(page, r.sl, Mg + pad, ty, fsz - .8, F.o, (fsz - .8) * 1.22, grey);
        for (var d = 0; d < 4; d++) { var cx = Mg + LW + d * CW, on = sel && sel.d === d, aon = au && au.d === d;
          if (on) page.drawRectangle({ x: cx + 1.5, y: top - h + 1.5, width: CW - 3, height: h - 3, color: rgbH(DTINT[d]), borderColor: rgbH(DCOL[d]), borderWidth: 1.8 });
          else page.drawLine({ start: { x: cx, y: top }, end: { x: cx, y: top - h }, thickness: .7, color: light });
          var bx = cx + pad;
          if (on) { var t = el ? "ENSEIGNANT" : "PROFESSEUR", tw = F.b.widthOfTextAtSize(t, 6.2) + 8; page.drawRectangle({ x: bx, y: top - pad - 9, width: tw, height: 9, color: rgbH(DCOL[d]) }); PT(page, t, bx + 4, top - pad - 7, 6.2, F.b, white); bx += tw + 4; }
          if (aon) { var t2 = el ? "MOI" : "ÉLÈVE", tw2 = F.b.widthOfTextAtSize(san(F.b, t2), 6.2) + 8; page.drawRectangle({ x: bx, y: top - pad - 9, width: tw2, height: 9, borderColor: app, borderWidth: 1, color: white }); PT(page, t2, bx + 4, top - pad - 7, 6.2, F.b, app); }
          PLn(page, r.cells[d], cx + pad, top - pad - 12 - fsz + 1, fsz, F.r, lh, on || !sel ? ink : grey); }
        y = top - h; var gy = y - 13;
        if (sel) { PT(page, (el ? DG[sel.d] : "Degré " + (sel.d + 1)) + (sel.pts != null && mx != null ? "  ·  " + fr(sel.pts) + " / " + fr(mx) + " pts" : ""), Mg + pad, gy + 1, Math.min(9, fsz + .6), F.b, rgbH(DCOL[sel.d])); PT(page, posLbl(sel.d, sel.pos), Mg + pad, gy - 8.5, Math.min(7.5, fsz), F.r, grey); }
        else PT(page, abs ? "—" : "Non évalué", Mg + pad, gy - 2, fsz, F.b, grey);
        for (var d2 = 0; d2 < 4; d2++) { var gx = Mg + LW + d2 * CW + 3; page.drawRectangle({ x: gx, y: gy - 3, width: CW - 6, height: 6, color: sel && sel.d === d2 ? rgbH(DCOL[d2]) : rgbH(DTINT[d2]) }); }
        if (au) { var ax = Mg + LW + au.d * CW + 3 + au.pos * (CW - 6); page.drawCircle({ x: ax, y: gy, size: 4.6, borderColor: app, borderWidth: 1.8, color: white }); }
        if (sel) { var px = Mg + LW + sel.d * CW + 3 + (sel.pos || 0) * (CW - 6); page.drawSvgPath("M-5 0 L5 0 L0 8 Z", { x: px, y: gy + 13, color: ink }); page.drawLine({ start: { x: px, y: gy + 5 }, end: { x: px, y: gy - 5 }, thickness: 1.6, color: ink }); }
        y -= r.gauge; });
      y -= 4; var fx = Mg, fh = L.footH;
      page.drawRectangle({ x: fx, y: y - fh, width: 120, height: fh, color: rgbH("#1B1E24") }); page.drawRectangle({ x: fx, y: y - fh, width: 120, height: 3, color: app });
      PT(page, el ? "Ma note" : "Note", fx + 10, y - 16, 9, F.b, PDFLib.rgb(.663, .682, .722));
      var nt = abs ? abs : (n20 == null ? "—" : fr(n20)); PT(page, nt, fx + 10, y - fh / 2 - 12, 26, F.b, white);
      if (!abs && n20 != null) PT(page, "/ 20", fx + 14 + F.b.widthOfTextAtSize(san(F.b, nt), 26), y - fh / 2 - 12, 11, F.r, white); fx += 128;
      var box = function (titre, arr, col) { page.drawRectangle({ x: fx, y: y - fh, width: L.footW, height: fh, borderColor: light, borderWidth: .8 }); page.drawRectangle({ x: fx, y: y - fh, width: 3, height: fh, color: col });
        PT(page, titre, fx + 10, y - 14, 9, F.b, col); PLn(page, arr, fx + 10, y - 27, fsz + .4, F.r, (fsz + .4) * 1.25, ink); fx += L.footW + 8; };
      box(el ? "Le mot de mon enseignant" : "Commentaire du professeur", L.cl1, rgbH("#1F5F8B")); box(el ? "Pour progresser" : "Axe de progrès", L.cl2, rgbH("#2e9e5b"));
      if (avecLien) { var by = y - fh - 8, bh = 82;
        page.drawRectangle({ x: Mg, y: by - bh, width: W, height: bh, color: rgbH("#F5F3EE"), borderColor: app, borderWidth: 1.2 });
        /* auto-positionnement déjà fait (demande de l'enseignant, 28/11/2026) : on ne redemande pas à l'élève de se positionner, on lui rappelle où il s'était situé */
        var dejaL = a ? G.criteres.filter(function (cr) { return a[cr.id] && a[cr.id].d != null; }) : [];
        if (dejaL.length) { /* une colonne par élément évalué, avec le bandeau de couleur du degré où l'élève s'était situé (demande du 28/11/2026) */
          PT(page, el ? "Mon auto-positionnement : voici où je m'étais situé(e)" : "Auto-positionnement de l'élève", Mg + 10, by - 15, 11, F.b, app);
          var NC = G.criteres.length, gap = 8, cw = (W - 20 - gap * (NC - 1)) / NC, fz = NC > 5 ? 6.6 : 7.6;
          G.criteres.forEach(function (cr, ci) { var x0 = Mg + 10 + ci * (cw + gap), z = a[cr.id] && a[cr.id].d != null ? a[cr.id] : null, nm = wrap(String((el && cr.nomEl) || cr.nom || ""), F.b, fz, cw - 4).slice(0, 3);
            PLn(page, nm, x0 + 2, by - 28, fz, F.b, fz * 1.18, ink);
            var hy = by - bh + 7, hh = 19; page.drawRectangle({ x: x0, y: hy, width: cw, height: hh, color: z ? rgbH(DCOL[z.d]) : rgbH("#E6E1D6") });
            var lb = z ? "D" + (z.d + 1) + " · " + DG[z.d] : "non renseigné", ls = 9.5; while (ls > 6 && F.b.widthOfTextAtSize(san(F.b, lb), ls) > cw - 8) ls -= .5;
            PT(page, lb, x0 + (cw - F.b.widthOfTextAtSize(san(F.b, lb), ls)) / 2, hy + (hh - ls) / 2 + 1.5, ls, F.b, z ? white : grey); });
          PT(page, A.nom + " EPS — " + (el ? "grille en langage élève" : "grille enseignant") + " · document généré le " + dateFR(), Mg, Mg - 12, 6.5, F.r, grey); return; }
        var q = qrPdf(page, url, Mg + 6, by - bh + 4, bh - 8), tx0 = Mg + 16 + q, auto = false; try { auto = JSON.parse(b64d(url.split(/#(?:auto|eleve)=/)[1])).length > 4; } catch (x) {}
        PT(page, el ? "Et moi, où je me situe ? Je me positionne !" : "Auto-positionnement de l'élève", tx0, by - 24, 12, F.b, app);
        var m = "Scanne le QR code ou clique ici pour te positionner toi-même dans les niveaux" + (jusquaDe(c) ? " (lien valable jusqu'au " + dIso(jusquaDe(c)) + ")" : "") + ". " + (auto ? "Quand tu valides, ton positionnement est envoyé directement à ton enseignant." : "Ensuite, envoie le code obtenu à ton enseignant par la messagerie Pronote.");
        PLn(page, wrap(m, F.r, 9.2, W - (tx0 - Mg) - 160), tx0, by - 42, 9.2, F.r, 11.6, ink);
        var bw = 128, bx2 = Mg + W - bw - 12, bby = by - bh / 2 - 13; page.drawRectangle({ x: bx2, y: bby, width: bw, height: 26, color: app });
        var lb = "Je me positionne  >"; PT(page, lb, bx2 + (bw - F.b.widthOfTextAtSize(lb, 10)) / 2, bby + 9, 10, F.b, white); lienPdf(doc, page, url, Mg, by - bh, W, bh); }
      PT(page, A.nom + " EPS — " + (el ? "grille en langage élève" : "grille enseignant") + " · document généré le " + dateFR(), Mg, Mg - 12, 6.5, F.r, grey);
    }
    async function pageLien(ctx, c, E, el) { var u = ouvert(c) && !A.absent(E) ? await lien(E, c) : ""; pageEleve(ctx, c, E, u, el); }
    function nomPdf(c, E) { var n = A.name(E); return (safe(n.nom) + "_" + safe(n.prenom || "") + "_" + safe(A.nom) + "_" + safe(c.nom) + ".pdf").replace(/__+/g, "_"); }
    async function ficheBytes(c, E, el) { var ctx = await doc0(); await pageLien(ctx, c, E, el); return ctx.doc.save(); }
    async function recapBytes(c) {
      var ctx = await doc0(), doc = ctx.doc, F = ctx.F, G = A.grid(), PW = 595.28, PH = 841.89, Mg = 32, W = PW - 2 * Mg, ink = PDFLib.rgb(.106, .118, .141), grey = PDFLib.rgb(.42, .43, .47), light = PDFLib.rgb(.88, .87, .85);
      var cols = [{ t: "Élève", w: 150 }].concat(G.criteres.map(function (cr) { return { t: cr.nom.length > 16 ? cr.nom.slice(0, 15) + "." : cr.nom, w: 72 }; })).concat([{ t: "Note /20", w: 48 }, { t: "Auto (élève)", w: 0 }]);
      cols[cols.length - 1].w = Math.max(40, W - cols.slice(0, -1).reduce(function (s, x) { return s + x.w; }, 0)); var page, y, num = 0;
      var H = headTxt({ act: A.nom, titre: "Récapitulatif", ca: A.ca, nom: c.nom, classe: "", date: dateFR() });
      var entete = function () { page = doc.addPage([PW, PH]); num++; y = PH - Mg; page.drawRectangle({ x: Mg, y: y - 44, width: W, height: 44, color: rgbH("#14171C") }); page.drawRectangle({ x: Mg, y: y - 44, width: 6, height: 44, color: rgbH(A.color) });
        PT(page, H.l1 + " · " + c.nom, Mg + 16, y - 19, 13, F.b, PDFLib.rgb(1, 1, 1)); PT(page, H.l2 + " · " + dateFR(), Mg + 16, y - 34, 8, F.r, PDFLib.rgb(.663, .682, .722));
        y -= 60; var x = Mg; cols.forEach(function (k) { PT(page, k.t, x + 4, y, 7.6, F.b, grey); x += k.w; }); y -= 6; page.drawLine({ start: { x: Mg, y: y }, end: { x: Mg + W, y: y }, thickness: 1, color: ink }); PT(page, "Page " + num, Mg + W - 30, Mg - 14, 7, F.r, grey); };
      entete(); var notes = [];
      c.eleves.forEach(function (E, i) { if (y < Mg + 30) entete(); var rh = 17, abs = A.absent(E), n = abs ? null : A.note(E); if (n != null) notes.push(n);
        if (i % 2) page.drawRectangle({ x: Mg, y: y - rh, width: W, height: rh, color: PDFLib.rgb(.975, .97, .96) }); var x = Mg, by = y - 12;
        var fit = function (s, w, f, sz) { s = san(f, s); while (s && f.widthOfTextAtSize(s, sz) > w - 8) s = s.slice(0, -1); return s; };
        PT(page, fit(fullN(E), cols[0].w, F.b, 8.5), x + 4, by, 8.5, F.b, ink); x += cols[0].w;
        G.criteres.forEach(function (cr, k) { var v = A.prof(cr, E); if (v && v.d != null) { page.drawRectangle({ x: x + 4, y: by - 3, width: 18, height: 11, color: rgbH(DTINT[v.d]) }); PT(page, "D" + (v.d + 1), x + 6.5, by, 7.5, F.b, rgbH(DCOL[v.d])); if (v.pts != null) PT(page, fr(v.pts), x + 27, by, 8, F.r, ink); } else PT(page, "—", x + 6, by, 8, F.r, grey); x += cols[1 + k].w; });
        PT(page, abs || fr(n), x + 4, by, 9, F.b, ink); x += cols[cols.length - 2].w;
        var ap = A.getAp(E); PT(page, ap && ap.ev ? G.criteres.map(function (cr) { var z = ap.ev[cr.id]; return z ? "D" + (z.d + 1) : "–"; }).join(" ") : "", x + 4, by, 7.5, F.r, grey);
        y -= rh; page.drawLine({ start: { x: Mg, y: y }, end: { x: Mg + W, y: y }, thickness: .4, color: light }); });
      if (y < Mg + 40) entete(); y -= 20; var moy = notes.length ? notes.reduce(function (s, v) { return s + v; }, 0) / notes.length : null;
      PT(page, "Élèves notés : " + notes.length + " / " + c.eleves.length + "    Moyenne : " + fr(moy) + "    Min : " + (notes.length ? fr(Math.min.apply(null, notes)) : "—") + "    Max : " + (notes.length ? fr(Math.max.apply(null, notes)) : "—"), Mg, y, 9, F.b, ink);
      return doc.save();
    }
    function err(e) { console.error(e); toast("Erreur lors de la création du PDF (la première fois, il faut une connexion)"); }
    M.pdfEleve = async function (c, E, el) { try { download(new Blob([await ficheBytes(c, E, el !== false)], { type: "application/pdf" }), nomPdf(c, E)); } catch (e) { err(e); } };
    M.pdfTous = async function (c, el) { if (!c.eleves.length) { toast("Aucun élève"); return; } toast("Préparation des fiches…");
      try { var ctx = await doc0(); for (var i = 0; i < c.eleves.length; i++) await pageLien(ctx, c, c.eleves[i], el !== false); download(new Blob([await ctx.doc.save()], { type: "application/pdf" }), safe(A.nom) + "_" + safe(c.nom) + "_fiches.pdf"); } catch (e) { err(e); } };
    M.pdfRecap = async function (c) { try { download(new Blob([await recapBytes(c)], { type: "application/pdf" }), safe(A.nom) + "_" + safe(c.nom) + "_recapitulatif.pdf"); } catch (e) { err(e); } };
    M.zip = async function (c, el) { if (!c.eleves.length) { toast("Aucun élève"); return; } toast("Préparation des PDF…");
      try { await libs(); var zip = new JSZip(), dos = zip.folder(safe(A.nom) + "_" + safe(c.nom)); for (var i = 0; i < c.eleves.length; i++) dos.file(nomPdf(c, c.eleves[i]), await ficheBytes(c, c.eleves[i], el !== false));
        dos.file("_Recapitulatif_" + safe(c.nom) + ".pdf", await recapBytes(c));
        download(await zip.generateAsync({ type: "blob" }), safe(A.nom) + "_" + safe(c.nom) + "_" + dateFR().replace(/\//g, "-") + ".zip"); toast(c.eleves.length + " PDF prêts dans le ZIP"); } catch (e) { err(e); } };
    /* même ordre que Volley (demande du 27/11/2026) : Export en tête (fiches, récapitulatif, tableur, Pronote, publication), puis 🙋 auto-positionnement, puis le tableau */
    M.exportsHtml = function (c) { return '<div class="epse-card"><h2>📤 Export' + (c && c.nom ? " – " + esc(c.nom) : "") + "</h2>" +
      '<div class="epse-row"><button class="epse-btn p" data-x-zip>🗂 Fiches PDF + récapitulatif (.zip)</button><button class="epse-btn p" data-x-all>📄 Toutes les fiches (un PDF)</button></div>' +
      '<div class="epse-row"><button class="epse-btn" data-x-rec>📊 Récapitulatif (PDF)</button><button class="epse-btn" data-x-csv>⬇ Tableur (.csv)</button><button class="epse-btn" data-x-pn>📋 Pronote</button><button class="epse-btn" data-x-pub>🌐 Publier en ligne</button><label class="epse-mut"><input type="checkbox" data-x-prof> grille enseignant</label></div>' +
      '<p class="epse-mut" style="margin:0">Une fiche par élève : grille en langage élève, ton positionnement et le sien, note, commentaire' + (ouvert() ? ", QR code d'auto-positionnement" : "") + ".</p></div>"; };
    /* ⬇ tableur : une ligne par élève (degré et points par critère, positionnement de l'élève, note) ; point-virgule et virgule décimale pour Excel en français */
    M.csv = function (c) { var G = A.grid(), q = function (x) { x = String(x == null ? "" : x); return /[";\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = [["NOM", "Prénom", "Statut"].concat(G.criteres.reduce(function (a, cr) { return a.concat([cr.nom + " (degré)", cr.nom + " (points /" + fr(A.max ? A.max(cr, null) : +cr.max || 0) + ")", cr.nom + " (élève)"]); }, [])).concat(["Note /20", "Note proposée /20"])];
      c.eleves.forEach(function (E) { var n = A.name(E), ab = A.absent(E) || "", ap = A.getAp(E), P = M.prop(E, c.nom), no = A.note ? A.note(E) : null;
        L.push([n.nom || "", n.prenom || "", ab].concat(G.criteres.reduce(function (a, cr) { var v = A.prof(cr, E), x = ap && ap.ev && ap.ev[cr.id]; return a.concat([v && v.d != null ? v.d + 1 : "", v && v.pts != null ? fr(v.pts) : "", x && x.d != null ? x.d + 1 : ""]); }, [])).concat([ab || no == null ? "" : fr(no), ab || P.note == null ? "" : fr(P.note)])); });
      download(new Blob(["\ufeff" + L.map(function (r) { return r.map(q).join(";"); }).join("\r\n")], { type: "text/csv;charset=utf-8" }), safe(A.nom) + "_" + safe(c.nom) + "_" + dateFR().replace(/\//g, "-") + ".csv"); };
    M.bindExports = function (root, c) { var el = function () { var x = root.querySelector("[data-x-prof]"); return !(x && x.checked); };
      root.querySelector("[data-x-zip]").onclick = function () { M.zip(c, el()); }; root.querySelector("[data-x-all]").onclick = function () { M.pdfTous(c, el()); }; root.querySelector("[data-x-rec]").onclick = function () { M.pdfRecap(c); }; var pb = root.querySelector("[data-x-pub]"); if (pb) pb.onclick = function () { if (!(window.EPSD && EPSD.publish)) { toast("Publication indisponible (recharge la page)"); return; } EPSD.publish({ app: A.app, nom: A.nom, color: A.color, classe: c.nom, eleves: c.eleves.map(function (E) { return { full: fullN(E), bytes: function () { return libs().then(function () { return ficheBytes(c, E, true); }); } }; }) }); }; var pn = root.querySelector("[data-x-pn]"); if (pn) pn.onclick = function () { M.pronote(c); }; var cv = root.querySelector("[data-x-csv]"); if (cv) cv.onclick = function () { try { M.csv(c); } catch (e) { console.error(e); toast("Erreur lors de la création du tableur"); } }; };
    /* notes à coller dans Pronote (fenêtre commune EPSR.pronote d'eps-home.js) */
    M.pronote = function (c) { if (c && c.nom && c.eleves) return M.pronoteAll(c.nom, c.eleves); if (!(window.EPSR && EPSR.pronote)) { toast("Export Pronote indisponible (recharge la page)"); return; }
      EPSR.pronote({ app: A.nom, classe: c.nom, color: A.color, cols: [{ t: "Note /20" }], rows: c.eleves.map(function (E) { var n = A.name(E), ab = A.absent(E); return { nom: n.nom, prenom: n.prenom || "", st: ab || "", v: [ab ? null : A.note(E)] }; }) }); };
    /* 📋 Pronote de toute l'activité : une colonne par évaluation (note de l'appli, note proposée, points par AFL, chaque évaluation de leçon,
       moyenne des leçons, réussite aux situations). Dans la fenêtre Pronote : copier une colonne (une évaluation) ou toutes (bilan général). */
    M.pronoteAll = function (cls, L) { if (!(window.EPSR && EPSR.pronote)) { toast("Export Pronote indisponible (recharge la page)"); return; }
      L = (typeof L === "function" ? L() : L) || []; var DIR = { esc: "escalade", rel: "relais", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ori: "orientation", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate" }[A.app] || A.app, LV = null;
      try { LV = JSON.parse(localStorage.getItem("eps.leceval." + DIR + ".v1") || "null"); } catch (e) {}
      var J = Object.keys((LV && LV.items) || {}).map(function (id) { return LV.items[id]; }).filter(function (o) { return o && !o.del && nk(o.cls) === nk(cls); }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); });
      var P0 = L.length ? M.prop(L[0], cls) : { afl: [] }, AF = P0.afl.map(function (a) { return a.code; }), cc = M.ccf(cls);
      var cols = [{ t: "Note de l'évaluation /20" }, { t: "Note proposée /20" + (cc.on ? " (CCF)" : "") }].concat(AF.map(function (c, i) { var a = P0.afl[i]; return { t: c + " /" + fr(cc.on && a.ccfMax != null ? a.ccfMax : a.mx) }; }))
        .concat(J.map(function (o) { return { t: "Leçon du " + new Date(o.day + "T12:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) + (o.theme ? " · " + String(o.theme).slice(0, 24) : "") + " /20" }; }))
        .concat([{ t: "Moyenne des leçons /20" }, { t: "Situations réussies /20" }]);
      var rows = L.map(function (E) { var n = A.name(E), ab = A.absent(E), P = M.prop(E, cls), k = ekey(E);
        var v = [A.note ? A.note(E) : null, P.note].concat(AF.map(function (c) { var a = P.afl.filter(function (x) { return x.code === c; })[0]; return !a || a.deg == null ? null : cc.on ? a.ccf : a.pts; }))
          .concat(J.map(function (o) { var x = (o.el || {})[k]; if (!x) return null; var q = ["p", "s", "t", "m"].filter(function (z) { return x[z] != null; }).map(function (z) { return +x[z]; }); return q.length ? Math.round((window.epsLeAvg ? epsLeAvg(x) : q.reduce(function (a, b) { return a + b; }, 0) / q.length) / 3 * 20 * 4) / 4 : null; }))
          .concat([P.noteLec, P.noteSit]);
        return { nom: n.nom, prenom: n.prenom || "", st: ab || "", v: ab ? v.map(function () { return null; }) : v }; });
      EPSR.pronote({ app: A.nom, classe: cls, titre: A.nom + " · toutes les évaluations", color: A.color, cols: cols, rows: rows }); };
    /* données de la bulle 🙋 commune (window.epsApChip) */
    M.apData = function (E) { var a = A.getAp(E); if (!a || !a.ev || !Object.keys(a.ev).length) return null; var n = A.name(E);
      return { nom: ((n.prenom || "") + " " + (n.nom || "")).trim(), date: a.t ? new Date(a.t).toLocaleDateString("fr-FR") : "", r: a.r || "", m: a.m || "",
        crit: A.grid().criteres.map(function (cr) { var v = A.prof(cr, E), x = a.ev[cr.id]; return { l: cr.nom, p: v && v.d != null ? v.d + 1 : "", e: x ? x.d + 1 : "" }; }) }; };
    M.apChip = function (E) { return window.epsApChip ? window.epsApChip(M.apData(E)) : ""; };
    /* ================= 🎯 Proposition de positionnement et de note (commune) =================
       Par AFL / AFLP (champ « afl » des critères) : degré moyen pondéré par les points, et note proposée.
       Source indiquée : évaluation enregistrée (degrés de l'enseignant) ou estimation (auto-positionnement, évaluations de leçon).
       Case CCF : barème officiel (fin d'épreuve 12 pts : Bac général linéaire, Bac pro AFLP1 7 pts / AFLP2 5 pts ;
       fil de la séquence 8 pts sur 2 AFL, répartition 4-4 / 6-2 / 2-6 au choix de l'élève, valeurs par degré : voir BAR / BARP). */
    var R7 = [[0, 1], [1.5, 3], [3.5, 5], [5.5, 7]], R5 = [[0, .5], [1, 2], [2.5, 4], [4.5, 5]], BAR = { 2: [.5, 1, 1.5, 2], 4: [1, 2, 3, 4], 6: [1.5, 2.5, 4.5, 6] },
      BARP = { 2: [[0, .25], [.5, .75], [1, 1.5], [1.75, 2]], 4: [[0, 1], [1.25, 1.75], [2, 3], [3.25, 4]], 6: [[0, 1.5], [1.75, 2.75], [3, 4.5], [4.75, 6]] };
    /* Vérifié le 25/11/2026 : Bac GT, table éduscol (2 pts : 0,5/1/1,5/2 ; 4 pts : 1/2/3/4 ; 6 pts : 1,5/2,5/4,5/6).
       Bac pro : AFLP1 7 pts, AFLP2 5 pts ; AFLP 3-6 « répartis sur les 4 degrés, la moitié des points au début du degré 3 » (circulaire du 29-12-2020) :
       plages académiques (Grenoble) interpolées selon la position dans le degré. Les plages R7/R5 sont indicatives : le barème précis dépend de l'APSA. */
    var KCC = "eps.ccfcfg.v1";
    function ccGet(id) { try { var V = JSON.parse(localStorage.getItem(KCC) || "null"); var o = V && V.items && V.items[id]; return o && !o.del ? o : null; } catch (e) { return null; } }
    function ccPut(o) { var V; try { V = JSON.parse(localStorage.getItem(KCC) || "null"); } catch (e) {} V = V && V.items ? V : { items: {}, pend: {}, since: 0 }; V.pend = V.pend || {};
      var old = V.items[o.id]; o.u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[o.id] = o; V.pend[o.id] = o.u; localStorage.setItem(KCC, JSON.stringify(V)); try { EPSD.syncSoon(); } catch (e) {} }
    function ekey(E) { var n = A.name(E); return nkey((n.prenom || "") + " " + (n.nom || "")); }
    M.ccf = function (cls) { var o = ccGet(A.app + "|" + cls) || {}; return { on: !!o.on, voie: o.voie || (window.epsVoie ? epsVoie(cls) : "gt") }; }; /* voie par défaut : celle de la classe (TGT, 2GT, 1GT = générale ; sinon pro) */
    M.setCcf = function (cls, v) { var o = ccGet(A.app + "|" + cls) || { id: A.app + "|" + cls }; Object.assign(o, v); ccPut(o); };
    M.choix = function (cls, E) { var o = ccGet(A.app + "|" + cls + "|" + ekey(E)); return (o && o.choix) || "4-4"; };
    M.setChoix = function (cls, E, ch) { ccPut({ id: A.app + "|" + cls + "|" + ekey(E), choix: ch, at: Date.now(), by: "prof" }); };
    /* ⚖ choix fait par l'élève sur sa tablette (📡 Leçon en cours → « Choix de répartition », 29/11/2026) : date et origine rappelées sur la fiche */
    M.choixInfo = function (cls, E) { var o = ccGet(A.app + "|" + cls + "|" + ekey(E)); if (!o || !o.choix) return ' <span class="epse-mut">pas encore choisi : 4-4 par défaut</span>';
      return ' <span class="epse-mut">' + (o.by === "eleve" ? "🙋 choisi par l'élève" : "✎ réglé par l'enseignant") + (o.at ? " le " + new Date(o.at).toLocaleDateString("fr-FR") : "") + (o.lock ? " · 🔒 définitif" : "") + "</span>"; };
    function lecAvg(cls, E) { var k = ekey(E), V = null; try { var DIR = { esc: "escalade", rel: "relais", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ori: "orientation", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate" }[A.app] || A.app; V = JSON.parse(localStorage.getItem("eps.leceval." + DIR + ".v1") || "null"); } catch (e) {}
      var L = []; Object.keys((V && V.items) || {}).forEach(function (id) { var o = V.items[id]; if (!o || o.del || nk(o.cls) !== nk(cls)) return; var x = (o.el || {})[k]; if (!x) return; var v = []; ["p", "s", "t", "m"].forEach(function (q) { if (x[q] != null) v.push(+x[q]); }); if (v.length) L.push(window.epsLeAvg ? epsLeAvg(x) : v.reduce(function (a, b) { return a + b; }, 0) / v.length); });
      return L.length ? { n: L.length, m: L.reduce(function (a, b) { return a + b; }, 0) / L.length } : null; }
    /* 🏁 réussite aux situations notée par l'élève dans les fiches de leçon (eps.lecres.<dossier>.v1) : indicatif */
    function sitRate(cls, E) { var k = ekey(E), V = null; try { var DIR = { esc: "escalade", rel: "relais", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ori: "orientation", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate" }[A.app] || A.app; V = JSON.parse(localStorage.getItem("eps.lecres." + DIR + ".v1") || "null"); } catch (e) {}
      var last = {}; Object.keys((V && V.items) || {}).map(function (id) { return V.items[id]; }).filter(function (o) { return o && !o.del && o.ek === k && nk(o.cls) === nk(cls); }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); }).forEach(function (o) { Object.keys(o.r || {}).forEach(function (q) { last[q] = o.r[q]; }); });
      var ks = Object.keys(last); if (!ks.length) return null; var pts = ks.reduce(function (a, q) { return a + (last[q] === 2 ? 1 : last[q] === 1 ? .5 : 0); }, 0);
      return { n: ks.length, t: pts / ks.length, ok: ks.filter(function (q) { return last[q] === 2; }).length, ko: ks.filter(function (q) { return last[q] === 0; }).length }; }
    /* 🎯 Sources de la proposition (demande du 27/11/2026) : pour les critères que l'enseignant n'a pas encore évalués, la proposition se calcule d'après
       les sources qu'il coche, par activité : 🙋 auto-positionnement, 📊 évaluations du jour (participation, sérieux, thème : 0 à 3), 🏁 résultats mesurés
       en leçon (situations notées ✅ 2 · 🟠 1 · ❌ 0), 👥 coévaluation (seulement si la grille de coévaluation reprend la grille d'évaluation).
       Paramètres prop_sources et prop_recent (EPSP, section « Proposition de positionnement »), réglés aussi par les cases de la fiche (EPSP.set).
       Poids des dernières leçons : la leçon i (0 = la plus ancienne) sur n compte 1 + (prop_recent / 25) × i / (n − 1) ; 0 = moyenne simple, 100 = la dernière compte 5 fois plus.
       Une leçon vaut un score de 0 à 1, ramené sur les 4 degrés (× 4). L'évaluation de l'enseignant l'emporte toujours : rien n'est enregistré sans « ✓ Reprendre ». */
    var SRC_ID = ["auto", "lecons", "situations", "coeval", "activite"], SRC_LBL = { auto: "🙋 Auto-positionnement", lecons: "📊 Évaluations du jour", situations: "🏁 Résultats mesurés en leçon", coeval: "👥 Coévaluation", activite: "🏆 Matchs, passages, séances" },
      SRC_MOT = { auto: "l'auto-positionnement de l'élève", lecons: "les évaluations du jour", situations: "les résultats mesurés en leçon", coeval: "la coévaluation" };
    /* 🎯 résultats liés au critère ou à son AFL (demande de l'enseignant, 28/11/2026 : placer le curseur d'après les résultats liés à la compétence ou à l'AFL) :
       situations rattachées au critère (cases « Critères d'évaluation travaillés » de la fiche, ou mot-clé), sinon situations des autres critères du même AFL,
       sinon toutes les situations ; une appli peut ajouter ses propres résultats par A.resultat(critère, élève, classe) → part de 0 à 1 (ou null). */
    function serieSitK(cls, E, K) { var k = ekey(E), S = []; magasin("lecres").forEach(function (o) { if (o.ek !== k || nk(o.cls) !== nk(cls) || !o.day) return; var s = 0, n = 0; Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q) || !K[q]) return; var v = o.r[q]; if (v === 0 || v === 1 || v === 2) { s += v; n += 2; } }); if (n) S.push({ day: String(o.day), v: s / n }); });
      return S.sort(function (a, b) { return a.day.localeCompare(b.day); }); }
    function clesCrit(cr) { var K = {}; try { if (window.EPSLC && EPSLC.sitsFor) EPSLC.sitsFor(cr).forEach(function (q) { K[q] = 1; }); } catch (e) {} return K; }
    function srcCfg() { var d = ["auto", "situations", "activite"], L = d, r = 0;
      try { if (window.EPSP) { L = EPSP.p({ id: "prop_sources", sec: "Proposition de positionnement", label: "Sources de la proposition, pour les critères que tu n'as pas encore évalués", type: "list", def: d, aide: "Une par ligne, parmi : auto (auto-positionnement), lecons (évaluations du jour), situations (résultats mesurés en leçon), coeval (coévaluation), activite (matchs, notes de passage, séances). Se règle aussi par les cases de la fiche d'un élève." });
        r = EPSP.p({ id: "prop_recent", sec: "Proposition de positionnement", label: "Poids des dernières leçons, de 0 à 100", type: "number", def: 0, aide: "0 = moyenne simple de toutes les leçons ; 100 = la dernière leçon compte 5 fois plus que la première." }); } } catch (e) {}
      L = (Array.isArray(L) ? L : d).map(function (x) { return String(x).trim().toLowerCase(); }).filter(function (x, i, T) { return SRC_ID.indexOf(x) >= 0 && T.indexOf(x) === i; });
      r = +r; return { on: L, rec: isFinite(r) ? Math.max(0, Math.min(100, r)) : 0 }; }
    function dirApp() { return { esc: "escalade", rel: "relais", vol: "volley", bad: "badminton", dan: "danse", acro: "acrosport", ori: "orientation", ct: "crosstraining", bk: "basket", bia: "biathlon", nat: "natation", tt: "tennistable", hb: "handball", ult: "ultimate" }[A.app] || A.app; }
    function magasin(k) { var V = jget("eps." + k + "." + dirApp() + ".v1", null), I = V && V.items && typeof V.items === "object" ? V.items : {}; return Object.keys(I).map(function (id) { return I[id]; }).filter(function (o) { return o && !o.del && typeof o === "object"; }); }
    /* une valeur de 0 à 1 par leçon, dans l'ordre des dates */
    function serieLec(cls, E) { var k = ekey(E), S = []; magasin("leceval").forEach(function (o) { if (nk(o.cls) !== nk(cls) || !o.day) return; var x = (o.el || {})[k]; if (!x) return; var v = []; ["p", "s", "t", "m"].forEach(function (q) { if (x[q] != null && isFinite(+x[q])) v.push(+x[q]); }); if (v.length) S.push({ day: String(o.day), v: (window.epsLeAvg ? epsLeAvg(x) : v.reduce(function (a, b) { return a + b; }, 0) / v.length) / 3 }); });
      return S.sort(function (a, b) { return a.day.localeCompare(b.day); }); }
    function serieSit(cls, E) { var k = ekey(E), S = []; magasin("lecres").forEach(function (o) { if (o.ek !== k || nk(o.cls) !== nk(cls) || !o.day) return; var s = 0, n = 0; Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; var v = o.r[q]; if (v === 0 || v === 1 || v === 2) { s += v; n += 2; } }); if (n) S.push({ day: String(o.day), v: s / n }); });
      return S.sort(function (a, b) { return a.day.localeCompare(b.day); }); }
    function moyPond(S, rec) { var n = S.length; if (!n) return null; var s = 0, w = 0; S.forEach(function (x, i) { var k = 1 + (rec / 25) * (n > 1 ? i / (n - 1) : 0); s += k * x.v; w += k; }); return s / w; }
    M.propCfg = srcCfg; M.propSources = SRC_ID.map(function (id) { return { id: id, label: SRC_LBL[id] }; }); M._moyPond = moyPond;
    M.prop = function (E, cls) {
      var G = cls && typeof A.gridFor === "function" ? (A.gridFor(cls) || A.grid()) : A.grid(),   /* 01/12/2026 : grille de la voie de la classe (Escalade, Cross-training : notes des classes pro absentes du carnet) */ ap = A.getAp(E), groups = {}, order = [], nT = 0, nA = 0, CF = srcCfg(), on = function (x) { return CF.on.indexOf(x) >= 0; }, used = {}, est = {};
      var sL = cls ? serieLec(cls, E) : [], sS = cls ? serieSit(cls, E) : [], vL = on("lecons") ? moyPond(sL, CF.rec) : null, vS = on("situations") ? moyPond(sS, CF.rec) : null, co = null;
      if (on("coeval") && cls) { try { var nm = A.name(E); co = coMoy(A.app, cls, ((nm.prenom || "") + " " + (nm.nom || "")).trim()); } catch (e) { co = null; } }
      G.criteres.forEach(function (cr) { var code = String(cr.afl || "AFL1").trim(), v = A.prof(cr, E), src = "eval";
        if (!v) { var W = [], U = [], a = ap && ap.ev && ap.ev[cr.id], c = co && co.ev && co.ev[cr.id];
          if (on("auto") && a && a.d != null) { W.push(a.d + (a.pos == null ? .5 : a.pos)); U.push("auto"); }
          if (c && c.v != null && isFinite(+c.v)) { W.push(+c.v); U.push("coeval"); }
          if (vL != null) { W.push(vL * 4); U.push("lecons"); }
          if (on("situations") && cls) { /* d'abord les situations du critère, puis celles de son AFL, puis toutes */
            var Kc = clesCrit(cr), vC = Object.keys(Kc).length ? moyPond(serieSitK(cls, E, Kc), CF.rec) : null;
            if (vC == null) { var Ka = {}; G.criteres.forEach(function (c2) { if (String(c2.afl || "AFL1").trim() !== code) return; var K2 = clesCrit(c2); Object.keys(K2).forEach(function (q) { Ka[q] = 1; }); }); vC = Object.keys(Ka).length ? moyPond(serieSitK(cls, E, Ka), CF.rec) : null; }
            if (vC == null) vC = vS;
            if (vC != null) { W.push(vC * 4); U.push("situations"); }
            try { var ra = typeof A.resultat === "function" ? A.resultat(cr, E, cls) : null; if (ra != null && isFinite(+ra)) { W.push(Math.max(0, Math.min(1, +ra)) * 4); U.push("situations"); } } catch (e) {} }
          /* 🏆 ce qui se passe en leçon (04/12/2026, « tout relié ») : matchs gagnés, notes des spectateurs, séances (window.epsActRate, eps-lecons.js + applis) → 0 à 1 */
          if (on("activite") && cls) { try { var nm2 = A.name(E), rt = window.epsActRate ? epsActRate(cls, ((nm2.prenom || "") + " " + (nm2.nom || "")).trim()) : null; if (rt != null && isFinite(+rt)) { W.push(Math.max(0, Math.min(1, +rt)) * 4); U.push("activite"); } } catch (e) {} }
          if (W.length) { var mm = Math.max(0, Math.min(3.999, W.reduce(function (x, y) { return x + y; }, 0) / W.length)), dd = Math.floor(mm); v = { d: dd, pos: mm - dd }; src = "auto"; est[cr.id] = { d: dd, pos: Math.round((mm - dd) * 4) / 4 }; U.forEach(function (u) { used[u] = 1; }); } }
        var mx = A.max ? A.max(cr, E) : (+cr.max || 1); if (!groups[code]) { groups[code] = { code: code, w: 0, s: 0, mx: 0, crit: 0, done: 0, auto: 0 }; order.push(code); }
        var g = groups[code]; g.mx += mx; g.crit++; if (v) { g.w += mx; g.s += mx * (v.d + (v.pos == null ? .5 : v.pos)); g.p = (g.p || 0) + (v.pts != null && isFinite(+v.pts) ? +v.pts : mx * partPts(v.d, v.pos)); g.done++; if (src === "auto") { g.auto++; nA++; } else nT++; } });
      var afl = order.map(function (c) { var g = groups[c]; if (!g.w) return { code: c, deg: null, mx: g.mx, crit: g.crit, done: 0 }; var m = Math.min(3.999, g.s / g.w), d = Math.floor(m);
        return { code: c, m: m, deg: d, pos: m - d, mx: g.mx, crit: g.crit, done: g.done, auto: g.auto, pts: Math.round(g.mx * (g.p || 0) / g.w * 4) / 4 }; });
      var lec = cls ? lecAvg(cls, E) : null, cc = cls ? M.ccf(cls) : { on: false }, note = null, detail = "";
      if (afl.some(function (a) { return a.deg != null; })) {
        if (!cc.on && A.note && nA === 0 && A.note(E) != null) { note = A.note(E); detail = "note calculée par l'appli"; }
        else if (!cc.on) { var t = 0, mx = 0; afl.forEach(function (a) { mx += a.mx; if (a.deg != null) t += a.pts; }); var mxDone = afl.filter(function (a) { return a.deg != null; }).reduce(function (x, a) { return x + a.mx; }, 0);
          note = mxDone ? Math.round(t / mxDone * 20 * 4) / 4 : null; detail = "barème de la grille" + (mxDone < mx ? " (sur les AFL évalués)" : ""); }
        else { var fin = afl.filter(function (a) { return /^AFL1\b|^AFLP[12]\b/i.test(a.code); }), fil = afl.filter(function (a) { return fin.indexOf(a) < 0; }), tot = 0, ok = true;
          fin.forEach(function (a) { if (a.deg == null) { ok = false; return; }
            var R = cc.voie === "pro" && /^AFLP1/i.test(a.code) ? R7 : cc.voie === "pro" && /^AFLP2/i.test(a.code) ? R5 : null, P = 12 / fin.length;
            a.ccf = R ? R[a.deg][0] + a.pos * (R[a.deg][1] - R[a.deg][0]) : P * (a.mx ? a.pts / a.mx : 0); a.ccfMax = R ? R[3][1] : P; a.ccf = Math.round(a.ccf * 4) / 4; tot += a.ccf; });
          var ch = (M.choix(cls, E) || "4-4").split("-").map(Number);
          fil.slice(0, 2).forEach(function (a, i) { var P = ch[i] || 4; a.ccfMax = P; if (a.deg == null) { ok = false; return; } var Rg = cc.voie === "pro" ? BARP[P][a.deg] : null; a.ccf = Rg ? Math.round((Rg[0] + a.pos * (Rg[1] - Rg[0])) * 4) / 4 : BAR[P][a.deg]; tot += a.ccf; });
          if (!fin.length) ok = false; note = Math.round(tot * 4) / 4; detail = "barème CCF " + (cc.voie === "pro" ? "Bac pro" : "Bac général") + " · fil de la séquence " + ch.join("-") + (ok ? "" : " · incomplet : il manque des AFL"); } }
      var src = nT && !nA ? "eval" : nT && nA ? "mixte" : nA ? "auto" : "none";
      var noteLec = lec ? Math.round(lec.m / 3 * 20 * 4) / 4 : null;
      var sit = cls ? sitRate(cls, E) : null;
      return { afl: afl, note: note, detail: detail, src: src, nT: nT, nA: nA, lec: lec, noteLec: noteLec, sit: sit, noteSit: sit ? Math.round(sit.t * 20 * 4) / 4 : null, ccf: cc,
        cfg: CF, used: SRC_ID.filter(function (x) { return used[x]; }), est: est, nLec: sL.length, nSit: sS.length };
    };
    /* 📊 Ses résultats, pour TOUTES les applis (demande de l'enseignant, 28/11/2026 : garder le modèle Relais = un coefficient par leçon, les dernières comptent
       plus, et une fenêtre « toutes ses courses, une par une » ; le mettre dans les autres applis, ex. les grimpes par leçon en Escalade).
       L'appli donne A.resultats(élève, classe) → { nom:"grimpe", noms:"grimpes", items:[{day:"AAAA-MM-JJ", txt, ok: 0 à 1 ou null}], chips:[[valeur, libellé]] } ;
       { own:1 } = l'appli a déjà son propre bloc (Relais). Sans rien : les situations des fiches de leçon notées par l'élève.
       Coefficient de la leçon i (0 = la plus ancienne) : 1 + res_coef_pas × i (réglage ; 0 = toutes les leçons pareil). Portée (toutes les leçons / leçon finale
       seulement) gardée par appli : eps.eval.scope.<app>. M.resCoef(jours) → {jour: coefficient} sert aussi aux propositions des applis. */
    var KSC = "eps.eval.scope." + A.app;
    function resScope() { try { return localStorage.getItem(KSC) === "last" ? "last" : "all"; } catch (e) { return "all"; } }
    function resPas() { var p = 1; try { if (window.EPSP) p = EPSP.p({ id: "res_coef_pas", sec: "Proposition de positionnement", label: "Résultats : coefficient ajouté à chaque nouvelle leçon", type: "number", def: 1, aide: "1 = 1re leçon ×1, 2e ×2, 3e ×3… ; 0 = toutes les leçons comptent pareil." }); } catch (e) {} p = +p; return isFinite(p) && p >= 0 ? p : 1; }
    M.resScope = resScope;
    /* 🎚 Coefficient choisi par l'enseignant pour une leçon (demande du 28/11/2026 : « valoriser des leçons, ×2 la première, ×1 la suivante… ») :
       eps.eval.coef.<app>.v1 = { <classe>: { "AAAA-MM-JJ": coefficient } } ; 0 = leçon non comptée ; rien = coefficient par défaut (1 + res_coef_pas × rang). */
    var KCF = "eps.eval.coef." + A.app + ".v1";
    /* synchronisés entre tablettes depuis le 28/11/2026 : élément « <app>|coef » du magasin commun eps.ccfcfg.v1 (cc|) ; l'ancien rangement local est repris une fois */
    function cfAll() { var o = ccGet(A.app + "|coef"); if (o && o.v && typeof o.v === "object") return o.v; var v = jget(KCF, null); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    function cfPut(V) { try { ccPut({ id: A.app + "|coef", k: "coef", app: A.app, v: V }); } catch (e) { jset(KCF, V); } }
    M.coefDe = function (cls, day, def) { var o = cfAll()[nk(cls || "")], v = o ? o[String(day)] : null; return v != null && isFinite(+v) && +v >= 0 ? +v : def; };
    M.coefSet = function (cls, day, v) { var V = cfAll(), k = nk(cls || ""); V[k] = V[k] || {}; if (v == null) delete V[k][String(day)]; else V[k][String(day)] = Math.max(0, Math.min(20, Math.round(+v * 2) / 2)); cfPut(V); };
    M.coefRegle = function (cls) { var o = cfAll()[nk(cls || "")]; return !!(o && Object.keys(o).length); };
    M.coefRaz = function (cls) { var V = cfAll(); delete V[nk(cls || "")]; cfPut(V); };
    M.resCoef = function (days, cls) { var D = (days || []).map(String).filter(function (d, i, T) { return d && T.indexOf(d) === i; }).sort(), K = {}, pas = resPas(), last = resScope() === "last"; if (last) D = D.slice(-1);
      D.forEach(function (d, i) { var k = Math.round((1 + pas * i) * 100) / 100; K[d] = last || cls == null ? k : M.coefDe(cls, d, k); }); return K; };
    function frD(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || "")); return m ? m[3] + "/" + m[2] + "/" + m[1] : String(d || ""); }
    function resData(E, cls) { var D = null; try { D = typeof A.resultats === "function" ? A.resultats(E, cls) : null; } catch (e) { D = null; }
      if (D && D.own) return null;
      var items = D && Array.isArray(D.items) ? D.items : null, nom = (D && D.nom) || "situation", noms = (D && D.noms) || "situations";
      if (!items) { items = []; var k = ekey(E), LB = ["pas encore", "en cours", "réussie"]; magasin("lecres").forEach(function (o) { if (o.ek !== k || nk(o.cls) !== nk(cls) || !o.day) return; Object.keys(o.r || {}).forEach(function (q) { if (/@auto$/.test(q)) return; var v = o.r[q]; if (v !== 0 && v !== 1 && v !== 2) return; var t = ""; try { t = window.EPSLC && EPSLC.sitNom ? EPSLC.sitNom(q) : ""; } catch (e) {} items.push({ day: String(o.day).slice(0, 10), txt: (t || "Situation") + " : " + LB[v], ok: v / 2 }); }); }); }
      items = items.filter(function (x) { return x && x.day; }).sort(function (a, b) { return String(a.day).localeCompare(String(b.day)); });
      var all = items.map(function (x) { return x.day; }), K = M.resCoef(all, cls), sc = resScope(), les = [], w = 0, s = 0;
      Object.keys(K).sort().forEach(function (d) { var L = items.filter(function (x) { return x.day === d; }), J = L.filter(function (x) { return x.ok != null && isFinite(+x.ok); }), ok = J.reduce(function (a, x) { return a + (+x.ok); }, 0);
        les.push({ day: d, k: K[d], n: L.length, nj: J.length, ok: ok, L: L }); w += K[d] * J.length; s += K[d] * ok; });
      var last = all.length ? all[all.length - 1] : "";
      return { nom: nom, noms: noms, items: items, les: les, n: les.reduce(function (a, l) { return a + l.n; }, 0), pct: w ? s / w : null, scope: sc, last: last, chips: (D && Array.isArray(D.chips) ? D.chips : []) }; }
    M.resData = resData;
    M.resHtml = function (E, cls, P) { css(A.color); var D = resData(E, cls); if (!D) return ""; P = P || {};
      var chips = []; if (P.noteLec != null) chips.push([fr(P.noteLec) + " / 20", "évaluations du jour" + (P.nLec ? " · " + P.nLec + " leçon" + (P.nLec > 1 ? "s" : "") : "")]);
      if (D.pct != null) chips.push([Math.round(D.pct * 100) + " %", D.noms + " réussies" + (D.scope === "all" && D.les.length > 1 ? " (pondéré)" : "")]);
      chips = chips.concat(D.chips);
      var one = function (n) { return n > 1 ? D.noms : D.nom; };
      var seg = '<div class="epse-seg" style="margin:8px 0 0;flex-wrap:wrap"><button type="button" data-rsc="all"' + (D.scope === "all" ? ' class="on"' : "") + '>Toutes ses leçons (dernières pondérées)</button><button type="button" data-rsc="last"' + (D.scope === "last" ? ' class="on"' : "") + ">Leçon finale seulement" + (D.scope === "last" && D.last ? " (" + frD(D.last).slice(0, 5) + ")" : "") + "</button></div>";
      var h = '<div class="epse-card" data-res><h2 style="margin:0 0 6px">📊 Ses résultats' + (D.n ? ' <small class="epse-mut" style="font-weight:600">· ' + D.n + " " + one(D.n) + (D.scope === "all" ? " sur " + D.les.length + " leçon" + (D.les.length > 1 ? "s" : "") : "") + "</small>" : "") + "</h2>" +
        (chips.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + chips.map(function (x) { return '<span style="background:#F6F3EC;border-radius:10px;padding:6px 10px;line-height:1.2"><b style="font-size:18px;display:block">' + esc(x[0]) + '</b><small class="epse-mut">' + esc(x[1]) + "</small></span>"; }).join("") + "</div>" : "") + seg;
      if (!D.n) return h + '<p class="epse-mut" style="margin:8px 0 0">Pas encore de résultat enregistré pour cet élève' + (D.scope === "last" ? " à la leçon finale" : "") + ".</p></div>";
      var regle = M.coefRegle(cls), CB = "min-width:40px;min-height:40px;border-radius:10px;border:2px solid #E6E1D6;background:#fff;font:800 18px system-ui";
      if (D.scope === "all" && D.les.length > 1) h += '<p data-rcp style="margin:8px 0 0;color:#6A6F78;font-size:14px">' + (regle ? "Coefficients choisis par toi" : "Les dernières leçons comptent plus") + " : coefficient " + D.les.map(function (l) { return "×" + fr(l.k); }).join(", ") + ". Règle-les avec − et + (0 = leçon non comptée) ; ils valent pour toute la classe." + (regle ? ' <button type="button" data-rcz style="min-height:36px;border-radius:8px;border:2px solid #E6E1D6;background:#fff;font:700 14px system-ui;padding:0 10px">↺ Coefficients par défaut</button>' : "") + "</p>";
      h += '<table data-restab style="width:100%;border-collapse:collapse;margin-top:8px;font-size:15px"><thead><tr style="text-align:left;color:#6A6F78"><th style="padding:4px 6px">Leçon</th><th style="padding:4px 6px">Coef.</th><th style="padding:4px 6px">' + esc(D.noms.charAt(0).toUpperCase() + D.noms.slice(1)) + '</th><th style="padding:4px 6px">Réussies</th></tr></thead><tbody>' +
        D.les.slice().reverse().map(function (l) { return '<tr style="border-top:1px solid #F0ECE3"><td style="padding:5px 6px">' + frD(l.day).slice(0, 5) + '</td><td style="padding:5px 6px;white-space:nowrap">' + (D.scope === "all" ? '<button type="button" data-rck="' + esc(l.day) + '" data-v="' + (l.k - 1) + '" aria-label="Baisser le coefficient" style="' + CB + '"' + (l.k <= 0 ? " disabled" : "") + '>−</button> <b style="display:inline-block;min-width:34px;text-align:center">×' + fr(l.k) + '</b> <button type="button" data-rck="' + esc(l.day) + '" data-v="' + (l.k + 1) + '" aria-label="Monter le coefficient" style="' + CB + '">+</button>' : "×" + fr(l.k)) + '</td><td style="padding:5px 6px">' + l.n + '</td><td style="padding:5px 6px">' + (l.nj ? fr(Math.round(l.ok * 10) / 10) + " / " + l.nj : "–") + "</td></tr>"; }).join("") + "</tbody></table>" +
        '<p style="margin:10px 0 0"><button type="button" class="epse-btn" data-resall>🔎 Toutes ses ' + esc(D.noms) + ", une par une</button></p></div>";
      return h; };
    M.resWin = function (E, cls) { var D = resData(E, cls); if (!D) return; var n = A.name(E), old = document.getElementById("epse-resw"); if (old) old.remove();
      var h = D.les.length ? D.les.slice().reverse().map(function (l) { return '<h3 style="margin:14px 0 6px">📅 ' + frD(l.day) + ' <small style="font-weight:600;color:#6A6F78">· ' + l.n + " " + (l.n > 1 ? D.noms : D.nom) + (D.scope === "all" ? " · coefficient ×" + fr(l.k) : "") + (l.nj ? " · " + fr(Math.round(l.ok * 10) / 10) + " / " + l.nj + " réussies" : "") + '</small></h3><ol style="margin:0;padding-left:24px;line-height:1.6">' + l.L.map(function (x) { return "<li>" + (x.ok == null ? "" : +x.ok >= 1 ? "✅ " : +x.ok > 0 ? "◐ " : "❌ ") + esc(x.txt || "") + "</li>"; }).join("") + "</ol>"; }).join("") : "<p>Aucun résultat enregistré.</p>";
      h = '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 8px"><b style="font-size:20px;flex:1">' + esc(((n.prenom || "") + " " + (n.nom || "")).trim()) + " · " + esc(D.noms) + '</b><button type="button" data-x2 style="min-height:44px;padding:0 16px;border-radius:10px;border:2px solid #E6E1D6;background:#fff;font:800 16px system-ui">✕ Fermer</button></div><p style="margin:0;color:#6A6F78">' + (D.scope === "last" ? "Leçon finale seulement." : "Toutes ses leçons, la plus récente en premier.") + " Ce sont les résultats que l'évaluation utilise pour sa proposition.</p>" + h;
      var t = "🔎 " + esc(((n.prenom || "") + " " + (n.nom || "")).trim()) + " · " + esc(D.noms);
      if (window.EPSD && EPSD.fenetre) { var w = EPSD.fenetre("epse-resw", t, h); [].forEach.call(w ? w.querySelectorAll(".epsd-wtop [data-x],[data-x2]") : [], function (x) { x.onclick = function () { w.remove(); }; }); }
      else { var d = document.createElement("div"); d.id = "epse-resw"; d.style.cssText = "position:fixed;inset:0;z-index:2147483260;background:#fff;overflow:auto;padding:16px;font-family:system-ui,sans-serif"; d.innerHTML = '<button type="button" data-x style="float:right;min-height:44px;padding:0 14px;font-weight:800">✕ Fermer</button><h2>' + t + "</h2>" + h; document.body.appendChild(d); [].forEach.call(d.querySelectorAll("[data-x],[data-x2]"), function (x) { x.onclick = function () { d.remove(); }; }); } };
    M.propHtml = function (E, cls) { css(A.color);
      var P = M.prop(E, cls), DL = ["Degré 1", "Degré 2", "Degré 3", "Degré 4"], cc = P.ccf;
      var dap = P.used.map(function (x) { return SRC_MOT[x]; }).join(", ");
      var SRC = { eval: ["#E3F4E8", "#1D6B3A", "✓ Calculée à partir de l'évaluation enregistrée"], mixte: ["#FFF6E0", "#7A5A00", "◐ En partie estimée : les critères que tu n'as pas évalués sont proposés d'après " + dap], auto: ["#FFF1BF", "#7A5A00", "⚠ Estimation : aucune évaluation enregistrée, proposition d'après " + dap], none: ["#F1EEE6", "#6A6F78", P.cfg.on.length ? "Pas encore d'évaluation, et rien à proposer d'après les sources cochées" : "Pas encore d'évaluation (aucune source cochée pour la proposition)"] }[P.src];
      var cnt = { auto: "", lecons: P.nLec ? P.nLec + " leçon" + (P.nLec > 1 ? "s" : "") : "aucune", situations: P.nSit ? P.nSit + " leçon" + (P.nSit > 1 ? "s" : "") : "aucune", coeval: "" };
      var recL = P.cfg.rec <= 0 ? "moyenne simple" : "la dernière compte × " + fr(Math.round((1 + P.cfg.rec / 25) * 10) / 10);
      var srcBox = '<details class="epse-src" style="margin-top:8px;border-top:1px solid #F0ECE3"><summary style="cursor:pointer;font-weight:800;font-size:14px;padding:13px 0">⚙ Proposer d\'après : ' + (P.cfg.on.length ? P.cfg.on.map(function (x) { return SRC_LBL[x].split(" ")[0]; }).join(" ") : "rien") + (P.cfg.rec > 0 ? " · dernières leçons ×" + fr(Math.round((1 + P.cfg.rec / 25) * 10) / 10) : "") + "</summary>" +
        '<div style="display:flex;gap:6px 14px;flex-wrap:wrap;margin:8px 0 4px">' + SRC_ID.map(function (x) { return '<label style="font-weight:700;display:inline-flex;gap:6px;align-items:center;min-height:40px"><input type="checkbox" data-ps="' + x + '"' + (P.cfg.on.indexOf(x) >= 0 ? " checked" : "") + ' style="width:22px;height:22px">' + SRC_LBL[x] + (cnt[x] ? ' <small class="epse-mut">(' + cnt[x] + ")</small>" : "") + "</label>"; }).join("") + "</div>" +
        '<label style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-weight:700">Poids des dernières leçons<input type="range" min="0" max="100" step="25" value="' + Math.round(P.cfg.rec / 25) * 25 + '" data-pr style="flex:1;min-width:160px;max-width:320px"><small class="epse-mut" data-prl>' + recL + "</small></label>" +
        '<p class="epse-mut" style="margin:6px 0 0">Seulement pour les critères que tu n\'as pas encore évalués. Rien n\'est enregistré sans ton accord.</p></details>';
      var pos = function (p) { return p < .34 ? "bas" : p < .67 ? "milieu" : "haut"; };
      var vo = window.epsVoie && cls ? epsVoie(cls) : "", codes = P.afl.map(function (a) { return a.code; }), aflp = codes.some(function (c) { return /^AFLP/i.test(c); }), afl = codes.some(function (c) { return /^AFL\d/i.test(c); });
      var vWarn = vo === "pro" && afl && !aflp ? "Classe de voie professionnelle, mais la grille parle d'AFL (lycée général) : pour les textes et le barème Bac pro, mets les codes AFLP1 à AFLP6 dans la grille (champ AFL de chaque critère)." : vo === "gt" && aflp && !afl ? "Classe de voie générale, mais la grille parle d'AFLP (voie pro) : mets les codes AFL1 à AFL3 pour le barème du bac général." : "";
      return M.resHtml(E, cls, P) + '<div class="epse-card epse-prop"><h2 style="margin:0 0 6px">🎯 Proposition de positionnement' + (vo ? ' <small class="epse-mut" style="font-weight:600">· ' + (vo === "pro" ? "🛠 voie professionnelle" : "🎓 voie générale") + "</small>" : "") + "</h2>" + (vWarn ? '<div style="background:#FFF6E0;border-radius:10px;padding:6px 10px;margin:0 0 6px;font-size:14px">⚠ ' + esc(vWarn) + "</div>" : "") +
        P.afl.map(function (a) { return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid #F0ECE3;padding:6px 0"><b style="min-width:70px">' + esc(a.code) + "</b>" +
          (a.deg == null ? '<span class="epse-mut">non évalué</span>' : '<span style="background:' + DCOL[a.deg] + ';color:#fff;border-radius:8px;padding:2px 8px;font-weight:800">' + DL[a.deg] + "</span><span class=\"epse-mut\">(" + pos(a.pos) + " du degré" + (a.done < a.crit ? " · " + a.done + "/" + a.crit + " critères" : "") + (a.auto ? ", dont " + a.auto + " proposé" + (a.auto > 1 ? "s" : "") : "") + ")</span>" +
            '<span style="margin-left:auto;font-weight:800">' + (cc.on ? (a.ccf != null ? fr(a.ccf) + " / " + fr(a.ccfMax) + " pts CCF" : "") : fr(a.pts) + " / " + fr(a.mx) + " pts") + "</span>") + "</div>"; }).join("") +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><span style="font-size:20px;font-weight:900">Note proposée : ' + (P.note == null ? "—" : fr(P.note) + " / 20") + '</span><span class="epse-mut">' + esc(P.detail || "") + "</span></div>" +
        '<div style="background:' + SRC[0] + ";color:" + SRC[1] + ';border-radius:10px;padding:6px 10px;margin-top:6px;font-weight:700;font-size:14px">' + SRC[2] + "</div>" +
        (P.lec ? '<div class="epse-mut" style="margin-top:6px">📊 Évaluations de leçon : ' + P.lec.n + " leçon(s), moyenne " + fr(Math.round(P.lec.m * 100) / 100) + " / 3 → " + fr(P.noteLec) + " / 20 (participation, sérieux, thème du jour ; " + (P.cfg.on.indexOf("lecons") >= 0 ? "comptées dans la proposition" : "indicatif, hors grille") + ")</div>" : "") +
        (P.sit ? '<div class="epse-mut" style="margin-top:4px">🏁 Situations des leçons notées par l\'élève : ' + P.sit.n + " situation(s), ✅ " + P.sit.ok + " réussie(s), ❌ " + P.sit.ko + " pas encore · réussite " + Math.round(P.sit.t * 100) + " % → " + fr(P.noteSit) + " / 20 (déclaré par l'élève ; " + (P.cfg.on.indexOf("situations") >= 0 ? "comptées dans la proposition" : "indicatif, hors grille") + ")</div>" : "") +
        (cls ? srcBox : "") +
        (cls ? '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;border-top:1px solid #F0ECE3;padding-top:8px"><label style="font-weight:800;display:flex;gap:6px;align-items:center"><input type="checkbox" data-ccf' + (cc.on ? " checked" : "") + ' style="width:22px;height:22px"> Évaluation CCF</label>' +
          (cc.on ? '<select data-voie class="epse-sel"><option value="gt"' + (cc.voie !== "pro" ? " selected" : "") + '>Bac général</option><option value="pro"' + (cc.voie === "pro" ? " selected" : "") + '>Bac pro</option></select><label class="epse-mut">Choix de répartition AFL2 / AFL3 <select data-choix class="epse-sel">' + ["4-4", "6-2", "2-6"].map(function (x) { return "<option" + (M.choix(cls, E) === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></label>" + M.choixInfo(cls, E) : "") +
          (P.src === "auto" || P.src === "mixte" ? '<button type="button" class="epse-btn" data-take>✓ Reprendre ces degrés dans mon évaluation</button>' : "") + "</div>" : "") + "</div>";
    };
    /* ✨ phrase pour l'élève (fiche) : Claude part des degrés, de l'auto-positionnement et des observations dictées ; aucun nom envoyé ; validée ou non par l'enseignant */
    M.phraseNotes = function (E, cls) {
      var G = A.grid(), P = M.prop(E, cls), ap = A.getAp(E), n = A.name(E), full = ((n.prenom || "") + " " + (n.nom || "")).trim(), L = [];
      G.criteres.forEach(function (cr) { var v = A.prof(cr, E); if (v && v.d != null) L.push(cr.nom + " : degré " + (v.d + 1) + "/4" + (cr.desc && cr.desc[v.d] ? " (" + cr.desc[v.d] + ")" : "")); });
      P.afl.forEach(function (a) { if (a.deg != null) L.push(a.code + " : degré " + (a.deg + 1) + "/4"); });
      if (ap && (ap.r || ap.m)) L.push("L'élève dit avoir réussi : " + (ap.r || "—") + " ; vouloir améliorer : " + (ap.m || "—"));
      try { (window.EPSOB ? EPSOB.of(full, cls) : []).slice(-8).forEach(function (o) { L.push("Observation : " + o.txt); }); } catch (e) {}
      if (P.lec) L.push("Évaluations de leçon (participation, sérieux, thème) : moyenne " + (Math.round(P.lec.m * 10) / 10) + "/3 sur " + P.lec.n + " leçon(s)");
      if (P.sit) L.push("Situations des leçons (résultats notés par l'élève) : " + Math.round(P.sit.t * 100) + " % de réussite sur " + P.sit.n + " situation(s)");
      var fs = String(n.prenom || "").trim(); return L.join("\n").replace(fs ? new RegExp("\\b" + fs.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "gi") : /$^/, "l'élève");
    };
    M.bindPhrase = function (R, E, cls, keep) {
      var b = R.querySelector("[data-phr]"), box = R.querySelector("[data-phrbox]"), bu = R.querySelector("[data-bul]");
      if (bu) bu.onclick = function () { if (window.EPSD && EPSD.bulGo) EPSD.bulGo(cls); else if (window.EPSD && EPSD.bulletin) EPSD.bulletin(cls); };
      if (!b || !box) return;
      b.onclick = function () { var notes = M.phraseNotes(E, cls); if (!notes) { box.innerHTML = '<p class="epse-mut">Évalue d\'abord au moins un critère.</p>'; return; }
        if (!(window.EPSD && EPSD.reformuler)) { box.innerHTML = '<p class="epse-mut">Module commun indisponible.</p>'; return; }
        b.disabled = true; box.innerHTML = '<p class="epse-mut">Claude rédige…</p>';
        EPSD.reformuler(notes, { mode: "fiche", act: A.nom, ctx: "Phrase de bilan pour l'élève, à partir de son évaluation" }).then(function (t) { b.disabled = false;
          box.innerHTML = '<div style="background:#FFF8D6;border:1px solid #E9CF6A;border-radius:12px;padding:10px 12px;margin:0 0 8px"><textarea rows="3" data-phrt style="width:100%;box-sizing:border-box;border:0;background:transparent;font:15px/1.4 system-ui">' + esc(t) + '</textarea><div class="epse-row" style="margin:6px 0 0"><button type="button" class="epse-btn p" data-phrok>✓ Mettre sur la fiche</button><button type="button" class="epse-btn" data-phrno>✕ Ne pas garder</button></div></div>';
          box.querySelector("[data-phrok]").onclick = function () { keep(box.querySelector("[data-phrt]").value.trim()); };
          box.querySelector("[data-phrno]").onclick = function () { box.innerHTML = ""; };
        }, function (e) { b.disabled = false; box.innerHTML = '<p class="epse-mut">⚠ ' + esc(e && e.message || e) + "</p>"; }); };
    };
    /* bloc commun « 🎯 Proposition » + « ✨ phrase pour l'élève » dans la fiche propre d'une appli (Volley, Badminton, Danse, Relais) :
       M.propBlock(apres, E, classe, {redraw, keep(texte), take}) — inséré juste après l'élément « apres » */
    M.propBlock = function (after, E, cls, o) { o = o || {}; if (!after || !after.parentNode) return;
      try { var d = document.createElement("div"); d.className = "epse-block"; d.innerHTML = M.propHtml(E, cls) +
          '<div class="epse-card"><div class="epse-row" style="margin:0"><button type="button" class="epse-btn" data-phr>✨ Proposer une phrase pour l\'élève</button></div><div data-phrbox style="margin-top:6px"></div></div>';
        after.parentNode.insertBefore(d, after.nextSibling); M.bindProp(d, E, cls, o.redraw || function () {}, o.take);
        if (o.keep) M.bindPhrase(d, E, cls, o.keep);
        /* 🎯 remédiation : plus dans l'évaluation finale (elle clôt la séquence) ; proposée depuis 📅 Leçons du jour (demande de l'enseignant, 27/11/2026) */
        try { if (false && window.EPSLC && EPSLC.remCard) { var lows = []; A.grid().criteres.forEach(function (cr) { var v = A.prof(cr, E); if (v && v.d != null && v.d <= 1) lows.push({ cr: cr, d: v.d }); });
          var n = A.name(E), rc = EPSLC.remCard(cls, ((n.prenom || "") + " " + (n.nom || "")).trim(), lows); if (rc) { var w = document.createElement("div"); w.innerHTML = rc.html; d.appendChild(w); rc.bind(w); } } } catch (e) { console.warn(e); } } catch (e) { console.warn(e); } };
    /* ================= 📤 « Bilan et export », la MÊME page dans toutes les applis (28/11/2026) =================
       M.bilanHtml(classe, o) + M.bilanBind(racine, classe, o). Ordre : 📤 Export → 🙋 Auto-positionnement → 📊 Bilan de l'évaluation (chiffres de la classe)
       → Répartition dans les degrés → 📋 Notes des élèves (bouton PDF par élève) → ce qui est propre à l'appli (o.extra).
       o.auto = bloc d'auto-positionnement de l'appli quand elle a le sien (Volley, Danse) ; o.exports = sa carte d'export et o.pdf(E) = sa fiche PDF quand l'appli
       a son propre auto-positionnement (son QR code doit rester sur ses fiches : Volley, Danse) ; o.cls(E) = classe de l'élève si regroupement. */
    M.statsHtml = function (c) { var G = A.grid(), L = c.eleves, N = [], nAbs = 0, nAp = 0;
      L.forEach(function (E) { var st = A.absent ? A.absent(E) : ""; if (st) { nAbs++; return; } var n = A.note ? A.note(E) : null; if (n != null && isFinite(+n)) N.push(+n); });
      L.forEach(function (E) { var ap = A.getAp ? A.getAp(E) : null; if (ap && ap.ev && Object.keys(ap.ev).length) nAp++; });
      var moy = N.length ? N.reduce(function (a, b) { return a + b; }, 0) / N.length : null, r2 = function (v) { return fr(Math.round(v * 100) / 100); };
      var chips = [[N.length + " / " + L.length, "élèves notés" + (nAbs ? " · " + nAbs + " absent(s) ou dispensé(s)" : "")], [moy == null ? "–" : r2(moy), "moyenne de la classe / 20"], [N.length ? r2(Math.min.apply(null, N)) + " – " + r2(Math.max.apply(null, N)) : "–", "note la plus basse – la plus haute"], [nAp + " / " + L.length, "auto-positionnements reçus"]];
      var rep = G.criteres.map(function (cr) { var r = [0, 0, 0, 0]; L.forEach(function (E) { if (A.absent && A.absent(E)) return; var v = A.prof(cr, E); if (v && v.d != null) r[v.d]++; }); return r; });
      return '<div class="epse-card" data-bstats><h2 style="margin:0 0 8px">📊 Bilan de l\'évaluation</h2><div style="display:flex;gap:8px;flex-wrap:wrap">' + chips.map(function (x) { return '<span style="background:#F6F3EC;border-radius:10px;padding:6px 10px;line-height:1.2"><b style="font-size:18px;display:block">' + esc(x[0]) + '</b><small class="epse-mut">' + esc(x[1]) + "</small></span>"; }).join("") + "</div>" +
        '<h3 style="margin:14px 0 6px;font-size:16px">Répartition dans les degrés</h3>' + G.criteres.map(function (cr, i) { var r = rep[i], t = r[0] + r[1] + r[2] + r[3];
          return '<div style="display:grid;grid-template-columns:minmax(120px,32%) 1fr;gap:8px;align-items:center;margin:4px 0"><span style="font-weight:700;font-size:14px">' + esc(cr.nom) + '</span><div style="display:flex;height:24px;border-radius:8px;overflow:hidden;background:#F1EEE6">' + (t ? r.map(function (v, k) { return v ? '<i style="width:' + (v / t * 100) + "%;background:" + DCOL[k] + ';color:#fff;font:800 12px/24px system-ui;text-align:center;font-style:normal" title="Degré ' + (k + 1) + " : " + v + '">D' + (k + 1) + "·" + v + "</i>" : ""; }).join("") : '<i style="font:600 12px/24px system-ui;color:#6A6F78;padding:0 8px;font-style:normal">pas encore évalué</i>') + "</div></div>"; }).join("") + "</div>"; };
    M.tableHtml = function (c) { var G = A.grid();
      return '<div class="epse-card" data-btable><h2>📋 Notes des élèves · ' + esc(c.nom) + '</h2><div style="overflow:auto"><table><tr><th class="l" style="text-align:left">Élève</th>' + G.criteres.map(function (cr) { return "<th>" + esc(cr.nom) + "</th>"; }).join("") + "<th>Note /20</th><th>🙋 Auto</th><th></th></tr>" +
        c.eleves.map(function (E, i) { var n = A.name(E), st = A.absent ? A.absent(E) : "", no = A.note ? A.note(E) : null, ap = A.getAp ? A.getAp(E) : null;
          return '<tr><td class="l" style="text-align:left"><b>' + esc(n.nom || "") + "</b> " + esc(n.prenom || "") + "</td>" + G.criteres.map(function (cr) { var p = A.prof(cr, E); return "<td>" + (p && p.d != null ? '<span class="epse-d" style="background:' + DCOL[p.d] + '">D' + (p.d + 1) + "</span>" + (p.pts != null ? " " + fr(p.pts) : "") : "–") + "</td>"; }).join("") +
            "<td><b>" + (st || (no == null ? "–" : fr(no))) + "</b></td><td>" + (ap && ap.ev ? G.criteres.map(function (cr) { var z = ap.ev[cr.id]; return z && z.d != null ? "D" + (z.d + 1) : "–"; }).join(" ") : "") + '</td><td><button type="button" class="epse-btn" data-tpdf="' + i + '" style="min-height:38px;padding:0 10px">PDF</button></td></tr>'; }).join("") + "</table></div></div>"; };
    M.bilanHtml = function (c, o) { o = o || {}; css(A.color); return '<div class="epse-bilan" style="--app:' + (A.color || "#14171C") + '">' + (o.exports != null ? o.exports : M.exportsHtml(c)) + (o.auto != null ? o.auto : M.card(c)) + M.statsHtml(c) + M.tableHtml(c) + (o.extra || "") + "</div>"; };
    M.bilanBind = function (root, c, o) { o = o || {}; if (!root) return; if (o.exports == null) { try { M.bindExports(root, c); } catch (e) { console.warn(e); } } if (o.auto == null) { try { M.bindCard(root, c); } catch (e) { console.warn(e); } }
      [].forEach.call(root.querySelectorAll("[data-tpdf]"), function (b) { b.onclick = function () { var E = c.eleves[+b.dataset.tpdf], x = root.querySelector("[data-x-prof]"); if (!E) return; if (o.pdf) o.pdf(E); else M.pdfEleve(c, E, !(x && x.checked)); }; }); };
    /* ================= 📄 Fiche d'évaluation d'un élève, la MÊME dans toutes les applis (forme Escalade retenue par l'enseignant, 28/11/2026) =================
       M.ficheHtml(classe, élève, o) + M.ficheBind(racine, classe, élève, o). Tout passe par l'adaptateur :
         prof(cr, E) → {d, pos, pts} · setDeg(cr, E, d | null) · setPos(cr, E, 0 à 1) · posN(cr, E, d) → nombre de crans du curseur (défaut 4)
         absent(E) / setStatut(E, "" | "ABS" | "DISP") · comment(E) / setComment(E, texte) · getAp(E) · note(E) · max(cr, E)
         critInfo(cr, E) → HTML sous le titre du critère (rôles tenus…) · degInfo(cr, E, d) → texte court dans le degré (« 2 à 4 pts »)
       o : { cls (classe de l'élève si regroupement), extra (HTML de l'appli après l'en-tête : choix AFL2 / AFL3, matchs, bloc de résultats propre…), foot (HTML en bas),
             head (HTML à droite du nom), redraw(), nav(±1), pdf(), reset() (bouton « Effacer la note »), extraBind(racine) }.
       Ordre : en-tête → extra → 📊 Ses résultats → 🎯 Proposition → critères (🙋 élève, 💡 proposé) → 🙋 mots de l'élève → ✨ phrase + commentaire → foot. */
    var KTX = "eps.eval.txel." + A.app;
    function txEl() { try { return localStorage.getItem(KTX) === "1"; } catch (e) { return false; } }
    /* 🎭 Rôles tenus et 🎯 travail choisi en autonomie, rappelés sous les critères qu'ils concernent (28/11/2026 : rôles sociaux et « savoir s'entraîner »
       rendus visibles au moment d'évaluer, sans rien demander de plus aux élèves). Rôles : eps.lecroles.<dossier>.v1 (attribués dans 📡 Leçon en cours) ;
       autonomie : résultats « <situation>@auto » d'eps.lecres (🎯 En autonomie, choisie par l'élève). Critère concerné = son AFL (AFL3 / AFL2) ou ses mots. */
    function flatT(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
    M.rolesDe = function (E, cls) { var k = ekey(E), C = {}, n = 0; magasin("lecroles").forEach(function (o) { if (nk(o.cls) !== nk(cls)) return; Object.keys(o.who || {}).forEach(function (nom) { if (nkey(nom) !== k) return; (o.who[nom] || []).forEach(function (r) { C[r] = (C[r] || 0) + 1; n++; }); }); });
      return { n: n, txt: Object.keys(C).map(function (r) { return r + (C[r] > 1 ? " ×" + C[r] : ""); }).join(" · ") }; };
    M.autoDe = function (E, cls) { var k = ekey(E), L = [], IC = ["❌", "🟠", "✅"]; magasin("lecres").forEach(function (o) { if (o.ek !== k || nk(o.cls) !== nk(cls) || !o.day) return; Object.keys(o.r || {}).forEach(function (q) { if (!/@auto$/.test(q)) return; var v = o.r[q], t = ""; try { t = window.EPSLC && EPSLC.sitNom ? EPSLC.sitNom(q.replace(/@auto$/, "")) : ""; } catch (e) {} L.push({ day: String(o.day), t: (IC[v] || "") + " " + (t || "une situation") }); }); });
      L.sort(function (a, b) { return b.day.localeCompare(a.day); }); return L; };
    M.infoLecon = function (cr, E, cls) { var t = flatT((cr.afl || "") + " " + (cr.nom || "") + " " + (cr.but || "")), afl = String(cr.afl || "").trim().toUpperCase(), H = "";
      if (afl === "AFL3" || /\brole|arbitr|\bjuge|coach|observat|assure|pareur|partenaire/.test(t)) { var R = M.rolesDe(E, cls); if (R.n) H += '<div style="color:#8A5A00;font-weight:700;font-size:14px;margin:0 0 6px">🎭 Rôles tenus en leçon : ' + esc(R.txt) + "</div>"; }
      if (afl === "AFL2" || /entrain|se preparer|echauff|projet/.test(t)) { var L = M.autoDe(E, cls); if (L.length) H += '<div style="color:#1F5F8B;font-weight:700;font-size:14px;margin:0 0 6px">🎯 A choisi de travailler en autonomie (' + L.length + ") : " + esc(L.slice(0, 3).map(function (x) { return x.t.trim(); }).join(" · ")) + (L.length > 3 ? "…" : "") + "</div>"; }
      return H; };
    M.ficheHtml = function (c, E, o) { o = o || {}; css(A.color);
      var G = A.grid(), cls = o.cls || c.nom, nm = A.name(E), st = (A.absent && A.absent(E)) || "", n = st ? null : (A.note ? A.note(E) : null), ap = A.getAp ? A.getAp(E) : null, P = M.prop(E, cls), TX = txEl(),
        DGL = TX && G.degresEl ? G.degresEl : G.degres, POSL = function (p) { p = p == null ? .5 : p; return p < .34 ? "bas" : p < .67 ? "milieu" : "haut"; },
        mxOf = function (cr) { try { if (A.max) return A.max(cr, E); } catch (e) {} return +cr.max || 0; }, hasEl = G.criteres.some(function (cr) { return cr.descEl || cr.nomEl; }) || !!G.degresEl;
      var recap = function (cr) { var x = ap && ap.ev && ap.ev[cr.id], s2 = P.est && P.est[cr.id], H = "";
        if (x && x.d != null) H += '<span style="background:' + DTINT[x.d] + ";border:1.5px solid " + DCOL[x.d] + ';border-radius:8px;padding:3px 8px;font-weight:800">🙋 L\'élève se situe : D' + (x.d + 1) + " · " + esc((G.degresEl || G.degres)[x.d] || "") + "</span>";
        if (s2) H += '<span style="background:#FFF6E0;border:1.5px dashed #C99A1A;border-radius:8px;padding:3px 8px;font-weight:800">💡 Proposé : D' + (s2.d + 1) + " (" + POSL(s2.pos) + ")</span>";
        return H ? '<div data-recap style="display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px;font-size:14px">' + H + "</div>" : ""; };
      var ctx = G.criteres.map(function (cr) { var p = A.prof(cr, E); return cr.nom + " : " + (p && p.d != null ? "degré " + (p.d + 1) + " (" + G.degres[p.d] + ")" : "non évalué"); }).join(" ; ") + (n != null ? " ; note " + fr(n) + "/20" : "");
      /* 26/12/2026 (maquette retenue par l'enseignant) : UNE ligne (‹ › · nom · présence · ✓ Reprendre la proposition · note · ⋯), puis les critères avec leurs 4 degrés ;
         degré proposé d'après les résultats = encadré en pointillé. Toucher le titre d'un critère le déplie (but, textes entiers, repères). Résultats, compléments de
         l'appli (o.extra, sauf un choix à faire avant : AFL2 / AFL3) et mots de l'élève : sous les critères (ficheBind les y range). */
      var GR0 = false; try { GR0 = localStorage.getItem("eps.eval.grand") === "1"; } catch (er) {}
      var canT = P.nA > 0 && (typeof A.setProf === "function" || o.take);
      return '<div class="epse-card epse-fh" data-fiche><div class="epse-fl"><button class="epse-btn" data-nav="-1" aria-label="Élève précédent">‹</button><b class="nm">' + esc(((nm.prenom || "") + " " + (nm.nom || "")).trim()) + (o.head || "") + '</b><button class="epse-btn" data-nav="1" aria-label="Élève suivant">›</button>' +
        (canT && !st ? '<button class="epse-btn tk" data-take1 title="Remplit les critères pas encore évalués avec le degré proposé d\'après les résultats (encadré)">✓ Reprendre la proposition' + (P.note == null ? "" : " · " + fr(P.note)) + "</button>" : "") +
        '<span class="epse-note">' + (st || (n == null ? "—" : fr(n) + " / 20")) + '</span><button class="epse-btn mo" data-fmo aria-label="Autres options" aria-expanded="false">⋯</button></div><div class="epse-fm" data-fmenu' + (st ? "" : " hidden") + '><span class="epse-pr">' + ["", "ABS", "DISP"].map(function (x) { return '<button class="epse-btn' + (st === x ? " on" : "") + '" data-st="' + x + '">' + (x === "ABS" ? "Absent" : x === "DISP" ? "Dispensé" : "Présent(e)") + "</button>"; }).join("") + '</span><button class="epse-btn" data-pdf>📄 Fiche PDF</button><button class="epse-btn" data-fgr>' + (GR0 ? "Replier les critères" : "Déplier tous les critères") + "</button>" +
        (hasEl ? '<label title="Afficher les critères avec les mots de l\'élève"><input type="checkbox" data-txel' + (TX ? " checked" : "") + '>Texte élève</label>' : "") +
        (o.reset ? '<button class="epse-btn" data-raz style="color:#B3261E">Effacer la note</button>' : "") + "</div></div>" +
        (o.extra ? '<div data-fex>' + o.extra + "</div>" : "") + '<details class="epse-pli" data-pli><summary style="cursor:pointer;font-weight:800;font-size:16px;padding:12px 14px;background:#fff;border:1px solid #D3D6DB;border-radius:4px;margin:0 0 10px">📊 Ses résultats et 🎯 proposition · note proposée : ' + (P.note == null ? "—" : fr(P.note) + " / 20") + (P.nA ? " · " + P.nA + " critère" + (P.nA > 1 ? "s" : "") + " proposé" + (P.nA > 1 ? "s" : "") : "") + "</summary>" + M.propHtml(E, cls) + "</details>" +
        '<div data-crits' + (st ? ' style="opacity:.45;pointer-events:none"' : "") + ">" + G.criteres.map(function (cr) { var v = A.prof(cr, E), x = ap && ap.ev && ap.ev[cr.id], s2 = P.est && P.est[cr.id], mx = mxOf(cr), inf = "", DS = TX && cr.descEl && cr.descEl.length ? cr.descEl : cr.desc; if (v && v.d == null) v = null;
          try { inf = A.critInfo ? (A.critInfo(cr, E) || "") : ""; } catch (e) { inf = ""; }
          try { var ifl = M.infoLecon(cr, E, cls); if (ifl) inf += '<div class="epse-il">' + ifl + "</div>"; } catch (e) {}
          var N = 4; if (v) { try { N = A.posN ? Math.max(1, Math.round(+A.posN(cr, E, v.d)) || 4) : 4; } catch (e) { N = 4; } }
          var OPN = GR0 || KOPEN[A.app + "|" + cr.id];
          return '<div class="epse-crit epse-cc' + (OPN ? " op" : "") + '"><div class="epse-ch" data-ctog="' + esc(cr.id) + '" role="button" tabindex="0" aria-expanded="' + !!OPN + '" title="Déplier ou replier ce critère"><b>' + esc((TX && cr.nomEl) || cr.nom) + "</b><span>" + esc(cr.afl || "") + " · " + fr(mx) + " pts" + (v && v.pts != null ? " · <b data-pts>" + fr(v.pts) + " pts</b>" : "") + "</span></div>" + (((TX && cr.butEl) || cr.but) ? '<p class="epse-mut" style="margin:0 0 8px">' + esc((TX && cr.butEl) || cr.but) + "</p>" : "") + inf + recap(cr) +
            '<div class="epse-degs">' + [0, 1, 2, 3].map(function (d) { var di = ""; try { di = A.degInfo ? (A.degInfo(cr, E, d) || "") : ""; } catch (e) { di = ""; }
              return '<button class="epse-deg' + (v && v.d === d ? " on" : "") + (s2 && s2.d === d ? " prp" : "") + '" style="--dc:' + DCOL[d] + ";--dt:" + DTINT[d] + '" data-c="' + esc(cr.id) + '" data-d="' + d + '"><b>D' + (d + 1) + " · " + esc(DGL[d] || "") + (x && x.d === d ? '<span class="me">🙋 élève</span>' : "") + (s2 && s2.d === d ? '<span class="me pp" style="border-style:dashed;border-color:#C99A1A;color:#7A5A00">💡 proposé</span>' : "") + "</b>" + (di ? '<small style="display:block;font-weight:800;opacity:.75">' + esc(di) + "</small>" : "") + '<span class="tx">' + esc((DS || [])[d] || "") + "</span></button>"; }).join("") + "</div>" +
            (v ? '<div class="epse-intra" style="--dc:' + DCOL[v.d] + '"><span>Dans le degré :</span><input type="range" min="0" max="' + N + '" step="1" value="' + Math.round((v.pos == null ? .5 : v.pos) * N) + '" data-p="' + esc(cr.id) + '" data-n="' + N + '" aria-label="Position dans le degré"><b style="color:' + DCOL[v.d] + '">' + esc(posLbl(v.d, v.pos == null ? .5 : v.pos)) + (v.pts != null ? " · " + fr(v.pts) + " / " + fr(mx) + " pts" : "") + "</b></div>" : "") + "</div>"; }).join("") + "</div>" +
        (ap && (ap.r || ap.m) ? '<div class="epse-card"><h2>🙋 Les mots de l\'élève</h2>' + (ap.r ? "<p>✓ " + esc(ap.r) + "</p>" : "") + (ap.m ? "<p>→ " + esc(ap.m) + "</p>" : "") + "</div>" : "") +
        '<div class="epse-card"><div class="epse-row" style="margin:0 0 6px"><button type="button" class="epse-btn" data-phr>✨ Proposer une phrase pour l\'élève</button></div><div data-phrbox></div><label class="epse-mut" style="font-weight:800;display:block">Commentaire (sur la fiche)<textarea rows="3" data-comm data-eps-comment style="display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-weight:500;font-size:16px;padding:8px;border-radius:10px;border:2px solid #E6E1D6" data-eps-ctx="' + esc(ctx) + '">' + esc((A.comment && A.comment(E)) || "") + "</textarea></label></div>" + (o.foot || ""); };
    var KOPEN = {};
    function ficheCss() { if (document.getElementById("epse-fichecss")) return; var s = document.createElement("style"); s.id = "epse-fichecss"; s.textContent = [
      ".epse-fh{padding:0!important;border-radius:4px!important;margin:0 0 8px!important;box-shadow:none!important}.epse-fl{display:flex;align-items:stretch;min-height:52px}.epse-fl>*{align-self:center}.epse-fh .epse-btn{height:auto;min-height:52px;align-self:stretch;margin:0;border:0;border-right:1px solid #D3D6DB;border-radius:0;background:#fff;padding:0 12px;font-size:15px}.epse-fh .epse-btn.on{background:#232830;color:#fff}.epse-fl .nm{font-size:19px;padding:0 12px;flex:1 1 130px;min-width:110px;line-height:1.15}.epse-fl [data-nav='1']{border-left:1px solid #D3D6DB}.epse-pr{display:flex;align-self:stretch!important}.epse-fl .epse-note{font-size:22px;font-weight:800;padding:0 14px;white-space:nowrap}.epse-fh .tk{background:#232830!important;color:#fff!important;white-space:nowrap}.epse-fh .mo{border-left:1px solid #D3D6DB;border-right:0;font-size:22px;min-width:52px}",
      ".epse-fm{display:flex;flex-wrap:wrap;border-top:1px solid #D3D6DB}.epse-fm[hidden],.epse-fm[hidden]~.epse-kh,.epse-fh .epse-sw{display:none}.epse-fh .epse-kh{padding:0 12px 8px}.epse-fiche,.epse-two>*{min-width:0}.epse-fm label{display:inline-flex;align-items:center;gap:6px;padding:0 14px;min-height:52px;font-weight:700;border-right:1px solid #D3D6DB}",
      ".epse-cc{padding:8px 10px!important;margin:0 0 8px!important;border-radius:4px!important;border-color:#D3D6DB!important}.epse-cc .epse-ch{margin:0 0 6px;cursor:pointer;flex-wrap:nowrap}.epse-cc .epse-ch>b{flex:1 1 auto;font-size:16px;line-height:1.2}.epse-cc .epse-ch>span{white-space:nowrap}.epse-cc .epse-ch::after{content:'▾';color:#5A6270;font-size:14px}.epse-cc.op .epse-ch::after{content:'▴'}",
      ".epse-cc:not(.op)>:not(.epse-ch,.epse-degs,.epse-intra,.epse-il){display:none!important}.epse-cc .epse-degs{gap:0;border:1px solid #D3D6DB}.epse-cc .epse-deg{border-radius:0!important;border:0!important;border-left:1px solid #fff!important;margin:0!important;background:var(--dt);min-height:64px}.epse-cc .epse-deg.on{background:var(--dc)!important;color:#fff!important}.epse-cc .epse-deg.on b{color:inherit!important}.epse-cc .epse-deg.on[data-d='1'],.epse-cc .epse-deg.on[data-d='2']{color:#14171C!important}.epse-cc .epse-deg .me{background:#fff;color:#14171C;border-color:#14171C}.epse-cc:not(.op) .epse-deg .me.pp{display:none}.epse-cc .epse-deg.prp:not(.on){box-shadow:inset 0 0 0 3px var(--dc)}",
      "@media(min-width:701px){.epse-cc:not(.op) .epse-deg{padding:6px 8px;font-size:13.5px;line-height:1.25}.epse-cc:not(.op) .epse-deg b{font-size:14px;margin:0 0 2px}.epse-cc:not(.op) .epse-deg .tx{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.epse-cc:not(.op) .epse-deg small{display:none!important}}",
      ".epse-cc .epse-intra{margin:4px 0 0!important;padding:0 4px!important;min-height:36px}.epse-cc:not(.op) .epse-intra>span{display:none}",
      ".total#totBar{position:static!important;border-radius:4px!important;padding:10px 16px!important}",
      "@media(max-width:860px){.epse-fl{flex-wrap:wrap}.epse-fl .nm{flex:1 1 140px}.epse-fl .epse-note{margin-left:auto}.epse-fh .tk{order:6;flex:1 1 200px}.epse-fh .mo{order:4}.epse-fh .tk{border-top:1px solid #D3D6DB!important}}"].join("\n"); document.head.appendChild(s); }
    M.ficheBind = function (R, c, E, o) { o = o || {}; if (!R) return; ficheCss();
      (function () { var cr = R.querySelector("[data-crits]"), ex = R.querySelector("[data-fex]"), pl0 = R.querySelector("[data-pli]"), an = cr; if (!cr) return;
        if (pl0) { an.after(pl0); an = pl0; }
        if (ex) { var suite = document.createElement("div"); suite.setAttribute("data-fexs", ""); [].slice.call(ex.childNodes).forEach(function (z) { if (z.nodeType === 1 && /Choix de l'élève|Répartition AFL/.test(z.textContent.slice(0, 200)) && z.querySelector("button")) return; suite.appendChild(z); }); an.after(suite); if (!ex.childNodes.length) ex.remove(); } })();
      [].forEach.call(R.querySelectorAll("[data-ctog]"), function (h) { var t = function () { var k = A.app + "|" + h.dataset.ctog, x = h.parentNode, on = !x.classList.contains("op"); KOPEN[k] = on; x.classList.toggle("op", on); h.setAttribute("aria-expanded", on); }; h.onclick = t; h.onkeydown = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); t(); } }; });
      var fmo = R.querySelector("[data-fmo]"), fme = R.querySelector("[data-fmenu]"); if (fmo && fme) fmo.onclick = function () { fme.hidden = !fme.hidden; fmo.setAttribute("aria-expanded", !fme.hidden); };
      var fgr = R.querySelector("[data-fgr]"); if (fgr) fgr.onclick = function () { try { localStorage.setItem("eps.eval.grand", localStorage.getItem("eps.eval.grand") === "1" ? "0" : "1"); } catch (e) {} KOPEN = {}; (o.redraw || function () {})(); }; var cls = o.cls || c.nom, redraw = o.redraw || function () {}, G = A.grid(), crOf = function (id) { return G.criteres.filter(function (x) { return String(x.id) === String(id); })[0]; };
      [].forEach.call(R.querySelectorAll("[data-fiche] [data-nav]"), function (b) { b.onclick = function () { if (o.nav) o.nav(+b.dataset.nav); }; });
      [].forEach.call(R.querySelectorAll("[data-fiche] [data-st]"), function (b) { b.onclick = function () { try { if (A.setStatut) A.setStatut(E, b.dataset.st); } catch (e) { console.warn(e); } redraw(); }; });
      var pd = R.querySelector("[data-fiche] [data-pdf]"); if (pd) pd.onclick = function () { if (o.pdf) o.pdf(); else M.pdfEleve(c, E, true); };
      var tx = R.querySelector("[data-txel]"); if (tx) tx.onchange = function () { try { localStorage.setItem(KTX, tx.checked ? "1" : "0"); } catch (e) {} redraw(); };
      var rz = R.querySelector("[data-raz]"); if (rz) rz.onclick = function () { if (o.reset) o.reset(); };
      [].forEach.call(R.querySelectorAll("[data-crits] [data-d]"), function (b) { b.onclick = function () { var cr = crOf(b.dataset.c), d = +b.dataset.d; if (!cr) return; var v = A.prof(cr, E); try { A.setDeg(cr, E, v && v.d === d ? null : d); } catch (e) { console.warn(e); } redraw(); }; });
      [].forEach.call(R.querySelectorAll("[data-crits] [data-p]"), function (i) { i.onchange = function () { var cr = crOf(i.dataset.p); if (!cr) return; try { if (A.setPos) A.setPos(cr, E, (+i.value) / (+i.dataset.n || 4)); } catch (e) { console.warn(e); } redraw(); }; });
      var t = R.querySelector("[data-comm]"); if (t) t.oninput = t.onchange = function () { try { if (A.setComment) A.setComment(E, t.value); } catch (e) { console.warn(e); } };
      /* replié par défaut (demande du 28/11/2026 : les critères tout de suite visibles) ; le choix de l'enseignant est gardé sur la tablette */
      var pl = R.querySelector("[data-pli]"); if (pl) { try { pl.open = localStorage.getItem("eps.eval.pli") === "1"; } catch (e) {} pl.addEventListener("toggle", function () { try { localStorage.setItem("eps.eval.pli", pl.open ? "1" : "0"); } catch (e) {} }); }
      M.bindProp(R, E, cls, redraw, o.take);
      M.bindPhrase(R, E, cls, function (txt) { try { if (A.setComment) A.setComment(E, txt); } catch (e) { console.warn(e); } redraw(); });
      try { if (o.extraBind) o.extraBind(R); } catch (e) { console.warn(e); }
      kbBind(R, E, o); swBind(R, o); };
    /* 👆 balayer la fiche pour passer à l'élève suivant / précédent (29/11/2026, demande de l'enseignant, tablette) :
       glissement horizontal net (≥ 90 px, plus horizontal que vertical, moins de 0,7 s), jamais depuis un curseur, un champ ou un tableau qui défile */
    function swBind(R, o) { var f = R.querySelector("[data-fiche]"); if (!f || !o || !o.nav || f.__sw) return; f.__sw = 1; var x0 = 0, y0 = 0, t0 = 0, ok = false;
      if (!(window.matchMedia && matchMedia("(pointer: coarse)").matches)) return;
      if (!f.querySelector(".epse-sw")) { var h = document.createElement("p"); h.className = "epse-sw"; h.style.cssText = "font-size:13px;margin:6px 0 0;color:#6A6F78"; h.textContent = "👆 Glisse la fiche vers la gauche ou la droite pour changer d'élève"; f.appendChild(h); }
      f.addEventListener("touchstart", function (e) { var t = e.target; ok = e.touches.length === 1 && !(t.closest && t.closest("input,textarea,select,[contenteditable],.eps-hsw,[data-p],canvas")); if (!ok) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
      f.addEventListener("touchend", function (e) { if (!ok) return; ok = false; var c = e.changedTouches[0], dx = c.clientX - x0, dy = c.clientY - y0;
        if (Date.now() - t0 > 700 || Math.abs(dx) < 90 || Math.abs(dy) > Math.abs(dx) * 0.5) return; try { o.nav(dx < 0 ? 1 : -1); } catch (er) { console.warn(er); } }, { passive: true }); }
    /* ⌨ raccourcis clavier sur ordinateur (28/11/2026) : ← → élève précédent / suivant, ↑ ↓ critère, 1 à 4 : degré du critère choisi (puis critère suivant) */
    var KB = { R: null, E: null, o: null, ci: 0 };
    function kbDesk() { try { return matchMedia("(pointer: fine)").matches; } catch (e) { return false; } }
    function kbMark(scroll) { if (!KB.R) return; var L = KB.R.querySelectorAll("[data-crits] .epse-crit"); [].forEach.call(L, function (x, i) { x.classList.toggle("epse-kc", i === KB.ci); }); if (scroll && L[KB.ci]) try { L[KB.ci].scrollIntoView({ block: "nearest" }); } catch (e) {} }
    function kbBind(R, E, o) { if (!kbDesk()) return; if (KB.E !== E) KB.ci = 0; KB.R = R; KB.E = E; KB.o = o;
      if (!document.getElementById("epse-kbst")) { var st = document.createElement("style"); st.id = "epse-kbst"; st.textContent = ".epse-crit.epse-kc{outline:3px solid #1F5F8B;outline-offset:3px}.epse-kh{font-size:13px;margin:6px 0 0;color:#6A6F78}"; document.head.appendChild(st); }
      var f = R.querySelector("[data-fiche]"); if (f && !f.querySelector(".epse-kh")) { var p = document.createElement("p"); p.className = "epse-kh"; p.textContent = "⌨ ← → élève · ↑ ↓ critère · 1 à 4 : degré"; f.appendChild(p); }
      kbMark(false);
      if (!KB.on) { KB.on = 1; document.addEventListener("keydown", function (ev) { var R0 = KB.R; if (!R0 || !document.body.contains(R0) || ev.ctrlKey || ev.metaKey || ev.altKey) return; var f0 = R0.querySelector("[data-fiche]"); if (!f0 || !f0.getClientRects().length) return;
        var t = ev.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
        var md = document.querySelector('[aria-modal="true"]'); if (md && !md.contains(f0)) return;
        var k = ev.key, L = R0.querySelectorAll("[data-crits] .epse-crit");
        if (k === "ArrowRight" || k === "ArrowLeft") { if (KB.o && KB.o.nav) { ev.preventDefault(); KB.o.nav(k === "ArrowRight" ? 1 : -1); } return; }
        if (k === "ArrowDown" || k === "ArrowUp") { if (!L.length) return; ev.preventDefault(); KB.ci = Math.max(0, Math.min(L.length - 1, KB.ci + (k === "ArrowDown" ? 1 : -1))); kbMark(true); return; }
        if (/^[1-4]$/.test(k) && L[KB.ci]) { var b = L[KB.ci].querySelector('[data-d="' + (+k - 1) + '"]'); if (!b) return; ev.preventDefault(); if (b.classList.contains("on")) { if (KB.ci < L.length - 1) { KB.ci++; kbMark(true); } return; } var nx = KB.ci < L.length - 1; b.click(); if (nx) KB.ci++; setTimeout(function () { kbMark(true); }, 0); } }); } }
    M.bindProp = function (R, E, cls, redraw, take) {
      [].forEach.call(R.querySelectorAll("[data-rsc]"), function (b) { b.onclick = function () { try { localStorage.setItem(KSC, b.dataset.rsc === "last" ? "last" : "all"); } catch (e) {} redraw(); }; });
      var ra = R.querySelector("[data-resall]"); if (ra) ra.onclick = function () { M.resWin(E, cls); };
      [].forEach.call(R.querySelectorAll("[data-rck]"), function (b) { b.onclick = function () { M.coefSet(cls, b.dataset.rck, +b.dataset.v); redraw(); }; });
      var rz = R.querySelector("[data-rcz]"); if (rz) rz.onclick = function () { M.coefRaz(cls); redraw(); };
      var b = R.querySelector("[data-ccf]"); if (b) b.onchange = function () { M.setCcf(cls, { on: b.checked }); redraw(); };
      var v = R.querySelector("[data-voie]"); if (v) v.onchange = function () { M.setCcf(cls, { voie: v.value }); redraw(); };
      var c = R.querySelector("[data-choix]"); if (c) c.onchange = function () { M.setChoix(cls, E, c.value); redraw(); };
      /* « ✓ Reprendre » : l'appli fournit take(), sinon l'adaptateur sait écrire un degré (setProf) ; sans l'un ni l'autre, le bouton n'est pas montré (il ne faisait rien) */
      if (!take && typeof A.setProf === "function") take = function () { var P = M.prop(E, cls); A.grid().criteres.forEach(function (cr) { var x = P.est[cr.id]; if (x && !A.prof(cr, E)) { try { A.setProf(cr, E, { d: x.d, pos: x.pos }); } catch (e) { console.warn(e); } } }); redraw(); };
      /* 26/12/2026 : « ✓ Reprendre la proposition » de l'en-tête, en un appui ; ne touche jamais un critère déjà évalué, donc pas de confirmation */
      var t1 = R.querySelector("[data-take1]"); if (t1 && take) t1.onclick = function () { take(); }; else if (t1) t1.remove();
      var t = R.querySelector("[data-take]"); if (t && take) t.onclick = function () { if (confirm("Reprendre les degrés proposés pour les critères que tu n'as pas encore évalués ? Tu pourras les modifier ensuite.")) take(); }; else if (t) t.remove();
      var det = R.querySelector(".epse-src"); if (det) { try { det.open = sessionStorage.getItem("epse.src.open") === "1"; } catch (e) {} det.addEventListener("toggle", function () { try { sessionStorage.setItem("epse.src.open", det.open ? "1" : "0"); } catch (e) {} }); }
      [].forEach.call(R.querySelectorAll("[data-ps]"), function (k) { k.onchange = function () { var L = [].filter.call(R.querySelectorAll("[data-ps]"), function (x) { return x.checked; }).map(function (x) { return x.dataset.ps; });
        try { if (window.EPSP && EPSP.set) EPSP.set("prop_sources", L.length === 1 && L[0] === "auto" ? null : L); } catch (e) {} redraw(); }; });
      var pr = R.querySelector("[data-pr]"); if (pr) { pr.oninput = function () { var l = R.querySelector("[data-prl]"), n = +pr.value; if (l) l.textContent = n <= 0 ? "moyenne simple" : "la dernière compte × " + fr(Math.round((1 + n / 25) * 10) / 10); };
        pr.onchange = function () { var n = Math.max(0, Math.min(100, +pr.value || 0)); try { if (window.EPSP && EPSP.set) EPSP.set("prop_recent", n === 0 ? null : n); } catch (e) {} redraw(); }; }
    };
    /* ================= 🏁 Évaluation finale, modèle Danse, pour TOUTES les applis (27/11/2026) =================
       Trois modes (M.mode, gardé par appli : eps.eval.mode.<app>) : 👤 élève par élève (colonne des élèves + fiche de l'appli), 📋 par critère,
       👥 par groupe (saisie rapide commune). L'adaptateur fournit setDeg(cr, E, d | null) pour écrire / effacer un degré (d de 0 à 3) et
       peut fournir groups(classe) → [{nom, eleves:[E]}] ; à défaut, les groupes du jour de 📡 Leçon en cours. */
    var KMODE = "eps.eval.mode2." + A.app, Q = { mode: (function () { try { var m = localStorage.getItem(KMODE); return m === "crit" || m === "groupe" || m === "grille" || m === "eleve" ? m : (navigator.webdriver && !window.EPS_GRILLE ? "eleve" : "grille"); /* tests automatiques : ancien départ « élève par élève » */ } catch (e) { return "grille"; } })(), crit: "", grp: 0 };
    function qName(E) { var n = A.name(E); return ((n.prenom || "") + " " + (n.nom || "")).trim(); }
    function qAbsJ(E, cls) { try { return !!(window.epsAbsJour && window.epsAbsJour(qName(E), cls)); } catch (x) { return false; } }
    function qMax(cr, E) { try { if (A.max && E) return A.max(cr, E); } catch (e) {} return +cr.max || 0; }
    /* 📝 Appréciations de bulletin et 📋 Export Pronote de l'évaluation finale (demande du 27/11/2026) : à droite de la barre
       « Élève par élève · Par critère · Par groupe », dans toutes les applis ; plus dans la fiche de l'élève */
    M.classBtnsHtml = function () { return (A.setComment ? '<button type="button" data-phrall title="Un commentaire de bilan proposé pour chaque élève de la classe, à relire puis à mettre sur les fiches" aria-label="Commentaires de bilan">✨ Bilans</button>' : "") + '<button type="button" data-pnall>📋 Export Pronote</button>' + (M.sesOk() ? '<span data-asesbox style="display:contents"></span>' : ""); };
    /* ✨ Commentaires de bilan pour toute la classe (demande de l'enseignant, 28/11/2026 : des bilans proposés « sans que j'aie grand-chose à faire », que
       l'élève retrouve) : pour chaque élève évalué, Claude propose le commentaire de sa fiche (même consigne que « ✨ Proposer une phrase pour l'élève »,
       plusieurs à la fois) ; l'enseignant relit, corrige, coche, puis « ✓ Mettre sur les fiches » l'écrit dans le commentaire de l'élève (A.setComment) :
       il figure alors sur sa fiche PDF, son bilan en ligne et son espace. Rien n'est écrit sans ce bouton. Brouillons gardés sur la tablette. */
    M.phrasesClasse = function (cls, list) {
      if (!(window.EPSD && EPSD.reformuler && EPSD.pool && EPSD.fenetre)) { toast("Module commun indisponible (recharge la page)"); return; }
      var KB = "eps.phrbil." + A.app, B = {}; try { B = JSON.parse(localStorage.getItem(KB) || "{}") || {}; } catch (e) {} var R = B[cls] = B[cls] || {};
      var L = (list || []).filter(function (E) { return !(A.absent && A.absent(E)); }), nomE = function (E) { var n = A.name(E); return ((n.prenom || "") + " " + (n.nom || "")).trim(); }, GO = false;
      var old = document.getElementById("epse-phw"); if (old) old.remove();
      var w = EPSD.fenetre("epse-phw", "✨ Commentaires de bilan · " + esc(cls), '<p class="m">Un commentaire proposé pour la fiche de chaque élève, d\'après son évaluation. Relis, corrige, coche ✓, puis mets-les sur les fiches : l\'élève le retrouve sur sa fiche PDF et son bilan en ligne.</p><div class="epsd-act" style="margin:0 0 8px"><button type="button" class="pri" data-go>✨ Proposer les commentaires</button><button type="button" data-all>☑ Tout cocher</button><button type="button" data-ok>✓ Mettre sur les fiches (cochés)</button></div><p class="m" data-msg></p><div data-l></div>');
      var list0 = w.querySelector("[data-l]"), msg = w.querySelector("[data-msg]");
      function save() { try { localStorage.setItem(KB, JSON.stringify(B)); } catch (e) {} }
      function draw() { list0.innerHTML = L.map(function (E, i) { var n = nomE(E), r = R[n] || {}, cur = A.comment ? A.comment(E) : "", has = !!M.phraseNotes(E, cls);
          return '<div style="border:1px solid #E6E1D6;border-radius:12px;padding:8px 12px;margin:0 0 8px"><label style="display:flex;gap:10px;align-items:center;font-weight:800;margin:0"><input type="checkbox" style="width:24px;height:24px;flex:none;margin:0" data-c="' + i + '"' + (r.ok ? " checked" : "") + "> " + esc(n) + (has ? "" : ' <span class="m" style="font-weight:400">(pas encore évalué)</span>') + (cur ? ' <span class="m" style="font-weight:400">· a déjà un commentaire</span>' : "") + '</label><textarea class="epsd-in" data-t="' + i + '" style="min-height:58px;margin-top:6px' + (r.ai && !r.ok ? ";background:#FFF8D6" : "") + '" placeholder="' + esc(cur || "Commentaire de bilan…") + '">' + esc(r.t || "") + "</textarea></div>"; }).join("") || '<p class="m">Aucun élève.</p>';
        list0.querySelectorAll("[data-t]").forEach(function (ta) { ta.oninput = function () { var n = nomE(L[+ta.dataset.t]); R[n] = R[n] || {}; R[n].t = ta.value; R[n].ai = 0; ta.style.background = ""; save(); }; });
        list0.querySelectorAll("[data-c]").forEach(function (cb) { cb.onchange = function () { var n = nomE(L[+cb.dataset.c]); R[n] = R[n] || {}; R[n].ok = cb.checked; save(); }; }); }
      w.querySelector("[data-go]").onclick = function () { var b = this; if (GO) return; var P = L.filter(function (E) { var r = R[nomE(E)]; return M.phraseNotes(E, cls) && !(r && (r.ok || (r.t && !r.ai))); });
        if (!P.length) { msg.textContent = "Rien à proposer : commentaires déjà écrits ou cochés, ou élèves pas encore évalués."; return; }
        GO = true; b.disabled = true; msg.textContent = "Claude rédige 0 / " + P.length + "…";
        EPSD.pool(P, function (E) { return EPSD.reformuler(M.phraseNotes(E, cls), { mode: "fiche", act: A.nom, ctx: "Phrase de bilan pour l'élève, à partir de son évaluation" }).then(function (t) { R[nomE(E)] = { t: String(t || "").trim(), ai: 1, ok: false }; save(); var i = L.indexOf(E), ta = list0.querySelector('[data-t="' + i + '"]'); if (ta && document.activeElement !== ta) { ta.value = R[nomE(E)].t; ta.style.background = "#FFF8D6"; } }); },
          function (f, N) { msg.textContent = "Claude rédige " + f + " / " + N + "…"; }).then(function (errs) { GO = false; b.disabled = false; draw(); msg.textContent = (P.length - errs.length ? "✓ " + (P.length - errs.length) + " proposition(s) en jaune : relis, corrige et coche ✓." : "") + (errs.length ? " ⚠ " + errs.length + " non rédigée(s) (" + errs[0] + ")." : ""); }); };
      w.querySelector("[data-all]").onclick = function () { L.forEach(function (E) { var r = R[nomE(E)]; if (r && r.t) r.ok = true; }); save(); draw(); };
      w.querySelector("[data-ok]").onclick = function () { var n = 0; L.forEach(function (E) { var k = nomE(E), r = R[k]; if (r && r.ok && r.t && r.t.trim()) { try { A.setComment(E, r.t.trim()); n++; delete R[k]; } catch (e) {} } }); save(); draw();
        msg.textContent = n ? "✓ " + n + " commentaire(s) mis sur les fiches : ils figurent sur la fiche PDF et le bilan en ligne de l'élève (📤 Bilan et export pour publier)." : "Coche d'abord les commentaires à garder."; };
      draw(); };
    /* 🗂 Plusieurs évaluations par classe pour les applis qui rangent l'évaluation dans LEURS élèves (Volley, Badminton, Danse, Relais ; 28/11/2026).
       L'adaptateur donne sesGet(E) → copie de l'évaluation de l'élève (null si vide), sesSet(E, copie | null) → la remet ou l'efface, sesDone() → enregistre et redessine.
       Les fiches des élèves portent toujours l'évaluation AFFICHÉE : en cours, ou une ancienne rouverte (la « en cours » attend alors dans live).
       Rangement local : eps.evalses.<app>.v1 = { <classe>: { cur:{nom,d}, view:"", list:[{id,nom,d,fin}], arch:{id:{<élève>:copie}}, live } }. */
    var KSES = "eps.evalses." + A.app + ".v1";
    M.sesOk = function () { return typeof A.sesGet === "function" && typeof A.sesSet === "function"; };
    /* synchronisées entre tablettes depuis le 28/11/2026 : un élément « <app>|ses|<classe> » par classe dans eps.ccfcfg.v1 (cc|) ; l'ancien rangement local
       (eps.evalses.<app>.v1) est lu tant que la classe n'a pas été réécrite */
    function sesId2(cls) { return A.app + "|ses|" + nk(cls); }
    function sesAll() { var v = jget(KSES, null); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    function sesRaw(cls) { var o = ccGet(sesId2(cls)); if (o && o.s && typeof o.s === "object") return o.s; return sesAll()[nk(cls)] || null; }
    function sesOf(cls) { var s = sesRaw(cls); s = s ? JSON.parse(JSON.stringify(s)) : null; if (!s || typeof s !== "object") s = { cur: { nom: "", d: "" }, view: "", list: [], arch: {} }; s.list = Array.isArray(s.list) ? s.list : []; s.arch = s.arch || {}; s.cur = s.cur || { nom: "", d: "" }; if (s.view && !s.arch[s.view]) s.view = ""; return s; }
    function sesPut(cls, s) { try { ccPut({ id: sesId2(cls), k: "ses", app: A.app, cls: cls, s: s }); } catch (e) { var V = sesAll(); V[nk(cls)] = s; jset(KSES, V); } }
    function sesL(list) { return (typeof list === "function" ? list() : list) || []; }
    function snapAll(list) { var o = {}; sesL(list).forEach(function (E) { var x = null; try { x = A.sesGet(E); } catch (e) { x = null; } if (x != null) o[ekey(E)] = JSON.parse(JSON.stringify(x)); }); return o; }
    function loadAll(list, src) { sesL(list).forEach(function (E) { var x = src && src[ekey(E)]; try { A.sesSet(E, x != null ? JSON.parse(JSON.stringify(x)) : null); } catch (e) { console.warn(e); } }); }
    function sesFin() { try { if (A.sesDone) A.sesDone(); } catch (e) { console.warn(e); } }
    M.sesInfo = function (cls) { return sesOf(cls); };
    /* évaluation dont les fiches sont affichées (relevé du carnet) : {id ("" = classe sans plusieurs évaluations), nom, d, f, arch} */
    M.sesRel = function (cls) { if (!M.sesOk()) return null; var s = sesOf(cls);
      if (s.view) { var x = s.list.filter(function (z) { return z.id === s.view; })[0]; return x ? { id: x.id, nom: x.nom || "", d: x.d || "", f: x.fin || "", arch: 1, hn: !!x.hn } : null; }
      if (!s.list.length) return { id: "", nom: s.cur.nom || "", d: s.cur.d || "", f: s.cur.f || "", hn: !!s.cur.hn };
      if (!s.cur.id) { s.cur.id = sesId0(); sesPut(cls, s); } return { id: s.cur.id, nom: s.cur.nom || "", d: s.cur.d || "", f: s.cur.f || "", hn: !!s.cur.hn }; };
    M.sesHn = function (cls) { var s = sesOf(cls), V = s.view || "", x = V ? s.list.filter(function (z) { return z.id === V; })[0] : s.cur; if (!x) return; var on = !x.hn; if (on) x.hn = 1; else delete x.hn;
      if (!V && s.list.length && !s.cur.id) s.cur.id = sesId0(); sesPut(cls, s); hnRel(A.app, cls, V || (s.list.length ? s.cur.id : ""), on); sesFin(); return on; };
    M.sesDup = function (cls, list) { var s = sesOf(cls), V = s.view || "", x = V ? s.list.filter(function (z) { return z.id === V; })[0] : s.cur, src = V ? JSON.parse(JSON.stringify(s.arch[V] || {})) : snapAll(list);
      dupAsk((x && x.nom) || "Évaluation en cours", A.color, function (nom, compte) { M.sesNew(cls, list, nom); loadAll(list, src); var s2 = sesOf(cls); if (!compte) s2.cur.hn = 1; sesPut(cls, s2); sesFin();
        toast("⧉ « " + nom + " » créée à partir de « " + ((x && x.nom) || "l'évaluation") + " »" + (compte ? "." : " · hors notes (📒 pour la compter).")); }); };
    M.sesDates = function (cls, list) { var s = sesOf(cls), V = s.view || "", x = V ? s.list.filter(function (z) { return z.id === V; })[0] : null, cur = { nom: x ? x.nom : s.cur.nom, d: x ? x.d : s.cur.d, f: x ? x.fin : s.cur.f };
      sesEdit(cls, cur, !!V, function (v) { var s2 = sesOf(cls); if (V) { s2.list.forEach(function (z) { if (z.id === V) { z.nom = v.nom || z.nom; z.d = v.d; z.fin = v.f; } }); } else { s2.cur.nom = v.nom || s2.cur.nom; s2.cur.d = v.d; s2.cur.f = v.f; }
          sesPut(cls, s2); var it = V ? s2.list.filter(function (z) { return z.id === V; })[0] : { nom: s2.cur.nom, d: s2.cur.d, fin: s2.cur.f }; if (V || s2.cur.id) relMove(A.app, A.nom, cls, V || s2.cur.id, it); sesFin(); toast("📅 Dates de l'évaluation enregistrées."); },
        function () { M.sesResume(cls, list, V); toast("↩ « " + ((x && x.nom) || "Évaluation") + " » est de nouveau l'évaluation en cours."); }); };
    /* ↩ reprendre une ancienne évaluation : elle redevient celle en cours ; celle en cours part dans la liste (rien n'est effacé) */
    M.sesResume = function (cls, list, id) { var s = sesOf(cls); if (!id || !s.arch[id]) return false; if (s.view !== id) { M.sesView(cls, list, id); s = sesOf(cls); }
      var x = s.list.filter(function (z) { return z.id === id; })[0] || { nom: "Évaluation" }, cid = s.cur.id || sesId0(), live = s.live || {};
      if (Object.keys(live).length) { s.arch[cid] = live; s.list.push({ id: cid, nom: s.cur.nom || "Évaluation", d: s.cur.d || jourIso(), fin: s.cur.f || jourIso() }); }
      delete s.arch[id]; s.list = s.list.filter(function (z) { return z.id !== id; }); s.cur = { id: id, nom: x.nom || "", d: x.d || "", f: "" }; s.view = ""; delete s.live; sesPut(cls, s); sesFin(); return true; };
    M.sesView = function (cls, list, id) { var s = sesOf(cls); id = id || ""; if ((s.view || "") === id || (id && !s.arch[id])) return; var st = snapAll(list); if (s.view) s.arch[s.view] = st; else s.live = st;
      loadAll(list, (id ? s.arch[id] : s.live) || {}); s.view = id; if (!id) delete s.live; sesPut(cls, s); sesFin(); };
    M.sesNew = function (cls, list, nom) { var s = sesOf(cls); if (s.view) { M.sesView(cls, list, ""); s = sesOf(cls); }
      var st = snapAll(list), nb = Object.keys(st).length, jour = new Date().toISOString().slice(0, 10);
      if (nb) { var id = s.cur.id || "e" + Date.now().toString(36), it0 = { id: id, nom: s.cur.nom || "Évaluation", d: s.cur.d || jour, fin: s.cur.f || jour }; if (s.cur.hn) it0.hn = 1; s.arch[id] = st; s.list.push(it0); relMove(A.app, A.nom, cls, id, it0); }
      loadAll(list, {}); s.cur = { id: sesId0(), nom: nom || "Évaluation", d: jour }; s.view = ""; sesPut(cls, s); sesFin(); return nb; };
    /* 📦 Évaluations déjà enregistrées avant l'arrivée des évaluations multiples (demande de l'enseignant, 28/11/2026 : « les enregistrer sous une évaluation,
       comme ça quand j'ouvre l'application j'ai accès à une nouvelle évaluation ») : une seule fois par classe, jusqu'au ARCH0_FIN (après, une tablette
       restée de côté ne rangerait pas par surprise une évaluation en cours), jamais pour la classe fictive. */
    M.sesAuto = function (cls, list, force) { if (!M.sesOk()) return 0; if (sesRaw(cls) && !force) return 0;
      var s = sesOf(cls); if (!force && (arch0Fini() || /d[ée]mo \(fictive\)/i.test(String(cls)))) { sesPut(cls, s); return 0; }
      var nb = Object.keys(snapAll(list)).length; if (!nb) { sesPut(cls, s); return 0; }
      /* 30/11/2026 (l'enseignant ne voyait plus ses notes dans le carnet ni ses appréciations) : l'évaluation déjà saisie n'est plus rangée en
         laissant une évaluation vide en cours ; elle reste l'évaluation en cours, sous ce nom. « ＋ Nouvelle évaluation » quand il le décide. */
      s.cur = { nom: ARCH0_NOM, d: "" }; sesPut(cls, s); return 0; };
    /* défaire le rangement automatique déjà fait : évaluation en cours « Nouvelle évaluation » toujours vide, précédente = « Évaluation déjà enregistrée » */
    M.sesUndo0 = function (cls, list) { var s = sesOf(cls), p = s.list[s.list.length - 1]; if (s.view || !s.cur || (s.cur.nom && s.cur.nom !== "Nouvelle évaluation") || !p || p.nom !== ARCH0_NOM || !s.arch[p.id]) return false;
      if (Object.keys(snapAll(list)).length) return false; s.list.pop(); loadAll(list, s.arch[p.id] || {}); delete s.arch[p.id]; s.cur = { nom: p.nom || "", d: p.d || "" }; sesPut(cls, s); sesFin(); return true; };
    /* 🗑 supprimer une évaluation (29/11/2026, demande de l'enseignant : « j'ai créé une nouvelle évaluation par erreur et je ne peux pas la supprimer ») :
       une ancienne évaluation affichée est retirée de la liste (retour à celle en cours) ; l'évaluation en cours est effacée et la précédente
       redevient celle en cours ; sans précédente, elle est remise à zéro. Toujours avec confirmation. */
    function ask(t) { return window.epsConfirm ? epsConfirm(t, { titre: "🗑 Supprimer cette évaluation ?" }) : Promise.resolve(confirm(t)); }
    M.sesDel = function (cls, list, done) { var s = sesOf(cls), V = s.view || "";
      if (V) { var x = s.list.filter(function (z) { return z.id === V; })[0]; ask("« " + ((x && x.nom) || "Évaluation") + " » : ses degrés, commentaires et auto-positionnements seront effacés.").then(function (ok) { if (!ok) return; s = sesOf(cls);
        loadAll(list, s.live || {}); delete s.arch[V]; s.list = s.list.filter(function (z) { return z.id !== V; }); s.view = ""; delete s.live; sesPut(cls, s); sesFin(); if (done) done(); }); return; }
      var p = s.list[s.list.length - 1], nm = s.cur.nom || "Évaluation en cours";
      ask("Évaluation en cours « " + nm + " » : ses degrés, commentaires et auto-positionnements seront effacés." + (p ? "\n\n« " + (p.nom || "Évaluation") + " » redeviendra l'évaluation en cours." : "")).then(function (ok) { if (!ok) return; s = sesOf(cls); p = s.list[s.list.length - 1];
      if (p) { loadAll(list, s.arch[p.id] || {}); delete s.arch[p.id]; s.list.pop(); s.cur = { nom: p.nom || "", d: p.d || "" }; } else { loadAll(list, {}); s.cur = { nom: "", d: "" }; }
      s.view = ""; delete s.live; sesPut(cls, s); sesFin(); if (done) done(); }); };
    M.sesAsk = function (clsNom, cb) { var old = document.getElementById("epse-sesd"); if (old) old.remove(); var d = document.createElement("div"); d.id = "epse-sesd"; d.style.cssText = "position:fixed;inset:0;z-index:2147483260;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:14px";
      var j = new Date(), def = "Évaluation du " + String(j.getDate()).padStart(2, "0") + "/" + String(j.getMonth() + 1).padStart(2, "0");
      d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Nouvelle évaluation" style="background:#fff;border-radius:16px;padding:16px 18px;max-width:460px;width:100%;font-family:system-ui,sans-serif;color:#14171C"><h2 style="margin:0 0 8px;font:800 20px system-ui">＋ Nouvelle évaluation · ' + esc(clsNom) + '</h2><p style="margin:0 0 10px;font-size:15px;line-height:1.4">L\'évaluation actuelle est gardée : tu la retrouves dans la liste « Évaluation » et tu peux la rouvrir. La nouvelle part de zéro (degrés, commentaires, auto-positionnements).</p><input type="text" data-n value="' + esc(def) + '" aria-label="Nom de la nouvelle évaluation" style="width:100%;box-sizing:border-box;font:700 17px system-ui;padding:10px;border:2px solid #E6E1D6;border-radius:10px"><div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button type="button" data-ok style="min-height:44px;padding:0 16px;border-radius:10px;border:0;background:' + (A.color || "#14171C") + ';color:#fff;font:800 16px system-ui">✓ Créer</button><button type="button" data-x style="min-height:44px;padding:0 16px;border-radius:10px;border:2px solid #E6E1D6;background:#fff;font:800 16px system-ui">✕ Fermer</button></div></div>';
      document.body.appendChild(d); d.querySelector("[data-x]").onclick = function () { d.remove(); };
      d.querySelector("[data-ok]").onclick = function () { var v = d.querySelector("[data-n]").value.trim(); d.remove(); cb(v); }; };
    function frJ2(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || "")); return m ? m[3] + "/" + m[2] : ""; }
    M.sesBarHtml = function (cls) { if (!M.sesOk()) return ""; var s = sesOf(cls), V = s.view || "", cur = s.cur.nom || "Évaluation en cours";
      return '<label class="epse-mut" style="display:inline-flex;gap:6px;align-items:center;font-weight:700">Évaluation <select data-ases style="min-height:42px;border-radius:10px;border:2px solid #E6E1D6;padding:0 8px;font:700 15px system-ui;max-width:230px"><option value=""' + (V ? "" : " selected") + ">" + esc(cur) + (s.cur.d ? " · " + frJ2(s.cur.d) : "") + " (en cours)</option>" + s.list.slice().reverse().map(function (x) { return '<option value="' + esc(x.id) + '"' + (V === x.id ? " selected" : "") + ">" + esc(x.nom) + (x.d ? " · " + frJ2(x.d) : "") + "</option>"; }).join("") + '</select></label><button type="button" data-asesdt title="Nom, début et fin de l\'évaluation affichée ; reprendre une ancienne évaluation">📅' + (V ? " Dates · ↩ Reprendre" : (s.cur.d ? " " + frJ2(s.cur.d) + (s.cur.f ? " → " + frJ2(s.cur.f) : " → …") : " Dates")) + '</button><button type="button" data-asesnew title="Garder l\'évaluation actuelle et en commencer une autre, à zéro">＋ Nouvelle évaluation</button><button type="button" data-asesdup title="Copier l\'évaluation affichée (degrés, commentaires) pour en faire une nouvelle">⧉ Dupliquer</button>' + hnBtn("data-aseshn", V ? !!(s.list.filter(function (z) { return z.id === V; })[0] || {}).hn : !!s.cur.hn) +
        (V || s.list.length || s.cur.nom ? '<button type="button" data-asesdel title="Supprimer l\'évaluation affichée (créée par erreur…)" aria-label="Supprimer l\'évaluation affichée">🗑</button>' : "") +
        (V ? '<button type="button" data-asescur style="background:#FFF8D6;border-color:#E9CF6A" title="Tu es dans une ancienne évaluation : tu peux la consulter et la corriger">📂 Ancienne évaluation · revenir à celle en cours</button>' : ""); };
    M.sesBarBind = function (root, cls, list) { if (!root || !M.sesOk()) return; try { if (sesRaw(cls) && M.sesUndo0(cls, list)) { toast("✓ Tes notes déjà enregistrées sont de nouveau l'évaluation en cours (« " + ARCH0_NOM + " »)."); return; } } catch (e) { console.warn(e); } if (!sesRaw(cls)) { var nbA = 0; try { nbA = M.sesAuto(cls, list); } catch (e) { console.warn(e); } if (nbA) { toast("Tes évaluations déjà enregistrées sont rangées dans « " + ARCH0_NOM + " » (liste Évaluation). Tu pars sur une nouvelle."); return; } } var box = root.querySelector("[data-asesbox]"); if (box) box.innerHTML = M.sesBarHtml(cls);
      var s = root.querySelector("[data-ases]"); if (s) s.onchange = function () { M.sesView(cls, list, s.value); };
      var dt = root.querySelector("[data-asesdt]"); if (dt) dt.onclick = function () { M.sesDates(cls, list); };
      var n = root.querySelector("[data-asesnew]"); if (n) n.onclick = function () { M.sesAsk(cls, function (nom) { var nb = M.sesNew(cls, list, nom); toast(nb ? "Nouvelle évaluation créée : l'ancienne est gardée (" + nb + " fiches)." : "Nouvelle évaluation créée."); }); };
      var c = root.querySelector("[data-asescur]"); if (c) c.onclick = function () { M.sesView(cls, list, ""); };
      var du = root.querySelector("[data-asesdup]"); if (du) du.onclick = function () { M.sesDup(cls, list); };
      var hb = root.querySelector("[data-aseshn]"); if (hb) hb.onclick = function () { var on = M.sesHn(cls); toast(on ? "🚫 Cette évaluation ne compte plus dans les notes du carnet." : "📒 Cette évaluation compte dans les notes du carnet."); };
      var dl = root.querySelector("[data-asesdel]"); if (dl) dl.onclick = function () { M.sesDel(cls, list, function () { toast("Évaluation supprimée."); }); }; };
    M.bindClassBtns = function (root, cls, list) { var b = root.querySelector("[data-bul]"), p = root.querySelector("[data-pnall]"), ph = root.querySelector("[data-phrall]"); M.sesBarBind(root, cls, list);
      if (ph) ph.onclick = function () { M.phrasesClasse(cls, typeof list === "function" ? list() : list); };
      if (b) b.onclick = function () { if (window.EPSD && EPSD.bulGo) EPSD.bulGo(cls); else if (window.EPSD && EPSD.bulletin) EPSD.bulletin(cls); else toast("Appréciations indisponibles (recharge la page)"); };
      if (p) p.onclick = function () { M.pronoteAll(cls, list); }; };
    M.mode = function () { return Q.mode; };
    M.setMode = function (m) { Q.mode = m === "crit" || m === "groupe" || m === "grille" ? m : "eleve"; try { localStorage.setItem(KMODE, Q.mode); } catch (e) {} };
    M.modesHtml = function () { return '<div class="epse-seg" role="tablist" aria-label="Façon d\'évaluer">' + [["grille", "▦ Grille"], ["eleve", "👤 Élève par élève"], ["crit", "📋 Par critère"], ["groupe", "👥 Par groupe"]].map(function (m) { return '<button type="button" role="tab" aria-selected="' + (Q.mode === m[0]) + '" data-mode="' + m[0] + '"' + (Q.mode === m[0] ? ' class="on"' : "") + ">" + m[1] + "</button>"; }).join("") + "</div>"; };
    M.bindModes = function (root, redraw) { [].forEach.call(root.querySelectorAll("[data-mode]"), function (b) { b.onclick = function () { M.setMode(b.dataset.mode); redraw(); }; }); };
    /* colonne des élèves (mode élève par élève) */
    /* 📊 avancement de la saisie (28/11/2026) : « 18 / 24 élèves évalués », barre, élèves à évaluer en orange, « → Prochain à évaluer » ; S = 0 à évaluer, 1 évalué, 2 absent / dispensé */
    M.progHtml = function (S) { css(); if (!document.getElementById("epse-progst")) { var st = document.createElement("style"); st.id = "epse-progst"; st.textContent = ".epse-prog{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1.5px solid #E6E1D6;padding:8px 10px;margin:0 0 6px;font-size:14px}.epse-prog b{display:block}.epse-prog .bar{display:block;height:8px;background:#EEE9DF;border-radius:2px;margin:6px 0;overflow:hidden}.epse-prog .bar i{display:block;height:100%;background:#2E7D32}.epse-prog button{width:100%;min-height:38px;border:1.5px solid #B45F06;background:#FFF4E0;color:#7A3F00;font:800 14px system-ui,sans-serif;border-radius:4px;cursor:pointer}.epse-li:not(.ok):not(.st) small{color:#B45F06;font-weight:800}"; document.head.appendChild(st); }
      var n = S.length, ok = S.filter(function (x) { return x === 1; }).length, x2 = S.filter(function (x) { return x === 2; }).length, rest = n - ok - x2;
      return n ? '<div class="epse-prog" data-eps-compact><b>' + ok + " / " + (n - x2) + " élève" + (n - x2 > 1 ? "s" : "") + " évalué" + (n - x2 > 1 ? "s" : "") + (x2 ? ' <small style="font-weight:600;color:#6A6F78">· ' + x2 + " absent(s) ou dispensé(s)</small>" : "") + '</b><span class="bar"><i style="width:' + (n - x2 ? Math.round(ok / (n - x2) * 100) : 100) + '%"></i></span>' + (rest ? '<button type="button" data-nextev>→ Prochain à évaluer (' + rest + ")</button>" : '<span style="color:#2E7D32;font-weight:800">✓ Tout le monde est évalué</span>') + "</div>" : ""; };
    if (!window.__epseNext) { window.__epseNext = 1; document.addEventListener("click", function (e) { var b = e.target && e.target.closest && e.target.closest("[data-nextev]"); if (!b) return; var col = b.closest(".epse-col"); if (!col) return;
      var L = [].slice.call(col.querySelectorAll(".epse-li")), cur = L.findIndex(function (x) { return x.classList.contains("on"); }), todo = function (x) { return !x.classList.contains("ok") && !x.classList.contains("st"); };
      var nx = L.slice(cur + 1).filter(todo)[0] || L.filter(todo)[0]; if (nx) nx.click(); }); }
    M.colHtml = function (c, cur, GR) { var L = c.eleves; var item = function (i) { var E = L[i], n = A.note ? A.note(E) : null, st = A.absent ? A.absent(E) : "";
        return '<button type="button" class="epse-li' + (i === cur ? " on" : "") + (st ? " st" : n != null ? " ok" : "") + '" data-el="' + i + '"' + (i === cur ? ' aria-current="true"' : "") + "><i></i><span>" + esc(qName(E)) + "<small>" + (st ? esc(st) : n != null ? fr(n) + " / 20" : "à évaluer") + "</small></span>" + M.apChip(E) + "</button>"; };
      return '<div class="epse-col" role="navigation" aria-label="Élèves de la classe">' + M.progHtml(L.map(function (E) { return A.absent && A.absent(E) ? 2 : (A.note && A.note(E) != null ? 1 : 0); })) + (GR ? GR.map(function (g) { return "<h3>" + esc(g.nom) + "</h3>" + g.ids.map(item).join(""); }).join("") : L.map(function (E, i) { return item(i); }).join("")) + "</div>"; };
    /* pose la fiche de l'appli (el) à droite de la colonne, la barre des modes au-dessus ; pick(i) ouvre l'élève i */
    M.layout = function (el, c, cur, o) { css(); o = o || {}; if (!el) return; var box = el.querySelector(":scope > .epse-two"), fiche;
      var oc = el.querySelector(".epse-col"), y = oc ? oc.scrollTop : (el._colY || 0), x = oc ? oc.scrollLeft : (el._colX || 0); /* la fiche de l'appli peut avoir tout redessiné : position de la colonne gardée sur l'élément */
      if (box) { fiche = box.querySelector(".epse-fiche"); } else { fiche = document.createElement("div"); fiche.className = "epse-fiche"; while (el.firstChild) fiche.appendChild(el.firstChild); }
      el.classList.add("epse-host"); el.style.setProperty("--app", A.color);
      var top = document.createElement("div"); top.className = "epse-sub epse-modes"; top.innerHTML = M.modesHtml() + '<span style="flex:1"></span>' + (o.right || "") + M.classBtnsHtml();
      var two = document.createElement("div"); two.className = "epse-two"; two.innerHTML = M.colHtml(c, cur, o.groups || null); two.appendChild(fiche);
      el.innerHTML = ""; if (!o.noModes) el.appendChild(top); el.appendChild(two);
      var nc = el.querySelector(".epse-col"); nc.scrollTop = y; nc.scrollLeft = x; nc.addEventListener("scroll", function () { el._colY = nc.scrollTop; el._colX = nc.scrollLeft; }); var cu = nc.querySelector(".epse-li.on"); if (cu && (cu.offsetTop < nc.scrollTop || cu.offsetTop + cu.offsetHeight > nc.scrollTop + nc.clientHeight)) nc.scrollTop = Math.max(0, cu.offsetTop - 60);
      [].forEach.call(nc.querySelectorAll("[data-el]"), function (b) { b.onclick = function (ev) { if (ev.target.closest && ev.target.closest("[data-eps-ap]")) return; if (o.pick) o.pick(+b.dataset.el); }; });
      M.bindModes(el, o.onMode || function () {}); M.bindClassBtns(el, c.nom, c.eleves); };
    function qGroups(c, given) { if (given) return given; var G = null; try { if (A.groups) G = A.groups(c.nom); } catch (e) {}
      if (Array.isArray(G) && G.length) return G.map(function (g) { return { nom: g.nom, ids: (g.eleves || []).map(function (E) { return c.eleves.indexOf(E); }).filter(function (i) { return i >= 0; }) }; }).filter(function (g) { return g.ids.length; });
      var J = null; try { J = window.epsGroupesJour && window.epsGroupesJour(c.nom); } catch (e) {} if (!Array.isArray(J) || !J.length) return [];
      var pris = {}; return J.map(function (g, i) { var ids = []; (Array.isArray(g) ? g : []).forEach(function (n) { var k = nkey(n); c.eleves.forEach(function (E, j) { if (!pris[j] && nkey(qName(E)) === k) { pris[j] = 1; ids.push(j); } }); }); return { nom: "Groupe " + (i + 1), ids: ids }; }).filter(function (g) { return g.ids.length; }); }
    /* saisie rapide (par critère / par groupe) : un appui pose le degré, un second l'enlève */
    /* ▦ Grille (refonte du 07/12/2026, maquette validée) : un élève par ligne, un critère par colonne, cases D1 à D4 en couleur, note /20 ;
       une case touchée ouvre à droite le degré (D1 à D4), Bas · Milieu · Haut, le descripteur et la remarque ; « Précédent · Élève suivant ». */
    Q.g = Q.g || { e: 0, k: "", afl: "" };
    M.gridHtml = function (c) { css(); var G = A.grid(), CR = G.criteres; if (!CR.length) return '<div class="epse-card"><p>La grille n\'a pas encore de critère.</p></div>';
      var AF = []; CR.forEach(function (x) { var a = String(x.afl || "").replace(/[^A-Z0-9]/gi, "").toUpperCase().replace(/^AFLP?/, "AFL"); if (a && AF.indexOf(a) < 0) AF.push(a); });
      var aflOf = function (x) { return String(x.afl || "").replace(/[^A-Z0-9]/gi, "").toUpperCase().replace(/^AFLP?/, "AFL"); }, CV = CR.filter(function (x) { return !Q.g.afl || aflOf(x) === Q.g.afl; });
      if (!(Q.g.e >= 0 && c.eleves[Q.g.e])) Q.g.e = 0; var cr = CR.filter(function (x) { return x.id === Q.g.k; })[0] || CV[0] || CR[0]; Q.g.k = cr.id; var E = c.eleves[Q.g.e], p = A.prof(cr, E), st = A.absent ? A.absent(E) : "";
      var posL = function (v) { return v == null ? "" : v < 0.34 ? "bas" : v < 0.67 ? "milieu" : "haut"; };
      var h = '<div class="epse-gw"><div class="epse-gl"><div class="epse-gf"><span class="epse-seg">' + [""].concat(AF).map(function (a) { return '<button type="button" data-gafl="' + a + '"' + (Q.g.afl === a ? ' class="on"' : "") + ">" + (a || "Tout") + "</button>"; }).join("") + '</span><span style="flex:1"></span>' + [0, 1, 2, 3].map(function (d) { return '<span class="epse-glg"><i style="background:' + DCOL[d] + '"></i>D' + (d + 1) + " " + ["non atteint", "partiel", "atteint", "dépassé"][d] + "</span>"; }).join("") + "</div>" +
        '<div class="epse-gt-w"><table class="epse-gt" data-eps-nosort><tr><th class="l">Élève</th>' + CV.map(function (x) { return '<th title="' + esc(x.nom) + '"><small>' + esc(x.afl || "") + "</small><span class=\"epse-gth\">" + esc(x.nom) + "</span></th>"; }).join("") + "<th>Note /20</th></tr>" +
        c.eleves.map(function (Ei, i) { var n = A.name(Ei), s0 = A.absent ? A.absent(Ei) : "", no = A.note ? A.note(Ei) : null;
          return '<tr class="' + (i === Q.g.e ? "on" : "") + (s0 ? " st" : "") + '"><td class="l"><span>' + (i + 1) + "</span>" + esc((n.nom || "") + " " + (n.prenom || "")) + "</td>" + CV.map(function (x) { var q = A.prof(x, Ei); return '<td class="gd' + (q && q.d != null ? " d" + (q.d + 1) : "") + (i === Q.g.e && x.id === cr.id ? " sel" : "") + '" data-gc="' + i + "|" + esc(x.id) + '">' + (s0 ? esc(s0) : q && q.d != null ? "D" + (q.d + 1) : "—") + "</td>"; }).join("") + '<td class="gn">' + (s0 || (no == null ? "–" : fr(no))) + "</td></tr>"; }).join("") + "</table></div></div>";
      var nm = A.name(E);
      h += '<div class="epse-gr"><div class="epse-gh"><small>' + esc(cr.afl || "") + " · " + esc(cr.nom) + "</small><b>" + esc((nm.nom || "") + " " + (nm.prenom || "")) + "</b><span>Élève " + (Q.g.e + 1) + " sur " + c.eleves.length + (st ? " · " + esc(st) : "") + "</span></div>" +
        '<div class="epse-gs">Degré</div><div class="epse-gdeg">' + [0, 1, 2, 3].map(function (d) { return '<button type="button" data-gdg="' + d + '" class="d' + (d + 1) + (p && p.d === d ? " on" : "") + '"' + (st || !A.setDeg ? " disabled" : "") + "><b>D" + (d + 1) + "</b>" + ["Non atteint", "Partiel", "Atteint", "Dépassé"][d] + "</button>"; }).join("") + "</div>" +
        (A.setPos && p && p.d != null ? '<div class="epse-gpos">' + [["bas", 0.15], ["milieu", 0.5], ["haut", 0.85]].map(function (x) { return '<button type="button" data-gps="' + x[1] + '"' + (posL(p.pos) === x[0] ? ' class="on"' : "") + ">" + x[0].charAt(0).toUpperCase() + x[0].slice(1) + "</button>"; }).join("") + "</div>" : "") +
        (p && p.d != null && (cr.desc || (G.degres || [])[p.d]) ? '<div class="epse-gdesc" style="border-color:' + DCOL[p.d] + '"><b>D' + (p.d + 1) + " · " + ["Non atteint", "Partiel", "Atteint", "Dépassé"][p.d] + "</b><p>" + esc(((cr.desc || [])[p.d]) || (G.degres || [])[p.d] || "") + "</p></div>" : "") +
        (A.comment && A.setComment ? '<div class="epse-gs">Remarque</div><textarea class="epse-grm" data-grm rows="3" placeholder="Ajouter une remarque…">' + esc(A.comment(E) || "") + "</textarea>" : "") +
        '<div class="epse-gft"><span>Enregistré automatiquement</span><span style="flex:1"></span><button type="button" data-gnav="-1"' + (Q.g.e ? "" : " disabled") + '>Précédent</button><button type="button" class="p" data-gnav="1"' + (Q.g.e < c.eleves.length - 1 ? "" : " disabled") + ">Élève suivant</button></div></div></div>";
      return h; };
    M.bindGrid = function (R, c, redraw) { var keep = function (f) { var y = window.scrollY; f(); redraw(); window.scrollTo(0, y); }, cr = function () { return A.grid().criteres.filter(function (x) { return x.id === Q.g.k; })[0]; };
      [].forEach.call(R.querySelectorAll("[data-gafl]"), function (b) { b.onclick = function () { keep(function () { Q.g.afl = b.dataset.gafl; Q.g.k = ""; }); }; });
      [].forEach.call(R.querySelectorAll("[data-gc]"), function (b) { b.onclick = function () { var a = b.dataset.gc.split("|"); keep(function () { Q.g.e = +a[0]; Q.g.k = a.slice(1).join("|"); }); }; });
      [].forEach.call(R.querySelectorAll("[data-gdg]"), function (b) { b.onclick = function () { var E = c.eleves[Q.g.e], k = cr(), d = +b.dataset.gdg; if (!E || !k || !A.setDeg) return; keep(function () { var p = A.prof(k, E); A.setDeg(k, E, p && p.d === d ? null : d); if (A.setPos && !(p && p.d === d)) try { A.setPos(k, E, 0.5); } catch (e) {} }); }; });
      [].forEach.call(R.querySelectorAll("[data-gps]"), function (b) { b.onclick = function () { var E = c.eleves[Q.g.e], k = cr(); if (!E || !k) return; keep(function () { A.setPos(k, E, +b.dataset.gps); }); }; });
      [].forEach.call(R.querySelectorAll("[data-gnav]"), function (b) { b.onclick = function () { keep(function () { Q.g.e = Math.max(0, Math.min(c.eleves.length - 1, Q.g.e + +b.dataset.gnav)); }); }; });
      var tm = R.querySelector("[data-grm]"); if (tm) { var E0 = c.eleves[Q.g.e]; tm.oninput = function () { clearTimeout(tm._t); tm._t = setTimeout(function () { try { A.setComment(E0, tm.value); } catch (e) {} }, 500); }; tm.onblur = function () { try { A.setComment(E0, tm.value); } catch (e) {} }; } };
    M.quickHtml = function (c, o) { css(); o = o || {}; if (Q.mode === "grille") return M.gridHtml(c); var G = A.grid(), CR = G.criteres, cr = CR.filter(function (x) { return x.id === Q.crit; })[0] || CR[0]; if (!cr) return '<div class="epse-card"><p>La grille n\'a pas encore de critère.</p></div>'; Q.crit = cr.id;
      var GS = Q.mode === "groupe" ? qGroups(c, o.groups) : null, ids = c.eleves.map(function (E, i) { return i; }), h = "";
      if (GS) { if (!GS.length) return '<div class="epse-card"><h2>Pas encore de groupes</h2><p class="epse-mut">' + esc(o.noGroups || "Forme les groupes du jour dans 📡 Leçon en cours (onglet Séquence) : ils apparaîtront ici.") + "</p></div>";
        var g = GS[Q.grp] || GS[0]; Q.grp = GS.indexOf(g); ids = g.ids;
        h += '<div class="epse-card"><div class="epse-chips">' + GS.map(function (x, i) { return '<button type="button" class="epse-chip' + (i === Q.grp ? " ok" : "") + '" data-gr="' + i + '">' + esc(x.nom) + "<small>" + x.ids.length + " élève" + (x.ids.length > 1 ? "s" : "") + "</small></button>"; }).join("") + "</div></div>"; }
      h += '<div class="epse-card"><div class="epse-chips">' + CR.map(function (x) { return '<button type="button" class="epse-chip' + (x.id === cr.id ? " ok" : "") + '" data-cr="' + esc(x.id) + '">' + esc(x.nom) + "<small>" + esc(x.afl || "") + " · " + fr(x.max != null && isFinite(+x.max) ? +x.max : qMax(x, c.eleves[0])) + " pts</small></button>"; }).join("") + "</div>" +
        '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:800;color:var(--app);padding:10px 0">Voir les 4 degrés de ce critère</summary><div class="epse-degs" style="margin-top:8px">' + [0, 1, 2, 3].map(function (d) { return '<div class="epse-deg on" style="--dc:' + DCOL[d] + ";--dt:" + DTINT[d] + ';cursor:default"><b>D' + (d + 1) + " · " + esc((G.degres || [])[d] || "") + "</b>" + esc((cr.desc || [])[d] || "") + "</div>"; }).join("") + "</div></details></div>";
      var btns = function (attr, cur, apd, dis) { return [0, 1, 2, 3].map(function (d) { return '<button type="button" class="epse-q' + (cur === d ? " on" : "") + '" style="--dc:' + DCOL[d] + '" ' + attr + ' data-qd="' + d + '"' + (dis ? " disabled" : "") + ' aria-pressed="' + (cur === d) + '" aria-label="Degré ' + (d + 1) + '">D' + (d + 1) + (apd === d ? '<u title="Auto-positionnement de l\'élève">🙋</u>' : "") + "</button>"; }).join(""); };
      h += '<div class="epse-card">' + (GS ? '<div class="epse-ql" style="background:#FBFAF7;border-radius:12px;padding:8px 10px;margin:0 0 6px"><b>Même degré pour tout le groupe</b>' + btns("data-gall", -1, -1, false) + "<span></span></div>" : "") +
        ids.map(function (i) { var E = c.eleves[i], st = A.absent ? A.absent(E) : "", p = A.prof(cr, E), ap = A.getAp(E), a = ap && ap.ev && ap.ev[cr.id], ab = qAbsJ(E, c.nom);
          return '<div class="epse-ql' + (st ? " off" : "") + '"><b>' + esc(qName(E)) + (st ? ' <small class="epse-mut">(' + esc(st) + ")</small>" : ab ? ' <small class="epse-mut">(absent aujourd\'hui)</small>' : "") + "</b>" + btns('data-qe="' + i + '"', p && p.d != null ? p.d : -1, a && a.d != null ? a.d : -1, !!st || !A.setDeg) + "<span>" + (p && p.pts != null ? fr(p.pts) : p ? "D" + (p.d + 1) : "—") + " / " + fr(qMax(cr, E)) + "</span></div>"; }).join("") + "</div>";
      return h; };
    M.bindQuick = function (R, c, redraw, o) { o = o || {}; if (Q.mode === "grille") { M.bindGrid(R, c, redraw); return; } var keep = function (f) { var y = window.scrollY; f(); redraw(); window.scrollTo(0, y); };
      [].forEach.call(R.querySelectorAll("[data-cr]"), function (b) { b.onclick = function () { keep(function () { Q.crit = b.dataset.cr; }); }; });
      [].forEach.call(R.querySelectorAll("[data-gr]"), function (b) { b.onclick = function () { keep(function () { Q.grp = +b.dataset.gr; }); }; });
      var cr = function () { return A.grid().criteres.filter(function (x) { return x.id === Q.crit; })[0]; };
      [].forEach.call(R.querySelectorAll("[data-qe]"), function (b) { b.onclick = function () { var E = c.eleves[+b.dataset.qe], d = +b.dataset.qd, k = cr(); if (!E || !k || !A.setDeg) return; keep(function () { var p = A.prof(k, E); A.setDeg(k, E, p && p.d === d ? null : d); }); }; });
      /* même degré pour tout le groupe : ni les absents du jour, ni les élèves notés ABS / DISP */
      [].forEach.call(R.querySelectorAll("[data-gall]"), function (b) { b.onclick = function () { var GS = qGroups(c, o.groups), g = GS[Q.grp], d = +b.dataset.qd, k = cr(); if (!g || !k || !A.setDeg) return; keep(function () { g.ids.forEach(function (i) { var E = c.eleves[i]; if ((A.absent && A.absent(E)) || qAbsJ(E, c.nom)) return; var p = A.prof(k, E); if (!p || p.d !== d) A.setDeg(k, E, d); }); }); }; });
    };
    /* écran complet « par critère / par groupe » dans un élément (applis à écran propre : Volley, Badminton, Relais) */
    M.quickInto = function (el, c, o) { o = o || {}; el.classList.add("epse-host"); el.style.setProperty("--app", A.color);
      el.innerHTML = '<div class="epse-sub epse-modes">' + M.modesHtml() + '<span style="flex:1"></span>' + (o.right || "") + M.classBtnsHtml() + "</div>" + M.quickHtml(c, o);
      M.bindModes(el, o.onMode || function () {}); M.bindClassBtns(el, c.nom, c.eleves); M.bindQuick(el, c, o.redraw || function () {}, o); };
    M.ouvert = ouvert; M.relever = relever; M.lien = lien; M.ecart = ecart;
    /* 📲 auto-positionnement sans QR (apOpen) : boîte de dépôt réglée ?, date limite, ouverture pour 14 jours */
    M.envoiOk = function () { return !!envoi(); }; M.jusqua = function () { return S().apJusqua || ""; };
    M.ouvrir = function () { var s = S(), o = { apOuvert: true }; if (!s.apJusqua || s.apJusqua < today()) o.apJusqua = plusJours(14); A.setSettings(o); try { A.changed(); } catch (e) {} };
    /* instances connues des fiches de leçon (eps-lecons.js : critères des grilles, remédiation) */
    function isT_() { try { return typeof A.isTeacher === "function" && !!A.isTeacher(); } catch (e) { return false; } } /* adaptateurs réduits (Volley, Danse) : pas de relevé automatique ici */
    (window.EPSE_INST = window.EPSE_INST || []).push({ A: A, M: M });
    /* 🧪 classe fictive (simulation, leçon simulée) : auto-positionnement de démonstration pour que la note proposée,
       le positionnement par AFL et l'onglet Protocole aient des données (jamais sur une vraie classe) */
    var demoFill = function () { try { if (!(window.EPSD && EPSD.demo && EPSD.demo.on())) return; var DN = EPSD.demo.nom, G = A.grid().criteres || [];
      (A.classes() || []).filter(function (c) { return nk(c.nom) === nk(DN); }).forEach(function (c) { (c.eleves || []).forEach(function (E, i) { if (A.getAp(E)) return; var ev = {};
        G.forEach(function (cr, j) { ev[cr.id] = { d: Math.max(0, Math.min(3, ((i * 3 + j * 2) % 4 + (i % 3 === 0 ? 1 : 0)) % 4)), pos: ((i + j) % 4) / 4 + .1 }; });
        A.setAp(E, { ev: ev, r: "J'ai progressé dans la situation 1.", m: "Je veux être plus régulier.", t: Date.now(), via: "demo" }); }); }); } catch (e) {} };
    demoFill(); setTimeout(demoFill, 1500);
    return M;
  }

  /* =====================================================================
     Évaluation complète gérée ici (appli sans évaluation par degrés)
     o = { app, nom, ca, color, icon, pfx, code, url, grid (grille par défaut), extras(c, eleve), unlock, isTeacher }
     Données : localStorage « eps.eval.<app>.v1 » = {items:{cfg:{grid, apOuvert, apJusqua, envoiUrl, envoiCle, u}, s<id>:{c, n, p, ev, ap, comm, st, u}}, pend, since}
     Classes et élèves : listes communes (eps-lists.js) attribuées à cette activité.
     ===================================================================== */
  function store(o) {
    var KEY = "eps.eval." + o.app + ".v1", PRE = "ev." + o.app + "|";
    function ld() { var v = jget(KEY, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0 }; v.pend = v.pend || {}; return v; }
    function put(id, obj) { var v = ld(); obj.u = Date.now(); v.items[id] = obj; v.pend[id] = obj.u; jset(KEY, v); try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} }
    function cfg() { var c = ld().items.cfg || {}; if (!c.grid) c.grid = JSON.parse(JSON.stringify(o.grid)); return c; }
    function setCfg(x) { var c = cfg(); Object.keys(x).forEach(function (k) { c[k] = x[k]; }); put("cfg", c); }
    function sid(cl, n) { return "s" + h32(nk(cl) + "|" + nkey((n.prenom || "") + " " + (n.nom || ""))); }
    /* 🗂 Plusieurs évaluations par classe (demande de l'enseignant, 28/11/2026 : « enregistrer une évaluation lundi, en refaire une jeudi en repartant de
       zéro », comme on crée une leçon). L'évaluation EN COURS reste rangée comme avant (id = sid : tout ce qui lit le magasin, bulletin, référentiel,
       groupes, voit donc toujours la dernière). « ＋ Nouvelle évaluation » range l'actuelle dans des copies « sid~<id> » (champs c0, n0, p0, ev0, ap0,
       comm0, st0 : noms différents exprès, pour qu'aucun lecteur du magasin ne les compte deux fois) puis remet les fiches à zéro.
       Liste par classe : élément « ses|<classe> » {k:"ses", c0, cur:{nom, d}, list:[{id, nom, d}]}. UI.ses = "" (en cours) ou l'id d'une ancienne,
       que l'on peut rouvrir et corriger. */
    function sesId(cl) { return "ses|" + h32(nk(cl)); }
    function sesGet(cl) { var s = ld().items[sesId(cl)]; return s && s.k === "ses" ? s : { k: "ses", c0: cl, cur: { nom: "", d: "" }, list: [] }; }
    function sesVu(cl) { return UI && UI.ses && sesGet(cl).list.some(function (x) { return x.id === UI.ses; }) ? UI.ses : ""; }
    function recA(cl, n, S) { var a = ld().items[sid(cl, n) + "~" + S]; return a ? { c: cl, n: n.nom, p: n.prenom || "", ev: a.ev0 || {}, ap: a.ap0 || null, comm: a.comm0 || "", st: a.st0 || "" } : { c: cl, n: n.nom, p: n.prenom || "", ev: {}, ap: null, comm: "", st: "" }; }
    function rec(cl, n) { var S = sesVu(cl); if (S) return recA(cl, n, S); var id = sid(cl, n), r = ld().items[id]; return r || { c: cl, n: n.nom, p: n.prenom || "", ev: {}, ap: null, comm: "", st: "" }; }
    function save(cl, n, r) { var S = sesVu(cl); if (S) { put(sid(cl, n) + "~" + S, { arch: S, c0: cl, n0: n.nom, p0: n.prenom || "", ev0: r.ev || {}, ap0: r.ap || null, comm0: r.comm || "", st0: r.st || "" }); return; }
      r.c = cl; r.n = n.nom; r.p = n.prenom || ""; put(sid(cl, n), r); }
    function sesAuto0(c, force) { var I = ld().items; if (I[sesId(c.nom)] && !force) return 0; var S = sesGet(c.nom);
      if (!force && (arch0Fini() || /d[ée]mo \(fictive\)/i.test(String(c.nom)))) { put(sesId(c.nom), S); return 0; }
      S.cur = { nom: ARCH0_NOM, d: "" }; S.c0 = c.nom; put(sesId(c.nom), S); return 0; }   /* 30/11/2026 : reste l'évaluation en cours (voir M.sesAuto) */
    function sesUndo0(c) { var S = sesGet(c.nom), pr = S.list[S.list.length - 1], I = ld().items; if (sesVu(c.nom) || !S.cur || (S.cur.nom && S.cur.nom !== "Nouvelle évaluation") || !pr || pr.nom !== ARCH0_NOM) return false;
      var plein = c.eleves.some(function (e) { var r = I[sid(c.nom, e)]; return r && ((r.ev && Object.keys(r.ev).length) || r.ap || r.comm || r.st); }); if (plein) return false;
      var nb = 0; c.eleves.forEach(function (e) { var id = sid(c.nom, e), a = I[id + "~" + pr.id]; if (a && !a.del) { nb++; put(id, { c: c.nom, n: e.nom, p: e.prenom || "", ev: a.ev0 || {}, ap: a.ap0 || null, comm: a.comm0 || "", st: a.st0 || "" }); put(id + "~" + pr.id, { arch: pr.id, del: 1 }); } });
      if (!nb) return false; S.list.pop(); S.cur = { nom: pr.nom || "", d: pr.d || "" }; put(sesId(c.nom), S); UI.ses = ""; return true; }
    function sesNouvelle(c, nom) { var S = sesGet(c.nom), id = (S.cur && S.cur.id) || "e" + Date.now().toString(36), I = ld().items, jour = new Date().toISOString().slice(0, 10), nb = 0;
      c.eleves.forEach(function (e) { var r = I[sid(c.nom, e)]; if (!r) return; var plein = (r.ev && Object.keys(r.ev).length) || r.ap || r.comm || r.st; if (!plein) return; nb++;
        put(sid(c.nom, e) + "~" + id, { arch: id, c0: c.nom, n0: e.nom, p0: e.prenom || "", ev0: r.ev || {}, ap0: r.ap || null, comm0: r.comm || "", st0: r.st || "" });
        put(sid(c.nom, e), { c: c.nom, n: e.nom, p: e.prenom || "", ev: {}, ap: null, comm: "", st: "" }); });
      if (nb) { var it0 = { id: id, nom: (S.cur && S.cur.nom) || "Évaluation", d: (S.cur && S.cur.d) || jour, fin: (S.cur && S.cur.f) || jour }; if (S.cur && S.cur.hn) it0.hn = 1; S.list.push(it0); relMove(o.app, o.nom, c.nom, id, it0); }
      S.cur = { id: sesId0(), nom: nom || "Évaluation", d: jour }; S.c0 = c.nom; put(sesId(c.nom), S); UI.ses = ""; return nb; }
    /* ↩ reprendre une ancienne évaluation (01/12/2026) : ses copies redeviennent les fiches en cours, l'évaluation en cours part dans la liste */
    function sesReprendre(c, V) { var S = sesGet(c.nom), I = ld().items, x = S.list.filter(function (z) { return z.id === V; })[0]; if (!x) return; var cid = (S.cur && S.cur.id) || sesId0(), nb = 0, jour = jourIso();
      c.eleves.forEach(function (e) { var id = sid(c.nom, e), r = I[id], a = I[id + "~" + V], plein = r && ((r.ev && Object.keys(r.ev).length) || r.ap || r.comm || r.st);
        if (plein) { nb++; put(id + "~" + cid, { arch: cid, c0: c.nom, n0: e.nom, p0: e.prenom || "", ev0: r.ev || {}, ap0: r.ap || null, comm0: r.comm || "", st0: r.st || "" }); }
        put(id, a && !a.del ? { c: c.nom, n: e.nom, p: e.prenom || "", ev: a.ev0 || {}, ap: a.ap0 || null, comm: a.comm0 || "", st: a.st0 || "" } : { c: c.nom, n: e.nom, p: e.prenom || "", ev: {}, ap: null, comm: "", st: "" });
        if (a) put(id + "~" + V, { arch: V, del: 1 }); });
      S.list = S.list.filter(function (z) { return z.id !== V; }); if (nb) S.list.push({ id: cid, nom: (S.cur && S.cur.nom) || "Évaluation", d: (S.cur && S.cur.d) || jour, fin: (S.cur && S.cur.f) || jour });
      S.cur = { id: V, nom: x.nom || "", d: x.d || "", f: "" }; put(sesId(c.nom), S); UI.ses = ""; }
    function sesDates(c) { var S = sesGet(c.nom), V = sesVu(c.nom), x = V ? S.list.filter(function (z) { return z.id === V; })[0] : null, cur = x ? { nom: x.nom, d: x.d, f: x.fin } : { nom: S.cur && S.cur.nom, d: S.cur && S.cur.d, f: S.cur && S.cur.f };
      sesEdit(c.nom, cur, !!V, function (v) { var S2 = sesGet(c.nom); if (V) S2.list.forEach(function (z) { if (z.id === V) { z.nom = v.nom || z.nom; z.d = v.d; z.fin = v.f; } }); else { S2.cur = S2.cur || {}; S2.cur.nom = v.nom || S2.cur.nom; S2.cur.d = v.d; S2.cur.f = v.f; }
          put(sesId(c.nom), S2); var it = V ? S2.list.filter(function (z) { return z.id === V; })[0] : { nom: S2.cur.nom, d: S2.cur.d, fin: S2.cur.f }; if (V || S2.cur.id) relMove(o.app, o.nom, c.nom, V || S2.cur.id, it); render(); toast("📅 Dates de l'évaluation enregistrées."); },
        function () { sesReprendre(c, V); render(); toast("↩ « " + ((x && x.nom) || "Évaluation") + " » est de nouveau l'évaluation en cours."); }); }
    function frJ(d) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || "")); return m ? m[3] + "/" + m[2] : ""; }
    function sesHtml(c) { var S = sesGet(c.nom), V = sesVu(c.nom), cur = (S.cur && S.cur.nom) || "Évaluation en cours";
      return '<label class="epse-mut">Évaluation <select data-ses>' + '<option value=""' + (V ? "" : " selected") + ">" + esc(cur) + (S.cur && S.cur.d ? " · " + frJ(S.cur.d) : "") + " (en cours)</option>" + S.list.slice().reverse().map(function (x) { return '<option value="' + esc(x.id) + '"' + (V === x.id ? " selected" : "") + ">" + esc(x.nom) + (x.d ? " · " + frJ(x.d) : "") + "</option>"; }).join("") + '</select></label><button type="button" data-sesdt title="Nom, début et fin de l\'évaluation affichée ; reprendre une ancienne évaluation">📅' + (V ? " Dates · ↩ Reprendre" : (S.cur && S.cur.d ? " " + frJ(S.cur.d) + (S.cur.f ? " → " + frJ(S.cur.f) : " → …") : " Dates")) + '</button><button type="button" data-sesnew title="Garder l\'évaluation actuelle et en commencer une autre, à zéro">＋ Nouvelle évaluation</button><button type="button" data-sesdup title="Copier l\'évaluation affichée (degrés, commentaires) pour en faire une nouvelle">⧉ Dupliquer</button>' + hnBtn("data-seshn", V ? !!(S.list.filter(function (z) { return z.id === V; })[0] || {}).hn : !!(S.cur && S.cur.hn)) +
        (V || S.list.length || (S.cur && S.cur.nom) ? '<button type="button" data-sesdel title="Supprimer l\'évaluation affichée (créée par erreur…)" aria-label="Supprimer l\'évaluation affichée">🗑</button>' : ""); }
    /* 🗑 supprimer une évaluation (29/11/2026, demande de l'enseignant : « j'ai créé une nouvelle évaluation par erreur et je ne peux pas la supprimer ») :
       ancienne évaluation affichée → retirée de la liste ; évaluation en cours → effacée, la précédente redevient celle en cours (sans précédente :
       remise à zéro). Même règle que M.sesDel (évaluations des applis à écran propre). Toujours avec confirmation. */
    function sesAskDel(t) { return window.epsConfirm ? epsConfirm(t, { titre: "🗑 Supprimer cette évaluation ?" }) : Promise.resolve(confirm(t)); }
    function sesSuppr(c, done) { var S = sesGet(c.nom), V = sesVu(c.nom), I = ld().items, vide = function (e) { return { c: c.nom, n: e.nom, p: e.prenom || "", ev: {}, ap: null, comm: "", st: "" }; };
      if (V) { var x = S.list.filter(function (z) { return z.id === V; })[0]; sesAskDel("« " + ((x && x.nom) || "Évaluation") + " » : ses degrés, commentaires et auto-positionnements seront effacés.").then(function (ok) { if (!ok) return; S = sesGet(c.nom); I = ld().items;
        c.eleves.forEach(function (e) { if (I[sid(c.nom, e) + "~" + V]) put(sid(c.nom, e) + "~" + V, { arch: V, del: 1 }); });
        S.list = S.list.filter(function (z) { return z.id !== V; }); put(sesId(c.nom), S); UI.ses = ""; done(); }); return; }
      var pr = S.list[S.list.length - 1], nm = (S.cur && S.cur.nom) || "Évaluation en cours";
      sesAskDel("Évaluation en cours « " + nm + " » : ses degrés, commentaires et auto-positionnements seront effacés." + (pr ? "\n\n« " + (pr.nom || "Évaluation") + " » redeviendra l'évaluation en cours." : "")).then(function (ok) { if (!ok) return; S = sesGet(c.nom); I = ld().items; pr = S.list[S.list.length - 1];
      c.eleves.forEach(function (e) { var id = sid(c.nom, e), a = pr ? I[id + "~" + pr.id] : null;
        if (a && !a.del) { put(id, { c: c.nom, n: e.nom, p: e.prenom || "", ev: a.ev0 || {}, ap: a.ap0 || null, comm: a.comm0 || "", st: a.st0 || "" }); put(id + "~" + pr.id, { arch: pr.id, del: 1 }); }
        else if (I[id]) put(id, vide(e)); });
      if (pr) { S.list.pop(); S.cur = { nom: pr.nom || "", d: pr.d || "" }; } else S.cur = { nom: "", d: "" };
      put(sesId(c.nom), S); UI.ses = ""; done(); }); }
    /* ⧉ dupliquer l'évaluation affichée · 📒 la compter ou non dans les notes (01/12/2026, voir dupAsk) */
    function sesDup(c) { var S = sesGet(c.nom), V = sesVu(c.nom), x = V ? S.list.filter(function (z) { return z.id === V; })[0] : S.cur, I = ld().items, src = {};
      c.eleves.forEach(function (e) { var r = V ? recA(c.nom, e, V) : I[sid(c.nom, e)]; if (r && ((r.ev && Object.keys(r.ev).length) || r.ap || r.comm || r.st)) src[sid(c.nom, e)] = { e: e, r: JSON.parse(JSON.stringify(r)) }; });
      dupAsk((x && x.nom) || "Évaluation en cours", o.color, function (nom, compte) { UI.ses = ""; sesNouvelle(c, nom);
        Object.keys(src).forEach(function (k) { var z = src[k]; put(k, { c: c.nom, n: z.e.nom, p: z.e.prenom || "", ev: z.r.ev || {}, ap: z.r.ap || null, comm: z.r.comm || "", st: z.r.st || "" }); });
        var S2 = sesGet(c.nom); if (!compte) { S2.cur.hn = 1; put(sesId(c.nom), S2); } UI.el = 0; render();
        toast("⧉ « " + nom + " » créée à partir de « " + ((x && x.nom) || "l'évaluation") + " »" + (compte ? "." : " · hors notes (📒 pour la compter).")); }); }
    function sesHnTog(c) { var S = sesGet(c.nom), V = sesVu(c.nom), x = V ? S.list.filter(function (z) { return z.id === V; })[0] : (S.cur = S.cur || { nom: "", d: "" }); if (!x) return;
      var on = !x.hn; if (on) x.hn = 1; else delete x.hn; if (!V && S.list.length && !S.cur.id) S.cur.id = sesId0(); S.c0 = S.c0 || c.nom; put(sesId(c.nom), S);
      hnRel(o.app, c.nom, V || (S.list.length ? S.cur.id : ""), on); render(); toast(on ? "🚫 Cette évaluation ne compte plus dans les notes du carnet." : "📒 Cette évaluation compte dans les notes du carnet."); }
    function sesDialog(c) { M.sesAsk(c.nom, function (nom) { var nb = sesNouvelle(c, nom); UI.el = 0; render(); toast(nb ? "Nouvelle évaluation créée : l'ancienne est gardée (" + nb + " fiches)." : "Nouvelle évaluation créée."); }); }
    function classes() {
      var L = []; try { if (window.EPSL) L = EPSL.items().filter(function (it) { return (it.off || []).indexOf(o.app) < 0; }).map(function (it) { return { nom: it.nom, eleves: EPSL.people(it).map(function (p) { return { nom: p.nom || "", prenom: p.prenom || "", _c: it.nom }; }) }; }); } catch (e) {}
      L.sort(function (a, b) { return a.nom.localeCompare(b.nom, "fr"); }); L.forEach(function (c) { c.eleves.sort(function (a, b) { return (a.nom + " " + a.prenom).localeCompare(b.nom + " " + b.prenom, "fr"); }); }); return L;
    }
    /* 🎓 une grille par voie : cfg.grid (voie générale) et cfg.gridPro (voie professionnelle, copie de la grille générale tant qu'elle n'a pas été modifiée).
       La voie est celle de la classe ouverte (epsVoie : TGT, 2GT, 1GT = générale ; sinon pro). */
    function gv() { try { return window.epsVoie && UI && UI.cls ? epsVoie(UI.cls) : "gt"; } catch (e) { return "gt"; } }
    /* voie pro : grille enregistrée, sinon celle du protocole CCF Bac pro fourni par l'appli (o.gridPro) tant qu'aucune classe pro n'a été évaluée avec la grille générale */
    function proData() { var I = ld().items || {}; return Object.keys(I).some(function (k) { var r = I[k]; if (!r || k === "cfg" || !r.c || !r.ev || !Object.keys(r.ev).length) return false; try { return window.epsVoie && epsVoie(r.c) === "pro" && !Object.keys(r.ev).some(function (x) { return /^pro-/.test(x); }); } catch (e) { return false; } }); }
    function grid() { var c = cfg(); if (gv() !== "pro") return c.grid; if (c.gridPro) return c.gridPro; if (o.gridPro && !proData()) return JSON.parse(JSON.stringify(o.gridPro)); return c.grid; }
    function setGrid(G) { if (gv() === "pro") setCfg({ gridPro: G }); else setCfg({ grid: G }); }
    function maxOf(cr) { return +cr.max || 0; }
    function prof(cr, e) { var r = rec(e._c, e), v = r.ev && r.ev[cr.id]; if (!v || v.d == null) return null; var pos = v.pos == null ? .5 : v.pos; return { d: v.d, pos: pos, pts: Math.round(maxOf(cr) * partPts(v.d, pos) * 4) / 4 }; }
    function note(e) { var G = grid(), tot = 0, max = 0, n = 0; G.criteres.forEach(function (cr) { var v = prof(cr, e); max += maxOf(cr); if (v) { tot += v.pts; n++; } }); if (!n || !max) return null; return Math.round(tot / max * 20 * 4) / 4; }
    /* 🧪 classe de démonstration (Réglages communs) : évaluations et auto-positionnements fictifs, une seule fois */
    function demoSeed() {
      if (!jget("eps.demo.v1", null)) return; var c = classes().filter(function (x) { return /^DÉMO/.test(x.nom); })[0]; if (!c) return;
      var G = grid(), R = [["J'ai réussi à rester concentré(e) toute la leçon.", "Je dois mieux m'organiser avant d'agir."], ["J'ai bien aidé mon binôme.", "Je dois prendre plus de risques."], ["J'ai progressé sur la situation 1.", "Je dois être plus régulier(e)."]];
      c.eleves.forEach(function (e, i) { var id = sid(c.nom, e); if (ld().items[id]) return; var ev = {}, ap = null;
        G.criteres.forEach(function (cr, k) { if ((i + k) % 5 !== 4) ev[cr.id] = { d: (i + k) % 4, pos: .5 }; });
        if (i % 2 === 0) { var a = {}; G.criteres.forEach(function (cr, k) { a[cr.id] = { d: Math.min(3, ((i + k) % 4) + (k % 2)), pos: .5 }; }); ap = { ev: a, r: R[i % 3][0], m: R[i % 3][1], t: Date.now() - 3600000, via: "tablette" }; }
        put(id, { c: c.nom, n: e.nom, p: e.prenom || "", ev: ev, ap: ap, comm: i % 3 === 0 ? "Investi(e), progrès nets sur la situation 1." : "", st: "", demo: 1 }); });
    }
    setTimeout(function () { try { demoSeed(); } catch (e) {} }, 2500); setInterval(function () { try { demoSeed(); } catch (e) {} }, 20000);
    /* grille d'une classe donnée, quelle que soit la classe ouverte (référentiel de compétences, eps-ref.js) */
    function gridFor(cl) { var c = cfg(), pro = false; try { pro = !!window.epsVoie && epsVoie(cl) === "pro"; } catch (e) {} if (!pro) return c.grid; if (c.gridPro) return c.gridPro; if (o.gridPro && !proData()) return JSON.parse(JSON.stringify(o.gridPro)); return c.grid; }
    var A = { app: o.app, nom: o.nom, ca: o.ca, color: o.color, icon: o.icon, pfx: o.pfx, code: o.code, url: o.url, gridFor: gridFor,
      grid: function () { var G = grid(); G.criteres.forEach(function (cr) { if (!cr.descEl) cr.descEl = cr.desc; }); return G; },
      classes: classes, name: function (e) { return { nom: e.nom, prenom: e.prenom }; }, prof: prof, note: note,
      absent: function (e) { return rec(e._c, e).st || ""; }, comment: function (e) { return rec(e._c, e).comm || ""; }, setComment: function (e, t) { var r = rec(e._c, e); r.comm = t; save(e._c, e, r); },
      setDeg: function (cr, e, d) { var r = rec(e._c, e); r.ev = r.ev || {}; if (d == null) delete r.ev[cr.id]; else r.ev[cr.id] = { d: d, pos: .5 }; save(e._c, e, r); },
      setProf: function (cr, e, v) { var r = rec(e._c, e); r.ev = r.ev || {}; if (r.ev[cr.id] || !v || v.d == null) return; r.ev[cr.id] = { d: v.d, pos: v.pos == null ? .5 : v.pos }; save(e._c, e, r); },
      extras: function (c, e) { try { return o.extras ? o.extras(c, e) : []; } catch (x) { return []; } },
      resultat: function (cr, e, cls) { try { return o.resultat ? o.resultat(cr, e, cls) : null; } catch (x) { return null; } },
      setStatut: function (e, st) { var r = rec(e._c, e); r.st = st || ""; save(e._c, e, r); },
      setPos: function (cr, e, p) { var r = rec(e._c, e); if (r.ev && r.ev[cr.id]) { r.ev[cr.id].pos = Math.max(0, Math.min(1, +p || 0)); save(e._c, e, r); } },
      resultats: function (e, cls) { try { return o.resultats ? o.resultats(e, cls) : null; } catch (x) { return null; } },
      getAp: function (e) { return rec(e._c, e).ap; }, setAp: function (e, ap) { var r = rec(e._c, e); r.ap = ap; save(e._c, e, r); },
      settings: function () { return cfg(); }, setSettings: setCfg, isTeacher: o.isTeacher, unlock: o.unlock, changed: function () { if (UI.open) render(); } };
    var M = create(A);
    try { if (window.EPSD && EPSD.store) EPSD.store({ pre: PRE, key: KEY, onChange: A.changed }); else document.addEventListener("DOMContentLoaded", function () { if (window.EPSD && EPSD.store) EPSD.store({ pre: PRE, key: KEY, onChange: A.changed }); }); } catch (e) {}
    setTimeout(function () { try { if (window.EPSD && EPSD.store && !M._reg) { M._reg = 1; EPSD.store({ pre: PRE, key: KEY, onChange: A.changed }); } } catch (e) {} }, 1500);

    /* ---------- écran Évaluation (enseignant) ---------- */
    var KCLS = "eps.eval.cls." + o.app, KMODE = "eps.eval.mode2." + o.app, UI = { open: false, tab: "eval", cls: (function () { try { return localStorage.getItem(KCLS); } catch (e) { return null; } })(), el: -1, mode: (function () { try { var m = localStorage.getItem(KMODE); return m === "crit" || m === "groupe" || m === "grille" || m === "eleve" ? m : (navigator.webdriver && !window.EPS_GRILLE ? "eleve" : "grille"); /* tests automatiques : ancien départ « élève par élève » */ } catch (e) { return "grille"; } })(), crit: "", grp: 0 }; /* dernière classe choisie, gardée (sinon on retombait sur la 1re classe de la liste) */
    function root() { if (UI.host) { UI.host.classList.add("epse-host"); UI.host.style.setProperty("--app", o.color); return UI.host; } var v = document.getElementById("epse-" + o.app); if (!v) { css(); v = document.createElement("div"); v.id = "epse-" + o.app; v.className = "epse"; v.style.setProperty("--app", o.color); document.body.appendChild(v); } return v; }
    function curC() { var L = classes(); var c = L.filter(function (x) { return x.nom === UI.cls; })[0] || L[0] || null; if (c && c.nom !== UI.cls) { UI.cls = c.nom; } if (c) try { localStorage.setItem(KCLS, c.nom); } catch (e) {} return c; }
    /* groupes enregistrés dans l'appli (option o.groups(classe) → [{nom, membres:["Prénom NOM", …]}]) : élèves rangés par groupe dans Évaluer */
    function grouper(c) {
      var GR = []; try { if (o.groups) GR = o.groups(c.nom) || []; } catch (e) {}
      if (!GR.length) return null;
      var pris = {}, out = [], ordre = [];
      GR.forEach(function (g) {
        var ids = [];
        (g.membres || []).forEach(function (m) { var k = nkey(m); c.eleves.forEach(function (e, i) { if (!pris[i] && nkey((e.prenom || "") + " " + (e.nom || "")) === k) { pris[i] = 1; ids.push(i); } }); });
        if (ids.length) out.push({ nom: g.nom, ids: ids });
      });
      if (!out.length) return null;
      var reste = c.eleves.map(function (e, i) { return i; }).filter(function (i) { return !pris[i]; });
      if (reste.length) out.push({ nom: "Sans groupe", ids: reste });
      var el = []; out.forEach(function (g) { g.ids = g.ids.map(function (i) { el.push(c.eleves[i]); return el.length - 1; }); });
      c.eleves = el; return out;
    }
    function render() {
      var R = root(), L = classes(), c = curC(), G = grid();
      try { if (c && !ld().items[sesId(c.nom)] && (!o.isTeacher || o.isTeacher())) { if (sesAuto0(c)) toast("Tes évaluations déjà enregistrées sont rangées dans « " + ARCH0_NOM + " » (liste Évaluation). Tu pars sur une nouvelle."); }
        if (c && ld().items[sesId(c.nom)] && (!o.isTeacher || o.isTeacher()) && sesUndo0(c)) toast("✓ Tes notes déjà enregistrées sont de nouveau l'évaluation en cours (« " + ARCH0_NOM + " »)."); } catch (e) { console.warn(e); }
      var GRP = c && UI.tab === "eval" ? grouper(c) : null;
      var sel = L.length ? '<select data-cls>' + L.map(function (x) { return "<option" + (c && x.nom === c.nom ? " selected" : "") + ">" + esc(x.nom) + "</option>"; }).join("") + "</select>" : "";
      var tabsH = [["eval", "Évaluation finale"], ["bilan", "Bilan et export"], ["grille", "Éléments à évaluer"]].filter(function (t) { return !UI.only || UI.only.indexOf(t[0]) >= 0; });
      var MODES = [["grille", "▦ Grille"], ["eleve", "👤 Élève par élève"], ["crit", "📋 Par critère"], ["groupe", "👥 Par groupe"]], modesH = '<div class="epse-seg" role="tablist" aria-label="Façon d\'évaluer">' + MODES.map(function (m) { return '<button type="button" role="tab" aria-selected="' + (UI.mode === m[0]) + '" data-mode="' + m[0] + '"' + (UI.mode === m[0] ? ' class="on"' : "") + ">" + m[1] + "</button>"; }).join("") + "</div>";
      /* dans l'onglet Évaluer de l'espace enseignant : les 3 modes à gauche, la grille et la classe à droite (plus de sous-onglets « Évaluer / Grille ») */
      var gOk = !UI.only || UI.only.indexOf("grille") >= 0, head = UI.host ? '<div class="epse-sub">' + (UI.tab === "eval" ? modesH : UI.tab === "grille" ? '<button data-tab="eval">← Retour</button><b style="font-size:17px">🧩 Éléments à évaluer d\'évaluation</b>' : "") + '<span style="flex:1"></span>' + (UI.tab === "eval" && c ? M.classBtnsHtml() : "") + (UI.tab === "eval" && gOk ? '<button data-tab="grille">🧩 Éléments à évaluer</button>' : "") + (sel ? '<label class="epse-mut">Classe ' + sel + "</label>" : "") + (c && UI.tab !== "grille" ? sesHtml(c) : "") + "</div>" +
          (c && sesVu(c.nom) ? '<div class="epse-card" style="background:#FFF8D6;border-color:#E9CF6A;padding:8px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>📂 Ancienne évaluation ouverte</b><span style="flex:1">Tu peux la consulter et la corriger.</span><button type="button" class="epse-btn" data-sescur>← Revenir à l\'évaluation en cours</button></div>' : "")
        : '<div class="epse-bar"><span class="ei">' + (o.icon || "") + "</span><b>" + esc(o.nom) + "</b><small>Évaluation · " + esc(o.ca) + "</small>" + sel + '<button data-close>✕ Fermer</button></div>' +
        '<div class="epse-tabs">' + tabsH.map(function (t) { return '<button data-tab="' + t[0] + '"' + (UI.tab === t[0] ? ' class="on"' : "") + ">" + t[1] + "</button>"; }).join("") + "</div>";
      if (!UI.host && UI.tab === "eval" && c) modesH = '<div class="epse-sub">' + modesH + '<span style="flex:1"></span>' + M.classBtnsHtml() + sesHtml(c) + "</div>" + (sesVu(c.nom) ? '<div class="epse-card" style="background:#FFF8D6;border-color:#E9CF6A;padding:8px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>📂 Ancienne évaluation ouverte</b><span style="flex:1">Tu peux la consulter et la corriger.</span><button type="button" class="epse-btn" data-sescur>← Revenir à l\'évaluation en cours</button></div>' : "");
      var body = "";
      if (!c) body = '<div class="epse-card"><p>Aucune classe pour cette activité. Importe une liste d\'élèves dans Réglages (accueil) et vérifie que l\'activité est cochée pour la classe.</p></div>';
      else if (UI.tab === "eval" && !c.eleves.length) body = '<div class="epse-card"><p>Aucun élève dans cette classe.</p></div>';
      else if (UI.tab === "eval" && UI.mode === "eleve") { if (!(UI.el >= 0 && c.eleves[UI.el])) UI.el = 0;
        var item = function (i) { var e = c.eleves[i], n = note(e), r = rec(e._c, e); return '<button type="button" class="epse-li' + (i === UI.el ? " on" : "") + (r.st ? " st" : n != null ? " ok" : "") + '" data-el="' + i + '"' + (i === UI.el ? ' aria-current="true"' : "") + "><i></i><span>" + esc(e.prenom + " " + e.nom) + "<small>" + (r.st ? r.st : n != null ? fr(n) + " / 20" : "à évaluer") + "</small></span>" + (r.ap ? M.apChip(e) : "") + "</button>"; };
        body = (UI.host ? "" : modesH) + '<div class="epse-two"' + (UI.host ? "" : ' style="margin-top:12px"') + '><div class="epse-col" role="navigation" aria-label="Élèves de la classe">' + M.progHtml(c.eleves.map(function (e) { return rec(e._c, e).st ? 2 : (note(e) != null ? 1 : 0); })) + (GRP ? GRP.map(function (g) { return "<h3>" + esc(g.nom) + "</h3>" + g.ids.map(item).join(""); }).join("") : c.eleves.map(function (e, i) { return item(i); }).join("")) + '</div><div class="epse-fiche">' + sheet(c, c.eleves[UI.el]) + "</div></div>"; }
      else if (UI.tab === "eval") body = (UI.host ? "" : modesH + '<div style="height:12px"></div>') + rapide(c, G, GRP);
      else if (UI.tab === "bilan") body = M.bilanHtml(c);
      else body = gridEditor(G);
      var oc = R.querySelector(".epse-col"), ocY = oc ? oc.scrollTop : 0, ocX = oc ? oc.scrollLeft : 0;
      R.innerHTML = head + '<div class="epse-in">' + body + "</div>";
      var nc = R.querySelector(".epse-col"); if (nc) { nc.scrollTop = ocY; nc.scrollLeft = ocX; var cu = nc.querySelector(".epse-li.on"); if (cu && cu.scrollIntoView && (cu.offsetTop < nc.scrollTop || cu.offsetTop + cu.offsetHeight > nc.scrollTop + nc.clientHeight)) nc.scrollTop = Math.max(0, cu.offsetTop - 60); }
      R.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { M.setMode(b.dataset.mode); UI.mode = M.mode(); render(); }; });
      if (c && UI.tab === "eval" && UI.mode !== "eleve" && c.eleves.length) bindRapide(R, c, G, GRP);
      if (c && UI.tab === "eval") M.bindClassBtns(R, c.nom, c.eleves);
      if (R.querySelector("[data-close]")) R.querySelector("[data-close]").onclick = close;
      var s = R.querySelector("[data-cls]"); if (s) s.onchange = function () { UI.cls = s.value; UI.el = -1; UI.ses = ""; render(); };
      var ss = R.querySelector("[data-ses]"); if (ss) ss.onchange = function () { UI.ses = ss.value; render(); };
      var sn = R.querySelector("[data-sesnew]"); if (sn && c) sn.onclick = function () { sesDialog(c); };
      var sdt = R.querySelector("[data-sesdt]"); if (sdt && c) sdt.onclick = function () { sesDates(c); };
      var sdu = R.querySelector("[data-sesdup]"); if (sdu && c) sdu.onclick = function () { sesDup(c); };
      var shn = R.querySelector("[data-seshn]"); if (shn && c) shn.onclick = function () { sesHnTog(c); };
      var sd = R.querySelector("[data-sesdel]"); if (sd && c) sd.onclick = function () { sesSuppr(c, function () { UI.el = 0; render(); toast("Évaluation supprimée."); }); };
      var sc = R.querySelector("[data-sescur]"); if (sc) sc.onclick = function () { UI.ses = ""; render(); };
      R.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { UI.tab = b.dataset.tab; render(); }; });
      R.querySelectorAll("[data-el]").forEach(function (b) { b.onclick = function (ev) { if (ev.target.closest && ev.target.closest("[data-eps-ap]")) return; UI.el = +b.dataset.el; render(); if (!UI.host) R.scrollTop = 0; else { var f = R.querySelector(".epse-fiche"); if (f && f.getBoundingClientRect().top < 0) f.scrollIntoView({ block: "start" }); } }; });
      if (c && UI.tab === "eval" && UI.mode === "eleve" && c.eleves[UI.el]) bindSheet(R, c, c.eleves[UI.el]);
      if (c && UI.tab === "bilan") M.bilanBind(R, c);
      if (UI.tab === "grille") bindGrid(R);
    }
    function sheet(c, e) { return M.ficheHtml(c, e, { cls: e._c }); }
    function bindSheet(R, c, e) { M.ficheBind(R, c, e, { cls: e._c, redraw: render, nav: function (d) { var n = UI.el + d; if (n >= 0 && n < c.eleves.length) { UI.el = n; render(); } } }); }
    /* « 👥 Par groupe » : groupes de l'appli (o.groups, rangés par grouper) sinon groupes du jour ; la saisie rapide est celle du module (M.quickHtml) */
    function rapide(c, G, GRP) { if (!G.criteres.length) return '<div class="epse-card"><p>La grille n\'a pas encore de critère : touche « 🧩 Éléments à évaluer ».</p></div>'; return M.quickHtml(c, { groups: GRP || null }); }
    function bindRapide(R, c, G, GRP) { M.bindQuick(R, c, function () { render(); }, { groups: GRP || null }); }
    function table(c) { var G = grid();
      return '<div class="epse-card"><h2>📋 ' + esc(c.nom) + '</h2><div style="overflow:auto"><table><tr><th class="l">Élève</th>' + G.criteres.map(function (cr) { return "<th>" + esc(cr.nom) + "</th>"; }).join("") + "<th>Note /20</th></tr>" +
        c.eleves.map(function (e) { var r = rec(e._c, e); return '<tr><td class="l">' + esc(e.prenom + " " + e.nom) + "</td>" + G.criteres.map(function (cr) { var p = prof(cr, e); return "<td>" + (p ? '<span class="epse-d" style="background:' + DCOL[p.d] + '">D' + (p.d + 1) + "</span> " + fr(p.pts) : "–") + "</td>"; }).join("") + "<td><b>" + (r.st || fr(note(e))) + "</b></td></tr>"; }).join("") + "</table></div></div>"; }
    function gridEditor(G) {
      var gvv = gv(), cP = cfg().gridPro;
      return '<div class="epse-card epse-ged"><h2>Grille d\'évaluation · ' + (gvv === "pro" ? "🛠 voie professionnelle" : "🎓 voie générale et technologique") + '</h2><p class="epse-mut">Grille des classes de la ' + (gvv === "pro" ? "voie professionnelle" : "voie générale") + " (celle de la classe choisie, " + esc(UI.cls || "") + "). Proposition à adapter : intitulés, points, code AFL" + (gvv === "pro" ? "P (AFLP1 à AFLP6)" : " (AFL1 à AFL3)") + " et textes des 4 degrés (enseignant et élève). Les modifications valent pour toutes les tablettes.</p>" +
        (gvv === "pro" && !cP ? (o.gridPro && !proData() ? '<div style="background:#E3F4E8;border-radius:10px;padding:8px 12px;margin:0 0 8px">✓ Grille reprise de ton protocole CCF Bac pro (' + esc(o.gridProSrc || "") + ') : AFLP et degrés à la lettre. Tu peux l\'adapter (une modification l\'enregistre pour les classes pro).</div>' : '<div style="background:#FFF6E0;border-radius:10px;padding:8px 12px;margin:0 0 8px">⚠ Pas encore de grille propre à la voie professionnelle : c\'est une copie de la grille générale' + (o.gridPro ? " (des classes pro ont déjà été évaluées avec elle)" : "") + '. Mets les codes AFLP et les textes du référentiel Bac pro, ou importe ta grille ; elle sera enregistrée pour les classes pro seulement.' + (o.gridPro ? '<br><button class="epse-btn" data-g-proto>📋 Reprendre la grille de mon protocole CCF Bac pro</button>' : "") + "</div>") : "") +
        '<div class="epse-row">' + [0, 1, 2, 3].map(function (d) { return '<label class="epse-mut">D' + (d + 1) + ' <input type="text" data-g="degres.' + d + '" value="' + esc(G.degres[d]) + '" style="width:140px"></label>'; }).join("") + "</div>" +
        G.criteres.map(function (cr, i) { return '<div class="epse-crit"><div class="epse-row" style="justify-content:flex-end;margin:0 0 4px"><button class="epse-btn" data-gel="' + i + '">✨ Proposer la version élève</button></div><div class="epse-row"><input type="text" data-g="c.' + i + '.nom" value="' + esc(cr.nom) + '" style="flex:2"><input type="text" data-g="c.' + i + '.afl" value="' + esc(cr.afl || "") + '" style="width:90px"><label class="epse-mut">pts <input type="text" data-g="c.' + i + '.max" value="' + esc(cr.max) + '" style="width:60px"></label></div>' +
          '<input type="text" data-g="c.' + i + '.but" value="' + esc(cr.but || "") + '" placeholder="Ce qui est attendu">' +
          '<div class="epse-degs" style="margin-top:6px">' + [0, 1, 2, 3].map(function (d) { return '<div><small class="epse-mut">D' + (d + 1) + ' (enseignant)</small><textarea rows="3" data-g="c.' + i + '.desc.' + d + '">' + esc(cr.desc[d] || "") + '</textarea><small class="epse-mut">D' + (d + 1) + ' (élève)</small><textarea rows="3" data-g="c.' + i + '.descEl.' + d + '">' + esc((cr.descEl || cr.desc)[d] || "") + "</textarea></div>"; }).join("") + "</div></div>"; }).join("") +
        '<div class="epse-row"><button class="epse-btn" data-g-imp>📥 Importer une grille (Additio : PDF, Excel/CSV, photo)</button><button class="epse-btn" data-g-exp title="Fichier .json à garder ou à passer à un collègue : il se réimporte avec « Importer une grille » (ou dans la console, 📦 Import / export)">📤 Exporter la grille</button><button class="epse-btn" data-g-types title="Grilles proposées par niveau, à adapter : seconde, première, CAP (la grille de terminale est la grille proposée au départ)">📚 Grilles types par niveau</button><button class="epse-btn" data-g-reset>↺ Revenir à la grille proposée</button><input type="file" data-g-file accept=".json,.pdf,.csv,.txt,.xlsx,image/*" style="display:none"></div></div>';
    }
    function bindGrid(R) {
      R.querySelectorAll("[data-g]").forEach(function (i) { i.onchange = function () { var G = JSON.parse(JSON.stringify(grid())), p = i.dataset.g.split("."), v = i.value;
        if (p[0] === "degres") G.degres[+p[1]] = v; else { var cr = G.criteres[+p[1]]; if (p[2] === "desc" || p[2] === "descEl") { cr[p[2]] = (cr[p[2]] || cr.desc).slice(); cr[p[2]][+p[3]] = v; } else cr[p[2]] = p[2] === "max" ? (+String(v).replace(",", ".") || 0) : v; }
        setGrid(G); toast("Grille enregistrée" + (gv() === "pro" ? " (voie professionnelle)" : "")); }; });
      /* ✨ version élève proposée par Claude : affichée dans les champs « élève », enregistrée seulement après relecture (« Valider ») */
      R.querySelectorAll("[data-gel]").forEach(function (b) { b.onclick = async function () {
        var i = +b.dataset.gel, cr = grid().criteres[i]; if (!window.EPSD || !EPSD.reformuler) return toast("Indisponible");
        b.disabled = true; b.textContent = "Claude rédige…"; var props = [];
        try { for (var d = 0; d < 4; d++) props.push(await EPSD.reformuler(cr.desc[d] || "", { mode: "eleve", act: o.nom })); }
        catch (e) { b.disabled = false; b.textContent = "✨ Proposer la version élève"; return toast("⚠ " + (e && e.message || e)); }
        [0, 1, 2, 3].forEach(function (d) { var t = R.querySelector('[data-g="c.' + i + '.descEl.' + d + '"]'); if (t) { t.value = props[d]; t.style.background = "#FFF6E0"; t.dataset.pending = "1"; } });
        b.disabled = false; b.textContent = "✓ Valider la version élève (après relecture)";
        b.onclick = function () { var G = JSON.parse(JSON.stringify(grid())), c = G.criteres[i]; c.descEl = [0, 1, 2, 3].map(function (d) { var t = R.querySelector('[data-g="c.' + i + '.descEl.' + d + '"]'); return t ? t.value : (c.descEl || c.desc)[d]; });
          setGrid(G); toast("Version élève enregistrée"); render(); };
      }; });
      /* 📥 import d'une grille (Additio…) : Claude la convertit, l'enseignant relit l'aperçu avant de remplacer */
      var gf = R.querySelector("[data-g-file]"), gi = R.querySelector("[data-g-imp]");
      if (gi && gf) { gi.onclick = function () { gf.click(); }; gf.onchange = async function () {
        var f = gf.files[0]; if (!f) return;
        /* 📦 fichier exporté par « 📤 Exporter la grille » ou la console (type eps-export, kind evaluation) : repris tel quel, sans Claude ni connexion */
        if (/\.json$/i.test(f.name)) { try { var jx = JSON.parse(await f.text()), gx = jx && jx.type === "eps-export" && jx.kind === "evaluation" ? jx.grille : null, nx = gx && (gx.criteres || []).length;
            if (!nx) throw new Error("ce fichier n'est pas une grille exportée");
            if (confirm("Grille de " + (jx.nom || "?") + " (" + (jx.voie === "pro" ? "voie professionnelle" : "voie générale") + ", " + nx + " critères) :\n" + gx.criteres.map(function (c) { return "• " + (c.afl ? c.afl + " · " : "") + c.nom + " (" + c.max + " pts)"; }).join("\n") + "\n\nRemplacer la grille actuelle de la " + (gv() === "pro" ? "voie professionnelle" : "voie générale") + " ?")) {
              gx = JSON.parse(JSON.stringify(gx)); gx.degres = (gx.degres && gx.degres.length === 4) ? gx.degres : grid().degres; gx.degresEl = gx.degresEl || grid().degresEl;
              gx.criteres.forEach(function (c, i) { c.id = c.id || "c" + (i + 1); c.max = +String(c.max).replace(",", ".") || 0; c.desc = (c.desc || []).concat(["", "", "", ""]).slice(0, 4); });
              setGrid(gx); toast("Grille importée ✓"); render(); return; }
          } catch (e) { toast("⚠ " + (e && e.message || e)); } gf.value = ""; return; }
        if (!window.EPSD || !EPSD.post) return toast("Indisponible (recharge la page)");
        gi.disabled = true; gi.textContent = "Claude lit la grille…";
        try {
          var q = { op: "grille", act: o.nom, nom: f.name, mime: f.type };
          if (/\.xlsx$/i.test(f.name)) { if (!window.JSZip) await loadJs(BASE + "vendor/jszip.min.js"); var z = await JSZip.loadAsync(f), ss = z.file("xl/sharedStrings.xml"); q.txt = ss ? (await ss.async("string")).replace(/<\/si>/g, "\n").replace(/<[^>]+>/g, "") : ""; }
          else if (/^(application\/pdf|image\/)/.test(f.type)) q.b64 = await new Promise(function (ok) { var rd = new FileReader(); rd.onload = function () { ok(String(rd.result).split(",")[1]); }; rd.readAsDataURL(f); });
          else q.txt = await f.text();
          var r = await EPSD.post({ lc: q }); if (!r || !r.ok || !r.grille) throw new Error((r && r.error) || "réponse vide");
          var g = r.grille, ok = (g.criteres || []).length;
          if (!ok) throw new Error("aucun critère trouvé");
          var apercu = g.criteres.map(function (c) { return "• " + (c.afl ? c.afl + " · " : "") + c.nom + " (" + c.max + " pts)"; }).join("\n");
          if (confirm("Grille lue (" + ok + " critères) :\n" + apercu + (g.remarque ? "\n\nRemarque : " + g.remarque : "") + "\n\nRemplacer la grille actuelle ? (tu pourras retoucher chaque texte ensuite)")) {
            g.degres = (g.degres && g.degres.length === 4) ? g.degres : grid().degres; g.degresEl = grid().degresEl;
            g.criteres.forEach(function (c, i) { c.id = c.id || "c" + (i + 1); c.max = +String(c.max).replace(",", ".") || 0; c.desc = (c.desc || []).concat(["", "", "", ""]).slice(0, 4); });
            setGrid(g); toast("Grille importée ✓" + (gv() === "pro" ? " (voie professionnelle)" : "")); render(); return;
          }
        } catch (e) { toast("⚠ " + (e && e.message || e)); }
        gi.disabled = false; gi.textContent = "📥 Importer une grille (Additio : PDF, Excel/CSV, photo)"; gf.value = "";
      }; }
      var gx0 = R.querySelector("[data-g-exp]"); if (gx0) gx0.onclick = function () { var d = new Date(), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        var blob = new Blob([JSON.stringify({ type: "eps-export", v: 1, kind: "evaluation", code: o.app, nom: o.nom, voie: gv() === "pro" ? "pro" : "gt", date: day, grille: grid() })], { type: "application/json" }), a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "EPS_grille_" + safe(o.nom) + (gv() === "pro" ? "_pro" : "_GT") + "_" + day + ".json"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); toast("Grille exportée ✓ (dossier Téléchargements)"); };
      var gp = R.querySelector("[data-g-proto]"); if (gp) gp.onclick = function () { if (confirm("Remplacer la grille des classes pro par celle de ton protocole CCF Bac pro ? Les évaluations déjà faites avec l'ancienne grille ne seront plus affichées dans la grille (elles restent enregistrées).")) { setCfg({ gridPro: JSON.parse(JSON.stringify(o.gridPro)) }); render(); } };
      /* 📚 grilles types par niveau (eps-banque.js, 28/11/2026) : aperçu, puis remplacement après confirmation ; tout reste modifiable dans l'éditeur */
      var gt = R.querySelector("[data-g-types]"); if (gt) gt.onclick = function () { (window.EPSBQ ? Promise.resolve() : loadJs(BASE + "eps-banque.js")).then(function () { var L = window.EPSBQ && EPSBQ.grilles ? EPSBQ.grilles(o.app) : [];
          if (!L.length) { toast("Pas de grille type pour cette activité"); return; }
          var ov = document.createElement("div"); ov.style.cssText = "position:fixed;inset:0;z-index:2147483200;background:rgba(20,23,28,.55);overflow:auto;padding:4vh 12px";
          ov.innerHTML = '<div class="epse-gty" style="max-width:760px;margin:0 auto;background:#fff;border-radius:6px;padding:16px 18px;font:15px/1.4 system-ui,sans-serif;color:#14171C"><div style="display:flex;gap:8px;align-items:center"><h2 style="flex:1;margin:0;font-size:20px">📚 Grilles types · ' + esc(o.nom) + '</h2><button type="button" class="epse-btn" data-x>✕ Fermer</button></div><p style="color:#6A6F78;margin:6px 0 10px">Propositions à relire et à adapter. La grille choisie remplace celle de la ' + (gv() === "pro" ? "voie professionnelle" : "voie générale") + " (classe " + esc(UI.cls || "") + ") ; la grille de terminale reste « ↺ Revenir à la grille proposée ».</p>" +
            L.map(function (g, i) { return '<div style="border:1.5px solid #E6E1D6;border-radius:6px;padding:10px 12px;margin:0 0 10px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:17px">' + esc(g.nom) + ' <small style="font-weight:600;color:#6A6F78">· ' + (g.voie === "pro" ? "voie professionnelle" : "voie générale") + '</small></b><button type="button" class="epse-btn p" data-gty="' + i + '">Utiliser cette grille</button></div><div style="color:#6A6F78;font-size:13px;margin:2px 0 6px">' + esc(g.info) + "</div>" +
              g.grille.criteres.map(function (c) { return '<details style="margin:2px 0"><summary style="cursor:pointer"><b>' + esc(c.afl) + "</b> · " + esc(c.nom) + " (" + c.max + ' pts)</summary><ol style="margin:4px 0 6px;padding-left:24px;font-size:14px">' + c.desc.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ol></details>"; }).join("") + "</div>"; }).join("") + "</div>";
          document.body.appendChild(ov); ov.querySelector("[data-x]").onclick = function () { ov.remove(); };
          [].forEach.call(ov.querySelectorAll("[data-gty]"), function (b) { b.onclick = function () { var g = L[+b.dataset.gty];
            if (!confirm("Remplacer la grille de la " + (gv() === "pro" ? "voie professionnelle" : "voie générale") + " par la grille type « " + g.nom + " » ?\n\nLes évaluations déjà faites avec l'ancienne grille ne seront plus affichées dans la grille (elles restent enregistrées).")) return;
            var G2 = JSON.parse(JSON.stringify(g.grille)), G0 = grid(); if (G0.degres && G0.degres.length === 4) G2.degres = G0.degres.slice(); if (G0.degresEl && G0.degresEl.length === 4) G2.degresEl = G0.degresEl.slice();
            setGrid(G2); ov.remove(); render(); toast("Grille « " + g.nom + " » en place : adapte-la à ta classe"); }; }); }, function () { toast("Grilles types indisponibles : recharge la page"); }); };
      R.querySelector("[data-g-reset]").onclick = function () { if (confirm("Revenir à la grille proposée" + (gv() === "pro" ? " pour la voie professionnelle (copie de la grille générale)" : "") + " ? Les textes modifiés seront remplacés.")) { if (gv() === "pro") setCfg({ gridPro: o.gridPro ? JSON.parse(JSON.stringify(o.gridPro)) : null }); else setCfg({ grid: JSON.parse(JSON.stringify(o.grid)) }); render(); } };
    }
    /* affichage dans un onglet de l'espace enseignant (eps-shell.js) : mount(élément, ['eval','grille'] | ['bilan']) */
    function mount(el, only, cls) { UI.host = el; UI.open = true; UI.only = only || null; if (only && only.indexOf(UI.tab) < 0) UI.tab = only[0]; if (cls) UI.cls = cls; UI.el = -1; render();
      var obs = setInterval(function () { if (!document.body.contains(el)) { clearInterval(obs); if (UI.host === el) { UI.host = null; UI.open = false; UI.only = null; } } }, 1000); }
    function open(cls) { UI.host = null; UI.only = null; UI.open = true; if (cls) UI.cls = cls; UI.el = -1; render(); document.documentElement.style.overflow = "hidden"; }
    function close() { UI.open = false; var v = document.getElementById("epse-" + o.app); if (v) v.remove(); document.documentElement.style.overflow = ""; }
    M.open = open; M.close = close; M.mount = mount; M.classes = classes; M.adapter = A; M.sesAuto0 = sesAuto0;
    M.sesRel = function (cls) { var S = sesGet(cls), V = sesVu(cls); if (V) { var x = S.list.filter(function (z) { return z.id === V; })[0]; return x ? { id: x.id, nom: x.nom || "", d: x.d || "", f: x.fin || "", arch: 1, hn: !!x.hn } : null; }
      var cu = S.cur || {}; if (!S.list.length) return { id: "", nom: cu.nom || "", d: cu.d || "", f: cu.f || "", hn: !!cu.hn };
      if (!cu.id) { S.cur = cu; cu.id = sesId0(); S.c0 = S.c0 || cls; put(sesId(cls), S); } return { id: cu.id, nom: cu.nom || "", d: cu.d || "", f: cu.f || "", hn: !!cu.hn }; };
    return M;
  }

  /* débuts de phrase de l'auto-positionnement, pour les écrans propres d'une appli (Volley, Danse ; 28/11/2026 : les mêmes aides partout) :
     EPSE.apAide(zone de texte, "reussi" | "ameliorer", après(valeur)) pose les pastilles au-dessus de la zone (paramètres ap_aide_reussi / ap_aide_ameliorer). */
  function apAide(t, k, apres) { try { if (!t || !t.parentNode || (t.previousElementSibling && /epse-aide/.test(t.previousElementSibling.className))) return;
    var AID = { reussi: ["J'ai réussi à ", "Je sais maintenant ", "Je suis fier de "], ameliorer: ["Je veux améliorer ", "La prochaine fois, je ", "J'ai encore du mal à "] }, L = AID[k] || [];
    if (window.EPSP && EPSP.p) L = EPSP.p({ id: "ap_aide_" + k, sec: "Auto-positionnement", label: "Débuts de phrase : " + (k === "reussi" ? "ce que j'ai réussi" : "ce que je veux améliorer"), type: "list", def: L }) || L;
    if (!L.length) return; var d = document.createElement("div"); d.className = "epse-aide"; d.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px";
    L.forEach(function (x) { var b = document.createElement("button"); b.type = "button"; b.textContent = String(x).trim() + "…"; b.style.cssText = "min-height:44px;padding:0 12px;border-radius:999px;border:1.5px solid #E6E1D6;background:#fff;font:700 14px system-ui,sans-serif;color:#14171C;width:auto";
      b.onclick = function (ev) { ev.preventDefault(); var s = String(x).replace(/\s*$/, " "); t.value = (t.value && !/\s$/.test(t.value) ? t.value + " " : t.value) + s; if (apres) apres(t.value); t.focus(); }; d.appendChild(b); });
    t.parentNode.insertBefore(d, t); } catch (e) { console.warn(e); } }
  /* 08/12/2026 : toucher un degré redessine la fiche ; si la place change au-dessus (ligne « note proposée » qui passe sur deux lignes), la case touchée reste sous le doigt */
  document.addEventListener("click", function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest(".epse-deg[data-c][data-d]") : null; if (!b) return;
    try { var sel = '.epse-deg[data-c="' + CSS.escape(b.dataset.c) + '"][data-d="' + b.dataset.d + '"]', vis = function () { return [].filter.call(document.querySelectorAll(sel), function (x) { return x.offsetParent; }); }, i = vis().indexOf(b), n0 = vis().length, t0 = b.getBoundingClientRect().top;
      var fix = function () { var L = vis(), n = L[i]; if (!n || L.length !== n0) return; var d = n.getBoundingClientRect().top - t0; if (Math.abs(d) < 4 || Math.abs(d) > 120) return;
        var h = n.parentElement; while (h && h !== document.body && !(h.scrollHeight > h.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(h).overflowY))) h = h.parentElement;
        (h && h !== document.body ? h : document.scrollingElement || document.documentElement).scrollTop += d; };
      setTimeout(fix, 0); setTimeout(fix, 160); } catch (e) {} }, true);
  window.EPSE = { apAide: apAide, create: create, store: store, libs: libs, DCOL: DCOL, DTINT: DTINT, pronote: pnOpen, autopos: apOpen, apAdapt: apAdapt, coeval: { edit: coEdit, eleve: coEleve, grid: coGrid, crits: coCrits, moy: coMoy, add: coAdd, DIR: CODIR } };
})();
