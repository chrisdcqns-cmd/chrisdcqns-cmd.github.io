/* Cross-training · saisie sans clavier (30/11/2026, demande de l'enseignant : « pas de mode d'entrée avec un clavier » pour
   les tours, temps de récupération… du WOD, et pas de listes déroulantes Android).
   - Tout champ nombre de l'appli (#vue, #calque, bulle ❤️) devient un bouton : un appui ouvre le sélecteur ctPick
     (valeurs rapides selon ce qu'on règle : secondes, minutes, tours, répétitions ; − / + ; pavé numérique à l'écran).
   - Toute liste <select> de l'appli s'ouvre en blocs emboîtés (un appui = choisi).
   La valeur est posée dans le vrai champ puis les événements input / change sont envoyés : le code de la page ne change pas.
   Réglages (⚙ Réglages → 🎛 Paramètres, section « Saisie des nombres ») : ct_saisie (1 / 0), listes ct_pave_s, ct_pave_min,
   ct_pave_tours, ct_pave_rep. Un champ marqué data-clavier garde le clavier. */
(function () {
"use strict";
const ZONE = "#vue,#calque,#bulleFC";
const P = (id, label, type, def) => { try { if (window.EPSP) return EPSP.p({ id, sec: "Saisie des nombres", label, type, def }); } catch (e) {} return def; };
const liste = (id, label, def) => { const v = P(id, label, "list", def.map(String)); const n = (Array.isArray(v) ? v : def).map(x => +String(x).replace(",", ".")).filter(x => isFinite(x)); return n.length ? n : def; };
const actif = () => { const v = P("ct_saisie", "Nombres et listes : 1 = boutons à l'écran (pas de clavier), 0 = clavier et listes de l'appareil", "number", 1); return +v !== 0; };
const KINDS = {
  sec:   { pas: [-15, -5, 5, 15], ch: () => liste("ct_pave_s", "Durées proposées (secondes)", [0, 5, 10, 15, 20, 30, 40, 45, 60, 90, 120, 180]), u: "s" },
  min:   { pas: [-1, 1], ch: () => liste("ct_pave_min", "Durées proposées (minutes)", [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20]), u: "min" },
  tours: { pas: [-1, 1], ch: () => liste("ct_pave_tours", "Tours, séries, ateliers proposés", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]), u: "" },
  rep:   { pas: [-5, -1, 1, 5], ch: () => liste("ct_pave_rep", "Répétitions proposées", [5, 6, 8, 10, 12, 15, 20, 21, 25, 30, 40, 50]), u: "rép." },
  pas:   { pas: [-1, 1], ch: () => [1, 2, 3, 4, 5], u: "" },
  age:   { pas: [-1, 1], ch: () => [14, 15, 16, 17, 18, 19, 20], u: "ans" },
  pad:   { pas: [-1, 1], ch: () => [], u: "", pave: 1 },
  num:   { pas: [-1, 1], ch: () => [], u: "", pave: 1 }
};
const txt = e => (e ? e.textContent : "").replace(/\s+/g, " ").trim();
function labelOf(el) {
  const l = el.closest("label"); if (l) return txt(l).replace(txt(el), "").trim() || el.getAttribute("aria-label") || "";
  if (el.id) { const f = document.querySelector(`label[for="${el.id}"]`); if (f) return txt(f); }
  let p = el.previousElementSibling; while (p) { if (p.tagName === "LABEL") return txt(p); p = p.previousElementSibling; }
  const par = el.parentElement, pl = par && par.querySelector(":scope > label"); if (pl && pl !== el) return txt(pl);
  if (el.dataset.qte !== undefined) { const it = el.closest(".item"), b = it && it.querySelector(".nom b"); return b ? txt(b) : "Quantité"; }
  return el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
}
function kindOf(el, lab) {
  const l = lab.toLowerCase();
  if (el.id === "fc" || el.id === "pulsN" || el.id === "fcRepos" || /\bfc\b|pouls|battement/.test(l)) return "pad";
  if (el.id === "fcAge" || /âge/.test(l)) return "age";
  if (el.dataset.qte !== undefined || el.dataset.e === "qte") { const u = txt(el.nextElementSibling); return u === "s" ? "sec" : u === "A/R" ? "tours" : "rep"; }
  if (/\(s\)|travail|repos|récup/.test(l)) return "sec";
  if (/\(min\)|durée|time cap|\bcap\b|plafond/.test(l)) return "min";
  if (/tour|série|atelier|cible/.test(l)) return "tours";
  if (/en plus/.test(l)) return "pas";
  return "num";
}
const unite = el => el.dataset.qte !== undefined ? txt(el.nextElementSibling) : "";
const enMin = s => s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? " " + String(s % 60).padStart(2, "0") : ""}` : "";
const zone = el => !!(el && el.closest && el.closest(ZONE)) && !el.disabled && !el.hasAttribute("data-clavier") && actif();

/* ---------- style « emboîté et lissé » (segments collés, angles discrets) ---------- */
const css = `
.ctpk-ov{position:fixed;inset:0;z-index:2147483200;background:rgba(20,23,28,.45);display:flex;align-items:flex-end;justify-content:center}
.ctpk{background:#F5F3EE;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:6px 6px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.25);font-family:system-ui,sans-serif;color:var(--encre);padding-bottom:env(safe-area-inset-bottom)}
html.tab .ctpk-ov{align-items:center}html.tab .ctpk{border-radius:6px;max-width:620px}
.ctpk-h{display:flex;align-items:center;gap:10px;background:#14171C;color:#fff;padding:12px 14px;box-shadow:inset 0 -4px 0 var(--ct,#4D7C0F)}
.ctpk-h b{flex:1;font-size:17px}.ctpk-h button{background:transparent;color:#D5D8DE;border:1.5px solid #3A3F47;border-radius:4px;height:38px;padding:0 12px;font-weight:700}
.ctpk-in{padding:14px}
.ctpk-v{display:flex;align-items:stretch;border:1.5px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--carte)}
.ctpk-v button{flex:none;width:64px;border:0;border-right:1px solid var(--ligne);background:var(--ct-clair);color:var(--ct);font:800 18px system-ui,sans-serif;touch-action:manipulation}
.ctpk-v button:last-child{border-right:0;border-left:1px solid var(--ligne)}.ctpk-v button:active{background:var(--ct,#4D7C0F);color:#fff}
.ctpk-v .ctpk-n{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 4px;min-height:84px}
.ctpk-n big{font:800 44px/1 ui-monospace,Menlo,monospace}.ctpk-n small{color:var(--doux);font-size:13px;margin-top:4px;min-height:16px}
.ctpk-seg{display:flex;margin:12px 0 10px}.ctpk-seg button{flex:1;border:1.5px solid var(--ligne);background:var(--carte);padding:10px;font-weight:700;color:var(--encre)}
.ctpk-seg button+button{border-left:0}.ctpk-seg button:first-child{border-radius:4px 0 0 4px}.ctpk-seg button:last-child{border-radius:0 4px 4px 0}
.ctpk-seg button.on{background:#14171C;color:#fff;border-color:var(--encre)}
.ctpk-ch{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:0;border:1px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--ligne)}
.ctpk-ch button{border:0;margin:0 1px 1px 0;background:var(--carte);min-height:56px;font:800 20px system-ui,sans-serif;color:var(--encre);touch-action:manipulation}
.ctpk-ch button small{display:block;font:600 11px system-ui,sans-serif;color:var(--doux)}
.ctpk-ch button.on{background:var(--ct,#4D7C0F);color:#fff}.ctpk-ch button.on small{color:#E6F2D5}
.ctpk-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--ligne)}
.ctpk-pad button{border:0;margin:0 1px 1px 0;background:var(--carte);min-height:62px;font:800 26px system-ui,sans-serif;color:var(--encre);touch-action:manipulation}
.ctpk-pad button:active{background:var(--ct-clair)}.ctpk-pad .x{font-size:20px;color:var(--doux)}
.ctpk-ok{display:flex;margin-top:12px}.ctpk-ok button{flex:1;border:0;padding:15px;font:800 17px system-ui,sans-serif;background:var(--ct,#4D7C0F);color:#fff;border-radius:4px}
.ctpk-ok button.ann{flex:none;background:var(--carte);color:var(--encre);border:1.5px solid var(--ligne);border-radius:4px 0 0 4px;padding:15px 18px}.ctpk-ok button.ann+button{border-radius:0 4px 4px 0}
.ctpk-li{display:grid;grid-template-columns:1fr;gap:0;border:1px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--ligne)}
html.tab .ctpk-li.large{grid-template-columns:1fr 1fr}
.ctpk-li button{border:0;margin:0 1px 1px 0;background:var(--carte);text-align:left;padding:14px 16px;min-height:52px;font:600 16px system-ui,sans-serif;color:var(--encre);display:flex;align-items:center;gap:10px}
.ctpk-li button::before{content:"";flex:none;width:6px;align-self:stretch;background:transparent}
.ctpk-li button.on{background:var(--ct-clair);font-weight:800}.ctpk-li button.on::before{background:var(--ct,#4D7C0F)}
input.ctpk-f{caret-color:transparent;cursor:pointer;text-align:center;font-weight:800;color:var(--encre);background:var(--carte) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%234D7C0F' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 8px center}
input.ctpk-f::-webkit-inner-spin-button,input.ctpk-f::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}input.ctpk-f{-moz-appearance:textfield}
`;
function poseCss() { if (document.getElementById("ctpk-css")) return; const s = document.createElement("style"); s.id = "ctpk-css"; s.textContent = css; (document.head || document.documentElement).appendChild(s); }

/* ---------- champs nombre : bouton plutôt que clavier ---------- */
function marquer(root) {
  const on = actif();
  (root.querySelectorAll ? root.querySelectorAll('input[type="number"]') : []).forEach(el => {
    const ok = on && el.closest(ZONE) && !el.hasAttribute("data-clavier");
    if (ok && !el.classList.contains("ctpk-f")) { el.classList.add("ctpk-f"); el.readOnly = true; el.setAttribute("inputmode", "none"); }
    else if (!ok && el.classList.contains("ctpk-f")) { el.classList.remove("ctpk-f"); el.readOnly = false; el.removeAttribute("inputmode"); }
  });
}
let OUV = null, T0 = 0;
function fermer() { if (OUV) { OUV.remove(); OUV = null; } }
function poser(el, v, evs) { el.value = String(v); (evs || ["input", "change"]).forEach(t => el.dispatchEvent(new Event(t, { bubbles: true }))); }
function fenetre(titre, corps) {
  fermer(); poseCss();
  const ov = document.createElement("div"); ov.className = "ctpk-ov"; ov.id = "ctPick"; ov.setAttribute("data-eps-compact", "");
  ov.innerHTML = `<div class="ctpk" role="dialog" aria-label="${titre.replace(/"/g, "&quot;")}"><div class="ctpk-h"><b></b><button type="button" data-pk="x">✕ Fermer</button></div><div class="ctpk-in">${corps}</div></div>`;
  ov.querySelector(".ctpk-h b").textContent = titre;
  ov.addEventListener("click", e => { if (e.target === ov && Date.now() - T0 > 400) fermer(); });
  ov.querySelector('[data-pk="x"]').onclick = fermer;
  document.body.appendChild(ov); OUV = ov; T0 = Date.now(); return ov;
}

function ouvrirNombre(el) {
  const lab = labelOf(el), k = kindOf(el, lab), K = KINDS[k], u = unite(el) || K.u;
  const mn = el.min !== "" && isFinite(+el.min) ? +el.min : 0, mx = el.max !== "" && isFinite(+el.max) ? +el.max : 9999;
  const ok = v => Math.min(mx, Math.max(mn, v));
  let v = el.value === "" ? null : +String(el.value).replace(",", "."), pave = !!K.pave, frappe = true;
  const ch = K.ch().filter(x => x >= mn && x <= mx);
  if (!ch.length) pave = true;
  const ov = fenetre(lab || "Valeur", `
    <div class="ctpk-v">${K.pas.filter(p => p < 0).map(p => `<button type="button" data-pkd="${p}">${p}</button>`).join("")}
      <div class="ctpk-n"><big data-pkv></big><small data-pkh></small></div>
      ${K.pas.filter(p => p > 0).map(p => `<button type="button" data-pkd="${p}">+${p}</button>`).join("")}</div>
    ${ch.length ? `<div class="ctpk-seg"><button type="button" data-pkm="0">Choix rapide</button><button type="button" data-pkm="1">⌨ Pavé</button></div>` : `<div style="height:12px"></div>`}
    <div data-pkz></div>
    <div class="ctpk-ok"><button type="button" class="ann" data-pk="x2">Annuler</button><button type="button" data-pk="ok">✓ Valider</button></div>`);
  const maj = () => {
    ov.querySelector("[data-pkv]").textContent = v == null ? "—" : String(v);
    ov.querySelector("[data-pkh]").textContent = v == null ? "" : (u ? u : "") + (k === "sec" && enMin(v) ? " · " + enMin(v) : "");
    ov.querySelectorAll("[data-pkm]").forEach(b => b.classList.toggle("on", +b.dataset.pkm === (pave ? 1 : 0)));
    const z = ov.querySelector("[data-pkz]");
    if (!pave) { z.innerHTML = `<div class="ctpk-ch">${ch.map(x => `<button type="button" data-pkc="${x}" class="${x === v ? "on" : ""}">${x}${k === "sec" && enMin(x) ? `<small>${enMin(x)}</small>` : ""}</button>`).join("")}</div>`; }
    else if (!z.querySelector(".ctpk-pad")) { z.innerHTML = `<div class="ctpk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-pkp="${n}">${n}</button>`).join("")}<button type="button" class="x" data-pkp="C">Effacer</button><button type="button" data-pkp="0">0</button><button type="button" class="x" data-pkp="B" aria-label="Retirer le dernier chiffre">⌫</button></div>`; }
  };
  ov.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pkd) { v = ok((v == null ? mn : v) + +b.dataset.pkd); frappe = true; maj(); }
    else if (b.dataset.pkm != null) { pave = b.dataset.pkm === "1"; frappe = true; maj(); }
    else if (b.dataset.pkc != null) { poser(el, ok(+b.dataset.pkc)); fermer(); }
    else if (b.dataset.pkp != null) { const p = b.dataset.pkp;
      if (p === "C") v = null; else if (p === "B") { const s = v == null ? "" : String(v).slice(0, -1); v = s === "" ? null : +s; }
      else { const s = (frappe || v == null ? "" : String(v)) + p; v = Math.min(+s, 99999); }
      frappe = false; maj(); }
    else if (b.dataset.pk === "ok") { if (v != null) poser(el, ok(v)); fermer(); }
    else if (b.dataset.pk === "x2") fermer();
  });
  /* appui long sur − / + : la valeur défile */
  let rep = null; const stop = () => { clearTimeout(rep); clearInterval(rep); rep = null; };
  ov.addEventListener("pointerdown", e => { const b = e.target.closest("[data-pkd]"); if (!b) return; stop(); rep = setTimeout(() => { rep = setInterval(() => { v = ok((v == null ? mn : v) + +b.dataset.pkd); maj(); }, 110); }, 450); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => ov.addEventListener(t, stop));
  maj();
}

function ouvrirListe(sel) {
  const O = Array.from(sel.options), lab = labelOf(sel);
  const place = O[0] && O[0].value === "" && (sel.hasAttribute("data-gcajout") || sel.hasAttribute("data-gcetajout") || /^\s*\+|…\s*$/.test(O[0].text)) ? O[0] : null;
  const L = O.filter(o => o !== place && !o.disabled && !o.hidden);
  const titre = lab || (place ? place.text.replace(/^\s*\+\s*/, "").replace(/…\s*$/, "") : "Choisir");
  const ov = fenetre(titre, `<div class="ctpk-li ${L.length > 8 ? "large" : ""}">${L.map((o, i) => `<button type="button" data-pko="${i}" class="${o.selected && o !== place ? "on" : ""}"></button>`).join("")}</div>`);
  ov.querySelectorAll("[data-pko]").forEach(b => { b.textContent = L[+b.dataset.pko].text; });
  ov.addEventListener("click", e => { const b = e.target.closest("[data-pko]"); if (!b) return; const o = L[+b.dataset.pko]; fermer(); if (sel.value !== o.value || place) poser(sel, o.value); });
  const on = ov.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" });
}

/* ---------- branchements (capture : avant le code de la page) ---------- */
document.addEventListener("mousedown", e => { const s = e.target.closest && e.target.closest("select"); if (s && zone(s)) e.preventDefault(); }, true);
document.addEventListener("click", e => {
  const t = e.target; if (!t.closest) return;
  const s = t.closest("select"); if (s && zone(s)) { e.preventDefault(); if (!OUV) ouvrirListe(s); return; }
  const n = t.closest('input[type="number"]'); if (n && zone(n)) { e.preventDefault(); n.blur(); if (!OUV) ouvrirNombre(n); }
}, true);
/* iPhone / iPad : la roue des listes s'ouvre au focus */
document.addEventListener("focusin", e => { const s = e.target; if (s.tagName === "SELECT" && zone(s) && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && "ontouchend" in document) { s.blur(); if (!OUV) ouvrirListe(s); } }, true);
document.addEventListener("keydown", e => {
  if (OUV && e.key === "Escape") { fermer(); return; }
  const t = e.target; if (!(t.tagName === "SELECT" || (t.tagName === "INPUT" && t.type === "number")) || !zone(t)) return;
  if (["Enter", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); t.tagName === "SELECT" ? ouvrirListe(t) : ouvrirNombre(t); }
}, true);
function demarrer() {
  poseCss(); marquer(document);
  new MutationObserver(M => { for (const m of M) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('input[type="number"]')) marquer(n.parentElement || document); else marquer(n); } })
    .observe(document.body, { childList: true, subtree: true });
}
if (document.body) demarrer(); else document.addEventListener("DOMContentLoaded", demarrer);
window.CTPICK = { nombre: ouvrirNombre, liste: ouvrirListe, fermer, marquer: () => marquer(document) };
window.ctFenetre = fenetre; window.ctFermer = fermer; /* 14/12/2026 : fenêtres de la bibliothèque (PASER) */
})();
