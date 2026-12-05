# 👥 Console · Classes et élèves : ligne « Toutes les classes » et colonne « Toutes » (05/12/2026)
# python3 t_console_classes.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8895", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
LS = {"items": {k: {"id": k, "nom": n, "el": ["A B"], "u": 1} for k, n in (("c1", "2GT1"), ("c2", "TMELEC"), ("c3", "1GT"))}, "pend": {}, "since": 0}
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1440, "height": 900})
        await c.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.lists.v1',%s)}" % json.dumps(json.dumps(LS)))
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e))); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto("http://localhost:8895/eps-autonomie-numerique/console/#classes"); await p.wait_for_timeout(3500)
        off = lambda: p.evaluate("(function(){var I=JSON.parse(localStorage.getItem('eps.lists.v1')).items,o={};Object.keys(I).forEach(function(k){o[I[k].nom]=(I[k].off||[]).slice().sort().join(',')});return o})()")
        allv = p.locator("[data-all='vol']")
        ok("ligne « Toutes les classes » présente et cochée", await allv.count() == 1 and await allv.is_checked())
        await allv.uncheck(); await p.wait_for_timeout(700)
        o = await off(); ok("Volley retiré des 3 classes", all("vol" in v.split(",") for k, v in o.items() if k in ("2GT1", "TMELEC", "1GT")), o)
        await p.fill("[data-q]", "gt"); await p.wait_for_timeout(200)
        await allv.check(); await p.wait_for_timeout(700)
        o = await off(); ok("filtre « gt » : Volley rendu à 2GT1 et 1GT seulement", "vol" not in o["2GT1"].split(",") and "vol" not in o["1GT"].split(",") and "vol" in o["TMELEC"].split(","), o)
        await p.fill("[data-q]", ""); await p.wait_for_timeout(200)
        ok("case « Toutes les classes » à moitié (indéterminée)", await allv.evaluate("e=>e.indeterminate"))
        row = p.locator("tbody tr:has-text('TMELEC') [data-row]")
        ok("colonne « Toutes » de TMELEC à moitié", await row.evaluate("e=>e.indeterminate"))
        await row.check(); await p.wait_for_timeout(700)
        o = await off(); ok("TMELEC : toutes les activités cochées", o["TMELEC"] == "", o)
        await p.reload(); await p.wait_for_timeout(3000)
        ok("après rechargement : TMELEC Volley coché", await p.locator("tbody tr:has-text('TMELEC') [data-act='vol']").is_checked())
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
