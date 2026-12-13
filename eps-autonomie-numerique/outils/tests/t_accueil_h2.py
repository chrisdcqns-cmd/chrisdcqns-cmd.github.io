# 🏠 Accueil enseignant selon la maquette (07/12/2026) : tableau « Aujourd'hui » d'après l'emploi du temps, À faire, Mes activités, Dispensés, Cette semaine
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8861", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8861/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:200]))
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]; dow = min(d.weekday(), 4)
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
D = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball"], "inf": [["s", "Salle Jean-Juge"], ["s", "Camille Claudel"]],
     "R": [[dow, 22, 23, 0, "1GT", "", wk(0, 0)], [dow, 23, 23.9, 0, "2GT", "", wk(1, 1)]], "vac": [], "fer": []}
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        await c.add_init_script("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!sessionStorage.getItem('edtKeep'))localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT')}catch(e){}" % json.dumps(D))
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(3500)
        t = await p.evaluate("(document.getElementById('eps-h2')||{}).innerText||''")
        ok("tableau « Aujourd'hui » avec les deux cours", "1GT" in t and "2GT" in t and "Badminton" in t and "Salle Jean-Juge" in t, t[:200])
        if d.weekday() <= 4: ok("le premier cours à venir : « Lancer la leçon »", await p.locator("#eps-h2 a.go").count() == 1 and "badminton/?ouvrir=go" in (await p.locator("#eps-h2 a.go").get_attribute("href") or ""))
        else: ok("le week-end, les cours de vendredi : « Préparer » (on ne lance pas une leçon d'un autre jour)", await p.locator("#eps-h2 a.go").count() == 0 and "badminton/?ouvrir=lec" in (await p.locator("#eps-h2 a.pr").first.get_attribute("href") or ""))  # le test met les cours du jour, ou du vendredi le week-end
        ok("À faire : leçon sans fiche", "Préparer la leçon de Badminton" in t, t[:300])
        await p.locator("#eps-h2 [data-tdk]").first.check(); await p.wait_for_timeout(300)
        ok("case cochée gardée", await p.evaluate("Object.keys(JSON.parse(localStorage.getItem('eps.h2.ok')||'{}')).length") == 1)
        ok("Mes activités : Badminton avec 1GT", "Badminton\n1GT" in t or "Badminton 1GT" in t.replace("\n", " "), t)
        # 13/12/2026 : dès le vendredi 16 h et le week-end, l'aperçu montre la semaine suivante (« Semaine prochaine »)
        nxt = d.weekday() >= 5 or (d.weekday() == 4 and datetime.datetime.now().hour >= 16); TIT = "Semaine prochaine" if nxt else "Cette semaine"
        ok(TIT, TIT in t, t[-300:])
        await p.locator("#eps-h2 [data-npt]").first.click(); await p.locator("#eps-h2 textarea").first.fill("Ramener les volants"); await p.wait_for_timeout(1300)
        ok("note pour la prochaine fois enregistrée", "Ramener les volants" in await p.evaluate("localStorage.getItem('eps.console.v1')||''"))
        ok("ancien bloc des cours masqué", await p.evaluate("!document.getElementById('eps-day')||getComputedStyle(document.getElementById('eps-day')).display==='none'"))
        ok("n° de la leçon dans la séquence (13/12/2026) : « Badminton 2/5 » dans Cette semaine, n/5 dans le tableau des cours", ("Badminton 3/5" if nxt else "Badminton 2/5") in t.split(TIT)[-1] and ("Badminton 2/5" in t.split(TIT)[0] or "Badminton 3/5" in t.split(TIT)[0]), t)
        # une case CCF de l'emploi du temps : « CCF » + activité de la séquence, lien vers l'appli CCF, pas de « préparer la leçon »
        D2 = dict(D); D2["R"] = D["R"] + [[dow, 23.95, 23.99, 0, "TMELEC", "", ",".join((["0.0"] * (1 if d.weekday() <= 4 else 2)) + ["c"] + [""] * (len(W) - (2 if d.weekday() <= 4 else 3)))]]
        await p.evaluate("(d)=>{sessionStorage.setItem('edtKeep','1');localStorage.setItem('eps.edt.v1',JSON.stringify({data:d}))}", D2); await p.reload(); await p.wait_for_timeout(3500)
        t2 = await p.evaluate("(document.getElementById('eps-h2')||{}).innerText||''")
        ok("CCF de l'emploi du temps (jour des prochains cours) : ligne « CCF · Badminton » avec « Ouvrir le CCF », pas de « Préparer la leçon » pour lui", "CCF · Badminton" in t2 and await p.locator('#eps-h2 a[href$="ccf/"]').count() >= 1 and "Préparer la leçon de Badminton (TMELEC)" not in t2, t2[-700:])
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R)))
