# 🔤 Suivi et compétences : élèves triés par prénom ou par nom (« NOM Prénom » comme Pronote) dans le Conseil de classe et le carnet (06/12/2026)
# python3 t_tri_eleves.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8889", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
LS = {"items": {"c1": {"id": "c1", "nom": "2GT1", "el": ["Zoé ALBERT", "Adam ZOLA", "Marie DUPONT"], "u": 1}}, "pend": {}, "since": 0}
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1440, "height": 900})
        await c.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.lists.v1',%s)}" % json.dumps(json.dumps(LS)))
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("http://localhost:8889/eps-autonomie-numerique/referentiel/"); await p.wait_for_timeout(3000)
        await p.evaluate("(function(){var b=[...document.querySelectorAll('#nav button,#nav a,[data-tab]')].filter(function(x){return /Conseil de classe/.test(x.textContent)})[0];if(b)b.click()})()"); await p.wait_for_timeout(800)
        sel = await p.evaluate("(function(){var s=[...document.querySelectorAll('select')].filter(function(x){return [...x.options].some(function(o){return /2GT1/.test(o.text)})})[0];if(s){var o=[...s.options].filter(function(o){return /2GT1/.test(o.text)})[0];s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}));return 1}var b=[...document.querySelectorAll('button')].filter(function(x){return x.textContent.trim()==='2GT1'})[0];if(b){b.click();return 2}return 0})()")
        await p.wait_for_timeout(800)
        names = lambda: p.evaluate("[...document.querySelectorAll('textarea[data-apt]')].map(function(t){return t.getAttribute('aria-label').replace('Appréciation de ','')}).filter(function(x){return x!=='la classe'})")
        n0 = await names()
        ok("Conseil de classe : tri par prénom par défaut", n0 == ["Adam ZOLA", "Marie DUPONT", "Zoé ALBERT"], (sel, n0))
        await p.click("[data-elord=nom]"); await p.wait_for_timeout(500)
        n1 = await names()
        ok("Conseil de classe : tri par nom, « NOM Prénom »", n1 == ["ALBERT Zoé", "DUPONT Marie", "ZOLA Adam"], n1)
        await p.reload(); await p.wait_for_timeout(2500)
        ok("choix gardé après rechargement", (await names()) in (n1, []) and await p.evaluate("localStorage.getItem('eps.ordEl')") == "nom")
        await p.click("[data-elord=prenom]"); await p.wait_for_timeout(500)
        ok("retour au tri par prénom", (await names()) in (n0, []))
        await p.evaluate("(function(){var b=[...document.querySelectorAll('#nav button,#nav a,[data-tab]')].filter(function(x){return /Carnet de notes/.test(x.textContent)})[0];if(b)b.click()})()"); await p.wait_for_timeout(800)
        ok("carnet : choix « Trier : Prénom | Nom » présent", await p.locator("#pg [data-elord=nom]").count() >= 1)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
