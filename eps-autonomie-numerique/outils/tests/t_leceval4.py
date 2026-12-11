# 📊 Évaluation de leçon (11/12/2026) : 4 critères (Participation, Sérieux, Thème du jour, Moteur), 5 degrés à note fixe 1 à 5 → total /20 rapporté
#   sur le barème « leceval_sur » ; anciens relevés (3 critères, 0 à 3) toujours lus ; carnet (une note par critère : colonne Moteur) ; réglage 3 critères.
# python3 t_leceval4.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8896", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8896/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "danse/"); await p.wait_for_timeout(4000)
        await p.evaluate("(function(){try{epsSelectClass('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(500)
        await p.evaluate("EPSLC.open('eval')"); await p.wait_for_timeout(900)
        th = await p.evaluate("[].map.call(document.querySelectorAll('.lc-evc tr:first-child th'),function(t){return t.textContent.replace('↕','').trim()})")
        ok("4 critères : Participation, Sérieux, Thème du jour, Moteur", th[1:5] == ["Participation", "Sérieux", "Thème du jour", "Moteur"], th)
        k = await p.evaluate("(function(){var b=document.querySelector('[data-d][data-q=p]');return b.dataset.k})()")
        nb = await p.evaluate("(k)=>document.querySelectorAll('[data-k=\"'+k+'\"][data-q=m][data-d]').length", k)
        ok("5 degrés par critère (notes fixes 1 à 5)", nb == 5, nb)
        ok("pas de − / + en note fixe", await p.evaluate("(k)=>getComputedStyle(document.querySelector('[data-adj=\"'+k+'|p\"]')).display==='none'", k))
        for q, d in [("p", 0), ("s", 1), ("t", 2), ("m", 3)]:
            await p.click("[data-k=\"" + k + "\"][data-q=" + q + "][data-d=\"" + str(d) + "\"]"); await p.wait_for_timeout(120)
        rec = await p.evaluate("(()=>{var V=JSON.parse(localStorage.getItem('eps.leceval.danse.v1'));var r=Object.values(V.items)[0];return r.el})()")
        x = list(rec.values())[0]
        ok("valeurs rangées sur 0-3 : 3×note/5", abs(x["p"] - 0.6) < 1e-6 and abs(x["s"] - 1.2) < 1e-6 and abs(x["t"] - 1.8) < 1e-6 and abs(x["m"] - 2.4) < 1e-6, x)
        moy = await p.evaluate("(k)=>document.querySelector('[data-moy=\"'+k+'\"]').textContent", k)
        ok("1+2+3+4 = 10/20 → 5 sur 10 (barème de l'appli)", moy.strip() == "5", moy)
        await p.screenshot(path="/tmp/le4.png")
        await p.evaluate("EPSP.set('leceval_sur',5)"); await p.evaluate("EPSLC.open('eval')"); await p.wait_for_timeout(500)
        moy = await p.evaluate("(k)=>document.querySelector('[data-moy=\"'+k+'\"]').textContent", k)
        ok("barème 5 : 2,5 sur 5", moy.strip() == "2,5", moy)
        # ancien relevé (3 critères 0-3) toujours lu
        await p.evaluate("""(cl)=>{var K='eps.leceval.danse.v1',V=JSON.parse(localStorage.getItem(K));V.items['old']={id:'old',cls:cl,day:'2026-11-03',el:{'lina martin':{p:3,s:3,t:3}},u:1};localStorage.setItem(K,JSON.stringify(V))}""", CL)
        T = await p.evaluate("EPSD.leTrend('Lina MARTIN','" + CL + "').le")
        ok("appréciation : Moteur compris, ancien relevé lu, sens « objectif de la leçon »", "Moteur" in T and "objectif de la leçon" in T, T)
        # 3 critères
        await p.evaluate("EPSP.set('leceval_n',3)"); await p.evaluate("EPSLC.open('eval')"); await p.wait_for_timeout(500)
        th = await p.evaluate("[].map.call(document.querySelectorAll('.lc-evc tr:first-child th'),function(t){return t.textContent.replace('↕','').trim()})")
        ok("réglage 3 critères : Moteur retiré", "Moteur" not in th and "Thème du jour" in th, th)
        await p.evaluate("EPSP.set('leceval_n',4)")
        # carnet
        q = await c.new_page(); q.on("pageerror", lambda x: errs.append("carnet " + str(x)[:200]))
        await q.goto(B + "referentiel/"); await q.wait_for_timeout(2500)
        await q.evaluate("(()=>{var c=EPSREF.one('cn|cfg')||{};c.id='cn|cfg';c.k='cncfg';c.lec='crit';EPSREF.put(c)})()")
        cols = await q.evaluate("EPSCN.cols('" + CL + "').filter(function(c){return c.src==='lec'}).map(function(c){return c.nom+'|'+c.q})")
        ok("carnet (une note par critère) : colonne Moteur", any(x.startswith("Moteur|m") for x in cols), cols)
        await b.close()
    srv.terminate()
    ok("aucune erreur JavaScript", not errs, errs)
    print(sum(out), "/", len(out))
asyncio.run(main())
