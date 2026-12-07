# 🔒 Temps fermés sur la fiche élève (07/12/2026) — d'après t_relie_carnet ; « Tout relié » (04/12/2026) : situation validée par la tablette du groupe → parcours de chaque élève (eps.lecres, carnet, compétences) ;
# carnet d'entraînement de l'activité : évaluation (relevé eps-ref), compétences, notes de passage, lien vers le carnet complet.
# python3 t_relie_carnet.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8843","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
U="http://localhost:8843/eps-autonomie-numerique/danse/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append("prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500)
    await p.evaluate("""(function(){var KL='eps.lecons.danse.v1',V=JSON.parse(localStorage.getItem(KL)||'{"items":{},"pend":{}}');V.items.L1={id:'L1',titre:'Composer',seq:'Danse',num:'1',statut:'ok',u:Date.now(),sits:[{t:'Le miroir',cons:'But : reproduire le geste.\\nA guide, B suit puis on change de rôle.',crQ:'10 gestes sans décalage'},{t:'Le canon',cons:'Par 3, en décalé.',crQ:'3 passages'},{t:'Le duo',cons:'Composer un duo.',crQ:'Duo présenté'}]};V.pend=V.pend||{};localStorage.setItem(KL,JSON.stringify(V))})()""")
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']]};v.gtab={tabA:0};v.ph={k:'sit',at:Date.now()};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.part='s0';v.acc=['Consignes'];v.u=Date.now()+9;localStorage.setItem(K,JSON.stringify(V))})('%s')"%K)
    ok("Suivi : barre « Ouvert aux élèves » modifiable", await p.evaluate("EPSLC.liveBar('2GT6').indexOf('data-eps-lacc')>=0"))
    live=await p.evaluate("localStorage.getItem('%s')"%K); lec=await p.evaluate("localStorage.getItem('eps.lecons.danse.v1')")
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.lecons.danse.v1',%s)}}catch(e){}"%(K,json.dumps(live),json.dumps(lec)))
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(U); await q.wait_for_timeout(6000)
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click();var c=document.querySelector('.lc-chip');if(c&&c.onclick)c.onclick()})()"); await q.wait_for_timeout(500)
    await q.locator("#lc-st [data-gt='lecon']").dispatch_event("click"); await q.wait_for_timeout(400)
    tb=await q.evaluate("[].map.call(document.querySelectorAll('#lc-st .lc-pastabs button'),function(b){return b.className+':'+b.innerText}).join(' | ')")
    ok("étapes : les temps suivants fermés (🔒)", "lock" in tb and "cur" in tb, tb)
    await q.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#lc-st .lc-pastabs button.lock'),function(x){return 1})[0];if(b)b.click()})()"); await q.wait_for_timeout(200)
    cur=await q.evaluate("(document.querySelector('#lc-st .lc-pastabs button.cur')||{}).innerText||''")
    ok("toucher un temps fermé ne l'ouvre pas", "lock" not in await q.evaluate("(document.querySelector('#lc-st .lc-pastabs button.cur')||{}).className||''"), cur)
    cl=await q.evaluate("document.getElementById('lc-st').className")
    ok("Techniques et Mon bilan décochés : fermés sur la tablette", "acc-notech" in cl and "acc-nobil" in cl and "acc-nocons" not in cl, cl)
    gb=await q.evaluate("[].map.call(document.querySelectorAll('#lc-st .lc-gtabs [data-gacc]'),function(b){return b.dataset.gacc}).join(',')")
    ok("pas de bouton Techniques dans la barre du groupe", "Techniques" not in gb, gb)
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:400]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
