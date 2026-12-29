# Cross-training (17/12/2026) : déroulement à deux choisi à la création de la leçon (ensemble, inversion à chaque WOD, tous les WOD puis on inverse) ; méthode imposée à la création des élèves
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8857/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','LEROY Inès'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 686, "height": 1000}); await c.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("epsSelectClass('TGT');[['u1','Alpha','M','amrap',{minutes:1,cible:3},'squat'],['u2','Beta','R','circuit',{tours:1,recupEx:0,recupTour:0},'pompe']].forEach(x=>CTP.xPut('wod',{id:x[0],nom:x[1],theme:x[2],format:x[3],params:x[4],items:[[x[5],1,2]]}));rendre()")
        await p.evaluate("ctLeconSimple('TGT')"); await p.wait_for_timeout(500)
        await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh .l button", has_text="Alpha").click(); await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh .l button", has_text="Beta").click()
        t = await p.inner_text("#ctEn"); ok("création de la leçon : « À deux : déroulement », 4 choix", "À DEUX : DÉROULEMENT" in t.upper() and await p.locator("#ctEn [data-drm]").count() == 4, t[-600:])
        await p.locator("#ctEn [data-drm=ac]").click(); ok("qui commence : 3 choix une fois le déroulement à deux choisi", await p.locator("#ctEn [data-dpm]").count() == 3); await p.locator("#ctEn [data-dpm='1']").click(); await p.locator("#ctEn [data-k=cre]").click(); ok("création des élèves : méthode imposable", await p.locator("#ctEn [data-cfm=fortime]").count() == 1)
        ok("création des élèves : « Aucun mobile précis » proposé", await p.locator("#ctEn [data-cth='*']").count() == 1); await p.locator("#ctEn [data-cfm=fortime]").click(); ok("méthode imposée affichée", "For Time" in await p.inner_text("#ctEn .w.ou .t em"))
        await p.locator("#ctEn [data-s='2']").click(); await p.locator("#ctEn [data-pz='0']").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_timeout(1200)
        J = await p.evaluate("stLd().items['j|TGT|'+auj()]"); ok("leçon du jour : déroulement « tous les WOD, puis on inverse »", J["wod"]["aff"].get("dr") == "ac", J["wod"].get("aff"))
        r = await p.evaluate("(()=>{const l={creQ:'wod',creF:'fortime',creMin:10};return [creTxt(l),creNouveau('w',l).format,CTD.contenuCre?1:1]})()"); ok("élève : WOD créé en For Time", "For Time" in r[0] and r[1] == "fortime", r)
        r = await p.evaluate("(()=>{const w=creNouveau('w',{creT:'*',creQ:'wod'});return [w.libre,w.theme,formesTous().length>formesDe('R').length,creTxt({creQ:'wod',creT:'*'})]})()"); ok("aucun mobile précis : WOD libre, toutes les méthodes", r[0] == 1 and r[2] and "aucun mobile précis" in r[3], r)
        Js = await p.evaluate("localStorage['ct.v1']")
        ce = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 760}); await ce.add_init_script("window.EPS_OPT_OUVERT=1;try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300])); e.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await e.goto(B); await e.evaluate("j=>localStorage.setItem('ct.v1',j)", Js); await e.reload(); await e.wait_for_timeout(3000)
        await e.evaluate("S.classe='c1';SS.set('classe','c1');S.groupe={noms:['MARTIN Léa','DURAND Hugo']};SS.set('groupe',JSON.stringify(S.groupe));document.querySelectorAll('.epsg').forEach(x=>x.remove());aller('lecon')"); await e.wait_for_timeout(500)
        t = await e.inner_text("#vue"); ok("élèves : un seul départ, athlète Léa, coach Hugo", await e.locator("[data-act=timer]").count() == 0 and "ATHLÈTE MARTIN LÉA, COACH DURAND HUGO" in t.upper() and "inversez" in t, t[:500])
        F = "S.duoNext=true;lancerTimer();S.duoNext=false;suivante();finTimer();sauverResultat()"
        await e.evaluate(F); await e.wait_for_timeout(400); r = await e.evaluate("[S.lecon.titre,roles().ath,!!(TM&&TM.duo)]"); ok("WOD 1 fini : WOD 2, mêmes rôles, en athlète / coach", r == ["Beta", "MARTIN Léa", True], r)
        await e.evaluate("suivante();finTimer();sauverResultat()"); await e.wait_for_timeout(400); r = await e.evaluate("[S.lecon.titre,roles().ath,jw().i,jwAcInv(),!!TM]"); ok("WOD 2 fini : rôles inversés, retour au WOD 1", r == ["Alpha", "DURAND Hugo", 0, True, False], r)
        await e.evaluate(F); await e.wait_for_timeout(400); await e.evaluate("suivante();finTimer();sauverResultat()"); await e.wait_for_timeout(400)
        r = await e.evaluate("[S.onglet,stItems('w|').map(x=>x[1].res.duo.ath).join()]"); ok("2e tour fini : carnet, 4 résultats (Léa puis Hugo athlète)", r[0] == "carnet" and r[1].count("DURAND Hugo") == 2 and r[1].count("MARTIN Léa") == 2, r)
        # inversion à chaque WOD
        await e.evaluate("j=>{const J=stLd().items['j|TGT|'+auj()];J.wod.aff.dr='wod';stPut('j|TGT|'+auj(),J);LS.set('jw',null);LS.set('jwf',null);LS.set('jwac',null);LS.set('jwr',null);LS.set('jwdp',null);S.groupe={noms:['MARTIN Léa','DURAND Hugo']};SS.set('groupe',JSON.stringify(S.groupe));aller('lecon')}", None)
        await e.evaluate(F); await e.wait_for_timeout(400); r = await e.evaluate("[S.lecon.titre,roles().ath,!!TM]"); ok("inversion à chaque WOD : même WOD, Hugo athlète", r == ["Alpha", "DURAND Hugo", False], r)
        await e.evaluate(F); await e.wait_for_timeout(400); r = await e.evaluate("[S.lecon.titre,!!(TM&&TM.duo)]"); ok("puis le WOD 2", r == ["Beta", True], r)
        await e.evaluate("j=>{const J=stLd().items['j|TGT|'+auj()];J.wod.aff.dr='ens';stPut('j|TGT|'+auj(),J);if(TM){clearInterval(TM.iv);TM=null};fermer();LS.set('jw',null);aller('lecon')}", None)
        ok("ensemble : pas de bouton athlète / coach", await e.locator("[data-act=timerDuo]").count() == 0 and "ensemble" in await e.inner_text("#vue"))
        # qui commence : au choix des élèves, puis imposé (2e)
        RZ = "j=>{const J=stLd().items['j|TGT|'+auj()];J.wod.aff.dr='wod';J.wod.aff.dp=j;stPut('j|TGT|'+auj(),J);if(TM){clearInterval(TM.iv);TM=null};fermer();LS.set('jw',null);LS.set('jwf',null);LS.set('jwac',null);LS.set('jwr',null);LS.set('jwdp',null);S.groupe={noms:['MARTIN Léa','DURAND Hugo']};SS.set('groupe',JSON.stringify(S.groupe));aller('lecon')}"
        await e.evaluate(RZ, ""); await e.wait_for_timeout(400); t = await e.inner_text("#vue")
        ok("au choix : « Qui commence ? » avec un bouton par élève", "Qui commence" in t and await e.locator("[data-act=timerDuo]").count() == 2, t[:400])
        await e.locator("[data-act=timerDuo][data-p='2']").click(); await e.wait_for_timeout(400); r = await e.evaluate("[roles().ath,roles().coach,!!(TM&&TM.duo)]"); ok("Hugo choisi : athlète Hugo, coach Léa, chrono lancé", r == ["DURAND Hugo", "MARTIN Léa", True], r)
        await e.evaluate(RZ, "2"); await e.wait_for_timeout(400); t = await e.inner_text("#vue")
        ok("imposé (2e) : un seul bouton, athlète Hugo", await e.locator("[data-act=timerDuo]").count() == 1 and "ATHLÈTE DURAND HUGO, COACH MARTIN LÉA" in t.upper() and "Qui commence" not in t, t[:400])
        await e.locator("[data-act=timerDuo]").click(); await e.wait_for_timeout(300); await e.evaluate("if(TM){clearInterval(TM.iv);TM=null};fermer();aller('lecon')"); await e.wait_for_timeout(300); t = await e.inner_text("#vue")
        ok("imposé : pas de double inversion après abandon du chrono", "ATHLÈTE DURAND HUGO, COACH MARTIN LÉA" in t.upper() and await e.evaluate("roles().ath") == "DURAND Hugo", t[:300])
        # dispensé (coache seulement) et élève greffé
        await e.evaluate("S.groupe=null;SS.del('groupe');S.choixGroupe=null;aller('groupe')"); await e.wait_for_timeout(400)
        ok("choix du groupe : « Dispensé » et « Je me greffe » proposés", await e.locator("[data-gn='MARTIN Léa']").count() == 1)
        await e.locator("[data-gn='MARTIN Léa']").click(); await e.wait_for_timeout(200)
        ok("modes dispensé / greffe présents", await e.locator("[data-gmode=disp]").count() == 1 and await e.locator("[data-gmode=greffe]").count() == 1)
        await e.locator("[data-gmode=disp]").click(); await e.locator("[data-gn='DURAND Hugo']").click(); await e.locator("[data-act=groupeOk]").click(); await e.wait_for_timeout(500)
        r = await e.evaluate("[S.groupe.disp,roles().ath,roles().coach,(changerRole(),roles().ath)]"); ok("dispensé : Léa coache seulement, Hugo athlète, pas d'inversion", r == ["MARTIN Léa", "DURAND Hugo", "MARTIN Léa", "DURAND Hugo"], r)
        ok("note « dispensé : il coache seulement »", "coache seulement" in await e.inner_text("#vue"))
        await e.evaluate("S.groupe=null;SS.del('groupe');S.choixGroupe=null;aller('groupe')"); await e.wait_for_timeout(300)
        await e.locator("[data-gn='LEROY Inès']").click(); await e.locator("[data-gmode=greffe]").click(); await e.locator("[data-gn='MARTIN Léa']").click(); await e.locator("[data-gn='DURAND Hugo']").click(); await e.wait_for_timeout(200)
        ok("greffe : choix « en même temps que » ou « dispensé »", await e.locator("[data-gav]").count() == 3)
        await e.locator("[data-gav='1']").click(); await e.locator("[data-act=groupeOk]").click(); await e.wait_for_timeout(500)
        r = await e.evaluate("[S.groupe.noms.join(),S.groupe.g.n,S.groupe.g.avec]"); ok("greffé : Inès en même temps que Hugo (le 2e)", r == ["MARTIN Léa,DURAND Hugo", "LEROY Inès", "DURAND Hugo"], r)
        t = await e.inner_text("#vue"); ok("note : Inès fait le WOD en même temps que Hugo", "LEROY Inès fait les WOD en même temps que DURAND Hugo" in t and "coach en ce moment" in t, t[:300])
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
