# Cross-training (08/12/2026) : encadré « Leçon du jour » de l'écran Leçons, sens des méthodes, options du chrono des élèves (REP, NO REP, PASER, ressenti…), WOD enregistrés
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8855", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8855/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès'],u:1}},pend:{},since:0}));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await c.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPSP.set('ct_tel_prep',10);LS.set('telLib',1);EPST.cur.go('seq')"); await p.wait_for_timeout(1200)
        await shot(p, "0"); ok("écran Leçons : encadré « Leçon du jour », sans fiche", "Composer la leçon du jour" in await p.inner_text("#ctLj")); await p.locator("#ctLj button").first.click()
        await p.locator("#ctEn [data-k=new]").first.click(); await p.locator("#ctEn [data-th=C]").click(); await p.locator("#ctEn [data-fm=e2mom]").click(); t = await p.inner_text("#ctEn .sn"); ok("E2MOM expliqué", "Every 2 Minutes On the Minute" in t, t)
        await p.locator("#ctEn [data-xa='0']").click(); await p.locator("#ctPx input").fill("squat"); await p.locator("#ctPx .g button").first.click(); await p.locator("#ctPx [data-k=ok]").click()
        for k in ["rep", "norep", "rpe"]: await p.locator(f"#ctEn [data-af={k}]").click()
        await shot(p, "1"); ok("PASER grisé sans NO REP", await p.locator("#ctEn [data-af=paser]").is_disabled()); await p.locator("#ctEn [data-pz='0']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(500)
        J = await p.evaluate("stLd().items['j|TGT|'+auj()]"); ok("options gardées avec la leçon", J["wod"]["aff"]["rep"] == 0 and J["wod"]["aff"]["norep"] == 0 and J["wod"]["aff"]["fc"] == 1, J["wod"].get("aff")); ok("WOD enregistré dans Mes WOD", await p.evaluate("CTP.xItems('wod').some(x=>x.o.nom==='WOD 1'&&x.o.format==='e2mom')"))
        t = await p.inner_text("#ctLj"); await shot(p, "2"); ok("encadré à jour", "WOD 1" in t and "Modifier la leçon du jour" in t and "E2MOM · 16 min" in t, t)
        ce = await b.new_context(service_workers="block", viewport={"width": 700, "height": 800}); await ce.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); await e.goto(B); await e.wait_for_timeout(2500)
        await e.evaluate("o=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};stPut('j|TGT|'+auj(),o);aller('lecon')}", J); await e.locator("[data-aq='f:e2mom']").first.click(); ok("élève : méthode expliquée dans le « ? »", "Every 2 Minutes" in await e.inner_text("#bulleFC")); await e.evaluate("document.querySelector('#bulleFC [data-act=fcFermer]').click()")
        await e.evaluate("lancerTimer();suivante()"); await shot(e, "el"); t = await e.inner_text("#tmZone"); ok("tablette : « Fait », pas de NO REP", "FAIT" in t.upper() and "NO REP" not in t and "puis valide" in t, t); await e.locator("[data-cpt=tenu]").click(); r = await e.evaluate("[Object.values(TM.cpt)[0].rep,!!TM.mnOk||TM.fait]"); ok("un appui valide l'exercice", r[0] >= 1, r)
        await e.evaluate("finTimer()"); ok("fin : ressenti masqué, FC gardée", await e.evaluate("document.querySelector('#rpe').closest('[hidden]')!==null&&document.querySelector('#fc').closest('[hidden]')===null")); await e.locator("[data-act=tmSave]").click(); ok("résultat sans ressenti", await e.evaluate("stItems('w|')[0][1].res.rpe") is None)
        await p.locator("#ctLj button", has_text="téléphones").click(); await p.wait_for_selector("#ctdQ svg"); ct = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); t = await ct.new_page(); t.on("pageerror", lambda x: errs.append("tel " + str(x)[:300])); await t.goto(await p.evaluate("CTD.lien()")); await t.locator("[data-me]", has_text="Inès").click(timeout=20000); await t.click("[data-a=moi]")
        ok("téléphone : méthode expliquée avant de démarrer", "Every 2 Minutes" in await t.inner_text("body")); await t.click("[data-a=dep]"); await t.wait_for_selector("[data-r='1']", timeout=16000); await shot(t, "tel"); ok("téléphone : « FAIT » seul, ni NO REP ni PASER", await t.locator("[data-r='0']").count() == 0 and not await t.locator(".px").is_visible() and "FAIT" in await t.inner_text("[data-r='1']"))
        bx = await t.locator("[data-r='1']").bounding_box(); ok("téléphone : « FAIT » seul prend toute la largeur et une grande partie de l'écran", bx["width"] >= 360 and bx["height"] >= 320, bx)
        await t.click("[data-a=cons]"); c = await t.inner_text(".dg"); await shot(t, "tel_cons"); ok("téléphone : bulle « Consigne » (méthode, ce qui compte, la liste)", "Every 2 Minutes" in c and "Fermer" in c and await t.locator(".dg .li div").count() >= 1, c); await t.click("[data-a=dlgx]"); ok("consigne fermée", await t.locator(".dg").count() == 0)
        await t.click("[data-a=ter]"); c = await t.inner_text(".dg"); await shot(t, "tel_ter"); ok("téléphone : « Terminer » demande une confirmation", "Terminer le WOD maintenant" in c and await t.locator("[data-a=terok]").count() == 1, c); await t.click("[data-a=dlgx]"); ok("« Non, je continue » : le WOD continue", await t.locator(".dg").count() == 0 and await t.locator("[data-r='1']").count() == 1)
        await t.click("[data-r='1']"); await t.wait_for_function("/réussi|Repos/.test(document.body.innerText)", timeout=5000); await t.click("[data-a=ter]"); await t.click("[data-a=terok]"); await t.wait_for_function("/Résultat envoyé/.test(document.body.innerText)", timeout=8000); ok("téléphone : pas de ressenti demandé, résultat envoyé", True)
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
