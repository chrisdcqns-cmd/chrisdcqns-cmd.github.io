/* ================== MODE ÉLÈVE ================== */
function openActs(cls){return Object.keys(ACTS).filter(a=>{const s=get(sesId(a,cls));return s&&s.open})}
function openClasses(){return lists().filter(o=>openActs(o.id).length).sort((a,b)=>a.nom.localeCompare(b.nom,'fr',{numeric:true}))}
function eleveClasse(){E.cls='';E.team='';E.act='';saveE();MATCH=null;render();try{window.EPSG&&EPSG.open()}catch(e){}}
function renderE(m){
 const VUE=!!window.EPS_VUE_ELEVE||/[?&]vue=eleve\b/.test(location.search);
 /* pas de ressources « sans classe » dans le CCF (07/12/2026) : le jour de l'épreuve, rien d'autre que ce que l'enseignant autorise */
 if(!E.cls){verrouSet(false);if(E.tab==='res'){E.tab='pra';E.act='';saveE()}
  m.innerHTML=`<div class="wrap"><div class="empty"><h2>Choisis ta classe</h2><p class="mut">Le CCF s'affiche quand ton enseignant l'ouvre pour ta classe.</p><button class="b p" onclick="eleveClasse()">Choisir ma classe</button></div></div>`;
  /* 14/12/2026 : l'écran « Choisis ta classe » déjà ouvert est mis à jour quand un CCF s'ouvre (avant : il gardait l'ancienne liste, sans la classe) */
  setTimeout(()=>{if(!isT()&&!E.cls)try{EPSG.open()}catch(e){}},50);return}
 /* classe d'origine d'une classe réunie (ex. TMELEC, choisie avant la réunion) : la tablette passe sur la classe réunie dont le CCF est ouvert */
 if(!openActs(E.cls).length){const g=cgAll().find(g=>g.parts.includes(E.cls)&&openActs(g.id).length);if(g){E.cls=g.id;E.team='';E.act='';saveE()}}
 const c=clsById(E.cls),A=openActs(E.cls);
 if(!c||!A.length){verrouSet(false);m.innerHTML=`<div class="wrap"><div class="empty"><h2>Le CCF n'est pas ouvert</h2><p class="mut">Ton enseignant ne l'a pas encore ouvert pour ${esc(c?c.nom:'ta classe')}.</p><button class="b p" onclick="eleveClasse()">Changer de classe</button></div></div>`;return}
 if(!A.includes(E.act)){if(A.length===1){E.act=A[0];saveE()}else{m.innerHTML=`<div class="wrap"><h2 class="h2">Quelle activité ?</h2><div class="tiles">${A.map(a=>`<button class="tile" style="--c:${ACTS[a].color}" onclick="E.act='${a}';E.team='';saveE();render()"><span class="ti">${svgIco(ACTS[a].icon)}</span><span><b>${esc(ACTS[a].nom)}</b><small>CCF</small></span></button>`).join('')}</div></div>`;return}}
 bar();const S=ses(E.act,E.cls),P=proto(E.act,S.voie),acc=accOf(S);
 verrouSet(!!+acc.verrou&&!VUE,c.nom);
 if(!P){m.innerHTML=`<div class="wrap"><div class="empty"><h2>CCF ${esc(ACTS[E.act].nom)}</h2><p class="mut">Le protocole n'est pas encore prêt.</p></div></div>`;return}
 let t=(S.eq||[]).find(x=>x.id===E.team);if(!t&&E.team){E.team='';saveE()}
 /* onglets : l'épreuve d'abord, puis seulement ce que l'enseignant a ouvert (Accès des élèves) */
 const TABS=[['pra','Épreuve'],['eq',E.act==='esc'?'Ma cordée':'Mon équipe']].concat(+acc.obs?[['obs','Observer']]:[],+acc.choix?[['choix','Mon choix']]:[],+acc.proto?[['proto','Règles']]:[],acc.res!=='non'?[['res','Ressources']]:[]);
 if(!TABS.some(x=>x[0]===E.tab))E.tab='pra';
 if(!t&&(E.tab==='pra'||!E.tab))E.tab='eq';
 let h=`<nav class="etabs" style="--c:${ACTS[E.act].color}">${TABS.map(([k,l])=>`<button class="${E.tab===k?'on':''}" onclick="E.tab='${k}';saveE();MATCH=null;render()">${l}</button>`).join('')}</nav><div class="wrap">`;
 const ctx={act:E.act,cls:E.cls,c,S,P,J:P.jeu,t,teach:false};
 /* 📌 consignes du jour posées par l'enseignant dans « Préparer le CCF » (13/12/2026) */
 const stE=stepCur(S);if(stE)h+=`<div class="stel"><span>Étape ${stE.i+1} · <b>${esc(stE.t)}</b></span><span class="stcd" data-stcd="${stE.at+stE.min*60000}">${cdTxt(stE.at+stE.min*60000)}</span></div>`;
 if(S.cons&&(E.tab==='pra'||E.tab==='eq'))h+=`<div class="card soft cons"><b>📌 Consignes</b><div>${nl2br(S.cons)}</div></div>`;
 if(E.tab==='pra'){PX=ctx;const BK1=t?tabBlockOf(S,t.id,E.cls,E.act):null;if(BK1&&BK1.length>1)h+=`<div class="sgm tsw">${BK1.map(x=>`<button class="${x.id===t.id?'on':''}" onclick="E.team='${x.id}';saveE();MATCH=null;render()"><b>${esc(x.nom)}</b><small>${(x.el||[]).map(k=>esc(pfirst(c,k))).join(', ')}${escRun(E.cls,x.id)?' · ⏱ en cours':''}</small></button>`).join('')}</div>`;h+=t?(MATCH&&(E.act==='bad'||E.act==='bk')?matchAny():`<h2 class="h2">${esc(t.nom)} <small class="mut">${(t.el||[]).map(k=>esc(pfirst(c,k))).join(', ')}</small></h2>`+praHtml(ctx)):''}
 else if(E.tab==='eq')h+=eqEleveHtml(c,S,t);
 else if(E.tab==='obs'){PXO=ctx;h+=`<h2 class="h2">Observer un camarade</h2>`+obsHtml(ctx)}
 else if(E.tab==='choix')h+=choixHtml(c,S,P,t);
 else if(E.tab==='proto')h+=`<h2 class="h2">Règles de l'épreuve</h2>`+protoHtml(P,true);
 else h+=`<h2 class="h2">Ressources</h2>`+resHtml(E.act,false,acc.res);
 m.innerHTML=h+'</div>'}
/* 📱 une tablette pour 1, 2 ou 3 cordées, ou tablettes générales (13/12/2026, demande de l'enseignant : « je ne sais pas si j'aurai assez de tablettes ») :
   S.tpc = 1 (défaut) · 2 · 3 · 0 (toutes les cordées) ; la tablette choisit son lot (E.blk), puis passe d'une cordée à l'autre par la barre du haut de l'Épreuve */
function tabRaw(S,off){const L=(S.eq||[]).filter(t=>(t.el||[]).length),n=S.tpc==null?1:+S.tpc,mk=(b,k)=>(b.no=k,b);if(n===0)return L.length?[mk(L.slice(),off+1)]:[];if(n<=1)return L.map((t,i)=>mk([t],off+i+1));const M={};L.forEach((t,i)=>{const k=+t.tab||off+Math.floor(i/n)+1;(M[k]=M[k]||[]).push(t)});return Object.keys(M).map(Number).sort((a,b)=>a-b).map(k=>mk(M[k],k))}
/* t.tab = numéro de tablette choisi par l'enseignant (13/12/2026 : « est-ce que je peux moi-même leur désigner une tablette ? ») ; sinon automatique.
   S.tcl = classes du même CCF (TPro = TMELEC + TTBMA) : les numéros continuent d'une classe à l'autre (Tablette 1-2 puis 3-4) */
function tabBlocks(S,cls,act){let off=0;const L=S.tcl||[],ix=L.indexOf(cls);if(ix>0)L.slice(0,ix).forEach(x=>{const B=tabRaw(ses(act,x)||{},off);if(B.length)off=Math.max(off,...B.map(b=>b.no))});return tabRaw(S,off)}
/* 🎨 code visuel de la tablette (13/12/2026, demande de l'enseignant) : une couleur par numéro, reprise dans le bandeau de la tablette, sur les tuiles et dans Groupes */
const TCOL=['#1c7ed6','#e8590c','#2f9e44','#7048e8','#c92a2a','#f2b705','#0c8599','#d6336c','#5c940d','#495057'];
function tabCol(n){return TCOL[((+n||1)-1)%TCOL.length]}function tabInk(n){return tabCol(n)==='#f2b705'?'#1d1d1d':'#fff'}
function tabSty(n){return `--tc:${tabCol(n)};--ti:${tabInk(n)}`}
function tabNum(n){return `<span class="tnum" style="${tabSty(n)}">${n}</span>`}
function tabBlockOf(S,tid,cls,act){return tabBlocks(S,cls,act).find(b=>b.some(x=>x.id===tid))||null}
function eqEleveHtml(c,S,t){const L=S.eq||[];
 const W=E.act==='esc'?['cordées','ta cordée']:['équipes','ton équipe'];if(!L.length)return `<div class="empty"><h2>Pas encore de ${W[0]}</h2><p class="mut">Ton enseignant forme les ${W[0]}. Patiente un instant.</p></div>`;
 const BK=tabBlocks(S,E.cls,E.act);const G0=+S.tpc===0;if(BK.length&&BK.some(b=>b.length>1))return `<h2 class="h2">${G0?'Tablette de toutes les '+W[0]:'Quelle tablette ?'}</h2><div class="tiles">${BK.map((b,i)=>`<button class="tile${t&&b.some(x=>x.id===t.id)?' on':''}" style="--c:${G0?ACTS[E.act].color:tabCol(b.no)}" onclick="E.team='${b[0].id}';E.tab='pra';saveE();render()">${G0?'':tabNum(b.no)}<span><b>${G0?'Toutes les '+W[0]:'Tablette '+b.no} · ${b.map(x=>esc(x.nom)).join(' + ')}</b><small>${b.map(x=>(x.el||[]).map(k=>esc(pfirst(c,k))).join(', ')).join(' · ')}</small></span></button>`).join('')}</div>`;
 return `<h2 class="h2">Choisis ${W[1]}</h2><div class="tiles">${L.map(x=>`<button class="tile${t&&t.id===x.id?' on':''}" style="--c:${ACTS[E.act].color}" onclick="E.team='${x.id}';E.tab='pra';saveE();render()"><span><b>${esc(x.nom)}${x.g?' · poule '+esc(x.g):''}</b><small>${(x.el||[]).map(k=>esc(pname(c,k))).join(' · ')||'—'}</small></span></button>`).join('')}</div>`}
function choixSet(k,r){upd(ixId(E.act,E.cls,k),{},o=>{o.rep=r;o.repAt=Date.now()});toast('Choix enregistré');render()}

/* ================== ENSEIGNANT : feuille d'équipe et match ================== */
function teamScreenT(m){const S=ses(T.act,T.cls),c=clsById(T.cls),P=c&&proto(T.act,S.voie),t=(S.eq||[]).find(x=>x.id===T.tm);
 if(!t||!P){go('cls');return}
 m.innerHTML=`<div class="wrap"><div class="row"><button class="b" onclick="MATCH=null;go(T.backT==='suivi'?'suivi':'cls')">← Retour</button><h2 class="h2" style="flex:1;margin:0">${esc(t.nom)} <small class="mut">${(t.el||[]).map(k=>esc(pfirst(c,k))).join(', ')}</small></h2></div><p class="mut">Feuille de l'équipe, comme sur la tablette des élèves : tu peux la corriger.</p>`+
 (MATCH&&(T.act==='bad'||T.act==='bk')?(PX={act:T.act,cls:T.cls,c,S,P,J:P.jeu,t,teach:true},matchAny()):praHtml({act:T.act,cls:T.cls,c,S,P,J:P.jeu,t,teach:true}))+'</div>'}
function matchScreenT(m){const S=ses(T.act,T.cls),c=clsById(T.cls),P=c&&proto(T.act,S.voie);if(!P){go('cls');return}
 PX={act:T.act==='bk'?'bk':'bad',cls:T.cls,c,S,P,J:P.jeu,t:null,teach:true};MATCH=T.mt;const h=matchAny();if(!MATCH){go('cls');return}
 m.innerHTML=`<div class="wrap">${h.replace('onclick="MATCH=null;render()"','onclick="MATCH=null;go(\'cls\')"')}</div>`}
