/* 💪 Muscles en 3D (30/12/2026, demande de l'enseignant : « tu peux le mettre dans l'application »)
   Le mannequin musclé (muscles/index.html) s'ouvre dans une fenêtre, sous la barre du haut : toucher un muscle (rôle, exercices, étirements),
   ou voir un exercice à son niveau, animé étape par étape. Rien n'est enregistré. La page et ses gestes viennent du kit 3D. */
(function () {
  const h = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* exercices et niveaux qui ont un geste 3D ; étirements : tous ceux de ETIR */
  const EX = { bicyclette: 3, birddog: 3, boxjump: 4, burpee: 3, chaise: 3, chenille: 3, chestpass: 4, corde: 4, cordecourse: 4, dips: 4, donkey: 3, doubleunder: 4, ecarteelas: 4, echelle: 4, farmer: 4, fente: 3, fentebulgare: 3, fentemarchee: 3, gainagelat: 3, goblet: 4, grimpeur: 3, hollow: 3, hrpu: 3, jumpingjack: 3, kbclean: 4, mbclean: 4, mollets: 3, montees: 3, navette: 3, ours: 3, patineur: 3, planche: 3, pompe: 3, pompedeclinee: 3, pont: 3, pushpress: 4, relevejambes: 3, russiantwist: 3, saut: 3, sautgroupe: 3, shouldertap: 3, situp: 3, slam: 4, squat: 3, superman: 3, swing: 4, talonsfesses: 3, thruster: 4, tirageelas: 4, twistmb: 4, wallball: 4 }, ET = ["abdos", "adduc", "avbras", "avbrasdessus", "biceps", "chatvache", "cou", "deltoide", "dos", "epaules", "fendeur", "fessiers", "fessiersassis", "fessiersdebout", "flancs", "grandorsal", "ischios", "ischiosassis", "mollets", "molletsmur", "nuque", "pecto", "pectocoude", "pectodos", "pigeon", "psoas", "quadri", "rotation", "rotquatre", "soleaire", "triceps"];
  const a = (id, n) => !!EX[id] && (!n || n <= EX[id]), aEt = id => ET.includes(id);
  let F = null;
  function fermer() { if (!F) return; F.remove(); F = null; }
  function ouvrir(o) {
    o = o || {}; fermer();
    const b = document.querySelector("#calque .voile") ? null : document.querySelector("header"), t = b ? Math.max(0, Math.round(b.getBoundingClientRect().bottom)) : 0, q = new URLSearchParams({ app: 1 });
    ["ex", "n", "s", "m"].forEach(k => o[k] && q.set(k, o[k]));
    F = document.createElement("div"); F.id = "m3d"; F.style.top = t + "px";
    /* bouton caché : le geste « retour » de la tablette (eps-home.js, eleveLock) ferme la fenêtre du dessus par son [data-x] */
    F.innerHTML = `<button type="button" data-x hidden>Fermer</button><iframe title="Muscles en 3D" src="muscles/index.html?${q}"></iframe>`;
    F.firstChild.onclick = fermer; document.body.appendChild(F);
  }
  addEventListener("message", e => { if (F && e.data && e.data.m3d === "ferme" && e.source === F.querySelector("iframe").contentWindow) fermer(); });
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-m3d]"); if (!b) return; e.stopPropagation(); e.preventDefault(); const d = b.dataset; ouvrir({ ex: d.ex3, n: d.n3, s: d.s3, m: d.m3 }); }, true);
  const css = document.createElement("style"); css.id = "ct-m3-css";
  css.textContent = `#m3d{position:fixed;left:0;right:0;bottom:0;z-index:2147483060;background:#fff}#m3d iframe{display:block;width:100%;height:100%;border:0}
.m3-b{display:grid;grid-template-columns:1fr auto;align-items:end;gap:10px;width:100%;margin:0 0 12px;padding:0 0 0 14px;border:0;background:#1E2A38;color:#fff;text-align:left;cursor:pointer;min-height:84px;overflow:hidden}.m3-b span{align-self:center;padding:10px 0;font-size:15px;line-height:1.35;color:#D5DBE2}.m3-b b{display:block;font-size:22px;line-height:1.3;color:#fff}.m3-b img{height:92px;width:auto;display:block;margin-right:14px}
.m3-v{display:block;width:100%;margin:8px 0 0;min-height:48px;border:2px solid #1E2A38;background:#fff;color:#1E2A38;font-weight:700;font-size:17px;cursor:pointer;padding:8px 14px}
html:is(.ct-aff,.ct-affp) .m3-b b{font:400 25px/1.3 Anton,Impact,"Arial Narrow",sans-serif;text-transform:uppercase}html:is(.ct-aff,.ct-affp) .m3-b{clip-path:polygon(0 0,100% 4px,100% 100%,0 calc(100% - 4px))}html:is(.ct-aff,.ct-affp) .m3-v{font:400 20px/1.3 Anton,Impact,"Arial Narrow",sans-serif;text-transform:uppercase}`;
  document.head.appendChild(css);
  window.M3D = { ouvrir, fermer, a, aEt,
    bande: () => `<button type="button" class="m3-b" data-m3d><span><b>Muscles en 3D</b>Touche un muscle : son rôle, ses exercices, ses étirements</span><img src="img/muscles.webp" alt=""></button>`,
    voir: (id, n) => a(id, n) ? `<button type="button" class="m3-v" data-m3d data-ex3="${h(id)}" data-n3="${+n || 1}">Voir le mouvement en 3D</button>` : "",
    voirEt: id => aEt(id) ? `<button type="button" class="btn clair petit" data-m3d data-s3="${h(id)}" style="padding:6px 10px">Voir en 3D</button>` : "" };
})();
