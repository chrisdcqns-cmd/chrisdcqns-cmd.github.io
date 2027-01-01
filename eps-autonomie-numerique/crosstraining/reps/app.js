/* Écran du prototype. Rien n'est envoyé ni écrit dans le téléphone ; pas d'appel réseau en dehors des fichiers de la page.
   Seule exception à « aucune image gardée » (demande de l'enseignant) : les images des NO REP restent en mémoire vive, le temps que l'élève les revoie (effacer()). */
{
"use strict";
const $ = i => document.getElementById(i), C = COMPTEUR;

/* textes des fiches squat et pompe de Cross-training */
const FICHE = {
  squat: {
    rep: "Pli de hanche sous le haut du genou, puis hanches et genoux tendus en haut.",
    no: "Pas assez bas, ou pas tendu en haut.",
    toi: "À vérifier toi-même : talons au sol, genoux dans l'axe des pieds.",
    calib: "Bien droit, jambes tendues",
    pas: ["Pose le téléphone au sol, debout, calé contre un sac ou un mur, à 3 mètres environ. Un peu penché en arrière, c'est bon.", "Mets-toi de profil, seul. On doit te voir de la tête aux pieds.", "Tiens-toi bien droit, jambes tendues. Ne bouge plus jusqu'à « Calibré »."]
  },
  pompe: {
    rep: "Poitrine au sol, puis bras tendus en haut, corps aligné.",
    no: "Pas assez bas, bras pas tendus, bassin qui tombe ou se lève.",
    toi: "À vérifier toi-même : la poitrine touche vraiment le sol.",
    calib: "Bras tendus, corps aligné",
    pas: ["Pose le téléphone au sol, couché, calé contre un sac ou un mur, à 3 mètres environ. Le plus droit possible.", "Mets-toi de profil, seul. On doit te voir des mains aux pieds.", "En planche, bras tendus, corps aligné. Ne bouge plus jusqu'à « Calibré »."]
  }
};
const RAISON = {
  squat: { bas:["Pas assez bas","Fesses en arrière, passe sous le genou"], presque:["Presque !","Encore un peu plus bas"], tendre:["Pas tendu en haut","Relève-toi complètement"] },
  pompe: { bas:["Pas assez bas","Poitrine au sol"], presque:["Presque !","Encore un peu plus bas"], bras:["Bras pas tendus","Tends les bras en haut"], tombe:["Bassin qui tombe","Reste gainé, corps aligné"], leve:["Fesses en l'air","Aligne tête, bassin, talons"] }
};
const CADRE = {
  personne:"Je ne te vois pas", pieds:"On ne voit pas tes pieds : recule", tete:"On ne voit pas ta tête : recule", entier:"Recule : on ne te voit pas en entier",
  profil:"Mets-toi de profil", mal:"Je te vois mal : va vers la lumière", avance:"Avance un peu", debout:"Debout, bien droit",
  planche:"Mets-toi en position de pompe", bras:"Tends les bras", tombe:"Remonte le bassin", leve:"Baisse les fesses", penche:"Redresse le téléphone : il penche sur le côté", incline:"Redresse le téléphone : il est trop couché en arrière", ok:"Calibrage : ne bouge plus"
};

/* ---------- petites préférences d'écran, pour cette visite seulement ---------- */
const lire = (k,d) => { try { return sessionStorage.getItem(k) || d; } catch (e) { return d; } };
const ecrire = (k,v) => { try { v==null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,v); } catch (e) {} };
let ex = lire("ex","squat"), cam = lire("cam","user"), mod = lire("mod","rapide"), rev = lire("rev","oui");
if (!FICHE[ex]) ex="squat";

function montrer(id) { for (const k of ["accueil","serie","revue","bilan"]) $(k).hidden = k!==id; if (id!=="serie") scrollTo(0,0); }
function choix(id,val,f) {
  const maj = v => $(id).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v===v));
  $(id).addEventListener("click", e => { const b=e.target.closest("button"); if (b) { maj(b.dataset.v); f(b.dataset.v); } }); maj(val);
}
function fiche() { const f=FICHE[ex]; $("rRep").textContent=f.rep; $("rNo").textContent=f.no; $("rToi").textContent=f.toi; $("pas").replaceChildren(...f.pas.map(x=>{ const l=document.createElement("li"); l.textContent=x; return l; })); }
choix("exos",ex,v=>{ ex=v; ecrire("ex",v); fiche(); });
choix("cams",cam,v=>{ cam=v; ecrire("cam",v); });
choix("mods",mod,v=>{ mod=v; ecrire("mod",v); });
function prive() {
  const b=document.createElement("b"); b.textContent="Rien n'est envoyé, rien n'est gardé."; 
  $("prive").replaceChildren(b, rev==="oui" ? " Tout reste dans ce téléphone. Seuls tes NO REP restent un moment en mémoire, pour que tu les revoies à la fin. Ils s'effacent dès que tu réponds, au bout de 5 minutes, ou quand tu fermes." : " Ni image, ni vidéo, ni points du corps. Tout reste dans ce téléphone et disparaît quand tu fermes.");
}
choix("revs",rev,v=>{ rev=v; ecrire("rev",v); prive(); }); prive();
fiche();
const alerte = t => { $("alerte").hidden=!t; $("alerte").textContent=t||""; };
$("nuit").hidden = !!navigator.wakeLock && !(document.featurePolicy && !document.featurePolicy.allowsFeature("screen-wake-lock"));
if (lire("demande")) { ecrire("demande",null); alerte("Caméra autorisée ? Touche encore « Ouvrir la caméra »."); }

/* ---------- personnage de l'accueil : même mouvement que celui qui est compté ---------- */
const calme = matchMedia("(prefers-reduced-motion:reduce)").matches;
function corps(e,u) {
  const c=Math.cos,s=Math.sin,D=Math.PI/180;
  if (e==="squat") {
    const t=35*u*D, a=Math.acos(1-u), b=42*u*D, ch={x:0,y:8}, ge={x:43*s(t),y:8+43*c(t)}, ha={x:ge.x-42*s(a),y:ge.y+42*c(a)}, ep={x:ha.x+50*s(b),y:ha.y+50*c(b)};
    return { ch,ge,ha,ep,co:{x:ep.x+26,y:ep.y-6+4*u},po:{x:ep.x+50,y:ep.y-2+6*u},te:{x:ep.x+7+6*u,y:ep.y+24},pi:{x:18,y:4},cible:ge.y };
  }
  const d=54*(.985-.565*u), ep={x:3,y:3+d}, k=Math.sqrt(Math.max(0,27*27-d*d/4)), ch={x:3-Math.sqrt(130*130-(ep.y-12)**2),y:12}, m=(t)=>({x:ep.x+(ch.x-ep.x)*t,y:ep.y+(ch.y-ep.y)*t});
  return { ep,co:{x:1.5-k,y:3+d/2},po:{x:0,y:3},ch,ha:m(.4),ge:m(.7),te:{x:ep.x+22,y:ep.y+10},pi:{x:ch.x+3,y:2},cible:3+54*.42 };
}
function dessiner(e,u) {
  const b=corps(e,u), z=e==="squat"?1.32:1.72, ox=e==="squat"?186:300, oy=236;
  const X=p=>(ox+p.x*z).toFixed(1), Y=p=>(oy-p.y*z).toFixed(1), l=(p,q,w,c,x="")=>`<line x1="${X(p)}" y1="${Y(p)}" x2="${X(q)}" y2="${Y(q)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
  const peau="#7d4327", tissu="#1e1b3a", bas=u>.93, v="#7dffc0", n="#fff", cy=oy-b.cible*z, k=e==="squat"?1:.86;
  const jambe=e==="squat"?(bas||u<.06?v:n):v, bras=e==="pompe"?(bas||u<.06?v:n):n;
  let h=`<ellipse cx="200" cy="246" rx="176" ry="9" fill="#e06a1c"/>`;
  h+=l(b.ge,b.ch,15*k,peau)+l(b.ch,b.pi,11*k,tissu)+l(b.ha,b.ge,23*k,tissu)+l(b.ep,b.ha,31*k,"#3f39a8")+`<circle cx="${X(b.te)}" cy="${Y(b.te)}" r="${17*k}" fill="${peau}"/>`;
  h+=l(b.ep,b.co,12*k,peau)+l(b.co,b.po,10*k,peau);
  h+=`<line x1="${e==="squat"?70:40}" x2="${e==="squat"?330:372}" y1="${cy}" y2="${cy}" stroke="${bas?v:"#fff"}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>`;
  h+=l(b.ep,b.ha,4,e==="pompe"?v:jambe)+l(b.ha,b.ge,4,jambe)+l(b.ge,b.ch,4,jambe)+l(b.ep,b.co,4,bras)+l(b.co,b.po,4,bras);
  for (const p of [b.ep,b.co,b.po,b.ha,b.ge,b.ch]) h+=`<circle cx="${X(p)}" cy="${Y(p)}" r="6.5" fill="#fff" stroke="#1e1b3a" stroke-width="2.5"/>`;
  $("scene").innerHTML=h;
}
function animer(t) { if (!$("accueil").hidden) { const k=(t/2600)%1; dessiner(ex,(1-Math.cos(2*Math.PI*Math.min(1,k*1.15)))/2); } requestAnimationFrame(animer); }
if (calme) { dessiner(ex,1); $("exos").addEventListener("click",()=>dessiner(ex,1)); } else requestAnimationFrame(animer);

/* ---------- sons courts (mêmes hauteurs que le compteur de Cross-training) ---------- */
let son=null;
function ouvrirSon() { try { son = son || new (window.AudioContext||window.webkitAudioContext)(); son.resume(); } catch (e) {} }
function bip(f,d=.1,quand=0,force=.5) { if (!son) return; try { const o=son.createOscillator(), g=son.createGain(), t=son.currentTime+quand; o.type="triangle"; o.frequency.value=f; g.gain.setValueAtTime(force,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g).connect(son.destination); o.start(t); o.stop(t+d+.02); } catch (e) {} }

/* ---------- moteur : chargé une fois, depuis les fichiers de la page ---------- */
const V={"detection.txt":"4152363c","graphe.txt":"ce6c5511","pose.js":"fcb703af","pose_solution_packed_assets_loader.js":"d7aa29b7","pose_solution_simd_wasm_bin.js":"3983d1dc","pose_solution_simd_wasm_bin.wasm":"195a9294","pose_solution_wasm_bin.js":"3fcfd957","pose_solution_wasm_bin.wasm":"a5589369","precis.txt":"14678d53","rapide.txt":"4d9a75ea"}, MOT=f=>"moteur/"+f+(V[f]?"?v="+V[f]:""); /* empreinte dans l'adresse : gardé sur la tablette (sw.js, G3D) */
const BLOBS={}; let moteur=null, moteurPret=null, modCharge="";
async function telecharger(f,suivre) {
  const r=await fetch(MOT(f)); if (!r.ok) throw new Error(f+" "+r.status);
  if (!r.body) { const b=new Uint8Array(await r.arrayBuffer()); suivre(b.length); return b; }
  const l=r.body.getReader(), tas=[]; let n=0;
  for (;;) { const { done, value } = await l.read(); if (done) break; tas.push(value); n+=value.length; suivre(value.length); }
  const b=new Uint8Array(n); let i=0; for (const x of tas) { b.set(x,i); i+=x.length; } return b;
}
const deBase64 = b => { const s=atob(new TextDecoder().decode(b)), o=new Uint8Array(s.length); for (let i=0;i<s.length;i++) o[i]=s.charCodeAt(i); return o; };
const simd = () => WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
const TAILLE = { "rapide.txt":3759768, "precis.txt":8587352, "detection.txt":3949720, "graphe.txt":1344, "pose_solution_simd_wasm_bin.wasm":6104372, "pose_solution_wasm_bin.wasm":5994571 };
async function charger(avance) {
  const w=simd()?"pose_solution_simd_wasm_bin.wasm":"pose_solution_wasm_bin.wasm";
  const L=[["graphe.txt","pose_web.binarypb"],["detection.txt","pose_solution_packed_assets.data"],[w,w], mod==="precis"?["precis.txt","pose_landmark_full.tflite"]:["rapide.txt","pose_landmark_lite.tflite"]].filter(x=>!BLOBS[x[1]]);
  const tot=L.reduce((t,x)=>t+TAILLE[x[0]],0)||1; let lu=0;
  await Promise.all(L.map(async ([f,nom]) => {
    const b=await telecharger(f,n=>{ lu+=n; avance(Math.min(99,Math.round(100*lu/tot))); });
    BLOBS[nom]=URL.createObjectURL(new Blob([f.endsWith(".txt")?deBase64(b):b],{ type:f.endsWith(".wasm")?"application/wasm":"application/octet-stream" }));
  }));
  if (!moteur) { moteur=new Pose({ locateFile:f=>BLOBS[f]||MOT(f) }); moteur.onResults(r=>resultat(r.poseLandmarks||null,r.image)); }
  if (modCharge!==mod) { moteur.setOptions({ modelComplexity:mod==="precis"?1:0, smoothLandmarks:true, enableSegmentation:false, minDetectionConfidence:.6, minTrackingConfidence:.6 }); modCharge=mod; }
  await moteur.initialize();
  moteur.reset();   /* rien de la série précédente ne reste */
}

/* ---------- série ---------- */
const vid=$("vid"), tr=$("tr"), g=tr.getContext("2d");
let flux=null, actif=0, etape="", suivi=null, reps=[], veille=null, okT=0, decN=0, motFin=0, flash=null, ips=0, tIm=0, perduT=0, cadreAff="", cadreT=0, pens=[];

function mot(t,sous,cl="",duree=0) { const m=$("mot"); m.className=cl; m.textContent=t; if (sous) { const s=document.createElement("small"); s.textContent=sous; m.append(s); } m.hidden=!t; motFin=duree?performance.now()+duree:0; }
function chiffres() { const n=k=>reps.filter(r=>r.r===k).length; $("nbR").firstChild.textContent=n("rep"); $("nbN").firstChild.textContent=n("no"); $("corr").hidden=!(etape==="serie"&&reps.length); }
function bordure(cl) { const c=$("cadre").classList; c.remove("bon","faux"); if (cl) { c.add(cl); clearTimeout(bordure.t); bordure.t=setTimeout(()=>c.remove(cl),700); } }
function tailler() {
  if ($("serie").hidden) return; const z=$("zone").getBoundingClientRect(), w=vid.videoWidth||3, h=vid.videoHeight||4, k=Math.min(z.width/w,z.height/h);
  $("cadre").style.width=Math.floor(w*k)+"px"; $("cadre").style.height=Math.floor(h*k)+"px";
}
addEventListener("resize",tailler); vid.addEventListener("resize",tailler); new ResizeObserver(tailler).observe($("zone"));

async function demarrer() {
  alerte(""); ouvrirSon();
  if (!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return refus({});
  $("ouvrir").disabled=true; ecrire("demande","1");
  let f;
  try { f=await navigator.mediaDevices.getUserMedia({ audio:false, video:{ facingMode:cam, width:{ ideal:640 }, height:{ ideal:480 }, frameRate:{ ideal:30 } } }); }
  catch (e) { $("ouvrir").disabled=false; setTimeout(()=>{ ecrire("demande",null); refus(e); },1500); return; }
  ecrire("demande",null); $("ouvrir").disabled=false;
  const moi=++actif; flux=f; effacer(); reps=[]; flash=null; ips=0; tIm=0; suivi=null; etape="prepa";
  const av=(f.getVideoTracks()[0].getSettings()||{}).facingMode; $("cadre").classList.toggle("miroir",(av||cam)!=="environment");
  vid.srcObject=f; montrer("serie"); $("dec").hidden=true; $("saut").hidden=false; chiffres(); mot("Je me prépare…"); g.clearRect(0,0,tr.width,tr.height);
  try { await vid.play(); } catch (e) {}
  tailler(); try { veille=await navigator.wakeLock.request("screen"); } catch (e) { veille=null; }
  try {
    await charger(p=>{ if (moi===actif) mot("Je me prépare…",p+" %"); });
    if (moi!==actif) return;
    mot("Je me prépare…","encore un instant");
    boucle(moi);
  } catch (e) { console.error(e); if (moi===actif) { fermer(); montrer("accueil"); alerte("Le suivi ne marche pas sur ce téléphone, ou la connexion a coupé. Réessaie, ou prends un téléphone plus récent."); } }
}
function refus(e) {
  if (e.name==="NotFoundError"||e.name==="OverconstrainedError") return alerte("Je ne trouve pas cette caméra. Essaie l'autre caméra.");
  if (e.name==="NotReadableError") return alerte("La caméra est déjà prise par une autre appli. Ferme-la et réessaie.");
  alerte("La caméra est bloquée ici. Elle ne s'ouvre pas dans l'appli Claude : ouvre cette page dans Chrome ou Safari. Si tu y es déjà, autorise la caméra et recommence.");
}
async function boucle(moi) {
  let dern=-1, rates=0;
  while (moi===actif) {
    if (vid.readyState>=2 && vid.currentTime!==dern && !document.hidden) {
      dern=vid.currentTime;
      try { await moteur.send({ image:vid }); rates=0; }
      catch (e) { if (++rates>5) { console.error(e); if (moi===actif) { fermer(); montrer("accueil"); alerte("Le suivi s'est arrêté sur ce téléphone. Recharge la page et réessaie."); } return; } }
    }
    await new Promise(r=>requestAnimationFrame(r));
  }
}

/* une image analysée : lm = 33 points, utilisés puis oubliés */
function resultat(lm,im) {
  if (!actif||!flux||$("serie").hidden) return;
  const t=performance.now(), w=vid.videoWidth, h=vid.videoHeight; if (!w) return;
  if (tIm) { const v=1000/Math.max(1,t-tIm); ips=ips?ips+.05*(v-ips):v; } tIm=t;
  if (etape==="prepa") { etape="cadrage"; okT=0; }
  let s=null;
  if (etape==="cadrage") {
    const c=C.cadrage(ex,lm,w,h);
    if (c!==cadreAff) { if (!cadreT) cadreT=t; if (t-cadreT>250||!cadreAff) { cadreAff=c; cadreT=0; mot(CADRE[c],c==="ok"?FICHE[ex].calib:"",c==="ok"?"c":""); } } else cadreT=0;
    if (c==="ok") { if (!okT) { okT=t; pens=[]; } const d=C.pencheImage(ex,lm,w,h); if (d!=null) pens.push(d); if (t-okT>1200) compteARebours(); } else okT=0;
  } else {
    s=suivi.image(t,lm,w,h);
    if (etape==="decompte") {
      const c=C.cadrage(ex,lm,w,h);
      if (["personne","pieds","incline","entier","tete"].includes(c)) { if (!perduT) perduT=t; if (t-perduT>700) { etape="cadrage"; okT=0; perduT=0; cadreAff=""; $("dec").hidden=true; } } else perduT=0;
    } else {
      s.evts.forEach(evenement);
      if (motFin&&t>motFin) mot("");
      if (!motFin) {
        const m = !s.sur&&(!lm||s.phase==="attente") ? CADRE[C.cadrage(ex,lm,w,h)]||"" : s.phase==="attente" ? (ex==="squat"?"Tiens-toi droit, j'attends":"Position haute, j'attends") : "";
        if (m) { if (!perduT) perduT=t; if (t-perduT>500) mot(m===CADRE.ok?"Je te vois mal":m); } else { perduT=0; mot(""); }
      }
    }
  }
  dessin(lm,s,t,w,h);
  if (etape==="serie") memoriser(im||vid,s,t,w,h);
}

/* ---------- NO REP à revoir : les 6 dernières secondes tournent en mémoire, seul un NO REP en garde une copie ---------- */
const MAXI=20, mini=document.createElement("canvas"); let film=[], effaceT=0;
function memoriser(im,s,t,w,h) {
  if (rev!=="oui"||(film.length&&t-film[film.length-1].t<110)) return;
  try {
    const z=360/Math.max(w,h), c=mini.getContext("2d"); if (mini.width!==Math.round(w*z)||mini.height!==Math.round(h*z)) { mini.width=Math.round(w*z); mini.height=Math.round(h*z); }
    c.drawImage(im,0,0,mini.width,mini.height); c.drawImage(tr,0,0,mini.width,mini.height);
    film.push({ t, p:s&&s.p!=null?s.p:-1, d:mini.toDataURL("image/jpeg",.6) }); while (film.length&&t-film[0].t>6000) film.shift();
  } catch (e) {}
}
function extrait(de,q) {
  if (rev!=="oui"||reps.filter(r=>r.film).length>=MAXI) return null;
  const f=film.filter(x=>x.t>=de-400); if (f.length<3) return null;
  let i=f.reduce((m,x,k)=>x.p>f[m].p?k:m,0); if (q==="tendre"||q==="bras") i=f.reduce((m,x,k)=>k>i&&(m<=i||(x.p>=0&&x.p<f[m].p))?k:m,i);   /* image clé : le plus bas, ou le plus haut ensuite */
  return { f:f.slice(), i };
}
function effacer() { film=[]; reps.forEach(r=>{ delete r.film; }); clearTimeout(effaceT); mini.width=mini.height=1; revoir.n=(revoir.n||0)+1; const c=$("rCan"); c.width=c.height=1; }
function compteARebours() { etape="decompte"; perduT=0; const id=++decN; [2,1,0].forEach((n,i)=>setTimeout(()=>{ if (id!==decN||etape!=="decompte"||!flux) return; if (n) { $("dec").textContent=n; bip(660,.12); } else partir(); },1000*(i+1))); const d=C.mediane(pens); pens=[]; suivi=new C.Suivi(ex,d); mot("Calibré",Math.abs(d)>=3?"Le téléphone penche un peu : j'en tiens compte":"Prêt ?","r"); $("dec").hidden=false; $("dec").textContent="3"; bip(660,.12); }
function partir() { etape="serie"; perduT=0; $("dec").hidden=true; $("saut").hidden=true; bip(990,.35); mot("C'est parti !","","r",900); }
function evenement(e) {
  if (e.type==="rep") { reps.push({ r:"rep" }); bip(1320,.12); bordure("bon"); mot("REP","","r",900); flash=null; }
  else if (e.type==="no") { reps.push({ r:"no", q:e.raison, film:extrait(e.de,e.raison) }); bip(220,.14); bip(196,.2,.17); bordure("faux"); const m=RAISON[ex][e.raison]; mot(m[0],m[1],"n",2200); flash={ q:e.raison, t:performance.now()+1300 }; }
  else if (e.type==="nonjuge") { reps.push({ r:"?", film:extrait(e.de) }); bip(440,.1); mot("Pas jugée","Je t'ai mal vu","",1800); }
  else if (e.type==="bouge") { bip(440,.1); mot("Le téléphone a bougé","Je recalibre, tiens la position","",1500); }
  else if (e.type==="conseil") { const m=RAISON[ex][e.raison]; mot(m[1],"","",1200); }
  chiffres();
}

/* points et lignes : blanc en cours, vert quand le critère est bon, rouge sinon */
const LIGNES=[["ep","co","bras"],["co","po","bras"],["ep","ha","buste"],["ha","ge","cuisse"],["ge","ch","jambe"],["ch","pi","pied"]];
const ROUGE={ bas:{ squat:["cuisse"], pompe:["bras"] }, tendre:{ squat:["buste","cuisse","jambe"] }, bras:{ pompe:["bras"] }, tombe:{ pompe:["buste","cuisse","jambe"] } };
ROUGE.presque=ROUGE.bas; ROUGE.leve=ROUGE.tombe;
function couleur(seg,s,t) {
  if (flash&&t<flash.t) { if (((ROUGE[flash.q]||{})[ex]||[]).includes(seg)) return "#ff5b52"; return "#fff"; }
  if (!s||!s.sur||s.phase==="attente"||s.p==null) return "#fff";
  const bas=s.p>=C.R.valable;
  if (ex==="squat") return seg==="bras"||seg==="pied" ? "#fff" : (seg==="cuisse"&&bas)||(s.tendu&&s.p<C.R.depart) ? "#2ee58f" : "#fff";
  if (seg==="bras") return bas||s.tendu ? "#2ee58f" : "#fff";
  return seg==="pied" ? "#fff" : s.bassin ? "#ff5b52" : "#2ee58f";
}
function dessin(lm,s,t,w,h) {
  if (tr.width!==w||tr.height!==h) { tr.width=w; tr.height=h; tailler(); }
  g.clearRect(0,0,w,h); if (!lm) return;
  const e=Math.max(3,Math.min(w,h)/90), cote=s&&s.cote!=null?s.cote:(lm[12].visibility>lm[11].visibility?1:0), P=(n,c)=>lm[C.PT[n][c]];
  const trait=(a,b,c,l)=>{ g.lineCap="round"; g.beginPath(); g.moveTo(a.x*w,a.y*h); g.lineTo(b.x*w,b.y*h); g.lineWidth=l+3; g.strokeStyle="#0009"; g.stroke(); g.lineWidth=l; g.strokeStyle=c; g.stroke(); };
  if (s&&s.cible!=null&&s.phase!=="attente") { g.save(); g.setLineDash([2,e*3]); g.lineCap="round"; g.lineWidth=e; g.strokeStyle=s.p>=C.R.valable?"#2ee58f":"#ffd166"; const L=s.cible, a=L.d*Math.PI/180, X=x=>[x,L.y+(x-L.x)*Math.tan(a)]; g.beginPath(); g.moveTo(...X(w*.06)); g.lineTo(...X(w*.94)); g.stroke(); g.restore(); }
  for (const c of [1-cote,cote]) {
    g.globalAlpha=c===cote?1:.35;
    for (const [a,b,seg] of LIGNES) { const p=P(a,c), q=P(b,c); if (p.visibility<.4||q.visibility<.4) continue; trait(p,q,c===cote?couleur(seg,s,t):"#fff",c===cote?e*1.5:e); }
    for (const n of ["ep","co","po","ha","ge","ch"]) { const p=P(n,c); if (p.visibility<.4) continue; g.beginPath(); g.arc(p.x*w,p.y*h,e*1.7,0,7); g.fillStyle="#fff"; g.fill(); g.lineWidth=e*.6; g.strokeStyle="#1e1b3a"; g.stroke(); }
  }
  g.globalAlpha=1;
}

function fermer() {
  actif++; if (flux) flux.getTracks().forEach(k=>k.stop()); flux=null; vid.srcObject=null; suivi=null; etape=""; flash=null; cadreAff="";
  g.clearRect(0,0,tr.width,tr.height); tr.width=tr.height=1; $("dec").hidden=true; bordure("");
  if (veille) { try { veille.release(); } catch (e) {} veille=null; }
}

/* ---------- à la fin : revoir chaque NO REP, puis décider ; l'extrait s'efface tout de suite ---------- */
function finir() {
  const rien=etape!=="serie"&&!reps.length; fermer(); film=[];
  if (rien) { effacer(); return montrer("accueil"); }
  if (reps.some(r=>r.film)) { clearTimeout(effaceT); effaceT=setTimeout(()=>{ const v=!$("revue").hidden; effacer(); if (v) { bilan(); montrer("bilan"); } },300000); revoir(); } else { effacer(); bilan(); montrer("bilan"); }
}
async function revoir() {
  const L=reps.filter(r=>r.film||r.vu), r=reps.find(r=>r.film); if (!r) { effacer(); bilan(); return montrer("bilan"); }
  const n=revoir.n=(revoir.n||0)+1, i=L.indexOf(r)+1, F=r.film;
  $("rT").textContent=(r.q?RAISON[ex][r.q][0]:"Pas jugée : je t'ai mal vu")+(L.length>1?" ("+i+" sur "+L.length+")":"");
  $("rQ").textContent="Répétition "+(reps.indexOf(r)+1)+". Décide seul, ou avec ton coach. L'extrait s'efface dès la réponse.";
  $("rNon").textContent=r.r==="?"?"✗ NO REP":"✗ D'accord : NO REP";
  montrer("revue"); const c=$("rCan"), g2=c.getContext("2d"); c.classList.toggle("miroir",$("cadre").classList.contains("miroir"));
  const im=await Promise.all(F.f.map(x=>new Promise(ok=>{ const m=new Image(); m.onload=m.onerror=()=>ok(m); m.src=x.d; })));
  if (n!==revoir.n) return; c.width=im[0].width; c.height=im[0].height;
  for (let k=0;n===revoir.n;k=(k+1)%im.length) {          /* un peu au ralenti, avec un arrêt sur l'image clé */
    if (im[k].width) g2.drawImage(im[k],0,0);
    const d=k+1<F.f.length?Math.min(400,F.f[k+1].t-F.f[k].t)*1.4:500;
    await new Promise(z=>setTimeout(z,k===F.i?1500:d));
  }
}
function decider(v) { const r=reps.find(r=>r.film); if (!r) return; delete r.film; r.vu=1; if (v&&r.r!=="rep") r.change=1; r.r=v?"rep":"no"; revoir(); }
$("rOui").onclick=()=>decider(true); $("rNon").onclick=()=>decider(false);
$("rPas").onclick=()=>{ effacer(); bilan(); montrer("bilan"); };

/* ---------- bilan : l'élève corrige ---------- */
function bilan() {
  const n=k=>reps.filter(r=>r.r===k).length, R=n("rep"), N=n("no"), t={};
  $("bR").textContent=R; $("bN").textContent=N;
  reps.forEach(r=>{ if (r.r==="no"&&r.q) { const q=r.q==="presque"?"bas":r.q; t[q]=(t[q]||0)+1; } });
  const q=Object.keys(t).sort((a,b)=>t[b]-t[a])[0];
  $("bC").textContent = q ? RAISON[ex][q][0]+" : "+t[q]+" fois. "+RAISON[ex][q][1]+"." : R ? "Toutes tes répétitions sont valables." : "Aucune répétition comptée.";
  const L=$("liste"); L.textContent="";
  reps.forEach((r,i)=>{ const b=document.createElement("button"); b.className=r.r==="rep"?"":r.r==="no"?"n":r.r==="?"?"i":"x"; b.textContent=(i+1)+(r.r==="rep"?" ✓"+(r.change?" revue":""):r.r==="?"?" ? Pas jugée":r.r==="no"?" ✗ "+(r.q?RAISON[ex][r.q][0]:""):" retirée"); b.onclick=()=>{ r.r=r.r==="rep"?"no":r.r==="no"?"x":"rep"; bilan(); }; L.append(b); });
  const a=document.createElement("button"); a.className="a"; a.textContent="＋ Ajouter une REP"; a.onclick=()=>{ reps.push({ r:"rep" }); bilan(); }; L.append(a);
  const nj=n("?"), ch=reps.filter(r=>r.change&&r.r==="rep").length, rv=reps.filter(r=>r.vu).length;
  $("bV").textContent = (nj ? (nj>1?nj+" répétitions pas jugées":"1 répétition pas jugée")+" : je t'ai mal vu. Touche-la si elle était bonne. " : "")+(rv ? "Tu as revu "+rv+" répétition"+(rv>1?"s":"")+", et validé "+ch+"." : ""); $("bV").hidden=!nj&&!rv;
  $("bF").textContent = ips ? "Suivi : "+Math.round(ips)+" images par seconde"+(ips<8?", c'est trop lent : compte peu sûr.":".") : "";
}

$("ouvrir").onclick=demarrer; $("encore").onclick=demarrer0;
function demarrer0() { montrer("accueil"); demarrer(); }
$("chang").onclick=()=>montrer("accueil");
$("saut").onclick=()=>{ if (etape==="cadrage") compteARebours(); };
$("corr").onclick=()=>{ const r=reps[reps.length-1]; if (!r) return; r.r=r.r==="rep"?"no":"rep"; delete r.film; bip(440,.08); mot(r.r==="rep"?"Changé : REP":"Changé : NO REP","","",900); chiffres(); };
$("fin").onclick=finir;
addEventListener("pagehide",()=>{ fermer(); effacer(); });
document.addEventListener("visibilitychange",()=>{ if (document.hidden&&flux) finir(); });
}
