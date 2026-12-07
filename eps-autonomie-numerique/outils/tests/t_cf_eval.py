# 💡 « Comment faire » : ouvert aux élèves, fermé lors d'une évaluation (07/12/2026, demande de l'enseignant) — d'après t_pas_temps
# python3 t_cf_eval.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8847","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
U="http://localhost:8847/eps-autonomie-numerique/danse/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
LEC="""(function(){var KL='eps.lecons.danse.v1',V=JSON.parse(localStorage.getItem(KL)||'{"items":{},"pend":{}}');
 var S=[{t:'Le miroir',cons:'A guide, B suit.',crQ:'10 gestes sans décalage',crR:'Regarde les épaules de ton partenaire'}];
 V.items.L1={id:'L1',titre:'Composer',seq:'Danse',num:'1',statut:'ok',u:Date.now(),sits:S};
 V.items.L2={id:'L2',titre:'Évaluation finale',seq:'Danse',num:'2',statut:'ok',u:Date.now(),sits:S};
 V.pend=V.pend||{};localStorage.setItem(KL,JSON.stringify(V))})()"""
async def eleve(b,p,lid,acc=None):
  await p.evaluate("(function(){try{EPSLC.ctl.stop('2GT6')}catch(e){}})()"); await p.wait_for_timeout(300)
  await p.evaluate("(function(){var r=document.getElementById('lc-recap');if(r)r.remove()})()")
  await p.evaluate("EPSLC.ctl.start('2GT6','%s',{stay:1})"%lid); await p.wait_for_timeout(300)
  await p.evaluate("""(function(K,A){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.on})[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']]};v.gtab={tabA:0};v.ph={k:'sit',at:Date.now()};v.part='s0';if(A)v.acc=A;v.u=Date.now()+9;localStorage.setItem(K,JSON.stringify(V))})('%s',%s)"""%(K,json.dumps(acc)))
  bar=await p.evaluate("(function(){var d=document.createElement('div');d.innerHTML=EPSLC.liveBar('2GT6');var x=d.querySelector('[data-eps-lacc$=\"|Comment faire\"]');return x?x.style.background:'absent'})()")
  live=await p.evaluate("localStorage.getItem('%s')"%K); lec=await p.evaluate("localStorage.getItem('eps.lecons.danse.v1')")
  s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
  await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.lecons.danse.v1',%s)}}catch(e){}"%(K,json.dumps(live),json.dumps(lec)))
  q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(U); await q.wait_for_timeout(6000)
  await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click();var c=document.querySelector('.lc-chip');if(c&&c.onclick)c.onclick()})()"); await q.wait_for_timeout(500)
  if await q.locator("#lc-st [data-gt='lecon']").count(): await q.locator("#lc-st [data-gt='lecon']").first.dispatch_event("click"); await q.wait_for_timeout(400)
  t=await q.evaluate("(document.getElementById('lc-st')||document.body).innerText")
  await s.close(); return bar,t
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append("prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500); await p.evaluate(LEC)
    bar,tx=await eleve(b,p,"L1")
    ok("leçon ordinaire : « Comment faire » coché dans la barre du Suivi", "46, 133, 64" in bar or "2E8540" in bar.upper(), bar)
    ok("leçon ordinaire : l'élève voit « Comment faire »", "Comment faire" in tx and "Regarde les épaules" in tx, tx[-300:])
    ok("le critère de réussite est là", "10 gestes" in tx, tx[-300:])
    bar,tx=await eleve(b,p,"L2")
    ok("leçon d'évaluation : « Comment faire » décoché au départ", not ("46, 133, 64" in bar or "2E8540" in bar.upper()) and bar!="absent", bar)
    ok("leçon d'évaluation : l'élève ne voit plus « Comment faire »", "Regarde les épaules" not in tx, tx[-300:])
    ok("leçon d'évaluation : le critère de réussite reste", "10 gestes" in tx, tx[-300:])
    bar,tx=await eleve(b,p,"L2",["Consignes","Comment faire"])
    ok("évaluation, rouvert par l'enseignant : l'élève le revoit", "Regarde les épaules" in tx, tx[-300:])
    bar,tx=await eleve(b,p,"L1",["Consignes","!Comment faire"])
    ok("leçon ordinaire, fermé par l'enseignant : caché", "Regarde les épaules" not in tx and "10 gestes" in tx, tx[-300:])
    # un appui dans la barre du Suivi bascule l'accès
    await p.evaluate("(function(){var d=document.createElement('div');d.innerHTML=EPSLC.liveBar('2GT6');document.body.appendChild(d);d.querySelector('[data-eps-lacc$=\"|Comment faire\"]').click()})()"); await p.wait_for_timeout(200)
    a=await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.on})[0];return (v.acc||[]).join(',')})('%s')"%K)
    ok("appui dans le Suivi : accès rouvert", "Comment faire" in a and "!Comment faire" not in a, a)
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:400]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
