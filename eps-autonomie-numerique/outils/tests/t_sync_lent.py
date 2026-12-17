# 🔄 avec un script commun lent ou en panne (02/12/2026, capture de l'enseignant : « ⚠ Données non échangées (connexion ?) · appli à jour ») :
# un script qui met plusieurs secondes à répondre ne doit plus passer pour une panne ; une vraie panne ouvre une fenêtre qui dit pourquoi.
# python3 t_sync_lent.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8832", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8832/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
def ctl(q=""): return json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?" + q).read())
TOAST = "[].map.call(document.querySelectorAll('div'),function(d){return d.textContent}).filter(function(t){return /Tout est à jour|Données non échangées/.test(t)&&t.length<120}).join('|')"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        ctl("reset=1&delay=0&down=0"); await p.goto(B); await p.wait_for_timeout(5000)
        ctl("delay=1.5")  # chaque appel met 1,5 s : l échange complet dépasse les 8 s d avant
        await p.evaluate("window._T=[];new MutationObserver(function(m){m.forEach(function(x){x.addedNodes.forEach(function(n){if(n.nodeType===1&&n.textContent&&n.textContent.length<200){window._T.push(n.textContent);sessionStorage.setItem('tT',(sessionStorage.getItem('tT')||'')+'|'+n.textContent)}})})}).observe(document.body,{childList:true})")
        t0 = time.time(); await p.evaluate("document.getElementById('eps-upd').click()"); await p.wait_for_timeout(9500)
        # 17/12/2026 : plus de bandeau « répond lentement » (demande de l'enseignant), 🔄 reste grisé jusqu'à la fin
        ok("script lent : pas de message « répond lentement »", "répond lentement" not in await p.evaluate("document.body.innerText"))
        for _ in range(120):
            t = await p.evaluate(TOAST)
            if t: break
            await p.wait_for_timeout(500)
        print("durée de l'échange (1,5 s par appel) :", round(time.time() - t0, 1), "s")
        h = await p.evaluate("sessionStorage.getItem('tT')||''")
        # « à jour » : soit le message, soit la nouvelle version de l'appli installée tout de suite après l'échange réussi (rechargement)
        ok("script lent : échange réussi (« Tout est à jour » ou nouvelle version installée), jamais « non échangées »", ("Tout est à jour" in (t or h) or await p.evaluate("typeof window._T==='undefined'")) and "non échangées" not in h, (t, h[-300:]))
        await p.wait_for_timeout(3000); ctl("delay=0&down=1")
        await p.evaluate("document.getElementById('eps-upd').click()")
        for _ in range(60):
            d = await p.evaluate("document.body.innerText")
            if "Pas de réponse du script" in d or "répond maintenant" in d: break
            await p.wait_for_timeout(1000)
        ok("script en panne : fenêtre « Données non échangées » avec la raison et « Réessayer »", "Données non échangées" in d and "Pas de réponse du script" in d and "Réessayer" in d, d[-300:])
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
sys.exit(0 if r else 1)
