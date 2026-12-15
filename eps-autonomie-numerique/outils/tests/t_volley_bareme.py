# 🏐 Barème réglable de la situation de match + réussite des élèves aux situations + Suivi compact (15/12/2026, demandes de l'enseignant :
# « régler moi-même : bonus de 100 ou 10 points pour un point en 3 passes, X points en 2 passes, et autres » ; « voir la réussite des élèves sur
# les situations, dans le suivi ou dans le bilan » ; « ce qu'on observe et le réglage des tablettes peuvent être réduits »).
# python3 t_volley_bareme.py <racine du dépôt>
import asyncio, subprocess, sys, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; PORT = 8884
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:%d/eps-autonomie-numerique/volley/" % PORT; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
R = []; E = []; SH = os.environ.get('SHOTS', ''); N = [0]
async def shot(p, n):
    if SH: N[0] += 1; await p.screenshot(path=os.path.join(SH, '%02d_%s.png' % (N[0], n)))
def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:400]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        cx = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cx.add_init_script(SEED)
        p = await cx.new_page(); p.on("pageerror", lambda e: E.append(str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(U); await p.wait_for_timeout(4500)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        # 1) barème dans la situation de match
        await p.evaluate("window.__SM=null;epsMatchSit.edit(null,function(s){window.__SM=s})"); await p.wait_for_timeout(300)
        ok("barème : une ligne par façon de marquer (1, 2, 3 passes, service gagnant, faute adverse)", await p.evaluate("document.querySelectorAll('#vsm .smpv .r').length===5"))
        await p.click("#vsm [data-pvp] >> text=1 · 5 · 10 points"); await p.wait_for_timeout(150)
        await p.click("#vsm [data-pvq='p3'][data-n='100']"); await p.wait_for_timeout(150)
        await p.click("#vsm [data-pvm='sv']"); await p.wait_for_timeout(150)
        await p.evaluate("document.querySelector('#vsm .smpv').scrollIntoView({block:'center'})"); await shot(p, "bareme_situation_de_match")
        await p.click("#vsm [data-pvv='p2']"); await p.wait_for_timeout(300)
        ok("toucher la valeur ouvre le pavé de l'appli (pas le clavier)", await p.evaluate("!!document.querySelector('.epp')") and await p.evaluate("document.querySelectorAll('#vsm input').length===0"))
        await shot(p, "bareme_pave_de_l_appli")
        await p.click(".epp [data-b]"); await p.click(".epp [data-k='2']"); await p.click(".epp [data-k='0']"); await p.click(".epp .ok"); await p.wait_for_timeout(300)
        pv = await p.evaluate("(function(){var t=document.querySelector('#vsm .pv');return t?t.innerText:''})()")
        ok("aperçu : « barème : en 2 passes = 20 points, en 3 passes = 100 points, service gagnant = ne compte pas »", "en 2 passes = 20 points" in pv and "en 3 passes = 100 points" in pv and "service gagnant = ne compte pas" in pv, pv)
        await p.click("#vsm [data-ok]"); await p.wait_for_timeout(300)
        sm = json.loads(await p.evaluate("JSON.stringify(window.__SM)"))
        ok("situation enregistrée avec son barème", sm and sm.get("pv") == {"p1": 1, "p2": 20, "p3": 100, "sv": 0, "fa": 1}, sm and sm.get("pv"))
        # 2) tablette du terrain : score de la situation selon le barème
        await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
          c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save();planEditD(c,today(),function(q){q.sm=window.__SM;q.smAt=Date.now()});CO.cid=c.id;CO.tid='q0'})()""")
        await p.evaluate("omSetup(C(),{ar:'',key:'ter|1|q0|q1'})")
        oid = await p.evaluate("(function(){var o=omStartObs(C(),{k:1,a:'q0',b:'q1',ar:'',key:'ter|1|q0|q1',by:{ty:'ter',k:1,dev:'x'}});return o.id})()")
        await p.evaluate("OMA={s:'pt',q:'a'}"); h = await p.evaluate("omScreen(C(),C().oms['%s'])" % oid)
        await p.evaluate("smTapO('')"); h = await p.evaluate("omScreen(C(),C().oms['%s'])" % oid)
        ok("« comment ? » : la valeur de chaque façon de marquer est écrite sur le bouton", "★ 100 points" in h and "★ 20 points" in h and "ne compte pas" in h, h[:600])
        if SH:
            hd = await p.evaluate("[].map.call(document.querySelectorAll('style,link[rel=stylesheet]'),function(x){return x.outerHTML}).join('')")
            q2 = await cx.new_page(); await q2.goto(U + "?vide"); await q2.set_content("<html><head><base href='%s'>%s</head><body style='background:#F4F1EA;padding:16px'><div id='coach'>%s</div></body></html>" % (U, hd, h)); await q2.wait_for_timeout(300)
            await shot(q2, "terrain_comment_avec_bareme"); await q2.close()
        await p.evaluate("smHowO('%s','p3')" % oid)
        for q, how in (("b", "p2"), ("a", "sv"), ("a", "fa"), ("b", "p1")):
            await p.evaluate("OMA={s:'pt',q:'%s'};smTapO('');smHowO('%s','%s')" % (q, oid, how))
        r = json.loads(await p.evaluate("(function(){var o=C().oms['%s'];return JSON.stringify({sc:omScore(o),ba:smBonO(o,'a'),bb:smBonO(o,'b')})})()" % oid))
        ok("3 passes = 100, 2 passes = 20, service gagnant non compté : points joués 2 – 2, score de la situation 101 – 21", r["sc"] == [2, 2] and r["ba"] == 99 and r["bb"] == 19, r)
        h = await p.evaluate("smBandO(C(),C().oms['%s'])" % oid)
        ok("bandeau : barème et score de la situation (Les Aigles 101 – 21 Les Lynx)", "101 – 21" in h and "barème" in h, h[:700])
        # 3) tablette d'une équipe : point pour nous / pour eux
        await p.evaluate("coNewMatch('Les Lynx')"); await p.wait_for_timeout(200)
        await p.evaluate("CO.pt='w';smTapT('');smHowT('p2')")
        await p.evaluate("coAdd({w:0,k:'ad'})"); h = await p.evaluate("coMatch(coC(),coT())")
        ok("« ＋ Point pour eux » → attaque adverse : en combien de passes ? (avec la valeur)", "Leur attaque : en combien de passes" in h and "★ 100 points" in h, h[:400])
        await p.evaluate("smLossT(3)"); await p.evaluate("coAdd({w:0,k:'rc'})"); await p.evaluate("coAdd({w:0,k:'fa'})")
        t = json.loads(await p.evaluate("(function(){var m=curMatch(coT());return JSON.stringify({sc:scOf(m),bo:smBonus(m),be:smBonus(m,1),h:coMatch(coC(),coT())})})()"))
        ok("tablette d'une équipe : nous 2 passes (20), eux 3 passes (100) + faute (1), leur service gagnant non compté", t["sc"] == [1, 2] and t["bo"] == 19 and t["be"] == 99, {k: t[k] for k in ("sc", "bo", "be")})
        ok("bandeau de l'équipe : score de la situation « nous 20 – 101 eux »", "nous 20 – 101 eux" in t["h"], t["h"][:700])
        # 4) réussite des élèves sur une situation envoyée → Suivi et Bilan
        await p.evaluate("""(function(){var c=C();planEditD(c,today(),function(q){q.sn={all:{t:'Attaque en 3 touches',cons:'',cr:'',at:Date.now()}}});var x=planOf(c).sn.all,k=snKey(x),E=c.equipes[0].el;
          essSet('q0',k,E[0],2);essSet('q0',k,E[1],1);essSet('q0',k,E[2],0)})()""")
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(300); await p.evaluate("vTab('sit')"); await p.wait_for_timeout(400)
        st = await p.evaluate("(function(){var x=document.querySelector('.vsr');return x?x.innerText:''})()")
        await p.evaluate("(function(){var x=document.querySelector('.vsr');if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "suivi_reussite_des_eleves")
        ok("Suivi → ▶ Situations : réussite des élèves, par équipe (✅ / 🟠 / ❌) avec le titre de la situation", "Réussite des élèves aux situations" in st and "Attaque en 3 touches" in st and "Les Aigles" in st and "1/3 réussis" in st, st[:500])
        await p.evaluate("vTab('fin')"); await p.wait_for_timeout(400)
        ok("Suivi → 🏁 Bilan et rangement : même tableau", "Attaque en 3 touches" in await p.evaluate("(function(){var x=document.querySelector('.vsr');return x?x.innerText:''})()"))
        await p.evaluate("(function(){var b=document.querySelector('#nav button[data-t=\"bilan\"]');if(b)b.click();else renderBilan()})()"); await p.wait_for_timeout(600)
        bl = await p.evaluate("(function(){var x=document.querySelector('#t-bilan .vsr');return x?x.innerText:''})()")
        await p.evaluate("(function(){var x=document.querySelector('#t-bilan .vsr');if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "bilan_reussite_aux_situations")
        ok("onglet Bilan : réussite aux situations sur la séquence (réussies, taux)", "Réussite aux situations" in bl and "50 %" in bl, bl[:500])
        nm = await p.evaluate("EPSLC.sitNom(snKey(planOf(C()).sn.all))")
        ok("Évaluer : le titre de la situation envoyée est connu (EPSLC.sitNom)", nm == "Attaque en 3 touches", nm)
        # 5) Suivi compact : « On observe » et « Tablettes » repliés
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(300); await p.evaluate("vTab('mt')"); await p.wait_for_timeout(400)
        f = json.loads(await p.evaluate("JSON.stringify({mi:!!document.querySelector('[data-vfold=\"mi\"]'),tm:!!document.querySelector('[data-vfold=\"tm\"]'),pick:!!document.querySelector('.mipick'),tb:!!document.querySelector('.tmode'),ch:!!document.querySelector('.vmb2 .smpt')})"))
        await p.evaluate("(function(){var x=document.querySelector('.vmb2');if(x)x.scrollIntoView({block:'start'})})()"); await shot(p, "suivi_matchs_reglages_reduits")
        ok("Suivi → 🏐 Matchs : « 🎯 On observe » et « 📱 Tablettes » réduits à une ligne, situation de match dans la carte", f["mi"] and f["tm"] and not f["pick"] and not f["tb"] and f["ch"], f)
        await p.click("[data-vfold='mi']"); await p.wait_for_timeout(250)
        ok("toucher « On observe » déplie les indicateurs, « ▴ Replier » les range", await p.evaluate("!!document.querySelector('.mipick')"))
        await p.click(".vfold-op .vfb"); await p.wait_for_timeout(250)
        ok("replié de nouveau", await p.evaluate("!document.querySelector('.mipick')&&!!document.querySelector('[data-vfold=\"mi\"]')"))
        await p.click("[data-vfold='tm']"); await p.click(".tmode button >> text=Une par terrain"); await p.wait_for_timeout(300)
        ok("« Une par terrain » sans tablette attribuée : le réglage reste ouvert", await p.evaluate("!!document.querySelector('.tmode')"))
        await b.close()
    srv.terminate()
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
