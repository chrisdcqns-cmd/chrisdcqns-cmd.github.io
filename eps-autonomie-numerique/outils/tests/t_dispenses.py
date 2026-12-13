# 🩹 Dispenses restructurées (13/12/2026, demande de l'enseignant : « et l'onglet dispense ») : fenêtre au modèle des Réglages (menu à gauche :
# Aujourd'hui puis les classes ; détail à droite), nouvelle dispense sur une page (plusieurs élèves d'un coup), modifier, supprimer,
# lecture seule sans mode enseignant, ouverture sur la classe de l'appli. Usage : python3 t_dispenses.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; SHOT = os.environ.get("SHOT", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8867", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8867/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
LISTES = {"items": {"c1": {"id": "c1", "nom": "2GT5", "el": ["Alice DUPONT", "Bruno MARTIN", "Chloé DURAND", "David LEROY"], "ts": 1}, "c2": {"id": "c2", "nom": "TMELEC", "el": ["Emma MOREAU", "Farid NAJI"], "ts": 1}}, "pend": {}, "app": {}}
SEED = "try{if(!sessionStorage.getItem('noTeach'))localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',%s)}catch(e){}" % json.dumps(json.dumps(LISTES))
DISP = "()=>Object.values(JSON.parse(localStorage.getItem('eps.disp.v1')||'{\"items\":{}}').items).filter(x=>x&&!x.del)"
T = datetime.date.today(); iso = lambda d: d.isoformat()
async def shot(p, nom):
    if SHOT: await p.evaluate("document.documentElement.classList.remove('eps-boot')"); await p.screenshot(path=os.path.join(SHOT, nom + ".png"))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        dev = dict(pw.devices["Galaxy Tab S4"]); dev["viewport"] = {"width": 1138, "height": 712}
        c = await b.new_context(**dev, service_workers="block"); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(4000)
        await p.evaluate("EPSD.manage()"); await p.wait_for_timeout(900)
        nav = await p.evaluate("[...document.querySelectorAll('#epsd-w [data-rs]')].map(b=>b.dataset.rs).join(',')")
        ok("fenêtre Dispenses : Aujourd'hui puis les classes", nav.startswith("jour,") and "c:2GT5" in nav and "c:TMELEC" in nav, nav)
        await p.locator("#epsd-new").tap(); await p.wait_for_timeout(300)
        ok("nouvelle dispense sur une seule page : classe, élèves, durée, inaptitude, motif", await p.locator("#epsd-w [data-c]").count() == 2 and await p.locator("#epsd-w #epsd-du").count() == 1 and await p.locator("#epsd-w [data-ty]").count() == 2)
        await p.locator("#epsd-w [data-c='2GT5']").tap(); await p.wait_for_timeout(300)
        await p.locator("#epsd-w [data-n='Alice DUPONT']").tap(); await p.locator("#epsd-w [data-n='Bruno MARTIN']").tap(); await p.wait_for_timeout(200)
        await p.locator("#epsd-w [data-q='13']").tap(); await p.locator("#epsd-w [data-ty='partiel']").tap(); await p.locator("#epsd-mo").fill("entorse"); await shot(p, "d1-nouvelle")
        ok("bouton « Enregistrer les 2 dispenses »", "2 dispenses" in await p.locator("#epsd-save").inner_text())
        await p.locator("#epsd-save").tap(); await p.wait_for_timeout(500)
        d = await p.evaluate(DISP)
        ok("deux dispenses enregistrées, 2 semaines, inapte partiel, motif", len(d) == 2 and all(x["au"] == iso(T + datetime.timedelta(days=13)) and x["ty"] == "partiel" and x["motif"] == "entorse" and x["classe"] == "2GT5" for x in d), d)
        t = await p.evaluate("document.querySelector('#epsd-w .epsr-main').innerText")
        ok("retour sur la classe 2GT5 avec les deux élèves dispensés", "2GT5" in t and "Alice DUPONT" in t and "Bruno MARTIN" in t and "Inapte partiel" in t, t[:300])
        ok("le menu compte 2 dispensés aujourd'hui pour 2GT5", "2 dispensés" in await p.locator("#epsd-w [data-rs='c:2GT5']").inner_text())
        await shot(p, "d2-classe")
        await p.locator("#epsd-w [data-pn='Chloé DURAND']").tap(); await p.wait_for_timeout(300)
        ok("appui sur un élève de la classe : formulaire avec lui déjà choisi", await p.locator("#epsd-w [data-n='Chloé DURAND'].on").count() == 1)
        await p.locator("#epsd-save").tap(); await p.wait_for_timeout(400)
        ok("dispense du jour enregistrée (« Aujourd'hui » par défaut)", any(x["nom"] == "Chloé DURAND" and x["du"] == x["au"] == iso(T) and x["ty"] == "total" for x in await p.evaluate(DISP)))
        await p.locator("#epsd-w .epsd-dr", has_text="Alice DUPONT").locator("[data-ed]").tap(); await p.wait_for_timeout(300)
        await p.locator("#epsd-w [data-q='30']").tap(); await p.locator("#epsd-save").tap(); await p.wait_for_timeout(400)
        ok("✎ prolonger : Alice jusqu'à dans 1 mois", any(x["nom"] == "Alice DUPONT" and x["au"] == iso(T + datetime.timedelta(days=30)) for x in await p.evaluate(DISP)))
        await p.locator("#epsd-w .epsd-dr", has_text="Bruno MARTIN").locator("[data-del]").tap(); await p.wait_for_timeout(500)
        ok("🗑 supprimer (après confirmation) : Bruno retiré", not any(x["nom"] == "Bruno MARTIN" for x in await p.evaluate(DISP)))
        await p.locator("#epsd-w [data-rs='jour']").tap(); await p.wait_for_timeout(300)
        t = await p.evaluate("document.querySelector('#epsd-w .epsr-main').innerText")
        ok("Aujourd'hui : toutes les classes, avec le nom de la classe", "Alice DUPONT" in t and "Chloé DURAND" in t and "2GT5" in t, t[:300]); await shot(p, "d3-aujourdhui")
        await p.locator("#epsd-w .epsd-wtop [data-x]").tap(); await p.wait_for_timeout(300); ok("« ✕ Fermer »", await p.locator("#epsd-w").count() == 0)
        # écran étroit
        await p.set_viewport_size({"width": 400, "height": 800}); await p.evaluate("EPSD.manage({cls:'2GT5'})"); await p.wait_for_timeout(700)
        ok("téléphone : rien ne déborde", await p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")); await shot(p, "d4-telephone")
        await p.set_viewport_size({"width": 1138, "height": 712}); await p.evaluate("document.getElementById('epsd-w').remove()")
        # lecture seule (sans mode enseignant)
        await p.evaluate("sessionStorage.setItem('noTeach','1');localStorage.setItem('eps.teach.until','0')"); await p.reload(); await p.wait_for_timeout(3500)
        await p.evaluate("EPSD.show()"); await p.wait_for_timeout(700)
        ok("sans mode enseignant : lecture seule (ni ✎, ni 🗑, ni motif) et « 🔒 Gérer les dispenses »", await p.locator("#epsd-w [data-ed]").count() == 0 and await p.locator("#epsd-unl").count() == 1 and "entorse" not in await p.evaluate("document.getElementById('epsd-w').innerText"))
        await p.evaluate("document.getElementById('epsd-w').remove(); sessionStorage.removeItem('noTeach'); localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))")
        # dans une appli : la fenêtre s'ouvre sur la classe en cours
        await p.goto(B + "volley/"); await p.wait_for_timeout(5000)
        cc = await p.evaluate("(window.epsCurrentClass&&epsCurrentClass()||{}).nom||''")
        await p.evaluate("EPSD.show()"); await p.wait_for_timeout(900)
        on = await p.evaluate("(document.querySelector('#epsd-w [data-rs].on')||{}).dataset?.rs||''")
        ok("Volley : ouverte sur la classe de l'appli (%s)" % cc, (not cc and on == "jour") or on == "c:" + cc, on)
        r = await p.evaluate("(function(){var m=document.querySelector('#epsd-w .epsr-main'),n=document.querySelector('#epsd-w .epsr-nav');if(!m||!n)return 'absent';var a=n.getBoundingClientRect(),b=m.getBoundingClientRect();return a.width>150&&b.width>300&&a.height>0?'ok':JSON.stringify([a.width,b.width,a.height])})()")
        ok("Volley : menu et détail visibles", r == "ok", r); await shot(p, "d5-volley")
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R))); sys.exit(0 if all(R) else 1)
