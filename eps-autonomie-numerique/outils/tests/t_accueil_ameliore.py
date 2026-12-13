# 🏠 Accueil (14/12/2026) : activités sans classe repliées, appui sur un cours = action principale, recherche courte, vendredi 16 h → prochains cours
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8862", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8862/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]))
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 5)]
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
def edt(R_): return {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball"], "inf": [["s", "Salle A"], ["s", "Salle B"]], "R": R_, "vac": [], "fer": []}
async def ouvre(pw, data, clock=None):
    b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
    await c.add_init_script("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+400*864e5));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT')}catch(e){}" % json.dumps(data))
    p = await c.new_page(); errs = []; p.on("pageerror", lambda x: errs.append(str(x)[:200]))
    if clock: await p.clock.set_fixed_time(clock)
    await p.goto(B); await p.wait_for_timeout(3500); return b, p, errs
async def main():
    async with async_playwright() as pw:
        dow = min(d.weekday(), 4)
        b, p, errs = await ouvre(pw, edt([[dow, 22, 23, 0, "1GT", "", wk(0, 0)], [dow, 23, 23.9, 0, "2GT", "", wk(1, 1)]]))
        main_ = await p.evaluate("[...document.querySelectorAll('#eps-h2 .bx:last-child > .acts > a')].map(a=>a.innerText.replace(/\\s+/g,' ')).join('|')")
        ok("Mes activités : seulement Badminton et Volley-ball (les activités avec une classe)", "Badminton" in main_ and "Volley" in main_ and "Escalade" not in main_ and "—" not in main_, main_)
        ok("« Autres activités » replié, avec les autres", await p.evaluate("(()=>{const x=document.querySelector('#eps-h2 details.h2oth');return !!x&&!x.open&&/Autres activités \\(\\d+\\)/.test(x.innerText)&&x.querySelectorAll('a').length>3})()"))
        await p.evaluate("document.querySelector('#eps-h2 details.h2oth summary').click()"); await p.wait_for_timeout(200)
        ok("un appui sur « Autres activités » les déplie", await p.evaluate("document.querySelector('#eps-h2 details.h2oth').open"))
        ph = await p.evaluate("(document.getElementById('eps-hsrch')||{}).innerText||''")
        ok("recherche : « Rechercher… »", ph.strip().endswith("Rechercher…") and "une situation" not in ph, ph)
        row = p.locator("#eps-h2 tr[data-h2r]").first
        href = await row.get_attribute("data-h2r") or ""
        ok("cours d'« Aujourd'hui » cliquable : adresse de l'action principale", "ouvrir=" in href and "badminton" in href, href)
        await row.locator("td").first.click(); await p.wait_for_timeout(1500)
        ok("un appui sur le cours ouvre l'appli (sans « Choisis ta classe »)", "/badminton/" in p.url, p.url)
        ok("aucune erreur", not errs, errs); await b.close()
        # sans classe nulle part (emploi du temps pas choisi) : tout reste affiché, rien de replié
        b, p, errs = await ouvre(pw, {"T": [["AUTRE"]], "w": W, "acts": ["Badminton"], "inf": [["s", "A"]], "R": [], "vac": [], "fer": []})
        n = await p.evaluate("[document.querySelectorAll('#eps-h2 .acts > a').length, document.querySelectorAll('#eps-h2 details.h2oth').length]")
        ok("aucune activité avec classe : toutes affichées, rien de replié", n[0] > 3 and n[1] == 0, n); await b.close()
        # vendredi 17 h, cours du vendredi finis (8-9 h) : « Prochains cours » du lundi
        vend = d + datetime.timedelta(days=(4 - d.weekday()) % 7 or 7)
        R2 = [[4, 8, 9, 0, "1GT", "", wk(0, 0)], [0, 10, 11, 0, "2GT", "", wk(1, 1)]]
        b, p, errs = await ouvre(pw, edt(R2), clock=datetime.datetime(vend.year, vend.month, vend.day, 17, 0))
        t = await p.evaluate("(document.getElementById('eps-h2')||{}).innerText||''")
        ok("vendredi 17 h, cours finis : « Prochains cours » (lundi, 2GT)", "Prochains cours" in t.split("\n")[0] + t[:60] and "2GT" in t[:400], t[:300]); await b.close()
        b, p, errs = await ouvre(pw, edt(R2), clock=datetime.datetime(vend.year, vend.month, vend.day, 7, 0))
        t = await p.evaluate("(document.getElementById('eps-h2')||{}).innerText||''")
        ok("vendredi 7 h : « Aujourd'hui » (1GT à 8 h)", "Aujourd'hui" in t[:40] and "1GT" in t[:400], t[:300]); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R)))
