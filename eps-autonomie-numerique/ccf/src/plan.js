/* ================== 📅 MES CCF : dates, voie, déroulé (13/12/2026) ==================
   Demande de l'enseignant : « pour le CCF, il ne s'agit pas d'une leçon mais d'un CCF » ; identifier les dates des CCF depuis l'emploi du temps,
   proposer de planifier le déroulé, faire la différence entre les CCF de Bac pro et de Bac général, et arriver sur le CCF qui vient (demain : les terminales pro).
   - Dates : cases « CCF » de l'Emploi du temps (EPSD.edtCcf : activité = celle de la séquence que le CCF termine) + CCF planifiés ici (session : plan, date, h, dur).
   - Session ss:<act>:<classe> : voie, date, open, eq… + der (déroulé modifié [{t, min, ev}]), h (heure de début « HH:MM »), plan / dur (CCF planifié à la main).
   - Aucune fiche de leçon ni situation (eps-shell.js : lecons:false). */
const ACTN={esc:'Escalade',bad:'Badminton',ct:'Cross training',ori:"Course d'orientation",vol:'Volley-ball',dan:'Danse',acro:'Acrosport',rel:'Relais-vitesse',bk:'Basket-ball',bia:'Biathlon',nat:'Natation',tt:'Tennis de table',hb:'Handball',ult:'Ultimate',step:'Step'};
const actNom=a=>ACTS[a]?ACTS[a].nom:(ACTN[a]||a||'Activité ?');
const pad2=n=>String(n).padStart(2,'0');
const dayOf=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())};
const hmOf=t=>{const d=new Date(t);return pad2(d.getHours())+':'+pad2(d.getMinutes())};
const hmFR=h=>{const m=/^(\d+):(\d+)$/.exec(h||'');return m?(+m[1])+' h '+m[2]:''};
const minOf=h=>{const m=/^(\d+):(\d+)$/.exec(h||'');return m?(+m[1])*60+(+m[2]):480};
const hmMin=n=>{n=((n%1440)+1440)%1440;return pad2(Math.floor(n/60))+':'+pad2(n%60)};
const durFR=n=>n>=60?Math.floor(n/60)+' h'+(n%60?' '+pad2(n%60):''):n+' min';
const jourFR=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const jourC=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
function ccfEdt(from){try{return window.EPSD&&EPSD.edtCcf?EPSD.edtCcf(from)||[]:[]}catch(e){return[]}}
function ccfMatch(edtName){const L=lists();try{if(window.EPSD&&EPSD.clsMatch)return L.filter(o=>EPSD.clsMatch(edtName,o.nom))}catch(e){}
 const n=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,'').toUpperCase(),P=[edtName].concat(String(edtName).split(/[\/+,&]| et /));return L.filter(o=>P.some(p=>n(p)&&n(p)===n(o.nom)))}
/* tous les CCF à partir de « from » (ms), triés : EDT puis planifiés ici (sans doublon) */
function ccfList(from,to){const out=[],seen={},td=today();
 ccfEdt(from).forEach(x=>{if(to&&x.at>to)return;const C=ccfMatch(x.cls),day=dayOf(x.at),k=(x.act||'?')+'|'+day+'|'+x.cls;if(seen[k])return;seen[k]=1;
  const ids=cgIds(x.act,C.map(o=>o.id));out.push({k,src:'edt',at:x.at,end:x.end,act:x.act,cls:ids,nom:ids.length?ids.map(id=>(clsById(id)||{}).nom).join(' + '):x.cls,day,edt:x.cls,off:x.off||''})});
 /* CCF planifiés ici ; une classe réunie (TMELEC + TTBMA) est rangée sous la classe réunie */
 items('ss:').forEach(S=>{if(!S.plan||!S.date||!S.act||!S.cls)return;const at=new Date(S.date+'T'+(S.h||'08:00')+':00').getTime(),end=at+(+S.dur||120)*60000;
  if(end<from||(to&&at>to))return;const id=cgIds(S.act,[S.cls])[0]||S.cls;if(out.some(e=>e.act===S.act&&e.day===S.date&&e.cls.includes(id)))return;const c=clsById(id);
  out.push({k:S.act+'|'+S.date+'|#'+S.cls,src:'plan',at,end,act:S.act,cls:[id],pcls:S.cls,nom:c?c.nom:'?',day:S.date})});
 /* 14/12/2026 (remarque de l'enseignant le jour du CCF : « les dates de CCF n'apparaissent pas et je ne peux pas sélectionner l'épreuve ») : un CCF déjà préparé ici
    (groupes formés, ouvert, déroulé, étape lancée) apparaît toujours, même quand l'emploi du temps n'est pas (encore) sur la tablette : à sa date, ou aujourd'hui
    s'il a été préparé ces 3 derniers jours ; jamais en double avec un CCF de l'emploi du temps (même activité, même classe, à 7 jours près) */
 items('ss:').forEach(S=>{if(S.plan||!S.act||!ACTS[S.act]||!S.cls)return;const c=clsById(S.cls);if(!c)return;const id=cgIds(S.act,[S.cls])[0]||S.cls;if(id!==S.cls)return;
  const prep=(S.eq||[]).some(t=>(t.el||[]).length)||S.open||(Array.isArray(S.der)&&S.der.length)||S.step;if(!prep)return;
  const rec=Date.now()-(+S.u||0)<3*864e5,day=S.date&&S.date>=td?S.date:rec?td:'';if(!day)return;/* aujourd'hui ou plus tard seulement : pas de vieilles sessions dans « CCF passés » */
  const at=new Date(day+'T'+(S.h||'08:00')+':00').getTime(),end=Math.max(at+(+S.dur||120)*60000,new Date(day+'T23:59:00').getTime());if(end<from||(to&&at>to))return;
  if(out.some(e=>e.act===S.act&&e.cls.includes(id)&&Math.abs(e.at-at)<7*864e5))return;
  out.push({k:S.act+'|'+day+'|~'+S.cls,src:'ses',at,end,act:S.act,cls:[id],nom:c.nom,day})});
 out.forEach(e=>{e.voie=e.cls.length&&ACTS[e.act]?ses(e.act,e.cls[0]).voie:guessVoie(e.nom)});
 return out.sort((a,b)=>a.at-b.at)}
/* emploi du temps absent de la tablette : les dates de CCF en viennent → message + récupération tout de suite */
function edtAbsent(){try{return !!(window.EPSD&&EPSD.edtSlots)&&EPSD.edtSlots('','',Date.now(),1)===null}catch(e){return false}}
function edtFetch(){let sh=false;try{sh=!!(EPSD.shared&&EPSD.shared())}catch(e){}if(!sh){alert('Le partage entre tablettes n\'est pas réglé sur cette tablette (⚙ Réglages → Réglages communs → Partage entre tablettes) : l\'emploi du temps ne peut pas arriver. Tu peux planifier le CCF ici avec « ＋ Planifier un CCF ».');return}
 toast('Récupération de l\'emploi du temps…');try{Promise.resolve(EPSD.syncNow()).then(()=>setTimeout(()=>{render();if(edtAbsent())toast('Pas encore arrivé : vérifie le réseau, puis réessaie')},400))}catch(e){}}
addEventListener('eps-edt',()=>{if(isT()&&T.view==='plan'&&!document.querySelector('.mdl'))render()});
/* arrivée : le CCF qui vient (le premier, relié ou non à une classe) devient le CCF en cours ; refait seulement quand ce CCF change (autre CCF, classes reliées)
   13/12/2026 (remarque de l'enseignant : « ça sélectionne une classe au hasard ») : un CCF dont la classe n'est pas reliée ne choisit plus le CCF suivant ni une autre classe */
/* 14/12/2026 : le CCF du jour reste en tête toute la journée (avant : 3 h après sa fin, l'appli passait d'elle-même au CCF suivant, autre classe, pendant l'évaluation) */
function ccfFrom(){const d=new Date();d.setHours(0,0,0,0);return Math.min(Date.now()-3*3600e3,d.getTime())}
function planArrive(){if(!window.EPSD)return;const e=ccfList(ccfFrom())[0],sig=e?e.k+'|'+e.cls.join(','):'';if(T.autoK===sig)return;T.autoK=sig;T.autoD=today();
 if(e){T.pk=e.k;if(e.cls.length&&ACTS[e.act]){T.act=e.act;T.cls=e.cls[0]}else T.cls='';if(T.view==='act'||!e.cls.length){T.view='plan';try{if(window.EPSTCCF&&isT())EPSTCCF.mark('seq')}catch(x){}}}saveT()}
/* CCF affiché dans « Mes CCF » : une écriture dans sa session (déroulé, voie, ouverture) y reporte la date de l'emploi du temps */
let PLC=null;
function planFix(S){const e=PLC;if(T.view==='plan'&&e&&(e.src==='edt'||e.src==='ses')&&e.act===T.act&&e.cls.includes(T.cls)){S.date=e.day;if(!S.h&&e.src==='edt')S.h=hmOf(e.at)}}
function planCur(L){let e=L.find(x=>x.k===T.pk)||L.find(x=>x.act===T.act&&x.cls.includes(T.cls))||L.find(x=>x.cls.includes(T.cls))||L[0]||null;
 if(e){T.pk=e.k;if(ACTS[e.act]&&e.cls.length){if(T.act!==e.act)T.act=e.act;if(!e.cls.includes(T.cls))T.cls=e.cls[0]}else T.cls=''/* CCF sans classe reliée : aucune classe choisie (pas celle d'avant) */}PLC=e;return e}
function planPick(k,noR){const e=ccfList(Date.now()-200*864e5).find(x=>x.k===k);if(!e)return;T.pk=k;if(!e.cls.length)T.cls='';if(ACTS[e.act]&&e.cls.length){T.act=e.act;if(!e.cls.includes(T.cls))T.cls=e.cls[0];
  if(e.src==='edt')e.cls.forEach(id=>{const S=get(sesId(e.act,id));if(!S||S.date!==e.day||!S.h)sesPut(e.act,id,S=>{S.date=e.day;if(!S.h)S.h=hmOf(e.at)})});
  if(e.src==='ses'){const S=get(sesId(e.act,e.cls[0]));if(S&&S.date!==e.day)sesPut(e.act,e.cls[0],S=>{S.date=e.day})}}
 saveT();if(!noR)render()}

/* ---------- déroulé ---------- */
function derDef(P){const J=P.jeu,a=P.act;
 if(a==='esc')return [{t:'Accueil, appel, consignes de sécurité, vérification du matériel',min:5,ev:''},{t:'Échauffement général',min:10,ev:''},{t:'Projet d\'équipe : ordre de passage, zone visée'+(escBonusOn(J)?', '+escNbBonus(J,2)+' prise'+(escNbBonus(J,2)>1?'s':'')+' bonus':''),min:+J.projet||10,ev:'AFLP5'},{t:'Passages de la cordée sur les 2 voies tirées au sort (échauffement de '+J.echauf+' s sur la corde) · '+J.dureeEq+' min par équipe',min:+J.dureeEq||20,ev:'AFLP1 · AFLP2 · AFLP4'},{t:'Régulation des projets après le passage du 1er grimpeur',min:+J.regul||4,ev:'AFLP5'},{t:'Score de l\'équipe, choix de la répartition, rangement',min:10,ev:''}];
 if(a==='bk')return [{t:'Accueil, appel, équipes de '+J.nEq+', arbitres, rôles (échauffement général, spécifique avec ballon, étirements)',min:5,ev:'AFLP CAP 5'},{t:'Échauffement général, échauffement spécifique avec ballon (rôles des élèves)',min:12,ev:'AFLP CAP 5'},{t:'Matchs de '+J.duree+' min : malus choisi pour l\'adversaire ('+J.tMalus+' min), score parlant, 1 TM de '+J.tTM+'" par équipe ; toutes les équipes se rencontrent',min:50,ev:'AFLP CAP 1 · 2 · 4'},{t:'Étirements (rôle des élèves), classement, rangement',min:8,ev:'AFLP CAP 5'}];
 if(a==='bad')return [{t:'Accueil, appel, organisation des poules, rôles (joueur, coach, arbitre)',min:5,ev:''},{t:'Échauffement',min:10,ev:''},{t:'Création du panel de '+J.nStrat+' stratégies de zones',min:+J.tPanel||5,ev:'AFLP3'},{t:'Organisation des matchs (qui joue contre qui)',min:+J.tOrga||5,ev:'AFLP4'},{t:'Matchs : '+J.sets+' sets de '+J.pts+' points, choix du coach ('+J.tChoix+' min), '+J.tEntre+' min entre les sets',min:45,ev:'AFLP1 · AFLP2 · AFLP3'},{t:'Stratégie adverse devinée, classement de la poule, rangement',min:10,ev:''}];
 if(a==='ct')return [{t:'Accueil, appel, consignes',min:5,ev:''},{t:'Concertation du binôme : feuille de séance',min:+J.concert||15,ev:'AFLP3 · AFLP6'},{t:'Échauffement (prévu par le binôme)',min:10,ev:''},{t:'Production de la séance (EMOM, AMRAP ou FOR TIME), relevés de FC',min:+J.pratique||30,ev:'AFLP1 · AFLP2 · AFLP3'},{t:'Étirements, retour au calme, fiche individuelle',min:10,ev:''}];
 if(a==='ori')return [{t:'Accueil, appel, consignes, remise des cartes',min:5,ev:''},{t:'Échauffement',min:10,ev:''},{t:'Planification du projet commun (ordre des balises)',min:+J.tPlan||7,ev:'AFL2'},{t:'Course à deux',min:+J.tCol||20,ev:'AFL1'},{t:'Planification de la répartition des parcours individuels',min:+J.tRep||7,ev:'AFL2'},{t:'Courses individuelles',min:+J.tInd||20,ev:'AFL1'},{t:'Retour des cartons, bilan, choix de la répartition',min:10,ev:''}];
 return [{t:'Accueil, appel, consignes',min:5,ev:''},{t:'Échauffement',min:10,ev:''},{t:'Épreuve',min:60,ev:''},{t:'Bilan, rangement',min:10,ev:''}]}
function derOf(S,P){return Array.isArray(S&&S.der)&&S.der.length?S.der:derDef(P)}
function derStart(S,e){return (S&&S.h)||(e&&e.at?hmOf(e.at):'08:00')}
/* horaires de chaque étape à partir de l'heure de début */
function derRows(S,P,e){let t=minOf(derStart(S,e));return derOf(S,P).map(x=>{const r={t:x.t,min:+x.min||0,ev:x.ev||'',h:hmMin(t)};t+=r.min;return r})}
function derUpd(f){const S=ses(T.act,T.cls),P=proto(T.act,S.voie);if(!P)return;sesPut(T.act,T.cls,S=>{planFix(S);if(!Array.isArray(S.der)||!S.der.length)S.der=clone(derDef(P));f(S)});render()}
function derMin(i,d){derUpd(S=>{const x=S.der[i];if(x)x.min=Math.max(0,Math.min(240,(+x.min||0)+d))})}
function derTxt(i,v){derUpd(S=>{if(S.der[i])S.der[i].t=String(v||'').trim()||S.der[i].t})}
function derEv(i,v){derUpd(S=>{if(S.der[i])S.der[i].ev=String(v||'').trim()})}
function derUp(i){if(i<1)return;derUpd(S=>{const x=S.der.splice(i,1)[0];S.der.splice(i-1,0,x)})}
function derDel(i){if(!confirm('Retirer cette étape du déroulé ?'))return;derUpd(S=>{S.der.splice(i,1)})}
function derAdd(){derUpd(S=>{S.der.push({t:'Nouvelle étape',min:5,ev:''})})}
function derReset(){if(!confirm('Reprendre le déroulé proposé d\'après le protocole ? Tes modifications du déroulé seront perdues.'))return;sesPut(T.act,T.cls,S=>{delete S.der});render()}
function derH(d){const S=ses(T.act,T.cls),e=ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk);sesPut(T.act,T.cls,S2=>{planFix(S2);S2.h=hmMin(minOf(derStart(S,e))+d)});render()}
function derPrint(){PRSEL[T.act]=['lecon'];lset('ccf.prsel',PRSEL);go('print')}

/* ---------- écran ---------- */
function planScreen(m){const now=Date.now(),L=ccfList(ccfFrom()),f=T.pf||'all',F=L.filter(e=>f==='all'||e.voie===f),cur=planCur(F.length?F:L);saveT();
 const P0=ccfList(now-200*864e5,ccfFrom()).filter(e=>!L.some(x=>x.k===e.k)).reverse();
 const nb=v=>L.filter(e=>e.voie===v).length;
 let h=`<div class="wrap"><div class="row wrapf"><h2 class="h2" style="flex:1;margin:0">📅 Mes CCF</h2>
  <div class="sgm">${[['all','Tous',L.length]].concat(VOIE_K.filter(v=>v!=='cap'||nb('cap')).map(v=>[v,VOIES[v],nb(v)])).map(x=>`<button class="${f===x[0]?'on':''}" onclick="T.pf='${x[0]}';T.pk='';saveT();render()">${x[1]} (${x[2]})</button>`).join('')}</div>
  <button class="b s p" onclick="planNew()">＋ Planifier un CCF</button></div>`;
 if(edtAbsent())h+=`<div class="card warn"><b>L'emploi du temps n'est pas sur cette tablette</b> : les dates de CCF en viennent. <button class="b s p" onclick="edtFetch()">🔄 Le récupérer</button><p class="mut sm" style="margin:6px 0 0">Les CCF déjà préparés (groupes formés) restent affichés ci-dessous ; sinon « ＋ Planifier un CCF ».</p></div>`;
 if(!F.length)h+=`<div class="card soft"><b>Aucun CCF ${VOIES[f]?'de '+VOIES[f]+' ':''}à venir.</b><p class="mut">Les dates viennent des cases « CCF » de ton Emploi du temps (Planif EPS). Tu peux aussi en planifier un ici.</p></div>`;
 else h+=`<div class="tblw"><table class="tbl pl-t" data-eps-nosort><thead><tr><th>Date</th><th>Classe</th><th>Activité</th><th>Voie</th><th>État</th></tr></thead><tbody>${F.map(e=>planRow(e,cur)).join('')}</tbody></table></div>`;
 if(cur)h+=planDetail(cur);
 if(P0.length)h+=`<details class="card"><summary><b>CCF passés (${P0.length})</b></summary><div class="tblw" style="margin-top:8px"><table class="tbl pl-t" data-eps-nosort><tbody>${P0.map(e=>planRow(e,cur)).join('')}</tbody></table></div></details>`;
 m.innerHTML=h+'</div>';
 m.querySelectorAll('tr[data-pk]').forEach(r=>r.onclick=()=>planTap(r.dataset.pk))}
function planRow(e,cur){const S=e.cls.length&&ACTS[e.act]?get(sesId(e.act,e.cls[0])):null,n=S&&S.eq?S.eq.filter(t=>(t.el||[]).length).length:0;
const etat=!e.cls.length?'<b style="color:#B45309">🔗 Classes à relier</b>':S&&S.open?'<b style="color:#2E7D4F">● Ouvert sur les tablettes</b>':n?n+(e.act==='esc'?' équipes':' binômes'):'<span class="mut">À préparer</span>';
 return `<tr data-pk="${esc(e.k)}" class="${cur&&cur.k===e.k?'on':''}"><td><b>${esc(jourC(e.day))}</b><br><small>${esc(hmFR(S&&S.h&&e.src!=='edt'?S.h:hmOf(e.at)))}</small>${e.off?`<br><small style="color:#B45309">⚠ Pronote : ${esc(e.off)}</small>`:''}</td><td><b>${esc(e.nom)}</b></td><td>${esc(actNom(e.act))}</td><td><span class="vo ${e.voie}">${esc(VOIES[e.voie]||'')}</span></td><td>${etat}</td></tr>`}
function planDetail(e){const A=ACTS[e.act];
 let h=`<div class="card pl-d"><div class="row wrapf"><div style="flex:1"><h3 style="margin:0">CCF ${esc(actNom(e.act))} · ${esc(e.nom)}</h3><p class="mut" style="margin:2px 0 0">${esc(jourFR(e.day))} · ${esc(hmFR(hmOf(e.at)))} → ${esc(hmFR(hmOf(e.end)))}${e.src==='edt'?' · d\'après l\'emploi du temps':e.src==='ses'?' · préparé ici':' · planifié ici'}</p></div>
  ${!T.prep&&e.cls.length&&ACTS[e.act]?'<button class="b s p" onclick="prepOpen()">🧰 Préparer le CCF</button>':''}${e.src==='plan'?`<button class="b s" onclick="planNew(true)">📅 Changer la date</button><button class="b s" onclick="planDel()">Retirer</button>`:''}</div>`;
 if(!A)return h+`<p class="card warn">Pas encore de protocole de CCF pour ${esc(actNom(e.act))} dans l'appli. Envoie-le à Claude dans la conversation.</p></div>`;
 if(!e.cls.length||(ALS&&ALS.edit&&ALS.edt===e.edt))return h+alHtml(e)+'</div>';
 const al=e.edt&&window.EPSD&&EPSD.edtAlias?EPSD.edtAlias.get(e.edt):[];if(al.length)h+=`<p class="mut sm" style="margin:4px 0 0">🔗 « ${esc(e.edt)} » de l'emploi du temps = ${esc(al.join(' + '))} <button class="b s" onclick="alEdit()">Modifier</button></p>`;
 if(e.cls.length>1)h+=`<div class="chips">${e.cls.map(id=>{const c=clsById(id);return `<button class="chip${id===T.cls?' on':''}" onclick="T.cls='${id}';saveT();render()">${esc(c?c.nom:'?')}</button>`}).join('')}</div>`;
 const c=clsById(T.cls),S=ses(T.act,T.cls),P=proto(T.act,S.voie);
 h+=`<div class="row wrapf" style="margin:10px 0"><span class="lab">Voie</span><div class="sgm">${voiesFor(T.act,S.voie).map(v=>`<button class="${S.voie===v?'on':''}" onclick="sesSet('voie','${v}')">${VOIES[v]}${hasProto(T.act,v)?'':' · à venir'}</button>`).join('')}</div>
  <span class="lab">Tablettes</span><div class="sgm"><button class="${S.open?'':'on'}" onclick="sesSet('open',false)">CCF fermé</button><button class="${S.open?'on':''}" onclick="sesSet('open',true)">Ouvert aux élèves</button></div></div>`;
 if(!P)return h+noProto(S)+'</div>';
 if(T.prep)return h+prepHtml(e,c,S,P)+'</div>';
 /* avant le CCF : ce qui est prêt, un appui pour y aller */
 const eq=(S.eq||[]).filter(t=>(t.el||[]).length),PR=[[eq.length>0,'👥 Groupes',eq.length?eq.length+' formé'+(eq.length>1?'s':''):'à former',"go('cls')"]];
 if(T.act==='esc'&&escTirMode(S,P.jeu)){const tir=eq.filter(t=>{const v=(get('tm:esc:'+T.cls+':'+t.id)||{}).voies||{};return v.A&&v.B}).length;PR.push([eq.length&&tir===eq.length,'🎲 Voies tirées',eq.length?tir+' / '+eq.length:'—',"go('eval')"])}
 PR.push([null,'🔒 Accès des élèves',accTxt(S),'accOpen()'],[null,'🖨 Documents','déroulé, fiches, grille',"go('print')"],[null,'📜 Protocole','et document d\'origine',`go('proto',{pv:'${S.voie}'})`]);
 h+=`<div class="prep">${PR.map(x=>`<button class="${x[0]===true?'ok':x[0]===false?'ko':''}" onclick="${x[3]}"><b>${x[1]}</b><small>${esc(x[2])}</small></button>`).join('')}</div>`;
 h+=derHtml(S,P,e);
 h+=`<div class="row wrapf" style="margin-top:14px"><button class="b p" onclick="go('suivi')">📡 Suivre l'épreuve</button><button class="b" onclick="go('eval')">📋 Évaluer</button></div></div>`;
 return h}

/* ---------- planifier un CCF à la main (classe, activité, date proposée d'après l'emploi du temps) ---------- */
let NP=null;
function planNew(edit){const e=edit?ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk):null,S=e?ses(e.act,e.pcls||e.cls[0]):null;
 NP={cls:e?e.cls[0]:T.cls||'',act:e?e.act:T.act||Object.keys(ACTS)[0],date:S?S.date:'',h:S&&S.h||'',dur:+(S&&S.dur)||0,old:e&&e.src==='plan'?{act:e.act,cls:e.pcls||e.cls[0]}:null};
 document.querySelectorAll('.mdl').forEach(x=>x.remove());const d=modal('<div data-np></div>',{wide:1});npDraw(d)}
function npDraw(d){{const g=cgOf(NP.act,NP.cls);if(g)NP.cls=g.id}const L=classesFor(NP.act,false),c=clsById(NP.cls);/* 14/12/2026 : classes du CCF pour l'activité (une classe réunie, ex. TPRO, à la place de TMELEC et TTBMA) */
 let sl=[];try{if(c&&window.EPSD&&EPSD.edtSlots)sl=EPSD.edtSlots(c.nom,NP.act,Date.now(),12)||[]}catch(x){}
 const cur=NP.date?NP.date+'T'+(NP.h||'08:00'):'';
 d.querySelector('[data-np]').innerHTML=`<h3>📅 Planifier un CCF</h3>
 <p class="lab" style="margin:10px 0 4px">Classe</p><div class="chips">${L.map(o=>`<button class="chip${o.id===NP.cls?' on':''}" data-npc="${o.id}">${esc(o.nom)}</button>`).join('')||'<span class="mut">Aucune liste d\'élèves.</span>'}</div>
 <p class="lab" style="margin:10px 0 4px">Activité</p><div class="sgm">${Object.keys(ACTS).map(a=>`<button class="${a===NP.act?'on':''}" data-npa="${a}">${esc(ACTS[a].nom)}</button>`).join('')}</div>
 <p class="lab" style="margin:12px 0 4px">Date${sl.length?' : prochains cours de cette activité dans ton emploi du temps':''}</p>
 ${sl.length?`<div class="chips">${sl.map(x=>{const v=dayOf(x.at)+'T'+hmOf(x.at);return `<button class="chip${v===cur?' on':''}" data-nps="${x.at}|${x.end}">${esc(jourC(dayOf(x.at)))} · ${esc(hmFR(hmOf(x.at)))}</button>`}).join('')}</div>`:c?'<p class="mut sm">Aucun cours de cette activité trouvé pour cette classe dans ton emploi du temps : choisis la date ci-dessous.</p>':''}
 <div class="row wrapf" style="margin-top:6px"><span class="lab">Autre date</span><input type="date" data-npd value="${esc(NP.date)}"><input type="time" data-nph value="${esc(NP.h||'08:00')}" step="300"></div>
 <div class="row end" style="margin-top:14px"><button class="b" data-x>Annuler</button><button class="b p" data-npok ${NP.cls&&NP.act&&NP.date?'':'disabled'}>✓ Planifier</button></div>`;
 const q=s=>d.querySelector(s);
 d.querySelectorAll('[data-npc]').forEach(b=>b.onclick=()=>{NP.cls=b.dataset.npc;npDraw(d)});
 d.querySelectorAll('[data-npa]').forEach(b=>b.onclick=()=>{NP.act=b.dataset.npa;npDraw(d)});
 d.querySelectorAll('[data-nps]').forEach(b=>b.onclick=()=>{const [a,z]=b.dataset.nps.split('|').map(Number);NP.date=dayOf(a);NP.h=hmOf(a);NP.dur=Math.round((z-a)/60000);npDraw(d)});
 q('[data-npd]').onchange=ev=>{NP.date=ev.target.value;NP.dur=0;npDraw(d)};q('[data-nph]').onchange=ev=>{NP.h=ev.target.value;NP.dur=0;npDraw(d)};
 q('[data-npok]').onclick=()=>{if(!NP.cls||!NP.act||!NP.date)return;const o=NP.old;if(o&&(o.act!==NP.act||o.cls!==NP.cls))sesPut(o.act,o.cls,S=>{S.plan=0});
  sesPut(NP.act,NP.cls,S=>{S.plan=1;S.date=NP.date;S.h=NP.h||'08:00';S.dur=NP.dur||120});T.act=NP.act;T.cls=NP.cls;T.pk='';T.pf='all';saveT();d.remove();toast('CCF planifié');go('plan')}}
function planDel(){const e=ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk);if(!e||e.src!=='plan')return;if(!confirm('Retirer ce CCF de « Mes CCF » ? Les équipes et les évaluations restent.'))return;sesPut(e.act,e.pcls||e.cls[0],S=>{S.plan=0});T.pk='';saveT();render()}

/* 🔗 classe de l'emploi du temps sans liste du même nom (« TPRO » = TMELEC + TTBMA, 13/12/2026) : l'enseignant touche les listes qui la composent ;
   le lien est commun (EPSD.edtAlias, synchronisé) : il sert aussi à l'accueil, aux prochains cours et aux dates proposées ici */
let ALS=null;
function alHtml(e){if(!ALS||ALS.edt!==e.edt)ALS={edt:e.edt,sel:(window.EPSD&&EPSD.edtAlias?EPSD.edtAlias.get(e.edt):[]).slice()};
 const L=alList();
 return `<div class="card soft"><b>🔗 « ${esc(e.edt)} » dans ton emploi du temps : quelles listes d'élèves ?</b><p class="mut sm" style="margin:4px 0 8px">Touche les classes qui forment ce groupe (par exemple TMELEC et TTBMA). Le lien sert partout : CCF, accueil, prochains cours.</p>
 <div class="chips">${L.map((o,i)=>`<button class="chip${ALS.sel.includes(o.nom)?' on':''}" onclick="alTog(${i})">${esc(o.nom)}</button>`).join('')||'<span class="mut">Aucune liste d\'élèves.</span>'}</div>
 <div class="row wrapf" style="margin-top:8px"><button class="b p" onclick="alSave()" ${ALS.sel.length?'':'disabled'}>✓ Relier ${ALS.sel.length?'à '+esc(ALS.sel.join(' + ')):''}</button>${ALS.edit?'<button class="b" onclick="ALS=null;render()">Annuler</button>':''}</div></div>`}
function alList(){return lists().filter(ccfCls).sort((a,b)=>{const ta=/^T(?!\d)|terminale/i.test(a.nom),tb=/^T(?!\d)|terminale/i.test(b.nom);return (tb-ta)||a.nom.localeCompare(b.nom,'fr',{numeric:true})})}
function alTog(i){const o=alList()[i];if(!o||!ALS)return;ALS.sel=ALS.sel.includes(o.nom)?ALS.sel.filter(x=>x!==o.nom):ALS.sel.concat(o.nom);render()}
function alSave(){if(!ALS||!ALS.sel.length||!window.EPSD||!EPSD.edtAlias)return;EPSD.edtAlias.set(ALS.edt,ALS.sel);toast('« '+ALS.edt+' » relié à '+ALS.sel.join(' + '));ALS=null;render()}
function alEdit(){const e=ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk);if(!e||!e.edt||!window.EPSD||!EPSD.edtAlias)return;ALS={edt:e.edt,sel:lists().filter(o=>e.cls.includes(o.id)).map(o=>o.nom),edit:1};render()}
/* déroulé minuté (détail du CCF et étape 4 de la préparation) */
function derHtml(S,P,e){ const R=derRows(S,P,e),tot=R.reduce((s,x)=>s+x.min,0),cren=Math.round((e.end-e.at)/60000),fin=hmMin(minOf(derStart(S,e))+tot);
return `<div class="row wrapf" style="margin:16px 0 6px"><h3 style="flex:1;margin:0">Déroulé du CCF</h3><span class="lab">Début</span><div class="sgm"><button onclick="derH(-5)">−</button><button class="on" style="min-width:86px">${esc(hmFR(derStart(S,e)))}</button><button onclick="derH(5)">+</button></div></div>
 <div class="tblw"><table class="tbl der" data-eps-nosort><colgroup><col style="width:72px"><col><col style="width:190px"><col style="width:150px"><col style="width:96px"></colgroup><thead><tr><th>Horaire</th><th>Étape</th><th>Durée</th><th>Évalué</th><th></th></tr></thead><tbody>${R.map((x,i)=>`<tr><td class="h">${esc(hmFR(x.h))}</td>
  <td><input class="dt" value="${esc(x.t)}" onchange="derTxt(${i},this.value)"></td>
  <td><div class="sgm mn"><button onclick="derMin(${i},-1)">−</button><button class="on">${x.min} min</button><button onclick="derMin(${i},1)">+</button></div></td>
  <td><input class="de" value="${esc(x.ev)}" placeholder="—" onchange="derEv(${i},this.value)"></td>
  <td class="ac"><button class="b s" onclick="derUp(${i})" ${i?'':'disabled'} aria-label="Monter">↑</button><button class="b s" onclick="derDel(${i})" aria-label="Retirer">✕</button></td></tr>`).join('')}</tbody></table></div>
 <div class="row wrapf" style="margin-top:8px"><span class="${tot>cren?'warn':'mut'}" style="flex:1;padding:4px 8px">Fin prévue à ${esc(hmFR(fin))} · total ${esc(durFR(tot))}${cren>0?' · créneau de '+esc(durFR(cren)):''}${tot>cren?' : le déroulé dépasse le créneau':''}</span>
  <button class="b s" onclick="derAdd()">＋ Étape</button>${Array.isArray(S.der)&&S.der.length?'<button class="b s" onclick="derReset()">↺ Déroulé du protocole</button>':''}<button class="b s" onclick="derPrint()">🖨 Imprimer le déroulé</button></div>`}
/* ---------- 🧰 Préparer le CCF (13/12/2026, demande de l'enseignant : double appui sur un CCF, « À préparer », pour lancer la préparation :
   « mettre en place les consignes et les outils ») : 5 étapes, chacune reprend ce qui existe déjà (groupes, accès des élèves, tirage, déroulé, ouverture) ---------- */
const PREP=[['grp','1 · Groupes'],['cons','2 · Consignes'],['out','3 · Outils des élèves'],['der','4 · Déroulé'],['go','5 · Ouvrir']];
let LCK={k:'',t:0};
function planTap(k){const now=Date.now(),dbl=LCK.k===k&&now-LCK.t<450;LCK={k,t:dbl?0:now};if(dbl){prepOpen(k);return}if(k!==T.pk)planPick(k)}
function prepOpen(k){if(k&&k!==T.pk)planPick(k,1);const e=ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk);if(!e||!e.cls.length||!ACTS[e.act]){render();return}T.prep=1;if(!PREP.some(x=>x[0]===T.ps))T.ps='grp';saveT();render();setTimeout(()=>{const w=document.querySelector('.prepw');if(w)w.scrollIntoView({block:'start',behavior:'smooth'})},60)}
function prepGo(s){T.ps=s;saveT();render()}
function prepOk(k,S){const eq=(S.eq||[]).filter(t=>(t.el||[]).length);return k==='grp'?eq.length>0:k==='cons'?!!S.cons:k==='go'?!!S.open:false}
function consSet(v){sesPut(T.act,T.cls,S=>{planFix(S);S.cons=String(v||'').trim()});render()}
function consProto(){const P=proto(T.act,ses(T.act,T.cls).voie);if(!P)return;const S=ses(T.act,T.cls);if(S.cons&&!confirm('Remplacer les consignes actuelles par le principe du protocole ?'))return;consSet(P.principe.map(x=>'• '+x).join('\n'))}
function prepVue(){try{localStorage.setItem('eps.vue.libre','2')}catch(e){}const f=document.querySelector('.epst-vue iframe');if(f)f.removeAttribute('src');try{EPSTCCF.go('vue')}catch(e){}}
function prepHtml(e,c,S,P){const s=PREP.some(x=>x[0]===T.ps)?T.ps:'grp',i=PREP.findIndex(x=>x[0]===s),eq=(S.eq||[]).filter(t=>(t.el||[]).length);
 let h=`<div class="prepw"><div class="row wrapf"><h3 style="flex:1;margin:0">🧰 Préparer le CCF</h3><button class="b s" onclick="T.prep=0;saveT();render()">✕ Fermer</button></div>
 <div class="sgm pst">${PREP.map(x=>`<button class="${x[0]===s?'on':''}" onclick="prepGo('${x[0]}')">${x[1]}${prepOk(x[0],S)?' ✓':''}</button>`).join('')}</div><div class="psb">`;
 if(s==='grp'){const free=people(c).filter(p=>!teamOf(S,p.k)).length;
  h+=eq.length?`<div class="tblw"><table class="tbl" data-eps-nosort><tbody>${eq.map(t=>`<tr><td style="width:1%;white-space:nowrap"><b>${esc(t.nom)}</b></td><td>${t.el.map(k=>esc(pname(c,k))).join(' · ')}</td></tr>`).join('')}</tbody></table></div>${free?`<p class="warn" style="padding:6px 10px">${free} élève${free>1?'s':''} sans groupe</p>`:''}`:'<p class="mut">Aucun groupe pour l\'instant.</p>';
  h+=eqNHtml(S)+tpcHtml(S)+pjHtml(S)+`<div class="row wrapf" style="margin-top:8px">${eq.length?'':`<button class="b p" onclick="eqAuto()">🎲 Former au hasard (${eqSize()} par groupe)</button>`}<button class="b" onclick="go('cls')">👥 ${eq.length?'Voir ou modifier les groupes':'Former les groupes à la main'}</button></div>`}
 else if(s==='cons')h+=`<p class="mut sm" style="margin:0 0 6px">Affichées en tête de l'épreuve sur les tablettes des élèves.</p><textarea class="ta" rows="7" onchange="consSet(this.value)" placeholder="Consignes du jour…">${esc(S.cons||'')}</textarea>
  <div class="row wrapf" style="margin-top:6px"><button class="b s" onclick="consProto()">📜 Reprendre le principe du protocole</button>${S.cons?'<button class="b s" onclick="consSet(\'\')">Vider</button>':''}</div>`;
 else if(s==='out'){const acc=accOf(S),TB=['Épreuve','Mon équipe'].concat(+acc.obs?['Observer']:[],+acc.choix?['Mon choix']:[],+acc.proto?['Règles']:[],acc.res!=='non'?['Ressources']:[]);
  h+=`<p style="margin:0 0 6px"><b>Ce que les élèves ont sur leur tablette :</b> ${TB.map(esc).join(' · ')}${+acc.verrou?' · tablette gardée sur le CCF':''}</p>
  <div class="row wrapf"><button class="b" onclick="accOpen()">🔒 Régler l'accès des élèves</button><button class="b" onclick="prepVue()">👁 Essayer les outils comme un élève</button><button class="b" onclick="go('edit',{pv:'${S.voie}'})">✏️ Critères d'observation et règles</button></div>`;
  if(T.act==='esc')h+=escTirCard(c,S,P)}
 else if(s==='der')h+=derHtml(S,P,e);
 else h+=`<div class="prep" style="margin:0">${PREP.slice(0,3).map(x=>`<button class="${prepOk(x[0],S)?'ok':x[0]==='out'?'':'ko'}" onclick="prepGo('${x[0]}')"><b>${x[1]}</b><small>${prepOk(x[0],S)?'prêt':x[0]==='out'?'à vérifier':'à faire'}</small></button>`).join('')}</div>
  <div class="row wrapf" style="margin-top:12px"><span class="lab">Tablettes</span><div class="sgm"><button class="${S.open?'':'on'}" onclick="sesSet('open',false)">CCF fermé</button><button class="${S.open?'on':''}" onclick="sesSet('open',true)">Ouvert aux élèves</button></div>
  <button class="b" onclick="ccfSend()">📲 Envoyer sur les tablettes</button><button class="b" onclick="derPrint()">🖨 Imprimer le déroulé</button><button class="b p" onclick="T.prep=0;saveT();go('suivi')">📡 Suivre l'épreuve</button></div>`;
 return h+`</div><div class="row end" style="margin-top:10px">${i>0?`<button class="b" onclick="prepGo('${PREP[i-1][0]}')">← Retour</button>`:''}${i<PREP.length-1?`<button class="b p" onclick="prepGo('${PREP[i+1][0]}')">Suivant →</button>`:''}</div></div>`}
/* ▶ Étapes du CCF lancées depuis 📡 Suivi (13/12/2026, demande de l'enseignant : « depuis mon onglet Suivi, lancer les différentes étapes ») :
   S.step = {i, t, at, min} dans la session de chaque classe du CCF (synchronisée) ; les tablettes des élèves montrent l'étape et son temps (eleve.js, minuterie d'init.js) */
function stepCur(S){const s=S&&S.step;return s&&s.at&&Date.now()-s.at<6*3600e3?s:null}
function stepCls(){const e=ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk&&x.act===T.act&&x.cls.includes(T.cls));return e?e.cls:[T.cls]}
function stepEnt(){return ccfList(Date.now()-200*864e5).find(x=>x.k===T.pk&&x.act===T.act&&x.cls.includes(T.cls))||null}
function cdTxt(end){const r=Math.round((end-Date.now())/1000),a=Math.abs(r);return (r<0?'+':'')+Math.floor(a/60)+':'+String(a%60).padStart(2,'0')}
function stepBar(S,P){const R=derRows(S,P,stepEnt()),st=stepCur(S);
 return `<div class="card stb"><div class="row wrapf"><b style="flex:1">▶ Étapes du CCF</b>${st?`<span class="stcd" data-stcd="${st.at+st.min*60000}">${cdTxt(st.at+st.min*60000)}</span><button class="b s" onclick="stepStop()">■ Arrêter</button>`:''}<button class="b s" onclick="ccfSend()">📲 Envoyer le CCF sur les tablettes</button></div>
 <div class="stp">${R.map((x,i)=>`<button class="${st&&st.i===i?'on':''}${st&&i<st.i?' done':''}" onclick="stepGo(${i})"><small>${esc(hmFR(x.h))} · ${x.min} min</small><b>${esc(x.t)}</b></button>`).join('')}</div>
 ${st?'':'<p class="mut sm" style="margin:6px 0 0">Touche une étape pour la lancer : les tablettes des élèves affichent l\'étape et son temps.</p>'}</div>`}
function stepGo(i){const S=ses(T.act,T.cls),P=proto(T.act,S.voie);if(!P)return;const x=derRows(S,P,stepEnt())[i];if(!x)return;const st=stepCur(S);if(st&&st.i===i)return;
 stepCls().forEach(id=>sesPut(T.act,id,S2=>{S2.step={i,t:x.t,at:Date.now(),min:x.min}}));try{EPSD.syncOne(KEY)}catch(e){}toast('Étape lancée : '+x.t);render()}
function stepStop(){stepCls().forEach(id=>sesPut(T.act,id,S=>{delete S.step}));try{EPSD.syncOne(KEY)}catch(e){}render()}
/* 📲 les tablettes allumées ouvrent le CCF (et la classe quand le CCF n'en a qu'une) : signal « Préparer les tablettes » d'eps-home.js */
/* 🩺 le script de partage a-t-il bien reçu le CCF ouvert ? (14/12/2026) : résultat dans la bande du Suivi */
const CK={t:'',b:0};
function ccfCheck(){const ids=stepCls().map(id=>sesId(T.act,id));CK.b=1;CK.t='⏳ Vérification…';if(T.view==='suivi')render();
 const fin=m=>{CK.b=0;CK.t=m+' ('+new Date().toTimeString().slice(0,5)+')';if(T.view==='suivi')render()};
 try{EPSD.syncOne(KEY)}catch(e){}
 setTimeout(()=>EPSD.checkSrv(KEY,ids).then(r=>{const ok=r.ok&&Object.keys(r.ok).length&&Object.keys(r.ok).every(k=>r.ok[k]);
  fin(!r.cfg?'⚠ Le partage entre tablettes n\'est pas réglé sur cette tablette':!r.store?'⚠ Magasin du CCF non relié au partage':!r.reach?'⚠ Le serveur de partage ne répond pas (réseau ou clé)':ok?'✅ Le serveur a bien reçu le CCF'+(r.pend?' · '+r.pend+' autre'+(r.pend>1?'s':'')+' élément'+(r.pend>1?'s':'')+' en attente':''):'⚠ Le serveur n\'a pas encore reçu le CCF ('+r.pend+' élément'+(r.pend>1?'s':'')+' en attente) : réessaie dans 20 s')},()=>fin('⚠ Vérification impossible')),1500)}
function ccfSend(){const L=stepCls(),c=L.length===1?clsById(L[0]):null,S=ses(T.act,T.cls);if(!S.open&&!confirm('Le CCF est fermé : l\'ouvrir aux élèves et l\'envoyer sur les tablettes ?'))return;
 if(!S.open)L.forEach(id=>sesPut(T.act,id,S2=>{S2.open=true;planFix(S2)}));let ok=false;try{ok=EPSD.prepSend('ccf',c?c.nom:'')}catch(e){}if(ok)setTimeout(ccfCheck,9000);toast(ok?'📲 Envoyé : les tablettes allumées ouvrent le CCF'+(c?' de '+c.nom:'')+' (8 à 20 s)':'Envoi impossible');render()}

