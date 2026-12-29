# Cross-training (17/12/2026) : téléphones, dispensé qui coache seulement et deuxième observateur (élève greffé), faux script.
# Le téléphone de l'athlète n'a pas de bouton REP / NO REP et suit le chrono du coach (relais par la tablette) ; à la fin, retour du coach
# (problème vu + proposition), réponse de l'athlète, récapitulatif de l'enseignant. python3 t_ct_coach.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8846", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8846/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès','MOREAU Tom'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print("✅" if c else "❌", t, "" if c else x, flush=True)
WOD = "Object.assign(nouvelleLecon(),{titre:'Duo',theme:'C',format:'intervalles',params:{travail:6,repos:4,tours:1},items:[{exId:'squat',niv:2,qte:0},{exId:'burpee',niv:1,qte:0}],aff:Object.assign({},AF0,{avis:%d})})"
async def tel(b, nom):
    c = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await c.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nom + " " + str(x)[:300])); return e
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT')"); await p.wait_for_timeout(500)
        await p.evaluate("EPSP.set('ct_tel_prep',10);CTD.ouvrir(" + (WOD % 0) + ",'TGT')"); await p.wait_for_timeout(1500); L = await p.evaluate("CTD.lien()")
        co = await tel(b, "coach"); o2 = await tel(b, "o2"); at = await tel(b, "athlète")
        await co.goto(L); await co.locator("[data-me]", has_text="Hugo").click(timeout=20000); t = await co.inner_text("#a")
        ok("écran du rôle : « dispensé » et « deuxième observateur » proposés", await co.locator("[data-a=dsp]").count() == 1 and await co.locator("[data-a=o2]").count() == 1 and "greffes" in t, t[-500:])
        await co.locator("[data-n]", has_text="Inès").click(); await co.wait_for_selector("[data-a=dep]")
        await o2.goto(L); await o2.locator("[data-me]", has_text="Léa").click(timeout=20000); await o2.click("[data-a=o2]"); t = await o2.inner_text("#a"); ok("2e observateur : choix de l'élève à observer", "Deuxième observateur" in t, t[:200])
        await o2.locator("[data-n]", has_text="Inès").click(); await o2.wait_for_selector("[data-a=dep]"); await o2.wait_for_timeout(600); t = await o2.inner_text("#a"); ok("2e observateur : consigne sur son écran", "Deuxième observateur" in t or "2e observateur" in t, t[:400])
        await at.goto(L); await at.locator("[data-me]", has_text="Inès").click(timeout=20000); await at.click("[data-a=ath]"); await at.locator("[data-co]", has_text="Hugo").click(); await at.wait_for_timeout(400)
        await co.click("[data-a=dep]"); await o2.click("[data-a=dep]"); await at.wait_for_selector("#t", timeout=25000); ok("athlète : le chrono suit le coach malgré le 2e observateur", True)
        await co.wait_for_selector("[data-r='1']", timeout=20000); await o2.wait_for_selector("[data-r='1']", timeout=20000)
        for i in range(3): await co.click("[data-r='1']")
        await o2.click("[data-r='1']"); await o2.click("[data-r='0']"); await o2.wait_for_timeout(300)
        for e in (co, o2):
            await e.wait_for_selector("[data-ro]", timeout=40000); await e.click("[data-ro='14']"); await e.click("[data-ra='15']")
        await o2.click("[data-a=env]"); await o2.wait_for_timeout(2500); await co.click("[data-a=env]")
        await p.wait_for_function("Object.entries(stLd().items).some(([k,o])=>k.startsWith('w|tel')&&o&&o.res&&o.res.duo&&o.res.duo.coach2)", timeout=40000)
        R = await p.evaluate("Object.entries(stLd().items).filter(([k,o])=>k.startsWith('w|tel')&&o&&!o.del).map(([k,o])=>[o.noms,o.res.duo,o.res.cpt.map(x=>[x.rep,x.no])])")
        ok("un seul résultat : Inès compté par Hugo, Léa en 2e observateur", len(R) == 1 and "Inès" in R[0][0][0] and "Hugo" in R[0][1]["coach"] and "Léa" in R[0][1]["coach2"] and R[0][2][0][0] == 3, R)
        # dispensé : Tom coache Léa, pas d'inversion proposée
        await p.evaluate("fermer();CTD.ouvrir(" + (WOD % 0).replace("'Duo'", "'Disp'") + ",'TGT')"); ds = await tel(b, "dispensé")
        await ds.goto(L); await ds.locator("[data-me]", has_text="Tom").click(timeout=20000); await ds.wait_for_timeout(1500); await ds.click("[data-a=dsp]"); await ds.locator("[data-n]", has_text="Léa").click(); await ds.wait_for_selector("[data-a=dep]")
        t = await ds.inner_text("#a"); ok("dispensé : il coache, pas d'inversion", "dispensé" in t and "inversez" not in t, t[:400])
        await ds.click("[data-a=dep]"); await ds.wait_for_selector("[data-r='1']", timeout=20000); await ds.click("[data-r='1']"); await ds.wait_for_selector("[data-ro]", timeout=40000); await ds.click("[data-ro='12']"); await ds.click("[data-ra='13']"); await ds.click("[data-a=env]"); await ds.wait_for_timeout(500)
        t = await ds.inner_text("#a"); ok("dispensé, fin : il reste coach", "tu restes coach" in t or "inversez" not in t, t[:400])
        await p.wait_for_function("Object.values(stLd().items).some(o=>o&&o.wod&&o.wod.titre==='Disp'&&o.res&&o.res.duo)", timeout=40000)
        r = await p.evaluate("Object.values(stLd().items).find(o=>o&&o.wod&&o.wod.titre==='Disp'&&o.res&&o.res.duo).res.duo"); ok("résultat : Léa athlète, Tom coach dispensé", "Léa" in r["ath"] and "Tom" in r["coach"] and "Tom" in (r.get("disp") or ""), r)
        ok("aucune erreur de script", not errs, errs)
        await b.close()
try: asyncio.run(main())
except Exception as ex:
    import traceback; traceback.print_exc(); res.append(("déroulement du test", False, str(ex)[:200]))
finally:
    srv.terminate(); gs.terminate()
    bad = [r for r in res if not r[1]]; print(f"\n{len(res)} contrôles, {len(bad)} échec(s)"); sys.exit(1 if bad else 0)
