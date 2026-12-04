# Situations (29/11/2026, comparaison avec BRK-EPS) : thème, organisation et rôles, sécurité par situation, propositions de sécurité,
# impression d'une seule situation, filtres de la banque (thème, recherche), fiche « Coups annoncés ». python3 t_situations.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8844", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8844/eps-autonomie-numerique/"
LEC = """()=>{EPSLC._test.put(EPSLC._test.KL,{id:'tsit',app:'badminton',seq:'Essai',num:'1',titre:'Leçon essai',statut:'ok',cls:[],prog:[],
 sits:[{t:'Dégager au fond',cons:'Par deux, renvoyer au fond.',crQ:'8 sur 10',th:'Rompre l\\'échange',org:'Par 3 : 2 joueurs, 1 observateur',secu:'Personne derrière le frappeur'},
       {t:'Amorti',cons:'Jouer court.',crQ:'5 sur 10'},{t:'Smash',cons:'Smasher.',th:'Rompre l\\'échange'}]});}"""
async def main():
    out = []; errs = []
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "badminton/"); await p.wait_for_timeout(5000)
        await p.evaluate(LEC); await p.wait_for_timeout(300)
        await p.evaluate("EPSLC.open('edit','tsit')"); await p.wait_for_timeout(1200)
        ok("1 éditeur : champ Thème avec la liste des thèmes", await p.locator('[data-s="0"][data-f="th"]').input_value() == "Rompre l'échange" and await p.locator("#lc-ths option").count() >= 1)
        ok("1b organisation et sécurité ouverts quand remplis", await p.evaluate("document.querySelectorAll('details.lc-sx')[0].open && !document.querySelectorAll('details.lc-sx')[1].open"))
        n = await p.locator('[data-secu^="1|"]').count(); ok("1c lignes de sécurité proposées (Badminton)", n >= 3, n)
        await p.evaluate("document.querySelectorAll('details.lc-sx')[1].open=true"); await p.locator('[data-secu="1|0"]').click(); await p.wait_for_timeout(300)
        v = await p.evaluate("(EPSLC._test.all(EPSLC._test.KL).filter(l=>l.id==='tsit')[0].sits[1]||{}).secu||''"); ok("1d un appui pose la ligne de sécurité (enregistrée)", "frappe" in v, v)
        await p.locator('[data-sitprt="0"]').click(); await p.wait_for_timeout(800)
        h = await p.evaluate("(document.querySelector('.lc-modal iframe')||{}).srcdoc||''")
        ok("2 🖨 une seule situation : la situation 1 seule, organisation et sécurité", "Dégager au fond" in h and "Amorti" not in h and "Personne derrière" in h and "Par 3" in h and "Objectif moteur" not in h)
        await p.evaluate("document.querySelectorAll('.lc-modal').forEach(m=>m.remove())")
        await p.locator("[data-sitbq]").click(); await p.wait_for_timeout(1200)
        tot = await p.locator("[data-bqi]").count()
        await p.fill("[data-bqq]", "zzzz"); await p.wait_for_timeout(200); vis = await p.evaluate("[...document.querySelectorAll('[data-bqi]')].filter(x=>x.style.display!=='none').length")
        ok("3 banque de situations : recherche qui filtre", tot > 2 and vis == 0, (tot, vis))
        await p.fill("[data-bqq]", ""); await p.locator('[data-bqs="m"]').click(); await p.wait_for_timeout(200)
        vm = await p.evaluate("[...document.querySelectorAll('[data-bqi]')].filter(x=>x.style.display!=='none').length"); ok("3b filtre « Ma banque » (vide)", vm == 0, vm)
        await p.evaluate("document.querySelectorAll('.lc-modal').forEach(m=>m.remove())")
        await p.evaluate("EPSLC.banque()"); await p.wait_for_timeout(1000)
        nb = await p.locator("[data-thf]").count(); ok("4 🏦 banque : thèmes + « Sans thème »", nb == 2, nb)
        await p.locator('[data-thf]').first.click(); await p.wait_for_timeout(400)
        t = await p.evaluate("[...document.querySelectorAll('.lc-modal h3')].map(x=>x.textContent).join('|')"); ok("4b filtre par thème : 2 situations", "Situations (2)" in t, t)
        await p.evaluate("document.querySelectorAll('.lc-modal').forEach(m=>m.remove())")
        f = await p.evaluate("EPSBQ.OBSF.bad.map(x=>x.t).join('|')+'#'+EPSBQ.OBSF.vol.slice(-1)[0].t+'#'+EPSBQ.OBSF.bk.slice(-1)[0].t")
        ok("5 fiche « Coups annoncés » en Badminton, Volley, Basket", f.count("Coups annoncés") == 3, f[-120:])
        # vue élève de la leçon : sécurité en rouge, organisation
        await p.evaluate("EPSLC.open('edit','tsit')"); await p.wait_for_timeout(1000); await p.locator("[data-see]").first.click(); await p.wait_for_timeout(1200)
        await p.evaluate("document.querySelectorAll('.lc-st.pas').forEach(o=>o.classList.remove('pas'))")
        sec = await p.evaluate("[...document.querySelectorAll('.lc-secu')].map(x=>x.textContent).join('|')")
        ok("6 fiche élève : « ⚠ » sécurité en rouge", "Personne derrière" in sec, sec[:120])
        ok("7 aucune erreur de page", not errs, errs[:3])
        await b.close()
    for t, r, d in out: print(("OK " if r else "KO ") + t + ("" if r or d is None else "  → " + str(d)))
    return sum(1 for x in out if not x[1])
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
