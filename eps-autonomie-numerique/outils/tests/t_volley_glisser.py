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
    await p.evaluate(MK); await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600); await p.evaluate("DBV=true;PLO=true;EQT=null;renderEquipes()"); await p.wait_for_timeout(800)
    # installation : glisser Aigles et Lynx sur le terrain 1, toucher Requins puis terrain 2
    await drag(p,".plan [data-vdrag='q0']",".plan [data-vdrop='i:1']"); await drag(p,".plan [data-vdrag='q1']",".plan [data-vdrop='i:1']")
    await p.click(".plan [data-vdrag='q2']"); await p.click(".plan [data-vdrop='i:2'] .vth")
    await p.click(".plan [data-vdrag='q3']"); await p.click(".plan [data-vdrop='i:2'] .vth")
    ins=await p.evaluate("JSON.stringify(planOf(C()).ins)"); R.append(("installation glissée / touchée", '"1":{"eq":["q0","q1"]' in ins and '"2":{"eq":["q2","q3"]' in ins, ins))
    await p.click(".plan [data-vdrop='i:1'] .vmat button:has-text('Antennes')",timeout=4000)
    m=await p.evaluate("JSON.stringify(affOf(C(),C().equipes[0]))"); R.append(("tablette : terrain 1 avec Les Lynx, matériel sans antennes", '"mode":"site","k":1' in m and "Antennes" not in m and "Filet" in m, m))
    await p.evaluate("scrollTo(0,0)")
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
    await b.close()
  srv.terminate()
  for n,ok,d in R: print(("OK  " if ok else "ÉCHEC ")+n+("" if ok else " · "+str(d)[:300]))
  print("erreurs:",errs or "aucune"); sys.exit(0 if all(x[1] for x in R) and not errs else 1)
asyncio.run(main())
