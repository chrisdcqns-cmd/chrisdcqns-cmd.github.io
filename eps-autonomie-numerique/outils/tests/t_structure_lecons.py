# 🧱 Même structure partout (01/12/2026, demande de l'enseignant) :
#   - dans chaque appli d'activité : « ▶ Lancer la leçon » (avec / sans fiche, 📱 avec / 📵 sans tablettes), ⏹ Arrêter, bilan de fin avec
#     « 📊 Noter la participation » qui ouvre 📊 Évaluer la leçon ; leçon sans tablettes = rien ne s'ouvre chez les élèves ;
#   - ⌂ Accueil en mode enseignant → 📅 Séquence ; aucune « Appréciation de bulletin » dans les activités (seulement le Conseil de classe) ;
#   - 🏫 Ma classe → 📝 Bilans : « 📈 Bilan des leçons » (sans note ni degré envoyés à Claude) et « 🏁 Bilan d'évaluation » ;
#   - évaluation : ⏹ Terminer aujourd'hui / ▶ Rouvrir ; accueil : tuile « Téléphones des élèves » (QR code).
# python3 t_structure_lecons.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8871/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
# appli, écran de suivi propre (onglet 📡 Suivi) ou pilotage commun
APPS = [(a, True) for a in sys.argv[2].split(",")] if len(sys.argv) > 2 else [("volley", True), ("badminton", True), ("basket", True), ("handball", True), ("ultimate", True), ("biathlon", True), ("natation", True), ("tennistable", True), ("escalade", True), ("step", True), ("acrosport", True), ("danse", False), ("crosstraining", False), ("relais", True)]
HIDE = "(function(){['lc-recap','lc-launch'].forEach(function(i){var r=document.getElementById(i);if(r)r.remove()});document.querySelectorAll('.lc-ov').forEach(function(o){o.style.display='none'})})()"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        for app, own in APPS:
            p = await c.new_page(); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await p.goto(B + app + "/"); await p.wait_for_timeout(5000)
            await p.evaluate("(function(){try{var C=window.epsSelectClass;if(C)C('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(800)
            # 02/12/2026 : Séquence = Fiches de leçon + une seule « Leçon du jour » ; plus de « Leçon en cours » ni de « Pilotage de leçon » en action
            acts = await p.evaluate("[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent}).map(function(b){return b.innerText.replace(/\\s+/g,' ').trim()}).join('|')")
            # 03/12/2026 : segments communs « 🗂 Séquence · 📋 Leçons · 📘 Technique » en tête, dans le même ordre partout (les fiches = 📋 Leçons)
            ok(app + " : Séquence = 🗂 Séquence (Trame · Leçons · Situations) · 📘 Techniques + une seule « Leçon du jour »", (acts.startswith("🗂 Séquence|") or acts.startswith("🧭 Préparer la leçon|🗂 Séquence|") or acts.startswith("🧭 Leçons|🗂 Séquence|")) and ("📋 Leçons" not in acts or app in ("volley", "badminton")) and "📘 Technique" in acts and acts.count("Leçon du jour") <= 1 and "Leçon en cours" not in acts and "Pilotage" not in acts, acts)
            if app == "acrosport":
                # Acrosport : son tableau de bord demande l'enregistrement en ligne ; 📡 Leçon en cours commune (même moteur)
                await p.evaluate("EPSLC.open('live','" + CL + "')"); await p.wait_for_timeout(1200)
                # 04/12/2026 : « ▶ Lancer la leçon… » de 📅 Leçon du jour ouvre la fenêtre commune (fiche / sans fiche, 📵 sans tablettes)
                ok(app + " : 📅 Leçon du jour : « ▶ Lancer la leçon… »", await p.evaluate("!!document.querySelector('[data-jlaunch]')"))
                await p.click("[data-jlaunch]"); await p.wait_for_timeout(400); await p.click("#lc-launch [data-su='1']"); await p.click("#lc-launch [data-go]"); await p.wait_for_timeout(900)
            elif app == "relais":
                # Relais garde son « ▶ Démarrer » dans son écran de suivi : même moteur, option sans tablettes
                await p.evaluate("EPSLC.ctl.start('" + CL + "','',{ns:1})")
            else:
                if own: await p.click(".epst-nav [data-t='suivi']")
                else: await p.evaluate("EPSLC.controle({cls:'" + CL + "'})")
                await p.wait_for_timeout(2500)
                n = await p.evaluate("[].filter.call(document.querySelectorAll('[data-eps-llaunch]'),function(b){return b.offsetParent}).length")
                ok(app + " : « ▶ Lancer la leçon » dans l'écran de suivi", n >= 1, n)
                if not n: await p.close(); continue
                await p.evaluate("[].filter.call(document.querySelectorAll('[data-eps-llaunch]'),function(b){return b.offsetParent})[0].click()"); await p.wait_for_timeout(500)
                t = await p.evaluate("(document.getElementById('lc-launch')||{}).innerText||''")
                ok(app + " : fenêtre de lancement (fiche ou sans fiche, avec / sans tablettes)", "sans fiche" in t.lower() and "Sans tablettes" in t and "Avec les tablettes" in t, t[:160])
                await p.click("#lc-launch [data-su='1']"); await p.click("#lc-launch [data-go]"); await p.wait_for_timeout(900)
            st = await p.evaluate("EPSLC.ctl.state('" + CL + "')")
            ok(app + " : leçon lancée sans tablettes", st["on"] and st["ns"], st)
            if app not in ("relais", "acrosport", "volley"): ok(app + " : 📡 Suivi : onglets (👥 Appel et groupes) sous la barre de leçon", await p.evaluate("[].some.call(document.querySelectorAll('.eps-phs [data-eps-ph=appel]'),function(b){return b.offsetParent})"))
            ok(app + " : rien ne s'ouvre chez les élèves (leçon sans tablettes)", await p.evaluate("EPSLC.liveFor('" + CL + "')") is None)
            await p.evaluate("EPSLC.ctl.stop('" + CL + "')"); await p.wait_for_timeout(1200)
            t = await p.evaluate("(document.getElementById('lc-recap')||{}).innerText||''")
            ok(app + " : bilan de fin avec « Noter la participation »", "Noter la participation" in t, t[:200])
            if "Noter la participation" in t:
                await p.click("#lc-recap [data-rpart]"); await p.wait_for_timeout(1200)
                v = await p.evaluate("(function(){var o=[].filter.call(document.querySelectorAll('.lc-ov'),function(o){return o.style.display!=='none'&&o.querySelector('[data-day]')});return o.length?o[0].innerText.slice(0,200):''})()")
                ok(app + " : 📊 Évaluer la leçon (participation) ouvert sur la classe et le jour", CL in v and "Appel" in v, v[:160])
            await p.evaluate(HIDE)
            # ⌂ Accueil en mode enseignant → Séquence
            await p.evaluate("(function(){var s=document.querySelector('.epst-nav [data-t=eval]');if(s)s.click()})()"); await p.wait_for_timeout(1500)
            bul = await p.evaluate("[].filter.call(document.querySelectorAll('button'),function(b){return b.offsetParent&&/Appréciations? de bulletin|Rédiger les appréciations/.test(b.innerText)}).length")
            ok(app + " : aucune « appréciation de bulletin » dans l'activité", bul == 0, bul)
            if await p.evaluate("!!document.querySelector('.eps-1b [data-1home]')"):
                await p.click("[data-1home]"); await p.wait_for_timeout(300); await p.click("#eps-1pop [data-i='1']")  # 07/12/2026 : ⌂ ouvre un menu (Accueil EPS · retour à Leçon)
            else: await p.click("#eps-home")
            await p.wait_for_timeout(1500)  # 07/12/2026 : ⌂ de la barre unique
            on = await p.evaluate("(function(){var o=document.querySelector('.epst-nav button.on');return o?o.dataset.t:''})()")
            ok(app + " : ⌂ Accueil (mode enseignant) → 📅 Séquence", on == "seq", on)
            await p.close()
        # 🏫 Ma classe → 📝 Bilans des élèves (Danse)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("bilans " + str(x)[:200]))
        await p.goto(B + "danse/"); await p.wait_for_timeout(5000)
        await p.evaluate("window._cap=[];EPSD.reformuler=function(t,o){window._cap.push({t:t,o:o});return Promise.resolve('Texte proposé.')};EPSLC.classe({cls:'" + CL + "',tab:'bil'})"); await p.wait_for_timeout(1200)
        t = await p.evaluate("document.getElementById('lc-cl').innerText")
        ok("bilans : « Bilan des leçons » et « Bilan d'évaluation », plus d'appréciation de bulletin", "Bilan des leçons" in t and "Bilan d'évaluation" in t and "Appréciation de bulletin" not in t, t[:300])
        await p.evaluate("document.querySelector('#lc-cl [data-av] [data-one]').click()"); await p.wait_for_timeout(800)
        cap = await p.evaluate("window._cap")
        ok("bilan des leçons : ni note ni degré envoyés à Claude", cap and "bilan des leçons" in cap[0]["t"] and "Note proposée" not in cap[0]["t"] and "Positionnement" not in cap[0]["t"], cap[:1])
        await p.evaluate("document.querySelector('#lc-cl [data-m=avis]').click()"); await p.wait_for_timeout(600)
        t = await p.evaluate("document.getElementById('lc-cl').innerText")
        ok("bilan d'évaluation : positionner et demander l'auto-positionnement", "Positionner" in t and "auto-positionnement" in t, t[:300])
        await p.close()
        # ⏹ Terminer / ▶ Rouvrir une évaluation (Escalade, EPSE.store)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("évaluation " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "escalade/"); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){var s=document.querySelector('.epst-nav [data-t=eval]');if(s)s.click()})()"); await p.wait_for_timeout(2000)
        has = await p.evaluate("(function(){var b=document.querySelector('[data-sesdt],[data-asesdt]');if(b){b.click();return true}return false})()"); await p.wait_for_timeout(500)
        t = await p.evaluate("(document.getElementById('epse-sesd')||{}).innerText||''")
        ok("évaluation : « ⏹ Terminer aujourd'hui » dans la fenêtre des dates", has and "Terminer aujourd'hui" in t, t[:200])
        if "Terminer" in t:
            await p.click("#epse-sesd [data-fin]"); await p.wait_for_timeout(800)
            await p.evaluate("document.querySelector('[data-sesdt],[data-asesdt]').click()"); await p.wait_for_timeout(500)
            t = await p.evaluate("(document.getElementById('epse-sesd')||{}).innerText||''")
            ok("évaluation terminée : « ▶ Rouvrir l'évaluation »", "Rouvrir" in t, t[:200])
        await p.close()
        # 📱 accueil : « Espace élève » a repris « Téléphones des élèves » (QR code), 01/01/2027
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("accueil " + str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(4000)
        vis = await p.evaluate("[].some.call(document.querySelectorAll('a.app'),function(a){return a.offsetParent&&/Espace élève/.test(a.innerText)})")
        ok("accueil (enseignant) : tuile « Espace élève »", vis)
        if vis:
            await p.goto(B + "espace/"); await p.wait_for_timeout(2500); await p.evaluate("document.getElementById('tel').click()"); await p.wait_for_timeout(1500)
            ok("Espace élève → QR code et lien pour les téléphones", await p.evaluate("!!document.querySelector('canvas')") and "/eleves/" not in p.url, p.url)
        await p.close()
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    print(sum(1 for o in out if o[1]), "/", len(out))
    return all(o[1] for o in out) and not errs
try: r = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
