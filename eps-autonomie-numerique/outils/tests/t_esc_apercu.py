# Escalade : « 👁 Voir l'écran de l'élève (saisie d'une grimpe) » arrive sur la classe fictive, jamais sur une vraie classe (29/11/2026),
# même quand la tablette a une leçon du jour d'une vraie classe et que la classe fictive a déjà la sienne. python3 t_esc_apercu.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8858", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8858/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else " → " + str(d)[:300]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        async def lent(r):
            if "apercu" in (r.request.frame.url if r.request.frame else ""): await asyncio.sleep(5)
            await r.continue_()
        await c.route("**/eps-home.js", lent)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1200)
        await p.evaluate("(function(){var L=JSON.parse(localStorage.getItem('eps.lists.v1'));Object.keys(L.items).forEach(function(k){var o=L.items[k];if(o&&o.demo){o.off=['esc'];o.man=1}});localStorage.setItem('eps.lists.v1',JSON.stringify(L))})()")
        for essai in (1, 2):   # 2e passage : la classe fictive a déjà sa leçon du jour
            await p.goto(B + "escalade/"); await p.wait_for_timeout(4500)
            await p.evaluate("(function(){var k=CL.find(function(c){return c.nom==='" + CL + "'});activate(k.id);CF.sel=k.id;save();S.le=clone(CF.sea);render()})()"); await p.wait_for_timeout(400)
            await p.evaluate("apercuEl()"); await p.wait_for_timeout(14000)
            fr = [f for f in p.frames if "apercu=1" in f.url][0]
            r = await fr.evaluate("[(cls()||{}).nom, S.t, document.body.innerText.indexOf('Lina')>=0]")
            ok("passage %d : aperçu sur la classe fictive, écran de saisie %s" % (essai, r), r[0] and r[0].startswith("DÉMO") and not r[2], r)
            reel = await p.evaluate("((JSON.parse(localStorage.getItem('escalade.cf')||'{}').sea)||{}).cl")
            k = await p.evaluate("CL.find(function(c){return c.nom==='" + CL + "'}).id")
            ok("passage %d : la leçon de la tablette reste celle de la vraie classe" % essai, str(reel) == str(k), [reel, k])
        await p.screenshot(path="/tmp/t/esc-apercu.png")
        await b.close()
    srv.terminate(); print("%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
