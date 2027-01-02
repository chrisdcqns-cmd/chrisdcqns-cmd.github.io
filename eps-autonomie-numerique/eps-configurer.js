/* EPS – Autonomie et numérique : 🛠 Configurer (02/01/2027, demande de l'enseignant : « fais-moi un onglet dans l'application pour configurer les choses,
   accessible en mode enseignant uniquement » ; les deux : situations à travailler, puis questions et conseils).
   Chargé par eps-shell.js quand l'onglet est ouvert, jamais côté élève. Deux parties :
   1. Situations à travailler : EPS_PROPOSITIONS[<dossier>] (eps-propositions.js). L'enseignant corrige le texte et choisit Je garde / À modifier / Non.
      « Je garde » range la situation dans « Mes situations » (EPSLC.sitGarde) ; rien d'autre ne sort d'ici. État et corrections : EPSP « sp_<id> » = {st, f:{champ:texte}}
      (partagés entre les tablettes de l'enseignant).
   2. Questions et conseils : window.EPSCONF de l'appli = {nom, aide, acts:[[code,intitulé]], actLab, blocs(), lire(), ecrire(o), liens:[{t,sub,go}]} (modèle : Relais),
      puis les textes montrés aux élèves déjà déclarés par EPSP.p (même écran que 🎛 Paramètres, limité à ces textes). */
(function () {
  if (window.EPSCF) return;
  var BASE = ((document.currentScript && document.currentScript.src) || "").replace(/eps-configurer\.js.*$/, ""), M = location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//), APP = M ? M[1] : "";
  var TAB = "sit", FIL = "", OUV = "", BOUV = "", EL = null, CFG = null;
  var ST = [["garde", "Je garde"], ["modif", "À modifier"], ["non", "Non"]], STN = { "": "À voir", garde: "Je garde", modif: "À modifier", non: "Non" };
  var CH = [["t", "Titre", 1], ["ap", "Problème visé", 1], ["cons", "Organisation et consigne"], ["crQ", "Réussi si"], ["crQl", "On le voit à"], ["crR", "Comment faire"], ["simp", "Plus simple"], ["comp", "Plus difficile"]];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function css() { if (document.getElementById("cf-css")) return; var s = document.createElement("style"); s.id = "cf-css"; s.textContent =
    ".cf h2{margin:0}.cf .cf-top{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;margin:0 0 14px}.cf .cf-sg{display:flex;flex-wrap:wrap}.cf .cf-sg button{min-height:48px;padding:0 16px;border:1px solid #C9C4B8;margin:0 -1px -1px 0;background:#fff;color:#14171C;font:700 16px inherit;font-family:inherit;cursor:pointer}.cf .cf-sg button[aria-pressed=true]{background:#14171C;color:#fff;border-color:#14171C}" +
    ".cf .cf-sg button[data-st=garde][aria-pressed=true]{background:#1E7B3A;border-color:#1E7B3A}.cf .cf-sg button[data-st=non][aria-pressed=true]{background:#8A2B1D;border-color:#8A2B1D}.cf .cf-sg button[data-st=modif][aria-pressed=true]{background:#FFC93C;border-color:#B98900;color:#14171C}" +
    ".cf .cf-l{scroll-margin-top:120px;background:#fff;border:1px solid #D9DCE1;margin:0 0 -1px}.cf .cf-l>button{display:flex;gap:12px;align-items:center;width:100%;min-height:60px;padding:8px 14px;border:0;background:none;color:#14171C;text-align:left;font:inherit;cursor:pointer}.cf .cf-l>button b{display:block;font-size:17px}.cf .cf-l>button small{display:block;color:#4A4F57;font-size:15px}.cf .cf-l>button>span:first-child{flex:1;min-width:0}" +
    ".cf .cf-e{flex:none;font-weight:800;font-size:15px;padding:5px 9px;background:#ECEEF1;color:#14171C}.cf .cf-e.garde{background:#1E7B3A;color:#fff}.cf .cf-e.non{background:#8A2B1D;color:#fff}.cf .cf-e.modif{background:#FFC93C}" +
    ".cf .cf-d{padding:4px 14px 16px;border-top:1px solid #E6E1D6}.cf label{display:block;font-weight:800;font-size:15px;margin:12px 0 4px;color:#14171C}.cf textarea{display:block;width:100%;box-sizing:border-box;border:2px solid #C9C4B8;border-radius:4px;padding:9px 11px;font:17px/1.4 system-ui,sans-serif;color:#14171C;background:#fff;resize:none;overflow:hidden}.cf textarea:focus{outline:3px solid #FFC93C;border-color:#14171C}" +
    ".cf .cf-b{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:16px 0 0}.cf .cf-t{min-height:48px;padding:0 14px;border:1px solid #C9C4B8;background:#fff;color:#14171C;font:700 16px system-ui,sans-serif;font-family:inherit;cursor:pointer}.cf .cf-t.p{background:#FFC93C;border-color:#B98900}.cf .cf-m{font-size:15px;color:#4A4F57;margin:10px 0 0}.cf .cf-m.ok{color:#1E7B3A;font-weight:700}" +
    ".cf .cf-r{border-left:5px solid #14171C;background:#F7F5F0;padding:2px 12px 14px;margin:12px 0 0}.cf .cf-r.off{opacity:.6}.cf h3{margin:20px 0 6px;font-size:20px}.cf h4{margin:18px 0 0;font-size:17px}.cf [data-par] button{min-height:44px!important;min-width:44px}.cf .cf-v{background:#fff;border:1px solid #D9DCE1;padding:16px}"; document.head.appendChild(s); }
  function ask(t) { return window.epsConfirm ? epsConfirm(t) : Promise.resolve(confirm(t)); }
  function taille(r) { [].forEach.call(r.querySelectorAll("textarea"), function (a) { a.style.height = "auto"; a.style.height = a.scrollHeight + 4 + "px"; }); }
  function seg(at, L, v) { return '<div class="cf-sg">' + L.map(function (x) { return '<button type="button" ' + at + '="' + esc(x[0]) + '"' + (at === "data-st" ? "" : "") + ' aria-pressed="' + (x[0] === v) + '">' + esc(x[1]) + "</button>"; }).join("") + "</div>"; }
  function champ(at, lab, v, n) { return "<label>" + esc(lab) + '<textarea rows="' + (n ? 1 : 2) + '" ' + at + ">" + esc(v) + "</textarea></label>"; }

  /* ---------- 1. situations à travailler ---------- */
  function P() { return (window.EPS_PROPOSITIONS || {})[APP] || []; }
  function etat(id) { var o = EPSP.get("sp_" + id, null); return o && typeof o === "object" ? { st: o.st || "", f: o.f || {} } : { st: "", f: {} }; }
  function texte(x) { var e = etat(x.id), o = Object.assign({}, x); Object.keys(e.f).forEach(function (k) { o[k] = e.f[k]; }); return o; }
  function ecrit(x, e) { var f = {}; Object.keys(e.f).forEach(function (k) { if (e.f[k] !== (x[k] || "")) f[k] = e.f[k]; }); EPSP.set("sp_" + x.id, e.st || Object.keys(f).length ? { st: e.st, f: f } : null); }
  function range(x) { var L = window.EPSLC; if (!L || !L.sitGarde) return false; if (etat(x.id).st === "garde") L.sitGarde(x.id, texte(x)); else L.sitRetire(x.id); return true; }
  function ligne(x) { var o = texte(x), e = etat(x.id), op = OUV === x.id;
    return '<div class="cf-l" data-x="' + esc(x.id) + '"><button type="button" data-o aria-expanded="' + op + '"><span><b>' + esc(o.t) + "</b><small>" + esc(o.ap) + '</small></span><span class="cf-e ' + e.st + '">' + STN[e.st] + "</span></button>" + (op ? detail(x) : "") + "</div>"; }
  function detail(x) { var o = texte(x), e = etat(x.id);
    return '<div class="cf-d">' + CH.filter(function (c) { return c[0] !== "crQl" || o.crQl || x.crQl; }).map(function (c) { return champ('data-c="' + c[0] + '"', c[1], o[c[0]] || "", c[2]); }).join("") + '<p class="cf-m">Source : ' + esc(x.src || "") + '</p><div class="cf-b">' + seg("data-st", ST, e.st) + (Object.keys(e.f).length ? '<button type="button" class="cf-t" data-raz>Remettre le texte d\'origine</button>' : "") + '</div><p class="cf-m" data-msg aria-live="polite">' + dit(e.st) + "</p></div>"; }
  function dit(s) { return s === "garde" ? "Rangée dans « Mes situations » : tu peux la mettre dans une leçon." : s === "non" ? "Écartée. Elle reste ici, tu peux changer d'avis." : s === "modif" ? "Pas encore utilisable. Passe-la sur « Je garde » quand le texte te va." : "Personne d'autre que toi ne la voit."; }
  function compte() { var n = { "": 0, garde: 0, modif: 0, non: 0 }; P().forEach(function (x) { n[etat(x.id).st]++; }); return n; }
  function filtres() { var n = compte(), L = [["*", "Toutes (" + P().length + ")"]]; ["", "modif", "garde", "non"].forEach(function (k) { if (n[k]) L.push([k || "voir", STN[k] + " (" + n[k] + ")"]); }); return seg("data-f", L, FIL || "*"); }
  function vSit(z) {
    if (!P().length) { z.innerHTML = '<div class="cf-v"><b style="font-size:18px">Aucune situation proposée pour cette activité.</b><p class="cf-m" style="margin:6px 0 14px">Tu peux écrire la tienne, ou ouvrir ta banque.</p><div class="cf-b" style="margin:0"><button type="button" class="cf-t p" data-new>Écrire une situation</button><button type="button" class="cf-t" data-bq>Ouvrir ma banque</button></div></div>'; }
    else { var L = P().filter(function (x) { return !FIL || FIL === "*" || etat(x.id).st === (FIL === "voir" ? "" : FIL); });
      z.innerHTML = '<div class="cf-top" data-fl>' + filtres() + "</div>" + L.map(ligne).join("") + '<div class="cf-b"><button type="button" class="cf-t" data-new>Écrire une situation</button><button type="button" class="cf-t" data-bq>Ouvrir ma banque</button></div>'; }
    taille(z);
    z.onclick = function (ev) { var b = ev.target.closest("button"); if (!b) return; var L = window.EPSLC;
      if (b.hasAttribute("data-new")) { if (L) L.sitManual(); return; } if (b.hasAttribute("data-bq")) { if (L) L.banque(); return; }
      if (b.dataset.f) { FIL = b.dataset.f; OUV = ""; vSit(z); return; }
      var r = b.closest("[data-x]"); if (!r) return; var x = P().filter(function (y) { return y.id === r.dataset.x; })[0];
      if (b.hasAttribute("data-o")) { OUV = OUV === x.id ? "" : x.id; vSit(z); var q = z.querySelector('[data-x="' + x.id + '"]'); if (OUV && q) q.scrollIntoView({ block: "start" }); return; }
      if (b.hasAttribute("data-raz")) { ask("Remettre le texte d'origine de « " + texte(x).t + " » ? Tes corrections seront perdues.").then(function (ok) { if (!ok) return; var e = etat(x.id); e.f = {}; ecrit(x, e); range(x); maj(z, x, 1); }); return; }
      if (b.dataset.st) { garder(r); var e = etat(x.id), av = e.st; e.st = e.st === b.dataset.st ? "" : b.dataset.st; ecrit(x, e); if (!range(x) && e.st === "garde") { e.st = av; ecrit(x, e); maj(z, x); r.querySelector("[data-msg]").textContent = "Tes leçons ne sont pas encore chargées : réessaie dans quelques secondes."; return; } maj(z, x); } };
    var tm = 0; function garder(r) { clearTimeout(tm); tm = 0; var x = P().filter(function (y) { return y.id === r.dataset.x; })[0], e = etat(x.id); [].forEach.call(r.querySelectorAll("[data-c]"), function (a) { e.f[a.dataset.c] = a.value.trim(); }); if (!e.f.t) delete e.f.t; ecrit(x, e); if (e.st === "garde") range(x); return x; }
    z.oninput = function (ev) { var a = ev.target.closest("[data-c]"); if (!a) return; taille(a.parentNode); var r = a.closest("[data-x]"), m = r.querySelector("[data-msg]"); m.className = "cf-m"; m.textContent = "…"; clearTimeout(tm); tm = setTimeout(function () { var x = garder(r); m.className = "cf-m ok"; m.textContent = "Enregistré"; r.querySelector("[data-o] b").textContent = texte(x).t; r.querySelector("[data-o] small").textContent = texte(x).ap || ""; }, 500); };
    z.onchange = function (ev) { if (tm && ev.target.closest("[data-x]")) garder(ev.target.closest("[data-x]")); };
  }
  function maj(z, x, tout) { var r = z.querySelector('[data-x="' + x.id + '"]'); if (!r) return; if (tout) { r.outerHTML = ligne(x); taille(z); } else { var s = etat(x.id).st; r.querySelector(".cf-e").className = "cf-e " + s; r.querySelector(".cf-e").textContent = STN[s]; [].forEach.call(r.querySelectorAll("[data-st]"), function (b) { b.setAttribute("aria-pressed", b.dataset.st === s); }); var m = r.querySelector("[data-msg]"); m.className = "cf-m"; m.textContent = dit(s); }
    var f = z.querySelector("[data-fl]"); if (f) f.innerHTML = filtres(); tete(); }

  /* ---------- 2. questions et conseils ---------- */
  var NS = /Plan des terrains|Tablettes|Affichage|Barres|Mode club|Fiches techniques|Fiches de leçon|Culture|Lexique|Équipes|^Terrains|Chrono|ATP|Vidéo/i, NL = /seuil|#RR|couleur|barème|km\/h|durées|mètres|minutes|Mots qui font/i;
  function texteEleve(d) { return !d.opts && (d.type === "list" || d.type === "text") && !NS.test(d.sec || "") && !NL.test(d.label || "") && /[A-Za-zÀ-ÿ]{3}/.test(Array.isArray(d.def) ? d.def.join(" ") : String(d.def || "")); }
  function rep(K, g, x) { var d = x.d;
    return '<div class="cf-r' + (x.off ? " off" : "") + '" data-r="' + esc(x.id) + '" data-g="' + esc(g.id) + '">' + (g.add ? champ('data-k="r"', "Réponse", x.r, 1) + champ('data-k="p"', "Précision (facultatif)", x.p || "", 1) : "<h4>" + esc(x.r) + "</h4>") + champ('data-k="c"', "Conseil donné", x.c || "") +
      (K.acts ? "<label>" + esc(K.actLab || "Effet") + "</label>" + seg("data-a", K.acts, x.act) : "") +
      (g.add ? '<div class="cf-b">' + (x.perso ? '<button type="button" class="cf-t" data-sup>Supprimer cette réponse</button>' : seg("data-v", [["1", "Montrée"], ["0", "Cachée"]], x.off ? "0" : "1")) + "</div>" : "") + "</div>"; }
  function vQ(z) { var K = window.EPSCONF, h = "";
    if (K && K.blocs) { var L = K.blocs(); h += "<h3>" + esc(K.nom) + '</h3><p class="cf-m" style="margin:0 0 10px">' + esc(K.aide || "") + "</p>" + L.map(function (b) { var op = BOUV === b.id, n = b.txt.filter(function (t) { return t.v !== t.d; }).length + b.g.reduce(function (s, g) { return s + g.r.filter(function (x) { return x.perso || x.d && ["r", "p", "c", "act"].some(function (k) { return (x[k] || "") !== (x.d[k] || ""); }) || x.off; }).length; }, 0);
      return '<div class="cf-l" data-b="' + b.id + '"><button type="button" data-o aria-expanded="' + op + '"><span><b>' + esc(b.t) + "</b><small>" + esc((b.txt.filter(function (t) { return /question|message/i.test(t.l); })[0] || b.txt[0]).v) + '</small></span><span class="cf-e' + (n ? " modif" : "") + '">' + (n ? n + " modifié" + (n > 1 ? "s" : "") : "D'origine") + "</span></button>" +
        (op ? '<div class="cf-d">' + b.txt.map(function (t) { return champ('data-t="' + t.id + '"', t.l, t.v, !t.multi); }).join("") + b.g.map(function (g) { return "<h4>" + esc(g.t) + "</h4>" + g.r.map(function (x) { return rep(K, g, x); }).join("") + (g.add ? '<div class="cf-b"><button type="button" class="cf-t p" data-add="' + g.id + '">Ajouter une réponse</button></div>' : ""); }).join("") +
          '<div class="cf-b">' + (n ? '<button type="button" class="cf-t" data-raz>Remettre les textes d\'origine</button>' : "") + '<span class="cf-m" data-msg aria-live="polite" style="margin:0">Chaque changement est enregistré tout seul.</span></div></div>' : "") + "</div>"; }).join(""); }
    if (K && K.liens) h += K.liens.map(function (x, i) { return '<div class="cf-l"><button type="button" data-li="' + i + '"><span><b>' + esc(x.t) + "</b><small>" + esc(x.sub || "") + "</small></span></button></div>"; }).join("");
    var D = EPSP.defs.filter(texteEleve);
    z.innerHTML = h + (D.length ? "<h3>" + (h ? "Autres textes montrés aux élèves" : "Textes montrés aux élèves") + "</h3><div data-par></div>" : "") + (h || D.length ? "" : '<div class="cf-v">Aucun texte à changer dans cette activité.</div>');
    if (D.length) CFG.params("", z.querySelector("[data-par]"), texteEleve, "");
    taille(z);
    function bloc(n) { return K.blocs().filter(function (b) { return b.id === n.closest("[data-b]").dataset.b; })[0]; }
    function note(n, t) { var m = n.closest("[data-b]").querySelector("[data-msg]"); m.className = "cf-m ok"; m.textContent = t || "Enregistré"; }
    function poser(n, id, k, v) { var o = K.lire(), g = n.dataset.g, A = (o.add || {})[g] || [], p = A.filter(function (x) { return x.id === id; })[0]; if (p) p[k] = v;
      else { var x = null; bloc(n).g.forEach(function (y) { y.r.forEach(function (w) { if (w.id === id) x = w; }); }); o.r = o.r || {}; var c = o.r[id] = o.r[id] || {}; if (v === (k === "off" ? false : x.d[k] || "")) delete c[k]; else c[k] = v; if (!Object.keys(c).length) delete o.r[id]; } K.ecrire(o); note(n); }
    var at = {}; z.oninput = function (ev) { var a = ev.target; if (!a.closest("[data-b]")) return; taille(a.parentNode); var k = a.dataset.t || a.closest("[data-r]").dataset.r + a.dataset.k; clearTimeout(at[k]); var f = function () { clearTimeout(at[k]); delete at[k]; var v = a.value.trim(); if (a.dataset.t) { var o = K.lire(), t = bloc(a).txt.filter(function (x) { return x.id === a.dataset.t; })[0]; o.t = o.t || {}; if (!v || v === t.d) delete o.t[t.id]; else o.t[t.id] = v; K.ecrire(o); note(a); } else { var r = a.closest("[data-r]"); if (!v && a.dataset.k !== "p") { note(a, "Un texte vide n'est pas enregistré."); return; } poser(r, r.dataset.r, a.dataset.k, v); } }; a._f = f; at[k] = setTimeout(f, 500); };
    z.onchange = function (ev) { var a = ev.target; if (a._f) { a._f(); a._f = null; } };
    z.onclick = function (ev) { var b = ev.target.closest("button"); if (!b) return; if (b.dataset.li) { CFG.sortir(K.liens[+b.dataset.li].go); return; } var w = b.closest("[data-b]"); if (!w) return; var r = b.closest("[data-r]");
      if (b.hasAttribute("data-o")) { BOUV = BOUV === w.dataset.b ? "" : w.dataset.b; vQ(z); var q = z.querySelector('[data-b="' + w.dataset.b + '"]'); if (BOUV && q) q.scrollIntoView({ block: "start" }); return; }
      if (b.dataset.a) { poser(r, r.dataset.r, "act", b.dataset.a); [].forEach.call(b.parentNode.children, function (y) { y.setAttribute("aria-pressed", y === b); }); return; }
      if (b.dataset.v) { var off = b.dataset.v === "0", G = bloc(b).g.filter(function (g) { return g.id === r.dataset.g; })[0]; if (off && G.r.filter(function (x) { return !x.off; }).length < 2) { note(b, "Il faut garder au moins une réponse montrée."); return; } poser(r, r.dataset.r, "off", off); r.classList.toggle("off", off); [].forEach.call(b.parentNode.children, function (y) { y.setAttribute("aria-pressed", y === b); }); return; }
      if (b.dataset.add) { var o = K.lire(), id = "p" + Date.now().toString(36); o.add = o.add || {}; (o.add[b.dataset.add] = o.add[b.dataset.add] || []).push({ id: id, r: "Nouvelle réponse", p: "", c: "", act: "garde" }); K.ecrire(o); vQ(z); var n = z.querySelector('[data-r="' + id + '"] textarea'); if (n) { n.scrollIntoView({ block: "center" }); n.focus({ preventScroll: true }); n.select(); } return; }
      if (b.hasAttribute("data-sup")) { ask("Supprimer cette réponse ?").then(function (ok) { if (!ok) return; var o = K.lire(), g = r.dataset.g; o.add[g] = o.add[g].filter(function (x) { return x.id !== r.dataset.r; }); K.ecrire(o); vQ(z); }); return; }
      if (b.hasAttribute("data-raz")) { ask("Remettre tous les textes d'origine de « " + bloc(b).t + " » ? Tes changements seront perdus.").then(function (ok) { if (!ok) return; var o = K.lire(), B = bloc(b); B.txt.forEach(function (t) { if (o.t) delete o.t[t.id]; }); B.g.forEach(function (g) { if (o.add) delete o.add[g.id]; g.r.forEach(function (x) { if (o.r) delete o.r[x.id]; }); }); K.ecrire(o); vQ(z); }); } };
  }

  /* ---------- écran ---------- */
  function tete() { var n = compte()[""], t = EL.querySelector("[data-tt]"); if (t) t.innerHTML = seg("data-tb", [["sit", "Situations" + (n ? " (" + n + " à voir)" : "")], ["q", "Questions et conseils"]], TAB); }
  function vue() { EL.querySelector("[data-z]").replaceWith(Object.assign(document.createElement("div"), { innerHTML: "" })); var z = EL.querySelector(".cf").lastElementChild; z.setAttribute("data-z", ""); tete(); (TAB === "sit" ? vSit : vQ)(z); }
  function prop(f) { if (window.EPS_PROPOSITIONS) return f(); var s = document.createElement("script"); s.src = BASE + "eps-propositions.js"; s.onload = f; s.onerror = function () { s.remove(); f(); }; document.head.appendChild(s); }
  window.EPSCF = { ouvrir: function (el, o) { if (window.EPS_VUE_ELEVE) return; css(); CFG = o; EL = el; prop(function () {
    el.innerHTML = '<div class="cf"><div class="cf-top"><h2>Configurer</h2><div data-tt></div></div><div data-z></div></div>'; EL.querySelector("[data-tt]").onclick = function (e) { var b = e.target.closest("[data-tb]"); if (b && b.dataset.tb !== TAB) { TAB = b.dataset.tb; vue(); } }; vue(); }); } };
})();
