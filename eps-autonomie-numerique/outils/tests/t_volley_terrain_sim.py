# 🎬 Simulation complète d'une leçon de volley avec une tablette par terrain (14/12/2026, demande de l'enseignant : « vérifie que tout fonctionne,
# simule un match, des résultats, envoie-moi des captures ») : situation de match créée dans la fiche ; Suivi : mode « une tablette par terrain »,
# équipes installées, situation envoyée ; tablette du terrain : situation en grand + bandeau des équipes, essais et validation par équipe ;
# Suivi → 🏐 Matchs : situation de match choisie, équipes et observateurs placés ; tablette du terrain : présents et prêts, match à 11 points
# avec zones ★ / ⛔, fin automatique, bilan, enregistrement ; Suivi : résultats. Captures si SHOTS=<dossier>.
# python3 t_volley_terrain_sim.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH_DIR = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8857/eps-autonomie-numerique/volley/"; G = "http://127.0.0.1:8899/exec"; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX", "Léa FOURNIER", "Tom GIRARD", "Inès BONNET", "Nathan LAMBERT"]
SH = "localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));" + SH + "}catch(e){}"
FICHE = {"id": "Ltest", "titre": "Construire l'attaque", "num": "3", "seq": "Volley-ball", "but": "Construire en 3 touches", "statut": "ok", "sits": [
  {"t": "Situation 1 · Passe haute à deux", "cons": "A lance, B renvoie en passe haute au-dessus du filet.", "crQ": "7 passes réussies sur 10"},
  {"t": "Situation 2 · Réception vers le passeur", "cons": "Renvoyer haut vers le passeur.", "crQ": "Renvoyer haut vers le passeur"}], "u": 1}
LEC = "try{if(!localStorage.getItem('eps.lecons.volley.v1'))localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:{Ltest:" + json.dumps(FICHE) + "},pend:{Ltest:1},since:0}))}catch(e){}"
async def T(p, sel): return await p.evaluate("(function(){var o=document.querySelector(%s);return o?o.innerText:''})()" % json.dumps(sel))
async def wait(q, js, n=12, ms=1500):
    r = None
    for i in range(n):
        r = await q.evaluate(js)
        if r: return r
        await q.wait_for_timeout(ms)
    return r
N = [0]
async def shot(p, name, full=False):
    await p.evaluate("(function(){var b=document.querySelector('#vsnp .pbtn');if(b)b.click();var x=document.getElementById('vsnp');if(x)x.remove()})()"); await p.wait_for_timeout(150)
    if not SH_DIR: return
    N[0] += 1; await p.screenshot(path=os.path.join(SH_DIR, "%02d_%s.png" % (N[0], name)), full_page=full)
async def main():
    R = []; E = []
    def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:300]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 900}); await ct.add_init_script(SEED + LEC + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
        p = await ct.new_page(); p.set_default_timeout(8000); p.on("pageerror", lambda e: E.append("prof " + str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(4500)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        # 1) la situation de match dans la fiche
        await p.evaluate("EPSLC.open('edit','Ltest')"); await p.wait_for_timeout(800)
        await p.evaluate("document.querySelector('[data-addsm]').click()"); await p.wait_for_timeout(400)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-mod]'),x=>/Zone arrière/.test(x.innerText))[0].click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-fn=\"11\"]').click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm .bd').scrollTop=430"); await p.wait_for_timeout(150)
        xy = await p.evaluate("(function(){var s=document.querySelector('#vsmct');s.scrollIntoView({block:'center'});var pt=s.createSVGPoint();pt.x=780;pt.y=450;var q=pt.matrixTransform(s.getScreenCTM());return [q.x,q.y]})()")
        await p.mouse.click(xy[0], xy[1]); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-zm=\"x\"]').click()"); await p.wait_for_timeout(150)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-rg]'),x=>/Autopasse|3 touches/.test(x.innerText)).forEach(b=>b.click())"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-ob=\"a3\"]').click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsmct').scrollIntoView({block:'start'})"); await p.wait_for_timeout(150)
        await shot(p, "fenetre_situation_de_match")
        await p.evaluate("document.querySelector('#vsm [data-ok]').click()"); await p.wait_for_timeout(500)
        ok("fiche : situation de match ajoutée", await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items.Ltest;return V.sits.some(function(s){return s.sm&&s.sm.zones.r1c0&&s.sm.zones.r0c0})})()"))
        await p.evaluate("(function(){var b=[].slice.call(document.querySelectorAll('[data-smed]')).pop();b.closest('.lc-box').scrollIntoView({block:'start'})})()"); await p.wait_for_timeout(300)
        await shot(p, "fiche_situation_de_match")
        await p.evaluate("(function(){var o=document.querySelector('.lc-ov');if(o)o.style.display='none'})()")
        # 2) leçon lancée, équipes, une tablette par terrain, installation
        await p.evaluate("EPSLC.ctl.start('%s','Ltest')" % CL); await p.wait_for_timeout(400)
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx'),T(2,'Les Ours')];c.plans={};c.plans[today()]={tab:{},ins:{1:{eq:['q0','q1']},2:{eq:['q2']}},ter:{},u:Date.now()};save();try{EPSD.appel.set(c.nom,[])}catch(e){}})()""")
        await p.evaluate("tmodeSet('ter');ttabSet(1,'tab1');ttabSet(2,'tab2')"); await p.evaluate("syCycle()"); await p.wait_for_timeout(3500)
        cc = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cc.add_init_script(SEED + "localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab1',nom:'Tablette 1'}));localStorage.setItem('eps.teach.until','0');")
        q = await cc.new_page(); q.set_default_timeout(8000); q.on("pageerror", lambda e: E.append("tab1 " + str(e)[:200])); q.on("dialog", lambda d: asyncio.ensure_future(d.accept())); await q.goto(B)
        await q.wait_for_timeout(9000)
        # 3) situations : envoi, tablette du terrain
        await p.evaluate("vTab('sit')"); await p.wait_for_timeout(300)
        i1 = await p.evaluate("snSources(C()).findIndex(function(x){return /Situation 1/.test(x.t)})")
        await p.evaluate("SNCALL=0;snOpen('%d')" % i1); await p.wait_for_timeout(200); await p.evaluate("snSendNow('%d')" % i1); await p.wait_for_timeout(600); await p.evaluate("syCycle()")
        await p.evaluate("(function(){var m=document.getElementById('vsnm');if(m)m.remove()})()"); await p.wait_for_timeout(200)
        await shot(p, "suivi_situations")
        tv = await wait(q, "(function(){try{terAuto();renderCoach()}catch(e){}var t=(document.querySelector('#coach')||{}).innerText||'';return /Touchez le nom de votre équipe/.test(t)&&/Situation 1/.test(t)?t:''})()", 14, 1500)
        ok("tablette du terrain 1 : la situation envoyée en grand et le bandeau des équipes (Aigles, Lynx)", bool(tv) and "Les Aigles" in tv and "Les Lynx" in tv, (tv or await T(q, "#coach"))[:300])
        pop = await q.evaluate("!!document.getElementById('vsnp')")
        ok("nouvelle situation annoncée une fois sur la tablette du terrain (« On y va »)", pop)
        await q.evaluate("document.querySelector('#vsnp .pbtn').click()"); await q.wait_for_timeout(200)
        await shot(q, "terrain_situation_bandeau")
        await q.evaluate("terTeam('q0')"); await q.wait_for_timeout(400)
        ok("équipe touchée : pas de seconde annonce", not await q.evaluate("!!document.getElementById('vsnp')"))
        tt = await T(q, "#coach")
        ok("un appui sur « Les Aigles » : leurs essais par élève et « Situation validée »", "notez vos réussites" in tt and await q.evaluate("document.querySelectorAll('#coach .vess [data-ej]').length") >= 10 and "Situation validée" in tt, tt[:300])
        await q.evaluate("(function(){var B=document.querySelectorAll('#coach .vess [data-ej]');for(var i=0;i<7;i++)B[i].click()})()"); await q.wait_for_timeout(300)
        await q.evaluate("(function(){var x=document.querySelector('#coach .vess');if(x)x.scrollIntoView({block:'center'})})()"); await q.wait_for_timeout(200)
        await shot(q, "terrain_equipe_essais")
        ok("7 sur 10 : objectif atteint", "objectif atteint" in await T(q, "#coach .vess"))
        await q.evaluate("(function(){var b=document.querySelector('#coach .snco .snval');if(b)b.click()})()"); await q.wait_for_timeout(300)
        ok("situation validée pour Les Aigles", await q.evaluate("Object.keys((coC().equipes.find(function(t){return t.id==='q0'}).valid)||{}).length>0"))
        await q.evaluate("terTeam('')"); await q.wait_for_timeout(300)
        bd = await T(q, "#coach .tsband")
        ok("« ✓ Fini » : retour au bandeau, « ✓ 1 validée » sous Les Aigles", "1 validée" in bd, bd)
        await shot(q, "terrain_retour_bandeau")
        await q.evaluate("syCycle()"); await q.wait_for_timeout(1500)
        # 4) matchs : situation de match choisie dans le Suivi, équipes et observateurs
        await p.evaluate("vTab('mt')"); await p.wait_for_timeout(300)
        pk = await T(p, ".smpt")
        ok("Suivi → 🏐 Matchs : choix de la situation de match", "Situation de match" in pk and "Match normal" in pk, pk[:200])
        await p.evaluate("(function(){var c=C(),R=SMCH[c.id]||[],i=R.findIndex(function(x){return /Match 4 contre 4/.test(x.t)});smPickSet(c.id,i)})()"); await p.wait_for_timeout(300)
        for d, t in [("m:1:0", "q0"), ("m:1:1", "q1"), ("m:1:a", "q2")]: await p.evaluate("vDrop('%s','%s','m:0')" % (d, t))
        await p.evaluate("syCycle()"); await p.wait_for_timeout(600)
        await shot(p, "suivi_matchs_choix_situation")
        await p.evaluate("(function(){var b=document.querySelector('[data-vfold=\"mi\"]');if(b)b.click()})()"); await p.wait_for_timeout(200)   # réduit à une ligne (15/12/2026)
        ok("« Ce qu'on observe » repris de la situation (affiché coché)", "repris de la situation de match" in await T(p, ".mipick"))
        rd = await wait(q, "(function(){try{renderCoach()}catch(e){}var t=(document.querySelector('#coach')||{}).innerText||'';return /présents et prêts/.test(t)?t:''})()", 14, 1500)
        ok("tablette du terrain : Les Aigles contre Les Lynx, observateurs (Les Ours) et situation de match", bool(rd) and "Les Aigles contre Les Lynx" in rd and "Observateurs" in rd and "Match 4 contre 4" in rd, (rd or await T(q, "#coach"))[:400])
        await shot(q, "terrain_avant_match_prets")
        await q.evaluate("terReady('a');terReady('b')"); await q.wait_for_timeout(300)
        st = await q.evaluate("JSON.stringify({c:OMS&&OMS.cible,t:(document.querySelector('#coach')||{}).innerText||''})")
        ok("les deux équipes prêtes : « set en 11 » repris de la situation", '"c":11' in st and "Commencer le match" in st, st[:200])
        await q.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#coach button'),x=>/Commencer le match/.test(x.innerText))[0];if(b)b.scrollIntoView({block:'center'})})()")
        await shot(q, "terrain_reglage_match")
        await q.evaluate("terGo()"); await q.wait_for_timeout(400)
        oid = await q.evaluate("(Object.values(coC().oms).find(function(o){return o.ph===1})||{}).id||''")
        ok("match lancé sur la tablette du terrain, situation gardée", bool(oid) and await q.evaluate("!!coC().oms['%s'].sm" % oid))
        # match simulé : (équipe qui marque, façon, zone) ; zone r1c0 = arrière ★ 2 points, r0c0 = avant ⛔ (le point va à l'autre équipe),
        # '' = point sans zone (« Passer ») ; 'F' = faute de l'équipe (le point va à l'autre)
        SEQ = [("a","a3","r1c0"),("b","a12",""),("a","sv",""),("b","a3","r1c0"),("a","a3","r1c0"),("b","a12","r0c0"),("b","F","filet"),("a","a3","r1c0"),
               ("b","sv","r1c0"),("a","a12",""),("b","a3","r1c0"),("a","F","dehors"),("a","a3","r1c0"),("a","a3","r1c0"),("b","a12",""),("a","sv",""),("a","a3","r1c0")]
        pz = False
        for i, (s, k, z) in enumerate(SEQ):
            if k == "F": await q.evaluate("OMA={s:'F',q:'%s'};omFaute('%s','%s')" % (s, oid, z))
            elif z: await q.evaluate("OMA={s:'pt',q:'%s',k:'%s'};renderCoach();smZoneO('%s','%s')" % (s, k, oid, z))
            else: await q.evaluate("OMA={s:'pt',q:'%s',k:'%s'};omPt('%s','')" % (s, k, oid))
            await q.wait_for_timeout(80)
            if not pz and await q.evaluate("coC().oms['%s'].ph==='P'" % oid):
                pz = True; await q.evaluate("renderCoach()"); await q.wait_for_timeout(300)
                ok("pause d'analyse à 6 points (moitié de 11)", "6" in str(await q.evaluate("omScore(coC().oms['%s'])" % oid)))
                await shot(q, "terrain_pause_analyse")
                await q.evaluate("omSet('%s',function(o){o.ph=2})" % oid); await q.wait_for_timeout(200)
            if i == 9:
                await q.evaluate("OMA={s:'pt',q:'a',k:'a3'};renderCoach()"); await q.wait_for_timeout(200)
                await shot(q, "terrain_match_zones_a_toucher")
                await q.evaluate("OMA=null;renderCoach()"); await q.wait_for_timeout(200)
                await shot(q, "terrain_match_en_cours")
                await q.evaluate("syCycle()"); await p.wait_for_timeout(1500)
                lv = await wait(p, "(function(){syCycle();renderEquipes();var x=document.querySelector('.vlive');return x?x.innerText:''})()", 8, 1500)
                ok("Suivi : score en direct du terrain 1", bool(lv), lv)
        o = json.loads(await q.evaluate("(function(){var o=coC().oms['%s'];return JSON.stringify({sc:omScore(o),ba:smBonO(o,'a'),bb:smBonO(o,'b'),ph:o.ph})})()" % oid))
        ok("fin automatique à 11 points (Aigles 11 – 6), bonus comptés (6 et 3), écran de bilan", o["sc"] == [11, 6] and o["ph"] == "F" and o["ba"] == 6 and o["bb"] == 3, o)
        await q.evaluate("renderCoach()"); await q.wait_for_timeout(300)
        await shot(q, "terrain_fin_bilan")
        await q.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#coach button'),x=>/Enregistrer le match/.test(x.innerText))[0];if(b)b.click();else omFinal('%s')})()" % oid); await q.wait_for_timeout(400)
        ok("match enregistré pour les deux équipes", await q.evaluate("!!coC().oms['%s'].fini" % oid))
        await q.evaluate("syCycle()"); await q.wait_for_timeout(1500)
        rows = await wait(p, "(function(){syCycle();renderEquipes();var c=C();omVirt(c);var R=mtRows(c,false).filter(function(x){return x.m.fini});return R.length?JSON.stringify(R.map(function(x){return x.t.nom+' '+x.m.nous+'-'+x.m.eux})):''})()", 10, 2000)
        ok("Suivi : résultat du match (Les Aigles 11-6)", rows and "Les Aigles 11-6" in rows, rows)
        await p.evaluate("renderEquipes();var x=document.querySelector('.mtl');if(x)x.scrollIntoView({block:'start'})"); await p.wait_for_timeout(300)
        ml = await T(p, ".mtl")
        ok("résultats : ligne « 🏐 Situation » avec points bonus et score de la situation", "Situation" in ml and "bonus" in ml, ml[:400])
        await shot(p, "suivi_resultats")
        await b.close()
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); return all(x[1] for x in R) and not E
try:
    r = asyncio.run(main())
finally:
    srv.terminate(); gs.terminate()
sys.exit(0 if r else 1)
