# 📋 « Préparer » un cours (14/12/2026, demande de l'enseignant : « je voudrais simplement sélectionner la leçon du cours pour lequel j'ai cliqué,
# et me proposer aussi un cours de la semaine ») : liens de l'accueil avec classe + date + heure, choix de la leçon de CE cours dans l'appli,
# « Préparer un autre jour » = les cours de la classe (cette semaine, semaine prochaine).
# python3 t_prep_cours.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8863/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]; dow = min(d.weekday(), 4)
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
EDT = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball"], "inf": [["s", "Salle Jean-Juge"], ["s", "Camille Claudel"]],
       "R": [[dow, 22, 23, 0, "1GT", "", wk(0, 0)], [dow, 23, 23.9, 0, "2GT", "", wk(1, 1)], [(dow + 2) % 5, 10, 11, 0, "2GT", "", wk(1, 1)]], "vac": [], "fer": []}
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
LISTS = {"items": {"c1": {"id": "c1", "nom": "1GT", "el": NOMS, "u": 1}, "c2": {"id": "c2", "nom": "2GT", "el": NOMS, "u": 1}}, "pend": {}, "since": 0}
F = {("V%d" % i): {"id": "V%d" % i, "seq": "Volley-ball", "num": str(i), "titre": t, "statut": "ok", "val": 1, "sits": [], "cr": i, "u": 10 + i} for i, t in [(1, "Découverte"), (2, "Passe haute"), (3, "Réception"), (4, "Service")]}
J = {"j1": {"id": "j1", "cls": "2GT", "d": (d - datetime.timedelta(days=7)).isoformat(), "h": "", "mode": "fiche", "lec": "V1", "lu": 1, "u": 5}}
SEED = ("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT');"
        "localStorage.setItem('eps.lists.v1',JSON.stringify(%s));if(!sessionStorage.getItem('keep')){localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:%s,pend:{},since:0}));localStorage.setItem('eps.lecjour.volley.v1',JSON.stringify({items:%s,pend:{},since:0}));sessionStorage.setItem('keep','1')}}catch(e){}") % (json.dumps(EDT), json.dumps(LISTS), json.dumps(F), json.dumps(J))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(SEED)
        p = await c.new_page(); p.set_default_timeout(6000); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(3500)
        H = await p.evaluate("[].map.call(document.querySelectorAll('#eps-h2 a'),function(a){return a.getAttribute('href')}).filter(function(h){return /ouvrir=lec/.test(h||'')})")
        ok("accueil : « Préparer » d'un cours = classe + date + heure", any("&d=" in h and "&h=" in h and "cls=" in h for h in H), H)
        wl = await p.evaluate("[].map.call(document.querySelectorAll('#eps-h2 a.wl'),function(a){return a.getAttribute('href')})")
        ok("accueil : un cours de la semaine se touche pour préparer sa leçon", len(wl) > 0 and all("&d=" in h for h in wl), wl)
        dd = (d + datetime.timedelta(days=1)).isoformat()
        await p.goto(B + "volley/?ouvrir=lec&cls=2GT&d=" + dd + "&h=10:00&n=2"); await p.wait_for_timeout(5000)
        t = await p.evaluate("(document.getElementById('lc-cours')||{}).innerText||''")
        ok("l'appli ouvre directement le choix de la leçon de ce cours (classe, jour, heure)", "leçon du cours" in t.lower() and "2GT" in t and "10 h 00" in t, t[:200])
        ok("la suite de la séquence proposée en premier (leçon 2, la 1 est faite)", "⭐" in t and "Passe haute" in t.split("⭐")[1].split("la suite")[0], t[:400])
        ok("leçon déjà faite signalée", "déjà faite" in t, t)
        await p.locator("#lc-cours [data-cf='V2']").first.click(); await p.wait_for_timeout(500)
        st = await p.evaluate("(function(){var J=JSON.parse(localStorage.getItem('eps.lecjour.volley.v1')).items,L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items;return JSON.stringify({j:Object.values(J).filter(function(j){return !j.del&&j.d==='%s'}).map(function(j){return j.lec+'@'+j.h}),p:(L.V2.prog||[]).map(function(x){return x.c})})})()" % dd)
        ok("un appui : la leçon 2 est programmée pour ce cours", '"V2@10:00"' in st and '"2GT"' in st and await p.evaluate("!!document.getElementById('lc-cours')"), st)
        tb = await p.evaluate("(document.getElementById('lc-cours')||{}).innerText||''")
        ok("après le choix la fenêtre reste : ✎ Voir et modifier la fiche, 🏆 Matchs et jour, OK", "Voir et modifier la fiche" in tb and "Matchs et jour" in tb and "OK" in tb and "Prévue pour ce cours" in tb, tb[:300])
        await p.locator("#lc-cours [data-ced]").click(); await p.wait_for_timeout(400)
        tj = await p.evaluate("(document.getElementById('lc-jed')||{}).innerText||''")
        ok("matchs du jour réglables avec une fiche + bouton de la fiche", "Choisir les matchs du jour" in tj and "Voir et modifier la fiche" in tj, tj[:300])
        await p.evaluate("document.querySelector('#lc-jed [data-jmf]').click()"); await p.wait_for_timeout(200)
        ok("un clic : formes de jeu, durée, thème", "Durée libre" in await p.evaluate("document.getElementById('lc-jed').innerText"))
        await p.evaluate("document.querySelector('#lc-jed [data-jfed]').click()"); await p.wait_for_timeout(600)
        te = await p.evaluate("(document.querySelector('.lc-body')||{}).innerText||''")
        ok("✎ ouvre la fiche pour la modifier (situations, remise en action)", await p.evaluate("!document.getElementById('lc-jed')") and ("Passe haute" in te or "Remise en action" in te), te[:200])
        await p.evaluate("EPSLC.cours('2GT','%s','10:00')" % dd); await p.wait_for_timeout(400)
        await p.locator("#lc-cours [data-cfed]").click(); await p.wait_for_timeout(600)
        te2 = await p.evaluate("(document.querySelector('.lc-body')||{}).innerText||''")
        ok("depuis le choix du cours : ✎ ouvre aussi la fiche", not await p.evaluate("!!document.getElementById('lc-cours')") and "Passe haute" in te2, te2[:200])
        await p.evaluate("EPSLC.cours('2GT','%s','10:00')" % dd); await p.wait_for_timeout(400)
        await p.evaluate("EPSLC.cours('2GT','%s','10:00')" % dd); await p.wait_for_timeout(300)
        t2 = await p.evaluate("(document.getElementById('lc-cours')||{}).innerText||''")
        ok("rouvert : « Prévue pour ce cours »", "Prévue pour ce cours" in t2 and "Passe haute" in t2, t2[:300])
        await p.locator("#lc-cours [data-cf='V3']").first.click(); await p.wait_for_timeout(500)
        st2 = await p.evaluate("(function(){var J=JSON.parse(localStorage.getItem('eps.lecjour.volley.v1')).items,L=JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items;return JSON.stringify({j:Object.values(J).filter(function(j){return !j.del&&j.d==='%s'}).map(function(j){return j.lec}),p2:(L.V2.prog||[]).length,p3:(L.V3.prog||[]).length})})()" % dd)
        ok("une autre leçon choisie la remplace (une seule leçon par cours)", '"j":["V3"]' in st2 and '"p2":0' in st2 and '"p3":1' in st2, st2)
        # « Préparer un autre jour » : les cours de la classe
        await p.evaluate("sessionStorage.setItem('keep','1')"); await p.goto(B + "volley/?ouvrir=lec"); await p.wait_for_timeout(4500)
        await p.evaluate("(function(){try{epsSelectClass('2GT')}catch(e){}})()"); await p.wait_for_timeout(300)
        await p.evaluate("(function(){var b=document.querySelector('[data-ltaj]');if(b)b.click()})()"); await p.wait_for_timeout(500)
        t3 = await p.evaluate("(document.querySelector('[data-ltop]')||{}).innerText||''")
        ok("« Préparer un autre jour » : les cours de la classe, cette semaine / semaine prochaine", "Choisis le cours" in t3 and ("Cette semaine" in t3 or "Semaine prochaine" in t3) and " h " in t3, t3[:400])
        n = await p.evaluate("document.querySelectorAll('[data-ltop] [data-ltd]').length")
        await p.evaluate("document.querySelector('[data-ltop] [data-ltd]').click()"); await p.wait_for_timeout(300)
        t4 = await p.evaluate("(document.getElementById('lc-cours')||{}).innerText||''")
        ok("un cours touché → choix de sa leçon", n > 0 and "leçon du cours" in t4.lower(), (n, t4[:150]))
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d / %d" % (sum(R), len(R))); sys.exit(0 if all(R) else 1)
