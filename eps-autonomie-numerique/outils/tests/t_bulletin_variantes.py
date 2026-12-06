# ✨ 3 propositions par élève et mots de l'enseignant (demande du 01/12/2026) : trois styles demandés à Claude (équilibrée, méthode et
#   compétences, courte), l'enseignant touche celle qu'il garde ; les quelques mots qu'il a tapés dans la case partent en tête des données
#   (prénom masqué) et sont gardés ; « ✨ Proposer les appréciations » reprend aussi les mots courts au lieu de sauter la case.
# python3 t_bulletin_variantes.py <racine du dépôt>      (classe fictive, Claude simulé)
import asyncio, sys, subprocess, time, json, urllib.parse
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8875", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8875/eps-autonomie-numerique/"
URL = "https://script.google.com/macros/s/TEST/exec"
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');if(!localStorage.getItem('eps.share.v1'))localStorage.setItem('eps.share.v1',JSON.stringify({url:%s,key:'k'}));}catch(e){}" % json.dumps(URL)
CAP = []
V3 = []  # script ancien (aiv 11) : la demande « 3 en une » est refusée, puis 3 demandes comme avant
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(INIT)
        async def route(r):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(r.request.url).query)); body = {"keyOk": True}
            if "ai" in q:
                if q.get("v3") == "1": V3.append(q)
                else: CAP.append(q)
                await asyncio.sleep(0.4); t = q.get("t", "")
                st = "court" if "Courte" in t else "methode" if "Méthode" in t else "equil" if "Équilibrée" in t else "lot"
                body = {"keyOk": True, "aiv": 11, "ai": "Un bon trimestre. [Prénom] progresse avec sérieux (" + st + ")."}
            await r.fulfill(status=200, content_type="application/javascript", body=q.get("callback", "x") + "(" + json.dumps(body) + ")")
        await c.route("https://script.google.com/**", route)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        await p.goto(B + "volley/"); await p.wait_for_timeout(4000)
        await p.evaluate("EPSD.bulletin('DÉMO (fictive)')"); await p.wait_for_timeout(1200)
        i = await p.evaluate("(function(){var b=document.querySelector('#epsbu-w [data-one]');return b?+b.dataset.one:-1})()")
        ok("bouton « ✨ 3 propositions » sur la ligne", i >= 0)
        nom = await p.evaluate("document.querySelector('#epsbu-w [data-t=\"%d\"]').dataset.epsEleve" % i)
        pr = nom.split()[0] if nom else ""
        await p.locator('#epsbu-w textarea[data-t="%d"]' % i).fill("bavardages en début d'année, " + pr + " très bon coach")
        await p.evaluate("document.querySelector('#epsbu-w [data-one=\"%d\"]').click()" % i); await p.wait_for_timeout(300)
        ok("panneau « Claude rédige… » ouvert", await p.evaluate("!!document.querySelector('#epsbu-w [data-vr=\"%d\"] .epsd-vr')" % i))
        await p.wait_for_timeout(2500)
        sty = [q.get("t", "") for q in CAP]
        ok("3 demandes, une par style", len(CAP) == 3 and any("Équilibrée" in t for t in sty) and any("Méthode" in t for t in sty) and any("Courte" in t for t in sty), [t[:120] for t in sty])
        ok("mots de l'enseignant envoyés en tête", all(t.startswith("Éléments d'évaluation") and "MOTS DU PROFESSEUR" in t and "bavardages" in t for t in sty), sty[0][:300])
        ok("script ancien : essai « 3 en une » puis repli", len(V3) >= 1, len(V3))
        ok("prénom jamais envoyé", pr and all(pr not in (q.get("t", "") + q.get("ctx", "")) for q in CAP), sty[0][:300])
        n = await p.evaluate("document.querySelectorAll('#epsbu-w [data-vr=\"%d\"] [data-pick]').length" % i)
        ok("3 propositions à choisir", n == 3, n)
        await p.evaluate("document.querySelector('#epsbu-w [data-vr=\"%d\"] [data-pick=\"1\"]').click()" % i); await p.wait_for_timeout(500)
        v = await p.evaluate("document.querySelector('#epsbu-w [data-t=\"%d\"]').value" % i)
        ok("la proposition choisie remplace la case, prénom remis", "(methode)" in v and pr in v and "[Prénom]" not in v, v)
        ok("panneau refermé, mots gardés et affichés", await p.evaluate("!document.querySelector('#epsbu-w [data-vr=\"%d\"] .epsd-vr')&&/bavardages/.test((document.querySelector('#epsbu-w .epsd-mots')||{}).textContent||'')" % i))
        bu = json.dumps(await p.evaluate("JSON.parse(localStorage.getItem('eps.bul.v1')||'{}')"), ensure_ascii=False)
        ok("enregistré avec les mots (champ m)", "(methode)" in bu and "bavardages" in bu, bu[:300])
        # nouvelle série : les mots gardés repartent même si la case contient une proposition de Claude
        CAP.clear(); await p.evaluate("document.querySelector('#epsbu-w [data-one=\"%d\"]').click()" % i); await p.wait_for_timeout(2500)
        ok("nouvelle série : mots gardés renvoyés", len(CAP) == 3 and all("bavardages" in q.get("t", "") for q in CAP), [q.get("t", "")[:120] for q in CAP])
        await p.evaluate("document.querySelector('#epsbu-w [data-vx]').click()")
        # lot : une case avec quelques mots courts est générée (mots pris en compte), une longue appréciation à moi est gardée
        j = await p.evaluate("(function(){var L=document.querySelectorAll('#epsbu-w [data-one]');return L.length>2?[+L[1].dataset.one,+L[2].dataset.one]:null})()")
        if j:
            await p.locator('#epsbu-w textarea[data-t="%d"]' % j[0]).fill("tenue souvent oubliée")
            long = "Trimestre satisfaisant, appréciation écrite entièrement par le professeur lui-même, à ne jamais remplacer par une proposition de Claude."
            await p.locator('#epsbu-w textarea[data-t="%d"]' % j[1]).fill(long)
            CAP.clear(); await p.evaluate("document.getElementById('bu-go').click()"); await p.wait_for_timeout(5000)
            ok("lot : mots courts repris", any("tenue souvent oubliée" in q.get("t", "") for q in CAP), len(CAP))
            v2 = await p.evaluate("document.querySelector('#epsbu-w [data-t=\"%d\"]').value" % j[1])
            ok("lot : ma longue appréciation n'est pas remplacée", v2 == long, v2)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); print("\n%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
