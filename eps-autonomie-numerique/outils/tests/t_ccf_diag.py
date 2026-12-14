# 🩺 CCF : écran « Choisis ta classe » vide + contrôle d'envoi (14/12/2026, remarque de l'enseignant : « je ne vois toujours pas les classes pour les élèves »)
#   élève : l'écran vide dit ce que la tablette a reçu et propose « 🔄 Actualiser » (partage injoignable, aucun CCF ouvert, CCF reçu) ;
#   enseignant : Suivi → « 🩺 Vérifier l'envoi » dit si le script de partage a bien reçu le CCF.
# python3 t_ccf_diag.py <racine du dépôt>      (faux script, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, urllib.request
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8864", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "mockgs.py")]); time.sleep(1.5)
B = "http://localhost:8864/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
L = {"items": {"lst|TMELEC": {"id": "lst|TMELEC", "nom": "TMELEC", "el": ["Chloé CARON", "David DUPONT"], "ts": 1}, "lst|TTBMA": {"id": "lst|TTBMA", "nom": "TTBMA", "el": ["Emma ESTEVE", "Farid FAURE"], "ts": 1}}, "pend": {}, "app": {}}
SEED = "try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));"
def ctl(q): return urllib.request.urlopen("http://127.0.0.1:8899/ctl?" + q).read()

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        ctl("reset=1&fail=0&old=0&nochk=0&down=0")
        cp = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cp.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await ce.add_init_script(SEED + "}catch(e){}")
        p = await cp.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append("P " + str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("E " + str(x)[:200])); await e.goto(B + "ccf/"); await e.wait_for_timeout(3000)
        gt = lambda: e.evaluate("(document.querySelector('.epsg-empty')||{innerText:''}).innerText")
        t0 = await gt()
        ok("écran vide : la tablette dit ce qu'elle a reçu", "Sur cette tablette" in t0 and "CCF reçu" in t0, t0)
        ok("écran vide : bouton « 🔄 Actualiser »", await e.evaluate("!![].find.call(document.querySelectorAll('.epsg button'),b=>/Actualiser/.test(b.innerText))"))
        await e.evaluate("[].find.call(document.querySelectorAll('.epsg button'),b=>/Actualiser/.test(b.innerText)).click()"); await e.wait_for_timeout(5000)
        t1 = await gt(); ok("🔄 sur un partage qui répond, sans CCF ouvert : le dit clairement", "aucun CCF ouvert reçu" in t1, t1)
        ctl("down=1")
        await e.evaluate("[].find.call(document.querySelectorAll('.epsg button'),b=>/Actualiser/.test(b.innerText)).click()"); await e.wait_for_timeout(17000)
        t2 = await gt(); ok("🔄 partage injoignable : le dit", "ne répond pas" in t2, t2)
        ctl("down=0")
        # l'enseignant ouvre le CCF et vérifie l'envoi
        await p.evaluate("put('cg:t',{id:'cg|t',act:'esc',nom:'TPRO',parts:['lst|TMELEC','lst|TTBMA']});T.act='esc';T.cls='cg|t';T.view='suivi';saveT();sesPut('esc','cg|t',S=>{S.voie='pro';S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('cg|t')).map(x=>x.k),g:''}]});ccfSend();render()")
        await p.wait_for_timeout(2500)
        ok("Suivi : bouton « 🩺 Vérifier l'envoi »", await p.evaluate("!![].find.call(document.querySelectorAll('button'),b=>/Vérifier l.envoi/.test(b.innerText))"))
        await p.evaluate("[].find.call(document.querySelectorAll('button'),b=>/Vérifier l.envoi/.test(b.innerText)).click()")
        r = ""
        for i in range(30):
            await p.wait_for_timeout(1000); r = await p.evaluate("(document.querySelector('.svr')||{innerText:''}).innerText")
            if "✅" in r or "⚠" in r: break
        ok("Suivi : « le serveur a bien reçu le CCF »", "✅ Le serveur a bien reçu" in r, r)
        # le serveur ne répond plus : le contrôle le dit
        ctl("down=1")
        await p.evaluate("[].find.call(document.querySelectorAll('button'),b=>/Vérifier l.envoi/.test(b.innerText)).click()")
        r2 = ""
        for i in range(40):
            await p.wait_for_timeout(1000); r2 = await p.evaluate("(document.querySelector('.svr')||{innerText:''}).innerText")
            if "⚠" in r2: break
        ok("Suivi : serveur injoignable signalé", "⚠" in r2, r2)
        ctl("down=0")
        # côté élève : le CCF arrive
        vu = False
        for i in range(40):
            await e.wait_for_timeout(1000)
            if await e.evaluate("E.cls==='cg|t'&&!document.querySelector('.epsg')"): vu = True; break
        ok("tablette élève : le CCF arrive toujours", vu)
        ok("aucune erreur de page", not errs, errs[:4])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
sys.exit(rc)
