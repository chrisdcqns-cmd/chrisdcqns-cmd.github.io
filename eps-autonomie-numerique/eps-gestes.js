/* 🎬 Gestes en 3D (01/01/2027, demande de l'enseignant : « Essaye de regarder tout ce qui n'a pas été publié et fais le »)
   Les techniques de chaque sport, sur un élève ou un enseignant en 3D (animé ou réaliste) : la page gestes3d/ s'ouvre en plein écran, au-dessus de l'appli.
   Deux jeux au pouce en plus, volley et badminton (volley/jeu/, badminton/jeu/). Rien n'est enregistré sur l'élève. Pages et gestes viennent du kit 3D.
   Chargé par eps-home.js dans les applis de SP. Trois entrées : « Choisis ta classe » (ressource), « 🧩 Outils », et « Voir en 3D » sur les fiches techniques. */
(function () {
  if (window.EPSG3) return;
  var BASE = ((document.currentScript && document.currentScript.src) || "/eps-autonomie-numerique/").replace(/eps-gestes\.js.*$/, ""), m = /\/eps-autonomie-numerique\/([^\/]+)\//.exec(location.pathname), APP = m ? m[1] : "";
  var SP = { volley: "volley", badminton: "badminton", handball: "handball", basket: "basket", tennistable: "tennistable", escalade: "escalade", relais: "relais", danse: "danse", step: "step", natation: "natation", acrosport: "acrosport", orientation: "orientation", "co-eval": "orientation", "course-orientation": "orientation" }[APP];
  /* autres outils en plein écran : la cible laser en 3D (Biathlon), le compteur de répétitions à la caméra (Cross-training) */
  var PLUS = { biathlon: [{ id: "cible3d", ico: "🎯", nom: "La cible en 3D", sub: "Tourner autour de la cible du lycée, allumer les 5 pastilles", src: "biathlon/cible3d/index.html" }],
    crosstraining: [{ id: "reps", ico: "📷", nom: "Compte mes répétitions", sub: "À l'essai : la caméra compte tes squats et tes pompes, REP ou NO REP. Aucune image gardée", src: "crosstraining/reps/index.html" }] }[APP] || [];
  if (!SP && !PLUS.length) return;
  /* fiche technique (titre exact, sans accents ni majuscules) → geste 3D */
  var FI = { volley: { "passe haute": "passe_haute", manchette: "manchette", service: "service_bas", attaque: "attaque", "reception du service": "reception", "se placer, jouer, se replacer": "se_replacer" },
    badminton: { "prise de raquette": "prise", "deplacements et replacement": "deplacement", "service long": "service_long", "service court": "service_court", degage: "degage", lob: "lob", amorti: "amorti", "contre-amorti": "contre_amorti", drive: "drive", smash: "smash", kill: "kill", revers: "degage_revers" },
    handball: { "passe a bras casse": "passe_bras_casse", "tir en appui": "tir_en_appui", "tir en suspension": "tir_en_suspension", "fixer puis donner": "fixer_puis_donner", "defendre entre son joueur et le but": "defendre", "tenir le but (gardien)": "gardien" },
    basket: { "tir en appui": "tir_en_appui", "double-pas": "double_pas", "passe et demarquage": "demarquage", "dribble de progression": "dribble_progression", "defendre sur le porteur": "defendre", rebond: "rebond" },
    escalade: { "pousser sur les jambes": "pousser_jambes", "trouver une position de repos": "repos", "se faire descendre": "descente" },
    relais: { "transmettre le temoin": "transmettre", "partir au bon moment": "partir_au_bon_moment", "courir vite": "courir_vite", "placer sa marque": "placer_sa_marque", "donner sans ralentir": "donner_sans_ralentir" },
    danse: { "les procedes de composition": "unisson", "niveaux et energie": "niveaux", "presence et regard": "presence", "les relations entre danseurs": "miroir" },
    orientation: { "orienter sa carte": "orienter", "le pouce sur la carte": "pouce" },
    step: { "posture et securite": "posture", basic: "basic", "v step": "v_step", "a step": "a_step", genou: "genou", "coup de pied": "coup_de_pied", "talon-fesse": "talon_fesse", "degage haut": "degage_haut", "tape haut": "tape_haut", "tape bas": "tape_bas", "degage bas": "degage_bas", mambo: "mambo" } }[SP] || {};
  var JEU = { volley: "volley/jeu/index.html", badminton: "badminton/jeu/index.html" }[SP] || "", F = null;
  /* acrosport : la fiche d'une figure porte le même nom que sa pyramide en 3D (liste vérifiée par outils/verifier.py) */
  var FIG = SP === "acrosport" ? /*@fig3d*/"duo-atr-A1 duo-atr-A2 duo-atr-A3 duo-atr-B1 duo-atr-B2 duo-atr-B3 duo-atr-C1 duo-atr-C2 duo-atr-C3 duo-atr-D1 duo-atr-D2 duo-atr-D3 duo-equerre-A1 duo-equerre-A2 duo-equerre-B1 duo-equerre-B2 duo-equerre-C1 duo-equerre-C2 duo-equerre-D1 duo-equerre-D2 duo-horiz-A1 duo-horiz-A2 duo-horiz-A3 duo-horiz-B1 duo-horiz-B2 duo-horiz-B3 duo-horiz-C1 duo-horiz-C2 duo-horiz-C3 duo-horiz-D1 duo-horiz-D2 duo-horiz-D3 duo-redresse-A1 duo-redresse-A2 duo-redresse-A3 duo-redresse-B1 duo-redresse-B2 duo-redresse-B3 duo-redresse-C1 duo-redresse-C2 duo-redresse-C3 duo-redresse-D1 duo-redresse-D2 duo-redresse-D3 trio-atr-A1 trio-atr-A2 trio-atr-A3 trio-atr-A4 trio-atr-B1 trio-atr-B2 trio-atr-B3 trio-atr-C1 trio-atr-C2 trio-atr-C3 trio-atr-D1 trio-atr-D2 trio-atr-D3 trio-equerre-A1 trio-equerre-A2 trio-equerre-A3 trio-equerre-B1 trio-equerre-B2 trio-equerre-B3 trio-equerre-C1 trio-equerre-C2 trio-equerre-C3 trio-equerre-D1 trio-equerre-D2 trio-equerre-D3 trio-horiz-A1 trio-horiz-A2 trio-horiz-A3 trio-horiz-B1 trio-horiz-B2 trio-horiz-B3 trio-horiz-C1 trio-horiz-C2 trio-horiz-C3 trio-horiz-D2 trio-horiz-D3 trio-redresse-A1 trio-redresse-A2 trio-redresse-B1 trio-redresse-B2 trio-redresse-B3 trio-redresse-B4 trio-redresse-C1 trio-redresse-C2 trio-redresse-C3 trio-redresse-C4 trio-redresse-D1 trio-redresse-D2 trio-redresse-D3 trio-redresse-D4" /*fin*/.split(" ") : [], NOM = SP === "acrosport" ? "Pyramides en 3D" : "Gestes en 3D";
  function nn(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  function h(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function prm(id, label, def) { try { return +EPSP.p({ id: id, sec: "Tablettes", label: label, type: "number", def: def }) || 0; } catch (e) { return def; } }
  function auxEleves() { return prm("g3d_eleves", "🎬 « Gestes en 3D » sur « Choisis ta classe » (1 = oui, 0 = non)", 1); }
  function jeuEleves() { return JEU ? prm("jeu3d_eleves", "🎮 Jeu en 3D (volley, badminton) aussi dans « Gestes en 3D » et sur « Choisis ta classe » (1 = oui, 0 = seulement dans 🧩 Outils)", 0) : 0; }
  function fermer() { if (!F) return; F.remove(); F = null; }
  /* plein écran ; bouton caché : le geste « retour » de la tablette (eps-home.js, eleveLock) ferme la fenêtre du dessus par son [data-x] */
  function cadre(titre, src, retour) {
    fermer(); F = document.createElement("div"); F.id = "eps-g3d"; F.setAttribute("style", "display:block!important;visibility:visible!important;opacity:1!important;position:fixed;inset:0;z-index:2147483200;background:#fff");
    F.innerHTML = '<button type="button" data-x hidden>Fermer</button><iframe title="' + h(titre) + '" allow="fullscreen; camera" style="display:block;width:100%;height:100%;border:0" src="' + h(src) + '"></iframe>';
    F.firstChild.onclick = function () { fermer(); if (retour) retour(); }; document.body.appendChild(F); try { F.lastChild.focus(); } catch (e) {} }
  function ouvrir(id, sansjeu) { cadre(NOM, BASE + "gestes3d/?s=" + SP + (sansjeu ? "&sansjeu=1" : "") + (id ? "#" + id : "")); }
  function jeu(retour) { if (JEU) cadre("À toi de jouer", BASE + JEU, retour); }
  addEventListener("message", function (e) { var d = e.data; if (!F || !d || !d.g3d || e.source !== F.lastChild.contentWindow) return; if (d.g3d === "ferme") F.firstChild.click(); else if (d.g3d === "jeu") jeu(function () { ouvrir(); }); });
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-g3d]"); if (!b) return; e.preventDefault(); e.stopPropagation(); ouvrir(b.getAttribute("data-g3d"), !jeuEleves()); }, true);
  window.EPSG3 = { ouvrir: ouvrir, jeu: jeu, fermer: fermer, vu: function () { return !!auxEleves(); }, jeuVu: function () { return !!jeuEleves(); }, geste: function (t) { return FI[nn(t)] || ""; },
    figure: function (id) { return FIG.indexOf(id) >= 0; },
    /* bouton « Voir en 3D » d'une fiche technique (rien si la fiche n'a pas de geste) */
    btn: function (t) { var i = FI[nn(t)]; return i ? window.EPSG3.voir(i, "Voir en 3D") : ""; },
    voir: function (i, texte) { return '<button type="button" class="epsg3-b" data-g3d="' + i + '" style="display:block;width:100%;min-height:46px;margin:8px 0 0;padding:8px 14px;border:2px solid #14171C;border-radius:4px;background:#fff;color:#14171C;font:700 16px system-ui,sans-serif;cursor:pointer">' + h(texte || "Voir en 3D") + "</button>"; },
    outils: function () { var L = !SP ? [] : [{ id: "g3d", ico: "🎬", nom: NOM, sub: SP === "acrosport" ? "Tourner autour de chaque duo et trio, voir les appuis et le montage" : "Chaque technique au ralenti, sous tous les angles", go: function () { ouvrir("", true); } }];
      if (JEU) L.push({ id: "jeu3d", ico: "🎮", nom: "À toi de jouer", sub: "Le jeu en 3D : se placer, choisir le bon geste, frapper au bon moment", go: function () { jeu(); } });
      return L.concat(PLUS.map(function (o) { return { id: o.id, ico: o.ico, nom: o.nom, sub: o.sub, go: function () { cadre(o.nom, BASE + o.src); } }; })); } };
  /* ressource « Gestes en 3D » de « Choisis ta classe » : déclarée par eps-home.js (présente dès le premier affichage) ; le jeu seulement si l'enseignant l'a choisi */
  if (JEU) (window.EPSG_COMMON = window.EPSG_COMMON || []).push({ ico: "🎮", label: "À toi de jouer", sub: "Le jeu en 3D", when: function () { return !!jeuEleves(); }, open: function () { jeu(); } });
  var st = document.createElement("style"); st.textContent = "@media print{.epsg3-b{display:none!important}}"; document.head.appendChild(st);
})();
