# 🏐 le match au toucher (01/01/2027) : un set de 15 points noté sur le terrain puis avec les boutons (appuis comptés, mêmes données), tablette du terrain, bascule, réglage, choix de l'équipe
#   python3 outils/tests/t_volley_toucher.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, json, os
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8879/eps-autonomie-numerique/volley/?vue=eleve"; res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:400], flush=True)
# le set : (qui, u, v, comment) ; u, v = endroit du terrain vu de notre équipe ; 15 à 11
N = [("n", 90, 15, "p3"), ("n", 88, 50, "p3"), ("n", 62, 80, "p2"), ("n", 92, 85, "p1"), ("n", 75, 30, "sv"), ("n", 70, 50, "fa"), ("n", 85, 20, "p3"), ("n", 60, 20, "p3"), ("n", 95, 60, "p2"), ("n", 80, 85, "sv"), ("n", 91, 12, "p3"), ("n", 66, 88, "fa"), ("n", 84, 45, "p3"), ("n", 73, 75, "p1"), ("n", 89, 30, "p3")]
E = [("e", 20, 40, "ad"), ("e", 12, 80, "rc"), ("e", 30, 20, "ad"), ("e", 40, 60, "fa-"), ("e", 15, 15, "sv-"), ("e", 22, 70, "ad"), ("e", 44, 30, "rc"), ("e", 10, 50, "ad"), ("e", 35, 85, "ad"), ("e", 25, 35, "fa-"), ("e", 18, 90, "ad")]
SET = []
for i in range(15): SET.append(N[i]); SET += E[i:i + 1]
last = SET.pop(); SET = [x for x in SET]; SET.append(last)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"]); pts = {}
    def page(vw, vh, tr=1, init=""):
        c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh), has_touch=True); c.add_init_script(("window.EPS_TR=1;" if tr else "") + init); g = c.new_page(); g.taps = 0
        g.on("pageerror", lambda e: errs.append(f"{vw} " + str(e)[:200])); g.on("dialog", lambda d: d.accept()); g.goto(B); g.wait_for_timeout(4200); return c, g
    def tap(g, loc): loc.first.tap(); g.taps += 1; g.wait_for_timeout(45)
    def sol(g, u, v):
        x, y = g.evaluate("([u,v])=>{const r=document.querySelector('.vt-ct').getBoundingClientRect(),[x,y]=vtXY(u,v);return [r.left+r.width*x/100,r.top+r.height*y/100]}", [u, v]); g.touchscreen.tap(x, y); g.taps += 1; g.wait_for_timeout(45)
    rep = lambda g, k: tap(g, g.locator(f".vt-r[onclick=\"vtRep('{k}')\"]"))
    def match(g):
        g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(400); g.locator("#coTer button").nth(1).click(); g.locator(".tr-go").click(); g.wait_for_timeout(400); g.evaluate("CO.tab='match';renderCoach();coNewMatch('Équipe 2')"); g.wait_for_timeout(250)
    FIT = """()=>{const r=[],W=innerWidth,H=innerHeight;if(document.documentElement.scrollWidth>W+1)r.push('largeur');document.querySelectorAll('#coach .vt button').forEach(e=>{const q=e.getBoundingClientRect();if(!q.width)return;
      if(q.left<-1||q.right>W+1||q.bottom>H+1)r.push('sort: '+e.textContent.slice(0,20));if(q.height<(H<480?35:47))r.push('petit '+Math.round(q.height)+': '+e.textContent.slice(0,20));if(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)r.push('coupé: '+e.textContent.slice(0,20))});return r}"""
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780), (844, 390)):
        o = f"{vw} × {vh}"; c, g = page(vw, vh); match(g); ok(o + " : le match s'ouvre sur le terrain, score peint dessus", g.locator("#coach .vt-ct .vt-eq b").count() == 2); g.taps = 0
        for (q, u, v, k) in SET: sol(g, u, v); rep(g, k)
        t = g.taps; P = g.evaluate("curMatch(coT()).pts"); ok(o + f" : set 15 à 11 noté en {t} appuis", g.evaluate("scOf(curMatch(coT())).join('-')") == "15-11" and t == 52, [t, g.evaluate("scOf(curMatch(coT()))")])
        ok(o + " : chaque point garde ses champs, plus l'endroit touché", all(p["xy"] == [u, v] for p, (q, u, v, k) in zip(P, SET)) and P[0]["k"] == "a3" and P[0]["z"] == "AG" and P[0]["np"] == 3 and P[1]["k"] == "ad" and "z" not in P[1] and P[1]["zn"] == "AC", P[:2])
        pts[vw] = [{k: p[k] for k in p if k not in ("xy", "zn")} for p in P]; ok(o + " : rien ne déborde, gros boutons", not g.evaluate(FIT), g.evaluate(FIT)); sc = g.evaluate("parseFloat(getComputedStyle(document.querySelector('.vt-eq b')).fontSize)"); ok(o + f" : score en très grand ({int(sc)} px)", sc >= (60 if vh < 500 else 95), sc)
        if SH: g.screenshot(path=f"{SH}vt-{vw}.png")
        sol(g, 88, 25); g.wait_for_timeout(200); ok(o + " : réponses lisibles sur la moitié libre", not g.evaluate(FIT) and g.locator(".vt-pan").count() == 1, g.evaluate(FIT)); SH and g.screenshot(path=f"{SH}vt-{vw}-q.png")
        sol(g, 70, 70); ok(o + " : ballon mal placé, on retouche à côté", g.evaluate("VT.q.u+','+VT.q.v") == "70,70"); g.locator(".vt-an").tap(); g.wait_for_timeout(60); ok(o + " : Annuler ce ballon ne note rien", g.evaluate("curMatch(coT()).pts.length") == 26 and not g.locator(".vt-pan").count())
        g.locator(".vt-an").tap(); g.wait_for_timeout(80); ok(o + " : Annuler le dernier point", g.evaluate("scOf(curMatch(coT())).join('-')") == "14-11")
        sol(g, 50, 30); ok(o + " : filet touché = notre faute ou la leur", g.locator(".vt-pan").count() == 2); rep(g, "sv-"); ok(o + " : service raté noté comme avant", g.evaluate("JSON.stringify((({w,k})=>({w,k}))(curMatch(coT()).pts.slice(-1)[0]))") == '{"w":0,"k":"sv"}'); g.locator(".vt-an").tap(); g.wait_for_timeout(60)
        g.evaluate("vtCote()"); sol(g, 90, 20); ok(o + " : après « Changer de côté », leur terrain reste leur terrain", g.evaluate("VT.q.s+VT.q.u") == "th90"); g.locator(".vt-an").tap(); g.evaluate("vtCote()")
        g.evaluate("VT.sh='bil';vtPaint()"); g.wait_for_timeout(100); ok(o + " : bilan du match sur le même écran", "Comment on marque" in g.inner_text("#coach") or "marqu" in g.inner_text(".vt-sh").lower()); g.evaluate("VT.sh='';vtPaint()")
        if vw == 1280:
            # une synchro pendant l'appui ne fait pas perdre l'appui
            x, y = g.evaluate("()=>{const r=document.querySelector('.vt-ct').getBoundingClientRect();return [r.left+r.width*.9,r.top+r.height*.5]}"); g.mouse.move(x, y); g.mouse.down(); g.evaluate("renderCoach()"); g.mouse.up(); g.wait_for_timeout(120); ok("une synchro sous le doigt ne perd pas l'appui", g.locator(".vt-pan").count() == 1); g.evaluate("renderCoach()"); ok("une synchro pendant la question la laisse à l'écran", g.locator(".vt-pan").count() == 1); g.locator(".vt-an").tap(); g.wait_for_timeout(60)
            # bascule, retenue sur la tablette
            g.locator(".vt-seg button:has-text('Boutons')").tap(); g.wait_for_timeout(150); ok("bascule vers les boutons", not g.locator(".vt").count() and g.locator("text=Point pour nous").count() and g.evaluate("localStorage.getItem('eps.volley.saisie')") == "b"); SH and g.screenshot(path=f"{SH}vt-boutons.png")
            g.evaluate("coSet(t=>{curMatch(t).pts=[]})"); g.taps = 0; HOW = {"p1": "En 1 passe", "p2": "En 2 passes", "p3": "En 3 passes", "sv": "Service gagnant"}; LO = {"ad": "Attaque adverse", "rc": "Réception ratée", "sv-": "Service raté", "fa-": "Faute de notre"}
            for (q, u, v, k) in SET:
                if q == "n":
                    tap(g, g.locator("#coach .pbtn:has-text('Point pour nous')"))
                    if k == "fa": tap(g, g.locator("#coach .smask button:has-text('Sur une faute adverse')"))
                    else: z = ("1" if u >= 50 + 50 / 3 else "0", "0" if v < 33.4 else "1" if v < 66.7 else "2"); tap(g, g.locator(f"#coach .smhalf .smz[onclick*=\"r{z[0]}c{z[1]}\"]")); tap(g, g.locator(f"#coach .smhow button:has-text('{HOW[k]}')"))
                else: tap(g, g.locator("#coach .pbtn:has-text('Point pour eux')")); tap(g, g.locator(f"#coach .tile:has-text('{LO[k]}')"))
            old = g.evaluate("curMatch(coT()).pts"); print(f"   appuis pour le même set : boutons {g.taps}, terrain 52"); ok("mêmes données des deux façons, champ par champ", json.dumps(old, sort_keys=True) == json.dumps(pts[1280], sort_keys=True), [x for x in zip(old, pts[1280]) if x[0] != x[1]][:3])
            g.locator(".vt-seg button:has-text('Terrain')").tap(); g.wait_for_timeout(150); ok("retour au terrain en un appui, points gardés", g.locator(".vt").count() == 1 and g.evaluate("scOf(curMatch(coT())).join('-')") == "15-11")
            for v0, tx in ((1, "b"), (2, "t")):
                g.evaluate("v=>{EPSP.set?EPSP.set('match_saisie',v):0}", v0); g.evaluate("renderCoach()"); g.wait_for_timeout(100); ok(f"réglage de l'enseignant = {v0} : {'boutons' if tx == 'b' else 'terrain'} seulement, plus de bascule", bool(g.locator(".vt").count()) == (tx == "t") and not g.locator(".vt-seg").count(), g.evaluate("[vtReg(),vtMode()]"))
            g.evaluate("EPSP.set&&EPSP.set('match_saisie',0);renderCoach()"); g.locator("#coach .fi").tap(); g.wait_for_timeout(200); ok("Fin du match : résultat gardé comme avant", g.evaluate("(m=>m.fini&&m.nous+'-'+m.eux)(coT().matchs.slice(-1)[0])") == "15-11")
            g.evaluate("CO.tid=null;renderCoach()"); g.wait_for_timeout(150); ok("la dernière équipe de la tablette est proposée en premier", g.locator(".tile.dern:has-text('Équipe 1')").count() == 1 and g.locator(".tile").count() == 2); g.locator(".tile.dern").tap(); g.wait_for_timeout(150); ok("… en un appui", g.evaluate("coT().nom") == "Équipe 1")
            g.evaluate("()=>{const t=coT(),J=t.jours[today()];t.jours={'2026-12-18':{terrain:3,pres:{},mat:{},ok:1}};save();CO.tab='lecon';renderCoach()}"); g.wait_for_timeout(150); ok("terrain de la dernière leçon déjà choisi", "terrain 3" in g.inner_text(".tr-go") and g.locator("#coTer .on").inner_text().startswith("3"), g.inner_text(".tr-go")); g.locator(".coTout").tap(); g.wait_for_timeout(100); ok("tout le matériel en un appui", not g.locator(".coTout").count()); g.locator(".tr-go").tap(); g.wait_for_timeout(200); ok("un appui et la leçon commence, terrain 3 gardé", g.evaluate("jour(coT()).ok&&jour(coT()).terrain") == 3)
        # tablette du terrain : les deux équipes
        g.evaluate("()=>{const c=coC()||S.classes.find(x=>x.equipes&&x.equipes.length),E=c.equipes;E.forEach(t=>t.matchs=[]);c.plans=c.plans||{};c.plans[today()]={tmode:'ter',ttab:{[EPSD.devId()]:1},ter:{1:[E[0].id,E[1].id]}};save();terAuto();omStartObs(c,{k:1,a:E[0].id,b:E[1].id,ar:'',key:'x',by:{ty:'ter',k:1,dev:'d'}},null)}"); g.wait_for_timeout(250)
        sol(g, 90, 15); rep(g, "p3"); sol(g, 15, 85); rep(g, "p2"); sol(g, 50, 50); ok(o + " : observateurs, filet", not g.evaluate(FIT), g.evaluate(FIT)); rep(g, "f:us:filet"); g.locator(".vt-ft .ro").tap(); g.wait_for_timeout(100); ok(o + " : observateurs, toutes les fautes sur un écran", g.locator(".vt-pan .w1").count() == 14 and not g.evaluate(FIT), g.evaluate(FIT)); SH and g.screenshot(path=f"{SH}vt-{vw}-f.png"); rep(g, "f:th:service")
        Q = g.evaluate("omToday(coC()).slice(-1)[0].pts.map(({xy,...p})=>p)"); ok(o + " : tablette du terrain, mêmes champs qu'avant", Q == [{"w": "a", "k": "a3", "z": "AG", "np": 3}, {"w": "b", "k": "a12", "z": "AG", "np": 2}, {"w": "b", "k": "fa", "f": "filet"}, {"w": "a", "k": "fa", "f": "service"}], Q)
        V = g.evaluate("coC().equipes[0].matchs.find(m=>m.virt).pts"); ok(o + " : chaque équipe retrouve le match, et où elle a été prise", V[1]["w"] == 0 and V[1]["k"] == "ad" and V[1]["zn"] == "AD" and V[0]["z"] == "AG", V)
        for i in range(6): sol(g, 80, 50); rep(g, "p2")
        ok(o + " : pause d'analyse à 8 points", g.evaluate("omToday(coC()).slice(-1)[0].ph") == "P" and not g.locator(".vt").count()); g.locator("#coach button:has-text('Annuler le dernier point')").tap(); g.wait_for_timeout(150); ok(o + " : point noté par erreur, on l'annule et le match reprend", g.evaluate("omScore(omToday(coC()).slice(-1)[0]).join('-')") == "7-2" and g.locator(".vt").count() == 1)
        if vw in (1280, 390):
            # tablette d'une équipe prêtée aux observateurs : points, faute, contestation, score, pause, fin
            g.evaluate("()=>{const c=coC();c.plans[today()]={};omToday(c).forEach(o=>o.del=1);CO.ter=0;CO.tid=c.equipes[0].id;CO.tab='match';coSet(t=>{const J=jour(t);J.ok=1;J.terrain=1;t.matchs=[{id:'mobs',date:today(),st:Date.now(),adv:'Équipe 2',pts:[],fini:0,mode:'obs',ph:1,cible:15,pause:8,adj:{n:0,e:0},cont:[],obs:{eq:c.equipes[1].id,arbitre:c.equipes[1].el[0],marqueur:c.equipes[1].el[1]}}]})}"); g.wait_for_timeout(200)
            sol(g, 90, 15); rep(g, "p3"); sol(g, 20, 40); rep(g, "rc"); sol(g, 20, 40); rep(g, "o:us"); ok(o + " : prêtée aux observateurs, quelle faute", g.locator(".vt-pan .w1").count() == 7 and not g.evaluate(FIT), g.evaluate(FIT)); rep(g, "f:us:service"); sol(g, 103, 50); rep(g, "f:th:dehors")
            Q = g.evaluate("curMatch(coT()).pts.map(({xy,...p})=>p)"); ok(o + " : mêmes champs que l'observation d'avant", Q == [{"w": 1, "k": "a3", "z": "AG", "np": 3}, {"w": 0, "k": "rc", "zn": "AC"}, {"w": 0, "k": "sv", "f": "service", "zn": "AC"}, {"w": 1, "k": "fa", "f": "dehors"}], Q)
            g.locator(".vt-ft button:has-text('Contester')").tap(); g.locator(".vt-g button").nth(1).tap(); g.locator(".vt-g button:has-text('Filet touché')").tap(); ok(o + " : contester sur un seul écran", not [x for x in g.evaluate(FIT) if not x.startswith("sort")], g.evaluate(FIT)); g.locator(".vt-g .de:has-text('autre équipe')").tap(); g.wait_for_timeout(120); ok(o + " : point donné à l'autre équipe", g.evaluate("scOf(curMatch(coT())).join('-')") == "1-3" and g.evaluate("curMatch(coT()).cont[0].qui+curMatch(coT()).cont[0].mo") == "eFilet touché ?", g.evaluate("curMatch(coT()).cont"))
            g.locator(".vt-ft button:has-text('Plus')").tap(); g.locator(".vt-g button:has-text('Corriger le score')").tap(); g.locator(".vt-st button").nth(1).tap(); g.locator(".vt-st button").nth(1).tap(); g.locator(".vt-ok").tap(); g.wait_for_timeout(120); ok(o + " : score corrigé", g.evaluate("scOf(curMatch(coT())).join('-')") == "3-3", g.evaluate("scOf(curMatch(coT()))"))
            g.evaluate("CO.more=1;renderCoach()"); g.wait_for_timeout(120); ok(o + " : onglets « Plus » ouverts, le terrain reste entier", g.locator("#coach .ctabs").count() == 1 and not g.evaluate(FIT), g.evaluate(FIT)); g.evaluate("CO.more=0;renderCoach();vtPause()"); g.wait_for_timeout(120); ok(o + " : pause d'analyse, bilan d'avant", "Pause d'analyse" in g.inner_text("#coach"))
            g.evaluate("coachQuit()"); g.wait_for_timeout(150); ok(o + " : quitter la tablette du coach la ferme", not g.locator("#coach").is_visible())
        c.close()
    c, g = page(1280, 800, 0); g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(200); g.evaluate("coSet(t=>{const J=jour(t);J.ok=1;J.terrain=1});CO.tab='match';renderCoach();coNewMatch('Équipe 2')"); g.wait_for_timeout(150); ok("style d'avant : boutons par défaut, bascule visible", not g.locator(".vt").count() and g.locator(".vt-seg").count() == 1); g.locator(".vt-seg button").first.tap(); g.wait_for_timeout(150); ok("style d'avant : le terrain marche aussi", g.locator(".vt").count() == 1); c.close()
    b.close()
srv.terminate(); ok("aucune erreur dans les pages", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
