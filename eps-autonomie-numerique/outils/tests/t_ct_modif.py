# Cross-training (08/12/2026) : modifier le WOD en direct, sans arrêter les élèves (récupération du circuit à 0), sur tablette et téléphones
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8852", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8852/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès'],u:1}},pend:{},since:0}));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
sec = lambda x: int(x.split(":")[0]) * 60 + int(x.split(":")[1])
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); cp = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await cp.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await cp.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("epsSelectClass('TGT');EPSP.set('ct_tel_prep',10);LS.set('telLib',1);window.CI=Object.assign(nouvelleLecon(),{titre:'Circuit',theme:'R',format:'circuit',params:{tours:3,recupEx:30,recupTour:90},items:[{exId:'squat',niv:2,qte:2},{exId:'pompe',niv:1,qte:2},{exId:'fente',niv:1,qte:2}]});CTD.wodLecon(CI,'TGT');EPST.cur.go('suivi')"); await p.wait_for_timeout(900)
        # tablette élève, en pleine récupération, avec son niveau à lui
        ce = await b.new_context(service_workers="block", viewport={"width": 900, "height": 760}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); await e.goto(B); await e.wait_for_timeout(2500); J = "stLd().items['j|TGT|'+auj()]"
        await e.evaluate("o=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};stPut('j|TGT|'+auj(),o);aller('lecon');S.lecon.items[1].niv=2;sauver();lancerTimer();suivante();for(let i=0;i<2;i++)document.querySelector('[data-cpt=rep]').click()}", await p.evaluate(J)); ok("élève en récupération entre deux exercices", await e.evaluate("TM.P[TM.i].t") == "rest")
        # téléphone
        await p.locator("[data-cts=tel]").click(); await p.wait_for_selector("#ctdQ svg"); ct = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); t = await ct.new_page(); t.on("pageerror", lambda x: errs.append("tel " + str(x)[:300])); await t.goto(await p.evaluate("CTD.lien()")); await t.locator("[data-me]", has_text="Inès").click(timeout=20000); await t.click("[data-a=moi]"); await t.click("[data-a=dep]"); await t.wait_for_selector("[data-r='1']", timeout=16000)
        await t.click("[data-r='1']"); await t.click("[data-r='1']"); await t.wait_for_selector("[data-a=rec]"); k = await t.evaluate("__ctd.me().R.k"); await p.wait_for_function("CTD.lives().length===1", timeout=20000); await p.locator("#ctDir [data-c=min]").click()
        # depuis le Suivi : récupération à 0
        await p.locator("[data-cts=wod]").click(); await p.locator("#ctEn [data-o='0']").click(); m = p.locator("#ctEn [data-q='0:recupEx:-1']"); await shot(p, "reg")
        for _ in range(4): await m.click()
        ok("récupération à 0", "aucune" in await p.locator("#ctEn .p div").nth(1).inner_text()); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(300); ok("les élèves ne sont pas arrêtés", await p.evaluate("CTD.lives().length") == 1)
        await e.evaluate("o=>{stPut('j|TGT|'+auj(),o);tmDirect()}", await p.evaluate(J)); r = await e.evaluate("[TM.P[TM.i].t,TM.P[TM.i].lab,TM.P.filter(x=>x.t==='rest').length,S.lecon.items[1].niv,Object.values(TM.cpt)[0].rep]"); ok("tablette : plus de récupération, exercice suivant tout de suite, niveau et compte gardés", r[0] == "work" and "ush" in r[1] and r[2] == 2 and r[3] == 2 and r[4] == 2, r); await shot(e, "el")
        await t.wait_for_function("/a modifié le WOD/.test(document.body.innerText)&&document.querySelector('[data-r=\"1\"]')", timeout=25000); r = await t.evaluate("(()=>{const m=__ctd.me().R;return [m.k,m.i,m.c[0][0]]})()"); ok("téléphone : même WOD, récupération coupée, compte gardé", r == [k, 1, 2], r); await shot(t, "tel"); await t.click("[data-r='1']"); await t.click("[data-r='1']"); ok("téléphone : exercice suivant sans récupération", "unge" in await t.inner_text(".ex") and await t.locator("[data-a=rec]").count() == 0)
        # intervalles en départ individuel : la place dans la phase est gardée
        await t.click("[data-a=ter]"); await t.click("[data-a=terok]"); await t.click("[data-ra='13']"); await t.click("[data-a=env]"); await p.wait_for_function("stItems('w|tel').length===1&&!CTD.lives().length", timeout=25000)
        await p.evaluate("window.IN=Object.assign(nouvelleLecon(),{titre:'Inter',theme:'C',format:'intervalles',params:{travail:60,repos:20,tours:2},items:[{exId:'squat',niv:1,qte:2},{exId:'burpee',niv:1,qte:2}]});CTD.wodLecon(IN,'TGT')"); await t.wait_for_function("/Inter/.test(document.body.innerText)&&document.querySelector('[data-a=dep]')", timeout=20000); await t.click("[data-a=dep]"); await t.wait_for_selector("[data-r='1']", timeout=16000); await t.click("[data-r='1']"); await p.wait_for_function("CTD.lives().length===1", timeout=20000)
        await p.evaluate("IN.params.travail=80;CTD.wodLecon(IN,'TGT')"); c0 = sec(await t.inner_text("#t")); t0 = time.time(); await t.wait_for_function("/a modifié le WOD/.test(document.body.innerText)", timeout=25000); c1 = sec(await t.inner_text("#t")); dt = time.time() - t0; ok("intervalles : 20 s de plus, place gardée", abs(c1 - (c0 - dt + 20)) <= 3 and (await t.evaluate("__ctd.me().R.c[0][0]")) == 1, [c0, c1, dt])
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
