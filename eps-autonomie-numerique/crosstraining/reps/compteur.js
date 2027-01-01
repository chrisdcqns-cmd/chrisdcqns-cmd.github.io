/* Compteur de répétitions (prototype).
   Reçoit seulement des points du corps, image après image ; ne garde ni image ni point :
   il ne retient que l'état du mouvement en cours et les deux ou trois dernières mesures.
   Critères repris des fiches « squat » et « pompe » de Cross-training (BIBLIO_DEFAUT). */
(function (root) {
"use strict";

/* numéros des points donnés par le moteur : [gauche, droite] */
const PT = { ep:[11,12], co:[13,14], po:[15,16], ha:[23,24], ge:[25,26], ch:[27,28], ta:[29,30], pi:[31,32] };
const NEZ = 0;

/* Tous les seuils sont ici. p = descente : 0 en haut, 1 = profondeur demandée. */
const R = {
  vu: .5,            /* en dessous, le point est jugé mal vu */
  profil: .42,       /* écart des épaules / buste : au-dessus, l'élève n'est pas de profil (cadrage) */
  profilPerdu: .62,  /* même mesure pendant l'exercice */
  depart: .25,       /* début d'une descente */
  vraie: .45,        /* descente minimum pour parler d'une répétition */
  retour: .25,       /* remontée (ou nouvelle descente) franche */
  valable: .85,      /* profondeur acceptée : le squat N2 de la fiche en 3D (pli de hanche juste sous le genou) est mesuré à 0,86 par le suivi (01/01/2027) */
  presque: .72,
  stable: 500,       /* ms immobile et tendu avant de compter */
  perdu: 600,        /* ms sans image sûre : la répétition n'est pas jugée */
  court: 400,        /* une répétition plus courte est un raté du suivi */
  long: 12000,
  pompeBas: .42,     /* hauteur épaule-poignet en bas / bras tendu (poitrine tout près du sol) */
  tombe: .075,       /* bassin sous la ligne épaule-cheville / longueur du corps */
  leve: .10,
  pencheMax: 12,     /* degrés : au-delà, on demande de redresser le téléphone ; en dessous, on corrige */
  pencheBouge: 4     /* degrés : le téléphone a bougé pendant la série, on recalibre */
};

const EX = {
  squat: { nom:"Squat", points:["ep","ha","ge","ch"] },
  pompe: { nom:"Pompe", points:["ep","co","po","ha","ch"] }
};

const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const angle = (a,b,c) => { /* angle en b, en degrés */
  const u=Math.atan2(a.y-b.y,a.x-b.x), v=Math.atan2(c.y-b.y,c.x-b.x);
  let d=Math.abs(u-v)*180/Math.PI; return d>180 ? 360-d : d; };
const borne = (v,a,b) => Math.min(b,Math.max(a,v));
const milieu = (a,b) => ({ x:(a.x+b.x)/2, y:(a.y+b.y)/2 });
const med3 = t => t.length<3 ? t[t.length-1] : t.slice(-3).sort((a,b)=>a-b)[1];

/* points en pixels (l'image n'est pas carrée) */
const enPixels = (lm,w,h) => lm.map(p => ({ x:p.x*w, y:p.y*h, v:p.visibility==null?1:p.visibility, nx:p.x, ny:p.y }));

function coteVu(P, noms, avant) {
  const s = [0,1].map(c => noms.reduce((t,n)=>t+P[PT[n][c]].v,0)/noms.length);
  if (avant==null) return s[1]>s[0] ? 1 : 0;
  return s[1-avant] > s[avant]+.12 ? 1-avant : avant;   /* on ne change de côté que si c'est net */
}
function ecartEpaules(P,ex) {
  const a=milieu(P[11],P[12]), b=milieu(P[23],P[24]), buste=dist(a,b); if (buste<1) return 9;
  if (ex!=="squat") return dist(P[11],P[12])/buste;
  /* squat : seulement en travers du buste, car vu d'en bas l'épaule la plus proche paraît plus haute */
  return Math.abs((P[11].x-P[12].x)*(a.y-b.y)-(P[11].y-P[12].y)*(a.x-b.x))/buste/buste;
}
/* écart signé du bassin par rapport à la ligne épaule-cheville : + = il tombe, − = il se lève */
function ecartBassin(ep,ha,ch) {
  const dx=ch.x-ep.x; if (Math.abs(dx)<1) return 0;
  return (ha.y-(ep.y+(ch.y-ep.y)*(ha.x-ep.x)/dx))/dist(ep,ch);
}
/* Calibrage : de combien l'image penche, en degrés (null si on ne peut pas savoir).
   Squat : l'élève debout donne la verticale (l'épaule est naturellement 1,5° en avant de la cheville).
   Pompe : les mains et les pointes de pieds donnent le sol. */
function penche(ex,P,c,w,h) {
  const q=n=>P[PT[n][c]];
  if (ex==="squat") {
    const e=q("ep"), a=q("ch"), sens=Math.sign(q("pi").x-q("ta").x);
    /* téléphone au sol et penché en arrière : les verticales se rejoignent vers le haut, donc un élève qui n'est pas
       au milieu paraît penché. Les pieds sont à peu près à la hauteur du téléphone : ils donnent son inclinaison. */
    const f=Math.max(w,h)*.74, b=a.y-h/2, fuite = b>1 ? Math.atan((w/2-a.x)/(b+f*f/b)) : 0;
    return (Math.atan2(e.x-a.x, a.y-e.y)-fuite)*180/Math.PI - 1.5*sens;
  }
  const m=q("po"), p=q("pi"); if (p.v<.4||m.v<.4||Math.abs(p.x-m.x)<1) return null;
  return Math.atan((p.y-m.y)/(p.x-m.x))*180/Math.PI;
}
/* remet les points d'aplomb (et l'inverse avec −d) */
function redresser(P,d,w,h) {
  if (!d) return P; const k=Math.cos(d*Math.PI/180), s=Math.sin(d*Math.PI/180);
  return P.map(p=>{ const x=p.x-w/2, y=p.y-h/2; return Object.assign({},p,{ x:k*x+s*y+w/2, y:-s*x+k*y+h/2 }); });
}
const mediane = t => t.length ? t.slice().sort((a,b)=>a-b)[t.length>>1] : 0;
const horizontal = (ep,ch) => Math.abs(ch.y-ep.y) < .62*Math.abs(ch.x-ep.x);

/* ---------- cadrage : une seule consigne à la fois, la plus urgente ---------- */
function cadrage(ex, lm, w, h) {
  if (!lm) return "personne";
  let P=enPixels(lm,w,h); const c=coteVu(P,EX[ex].points), q=n=>P[PT[n][c]], pen=penche(ex,P,c,w,h);
  const dehors = p => p.nx<.005||p.nx>.995||p.ny<.005||p.ny>.995;
  if (q("ep").v<R.vu && q("ha").v<R.vu) return "personne";
  if (ex==="squat") {
    if (dehors(q("ch"))||P[PT.pi[c]].ny>1.02||q("ch").v<R.vu) return P[NEZ].ny>.14 ? "incline" : "pieds";
    if (P[NEZ].ny<.01) return "tete";
    if (dehors(q("ep"))||dehors(q("ge"))||dehors(q("ha"))) return "entier";
    if (ecartEpaules(P,ex)>R.profil) return "profil";
    if (EX.squat.points.some(n=>q(n).v<R.vu)) return "mal";
    const droit=angle(q("ha"),q("ge"),q("ch"))>=152 && angle(q("ep"),q("ha"),q("ge"))>=152;
    if (droit && Math.abs(pen)>R.pencheMax) return "penche";
    if (q("ch").y-q("ep").y < .25*h) return "avance";
    if (!droit) return "debout";
    return "ok";
  }
  if (EX.pompe.points.some(n=>dehors(q(n)))) return EX.pompe.points.some(n=>q(n).ny>.995) && EX.pompe.points.every(n=>q(n).nx>.02&&q(n).nx<.98) ? "incline" : "entier";
  if (pen!=null&&Math.abs(pen)<35) P=redresser(P,pen,w,h);
  if (!horizontal(q("ep"),q("ch"))) return ecartEpaules(P,ex)>.8 && dist(q("ep"),q("ch"))<.35*w ? "profil" : "planche";
  if (ecartEpaules(P,ex)>R.profil) return "profil";
  if (EX.pompe.points.some(n=>q(n).v<R.vu)) return "mal";
  if (pen!=null&&Math.abs(pen)>R.pencheMax) return "penche";
  if (dist(q("ep"),q("ch")) < .25*w) return "avance";
  if (angle(q("ep"),q("co"),q("po"))<146) return "bras";
  const e=ecartBassin(q("ep"),q("ha"),q("ch"));
  if (e>R.tombe+.02) return "tombe";
  if (e<-R.leve-.02) return "leve";
  return "ok";
}

/* ---------- suivi d'une série ---------- */
class Suivi {
  constructor(ex,roul=0) { this.ex=ex; this.roul=borne(roul,-R.pencheMax,R.pencheMax); /* penché du téléphone, corrigé */ this.cote=null; this.lis=null; this.tAv=null; this.raz(); this.tSur=null; this.sauts=0; }
  raz() { this.phase="attente"; this.hist=[]; this.t0=null; this.rep=null; this.tendu0=null; this.ref=null; this.pf=[]; this.calme=[]; }

  /* une image : t en ms, lm = 33 points ou null. Rend { evts, phase, p, sur, cote, … } */
  image(t, lm, w, h) {
    const evts=[], dt=this.tAv==null?33:Math.max(1,t-this.tAv); this.tAv=t;
    if (this.tSur==null) this.tSur=t;
    const m = lm ? this.mesurer(lm,w,h,dt) : null;
    if (!m) {                                         /* image pas sûre : on ne compte rien dessus */
      if (t-this.tSur>R.perdu) {
        if (this.phase==="bas"||this.phase==="remonte") evts.push({ type:"nonjuge", de:this.rep?this.rep.t0:t });
        if (this.phase!=="attente"||this.lis) { this.raz(); this.lis=null; }
      }
      return this.sortie(evts,false,null);
    }
    this.tSur=t;
    const p=m.p;

    if (this.phase==="attente") {                     /* corps entier, tendu et immobile avant de compter */
      const pret = m.tendu && (this.ex==="squat"||m.plat);
      if (!pret) {
        this.t0=null; this.hist=[];
        if (this.ex==="pompe" && m.pen!=null && Math.abs(m.pen)<=R.pencheMax && Math.abs(m.pen-this.roul)>1) { this.roul+=.2*(m.pen-this.roul); this.lis=null; }
      } else {
        if (this.t0==null) this.t0=t;
        this.hist.push(m);
        const y=this.hist.map(k=>k.yRef), bouge=Math.max(...y)-Math.min(...y);
        if (bouge>.12*m.long) this.t0=t, this.hist=[m];
        else if (t-this.t0>=R.stable && this.hist.length>=4) {
          const moy=k=>this.hist.map(v=>v[k]).sort((a,b)=>a-b)[this.hist.length>>1];
          const d=this.pencheVu(this.hist), brut=mediane(this.hist.map(k=>k.pen).filter(x=>x!=null));
          if (Math.abs(brut)>R.pencheMax+1) { this.t0=t; this.hist=[m]; return this.sortie(evts,true,m); }   /* trop penché : on ne compte pas */
          if (Math.abs(d-this.roul)>1) { this.roul=d; this.raz(); this.lis=null; return this.sortie(evts,true,m); }
          this.ref={ long:moy("long"), h:moy("h"), y:moy("yRef"), a1:moy("a1"), a2:moy("a2") };
          this.phase="haut"; this.hist=[]; this.pf=[]; evts.push({ type:"pret" });
        }
      }
      return this.sortie(evts,true,m);
    }

    if (this.ex==="pompe" && !m.plat) {               /* l'élève s'est relevé */
      if (this.tDeb==null) this.tDeb=t;
      if (t-this.tDeb>400) { this.raz(); this.tDeb=null; }
      return this.sortie(evts,true,m);
    }
    this.tDeb=null;

    const f=this.ref, tendu=this.estTendu(m);
    if (this.phase==="haut") {
      if (p>R.depart) { this.phase="bas"; this.rep={ t0:t, pmax:p, pmin:p, y:m.yRef, faute:{tombe:0,leve:0}, x:m.xPied }; this.tendu0=null; }
      else if (this.aBouge(m)) { this.raz(); this.lis=null; evts.push({ type:"bouge" }); return this.sortie(evts,true,m); }
      else if (tendu) { const k=.03; f.y+=k*(m.yRef-f.y); f.h+=k*(m.h-f.h); }
    }
    const r=this.rep;
    if (this.phase==="bas"||this.phase==="remonte") {
      r.pmax=Math.max(r.pmax,p); r.y=Math.max(r.y,m.yRef);
      if (m.bassin!=null && p>.1) { if (m.bassin>R.tombe) r.faute.tombe+=dt; else if (m.bassin<-R.leve) r.faute.leve+=dt; }
      if (t-r.t0>R.long) { this.raz(); return this.sortie(evts,true,m); }
    }
    if (this.phase==="bas" && p<r.pmax-R.retour) { this.phase="remonte"; r.pmin=p; }
    else if (this.phase==="remonte") {
      r.pmin=Math.min(r.pmin,p);
      if (p>r.pmin+R.retour) {                        /* il redescend sans s'être tendu */
        if (r.pmin<.5) {
          this.juger(evts,t,false);
          this.phase="bas"; this.rep={ t0:t, pmax:p, pmin:p, y:m.yRef, faute:{tombe:0,leve:0}, x:m.xPied }; this.tendu0=null;
        } else this.phase="bas";
      } else if (tendu && p<R.depart) {
        if (this.tendu0==null) this.tendu0=t;
        if (t-this.tendu0>=60||this.estTendu(m,3)) { this.juger(evts,t,true); this.phase="haut"; this.rep=null; this.tendu0=null; }
      } else {
        this.tendu0=null;
        if (p<R.depart) { if (r.tHaut==null) r.tHaut=t; else if (t-r.tHaut>800&&!r.dit) { r.dit=1; evts.push({ type:"conseil", raison:this.ex==="squat"?"tendre":"bras" }); } }
      }
    }
    return this.sortie(evts,true,m);
  }

  pencheVu(l) { const v=l.map(k=>k.pen).filter(x=>x!=null); return v.length ? borne(mediane(v),-R.pencheMax,R.pencheMax) : this.roul; }
  /* même position qu'au calibrage, immobile, mais l'image penche autrement : le téléphone a glissé */
  aBouge(m) {
    const f=this.ref, meme=m.pen!=null && m.p<.12 && Math.abs(m.a1-f.a1)<5 && Math.abs(m.a2-f.a2)<5;
    if (!meme) { this.calme=[]; return false; }
    this.calme.push(m); if (this.calme.length>40) this.calme.shift();
    const y=this.calme.map(k=>k.yRef); if (Math.max(...y)-Math.min(...y)>.06*m.long) { this.calme=[]; return false; }
    if (m.t-this.calme[0].t<600||this.calme.length<5) return false;
    const d=this.pencheVu(this.calme); if (Math.abs(d-this.roul)<=R.pencheBouge) return false;
    this.roul=d; return true;
  }

  juger(evts,t,tendu) {
    const r=this.rep, f=this.ref, duree=t-r.t0;
    if (r.pmax<R.vraie || duree<R.court) return evts.push({ type:"ignore" });
    /* squat : c'est le bassin qui doit descendre (lever un genou ne compte pas) */
    if (this.ex==="squat" && r.y-f.y < .4*f.long) return evts.push({ type:"ignore" });
    const lim=Math.max(250,.25*duree);
    let raison=null;
    if (r.pmax<R.valable) raison = r.pmax>=R.presque ? "presque" : "bas";
    else if (r.faute.tombe>lim) raison="tombe";
    else if (r.faute.leve>lim) raison="leve";
    else if (!tendu) raison = this.ex==="squat" ? "tendre" : "bras";
    evts.push(raison ? { type:"no", raison, de:r.t0 } : { type:"rep" });
  }

  estTendu(m,marge=0) {
    const f=this.ref;                                 /* comparé à SA position de départ */
    if (this.ex==="squat") return m.a1>=borne(f.a1-10,150,160)+marge && m.a2>=borne(f.a2-10,150,160)+marge;
    return m.a1>=borne(f.a1-14,145,154)+marge;
  }

  mesurer(lm,w,h,dt) {
    const brut=enPixels(lm,w,h), P=redresser(brut,this.roul,w,h), noms=EX[this.ex].points;
    const libre=this.phase==="attente"||this.phase==="haut";
    const av=this.cote; if (this.cote==null||libre) this.cote=coteVu(P,noms,this.cote);
    if (av!=null&&av!==this.cote) this.lis=null;
    const q={}; for (const n of noms) { const k=P[PT[n][this.cote]]; if (k.v<R.vu||k.nx<-.03||k.nx>1.03||k.ny<-.03||k.ny>1.03) return null; q[n]=k; }
    const buste=dist(q.ep,q.ha); if (buste<8) return null;
    if (ecartEpaules(P,this.ex)>R.profilPerdu) return null;
    if (this.lis) {                                   /* un point qui « saute » est un raté */
      const lim=buste*(.35+dt/250);
      if (noms.some(n=>dist(q[n],this.lis[n])>lim)) { if (++this.sauts<4) return null; this.raz(); this.lis=null; }
    }
    this.sauts=0;
    const a=1-Math.exp(-dt/40); const s={};
    for (const n of noms) s[n]=this.lis ? { x:this.lis[n].x+a*(q[n].x-this.lis[n].x), y:this.lis[n].y+a*(q[n].y-this.lis[n].y) } : { x:q[n].x, y:q[n].y };
    this.lis=s;
    let m;
    if (this.ex==="squat") {
      const cuisse=this.ref?this.ref.long:dist(s.ha,s.ge);
      m={ a1:angle(s.ha,s.ge,s.ch), a2:angle(s.ep,s.ha,s.ge), long:cuisse, h:0, yRef:s.ha.y, xPied:s.ch.x,
          brut:1+(s.ha.y-s.ge.y)/cuisse, cible:s.ge.y };
      m.tendu=m.a1>=152&&m.a2>=152;
    } else {
      const bras=this.ref?this.ref.long:dist(s.ep,s.po), ht=(s.po.y-s.ep.y)/bras, h0=this.ref?this.ref.h:ht;
      m={ a1:angle(s.ep,s.co,s.po), a2:180, long:bras, h:ht, yRef:s.ep.y, xPied:s.ch.x,
          brut:(h0-ht)/Math.max(.2,h0-R.pompeBas), bassin:ecartBassin(s.ep,s.ha,s.ch), plat:horizontal(s.ep,s.ch), cible:s.po.y-R.pompeBas*bras };
      m.tendu=m.a1>=146&&ht>.75;
    }
    this.pf.push(m.brut); if (this.pf.length>3) this.pf.shift();
    m.p=med3(this.pf); m.pts=s; m.t=this.tAv; m.pen=penche(this.ex,brut,this.cote,w,h);
    const pc=redresser([{ x:this.ex==="squat"?s.ge.x:s.po.x, y:m.cible }],-this.roul,w,h)[0]; m.cible={ x:pc.x, y:pc.y, d:this.roul };
    return m;
  }

  sortie(evts,sur,m) {
    return { evts, sur, phase:this.phase, cote:this.cote, p:m?m.p:null, cible:m?m.cible:null,
      tendu:m?(this.ref?this.estTendu(m):m.tendu):false, bassin:m&&m.bassin!=null?(m.bassin>R.tombe?"tombe":m.bassin<-R.leve?"leve":""):null };
  }
}

/* penché mesuré sur une image, pour le calibrage du départ */
const pencheImage = (ex,lm,w,h) => { const P=enPixels(lm,w,h); return penche(ex,P,coteVu(P,EX[ex].points),w,h); };
const api={ PT, R, EX, Suivi, cadrage, pencheImage, mediane, angle, ecartEpaules, enPixels };
if (typeof module!=="undefined"&&module.exports) module.exports=api; else root.COMPTEUR=api;
})(typeof self!=="undefined"?self:this);
