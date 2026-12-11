// ===== 🧭 CO Course dans Course d'orientation (01/12/2026, regroupement demandé par l'enseignant) =====
/* Un seul espace enseignant : celui-ci. CO Course (../co-eval/) n'est plus qu'une appli élève ; ses écrans enseignant
   (suivi en direct, résultats, note, correction, paramètres, listes, cet appareil) sont montrés ici, dans UN cadre gardé
   ouvert (pas rechargé d'un onglet à l'autre) et posé sur l'emplacement [data-coe-slot] de l'écran affiché.
   L'onglet du cadre est choisi par message {coeTab} ; actions {coeAct: chk | qr | sim | up}. */
const COE = { host: null, f: null, tab: "", ready: false, want: "" };
const COE_TABS = { lecons: "🏃 Toutes les courses", suivi: "📍 Suivi en direct", res: "📋 Résultats", note: "🎓 Note", lbil: "📊 Bilan de la leçon", corr: "🔤 Correction", conf: "⚙ Paramètres", eleves: "👥 Listes des élèves", dev: "📱 Cet appareil" };
function coeHost(tab) {
  if (COE.host) return COE.host;
  const h = document.createElement("div"); h.id = "coeHost";
  h.style.cssText = "position:absolute;z-index:30;background:#fff;display:none;border-top:1px solid #e3e5e8";
  h.innerHTML = `<iframe title="CO Course" style="width:100%;height:100%;border:0;display:block" src="../co-eval/index.html?embed=1&tab=${tab}"></iframe>`;
  document.body.appendChild(h); COE.host = h; COE.f = h.querySelector("iframe"); COE.tab = tab;
  COE.f.addEventListener("load", () => { COE.ready = true; if (COE.want && COE.want !== COE.tab) coeTab(COE.want); });
  return h;
}
function coeTab(tab) { COE.want = tab; if (!COE.f) return coeHost(tab); if (COE.tab === tab && COE.ready) return; try { COE.f.contentWindow.postMessage({ coeTab: tab }, location.origin); COE.tab = tab; } catch (e) {} }
function coeAct(a) { try { COE.f && COE.f.contentWindow.postMessage({ coeAct: a }, location.origin); } catch (e) {} }
/* 📘 leçon ou 📋 évaluation en cours dans CO Course : l'onglet « note » s'appelle « Bilan de la leçon » pendant une leçon (pas de note ni d'AFL) */
addEventListener("message", e => { if (e.origin !== location.origin || !e.data || !e.data.coeCur) return; COE.tab = e.data.coeCur; COE.ready = true; COE.lec = !!e.data.lec;
  document.querySelectorAll('[data-coe-tab="note"]').forEach(b => { b.textContent = COE.lec ? COE_TABS.lbil : COE_TABS.note; });
  document.querySelectorAll("[data-coe-tab]").forEach(b => b.classList.toggle("on", b.dataset.coeTab === COE.tab)); });
/* emplacement : barre de sous-onglets (facultative) + zone du cadre jusqu'en bas de l'écran */
function coeSlot(el, tabs, def, extra) {
  const w = document.createElement("div"); w.className = "coe-wrap";
  w.innerHTML = (tabs && tabs.length > 1 || extra ? `<div class="coe-sub">${(tabs || []).map(t => `<button type="button" data-coe-tab="${t}" class="${t === def ? "on" : ""}">${t === "note" && COE.lec ? COE_TABS.lbil : COE_TABS[t]}</button>`).join("")}<span style="flex:1"></span>${(extra || []).map((x, i) => `<button type="button" data-coe-x="${i}">${x.label}</button>`).join("")}</div>` : "") + `<div data-coe-slot></div>`;
  el.appendChild(w);
  w.querySelectorAll("[data-coe-tab]").forEach(b => b.onclick = () => { w.querySelectorAll("[data-coe-tab]").forEach(x => x.classList.toggle("on", x === b)); coeTab(b.dataset.coeTab); });
  w.querySelectorAll("[data-coe-x]").forEach(b => b.onclick = () => extra[+b.dataset.coeX].go());
  coeHost(def); coeTab(def); coePlace(); return w;
}
function coePlace() {
  const h = COE.host; if (!h) return; const s = [...document.querySelectorAll("[data-coe-slot]")].find(x => x.isConnected && x.offsetParent !== null);
  if (!s) { if (h.style.display !== "none") h.style.display = "none"; return; }
  const r = s.getBoundingClientRect(), H = Math.max(420, Math.round(innerHeight - (r.top + scrollY) - 6)); if (s.style.height !== H + "px") s.style.height = H + "px"; /* tout le cadre visible sans faire défiler la page */
  const st = { display: "block", top: (r.top + scrollY) + "px", left: (r.left + scrollX) + "px", width: r.width + "px", height: H + "px" };
  Object.keys(st).forEach(k => { if (h.style[k] !== st[k]) h.style[k] = st[k]; });
}
setInterval(coePlace, 250); addEventListener("resize", coePlace); 
(function () { const st = document.createElement("style");
  st.textContent = ".coe-wrap{margin:0}.coe-sub{display:flex;flex-wrap:wrap;gap:0;margin:0 0 8px;border:1px solid #d6d9de}.coe-sub button{font-family:system-ui,-apple-system,Roboto,sans-serif!important;font-size:15px;border:0;border-right:1px solid #d6d9de;background:#f6f7f9;padding:9px 14px;font:inherit;font-weight:700;color:#14213D;cursor:pointer;border-radius:0}.coe-sub button.on{background:#14213D;color:#fff}.coe-sub button:last-child{border-right:0}.coe-sub span+button{border-left:1px solid #d6d9de}";
  document.head.appendChild(st); })();
/* 📡 onglet Suivi commun = suivi en direct de CO Course (carte à l'échelle : GPS en direct ; sinon : à la dernière balise pointée) */
function viewCoSuivi(v) { v.innerHTML = `<div class="pmain" style="padding:8px 10px 0"></div>`; coeSlot(v.firstChild, ["suivi"], "suivi"); }
window.epsCtlOwn = { on: () => { try { return typeof ptab !== "undefined" && ptab === "cosuivi" && !$("#prof").classList.contains("hidden"); } catch (e) { return false; } }, open: () => { try { setPTab("cosuivi"); scrollTo(0, 0); } catch (e) {} } };
/* ?coe=<onglet> : arrivée depuis CO Course (🔒 de son bandeau) → espace enseignant, sur l'écran correspondant */
(function () { const m = location.search.match(/[?&]coe=(suivi|res|note|corr|conf|eleves|dev)\b/); if (!m) return; const t = m[1]; window.COE_IN = t; history.replaceState(null, "", location.pathname);
  let n = 0; (function w() { const P0 = document.getElementById("prof"); if (P0 && !P0.classList.contains("hidden") && window.EPSTORI && EPSTORI.go) {
      if (t === "conf" || t === "dev") return coeReg(t); const id = t === "suivi" ? "suivi" : ["res", "note", "corr"].includes(t) ? "eval" : "cls"; EPSTORI.go(id); if (id === "eval") setTimeout(() => coeTab(t), 300); return; }
    if (n++ === 8) { try { window.epsTeacherEntry && epsTeacherEntry(); } catch (e) {} } if (n < 80) setTimeout(w, 250); })(); })();
/* ⚙ Réglages → Paramètres de CO Course / Cet appareil : écran « coreg » de l'espace enseignant */
let COEREG = { t: "conf", tabs: ["conf", "dev"], x: null, seq: 0 };
function coeReg(t) { COEREG = { t, tabs: ["conf", "dev"], x: null, seq: 0 }; setPTab("coreg"); scrollTo(0, 0); }
/* 🧭 Préparation → « 🏃 Résultats CO Course » : toutes les courses (leçons et évaluations), bilans des élèves ; « ▶ Nouvelle course (leçon) » */
/* 11/12/2026 (demandes de l'enseignant) : « 🏃 Résultats CO Course » arrive sur « Toutes les courses » (leçons et évaluations, bilans des élèves) ;
   📋 Évaluer = créer l'évaluation et voir ses résultats seulement ; la leçon ordinaire = fiche rédigée de 🧭 Leçons */
function coeLecon(t) { COEREG = { t: t || "lecons", tabs: ["lecons", "note", "res", "corr"], seq: 1, x: [{ label: "▶ Nouvelle course (leçon)", go: () => coeAct("newlec") }, { label: "📅 Programmer", go: () => coeAct("proglec") }] }; setPTab("coreg"); scrollTo(0, 0); }
function viewCoReg(v) { v.innerHTML = `<div class="pmain" style="padding:8px 10px 0"></div>`; coeSlot(v.firstChild, COEREG.tabs, COEREG.t, COEREG.x); }
/* 📅 leçons et évaluations programmées : CO Course les démarre à l'heure tant que son cadre est ouvert → cadre chargé (caché) dès l'entrée dans l'espace enseignant */
setInterval(() => { try { const P0 = document.getElementById("prof"); if (!COE.host && P0 && !P0.classList.contains("hidden") && window.EPSTORI) coeHost("res"); } catch (e) {} }, 2000);
