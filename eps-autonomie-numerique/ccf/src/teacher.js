/* ================== ÉTAT DE LA TABLETTE (non partagé) ================== */
function lget(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function lset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
let T=Object.assign({act:'',cls:'',view:'eval',el:'',all:false,pv:'pro'},lget('ccf.t',{}));
let E=Object.assign({cls:'',act:'',team:'',tab:'pra',me:''},lget('ccf.e',{}));
const saveT=()=>lset('ccf.t',T),saveE=()=>lset('ccf.e',E);
const TABOF={plan:'seq',eval:'eval',fiche:'eval',cls:'cls',team:'cls',match:'cls',bil:'bil',proto:'bib',res:'bib',print:'bib',obs:'eval',edit:'reg',act:'reg',suivi:'suivi',pres:'pres'};
function go(v,o){Object.assign(T,o||{});if(!['fiche','bil'].includes(v))T.sq=false;T.view=v;saveT();try{if(window.EPSTCCF&&isT()){EPSTCCF.closePanel();EPSTCCF.mark(TABOF[v]||'eval')}}catch(e){}render();window.scrollTo(0,0)}

/* ================== BARRE DU HAUT ================== */
function bar(){const t=isT(),A=ACTS[t?T.act:E.act],c=clsById(t?T.cls:E.cls),S=A&&c?ses(t?T.act:E.act,c.id):null;
 const sub=[A?'CCF '+A.nom:'Contrôle en cours de formation',S?VOIES[S.voie]:'',c?c.nom:''].filter(Boolean).join(' · ');
 $('#hd').style.setProperty('--app',COL);
 let TB='';if(!t&&S&&E.team&&+S.tpc!==0){const b=tabBlockOf(S,E.team,E.cls,E.act);if(b)TB=`<span class="tabid" style="${tabSty(b.no)}" title="Numéro de cette tablette">📱 <b>${b.no}</b></span>`}
 $('#hd').classList.toggle('tabc',!!TB);if(TB)$('#hd').style.setProperty('--tc',tabCol(tabBlockOf(S,E.team,E.cls,E.act).no));
 $('#hd').innerHTML=`<div class="ei" data-eps-logo title="CCF">${svgIco(ICO_CCF)}</div><div class="ht"><h1>CCF</h1><p>${esc(sub)}</p></div>${TB}<span data-eps-bar></span>`+
 (t?`${T.act?'<button class="tb" onclick="go(\'act\')">🔀 Activité</button>':''}<button class="tb" onclick="lockApp()">🔓 Quitter</button>`:(E.cls?`<button class="tb" onclick="eleveClasse()">⇄ Classe</button>`:''));
 try{window.EPSD&&EPSD.refresh&&EPSD.refresh()}catch(e){}}

/* ================== RENDU ================== */
function render(){DB=ld();SQ=!!(isT()&&T.sq&&['fiche','bil'].includes(T.view)&&T.act&&T.cls&&get('sq:'+T.act+':'+T.cls));bar();const m=$('#m');if(isT()){verrouSet(false);renderT(m)}else renderE(m)}
function renderT(m){planArrive();if(T.view==='plan')return planScreen(m);if(!T.act||T.view==='act')return actScreen(m);
 if(!['eval','fiche','cls','bil','proto','edit','res','team','match','print','obs','suivi','pres'].includes(T.view))T.view='eval';
 ({eval:evalScreen,fiche:ficheScreen,cls:clsScreen,bil:bilScreen,proto:protoScreen,edit:editScreen,res:resScreen,team:teamScreenT,match:matchScreenT,print:printScreen,obs:obsScreenT,suivi:suiviScreen,pres:presScreen})[T.view](m)}

/* ---------- choix de l'activité ---------- */
function actScreen(m){
 m.innerHTML=`<div class="wrap"><h2 class="h2">Choisis l'activité du CCF</h2><p class="mut">Chaque activité a son protocole (Bac pro, Bac général), sa forme de pratique pour les élèves et l'évaluation /20. Les protocoles sont modifiables (⚙ Réglages → Modifier le protocole).</p>
 <div class="tiles">${Object.keys(ACTS).map(a=>{const A=ACTS[a];return `<button class="tile" style="--c:${A.color}" onclick="go('plan',{act:'${a}',pk:''})"><span class="ti">${svgIco(A.icon)}</span><span><b>${esc(A.nom)}</b><small>${voiesFor(a).map(v=>VOIES[v]+(hasProto(a,v)?' ✓':' · à venir')).join(' · ')}</small><small>${esc(A.eq)}</small></span></button>`}).join('')}</div>
 <p class="mut" style="margin-top:18px">Les protocoles du Bac général arriveront ici dès que tu les enverras.</p></div>`}

/* ---------- puces des classes ---------- */
function clsChips(){const L=classesFor(T.act,T.all);
 return `<div class="chips">${L.map(o=>{const S=get(sesId(T.act,o.id));return `<button class="chip${o.id===T.cls?' on':''}" onclick="go('${T.view==='fiche'?'eval':T.view}',{cls:'${o.id}'})">${esc(o.nom)}${S&&S.open?' <i>●</i>':''}</button>`}).join('')}
 <label class="tg"><input type="checkbox" ${T.all?'checked':''} onchange="go(T.view,{all:this.checked})"> toutes les classes</label>${['pres','cls','plan'].includes(T.view)||!L.length?'<button class="b s" onclick="clsManual()">✍ Nouvelle classe saisie à la main</button>':''}</div>`+(L.length?'':'<p class="mut">Aucune classe attribuée à cette activité. Coche « toutes les classes », ou attribue l\'activité dans Réglages communs → Listes d\'élèves.</p>')}
function needCls(m,title){const c=clsById(T.cls);if(c&&(T.all||!(c.off||[]).includes(T.act)))return c;
 m.innerHTML=`<div class="wrap"><h2 class="h2">${title}</h2>${clsChips()}<p class="mut">Choisis une classe.</p></div>`;return null}
function noProto(S){return `<div class="card warn"><b>Pas encore de protocole ${esc(VOIES[S.voie])} pour ${esc(ACTS[T.act].nom)}.</b><p>Envoie-le dans la conversation avec Claude : il sera ajouté ici. En attendant, tu peux passer la classe dans une autre voie ci-dessus.</p></div>`}

/* ---------- 📋 Évaluation : la classe ---------- */
function evalScreen(m){const c=needCls(m,'📋 Évaluation');if(!c)return;const S=ses(T.act,c.id),P=proto(T.act,S.voie),L=people(c);
 let h=`<div class="wrap"><div class="row"><h2 class="h2" style="flex:1">📋 Évaluation · ${esc(ACTS[T.act].nom)}</h2><button class="b s" onclick="OBS={k:'',by:'',v:{}};go('obs',{el:''})">👁 Observer</button></div>${clsChips()}
 <div class="epr">${eprBar(S)}</div>`;
 if(T.act==='ori')h+=coImportCard(c);
 if(!P){m.innerHTML=h+noProto(S)+'</div>';return}
 if(T.act==='esc')h+=escTirCard(c,S,P);
 const ids=P.fin.afl.map(a=>a.code+' /'+a.pts).concat(P.fil.retenus.map(id=>(aflFil(P,id)||{}).code||id));
 h+=`<p class="mut">${(S.eq||[]).length} ${esc(grpNom().toLowerCase())}(s) · touche un élève pour l'évaluer. Fil de séquence : ${P.fil.retenus.map(id=>esc((aflFil(P,id)||{}).code)).join(' et ')} (répartition choisie par l'élève).</p>
 <div class="tblw"><table class="tbl"><thead><tr><th>Élève</th><th>${esc(grpNom())}</th>${ids.map(x=>`<th>${esc(x)}</th>`).join('')}<th>Rép.</th><th>/20</th></tr></thead><tbody>`+
 L.map(p=>{const ev=evOf(T.act,c.id,p.k),ix=ixOf(T.act,c.id,p.k),N=notes(P,ev,ix),t=teamOf(S,p.k),dz=dispOf(c.nom,p.full),rep=repOf(P,ev,ix);
  return `<tr onclick="go('fiche',{el:'${p.k}',sq:false,back:'eval'})"><td><b>${esc(p.full)}</b>${dz?`<small class="dz">🩹 ${esc(dz)}</small>`:''}${!ev.st&&window.epsAbsJour&&epsAbsJour(p.full,c.nom)?`<small class="dz">🙋 absent(e) à l'appel du jour</small>`:''}</td><td>${esc(t?t.nom:'—')}</td>${ev.st?`<td colspan="${ids.length}" class="st">${ev.st==='abs'?'Absent(e)':'Dispensé(e)'}</td>`:N.aff.map(v=>`<td>${fr(v)}</td>`).join('')}<td>${rep?esc(rep):'<span class="mut">—</span>'}${ix.rep&&!ev.rep?' 🙋':''}</td><td><b>${ev.st?(ev.st==='abs'?'A':'D'):fr(N.tot)}</b></td></tr>`}).join('')+`</tbody></table></div></div>`;
 m.innerHTML=h}
/* ---------- réglages de l'épreuve sur une ligne (14/12/2026, demande de l'enseignant : « simplifier, moins de surcharge visuelle ») :
   [⚙ Bac pro · lun. 14 déc.] → fenêtre (voie + date) · [Ouvert / Fermé sur les tablettes] · [Accès des élèves · …] ---------- */
function eprDate(d){try{return new Date((d||today())+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})}catch(e){return d||''}}
function eprBar(S){return `<button class="b s epr-reg" onclick="eprOpen()">⚙ ${esc(VOIES[S.voie])} · ${esc(eprDate(S.date))}</button>
 <span class="sgm epr-op"><button class="${S.open?'on':''}" onclick="sesSet('open',true)">✓ Ouvert aux élèves</button><button class="${S.open?'':'on'}" onclick="sesSet('open',false)">Fermé</button></span>
 <button class="b s epr-acc" onclick="accOpen()">Accès des élèves · ${esc(accTxt(S))}</button>`}
function eprSet(k,v){sesSet(k,v);eprOpen()}
function eprOpen(){document.querySelectorAll('.mdl').forEach(x=>x.remove());const S=ses(T.act,T.cls);
 modal(`<h3>Réglages de l'épreuve</h3><div class="accl"><div><b>Voie</b><div class="sgm">${voiesFor(T.act,S.voie).map(v=>`<button class="${S.voie===v?'on':''}" onclick="eprSet('voie','${v}')">${VOIES[v]}</button>`).join('')}</div></div>
 <div><b>Date du CCF</b><input type="date" value="${esc(S.date||today())}" onchange="eprSet('date',this.value)"></div></div>
 <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b p" data-x>✓ Terminé</button></div>`)}
/* ---------- 🔒 accès des élèves pendant l'épreuve ---------- */
function accTxt(S){const a=accOf(S),n=['proto','obs','choix'].filter(k=>+a[k]).length+(a.res!=='non'?1:0);return (n===0?'épreuve seule':'épreuve + '+n)+(+a.verrou?' · tablette gardée':'')}
function accSet(k,v){sesPut(T.act,T.cls,S=>{S.acc=Object.assign(accOf(S),{[k]:v})});accOpen()}
function accOpen(){document.querySelectorAll('.mdl').forEach(x=>x.remove());const S=ses(T.act,T.cls),a=accOf(S);
 const seg=(k,L)=>`<div class="sgm">${L.map(([v,l])=>`<button class="${String(a[k])===String(v)?'on':''}" onclick="accSet('${k}',${typeof v==='number'?v:"'"+v+"'"})">${l}</button>`).join('')}</div>`,ON=[[1,'Oui'],[0,'Non']];
 modal(`<h3>Accès des élèves pendant le CCF</h3><p class="mut sm">L'épreuve (équipe, pratique, résultats) est toujours ouverte. Le reste, c'est toi qui l'autorises.</p>
 <div class="accl"><div><b>Règles de l'épreuve</b>${seg('proto',ON)}</div><div><b>Observer un camarade</b>${seg('obs',ON)}</div><div><b>Mon choix (répartition des points)</b>${seg('choix',ON)}</div>
 <div><b>Ressources</b>${seg('res',[['non','Aucune'],['ccf','Du CCF seul'],['tout','Toutes']])}</div>
 <div><b>Tablette gardée sur le CCF</b>${seg('verrou',ON)}</div></div>
 <p class="mut sm">Tablette gardée : tant que le CCF est ouvert, l'élève ne peut pas aller dans les autres applis (sécurité, techniques, carnet…). Ton code enseignant la libère.</p>
 <div class="row end"><button class="b p" data-x>Fermer</button></div>`);render()}
function sesSet(k,v){sesPut(T.act,T.cls,S=>{S[k]=v;planFix(S)});if(k==='open'&&v&&T.act==='esc')escNivFill(T.act,T.cls);if(k==='open'&&v)toast('Les élèves de la classe voient le CCF sur les tablettes');render()}

/* ---------- fiche d'évaluation d'un élève ---------- */
function ficheCtx(){const c=clsById(T.cls),S=ses(T.act,T.cls);return {c,S,P:proto(T.act,S.voie),k:T.el,act:T.act,cls:T.cls}}
function evUpd(f){upd(evId(T.act,T.cls,T.el),{},f);if(SQ)sqPublish()}
function ficheScreen(m){const X=ficheCtx(),{c,S,P,k}=X;if(!c||!P){go('eval');return}const L=people(c),i=L.findIndex(p=>p.k===k),p=L[i];if(!p){go('eval');return}
 const ev=evOf(T.act,c.id,k),ix=ixOf(T.act,c.id,k),N=notes(P,ev,ix),t=teamOf(S,k),rep=repOf(P,ev,ix),dz=dispOf(c.nom,p.full),pr=pratiqueTxt(T.act,P,c.id,S,k);
 let h=`<div class="wrap"><div class="row wrapf"><button class="b" onclick="go(T.sq?'bil':T.back==='suivi'?'suivi':'eval')">← Retour</button><button class="b" ${i>0?'':'disabled'} onclick="go('fiche',{el:'${(L[i-1]||{}).k}'})">◀</button><button class="b" ${i<L.length-1?'':'disabled'} onclick="go('fiche',{el:'${(L[i+1]||{}).k}'})">▶</button>
 <h2 class="h2" style="flex:1;margin:0">${esc(p.full)} <small class="mut">${esc(c.nom)}${t?' · '+esc(t.nom):''}</small></h2><div class="tot">${ev.st?(ev.st==='abs'?'Absent(e)':'Dispensé(e)'):fr(SQ?sqTot(N,ev):N.tot)}<small>/20</small></div></div>
 ${SQ?sqFicheHtml(X,N,ev):''}${dz?`<p class="dz">🩹 ${esc(dz)}</p>`:''}
 <div class="row wrapf" style="margin:10px 0">${[['','Présent(e)'],['abs','Absent(e) · A'],['disp','Dispensé(e) / inapte · D']].map(s=>`<button class="b s${(ev.st||'')===s[0]?' p':''}" onclick="evUpd(e=>{e.st='${s[0]}'});render()">${s[1]}</button>`).join('')}
 <button class="b s" onclick="go('team',{tm:'${t?t.id:''}'})" ${t?'':'disabled'}>👁 Feuille de l'équipe</button><button class="b s" onclick="OBS={k:'${k}',by:'',v:{}};go('obs')">👁 Observer</button></div>
 ${(()=>{const R=obsRecs(T.act,c.id,k);return R.length?`<div class="card soft"><b>👁 Observations (élèves observateurs et toi)</b>${obsSummary(P,c,R,{act:T.act,cls:c.id,c,S,P},k)}</div>`:''})()}
 ${T.act==='ori'?coFicheHtml(X):''}${pr.length?`<div class="card soft"><b>Pratique le jour du CCF</b><br>${pr.map(esc).join('<br>')}</div>`:''}
 <div class="row wrapf" style="margin-top:12px"><button class="b" onclick="proposeAll()">💡 Positionner d'après les données (AFLP non notés)</button><span class="mut sm">Propositions calculées à partir des observations et de la pratique ; tu valides et tu ajustes. 🙋 = auto-positionnement de l'élève.</span></div>
 <h3 class="h3">${esc(P.fin.titre)} · ${finMax(P)} points <span class="mut">(${fr(N.fin)} pt)</span></h3>`;
 P.fin.afl.forEach(a=>{const x=(ev.fin||{})[a.id]||{},v=finV(a,x);
  h+=`<div class="afl"><div class="afh"><b>${esc(a.code)}</b> <span class="pill">/${a.pts}</span><span class="dcl">${esc(a.decl)}</span><span class="nt">${fr(v)}</span></div><p class="off">${esc(a.off)}</p>
  ${a.regles&&a.regles.length?`<details><summary>Règles de l'épreuve</summary><ul>${a.regles.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></details>`:''}
  <div class="degs">${a.deg.map((g,d)=>`<button class="dg d${d}${x.d===d?' on':''}" onclick="ficheDeg('${a.id}',${d})"><b>Degré ${d+1}${(ix.ap||{})[a.id]===d?' 🙋':''}</b><span>${nl2br(g.t)}</span><i>${fr(g.min)} à ${fr(g.max)} pt</i></button>`).join('')}</div>${proposeHtml(P,X,k,a.id,1)}
  ${x.d!=null?`<div class="sl"><span>${esc(a.degAj||'Position dans le degré')}</span><input type="range" min="${a.deg[x.d].min}" max="${a.deg[x.d].max}" step="0.25" value="${v}" oninput="this.nextElementSibling.textContent=fr(+this.value)" onchange="ficheV('${a.id}',+this.value)"><b>${fr(v)}</b></div>`:''}
  ${a.ajust?`<p class="mut sm">${esc(a.ajust)}</p>`:''}${a.auto?`<div class="aide">${aideHtml(a.auto,P,X)}</div>`:''}</div>`});
 const reps=repPts(rep||P.fil.reps[0]);
 h+=`<h3 class="h3">${esc(P.fil.titre)} · ${P.fil.pts} points <span class="mut">(${fr(N.fil)} pt)</span></h3>
 <div class="card row wrapf"><span class="lab">Répartition</span>${P.fil.reps.map(r=>`<button class="b s${rep===r?' p':''}" onclick="evUpd(e=>{e.rep='${r}'});render()">${P.fil.retenus.map(id=>esc((aflFil(P,id)||{}).code)).map((cd,j)=>cd+' '+repPts(r)[j]).join(' / ')}</button>`).join('')}
 <span class="mut">${ix.rep?'🙋 choix de l\'élève : '+esc(ix.rep):'l\'élève n\'a pas encore choisi'}${ev.rep&&ix.rep&&ev.rep!==ix.rep?' (modifié par toi)':''}</span><div class="prop" style="flex-basis:100%">${repProposeHtml(P,X,k,rep)}</div></div>`;
 P.fil.retenus.forEach((id,j)=>{const a=aflFil(P,id)||{deg:[]},x=(ev.fil||{})[id]||{},B=P.fil.bareme[reps[j]]||[];
  h+=`<div class="afl"><div class="afh"><b>${esc(a.code)}</b> <span class="pill">/${reps[j]}</span><span class="dcl">${esc(a.decl)}</span><span class="nt">${fr(x.d!=null?B[x.d]:null)}</span></div><p class="off">${esc(a.off)}</p>
  ${a.regles&&a.regles.length?`<details><summary>Règles</summary><ul>${a.regles.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></details>`:''}
  <div class="degs">${a.deg.map((g,d)=>`<button class="dg d${d}${x.d===d?' on':''}" onclick="ficheFil('${id}',${d})"><b>Degré ${d+1}${(ix.ap||{})[id]===d?' 🙋':''}</b><span>${nl2br(g)}</span><i>${fr(B[d])} pt</i></button>`).join('')}</div>${proposeHtml(P,X,k,id,0)}
  ${a.auto?`<div class="aide">${aideHtml(a.auto,P,X)}</div>`:''}</div>`});
 h+=`<h3 class="h3">Commentaire</h3><textarea id="ficom" data-eps-comment rows="3" placeholder="Ce qui est réussi, ce qui reste à travailler…" onchange="evUpd(e=>{e.comm=this.value})">${esc(ev.comm||'')}</textarea>
 <div class="row end" style="margin-top:12px">${i<L.length-1?`<button class="b p" onclick="go('fiche',{el:'${L[i+1].k}'})">Élève suivant ▶</button>`:`<button class="b p" onclick="go('bil')">📄 Bilans de la classe</button>`}</div></div>`;
 m.innerHTML=h}
function ficheDeg(id,d){const P=ficheCtx().P,a=P.fin.afl.find(x=>x.id===id);evUpd(e=>{e.fin=e.fin||{};const x=e.fin[id]||{};if(x.d!==d){x.d=d;x.v=q25((a.deg[d].min+a.deg[d].max)/2)}e.fin[id]=x});render()}
function ficheV(id,v){evUpd(e=>{e.fin=e.fin||{};e.fin[id]=Object.assign(e.fin[id]||{},{v})});render()}
function ficheFil(id,d){evUpd(e=>{e.fil=e.fil||{};e.fil[id]={d}});render()}
function ficheGain(v,j){const P=ficheCtx().P,a=P.fin.afl[0],ev=evOf(T.act,T.cls,T.el),x=(ev.fin||{})[a.id];if(!x||x.d==null){toast('Choisis d\'abord le degré');return}const g=a.deg[x.d];ficheV(a.id,q25(g.min+(g.max-g.min)*(j?v/j:0)))}

/* ---------- 👥 Classe : équipes ---------- */
/* 👥 taille des groupes (13/12/2026 : « la cordée doit comprendre 4 élèves ; il se peut que je n'en mette que 3 selon les présents ; tout ça doit être configurable ») :
   S.eqN (réglé dans Groupes, pour toutes les classes du CCF) > protocole (nEq, « Élèves par équipe ») > 4 en escalade, 2 ailleurs */
function eqSize(S){S=S||ses(T.act,T.cls);if(+S.eqN)return +S.eqN;if(T.act==='esc'||T.act==='bk'){const P=proto(T.act,S.voie)||proto(T.act,voieDef(T.act));return +(P&&P.jeu&&P.jeu.nEq)||(T.act==='bk'?3:4)}return 2}
function eqNSet(n){(typeof stepCls==='function'?stepCls():[T.cls]).forEach(id=>sesPut(T.act,id,S=>{S.eqN=n}));render()}
function eqNHtml(S){const n=eqSize(S),w=grpNom().toLowerCase(),O=T.act==='esc'?[3,4,5]:T.act==='bk'?[3,4,5]:[2,3,4];return `<div class="row wrapf" style="margin:8px 0"><span class="lab">Élèves par ${w}</span><div class="sgm">${O.map(x=>`<button class="${n===x?'on':''}" onclick="eqNSet(${x})">${x}</button>`).join('')}</div><span class="mut sm">une ${w} peut en avoir un de moins selon les présents</span></div>`}
/* 🙋 absents du jour : « Absent(e) » au CCF (fiche d'évaluation, note A) ou à l'appel ; jamais mis dans un groupe au hasard */
function absAppel(c,p){try{return !!window.epsAbsJour&&clsNames(c).some(n=>epsAbsJour(p.full,n))}catch(e){return false}}
function eqAbs(k){const ab=evOf(T.act,T.cls,k).st==='abs';upd(evId(T.act,T.cls,k),{},e=>{e.st=ab?'':'abs'});if(!ab)sesPut(T.act,T.cls,S=>{(S.eq||[]).forEach(t=>t.el=(t.el||[]).filter(x=>x!==k))});GSEL='';toast(ab?'Présent(e) : à remettre dans un groupe':'Absent(e) au CCF (note A), retiré(e) de son groupe');render()}
function clsScreen(m){const c=needCls(m,'👥 Groupes');if(!c)return;const S=ses(T.act,c.id),L=people(c),P=proto(T.act,S.voie),A=ACTS[T.act];
 const free=L.filter(p=>!teamOf(S,p.k)),EG=escGrpL(c),TOP=T.act==='esc'?escTopMap(c):{},PM=partMap(c),SC=stepCls(),w=grpNom().toLowerCase(),
  AB={},ab=p=>AB[p.k]!=null?AB[p.k]:(AB[p.k]=evOf(T.act,c.id,p.k).st==='abs'?2:absAppel(c,p)?1:0),PK={};L.forEach(p=>{PK[p.k]=p}),N0=eqSize(S),
  tag=k=>{const a=PK[k]?ab(PK[k]):0,x=[a===2?'🙋 absent(e) au CCF':a===1?'🙋 absent(e) à l\'appel':'',PM[k]||'',TOP[k]?'Top '+esc(TOP[k].d):''].filter(Boolean);return x.length?` <small class="mut">${x.join(' · ')}</small>`:''};
 let h=`<div class="wrap"><div class="row wrapf"><button class="b s" onclick="go('plan')">← Mes CCF</button><h2 class="h2" style="flex:1;margin:0">👥 Groupes du CCF ${esc(A.nom)} · ${esc(c.nom)} <small class="mut">${esc(VOIES[S.voie]||'')}${S.date?' · '+esc(dFR(S.date)):''}</small></h2></div>${clsChips()}
 ${c.virt?`<div class="card soft row wrapf"><span style="flex:1;min-width:220px">🔗 <b>${esc(c.nom)}</b> = ${clsParts(c).map(o=>esc(o.nom)).join(' + ')} réunies pour ce CCF : ${w}s mélangées, un seul suivi ; les notes repartent classe par classe.</span><button class="b s" onclick="cgSplit()">Séparer les classes</button></div>`:SC.length>1&&SC.includes(c.id)?`<div class="card soft row wrapf"><span style="flex:1;min-width:220px">🔗 <b>${w}s mélangées ?</b> ${SC.map(id=>esc((clsById(id)||{}).nom||'')).join(' et ')} passent ce CCF ensemble : réunis-les pour faire des ${w}s avec des élèves des deux classes.</span><button class="b p" onclick="cgMake()">🔗 Réunir ${SC.map(id=>esc((clsById(id)||{}).nom||'')).join(' + ')}</button></div>`:''}
 ${T.act==='esc'&&(S.eq||[]).length?`<p class="mut sm">Niveau de chaque ${w} = meilleure voie réussie au Top par l'un de ses élèves dans l'appli Escalade (affichée sous chaque nom). Touche « Niveau » pour le changer ; ✎ = réglé à la main.</p>`:''}
 <p class="mut">${N0} élèves par ${w}. ${S.tpc==null||+S.tpc===1?'Une tablette par '+esc(grpNom().toLowerCase())+' : les élèves la retrouvent sur leur tablette.':''} Pour déplacer un élève : touche son nom, puis « ⤵ Ici » sur le groupe voulu.</p>
 <div class="row wrapf"><button class="b" onclick="eqNew()">➕ Nouvelle ${esc(grpNom().toLowerCase())}</button><button class="b" onclick="eqAuto()">🎲 Former au hasard (${eqSize()} par ${esc(grpNom().toLowerCase())})</button>${EG.length?`<button class="b" onclick="eqFromEsc()">📥 Reprendre les ${w}s de la dernière leçon (${esc(dFR(EG[0].d)||'appli Escalade')})</button>`:''}<button class="b" onclick="eqClear()">🧹 Défaire les groupes</button><button class="b" onclick="go('print')">🖨 Fiches papier (si pas assez de tablettes)</button></div>
 ${eqNHtml(S)}${tpcHtml(S)}${pjHtml(S)}
 <div class="teams">${(S.eq||[]).map(t=>`<div class="team${GSEL?' drop':''}"><div class="row"><input class="tn" value="${esc(t.nom)}" onchange="eqRen('${t.id}',this.value)">${T.act==='bad'?`<input class="tg2" placeholder="poule" value="${esc(t.g||'')}" onchange="eqG('${t.id}',this.value)">`:''}${T.act==='esc'&&escMur()&&P&&escTirMode(S,P.jeu)?`<button class="b s" title="Niveau du groupe pour le tirage au sort des voies" onclick="escNivPick('${t.id}')">Niveau ${esc(escNiv(S,c,t)||'?')}${t.niv&&!t.nivAuto?' ✎':''}</button>`:''}<button class="b s" title="Feuille du groupe" onclick="go('team',{tm:'${t.id}',backT:'cls'})">👁</button><button class="b s" onclick="eqDel('${t.id}')">🗑</button></div>
  ${GSEL&&!(t.el||[]).includes(GSEL)?`<button class="b s p gdrop" data-gd="${t.id}">⤵ Ici</button>`:''}<div class="mems">${(t.el||[]).map(k=>`<button class="mem${GSEL===k?' sel':''}" data-gk="${esc(k)}">${esc(pname(c,k))}${tag(k)}</button>`).join('')||'<p class="mut sm">Aucun élève</p>'}</div>${(t.el||[]).length&&(t.el||[]).length!==N0?`<p class="mut sm" style="margin:6px 0 0">${(t.el||[]).length<N0-1?'⚠ ':''}${(t.el||[]).length} élève${(t.el||[]).length>1?'s':''} (${N0} prévus)</p>`:''}</div>`).join('')}</div>
 ${free.length||GSEL?`<h3 class="h3">Sans groupe (${free.length})</h3><div class="teams"><div class="team"><div class="row wrapf">${GSEL&&teamOf(S,GSEL)?'<button class="b s gdrop" data-gd="">⤵ Retirer du groupe</button>':''}${GSEL?`<button class="b s" data-gab="1">${evOf(T.act,c.id,GSEL).st==='abs'?'✓ Présent(e) finalement':'🙋 Absent(e) au CCF'}</button>`:''}</div><div class="mems">${free.slice().sort((a,b)=>(ab(a)?1:0)-(ab(b)?1:0)).map(p=>`<button class="mem${GSEL===p.k?' sel':''}" data-gk="${esc(p.k)}">${esc(p.full)}${tag(p.k)}</button>`).join('')}</div></div></div>`:''}`;
 if(P&&T.act==='bad')h+=badClassHtml(P,S,c);
 if(P&&T.act==='bk')h+=bkClassHtml(P,S,c);
 m.innerHTML=h+'</div>';
 m.querySelectorAll('[data-gk]').forEach(b=>b.onclick=()=>{GSEL=GSEL===b.dataset.gk?'':b.dataset.gk;render()});
 m.querySelectorAll('[data-gd]').forEach(b=>b.onclick=()=>{const k=GSEL;GSEL='';eqMove(k,b.dataset.gd)});
 m.querySelectorAll('[data-gab]').forEach(b=>b.onclick=()=>eqAbs(GSEL))}
function eqSel(S,k){const t=teamOf(S,k);return `<select onchange="eqMove('${k}',this.value)"><option value="">—</option>${(S.eq||[]).map(x=>`<option value="${x.id}"${t&&t.id===x.id?' selected':''}>${esc(x.nom)}</option>`).join('')}</select>`}
/* 👥 Groupes du CCF (13/12/2026) : « cordée » en escalade ; un appui sur un élève puis « ⤵ Ici » le déplace (plus de liste déroulante) */
let GSEL='';
/* 📱 tablettes : une par cordée, une pour 2 ou 3 cordées, ou tablettes générales (S.tpc, réglé ici et dans « Préparer le CCF ») */
let TSEL='';
function tpcHtml(S){const n=S.tpc==null?1:+S.tpc,w=grpNom().toLowerCase(),wp=w+'s';let h=`<div class="row wrapf" style="margin:8px 0"><span class="lab">Tablettes</span><div class="sgm">${[[1,'1 par '+w],[2,'1 pour 2 '+wp],[3,'1 pour 3 '+wp],[0,'Tablettes générales']].map(x=>`<button class="${n===x[0]?'on':''}" onclick="tpcSet(${x[0]})">${x[1]}</button>`).join('')}</div>${n===0?`<span class="mut sm">chaque tablette donne accès à toutes les ${wp} de la classe ; une barre en haut de l'épreuve passe de l'une à l'autre</span>`:''}</div>`;
 if(n<2)return h;const B=tabBlocks(S,T.cls,T.act);if(!B.length)return h;
 const all=(S.tcl||[T.cls]).map(x=>x===T.cls?B:tabBlocks(ses(T.act,x)||{},x,T.act)).flat(),mx=Math.max(0,...all.map(b=>b.no)),man=(S.eq||[]).some(t=>+t.tab);
 h+=`<div class="teams tabsb">${B.map(b=>`<div class="team${TSEL&&!b.some(t=>t.id===TSEL)?' drop':''}"><div class="row"><b class="tn">${tabNum(b.no)} Tablette ${b.no}</b>${TSEL&&!b.some(t=>t.id===TSEL)?`<button class="b s p" onclick="tabTo(${b.no})">⤵ Ici</button>`:''}</div><div class="mems">${b.map(t=>`<button class="mem${TSEL===t.id?' sel':''}" onclick="tabSel('${t.id}')"><b>${esc(t.nom)}</b> <small class="mut">${(t.el||[]).map(k=>esc(pfirst(clsById(T.cls),k))).join(', ')}</small></button>`).join('')}</div></div>`).join('')}${TSEL?`<div class="team drop"><div class="row"><b class="tn">${tabNum(mx+1)} Tablette ${mx+1}</b><button class="b s p" onclick="tabTo(${mx+1})">⤵ Ici</button></div><p class="mut sm">nouvelle tablette</p></div>`:''}</div>
 <p class="mut sm">Touche une ${w} puis « ⤵ Ici » sur la tablette où tu la veux. Écris le numéro sur chaque tablette : les élèves choisissent ce numéro en arrivant, puis passent d'une ${w} à l'autre par la barre du haut.${man?' <button class="b s" onclick="tabAuto()">↺ Répartition automatique</button>':''}</p>`;return h}
function tabSel(id){TSEL=TSEL===id?'':id;render()}
function tabTo(no){const id=TSEL;TSEL='';if(!id)return;sesPut(T.act,T.cls,S=>{tabBlocks(S,T.cls,T.act).forEach(b=>b.forEach(t=>{t.tab=b.no}));const t=(S.eq||[]).find(x=>x.id===id);if(t)t.tab=no});render()}
function tabAuto(){sesPut(T.act,T.cls,S=>{(S.eq||[]).forEach(t=>{delete t.tab})});render()}
function pjHtml(S){if(T.act!=='esc')return'';const off=+S.pjOff===1;return `<div class="row wrapf" style="margin:8px 0"><span class="lab">Épreuve sur la tablette</span><div class="sgm"><button class="${off?'':'on'}" onclick="pjSet(0)">Projet d'équipe + passages</button><button class="${off?'on':''}" onclick="pjSet(1)">Grimpes seulement</button></div>${off?'<span class="mut sm">la voie, la zone annoncée et les prises bonus se renseignent juste avant chaque grimpe</span>':''}</div>`}
function pjSet(v){(typeof stepCls==='function'?stepCls():[T.cls]).forEach(id=>sesPut(T.act,id,S=>{S.pjOff=v}));render()}
function tpcSet(n){const ids=typeof stepCls==='function'?stepCls():[T.cls];TSEL='';ids.forEach(id=>sesPut(T.act,id,S=>{S.tpc=n;S.tcl=ids.slice()}));render()}
function grpNom(){return T.act==='bk'?'Équipe':T.act==='esc'?'Cordée':T.act==='ct'||T.act==='ori'||T.act==='bad'?'Binôme':'Groupe'}
/* 📥 groupes formés dans l'appli Escalade (escalade.cf → gps, dernière leçon de la classe), rattachés aux élèves des listes par leur nom */
/* cordées de la dernière leçon d'Escalade (13/12/2026 : « reprends les cordées de la dernière leçon ») : historique synchronisé des groupes (eps.grphist.v1, appli escalade),
   sinon escalade.cf de cette tablette ; toutes les classes de la classe réunie, le jour le plus récent ; un élève n'est pris qu'une fois */
function escGrpL(c){if(T.act!=='esc'||!c)return[];const nk=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),N=clsNames(c).map(nk);let H=[],F=[];
 try{const V=JSON.parse(localStorage.getItem('eps.grphist.v1')||'null'),I=V&&V.items?Object.values(V.items):[];const X=I.filter(h=>h&&!h.del&&h.app==='escalade'&&N.includes(nk(h.cls))&&Array.isArray(h.g)&&h.g.length);
  if(X.length){const d=X.map(h=>h.day||'').sort().pop(),per={};X.filter(h=>(h.day||'')===d).forEach(h=>{const k=nk(h.cls);if(!per[k]||(h.at||0)>(per[k].at||0))per[k]=h});H=Object.values(per).flatMap(h=>h.g.map(el=>({el,d})))}}catch(e){}
 try{const CL=JSON.parse(localStorage.getItem('escalade.cl')||'[]'),CF=JSON.parse(localStorage.getItem('escalade.cf')||'{}'),ids=(CL||[]).filter(x=>N.includes(nk(x.nom))).map(x=>x.id);
  const G=(CF.gps||[]).filter(g=>g&&ids.includes(g.cl)&&Array.isArray(g.el)&&g.el.length);if(G.length){const d=G.map(g=>g.d||'').sort().pop();F=G.filter(g=>(g.d||'')===d).map(g=>({el:g.el,d}))}}catch(e){}
 const L=F.length&&(!H.length||(F[0].d||'')>=(H[0].d||''))?F:H,seen={};return L.map(g=>({d:g.d,el:g.el.filter(n=>{const k=nk(n);if(seen[k])return false;seen[k]=1;return true})})).filter(g=>g.el.length)}
function cgMake(){const ids=stepCls(),e=stepEnt(),act=T.act,L=ids.map(id=>clsById(id)).filter(Boolean);if(L.length<2)return;
 const nom=e&&e.edt&&!L.some(o=>o.nom===e.edt)?e.edt:L.map(o=>o.nom).join(' + ');
 if(!confirm('Réunir '+L.map(o=>o.nom).join(' et ')+' pour le CCF '+ACTS[act].nom+' ?\n\nUne seule liste « '+nom+' » : '+grpNom().toLowerCase()+'s mélangées, un seul suivi. Les notes repartent quand même classe par classe (carnet, Pronote).'))return;
 const old=Object.keys(DB.items).map(k=>DB.items[k]).find(g=>g&&g.id&&String(g.id).indexOf('cg|')===0&&g.act===act&&JSON.stringify((g.parts||[]).slice().sort())===JSON.stringify(ids.slice().sort()));
 const gid=old?old.id:'cg|'+uid();put('cg:'+gid,{id:gid,act,nom:old?old.nom:nom,parts:ids.slice()});cgMigrate(act,gid,ids);T.cls=gid;TSEL='';GSEL='';saveT();toast('Classes réunies : '+(old?old.nom:nom));render()}
/* session et données des classes réunies → la classe réunie (sans rien écraser ; les classes d'origine sont fermées aux élèves) */
function cgMigrate(act,gid,ids){const SS=ids.map(id=>get(sesId(act,id))).filter(Boolean);
 if(SS.length&&!get(sesId(act,gid))){const B=clone(SS[0]);B.cls=gid;B.eq=[];SS.forEach(S=>(S.eq||[]).forEach(t=>{if((t.el||[]).length)B.eq.push(clone(t))}));if(new Set(B.eq.map(t=>t.nom)).size<B.eq.length)B.eq.forEach((t,i)=>{t.nom=grpNom()+' '+(i+1)});B.open=SS.some(S=>S.open);B.tcl=[gid];delete B.u;put(sesId(act,gid),B)}
 const C=[];Object.keys(DB.items).forEach(k=>{const o=DB.items[k];if(!o||o.del)return;const a=k.split(':');if(/^(tm|ev|ix|os|sv)$/.test(a[0])&&a[1]===act&&ids.includes(a[2]))C.push([[a[0],act,gid].concat(a.slice(3)).join(':'),o]);else if((a[0]==='mt'&&act==='bad'||a[0]==='mb'&&act==='bk')&&ids.includes(a[1]))C.push([[a[0],gid].concat(a.slice(2)).join(':'),o])});
 C.forEach(([k,o])=>{if(!get(k)){const x=clone(o);delete x.u;put(k,x)}});
 ids.forEach(id=>{const S=get(sesId(act,id));if(S&&S.open)sesPut(act,id,S2=>{S2.open=false})})}
function cgSplit(){const c=clsById(T.cls);if(!c||!c.virt)return;if(!confirm('Séparer '+clsParts(c).map(o=>o.nom).join(' et ')+' ?\n\nChaque classe retrouve ses propres groupes ; les '+grpNom().toLowerCase()+'s mélangées restent gardées (réunir à nouveau les retrouve).'))return;
 upd('cg:'+c.id,{},g=>{g.off=1});T.cls=c.parts[0];saveT();render()}
function eqFromEsc(){const c=clsById(T.cls),G=escGrpL(c);if(!G.length)return;const S0=ses(T.act,T.cls);if((S0.eq||[]).length&&!confirm('Remplacer les groupes actuels par ceux de la dernière leçon d\'Escalade ('+G.length+' '+grpNom().toLowerCase()+'s, leçon du '+dFR(G[0].d)+') ?'))return;
 const nk=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').sort().join(' '),PP=people(c),find=n=>{const a=nk(n);let p=PP.find(x=>nk(x.full)===a);if(!p){const f=PP.filter(x=>nk(x.prenom)===a);if(f.length===1)p=f[0]}if(!p){const f=PP.filter(x=>a.split(' ').every(w=>nk(x.full).split(' ').includes(w)));if(f.length===1)p=f[0]}return p};
 let miss=0;sesPut(T.act,T.cls,S=>{S.eq=G.map((g,i)=>({id:'q'+uid()+i,nom:grpNom()+' '+(i+1),el:g.el.map(n=>{const p=find(n);if(!p)miss++;return p&&!['abs','disp'].includes(evOf(T.act,c.id,p.k).st)&&!absAppel(c,p)?p.k:null}).filter(Boolean),g:''}))});toast(G.length+' '+grpNom().toLowerCase()+'s reprises de la leçon du '+dFR(G[0].d)+(miss?' · '+miss+' nom(s) non reconnu(s)':''));render()}
function eqNew(){sesPut(T.act,T.cls,S=>{S.eq=S.eq||[];S.eq.push({id:'q'+uid(),nom:grpNom()+' '+(S.eq.length+1),el:[],g:''})});render()}
function eqRen(id,v){sesPut(T.act,T.cls,S=>{const t=S.eq.find(x=>x.id===id);if(t)t.nom=v.trim()||t.nom})}
function eqG(id,v){sesPut(T.act,T.cls,S=>{const t=S.eq.find(x=>x.id===id);if(t)t.g=v.trim()});render()}
function eqDel(id){if(!confirm('Supprimer ce groupe ? Ses élèves seront sans groupe (leurs données restent).'))return;sesPut(T.act,T.cls,S=>{S.eq=S.eq.filter(x=>x.id!==id)});render()}
function eqMove(k,id){sesPut(T.act,T.cls,S=>{S.eq.forEach(t=>t.el=(t.el||[]).filter(x=>x!==k));const t=S.eq.find(x=>x.id===id);if(t)t.el.push(k)});render()}
function eqClear(){if(!confirm('Défaire tous les groupes de la classe ?'))return;sesPut(T.act,T.cls,S=>{S.eq=[]});render()}
function eqAuto(){const c=clsById(T.cls),S0=ses(T.act,T.cls);if((S0.eq||[]).length&&!confirm('Remplacer les groupes actuels ?'))return;
 const n=eqSize(),ks=people(c).filter(p=>!dispOf(c.nom,p.full)&&!['abs','disp'].includes(evOf(T.act,c.id,p.k).st)&&!absAppel(c,p)).map(p=>p.k).sort(()=>Math.random()-.5),nb=Math.max(1,Math.round(ks.length/n));
 sesPut(T.act,T.cls,S=>{S.eq=[];for(let i=0;i<nb;i++)S.eq.push({id:'q'+uid()+i,nom:grpNom()+' '+(i+1),el:[],g:''});ks.forEach((k,i)=>S.eq[i%nb].el.push(k))});render()}

/* ---------- 📄 Bilans ---------- */
function bilScreen(m){const c=needCls(m,'📄 Bilans');if(!c)return;const S=ses(T.act,c.id),P=proto(T.act,S.voie);
 if(P&&T.sq)return sqScreen(m,c,S,P);
 if(!P){m.innerHTML=`<div class="wrap"><h2 class="h2">📄 Bilans</h2>${clsChips()}${noProto(S)}</div>`;return}
 const L=people(c),R=L.map(p=>{const ev=evOf(T.act,c.id,p.k),ix=ixOf(T.act,c.id,p.k);return {p,ev,ix,N:notes(P,ev,ix)}}),ok=R.filter(r=>!r.ev.st&&r.N.tot!=null),moy=ok.length?ok.reduce((s,r)=>s+r.N.tot,0)/ok.length:null;
 const cols=P.fin.afl.map(a=>a.code+' /'+a.pts).concat(P.fil.retenus.map(id=>(aflFil(P,id)||{}).code));
 m.innerHTML=`<div class="wrap"><h2 class="h2">📄 Bilans · CCF ${esc(ACTS[T.act].nom)}</h2>${clsChips()}${sqSeg()}
 <p class="mut">${ok.length} élève(s) noté(s) sur ${L.length} · moyenne de la classe : <b>${fr(moy)}</b> /20 · ${esc(VOIES[S.voie])} · ${esc(dFR(S.date))}</p>
 <div class="row wrapf"><button class="b p" onclick="bilPronote()">📋 Pronote</button><button class="b" onclick="bilZip()">🗂 Fiches PDF (.zip)</button><button class="b" onclick="bilPdf()">📄 Toutes les fiches (un PDF)</button><button class="b" onclick="bilPub()">🌐 Publier en ligne</button><button class="b" onclick="window.print()">🖨 Imprimer le tableau</button><button class="b" onclick="go('print')">🖨 Documents de la leçon</button></div>
 ${repBilan(P,c,R)}
 <div class="print">${window.EPSR?EPSR.htmlHead({act:'CCF '+ACTS[T.act].nom,titre:VOIES[S.voie],ca:P.ca,ac:COL,nom:'Récapitulatif',classe:c.nom,date:dFR(S.date)}):''}
 <div class="tblw"><table class="tbl"><thead><tr><th>Élève</th>${cols.map(x=>`<th>${esc(x)}</th>`).join('')}<th>Rép.</th><th>/20</th></tr></thead><tbody>${R.map(r=>`<tr onclick="go('fiche',{el:'${r.p.k}',sq:false})"><td>${esc(r.p.full)}</td>${r.ev.st?`<td colspan="${cols.length+1}" class="st">${r.ev.st==='abs'?'Absent(e)':'Dispensé(e)'}</td>`:r.N.aff.map(v=>`<td>${fr(v)}</td>`).join('')+`<td>${esc(repOf(P,r.ev,r.ix)||'—')}</td>`}<td><b>${r.ev.st?(r.ev.st==='abs'?'A':'D'):fr(r.N.tot)}</b></td></tr>`).join('')}</tbody></table></div></div></div>`}
function bilRows(){const c=clsById(T.cls),S=ses(T.act,T.cls),P=proto(T.act,S.voie);return {c,S,P,L:people(c).map(p=>{const ev=evOf(T.act,c.id,p.k),ix=ixOf(T.act,c.id,p.k);return {p,ev,ix,N:notes(P,ev,ix)}})}}
/* classe réunie : choisir la classe à exporter (les notes vont dans Pronote classe par classe) */
function cgPick(c,cb){if(!c||!c.parts)return cb(c,null);const d=modal(`<h3>Quelle classe ?</h3><p class="mut sm">${esc(c.nom)} réunit ${clsParts(c).map(o=>esc(o.nom)).join(' et ')} ; les notes se rentrent classe par classe.</p><div class="sgm">${clsParts(c).map((o,i)=>`<button data-cp="${i}">${esc(o.nom)}</button>`).join('')}</div><div class="row end" style="margin-top:12px"><button class="b" data-x>Annuler</button></div>`);
 d.querySelectorAll('[data-cp]').forEach(b=>b.onclick=()=>{const o=clsParts(c)[+b.dataset.cp];d.remove();const K={};people(o).forEach(p=>K[p.k]=1);cb(o,K)})}
function bilPronote(){if(!window.EPSR||!EPSR.pronote)return toast('Indisponible');const {c,P,L:L0}=bilRows();cgPick(c,(o,K)=>{const L=K?L0.filter(r=>K[r.p.k]):L0;
 EPSR.pronote({app:'ccf',classe:o.nom,titre:'CCF '+ACTS[T.act].nom,color:COL,cols:[{t:'Note /20'}].concat(P.fin.afl.map(a=>({t:a.code+' /'+a.pts}))).concat(P.fil.retenus.map(id=>({t:(aflFil(P,id)||{}).code}))),
  rows:L.map(r=>({nom:r.p.nom,prenom:r.p.prenom,st:r.ev.st==='abs'?'ABS':r.ev.st==='disp'?'DISP':'',v:[r.N.tot].concat(r.N.aff)}))})})}

/* bilan des répartitions choisies (fil de séquence) */
function repBilan(P,c,R){const CX={act:T.act,cls:c.id,c,S:ses(T.act,c.id),P};const X=P.fil.retenus.map(id=>(aflFil(P,id)||{}).code||id),G={};P.fil.reps.forEach(r=>G[r]=[]);const none=[];
 R.forEach(r=>{const rep=repOf(P,r.ev,r.ix);if(!rep){none.push(r);return}(G[rep]=G[rep]||[]).push(r)});
 const who=r=>`<span class="rn">${esc(r.p.full)}${r.ev.rep&&r.ev.rep!==r.ix.rep?' <i title="saisi ou modifié par toi">✏️</i>':r.ix.rep?' <i title="choisi par l\'élève">🙋</i>':''}</span>`;
 return `<div class="card"><h3 class="h3" style="margin-top:0">🎯 Répartitions choisies · ${esc(P.fil.titre)}</h3><div class="repg">${Object.keys(G).map(r=>{const n=repPts(r);return `<div class="repc"><b>${X.map((x,j)=>esc(x)+' '+n[j]).join(' / ')}</b><span class="rk">${G[r].length}</span><div>${G[r].map(who).join('')||'<span class="mut sm">personne</span>'}</div></div>`}).join('')}
 <div class="repc no"><b>Pas encore choisi</b><span class="rk">${none.length}</span><div>${none.map(r=>{const p=repPropose(P,CX,r.p.k);return who(r).replace(/<\/span>$/,p?` <i title="répartition proposée">💡 ${esc(p.r)}</i></span>`:'</span>')}).join('')||'<span class="mut sm">tout le monde a choisi</span>'}</div></div></div>
 <p class="mut sm">🙋 choisi par l'élève sur la tablette · ✏️ saisi ou modifié par toi (fiche de l'élève). Les élèves choisissent dans « Mon choix » ou au moment de remplir leur feuille de pratique.</p></div>`}
