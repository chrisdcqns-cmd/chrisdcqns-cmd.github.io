# ↩ Geste « retour » d'Android en mode enseignant (14/12/2026, remarque de l'enseignant : « toucher sur le côté fait bugger l'application ») :
# dans une appli, le retour ferme la fenêtre ouverte, sinon fait « ← Retour », sinon ne quitte pas l'appli. python3 t_retour_geste.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8893", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8893/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(x)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}, has_touch=True); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(2500)
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        await p.mouse.click(300, 600); await p.wait_for_timeout(300)
        await p.evaluate("modal('<h3>Essai</h3><button data-x>✕ Fermer</button>')"); await p.wait_for_timeout(200)
        await p.evaluate("history.back()"); await p.wait_for_timeout(700)
        ok("CCF : le geste retour ferme la fenêtre ouverte, on reste dans l'appli", "/ccf/" in p.url and await p.evaluate("document.querySelectorAll('.mdl').length") == 0, p.url)
        await p.mouse.click(300, 600); await p.wait_for_timeout(300)
        await p.evaluate("history.back()"); await p.wait_for_timeout(700)
        ok("CCF : sans fenêtre ni écran d'avant, le geste retour ne quitte pas l'appli", "/ccf/" in p.url, p.url)
        await p.goto(B + "crosstraining/"); await p.wait_for_timeout(3500)
        await p.mouse.click(300, 600); await p.wait_for_timeout(300)
        await p.evaluate("aller('biblio')"); await p.wait_for_timeout(300); await p.evaluate("aller('paser')"); await p.wait_for_timeout(300)
        await p.mouse.click(300, 600); await p.wait_for_timeout(300)
        o1 = await p.evaluate("S.onglet")
        await p.evaluate("history.back()"); await p.wait_for_timeout(800)
        o2 = await p.evaluate("S.onglet")
        ok("Cross-training : le geste retour revient à l'écran d'avant, dans l'appli", "/crosstraining/" in p.url and o1 == "paser" and o2 != "paser", [o1, o2, p.url])
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    n = sum(1 for r in res if r[1]); print(f"{n} / {len(res)}"); sys.exit(0 if n == len(res) else 1)
asyncio.run(main())
