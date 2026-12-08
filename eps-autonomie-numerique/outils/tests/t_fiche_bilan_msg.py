# ✋ appui long sur un nom → fiche · 📝 appréciation dans la fiche · 📊 bilan de la séquence · 🔍 barre de recherche de l'accueil (classes, situations)
# 📣 message à un seul groupe · 👋 tutoriel tablette de groupe · 🙋 appel en un geste (04/12/2026)
# python3 t_fiche_bilan_msg.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8845","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
LEC="localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Composer',num:'1',statut:'ok',u:1,sits:[{t:'Le miroir',cons:'A guide, B suit'}]}},pend:{}}));"
B="http://localhost:8845/eps-autonomie-numerique/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
FIX="(function(){return [].filter.call(document.querySelectorAll('.epsd-ov'),function(d){return d.offsetParent!==null||getComputedStyle(d).display!=='none'}).map(function(d){return d.innerText}).join('\\n')})()"
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');"+LST+LEC+"}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B); await p.wait_for_timeout(3500)
    hs=await p.evaluate("(function(){var b=document.getElementById('eps-hsrch');return b?b.innerText:''})()"); ok("accueil : barre de recherche", "Rechercher" in hs, hs)
    await p.locator("#eps-hsrch").dispatch_event("click"); await p.wait_for_timeout(300)
    await p.fill("#epss-q","2gt"); await p.wait_for_timeout(300)
    ok("recherche : classe trouvée", await p.locator("[data-scl='2GT6']").count()==1)
    await p.fill("#epss-q","miroir"); await p.wait_for_timeout(300)
    ok("recherche : situation trouvée", "Le miroir" in await p.locator("#epss-r").inner_text())
    await p.fill("#epss-q","2gt"); await p.wait_for_timeout(300); await p.locator("[data-scl='2GT6']").dispatch_event("click"); await p.wait_for_timeout(400)
    tx=await p.evaluate(FIX); ok("bilan de la séquence ouvert", "bilan de la séquence" in tx and "Sans aucune note" in tx and "Absents" in tx, tx[:120])
    await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(function(o){o.remove()})")
    # appui long sur un nom quelconque
    await p.evaluate("(function(){var s=document.createElement('div');s.id='ln';s.textContent='Noah PETIT';s.style.cssText='position:fixed;top:5px;left:5px;padding:10px;background:#fff;z-index:2147483000';document.body.appendChild(s)})()")
    bb=await p.locator("#ln").bounding_box(); await p.mouse.move(bb['x']+10,bb['y']+10); await p.mouse.down(); await p.wait_for_timeout(900); await p.mouse.up(); await p.wait_for_timeout(300)
    ok("appui long sur un nom → fiche", "Noah PETIT" in await p.evaluate(FIX) and "Assiduit" in await p.evaluate(FIX))
    await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(function(o){o.remove()})")
    await p.mouse.move(bb['x']+10,bb['y']+10); await p.mouse.down(); await p.wait_for_timeout(100); await p.mouse.up(); await p.wait_for_timeout(300)
    ok("appui court : pas de fiche", "Assiduit" not in await p.evaluate(FIX))
    # leçon : appel + message à un groupe
    await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4500)
    # appréciation
    await p.evaluate("""(function(){var R=EPSREF,k=R.nk('Lina MARTIN');R.put({id:'sn|'+R.annee()+'|danse|'+R.ck('2GT6'),k:'sn',an:R.annee(),app:'danse',nom:'Danse',cls:'2GT6',voie:'gt',gv:'gt',d0:R.today(),d:R.today(),crit:[{id:'c1',nom:'C',max:20}],el:(function(){var o={};o[k]={n:17,nt:17};return o})()})})()""")
    await p.evaluate("EPSD.fiche('Lina MARTIN','2GT6')"); await p.wait_for_timeout(400)
    tx=await p.evaluate(FIX); ap=[l for l in tx.split("\n") if "Lina" in l and "trimestre" in l.lower()]
    ok("appréciation proposée (Lina, très bon / excellent, ≤160)", ap and ("Très bon" in ap[0] or "Excellent" in ap[0]), " | ".join(ap)[:200])
    ok("bouton copier", await p.locator("[data-apcp]").count()>=1)
    await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(function(o){o.remove()})")
    await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(900); await p.evaluate("[...document.querySelectorAll('[data-eps-lpanel]')].filter(x=>x.offsetParent)[0]?.click()"); await p.wait_for_timeout(900)
    ok("appel : « Tout le monde est là » en premier", "Tout le monde est là" in await p.evaluate("(function(){var a=document.querySelector('[data-appel] [data-abok]');return a?a.textContent:''})()"))
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT'],['Emma DURAND','Hugo LEROY']]};v.gtab={tabB:1};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4500)
    n=await p.locator("[data-mto]").count(); ok("message : choix Tous / groupes", n==3, str(n))
    if n==3:
      await p.locator("[data-mto='1']").first.dispatch_event("click"); await p.wait_for_timeout(300)
      await p.locator("[data-q]").first.dispatch_event("click"); await p.wait_for_timeout(300)
      m=await p.evaluate("(function(K){var v=Object.values(JSON.parse(localStorage.getItem(K)).items)[0];return v.msgs[v.msgs.length-1]})('%s')"%K)
      ok("message envoyé au seul groupe 2", m and m.get('gi')==1 and "Groupe 2" in m.get('t',''), json.dumps(m))
    live=await p.evaluate("localStorage.getItem('%s')"%K); lec=await p.evaluate("localStorage.getItem('eps.lecons.danse.v1')")
    # tablette du groupe 1 (tabA, non visée) et du groupe 2 (tabB)
    for dev,gi,want in (("tabA",0,False),("tabB",1,True)):
      s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
      live2=json.loads(live); v=list(live2["items"].values())[0]; v["gtab"]={dev:gi}
      await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'%s',nom:'%s'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.lecons.danse.v1',%s)}}catch(e){}"%(dev,dev,K,json.dumps(json.dumps(live2)),json.dumps(lec)))
      q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(B+"danse/"); await q.wait_for_timeout(6000)
      body=await q.evaluate("document.body.innerText")
      ok("tablette du groupe %d : message %s"%(gi+1,"reçu" if want else "non reçu"), (("Groupe 2 ·" in body) == want), "")
      if gi==0:
        await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click()})()"); await q.wait_for_timeout(600)
        tt=await q.evaluate("(function(){var o=document.getElementById('lc-pop');return o?o.innerText:''})()")
        ok("tutoriel après « C'est bien moi »", "30 secondes" in tt, tt[:80])
      await s.close()
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
