/* EPS – Autonomie et numérique : 🎯 TERRAIN À ZONES COMMUN (sorti de badminton/index.html le 13/12/2026, demande de l'enseignant : « reprendre
   la base existante, pas de doublons »). Même code que le badminton (géométrie d'une moitié vue par le receveur, zones rXcY avec bornes en mètres,
   règles n normale / b bonifiée / x interdite / g dégressive / o supprimée, cibles, impacts, noms, compteurs par zone), rendu générique :
   EPSZ.court(G) avec G = {CL longueur, CW largeur, NET position du filet (m), lines(L, pre) tracés propres à l'activité, alley(pre, U),
   inCourt(pre, x, y), bg / fg couleurs du sol et de l'aire de jeu, rows / cols noms des bandes, tout, labelOn, label, pcol}.
   Badminton : terrain de 13,40 × 6,10 m ; Tennis de table : table de 2,74 × 1,525 m. */
(function () {
  if (window.EPSZ) return;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function court(G) {
    const CL = G.CL, CW = G.CW, NET = G.NET;
function toHalf(x,y){return x<NET?{side:0,d:NET-x,l:y}:{side:1,d:x-NET,l:CW-y}}
function fromHalf(side,d,l){return side?{x:NET+d,y:CW-l}:{x:NET-d,y:l}}
function inCourt(pre,x,y){if(G.inCourt)return G.inCourt(pre,x,y);return x>=0&&x<=CL&&y>=0&&y<=CW}
/* who = joueur qui VISE la moitié (0 = A, 1 = B) : avec pre.asym, B a ses propres bornes (profB, latB) — réguler le niveau */
function bkey(k,who,pre){return who===1&&pre&&pre.asym?k+'B':k}
function bounds(pre,who){const P0=(pre[bkey('prof',who,pre)]||pre.prof||[]),L0=(pre[bkey('lat',who,pre)]||pre.lat||[]);return{pd:P0.slice(0,Math.max(0,(pre.np||1)-1)).map(Number).sort((a,b)=>a-b),pl:L0.slice(0,Math.max(0,(pre.nl||1)-1)).map(Number).sort((a,b)=>a-b)}}
function zoneOf(pre,d,l,who){const {pd,pl}=bounds(pre,who);return 'r'+pd.filter(b=>d>=b).length+'c'+pl.filter(b=>l>=b).length}
function zoneRule(pre,z){const r=(pre.zones||{})[z];return r?{m:r.m||'n',v:r.v==null?1:+r.v}:{m:'n',v:1}}
function zoneIds(pre){const out=[];for(let r=0;r<(pre.np||1);r++)for(let c=0;c<(pre.nl||1);c++)out.push('r'+r+'c'+c);return out}
function zoneName(pre,z){const r=+z[1],c=+z[3],np=pre.np||1,nl=pre.nl||1;
  const RW=G.rows||[['Avant','Arrière'],['Avant','Milieu','Arrière']],CO=G.cols||[['côté gauche','côté droit'],['couloir gauche','centre','couloir droit']],R=np===1?'':(np===2?RW[0]:RW[1])[r],Cc=nl===1?'':(nl===2?CO[0]:CO[1])[c];
  return (R+' '+Cc).trim()||(G.tout||'Tout le terrain')}
function applies(pre,w){return !pre.pour||pre.pour==='ab'||(pre.pour==='a'&&w===0)||(pre.pour==='b'&&w===1)}
function nextVal(pre,R,w,z){const r=zoneRule(pre,z);if(!applies(pre,w))return 1;
  if(r.m==='g'){const D=pre.deg&&pre.deg.length?pre.deg:[1000,100,10,1];return D[Math.min((R&&R.cnt[w][z])||0,D.length-1)]}return r.v}
const ZCOL={o:'rgba(10,30,60,.42)',n:'rgba(255,255,255,0)',b:'rgba(255,190,0,.6)',x:'rgba(220,38,38,.5)',g:'rgba(0,214,170,.32)'};
const PCOL=G.pcol||['#FFB703','#FF5D8F'];
function svg(o){
  const pre=o.pre,U=100,R=o.R||null,flip=!!o.flip;let z='';
  /* zones sur les deux moitiés (chaque moitié avec les bornes du joueur qui la vise) */
  const anyV=zoneIds(pre).some(id=>{const r=zoneRule(pre,id);return r.m!=='n'||r.v!==1});
  let dz='';const DL=(x1,y1,x2,y2)=>`<line x1="${x1*U}" y1="${y1*U}" x2="${x2*U}" y2="${y2*U}" stroke="rgba(150,240,255,.28)" stroke-width="18" pointer-events="none"/><line x1="${x1*U}" y1="${y1*U}" x2="${x2*U}" y2="${y2*U}" stroke="#bff6ff" stroke-width="6" stroke-dasharray="24 14" pointer-events="none"/>`;
  for(let side=0;side<2;side++){const hitter=1-(flip?1-side:side),bb=bounds(pre,hitter),dB=[0,...bb.pd,NET],lB=[0,...bb.pl,CW];
   if(o.dash!==false){bb.pd.forEach(d=>{const x=side?NET+d:NET-d;dz+=DL(x,0,x,CW)});bb.pl.forEach(l=>{const y=fromHalf(side,0,l).y;dz+=DL(side?NET:0,y,side?CL:NET,y)})}
   for(let r=0;r<dB.length-1;r++)for(let c=0;c<lB.length-1;c++){
    const id='r'+r+'c'+c,ru=zoneRule(pre,id),p1=fromHalf(side,dB[r],lB[c]),p2=fromHalf(side,dB[r+1],lB[c+1]);
    const x=Math.min(p1.x,p2.x)*U,y=Math.min(p1.y,p2.y)*U,w=Math.abs(p2.x-p1.x)*U,h=Math.abs(p2.y-p1.y)*U;
    const sel=o.sel===id;
    z+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ZCOL[ru.m]}" ${ru.m==='x'?'style="fill:url(#hatch)"':''} stroke="${sel?'#fff':'none'}" stroke-width="${sel?10:0}" stroke-dasharray="${sel?'20 12':''}" data-z="${id}"/>`;
    if(o.counts&&R&&ru.m!=='o'&&ru.m!=='x'){const n=R.det.filter(({p})=>p.w===hitter&&!p.f&&p.z===id).length,tot=R.sc[hitter]||0,fs=Math.min(56,Math.max(26,Math.min(w,h)/3.4));
      z+=`<text x="${x+w/2}" y="${y+h/2}" text-anchor="middle" font-size="${fs}" font-weight="900" fill="${PCOL[hitter]}" stroke="#0b2440" stroke-width="3" paint-order="stroke" pointer-events="none">${n}</text><text x="${x+w/2}" y="${y+h/2+fs*.95}" text-anchor="middle" font-size="${fs*.62}" font-weight="800" fill="#fff" pointer-events="none">${tot?Math.round(n/tot*100):0} %</text>`}
    else if(o.labels!==false&&ru.m!=='o'&&(G.labelOn?G.labelOn(pre,ru,anyV):anyV)){
      const d0=ru.m==='x'?'⛔':ru.m==='g'?(R?nextVal(pre,R,hitter,id):(pre.deg||[1000])[0]):ru.m==='b'?'★'+ru.v:ru.v,v=G.label?G.label(pre,id,ru,hitter,R,d0):d0;
      const fs=Math.min(70,Math.max(30,Math.min(w,h)/3));
      z+=`<text x="${x+w/2}" y="${y+h/2+fs*.35}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="rgba(255,255,255,.85)" pointer-events="none">${v}</text>`}}}
  /* cibles */
  (pre.cibles||[]).forEach((t,i)=>{for(let side=0;side<2;side++){const p=fromHalf(side,t.d,t.l);
    z+=`<circle cx="${p.x*U}" cy="${p.y*U}" r="${t.r*U}" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="6" stroke-dasharray="14 8" ${o.mode==='edit'?`data-cb="${i}"`:''}/><text x="${p.x*U}" y="${p.y*U+14}" text-anchor="middle" font-size="40" font-weight="800" fill="#fff" pointer-events="none">+${t.v}</text>`}});
  const L=(x1,y1,x2,y2,w)=>`<line x1="${x1*U}" y1="${y1*U}" x2="${x2*U}" y2="${y2*U}" stroke="#fff" stroke-width="${w||5}"/>`;
  let li=`<rect x="0" y="0" width="${CL*U}" height="${CW*U}" fill="none" stroke="#fff" stroke-width="6"/>`+(G.lines?G.lines(L,pre):'');
  li+=`<line x1="${NET*U}" y1="-40" x2="${NET*U}" y2="${CW*U+40}" stroke="#fff" stroke-width="8" stroke-dasharray="18 12"/>`;
  const alley=G.alley?G.alley(pre,U):'';
  /* impacts */
  let dots='';(o.pts||[]).forEach((p,i,a)=>{if(p.x==null)return;const last=i===a.length-1&&o.mode==='play',col=p.w!=null?PCOL[p.w]:(p.ok?'#2ee59d':'#ff4d4d');
    dots+=p.f||p.ok===false?`<g transform="translate(${p.x*U},${p.y*U})" pointer-events="none"><line x1="-18" y1="-18" x2="18" y2="18" stroke="${col}" stroke-width="9"/><line x1="18" y1="-18" x2="-18" y2="18" stroke="${col}" stroke-width="9"/></g>`
      :`<circle cx="${p.x*U}" cy="${p.y*U}" r="${last?24:16}" fill="${col}" stroke="#0b2440" stroke-width="4" pointer-events="none"/>`});
  if(o.pend&&o.pend.x!=null)dots+=`<circle cx="${o.pend.x*U}" cy="${o.pend.y*U}" r="30" fill="none" stroke="#fff" stroke-width="8" pointer-events="none"><animate attributeName="r" values="22;34;22" dur="1s" repeatCount="indefinite"/></circle>`;
  /* noms des joueurs de chaque côté */
  let nm='';if(o.names){const [a,b]=o.names,left=flip?b:a,right=flip?a:b;
    nm=`<text x="${NET*U/2}" y="-22" text-anchor="middle" font-size="46" font-weight="800" fill="${PCOL[flip?1:0]}">${esc(left)}</text><text x="${(NET+CL)/2*U}" y="-22" text-anchor="middle" font-size="46" font-weight="800" fill="${PCOL[flip?0:1]}">${esc(right)}</text>`}
  return `<svg class="court" id="${o.id||'court'}" viewBox="-90 -90 ${CL*U+180} ${CW*U+180}" xmlns="http://www.w3.org/2000/svg">
   <defs><pattern id="hatch" width="28" height="28" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="rgba(220,38,38,.35)"/><line x1="0" y1="0" x2="0" y2="28" stroke="rgba(255,255,255,.55)" stroke-width="8"/></pattern></defs>
   <rect x="-90" y="-90" width="${CL*U+180}" height="${CW*U+180}" fill="${G.bg||'#0a4f96'}" rx="30"/>
   <rect x="0" y="0" width="${CL*U}" height="${CW*U}" fill="${G.fg||'#1769b8'}"/>${alley}${z}${li}${dz}${dots}${nm}</svg>`;
}
function svgPt(svg,ev){const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());return{x:q.x/100,y:q.y/100}}
    return { CL: CL, CW: CW, NET: NET, ZCOL: ZCOL, PCOL: PCOL, toHalf: toHalf, fromHalf: fromHalf, inCourt: inCourt, bkey: bkey, bounds: bounds, zoneOf: zoneOf, zoneRule: zoneRule, zoneIds: zoneIds, zoneName: zoneName, applies: applies, nextVal: nextVal, svg: svg, svgPt: svgPt };
  }
  window.EPSZ = { court: court };
})();
