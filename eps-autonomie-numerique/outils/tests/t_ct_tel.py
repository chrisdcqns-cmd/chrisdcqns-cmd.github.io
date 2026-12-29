# Cross-training (07/12/2026) : « Nouvelle leçon », Connaissances, formes par thème, WOD généré, FC selon le sexe, affiches A3 sur une feuille,
# WOD en direct sur les téléphones (tablette + 2 téléphones, faux script). python3 t_ct_tel.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
import pret
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8847", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8847/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
CL = "{id:'c1',nom:'TGT',u:1,el:['Martin Léa','Durand Hugo','Petit Inès','Moreau Léa']}"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("""(async()=>{ const r=EPSL.add||EPSL.save||EPSL.put; window.__L=Object.keys(EPSL); })()""")
        add = await p.evaluate("""(()=>{ try{ const it={id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès','MOREAU Léa'],u:Date.now()}; const k='eps.lists.v1'; let V=JSON.parse(localStorage.getItem(k)||'null'); V=V&&V.items?V:{items:{},pend:{},since:0}; V.items.c1=it; localStorage.setItem(k,JSON.stringify(V)); return Object.keys(localStorage).filter(x=>/list/.test(x)).join()+' | '+window.__L.join(); }catch(e){ return String(e); } })()""")
        await p.reload(); await p.wait_for_timeout(3500); n = await p.evaluate("classesCT().map(c=>c.nom+':'+EPSL.people(c).map(x=>x.full).join(','))")
        ok("classe de test", len(n) >= 1 and "TGT" in str(n), [n, add])
        await p.evaluate("epsSelectClass('TGT');EPSTCT.go('seq');EPSLC.open&&0")
        await p.wait_for_timeout(800); seg = p.locator(".epst-tb button", has_text="Leçons").first; await seg.click(); await p.wait_for_timeout(700)
        ok("Connaissances dans la barre de Leçon", await p.locator(".epst-tb button", has_text="Connaissances").count() == 1)
        await p.locator("[data-ppmore]").click(); await p.wait_for_timeout(400); nb = await p.locator("[data-ppnew]").count(); await p.locator(".pp-r [data-ppnew]").click(); await p.wait_for_timeout(700); await shot(p, "lecon")
        ok("« Nouvelle leçon » (encadré) crée la leçon et ouvre l'étape 1", nb == 2 and await p.locator("[data-ppf=titre]").count() == 1, nb)
        await p.locator(".pp-lt [data-ppnew]").click(); await p.wait_for_timeout(600); ok("« Nouvelle leçon » (colonne) aussi", "Leçon 2" in await p.evaluate("document.querySelector('.pp-lt2').innerText"), await p.evaluate("document.querySelector('.pp-lt2').innerText"))
        await p.locator(".epst-tb button", has_text="Connaissances").click(); await p.wait_for_timeout(600)
        ok("Connaissances : 5 pages", await p.locator(".bb-nav button").count() == 5 and await p.locator(".bb-nav button").first.is_visible(), await p.evaluate("S.onglet")); await shot(p, "conn")
        for o in ["paser", "formes", "fc", "lexique"]:
            await p.locator(f".bb-nav [data-onglet={o}]").click(); await p.wait_for_timeout(250); ok("page " + o, await p.evaluate("document.querySelector('.bb-nav .on').dataset.onglet") == o); await shot(p, "conn_" + o)
        # FC
        f = await p.evaluate("[fcm(17,'F'),fcm(17,'G'),fcm(17,'')]"); ok("FC max par défaut : Tanaka, 196 pour tous à 17 ans", f == [196, 196, 196], f)
        await p.evaluate("aller('fc')"); await p.evaluate("SS.set('age',17);rendre()"); z = await p.inner_text("#fcZones"); ok("formule écrite sous l'outil, pas de choix fille / garçon", "208 − 0,7 × âge = 208 − 0,7 × 17 = 196" in z and "157 à 176" in z and await p.locator("#fcSexe").count() == 0, z); await shot(p, "fc")
        # 11/12/2026 : « Astrand » (226 − âge pour les filles) retirée, sans fondement ; il reste l'ancienne formule 220 − âge, la même pour tous
        await p.locator("[data-act=fcFormule][data-val='220']").click(); z = await p.inner_text("#fcZones"); ok("220 − âge : 203 pour tous, pas de choix fille / garçon", "220 − 17 = 203" in z and await p.locator("#fcSexe").count() == 0, z); await p.evaluate("SS.set('fcrepos',65);rendre()"); z = await p.inner_text("#fcZones"); ok("FC de repos : calcul affiché", "65 + 0,65 × 138" in z, z); await shot(p, "fc2")
        await p.evaluate("SS.set('sexe','');EPSP.set('ct_fcm','Tanaka');SS.set('fcrepos','');rendre()"); await p.evaluate("PULS={t0:Date.now()-30000,fin:30000};$('#pulsZone').innerHTML=pulsHtml();brancherPuls();$('#pulsN').value=52;$('#pulsN').oninput()"); await p.locator("[data-act=pulsRepos]").click(); z = await p.inner_text("#fcZones")
        ok("FC de repos trop haute (104) : moyenne 75, élève prévenu", "104 au repos, c'est trop élevé" in z and "75 + 0,65 × 121 = 154" in z and "117 à 136" in z and await p.evaluate("[fcRepos(90),fcRepos(91),fcRepos(35),fcRepos(0)]") == [90, 75, 75, 0], z); await shot(p, "fc3")
        await p.locator("[data-act=fcAvec][data-val='0']").click(); z = await p.inner_text("#fcZones"); ok("« Sans FC de repos » : % de FC max, case masquée", "118 à 137" in z and await p.locator("#fcRepos").count() == 0 and await p.evaluate("SS.get('fcrepos')") == "104", z); await shot(p, "fc4"); await p.locator("[data-act=fcAvec][data-val='1']").click(); ok("« Avec » : valeur retrouvée", "117 à 136" in await p.inner_text("#fcZones"))
        await p.locator("[data-act=fcFormule][data-val=Tanaka]").click(); await p.evaluate("SS.del('age');SS.del('sexe');SS.del('fcrepos')")
        # formes par thème + génération
        bad = await p.evaluate("WODS.filter(w=>!THEMES[w.theme].formats.includes(w.format)).map(w=>w.nom+' '+w.theme+' '+w.format)"); print("   WOD types hors formes du thème :", bad)
        await p.evaluate("S.lecon=nouvelleLecon();aller('lecon')"); R = {}
        for t in "RMC": await p.locator(f"#vue [data-theme={t}]").click(); R[t] = await p.evaluate("[...document.querySelectorAll('#vue [data-format]')].map(b=>b.dataset.format)")
        ok("formes : seulement celles du thème", R == {"R": ["circuit", "ctraining", "emom"], "M": ["amrap", "fortime", "echelle", "montante", "deathby"], "C": ["intervalles", "emom", "e2mom"]}, R)
        ok("durée conseillée affichée à la création", "Durée conseillée en Cardio : 12 à 15 min" in await p.inner_text("#vue")); ok("une durée pour chaque forme de chaque thème", await p.evaluate("Object.keys(THEMES).every(k=>formesDe(k).every(f=>SAV.duree(k,f)))"))
        g = await p.evaluate("(()=>{const o=[];Object.keys(THEMES).forEach(t=>formesDe(t).forEach(f=>{const l=SAV.generer({theme:t,format:f,params:{},items:[]});o.push([t,f,l.items.length,l.items.every(i=>exParId(i.exId).themes.includes(t)),CTD.contenu(l).P.length])}));return o})()"); ok("WOD généré pour chaque thème et forme", all(x[2] > 0 and x[3] and x[4] > 1 for x in g), g)
        await p.locator("[data-act=genWod]").click(); await p.wait_for_timeout(300); ok("bouton Générer", await p.evaluate("S.lecon.items.length") == 4); await shot(p, "gen")
        # affiches : une feuille
        await p.evaluate("S.lecon=wodEnLecon(WODS.find(w=>w.format==='amrap'))")
        for k in ["paser", "paserex", "mobiles", "mobR", "mobM", "mobC", "ctrR", "ctrM", "ctrC", "lecR", "lecM", "lecC", "formes", "fc", "lexique", "wod", "tout"]:
            for (fm, pay) in [("A3", "false" if k == "tout" else "true"), ("A4", "false")]:
                html = await p.evaluate(f"SAV.page(SAV.DOCS.{k}(S.lecon),'{fm}',{pay})"); q = await c.new_page(); await q.set_content(html); await q.wait_for_timeout(250)
                pdf = await q.pdf(prefer_css_page_size=True, print_background=True); px = float(await q.evaluate("document.documentElement.dataset.px")); npg = pdf.count(b"/Type /Page\n") + pdf.count(b"/Type /Page ") + pdf.count(b"/Type /Page/")
                ok(f"affiche {k} {fm} : une feuille, texte {px:.0f} px", npg == 1 and px > ((12 if k == "tout" else 17) if fm == "A3" else 7), [npg, px])
                if SH: open(SH + f"af_{k}_{fm}.pdf", "wb").write(pdf)
                await q.close()
        await p.evaluate("SAV.imprimer('paser')"); await p.wait_for_timeout(600); ok("aperçu de l'affiche", await p.locator("#ctImp iframe").count() == 1); await shot(p, "apercu"); await p.locator("#ctImp .x").click()
        # téléphones : AMRAP de 2 exercices
        await p.evaluate("LS.set('telLib',0);EPSP.set('ct_tel_prep',10);S.lecon=Object.assign(nouvelleLecon(),{titre:'Test tel',theme:'M',format:'amrap',params:{minutes:1,cible:3},items:[{exId:'squat',niv:2,qte:3},{exId:'burpee',niv:1,qte:2}]});aller('lecon')")
        await p.locator("[data-act=telWod]").click(); await p.wait_for_timeout(1500); await shot(p, "dir0")
        L = await p.evaluate("CTD.lien()"); ok("QR code, lien sans clé du partage", await p.locator("#ctdQ svg path").count() == 1 and "CLE" not in L, L[:70])
        T = []
        for i in range(2):
            ce = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await ce.new_page(); e.on("pageerror", lambda x, i=i: errs.append("tel%d " % i + str(x)[:300])); await e.goto(L); T.append(e)
        e, e2 = T; await e.wait_for_selector("[data-me]", timeout=15000); ln = await e.evaluate("[...document.querySelectorAll('[data-me]')].map(x=>x.textContent)"); await shot(e, "tel_nom")
        ok("noms : prénom et initiale, homonymes distingués", len(ln) == 4 and len(set(ln)) == 4 and all(len(x) < 12 for x in ln), ln)
        await e.locator("[data-me]", has_text="Hugo").click(); await e.locator("[data-n]").filter(has_text="Inès").click(); await e2.wait_for_selector("[data-me]"); await e2.locator("[data-me]", has_text="Inès").click(); await e2.locator("[data-a=suivre]").click(); await shot(e, "tel_attente")
        await p.wait_for_function("document.querySelector('#ctDir').innerText.includes('Hugo')&&document.querySelector('#ctDir').innerText.includes('2 téléphones')", timeout=20000); ok("la tablette voit le binôme", True)
        await p.locator("#ctDir [data-c=go]").click(); await e.wait_for_selector(".chr", timeout=9000); await e.wait_for_selector("[data-r='1']", timeout=16000); await p.wait_for_timeout(1300)  # pas pile au changement de phase
        tp, te = await asyncio.gather(p.inner_text("#ctdT"), e.inner_text("#t")); sec = lambda t: int(t.split(":")[0]) * 60 + int(t.split(":")[1]); ok("même chrono sur la tablette et le téléphone", abs(sec(tp) - sec(te)) <= 1, [tp, te]); ok("téléphone qui suit seulement : chrono visible", await e2.locator(".chr").count() == 1)
        for _ in range(3): await e.click("[data-r='1']")
        await e.click("[data-r='0']"); await e.click("[data-px=A]"); await shot(e, "tel_run"); ok("3 rep → exercice suivant, no rep compté", "Burpee" in await e.inner_text(".ex") and "1" in await e.inner_text(".no span"), await e.inner_text(".ex"))
        await e.click("[data-r='1']"); await e.click("[data-a=und]"); await e.click("[data-r='1']"); await e.click("[data-r='1']"); ok("tour 2 après le dernier exercice", "Tour 2" in await e.inner_text(".who"), await e.inner_text(".who"))
        await p.locator("#ctDir [data-c=pause]").click(); await e.wait_for_function("document.querySelector('.chr').innerText.includes('En pause')", timeout=12000); await p.locator("#ctDir [data-c=pause]").click(); await e.wait_for_function("!document.querySelector('.chr').innerText.includes('En pause')", timeout=12000); ok("pause et reprise suivies par le téléphone", True)
        await p.wait_for_function("[...document.querySelectorAll('#ctDir td.n')].some(x=>x.textContent==='1')", timeout=20000); ok("no rep remonté sur la tablette", True); await shot(p, "dir1")
        lv = await p.evaluate("CTD.lives()"); ok("carte pour le Suivi", len(lv) == 1 and lv[0]["noms"][0].find("Inès") >= 0 and lv[0]["no"] == 1 and lv[0]["duo"] == 1, lv)
        await p.locator("#ctDir [data-c=stop]").click(); await p.locator("#eps-conf button", has_text="Arrêter").click(); await e.wait_for_selector("[data-ra='7']", timeout=14000); await e.click("[data-ro='6']"); await e.click("[data-ra='7']"); await shot(e, "tel_fin"); await e.click("[data-a=env]"); await e.click("[data-a=ech]")
        await p.wait_for_function("stItems('w|tel').some(x=>x[1].res.rpe===7)", timeout=25000); w = await p.evaluate("stItems('w|tel').map(x=>x[1])"); ok("un seul résultat au carnet (score, no rep, PASER, ressenti)", len(w) == 1 and w[0]["res"]["score"].startswith("1 tour") and w[0]["res"]["duo"]["paser"][0]["l"] == "A" and w[0]["res"]["duo"]["rpeCoach"] == 6 and sum(x["no"] for x in w[0]["res"]["cpt"]) == 1, w)
        # second WOD, même lien : EMOM
        await p.locator("#ctDir [data-c=min]").click(); await p.evaluate("CTD.ouvrir(Object.assign(nouvelleLecon(),{titre:'Emom',theme:'R',format:'emom',params:{minutes:2},items:[{exId:'squat',niv:2,qte:2},{exId:'pompe',niv:1,qte:2}]}))"); ok("même lien pour le WOD suivant", await p.evaluate("CTD.lien()") == L)
        await e.wait_for_function("document.body.innerText.includes('Emom')", timeout=12000); await e.click("[data-a=chn]"); await e.locator("[data-n]").filter(has_text="Léa").first.click(); await p.locator("#ctDir [data-c=go]").click(); await e.wait_for_selector("[data-r='1']", timeout=25000); await e.click("[data-r='1']"); await e.click("[data-r='1']"); ok("EMOM : minute réussie puis repos", "Minute réussie" in await e.inner_text(".ex"), await e.inner_text(".ex")); await shot(e, "tel_emom")
        await p.locator("#ctDir [data-c=min]").click(); await p.evaluate("ctsOpen('TGT')"); await p.wait_for_timeout(1500); ok("Suivi : le téléphone apparaît en carte", await p.locator(".cts-c").count() >= 1); await shot(p, "suivi"); await p.locator("[data-cts=tel]").click()
        await p.locator("#ctDir [data-c=fin]").click(); await p.locator("#eps-conf button", has_text="Terminer").click(); await e.wait_for_function("document.body.innerText.includes(\"C'est terminé\")", timeout=15000); ok("fin du partage annoncée aux téléphones", not await p.evaluate("CTD.actif()"))
        # départ individuel, sur une tablette en portrait (686 px) : choix du WOD depuis le Suivi, chaque téléphone lance son chrono
        await p.set_viewport_size({"width": 686, "height": 1119}); await p.evaluate("LS.set('telLib',1);ctsFermer();Object.keys(stLd().items).filter(k=>k.startsWith('j|')).forEach(k=>stPut(k,Object.assign({},stLd().items[k],{del:1})));CTP.xPut('wod',{id:'u1',nom:'Mon WOD perso',theme:'M',format:'amrap',params:{minutes:1,cible:3},items:[['squat',2,3],['burpee',1,2]],duo:'tour'}); /* « à deux sur ce téléphone » : WOD à se partager (08/12/2026) */CTP.perso(WODS);EPSTCT.go('seq')"); await p.wait_for_timeout(1500)
        ok("686 px : barre unique", await p.evaluate("document.documentElement.classList.contains('eps-1bar')")); await p.locator(".epst-nav button[data-t=suivi]").click(); await p.wait_for_timeout(800)
        ok("Suivi juste sous la barre", abs(await p.evaluate("document.querySelector('#ctSuivi').getBoundingClientRect().top-document.querySelector('.eps-1b').getBoundingClientRect().bottom")) < 2 and await p.locator("[data-cts=t]").is_visible())
        await p.locator("[data-cts=tel]").click(); await p.locator("#ctEn [data-k=add]").click(); ok("« WOD sur les téléphones » sans WOD : fenêtre de choix, mes WOD d'abord", "Mon WOD perso" in await p.inner_text("#ctCh .l")); await p.locator("#ctCh button", has_text="Mon WOD perso").click(); await p.locator("#ctEn [data-k=ok]").click(); await p.wait_for_selector("#ctdQ svg"); await shot(p, "lib0")
        ce = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("lib " + str(x)[:300])); await e.goto(await p.evaluate("CTD.lien()")); await e.locator("[data-me]", has_text="Hugo").click(timeout=20000); await e.locator("[data-a=moi]").click(); await e.click("[data-a=dep]"); ok("l'élève lance seul son chrono", await e.locator(".chr").count() == 1)
        await e.wait_for_selector("[data-r='1']", timeout=16000)
        for _ in range(3): await e.click("[data-r='1']")
        await e.click("[data-a=pau]"); a1 = await e.inner_text("#t"); await e.wait_for_timeout(2200); ok("pause sur le téléphone", a1 == await e.inner_text("#t")); await e.click("[data-a=pau]"); await p.wait_for_function("[...document.querySelectorAll('#ctDir [data-ct]')].some(x=>/\\d:\\d/.test(x.textContent))", timeout=20000); ok("chrono de l'élève sur la tablette", len(await p.evaluate("CTD.lives()")) == 1); await shot(p, "lib1")
        await e.click("[data-a=ter]"); await e.click("[data-a=terok]"); await e.click("[data-ra='6']"); await e.click("[data-a=env]"); await p.wait_for_function("stItems('w|tel').some(x=>x[1].res.rpe===6&&x[1].res.duree>0)", timeout=25000); ok("résultat individuel au carnet", True)
        # un téléphone pour deux : AMRAP (échange à chaque tour), puis intervalles (échange à chaque effort)
        await e.click("[data-a=chn]"); await e.click("[data-a=duo]"); await e.locator("[data-b]", has_text="Inès").click(); await e.click("[data-a=dep]"); await e.wait_for_selector("[data-r='1']", timeout=16000); q0 = await e.inner_text(".who")
        for _ in range(5): await e.click("[data-r='1']")
        q1 = await e.inner_text(".who"); ok("à deux : le tour fini, l'autre pratique", "Hugo D. pratique, Inès P. compte" in q0 and "Inès P. pratique, Hugo D. compte" in q1, [q0, q1]); await e.click("[data-r='0']"); await e.click("[data-a=ter]"); await e.click("[data-a=terok]"); await e.click("[data-ra='13']"); await e.click("[data-rb='15']"); await e.click("[data-a=env]")
        await p.wait_for_function("stItems('w|tel').filter(x=>x[1].res.relais&&x[1].res.rpe!=null).length===2", timeout=25000); w = await p.evaluate("stItems('w|tel').map(x=>x[1]).filter(x=>x.res.relais)"); ok("à deux : un résultat pour chacun", sorted(sum(y["no"] for y in x["res"]["cpt"]) for x in w) == [0, 1], w)
        D2 = await p.evaluate("(()=>{const o={};Object.keys(FORMATS).forEach(f=>{const C=CTD.contenu(Object.assign(nouvelleLecon(),{theme:'C',format:f,params:{},items:[{exId:'squat',niv:1,qte:5},{exId:'burpee',niv:1,qte:5}]}));const s=L=>L.slice(1).filter(x=>x.t==='work').reduce((a,x)=>a+x.s,0);o[f]=[C.u2,s(C.P)?s(C.D)/s(C.P):0]});return o})()"); ok("échange et durée selon la forme", D2 == {"circuit": ["exercice", 0], "ctraining": ["effort", 2], "emom": ["minute", 2], "e2mom": ["bloc", 2], "amrap": ["tour", 1], "fortime": ["tour", 2], "intervalles": ["effort", 2], "echelle": ["palier", 2], "montante": ["palier", 1], "deathby": ["minute", 2]}, D2)
        await p.evaluate("EPSP.set('ct_tel_chg2',3);CTD.ouvrir(Object.assign(nouvelleLecon(),{titre:'Inter',theme:'C',format:'intervalles',params:{travail:9,repos:9,tours:1},items:[{exId:'squat',niv:2,qte:2}]}),'TGT')"); await e.wait_for_function("document.body.innerText.includes('Inter')&&document.querySelector('[data-a=dep]')", timeout=15000); await e.click("[data-a=dep]"); await e.wait_for_selector("[data-r='1']", timeout=16000); await e.click("[data-r='1']"); await e.wait_for_function("document.body.innerText.includes('prend le téléphone')", timeout=12000); await shot(e, "duo"); await e.wait_for_selector(".rs", timeout=25000)
        await p.wait_for_function("document.querySelector('#ctDir .d').innerText.includes('1 répétition')", timeout=25000); ok("intervalles à deux, tablette à jour", True)
        await p.locator("#ctDir [data-c=min]").click(); await p.locator(".epst-nav button[data-t=seq]").click(); await p.wait_for_timeout(1300); ok("Leçon : le Suivi se ferme, l'onglet suit", await p.evaluate("EPSTCT.cur==='seq'&&!ctsOn()"))
        await p.locator("button:visible", has_text="Lancer autrement").or_(p.locator("button:visible", has_text="Lancer sans fiche")).or_(p.locator("button:visible", has_text="Lancer la leçon")).first.click(); await p.locator("[data-jwc]").click(); await p.locator("#ctEn [data-k=add]").click(); await p.locator("#ctCh button", has_text="Mon WOD perso").click(); await p.locator("#ctEn [data-k=ok]").click(); ok("lancement : WOD choisi, pas écrit", "3 Air squat" in await p.inner_text("#lc-launch") and await p.locator("[data-jwt]").count() == 0); await shot(p, "lib2")
        await p.locator("#lc-launch [data-go]").click(); await p.wait_for_timeout(1500); ok("WOD de la leçon posé sur les tablettes", await p.evaluate("(stLd().items['j|TGT|'+auj()]||{}).wod.titre==='Mon WOD perso'&&!stLd().items['j|TGT|'+auj()].del"))
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally:
    srv.terminate(); gs.terminate(); print(f"{sum(1 for r in res if r[1])}/{len(res)}")
