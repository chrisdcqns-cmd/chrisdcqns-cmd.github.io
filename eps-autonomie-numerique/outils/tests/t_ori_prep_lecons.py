# Course d'orientation (11/12/2026) : Préparation sans carte dessinée puis recouverte, bouton « 🗺 Création de carte » (à la place de « Créer une séquence »),
# « Leçon CO Course » = 📘 Mes leçons (leçon par leçon), pas Résultats. python3 t_ori_prep_lecons.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
R=sys.argv[1]; PORT=8897
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
src=open(R+"/eps-autonomie-numerique/outils/tests/t_coeval_notes2.py",encoding="utf-8").read()
SEED=src[src.index('SEED="""')+8:src.index('"""',src.index('SEED="""')+8)].replace('C.solo=1; ','')
SEED=SEED.replace('LS.set("res",res);','LS.set("res",res); C.ev={id:"e1",k:"lecon",nom:"Leçon 3",date:Date.now()-7200e3,cls:[]}; C.mode="exo"; C.lecon={titre:"Choisir un itinéraire",reussite:"4 balises trouvées sur 4\\nmoins de 20 min"};')
async def fake(route):
    try: b=json.loads(route.request.post_data or "{}")
    except Exception: b={}
    a=b.get("action"); out={"ok":True}
    if a=="coeAllStates": out.update(states=[],now=int(time.time()*1000))
    elif a=="coeResults": out.update(rows=[],since=1)
    elif a=="coeSave": out["v"]="1"
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(out))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900})
    await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('coe.tpw',JSON.stringify('x'));localStorage.setItem('orienrun.tpw','x');sessionStorage.setItem('tpw','eps')}catch(e){}")
    await c.route("https://script.google.com/**",fake)
    errs=[]; p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:300]))
    await p.goto(B+"co-eval/?console=res"); await p.wait_for_timeout(3000); await p.evaluate(SEED)
    await p.evaluate("""LS.set("arch",[{id:"a1",k:"lecon",nom:"Leçon 2 : orienter sa carte",from:Date.now()-8*864e5,to:Date.now()-8*864e5+36e5,cls:[],n:5,conf:{ev:{id:"a1",k:"lecon",nom:"Leçon 2 : orienter sa carte",date:Date.now()-8*864e5},mode:"exo",lecon:{titre:"Orienter sa carte"}},up:false},
      {id:"a2",k:"lecon",nom:"Leçon 2bis copie",from:Date.now()-3*36e5,to:Date.now()+36e5,cls:[],n:6,conf:Object.assign(JSON.parse(JSON.stringify(C)),{ev:{id:"a2",k:"lecon",nom:"Leçon 2bis copie",date:Date.now()-3*36e5,cls:[]}}),up:false},
      {id:"a0",k:"eval",nom:"Évaluation blanche",from:Date.now()-20*864e5,to:Date.now()-20*864e5+36e5,cls:[],n:3,conf:{},up:false}])""")
    await p.wait_for_timeout(400)
    await p.add_init_script("window.__ED=0;new MutationObserver(function(){if(document.querySelector('#pview .editor'))window.__ED=1}).observe(document,{childList:true,subtree:true})")
    await p.goto(B+"orientation/"); await p.wait_for_timeout(3000)
    await p.evaluate("(function(){try{openProf()}catch(e){}})()"); await p.wait_for_timeout(5000)
    ok(await p.evaluate("window.__ED")==0,"arrivée sur Préparation : la carte n'est plus dessinée puis recouverte")
    lab=await p.evaluate("[...document.querySelectorAll('.epst-tb button')].map(b=>b.title)")
    ok("Création de carte" in lab and "Créer une séquence" not in lab,"bouton « Création de carte » à la place de « Créer une séquence » "+str(lab))
    await p.evaluate("[...document.querySelectorAll('.epst-tb button')].find(b=>b.title==='Création de carte').click()"); await p.wait_for_timeout(1500)
    st=await p.evaluate("[!!document.querySelector('#pview .editor'),ptab,!!(window.EPSLC&&EPSLC.ovTab())]")
    ok(st==[True,'carte',False],"un appui : logiciel de la carte affiché "+str(st))
    await p.screenshot(path=__import__("tempfile").gettempdir()+"/P1_carte.png")
    await p.evaluate("[...document.querySelectorAll('.epst-tb button')].find(b=>b.title==='Leçons').click()"); await p.wait_for_timeout(600); await p.evaluate("EPSLC.segs().find(x=>x.label==='Séquence').go()"); await p.wait_for_timeout(1200)
    ok(await p.evaluate("EPSLC.ovTab()")=="plan","🗂 Séquence s'ouvre par-dessus")
    await p.evaluate("[...document.querySelectorAll('.epst-tb button')].find(b=>b.title==='Création de carte').click()"); await p.wait_for_timeout(800)
    ok(await p.evaluate("EPSLC.ovTab()")=="" and await p.evaluate("!!document.querySelector('#pview .editor')"),"retour à la carte depuis Séquence")
    await p.evaluate("[...document.querySelectorAll('.epst-tb button')].find(b=>b.title==='Leçon CO Course').click()"); await p.wait_for_timeout(4500)
    f=[x for x in p.frames if "co-eval" in x.url][0]
    t=await f.evaluate("document.querySelector('#pv').innerText")
    ok("Mes leçons" in t and "Leçon 3" in t and "Leçon 2 : orienter sa carte" in t and "Évaluation blanche" not in t and "en cours" in t,"Leçon CO Course : liste des leçons (en cours + sauvegardées, sans les évaluations)")
    ok(await p.evaluate("document.querySelector('[data-coe-tab].on').dataset.coeTab")=="lecons","sous-onglet « 📘 Mes leçons » allumé")
    ok(await f.evaluate("document.querySelectorAll('[data-lt]').length")==3 and await f.evaluate("document.querySelectorAll('[data-lb]').length")==1,"une tuile par leçon, la plus récente dépliée")
    ok("3 / 4" in t and "75 %" in t and "Parcours réussi sans erreur" in t and "réussite" in t,"tuile dépliée : résultats de chaque élève de la leçon")
    await f.evaluate("document.querySelectorAll('[data-lt]')[1].click()"); await p.wait_for_timeout(400)
    t2=await f.evaluate("document.querySelectorAll('.lt-t')[1].innerText")
    ok("Leçon 2bis copie" in t2 and "3 / 4" in t2 and "75 %" in t2 and "Bilan complet" in t2,"leçon sauvegardée dépliée : résultats de ses élèves")
    await f.evaluate("document.querySelectorAll('[data-lt]')[1].click()"); await p.wait_for_timeout(300)
    await f.evaluate("document.querySelectorAll('[data-lt]')[2].click()"); await p.wait_for_timeout(400)
    await f.evaluate("document.querySelectorAll('[data-lt]')[0].click()"); await p.wait_for_timeout(400)
    ok(await f.evaluate("document.querySelectorAll('[data-lb]').length")==1 and await f.evaluate("!VIEW"),"repli d'une tuile ; rien d'ouvert en consultation")
    await p.screenshot(path=__import__("tempfile").gettempdir()+"/P2_mes_lecons.png")
    await f.evaluate("document.querySelectorAll('[data-lb]')[0].click()"); await p.wait_for_timeout(2500)
    t=await f.evaluate("document.querySelector('#pv').innerText")
    ok("Bilan de la leçon · Leçon 2 : orienter sa carte" in t and "Orienter sa carte" in t,"bilan d'une leçon sauvegardée, on reste sur le bilan")
    await p.screenshot(path=__import__("tempfile").gettempdir()+"/P3_bilan_l2.png")
    await p.evaluate("EPSTORI.go('eval')"); await p.wait_for_timeout(2500)
    ok(await f.evaluate("!VIEW"),"📋 Évaluer : retour à la session en cours (la leçon consultée est refermée)")
    ok(not errs,"aucune erreur "+str(errs))
    await b.close()
  srv.terminate()
  print("%d problème(s)"%len(KO)); sys.exit(1 if KO else 0)
asyncio.run(main())
