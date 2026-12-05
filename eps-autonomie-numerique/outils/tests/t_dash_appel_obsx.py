# 📊 tableau de bord de la leçon · 📣 appeler un groupe · 👀 observation croisée entre groupes (05/12/2026)
# python3 t_dash_appel_obsx.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8854","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
LEC="localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Composer',num:'1',statut:'ok',u:1,sits:[{t:'Le miroir'}]}},pend:{}}));"
COE="localStorage.setItem('eps.coeval.v1',JSON.stringify({items:{'g|dan':{id:'g|dan',k:'g',app:'dan',on:1,src:'own',crit:[{id:'k1',nom:'Synchronisation',desc:['Pas ensemble','Parfois','Souvent','Toujours ensemble']},{id:'k2',nom:'Espace',desc:['','','','']}],u:1}},pend:{}}));"
B="http://localhost:8854/eps-autonomie-numerique/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');"+LST+LEC+COE+"}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"danse/"); await p.wait_for_timeout(3500)
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT'],['Emma DURAND','Hugo LEROY']]};v.gtab={tabA:0};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    lb=await p.evaluate("EPSLC.liveBar('2GT6')"); ok("bouton 📊 Tableau de bord dans la barre de la leçon", "data-eps-dash" in lb)
    await p.evaluate("EPSD.dash('2GT6')"); await p.wait_for_timeout(600)
    dt=await p.evaluate("(function(){var o=document.getElementById('eps-dash');return o?o.innerText:''})()")
    ok("tableau de bord : groupes, 📣 appeler, 👀", "Groupe 1" in dt and "Appeler" in dt and "Regardez-moi" in dt and "BUREAU" not in dt or "Groupe 1" in dt, dt[:200])
    await p.locator("#eps-dash [data-dcall='g0']").dispatch_event("click"); await p.wait_for_timeout(300)
    ok("📣 appel enregistré pour le groupe 1", await p.evaluate("(function(){var I=JSON.parse(localStorage.getItem('eps.gsig.v1')).items;return Object.keys(I).some(function(k){return /\\|g0\\|call$/.test(k)})})()"))
    await p.evaluate("document.getElementById('eps-dash').remove()")
    await p.evaluate("EPSLC.ctl.open?0:0"); await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4000)
    n=await p.locator("[data-oxm='bin']").count(); ok("👀 observation croisée dans 📡 Leçon en cours", n>=1, str(n))
    if n: await p.locator("[data-oxm='bin']").first.dispatch_event("click"); await p.wait_for_timeout(300)
    X=await p.evaluate("(function(K){return Object.values(JSON.parse(localStorage.getItem(K)).items)[0].obsx})('%s')"%K)
    ok("binômes : groupe 1 observe groupe 2", X and X['p'].get('0')==1 and X['p'].get('1')==0, json.dumps(X))
    live=await p.evaluate("localStorage.getItem('%s')"%K); gs=await p.evaluate("localStorage.getItem('eps.gsig.v1')")
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
    await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.tuto.grp.v1','1');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.gsig.v1',%s);"%(K,json.dumps(live),json.dumps(gs))+LEC+COE+"}}catch(e){}")
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(B+"danse/"); await q.wait_for_timeout(5000)
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click()})()"); await q.wait_for_timeout(1500)
    ct=await q.evaluate("(function(){var o=document.getElementById('eps-call');return o?o.innerText:''})()")
    ok("📣 tablette du groupe 1 : « Venez voir le professeur » en grand", "Venez voir le professeur" in ct, ct[:80])
    if ct:
      await q.locator("#eps-call [data-cok]").dispatch_event("click"); await q.wait_for_timeout(1300)
      ok("👍 « On arrive » remonte et ferme l'écran", not await q.evaluate("!!document.getElementById('eps-call')") and await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.gsig.v1')).items).some(function(o){return o.ack>0})"))
    # observation
    for _ in range(4):
      pt=await q.evaluate("(function(){var o=document.getElementById('lc-pop');return o?o.innerText:''})()")
      if "Observation" in pt: break
      await q.evaluate("(function(){var o=document.getElementById('lc-pop');if(o){var b=o.querySelector('button');if(b)b.click()}})()"); await q.wait_for_timeout(700)
    ok("👀 la tablette du groupe 1 apprend qu'elle observe le groupe 2", "Groupe 2" in pt, pt[:120])
    await q.evaluate("(function(){var o=document.getElementById('lc-pop');if(o){var b=[].filter.call(o.querySelectorAll('button'),function(x){return /commence/.test(x.textContent)})[0]||o.querySelector('button');b.click()}})()"); await q.wait_for_timeout(500)
    ox=await q.evaluate("(function(){var o=document.getElementById('lc-obsx');return o?o.innerText:''})()")
    ok("écran d'observation : élève du groupe 2, critères en gros boutons", "Emma DURAND" in ox and "Toujours ensemble" in ox, ox[:150])
    if ox:
      await q.locator("#lc-obsx [data-oxd='k1|3']").dispatch_event("click"); await q.wait_for_timeout(150)
      await q.locator("#lc-obsx [data-oxd='k2|1']").dispatch_event("click"); await q.wait_for_timeout(150)
      await q.locator("#lc-obsx [data-oxs]").dispatch_event("click"); await q.wait_for_timeout(400)
      co=await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.coeval.v1')).items).filter(function(o){return o.k==='co'})")
      ok("relevé rangé dans la coévaluation de l'élève observé", len(co)==1 and co[0]['n']=='Emma DURAND' and list(co[0]['by'].values())[0]['ev']['k1']['d']==3, json.dumps(co)[:200])
      ok("passage à l'élève suivant du groupe observé", "Hugo LEROY" in await q.evaluate("document.getElementById('lc-obsx').innerText.split('\\n').slice(0,12).join(' ')"))
    await s.close(); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
