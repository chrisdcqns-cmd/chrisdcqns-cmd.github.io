/* 📒 Carnet d'entraînement de l'élève (11/12/2026, demande de l'enseignant : « un vrai carnet d'entraînement », validé sur maquette).
   Quatre onglets : Leçons (leçon du jour, récapitulatif de la leçon précédente, retour, projection, leçons passées) · Niveaux (exercice × leçons,
   rempli d'après les WOD) · Repères (mobiles, PASER, méthodes : une fenêtre par élément, et la bibliothèque) · Bilan (WOD test, rôles, trois questions, impression).
   Tout est lu en direct dans le magasin ct.v1 (`w|` résultats, `j|` leçons du jour) ; le carnet n'ajoute que :
   `cr|<classe>|<date>|<empreinte du groupe>` = {c, date, noms, ret:[…], reg, sens, pq} (retour et projection de la leçon)
   `cb|<classe>|<empreinte du groupe>` = {c, noms, q:[…]} (bilan de séquence).
   Chargé avant le script de la page : ne lit S, $, stLd… qu'au moment de l'appel (comme ct-plus.js). */
(function () {
  /* listes réglables par l'enseignant (🎛 Paramètres, section « Carnet d'entraînement ») */
  const prm = (id, label, def) => { let v = null; try { v = window.EPSP ? EPSP.p({ id, sec: "Carnet d'entraînement", label, type: "list", def }) : null; } catch (e) {} return Array.isArray(v) && v.length ? v.map(String) : def; };
  const RET = () => prm("ct_carnet_retour", "Mon retour de fin de leçon (un choix par ligne)", ["Zone atteinte", "Technique tenue", "Bon rythme", "Trop facile", "Trop dur", "Mal réparti"]);
  const REG = ["Répétitions", "Niveau", "Récupération", "Durée"], SENSR = ["Moins", "Plus"];
  const PQ = () => prm("ct_carnet_pourquoi", "Projection : « parce que… » (un choix par ligne)", ["J'étais sous ma zone", "J'étais au-dessus de ma zone", "Trop de no rep", "Pour progresser"]);
  const QUEST = () => prm("ct_carnet_bilan", "Questions du bilan de séquence (une par ligne)", ["Ma méthode préférée, et pourquoi", "Le rôle le plus difficile pour moi", "Ce qui a changé depuis la leçon 1"]);
  const TABS = [["lecons", "Leçons"], ["niveaux", "Niveaux"], ["reperes", "Repères"], ["bilan", "Bilan"]];
  const noms = () => (S.groupe && S.groupe.noms) || [];
  const cle = () => empr(noms().slice().sort().join(","));
  const aMoi = o => (o.noms || []).some(n => noms().includes(n));
  const mesW = () => stItems("w|").map(x => x[1]).filter(o => o && o.res && o.wod && o.c === nomClasse() && aMoi(o)).sort((a, b) => a.u - b.u);
  /* les leçons de la classe, dans l'ordre : jours où une leçon du jour a été posée ou un WOD terminé (jusqu'à aujourd'hui) */
  const jours = () => { const c = nomClasse(), t = auj(), D = new Set(); Object.entries(stLd().items).forEach(([k, o]) => { if (!o || o.del) return;
    if ((k.startsWith("j|" + c + "|") || k.startsWith("j|*|")) && o.date && o.date <= t) D.add(o.date); if (k.startsWith("w|") && o.c === c && o.date) D.add(o.date); }); return [...D].sort(); };
  const num = d => { const i = jours().indexOf(d); return i < 0 ? "" : i + 1; };
  const crId = d => "cr|" + nomClasse() + "|" + d + "|" + cle();
  const cr = d => { const a = stLd().items[crId(d)]; if (a && !a.del) return a; const L = stItems("cr|" + nomClasse() + "|" + d + "|").map(x => x[1]).filter(aMoi); return L[0] || null; };
  const crSet = (d, f) => { const o = Object.assign({ c: nomClasse(), date: d, noms: noms(), ret: [] }, cr(d) || {}); f(o); o.noms = noms(); stPut(crId(d), o); };
  const cbId = () => "cb|" + nomClasse() + "|" + cle();
  const cb = () => { const a = stLd().items[cbId()]; return a && !a.del ? a : { q: [] }; };
  const uniq = L => [...new Set(L.filter(Boolean))];
  /* WOD prévus (ou reconstruits par l'enseignant) pour un jour de la classe : sans échauffement, situation ni bloc de création */
  const blocsDe = d => { try { const J = jourJ(nomClasse(), d); return J && J.wod ? CTD.chaine(J.wod).map(x => x.l).filter(l => l && !l.sit && !l.echauf && !l.cre && (l.items || []).length) : []; } catch (e) { return []; } };
  const dejaFait = (l, i, X) => X.some(o => o.res.rpi === i || ((o.wod.titre || "") === (l.titre || "") && o.wod.format === l.format));
  const entree = () => { try { return +EPSP.p({ id: "ct_carnet_entree", sec: "Carnet d'entraînement", label: "Le carnet est l'entrée unique de l'élève (1 = oui, 0 = tous les onglets comme avant)", type: "number", def: 1 }) !== 0; } catch (e) { return true; } };
  const nbLecons = () => { try { return Math.max(1, Math.min(20, +EPSP.p({ id: "ct_carnet_lecons", sec: "Carnet d'entraînement", label: "Nombre de leçons du carnet à imprimer", type: "number", def: 8 }) || 8)); } catch (e) { return 8; } };
  /* 🙋 prénoms déjà pris aujourd'hui sur un autre appareil : p|<classe>|<jour>|<nom> = {dev} ; hors liste : hl|<classe>|<jour>|<nom> */
  const moiDev = () => { try { return LIVE_K(); } catch (e) { return ""; } }, pKey = n => "p|" + nomClasse() + "|" + auj() + "|" + n;
  const pris = n => { const o = stLd().items[pKey(n)]; return !!(o && !o.del && o.dev && o.dev !== moiDev()); };
  const presence = (L, on) => (L || []).forEach(n => { if (!n || !nomClasse()) return; const o = stLd().items[pKey(n)]; if (on) { if (!o || o.del || o.dev !== moiDev()) stPut(pKey(n), { c: nomClasse(), date: auj(), n, dev: moiDev() }); } else if (o && !o.del && o.dev === moiDev()) stPut(pKey(n), Object.assign({}, o, { del: 1 })); });
  let EDJ = "", RP = null, PA = null;
  /* deux élèves sur le même prénom (choisi presque en même temps sur deux appareils) : celui qui n'a plus la main revient à la liste */
  function conflit() { if (S.prof || !S.groupe || (typeof TM !== "undefined" && TM)) return false; const n = noms().find(pris); if (!n) return false; S.choixGroupe = { mode: "", noms: [] }; S.groupe = null; SS.del("groupe"); toast("« " + n + " » est déjà utilisé sur un autre appareil : choisis ton prénom"); return true; }
  const total = o => { let r = 0, n = 0; (o.res.par || o.res.cpt || []).forEach(x => { r += +x.rep || 0; n += +x.no || 0; }); return r || n ? r + " / " + n : "—"; };
  const recap = W => ({ mob: uniq(W.map(o => (THEMES[o.wod.theme] || {}).nom)), met: uniq(W.map(o => (FORMATS[o.wod.format] || {}).nom)),
    ex: uniq([].concat(...W.map(o => (o.wod.items || []).map(i => { const e = exParId(i.exId); return e ? (e.en || e.fr) : ""; })))) });
  const avec = W => { const A = uniq([].concat(...W.map(o => o.noms || []))).filter(n => n !== noms()[0]); return A.length ? "avec " + A.join(", ") : "en solo"; };
  const projTxt = r => r && r.reg ? `${r.sens ? r.sens.toLowerCase() + " de " : "changer : "}${r.reg.toLowerCase()}${r.pq ? ", parce que " + r.pq.charAt(0).toLowerCase() + r.pq.slice(1) : ""}` : "";

  function css() { if (document.getElementById("cn-css")) return; const s = document.createElement("style"); s.id = "cn-css"; s.textContent = `
.cn-tete{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}.cn-tete b{font-size:22px;line-height:1.2}
.cn-lk{border:0;background:none;color:var(--ct);font:700 14px inherit;font-family:inherit;min-height:44px;padding:0 4px}
.cn-tabs,.cn-seg{display:grid;border-top:1px solid var(--ligne);border-left:1px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--carte)}
.cn-tabs{grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:14px}.cn-seg{grid-template-columns:repeat(2,minmax(0,1fr))}.cn-seg.t3{grid-template-columns:repeat(3,minmax(0,1fr))}
.cn-tabs button,.cn-seg button{min-height:46px;border:0;border-radius:0;border-right:1px solid var(--ligne);border-bottom:1px solid var(--ligne);background:var(--carte);color:var(--encre);font:500 15px inherit;font-family:inherit;padding:6px 8px}
.cn-tabs button.on{background:var(--ct);color:#fff;font-weight:700}.cn-seg button.on{background:var(--encre);color:var(--carte);font-weight:700}
.cn-h{font-size:13px;font-weight:700;color:var(--doux);margin:16px 0 8px}.cn-p{font-size:13px;color:var(--doux);margin:-4px 0 8px;line-height:1.45}
.cn-c{background:var(--carte);border:1px solid var(--ligne);border-radius:8px;padding:14px;display:grid;gap:12px}
.cn-l{border:1px solid var(--ligne);border-radius:6px;overflow:hidden;background:var(--carte)}
.cn-l>*{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;padding:10px 12px;border:0;border-top:1px solid var(--ligne);border-radius:0;background:var(--carte);color:var(--encre);text-align:left;font:inherit;font-family:inherit;min-height:48px}
.cn-l>*:first-child{border-top:0}.cn-l small,.cn-c small{display:block;font-size:13px;color:var(--doux);line-height:1.4;font-weight:400}
.cn-proj{background:var(--ct-clair);border-radius:6px;padding:9px 11px;font-size:14px;line-height:1.4}
.cn-rec{border:1px solid var(--ligne);border-radius:6px;padding:10px 12px;font-size:14px;line-height:1.5;display:grid;gap:2px}
.cn-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.cn-g>div{background:var(--fond);border-radius:6px;padding:9px 11px}.cn-g span{display:block;font-size:12px;color:var(--doux)}.cn-g b{font-size:19px}
.cn-m{font-size:12px;font-weight:700;padding:3px 8px;border-radius:4px;white-space:nowrap}
.cn-t{width:100%;border-collapse:collapse;font-size:13px;background:var(--carte)}.cn-t th,.cn-t td{padding:10px 4px;border-top:1px solid var(--ligne);text-align:center}.cn-t thead th{border-top:0;color:var(--doux);font-weight:600}
.cn-t th:first-child{text-align:left;padding-left:10px}.cn-t td{border-left:1px solid var(--ligne)}.cn-t td.up{background:var(--ct-clair);font-weight:700}.cn-t button{border:0;background:none;color:inherit;font:600 13px inherit;font-family:inherit;text-align:left;padding:0;min-height:28px}
.cn-pl{width:30px;height:30px;border-radius:4px;background:var(--encre);color:var(--carte);font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
.cn-bar{width:6px;align-self:stretch;flex:none}.cn-f{padding:14px;display:grid;gap:10px;font-size:15px;line-height:1.5}.cn-f textarea{width:100%;min-height:110px}`;
    document.head.appendChild(s); }
  const seg = (L, on, act, cl) => `<div class="cn-seg ${cl || ""}">${L.map((t, i) => `<button type="button" class="${(Array.isArray(on) ? on.includes(t) : on === t) ? "on" : ""}" aria-pressed="${(Array.isArray(on) ? on.includes(t) : on === t)}" data-cn="${act}:${i}">${h(t)}</button>`).join("")}</div>`;
  const badge = th => THEMES[th] ? `<span class="cn-m" style="background:var(--${th}-c);color:var(--${th})">${h(THEMES[th].nom)}</span>` : "";
  const wodCarte = o => `<div class="cn-rec"><div class="ligne" style="justify-content:space-between"><b>${h(o.wod.titre || "WOD")} · ${h((FORMATS[o.wod.format] || {}).nom || "")}</b>${badge(o.wod.theme)}</div>
    <div class="cn-g" style="margin-top:6px"><div><span>Temps de travail</span><b>${o.res.duree ? mmssL(o.res.duree) : "—"}</b></div><div><span>Ressenti</span><b>${o.res.rpe != null ? h(rpeT(o.res.rpe, o.res.ech)) : "—"}</b></div>
    <div><span>FC de fin</span><b>${o.res.fc || "—"}</b></div><div><span>Rep / no rep</span><b>${total(o)}</b></div></div>
    <small>${h((o.texte || {}).tete || "")} · résultat : <b>${h(o.res.score || "—")}</b>${o.res.rpe != null ? ` · ressenti ${h(rpeT(o.res.rpe, o.res.ech))}` : ""}${o.res.fcav ? ` · FC avant ${o.res.fcav}` : ""}${o.res.fcmi ? ` · FC mi-WOD ${o.res.fcmi}` : ""}${o.res.fc ? ` · FC fin ${o.res.fc}` : ""}</small>${o.res.zone ? CTP.zoneMsg(o.res.zone, o.wod.theme) : ""}
    ${(o.res.cpt || []).length ? `<small>Observateur : ${o.res.cpt.map(x => `${h(x.ex)} ${x.rep} ✓ / ${x.no} ✗`).join(" · ")}</small>` : ""}${CTP.parTxt(o.res)}
    ${o.res.duo ? `<small>Athlète ${h(o.res.duo.ath)} · coach ${h(o.res.duo.coach)}${(o.res.duo.paser || []).length ? ` · erreurs vues : ${o.res.duo.paser.map(x => `${h(x.ex)} ${x.l}×${x.n}`).join(", ")}` : ""}${o.res.duo.rpeCoach != null && o.res.rpe != null ? ` · ressenti estimé ${h(rpeT(o.res.duo.rpeCoach, o.res.ech))} (déclaré ${o.res.rpe}, écart ${Math.abs(o.res.duo.rpeCoach - o.res.rpe)})` : ""}</small>` : ""}
    ${o.res.comm ? `<small>« ${h(o.res.comm)} »</small>` : ""}<button type="button" class="btn clair petit" style="margin-top:6px;padding:6px 10px;justify-self:start" data-refaire="${o.u}">↻ Refaire ce WOD</button></div>`;
  const recapHtml = (d, W, x) => { const r = recap(W); return `<div class="cn-rec"><div class="ligne" style="justify-content:space-between"><b>Leçon ${num(d)} · ${h(dateFR(d))}</b>${x ? `<button type="button" class="cn-lk" data-cn="recx:${d}" aria-label="Fermer le récapitulatif">✕ Fermer</button>` : ""}</div>
    <div><b>Mobile :</b> ${h(r.mob.join(", ") || "—")}</div><div><b>Méthode :</b> ${h(r.met.join(", ") || "—")}</div><div><b>Exercices :</b> ${h(r.ex.join(", ") || "—")}</div><small>${h(avec(W))}</small></div>`; };
  const retourHtml = (d, lecture) => { const r = cr(d) || { ret: [] }; if (lecture) return r.ret.length || r.reg ? `<div class="cn-rec">${r.ret.length ? `<div><b>Mon retour :</b> ${h(r.ret.join(", "))}</div>` : ""}${r.reg ? `<div><b>Pour la fois suivante :</b> ${h(projTxt(r))}</div>` : ""}</div>` : "";
    return `<b>Mon retour</b>${seg(RET(), r.ret || [], "ret")}<b>La prochaine fois, je change un seul réglage</b>${seg(REG, r.reg || "", "reg")}${r.reg ? seg(SENSR, r.sens || "", "sens") + "<b>Parce que</b>" + seg(PQ(), r.pq || "", "pq") : ""}`; };

  function vLecons() { const t = auj(), W = mesW(), auJ = W.filter(o => o.date === t), D = uniq(W.map(o => o.date)).filter(d => d < t).sort(), prec = D[D.length - 1], rp = prec ? cr(prec) : null, DJ = jours().filter(d => d < t && (D.includes(d) || blocsDe(d).length));
    let V = {}, K = []; try { V = verrou(); K = jwChaine(); } catch (e) {} const faits = (() => { try { return jwFaits(); } catch (e) { return []; } })();
    const blocs = K.filter(x => x.l && !x.l.sit), plan = blocs.length ? `<b>Prévu par l'enseignant</b><div class="cn-l">${blocs.map(x => `<div><span><b>${h(x.l.echauf ? "Échauffement" : x.l.cre ? "Je crée mon WOD" : (x.l.titre || "WOD"))}</b><small>${h((FORMATS[x.l.format] || {}).nom || "")}${faits.includes(K.indexOf(x)) ? " · fait" : ""}</small></span>${x.l.echauf || x.l.cre ? "" : badge(x.l.theme)}</div>`).join("")}</div><button type="button" class="btn ct plein" data-cn="go:lecon">Ouvrir ma leçon</button>`
      : `<small>${V.forme && V.J ? "Aujourd'hui, tu construis ton WOD avec la forme demandée par l'enseignant." : "Pas de WOD envoyé par l'enseignant pour l'instant."}</small><button type="button" class="btn ct plein" data-cn="go:lecon">Créer mon WOD</button>`;
    return `<div class="cn-h">Aujourd'hui</div><div class="cn-c"><div class="ligne" style="justify-content:space-between"><b style="font-size:20px">Leçon ${num(t) || jours().length + 1}</b><span class="petit doux">${h(dateFR(t))}</span></div>
      ${rp && rp.reg ? `<div class="cn-proj"><b>Ma projection de la leçon ${num(prec)} :</b> ${h(projTxt(rp))}.</div>` : ""}
      ${prec && LS.get("cnrec", "") !== prec ? `<b>La dernière fois</b>${recapHtml(prec, W.filter(o => o.date === prec), 1)}` : ""}
      ${plan}${auJ.length ? `<b>Ce que j'ai fait aujourd'hui</b>${auJ.map(wodCarte).join("")}${retourHtml(t)}` : ""}</div>
      <div class="cn-h">Mes leçons passées</div>${DJ.length ? `<div class="cn-l">${DJ.slice().reverse().map(d => { const X = W.filter(o => o.date === d), B = blocsDe(d), r = recap(X), k = cr(d), manque = B.some((l, i) => !dejaFait(l, i, X));
        return `<button type="button" data-cn="jour:${d}"><span><b>Leçon ${num(d)}</b> <span class="petit doux">· ${h(dateFR(d))}${X.length ? " · " + h(avec(X)) : ""}</span><small>${X.length ? h(r.met.join(", ")) + " · " + h(r.mob.join(", ")) + (k && k.reg ? " · projection notée" : "") : "Prévu : " + h(uniq(B.map(l => (FORMATS[l.format] || {}).nom)).join(", "))}${manque ? " · à reporter depuis ton carnet papier" : ""}</small></span><span class="cn-lk" style="display:flex;align-items:center">${manque ? "Reporter" : "Ouvrir"}</span></button>`; }).join("")}</div>` : `<p class="cn-p" style="margin-top:0">Pas encore de leçon terminée. Elles se rangeront ici.</p>`}<button type="button" class="btn clair plein" data-cn="pap" style="margin-top:10px">＋ Ajouter une leçon de mon carnet papier</button>${S.lecons && S.lecons.length ? `<div class="cn-h">Mes WOD enregistrés</div><div id="cnMesL"></div>` : ""}`; }

  function grille() { const W = mesW(), J = jours().slice(-10), E = uniq([].concat(...W.map(o => (o.wod.items || []).map(i => i.exId)))).map(exParId).filter(Boolean), ch = [];
    const L = E.map(e => { let p = null; return { e, c: J.map(d => { let v = null; W.filter(o => o.date === d).forEach(o => (o.wod.items || []).forEach(i => { if (i.exId === e.id) v = Math.max(v || 0, +i.niv || 1); })); const up = v != null && p != null && v > p; if (up) ch.push([e, p, v, d]); if (v != null) p = v; return { v, up }; }), der: p }; });
    return { J, L, ch }; }
  function vNiveaux() { const G = grille(); if (!G.L.length) return `<div class="cn-h">Mon niveau par exercice</div><p class="cn-p" style="margin-top:0">Le tableau se remplit tout seul dès ton premier WOD terminé.</p>`;
    return `<div class="cn-h">Mon niveau par exercice</div><p class="cn-p">Rempli tout seul : le niveau le plus haut choisi dans tes WOD, leçon par leçon.</p>
      <div class="cn-l" style="overflow-x:auto"><table class="cn-t"><thead><tr><th scope="col">Exercice</th>${G.J.map(d => `<th scope="col">L${num(d)}</th>`).join("")}</tr></thead><tbody>${G.L.map(x => `<tr><th scope="row"><button type="button" data-cn="fiche:${h(x.e.id)}:${x.der || 1}">${h(x.e.en || x.e.fr)}</button></th>${x.c.map(c => `<td class="${c.up ? "up" : ""}">${c.v == null ? "–" : "N" + c.v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="cn-p" style="margin-top:8px">Case verte : niveau gagné. « – » : exercice non fait ce jour-là. Touche un exercice pour revoir sa fiche.</p>
      <div class="cn-h">Ce qui a changé</div>${G.ch.length ? `<div class="cn-l">${G.ch.slice().reverse().map(([e, a, b, d]) => `<div><span><b>${h(e.en || e.fr)}</b><small>Niveau ${a} → niveau ${b} en leçon ${num(d)}</small></span></div>`).join("")}</div>` : `<p class="cn-p" style="margin-top:0">Pas encore de changement de niveau.</p>`}`; }

  const fmts = () => Object.keys(FORMATS).filter(k => { try { return CTP.fmtOn(k); } catch (e) { return true; } });
  function vReperes() { const age = FCT.age;
    return `<div class="cn-h">Mes trois mobiles</div><p class="cn-p">${age ? "Zones calculées avec ton âge (" + age + " ans)." : "Donne ton âge pour voir tes zones en battements."} <button type="button" class="cn-lk" data-cn="age" style="min-height:0">${age ? "Modifier" : "Donner mon âge"}</button></p>
      <div class="cn-l">${Object.keys(THEMES).map(k => `<button type="button" data-cn="mob:${k}"><span style="display:flex;gap:10px;align-items:center"><span class="cn-bar" style="background:var(--${k})"></span><span><b>${h(THEMES[k].nom)}</b> <span class="petit doux">· ${h(THEMES[k].fc)}</span><small>${h(THEMES[k].accroche)}</small></span></span><b style="white-space:nowrap;font-size:14px">${age ? h(zoneTxt(k)) : ""}</b></button>`).join("")}</div>
      <div class="cn-h">Observer mon partenaire : PASER</div><div class="cn-l">${BIB.PASER_F.map((p, i) => `<button type="button" data-cn="pas:${i}"><span style="display:flex;gap:12px;align-items:center"><span class="cn-pl">${p[0]}</span><span><b>${h(p[1])}</b><small>${h(p[3])}</small></span></span></button>`).join("")}</div>
      <div class="cn-h">Les méthodes</div><div class="cn-seg t3">${fmts().map(k => `<button type="button" data-cn="fmt:${k}">${h(FORMATS[k].nom)}</button>`).join("")}</div>
      <div class="cn-h">Bibliothèque</div><div class="cn-seg">${[["biblio", "Exercices"], ["wods", "WOD"], ["chrono", "Minuteurs"], ["etir", "Avant · après"]].map(([k, t]) => `<button type="button" data-cn="go:${k}" style="font-weight:700;min-height:56px">${t}</button>`).join("")}</div>`; }

  function vBilan() { const W = mesW(), moi = noms()[0], B = cb(), ath = uniq(W.filter(o => !o.res.duo || o.res.duo.ath === moi).map(o => o.date)).length, co = uniq(W.filter(o => o.res.duo && o.res.duo.coach === moi).map(o => o.date)).length;
    let test = ""; try { test = CTP.testEleve(W.slice().reverse()) || ""; } catch (e) {}
    return `${test ? `<div class="cn-h">Mon WOD test</div>${test}` : ""}<div class="cn-h">Ma séquence en chiffres</div><div class="cn-l"><div><b>Leçons avec un WOD terminé</b><span>${uniq(W.map(o => o.date)).length}</span></div><div><b>WOD terminés</b><span>${W.length}</span></div><div><b>Athlète</b><span>${ath} leçon(s)</span></div><div><b>Coach (PASER)</b><span>${co} leçon(s)</span></div></div>
      <div class="cn-h">Mon bilan de séquence</div><p class="cn-p">Trois réponses courtes, en fin de séquence.</p><div class="cn-l">${QUEST().map((q, i) => `<button type="button" data-cn="q:${i}"><span><b>${h(q)}</b><small>${h((B.q || [])[i] || "Pas encore répondu")}</small></span><span class="cn-lk" style="display:flex;align-items:center">${(B.q || [])[i] ? "Modifier" : "Répondre"}</span></button>`).join("")}</div>
      <button type="button" class="btn clair plein" data-cn="print" style="margin-top:14px">Imprimer mon carnet (A4)</button>`; }

  function vue() { css(); EDJ = auj(); const o = S.cn && TABS.some(x => x[0] === S.cn) ? S.cn : (S.cn = "lecons"), N = noms();
    $("#vue").innerHTML = `<div class="cn-tete"><div><div class="petit doux">Carnet d'entraînement · ${h(nomClasse())}</div><b>${h(N[0] || "")}</b>${N.length > 1 ? `<div class="petit doux">avec ${h(N.slice(1).join(", "))}</div>` : ""}</div><button type="button" class="cn-lk" data-cn="pasmoi">Ce n'est pas moi</button></div>
      <div class="cn-tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === o}" class="${k === o ? "on" : ""}" data-cn="tab:${k}">${t}</button>`).join("")}</div>
      <div id="cnCorps">${({ lecons: vLecons, niveaux: vNiveaux, reperes: vReperes, bilan: vBilan })[o]()}</div>`;
    /* la liste « Mes WOD enregistrés » de l'ancien carnet reste, telle quelle */
    if ($("#cnMesL")) { const v = $("#vue"), html = v.innerHTML; try { vueMesLecons(); const liste = v.innerHTML.replace(/<h2>.*?<\/h2>/, ""); v.innerHTML = html; $("#cnMesL").innerHTML = liste; } catch (e) { v.innerHTML = html; } } }

  /* fenêtre (au-dessus de tout : .voile de la page) */
  const fen = (titre, sous, corps) => { $("#calque").innerHTML = `<div class="voile" data-act="fermer-fond"><div class="feuille"><div class="tete"><div class="t"><div class="en">${h(titre)}</div><div class="doux">${h(sous || "")}</div></div><button class="fermer" data-act="fermer" aria-label="Fermer">✕</button></div><div class="cn-f">${corps}</div></div></div>`; };
  const ligne = (t, v) => v ? `<div><b>${t}</b><br>${h(v)}</div>` : "";
  function fenJour(d) { const W = mesW().filter(o => o.date === d), B = blocsDe(d), reste = B.map((l, i) => [l, i]).filter(([l, i]) => !dejaFait(l, i, W)); EDJ = d;
    fen("Leçon " + num(d), dateFR(d), (W.length ? recapHtml(d, W) + W.map(wodCarte).join("") : "")
      + (reste.length ? `<b>Prévu par l'enseignant${W.length ? ", pas encore dans mon carnet" : ""}</b><div class="cn-l">${reste.map(([l, i]) => `<div><span><b>${h(l.titre || "WOD")} · ${h((FORMATS[l.format] || {}).nom || "")}</b><small>${h((l.items || []).map(it => { const e = exParId(it.exId); return e ? (e.en || e.fr) : ""; }).filter(Boolean).join(", "))}</small></span><button type="button" class="btn ct petit" data-cn="rep:${d}:${i}">Reporter ce que j'ai fait</button></div>`).join("")}</div><small>Tu avais un carnet papier ? Recopie ici ce que tu avais noté.</small>` : "")
      + (W.length ? retourHtml(d) : "")); }
  /* ✍ report du carnet papier : niveau par exercice, résultat, temps, FC, ressenti d'une leçon passée */
  function lireRep() { if (!RP) return; const g = id => { const x = document.getElementById(id); return x ? x.value : ""; }; if (document.getElementById("cnRs")) { RP.sc = g("cnRs").trim(); RP.du = +String(g("cnRd")).replace(",", ".") || 0; RP.fc = +g("cnRf") || 0; } }
  /* ＋ une leçon de son carnet papier que l'enseignant n'a pas enregistrée : jour, mobile, méthode, exercices, puis le même report */
  function fenPap() { const t = Date.now(), J = []; for (let i = 1; J.length < 24; i++) { const d = new Date(t - i * 864e5); if (d.getDay() % 6 === 0) continue; J.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
    let F = []; try { F = formesDe(PA.th, PA.fm); } catch (e) { F = fmts(); } if (!F.includes(PA.fm)) PA.fm = F[0];
    fen("Une leçon de mon carnet papier", "Ce que j'avais fait ce jour-là", `<b>Quel jour ?</b><div class="cn-seg" style="grid-template-columns:repeat(4,minmax(0,1fr))">${J.map(d => `<button type="button" class="${PA.d === d ? "on" : ""}" data-cn="pad:${d}">${h(dateFR(d))}</button>`).join("")}</div>
      <b>Mon mobile</b><div class="cn-seg t3">${Object.keys(THEMES).map(k => `<button type="button" class="${PA.th === k ? "on" : ""}" data-cn="pat:${k}">${h(THEMES[k].nom)}</button>`).join("")}</div>
      <b>Ma méthode</b><div class="cn-seg t3">${F.map(k => `<button type="button" class="${PA.fm === k ? "on" : ""}" data-cn="paf:${k}">${h(FORMATS[k].nom)}</button>`).join("")}</div>
      <b>Mes exercices</b><small>${PA.ids.length ? h(PA.ids.map(id => { const e = exParId(id); return e ? (e.en || e.fr) : ""; }).filter(Boolean).join(", ")) : "Aucun pour l'instant."}</small><button type="button" class="btn clair plein" data-cn="pax">Choisir mes exercices</button>
      <button type="button" class="btn ct plein" data-cn="paok">Continuer</button>`); }
  function fenRep() { const l = RP && (RP.l || blocsDe(RP.d)[RP.i]); if (!l) return fermer(); const E = ech() === "borg", V = E ? Array.from({ length: 15 }, (_, k) => k + 6) : Array.from({ length: 11 }, (_, k) => k);
    fen("Reporter mon carnet papier", "Leçon " + num(RP.d) + " · " + (l.titre || "WOD") + " · " + ((FORMATS[l.format] || {}).nom || ""),
      `<b>Mon niveau sur chaque exercice</b>` + l.items.map((it, k) => { const e = exParId(it.exId); if (!e) return ""; const n = (e.niveaux || []).length || 1; return `<div><small>${h(e.en || e.fr)}</small><div class="cn-seg" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${Array.from({ length: n }, (_, j) => `<button type="button" class="${(RP.niv[k] || it.niv) === j + 1 ? "on" : ""}" data-cn="rpn:${k}:${j + 1}">N${j + 1}</button>`).join("")}</div></div>`; }).join("")
      + `<b>Mon résultat</b><input type="text" id="cnRs" data-clavier maxlength="40" placeholder="ex. 4 tours + 12, ou 6:30" value="${h(RP.sc || "")}">
      <div class="cn-g"><div><span>Temps de travail (min)</span><input type="number" id="cnRd" min="0" max="90" value="${RP.du || ""}"></div><div><span>FC de fin</span><input type="number" id="cnRf" min="40" max="230" value="${RP.fc || ""}"></div></div>
      <b>Mon ressenti (${E ? "Borg, 6 à 20" : "0 à 10"})</b><div class="cn-seg" style="grid-template-columns:repeat(${E ? 5 : 6},minmax(0,1fr))">${V.map(v => `<button type="button" class="${RP.rpe === v ? "on" : ""}" data-cn="rpr:${v}">${v}</button>`).join("")}</div>
      <button type="button" class="btn ct plein" data-cn="rpok">Enregistrer dans mon carnet</button>`); }
  function repOk() { lireRep(); const l0 = RP.l || blocsDe(RP.d)[RP.i]; if (!l0) return fermer(); const l = JSON.parse(JSON.stringify(l0)); delete l.suite; l.items.forEach((it, k) => { if (RP.niv[k]) it.niv = RP.niv[k]; });
    stPut("w|rp" + RP.d.replace(/-/g, "") + (RP.l ? "p" + Date.now().toString(36) : RP.i) + cle(), { c: nomClasse(), date: RP.d, noms: noms(), wod: l, texte: texteWod(l), res: { cpt: [], score: RP.sc || "reporté du carnet papier", duree: RP.du ? Math.round(RP.du * 60) : null, rpe: RP.rpe, ech: ech(), fc: RP.fc || null, comm: "", report: 1, ...(RP.l ? {} : { rpi: RP.i }) } });
    const d = RP.d; RP = null; toast("Reporté dans ton carnet"); vue(); fenJour(d); }

  /* ===== enseignant : leçon déjà faite (reconstruire le carnet), prénoms pris, carnet à imprimer ===== */
  function profHtml() { const c = nomClasse(); if (!c) return `<p class="cn-p">Choisis une classe pour reconstruire une leçon ou imprimer le carnet.</p>`; const P = stItems("p|" + c + "|" + auj() + "|").map(x => x[1]), H = stItems("hl|" + c + "|" + auj() + "|").map(x => x[1]);
    css(); return `<div class="cn-seg" style="margin:0 0 12px"><button type="button" data-cn="faite" style="font-weight:700">＋ Leçon déjà faite (carnet des élèves)</button><button type="button" data-cn="vierge" style="font-weight:700">🖨 Carnet à imprimer</button></div>
      ${P.length ? `<div class="cn-h" style="margin-top:0">Prénoms pris aujourd'hui (un appui libère le prénom)</div><div class="cn-seg t3" style="margin-bottom:12px">${P.map((o, i) => `<button type="button" data-cn="lib:${i}">${h(o.n)} ✕</button>`).join("")}</div>` : ""}
      ${H.length ? `<p class="cn-p" style="margin:0 0 12px"><b>Hors liste aujourd'hui :</b> ${h(H.map(o => o.n).join(", "))}</p>` : ""}`; }
  function faite() { const c = nomClasse(), t = Date.now(), J = []; for (let i = 1; J.length < 40; i++) { const d = new Date(t - i * 864e5); if (d.getDay() % 6 === 0) continue; J.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
    css(); fen("Leçon déjà faite", c + " · elle apparaîtra dans le carnet de chaque élève", `<b>Quel jour ?</b><div class="cn-seg" style="grid-template-columns:repeat(4,minmax(0,1fr))">${J.map(d => `<button type="button" data-cn="fj:${d}">${h(dateFR(d))}${stLd().items["j|" + c + "|" + d] && !stLd().items["j|" + c + "|" + d].del ? " ✓" : ""}</button>`).join("")}</div><small>✓ : une leçon est déjà enregistrée ce jour-là. Ensuite, tu composes le ou les WOD faits ce jour-là : les élèves pourront y reporter leur carnet papier.</small>`); }
  function faiteJour(d) { const c = nomClasse(), id = "j|" + c + "|" + d, a = stLd().items[id], go = () => { fermer(); CTD.enchainer(a && !a.del && a.wod ? a.wod : null, r => { stPut(id, Object.assign({}, a && !a.del ? a : {}, { c, date: d, mode: "impose", wod: r, fait: 1 })); toast("Leçon du " + dateFR(d) + " enregistrée dans le carnet des élèves"); rendre(); }, { titre: "Leçon du " + dateFR(d) }); }; go(); }
  /* 🖨 Carnet à imprimer, façon livret (11/12/2026, « visuellement agréable et pratique », couleurs et sections comme le carnet papier de son collègue) :
     couverture et « qui je suis », zones de FC, mobiles, ressenti · PASER et méthodes · exercices niveau par niveau (ressources communes d'abord) ·
     mon niveau par exercice et mes rôles · une page par leçon · bilan. Une section = une page (impression en livret A5 possible depuis l'imprimante). */
  function vierge() { const c = nomClasse(), N = nbLecons(), t = auj(), E = S.fiches.exercices.filter(visibleEleve), JP = c ? jours().filter(d => d <= t && blocsDe(d).length) : [], nx = Math.max(3, ...E.map(e => (e.niveaux || []).length));
    const used = uniq([].concat(...JP.map(d => [].concat(...blocsDe(d).map(l => l.items.map(i => i.exId)))))).map(exParId).filter(Boolean), EN = (used.length ? used : E.filter(e => !e.materiel).slice(0, 10));
    const COL = { R: "#2F6FDB", M: "#8A3FD1", C: "#D93A3A" }, CLR = { R: "#E9F0FD", M: "#F3EAFC", C: "#FDEAEA" }, borg = ech() === "borg", EC = borg ? BORG : DIX;
    const lignes = n => `<div class="lg"></div>`.repeat(n), cases = L => L.map(x => `<span class="cz"><i></i>${h(x)}</span>`).join(""), zones = `<span class="zn">${Object.keys(THEMES).map(k => `<b style="border-color:${COL[k]};color:${COL[k]}">${k}</b>`).join("")}</span>`;
    const tete = (num, sur, titre) => `<div class="bd"><strong>${h(titre)}</strong><span>${h(sur)}</span></div>`, sec = x => `<h2>${h(x)}</h2>`;
    const lecon = i => { const d = JP[i], B = d ? blocsDe(d) : [];
      const wods = B.length ? B.map(l => `<tr><td><b>${h(l.titre || "WOD")}</b><br>${h((FORMATS[l.format] || {}).nom || "")}<br><span style="color:${COL[l.theme] || "#000"}">${h((THEMES[l.theme] || {}).nom || "")}</span></td><td>${l.items.map(it => { const e = exParId(it.exId); return e ? `${h(e.en || e.fr)} <span class="nv">N __</span>` : ""; }).join("<br>")}</td><td></td><td></td></tr>`).join("") : `<tr class="vide"><td></td><td></td><td></td><td></td></tr>`.repeat(2);
      return `<section class="pg"><table class="lh"><tr><td class="ln">Leçon ${i + 1}</td><td>Date : ${d ? h(dateFR(d)) : ""}</td><td>Avec :</td><td style="width:21%">FC de repos :</td></tr></table>
        <div class="li">Mes rôles aujourd'hui : ${cases(["Athlète", "Coach (PASER)", "Juge (rep / no rep)"])}</div>
        <div class="enc"><b>Ma projection de la leçon précédente :</b> ${i ? "" : "(première leçon : rien à reporter)"}</div>
        ${sec("Mon WOD")}<table><tr><th style="width:24%">WOD · méthode · mobile</th><th>Exercices et niveau choisi</th><th style="width:20%">Mes répétitions, mes tours</th><th style="width:14%">Résultat</th></tr>${wods}</table>
        ${sec("Mon ressenti")}<table><tr><th style="width:20%">À la fin de</th><th>Temps de travail</th><th>FC (bpm)</th><th>Ressenti (${borg ? "6 à 20" : "0 à 10"})</th><th style="width:16%">Rep / no rep</th><th style="width:16%">Ma zone</th></tr>${["WOD 1", "WOD 2"].map(x => `<tr class="mi"><td class="g">${x}</td><td></td><td></td><td></td><td></td><td>${zones}</td></tr>`).join("")}</table>
        ${sec("Mon retour")}<div class="li">${cases(RET())}</div>
        ${sec("La prochaine fois, je change un seul réglage")}<div class="li">${cases(REG)} &nbsp;→&nbsp; ${cases(SENSR)}</div><div class="li"><b>Parce que :</b> ${cases(PQ())}</div>
        ${sec("Le conseil de mon coach")}${lignes(2)}
        ${sec("Mon bilan : ce que je retiens de cette leçon")}${lignes(4)}</section>`; };
    const grp = (() => { try { return BIB.muscles(E); } catch (e) { return [["Exercices", E]]; } })();
    const corps = `<section class="pg"><div class="cv"><small>EPS · CA5</small><h1>Mon carnet d'entraînement<br><span>Cross-training</span></h1><p>${N} leçons · je m'entraîne, j'observe, je régule</p></div>
        ${sec("Qui je suis")}<table class="qui"><tr><td class="g">Nom, prénom</td><td></td></tr><tr><td class="g">Classe</td><td></td></tr><tr><td class="g">Âge</td><td></td></tr><tr><td class="g">Mon binôme</td><td></td></tr></table>
        ${sec("Ma fréquence cardiaque et mes trois zones")}<div class="li">Je calcule ma FC max avec l'outil « Zones et pouls » de l'appli, puis je note mes zones. Pouls : 2 doigts sur le cou ou le poignet, je compte 30 s et je multiplie par 2.</div>
        <table class="fc"><tr><th>FC de repos</th><th>Ma FC max</th>${Object.keys(THEMES).map(k => `<th style="background:${COL[k]}">${h(THEMES[k].nom)}<br>${h(THEMES[k].fc)}</th>`).join("")}</tr><tr class="mi"><td></td><td></td>${Object.keys(THEMES).map(() => `<td>de ...... à ...... bpm</td>`).join("")}</tr></table>
        <div class="mob">${Object.keys(THEMES).map(k => `<div style="background:${CLR[k]};border-left:5px solid ${COL[k]}"><b style="color:${COL[k]}">${h(THEMES[k].nom)}</b><em>${h(THEMES[k].accroche)}</em><span>${h(THEMES[k].repere)}</span><span>Je surveille : ${h(THEMES[k].indic)}</span></div>`).join("")}</div>
        ${sec("Mon ressenti (" + (borg ? "échelle de Borg, 6 à 20" : "0 à 10") + ")")}<table class="rs"><tr>${Object.keys(EC).map(k => `<th>${k}</th>`).join("")}</tr><tr>${Object.keys(EC).map(k => `<td>${h(EC[k])}</td>`).join("")}</tr></table></section>
      <section class="pg">${tete("★", "Mes repères", "Observer et s'entraîner")}
        ${sec("Observer mon partenaire : PASER")}<table>${BIB.PASER_F.map(p => `<tr><td class="pl" style="background:${p[2]}">${p[0]}</td><td class="g" style="width:17%">${h(p[1])}</td><td><b>${h(p[3])}</b><br>${h(p[4])}</td><td style="width:30%">À repérer : ${h(p[5])}</td></tr>`).join("")}</table>
        ${sec("Les méthodes")}<table>${fmts().map(k => `<tr><td class="g" style="width:17%">${h(FORMATS[k].nom)}</td><td>${h(SENS[k] || FORMATS[k].fr)}</td><td style="width:22%">${h(Object.keys(THEMES).filter(x => (THEMES[x].formats || []).includes(k)).map(x => THEMES[x].nom).join(", "))}</td></tr>`).join("")}</table>
        <div class="enc"><b>Une répétition compte seulement si elle est valable :</b> la technique avant la vitesse. Un NO REP ne compte pas et se refait.</div></section>
      <section class="pg">${tete("▦", "Ressources", "Les exercices, niveau par niveau")}${grp.map(([titre, G]) => { const ng = Math.max(3, ...G.map(e => (e.niveaux || []).length)); return `<div class="gr">${sec(titre)}<table class="ex${G.length > 12 ? " d2" : G.length > 8 ? " d1" : ""}"><thead><tr><th style="width:16%">Exercice</th>${Array.from({ length: ng }, (_, i) => `<th>Niveau ${i + 1}</th>`).join("")}</tr></thead>${G.map(e => `<tr><td class="g"><b>${h(e.en || e.fr)}</b>${e.fr && e.fr !== e.en ? "<br>" + h(e.fr) : ""}</td>${Array.from({ length: ng }, (_, i) => { const n = (e.niveaux || [])[i]; return n ? `<td><b>${h(n.nom || "")}</b>${G.length > 12 ? "" : "<br>" + h(n.consigne || "")}<br><span class="okc">✓ ${h(n.rep || "")}</span></td>` : "<td></td>"; }).join("")}</tr>`).join("")}</table>${G.length > 12 ? `<div class="li" style="font-size:10px">Groupe très fourni : seuls le nom du niveau et le critère de réussite (✓) sont rappelés ; la consigne complète est dans l'appli.</div>` : ""}</div>`; }).join("")}</section>
      <section class="pg">${tete("↗", "Mon suivi", "Mes niveaux et mes rôles")}
        ${sec("Mon niveau par exercice")}<div class="li">À chaque leçon, je note le niveau (1, 2, 3…) que je tiens avec des répétitions valables.</div><table class="nvx"><tr><th style="width:30%">Exercice</th>${Array.from({ length: N }, (_, i) => `<th>L${i + 1}</th>`).join("")}</tr>${EN.map(e => `<tr class="mi"><td class="g">${h(e.en || e.fr)}</td>${"<td></td>".repeat(N)}</tr>`).join("")}${`<tr class="mi"><td class="g"></td>${"<td></td>".repeat(N)}</tr>`.repeat(6)}</table>
        ${sec("Les rôles que j'ai tenus")}<table class="nvx"><tr><th style="width:30%">Rôle</th>${Array.from({ length: N }, (_, i) => `<th>L${i + 1}</th>`).join("")}</tr>${["Athlète", "Coach (PASER)", "Juge (rep / no rep)", "Chronométreur"].map(r => `<tr class="mi"><td class="g">${r}</td>${"<td></td>".repeat(N)}</tr>`).join("")}</table></section>
      ${Array.from({ length: N }, (_, i) => lecon(i)).join("")}
      <section class="pg">${tete("✓", "Fin de séquence", "Mon bilan")}
        ${sec("L'évolution de mon WOD")}<table><tr><th style="width:26%">Version</th><th>Leçon</th><th>Résultat</th><th>FC de fin</th><th style="width:18%">Zone atteinte</th></tr>${["1 · premier essai", "2 · ajustée", "3 · évaluation"].map(x => `<tr class="mi"><td class="g">${x}</td><td></td><td></td><td></td><td>${zones}</td></tr>`).join("")}</table>
        ${QUEST().map(q => `${sec(q)}${lignes(3)}`).join("")}</section>`;
    cadre(corps, "Carnet d'entraînement à imprimer", `*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font-size:13px;color:#14171C}.pg{break-after:page;padding-bottom:4px}.pg:last-child{break-after:auto}
      .cv{background:#14171C;color:#fff;padding:24px 26px;margin-bottom:6px;border-bottom:6px solid #4D7C0F}.cv small{letter-spacing:.14em;color:#A9AEB8;font-size:11px;text-transform:uppercase}.cv h1{font-size:34px;line-height:1.1;margin:8px 0 6px}.cv h1 span{font-weight:400}.cv p{margin:0;color:#D5D8DE;font-size:14px}
      .bd{display:flex;justify-content:space-between;align-items:baseline;background:#14171C;color:#fff;padding:7px 12px;margin-bottom:8px}.bd strong{font-size:17px}.bd span{font-size:12px;color:#D5D8DE}
      .lh{margin-bottom:6px}.lh td{height:34px;border:1.5px solid #14171C;font-size:13px;vertical-align:middle}.lh td.ln{background:#14171C;color:#fff;font-weight:800;font-size:17px;width:19%}.gr{break-inside:avoid}.ex.d1{font-size:9.2px;line-height:1.25}.ex.d1 td{padding:3px 5px}.ex.d2{font-size:9.2px;line-height:1.25}.ex.d2 td{padding:3px 5px}
      h2{font-size:13.5px;font-weight:800;border-bottom:1.5px solid #14171C;padding-bottom:2px;margin:13px 0 6px}
      table{margin:0 0 6px}th{background:#2C3644;color:#fff;font-size:11.5px;text-align:center;border-color:#2C3644}td{border-color:#9AA3B2}td.g{background:#EEF1F6;font-weight:700}tr.mi td{height:38px}tr.vide td{height:112px}
      .qui td{height:40px}.qui td.g{width:24%}.fc td{text-align:center;color:#5F646C;height:44px}.fc th{padding:8px 4px}.rs th,.rs td{text-align:center;font-size:10.5px;padding:4px 2px}.rs td{height:auto}
      .mob{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.mob div{padding:8px 10px;display:grid;gap:2px;font-size:11.5px}.mob b{font-size:14px}.mob em{font-style:normal;font-weight:700}
      .li{margin:5px 0;line-height:1.7}.enc{border:1.5px solid #14171C;padding:8px 10px;margin:8px 0;min-height:36px}.lg{border-bottom:1px dotted #777;height:26px}
      .cz{display:inline-flex;align-items:center;gap:5px;margin-right:14px;white-space:nowrap}.cz i{width:12px;height:12px;border:1.5px solid #14171C;display:inline-block}
      .zn b{display:inline-flex;width:20px;height:20px;border:2px solid;align-items:center;justify-content:center;font-size:10px;margin-right:4px}
      td.pl{width:34px;text-align:center;font-weight:800;font-size:17px;color:#14171C}.nv{color:#5F646C;float:right}.ex{font-size:10px;table-layout:fixed}.ex th{font-size:10.5px}.okc{color:#2F4D09}.nvx td{text-align:center}.nvx td.g{text-align:left}tr{break-inside:avoid}h2{break-after:avoid}`); }
  function cadre(corps, titre, plus) { let f = document.getElementById("cnImp"); if (f) f.remove(); f = document.createElement("iframe"); f.id = "cnImp"; f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:10px;height:10px;border:0"; document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${h(titre)}</title><style>@page{size:A4;margin:12mm}body{font:12px/1.4 system-ui,sans-serif;color:#000;margin:0}table{width:100%;border-collapse:collapse;margin:6px 0 12px}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:12px 0 4px}${plus || ""}</style></head><body>${corps}</body></html>`); d.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast("Impression impossible sur cet appareil"); } }, 300); }
  function fenMob(k) { const T = THEMES[k]; fen(T.nom, T.accroche, ligne("Zone de fréquence cardiaque", T.fc + (FCT.age ? " · " + zoneTxt(k) : "")) + ligne("Mon repère", T.repere) + ligne("Ce que je surveille", T.indic) + ligne("Méthodes conseillées", (T.formats || []).filter(f => FORMATS[f]).map(f => FORMATS[f].nom).join(", ")) + `<button type="button" class="btn clair plein" data-cn="go:mobiles">Voir la fiche complète des mobiles</button>`); }
  function fenPas(i) { const p = BIB.PASER_F[i]; fen(p[0] + " · " + p[1], p[3], ligne("Ce que je regarde", p[4]) + ligne("Les erreurs à repérer", p[5]) + ligne("Ce que je peux dire", p[6])); }
  function fenFmt(k) { const F = FORMATS[k]; fen(F.nom, F.fr, ligne("Ce que ça veut dire", SENS[k]) + ligne("Réglages de départ", (F.p || []).map(([, l, v]) => l.replace(/ \(.*\)/, "") + " " + v).join(" · ")) + ligne("Pour quel mobile", Object.keys(THEMES).filter(t => (THEMES[t].formats || []).includes(k)).map(t => THEMES[t].nom).join(", "))); }
  function fenQ(i) { fen(QUEST()[i], "Mon bilan de séquence", `<textarea id="cnQ" maxlength="300" placeholder="Ta réponse, en une ou deux phrases">${h((cb().q || [])[i] || "")}</textarea><button type="button" class="btn ct plein" data-cn="qok:${i}">Enregistrer</button>`); }
  function imprimer() { const W = mesW(), G = grille(), B = cb(), D = uniq(W.map(o => o.date)); 
    const corps = `<h1>Carnet d'entraînement · cross-training</h1><div>${h(noms().join(", "))} · ${h(nomClasse())}</div><h2>Mes leçons</h2><table><tr><th>Leçon</th><th>WOD</th><th>Résultat</th><th>Temps</th><th>Ressenti</th><th>FC</th><th>Retour et projection</th></tr>${D.map(d => { const X = W.filter(o => o.date === d), r = cr(d); return X.map((o, i) => `<tr>${i ? "" : `<td rowspan="${X.length}">${num(d)} · ${h(dateFR(d))}<br>${h(avec(X))}</td>`}<td>${h(o.wod.titre || "WOD")} · ${h((FORMATS[o.wod.format] || {}).nom || "")} · ${h((THEMES[o.wod.theme] || {}).nom || "")}</td><td>${h(o.res.score || "")}<br>${total(o)}</td><td>${o.res.duree ? mmssL(o.res.duree) : ""}</td><td>${o.res.rpe != null ? h(rpeT(o.res.rpe, o.res.ech)) : ""}</td><td>${o.res.fc || ""}</td>${i ? "" : `<td rowspan="${X.length}">${r ? h((r.ret || []).join(", ")) + (r.reg ? "<br>Prochaine fois : " + h(projTxt(r)) : "") : ""}</td>`}</tr>`).join(""); }).join("")}</table>
      <h2>Mes niveaux</h2><table><tr><th>Exercice</th>${G.J.map(d => `<th>L${num(d)}</th>`).join("")}</tr>${G.L.map(x => `<tr><td>${h(x.e.en || x.e.fr)}</td>${x.c.map(c => `<td>${c.v == null ? "" : "N" + c.v}</td>`).join("")}</tr>`).join("")}</table>
      <h2>Mon bilan</h2><table>${QUEST().map((q, i) => `<tr><th>${h(q)}</th><td>${h((B.q || [])[i] || "")}</td></tr>`).join("")}</table>`;
    cadre(corps, "Carnet d'entraînement"); /* page à part dans un cadre : jamais window.print() sur l'écran de l'appli */ }

  /* « Ce n'est pas moi » : toujours une confirmation (demande de l'enseignant, pour éviter les erreurs) */
  function pasMoi(apres) { const ok = () => { presence(noms(), 0); S.choixGroupe = { mode: "", noms: [] }; if (S.groupe) { S.groupe = null; SS.del("groupe"); } apres ? apres() : aller("groupe"); };
    (window.epsConfirm ? epsConfirm("Tu vas revenir à la liste des prénoms.", { titre: "Ce n'est pas toi ?", oui: "Oui, changer de prénom", non: "Non, je reste" }) : Promise.resolve(confirm("Revenir à la liste des prénoms ?"))).then(v => { if (v) ok(); }); }

  document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-cn]"); if (!b) return; const [a, v, w] = b.dataset.cn.split(":"), t = EDJ || auj(), redess = () => { vue(); if (t !== auj()) fenJour(t); };
    if (a === "tab") { S.cn = v; vue(); scrollTo(0, 0); }
    else if (a === "pasmoi") pasMoi();
    else if (a === "go") { fermer(); if (v === "etir") S.hub = S.hub || "echauf"; aller(v); }
    else if (a === "recx") { LS.set("cnrec", b.dataset.cn.slice(5)); vue(); }
    else if (a === "jour") fenJour(b.dataset.cn.slice(5));
    else if (a === "rep") { RP = { d: v, i: +w, niv: [], rpe: null }; fenRep(); }
    else if (a === "pap") { PA = { d: "", th: "R", fm: "", ids: [] }; fenPap(); }
    else if (a === "pad") { PA.d = v; fenPap(); } else if (a === "pat") { PA.th = v; fenPap(); } else if (a === "paf") { PA.fm = v; fenPap(); }
    else if (a === "pax") { BIB.choisirExs({ titre: "Mes exercices", th: PA.th }, ids => { PA.ids = (ids || []).filter(Boolean); fenPap(); }); }
    else if (a === "paok") { if (!PA.d) return toast("Choisis le jour"); if (!PA.ids.length) return toast("Choisis au moins un exercice");
      const l = Object.assign(nouvelleLecon(), { titre: "Carnet papier", theme: PA.th, format: PA.fm, params: {}, items: PA.ids.map(id => { const e = exParId(id) || {}; return { exId: id, niv: 1, qte: +e.qte || 10 }; }) }); RP = { d: PA.d, i: -1, l, niv: [], rpe: null }; PA = null; fenRep(); }
    else if (a === "rpn") { lireRep(); RP.niv[+v] = +w; fenRep(); }
    else if (a === "rpr") { lireRep(); RP.rpe = +v; fenRep(); }
    else if (a === "rpok") repOk();
    else if (a === "faite") faite(); else if (a === "fj") faiteJour(v); else if (a === "vierge") vierge();
    else if (a === "lib") { const o = stItems("p|" + nomClasse() + "|" + auj() + "|")[+v]; if (o) { stPut(o[0], Object.assign({}, o[1], { del: 1 })); rendre(); } }
    else if (a === "hl") { css(); fen("Mon prénom n'est pas dans la liste", "Ton enseignant sera prévenu", `<input type="text" id="cnHl" data-clavier maxlength="30" placeholder="Ton prénom et ton nom"><button type="button" class="btn ct plein" data-cn="hlok">Valider</button>`); }
    else if (a === "hlok") { const n = ($("#cnHl").value || "").trim(); if (n.length < 2) return toast("Écris ton prénom"); stPut("hl|" + nomClasse() + "|" + auj() + "|" + n, { c: nomClasse(), date: auj(), n }); S.choixGroupe = { mode: "", noms: [n] }; fermer(); vueGroupe(); }
    else if (a === "ret") { crSet(t, o => { const x = RET()[+v], i = (o.ret = o.ret || []).indexOf(x); i < 0 ? o.ret.push(x) : o.ret.splice(i, 1); }); redess(); }
    else if (a === "reg") { crSet(t, o => { o.reg = o.reg === REG[+v] ? "" : REG[+v]; }); redess(); }
    else if (a === "sens") { crSet(t, o => { o.sens = SENSR[+v]; }); redess(); }
    else if (a === "pq") { crSet(t, o => { o.pq = PQ()[+v]; }); redess(); toast("Projection notée : tu la retrouveras à la prochaine leçon"); }
    else if (a === "mob") fenMob(v); else if (a === "pas") fenPas(+v); else if (a === "fmt") fenFmt(v);
    else if (a === "fiche") ouvrirFiche(v, +w || 1);
    else if (a === "age") { try { ouvrirFC(); } catch (e) {} }
    else if (a === "q") fenQ(+v);
    else if (a === "qok") { const B = Object.assign({ c: nomClasse(), noms: noms(), q: [] }, cb()); B.q = (B.q || []).slice(); B.q[+v] = ($("#cnQ").value || "").trim(); B.noms = noms(); stPut(cbId(), B); fermer(); vue(); }
    else if (a === "print") imprimer();
  });
  window.CARN = { vue, pasMoi, pris, presence, entree, profHtml, faite, vierge, conflit };
})();
