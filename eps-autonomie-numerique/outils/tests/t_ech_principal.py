# ⭐ Échauffement principal du Volley (14/12/2026) : rangé dans la banque, repris dans les fiches, schémas, réapplicable
# python3 t_ech_principal.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8877", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8877/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
OLD = "Mobilisation articulaire, puis courses Temps I et Temps II, puis routines avec ballon (schémas dans l'appli)."
F = {"app-volley-l1": {"id": "app-volley-l1", "seq": "Volley-ball", "num": "1", "titre": "Découverte", "statut": "ok", "val": 1, "ech": OLD, "src": "appli", "sits": [{}], "cr": 1000, "u": 1000},
     "perso": {"id": "perso", "seq": "Volley-ball", "num": "2", "titre": "Perso", "statut": "ok", "val": 1, "ech": "Mon échauffement à moi", "sits": [{}], "cr": 1001, "u": 1001}}
SEED = ("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!sessionStorage.getItem('k')){localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:%s,pend:{},since:0}));sessionStorage.setItem('k','1')}}catch(e){}") % json.dumps(F)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 900}); await c.add_init_script(SEED)
        p = await c.new_page(); p.set_default_timeout(6000); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "volley/"); await p.wait_for_timeout(4500)
        await p.evaluate("EPSLC.open('lec')"); await p.wait_for_timeout(1200)
        M = await p.evaluate("(JSON.parse(localStorage.getItem('eps.console.v1')||'{\"items\":{}}').items||{})['bqe|main|volley']||null")
        ok("rangé dans la banque comme échauffement principal", M and M.get("main") and "Mobilisation articulaire" in M["t"] and "Temps I" in M["t"] and "ballon" in M["t"], M)
        ok("avec les deux schémas (courses Temps I et II)", M and M.get("imgs") == ["url:volley/echauffement-temps1.webp", "url:volley/echauffement-temps2.webp"], M and M.get("imgs"))
        L = await p.evaluate("JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items")
        ok("la fiche reprise de l'appli (texte d'origine) reçoit l'échauffement principal", "Remobilisation avec ballon" in L["app-volley-l1"]["ech"] and L["app-volley-l1"].get("echImg") == "url:volley/echauffement-temps1.webp" and L["app-volley-l1"].get("echImgs") == ["url:volley/echauffement-temps2.webp"], L["app-volley-l1"])
        ok("ma fiche personnelle n'est pas touchée", L["perso"]["ech"] == "Mon échauffement à moi" and not L["perso"].get("echImg"), L["perso"])
        await p.evaluate("EPSLC.open('edit','app-volley-l1')"); await p.wait_for_timeout(900)
        t = await p.evaluate("document.querySelector('.lc-body').innerText")
        ok("éditeur : « C'est mon échauffement principal »", "C'est mon échauffement principal" in t, t[:100])
        im = await p.evaluate("[].map.call(document.querySelectorAll('.lc-body img.lc-img'),function(i){return [i.getAttribute('src'),i.complete&&i.naturalWidth>0]})")
        ok("éditeur : les deux schémas s'affichent", len(im) >= 2 and all("echauffement-temps" in a and bb for a, bb in im[:2]), im)
        await p.evaluate("EPSLC.open('edit','perso')"); await p.wait_for_timeout(900)
        ok("fiche personnelle : bouton « Mon échauffement principal » proposé", await p.evaluate("!!document.querySelector('[data-echmain=use]')&&!!document.querySelector('[data-echmain=set]')"))
        await p.evaluate("document.querySelector('[data-echmain=use]').click()"); await p.wait_for_timeout(700)
        L = await p.evaluate("JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items")
        ok("un appui : l'échauffement principal (texte et schémas) remplace le sien", "Mobilisation articulaire" in L["perso"]["ech"] and L["perso"].get("echImgs") == ["url:volley/echauffement-temps2.webp"], L["perso"])
        await p.evaluate("document.querySelector('[data-echbq]').click()"); await p.wait_for_timeout(900)
        et = await p.evaluate("(document.querySelector('.lc-bqm')||{}).innerText||''")
        ok("banque d'échauffements : le principal en premier, avec ses schémas", et.find("Mon échauffement principal") >= 0 and et.find("Mon échauffement principal") < et.find("Type") and "2 schémas" in et, et[:200])
        await p.evaluate("document.querySelector('[data-bqx]').click()")
        # nouvelle fiche
        nid = await p.evaluate("(function(){var l=EPSLC.lecNew({});return l&&l.id||''})()"); await p.wait_for_timeout(500)
        L = await p.evaluate("JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items")
        nl = [v for k, v in L.items() if k not in ("app-volley-l1", "perso") and not v.get("del") and v.get("seq") == "Volley-ball"] if isinstance(L, dict) else []
        ok("nouvelle fiche de leçon : échauffement principal d'office", any("Remobilisation avec ballon" in v.get("ech", "") and v.get("echImg") for v in nl), [v.get("ech", "")[:30] for v in nl])
        # changer son principal
        await p.evaluate("EPSLC.open('edit','perso')"); await p.wait_for_timeout(700)
        await p.evaluate("(function(){var t=document.querySelector('[data-f=ech]');t.value='Mon nouvel échauffement';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))})()"); await p.wait_for_timeout(600)
        await p.evaluate("document.querySelector('[data-echmain=set]').click()"); await p.wait_for_timeout(700)
        M2 = await p.evaluate("(JSON.parse(localStorage.getItem('eps.console.v1')).items||{})['bqe|main|volley']")
        ok("« En faire mon principal » remplace l'échauffement principal", M2 and "Mon nouvel échauffement" in M2["t"], M2)
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d / %d" % (sum(R), len(R))); sys.exit(0 if all(R) else 1)
