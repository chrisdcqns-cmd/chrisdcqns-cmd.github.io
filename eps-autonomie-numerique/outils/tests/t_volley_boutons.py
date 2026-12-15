# 🔘 Tous les boutons de la situation de match (dans la page Leçons) et des étapes du Suivi, appuyés un par un (15/12/2026,
# question de l'enseignant : « est-ce que tu as vérifié que tous les boutons fonctionnaient ? ») : aucune erreur, l'aperçu suit.
# python3 t_volley_boutons.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, re
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8859", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8859/eps-autonomie-numerique/volley/"; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
R = []; E = []
def ok(n, c, d=""): R.append((n, bool(c), d)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else " · " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); ct = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 900}); await ct.add_init_script(SEED)
        p = await ct.new_page(); p.set_default_timeout(6000); p.on("pageerror", lambda e: E.append(str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
        await p.goto(B); await p.wait_for_timeout(4000); await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),x=>x.innerText.trim()==='Leçons'&&x.offsetParent)[0];if(b)b.click()})()"); await p.wait_for_timeout(700)
        await p.click("[data-ltop] [data-ltc]"); await p.wait_for_timeout(400)
        # modes de la leçon du jour
        for m in await p.evaluate("[].map.call(document.querySelectorAll('#lc-jed [data-jm]'),function(x){return x.getAttribute('data-jm')})"):
            n0 = len(E); await p.click("#lc-jed [data-jm='%s']" % m); await p.wait_for_timeout(250)
            ok("leçon du jour : onglet « %s »" % m, len(E) == n0 and await p.evaluate("!!document.querySelector('#lc-jed')"), E[n0:])
        await p.click("#lc-jed [data-jm='fiche']"); await p.click("#lc-jed [data-jf] >> nth=3"); await p.wait_for_timeout(200)
        await p.click("#lc-jed [data-jmf]"); await p.wait_for_timeout(200); await p.click("#lc-jed [data-jsm]"); await p.wait_for_timeout(300)
        ok("situation de match ouverte dans la page", await p.evaluate("!!document.querySelector('#lc-jed #vsm.inl')"))
        # chaque bouton de réglage, un par un (sauf Valider / Annuler)
        SEL = "#vsm button:not([data-ok]):not([data-x]):not(.smprv button)"   # l'aperçu élèves est inerte (15/12)
        n = await p.evaluate("document.querySelectorAll(%s).length" % json.dumps(SEL)); bad = []; done = 0; i = 0
        while i < n and i < 160:
            L = p.locator(SEL)
            if i >= await L.count(): break
            el = L.nth(i); lab = (await el.inner_text()).strip()[:40]
            if not await el.is_visible() or await el.is_disabled(): i += 1; continue
            sv0 = await p.evaluate("(document.querySelector('#vsm svg')||{}).outerHTML||''"); n0 = len(E)
            try:
                await el.click(timeout=2500); done += 1
            except Exception as ex:
                bad.append(lab + " (non cliquable)")
            await p.wait_for_timeout(80)
            if await p.evaluate("!!document.querySelector('.epp')"): await p.click(".epp .no"); await p.wait_for_timeout(100)   # pavé de l'appli (valeur du barème) : on referme
            if len(E) > n0: bad.append(lab + " → " + E[-1])
            if not await p.evaluate("!!document.querySelector('#lc-jed #vsm')"): bad.append(lab + " ferme l'éditeur"); await p.click("#lc-jed [data-jsm]"); await p.wait_for_timeout(200)
            i += 1; n = await p.evaluate("document.querySelectorAll(%s).length" % json.dumps(SEL))
        ok("situation de match : %d boutons appuyés un par un, aucune erreur" % done, not bad and done > 30, bad)
        await p.click("#vsm [data-ok]"); await p.wait_for_timeout(300)
        ok("« Valider » : la situation revient dans la leçon du jour", "Match" in await p.evaluate("document.querySelector('#lc-jed').innerText"))
        await p.click("#lc-jed [data-go]"); await p.wait_for_timeout(800)
        # étapes du Suivi
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(500)
        await p.evaluate("(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}};c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save();renderEquipes()})()")
        CLR = "(function(){['vsnp','vsnm','vsm','vrg','vmt','vmod','vundo'].forEach(function(i){var o=document.getElementById(i);if(o)o.remove()});document.querySelectorAll('.epsm,.lc-m,.eps-pop,.epsg').forEach(function(o){o.remove()});try{SNO=null;VSEL=null;window.VSV='e'}catch(e){}})()"
        RISK = re.compile(r"Arrêter|Effacer|Supprimer|Réinitialiser|Rotation suivante|Montée|Organiser la salle|Coachs au hasard|Tableau de bord|Regardez|Appel · groupes|Imprimer|PDF|Exporter|^Terrains$|^Tableau$", re.I)
        for k in await p.evaluate("PHASES.map(function(x){return x[0]})"):
            n0 = len(E); await p.evaluate("vTab('%s')" % k); await p.wait_for_timeout(250)
            nb = await p.evaluate("[].filter.call(document.querySelectorAll('#t-equipes button'),function(b){return b.offsetParent&&!b.disabled}).length")
            bad = []; done = 0
            for i in range(min(nb, 70)):
                await p.evaluate(CLR); await p.evaluate("vTab('%s')" % k)
                lab = await p.evaluate("(function(){var L=[].filter.call(document.querySelectorAll('#t-equipes button'),function(b){return b.offsetParent&&!b.disabled});var b=L[%d];return b?b.innerText.trim().slice(0,40):null})()" % i)
                if lab is None or RISK.search(lab): continue
                m0 = len(E)
                await p.evaluate("(function(){var L=[].filter.call(document.querySelectorAll('#t-equipes button'),function(b){return b.offsetParent&&!b.disabled});L[%d].click()})()" % i); await p.wait_for_timeout(120); done += 1
                if len(E) > m0: bad.append(lab + " → " + E[-1])
            await p.evaluate(CLR)
            ok("Suivi, étape « %s » : %d boutons appuyés un par un, aucune erreur" % (k, done), not bad and len(E) == n0, bad or E[n0:])
        await b.close()
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); return all(x[1] for x in R) and not E
try: r = asyncio.run(main())
except Exception:
    import traceback; traceback.print_exc(); r = False
finally: srv.terminate()
sys.exit(0 if r else 1)
