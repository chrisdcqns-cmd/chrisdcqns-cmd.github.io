/* ================== DÉMARRAGE ================== */
/* espace enseignant commun (eps-shell.js) : Vue élève · Bibliothèque · Évaluation · Classe · Bilans · Réglages */
/* 📡 Suivi : l'écran de suivi de la CCF (suivi.js) est celui de l'onglet commun « Suivi » ; un seul écran de suivi, pas de pilotage en double */
window.epsCtlOwn={on:()=>isT()&&T.view==='suivi',open:()=>{if(!T.act){go('act');return}go('suivi')}};
window.EPSTCCF=window.EPST?EPST.init({app:'ccf',nom:'CCF',color:COL,suivi:true,isTeacher:()=>isT(),anchor:'#hd',main:'#m',home:'seq',/* 04/12/2026 : l'appli s'ouvre sur la Séquence (avant : Évaluer, remarque de l'enseignant) */
 lecons:false,seqPlan:false,labels:{seq:['📅','CCF'],bib:['📚','Documents']},/* 13/12/2026 : pas de leçon dans la CCF (« il ne s'agit pas d'une leçon, mais d'un CCF ») : onglet 📅 CCF = Mes CCF (plan.js) */
 tabs:{ccf:false,seq:{go:()=>go('plan'),on:()=>T.view==='plan'},eval:{go:()=>go(T.view==='fiche'?'fiche':'eval'),on:()=>['eval','fiche'].includes(T.view)},
  cls:{go:()=>go('cls'),on:()=>['cls','team','match'].includes(T.view)},
  bil:{go:()=>go('bil'),on:()=>T.view==='bil'}},
 biblio:[{ico:'🖨',label:'Documents à imprimer',sub:'Le déroulé du CCF, le terrain / le mur, les fiches à remplir sans tablette',go:()=>go('print')},{ico:'📜',label:'Le protocole',sub:'Lecture et impression (Bac pro, Bac général)',go:()=>go('proto')},{ico:'📚',label:'Ressources de l\'activité',sub:'Celles de l\'appli de l\'activité + celles ajoutées ici ; les élèves ne les voient que si tu l\'autorises (Accès des élèves)',go:()=>go('res')}],
 reglages:[{ico:'✏️',label:'Modifier le protocole',sub:'Textes, degrés, points, AFLP retenus, forme de pratique',go:()=>go('edit',{pv:(T.cls&&ses(T.act,T.cls).voie)||T.pv||'pro'})},{ico:'🔀',label:'Changer d\'activité',sub:'Escalade, Badminton, Cross training, Course d\'orientation',go:()=>go('act')}]}):null;
/* écran commun « Choisis ta classe » (mode élève) */
(window.EPSG_Q=window.EPSG_Q||[]).push({app:'CCF',sub:'Contrôle en cours de formation',color:COL,icon:svgIco(ICO_CCF),
 isTeacher:()=>isT(),noCommon:true,/* CCF : aucune ressource commune (carnet, techniques, autonomie…) sur l'écran des classes */when:()=>!isT()&&!(E.cls&&openActs(E.cls).length),
 classes:()=>openClasses().map(o=>({id:o.id,nom:o.nom,note:'CCF '+openActs(o.id).map(a=>ACTS[a].nom).join(', ')})),
 current:()=>E.cls||'',
 demo:n=>{const c=lists().find(o=>o.nom===n);if(!c)return;let a=openActs(c.id)[0];if(!a){a=Object.keys(ACTS)[0];sesPut(a,c.id,S=>{S.open=true})}/* 👁 vue élève : la classe fictive a un CCF ouvert et ses équipes */
  if(!(ses(a,c.id).eq||[]).length){const ks=people(c).map(p=>p.k),sz=a==='esc'?4:2,nb=Math.max(1,Math.round(ks.length/sz));if(ks.length)sesPut(a,c.id,S=>{S.eq=[];for(let i=0;i<nb;i++)S.eq.push({id:'q'+uid()+i,nom:(a==='esc'?'Équipe ':'Binôme ')+(i+1),el:[],g:''});ks.forEach((k,i)=>S.eq[i%nb].el.push(k))})}
  /* escalade : les équipes de la classe fictive ont un niveau (cotation du milieu du mur), pour essayer le tirage au sort des voies dans la 👁 vue élève */
  if(a==='esc'&&escMur()&&(ses(a,c.id).eq||[]).some(t=>!t.niv)){const C=escCots(escMur());if(C.length)sesPut(a,c.id,S=>{(S.eq||[]).forEach(t=>{if(!t.niv){t.niv=C[Math.floor(C.length/2)];t.nivAuto=1}})})}},
 select:id=>{E.cls=id;E.team='';const A=openActs(id);E.act=A.length===1?A[0]:'';E.tab='pra';saveE();render()},
 teacher:()=>unlock()});
window.epsAppHome=function(){if(isT()){if(window.EPSTCCF&&EPSTCCF.go)EPSTCCF.go('seq');else go('eval');return}MATCH=null;eleveClasse()};
window.epsSelectClass=n=>{const c=lists().find(o=>o.nom===n);if(!c||!isT())return;T.cls=c.id;if(T.view==='plan')T.pk='';saveT();render()};
window.epsCurrentClass=()=>{const c=clsById(isT()?T.cls:E.cls);return c?{nom:c.nom,eleves:people(c).map(p=>p.full)}:null};
function hookStore(){if(window.EPSD&&EPSD.store){EPSD.store({pre:'ccf|',key:KEY,onChange:()=>{if(!document.querySelector('.mdl')&&!isTyping())render()}});return true}return false}
function isTyping(){const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
if(!hookStore()){const iv=setInterval(()=>{if(hookStore())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),20000)}
addEventListener('storage',e=>{if(e.key===KEY&&!isTyping()&&!document.querySelector('.mdl'))render()});
addEventListener('eps-lists',()=>render());
let wasT=isT();setInterval(()=>{const t=isT();if(t!==wasT){wasT=t;render()}},1500);
/* tablette élève : les feuilles d'équipe des autres tablettes arrivent par la synchronisation */
setInterval(()=>{if(!isT()&&E.cls&&!isTyping()&&!document.querySelector('.mdl')&&(MATCH||SUB[E.act]==='class'||E.tab==='eq')){const before=JSON.stringify(DB.items);DB=ld();if(JSON.stringify(DB.items)!==before)render()}},5000);
/* 📡 En direct : le magasin est relevé toutes les 6 s sur l'écran de suivi et les feuilles (enseignant) et sur la tablette élève d'une classe */
setInterval(()=>{if(document.hidden||!window.EPSD||!EPSD.syncOne)return;if(isT()?['suivi','team','match','cls'].includes(T.view):!!E.cls)try{EPSD.syncOne(KEY)}catch(e){}},6000);/* tablette élève d'une classe : CCF ouvert, équipes, niveau, résultats des autres tablettes arrivent sans rien toucher */
render();
/* 📅 arrivée sur le CCF qui vient : l'emploi du temps n'est lisible qu'une fois eps-home.js chargé (EPSD) */
{const ia=setInterval(()=>{if(!window.EPSD)return;clearInterval(ia);if(isT()&&T.autoD!==today()){const a=T.act,c=T.cls;planArrive();if(T.act!==a||T.cls!==c)render()}},250);setTimeout(()=>clearInterval(ia),20000)}
