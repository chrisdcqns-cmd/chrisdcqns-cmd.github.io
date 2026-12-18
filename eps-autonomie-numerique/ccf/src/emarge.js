/* ================== ✍ PRÉSENCE : feuille d'émargement du CCF (14/12/2026, demande de l'enseignant) ==================
   « À la deuxième page du procès-verbal, une feuille d'émargement avec le nom, le prénom des élèves. On clique sur une case vide, on rentre
   l'élève, la date est celle d'aujourd'hui ; dans les cases « réception de la convocation » et « présence », l'élève signe avec son doigt
   dans une fenêtre, valide, puis fait de même pour la deuxième case. Ça doit s'enregistrer à chaque saisie : c'est un document officiel
   que je vais imprimer. » Onglet « ✍ Présence » de l'espace enseignant (eps-shell.js, C.tabs.pres).
   Données : une ligne = un élément 'em:<act>:<classe>:<ligne>' = {rid, n (ordre), k (clé de l'élève, '' hors liste), nom, prenom, cl (classe
   d'origine), d (date AAAA-MM-JJ), cv / pr = {p: tracé SVG (repère 600 × 200), t} ou pr = {abs: 1, t}}. Un élément par ligne : la synchro ne
   dépasse jamais la taille d'une case, deux tablettes peuvent faire signer en même temps. Aucun nom d'élève dans l'identifiant.
   Chaque écriture est relue dans la mémoire de la tablette : si elle n'y est pas, la fenêtre de signature reste ouverte avec un message. */
const EM_W=600,EM_H=200,EM_F={cv:'réception de la convocation',pr:'présence'};
function emPre(act,cls){return 'em:'+act+':'+cls+':'}
/* 🛡 14/12/2026 (« la deuxième signature a pu échouer et disparaître malgré une validation de l'élève ; duplique la signature ») :
   chaque signature est écrite deux fois : dans la ligne (em:) et dans une copie à part (sg:<act>:<cls>:<rid>:<cv|pr>), jamais modifiée ensuite ; + une copie locale (ccf.sig.bak).
   Effacement voulu (changement d'élève, absent retiré, refaire) = marque datée x.cvX / x.prX. À la lecture, une signature absente de la ligne revient de sa copie si aucun effacement plus récent.
   Entre tablettes, emMerge garde, case par case, l'événement le plus récent (signature ou effacement) : une ligne périmée ne peut plus effacer une signature. */
function sgId(act,cls,rid,f){return 'sg:'+act+':'+cls+':'+rid+':'+f}
function emBak(id,v){try{const K='ccf.sig.bak',L=JSON.parse(localStorage.getItem(K)||'[]');L.push([id,v]);while(L.length>600)L.shift();localStorage.setItem(K,JSON.stringify(L))}catch(e){}}
function emBakGet(id){try{const L=JSON.parse(localStorage.getItem('ccf.sig.bak')||'[]');for(let i=L.length-1;i>=0;i--)if(L[i][0]===id)return L[i][1]}catch(e){}return null}
function emFix(r,act,cls){if(!r||!r.rid)return r;let o=r;['cv','pr'].forEach(f=>{if(o[f])return;const id=sgId(act,cls,r.rid,f),c=get(id)||emBakGet(id);if(c&&(c.p||c.abs)&&(+c.t||0)>(+o[f+'X']||0)){if(o===r)o=Object.assign({},r);o[f]=c.abs?{abs:1,t:c.t}:{p:c.p,t:c.t};o._rest=1}});return o}
function emCopy(rid,f,v){const id=sgId(T.act,T.cls,rid,f);try{put(id,Object.assign({rid,f},v))}catch(e){}emBak(id,v)}
function emMerge(cur,o){if(!cur||!o||!cur.rid||cur.rid!==o.rid||cur.f||o.f)return null;const nw=(+o.u||0)>=(+cur.u||0)?o:cur,M=clone(nw);
 ['cv','pr'].forEach(f=>{let best=null,bt=-1;[cur,o].forEach(x=>{const v=x[f],tv=v?(+v.t||1):-1,tx=+x[f+'X']||-1;if(tv>bt){bt=tv;best={v}}if(tx>bt){bt=tx;best={x:tx}}});
  delete M[f];delete M[f+'X'];if(best&&best.v)M[f]=best.v;else if(best&&best.x)M[f+'X']=best.x});return M}
function emRows(act,cls){return items(emPre(act,cls)).filter(r=>r&&r.rid).map(r=>emFix(r,act,cls)).sort((a,b)=>(a.n||0)-(b.n||0)||String(a.rid).localeCompare(String(b.rid)))}
function emRow(rid){return emFix(get(emPre(T.act,T.cls)+rid),T.act,T.cls)}
/* écriture vérifiée : relue dans localStorage (ce que retrouvera la tablette après un redémarrage) */
function emSave(rid,f){const id=emPre(T.act,T.cls)+rid;let o=null;try{o=upd(id,{rid,n:Date.now()},f)}catch(e){}
 let ok=false;try{const R=JSON.parse(localStorage.getItem(KEY)||'null'),x=R&&R.items&&R.items[id];ok=!!x&&!!o&&JSON.stringify(Object.assign({},x,{u:0}))===JSON.stringify(Object.assign({},o,{u:0}))}catch(e){}
 return ok}
function emSessLab(){const d=new Date();return String(d.getMonth()>=8?d.getFullYear()+1:d.getFullYear())}
function emClsOf(c,k){if(c&&c.parts&&k){const M=partMap(c);if(M[k])return M[k]}return c?c.nom:''}
function emNom(r){return [r.nom,r.prenom].filter(Boolean).join(' ')||'?'}
/* tracé → SVG */
function emSvg(p,cls){return `<svg class="${cls||'emsv'}" viewBox="0 0 ${EM_W} ${EM_H}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg"><path d="${esc(p||'')}" fill="none" stroke="#14171C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
function emWhen(t){if(!t)return'';const d=new Date(t);return d.toLocaleDateString('fr-FR')+' à '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
function emCell(r,f){const v=r&&r[f];if(v&&v.abs)return '<span class="emab">ABSENT(E)</span>';if(v&&v.p)return emSvg(v.p);return '<span class="emph">✍ Signer</span>'}

/* ---------- écran ---------- */
/* ⬇ 14/12/2026 (« si je t'envoie un tableau, pourras-tu exporter les signatures dans les cases ? ») : fichier .json (élèves, dates, signatures en SVG 600 × 200) à joindre avec le tableau à remplir */
function emSvg(p){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 200" width="600" height="200"><path d="'+p+'" fill="none" stroke="#14171C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
function emExport(){const c=clsById(T.cls);if(!c)return;const S=ses(T.act,c.id),sg=v=>v&&v.p?{svg:emSvg(v.p),heure:new Date(+v.t).toLocaleString('fr-FR')}:v&&v.abs?'absent(e)':null;
 const D={ccf:ACTS[T.act].nom,voie:VOIES[S.voie]||'',classe:c.nom,exporte:new Date().toLocaleString('fr-FR'),lignes:emRows(T.act,c.id).filter(r=>r.nom||r.prenom).sort((a,b)=>emNom(a).localeCompare(emNom(b),'fr')).map(r=>({nom:r.nom||'',prenom:r.prenom||'',classe:emClsOf(c,r.k),date:dFR(r.d),convocation:sg(r.cv),presence:sg(r.pr)}))};
 download(new Blob([JSON.stringify(D,null,1)],{type:'application/json'}),'Emargement '+c.nom.replace(/[^A-Za-z0-9 _-]/g,'')+' '+today()+'.json');toast('⬇ Fichier des signatures enregistré')}
function presScreen(m){const c=needCls(m,'✍ Présence');if(!c)return;const S=ses(T.act,c.id),A=ACTS[T.act],R=emRows(T.act,c.id),L=people(c);
 R.filter(r=>r._rest).forEach(r=>{try{upd(emPre(T.act,c.id)+r.rid,{},x=>{['cv','pr'].forEach(f=>{if(!x[f]&&r[f])x[f]=r[f]})})}catch(e){}});/* signature revenue de sa copie : réécrite dans la ligne */
 const n=Math.max(L.length,R.length+1,10),nbCv=R.filter(r=>r.cv&&r.cv.p).length,nbPr=R.filter(r=>r.pr&&r.pr.p).length,nbAb=R.filter(r=>r.pr&&r.pr.abs).length;
 const reste=L.filter(p=>!R.some(r=>r.k===p.k)).length,pend=Object.keys(DB.pend||{}).filter(k=>k.indexOf(emPre(T.act,c.id))===0).length;
 let sh=false;try{sh=!!(window.EPSD&&EPSD.shared&&EPSD.shared())}catch(e){}
 const etat=`<span class="emok">✓ Enregistré sur la tablette</span>`+(sh?(pend?` <span class="emwt">☁ ${pend} ligne${pend>1?'s':''} en attente d'envoi</span>`:` <span class="emok">☁ Sauvegardé en ligne</span>`):'');
 let rows='';for(let i=0;i<n;i++){const r=R[i],rid=r?r.rid:'';
  rows+=`<tr class="${r?'':'emv'}" data-rid="${esc(rid)}"><td class="emno">${i+1}</td><td class="emn" data-emt="nom">${r?esc(r.nom||''):'<span class="emph">＋ Élève</span>'}</td><td class="emn" data-emt="nom">${r?esc(r.prenom||''):''}</td><td class="emd">${r?esc(dFR(r.d)):''}</td><td class="ems" data-emt="cv">${emCell(r,'cv')}</td><td class="ems" data-emt="pr">${emCell(r,'pr')}</td></tr>`}
 m.innerHTML=`<div class="wrap emw" data-eps-nolp><span data-eps-ownundo class="on" hidden></span><div class="noprint"><h2 class="h2">✍ Présence · feuille d'émargement</h2>${clsChips()}
 <p class="mut sm">CCF ${esc(A.nom)} · ${esc(VOIES[S.voie]||'')} · ${esc(c.nom)}${c.parts?' ('+clsParts(c).map(o=>esc(o.nom)).join(' + ')+')':''} · touche une case vide : l'élève, puis les signatures au doigt.</p>
 <div class="emtb"><div class="emst">${etat}<span class="mut sm"> · ${R.length} élève${R.length>1?'s':''} · convocation ${nbCv} · présence ${nbPr}${nbAb?' · absents '+nbAb:''}</span></div>
 <div class="row">${reste?`<button class="b s" onclick="emFill()">＋ Toute la classe (${reste})</button>`:''}<button class="b s" onclick="clsManual('${c.parts?'':c.id}')">✍ ${L.length?'Compléter la liste':'Saisir la liste'}</button><button class="b s" onclick="emExport()">⬇ Signatures (fichier)</button><button class="b s p" onclick="emPrint()">🖨 Imprimer</button></div></div>
 <div class="emtw"><table class="emt" data-eps-nosort data-eps-nofreeze><thead><tr><th class="emno">N°</th><th>NOM</th><th>Prénom</th><th class="emd">Date</th><th class="ems">Émargement<br><small>réception de la convocation</small></th><th class="ems">Émargement<br><small>présence</small></th></tr></thead><tbody>${rows}</tbody></table></div></div>
 <div id="prdocs" class="emprint"></div></div>`;
 m.querySelector('.emt tbody').addEventListener('click',e=>{const td=e.target.closest('[data-emt]');if(!td)return;const tr=td.closest('tr');emTap(tr.dataset.rid||'',td.dataset.emt)})}

function emTap(rid,what){if(!rid){emPick(null,k=>{if(what!=='nom'&&k)emSign(k,what)});return}
 const r=emRow(rid);if(!r)return render();if(what==='nom')return emMenu(rid);const v=r[what];if(v&&(v.p||v.abs))return emShow(rid,what);emSign(rid,what)}

/* ---------- choix de l'élève (tuiles, sans clavier) ---------- */
function emPick(rid,cb){const c=clsById(T.cls);if(!c)return;const R=emRows(T.act,c.id),used=R.filter(r=>r.rid!==rid).map(r=>r.k).filter(Boolean);
 const so=(a,b)=>(a.nom||a.full).localeCompare(b.nom||b.full,'fr')||(a.prenom||'').localeCompare(b.prenom||'','fr');
 const L=people(c).filter(p=>!used.includes(p.k)).sort(so),G={};L.forEach(p=>{const g=c.parts?emClsOf(c,p.k):'';(G[g]=G[g]||[]).push(p)});
 const tiles=Object.keys(G).sort((a,b)=>a.localeCompare(b,'fr')).map(g=>(g?`<h4 class="emg">${esc(g)}</h4>`:'')+`<div class="empk">${G[g].map(p=>`<button class="emp" data-k="${esc(p.k)}"><b>${esc(p.nom||p.full)}</b><span>${esc(p.prenom||'')}</span></button>`).join('')}</div>`).join('');
 const d=modal(`<div class="emhd"><h3>${rid?'Changer d\'élève':'Choisis l\'élève'}</h3><button class="b s" data-x>Annuler</button></div>
  ${L.length?tiles:'<p class="mut">Tous les élèves de la liste sont déjà sur la feuille.</p>'}
  <details class="emhl"><summary>Élève absent de la liste</summary><div class="row wrapf"><input id="emN" placeholder="NOM" autocomplete="off"><input id="emP" placeholder="Prénom" autocomplete="off"><button class="b s p" data-hl>Ajouter</button></div></details>`,{wide:1,lock:1});
 d.classList.add('emm');d.setAttribute('data-eps-nolp','');
 const done=(o)=>{const id=rid||('r'+uid()),ok=emSave(id,x=>{if(rid&&(x.k!==o.k||x.nom!==o.nom||x.prenom!==o.prenom)){delete x.cv;delete x.pr;x.cvX=x.prX=Date.now()}Object.assign(x,o);x.rid=id;if(!x.n)x.n=Date.now();if(!x.d)x.d=today()});
  if(!ok){emFail(d);return}d.remove();render();if(cb)cb(id)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){const p=people(c).find(x=>x.k===b.dataset.k);if(p)done({k:p.k,nom:p.nom||p.full,prenom:p.prenom||'',cl:emClsOf(c,p.k)});return}
  if(e.target.closest('[data-hl]')){const N=d.querySelector('#emN').value.trim(),P=d.querySelector('#emP').value.trim();if(!N&&!P){toast('Écris le nom de l\'élève');return}done({k:'',nom:N.toUpperCase(),prenom:P,cl:c.parts?'':c.nom})}})}
function emFail(d){let x=d.querySelector('.emerr');if(!x){x=document.createElement('p');x.className='emerr';d.querySelector('.mdl-b').appendChild(x)}
 x.textContent='⚠ Pas enregistré : la mémoire de la tablette est pleine ou bloquée. Ne ferme pas cette fenêtre et préviens l\'enseignant.';beep(2)}

/* ---------- ligne déjà remplie : changer d'élève, retirer ---------- */
function emMenu(rid){const r=emRow(rid);if(!r)return;const sig=!!((r.cv&&r.cv.p)||(r.pr&&(r.pr.p||r.pr.abs)));
 const d=modal(`<h3>${esc(emNom(r))}</h3><p class="mut sm">${esc(r.cl||'')} · ${esc(dFR(r.d))}${sig?' · déjà signé':''}</p>
  <div class="emmn"><button class="b" data-ch>Changer d'élève</button><button class="b" data-rm>Retirer cette ligne</button><button class="b" data-x>Fermer</button></div>`,{lock:1});
 d.classList.add('emm');d.setAttribute('data-eps-nolp','');
 d.addEventListener('click',e=>{if(e.target.closest('[data-ch]')){if(sig&&!confirm('Les signatures de '+emNom(r)+' seront effacées de cette ligne. Changer d\'élève ?'))return;d.remove();emPick(rid)}
  if(e.target.closest('[data-rm]')){if(!confirm('Retirer '+emNom(r)+' de la feuille d\'émargement'+(sig?', avec ses signatures':'')+' ?'))return;del(emPre(T.act,T.cls)+rid);d.remove();render()}})}

/* ---------- ＋ toute la classe (ordre alphabétique) ---------- */
function emFill(){const c=clsById(T.cls);if(!c)return;const R=emRows(T.act,c.id),used=R.map(r=>r.k),t0=Date.now();
 const L=people(c).filter(p=>!used.includes(p.k)).sort((a,b)=>(a.nom||a.full).localeCompare(b.nom||b.full,'fr')||(a.prenom||'').localeCompare(b.prenom||'','fr'));
 let bad=0;L.forEach((p,i)=>{const id='r'+uid()+i;if(!emSave(id,x=>{Object.assign(x,{rid:id,n:t0+i,k:p.k,nom:p.nom||p.full,prenom:p.prenom||'',cl:emClsOf(c,p.k),d:today()})}))bad++});
 render();if(bad)alert('⚠ '+bad+' ligne(s) non enregistrée(s) : la mémoire de la tablette est pleine.');else toast(L.length+' élève'+(L.length>1?'s':'')+' ajouté'+(L.length>1?'s':''))}

/* ---------- signature au doigt ---------- */
function emSign(rid,f){const r=emRow(rid);if(!r)return;document.querySelectorAll('.mdl.emm').forEach(x=>x.remove());
 const d=modal(`<div class="emsg"><div class="emhd"><div><small>Émargement · ${esc(EM_F[f])}</small><b>${esc(emNom(r))}</b></div><span class="mut">${esc(dFR(r.d||today()))}</span></div>
  <div class="emc"><canvas></canvas><div class="eml"></div><div class="emi">Signe ici avec ton doigt</div></div>
  <div class="emba">${f==='pr'?'<button class="b s" data-ab>Absent(e)</button>':'<span></span>'}<div class="row"><button class="b" data-cl>Effacer</button><button class="b" data-x>Annuler</button><button class="b p" data-ok disabled>✓ Valider la signature</button></div></div></div>`,{wide:1,lock:1});
 d.classList.add('emm','emsm');d.setAttribute('data-eps-nolp','');
 const cv=d.querySelector('canvas'),box=d.querySelector('.emc'),ok=d.querySelector('[data-ok]'),hint=d.querySelector('.emi'),ctx=cv.getContext('2d');
 let SK=[],cur=null,pid=null,ink=0,sc=1;
 const size=()=>{const b=box.getBoundingClientRect(),dpr=Math.max(1,window.devicePixelRatio||1);if(!b.width)return;cv.width=Math.round(b.width*dpr);cv.height=Math.round(b.height*dpr);sc=b.width/EM_W;ctx.setTransform(dpr*sc,0,0,dpr*sc,0,0);draw()};
 const stroke=pts=>{ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#14171C';ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);if(pts.length===1)ctx.lineTo(pts[0][0]+.1,pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.stroke()};
 const draw=()=>{ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.restore();SK.forEach(stroke)};
 const pos=e=>{const b=cv.getBoundingClientRect();return [Math.max(0,Math.min(EM_W,(e.clientX-b.left)/b.width*EM_W)),Math.max(0,Math.min(EM_H,(e.clientY-b.top)/b.height*EM_H))]};
 const state=()=>{ok.disabled=ink<40;hint.style.display=SK.length?'none':''};
 cv.addEventListener('pointerdown',e=>{if(pid!==null)return;e.preventDefault();pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(x){}cur=[pos(e)];SK.push(cur);draw();state()});
 cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!cur)return;e.preventDefault();const E=e.getCoalescedEvents?e.getCoalescedEvents():[e];(E.length?E:[e]).forEach(ev=>{const p=pos(ev),l=cur[cur.length-1],dd=Math.hypot(p[0]-l[0],p[1]-l[1]);if(dd>=1.5){cur.push(p);ink+=dd;ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle='#14171C';ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(p[0],p[1]);ctx.stroke()}});state()});
 const end=e=>{if(e.pointerId!==pid)return;pid=null;cur=null;state()};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});cv.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
 const ro=window.ResizeObserver?new ResizeObserver(size):null;if(ro)ro.observe(box);else addEventListener('resize',size);requestAnimationFrame(size);
 const close=()=>{if(ro)ro.disconnect();d.remove();render()};
 d.addEventListener('click',e=>{if(e.target.closest('[data-cl]')){SK=[];ink=0;draw();state();return}if(e.target.closest('[data-x]')){if(ro)ro.disconnect();setTimeout(render,0);return}
  if(e.target.closest('[data-ab]')){if(!confirm(emNom(r)+' absent(e) au CCF ?'))return;const va={abs:1,t:Date.now()};if(!emSave(rid,x=>{x.pr=va;delete x.prX})){emFail(d);return}emCopy(rid,'pr',va);close();return}
  if(e.target.closest('[data-ok]')){if(ink<40)return;const p=emPath(SK),v={p,t:Date.now()};emCopy(rid,f,v);if(!emSave(rid,x=>{x[f]=v;delete x[f+'X'];if(!x.d)x.d=today()})){emFail(d);return}close();toast('✓ Signature enregistrée')}})}
/* tracé : nombres entiers dans le repère 600 × 200, un « M » par trait */
function emPath(SK){return SK.filter(s=>s.length).map(s=>{const R=v=>Math.round(v);let t='M'+R(s[0][0])+' '+R(s[0][1]);if(s.length===1)return t+'h1';let lx=R(s[0][0]),ly=R(s[0][1]),q=[];
 for(let i=1;i<s.length;i++){const x=R(s[i][0]),y=R(s[i][1]);if(x===lx&&y===ly)continue;q.push(x+' '+y);lx=x;ly=y}return q.length?t+'L'+q.join(' '):t+'h1'}).join('')}

/* ---------- case déjà signée : voir, refaire ---------- */
function emShow(rid,f){const r=emRow(rid);if(!r)return;const v=r[f]||{};
 const d=modal(`<div class="emhd"><div><small>Émargement · ${esc(EM_F[f])}</small><h3>${esc(emNom(r))}</h3></div></div>
  ${v.abs?'<p class="emab big">ABSENT(E) au CCF</p>':`<div class="emvw">${emSvg(v.p,'emsv')}</div>`}<p class="mut sm">${v.abs?'Marqué':'Signé'} le ${esc(emWhen(v.t))}</p>
  <div class="emmn"><button class="b" data-re>${v.abs?'Annuler l\'absence':'Refaire la signature'}</button><button class="b p" data-x>Fermer</button></div>`,{wide:1,lock:1});
 d.classList.add('emm');d.setAttribute('data-eps-nolp','');
 d.addEventListener('click',e=>{if(!e.target.closest('[data-re]'))return;if(!confirm(v.abs?'Annuler l\'absence de '+emNom(r)+' ?':'Effacer la signature de '+emNom(r)+' pour la refaire ?'))return;
  if(v.abs){if(!emSave(rid,x=>{delete x.pr;x.prX=Date.now()})){emFail(d);return}d.remove();render();return}d.remove();emSign(rid,f)})}

/* ---------- 🖨 impression (classe réunie : toute la feuille ou une classe) ---------- */
function emPrint(){const c=clsById(T.cls);if(!c)return;const go=sel=>{const m=$('#prdocs');if(!m)return;m.innerHTML=pdEmarg(c,ses(T.act,c.id),proto(T.act,ses(T.act,c.id).voie),sel);
  document.documentElement.classList.add('prt');setTimeout(()=>{window.print();setTimeout(()=>document.documentElement.classList.remove('prt'),800)},150)};
 if(!c.parts)return go('');
 const P=clsParts(c),d=modal(`<h3>Imprimer la feuille</h3><p class="mut sm">${esc(c.nom)} réunit ${P.map(o=>esc(o.nom)).join(' et ')}.</p><div class="emmn"><button class="b p" data-s="*">Une feuille par classe</button>${P.map(o=>`<button class="b" data-s="${esc(o.nom)}">${esc(o.nom)} seulement</button>`).join('')}<button class="b" data-s="">Toute la feuille ensemble</button><button class="b" data-x>Annuler</button></div>`,{lock:1});
 d.classList.add('emm');d.setAttribute('data-eps-nolp','');d.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;d.remove();go(b.dataset.s)})}
/* document papier : sel = '' (toute la feuille), '*' (une page par classe d'origine) ou le nom d'une classe */
function pdEmarg(c,S,P,sel){/* papier : élèves par ordre alphabétique (NOM, prénom) ; à l'écran, l'ordre d'arrivée */const R=emRows(T.act,c.id).slice().sort((a,b)=>String(a.nom||'').localeCompare(String(b.nom||''),'fr')||String(a.prenom||'').localeCompare(String(b.prenom||''),'fr')),A=ACTS[T.act];let rg={};try{rg=window.EPSR?EPSR.get():{}}catch(e){}
 const voie=S.voie==='gt'?'Baccalauréat général et technologique':S.voie==='cap'||/CAP/i.test(c.nom)?'CAP':'Baccalauréat professionnel';
 const one=(nom,L)=>{const n=Math.max(L.length+2,12);let tr='';for(let i=0;i<n;i++){const r=L[i];tr+=`<tr><td class="c">${i+1}</td><td>${r?esc(r.nom||''):''}</td><td>${r?esc(r.prenom||''):''}</td><td class="c">${r?esc(dFR(r.d)):''}</td><td class="sg">${r&&r.cv&&r.cv.p?emSvg(r.cv.p,'emps'):''}</td><td class="sg">${r&&r.pr?(r.pr.abs?'<b>ABSENT(E)</b>':r.pr.p?emSvg(r.pr.p,'emps'):''):''}</td></tr>`}
  const L2=[['Établissement',rg.etab||(P&&P.etab)||''],['Diplôme',voie],['Session',emSessLab()],['Activité',(P&&P.apsa||A.nom)+(P&&P.ca?' ('+P.ca+')':'')],['Classe',nom],['Enseignant',rg.prof||''],['Date de l\'épreuve',dFR(S.date&&S.date<=today()?S.date:(L[0]&&L[0].d)||today())]];
  return `<section class="pdoc emdoc"><div class="emti">FEUILLE D'ÉMARGEMENT</div><div class="emst2">Épreuve d'éducation physique et sportive en contrôle en cours de formation (CCF)</div>
  <table class="emin" data-eps-nosort data-eps-nofreeze>${[0,2,4,6].map(i=>`<tr><th>${esc(L2[i][0])}</th><td>${esc(L2[i][1])}</td>${L2[i+1]?`<th>${esc(L2[i+1][0])}</th><td>${esc(L2[i+1][1])}</td>`:'<th></th><td></td>'}</tr>`).join('')}</table>
  <table class="ptb emg2" data-eps-nosort data-eps-nofreeze><thead><tr><th class="c">N°</th><th>NOM</th><th>Prénom</th><th class="c">Date</th><th class="c">Émargement<br>réception de la convocation</th><th class="c">Émargement<br>présence</th></tr></thead><tbody>${tr}</tbody></table></section>`};
 if(c.parts&&sel==='*')return clsParts(c).map(o=>one(o.nom,R.filter(r=>r.cl===o.nom))).join('');
 if(c.parts&&sel)return one(sel,R.filter(r=>r.cl===sel));
 return one(c.parts?clsParts(c).map(o=>o.nom).join(' + '):c.nom,R)}

/* ✍ Liste saisie à la main (18/12/2026, demande de l'enseignant : « laisse-moi la possibilité de rentrer à la main la liste des élèves », CCF basket des CAP) :
   la classe va dans les listes communes (eps.lists.v1, synchronisées entre tablettes, visibles dans toutes les applis), comme une classe importée.
   clsManual() = nouvelle classe ; clsManual(id) = compléter une classe existante. NOM + Prénom, « Ajouter » (ou Entrée) passe à l'élève suivant ;
   « Coller une liste » : une ligne par élève (NOM Prénom ou Prénom NOM : les mots en MAJUSCULES sont le nom). Rien n'est enregistré avant « Enregistrer la liste ». */
function clsMSplit(t){const w=String(t).replace(/[\t;,]+/g,' ').replace(/\s+/g,' ').trim().split(' ');if(!w[0])return null;const up=x=>x.length>1&&x===x.toUpperCase()&&x!==x.toLowerCase();
 let i=0;while(i<w.length-1&&up(w[i]))i++;if(i>0)return {nom:w.slice(0,i).join(' '),prenom:w.slice(i).join(' ')};
 let j=w.length;while(j>1&&up(w[j-1]))j--;if(j<w.length)return {prenom:w.slice(0,j).join(' '),nom:w.slice(j).join(' ')};
 return w.length===1?{nom:w[0],prenom:''}:{nom:w.slice(1).join(' '),prenom:w[0]}}
const capW=s=>String(s||'').toLowerCase().replace(/(^|[\s'-])(\S)/g,(m,a,b)=>a+b.toUpperCase());
function clsMId(n){let h=5381;const t=String(n).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return 'n'+(h>>>0).toString(36)}
function clsManual(id){let LL;try{LL=JSON.parse(localStorage.getItem('eps.lists.v1')||'null')}catch(e){}if(!LL||!LL.items)LL={items:{},pend:{},since:0,app:{}};
 const old=id?LL.items[id]:null,nk=s=>EPSL.nkey(s),have=old?people(old).map(p=>p.k):[],N=[];
 const d=modal(`<div class="emhd"><h3>${old?'Compléter la liste · '+esc(old.nom):'Nouvelle classe saisie à la main'}</h3><button class="b s" data-x>Annuler</button></div>
  ${old?'':`<label class="lab">Nom de la classe (comme dans Pronote, ex. CAP2 MBC)</label><input id="cmN" autocomplete="off">`}
  <p class="lab">Élèves${old?` (déjà ${have.length} dans la liste)`:''}</p><div class="row wrapf"><input id="cmA" placeholder="NOM" autocomplete="off"><input id="cmB" placeholder="Prénom" autocomplete="off"><button class="b p" data-add>＋ Ajouter</button></div>
  <div id="cmL" class="chips"></div>
  <label class="b s p cmf">📄 Importer un fichier (export Pronote .csv, Excel)<input type="file" id="cmF" accept=".csv,.txt,.xlsx,.xls,.ods" hidden></label>
  <details class="emhl"><summary>📋 Coller une liste (une ligne par élève)</summary><textarea id="cmT" rows="6" placeholder="DUPONT Léa&#10;MARTIN Hugo"></textarea><button class="b s" data-paste>Ajouter ces élèves</button></details>
  <div class="row end" style="margin-top:12px"><button class="b p" data-ok>✓ Enregistrer la liste</button></div>`,{wide:1,lock:1});
 d.classList.add('emm');d.setAttribute('data-eps-nolp','');
 const draw=()=>{d.querySelector('#cmL').innerHTML=N.map((p,i)=>`<button class="chip on" data-rm="${i}">${esc(p.nom)} ${esc(p.prenom)} ✕</button>`).join('')||'<span class="mut sm">Aucun élève ajouté pour l\'instant.</span>'};
 const add=p=>{if(!p||!(p.nom||p.prenom))return false;p={nom:String(p.nom||'').toUpperCase().trim(),prenom:capW(p.prenom).trim()};const k=nk(p.prenom+' '+p.nom);if(have.includes(k)||N.some(x=>nk(x.prenom+' '+x.nom)===k)){toast('Déjà dans la liste : '+p.nom+' '+p.prenom);return false}N.push(p);return true};
 draw();
 d.querySelector('#cmF').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;let rows;try{rows=await clsReadFile(f)}catch(x){toast('Impossible de lire ce fichier : enregistre-le en .csv');return}
  const X=clsParse(rows);let n=0;X.L.forEach(p=>{if(add(p))n++});draw();ev.target.value='';
  const cn=d.querySelector('#cmN');if(cn&&!cn.value.trim()&&X.cls)cn.value=X.cls;
  toast(n?n+' élève(s) ajouté(s) depuis le fichier'+(X.out?' · '+X.out+' sorti(s) de la classe écarté(s)':''):'Aucun élève trouvé dans ce fichier')};
 const one=()=>{const a=d.querySelector('#cmA'),b=d.querySelector('#cmB');if(!a.value.trim()&&!b.value.trim()){toast('Écris le nom de l\'élève');return}if(add({nom:a.value,prenom:b.value})){a.value='';b.value='';draw()}a.focus()};
 d.querySelector('#cmB').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();one()}});d.querySelector('#cmA').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();d.querySelector('#cmB').focus()}});
 d.addEventListener('click',e=>{if(e.target.closest('[data-add]'))return one();const r=e.target.closest('[data-rm]');if(r){N.splice(+r.dataset.rm,1);draw();return}
  if(e.target.closest('[data-paste]')){const ta=d.querySelector('#cmT');const R0=clsRows(ta.value);let n=0;clsParse(R0).L.forEach(p=>{if(add(p))n++});ta.value='';draw();toast(n+' élève(s) ajouté(s)');return}
  if(e.target.closest('[data-ok]')){let nom=old?old.nom:String((d.querySelector('#cmN')||{}).value||'').trim();if(!nom){toast('Écris le nom de la classe');return}if(!N.length){toast('Ajoute au moins un élève');return}
   LL=JSON.parse(localStorage.getItem('eps.lists.v1')||'null')||LL;LL.items=LL.items||{};LL.pend=LL.pend||{};let cid=id;
   if(!cid){const same=Object.values(LL.items).find(o=>o&&!o.del&&EPSL.norm(o.nom)===EPSL.norm(nom));cid=same?same.id:clsMId(nom);if(LL.items[cid]&&LL.items[cid].del)delete LL.items[cid]}
   const o=LL.items[cid]||{id:cid,nom,el:[],st:{},rm:[],ts:0};o.el=o.el||[];o.st=o.st||{};o.rm=(o.rm||[]);
   N.forEach(p=>{const f=(p.prenom+' '+p.nom).trim();o.el.push(f);o.st[nk(f)]=[p.prenom,p.nom];o.rm=o.rm.filter(x=>x!==nk(f))});o.ts=Date.now();LL.items[cid]=o;LL.pend[cid]=Date.now();
   try{localStorage.setItem('eps.lists.v1',JSON.stringify(LL))}catch(err){toast('Pas enregistré : mémoire de la tablette pleine');return}
   try{window.EPSD&&EPSD.syncSoon&&EPSD.syncSoon()}catch(err){}d.remove();toast('✓ '+N.length+' élève(s) enregistré(s) dans '+nom);
   const c=clsById(cid);if(c&&!ccfCls(c))T.all=true;go(T.view==='plan'?'cls':T.view,{cls:cid})}});
 setTimeout(()=>{const f=d.querySelector(old?'#cmA':'#cmN');if(f)f.focus()},50)}

/* 📄 18/12/2026 (« je n'arrive pas à importer la classe », export CSV de Pronote) : lecture d'un fichier dans la fenêtre de saisie de la liste.
   CSV (; , ou tabulation, champs entre guillemets, UTF-8 avec BOM ou Windows-1252) ou Excel (epsLoadXLSX). Colonnes reconnues : « Élèves » / « Nom » + « Prénom » /
   noms en 1re colonne ; « Classe » (proposée comme nom de classe) ; « Sortie » : élève sorti de la classe (date passée) écarté. Même lecture pour une liste collée. */
function clsRows(t){t=String(t||'').replace(/^\uFEFF/,'');const lines=t.split(/\r?\n/).filter(l=>l.trim());if(!lines.length)return[];
 const hd=lines[0],sep=(hd.match(/;/g)||[]).length?';':(hd.match(/\t/g)||[]).length?'\t':(hd.match(/,/g)||[]).length>1?',':null;
 if(!sep)return lines.map(l=>[l.trim()]);
 return lines.map(l=>{const o=[];let cur='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'){if(l[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"')q=true;else if(ch===sep){o.push(cur.trim());cur=''}else cur+=ch}o.push(cur.trim());return o})}
async function clsReadFile(f){const low=f.name.toLowerCase();
 if(/\.(csv|txt)$/.test(low)){const b=await f.arrayBuffer();let t=new TextDecoder('utf-8').decode(b);if(t.indexOf('\uFFFD')>=0)t=new TextDecoder('windows-1252').decode(b);return clsRows(t)}
 const X=await epsLoadXLSX(),wb=X.read(await f.arrayBuffer(),{type:'array'});return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''})}
function clsParse(rows){const nm=s=>EPSL.norm(s);rows=(rows||[]).map(r=>[].map.call(r||[],v=>String(v==null?'':v).trim())).filter(r=>r.some(Boolean));
 let h=-1,iN=-1,iP=-1,iF=-1,iC=-1,iS=-1;
 for(let r=0;r<Math.min(rows.length,12)&&h<0;r++){let a=-1,b=-1,f=-1,c=-1,s=-1;rows[r].forEach((x,j)=>{const n=nm(x);if(/^(nom|nom de famille|nom eleve|nom de l eleve)$/.test(n))a=j;else if(/^prenom/.test(n))b=j;else if(/^(eleve|eleves|nom prenom|prenom nom|nom et prenom|nom et prenoms|identite|nom complet)$/.test(n))f=j;else if(/^(classe|division|classe eleve)$/.test(n))c=j;else if(/^(sortie|date de sortie)$/.test(n))s=j});
  if(a>=0||b>=0||f>=0){h=r;iN=a;iP=b;iF=f;iC=c;iS=s}}
 const td=today(),dt=v=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(v||'');return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
 const L=[],C={};let out=0;
 rows.slice(h+1).forEach(r=>{if(iS>=0){const s=dt(r[iS]);if(s&&s<=td){out++;return}}let e=null;
  if(iN>=0||iP>=0){const a=iN>=0?r[iN]:'',b=iP>=0?r[iP]:'';e=a&&!b&&iP<0?clsMSplit(a):(a||b)?{nom:a,prenom:b}:null}else e=clsMSplit(iF>=0?r[iF]:r[0]);
  if(!e||!(e.nom||e.prenom)||/^(total|effectif)/i.test(e.nom+e.prenom))return;L.push(e);if(iC>=0&&r[iC])C[r[iC]]=(C[r[iC]]||0)+1});
 const cls=Object.keys(C).sort((a,b)=>C[b]-C[a])[0]||'';return {L,out,cls}}
