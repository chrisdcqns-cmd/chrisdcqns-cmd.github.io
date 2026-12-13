# 📊 Évaluer la leçon (04/12/2026) : sans défilement horizontal (tablette en portrait), élèves rangés par équipes de l'appli, renommer une équipe,
# changer un joueur d'équipe, coefficients des critères (moyenne pondérée) et des sources.
# python3 t_eval_lecon.py <racine du dépôt>
import asyncio,sys,subprocess,time,json,os
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8843","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":800,"height":1280}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:160])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto("http://localhost:8843/eps-autonomie-numerique/volley/"); await p.wait_for_timeout(4500)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(400)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[{id:'q0',nom:'Les Aigles',el:[E[0].id,E[3].id,E[4].id],jours:{},matchs:[],valid:{},rem:[]},{id:'q1',nom:'Les Lynx',el:[E[1].id,E[2].id,E[5].id],jours:{},matchs:[],valid:{},rem:[]}];save()})()""")
    await p.evaluate("EPSLC.open('eval','2GT6')"); await p.wait_for_timeout(900)
    ov=await p.evaluate("(function(){var t=document.querySelector('.lc-evt');if(!t)return 'pas de tableau';var x=t.getBoundingClientRect(),bad=[].filter.call(document.querySelectorAll('.lc-evt td'),function(td){var r=td.getBoundingClientRect();return r.right>innerWidth+1}).length;return [Math.round(x.right),innerWidth,bad].join(',')})()")
    ok("tablette en portrait (800 px) : rien ne dépasse à droite", ov.endswith(",0") and int(ov.split(",")[0])<=800, ov)
    if os.environ.get("SHOT"): await p.screenshot(path="/tmp/eval_lecon.png")
    gh=await p.evaluate("[].map.call(document.querySelectorAll('.lc-evt tr.lc-gh'),function(r){return r.innerText.replace(/\\s+/g,' ')}).join(' | ')")
    ok("élèves rangés par équipes de l'appli", "Les Aigles" in gh and "Les Lynx" in gh, gh)
    await p.locator("[data-grn='0']").first.dispatch_event("click"); await p.wait_for_timeout(200); await p.fill("[data-gnn]","Les Faucons"); await p.locator(".lc-modal [data-ok]").dispatch_event("click"); await p.wait_for_timeout(500)
    ok("renommer une équipe", await p.evaluate("C().equipes[0].nom")=="Les Faucons")
    await p.locator("[data-gpl]").first.dispatch_event("click"); await p.wait_for_timeout(300)
    await p.locator(".lc-modal [data-mv='Lina MARTIN|1']").dispatch_event("click"); await p.wait_for_timeout(200)
    mv=await p.evaluate("(function(){var c=C(),e=c.eleves.find(function(x){return x.prenom==='Lina'});return c.equipes[1].el.indexOf(e.id)>=0&&c.equipes[0].el.indexOf(e.id)<0})()")
    ok("changer un joueur d'équipe", mv)
    await p.evaluate("document.querySelector('.lc-modal [data-c]').click()"); await p.wait_for_timeout(500)
    await p.evaluate("document.querySelector('details.lc-box').open=true"); await p.locator("[data-lcw='0'][data-v='3']").dispatch_event("click"); await p.wait_for_timeout(500)
    w=await p.evaluate("JSON.stringify(epsLeW())"); av=await p.evaluate("epsLeAvg({p:3,s:0,t:0})")
    ok("coefficient de la participation ×3 → moyenne pondérée", w in ("[3,1,1]","[3,1,1,1]") and abs(av-1.8)<1e-6, (w,av))
    await p.evaluate("document.querySelector('details.lc-box').open=true"); await p.locator("[data-lcs='lec'][data-v='2']").dispatch_event("click"); await p.wait_for_timeout(300)
    ok("poids des notes de leçon dans la moyenne (Suivi et compétences)", await p.evaluate("EPSREF.one('cn|cfg').coef.lec")==2)
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
