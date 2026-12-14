# 🧭 Tour d'ergonomie (14/12/2026, demande de l'enseignant : « simplifier et rendre la chose plus agréable ») — tablette en portrait (686 px) :
# outils de l'évaluation finale derrière « ⋯ Outils », « Adapter une consigne » replié, objectif de la trame sous le résumé.
# python3 t_ergonomie.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8897", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8897/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(x)[:300]), flush=True)
VIS = "(function(s){var e=document.querySelector(s);return !!(e&&e.getClientRects().length)})"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1100}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B + "escalade/"); await p.wait_for_timeout(3500)
        await p.click('.eps-1b .epst-nav.in-bar>button[data-t="eval"]'); await p.wait_for_timeout(700)
        await p.click('.epst-tb>button.seg:nth-of-type(2)'); await p.wait_for_timeout(900)
        a = [await p.evaluate(VIS + "('.epse-oxb')"), await p.evaluate(VIS + "('.epse-sub [data-tab=grille]')"), await p.evaluate(VIS + "('.epse-seg')")]
        await p.click(".epse-oxb"); await p.wait_for_timeout(300)
        a2 = [await p.evaluate(VIS + "('.epse-sub [data-tab=grille]')"), await p.evaluate("!!document.querySelector('.epse-sub.epse-open')")]
        await p.click(".epse-oxb"); await p.wait_for_timeout(300)
        ok("Évaluation finale : outils rangés derrière « ⋯ Outils », un appui les montre", a == [True, False, True] and a2 == [True, True] and not await p.evaluate(VIS + "('.epse-sub [data-tab=grille]')"), [a, a2])
        # 👥 bande d'élèves : élève en cours + « Tous les élèves » ; la fenêtre montre tous les prénoms d'un coup, un appui = l'élève
        await p.evaluate("""(function(){var V=JSON.parse(localStorage.getItem('eps.lists.v1')||'{"items":{},"pend":{}}');V.items=V.items||{};V.items['lst|terg']={id:'lst|terg',nom:'TERGO',el:['Zoé ZIDANE','Alice AZERTY','Marc MARTIN','Bruno BERNARD'],ts:Date.now()};localStorage.setItem('eps.lists.v1',JSON.stringify(V))})()""")
        await p.reload(); await p.wait_for_timeout(3500)
        await p.click('.eps-1b .epst-nav.in-bar>button[data-t="eval"]'); await p.wait_for_timeout(700)
        await p.click('.epst-tb>button.seg:nth-of-type(2)'); await p.wait_for_timeout(900)
        v = await p.evaluate("[document.querySelectorAll('.epse-col .epse-li').length, [].filter.call(document.querySelectorAll('.epse-col .epse-li'),function(x){return x.getClientRects().length}).length, !!document.querySelector('.epse-chx')&&document.querySelector('.epse-chx').getClientRects().length>0]")
        if v[0]:
            await p.click(".epse-chx"); await p.wait_for_timeout(300)
            n = await p.evaluate("document.querySelectorAll('.epse-pk [data-i]').length")
            await p.click(".epse-pk [data-i]:not(.on) >> nth=0"); await p.wait_for_timeout(500)
            w = await p.evaluate("[!document.querySelector('.epse-pk'), (document.querySelector('.epse-col .epse-li.on')||{}).getAttribute&&document.querySelector('.epse-col .epse-li.on').dataset.el]")
            ok("Évaluation : un seul élève affiché, « Tous les élèves » ouvre la fenêtre des prénoms, un appui choisit l'élève", v[1] == 1 and v[2] and n == v[0] and w[0] and w[1] != "0", [v, n, w])
        else: ok("Évaluation : bande d'élèves présente", False, v)
        await p.click('.eps-1b .epst-nav.in-bar>button[data-t="bib"]'); await p.wait_for_timeout(700)
        d = [await p.evaluate(VIS + "('.epst-adh')"), await p.evaluate(VIS + "('#epst-src')")]
        await p.click(".epst-adh"); await p.wait_for_timeout(200)
        ok("Situations : « Adapter une consigne » replié, un appui l'ouvre", d == [True, False] and await p.evaluate(VIS + "('#epst-src')"), d)
        await p.goto(B + "volley/"); await p.wait_for_timeout(3500)
        await p.click('.eps-1b .epst-nav.in-bar>button[data-t="seq"]'); await p.wait_for_timeout(500)
        await p.click('.epst-tb>button.seg:nth-of-type(2)'); await p.wait_for_timeout(900)
        t = await p.evaluate("[!!document.querySelector('.lc-tr .lc-tro')&&document.querySelector('.lc-tr .lc-tro').getClientRects().length>0, [].some.call(document.querySelectorAll('.lc-tr .lc-tob'),function(x){return x.getClientRects().length>0})]")
        ok("Trame en portrait : objectif sous le résumé, colonne Objectif masquée", t == [True, False], t)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    n = sum(1 for r in res if r[1]); print(f"{n} / {len(res)}"); sys.exit(0 if n == len(res) else 1)
asyncio.run(main())
