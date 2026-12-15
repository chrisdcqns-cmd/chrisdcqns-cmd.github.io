# 📋 Situations choisies pour la leçon 4 (15/12/2026, enseignant en cours : « je n'arrive pas à lancer les situations comme avant, ni à organiser les
# temps de la leçon, je n'ai plus accès aux situations que j'avais choisies, les élèves ne voient pas les consignes, en leçon 4 une seule situation
# prévue et même pas la consigne ») : la fiche de la leçon 4 a 3 situations choisies (consigne, « je réussis si ») ; leçon lancée depuis la page
# Leçons ; Suivi ▶ Situations (au doigt, pas à la souris) : les 3 sont « Prévues » avec leur consigne, envoi à toutes les équipes ; tablette de l'équipe :
# onglet Situations avec les 3 consignes, validation ; ⏱ Temps de la leçon réglable depuis le Suivi.
# python3 t_volley_sits_lecon.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH_DIR = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8873", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8873/eps-autonomie-numerique/volley/"; G = "http://127.0.0.1:8899/exec"; CL = "1GT"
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
        await ct.add_init_script(SEED + LEC4 + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
        p = await ct.new_page(); p.set_default_timeout(8000); p.on("pageerror", lambda e: E.append("prof " + str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save();try{EPSD.appel.set(c.nom,[])}catch(e){}})()""")
        # tablette d'une équipe (ouverte une fois, comme sur place)
        cc = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cc.add_init_script(SEED + "localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab1',nom:'Tablette 1'}));localStorage.setItem('eps.teach.until','0');")
        t1 = await cc.new_page(); t1.set_default_timeout(8000); t1.on("pageerror", lambda e: E.append("tab " + str(e)[:200])); t1.on("dialog", lambda d: asyncio.ensure_future(d.accept())); await t1.goto(B)
        await p.wait_for_timeout(7000)
        # 1) la leçon 4 (fiche aux 3 situations choisies) est lancée depuis la page Leçons
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),x=>x.innerText.trim()==='Leçons'&&x.offsetParent)[0];if(b)b.click()})()"); await p.wait_for_timeout(800)
        await tap(p, "[data-ltop] [data-ltc]", touch=True)
        await tap(p, "#lc-jed [data-jm='fiche']", touch=True)
        await tap(p, "#lc-jed [data-jf]", "Leçon 4", touch=True)
        pv = await p.evaluate("(function(){var b=document.querySelector('#lc-jed [data-jpv]');return b?b.innerText:''})()")
        ok("préparation : « 👁 Ce que verront les élèves » annonce les 3 situations de la fiche", "3 situations" in pv, pv)
        await tap(p, "#lc-jed [data-go]", touch=True); await p.wait_for_timeout(1200)
        L = json.loads(await p.evaluate("JSON.stringify(EPSLC.liveLec('%s')||{})" % CL))
        ok("leçon 4 lancée avec ses 3 situations", L.get("num") == "4" and len(L.get("sits") or []) == 3, {k: L.get(k) for k in ("num", "fiche")})
        # 2) 📡 Suivi ▶ Situations : au doigt
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600)
        await tap(p, ".eps-phs button", "Situations", touch=True); await p.wait_for_timeout(500)
        txt = await T(p, ".snb")
        ok("Suivi ▶ Situations : « 📋 Prévues 3 » (et plus 1 seule)", "Prévues 3" in txt.replace("\n", " "), txt[:300].replace("\n", " | "))
        pr = await p.evaluate("[].slice.call(document.querySelectorAll('.snvig')).slice(0,3).map(function(e){return e.innerText.replace(/\\n+/g,' ')})")
        ok("les 3 situations choisies viennent en tête, marquées Prévue", len(pr) == 3 and all("Prévue" in x or "PRÉVUE" in x for x in pr) and "Passe haute à deux" in pr[0], pr)
        await shot(p, "suivi_situations_prevues")
        await tap(p, "[data-vsrc='s:src']", "Passe haute à deux", touch=True)
        fiche = await T(p, "#vsnm")
        ok("une vignette touchée du doigt s'ouvre avec sa consigne et « Je réussis si »", "A lance, B renvoie" in fiche and "7 passes réussies sur 10" in fiche, fiche[:400])
        await shot(p, "suivi_situation_en_grand")
        await tap(p, ".snt .vseg button", "Non", touch=True)
        await tap(p, "[data-snsend]", touch=True)
        sn = json.loads(await p.evaluate("JSON.stringify(((planOf(C())||{}).sn||{}).all||null)") or "null")
        ok("📤 envoyée à toutes les équipes avec sa consigne et son critère", sn and "A lance, B renvoie" in (sn.get("cons") or "") and sn.get("cr") == "7 passes réussies sur 10", sn)
        # 3) ⏱ temps de la leçon, depuis le Suivi
        d0 = await p.evaluate("JSON.stringify((S.seq.deroule||[]).map(function(x){return x.min}))")
        await tap(p, "[data-vfold='tps']", touch=True)
        await tap(p, ".vfold-op .row button", "+5", nth=1, touch=True)
        await tap(p, ".vfold-op .row button", "−1", nth=2, touch=True)
        d1 = await p.evaluate("JSON.stringify((S.seq.deroule||[]).map(function(x){return x.min}))")
        a0, a1 = json.loads(d0), json.loads(d1)
        ok("⏱ Temps de la leçon réglé depuis le Suivi (+5 sur la 2e phase, −1 sur la 3e)", a1[1] == a0[1] + 5 and a1[2] == a0[2] - 1 and a1[0] == a0[0], (a0, a1))
        await shot(p, "suivi_temps_de_la_lecon")
        # 4) tablette de l'équipe : onglet Situations
        await p.evaluate("syCycle()"); await p.wait_for_timeout(2500)
        await t1.evaluate("(function(){syCycle();CO.on=1;CO.cid=S.classes[0].id;CO.tid='q0';coSave&&coSave();renderCoach()})()"); await t1.wait_for_timeout(2500)
        await wait(t1, "(function(){try{syCycle()}catch(e){}return !!(EPSLC.liveLec('1GT')&&EPSLC.liveLec('1GT').sits.length)})()", 14, 1500)
        await t1.evaluate("(function(){var t=coT();jour(t).ok=1;CO.tab='sit';renderCoach()})()"); await t1.wait_for_timeout(600)
        pop = await t1.locator("#vsnp .pbtn").count()
        if pop: await tap(t1, "#vsnp .pbtn")
        tt = await T(t1, "#coach")
        ok("tablette de l'équipe : les 3 situations de la fiche, pas seulement « Attaque en 3 touches »", "Passe haute à deux" in tt and "Le 2 contre 1" in tt and "Attaque en 3 touches" in tt, tt[:500].replace("\n", " | "))
        ok("tablette de l'équipe : les consignes sont lisibles", "A lance, B renvoie" in tt and "Deux attaquants contre un défenseur" in tt and "3 touches obligatoires" in tt, tt[:300])
        ok("tablette de l'équipe : le critère « Je réussis si »", "7 passes réussies sur 10" in tt and "5 points sur 8" in tt, tt[:300])
        await shot(t1, "tablette_equipe_situations_lecon4")
        await t1.evaluate("coValid('lj:app-volley-l4:1')"); await t1.wait_for_timeout(400)
        va = await t1.evaluate("JSON.stringify((coT()||{}).valid||{})")
        ok("validation d'une situation de la fiche enregistrée sur l'équipe", "lj:app-volley-l4:1" in va, va)
        await t1.evaluate("(function(){CO.tab='lecon';renderCoach()})()"); await t1.wait_for_timeout(500)
        lt = await T(t1, "#coach")
        ok("onglet Leçon de la tablette : « 2 situation(s) à valider »", "2 situation(s) à valider" in lt, lt[:200])
        ok("aucune erreur de page", not E, E)
        await b.close()
    srv.terminate(); gs.terminate()
    n = sum(1 for x in R if x[1]); print("%d / %d" % (n, len(R)))
try: asyncio.run(main())
finally:
    srv.terminate(); gs.terminate()
