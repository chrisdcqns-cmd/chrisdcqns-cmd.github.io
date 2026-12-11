# Cross-training (08/12/2026) : leçon simple sans fiche (échauffement + WOD créés en touchant), méthodes de travail claires, EMOM en trois variantes
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8853", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8853/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPST.cur.go('seq')"); await p.wait_for_timeout(1200)
        await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(700); await p.locator("#ctLj button", has_text="Composer la leçon du jour").first.click();  # 11/12/2026 : segment retiré (doublon), bouton « Composer la leçon du jour » await p.wait_for_selector("#ctEn"); await shot(p, "0"); ok("leçon simple : fenêtre vide, sans fiche", "Pars d'un modèle" in await p.inner_text("#ctEn") and await p.locator("#ctEn textarea").count() == 0)
        await p.locator("#ctEn [data-k=ech]").click(); await p.fill("#ctPx input", "jumping"); await p.locator("#ctPx .g button").first.click(); await p.fill("#ctPx input", "pompe"); await p.locator("#ctPx .g button").first.click(); await p.locator("#ctPx [data-k=ok]").click()
        for _ in range(3): await p.locator("#ctEn [data-qi='0:0:1']").click()
        await shot(p, "1"); t = await p.inner_text("#ctEn .w.ou"); ok("échauffement : exercices touchés, quantités au + / −", "Jumping" in t and "sans arrêt" in t, t[:300])
        await p.locator("#ctEn [data-k=new]").click(); await p.locator("#ctEn [data-fm=emom]").click(); t = await p.inner_text("#ctEn .dc"); ok("EMOM : toute la liste à chaque minute, par défaut", "chaque minute : toute la liste" in t and "Le temps qui reste = repos" in t, t)
        await p.locator("#ctEn [data-xa='1']").click()
        for i in range(3): await p.locator("#ctPx .g button").nth(i).click()
        await p.locator("#ctPx [data-k=ok]").click(); await p.locator("#ctEn [data-em=blocs]").click(); t = await p.inner_text("#ctEn .dc"); await shot(p, "2"); ok("EMOM par blocs : 12 min, 3 exercices → 4 min chacun", "4 fois de suite (4 min)" in t, t)
        pl = await p.evaluate("(()=>{const l=CTD.chaine(Object.assign(nouvelleLecon(),{format:'emom',emode:'blocs',items:[1,2,3].map(()=>({exId:'squat',niv:1,qte:5}))}))[0].l;return [emomPlan(l,12,l.items).map(x=>x[0]).join(''),emomPlan(Object.assign(l,{emode:'liste'}),2,l.items)[1].length,emomPlan(Object.assign(l,{emode:'tour'}),4,l.items).map(x=>x[0]).join(''),CTD.contenu(Object.assign(l,{emode:'blocs',params:{minutes:6}})).P.filter(x=>x.t==='work').map(x=>x.it[0][0]).join('')]})()")
        ok("plan des minutes (tablette et téléphone)", pl == ["000011112222", 3, "0120", "001122"], pl)
        await p.locator("#ctEn [data-th=M]").click(); t = await p.inner_text("#ctEn .dc"); ok("mobile Mental : ses méthodes, phrase claire", "Le plus de tours possible" in t and await p.locator("#ctEn [data-fm=circuit]").count() == 0, t)
        await p.locator("#ctEn [data-k=new]").click(); t = await p.inner_text("#ctEn .w.ou .dc"); ok("circuit : aucune récupération par défaut", "Aucune récupération imposée" in t, t); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(300); ok("bloc sans exercice : signalé, rien de perdu", await p.locator("#ctEn").count() == 1)
        await p.locator("#ctEn [data-xa='2']").click(); await p.locator("#ctPx .g button").nth(2).click(); await p.locator("#ctPx [data-k=ok]").click(); await p.locator("#ctEn [data-pz='0']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(500)
        J = await p.evaluate("stLd().items['j|TGT|'+auj()]"); ok("leçon du jour : échauffement puis 2 WOD", J["wod"].get("echauf") == 1 and len(J["wod"]["suite"]) == 2 and J["wod"]["suite"][0]["l"]["format"] == "amrap", str(J)[:300])
        ce = await b.new_context(service_workers="block", viewport={"width": 900, "height": 760}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); await e.goto(B); await e.wait_for_timeout(2500)
        await e.evaluate("o=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};stPut('j|TGT|'+auj(),o);aller('lecon')}", J); await shot(e, "el"); ok("élève : l'échauffement d'abord", await e.evaluate("S.lecon.echauf") == 1 and "Début" in await e.inner_text(".jw"))
        await e.evaluate("lancerTimer();suivante();finTimer()"); await e.wait_for_timeout(400); r = await e.evaluate("[S.lecon.format,!!TM,TM&&TM.P[0].lab,stItems('w|').length]"); ok("échauffement fini : pas de résultat à noter, le WOD 1 s'enchaîne", r[0] == "amrap" and r[1] and r[3] == 0, r)
        # situation dans la leçon
        await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(800); await p.locator("#ctLj button").first.click(); await p.locator("#ctEn [data-k=sit]").click(); await p.locator("#ctEn [data-k=ok]").click(); ok("situation vide : signalée", await p.locator("#ctEn").count() == 1)
        await p.fill("#ctEn [data-st$=':titre']", "Gainage à deux"); await p.fill("#ctEn [data-st$=':cons']", "Tenir la planche face à face."); await p.fill("#ctEn [data-st$=':crQ']", "30 s sans poser les genoux"); await shot(p, "sit"); await p.locator("#ctEn [data-pz='0']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(400)
        J2 = await p.evaluate("stLd().items['j|TGT|'+auj()]"); t = await p.inner_text("#ctLj"); ok("situation gardée dans la leçon du jour", J2["wod"]["suite"][-1]["l"].get("sit") == 1 and "Situation · Gainage à deux" in t, t[:300])
        await e.evaluate("o=>{if(TM){clearInterval(TM.iv);TM=null}fermer();const s=o.wod.suite[2].l,w=o.wod.suite[0].l;stPut('j|TGT|'+auj(),Object.assign({},o,{wod:Object.assign({},s,{suite:[{r:0,l:w}]})}));jwSet(0,0);aller('lecon')}", J2); t = await e.inner_text("#vue"); await shot(e, "elsit"); ok("élève : consigne et critère de réussite", "Tenir la planche" in t and "Je réussis si" in t and "30 s sans poser" in t, t[:300])
        await e.locator("[data-act=sitOk]").click(); await e.wait_for_timeout(300); ok("« C'est fait » : le WOD suivant", await e.evaluate("S.lecon.format") == "amrap" and await e.locator("[data-act=timer]").count() == 1)
        # envoi bloc par bloc
        await p.locator("#ctLj button").first.click(); await p.locator("#ctEn [data-o='1']").click(); await p.locator("#ctEn [data-dp='1']").click(); n = await p.locator("#ctEn .w").count(); ok("bloc dupliqué", n == 5, n); await p.locator("#ctEn [data-pz='1']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(400)
        J3 = await p.evaluate("stLd().items['j|TGT|'+auj()]"); t = await p.inner_text("#ctLj"); await shot(p, "pas"); ok("bloc par bloc : rien d'envoyé au départ", J3["wod"].get("pas") == 1 and "0 sur 5" in t and "▶ Lancer" in t, t[:200])
        await e.evaluate("o=>{localStorage.removeItem('ct_jw');stPut('j|TGT|'+auj(),o);aller('lecon')}", J3); ok("élève : attend l'envoi", "va envoyer la suite" in await e.inner_text("#vue"))
        await p.locator("#ctLj button", has_text="▶ Lancer").first.click(); await p.wait_for_timeout(300); J4 = await p.evaluate("stLd().items['j|TGT|'+auj()]"); await e.evaluate("o=>{stPut('j|TGT|'+auj(),o);aller('lecon')}", J4); ok("1er envoi : l'échauffement seul", await e.evaluate("S.lecon.echauf") == 1 and await e.locator(".jw").count() == 0)
        await p.locator("#ctLj button", has_text="▶ Lancer").first.click(); await p.wait_for_timeout(300); J5 = await p.evaluate("stLd().items['j|TGT|'+auj()]"); r = await e.evaluate("o=>{stPut('j|TGT|'+auj(),o);const s=jwSuivre();aller('lecon');return [s,S.lecon.format,document.querySelectorAll('.jw button').length]}", J5); ok("2e envoi : les tablettes passent au bloc envoyé", r == [True, "amrap", 2] and J5["ouv"] == 2, r)
        # 08/12/2026 (refonte) : clair par défaut, bandeau du jour, fenêtre de lancement, autre jour, préparation détaillée repliée
        ok("thème clair par défaut", not await p.evaluate("document.documentElement.classList.contains('ct-sombre')"))
        await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(800); t = await p.inner_text(".pp-today"); ok("bandeau du jour : la leçon composée, plus « Pas de leçon prévue »", "Pas de leçon prévue" not in t and "min" in t, t[:200])
        ok("un seul encadré dans la page, préparation détaillée repliée", await p.locator("[id=ctLj]").count() == 1 and not await p.locator(".pp-g2").is_visible() and await p.locator("[data-ppmore]").count() == 1)
        await p.locator("[data-ppmore]").click(); await p.wait_for_timeout(400); ok("« Préparation détaillée » : les étapes d'origine reviennent", await p.locator(".pp-g2").is_visible()); await p.locator("[data-ppmore]").click(); await p.wait_for_timeout(300)
        await p.locator(".pp-today [data-eps-llaunch]").click(); await p.wait_for_timeout(900); t = await p.inner_text("#lc-launch"); await shot(p, "lance"); ok("« Lancer la leçon » : la leçon du jour est déjà dedans", "Modifier ou ajouter un WOD" in t and "Choisir un WOD" not in t, t[-400:]); await p.evaluate("document.getElementById('lc-launch').remove()")
        await p.locator("#ctLj button", has_text="Préparer un autre jour").click(); await p.wait_for_timeout(300); d = await p.input_value("#ctAJd"); await p.locator("#ctLj button", has_text="Composer la leçon de ce jour").click(); await p.locator("#ctEn [data-k=new]").first.click(); await p.locator("#ctEn [data-xa='0']").click(); await p.locator("#ctPx .g button").nth(3).click(); await p.locator("#ctPx [data-k=ok]").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(600)
        r = await p.evaluate("d=>{const J=stLd().items['j|TGT|'+d], T=stLd().items['j|TGT|'+auj()]; return [!!(J&&!J.del&&J.wod&&J.wod.items.length===1), CTD.chaine(T.wod).length, d>auj()]}", d); t = await p.inner_text("#ctLj"); await shot(p, "autre"); ok("« Préparer un autre jour » : leçon posée ce jour-là, celle d'aujourd'hui intacte", r == [True, 5, True] and "Modifier" in t and "Un autre jour" in t, [r, t[-200:]])
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
