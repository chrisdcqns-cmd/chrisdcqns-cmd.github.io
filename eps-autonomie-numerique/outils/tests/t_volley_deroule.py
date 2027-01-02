# ▶ Déroulé de la leçon dans le Suivi (15/12/2026, enseignant en cours : « le mode de suivi a changé, je ne vois plus les terrains » ; « pouvoir sélectionner
# quand on passe à l'échauffement, à la situation 1, à la 2 ou au match » ; « les élèves n'ont toujours pas les consignes ») : vue réelle du Suivi (Terrains, comme sur une
# tablette : EPS_VSV), ligne du déroulé au doigt, tablette d'équipe, fiche commune des élèves (temps verrouillés tant que l'enseignant n'y est pas passé).
# (ancien en-tête) 📋 Situations choisies pour la leçon 4 (15/12/2026, enseignant en cours : « je n'arrive pas à lancer les situations comme avant, ni à organiser les
# temps de la leçon, je n'ai plus accès aux situations que j'avais choisies, les élèves ne voient pas les consignes, en leçon 4 une seule situation
# prévue et même pas la consigne ») : la fiche de la leçon 4 a 3 situations choisies (consigne, « je réussis si ») ; leçon lancée depuis la page
# Leçons ; Suivi ▶ Situations (au doigt, pas à la souris) : les 3 sont « Prévues » avec leur consigne, envoi à toutes les équipes ; tablette de l'équipe :
# onglet Situations avec les 3 consignes, validation ; ⏱ Temps de la leçon réglable depuis le Suivi.
# python3 t_volley_sits_lecon.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio, sys, subprocess, time, json, os, re
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH_DIR = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8874", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8874/eps-autonomie-numerique/volley/"; G = "http://127.0.0.1:8899/exec"; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
SH = "localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));" + SH + "}catch(e){}"
FICHE4 = {"id": "app-volley-l4", "titre": "Jeu offensif organisé", "num": "4", "seq": "Volley-ball", "but": "Construire l'attaque", "statut": "ok", "u": 5, "sits": [
    {"t": "Passe haute à deux", "cons": "A lance, B renvoie en passe haute.\nPuis on change de rôle.", "crQ": "7 passes réussies sur 10"},
    {"t": "Le 2 contre 1", "cons": "Deux attaquants contre un défenseur, ballon par-dessus le filet.", "crQ": "5 points sur 8"},
    {"t": "Attaque en 3 touches", "cons": "Réception, passe, attaque : 3 touches obligatoires.", "crQ": "5 attaques réussies"}]}
LEC4 = "try{localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:{'app-volley-l4':" + json.dumps(FICHE4) + "},pend:{},since:0}))}catch(e){}"
R = []; E = []; N = [0]
def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:500]), flush=True)
async def T(p, sel): return await p.evaluate("(function(){var o=document.querySelector(%s);return o?o.innerText:''})()" % json.dumps(sel))
async def wait(q, js, n=12, ms=1500):
    r = None
    for i in range(n):
        r = await q.evaluate(js)
        if r: return r
        await q.wait_for_timeout(ms)
    return r
async def shot(p, name):
    if not SH_DIR: return
    N[0] += 1; await p.screenshot(path=os.path.join(SH_DIR, "%02d_%s.png" % (N[0], name)))
async def tap(p, sel, txt=None, nth=0, touch=False):
    """appui réel au centre de l'élément visible (souris, ou doigt si touch)"""
    loc = p.locator(sel + " >> visible=true")
    if txt is not None: loc = loc.filter(has_text=txt)
    for k in range(20):
        n = await loc.count()
        if n > nth: break
        await p.wait_for_timeout(300)
    if n <= nth:
        await p.screenshot(path="/tmp/echec_tap.png"); raise Exception("introuvable : %s %s" % (sel, txt or ""))
    el = loc.nth(nth); await el.evaluate("function(e){e.scrollIntoView({block:'center'})}"); await p.wait_for_timeout(120); bb = await el.bounding_box()
    x, y = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
    if touch: await p.touchscreen.tap(x, y)
    else: await p.mouse.click(x, y)
    await p.wait_for_timeout(250)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 900}, has_touch=True)
        await ct.add_init_script(SEED + LEC4 + "window.EPS_VSV=true;localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
        p = await ct.new_page(); p.set_default_timeout(8000); p.on("pageerror", lambda e: E.append("prof " + str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save();try{EPSD.appel.set(c.nom,[])}catch(e){}})()""")
        cc = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}, has_touch=True); await cc.add_init_script(SEED + "localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab1',nom:'Tablette 1'}));localStorage.setItem('eps.teach.until','0');")
        t1 = await cc.new_page(); t1.set_default_timeout(8000); t1.on("pageerror", lambda e: E.append("tab " + str(e)[:200])); t1.on("dialog", lambda d: asyncio.ensure_future(d.accept())); await t1.goto(B)
        await p.wait_for_timeout(7000)
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),x=>x.innerText.trim()==='Leçons'&&x.offsetParent)[0];if(b)b.click()})()"); await p.wait_for_timeout(800)
        await tap(p, "[data-ltc]", touch=True)
        await tap(p, "#lc-jed [data-jm='fiche']", touch=True)
        await tap(p, "#lc-jed [data-jf]", "Leçon 4", touch=True)
        await tap(p, "#lc-jed [data-go]", touch=True); await p.wait_for_timeout(1200)
        # 1) le Suivi tel qu'il s'ouvre : terrains + déroulé + étapes ouvertes
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(900)
        v0 = await p.evaluate("JSON.stringify({vsv:window.VSV||'t', strip:[].map.call(document.querySelectorAll('.dlst button'),function(x){return x.innerText.trim()}), plan:!!document.querySelector('.vsv-pl .epsct, .vsv-pl [class*=epsct]'), open:!!document.querySelector('.vsv-old[open]'), cards:document.querySelectorAll('.vsv-c').length})")
        v0 = json.loads(v0)
        ok("Suivi : la ligne du déroulé est en tête (Échauffement · Situations de la fiche · Match · Bilan)", [re.sub(r'^\W+', '', x) for x in v0["strip"]] == ["Échauffement", "Situation 1", "Situation 2", "Situation 3", "Match", "Bilan"], v0["strip"])
        ok("Suivi : les terrains sont dessinés ; les temps de la leçon sont dans le panneau de droite (comme le badminton)", v0["plan"] and not v0["open"] and v0["cards"] == 3 and await p.evaluate("[].map.call(document.querySelectorAll('.vsv-s .eps-phs button'),function(x){return x.innerText.trim()}).join('|')") == "📡\nEn direct|👥\nAppel et groupes|🧰\nInstallation|▶\nSituations|🏐\nMatchs|🏁\nFin de leçon", v0)
        await shot(p, "suivi_deroule_terrains")
        # 2) fiche commune des élèves : temps verrouillés tant que l'enseignant n'y est pas passé
        await p.evaluate("syCycle()"); await p.wait_for_timeout(1500)
        await wait(t1, "(function(){try{syCycle()}catch(e){}return !!(EPSLC.liveLec('1GT')&&EPSLC.liveLec('1GT').sits.length)})()", 14, 1500)
        await tap(t1, ".epsg-c", "1GT", touch=True); await t1.wait_for_timeout(1500)   # l'élève choisit sa classe : l'accueil se ferme
        # depuis le 27/12/2026 (bf8c4173, eps-lecons.js chipPlace) : la pastille est cachée tant que la fiche de la leçon est ouverte en plein écran ; elle ne sert qu'à la rouvrir
        chip = await wait(t1, "(function(){var c=document.querySelector('.lc-chip'),o=document.getElementById('lc-st');return o&&o.style.display!=='none'?'fiche ouverte':c&&getComputedStyle(c).display!=='none'?c.innerText:''})()", 14, 1500)
        ok("tablette élève : la leçon en cours arrive (fiche ouverte, ou pastille « Leçon en cours » pour la rouvrir)", chip == "fiche ouverte" or "Leçon en cours" in (chip or ""), chip)
        # NB : sur une tablette en mode coach, #coach (z-index 2147482040) recouvre la fiche commune (#lc-st, 2147481250) : la fiche est celle des téléphones / appareils hors mode coach
        async def fiche():
            return json.loads(await t1.evaluate("""(function(){var o=document.getElementById('lc-st');if(!o)return JSON.stringify({open:false});var e=document.elementFromPoint(512,300);
              return JSON.stringify({open:o.style.display!=='none',top:!!(e&&o.contains(e)),tabs:[].map.call(o.querySelectorAll('.lc-pastabs [data-pt]'),function(b){return [b.innerText.replace(/\\s+/g,' ').trim(),/lock/.test(b.className)]}),cur:(o.querySelector('.bk.cur')||{}).innerText||''})})()"""))
        f0 = await fiche()
        if not f0.get("open") or not f0.get("tabs"):
            await tap(t1, ".lc-chip", touch=True); await t1.wait_for_timeout(1500); f0 = await fiche()
        lk0 = f0.get("tabs", [])
        ok("fiche des élèves avant : l'échauffement seul est ouvert, les trois situations (donc leurs consignes) sont verrouillées", len(lk0) >= 5 and all(x[1] for x in lk0 if 'Passe haute' in x[0] or '2 contre 1' in x[0] or 'Attaque en 3' in x[0]) and not [x for x in lk0 if 'Échauffement' in x[0]][0][1], lk0)
        await shot(t1, "fiche_eleves_avant")
        # 3) Situation 3 lue puis refermée sans envoyer : rien ne bouge (15/12/2026 09:48 : « lancer moi-même les situations avec un aperçu pour moi, pour lire les consignes »)
        APV = """JSON.stringify((function(){var m=document.getElementById('vsnm');var e=m?document.elementFromPoint(innerWidth/2,innerHeight/3):null;
           return {open:!!m,top:!!(e&&m.contains(e)),txt:m?m.innerText:'',part:EPSLC.ctl.state(C().nom).part,ph:(planOf(C())||{}).ph,sn:(planOf(C())||{}).sn}})())"""
        part0 = await p.evaluate("EPSLC.ctl.state(C().nom).part")
        await tap(p, ".dlst button", "Situation 3", touch=True); await p.wait_for_timeout(800)
        a3 = json.loads(await p.evaluate(APV))
        ok("Situation 3 : l'aperçu s'ouvre au-dessus de tout avec sa consigne et son critère", a3["open"] and a3["top"] and "Attaque en 3 touches" in a3["txt"] and "Réception, passe, attaque" in a3["txt"] and "5 attaques réussies" in a3["txt"], a3)
        await shot(p, "suivi_situation_3_apercu")
        await tap(p, "#vsnm button", "Fermer", touch=True); await p.wait_for_timeout(500)
        a3 = json.loads(await p.evaluate(APV))
        ok("Situation 3 : refermée sans envoyer, l'étape, la phase des tablettes et les tablettes ne bougent pas", not a3["open"] and a3["part"] == part0 and (a3.get("ph") or {}).get("k") != "sit" and not ((a3.get("sn") or {}).get("all") or (a3.get("sn") or {}).get("eq")), a3)
        # 3b) Situation 2 : aperçu, puis « 📤 Envoyer à toutes les équipes »
        await tap(p, ".dlst button", "Situation 2", touch=True); await p.wait_for_timeout(900)
        a2 = json.loads(await p.evaluate(APV))
        ok("Situation 2 : l'aperçu s'ouvre au-dessus de tout, avec la consigne, le critère et le choix des équipes", a2["open"] and a2["top"] and "Le 2 contre 1" in a2["txt"] and "Deux attaquants contre un défenseur" in a2["txt"] and "5 points sur 8" in a2["txt"] and "Envoyer" in a2["txt"] and "Les Aigles" in a2["txt"], a2)
        ok("Situation 2 : tant que rien n'est envoyé, l'étape, la phase et les tablettes ne bougent pas", a2["part"] == part0 and (a2.get("ph") or {}).get("k") != "sit" and not ((a2.get("sn") or {}).get("all") or (a2.get("sn") or {}).get("eq")), a2)
        await shot(p, "suivi_situation_2_apercu")
        await tap(p, "#vsnm [data-snsend]", touch=True); await p.wait_for_timeout(900)
        ok("Situation 2 : l'aperçu se referme après l'envoi", not json.loads(await p.evaluate(APV))["open"])
        r = json.loads(await p.evaluate("JSON.stringify({part:EPSLC.ctl.state(C().nom).part, ph:(planOf(C())||{}).ph, sn:((planOf(C())||{}).sn||{}).all, on:(document.querySelector('.dlst button.on')||{}).innerText, now:(document.querySelector('.dlnow')||{}).innerText})"))
        ok("Situation 2 : étape « s1 » sur la leçon lancée, phase des tablettes « sit »", r["part"] == "s1" and (r["ph"] or {}).get("k") == "sit", r)
        ok("Situation 2 : envoyée à toutes les équipes avec sa consigne et son critère", r["sn"] and r["sn"].get("t") == "Le 2 contre 1" and "Deux attaquants" in (r["sn"].get("cons") or "") and r["sn"].get("cr") == "5 points sur 8", r["sn"])
        ok("Situation 2 : l'étape active est surlignée et le titre rappelé", "Situation 2" in (r["on"] or "") and "Le 2 contre 1" in (r["now"] or ""), r)
        await shot(p, "suivi_situation_2")
        # 4) la fiche des élèves, restée ouverte, passe d'elle-même sur la situation 2 (consigne lisible), la 3 reste fermée
        got = None
        for i in range(16):
            await p.evaluate("(function(){try{syCycle();if(EPSD.syncOne)EPSD.syncOne('eps.live.volley.v1')}catch(e){}})()")
            await t1.evaluate("(function(){try{syCycle();if(EPSD.syncOne)EPSD.syncOne('eps.live.volley.v1')}catch(e){}})()")
            f1 = await fiche()
            if "Deux attaquants contre un défenseur" in f1.get("cur", ""): got = f1; break
            await t1.wait_for_timeout(1500)
        f1 = got or await fiche()
        ok("fiche des élèves : elle passe d'elle-même sur la Situation 2, avec sa consigne", got is not None, f1)
        lk1 = f1.get("tabs", [])
        ok("fiche des élèves après : Situations 1 et 2 ouvertes, Situation 3 encore fermée", len(lk1) >= 5 and not [x for x in lk1 if '2 contre 1' in x[0]][0][1] and not [x for x in lk1 if 'Passe haute' in x[0]][0][1] and [x for x in lk1 if 'Attaque en 3' in x[0]][0][1], lk1)
        await shot(t1, "fiche_eleves_apres")
        await t1.evaluate("(function(){var o=document.querySelector('.lc-st');if(o)o.remove();CO.on=1;CO.cid=S.classes[0].id;CO.tid='q0';coSave&&coSave();var t=coT();jour(t).ok=1;CO.tab='sit';renderCoach()})()"); await t1.wait_for_timeout(1500)
        pop = await t1.evaluate("(function(){var o=document.getElementById('vsnp');return o?o.innerText:''})()")
        tt = await T(t1, "#coach")
        ok("tablette de l'équipe : la situation reçue avec sa consigne", ("Deux attaquants contre un défenseur" in pop) or ("Deux attaquants contre un défenseur" in tt), (pop or tt)[:300])
        # 5) Match : retire la situation, phase des tablettes « mt » ; puis retour à l'échauffement
        await tap(p, ".dlst button", "Match", touch=True); await p.wait_for_timeout(700)
        r = json.loads(await p.evaluate("JSON.stringify({part:EPSLC.ctl.state(C().nom).part, ph:(planOf(C())||{}).ph, sn:(planOf(C())||{}).sn})"))
        ok("Match : étape « rem », phase « mt », situation retirée des tablettes", r["part"] == "rem" and (r["ph"] or {}).get("k") == "mt" and not ((r["sn"] or {}).get("all") or (r["sn"] or {}).get("eq")), r)
        await tap(p, ".dlst button", "Échauffement", touch=True); await p.wait_for_timeout(500)
        r = json.loads(await p.evaluate("JSON.stringify({part:EPSLC.ctl.state(C().nom).part, ph:(planOf(C())||{}).ph})"))
        ok("Échauffement : on peut revenir en arrière", r["part"] == "ech" and (r["ph"] or {}).get("k") == "ech", r)
        # 6) les onglets du Suivi font avancer l'étape, jamais reculer
        await p.evaluate("vTab('sit')"); await p.wait_for_timeout(400)
        a = await p.evaluate("EPSLC.ctl.state(C().nom).part")
        r = json.loads(await p.evaluate("JSON.stringify({ph:(planOf(C())||{}).ph, sn:(planOf(C())||{}).sn||{}})"))
        ok("onglet Situations : ouvre le temps aux élèves, sans envoyer de situation ni lancer de minuteur", (r["ph"] or {}).get("k") == "sit" and not (r["sn"].get("all") or r["sn"].get("eq")) and a == "ech", (r, a))
        await p.evaluate("vTab('ech')"); await p.wait_for_timeout(400)
        b2 = await p.evaluate("EPSLC.ctl.state(C().nom).part")
        await p.evaluate("vTab('mt')"); await p.wait_for_timeout(400)
        c3 = await p.evaluate("EPSLC.ctl.state(C().nom).part")
        await p.evaluate("vTab('ech')"); await p.wait_for_timeout(400)
        d4 = await p.evaluate("EPSLC.ctl.state(C().nom).part")
        ok("Situations ne change pas l'étape ; Matchs → Match ; Installation ne recule pas", (a, b2, c3, d4) == ("ech", "ech", "rem", "rem"), (a, b2, c3, d4))
        # 7) vue Équipes : bande des terrains + déroulé + onglets
        await p.evaluate("window.VSV='e';renderEquipes()"); await p.wait_for_timeout(600)
        v1 = json.loads(await p.evaluate("JSON.stringify({strip:document.querySelectorAll('.dlst button').length, band:[].map.call(document.querySelectorAll('.dltb>div'),function(x){return x.innerText.replace(/\\s+/g,' ').trim()}), tabs:document.querySelectorAll('.eps-phs button').length})"))
        ok("vue Équipes : déroulé, bande des 3 terrains et onglets du Suivi ensemble", v1["strip"] == 6 and len(v1["band"]) == 3 and "terrain 1" in v1["band"][0].lower() and v1["tabs"] == 6, v1)
        await shot(p, "suivi_equipes_deroule_terrains")
        ok("aucune erreur de page", not E, E)
        await b.close()
    srv.terminate(); gs.terminate()
    n = sum(1 for x in R if x[1]); print("%d / %d" % (n, len(R)))
try: asyncio.run(main())
finally:
    srv.terminate(); gs.terminate()
