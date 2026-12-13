/* ================== 📎 DOCUMENT D'ORIGINE DU PROTOCOLE (13/12/2026) ==================
   Demande de l'enseignant : retrouver le protocole envoyé (PDF) pour le comparer avec celui de l'appli.
   - Fourni avec l'appli : ORIG[<act>-<voie>] (pages en images dans ccf/docs/, lisibles hors ligne, + le PDF).
   - Déposé par l'enseignant : base IndexedDB « eps-ccf-docs » de la tablette (trop lourd pour le partage entre tablettes) :
     {nom, at, pages:[images JPEG], blob} ; un PDF est mis en images à l'aide de pdf.js (chargé à la demande, comme dans OrienRun).
   - Écran plein : document d'origine à gauche, protocole de l'appli à droite (un seul des deux, au choix, sur un écran étroit). */
const ORIG={'esc-pro':{nom:'Protocole Escalade · Bac pro · Camille Claudel, Fourmies (session 2024)',pdf:'docs/esc-pro.pdf',pages:['docs/esc-pro-1.webp','docs/esc-pro-2.webp','docs/esc-pro-3.webp']}};
const ODB={p:null,open(){return this.p||(this.p=new Promise((res,rej)=>{try{const r=indexedDB.open('eps-ccf-docs',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))},
 tx(mode,f){return this.open().then(db=>new Promise(res=>{try{const q=f(db.transaction('d',mode).objectStore('d'));q.onsuccess=()=>res(q.result==null?null:q.result);q.onerror=()=>res(null)}catch(e){res(null)}}))},
 get(k){return this.tx('readonly',s=>s.get(k)).catch(()=>null)},set(k,v){return this.tx('readwrite',s=>s.put(v,k))},del(k){return this.tx('readwrite',s=>s.delete(k)).catch(()=>null)}};
async function origDoc(id){const L=await ODB.get(id);if(L&&(L.pages||[]).length||L&&L.blob)return Object.assign({local:1},L);const B=ORIG[id];return B?Object.assign({local:0},B):null}
let OV={id:'',v:'o',z:1,u:''};
async function origOpen(id){id=id||protoId(T.act,T.pv||ses(T.act,T.cls).voie||'pro');OV.id=id;const [act,voie]=id.split('-'),P=proto(act,voie),D=await origDoc(id);
 if(OV.u){try{URL.revokeObjectURL(OV.u)}catch(e){}OV.u=''}
 const pdf=D&&(D.blob?(OV.u=URL.createObjectURL(D.blob)):D.pdf);
 let o=document.getElementById('ccf-orig');if(!o){o=document.createElement('div');o.id='ccf-orig';document.body.appendChild(o)}
 o.dataset.v=OV.v;o.style.setProperty('--oz',OV.z);
 o.innerHTML=`<div class="oh"><b style="flex:1;min-width:200px">📎 Document d'origine · ${esc(actNom(act))} · ${esc(VOIES[voie]||'')}<small>${D?esc(D.local?'Déposé sur cette tablette le '+new Date(D.at).toLocaleDateString('fr-FR')+' · '+(D.nom||''):D.nom):'Aucun document pour ce protocole'}</small></b>
  <div class="sgm vsw"><button class="${OV.v==='o'?'on':''}" data-ov="o">Original</button><button class="${OV.v==='a'?'on':''}" data-ov="a">Dans l'appli</button></div>
  ${D&&(D.pages||[]).length?`<div class="sgm"><button data-oz="-1" aria-label="Réduire">−</button><button class="on">${Math.round(OV.z*100)} %</button><button data-oz="1" aria-label="Agrandir">+</button></div>`:''}
  <label class="b s">📥 ${D&&D.local?'Remplacer':'Déposer mon document'}<input type="file" accept="application/pdf,image/*" hidden data-of></label>
  ${pdf?`<a class="b s" href="${esc(pdf)}" target="_blank" rel="noopener" download="${esc(safe('Protocole_'+actNom(act)+'_'+(VOIES[voie]||voie))+'.pdf')}">↗ Ouvrir le PDF</a>`:''}
  ${D&&D.local?'<button class="b s" data-odel>Retirer mon dépôt</button>':''}<button class="b s" data-ox>✕ Fermer</button></div>
 <div class="ob"><div class="oc org">${D&&(D.pages||[]).length?D.pages.map((s,i)=>`<img src="${esc(s)}" alt="Page ${i+1}" draggable="false">`).join(''):D&&D.blob?'<div class="card soft">Aperçu impossible ici (pas de réseau au moment du dépôt) : « ↗ Ouvrir le PDF ».</div>':`<div class="card soft"><b>Pas encore de document d'origine.</b><p>Dépose le protocole (PDF ou photo) avec « 📥 Déposer mon document » : il reste sur cette tablette.</p></div>`}</div>
 <div class="oc app">${P?protoHtml(P,false):'<div class="card warn">Pas encore de protocole '+esc(VOIES[voie]||'')+' dans l\'appli.</div>'}</div></div>`;
 o.querySelectorAll('[data-ov]').forEach(b=>b.onclick=()=>{OV.v=b.dataset.ov;o.dataset.v=OV.v;o.querySelectorAll('[data-ov]').forEach(x=>x.classList.toggle('on',x===b))});
 o.querySelectorAll('[data-oz]').forEach(b=>b.onclick=()=>{OV.z=Math.max(.6,Math.min(3,Math.round((OV.z+(+b.dataset.oz)*.25)*100)/100));o.style.setProperty('--oz',OV.z);b.parentNode.children[1].textContent=Math.round(OV.z*100)+' %'});
 o.querySelector('[data-ox]').onclick=origClose;
 const d=o.querySelector('[data-odel]');if(d)d.onclick=()=>{if(!confirm('Retirer le document déposé sur cette tablette ?'))return;ODB.del(id).then(()=>origOpen(id))};
 o.querySelector('[data-of]').onchange=e=>{const f=e.target.files&&e.target.files[0];if(f)origFile(id,f)}}
function origClose(){const o=document.getElementById('ccf-orig');if(o)o.remove();if(OV.u){try{URL.revokeObjectURL(OV.u)}catch(e){}OV.u=''}}
async function origFile(id,f){toast('Préparation du document…');let pages=[];
 try{if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;for(let i=1;i<=Math.min(pdf.numPages,30);i++){const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),sc=Math.min(2.5,1600/v0.width),v=pg.getViewport({scale:sc}),c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v}).promise;pages.push(c.toDataURL('image/jpeg',.82))}}
  else if(/^image\//.test(f.type)){const im=await createImageBitmap(f),sc=Math.min(1,1600/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);pages.push(c.toDataURL('image/jpeg',.82))}
  else{toast('Choisis un PDF ou une photo');return}}catch(e){if(!/pdf/i.test(f.type)){toast('Document illisible');return}}
 await ODB.set(id,{nom:f.name,at:Date.now(),pages,blob:/pdf/i.test(f.type)?f:null});toast(pages.length?'Document gardé sur cette tablette':'PDF gardé (aperçu à refaire avec du réseau)');origOpen(id)}
