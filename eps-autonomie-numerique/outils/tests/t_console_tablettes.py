# 📱 Console · Tablettes : tri, tablette en retard de version en rouge, bouton « Mettre à jour toutes les tablettes » (05/12/2026)
# python3 t_console_tablettes.py <racine du dépôt>
import asyncio, sys, subprocess, time, re, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
V = int(re.search(r"eps-core-v(\d+)", open(ROOT + "/sw.js").read()).group(1))
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8894", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
TB = {"items": {"a": {"id": "a", "nom": "Tablette A", "app": "volley", "mode": "élève", "cls": "2GT1", "at": 0, "ver": str(V - 1)}, "b": {"id": "b", "nom": "Tablette B", "app": "escalade", "mode": "élève", "cls": "1GT", "at": 0, "ver": str(V)}}, "pend": {}, "since": 0}
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("var T=%s;T.items.a.at=Date.now()-60000;T.items.b.at=Date.now()-3600000;localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.tabs.v1',JSON.stringify(T))" % json.dumps(TB))
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("http://localhost:8894/eps-autonomie-numerique/console/#tablettes"); await p.wait_for_timeout(3500)
        ok("tablette en retard en rouge", await p.locator("tr.late:has-text('Tablette A')").count() == 1 and await p.locator("tr.late:has-text('Tablette B')").count() == 0)
        ok("bouton « Mettre à jour toutes les tablettes (1 en retard) »", "1 en retard" in await p.locator("[data-majt]").inner_text())
        await p.click("[data-so=cls]"); await p.wait_for_timeout(300)
        ok("tri par classe", (await p.locator("tbody tr >> nth=0").inner_text()).startswith("Tablette B"))
        await p.click("[data-so=ver]"); await p.wait_for_timeout(300)
        ok("tri par version : en retard d'abord", (await p.locator("tbody tr >> nth=0").inner_text()).startswith("Tablette A"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
