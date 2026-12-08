# ⋯ Téléphone : outils peu utilisés de la barre (📣 🔍 🔆 📖) rangés dans « ⋯ » sous 600 px ; rien ne change au-delà (05/12/2026)
# python3 t_tel_plus.py <racine du dépôt> [applis]
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; APPS = (sys.argv[2] if len(sys.argv) > 2 else "escalade,volley,relais,ccf").split(",")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8893", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for W, H, tel in ((390, 844, True), (1280, 800, False)):
            c = await b.new_context(service_workers="block", viewport={"width": W, "height": H}, has_touch=tel, is_mobile=tel); await c.add_init_script(INIT)
            p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
            for a in APPS:
                await p.goto("http://localhost:8893/eps-autonomie-numerique/%s/" % a); await p.wait_for_timeout(4000)
                more = await p.locator("#eps-more").is_visible(); find = await p.locator("#eps-find").is_visible()
                if not tel:
                    bar1 = await p.locator(".eps-1b [data-1more]").count() > 0  # 07/12/2026 : barre unique → les outils sont derrière son « ⋯ »
                    ok("%s · %d px : outils visibles ou rangés dans la barre unique, pas de ⋯ de téléphone" % (a, W), (find or bar1) and not more, (find, bar1, more)); continue
                one = await p.locator(".eps-1b [data-1more]").is_visible()  # 08/12/2026 : même barre unique sur téléphone
                ok("%s · téléphone : un seul ⋯ visible, 🔍 rangé, rien ne dépasse" % a, one != more and not find and await p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (one, more, find))
                M = "#eps-1pop button" if one else ".eps-more-ov [role=menuitem]"; await p.click(".eps-1b [data-1more]" if one else "#eps-more"); await p.wait_for_timeout(300)
                items = await p.locator(M).all_inner_texts()
                ok("%s · téléphone : la fenêtre ⋯ liste les outils" % a, any("Rechercher" in x for x in items), items)
                await p.locator(M + ":has-text('Rechercher')").click(); await p.wait_for_timeout(600)
                ok("%s · téléphone : « Rechercher » ouvre la recherche" % a, await p.evaluate("!!document.querySelector('input[type=search],#eps-find-in,.eps-find input,[data-find] input')") or await p.evaluate("[...document.querySelectorAll('input')].some(function(i){return i.offsetParent&&/recherch|élève|leçon/i.test(i.placeholder||'')})"))
            ok("aucune erreur de page (%d px)" % W, not errs, errs); await c.close()
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
