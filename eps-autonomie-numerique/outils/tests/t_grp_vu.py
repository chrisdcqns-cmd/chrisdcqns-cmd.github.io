# 📢 Changement de groupe vu par les élèves (07/12/2026) : l'enseignant déplace un élève → fenêtre sur la tablette du groupe,
# chaque élève touche son nom (« Vu ») ; ceux qui n'ont pas confirmé apparaissent dans « À traiter » de la tablette de contrôle.
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8844","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
U="http://localhost:8844/eps-autonomie-numerique/escalade/"; K="eps.live.escalade.v1"; KG="eps.lcgv.escalade.v1"
MOVE="""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.cls==='2GT6'})[0];%s;v.u=Date.now();V.items[v.id]=v;localStorage.setItem(K,JSON.stringify(V))})('%s')"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        t=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
        p=await t.new_page(); p.on("pageerror",lambda e:E.append("prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
        await p.goto(U); await p.wait_for_timeout(4500)
        await p.evaluate("EPSLC.ctl.start('2GT6')"); await p.wait_for_timeout(300)
        await p.evaluate(MOVE%("v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']],co:{}};v.gtab={tabA:0}",K))
        live=await p.evaluate("localStorage.getItem('%s')"%K)
        s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'Tablette A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s)}}catch(e){}"%(K,json.dumps(live)))
        q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(U); await q.wait_for_timeout(6000)
        for i in range(6):
            t0=await q.evaluate("(document.getElementById('lc-pop')||{}).innerText||''")
            if t0: await q.evaluate("document.querySelector('#lc-pop [data-ok]').click()")
            await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o){var b=o.querySelector('[data-ok]');if(b)b.click()}})()")
            await q.wait_for_timeout(600)
        # l'enseignant déplace Hugo dans le groupe 1 (synchro simulée)
        await q.evaluate(MOVE%("v.grp.g=[['Lina MARTIN','Noah PETIT','Emma DURAND','Hugo LEROY'],['Jade MOREAU','Louis SIMON']]",K))
        await q.wait_for_timeout(4000)
        pop=await q.evaluate("(document.getElementById('lc-pop')||{}).innerText||''")
        if os_shot: await q.screenshot(path="/tmp/gw_pop.png")
        ok("fenêtre « Changement de l'enseignant » sur la tablette du groupe", "CHANGÉ TON GROUPE" in pop.upper() and "Hugo LEROY" in pop and "arrive dans le groupe" in pop, pop[:200])
        await q.evaluate("(function(){var b=document.querySelector('#lc-pop [data-gvu] [data-n=\"Lina MARTIN\"]');if(b)b.click()})()"); await q.wait_for_timeout(300)
        gv=await q.evaluate("localStorage.getItem('%s')"%KG)
        await p.evaluate("(function(K,v){localStorage.setItem(K,v)})('%s',%s)"%(KG,json.dumps(gv)))
        pend=await p.evaluate("EPSLC.grpPend('2GT6').map(function(x){return x.nom})")
        ok("« À traiter » : ceux qui n'ont pas touché « Vu »", "Lina MARTIN" not in pend and "Hugo LEROY" in pend and len(pend)==3, pend)
        await b.close()
    print("\n".join(("OK  " if c else "ÉCHEC ")+n+("" if c else "  → "+str(d)[:200]) for n,c,d in R)); print("erreurs:", E or "aucune")
    return all(c for n,c,d in R) and not E
import os; os_shot=os.environ.get("SHOT")
try: ok_=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok_ else 1)
