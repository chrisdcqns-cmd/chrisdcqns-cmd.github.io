# Carnet de notes relié (29/11/2026) : cases vides à remplir (absent, dispensé, non noté, note), absents / dispensés visibles, en-tête collé
#   sans chevauchement, alerte refermable, double appui = aller à l'évaluation (dans la console si le carnet y est ouvert), 🗑 supprimer une évaluation.
# python3 t_carnet_liens.py <racine du dépôt>      (classe fictive, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8891", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8891/eps-autonomie-numerique/"
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));sessionStorage.setItem('eps.console.ok','1');}catch(e){}"
CL = "DÉMO (fictive)"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 760}); await c.add_init_script(INIT)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2200)
        names = await p.evaluate("(cl)=>{var o=EPSL.items().filter(function(x){return x.nom===cl})[0];return EPSL.people(o).map(function(z){return z.full||((z.prenom||'')+' '+(z.nom||'')).trim()})}", CL)
        ok("classe fictive : élèves lus", len(names) >= 6, names)
        D = "2026-11-20"
        await p.evaluate("""([cl,N,D])=>{var put=function(k,id,it){var V=JSON.parse(localStorage.getItem(k)||'null')||{items:{},pend:{},since:0};it.id=id;it.u=Date.now();V.items[id]=it;localStorage.setItem(k,JSON.stringify(V))};
          var el={};el[N[0]]={p:3,s:2,t:2};el[N[1]]={p:2,s:2,t:1};put('eps.leceval.acrosport.v1',cl+'|'+D,{cls:cl,day:D,el:el});
          put('eps.appel.v1',cl+'|'+D,{cls:cl,day:D,abs:[N[2]]});
          put('eps.disp.v1','dtest',{classe:cl,nom:N[3],du:'2026-11-15',au:'2026-11-25',motif:'test'});}""", [CL, names, D])
        await p.reload(); await p.wait_for_timeout(2000)
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300)
        await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(700)
        cid = await p.evaluate("(function(){var h=[].slice.call(document.querySelectorAll('th[data-evc]')).filter(function(t){return t.dataset.evc.indexOf('2026-11-20')>0})[0];return h?h.dataset.evc:''})()")
        ok("colonne de la leçon du 20/11 (Acrosport) avec double appui", cid, cid)
        cell = lambda i: "(function(){var b=document.querySelector('[data-ce=\"" + cid + "|'+EPSREF.nk(" + json.dumps(names[i]) + ")+'\"],[data-cd=\"" + cid + "|'+EPSREF.nk(" + json.dumps(names[i]) + ")+'\"]');return b?[b.textContent,b.dataset.ce?'ce':'cd',b.closest('td').className]:null})()"
        c2 = await p.evaluate(cell(2)); c3 = await p.evaluate(cell(3)); c4 = await p.evaluate(cell(4))
        ok("absent à l'appel : case hachurée « abs. »", c2 and c2[0] == "abs." and "cn-abs" in c2[2], c2)
        ok("dispensé à cette date : case hachurée « disp. »", c3 and c3[0] == "disp." and "cn-abs" in c3[2], c3)
        ok("case vide d'une note reliée : on peut y inscrire quelque chose", c4 and c4[1] == "ce", c4)
        sel = "[data-ce=\"" + cid + "|" + await p.evaluate("EPSREF.nk(" + json.dumps(names[4]) + ")") + "\"]"
        await p.click(sel); await p.wait_for_timeout(500)
        ok("appui : petite fenêtre (absent, dispensé, non noté, note)", await p.locator("#ov [data-cxv]").count() == 3 and await p.locator("#cxn").count() == 1)
        await p.screenshot(path="/tmp/t/carnet-case.png")
        await p.click("#ov [data-cxv=abs]"); await p.wait_for_timeout(600); c4 = await p.evaluate(cell(4))
        ok("« Absent(e) » inscrit : case « abs. » hachurée", c4 and c4[0] == "abs." and "cn-abs" in c4[2], c4)
        await p.click(sel); await p.wait_for_timeout(500); await p.fill("#cxn", "12"); await p.click("#cxok"); await p.wait_for_timeout(200)
        ok("note au-dessus du barème refusée", "entre 0 et" in await p.inner_text("#cxm"))
        await p.fill("#cxn", "7,5"); await p.click("#cxok"); await p.wait_for_timeout(600); c4 = await p.evaluate(cell(4))
        ok("note 7,5 inscrite (virgule acceptée)", c4 and c4[0].startswith("7,5"), c4)
        await p.click(sel); await p.wait_for_timeout(500); await p.click("#cxdel"); await p.wait_for_timeout(300)
        ok("🗑 effacer : confirmation demandée", await p.locator("#eps-conf").count() == 1)
        await p.click("#eps-conf [data-y]"); await p.wait_for_timeout(600); c4 = await p.evaluate(cell(4))
        ok("🗑 effacée : la case redevient vide", c4 and c4[0] == "·", c4)
        # en-tête collé : la 2e rangée se pose sous la 1re, la 3e sous la 2e
        tops = await p.evaluate("(function(){var T=document.querySelector('table.cn'),R=T.querySelectorAll('thead tr');return [R[0].getBoundingClientRect().height,parseFloat(R[1].querySelector('th').style.top),R[0].getBoundingClientRect().height+R[1].getBoundingClientRect().height,parseFloat(R[2].querySelector('th').style.top)]})()")
        ok("en-tête collé sans chevauchement " + str(tops), abs(tops[0] - tops[1]) < 1 and abs(tops[2] - tops[3]) < 1, tops)
        await p.evaluate("document.querySelector('.cn-tw').scrollTop=400"); await p.wait_for_timeout(200)
        ov = await p.evaluate("(function(){var R=document.querySelectorAll('table.cn thead tr');var a=R[0].querySelector('th.cn-p').getBoundingClientRect(),b=R[1].querySelector('th.cn-g').getBoundingClientRect(),c=R[2].querySelector('th.cn-st').getBoundingClientRect();return [a.bottom<=b.top+1,b.bottom<=c.top+1]})()")
        ok("en défilant : période, activité, date restent empilées", ov[0] and ov[1], ov)
        await p.screenshot(path="/tmp/t/carnet-defile.png")
        await p.evaluate("document.querySelector('.cn-tw').scrollTop=0")
        # alerte refermable (fabriquée si l'emploi du temps n'en donne pas)
        if await p.locator("#cnalx").count():
            await p.click("#cnalx"); await p.wait_for_timeout(200); await p.reload(); await p.wait_for_timeout(1800); await p.click("[data-t=cn]"); await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(500)
            ok("✕ alerte refermée, elle ne revient pas", await p.locator(".cn-al").count() == 0)
        else: print("(pas d'alerte de leçons sans évaluation pour la classe fictive : test de la croix sauté)")
        # double appui sur le titre de la colonne : va à l'évaluation dans l'activité
        # ✎ double appui sur une case notée : la note se modifie dans le carnet (11/12/2026)
        k0 = await p.evaluate("EPSREF.nk(" + json.dumps(names[0]) + ")"); cs = "[data-cd=\"" + cid + "|" + k0 + "\"],[data-ce=\"" + cid + "|" + k0 + "\"]"
        await p.locator(cs).first.click(); await p.locator(cs).first.click(); await p.wait_for_timeout(500)
        ok("double appui sur une note : fenêtre de modification dans le carnet", await p.locator("#ov [data-nev]").count() > 3, await p.locator("#ov").inner_text() if await p.locator("#ov").count() else "")
        await p.click("#ov [data-nev='4']"); await p.click("#neok"); await p.wait_for_timeout(500)
        t0 = await p.locator(cs).first.inner_text()
        ok("note modifiée dans le carnet (4)", t0.strip().startswith("4"), t0)
        # ⚖ double appui sur le titre : coefficient, points, degrés
        h = p.locator("th[data-evc=\"" + cid + "\"]")
        await h.click(); await h.click(); await p.wait_for_timeout(500)
        ok("double appui sur le titre : réglages de la colonne", await p.locator("#ov [data-ccg=coef]").count() == 1)
        await p.click("#ov [data-ccg=deg] [data-v='4']"); await p.click("#ov [data-ccg=coef] [data-v='2']"); await p.click("#ccok"); await p.wait_for_timeout(500)
        t1 = await p.locator(cs).first.inner_text(); sub = await h.inner_text()
        ok("colonne en 4 degrés, coefficient 2", t1.strip().startswith("D") and "×2" in sub, [t1, sub])
        await h.click(); await h.click(); await p.wait_for_timeout(500); await p.click("#cc0"); await p.wait_for_timeout(400)
        await h.click(); await h.click(); await p.wait_for_timeout(500); await p.click("#ov [data-goapp]"); await p.wait_for_timeout(1200)
        ok("double appui sur l'évaluation : Acrosport ouvert (hors console)", "/acrosport/" in p.url, p.url)
        # dans la console : le carnet envoie vers l'activité DANS la console, sur Leçons du jour, date dépliée
        await p.goto(B + "console/#app:referentiel"); await p.wait_for_timeout(3500)
        f = p.frame_locator("#pgk iframe[data-app=referentiel]")
        await f.locator("[data-t=cn]").click(); await p.wait_for_timeout(300); await f.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(800)
        cid2 = await p.evaluate("(function(){var d=document.querySelector('#pgk iframe[data-app=referentiel]').contentDocument,h=[].slice.call(d.querySelectorAll('th[data-evc]')).filter(function(t){return t.dataset.evc.indexOf('2026-11-20')>0})[0];return h?h.dataset.evc:''})()")
        ok("colonne Acrosport dans le carnet de la console", cid2, cid2)
        h = f.locator("th[data-evc=\"" + cid2 + "\"]"); await h.click(); await h.click(); await p.wait_for_timeout(600); await f.locator("#ov [data-goapp]").click(); await p.wait_for_timeout(6000)
        src = await p.evaluate("document.querySelector('#pgk iframe[data-app=acrosport]').getAttribute('src')")
        ok("console : Acrosport ouvert dans la console (" + src + ")", src.startswith("../acrosport/?console=1&ouvrir=eval") and p.url.endswith("#app:acrosport"), [src, p.url])
        fr = p.frames[-1]
        for fx in p.frames:
            if "/acrosport/" in fx.url: fr = fx
        t = await fr.evaluate("document.body.innerText")
        ok("Acrosport : 📋 Évaluer → 📅 Leçons du jour de la classe fictive", "Leçons du jour" in t and CL in t, t[:300])
        ok("la leçon du 20/11 est dépliée", await fr.evaluate("(function(){var b=document.querySelector('[data-ejf]');var d=document.querySelector('[data-ejd=\"2026-11-20\"]');if(!d)return false;var f=d.parentNode.querySelector('[data-ejf]');return f&&f.getAttribute('aria-expanded')==='true'})()"))
        await p.screenshot(path="/tmp/t/console-acro-jour.png")
        # 🗑 supprimer une évaluation créée par erreur (Acrosport, évaluation finale, évaluations multiples d'EPSE.store)
        U = B + "acrosport/?console=1&ouvrir=eval&ev=fin&cls=" + CL
        await p.goto(U); await p.wait_for_timeout(6500)
        SEL = "(function(){var s=document.querySelector('[data-ses]');return s?[s.options.length,s.options[0].text]:null})()"
        s0 = await p.evaluate(SEL)
        ok("lien direct : Acrosport → Évaluation finale de la classe fictive", s0 is not None and await p.evaluate("(function(){var s=document.querySelector('select[data-cls]');return s?s.value:''})()") == CL, s0)
        if s0:
            await p.evaluate("(function(){var s=document.querySelector('[data-sesnew]'),b=document.querySelector('.epse-oxb');if(s&&b&&s.offsetParent===null)b.click()})()"); await p.click("[data-sesnew]"); await p.wait_for_timeout(300); await p.fill("#epse-sesd [data-n]", "Erreur"); await p.click("#epse-sesd [data-ok]"); await p.wait_for_timeout(600)
            s1 = await p.evaluate(SEL)
            ok("évaluation « Erreur » créée " + str(s1), s1 and "Erreur" in s1[1], [s0, s1])
            await p.click("[data-sesdel]"); await p.wait_for_timeout(300)
            ok("🗑 évaluation : confirmation demandée, « Annuler » ne supprime rien", await p.locator("#eps-conf").count() == 1)
            await p.click("#eps-conf [data-n]"); await p.wait_for_timeout(400)
            ok("annulé : l'évaluation est toujours là", "Erreur" in (await p.evaluate(SEL))[1])
            await p.click("[data-sesdel]"); await p.wait_for_timeout(300); await p.click("#eps-conf [data-y]"); await p.wait_for_timeout(800)
            s2 = await p.evaluate(SEL)
            ok("🗑 supprimée : la précédente redevient celle en cours " + str(s2), s2 and "Erreur" not in s2[1] and s2[0] <= s1[0], s2)
            await p.screenshot(path="/tmp/t/acro-eval.png")
        # 📱 console sur téléphone
        m = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True); await m.add_init_script(INIT)
        q = await m.new_page(); q.on("pageerror", lambda x: errs.append(str(x)[:240]))
        await q.goto(B + "console/#accueil"); await q.wait_for_timeout(3500)
        g = await q.evaluate("(function(){var t=document.querySelector('.top').getBoundingClientRect(),L=[].slice.call(document.querySelectorAll('.top button,.top a')).filter(function(x){return x.offsetParent}).map(function(x){return x.getBoundingClientRect().bottom});return [t.bottom,Math.max.apply(0,L),document.documentElement.scrollWidth]})()")
        ok("téléphone : barre du haut sans débordement " + str(g), g[1] <= g[0] + 1 and g[2] <= 390, g)
        ok("téléphone : menu caché au départ", not await q.evaluate("document.querySelector('nav').offsetParent!==null&&getComputedStyle(document.querySelector('nav')).display!=='none'"))
        await q.click("#navT"); await q.wait_for_timeout(400); await q.screenshot(path="/tmp/t/tel-menu.png")
        w = await q.evaluate("(function(){var n=document.querySelector('nav').getBoundingClientRect();return [n.width,getComputedStyle(document.querySelector('nav .lb')).display]})()")
        ok("téléphone : ☰ ouvre le menu en tiroir, intitulés visibles " + str(w), 250 <= w[0] <= 340 and w[1] != "none", w)
        await q.locator("nav [data-go='app:referentiel']").click(); await q.wait_for_timeout(2500)
        ok("téléphone : un choix ouvre l'outil et referme le menu", q.url.endswith("#app:referentiel") and not await q.evaluate("document.getElementById('app').classList.contains('nav-open')"), q.url)
        await q.screenshot(path="/tmp/t/tel-suivi.png")
        await m.close()
        # 📱 téléphone seulement : une tablette en portrait garde le menu de gauche habituel
        for W in (768, 1180):
            m = await b.new_context(service_workers="block", viewport={"width": W, "height": 1024}, has_touch=True); await m.add_init_script(INIT)
            q = await m.new_page(); await q.goto(B + "console/#accueil"); await q.wait_for_timeout(3000)
            v = await q.evaluate("(function(){var n=document.querySelector('nav'),r=n.getBoundingClientRect();return [getComputedStyle(n).display,getComputedStyle(n).position,Math.round(r.width),Math.round(r.left)]})()")
            ok("largeur %d : menu de gauche habituel %s" % (W, v), v[0] != "none" and v[1] != "fixed" and v[2] >= 60 and v[3] == 0, v)
            await q.screenshot(path="/tmp/t/tab-%d.png" % W); await m.close()
        ok("aucune erreur JavaScript", not errs, errs)
        await b.close()
    srv.terminate(); print("%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
