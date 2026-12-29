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
        r = await p.evaluate("""(()=>{ window.__ctAJ=true; const t=document.createElement('div'); t.innerHTML=window.epsLeconTop('2GT'); const bs=[...t.querySelectorAll('button[onclick^="ctCours"]')].map(x=>x.innerText.replace(/\\s+/g,' ')); const n=window.epsLeconTop('*'); return {bs, tous:/Prochains cours/.test(n), titre:/Prochains cours de 2GT/.test(t.innerHTML), date:!!t.querySelector('#ctAJd')}; })()""")
        ok("les cours des deux prochaines semaines proposés (d'après l'emploi du temps : 2 par semaine)", len([x for x in r["bs"] if "pas encore de leçon" in x]) == 4, r)
        ok("chaque cours : jour et heure (le premier : demain), « pas encore de leçon »", r["bs"][0].startswith("Demain") and " h " in r["bs"][0] and r["titre"], r)
        ok("« Autre date » reste possible", r["date"], r)
        ok("sans classe : pas de liste de cours", not r["tous"], r)
        await p.evaluate("(()=>{ window.__ctAJ=true; const c=document.createElement('div'); c.id='zz'; document.body.appendChild(c); c.innerHTML=window.epsLeconTop('2GT'); window.__zz=c.querySelectorAll('button[onclick^=\"ctCours\"]')[0]; })()")
        # rattacher un WOD construit à un cours prévu
        await p.evaluate("""(()=>{ const c=classesCT().find(x=>x.nom==='2GT'); S.classe=c.id; const E=S.fiches.exercices; S.lecon=Object.assign(nouvelleLecon(),{titre:'WOD du 16',theme:'C',format:'circuit',items:[0,1,2].map(i=>({exId:E[i].id,niv:1,qte:5}))}); sauver(); aller('lecon'); try{EPSLC.close()}catch(e){} })()""")
        await p.wait_for_timeout(600)
        ok("bouton « Rattacher à un cours prévu » dans Mon WOD", await p.evaluate("!!document.querySelector('[data-act=wodCours]')"))
        await p.evaluate("document.querySelector('[data-act=wodCours]').click()"); await p.wait_for_timeout(400)
        L = await p.evaluate("[...document.querySelectorAll('[data-act=wodCoursPick][data-d]:not([data-d=\"\"])')].map(b=>b.innerText.replace(/\\s+/g,' '))")
        ok("la liste montre les cours à venir (demain mercredi 16 en premier)", len(L) == 4 and L[0].startswith("Demain"), L)
        dem = (d + datetime.timedelta(days=1)).isoformat()
        await p.evaluate("document.querySelector('[data-act=wodCoursPick][data-d]:not([data-d=\"\"])').click()"); await p.wait_for_timeout(800)
        await p.screenshot(path="/tmp/ct_cours.png")
        ok("choisi : l'écran de composition s'ouvre pour ce jour", await p.evaluate("/Leçon du .*2GT/i.test(document.body.innerText)"))
        # depuis l'onglet Leçons : un cours sans leçon ouvre « Mes WOD » (WOD enregistrés), puis la composition
        await p.evaluate("""(()=>{ const E=S.fiches.exercices; S.lecons=[Object.assign(nouvelleLecon(),{id:'w1',titre:'WOD enregistré A',theme:'C',format:'circuit',items:[0,1].map(i=>({exId:E[i].id,niv:1,qte:5}))})]; sauver(); document.querySelectorAll('#ctCh,#ctSuivi,[data-ctlj]').forEach(x=>x.remove()); window.__ctAJ=true; const z=document.createElement('div'); z.id='zz'; z.innerHTML=epsLeconTop('2GT'); document.body.prepend(z); })()""")
        await p.evaluate("document.querySelector('#zz button[onclick^=\"ctCours\"]').click()"); await p.wait_for_timeout(500)
        ok("un cours sans leçon : « Mes WOD » s'ouvre avec le WOD enregistré", await p.evaluate("!!document.querySelector('#ctCh')&&/WOD enregistré A/i.test(document.querySelector('#ctCh').innerText)&&/Quel WOD pour/i.test(document.querySelector('#ctCh').innerText)"))
        await p.evaluate("[...document.querySelectorAll('#ctCh .l button')].find(b=>/WOD enregistré A/i.test(b.innerText)).click()"); await p.wait_for_timeout(700)
        ok("WOD choisi : écran de composition de ce cours avec ce WOD", await p.evaluate("!document.querySelector('#ctCh')&&/Leçon du .*2GT/i.test(document.body.innerText)&&/WOD enregistré A/i.test(document.body.innerText)"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); sys.exit(0 if all(res) else 1)
asyncio.run(main())
