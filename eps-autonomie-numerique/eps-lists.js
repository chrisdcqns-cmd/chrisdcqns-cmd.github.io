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
  var v="",lt=false,up=false,busy=false,len=o.len||0,min=o.min||(len||4),el=document.createElement("div");el.className="epp";
  el.innerHTML='<div class="epp-b" role="dialog" aria-label="Code"><h3></h3><p class="epp-t"></p><div class="epp-d" aria-hidden="true"></div><div class="epp-e" aria-live="polite"></div><div class="epp-k"></div><div class="epp-a"><button type="button" class="no">Annuler</button><button type="button" class="ok">Valider</button></div></div>';
  el.querySelector("h3").textContent=o.title||"🔒 Code enseignant";var tx=el.querySelector(".epp-t");tx.textContent=o.text||"";if(!o.text)tx.style.display="none";
  var D=el.querySelector(".epp-d"),E=el.querySelector(".epp-e"),K=el.querySelector(".epp-k"),OK=el.querySelector(".ok");if(len)OK.style.display="none",el.querySelector(".epp-a").style.gridTemplateColumns="1fr";
  function dots(){if(o.show){D.className="epp-d v";D.textContent=v||"\u00a0";OK.disabled=v.length<min;return}var n=Math.max(len,v.length,len?0:min),h="";for(var i=0;i<n;i++)h+='<i class="'+(i<v.length?"f":"")+'"></i>';D.innerHTML=h;OK.disabled=v.length<min}
  function keys(){var h="";if(!lt){"123456789".split("").forEach(function(c){h+='<button type="button" data-k="'+c+'">'+c+"</button>"});h+=o.letters?'<button type="button" class="x" data-m="1">ABC</button>':"<span></span>";h+='<button type="button" data-k="0">0</button><button type="button" class="x" data-b="1" aria-label="Effacer">⌫</button>';K.className="epp-k"}
  else{"AZERTYUIOPQSDFGHJKLMWXCVBN-_.!".split("").forEach(function(c){var d=/[A-Z]/.test(c)?(up?c:c.toLowerCase()):c;h+='<button type="button" data-k="'+d+'">'+d+"</button>"});h+='<button type="button" class="x w" data-u="1">'+(up?"⇩ abc":"⇧ ABC")+'</button><button type="button" class="x w" data-m="1">123</button><button type="button" data-k="@">@</button><button type="button" class="x w" data-b="1" aria-label="Effacer">⌫</button>';K.className="epp-k l"}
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
  var T = { "eps.teach.until": 1, "tpw": 1, "acro.tpw": 1 };
  try {
    var g = Storage.prototype.getItem, st = Storage.prototype.setItem;
    /* 👁 Vue élève = classe fictive (27/11/2026) : ce qui dit « quelle classe / quel groupe utilise cette tablette » reste dans le cadre
       (en mémoire), pour que la vue élève ne change jamais la classe en cours de la tablette ni celle des élèves. Tout le reste
       (résultats notés, groupes créés…) s'enregistre normalement, sur la classe fictive. « escalade.cf » : lu tel quel, écrit en mémoire. */
    if (/[?&]reel=1\b/.test(location.search)) return; /* ?vue=eleve&reel=1 : vue élève sur les vraies classes (tests automatiques) */
    var ISO = /^(ccf\.e|eps_bad_terrain|eps_volley_coach_v1|escalade\.cf|acro\.class|step_.*|bk_.*|ct_.*|eps\.lcwho\..*|eps\.gate\.last\..*)$/, RT = { "escalade.cf": 1 }, M = {}, rm = Storage.prototype.removeItem;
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
  function ld() { var v = jget(KL, null); if (!v || !v.items) v = { items: {}, pend: {}, since: 0, app: {} }; v.app = v.app || {}; v.pend = v.pend || {}; v.snap = v.snap || {}; v.skip = v.skip || {}; return v; }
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
  var dT = 0; function saveDefs() { if (!APP || window.EPS_VUE_ELEVE) return; clearTimeout(dT); dT = setTimeout(function () { try { var A = JSON.parse(localStorage.getItem("eps.paramdefs.v1") || "{}") || {}; A[APP] = { at: Date.now(), defs: P.defs.map(function (d) { return { id: d.id, sec: d.sec, label: d.label, type: d.type, def: d.def, fixed: d.fixed, aide: d.aide }; }) }; localStorage.setItem("eps.paramdefs.v1", JSON.stringify(A)); } catch (e) {} }, 300); }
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
    "[data-eps-dir=basket] main#vue", "[data-eps-dir=ccf] .wrap", "[data-eps-dir=co-eval] main#app",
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
  if (P === B || P === B + "index.html" || P === "/" || P === "/index.html" || /\/(mon-bilan|terrain)\/|\/scinde\.html$/.test(P)) return;
  if (window.EPSBOXY) return;
  var de = document.documentElement, on = false, mo = null;
  function off() { return !!window.EPS_NO_BOXY; }
  var CSS = "html.eps-boxy .epst-nav{gap:0!important}html.eps-boxy .epst-nav button{border-radius:0!important;border-right:1px solid rgba(255,255,255,.08)!important}" +
    "html.eps-boxy .epse-seg{gap:0!important;padding:0!important;border:1.5px solid #CFC8BA!important;overflow:hidden;background:#fff!important;border-radius:4px!important}" +
    "html.eps-boxy .epse-seg button{border-radius:0!important;border-right:1px solid #E1DACD!important}html.eps-boxy .epse-seg button:last-child{border-right:0!important}" +
    "html.eps-boxy .epse-seg button.on{background:#14171C!important;color:#fff!important;box-shadow:none!important}" +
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
  if (P === B || P === B + "index.html" || P === "/" || P === "/index.html" || /\/(mon-bilan|terrain)\/|\/scinde\.html$/.test(P) || window.EPSBOOT) return;
  var de = document.documentElement, t0 = Date.now(), MAX = 2000, QUIET = 90, last = Date.now(), done = false, mo = null;
  var ACT = /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|step)\//.test(P);
  de.classList.add("eps-boot");
  try { var st = document.createElement("style"); st.id = "eps-boot-css";
    st.textContent = "html.eps-boot body{opacity:0!important;transition:none!important}html:not(.eps-boot) body{transition:opacity .12s ease-out}html.eps-boot{background:#F5F3EE}";
    (document.head || de).appendChild(st); } catch (e) {}
  function reveal() { if (done) return; done = true; de.classList.remove("eps-boot"); try { mo && mo.disconnect(); } catch (e) {} }
  window.EPSBOOT = { done: reveal };
  function needs() { if (!window.EPSD) return false; if (document.querySelector('script[src*="eps-shell.js"]') && !window.EPST) return false; if (ACT && !window.EPSLC) return false; return true; }
  try { mo = new MutationObserver(function () { last = Date.now(); }); mo.observe(de, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden"] }); } catch (e) {}
  (function tick() { if (done) return; var now = Date.now();
    if (now - t0 >= MAX || (document.readyState !== "loading" && needs() && now - last >= QUIET)) { requestAnimationFrame(reveal); return; }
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
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!had) return; /* première installation : la page est déjà à jour */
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
    var write = function () { ta.value = L.join("\n"); try { ta.dispatchEvent(new Event("input", { bubbles: true })); } catch (e) {} };
    var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); };
    function draw(focus) {
      box.innerHTML = L.map(function (v, i) { return '<div class="eps-le-r' + (fixed ? " fx" : "") + '" data-i="' + i + '">' + (fixed ? '<span class="eps-le-n">' + (i + 1) + "</span>" : '<span class="eps-le-h" data-le-h title="Glisser pour ranger" aria-label="Glisser pour ranger">⠿</span>') + '<input type="text" value="' + esc(v) + '" aria-label="Élément ' + (i + 1) + '" enterkeyhint="next">' +
        (fixed ? "" : '<button type="button" data-le-u title="Monter" aria-label="Monter"' + (i ? "" : " disabled") + '>↑</button><button type="button" data-le-d title="Descendre" aria-label="Descendre"' + (i < L.length - 1 ? "" : " disabled") + '>↓</button><button type="button" data-le-x title="Supprimer" aria-label="Supprimer">✕</button>') + "</div>"; }).join("") +
        (L.length || fixed ? "" : '<div class="eps-le-e">Liste vide.</div>') + (fixed ? "" : '<div class="eps-le-f"><button type="button" class="eps-le-add" data-le-a>＋ Ajouter</button><span class="eps-le-c">' + L.filter(function (x) { return String(x).trim(); }).length + " élément" + (L.filter(function (x) { return String(x).trim(); }).length > 1 ? "s" : "") + "</span></div>");
      if (focus != null) { var f = box.querySelectorAll(".eps-le-r input")[focus]; if (f) { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) {} } } }
    box.addEventListener("input", function (e) { var r = e.target.closest(".eps-le-r"); if (!r) return; L[+r.dataset.i] = e.target.value; write(); var c = box.querySelector(".eps-le-c"), n = L.filter(function (x) { return String(x).trim(); }).length; if (c) c.textContent = n + " élément" + (n > 1 ? "s" : ""); });
    box.addEventListener("paste", function (e) { var r = e.target.closest(".eps-le-r"); if (!r || fixed) return; var t = (e.clipboardData || window.clipboardData).getData("text") || ""; if (t.indexOf("\n") < 0) return;
      e.preventDefault(); var i = +r.dataset.i, P = t.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); if (!P.length) return; var cur = L[i]; L.splice.apply(L, [i, 1].concat(cur.trim() ? [cur].concat(P) : P)); write(); draw(i + P.length - (cur.trim() ? 0 : 1)); });
    box.addEventListener("keydown", function (e) { var r = e.target.closest(".eps-le-r"); if (!r || e.key !== "Enter") return; e.preventDefault(); var i = +r.dataset.i;
      if (fixed) { var n = box.querySelectorAll(".eps-le-r input")[i + 1]; if (n) n.focus(); return; } L.splice(i + 1, 0, ""); write(); draw(i + 1); });
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var r = b.closest(".eps-le-r"), i = r ? +r.dataset.i : -1;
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
  window.EPSLE = { mount: mount, all: function (root, defs, attr) { attr = attr || "data-p"; (defs || []).forEach(function (d) { if (d.type !== "list") return; var f = root.querySelector("textarea[" + attr + '="' + (window.CSS && CSS.escape ? CSS.escape(d.id) : d.id) + '"]'); if (f) mount(f, { fixed: d.fixed }); }); } };
})();
