# 🗂 Fiche élève unique (04/12/2026) : un nom touché (data-eps-eleve) ouvre tout sur l'élève ; source « activité » dans la proposition.
# python3 t_fiche_eleve.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8843","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
U="http://localhost:8843/eps-autonomie-numerique/volley/"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500)
    await p.evaluate("""(function(){var R=EPSREF,k=R.nk('Lina MARTIN');R.put({id:'sn|'+R.annee()+'|volley|'+R.ck('2GT6'),k:'sn',an:R.annee(),app:'volley',nom:'Volley-ball',cls:'2GT6',voie:'gt',gv:'gt',d0:R.today(),d:R.today(),crit:[{id:'c1',nom:'Gagner le match',max:8}],el:(function(){var o={};o[k]={n:15.5,p:{c1:[2,0.5]}};return o})()})})()""")
    await p.evaluate("EPSD.fiche('Lina MARTIN','2GT6')"); await p.wait_for_timeout(500)
    tx=await p.evaluate("(function(){var o=[].filter.call(document.querySelectorAll('div'),function(d){return /Assiduit/.test(d.innerText)&&/Lina MARTIN/.test(d.innerText)&&getComputedStyle(d).position==='fixed'});return o.length?o[0].innerText:''})()")
    ok("fiche ouverte au-dessus de tout", "Lina MARTIN" in tx, tx[:80])
    for s in ["Assiduité","Évaluations","Parcours","15"]: ok("section "+s, s in tx)
    await p.evaluate("(function(){[].forEach.call(document.querySelectorAll('div'),function(d){if(getComputedStyle(d).position==='fixed'&&/Assiduit/.test(d.innerText))d.remove()})})()")
    await p.evaluate("(function(){var s=document.createElement('span');s.setAttribute('data-eps-eleve','Noah PETIT|2GT6');s.id='zz';s.textContent='Noah';document.body.appendChild(s)})()")
    await p.locator("#zz").dispatch_event("click"); await p.wait_for_timeout(400)
    ok("nom touché → fiche", await p.evaluate("[].some.call(document.querySelectorAll('div'),function(d){return getComputedStyle(d).position==='fixed'&&/Noah PETIT/.test(d.innerText)&&/Assiduit/.test(d.innerText)})"))
    src=await p.evaluate("(function(){try{return JSON.stringify(window.EPSEV&&EPSEV.SRC_ID||null)}catch(e){return ''}})()")
    ar=await p.evaluate("typeof window.epsActRate")
    ok("epsActRate disponible", ar=="function", ar)
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
