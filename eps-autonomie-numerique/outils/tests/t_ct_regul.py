# Cross-training (08/12/2026) : temps d'effort / récupération du WOD, piste de régulation FC / ressenti à la fin, « Pourquoi ce choix ? » (enseignant).
# python3 t_ct_regul.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8871/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 900}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        r = await p.evaluate("""(()=>{ const E=S.fiches.exercices, I=[{exId:E[0].id,niv:1,qte:5},{exId:E[1].id,niv:1,qte:5}], L=(f,pa)=>Object.assign(nouvelleLecon(),{theme:'C',format:f,params:pa,items:I});
          return [tempsWod(L('intervalles',{travail:20,repos:10,tours:4})), tempsWod(L('amrap',{minutes:8,cible:3})), analyse(L('intervalles',{travail:20,repos:10,tours:4}))]; })()""")
        ok("intervalles 20 s / 10 s × 4 tours × 2 exercices : effort 2,7 min, récupération 1,2 min, affichés dans le bilan", r[0] == ["2,7", "1,2"] and "effort ≈ 2,7 min" in r[2] and "récupération ≈ 1,2 min" in r[2], r[:2])
        ok("AMRAP : rien d'inventé (pas de découpage effort / récupération)", r[1] is None, r[1])
        r = await p.evaluate("""[regul('C','bas',9,'borg',0), regul('R','bas',16,'borg',0), regul('C','haut',19,'borg',0), regul('M','haut',8,'borg',0), regul('M','M',14,'borg',0), regul('M','',14,'borg',1), regul('M','',null,'borg',0), rpeVise('M','dix'), rpeVise('M','borg')].map(x=>x.join(' | '))""")
        ok("FC basse + ressenti faible → accélérer si la technique est bonne", "technique est bonne" in r[0], r[0])
        ok("FC basse + ressenti fort → fatigue musculaire, moins de répétitions", "muscles" in r[1] and "moins de répétitions" in r[1], r[1])
        ok("FC haute + ressenti fort → baisser et récupérer", "baisse l'intensité" in r[2], r[2])
        ok("FC haute + ressenti faible → recompter le pouls", "recompte ton pouls" in r[3], r[3])
        ok("tout dans la zone → garder", "garde ces réglages" in r[4], r[4])
        ok("beaucoup de répétitions non valables → qualité d'abord ; rien sans donnée", "non valables" in r[5] and r[6] == "", r[5:7])
        ok("repères 0-10 et 6-20 séparés (aucune conversion)", r[7] == "5 | 6" and r[8] == "13 | 15", r[7:])
        await p.evaluate("aller('fc')"); await p.wait_for_timeout(500); n = await p.locator("[data-pq]").count()
        if n:
            await p.evaluate("document.querySelector('[data-pq=fcmax]').click()"); await p.wait_for_timeout(200); t = await p.inner_text("#pqDlg")
            ok("enseignant : « Pourquoi cette formule ? » → nature, limites, références avec état de vérification", "Tanaka" in t and "Limites" in t and "vérifié" in t and "Cicone" in t, t[:300])
            z = await p.evaluate("getComputedStyle(document.getElementById('pqDlg')).zIndex"); ok("fenêtre au-dessus de tout", int(z) > 100000, z)
            await p.evaluate("document.querySelector('#pqDlg [data-pqx]').click()"); ok("fermeture", await p.locator("#pqDlg").count() == 0)
        else: ok("enseignant : boutons « Pourquoi… » dans Zones et pouls", False, await p.inner_text("#vue"))
        ok("3 justifications, chacune avec nature, limites et références connues", await p.evaluate("Object.values(SAV.POURQUOI).length===3&&Object.values(SAV.POURQUOI).every(x=>x.n&&x.l&&x.r.every(k=>SAV.REFS[k]&&SAV.REFS[k][2]))"))
        await c.close()
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1000}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        await e.goto(B); await e.wait_for_timeout(2500); await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(600)
        await e.evaluate("""(()=>{ const E=S.fiches.exercices; SS.set('age',16); S.lecon=Object.assign(nouvelleLecon(),{titre:'T',theme:'C',format:'intervalles',params:{travail:20,repos:10,tours:1},items:[{exId:E[0].id,niv:1,qte:5}]}); sauver(); aller('lecon'); lancerTimer(); finTimer(); })()"""); await e.wait_for_timeout(300)
        ok("fin du WOD sans donnée : aucune piste affichée", (await e.inner_text("#regulZ")).strip() == "")
        await e.locator("#calque [data-rsv='rpe:9']").click(); await e.wait_for_timeout(150); t = await e.inner_text("#regulZ")
        ok("ressenti 9 en Cardio → piste « plus faible que visé » + rappel douleur / malaise", "plus faible que visé" in t and "préviens ton enseignant" in t, t)
        await e.evaluate("(()=>{ const f=$('#fc'); f.value=120; f.dispatchEvent(new Event('input')); })()"); await e.wait_for_timeout(150); t = await e.inner_text("#regulZ")
        ok("avec une FC de 120 (sous la zone Cardio à 16 ans) → piste FC basse + ressenti faible", "FC basse et effort ressenti faible" in t, t)
        if SH: await e.screenshot(path=SH + "regul.png")
        ok("élève : pas de bouton « Pourquoi… »", await e.evaluate("(aller('fc'), document.querySelectorAll('[data-pq]').length)") == 0)
        await b.close()
    ok("aucune erreur JavaScript", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"\n{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
