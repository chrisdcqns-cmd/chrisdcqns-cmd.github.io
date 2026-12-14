/* ================== 🖨 DOCUMENTS À IMPRIMER (leçon du CCF, terrain, fiches papier quand il manque des tablettes) ==================
   Préremplis avec la classe, les équipes, le protocole (règles et réglages) et les données déjà saisies. */
const DOCS={
 commun:[['lecon','📅 Le déroulé du CCF','horaires, organisation, équipes, rôles'],['proto','📜 Le protocole','à afficher ou à distribuer'],['rep','🎯 Choix de la répartition','liste de la classe, l\'élève coche et signe'],['grille','📋 Grille d\'évaluation enseignant','degrés à entourer, une ligne par élève'],['res','📚 Ressources de l\'activité','celles des applis et celles ajoutées dans le CCF'],['emarg','✍ Feuille d\'émargement','noms, dates et signatures des élèves (onglet Présence)']],
 esc:[['esc-mur','🧗 Le mur et ses zones','dégaines, zones, points, prises bonus'],['esc-projet','📝 Projet d\'équipe','une fiche par équipe : voie, zone visée, prises bonus'],['esc-pass','👁 Fiche de l\'observateur','une fiche par équipe : rôles, hauteur, prises, fusibles, points']],
 bad:[['bad-terrain','🏸 Le terrain découpé en 6 zones','grand format'],['bad-panel','🎯 Panel de stratégies','une fiche par joueur, 4 terrains à colorier'],['bad-score','📝 Fiche score','une par match de poule : points, zones, stratégies'],['bad-coach','🧢 Fiche coach','stratégie choisie, changements, stratégie devinée'],['bad-poule','🏆 Tableau de poule','rencontres et classement']],
 ori:[['ori-kif','📝 KIFEKOI · projet du binôme','ordre des balises, N2 / N3, points annoncés, réchappes, répartition']],
 ct:[['ct-seance','📝 Feuille de séance collective','une par binôme'],['ct-indiv','❤️ Fiche individuelle','FC, ressentis, sensations, objectif'],['ct-formes','⏱ Les formes de travail','EMOM, AMRAP, FOR TIME']]};
let PRSEL=lget('ccf.prsel',{});
function printScreen(m){const c=needCls(m,'🖨 Documents à imprimer');if(!c)return;const S=ses(T.act,c.id),P=proto(T.act,S.voie);
 if(!P){m.innerHTML=`<div class="wrap"><h2 class="h2">🖨 Documents à imprimer</h2>${clsChips()}${noProto(S)}</div>`;return}
 const L=DOCS.commun.concat(DOCS[T.act]||[]),sel=PRSEL[T.act]||(PRSEL[T.act]=['lecon']);
 m.innerHTML=`<div class="wrap"><div class="noprint"><h2 class="h2">🖨 Documents à imprimer · CCF ${esc(ACTS[T.act].nom)}</h2>${clsChips()}
 <p class="mut">Préremplis avec la classe, les équipes et le protocole (tes modifications comprises). Coche les documents, vérifie l'aperçu, puis imprime (ou « Enregistrer en PDF »).</p>
 <div class="prl">${L.map(([k,t,d])=>`<label class="prc${sel.includes(k)?' on':''}"><input type="checkbox" ${sel.includes(k)?'checked':''} onchange="prSel('${k}',this.checked)"><span><b>${t}</b><small>${esc(d)}</small></span></label>`).join('')}</div>
 <div class="pra"><button class="b" onclick="prAll(1)">Tout cocher</button><button class="b" onclick="prAll(0)">Tout décocher</button><button class="b p" onclick="prGo()">🖨 Imprimer (${sel.length})</button></div>
 ${(S.eq||[]).length?'':'<p class="card warn">Pas encore d\'équipes : les fiches d\'équipe sortiront vierges. Forme les équipes dans 👥 Classe pour les préremplir.</p>'}</div>
 <div id="prdocs">${prDocs(sel,c,S,P)}</div></div>`}
function prSel(k,on){const L=PRSEL[T.act]||[];PRSEL[T.act]=on?L.concat(k):L.filter(x=>x!==k);lset('ccf.prsel',PRSEL);render()}
function prAll(on){PRSEL[T.act]=on?DOCS.commun.concat(DOCS[T.act]||[]).map(x=>x[0]):[];lset('ccf.prsel',PRSEL);render()}
function prGo(){if(!(PRSEL[T.act]||[]).length){toast('Coche au moins un document');return}document.documentElement.classList.add('prt');setTimeout(()=>{window.print();setTimeout(()=>document.documentElement.classList.remove('prt'),800)},100)}
addEventListener('afterprint',()=>document.documentElement.classList.remove('prt'));
function prDocs(sel,c,S,P){const order=DOCS.commun.concat(DOCS[T.act]||[]).map(x=>x[0]).filter(k=>sel.includes(k)),f={lecon:pdLecon,proto:pdProto,rep:pdRep,grille:pdGrille,res:pdRes,emarg:(c,S,P)=>pdEmarg(c,S,P,'*'),'esc-mur':pdEscMur,'esc-projet':pdEscProjet,'esc-pass':pdEscPass,'bad-terrain':pdBadTerrain,'bad-panel':pdBadPanel,'bad-score':pdBadScore,'bad-coach':pdBadCoach,'bad-poule':pdBadPoule,'ct-seance':pdCtSeance,'ct-indiv':pdCtIndiv,'ct-formes':pdCtFormes,'ori-kif':pdCoKif};
 return order.map(k=>f[k]?f[k](c,S,P):'').join('')||'<p class="mut">Aucun document coché.</p>'}
/* en-tête commun + page */
function pdHead(P,S,c,titre,nom){return window.EPSR?EPSR.htmlHead({act:'CCF '+P.apsa,titre,ca:P.ca,ac:COL,nom:nom||'',classe:c.nom,date:dFR(S.date)}):`<h2>CCF ${esc(P.apsa)} — ${esc(titre)} · ${esc(c.nom)}</h2>`}
const pg=(h,land)=>`<section class="pdoc${land?' land':''}">${h}</section>`;
const box=n=>'<span class="bx"></span>'.repeat(n||1);
const blank=(n,h)=>Array.from({length:n},()=>`<div class="ln" style="height:${h||26}px"></div>`).join('');
function teamsOr(S,n,size){const T0=(S.eq||[]).filter(t=>(t.el||[]).length);return T0.length?T0:Array.from({length:n},(_,i)=>({id:'',nom:(size===4?'Équipe ':'Binôme ')+'……',el:Array(size).fill('')}))}
const nm=(c,k)=>k?esc(pname(c,k)):'&nbsp;';

/* ---------- communs ---------- */
function pdLecon(c,S,P){const J=P.jeu,act=P.act,E=(S.eq||[]).filter(t=>(t.el||[]).length),e=typeof ccfList==='function'?ccfList(Date.now()-200*864e5).find(x=>x.act===act&&x.cls.includes(c.id)&&x.day===S.date):null,st=derRows(S,P,e).map(x=>[x.t,x.min?x.min+' min':'',x.ev,hmFR(x.h)]);
 return pg(`${pdHead(P,S,c,'Le déroulé du CCF')}<div class="pd-oe"><b>Objectif de l'épreuve.</b> ${esc(P.oe)}</div>
 <table class="ptb"><thead><tr><th style="width:70px">Horaire</th><th>Déroulement</th><th style="width:110px">Durée</th><th style="width:120px">Évalué</th></tr></thead><tbody>${st.map(x=>`<tr><td>${esc(x[3]||'')}</td><td>${esc(x[0])}</td><td>${esc(x[1]||'')}</td><td>${esc(x[2]||'')}</td></tr>`).join('')}</tbody></table>
 <h4>Organisation de l'épreuve</h4><ul class="pul">${P.principe.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 <h4>Règles</h4><ul class="pul">${P.fin.afl.concat(P.fil.retenus.map(id=>aflFil(P,id)).filter(Boolean)).flatMap(a=>(a.regles||[]).map(r=>`<li><b>${esc(a.code)}</b> · ${esc(r)}</li>`)).join('')}</ul>
 ${(JEU_LAB[act]||[]).filter(x=>x[2]).length?`<h4>Règles de calcul retenues</h4><ul class="pul">${(JEU_LAB[act]||[]).filter(x=>x[2]).map(([k,l])=>`<li>${esc(l)} : ${esc(jeuTxt(act,k,J[k]))}</li>`).join('')}</ul>`:''}
 <h4>${act==='esc'?'Équipes':'Binômes'}</h4>${E.length?`<div class="pteams">${E.map(t=>`<div><b>${esc(t.nom)}${t.g?' · poule '+esc(t.g):''}</b><br>${t.el.map(k=>esc(pname(c,k))).join('<br>')}</div>`).join('')}</div>`:blank(4)}
 <h4>Notes</h4>${blank(3)}`)}
function pdProto(c,S,P){return pg(pdHead(P,S,c,'Protocole')+protoHtml(P,false))}
function pdRep(c,S,P){const X=P.fil.retenus.map(id=>aflFil(P,id)||{});
 return pg(`${pdHead(P,S,c,'Choix de la répartition des points')}<p>${esc(P.fil.titre)} (${P.fil.pts} points) : ${X.map((a,j)=>`<b>${j?'AFLY':'AFLX'} = ${esc(a.code)}</b> (${esc(a.decl||a.off)})`).join(' ; ')}. Avant l'évaluation de fin de séquence, je coche la répartition que je choisis et je signe.</p>
 <table class="ptb"><thead><tr><th>Élève</th>${P.fil.reps.map(r=>`<th class="c">${X.map((a,j)=>esc(a.code)+' '+repPts(r)[j]).join('<br>')}</th>`).join('')}<th style="width:120px">Signature</th></tr></thead><tbody>${people(c).map(p=>{const ix=ixOf(P.act,c.id,p.k),ev=evOf(P.act,c.id,p.k),r=repOf(P,ev,ix);return `<tr><td>${esc(p.full)}</td>${P.fil.reps.map(x=>`<td class="c">${r===x?'☒':'☐'}</td>`).join('')}<td></td></tr>`}).join('')}</tbody></table>`)}
function pdGrille(c,S,P){const A=P.fin.afl,F=P.fil.retenus.map(id=>aflFil(P,id)||{});
 return pg(`${pdHead(P,S,c,'Grille d\'évaluation')}<p class="sm">Entoure le degré ; fin de séquence : note dans la fourchette du degré. Fil de séquence : points selon la répartition (${Object.keys(P.fil.bareme).map(n=>'sur '+n+' : '+P.fil.bareme[n].map(fr).join(' / ')).join(' · ')}).</p>
 <table class="ptb sm2"><thead><tr><th>Élève</th>${A.map(a=>`<th class="c">${esc(a.code)} /${a.pts}<br><small>${a.deg.map((g,d)=>(d+1)+' : '+fr(g.min)+'-'+fr(g.max)).join(' · ')}</small></th>`).join('')}${F.map(a=>`<th class="c">${esc(a.code)}</th>`).join('')}<th class="c">Rép.</th><th class="c">/20</th></tr></thead>
 <tbody>${people(c).map(p=>`<tr><td>${esc(p.full)}</td>${A.map(()=>`<td class="c">1 2 3 4 <span class="nt">……</span></td>`).join('')}${F.map(()=>`<td class="c">1 2 3 4</td>`).join('')}<td class="c">${esc(repOf(P,evOf(P.act,c.id,p.k),ixOf(P.act,c.id,p.k))||'')}</td><td></td></tr>`).join('')}</tbody></table>`,true)}
function pdRes(c,S,P){const R=ownRes(P.act).concat(appRes(P.act,false));
 return pg(`${pdHead(P,S,c,'Ressources')}${R.map(r=>`<div class="pres"><b>${esc(r.titre)}</b> <small>${esc(r.src||'')}</small>${r.img?`<br><img src="${esc(r.img)}" alt="">`:''}<p>${nl2br(r.texte||'')}</p></div>`).join('')||'<p>Aucune ressource.</p>'}`)}

/* ---------- escalade ---------- */
function escWallSvg(J){const W=330,H=560,x0=90,w=150,top=30,bot=H-20,n=J.nDeg,y=d=>bot-(bot-top)*d/(n+1),zp=[0,J.z1,J.z2,J.z3,J.z4],bz=[0,J.b1,J.b2,J.b3,n+1],cols=['','#E8F4EC','#D2EBDC','#B9E0C8','#9ED3B2'];
 let s=`<svg viewBox="0 0 ${W} ${H}" class="wall" xmlns="http://www.w3.org/2000/svg">`;
 for(let z=1;z<=4;z++){const y1=y(bz[z]),y0=y(bz[z-1]);s+=`<rect x="${x0}" y="${y1}" width="${w}" height="${y0-y1}" fill="${cols[z]}" stroke="#2E7D4F" stroke-width="1.5"/><text x="${x0+w+10}" y="${(y0+y1)/2-4}" font-size="15" font-weight="800" font-family="Arial">Z${z} · coef ×${z}</text><text x="${x0+w+10}" y="${(y0+y1)/2+14}" font-size="12" font-family="Arial">${escZPts(J,z)} pts${z===4?' (TOP)':''}</text>`}
 for(let d=1;d<=n;d++)s+=`<line x1="${x0+w/2-14}" y1="${y(d)}" x2="${x0+w/2+14}" y2="${y(d)}" stroke="#14171C" stroke-width="2"/><circle cx="${x0+w/2+18}" cy="${y(d)}" r="4" fill="none" stroke="#14171C" stroke-width="2"/><text x="${x0-10}" y="${y(d)+4}" text-anchor="end" font-size="13" font-family="Arial">D${d}</text>`;
 s+=`<text x="${x0-10}" y="${y(n+1)+4}" text-anchor="end" font-size="13" font-weight="800" font-family="Arial">TOP</text><line x1="${x0-4}" y1="${bot}" x2="${x0+w+4}" y2="${bot}" stroke="#14171C" stroke-width="3"/><text x="${x0+w/2}" y="${H-4}" text-anchor="middle" font-size="12" font-family="Arial">sol</text></svg>`;return s}
function pdEscMur(c,S,P){const J=P.jeu;return pg(`${pdHead(P,S,c,'Le mur et ses zones')}<div class="pflex">${escWallSvg(J)}<div><p><b>La zone est validée lorsque le bassin dépasse la dégaine.</b></p><ul class="pul"><li>Zone 1 : sol → D${J.b1}</li><li>Zone 2 : D${J.b1} → D${J.b2}</li><li>Zone 3 : D${J.b2} → D${J.b3}</li><li>Zone 4 : D${J.b3} → TOP (+${J.top} pts)</li></ul>
 <p><b>Points de zone :</b> ${esc(jeuTxt('esc','exact',J.exact))} ; ${esc(jeuTxt('esc','cumul',J.cumul))}.</p>${escBonusOn(J)?`<p><b>Prises bonus :</b> ${escNbBonus(J,2)}${escNbBonus(J,2)>1?' (1 si la zone 1 est visée)':''}. Utilisée = +${J.bonusVal} × coef de la zone ; oubliée : ${esc(jeuTxt('esc','bonusNeg',J.bonusNeg))}.</p>`:''}<p><b>Voies tirées au sort :</b><br>A : ……………………………<br>B : ……………………………</p></div></div>`)}
function pdEscProjet(c,S,P){const J=P.jeu;return teamsOr(S,3,J.nEq).map(t=>{const F=t.id?get('tm:'+P.act+':'+c.id+':'+t.id)||{}:{},pass=(F.pass||[]).filter(p=>t.el.includes(p.el)),ord=t.el.slice().sort((a,b)=>{const i=pass.findIndex(p=>p.el===a),j=pass.findIndex(p=>p.el===b);return (i<0?99:i)-(j<0?99:j)});
 return pg(`${pdHead(P,S,c,'Projet d\'équipe ('+J.projet+' min)',t.nom)}<p>Voie A : <b>${esc((F.voies||{}).A||'……………………')}</b> &nbsp; Voie B : <b>${esc((F.voies||{}).B||'……………………')}</b></p>
 <table class="ptb"><thead><tr><th>N°</th><th>Grimpeur</th><th>Voie</th><th>Zone visée</th>${escBonusOn(J)?`<th>Prise bonus 1<br><small>zone · repère</small></th>${escNbBonus(J,2)>1?'<th>Prise bonus 2<br><small>zone · repère (pas si Z1)</small></th>':''}`:''}<th>Points prévus</th><th>🙋 Répartition</th></tr></thead><tbody>${ord.map((k,i)=>`<tr style="height:46px"><td class="c">${i+1}</td><td>${nm(c,k)}</td><td class="c">A ☐ &nbsp;B ☐</td><td class="c">Z1 ☐ Z2 ☐<br>Z3 ☐ Z4 ☐</td>${escBonusOn(J)?`<td>Z… ·</td>${escNbBonus(J,2)>1?'<td>Z… ·</td>':''}`:''}<td></td><td class="sm">${P.fil.reps.map(r=>'☐ '+r).join('<br>')}</td></tr>`).join('')}</tbody></table>
 <p class="sm">Points prévus = points de la zone (Z1 ${escZPts(J,1)}, Z2 ${escZPts(J,2)}, Z3 ${escZPts(J,3)}, Z4 ${escZPts(J,4)})${escBonusOn(J)?` + ${J.bonusVal} × coef de chaque prise bonus`:''}. Total prévu de l'équipe : ……… pts. Régulation possible ${J.regul} min après le passage du 1er grimpeur.</p>`)}).join('')}
function pdEscPass(c,S,P){const J=P.jeu,hs=['sous D1'].concat(Array.from({length:J.nDeg},(_,i)=>'D'+(i+1))).concat('TOP');
 return teamsOr(S,3,J.nEq).map(t=>pg(`${pdHead(P,S,c,'Fiche de l\'observateur',t.nom)}<p class="sm">Entoure la dernière dégaine dépassée par le bassin ; ${escBonusOn(J)?'coche les prises bonus utilisées (✓) ou oubliées (✗).':''}</p>
 <table class="ptb sm2"><thead><tr><th>Grimpeur</th><th>Assureur / contre-ass. / observ.</th><th>Hauteur atteinte</th>${escBonusOn(J)?`<th>Bonus 1</th>${escNbBonus(J,2)>1?'<th>Bonus 2</th>':''}`:''}<th>Fusibles</th><th>Points</th></tr></thead><tbody>${t.el.map(k=>`<tr style="height:58px"><td>${nm(c,k)}</td><td class="sm">A : ……………<br>CA : ……………<br>O : ……………</td><td class="sm">${hs.join(' · ')}</td>${escBonusOn(J)?`<td class="c">✓ ☐ ✗ ☐</td>${escNbBonus(J,2)>1?'<td class="c">✓ ☐ ✗ ☐</td>':''}`:''}<td></td><td></td></tr>`).join('')}</tbody></table><p><b>Score de l'équipe : ……… pts</b> (projet : ……… pts)</p>`)).join('')}

/* ---------- badminton ---------- */
function pdBadTerrain(c,S,P){return pg(`${pdHead(P,S,c,'Le terrain découpé en 6 zones')}<div class="pbig">${courtSvg(P.jeu)}</div><p>Fond du terrain à gauche, filet à droite. Une stratégie = les zones visées sur le terrain adverse.</p><ul class="pul"><li>Point gagné sur une touche ou une faute de l'adversaire : ${P.jeu.pFaute} pt</li><li>Point direct (volant au sol sans être touché) dans une zone de la stratégie : ${P.jeu.pDirect} pts ; ailleurs : ${P.jeu.pHors} pt</li><li>Stratégie adverse devinée en fin de match : +${P.jeu.pDevine} pts (${esc(jeuTxt('bad','devine',P.jeu.devine))})</li></ul>`)}
function pdBadPanel(c,S,P){const J=P.jeu,ks=(S.eq||[]).flatMap(t=>t.el||[]),L=ks.length?ks:['','','',''];
 return L.map(k=>pg(`${pdHead(P,S,c,'Mon panel de '+J.nStrat+' stratégies',k?pname(c,k):'')}<p>Colorie les zones visées pour chaque stratégie (création : ${J.tPanel} min). Le coach en choisira une pour le match.</p><div class="ppan">${Array.from({length:J.nStrat},(_,i)=>`<div><b>Stratégie ${i+1}</b> : ……………………${courtSvg(J)}</div>`).join('')}</div>
 <p>🙋 Ma répartition : ${P.fil.reps.map(r=>'☐ '+P.fil.retenus.map(id=>(aflFil(P,id)||{}).code).map((x,j)=>x+' '+repPts(r)[j]).join(' / ')).join(' &nbsp; ')}</p>`)).join('')}
function badPairs(S){const E=(S.eq||[]).filter(t=>(t.el||[]).length),G={};E.forEach(t=>(G[t.g||'']=G[t.g||'']||[]).push(t));const R=[];Object.keys(G).forEach(g=>{const L=G[g];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)R.push([L[i],L[j],g])});return R}
function pdBadScore(c,S,P){const J=P.jeu,M=badPairs(S),L=M.length?M:Array.from({length:4},()=>[{nom:'……………',el:[]},{nom:'……………',el:[]},'']);
 const grid=()=>Array.from({length:J.sets},(_,s)=>`<table class="ptb sc"><tr><th rowspan="2">Set ${s+1}</th>${Array.from({length:(+J.ecart?J.max:J.pts)},(_,i)=>`<th>${i+1}</th>`).join('')}</tr><tr>${Array.from({length:(+J.ecart?J.max:J.pts)},()=>'<td></td>').join('')}</tr></table>`).join('');
 return L.map(([a,b,g])=>pg(`${pdHead(P,S,c,'Fiche score',(a.nom||'')+' contre '+(b.nom||''))}<p class="sm">${g?'Poule '+esc(g)+' · ':''}Arbitre : ……………………… · Dans chaque case : <b>F</b> = point sur touche/faute de l'adversaire, ou le <b>n° de zone</b> (1 à 6) pour un point direct. Set : ${esc(jeuTxt('bad','ecart',J.ecart))}.</p>
 ${[a,b].map(t=>`<h4>${esc(t.nom)} · joueur : ${t.el&&t.el.length?t.el.map(k=>esc(pfirst(c,k))).join(' / '):'……………'}</h4>${grid()}`).join('')}
 <table class="ptb"><thead><tr><th></th><th>Points × ${J.pFaute} (F, hors stratégie)</th><th>Points directs stratégie × ${J.pDirect}</th><th>Stratégie devinée +${J.pDevine}</th><th>Total</th><th>Sets gagnés</th></tr></thead><tbody>${[a,b].map(t=>`<tr style="height:34px"><td>${esc(t.nom)}</td><td></td><td></td><td></td><td></td><td></td></tr>`).join('')}</tbody></table><p class="sm">Le total se calcule en fin de match, avec les fiches coach (stratégies). 1 set partout : ${esc(jeuTxt('bad','nul',J.nul))}.</p>`)).join('')}
function pdBadCoach(c,S,P){const J=P.jeu,T0=teamsOr(S,4,2);
 return T0.map(t=>pg(`${pdHead(P,S,c,'Fiche coach',t.nom)}<p>Joueur : ……………………… · Coach : ……………………… · Adversaire : ………………………</p>
 <div class="ppan">${['Stratégie choisie (début de match, '+J.tChoix+' min)','Changement au temps mort / entre les sets','Changement (2e)','Stratégie adverse devinée (fin de match)'].map(x=>`<div><b>${esc(x)}</b><br><small>au point n° ……… du set ………</small>${courtSvg(J)}</div>`).join('')}</div>
 <p class="sm">Temps mort : ${J.tTM} s (${J.tmN||1} par set) · ${J.tEntre} min entre les sets. Cache bien ta stratégie !</p>`)).join('')}
function pdBadPoule(c,S,P){const E=(S.eq||[]).filter(t=>(t.el||[]).length),G={};E.forEach(t=>(G[t.g||'']=G[t.g||'']||[]).push(t));const keys=Object.keys(G);
 const tab=(L,g)=>`<h4>${g?'Poule '+esc(g):'Poule'}</h4><table class="ptb"><thead><tr><th></th>${L.map(t=>`<th class="c">${esc(t.nom)}</th>`).join('')}<th>Victoires</th><th>Points marqués</th><th>Rang</th></tr></thead><tbody>${L.map(x=>`<tr style="height:38px"><td>${esc(x.nom)}</td>${L.map(y=>`<td class="${x===y?'xx':''}"></td>`).join('')}<td></td><td></td><td></td></tr>`).join('')}</tbody></table>`;
 const blankL=Array.from({length:P.jeu.poule},()=>({nom:'……………'}));
 return pg(`${pdHead(P,S,c,'Tableau de poule')}<p class="sm">Dans chaque case : le score du match (points marqués). Classement : nombre de victoires, puis points marqués.</p>${keys.length?keys.map(g=>tab(G[g],g)).join(''):tab(blankL,'')}`,true)}

/* ---------- cross training ---------- */
function pdCtSeance(c,S,P){const J=P.jeu;return teamsOr(S,4,2).map(t=>pg(`${pdHead(P,S,c,'Feuille de séance collective',t.nom)}
 <p><b>Forme de travail :</b> ☐ EMOM &nbsp; ☐ AMRAP &nbsp; ☐ FOR TIME &nbsp;&nbsp; <b>Répartition :</b> ☐ les 2 en même temps &nbsp; ☐ en alternance</p>
 <p>Durée : ……… min · Tours visés : ……… · Temps de travail : ……… · Repos : ……… · Rotations : ………</p>
 <table class="ptb"><thead><tr><th>Partenaire</th><th>Objectif personnel</th><th style="width:90px">FC cible</th></tr></thead><tbody>${t.el.map(k=>`<tr style="height:36px"><td>${nm(c,k)}</td><td></td><td></td></tr>`).join('')}</tbody></table>
 <h4>Échauffement</h4>${blank(3)}
 <h4>Exercices</h4><table class="ptb"><thead><tr><th>Exercice</th><th>Muscles travaillés</th><th>Répétitions / temps</th><th>Pour qui</th></tr></thead><tbody>${Array.from({length:7},()=>'<tr style="height:30px"><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table>
 <h4>Réchappe prévue</h4>${blank(2)}<h4>Étirements / retour au calme</h4>${blank(2)}<p class="sm">Concertation : ${J.concert} min · séance de ${J.seanceMin} à ${J.seanceMax} min.</p>`)).join('')}
function pdCtIndiv(c,S,P){const ks=(S.eq||[]).flatMap(t=>t.el||[]),L=ks.length?ks:['','','',''];
 const sc=l=>`<tr><td>${l}</td>${Array.from({length:10},(_,i)=>`<td class="c">${i+1}</td>`).join('')}</tr>`;
 return L.map(k=>pg(`${pdHead(P,S,c,'Fiche individuelle',k?pname(c,k):'')}<p>FC de repos : ……… bpm · FC cible : ……… bpm · Exercices (s'ils sont différents de mon partenaire) : ………………………………</p>
 <h4>Fréquences cardiaques relevées</h4><table class="ptb"><tr><th>Tour / minute</th>${Array.from({length:10},()=>'<td style="height:28px"></td>').join('')}</tr><tr><th>FC (bpm)</th>${Array.from({length:10},()=>'<td style="height:28px"></td>').join('')}</tr></table>
 <h4>Ressentis (entoure)</h4><table class="ptb">${sc('Musculaire')}${sc('Respiratoire')}${sc('Fatigue générale')}</table>
 <h4>Sensations</h4>${blank(3)}<p><b>Mon objectif est atteint :</b> ☐ oui ☐ en partie ☐ non &nbsp;&nbsp; <b>Réchappe utilisée :</b> ☐ oui ☐ non</p>
 <p>🙋 Ma répartition : ${P.fil.reps.map(r=>'☐ '+P.fil.retenus.map(id=>(aflFil(P,id)||{}).code).map((x,j)=>x+' '+repPts(r)[j]).join(' / ')).join(' &nbsp; ')}</p>`)).join('')}
function pdCtFormes(c,S,P){return pg(`${pdHead(P,S,c,'Les formes de travail')}${Object.keys(FORMES).map(f=>`<div class="pres"><b style="font-size:20px">${f}</b><p>${esc(FORMES[f])}</p></div>`).join('')}<div class="pres"><b>Prendre sa fréquence cardiaque</b><p>Deux doigts (index et majeur) sur l'artère du cou ou du poignet, jamais le pouce. Compte les battements pendant 15 secondes et multiplie par 4.</p></div>`)}
