/* EPS – Autonomie et numérique : espace enseignant commun (mêmes onglets, même ordre, dans toutes les applis).
   Onglets : 📅 Séquence · 📡 Suivi · 👁 Vue élève · 📚 Bibliothèque · 🛠 Créer et gérer · 📋 Évaluer · 📜 CCF · 👥 Classe · 📄 Bilans · ⚙ Réglages.
   📋 Évaluer (27/11/2026) : trois entrées, toujours les mêmes et dans le même ordre, dans toutes les applis d'activité :
     📅 Leçons du jour (EPSLC.evalJour) · 🏁 Évaluation finale (tabs.eval.go | panel) · 📤 Bilan et export (tabs.eval.bilan {go|panel, on, actions},
     sinon l'évaluation commune EPSE.store montée sur « bilan », sinon tabs.bil).
   EPST.init({
     app, nom, color, isTeacher(),                     // obligatoire
     anchor: élément ou sélecteur après lequel la barre d'onglets s'insère (en général la barre du haut de l'appli),
     main: sélecteur(s) du contenu de l'appli, masqué quand un panneau commun est affiché,
     tabs: { seq:{go(), on()} , cls:{go(), on()}, eval:{go()|panel(el)}, bil:{go()|panel(el)}, ... },   // go() = écran de l'appli ; panel(el) = panneau commun
     biblio: [{ico, label, sub, go()}],                // ressources (écrans de l'appli) : onglet Bibliothèque
     reglages: [{ico, label, sub, go()}],              // réglages propres à l'appli (en plus des réglages communs)
     home: 'seq'                                       // onglet d'ouverture en mode enseignant
   })
   « Vue élève » : l'appli s'ouvre dans un cadre avec ?vue=eleve (le mode enseignant y est ignoré : voir eps-lists.js),
   sans quitter le mode enseignant. */
(function () {
  var BASE = ((document.currentScript && document.currentScript.src) || "").replace(/eps-shell\.js.*$/, "");
  var ORDER = [["seq", "🧭", "Préparation"], ["suivi", "📡", "Suivi"], ["pres", "✍", "Présence"] /* CCF seulement (C.tabs.pres), 14/12/2026 */, ["vue", "👁", "Vue élève"], ["bib", "📚", "Bibliothèque"], ["conf", "🛠", "Créer et gérer"] /* 02/01/2027, demande de l'enseignant : situations proposées à travailler, questions et conseils ; enseignant seulement */, ["eval", "📋", "Évaluer"], ["ccf", "📜", "CCF"], ["cls", "👥", "Classe"], ["bil", "📄", "Bilans"], ["reg", "⚙", "Réglages"]];
  var VUE = /[?&]vue=eleve\b/.test(location.search);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function css() {
    if (document.getElementById("epst-css")) return;
    var st = document.createElement("style"); st.id = "epst-css";
    st.textContent = [
      ".epst-nav{position:sticky;top:0;z-index:60;display:none;gap:4px;overflow-x:auto;background:#14171C;padding:0 14px;box-shadow:inset 0 -4px 0 var(--epst,#666);scrollbar-width:none;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
      ".epst-nav::-webkit-scrollbar{display:none}",
      "html.epst-on .epst-nav{display:flex}",
      "html.eps-ess .eps-cultb,html.eps-ess #eor-tb{display:none!important}",
      ".epst-nav button{flex:none;border:0;background:transparent;color:#B9BEC7;font:700 15px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;padding:11px 14px 14px;border-radius:10px 10px 0 0;cursor:pointer;white-space:nowrap}",
      ".epst-nav button.on{background:var(--epst,#666);color:#fff}",
      ".epst-nav button span{margin-right:6px}",
      ".epst-acts{display:none;gap:8px;flex-wrap:wrap;max-width:1100px;margin:10px auto 0;padding:0 18px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}",
      /* barre d'outils : un seul bloc blanc, icône au-dessus du libellé, séparateurs fins ; le reste dans « ⋯ Plus » */
      "html.epst-on #t-seq>.subtabs{display:none!important}"+/* Volley, Badminton : sous-onglets de Séquence passés dans la barre (29/11/2026) */
      "html.epst-on.epst-acts-on .epst-acts{display:block}html.epst-pan .epst-acts{margin-bottom:-4px}",
      /* ↔ jamais de défilement de côté (04/12/2026, demande de l'enseignant) : onglets et barre d'outils passent à la ligne au lieu de déborder */
      ".epst-tb{flex-wrap:wrap!important;overflow:visible!important}.epst-tb>button{flex:1 1 auto!important}@media(max-width:1000px){.epst-nav{flex-wrap:wrap;overflow:visible!important;padding:0 8px}.epst-nav button{padding:9px 9px 11px;font-size:14px}.epst-nav button span{margin-right:4px}}",
      /* 📱 téléphone (04/12/2026, proposition acceptée) : onglets en icônes, seul l'onglet ouvert garde son nom → une seule ligne d'onglets, sans défilement de côté */
      "@media(max-width:600px){.epst-nav button[data-t]:not(.on){font-size:0!important;padding:9px 5px 11px!important;min-width:32px}.epst-nav button[data-t]:not(.on) span{font-size:18px!important;margin:0!important}.epst-nav button[data-t].on{font-size:14px}}",
      ".epst-tb{display:flex;align-items:stretch;background:#fff;border:1px solid #E6E1D6;border-radius:14px;box-shadow:0 1px 2px rgba(0,0,0,.04);overflow-x:auto;scrollbar-width:none}.epst-tb::-webkit-scrollbar{display:none}",
      ".epst-tb>button{flex:1 1 0;min-width:92px;max-width:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-right:1px solid #EFEBE3;background:transparent;color:#14171C;font:700 12.5px/1.2 system-ui,sans-serif;padding:9px 8px 8px;cursor:pointer;text-align:center;position:relative}",
      ".epst-tb>button:last-child{border-right:0}.epst-tb>button i{font-style:normal;font-size:20px;line-height:1}",
      ".epst-tb>button:hover{background:#F7F5F0}.epst-tb>button:hover::after,.epst-tb>button.open::after{content:'';position:absolute;left:14px;right:14px;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--epst,#666)}",
      /* 📋 Évaluer : les trois entrées de l'onglet (segments), l'entrée affichée à la couleur de l'appli, puis les actions de cette entrée */
      ".epst-tb>button.seg{flex:0 0 auto;min-width:104px;max-width:none;background:#F7F5F0;color:#4A4F57;border-radius:0;margin:0;box-shadow:none}.epst-tb>button.seg.on{background:var(--epst,#666);color:#fff}.epst-tb>button.seg.on::after{display:none}.epst-tb>button.seg+button:not(.seg){border-left:3px solid #E6E1D6}",
      "@media(max-width:560px){.epst-tb>button.seg{min-width:96px;padding-left:4px;padding-right:4px}}",
      /* 03/12/2026 (remarque de l'enseignant : bandeaux de tailles différentes entre Badminton et Volley) : libellés sur une ligne, même hauteur partout */
      ".epst-tb>button{white-space:nowrap;min-height:56px;min-width:max-content!important;padding-left:12px;padding-right:12px}@media(max-width:900px){.epst-tb>button,.epst-tb>button.seg{padding-left:9px;padding-right:9px}.epst-tb>button.seg{min-width:84px!important}}",
      ".epst-tb>button.more{flex:0 0 auto;margin-left:auto;min-width:76px;color:#4A4F57;position:sticky;right:0;background:#fff;border-left:1px solid #EFEBE3;z-index:1}",
      ".epst-mn{position:absolute;z-index:70;background:#fff;border:1px solid #E6E1D6;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.16);padding:6px;min-width:280px;max-height:70vh;overflow:auto;font-family:system-ui,sans-serif}",
      ".epst-mn .r{display:flex;align-items:center;gap:4px}.epst-mn .r>button:first-child{flex:1;display:flex;align-items:center;gap:10px;border:0;background:none;text-align:left;padding:10px;border-radius:10px;font:700 14.5px system-ui;color:#14171C;cursor:pointer}",
      ".epst-mn .r>button:first-child:hover{background:#F5F3EE}.epst-mn .r>button:first-child i{font-style:normal;width:24px;text-align:center;font-size:18px}",
      ".epst-mn .pin{border:0;background:none;font-size:18px;width:38px;height:38px;border-radius:10px;cursor:pointer;color:#B5AFA3}.epst-mn .pin.on{color:#D4A000}.epst-mn .drg{cursor:grab;touch-action:none;width:26px;text-align:center;color:#8A8478;font-size:18px;user-select:none}.epst-mn .r.drag{background:#FFF6D6;box-shadow:0 2px 8px rgba(0,0,0,.15)}.epst-mn .pin:hover{background:#F5F3EE}",
      ".epst-mn .h{font:800 11px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#8A8F98;padding:8px 10px 4px}",
      ".epst-panel{display:none;max-width:1100px;margin:0 auto;padding:18px 18px 60px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#14171C}",
      "html.epst-pan .epst-panel{display:block}",
      ".epst-panel h2{font-size:22px;margin:0 0 4px}.epst-panel .mut{color:#6A6F78;font-size:14px;margin:0 0 14px}",
      ".epst-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:0 0 18px}",
      ".epst-card{display:flex;gap:12px;align-items:center;text-align:left;background:#fff;border:1px solid #E6E1D6;border-left:5px solid var(--epst,#666);border-radius:14px;padding:14px;font:inherit;color:inherit;cursor:pointer;min-height:76px}",
      ".epst-secs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;align-items:start}.epst-sec[open]{grid-column:1/-1}.epst-sec>summary{list-style:none;cursor:pointer;background:#fff;border:1px solid #D9DCE1;padding:12px 14px;min-height:64px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:2px}.epst-sec>summary::-webkit-details-marker{display:none}.epst-sec>summary b{font-size:17px;font-weight:800}.epst-sec>summary small{font-size:14px;color:#4A5260}.epst-sec[open]>summary{background:#14171C;color:#fff;margin-bottom:8px}.epst-sec[open]>summary small{color:#fff}.epst-svb{position:sticky;bottom:0;display:flex;flex-wrap:wrap;gap:8px;padding:12px 0;margin-top:10px;background:#fff;z-index:2}",
      ".epst-card:active{transform:scale(.99)}.epst-card i{font-style:normal;font-size:26px;flex:none}.epst-card b{display:block;font-size:16px}.epst-card small{display:block;color:#6A6F78;font-size:13px;margin-top:2px}",
      ".epst-b{height:40px;border-radius:10px;border:2px solid var(--epst,#666);background:#fff;color:#14171C;font:800 14px system-ui,sans-serif;padding:0 14px;cursor:pointer}.epst-b:disabled{opacity:.5}",
      "@media print{html.epst-pan body>*:not(.epst-panel){display:none!important}html.epst-pan .epst-panel{display:block!important;padding:0}.epst-panel button{display:none!important}}",
      /* 📌 bandeau cliquable (27/11/2026) : un écran ouvert depuis le bandeau s'affiche SOUS le bandeau, comme « Leçon du jour » ; rien à fermer */
      ".epst-dock{top:var(--epst-dt,0px)!important;bottom:0!important;height:auto!important;max-height:none!important;border-top:1px solid #E6E1D6}",
      ".epst-dock.epst-dock-m{background:#F5F3EE!important;align-items:flex-start!important;overflow:auto!important;padding-top:16px!important}",
      ".epst-dock [data-epst-x]{display:none!important}",
      /* écran rangé sous le bandeau : pas de second en-tête (27/11/2026, demande de l'enseignant : « Fiches de leçon · Escalade », puis l'onglet
         « Fiches de leçon », puis « Mes fiches de leçon » et sa description, c'était trois fois la même chose). Le bouton du bandeau, souligné, suffit :
         barre des fiches de leçon masquée (ses onglets sont dans le bandeau), titre des autres barres masqué (on garde leurs sous-onglets),
         barre vide masquée, titre de l'écran et sa phrase d'explication masqués. */
      ".epst-dock.lc-ov:not([id])>.lc-top{display:none!important}.epst-dock .lc-top>b{display:none!important}.epst-dock .lc-top:not(:has(>button:not([data-epst-x]))){display:none!important}",
      ".epst-dock.lc-ov:not([id]) .lc-in>h2:first-child,.epst-dock.lc-ov:not([id]) .lc-in>h2:first-child+p.lc-mut,.epst-dock.lc-ov:not([id]) .lc-in>.lc-backrow:first-child+h2,.epst-dock.lc-ov:not([id]) .lc-in>.lc-backrow:first-child+h2+p.lc-mut{display:none!important}.epst-dock .lc-body{padding-top:12px!important}",
      "html.epst-docked,html.epst-docked body{overflow:hidden!important}",
      ".epst-tb>.epst-sep{flex:0 0 22px;align-self:stretch;position:relative;background:none!important;border:0!important}.epst-tb>.epst-sep::before{content:'';position:absolute;left:10px;top:8px;bottom:8px;width:2px;background:#8A9099}html:root:root:root:root .epst-tb>button.dep:not(.cur):not(:hover){background:#ECEFE6!important}.epst-tb>button.cur{background:#F7F5F0}.epst-tb>button.cur::after{content:'';position:absolute;left:8px;right:8px;bottom:0;height:4px;border-radius:4px 4px 0 0;background:var(--epst,#666)}",
      ".epst-mn{z-index:2147483600!important}",
      ".epst-vue{position:fixed;left:0;right:0;bottom:0;z-index:2147481500;background:#F5F3EE;display:none;flex-direction:column}",
      "html.epst-vue-on .epst-vue{display:flex}", "html.epst-vue-on,html.epst-vue-on body{overflow:hidden!important}",
      "/* 👁 vue élève : plus de bandeau de texte (demande de l'enseignant, 29/11/2026), un simple filet qui sépare l'espace enseignant de la simulation ; on la quitte en touchant n'importe quel onglet */ .epst-vue:not(#epst-vue1) .h{height:6px;padding:0;overflow:hidden;font-size:0;background:repeating-linear-gradient(135deg,#F0A030 0 10px,#14171C 10px 20px);border:0}",
      ".epst-vue:not(#epst-vue1) .h button{display:none}", "#epst-vue1 .h{display:flex;align-items:center;gap:10px;padding:8px 14px;background:#FFF6E0;border-bottom:1px solid #F0D58A;font:600 14px system-ui,sans-serif;color:#6b4e00}", "#epst-vue1 .h button{margin-left:auto;height:44px;flex:none;border-radius:4px;border:1.5px solid #D8C27A;background:#fff;font:700 14px system-ui,sans-serif;padding:0 12px;cursor:pointer}",
      ".epst-vue iframe{flex:1;border:0;width:100%;background:#F5F3EE}.epst-vue .eo{display:none;align-items:center;gap:12px;min-height:42px;padding:0 12px;background:#14171C;color:#fff;font:700 14px system-ui,sans-serif}.epst-vue .eo.on{display:flex}.epst-vue .eo span{color:#F8B567;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.epst-vue .eo button[data-eoo]{margin-left:auto;background:#2B3038;color:#fff;border:1px solid #4A505A}.epst-vue .eo button[data-eoo].on{background:#1E8449;border-color:#1E8449}.epst-vue .eo button[data-eoo]+button{margin-left:6px}.epst-vue .eo button{margin-left:auto;flex:none;height:32px;padding:0 14px;border:0;border-radius:4px;background:#F0A030;color:#14171C;font:800 14px system-ui,sans-serif;cursor:pointer}",
      ".epst-vm{display:none;align-self:center;flex:none;margin:0 6px}html.epst-vue-on .epst-vm{display:inline-flex}.epst-vm button{height:34px;padding:0 10px;border:1px solid #3A3F47;background:#1F232A;color:#D5D8DE;font:700 13px system-ui,sans-serif;cursor:pointer;margin-left:-1px;white-space:nowrap}.epst-vm button:first-child{border-radius:6px 0 0 6px;margin-left:0}.epst-vm button:last-child{border-radius:0 6px 6px 0}.epst-vm button.on{background:#F0A030;border-color:#F0A030;color:#14171C}"
    ].join("\n");
    document.head.appendChild(st);
  }
  function $(s) { return typeof s === "function" ? s() : typeof s === "string" ? document.querySelector(s) : s; }

  function init(C) {
    if (VUE) return null; /* dans le cadre « Vue élève » : pas d'espace enseignant */
    css();
    var M = { C: C, cur: null }, nav = document.createElement("nav"), pan = document.createElement("div"), vue = document.createElement("div"), acts = document.createElement("div");
    acts.className = "epst-acts"; acts.style.setProperty("--epst", C.color);
    nav.className = "epst-nav"; nav.style.setProperty("--epst", C.color); pan.className = "epst-panel"; pan.style.setProperty("--epst", C.color);
    vue.className = "epst-vue";
    vue.innerHTML = '<div class="h" aria-label="Vue élève (classe fictive)"><button type="button">✕ Fermer</button></div><div class="eo"><b>🧩 Outils à manipuler</b><span data-eon></span><button type="button" data-eoo title="Les élèves voient « 🧩 Outils » sur leur tablette pendant ce temps">📲 Ouvrir aux élèves</button><button type="button" data-eol>← Tous les outils</button></div><iframe title="Vue élève · classe fictive"></iframe>';
    /* 🧩 bande des outils (13/12/2026) : la tablette simulée reste telle que les élèves la voient ; c'est ici, côté enseignant, qu'on lit le nom de l'outil ouvert
       et qu'on revient à la liste (le cadre est rechargé : l'appli repart de zéro). Le cadre prévient par message (eps-home.js outilsOpen). */
    (function () { var eo = vue.querySelector(".eo"), fr = vue.querySelector("iframe");
      eo.querySelector("[data-eol]").onclick = function () { eo.classList.remove("on"); fr.src = vueSrc(); };
      /* 📲 ouvrir les outils aux élèves (13/12/2026, demande de l'enseignant) : EPSP « outils_eleves » = heure de fin, partagée avec les tablettes ;
         elles affichent alors « 🧩 Outils » dans leur bandeau (eps-home.js outilsEleve). Un appui sur le bouton ouvert les referme. */
      var oo = eo.querySelector("[data-eoo]"), ooT = function () { var u = 0; try { u = +(window.EPSP && EPSP.get("outils_eleves", 0)) || 0; } catch (e) {} return u > Date.now() ? u : 0; },
        ooMin = function () { var m = 10; try { m = +EPSP.p({ id: "outils_eleves_min", sec: "Tablettes", label: "🧩 Outils ouverts aux élèves : durée (minutes)", type: "number", def: 10 }) || 10; } catch (e) {} return Math.max(1, Math.min(120, m)); },
        ooDraw = function () { var u = ooT(); oo.textContent = u ? "⏹ Fermer aux élèves · " + Math.ceil((u - Date.now()) / 60000) + " min" : "📲 Ouvrir aux élèves · " + ooMin() + " min"; oo.classList.toggle("on", !!u); };
      oo.onclick = function () { try { EPSP.set("outils_eleves", ooT() ? 0 : Date.now() + ooMin() * 60000); } catch (e) {} ooDraw(); try { if (window.EPSD && EPSD.syncSoon) EPSD.syncSoon(); } catch (e) {} };
      ooDraw(); setInterval(function () { if (eo.classList.contains("on")) ooDraw(); }, 15000);
      addEventListener("message", function (e) { var d = e.data; if (!d || typeof d !== "object" || e.source !== fr.contentWindow) return;
        if (d.epsOutilProf) { eo.classList.remove("on"); try { closeVue(); go(M.prev && M.prev !== "vue" ? M.prev : (C.home || "seq")); } catch (x) {} try { if (window.epsOutilProf) window.epsOutilProf(d.epsOutilProf); } catch (x) { console.warn(x); } return; }
        if (!("epsOutil" in d)) return;
        if (vueMode() !== "2") { eo.classList.remove("on"); return; } eo.classList.add("on"); eo.querySelector("[data-eon]").textContent = d.epsOutil ? String(d.epsOutil).slice(0, 60) : "choisis un outil dans la liste";
        eo.querySelector("[data-eol]").style.display = d.epsOutil ? "" : "none"; });
      fr.addEventListener("load", function () { if (vueMode() !== "2") eo.classList.remove("on"); }); })();
    /* 📡 Suivi (27/11/2026, demande de l'enseignant : suivre ses classes au même endroit dans toutes les applis) : onglet commun, juste après
       Séquence, dans toute appli d'activité (pas la CCF). Il ouvre l'écran de suivi de l'appli (window.epsCtlOwn = {open(classe), on()}),
       jamais dans les autres (précision de l'enseignant : « commun » ne veut pas dire toutes les applis ; Danse, Cross-training, Relais
       gardent l'action « Pilotage de leçon » de Séquence). Le bouton est toujours créé mais reste caché tant que l'appli n'a pas déclaré epsCtlOwn.
       Dans ces applis, le suivi n'est plus une action de Séquence ni de Classe. */
    var EVON0 = C.app !== "ccf" && !!(C.tabs && C.tabs.eval) && C.evalTabs !== false; /* 📄 Bilans retiré (27/11/2026) : tout est dans 📋 Évaluer → 📤 Bilan et export */
    var tabs = ORDER.filter(function (t) { if (t[0] === "bil" && EVON0) return false; return t[0] === "vue" || t[0] === "bib" || t[0] === "reg" || (t[0] === "conf" && !VUE && C.app !== "ccf" && C.lecons !== false) || (t[0] === "suivi" && !!(C.tabs && C.tabs.seq) && (C.app !== "ccf" || C.suivi === true) && C.suivi !== false) /* CCF : suivi: true depuis le 07/12/2026 (écran de suivi de l'épreuve) */ || (t[0] === "ccf" && !!(C.tabs && C.tabs.eval) && C.tabs.ccf !== false) || (C.tabs && C.tabs[t[0]]); });
    /* applis d'activité (même liste qu'eps-home.js pour eps-lecons.js) : 📡 Suivi affiché dès le premier dessin (02/12/2026 : en Danse et
       Cross-training il apparaissait à l'arrivée d'eps-lecons.js et décalait les onglets de 90 px) */
    var LCAPP = /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|ccf|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(location.pathname);
    /* 🧱 Refonte du 07/12/2026 (maquettes validées par l'enseignant) : six onglets « Leçon · Équipes · Situations · Évaluer · Suivi · Bilan » ;
       Vue élève, CCF et Réglages passent dans le menu ⋯ de la barre unique (rien n'est supprimé). Paramètre « onglets_refonte » (0 = onglets d'avant). */
    var RF = false; try { RF = !VUE && !!window.EPSP && EPSP.p && +EPSP.p({ id: "onglets_refonte", sec: "Affichage", label: "Onglets de la refonte : Leçon · Équipes · Situations · Évaluer · Suivi · Bilan (1) ou onglets d'avant (0)", type: "number", def: 1 }) !== 0; } catch (e) {}
    var RFL = { seq: "Leçon", cls: "Équipes", bib: "Situations", conf: "Créer et gérer", eval: "Évaluer", suivi: "Suivi" }, RFO = ["seq", "cls", "bib", "conf", "eval", "suivi"];
    /* 📅 CCF (13/12/2026, remarque de l'enseignant : « pour le CCF, il ne s'agit pas d'une leçon ») : C.lecons === false = aucune leçon commune
       (pas d'actions d'eps-lecons.js, pas de « Leçon du jour », pas de situations) ; C.labels = {onglet: [icône, intitulé]} remplace les intitulés ; Bilan = onglet de l'appli. */
    var NOLEC = C.lecons === false, LBL = C.labels || {};
    if (NOLEC) { RFL = Object.assign({}, RFL, { bil: "Bilan" }); RFO = ["seq", "cls", "bib", "eval", "suivi", "pres", "bil"]; }
    Object.keys(LBL).forEach(function (k) { if (LBL[k] && LBL[k][1]) RFL[k] = LBL[k][1]; });
    if (RF) tabs = tabs.slice().sort(function (x, y) { var i = RFO.indexOf(x[0]), j = RFO.indexOf(y[0]); return (i < 0 ? 50 : i) - (j < 0 ? 50 : j); });
    nav.innerHTML = tabs.map(function (t) { var lb = RF && RFL[t[0]] ? RFL[t[0]] : LBL[t[0]] && LBL[t[0]][1] ? LBL[t[0]][1] : t[2]; if (LBL[t[0]] && LBL[t[0]][0]) t = [t[0], LBL[t[0]][0], t[2]]; return '<button type="button" data-t="' + t[0] + '"' + (RF && !RFL[t[0]] ? " data-1menu" : "") + (t[0] === "suivi" && !window.epsCtlOwn && !window.EPSLC && !LCAPP ? ' style="display:none"' : "") + '><span>' + t[1] + "</span>" + lb + "</button>"; }).join("") +
      (RF && LCAPP && !NOLEC ? '<button type="button" data-1bil><span>📄</span>Bilan</button>' : "");
    if (RF) { document.documentElement.classList.add("eps-refonte"); var bb = nav.querySelector("[data-1bil]"); if (bb) { var ls = nav.querySelector('[data-t="suivi"]') || nav.querySelector('[data-t="eval"]'); if (ls) ls.insertAdjacentElement("afterend", bb);
        bb.onclick = function () { var c = null; try { c = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {} var L = window.EPSLC;
          try { if (L && (L.ctl && L.ctl.recap || L.bilActions)) { bilOpen(c && c.nom ? c.nom : ""); return; } } catch (e) {} if (nav.querySelector('[data-t="eval"]')) go("eval"); };
        /* 📄 Bilan (08/12/2026, « tantôt ça me laisse sur Évaluer, si je double-clique ça me met sur Suivi, des fois ça revient sur Leçon ») : un vrai onglet.
           On ferme ce qui était ouvert (panneau, Suivi, écran Leçons, Vue élève), seul « Bilan » est surligné, la barre montre les bilans ; un second appui ne change rien. */
        var bilOpen = function (cn) { var r = document.getElementById("lc-recap"); if (M.cur === "bil" && r && r.isConnected && r.getBoundingClientRect().width > 0) return;
          if (M.cur && M.cur !== "bil" && M.cur !== "vue") M.back = M.cur; undock(true); closeVue(); closePanel();
          if (window.epsCtlOwn && typeof epsCtlOwn.close === "function") try { epsCtlOwn.close(); } catch (e) {} try { if (window.EPSLC && EPSLC.close) EPSLC.close(); } catch (e) {}
          mark("bil"); nav.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b === bb); }); var L2 = window.EPSLC; if (cn && L2.ctl && L2.ctl.recap) L2.ctl.recap(cn); else if (L2.bilActions) L2.bilActions()[0].go(); /* sans classe : bilans & avis, Bilan reste allumé */ }; } }
    /* ◐ Mode Essentiel / Complet (06/12/2026, demande de l'enseignant : « une appli complète sans qu'elle devienne trop compliquée ») : choix dans
       🔆 Affichage du bandeau (« Mode complet · Mode essentiel ») ; en Essentiel, les onglets de `essentiel_onglets` et les actions dont l'intitulé commence
       par une ligne de `essentiel_cache` disparaissent (rôles, validations, culture, repères rapides…), ainsi que 📖 et 🥇 du bandeau.
       Réglage par activité `mode_essentiel` (0 / 1), synchronisé entre tablettes ; les deux listes sont modifiables (⚙ Réglages → 🎛 Paramètres). */
    var ESS_T = ["Vue élève", "Bibliothèque", "CCF"], ESS_A = ["Rôles", "Validations", "Repères rapides", "Culture", "Quiz", "Carnet d'entraînement", "Tournoi", "Partenaire en or", "Gagner avec la manière", "Fiches rôles", "Leçon simulée", "Simulation", "Modalités", "Choix de répartition", "Temps de remédiation", "Sondage"];
    function essNz(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^[^A-Za-z0-9]+/, "").trim().toLowerCase(); }
    function essOn() { try { return !!window.EPSP && EPSP.p && +EPSP.p({ id: "mode_essentiel", sec: "Espace enseignant", label: "Mode Essentiel (1) ou Complet (0) : en Essentiel, seuls les onglets et boutons du quotidien restent", type: "number", def: 0 }) === 1; } catch (e) { return false; } }
    function essList(id, def, lab) { try { var v = EPSP.p({ id: id, sec: "Espace enseignant", label: lab, type: "list", def: def }); return (Array.isArray(v) ? v : def).map(essNz).filter(Boolean); } catch (e) { return def.map(essNz); } }
    function essTabs() { return essList("essentiel_onglets", ESS_T, "Mode Essentiel : onglets cachés (un par ligne)"); }
    function essActs() { return essList("essentiel_cache", ESS_A, "Mode Essentiel : boutons et actions cachés (débuts d'intitulés, un par ligne)"); }
    function essHide(lab) { if (!essOn()) return false; var n = essNz(lab); return essActs().some(function (x) { return n.indexOf(x) === 0; }); }
    window.epsEssHide = essHide;
    function essApply() { var on = essOn(), T = on ? essTabs() : [];
      H.classList.toggle("eps-ess", on);
      nav.querySelectorAll("button[data-t]").forEach(function (b) { var nm = essNz(b.textContent), hide = on && T.indexOf(nm) >= 0 && b.dataset.t !== "seq";
        if (hide) { if (b.style.display !== "none") { b.dataset.essHid = "1"; b.style.display = "none"; } } else if (b.dataset.essHid) { delete b.dataset.essHid; b.style.display = ""; } });
      try { if (window.EPSICO && EPSICO.scan) EPSICO.scan(nav); } catch (x) {} }
    /* le choix se fait dans 🔆 Affichage du bandeau (eps-home.js) : un bouton de plus dans les onglets les faisait défiler sur tablette */
    window.epsEss = { on: essOn, set: function (v) { try { EPSP.set("mode_essentiel", v ? 1 : 0); } catch (x) {} essApply(); try { mark(M.cur || "seq"); } catch (x) {} var hb = nav.querySelector('button[data-t="' + M.cur + '"]'); if (hb && hb.style.display === "none") go("seq"); } };
    setTimeout(essApply, 0);
    /* 📜 CCF (04/12/2026, demande de l'enseignant : « les secondes et les premières ne passent pas le CCF ») : l'onglet n'est montré que si la
       classe choisie est une terminale (nom commençant par T ou contenant « terminale ») ; sans classe choisie, il reste visible */
    (function ccfVis() { try { var b = nav.querySelector('[data-t="ccf"]'); if (b && C.app !== "ccf") { var c = null; try { c = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {} var n = c && c.nom ? String(c.nom) : "";
      var hide = !!n && !(/^\s*T(?!\d)/i.test(n) || /terminale/i.test(n)); if (b.style.display !== (hide ? "none" : "")) b.style.display = hide ? "none" : ""; } } catch (e) {} setTimeout(ccfVis, 1000); })();
    /* deux bandeaux (barre de l'appli + onglets enseignant) : en descendant, seuls les onglets restent en haut ;
       la barre de l'appli revient dès qu'on remonte */
    var barHidden = false, lastY = {};
    var SB_C = null, SB_T = 0; /* ⚡ barre collante gardée 2 s (sa recherche relit le style de chaque parent) */
    function stickyBar() { var now = Date.now(); if (SB_C && SB_C.isConnected && now - SB_T < 2000) return SB_C; SB_T = now; return (SB_C = stickyBar0()); }
    function stickyBar0() { var el = $(C.anchor); while (el && el !== document.body) { var p = getComputedStyle(el).position; if (p === "sticky" || p === "fixed") return el; el = el.parentElement; }
      var pv = nav.previousElementSibling; return pv && /sticky|fixed/.test(getComputedStyle(pv).position) ? pv : null; }
    /* ⚡ n'écrit que ce qui change (29/11/2026 : appelée toutes les 0,7 s, elle réécrivait la position à chaque fois) */
    function setHidden(h) { var b = stickyBar(), H = b ? b.offsetHeight : 0; barHidden = !!(h && b);
      var w = function (e, k, v) { if (e.style[k] !== v) e.style[k] = v; };
      /* 30/11/2026 (tablette en portrait, « la page saute ») : barre cachée, ses boutons communs (🔄, 🎙, ✋) passent dans les onglets et elle
         rapetissait (118 → 70 px) : la page remontait, la barre revenait, et ainsi de suite. Sa hauteur est figée tant qu'elle est cachée,
         puis libérée 2,5 s après son retour (les boutons y sont revenus) ; et les boutons bougent tous ensemble (événement « eps-bar »). */
      if (b) { clearTimeout(b._mhT); if (barHidden) { if (!b.style.minHeight) b.style.minHeight = H + "px"; }
        else if (b.style.minHeight) b._mhT = setTimeout(function () { b.style.minHeight = ""; fitTop(); }, 2500); }
      /* glissement seulement quand la barre se cache ou revient (30/11/2026 : appelée à chaque action avec la barre déjà visible, elle faisait
         glisser les onglets vers leur nouvelle place quand la barre avait changé de hauteur : « l'écran bouge ») */
      var tr = barHidden !== !!setHidden._was ? "top 0.2s ease" : ""; setHidden._was = barHidden;
      if (b) { w(b, "transition", tr); w(b, "top", barHidden ? (-H - 8) + "px" : ""); }
      w(nav, "transition", tr); w(nav, "top", (barHidden || !b) ? "0px" : H + "px");
      clearTimeout(setHidden._e); setHidden._e = setTimeout(function () { try { dispatchEvent(new Event("eps-bar")); } catch (e) {} }, 230); }
    /* la barre de l'appli peut tenir sur 2 lignes (petits écrans, boutons ajoutés) : les onglets se collent toujours juste en dessous */
    function fitTop() { if (!nav.offsetParent) return; var b = stickyBar(), H = b ? b.offsetHeight : 0;
      if (barHidden) { if (b) { var hv = (-H - 8) + "px"; if (b.style.top !== hv) b.style.top = hv; } return; }
      var v = H + "px"; if (nav.style.top !== v) { nav.style.transition = ""; nav.style.top = v; } }
    setInterval(fitTop, 700); addEventListener("resize", fitTop);
    /* 30/11/2026 (Danse : les onglets restaient 0,7 s décalés quand la barre changeait de hauteur, puis sautaient) : la barre est suivie par
       un ResizeObserver, dont le rappel passe avant l'affichage ; l'intervalle reste en secours (barre remplacée). */
    try { if (window.ResizeObserver) { var roB = null, ro = new ResizeObserver(function () { fitTop(); }); setInterval(function () { var b = stickyBar(); if (b && b !== roB) { if (roB) ro.unobserve(roB); ro.observe(b); roB = b; } }, 700); var b0 = stickyBar(); if (b0) { ro.observe(b0); roB = b0; } } } catch (e) {}
    document.addEventListener("scroll", function (e) {
      if (!nav.offsetParent) return; var t = (e.target === document || e.target === document.documentElement) ? (document.scrollingElement || document.documentElement) : e.target;
      if (!t || t.scrollTop == null || (t !== document.scrollingElement && t !== document.documentElement && !t.contains(nav))) return;
      var k = t === document.scrollingElement ? "w" : "x", y = t.scrollTop, prev = lastY[k] || 0; if (Math.abs(y - prev) < 6) return; lastY[k] = y;
      var h = y > prev && y > 80; if (h !== barHidden) setHidden(h);
    }, true);
    function place() {
      var a = $(C.anchor); if (nav.classList.contains("in-bar") && nav.parentNode) { /* ▬ barre unique : les onglets restent dans la barre */ }
      else if (a && a.parentNode) { if (nav.previousElementSibling !== a) a.insertAdjacentElement("afterend", nav); }
      else if (!nav.parentNode) document.body.insertBefore(nav, document.body.firstChild);
      if (!acts.parentNode && !nav.classList.contains("in-bar")) nav.insertAdjacentElement("afterend", acts);
      if (!pan.parentNode) acts.insertAdjacentElement("afterend", pan);
      if (!vue.parentNode) document.body.appendChild(vue);
    }
    function mains(show) { String(C.main || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (sel) { document.querySelectorAll(sel).forEach(function (el) { el.style.display = show ? "" : "none"; }); }); }
    /* ===== 📌 Bandeau cliquable (demande de l'enseignant, 27/11/2026) =====
       « Si tu as fait un bandeau, je veux qu'il soit cliquable, comme pour Leçon du jour. Pas besoin de me renvoyer vers quelque chose que
       je dois fermer. » Un écran ouvert depuis le bandeau, le menu « Plus » ou une carte (fiches de leçon, leçon en cours, évaluer la leçon,
       ma classe, pilotage, plan de terrain, niveaux & groupes…) n'est plus une fenêtre par-dessus tout : il se range sous le bandeau
       (.epst-dock), les onglets et le bandeau restent cliquables, son bouton « ✕ Fermer » disparaît, le bouton du bandeau reste marqué.
       Changer d'onglet ou toucher un autre bouton le remplace. Les écrans communs plein écran (.lc-ov, .gr-w) ouverts depuis une page de
       l'appli se rangent de la même façon. Jamais dans l'atelier de la console (?console=lecons / classe : l'écran y est la page). */
    var H = document.documentElement, NODOCK = /[?&]console=(lecons|classe)/.test(location.search), ROOT = null, AUTO = ".lc-ov,.gr-w,.epsd-win";
    function shown(el) { if (!el || !el.isConnected) return false; var cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && el.getBoundingClientRect().height > 40; }
    function big(el) { if (el.nodeType !== 1 || el === nav || el === acts || el === pan || el === vue || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return false;
      if (el.matches(".lc-st,.lc-msg,.epsg,.epst-mn,#eps-simbar,.epst-vue")) return false;
      var cs = getComputedStyle(el); if (cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden") return false;
      var r = el.getBoundingClientRect(); return r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.6; }
    function opaque(el) { var m = getComputedStyle(el).backgroundColor.match(/rgba\(([^)]+)\)/); return !m || parseFloat(m[1].split(",")[3]) > 0.9; }
    function screens() { return Array.prototype.filter.call(document.body.children, big); }
    function docked() { return Array.prototype.filter.call(document.body.children, function (e) { return e.classList && e.classList.contains("epst-dock"); }); }
    function closer(el) { var B = Array.prototype.slice.call(el.querySelectorAll("button[data-x],button.x,button[data-close]")), f = function (re) { return B.filter(function (b) { return re.test(b.textContent); })[0]; };
      return f(/Fermer|^\s*✕\s*$/) || f(/Retour/) || null; } /* « Fermer » d'abord : un « ← Retour » de l'écran (ex. modalités) reste utilisable */
    function dockTop() { var a = shown(acts) ? acts : nav, t = Math.max(0, Math.round(a.getBoundingClientRect().bottom + (a === acts ? 8 : 0))); H.style.setProperty("--epst-dt", t + "px"); }
    function dock(el) { if (NODOCK || el.classList.contains("epst-dock") || !H.classList.contains("epst-on")) return; /* 13/12/2026 : hors mode enseignant, un écran ouvert ensuite (chrono du relais) n'est plus rangé puis fermé par un regard différé */ el.classList.add("epst-dock"); if (!opaque(el)) el.classList.add("epst-dock-m");
      if (!ROOT || !shown(ROOT)) ROOT = el; dockSync(); }
    function undock(close) { docked().forEach(function (el) { el.querySelectorAll("[data-epst-x]").forEach(function (b) { b.removeAttribute("data-epst-x"); });
        if (close && shown(el)) { var b = closer(el); if (b) try { b.click(); } catch (e) {} if (shown(el)) { if (el.classList.contains("lc-ov") || el.classList.contains("gr-w")) el.style.display = "none"; else el.remove(); } }
        el.classList.remove("epst-dock", "epst-dock-m"); }); ROOT = null; M.act = null; H.classList.remove("epst-docked"); hilite(); }
    function hilite() { acts.querySelectorAll(".epst-tb>button[data-a]").forEach(function (b) { b.classList.toggle("cur", !!M.act && b.title === M.act); }); }
    function dockSync() {
      var on = H.classList.contains("epst-on") && !NODOCK;
      if (on && M.cur !== "vue") Array.prototype.forEach.call(document.body.querySelectorAll(AUTO), function (el) { if (el.parentNode === document.body && !el.classList.contains("epst-dock") && big(el)) { el.classList.add("epst-dock"); if (!ROOT || !shown(ROOT)) ROOT = el; } });
      var D = docked(), V = D.filter(shown);
      if (!on) { if (D.length) undock(!NODOCK); /* 08/12/2026 : sortie du mode enseignant (ou groupe Acrosport ouvert) → l'écran Leçons ne reste plus par-dessus */ return; }
      if (ROOT && !shown(ROOT)) ROOT = null; if (!ROOT && V.length) ROOT = V[0];
      D.forEach(function (el) { if (!shown(el) && !el.matches(AUTO)) el.classList.remove("epst-dock", "epst-dock-m"); });
      H.classList.toggle("epst-docked", V.length > 0);
      if (!V.length) { if (M.act) { M.act = null; hilite(); } return; }
      if (window.scrollY > 0 && !barHidden) window.scrollTo(0, 0);
      dockTop();
      /* le bouton « ✕ Fermer » de l'écran rangé n'a plus lieu d'être ; un écran ouvert par-dessus (aperçu, détail) garde le sien */
      D.forEach(function (el) { var b = el === ROOT ? closer(el) : null; el.querySelectorAll("[data-epst-x]").forEach(function (x) { if (x !== b) x.removeAttribute("data-epst-x"); }); if (b && !b.hasAttribute("data-epst-x")) b.setAttribute("data-epst-x", ""); });
      /* onglets internes des fiches de leçon ↔ bouton du bandeau */
      if (ROOT && ROOT.classList.contains("lc-ov") && !ROOT.id) { var t = ROOT.querySelector(".lc-top button.on"), l = t ? t.textContent.replace(/^[^A-Za-zÀ-ÿ]+/, "").trim() : ""; if (l && l !== M.act && acts.querySelector('.epst-tb>button[title="' + l + '"]')) M.act = l; }
      hilite();
    }
    /* lance une action du bandeau / du menu / d'une carte : ce qu'elle ouvre se range sous le bandeau */
    function run(x) {
      if (NODOCK) { try { x.go(); } catch (e) { console.warn(e); } return; }
      undock(true); setHidden(false); try { window.scrollTo(0, 0); } catch (e) {}
      var before = screens();
      try { x.go(); } catch (e) { console.warn(e); }
      var look = function () { screens().forEach(function (el) { if (before.indexOf(el) < 0 && !el.classList.contains("epst-dock")) { dock(el); M.act = x.label; } }); dockSync(); };
      look(); [60, 250, 600, 1200, 2500].forEach(function (d) { setTimeout(look, d); });
      [0, 250].forEach(function (d) { setTimeout(function () { try { if (M.cur === "seq") mark("seq"); } catch (e) {} }, d); }); /* segments de Séquence : celui ouvert s'allume */
    }
    var dq = 0; try { new MutationObserver(function () { if (dq) return; dq = 1; (window.requestAnimationFrame || setTimeout)(function () { dq = 0; if (H.classList.contains("epst-docked") || document.body.querySelector(AUTO)) dockSync(); }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] }); } catch (e) {}
    setInterval(dockSync, 400); addEventListener("resize", dockSync);
    /* 📋 Évaluer (demande de l'enseignant, 27/11/2026) : tout ce qui s'évalue au même endroit, dans toutes les applis d'activité.
       Trois entrées fixes : 📅 Leçons du jour (les évaluations de leçon, en consultation) · 🏁 Évaluation finale (positionnement par AFL, l'écran
       de l'appli) · 📤 Bilan et export (récapitulatif et exports ; « 📝 Bilan et appréciation » en action à côté : deux choses distinctes).
       La dernière entrée ouverte est gardée le temps de la session. La CCF garde son onglet d'origine. */
    var EVON = C.app !== "ccf" && !!(C.tabs && C.tabs.eval) && C.evalTabs !== false, EVK = "eps.evtab." + (C.app || location.pathname), EVS = [["jour", "📅", "Leçons du jour"], ["fin", "🏁", "Évaluation finale"], ["bil", "📤", "Bilan et export"]];
    function evCur() { var v = M.ev; if (!v) { try { v = sessionStorage.getItem(EVK); } catch (e) {} } return v === "jour" || v === "bil" ? v : "fin"; }
    function evInst() { var L = (window.EPSE_INST || []).filter(function (x) { return x && x.A && x.A.app === C.app && x.M && typeof x.M.mount === "function"; }); return L[0] ? L[0].M : null; }
    function evCls() { var cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {} return (cc && cc.nom) || ""; }
    function evBilOn() { var t = (C.tabs || {}).eval || {}, tb = (C.tabs || {}).bil; try { if (t.bilan && typeof t.bilan.on === "function") return !!t.bilan.on(); if (!t.bilan && !evInst() && tb && typeof tb.on === "function") return !!tb.on(); } catch (e) {} return null; }
    function evGo(k) { var t = (C.tabs || {}).eval || {}, el; M.ev = k; try { sessionStorage.setItem(EVK, k); } catch (e) {} closeVue(); M.prev = "eval"; M.evt = Date.now();
      if (k === "jour") { var ok = !!(window.EPSLC && EPSLC.evalJour); el = panel(ok ? "" : '<p class="mut">Chargement…</p>'); mark("eval");
        if (!ok) { setTimeout(function () { if (M.cur === "eval" && M.ev === "jour") evGo("jour"); }, 1200); return; } try { EPSLC.evalJour(el, { cls: evCls(), day: M.evDay || "" }); } catch (e) { console.warn(e); } return; }
      if (k === "bil") { var b = t.bilan, I = evInst(), tb = (C.tabs || {}).bil;
        try { if (b && b.panel) { el = panel(""); b.panel(el); } else if (b && b.go) { closePanel(); b.go(); }
          else if (I && tb && tb.panel) { el = panel(""); tb.panel(el); resArrange(el); }
          else if (I) { el = panel(""); I.mount(el, ["bilan"], evCls()); }
          else if (tb && tb.panel) { el = panel(""); tb.panel(el); } else { closePanel(); if (tb && tb.go) tb.go(); } } catch (e) { console.warn(e); }
        mark("eval"); return; }
      try { if (t.panel) { el = panel(""); t.panel(el); } else { closePanel(); if (t.go) t.go(); } } catch (e) { console.warn(e); }
      mark("eval"); }
    /* l'ancien panneau « 📄 Bilans » de l'appli (résultats propres + export monté dans un sous-bloc) est remis en ordre : 📤 Export de l'évaluation
       en tête (ordre de Volley), puis « 🏅 Résultats de l'activité » (grimpes, courses, matchs, carnets…). Refait si l'appli redessine son panneau. */
    var RESOBS = null;
    function resArrange(el) { if (RESOBS) { RESOBS.disconnect(); RESOBS = null; }
      var go = function () { if (!el.isConnected || M.cur !== "eval" || M.ev !== "bil") return; var host = el.querySelector(".epse-host"); if (!host) return;
        var top = host; while (top.parentNode && top.parentNode !== el) top = top.parentNode; if (top.parentNode !== el) return;
        if (el.firstElementChild === top && el.querySelector("[data-epst-res]")) return;
        RESOBS && RESOBS.disconnect();
        var h = [].filter.call(el.children, function (x) { return x.tagName === "H2" && /Bilans/.test(x.textContent); })[0]; if (h) { var nx = h.nextElementSibling; if (nx && nx.tagName === "P" && nx.classList.contains("mut")) nx.remove(); h.remove(); }
        el.insertBefore(top, el.firstChild);
        var rest = [].filter.call(el.children, function (x) { return x !== top && !x.hasAttribute("data-epst-res"); }).filter(function (x) { return x.textContent.trim() || x.querySelector("button,select,table"); });
        var old = el.querySelector("[data-epst-res]"); if (old) old.remove();
        if (rest.length) { var t2 = document.createElement("h2"); t2.setAttribute("data-epst-res", ""); t2.style.cssText = "margin:22px 0 8px"; t2.textContent = "🏅 Résultats de l'activité"; el.insertBefore(t2, rest[0]); }
        RESOBS && RESOBS.observe(el, { childList: true }); };
      go(); [150, 600, 1500].forEach(function (d) { setTimeout(go, d); });
      try { RESOBS = new MutationObserver(function () { setTimeout(go, 0); }); RESOBS.observe(el, { childList: true }); } catch (e) {} }
    function evActs() { var t = (C.tabs || {}).eval || {}, ev = evCur(), L = window.EPSLC || {}, drop = /^(Évaluer|Évaluation finale|Bilan (&|et) export|Pronote)$/; /* 📋 Pronote : bouton « Export Pronote » à droite des trois modes (27/11/2026), pas en double dans la barre */
      var ctx = ev === "fin" ? (t.actions || []).concat(L.evalActions ? L.evalActions() : []).filter(function (a) { return !drop.test(a.label); }) : ev === "bil" ? ((t.bilan && t.bilan.actions) || []).concat(L.evalBilActions ? L.evalBilActions() : []) : [];
      ctx = ctx.map(function (a, i) { return [a.ord != null ? a.ord : 1, i, a]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
      return EVS.map(function (x) { return { seg: 1, on: x[0] === ev, ico: x[1], label: x[2], go: function () { evGo(x[0]); } }; }).concat(ctx); }
    /* 👥 Classe : deux entrées, les mêmes partout (05/12/2026, demande de l'enseignant : « d'un clic voir les élèves et la façon dont ils ont
       constitué les groupes ») : 👥 Élèves (l'écran de classe de l'appli) · 🧩 Groupes (EPSLC.groupesPanel : groupes actuels, sans groupe,
       historique de constitution ; « ✎ Modifier les groupes » = window.epsGroupesOpen(classe) de l'appli). Les anciennes actions « Élèves »,
       « Équipes », « Groupes » de l'onglet sont retirées (doublons). Pas dans la CCF. */
    var CLSON = C.app !== "ccf" && !!(C.tabs && C.tabs.cls) && /\/(escalade|relais|volley|badminton|danse|acrosport|orientation|crosstraining|basket|biathlon|natation|tennistable|handball|ultimate|step)\//.test(location.pathname);
    function clsSegs() { return [{ seg: 1, ord: -2.8, ico: "👥", label: "Élèves", get on() { return !M.grp; }, go: function () { M.clsEl = 1; go("cls"); M.clsEl = 0; } },
      { seg: 1, ord: -2.9, ico: "🧩", label: "Groupes", get on() { return !!M.grp; }, go: function () { var cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {} closeVue(); var el = panel(window.EPSLC && EPSLC.groupesPanel ? "" : '<p class="mut">Chargement…</p>'); M.grp = 1; try { if (window.EPSLC && EPSLC.groupesPanel) EPSLC.groupesPanel(el, (cc && cc.nom) || ""); } catch (e) { console.warn(e); } mark("cls"); } }]; }
    function mark(id) { M.cur = id; if (nav.querySelector('[data-t="suivi"]')) document.documentElement.setAttribute("data-ens-tab", id); /* 26/12/2026 : « Message » (aux élèves) n'a rien à faire pendant la préparation ou l'évaluation : visible dans 📡 Suivi (et toujours dans ⋯) */ nav.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === id); });
      /* raccourcis propres à l'onglet (ex. Séquence : leçon en cours, tablette de contrôle) */
      var A = id === "eval" && EVON ? evActs() : (id === "cls" && CLSON ? clsSegs() : []).concat((((C.tabs || {})[id] || {}).actions || []).filter(function (a) { return !(id === "cls" && CLSON && /^(Élèves|Équipes|Groupes)$/.test(a.label)); })).concat(id === "seq" && window.EPSLC && !NOLEC ? EPSLC.actions() : []).concat(id === "eval" && window.EPSLC && EPSLC.evalActions && !NOLEC ? EPSLC.evalActions() : []).concat(id === "bil" && window.EPSLC && EPSLC.bilActions && !NOLEC ? EPSLC.bilActions() : []) /* + leçons communes (eps-lecons.js) */
        ;
      /* 🏟 style « Terrain » (01/01/2027, « chaque outil a une seule place ») : les actions de Leçon qui servent pendant la leçon, à l'évaluation ou aux classes sont rangées dans leur onglet */
      if (window.EPSSOL && EPSSOL.on && !NOLEC) try { A = EPSSOL.ranger(id, A, (((C.tabs || {}).seq || {}).actions || []).concat(window.EPSLC ? EPSLC.actions() : []), window.EPSP && EPSP.get ? EPSP.get("barre_seq", null) : null); } catch (e) { console.warn(e); }
      if (id === "seq" && allege()) { var ps = (pins() || []).map(function (x) { return String(x).replace(/^[^A-Za-zÀ-ÿ0-9]+/, "").toLowerCase(); }); A = A.filter(function (a) { return a.seg || a.main || !DBSEQ.test(a.label || "") || ps.indexOf(String(a.label).toLowerCase()) >= 0 || ps.indexOf(short(a.label).toLowerCase()) >= 0; }); }
      A = A.map(function (a, i) { return [a.ord != null ? a.ord : 1, i, a]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
      /* console (mode de préparation) : pas d'action de leçon en direct tournée vers les élèves (planche à envoyer, signal) ; a.live = 1 pour en déclarer une */
      if (window.EPS_NOLIVE) A = A.filter(function (a) { return !a.live && !/^(Planche tactique|Signal|Message)/.test(a.label || ""); });
      if (essOn()) A = A.filter(function (a) { return a.seg || !essHide(a.label); }); /* ◐ mode Essentiel */
      document.documentElement.classList.toggle("epst-acts-on", A.length > 0);
      drawActs(A); }
    /* actions principales : les 4 communes les plus utilisées + celles que l'appli marque main:1 + celles épinglées ★ par l'enseignant (sur cette tablette) ;
       un onglet avec 5 actions ou moins les montre toutes. Le reste est dans « ⋯ Plus ». */
    var SEGO = false, MAIN = /^(Ma classe : vue d'ensemble)$/ /* 07/12/2026 : Leçon du jour et Fiches de leçon dans ⋯ Plus (écran « Leçons » commun) */, /* 04/12/2026 : « Évaluer la leçon » passe dans ⋯ Plus (onglet 📋 Évaluer) */ PKB = "eps.acts.pin." + (C.app || location.pathname);
    /* barre de chaque onglet réglable aussi dans ⚙ Réglages → 🎛 Paramètres → « Barres d'outils » (28/11/2026, demande de l'enseignant) :
       paramètre barre_<onglet> = intitulés des boutons de la barre (vide = barre par défaut), synchronisé ; ☆ / ★ du menu « Plus » l'écrivent aussi. */
    function pdecl() { if (!window.EPSP || !EPSP.p) return null; var o = ORDER.filter(function (x) { return x[0] === M.cur; })[0];
      try { return EPSP.p({ id: "barre_" + M.cur, sec: "Barres d'outils", label: "Onglet « " + (o ? o[2] : M.cur) + " » : boutons dans la barre, un par ligne (le reste va dans ⋯ Plus ; vide = barre par défaut)", type: "list", def: [] }); } catch (e) { return null; } }
    function pins() { var v = pdecl(); if (Array.isArray(v) && v.filter(String).length) return v.map(function (x) { return String(x).trim(); }).filter(Boolean); try { return JSON.parse(localStorage.getItem(PKB + "." + M.cur) || "null"); } catch (e) { return null; } }
    function pinsSet(P) { try { if (window.EPSP && EPSP.set) EPSP.set("barre_" + M.cur, P && P.length ? P : null); } catch (e) {} try { if (P) localStorage.setItem(PKB + "." + M.cur, JSON.stringify(P)); else localStorage.removeItem(PKB + "." + M.cur); } catch (e) {} }
    function short(l) { return String(l).replace(/\s*\(.*\)\s*$/, "").replace(/ : vue d'ensemble$/, "").replace(/^Tableau de bord de la leçon$/, "Tableau de bord"); }
    function drawActs(A) {
      var P = pins(), nrm = function (t) { return String(t).replace(/^[^A-Za-zÀ-ÿ0-9]+/, "").trim().toLowerCase().replace(/^leçon en cours$/, "leçon du jour"); }, PN = P ? P.map(nrm) : null,
        isMain = function (x) { return !!x.seg || !!x.fix /* toujours dans la barre, même si l'enseignant a choisi ses boutons */ || (PN ? PN.indexOf(nrm(x.label)) >= 0 || PN.indexOf(nrm(short(x.label))) >= 0 : ((x.main && !/^Leçon du jour$/.test(x.label)) || MAIN.test(x.label))); }, N = A.filter(function (x) { return !x.seg; }).length; /* les entrées d'un onglet (segments) restent toujours dans la barre et ne comptent pas */
      /* 26/12/2026 (demande de l'enseignant : Évaluer trop chargé) : dans 📋 Évaluer, la barre ne garde que les trois entrées ; modalités, coévaluation, éléments à évaluer… dans ⋯ Plus
         (sauf les boutons épinglés ★ par l'enseignant) */
      var LITE = (M.cur === "eval" || (M.cur === "seq" && allege())) && !PN && A.some(function (x) { return x.seg; }) && N > 0; if (LITE) isMain = function (x) { return !!x.seg || !!x.fix || (M.ev === "bil" && /^\W*Bilans? de/.test(x.label)); };
      var top = N <= 5 && !LITE ? A : A.filter(isMain), rest = N <= 5 && !LITE ? [] : A.filter(function (x) { return !isMain(x); });
      if (PN) { var pos = function (x) { if (x.seg) return -1; if (x.fix) return -0.5; var i = PN.indexOf(nrm(x.label)); if (i < 0) i = PN.indexOf(nrm(short(x.label))); return i < 0 ? 999 : i; }; top = top.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return pos(a[0]) - pos(b[0]) || a[1] - b[1]; }).map(function (z) { return z[0]; }); }
      if (!top.length) { top = A.slice(0, 4); rest = A.slice(4); }
      /* 🗂 plus de 3 entrées (ex. Volley : Séquence, Leçons, Échauffement, Technique, AFL, Idées) : seule l'entrée affichée reste, avec ▾ ;
         un appui déplie les autres (04/12/2026, « barre plus simple ») */
      /* 06/12/2026 (remarque de l'enseignant) : quand une autre entrée est ouverte par-dessus (🏫 Ma classe, modalités…), aucun segment ne reste allumé */
      var OVB = [].some.call(document.querySelectorAll(".lc-ov[id]"), function (o) { return o.style.display !== "none" && getComputedStyle(o).display !== "none" && (o.classList.contains("epst-dock") || o.classList.contains("lc-inl")); });
      if (OVB) top = top.map(function (x) { return x.seg && x.on ? Object.assign({}, x, { on: false }) : x; });
      var SG = top.filter(function (x) { return x.seg; }), fold = SG.length > 4, /* 05/12/2026 : Séquence · Leçons · Échauffement · Technique tiennent sans repli */ cur0 = SG.filter(function (x) { return x.on; })[0] || SG[0];
      /* 08/12/2026 (« une séparation entre les 3 premiers boutons et les boutons qui se déploient ») : un filet sépare les entrées de l'onglet (segments) de ce qui s'ouvre en plus ; dans Évaluer, ces boutons-là sont teintés */
      var sep1 = -1; top.forEach(function (x, i) { if (sep1 < 0 && !x.seg && i && top.slice(0, i).some(function (y) { return y.seg; })) sep1 = i; });
      var H = '<div class="epst-tb">' + top.map(function (x, ix) { if (x.seg && fold && !SEGO && x !== cur0) return ""; var tg = x.seg && fold && x === cur0;
          return (ix === sep1 ? '<span class="epst-sep" aria-hidden="true"></span>' : "") + '<button type="button"' + (x.seg ? ' class="seg' + (x.on ? " on" : "") + '" aria-pressed="' + !!x.on + '"' : sep1 >= 0 && ix >= sep1 && M.cur === "eval" ? ' class="dep"' : "") + (tg ? " data-segt" : ' data-a="' + A.indexOf(x) + '"') + ' title="' + esc(x.label) + '"><i>' + (x.ico || "•") + "</i>" + esc(short(x.label)) + (tg ? (SEGO ? " ▴" : " ▾") : "") + "</button>"; }).join("") +
        (rest.length || N > 5 || LITE ? '<button type="button" class="more" data-more aria-haspopup="true" title="Autres actions"><i>⋯</i>Plus' + (rest.length && !document.documentElement.classList.contains("ct-affp") ? " (" + rest.length + ")" : "") + "</button>" : "") + "</div>";
      /* 🎬 barre inchangée : on ne la redessine pas (29/11/2026 : elle était refaite à l'identique toutes les 0,7 s ; un appui en cours pouvait se perdre) */
      if (acts._h !== H || !acts.firstChild) { acts.innerHTML = H; acts._h = H; }
      acts.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { var wasSeg = b.classList.contains("seg"); if (wasSeg) SEGO = false; run(A[+b.dataset.a]); if (wasSeg) mark(M.cur); /* 08/12/2026 : liste recalculée (l'ancienne rallumait l'entrée précédente) */ }; }); hilite();
      var sgt = acts.querySelector("[data-segt]"); if (sgt) sgt.onclick = function () { SEGO = !SEGO; drawActs(A); };
      var mb = acts.querySelector("[data-more]"); if (mb) mb.onclick = function (e) { e.stopPropagation(); menu(mb, A, isMain); }; }
    function menu(mb, A, isMain) {
      var old = document.querySelector(".epst-mn"); if (old) { old.remove(); mb.classList.remove("open"); return; }
      var m = document.createElement("div"); m.className = "epst-mn"; m.setAttribute("role", "menu");
      var row = function (x) { var on = isMain(x); return '<div class="r"' + (on && !x.seg ? ' data-dr="' + A.indexOf(x) + '"' : "") + ">" + (on && !x.seg ? '<span class="drg" title="Glisser pour changer l\'ordre" aria-hidden="true">⠿</span>' : "") + '<button type="button" data-g="' + A.indexOf(x) + '"><i>' + (x.ico || "•") + "</i>" + esc(x.label) + '</button><button type="button" class="pin' + (on ? " on" : "") + '" data-pin="' + A.indexOf(x) + '" title="' + (on ? "Retirer de la barre" : "Mettre dans la barre") + '" aria-label="' + (on ? "Retirer de la barre" : "Mettre dans la barre") + '">' + (on ? "★" : "☆") + "</button></div>"; };
      var rest = A.filter(function (x) { return !isMain(x); }), top = A.filter(function (x) { return isMain(x) && !x.seg; });
      m.innerHTML = (rest.length ? '<div class="h">Autres actions</div>' + rest.map(row).join("") : "") + (top.length ? '<div class="h">Dans la barre (★ pour retirer)</div>' + top.map(row).join("") : "") +
        (pins() ? '<div class="r"><button type="button" data-reset style="color:#6A6F78;font-weight:600"><i>↺</i>Barre par défaut</button></div>' : "");
      document.body.appendChild(m); mb.classList.add("open");
      var r = mb.getBoundingClientRect(), w = m.offsetWidth; m.style.top = (r.bottom + scrollY + 6) + "px"; m.style.left = Math.max(8, Math.min(r.right + scrollX - w, innerWidth - w - 8)) + "px";
      var close = function () { m.remove(); mb.classList.remove("open"); document.removeEventListener("click", out, true); document.removeEventListener("keydown", key); };
      var out = function (e) { if (!m.contains(e.target) && e.target !== mb && !mb.contains(e.target)) close(); }, key = function (e) { if (e.key === "Escape") close(); };
      setTimeout(function () { document.addEventListener("click", out, true); document.addEventListener("keydown", key); }, 0);
      m.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { close(); run(A[+b.dataset.g]); }; });
      m.querySelectorAll("[data-pin]").forEach(function (b) { b.onclick = function () { var x = A[+b.dataset.pin], P = pins() || A.filter(isMain).map(function (y) { return y.label; }), i = P.indexOf(x.label);
        if (i >= 0) P.splice(i, 1); else P.push(x.label); pinsSet(P); close(); drawActs(A); menu(acts.querySelector("[data-more]"), A, function (y) { return P.indexOf(y.label) >= 0; }); }; });
      var rs = m.querySelector("[data-reset]"); if (rs) rs.onclick = function () { pinsSet(null); close(); drawActs(A); };
      /* ⠿ glisser-déposer (28/11/2026, demande de l'enseignant) : l'ordre des boutons de la barre suit l'ordre de cette liste (paramètre barre_<onglet>) */
      m.querySelectorAll(".drg").forEach(function (h) { h.addEventListener("pointerdown", function (e) { e.preventDefault(); var r = h.parentNode, box = r.parentNode; r.classList.add("drag"); try { h.setPointerCapture(e.pointerId); } catch (er) {}
        var mv = function (ev) { var L = Array.prototype.slice.call(box.querySelectorAll("[data-dr]")); for (var i = 0; i < L.length; i++) { var q = L[i]; if (q === r) continue; var b = q.getBoundingClientRect(); if (ev.clientY > b.top && ev.clientY < b.bottom) { if (ev.clientY < b.top + b.height / 2) box.insertBefore(r, q); else box.insertBefore(r, q.nextSibling); break; } } };
        var up = function () { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up); r.classList.remove("drag");
          var P2 = Array.prototype.map.call(box.querySelectorAll("[data-dr]"), function (q) { return A[+q.dataset.dr].label; }); pinsSet(P2); drawActs(A); var mb2 = acts.querySelector("[data-more]"); if (mb2) mb2.classList.add("open"); };
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up); }); }); }
    function panel(html) { document.documentElement.classList.add("epst-pan"); mains(false); pan.innerHTML = html; window.scrollTo(0, 0); return pan; }
    function closePanel() { document.documentElement.classList.remove("epst-pan"); mains(true); pan.innerHTML = ""; }
    function cards(L) { return '<div class="epst-grid">' + L.map(function (x, i) { return '<button type="button" class="epst-card" data-i="' + i + '"><i>' + (x.ico || "•") + "</i><span><b>" + esc(x.label) + "</b>" + (x.sub ? "<small>" + esc(x.sub) + "</small>" : "") + "</span></button>"; }).join("") + "</div>"; }
    /* 🧹 Alléger (02/01/2027, accord de l'enseignant : « un onglet pour les documents, pour les fiches, pour les banques et l'échauffement, c'est de trop, il faudrait un truc qui résume tout ») :
       ces boutons existent déjà ailleurs ; banque, leçons, documents et échauffement sont réunis dans « Créer et gérer ». Un bouton épinglé ★ reste. Réglage « alleger » = 0 : tout remontrer. */
    var DBSEQ = /^(Leçon du jour|Équipes|Évaluer la leçon|Bilan de séquence|Mes documents|Niveaux & groupes|Fiches de leçon \(toutes\))$/, DBBIB = /^(Banque & apprentissages|Mes documents|Mes fiches de leçon|Échauffement)$/;
    function allege() { if (NOLEC || !(C.tabs && C.tabs.conf || nav.querySelector('[data-t="conf"]'))) return false; try { return +EPSP.p({ id: "alleger", sec: "Barres d'outils", label: "Boutons en double dans « Leçon » et « Situations »", type: "number", def: 1, opts: ["1", "0"], optl: ["Retirés : tout est dans « Créer et gérer »", "Montrés, comme avant"] }) !== 0; } catch (e) { return false; } }
    function bibTri(L) { if (!allege()) return null; L.forEach(function (x) { if (x.label === "Échauffement" && !window.epsEchApp) window.epsEchApp = { label: "Voir " + (x.sub || "l'échauffement de l'activité"), open: x.go }; });
      var K = L.filter(function (x) { return !DBBIB.test(x.label); }), ob = function (x) { return /observ|rôle/i.test(x.label) && !/^Règles/.test(x.label); }; return [["Pour les élèves", K.filter(function (x) { return !ob(x); })], ["Observer et tenir un rôle", K.filter(ob)]].filter(function (g) { return g[1].length; }); }
    function bibHtml(G) { return G.map(function (g, i) { return '<h2 class="epst-rh">' + g[0] + '</h2><div data-bg="' + i + '">' + cards(g[1]) + "</div>"; }).join("") + '<p style="margin:0 0 18px"><button type="button" class="epst-b" data-versconf style="min-height:48px;text-align:left">Banque, leçons, documents, échauffement : tout est dans « Créer et gérer »</button></p>'; }
    function bibBind(p, G) { p.querySelectorAll("[data-bg]").forEach(function (d) { bindCards(d, G[+d.dataset.bg][1], "bib"); }); var v = p.querySelector("[data-versconf]"); if (v) v.onclick = function () { var b = nav.querySelector('[data-t="conf"]'); if (b) b.click(); }; }
    function bindCards(root, L, keepTab) { root.querySelectorAll(".epst-card[data-i]").forEach(function (b) { b.onclick = function () { var x = L[+b.dataset.i]; closePanel(); mark(keepTab); run(x); }; }); }
    /* 🎛 page commune des paramètres déclarés par l'appli (EPSP.p, eps-lists.js) */
    var REGC = null; /* écran ⚙ Réglages affiché (EPSR.view) : 🎛 Paramètres s'y ouvre à droite */
    function params(q0, host, flt, tete) { /* flt : une partie des réglages seulement (🛠 Créer et gérer) ; tete : titre de cette partie */
      var D = flt ? EPSP.defs.filter(flt) : EPSP.defs, secs = [], K = "eps.param.v1"; q0 = typeof q0 === "string" ? q0 : "";
      D.forEach(function (d) { var x = d.sec || "Général"; if (secs.indexOf(x) < 0) secs.push(x); });
      var cur = function (d) { return EPSP.get(d.id, d.def); }, txt = function (v) { return Array.isArray(v) ? v.join("\n") : String(v == null ? "" : v); };
      function secsHtml() { return '<div class="epst-secs">' + secs.map(function (x) { var DX = D.filter(function (d) { return (d.sec || "Général") === x; }), nm = DX.filter(function (d) { return JSON.stringify(cur(d)) !== JSON.stringify(d.def); }).length; return '<details class="epst-sec"' + (secs.length < 3 ? " open" : "") + '><summary><b>' + esc(x) + "</b><small>" + DX.length + " réglage" + (DX.length > 1 ? "s" : "") + (nm ? " · " + nm + " modifié" + (nm > 1 ? "s" : "") : "") + "</small></summary>" + DX.map(function (d) {
          var v = cur(d), mod = JSON.stringify(v) !== JSON.stringify(d.def);
          return '<div data-pc="' + esc(d.id) + '" style="background:#fff;border:1px solid #E6E1D6;border-radius:14px;padding:10px 12px;margin:0 0 8px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">' + esc(d.label) + (mod ? ' <span style="color:#9A7400;font-size:12px">· modifié</span>' : "") + '</b><button type="button" data-def="' + esc(d.id) + '" style="height:32px;border-radius:10px;border:1.5px solid #E6E1D6;background:#fff;font-weight:700">↺ Défaut</button></div>' +
            (d.aide || d.fixed ? '<div class="mut" style="font-size:13px">' + esc(d.aide || "") + (d.fixed ? " (" + d.fixed + " lignes, dans cet ordre : renommer seulement)" : "") + "</div>" : "") +
            (d.type === "list" ? '<textarea data-p="' + esc(d.id) + '" rows="' + Math.min(10, Math.max(3, (v || []).length + 1)) + '" style="width:100%;box-sizing:border-box;margin-top:6px;border:2px solid #E6E1D6;border-radius:10px;padding:8px;font:15px/1.4 system-ui">' + esc(txt(v)) + "</textarea>"
              : '<input data-p="' + esc(d.id) + '"' + (d.type === "number" ? ' type="number" step="any"' : "") + (d.opts ? ' data-eps-opts="' + esc(d.opts.join("|")) + '" data-eps-optl="' + esc((d.optl || d.opts).join("|")) + '"' : "") + ' value="' + esc(txt(v)) + '" style="width:100%;box-sizing:border-box;margin-top:6px;height:42px;border:2px solid #E6E1D6;border-radius:10px;padding:0 10px;font:15px system-ui">') + "</div>"; }).join("") + "</details>"; }).join("") + "</div>"; }
      var h = (tete != null ? tete + '<div hidden><input data-pq value=""><p data-pqm></p></div>' + secsHtml() : "<h2>🎛 Paramètres de " + esc(C.nom) + '</h2><p class="mut">Tout ce qui est modifiable dans l\'appli. Listes : ＋ pour ajouter, ✕ pour retirer. Les changements valent sur toutes tes tablettes.</p>' +
        '<input type="search" data-pq value="' + esc(q0) + '" placeholder="🔎 Chercher un réglage (ex. coefficient, seuil, rôles)…" aria-label="Chercher un réglage" style="width:100%;box-sizing:border-box;height:46px;border:2px solid #E6E1D6;border-radius:6px;padding:0 12px;font:16px system-ui;margin:0 0 4px"><p class="mut" data-pqm style="margin:0 0 6px"></p>' +
        /* 01/01/2027 (« dans les réglages, plein de choses s'accumulent ») : les sections sont des cases fermées, avec le nombre de réglages ; une seule ouverte à la fois */
        secsHtml()) +
        '<div class="epst-svb"><button type="button" data-save style="height:46px;border-radius:12px;border:0;background:' + C.color + ';color:#fff;font:800 15px system-ui;padding:0 18px">💾 Enregistrer et appliquer</button><button type="button" data-undo style="height:46px;border-radius:4px;border:1.5px solid #C9C4B8;background:#fff;font:700 15px system-ui;padding:0 16px">↩ Annuler mes changements</button></div><p class="mut" data-msg></p>';
      var el = host ? (host.innerHTML = h, host) : panel(h), msg = el.querySelector("[data-msg]");
      try { if (window.EPSLE) EPSLE.all(el, D); } catch (e) {} /* listes en lignes ＋ / ✕ (04/12/2026) */
      /* 🔎 recherche d'un réglage (28/11/2026) : intitulé, section, aide et valeurs ; sans accents ni majuscules */
      var pq = el.querySelector("[data-pq]"), nz = function (t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
      var filt = function () { var W = nz(pq.value).split(/\s+/).filter(Boolean), n = 0; D.forEach(function (d) { var c = el.querySelector('[data-pc="' + (window.CSS && CSS.escape ? CSS.escape(d.id) : d.id) + '"]'); if (!c) return; var k = nz(d.label + " " + (d.sec || "") + " " + (d.aide || "") + " " + txt(cur(d))), ok = W.every(function (w) { return k.indexOf(w) >= 0; }); c.style.display = ok ? "" : "none"; if (ok) n++; });
        [].forEach.call(el.querySelectorAll("details.epst-sec"), function (s) { s.style.display = [].some.call(s.querySelectorAll("[data-pc]"), function (c) { return c.style.display !== "none"; }) ? "" : "none"; if (W.length) s.open = true; });
        var mm = el.querySelector("[data-pqm]"); mm.textContent = W.length ? (n ? n + " réglage" + (n > 1 ? "s" : "") + " trouvé" + (n > 1 ? "s" : "") : "Aucun réglage ne correspond dans " + C.nom + ".") : "";
        /* 05/12/2026 : les mêmes mots dans les autres applis (réglages déjà vus sur cet appareil) → lien qui ouvre directement le bon réglage */
        if (W.length) try { var PD = JSON.parse(localStorage.getItem("eps.paramdefs.v1") || "{}") || {}, me = (location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//) || [])[1], NM = { escalade: "Escalade", relais: "Relais", volley: "Volley-ball", badminton: "Badminton", danse: "Danse", acrosport: "Acrosport", orientation: "Orientation", crosstraining: "Cross-training", basket: "Basket-ball", biathlon: "Biathlon", natation: "Natation", tennistable: "Tennis de table", handball: "Handball", ultimate: "Ultimate", step: "Step", ccf: "CCF" }, O = Object.keys(PD).filter(function (a) { return a !== me && PD[a] && Array.isArray(PD[a].defs); }).map(function (a) { return [a, PD[a].defs.filter(function (d) { var k = nz(d.label + " " + (d.sec || "") + " " + (d.aide || "")); return W.every(function (w) { return k.indexOf(w) >= 0; }); }).length, NM[a] || a]; }).filter(function (x) { return x[1]; });
          if (O.length) mm.insertAdjacentHTML("beforeend", ' <span style="white-space:nowrap">Aussi dans :</span> ' + O.map(function (x) { return '<a href="../' + encodeURIComponent(x[0]) + "/?ouvrir=param&q=" + encodeURIComponent(pq.value.trim()) + '" style="display:inline-block;margin:2px 4px 0 0;padding:4px 10px;border:1.5px solid #C9C4B8;border-radius:4px;color:inherit;text-decoration:none;font-weight:700">' + esc(String(x[2])) + " (" + x[1] + ")</a>"; }).join("")); } catch (e) {} };
      pq.oninput = filt; if (q0) filt();
      [].forEach.call(el.querySelectorAll("details.epst-sec"), function (z) { z.addEventListener("toggle", function () { if (!z.open || pq.value.trim()) return; [].forEach.call(el.querySelectorAll("details.epst-sec[open]"), function (y) { if (y !== z) y.open = false; }); try { z.scrollIntoView({ block: "nearest" }); } catch (e) {} }); });
      function store(id, val) { var V; try { V = JSON.parse(localStorage.getItem(K) || "null"); } catch (e) {} V = V && V.items ? V : { items: {}, pend: {}, since: 0 }; V.pend = V.pend || {};
        var k = EPSP.app + "|" + id, o = V.items[k], u = Math.max(Date.now(), ((o && o.u) || 0) + 1); V.items[k] = val === null ? { id: k, del: 1, u: u } : { id: k, v: val, u: u }; V.pend[k] = u; localStorage.setItem(K, JSON.stringify(V)); }
      el.querySelectorAll("[data-def]").forEach(function (b) { b.onclick = function () { var d = D.filter(function (x) { return x.id === b.dataset.def; })[0], f = el.querySelector('[data-p="' + d.id + '"]'); f.value = txt(d.def); if (f._leSet) f._leSet(); }; });
      el.querySelector("[data-undo]").onclick = function () { params(pq.value, host, flt, tete); }; /* ↩ tout reprendre comme enregistré (04/12/2026) */
      el.querySelector("[data-save]").onclick = function () { var n = 0;
        D.forEach(function (d) { var f = el.querySelector('[data-p="' + d.id + '"]'); if (!f) return; var v = d.type === "list" ? f.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) : d.type === "number" ? Number(String(f.value).trim().replace(",", ".")) : f.value;
          if (n < 0) return;
          if (d.type === "list" && d.fixed && v.length !== d.fixed) { msg.textContent = "⚠ « " + d.label + " » doit avoir " + d.fixed + " lignes."; n = -1; return; }
          if (d.type === "number" && (String(f.value).trim() === "" || !isFinite(v))) { msg.textContent = "⚠ « " + d.label + " » doit être un nombre."; n = -1; return; } /* champ vidé = 0 enregistré auparavant */
          if (n < 0) return; var same = JSON.stringify(v) === JSON.stringify(d.def), was = JSON.stringify(cur(d)) === JSON.stringify(v); if (was) return; store(d.id, same ? null : v); n++; });
        if (n < 0) return; if (!n) { msg.textContent = "Aucun changement."; return; }
        try { window.EPSD && EPSD.syncSoon && EPSD.syncSoon(); } catch (e) {} msg.textContent = "✓ Enregistré. L'appli se recharge…"; setTimeout(function () { location.reload(); }, 1200); };
    }
    /* 👁 Vue élève : « 📅 Avec la leçon » (classe fictive et sa leçon du jour simulée, comme avant) ou « 🔓 Mode libre » (la tablette
       telle que les élèves l'utilisent hors leçon : aucune fiche ni leçon lancée) — 02/12/2026, demande de l'enseignant. Choix gardé (eps.vue.libre). */
    /* 🧩 Outils à manipuler (13/12/2026, demande de l'enseignant : « montrer comment fonctionne la cible, les compteurs, une course… sans passer par la leçon
       ni le mode libre, sans renseigner de groupe ni d'élèves ») : troisième choix de la vue élève. Valeur « 2 » d'eps.vue.libre → cadre ?vue=eleve&libre=1&outils=1 :
       eps-home.js (outilsOpen) y affiche la liste window.epsOutils de l'appli, chaque outil s'ouvre directement sur la classe fictive. */
    function vueMode() { try { var v = localStorage.getItem("eps.vue.libre"); return v === "1" || v === "2" ? v : "0"; } catch (e) { return "0"; } }
    function vueLibre() { return vueMode() === "1"; }
    function vueSrc() { var u = C.vueUrl || location.pathname + "?vue=eleve", m = vueMode(); return m === "0" ? u : u + (u.indexOf("?") < 0 ? "?" : "&") + "libre=1" + (m === "2" ? "&outils=1&t=" + Date.now() : ""); }
    function vueSeg() { var vb = nav.querySelector('button[data-t="vue"]'); if (!vb) return; var s = nav.querySelector(".epst-vm");
      if (!s) { s = document.createElement("span"); s.className = "epst-vm"; s.innerHTML = '<button type="button" data-vm="0">📅 Avec la leçon</button><button type="button" data-vm="1">🔓 Mode libre</button><button type="button" data-vm="2" title="Les outils de l\'activité, à manipuler directement">🧩 Outils</button>';
        s.addEventListener("click", function (e) { var b = e.target.closest("[data-vm]"); if (!b) return; e.stopPropagation(); if (b.dataset.vm === vueMode() && b.dataset.vm !== "2") return; /* « 🧩 Outils » déjà choisi : un nouvel appui revient à la liste des outils */
          try { localStorage.setItem("eps.vue.libre", b.dataset.vm); } catch (x) {} vueSeg(); vue.querySelector("iframe").src = vueSrc(); }); }
      if (s.previousElementSibling !== vb) vb.parentNode.insertBefore(s, vb.nextSibling);
      Array.prototype.forEach.call(s.children, function (b) { b.classList.toggle("on", b.dataset.vm === vueMode()); }); }
    function openVue() {
      var f = vue.querySelector("iframe"); try { vueSeg(); } catch (e) {} vueTop();
      /* 04/12/2026 (tablette en portrait : ⌂ et 🔓, passés dans la barre des onglets au défilement, étaient recouverts par la simulation) :
         la page ne défile plus sous la vue élève, et le haut de la vue suit le bas réel de la barre (bloc 🔄 ⌂ 🔓 compris) */
      try { window.scrollTo(0, 0); } catch (e) {} setTimeout(vueTop, 120); setTimeout(vueTop, 600);
      if (!f.getAttribute("src")) f.src = vueSrc(); /* C.vueUrl : vue élève d'une autre page (Course d'orientation → CO Course en simulation, 01/12/2026) */
      document.documentElement.classList.add("epst-vue-on");
    }
    function vueTop() { var b = nav.getBoundingClientRect().bottom, ne = document.getElementById("eps-navend"); if (ne && nav.contains(ne)) b = Math.max(b, ne.getBoundingClientRect().bottom); vue.style.top = Math.max(0, Math.round(b)) + "px"; }
    addEventListener("resize", function () { if (document.documentElement.classList.contains("epst-vue-on")) vueTop(); });
    addEventListener("scroll", function () { if (document.documentElement.classList.contains("epst-vue-on")) vueTop(); }, { passive: true });
    function closeVue() { document.documentElement.classList.remove("epst-vue-on"); }
    vue.querySelector(".h button").onclick = function () { closeVue(); go(M.prev || C.home || "seq"); };
    function suiviOn() { try { if (window.EPSLC && EPSLC.suivPanel && EPSLC.suivPanel()) return true; } catch (e) {} /* 05/12/2026 : un onglet du Suivi (Appel, Situations…) ouvert = toujours 📡 Suivi */
      var o = window.epsCtlOwn; try { if (o && typeof o.on === "function") return !!o.on(); } catch (e) {} var cx = document.getElementById("lc-ctl"); return !!(cx && cx.style.display !== "none"); }
    /* ↩ reprise (29/11/2026, demande de l'enseignant) : après une mise en veille ou une fermeture, l'espace enseignant
       rouvre sur le dernier onglet s'il a servi il y a moins de « reprise_min » minutes (45), sinon sur Séquence */
    var RK = "eps.lasttab." + (C.app || location.pathname);
    function lastSave(id) { if (id === "vue") return; try { localStorage.setItem(RK, JSON.stringify({ id: id, at: Date.now() })); } catch (e) {} }
    function lastTab() { try { var o = JSON.parse(localStorage.getItem(RK) || "null"), mn = window.EPSP ? EPSP.p({ id: "reprise_min", sec: "Espace enseignant", label: "Reprise : rouvrir le dernier onglet utilisé depuis moins de … minutes (0 = toujours Séquence)", type: "number", def: 45 }) : 45;
      if (o && o.id && mn > 0 && Date.now() - o.at < mn * 6e4 && nav.querySelector('button[data-t="' + o.id + '"]')) return o.id; } catch (e) {} return ""; }
    setInterval(function () { if (M.cur && document.visibilityState === "visible") lastSave(M.cur); }, 60000);
    function go(id, first) {
      /* 07/12/2026 (refonte) : l'onglet Équipes s'ouvre sur les groupes (les élèves de la classe : segment « Élèves ») */
      undock(true); lastSave(id); if (id !== "suivi" && window.epsCtlOwn && typeof epsCtlOwn.close === "function") try { epsCtlOwn.close(); } catch (e) {} /* 07/12/2026 : le Suivi resté ouvert dessous remettait l'onglet « Suivi » sur l'écran Leçons */
      if (id === "cls" && CLSON && RF && !M.clsEl && !first && document.documentElement.classList.contains("eps-refonte")) { try { if (window.EPSLC && EPSLC.close) EPSLC.close(); } catch (e) {} try { if (C.tabs.cls.go) C.tabs.cls.go(); } catch (e) {} try { clsSegs()[1].go(); return; } catch (e) {} }
      if (id === "suivi") { /* l'écran de suivi de l'appli, ou le pilotage commun posé par-dessus */
        closeVue(); closePanel(); if (M.cur && M.cur !== "suivi" && M.cur !== "vue") M.back = M.cur; var cc = null; try { cc = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
        mark("suivi"); M.sv = Date.now();
        try { if (window.epsCtlOwn && typeof window.epsCtlOwn.open === "function") window.epsCtlOwn.open((cc && cc.nom) || "");
          /* 02/12/2026 : Danse, Cross-training (pas d'écran de suivi propre) : le pilotage commun, posé sous les onglets */
          else if (window.EPSLC && EPSLC.pilotage) EPSLC.pilotage({ cls: (cc && cc.nom) || "", dock: 1 }); } catch (e) { console.warn(e); }
        /* 15/12/2026 (Volley, Badminton, Relais : arrivée depuis l'accueil sur un écran vide ou sur Séquence) : à l'ouverture de l'appli, le Suivi est demandé
           avant que l'appli ait fini de se charger ; on le rouvre une fois l'appli prête, tant que l'enseignant n'a touché à rien */
        if (first) { var t0 = Date.now(), touched = false, tch = function () { touched = true; };
          document.addEventListener("pointerdown", tch, { capture: true, once: true });
          [700, 1800, 3500].forEach(function (ms) { setTimeout(function () { if (touched || Date.now() - t0 > 5000) return; if (M.cur && M.cur !== "suivi" && M.cur !== "seq") return; var cc2 = null; try { cc2 = window.epsCurrentClass && window.epsCurrentClass(); } catch (e) {}
            try { var cn2 = (cc2 && cc2.nom) || ""; if (window.epsCtlOwn && typeof window.epsCtlOwn.open === "function") { if (M.cur !== "suivi") { mark("suivi"); M.sv = Date.now(); } window.epsCtlOwn.open(cn2); } else if (window.EPSLC && EPSLC.pilotage) { if (M.cur === "suivi" && document.querySelector(".lc-ov[style*=flex], #lc-ctl")) return; mark("suivi"); M.sv = Date.now(); EPSLC.pilotage({ cls: cn2, dock: 1 }); } } catch (e) { console.warn(e); } }, ms); }); }
        return; }
      if (id === "eval" && EVON) { evGo(evCur()); return; }
      if (id === "bil" && EVON) { evGo("bil"); return; }
      if (id !== "vue") { closeVue(); M.prev = id; }
      M.grp = 0; mark(id);
      var t = (C.tabs || {})[id];
      if (id === "vue") { openVue(); return; }
      if (id === "bib" && NOLEC) { var BLn = C.biblio || [], pn = panel("<h2>" + esc((LBL.bib && LBL.bib[1]) || "Documents") + "</h2>" + cards(BLn)); bindCards(pn, BLn, "bib"); return; } /* CCF : ses documents seulement */
      if (id === "bib") { var BL = (window.EPSLC ? EPSLC.biblio() : []).concat(C.biblio || []); var RFb = document.documentElement.classList.contains("eps-refonte") && window.EPSLC && EPSLC.sitTab; var BG = RFb ? bibTri(BL) : null; var p = panel(RFb ? '<h2 class="epst-rh">Situations de la séquence</h2><div data-sitab></div>' + (BG ? bibHtml(BG) : '<h2 class="epst-rh">Ressources</h2>' + cards(BL)) + adaptHtml() : "<h2>📚 Bibliothèque</h2><p class=\"mut\">Tes documents et tes leçons, puis les ressources et les écrans de l'appli, à consulter ou à montrer aux élèves.</p>" + cards(BL) + adaptHtml()); if (RFb) { var stb = p.querySelector("[data-sitab]"); EPSLC.sitTab(stb); if (BG && !stb.textContent.trim()) stb.previousElementSibling.hidden = true; } if (BG) bibBind(p, BG); else bindCards(p, BL, "bib"); bindAdapt(p); return; }
      if (id === "reg") {
        var R = [{ ico: "📖", label: "Fiche d'utilisation", sub: "Tout ce que permet " + C.nom + " et les fonctions communes", go: guide }]
          .concat(window.top === window && matchMedia("(min-width: 1000px)").matches ? [{ ico: "🖥", label: "Console ordinateur", sub: "Gérer " + C.nom + " en grand, avec 🤖 Claude à côté pour demander des réglages ou des modifications", go: function () { var m = location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//); location.href = "../console/#app:" + (m ? m[1] : ""); } }] : [])
          .concat(window.EPSP && EPSP.defs.length ? [{ ico: "🎛", label: "Paramètres de l'appli", sub: "Toutes les valeurs et listes modifiables de " + C.nom + " (" + EPSP.defs.length + ")", go: params }] : []).concat(C.reglages || []).concat([{ ico: "🏫", label: "Réglages communs", sub: "Établissement, enseignant, listes d'élèves, activités des classes, partage entre tablettes", go: function () { try { EPSR.open(); } catch (e) {} } }]);
        /* 13/12/2026 (demande de l'enseignant : « restructure l'onglet Réglages pour le rendre plus ergonomique ») : un seul écran, menu à gauche
           (cette appli : Paramètres, ses réglages propres, fiche d'utilisation, console ; puis les rubriques communes d'EPSR.view), détail à droite */
        if (!(window.EPSR && EPSR.view) && (M.regTry = (M.regTry || 0) + 1) <= 25) { panel('<p class="mut">Chargement…</p>'); setTimeout(function () { if (M.cur === "reg") go("reg"); }, 200); return; } /* eps-home.js (différé) pas encore arrivé */
        if (window.EPSR && EPSR.view) { M.regTry = 0; var AI = [];
          if (window.EPSP && EPSP.defs.length) AI.push({ id: "par", ico: "🎛", label: "Paramètres", sub: EPSP.defs.length + " réglages de " + C.nom, view: function (el, q) { params(typeof q === "string" ? q : "", el); } });
          (C.reglages || []).forEach(function (x, i) { AI.push({ id: "x" + i, ico: x.ico, label: x.label, sub: x.sub, go: function () { REGC = null; closePanel(); mark("reg"); run(x); } }); });
          AI.push({ id: "gui", ico: "📖", label: "Fiche d'utilisation", sub: "Ce que permet " + C.nom, view: function (el) { guide(el); } });
          R.forEach(function (x) { if (x.ico === "🖥") AI.push({ id: "con", ico: x.ico, label: x.label, sub: "Gérer " + C.nom + " en grand", go: x.go }); });
          var rp = panel('<div data-epsr></div>'); REGC = EPSR.view(rp.querySelector("[data-epsr]"), { app: AI, nom: C.nom, color: C.color, key: C.app || location.pathname }); return; }
        var q = panel("<h2>⚙ Réglages</h2><p class=\"mut\">Réglages de " + esc(C.nom) + " et réglages communs à toutes les applis.</p>" + cards(R)); bindCards(q, R, "reg"); return;
      }
      if (id === "conf") { var fp = panel('<p class="mut">Chargement…</p>'), fd = function () { if (M.cur !== "conf" || !C.isTeacher()) return; fp.innerHTML = ""; window.EPSCF.ouvrir(fp, { nom: C.nom, color: C.color, params: params , sortir: function (f) { closePanel(); try { f(); } catch (e) { console.warn(e); } } }); };
        if (window.EPSCF) fd(); else { var fs = document.createElement("script"); fs.src = BASE + "eps-configurer.js"; fs.onload = fd; fs.onerror = function () { fp.innerHTML = '<p class="mut">Cet écran n\'est pas encore sur la tablette : ouvre-le une fois avec internet.</p>'; fs.remove(); }; document.head.appendChild(fs); } return; }
      if (id === "ccf") { var cp = panel(window.EPSLC ? "" : '<p class="mut">Chargement…</p>'); if (!window.EPSLC) { setTimeout(function () { if (M.cur === "ccf") go("ccf"); }, 1200); return; } try { EPSLC.ccfPanel(cp); } catch (e) { console.warn(e); } return; }
      if (t && t.panel) { var el = panel(""); try { t.panel(el); } catch (e) { console.warn(e); } if (id === "seq") seqHome(); return; }
      /* 🧹 arrivée (29/11/2026) : si l'appli montre déjà l'écran de cet onglet, on ne le redemande pas (avant : le même écran dessiné deux fois de suite) */
      var deja = false; if (first && t && typeof t.on === "function") try { deja = !!t.on(); } catch (e) {}
      closePanel(); if (t && t.go && !deja) try { t.go(); } catch (e) { console.warn(e); }
      if (id === "seq") seqHome();
    }
    /* 🗂 arrivée sur 📅 Séquence = la fiche de séquence (segment commun « 🗂 Séquence » d'eps-lecons.js), dans toutes les applis d'activité
       (03/12/2026, demande de l'enseignant). C.seqPlan === false pour l'éviter. Pas dans l'atelier de la console ni dans la vue élève. */
    function liveNow() { try { var m = location.pathname.match(/eps-autonomie-numerique\/([a-z0-9-]+)\//), V = JSON.parse(localStorage.getItem("eps.live." + (m ? m[1] : "") + ".v1") || "null"), d = new Date().toDateString();
      return !!(V && V.items && Object.keys(V.items).some(function (k) { var v = V.items[k]; return v && v.on && !v.del && v.st && new Date(+v.st).toDateString() === d; })); } catch (e) { return false; } }
    function seqHome() { if (NODOCK || C.seqPlan === false || NOLEC || M.cur !== "seq" || !window.EPSLC || !EPSLC.segs) return;
      /* 04/12/2026 : seulement dans les applis dont la page Séquence est une page de leçons (Volley, Badminton : epsOwnLecons) ; ailleurs la page
         de l'appli (Basket : réglages du jour, équipes ; Escalade : tablette de contrôle…) reste l'arrivée, 🗂 Séquence est à un appui */
      /* 06/12/2026 (remarque de l'enseignant : « dans Préparation je veux voir la préparation », pas « crée d'abord les groupes » ni le choix de la classe) :
         🧭 Préparation arrive sur 🗂 Séquence dans TOUTES les applis d'activité ; l'écran propre de l'appli reste derrière, à un appui (📅 Leçon du jour…) */
      var SG = EPSLC.segs(), P = SG.filter(function (x) { return x.label === "Leçons" || x.label === "Préparer la leçon"; })[0] || SG.filter(function (x) { return x.label === "Séquence"; })[0]; if (!P) return; /* 07/12/2026 : l'onglet Leçon arrive sur la leçon en 7 étapes */
      M.sh = 1; setTimeout(function () { if (M.cur !== "seq" || document.documentElement.classList.contains("epst-vue-on") || docked().filter(shown).length) return; run(P); }, 0); }
    nav.addEventListener("click", function (e) { var b = e.target.closest("button[data-t]"); if (b) go(b.dataset.t); });
    var was = null;
    function tick() {
      place();
      var on = false; try { on = !!C.isTeacher(); } catch (e) {}
      document.documentElement.classList.toggle("epst-on", on);
      if (on && !was) { if (!M.cur) go(liveNow() && !(window.epsCtlOwn && epsCtlOwn.ready && !epsCtlOwn.ready()) ? "suivi" : lastTab() || C.home || "seq", true); } /* 07/12/2026 : leçon lancée → on arrive sur 📡 Suivi */
      if (!on && was) { closePanel(); closeVue(); M.cur = null; }
      was = on;
      if (on && !barHidden) setHidden(false); else if (!on && barHidden) { barHidden = false; var sb = stickyBar(); if (sb) sb.style.top = ""; }
      if (on && window.EPSLC && !M.lc) { M.lc = 1; if (M.cur && M.cur !== "vue") mark(M.cur); if (M.cur === "seq" && !M.sh) seqHome(); } /* leçons chargées après coup : raccourcis ajoutés */
      if (on && !document.documentElement.classList.contains("epst-pan") && M.cur !== "vue") { /* onglet actif suivant l'écran affiché par l'appli */
        var T = C.tabs || {}, k = Object.keys(T).filter(function (id) { return T[id].on && (function () { try { return T[id].on(); } catch (e) { return false; } })(); })[0];
        /* 📡 Suivi : actif tant que l'écran de suivi est affiché (il l'emporte sur l'onglet qui portait cet écran) ; refermé, on revient à l'onglet d'avant */
        var sb0 = nav.querySelector('[data-t="suivi"]'); if (sb0) sb0.style.display = window.epsCtlOwn || window.EPSLC || LCAPP ? "" : "none";
        if (sb0 && (window.epsCtlOwn || window.EPSLC || LCAPP)) { if (suiviOn()) k = "suivi"; else if (M.cur === "suivi" && Date.now() - (M.sv || 0) > 1500) k = k || M.back || "seq"; else if (M.cur === "suivi") k = "suivi"; }
        /* 📋 Évaluer → 📤 Bilan et export : quand c'est l'écran de bilan de l'appli qui s'affiche, l'onglet Évaluer reste allumé ; si l'appli revient d'elle-même à son écran d'évaluation, l'entrée suit */
        if (EVON && k === "bil") { k = "eval"; if (M.ev !== "bil") { M.ev = "bil"; M.evt = Date.now(); try { sessionStorage.setItem(EVK, "bil"); } catch (e) {} if (M.cur === "eval") mark("eval"); } }
        else if (EVON && M.cur === "eval" && M.ev === "bil" && Date.now() - (M.evt || 0) > 900 && evBilOn() === false && k === "eval") { M.ev = "fin"; try { sessionStorage.setItem(EVK, "fin"); } catch (e) {} mark("eval"); }
        if (M.cur === "bil" && docked().filter(shown).length) k = "bil"; /* 📄 Bilan (ou un écran ouvert depuis sa barre) affiché : l'onglet reste « Bilan » */
        if (k && k !== M.cur && !(M.cur === "bib" || M.cur === "reg")) mark(k);
      }
    }
    /* ✨ Adapter une consigne (Claude) : simplifiée pour un élève dys, ou traduite pour un élève allophone.
       Rien n'est montré à l'élève sans que l'enseignant ait relu (texte modifiable, puis « Afficher en grand »). */
    var LANGS = ["anglais", "espagnol", "portugais", "italien", "allemand", "arabe", "turc", "roumain", "ukrainien", "russe", "chinois", "albanais"];
    function adaptHtml() {
      return '<div class="epst-adapt" style="background:#fff;border:1px solid #E6E1D6;border-radius:16px;padding:14px 16px;margin-top:6px"><style>.epst-adapt:not(.on)>.epst-adin{display:none}.epst-adapt>.epst-adh{all:unset;display:flex;align-items:center;gap:8px;width:100%;cursor:pointer;font:700 17px system-ui,sans-serif;min-height:30px}.epst-adapt>.epst-adh small{font:500 13.5px system-ui,sans-serif;color:#6A6F78;flex:1}.epst-adapt>.epst-adh i{font-style:normal;color:#6A6F78}</style>' +
        /* 14/12/2026 (demande de l'enseignant : ce qui prend de la place peut se replier) : cadre replié, un appui sur le titre l'ouvre */
        '<button type="button" class="epst-adh" onclick="this.parentNode.classList.toggle(\'on\');this.querySelector(\'i\').textContent=this.parentNode.classList.contains(\'on\')?\'▾\':\'▸\'"><span>✨ Adapter une consigne</span><small>simplifiée (dys) ou traduite</small><i>▸</i></button><div class="epst-adin">' +
        '<p class="mut">Colle ou dicte une consigne : Claude propose une version simplifiée (élève dys) ou traduite (élève allophone). Tu relis et corriges avant de la montrer.</p>' +
        '<textarea id="epst-src" rows="4" style="width:100%;box-sizing:border-box;border:2px solid #E6E1D6;border-radius:12px;padding:10px;font:15px system-ui,sans-serif" placeholder="Ex. : Par deux, un grimpeur et un assureur…"></textarea>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0"><button type="button" class="epst-b" data-ad="simple">✨ Simplifier (dys)</button><button type="button" class="epst-b" data-ad="trad">🌍 Traduire en</button><select id="epst-lang" style="width:auto;max-width:190px;flex:0 0 auto;height:40px;border-radius:10px;border:2px solid #E6E1D6;padding:0 8px">' + LANGS.map(function (l) { return "<option>" + l + "</option>"; }).join("") + '</select><span id="epst-msg" class="mut" style="margin:0"></span></div>' +
        '<textarea id="epst-out" rows="6" style="width:100%;box-sizing:border-box;border:2px solid var(--epst,#666);border-radius:12px;padding:10px;font:16px/1.5 system-ui,sans-serif;display:none"></textarea>' +
        '<div id="epst-ok" style="display:none;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="epst-b" data-ad="show">📺 Afficher en grand (relu ✓)</button><button type="button" class="epst-b" data-ad="copy">📋 Copier</button></div></div></div>';
    }
    function bindAdapt(root) {
      var src = root.querySelector("#epst-src"), out = root.querySelector("#epst-out"), msg = root.querySelector("#epst-msg"), ok = root.querySelector("#epst-ok");
      root.querySelectorAll("[data-ad]").forEach(function (b) { b.onclick = function () {
        var m = b.dataset.ad;
        if (m === "copy") { try { navigator.clipboard.writeText(out.value); msg.textContent = "Copié."; } catch (e) {} return; }
        if (m === "show") { var v = document.createElement("div"); v.style.cssText = "position:fixed;inset:0;z-index:2147483400;background:#fff;color:#14171C;padding:40px 6vw;overflow:auto;font:700 clamp(22px,3.4vw,40px)/1.5 system-ui,sans-serif;white-space:pre-wrap";
          v.textContent = out.value; var x = document.createElement("button"); x.textContent = "✕ Fermer"; x.style.cssText = "position:fixed;top:14px;right:14px;height:44px;border-radius:12px;border:2px solid #ccc;background:#fff;font:800 16px system-ui"; x.onclick = function () { v.remove(); }; v.appendChild(x); document.body.appendChild(v); return; }
        if (!src.value.trim()) { msg.textContent = "Écris d'abord la consigne."; return; }
        if (!window.EPSD || !EPSD.reformuler) { msg.textContent = "Indisponible."; return; }
        b.disabled = true; msg.textContent = "Claude adapte la consigne…";
        EPSD.reformuler(src.value, { mode: m, lang: root.querySelector("#epst-lang").value, act: C.nom }).then(function (t) { out.value = t; out.style.display = ""; ok.style.display = "flex"; msg.textContent = "✓ Proposition : relis-la et corrige-la si besoin."; })
          .catch(function (e) { msg.textContent = "⚠ " + (e && e.message || e); }).then(function () { b.disabled = false; });
      }; });
    }
    /* 📖 Fiche d'utilisation (eps-guides.js) */
    function guide(host) {
      var show = function () {
        var G = window.EPS_GUIDES || {}, A = G[C.app] || { nom: C.nom, items: [] }, sec = function (t, L) { return "<h3 style=\"margin:18px 0 8px;font-size:18px\">" + t + "</h3>" + L.map(function (x) { return '<div style="background:#fff;border:1px solid #E6E1D6;border-radius:12px;padding:10px 14px;margin:0 0 8px"><b>' + esc(x[0]) + '</b><div style="margin-top:3px;line-height:1.45">' + esc(x[1]) + "</div></div>"; }).join(""); };
        var gh = '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="flex:1;margin:0">📖 Fiche d\'utilisation · ' + esc(A.nom) + '</h2>' + (host ? "" : '<button type="button" class="epst-b" id="epst-gb">← Retour</button>') + '<button type="button" class="epst-b" id="epst-gp">🖨 Imprimer</button></div>' +
          sec("Dans " + esc(A.nom), A.items || []) + sec("Commun à toutes les applis", G.commun || []);
        var p = host ? (host.innerHTML = gh, host) : panel(gh);
        mark("reg"); var gb = p.querySelector("#epst-gb"); if (gb) gb.onclick = function () { go("reg"); }; p.querySelector("#epst-gp").onclick = function () { window.print(); };
      };
      if (window.EPS_GUIDES) show(); else { var sc = document.createElement("script"); sc.src = BASE + "eps-guides.js"; sc.onload = show; document.head.appendChild(sc); }
    }
    function regPar(q) { if (REGC && REGC.root.isConnected) REGC.sel("par", q); else params(q); }
    /* lien direct depuis la recherche commune : <appli>/?ouvrir=param&q=<mot> ouvre ⚙ Réglages → 🎛 Paramètres sur ce mot */
    (function () { var pm = location.search.match(/[?&]ouvrir=param(?:&q=([^&]*))?/); if (!pm) return; (function w(n) { var t = false; try { t = !!(C.isTeacher && C.isTeacher()); } catch (e) {}
      if (t && window.EPSP && EPSP.defs.length && document.body && window.EPSR && EPSR.view) { var q = ""; try { q = pm[1] ? decodeURIComponent(pm[1]) : ""; } catch (e) {} try { history.replaceState(null, "", location.pathname); } catch (e) {} try { go("reg"); regPar(q); } catch (e) { console.warn(e); }
        /* des réglages sont déclarés un peu après l'ouverture (eps-lecons.js chargé ensuite) : on rafraîchit tant que la recherche n'a pas été modifiée */
        var n0 = EPSP.defs.length, k0 = 0, iv = setInterval(function () { k0++; var e0 = document.querySelector("[data-pq]"); if (k0 > 28 || !e0 || e0.value !== q) { clearInterval(iv); return; } if (EPSP.defs.length !== n0) { n0 = EPSP.defs.length; try { regPar(q); } catch (e) {} } }, 250); return; } if (n < 80) setTimeout(function () { w(n + 1); }, 250); })(0); })();
    /* lien direct depuis le carnet de notes (29/11/2026, demande de l'enseignant : « double-clic sur une évaluation = être envoyé dessus ») :
       <appli>/?ouvrir=eval&ev=fin|jour|mod&cls=<classe>[&day=aaaa-mm-jj] ouvre 📋 Évaluer sur cette évaluation, pour cette classe
       (Leçons du jour : la date dépliée et amenée à l'écran ; 🧪 modalités : la fenêtre des modalités de la classe). */
    (function () { var qs = location.search; if (!/[?&]ouvrir=eval\b/.test(qs)) return; var g = function (k) { var m = qs.match(new RegExp("[?&]" + k + "=([^&]*)")); try { return m ? decodeURIComponent(m[1]) : ""; } catch (e) { return ""; } };
      var ev = g("ev"), cls = g("cls"), day = g("day");
      (function w(n) { var t = false; try { t = !!(C.isTeacher && C.isTeacher()); } catch (e) {}
        var pret = t && document.body && (ev !== "jour" && ev !== "mod" || (window.EPSLC && EPSLC.evalJour));
        if (!pret) { if (n < 100) setTimeout(function () { w(n + 1); }, 250); return; }
        try { history.replaceState(null, "", location.pathname + (/[?&]console=1/.test(qs) ? "?console=1" : "")); } catch (e) {}
        setTimeout(function () {
          if (ev === "mod" && window.EPSLC && EPSLC.modalites) { try { if (EVON) evGo("fin"); EPSLC.modalites({ cls: cls }); } catch (e) { console.warn(e); } return; }
          if (!EVON) { try { go("eval"); } catch (e) {} return; }
          /* la classe de l'évaluation, le temps d'ouvrir l'onglet (les applis lisent epsCurrentClass) */
          try { if (cls && window.epsSelectClass && ((window.epsCurrentClass && window.epsCurrentClass()) || {}).nom !== cls) window.epsSelectClass(cls); } catch (e) {} var o0 = window.epsCurrentClass; if (cls) window.epsCurrentClass = function () { var r = null; try { r = o0 && o0(); } catch (e) {} return { nom: cls, eleves: r && r.nom === cls ? r.eleves : [] }; };
          M.evDay = ev === "jour" ? day : ""; try { undock(true); /* 26/12/2026 : l'écran Leçon, ouvert d'office au lancement, restait par-dessus l'évaluation demandée */ evGo(ev === "jour" || ev === "bil" ? ev : "fin"); } catch (e) { console.warn(e); } finally { if (cls) window.epsCurrentClass = o0; M.evDay = ""; } }, 400); })(0); })();
    M.go = go; M.closePanel = closePanel; M.tick = tick; M.mark = mark; M.evGo = function (k) { if (EVON) { undock(true); evGo(k === "jour" || k === "bil" ? k : "fin"); } };
    if (document.body) tick(); else document.addEventListener("DOMContentLoaded", tick);
    setInterval(tick, 700); setInterval(function () { try { if (M.oneBar) M.oneBar(); } catch (e) {} }, 150);
    /* 🎬 module des leçons arrivé (eps-lecons.js) : barre d'actions de l'onglet ouvert complétée aussitôt, pas 0,7 s plus tard (29/11/2026, superpositions au lancement) */
    addEventListener("epslc-ready", function () { try { if (M.cur) mark(M.cur); if (M.cur === "seq" && !M.sh) seqHome(); } catch (e) {} });
    /* ▬ Barre unique (07/12/2026, demande de l'enseignant, maquettes validées : « je n'aime pas les barres superposées ») : dans l'espace
       enseignant, sur tablette en paysage et ordinateur (≥ 1000 px), UNE barre sombre (.eps-1b) : nom de l'appli · onglets en blocs
       (la nav .epst-nav y est rangée) · « Appeler · Message » (replié : ouvre le message à tous / à un terrain) · classe · présents / total
       (touche = appel du jour) · heure à la seconde · Accueil · ⋯ (la barre d'origine de l'appli, avec tous ses boutons, s'ouvre en dessous).
       La barre d'origine n'est que masquée (ses boutons gardent leurs gestionnaires ; « Classe » et « Accueil » de la barre unique les touchent).
       Réglage `barre_unique` (1 / 0, section Affichage) ; 0 = ancienne présentation. */
    (function oneBar() {
      var BCSS = ".eps-1b{position:sticky;top:0;z-index:70;display:flex;align-items:stretch;height:52px;background:#1F2329;color:#fff;font-family:Inter,system-ui,sans-serif;box-shadow:inset 0 -3px 0 var(--epst,#666)}" +
        ".eps-1b .eps-1t{display:flex;align-items:center;gap:10px;padding:0 14px 0 12px;font:700 15.5px Inter,system-ui,sans-serif;white-space:nowrap;border-right:1px solid rgba(255,255,255,.1);flex:none}.eps-1b .eps-1t i{width:6px;height:22px;background:var(--epst,#666)}" +
        ".eps-1b .epst-nav.in-bar{position:static!important;top:auto!important;display:flex!important;flex:1 1 auto;min-width:0;background:transparent!important;box-shadow:none!important;padding:0!important;gap:0!important;margin:0;overflow-x:auto;overflow-y:hidden;flex-wrap:nowrap!important}" +
        ".eps-1b .epst-nav.in-bar>button{border-radius:0!important;padding:0 10px!important;height:auto!important;margin:0!important;font:600 14px Inter,system-ui,sans-serif!important;color:#B9BEC7!important;background:transparent!important;border:0!important;border-right:1px solid rgba(255,255,255,.08)!important;display:flex;align-items:center;white-space:nowrap;flex:none}" +
        ".eps-1b .epst-nav.in-bar>button span{display:none}.eps-1b .epst-nav.in-bar>button.on{background:#EDEEF0!important;color:#14171C!important}" +
        "@media(min-width:1000px) and (max-width:1199px){.eps-1b .eps-1t{padding:0 12px!important}.eps-1b .epst-nav.in-bar button[data-t]{padding:0 8px!important;font-size:13.5px!important;white-space:nowrap}.eps-1b .eps-1m{padding:0 8px!important;font-size:13.5px!important}.eps-1b .eps-1p{min-width:0!important;max-width:118px;padding:0 8px!important;overflow:hidden;white-space:nowrap;font-size:13px!important}.eps-1b .eps-1p [data-1c]{max-width:58px;overflow:hidden;text-overflow:clip;display:inline-block;vertical-align:bottom}.eps-1b .eps-1h{font-size:13px!important;padding:0 8px!important}.eps-1r .eps-1v{font-size:0!important;padding:0 10px!important}.eps-1r .eps-1v::before{content:\"👁\";font:700 17px Inter,system-ui,sans-serif}.eps-1b .eps-1m{font-size:0!important}.eps-1b .eps-1m::before{content:\"Message\";font:700 13.5px Inter,system-ui,sans-serif}}" + /* 07/12/2026 : tablette paysage — 🔄 ne recouvre plus Bilan */
        "@media(max-width:999px){.eps-1b{height:48px}.eps-1b .eps-1t{padding:0 10px!important;font-size:15px!important}.eps-1b .epst-nav.in-bar{overflow-x:auto!important;flex-wrap:nowrap!important;scrollbar-width:none}.eps-1b .epst-nav.in-bar::-webkit-scrollbar{display:none}.eps-1b .epst-nav.in-bar button[data-t]{padding:0 9px!important;font-size:13.5px!important;white-space:nowrap}.eps-1b .epst-nav.in-bar button[data-t] svg,.eps-1b .epst-nav.in-bar button[data-t] .ico{display:none!important}.eps-1b .eps-1m{font-size:0!important;min-width:48px!important;padding:0 10px!important}.eps-1b .eps-1m::before{content:\"📣\";font-size:16px}.eps-1b .eps-1p{min-width:0!important;max-width:86px;padding:0 6px!important;overflow:hidden;font-size:12.5px!important;white-space:nowrap}.eps-1b .eps-1p [data-1c]{max-width:40px;overflow:hidden;text-overflow:clip;display:inline-block;vertical-align:bottom}.eps-1b .eps-1p b{margin-left:3px!important}.eps-1b .eps-1p [data-1c]:only-child{max-width:74px;text-overflow:ellipsis}.eps-1b .eps-1m{min-width:44px!important;padding:0 8px!important}.eps-1b .eps-1m i{display:none}.eps-1r>[data-1home]{padding:0 6px!important}.eps-1r>.eps-1x{padding:0 8px!important}.eps-1b .eps-1h{display:none!important}.eps-1r .eps-1v{font-size:0!important;padding:0 9px!important}.eps-1r .eps-1v i{display:none!important}.eps-1r .eps-1v::before{content:\"👁\";font:700 17px Inter,system-ui,sans-serif}.eps-1b .eps-1t{padding:0 8px!important;max-width:106px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:block!important;line-height:48px}.eps-1b .eps-1t i{display:none}.eps-1b .epst-nav.in-bar button[data-t]{padding:0 7px!important}.eps-1b .epst-nav.in-bar>#eps-upd{min-width:40px!important;padding:0 6px!important}}" + /* 07/12/2026 : tablette en portrait — l'heure et « Vue élève » passent dans ⋯ pour que les six onglets tiennent */
        /* 07/12/2026 (captures de l'enseignant) : sa tablette en portrait fait 686 px → barre unique dès 600 px (avant : 700) ; sous 760 px, icône de l'activité seule */
        "@media(max-width:759px){.eps-1b .eps-1t{width:40px!important;max-width:40px!important;padding:0 6px!important;font-size:0!important;display:flex!important;align-items:center}.eps-1b .eps-1t i{display:block!important}.eps-1b .epst-nav.in-bar button[data-t]{flex:1 1 auto!important;justify-content:center}}@media(max-width:999px){html.eps-1bar.eps-refonte .epst-tb>button,html.eps-1bar.eps-refonte .epst-tb>button.seg{flex:1 1 auto!important;justify-content:center!important;padding:0 10px!important;margin-left:0!important}}@media(min-width:600px) and (max-width:759px){html.eps-1bar.eps-refonte .epst-tb>button>i,html.eps-1bar.eps-refonte .epst-tb>button>svg{display:none!important}}" +
        /* 07/12/2026 (refonte) : barre des sous-onglets (Élèves · Groupes, Préparer la leçon · Séquence…) en segments carrés compacts, icône à gauche, choisi en sombre */
        "html.eps-1bar.eps-refonte .epst-tb{border-radius:0!important;border:1px solid #D3D6DB!important;box-shadow:none!important;background:#fff!important}html.eps-1bar.eps-refonte .epst-tb>button{flex:0 1 auto!important;flex-direction:row!important;gap:8px!important;min-height:46px!important;min-width:0!important;max-width:none!important;padding:0 16px!important;font:600 14px system-ui,sans-serif!important;border-right:1px solid #E3E5E8!important;border-radius:0!important}" +
        "html.eps-1bar.eps-refonte .epst-tb>button i,html.eps-1bar.eps-refonte .epst-tb>button svg{font-size:16px!important;width:17px!important;height:17px!important}html.eps-1bar.eps-refonte .epst-tb>button.seg{background:#fff!important;color:#14171C!important;min-width:0!important;padding:0 16px!important}html.eps-1bar.eps-refonte .epst-tb>button.seg.on{background:#232830!important;color:#fff!important}html.eps-1bar.eps-refonte .epst-tb>button.seg+button:not(.seg){border-left:1px solid #D3D6DB!important;margin-left:auto}html.eps-1bar.eps-refonte .epst-tb>button:hover::after{display:none!important}html.eps-1bar.eps-refonte .epst-tb>button:not(.seg){color:#14171C!important;background:#fff!important}html.eps-1bar.eps-refonte .epst-tb>button.cur:not(.seg){background:#EEF0F2!important}" +
        "html.eps-refonte .epst-grid{gap:0!important;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))!important;border-top:1px solid #D3D6DB;border-left:1px solid #D3D6DB}html.eps-refonte .epst-card{border-radius:0!important;border:0!important;border-right:1px solid #D3D6DB!important;border-bottom:1px solid #D3D6DB!important;border-left:4px solid var(--epst,#666)!important;min-height:60px!important;padding:10px 12px!important}html.eps-refonte .epst-card i{font-size:20px!important}html.eps-refonte .epst-card b{font-size:15px!important}" +
        "html.eps-refonte .epst-rh{font:700 13px system-ui!important;letter-spacing:.06em;text-transform:uppercase;color:#5A6270;margin:4px 0 8px!important}html.eps-refonte .epst-adapt{border-radius:0!important;border-color:#D3D6DB!important}html.eps-refonte .epst-adapt textarea,html.eps-refonte .epst-adapt select,html.eps-refonte .epst-adapt .epst-b{border-radius:0!important}" +
        "html.eps-1bar.eps-refonte .epst-nav button[data-1menu]{display:none!important}.eps-1b .epst-nav.in-bar>[data-1bil]{order:0!important}" +
        ".eps-1r .eps-1v{color:#fff;font:700 14px Inter,system-ui,sans-serif;padding:0 12px;white-space:nowrap}.eps-1r .eps-1v i{display:inline-block;margin-left:6px;border:5px solid transparent;border-top-color:#fff;vertical-align:-3px}html.epst-vue-on .eps-1r .eps-1v{background:#F8B567;color:#14171C}html.epst-vue-on .eps-1r .eps-1v i{border-top-color:#14171C}" +
        ".eps-1b .epst-nav.in-bar>:not([data-t]){order:99}.eps-1b .epst-nav.in-bar>#eps-upd{margin-left:auto!important}" +
        ".eps-1b .epst-nav.in-bar>#eps-upd,.eps-1b .epst-nav.in-bar>#eps-callb,.eps-1b .epst-nav.in-bar>#eob-btn,.eps-1b .epst-nav.in-bar>#eps-finib{align-self:center;height:36px!important;margin:0 4px!important;border-radius:3px!important}" +
        ".eps-1r{display:flex;align-items:stretch;flex:none}.eps-1r>*{display:flex;align-items:center;padding:0 12px;border:0;border-left:1px solid rgba(255,255,255,.1);font:600 13.5px Inter,system-ui,sans-serif;color:#D5D8DE;white-space:nowrap;background:none;cursor:pointer;border-radius:0}" +
        "html[data-ens-tab]:not([data-ens-tab=suivi]) .eps-1b [data-1msg]{display:none!important}" +
        ".eps-1r .eps-1m{background:#6B3FA0;color:#fff;border-left:0;gap:8px}.eps-1r .eps-1m i{border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #fff}" +
        ".eps-1r .eps-1p{min-width:150px;justify-content:center}.eps-1r .eps-1p b{color:#fff;margin-left:5px}.eps-1r .eps-1h{color:#fff;font-variant-numeric:tabular-nums;cursor:default}.eps-1r .eps-1f{color:#F8B567;cursor:default}.eps-1r .eps-1f.fin{background:#C92A2A;color:#fff;cursor:pointer;font-weight:800}.eps-1r .eps-1x{font-size:20px;padding:0 14px}" +
        "html.eps-1bar [data-eps-1hid]{display:none!important}" +
        /* toute la largeur de l'écran (07/12/2026 : « ce n'est même pas à l'échelle de l'écran ») */
        "html.eps-1bar .epst-acts,html.eps-1bar .epst-panel,html.eps-1bar .lc-inl .lc-in,html.eps-1bar main#m,html.eps-1bar main#vue,html.eps-1bar main#view,html.eps-1bar .wrap,html.eps-1bar body>main,html.eps-1bar #app>main,html.eps-1bar body>.app{max-width:min(1440px,100%)!important}" +
        "html.eps-1bar .eps-1b #eps-upd,html.eps-1bar .eps-1b #eps-navend>#eps-upd.eps-upd-ok,html.eps-1bar .eps-1b #eps-navend>#eps-upd.eps-upd-old,html.eps-1bar .eps-1b #eps-navend>#eps-upd.eps-upd-pend,html.eps-1bar .eps-1b #eps-upd.eps-upd-ok,html.eps-1bar .eps-1b #eps-upd.eps-upd-old,html.eps-1bar .eps-1b #eps-upd.eps-upd-pend{background:transparent!important;border:0!important;border-left:1px solid rgba(255,255,255,.1)!important;border-radius:0!important;height:52px!important;margin:0!important;color:#8CC250!important;align-self:stretch!important}.eps-1b #eps-upd.eps-upd-old{color:#FF8A80!important}.eps-1b #eps-upd.eps-upd-pend{color:#F8B567!important}" +
        "html.eps-1bar.eps-1more [data-eps-1hid]{display:flex!important;position:fixed!important;top:52px!important;left:0;right:0;z-index:2147483000;box-shadow:0 8px 24px rgba(0,0,0,.35)!important;transform:none!important}" +
        "html.eps-1bar #eps-sigb{display:none!important}html.eps-1bar .epst-vm{display:none!important}html.eps-1bar .eps-1b #eps-navend>#eps-backb,html.eps-1bar .eps-1b #eps-navend>#eps-quitb,html.eps-1bar .eps-1b #eps-navend>#eps-home,html.eps-1bar .eps-1b .eps-navb{display:none!important}.eps-1b #eps-upd{height:36px!important;min-width:40px!important;margin:0 6px!important;border-radius:3px!important}.eps-1b #eps-navend{display:flex;align-items:center;flex:none}" +
        /* 07/12/2026 (remarque de l'enseignant) : 🔄 dans la barre unique = une case comme les autres (fond de la barre, toute la hauteur, icône centrée) */
        "html.eps-1bar .eps-1b #eps-navend{background:transparent!important;align-self:stretch!important;padding:0!important;margin:0 0 0 auto!important;border:0!important}html.eps-1bar .eps-1b #eps-navend>#eps-upd.epsb,html.eps-1bar .eps-1b #eps-navend>#eps-upd{display:flex!important;align-items:center!important;justify-content:center!important;height:52px!important;min-height:52px!important;width:56px!important;min-width:56px!important;margin:0!important;padding:0!important;border:0!important;border-left:1px solid rgba(255,255,255,.12)!important;border-radius:0!important;background:transparent!important;box-shadow:none!important}html.eps-1bar .eps-1b #eps-navend>#eps-upd svg{width:22px;height:22px}" +
        ".eps-1px{display:none}html.eps-1bar.eps-1more .eps-1px{display:flex;gap:6px;align-items:center;margin-left:auto}.eps-1px button{min-height:40px;padding:0 14px;border:1px solid #C4C8CF;background:#fff;color:#14171C;font:700 14px Inter,system-ui,sans-serif;border-radius:3px}";
      /* 📱 téléphone (08/12/2026) : la même barre, sur deux lignes (outils, puis les six onglets de la même largeur) */
      BCSS += "@media(max-width:999px){.eps-1b .epst-nav.in-bar>[data-1bil]{font-size:13.5px!important;padding:0 7px!important}}@media(max-width:759px){.eps-1b{height:auto;flex-wrap:wrap}.eps-1b .eps-1t{height:46px;flex:1 1 auto!important;width:auto!important;max-width:none!important;font-size:16px!important;border-right:0}.eps-1b .eps-1r{height:46px}.eps-1b .eps-1r .eps-1p{max-width:104px}.eps-1b .eps-1r .eps-1p [data-1c]{max-width:58px}.eps-1b .epst-nav.in-bar{order:3;flex:0 0 100%!important;height:44px;border-top:1px solid rgba(255,255,255,.12)!important;overflow:hidden!important}.eps-1b .epst-nav.in-bar>button[data-t],.eps-1b .epst-nav.in-bar>[data-1bil]{flex:1 1 auto!important;justify-content:center;padding:0 2px!important;font-size:13px!important;letter-spacing:-.01em}.eps-1b #eps-navend{display:none!important}}" +
        "@media(max-width:759px){.eps-1b #eps-navend{display:none!important}}" +
        /* 14/12/2026 (remarque de l'enseignant : « la barre est très chargée, comme en CCF en mode enseignant, notamment en mode portrait ») :
           tablette en portrait (686 px chez lui) = même barre que le téléphone, sur deux lignes : outils en haut, onglets de même largeur dessous
           (avant : sous 640 px seulement ; à 686 px, « Bilan » passait sous 📣). Téléphone avec 7 onglets ou plus (CCF) : deux lignes de 4 cases. */
        "@media(max-width:479px){.eps-1b .epst-nav.in-bar.eps-n7{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));height:auto!important}.eps-1b .epst-nav.in-bar.eps-n7>button{height:40px!important;border-bottom:1px solid rgba(255,255,255,.08)!important}}" + /* 🔄 est dans ⋯ : les onglets gardent la place */
        /* sous-onglets alignés : une seule ligne sur tablette, trois colonnes égales sur téléphone */
        "@media(min-width:600px) and (max-width:999px){html.eps-1bar.eps-refonte .epst-tb{display:flex!important;flex-wrap:nowrap!important}html.eps-1bar.eps-refonte .epst-tb:has(>button:nth-of-type(8)){display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))}html.eps-1bar.eps-refonte .epst-tb>button,html.eps-1bar.eps-refonte .epst-tb>button.seg{white-space:normal!important;padding:0 6px!important;font-size:13.5px!important;line-height:1.15!important;text-align:center!important}html.eps-1bar.eps-refonte .epst-tb>:not(button){display:none!important}}" +
        "@media(max-width:599px){html.eps-1bar.eps-refonte .epst-tb{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))}html.eps-1bar.eps-refonte .epst-tb>button,html.eps-1bar.eps-refonte .epst-tb>button.seg{width:auto!important;white-space:normal!important;padding:0 4px!important;font-size:13.5px!important;line-height:1.15!important;text-align:center!important;border-bottom:1px solid #E3E5E8!important}html.eps-1bar.eps-refonte .epst-tb>button>i,html.eps-1bar.eps-refonte .epst-tb>button>svg,html.eps-1bar.eps-refonte .epst-tb>:not(button){display:none!important}}";
      var st = document.createElement("style"); st.id = "eps-1bar-css"; st.textContent = BCSS; (document.head || document.documentElement).appendChild(st);
      /* 14/12/2026 : nombre d'onglets visibles (les onglets cachés comptent pas) → .eps-n7 = 7 onglets ou plus : deux lignes de 4 sur téléphone */
      (function navN() { function f() { var n = document.querySelector(".eps-1b .epst-nav.in-bar"); if (!n) return; var k = [].filter.call(n.children, function (b) { return b.tagName === "BUTTON" && (b.dataset.t || b.hasAttribute("data-1bil")) && getComputedStyle(b).display !== "none"; }).length; if (n.classList.contains("eps-n7") !== (k >= 7)) n.classList.toggle("eps-n7", k >= 7); }
        setInterval(f, 1200); setTimeout(f, 300); addEventListener("resize", f); })();
      /* ↔ Une seule colonne (07/12/2026, remarque de l'enseignant : « rien n'est centré » sur ordinateur et téléphone) : la barre, les sous-onglets
         et le contenu de TOUS les onglets ont les mêmes bords gauche et droit (une seule marge `--eps-gut`, une seule largeur `--eps-col`).
         Avant : barre 1920 ou 1440, sous-onglets 1404, contenu 1884, 1412, 1100, 1000 ou 880 px selon l'onglet. Réglage `largeur_page`
         (0 = toute la largeur de l'écran ; sinon largeur maximale en px). Ne jamais redonner un max-width propre à un écran de l'espace enseignant. */
      (function oneCol() {
        var S = "html.epst-on ", OUT = [".epst-acts", ".epst-panel", "main#m", "main#vue", "main#view", ".wrap", "body>main", "#app>main", ".app>main", "body>section#home"],
          IN = [".lc-ov.epst-dock .lc-body .lc-in", ".lc-inl .lc-body .lc-in", ".lc-inl .lc-top", ".epse-in", ".epst-panel .epst-panel", "main .epst-panel", ".wrap .epst-panel", ".epst-panel .wrap", "main .wrap"];
        var CCSS = "html.epst-on{--eps-col:100%;--eps-coli:100%;--eps-gut:18px}@media(max-width:699px){html.epst-on{--eps-gut:10px}}" +
          OUT.map(function (x) { return S + x; }).join(",") + "{max-width:min(var(--eps-col),100%)!important;margin-left:auto!important;margin-right:auto!important;padding-left:var(--eps-gut)!important;padding-right:var(--eps-gut)!important;box-sizing:border-box!important}" +
          S + "body>.app{max-width:none!important}" +
          S + ".lc-ov.epst-dock .lc-body," + S + ".lc-inl .lc-body{padding-left:var(--eps-gut)!important;padding-right:var(--eps-gut)!important}" +
          IN.map(function (x) { return S + x; }).join(",") + "{max-width:min(var(--eps-coli),100%)!important;margin-left:auto!important;margin-right:auto!important;padding-left:0!important;padding-right:0!important}" +
          S + ".eps-1b{padding-left:max(0px,calc((100% - var(--eps-col))/2))!important;padding-right:max(0px,calc((100% - var(--eps-col))/2))!important;box-sizing:border-box!important}";
        var sc = document.createElement("style"); sc.id = "eps-col-css"; sc.textContent = CCSS; (document.head || document.documentElement).appendChild(sc);
        function col() { var n = 0; try { n = window.EPSP ? +EPSP.p({ id: "largeur_page", sec: "Affichage", label: "↔ Largeur des pages sur grand écran (0 = toute la largeur ; sinon largeur maximale en px, par exemple 1440)", type: "number", def: 0 }) : 0; } catch (e) {} n = n >= 700 ? Math.round(n) : 0;
          var h = document.documentElement.style; h.setProperty("--eps-col", n ? n + "px" : "100%"); h.setProperty("--eps-coli", n ? (n - 36) + "px" : "100%"); }
        col(); setTimeout(col, 1500); window.addEventListener("eps-params", col);
      })();
      function on() { try { return !window.EPSP || +EPSP.p({ id: "barre_unique", sec: "Affichage", label: "▬ Barre unique : les onglets dans une seule barre (1 = oui, 0 = non)", type: "number", def: 1 }) !== 0; } catch (e) { return true; } }
      function cnt() { try { var c = typeof window.epsCurrentClass === "function" && window.epsCurrentClass(); if (!c || !c.nom) return null; var E = Array.isArray(c.eleves) ? c.eleves : [];
          if (!E.length && window.EPSL && EPSL.items) { var o = EPSL.items().filter(function (x) { return x && x.nom === c.nom; })[0]; E = (o && o.el) || []; }
          var n = E.length, a = E.filter(function (e) { try { return window.epsAbsJour && epsAbsJour(e, c.nom); } catch (x) { return false; } }).length; return { nom: c.nom, p: n - a, n: n }; } catch (e) { return null; } }
      function esc0(t) { return String(t || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
      var BAR = null, ON = false, HID = null;
      function clk(sel) { var b = document.querySelector(sel); if (b) try { b.click(); } catch (e) {} }
      function moreList() { var L = [], seen = [], q = function (s) { return document.querySelector(s); }, off = function (b) { if (b.style.display === "none") return true; for (var e = b.parentElement; e && e !== HID; e = e.parentElement) if (getComputedStyle(e).display === "none") return true; return false; },
          add = function (b, t, on) { if (!b || seen.indexOf(b) >= 0) return; seen.push(b); L.push({ t: t, on: on, go: function () { b.click(); } }); };
        var SKIP = "#eor-tb,#epsd-pill,#eps-clsb,#eps-more,#eps-sigb,#eps-home,#eps-quitb,#eps-backb,#eps-upd,#eps-callb,#eps-finib,#eps-ovw,.eps-navb,.eps-1px *,[data-eps-ownclass],[data-eps-ownclass] *,[data-eps-ownquit],.epst-nav *";
        add(q("#eps-find"), "🔍 Rechercher un élève, une leçon");
        if (H.getAttribute("data-ens-tab") && H.getAttribute("data-ens-tab") !== "suivi" && BAR && BAR.querySelector("[data-1msg]")) L.push({ t: "📣 Message aux élèves", go: function () { BAR.querySelector("[data-1msg]").click(); } });
        /* 🥇 et 🩹 ne se créaient qu'une fois l'ancien bandeau affiché (d'où les boutons qui arrivaient après coup) : appelés directement */
        if (window.EPSD && EPSD.inaptes) { var cl = cnt(), nb = 0; try { nb = cl ? EPSD.dispenses(cl.nom).length : 0; } catch (e) {} L.push({ t: "🩹 Élèves inaptes" + (nb ? " (" + nb + ")" : ""), go: function () { EPSD.inaptes(); } }); }
        try { if (window.EPSOR && EPSOR.dispo() && !H.classList.contains("eps-ess")) L.push({ t: "🥇 Partenaire en or", on: !!EPSOR.active(), go: function () { EPSOR.open(); } }); } catch (e) {}
        if (HID) { var NM = { "🔆": "Affichage", "📖": "Culture et lexique", "🥇": "Partenaire en or", "❤": "Fréquence cardiaque", "📋": "Planche tactique" };
          [].forEach.call(HID.querySelectorAll("button,a[href]"), function (b) { if (b.matches(SKIP) || off(b) || (getComputedStyle(b).display === "none" && !b.matches(".eps-mh"))) return; var t = (b.textContent || "").trim().replace(/\s+/g, " "), ic = (t.match(/^[^\wÀ-ÿ(]+/) || [""])[0].trim(), tx = t.slice((t.match(/^[^\wÀ-ÿ(]+/) || [""])[0].length).trim(), lab = (b.getAttribute("aria-label") || b.title || "").split(" (")[0].split(" : ")[0];
            if (b.matches(".eps-dispb")) { ic = "🔆"; lab = "Affichage"; tx = ""; } if (/🩹/.test(ic)) return;
            var n = /[A-Za-zÀ-ÿ]/.test(tx) ? tx : lab || NM[ic.replace(/\uFE0F/g, "")] || ""; if (!n) return; add(b, (ic ? ic + " " : "") + n, b.classList.contains("on")); }); }
        [].forEach.call(nav.querySelectorAll("button[data-1menu]"), function (t) { if (t.dataset.t === "vue") return; L.push({ t: (t.dataset.t === "reg" ? "⚙ " : "📜 ") + t.textContent.replace(/^\W+/, ""), go: function () { go(t.dataset.t); } }); });
        add(q("#eps-upd"), "🔄 Mettre à jour"); var bk = q("#eps-backb"); if (bk && bk.style.display !== "none") add(bk, "← Retour"); add(q("#eps-quitb"), "🔓 Quitter le mode enseignant"); return L; }
      function build() { BAR = document.createElement("div"); BAR.className = "eps-1b"; BAR.style.setProperty("--epst", C.color);
        BAR.innerHTML = '<div class="eps-1t"><i></i>' + esc0(C.nom || document.title) + '</div><div class="eps-1r"><button type="button" class="eps-1m" data-1msg>Appeler · Message<i></i></button><button type="button" class="eps-1p" data-1p title="Appel du jour"></button><span class="eps-1f" data-1f style="display:none"></span><span class="eps-1h" data-1h></span><button type="button" class="eps-1v" data-1vue title="Vue élève">Vue élève<i></i></button><button type="button" data-1home title="Accueil" aria-label="Accueil"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-6h4v6"/></svg></button><button type="button" class="eps-1x" data-1more title="Tous les boutons de l\'appli" aria-label="Plus">⋯</button></div>';
        BAR.querySelector("[data-1msg]").onclick = function () { try { if (window.EPSD && EPSD.signal) EPSD.signal(); } catch (e) {} };
        /* 07/12/2026 (remarques de l'enseignant : « la touche accueil n'est pas disponible », « je n'ai plus la vue élève ») :
           ⌂ ouvre un petit menu (Accueil EPS · toutes les applis, ou début de l'appli) ; « Vue élève ▾ » : Avec la leçon · Mode libre · Quitter */
        var pop1 = function (btn, L) { var o = document.getElementById("eps-1pop"); if (o) { o.remove(); if (o._b === btn) return; } o = document.createElement("div"); o.id = "eps-1pop"; o._b = btn;
          var r = btn.getBoundingClientRect(); o.style.cssText = "position:fixed;z-index:2147483640;top:" + Math.round(r.bottom) + "px;right:" + Math.max(0, Math.round(innerWidth - r.right)) + "px;min-width:min(280px,100vw);max-height:calc(100vh - " + Math.round(r.bottom + 8) + "px);overflow:auto;background:#fff;border:1px solid #14171C;box-shadow:0 10px 30px rgba(0,0,0,.25);font:700 16px system-ui,sans-serif";
          o.innerHTML = L.map(function (x, i) { return '<button type="button" data-i="' + i + '" style="display:block;width:100%;text-align:left;min-height:52px;padding:0 16px;border:0;border-top:' + (i ? "1px solid #E3E5E8" : "0") + ";border-radius:0;background:" + (x.on ? "#EEF0F3" : "#fff") + ';color:#14171C;font:700 16px system-ui;cursor:pointer">' + esc0(x.t) + "</button>"; }).join("");
          o.addEventListener("click", function (e) { var b = e.target.closest("[data-i]"); if (!b) return; o.remove(); try { L[+b.dataset.i].go(); } catch (er) { console.warn(er); } });
          setTimeout(function () { document.addEventListener("click", function cl(e) { if (!o.contains(e.target) && e.target !== btn) { o.remove(); document.removeEventListener("click", cl, true); } }, true); }, 0); document.body.appendChild(o); };
        var hubUrl = function () { var p = location.pathname, i = p.indexOf("/eps-autonomie-numerique/"); return i >= 0 ? p.slice(0, i + 25) : "/"; };
        BAR.querySelector("[data-1home]").onclick = function () { var b = this; pop1(b, [
          { t: "🏠 Accueil EPS (toutes les applis)", go: function () { location.href = hubUrl(); } },
          { t: "📅 " + (C.nom || "Appli") + " : retour à Leçon", go: function () { closeVue(); try { if (window.EPSLC && EPSLC.close) EPSLC.close(); } catch (e) {} go("seq"); try { scrollTo(0, 0); } catch (e) {} } }]); };
        BAR.querySelector("[data-1vue]").onclick = function () { var b = this, on = H.classList.contains("epst-vue-on"), lib = vueLibre(), vm = vueMode(), set = function (v) { try { localStorage.setItem("eps.vue.libre", String(+v || 0)); } catch (x) {} var f = vue.querySelector("iframe"); if (on) f.src = vueSrc(); else f.removeAttribute("src"); go("vue"); };
          pop1(b, [{ t: "📅 Avec la leçon", on: on && vm === "0", go: function () { set(0); } }, { t: "🔓 Mode libre", on: on && lib, go: function () { set(1); } }, { t: "🧩 Outils à manipuler", on: on && vm === "2", go: function () { set(2); } }].concat(on ? [{ t: "✕ Quitter la vue élève", go: function () { closeVue(); go(M.prev || C.home || "seq"); } }] : [])); };
        /* 08/12/2026 (capture de l'enseignant en portrait : « pas pratique, lags ») : ⋯ dépliait l'ancien bandeau par-dessus la page (doublons, boutons qui se rangent
           après coup). C'est maintenant une liste, la même dans toutes les activités et toutes les tailles ; chaque ligne touche le vrai bouton. Un bouton propre à
           une appli (3 c 3, 📱…) s'ajoute tout seul : lui donner un aria-label. */
        BAR.querySelector("[data-1more]").onclick = function (e) { e.stopPropagation(); pop1(this, moreList()); };
        /* 09/12/2026 (iPhone : « une fois la classe choisie, je ne peux plus en changer », le nom était trop petit pour être touché) : tout le bouton ouvre le choix
           de la classe ; l'appel du jour est la première ligne de ce choix (window.epsAppelOpen) */
        window.epsAppelOpen = function (nom) { var b = document.createElement("button"); b.setAttribute("data-eps-lpanel", nom); b.style.display = "none"; document.body.appendChild(b); try { b.click(); } catch (e) {} setTimeout(function () { b.remove(); }, 50); };
        BAR.querySelector("[data-1p]").onclick = function () { clk("#eps-clsb"); };
        /* les éléments de la barre unique restent visibles (un module masquait le bouton de la classe) */
        try { new MutationObserver(function () { BAR.querySelectorAll(".eps-1r>[data-1p],.eps-1r>[data-1msg],.eps-1r>[data-1h]").forEach(function (x) { if (x.style.display === "none") x.style.display = ""; }); }).observe(BAR, { subtree: true, attributes: true, attributeFilter: ["style", "hidden"] }); } catch (e) {}
        document.addEventListener("click", function (e) { if (H.classList.contains("eps-1more") && HID && !HID.contains(e.target) && !(BAR && BAR.contains(e.target))) H.classList.remove("eps-1more"); }, true); }
      function sync() {
        var a = $(C.anchor), want = on() && innerWidth >= 320 && H.classList.contains("epst-on") && !!a && a !== document.body;
        if (want) { if (!BAR) build();
          if (!ON) { ON = true; H.classList.add("eps-1bar"); }
          if (HID !== a) { if (HID) HID.removeAttribute("data-eps-1hid"); HID = a; a.setAttribute("data-eps-1hid", ""); }
          if (!a.querySelector(".eps-1px")) { var px = document.createElement("span"); px.className = "eps-1px"; px.innerHTML = [].map.call(nav.querySelectorAll("button[data-1menu]"), function (t) { return t.dataset.t === "vue" ? '<button type="button" data-1vm="0">Vue élève · avec la leçon</button><button type="button" data-1vm="1">Vue élève · mode libre</button>' : '<button type="button" data-1tab="' + t.dataset.t + '">' + esc0(t.textContent.replace(/^\W+/, "")) + "</button>"; }).join("") + '<button type="button" data-1b>← Retour</button><button type="button" data-1q>Quitter le mode enseignant</button>'; px.querySelectorAll("[data-1tab]").forEach(function (x) { x.onclick = function () { H.classList.remove("eps-1more"); go(x.getAttribute("data-1tab")); }; }); px.querySelectorAll("[data-1vm]").forEach(function (x) { x.onclick = function () { H.classList.remove("eps-1more"); try { localStorage.setItem("eps.vue.libre", x.getAttribute("data-1vm")); } catch (e) {} var f = vue.querySelector("iframe"); if (H.classList.contains("epst-vue-on")) f.src = vueSrc(); else f.removeAttribute("src"); go("vue"); }; }); px.querySelector("[data-1b]").onclick = function () { H.classList.remove("eps-1more"); clk("#eps-backb"); }; px.querySelector("[data-1q]").onclick = function () { H.classList.remove("eps-1more"); clk("#eps-quitb"); }; a.appendChild(px); }
          if (!BAR.isConnected || BAR.nextElementSibling !== a) a.parentNode.insertBefore(BAR, a);
          if (nav.parentElement !== BAR) { nav.classList.add("in-bar"); BAR.insertBefore(nav, BAR.querySelector(".eps-1r")); }
          if (!acts.parentNode || acts.previousElementSibling !== a) a.insertAdjacentElement("afterend", acts);
          /* 07/12/2026 : une seule classe dans les listes → choisie d'emblée (plus de « Classe ▾ » vide à l'arrivée dans Cross-training, Acrosport…) */
          if (!sync._one && M.cur && window.EPST.cur === M) { if (cnt()) sync._one = 1; else try { var L1 = (window.EPSL && EPSL.items ? EPSL.items() : []).filter(function (x) { return x && x.nom && !x.del && !(x.demo && !(window.EPSD && EPSD.demo && EPSD.demo.on())); });
            if (L1.length === 1 && typeof window.epsSelectClass === "function") { sync._one = 1; window.epsSelectClass(L1[0].nom); sync._t = 0; } else if (L1.length > 1 || (sync._n1 = (sync._n1 || 0) + 1) > 8) sync._one = 1; } catch (e1) { sync._one = 1; } }
          var c = (Date.now() - (sync._t || 0) < 2500 && sync._t) ? sync._c : (sync._t = Date.now(), sync._c = cnt()), pb = BAR.querySelector("[data-1p]"), hv = c ? (c.n ? "<span data-1c>" + esc0(String(c.nom).length > 9 ? String(c.nom).slice(0, 8) + "…" : c.nom) + "</span><b>" + c.p + " / " + c.n + "</b>" : "<span data-1c>" + esc0(c.nom) + "</span>") : "<span data-1c>Classe ▾</span>"; pb.title = c ? c.nom + (c.n ? " · " + c.p + " présents sur " + c.n + " (changer de classe, appel du jour)" : "") : "Choisir la classe ou faire l'appel";
          if (pb._v !== hv) { pb._v = hv; pb.innerHTML = hv; }
          var d = new Date(), hh = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2), he = BAR.querySelector("[data-1h]"); if (he.textContent !== hh) he.textContent = hh;
          try { var CN = c ? c.nom : ""; if (!CN && window.EPSLC && EPSLC.rg && EPSLC.rg.on) { var ON1 = EPSLC.rg.on(); if (ON1.length === 1) CN = ON1[0]; } var f = BAR.querySelector("[data-1f]"), S0 = CN && window.EPSLC && EPSLC.ctl && EPSLC.ctl.state ? EPSLC.ctl.state(CN) : null, end = S0 && S0.on && S0.end ? +S0.end : 0, mn = end ? Math.round((end - Date.now()) / 60000) : -1;
            var FA = null; try { FA = JSON.parse(localStorage.getItem("eps.finapres") || "null"); } catch (e) {} var fin = !!(FA && S0 && S0.on && CN && FA.cls === CN && FA.at > +(S0.since || 0) && Date.now() - FA.at < 3 * 3600e3); f.dataset.cls = CN;
            /* 07/12/2026 : après « Ranger puis finir », la barre propose « Finir la leçon » (rouge) */
            f.classList.toggle("fin", fin); f.style.display = fin || (mn >= 0 && mn <= 10) ? "" : "none"; var ft = fin ? "🏁 Finir la leçon" : mn >= 0 ? "fin dans " + mn + " min" : ""; if (f.textContent !== ft) f.textContent = ft;
            if (!f._fin) { f._fin = 1; f.onclick = function () { if (!f.classList.contains("fin")) return; if (f.dataset.cls && window.EPSD && EPSD.finNow) EPSD.finNow(f.dataset.cls); }; } } catch (e) {}
        } else if (ON) { ON = false; H.classList.remove("eps-1bar", "eps-1more"); if (HID) HID.removeAttribute("data-eps-1hid"); HID = null; nav.classList.remove("in-bar"); if (BAR) BAR.remove(); var a0 = $(C.anchor); if (a0 && a0.parentNode) { a0.insertAdjacentElement("afterend", nav); nav.insertAdjacentElement("afterend", acts); } }
      }
      setInterval(function () { try { sync(); } catch (e) {} }, 1000); addEventListener("resize", function () { try { sync(); } catch (e) {} });
      try { sync(); } catch (e) {} if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { try { sync(); } catch (e) {} });
      M.oneBar = sync;
    })();
    window.EPST.cur = M; /* espace enseignant de la page (sélecteur de classe commun d'eps-home.js : « 👥 Classe » → onglet Classe) */
    return M;
  }
  /* Vue élève seule (appli qui garde sa propre organisation, ex. OrienRun) */
  function openVue(color) {
    css(); var v = document.getElementById("epst-vue1");
    if (!v) { v = document.createElement("div"); v.id = "epst-vue1"; v.className = "epst-vue"; v.style.top = "0";
      v.innerHTML = '<div class="h">👁 Vue élève · tes vraies données, tu restes en mode enseignant.<button type="button">✕ Fermer</button></div><iframe title="Vue élève"></iframe>';
      v.querySelector("button").onclick = function () { v.style.display = "none"; }; document.body.appendChild(v); }
    v.querySelector("iframe").src = location.pathname + "?vue=eleve"; v.style.display = "flex";
  }
  window.EPST = { init: init, vueEleve: VUE, openVue: openVue };
})();
