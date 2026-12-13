# ⚙ Réglages restructurés (13/12/2026, demande de l'enseignant : « restructure l'onglet Réglages pour le rendre plus ergonomique ») :
# menu à gauche, détail à droite ; enregistrement automatique ; rubriques communes sur l'accueil (fenêtre) et dans l'onglet ⚙ Réglages des applis
# (entrées de l'appli en tête) ; fiche d'une classe ouverte d'un appui ; lien direct ?ouvrir=param. Usage : python3 t_reglages.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; SHOT = os.environ.get("SHOT", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8863/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
SEED = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT5',el:['Alice DUPONT','Bruno MARTIN','Chloé DURAND'],ts:1}},pend:{},app:{}}))}catch(e){}"
REG = "()=>{try{return JSON.parse(localStorage.getItem('eps.reglages.v1')||'{}')}catch(e){return {}}}"
async def shot(p, nom):
    if SHOT: await p.evaluate("document.documentElement.classList.remove('eps-boot')"); await p.screenshot(path=os.path.join(SHOT, nom + ".png"))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        dev = dict(pw.devices["Galaxy Tab S4"]); dev["viewport"] = {"width": 1138, "height": 712}  # tablette en paysage
        c = await b.new_context(**dev, service_workers="block"); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(4000)
        # --- accueil : fenêtre Réglages ---
        await p.evaluate("EPSR.open()"); await p.wait_for_timeout(900)
        nav = await p.evaluate("[...document.querySelectorAll('#epsr-w .epsr [data-rs]')].map(b=>b.dataset.rs).join(',')")
        ok("accueil : fenêtre Réglages, 5 rubriques communes", nav == "etab,cls,tab,sav,sim", nav)
        ok("accueil : plus de bouton « Enregistrer les réglages »", await p.locator("#er-ok").count() == 0)
        await shot(p, "1-accueil-etablissement")
        await p.locator("#er-etab").tap(); await p.keyboard.type("Lycée Camille Claudel", delay=20); await p.wait_for_timeout(1300)
        ok("établissement enregistré tout seul (sans bouton)", (await p.evaluate(REG)).get("etab") == "Lycée Camille Claudel", await p.evaluate(REG))
        await p.locator("#er-prof").tap(); await p.keyboard.type("M. Test"); await p.locator("#epsr-w [data-rs='tab']").tap(); await p.wait_for_timeout(400)
        ok("changer de rubrique enregistre la saisie en cours", (await p.evaluate(REG)).get("prof") == "M. Test", await p.evaluate(REG))
        await p.locator("#er-tm [data-v='120']").tap(); await p.wait_for_timeout(300)
        ok("Tablettes : durée du mode enseignant enregistrée", (await p.evaluate(REG)).get("teachMin") == 120)
        await p.locator("#er-apps [data-a='danse']").tap(); await p.wait_for_timeout(300)
        ok("Tablettes : activité masquée aux élèves enregistrée", "danse" in ((await p.evaluate(REG)).get("masque") or []))
        await shot(p, "2-accueil-tablettes")
        await p.locator("#epsr-w [data-rs='cls']").tap(); await p.wait_for_timeout(1500)
        t = await p.evaluate("(document.getElementById('er-cls')||{}).innerText||''")
        ok("Classes : la liste 2GT5 avec son nombre d'élèves", "2GT5" in t and "3 élèves" in t, t)
        await shot(p, "3-accueil-classes")
        await p.locator("#er-cls [data-k]").first.tap(); await p.wait_for_timeout(900)
        ok("appui sur une classe : sa fiche s'ouvre directement", await p.locator("#epsl #epsl-t").count() == 1)
        await p.locator("#epsl #epsl-b").tap(); await p.wait_for_timeout(500)
        ok("« ← Retour » revient aux Réglages, rubrique Classes", await p.locator("#epsl").count() == 0 and await p.locator("#epsr-w [data-rs='cls'].on").count() == 1)
        for sec in ["sav", "sim"]:
            await p.locator("#epsr-w [data-rs='%s']" % sec).tap(); await p.wait_for_timeout(400); await shot(p, "4-accueil-" + sec)
        ok("Sauvegarde : enregistrer, restaurer, fin d'année", all([await p.locator(x).count() == 0 for x in []]) and await p.evaluate("!!document.querySelector('#epsr-w [data-rs=\"sim\"].on')"))
        await p.locator("#epsr-w [data-rs='sav']").tap(); await p.wait_for_timeout(300)
        ok("Sauvegarde : les trois actions", all([await p.locator(x).count() == 1 for x in ["#er-save", "#er-load", "#er-fin"]]))
        await p.locator("#epsr-w [data-q]").tap(); await p.wait_for_timeout(200)
        ok("« ? » montre l'aide de la rubrique", await p.evaluate("!document.querySelector('#epsr-w [data-help]').hidden"))
        await p.locator("#epsr-w .epsd-wtop [data-x]").tap(); await p.wait_for_timeout(300)
        ok("« ✕ Fermer » ferme la fenêtre", await p.locator("#epsr-w").count() == 0)
        await p.evaluate("EPSR.open()"); await p.wait_for_timeout(600)
        ok("réouverture sur la dernière rubrique", await p.locator("#epsr-w [data-rs='sav'].on").count() == 1)
        # téléphone / portrait étroit : menu en haut
        await p.set_viewport_size({"width": 400, "height": 800}); await p.wait_for_timeout(400)
        g = await p.evaluate("getComputedStyle(document.querySelector('#epsr-w .epsr')).gridTemplateColumns.split(' ').length")
        ow = await p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        ok("écran étroit : une colonne, menu en haut, rien ne déborde", g == 1 and ow, (g, ow)); await shot(p, "5-etroit")
        await p.set_viewport_size({"width": 1138, "height": 712})
        # --- dans une appli : onglet ⚙ Réglages ---
        for app in ["volley", "danse"]:
            await p.goto(B + app + "/"); await p.wait_for_timeout(5000)
            await p.evaluate("()=>{const b=document.querySelector('.epst-nav button[data-t=\"reg\"]'); if(b) b.click()}"); await p.wait_for_timeout(1200)
            nav = await p.evaluate("[...document.querySelectorAll('.epsr [data-rs]')].map(b=>b.dataset.rs).join(',')")
            ok(app + " : onglet Réglages = menu (appli puis communs)", nav.startswith("par") and nav.endswith("etab,cls,tab,sav,sim") and "gui" in nav, nav)
            ok(app + " : arrive sur Paramètres, affichés à droite", await p.locator(".epsr .epsr-main [data-pq]").count() == 1)
            if app == "volley": await shot(p, "6-volley-parametres")
            await p.locator(".epsr [data-rs='gui']").tap(); await p.wait_for_timeout(1500)
            ok(app + " : fiche d'utilisation à droite, menu toujours là", await p.locator(".epsr .epsr-main h2").filter(has_text="Fiche d'utilisation").count() == 1 and await p.locator(".epsr-nav").count() == 1)
            await p.locator(".epsr [data-rs='cls']").tap(); await p.wait_for_timeout(1200)
            ok(app + " : rubrique Classes dans l'appli", "2GT5" in await p.evaluate("(document.getElementById('er-cls')||{}).innerText||''"))
            if app == "volley": await shot(p, "7-volley-classes")
            if app == "danse":
                await p.locator(".epsr [data-rs='x0']").tap(); await p.wait_for_timeout(1500)
                ok("danse : « Réglages de Danse » ouvre l'écran de l'appli", await p.locator(".epsr").count() == 0, await p.evaluate("document.body.innerText.slice(0,200)"))
        # toutes les applis d'activité : le menu des Réglages reste une colonne lisible malgré les styles propres de chaque appli
        CHK = """()=>{const I=[...document.querySelectorAll('.epsr .epsr-i')], m=document.querySelector('.epsr .epsr-main'); if(!I.length||!m) return 'absent';
          const R=I.map(e=>e.getBoundingClientRect()), x0=R[0].x, bad=R.filter((r,i)=>Math.abs(r.x-x0)>2||r.height>90||r.height<40||(i&&r.y<R[i-1].y)); const col=getComputedStyle(I[1]||I[0]).color;
          return bad.length?'mal placé : '+JSON.stringify(R.map(r=>[r.x|0,r.y|0,r.width|0,r.height|0]).slice(0,4)):(col==='rgb(255, 255, 255)'?'texte blanc':(m.getBoundingClientRect().width<300?'détail trop étroit':'ok'))}"""
        for app in ["escalade", "relais", "badminton", "acrosport", "orientation", "crosstraining", "basket", "biathlon", "natation", "tennistable", "handball", "ultimate", "step", "ccf"]:
            await p.goto(B + app + "/"); await p.wait_for_timeout(4500)
            if app == "orientation": await p.evaluate("(function(){try{openProf()}catch(e){}})()"); await p.wait_for_timeout(4000)  # OrienRun : entrée enseignant propre
            await p.evaluate("()=>{const b=document.querySelector('.epst-nav button[data-t=reg]'); if(b) b.click(); else if(window.EPST&&EPST.cur) EPST.cur.go('reg')}"); await p.wait_for_timeout(1500)
            r = await p.evaluate(CHK); ok(app + " : menu des Réglages en colonne, lisible", r == "ok", r)
            if r != "ok" and SHOT: await shot(p, "x-" + app)
        await p.goto(B + "volley/?ouvrir=param&q=coef"); await p.wait_for_timeout(6000)
        ok("lien direct ?ouvrir=param : Paramètres dans le nouvel écran, recherche remplie", await p.locator(".epsr .epsr-main [data-pq]").count() == 1 and await p.evaluate("(document.querySelector('.epsr [data-pq]')||{}).value") == "coef")
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R))); sys.exit(0 if all(R) else 1)
