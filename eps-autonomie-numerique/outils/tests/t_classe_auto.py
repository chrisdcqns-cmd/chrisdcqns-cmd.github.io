# 🎯 Classe ouverte d'emblée = celle du prochain cours de l'activité (14/12/2026)
# (ancien test : 📋 « Préparer » un cours (14/12/2026, demande de l'enseignant : « je voudrais simplement sélectionner la leçon du cours pour lequel j'ai cliqué,
# et me proposer aussi un cours de la semaine ») : liens de l'accueil avec classe + date + heure, choix de la leçon de CE cours dans l'appli,
# « Préparer un autre jour » = les cours de la classe (cette semaine, semaine prochaine).
# python3 t_prep_cours.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8871/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]; dow = min(d.weekday(), 4)
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
def cel(a, i, ws): return ",".join(("%d.%d" % (a, i)) if k in ws else "s" for k in range(len(W)))
EDT = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball"], "inf": [["s", "Salle Jean-Juge"]],
       "R": [[dow, 23, 23.9, 0, "1GT", "", cel(1, 0, [1, 2, 3])], [dow, 22, 22.9, 0, "2GT6", "", cel(1, 0, [3])], [dow, 21, 21.9, 0, "2GT4", "", cel(1, 0, [0])]], "vac": [], "fer": []}
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
LISTS = {"items": {"c1": {"id": "c1", "nom": "2GT4", "el": NOMS, "u": 1}, "c2": {"id": "c2", "nom": "2GT6", "el": NOMS, "u": 1}, "c3": {"id": "c3", "nom": "1GT", "el": NOMS, "u": 1}}, "pend": {}, "since": 0}
SEED = ("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT');localStorage.setItem('eps.lists.v1',JSON.stringify(%s))}catch(e){}") % (json.dumps(EDT), json.dumps(LISTS))
async def cls(p): return await p.evaluate("(window.epsCurrentClass&&epsCurrentClass()||{}).nom||''")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(SEED)
        p = await c.new_page(); p.set_default_timeout(6000); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B + "volley/"); await p.wait_for_timeout(5000)
        ok("Volley s'ouvre sur 1GT (prochain cours), pas sur 2GT4 (terminée) ni 2GT6 (plus tard)", await cls(p) == "1GT", await cls(p))
        await p.evaluate("epsSelectClass('2GT6')"); await p.wait_for_timeout(300)
        ok("choix manuel possible ensuite", await cls(p) == "2GT6", await cls(p))
        await c.add_init_script("try{localStorage.setItem('eps.param.v1',JSON.stringify({items:{'volley|classe_auto':{v:0,u:9e12}}}))}catch(e){}")
        q = await c.new_page(); q.set_default_timeout(6000); await q.goto(B + "volley/"); await q.wait_for_timeout(5000)
        ok("option « classe_auto » à 0 : on garde la classe d'avant", await cls(q) != "1GT", await cls(q))
        r = await c.new_page(); await r.goto(B + "volley/?ouvrir=lec&cls=2GT6&d=" + d.isoformat() + "&h=22:00&n=1"); await r.wait_for_timeout(5000)
        ok("lien « Préparer » d'un cours : la classe du lien reste", await cls(r) == "2GT6", await cls(r))
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d / %d" % (sum(R), len(R))); sys.exit(0 if all(R) else 1)
