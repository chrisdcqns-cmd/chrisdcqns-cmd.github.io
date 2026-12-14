# ✎ CCF escalade : modifier après coup projets et grimpes depuis le Suivi (14/12/2026). python3 t_ccf_suivi_modif.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8870", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8870/eps-autonomie-numerique/"
L = {"items": {"lst|T": {"id": "lst|T", "nom": "TTEST", "el": ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON"], "ts": 1}}, "pend": {}, "app": {}}
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + repr(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1200, "height": 900}, has_touch=True); await c.add_init_script("try{localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        await p.evaluate("""sesPut('esc','lst|T',S=>{S.voie='pro';S.open=true;S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('lst|T')).map(x=>x.k),g:''}]});
          (()=>{const ks=people(clsById('lst|T')).map(x=>x.k),mk=(k,v,z,dg)=>({el:k,voie:v,zone:z,bonus:[],dg,asr:ks[1],cas:ks[2],obs:'',fus:0,done:true,t:Date.now()});
          put('tm:esc:lst|T:q1',{voies:{A:'',B:''},pass:ks.map(k=>mk(k,'A',2,4)).concat(ks.map(k=>mk(k,'B',3,7)))})})();
          T.act='esc';T.cls='lst|T';T.view='suivi';saveT();render()""")
        await p.wait_for_timeout(600)
        n = await p.evaluate("document.querySelectorAll('.svt [data-ed]').length")
        ok("Suivi : colonne « Modifier », ✎ A et ✎ B pour chaque grimpeur", n == 6, n)
        await p.locator(".svt tr[data-k]").nth(0).locator("[data-ed]", has_text="B").tap(); await p.wait_for_timeout(600)
        h = await p.evaluate("({v:T.view,h:(document.querySelector('.gc h3')||{innerText:''}).innerText})")
        ok("✎ B : la carte du grimpeur, voie B, s'ouvre dans la feuille de la cordée", h["v"] == "team" and "voie B" in h["h"], h)
        await p.locator(".gc .zb").nth(1).tap(); await p.wait_for_timeout(300)
        await p.locator(".dgs .dgb").nth(3).tap(); await p.wait_for_timeout(300)
        st = await p.evaluate("(()=>{const q=get('tm:esc:lst|T:q1').pass.find(x=>x.voie==='B'&&x.el===people(clsById('lst|T'))[0].k);return [q.zone,q.dg,q.done]})()")
        ok("passage déjà enregistré : projet et hauteur modifiés après coup", st == [2, 3, True], st)
        await p.evaluate("go(T.backT||'suivi')"); await p.wait_for_timeout(500)
        ok("retour au Suivi", await p.evaluate("T.view") == "suivi")
        ok("aucune erreur de page", not errs, errs[:3])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
