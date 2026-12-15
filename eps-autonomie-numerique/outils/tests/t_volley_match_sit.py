# 🏐 Situation de match du volley (14/12/2026, demande de l'enseignant : « comme en badminton : nombre de points, règles, découpage du terrain,
# ce qui va être observé ») : fenêtre de création (terrain à zones commun eps-zones.js), situation rangée dans la fiche (titre, déroulement,
# critère, schéma = terrain), matchs du jour, fiche élève, tablette du coach (bandeau, zones à toucher, ★ points bonus, ⛔ point à l'adversaire,
# fin du match), « Ce qu'on observe » repris.
# python3 t_volley_match_sit.py <racine du dépôt>
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; PORT = 8883
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:%d/eps-autonomie-numerique/volley/" % PORT; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
FICHE = {"id": "Ltest", "titre": "Construire", "num": "2", "seq": "Volley-ball", "statut": "ok", "sits": [{"t": "Passe haute", "cons": "A lance, B renvoie.", "crQ": "7 passes sur 10"}], "u": 1}
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!sessionStorage.getItem('s')){sessionStorage.setItem('s','1');localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:{Ltest:" + json.dumps(FICHE) + "},pend:{},since:0}))}}catch(e){}"
R = []; E = []
def ok(n, c, d=""): R.append((n, bool(c), d))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda e: E.append(str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(U); await p.wait_for_timeout(4500)
        ok("terrain à zones commun chargé (eps-zones.js) et window.epsMatchSit déclaré", await p.evaluate("!!window.EPSZ&&!!window.epsMatchSit"))
        # 1) fiche : ＋ Situation de match
        await p.evaluate("EPSLC.open('edit','Ltest')"); await p.wait_for_timeout(900)
        ok("fiche : bouton « 🏐 ＋ Situation de match »", await p.evaluate("!!document.querySelector('[data-addsm]')"))
        await p.evaluate("document.querySelector('[data-addsm]').click()"); await p.wait_for_timeout(500)
        ok("situation de match ouverte dans la fiche (sans fenêtre, 15/12), bien visible", await p.evaluate("(function(){var o=document.getElementById('vsm');if(o)o.scrollIntoView({block:'start'});if(!o)return false;var r=o.querySelector('.hd').getBoundingClientRect(),e=document.elementFromPoint(r.left+20,r.top+10);return o.contains(e)})()"))
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-mod]'),x=>/Zone arrière/.test(x.innerText))[0].click()"); await p.wait_for_timeout(200)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-fn]'),x=>x.dataset.fn==='11')[0].click()"); await p.wait_for_timeout(200)
        # zone avant : interdite (toucher le terrain)
        await p.evaluate("document.querySelector('#vsmct').scrollIntoView({block:'center'})"); await p.wait_for_timeout(150)
        xy = await p.evaluate("(function(){var s=document.querySelector('#vsmct'),pt=s.createSVGPoint();pt.x=780;pt.y=450;var q=pt.matrixTransform(s.getScreenCTM());return [q.x,q.y]})()")
        await p.mouse.click(xy[0], xy[1]); await p.wait_for_timeout(200)
        zn = await p.evaluate("(document.querySelector('#vsm .zp b')||{}).innerText||''")
        ok("toucher le terrain choisit la zone (Avant)", zn.startswith("Avant"), zn)
        await p.evaluate("document.querySelector('#vsm [data-zm=\"x\"]').click()"); await p.wait_for_timeout(200)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-rg]'),x=>/Autopasse/.test(x.innerText))[0].click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-ob=\"a3\"]').click()"); await p.wait_for_timeout(150)
        ok("aucun champ à remplir au clavier hors consigne facultative", await p.evaluate("document.querySelectorAll('#vsm input').length===0"))
        await p.evaluate("document.querySelector('#vsm [data-ok]').click()"); await p.wait_for_timeout(600)
        s = json.loads(await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items.Ltest;return JSON.stringify(V.sits[V.sits.length-1])})()"))
        sm = s.get("sm") or {}
        ok("situation rangée dans la fiche (zones ★ et ⛔, 11 points, règle, observation)", sm.get("zones", {}).get("r1c0", {}).get("m") == "b" and sm.get("zones", {}).get("r0c0", {}).get("m") == "x" and sm.get("fin", {}).get("n") == 11 and sm.get("regles") and sm.get("obs") == ["a3"], sm)
        ok("titre, déroulement et critère écrits tout seuls", s.get("t", "").startswith("Match 4 contre 4") and "Zones :" in s.get("cons", "") and "Règles :" in s.get("cons", "") and s.get("crQ", "").startswith("Gagner le match"), s.get("t", "") + " | " + s.get("cons", ""))
        ok("schéma = terrain dessiné (image de la fiche)", await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items.Ltest,s=V.sits[V.sits.length-1],K=JSON.parse(localStorage.getItem('eps.lcimg.volley.v1')||'{}'),x=(K.items||{})[s.img];return !!x&&/^data:image\\/svg\\+xml/.test(x.d)})()"))
        ok("fiche : « 🏐 Régler la situation de match »", await p.evaluate("!!document.querySelector('[data-smed]')"))
        # retouche : le titre auto suit, une consigne écrite à la main reste
        await p.evaluate("document.querySelector('[data-smed]').click()"); await p.wait_for_timeout(400)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-fo]'),x=>x.dataset.fo==='3c3')[0].click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-ok]').click()"); await p.wait_for_timeout(500)
        t2 = await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items.Ltest;return V.sits[V.sits.length-1].t})()")
        ok("modifier la situation met le titre à jour (3 contre 3)", "3 contre 3" in t2, t2)
        # 2) fiche élève : terrain et règles
        await p.evaluate("document.querySelector('[data-see]').click()"); await p.wait_for_timeout(800)
        await p.evaluate("[].filter.call(document.querySelectorAll('#lc-st .lc-pastabs button'),x=>/Match/.test(x.innerText)).pop().click()"); await p.wait_for_timeout(300)
        st = await p.evaluate("(function(){var b=document.querySelector('#lc-st .bk.cur');return JSON.stringify({img:!!b.querySelector('img.lc-img'),t:b.innerText.slice(0,400)})})()")
        ok("fiche élève : terrain dessiné et règles", '"img":true' in st and "Zones" in st and "Autopasse" in st, st)
        await p.evaluate("document.querySelector('#lc-st [data-x]').click()"); await p.wait_for_timeout(200)
        await p.evaluate("(function(){var o=document.querySelector('.lc-ov');if(o)o.style.display='none'})()")
        # 3) leçon lancée, tablette du coach
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("EPSLC.ctl.start('%s','Ltest')" % CL); await p.wait_for_timeout(400)
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save();CO.cid=c.id;CO.tid='q0'})()""")
        ok("leçon lancée : situation de match transmise (liveLec)", await p.evaluate("!!smNow(C())"))
        await p.evaluate("coNewMatch('Les Lynx')"); await p.wait_for_timeout(300)
        ok("nouveau match : la situation est gardée dans le match", await p.evaluate("!!(curMatch(coT())||{}).sm"))
        h = await p.evaluate("coMatch(coC(),coT())")
        ok("écran du match : bandeau de la situation (terrain, règles)", "smband" in h and "Autopasse" in h, h[:200])
        await p.evaluate("CO.pt='w'"); h = await p.evaluate("coMatch(coC(),coT())")
        ok("point marqué : le demi-terrain de la situation à toucher (★ / ⛔)", "smhalf" in h and "★ 2 points" in h and "point à l&#39;adversaire" in h and "smTapT(" in h, h[:300])
        await p.evaluate("smTapT('r1c0')"); h = await p.evaluate("coMatch(coC(),coT())")
        ok("puis « comment ? » : 1, 2, 3 passes, service gagnant, sur une faute", all(x in h for x in ["En 1 passe", "En 2 passes", "En 3 passes", "Service gagnant", "Sur une faute adverse"]), h[:300])
        await p.evaluate("smHowT('p3')"); await p.wait_for_timeout(200)
        await p.evaluate("CO.pt='w';smTapT('r0c0');smHowT('p2')"); await p.wait_for_timeout(200)
        r = json.loads(await p.evaluate("(function(){var m=curMatch(coT());return JSON.stringify({sc:scOf(m),b:smBonus(m),p:m.pts})})()"))
        ok("★ zone arrière : point + 1 bonus ; ⛔ zone avant : point à l'adversaire", r["sc"] == [1, 1] and r["b"] == 1 and r["p"][0].get("z", "").startswith("A") and r["p"][0].get("np") == 3 and r["p"][1].get("zx") == 1, r)
        h = await p.evaluate("coMatch(coC(),coT())")
        ok("bandeau : points bonus et score de la situation", "Points bonus : 1" in h and "score de la situation : <b>nous 2 – 1 eux</b>" in h, h[:600])
        await p.evaluate("(function(){var t=coT(),m=curMatch(t);for(var i=0;i<10;i++)m.pts.push({w:1,k:'fa'});save()})()")
        h = await p.evaluate("coMatch(coC(),coT())")
        ok("fin du match annoncée à 11 points", "11 points atteints" in h, h[:600])
        ok("« Ce qu'on observe » repris de la situation", await p.evaluate("(function(){var p=planOf(C());if(p)p.mi=[];return miSel(C()).map(function(x){return x[0]}).join(',')==='a3'})()"))
        # 3 bis) une tablette par terrain (ou celle de l'équipe qui arbitre) : les deux équipes sur une tablette
        st = await p.evaluate("(function(){var h=omSetup(C(),{ar:'',key:'ter|1|q0|q1'});return JSON.stringify({c:OMS.cible,p:OMS.pause,b:/Situation du jour/.test(h)})})()")
        ok("tablette du terrain : réglage du match repris de la situation (set en 11, bandeau)", st == '{"c":11,"p":6,"b":true}', st)
        oid = await p.evaluate("(function(){var o=omStartObs(C(),{k:1,a:'q0',b:'q1',ar:'',key:'ter|1|q0|q1',by:{ty:'ter',k:1,dev:'x'}});return o.id})()")
        ok("le match du terrain garde la situation", await p.evaluate("!!C().oms['%s'].sm" % oid))
        await p.evaluate("OMA={s:'pt',q:'a'}"); h = await p.evaluate("omScreen(C(),C().oms['%s'])" % oid)
        ok("tablette du terrain : écran du point épuré, demi-terrain de la situation à toucher", "smband" not in h and "smTapO(" in h and "smhalf" in h and "★ 2 points" in h, h[:300])
        await p.evaluate("smTapO('r1c0');smHowO('%s','p3')" % oid); await p.evaluate("OMA={s:'pt',q:'b'};smTapO('r0c0');smHowO('%s','p1')" % oid); await p.wait_for_timeout(200)
        r2 = json.loads(await p.evaluate("(function(){var o=C().oms['%s'];return JSON.stringify({sc:omScore(o),ba:smBonO(o,'a'),bb:smBonO(o,'b')})})()" % oid))
        ok("tablette du terrain : ★ = bonus pour l'équipe qui marque, ⛔ = point pour l'autre équipe", r2["sc"] == [2, 0] and r2["ba"] == 1 and r2["bb"] == 0, r2)
        h = await p.evaluate("omScreen(C(),C().oms['%s'])" % oid)
        ok("tablette du terrain : score de la situation des deux équipes (3 – 0)", "3 – 0" in h, h[:900])
        h = await p.evaluate("coMatch(C(),C().equipes[1])")
        ok("tablette de l'équipe dont le match est compté ailleurs : situation et bonus affichés", "smband" in h, h[:300])
        # 4) matchs du jour (sans fiche)
        await p.evaluate("EPSLC.jour.prepare('%s')" % CL); await p.wait_for_timeout(600)
        await p.evaluate("(function(){var b=document.querySelector('#lc-jed [data-jm=\"libre\"]');if(b)b.click()})()"); await p.wait_for_timeout(200)
        await p.evaluate("(function(){var b=document.querySelector('#lc-jed [data-jmf]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click()})()"); await p.wait_for_timeout(300)
        ok("matchs du jour : « 🏐 Créer la situation de match »", await p.evaluate("!!document.querySelector('#lc-jed [data-jsm]')"))
        await p.evaluate("document.querySelector('#lc-jed [data-jsm]').click()"); await p.wait_for_timeout(400)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-mod]'),x=>/Couloirs/.test(x.innerText))[0].click()"); await p.wait_for_timeout(150)
        await p.evaluate("[].filter.call(document.querySelectorAll('#vsm [data-fo]'),x=>x.dataset.fo==='3c3')[0].click()"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm [data-ok]').click()"); await p.wait_for_timeout(400)
        jt = await p.evaluate("document.getElementById('lc-jed').innerText"); jt2 = await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#lc-jed [data-jmo]'),x=>x.getAttribute('aria-pressed')==='true')[0];return b?b.innerText:''})()")
        ok("matchs du jour : situation choisie, forme reprise (3 contre 3)", "Match 3 contre 3" in jt and jt2 == "3 contre 3", jt2 + " | " + jt[-500:])
        await b.close()
    srv.terminate()
    for n, o, d in R: print(("OK  " if o else "ÉCHEC ") + n + ("" if o else " · " + str(d)[:400]))
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
