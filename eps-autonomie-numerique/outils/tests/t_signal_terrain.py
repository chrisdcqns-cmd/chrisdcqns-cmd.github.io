# 📣 Message à un seul terrain (07/12/2026) : « À qui » dans la fenêtre du signal ; seule la tablette du terrain visé l'affiche.
# python3 t_signal_terrain.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8853", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8853/eps-autonomie-numerique/"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "badminton/"); await p.wait_for_timeout(3000)
        await p.evaluate("document.body.insertAdjacentHTML('afterbegin','<div id=h></div>');document.getElementById('h').innerHTML=EPSD.courts({dispo:'bad5',sport:'badminton',cts:[1,2,3,4,5].map(function(n){return {n:n,etat:'libre'}})})")
        await p.evaluate("EPSD.signal()"); await p.wait_for_timeout(300)
        nb = await p.locator(".epsd-ov [data-tv]").count(); out.append(("« À qui » : Tous + 5 terrains", nb == 6, nb))
        await p.click(".epsd-ov [data-tv='3']"); await p.click(".epsd-ov [data-p='0']"); await p.wait_for_timeout(300)
        it = await p.evaluate("JSON.parse(localStorage.getItem('eps.sig.v1')).items.cur"); out.append(("le message part pour le terrain 3 seulement", it["ter"] == 3, it))
        # une tablette élève : terrain 2 → rien ; terrain 3 → le message
        await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.sig.v1'));V.items.cur.from='autre';localStorage.setItem('eps.sig.v1',JSON.stringify(V));localStorage.setItem('eps.sig.seen','0')})()")
        res = []
        for t in (2, 3):
            p2 = await c.new_page(); await p2.add_init_script("localStorage.removeItem('eps.teach.until')")
            await p2.goto(B + "badminton/"); await p2.wait_for_timeout(2500); await p2.evaluate("window.epsTabInfo=function(){return {lieu:'Terrain %d'}};EPSD.sigCheck()" % t); await p2.wait_for_timeout(300); res.append(await p2.evaluate("!!document.getElementById('eps-sig')")); await p2.close()
        v2, v3 = res
        out.append(("tablette du terrain 2 : rien ; tablette du terrain 3 : le message", (not v2) and v3, [v2, v3]))
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: ok = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok else 1)
