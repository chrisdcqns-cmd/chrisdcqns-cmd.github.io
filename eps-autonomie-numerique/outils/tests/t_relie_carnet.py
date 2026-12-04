# 🔗 « Tout relié » (04/12/2026) : situation validée par la tablette du groupe → parcours de chaque élève (eps.lecres, carnet, compétences) ;
# carnet d'entraînement de l'activité : évaluation (relevé eps-ref), compétences, notes de passage, lien vers le carnet complet.
# python3 t_relie_carnet.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8842","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
U="http://localhost:8842/eps-autonomie-numerique/danse/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append("prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500)
    await p.evaluate("""(function(){var KL='eps.lecons.danse.v1',V=JSON.parse(localStorage.getItem(KL)||'{"items":{},"pend":{}}');V.items.L1={id:'L1',titre:'Composer',seq:'Danse',num:'1',statut:'ok',u:Date.now(),sits:[{t:'Le miroir',cons:'But : reproduire le geste.\\nA guide, B suit puis on change de rôle.',crQ:'10 gestes sans décalage'}]};V.pend=V.pend||{};localStorage.setItem(KL,JSON.stringify(V))})()""")
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']]};v.gtab={tabA:0};v.ph={k:'sit',at:Date.now()};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    # relevé d'évaluation de la danse pour Lina (comme le fait l'évaluation de l'appli)
    await p.evaluate("""(function(){var R=EPSREF,k=R.nk('Lina MARTIN');R.put({id:'sn|'+R.annee()+'|danse|'+R.ck('2GT6'),k:'sn',an:R.annee(),app:'danse',nom:'Danse',cls:'2GT6',voie:'gt',gv:'gt',d0:R.today(),d:R.today(),crit:[{id:'c1',nom:'Composer une chorégraphie',max:8}],el:(function(){var o={};o[k]={n:15.5,p:{c1:[2,0.5]}};return o})()})})()""")
    live=await p.evaluate("localStorage.getItem('%s')"%K); lec=await p.evaluate("localStorage.getItem('eps.lecons.danse.v1')")
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.lecons.danse.v1',%s)}}catch(e){}"%(K,json.dumps(live),json.dumps(lec)))
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(U); await q.wait_for_timeout(6000)
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click();var c=document.querySelector('.lc-chip');if(c&&c.onclick)c.onclick()})()"); await q.wait_for_timeout(500)
    await q.locator("#lc-st [data-gt='sit']").dispatch_event("click"); await q.wait_for_timeout(300)
    await q.locator("#lc-st [data-gval='L1:s0']").dispatch_event("click"); await q.wait_for_timeout(300)
    rs=await q.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecres.danse.v1')||'{\"items\":{}}');return Object.values(V.items).filter(function(o){return o.r&&o.r['L1:s0']===2}).map(function(o){return o.ek}).join(',')})()")
    ok("situation validée par le groupe → réussite de chaque élève du groupe", rs.count(",")==2 and "lina" in rs and "noah" in rs, rs)
    await q.evaluate("EPSLC.carnet ? 0 : 0")
    ch=await q.evaluate("(function(){try{var f=window.EPSLC&&EPSLC.carnet;}catch(e){}return ''})()")
    await p.evaluate("(function(){})()")
    # carnet de Lina côté enseignant
    await p.evaluate("""(function(K,live){})()""")
    await p.evaluate("localStorage.setItem('eps.lecres.danse.v1',%s)"%json.dumps(await q.evaluate("localStorage.getItem('eps.lecres.danse.v1')")))
    await p.evaluate("EPSD&&0"); await p.evaluate("(window.EPSG_COMMON||[]).filter(function(x){return /carnet/i.test(x.label)})[0].open()"); await p.wait_for_timeout(400)
    await p.evaluate("(function(){var o=document.getElementById('lc-cnt');var b=[].filter.call(o.querySelectorAll('[data-ccl]'),function(x){return x.innerText==='2GT6'})[0];if(b)b.click()})()"); await p.wait_for_timeout(200)
    await p.evaluate("(function(){var o=document.getElementById('lc-cnt');var b=[].filter.call(o.querySelectorAll('[data-cnm]'),function(x){return /Lina/.test(x.innerText)})[0];if(b)b.click()})()"); await p.wait_for_timeout(400)
    cn=await p.evaluate("(document.getElementById('lc-cnt')||{}).innerText||''")
    ok("carnet : la situation réussie dans « Mon parcours »", "Le miroir" in cn and "1 situation(s) réussie(s)" in cn, cn[:300])
    ok("carnet : l'évaluation de l'activité (note et degré par critère)", "Mon évaluation" in cn and "15,5" in cn and "Composer une chorégraphie" in cn, cn[:600])
    ok("carnet : lien vers le carnet complet", "carnet complet" in cn)
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:400]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
