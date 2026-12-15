# Cross-training (15/12/2026) : « Préparer un autre jour » propose les prochains cours de la classe d'après l'emploi du temps.
# python3 t_ct_autre_jour.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8870", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8870/eps-autonomie-numerique/crosstraining/"; res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]
dow = (d.weekday() + 1) % 5; wk = lambda: ",".join(["0.0"] * len(W))
EDT = {"T": [["DUPONT"]], "w": W, "acts": ["Cross-training"], "inf": [["s", "Salle"]], "R": [[dow, 10, 11, 0, "2GT", "", wk()], [(dow + 2) % 5, 14, 15, 0, "2GT", "", wk()]], "vac": [], "fer": []}
LISTS = {"items": {"c2": {"id": "c2", "nom": "2GT", "el": ["MARTIN Léa", "DURAND Hugo"], "u": 1}}, "pend": {}, "since": 0}
SEED = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT');localStorage.setItem('eps.lists.v1',JSON.stringify(%s));}catch(e){}" % (json.dumps(EDT), json.dumps(LISTS))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 1000}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(3000)
        r = await p.evaluate("""(()=>{ window.__ctAJ=true; const t=document.createElement('div'); t.innerHTML=window.epsLeconTop('2GT'); const bs=[...t.querySelectorAll('button[onclick^="ctLeconSimple"]')].map(x=>x.innerText.replace(/\\s+/g,' ')); const n=window.epsLeconTop('*'); return {bs, tous:/Prochains cours/.test(n), titre:/Prochains cours de 2GT/.test(t.innerHTML), date:!!t.querySelector('#ctAJd')}; })()""")
        ok("les cours des deux prochaines semaines proposés (d'après l'emploi du temps : 2 par semaine)", len([x for x in r["bs"] if "pas encore de leçon" in x]) == 4, r)
        ok("chaque cours : jour et heure (le premier : demain), « pas encore de leçon »", r["bs"][1].startswith("Demain") and " h " in r["bs"][1] and r["titre"], r)
        ok("« Autre date » reste possible", r["date"], r)
        ok("sans classe : pas de liste de cours", not r["tous"], r)
        await p.evaluate("(()=>{ window.__ctAJ=true; const c=document.createElement('div'); c.id='zz'; document.body.appendChild(c); c.innerHTML=window.epsLeconTop('2GT'); window.__zz=c.querySelectorAll('button[onclick^=\"ctLeconSimple\"]')[0]; })()")
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); sys.exit(0 if all(res) else 1)
asyncio.run(main())
