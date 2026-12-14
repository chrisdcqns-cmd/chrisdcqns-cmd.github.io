/* ================== SUIVI DE L'ÉPREUVE (enseignant) ==================
   Demande de l'enseignant (07/12/2026) : « un tableau de suivi pour voir les résultats », sur le modèle du tableau de la tablette de contrôle
   d'Escalade : toute la classe sur un écran, une ligne par élève, regroupée par équipe, mise à jour par les tablettes élèves.
   Rien n'est saisi ici : tout est lu dans les feuilles d'équipe (tm:), les matchs (mt:), les fiches individuelles (ix:), la CO importée (cx:)
   et l'évaluation (ev:). Un appui sur un élève ouvre sa fiche d'évaluation, sur une équipe sa feuille. Onglet « Suivi » de la barre commune
   (window.epsCtlOwn, init.js) ; relevé du magasin toutes les 6 s tant que l'écran est ouvert. */
function svHM(t){if(!t)return'';const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
const SV_COLS={esc:['Passage','Voie','Vise','Atteint','Points','Assure','Contre-assure'],bad:['Matchs','Gagnés','Points','Coach','Stratégies devinées','En ce moment'],
 ct:['Entraînement','Tours','FC relevées','FC cible','Objectif atteint'],ori:['Annoncé','Réalisé','Balises','N2 · N3','Hors temps']};
/* une équipe : {info: texte de la ligne d'équipe, row(k) → {e: 'fait' | 'cours' | 'att', c: [cases]}} */
/* ✎ 14/12/2026 (« modifier après coup les projets, les grimpes… depuis le Suivi ») : un bouton par voie de chaque grimpeur ouvre sa carte (projet + grimpe) dans la feuille de la cordée, tout modifiable en mode enseignant. Le Suivi reste en lecture. */
function svEd(c,tid,k){const F=get('tm:esc:'+c.id+':'+tid)||{},Q=(F.pass||[]).filter(p=>p.el===k);const L=Q.length?Q.map(p=>p.voie||'A'):['A'];return L.map(v=>`<button class="b s" data-ed="${tid}|${k}~${v}|${Q.length>1?'grimpe':'grimpe'}">✎ ${Q.length>1||v==='B'?v:'Passage'}</button>`).join('')}
function svEdGo(tid,key){SUB.esc='grimpe';try{lset('ccf.sub',SUB)}catch(e){}ESCGI[T.cls+'|'+tid]=key;go('team',{tm:tid,backT:'suivi'})}
function svTeam(act,ctx,t){const {P,c,S}=ctx,J=P.jeu,cls=c.id,F=t?get('tm:'+act+':'+cls+':'+t.id)||{}:{},no=n=>Array(n).fill('—');
 if(act==='esc'){const pass=(F.pass||[]).filter(p=>!p.skip),fd=pass.findIndex(p=>!p.done),nd=pass.filter(p=>p.done).length,tot=pass.reduce((s,p)=>s+escPts(J,p).tot,0),prev=pass.reduce((s,p)=>s+escPrevu(J,p),0),fini=pass.length&&nd===pass.length;
  return {info:pass.length?`${nd} / ${pass.length} passages · score <b>${tot}</b> pts <span class="svm">(projet ${prev})</span>`:'projet pas encore commencé',done:nd,all:(t.el||[]).length,
   row:k=>{const mine=pass.map((q,j)=>[q,j]).filter(x=>x[0].el===k),dem=x=>!x[0].done&&(x[0].dg!=null&&x[0].dg!==''||x[0].asr||x[0].cas),pk=mine.find(dem)||(mine.some(x=>x[0].done)?mine.filter(x=>x[0].done).pop():mine[0]),i=pk?pk[1]:-1,p=pk&&pk[0],reste=mine.filter(x=>!x[0].done&&x!==pk),tous=mine.length>0&&mine.every(x=>x[0].done);if(!p)return {e:'att',c:no(7)};const r=escPts(J,p),vu=p.done||(p.dg!=null&&p.dg!==''),cours=!p.done&&(vu||p.asr||p.cas),na=pass.filter(q=>q.asr===k).length,nc=pass.filter(q=>q.cas===k).length,man=n=>fini&&!n?`<b class="svko">0</b>`:String(n);
    return {e:tous||(p.done&&!reste.length)?'fait':(p.done&&reste.length)||cours?'cours':'att',c:[(mine.length>1?p.voie+' ':'')+(p.done?`fait <span class="svm">${svHM(p.t)}</span>`:cours?'en cours':'à venir · n° '+(i+1))+(p.done&&reste.length?` · voie ${reste[0][0].voie} à venir`:''),esc(p.voie||'—')+(F.voies&&F.voies[p.voie]?` <span class="svm">${esc(F.voies[p.voie])}</span>`:''),p.zone?'Z'+p.zone:'—',vu?dgTxt(J,p.dg)+(r.zr?` <span class="svm">Z${r.zr}</span>`:''):'—',vu?`<b>${r.tot}</b>`+(r.bonus?` <span class="svm">bonus ${r.bonus>0?'+':''}${r.bonus}</span>`:''):'—',man(na),man(nc)]}}}}
 if(act==='bad'){const M=badMatches(cls),rk=badRanking(J,S,cls).find(x=>x.t.id===t.id),nom=id=>eqNom(S,id);
  return {info:rk&&rk.j?`${rk.v} victoire(s) sur ${rk.j} match(s) · ${rk.pts} pts`+(t.g?' · poule '+esc(t.g):''):'pas encore de match'+(t.g?' · poule '+esc(t.g):''),
   row:k=>{const s=badStatsEl(J,cls,k);let now='';M.forEach(m=>{if(m.fin||badCalc(J,m).over)return;['a','b'].forEach(sd=>{const x=m[sd]||{},o=m[sd==='a'?'b':'a']||{};if(x.j===k)now='joue contre '+esc(nom(o.eq));else if(x.c===k&&!now)now='coache'});if(m.arb===k&&!now)now='arbitre'});
    return {e:now?'cours':s.j||s.coach?'fait':'att',c:[String(s.j),String(s.v),`<b>${s.pts}</b>`,s.coach?s.coach+' match(s)':'—',String(s.dev),now||'—']}}}}
 if(act==='ct'){const L=F.log||[],rech=L.filter(l=>l.rech).length;
  return {info:F.forme?`${esc(F.forme)}${F.duree?' · '+esc(F.duree)+' min':''} · ${(F.ex||[]).length} exercice(s)`+(rech?` · ${rech} réchappe(s)`:'')+(F.lock?' · entraînement validé':''):'entraînement pas encore construit',
   row:k=>{const I=ixOf(act,cls,k),tours=L.filter(l=>l.k===k&&l.tour).length,fc=L.filter(l=>l.k===k&&l.fc).map(l=>l.fc).concat(I.fc||[]),cib=(F.fcc||{})[k],at={oui:'oui',non:'non',part:'en partie'}[I.atteint];
    return {e:at?'fait':tours||fc.length?'cours':'att',c:[F.forme?esc(F.forme):'—',tours?`<b>${tours}</b>`:'—',fc.length?fc.slice(-4).map(esc).join(' · '):'—',cib?esc(cib):'—',at||'—']}}}}
 if(act==='ori')return {info:'',row:k=>{const v=coVal(cls,k);if(!v)return {e:'att',c:no(5)};return {e:'fait',c:[fr(v.ann),`<b>${fr(v.pts)}</b>`,fr(v.nb)+(v.nbPlan?` <span class="svm">/ ${fr(v.nbPlan)}</span>`:''),fr(v.n2)+' · '+fr(v.n3),+v.over?'<b class="svko">oui</b>':'non']}}};
 return {info:'',row:()=>({e:'att',c:[]})}}
function suiviScreen(m){const c=needCls(m,'Suivi');if(!c)return;const S=ses(T.act,c.id),P=proto(T.act,S.voie),A=ACTS[T.act];
 let h=`<div class="wrap"><h2 class="h2">Suivi · CCF ${esc(A.nom)}</h2>${clsChips()}`;
 if(!P){m.innerHTML=h+noProto(S)+'</div>';return}
 h+=stepBar(S,P);
 const ctx={P,c,S,act:T.act,cls:c.id},L=people(c),cols=SV_COLS[T.act]||[],EQ=(S.eq||[]).filter(t=>(t.el||[]).length),libres=L.filter(p=>!teamOf(S,p.k)),ET={fait:0,cours:0,att:0};
 const ligne=(p,X,tm)=>{const ev=evRaw(T.act,c.id,p.k),ix=ixOf(T.act,c.id,p.k),N=notes(P,ev,ix),rep=repOf(P,ev,ix),r=ev.st?{e:'att',c:null}:X.row(p.k),ab=!ev.st&&window.epsAbsJour&&epsAbsJour(p.full,c.nom),dz=dispOf(c.nom,p.full);if(!ev.st&&!ab)ET[r.e]++;
  return `<tr class="sv-${r.e}" data-k="${p.k}"><td><b>${esc(p.full)}</b>${dz?`<small class="dz">${esc(dz)}</small>`:''}${ab?'<small class="dz">absent(e) à l\'appel</small>':''}</td>${r.c?r.c.map(x=>`<td>${x}</td>`).join(''):`<td colspan="${cols.length}" class="st">${ev.st==='abs'?'Absent(e)':'Dispensé(e)'}</td>`}<td>${rep?esc(rep)+(ix.rep&&!ev.rep?' <span class="svm">élève</span>':''):'<span class="svm">—</span>'}</td><td><b>${ev.st?(ev.st==='abs'?'A':'D'):fr(N.tot)}</b></td>${T.act==='esc'?`<td class="sved">${tm?svEd(c,tm,p.k):''}</td>`:''}</tr>`};
 let rows='';EQ.forEach(t=>{const X=svTeam(T.act,ctx,t);rows+=`<tr class="sv-eq" data-tm="${t.id}"><td colspan="${cols.length+3+(T.act==='esc'?1:0)}"><b>${esc(t.nom)}</b>${X.info?' <span>'+X.info+'</span>':''}<i>Feuille ›</i></td></tr>`+(t.el||[]).map(k=>L.find(p=>p.k===k)).filter(Boolean).map(p=>ligne(p,X,t.id)).join('')});
 if(libres.length){const X={row:()=>({e:'att',c:Array(cols.length).fill('—')})};rows+=`<tr class="sv-eq"><td colspan="${cols.length+3+(T.act==='esc'?1:0)}"><b>Sans équipe</b></td></tr>`+libres.map(p=>ligne(p,X)).join('')}
 h+=`<div class="card row wrapf svr"><span class="svb ${S.open?'on':''}">${S.open?'CCF ouvert sur les tablettes':'CCF fermé sur les tablettes'}</span><button class="b" onclick="ccfCheck()"${CK.b?' disabled':''}>🩺 Vérifier l'envoi</button>${CK.t?`<span class="svm">${esc(CK.t)}</span>`:''}<span class="svl sv-fait">${ET.fait} terminé(s)</span><span class="svl sv-cours">${ET.cours} en cours</span><span class="svl sv-att">${ET.att} à venir</span><span style="flex:1"></span><span class="svm">${esc(VOIES[S.voie])} · ${esc(dFR(S.date))}</span></div>`;
 h+=L.length?`<div class="tblw"><table class="tbl svt" data-eps-nosort><thead><tr><th>Élève</th>${cols.map(x=>`<th>${esc(x)}</th>`).join('')}<th>Rép.</th><th>/20</th>${T.act==='esc'?'<th>Modifier</th>':''}</tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty"><h2>Aucun élève dans cette classe</h2></div>';
 if(L.length&&!EQ.length)h+=`<div class="empty"><h2>Pas encore d'équipes</h2><p class="mut">Les résultats arrivent ici dès que les équipes sont formées et que les élèves commencent l'épreuve.</p><button class="b p" onclick="go('cls')">Former les équipes</button></div>`;
 m.innerHTML=h+'</div>';
 m.querySelectorAll('.svt tr[data-k]').forEach(tr=>tr.onclick=()=>go('fiche',{el:tr.dataset.k,sq:false,back:'suivi'}));
 m.querySelectorAll('.svt tr[data-tm]').forEach(tr=>tr.onclick=()=>go('team',{tm:tr.dataset.tm,backT:'suivi'}));
 m.querySelectorAll('.svt [data-ed]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();const x=b.dataset.ed.split('|');svEdGo(x[0],x[1],x[2])})}
