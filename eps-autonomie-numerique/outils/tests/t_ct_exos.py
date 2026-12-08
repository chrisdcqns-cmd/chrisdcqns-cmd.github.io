# Cross-training (08/12/2026) : changer et ajouter des exercices sans quitter le WOD, boutons du bas des fiches visibles, WOD de la leçon modifiable depuis le Suivi
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8849", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8849/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
N = "S.lecon.items.map(i=>i.exId).join()"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPST.cur.go('suivi')"); await p.wait_for_timeout(1500)
        await p.locator("[data-cts=wod]").click(); await p.locator("#ctCh [data-k=cr]").click(); await p.wait_for_timeout(1200); await p.evaluate("S.lecon=Object.assign(nouvelleLecon(),{titre:'Moi',theme:'R',format:'circuit',items:[{exId:'fente',niv:2,qte:12},{exId:'pompe',niv:1,qte:12}]});rendre()")
        await p.locator("[data-chex]").nth(1).click(); await p.fill("#ctPx input", "chaise"); await p.locator("#ctPx .g button").first.click(); a = await p.evaluate(N); ok("exercice remplacé", a.startswith("fente,") and "pompe" not in a and a.count(",") == 1, a)
        await p.locator("[data-act=addEx]").click(); await p.locator("#ctPx .g button").nth(0).click(); await p.locator("#ctPx .g button").nth(3).click(); await p.locator("#ctPx [data-k=ok]").click(); a = await p.evaluate(N); ok("deux exercices ajoutés", a.count(",") == 3, a)
        await p.evaluate("aller('biblio')"); await p.wait_for_timeout(400); await p.locator("#vue [data-fiche]").first.click(); await p.locator("[data-ajout]").click(timeout=4000); a = await p.evaluate(N); ok("bibliothèque : « Ajouter » visible et actif", a.count(",") == 4, a); await p.locator("#calque [data-act=fermer]").click()
        await p.locator("#vue [data-onglet=lecon]").click(); await p.locator("[data-act=wodLecon]").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(400); ok("mis dans la leçon du jour", await p.evaluate("stLd().items['j|TGT|'+auj()].wod.items.length") == 5)
        await p.evaluate("S.lecon=Object.assign(nouvelleLecon(),{titre:'Brouillon'});sauver();EPST.cur.go('suivi')"); await p.wait_for_timeout(900); await p.locator("[data-cts=wod]").click(); await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh [data-v=C]").click(); await p.locator("#ctCh .l button").first.click()
        await p.locator("#ctEn [data-e='0']").click(); await p.wait_for_timeout(900); await shot(p, "mod"); await p.locator("[data-item='0'][data-suppr]").click(); await p.locator("[data-act=wlOui]").first.click(); await p.wait_for_timeout(1300); await shot(p, "ench"); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(400)
        r = await p.evaluate("(()=>{const w=stLd().items['j|TGT|'+auj()].wod;return [w.items.length,w.suite.length,S.lecon.titre,ctsOn()]})()"); ok("WOD 1 modifié depuis le Suivi, WOD 2 gardé, brouillon rendu", r == [4, 1, "Brouillon", True], r)
        c2 = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 700}); e = await c2.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); await e.goto(B); await e.wait_for_timeout(3000)
        await e.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};S.lecon=wodEnLecon(WODS[0]);lancerTimer();suivante();finTimer()"); await e.locator("[data-act=fcMesure]").click(); await e.locator("#bulleFC [data-act=fcFermer]").click(timeout=4000); ok("fin du WOD : fenêtre du pouls au-dessus", True)
        await e.locator("[data-act=tmSave]").click(timeout=4000); ok("élève : « Enregistrer dans mon carnet » visible et actif", await e.evaluate("TM===null"))
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
