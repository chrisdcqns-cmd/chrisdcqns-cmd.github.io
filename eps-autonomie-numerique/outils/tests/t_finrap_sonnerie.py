# ⏰ Bandeau de fin de cours de la tablette (14/12/2026) : l'heure de fin suit la sonnerie du lycée (12 h 03), pas la grille (12 h)
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8863/eps-autonomie-numerique/"; R = []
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
        dow = min(d.weekday(), 4); day = mon + datetime.timedelta(days=dow)
        # grille : 11 h 04 → 12 h ; sonnerie de fin 12 h 03 ; il est 11 h 59 → bandeau « fin à 12:03 »
        t = datetime.datetime(day.year, day.month, day.day, 11, 59)
        b, p, errs = await ouvre(pw, edt([[dow, 11.0667, 12, 0, "2GT5", "", wk(0, 0)]]), clock=t)
        await p.wait_for_timeout(6000)
        txt = await p.evaluate("(document.getElementById('eps-finrap')||{innerText:''}).innerText")
        ok("bandeau de fin de cours : « 12:03 » (sonnerie), pas 12:00", "12:03" in txt and "12:00" not in txt, txt)
        ok("aucune erreur", not errs, errs); await b.close()
        # 11 h 40 : trop tôt (fin 12 h 03 dans 23 min > 5 min réglées) → pas de bandeau
        t2 = datetime.datetime(day.year, day.month, day.day, 11, 40)
        b, p, errs = await ouvre(pw, edt([[dow, 11.0667, 12, 0, "2GT5", "", wk(0, 0)]]), clock=t2)
        await p.wait_for_timeout(6000)
        ok("pas de bandeau trop tôt", not await p.evaluate("!!document.getElementById('eps-finrap')")); await b.close()
    srv.terminate(); print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R))); sys.exit(0 if all(R) else 1)
asyncio.run(main())
