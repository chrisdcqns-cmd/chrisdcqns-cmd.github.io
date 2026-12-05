# 🗂 Console : les entrées du menu sont des liens (#section) → Ctrl + clic ouvre une autre activité dans un nouvel onglet ; clic simple reste dans l'onglet (05/12/2026)
# python3 t_console_onglets.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8891", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1440, "height": 900})
        await c.add_init_script("try{localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("http://localhost:8891/eps-autonomie-numerique/console/#accueil"); await p.wait_for_timeout(3500)
        a = p.locator("#menu a.it[data-go='app:escalade']")
        ok("menu : Escalade est un lien #app:escalade", await a.count() == 1 and (await a.get_attribute("href")) == "#app:escalade")
        async with c.expect_page() as np:
            await a.click(modifiers=["Control"])
        n = await np.value; await n.wait_for_load_state(); await n.wait_for_timeout(3500)
        ok("Ctrl + clic : Escalade s'ouvre dans un nouvel onglet", "#app:escalade" in n.url and await n.locator("iframe[src*='escalade']").count() >= 1, n.url)
        ok("l'onglet de départ reste sur l'accueil", p.url.endswith("#accueil"), p.url)
        await p.locator("#menu a.it[data-go='classes']").click(); await p.wait_for_timeout(1200)
        ok("clic simple : reste dans l'onglet", len(c.pages) == 2 and "classes" in p.url and "Classes" in await p.locator("#pg h2").inner_text())
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
