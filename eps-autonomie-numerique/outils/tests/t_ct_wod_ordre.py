# Cross-training (15/12/2026) : « Créer un WOD », onglet 4 « Mon WOD » : glisser ⠿ pour remettre les exercices en ordre.
# python3 t_ct_wod_ordre.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8867", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8867/eps-autonomie-numerique/crosstraining/"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 900, "height": 1100}, has_touch=True); await c.add_init_script("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(2500)
        ids = await p.evaluate("""(()=>{ const E=S.fiches.exercices; S.lecon=Object.assign(nouvelleLecon(),{titre:'Ordre',theme:'C',format:'circuit',items:[0,1,2].map(i=>({exId:E[i].id,niv:1,qte:5}))}); sauver(); aller('lecon'); return S.lecon.items.map(x=>x.exId); })()""")
        await p.wait_for_timeout(600); await p.evaluate("try{EPSLC.close()}catch(e){document.querySelectorAll('.epst-dock').forEach(x=>x.remove())}"); await p.wait_for_timeout(300)
        n = await p.evaluate("document.querySelectorAll('#wod .wlig [data-grip]').length")
        ok("onglet 4 : une poignée ⠿ par exercice", n == 3, n)
        g = p.locator("#wod .wlig [data-grip]"); await p.evaluate("document.querySelector('#wod').scrollIntoView({block:'center'})"); await p.wait_for_timeout(200); a = await g.nth(0).bounding_box(); z = await g.nth(2).bounding_box()
        await p.mouse.move(a["x"] + 10, a["y"] + 10); await p.mouse.down(); await p.mouse.move(z["x"] + 10, a["y"] + 40, steps=4); await p.mouse.move(z["x"] + 10, z["y"] + z["height"] - 2, steps=6); await p.mouse.up(); await p.wait_for_timeout(500)
        now = await p.evaluate("S.lecon.items.map(x=>x.exId)")
        ok("le 1er exercice glissé à la fin : ordre 2, 3, 1", now == [ids[1], ids[2], ids[0]], [ids, now])
        saved = await p.evaluate("JSON.stringify(S.fiches.lecon||S.lecon).includes('%s')" % ids[0])
        ok("ordre enregistré (tableau et onglet 3 dans le même ordre)", await p.evaluate("[...document.querySelectorAll('#vue .item .nom b')].map(b=>b.innerText.replace(/^\\d+\\. /,'')).join('|')==S.lecon.items.map(it=>exParId(it.exId).en).join('|')"))
        await p.evaluate("document.querySelector('#wod').scrollIntoView({block:'center'})"); await p.wait_for_timeout(200); a = await g.nth(2).bounding_box(); z = await g.nth(0).bounding_box()
        await p.mouse.move(a["x"] + 10, a["y"] + 10); await p.mouse.down(); await p.mouse.move(z["x"] + 10, z["y"] - 2, steps=8); await p.mouse.up(); await p.wait_for_timeout(500)
        ok("le dernier remonté en tête : ordre 1, 2, 3", await p.evaluate("S.lecon.items.map(x=>x.exId)") == [ids[0], ids[1], ids[2]])
        await p.evaluate("S.lecon.items.length=1; aller('lecon')"); await p.wait_for_timeout(400)
        ok("un seul exercice : pas de poignée", await p.evaluate("document.querySelectorAll('#wod [data-grip]').length") == 0)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); sys.exit(0 if all(res) else 1)
asyncio.run(main())
