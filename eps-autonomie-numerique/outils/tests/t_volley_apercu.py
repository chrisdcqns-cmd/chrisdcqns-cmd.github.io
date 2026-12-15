# 👁 Ce que verront les élèves + situation de match sans fenêtre par-dessus (15/12/2026, demande de l'enseignant avec une capture d'iPhone :
# « pas en pop-up pour le choix des matchs » ; « avoir un visuel de ce que les élèves vont voir par rapport au choix que j'ai fait pour le match,
# mais aussi pour les situations »). Écran de téléphone (390 × 844).
# python3 t_volley_apercu.py <racine du dépôt>      (SHOTS=<dossier> pour les captures)
import asyncio, subprocess, sys, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; PORT = 8885
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:%d/eps-autonomie-numerique/volley/" % PORT; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
R = []; E = []; SH = os.environ.get("SHOTS", ""); N = [0]
def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:400]), flush=True)
async def shot(p, n):
    if SH: N[0] += 1; await p.screenshot(path=os.path.join(SH, "%02d_%s.png" % (N[0], n)))
async def tap(p, sel, txt=None):
    loc = p.locator(sel + " >> visible=true")
    if txt: loc = loc.filter(has_text=txt)
    el = loc.first; await el.evaluate("function(e){e.scrollIntoView({block:'center'})}"); await p.wait_for_timeout(100)
    bb = await el.bounding_box(); await p.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await p.wait_for_timeout(250)
async def top(p, sel):
    await p.evaluate("(function(){var x=document.querySelector(%s);if(x)x.scrollIntoView({block:'start'})})()" % json.dumps(sel)); await p.wait_for_timeout(150)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        cx = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True); await cx.add_init_script(SEED)
        p = await cx.new_page(); p.on("pageerror", lambda e: E.append(str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(U); await p.wait_for_timeout(4500); await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        # 1) préparer la leçon (fenêtre, comme depuis le cours du jour)
        await p.evaluate("EPSLC.jour.prepare('%s')" % CL); await p.wait_for_timeout(500)
        await tap(p, "#lc-jed [data-jm='fiche']"); await tap(p, "#lc-jed [data-jf]", "Leçon 4")
        ok("leçon : bouton « 👁 Ce que verront les élèves (1 situation) »", "1 situation" in await p.evaluate("(document.querySelector('#lc-jed [data-jpv]')||{}).innerText||''"))
        await tap(p, "#lc-jed [data-jpv]")
        pv = await p.evaluate("(function(){var x=document.querySelector('#lc-jed [data-jpvbox]');return x?x.innerText:''})()")
        ok("aperçu de la situation de la leçon 4, comme sur la tablette de l'équipe (but, essais, validation)", "Attaque en 3 touches" in pv and "Nos essais" in pv and "Situation validée" in pv, pv[:300])
        await top(p, "#lc-jed [data-jpvbox]"); await shot(p, "apercu_situation_lecon4")
        ok("l'aperçu est inerte (rien ne se touche dedans)", await p.evaluate("(function(){var x=document.querySelector('#lc-jed [data-jpvbox]');return !!x&&x.hasAttribute('inert')})()"))
        # 2) matchs : la situation de match se règle dans la leçon, sans fenêtre par-dessus
        await tap(p, "#lc-jed [data-jmf]"); await tap(p, "#lc-jed [data-jsm]")
        inl = await p.evaluate("(function(){var v=document.getElementById('vsm');return v?JSON.stringify({dans:!!v.closest('#lc-jed'),pos:getComputedStyle(v).position,cls:v.className}):'absent'})()")
        ok("« Créer la situation de match » s'ouvre dans la leçon (pas de fenêtre par-dessus)", '"dans":true' in inl and '"pos":"static"' in inl, inl)
        await tap(p, "#vsm [data-x]")
        ok("« ✕ Fermer » : le bouton « Créer la situation de match » revient", await p.evaluate("(function(){var b=document.querySelector('#lc-jed [data-jsm]');return !!b&&b.offsetParent!==null&&!document.getElementById('vsm')})()"))
        await tap(p, "#lc-jed [data-jsm]")
        await tap(p, "#vsm [data-mod]", "Marquer en 3 passes"); await tap(p, "#vsm [data-fn='11']")
        sp = await p.evaluate("(function(){var x=document.querySelector('#vsm .smprv');return x?x.innerText:''})()")
        ok("situation de match : aperçu élèves mis à jour (bandeau, demi-terrain, comment, barème)", "marquer en 3 passes" in sp and "Où le ballon est-il tombé" in sp and "ne compte pas" in sp and "en 11 points" in sp, sp[:400])
        await tap(p, "#vsm [data-smprv]"); await p.wait_for_timeout(500); await shot(p, "apercu_match_dans_l_editeur")
        await tap(p, "#vsm [data-pvq='p3'][data-n='10']")
        ok("changer le barème change l'aperçu tout de suite (★ 10 points)", "★ 10 points" in await p.evaluate("(document.querySelector('#vsm .smprv')||{}).innerText||''"))
        ft = await p.evaluate("(function(){var f=document.querySelector('#vsm .ft');return f?getComputedStyle(f).position:''})()")
        ok("« ✓ Enregistrer la situation » reste en bas de l'écran (collé)", ft == "sticky", ft)
        await tap(p, "#vsm [data-ok]")
        await tap(p, "#lc-jed [data-jpv]") if not await p.evaluate("!!document.querySelector('#lc-jed [data-jpvbox]')") else None
        pv2 = await p.evaluate("(function(){var x=document.querySelector('#lc-jed [data-jpvbox]');return x?x.innerText:''})()")
        ok("leçon : l'aperçu montre aussi le match (situation, barème, demi-terrain)", "Attaque en 3 touches" in pv2 and "MATCHS" in pv2.upper() and "Où le ballon est-il tombé" in pv2 and "★ 10 points" in pv2, pv2[-900:])
        await top(p, "#lc-jed [data-jpvbox] .smprv, #lc-jed [data-jpvbox] .smband"); await shot(p, "apercu_match_dans_la_lecon")
        # 3) sans fiche : situation écrite → aperçu
        await tap(p, "#lc-jed [data-jm='libre']")
        if await p.evaluate("!document.querySelector('#lc-jed [data-jst]')"): await tap(p, "#lc-jed [data-jsn]")
        await p.fill("#lc-jed [data-jst='0']", "Passe haute à deux"); await p.fill("#lc-jed [data-jsc='0']", "A lance, B renvoie en passe haute."); await p.fill("#lc-jed [data-jsr='0']", "7 passes sur 10")
        await p.evaluate("(function(){var x=document.querySelector('#lc-jed [data-jsr=\"0\"]');x.dispatchEvent(new Event('change',{bubbles:true}));x.blur()})()")
        if not await p.evaluate("!!document.querySelector('#lc-jed [data-jpvbox]')"): await tap(p, "#lc-jed [data-jpv]")
        else: await tap(p, "#lc-jed [data-jpv]"); await tap(p, "#lc-jed [data-jpv]")
        pv3 = await p.evaluate("(function(){var x=document.querySelector('#lc-jed [data-jpvbox]');return x?x.innerText:''})()")
        ok("sans fiche : la situation écrite apparaît comme sur la tablette (consigne, je réussis si)", "Passe haute à deux" in pv3 and "7 passes sur 10" in pv3, pv3[:300])
        await tap(p, "#lc-jed [data-x]")
        # 4) fiche de leçon : « 🏐 ＋ Situation de match » s'ouvre dans la fiche
        fid = await p.evaluate("(function(){var L=EPSLC.lecons?EPSLC.lecons():[];return ''})()")
        await p.evaluate("EPSLC.open('edit','app-volley-'+S.seq.lecons.find(function(x){return x.n===4}).id)"); await p.wait_for_timeout(900)
        if await p.evaluate("!!document.querySelector('[data-addsm]')"):
            await tap(p, "[data-addsm]")
            fi = await p.evaluate("(function(){var v=document.getElementById('vsm');return v?JSON.stringify({h:!!v.closest('[data-smhost]'),pos:getComputedStyle(v).position}):'absent'})()")
            ok("fiche de leçon : « 🏐 ＋ Situation de match » s'ouvre dans la fiche (pas de fenêtre)", '"h":true' in fi and '"pos":"static"' in fi, fi)
            await tap(p, "#vsm [data-x]")
            ok("« Annuler » referme sans rien laisser", await p.evaluate("!document.getElementById('vsm')&&!document.querySelector('[data-smhost]')"))
        else:
            ok("fiche de leçon ouverte avec « 🏐 ＋ Situation de match »", False, await p.evaluate("document.body.innerText.slice(0,300)"))
        await b.close()
    srv.terminate()
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
