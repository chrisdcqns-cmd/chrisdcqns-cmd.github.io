# Cross-training (29/12/2026) : « Remplacer par… » pour l'élève blessé ou en difficulté, liste corrigée par l'enseignant, gêne jamais enregistrée
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8871/eps-autonomie-numerique/crosstraining/"
LST = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
W = "{titre:'WOD test',theme:'R',format:'circuit',params:{tours:3,recupEx:0,recupTour:60},items:[{exId:'squat',niv:3,qte:12},{exId:'pompe',niv:2,qte:12},{exId:'planche',niv:2,qte:30}]}"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1100}); await c.add_init_script(LST)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3000)
        await p.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};window._w=%s;stPut('j|TGT|'+auj(),{c:'TGT',date:auj(),mode:'impose',wod:Object.assign(nouvelleLecon(),_w)});aller('lecon')" % W); await p.wait_for_timeout(700)
        ok("WOD imposé affiché", await p.evaluate("verrou().wod&&S.lecon.items.length===3"), await p.evaluate("JSON.stringify([verrou().wod,S.lecon.items])"))
        ok("un bouton par exercice", await p.locator("#vue [data-remp]").count() == 3)
        await p.locator("[data-remp='0']").click(); ok("cinq gênes", await p.locator("[data-rempg]").count() == 5)
        await p.locator("[data-rempg='0:saut']").click(); t = await p.locator("[data-rempx]").first.get_attribute("data-rempx"); ok("pas de saut : squat niveau 2 d'abord", t == "0:squat:2", t)
        await p.locator("[data-rempg='0:g']").click(); L = await p.evaluate("[...document.querySelectorAll('[data-rempx]')].map(b=>b.dataset.rempx.split(':')[1])"); print("   genou :", L)
        ok("genou : aucun exercice qui charge le genou", L and all("g" not in x for x in await p.evaluate("(L)=>L.map(i=>BIB.CHARGE[i])", L)), L); ok("genou : prévenir l'enseignant", await p.locator(".rmp .alerte").count() == 1)
        if SH: await p.screenshot(path=SH + "eleve.png", full_page=True)
        await p.locator("[data-rempx]").first.click(); await p.wait_for_timeout(300); s = await p.evaluate("JSON.stringify(S.lecon.items[0])"); ok("exercice remplacé, origine gardée", '"rp":"squat"' in s and '"rn":3' in s, s)
        ok("la gêne n'est écrite nulle part", await p.evaluate("!Object.values(localStorage).some(v=>/\"rempl\"|\"gene\"/.test(v))")); await p.evaluate("rendre()"); ok("le remplacement tient quand l'écran se redessine", await p.evaluate("S.lecon.items[0].rp") == "squat")
        await p.evaluate("(()=>{const o=stLd().items['j|TGT|'+auj()];o.wod=JSON.parse(JSON.stringify(o.wod));o.wod.items[1].qte=20;stPut('j|TGT|'+auj(),o);rendre()})()"); ok("WOD modifié par l'enseignant : remplacement gardé, reste mis à jour", await p.evaluate("S.lecon.items[0].rp==='squat'&&S.lecon.items[1].qte===20"), await p.evaluate("JSON.stringify(S.lecon.items)"))
        if SH: await p.screenshot(path=SH + "eleve2.png", full_page=True)
        await p.evaluate("lancerTimer()"); ok("le WOD se lance avec le nouvel exercice", await p.evaluate("!!TM&&!JSON.stringify(TM.P).includes('Air squat')")); await p.evaluate("clearInterval(TM.iv);TM=null;document.querySelector('#calque').innerHTML='';rendre()")
        await p.locator("[data-remp0='0']").click(); ok("remis comme avant", await p.evaluate("S.lecon.items[0].exId==='squat'&&S.lecon.items[0].niv===3&&S.lecon.items[0].qte===12&&!S.lecon.items[0].rp"))
        # pendant le WOD : ✋ Enseignant → « J'ai mal ou je ne peux pas »
        await p.evaluate("lancerTimer();suivante();compter('rep');compter('rep')"); await p.wait_for_timeout(2600)
        if SH: await p.screenshot(path=SH + "wod0.png")
        await p.locator("#eps-callb").click(timeout=5000); await p.wait_for_timeout(200)
        if SH: await p.screenshot(path=SH + "wod1.png")
        await p.locator("[data-xt]").click(); ok("WOD en pause, exercice en cours déjà choisi", await p.evaluate("TM.enPause") and "Air squat" in await p.inner_text(".rmp-l button.on")); e0 = await p.evaluate("ecoule()")
        await p.locator("[data-malg=g]").click(); await p.wait_for_timeout(1500)
        if SH: await p.screenshot(path=SH + "wod2.png")
        await p.locator("[data-malx]").first.click()
        if SH: await p.screenshot(path=SH + "wod3.png")
        ok("rien n'est envoyé avant la confirmation", await p.evaluate("!Object.values(localStorage).some(v=>v.includes('ai mal ou je'))"))
        await p.locator("[data-mal=fin]").click(); r = await p.evaluate("[TM.enPause,TM.i,TM.P.length,exCourant().exId,S.lecon.items[0].rp,Math.round(ecoule()/1000)]"); ok("WOD repris au même endroit avec le nouvel exercice", r[0] is False and r[1] == 1 and r[3] == "pont" and r[4] == "squat" and abs(r[5] - e0 / 1000) < 1.2, [r, e0])
        await p.wait_for_timeout(2300); await p.evaluate("suivante()"); await p.locator("#eps-callb").click(); await p.locator("[data-xt]").click(); await p.locator("[data-malg=e]").click(); await p.locator("[data-malx]").first.click(); await p.locator("[data-mal=appel]").click(); await p.wait_for_timeout(400)
        c0 = await p.evaluate("JSON.stringify(Object.keys(localStorage).map(k=>localStorage[k]).filter(v=>v.includes('ai mal ou je')))"); ok("appel confirmé : envoyé avec le changement, sans la partie du corps", "Push-up" in c0 and "paule" not in c0.split("ai mal ou je")[1][:80], c0[:400]); ok("après l'appel : le WOD attend en pause", await p.evaluate("TM.enPause&&!!document.querySelector('[data-act=tmPause]')"))
        await p.locator("[data-act=tmPause]").first.click(); ok("l'élève reprend quand il veut", await p.evaluate("!TM.enPause"))
        for f in ["circuit", "emom", "e2mom", "amrap", "fortime", "intervalles", "ctraining", "echelle", "montante", "deathby"]:
            z = await p.evaluate("f=>{clearInterval(TM&&TM.iv);TM=null;S.lecon=Object.assign(nouvelleLecon(),{theme:'R',format:f,items:[{exId:'squat',niv:2,qte:10},{exId:'pompe',niv:1,qte:10}]});lancerTimer();suivante();const n=TM.P.length;const x=epsCallExtra();x.go(()=>{});BIB.malClic({malg:'g'});const b=document.querySelector('[data-malx]');BIB.malClic({malx:b.dataset.malx});BIB.malClic({mal:'fin'});return [n===TM.P.length,TM.i,exCourant()&&exCourant().exId]}", f)
            if not (z[0] and z[1] == 1 and z[2] and z[2] != "squat"): ok("changement pendant le WOD : " + f, False, z)
        ok("changement pendant le WOD : les 10 méthodes", True); await p.evaluate("clearInterval(TM.iv);TM=null;fermer()")
        v = await p.evaluate("(()=>{const V=[];S.fiches.exercices.forEach(e=>BIB.GENES.forEach(([g])=>{const R=BIB.remplacer(e,g,{niv:2,theme:e.themes[0]});if(R.length<2)V.push(e.id+':'+g+':'+R.length);if(/^[gde]$/.test(g)&&R.some(([x])=>BIB.CHARGE[x.id].includes(g)))V.push('!'+e.id+g)}));return V})()"); ok("52 exercices × 5 gênes : toujours au moins deux propositions sûres", not v, v)
        ok("table complète", await p.evaluate("S.fiches.exercices.filter(e=>BIB.CHARGE[e.id]==null).length") == 0)
        c2 = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1100}); await c2.add_init_script(LST + "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"); q = await c2.new_page(); q.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await q.goto(B); await q.wait_for_timeout(3000)
        await q.evaluate("epsSelectClass('TGT');document.querySelectorAll('.epsg').forEach(x=>x.remove());ouvrirFiche('squat',2)"); await q.wait_for_timeout(300); a = await q.evaluate("BIB.remplacer(exParId('squat'),'g',{niv:2})[0][0].id")
        await q.locator("[data-rempoff]").first.click(); ok("enseignant : exercice retiré de la liste", await q.evaluate("BIB.remplacer(exParId('squat'),'g',{niv:2})[0][0].id") != a)
        if SH: await q.locator("[data-rempadd]").scroll_into_view_if_needed(); await q.screenshot(path=SH + "prof.png")
        await q.locator("[data-rempadd]").click(); await q.fill("#ctPx input", "wall sit"); await q.locator("#ctPx .g button").first.click(); ok("enseignant : exercice ajouté en tête", await q.evaluate("BIB.remplacer(exParId('squat'),'g',{niv:2})[0][0].id") == "chaise")
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
