# 📲 CCF lancé → tablettes des élèves (14/12/2026, remarque de l'enseignant : « je ne vois pas le CCF que j'ai lancé sur les applications des élèves ») :
#   classe réunie (TMELEC + TTBMA = TPRO) ; tablette élève déjà sur « Choisis ta classe » : la classe apparaît et la tablette s'y place toute seule
#   (signal « Préparer les tablettes » arrivé avant les données) ; tablette restée sur une classe d'origine (TMELEC) : passe sur TPRO.
# python3 t_ccf_eleves_ouverture.py <racine du dépôt>      (faux script, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, urllib.request
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "mockgs.py")]); time.sleep(1.5)
B = "http://localhost:8863/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
L = {"items": {"lst|TMELEC": {"id": "lst|TMELEC", "nom": "TMELEC", "el": ["Chloé CARON", "David DUPONT"], "ts": 1}, "lst|TTBMA": {"id": "lst|TTBMA", "nom": "TTBMA", "el": ["Emma ESTEVE", "Farid FAURE"], "ts": 1}}, "pend": {}, "app": {}}
SEED = "try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));"

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
        cp = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cp.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await ce.add_init_script(SEED + "}catch(e){}")
        ce2 = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await ce2.add_init_script(SEED + "if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('ccf.e',JSON.stringify({cls:'lst|TMELEC',act:'esc',team:'',tab:'pra'}))}}catch(e){}")
        p = await cp.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append("P " + str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("E " + str(x)[:200])); await e.goto(B + "ccf/"); await e.wait_for_timeout(3000)
        e2 = await ce2.new_page(); e2.on("pageerror", lambda x: errs.append("E2 " + str(x)[:200])); await e2.goto(B + "ccf/"); await e2.wait_for_timeout(3000)
        g0 = await e.evaluate("[].map.call(document.querySelectorAll('.epsg button'),b=>b.innerText).join('|')")
        ok("tablette élève sur « Choisis ta classe », aucun CCF ouvert : pas de TPRO", "TPRO" not in g0, g0)
        # l'enseignant réunit les classes, forme les cordées, lance le CCF (ouverture + « Préparer les tablettes »)
        await p.evaluate("put('cg:t',{id:'cg|t',act:'esc',nom:'TPRO',parts:['lst|TMELEC','lst|TTBMA']});T.act='esc';T.cls='cg|t';T.view='suivi';saveT();sesPut('esc','cg|t',S=>{S.voie='pro';S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('cg|t')).map(x=>x.k),g:''}]});ccfSend()")
        t0 = time.time(); vu = False
        for i in range(45):
            await e.wait_for_timeout(1000)
            st = await e.evaluate("({c:E.cls,a:E.act,g:!!document.querySelector('.epsg'),t:document.getElementById('m').innerText.slice(0,200)})")
            if st["c"] == "cg|t" and not st["g"]: vu = True; break
        d1 = time.time() - t0
        ok("tablette élève : TPRO apparaît et la tablette s'y place toute seule (%.0f s)" % d1, vu and d1 < 40, st)
        tx = await e.evaluate("document.getElementById('m').innerText")
        ok("la tablette élève affiche l'épreuve du CCF d'escalade (Ma cordée)", "Ma cordée" in tx or "Épreuve" in tx, tx[:300])
        vu2 = False
        for i in range(30):
            st2 = await e2.evaluate("({c:E.cls,t:document.getElementById('m').innerText.slice(0,200)})")
            if st2["c"] == "cg|t": vu2 = True; break
            await e2.wait_for_timeout(1000)
        ok("tablette restée sur TMELEC (classe d'origine) : passe sur TPRO, CCF ouvert", vu2 and "pas ouvert" not in st2["t"], st2)
        ok("aucune erreur de page", not errs, errs[:4])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
sys.exit(rc)
