# 👁 Vue élève · 🔓 Mode libre : écran « Choisis ta classe » (classe fictive seule) + ressources sans classe, puis la classe s'ouvre sans leçon (05/12/2026)
# python3 t_vue_libre.py <racine du dépôt> [applis]
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
APPS = (sys.argv[2] if len(sys.argv) > 2 else "escalade,volley,badminton,basket,handball,ultimate,biathlon,natation,tennistable,danse,acrosport,relais,step,crosstraining,ccf").split(",")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8896", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 800})
        await c.add_init_script("try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 VRAIE',el:['Lina MARTIN'],u:1}},pend:{},since:0}))}catch(e){}")
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        for a in APPS:
            await p.goto("http://localhost:8896/eps-autonomie-numerique/%s/?vue=eleve&libre=1" % a); await p.wait_for_timeout(2500)
            try: await p.wait_for_function("(function(){var g=document.querySelector('.epsg');return !!g&&/D[ÉE]MO|Aucune classe/.test(g.innerText)})()", timeout=12000)
            except Exception: pass
            g = await p.evaluate("(function(){var g=document.querySelector('.epsg');if(!g||!g.offsetParent&&getComputedStyle(g).position!=='fixed')return null;return g.innerText})()")
            if g is None:
                ok("%s : pas d'écran de choix de classe dans cette appli (rien à vérifier)" % a, True); continue
            ok("%s : « Choisis ta classe » avec la classe fictive seule" % a, ("DÉMO" in g or a == "ccf") and "VRAIE" not in g, g[:200])  # CCF : pas de classe fictive (comme « Avec la leçon »)
            ok("%s : ressources sans classe proposées" % a, a == "ccf" or "SANS CLASSE" in g.upper() or "Ressources" in g, g[:200])
            if "DÉMO" not in g: continue
            await p.locator(".epsg :text(\"DÉMO (fictive)\")").first.click(); await p.wait_for_timeout(4000)
            ok("%s : la classe fictive s'ouvre" % a, not await p.evaluate("!!document.querySelector('.epsg') && getComputedStyle(document.querySelector('.epsg')).display!=='none'"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
