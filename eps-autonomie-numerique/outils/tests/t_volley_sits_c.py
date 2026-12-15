# Fiches C4, C13, C14 du Guide du volley-ball (14/12/2026) : reprises d'office dans « Mes situations » (2e trame auto),
# schémas, résultat cible (cases « x sur N » ou paliers + indicateur coloré), et 🤖 Prompt ChatGPT de l'éditeur de situation.
# python3 t_volley_sits_c.py <racine du dépôt>   (SHOT=/chemin/prefixe pour garder une capture de la fenêtre)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8851", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8851/eps-autonomie-numerique/volley/"; CL = "1GT"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
IDS = {"8": "C4 · Le 2 contre 1", "9": "C13 · Le jeu du 1, 2, 3", "10": "C14 · Les bruits de couloir"}

async def main():
    R = []; E = []
    def ok(n, c, d=""): R.append((n, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 900}, accept_downloads=True, permissions=["clipboard-read", "clipboard-write"])
        await ct.add_init_script(SEED)
        p = await ct.new_page(); p.on("pageerror", lambda e: E.append(str(e)[:200]))
        await p.goto(B); await p.wait_for_timeout(4500)
        await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()" % CL)
        await p.evaluate("EPSLC.open('lec')"); await p.wait_for_timeout(800)
        D = json.loads(await p.evaluate("""(function(){var L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')||'{}').items||{},I=JSON.parse(localStorage.getItem('eps.lcimg.volley.v1')||'{}').items||{},o={},n=0;
          Object.keys(L).forEach(function(k){if(/^tr-vol-sits-scan-/.test(k))n++;if(!/^tr-vol-sits-guide-c-/.test(k))return;var l=L[k],s=(l.sits||[])[0]||{},im=I[s.img];
            o[k]={titre:l.titre,seq:l.seq,statut:l.statut,trame:l.trame,mat:l.mat||'',t:s.t,crQ:s.crQ||'',ind:s.ind||'',secu:s.secu||'',org:s.org||'',info:s.info||'',img:im&&String(im.d).slice(0,25)}});
          return JSON.stringify({o:o,n:n})})()"""))
        o = D["o"]
        ok("3 fiches créées d'office dans « Mes situations »", len(o) == 3 and all(x["seq"] == "Mes situations" for x in o.values()), list(o))
        ok("1re trame toujours là (7 fiches)", D["n"] == 7, D["n"])
        for n, t in IDS.items():
            x = o.get("tr-vol-sits-guide-c-" + n, {})
            ok("nom du guide : " + t, x.get("titre") == t and x.get("t") == t, x.get("titre"))
            ok("schéma SVG rangé (" + t[:3] + ")", x.get("img") == "data:image/svg+xml;base64", x.get("img"))
            ok("brouillon de la trame (" + t[:3] + ")", x.get("statut") == "brouillon" and x.get("trame") == "vol-sits-guide-c", x)
            ok("source et classement gardés (" + t[:3] + ")", "Classement du guide" in x.get("info", "") and "Source" in x.get("info", ""), x.get("info", "")[:80])
        c4, c13, c14 = (o.get("tr-vol-sits-guide-c-" + n, {}) for n in ("8", "9", "10"))
        ok("C4 : critère 30 à 40 points + paliers", "entre 30 et 40 points" in c4.get("crQ", "") and "Presque = 20" in c4.get("crQ", ""), c4.get("crQ"))
        ok("C4 : indicateur coloré", c4.get("ind") == "Points marqués en 10 attaques ; 20 ; 30 ; points", c4.get("ind"))
        ok("C14 : 11 points + indicateur", "11 points" in c14.get("crQ", "") and c14.get("ind", "").endswith("; 9 ; 11 ; points"), c14.get("crQ"))
        ok("sécurité reprise (C4, C14)", "antidérapantes" in c4.get("secu", "") and "antidérapantes" in c14.get("secu", ""))
        # résultat cible à cocher : 3 cases pour C13, aucune case pour les critères en points
        e13 = await p.evaluate("(c)=>{const d=document.createElement('div');d.innerHTML=EPSLC.ess.html('k',c);return d.querySelectorAll('[data-ej]').length+':'+(d.firstChild?d.firstChild.dataset.x:'')}", c13.get("crQ", ""))
        e4 = await p.evaluate("(c)=>EPSLC.ess.html('k',c)", c4.get("crQ", ""))
        ok("C13 : « Mes essais » = 3 cases, objectif 3", e13 == "3:3", e13)
        ok("C4 : pas de cases (paliers Pas encore / Presque / Réussi)", e4 == "", e4[:60])
        # situations envoyables depuis le Suivi (banque)
        sa = await p.evaluate("JSON.stringify(EPSLC.sitsAll().filter(s=>/^C1?[34] ·/.test(s.t)).map(s=>s.t+'|'+(s.img?1:0)))")
        ok("dans la banque des situations à envoyer, avec schéma", all(t in sa for t in IDS.values()) and sa.count("|1") == 3, sa)
        # 🤖 Prompt ChatGPT dans l'éditeur de la situation
        await p.evaluate("EPSLC.open('edit','tr-vol-sits-guide-c-8')"); await p.wait_for_timeout(900)
        nb = await p.locator("[data-gpt='s0']").count()
        ok("bouton 🤖 Prompt ChatGPT sous le schéma", nb == 1, nb)
        if nb:
            await p.locator("[data-gpt='s0']").first.click(); await p.wait_for_timeout(400)
            g = await p.evaluate("""(function(){var o=document.getElementById('lc-gpt');if(!o)return '{}';var t=o.querySelector('[data-gt]').innerText,r=o.firstChild.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+20);
              return JSON.stringify({t:t,top:!!(e&&o.contains(e)),dl:!!o.querySelector('[data-gd]')})})()""")
            g = json.loads(g)
            ok("fenêtre du prompt au-dessus de tout", g.get("top"), g)
            t = g.get("t", "")
            ok("prompt : titre, déroulement, organisation, terrain", all(k in t for k in ["« C4 · Le 2 contre 1 »", "Déroulement :", "Dispositif (organisation, rôles) :", "Terrain et matériel : 1 terrain de 12 × 4,50 m"]), t[:200])
            ok("prompt : style commun + image jointe redessinée", "#23599A" in t and "redessine tout" in t and "3:2" in t, t[-200:])
            await p.locator("#lc-gpt [data-gc]").click(); await p.wait_for_timeout(300)
            cp = await p.evaluate("navigator.clipboard.readText()")
            ok("📋 prompt copié", cp == t and "Prompt copié" in await p.locator("#lc-gpt [data-gm]").inner_text(), cp[:60])
            if os.environ.get("SHOT"):
                await p.screenshot(path=os.environ["SHOT"] + "_gpt.png")
            async with p.expect_download() as dli:
                await p.locator("#lc-gpt [data-gd]").click()
            dl = await dli.value; pth = await dl.path(); sz = os.path.getsize(pth)
            hd = open(pth, "rb").read(8)
            ok("⬇ schéma actuel en PNG", dl.suggested_filename.endswith(" - schema.png") and hd.startswith(b"\x89PNG") and sz > 20000, dl.suggested_filename + " " + str(sz))
            if os.environ.get("SHOT"):
                import shutil; shutil.copy(pth, os.environ["SHOT"] + "_schema.png")
            await p.locator("#lc-gpt [data-gx]").click(); await p.wait_for_timeout(200)
            ok("✕ Fermer", await p.locator("#lc-gpt").count() == 0)
        # une situation sans schéma garde le bouton (prompt sans schéma joint)
        await p.evaluate("""(function(){var L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1'));var l=L.items['tr-vol-sits-guide-c-8'];l.sits.push({t:'Essai sans schéma',cons:'Passe à 2.'});l.u=Date.now();localStorage.setItem('eps.lecons.volley.v1',JSON.stringify(L));EPSLC.open('edit','tr-vol-sits-guide-c-8')})()""")
        await p.wait_for_timeout(700)
        if await p.locator("[data-gpt='s1']").count():
            await p.locator("[data-gpt='s1']").first.click(); await p.wait_for_timeout(300)
            ok("sans schéma : prompt sans « ⬇ Schéma actuel »", await p.locator("#lc-gpt [data-gd]").count() == 0 and "Essai sans schéma" in await p.locator("#lc-gpt [data-gt]").inner_text())
        else:
            ok("sans schéma : bouton présent", False)
        # 15/12/2026 : objectif du guide (objM + thème) et 4 nouvelles fiches
        Q = json.loads(await p.evaluate("""(function(){var L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items,o={};Object.keys(L).forEach(function(k){if(/^tr-vol-sits-guide-[cd]-/.test(k))o[k]=[L[k].titre,L[k].objM||'',(L[k].sits[0]||{}).th||'']});return JSON.stringify(o)})()"""))
        ok("7 fiches du guide (C4, C13, C14 + C1, C18, C19, C23)", len(Q) == 7, sorted(v[0] for v in Q.values()))
        ok("objectif « Tactique n · … » en objectif et en thème partout", all(v[1].startswith("Tactique ") and "(étape" in v[1] and v[2].startswith("Tactique ") for v in Q.values()), Q)
        ok("C1 : Tactique 1 · Conserver le ballon", Q.get("tr-vol-sits-guide-d-11", ["", ""])[1] == "Tactique 1 · Conserver le ballon (étape 1)", Q.get("tr-vol-sits-guide-d-11"))
        # tablette où C4 existait déjà sans objectif : complété, rien d'autre touché
        p2 = await ct.new_page(); p2.on("pageerror", lambda e: E.append(str(e)[:200]))
        await p2.add_init_script("""try{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');var L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1'));var l=L.items['tr-vol-sits-guide-c-8'];delete l.objM;delete l.sits[0].th;l.sits[0].cons='MODIF PROF';l.u=5;localStorage.setItem('eps.lecons.volley.v1',JSON.stringify(L))}}catch(e){}""")
        await p.close(); await p2.goto(B); await p2.wait_for_timeout(4500); await p2.evaluate("EPSLC.open('lec')"); await p2.wait_for_timeout(600)
        f = json.loads(await p2.evaluate("(function(){var l=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items['tr-vol-sits-guide-c-8'];return JSON.stringify([l.objM||'',l.sits[0].th||'',l.sits[0].cons,l.u>1e12])})()"))
        ok("fiche déjà reprise : objectif complété, consigne du prof gardée", f[0].startswith("Tactique 2") and f[1].startswith("Tactique 2") and f[2] == "MODIF PROF" and f[3], f)
        ok("aucune erreur de page", not E, E)
        await b.close()
    srv.terminate()
    for n, c, d in R:
        print(("✅" if c else "❌"), n, "" if c else ("→ " + str(d)[:300]))
    print("%d/%d" % (sum(1 for x in R if x[1]), len(R)))
    sys.exit(0 if all(x[1] for x in R) else 1)

asyncio.run(main())
