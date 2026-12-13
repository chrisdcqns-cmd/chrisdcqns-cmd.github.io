# 👋 Tutoriel en 3 écrans à la première ouverture d'une appli sur une tablette d'élève (13/12/2026). python3 t_tuto.py <racine> [appli …]
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; APPS = sys.argv[2:] or ["biathlon", "basket", "volley", "escalade"]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8873", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8873/eps-autonomie-numerique/"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
SEED = "window.EPS_TUTO_TEST=1;try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:" + json.dumps(NOMS) + ",ts:1}},pend:{},app:{}}));}catch(e){}"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for app in APPS:
            c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(SEED)
            p = await c.new_page(); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:200]))
            await p.goto(B + app + "/"); await p.wait_for_timeout(2500)
            await p.evaluate("(()=>{const g=[...document.querySelectorAll('.epsg button,.epsg [data-id]')].find(x=>/2GT1 TEST/.test(x.innerText||''));if(g)g.click()})()")
            ok = False
            for _ in range(30):
                await p.wait_for_timeout(500)
                if await p.evaluate("!!document.getElementById('eps-tuto')"): ok = True; break
            out.append((app + " : tutoriel à la première ouverture (classe choisie)", ok, await p.evaluate("document.body.innerText.slice(0,160)")))
            if not ok: await c.close(); continue
            T = []
            for k in range(3):
                T.append(await p.evaluate("document.querySelector('#eps-tuto h2').innerText")); await p.click("#eps-tuto [data-tn]"); await p.wait_for_timeout(200)
            out.append((app + " : 3 écrans (bienvenue, boutons, outils) puis fermé", len(T) == 3 and "Bienvenue" in T[0] and "boutons" in T[1] and "manipuler" in T[2] and not await p.evaluate("!!document.getElementById('eps-tuto')"), T))
            await p.reload(); await p.wait_for_timeout(6500)
            out.append((app + " : pas une seconde fois sur cette tablette", not await p.evaluate("!!document.getElementById('eps-tuto')"), None))
            await c.close()
        # mode enseignant et vue élève : jamais
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(SEED + "try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3))}catch(e){}")
        p = await c.new_page(); await p.goto(B + "biathlon/"); await p.wait_for_timeout(7000)
        out.append(("mode enseignant : pas de tutoriel", not await p.evaluate("!!document.getElementById('eps-tuto')"), None))
        await b.close()
    ko = 0
    for n, ok, d in out:
        if not ok: ko += 1; print("ÉCHEC", n, "|", d)
        else: print("ok   ", n)
    for x in errs:
        if "script.google" in x: continue
        ko += 1; print("ERREUR PAGE", x)
    print(ko, "échec(s)"); return ko
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
