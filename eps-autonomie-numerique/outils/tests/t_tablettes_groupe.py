# 📍 plan (appui 4 s) · 🚦 feux · ⏱ temps de pratique précis · 🏁 fin de leçon · ⚥ groupes mélangés (05/12/2026)
# python3 t_tablettes_groupe.py <racine du dépôt>
import os,asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8853","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BLANC","Adam ROUX"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
LEC="localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Composer',num:'1',statut:'ok',u:1,sits:[{t:'Le miroir'}]}},pend:{}}));"
B="http://localhost:8853/eps-autonomie-numerique/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');"+LST+LEC+"}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"danse/"); await p.wait_for_timeout(3500)
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT'],['Emma DURAND','Hugo LEROY']]};v.gtab={tabA:0};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    live=await p.evaluate("localStorage.getItem('%s')"%K)
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
    await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.tuto.grp.v1','1');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);"%(K,json.dumps(live))+LEC+"}}catch(e){}")
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(B+"danse/"); await q.wait_for_timeout(5500)
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click();document.querySelectorAll('#lc-pop').forEach(function(x){x.remove()})})()"); await q.wait_for_timeout(1500)
    ok("tablette du groupe : barre 📍 🚦 ⏱", await q.evaluate("(function(){var b=document.getElementById('eps-gbar');return !!b&&b.style.display!=='none'&&/Plan/.test(b.innerText)})()"))
    await q.locator("[data-gfe='o']").dispatch_event("click"); await q.wait_for_timeout(300)
    sg=await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.gsig.v1')).items)[0]")
    ok("🟠 « on bloque » enregistré pour le groupe 1", sg['feu']['c']=='o' and sg['g']=='g0' and sg['nom'], json.dumps(sg)[:150])
    await q.locator("[data-gef]").dispatch_event("click"); await q.wait_for_timeout(2300); await q.locator("[data-gef]").dispatch_event("click"); await q.wait_for_timeout(300)
    ms=await q.evaluate("(function(){var o=Object.values(JSON.parse(localStorage.getItem('eps.gsig.v1')).items)[0];return o.eff.iv.reduce(function(a,x){return a+x[1]-x[0]},0)})()")
    ok("⏱ temps de pratique à la seconde (≈ 2,3 s)", 2100<=ms<=2900, str(ms))
    bb=await q.locator("[data-gpl]").bounding_box()
    await q.mouse.move(bb['x']+10,bb['y']+10); await q.mouse.down(); await q.wait_for_timeout(1500); await q.mouse.up(); await q.wait_for_timeout(300)
    ok("📍 appui court : pas de plan", "Plan de la salle" not in await q.evaluate("[].map.call(document.querySelectorAll('.epsd-ov'),function(o){return o.innerText}).join('')"))
    await q.mouse.move(bb['x']+10,bb['y']+10); await q.mouse.down(); await q.wait_for_timeout(4300); await q.mouse.up(); await q.wait_for_timeout(300)
    pl=await q.evaluate("[].map.call(document.querySelectorAll('.epsd-ov'),function(o){return o.innerText}).join('')")
    ok("📍 appui de 4 s : plan de la salle avec le bureau", "Plan de la salle" in pl and "BUREAU" in pl, pl[:120])
    await q.evaluate("document.querySelectorAll('.epsd-ov').forEach(function(o){o.remove()})")
    # côté enseignant : le signal arrive
    await q.locator("[data-gfe='r']").dispatch_event("click"); await q.wait_for_timeout(300)
    gs=await q.evaluate("localStorage.getItem('eps.gsig.v1')")
    await p.evaluate("localStorage.setItem('eps.gsig.v1',%s)"%json.dumps(gs)); await p.wait_for_timeout(1500)
    lb=await p.evaluate("EPSLC.liveBar('2GT6')"); ok("enseignant : bandeau signaux + temps", "🔴" in lb and "⏱" in lb and "%" in lb, lb[-300:])
    tx=await p.evaluate("document.body.innerText"); ok("enseignant : alerte 🔴 besoin du prof", "besoin de toi" in tx)
    # 🏁 fin de leçon
    await p.evaluate("EPSLC.ctl.stop('2GT6')"); await p.wait_for_timeout(500)
    live2=await p.evaluate("localStorage.getItem('%s')"%K)
    L2=json.loads(live2)
    for v_ in L2["items"].values():
      if v_.get("gtab"): gi_=[x for x in v_["gtab"].values() if isinstance(x,int)]; v_["rg"]={"at":1,"it":{"0":gi_[:1] or [0]}}
    await q.evaluate("localStorage.setItem('%s',%s)"%(K,json.dumps(json.dumps(L2)))); await q.wait_for_timeout(1800)
    fn=await q.evaluate("(function(){var o=document.getElementById('eps-fin');return o?o.innerText:''})()")
    ok("🏁 tablette : « Fin de leçon », ranger, ramener la tablette", "Fin de leçon" in fn and "Rangez" in fn and "Ramenez la tablette" in fn, fn[:200])
    ok("barre du groupe masquée en fin de leçon", await q.evaluate("(function(){var b=document.getElementById('eps-gbar');return !b||b.style.display==='none'})()"))
    if fn:
      ok("le rangement attribué par l'enseignant est affiché (pas la consigne par défaut)", "matériel utilisé" not in fn and "Réussi" in fn and "À revoir" in fn, fn[:200])
      if os.environ.get("SHOTS"): await q.screenshot(path=os.environ["SHOTS"]+"fin-lecon.png")
      await q.locator("#eps-fin [data-fbl=v]").dispatch_event("click"); await q.wait_for_timeout(300)
      ok("leçon à revoir en un appui", await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.gsig.v1')).items)[0].bl==='v'&&document.querySelector('#eps-fin [data-fbl=v]').classList.contains('on')"))
      await q.locator("#eps-fin [data-frg]").dispatch_event("click"); await q.wait_for_timeout(1300)
      ok("✓ c'est rangé (remonte à l'enseignant)", await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.gsig.v1')).items)[0].rg===1"))
      bb=await q.locator("#eps-fin [data-fx]").bounding_box(); await q.mouse.move(bb['x']+10,bb['y']+10); await q.mouse.down(); await q.wait_for_timeout(4300); await q.mouse.up(); await q.wait_for_timeout(1300)
      ok("fermeture par appui long de 4 s", not await q.evaluate("!!document.getElementById('eps-fin')"))
    await s.close()
    # volley : équipe du coach, pastille sur le plan de l'enseignant
    await p.goto(B+"volley/"); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(1500)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[0,1].map(function(i){return {id:'q'+i,nom:['Les Aigles','Les Lynx'][i],el:E.slice(i*2,i*2+2).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}});c.plans={};c.plans[today()]={tab:{},ins:{},ter:{2:['q0','q1']},u:Date.now()};save()})()""")
    me=await p.evaluate("(function(){var o=EPSD.isTeacher;EPSD.isTeacher=function(){return false};CO.cid=C().id;CO.tid='q1';var m=epsGrpMeApp();EPSD.isTeacher=o;return JSON.stringify(m&&{nom:m.nom,ter:m.ter})})()")
    ok("volley : équipe et terrain de la tablette du coach", '"Les Lynx"' in me and '"ter":2' in me, me)
    await p.evaluate("""(function(){var d=new Date(),D=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),id='d|'+D+'|volley|2gt6|q1',V={items:{},pend:{}};V.items[id]={id:id,d:D,app:'volley',cls:'2GT6',g:'q1',nom:'Les Lynx',ter:2,feu:{c:'o',at:Date.now()},u:Date.now()};localStorage.setItem('eps.gsig.v1',JSON.stringify(V))})()""")
    await p.evaluate("CO.cid=null;CO.tid=null;EPST.cur.go('suivi')"); await p.wait_for_timeout(800); await p.evaluate("phGo('mt')"); await p.wait_for_timeout(1600)
    ok("volley : pastille 🟠 sur le terrain 2 du plan", await p.evaluate("(function(){var t=document.querySelector('[data-plan] > [data-ter=\"2\"] .eps-feu');return !!t&&/Lynx/.test(t.innerText)})()"))
    # ⚥ groupes mélangés
    await p.evaluate("(function(){var G=['f','g','f','g','f','g','f','g'];['Lina MARTIN','Noah PETIT','Emma DURAND','Hugo LEROY','Jade MOREAU','Louis SIMON','Zoé BLANC','Adam ROUX'].forEach(function(n,i){try{EPSD.genre.set(n,G[i])}catch(e){}})})()")
    await p.wait_for_timeout(300)
    g=await p.evaluate("(function(){if(!window.EPSGR)return null;var r=EPSGR.make({dir:'danse',cls:'2GT6',names:['Lina MARTIN','Noah PETIT','Emma DURAND','Hugo LEROY','Jade MOREAU','Louis SIMON','Zoé BLANC','Adam ROUX'],n:2,mode:'hasard',mix:true});return r.g.map(function(x){return x.filter(function(n){return EPSD.genre.get(n).g==='f'}).length})})()")
    ok("⚥ option filles et garçons mélangés (2 et 2)", g==[2,2], json.dumps(g))
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
