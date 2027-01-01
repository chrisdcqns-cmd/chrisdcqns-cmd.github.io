/* 🏟 Style « Terrain » (01/01/2027) : eps-terrain.js écrit tout de suite derrière ce fichier, donc avant le premier dessin de la page. */
(function () { try { var s = document.currentScript, u = s && s.src ? s.src.replace(/eps-lists\.js.*$/, "eps-terrain.js") : "/eps-autonomie-numerique/eps-terrain.js"; if (document.readyState === "loading" && s) document.write('<script src="' + u + '"><\/script>'); } catch (e) {} })();
/* 👤 Enseignant fixé dans le code (15/12/2026, demande de l'enseignant : « des fois ça perd mon nom, et en arrivant dans une appli il n'y a pas de classe ;
   mets-moi immédiatement, je ne partage pas l'appli pour l'instant »). Avant : « Qui es-tu ? » gardé sur chaque appareil (eps.edt.moi), qui changeait
   aussi quand on touchait le prénom d'un collègue dans l'Emploi du temps → les applis suivaient alors l'emploi du temps du collègue.
   window.EPS_MOI = prénom de l'enseignant dans l'emploi du temps ; window.epsEdtMoi(D.T) → nom de la liste des enseignants, toujours le même,
   quel que soit l'appareil. Pour une future version partageable : mettre EPS_MOI à "" (on revient alors au choix gardé sur l'appareil). */
window.EPS_MOI = "Chris";
window.epsEdtMoi = function (T) {
  var L = (T || []).map(function (t) { return String(Array.isArray(t) ? t[0] : t); }), n = function (x) { return String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); };
  var d = n(window.EPS_MOI), i;
  if (d) { for (i = 0; i < L.length; i++) if (n(L[i]) === d) return L[i]; for (i = 0; i < L.length; i++) if (n(L[i]).indexOf(d) === 0 || d.indexOf(n(L[i])) === 0) return L[i]; }
  var m = null; try { m = localStorage.getItem("eps.edt.moi"); } catch (e) {} if (m && L.indexOf(m) >= 0) return m;
  var pf = ""; try { pf = n(((window.EPSR && EPSR.get && EPSR.get()) || {}).prof); } catch (e) {}
  if (pf) for (i = 0; i < L.length; i++) if (L[i] && pf.indexOf(n(L[i])) >= 0) return L[i];
  return null;
};
/* 🔢 Pavé de code enseignant, UNIQUE pour toutes les applications (accueil, applis, Escalade, Relais, Acrosport, OrienRun…) :
   window.epsPin({title, text, len, min, max, letters, check, noAuto}) → Promise<code|null>. Pas de clavier du système, aucun chiffre affiché.
   len:4 → validé tout seul au 4e chiffre ; avec check sans len, le code est essayé tout seul dès le 4e caractère (mot de passe plus long : « Valider »). */
/* 📱 iPhone (29/11/2026, demande de l'enseignant, téléphone seulement) : Safari agrandit la page dès qu'on touche un champ écrit en moins de 16 px
   et ne la rend pas ensuite ; sur téléphone (≤ 600 px, écran tactile), les champs passent à 16 px. Rien ne change sur tablette ni ordinateur. */
(function () { try { var st = document.createElement("style"); st.id = "eps-tel"; st.textContent = "@media (max-width:600px) and (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:16px!important}}"; (document.head || document.documentElement).appendChild(st); } catch (e) {} })();
/* ⌨ clavier de l'appli pour les mots de passe et codes des élèves (02/12/2026, demande de l'enseignant : « il s'agit du clavier Android,
   j'aimerais que tu génères un clavier ; en général les élèves ont mis des lettres et des chiffres, possibilité de passer de l'un à l'autre ») :
   tout champ <input data-eps-kbd="txt|num"> ouvre le pavé commun epsPin (chiffres, « ABC » pour les lettres minuscules / majuscules et - _ . ! @),
   jamais le clavier du système (readonly + inputmode=none). Options : data-eps-kbd-title, -min, -len (validation automatique), -show
   (caractères visibles : création d'un mot de passe), -go (id du bouton à toucher après), -enter (envoie Entrée au champ). */
(function () { try {
  function prep(i) { if (i._kbd) return; i._kbd = 1; i.readOnly = true; i.setAttribute("inputmode", "none"); i.setAttribute("autocomplete", "off"); }
  function open(i) { if (i._kbdOpen || !window.epsPin) return; i._kbdOpen = 1; try { i.blur(); } catch (e) {}
    var num = i.getAttribute("data-eps-kbd") === "num", ln = +(i.getAttribute("data-eps-kbd-len") || 0), lab = i.getAttribute("data-eps-kbd-title") || (i.labels && i.labels[0] && i.labels[0].textContent.trim()) || i.placeholder || (num ? "Code" : "Mot de passe");
    window.epsPin({ title: "🔑 " + lab, text: num ? "" : "« ABC » pour les lettres, « 123 » pour les chiffres.", letters: !num, len: ln || 0, min: ln || +(i.getAttribute("data-eps-kbd-min") || 1), max: i.maxLength > 0 ? i.maxLength : 40, noAuto: true, show: i.hasAttribute("data-eps-kbd-show") }).then(function (v) {
      setTimeout(function () { i._kbdOpen = 0; }, 300); if (v == null) return; i.value = v;
      i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
      var go = i.getAttribute("data-eps-kbd-go"); if (go) { var b = document.getElementById(go); if (b) setTimeout(function () { b.click(); }, 60); }
      else if (i.hasAttribute("data-eps-kbd-enter")) i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); }); }
  /* appui : pointerdown empêche la prise de focus (pas de clavier Android) ; le pavé s'ouvre au « click », sinon le même appui touchait la touche
     posée sous le doigt (un « 6 » en trop, vu au test) */
  document.addEventListener("pointerdown", function (e) { var i = e.target && e.target.closest && e.target.closest("input[data-eps-kbd]"); if (!i) return; prep(i); e.preventDefault(); }, true);
  document.addEventListener("click", function (e) { var i = e.target && e.target.closest && e.target.closest("input[data-eps-kbd]"); if (!i) return; prep(i); e.preventDefault(); open(i); }, true);
  document.addEventListener("focusin", function (e) { var i = e.target; if (i && i.matches && i.matches("input[data-eps-kbd]")) { prep(i); open(i); } }, true);
  var scan = function (r) { try { (r.querySelectorAll ? r : document).querySelectorAll("input[data-eps-kbd]").forEach(prep); } catch (e) {} };
  new MutationObserver(function (M) { M.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches("input[data-eps-kbd]")) prep(n); else if (n.querySelector) scan(n); } }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  window.epsKbdOpen = function (i) { prep(i); open(i); };
  if (document.readyState !== "loading") scan(document); else document.addEventListener("DOMContentLoaded", function () { scan(document); });
} catch (e) {} })();
/* ✋ pas de sélection de texte ni de bulle à l'appui long, sur écran tactile (02/12/2026, demande de l'enseignant : « je n'aime pas qu'on puisse
   sélectionner du texte, ça peut créer des bugs ; quand on appuie sur Accueil, une notification « Maintenir… » apparaît ») : sélection coupée
   hors des champs de saisie, menu de l'appui long coupé, bulles d'aide (title) des boutons et liens retirées (gardées pour les lecteurs d'écran
   en aria-label). Ordinateur (souris) : inchangé. */
(function () { try { if (!(window.matchMedia && matchMedia("(pointer: coarse)").matches)) return;
  var st = document.createElement("style"); st.id = "eps-nosel"; st.textContent = "html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,select,[contenteditable],[contenteditable] *,.eps-sel,.eps-sel *{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}img,a{-webkit-user-drag:none}"; (document.head || document.documentElement).appendChild(st);
  document.addEventListener("contextmenu", function (e) { var t = e.target; if (t && t.closest && t.closest("input,textarea,[contenteditable],.eps-sel")) return; e.preventDefault(); }, true);
  var untitle = function (e) { if (!e || e.nodeType !== 1 || !e.hasAttribute("title")) return; var t = e.getAttribute("title"); if (t && !e.hasAttribute("aria-label") && !e.textContent.trim()) e.setAttribute("aria-label", t); e.removeAttribute("title"); };
  var sweep = function (r) { untitle(r); if (r.querySelectorAll) r.querySelectorAll("[title]").forEach(untitle); };
  new MutationObserver(function (M) { M.forEach(function (m) { if (m.type === "attributes") untitle(m.target); else m.addedNodes.forEach(function (n) { if (n.nodeType === 1) sweep(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["title"] });
  if (document.readyState !== "loading") sweep(document.documentElement); else document.addEventListener("DOMContentLoaded", function () { sweep(document.documentElement); });
} catch (e) {} })();
/* 🔍 pas de zoom (02/12/2026, demande de l'enseignant : « annuler la possibilité de zoomer ou dézoomer », il avait pu zoomer sur une tablette) :
   balise viewport de chaque page (maximum-scale=1, user-scalable=no), remise ici si une page l'a perdue ; touch-action « pan-x pan-y » sur la
   page (pincement et double appui sans effet sur Android et iPad, le défilement reste) ; iPhone / iPad : gestes de pincement annulés.
   Les cartes (CO) qui gèrent elles-mêmes le pincement le font en JavaScript : non concernées. Le zoom du navigateur sur ordinateur reste. */
(function () { try {
  var m = document.querySelector('meta[name="viewport"]'), want = "width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover";
  if (!m) { m = document.createElement("meta"); m.name = "viewport"; (document.head || document.documentElement).appendChild(m); }
  if (!/user-scalable=no/.test(m.content || "")) m.content = want;
  var st = document.createElement("style"); st.id = "eps-nozoom"; st.textContent = "html{touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}"; (document.head || document.documentElement).appendChild(st);
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (k) { document.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false }); });
} catch (e) {} })();
/* 🗑 confirmation avant une suppression (29/11/2026, demande de l'enseignant : « je veux une confirmation avant de supprimer ») : fenêtre de l'appli,
   pas la boîte du navigateur (absente ou bloquée dans certains cadres et dans l'appli installée) ; rien n'est effacé sans « Supprimer ».
   window.epsConfirm(message, {titre, oui, non}) → Promise<bool>. Échap / « Annuler » / appui à côté = non. */
window.epsConfirm = function (msg, o) { o = o || {};
  return new Promise(function (res) { var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var old = document.getElementById("eps-conf"); if (old) old.remove();
    var d = document.createElement("div"); d.id = "eps-conf"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-modal", "true");
    d.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px";
    d.innerHTML = '<div style="background:#fff;border-radius:6px;padding:18px 18px 14px;max-width:440px;width:100%;font:15px/1.45 system-ui,-apple-system,sans-serif;color:#14171C;box-shadow:0 12px 40px rgba(0,0,0,.3)">' +
      '<h2 style="margin:0 0 8px;font:800 19px system-ui,sans-serif">' + esc(o.titre || "🗑 Supprimer ?") + '</h2><p style="margin:0 0 14px;white-space:pre-line">' + esc(msg) + "</p>" +
      '<div style="display:flex;gap:0;justify-content:flex-end"><button type="button" data-n style="min-height:44px;padding:0 16px;border:1.5px solid #E6E1D6;background:#fff;border-radius:5px 0 0 5px;font:700 15px system-ui;cursor:pointer;color:#14171C">' + esc(o.non || "Annuler") + '</button>' +
      '<button type="button" data-y style="min-height:44px;padding:0 16px;border:1.5px solid #B42318;background:#B42318;color:#fff;border-radius:0 5px 5px 0;margin-left:-1.5px;font:800 15px system-ui;cursor:pointer">' + esc(o.oui || "Supprimer") + "</button></div></div>";
    var fin = function (v) { document.removeEventListener("keydown", kd, true); d.remove(); res(v); }, kd = function (e) { if (e.key === "Escape") { e.preventDefault(); fin(false); } };
    d.addEventListener("click", function (e) { if (e.target === d) fin(false); }); d.querySelector("[data-n]").onclick = function () { fin(false); }; d.querySelector("[data-y]").onclick = function () { fin(true); };
    document.addEventListener("keydown", kd, true); (document.body || document.documentElement).appendChild(d); try { d.querySelector("[data-n]").focus(); } catch (e) {} }); };
/* 🪟 Plus aucune boîte du navigateur (06/12/2026, demande de l'enseignant : « remplacer les dernières alertes / confirmations Android par les
   fenêtres de l'appli ») : alert, confirm et prompt ouvrent la fenêtre de l'appli, au-dessus de tout, dans TOUTES les pages qui chargent ce fichier.
   - alert : message, « OK » (ne bloque plus la page).
   - confirm / prompt appelés pendant un geste (appui, saisie) : la fonction répond « non » tout de suite et la fenêtre s'ouvre ; « Valider » rejoue
     le même geste sur le même élément, et cette fois la question reçoit la réponse donnée (plusieurs questions de suite : chacune à son tour).
     Hors d'un geste (après une attente réseau), la boîte du système reste le dernier recours.
   - prompt « Copie… » : texte à copier avec 📋 ; prompt de code : pavé epsPin ; prompt d'un nombre : pavé numérique (jamais le clavier Android).
   - ↩ « Annuler » plutôt que « Confirmer » (même demande) : les petits gestes (paramètre commun « petits_gestes », débuts de question) passent sans
     question ; le petit bouton « ↩ Annuler » commun (eps-home.js) permet de revenir en arrière. Les suppressions gardent toujours leur confirmation.
   Tests automatiques (navigator.webdriver) : boîtes du système gardées, sauf window.EPS_DLG_FORCE. EPSDLG.native() = anciennes fonctions. */
(function () { try {
  if (window.EPSDLG) return;
  var W = window, NA = W.alert, NC = W.confirm, NP = W.prompt;
  var off = function () { try { return !!navigator.webdriver && !W.EPS_DLG_FORCE; } catch (e) { return false; } };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var OKC = {}, PV = {}, asked = false, open = false, clr = 0, AQ = [];
  var SMALL0 = ["Remettre le minuteur à zéro", "Remettre à zéro les compteurs", "Remettre tous les compteurs à zéro", "Refaire les groupes de rangement", "Reprendre les degrés proposés", "Revenir au choix de la fiche", "Changer de groupe sur cette tablette", "Passer «"];
  function small(m) { var L = SMALL0; try { var S = JSON.parse(localStorage.getItem("eps.param.v1") || "null"), I = (S && S.items) || {}, best = null; Object.keys(I).forEach(function (k) { var x = I[k]; if (/\|petits_gestes$/.test(k) && x && !x.del && Array.isArray(x.v) && (!best || (x.u || 0) > (best.u || 0))) best = x; }); if (best) L = best.v; } catch (e) {}
    m = String(m || "").trim(); if (/supprim|effac|retir|archiv|remplac|restaur|définitiv|toutes les tablettes/i.test(m)) return false;
    return L.some(function (p) { p = String(p || "").trim(); return p && m.indexOf(p) === 0; }); }
  function css() { if (document.getElementById("eps-dlg-css")) return; var st = document.createElement("style"); st.id = "eps-dlg-css";
    st.textContent = "#eps-dlg{position:fixed;inset:0;z-index:2147483601;background:rgba(20,23,28,.55);display:flex;align-items:center;justify-content:center;padding:16px;font:15px/1.45 system-ui,-apple-system,sans-serif;color:#14171C}" +
      "#eps-dlg .eps-dlgb{background:#fff;border-radius:6px;padding:18px 18px 14px;max-width:480px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.3);max-height:90vh;overflow:auto}#eps-dlg h2{margin:0 0 8px;font:800 18px system-ui,sans-serif}" +
      "#eps-dlg p{margin:0 0 14px;white-space:pre-line}#eps-dlg input,#eps-dlg textarea{width:100%;box-sizing:border-box;border:2px solid #E6E1D6;border-radius:5px;padding:10px;font:16px system-ui;margin:0 0 14px;-webkit-user-select:text;user-select:text}" +
      "#eps-dlg .a{display:flex;justify-content:flex-end}#eps-dlg .a button{min-height:46px;padding:0 18px;border:1.5px solid #C9C4B8;background:#fff;font:700 15px system-ui;cursor:pointer;color:#14171C;margin-left:-1.5px}" +
      "#eps-dlg .a button:first-child{border-radius:5px 0 0 5px;margin-left:0}#eps-dlg .a button:last-child{border-radius:0 5px 5px 0}#eps-dlg .a button:only-child{border-radius:5px}#eps-dlg .a button.y{background:#14171C;border-color:#14171C;color:#fff;font-weight:800}#eps-dlg .a button.y.r{background:#B42318;border-color:#B42318}";
    (document.head || document.documentElement).appendChild(st); }
  /* fenêtre : o = {titre, msg, champ:{val, multi, ro}, oui, non, rouge} → cb(valeur | true | null) */
  function dlg(o, cb) { css(); var old = document.getElementById("eps-dlg"); if (old) old.remove(); open = true;
    var d = document.createElement("div"); d.id = "eps-dlg"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-modal", "true");
    var ch = o.champ ? (o.champ.multi ? '<textarea rows="6"' + (o.champ.ro ? " readonly" : "") + ">" + esc(o.champ.val) + "</textarea>" : '<input type="text" value="' + esc(o.champ.val) + '">') : "";
    d.innerHTML = '<div class="eps-dlgb">' + (o.titre ? "<h2>" + esc(o.titre) + "</h2>" : "") + (o.msg ? "<p>" + esc(o.msg) + "</p>" : "") + ch + '<div class="a">' + (o.non ? '<button type="button" data-n>' + esc(o.non) + "</button>" : "") + '<button type="button" class="y' + (o.rouge ? " r" : "") + '" data-y>' + esc(o.oui || "OK") + "</button></div></div>";
    var f = d.querySelector("input,textarea"), fin = function (v) { document.removeEventListener("keydown", kd, true); d.remove(); open = false; try { cb(v); } catch (e) { console.warn(e); } setTimeout(nextAlert, 0); },
      kd = function (e) { if (!d.isConnected) return; if (e.key === "Escape") { e.preventDefault(); fin(null); } else if (e.key === "Enter" && !(f && f.tagName === "TEXTAREA")) { e.preventDefault(); d.querySelector("[data-y]").click(); } };
    d.addEventListener("click", function (e) { if (e.target === d && o.non) fin(null); });
    var n = d.querySelector("[data-n]"); if (n) n.onclick = function () { fin(null); };
    d.querySelector("[data-y]").onclick = function () { if (o.copie && f) { try { navigator.clipboard.writeText(f.value).then(function () { fin(true); }, function () { f.select(); try { document.execCommand("copy"); } catch (e) {} fin(true); }); } catch (e) { fin(true); } return; } fin(o.champ && !o.champ.ro ? f.value : true); };
    document.addEventListener("keydown", kd, true); (document.body || document.documentElement).appendChild(d);
    try { if (f) { f.focus(); if (!o.champ.ro) f.select(); else f.setSelectionRange(0, f.value.length); } else d.querySelector("[data-y]").focus(); } catch (e) {} }
  function nextAlert() { if (open || !AQ.length) return; var m = AQ.shift(); dlg({ msg: m, oui: "OK" }, function () {}); }
  /* le geste en cours : événement de l'utilisateur sur un élément de la page */
  function cur() { var e = W.event; if (!e || !e.type || !e.target || !e.target.nodeType || e.target === document) return null;
    if (!/^(click|pointerup|pointerdown|mouseup|mousedown|touchend|change|input|keydown|keyup|submit|dblclick|contextmenu)$/.test(e.type)) return null; return e; }
  function clone(e) { var C = e.constructor; try { return new C(e.type, e); } catch (x) {} try { return new Event(e.type, { bubbles: e.bubbles, cancelable: e.cancelable }); } catch (x) { return null; } }
  function later(e, fn) { asked = true; var ev = clone(e), t = e.target; setTimeout(function () { fn(function () { /* rejoue le geste */
      if (!t.isConnected) { OKC = {}; PV = {}; AQ.push("L'écran a changé entre-temps : refais ton geste."); nextAlert(); return; }
      asked = false; try { if (ev && ev.type === "click" && typeof t.click === "function" && !(ev.clientX || ev.clientY)) t.click(); else if (ev) t.dispatchEvent(ev); } catch (x) { console.warn(x); }
      clearTimeout(clr); clr = setTimeout(function () { if (!asked && !open) { OKC = {}; PV = {}; } }, 0); }); }, 0); }
  function stop() { OKC = {}; PV = {}; }
  W.alert = function (m) { if (off()) return NA.apply(W, arguments); AQ.push(String(m == null ? "" : m)); nextAlert(); };
  W.confirm = function (m) { if (off()) return NC.apply(W, arguments); var k = String(m == null ? "" : m);
    if (OKC[k]) return true; if (small(k)) return true; var e = cur(); if (!e) return NC.apply(W, arguments); if (open) return false;
    var del = /^\s*(🗑\s*)?(supprim|effac|retir|vraiment)/i.test(k), titre = del ? "🗑 Confirmer" : "", oui = del ? (k.match(/^\s*(?:🗑\s*)?(Supprimer|Effacer|Retirer)/i) || [, "Supprimer"])[1] : "Valider";
    later(e, function (go) { dlg({ titre: titre, msg: k, oui: oui.charAt(0).toUpperCase() + oui.slice(1), non: "Annuler", rouge: del }, function (v) { if (v) { OKC[k] = 1; go(); } else stop(); }); });
    return false; };
  W.prompt = function (m, def) { if (off()) return NP.apply(W, arguments); var k = String(m == null ? "" : m), dv = def == null ? "" : String(def);
    if (/^\s*copie/i.test(k)) { dlg({ titre: "📋 " + k.replace(/\s*:\s*$/, ""), champ: { val: dv, multi: dv.length > 60 || /\n/.test(dv), ro: true }, oui: "📋 Copier", non: "Fermer", copie: true }, function () {}); return null; }
    if (Object.prototype.hasOwnProperty.call(PV, k)) return PV[k]; var e = cur(); if (!e) return NP.apply(W, arguments); if (open) return null;
    var code = /\bcode\b/i.test(k), num = !code && (/^\s*-?\d+([.,]\d+)?\s*$/.test(dv) || /combien|durée|minutes|nombre de|\(\d+ chiffres\)/i.test(k)), ln = +((k.match(/\((\d+) chiffres\)/) || [])[1] || 0);
    later(e, function (go) { var done = function (v) { if (v == null) { stop(); return; } PV[k] = String(v); go(); };
      if ((code || num) && W.epsPin) W.epsPin({ title: (code ? "🔑 " : "🔢 ") + k.replace(/\s*[:?]\s*$/, ""), letters: code && !/chiffres/i.test(k), len: ln || 0, min: 1, max: 40, noAuto: true, show: num || /nouveau/i.test(k) }).then(done);
      else dlg({ msg: k, champ: { val: dv }, oui: "Valider", non: "Annuler" }, done); });
    return null; };
  W.EPSDLG = { native: function () { return { alert: NA, confirm: NC, prompt: NP }; }, open: dlg, small: small };
  var reg = function () { try { if (W.EPSP && EPSP.app) EPSP.p({ id: "petits_gestes", sec: "Tablettes", label: "Petits gestes sans question (« ↩ Annuler » à la place) : débuts de question, un par ligne ; une suppression demande toujours confirmation", type: "list", def: SMALL0 }); } catch (e) {} };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reg); else setTimeout(reg, 0);
} catch (e) {} })();
/* 🔣 Icônes sobres et ✓ ~ ✗ en plus des couleurs (06/12/2026, demandes de l'enseignant : « moins d'émojis, des icônes simples d'une couleur »
   et « des formes en plus des couleurs vert / orange / rouge », lisibles par un élève daltonien ou au soleil) — toutes les pages qui chargent ce fichier.
   - Dans les boutons, onglets, segments, cartes et menus : chaque émoji connu de ICO est dessiné en pictogramme au trait, à la couleur du texte
     (masque SVG sur un <span class="eps-e">) ; l'émoji reste dans le texte, invisible (textContent inchangé : aucune appli à modifier, impression : émoji).
   - Partout dans la page : 🟢 → carré vert ✓, 🟠 → carré orange ~, 🔴 → carré rouge ✗, 🟡 → carré jaune ~ (<span class="eps-s">). ✅ et ❌ ont déjà leur forme.
   - Paramètres communs (section « Affichage ») : icones_sobres (1 / 0), formes_etats (1 / 0). window.EPS_NO_ICO = page sans ce traitement.
   - Un émoji absent de ICO reste tel quel : l'ajouter à ICO (tracé 24 × 24, trait de 2) plutôt que de le retirer des applis. */
(function () { try {
  if (window.EPS_NO_ICO || window.EPSICO) return;
  var pget = function (id, def) { try { var S = JSON.parse(localStorage.getItem("eps.param.v1") || "null"), I = (S && S.items) || {}, best = null; Object.keys(I).forEach(function (k) { var x = I[k]; if (k.slice(-id.length - 1) === "|" + id && x && !x.del && x.v != null && (!best || (x.u || 0) > (best.u || 0))) best = x; }); return best && isFinite(+best.v) ? +best.v : def; } catch (e) { return def; } };
  var ON_I = pget("icones_sobres", 1) !== 0, ON_S = pget("formes_etats", 1) !== 0;
  window.EPSICO = { on: ON_I, formes: ON_S };
  var reg = function () { try { if (window.EPSP && EPSP.app) { EPSP.p({ id: "icones_sobres", sec: "Affichage", label: "Icônes sobres d'une couleur à la place des émojis dans les boutons (1 = oui, 0 = émojis en couleur)", type: "number", def: 1 }); EPSP.p({ id: "formes_etats", sec: "Affichage", label: "Formes ✓ ~ ✗ sur les pastilles vert / orange / rouge (1 = oui, 0 = pastilles seules)", type: "number", def: 1 }); } } catch (e) {} };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reg); else setTimeout(reg, 0);
  if (!ON_I && !ON_S) return;
  var C = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }, R = function (x, y, w, h, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 1) + '"/>'; }, Pa = function (d) { return '<path d="' + d + '"/>'; };
  var BOOK = Pa("M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 1 2-2h13v2H6a2 2 0 0 1-2-2"), CAL = R(4, 5, 16, 16) + Pa("M4 10h16M8 3v4M16 3v4"), USER = C(12, 8, 4) + Pa("M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"),
    REP = Pa("M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"), EYE = Pa("M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z") + C(12, 12, 3),
    PIN = Pa("M12 21s-6-6.5-6-11a6 6 0 0 1 12 0c0 4.5-6 11-6 11z") + C(12, 10, 2), MAIL = R(3, 5, 18, 14) + Pa("M3 7l9 6 9-6"), MAG = C(10.5, 10.5, 6.5) + Pa("M15.5 15.5L21 21"),
    PHONE = R(7, 2, 10, 20, 2) + Pa("M11 18h2"), FLAG = Pa("M5 21V4M5 4h12l-2.5 4L17 12H5"), CAM = Pa("M3 8h4l2-3h6l2 3h4v12H3z") + C(12, 13.5, 3.5), HAND = Pa("M8 13V6a1.5 1.5 0 0 1 3 0v5M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V6a1.5 1.5 0 0 1 3 0v7c0 4.5-3 8-7 8-3 0-5-2-6-4.5L2.6 13a1.5 1.5 0 0 1 2.6-1.4L8 15"),
    MEGA = Pa("M3 10v4h3l9 5V5l-9 5zM18.5 9a4 4 0 0 1 0 6"), DOC = Pa("M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6"), FOLD = Pa("M3 6h6l2 2h10v11H3z"), RULER = Pa("M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"),
    GEAR = C(12, 12, 3) + C(12, 12, 7.5) + Pa("M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"),
    SUN = C(12, 12, 4) + Pa("M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"), MIC = R(9, 3, 6, 11, 3) + Pa("M5 11a7 7 0 0 0 14 0M12 18v3"),
    NO = C(12, 12, 9) + Pa("M5.6 5.6l12.8 12.8"), TROPHY = Pa("M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5v4h-5z"),
    SPARK = Pa("M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"), PEN = Pa("M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"),
    CHAT = Pa("M4 4h16v12H9l-5 4z"), BAR = Pa("M4 20h16M7 20v-6M12 20V8M17 20v-10"), LOCK = R(5, 11, 14, 10) + Pa("M8 11V7a4 4 0 0 1 8 0v4");
  var ICO = {
    "🖨": Pa("M6 9V3h12v6M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2M6 14h12v7H6z"), "📋": Pa("M9 3h6v4H9zM9 5H5v16h14V5h-4M8 12h8M8 16h6"), "🗑": Pa("M4 7h16M10 7V4h4v3M6 7l1 14h10l1-14M10 11v6M14 11v6"),
    "📄": DOC, "📃": DOC, "🗒": DOC, "📥": Pa("M12 3v12M7 10l5 5 5-5M4 17v4h16v-4"), "📤": Pa("M12 15V3M7 8l5-5 5 5M4 17v4h16v-4"),
    "👥": C(9, 8, 3.5) + Pa("M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14c2.2.8 3.6 3.2 3.6 6"), "👤": USER, "🧑": USER,
    "✨": SPARK, "✏": PEN, "✍": PEN, "📝": Pa("M13 3H5v18h14v-8M9 13h4M9 17h6M17 2l4 4-7 7h-4V9z"), "📅": CAL, "🗓": CAL, "📆": CAL,
    "🗺": Pa("M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"), "📚": Pa("M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.2l3.9-1 3.1 15.5-3.9 1z"), "📊": BAR, "📈": Pa("M3 17l6-6 4 4 8-8M15 7h6v6"), "📉": Pa("M3 7l6 6 4-4 8 8M15 17h6v-6"),
    "👁": EYE, "👀": EYE, "🎲": R(4, 4, 16, 16, 3) + C(8.5, 8.5, .6) + C(15.5, 15.5, .6) + C(12, 12, .6) + C(15.5, 8.5, .6) + C(8.5, 15.5, .6), "💾": Pa("M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7"),
    "🎯": C(12, 12, 9) + C(12, 12, 5) + C(12, 12, 1), "⏱": C(12, 13, 8) + Pa("M12 13V9M10 2h4M12 2v3M19 6l1.5-1.5"), "⏲": C(12, 13, 8) + Pa("M12 13V9M10 2h4"), "⏰": C(12, 13, 8) + Pa("M12 9v4l2 2M5 3L2 6M19 3l3 3"),
    "⚙": GEAR, "🔧": Pa("M14.5 6.5a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8M3 21l6-6M9.5 9.5L4 4"), "🛠": Pa("M14.5 6.5a4 4 0 0 0 5 5L12 19l-3-3zM3 21l5-5M4 4l6 6"),
    "🎛": Pa("M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4"), "🔒": LOCK, "🔐": LOCK, "🔓": R(5, 11, 14, 10) + Pa("M8 11V7a4 4 0 0 1 7.6-1.7"),
    "🏁": FLAG, "🚩": FLAG, "⏹": R(6, 6, 12, 12), "⏸": Pa("M8 5v14M16 5v14"), "📍": PIN, "📌": PIN, "📱": PHONE, "📲": PHONE + Pa("M2 9l3 3-3 3"), "➕": Pa("M12 5v14M5 12h14"),
    "🧩": Pa("M10 4.5a2 2 0 0 1 4 0V6h4v4h-1.5a2 2 0 0 0 0 4H18v4h-4v-1.5a2 2 0 0 0-4 0V18H6v-4H4.5a2 2 0 0 1 0-4H6V6h4z"), "🔁": REP, "🔄": REP, "🔃": REP, "♻": REP,
    "🔥": Pa("M12 22c4 0 7-3 7-7 0-5-5-7-4.5-12C11 5 9 8 9 11c-1-.7-2-2-2-3.8C5 9.2 5 12 5 15c0 4 3 7 7 7z"), "📡": C(12, 12, 1.5) + Pa("M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"),
    "🛰": C(12, 12, 1.5) + Pa("M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7"), "📷": CAM, "📸": CAM, "🎥": R(2, 7, 14, 11, 2) + Pa("M16 11l6-3v9l-6-3"), "📹": R(2, 7, 14, 11, 2) + Pa("M16 11l6-3v9l-6-3"),
    "📣": MEGA, "📢": MEGA, "🙋": HAND, "✋": HAND, "⭐": Pa("M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"), "🧭": C(12, 12, 9) + Pa("M15.5 8.5l-2 5-5 2 2-5z"),
    "📘": BOOK, "📗": BOOK, "📙": BOOK, "📕": BOOK, "📓": BOOK, "📒": BOOK, "📔": BOOK, "📖": Pa("M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"),
    "📜": Pa("M7 3h11a2 2 0 0 1 2 2v2h-4M7 3a2 2 0 0 0-2 2v13a3 3 0 0 0 3 3h9a2 2 0 0 0 2-2V7M9 9h6M9 13h6M9 17h4"), "📐": RULER, "📏": RULER,
    "🧪": Pa("M9 3h6M10 3v7l-5 9a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2l-5-9V3M7.5 15h9"), "🌐": C(12, 12, 9) + Pa("M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"), "🌍": C(12, 12, 9) + Pa("M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"),
    "🗂": FOLD + Pa("M3 10h18"), "📂": FOLD, "📁": FOLD, "👍": Pa("M7 11v10H3V11zM7 11l4-8a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.4 7a2 2 0 0 1-2 1.7H7"),
    "⌨": R(2, 6, 20, 12, 2) + Pa("M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"), "📩": MAIL, "✉": MAIL, "📧": MAIL, "📨": MAIL,
    "🏫": Pa("M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5M12 5V2h3"), "🏠": Pa("M3 11l9-8 9 8M5 9v12h14V9M10 21v-6h4v6"), "🔑": C(7.5, 15.5, 4.5) + Pa("M10.7 12.3L20 3M17 6l3 3M14.5 8.5l2 2"),
    "❤": Pa("M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"), "💬": CHAT, "🗨": CHAT, "💡": Pa("M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"),
    "🗜": Pa("M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"), "🎬": R(3, 9, 18, 12) + Pa("M3 9l1.5-5 16 0L19 9M9 4l-1.5 5M15 4l-1.5 5"), "⚠": Pa("M12 3l10 18H2zM12 10v5M12 18v.01"),
    "🔀": Pa("M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"), "🔳": R(3, 3, 7, 7) + R(14, 3, 7, 7) + R(3, 14, 7, 7) + Pa("M14 14h3v3M21 14v7h-4"), "🔗": Pa("M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"),
    "📎": Pa("M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"), "⚡": Pa("M13 2L4 14h7l-1 8 9-12h-7z"),
    "🎭": Pa("M3 4h10v6a5 5 0 0 1-10 0zM6 8h.01M10 8h.01M6.5 12c1 .8 2 .8 3 0M14 8h7v5a5 5 0 0 1-6 4.9"), "🏷": Pa("M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01"),
    "🥋": Pa("M3 10h18M3 14h18M9 10l-3 10M15 10l3 10"), "🤖": R(4, 8, 16, 12, 2) + Pa("M12 4v4M9 13v.01M15 13v.01M9 17h6"), "🏟": Pa("M3 9c0-2 4-4 9-4s9 2 9 4v6c0 2-4 4-9 4s-9-2-9-4zM3 9c0 2 4 4 9 4s9-2 9-4"),
    "🔎": MAG, "🔍": MAG, "🔤": Pa("M3 18l4-12 4 12M4.5 14h5M14 12h4a2 2 0 0 1 0 4h-4V8h3a2 2 0 0 1 0 4"), "👣": Pa("M7 4c2 0 2 6 1 8H5C4 9 5 4 7 4zM5 14h3v2a1.5 1.5 0 0 1-3 0zM17 8c-2 0-2 6-1 8h3c1-3 0-8-2-8zM16 18h3v2a1.5 1.5 0 0 1-3 0z"),
    "🧹": Pa("M15 3l-4 9M6 13h9l3 8H3zM8 17v4M12 17v4"), "🏆": TROPHY, "📦": Pa("M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"), "🤝": Pa("M2 12l4-4 4 2 3-2 4 1 5 5-5 5-3-3-3 3-5-5"), "🥏": '<ellipse cx="13" cy="11" rx="8.5" ry="4.2" transform="rotate(-18 13 11)"/><ellipse cx="13" cy="11" rx="4" ry="1.8" transform="rotate(-18 13 11)"/>' + Pa("M3 18.5l3.5-1.6M5.5 21.5l3.5-1.6"), "🤾": C(15, 5, 2) + Pa("M4 13l5-4 4 2 4-3M13 11l-2 5 3 5M11 16l-5 2") + C(5.5, 7, 1.6),
    "⚖": Pa("M12 3v18M7 21h10M4 7h16M7 7l-3 6a3 3 0 0 0 6 0zM17 7l-3 6a3 3 0 0 0 6 0z"), "🚀": Pa("M12 15l-3-3c1-5 5-9 11-9 0 6-4 10-9 11zM9 12H5l2-4h4M12 15v4l4-2v-4M6 16c-1.5 1-2 5-2 5s4-.5 5-2"),
    "🎵": Pa("M9 18V5l11-2v13") + C(6, 18, 3) + C(17, 16, 3), "🎶": Pa("M9 18V5l11-2v13") + C(6, 18, 3) + C(17, 16, 3), "🚫": NO, "⛔": NO, "🏦": Pa("M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18M12 3l9 5H3z"),
    "🎤": MIC, "🎙": MIC, "🔊": Pa("M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"), "🔇": Pa("M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"), "🔔": Pa("M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"),
    "🩹": Pa("M4.5 14.5l10-10a3.5 3.5 0 0 1 5 5l-10 10a3.5 3.5 0 0 1-5-5zM10 10h.01M14 14h.01M12 12h.01"), "🎨": Pa("M12 3a9 9 0 0 0 0 18c1 0 2-1 1.5-2s0-2 1.5-2h2a4 4 0 0 0 4-4c0-5.5-4-10-9-10zM7.5 11h.01M12 7.5h.01M16.5 11h.01"),
    "⏳": Pa("M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"), "⌛": Pa("M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"),
    "🏋": Pa("M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"), "🛡": Pa("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"), "🖥": R(3, 4, 18, 12) + Pa("M8 20h8M12 16v4"), "💻": R(4, 5, 16, 11) + Pa("M2 19h20"),
    "🌙": Pa("M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z"), "☀": SUN, "🔆": SUN, "🧰": Pa("M3 9h18v11H3zM8 9V5h8v4M3 14h18"), "🎓": Pa("M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6"),
    "🏃": C(14, 4, 2) + Pa("M6 21l3.5-6 3 2.5 1.5-6 3 3h3M8 10l4-3 2.5 3"), "🚶": C(13, 4, 2) + Pa("M10 21l2-7 3 3v4M12 14l1-6-3 2-1 3M13 8l3 3h2"), "🧮": R(3, 3, 18, 18) + Pa("M3 9h18M3 15h18M7 6h.01M10 6h.01M14 12h.01M17 12h.01M7 18h.01"),
    "💯": Pa("M4 7l2-1v12M10 12a2.5 6 0 1 0 0 .01M17 12a2.5 6 0 1 0 0 .01"), "🆕": R(2, 6, 20, 12, 2) + Pa("M6 15V9l4 6V9M14 9h-1v6h1M13 12h1"), "🔣": Pa("M4 6h6M7 6v10M14 8a3 3 0 1 1 3 3l-2 3h5"),
    "📶": Pa("M4 20v-3M9 20v-7M14 20V9M19 20V4"), "🧲": Pa("M5 3v9a7 7 0 0 0 14 0V3h-4v9a3 3 0 0 1-6 0V3zM5 7h4M15 7h4"), "🧺": Pa("M3 10h18l-2 10H5zM7 10l3-6M17 10l-3-6M9 14v3M15 14v3"),
    "🪄": Pa("M4 20L16 8M14 4v2M18 8h2M17 5l1.5-1.5M19 3l-1 1"), "🗃": Pa("M3 4h18v5H3zM5 9v11h14V9M10 13h4"), "🧷": Pa("M7 18a3 3 0 0 1-3-3c0-1.7 1.3-3 3-3h10a3 3 0 0 1 0 6H9l9-12"),
    "🔙": Pa("M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3"), "↪": Pa("M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3")
  };
  var SH = { "🟢": ["#1D8A4A", "✓", "#fff"], "🟠": ["#D97706", "~", "#fff"], "🔴": ["#C62828", "✗", "#fff"], "🟡": ["#E2B100", "~", "#14171C"] };
  var KI = Object.keys(ICO), KS = Object.keys(SH), ix = {}; KI.forEach(function (k, i) { ix[k] = i; });
  var esR = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var RI = new RegExp("(" + KI.slice().sort(function (a, b) { return b.length - a.length; }).map(esR).join("|") + ")️?", "g"), RS = new RegExp("(" + KS.map(esR).join("|") + ")", "g");
  var mk = function (inner) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>") + '")'; };
  var css = "@media screen{" + (ON_I ? ".eps-e{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;flex:none;font-style:normal;text-decoration:none}.eps-e>.eps-et{display:inline-block;width:0;height:0;overflow:hidden;opacity:0;font-size:1px;line-height:0}" +
      KI.map(function (k, i) { return '.eps-e[data-i="' + i + '"]{--m:' + mk(ICO[k]) + "}"; }).join("") : "") +
    (ON_S ? ".eps-s{display:inline-block;position:relative;width:1.05em;height:1.05em;border-radius:3px;vertical-align:-.16em;background:var(--c);flex:none;-webkit-print-color-adjust:exact;print-color-adjust:exact}.eps-s>.eps-et{display:inline-block;width:0;height:0;overflow:hidden;opacity:0;font-size:1px;line-height:0}.eps-s::after{content:attr(data-g);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--t);font:900 .8em/1 system-ui,sans-serif}" : "") + "}";
  var st = document.createElement("style"); st.id = "eps-ico-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var SEL = "button,[role=button],[role=tab],[role=menuitem],summary,.epst-card,.epst-nav span,a.btn,a.lc-b,label.btn";
  var NOT = "textarea,input,select,option,script,style,svg,title,[contenteditable],.eps-e,.eps-s,.eps-k,[data-eps-emoji],.epp,#eps-dlg textarea";
  var hasI = function (t) { RI.lastIndex = 0; return RI.test(t); }, hasS = function (t) { RS.lastIndex = 0; return RS.test(t); };
  function wrap(tn, iconMode) { var v = tn.nodeValue, re = new RegExp(iconMode && ON_S ? "(" + RI.source + "|" + RS.source + ")" : iconMode ? RI.source : RS.source, "g"), m, last = 0, f = document.createDocumentFragment(), n = 0;
    while ((m = re.exec(v))) { var e = m[0], base = e.replace(/️$/, ""), s; if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index)));
      if (SH[base] && ON_S) { s = document.createElement("span"); s.className = "eps-s"; s.setAttribute("data-g", SH[base][1]); s.style.cssText = "--c:" + SH[base][0] + ";--t:" + SH[base][2]; }
      else if (ix[base] != null && iconMode) { s = document.createElement("span"); s.className = "eps-e"; s.setAttribute("data-i", ix[base]); }
      if (s) { var t = document.createElement("span"); t.className = "eps-et"; t.textContent = e; s.appendChild(t); f.appendChild(s); n++; } else f.appendChild(document.createTextNode(e));
      last = m.index + e.length; }
    if (!n) return; if (last < v.length) f.appendChild(document.createTextNode(v.slice(last))); tn.parentNode.replaceChild(f, tn); }
  function walk(root, iconMode) { if (!root || !root.ownerDocument && root !== document) return; var L = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentElement; if (!p || p.closest(NOT)) return NodeFilter.FILTER_REJECT; var v = n.nodeValue; return v && ((iconMode && ON_I && hasI(v)) || (ON_S && hasS(v))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    while (w.nextNode()) L.push(w.currentNode); L.forEach(function (n) { if (n.parentNode) wrap(n, iconMode && ON_I && !!(n.parentElement.closest(SEL))); }); }
  /* 🔘 Touches en relief de l'enseignant (07/12/2026, images icones/*.webp) : logo de l'activité (bandeau, écran « Choisis ta classe »), ressources de cet écran et titres dont le mot est reconnu (TKL).
     Même principe que .eps-e : le texte de l'émoji reste dans la page (recherches, impression), seul l'affichage change. Suit le réglage icones_sobres. Nouvelle touche : image dans icones/, ligne dans TKL, nom dans /sw.js et les SHARED des autres sw.js. */
  var TKB = (function () { try { return new URL("icones/", document.currentScript.src).href; } catch (e) { return "/eps-autonomie-numerique/icones/"; } })(),
    TKA = { volley: "volley_ball", badminton: "badminton", basket: "basket_ball", biathlon: "biathlon", natation: "natation", tennistable: "tennis_de_table", handball: "handball", ultimate: "ultimate", crosstraining: "cross_training", escalade: "escalade", acrosport: "acrosport", danse: "danse", step: "step", relais: "relais_vitesse", ccf: "ccf", orientation: "course_orientation", "co-eval": "co_course", terrain: "pose_des_balises" }[(location.pathname.match(/\/eps-autonomie-numerique\/([^\/]+)\//) || [])[1]] || "",
    TKL = [[/^coachs?\b(?! virtuel)/i, "coach"], [/^(arbitr|règles)/i, "arbitre"], [/^(observ|j'observe)/i, "observateur"], [/^(installation et )?échauffement/i, "echauffement"], [/^matchs?\b/i, "matchs"], [/^partenaires? en or/i, "partenaire_en_or"],
      [/^(groupes?\b|équipes?\b|qui utilise|niveaux? (&|et|\/) )/i, "groupes"], [/^(évalu|auto-?évalu)/i, "evaluation"], [/^(ma leçon|leçons?\b|séquence)/i, "sequence"], [/^situations?\b/i, "situations"], [/^(chrono|minuteur|métronome)/i, "chrono"], [/^suivi\b/i, "suivi_lecon"],
      [/^(mon )?bilans?\b/i, "bilan"], [/^(élèves dispens|dispens|inaptitude)/i, "dispenses"], [/^rangement/i, "rangement"], [/^tournoi/i, "tournoi"], [/^quiz/i, "quiz"], [/^(mon )?carnet/i, "carnet_eleve"], [/^culture/i, "guide"], [/^(planche tactique|systèmes? de jeu)/i, "planche_tactique"], [/^(fiches techniques|les pas\b|bibliothèque d'exercices)/i, "@"]],
    TKS = "h1,h2,h3,h4,.tile,.cbc,.epsg-c b,.epsg-r i,#lc-on b", TKR = null;
  try { TKR = new RegExp("^\\s*((?![▶◀✓✔✅❌✖⚠⬜⬛🟢🟠🔴🟡])\\p{Extended_Pictographic}(?:\\uFE0F|\\u200D\\p{Extended_Pictographic})*)\\s*", "u"); } catch (e) {}
  var tkKey = function (t) { t = String(t || "").replace(/’/g, "'").trim(); for (var i = 0; i < TKL.length; i++) if (TKL[i][0].test(t)) return TKL[i][1] === "@" ? TKA : TKL[i][1]; return ""; };
  function touches(root) { if (!ON_I || !TKR) return; var L = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) if (TKR.test(n.nodeValue)) L.push(n);
    L.forEach(function (n) { var p = n.parentElement; if (!p || p.closest(NOT) || !p.closest(TKS)) return; var m = n.nodeValue.match(TKR), r = p.closest(".epsg-r"), k = tkKey(r ? ((r.querySelector(":scope>span") || r).firstChild || r).textContent : n.nodeValue.slice(m[0].length)) || (m[1] === "🧢" ? "coach" : ""); if (!k) return;
      var s = document.createElement("span"), t = document.createElement("span"); s.className = "eps-k"; s.setAttribute("data-k", k); s.style.setProperty("--k", 'url("' + TKB + k + '.webp")'); t.className = "eps-et"; t.textContent = m[1]; s.appendChild(t);
      p.insertBefore(s, n); n.nodeValue = n.nodeValue.slice(m[0].length) ? " " + n.nodeValue.slice(m[0].length) : ""; if (r) p.classList.add("tk"); }); }
  function proc(el) { if (!el || el.nodeType !== 1 || el.closest(NOT)) return;
    try { touches(el); } catch (e) {}
    if (ON_S) walk(el, false);
    if (ON_I) { var c = el.closest(SEL); if (c) walk(c, true); else if (el.querySelectorAll) el.querySelectorAll(SEL).forEach(function (b) { if (!b.closest(NOT)) walk(b, true); }); } }
  function unwrapStale(tn) { var p = tn.parentElement; if (!p || !p.classList.contains("eps-et")) return false; var w = p.parentElement; if (!w || !w.parentNode) return false;
    var nt = document.createTextNode(p.textContent); w.parentNode.replaceChild(nt, w); return nt; }
  if (ON_I) { var tkc = document.createElement("style"), U = function (k) { return 'url("' + TKB + k + '.webp") center/contain no-repeat'; }; tkc.id = "eps-k-css";
    tkc.textContent = "@media screen{.eps-k{display:inline-block;width:1.55em;height:1.6em;margin:-.3em .08em -.3em 0;vertical-align:-.16em;position:relative;top:-.1em;background:var(--k) center/contain no-repeat;flex:none;filter:drop-shadow(0 0 .5px #8592a8) drop-shadow(0 1px 1.5px #3a4a6440)}.tile .eps-k{width:1.25em;height:1.3em;margin-right:0}.eps-k>.eps-et{display:inline-block;width:0;height:0;overflow:hidden;opacity:0;font-size:1px;line-height:0}" +
      ".epsg-r i{flex:none;display:grid;place-items:center;width:46px;height:48px;font-size:19px;color:#3F4F63;background:" + U("vierge") + ";filter:drop-shadow(0 1px 2px #3a4a6440);padding-bottom:4px}.epsg-r i.tk{background:none;filter:none;padding:0}.epsg-r i .eps-k{width:46px;height:48px;margin:0}" +
      (TKA ? ".epsg .epsg-ic{background:" + U(TKA) + "!important;border-radius:0!important;width:50px;height:52px}.epsg-ic svg{visibility:hidden}header .ei,.ebar .ei{background:" + U(TKA) + "!important;border-radius:0!important;box-shadow:none!important}header .ei>svg,.ebar .ei>svg{visibility:hidden}header svg.mk{background:" + U(TKA) + "!important;border-radius:0!important}header svg.mk>*{display:none}" +
        ".eps-1t>i{width:27px!important;height:28px!important;background:" + U(TKA) + "!important;border-radius:0!important}" : "") + "}"; (document.head || document.documentElement).appendChild(tkc); }
  var mo = new MutationObserver(function (M) { M.forEach(function (m) {
      if (m.type === "characterData") { var t = m.target, nt = unwrapStale(t); var pe = (nt || t).parentElement; if (pe) proc(pe); return; }
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1) proc(n); else if (n.nodeType === 3 && n.parentElement) { if (n.parentElement.classList.contains("eps-et")) return; proc(n.parentElement); } }); }); });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true }); /* dès la tête de la page : les éléments posés pendant la lecture de la page sont traités avant l'affichage */
  var go = function () { try { proc(document.body); } catch (e) {} };
  if (document.body) go(); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  window.EPSICO.scan = function (el) { proc(el || document.body); }; window.EPSICO.list = KI;
} catch (e) { try { console.warn(e); } catch (x) {} } })();
window.epsPin = window.epsPinCommon = (function () {
function epsPin(o){o=o||{};return new Promise(function(res){
  if(!document.getElementById("epp-css")){var st=document.createElement("style");st.id="epp-css";st.textContent=
  ".epp{position:fixed;inset:0;z-index:2147483600;background:rgba(20,22,27,.94);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-user-select:none;user-select:none;touch-action:manipulation}"+
  ".epp *{-webkit-tap-highlight-color:transparent;box-sizing:border-box}"+
  ".epp-b{width:100%;max-width:380px;color:#fff;text-align:center}"+
  ".epp .epp-b h3{margin:0 0 6px;font-size:22px;font-weight:800;color:#fff;background:none;border:0;padding:0;text-transform:none;letter-spacing:0}.epp .epp-t{margin:0 0 10px;font-size:15px;color:#fff;opacity:.75;line-height:1.35}"+
  ".epp-d{display:flex;justify-content:center;gap:12px;min-height:22px;margin:16px 0 6px;flex-wrap:wrap}.epp-d i{width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.6)}.epp-d i.f{background:#fff;border-color:#fff}"+
  ".epp-d.v{font:800 30px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;color:#fff;min-height:40px;word-break:break-all}"+
  ".epp-e{min-height:22px;margin:4px 0 10px;color:#ff8a7a;font-weight:700;font-size:15px}"+
  ".epp-k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}"+
  ".epp-k.l{grid-template-columns:repeat(10,1fr);gap:5px}"+
  ".epp-k button,.epp-a button{border:0;border-radius:16px;background:rgba(255,255,255,.12);color:#fff;font:700 26px system-ui,sans-serif;height:64px;padding:0;outline:none;transition:none;-webkit-appearance:none;appearance:none}"+
  ".epp-k.l button{height:48px;font-size:18px;border-radius:10px}.epp-k button.w{grid-column:span 2;font-size:15px}.epp-k.l button.w{grid-column:span 3}"+
  ".epp-k button:active,.epp-k button:focus,.epp-k button:hover{background:rgba(255,255,255,.12)}.epp-k button.x,.epp-k button.x:active{background:transparent;font-size:15px}"+
  ".epp-a{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}.epp-a button{font-size:17px;height:54px}.epp-a .ok{background:#2E9E5B}.epp-a .ok[disabled]{opacity:.4}"+
  "@keyframes epp-s{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}.epp-d.s{animation:epp-s .25s 2}";
  document.head.appendChild(st)}
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}catch(e){}
  var v=String(o.value||""),lt=!!o.abc,up=!!o.up,busy=false,len=o.len||0,min=o.min||(len||4),el=document.createElement("div");el.className="epp";
  el.innerHTML='<div class="epp-b" role="dialog" aria-label="Code"><h3></h3><p class="epp-t"></p><div class="epp-d" aria-hidden="true"></div><div class="epp-e" aria-live="polite"></div><div class="epp-k"></div><div class="epp-a"><button type="button" class="no">Annuler</button><button type="button" class="ok">Valider</button></div></div>';
  el.querySelector("h3").textContent=o.title||"🔒 Code enseignant";var tx=el.querySelector(".epp-t");tx.textContent=o.text||"";if(!o.text)tx.style.display="none";
  var D=el.querySelector(".epp-d"),E=el.querySelector(".epp-e"),K=el.querySelector(".epp-k"),OK=el.querySelector(".ok");if(len)OK.style.display="none",el.querySelector(".epp-a").style.gridTemplateColumns="1fr";
  function dots(){if(o.show){D.className="epp-d v";D.textContent=v||"\u00a0";OK.disabled=v.length<min;return}var n=Math.max(len,v.length,len?0:min),h="";for(var i=0;i<n;i++)h+='<i class="'+(i<v.length?"f":"")+'"></i>';D.innerHTML=h;OK.disabled=v.length<min}
  function keys(){var h="";if(!lt){"123456789".split("").forEach(function(c){h+='<button type="button" data-k="'+c+'">'+c+"</button>"});h+=o.letters?'<button type="button" class="x" data-m="1">ABC</button>':"<span></span>";h+='<button type="button" data-k="0">0</button><button type="button" class="x" data-b="1" aria-label="Effacer">⌫</button>';K.className="epp-k"}
  else{"AZERTYUIOPQSDFGHJKLMWXCVBN-_.!".split("").forEach(function(c){var d=/[A-Z]/.test(c)?(up?c:c.toLowerCase()):c;h+='<button type="button" data-k="'+d+'">'+d+"</button>"});h+=(o.space?'<button type="button" class="x" data-k=" " aria-label="Espace">␣</button>':"")+'<button type="button" class="x w" data-u="1">'+(up?"⇩ abc":"⇧ ABC")+'</button><button type="button" class="x w" data-m="1">123</button><button type="button" data-k="@">@</button><button type="button" class="x w" data-b="1" aria-label="Effacer">⌫</button>';K.className="epp-k l"}
  K.innerHTML=h}
  function close(r){document.removeEventListener("keydown",kd,true);el.remove();res(r)}
  function fail(m){E.textContent=m||"Code incorrect.";v="";dots();D.classList.remove("s");void D.offsetWidth;D.classList.add("s")}
  function submit(){if(busy||v.length<min)return;var val=v;if(!o.check)return close(val);busy=true;Promise.resolve(o.check(val)).then(function(r){busy=false;if(r===true)close(val);else fail(typeof r=="string"?r:"")},function(){busy=false;fail("Vérification impossible.")})}
  function add(c){if(busy)return;E.textContent="";if(v.length>=(len||o.max||40))return;v+=c;dots();if(len&&v.length===len)setTimeout(submit,120);else if(!len&&o.check&&!o.noAuto&&v.length===4){var tv=v;Promise.resolve().then(function(){return o.check(tv)}).then(function(r){if(r===true&&document.body.contains(el))close(tv)},function(){})}}/* code à 4 caractères : essayé tout seul, sans « Valider » */
  function bs(){if(busy)return;v=v.slice(0,-1);dots()}
  K.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;e.preventDefault();b.blur();if(b.dataset.k)add(b.dataset.k);else if(b.dataset.b)bs();else if(b.dataset.u){up=!up;keys()}else if(b.dataset.m){lt=!lt;keys()}});
  el.querySelector(".no").onclick=function(){close(null)};OK.onclick=submit;
  function kd(e){if(!document.body.contains(el))return;var k=e.key;if(/^[0-9]$/.test(k)||(o.letters&&/^[a-zA-Z@._!-]$/.test(k)))add(k);else if(k==="Backspace")bs();else if(k==="Enter")submit();else if(k==="Escape")close(null);else return;e.preventDefault();e.stopPropagation()}
  document.addEventListener("keydown",kd,true);
  if(o.err)E.textContent=o.err;keys();dots();document.body.appendChild(el)})}
return epsPin; })();
/* EPS – Autonomie et numérique : listes de classes communes à toutes les applications.
   Chargé de façon SYNCHRONE en haut de chaque application (avant son propre script), pour que
   les classes importées ailleurs (accueil, autre appli, autre tablette) soient déjà dans ses données à l'ouverture.

   Stockage commun : localStorage « eps.lists.v1 » = {items:{id:{id,nom,old,el:[« Prénom Nom »],st:{nkey:[prénom,nom]},rm:[nkey],ts}},
     pend, since, app, snap:{"app|classe":[nkey]}, skip:{"app|classe":1}}  (items partagés entre tablettes : enregistrements « lst|id »).
   - EPSL.apply(app) : ajoute dans l'appli les classes et élèves des listes communes (jamais de doublon) ;
     retire les élèves supprimés de la liste commune (rm) seulement s'ils n'ont encore aucune donnée.
   - EPSL.collect() (appelé par eps-home.js) : ce qui a été importé / ajouté / supprimé dans une appli remonte dans les listes communes.
   Applis : esc (Escalade), rel (Relais), vol (Volley), bad (Badminton), dan (Danse). OrienRun (IndexedDB) et Acrosport sont gérés à part. */
/* 🧪 SIMULATION (bac à sable, eps-home.js) : tant que « eps.sim.v1 » existe sur la tablette, rien ne part vers Google
   (script commun, Google Sheets d'Acrosport, scripts d'OrienRun et de CO-Éval) ; seules les demandes à Claude passent. */
(function () {
  var on = false; try { on = !!localStorage.getItem("eps.sim.v1"); } catch (e) {}
  window.EPS_SIM = on; if (!on) return;
  var G = /script\.google(usercontent)?\.com|docs\.google\.com|googleapis\.com/;
  function ok(u, body) { u = String(u || ""); if (!G.test(u)) return true;
    if (/[?&](ai|aiget)=/.test(u) && !/[?&](pull|bil)=/.test(u)) return true; /* Claude (lecture seule) */
    var b = typeof body === "string" ? body : ""; return /"(lc|aiReq)"\s*:/.test(b) && !/"(sync|bil)"\s*:/.test(b); }
  var F = window.fetch; if (F) window.fetch = function (u, o) { var s = typeof u === "string" ? u : (u && u.url) || ""; if (!ok(s, o && o.body)) return Promise.reject(new TypeError("Simulation : partage coupé")); return F.apply(this, arguments); };
  var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this._simU = u; return XO.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function (b) { if (!ok(this._simU, b)) { var x = this; setTimeout(function () { try { x.dispatchEvent(new Event("error")); } catch (e) {} }, 0); return; } return XS.apply(this, arguments); };
  if (navigator.sendBeacon) { var SB = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = function (u, d) { return ok(u, d) ? SB(u, d) : true; }; }
  var D = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
  function blockS(el, v) { if (ok(v)) return false; setTimeout(function () { try { el.dispatchEvent(new Event("error")); } catch (e) {} }, 0); return true; }
  Object.defineProperty(HTMLScriptElement.prototype, "src", { get: D.get, set: function (v) { if (!blockS(this, v)) D.set.call(this, v); }, configurable: true });
  var SA = Element.prototype.setAttribute; Element.prototype.setAttribute = function (n, v) { if (this.tagName === "SCRIPT" && String(n).toLowerCase() === "src" && blockS(this, v)) return; return SA.apply(this, arguments); };
})();
/* « Vue élève » de l'espace enseignant (eps-shell.js) : l'appli est ouverte dans un cadre avec ?vue=eleve.
   Le mode enseignant y est ignoré (lecture du jeton enseignant neutralisée, aucune écriture), pour voir l'appli exactement comme un élève. */
(function () {
  if (!/[?&]vue=eleve\b/.test(location.search)) return;
  window.EPS_VUE_ELEVE = true;
  if (/[?&]libre=1\b/.test(location.search)) window.EPS_VUE_LIBRE = true; /* 🔓 mode libre : la tablette hors leçon (aucune leçon simulée) */
  if (/[?&]outils=1\b/.test(location.search)) { window.EPS_VUE_LIBRE = true; window.EPS_VUE_OUTILS = true; window.EPS_VUE_URL = location.href; /* gardée : certaines applis nettoient l'adresse */ } /* 🧩 outils à manipuler : classe fictive, puis la liste window.epsOutils de l'appli (eps-home.js outilsOpen) */
  var T = { "eps.teach.until": 1, "tpw": 1, "acro.tpw": 1 };
  try {
    var g = Storage.prototype.getItem, st = Storage.prototype.setItem;
    /* 👁 Vue élève = classe fictive (27/11/2026) : ce qui dit « quelle classe / quel groupe utilise cette tablette » reste dans le cadre
       (en mémoire), pour que la vue élève ne change jamais la classe en cours de la tablette ni celle des élèves. Tout le reste
       (résultats notés, groupes créés…) s'enregistre normalement, sur la classe fictive. « escalade.cf » : lu tel quel, écrit en mémoire. */
    if (/[?&]reel=1\b/.test(location.search)) return; /* ?vue=eleve&reel=1 : vue élève sur les vraies classes (tests automatiques) */
    var ISO = /^(ccf\.e|eps_bad_terrain|eps_volley_coach_v1|escalade\.cf|acro\.class|step_.*|bk_.*|bia_.*|hb_.*|ult_.*|ct_.*|eps\.lcwho\..*|eps\.gate\.last\..*)$/, RT = { "escalade.cf": 1 }, M = {}, rm = Storage.prototype.removeItem;
    Storage.prototype.getItem = function (k) { if (T[k]) return null; if (ISO.test(k)) return k in M ? M[k] : (RT[k] ? g.call(this, k) : null); return g.call(this, k); };
    /* 05/12/2026 (audit) : Badminton range sa classe affichée (cur, voie) dans ses données ; la 👁 vue élève y écrivait la classe fictive,
       que l'espace enseignant reprenait ensuite. Ces champs gardent leur valeur réelle quand le cadre enregistre. */
    var KEEP = { eps_badminton_v1: ["cur", "voie"] };
    Storage.prototype.setItem = function (k, v) { if (T[k]) return; if (ISO.test(k)) { M[k] = String(v); return; }
      if (KEEP[k]) { try { var o = JSON.parse(v), r = JSON.parse(g.call(this, k) || "null"); if (o && r && typeof o === "object") { KEEP[k].forEach(function (f) { if (f in r) o[f] = r[f]; }); v = JSON.stringify(o); } } catch (e) {} }
      return st.call(this, k, v); };
    Storage.prototype.removeItem = function (k) { if (ISO.test(k)) { if (RT[k]) M[k] = null; else delete M[k]; return; } return rm.call(this, k); };
  } catch (e) {}
})();
(function () {
  var KL = "eps.lists.v1";
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function nkey(s) { return norm(s).split(" ").filter(Boolean).sort().join(" "); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ld() { var v = jget(KL, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0, app: {} }; v.app = v.app || {}; v.pend = v.pend || {}; v.snap = v.snap || {}; v.skip = v.skip || {};
    /* 07/12/2026 : noms importés avec des guillemets (« Adriano" "MONIER », fichier CSV) → nettoyés à la lecture, partout */
    Object.keys(v.items).forEach(function (k) { var o = v.items[k]; if (o && o.el && o.el.some(function (f) { return /["“”]/.test(f); })) o.el = o.el.map(function (f) { return String(f).replace(/["“”]+/g, " ").replace(/\s+/g, " ").trim(); }); });
    return v; }
  function clsId(n) { var h = 5381, t = String(n).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " "); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return "n" + (h >>> 0).toString(36); }
  function h32v(t) { var h = 5381; t = String(t); for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function freeId(list, id) { return list.some(function (x) { return x.id === id; }) ? "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) : id; }
  function cap(w) { return w.toLowerCase().replace(/(^|[\s'-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function split(t) {
    var w = String(t).replace(/\s+/g, " ").trim().split(" "); if (!w[0]) return { prenom: "", nom: "" };
    var up = function (x) { return x.length > 1 && x === x.toUpperCase() && x !== x.toLowerCase(); };
    var i = 0; while (i < w.length - 1 && up(w[i])) i++;
    if (i > 0) return { nom: w.slice(0, i).join(" "), prenom: cap(w.slice(i).join(" ")) };
    if (w.length === 1) return { nom: "", prenom: w[0] };
    return { prenom: w[0], nom: w.slice(1).join(" ") };
  }
  function full(e) { return ((e.prenom || "") + " " + (e.nom || "")).replace(/\s+/g, " ").trim(); }
  /* les élèves ne voient jamais la classe fictive (demande de l'enseignant, 27/11/2026) : EPSL.items() la retire hors du mode enseignant,
     sauf dans la 👁 Vue élève et en 🧪 simulation. (La reprise des listes dans les applis, apply(), n'est pas concernée.) */
  function eleveSeul() { if (window.EPS_VUE_ELEVE || window.EPS_SIM) return false; try { if (typeof window.epsIsTeacher === "function" && window.epsIsTeacher()) return false; } catch (e) {}
    try { if (document.documentElement.classList.contains("eps-teach")) return false; return !(+localStorage.getItem("eps.teach.until") > Date.now()); } catch (e) { return true; } }
  function items(v) { return Object.keys(v.items).map(function (k) { return v.items[k]; }).filter(function (o) { return o && !o.del && o.nom; }); }
  function people(o) { var st = o.st || {}; return (o.el || []).map(function (f) { var s = st[nkey(f)], p = s ? { prenom: s[0], nom: s[1] } : split(f); p.full = f; p.k = nkey(f); return p; }); }
  function same(o, n) { return norm(n) === norm(o.nom) || (o.old && norm(n) === norm(o.old)); }
  function isDefault(c, nm) { return nm === "Ma classe" && !(c.eleves || []).length; }
  function hasEv(e) { return e && e.ev && Object.keys(e.ev).length > 0; }
  function anyEv(c) { return (c.eleves || []).some(hasEv); }
  function nonEmpty(o) { return o && (Array.isArray(o) ? o.length : Object.keys(o).length) > 0; }
  /* la classe fictive est dans toutes les applis (29/11/2026 : retirée d'une activité, la 👁 vue élève et l'aperçu d'Escalade retombaient sur une vraie classe) */
  function offFor(o, app) { return !!(o && (o.del || (!o.demo && (o.off || []).indexOf(app) >= 0))); }

  /* description de chaque appli : où sont ses classes, comment lire / ajouter / retirer un élève */
  var APPS = {
    esc: { key: "escalade.cl", list: function (d) { return d || []; }, nom: "nom",
      names: function (c) { return (c.el || []).map(function (n) { return { full: n }; }); },
      make: function (L, o) { return { id: freeId(L, clsId(o.nom)), nom: o.nom, el: [] }; },
      add: function (c, p) { c.el.push(p.full); }, del: function (c, k) { c.el = c.el.filter(function (n) { return nkey(n) !== k; }); },
      data: function (c) { var R = jget("escalade.r", []) || []; return R.some(function (r) { return r && (r.cl || "") === c.nom; }); },
      /* Escalade range ses grimpes sous le nom écrit : l'écriture corrigée suit (la synchro d'Escalade voit le changement et l'envoie) */
      ren: function (c, was, neu) { var R = jget("escalade.r", null); if (!Array.isArray(R)) return; var n = 0; R.forEach(function (r) { if (r && r.el === was && (r.cl || "") === c.nom) { r.el = neu; n++; } }); if (n) jset("escalade.r", R); } },
    rel: { key: "relais-vitesse-data-v3", list: function (d) { return d && d.classes || []; }, nom: "name", init: function () { return { classes: [], cur: null }; },
      names: function (c) { return (c.eleves || []).map(function (e) { return { full: full(e), prenom: e.prenom, nom: e.nom }; }); },
      make: function (L, o) { return { id: freeId(L, clsId(o.nom)), name: o.nom, eleves: [], groupes: [], courses: [], lecons: [], curg: "all" }; },
      add: function (c, p) { var id = Math.max.apply(null, [-1].concat(c.eleves.map(function (e) { return +e.id || 0; }))) + 1;
        c.eleves.push({ id: id, nom: p.nom, prenom: p.prenom, ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0, orig: { ea: [null, null, null], ma: 0, el: [null, null, null], ml: 0 }, imported: true }); },
      del: function (c, k) { c.eleves = c.eleves.filter(function (e) { if (nkey(full(e)) !== k) return true; return (e.ea || []).concat(e.el || []).some(function (x) { return x != null; }); }); },
      data: function (c) { return nonEmpty(c.courses) || nonEmpty(c.lecons) || (c.eleves || []).some(function (e) { return (e.ea || []).concat(e.el || []).some(function (x) { return x != null; }); }); } },
    vol: { key: "eps_volley_eval_v1", list: function (d) { return d && d.classes || []; }, nom: "nom", init: function () { return { classes: [], cur: 0 }; },
      names: function (c) { return (c.eleves || []).map(function (e) { return { full: full(e), prenom: e.prenom, nom: e.nom }; }); },
      make: function (L, o) { return { id: freeId(L, clsId(o.nom)), nom: o.nom, eleves: [] }; },
      add: function (c, p) { c.eleves.push({ id: "e" + h32v(p.k + "|" + c.id), nom: p.nom, prenom: p.prenom, ev: {}, choix: "4-4", statut: "", comment: "" }); },
      del: function (c, k) { c.eleves = c.eleves.filter(function (e) { return nkey(full(e)) !== k || hasEv(e); }); },
      data: function (c) { return anyEv(c); } },
    bad: { key: "eps_badminton_v1", list: function (d) { return d && d.classes || []; }, nom: "nom", init: function () { return { classes: [], cur: 0 }; },
      names: function (c) { return (c.eleves || []).map(function (e) { return { full: full(e), prenom: e.prenom, nom: e.nom }; }); },
      make: function (L, o, d) { return { id: freeId(L, clsId(o.nom)), nom: o.nom, voie: window.epsVoie ? window.epsVoie(o.nom) : (d && d.voie === "pro" ? "pro" : "gt"), eleves: [], matchs: {}, poules: {} }; },
      add: function (c, p) { c.eleves.push({ id: "e" + h32v(p.k + "|" + c.id), nom: p.nom, prenom: p.prenom, ev: {}, choix: "4-4", statut: "", comment: "", rout: {} }); },
      del: function (c, k) { c.eleves = c.eleves.filter(function (e) { return nkey(full(e)) !== k || hasEv(e); }); },
      data: function (c) { return anyEv(c) || nonEmpty(c.matchs) || nonEmpty(c.poules); } },
    dan: { key: "danse-eps-v1", list: function (d) { return d && d.classes || []; }, nom: "nom", init: function () { return { classes: [] }; },
      names: function (c) { return (c.eleves || []).map(function (e) { return { full: full(e), prenom: e.prenom, nom: e.nom }; }); },
      make: function (L, o) { return { id: freeId(L, clsId(o.nom)), nom: o.nom, eleves: [], groupes: [] }; },
      add: function (c, p) { c.eleves.push({ id: "d" + h32v(p.k + "|" + c.id), nom: p.nom, prenom: p.prenom, groupeId: "", ev: {}, comm: "", statut: "" }); },
      del: function (c, k) { c.eleves = c.eleves.filter(function (e) { return nkey(full(e)) !== k || hasEv(e) || e.groupeId; }); },
      data: function (c) { return anyEv(c) || nonEmpty(c.groupes); } }
  };

  /* listes communes → données de l'appli (à l'ouverture de l'appli) */
  var KGONE = "eps.lists.gone.v1";
  function goneRm(app, c, cls, k) { var G = jget(KGONE, []), out = null; if (!Array.isArray(G)) G = [];
    if (Array.isArray(c.eleves)) { for (var i = c.eleves.length - 1; i >= 0; i--) { var e = c.eleves[i]; if (e && nkey(full(e)) === k) { out = c.eleves.splice(i, 1)[0]; break; } } }
    else if (Array.isArray(c.el)) { for (var j = c.el.length - 1; j >= 0; j--) { var n = c.el[j]; if (typeof n === "string" && nkey(n) === k) { out = c.el.splice(j, 1)[0]; break; } } }
    if (out == null) return false; G.push({ app: app, cls: String(cls || ""), k: k, at: Date.now(), e: out }); if (G.length > 400) G = G.slice(-400); jset(KGONE, G); return true; }
  function goneTake(app, c, cls, k) { var G = jget(KGONE, []); if (!Array.isArray(G) || !G.length) return false; var i = -1;
    for (var j = G.length - 1; j >= 0; j--) if (G[j] && G[j].app === app && G[j].k === k && norm(G[j].cls) === norm(cls)) { i = j; break; } if (i < 0) return false;
    var g = G.splice(i, 1)[0]; if (Array.isArray(c.eleves) && g.e && typeof g.e === "object") c.eleves.push(g.e); else if (Array.isArray(c.el) && typeof g.e === "string") c.el.push(g.e); else return false; jset(KGONE, G); return true; }
  function apply(app) {
    var A = APPS[app]; if (!A) return false;
    var v = ld(), its = items(v); if (!Object.keys(v.items || {}).length) return false; /* (une liste supprimée doit aussi être retirée, même si c'était la dernière) */
    var d = jget(A.key, null);
    if (d == null) { if (!A.init) d = []; else d = A.init(); }
    var L = A.list(d); if (!Array.isArray(L)) return false;
    if (d && !Array.isArray(d) && !d.classes) d.classes = L;
    var ch = false, vch = false;
    /* liste supprimée, ou classe non attribuée à cette activité : la classe est retirée de l'appli si elle n'y a encore aucune donnée */
    Object.keys(v.items).map(function (k) { return v.items[k]; }).filter(function (o) { return o && o.nom && offFor(o, app); }).forEach(function (o) {
      for (var i = L.length - 1; i >= 0; i--) { var c = L[i]; if (!same(o, c[A.nom])) continue;
        if (A.data && A.data(c) && !(o.demo && o.del)) continue; /* la classe de démonstration est retirée même avec des données */
        L.splice(i, 1); ch = true; delete v.snap[app + "|" + norm(c[A.nom])]; vch = true;
        if (d && !Array.isArray(d)) { if (typeof d.cur === "number" && d.cur >= L.length) d.cur = 0; if (d.classeId === c.id && L[0]) d.classeId = L[0].id; } }
    });
    its.forEach(function (o) {
      var sk = app + "|" + norm(o.nom); if (v.skip[sk] || offFor(o, app)) return;
      var c = L.filter(function (x) { return same(o, x[A.nom]); })[0];
      if (!c) { c = A.make(L, o, d); L.push(c); ch = true; }
      if (c[A.nom] !== o.nom) { c[A.nom] = o.nom; ch = true; }
      if (c.el) c.el = c.el || []; if (c.eleves) c.eleves = c.eleves || [];
      var have = {}; A.names(c).forEach(function (p) { have[nkey(p.full)] = 1; });
      people(o).forEach(function (p) { if (!p.k) return;
        /* même élève, écriture corrigée dans la liste commune (majuscule, accent…) : on met à jour son nom ici, sans toucher à ses données */
        if (have[p.k]) { if (Array.isArray(c.el) && !c.eleves) { for (var j = 0; j < c.el.length; j++) if (typeof c.el[j] === "string" && nkey(c.el[j]) === p.k && c.el[j] !== p.full) { var was = c.el[j]; c.el[j] = p.full; ch = true; if (A.ren) try { A.ren(c, was, p.full); } catch (e) {} } }
          else (c.eleves || []).forEach(function (e) { if (!e || nkey(full(e)) !== p.k) return; var pr = p.prenom != null ? p.prenom : e.prenom, no = p.nom != null ? p.nom : e.nom;
            if ((pr || no) && (e.prenom !== pr || e.nom !== no) && nkey((pr || "") + " " + (no || "")) === p.k) { e.prenom = pr; e.nom = no; ch = true; } });
          return; }
        if (goneTake(app, c, c[A.nom], p.k)) { have[p.k] = 1; ch = true; return; }
        A.add(c, p); have[p.k] = 1; ch = true; });
      /* 01/12/2026 (demande de l'enseignant : « un élève supprimé dans les réglages doit être supprimé de partout ») : retiré de l'appli même s'il y a
         des données ; elles sont gardées de côté sur la tablette (eps.lists.gone.v1) et rendues s'il revient dans la liste */
      (o.rm || []).forEach(function (k) { if (!have[k]) return; var n0 = A.names(c).length; A.del(c, k); if (A.names(c).length !== n0) { ch = true; return; } if (goneRm(app, c, c[A.nom], k)) ch = true; });
    });
    /* classe vide par défaut (« Ma classe ») inutile dès qu'une vraie classe existe */
    if (ch && L.length > 1) { for (var i = L.length - 1; i >= 0; i--) if (isDefault(L[i], L[i][A.nom]) && L.length > 1) { L.splice(i, 1); if (d && typeof d.cur === "number" && d.cur >= L.length) d.cur = 0; } }
    if (ch) jset(A.key, d);
    if (vch) jset(KL, v);
    return ch;
  }

  /* données des applis de cette tablette → listes communes (import ou modification faits dans une appli) */
  function collect(extra) {
    var v = ld(), its = items(v), changed = [], now = Date.now();
    function itemFor(nom) { return its.filter(function (o) { return same(o, nom); })[0]; }
    function deadFor(nom) { return Object.keys(v.items).map(function (k) { return v.items[k]; }).filter(function (o) { return o && o.del && o.nom && same(o, nom); })[0]; }
    function scan(app, classes) {
      classes.forEach(function (c) {
        var nom = String(c.nom || "").replace(/\s+/g, " ").trim(); if (!nom || (nom === "Ma classe" && !c.ppl.length)) return;
        var sk = app + "|" + norm(nom), snap = v.snap[sk], o = itemFor(nom), loc = {}, dirty = false;
        if (!o) { var dd = deadFor(nom); if (dd) { if (snap || !c.ppl.length) { v.snap[sk] = c.ppl.map(function (p) { return nkey(p.full); }); return; } /* classe gardée pour ses données */
          o = dd; o.del = false; o.el = []; o.rm = []; o.st = {}; its.push(o); dirty = true; } } /* classe réimportée : la liste revient */
        if (o && offFor(o, app)) { v.snap[sk] = c.ppl.map(function (p) { return nkey(p.full); }); return; }
        c.ppl.forEach(function (p) { if (p.full) loc[nkey(p.full)] = p; });
        if (!o) { if (!c.ppl.length) { v.snap[sk] = []; return; }
          o = { id: clsId(nom), nom: nom, old: "", el: [], st: {}, rm: [], ts: now }; while (v.items[o.id] && !v.items[o.id].del && !same(v.items[o.id], nom)) o.id += "x"; its.push(o); v.items[o.id] = o; dirty = true; }
        o.el = o.el || []; o.st = o.st || {}; o.rm = o.rm || [];
        var inEl = {}; o.el.forEach(function (f) { inEl[nkey(f)] = 1; });
        var seen = {}; (snap || []).forEach(function (k) { seen[k] = 1; });
        Object.keys(loc).forEach(function (k) {
          var p = loc[k];
          if (!inEl[k] && !seen[k] && o.rm.indexOf(k) < 0) { o.el.push(p.full);   /* élève supprimé dans les réglages : jamais remis dans la liste par les données d'une appli */ inEl[k] = 1; o.rm = o.rm.filter(function (x) { return x !== k; }); dirty = true; }
          if (inEl[k] && p.prenom != null && !o.st[k] && (p.prenom || p.nom)) { o.st[k] = [p.prenom || "", p.nom || ""]; dirty = true; }
        });
        if (snap) Object.keys(seen).forEach(function (k) { if (inEl[k] && !loc[k]) { o.el = o.el.filter(function (f) { return nkey(f) !== k; }); if (o.rm.indexOf(k) < 0) o.rm.push(k); delete o.st[k]; dirty = true; } });
        v.snap[sk] = Object.keys(loc);
        if (dirty) { o.ts = now; if (changed.indexOf(o.id) < 0) changed.push(o.id); }
      });
    }
    Object.keys(APPS).forEach(function (app) {
      var A = APPS[app], d = jget(A.key, null); if (d == null) return;
      var L = A.list(d); if (!Array.isArray(L)) return;
      var seenCls = {};
      scan(app, L.map(function (c) { seenCls[norm(c[A.nom])] = 1; return { nom: c[A.nom], ppl: A.names(c) }; }));
      /* classe supprimée dans l'appli sur cette tablette : on ne la remet plus dans cette appli */
      Object.keys(v.snap).forEach(function (sk) { if (sk.indexOf(app + "|") === 0 && !seenCls[sk.slice(app.length + 1)]) { v.skip[sk] = 1; delete v.snap[sk]; } });
    });
    if (extra) Object.keys(extra).forEach(function (app) { scan(app, extra[app]); });
    if (changed.length) changed.forEach(function (id) { v.pend[id] = Math.max(now, (v.pend[id] || 0) + 1); v.app[id] = JSON.stringify(v.items[id]); });
    jset(KL, v);
    return changed.length;
  }

  var APP = (function () { var p = location.pathname; return /\/escalade\//.test(p) ? "esc" : /\/relais\//.test(p) ? "rel" : /\/volley\//.test(p) ? "vol" : /\/badminton\//.test(p) ? "bad" : /\/danse\//.test(p) ? "dan" : ""; })();
  try { if (APP) apply(APP); } catch (e) {}
  window.EPSL = { apply: apply, collect: collect, app: APP, items: function () { var L = items(ld()); if (!window.EPS_SHOW_ARCH && !/\/(carnet|referentiel)\//.test(location.pathname)) L = L.filter(function (o) { return !o.arch; }); /* 📦 classes archivées (fin d'année) */ return eleveSeul() ? L.filter(function (o) { return !o.demo && norm(o.nom) !== "demo fictive"; }) : L; }, people: people, norm: norm, nkey: nkey, KEY: KL };
  /* 🎓 voie de la classe : « gt » (générale et technologique) ou « pro » (professionnelle).
     Règle de l'enseignant : TGT, 2GT et 1GT = générale, toutes les autres classes = pro. Une classe peut être corrigée à la main
     (⚙ Réglages → Listes de classes : champ « voie » de la liste commune, qui l'emporte). Sert aux textes officiels (AFL / AFLP),
     aux barèmes CCF, à Claude pour les leçons, et aux applis qui ont un mode général / pro (Badminton, CCF). */
  window.epsVoie = function (cls) {
    try { var k = norm(cls), L = items(ld()); for (var i = 0; i < L.length; i++) if (norm(L[i].nom) === k && (L[i].voie === "pro" || L[i].voie === "gt")) return L[i].voie; } catch (e) {}
    var n = String(cls || "").replace(/[\s._-]+/g, "").toUpperCase();
    return /^(TGT|2GT|1GT)/.test(n) ? "gt" : "pro";
  };
  window.epsVoieNom = function (v) { return v === "gt" ? "Voie générale et technologique" : "Voie professionnelle"; };
})();
/* 🙋 pastille d'auto-positionnement commune (toutes les applis) : epsApChip({nom, date, crit:[{l, p, e}], r, m})
   p / e = degré du professeur / de l'élève (1, 2, 3, 4 ou ""), r = « ce que j'ai réussi », m = « ce que je dois améliorer ».
   Un appui ouvre la bulle (eps-home.js) sans ouvrir la fiche de l'élève. */
/* 🙋 appel du jour (eps.appel.v1, saisi dans 📡 Leçon en cours ou 📊 Évaluer la leçon, commun à toutes les applis) :
   epsAbsJour(élève ou nom, classe?) → true si l'élève est noté absent aujourd'hui. Élève = objet {prenom, nom} / {full} / chaîne.
   Classe par défaut : epsCurrentClass(). Sert aux outils d'équipes, poules, groupes, cordées propres à chaque appli. */
window.epsAbsJour = function (e, cls) {
  try {
    if (!cls) { var cc = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); cls = cc && cc.nom; }
    if (!cls || !e) return false;
    var nrm = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
    var nk = function (s) { return nrm(s).split(" ").filter(Boolean).sort().join(" "); };
    var full = typeof e === "string" ? e : e.full || ((e.prenom || "") + " " + (e.nom || "")) || e.name || "";
    var d = new Date(), day = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var V = JSON.parse(localStorage.getItem("eps.appel.v1") || "null"), o = V && V.items && V.items[nrm(cls).replace(/ /g, "") + "|" + day];
    if (!o || o.del) return false; var k = nk(full); return (o.abs || []).some(function (x) { return nk(x) === k; });
  } catch (x) { return false; }
};
/* 👥 groupes du jour formés dans 📡 Leçon en cours (eps-lecons.js, eps.live.<dossier>.v1 → v.grp) pour la classe, aujourd'hui seulement.
   → [["Prénom Nom", …], …] (présents qui pratiquent) ou null. Sert aux équipes / poules / groupes propres à chaque appli. */
window.epsGroupesJour = function (cls) {
  try {
    if (!cls) { var cc = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); cls = cc && cc.nom; }
    var m = location.pathname.match(/\/eps-autonomie-numerique\/([^\/]+)\//); if (!m || !cls) return null;
    var nrm = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ""); };
    var V = JSON.parse(localStorage.getItem("eps.live." + m[1] + ".v1") || "null"), I = (V && V.items) || {}, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var v = Object.keys(I).map(function (k) { return I[k]; }).filter(function (x) { return x && !x.del && nrm(x.cls) === nrm(cls) && x.grp && x.grp.g && x.grp.g.length && (x.grp.at || x.st || 0) >= t0.getTime(); })[0];
    return v ? v.grp.g.map(function (g) { return g.slice(); }) : null;
  } catch (e) { return null; }
};
/* retrouve un élève d'une appli à partir d'un nom complet (ordre des mots et accents indifférents) */
/* ⚖ choix de répartition AFL2 / AFL3 fait par l'élève sur sa tablette (📡 Leçon en cours, eps-lecons.js, magasin eps.ccfcfg.v1 : <app>|<classe>|<clé>)
   repris par les applis qui gardent le choix dans leurs élèves (Volley, Badminton : e.choix) : epsChoixImport(app, classes, nomDe) → true si un choix a changé.
   Le plus récent l'emporte (e.choixAt : réglage de l'enseignant dans la fiche). */
window.epsChoixImport = function (app, classes, nomDe) { var I; try { I = (JSON.parse(localStorage.getItem("eps.ccfcfg.v1") || "null") || {}).items || {}; } catch (e) { return false; }
  var nk = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" "); }, ch = false;
  (classes || []).forEach(function (c) { (c.eleves || []).forEach(function (e) { var o = I[app + "|" + c.nom + "|" + nk(nomDe(e))]; if (!o || o.del || o.by !== "eleve" || !o.choix) return;
    if ((o.at || 0) > (e.choixAt || 0) && e.choix !== o.choix) { e.choix = o.choix; e.choixAt = o.at; e.choixBy = "eleve"; ch = true; } else if ((o.at || 0) > (e.choixAt || 0)) { e.choixAt = o.at; e.choixBy = "eleve"; } }); });
  return ch; };
window.epsMatchNom = function (L, full, nameOf) { var nk = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).sort().join(" "); }, k = nk(full);
  return (L || []).filter(function (e) { return nk(nameOf ? nameOf(e) : typeof e === "string" ? e : ((e.prenom || "") + " " + (e.nom || ""))) === k; })[0] || null; };
/* 🧩 historique des groupes (affinités, eps-groupes.js) : toute appli qui forme des groupes / équipes / poules appelle
   epsGroupesLog(dossier, classe, [["Prénom Nom", …], …], source). eps.grphist.v1 (« gh| », synchronisé), une entrée par appli|classe|jour|source. */
window.epsGroupesLog = function (dir, cls, G, src) {
  try { if (!cls || !G || !G.length || window.EPS_VUE_ELEVE) return; G = G.map(function (g) { return (g || []).map(function (x) { return String(typeof x === "string" ? x : ((x && (x.full || ((x.prenom || "") + " " + (x.nom || "")))) || "")).replace(/\s+/g, " ").trim(); }).filter(Boolean); }).filter(function (g) { return g.length; });
    if (G.length < 2 && !(G[0] && G[0].length > 1)) return;
    var nk = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }, d = new Date(), dy = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    var K = "eps.grphist.v1", V = JSON.parse(localStorage.getItem(K) || "null"); if (!V || !V.items) V = { items: {}, pend: {}, since: 0 }; V.pend = V.pend || {};
    var id = (dir || "app") + "|" + nk(cls) + "|" + dy + "|" + (src || "g"), old = V.items[id], sig = JSON.stringify(G.map(function (g) { return g.slice().sort(); }).sort());
    if (old && JSON.stringify((old.g || []).map(function (g) { return g.slice().sort(); }).sort()) === sig) return;
    var u = Math.max(Date.now(), ((old && old.u) || 0) + 1); V.items[id] = { id: id, app: dir, cls: cls, day: dy, src: src || "g", g: G, at: Date.now(), u: u }; V.pend[id] = u;
    localStorage.setItem(K, JSON.stringify(V)); try { window.EPSD && EPSD.syncSoon && EPSD.syncSoon(); } catch (e) {}
  } catch (e) {}
};
window.epsAbsJourN = function (L, cls) { return (L || []).filter(function (e) { return window.epsAbsJour(e, cls); }).length; };
window.epsApChip = function (o) {
  if (!o) return "";
  var j = JSON.stringify(o).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return '<span class="eps-apc" role="button" tabindex="0" title="Auto-positionnement de l\'élève : toucher pour voir" data-eps-ap="' + j + '" style="display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;background:#FFF1BF;border:1px solid #E9CF6A;color:#6b4e00;font:700 13px system-ui,sans-serif;cursor:pointer;vertical-align:middle">🙋' + (o.r || o.m ? "💬" : "") + "</span>";
};
/* 🔔 Un son par événement (29/11/2026, demande de l'enseignant : reconnaître l'événement sans regarder la tablette).
   window.EPSSON(type) : "appel" (deux notes qui montent, ×2 : un élève t'appelle), "message" (trois bips égaux : message, signal),
   "rotation" (quatre bips courts et aigus : on change d'atelier), "temps" (deux longues notes qui descendent : temps écoulé),
   "fin" (trois notes graves qui descendent : fin du cours bientôt), "info" (une note douce : planche reçue, « j'arrive », étape).
   Un seul AudioContext, réveillé au premier appui. Vibration si l'appareil sait vibrer. */
(function () {
  var AC = null, PAT = {
    appel: [[660, 0, .16], [990, .18, .22], [660, .55, .16], [990, .73, .22]],
    message: [[880, 0, .2], [880, .28, .2], [880, .56, .2]],
    rotation: [[1175, 0, .09], [1175, .14, .09], [1175, .28, .09], [1568, .42, .2]],
    temps: [[880, 0, .55], [440, .62, .7]],
    fin: [[523, 0, .3], [392, .35, .3], [262, .7, .5]],
    info: [[740, 0, .25]] },
    VIB = { appel: [200, 100, 200, 100, 200], message: [300, 150, 300], rotation: [80, 60, 80, 60, 80, 60, 200], temps: [600, 200, 600], fin: [400, 150, 400, 150, 600], info: [120] };
  function ctx() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch (e) {} return AC; }
  try { document.addEventListener("pointerdown", ctx, { capture: true, once: true }); } catch (e) {}
  window.EPSSON = function (k) { var P = PAT[k] || PAT.message; try { navigator.vibrate && navigator.vibrate(VIB[k] || VIB.message); } catch (e) {}
    try { if (window.EPSMUTED && window.EPSMUTED()) return; } catch (e) {} /* 🔇 son coupé à distance par l'enseignant (eps-home.js) : vibration seulement */
    var a = ctx(); if (!a) return;
    try { var t0 = a.currentTime + .02; P.forEach(function (n) { var o = a.createOscillator(), g = a.createGain(); o.type = k === "fin" || k === "temps" ? "triangle" : "sine"; o.frequency.value = n[0]; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(.45, t0 + n[1] + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + n[1] + n[2]); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + .02); }); } catch (e) {} };
})();
/* 🎛 paramètres de l'appli (commun) : chaque appli déclare ses valeurs modifiables, l'enseignant les change dans ⚙ Réglages → 🎛 Paramètres
   (eps-shell.js) ; valeurs dans eps.param.v1 (« <dossier>|<id> »), synchronisées par eps-home.js (préfixe « pa| »).
   const MSGS = EPSP.p({id, sec, label, type:'list'|'text'|'number', def, fixed, aide}) → valeur modifiée ou défaut. */
(function () {
  var m = location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//), APP = m ? m[1] : "";
  function V() { try { return JSON.parse(localStorage.getItem("eps.param.v1") || "null") || { items: {} }; } catch (e) { return { items: {} }; } }
  /* déclarations gardées sur l'appareil (eps.paramdefs.v1) : la console ordinateur affiche les paramètres de toutes les applis */
  var dT = 0; function saveDefs() { if (!APP || window.EPS_VUE_ELEVE) return; clearTimeout(dT); dT = setTimeout(function () { try { var A = JSON.parse(localStorage.getItem("eps.paramdefs.v1") || "{}") || {}; A[APP] = { at: Date.now(), defs: P.defs.map(function (d) { return { id: d.id, sec: d.sec, label: d.label, type: d.type, def: d.def, fixed: d.fixed, aide: d.aide, opts: d.opts, optl: d.optl }; }) }; localStorage.setItem("eps.paramdefs.v1", JSON.stringify(A)); } catch (e) {} }, 300); }
  var P = window.EPSP = { app: APP, defs: [],
    reg: function (d) { if (!P.defs.some(function (x) { return x.id === d.id; })) { P.defs.push(d); saveDefs(); } },
    get: function (id, def) { var o = (V().items || {})[APP + "|" + id]; if (!o || o.del || o.v == null) return def;
      if (Array.isArray(def) && !Array.isArray(o.v)) return def;
      if (typeof def === "number" && (typeof o.v !== "number" || !isFinite(o.v))) return def; /* valeur enregistrée inutilisable : valeur d'origine */
      return o.v; },
    /* enregistre une valeur depuis un écran de l'appli (cases à cocher, curseur) : même magasin que 🎛 Paramètres, synchronisé ; null = revenir à la valeur d'origine */
    set: function (id, val) { var S; try { S = JSON.parse(localStorage.getItem("eps.param.v1") || "null"); } catch (e) {} S = S && S.items && typeof S.items === "object" ? S : { items: {}, pend: {}, since: 0 }; S.pend = S.pend && typeof S.pend === "object" ? S.pend : {};
      var k = APP + "|" + id, o = S.items[k], u = Math.max(Date.now(), ((o && o.u) || 0) + 1); S.items[k] = val == null ? { id: k, del: 1, u: u } : { id: k, v: val, u: u }; S.pend[k] = u;
      try { localStorage.setItem("eps.param.v1", JSON.stringify(S)); } catch (e) {} try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} },
    p: function (d) { P.reg(d); var v = P.get(d.id, d.def); if (d.fixed && Array.isArray(v)) { v = v.slice(0, d.fixed); while (v.length < d.fixed) v.push(d.def[v.length]); } return v; } };
})();

/* 🖥 Grand écran de la console ordinateur (27/11/2026, demande de l'enseignant : « la console n'est pas adaptée à l'écran d'ordinateur,
   elle est de la taille d'une tablette »). Une appli ouverte DANS la console (cadre …/?console=…) porte html.eps-console et
   data-eps-dir="<dossier>" : ses blocs prévus pour une tablette (1000 à 1100 px) s'élargissent jusqu'à --epsw. Rien ne change sur
   tablette ni quand l'appli est ouverte seule. Toute nouvelle appli ajoute ici son bloc principal s'il a une largeur maximale. */
(function () {
  var inC = /[?&]console=/.test(location.search);
  try { if (!inC && window.parent !== window && /\/console\/(index\.html)?$/.test(window.parent.location.pathname)) inC = true; } catch (e) {}
  /* 🔧 Console = mode de préparation (27/11/2026, demande de l'enseignant : « mode de configuration, je n'ai pas besoin d'outils pour
     rappeler mes élèves ») : dans la console et dans les applis qu'elle ouvre, les outils de leçon en direct tournés vers les élèves
     (📣 signal / message à tous, 📋 planche tactique à envoyer) sont masqués : html.eps-nolive + window.EPS_NOLIVE.
     Réglage « Outils de leçon en direct » de 🎨 Personnaliser la console (eps.console.live = "1") pour les retrouver.
     Tout nouveau bouton de ce type porte data-sig, data-plan ou data-nolive (ou teste window.EPS_NOLIVE). */
  var isC = /\/console\/(index\.html)?$/.test(location.pathname);
  if (inC || isC) { var live = false; try { live = localStorage.getItem("eps.console.live") === "1"; } catch (e) {}
    if (!live) { window.EPS_NOLIVE = true; document.documentElement.classList.add("eps-nolive"); var sn = document.createElement("style"); sn.id = "eps-nolive-css";
      sn.textContent = 'html.eps-nolive #eps-sigb,html.eps-nolive [data-sig],html.eps-nolive [data-plan],html.eps-nolive [data-nolive],html.eps-nolive [data-act="planBar"],html.eps-nolive button[onclick="EPSD.signal()"]{display:none!important}';
      (document.head || document.documentElement).appendChild(sn); } }
  if (!inC) return;
  var H = document.documentElement, m = location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//);
  H.classList.add("eps-console"); if (m) H.setAttribute("data-eps-dir", m[1]);
  var C = "html.eps-console", st = document.createElement("style"); st.id = "eps-console-css";
  st.textContent = "@media (min-width:1200px){" + C + "{--epsw:1560px}" +
    /* blocs communs : barre d'actions, panneaux d'onglet, grille d'évaluation, écran de classe */
    [".epst-acts", ".epst-panel", ".epse-in", ".epsg-in", ".lc-in",
    /* blocs principaux des applis */
    "[data-eps-dir=escalade] main#m", "[data-eps-dir=relais] .wrap", "[data-eps-dir=volley] main", "[data-eps-dir=badminton] main", "[data-eps-dir=danse] main#view",
    "[data-eps-dir=acrosport] section#home", "[data-eps-dir=orientation] #home", 
    "[data-eps-dir=basket] main#vue", "[data-eps-dir=biathlon] main#vue", "[data-eps-dir=natation] main#vue", "[data-eps-dir=tennistable] main#vue", "[data-eps-dir=handball] main#vue", "[data-eps-dir=ultimate] main#vue", "[data-eps-dir=ccf] .wrap", "[data-eps-dir=co-eval] main#app",
    "[data-eps-dir=edt] .wrap", "[data-eps-dir=appel-as] .wrap", "[data-eps-dir=course-orientation] .wrap", "[data-eps-dir=course-orientation] .in",
    "[data-eps-dir=referentiel] .wrap", "[data-eps-dir=referentiel] #nav"].map(function (s) { return C + (s.charAt(0) === "[" ? s : " " + s); }).join(",") +
    "{max-width:min(var(--epsw),100%)!important}" +
    /* Step et Cross-training (28/11/2026, demande de l'enseignant : « ne prennent pas tout l'écran ») : leur bloc .app porte aussi la barre
       du haut et les onglets ; bridé, il laissait deux bandes vides de chaque côté. Il prend toute la largeur, comme la barre des autres applis,
       et ce sont les blocs de contenu qui restent bridés à --epsw. */
    [".app", "#onglets.in", ".barre-action .in"].map(function (s) { return C + "[data-eps-dir=step] " + s + "," + C + "[data-eps-dir=crosstraining] " + s; }).join(",") + "{max-width:none!important}" +
    C + "[data-eps-dir=step] .app>main," + C + "[data-eps-dir=crosstraining] .app>main{max-width:var(--epsw);margin-left:auto;margin-right:auto}}" +
    /* la console sert à configurer (demande de l'enseignant, 27/11/2026) : rien du mode élève n'y apparaît. Les boutons qui font passer la
       tablette en mode élève (quitter le mode prof, verrouiller, mode élève) et le bouton élève « ✋ Enseignant » y sont masqués (pas la pastille « ✋ N » des appels reçus) ; l'élève se voit
       seulement dans l'onglet 👁 Vue élève (cadre ?vue=eleve, qui ne porte pas html.eps-console). */
    C + ' button[onclick="quitT()"],' + C + ' button[onclick="toTerrain()"],' + C + ' button[onclick="lockApp()"],' + C + " #bLock," + C + ' #eps-callb:not([title="Appels des élèves"]),' + C + " #profHome{display:none!important}"; /* la pastille « ✋ N » des appels reçus (côté enseignant) reste */
  /* une seule barre dans la console (27/11/2026) : la barre de l'appli reçoit aussi les boutons de la console, elle reste sur une ligne */
  st.textContent += "@media (min-width:1100px){" + C + "[data-eps-dir=badminton] header .top{flex-wrap:nowrap;gap:6px}" + C + "[data-eps-dir=badminton] header .top h1{min-width:0;flex:0 1 auto;margin-right:auto;white-space:nowrap;overflow:hidden}" + C + "[data-eps-dir=badminton] header .top h1 small{display:none}" + C + "[data-eps-dir=badminton] header .top select{min-width:0;max-width:140px}" +
    C + "[data-eps-dir=volley] header h1{white-space:nowrap}" + C + " [data-eps-bar] .epsb{padding:0 9px!important}}";
  window.EPS_CONSOLE = true;
  (document.head || H).appendChild(st);
})();

/* ================= ▦ Style « emboîté et lissé » : moteur commun, AVANT l'affichage (29/11/2026) =================
   Bug signalé par l'enseignant : les boutons apparaissaient d'abord ronds puis devenaient carrés, partout. Cause : le moteur était dans
   eps-home.js (chargé en différé) et ne traitait les nouveaux éléments qu'après 400 ms. Désormais : chargé ici (synchrone, en tête),
   classe eps-boxy posée tout de suite, et chaque élément ajouté (ou dont la classe change) est traité dans le rappel du MutationObserver,
   qui passe AVANT que le navigateur ne dessine : on ne voit plus jamais l'arrondi d'origine. Lecture de tous les styles puis écriture
   (pas d'aller-retour de mise en page). Un élément n'est marqué (data-eps-sq) qu'une fois corrigé : un élément sans arrondi reste revu
   si sa classe change (bouton « .on » plus arrondi, styles posés plus tard). eps-home.js n'appelle plus que EPSBOXY.start().
   Pas sur l'accueil ni sur les pages élèves autonomes (mon-bilan, terrain, scinde) ; window.EPS_NO_BOXY = page sans ce style ;
   [data-eps-round] = élément (et contenu) gardé rond ; petits repères de couleur ≤ 14 px gardés ronds. */
(function () {
  var P = location.pathname, B = "/eps-autonomie-numerique/";
  if (P === B || P === B + "index.html" || P === "/" || P === "/index.html" || /\/(mon-bilan|terrain|evars|eleves|installer)\/|\/(scinde|direct)\.html$/.test(P)) return;
  if (window.EPSBOXY) return;
  var de = document.documentElement, on = false, mo = null;
  function off() { return !!window.EPS_NO_BOXY; }
  var CSS = "html.eps-boxy .epst-nav{gap:0!important}html.eps-boxy .epst-nav button{border-radius:0!important;border-right:1px solid rgba(255,255,255,.08)!important}" +
    "html.eps-boxy .epse-seg{gap:0!important;padding:0!important;border:1.5px solid #CFC8BA!important;overflow:hidden;background:#fff!important;border-radius:4px!important}" +
    "html.eps-boxy .epse-seg button{border-radius:0!important;border-right:1px solid #E1DACD!important}html.eps-boxy .epse-seg button:last-child{border-right:0!important}" +
    "html.eps-boxy .epse-seg button.on{background:#232830!important;color:#fff!important;box-shadow:none!important}" +
    "html.eps-boxy [data-eps-seg]>button{position:relative}html.eps-boxy [data-eps-seg]>button:focus-visible{z-index:1}";
  function skip(e) { return !e.getBoundingClientRect || e.hasAttribute("data-eps-sq") || e.closest("svg,canvas,.lc-schema,[data-eps-round]"); }
  /* ⚡ 29/11/2026 (mesure sur tablette simulée : mesurer le style de chaque élément prenait jusqu'à 190 ms à l'ouverture) : le moteur lit
     les feuilles de style de la page et écrit UNE feuille de plus (#eps-boxy-ovr) qui ramène à 4 px tout sélecteur posant un arrondi de plus de
     6 px : le navigateur applique lui-même, sans aucune mesure, avant le premier affichage. Exceptions gardées : [data-eps-round] (et son
     contenu), svg, canvas, schémas (.lc-schema), règles qui dessinent un petit repère (largeur et hauteur de 14 px au plus). Feuille refaite
     quand une balise <style> apparaît ou change (cache par feuille). Seuls les arrondis écrits dans l'attribut style d'un élément sont encore
     mesurés un par un (sqList, peu nombreux). */
  var SHC = typeof WeakMap === "function" ? new WeakMap() : null, OVR = null, OKEY = "";
  function bigR(v) { v = String(v || "").trim(); if (!v || v === "0" || v === "inherit" || v === "initial" || v === "unset") return false;
    return v.split(/\s+|\//).some(function (x) { if (!x) return false; var m = /^(-?[\d.]+)(px)?$/.exec(x); return m ? parseFloat(m[1]) > 6 : x !== "0"; }); }
  function small(st) { var w = /^([\d.]+)px$/.exec(st.width || ""), h = /^([\d.]+)px$/.exec(st.height || ""); return !!(w && h && +w[1] <= 14 && +h[1] <= 14); }
  /* prise en charge de :is() / :not(:is(a b)) : essayée directement (CSS.supports("selector(…)") répondait non en tête de page) */
  function selOk(q) { try { document.documentElement.matches(q); return true; } catch (e) { return false; } }
  var NOT = selOk(":not(:is(a b))") ? ":not(:is([data-eps-round],[data-eps-round] *,svg *,.lc-schema *))" : ":not([data-eps-round])";
  var UNDER = selOk(":is(html *)") ? ":is(html.eps-boxy *)" : "";
  function sheetSel(sh) { var L; try { L = sh.cssRules; } catch (e) { return []; } if (!L) return [];
    var c = SHC && SHC.get(sh); if (c && c.n === L.length) return c.s; var S = [];
    (function walk(R) { for (var i = 0; i < R.length; i++) { var r = R[i];
      if (r.cssRules && !r.selectorText) { try { walk(r.cssRules); } catch (e) {} continue; }
      if (!r.style || !r.selectorText) continue; var st = r.style;
      if (!(bigR(st.borderRadius) || bigR(st.borderTopLeftRadius) || bigR(st.borderTopRightRadius) || bigR(st.borderBottomLeftRadius) || bigR(st.borderBottomRightRadius)) || small(st)) continue;
      r.selectorText.split(",").forEach(function (q) { q = q.trim(); if (!q || /::|:(before|after)\b/i.test(q) || /data-eps-round/.test(q)) return; S.push(q); }); } })(L);
    if (SHC) SHC.set(sh, { n: L.length, s: S }); return S; }
  function ovrUpd() { if (!UNDER) return; var S = [], key = "";
    try { for (var k = 0; k < document.styleSheets.length; k++) { var sh = document.styleSheets[k]; if (sh.ownerNode && sh.ownerNode.id === "eps-boxy-ovr") continue; var q = sheetSel(sh); key += q.length + "."; S.push.apply(S, q); } } catch (e) {}
    if (key === OKEY && OVR && OVR.isConnected) return; OKEY = key;
    var U = []; S.forEach(function (q) { if (U.indexOf(q) < 0) U.push(q); });
    var txt = U.map(function (q) { var t = q + UNDER + NOT; try { document.querySelector(t); return t; } catch (e) { return ""; } }).filter(Boolean);
    if (!OVR) { OVR = document.createElement("style"); OVR.id = "eps-boxy-ovr"; }
    OVR.textContent = txt.length ? txt.join(",") + "{border-radius:4px!important}" : "";
    if (!OVR.isConnected) (document.head || de).appendChild(OVR); }
  /* sans :is() (vieux navigateur) : on garde l'ancienne mesure élément par élément */
  function candSel() { return UNDER ? '[style*="radius"]' : "*"; }
  /* L = éléments à revoir : on lit tout, puis on écrit tout */
  function sqList(L) { var W = [], i, e, r;
    for (i = 0; i < L.length; i++) { e = L[i]; if (skip(e)) continue; r = 0; try { r = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; } catch (x) {}
      if (r <= 6) continue; var w = e.offsetWidth, h = e.offsetHeight; if (w && w <= 14 && Math.abs(w - h) < 2) { e.setAttribute("data-eps-sq", ""); continue; } W.push(e); }
    for (i = 0; i < W.length; i++) { W[i].setAttribute("data-eps-sq", ""); W[i].style.setProperty("border-radius", "4px", "important"); } }
  /* éléments de root (root compris) susceptibles d'être arrondis */
  function all(root) { var q = candSel(), L = []; try { L = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll(q)) : []; } catch (e) { L = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll("*")) : []; }
    try { if (root.nodeType === 1 && root.matches(q)) L.unshift(root); } catch (e) { if (root.nodeType === 1) L.unshift(root); } return L; }
  function seg(root) { var Pp = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll("div,span,nav")) : []; if (root.nodeType === 1 && /^(DIV|SPAN|NAV)$/.test(root.tagName)) Pp.unshift(root);
    Pp.forEach(function (p) { if (p.hasAttribute("data-eps-seg") || p.closest(".epst-nav,.epse-seg,svg,[data-eps-compact],.epp,[data-eps-round]")) return; var k = p.children; if (k.length < 2) return;
      for (var i = 0; i < k.length; i++) if (k[i].tagName !== "BUTTON") return;
      var cs = getComputedStyle(p); if (!/flex/.test(cs.display) || /column/.test(cs.flexDirection)) return;
      var t0 = null, vis = []; for (var j = 0; j < k.length; j++) { var b = k[j]; if (getComputedStyle(b).display === "none") continue; var rc = b.getBoundingClientRect(); if (!rc.width) return; if (t0 == null) t0 = rc.top; else if (Math.abs(rc.top - t0) > 4) return; if (rc.height > 70) return; vis.push(b); }
      if (vis.length < 2) return; p.setAttribute("data-eps-seg", ""); p.style.setProperty("gap", "0", "important");
      vis.forEach(function (b, n) { b.style.setProperty("border-radius", n === 0 ? "4px 0 0 4px" : n === vis.length - 1 ? "0 4px 4px 0" : "0", "important"); if (n) b.style.setProperty("margin-left", "-1px", "important"); }); }); }
  function pass(root) { if (off()) return; try { sqList(all(root)); } catch (e) {} }
  function onMut(M) { if (off()) return; var L = [], R = [], css = false;
    M.forEach(function (m) { if (m.type === "attributes") { var t = m.target; if (t.nodeType === 1 && !t.hasAttribute("data-eps-sq")) { try { if (t.matches(candSel())) L.push(t); } catch (e) { L.push(t); } }
        /* 30/11/2026 : écran déjà construit qui devient visible (onglet, classe .on…) : ses barres de boutons sont collées avant l'affichage,
           et non au passage des 2 s (Volley, onglet Classe : les boutons se collaient une seconde après) */
        if (t.nodeType === 1 && t.firstElementChild && t.offsetParent !== null && SEGQ.indexOf(t) < 0) { SEGQ.push(t); if (!SEGT) SEGT = requestAnimationFrame(segFlush); } return; }
      if (m.target && m.target.nodeName === "STYLE" && m.target.id !== "eps-boxy-ovr") css = true;
      Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) { if (n.parentNode && n.parentNode.nodeName === "STYLE") css = true; return; } if (n.nodeName === "STYLE" || n.nodeName === "LINK") { if (n.id !== "eps-boxy-ovr") css = true; return; } if (n.isConnected) { R.push(n); L.push.apply(L, all(n)); } }); });
    if (css) { try { ovrUpd(); } catch (e) {} }
    if (L.length) try { sqList(L); } catch (e) {}
    if (R.length && document.body) { R.forEach(function (n) { var p = n.parentElement || n; if (SEGQ.indexOf(p) < 0) SEGQ.push(p); }); if (!SEGT) SEGT = requestAnimationFrame(segFlush); } }
  /* ⚡ barres de boutons collés : un seul passage par image, juste avant l'affichage (requestAnimationFrame), au lieu d'un recalcul de mise en
     page à chaque modification (29/11/2026 : 220 ms à l'ouverture de Relais sur tablette simulée) */
  var SEGQ = [], SEGT = 0;
  function segFlush() { SEGT = 0; var Q = SEGQ; SEGQ = []; if (off()) return;
    Q = Q.filter(function (p) { return p.isConnected && !Q.some(function (o) { return o !== p && o.contains(p); }); });
    Q.forEach(function (p) { try { seg(p); } catch (e) {} }); }
  function start() { if (on || off()) return; on = true; de.classList.add("eps-boxy");
    try { var st = document.createElement("style"); st.id = "eps-boxy-css"; st.textContent = CSS; (document.head || de).appendChild(st); } catch (e) {}
    try { mo = new MutationObserver(onMut); mo.observe(de, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); } catch (e) {}
    try { ovrUpd(); } catch (e) {} pass(de);
    document.addEventListener("DOMContentLoaded", function () { try { ovrUpd(); } catch (e) {} pass(document.body || de); try { seg(document.body); } catch (e) {} });
    window.addEventListener("load", function () { pass(document.body || de); });
    setInterval(function () { if (!document.hidden && document.body && !off()) try { seg(document.body); } catch (e) {} }, 2000); }   /* barres d'un écran affiché plus tard */
  window.EPSBOXY = { start: start, pass: pass, ovr: function () { OKEY = ""; ovrUpd(); }, _u: function () { return [UNDER, NOT, OKEY]; } };
  start();
})();

/* ================= 🎬 Ouverture propre des applis (29/11/2026) =================
   Remarque de l'enseignant : « au lancement je vois le chargement des anciens éléments, l'ancien bandeau et le nouveau se superposer »
   (Danse, console, et ailleurs). Cause : l'appli dessine d'abord ses propres écrans, puis les fichiers communs arrivent les uns après les
   autres (eps-home.js en différé, puis eps-lecons.js…) et redessinent par-dessus (espace enseignant, barre d'outils, « Choisis ta classe »).
   Désormais la page reste invisible (fond seul, opacity 0, la mise en page continue normalement) jusqu'à ce que l'écran soit fini :
   page chargée, modules communs attendus présents (EPSD, EPST si la page charge eps-shell.js, EPSLC dans les applis d'activité),
   puis 150 ms sans aucun changement de l'écran ; au plus 2 s après le début, la page s'affiche de toute façon. Pas sur l'accueil ni sur
   les pages autonomes (mon-bilan, terrain, scinde). window.EPSBOOT.done() pour révéler tout de suite. */
(function () {
  var P = location.pathname, B = "/eps-autonomie-numerique/";
  var HUBP = P === B || P === B + "index.html"; /* 08/12/2026 : l'accueil aussi (il se construisait en trois fois) */
  if (P === "/" || P === "/index.html" || /\/(mon-bilan|terrain|evars|eleves|installer)\/|\/(scinde|direct)\.html$/.test(P) || window.EPSBOOT) return;
  var de = document.documentElement, t0 = Date.now(), MAX = HUBP ? 4000 : 12000 /* 08/12/2026 : 2 s montrait l'ancien écran en Wi-Fi lent ; « Chargement » s'affiche en attendant */, QUIET = 90, pret = 0, last = Date.now(), done = false, mo = null;
  var ACT = /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(P);
  de.classList.add("eps-boot");
  try { var st = document.createElement("style"); st.id = "eps-boot-css";
    st.textContent = "html.eps-boot body{opacity:0!important;transition:none!important}html:not(.eps-boot) body{transition:opacity .12s ease-out}html.eps-boot{background:#F5F3EE}html.eps-boot::after{content:'Chargement…';position:fixed;left:0;right:0;top:44%;text-align:center;font:700 19px system-ui,sans-serif;color:#7A808A;opacity:0;animation:epsbootl .3s .9s forwards}@keyframes epsbootl{to{opacity:1}}";
    (document.head || de).appendChild(st); } catch (e) {}
  function reveal() { if (done) return; done = true; de.classList.remove("eps-boot"); try { mo && mo.disconnect(); } catch (e) {} }
  window.EPSBOOT = { done: reveal };
  function needs() { if (!window.EPSD) return false; if (HUBP) return !!window.EPSHUBOK; if (document.querySelector('script[src*="eps-shell.js"]') && !window.EPST) return false; if (ACT && !window.EPSLC) return false; return true; }
  try { mo = new MutationObserver(function () { last = Date.now(); }); mo.observe(de, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] }); } catch (e) {}
  (function tick() { if (done) return; var now = Date.now();
    if (!pret && document.readyState !== "loading" && needs()) pret = now;
    if (now - t0 >= MAX || (pret && (now - last >= QUIET || now - pret >= 1500)) || (!pret && now - t0 >= 4000 && document.readyState === "complete" && navigator.onLine === false)) { requestAnimationFrame(reveal); return; }
    setTimeout(tick, 40); })();
  /* page revenue de l'historique (bfcache) : rien à attendre */
  addEventListener("pageshow", function (e) { if (e.persisted) reveal(); });
})();
/* ⬇ Mise à jour sans manipulation (04/12/2026, demande de l'enseignant : « que les mises à jour se fassent sans avoir autant de manipulations ») :
   quand une nouvelle version du service worker prend la main juste après l'ouverture de la page (moins de 40 s, la page vient d'être servie
   par l'ancienne version), la page se recharge une fois d'elle-même ; jamais pendant une saisie, une fenêtre ouverte ou une leçon lancée
   (window.epsBusyNow d'eps-home.js), jamais dans un cadre ni deux fois de suite (sessionStorage). Plus besoin de fermer et rouvrir l'appli. */
(function () {
  try { if (!("serviceWorker" in navigator) || window.top !== window || location.protocol === "file:") return; } catch (e) { return; }
  var t0 = Date.now(), had = !!navigator.serviceWorker.controller;
  /* 08/12/2026 : page déjà lue dans la nouvelle version (eps-sw.js, « net ») : rien à recharger */
  if (had) addEventListener("load", function () { try { navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.epsSrc) window.EPS_SRC = e.data.epsSrc; }); navigator.serviceWorker.controller.postMessage("eps-src"); } catch (e) {} });
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!had || window.EPS_SRC === "net") return; /* première installation : la page est déjà à jour */
    try { var k = "eps.swreload", last = +sessionStorage.getItem(k) || 0; if (Date.now() - last < 120000) return;
      if (Date.now() - t0 > 40000) return; if (window.epsBusyNow && window.epsBusyNow()) return;
      var a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
      sessionStorage.setItem(k, String(Date.now())); location.reload(); } catch (e) {}
  });
})();

/* ＋ / ✕ Listes des paramètres en lignes (04/12/2026, demande de l'enseignant : « je dois remplir les critères ligne par ligne dans un gros
   bloc texte ; j'aimerais un ＋ pour ajouter et une simple croix pour supprimer »). EPSLE.mount(textarea, {fixed}) : la zone de texte reste
   la valeur (une ligne par élément, lue par l'enregistrement comme avant) mais elle est cachée ; à sa place, une ligne par élément avec ✕,
   ↑ ↓ pour ranger, « ＋ Ajouter » en bas. Entrée = nouvelle ligne en dessous ; coller plusieurs lignes = autant d'éléments.
   Liste à nombre fixe (fixed) : renommer seulement (ni ✕, ni ＋, ni ↑ ↓). Rien n'est enregistré avant « 💾 Enregistrer ».
   ta._leSet() redessine les lignes après un changement de ta.value (bouton ↺ Défaut). Utilisé par 🎛 Paramètres (eps-shell.js, console). */
(function () {
  function css() { if (document.getElementById("eps-le-css")) return; var s = document.createElement("style"); s.id = "eps-le-css";
    s.textContent = ".eps-le{margin-top:6px;display:flex;flex-direction:column;gap:4px}.eps-le-r{display:flex;align-items:stretch}.eps-le .eps-le-r input{flex:1;min-width:0;width:auto;margin:0;height:40px;box-sizing:border-box;border:1.5px solid #E6E1D6;border-radius:4px 0 0 4px;padding:0 10px;font:15px system-ui,sans-serif;background:#fff;color:#14171C}.eps-le-r input:focus{outline:2px solid var(--app,#4F46E5);outline-offset:-2px}.eps-le-r button{flex:none;width:40px;height:40px;box-sizing:border-box;border:1.5px solid #E6E1D6;border-left:0;background:#fff;color:#14171C;font:700 15px system-ui,sans-serif;cursor:pointer;border-radius:0;padding:0;display:inline-flex;align-items:center;justify-content:center}.eps-le-r button:last-child{border-radius:0 4px 4px 0}.eps-le-r button[data-le-x]{color:#C62828;font-size:17px}.eps-le-r button:disabled{opacity:.3;cursor:default}.eps-le-r.fx input{border-radius:4px}.eps-le-n{flex:none;width:30px;display:inline-flex;align-items:center;justify-content:center;font:700 13px system-ui;color:#8A8F99}.eps-le-add{align-self:flex-start;height:38px;border:1.5px dashed #C9C4B8;background:#fff;border-radius:4px;padding:0 14px;font:700 14px system-ui,sans-serif;color:#14171C;cursor:pointer}.eps-le-e{font:13px system-ui;color:#8A8F99;padding:4px 0}.eps-le-h{flex:none;width:30px;display:inline-flex;align-items:center;justify-content:center;font-size:18px;color:#8A8F99;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none}.eps-le-r.drag{opacity:.85;box-shadow:0 6px 18px rgba(0,0,0,.18);position:relative;z-index:2;background:#fff}.eps-le-f{display:flex;align-items:center;gap:10px}.eps-le-c{font:600 13px system-ui;color:#8A8F99}";
    (document.head || document.documentElement).appendChild(s); }
  function mount(ta, opt) { if (!ta || ta._leSet) return; opt = opt || {}; css(); var fixed = +opt.fixed || 0;
    var box = document.createElement("div"); box.className = "eps-le"; ta.style.display = "none"; ta.parentNode.insertBefore(box, ta.nextSibling);
    var vals = function () { return String(ta.value || "").split("\n").map(function (x) { return x.trim(); }).filter(function (x, i, a) { return x || fixed; }); };
    var L = [];
    var SEP = opt.sep || "", CAT = (opt.cat || []).map(function (x) { return String(x).trim(); }).filter(Boolean);
    var write = function () { ta._leW = 1; try { ta.value = L.join("\n"); } finally { ta._leW = 0; } try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {} try { ta.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} };
    var part = function (v) { v = String(v || ""); var i = SEP ? v.indexOf(SEP) : -1; return i < 0 ? [v, ""] : [v.slice(0, i).trim(), v.slice(i + 1).trim()]; };
    var join = function (a, b) { a = String(a || "").trim(); b = String(b || "").trim(); return b ? a + (SEP === "|" ? " | " : " : ") + b : a; };
    var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); };
    function draw(focus) {
      box.innerHTML = L.map(function (v, i) { return '<div class="eps-le-r' + (fixed ? " fx" : "") + '" data-i="' + i + '">' + (fixed ? '<span class="eps-le-n">' + (i + 1) + "</span>" : '<span class="eps-le-h" data-le-h title="Glisser pour ranger" aria-label="Glisser pour ranger">⠿</span>') + (SEP ? '<input type="text" data-le-a1 value="' + esc(part(v)[0]) + '" aria-label="Nom ' + (i + 1) + '" placeholder="Nom" enterkeyhint="next" style="flex:0 1 34%;border-radius:4px 0 0 4px"><input type="text" data-le-a2 value="' + esc(part(v)[1]) + '" aria-label="Texte ' + (i + 1) + '" placeholder="Texte" enterkeyhint="next" style="border-radius:0;border-left:0">' : '<input type="text"' + (opt.kbd ? " data-eps-kbd" : "") + ' value="' + esc(v) + '" aria-label="Élément ' + (i + 1) + '" enterkeyhint="next">') +
        (fixed ? "" : '<button type="button" data-le-u title="Monter" aria-label="Monter"' + (i ? "" : " disabled") + '>↑</button><button type="button" data-le-d title="Descendre" aria-label="Descendre"' + (i < L.length - 1 ? "" : " disabled") + '>↓</button><button type="button" data-le-x title="Supprimer" aria-label="Supprimer">✕</button>') + "</div>"; }).join("") +
        (L.length || fixed ? "" : '<div class="eps-le-e">Liste vide.</div>') + (fixed ? "" : '<div class="eps-le-f"><button type="button" class="eps-le-add" data-le-a>＋ Ajouter</button><span class="eps-le-c">' + L.filter(function (x) { return String(x).trim(); }).length + " élément" + (L.filter(function (x) { return String(x).trim(); }).length > 1 ? "s" : "") + "</span></div>") + (function () { if (fixed || !CAT.length) return ""; var low = L.map(function (x) { return String(x).trim().toLowerCase(); }), M = CAT.filter(function (c) { return low.indexOf(c.toLowerCase()) < 0; }); return M.length ? '<div class="eps-le-cat" style="margin-top:6px"><div style="font:700 13px system-ui;color:#8A8F99;margin-bottom:4px">Proposés : touche pour remettre</div><div style="display:flex;flex-wrap:wrap">' + M.map(function (c) { return '<button type="button" data-le-cat="' + CAT.indexOf(c) + '" style="min-height:40px;padding:0 12px;border:1.5px solid #E6E1D6;background:#fff;color:#14171C;font:600 14px system-ui;border-radius:0;margin:0 -1.5px -1.5px 0;cursor:pointer;text-align:left">＋ ' + esc(c.length > 70 ? c.slice(0, 69) + "…" : c) + "</button>"; }).join("") + "</div></div>" : ""; })();
      if (focus != null) { var fr = box.querySelectorAll(".eps-le-r")[focus], f = fr && fr.querySelector("input"); if (f) { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {} } } }
    box.addEventListener("input", function (e) { var r = e.target.closest(".eps-le-r"); if (!r) return; if (SEP) { var a1 = r.querySelector("[data-le-a1]"), a2 = r.querySelector("[data-le-a2]"); L[+r.dataset.i] = join(a1 && a1.value, a2 && a2.value); } else L[+r.dataset.i] = e.target.value; write(); var c = box.querySelector(".eps-le-c"), n = L.filter(function (x) { return String(x).trim(); }).length; if (c) c.textContent = n + " élément" + (n > 1 ? "s" : ""); });
    box.addEventListener("paste", function (e) { var r = e.target.closest(".eps-le-r"); if (!r || fixed) return; var t = (e.clipboardData || window.clipboardData).getData("text") || ""; if (t.indexOf("\n") < 0) return;
      e.preventDefault(); var i = +r.dataset.i, P = t.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); if (!P.length) return; var cur = L[i]; L.splice.apply(L, [i, 1].concat(cur.trim() ? [cur].concat(P) : P)); write(); draw(i + P.length - (cur.trim() ? 0 : 1)); });
    box.addEventListener("keydown", function (e) { var r = e.target.closest(".eps-le-r"); if (!r || e.key !== "Enter") return; e.preventDefault(); var i = +r.dataset.i;
      if (fixed) { var nr = box.querySelectorAll(".eps-le-r")[i + 1], n = nr && nr.querySelector("input"); if (n) n.focus(); return; } if (SEP && e.target.hasAttribute("data-le-a1")) { var a2 = r.querySelector("[data-le-a2]"); if (a2) a2.focus(); return; } L.splice(i + 1, 0, ""); write(); draw(i + 1); });
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var r = b.closest(".eps-le-r"), i = r ? +r.dataset.i : -1;
      if (b.hasAttribute("data-le-cat")) { var cv = CAT[+b.getAttribute("data-le-cat")]; if (cv) { L.push(cv); write(); draw(); } return; }
      if (b.hasAttribute("data-le-a")) { L.push(""); write(); draw(L.length - 1); return; }
      if (b.hasAttribute("data-le-x")) { var gone = L.splice(i, 1)[0]; write(); draw(); if (String(gone || "").trim() && window.EPSD && EPSD.undo) EPSD.undo("« " + String(gone).trim() + " » retiré de la liste", function () { L.splice(Math.min(i, L.length), 0, gone); write(); draw(i); }); return; }
      if (b.hasAttribute("data-le-u") && i > 0) { L.splice(i - 1, 0, L.splice(i, 1)[0]); write(); draw(i - 1); return; }
      if (b.hasAttribute("data-le-d") && i < L.length - 1) { L.splice(i + 1, 0, L.splice(i, 1)[0]); write(); draw(i + 1); } });
    /* ⠿ glisser pour ranger (05/12/2026) : doigt ou souris sur la poignée, la ligne suit ; lâcher = nouvel ordre */
    box.addEventListener("pointerdown", function (e) { var h = e.target.closest("[data-le-h]"); if (!h) return; e.preventDefault(); var row = h.closest(".eps-le-r"), from = +row.dataset.i, rows = [].slice.call(box.querySelectorAll(".eps-le-r")), y0 = e.clientY, to = from;
      var mids = rows.map(function (r) { var b = r.getBoundingClientRect(); return b.top + b.height / 2; }), hgt = row.getBoundingClientRect().height + 4;
      row.classList.add("drag"); try { h.setPointerCapture(e.pointerId); } catch (x) {}
      var mv = function (ev) { var dy = ev.clientY - y0, y = mids[from] + dy;
        to = Math.max(0, Math.min(rows.length - 1, mids.filter(function (m, k) { return k !== from && y > m; }).length));
        row.style.transform = "translateY(" + dy + "px)"; rows.forEach(function (r, k) { if (k === from) return; var sh = (from < to && k > from && k <= to) ? -hgt : (from > to && k >= to && k < from) ? hgt : 0; r.style.transform = sh ? "translateY(" + sh + "px)" : ""; r.style.transition = "transform .12s"; }); };
      var up = function () { h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); row.classList.remove("drag");
        if (to !== from) { L.splice(to, 0, L.splice(from, 1)[0]); write(); } draw(); };
      h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up); });
    ta._leSet = function () { L = vals(); if (fixed) { while (L.length < fixed) L.push(""); } draw(); };
    ta._leSet(); }
  window.EPSLE = { mount: mount, all: function (root, defs, attr) { attr = attr || "data-p"; (defs || []).forEach(function (d) { if (d.type !== "list") return; var f = root.querySelector("textarea[" + attr + '="' + (window.CSS && CSS.escape ? CSS.escape(d.id) : d.id) + '"]'); if (f) mount(f, { fixed: d.fixed, cat: Array.isArray(d.def) ? d.def : [], sep: d.sep || "" }); }); } };
})();

/* ▣ UN SEUL ÉTAT « SÉLECTIONNÉ » PARTOUT (07/12/2026, remarque de l'enseignant : « sous certains boutons une petite barre de couleur, pour
   d'autres le bouton change de couleur, pour d'autres pas grand-chose de visuel »). Tout onglet, segment, puce ou filtre choisi = un bloc
   plein sombre (#232830, texte blanc) ; sur une barre ou un thème sombre, le bloc inverse (clair, texte sombre). Jamais de barre de couleur
   sous le bouton, jamais la couleur de l'appli, jamais un simple fond pâle. Les couleurs qui portent un sens restent (degrés rouge / orange /
   vert, formations d'Acrosport, thèmes R / M / C du Cross-training, présent / absent, validations).
   Tout NOUVEAU choix prend la classe `on` dans un des conteneurs ci-dessous, ou s'ajoute à cette liste : ne pas écrire une couleur à part. */
(function () {
  try {
    var A = [
      /* espace enseignant, fiches de leçon, évaluation, groupes, club, manière, partenaire en or (modules communs) */
      ".epst-tb>button.seg.on", ".epst-tb>button.cur", ".epst-tb>button.open", ".epst-vm button.on", ".lc-b.on", ".lc-top button.on", ".pp-hs button.on", ".pp-seg button.on:not(.g)", ".lc-moi button.on",
      ".lc-who button.on", ".lc-cvf button.on", ".lc-pvt>button.on", ".lc-sqs>button.on", ".lc-seg>button.on", ".lc-trseg button.on", ".lc-trp button.on", ".lc-gtabs button.on", ".lc-pastabs button.cur",
      ".epspn .cs button.on", ".sdd-seg button.on", ".epse-seg button.on", ".epse-gpos button.on", ".epse-tabs button.on", ".epse-sub button.on", ".epse-li.on", ".epse-btn.on", ".co-b.on", ".co-t.on", ".gr-b.on", ".tz-c.on",
      "#ecb .ecb-tabs button.on", "#ecb .ecb-grp>button.on", ".emn-tabs button.on", ".emn-seg button.on", ".emn-snap button.on", ".emn-mt button.on", ".eor-seg .on", ".eor-names .on",
      /* applis d'activité et outils */
      ".subtabs button.on", ".chipsel button.on", ".seg button.on:not([data-f]):not(.hz):not(.o):not(.n):not(.z):not(.good):not(.mid):not(.bad)", ".sg button.on", ".sg>button.on", ".chip.on:not(.none)", ".csub button.on", ".nat button.on",
      ".tks-who button.on", ".bgt-sg button.on", ".exf-who button.on", ".prelist button.on", ".modes button.on", ".puce.on:not(.R):not(.M):not(.C)", ".bascule button.on", ".outils button.on", ".bkcs button.on",
      ".subt button.on", ".etabs button.on", ".sgm button.on", ".niv-mini button.on", ".niveaux button.on", ".bb-nav button.on", ".bb-seg>button.on", ".cts-seg button.on", ".ev-it.on", ".obs-gb button.on",
      ".tabs button.on", ".pl-sg button.on", ".b.clsb.on", ".seg .b.on:not(.good):not(.mid):not(.bad)", ".phc button.on", ".tdzm button.on", ".lchips button.on", ".tl.on", ".tool.on", ".cchip.on", ".coe-sub button.on", ".niv button.on",
      ".gpick button.on", ".ecart button.on", ".rprow button.on", ".sitcats button.on", ".evnames button.on", ".evrep button.on", ".evst button.on", ".byn button.on", ".bwhy button.on", ".plots button.on", ".rem .rbar button.on",
      "#chr .ch-seg button.on", "#chr .ch-tg button.on", "#chr .ch-gr button.on", ".lvseg button.on", ".lvh-p button.on", ".lvfs button.on", ".sv2c button.on", ".ed-t button.on", ".fmt button.on",
      ".lvall button.on", ".vmat button.on", ".vseg button.on", ".phb button.on", ".snl button.on", ".stpb button.on", ".mat .tools button.on", ".dojoTools button.on:not(.who)", ".classBtn.on", ".rchip.on",
      "nav.onglets button.actif", "body>.tabs>.tab.on", ".top .tb.on", "#epsc-x button.on", ".nav button.on"
    ].join(","), R = "html:root:root :is(" + A + ")";
    /* Cross-training en thème sombre : les modules communs y sont inversés par un filtre (le bloc sombre y devient clair tout seul) ;
         seuls les écrans propres à l'appli, dessinés en sombre, prennent le bloc clair. */
      var css = "html{--eps-sel:#232830;--eps-sel-t:#fff}html.ct-sombre :is(.puce.on,.niv-mini button.on,.niveaux button.on,.bb-nav button.on,.bb-seg>button.on,nav.onglets button.actif),html.ct-sombre:not(.eps-1bar) .epst-tb>button:is(.seg.on,.cur,.open){--eps-sel:#EDEEF0;--eps-sel-t:#14171C}" +
      R + "{background:var(--eps-sel)!important;background-image:none!important;color:var(--eps-sel-t)!important;border-color:var(--eps-sel)!important;box-shadow:none!important;outline:0!important;text-decoration:none!important}" +
      R + " :is(span,small,b,i,em,strong,u){color:inherit!important}" + R + "::after{display:none!important}" +
      /* sur une barre sombre : le bloc inverse */
      "html:root:root .epst-nav button.on,html:root:root .tk-bar>button.on{background:#EDEEF0!important;color:#14171C!important;box-shadow:none!important}";
    var st = document.createElement("style"); st.id = "eps-sel-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
})();

/* ✅ Listes à cocher, calendrier et choix d'heure de l'appli (11/12/2026, demandes de l'enseignant : « plus de liste à taper en allant à la ligne,
   des éléments à valider et supprimer » ; plus de calendrier Android ; listes déroulantes de l'appli aussi sur les pages sans eps-home.js).
   1. EPSLE (ci-dessus) gagne : `cat` = éléments proposés (les retirés restent à un appui, « ＋ élément »), `sep` = petite fiche à deux cases
      (« Nom : texte », « Libellé | adresse ») ; EPSLE.all passe les valeurs par défaut du réglage comme catalogue.
   2. Toute zone de texte « un / une par ligne » (placeholder, aria-label ou intitulé juste avant) devient d'elle-même une liste EPSLE, partout
      (paramètres, préparation de leçon, séquences, EVARS…) ; la zone reste la valeur lue par l'appli (événements input et change envoyés ;
      une valeur écrite par le code redessine la liste). data-eps-raw pour garder une zone brute.
   3. EPSCAL : un appui sur un champ date / heure / date et heure / mois ouvre le calendrier ou le choix d'heure de l'appli (au-dessus de tout) ;
      EPSCAL.date({titre, min, max, value}, cb) et EPSCAL.time({titre, value}, cb) pour le code. data-eps-native pour garder celui du système.
   4. EPSSELP (listes déroulantes → fenêtre de boutons) vit ici : il marche aussi sur les pages sans eps-home.js (Pose des balises…). */
(function () {
  if (window.EPSCAL) return;
  var esc = function (t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var BTN = "min-height:44px;padding:0 14px;border:1.5px solid #C9C3B6;background:#fff;color:#14171C;border-radius:0;font:700 15px system-ui,sans-serif;cursor:pointer;margin:0 -1.5px 0 0";
  function shell(titre) { var o = document.createElement("div"); o.className = "eps-calp"; o.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(20,23,28,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif;-webkit-user-select:none;user-select:none";
    o.innerHTML = '<div role="dialog" aria-modal="true" style="background:#fff;color:#14171C;max-width:460px;width:100%;max-height:90vh;overflow:auto;border-radius:4px;padding:14px 16px;border-top:5px solid #14171C"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><b style="flex:1;font-size:18px">' + esc(titre || "Choisir") + '</b><button type="button" data-cx style="' + BTN + '">✕ Fermer</button></div><div data-cb></div></div>';
    document.body.appendChild(o); o.addEventListener("click", function (e) { if (e.target === o || (e.target.closest && e.target.closest("[data-cx]"))) o.remove(); }); return o; }
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var p2 = function (n) { return String(n).padStart(2, "0"); }, ymd = function (d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); };
  function date(op, cb) { op = op || {}; var o = shell(op.titre || "Choisir une date"), B = o.querySelector("[data-cb]"), today = ymd(new Date()), v = /^\d{4}-\d\d-\d\d/.test(op.value || "") ? op.value.slice(0, 10) : today, m = new Date(v + "T12:00"); m.setDate(1);
    var ok = function (d) { return (!op.min || d >= op.min) && (!op.max || d <= op.max); };
    function draw() { var y = m.getFullYear(), mo = m.getMonth(), first = (new Date(y, mo, 1).getDay() + 6) % 7, n = new Date(y, mo + 1, 0).getDate(), h = "";
      h += '<div style="display:flex;align-items:center;margin-bottom:8px"><button type="button" data-cm="-1" style="' + BTN + '" aria-label="Mois précédent">‹</button><b style="flex:1;text-align:center;font-size:17px">' + MOIS[mo] + " " + y + '</b><button type="button" data-cm="1" style="' + BTN + ';margin:0" aria-label="Mois suivant">›</button></div>';
      h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font:700 13px system-ui;color:#6A6F78;margin-bottom:4px">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (x) { return "<span>" + x + "</span>"; }).join("") + '</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:0">';
      for (var i = 0; i < first; i++) h += "<span></span>";
      for (var d = 1; d <= n; d++) { var k = y + "-" + p2(mo + 1) + "-" + p2(d), on = k === v, en = ok(k); h += '<button type="button" data-cd="' + k + '"' + (en ? "" : " disabled") + ' style="min-height:46px;border:1px solid #E6E1D6;margin:0 -1px -1px 0;background:' + (on ? "#14171C" : k === today ? "#EEF3FB" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ";font:700 16px system-ui;border-radius:0;cursor:pointer;opacity:" + (en ? 1 : 0.3) + '">' + d + "</button>"; }
      h += '</div><div style="display:flex;margin-top:12px">' + (ok(today) ? '<button type="button" data-cd="' + today + '" style="' + BTN + '">Aujourd\'hui</button>' : "") + (op.clear ? '<button type="button" data-cc style="' + BTN + '">Effacer</button>' : "") + "</div>";
      B.innerHTML = h; }
    B.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.hasAttribute("data-cm")) { m.setMonth(m.getMonth() + +b.getAttribute("data-cm")); draw(); return; }
      if (b.hasAttribute("data-cc")) { o.remove(); cb(""); return; } if (b.hasAttribute("data-cd")) { o.remove(); cb(b.getAttribute("data-cd")); } });
    draw(); }
  function time(op, cb) { op = op || {}; var o = shell(op.titre || "Choisir une heure"), B = o.querySelector("[data-cb]"), v = /^\d\d:\d\d/.test(op.value || "") ? op.value.slice(0, 5) : "", H = v ? +v.slice(0, 2) : new Date().getHours(), M = v ? +v.slice(3, 5) : 0, step = Math.max(1, Math.round((+op.step || 300) / 60)); if (step > 30) step = 30;
    function cell(attr, val, on, lab) { return '<button type="button" ' + attr + '="' + val + '" style="min-height:44px;border:1px solid #E6E1D6;margin:0 -1px -1px 0;background:' + (on ? "#14171C" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';font:700 16px system-ui;border-radius:0;cursor:pointer">' + lab + "</button>"; }
    function draw() { var h = '<div style="font:700 13px system-ui;color:#6A6F78;margin:0 0 4px">Heure</div><div style="display:grid;grid-template-columns:repeat(6,1fr)">';
      for (var i = 0; i < 24; i++) h += cell("data-ch", i, i === H, p2(i) + " h"); h += '</div><div style="font:700 13px system-ui;color:#6A6F78;margin:10px 0 4px">Minutes</div><div style="display:grid;grid-template-columns:repeat(6,1fr)">';
      for (var mm = 0; mm < 60; mm += (step < 5 ? 5 : step)) h += cell("data-cn", mm, mm === M, p2(mm)); h += '</div><div style="display:flex;margin-top:12px;align-items:center"><b style="flex:1;font-size:22px">' + p2(H) + ":" + p2(M) + "</b>" + (op.clear ? '<button type="button" data-cc style="' + BTN + '">Effacer</button>' : "") + '<button type="button" data-ck style="' + BTN + ';background:#14171C;color:#fff;border-color:#14171C;margin:0">Valider</button></div>'; B.innerHTML = h; }
    B.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.hasAttribute("data-ch")) { H = +b.getAttribute("data-ch"); draw(); return; } if (b.hasAttribute("data-cn")) { M = +b.getAttribute("data-cn"); draw(); return; }
      if (b.hasAttribute("data-cc")) { o.remove(); cb(""); return; } if (b.hasAttribute("data-ck")) { o.remove(); cb(p2(H) + ":" + p2(M)); } });
    draw(); }
  function lab(el) { var t = el.getAttribute("aria-label") || el.title || ""; if (!t && el.id) { var l = document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + '"]'); if (l) t = l.textContent; }
    if (!t) { var p = el.previousElementSibling; if (p && /^(LABEL|B|SPAN|H3|H4|SMALL|STRONG|DIV)$/.test(p.tagName) && (p.textContent || "").length < 160) t = p.textContent; } return String(t || "").replace(/[:…]+\s*$/, "").trim(); }
  function setVal(el, v) { if (el.value === v) return; el.value = v; try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {} try { el.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) {} }
  function pick(el) { var ty = (el.getAttribute("type") || "").toLowerCase(), t = lab(el), clear = !el.required;
    if (ty === "date") date({ titre: t || "Choisir une date", min: el.min, max: el.max, value: el.value, clear: clear }, function (d) { setVal(el, d); });
    else if (ty === "month") date({ titre: t || "Choisir un mois", value: el.value ? el.value + "-01" : "", clear: clear }, function (d) { setVal(el, d ? d.slice(0, 7) : ""); });
    else if (ty === "time") time({ titre: t || "Choisir une heure", value: el.value, step: el.step, clear: clear }, function (h) { setVal(el, h); });
    else if (ty === "datetime-local") date({ titre: t || "Choisir le jour", min: (el.min || "").slice(0, 10), max: (el.max || "").slice(0, 10), value: el.value }, function (d) { if (!d) return setVal(el, ""); time({ titre: "Heure", value: (el.value || "").slice(11, 16), step: el.step }, function (h) { setVal(el, d + "T" + (h || "08:00")); }); }); }
  function dok(t) { var el = t && t.closest && t.closest("input"); if (!el) return null; var ty = (el.getAttribute("type") || "").toLowerCase(); return /^(date|time|datetime-local|month)$/.test(ty) && !el.disabled && !el.readOnly && !el.hasAttribute("data-eps-native") && !window.EPS_CAL_OFF ? el : null; }
  var lastD = 0;
  ["mousedown", "pointerdown", "touchend", "click"].forEach(function (ev) { document.addEventListener(ev, function (e) { var el = dok(e.target); if (!el) return; if (ev !== "pointerdown" || e.pointerType === "mouse") e.preventDefault();
    if (ev === "click" || ev === "touchend" || ev === "mousedown") { if (Date.now() - lastD < 500) return; lastD = Date.now(); try { el.blur(); } catch (er) {} pick(el); } }, { capture: true, passive: false }); });
  document.addEventListener("keydown", function (e) { var el = dok(e.target); if (el && (e.key === " " || e.key === "Enter")) { e.preventDefault(); pick(el); } }, true);
  window.EPSCAL = { date: date, time: time, open: pick };

  /* ▤ listes déroulantes → fenêtre de boutons (déplacé d'eps-home.js : aussi sur les pages sans eps-home.js) */
  if (!window.EPSSELP) (function () { var last = 0;
    /* 01/01/2027 (demande de l'enseignant : « des formats de sélection avec plein de choses qui s'accumulent, il faut que ce soit pratique ») : des cases côte à côte
       au lieu d'une longue pile ; nombres = pavé de cases carrées ; plus de 24 choix écrits = initiales en haut pour sauter à la bonne lettre */
    function open(sel) { var o = document.getElementById("eps-selp"); if (o) o.remove(); o = document.createElement("div"); o.id = "eps-selp";
      var OP = [].filter.call(sel.options, function (x) { return !x.hidden; }), T = OP.map(function (x) { return String(x.textContent || "").replace(/\s+/g, " ").trim(); }), n = OP.length, L = T.reduce(function (m, t) { return Math.max(m, t.length); }, 0),
        num = n > 4 && T.filter(function (t) { return /^[-–—]$|^\D{0,2}\d{1,4}([.,:h]\d{1,2})?\s?(%|min|s|m|kg|cm|h|\/\s?\d+)?$/.test(t) || !t; }).length >= n - 1, w = num ? 74 : L <= 12 ? 132 : L <= 26 ? 210 : L <= 48 ? 300 : 0, cols = n <= 3 && L > 12 ? 0 : w, ini = !num && n > 24,
        J = window.EPSSOL && EPSSOL.on, on0 = J ? "#FFD84A" : "#14171C", on1 = J ? "#14171C" : "#fff";
      o.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(20,23,28,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif";
      var h = '<div role="dialog" aria-modal="true" style="background:#fff;color:#14171C;max-width:' + (num ? 560 : cols && n > 6 ? 860 : 600) + 'px;width:100%;max-height:90vh;display:flex;flex-direction:column;border-radius:' + (J ? 0 : 4) + "px;border-top:6px solid " + on0 + '"><div style="display:flex;align-items:center;gap:10px;padding:14px 16px 10px"><b style="flex:1;font-size:20px;line-height:1.2">' + esc(lab(sel) || (sel.options[0] && sel.options[0].value === "" ? sel.options[0].textContent : "Choisir")) + '</b><button type="button" data-x style="min-height:48px;padding:0 16px;border:1.5px solid #C9C3B6;background:#fff;border-radius:3px;font:700 15px system-ui">✕ Fermer</button></div>';
      if (ini) { var I = []; T.forEach(function (t) { var c = (t.normalize("NFD").replace(/[^A-Za-z0-9]/g, "")[0] || "").toUpperCase(); if (c && I.indexOf(c) < 0) I.push(c); }); h += '<div style="display:flex;flex-wrap:wrap;gap:4px;padding:0 16px 10px">' + I.sort().map(function (c) { return '<button type="button" data-ini="' + c + '" style="min-width:44px;min-height:44px;border:0;background:#EEF0F3;color:#14171C;font:800 16px system-ui;cursor:pointer">' + c + "</button>"; }).join("") + "</div>"; }
      var grp = null, body = "", G0 = '<div style="display:grid;gap:8px;grid-template-columns:' + (cols ? "repeat(auto-fill,minmax(" + cols + "px,1fr))" : "1fr") + '">', op0 = 0;
      [].forEach.call(sel.options, function (op, i) { if (op.hidden) return; var g = op.parentNode && op.parentNode.tagName === "OPTGROUP" ? op.parentNode.label : null;
        if (g !== grp) { grp = g; if (op0) { body += "</div>"; op0 = 0; } if (g) body += '<div style="font:800 15px system-ui;color:#4A5260;margin:14px 0 8px">' + esc(g) + "</div>"; }
        if (!op0) { body += G0; op0 = 1; }
        var on = i === sel.selectedIndex, t = String(op.textContent || "").replace(/\s+/g, " ").trim(); body += '<button type="button" data-i="' + i + '" data-l="' + (t.normalize("NFD").replace(/[^A-Za-z0-9]/g, "")[0] || "").toUpperCase() + '" aria-pressed="' + on + '"' + (op.disabled ? " disabled" : "") + ' style="min-height:56px;padding:' + (num ? "4px" : "8px 12px") + ";text-align:" + (num ? "center" : "left") + ";border:2px solid " + (on ? on0 : "#D9DCE1") + ";background:" + (on ? on0 : "#fff") + ";color:" + (on ? on1 : "#14171C") + ";font:700 " + (num ? 20 : 17) + 'px/1.2 system-ui;border-radius:0;cursor:pointer;opacity:' + (op.disabled ? ".45" : "1") + '">' + (on && !num ? "✓ " : "") + (esc(t) || "—") + "</button>"; });
      o.innerHTML = h + '<div style="overflow:auto;padding:4px 16px 18px">' + body + (op0 ? "</div>" : "") + "</div></div>"; document.body.appendChild(o);
      o.onclick = function (e) { var b = e.target.closest && e.target.closest("button"); if (e.target === o || (b && b.hasAttribute("data-x"))) { o.remove(); return; }
        if (b && b.hasAttribute("data-ini")) { var z = o.querySelector('[data-l="' + b.getAttribute("data-ini") + '"]'); if (z) z.scrollIntoView({ block: "start", behavior: "smooth" }); return; } if (!b || !b.hasAttribute("data-i")) return;
        var i = +b.getAttribute("data-i"); o.remove(); if (i === sel.selectedIndex) return; sel.selectedIndex = i;
        try { sel.dispatchEvent(new Event("input", { bubbles: true })); } catch (er) {} try { sel.dispatchEvent(new Event("change", { bubbles: true })); } catch (er) {} };
      var cur = o.querySelector('[data-i="' + sel.selectedIndex + '"]'); if (cur && n > 12) try { cur.scrollIntoView({ block: "center" }); } catch (e) {} }
    function ok(t) { var sel = t && t.closest && t.closest("select"); return sel && !sel.multiple && !sel.disabled && !sel.hasAttribute("data-eps-native") && sel.options.length ? sel : null; }
    ["mousedown", "pointerdown", "touchend", "click"].forEach(function (ev) { document.addEventListener(ev, function (e) { var sel = ok(e.target); if (!sel) return; if (ev !== "pointerdown" || e.pointerType === "mouse") e.preventDefault();
      if (ev === "click" || ev === "touchend" || ev === "mousedown") { if (Date.now() - last < 500) return; last = Date.now(); try { sel.blur(); } catch (er) {} open(sel); } }, { capture: true, passive: false }); });
    document.addEventListener("keydown", function (e) { var sel = ok(e.target); if (sel && (e.key === " " || e.key === "Enter" || e.key === "ArrowDown" && e.altKey)) { e.preventDefault(); open(sel); } }, true);
    window.EPSSELP = { open: open }; })();

  /* zones « un par ligne » → listes EPSLE, d'office */
  var RX = /\b(un|une)\s+par\s+ligne\b/i;
  function hint(ta) { var t = (ta.getAttribute("placeholder") || "") + " " + (ta.getAttribute("aria-label") || ""); var p = ta.previousElementSibling; if (p && (p.textContent || "").length < 300) t += " " + p.textContent;
    if (ta.id) { var l = document.querySelector('label[for="' + (window.CSS && CSS.escape ? CSS.escape(ta.id) : ta.id) + '"]'); if (l) t += " " + l.textContent; } return t; }
  function sepOf(h) { if (/«[^»]*\S\s*\|\s*\S[^»]*»/.test(h)) return "|"; if (/«[^»]*\S\s:\s\S[^»]*»/.test(h) && !/\b(une icône puis)\b/i.test(h)) return ":"; return ""; }
  var D = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  function auto(ta) { if (ta._leSet && !ta._tidy) { ta._tidy = 1; if (RX.test(hint(ta))) tidy(ta); } if (ta._leSet || ta._leNo || ta.readOnly || ta.disabled || ta.hasAttribute("data-eps-raw") || !window.EPSLE) return; var h = hint(ta); if (!RX.test(h)) { ta._leNo = 1; return; }
    var cat = String(D.get.call(ta) || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    try { Object.defineProperty(ta, "value", { configurable: true, get: function () { return D.get.call(ta); }, set: function (v) { D.set.call(ta, v); if (!ta._leW && ta._leSet) try { ta._leSet(); } catch (e) {} } }); } catch (e) {}
    try { var xc = JSON.parse(ta.getAttribute("data-eps-cat") || "[]"); if (Array.isArray(xc)) xc.forEach(function (x) { x = String(x).trim(); if (x && cat.indexOf(x) < 0) cat.push(x); }); } catch (e) {}
    EPSLE.mount(ta, { cat: cat, sep: sepOf(h), kbd: ta.hasAttribute("data-eps-kbd") }); tidy(ta); }
  /* l'intitulé ne dit plus « (un par ligne) » : ce n'est plus une zone à taper */
  function tidy(ta) { try { var R = /\s*\((un|une)\s+par\s+ligne[^)]*\)|,?\s*(un|une)\s+par\s+ligne\b/gi, roots = [ta.previousElementSibling, ta.parentNode]; roots.forEach(function (r) { if (!r || r === document.body) return; var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), n, k = 0; while ((n = w.nextNode()) && k++ < 40) { if (RX.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest(".eps-le"))) n.nodeValue = n.nodeValue.replace(R, ""); } }); if (ta.placeholder) ta.placeholder = ta.placeholder.replace(R, ""); } catch (e) {} }
  var tq = 0; function scan() { tq = 0; try { [].forEach.call(document.querySelectorAll("textarea"), auto); } catch (e) {} }
  function soon() { if (!tq) tq = setTimeout(scan, 120); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan); else scan();
  try { new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();

/* ▣ Réglage à choix : un champ <input data-eps-opts="a|b|c" data-eps-optl="A|B|C"> devient une barre de boutons collés (11/12/2026 : plus de mot à taper) */
(function () { function seg(inp) { if (inp._segOk) return; inp._segOk = 1; var O = inp.getAttribute("data-eps-opts").split("|"), T = (inp.getAttribute("data-eps-optl") || "").split("|");
    var box = document.createElement("div"); box.style.cssText = "display:flex;flex-wrap:wrap;margin-top:6px"; inp.style.display = "none"; inp.parentNode.insertBefore(box, inp.nextSibling);
    function draw() { var v = String(inp.value || "").trim().toLowerCase(); box.innerHTML = O.map(function (o, i) { var on = o.toLowerCase() === v; return '<button type="button" data-o="' + i + '" style="min-height:44px;padding:0 14px;border:1.5px solid ' + (on ? "#232830" : "#E6E1D6") + ";background:" + (on ? "#232830" : "#fff") + ";color:" + (on ? "#fff" : "#14171C") + ';font:700 15px system-ui;border-radius:0;margin:0 -1.5px -1.5px 0;cursor:pointer">' + String(T[i] || o).replace(/</g, "&lt;") + "</button>"; }).join(""); }
    box.addEventListener("click", function (e) { var b = e.target.closest("button[data-o]"); if (!b) return; inp.value = O[+b.dataset.o]; try { inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); } catch (er) {} draw(); });
    draw(); }
  var t = 0; function scan() { t = 0; [].forEach.call(document.querySelectorAll("input[data-eps-opts]"), seg); }
  try { new MutationObserver(function () { if (!t) t = setTimeout(scan, 100); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} if (document.readyState !== "loading") scan(); else document.addEventListener("DOMContentLoaded", scan); })();

/* 🔒 Sécurité du mode enseignant (11/12/2026, propositions retenues g8 et g11 de l'audit) :
   g8  : sur une tablette déjà réglée (clé du partage présente), plus de « Crée ton code enseignant » par appui long : le code arrive par le
         QR / lien de réglage (« 📲 Régler une autre tablette »), qui le recopie puis demande de le taper. Tablette vide : création possible (premier appareil).
   g11 : eps.teach.until est signé pour cet appareil (eps.teach.sig, d'après un secret tiré au hasard sur l'appareil) : une date recopiée
         à la main dans le stockage ne suffit plus pour ouvrir le mode enseignant. Tests automatiques (navigator.webdriver) : non signé accepté. */
(function () {
  if (window.__epsTeachSig) return; window.__epsTeachSig = 1;
  var LS; try { LS = window.localStorage; } catch (e) { return; }
  var SG = Storage.prototype.getItem, SS = Storage.prototype.setItem, K = "eps.teach.until";
  function sec() { var v = SG.call(LS, "eps.dsec"); if (!v) { var a = new Uint32Array(4); try { crypto.getRandomValues(a); } catch (e) { a = [Date.now(), Math.random() * 1e9, Math.random() * 1e9, 7]; } v = [].map.call(a, function (x) { return (x >>> 0).toString(36); }).join(""); SS.call(LS, "eps.dsec", v); } return v; }
  function h(t) { var a = 0x811c9dc5, b = 5381; for (var r = 0; r < 3; r++) for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = ((b << 5) + b + c + r) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function sig(v) { return h(String(v) + "|" + sec() + "|eps-teach"); }
  var WD = false; try { WD = !!navigator.webdriver; } catch (e) {}
  Storage.prototype.setItem = function (k, v) { var r = SS.apply(this, arguments); try { if (this === LS && k === K) SS.call(LS, "eps.teach.sig", sig(v)); } catch (e) {} return r; };
  Storage.prototype.getItem = function (k) { var v = SG.apply(this, arguments); try { if (this === LS && k === K && v && +v > Date.now() && !WD && SG.call(LS, "eps.teach.sig") !== sig(v)) return "0"; } catch (e) {} return v; };
  function configured() { try { var s = JSON.parse(SG.call(LS, "eps.share.v1") || "null"); return !!(s && (s.key || (s.cfg && s.cfg.key))); } catch (e) { return false; } }
  function wrap(f) { if (!f || f.__g8) return f; var g = function (o) { if (o && /Crée ton code enseignant/i.test(String(o.title || "")) && configured() && !WD) {
        return new Promise(function (res) { var d = document.createElement("div"); d.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(20,23,28,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,sans-serif";
          d.innerHTML = '<div role="dialog" aria-modal="true" style="background:#fff;color:#14171C;max-width:460px;width:100%;border-radius:4px;padding:16px;border-top:5px solid #C0392B"><b style="font-size:18px">🔒 Code enseignant à installer</b><p style="margin:10px 0">Cette tablette est réglée mais n\'a pas de code enseignant. Pour l\'installer : sur ta tablette ou ton ordinateur, <b>Réglages → 📲 Régler une autre tablette</b>, puis scanne le QR code 2 avec celle-ci.</p><div style="text-align:right"><button type="button" style="min-height:44px;padding:0 16px;border:0;background:#14171C;color:#fff;font:700 15px system-ui;border-radius:0">OK</button></div></div>';
          d.querySelector("button").onclick = function () { d.remove(); res(null); }; document.body.appendChild(d); }); }
      return f.apply(this, arguments); }; g.__g8 = 1; return g; }
  function hook() { try { if (window.epsPin && !window.epsPin.__g8) window.epsPin = wrap(window.epsPin); if (window.epsPinCommon && !window.epsPinCommon.__g8) window.epsPinCommon = wrap(window.epsPinCommon); } catch (e) {} }
  hook(); var n = 0, t = setInterval(function () { hook(); if (++n > 40) clearInterval(t); }, 250);
})();

/* 📊 Lecture des fichiers Excel (11/12/2026, audit g10) : SheetJS 0.20.3 (failles CVE-2023-30533 et CVE-2024-22363 corrigées) depuis le site
   officiel cdn.sheetjs.com ; l'ancienne 0.18.5 (cdnjs) ne sert plus qu'en secours si le premier serveur ne répond pas. Gardée hors ligne par /sw.js. */
window.epsLoadXLSX = function () { if (window.XLSX) return Promise.resolve(window.XLSX);
  var one = function (u) { return new Promise(function (res, rej) { var sc = document.createElement("script"); sc.src = u; sc.onload = function () { window.XLSX ? res(window.XLSX) : rej(new Error("x")); }; sc.onerror = function () { rej(new Error("x")); }; document.head.appendChild(sc); }); };
  return one("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js").catch(function () { return one("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"); }); };

/* ⌨ Clavier de l'appli pour les champs marqués data-eps-kbd (11/12/2026, audit g21 : Mon espace, Boîte à outils) : plus de clavier Android.
   data-eps-kbd="code6" = code de 6 lettres / chiffres en majuscules ; sinon texte libre (lettres, chiffres, espace), longueur maxlength. */
(function () { function bind(inp) { if (inp._kbd) return; inp._kbd = 1; try { if (matchMedia("(pointer: fine)").matches && !matchMedia("(any-pointer: coarse)").matches) return; } catch (e) {} /* ordinateur (souris, vrai clavier) : champ normal */ inp.readOnly = true; inp.setAttribute("inputmode", "none"); inp.style.cursor = "pointer";
    var open = function (e) { if (e) e.preventDefault(); if (!window.epsPin) return; var code = inp.getAttribute("data-eps-kbd") === "code6", mx = +inp.maxLength > 0 ? +inp.maxLength : 40;
      window.epsPin({ title: inp.getAttribute("aria-label") || inp.placeholder || (code ? "Mon code" : "Écrire"), letters: true, abc: code, up: code, show: true, space: !code, len: code ? 6 : 0, min: code ? 6 : 1, max: code ? 6 : mx, value: code ? "" : inp.value, noAuto: true }).then(function (v) {
        if (v == null) return; inp.value = code ? String(v).toUpperCase() : v; try { inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); } catch (er) {}
        if (code) try { inp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); } catch (er) {} }); };
    inp.addEventListener("click", open); inp.addEventListener("keydown", function (e) { if (e.key === " " && e.target === inp && !inp.readOnly) open(e); }); }
  var t = 0; function scan() { t = 0; [].forEach.call(document.querySelectorAll("input[data-eps-kbd]"), bind); }
  try { new MutationObserver(function () { if (!t) t = setTimeout(scan, 80); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} if (document.readyState !== "loading") scan(); else document.addEventListener("DOMContentLoaded", scan); })();

/* 👤 « Qui es-tu ? » commun (11/12/2026, maquette validée par l'enseignant : variantes C + B)
   EPSWHO.mount(el, opts, done) / EPSWHO.open(opts) → Promise. Étape 1 : la classe en grandes tuiles (bande bleue voie générale, orange voie pro ;
   la classe du cours en ce moment en tête, « Maintenant », d'après l'emploi du temps ; tuile « Sans nom » si opts.anon). Étape 2 : s'il y a des
   équipes (opts.groupes(cls) → [{nom, col, ter, el:[noms]}]) : C = touche ton équipe puis ton nom (lien « Tous les élèves ») ; sinon B = la
   première lettre du prénom (seules les lettres présentes, avec le nombre), puis 1 à 5 grandes tuiles. Classe de 12 élèves ou moins : tuiles tout de suite.
   opts.classes = [{nom, n}] ; opts.eleves(cls) → [{full, prenom, nom, k}] ; opts.cls = classe déjà choisie ; done({cls, e}) ou done({anon:true}).
   Liste de noms des applis (.lc-who, [data-eps-who]) de plus de 12 boutons : barre des initiales au-dessus (variante B), sans toucher aux boutons. */
(function () {
  if (window.EPSWHO) return;
  var esc = function (t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var nrm = function (s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim(); };
  var PAL = ["#E3ECF9", "#FCE9D8", "#E2F1E6", "#F3E4F2", "#FFF3C9", "#E6E9EE"], INK = ["#1F4F9C", "#9A5212", "#22643C", "#7A3577", "#7A5A00", "#3D4655"];
  function css() { if (document.getElementById("epswho-css")) return; var s = document.createElement("style"); s.id = "epswho-css";
    s.textContent = ".ew{font-family:inherit;color:#1B1E24;-webkit-user-select:none;user-select:none}.ew *{box-sizing:border-box}.ew h3{margin:0 0 12px;font-size:24px;font-weight:800;letter-spacing:-.01em}.ew .ew-st{display:flex;margin:0 0 14px}.ew .ew-st>*{min-height:40px;padding:0 14px;display:flex;align-items:center;font:700 15px system-ui,sans-serif;border:1.5px solid #232830;background:#fff;color:#232830;margin-right:-1.5px}.ew .ew-st>*:first-child{border-radius:4px 0 0 4px}.ew .ew-st>*:last-child{border-radius:0 4px 4px 0}.ew .ew-st .on{background:#232830;color:#fff}.ew .ew-st button{cursor:pointer}" +
      ".ew .ew-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.ew .ew-c{position:relative;min-height:124px;border:1.5px solid #D9D4C8;background:#fff;border-radius:4px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;padding:16px 18px 14px;text-align:left;overflow:hidden;box-shadow:0 2px 0 #D9D4C8;cursor:pointer;color:#1B1E24;font-family:inherit}.ew .ew-c::before{content:'';position:absolute;left:0;right:0;top:0;height:7px;background:var(--b,#1F5FBF)}.ew .ew-c b{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.05}.ew .ew-c small{font-size:14px;color:#5B626C}.ew .ew-c.now{border-color:#232830}.ew .ew-now{position:absolute;top:14px;right:12px;background:#2E7D4F;color:#fff;font:700 12px system-ui;padding:3px 7px;border-radius:3px}.ew .ew-anon{border-style:dashed;box-shadow:none;background:transparent}.ew .ew-anon::before{display:none}.ew .ew-anon b{font-size:22px}" +
      ".ew .ew-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));border:1.5px solid #D9D4C8;border-radius:4px;overflow:hidden;background:#fff;margin-bottom:16px}.ew .ew-l button{min-height:84px;border:0;border-right:1px solid #E6E1D6;border-bottom:1px solid #E6E1D6;background:#fff;color:#1B1E24;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;font-family:inherit}.ew .ew-l button b{font-size:30px;font-weight:800;line-height:1}.ew .ew-l button small{font-size:12px;font-weight:600;opacity:.75}.ew .ew-l button.on{background:#232830;color:#fff}" +
      ".ew .ew-n{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}.ew .ew-e{min-height:88px;border:1.5px solid #D9D4C8;background:#fff;border-radius:4px;display:flex;align-items:center;gap:14px;padding:0 16px;text-align:left;box-shadow:0 2px 0 #D9D4C8;cursor:pointer;color:#1B1E24;font-family:inherit}.ew .ew-e i{width:52px;height:52px;flex:none;border-radius:4px;display:flex;align-items:center;justify-content:center;font:800 18px system-ui;font-style:normal}.ew .ew-e span{display:flex;flex-direction:column;min-width:0}.ew .ew-e b{font-size:21px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ew .ew-e small{font-size:13px;color:#5B626C;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".ew .ew-t{min-height:104px;border:1.5px solid #D9D4C8;background:#fff;border-radius:4px;display:flex;flex-direction:column;justify-content:center;gap:8px;padding:0 18px;text-align:left;box-shadow:0 2px 0 #D9D4C8;cursor:pointer;color:#1B1E24;font-family:inherit}.ew .ew-t.on{border:2.5px solid #232830}.ew .ew-t>span:first-child{display:flex;align-items:center;gap:10px}.ew .ew-t i{width:18px;height:18px;border-radius:3px;flex:none}.ew .ew-t b{font-size:22px;font-weight:800}.ew .ew-t em{margin-left:auto;font-style:normal;font-size:13px;color:#5B626C;font-weight:600}.ew .ew-t small{font-size:14px;color:#3D4655}.ew .ew-lk{margin:14px 0 0;font-size:15px;color:#5B626C}.ew .ew-lk button{border:0;background:none;color:#1F5FBF;font:700 15px system-ui;cursor:pointer;text-decoration:underline;padding:6px 2px}" +
      ".ew-lb{display:flex;flex-wrap:wrap;margin:0 0 10px;border:1.5px solid #D9D4C8;border-radius:4px;overflow:hidden;background:#fff}.ew-lb button{min-width:48px;min-height:48px;border:0;border-right:1px solid #E6E1D6;background:#fff;color:#1B1E24;font:800 18px system-ui;cursor:pointer}.ew-lb button.on{background:#232830;color:#fff}";
    document.head.appendChild(s); }
  function voieCol(n) { return /^(2|1|T)\s*G|GT|STMG|STI|STL|ST2S|^2N?D|SECONDE G/i.test(n) ? "#1F5FBF" : "#D9822B"; }
  function nowCls() { try { if (!window.EPSD || !EPSD.edtSlots) return ""; var t = Date.now(), S = EPSD.edtSlots(null, null, t - 3 * 3600e3, 8) || []; var x = S.filter(function (s) { return s.at <= t + 15 * 60000 && t < s.at + 2.5 * 3600e3; })[0]; return x ? String(x.cls || "") : ""; } catch (e) { return ""; } }
  function split(e) { var f = String(e.full || "").trim(), p = e.prenom && e.prenom !== f ? e.prenom : "", n = e.nom; if (p && !n && f.indexOf(p) === 0) n = f.slice(p.length).trim(); if (!p) { var w = f.split(/\s+/), i = w.findIndex(function (x, k) { return k > 0 && x === x.toUpperCase() && /[A-ZÀ-Ý]/.test(x); }); if (i > 0) { p = w.slice(0, i).join(" "); n = w.slice(i).join(" "); } else { p = w[0]; n = w.slice(1).join(" "); } } return { p: p || f, n: n || "" }; }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function tile(e, i) { var q = split(e), k = hash(e.full || q.p) % 6, ini = ((q.p || "?")[0] + ((q.n || "")[0] || "")).toUpperCase(); return '<button type="button" class="ew-e" data-ew-e="' + i + '"><i style="background:' + PAL[k] + ";color:" + INK[k] + '">' + esc(ini) + "</i><span><b>" + esc(q.p) + "</b><small>" + esc(q.n) + "</small></span></button>"; }
  function mount(el, o, done) { css(); o = o || {}; var demo = function (c) { return !(window.EPS_VUE_ELEVE || window.EPS_SIM) && /^d[ée]mo/i.test(String(c.nom || "").trim()); };
    var C = (o.classes || []).filter(function (c) { return c && c.nom && !demo(c); }), S = { cls: o.cls || (C.length === 1 && !o.anon ? C[0].nom : ""), L: "", g: -1, all: false };
    var nw = nrm(nowCls()); C.forEach(function (c) { c.now = !!nw && (nrm(c.nom) === nw || nw.split(" ").indexOf(nrm(c.nom)) >= 0 || nrm(c.nom).split(" ").indexOf(nw) >= 0); });
    C.sort(function (a, b) { return (b.now ? 1 : 0) - (a.now ? 1 : 0) || String(a.nom).localeCompare(String(b.nom), "fr", { numeric: true }); });
    function draw() { var h = '<div class="ew">', E = S.cls ? (o.eleves ? o.eleves(S.cls) || [] : []) : [], G = S.cls && o.groupes ? (o.groupes(S.cls) || []).filter(function (g) { return g && (g.el || []).length; }) : [];
      h += '<div class="ew-st">' + (S.cls ? '<button type="button" data-ew-b>1 · ' + esc(S.cls) + '</button><span class="on">2 · ' + (G.length && !S.all ? "Ton équipe" : "Ton nom") + "</span>" : '<span class="on">1 · Ta classe</span><span>2 · Ton nom</span>') + "</div>";
      if (!S.cls) { h += "<h3>" + esc(o.titre || "Choisis ta classe") + '</h3><div class="ew-g">' + C.map(function (c, i) { var n = c.n != null ? c.n : (o.eleves ? (o.eleves(c.nom) || []).length : 0); return '<button type="button" class="ew-c' + (c.now ? " now" : "") + '" data-ew-c="' + i + '" style="--b:' + voieCol(c.nom) + '">' + (c.now ? '<span class="ew-now">Maintenant</span>' : "") + "<b>" + esc(c.nom) + "</b><small>" + n + " élève" + (n > 1 ? "s" : "") + "</small></button>"; }).join("") + (o.anon ? '<button type="button" class="ew-c ew-anon" data-ew-a><b>Sans nom</b><small>' + esc(o.anon === true ? "Ton résultat ne sera pas gardé" : o.anon) + "</small></button>" : "") + "</div>"; }
      else if (G.length && !S.all) { h += '<h3>Touche ton équipe</h3><div class="ew-g" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">' + G.map(function (g, i) { return '<button type="button" class="ew-t' + (i === S.g ? " on" : "") + '" data-ew-g="' + i + '"><span><i style="background:' + esc(g.col || ["#C0392B", "#1F5FBF", "#E08A1E", "#2E7D4F", "#7A3577", "#3D4655"][i % 6]) + '"></i><b>' + esc(g.nom || "Équipe " + (i + 1)) + "</b>" + (g.ter ? "<em>Terrain " + esc(g.ter) + "</em>" : "") + "</span><small>" + esc((g.el || []).map(function (n) { return split({ full: n }).p; }).join(" · ")) + "</small></button>"; }).join("") + "</div>";
        if (S.g >= 0 && G[S.g]) { var M = (G[S.g].el || []).map(function (n) { return E.filter(function (e) { return nrm(e.full) === nrm(n); })[0] || { full: n }; }); h += '<h3 style="margin-top:18px">' + esc(G[S.g].nom || "Ton équipe") + ' · qui es-tu ?</h3><div class="ew-n">' + M.map(function (e) { return tile(e, E.indexOf(e) >= 0 ? E.indexOf(e) : "m" + M.indexOf(e)); }).join("") + "</div>"; S.M = M; }
        h += '<p class="ew-lk">Pas dans une équipe ? <button type="button" data-ew-all>Tous les élèves de la classe</button></p>'; }
      else if (E.length <= 12) h += '<h3>Qui es-tu ?</h3><div class="ew-n">' + E.map(tile).join("") + "</div>";
      else { var by = {}; E.forEach(function (e, i) { var k = nrm(split(e).p).charAt(0) || "?"; (by[k] = by[k] || []).push(i); }); var K = Object.keys(by).sort();
        h += '<h3>Ton prénom commence par…</h3><div class="ew-l">' + K.map(function (k) { return '<button type="button" data-ew-l="' + k + '"' + (k === S.L ? ' class="on"' : "") + "><b>" + k + "</b><small>" + by[k].length + "</small></button>"; }).join("") + "</div>";
        if (S.L && by[S.L]) h += '<div class="ew-n">' + by[S.L].map(function (i) { return tile(E[i], i); }).join("") + "</div>"; }
      el.innerHTML = h + "</div>";
      var q = function (s) { return [].slice.call(el.querySelectorAll(s)); };
      q("[data-ew-c]").forEach(function (b) { b.onclick = function () { S.cls = C[+b.dataset.ewC].nom; S.L = ""; S.g = -1; S.all = false; draw(); }; });
      q("[data-ew-a]").forEach(function (b) { b.onclick = function () { done && done({ anon: true }); }; });
      q("[data-ew-b]").forEach(function (b) { b.onclick = function () { if (o.cls && C.length < 2) return; S.cls = ""; draw(); }; });
      q("[data-ew-l]").forEach(function (b) { b.onclick = function () { S.L = b.dataset.ewL; draw(); }; });
      q("[data-ew-g]").forEach(function (b) { b.onclick = function () { S.g = +b.dataset.ewG; draw(); }; });
      q("[data-ew-all]").forEach(function (b) { b.onclick = function () { S.all = true; draw(); }; });
      q("[data-ew-e]").forEach(function (b) { b.onclick = function () { var v = b.dataset.ewE, e = /^m/.test(v) ? (S.M || [])[+v.slice(1)] : E[+v]; if (e) done && done({ cls: S.cls, e: e }); }; }); }
    draw(); return { redraw: draw }; }
  function open(o) { return new Promise(function (res) { var d = document.createElement("div"); d.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:#EFEDE8;overflow:auto;padding:20px max(16px,3vw) 40px";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "✕ Fermer"; x.style.cssText = "float:right;min-height:44px;padding:0 16px;border:1.5px solid #C9C3B6;background:#fff;border-radius:4px;font:700 15px system-ui;cursor:pointer"; x.onclick = function () { d.remove(); res(null); };
    var b = document.createElement("div"); d.appendChild(x); d.appendChild(b); document.body.appendChild(d); mount(b, o, function (r) { d.remove(); res(r); }); }); }
  window.EPSWHO = { mount: mount, open: open, voieCol: voieCol }; /* bande de couleur des tuiles de classe : bleu voie générale, orange voie pro */

  /* barre des initiales sur les longues listes de noms des applis */
  function bar(box) { if (box._ewb) return; var B = [].slice.call(box.children).filter(function (b) { return b.tagName === "BUTTON"; }); if (B.length <= 12) return; box._ewb = 1; css();
    var by = {}; B.forEach(function (b) { var k = nrm((b.textContent || "").replace(/^[^A-Za-zÀ-ÿ]+/, "")).charAt(0) || "?"; b._ewk = k; by[k] = 1; }); var K = Object.keys(by).sort(), cur = "";
    var lb = document.createElement("div"); lb.className = "ew-lb"; lb.innerHTML = '<button type="button" data-k="" class="on" style="min-width:72px">Tous</button>' + K.map(function (k) { return '<button type="button" data-k="' + k + '">' + k + "</button>"; }).join("");
    lb.onclick = function (e) { var t = e.target.closest("button"); if (!t) return; cur = t.dataset.k; [].forEach.call(lb.children, function (x) { x.classList.toggle("on", x === t); }); B.forEach(function (b) { b.style.display = !cur || b._ewk === cur ? "" : "none"; }); };
    box.parentNode.insertBefore(lb, box); }
  var tq = 0; function scan() { tq = 0; [].forEach.call(document.querySelectorAll(".lc-who,[data-eps-who]"), function (b) { try { bar(b); } catch (e) {} }); }
  try { new MutationObserver(function () { if (!tq) tq = setTimeout(scan, 150); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {} if (document.readyState !== "loading") scan(); else document.addEventListener("DOMContentLoaded", scan);
})();

/* 📊 Évaluation de leçon : critères et degrés, communs à toutes les pages (11/12/2026, demande de l'enseignant : « participation = engagement, y compris
   dans le groupe ; sérieux = attitude ; thème du jour = prise en compte de l'objectif de la leçon ; un 4e critère moteur ; 5 degrés à note fixe 1 à 5,
   soit une note sur 20 rapportée sur 5 ou 10 selon ma configuration »). Valeurs toujours rangées sur l'échelle 0 à 3 lue partout (fraction × 3) :
   degré d (0 à N−1) à note fixe = 3 × (d + 1) / N ; ancien mode ajustable (« leceval_ajust » = 1) = 3 × (d + position) / N.
   Clés des critères : p, s, t, m (EPS_LEQ). Réglages de l'appli (le plus récent, toutes applis confondues) : leceval (noms), leceval_n (3 ou 4),
   leceval_deg (2 à 6, 5 par défaut), leceval_ajust (0 par défaut). */
(function () { try {
  window.EPS_LEQ = ["p", "s", "t", "m"];
  var DEFN = ["Participation", "Sérieux", "Thème du jour", "Moteur"];
  window.EPS_LE_SENS = { "Participation": "engagement dans l'activité et dans le groupe", "Sérieux": "attitude", "Sérieux / tenue": "attitude", "Thème du jour": "prise en compte de l'objectif de la leçon", "Moteur": "réalisation motrice : efficacité de l'action et progrès dans les situations de la leçon" };
  function last(id) { var I = {}, b = null; try { I = (JSON.parse(localStorage.getItem("eps.param.v1") || "null") || {}).items || {}; } catch (e) {} var re = new RegExp("\\|" + id + "$");
    Object.keys(I).forEach(function (k) { var o = I[k]; if (!o || o.del || !re.test(k) || o.v == null) return; if (!b || (o.u || 0) > (b.u || 0)) b = o; }); return b ? b.v : null; }
  window.epsLeCfg = function (app) { var get = function (id, def) { var v = null; try { if (window.EPSP && EPSP.get && app) v = EPSP.get(id); } catch (e) {} if (v == null) v = last(id); return v == null ? def : v; };
    var n = parseInt(get("leceval_n", 4), 10); n = n === 3 ? 3 : 4; var L = get("leceval", null), noms = DEFN.slice(); if (Array.isArray(L)) L.forEach(function (x, i) { if (i < 4 && String(x || "").trim()) noms[i] = String(x).trim(); });
    var N = parseInt(get("leceval_deg", 5), 10); if (!(N >= 2 && N <= 6)) N = 5; var aj = +get("leceval_ajust", 0) ? 1 : 0;
    return { n: n, noms: noms.slice(0, n), q: window.EPS_LEQ.slice(0, n), N: N, ajust: aj }; };
  /* degré (0 à N−1) d'une valeur 0-3, et valeur d'un degré */
  window.epsLeDeg = function (v, c) { if (v == null || v === "" || !isFinite(+v)) return null; c = c || epsLeCfg(); var N = c.N, x = +v / 3 * N;
    return c.ajust ? Math.max(0, Math.min(N - 1, Math.floor(x + 1e-9))) : Math.max(0, Math.min(N - 1, Math.round(x) - 1)); };
  window.epsLeVal = function (d, pos, c) { c = c || epsLeCfg(); var N = c.N; return Math.round(3 * (c.ajust ? d + Math.max(0, Math.min(1, pos == null ? .5 : pos)) : d + 1) / N * 10000) / 10000; };
  /* couleurs des degrés : rouge, orange, (jaune), vert clair, vert foncé (demande du 06/12/2026) */
  window.epsLeCol = function (d, N) { var T = { 2: ["#C0392B", "#1E8449"], 3: ["#C0392B", "#E67E22", "#1E8449"], 4: ["#C0392B", "#E67E22", "#6DBE45", "#1E8449"], 5: ["#C0392B", "#E67E22", "#D4AC0D", "#6DBE45", "#1E8449"], 6: ["#C0392B", "#E67E22", "#D4AC0D", "#A3C83B", "#6DBE45", "#1E8449"] }; return (T[N] || T[5])[Math.max(0, Math.min((T[N] || T[5]).length - 1, d))]; };
} catch (e) {} })();
