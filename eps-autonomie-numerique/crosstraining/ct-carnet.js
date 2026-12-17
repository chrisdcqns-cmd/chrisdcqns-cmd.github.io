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
  const nbLecons = () => { try { return Math.max(1, Math.min(20, +EPSP.p({ id: "ct_carnet_lecons", sec: "Carnet d'entraînement", label: "Nombre de leçons du carnet à imprimer", type: "number", def: 10 }) || 10)); } catch (e) { return 10; } };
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
.cn-l>table.cn-t{display:table;padding:0;min-height:0}.cn-av th,.cn-av td{text-align:left;white-space:nowrap;padding:8px 10px}.cn-t{width:100%;border-collapse:collapse;font-size:13px;background:var(--carte)}.cn-t th,.cn-t td{padding:10px 4px;border-top:1px solid var(--ligne);text-align:center}.cn-t thead th{border-top:0;color:var(--doux);font-weight:600}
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
    ${(o.res.cpt || []).length ? `<small>Observateur : ${o.res.cpt.map(x => `${h(x.ex)} ${x.rep} ✓ / ${x.no} ✗`).join(" · ")}</small>` : ""}${o.res.duo && (o.res.duo.avis || []).length ? `<small>Retour du coach : ${o.res.duo.avis.map(a => `${h(a.ex)} → ${h(a.pr)}${a.ok === 1 ? " (accepté)" : a.ok === 0 ? " (refusé)" : ""}`).join(" · ")}</small>` : ""}${CTP.parTxt(o.res)}
    ${o.res.duo ? `<small>Athlète ${h(o.res.duo.ath)} · coach ${h(o.res.duo.coach)}${o.res.duo.disp?" (dispensé)":""}${o.res.duo.coach2?" · 2e observateur "+h(o.res.duo.coach2)+(((o.res.duo.paser2||[]).length)?" : "+o.res.duo.paser2.map(x=>h(x.ex)+" "+x.l+"×"+x.n).join(", "):""):""}${o.res.duo.greffe?" · "+h(o.res.duo.greffe.n)+(o.res.duo.greffe.disp?" coache aussi (dispensé)":" en même temps que "+h(o.res.duo.greffe.avec)+" ("+o.res.duo.greffe.role+")"):""}${(o.res.duo.paser || []).length ? ` · erreurs vues : ${o.res.duo.paser.map(x => `${h(x.ex)} ${x.l}×${x.n}`).join(", ")}` : ""}${o.res.duo.rpeCoach != null && o.res.rpe != null ? ` · ressenti estimé ${h(rpeT(o.res.duo.rpeCoach, o.res.ech))} (déclaré ${o.res.rpe}, écart ${Math.abs(o.res.duo.rpeCoach - o.res.rpe)})` : ""}</small>` : ""}
    ${o.res.comm ? `<small>« ${h(o.res.comm)} »</small>` : ""}<button type="button" class="btn clair petit" style="margin-top:6px;padding:6px 10px;justify-self:start" data-refaire="${o.u}">↻ Refaire ce WOD</button></div>`;
  const recapHtml = (d, W, x) => { const r = recap(W); return `<div class="cn-rec"><div class="ligne" style="justify-content:space-between"><b>Leçon ${num(d)} · ${h(dateFR(d))}</b>${x ? `<button type="button" class="cn-lk" data-cn="recx:${d}" aria-label="Fermer le récapitulatif">✕ Fermer</button>` : ""}</div>
    <div><b>Mobile :</b> ${h(r.mob.join(", ") || "—")}</div><div><b>Méthode :</b> ${h(r.met.join(", ") || "—")}</div><div><b>Exercices :</b> ${h(r.ex.join(", ") || "—")}</div><small>${h(avec(W))}</small></div>`; };
  const retourHtml = (d, lecture) => { const r = cr(d) || { ret: [] }; if (lecture) return r.ret.length || r.reg ? `<div class="cn-rec">${r.ret.length ? `<div><b>Mon retour :</b> ${h(r.ret.join(", "))}</div>` : ""}${r.reg ? `<div><b>Pour la fois suivante :</b> ${h(projTxt(r))}</div>` : ""}</div>` : "";
    return `<b>Mon retour</b>${seg(RET(), r.ret || [], "ret")}<b>La prochaine fois, je change un seul réglage</b>${seg(REG, r.reg || "", "reg")}${r.reg ? seg(SENSR, r.sens || "", "sens") + "<b>Parce que</b>" + seg(PQ(), r.pq || "", "pq") : ""}`; };

  function vLecons() { const t = auj(), W = mesW(), auJ = W.filter(o => o.date === t), D = uniq(W.map(o => o.date)).filter(d => d < t).sort(), prec = D[D.length - 1], rp = prec ? cr(prec) : null, DJ = jours().filter(d => d < t && (D.includes(d) || blocsDe(d).length));
    let V = {}, K = []; try { V = verrou(); K = jwChaine(); } catch (e) {} const faits = (() => { try { return jwFaits(); } catch (e) { return []; } })();
    const blocs = K.filter(x => x.l && !x.l.sit), plan = blocs.length ? `<b>Prévu par l'enseignant</b><div class="cn-l">${blocs.map(x => `<div><span><b>${h(x.l.echauf ? "Échauffement" : x.l.cre ? "Je crée mon WOD" : (x.l.titre || "WOD"))}</b><small>${h((FORMATS[x.l.format] || {}).nom || "")}${faits.includes(K.indexOf(x)) ? " · fait" : ""}</small></span>${x.l.echauf || x.l.cre ? "" : badge(x.l.theme)}</div>`).join("")}</div><button type="button" class="btn ct plein" data-cn="go:lecon">Ouvrir ma leçon</button>`
      : `<small>${V.forme && V.J ? "Aujourd'hui, tu construis ton WOD avec la forme demandée par l'enseignant." : "Pas de WOD envoyé par l'enseignant pour l'instant."}</small><button type="button" class="btn ct plein" data-cn="go:lecon">Créer mon WOD</button>`;
    return `<div class="cn-h">Aujourd'hui</div><div class="cn-c"><div class="ligne" style="justify-content:space-between"><b style="font-size:20px">Leçon ${num(t) || jours().length + 1}${themeJ(t) ? " · " + h(themeJ(t)) : ""}</b><span class="petit doux">${h(dateFR(t))}</span></div>
      ${rp && rp.reg ? `<div class="cn-proj"><b>Ma projection de la leçon ${num(prec)} :</b> ${h(projTxt(rp))}.</div>` : ""}
      ${prec && LS.get("cnrec", "") !== prec ? `<b>La dernière fois</b>${recapHtml(prec, W.filter(o => o.date === prec), 1)}` : ""}
      ${plan}${auJ.length ? `<b>Ce que j'ai fait aujourd'hui</b>${auJ.map(wodCarte).join("")}${retourHtml(t)}` : ""}</div>
      <div class="cn-h">Mes leçons passées</div>${DJ.length ? `<div class="cn-l">${DJ.slice().reverse().map(d => { const X = W.filter(o => o.date === d), B = blocsDe(d), r = recap(X), k = cr(d), manque = B.some((l, i) => !dejaFait(l, i, X));
        return `<button type="button" data-cn="jour:${d}"><span><b>Leçon ${num(d)}${themeJ(d) ? " · " + h(themeJ(d)) : ""}</b> <span class="petit doux">· ${h(dateFR(d))}${X.length ? " · " + h(avec(X)) : ""}</span><small>${X.length ? h(r.met.join(", ")) + " · " + h(r.mob.join(", ")) + (k && k.reg ? " · projection notée" : "") : "Prévu : " + h(uniq(B.map(l => (FORMATS[l.format] || {}).nom)).join(", "))}${manque ? " · à reporter depuis ton carnet papier" : ""}</small></span><span class="cn-lk" style="display:flex;align-items:center">${manque ? "Reporter" : "Ouvrir"}</span></button>`; }).join("")}</div>` : `<p class="cn-p" style="margin-top:0">Pas encore de leçon terminée. Elles se rangeront ici.</p>`}<button type="button" class="btn clair plein" data-cn="pap" style="margin-top:10px">＋ Ajouter une leçon de mon carnet papier</button>${S.lecons && S.lecons.length ? `<div class="cn-h">Mes WOD enregistrés</div><div id="cnMesL"></div>` : ""}`; }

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
  /* 📐 Plan du carnet à imprimer (11/12/2026, « ajustable en fonction de ce que je vais faire ») : « cp|<classe> » = { n, L:[{ t: thème, d: jour d'une leçon préparée, w: WOD composés ici }] }.
     Au premier passage, il reprend les leçons déjà préparées (passées ou à venir) dans l'ordre des dates ; ensuite c'est l'enseignant qui règle, leçon par leçon. Le thème s'affiche aussi dans le carnet numérique de l'élève. */
  const THM = () => prm("ct_carnet_themes", "Thèmes de leçon proposés pour le carnet à imprimer (un par ligne)", ["Découverte des méthodes", "Découverte du mobile Renforcement", "Découverte du mobile Mental", "Découverte du mobile Cardio", "Je construis mon WOD", "Je régule mon WOD", "Évaluation"]);
  const blocsW = w => { try { return w ? CTD.chaine(w).map(x => x.l).filter(l => l && !l.sit && !l.echauf && !l.cre && (l.items || []).length) : []; } catch (e) { return []; } };
  const preps = () => { const c = nomClasse(), D = new Set(); Object.entries(stLd().items).forEach(([k, o]) => { if (o && !o.del && o.date && (k.startsWith("j|" + c + "|") || k.startsWith("j|*|"))) D.add(o.date); }); return [...D].sort().filter(d => blocsDe(d).length); };
  const plan = () => { const a = stLd().items["cp|" + nomClasse()]; if (a && !a.del && Array.isArray(a.L)) return { n: Math.max(1, Math.min(20, +a.n || nbLecons())), L: a.L.map(x => Object.assign({}, x || {})) };
    const P = preps().slice(0, 20); return { n: Math.min(20, Math.max(nbLecons(), P.length)), L: P.map(d => ({ d })) }; };
  const planSet = p => stPut("cp|" + nomClasse(), { c: nomClasse(), n: p.n, L: Array.from({ length: p.n }, (_, i) => p.L[i] || {}) });
  const blocsL = x => !x ? [] : x.w ? blocsW(x.w) : x.d ? blocsDe(x.d) : [];
  const nomMeth = l => { const p = l.params || {}; return IVF(l.format) && +p.travail === 20 && +p.repos === 10 ? "Tabata" : (FORMATS[l.format] || {}).nom || "WOD"; };
  const themeJ = d => { const a = stLd().items["cp|" + nomClasse()], x = a && !a.del && Array.isArray(a.L) ? a.L.find(y => y && y.d === d && y.t) : null; return x ? x.t : ""; };
  let LV = 0;
  function fenLivret() { css(); const P = plan();
    fen("Carnet à imprimer", nomClasse() + " · il suit les leçons que tu prépares", `<b>Nombre de leçons</b><div class="cn-seg" style="grid-template-columns:1fr 2fr 1fr"><button type="button" data-cn="lvn:-1" aria-label="Une leçon de moins">−</button><button type="button" disabled><b>${P.n}</b> leçons</button><button type="button" data-cn="lvn:1" aria-label="Une leçon de plus">＋</button></div>
      <b>Les leçons (un appui pour régler le thème et les WOD)</b><div class="cn-l">${Array.from({ length: P.n }, (_, i) => { const x = P.L[i] || {}, B = blocsL(x); return `<button type="button" data-cn="lvl:${i}"><span><b>Leçon ${i + 1}</b>${x.t ? " · " + h(x.t) : ""}<small>${B.length ? h(B.map(nomMeth).join(" + ")) : "Page vierge, à remplir à la main"}${x.d ? " · " + h(dateFR(x.d)) : ""}</small></span><span aria-hidden="true">›</span></button>`; }).join("")}</div>
      <div class="cn-seg" style="grid-template-columns:1fr 1fr"><button type="button" data-cn="lvauto">↻ Reprendre mes leçons préparées</button><button type="button" data-cn="lvprint" style="font-weight:700">🖨 Imprimer le carnet</button></div>
      <small>Les repères, les méthodes et les exercices sont toujours au début du carnet. Une leçon sans WOD donne une page vierge.</small>`); }
  function fenLivL(i) { css(); LV = i; const P = plan(), x = P.L[i] || {}, B = blocsL(x), T = THM(), sug = B.length ? "Découverte : " + uniq(B.map(nomMeth)).join(" et ") : "", L = uniq(T.concat(sug ? [sug] : [], x.t && !T.includes(x.t) ? [x.t] : [])), D = preps();
    fen("Leçon " + (i + 1), "Carnet à imprimer · " + nomClasse(), `<b>Thème de la leçon</b>${seg(L, x.t || "", "lvt", "t2")}
      <div class="ligne" style="gap:8px"><input type="text" id="cnLvT" maxlength="60" placeholder="Autre thème" style="flex:1"><button type="button" class="btn clair" data-cn="lvto">Valider</button></div>
      <b>WOD de la leçon</b><div class="cn-l">${D.map(d => `<button type="button" data-cn="lvd:${d}"><span><b>${x.d === d && !x.w ? "✓ " : ""}Leçon préparée du ${h(dateFR(d))}</b><small>${h(blocsDe(d).map(nomMeth).join(" + "))}</small></span></button>`).join("")}
        <button type="button" data-cn="lvw"><span><b>${x.w ? "✓ WOD composés ici" : "Composer les WOD ici"}</b><small>${x.w ? h(blocsW(x.w).map(nomMeth).join(" + ")) + " · un appui pour modifier" : "Sans date : pour préparer le carnet avant de programmer la leçon"}</small></span></button>
        <button type="button" data-cn="lvv"><span><b>${!x.w && !x.d ? "✓ " : ""}Page vierge</b><small>L'élève écrit lui-même son WOD</small></span></button></div>
      <button type="button" class="btn ct plein" data-cn="lvr">Retour au carnet</button>`); }
  const lvMaj = f => { const P = plan(); while (P.L.length <= LV) P.L.push({}); f(P.L[LV], P); planSet(P); };
  /* 👥 Retours des coachs (11/12/2026, « j'ai un récapitulatif des interactions du coach pour savoir ce qu'il a proposé ou non ») : lus dans les résultats (res.duo.avis, écrits par ct-direct.js) */
  const PBN = { P: "Placement", A: "Amplitude", S: "Sécurité", E: "Expiration", R: "Rythme" }, pbT = s => s ? String(s).split("").map(L => L + " · " + (PBN[L] || "")).join(", ") : "Rien", okT = v => v === 1 ? "Acceptée" : v === 0 ? "Refusée" : "Sans réponse";
  const avisDe = c => { const L = []; stItems("w|").forEach(([k, o]) => { const d = o.res && o.res.duo; if (o.c === c && d && Array.isArray(d.avis)) d.avis.forEach(a => L.push({ date: o.date, coach: d.coach, ath: d.ath, wod: (o.wod || {}).titre || "WOD", ex: a.ex, pb: a.pb, pr: a.pr, ok: a.ok })); }); return L.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : String(a.coach).localeCompare(String(b.coach))); };
  function fenCoachs() { css(); const c = nomClasse(), L = avisDe(c), n = k => L.filter(a => a.ok === k).length, D = uniq(L.map(a => a.date));
    fen("Retours des coachs", c + " · ce que chaque coach a vu et proposé, et la réponse de l'athlète", !L.length ? `<p class="cn-p">Aucun retour pour cette classe. Active « Retour du coach après le WOD » dans la leçon (réglages « Sur le chrono des élèves »), puis les élèves travaillent à deux sur leurs téléphones.</p>`
      : `<div class="cn-g" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div><span>Retours</span><b>${L.length}</b></div><div><span>Acceptés</span><b>${n(1)}</b></div><div><span>Refusés</span><b>${n(0)}</b></div><div><span>Sans réponse</span><b>${L.length - n(1) - n(0)}</b></div></div>
        ${D.map(d => `<div class="cn-h">${h(dateFR(d))}</div><div style="overflow-x:auto"><table class="cn-t cn-av"><thead><tr><th>Coach</th><th>Athlète</th><th>Exercice</th><th>Problème vu</th><th>Proposition</th><th>Réponse</th></tr></thead><tbody>${L.filter(a => a.date === d).map(a => `<tr><td>${h(a.coach)}</td><td>${h(a.ath)}</td><td>${h(a.ex)}</td><td>${h(pbT(a.pb))}</td><td>${h(a.pr)}</td><td><b>${okT(a.ok)}</b></td></tr>`).join("")}</tbody></table></div>`).join("")}`); }
  function profHtml() { const c = nomClasse(); if (!c) return `<p class="cn-p">Choisis une classe pour reconstruire une leçon ou imprimer le carnet.</p>`; const P = stItems("p|" + c + "|" + auj() + "|").map(x => x[1]), H = stItems("hl|" + c + "|" + auj() + "|").map(x => x[1]);
    css(); const NA = avisDe(c).length; return `<div class="cn-seg" style="margin:0 0 12px"><button type="button" data-cn="faite" style="font-weight:700">＋ Leçon déjà faite (carnet des élèves)</button><button type="button" data-cn="vierge" style="font-weight:700">🖨 Carnet à imprimer</button></div>
      <div class="cn-seg" style="grid-template-columns:1fr;margin:0 0 12px"><button type="button" data-cn="coachs" style="font-weight:700">Retours des coachs${NA ? " · " + NA : ""}</button></div>
      ${P.length ? `<div class="cn-h" style="margin-top:0">Prénoms pris aujourd'hui (un appui libère le prénom)</div><div class="cn-seg t3" style="margin-bottom:12px">${P.map((o, i) => `<button type="button" data-cn="lib:${i}">${h(o.n)} ✕</button>`).join("")}</div>` : ""}
      ${H.length ? `<p class="cn-p" style="margin:0 0 12px"><b>Hors liste aujourd'hui :</b> ${h(H.map(o => o.n).join(", "))}</p>` : ""}`; }
  function faite() { const c = nomClasse(), t = Date.now(), J = []; for (let i = 1; J.length < 40; i++) { const d = new Date(t - i * 864e5); if (d.getDay() % 6 === 0) continue; J.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
    css(); fen("Leçon déjà faite", c + " · elle apparaîtra dans le carnet de chaque élève", `<b>Quel jour ?</b><div class="cn-seg" style="grid-template-columns:repeat(4,minmax(0,1fr))">${J.map(d => `<button type="button" data-cn="fj:${d}">${h(dateFR(d))}${stLd().items["j|" + c + "|" + d] && !stLd().items["j|" + c + "|" + d].del ? " ✓" : ""}</button>`).join("")}</div><small>✓ : une leçon est déjà enregistrée ce jour-là. Ensuite, tu composes le ou les WOD faits ce jour-là : les élèves pourront y reporter leur carnet papier.</small>`); }
  function faiteJour(d) { const c = nomClasse(), id = "j|" + c + "|" + d, a = stLd().items[id], go = () => { fermer(); CTD.enchainer(a && !a.del && a.wod ? a.wod : null, r => { stPut(id, Object.assign({}, a && !a.del ? a : {}, { c, date: d, mode: "impose", wod: r, fait: 1 })); toast("Leçon du " + dateFR(d) + " enregistrée dans le carnet des élèves"); rendre(); }, { titre: "Leçon du " + dateFR(d) }); }; go(); }
  /* 🖨 Carnet à imprimer (11/12/2026, modèle graphique fourni par l'enseignant, maquettes faites avec ChatGPT : seul le style est repris, tout le contenu vient de l'appli).
     Titre de page = barre verte + filet ; rubriques sur bandeau vert pâle ; tableaux légers ; aucun angle arrondi. Images : img/carnet/ (couverture, 5 pictogrammes
     de l'intérêt du cross-training, 3 pictogrammes des mobiles) : mêmes noms de fichiers pour les remplacer. La classe n'est jamais pré-remplie.
     Exercices : une ligne par exercice (3 niveaux, critère du niveau 2), un groupe musculaire ne se coupe pas entre deux pages. */
  function vierge() { const c = nomClasse(), PL = c ? plan() : { n: nbLecons(), L: [] }, N = PL.n, E = S.fiches.exercices.filter(visibleEleve), tw = l => { try { return texteWod(l).tete || ""; } catch (e) { return (FORMATS[l.format] || {}).nom || ""; } };
    const used = uniq([].concat(...PL.L.slice(0, N).map(x => [].concat(...blocsL(x).map(l => l.items.map(i => i.exId)))))).map(exParId).filter(Boolean), EN = (used.length ? used : E.filter(e => !e.materiel).slice(0, 10));
    const COL = { R: "#1D4E9E", M: "#5B2391", C: "#8E2020" }, CLR = { R: "#DCE9FB", M: "#E9DCF8", C: "#FBDCDC" }, PC = ["#DCE9FB", "#D5F0EA", "#FBDCDC", "#E9DCF8", "#E4EDD5"], PT = ["#1D4E9E", "#0F6E56", "#8E2020", "#5B2391", "#33560B"], borg = ech() === "borg", EC = borg ? BORG : DIX;
    const lignes = n => `<div class="lg"></div>`.repeat(n), cases = L => L.map(x => `<span class="cz"><i></i>${h(x)}</span>`).join(""), pt = n => ".".repeat(n);
    const titre = x => `<div class="tp"><b>${h(x)}</b><i></i></div>`, sec = x => `<h2><span>${h(x)}</span></h2>`, bloc = (x, corps, cl) => `<div class="bl ${cl || ""}"><h3>${h(x)}</h3><div>${corps}</div></div>`;
    const lecon = i => { const x = PL.L[i] || {}, d = x.d || "", B = blocsL(x);
      const wods = B.length ? B.map(l => `<tr><td>${l.titre && !/^WOD \d+$/.test(l.titre) && l.titre !== "WOD proposé" ? h(l.titre) + "<br>" : ""}<b>${h(tw(l) || nomMeth(l))}</b><br>${h((THEMES[l.theme] || {}).nom || "")}</td><td>${l.items.map(it => { const e = exParId(it.exId); return e ? `<div class="xl"><span>${h(e.en || e.fr)}</span><span class="nv">N ${pt(4)}</span></div>` : ""; }).join("")}</td><td></td><td></td></tr>`).join("") : `<tr class="vide"><td></td><td></td><td></td><td></td></tr>`.repeat(3);
      return `<section class="pg"><div class="tp"><b>Leçon ${i + 1}</b>${x.t ? `<span>${h(x.t)}</span>` : ""}<i></i></div>
        <div class="fm"><span><b>Date :</b> ${d ? h(dateFR(d)) : "____ / ____ / ________"}</span><span><b>Partenaire :</b> ______________________________</span></div>
        <div class="fm"><span><b>Fréquence cardiaque de repos :</b> __________ bpm</span><span><b>Rôles tenus :</b> ${cases(["Athlète", "Coach", "Juge"])}</span></div>
        <div class="fm"><span><b>Ma projection de la leçon précédente :</b> ${i ? "_".repeat(52) : "(première leçon)"}</span></div>
        <table class="tb"><tr><th colspan="4" class="bt">WOD</th></tr><tr><th style="width:20%">Méthode et mobile</th><th>Exercices et niveau</th><th style="width:20%">Répétitions, tours</th><th style="width:17%">Résultat</th></tr>${wods}</table>
        <table class="tb"><tr><th colspan="5" class="bt">Mon ressenti pendant l'effort</th></tr><tr><th>Temps de travail</th><th>Fréquence cardiaque</th><th>Ressenti (${borg ? "6 à 20" : "0 à 10"})</th><th>Rep / no rep</th><th>Zone atteinte</th></tr>${`<tr class="mi"><td></td><td></td><td></td><td></td><td class="zc">${cases(["oui", "non"])}</td></tr>`.repeat(2)}</table>
        <div class="duo">${bloc("Mon retour", RET().map(x => `<div class="cz"><i></i>${h(x)}</div>`).join(""))}<div>${bloc("La prochaine fois, je change un seul réglage", `<div>${cases(REG)}</div><div style="margin-top:5px">${cases(SENSR)} &nbsp; <b>parce que</b> ${pt(46)}</div>`)}${bloc("Le conseil de mon coach", lignes(2))}</div></div>
        ${bloc("Mon bilan", lignes(4))}</section>`; };
    const grp = (() => { try { return BIB.muscles(E); } catch (e) { return [["Exercices", E]]; } })();
    const exos = grp.map(([nom, G], gi) => `<tbody>${G.map((e, i) => { const n = e.niveaux || [], cr = (n[1] || n[0] || {}).rep || ""; return `<tr>${i ? "" : `<td class="gm" rowspan="${G.length}" style="background:${PC[gi % PC.length]}">${h(nom)}</td>`}<td class="en"><b>${h(e.en || e.fr)}</b>${e.fr && e.fr !== e.en ? `<br><span>${h(e.fr)}</span>` : ""}</td>${[0, 1, 2].map(k => `<td>${h((n[k] || {}).nom || "")}${k === 2 && n[3] ? `<br><span>Niveau 4 : ${h(n[3].nom || "")}</span>` : ""}</td>`).join("")}<td>${h(cr)}</td></tr>`; }).join("")}</tbody>`).join("");
    const corps = `<section class="pg cv"><div class="c1"><div><b>EPS</b><span>Éducation Physique<br>et Sportive</span></div><em>Lycée</em></div>
        <div class="c2"><span>Mon carnet d'entraînement</span><strong>Cross-training</strong></div><div class="c3">S'entraîner · Observer · Réguler</div>
        <img class="ci" src="img/carnet/couverture.png" alt="">
        <div class="c4">${[["p-cardio", "Cardio"], ["p-renfo", "Renforcement musculaire"], ["p-force", "Force"], ["p-endurance", "Endurance"], ["p-condition", "Condition physique"]].map(([f, x]) => `<div><img src="img/carnet/${f}.png" alt=""><b>${x}</b></div>`).join("")}</div>
        <div class="c5"><div><b>Nom :</b><i></i></div><div><b>Classe :</b><i></i></div><div><b>Prénom :</b><i></i></div><div><b>Année scolaire :</b><i></i></div><div><b>Âge :</b><i></i></div><div><b>Binôme :</b><i></i></div></div></section>
      <section class="pg">${titre("Mes repères")}${sec("Les mobiles d'entraînement")}
        <table class="tb mb"><tr>${Object.keys(THEMES).map(k => `<th style="background:${CLR[k]};color:${COL[k]}">${h(THEMES[k].nom)}</th>`).join("")}</tr><tr>${Object.keys(THEMES).map(k => `<td class="ic"><img src="img/carnet/m-${k}.png" alt=""></td>`).join("")}</tr>
          <tr>${Object.keys(THEMES).map(k => `<td><b>${h(THEMES[k].accroche)}</b><br>${h(THEMES[k].repere)}</td>`).join("")}</tr><tr>${Object.keys(THEMES).map(k => `<td style="background:${CLR[k]}"><b>${h(THEMES[k].fc)}</b><br>${pt(10)} à ${pt(10)} bpm</td>`).join("")}</tr></table>
        <div class="fm"><span><b>Ma FC de repos :</b> ________ bpm</span><span><b>Ma FC max :</b> ________ bpm (outil « Zones et pouls » de l'appli)</span></div>
        ${sec("Mon ressenti (" + (borg ? "échelle de Borg, de 6 à 20" : "de 0 à 10") + ")")}<table class="tb rs"><tr>${Object.keys(EC).map(k => `<th>${k}</th>`).join("")}</tr><tr>${Object.keys(EC).map(k => `<td>${h(EC[k])}</td>`).join("")}</tr></table>
        ${sec("La grille d'observation PASER")}<table class="tb ps"><tr><th colspan="3">Élément observé</th><th style="width:44%">Ce que je dois repérer</th></tr>${BIB.PASER_F.map((p, i) => `<tr><td class="pl" style="background:${PC[i]};color:${PT[i]}">${p[0]}</td><td class="pn" style="background:${PC[i]}">${h(p[1])}</td><td>${h(p[3])}</td><td>${h(p[4])}</td></tr>`).join("")}</table>
        ${bloc("Une répétition compte seulement si elle est valable", "La technique passe avant la vitesse. Un NO REP ne compte pas : je le refais.")}</section>
      <section class="pg">${titre("Les méthodes")}<table class="tb"><tr><th style="width:17%">Méthode</th><th>Ce que ça veut dire</th><th style="width:22%">Pour quel mobile</th></tr>${fmts().map(k => `<tr><td class="en"><b>${h(FORMATS[k].nom)}</b></td><td>${h(sensC(k))}</td><td>${h(Object.keys(THEMES).filter(x => (THEMES[x].formats || []).includes(k)).map(x => THEMES[x].nom).join(", "))}</td></tr>`).join("")}</table>
        ${sec("Mon niveau par exercice")}<div class="fm"><span>À chaque leçon, je note le niveau (1, 2, 3) que je tiens avec des répétitions valables.</span></div><table class="tb nvx"><tr><th style="width:30%">Exercice</th>${Array.from({ length: N }, (_, i) => `<th>L${i + 1}</th>`).join("")}</tr>${EN.map(e => `<tr class="mi"><td class="en"><b>${h(e.en || e.fr)}</b></td>${"<td></td>".repeat(N)}</tr>`).join("")}${`<tr class="mi"><td class="en"></td>${"<td></td>".repeat(N)}</tr>`.repeat(2)}</table></section>
      <section class="pg">${titre("Exercices")}<table class="tb ex"><thead><tr><th rowspan="2" style="width:13%">Groupe musculaire</th><th rowspan="2" style="width:19%">Exercice</th><th colspan="3">Niveaux (du plus facile au plus difficile)</th><th rowspan="2" style="width:24%">Critère de réussite</th></tr><tr><th>Niveau 1</th><th>Niveau 2</th><th>Niveau 3</th></tr></thead>${exos}
        <tbody>${[0, 1, 2].map(i => `<tr class="mi">${i ? "" : `<td class="gm" rowspan="3" style="background:#E4EDD5">Autres<br><span>(à compléter)</span></td>`}<td></td><td></td><td></td><td></td><td></td></tr>`).join("")}</tbody></table></section>
      ${Array.from({ length: N }, (_, i) => lecon(i)).join("")}
      <section class="pg">${titre("Mon bilan de séquence")}
        <table class="tb"><tr><th colspan="5" class="bt">L'évolution de mon WOD</th></tr><tr><th style="width:26%">Version</th><th>Leçon</th><th>Résultat</th><th>FC de fin</th><th style="width:20%">Zone atteinte</th></tr>${["1 · premier essai", "2 · ajustée", "3 · évaluation"].map(x => `<tr class="mi"><td class="en"><b>${x}</b></td><td></td><td></td><td></td><td class="zc">${cases(["oui", "non"])}</td></tr>`).join("")}</table>
        <table class="tb nvx"><tr><th colspan="${N + 1}" class="bt">Les rôles que j'ai tenus</th></tr><tr><th style="width:30%">Rôle</th>${Array.from({ length: N }, (_, i) => `<th>L${i + 1}</th>`).join("")}</tr>${["Athlète", "Coach (PASER)", "Juge (rep / no rep)"].map(r => `<tr class="mi"><td class="en"><b>${r}</b></td>${"<td></td>".repeat(N)}</tr>`).join("")}</table>
        ${QUEST().map(q => bloc(q, lignes(3))).join("")}</section>`;
    cadre(corps, "Carnet d'entraînement à imprimer", `*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}body{font:13px/1.4 "Noto Sans","Open Sans",Roboto,"Segoe UI",system-ui,sans-serif;color:#18233A}.pg{break-after:page;padding:0 1px}.pg:last-child{break-after:auto}
      .tp{display:flex;align-items:center;gap:12px;border-left:9px solid #4D7C0F;padding-left:12px;margin-bottom:12px}.tp b{font-size:30px;line-height:1.15}.tp span{font-size:19px;font-weight:700;background:#E4EDD5;padding:4px 12px}.tp i{flex:1;border-bottom:3px solid #4D7C0F;margin-top:14px}
      h2{margin:14px 0 8px;font-size:17px}h2 span{background:#E4EDD5;padding:5px 12px;display:inline-block}h1,h3{margin:0}
      table{margin:0 0 10px}.tb th,.tb td{border:1px solid #18233A;padding:5px 7px}.tb th{background:#E4EDD5;color:#18233A;font-size:12.5px;text-align:center}.tb th.bt{text-align:left;font-size:16px;padding:6px 10px}
      tr.mi td{height:36px}tr.vide td{height:44px}td.en{background:#F3F4F2}td.en span,.ex td span{font-size:10px;color:#4A5568}td.zc{text-align:center;font-size:11.5px}
      .fm{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:7px 0;font-size:13.5px}
      .bl{border:1px solid #18233A;margin-bottom:10px}.bl h3{background:#E4EDD5;padding:5px 10px;font-size:15px}.bl>div{padding:8px 10px}.duo{display:grid;grid-template-columns:38% 1fr;gap:12px}.duo>.bl{margin-bottom:10px}.duo .cz{display:flex;margin:5px 0}
      .lg{border-bottom:1px solid #18233A;height:27px}.cz{display:inline-flex;align-items:center;gap:6px;margin-right:14px;white-space:nowrap}.cz i{width:13px;height:13px;border:1.5px solid #18233A;display:inline-block;flex:none}
      .mb th{font-size:17px;padding:7px}.mb td{text-align:center;vertical-align:middle;width:33.33%}.mb td.ic{height:92px}.mb td.ic img{height:74px}.rs th,.rs td{text-align:center;font-size:10.5px;padding:4px 2px}
      .ps td{vertical-align:middle;font-size:12px}.ps td.pl{width:38px;text-align:center;font-weight:800;font-size:22px}.ps td.pn{width:17%;font-weight:700;font-size:13.5px}
      .ex{font-size:10.5px;line-height:1.25}.ex td{padding:3px 6px;vertical-align:middle}.ex td.gm{text-align:center;font-weight:800;font-size:12.5px}.ex tbody{break-inside:avoid}.nv{color:#4A5568;white-space:nowrap}.xl{display:flex;justify-content:space-between;gap:8px}.nvx td{text-align:center}.nvx td.en{text-align:left}.nvx tr.mi td{height:27px}tr{break-inside:avoid}h2{break-after:avoid}
      .cv{border:2px solid #18233A;padding:22px 26px;height:268mm;display:flex;flex-direction:column;gap:16px;overflow:hidden}.c1{display:flex;justify-content:space-between;align-items:center}.c1>div{display:flex;gap:12px;align-items:center}.c1 b{font-size:36px;font-style:italic;font-weight:900;border-right:2px solid #18233A;padding-right:12px;line-height:1}.c1 span{font-size:15px;line-height:1.2}.c1 em{background:#33560B;color:#fff;font-weight:800;font-size:22px;padding:4px 20px;transform:skewX(-10deg)}
      .c2{background:#E4EDD5;padding:14px 20px;transform:skewX(-8deg);text-align:center}.c2 span{display:block;font-style:italic;font-weight:900;font-size:27px;line-height:1.2;text-transform:uppercase}.c2 strong{display:block;font-style:italic;font-weight:900;font-size:62px;line-height:1.05;text-transform:uppercase;color:#33560B}
      .c3{background:#18233A;color:#fff;font-style:italic;font-weight:800;font-size:17px;line-height:1;text-transform:uppercase;letter-spacing:.08em;padding:11px;text-align:center;transform:skewX(-8deg);margin:0 14px}
      .ci{width:100%;flex:1;min-height:0;object-fit:contain}.c4{display:grid;grid-template-columns:repeat(5,1fr)}.c4 div{text-align:center;border-left:1px solid #9AA3B2;padding:0 4px}.c4 div:first-child{border-left:0}.c4 img{height:58px;display:block;margin:0 auto 6px}.c4 b{font-size:11.5px;text-transform:uppercase;line-height:1.2;display:block}
      .c5{border:2px solid #18233A;padding:14px 18px;display:grid;grid-template-columns:1fr 1fr;gap:12px 28px}.c5 div{display:flex;gap:8px;align-items:flex-end;font-size:15px}.c5 i{flex:1;border-bottom:1px solid #18233A}`); }
  /* texte d'une méthode sans son nom répété en tête (« Circuit : les exercices… » → « Les exercices… ») */
  function sensC(k) { const n = FORMATS[k].nom, s = String(SENS[k] || FORMATS[k].fr || ""), r = s.indexOf(n + " : ") === 0 ? s.slice(n.length + 3) : s; return r.charAt(0).toUpperCase() + r.slice(1); }
  function cadre(corps, titre, plus) { let f = document.getElementById("cnImp"); if (f) f.remove(); f = document.createElement("iframe"); f.id = "cnImp"; f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;left:-9999px;top:0;width:10px;height:10px;border:0"; document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><base href="${h(location.href.split("#")[0].split("?")[0])}"><title>${h(titre)}</title><style>@page{size:A4;margin:12mm}body{font:12px/1.4 system-ui,sans-serif;color:#000;margin:0}table{width:100%;border-collapse:collapse;margin:6px 0 12px}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:12px 0 4px}${plus || ""}</style></head><body>${corps}</body></html>`); d.close();
    /* les images (couverture, pictogrammes) doivent être chargées avant d'imprimer */
    const im = [...d.images], go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast("Impression impossible sur cet appareil"); } };
    Promise.all(im.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => setTimeout(go, 200)); }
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
    else if (a === "faite") faite(); else if (a === "fj") faiteJour(v); else if (a === "vierge") fenLivret(); else if (a === "coachs") fenCoachs();
    else if (a === "lvprint") { fermer(); vierge(); }
    else if (a === "lvn") { const P = plan(); P.n = Math.max(1, Math.min(20, P.n + +v)); planSet(P); fenLivret(); }
    else if (a === "lvauto") { const D = preps().slice(0, 20), P = plan(); P.n = Math.min(20, Math.max(P.n, D.length)); P.L = Array.from({ length: P.n }, (_, i) => Object.assign({}, D[i] ? { d: D[i] } : {}, (P.L[i] || {}).t ? { t: P.L[i].t } : {})); planSet(P); fenLivret(); toast(D.length ? D.length + " leçon" + (D.length > 1 ? "s" : "") + " préparée" + (D.length > 1 ? "s" : "") + " reprise" + (D.length > 1 ? "s" : "") : "Aucune leçon préparée pour cette classe"); }
    else if (a === "lvl") fenLivL(+v); else if (a === "lvr") fenLivret();
    else if (a === "lvt") { const P0 = plan(), x0 = P0.L[LV] || {}, B0 = blocsL(x0), T0 = THM(), s0 = B0.length ? "Découverte : " + uniq(B0.map(nomMeth)).join(" et ") : "", L0 = uniq(T0.concat(s0 ? [s0] : [], x0.t && !T0.includes(x0.t) ? [x0.t] : [])), t0 = L0[+v]; lvMaj(x => { if (x.t === t0) delete x.t; else x.t = t0; }); fenLivL(LV); }
    else if (a === "lvto") { const t0 = ($("#cnLvT").value || "").trim().slice(0, 60); if (!t0) return toast("Écris le thème"); lvMaj(x => { x.t = t0; }); fenLivL(LV); }
    else if (a === "lvd") { lvMaj(x => { x.d = b.dataset.cn.slice(4); delete x.w; }); fenLivL(LV); }
    else if (a === "lvv") { lvMaj(x => { delete x.d; delete x.w; }); fenLivL(LV); }
    else if (a === "lvw") { const i0 = LV, P0 = plan(), x0 = P0.L[i0] || {}, dep = x0.w || (x0.d && jourJ(nomClasse(), x0.d) ? jourJ(nomClasse(), x0.d).wod : null); fermer(); CTD.enchainer(dep || null, r => { LV = i0; lvMaj(x => { x.w = r; }); fenLivL(i0); }, { titre: "Leçon " + (i0 + 1) + " du carnet" }); }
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
