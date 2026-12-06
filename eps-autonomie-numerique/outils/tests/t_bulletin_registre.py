# 🎓 Registre scolaire des appréciations (04/12/2026, demande de l'enseignant) :
#   - mot sportif dans une proposition de Claude → une seule nouvelle demande, avec les mots interdits nommés ;
#   - voie pro → « semestre » (début imposé, consigne, texte) ; voie générale → « trimestre » et angle « poursuite d'études » ;
#   - avertissement « ⚠ mot sportif » sous la case du Conseil de classe.
# python3 t_bulletin_registre.py <racine du dépôt>      (Claude simulé)
import asyncio, sys, subprocess, time, json, urllib.parse
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8876", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8876/eps-autonomie-numerique/"
URL = "https://script.google.com/macros/s/TEST/exec"
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');if(!localStorage.getItem('eps.share.v1'))localStorage.setItem('eps.share.v1',JSON.stringify({url:%s,key:'k'}));}catch(e){}" % json.dumps(URL)
CAP = []
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(INIT)
        async def route(r):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(r.request.url).query)); body = {"keyOk": True}
            if "ai" in q:
                CAP.append(q); t = q.get("t", "")
                if q.get("v3") == "1":
                    rep = "1| Un bon trimestre. [Prénom] coopère volontiers.\n2| Un bon trimestre. [Prénom] gagne des matchs.\n3| Un bon trimestre. [Prénom] persévère."
                    if "MOTS INTERDITS" in t: rep = rep.replace("gagne des matchs", "s'organise avec méthode")
                    body = {"keyOk": True, "aiv": 13, "ai": rep}
                    await r.fulfill(status=200, content_type="application/javascript", body=q.get("callback", "x") + "(" + json.dumps(body) + ")"); return
                rep = "Un bon trimestre. [Prénom] coopère bien avec ses camarades et s'implique." if "MOTS INTERDITS" in t else "Un bon trimestre. [Prénom] fait circuler le ballon pendant les matchs."
                body = {"keyOk": True, "aiv": 12, "ai": rep}
            await r.fulfill(status=200, content_type="application/javascript", body=q.get("callback", "x") + "(" + json.dumps(body) + ")")
        await c.route("https://script.google.com/**", route)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B + "volley/"); await p.wait_for_timeout(3500)
        bad = await p.evaluate("EPSD.bulSport('Il fait circuler le ballon et gagne ses matchs avec un bon jeu.')")
        ok("mots sportifs repérés", "ballon" in bad and "jeu" in bad, bad)
        ok("texte scolaire sans alerte", await p.evaluate("EPSD.bulSport('Élève sérieuse, qui coopère et sait exploiter ses qualités physiques.').length") == 0)
        CAP.clear()
        t = await p.evaluate("EPSD.reformuler('Note : 13/20', {mode:'bulletin', classe:'TMELEC', eleve:'Léa MARTIN', note:13, periode:'Semestre 1'})")
        ok("mot sportif → une seule nouvelle demande", len(CAP) == 2 and "MOTS INTERDITS" in CAP[1].get("t", ""), [x.get("t", "")[:80] for x in CAP])
        ok("proposition finale sans mot sportif", "ballon" not in t and "Léa" in t, t)
        ok("voie pro : « semestre » dans le texte", "semestre" in t.lower() and "trimestre" not in t.lower(), t)
        ok("voie pro : consigne semestre + savoir-être", "dis « semestre »" in CAP[0].get("ctx", "") and "professionnel" in CAP[0].get("ctx", ""), CAP[0].get("ctx", "")[:300])
        CAP.clear()
        t2 = await p.evaluate("EPSD.reformuler('Note : 13/20', {mode:'bulletin', classe:'2GT1', eleve:'Hugo DURAND', note:13, periode:'Trimestre 1'})")
        ok("voie générale : « trimestre » et poursuite d'études", "trimestre" in t2.lower() and "poursuite d'études" in CAP[0].get("ctx", ""), (t2, CAP[0].get("ctx", "")[:300]))
        CAP.clear()
        L3 = await p.evaluate("EPSD.reformuler('Note : 13/20', {mode:'bulletin', n3:true, classe:'2GT1', eleve:'Hugo DURAND', note:13, periode:'Trimestre 1'})")
        ok("3 propositions en une demande (+1 si mot sportif)", isinstance(L3, list) and len(L3) == 3 and len(CAP) == 2 and CAP[0].get("v3") == "1", (L3, len(CAP)))
        ok("3 propositions sans mot sportif, prénom remis", all("match" not in x and "Hugo" in x for x in L3), L3)
        ok("ton de l'enseignant dans la consigne", "Ton que l'enseignant aime" in CAP[0].get("ctx", ""), CAP[0].get("ctx", "")[:200])
        CAP.clear()
        await p.evaluate("EPSD.reformuler('Note : 6/20', {mode:'bulletin', classe:'2GT1', eleve:'Hugo DURAND', note:6, periode:'Trimestre 1'})")
        ok("note sous 8 : « Trimestre trop juste. »", "Trimestre trop juste" in CAP[0].get("ctx", ""), CAP[0].get("ctx", "")[:300])
        CAP.clear()
        await p.evaluate("EPSD.reformuler('MOTS DU PROFESSEUR, à prendre en compte : « peut faire beaucoup mieux, a des capacités »\\nNote : 10/20', {mode:'bulletin', classe:'2GT1', eleve:'Hugo DURAND', note:10, periode:'Trimestre 1'})")
        ok("mots « capacités » + note faible : « en deçà de ses réelles capacités »", "en deçà de ses réelles capacités" in CAP[0].get("ctx", ""), CAP[0].get("ctx", "")[:300])
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2500)
        h = await p.evaluate("""(function(){var s=document.createElement('span');s.innerHTML='x';var bd=EPSD.bulSport('Bon match');return bd.join(',')})()""")
        ok("contrôle disponible dans Suivi et compétences", h == "match", h)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); print("\n%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
