/* ================== ÉVALUATION DE SÉQUENCE (copie du CCF) ==================
   Demande de l'enseignant (07/12/2026) : « dupliquer la note et l'évaluation du CCF et la valoriser ou non en la modifiant, pour en faire
   une évaluation finale dans ma séquence ». Le CCF reste intact ; la copie se corrige à part.
   sq:<act>:<classe>            {nom, d, hn (1 = hors notes), at}
   sv:<act>:<classe>:<élève>    copie de ev: (st, fin, fil, rep, comm) + val (valorisation en points, −5 à +5) + ccf (note du CCF au moment de la copie)
   Les fiches sont celles du CCF : quand SQ est vrai, evId / evOf / evUpd travaillent sur sv: (eval.js).
   Carnet de notes : relevé « sn|<année>|<code d'activité>|<classe>|ccfseq » d'eps-ref.js (note /20 + degrés par AFLP), rangé dans l'activité. */
const sqId=(act,cls)=>'sq:'+act+':'+cls, svId=(act,cls,k)=>'sv:'+act+':'+cls+':'+k;
function sqOf(act,cls){return get(sqId(act,cls))}
function svRaw(act,cls,k){return get(svId(act,cls,k))||{}}
function evRaw(act,cls,k){return get('ev:'+act+':'+cls+':'+k)||{}}
function sqTot(N,sv){if(!N||N.tot==null)return null;return Math.max(0,Math.min(20,q25(N.tot+(+sv.val||0))))}
function sqVal(v){v=+v||0;return (v>0?'+':v<0?'−':'')+fr(Math.abs(v))}
function sqSeg(){return `<div class="sgm sqs"><button class="${T.sq?'':'on'}" onclick="go('bil',{sq:false})">Notes du CCF</button><button class="${T.sq?'on':''}" onclick="go('bil',{sq:true})">Évaluation de séquence</button></div>`}
function sqRows(c,P){return people(c).map(p=>{const ev=evRaw(T.act,c.id,p.k),sv=svRaw(T.act,c.id,p.k),ix=ixOf(T.act,c.id,p.k),Nc=notes(P,ev,ix),Ns=notes(P,sv,ix);return {p,ev,sv,ix,Nc,Ns,tot:sv.st?null:sqTot(Ns,sv)}})}

/* ---------- écran Bilan → Évaluation de séquence ---------- */
function sqScreen(m,c,S,P){const Q=sqOf(T.act,c.id);
 let h=`<div class="wrap"><h2 class="h2">Bilans · CCF ${esc(ACTS[T.act].nom)}</h2>${clsChips()}${sqSeg()}`;
 if(!Q){const nb=people(c).filter(p=>{const e=evRaw(T.act,c.id,p.k);return e.st||e.fin||e.fil}).length;
  m.innerHTML=h+`<div class="empty"><h2>Pas encore d'évaluation de séquence</h2><p class="mut">Copie le CCF, puis valorise ou corrige : la note du CCF ne change pas.</p><button class="b p" ${nb?'':'disabled'} onclick="sqDupAsk()">Dupliquer le CCF</button>${nb?'':'<p class="mut sm">Évalue d\'abord le CCF.</p>'}</div></div>`;return}
 const R=sqRows(c,P),ok=R.filter(r=>r.tot!=null),moy=ok.length?ok.reduce((s,r)=>s+r.tot,0)/ok.length:null,okc=R.filter(r=>!r.ev.st&&r.Nc.tot!=null),moyc=okc.length?okc.reduce((s,r)=>s+r.Nc.tot,0)/okc.length:null;
 h+=`<div class="card row wrapf"><b style="font-size:17px">${esc(Q.nom)}</b><span class="mut">${esc(dFR(Q.d))} · moyenne <b>${fr(moy)}</b> (CCF ${fr(moyc)})</span><span style="flex:1"></span>
 <div class="sgm"><button class="${Q.hn?'':'on'}" onclick="sqHn(0)">Compte dans les notes</button><button class="${Q.hn?'on':''}" onclick="sqHn(1)">Hors notes</button></div></div>
 <div class="row wrapf"><button class="b p" onclick="sqPronote()">Pronote</button><button class="b" onclick="sqValAll()">Valoriser toute la classe</button><button class="b" onclick="sqNom()">Nom et date</button><button class="b" onclick="sqDupAsk()">Recopier le CCF</button><button class="b" onclick="sqSuppr()">Supprimer</button></div>
 <div class="tblw"><table class="tbl sqt"><thead><tr><th>Élève</th><th>CCF /20</th><th>Valorisation</th><th>Séquence /20</th><th></th></tr></thead><tbody>`+
 R.map(r=>{const st=r.sv.st,mod=sqDiff(r.ev,r.sv);
  return `<tr><td onclick="go('fiche',{el:'${r.p.k}',sq:true})"><b>${esc(r.p.full)}</b></td><td>${r.ev.st?(r.ev.st==='abs'?'A':'D'):fr(r.Nc.tot)}</td>
  <td class="vst">${st?'':`<button class="b s" onclick="sqValSet('${r.p.k}',-.5)">−</button><b class="${+r.sv.val>0?'up':+r.sv.val<0?'dn':''}">${+r.sv.val?sqVal(r.sv.val):'0'}</b><button class="b s" onclick="sqValSet('${r.p.k}',.5)">+</button>`}</td>
  <td onclick="go('fiche',{el:'${r.p.k}',sq:true})"><b class="big">${st?(st==='abs'?'A':'D'):fr(r.tot)}</b></td><td onclick="go('fiche',{el:'${r.p.k}',sq:true})">${mod?'<span class="pill">degrés modifiés</span>':''} <span class="mut">Modifier ›</span></td></tr>`}).join('')+`</tbody></table></div>
 <p class="mut sm">Touche un élève pour modifier ses degrés. La note de séquence part dans le carnet de notes, rangée en ${esc(ACTS[T.act].nom)}.</p></div>`;
 m.innerHTML=h}
function sqDiff(ev,sv){const f=o=>JSON.stringify([o.st||'',o.fin||{},o.fil||{},o.rep||'']);return f(ev)!==f(sv)}

/* ---------- bandeau de la fiche, en mode séquence ---------- */
function sqFicheHtml(X,N,sv){const ev=evRaw(X.act,X.cls,X.k),Nc=notes(X.P,ev,ixOf(X.act,X.cls,X.k)),Q=sqOf(X.act,X.cls)||{};
 return `<div class="card soft row wrapf sqf"><b>${esc(Q.nom||'Évaluation de séquence')}</b><span class="mut">CCF : <b>${ev.st?(ev.st==='abs'?'absent(e)':'dispensé(e)'):fr(Nc.tot)}</b> · le CCF ne change pas</span><span style="flex:1"></span>
 <span class="lab">Valorisation</span><button class="b s" onclick="sqValSet('${X.k}',-.5)">−</button><b class="big">${+sv.val?sqVal(sv.val):'0'}</b><button class="b s" onclick="sqValSet('${X.k}',.5)">+</button>
 <button class="b s" onclick="sqReset('${X.k}')">Reprendre le CCF</button></div>`}

/* ---------- actions ---------- */
function sqCopy(k,val){const ev=evRaw(T.act,T.cls,k),P=proto(T.act,ses(T.act,T.cls).voie),o={};['st','fin','fil','rep','comm'].forEach(f=>{if(ev[f]!=null)o[f]=clone(ev[f])});
 if(!o.rep){const r=ixOf(T.act,T.cls,k).rep;if(r)o.rep=r}o.val=+val||0;o.ccf=notes(P,ev,ixOf(T.act,T.cls,k)).tot;put(svId(T.act,T.cls,k),o)}
function sqStep(id,d){const e=document.getElementById(id);if(!e)return;const v=Math.max(-5,Math.min(5,(+e.dataset.v||0)+d));e.dataset.v=v;e.textContent=v?sqVal(v):'0'}
function sqDupAsk(){const c=clsById(T.cls),S=ses(T.act,T.cls),Q=sqOf(T.act,T.cls);if(!c)return;
 const d=modal(`<h3>${Q?'Recopier le CCF':'Dupliquer le CCF'}</h3>${Q?'<p class="warn card">La copie actuelle est remplacée : tes modifications et valorisations sont perdues.</p>':''}
 <label>Nom de l'évaluation<input id="sqn" value="${esc((Q&&Q.nom)||'Évaluation finale · '+ACTS[T.act].nom)}"></label>
 <div class="row wrapf" style="margin:12px 0"><span class="lab">Valorisation pour tous</span><button class="b s" onclick="sqStep('sqv',-.5)">−</button><b class="big" id="sqv" data-v="0">0</b><button class="b s" onclick="sqStep('sqv',.5)">+</button><span class="mut sm">point(s), modifiable ensuite élève par élève</span></div>
 <div class="row wrapf"><span class="lab">Carnet de notes</span><div class="sgm" id="sqh" data-v="${Q&&Q.hn?1:0}"><button class="${Q&&Q.hn?'':'on'}" onclick="sqHnPick(0)">Compte dans les notes</button><button class="${Q&&Q.hn?'on':''}" onclick="sqHnPick(1)">Hors notes</button></div></div>
 <div class="row end" style="margin-top:14px"><button class="b" data-x>Annuler</button><button class="b p" onclick="sqDupGo()">${Q?'Recopier':'Dupliquer'}</button></div>`)}
function sqHnPick(v){const e=document.getElementById('sqh');if(!e)return;e.dataset.v=v;e.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===v))}
function sqDupGo(){const c=clsById(T.cls),S=ses(T.act,T.cls),nom=(document.getElementById('sqn').value||'').trim()||'Évaluation finale · '+ACTS[T.act].nom,val=+document.getElementById('sqv').dataset.v||0,hn=+document.getElementById('sqh').dataset.v?1:0;
 people(c).forEach(p=>sqCopy(p.k,val));put(sqId(T.act,T.cls),{nom,d:S.date||today(),hn,at:Date.now()});
 document.querySelectorAll('.mdl').forEach(x=>x.remove());T.sq=true;saveT();render();sqPublish();toast('Évaluation de séquence créée à partir du CCF')}
function sqValSet(k,d){upd(svId(T.act,T.cls,k),{},o=>{o.val=Math.max(-5,Math.min(5,(+o.val||0)+d))});render();sqPublish()}
function sqValAll(){const d=modal(`<h3>Valoriser toute la classe</h3><p class="mut sm">Ajoute (ou retire) le même nombre de points à chaque élève, en plus de sa valorisation actuelle.</p>
 <div class="row wrapf" style="margin:12px 0;justify-content:center"><button class="b" onclick="sqStep('sqa',-.5)">−</button><b class="big" id="sqa" data-v="0" style="min-width:70px;text-align:center">0</b><button class="b" onclick="sqStep('sqa',.5)">+</button></div>
 <div class="row end"><button class="b" data-x>Annuler</button><button class="b p" onclick="sqValAllGo()">Appliquer</button></div>`)}
function sqValAllGo(){const v=+document.getElementById('sqa').dataset.v||0,c=clsById(T.cls);if(v)people(c).forEach(p=>{if(get(svId(T.act,T.cls,p.k)))upd(svId(T.act,T.cls,p.k),{},o=>{o.val=Math.max(-5,Math.min(5,(+o.val||0)+v))})});
 document.querySelectorAll('.mdl').forEach(x=>x.remove());render();sqPublish()}
function sqReset(k){sqAsk('Reprendre les degrés et la note du CCF pour cet élève ? Tes modifications sur sa copie sont perdues.','Reprendre le CCF').then(ok=>{if(!ok)return;sqCopy(k,0);render();sqPublish()})}
function sqHn(v){upd(sqId(T.act,T.cls),{},o=>{o.hn=v?1:0});render();sqPublish();toast(v?'Hors notes : la note ne compte pas dans le carnet':'La note compte dans le carnet de notes')}
function sqNom(){const Q=sqOf(T.act,T.cls);if(!Q)return;modal(`<h3>Nom et date</h3><label>Nom de l'évaluation<input id="sqn" value="${esc(Q.nom)}"></label><label>Date<input type="date" id="sqd" value="${esc(Q.d||today())}"></label>
 <div class="row end" style="margin-top:12px"><button class="b" data-x>Annuler</button><button class="b p" onclick="upd(sqId(T.act,T.cls),{},o=>{o.nom=(document.getElementById('sqn').value||'').trim()||o.nom;o.d=document.getElementById('sqd').value||o.d});document.querySelectorAll('.mdl').forEach(x=>x.remove());render();sqPublish()">Enregistrer</button></div>`)}
function sqAsk(t,titre){return window.epsConfirm?epsConfirm(t,{titre}):Promise.resolve(confirm(t))}
function sqSuppr(){sqAsk('L\'évaluation de séquence est effacée (degrés modifiés, valorisations) et retirée du carnet de notes. Le CCF ne change pas.','Supprimer l\'évaluation de séquence ?').then(ok=>{if(!ok)return;const c=clsById(T.cls);
 people(c).forEach(p=>{if(get(svId(T.act,T.cls,p.k)))del(svId(T.act,T.cls,p.k))});del(sqId(T.act,T.cls));sqPublish(true);render();toast('Évaluation de séquence supprimée')})}
function sqPronote(){if(!window.EPSR||!EPSR.pronote)return toast('Indisponible');const c=clsById(T.cls),P=proto(T.act,ses(T.act,T.cls).voie),Q=sqOf(T.act,T.cls),R0=sqRows(c,P);cgPick(c,(o,K)=>{const R=K?R0.filter(r=>K[r.p.k]):R0;
 EPSR.pronote({app:'ccf',classe:o.nom,titre:Q.nom,color:COL,cols:[{t:'Séquence /20'},{t:'CCF /20'},{t:'Valorisation'}],
  rows:R.map(r=>({nom:r.p.nom,prenom:r.p.prenom,st:r.sv.st==='abs'?'ABS':r.sv.st==='disp'?'DISP':'',v:[r.tot,r.ev.st?null:r.Nc.tot,+r.sv.val||0]}))})})}

/* ---------- carnet de notes (eps-ref.js) : un relevé par classe, rangé dans l'activité ---------- */
let sqPubT=0;
function sqPublish(now){clearTimeout(sqPubT);const act=T.act,cls=T.cls;sqPubT=setTimeout(()=>sqPubDo(act,cls),now?0:900)}
async function sqPubDo(act,cls){try{if(!window.EPSREF)await loadScript('../eps-ref.js');const R=window.EPSREF;if(!R||!R.put||!R.annee)return;
 const c=clsById(cls),A=ACTS[act];if(!c||!A)return;const S=ses(act,cls),P=proto(act,S.voie),Q=sqOf(act,cls);
 /* classe réunie : un relevé par classe d'origine dans le carnet */
 clsParts(c).forEach(g=>{const id='sn|'+R.annee()+'|'+act+'|'+R.ck(g.nom)+'|ccfseq',old=R.one(id),GK={};people(g).forEach(p=>GK[p.k]=1);
 if(!Q||!P){if(old)R.del(id);return}
 const crit=P.fin.afl.map(a=>({id:a.id,nom:String(a.decl||a.code).slice(0,160),afl:a.code,max:+a.pts||1})).concat(P.fil.retenus.map(x=>{const a=aflFil(P,x)||{};return {id:x,nom:String(a.decl||a.code||x).slice(0,160),afl:a.code||x,max:P.fil.pts/2}})),el={};
 people(c).filter(p=>GK[p.k]).forEach(p=>{const sv=svRaw(act,cls,p.k),ix=ixOf(act,cls,p.k);if(!get(svId(act,cls,p.k)))return;const N=notes(P,sv,ix),o={n:p.full,p:{},a:{}};
  if(sv.st){o.st=sv.st==='disp'?'disp':'abs'}else{P.fin.afl.forEach(a=>{const x=(sv.fin||{})[a.id];if(x&&x.d!=null){const g=a.deg[x.d],v=finV(a,x);o.p[a.id]=[x.d,g&&g.max>g.min?Math.round((v-g.min)/(g.max-g.min)*100)/100:.5]}});
   P.fil.retenus.forEach(x=>{const y=(sv.fil||{})[x];if(y&&y.d!=null)o.p[x]=[y.d,.5]});const t=sqTot(N,sv);if(t!=null)o.nt=t;else if(!Object.keys(o.p).length)return}
  el[R.nk(p.full)]=o});
 if(!Object.keys(el).length){if(old)R.del(id);return}
 const it={id,k:'sn',an:R.annee(),app:act,nom:A.nom+' · '+Q.nom,ca:String(P.ca||''),color:A.color,cls:g.nom,voie:S.voie,gv:'ccf',d0:Q.d||today(),d:Q.d||today(),crit,el,ev:'ccfseq'};if(Q.hn)it.hn=1;if(/^D[ÉE]MO/i.test(g.nom))it.demo=1;
 R.put(it)});try{window.EPSD&&EPSD.syncSoon&&EPSD.syncSoon()}catch(e){}}catch(e){console.warn(e)}}
