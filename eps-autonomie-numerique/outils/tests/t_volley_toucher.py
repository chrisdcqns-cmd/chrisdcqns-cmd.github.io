# 🏐 le match au toucher (01/01/2027) : un seul écran, le terrain ; même enregistrement que les boutons ; bascule ; trois tablettes (équipe, observation, terrain) ; choix de l'équipe en un appui
#   python3 outils/tests/t_volley_toucher.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, json, os
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8863/eps-autonomie-numerique/volley/?vue=eleve"; res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:400], flush=True)
# un set de 15 à 11 : (camp où le ballon tombe, zone, comment)
SET = [("a", z, k) for z, k in (("AG", "p3"), ("AD", "p3"), ("VC", "p1"), ("AC", "p3"), ("AG", "p2"), ("AD", "sv"), ("VG", "p3"), ("AD", "p2"), ("AC", "sv"), ("VD", "p3"), ("AG", "p2"))] + [("a", "AC", "fa")] * 4 + [("b", "AC", k) for k in ("ad", "ad", "rc", "fa", "sv", "ad", "fa", "rc", "fa", "ad", "sv")]
SET = [x for p in zip(SET[:15], SET[15:] + [None] * 4) for x in p if x]
ZC = {"A": 2 / 3, "V": 1 / 6}; ZL = {"G": 1 / 6, "C": .5, "D": 5 / 6}
SMZ = {"VG": 0, "VC": 1, "VD": 2, "AG": 3, "AC": 4, "AD": 5}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(vw, vh, pre="", **k):
        c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh), **k); c.add_init_script("window.EPS_TR=1;" + pre); g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{vw} {str(e)[:200]}")); g.goto(B); g.wait_for_timeout(4200); return c, g
    def equipe(g, ter=1):
        g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(400)
        if ter: g.locator("#coTer button").nth(1).click(); g.wait_for_timeout(150)
        g.locator("#coach .tr-go").click(); g.wait_for_timeout(300); g.locator("[onclick*=\"CO.tab='match'\"]").first.click(); g.wait_for_timeout(200)
    def tap(g, x, y):  # x : 0 notre fond, 1 leur fond ; y : 0 notre gauche
        r = g.evaluate("(()=>{const r=document.querySelector('.vt-c').getBoundingClientRect(),s=vtScr(%f,%f);return[r.left+s[0]*r.width,r.top+s[1]*r.height]})()" % (x, y)); g.mouse.click(r[0], r[1]); g.wait_for_timeout(40)
    def pick(g, k): g.locator(f".vt-p [data-vk='{k}']").click(); g.wait_for_timeout(40)
    PTS = "JSON.stringify((curMatch(coT())||coT().matchs.slice(-1)[0]).pts)"
    COMPTE = "window.NC=0;addEventListener('click',()=>NC++,true)"
    def pose(w, z): d, l = ZC[z[0]], ZL[z[1]]; return (.5 + d / 2, l) if w == "a" else (.5 - d / 2, 1 - l)
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780), (844, 390)):
        o = f"{vw} × {vh}"; c, g = page(vw, vh); equipe(g); ok(o + " : adversaire à toucher de l'autre côté du filet", g.locator(".vt-d0 .tile[onclick^='coNewMatch']").count() >= 1)
        g.locator(".vt-d0 .tile[onclick^='coNewMatch']").first.click(); g.wait_for_timeout(300); ok(o + " : le terrain, le score et « Annuler » sur un seul écran", g.evaluate("(()=>{const h=innerHeight,f=document.querySelector('.vt-f').getBoundingClientRect(),t=document.querySelector('.vt-t').getBoundingClientRect();return f.bottom<=h+1&&t.height>=220&&parseFloat(getComputedStyle(document.querySelector('.vt-e b')).fontSize)>=54})()"))
        g.evaluate(COMPTE); bad = []
        for w, z, k in SET:
            tap(g, *pose(w, z))
            p = g.evaluate("(()=>{const p=document.querySelector('.vt-p');if(!p)return null;const r=p.getBoundingClientRect(),h=document.querySelector('.vt-h').getBoundingClientRect(),x=(h.left+h.right)/2,y=(h.top+h.bottom)/2;return{v:r.top>=0&&r.bottom<=innerHeight+1&&p.scrollHeight<=p.clientHeight+2,b:!(x>r.left&&x<r.right&&y>r.top&&y<r.bottom),c:[...p.querySelectorAll('.vt-g button')].every(b=>b.getBoundingClientRect().height>=47&&b.scrollWidth<=b.clientWidth+1)}})()")
            if not p or not (p["v"] and p["b"] and p["c"]): bad.append((w, z, k, p))
            pick(g, k)
        n1 = g.evaluate("NC"); P = json.loads(g.evaluate(PTS)); ok(o + f" : un set de 15 à 11 en deux appuis par point ({n1})", n1 == 2 * len(SET) and [x.get("w") for x in P].count(1) == 15 and len(P) == 26, (n1, len(P)))
        ok(o + " : le panneau tient sur l'autre moitié, sans cacher le ballon, boutons de 48 px", not bad, bad[:2]); ok(o + " : rien ne déborde", g.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('coach').scrollWidth<=innerWidth+1"))
        ok(o + " : zone exacte enregistrée", [x.get("z") for x in P if x["w"] and x["k"] != "fa"] == [z for w, z, k in SET if w == "a" and k != "fa"], P[:3])
        if SH: g.screenshot(path=f"{SH}vt-{vw}.png")
        if vw == 1280:
            ok("les derniers points laissent leur trace", g.locator(".vt-b").count() == 7); g.locator("text=Annuler le dernier point").click(); g.wait_for_timeout(80); ok("annuler enlève le dernier point", len(json.loads(g.evaluate(PTS))) == 25)
            g.locator("text=Où ça tombe").click(); g.wait_for_timeout(80); ok("où ça tombe : les points par zone", sum(int(x or 0) for x in g.locator(".vt-c .k").all_inner_texts()) == 11 + 6, g.locator(".vt-c .k").all_inner_texts()); g.locator("text=Où ça tombe").click()
            x0 = g.evaluate("vtScr(.9,.2)"); g.locator("text=Changer de côté").click(); g.wait_for_timeout(80); x1 = g.evaluate("vtScr(.9,.2)"); tap(g, .9, .2); t = g.locator(".vt-p h2").inner_text(); ok("changer de côté : le terrain fait demi-tour, le point reste pour nous", abs(x0[0] + x1[0] - 1) < .01 and "Point pour nous" in t and "Fond gauche" in t, t); g.locator(".vt-p [aria-label=Fermer]").click(); g.locator("text=Changer de côté").click()
            tap(g, 1.03, .5); ok("dehors : faute, à qui le point ?", "dehors" in g.locator(".vt-p").inner_text()); pick(g, "on"); ok("dehors : faute de notre équipe, sans zone", json.loads(g.evaluate(PTS))[-1] == {"w": 0, "k": "fa"})
            g.locator("text=Annuler le dernier point").click(); tap(g, .2, .5); pick(g, "ad")
            # le même set avec les boutons : mêmes points
            g.evaluate("coT().matchs[coT().matchs.length-1].fini=1;CO.tab='match';renderCoach()"); g.locator(".vt-d0 .tile[onclick^='coNewMatch']").first.click(); g.wait_for_timeout(200); g.locator("text=Avec les boutons").click(); g.wait_for_timeout(200)
            ok("bascule : la façon d'avant revient, et reste sur la tablette", g.locator("text=Point pour nous").count() == 1 and g.evaluate("localStorage.getItem('eps.vol.match')") == "boutons" and g.locator("text=Toucher le terrain").count() == 1); g.evaluate("NC=0")
            for w, z, k in SET:
                if w == "a":
                    g.locator("button:has-text('Point pour nous')").click(); g.wait_for_timeout(40)
                    if k == "fa": g.locator("button:has-text('Sur une faute adverse')").click()
                    else: g.evaluate(f"document.querySelectorAll('.smhalf .smz')[{SMZ[z]}].dispatchEvent(new MouseEvent('click',{{bubbles:true}}))"); g.wait_for_timeout(40); g.locator(f".smhow button[onclick*=\"'{k}'\"]").click()
                else: g.locator("button:has-text('Point pour eux')").click(); g.wait_for_timeout(40); g.locator(f".tile[onclick*=\"k:'{k}'\"]").click()
                g.wait_for_timeout(40)
            n0 = g.evaluate("NC"); P0 = json.loads(g.evaluate(PTS)); sx = lambda L: [{k: v for k, v in x.items() if k != "xy"} for x in L]
            ok(f"même enregistrement point par point, sauf xy en plus (appuis : {n0} avant, {n1} maintenant)", sx(P) == P0 and n1 < n0, [x for x in zip(sx(P), P0) if x[0] != x[1]][:2])
            S_ = "(P=>{const a=agg([{pts:P}]);return JSON.stringify([a.w,a.l,a.win,a.loss,a.zone,a.fn,a.fadv])})"; ok("mêmes statistiques", g.evaluate(S_ + "(%s)" % json.dumps(P)) == g.evaluate(S_ + "(%s)" % json.dumps(P0)))
            ok("bilan : où ils marquent chez nous", "Où ils marquent chez nous" in g.evaluate("statsHtml_([{pts:%s}])" % json.dumps(P)) and "Où ils marquent" not in g.evaluate("statsHtml_([{pts:%s}])" % json.dumps(P0)))
            g.locator("text=Toucher le terrain").click(); g.wait_for_timeout(150); ok("retour au terrain pendant le match : score gardé", g.locator(".vt-e[data-e=a] b").inner_text() == "15" and g.locator(".vt-b").count() == 7)
            R = "(v=>{EPSP.set('match_saisie',v);renderCoach()})"; g.evaluate(R + "(1)"); ok("réglage : seulement les boutons", g.locator(".vt").count() == 0 and g.locator("text=Toucher le terrain").count() == 0); g.evaluate(R + "(2)"); ok("réglage : seulement le terrain", g.locator(".vt").count() == 1 and g.locator("text=Avec les boutons").count() == 0); g.evaluate(R + "(null)")
            # situation de match : 3 passes = 10 points, 2 passes = non compté, fond droit interdit, avant ★ 2
            g.evaluate("coSet(t=>{const m=curMatch(t);m.pts=[];m.sm={forme:'4c4',L:18,W:9,fin:{t:'pts',n:3},np:2,nl:3,prof:[3],lat:[3,6],zones:{r0c0:{m:'b',v:2},r1c2:{m:'x'}},regles:['Service par en dessous'],obs:[],pv:{p1:1,p2:0,p3:10,sv:1,fa:1}}})"); g.wait_for_timeout(100)
            ok("situation de match : zones ★ et interdite dessinées", g.locator(".vt-c .s").count() == 2 and "Interdite" in g.locator(".vt-c").inner_text()); tap(g, *pose("a", "VG")); ok("barème écrit sur les boutons", "★ 10 points" in g.locator(".vt-p").inner_text() and "ne compte pas" in g.locator(".vt-p").inner_text()); pick(g, "p3")
            tap(g, *pose("a", "AG")); pick(g, "p2"); tap(g, *pose("a", "AD")); pick(g, "p1"); tap(g, *pose("b", "AC")); pick(g, "ad3"); tap(g, *pose("b", "AC")); pick(g, "fa"); Q = sx(json.loads(g.evaluate(PTS)))
            ok("mêmes valeurs que le barème d'avant", Q == [{"w": 1, "k": "a3", "z": "VG", "np": 3, "sz": "r0c0", "sb": 10}, {"w": 1, "k": "a12", "z": "AG", "np": 2, "sz": "r1c0", "nc": 1}, {"w": 0, "k": "fa", "zx": 1, "z": "AD", "sz": "r1c2"}, {"w": 0, "k": "ad", "np": 3, "sb": 9}, {"w": 0, "k": "fa"}], Q)
            ok("fin annoncée sur le bouton", "3 points atteints" in g.locator(".vt-f .go").inner_text()); 
            if SH: g.screenshot(path=f"{SH}vt-sm.png")
            g.once("dialog", lambda d: d.accept()); g.locator(".vt-f .go").click(); g.wait_for_timeout(200); ok("fin du match : enregistré", g.evaluate("(m=>m.fini&&m.nous===1&&m.eux===3)(coT().matchs.slice(-1)[0])"))
        c.close()
    # tablette d'observation prêtée, puis tablette d'un terrain
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780)):
        o = f"observation {vw} × {vh}"; c, g = page(vw, vh); equipe(g); g.evaluate("(()=>{const t=coT(),c=coC(),e=c.equipes[1];t.matchs.push({id:'mo',date:today(),st:Date.now(),adv:e.nom,pts:[],fini:0,mode:'obs',ph:1,cible:5,pause:3,adj:{n:0,e:0},cont:[],obs:{eq:e.id,arbitre:e.el[0],marqueur:e.el[1]}});renderCoach()})()"); g.wait_for_timeout(200)
        tap(g, *pose("a", "AG")); z = g.evaluate("(()=>{const p=document.querySelector('.vt-p'),r=p.getBoundingClientRect();return p.scrollHeight<=p.clientHeight+2&&[...p.querySelectorAll('.vt-g button')].every(b=>b.getBoundingClientRect().height>=47&&b.scrollWidth<=b.clientWidth+1)})()"); ok(o + " : façons de marquer et fautes sur un seul panneau", z and g.locator(".vt-p .vt-g button").count() == 11)
        if SH: g.screenshot(path=f"{SH}vt-obs-{vw}.png")
        pick(g, "a3"); tap(g, *pose("b", "AG")); pick(g, "f:service"); tap(g, *pose("a", "VD")); pick(g, "f:filet"); Q = json.loads(g.evaluate(PTS)); ok(o + " : mêmes points que l'outil d'avant", [{k: v for k, v in x.items() if k != "xy"} for x in Q] == [{"w": 1, "k": "a3", "z": "AG"}, {"w": 0, "k": "sv", "f": "service"}, {"w": 1, "k": "fa", "f": "filet"}], Q)
        g.locator("text=Contester").click(); g.wait_for_timeout(100); ok(o + " : contestation comme avant", "conteste" in g.inner_text("#coach")); g.locator("#coach button:has-text('Annuler')").last.click(); g.wait_for_timeout(100); tap(g, *pose("a", "VD")); pick(g, "sv"); g.wait_for_timeout(100); ok(o + " : pause d'analyse à 3 points", "Pause d'analyse" in g.inner_text("#coach")); c.close()
    for (vw, vh) in ((1280, 800), (390, 780)):
        o = f"tablette du terrain {vw} × {vh}"; c, g = page(vw, vh); equipe(g); g.evaluate("(()=>{const c=coC(),[x,y]=c.equipes;terMine=()=>({c,k:1});omNew(c,{k:1,a:x.id,b:y.id,by:{ty:'ter',k:1,dev:'d'},obs:{},ph:1,cible:5,pause:0});CO.ter=1;CO.tid=null;renderCoach()})()"); g.wait_for_timeout(200)
        tap(g, *pose("a", "AG")); z = g.evaluate("(()=>{const p=document.querySelector('.vt-p');return p.scrollHeight<=p.clientHeight+2&&[...p.querySelectorAll('.vt-g button')].every(b=>b.getBoundingClientRect().height>=47&&b.scrollWidth<=b.clientWidth+1)})()"); ok(o + " : le panneau tient", z)
        if SH: g.screenshot(path=f"{SH}vt-ter-{vw}.png")
        pick(g, "p3"); tap(g, *pose("b", "VD")); pick(g, "p1"); tap(g, *pose("b", "AC")); pick(g, "f:tenue"); Q = g.evaluate("omToday(coC())[0].pts"); ok(o + " : points des deux équipes, zone vue de celle qui marque", [{k: v for k, v in x.items() if k != "xy"} for x in Q] == [{"w": "a", "k": "a3", "z": "AG", "np": 3}, {"w": "b", "k": "a12", "z": "VD", "np": 1}, {"w": "b", "k": "fa", "f": "tenue"}], Q)
        V = g.evaluate("coC().equipes[1].matchs.find(m=>m.virt).pts"); ok(o + " : l'autre équipe voit l'endroit de son côté", V[1]["xy"] == [100 - Q[1]["xy"][0], 100 - Q[1]["xy"][1]] and V[1]["w"] == 1 and V[0]["w"] == 0, V)
        for _ in range(4): tap(g, *pose("a", "AC")); pick(g, "sv")
        g.wait_for_timeout(100); ok(o + " : fin du set comme avant", "Enregistrer le match" in g.inner_text("#coach")); c.close()
    # choix de l'équipe : celle de la dernière fois en premier ; terrain de la dernière leçon déjà choisi
    c, g = page(1280, 800); ok("première fois : toutes les équipes", g.locator(".vq .tile").count() >= 2 and g.locator(".vq .tile.j").count() == 0); equipe(g); g.evaluate("(()=>{const t=coT();t.jours={'2020-01-01':Object.assign({},jour(t),{terrain:3})};CO.tid=null;save();renderCoach()})()"); g.wait_for_timeout(150)
    ok("la fois d'après : son équipe d'abord, en grand", "Équipe 1" in g.locator(".vq .tile").first.inner_text() and g.locator(".vq .tile.j").count() == 1); g.locator(".vq .tile.j").click(); g.wait_for_timeout(200); ok("feuille : terrain de la dernière leçon proposé, il reste « On commence »", "On commence au terrain 3" in g.locator("#coach .tr-go").inner_text()); g.locator("#coach .tr-go").click(); g.wait_for_timeout(300); ok("deux appuis : la leçon", g.locator("#coach .tk-bar").count() == 1)
    c.close()
    # 🧩 outils à manipuler : la feuille de terrain est passée toute seule
    c = b.new_context(service_workers="block", viewport=dict(width=1280, height=800)); c.add_init_script("window.EPS_TR=1"); g = c.new_page(); g.on("pageerror", lambda e: errs.append("outils " + str(e)[:200])); g.goto(B + "&libre=1&outils=1"); g.wait_for_timeout(5000); g.locator("#eps-outils button:has-text('Saisir un match')").first.click(); g.wait_for_timeout(3500); ok("outil « Saisir un match » : directement sur le terrain", g.locator(".vt .vt-t").count() == 1, g.inner_text("body")[:200]); c.close()
    b.close()
srv.terminate(); ok("aucune erreur dans les pages", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
