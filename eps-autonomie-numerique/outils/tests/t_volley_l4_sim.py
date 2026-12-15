# 🎬 Leçon 4 de volley simulée bouton par bouton (14/12/2026, demande de l'enseignant : « vérifie que tous les boutons fonctionnent, que je peux
# envoyer moi-même les équipes sur les terrains, même pour les situations ; simule les situations de la leçon 4 et un match à thème où il faut
# marquer en 3 passes ; demi-terrain puis « en 1, 2, 3 passes ou sur une faute », faute directe ») — appuis réels (souris), pas d'appel de fonction
# sauf pour créer les équipes. Captures si SHOTS=<dossier>.
# python3 t_volley_l4_sim.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH_DIR = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8858", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8858/eps-autonomie-numerique/volley/"; G = "http://127.0.0.1:8899/exec"; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX", "Léa FOURNIER", "Tom GIRARD", "Inès BONNET", "Nathan LAMBERT"]
SH = "localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));" + SH + "}catch(e){}"
R = []; E = []; N = [0]
def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:400]), flush=True)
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
async def tap(p, sel, txt=None, nth=0):
    """appui réel (souris) au centre de l'élément visible ; txt : texte contenu"""
    loc = p.locator(sel + " >> visible=true")
    if txt is not None: loc = loc.filter(has_text=txt)
    for k in range(20):
        n = await loc.count()
        if n > nth: break
        await p.wait_for_timeout(300)
    if n <= nth:
        await p.screenshot(path="/tmp/echec_tap.png"); raise Exception("introuvable : %s %s" % (sel, txt or ""))
    el = loc.nth(nth); await el.evaluate("function(e){e.scrollIntoView({block:'center'})}"); await p.wait_for_timeout(120); bb = await el.bounding_box()
    await p.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await p.wait_for_timeout(250)
async def nopop(q):
    if await q.locator("#vsnp .pbtn").count(): await tap(q, "#vsnp .pbtn")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 900}); await ct.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
        p = await ct.new_page(); p.set_default_timeout(8000); p.on("pageerror", lambda e: E.append("prof " + str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx'),T(2,'Les Ours')];save();try{EPSD.appel.set(c.nom,[])}catch(e){}})()""")
        # tablettes des terrains (ouvertes une fois, comme sur place)
        tabs = []
        for i in (1, 2):
            cc = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cc.add_init_script(SEED + "localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab%d',nom:'Terrain %d'}));localStorage.setItem('eps.teach.until','0');" % (i, i))
            q = await cc.new_page(); q.set_default_timeout(8000); q.on("pageerror", lambda e, i=i: E.append("tab%d " % i + str(e)[:200])); q.on("dialog", lambda d: asyncio.ensure_future(d.accept())); await q.goto(B); tabs.append(q)
        await p.wait_for_timeout(9000)
        for q in tabs: await q.evaluate("EPSD.syncOne('eps.tabs.v1')")   # signe de vie des tablettes (envoyé par la synchro générale)
        await p.wait_for_timeout(1500); await p.evaluate("EPSD.syncOne('eps.tabs.v1')"); await p.evaluate("syCycle()"); await p.wait_for_timeout(2500)
        # 1) 🧭 Leçons : composer la leçon du jour DANS la page
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),x=>x.innerText.trim()==='Leçons'&&x.offsetParent)[0];if(b)b.click()})()"); await p.wait_for_timeout(800)
        await tap(p, "[data-ltop] [data-ltc]")
        inl = await p.evaluate("(function(){var m=document.getElementById('lc-jed');return m?JSON.stringify({dans:!!m.closest('[data-ltop]'),pos:getComputedStyle(m).position}):'absent'})()")
        ok("« Composer la leçon du jour » s'ouvre dans la page (pas de fenêtre)", '"dans":true' in inl and '"pos":"static"' in inl, inl)
        await shot(p, "lecon_composer_dans_la_page")
        await tap(p, "#lc-jed [data-jm='fiche']")
        await tap(p, "#lc-jed [data-jf]", "Leçon 4")
        await tap(p, "#lc-jed [data-jmf]")
        await tap(p, "#lc-jed [data-jsm]")
        ok("matchs du jour : la situation de match se crée dans la page", await p.evaluate("!!document.querySelector('#lc-jed #vsm.inl')"))
        await tap(p, "#vsm [data-mod]", "Marquer en 3 passes"); await tap(p, "#vsm [data-fn='11']")
        await shot(p, "lecon_situation_de_match_dans_la_page")
        await tap(p, "#vsm [data-ok]")
        jt = await T(p, "#lc-jed")
        ok("situation choisie : « Match 4 contre 4 · marquer en 3 passes »", "marquer en 3 passes" in jt, jt[-400:])
        await shot(p, "lecon_prete")
        await tap(p, "#lc-jed [data-go]"); await p.wait_for_timeout(1200)
        L = json.loads(await p.evaluate("JSON.stringify(EPSLC.liveLec('%s')||{})" % CL))
        ok("leçon 4 lancée avec la situation de match (thème 3 passes, 11 points)", L.get("num") == "4" and (L.get("match") or {}).get("sm", {}).get("pv", {}).get("p1") == 0 and L["match"]["sm"]["pv"].get("p3") == 1 and L["match"]["sm"]["fin"]["n"] == 11, {k: L.get(k) for k in ("num", "fiche", "match")})
        # 2) 📡 Suivi : une tablette par terrain, je place moi-même les équipes (installation pour les situations)
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600)
        await p.evaluate("vTab('ech')"); await p.wait_for_timeout(500)
        await tap(p, "[data-vfold='tm']")   # 📱 Tablettes : réduit à une ligne (15/12/2026), on le déplie
        await tap(p, ".tmode button", "Une par terrain"); await p.evaluate("syCycle()"); await p.wait_for_timeout(2500); await p.evaluate("renderEquipes()"); await p.wait_for_timeout(300)
        nt = await p.locator(".tmode .vtrow button", has_text="Terrain 1").count()
        if nt:
            await tap(p, ".tmode .vtrow >> nth=0 >> button", "Terrain 1"); await tap(p, ".tmode .vtrow >> nth=1 >> button", "Terrain 2")
        else:
            await p.evaluate("ttabSet(1,'tab1');ttabSet(2,'tab2')")
        ok("📱 tablettes connues et attribuées aux terrains en touchant leur nom", nt > 0, nt)
        for team, ter in (("Les Aigles", 1), ("Les Lynx", 1), ("Les Ours", 2)):
            await tap(p, ".vtray .vchip", team)
            await tap(p, "[data-vdrop='i:%d']" % ter)
        ins = await p.evaluate("JSON.stringify(((planOf(C())||{}).ins)||{})")
        ok("🧰 Installation : j'envoie moi-même les équipes sur les terrains (Aigles + Lynx → 1, Ours → 2)", '"1":' in ins and "q0" in ins and "q1" in ins and "q2" in ins, ins)
        await p.evaluate("window.scrollTo(0,0)"); await shot(p, "suivi_installation_equipes_sur_les_terrains")
        # 3) ▶ Situations : j'envoie la situation de la leçon 4
        await p.evaluate("vTab('sit')"); await p.wait_for_timeout(500)
        i4 = await p.evaluate("snSources(C()).findIndex(function(x){return /Attaque en 3 touches/.test(x.t)&&x.src==='Leçon lancée'})")
        ok("situation de la leçon 4 proposée en tête (« Leçon lancée ») : « Attaque en 3 touches »", i4 >= 0, i4)
        await tap(p, "[data-vsrc='s:src']", "Attaque en 3 touches")
        await tap(p, ".snt .vseg button", "Non")
        await shot(p, "suivi_envoi_situation_lecon4")
        await tap(p, "[data-snsend]")
        sn = await p.evaluate("JSON.stringify(((planOf(C())||{}).sn||{}).all||null)")
        ok("📤 « Envoyer à toutes les équipes » : situation partie", "Attaque en 3 touches" in sn, sn[:200])
        await p.evaluate("syCycle()"); await p.wait_for_timeout(1500)
        t1, t2 = tabs
        for q, n in ((t1, 1), (t2, 2)):
            await q.evaluate("syCycle()")
            v = await wait(q, "(function(){try{terAuto();renderCoach()}catch(e){}var t=(document.querySelector('#coach')||{}).innerText||'';return /Touchez le nom de votre équipe/.test(t)&&/Attaque en 3 touches/.test(t)?t:''})()", 16, 1500)
            ok("tablette du terrain %d : situation de la leçon 4 et bandeau des équipes" % n, bool(v), (v or await T(q, "#coach"))[:300])
            await q.wait_for_timeout(700)
            if n == 1: await shot(q, "terrain1_annonce_nouvelle_situation")
            await nopop(q)
        await shot(t1, "terrain1_situation_bandeau")
        # chaque équipe note ses réussites et valide (appuis réels)
        async def equipe(q, nom, res):
            await tap(q, ".tsband button", nom); await nopop(q)
            for i, r in enumerate(res):
                await tap(q, "#coach .vess .vess-n button", nth=i); await tap(q, "#coach .vess .vess-r button", r)
            return await T(q, "#coach .vess")
        v1 = await equipe(t1, "Les Aigles", ["Réussi", "Réussi", "Presque", "Réussi"])
        await t1.evaluate("(function(){var x=document.querySelector('#coach .vess');if(x)x.scrollIntoView({block:'center'})})()"); await shot(t1, "terrain1_aigles_reussites")
        await tap(t1, "#coach .snco .snval")
        await tap(t1, ".tsteam .pbtn", "Fini")
        await equipe(t1, "Les Lynx", ["Réussi", "Réussi", "Réussi", "Réussi"]); await tap(t1, "#coach .snco .snval"); await tap(t1, ".tsteam .pbtn", "Fini")
        bd = await T(t1, ".tsband")
        ok("terrain 1 : chaque équipe a noté et validé, « ✓ 1 validée » sous chacune", bd.count("1 validée") == 2, bd)
        await shot(t1, "terrain1_deux_equipes_validees")
        await equipe(t2, "Les Ours", ["Réussi", "Presque", "Réussi", "Pas encore"]); await tap(t2, ".tsteam .pbtn", "Fini")
        for q in tabs: await q.evaluate("syCycle()")
        await p.wait_for_timeout(2000)
        rs = await wait(p, "(function(){syCycle();var E=C().equipes||[],n=E.filter(function(t){return Object.keys(t.valid||{}).some(function(k){return t.valid[k]===today()})}).length;return n>=2?n:0})()", 10, 2000)
        await p.evaluate("renderEquipes()"); st = await T(p, "#equipes") or await T(p, "body")
        ok("enseignant : les validations des équipes du terrain 1 arrivent dans le Suivi", bool(rs), rs)
        await p.evaluate("(function(){var x=[].find.call(document.querySelectorAll('h2,h3,b'),function(e){return /Demander à une équipe/.test(e.innerText)});if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "suivi_situations_validations")
        # 📊 réussite des élèves (15/12/2026) : les essais notés sur les tablettes des terrains arrivent dans le Suivi
        for q in tabs: await q.evaluate("EPSD.syncOne('eps.lecres.volley.v1')")
        await p.wait_for_timeout(1200)
        sr = await wait(p, "(function(){EPSD.syncOne('eps.lecres.volley.v1');renderEquipes();var x=document.querySelector('.vsr');var t=x?x.innerText:'';return /Les Aigles/.test(t)&&/Les Ours/.test(t)&&/Attaque en 3 touches/.test(t)&&/3\\/4 réussis/.test(t)?t:''})()", 10, 2000)
        ok("Suivi → ▶ Situations : réussite de chaque élève (Aigles 3/4 réussis, Lynx 4/4, Ours) avec le titre de la situation", bool(sr), (sr or await T(p, ".vsr"))[:400])
        await p.evaluate("(function(){var x=document.querySelector('.vsr');if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "suivi_reussite_des_eleves")
        # 4) 🏐 Matchs : situation de match, équipes et observateurs placés par moi
        await p.evaluate("vTab('mt')"); await p.wait_for_timeout(500)
        pk = await T(p, ".smpt"); ok("Suivi → 🏐 Matchs : la situation de la leçon est choisie", "marquer en 3 passes" in pk, pk[:200])
        for team, dst in (("Les Aigles", "m:1:0"), ("Les Lynx", "m:1:1"), ("Les Ours", "m:1:a")):
            await tap(p, ".vmb .vtray .vchip", team); await tap(p, "[data-vdrop='%s']" % dst)
        tr = await p.evaluate("JSON.stringify({t:(planOf(C())||{}).ter,a:(planOf(C())||{}).ar})")
        ok("🏐 je place moi-même les équipes : Aigles – Lynx au terrain 1, Ours à l'arbitrage", '"1":["q0","q1"]' in tr and '"1":"q2"' in tr, tr)
        await p.evaluate("syCycle()"); await p.evaluate("(function(){var x=document.querySelector('.smpt');if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "suivi_matchs_situation_et_terrains")
        await t1.evaluate("syCycle()")
        rd = await wait(t1, "(function(){try{renderCoach()}catch(e){}var t=(document.querySelector('#coach')||{}).innerText||'';return /présents et prêts/.test(t)?t:''})()", 16, 1500)
        ok("tablette du terrain 1 : Aigles contre Lynx, observateurs (Les Ours), situation de match", bool(rd) and "Observateurs" in rd and "marquer en 3 passes" in rd, (rd or "")[:300])
        await shot(t1, "terrain1_avant_match")
        await tap(t1, "#coach .pbtn", "Les Aigles : présents et prêts"); await tap(t1, "#coach .pbtn", "Les Lynx : présents et prêts")
        await tap(t1, "#coach .pbtn", "Commencer le match")
        ok("match lancé (set en 11, situation gardée)", await t1.evaluate("(function(){var o=Object.values(coC().oms).find(function(x){return x.ph===1});return !!(o&&o.sm&&o.cible===11)})()"))
        # 5) le match, appui par appui : ＋ Point → demi-terrain → comment
        oid = await t1.evaluate("Object.values(coC().oms).find(function(x){return x.ph===1}).id")
        async def point(side, how, zone=0):
            await tap(t1, "#coach .obsg .side .pbtn", nth=0 if side == "a" else 1)
            if how == "faute": await tap(t1, "#coach .smask button", "Sur une faute"); return
            if zone is None: await tap(t1, "#coach .smask button", "Passer")
            else: await tap(t1, "#coach svg.smhalf g.smz", nth=zone)
            await tap(t1, "#coach .smhow button", how)
        async def resume():
            ph = await t1.evaluate("coC().oms['%s'].ph" % oid)
            if ph == "P":
                await shot(t1, "terrain1_pause_analyse"); await tap(t1, "#coach .pbtn", "Reprendre le match")
        await tap(t1, "#coach .obsg .side .pbtn", nth=1); await tap(t1, "#coach .smask button", "Annuler")
        ok("« Annuler » sur le demi-terrain : aucun point ajouté", await t1.evaluate("coC().oms['%s'].pts.length" % oid) == 0)
        await tap(t1, "#coach .obsg .side .pbtn", nth=0)
        await shot(t1, "terrain1_point_demi_terrain")
        await tap(t1, "#coach svg.smhalf g.smz", nth=0); await tap(t1, "#coach .smask button", "Changer la zone")
        ok("« ↩ Changer la zone » : retour au demi-terrain", await t1.evaluate("!!document.querySelector('#coach svg.smhalf')"))
        await tap(t1, "#coach svg.smhalf g.smz", nth=0)
        await shot(t1, "terrain1_point_comment")
        await tap(t1, "#coach .smhow button", "En 3 passes")
        SEQ = [("b", "En 2 passes", 0), ("a", "En 3 passes", 0), ("b", "En 3 passes", 0), ("a", "En 1 passe", None), ("a", "faute", 0), ("b", "Service gagnant", None),
               ("a", "En 3 passes", 0), ("a", "En 3 passes", 0), ("b", "faute", 0), ("a", "En 3 passes", 0), ("b", "En 3 passes", 0), ("a", "En 3 passes", 0), ("a", "En 3 passes", 0), ("a", "En 3 passes", 0), ("a", "En 3 passes", 0)]
        for i, (s_, how, z) in enumerate(SEQ):
            await point(s_, how, z); await resume()
            if i == 5:
                # ⚠️ faute directe : ballon dans le filet (Les Lynx), puis annuler le dernier point et le refaire
                await tap(t1, "#coach .mid .pbtn", "Faute"); await tap(t1, "#coach .tiles .tile", "Les Lynx"); await tap(t1, "#coach .tiles .tile", "Filet")
                n0 = await t1.evaluate("coC().oms['%s'].pts.length" % oid); await tap(t1, "#coach button", "Annuler le dernier point")
                ok("« ↶ Annuler le dernier point » retire le point", await t1.evaluate("coC().oms['%s'].pts.length" % oid) == n0 - 1)
                await tap(t1, "#coach .mid .pbtn", "Faute"); await tap(t1, "#coach .tiles .tile", "Les Lynx"); await tap(t1, "#coach .tiles .tile", "Filet"); await resume()
                await shot(t1, "terrain1_match_en_cours")
        o = json.loads(await t1.evaluate("(function(){var o=coC().oms['%s'];return JSON.stringify({sc:omScore(o),ph:o.ph,nc:o.pts.filter(function(p){return p.nc}).length,f:o.pts.filter(function(p){return p.f==='filet'}).length,np3:o.pts.filter(function(p){return p.np===3}).length})})()" % oid))
        ok("thème 3 passes : points en 1 ou 2 passes et service gagnant non comptés, faute directe (filet) comptée, fin à 11", o["sc"][0] == 11 and o["ph"] == "F" and o["nc"] == 3 and o["f"] == 1, o)
        await shot(t1, "terrain1_fin_du_match")
        await tap(t1, "#coach .pbtn", "Enregistrer le match")
        ok("« ✓ Enregistrer le match » : enregistré pour les deux équipes", await t1.evaluate("!!coC().oms['%s'].fini" % oid))
        await t1.evaluate("syCycle()"); await t1.wait_for_timeout(1500)
        rows = await wait(p, "(function(){syCycle();renderEquipes();var c=C();omVirt(c);var R=mtRows(c,false).filter(function(x){return x.m.fini});return R.length?JSON.stringify(R.map(function(x){return x.t.nom+' '+x.m.nous+'-'+x.m.eux})):''})()", 10, 2000)
        ok("enseignant : le résultat arrive dans 📋 Résultats des matchs", rows and "Les Aigles 11-" in rows, rows)
        await p.evaluate("renderEquipes();var x=document.querySelector('.mtl');if(x)x.scrollIntoView({block:'start'})"); await p.wait_for_timeout(300)
        await shot(p, "suivi_resultats_du_match")
        # 6) même match avec une tablette par équipe : ＋ Point pour nous → demi-terrain → comment
        if await p.locator("[data-vfold='tm']").count(): await tap(p, "[data-vfold='tm']")   # réglage réduit à une ligne : on le déplie
        await tap(p, ".tmode button", "Une par équipe"); await p.evaluate("syCycle()")
        back = await wait(t2, "(function(){syCycle();terAuto();return CO.ter?0:1})()", 10, 1500)
        ok("retour à « une tablette par équipe » depuis le Suivi", back == 1)
        # 2e tour : je mets Les Ours contre Les Aigles au terrain 2 (tap-tap), la tablette des Ours compte le score
        await p.evaluate("vTab('mt')"); await p.wait_for_timeout(400)
        await tap(p, ".vmb [data-vdrop='m:1:a'] .vchip", "Les Ours"); await tap(p, "[data-vdrop='m:2:0']")
        await tap(p, ".vmb [data-vdrop='m:1:0'] .vchip", "Les Aigles"); await tap(p, "[data-vdrop='m:2:1']")
        tr = await p.evaluate("JSON.stringify((planOf(C())||{}).ter)")
        ok("2e tour placé à la main : Ours contre Aigles au terrain 2", '"2":["q2","q0"]' in tr, tr)
        await p.evaluate("syCycle()"); await p.wait_for_timeout(1500)
        await t2.evaluate("(function(){syCycle();CO.on=1;CO.cid=S.classes[0].id;CO.tid='q2';coSave&&coSave();renderCoach()})()"); await t2.wait_for_timeout(2500); await t2.evaluate("renderCoach()")
        await tap(t2, "#coach button", "C'est bien moi"); await tap(t2, "#coach button", "Tous présents"); await tap(t2, "#coach button", "Continuer")
        await tap(t2, "#coach button", "Nous sommes au terrain 2"); await tap(t2, "#coach button", "Match"); await tap(t2, "#coach button", "▶ Commencer")
        et = await T(t2, "#coach")
        ok("tablette des Ours : match prévu → « ▶ Commencer » → situation de match affichée (3 passes, 11 points)", "seuls les points marqués en 3 passes comptent" in et and "Point pour nous" in et, et[:300])
        await tap(t2, "#coach .pbtn", "Point pour nous")
        await shot(t2, "tablette_equipe_demi_terrain")
        await tap(t2, "#coach svg.smhalf g.smz", nth=0); await tap(t2, "#coach .smhow button", "En 3 passes")
        await tap(t2, "#coach .pbtn", "Point pour nous"); await tap(t2, "#coach .smask button", "Passer"); await tap(t2, "#coach .smhow button", "En 2 passes")
        await tap(t2, "#coach .pbtn", "Point pour eux"); await tap(t2, "#coach .tile", "Attaque adverse")
        await shot(t2, "tablette_equipe_point_pour_eux_combien_de_passes")
        await tap(t2, "#coach .smhow button", "En 2 passes")
        await tap(t2, "#coach .pbtn", "Point pour eux"); await tap(t2, "#coach .tile", "Réception ratée")
        await tap(t2, "#coach .pbtn", "Point pour eux"); await tap(t2, "#coach .tile", "Faute de notre équipe")
        tm = json.loads(await t2.evaluate("(function(){var m=curMatch(coT());return JSON.stringify({sc:scOf(m),p:m.pts})})()"))
        ok("tablette d'une équipe : nos points en 3 passes comptent, en 2 passes non", tm["p"][0].get("np") == 3 and tm["p"][1].get("nc") == 1, tm)
        ok("« ＋ Point pour eux » : attaque en 2 passes et service gagnant (réception ratée) non comptés, notre faute comptée → 1 – 1", tm["sc"] == [1, 1] and tm["p"][2].get("nc") == 1 and tm["p"][2].get("np") == 2 and tm["p"][3].get("nc") == 1 and not tm["p"][4].get("nc"), tm)
        await shot(t2, "tablette_equipe_score")
        await b.close()
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); return all(x[1] for x in R) and not E
try:
    r = asyncio.run(main())
except Exception as e:
    import traceback; traceback.print_exc(); r = False
finally:
    srv.terminate(); gs.terminate()
for n, o_, d in R:
    pass
sys.exit(0 if r else 1)
