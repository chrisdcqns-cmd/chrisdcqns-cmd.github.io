# ✉ Message à un seul élève (07/12/2026) : EPSD.msgEleve → seule la tablette qui porte cet élève l'affiche (d'après t_signal_terrain).
# 📣 Message à un seul terrain (07/12/2026) : « À qui » dans la fenêtre du signal ; seule la tablette du terrain visé l'affiche.
# python3 t_signal_terrain.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8854", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8854/eps-autonomie-numerique/"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "badminton/"); await p.wait_for_timeout(3000)
        await p.evaluate("EPSD.msgEleve('Lina MARTIN','2GT6')"); await p.wait_for_timeout(300)
        out.append(("fenêtre « Message pour Lina MARTIN » avec des messages prêts", await p.locator("#eps-msgel [data-i]").count() >= 3, ""))
        await p.click("#eps-msgel [data-i='1']"); await p.wait_for_timeout(300)
        it = await p.evaluate("JSON.parse(localStorage.getItem('eps.sig.v1')).items.cur"); out.append(("le message part pour cet élève", it.get("el") == "Lina MARTIN" and it.get("cls") == "2GT6", it))
        await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.sig.v1'));V.items.cur.from='autre';localStorage.setItem('eps.sig.v1',JSON.stringify(V));localStorage.setItem('eps.sig.seen','0')})()")
        res = []
        for who in ("['Noah PETIT','Emma DURAND']", "['MARTIN Lina','Noah PETIT']"):
            p2 = await c.new_page(); await p2.add_init_script("localStorage.removeItem('eps.teach.until')")
            await p2.goto(B + "badminton/"); await p2.wait_for_timeout(2500); await p2.evaluate("window.epsTabInfo=function(){return {cls:'2GT6',who:%s}};try{sessionStorage.removeItem('eps.lcwho.badminton')}catch(e){};EPSD.sigCheck()" % who); await p2.wait_for_timeout(300)
            res.append(await p2.evaluate("(document.getElementById('eps-sig')||{}).innerText||''")); await p2.close()
        out.append(("tablette sans Lina : rien ; tablette de Lina : « pour Lina »", (not res[0]) and "LINA" in res[1].upper() and "POUR" in res[1].upper(), res))
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: ok = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok else 1)
