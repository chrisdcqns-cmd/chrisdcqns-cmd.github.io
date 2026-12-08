# 📡 Suivi en 5 phases, vignettes de situations (appui = en grand + envoyer), grand écran du coach, onglets de la tablette (04/12/2026)
# python3 t_volley_phases.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8834","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8834/eps-autonomie-numerique/volley/"; CL="2GT6"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
async def main():
  R=[];E=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); await p.goto(B); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()"%CL)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[{id:'q0',nom:'Les Aigles',el:E.slice(0,3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]},{id:'q1',nom:'Les Lynx',el:E.slice(3,6).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}];
      c.plans={};c.plans[today()]={tab:{},ins:{},ter:{},u:Date.now()};save()})()""")
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(500); await p.evaluate("DBV=true;STP=VOLV='appel';renderEquipes()")
    ph=await p.evaluate("[].map.call(document.querySelectorAll('.eps-phs button'),function(b){return b.innerText.replace(/\\s+/g,' ')}).join(' | ')")
    R.append(("en direct et 5 phases", ph.count('|')==5 and "En direct" in ph and "Appel" in ph and "Installation" in ph and "Situations" in ph and "Matchs" in ph and "Fin de leçon" in ph, ph))
    h=await p.evaluate("document.documentElement.scrollHeight"); prep=await p.evaluate("!document.querySelector('.bcrit')")
    R.append(("une phase à la fois, préparation repliée", prep and h<2200, h))
    await p.locator(".phn .pbtn").dispatch_event("click"); await p.wait_for_timeout(200)
    R.append(("Phase suivante → installation et échauffement", await p.evaluate("stp(C())")=="ech" and await p.evaluate("!!document.querySelector('.plan .vters')"), await p.evaluate("stp(C())")))
    await p.evaluate("STP=VOLV='sit';renderEquipes()"); await p.wait_for_timeout(200)
    v=await p.evaluate("document.querySelectorAll('.snv .snvig').length")
    R.append(("situations en vignettes", v>3, v))
    await p.locator(".snv .snvig >> nth=0").dispatch_event("pointerdown"); await p.evaluate("document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))"); await p.wait_for_timeout(200)
    m=await p.evaluate("(document.querySelector('#vsnm')||{}).innerText||''")
    R.append(("appui sur une vignette : en grand + Envoyer", "Envoyer" in m and "Destinataires" in m, m[:120]))
    await p.locator("#vsnm [data-snsend]").dispatch_event("click"); await p.wait_for_timeout(200)
    R.append(("envoyée, fenêtre fermée", await p.evaluate("!!(planOf(C()).sn||{}).all&&!document.getElementById('vsnm')"), ""))
    await p.evaluate("STP=VOLV='fin';renderEquipes();RGS.ter={};RGS.bal=[];renderEquipes()"); await p.wait_for_timeout(200)
    await p.locator(".vrgi .rgr:has-text('Terrain 1') button:has-text('Les Lynx')").dispatch_event("click"); await p.wait_for_timeout(100)
    await p.locator(".vrgi .pbtn").dispatch_event("click"); await p.wait_for_timeout(300)
    R.append(("phase 5 : rangement envoyé sans arrêter la leçon", await p.evaluate("JSON.stringify(planOf(C()).rg.ter)")=='{"1":["q1"]}', await p.evaluate("JSON.stringify(planOf(C()).rg)")))
    # tablette du coach
    await p.evaluate("(function(){try{CO.cid=C().id;CO.tid='q0';CO.step=0;lockApp();coachStart();CO.step=0;renderCoach();return 'ok'}catch(e){return String(e.stack)}})()"); await p.wait_for_timeout(500)
    big=await p.evaluate("(document.querySelector('.cbig')||{}).innerText||''")
    R.append(("grand écran : équipe + coach + « C'est bien moi »", "Les Aigles" in big and "Coach : MARTIN Lina" in big and "bien moi" in big, big[:120]))
    await p.locator(".cbig .pbtn").dispatch_event("click"); await p.wait_for_timeout(200)
    R.append(("« C'est bien moi » → interface (présents)", await p.evaluate("CO.step")==1, ""))
    await p.evaluate("(function(){const t=coT();jour(t).ok=1;CO.tab='lecon';renderCoach()})()"); await p.wait_for_timeout(300)
    tb=await p.evaluate("[].map.call(document.querySelectorAll('.tk-bar button'),function(b){return b.innerText.split('\\n')[0]}).join(' | ')")
    R.append(("onglets : Leçon, Situations, Match, Rangement", tb.startswith("Leçon | Situations | Match | Rangement"), tb))
    mini=await p.evaluate("(document.querySelector('.cnews')||{}).innerText||''")
    R.append(("situation reçue : bandeau court hors de l'onglet Situations", "Voir" in mini, mini))
    await p.evaluate("CO.tab='sit';renderCoach()"); await p.wait_for_timeout(200)
    R.append(("onglet Situations : la fiche complète", await p.evaluate("!!document.querySelector('#coach .snco .snf2')"), ""))
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
