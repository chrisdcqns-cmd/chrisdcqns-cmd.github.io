# Cross-training (08/12/2026) : rythme de la leçon décidé par l'enseignant (« je lance chaque bloc » par défaut, Déroulé dans le Suivi),
# écran simple de l'élève (seulement le bloc lancé, « Commencer », trois onglets), « C'est fait, attends la suite », bloc « Création des élèves ».
# python3 t_ct_rythme.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8858", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8858/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 900}); await c.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPST.cur.go('seq')"); await p.wait_for_timeout(1000)
        await p.evaluate("ctLeconSimple('TGT')"); await p.wait_for_selector("#ctEn")
        await p.locator("#ctEn [data-k=m2]").click(); await p.locator("#ctEn [data-xa='0']").click(); await p.locator("#ctPx .g button").nth(1).click(); await p.locator("#ctPx [data-k=ok]").click()
        await p.locator("#ctEn [data-o='1']").click(); await p.locator("#ctEn [data-xa='1']").click(); await p.locator("#ctPx .g button").nth(2).click(); await p.locator("#ctPx [data-k=ok]").click()
        await p.locator("#ctEn [data-k=cre]").click(); await p.locator("#ctEn [data-cq=tout]").click(); await p.locator("#ctEn [data-cth=M]").click(); await p.locator("#ctEn [data-cmn='2:1']").click(); await shot(p, "fen")
        t = await p.inner_text("#ctEn"); ok("fenêtre : bloc « Création des élèves », rythme « Je lance chaque bloc » choisi", "Création des élèves" in t and await p.locator("#ctEn [data-pz='1'].on").count() == 1, t[-300:])
        await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(700)
        J = await p.evaluate("(()=>{const J=stLd().items['j|TGT|'+auj()]; const K=CTD.chaine(J.wod); return {pas:J.wod.pas, n:K.length, cre:K[2].l.cre, q:K[2].l.creQ, th:K[2].l.creT, mn:K[2].l.creMin, ouv:+J.ouv||0}})()")
        ok("leçon : 3 blocs, je lance chaque bloc, rien de lancé", J == {"pas": 1, "n": 3, "cre": 1, "q": "tout", "th": "M", "mn": 11, "ouv": 0}, J)
        # Suivi : déroulé
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(1500); t = await p.inner_text("#ctSuivi .cts-dr"); await shot(p, "suivi0")
        ok("Suivi : Déroulé, « Lancer l'échauffement »", "déroulé de la leçon" in t.lower() and "lancer l'échauffement" in t.lower() and "à venir" in t.lower(), t[:300])
        # élève
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1000}); await ce.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        await e.goto(B); await e.wait_for_timeout(2500)
        async def pousse():
            J = await p.evaluate("stLd().items['j|TGT|'+auj()]"); await e.evaluate("o=>{stPut('j|TGT|'+auj(),o); aller('lecon')}", J); await e.wait_for_timeout(400)
        await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(800)
        await pousse(); await shot(e, "el0")
        t = await e.inner_text("#vue"); nav = await e.evaluate("[...document.querySelectorAll('#onglets button')].map(b=>b.innerText.trim())")
        ok("élève, rien de lancé : il attend, trois onglets (Carnet, Exercices, Ma leçon : la bibliothèque est revenue dans la barre le 11/12/2026)", "va envoyer la suite" in t and len(nav) == 3 and any("Exercices" in x for x in nav), [t[:120], nav])
        await p.locator("#ctSuivi .cts-go").click(); await p.wait_for_timeout(600); await pousse(); await shot(e, "el1"); t = await e.inner_text("#vue")
        ok("échauffement lancé : l'élève ne voit que l'échauffement et « Commencer »", t.upper().startswith("ÉCHAUFFEMENT") and "COMMENCER" in t.upper() and "Mon thème" not in t and "Ma forme de travail" not in t, t[:300])
        await e.evaluate("lancerTimer()"); await e.wait_for_timeout(300); await e.evaluate("finTimer()"); await e.wait_for_timeout(500); t = await e.inner_text("#vue"); await shot(e, "el2")
        ok("échauffement fini : « C'est fait », attendre la suite", "C'est fait" in t and "Commencer" not in t, t[:200])
        t = await p.inner_text("#ctSuivi .cts-dr"); ok("Suivi : échauffement en cours, « Lancer le WOD 1 »", "en cours" in t.lower() and "lancer le wod 1" in t.lower(), t[:300])
        await p.locator("#ctSuivi .cts-go").click(); await p.wait_for_timeout(600); await pousse(); t = await e.inner_text("#vue"); await shot(e, "el3")
        ok("WOD 1 lancé : l'élève passe dessus tout seul", t.startswith("WOD 1") and "COMMENCER" in t.upper(), t[:200])
        await p.locator("#ctSuivi .cts-go").click(); await p.wait_for_timeout(600); await pousse(); t = await e.inner_text("#vue"); await shot(e, "cre0")
        ok("création lancée : « À toi de créer », échauffement et WOD proposés", all(x in t.upper() for x in ("À TOI DE CRÉER", "CRÉER MON ÉCHAUFFEMENT", "CRÉER MON WOD")), t[:300])
        await e.locator("#vue [data-act=creNew][data-cty=w]").click(); await e.wait_for_timeout(300); t = await e.inner_text("#vue")
        ok("création : mobile imposé (Mental), méthodes du Mental, durée 11 min", "Mental" in t and "AMRAP" in t and "11 min" in t and "MON MOBILE" in t.upper(), t[:400])
        await e.locator("#vue [data-act=creFm][data-cv=fortime]").click(); await e.locator("#vue [data-act=creAdd]").click(); await e.locator("#ctPx .g button").nth(0).click(); await e.locator("#ctPx .g button").nth(3).click(); await e.locator("#ctPx [data-k=ok]").click(); await e.wait_for_timeout(400)
        await e.locator("#vue [data-act=creQ][data-cj='0'][data-cv='1']").click(); await shot(e, "cre1")
        w = await e.evaluate("(()=>{const C=creEtat(); return C.B[C.ed]})()"); ok("création : For Time, 2 exercices, quantité réglée", w["format"] == "fortime" and len(w["items"]) == 2, w)
        await e.locator("#vue [data-act=creOk]").click(); await e.locator("#vue [data-act=creGo]").click(); await e.wait_for_timeout(500)
        r = await e.evaluate("[!!TM, S.lecon.format, !!S.lecon.cid]"); ok("« Lancer » : le chrono part sur son WOD", r == [True, "fortime", True], r)
        await e.evaluate("finTimer()"); await e.wait_for_timeout(400); await e.evaluate("fermer&&fermer();aller('lecon')"); await e.wait_for_timeout(300); t = await e.inner_text("#vue"); await shot(e, "cre2")
        ok("après le WOD : retour à ses blocs, marqué fait", "À toi de créer" in t and "fait" in t, t[:300])
        # tout d'un coup
        await p.locator("#ctSuivi [data-cts='pas:0']").click(); await p.wait_for_timeout(500); J = await p.evaluate("stLd().items['j|TGT|'+auj()].wod.pas||0"); ok("« Tout d'un coup » depuis le Suivi", J == 0, J)
        await shot(p, "suivi1"); await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
