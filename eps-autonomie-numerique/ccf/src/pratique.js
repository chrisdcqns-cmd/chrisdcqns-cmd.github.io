/* ================== FORME DE PRATIQUE (tablettes des élèves ; l'enseignant ouvre la même feuille pour corriger) ==================
   PX = contexte de la feuille affichée : {act, cls, c, S, P, J, t (équipe), teach} */
let PX=null,SUB=lget('ccf.sub',{});
/* grimpeur affiché et chronos : par cordée (tablette partagée entre 2-3 cordées, 13/12/2026) */
const ESCGI={};function escRun(cls,tid){return Object.keys(TM).some(k=>(k.endsWith('~'+tid)||k.includes(tid+'_'))&&TM[k].run)}
function setSub(s){SUB[PX.act]=s;lset('ccf.sub',SUB);render()}
const tmIdOf=()=>'tm:'+PX.act+':'+PX.cls+':'+PX.t.id;
function F0(){return get(tmIdOf())||{}}
function tmUpd(f,keep){upd(tmIdOf(),{},f);if(!keep)render()}
function subTabs(L){const cur=curSub(L);return `<div class="subt">${L.map(([k,l])=>`<button class="${cur===k?'on':''}" onclick="setSub('${k}')">${l}</button>`).join('')}</div>`}
function curSub(L){const s=SUB[PX.act];return L.some(x=>x[0]===s)?s:L[0][0]}
function praHtml(ctx){PX=ctx;if(!ctx.t)return '<p class="mut">Choisis d\'abord ton équipe (onglet « Mon équipe »).</p>';
 return ctx.act==='esc'?escHtml():ctx.act==='bad'?badHtml():ctx.act==='bk'?bkHtml():ctx.act==='ori'?coHtml():ctHtml()}
function memNames(){return (PX.t.el||[]).map(k=>({k,n:pfirst(PX.c,k),f:pname(PX.c,k)}))}

/* ================== ESCALADE ================== */
const ESC_SUB=[['projet','1 · Projet d\'équipe'],['grimpe','2 · Passages'],['score','3 · Score']];
/* 🧗 « Grimpes seulement » (13/12/2026, demande de l'enseignant : « si je souhaite éviter cette partie… basculer simplement sur renseigner une grimpe ») :
   S.pjOff = 1 → pas d'onglet Projet ; la voie, la zone annoncée et les prises bonus se renseignent dans le passage, juste avant de grimper (pas de verrou de régulation) */
function escPjOff(){return !!(PX&&PX.S&&+PX.S.pjOff)}
const ESC_SUB0=[['grimpe','1 · Grimpes'],['score','2 · Score']];
function escF(){const F=clone(F0());F.voies=F.voies||{A:'',B:''};F.pass=F.pass||[];const ks=PX.t.el||[];
 /* 14/12/2026 (« les élèves renseignent leur voie B après leur voie A ») : un passage par voie (tous les A, puis tous les B) ; voies = 1 : un seul passage, voie au choix */
 const vm=escVm(PX.J,PX.t),nv=vm===1?1:2,mk=(k,v)=>({el:k,voie:v,zone:null,bonus:[{z:null,rep:'',ok:null},{z:null,rep:'',ok:null}],dg:null,asr:'',cas:'',obs:'',fus:0,done:false,add:v==='B'&&nv===2?1:0});
 ks.forEach(k=>{if(!F.pass.some(p=>p.el===k))F.pass.push(mk(k,'A'))});
 if(nv===2)ks.forEach(k=>{if(!F.pass.some(p=>p.el===k&&p.voie==='B'))F.pass.push(mk(k,'B'))});
 else F.pass=F.pass.filter(p=>!(p.add&&p.voie==='B'&&!p.done&&p.dg==null&&!p.zone));/* passage à 1 voie : les passages B créés d'office et jamais commencés disparaissent */
 if(nv===2&&F.ord!==vm){/* ordre des passages pas encore faits selon le réglage : tous les A puis tous les B, ou A puis B de chaque grimpeur ; les passages faits restent en tête */
  const fait=F.pass.filter(p=>p.done),rest=F.pass.filter(p=>!p.done),els=[];F.pass.forEach(p=>{if(!els.includes(p.el))els.push(p.el)});
  F.pass=fait.concat(vm===3?[].concat(...els.map(e=>rest.filter(p=>p.el===e).sort((a,b)=>(a.voie>b.voie)-(a.voie<b.voie)))):rest.filter(p=>p.voie!=='B').concat(rest.filter(p=>p.voie==='B')));F.ord=vm}
 F.pass=F.pass.filter(p=>ks.includes(p.el));return F}
/* voies grimpées : 1 une seule · 2 tous les A puis tous les B · 3 chaque grimpeur enchaîne A puis B ; réglage du protocole (jeu.voies), remplacé par celui de la cordée (t.voies) */
function escVm(J,t){const v=+(t&&t.voies)||+(J||PX.J).voies||2;return v===1||v===3?v:2}
function escNV(J,t){return escVm(J||PX.J,t===undefined?PX.t:t)===1?1:2}
function escRegLeft(F,v){const J=PX.J,t1=v==='B'?F.t1B:F.t1;if(!t1)return null;return t1+J.regul*60000-Date.now()}/* la régulation se compte voie par voie (t1 : 1er passage de la voie A, t1B : de la voie B) */
function escCanEdit(F,p){if(PX.teach)return true;if(p&&p.done)return false;if(escPjOff())return true;if(!+PX.J.verrou)return true;const L=escRegLeft(F,p&&p.voie);return L==null||L>0||!!F.unlock}
/* 🎨 13/12/2026 (demande de l'enseignant) : chaque dégaine prend la couleur de fond de sa zone (Z1 Sol → D2, Z2, Z3, Z4 jusqu'au TOP), au lieu des bordures vertes */
function escDgZ(J,d){return d<=J.b1?1:d<=J.b2?2:d<=J.b3?3:4}
function escPjHtml(F,p,i,ed,nb,zl,zp){i=`'${escK(p)}'`;return `<div class="row wrapf"><span class="lab">Voie</span>${escNV()===2?`<b class="big">${esc(p.voie||'A')}${F.voies[p.voie]?' · '+esc(F.voies[p.voie]):''}</b>`:['A','B'].map(v=>`<button class="b s${p.voie===v?' p':''}" ${ed?'':'disabled'} onclick="escP(${i},p=>p.voie='${v}')">${v}${F.voies[v]?' · '+esc(F.voies[v]):''}</button>`).join('')}</div>
   <div class="zs">${[1,2,3,4].map(z=>`<button class="zb z${z}${+p.zone===z?' on':''}" ${ed?'':'disabled'} onclick="escP(${i},p=>p.zone=${z})"><b>Z${z}${z===4?' · TOP':''}</b><small>${zl(z)}</small><i>${zp(z)} pts</i></button>`).join('')}</div>
   ${p.zone&&nb?`<div class="bon">${[0,1].slice(0,nb).map(j=>{const b=(p.bonus||[])[j]||{};return `<div class="bo"><span class="lab">Prise bonus ${j+1}</span>${[1,2,3,4].map(z=>`<button class="b s${+b.z===z?' p':''}" ${ed?'':'disabled'} onclick="escB(${i},${j},b=>b.z=${z})">Z${z} ×${z}</button>`).join('')}<input placeholder="repère (couleur, forme…)" value="${esc(b.rep||'')}" ${ed?'':'disabled'} onchange="escB(${i},${j},b=>b.rep=this.value,1)"></div>`}).join('')}</div>`:''}`}
function escHtml(){const J=PX.J,F=escF(),SL=escPjOff()?ESC_SUB0:ESC_SUB,s=curSub(SL);let h=subTabs(SL);
 const zl=z=>['','Sol → D'+J.b1,'D'+J.b1+' → D'+J.b2,'D'+J.b2+' → D'+J.b3,'D'+J.b3+' → TOP'][z];
 const zp=z=>[0,J.z1,J.z2,J.z3,J.z4][z]+(z===4?' + '+J.top:'');
 if(s==='projet'){const gk=PX.cls+'|'+PX.t.id,nv=escNV(J),V=nv===2?escPV(F,gk):'',L=escRegLeft(F,V||'A'),VL=(V?F.pass.filter(p=>p.voie===V):F.pass).filter(p=>!p.skip);
  h+=`<div class="row wrapf">${tmHtml('escp','Projet d\'équipe',J.projet*60)}${tmHtml('esct','Temps de l\'équipe',J.dureeEq*60)}</div>
  ${escVoiesCard(F)}`;
  /* 14/12/2026 : projets rangés par voie (une voie à l'écran), comme les passages */
  if(nv===2)h+=`<div class="sgm vab">${['A','B'].map(v=>{const Q=F.pass.filter(p=>p.voie===v),n=Q.filter(p=>p.zone).length;return `<button class="${V===v?'on':''}" onclick="ESCPV['${gk}']='${v}';render()"><b>Projets voie ${v}</b><small>${F.voies[v]?esc(F.voies[v])+' · ':''}${n} / ${Q.length} faits</small></button>`}).join('')}</div>`;
  if(L!=null)h+=`<div class="card ${L>0||F.unlock?'soft':'warn'}">${L>0?`⏱ Régulation${V?' voie '+V:''} : il reste <b data-reg>${tmFmt(L/1000)}</b> pour modifier les projets de ceux qui n'ont pas grimpé.`:F.unlock?'🔓 Projets rouverts par l\'enseignant.':`🔒 Temps de régulation terminé : les projets${V?' de la voie '+V:''} sont verrouillés.`}</div>`;
  h+=`<p class="mut">${V?`Voie ${V} : pour chaque grimpeur, dans l'ordre de passage,`:'Pour chaque grimpeur, dans l\'ordre de passage : la voie,'} la zone à atteindre${escBonusOn(J)?` et ${escNbBonus(J,2)} prise${escNbBonus(J,2)>1?'s':''} bonus${escNbBonus(J,2)>1?' (1 seule si la zone 1 est visée)':''}`:''}. Points de zone : ${esc(jeuTxt('esc','exact',J.exact))} ; ${esc(jeuTxt('esc','cumul',J.cumul))}.${escBonusOn(J)?` Prise bonus utilisée = +${J.bonusVal} × coef de sa zone, oubliée : ${esc(jeuTxt('esc','bonusNeg',J.bonusNeg))}.`:''}</p>`;
  VL.forEach((p,n)=>{const ed=escCanEdit(F,p),nb=escNbBonus(J,p.zone),K=escK(p);
   h+=`<div class="card pj${p.done?' done':''}"><div class="row"><b class="num">${n+1}</b><b style="flex:1">${esc(pname(PX.c,p.el))}</b>${ed&&!p.done?`<button class="b s" onclick="escMove('${K}',-1)" ${n?'':'disabled'}>↑</button><button class="b s" onclick="escMove('${K}',1)" ${n<VL.length-1?'':'disabled'}>↓</button>`:''}${p.done?'<span class="pill ok">a grimpé</span>':''}</div>
   ${escPjHtml(F,p,0,ed,nb,zl,zp)}
   <div class="mut sm">Points prévus : <b>${escPrevu(J,p)}</b></div>${V==='B'?'':repInline(p.el)}</div>`});
  if(V&&V==='A'&&VL.every(p=>p.zone))h+=`<button class="b p big" onclick="ESCPV['${gk}']='B';render();scrollTo(0,0)">Projets de la voie B ›</button>`;
  h+=`<div class="card big">${V?`Total prévu voie ${V} : <b>${VL.reduce((s,p)=>s+escPrevu(J,p),0)} pts</b> · `:''}Total prévu de l'équipe : <b>${F.pass.reduce((s,p)=>s+escPrevu(J,p),0)} pts</b></div>`}
 if(s==='grimpe'){const gk=PX.cls+'|'+PX.t.id,nv=escNV(J);let i=ESCGI[gk]!=null?escPI(F,ESCGI[gk]):-1;if(i<0)i=F.pass.findIndex(p=>!p.done&&!p.skip);const p=F.pass[i];
  if(escPjOff())h+=`<div class="row wrapf">${tmHtml('esct','Temps de l\'équipe',J.dureeEq*60)}</div>${escVoiesCard(F)}`;
  /* 14/12/2026, demande de l'enseignant : « l'élève clique sur sa cordée, sur son nom, sur la voie, et il a à la fois sa mise en projet et sa réussite » :
     1 · une tuile par grimpeur (état de ses voies), 2 · Voie A / Voie B, 3 · une seule carte : projet puis grimpe */
  const els=[];F.pass.forEach(q=>{if(!els.includes(q.el))els.push(q.el)});
  const vst=q=>q.skip?'—':q.done?'✓':q.zone?'projet':'·';
  h+=`<div class="sgm gtl">${els.map(el=>{const Q=F.pass.filter(q=>q.el===el),sk=Q.every(q=>q.skip),cur=p&&p.el===el;const nx=Q.find(q=>!q.done&&!q.skip)||Q[0];
   return `<button class="${cur?'on':''}${sk?' sk':''}${!sk&&Q.every(q=>q.done)?' fin':''}" onclick="ESCGI['${gk}']='${escK(cur?p:nx)}';render()"><b>${esc(pfirst(PX.c,el))}</b><small>${sk?'ne grimpe pas':nv===2?Q.map(q=>(q.voie||'A')+' '+vst(q)).join(' · '):vst(Q[0])==='✓'?'a grimpé':'à venir'}</small></button>`}).join('')}</div>`;
  if(!p)h+=`<div class="card soft">Tous les grimpeurs sont passés. Va voir le score.</div>`;
  else{const Q=F.pass.filter(q=>q.el===p.el);
   if(nv===2&&!p.skip)h+=`<div class="sgm vab">${['A','B'].map(v=>{const q=Q.find(x=>(x.voie||'A')===v);return q?`<button class="${q===p?'on':''}" onclick="ESCGI['${gk}']='${escK(q)}';render()"><b>Voie ${v}${q.done?' ✓':''}</b><small>${F.voies[v]?esc(F.voies[v]):'voie pas encore tirée'}${q.zone?' · vise Z'+q.zone:''}</small></button>`:''}).join('')}</div>`;
   const others=memNames().filter(x=>x.k!==p.el),r=escPts(J,p),ed=PX.teach||!p.done,K=escK(p),nb=escNbBonus(J,p.zone),edP=PX.teach||(!p.done&&(escPjOff()||!p.zone||escCanEdit(F,p)));
   h+=`<div class="card gc"><div class="row"><h3 class="h3" style="flex:1;margin:0">${esc(pname(PX.c,p.el))}${nv===2?` · voie ${esc(p.voie||'A')}${F.voies[p.voie]?' <span class="mut">('+esc(F.voies[p.voie])+')</span>':''}`:''}</h3>${PX.teach?`<button class="b s" onclick="escSkip('${p.el}',${p.skip?0:1})">${p.skip?'↺ Grimpe à nouveau':'🚫 Ne grimpe pas'}</button>`:''}</div>`;
   if(p.skip)h+=`<div class="card soft">🚫 Ne grimpe pas (décision de l'enseignant) : ses passages ne comptent pas dans le score de la cordée.</div></div>`;
   else{h+=`<p class="lab gst">1 · Mon projet${!edP&&p.zone?' <span class="mut">(verrouillé)</span>':''}</p>${escPjHtml(F,p,0,edP,nb,zl,zp)}${p.zone?`<div class="mut sm">Points prévus : <b>${escPrevu(J,p)}</b></div>`:'<div class="mut sm">⚠ Choisis la zone visée avant de grimper : sans elle, pas de points de zone.</div>'}
   <p class="lab gst">2 · Ma grimpe</p>
   <div class="row wrapf">${tmHtml('esce'+PX.t.id+'_'+escTk(p),'Échauffement sur la voie',J.echauf)}${tmHtml('escg'+PX.t.id+'_'+escTk(p),'Grimpe',0,true)}</div>
   ${[['asr','Assureur'],['cas','Contre-assureur'],['obs','Observateur']].map(([k,l])=>`<div class="row wrapf"><span class="lab">${l}</span>${others.map(x=>`<button class="b s${p[k]===x.k?' p':''}" ${ed?'':'disabled'} onclick="escP('${K}',p=>p.${k}=p.${k}==='${x.k}'?'':'${x.k}')">${esc(x.n)}</button>`).join('')}</div>`).join('')}
   <p class="lab" style="margin-top:12px">Hauteur atteinte : dernière dégaine dépassée par le bassin</p>
   <div class="dgs">${Array.from({length:J.nDeg+2},(_,d)=>`<button class="dgb z${escDgZ(J,d)}${d>J.nDeg?' ztop':''}${+p.dg===d&&p.dg!==null?' on':''}" ${ed?'':'disabled'} onclick="escP('${K}',p=>p.dg=${d})">${d===0?'sous D1':d>J.nDeg?'TOP':'D'+d}</button>`).join('')}</div>
   ${(p.bonus||[]).slice(0,nb).map((b,j)=>b&&b.z?`<div class="row wrapf"><span class="lab">Prise bonus ${j+1} · Z${b.z} ${esc(b.rep||'')}</span><button class="b s${b.ok===true?' p':''}" ${ed?'':'disabled'} onclick="escB('${K}',${j},b=>b.ok=true)">✅ utilisée (+${J.bonusVal*b.z})</button><button class="b s${b.ok===false?' p':''}" ${ed?'':'disabled'} onclick="escB('${K}',${j},b=>b.ok=false)">❌ oubliée (${+J.bonusNeg?'−'+J.bonusVal*b.z:'0'})</button></div>`:'').join('')}
   <div class="row wrapf"><span class="lab">Fusibles sautés (assurage)</span><button class="b s" ${ed?'':'disabled'} onclick="escP('${K}',p=>p.fus=Math.max(0,(+p.fus||0)-1))">−</button><b class="big">${+p.fus||0}</b><button class="b s" ${ed?'':'disabled'} onclick="escP('${K}',p=>p.fus=(+p.fus||0)+1)">+</button></div>
   <div class="card soft big">${p.zone?`Projet : Z${p.zone} · <b>${escPrevu(J,p)}</b> pts prévus<br>`:''}Zone atteinte : <b>${r.zr==null?'—':r.zr?'Z'+r.zr:'aucune'}</b> · points de zone <b>${r.zone}</b>${escBonusOn(J)?` · bonus <b>${r.bonus>=0?'+':''}${r.bonus}</b>`:''} · total <b>${r.tot}</b>${r.zr!=null&&!p.zone?'<br><small>Zone visée non renseignée : les points de zone ne comptent pas.</small>':''}</div>
   <div class="row end">${p.done?(PX.teach?`<button class="b" onclick="escP('${K}',p=>p.done=false)">↺ Rouvrir le passage</button>`:'<span class="pill ok">Passage enregistré</span>'):`<button class="b p" onclick="escDone('${K}')" ${p.dg==null||!p.asr||!p.cas?'disabled':''}>✓ Passage terminé</button>`}</div>
   ${p.dg==null||!p.asr||!p.cas?'<p class="mut sm">Pour valider : la hauteur atteinte, l\'assureur et le contre-assureur.</p>':''}</div>`}}
  if(PX.teach)h+=`<details class="card"><summary><b>Réglages de la cordée</b></summary><div class="row wrapf" style="margin-top:8px"><span class="lab">Voies</span><div class="sgm">${[[0,'Comme le protocole'],[1,'1 voie'],[2,'Tous les A, puis tous les B'],[3,'A puis B enchaînés']].map(x=>`<button class="${(+PX.t.voies||0)===x[0]?'on':''}" onclick="escVmSet('${PX.t.id}',${x[0]})">${x[1]}</button>`).join('')}</div></div><p class="mut sm">🚫 Pour retirer un élève des grimpes (dispensé, blessé…), touche son nom puis « Ne grimpe pas », même après coup.</p></details>`}
 if(s==='score'){const tot=F.pass.reduce((a,p)=>a+escPts(J,p).tot,0),prev=F.pass.reduce((a,p)=>a+escPrevu(J,p),0);
  h+=`<div class="tblw"><table class="tbl"><thead><tr><th>Grimpeur</th><th>Voie</th><th>Vise</th><th>Atteint</th><th>Zone</th>${escBonusOn(J)?'<th>Bonus</th>':''}<th>Total</th></tr></thead><tbody>${F.pass.map(p=>{const r=escPts(J,p);return `<tr><td>${esc(pname(PX.c,p.el))}${p.skip?' <small class="mut">ne grimpe pas</small>':''}</td><td>${esc(p.voie||'')}</td><td>${p.zone?'Z'+p.zone:'—'}</td><td>${dgTxt(J,p.dg)}</td><td>${p.done||p.dg!=null?r.zone:'—'}</td>${escBonusOn(J)?`<td>${p.done||p.dg!=null?(r.bonus>=0?'+':'')+r.bonus:'—'}</td>`:''}<td><b>${p.done||p.dg!=null?r.tot:'—'}</b></td></tr>`}).join('')}</tbody></table></div>
  <div class="card big">Score de l'équipe : <b>${tot} pts</b> <span class="mut">(projet : ${prev} pts)</span></div>
  ${PX.teach?`<div class="row wrapf"><button class="b" onclick="tmUpd(F=>{F.unlock=!F.unlock})">${F.unlock?'🔒 Reverrouiller':'🔓 Rouvrir'} les projets</button></div>`:''}`}
 return h}
/* 🧗 Voies choisies sur le mur de l'appli Escalade (cordes, couleurs, cotations : escalade.w), sans clavier (07/12/2026) ;
   tablette qui n'a jamais ouvert Escalade : saisie au clavier comme avant */
function escMur(){try{const W=JSON.parse(localStorage.getItem('escalade.w')||'null');return Array.isArray(W)&&W.some(L=>Array.isArray(L)&&L.length)?W:null}catch(e){return null}}
function escVoiePick(v){const W=escMur();if(!W)return;if(+PX.J.tirage&&!PX.teach)return;/* voies tirées au sort : l'élève ne choisit pas */modal(`<h3>Voie ${v} · touche la voie tirée au sort</h3><div class="mur">${W.map((L,i)=>(L||[]).length?`<div class="murl"><b>Corde ${i+1}</b><div class="sgm">${L.map((x,j)=>`<button onclick="escVoieSet('${v}',${i},${j})">${esc(x[0])}<small>${esc(x[1]||'')}</small></button>`).join('')}</div></div>`:'').join('')}</div><div class="row end"><button class="b" data-x>Annuler</button></div>`,{wide:true})}
function escVoieSet(v,i,j){const W=escMur(),x=W&&W[i]&&W[i][j];if(!x||(+PX.J.tirage&&!PX.teach))return;escSet(F=>F.voies[v]='Corde '+(i+1)+' · '+x[0]+(x[1]?' · '+x[1]:''));document.querySelectorAll('.mdl').forEach(d=>d.remove());render()}
/* 🎲 Tirage au sort des 2 voies (07/12/2026, remarque de l'enseignant ; protocole : « Voie tirée au sort en fonction des niveaux des élèves.
   La voie est accessible au meilleur du groupe. 2 voies différentes à réaliser ») : niveau de l'équipe = t.niv (réglé par l'enseignant, ou rempli à
   l'ouverture du CCF d'après la meilleure voie réussie au Top dans l'appli Escalade, escalade.r) ; tirage parmi les voies du mur (escalade.w) de ce
   niveau jusqu'à J.tirEcart cotations en dessous, élargi vers le bas s'il y a moins de 2 voies ; 2 voies différentes, sur 2 cordes si possible.
   L'équipe tire une seule fois sur sa tablette ; l'enseignant peut refaire le tirage ou choisir à la main. J.tirage = 0 : choix à la main, comme avant. */
function cotRank(c){const m=/^\s*(\d)\s*([abc])\s*(\+)?/i.exec(String(c||''));return m?(+m[1])*6+'abc'.indexOf(m[2].toLowerCase())*2+(m[3]?1:0):null}
function escCots(W){const S={};(W||[]).forEach(L=>(L||[]).forEach(x=>{const r=cotRank(x[1]);if(r!=null)S[r]=String(x[1]).trim()}));return Object.keys(S).map(Number).sort((a,b)=>a-b).map(r=>S[r])}
/* meilleure voie réussie au Top par élève, d'après l'appli Escalade (escalade.r) ; classe réunie : résultats de chacune de ses classes */
function escTopMap(c){const M={};try{const R=JSON.parse(localStorage.getItem('escalade.r')||'[]');if(!Array.isArray(R)||!c)return M;const nz=x=>safe(x).toLowerCase(),N=clsNames(c).map(nz),PP=people(c).map(p=>({k:p.k,a:[nz(p.prenom),nz(p.full),nz(p.prenom+' '+(p.nom||'').slice(0,1))]}));
  R.forEach(r=>{if(!r||+r.h<9||+r.a>0||!N.includes(nz(r.cl)))return;const e=nz(r.el),k=cotRank(r.d);if(k==null)return;PP.forEach(p=>{if(p.a.includes(e)&&(!M[p.k]||k>M[p.k].r))M[p.k]={r:k,d:String(r.d).trim()}})})}catch(e){}return M}
function escNivAuto(c,t,M){if(!c||!t)return'';M=M||escTopMap(c);let b=null;(t.el||[]).forEach(k=>{const x=M[k];if(x&&(!b||x.r>b.r))b=x});return b?b.d:''}
/* niveau réglé à la main (t.niv sans nivAuto) prioritaire ; sinon recalculé d'après les membres actuels de l'équipe (13/12/2026 : un niveau rempli à l'ouverture ne reste plus figé si l'équipe change) */
function escNiv(S,c,t){if(t&&t.niv&&!t.nivAuto)return t.niv;return escNivAuto(c,t)||(t&&t.niv)||''}
function escNivFill(act,cls){const c=clsById(cls);if(!c)return;sesPut(act,cls,S=>{(S.eq||[]).forEach(t=>{if(!t.niv){const a=escNivAuto(c,t);if(a){t.niv=a;t.nivAuto=1}}})})}
function escNivPick(tid){const W=escMur(),act='esc',cls=(PX&&PX.teach&&PX.cls)||T.cls,c=clsById(cls),S=ses(act,cls),t=(S.eq||[]).find(x=>x.id===tid);if(!W||!t)return;const au=escNivAuto(c,t);document.querySelectorAll('.mdl').forEach(d=>d.remove());
 modal(`<h3>Niveau de ${esc(t.nom)}</h3><p class="mut sm">La voie la plus difficile que le meilleur de l'équipe peut réussir : le tirage au sort ne propose pas de voie plus dure.${au?' D\'après l\'appli Escalade : <b>'+esc(au)+'</b> (meilleure voie réussie au Top).':''}</p>
 <div class="sgm nivs">${escCots(W).map((x,i)=>`<button class="${cotRank(t.niv)===cotRank(x)?'on':''}" onclick="escNivSet('${tid}',${i})">${esc(x)}</button>`).join('')}</div><div class="row end" style="margin-top:12px"><button class="b" data-x>Fermer</button></div>`,{wide:true})}
function escNivSet(tid,i){const W=escMur(),x=escCots(W)[i],cls=(PX&&PX.teach&&PX.cls)||T.cls;if(!x)return;sesPut('esc',cls,S=>{const t=(S.eq||[]).find(q=>q.id===tid);if(t){t.niv=x;delete t.nivAuto}});document.querySelectorAll('.mdl').forEach(d=>d.remove());render()}
/* 14/12/2026 (remarque de l'enseignant pendant le CCF : « tu me mets au tirage au sort des voies déjà prises par d'autres groupes ; si ce n'est pas possible
   de changer, mets-moi un conflit ; tirer au sort juste la voie A ou la B, et modifier les voies moi-même ») : le tirage écarte les voies déjà données aux
   autres cordées du CCF (toutes ses classes, escTaken) ; s'il ne reste pas assez de voies libres accessibles, il prend quand même une voie et signale
   le conflit (→ {v, conflit}). o = {n: 1 | 2, taken: {libellé: [cordées]}, avoid: autre voie de la cordée (jamais la même, autre corde si possible)}. */
function escTirage(W,niv,ecart,o){o=o||{};const n=o.n===1?1:2,tk=o.taken||{},av=o.avoid||'',mx=cotRank(niv),V=[];
 (W||[]).forEach((L,i)=>(L||[]).forEach((x,j)=>{const r=cotRank(x[1]);if(r!=null)V.push({i,j,r,l:'Corde '+(i+1)+' · '+x[0]+(x[1]?' · '+x[1]:'')})}));if(mx==null)return null;
 let base=V.filter(v=>v.l!==av);const avI=(V.find(v=>v.l===av)||{}).i;if(base.length<n)return null;
 /* o.not = voie actuelle (refaire une voie) : une autre si le mur en a une */if(o.not){const b2=base.filter(v=>v.l!==o.not);if(b2.filter(v=>v.r<=mx).length>=n)base=b2}
 const win=pool=>{const ok=pool.filter(v=>v.r<=mx);if(ok.length<n)return null;let e=Math.max(0,+ecart||0),C=[];for(;;e++){C=ok.filter(v=>v.r>=mx-e);if(C.length>=n||e>60)break}return C.length>=n?C:ok};
 let C=win(base.filter(v=>!tk[v.l]))||win(base);if(!C)C=base.slice().sort((a,b)=>a.r-b.r).slice(0,Math.max(n,2));/* aucune voie assez facile : les plus faciles du mur */
 const one=(L,notI)=>{const F=L.filter(v=>!tk[v.l]),P=F.length?F:L,Q=P.filter(v=>v.i!==notI),Z=Q.length?Q:P;return Z[Math.floor(Math.random()*Z.length)]};
 const a=one(C,avI);if(n===1)return {v:[a.l],conflit:!!tk[a.l]};const b=one(C.filter(v=>v!==a),a.i);return {v:[a.l,b.l],conflit:!!(tk[a.l]||tk[b.l])}}
/* les 2 voies d'une cordée : la voie A parmi celles que les autres cordées n'ont pas en voie A, puis la voie B parmi celles qu'elles n'ont pas en voie B */
function escTir2(W,niv,ecart,cls,tid){const a=escTirage(W,niv,ecart,{n:1,taken:escTaken(cls,tid,'A')});if(!a)return null;const b=escTirage(W,niv,ecart,{n:1,taken:escTaken(cls,tid,'B'),avoid:a.v[0]});if(!b)return null;return {v:[a.v[0],b.v[0]],conflit:a.conflit||b.conflit}}
/* classes du CCF (le mur est partagé par toutes les cordées de l'épreuve) et voies déjà données aux autres cordées */
function escCcfCls(cls){let L=[cls];try{if(isT()&&typeof stepCls==='function'&&T.cls===cls){const s=stepCls();if(s.includes(cls))L=s.slice()}}catch(e){}const S=ses('esc',cls);if(Array.isArray(S.tcl)&&S.tcl.includes(cls))S.tcl.forEach(x=>{if(!L.includes(x))L.push(x)});return L}
/* 14/12/2026 (précision de l'enseignant : « les voies ne sont pas grimpées en même temps, voie A puis voie B ») : une voie n'est prise que dans le même passage
   (voie A d'une autre cordée pour la voie A, voie B pour la voie B) ; k absent = les deux passages réunis */
function escTaken(cls,tid,k){const M={};escCcfCls(cls).forEach(c=>(ses('esc',c).eq||[]).forEach(t=>{if(c===cls&&t.id===tid)return;const v=(get('tm:esc:'+c+':'+t.id)||{}).voies||{};(k?[k]:['A','B']).forEach(x=>{if(v[x])(M[v[x]]=M[v[x]]||[]).push(t.nom)})}));return M}
/* conflits d'une cordée : {A: [autres cordées], B: […]} (+ même voie en A et en B) */
function escConf(cls,tid){const v=escTmT(cls,tid).voies||{},R={};['A','B'].forEach(k=>{if(!v[k])return;const L=(escTaken(cls,tid,k)[v[k]]||[]).slice();if(v.A&&v.A===v.B)L.push('voie '+(k==='A'?'B':'A')+' de la cordée');if(L.length)R[k]=L});return R}
function escTirer(){const W=escMur(),t=PX.t,F=escF(),niv=escNiv(PX.S,PX.c,t);if(!W||!niv)return;if(!PX.teach&&(F.tir||F.voies.A||F.voies.B||escTirMode(PX.S,PX.J)===2))return;const r=escTir2(W,niv,PX.J.tirEcart,PX.cls,t.id);if(!r){toast('Pas assez de voies sur le mur pour tirer au sort');return}
 F.voies={A:r.v[0],B:r.v[1]};F.tir={t:Date.now(),niv};escSave(F);toast(r.conflit?'⚠ Voies tirées, mais une est déjà prise par une autre cordée : appelle ton enseignant':'Voies tirées au sort')}
/* 🎲 Tirage des voies depuis l'espace enseignant (13/12/2026, demande de l'enseignant : « permets-moi de la tirer de mon espace enseignant ») :
   J.tirage = 2 (défaut du protocole Bac pro) → seul l'enseignant tire, dans 📋 Évaluation (escTirCard) ; l'équipe voit le résultat sur sa tablette.
   S.tirQui ('prof' | 'eq') = choix du jour sur la session, prioritaire sur le protocole (sauf tirage = 0, choix à la main). */
function escTirMode(S,J){const t=+((J||{}).tirage);if(!t)return 0;const q=S&&S.tirQui;return q==='eq'?1:q==='prof'?2:(t===2?2:1)}
function escTmT(cls,tid){return get('tm:esc:'+cls+':'+tid)||{}}
/* which = 'A' | 'B' : une seule voie (l'autre reste) ; sinon les 2 → 'ok' | 'conflit' | 'niv' | 'mur' | 'err' */
function escTirOne(cls,tid,which){const W=escMur(),S=ses('esc',cls),c=clsById(cls),P=proto('esc',S.voie),t=(S.eq||[]).find(x=>x.id===tid);if(!W||!t||!P)return 'err';const niv=escNiv(S,c,t);if(!niv)return 'niv';
 const cur=escTmT(cls,tid).voies||{},r=which?escTirage(W,niv,P.jeu.tirEcart,{n:1,taken:escTaken(cls,tid,which),avoid:cur[which==='A'?'B':'A']||'',not:cur[which]||''}):escTir2(W,niv,P.jeu.tirEcart,cls,tid);if(!r)return 'mur';
 upd('tm:esc:'+cls+':'+tid,{},o=>{o.voies=Object.assign({A:'',B:''},o.voies||{});if(which)o.voies[which]=r.v[0];else{o.voies.A=r.v[0];o.voies.B=r.v[1]}o.tir={t:Date.now(),niv,by:'prof'}});return r.conflit?'conflit':'ok'}
const ESC_CFMSG='⚠ Conflit : plus assez de voies libres à ce niveau, une voie est aussi celle d\'une autre cordée';
function escTirT(tid,which){const cls=T.cls,v=escTmT(cls,tid).voies||{},go1=()=>{const r=escTirOne(cls,tid,which);if(r==='niv'){escNivPick(tid);return}if(r==='mur'){toast('Pas assez de voies sur le mur pour tirer au sort');return}
  if(r==='conflit'){toast(ESC_CFMSG);beep(1)}else if(r==='ok')toast(which?'Voie '+which+' tirée au sort':'Voies tirées au sort');render()};
 const has=which?!!v[which]:!!(v.A||v.B);if(has){(window.epsConfirm?epsConfirm(which?'Refaire le tirage de la voie '+which+' ? L\'autre voie reste.':'Refaire le tirage de cette cordée ? Les 2 voies actuelles seront remplacées.',{titre:'Refaire le tirage',oui:'Refaire'}):Promise.resolve(confirm('Refaire le tirage ?'))).then(ok=>{if(ok)go1()})}else go1()}
function escTirAll(){const cls=T.cls,S=ses('esc',cls);let n=0,cf=0,sn=[];(S.eq||[]).forEach(t=>{const v=escTmT(cls,t.id).voies||{};if(v.A&&v.B)return;const w=v.A&&!v.B?'B':!v.A&&v.B?'A':undefined,r=escTirOne(cls,t.id,w);if(r==='ok'||r==='conflit')n++;if(r==='conflit')cf++;else if(r==='niv')sn.push(t.nom)});
 toast((n?n+' cordée(s) tirée(s) au sort':sn.length?'':'Toutes les cordées ont déjà leurs voies')+(cf?' · ⚠ '+cf+' conflit(s)':'')+(sn.length?' · niveau à régler : '+sn.join(', '):''));render()}
function escTirQui(q){sesPut('esc',T.cls,S=>{S.tirQui=q});render()}
/* ✎ choisir soi-même une voie sur le mur (voies des autres cordées marquées) */
function escVoieT(tid,k){const W=escMur(),cls=T.cls,S=ses('esc',cls),t=(S.eq||[]).find(x=>x.id===tid);if(!W||!t)return;const tk=escTaken(cls,tid,k),ko=k==='A'?'B':'A',tko=escTaken(cls,tid,ko),cur=escTmT(cls,tid).voies||{},oth=cur[ko];
 document.querySelectorAll('.mdl').forEach(x=>x.remove());
 const d=modal(`<h3>${esc(t.nom)} · voie ${k}</h3><p class="mut sm">Touche la voie. ⚠ = déjà la voie ${k} d'une autre cordée (grimpée en même temps) : la choisir crée un conflit. Une voie ${k==='A'?'B':'A'} d'une autre cordée reste libre (pas grimpée en même temps).</p><div class="mur">${W.map((L,i)=>(L||[]).length?`<div class="murl"><b>Corde ${i+1}</b><div class="sgm">${L.map((x,j)=>{const l='Corde '+(i+1)+' · '+x[0]+(x[1]?' · '+x[1]:''),pr0=(tk[l]||[]).map(n=>n+' en '+k).concat(l===oth?['sa voie '+ko]:[]),pr=pr0.length?pr0:null,inf=!pr&&tko[l]?tko[l].map(n=>n+' en '+ko):null;return `<button class="${l===cur[k]?'on':''}${pr?' prise':''}" data-vi="${i}" data-vj="${j}">${esc(x[0])}<small>${esc(x[1]||'')}${pr?' · ⚠ '+esc(pr.join(', ')):inf?' · '+esc(inf.join(', '))+' (pas en même temps)':''}</small></button>`}).join('')}</div></div>`:'').join('')}</div>
  <div class="row end">${cur[k]?'<button class="b" data-vclr>Effacer la voie</button>':''}<button class="b" data-x>Annuler</button></div>`,{wide:true});
 d.addEventListener('click',e=>{const b=e.target.closest('[data-vi]'),c=e.target.closest('[data-vclr]');if(!b&&!c)return;const x=b?W[+b.dataset.vi][+b.dataset.vj]:null,l=x?'Corde '+(+b.dataset.vi+1)+' · '+x[0]+(x[1]?' · '+x[1]:''):'';
  upd('tm:esc:'+cls+':'+tid,{},o=>{o.voies=Object.assign({A:'',B:''},o.voies||{});o.voies[k]=l;o.tir=Object.assign({},o.tir||{},{t:Date.now(),by:'prof',main:1})});d.remove();if(l&&(tk[l]||l===oth)){toast('⚠ Conflit : voie aussi donnée à '+(tk[l]||['l\'autre voie de la cordée']).join(', '));beep(1)}render()})}
/* élèves de la cordée sous son nom (14/12/2026, demande de l'enseignant : « mets-moi le nom des élèves dans les cordées, dans Évaluer ») ; absent(e) au CCF barré */
function escMemb(c,t){const L=people(c),E=(t.el||[]).map(k=>L.find(p=>p.k===k)).filter(Boolean);if(!E.length)return '<small class="tirm mut">aucun élève</small>';
 return `<small class="tirm">${E.map(p=>{const ab=(evRaw('esc',c.id,p.k)||{}).st==='abs';return `<span${ab?' class="ab" title="absent(e) au CCF"':''}>${esc(p.full)}</span>`}).join('')}</small>`}
function escTirCard(c,S,P){const W=escMur(),J=P.jeu,mode=escTirMode(S,J);if(!mode||!W)return '';const EQ=S.eq||[];
 const CF={},VU={};EQ.forEach(t=>{CF[t.id]=escConf(c.id,t.id);Object.keys(CF[t.id]).forEach(k=>{const l=(escTmT(c.id,t.id).voies||{})[k];if(l)VU[k+l]=1})});const ncf=Object.keys(VU).length;/* nombre de voies données à plusieurs cordées */
 let h=`<div class="card"><div class="row wrapf"><b style="flex:1">🎲 Tirage au sort des voies</b><span class="lab">Qui tire ?</span><div class="sgm">${[['prof','Moi, ici',2],['eq','L\'équipe, sur sa tablette',1]].map(x=>`<button class="${mode===x[2]?'on':''}" onclick="escTirQui('${x[0]}')">${x[1]}</button>`).join('')}</div>
 ${EQ.length?`<button class="b p" onclick="escTirAll()">🎲 Tirer pour les cordées sans voies</button>`:''}${T.view==='suivi'?'':`<button class="b" onclick="go('suivi')">📡 Suivre les grimpes</button>`}</div>
 <p class="mut sm">2 voies différentes par cordée, accessibles au meilleur de la cordée (${esc(jeuTxt('esc','tirEcart',J.tirEcart))}), jamais la voie A (ou B) d'une autre cordée tant qu'il en reste une libre : les voies A se grimpent en même temps, puis les voies B. Touche une voie pour la choisir toi-même ; 🎲 à côté = tirer seulement cette voie.</p>`;
 if(ncf)h+=`<div class="card warn tirw">⚠ <b>Conflit : ${ncf} voie${ncf>1?'s':''} donnée${ncf>1?'s':''} à plusieurs cordées dans le même passage</b>. Refais le tirage de la voie concernée (🎲) ou choisis-en une autre ; si le mur n'a plus de voie libre à ce niveau, le conflit reste signalé.</div>`;
 if(!EQ.length)return h+`<p class="mut">Forme d'abord les cordées (👥 Groupes).</p></div>`;
 const cell=(t,v,k)=>{const cf=CF[t.id][k];return `<td class="tirv${cf?' cf':''}"><div class="tirc"><button class="b s vbt" onclick="escVoieT('${t.id}','${k}')">${esc(v[k]||'Choisir')}</button><button class="b s" title="Tirer seulement la voie ${k}" onclick="escTirT('${t.id}','${k}')">🎲</button></div>${cf?`<small class="cfm">⚠ même voie ${k} que : ${esc(cf.join(', '))}</small>`:''}</td>`};
 h+=`<div class="tblw"><table class="tbl tirt" data-eps-nosort><thead><tr><th>Cordée</th><th>Niveau</th><th>Voie A</th><th>Voie B</th><th></th></tr></thead><tbody>`+EQ.map(t=>{const F=escTmT(c.id,t.id),v=F.voies||{},niv=escNiv(S,c,t),ok=v.A&&v.B;
  return `<tr><td><b>${esc(t.nom)}</b>${escMemb(c,t)}</td><td><button class="b s" onclick="escNivPick('${t.id}')">${esc(niv||'à régler')}</button></td>${cell(t,v,'A')}${cell(t,v,'B')}<td><button class="b s${ok?'':' p'}" onclick="escTirT('${t.id}')">${ok?'↻ Les 2':'🎲 Les 2'}</button>${F.tir?` <small class="mut">${svHM(F.tir.t)}${F.tir.main?' · à la main':F.tir.by==='prof'?'':' · équipe'}</small>`:''}</td></tr>`}).join('')+`</tbody></table></div></div>`;
 return h}
function escVoiesCard(F){const J=PX.J,W=escMur(),t=PX.t,ed=PX.teach;
 if(!W)return `<div class="card"><b>Voies tirées au sort</b><div class="g2"><label>Voie A<input value="${esc(F.voies.A)}" placeholder="ex. corde 3, bleue" onchange="escSet(F=>F.voies.A=this.value)"></label><label>Voie B<input value="${esc(F.voies.B)}" placeholder="ex. corde 5, jaune" onchange="escSet(F=>F.voies.B=this.value)"></label></div></div>`;
 const box=(v,clic)=>`<button class="b big vpk${clic?'':' fx'}" ${clic?`onclick="escVoiePick('${v}')"`:'disabled'}><span class="lab">Voie ${v}</span><b>${esc(F.voies[v]||(clic?'Choisir sur le mur':'—'))}</b></button>`;
 const mode=escTirMode(PX.S,J);
 if(!mode)return `<div class="card"><b>Voies de l'équipe</b><div class="g2">${box('A',1)}${box('B',1)}</div></div>`;
 const niv=escNiv(PX.S,PX.c,t),fait=!!(F.voies.A&&F.voies.B);let h=`<div class="card"><div class="row wrapf"><b style="flex:1">Voies tirées au sort</b>${niv?`<span class="mut sm">niveau de l'équipe : <b>${esc(niv)}</b></span>`:''}${ed?`<button class="b s" onclick="escNivPick('${t.id}')">${niv?'Changer le niveau':'Régler le niveau de l\'équipe'}</button>`:''}</div>`;
 if(fait)h+=`<div class="g2">${box('A',ed)}${box('B',ed)}</div>${F.tir?`<p class="mut sm">Tirage fait à ${svHM(F.tir.t)} · 2 voies différentes, accessibles au meilleur de l'équipe.</p>`:''}${ed&&niv?`<div class="row"><button class="b s" onclick="escTirer()">Refaire le tirage</button></div>`:''}`;
 else if(!niv)h+=ed?`<p class="mut">Règle le niveau de l'équipe pour tirer les voies au sort.</p>`:`<div class="card warn">Le niveau de l'équipe n'est pas encore réglé : appelle ton enseignant.</div>`;
 else if(mode===2&&!ed)h+=`<div class="card soft">🎲 Les 2 voies sont tirées au sort par ton enseignant : elles s'afficheront ici.</div>`;
 else h+=`<button class="b p big tir" onclick="escTirer()">Tirer au sort les 2 voies</button><p class="mut sm">Un seul tirage : 2 voies différentes, accessibles au meilleur de l'équipe.</p>`;
 return h+'</div>'}
function escSave(F,keep){tmUpd(o=>{Object.keys(o).forEach(k=>delete o[k]);Object.assign(o,F)},keep)}
function escSet(f){const F=escF();f(F);escSave(F,1)}
/* 14/12/2026 : un passage = clé « élève~voie » (avant : sa place dans la liste, qui change quand l'ordre est refait ou qu'une autre tablette écrit) */
const ESCPV={};
function escK(p){return p.el+'~'+(p.voie||'A')}
function escTk(p){return p.voie==='B'?'B'+p.el.replace(/[^a-z0-9]/gi,''):String(Math.max(0,(escF().pass.filter(q=>q.voie!=='B').findIndex(q=>q.el===p.el))))}
function escPI(F,k){if(typeof k==='number')return k;const x=String(k).split('~'),el=x[0],v=x[1]||'A';let j=F.pass.findIndex(q=>q.el===el&&(q.voie||'A')===v);if(j<0&&escNV()===1)j=F.pass.findIndex(q=>q.el===el);return j}
function escPV(F,gk){if(ESCPV[gk])return ESCPV[gk];const A=F.pass.filter(p=>p.voie!=='B');return A.length&&A.every(p=>p.done)?'B':'A'}
function escP(k,f){const F=escF(),i=escPI(F,k);if(i<0)return;f(F.pass[i]);F.pass[i].pu=Date.now();escSave(F)}
function escB(k,j,f,keep){const F=escF(),i=escPI(F,k);if(i<0)return;const p=F.pass[i];p.bonus=p.bonus||[];p.bonus[j]=p.bonus[j]||{z:null,rep:'',ok:null};f(p.bonus[j]);p.pu=Date.now();escSave(F,keep)}
/* 🚫 l'enseignant retire un élève des grimpes de sa cordée (dispensé, blessé…), à tout moment, même après coup : ses passages ne comptent plus */
function escSkip(el,on){const F=escF();F.pass.forEach(p=>{if(p.el===el){if(on)p.skip=1;else delete p.skip;p.pu=Date.now()}});escSave(F)}
function escMove(k,d){const F=escF(),i=escPI(F,k);if(i<0)return;const v=F.pass[i].voie,two=escNV()===2;let j=i+d;while(j>=0&&j<F.pass.length&&two&&F.pass[j].voie!==v)j+=d;if(j<0||j>=F.pass.length)return;const x=F.pass[i];F.pass[i]=F.pass[j];F.pass[j]=x;F.pass[i].pu=F.pass[j].pu=Date.now();escSave(F)}
function escVmSet(tid,v){sesPut(PX.act,PX.cls,S=>{const t=(S.eq||[]).find(x=>x.id===tid);if(t){if(v)t.voies=v;else delete t.voies}});render()}
function escDone(kk){const F=escF(),i=escPI(F,kk);if(i<0)return;const p=F.pass[i],k=p.voie==='B'&&escNV()===2?'t1B':'t1',prem=!F[k];p.done=true;p.t=Date.now();p.pu=Date.now();if(prem)F[k]=Date.now();const nx=escVm(PX.J,PX.t)===3?F.pass.findIndex((q,j)=>j!==i&&q.el===p.el&&!q.done):-1;ESCGI[PX.cls+'|'+PX.t.id]=nx>=0?escK(F.pass[nx]):null;escSave(F);toast('Passage enregistré'+(escVm(PX.J,PX.t)===3&&p.voie==='A'?' · à lui la voie B':'')+(prem?' · régulation ouverte '+PX.J.regul+' min':''))}
setInterval(()=>{const el=document.querySelector('[data-reg]');if(el&&PX&&PX.act==='esc'){const L=escRegLeft(F0());if(L!=null){if(L<=0)render();else el.textContent=tmFmt(L/1000)}}},1000);

/* ================== BADMINTON ================== */
const BAD_SUB=[['panel','1 · Mon panel'],['matchs','2 · Matchs'],['class','3 · Classement']];
function badHtml(){const J=PX.J,s=curSub(BAD_SUB);let h=subTabs(BAD_SUB);
 if(s==='panel'){const mem=memNames(),me=PX.pm&&mem.some(x=>x.k===PX.pm)?PX.pm:(mem[0]||{}).k,ix=me?ixOf(PX.act,PX.cls,me):{},L=ix.strat||[];
  h+=`<div class="row wrapf">${tmHtml('badp','Création du panel',J.tPanel*60)}</div><p class="mut">Chaque joueur crée un panel de ${J.nStrat} stratégies de zones : touche les zones visées (terrain adverse, découpé en 6 zones). Le coach piochera dedans pendant le match. Garde-les secrètes !</p>
  <div class="chips">${mem.map(x=>`<button class="chip${x.k===me?' on':''}" onclick="PX.pm='${x.k}';render()">${esc(x.n)}</button>`).join('')}</div>
  ${me?repInline(me):''}<div class="strats">${Array.from({length:J.nStrat},(_,i)=>{const st=L[i]||{z:[],n:''};return `<div class="card st"><div class="row"><b>Stratégie ${i+1}</b><input placeholder="nom (facultatif)" value="${esc(st.n||'')}" onchange="badStrat('${me}',${i},s=>s.n=this.value,1)"></div><div class="cw" data-strat="${i}" data-me="${me}">${courtSvg(J,{sel:st.z,click:1})}</div><small class="mut">${zonesTxt(st.z)}</small></div>`}).join('')}</div>`}
 if(s==='matchs'){const M=badMatches(PX.cls),mine=M.filter(m=>(m.a||{}).eq===PX.t.id||(m.b||{}).eq===PX.t.id),others=M.filter(m=>!mine.includes(m));
  h+=`<div class="row wrapf">${tmHtml('bado','Organisation des matchs',J.tOrga*60)}<button class="b p" onclick="badNew()">➕ Organiser un match</button></div><p class="mut">Choisissez qui joue contre qui dans le groupe adverse pour remporter l'ensemble des matchs.</p>
  <h3 class="h3">Nos matchs</h3>${badList(mine)}${others.length?`<h3 class="h3">Les autres matchs</h3>${badList(others)}`:''}`}
 if(s==='class')h+=badRankHtml(J,PX.S,PX.cls,PX.t.g);
 return h}
function eqNom(S,id){return ((S.eq||[]).find(x=>x.id===id)||{}).nom||'?'}
function badList(M){const J=PX.J,S=PX.S;if(!M.length)return '<p class="mut">Aucun match.</p>';
 return `<div class="mlist">${M.map(m=>{const R=badCalc(J,m);return `<button class="mrow" onclick="badOpen('${m.id}')"><b>${esc(eqNom(S,(m.a||{}).eq))}</b> <span>contre</span> <b>${esc(eqNom(S,(m.b||{}).eq))}</b><small>${m.fin?'Terminé · '+R.sets.map(x=>x.join('-')).join(' / '):m.ph&&m.ph!=='prep'?'En cours · set '+(R.set+1)+' : '+R.cur.join('-'):'Prévu'}${m.arb?' · arbitre : '+esc(pfirst(PX.c,m.arb)):''}</small></button>`}).join('')}</div>`}
function badRankHtml(J,S,cls,g){const R=badRanking(J,S,cls),G=[...new Set(R.map(x=>x.t.g||''))].sort();
 return G.map(gr=>`<h3 class="h3">${gr?'Poule '+esc(gr):'Classement'}</h3><div class="tblw"><table class="tbl"><thead><tr><th>#</th><th>Binôme</th><th>Joués</th><th>Victoires</th><th>Nuls</th><th>Points marqués</th></tr></thead><tbody>${R.filter(x=>(x.t.g||'')===gr).map((x,i)=>`<tr${PX&&PX.t&&x.t.id===PX.t.id?' class="me"':''}><td>${i+1}</td><td>${esc(x.t.nom)}</td><td>${x.j}</td><td><b>${x.v}</b></td><td>${x.n}</td><td>${x.pts}</td></tr>`).join('')}</tbody></table></div>`).join('')||'<p class="mut">Aucun binôme.</p>'}
function badStrat(k,i,f,keep){upd(ixId(PX.act,PX.cls,k),{},o=>{o.strat=o.strat||[];o.strat[i]=o.strat[i]||{z:[],n:''};f(o.strat[i])});if(!keep)render()}
document.addEventListener('click',e=>{const g=e.target.closest('.cw[data-strat] [data-z]');if(!g)return;const w=g.closest('.cw'),z=+g.dataset.z;badStrat(w.dataset.me,+w.dataset.strat,s=>{s.z=s.z||[];s.z=s.z.includes(z)?s.z.filter(x=>x!==z):s.z.concat(z)})});
function badNew(){const S=PX.S,me=PX.t,opp=(S.eq||[]).filter(t=>t.id!==me.id&&(!me.g||!t.g||t.g===me.g));
 if(!opp.length){toast('Pas d\'autre binôme dans la poule');return}
 const d=modal(`<h3>Organiser un match</h3><p class="lab">Adversaire</p><div class="chips">${opp.map(t=>`<button class="chip" data-o="${t.id}">${esc(t.nom)}</button>`).join('')}</div><p class="lab">Arbitre (un élève d'une équipe qui ne joue pas)</p><div class="chips" id="arbs"></div><div class="row end"><button class="b" data-x>Annuler</button><button class="b p" id="mok" disabled>✓ Créer le match</button></div>`,{wide:1});
 let o=null,a='';const arbs=()=>{const no=[me.id,o];d.querySelector('#arbs').innerHTML=(S.eq||[]).filter(t=>!no.includes(t.id)).flatMap(t=>t.el||[]).map(k=>`<button class="chip${a===k?' on':''}" data-a="${k}">${esc(pfirst(PX.c,k))}</button>`).join('')||'<span class="mut">—</span>'};arbs();
 d.addEventListener('click',e=>{const b=e.target.closest('[data-o],[data-a]');if(!b)return;if(b.dataset.o){o=b.dataset.o;d.querySelectorAll('[data-o]').forEach(x=>x.classList.toggle('on',x===b))}else a=b.dataset.a;arbs();d.querySelector('#mok').disabled=!o});
 d.querySelector('#mok').onclick=()=>{const id='m'+uid();put('mt:'+PX.cls+':'+id,{id,t:Date.now(),a:{eq:me.id},b:{eq:o},arb:a,ph:'prep',pts:[],strat:{a:[],b:[]},guess:{},tm:{a:[],b:[]},org:me.id});d.remove();badOpen(id)}}
function badOpen(id){MATCH=id;render()}

/* ---------- tablette de match ---------- */
let MATCH=null;
function mId(){return 'mt:'+PX.cls+':'+MATCH}
function mUpd(f){upd(mId(),{},f);render()}
function matchHtml(){const J=PX.J,S=PX.S,m=get(mId());if(!m){MATCH=null;return ''}const R=badCalc(J,m),nA=eqNom(S,m.a.eq),nB=eqNom(S,m.b.eq),side={a:nA,b:nB};
 const tA=(S.eq||[]).find(x=>x.id===m.a.eq)||{el:[]},tB=(S.eq||[]).find(x=>x.id===m.b.eq)||{el:[]},TS={a:tA,b:tB};
 let h=`<div class="match"><div class="row"><button class="b" onclick="MATCH=null;render()">← Retour</button><h2 class="h2" style="flex:1;margin:0">${esc(nA)} <span class="mut">contre</span> ${esc(nB)}</h2>${PX.teach?`<button class="b s" onclick="badDel()">🗑 Supprimer</button>`:''}</div>`;
 const ph=m.fin?'fin':m.ph||'prep';
 if(ph==='prep'){h+=`<p class="mut">Pour chaque binôme : qui joue, qui coache ?</p>${['a','b'].map(s=>`<div class="card"><b>${esc(side[s])}</b><div class="row wrapf"><span class="lab">Joueur</span>${(TS[s].el||[]).map(k=>`<button class="b s${m[s].j===k?' p':''}" onclick="mUpd(m=>{m.${s}.j='${k}';const o=(${JSON.stringify(TS[s].el||[]).replace(/"/g,"'")}).filter(x=>x!=='${k}');if(o.length===1)m.${s}.c=o[0]})">${esc(pfirst(PX.c,k))}</button>`).join('')}</div>
  <div class="row wrapf"><span class="lab">Coach</span>${(TS[s].el||[]).map(k=>`<button class="b s${m[s].c===k?' p':''}" onclick="mUpd(m=>{m.${s}.c='${k}'})">${esc(pfirst(PX.c,k))}</button>`).join('')}</div></div>`).join('')}
  <div class="row end"><button class="b p" ${m.a.j&&m.b.j?'':'disabled'} onclick="mUpd(m=>{m.ph='choixa'})">Choix des stratégies (${J.tChoix} min) ▶</button></div>`}
 else if(ph==='choixa'||ph==='choixb'||ph==='tma'||ph==='tmb'||ph==='entrea'||ph==='entreb'){const s=ph.slice(-1),o=s==='a'?'b':'a',x=m[s],ix=ixOf(PX.act,PX.cls,x.j),L=(ix.strat||[]).filter(st=>st&&(st.z||[]).length),cur=badStratAt(m,s,(m.pts||[]).length);
  const start=ph.indexOf('choix')===0,tm=ph.indexOf('tm')===0;
  h+=`<div class="secret"><p class="big">🤫 <b>${esc(side[o])}</b> ne regarde pas l'écran.</p><h3 class="h3">Coach de ${esc(side[s])}${x.c?' ('+esc(pfirst(PX.c,x.c))+')':''} : ${start?'choisis la stratégie de':'tu peux changer la stratégie de'} ${esc(pfirst(PX.c,x.j))}</h3>
  <div class="row wrapf">${start?tmHtml('badc'+s,'Choix du coach',J.tChoix*60):tm?tmHtml('badtm','Temps mort',J.tTM):tmHtml('bade','Entre les deux sets',J.tEntre*60)}</div>
  <div class="strats">${L.map((st,i)=>`<button class="card st pick${cur&&sameSet(cur.z,st.z)?' on':''}" onclick="badPick('${s}',${JSON.stringify(st.z)})"><b>${esc(st.n||'Stratégie '+(i+1))}</b>${courtSvg(J,{sel:st.z})}<small>${zonesTxt(st.z)}</small></button>`).join('')||'<p class="warn">Pas de panel pour ce joueur : choisis les zones ci-dessous.</p>'}</div>
  <details${L.length?'':' open'}><summary>Autre choix de zones</summary><div class="cw" id="zfree">${courtSvg(J,{sel:PX.zf||[],click:1})}</div><button class="b s" onclick="badPick('${s}',PX.zf||[])">Choisir ces zones</button></details>
  ${!start&&cur?`<p>Stratégie actuelle gardée si tu ne changes rien. <button class="b s" onclick="badNext('${s}')">Garder et continuer ▶</button></p>`:''}</div>`}
 else if(ph==='jeu'){const set=R.set+1,sc=R.cur;
  h+=`<div class="sb"><div class="sd"><b>${esc(nA)}</b><small>${esc(pfirst(PX.c,m.a.j))}</small><span>${sc[0]}</span></div><div class="sm2">Set ${set}/${J.sets}<br><small>${R.sets.filter((x,i)=>i<R.set).map(x=>x.join('-')).join(' · ')}</small></div><div class="sd"><b>${esc(nB)}</b><small>${esc(pfirst(PX.c,m.b.j))}</small><span>${sc[1]}</span></div></div>
  <div class="row pts"><button class="pt a" onclick="badPoint('a')">Point ${esc(nA)}</button><button class="pt b" onclick="badPoint('b')">Point ${esc(nB)}</button></div>
  <div class="row wrapf"><button class="b" onclick="badUndo()" ${(m.pts||[]).length?'':'disabled'}>↶ Annuler le dernier point</button>${['a','b'].map(s=>`<button class="b" ${(m.tm[s]||[]).filter(x=>x===R.set).length>=(+J.tmN||1)?'disabled':''} onclick="mUpd(m=>{m.tm.${s}=(m.tm.${s}||[]).concat(${R.set});m.ph='tm${s}'})">⏸ Temps mort ${esc(side[s])}</button>`).join('')}</div>
  <p class="mut sm">Point : touche le binôme qui marque, puis indique comment (faute / touche de l'adversaire, ou point direct et la zone). Les stratégies restent secrètes jusqu'à la fin.</p>`}
 else if(ph==='deva'||ph==='devb'){const s=ph.slice(-1),o=s==='a'?'b':'a';
  h+=`<div class="secret"><h3 class="h3">Coach de ${esc(side[s])} : devine la stratégie de ${esc(side[o])}</h3><p class="mut">Touche les zones que l'adversaire visait. Stratégie découverte = +${J.pDevine} points.</p><div class="cw" id="zfree">${courtSvg(J,{sel:PX.zf||[],click:1})}</div>
  <div class="row end"><button class="b" onclick="badGuess('${s}',null)">Je ne sais pas</button><button class="b p" onclick="badGuess('${s}',PX.zf||[])">✓ Valider</button></div></div>`}
 else{/* fin : tout est révélé */
  h+=`<div class="sb fin"><div class="sd"><b>${esc(nA)}</b><span>${R.a}</span><small>${R.setsA} set(s)</small></div><div class="sm2">${R.win==='a'?'🏆 '+esc(nA):R.win==='b'?'🏆 '+esc(nB):'Match nul'}<br><small>${R.sets.map(x=>x.join('-')).join(' · ')}</small></div><div class="sd"><b>${esc(nB)}</b><span>${R.b}</span><small>${R.setsB} set(s)</small></div></div>
  <div class="g2">${['a','b'].map(s=>{const L=(m.strat[s]||[]),dir=(m.pts||[]).filter((p,i)=>p.w===s&&p.k==='d'&&((badStratAt(m,s,i)||{}).z||[]).includes(+p.z)).length,oth=(m.pts||[]).filter(p=>p.w===s).length-dir;
   return `<div class="card"><b>${esc(side[s])}</b><p>Stratégie${L.length>1?'s':''} : ${L.map(x=>zonesTxt(x.z)).join(' → ')||'—'}</p><p>${dir} point(s) direct(s) dans la stratégie × ${J.pDirect} · ${oth} autre(s) point(s) × ${J.pFaute}${R.dev[s]?` · stratégie adverse devinée +${J.pDevine}`:''}</p><p>Deviné : ${m.guess&&m.guess[s]?zonesTxt(m.guess[s]):'—'}</p></div>`}).join('')}</div>
  ${m.fin?'':`<div class="row end"><button class="b p" onclick="mUpd(m=>{m.fin=true})">✓ Enregistrer le résultat</button></div>`}`}
 return h+'</div>'}
document.addEventListener('click',e=>{const g=e.target.closest('#zfree [data-z]');if(!g)return;const z=+g.dataset.z;PX.zf=(PX.zf||[]).includes(z)?PX.zf.filter(x=>x!==z):(PX.zf||[]).concat(z);g.closest('#zfree').innerHTML=courtSvg(PX.J,{sel:PX.zf,click:1})});
function badPick(s,z){if(!z||!z.length){toast('Choisis au moins une zone');return}PX.zf=[];mUpd(m=>{const L=m.strat[s]=m.strat[s]||[],i=(m.pts||[]).length,last=L[L.length-1];if(!last||!sameSet(last.z,z)){if(last&&last.i===i)L.pop();L.push({i,z})}});badNext(s)}
function badNext(s){const m=get(mId());let ph=m.ph;
 if(ph==='choixa')ph='choixb';else if(ph==='choixb')ph='jeu';else if(ph==='tma'||ph==='tmb')ph='jeu';else if(ph==='entrea')ph='entreb';else if(ph==='entreb')ph='jeu';
 mUpd(x=>{x.ph=ph})}
function badPoint(w){const J=PX.J,o=w==='a'?'b':'a',S=PX.S,nW=eqNom(S,get(mId())[w].eq);
 const d=modal(`<h3>Point pour ${esc(nW)} : comment ?</h3><div class="row wrapf"><button class="b p big" id="pf">Faute / touche de l'adversaire</button><button class="b p big" id="pd">Point direct (volant au sol sans être touché)</button></div><div id="pz" style="display:none"><p class="lab">Zone où le volant est tombé (terrain de l'adversaire)</p><div class="cw" id="pzc">${courtSvg(J,{click:1})}</div></div><div class="row end"><button class="b" data-x>Annuler</button></div>`,{wide:1});
 d.querySelector('#pf').onclick=()=>{d.remove();badAdd({w,k:'f'})};d.querySelector('#pd').onclick=()=>{d.querySelector('#pz').style.display=''};
 d.querySelector('#pzc').addEventListener('click',e=>{const g=e.target.closest('[data-z]');if(!g)return;d.remove();badAdd({w,k:'d',z:+g.dataset.z})})}
function badAdd(p){const J=PX.J;let next=null;const m0=get(mId());if(!m0||m0.fin||badCalc(J,m0).over)return;upd(mId(),{},m=>{p.t=Date.now();m.pts=(m.pts||[]).concat(p);const R=badCalc(J,m);if(R.over)m.ph='deva';else if(R.set>0&&R.cur[0]===0&&R.cur[1]===0){m.ph='entrea';next=R.set}});
 if(next!=null)toast('Fin du set '+next+' : '+PX.J.tEntre+' min, chaque coach peut changer la stratégie');render()}
function badUndo(){mUpd(m=>{m.pts=(m.pts||[]).slice(0,-1);const n=m.pts.length;['a','b'].forEach(s=>{m.strat[s]=(m.strat[s]||[]).filter((x,i)=>i===0||x.i<=n)})})}
function badGuess(s,z){PX.zf=[];mUpd(m=>{m.guess=m.guess||{};m.guess[s]=z&&z.length?z:null;m.ph=s==='a'?'devb':'fin'})}
function badDel(){if(!confirm('Supprimer ce match ?'))return;del(mId());MATCH=null;render()}
/* enseignant : matchs et classement dans l'onglet Classe */
function badClassHtml(P,S,c){PX=Object.assign(PX||{},{act:'bad',cls:c.id,c,S,P,J:P.jeu});const M=badMatches(c.id);
 return `<h3 class="h3">Matchs (${M.length})</h3>${M.length?`<div class="mlist">${M.map(m=>{const R=badCalc(P.jeu,m);return `<button class="mrow" onclick="go('match',{mt:'${m.id}'})"><b>${esc(eqNom(S,m.a.eq))}</b> <span>contre</span> <b>${esc(eqNom(S,m.b.eq))}</b><small>${m.fin?'Terminé · '+R.a+' – '+R.b+' pts':m.ph&&m.ph!=='prep'?'En cours':'Prévu'}${m.org?' · organisé par '+esc(eqNom(S,m.org)):''}</small></button>`}).join('')}</div>`:'<p class="mut">Les élèves organisent leurs matchs sur les tablettes.</p>'}`+badRankHtml(P.jeu,S,c.id)}

/* ================== CROSS TRAINING ================== */
const CT_SUB=[['seance','1 · Feuille de séance'],['prod','2 · Production'],['moi','3 · Ma fiche']];
function ctHtml(){const J=PX.J,F=F0(),s=curSub(CT_SUB),mem=memNames();let h=subTabs(CT_SUB);const ed=!F.lock||PX.teach;
 if(s==='seance'){h+=`<div class="row wrapf">${tmHtml('ctc','Concertation',J.concert*60)}</div><p class="mut">Feuille de séance collective du binôme : forme de travail, objectif de chacun (FC cible), échauffement, exercices et muscles travaillés, tours, temps de travail et de repos, réchappe, étirements. Séance de ${J.seanceMin} à ${J.seanceMax} minutes.</p>
  <div class="card"><b>Forme de travail</b><div class="row wrapf">${Object.keys(FORMES).map(f=>`<button class="b s${F.forme===f?' p':''}" onclick="ctSet(F=>F.forme='${f}')">${f}</button>`).join('')}</div>${F.forme?`<p class="mut sm">${esc(FORMES[F.forme])}</p>`:''}
  <b>Répartition du travail</b><div class="row wrapf">${[['sim','Les 2 en même temps'],['alt','En alternance (repos pendant le travail du partenaire)']].map(([k,l])=>`<button class="b s${F.rep===k?' p':''}" onclick="ctSet(F=>F.rep='${k}')">${l}</button>`).join('')}</div>
  <div class="g3"><label>Durée de pratique (min)<input type="number" inputmode="numeric" value="${esc(F.duree||'')}" onchange="ctSet(F=>F.duree=+this.value||null,1)"></label><label>Tours / rounds visés<input value="${esc(F.tours||'')}" onchange="ctSet(F=>F.tours=this.value,1)"></label><label>Rotations<input value="${esc(F.rot||'')}" onchange="ctSet(F=>F.rot=this.value,1)"></label><label>Temps de travail<input value="${esc(F.trav||'')}" onchange="ctSet(F=>F.trav=this.value,1)"></label><label>Temps de repos<input value="${esc(F.repos||'')}" onchange="ctSet(F=>F.repos=this.value,1)"></label></div></div>
  <div class="card"><b>Objectif personnel</b>${mem.map(x=>`<div class="g2"><label>${esc(x.n)} : objectif<input value="${esc((F.obj||{})[x.k]||'')}" placeholder="ex. travailler l'endurance, FC autour de 160" onchange="ctSet(F=>{F.obj=F.obj||{};F.obj['${x.k}']=this.value},1)"></label><label>FC cible (bpm)<input type="number" inputmode="numeric" value="${esc((F.fcc||{})[x.k]||'')}" onchange="ctSet(F=>{F.fcc=F.fcc||{};F.fcc['${x.k}']=this.value},1)"></label></div>`).join('')}</div>
  <div class="card"><label>Échauffement<textarea rows="3" onchange="ctSet(F=>F.ech=this.value,1)">${esc(F.ech||'')}</textarea></label></div>
  <div class="card"><b>Exercices</b><datalist id="exos">${EXOS.map(e=>`<option value="${esc(e[0])}">`).join('')}</datalist>
  ${(F.ex||[]).map((e,i)=>`<div class="exr"><input list="exos" placeholder="exercice" value="${esc(e.n)}" onchange="ctEx(${i},this.value)"><input placeholder="muscles travaillés" value="${esc(e.m||'')}" onchange="ctSet(F=>F.ex[${i}].m=this.value,1)"><input placeholder="répétitions / temps" value="${esc(e.q||'')}" onchange="ctSet(F=>F.ex[${i}].q=this.value,1)"><select onchange="ctSet(F=>F.ex[${i}].p=this.value,1)"><option value="">les deux</option>${mem.map(x=>`<option value="${x.k}"${e.p===x.k?' selected':''}>${esc(x.n)}</option>`).join('')}</select><button class="b s" onclick="ctSet(F=>F.ex.splice(${i},1))">🗑</button></div>`).join('')}
  <button class="b s" onclick="ctSet(F=>{F.ex=F.ex||[];F.ex.push({n:'',m:'',q:'',p:''})})">➕ Exercice</button><p class="mut sm">Écris les muscles travaillés par chaque exercice (pas de proposition automatique : c'est évalué).</p></div>
  <div class="card"><label>Réchappe prévue (si l'objectif devient trop difficile ou trop facile)<textarea rows="2" onchange="ctSet(F=>F.rech=this.value,1)">${esc(F.rech||'')}</textarea></label><label>Étirements / retour au calme<textarea rows="2" onchange="ctSet(F=>F.etir=this.value,1)">${esc(F.etir||'')}</textarea></label></div>`}
 if(s==='prod'){const f=F.forme||'AMRAP',min=+F.duree||(f==='EMOM'?J.emom:f==='AMRAP'?J.amrap:J.cap),ex=(F.ex||[]).filter(e=>e.n);
  const t=TM.ctp||(TM.ctp={dur:min*60,up:f!=='AMRAP',run:false,acc:0});if(f==='EMOM'){t.minute=1}if(!t.run&&t.left==null&&!t.acc){t.dur=min*60;t.up=f!=='AMRAP'}
  const el=tmLeft(t),mi=Math.floor(el/60);
  h+=`<div class="card big"><b>${esc(f)}</b> · ${min} min${f==='FOR TIME'?' (temps limite)':''}${F.tours?' · objectif : '+esc(F.tours):''}</div>${tmHtml('ctp',f==='EMOM'?'Minute en cours':f==='AMRAP'?'Temps restant':'Chrono',min*60,f!=='AMRAP')}
  ${f==='EMOM'&&ex.length?`<div class="card soft big">Minute ${mi+1} : <b>${esc(ex[mi%ex.length].n)}</b> ${esc(ex[mi%ex.length].q||'')}</div>`:''}
  <div class="g2">${mem.map(x=>{const L=(F.log||[]).filter(l=>l.k===x.k);return `<div class="card"><b>${esc(x.n)}</b> <span class="mut">FC cible ${esc((F.fcc||{})[x.k]||'—')}</span><div class="row wrapf"><button class="b p" onclick="ctLog('${x.k}',{tour:1})">+1 tour</button><button class="b" onclick="ctFc('${x.k}')">❤️ FC</button></div>
   <p>Tours : <b>${L.filter(l=>l.tour).length}</b> · FC : ${L.filter(l=>l.fc).map(l=>`<b>${l.fc}</b> <small class="mut">(${tmFmt(l.at||0)})</small>`).join(' · ')||'—'}</p></div>`}).join('')}</div>
  <div class="row wrapf"><button class="b" onclick="ctRech()">⚠ Réchappe (régulation)</button><button class="b" onclick="ctSet(F=>{F.log=(F.log||[]).slice(0,-1)})" ${(F.log||[]).length?'':'disabled'}>↶ Annuler la dernière saisie</button></div>
  ${(F.log||[]).filter(l=>l.rech).map(l=>`<div class="card warn sm">⚠ ${tmFmt(l.at||0)} · ${esc(l.t||'réchappe')}</div>`).join('')}`}
 if(s==='moi'){const me=PX.cm&&mem.some(x=>x.k===PX.cm)?PX.cm:'';h+=`<p class="mut">Feuille individuelle : choisis ton prénom.</p><div class="chips">${mem.map(x=>`<button class="chip${x.k===me?' on':''}" onclick="PX.cm='${x.k}';render()">${esc(x.n)}</button>`).join('')}</div>`;
  if(me){const I=ixOf(PX.act,PX.cls,me),L=(F.log||[]).filter(l=>l.k===me&&l.fc);
   h+=`<div class="card"><div class="row wrapf"><span class="lab">FC de repos</span><button class="b" onclick="ctIx('${me}','fcr','FC de repos')">${I.fcr||'—'} bpm</button><span class="lab">FC cible</span><b>${esc((F.fcc||{})[me]||'—')}</b></div>
   <p>FC relevées pendant la séance : ${L.map(l=>'<b>'+l.fc+'</b>').join(' · ')||'—'} ${(I.fc||[]).map(v=>'<b>'+v+'</b>').join(' · ')} <button class="b s" onclick="ctIxFc('${me}')">➕ FC</button></p>
   ${[['mus','Ressenti musculaire'],['resp','Ressenti respiratoire'],['fat','Fatigue générale']].map(([k,l])=>`<div class="row wrapf"><span class="lab" style="min-width:190px">${l}</span>${Array.from({length:10},(_,i)=>`<button class="rp${+I[k]===i+1?' on':''}" onclick="ctIxSet('${me}','${k}',${i+1})">${i+1}</button>`).join('')}</div>`).join('')}
   <label>Sensations<textarea rows="3" onchange="ctIxSet('${me}','sens',this.value,1)">${esc(I.sens||'')}</textarea></label><label>Mes exercices (s'ils sont différents de ceux de mon partenaire)<textarea rows="2" onchange="ctIxSet('${me}','exd',this.value,1)">${esc(I.exd||'')}</textarea></label>
   ${repInline(me)}<div class="row wrapf"><span class="lab">Mon objectif est atteint</span>${[['oui','Oui'],['part','En partie'],['non','Non']].map(([k,l])=>`<button class="b s${I.atteint===k?' p':''}" onclick="ctIxSet('${me}','atteint','${k}')">${l}</button>`).join('')}</div></div>`}}
 return h}
function ctSet(f,keep){tmUpd(F=>f(F),keep)}
function ctEx(i,v){const e=EXOS.find(x=>x[0].toLowerCase()===String(v).trim().toLowerCase());ctSet(F=>{F.ex[i].n=v})}
function ctLog(k,o){const t=TM.ctp;ctSet(F=>{F.log=(F.log||[]).concat(Object.assign({k,at:t?Math.round(tmLeft(t)):0,ts:Date.now()},o))})}
async function ctFc(k){const v=await numPad('Fréquence cardiaque (bpm)');if(v)ctLog(k,{fc:v})}
function ctRech(){const d=modal(`<h3>⚠ Réchappe</h3><p class="mut">Qu'est-ce que vous changez pour vous rapprocher de l'objectif ?</p><textarea id="rt" rows="3"></textarea><div class="row end"><button class="b" data-x>Annuler</button><button class="b p" id="ok">✓ Noter</button></div>`);d.querySelector('#ok').onclick=()=>{const t=d.querySelector('#rt').value.trim();d.remove();ctLog('',{rech:1,t})}}
function ctIxSet(k,f,v,keep){upd(ixId(PX.act,PX.cls,k),{},o=>{o[f]=v});if(!keep)render()}
async function ctIx(k,f,t){const v=await numPad(t);if(v)ctIxSet(k,f,v)}
async function ctIxFc(k){const v=await numPad('Fréquence cardiaque (bpm)');if(v)upd(ixId(PX.act,PX.cls,k),{},o=>{o.fc=(o.fc||[]).concat(v)});render()}

/* choix de la répartition des points (fil de séquence) au moment de remplir la feuille */
function repInline(k){const P=PX.P,ix=ixOf(PX.act,PX.cls,k),ev=evOf(PX.act,PX.cls,k),X=P.fil.retenus.map(id=>(aflFil(P,id)||{}).code||id);
 return `<div class="repi"><span class="lab">🎯 Répartition de ${esc(pfirst(PX.c,k))}</span>${P.fil.reps.map(r=>{const n=repPts(r);return `<button class="b s${ix.rep===r?' p':''}" onclick="repSet('${k}','${r}')">${X.map((x,j)=>esc(x)+' '+n[j]).join(' / ')}</button>`}).join('')}${ix.rep?'':'<span class="warn sm" style="padding:2px 8px;border-radius:8px">à choisir</span>'}${ev.rep&&ev.rep!==ix.rep?`<span class="mut sm">enseignant : ${esc(ev.rep)}</span>`:''}</div>`}
function repSet(k,r){upd(ixId(PX.act,PX.cls,k),{},o=>{o.rep=r;o.repAt=Date.now()});toast('Répartition enregistrée');render()}

/* ================== BASKET-BALL · CAP (18/12/2026, demande de l'enseignant : « un compteur de points en fonction de la règle ») ==================
   Protocole : équipes de 3, match de 8 min, 1 TM de 30" par équipe, malus choisi pour l'équipe adverse (2 min), score parlant :
   cercle sur le dernier tir 10 · panier dans l'arc 20 · panier dans la zone de charge 30 · tout le monde marque +5 · rebond offensif 1 · rebond défensif 3.
   Match « mb:<classe>:<id> » = {id, t, a:{eq, el:[joueurs du match]}, b:{…}, arb:[élèves], ph:'prep'|'malus'|'jeu'|'tm'|'fin', fin,
     mal:{a:[{m, at, n}], b:[…]} (malus choisis PAR l'équipe, imposés à l'autre ; n = n° d'action au moment du choix),
     acts:[{w, k:'z'|'r'|'c'|'ro'|'rd', el, t}], clk:{run, end, left} (ms), tmu:{a, b} (temps morts pris), tmo:{s, end}} */
const BKS={v:null};/* action touchée, en attente du joueur (gardée entre deux dessins) */
const BK_SUB=[['roles','1 · Nos rôles'],['matchs','2 · Matchs'],['class','3 · Classement']];
const BK_ROLES=[['gen','Échauffement général'],['spe','Échauffement spécifique avec ballon'],['eti','Étirements']];
function BKK(J){return [['z','Panier zone de charge',+J.pZone],['r','Panier dans l\'arc',+J.pArc],['c','Cercle (dernier tir)',+J.pCercle],['ro','Rebond offensif',+J.pRO],['rd','Rebond défensif',+J.pRD]]}
const bkPanier=k=>k==='z'||k==='r';
function bkMalusL(P){const L=(P&&P.malus||BK_MALUS).filter(x=>String(x||'').trim());return L.length?L:BK_MALUS}
function bkMatches(cls){return items('mb:'+cls+':').sort((a,b)=>(a.t||0)-(b.t||0))}
function bkClkLeft(J,m){const c=m.clk||{},D=(+J.duree||8)*60000;return c.run?c.end-Date.now():(c.left!=null?c.left:D)}
function bkCalc(J,m,S){const R={a:0,b:0,bonus:{a:0,b:0},pan:{a:0,b:0},reb:{a:0,b:0},el:{},over:!!m.fin,win:null};const V={};BKK(J).forEach(x=>V[x[0]]=x[2]);
 const mem=s=>((m[s]||{}).el&&(m[s].el||[]).length?m[s].el:(((S&&S.eq)||[]).find(t=>t.id===(m[s]||{}).eq)||{}).el||[]),seen={a:{},b:{},ok:{a:0,b:0}};
 (m.acts||[]).forEach(p=>{const s=p.w;if(s!=='a'&&s!=='b')return;const v=V[p.k]||0;R[s]+=v;if(bkPanier(p.k))R.pan[s]++;if(p.k==='ro'||p.k==='rd')R.reb[s]++;
  if(p.el){const e=R.el[p.el]=R.el[p.el]||{pts:0,z:0,r:0,c:0,ro:0,rd:0};e.pts+=v;e[p.k]++}
  if(bkPanier(p.k)&&p.el&&+J.tous){const M=mem(s);if(!M.length)return;seen[s][p.el]=1;if(M.every(k=>seen[s][k])&&(+J.tous===2||!seen.ok[s])){seen.ok[s]++;R.bonus[s]+=+J.pTous||0;R[s]+=+J.pTous||0;if(+J.tous===2)seen[s]={}}}});
 if(R.over){R.win=R.a>R.b?'a':R.b>R.a?'b':'=';if(R.win==='='&&!+J.nul)R.win=R.pan.a!==R.pan.b?(R.pan.a>R.pan.b?'a':'b'):R.reb.a!==R.reb.b?(R.reb.a>R.reb.b?'a':'b'):'='}
 return R}
function bkStatsEl(J,cls,S,k){const st={j:0,v:0,n:0,pts:0,perso:0,pan:0,c:0,reb:0,arb:0,chg:0,mal:0};
 bkMatches(cls).forEach(m=>{if((m.arb||[]).includes(k))st.arb++;['a','b'].forEach(s=>{const x=m[s]||{},t=((S.eq||[]).find(q=>q.id===x.eq)||{}),inM=(x.el&&x.el.length?x.el:t.el||[]).includes(k);if(!inM)return;const R=bkCalc(J,m,S);
  const e=R.el[k];if(e){st.perso+=e.pts;st.pan+=e.z+e.r;st.c+=e.c;st.reb+=e.ro+e.rd}const ML=(m.mal||{})[s]||[];if(ML.length){st.mal++;st.chg+=ML.filter(x=>x.tm).length}
  if(R.over){st.j++;st.pts+=R[s];if(R.win===s)st.v++;else if(R.win==='=')st.n++}})});return st}
function bkRanking(J,S,cls){const X={};(S.eq||[]).forEach(t=>X[t.id]={t,j:0,v:0,n:0,pts:0,ct:0});
 bkMatches(cls).forEach(m=>{const R=bkCalc(J,m,S);if(!R.over)return;['a','b'].forEach(s=>{const x=X[(m[s]||{}).eq];if(!x)return;x.j++;if(R.win===s)x.v++;else if(R.win==='=')x.n++;x.pts+=R[s];x.ct+=R[s==='a'?'b':'a']})});
 return Object.values(X).sort((a,b)=>b.v-a.v||b.n-a.n||b.pts-a.pts||a.ct-b.ct)}
function bkMalHist(m,s){const L=(m.mal||{})[s]||[];return L.filter((x,i)=>x.tm||!L.slice(i+1).some(y=>!y.tm))}
function bkMalNow(m,s){const L=(m.mal||{})[s]||[];return L.length?L[L.length-1].m:null}

function bkHtml(){const J=PX.J,s=curSub(BK_SUB);let h=subTabs(BK_SUB);
 if(s==='roles'){const F=F0(),R=F.roles||{},mem=memNames();
  h+=`<p class="mut">3 rôles à répartir dans l'équipe. Touche ton rôle : vous préparez toute l'équipe.</p><div class="bkrl">${mem.map(x=>`<div class="card"><b>${esc(x.n)}</b><div class="sgm">${BK_ROLES.map(([id,l])=>`<button class="${R[x.k]===id?'on':''}" onclick="bkRole('${x.k}','${id}')">${esc(l)}</button>`).join('')}</div></div>`).join('')}</div>
  ${BK_ROLES.filter(([id])=>!mem.some(x=>R[x.k]===id)).length&&Object.keys(R).length?`<p class="warn">Rôle sans élève : ${BK_ROLES.filter(([id])=>!mem.some(x=>R[x.k]===id)).map(x=>esc(x[1])).join(', ')}</p>`:''}`}
 if(s==='matchs'){const M=bkMatches(PX.cls),mine=M.filter(m=>(m.a||{}).eq===PX.t.id||(m.b||{}).eq===PX.t.id),others=M.filter(m=>!mine.includes(m));
  h+=`<div class="row wrapf"><button class="b p" onclick="bkNew()">➕ Nouveau match</button></div><p class="mut">La tablette qui compte les points d'un match peut être celle de n'importe quelle équipe : touche le match pour l'ouvrir.</p>
  <h3 class="h3">Nos matchs</h3>${bkList(mine)}${others.length?`<h3 class="h3">Les autres matchs</h3>${bkList(others)}`:''}`}
 if(s==='class')h+=bkRankHtml(J,PX.S,PX.cls);
 return h}
function bkRole(k,id){tmUpd(F=>{F.roles=F.roles||{};F.roles[k]=F.roles[k]===id?'':id;F.rolesAt=Date.now()})}
function bkList(M){const J=PX.J,S=PX.S;if(!M.length)return '<p class="mut">Aucun match.</p>';
 return `<div class="mlist">${M.map(m=>{const R=bkCalc(J,m,S);return `<button class="mrow" onclick="bkOpen('${m.id}')"><b>${esc(eqNom(S,(m.a||{}).eq))}</b> <span>contre</span> <b>${esc(eqNom(S,(m.b||{}).eq))}</b><small>${m.fin?'Terminé · '+R.a+' – '+R.b:m.ph&&m.ph!=='prep'?'En cours · '+R.a+' – '+R.b+' · '+tmFmt(bkClkLeft(J,m)/1000):'Prévu'}${(m.arb||[]).length?' · arbitres : '+m.arb.map(k=>esc(pfirst(PX.c,k))).join(', '):''}</small></button>`}).join('')}</div>`}
function bkRankHtml(J,S,cls){const R=bkRanking(J,S,cls);
 return `<h3 class="h3">Classement</h3><div class="tblw"><table class="tbl"><thead><tr><th>#</th><th>Équipe</th><th>Joués</th><th>Victoires</th><th>Nuls</th><th>Points marqués</th><th>Points encaissés</th></tr></thead><tbody>${R.map((x,i)=>`<tr${PX&&PX.t&&x.t.id===PX.t.id?' class="me"':''}><td>${i+1}</td><td>${esc(x.t.nom)}</td><td>${x.j}</td><td><b>${x.v}</b></td><td>${x.n}</td><td>${x.pts}</td><td>${x.ct}</td></tr>`).join('')}</tbody></table></div>`}
function bkNew(){const S=PX.S,me=PX.t,opp=(S.eq||[]).filter(t=>t.id!==me.id&&(t.el||[]).length);
 if(!opp.length){toast('Pas d\'autre équipe');return}
 const d=modal(`<h3>Nouveau match</h3><p class="lab">Adversaire</p><div class="chips">${opp.map(t=>`<button class="chip" data-o="${t.id}">${esc(t.nom)}</button>`).join('')}</div><p class="lab">Arbitres (2 si possible, d'une équipe qui ne joue pas)</p><div class="chips" id="arbs"></div><div class="row end"><button class="b" data-x>Annuler</button><button class="b p" id="mok" disabled>✓ Créer le match</button></div>`,{wide:1});
 let o=null,A=[];const arbs=()=>{const no=[me.id,o];d.querySelector('#arbs').innerHTML=(S.eq||[]).filter(t=>!no.includes(t.id)).flatMap(t=>t.el||[]).map(k=>`<button class="chip${A.includes(k)?' on':''}" data-a="${k}">${esc(pfirst(PX.c,k))}</button>`).join('')||'<span class="mut">—</span>'};arbs();
 d.addEventListener('click',e=>{const b=e.target.closest('[data-o],[data-a]');if(!b)return;if(b.dataset.o){o=b.dataset.o;A=[];d.querySelectorAll('[data-o]').forEach(x=>x.classList.toggle('on',x===b))}else{const k=b.dataset.a;A=A.includes(k)?A.filter(x=>x!==k):A.concat(k).slice(-2)}arbs();d.querySelector('#mok').disabled=!o});
 d.querySelector('#mok').onclick=()=>{const id='m'+uid(),ta=me,tb=(S.eq||[]).find(t=>t.id===o)||{},ab=k=>(evOf(PX.act,PX.cls,k)||{}).st!=='abs';
  put('mb:'+PX.cls+':'+id,{id,t:Date.now(),a:{eq:me.id,el:(ta.el||[]).filter(ab)},b:{eq:o,el:(tb.el||[]).filter(ab)},arb:A,ph:'prep',acts:[],mal:{a:[],b:[]},tmu:{a:0,b:0},org:me.id});d.remove();bkOpen(id)}}
function bkOpen(id){MATCH=id;BKS.v=null;render()}
function matchAny(){return PX&&PX.act==='bk'?bkMatchHtml():matchHtml()}
function bkId(){return 'mb:'+PX.cls+':'+MATCH}
function bkUpd(f,keep){const m0=get(bkId());if(!m0)return;upd(bkId(),{},m=>{f(m);m.pu=Date.now()});if(!keep)render()}
/* horloge du match (partagée : rangée dans le match, lue par toutes les tablettes) */
function bkClk(run){const J=PX.J;bkUpd(m=>{const L=Math.max(0,bkClkLeft(J,m));m.clk=run?{run:true,end:Date.now()+L}:{run:false,left:L}})}
function bkClkHtml(J,m){const L=bkClkLeft(J,m);return `<div class="bkclk${(m.clk||{}).run?' run':''}${L<=60000?' last':''}" data-bkclk="${esc(m.id)}" data-end="${(m.clk||{}).run?m.clk.end:''}" data-left="${(m.clk||{}).run?'':L}">${tmFmt(L/1000)}</div>`}
setInterval(()=>{document.querySelectorAll('[data-bkclk]').forEach(el=>{const e=+el.dataset.end,L=e?e-Date.now():+el.dataset.left;el.textContent=tmFmt(Math.max(0,L)/1000);el.classList.toggle('last',L<=60000);
 if(e&&L<=0&&!el.dataset.done&&typeof PX!=='undefined'&&PX&&MATCH&&el.dataset.bkclk===MATCH&&PX.act==='bk'){el.dataset.done=1;beep(3);bkUpd(m=>{if(m.ph==='jeu'){m.clk={run:false,left:0};m.ph='fin'}})}});
 document.querySelectorAll('[data-bktm]').forEach(el=>{const L=+el.dataset.bktm-Date.now();el.textContent=tmFmt(Math.max(0,L)/1000);if(L<=0&&!el.dataset.done){el.dataset.done=1;beep(2)}})},250);

function bkMatchHtml(){const J=PX.J,S=PX.S,m=get(bkId());if(!m){MATCH=null;return ''}const R=bkCalc(J,m,S),nA=eqNom(S,m.a.eq),nB=eqNom(S,m.b.eq),side={a:nA,b:nB},ot=s=>s==='a'?'b':'a',ML=bkMalusL(PX.P);
 const memb=s=>((m[s]||{}).el||[]);
 let h=`<div class="match bkm"><div class="row"><button class="b" onclick="MATCH=null;render()">← Retour</button><h2 class="h2" style="flex:1;margin:0">${esc(nA)} <span class="mut">contre</span> ${esc(nB)}</h2>${PX.teach?`<button class="b s" onclick="bkDel()">🗑 Supprimer</button>`:''}</div>`;
 const ph=m.fin?'fin':m.ph||'prep';
 if(ph==='prep'){h+=`<p class="mut">Joueurs du match (touche un nom pour le retirer ou le remettre).</p><div class="g2">${['a','b'].map(s=>{const t=(S.eq||[]).find(x=>x.id===m[s].eq)||{el:[]};return `<div class="card"><b>${esc(side[s])}</b><div class="chips">${(t.el||[]).map(k=>`<button class="chip${memb(s).includes(k)?' on':''}" onclick="bkPl('${s}','${k}')">${esc(pfirst(PX.c,k))}</button>`).join('')}</div></div>`}).join('')}</div>
  <div class="row end"><button class="b p" ${memb('a').length&&memb('b').length?'':'disabled'} onclick="bkUpd(m=>{m.ph='malus'})">Choix des malus (${J.tMalus} min) ▶</button></div>`}
 else if(ph==='malus'){h+=`<div class="row wrapf">${tmHtml('bkmal'+m.id,'Choix des malus',(+J.tMalus||2)*60)}</div><div class="g2">${['a','b'].map(s=>`<div class="card"><h3 class="h3">${esc(side[s])} choisit le malus de ${esc(side[ot(s)])}</h3><div class="bkml">${ML.map((t,i)=>`<button class="${bkMalNow(m,s)===i?'on':''}" onclick="bkMal('${s}',${i})">${esc(t)}</button>`).join('')}</div></div>`).join('')}</div>
  <div class="row end"><button class="b p" ${bkMalNow(m,'a')!=null&&bkMalNow(m,'b')!=null?'':'disabled'} onclick="bkStart()">▶ Check-ball : début du match</button></div>`}
 else if(ph==='jeu'||ph==='tm'){const sel=BKS.v;
  h+=`<div class="bkhd">${bkClkHtml(J,m)}${ph==='jeu'?`<button class="b ${(m.clk||{}).run?'':'p'}" onclick="bkClk(${(m.clk||{}).run?'false':'true'})">${(m.clk||{}).run?'⏸ Arrêter l\'horloge':'▶ Lancer l\'horloge'}</button>`:''}</div>`;
  if(ph==='tm'){const s=m.tmo.s;h+=`<div class="secret"><h3 class="h3">⏸ Temps mort de ${esc(side[s])} <b class="bktmv" data-bktm="${m.tmo.end}">${tmFmt((m.tmo.end-Date.now())/1000)}</b></h3><p class="mut">Le coach peut changer le malus donné à ${esc(side[ot(s)])}.</p><div class="bkml">${ML.map((t,i)=>`<button class="${bkMalNow(m,s)===i?'on':''}" onclick="bkMal('${s}',${i},1)">${esc(t)}</button>`).join('')}</div><div class="row end"><button class="b p" onclick="bkTmEnd()">▶ Reprise (check-ball)</button></div></div>`}
  h+=`<div class="bkg">${['a','b'].map(s=>{const mi=bkMalNow(m,ot(s));return `<div class="bkc t${s}"><div class="bksc"><b>${esc(side[s])}</b><span>${R[s]}</span>${R.bonus[s]?`<small>dont +${R.bonus[s]} tout le monde a marqué</small>`:''}</div><p class="bkmal">Défend avec : <b>${mi!=null?esc(ML[mi]||'?'):'—'}</b></p>
   ${sel&&sel.w===s?`<div class="bkwho"><p class="lab">${esc((BKK(J).find(x=>x[0]===sel.k)||[])[1]||'')} : qui ?</p>${memb(s).map(k=>`<button class="b big" onclick="bkAdd('${s}','${sel.k}','${k}')">${esc(pfirst(PX.c,k))}</button>`).join('')}<button class="b" onclick="bkAdd('${s}','${sel.k}','')">Je ne sais pas</button><button class="b" onclick="BKS.v=null;render()">Annuler</button></div>`
   :`<div class="bkk">${BKK(J).map(([k,l,v])=>`<button class="bkb k${k}" ${ph==='tm'?'disabled':''} onclick="bkPick('${s}','${k}')"><b>+${v}</b><span>${esc(l)}</span></button>`).join('')}</div>`}
   <button class="b" ${ph==='tm'||(m.tmu||{})[s]>=(+J.tmN||1)?'disabled':''} onclick="bkTm('${s}')">⏸ Temps mort ${esc(side[s])}${(m.tmu||{})[s]?' (pris)':''}</button></div>`}).join('')}</div>
  <div class="row wrapf"><button class="b" onclick="bkUndo()" ${(m.acts||[]).length?'':'disabled'}>↶ Annuler la dernière action</button><span style="flex:1"></span><button class="b" onclick="bkEnd()">🏁 Fin du match</button></div>
  ${(m.acts||[]).length?`<p class="mut sm">Dernières actions : ${(m.acts||[]).slice(-4).reverse().map(p=>esc(side[p.w])+' '+esc((BKK(J).find(x=>x[0]===p.k)||[])[1]||p.k)+(p.el?' ('+esc(pfirst(PX.c,p.el))+')':'')).join(' · ')}</p>`:''}
  <p class="mut sm">Check-ball en début de match et après chaque faute. Pas d'interruption sauf temps mort du coach (${J.tTM}").</p>`}
 else{h+=`<div class="sb fin"><div class="sd"><b>${esc(nA)}</b><span>${R.a}</span></div><div class="sm2">${R.over?(R.win==='a'?'🏆 '+esc(nA):R.win==='b'?'🏆 '+esc(nB):'Match nul'):'Temps écoulé'}</div><div class="sd"><b>${esc(nB)}</b><span>${R.b}</span></div></div>
  <div class="g2">${['a','b'].map(s=>`<div class="card"><b>${esc(side[s])}</b><p>Malus donné : ${bkMalHist(m,s).map(x=>esc(ML[x.m]||'?')).join(' → ')||'—'}</p><table class="tbl"><thead><tr><th>Joueur</th><th>Paniers</th><th>Cercle</th><th>Rebonds</th><th>Points</th></tr></thead><tbody>${memb(s).map(k=>{const e=R.el[k]||{pts:0,z:0,r:0,c:0,ro:0,rd:0};return `<tr><td>${esc(pfirst(PX.c,k))}</td><td>${e.z+e.r}</td><td>${e.c}</td><td>${e.ro+e.rd}</td><td><b>${e.pts}</b></td></tr>`}).join('')}</tbody></table>${R.bonus[s]?`<p>Tout le monde a marqué : +${R.bonus[s]}</p>`:''}</div>`).join('')}</div>
  ${m.fin?(PX.teach?`<div class="row end"><button class="b" onclick="bkUpd(m=>{m.fin=false;m.ph='jeu'})">✎ Rouvrir le match</button></div>`:''):`<div class="row end"><button class="b" onclick="bkUpd(m=>{m.ph='jeu'})">← Revenir au match</button><button class="b p" onclick="bkUpd(m=>{m.fin=true;m.ph='fin';m.clk={run:false,left:Math.max(0,bkClkLeft(PX.J,m))}})">✓ Enregistrer le résultat</button></div>`}`}
 return h+'</div>'}
function bkPl(s,k){bkUpd(m=>{const L=m[s].el||[];m[s].el=L.includes(k)?L.filter(x=>x!==k):L.concat(k)})}
function bkMal(s,i,tm){bkUpd(m=>{m.mal=m.mal||{a:[],b:[]};const L=m.mal[s]=m.mal[s]||[],n=(m.acts||[]).length,last=L[L.length-1];if(last&&last.m===i)return;if(last&&(m.ph==='malus'||(tm&&last.n===n&&last.tm)))L.pop();L.push({m:i,at:Date.now(),n,tm:tm?1:0})})}
function bkStart(){bkUpd(m=>{m.ph='jeu';m.clk={run:true,end:Date.now()+(+PX.J.duree||8)*60000}});toast('Check-ball : le match commence')}
function bkPick(s,k){const m=get(bkId());if(!m)return;if(((m[s]||{}).el||[]).length<1){bkAdd(s,k,'');return}BKS.v={w:s,k};render()}
function bkAdd(s,k,el){BKS.v=null;bkUpd(m=>{if(m.fin||m.ph!=='jeu')return;m.acts=(m.acts||[]).concat({w:s,k,el,t:Date.now()})})}
function bkUndo(){bkUpd(m=>{const L=m.acts||[],x=L[L.length-1];if(!x)return;m.ux=(m.ux||[]).concat(bkAk(x)).slice(-200);m.acts=L.slice(0,-1)})}
/* fusion entre tablettes (deux tablettes sur le même match) : actions réunies par clé, annulations (ux) gardées, le reste = la version la plus récente */
function bkAk(p){return p.t+'|'+p.w+'|'+p.k+'|'+(p.el||'')}
function bkMerge(cur,o){if(!cur||!o||!Array.isArray(cur.acts)||!Array.isArray(o.acts)||cur.id!==o.id||!cur.mal||!o.mal)return null;const nw=(+o.pu||+o.u||0)>=(+cur.pu||+cur.u||0)?o:cur,M=clone(nw),ux=[...new Set((cur.ux||[]).concat(o.ux||[]))],A={};
 cur.acts.concat(o.acts).forEach(p=>{const k=bkAk(p);if(!ux.includes(k))A[k]=p});M.acts=Object.values(A).sort((a,b)=>a.t-b.t);M.ux=ux.slice(-200);['a','b'].forEach(s=>{const L={};((cur.mal||{})[s]||[]).concat((o.mal||{})[s]||[]).forEach(x=>L[x.at+'|'+x.m]=x);M.mal[s]=Object.values(L).sort((a,b)=>a.at-b.at)});if(cur.fin||o.fin)M.fin=nw.fin;return M}
function bkTm(s){const J=PX.J;bkUpd(m=>{m.tmu=m.tmu||{a:0,b:0};if((m.tmu[s]||0)>=(+J.tmN||1))return;m.tmu[s]=(m.tmu[s]||0)+1;const L=Math.max(0,bkClkLeft(J,m));m.clk={run:false,left:L};m.tmo={s,end:Date.now()+(+J.tTM||30)*1000};m.ph='tm'})}
function bkTmEnd(){bkUpd(m=>{m.ph='jeu';const L=Math.max(0,bkClkLeft(PX.J,m));m.clk={run:true,end:Date.now()+L};m.tmo=null})}
function bkEnd(){if(!confirm('Arrêter le match maintenant ?'))return;bkUpd(m=>{m.clk={run:false,left:Math.max(0,bkClkLeft(PX.J,m))};m.ph='fin'})}
function bkDel(){if(!confirm('Supprimer ce match ?'))return;del(bkId());MATCH=null;render()}
/* enseignant : matchs et classement dans l'onglet Groupes */
function bkClassHtml(P,S,c){PX=Object.assign(PX||{},{act:'bk',cls:c.id,c,S,P,J:P.jeu});const M=bkMatches(c.id);
 return bkLancerHtml(S,c)+`<h3 class="h3">Matchs (${M.length})</h3>${M.length?`<div class="mlist">${M.map(m=>{const R=bkCalc(P.jeu,m,S);return `<button class="mrow" onclick="go('match',{mt:'${m.id}'})"><b>${esc(eqNom(S,m.a.eq))}</b> <span>contre</span> <b>${esc(eqNom(S,m.b.eq))}</b><small>${m.fin?'Terminé · '+R.a+' – '+R.b:m.ph&&m.ph!=='prep'?'En cours · '+R.a+' – '+R.b:'Prévu'}</small></button>`}).join('')}</div>`:'<p class="mut">Les élèves créent et comptent leurs matchs sur les tablettes.</p>'}`+bkRankHtml(P.jeu,S,c.id)}
/* aides de la fiche d'évaluation (données des matchs) */
function bkAide(auto,P,ctx){const J=P.jeu,{cls,S,k}=ctx,s=bkStatsEl(J,cls,S,k),t=teamOf(S,k);
 if(auto==='bk-gain'){if(!s.j)return '<p class="mut">Aucun match terminé.</p>';return `<p>Matchs gagnés : <b>${s.v} / ${s.j}</b>${s.n?' ('+s.n+' nul'+(s.n>1?'s':'')+')':''} · points de l'équipe : <b>${s.pts}</b>. <button class="b s" onclick="ficheGain(${s.v+s.n/2},${s.j})">Placer dans le degré selon le gain des matchs</button></p>`}
 if(auto==='bk-jeu')return `<p>Paniers : <b>${s.pan}</b> · cercles sur le dernier tir : <b>${s.c}</b> · rebonds : <b>${s.reb}</b> · points apportés : <b>${s.perso}</b>${s.arb?' · arbitre : '+s.arb+' match(s)':''}</p>`;
 if(auto==='bk-malus'){if(!t)return '<p class="mut">Pas d\'équipe.</p>';const ML=bkMalusL(P),M=bkMatches(cls).filter(m=>(m.a||{}).eq===t.id||(m.b||{}).eq===t.id);
  return `<p>${M.map(m=>{const me=(m.a||{}).eq===t.id?'a':'b',R=bkCalc(J,m,S),H=bkMalHist(m,me);return `${esc(eqNom(S,m[me==='a'?'b':'a'].eq))} : ${H.map(x=>esc(ML[x.m]||'?')).join(' → ')||'—'} ${R.over?(R.win===me?'✅':R.win==='='?'=':'❌'):'…'}`}).join('<br>')||'Aucun match.'}</p>`}
 if(auto==='bk-roles'){const r=t?((get('tm:bk:'+cls+':'+t.id)||{}).roles||{})[k]:'';return `<p>Rôle choisi : <b>${r?esc((BK_ROLES.find(x=>x[0]===r)||['',r])[1]):'—'}</b></p>`}
 return ''}

/* ▶ Lancer un match depuis la tablette de l'enseignant (18/12/2026, « je clique sur lancer un match, je sélectionne les équipes avec les élèves et la tablette passe en mode observation ») : panneau fixe dans Suivi et dans la feuille de classe, sans fenêtre */
var BKL={on:0,a:'',b:''};
function bkLancerHtml(S,c){const EQ=(S.eq||[]).filter(t=>(t.el||[]).length);
 if(EQ.length<2)return `<p class="mut">Pour lancer un match, forme d'abord au moins 2 équipes (onglet Groupes).</p>`;
 if(!BKL.on)return `<div class="row wrapf"><button class="b p" onclick="BKL.on=1;BKL.a='';BKL.b='';render()">▶ Lancer un match</button></div>`;
 const col=(s,l)=>`<div class="card"><b>${l}</b><div class="bklc">${EQ.filter(t=>t.id!==BKL[s==='a'?'b':'a']).map(t=>`<button class="${BKL[s]===t.id?'on':''}" onclick="BKL.${s}=BKL.${s}==='${t.id}'?'':'${t.id}';render()"><b>${esc(t.nom)}</b><small>${(t.el||[]).map(k=>esc(pfirst(c,k))).join(', ')}</small></button>`).join('')}</div></div>`;
 return `<div class="bklan"><div class="row"><b style="flex:1">▶ Lancer un match : choisis les deux équipes</b><button class="b s" onclick="BKL.on=0;render()">✕</button></div><div class="g2">${col('a','Équipe A')}${col('b','Équipe B')}</div><div class="row end"><button class="b p" ${BKL.a&&BKL.b?'':'disabled'} onclick="bkLancer()">▶ Lancer l'observation</button></div></div>`}
function bkLancer(){const S=ses(T.act,T.cls),c=clsById(T.cls),ta=(S.eq||[]).find(t=>t.id===BKL.a),tb=(S.eq||[]).find(t=>t.id===BKL.b);if(!ta||!tb)return;
 const ab=k=>(evOf('bk',T.cls,k)||{}).st!=='abs',id='m'+uid();
 put('mb:'+T.cls+':'+id,{id,t:Date.now(),a:{eq:ta.id,el:(ta.el||[]).filter(ab)},b:{eq:tb.id,el:(tb.el||[]).filter(ab)},arb:[],ph:'prep',acts:[],mal:{a:[],b:[]},tmu:{a:0,b:0},org:ta.id});
 BKL.on=0;BKL.a=BKL.b='';go('match',{mt:id})}
