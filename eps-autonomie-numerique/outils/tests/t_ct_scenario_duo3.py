# Cross-training (15/12/2026, scénario demandé par l'enseignant pour sa leçon du lendemain) : leçon de 3 WOD, « tout d'un coup » (chaque binôme lance) ;
# les élèves prennent le WOD par le QR code de la tablette ; Inès fait les 3 WOD (athlète) pendant que Hugo est son coach sur son téléphone, puis ils inversent les rôles.
# python3 t_ct_scenario_duo3.py <racine du dépôt>   (lancer depuis outils/tests : faux script mockgs.py)
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8846", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8846/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès','MOREAU Tom'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
LECON = """(()=>{ const W=(t,ex)=>Object.assign(nouvelleLecon(),{titre:t,theme:'C',format:'intervalles',params:{travail:12,repos:2,tours:1},items:[{exId:ex,niv:1,qte:0}]});
  const l=W('WOD A','squat'); l.suite=[{r:8,l:W('WOD B','pompe')},{r:8,l:W('WOD C','burpee')}]; return l; })()"""
async def tel(b, nom):
    c = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await c.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nom + " " + str(x)[:300])); return e
async def unWod(co, at, n, coach, ath):
    """le coach lance le WOD n (0, 1, 2), compte, met les ressentis et envoie ; l'athlète suit"""
    W = "ABC"[n]
    if n and await co.locator("[data-a=nxt]").count(): await co.click("[data-a=nxt]")
    else:
        await co.wait_for_selector("[data-a=dep]", timeout=40000); await co.click("[data-a=dep]")
    EXN = ["squat", "push-up", "burpee"][n]
    await co.wait_for_selector("#t", timeout=30000); tc = await co.inner_text("body"); ok(f"{coach} coach de {ath} : WOD {W} lancé", EXN in tc.lower(), tc[:200])
    try:
        await at.wait_for_function("d=>document.querySelector('#t')&&document.body.innerText.toLowerCase().includes(d)", arg=EXN, timeout=15000); ok(f"WOD {W} : le téléphone de l'athlète {ath} suit (chrono et exercice)", True)
    except Exception as e:
        await shot(at, f"at_{ath}_{n}_KO"); ok(f"WOD {W} : le téléphone de l'athlète {ath} suit (chrono et exercice)", False, (await at.inner_text("#a"))[:200])
    await co.wait_for_selector("[data-r='1']", timeout=30000)
    for _ in range(3): await co.click("[data-r='1']")
    await co.wait_for_selector("[data-ra]", timeout=40000)
    if await co.locator("[data-ro]").count(): await co.click("[data-ro='12']")
    await co.click("[data-ra='14']"); await co.click("[data-a=env]"); await co.wait_for_timeout(1500); await shot(co, f"co_{ath}_{n}_env"); await shot(at, f"at_{ath}_{n}_env")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT')"); await p.wait_for_timeout(500)
        # la leçon du jour (3 WOD), puis le QR code sur la tablette, chacun son départ
        await p.evaluate("EPSP.set('ct_tel_prep',10);LS.set('telLib',1);CTD.wodLecon(" + LECON + ",'TGT');CTD.ouvrir(null,'TGT')"); await p.wait_for_selector("#ctdQ svg", timeout=15000); await shot(p, "qr")
        ok("tablette : QR code affiché pour la leçon du jour", True)
        L = await p.evaluate("CTD.lien()")
        hu = await tel(b, "Hugo"); ine = await tel(b, "Inès")
        await hu.goto(L); await hu.locator("[data-me]", has_text="Hugo").click(timeout=20000); await hu.locator("[data-n]", has_text="Inès").click()
        await ine.goto(L); await ine.locator("[data-me]", has_text="Inès").click(timeout=20000); await ine.click("[data-a=ath]"); await ine.locator("[data-co]", has_text="Hugo").click(); await ine.wait_for_timeout(500)
        t = await hu.inner_text("#a"); ok("Hugo : coach d'Inès, choix WOD 1 / 2 / 3", "Tu es le coach de" in t and await hu.locator("[data-w]").count() == 3, t[:300]); await shot(hu, "hu0")
        ok("phrase d'aide : coach (un téléphone chacun ou un seul)", "Touche « Démarrer », compte REP" in await hu.inner_text("#a") and "inversez les rôles" in await hu.inner_text("#a"))
        ok("phrase d'aide : athlète (ne touche à rien)", "ne touche à rien" in await ine.inner_text("#a"))
        for n in range(3): await unWod(hu, ine, n, "Hugo", "Inès")
        await hu.wait_for_timeout(500)
        ok("fin du WOD 3, coach : phrase pour inverser (un ou deux téléphones)", "Les 3 WOD sont faits" in await hu.inner_text("#a") and "Un seul téléphone" in await hu.inner_text("#a"), (await hu.inner_text("#a"))[:400])
        await ine.wait_for_function("document.body.innerText.includes('Les 3 WOD sont faits')", timeout=15000); ok("fin du WOD 3, athlète : phrase pour inverser", True)
        await p.wait_for_function("stItems('w|tel').filter(x=>/Inès/.test(x[1].noms[0])).length>=3", timeout=40000)
        R = await p.evaluate("stItems('w|tel').map(x=>[x[1].wod.titre,x[1].noms.join(' / ')]).sort()")
        ok("tablette : les 3 WOD d'Inès, comptés par Hugo", sorted(x[0] for x in R if "Inès" in x[1].split(" / ")[0]) == ["WOD A", "WOD B", "WOD C"] and all("Hugo" in x[1] for x in R), R)
        await shot(hu, "hu_fin"); await shot(ine, "ine_fin")
        # on inverse les rôles
        ti = await ine.inner_text("#a"); ok("Inès, fin des 3 WOD : bouton « Changer de rôle »", await ine.locator("[data-a=chn]").count() >= 1, ti[:300])
        await ine.click("[data-a=chn]"); await ine.wait_for_timeout(400)
        if await ine.locator("[data-n]", has_text="Hugo").count() == 0 and await ine.locator("[data-me]", has_text="Inès").count(): await ine.locator("[data-me]", has_text="Inès").click()
        await ine.locator("[data-n]", has_text="Hugo").click(timeout=10000)
        await hu.click("[data-a=chn]"); await hu.wait_for_timeout(400)
        if await hu.locator("[data-a=ath]").count() == 0 and await hu.locator("[data-me]", has_text="Hugo").count(): await hu.locator("[data-me]", has_text="Hugo").click()
        await hu.click("[data-a=ath]"); await hu.locator("[data-co]", has_text="Inès").click(); await hu.wait_for_timeout(500)
        t = await ine.inner_text("#a"); ok("Inès devient coach de Hugo : son téléphone repart du WOD 1 (rien à toucher)", "Tu es le coach de" in t and await ine.locator("[data-w]").count() == 3 and await ine.locator("[data-w='0'].on").count() == 1 and "WOD A" in t, t[:300]); await shot(ine, "ine_coach")
        for n in range(3): await unWod(ine, hu, n, "Inès", "Hugo")
        await p.wait_for_function("stItems('w|tel').filter(x=>/Hugo/.test(x[1].noms[0])).length>=3", timeout=40000)
        R = await p.evaluate("stItems('w|tel').map(x=>[x[1].wod.titre,x[1].noms.join(' / ')]).sort()")
        ok("tablette : les 3 WOD de Hugo, comptés par Inès ; 6 résultats en tout", len(R) == 6 and sorted(x[0] for x in R if x[1].startswith("DURAND Hugo") or x[1].split(" / ")[0].endswith("Hugo") or "Hugo" in x[1].split(" / ")[0]) == ["WOD A", "WOD B", "WOD C"], R)
        ok("aucune erreur de script", not errs, errs)
        await b.close()
try: asyncio.run(main())
except Exception as ex:
    import traceback; traceback.print_exc(); res.append(("déroulement du test", False, str(ex)[:300]))
finally:
    srv.terminate(); gs.terminate()
    bad = [r for r in res if not r[1]]; print(f"\n{len(res)} contrôles, {len(bad)} échec(s)"); sys.exit(1 if bad else 0)
