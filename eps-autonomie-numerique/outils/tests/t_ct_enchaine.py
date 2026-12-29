# Cross-training (08/12/2026) : plusieurs WOD dans la leçon avec un repos entre eux (Suivi, leçon lancée, tablette élève, téléphones dans les deux départs)
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8848", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8848/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès'],u:1}},pend:{},since:0}));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await c.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("epsSelectClass('TGT');EPSP.set('ct_tel_prep',10);[['u1','Alpha','M','amrap',{minutes:1,cible:3},'squat'],['u2','Beta','R','circuit',{tours:1,recupEx:0,recupTour:0},'pompe'],['u3','Gamma','M','amrap',{minutes:2,cible:3},'burpee']].forEach(x=>CTP.xPut('wod',{id:x[0],nom:x[1],theme:x[2],format:x[3],params:x[4],items:[[x[5],1,2]],duo:'tour'})); /* 08/12/2026 : « à deux sur ce téléphone » seulement pour effort = repos ou un WOD à se partager */rendre();const K='eps.lecons.crosstraining.v1',V=JSON.parse(localStorage[K]||'null')||{items:{},pend:{},since:0};V.items.L1={id:'L1',titre:'Leçon 1',sits:[],cls:['TGT'],statut:'ok',u:Date.now()};localStorage[K]=JSON.stringify(V);EPSLC.ctl.start('TGT','L1')"); await p.wait_for_timeout(900)
        await p.evaluate("ctsOpen('TGT')"); await p.wait_for_timeout(500); await p.locator("[data-cts=wod]").click(); await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh .l button", has_text="Alpha").click(); await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh .l button", has_text="Beta").click()
        ok("repos proposé : 3 min", "3:00" in await p.inner_text("#ctEn .r")); await p.locator("#ctEn [data-m='1']").click(); await shot(p, "en"); ok("− 30 s", "2:30" in await p.inner_text("#ctEn .r"))
        for _ in range(4): await p.locator("#ctEn [data-m='1']").click()
        await p.locator("#ctEn [data-pz='0']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(1500); t = await p.inner_text("#ctSuivi .cts-dr"); ok("Suivi : les deux WOD et le repos (déroulé de la leçon)", "Alpha" in t and "repos 0:30" in t.lower() and "Beta" in t, t); await shot(p, "suivi")
        v = await p.evaluate("Object.keys(localStorage).filter(k=>k!=='ct.v1'&&(localStorage[k]||'').includes('Alpha + Beta')).join()"); ok("gardé dans la leçon lancée et dans sa fiche", len(v.split(",")) >= 2, v)
        J = await p.evaluate("localStorage['ct.v1']")
        # tablette élève
        ce = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 760}); await ce.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); e.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await e.goto(B); await e.evaluate("j=>localStorage.setItem('ct.v1',j)", J); await e.reload(); await e.wait_for_timeout(3000)
        await e.evaluate("S.classe='c1';SS.set('classe','c1');S.groupe={noms:['DURAND Hugo']};SS.set('groupe',JSON.stringify(S.groupe));document.querySelectorAll('.epsg').forEach(x=>x.remove());aller('lecon')"); await e.wait_for_timeout(500)
        ok("élève : WOD 1 chargé, suite visible", await e.evaluate("S.lecon.titre") == "Alpha" and await e.locator(".jw button").count() == 2, await e.evaluate("[S.lecon.titre,S.classe,nomClasse(),JSON.stringify(leconDuJour())]")); await shot(e, "el1")
        await e.evaluate("lancerTimer();suivante();finTimer()"); await e.evaluate("sauverResultat()"); await e.wait_for_timeout(500); r = await e.evaluate("[S.lecon.titre,TM&&TM.P[0].t,TM&&TM.P[0].s,TM&&TM.P[0].lab,S.lecon.suite||null]"); ok("WOD 1 enregistré : le repos puis le WOD 2", r[0] == "Beta" and r[1] == "rest" and 25 <= r[2] <= 30 and r[4] is None, r); await shot(e, "el2")
        await e.evaluate("suivante();finTimer();sauverResultat()"); await e.wait_for_timeout(300); r = await e.evaluate("[TM,S.onglet,stItems('w|').map(x=>x[1].wod.titre).sort().join()]"); ok("deux résultats au carnet, pas de 3e WOD", r == [None, "carnet", "Alpha,Beta"], r)
        # l'enseignant change le WOD 1 : la tablette le prend
        await p.locator("[data-cts=wod]").click(); await p.locator("#ctEn [data-o='0']").click(); await p.locator("#ctEn [data-c='0']").click(); await p.locator("#ctCh .l button", has_text="Gamma").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(300)
        o = await p.evaluate("stLd().items['j|TGT|'+auj()]"); await e.evaluate("o=>{stPut('j|TGT|'+auj(),o);jwSet(0);aller('lecon')}", o); ok("WOD changé dans le Suivi : repris sur la tablette", await e.evaluate("S.lecon.titre") == "Gamma"); ok("titre de la leçon à jour", o["titre"] == "Gamma" and len(o["wod"]["suite"]) == 1, o)
        # téléphones, chacun son départ
        await p.evaluate("LS.set('telLib',1);CTD.wodLecon((()=>{const M=n=>wodEnLecon(WODS.find(w=>w.nom===n));const l=M('Alpha');l.suite=[{r:30,l:M('Beta')}];return l})(),'TGT')"); await p.locator("[data-cts=tel]").click(); await p.wait_for_selector("#ctdQ svg"); await shot(p, "dir_lib")
        ct = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); t = await ct.new_page(); t.on("pageerror", lambda x: errs.append("tel " + str(x)[:300])); await t.goto(await p.evaluate("CTD.lien()"))
        await t.locator("[data-me]", has_text="Hugo").click(timeout=20000); await t.click("[data-a=moi]"); ok("téléphone : choix WOD 1 / WOD 2", await t.locator("[data-w]").count() == 2); await shot(t, "t0"); await t.click("[data-a=dep]"); await t.wait_for_selector("[data-r='1']", timeout=16000)
        for _ in range(3): await t.click("[data-r='1']")
        await t.click("[data-a=ter]"); await t.click("[data-a=terok]"); await t.wait_for_selector("#rs"); await t.wait_for_timeout(1500); await shot(t, "t1"); await t.click("[data-ra='6']"); await t.click("[data-a=env]"); await t.wait_for_selector("[data-a=plt]"); tx = await t.inner_text("body"); ok("ressenti envoyé : repos avant le WOD 2, décompté depuis la fin", "Repos avant le WOD 2" in tx and 20 <= int((await t.inner_text("#t")).split(":")[1]) <= 29, tx); await shot(t, "t2")
        await p.wait_for_function("stItems('w|tel').some(x=>x[1].wod.titre==='Alpha'&&x[1].res.rpe===6)", timeout=25000); ok("résultat du WOD 1 sur la tablette", True)
        await p.wait_for_function("/WOD 2 · /.test(document.querySelector('#ctDir .d').innerText)", timeout=20000); await shot(p, "dir_lib2"); await t.reload(); await t.wait_for_selector("[data-a=plt]", timeout=12000); ok("page rechargée : toujours au WOD 2", "Repos avant le WOD 2" in await t.inner_text("body")); await t.click("[data-a=plt]"); await t.wait_for_selector("[data-r='1']", timeout=14000); ok("WOD 2 : son exercice", "ush" in await t.inner_text(".ex"), await t.inner_text(".ex"))
        await t.click("[data-r='1']"); await t.click("[data-r='1']"); await t.click("[data-ra='8']"); ok("dernier WOD : plus de repos annoncé", await t.locator("#rs").count() == 0); await t.click("[data-a=env]"); await p.wait_for_function("stItems('w|tel').some(x=>x[1].wod.titre==='Beta'&&x[1].res.rpe===8)", timeout=25000); ok("résultat du WOD 2 sur la tablette", True)
        # un téléphone pour deux
        await t.click("[data-a=chn]"); await t.click("[data-a=duo]"); await t.locator("[data-b]", has_text="Inès").click(); await t.click("[data-w='0']"); await t.click("[data-a=dep]"); await t.wait_for_selector("[data-r='1']", timeout=16000)
        for _ in range(4): await t.click("[data-r='1']")
        await t.click("[data-a=ter]"); await t.click("[data-a=terok]"); await t.click("[data-ra='13']"); await t.click("[data-rb='13']"); await t.click("[data-a=env]"); await t.wait_for_selector("[data-a=plt]"); ok("à deux : même enchaînement", "Hugo" in await t.inner_text(".who") and "Repos avant le WOD 2" in await t.inner_text("body"), await t.inner_text("body")); await shot(t, "t3")
        # départ ensemble
        await p.locator("#ctDir [data-m='0']").click(); await p.locator("#eps-conf button", has_text="Continuer").click(timeout=4000); await p.wait_for_timeout(800); await t.wait_for_function("/Ton enseignant va lancer|Quel est ton nom|Pour qui/.test(document.body.innerText)", timeout=15000)
        if await t.locator("[data-me]").count(): await t.locator("[data-me]", has_text="Hugo").click()
        if await t.locator("[data-a=moi]").count(): await t.click("[data-a=moi]")
        await p.locator("#ctDir [data-c=go]").click(); await t.wait_for_timeout(3000)
        for _ in range(3):
            if await t.locator("[data-a=moi]").count(): await t.click("[data-a=moi]")
            await t.wait_for_timeout(400)
        await t.wait_for_selector("[data-r='1']", timeout=25000); await t.click("[data-r='1']"); await t.click("[data-r='1']"); await p.locator("#ctDir [data-c=stop]").click(); await p.locator("#eps-conf button", has_text="Arrêter").click(); await p.wait_for_timeout(600)
        ok("ensemble : le repos part tout seul sur la tablette", "Repos avant le WOD 2" in await p.inner_text("#ctDir"), await p.inner_text("#ctDir .g")); await shot(p, "dir_ens"); await t.wait_for_selector("[data-ra='7']", timeout=12000); await t.click("[data-ra='7']"); await t.click("[data-a=env]")
        await t.wait_for_function("/Repos avant le WOD 2/.test(document.body.innerText)", timeout=15000); ok("ensemble : ressenti noté, puis le repos sur le téléphone", True); await t.wait_for_selector("[data-r='1']", timeout=35000); ok("ensemble : le WOD 2 démarre partout", "ush" in await t.inner_text(".ex")); await p.wait_for_function("stItems('w|tel').some(x=>x[1].wod.titre==='Alpha'&&x[1].res.rpe===7)", timeout=25000); ok("ensemble : résultat du WOD 1 gardé", True)
        await p.locator("#ctDir [data-c=fin]").click(); await p.locator("#eps-conf button", has_text="Terminer").click(); await t.wait_for_function("document.body.innerText.includes(\"C'est terminé\")", timeout=15000); ok("fin du partage", not await p.evaluate("CTD.actif()"))
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally:
    srv.terminate(); gs.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if all(res) else 1)
