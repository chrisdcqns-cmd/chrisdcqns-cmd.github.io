# Cross-training (09/12/2026) : création du WOD par l'élève sur son téléphone (bloc « Création des élèves » partagé par QR code, « Chacun son départ »).
# Tablette + 1 téléphone, faux script. python3 t_ct_tel_cre.py <racine du dépôt>
import asyncio, sys, subprocess, time, os, json
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8857/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png", full_page=True)
CANON = "const canon=o=>Array.isArray(o)?o.map(canon):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,canon(o[k])])):o;"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        # leçon : un échauffement imposé puis la création des élèves (Mental, 6 min)
        await p.evaluate("""(()=>{ LS.set('telLib',1); EPSP.set('ct_tel_prep',10); const E=Object.assign(nouvelleLecon(),{id:'e1',titre:'Échauffement',echauf:1,theme:'C',format:'circuit',params:{tours:1,recupEx:0,recupTour:0},items:[{exId:'squat',niv:1,qte:2}]});
          const K=Object.assign(nouvelleLecon(),{id:'k1',sit:1,cre:1,titre:'Création des élèves',creQ:'wod',creT:'M',creZ:'',creMin:6,items:[]}); E.suite=[{r:0,l:K}]; window.__L=E; CTD.ouvrir(E,'TGT'); })()""")
        await p.wait_for_timeout(1800); t = await p.inner_text("#ctDir"); await shot(p, "cre_tab0")
        ok("tablette : 2 blocs, dont « Création des élèves »", "2 blocs" in t and "Création" in t and "Les élèves créent leur WOD" in t, t[:300])
        k = await p.evaluate("(()=>{ const K=CTD.kitCre(); return [K.X.length, Object.keys(K.TH).join(''), JSON.stringify(K).length, K.X.every(e=>e.nv.length&&e.id&&e.n), K.TH.M.F.join()]; })()")
        ok("catalogue : exercices visibles, 3 mobiles, méthodes par mobile, moins de 150 Ko", k[0] > 40 and k[1] == "RMC" and k[2] < 150000 and k[3] and "amrap" in k[4], k)
        L = await p.evaluate("CTD.lien()"); ce = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("tel " + str(x)[:300])); await e.goto(L)
        await e.wait_for_selector("[data-me]", timeout=15000); await e.locator("[data-me]", has_text="Hugo").click(); await e.locator("[data-a=moi]").click(); await e.wait_for_selector("[data-a=dep]")
        ok("téléphone : choix des blocs, le second s'appelle « Création »", await e.locator("[data-w]").count() == 2 and "Création" in await e.inner_text("[data-w='1']"), await e.inner_text("#a"))
        # échauffement imposé puis passage au bloc à créer
        await e.click("[data-a=dep]"); await e.wait_for_selector("[data-r='1']", timeout=16000); await e.click("[data-r='1']"); await e.click("[data-r='1']"); await e.wait_for_selector("[data-a=nxt]", timeout=8000); await e.click("[data-a=nxt]")
        await e.wait_for_selector("[data-cf]", timeout=15000); t = await e.inner_text("#a"); await shot(e, "cre_tel1")
        ok("après l'échauffement : écran « Mon WOD », consigne de l'enseignant, pas de chrono lancé", "Mon WOD" in t and "Mental" in t and "6 min environ" in t and await e.locator(".chr").count() == 0, t[:300])
        ok("mobile imposé : pas de choix de mobile ; méthodes du Mental seulement", await e.locator("[data-cth]").count() == 0 and await e.evaluate("[...document.querySelectorAll('[data-cf]')].map(x=>x.dataset.cf).join()") == await p.evaluate("formesDe('M').join()"))
        ok("« C'est prêt » grisé sans exercice", await e.locator("[data-a=cok]").is_disabled())
        await p.wait_for_function("document.querySelector('#ctDir').innerText.includes('Crée son WOD')", timeout=25000); ok("tablette : « Crée son WOD » en face de l'élève", True)
        # AMRAP 6 min par défaut → durée 6 ; ajout de 2 exercices par la fenêtre de choix
        ok("AMRAP : durée calée sur celle demandée (6 min)", "6 min" in await e.inner_text(".cp"), await e.inner_text(".cp"))
        await e.click("[data-a=cadd]"); await e.wait_for_selector("[data-ce]"); n0 = await e.locator("[data-ce]").count(); await e.click("[data-czn=bas]"); n1 = await e.locator("[data-ce]").count(); await e.click("[data-cpc='1']"); n2 = await e.locator("[data-ce]").count(); await shot(e, "cre_tel2")
        ok("choix des exercices : filtres zone du corps et sans matériel", n0 > n1 > 0 and n1 >= n2 > 0, [n0, n1, n2])
        await e.click("[data-czn='']"); await e.click("[data-cpc='0']"); await e.click("[data-ce=squat]"); await e.click("[data-ce=burpee]"); ok("bouton « Ajouter 2 exercices »", "Ajouter 2 exercices" in await e.inner_text("[data-a=cval]")); await e.click("[data-a=cval]")
        ok("2 exercices dans la liste, niveau 2 par défaut", await e.locator(".cx").count() == 2 and await e.locator(".cx .cs .on").count() == 2 and "N2" in await e.inner_text(".cx .cs .on >> nth=0"))
        await e.click("[data-cv='0:1']"); q0 = await e.evaluate("__ctd.me().W.w.it[0][2]"); await e.click("[data-cq='0:1']"); await e.click("[data-cp='minutes:-1']"); w = await e.evaluate("__ctd.me().W.w")
        ok("niveau, quantité et durée réglés en touchant", w["it"][0][1] == 1 and w["it"][0][2] == q0 + 1 and w["p"]["minutes"] == 5, w)
        await e.click("[data-a=cprop]"); t = await e.inner_text("#a"); w2 = await e.evaluate("__ctd.me().W.w"); await shot(e, "cre_tel3")
        ok("« Autre proposition » : exercices sans matériel du mobile, message « proposition à modifier »", len(w2["it"]) == 4 and "proposition" in t and await e.evaluate("__ctd.me().W.w.it.every(x=>{const k=__ctd.kit().X.find(e=>e.id===x[0]);return k.m==='PC'&&k.th.includes('M')})"), w2)
        # message de durée : For Time de 30 tours
        await e.click("[data-cf=fortime]"); 
        for _ in range(6): await e.click("[data-cp='tours:1']")
        t = await e.inner_text("#a"); ok("message quand la durée s'écarte de celle demandée", "ton enseignant demande 6 min" in t, t[-400:])
        # on revient à un AMRAP de 1 min avec squat + burpee, puis « C'est prêt »
        await e.evaluate("(()=>{ const W=__ctd.me().W.w; W.f='amrap'; W.p={minutes:1,cible:3}; W.it=[['squat',2,3],['burpee',1,2]]; delete W.prop; })()"); await e.click("[data-cv='0:2']"); await e.click("[data-a=cok]"); await e.wait_for_selector("[data-a=dep]"); t = await e.inner_text("#a"); await shot(e, "cre_tel4")
        ok("« C'est prêt » : écran de départ avec mon WOD, « Modifier mon WOD »", "Mon WOD" in t and "AMRAP 1 min" in t and "Air squat" in t and await e.locator("[data-a=cmod]").count() == 1, t[:300])
        await e.click("[data-a=cmod]"); await e.wait_for_selector("[data-cf]"); ok("« Modifier mon WOD » rouvre l'écran de création", await e.locator(".cx").count() == 2); await e.click("[data-a=cok]"); await e.wait_for_selector("[data-a=dep]")
        # parité tablette / téléphone pour chaque méthode
        K = await e.evaluate("(()=>{ const ph=__ctd.brut(), o={}; [['circuit',{tours:3,recupEx:10,recupTour:30},'R'],['emom',{minutes:4},'R'],['e2mom',{minutes:6},'C'],['amrap',{minutes:5,cible:3},'M'],['fortime',{tours:2,cap:9},'M'],['intervalles',{travail:30,repos:30,tours:2},'C'],['echelle',{cap:8},'M'],['montante',{minutes:5,pas:2},'M'],['deathby',{minutes:6,pas:1},'M']].forEach(([f,p,th])=>{ const w={id:'t1',e:0,th,f,p,it:[['squat',2,10],['gainage',1,20],['navette',1,2]],z:''}; o[f]={c:__ctd.bati(w,ph),d:__ctd.decr(w),u:__ctd.dureeW(w)}; }); const w={id:'t2',e:1,th:'C',f:'circuit',p:{tours:1,recupEx:0,recupTour:0},it:[['squat',1,5]],z:''}; o.echauf={c:__ctd.bati(w,ph),d:__ctd.decr(w),u:__ctd.dureeW(w)}; return {o,ph}; })()")
        bad = await p.evaluate(CANON + """(K=>{ const bad=[]; Object.keys(K.o).forEach(f=>{ const x=K.o[f], X=CTD.cwC(CTD.cwPropre(x.c.cw),K.ph), a=JSON.stringify(canon(x.c)), b=JSON.stringify(canon(JSON.parse(JSON.stringify(X.C))));
            if(a!==b){ const A=canon(x.c), Bc=canon(JSON.parse(JSON.stringify(X.C))); bad.push(f+' contenu : '+Object.keys(Object.assign({},A,Bc)).filter(k=>JSON.stringify(A[k])!==JSON.stringify(Bc[k])).map(k=>k+' tel='+JSON.stringify(A[k]).slice(0,160)+' tab='+JSON.stringify(Bc[k]).slice(0,160)).join(' ; ')); }
            if(x.d!==decrire(X.l)) bad.push(f+' texte : '+x.d+' ≠ '+decrire(X.l)); if(Math.abs(x.u-dureeEstimee(X.l))>1e-9) bad.push(f+' durée : '+x.u+' ≠ '+dureeEstimee(X.l)); }); return bad; })""", K)
        ok("même contenu, même phrase et même durée que sur la tablette, pour les 9 méthodes et l'échauffement", not bad, bad)
        # le WOD se fait, le résultat arrive dans le carnet avec le WOD de l'élève
        await e.click("[data-a=dep]"); await e.wait_for_selector("[data-r='1']", timeout=16000)
        for _ in range(3): await e.click("[data-r='1']")
        ok("3 rep de squat → burpee", "Burpee" in await e.inner_text(".ex"), await e.inner_text(".ex")); await e.click("[data-r='1']"); await e.click("[data-r='1']"); await e.click("[data-r='0']")
        await p.wait_for_function("(()=>{ const t=document.querySelector('#ctDir').innerText; return /Tour 2/.test(t)&&/Hugo/.test(t); })()", timeout=30000); lv = await p.evaluate("CTD.lives()"); await shot(p, "cre_tab1")
        ok("tablette : suit le WOD créé (tour 2, carte du Suivi avec son titre)", len(lv) == 1 and lv[0]["titre"] == "Mon WOD" and "AMRAP 1 min" in lv[0]["tete"] and lv[0]["no"] == 1, lv)
        await e.wait_for_selector("[data-ra]", timeout=80000); await e.click("[data-ra='14']"); await e.click("[data-a=env]"); await e.wait_for_selector("[data-a=cnew]", timeout=15000)
        ok("fin : « Refaire le WOD » et « Créer un autre WOD »", await e.locator("[data-a=ref]").count() == 1)
        await p.wait_for_function("Object.values(stLd().items).some(o=>o&&o.res&&o.res.tel&&o.res.rpe===14)", timeout=40000); ok("tablette : ressenti Borg 14 affiché tel quel", "14" in await p.inner_text("#ctDir table") and "14/10" not in await p.inner_text("#ctDir table"), await p.inner_text("#ctDir table"))
        r = await p.evaluate("(()=>{ const I=stLd().items, k=Object.keys(I).find(k=>/^w\\|tel/.test(k)), o=I[k]; return {k, noms:o.noms, f:o.wod.format, it:o.wod.items.map(x=>x.exId+':'+x.niv+':'+x.qte).join(), th:o.wod.theme, cpt:o.res.cpt, rpe:o.res.rpe, tete:o.texte.tete, sc:o.res.score}; })()")
        ok("carnet : le WOD de l'élève, ses comptes et son ressenti", r["f"] == "amrap" and r["it"] == "squat:2:3,burpee:1:2" and r["th"] == "M" and r["rpe"] == 14 and "Hugo" in r["noms"][0] and r["cpt"][0]["rep"] == 3 and r["cpt"][1]["rep"] == 2 and r["cpt"][0]["no"] == 1, r)
        await e.click("[data-a=cnew]"); await e.wait_for_selector("[data-cf]"); ok("« Créer un autre WOD » : nouvel écran vide", await e.locator(".cx").count() == 0)
        # rechargement de la page en pleine création : le brouillon est gardé
        await e.click("[data-a=cprop]"); n = await e.locator(".cx").count(); await e.reload(); await e.wait_for_selector(".cx", timeout=20000); ok("page rechargée : le WOD en cours de création est gardé", await e.locator(".cx").count() == n and n > 0)
        # un WOD créé trafiqué est refusé ou corrigé par la tablette
        s = await p.evaluate("[CTD.cwPropre({f:'zzz',th:'M',it:[['squat',1,5]]}), CTD.cwPropre({f:'amrap',th:'M',p:{minutes:99999,cible:'<b>'},it:[['inconnu',1,5],['squat',9,-3]]}), CTD.cwPropre({e:1,f:'deathby',th:'R',it:[['squat',1,5]]})]")
        ok("WOD reçu revérifié : méthode inconnue refusée, valeurs bornées, exercice inconnu écarté", s[0] is None and s[1]["p"]["minutes"] == 600 and s[1]["p"]["cible"] == 0 and len(s[1]["it"]) == 1 and s[1]["it"][0][1] <= 3 and s[1]["it"][0][2] == 1 and s[2]["f"] == "circuit" and s[2]["th"] == "C", s)
        # création seule + « Départ ensemble » : repasse en « Chacun son départ »
        await p.evaluate("(()=>{ CTD._d().lib=0; const K=Object.assign(nouvelleLecon(),{id:'k2',sit:1,cre:1,titre:'Création des élèves',creQ:'tout',creT:'',creZ:'bas',creMin:8,items:[]}); CTD.ouvrir(K,'TGT'); })()"); await p.wait_for_timeout(1500)
        ok("leçon faite de la seule création : « Chacun son départ » repris d'office", await p.evaluate("CTD._d().lib===1&&CTD._d().S.lib===1&&!!CTD._d().C.cre"), await p.evaluate("JSON.stringify([CTD._d().lib,CTD._d().S.lib])"))
        await e.wait_for_selector("[data-cn]", timeout=25000); t = await e.inner_text("#a"); ok("« échauffement puis WOD » : l'élève choisit par quoi commencer", await e.locator("[data-cn]").count() == 2 and "Bas du corps" in t and "8 min environ" in t, t)
        await e.click("[data-cn=e]"); await e.wait_for_selector("[data-a=cadd]"); ok("échauffement : ni mobile ni méthode à choisir, pas de proposition", await e.locator("[data-cf]").count() == 0 and await e.locator("[data-a=cprop]").count() == 0 and "Mon échauffement" in await e.inner_text("h1"))
        await e.click("[data-a=cadd]"); await e.click("[data-ce=squat]"); await e.click("[data-a=cval]"); ok("échauffement : niveau 1 par défaut", "N1" in await e.inner_text(".cx .cs .on >> nth=0")); await e.click("[data-a=cok]"); await e.wait_for_selector("[data-a=dep]"); t = await e.inner_text("#a")
        ok("échauffement prêt : la liste, une fois", "Mon échauffement" in t and "Circuit · 1 tour" in t and "Modifier mon échauffement" in t, t[:200])
        await e.evaluate("(()=>{ const M=__ctd.me(); M.W=null; })()"); await e.click("[data-a=cmod]"); await e.wait_for_selector("[data-cn]"); await e.click("[data-cn=w]"); await e.click("[data-a=cadd]"); ok("WOD ciblé « bas du corps » : la fenêtre de choix s'ouvre sur cette zone", "on" in (await e.get_attribute("[data-czn=bas]", "class") or ""))
        await e.click("[data-czn=haut]"); await e.click("[data-ce=pompe]"); await e.click("[data-a=cval]"); t = await e.inner_text("#a"); ok("exercice hors de la zone demandée : l'élève est prévenu", "surtout une autre zone" in t, t[-300:])
        await b.close()
    ok("aucune erreur JavaScript", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
print(f"\n{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
