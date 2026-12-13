# 🏠 Accueil enseignant, bloc « Cette semaine » (13/12/2026, demandes de l'enseignant) : dès le vendredi 16 h (réglage commun semaine_suivante_h,
# 0 = seulement le lundi) et le week-end, « Semaine prochaine » ; flèches ‹ › pour changer de semaine, appui sur le titre = retour ;
# dernière leçon d'une séquence suivie d'un CCF dans l'emploi du temps : « Escalade 9/9 · CCF le 05/01 ». Heure du navigateur fixée.
# Usage : python3 t_semaine_accueil.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8862", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8862/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]))
L0 = datetime.date(2026, 11, 2); W = [(L0 + datetime.timedelta(weeks=i)).isoformat() for i in range(12)]
# Escalade le mardi : 9 leçons (semaines 0 à 8), puis le CCF (semaine 9, mardi 05/01), puis Badminton
cells = ["0.0"] * 9 + ["c"] + ["1.0"] * 2
D = {"T": [["DUPONT"]], "w": W, "acts": ["Escalade", "Badminton"], "inf": [["s", "Mur"]], "R": [[1, 9, 11, 0, "TMELEC", "", ",".join(cells)]], "vac": [], "fer": []}
INIT = "window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT');localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0))}catch(e){}" % json.dumps(D)
TX = "(document.querySelector('#eps-h2 aside')||{}).innerText||''"
async def ouvrir(b, quand, plus=""):
    c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
    await c.clock.set_fixed_time(quand); await c.add_init_script(INIT + plus)
    p = await c.new_page(); errs = []; p.on("pageerror", lambda x: errs.append(str(x)[:200]))
    await p.goto(B); await p.wait_for_timeout(3500); return c, p, errs
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); E = []
        c, p, e = await ouvrir(b, datetime.datetime(2026, 12, 23, 10, 0)); t = await p.evaluate(TX); E += e
        ok("mercredi : « Cette semaine », Escalade 8/9 sans CCF", "Cette semaine" in t and "Escalade 8/9" in t and "CCF" not in t, t)
        await c.close()
        c, p, e = await ouvrir(b, datetime.datetime(2026, 12, 25, 15, 59)); t = await p.evaluate(TX); E += e
        ok("vendredi 15 h 59 : encore « Cette semaine »", "Cette semaine" in t, t); await c.close()
        c, p, e = await ouvrir(b, datetime.datetime(2026, 12, 25, 16, 1)); t = await p.evaluate(TX); E += e
        ok("vendredi 16 h 01 : « Semaine prochaine »", "Semaine prochaine" in t, t)
        ok("dernière leçon : « Escalade 9/9 · CCF le 05/01 »", "Escalade 9/9 · CCF le 05/01" in t, t)
        await p.locator("#eps-h2 .h2wa[data-h2wk='1']").click(); await p.wait_for_timeout(300); t = await p.evaluate(TX)
        ok("› : semaine du 4 janv. avec le CCF d'Escalade", "Semaine du 4 janv." in t and "CCF Escalade" in t.replace("\n", " "), t)
        await p.locator("#eps-h2 .h2wa[data-h2wk='-1']").click(); await p.locator("#eps-h2 .h2wa[data-h2wk='-1']").click(); await p.wait_for_timeout(300); t = await p.evaluate(TX)
        ok("‹ ‹ : « Cette semaine » (celle du 21 déc.), Escalade 8/9", "Cette semaine" in t and "Escalade 8/9" in t, t)
        await p.locator("#eps-h2 .h2wt[data-h2wk='0']").click(); await p.wait_for_timeout(300); t = await p.evaluate(TX)
        ok("appui sur le titre : retour à la semaine montrée d'office", "Semaine prochaine" in t and not await p.locator("#eps-h2 .h2wt[data-h2wk]").count(), t)
        bx = [await p.locator("#eps-h2 .h2wa").nth(i).bounding_box() for i in range(2)]; sh = await p.locator("#eps-h2 aside .h2wsh").bounding_box()
        ok("flèches de chaque côté du titre, assez grandes au doigt", bx[0]["x"] - sh["x"] < 20 and sh["x"] + sh["width"] - (bx[1]["x"] + bx[1]["width"]) < 20 and min(x["height"] for x in bx) >= 38, (bx, sh))
        await p.evaluate("document.documentElement.classList.remove('eps-boot')")  # heure figée : l'ouverture progressive (EPSBOOT) attend que le temps passe
        await p.locator("#eps-h2 aside .h2wsh").scroll_into_view_if_needed(); await p.locator("#eps-h2 aside .h2wsh").locator("xpath=..").screenshot(path="/tmp/semaine_accueil.png")
        await c.close()
        c, p, e = await ouvrir(b, datetime.datetime(2026, 12, 27, 11, 0)); t = await p.evaluate(TX); E += e
        ok("dimanche : « Semaine prochaine »", "Semaine prochaine" in t, t); await c.close()
        c, p, e = await ouvrir(b, datetime.datetime(2026, 12, 25, 17, 0), "localStorage.setItem('eps.param.v1',JSON.stringify({items:{'accueil|semaine_suivante_h':{id:'accueil|semaine_suivante_h',v:0,u:Date.now()}}}));"); t = await p.evaluate(TX); E += e
        ok("réglage à 0 : vendredi 17 h, toujours « Cette semaine »", "Cette semaine" in t, t); await c.close()
        ok("aucune erreur", not E, E); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R)))
sys.exit(0 if all(R) else 1)
