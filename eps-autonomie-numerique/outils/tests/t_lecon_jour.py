# 📅 Leçons du jour préparées (04/12/2026, demande de l'enseignant : « comme en Escalade, créer et programmer une leçon du jour avec ou sans fiche ;
#   piocher dans ma séquence ; lancer sans fiche avec un objectif et des situations ; lancer simplement des matchs ») :
#   - 📅 Leçon du jour : « Leçons préparées », ＋ Préparer une leçon (jour, fiche / objectif + situations / matchs), ▶ Lancer, ✎, 🗑 ;
#   - ▶ Lancer la leçon (Suivi) = la même fenêtre ; leçon sans fiche → élèves (liveLec) ; matchs → Remise en action ;
#   - Volley : la tablette du coach montre la leçon lancée.
# python3 t_lecon_jour.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8873", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8873/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        for app in ["volley", "badminton", "danse"]:
            p = await c.new_page(); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await p.goto(B + app + "/"); await p.wait_for_timeout(4500)
            await p.evaluate("(function(){try{if(window.epsSelectClass)epsSelectClass('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(600)
            await p.evaluate("EPSLC.open('live','" + CL + "')"); await p.wait_for_timeout(900)
            t = await p.evaluate("(document.querySelector('[data-jbox]')||{}).innerText||''")
            ok(app + " : 📅 Leçon du jour → « Leçons préparées » + « Préparer une leçon »", "Leçons préparées" in t and "Préparer une leçon" in t, t[:120])
            await p.click("[data-jnew]"); await p.wait_for_timeout(400)
            t = await p.evaluate("document.getElementById('lc-jed').innerText")
            ok(app + " : fenêtre Préparer (jour, avec une fiche, sans fiche)", "Aujourd'hui" in t and "Avec une fiche" in t and "Sans fiche" in t, t[:200])
            ok(app + " : bouton « Matchs » seulement pour les sports d'opposition", ("Matchs" in t) == (app != "danse"))
            await p.click("#lc-jed [data-jm='libre']"); await p.fill("#lc-jed [data-jt]", "Réception"); await p.fill("#lc-jed [data-jo]", "Renvoyer en 3 touches")
            await p.click("#lc-jed [data-jsn]"); await p.fill("#lc-jed [data-jst='0']", "Passe à dix"); await p.fill("#lc-jed [data-jsr='0']", "10 passes")
            if app != "danse":
                await p.click("#lc-jed [data-jmf]"); await p.click("#lc-jed [data-jmd='7']"); await p.click("#lc-jed [data-jtc='Gagner ou perdre avec la manière']")
            await p.click("#lc-jed [data-jsave]"); await p.wait_for_timeout(500)
            n = await p.evaluate("EPSLC.jour.lecons('" + CL + "')")
            ok(app + " : leçon enregistrée pour aujourd'hui", len(n) == 1 and n[0]["mode"] == "libre", n)
            t = await p.evaluate("(document.querySelector('[data-jbox]')||{}).innerText||''")
            ok(app + " : visible dans la liste", "Réception" in t, t[:160])
            await p.click("[data-jgo='0']"); await p.wait_for_timeout(700)
            L = await p.evaluate("EPSLC.liveLec('" + CL + "')")
            ok(app + " : lancée = objectif + situation", L and L["but"] == "Renvoyer en 3 touches" and L["sits"] and L["sits"][0]["t"] == "Passe à dix", L)
            if app != "danse": ok(app + " : matchs en remise en action", L and "7 min" in L["rem"] and "manière" in L["remCr"], L)
            ok(app + " : la leçon préparée passe dans « déjà lancées »", (await p.evaluate("EPSLC.jour.lecons('" + CL + "')")) == [])
            await p.evaluate("EPSLC.ctl.stop('" + CL + "')"); await p.wait_for_timeout(600)
            await p.evaluate("(function(){var r=document.getElementById('lc-recap');if(r)r.remove()})()")
            if app != "danse":
                await p.evaluate("EPSLC.jour.lancer('" + CL + "')"); await p.wait_for_timeout(400)
                t = await p.evaluate("document.getElementById('lc-launch').innerText")
                ok(app + " : ▶ Lancer la leçon = même fenêtre (sans fiche, avec / sans tablettes)", "Sans fiche" in t and "Sans tablettes" in t and "Avec les tablettes" in t)
                await p.click("#lc-launch [data-jm='matchs']"); await p.click("#lc-launch [data-jmd='10']"); await p.click("#lc-launch [data-go]"); await p.wait_for_timeout(700)
                L = await p.evaluate("EPSLC.liveLec('" + CL + "')")
                ok(app + " : « Matchs » lancés seuls", L and L["mode"] == "matchs" and "10 min" in L["rem"] and L["part"] == "rem", L)
                if app == "volley":
                    # tablette du coach (mode élève) dans une autre page du même appareil
                    q = await c.new_page(); q.on("pageerror", lambda x: errs.append("coach " + str(x)[:200]))
                    await q.add_init_script("localStorage.setItem('eps.teach.until','0')")
                    await q.goto(B + "volley/?vue=eleve&reel=1"); await q.wait_for_timeout(4000)
                    h = await q.evaluate("(function(){try{var c=S.classes.find(function(x){return x.nom==='" + CL + "'});if(!c)return 'pas de classe';if(!c.equipes.length){c.equipes.push({id:'t1',nom:'Équipe A',el:c.eleves.slice(0,3).map(function(e){return e.id})});}CO.cid=c.id;CO.tid=c.equipes[0].id;return coLecon(c,c.equipes[0],jour(c.equipes[0]))}catch(e){return 'ERR '+e.message}})()")
                    ok("volley : tablette du coach → leçon lancée (matchs)", "Aller aux matchs" in h and "10 min" in h, h[:200])
                    await q.close()
                await p.evaluate("EPSLC.ctl.stop('" + CL + "')"); await p.wait_for_timeout(400)
            await p.close()
        await b.close()
    srv.terminate()
    for t, c_, d in out: print(("OK  " if c_ else "ÉCHEC ") + t + ("" if c_ else "  · " + str(d)[:300]))
    print("Erreurs de page :", errs or "aucune"); print(sum(1 for x in out if x[1]), "/", len(out))
    sys.exit(0 if all(x[1] for x in out) and not errs else 1)
asyncio.run(main())
