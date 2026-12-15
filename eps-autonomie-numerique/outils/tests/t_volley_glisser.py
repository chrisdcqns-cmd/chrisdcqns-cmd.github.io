import asyncio, sys, subprocess, time, json
# 🧰 Installation et 🏐 Matchs par glisser (Volley, 04/12/2026). python3 t_volley_glisser.py <racine du dépôt>
ROOT=sys.argv[1] if len(sys.argv)>1 else "."
B="http://localhost:8875/eps-autonomie-numerique/volley/"; CL="2GT3"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Chloé LAURENT","Adam MICHEL","Inès GARCIA","Léo DAVID","Manon BERTRAND","Nathan ROUX","Sarah VINCENT","Tom FOURNIER","Zoé GIRARD"]
now=int(time.time()*1000)
TABS={"items":{f"tab{i}":{"id":f"tab{i}","nom":f"Tablette {i}","app":"volley","at":now,"mode":"eleve"} for i in range(1,6)},"pend":{},"since":0}
SEED=("try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
 "localStorage.setItem('eps.tabs.v1','"+json.dumps(TABS)+"');}catch(e){}")
TEACH="localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));"
SETUP="""(function(){var c=S.classes.find(function(x){return x.nom==='%s'});if(!c)return 'nocls';
 if(!(c.equipes||[]).length){var E=c.eleves,N=['Les Aigles','Les Lynx','Les Requins','Les Tigres','Les Faucons'];c.equipes=N.map(function(n,i){return {id:'q'+i,nom:n,el:E.slice(i*3,i*3+3).map(function(e){return e.id})}});}
 c.plans=c.plans||{};var d=today();c.plans[d]={u:Date.now(),ter:{1:['q0','q1'],2:['q2','q3']},arb:{q4:{}},tab:{tab1:'q0',tab2:'q1',tab3:'q2',tab4:'q3',tab5:'q4'},msg:'Échauffement en autonomie, puis matchs en 15 points',sit:[]};
 var t=c.equipes[0],j=jour(t);j.coach=t.el[0];save();return c.id})()""" % CL

from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8876","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B2=B.replace("8875","8876")
MK="""(function(){var c=S.classes.find(function(x){return x.nom==='%s'});if(!(c.equipes||[]).length){var E=c.eleves,N=['Les Aigles','Les Lynx','Les Requins','Les Tigres','Les Faucons'];c.equipes=N.map(function(n,i){return {id:'q'+i,nom:n,el:E.slice(i*3,i*3+3).map(function(e){return e.id})}});save()}return c.id})()"""%CL
async def drag(p,src,dst):
    a=await p.locator(src).first.bounding_box(); b=await p.locator(dst).first.bounding_box()
    import os
    if os.environ.get("DBG"): print("DRAG",src,dst,await p.evaluate("(function(x,y){var e=document.elementFromPoint(x,y);return e?e.outerHTML.slice(0,120):''})(%d,%d)"%(a["x"]+a["width"]/2,a["y"]+a["height"]/2)),await p.evaluate("(function(x,y){var e=document.elementFromPoint(x,y);return e?e.outerHTML.slice(0,120):''})(%d,%d)"%(b["x"]+b["width"]/2,b["y"]+b["height"]/2)))
    await p.mouse.move(a["x"]+a["width"]/2,a["y"]+a["height"]/2); await p.mouse.down()
    for i in range(1,9): await p.mouse.move(a["x"]+(b["x"]+b["width"]/2-a["x"])*i/8,a["y"]+(b["y"]+b["height"]/2-a["y"])*i/8)
    await p.mouse.up(); await p.wait_for_timeout(300)
async def main():
  R=[];errs=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    c=await b.new_context(service_workers="block",viewport={"width":1180,"height":2600},device_scale_factor=1.5); await c.add_init_script(SEED)
    p=await c.new_page(); p.on("pageerror",lambda e:errs.append(str(e)[:200])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept())); await p.add_init_script(TEACH)
    await p.goto(B2); await p.wait_for_timeout(5000)
    await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()"%CL); await p.wait_for_timeout(600)
    await p.evaluate(MK); await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600); await p.evaluate("DBV=true;EQT=null;STP=VOLV='ech';renderEquipes()"); await p.wait_for_timeout(800)
    # installation : glisser Aigles et Lynx sur le terrain 1, toucher Requins puis terrain 2
    await drag(p,".plan [data-vdrag='q0']",".plan [data-vdrop='i:1']"); await drag(p,".plan [data-vdrag='q1']",".plan [data-vdrop='i:1']")
    await p.click(".plan [data-vdrag='q2']"); await p.click(".plan [data-vdrop='i:2'] .vth")
    await p.click(".plan [data-vdrag='q3']"); await p.click(".plan [data-vdrop='i:2'] .vth")
    ins=await p.evaluate("JSON.stringify(planOf(C()).ins)"); R.append(("installation glissée / touchée", '"1":{"eq":["q0","q1"]' in ins and '"2":{"eq":["q2","q3"]' in ins, ins))
    await p.click(".plan [data-vdrop='i:1'] .vmat button:has-text('Antennes')",timeout=4000)
    m=await p.evaluate("JSON.stringify(affOf(C(),C().equipes[0]))"); R.append(("tablette : terrain 1 avec Les Lynx, matériel sans antennes", '"mode":"site","k":1' in m and "Antennes" not in m and "Filet" in m, m))
    await p.evaluate("scrollTo(0,0)")
    await p.evaluate("STP=VOLV='mt';renderEquipes()"); await p.wait_for_timeout(200)
    # matchs : Aigles contre Lynx terrain 1, Faucons arbitrent ; Requins contre Tigres terrain 2, auto-arbitrage
    await drag(p,".vmb [data-vdrag='q0']",".vmb [data-vdrop='m:1:0']"); await drag(p,".vmb [data-vdrag='q1']",".vmb [data-vdrop='m:1:1']"); await drag(p,".vmb [data-vdrag='q4']",".vmb [data-vdrop='m:1:a']")
    await drag(p,".vmb [data-vdrag='q2']",".vmb [data-vdrop='m:2:0']"); await drag(p,".vmb [data-vdrag='q3']",".vmb [data-vdrop='m:2:1']")
    a0=await p.evaluate("JSON.stringify([affOf(C(),C().equipes[0]),affOf(C(),C().equipes[2]),affOf(C(),C().equipes[4])])")
    R.append(("matchs : arbitrage glissé / auto-arbitrage", '"mode":"jeu","k":1,"adv":"q1","ar":"q4"' in a0 and '"k":2,"adv":"q3","ar":""' in a0 and '"mode":"arb","k":1' in a0, a0))
    # échange : glisser Tigres sur la place des Aigles -> Aigles retourne à la place des Tigres
    await drag(p,".vmb [data-vdrop='m:2:1'] [data-vdrag='q3']",".vmb [data-vdrop='m:1:0']")
    t=await p.evaluate("JSON.stringify(planOf(C()).ter)"); R.append(("échange de deux équipes", t=='{"1":["q3","q1"],"2":["q2","q0"]}', t))
    await drag(p,".vmb [data-vdrop='m:2:1'] [data-vdrag='q0']",".vmb [data-vdrop='m:1:0']")
    # coach
    html=await p.evaluate("(function(){var c=C(),t=c.equipes[0];return coAff(c,t)+'|||'+coAff(c,c.equipes[4])+'|||'+coAff(c,c.equipes[2])})()")
    R.append(("coach : match + arbitrage affichés", "Match au terrain 1" in html and "Arbitrage : <b>Les Faucons" in html and "arbitre le match du terrain 1" in html and "Auto-arbitrage" in html, html[:300]))
    await p.click(".vmb button:has-text('Fin des matchs')"); await p.wait_for_timeout(300)
    m=await p.evaluate("affOf(C(),C().equipes[0]).mode"); R.append(("fin des matchs : retour au terrain d'installation", m=="site", m))
    # 👥 appel et équipes : absent d'un appui, élève glissé vers une autre équipe
    await p.evaluate("STP=VOLV='appel';renderEquipes()"); await p.wait_for_timeout(300)
    e0=await p.evaluate("C().equipes[0].el[0]")
    await p.click(".eql [data-vab='%s']"%e0); await p.wait_for_timeout(300)
    ab=await p.evaluate("(function(){var c=C(),e=elOf(c,'%s');return eAbs(c,e)})()"%e0); R.append(("appel : absent d'un appui (appel commun)", ab, ab))
    await drag(p,".eql [data-vdrag='%s']"%e0,".eql [data-vdrop='e:q2']")
    mv=await p.evaluate("C().equipes[2].el.indexOf('%s')>=0&&C().equipes[0].el.indexOf('%s')<0"%(e0,e0)); R.append(("élève glissé dans une autre équipe", mv, mv))
    # ☑ cocher deux élèves puis toucher une équipe
    await p.evaluate("EQM='constituer';renderEquipes()"); a1,a2=await p.evaluate("[C().equipes[3].el[0],C().equipes[3].el[1]]")
    await p.click(".eql [data-vdrag='%s']"%a1); await p.click(".eql [data-vdrag='%s']"%a2); bar=await p.evaluate("(document.querySelector('.esel')||{}).innerText||''")
    await p.click(".eql [data-vdrop='e:q4'] .vth"); await p.wait_for_timeout(300)
    ok=await p.evaluate("(function(){var t=C().equipes[4].el;return t.indexOf('%s')>=0&&t.indexOf('%s')>=0&&ESEL.size===0})()"%(a1,a2))
    R.append(("cocher 2 élèves puis toucher une équipe", ok and "2 élèves cochés" in bar, (ok,bar[:80])))
    await p.click(".eql [data-vdrag='%s']"%a1); await p.click(".esel .vseg button:has-text('Les Tigres')"); await p.wait_for_timeout(300)
    ok=await p.evaluate("C().equipes[3].el.indexOf('%s')>=0"%a1); R.append(("cocher puis bouton de la barre", ok, ok))
    # 🔁 mercato : mode mercato, élève de Les Lynx vers Les Requins -> annonce sur les deux tablettes
    await p.evaluate("EQM='mercato';renderEquipes()"); e1=await p.evaluate("C().equipes[1].el[0]")
    await drag(p,".eql [data-vdrag='%s']"%e1,".eql [data-vdrop='e:q2']")
    mt=await p.evaluate("JSON.stringify((planOf(C()).mt||[]).map(function(m){return [m.de,m.a]}))"); R.append(("mercato enregistré", mt=='[["q1","q2"]]', mt))
    ov=await p.evaluate("(function(){var c=C(),r=[];[1,2].forEach(function(i){localStorage.removeItem('eps.vmt.seen');mtCheck(c,c.equipes[i]);var o=document.getElementById('vmt');r.push(o?o.innerText:'');if(o)mtOk()});return r.join(' || ')})()")
    R.append(("mercato : annonce aux deux équipes", "MERCATO" in ov and "tu rejoins l'équipe Les Requins" in ov and "rejoint ton équipe" in ov, ov[:300]))
    await p.evaluate("EQM='constituer';renderEquipes()"); e2=await p.evaluate("C().equipes[3].el[0]")
    await drag(p,".eql [data-vdrag='%s']"%e2,".eql [data-vdrop='e:q4']")
    mt=await p.evaluate("(planOf(C()).mt||[]).length"); R.append(("constituer : pas d'annonce", mt==1, mt))
    # 📜 historique + 🛡 une équipe renvoyée par un coach avec l'ancienne liste ne défait pas le mercato
    h=await p.evaluate("(function(){mvHist();var o=document.getElementById('vmod');var t=o?o.innerText:'';if(o)o.remove();return t})()")
    R.append(("historique : mercato et constitution listés", "Mercato" in h and "Équipes" in h and "Les Requins" in h, h[:200]))
    st=await p.evaluate("(function(){var c=C(),t=JSON.parse(JSON.stringify(c.equipes[1]));t.el.unshift('%s');syApply('eq|'+c.id+'|'+t.id,t);return c.equipes.find(function(x){return x.id==='q1'}).el.indexOf('%s')<0})()"%(e1,e1))
    R.append(("équipe renvoyée avec l'ancienne liste : le mercato tient", st, st))
    u=await p.evaluate("(function(){var x=planOf(C()).mv.filter(function(y){return y.m==='mercato'})[0];mvUndo(x.id);var o=document.getElementById('vmod');if(o)o.remove();return C().equipes[1].el.indexOf('%s')>=0})()"%e1)
    R.append(("historique : ↩ annuler remet l'élève", u, u))
    # ▶ situation en direct : à toutes, puis une autre à une équipe
    await p.evaluate("STP=VOLV='sit';renderEquipes()"); await p.wait_for_timeout(200)
    await p.click(".snb .snchip >> nth=0"); await p.click("#vsnm [data-snsend]"); await p.wait_for_timeout(300)
    await drag(p,".snb .snchip >> nth=1",".snb [data-vdrop='s:q1']")
    sn=await p.evaluate("(function(){var c=C();return [snOf(c,c.equipes[0]),snOf(c,c.equipes[1])].map(function(x){return x&&x.t+'|'+(x.moi||0)}).join(' / ')})()")
    one=await p.evaluate("(function(){var c=C();return coSn(c,c.equipes[1])})()")
    await p.wait_for_timeout(150); await p.evaluate("(function(){var o=document.getElementById('vsnp');if(o)o.remove()})()")
    R.append(("situation envoyée à toutes, autre à une équipe", sn.count("|")==2 and sn.split(" / ")[0].endswith("|0") and sn.split(" / ")[1].endswith("|1") and sn.split(" / ")[0]!=sn.split(" / ")[1] and "pour votre équipe" in one, sn))
    # ↩ annuler juste après un geste, ⚖ équipes équilibrées, dépôt sur le grand dessin d'un terrain
    await p.evaluate("STP=VOLV='appel';renderEquipes()"); before=await p.evaluate("JSON.stringify(C().equipes.map(function(t){return t.el}))")
    await p.click(".eql .vseg button:has-text('3 équipes')"); await p.wait_for_timeout(300)
    n3=await p.evaluate("C().equipes.filter(function(t){return t.el.length}).length"); vis=await p.evaluate("document.getElementById('vundo').className")
    await p.click("#vundo button"); await p.wait_for_timeout(300); after=await p.evaluate("JSON.stringify(C().equipes.map(function(t){return t.el}))")
    R.append(("équipes équilibrées en un appui puis ↩ Annuler", n3==3 and vis=='on' and before==after, (n3,vis,before==after)))
    await p.evaluate("STP=VOLV='mt';mbClear()"); await p.wait_for_timeout(300)
    await drag(p,".vmb [data-vdrag='q4']",".vmb .vth[data-vdrop='m:3:x']"); await drag(p,".vmb [data-vdrag='q3']",".vmb .vth[data-vdrop='m:3:x']")
    t3=await p.evaluate("JSON.stringify(planOf(C()).ter[3])"); R.append(("équipes déposées sur le cadre du terrain 3", t3=='["q4","q3"]', t3))
    # 🏦 situations de la banque proposées dans ▶ Situations
    await p.evaluate("(function(){var K='eps.lecons.volley.v1',V=JSON.parse(localStorage.getItem(K)||'{\"items\":{},\"pend\":{}}');V.items=V.items||{};V.items.bq1={id:'bq1',titre:'Service flottant',seq:'Mes situations',banque:1,statut:'valide',u:Date.now(),sits:[{t:'Service flottant',cons:'Servir sans rotation',crQ:'4 services sur 5'}]};V.items.bq2={id:'bq2',titre:'Brouillon scanné',seq:'Mes situations',statut:'brouillon',u:Date.now(),sits:[{t:'Relance du passeur',cons:'Passe haute vers l\\'attaquant'}]};localStorage.setItem(K,JSON.stringify(V))})()")
    await p.evaluate("STP=VOLV='sit';SNF='bq';renderEquipes()"); await p.wait_for_timeout(300)
    txt=await p.evaluate("document.querySelector('.snb .snv').innerText")
    R.append(("situations de la banque (brouillons compris) dans ▶ Situations", "Service flottant" in txt and "Relance du passeur" in txt, txt[:200]))
    await drag(p,".snb .snchip:has-text('Service flottant')",".snb [data-vdrop='s:q0']")
    sv=await p.evaluate("(function(){var c=C(),x=snOf(c,c.equipes[0]);return x&&x.t})()"); R.append(("situation de la banque envoyée à une équipe", sv=="Service flottant", sv))
    await p.click(".snb .snchip:has-text('Service flottant')"); await p.wait_for_timeout(200)
    pv=await p.evaluate("(document.querySelector('.snsel')||{}).innerText||''")
    R.append(("toucher une situation : consigne et critère affichés", "Servir sans rotation" in pv and "4 services sur 5" in pv, pv[:150]))
    await p.click(".snsel .vseg button:has-text('Les Requins')"); await p.wait_for_timeout(150); await p.click(".snsel [data-snsend]"); await p.wait_for_timeout(200)
    pop=await p.evaluate("(function(){var c=C(),t=c.equipes[2];localStorage.removeItem('eps.vsn.seen');var x=snOf(c,t);x.at=Date.now();snPop(x);return new Promise(function(r){setTimeout(function(){var o=document.getElementById('vsnp');r(o?o.innerText:'');if(o)o.remove()},120)})})()")
    R.append(("tablette du coach : fenêtre plein écran avec la consigne", "Nouvelle situation" in pop and "Servir sans rotation" in pop and "4 services sur 5" in pop, pop[:150]))
    await p.evaluate("SNF=''")
    # ⏭ situation passée pour aujourd'hui depuis le Suivi
    await p.evaluate("(function(){S.seq.situations.unshift({id:'zz1',nom:'Passe à dix',type:'app',lec:nextLesson(),but:'10 passes'});save();STP=VOLV='sit';renderEquipes()})()"); await p.wait_for_timeout(200)
    await p.click(".snb .snchip:has-text('Passe à dix')"); await p.wait_for_timeout(200)
    pr=await p.evaluate("(document.querySelector('#vsnm')||{}).innerText||''")
    await p.click("#vsnm .prvr button:has-text('Pas aujourd')"); await p.wait_for_timeout(200)
    hid=await p.evaluate("(function(){var c=C(),t=c.equipes[0];CO.cid=c.id;return coSit(c,t).indexOf('Passe à dix')<0&&planOf(c).skip.indexOf('zz1')>=0})()")
    R.append(("⏭ situation retirée des tablettes pour aujourd'hui", "Passe à dix" in pr and hid, (pr[:80],hid)))
    await p.click("#vsnm .prvr button:has-text('Aujourd')"); await p.wait_for_timeout(200); await p.evaluate("snClose()")
    back=await p.evaluate("(function(){var c=C();return coSit(c,c.equipes[0]).indexOf('Passe à dix')>=0})()"); R.append(("✓ remise pour aujourd'hui", back, back))
    # 🖼 schéma de la situation, ✂ demi-groupes, 🗺 répartition vue par les élèves
    PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    sch=await p.evaluate("(function(png){S.seq.situations.unshift({id:'im1',nom:'Situation avec schéma',type:'app',lec:nextLesson(),but:'Passer',img:png});save();var c=C(),L=snSources(c),i=L.findIndex(function(x){return x.t==='Situation avec schéma'});snDrop('s:q1',String(i));var x=snOf(c,c.equipes[1]);return [x.img,snFiche(x,1,c).indexOf('<img')>=0]})(arguments[0])".replace("arguments[0]","'"+PNG+"'"))
    R.append(("schéma envoyé avec la situation (référence) et affiché", sch[0]=="seq:im1" and sch[1], sch))
    await p.evaluate("STP=VOLV='mt';mbClear()"); await p.wait_for_timeout(200)
    await p.evaluate("dmSplit('q0')"); await p.wait_for_timeout(200)
    un=await p.evaluate("JSON.stringify(mUnits(C()))"); R.append(("✂ équipe coupée : étiquettes A et B", '"q0:a"' in un and '"q0:b"' in un and '"q0"' not in un, un))
    await drag(p,".vmb [data-vdrag='q0:a']",".vmb [data-vdrop='m:1:0']"); await drag(p,".vmb [data-vdrag='q1']",".vmb [data-vdrop='m:1:1']")
    af=await p.evaluate("(function(){var c=C();return JSON.stringify(affOf(c,c.equipes[0]))})()"); R.append(("demi-groupe A contre une autre équipe", '"mode":"demi"' in af and '"k":1' in af and '"adv":"q1"' in af, af[:200]))
    await p.evaluate("dm22('q2')"); await p.wait_for_timeout(200)
    t22=await p.evaluate("(function(){var p=planOf(C());return JSON.stringify(p.ter)})()"); R.append(("⚔ 2 contre 2 dans le groupe", '["q2:a","q2:b"]' in t22, t22))
    ct=await p.evaluate("(function(){var c=C();return coTerr(c,c.equipes[0])})()"); R.append(("🗺 répartition des terrains sur la tablette", "Répartition sur les terrains" in ct and "Les Aigles A" in ct and "Les Requins A" in ct, ct[:200]))
    sw=await p.evaluate("(function(){var c=C(),e=planOf(c).demi.q0.a[0];dmSwap('q0',e);return planOf(c).demi.q0.b.indexOf(e)>=0})()"); R.append(("élève changé de moitié d'un appui", sw, sw))
    await p.evaluate("dmJoin('q0');dmJoin('q2');mbClear();planEditD(C(),today(),function(p){p.ter={3:['q4','q3']}});renderEquipes()")
    # 📋 résumé du jour, 🆕 nouveau joueur sur la tablette du coach, situation déposée sur un terrain dessiné
    rc=await p.evaluate("(function(){dayRecap();var o=document.getElementById('vmod'),t=o?o.innerText:'';if(o)o.remove();return t})()")
    R.append(("résumé du jour", "Résumé du jour" in rc and "Les Aigles" in rc and "Changements d'équipe" in rc, rc[:200]))
    await p.evaluate("(function(){var c=C();planEditD(c,today(),function(p){p.mt=(p.mt||[]).concat({id:'x1',eid:c.equipes[2].el[0],de:'q1',a:'q2',at:Date.now()})})})()")
    nw=await p.evaluate("(function(){var c=C(),t=c.equipes[2];return coNew(c,t,jour(t))})()"); R.append(("tablette du coach : 🆕 nouveau joueur + rôles", "Nouveau" in nw and "vient de Les Lynx" in nw, nw[:200]))
    await p.evaluate("STP=VOLV='sit';SNF='all';renderEquipes()"); await p.wait_for_timeout(200)
    await drag(p,".snb .snchip >> nth=2",".sntg [data-vdrop='s:#3']")
    s3=await p.evaluate("(function(){var c=C(),p=planOf(c);return JSON.stringify(Object.keys(p.sn.eq||{}).sort())})()"); R.append(("situation déposée sur le terrain 3 → ses équipes", '"q3"' in s3 and '"q4"' in s3, s3))
    import os
    if os.environ.get("SHOT"):
        await p.locator(".eql").screenshot(path=os.environ["SHOT"]+"_eql.png"); await p.locator(".snb").screenshot(path=os.environ["SHOT"]+"_snb.png")
        await p.evaluate("(function(){var d=document.createElement('div');d.id='shotco';d.style.cssText='width:900px;background:#fff;padding:10px';d.innerHTML=coSn(C(),C().equipes[1]);document.body.prepend(d)})()")
        await p.locator("#shotco").screenshot(path=os.environ["SHOT"]+"_co.png")
    await b.close()
  srv.terminate()
  for n,ok,d in R: print(("OK  " if ok else "ÉCHEC ")+n+("" if ok else " · "+str(d)[:300]))
  print("erreurs:",errs or "aucune"); sys.exit(0 if all(x[1] for x in R) and not errs else 1)
asyncio.run(main())
