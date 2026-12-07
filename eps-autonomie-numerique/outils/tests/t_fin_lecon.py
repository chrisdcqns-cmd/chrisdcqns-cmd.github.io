# 🧹 « Rangement du matériel » propose la fin de la leçon (07/12/2026, maquette validée) : Ranger puis finir / Ranger seulement / Finir tout de suite,
# tableau « qui range quoi », « 🏁 Finir la leçon » dans la barre unique, arrêt de la leçon ; « fin dans X min » d'après la durée d'une leçon.
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8843","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        for name in ("escalade","badminton"):
            K="eps.live.%s.v1"%name
            t=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
            p=await t.new_page(); p.on("pageerror",lambda e,n=name:E.append(n+" "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
            await p.goto("http://localhost:8843/eps-autonomie-numerique/%s/"%name); await p.wait_for_timeout(4500)
            await p.evaluate("EPSLC.ctl.start('2GT6')"); await p.wait_for_timeout(300)
            await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.cls==='2GT6'})[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']],co:{}};v.st=Date.now()-105*60000;v.u=Date.now();localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
            await p.wait_for_timeout(1500)
            f=await p.evaluate("(document.querySelector('.eps-1b [data-1f]')||{}).textContent||''")
            ok(name+" : « fin dans 5 min » dans la barre (leçon de 110 min)", "fin dans" in f, f)
            await p.click(".eps-1b [data-1msg]"); await p.wait_for_timeout(500)
            await p.locator("button[data-p]", has_text="Rangement").first.click(); await p.wait_for_timeout(500)
            dl=await p.evaluate("(function(){var x=[].filter.call(document.querySelectorAll('h2'),function(h){return /Rangement du matériel/.test(h.textContent)})[0];return x?x.parentNode.innerText:''})()")
            ok(name+" : fenêtre de fin proposée avec qui range quoi", "Ranger puis finir" in dl and "Ranger seulement" in dl and "tout de suite" in dl and "Groupe 1" in dl, dl[:200])
            await p.locator("[data-f=rf]").click(); await p.wait_for_timeout(800)
            sg=await p.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('eps.sig.v1')||localStorage.getItem('eps.sg.v1')||'{}'))")
            rg=await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.cls==='2GT6'})[0];return !!v.rg})('%s')"%K)
            ok(name+" : rangement envoyé aux tablettes", rg)
            await p.wait_for_timeout(1300)
            f=await p.evaluate("(function(){var f=document.querySelector('.eps-1b [data-1f]');return f?[f.textContent,f.classList.contains('fin'),f.style.display]:null})()")
            ok(name+" : « 🏁 Finir la leçon » dans la barre", f and f[1] and "Finir" in f[0] and f[2]!="none", f)
            await p.click(".eps-1b [data-1f]"); await p.wait_for_timeout(1500)
            on=await p.evaluate("EPSLC.ctl.state('2GT6').on")
            if on:
                # fenêtre d'arrêt propre à l'appli : on valide
                await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),function(b){return b.offsetParent&&/Terminer|Arrêter|Finir/.test(b.textContent)&&!b.closest('.eps-1b')});if(b.length)b[b.length-1].click()})()"); await p.wait_for_timeout(1500)
                on=await p.evaluate("EPSLC.ctl.state('2GT6').on")
            ok(name+" : la leçon est terminée", not on)
            await t.close()
        await b.close()
    print("\n".join(("OK  " if c else "ÉCHEC ")+n+("" if c else "  → "+str(d)[:200]) for n,c,d in R)); print("erreurs:", E or "aucune")
    return all(c for n,c,d in R) and not E
try: ok_=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok_ else 1)
