# ☀ Test du matin (11/12/2026, audit g26 : « un test de 3 minutes avant les cours ») : l'accueil et chaque appli d'activité, côté élève
# (choix de la classe) et côté enseignant (🧭 Leçons : encadré « Leçon du jour »), tablette 1024 × 768 : erreurs de page, boîtes du
# navigateur, encadré commun présent, version du service worker lisible. python3 t_matin.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, re
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8893", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8893/eps-autonomie-numerique/"
APPS = ["volley", "badminton", "basket", "biathlon", "handball", "ultimate", "danse", "escalade", "relais", "step", "acrosport", "crosstraining", "ccf"]
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:['Lina MARTIN','Noah PETIT','Zoé DURAND','Adam LEROY'],u:1}},pend:{},since:0}))}catch(e){}"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');localStorage.setItem('eps.console.ask','0')}catch(e){}"
async def main():
    out = []; t0 = time.time()
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        sw = open(ROOT + "/sw.js", encoding="utf8").read(); ok("version du service worker lisible", re.search(r"eps-core-v\d+", sw), "")
        for who in ("eleve", "prof"):
            for a in [""] + APPS:
                c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}, has_touch=True, is_mobile=True)
                await c.add_init_script(SEED + (TEACH if who == "prof" else ""))
                await c.route("**/script.google.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body="/**/"))
                p = await c.new_page(); errs = []; dlg = []
                p.on("pageerror", lambda x: errs.append(str(x)[:160])); p.on("dialog", lambda d: (dlg.append(d.message[:60]), asyncio.ensure_future(d.dismiss())))
                url = B + a + ("/?ouvrir=lec&cls=2GT1%20TEST" if (a and who == "prof") else ("/" if a else ""))
                try:
                    await p.goto(url, timeout=30000); await p.wait_for_timeout(3500)
                    extra = ""
                    if a and who == "prof": extra = await p.evaluate("!!(document.querySelector('[data-ltop],#ctLj'))")
                    if a and who == "eleve": extra = await p.evaluate("!!document.querySelector('.epsg') || document.body.innerText.length>50")
                except Exception as e: errs.append("ouverture : " + str(e)[:120]); extra = False
                nm = (a or "accueil") + " · " + who
                ok(nm + " : aucune erreur de page", not errs, errs[:2]); ok(nm + " : aucune boîte du navigateur", not dlg, dlg[:2])
                if a: ok(nm + (" : encadré « Leçon du jour »" if who == "prof" else " : écran élève affiché"), extra, "")
                await c.close()
        await b.close()
    srv.terminate()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:200]) for o in out))
    print("%d contrôles, %d échecs, %.0f s" % (len(out), sum(1 for o in out if not o[1]), time.time() - t0))
asyncio.run(main())
