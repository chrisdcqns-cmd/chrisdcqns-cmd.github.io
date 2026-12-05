# ↩ Bandeau « Annuler » après une suppression qui passe par la corbeille (EPSD.trash.keep) : la leçon revient (05/12/2026)
# python3 t_annuler.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8892", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto("http://localhost:8892/eps-autonomie-numerique/escalade/"); await p.wait_for_timeout(3500)
        K = "eps.lecons.escalade.v1"
        await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)||'{\"items\":{},\"pend\":{},\"since\":0}');V.items.tst={id:'tst',titre:'Leçon test annuler',u:Date.now()};localStorage.setItem(K,JSON.stringify(V));EPSD.trash.keep({type:'Fiche de leçon',label:'Leçon test annuler',items:[{key:K,id:'tst'}]});V=JSON.parse(localStorage.getItem(K));V.items.tst={id:'tst',del:1,u:Date.now()+5};localStorage.setItem(K,JSON.stringify(V))})('%s')" % K)
        await p.wait_for_timeout(300)
        ok("bandeau « ↩ Annuler » affiché après la suppression", await p.locator("#eps-undo").is_visible() and "Leçon test annuler" in await p.locator("#eps-undo").inner_text())
        await p.click("#eps-undo button"); await p.wait_for_timeout(600)
        ok("la leçon est rétablie", await p.evaluate("(function(){var o=JSON.parse(localStorage.getItem('%s')).items.tst;return !!o&&!o.del&&o.titre==='Leçon test annuler'})()" % K))
        ok("elle n'est plus dans la corbeille", not await p.evaluate("EPSD.trash.list().some(function(x){return x.label==='Leçon test annuler'})"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
