# Cross-training (08/12/2026) : onglet « Nouvelle leçon du jour », leçon pour toutes les classes (sans classe choisie), « Enregistrer dans la séquence »,
# reprise par le modèle « Une leçon de la séquence », écran Leçons sans classe (+ Nouvelle leçon pour toutes les classes), lexique buy-in / cash-out.
# python3 t_ct_jour_tous.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8857/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1},c2:{id:'c2',nom:'2GT',el:['PETIT Inès'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 900, "height": 1000}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("S.classe='';EPST.cur.go('seq')"); await p.wait_for_timeout(1200)
        ok("pas de classe choisie", await p.evaluate("nomClasse()") == "")
        t = await p.inner_text("body"); ok("écran Leçons sans classe : plus de « Touche la classe »", "Touche la classe dans la barre du haut" not in t and "toutes les classes" in t.lower(), t[:300])
        await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(700); await p.locator("#ctLj button", has_text="Composer la leçon du jour").first.click();  # 11/12/2026 : segment retiré (doublon), bouton « Composer la leçon du jour » await p.wait_for_selector("#ctEn"); await shot(p, "0")
        ok("« Nouvelle leçon du jour » ouvre la fenêtre, titre « Toutes les classes »", "toutes les classes" in (await p.inner_text("#ctEn .h")).lower(), await p.inner_text("#ctEn .h"))
        await p.locator("#ctEn [data-k=new]").first.click(); await p.locator("#ctEn [data-xa='0']").click(); await p.locator("#ctPx .g button").nth(1).click(); await p.locator("#ctPx [data-k=ok]").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(800)
        J = await p.evaluate("(()=>{const x=stLd().items['j|*|'+auj()];return x&&{c:x.c,n:CTD.chaine(x.wod).length}})()"); ok("leçon posée pour toutes les classes (j|*|jour)", J == {"c": "*", "n": 1}, J)
        box = await p.locator(":is(#ctLj,[data-ctlj]):visible").last.inner_text(); await shot(p, "1"); ok("encadré : Toutes les classes, « Enregistrer dans la séquence »", "toutes les classes" in box.lower() and "Enregistrer dans la séquence" in box, box[:300])
        # une classe la voit
        await p.evaluate("epsSelectClass('2GT')"); await p.wait_for_timeout(900); r = await p.evaluate("[jourJ('2GT',auj()).c, (window.epsWodDuJour('2GT')||{}).nom||'']"); ok("2GT reçoit la leçon de toutes les classes", r[0] == "*" and r[1], r)
        await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(900); box = await p.locator(":is(#ctLj,[data-ctlj]):visible").last.inner_text(); ok("encadré de 2GT : « Préparée pour toutes les classes »", "Préparée pour toutes les classes" in box, box[:300])
        # enregistrer dans la séquence
        await p.locator(":is(#ctLj,[data-ctlj]):visible [data-ctsave]").last.click(); await p.wait_for_timeout(700)
        r = await p.evaluate("(()=>{const J=stLd().items['j|*|'+auj()]; const W=EPSLC.lecWods('2GT'); return [!!J.fid, W.length, W[0]&&CTD.chaine(W[0].l).length]})()"); box = await p.locator(":is(#ctLj,[data-ctlj]):visible").last.inner_text()
        ok("« Enregistrer dans la séquence » : fiche créée avec son WOD, bouton remplacé", r == [True, 1, 1] and "Gardée dans la séquence" in box, [r, box[-200:]])
        # reprise par le modèle
        await p.evaluate("epsSelectClass('TGT')"); await p.wait_for_timeout(600); await p.evaluate("stPut('j|*|'+auj(),{id:'j|*|'+auj(),del:1})"); await p.evaluate("ctLeconSimple('TGT')"); await p.wait_for_selector("#ctEn")
        ok("modèle « Une leçon de la séquence » proposé", await p.locator("#ctEn [data-k=m5]").count() == 1)
        await p.locator("#ctEn [data-k=m5]").click(); await p.locator("#ctSp button[data-i='0']").click(); await p.wait_for_timeout(300); n = await p.locator("#ctEn .w").count(); ok("la leçon de la séquence est reprise", n == 1, n); await p.locator("#ctEn [data-k=x]").click()
        # écran Leçons sans classe : + Nouvelle leçon pour toutes les classes
        await p.evaluate("S.classe='';EPST.cur.go('seq')"); await p.wait_for_timeout(900); await p.locator("[data-ppmore]").click(); await p.wait_for_timeout(500)
        n0 = await p.evaluate("EPSLC.lecWods('').length"); await p.locator(".pp-g2 [data-ppnew]").first.click(); await p.wait_for_timeout(700); await shot(p, "2")
        ok("sans classe : « + Nouvelle leçon » crée une fiche pour toutes les classes et ouvre l'étape 1", await p.locator("[data-ppf=titre]").count() == 1, await p.inner_text(".pp-g2"))
        # lexique
        await p.evaluate("aller('lexique')"); await p.wait_for_timeout(500); t = await p.inner_text("#vue"); ok("lexique : Buy-in et Cash-out", "Buy-in" in t and "Cash-out" in t)
        await p.evaluate("aller('formes')"); await p.wait_for_timeout(500); t = await p.inner_text("#vue"); await shot(p, "3"); ok("formes de travail : « À ajouter à n'importe quelle forme »", "ajouter à n'importe quelle forme" in t and "Buy-in" in t)
        # élève de TGT : leçon de toutes les classes
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 900}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        J2 = await p.evaluate("(()=>{CTD.poserJour('*',Object.assign(nouvelleLecon(),{titre:'Pour tous',items:[{exId:S.fiches.exercices[0].id,niv:1,qte:10}]}));return stLd().items['j|*|'+auj()]})()")
        await e.goto(B); await e.wait_for_timeout(2500); r = await e.evaluate("o=>{stPut('j|*|'+auj(),o); S.classe=classesCT().find(c=>c.nom==='TGT').id; return (leconDuJour()||{}).titre}", J2); ok("élève de TGT : la leçon de toutes les classes est sa leçon du jour", r == "Pour tous", r)
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
