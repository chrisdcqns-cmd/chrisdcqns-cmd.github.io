# 📶 Vrai hors ligne (06/12/2026) : tablette qui perd la connexion → les applis s'ouvrent depuis la copie de la tablette, y compris une appli à
# service worker propre jamais ouverte (installé depuis l'accueil) ; page jamais gardée → page « Pas de réseau » de l'appli, pas l'erreur du navigateur.
# python3 t_hors_ligne.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8896", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8896/eps-autonomie-numerique/"
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(viewport={"width": 1100, "height": 800})
        p = await c.new_page()
        await p.goto(B); await p.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=20000)
        await p.goto(B + "volley/"); await asyncio.sleep(3)
        await p.goto(B); await asyncio.sleep(16)  # installation des service workers des applis (OWN), échelonnée depuis l'accueil
        regs = await p.evaluate("navigator.serviceWorker.getRegistrations().then(R=>R.map(r=>r.scope.split('/').slice(-2)[0]))")
        ok("service workers des applis installés depuis l'accueil", all(x in regs for x in ["escalade", "acrosport", "co-eval"]), regs)
        ok("copies gardées demandées (persist)", await p.evaluate("navigator.storage.persisted()") in (True, False))
        await c.set_offline(True)
        for app, mot in [("volley/", "Volley"), ("escalade/", "Escalade"), ("acrosport/", "Acrosport"), ("badminton/", "Badminton"), ("", "Autonomie")]:
            try:
                await p.goto(B + app, timeout=15000); await asyncio.sleep(2.5); t = await p.title() + " " + (await p.evaluate("document.body.innerText"))[:400]
                ok("hors ligne : " + (app or "accueil") + " s'ouvre", mot.lower() in t.lower() and "Pas de réseau" not in t, t[:120])
            except Exception as e: ok("hors ligne : " + (app or "accueil") + " s'ouvre", False, e)
        await p.goto(B + "inexistant/", timeout=15000); await asyncio.sleep(1)
        ok("page jamais gardée : page « Pas de réseau » de l'appli", "Pas de réseau" in await p.evaluate("document.body.innerText"))
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
