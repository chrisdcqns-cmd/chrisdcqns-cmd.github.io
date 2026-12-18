/* ================== DÉMARRAGE ================== */
/* espace enseignant commun (eps-shell.js) : Vue élève · Bibliothèque · Évaluation · Classe · Bilans · Réglages */
/* 📡 Suivi : l'écran de suivi de la CCF (suivi.js) est celui de l'onglet commun « Suivi » ; un seul écran de suivi, pas de pilotage en double */
window.epsCtlOwn={on:()=>isT()&&T.view==='suivi',open:()=>{if(!T.act){go('act');return}go('suivi')}};
window.EPSTCCF=window.EPST?EPST.init({app:'ccf',nom:'CCF',color:COL,suivi:true,isTeacher:()=>isT(),anchor:'#hd',main:'#m',home:'seq',/* 04/12/2026 : l'appli s'ouvre sur la Séquence (avant : Évaluer, remarque de l'enseignant) */
 lecons:false,seqPlan:false,labels:{seq:['📅','CCF'],cls:['👥','Groupes'],bib:['📚','Documents'],pres:['✍','Présence']},/* 13/12/2026 : pas de leçon dans la CCF (« il ne s'agit pas d'une leçon, mais d'un CCF ») : onglet 📅 CCF = Mes CCF (plan.js) */
 tabs:{ccf:false,seq:{go:()=>go('plan'),on:()=>T.view==='plan'},eval:{go:()=>go(T.view==='fiche'?'fiche':'eval'),on:()=>['eval','fiche'].includes(T.view)},
  cls:{go:()=>go('cls'),on:()=>['cls','team','match'].includes(T.view)},
  bil:{go:()=>go('bil'),on:()=>T.view==='bil'},
  pres:{go:()=>go('pres'),on:()=>T.view==='pres'}},/* ✍ Présence (14/12/2026) : feuille d'émargement, signatures au doigt (emarge.js) */
 biblio:[{ico:'📂',label:'Mes documents',sub:'Tes PDF et photos (fiches, protocole, consignes), gardés sur cette tablette',go:()=>docsOpen()},{ico:'🖨',label:'Documents à imprimer',sub:'Le déroulé du CCF, le terrain / le mur, les fiches à remplir sans tablette',go:()=>go('print')},{ico:'📜',label:'Le protocole',sub:'Lecture et impression (Bac pro, Bac général)',go:()=>go('proto')},{ico:'📚',label:'Ressources de l\'activité',sub:'Celles de l\'appli de l\'activité + celles ajoutées ici ; les élèves ne les voient que si tu l\'autorises (Accès des élèves)',go:()=>go('res')}],
 reglages:[{ico:'✏️',label:'Modifier le protocole',sub:'Textes, degrés, points, AFLP retenus, forme de pratique',go:()=>go('edit',{pv:voieDef(T.act,(T.cls&&ses(T.act,T.cls).voie)||T.pv)})},{ico:'🔀',label:'Changer d\'activité',sub:'Escalade, Badminton, Basket-ball, Cross training, Course d\'orientation',go:()=>go('act')}]}):null;
/* 🧩 Outils à manipuler (13/12/2026, demande de l'enseignant : reprendre les outils des leçons, ex. renseigner des grimpes selon les critères du CCF ou les siens) :
   les écrans de l'épreuve, ouverts tout de suite sur la classe fictive de la 👁 vue élève (le premier groupe est choisi à la place de l'élève) */
function outGo(tab,sub){const S=ses(E.act,E.cls),t=(S.eq||[])[0];E.team=t?t.id:'';E.tab=tab;saveE();if(sub){SUB[E.act]=sub;lset('ccf.sub',SUB)}MATCH=null;render();window.scrollTo(0,0)}
window.epsOutils=()=>{const a=E.act||T.act||'esc',L={
 esc:[['grimpe','🧗','Renseigner les passages','Grimpe de chaque élève : voie, zone atteinte, prises bonus, points (critères du protocole)','grimpe'],['projet','📝','Projet d\'équipe','Voies tirées, zone visée, prises bonus, ordre de passage','projet'],['score','🏁','Score de l\'équipe','Le total des passages du groupe','score']],
 bad:[['matchs','🏸','Matchs et points','Score de chaque match, points directs dans la stratégie','matchs'],['panel','🎯','Mon panel de stratégies','Les zones visées, choisies avant les matchs','panel'],['class','🏆','Classement de la poule','Victoires et points','class']],
 bk:[['matchs','🏀','Compteur de points du match','Score parlant, malus, temps mort, horloge du match','matchs'],['roles','🔥','Nos rôles','Échauffement général, spécifique, étirements','roles'],['class','🏆','Classement','Victoires et points','class']],
 ct:[['seance','📝','Feuille de séance','Forme de travail, exercices, tours, repos','seance'],['prod','⏱','Production','La séance en cours, relevés de FC','prod'],['moi','❤️','Ma fiche','Ressentis, sensations, objectif','moi']],
 ori:[['kif','🧭','KIFEKOI','Projet du binôme : ordre des balises, N2 / N3, points annoncés','']]}[a]||[];
 return L.map(x=>({id:x[0],ico:x[1],nom:x[2],sub:x[3],go:()=>outGo('pra',x[4])})).concat([
  {id:'obs',ico:'👁',nom:'Observer un camarade',sub:'Les critères d\'observation du CCF (modifiables dans le protocole)',go:()=>outGo('obs')},
  {id:'choix',ico:'⚖',nom:'Mon choix',sub:'Me positionner et choisir la répartition des points',go:()=>outGo('choix')},
  {id:'regles',ico:'📜',nom:'Règles de l\'épreuve',sub:'Le protocole tel que les élèves le lisent',go:()=>outGo('proto')}])};
/* 🩺 écran « Choisis ta classe » vide (14/12/2026, « je ne vois toujours pas les classes pour les élèves ») : ce que la tablette a reçu, et un bouton qui relève tout depuis le début */
const DG={t:''};
function dgVide(){const D0=ld(),SS=Object.keys(D0.items).filter(k=>/^ss:/.test(k)&&D0.items[k]&&!D0.items[k].del),nO=SS.filter(k=>D0.items[k].open).length,nL=lists().length;
 return `<div style="margin-top:10px;font-size:13px;font-weight:600;color:#6A6F78">Sur cette tablette : ${nL} classe${nL>1?'s':''} dans les listes · ${SS.length} CCF reçu${SS.length>1?'s':''} (${nO} ouvert${nO>1?'s':''})${DG.t?'<br>'+esc(DG.t):''}</div><button class="epsg-c" data-vd="1" style="margin-top:12px;min-height:0;padding:12px 16px;display:block"><b style="font-size:17px">🔄 Actualiser</b></button>`}
function dgGate(){DB=ld();try{window.EPSG_REFRESH&&EPSG_REFRESH()}catch(e){}}
async function dgRun(){const hm=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};DG.t='⏳ Vérification…';dgGate();let t;
 try{const pg=await EPSD.ping();
  if(!pg.cfg)t='⚠ Le partage entre tablettes n\'est pas réglé sur cette tablette.';
  else if(!pg.reach)t=pg.online?'⚠ Le serveur de partage ne répond pas : vérifie le réseau de la salle.':'⚠ La tablette est hors ligne.';
  else if(!pg.keyOk)t='⚠ Le serveur refuse la clé de partage de cette tablette.';
  else{await EPSD.fullPull(KEY);try{await EPSD.syncNow()}catch(e){}DB=ld();t=openClasses().length?'✅ CCF reçu.':'Connectée au partage, mais aucun CCF ouvert reçu : ton enseignant doit l\'ouvrir et l\'envoyer.'}}
 catch(e){t='⚠ Vérification impossible.'}
 DG.t=t+' ('+hm()+')';dgGate()}
/* écran commun « Choisis ta classe » (mode élève) */
(window.EPSG_Q=window.EPSG_Q||[]).push({app:'CCF',sub:'Contrôle en cours de formation',color:COL,icon:svgIco(ICO_CCF),
 isTeacher:()=>isT(),noCommon:true,/* CCF : aucune ressource commune (carnet, techniques, autonomie…) sur l'écran des classes */when:()=>!isT()&&!(E.cls&&openActs(E.cls).length),
 classes:()=>openClasses().map(o=>({id:o.id,nom:o.nom,note:'CCF '+openActs(o.id).map(a=>ACTS[a].nom).join(', ')})),
 vide:()=>dgVide(),recharger:()=>dgRun(),/* 14/12/2026 : écran vide = ce que la tablette a reçu + 🔄 Actualiser (relève tout depuis le début) */
 current:()=>E.cls||'',
 demo:n=>{const c=lists().find(o=>o.nom===n);if(!c)return;/* 13/12/2026 : l'activité du CCF choisi par l'enseignant (T.act, même tablette) */let a=ACTS[T.act]?T.act:openActs(c.id)[0];if(!a)a=Object.keys(ACTS)[0];if(!(get(sesId(a,c.id))||{}).open)sesPut(a,c.id,S=>{S.open=true})/* 👁 vue élève : la classe fictive a un CCF ouvert et ses équipes */
  if(!(ses(a,c.id).eq||[]).length){const ks=people(c).map(p=>p.k),sz=a==='esc'?4:2,nb=Math.max(1,Math.round(ks.length/sz));if(ks.length)sesPut(a,c.id,S=>{S.eq=[];for(let i=0;i<nb;i++)S.eq.push({id:'q'+uid()+i,nom:(a==='esc'?'Équipe ':'Binôme ')+(i+1),el:[],g:''});ks.forEach((k,i)=>S.eq[i%nb].el.push(k))})}
  /* escalade : les équipes de la classe fictive ont un niveau (cotation du milieu du mur), pour essayer le tirage au sort des voies dans la 👁 vue élève */
  if(a==='esc'&&escMur()&&(ses(a,c.id).eq||[]).some(t=>!t.niv)){const C=escCots(escMur());if(C.length)sesPut(a,c.id,S=>{(S.eq||[]).forEach(t=>{if(!t.niv){t.niv=C[Math.floor(C.length/2)];t.nivAuto=1}})})}},
 select:id=>{E.cls=id;E.team='';const A=openActs(id);E.act=A.length===1?A[0]:(ACTS[T.act]&&A.includes(T.act)&&(window.EPS_VUE_ELEVE||/[?&]vue=eleve\b/.test(location.search))?T.act:'');E.tab='pra';saveE();render()},
 teacher:()=>unlock()});
window.epsAppHome=function(){if(isT()){if(window.EPSTCCF&&EPSTCCF.go)EPSTCCF.go('seq');else go('eval');return}MATCH=null;eleveClasse()};
window.epsSelectClass=n=>{const c=lists().find(o=>o.nom===n);if(!c||!isT())return;T.cls=c.id;if(T.view==='plan')T.pk='';saveT();render()};
window.epsCurrentClass=()=>{const c=clsById(isT()?T.cls:E.cls);return c?{nom:c.nom,eleves:people(c).map(p=>p.full)}:null};
/* 🔀 14/12/2026 (« les projets de la voie B ne sont pas cliquables ») : une feuille de cordée écrite par deux tablettes (élèves + enseignant qui tire les voies)
   n'est plus remplacée en bloc par la plus récente : les passages sont fusionnés un par un (le plus récent de chacun, pu), le reste vient de la version la plus récente.
   Avant, l'écriture de l'enseignant effaçait en quelques secondes ce que les élèves venaient de toucher. */
function tmMerge(cur,o){if(!cur||!o||!Array.isArray(cur.pass)||!Array.isArray(o.pass)||!cur.pass.concat(o.pass).every(p=>p&&p.el))return null;
 const nw=(+o.u||0)>=(+cur.u||0)?o:cur,ol=nw===o?cur:o,M=clone(nw),kk=p=>p.el+'~'+(p.voie||'A'),mp={};ol.pass.forEach(p=>{mp[kk(p)]=p});
 M.pass=M.pass.map(p=>{const q=mp[kk(p)];delete mp[kk(p)];return q&&(+q.pu||0)>(+p.pu||0)?q:p});Object.keys(mp).forEach(k=>M.pass.push(mp[k]));
 ['t1','t1B'].forEach(k=>{const a=+cur[k]||0,b=+o[k]||0;if(a||b)M[k]=a&&b?Math.min(a,b):a||b});return M}
function hookStore(){if(window.EPSD&&EPSD.store){EPSD.store({pre:'ccf|',key:KEY,merge:(a,b)=>tmMerge(a,b)||bkMerge(a,b)||emMerge(a,b),onChange:()=>{if(!document.querySelector('.mdl')&&!isTyping())render()}});return true}return false}
function isTyping(){const a=document.activeElement;return a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
if(!hookStore()){const iv=setInterval(()=>{if(hookStore())clearInterval(iv)},300);setTimeout(()=>clearInterval(iv),20000)}
addEventListener('storage',e=>{if(e.key===KEY&&!isTyping()&&!document.querySelector('.mdl'))render()});
addEventListener('eps-lists',()=>render());
let wasT=isT();setInterval(()=>{const t=isT();if(t!==wasT){wasT=t;render()}},1500);
/* tablette élève : les feuilles d'équipe des autres tablettes arrivent par la synchronisation */
setInterval(()=>{if(!isT()&&E.cls&&!isTyping()&&!document.querySelector('.mdl')&&(MATCH||SUB[E.act]==='class'||E.tab==='eq')){const before=JSON.stringify(DB.items);DB=ld();if(JSON.stringify(DB.items)!==before)render()}},5000);
/* 📡 En direct : le magasin est relevé toutes les 6 s sur l'écran de suivi et les feuilles (enseignant) et sur la tablette élève d'une classe */
setInterval(()=>{if(document.hidden||!window.EPSD||!EPSD.syncOne)return;if(isT()?['suivi','team','match','cls','pres'].includes(T.view):true)try{EPSD.syncOne(KEY)}catch(e){}},6000);/* tablette élève : CCF ouvert, équipes, niveau, résultats des autres tablettes arrivent sans rien toucher ; 14/12/2026 : aussi sur « Choisis ta classe » (le CCF qui s'ouvre y apparaît en quelques secondes) */
render();
/* ▶ temps de l'étape en cours (Suivi, tablettes élèves) : seul le texte change, sans redessiner */
setInterval(()=>{document.querySelectorAll('[data-stcd]').forEach(x=>{const e=+x.dataset.stcd,t=cdTxt(e);if(x.textContent!==t)x.textContent=t;x.classList.toggle('over',Date.now()>e)})},1000);
/* 📅 arrivée sur le CCF qui vient : l'emploi du temps n'est lisible qu'une fois eps-home.js chargé (EPSD) */
{const ia=setInterval(()=>{if(!window.EPSD)return;clearInterval(ia);if(isT()){const a=T.act,c=T.cls,v=T.view;planArrive();if(T.act!==a||T.cls!==c||T.view!==v)render()}},250);setTimeout(()=>clearInterval(ia),20000)}
