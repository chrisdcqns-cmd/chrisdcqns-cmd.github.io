# 📄 Leçons de l'activité (11/12/2026, demande de l'enseignant) : leçon du jour pour plusieurs / toutes les classes, « Reprendre une fiche
#   déjà créée », « ＋ Nouvelle fiche de leçon » (éditeur complet), ⇄ fusion de deux séquences (« Danse » et « Danse-CA3 »).
# python3 t_lecons_rattacher.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8874", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8874/eps-autonomie-numerique/"
L = {"a1": {"id": "a1", "seq": "Danse", "num": "1", "titre": "Découverte", "sits": [{"t": "S1"}], "cr": 1, "u": 1}, "a2": {"id": "a2", "seq": "Danse", "num": "2", "titre": "Duos", "cr": 2, "u": 1}, "b1": {"id": "b1", "seq": "Danse-CA3", "num": "1", "titre": "Chorégraphie", "cr": 3, "u": 1}}
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:['Lina MARTIN','Noah PETIT'],u:1},c2:{id:'c2',nom:'2GT2 TEST',el:['Emma DURAND'],u:1}},pend:{},since:0}));if(!localStorage.getItem('eps.lecons.danse.v1'))localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:" + json.dumps(L) + ",pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "danse/"); await p.wait_for_timeout(4000)
        await p.evaluate("EPSLC.open('prep')"); await p.wait_for_timeout(800)
        t = await p.evaluate("(document.querySelector('[data-ltop]')||{}).innerText||''")
        ok("Leçons : boutons « Reprendre une fiche » et « Nouvelle fiche »", "Reprendre une fiche" in t and "Nouvelle fiche" in t, t[:200])
        await p.screenshot(path="/tmp/rat1.png"); await p.click("[data-ltf]"); await p.wait_for_timeout(300)
        await p.click("[data-fp='a2']"); await p.wait_for_timeout(300)
        t = await p.evaluate("document.getElementById('lc-jed').innerText")
        ok("fiche reprise → fenêtre avec la fiche, choix des classes", "Toutes les classes" in t and "Pour" in t, t[:300])
        await p.screenshot(path="/tmp/rat2.png"); await p.click("#lc-jed [data-jxa]"); await p.wait_for_timeout(200)
        await p.click("#lc-jed [data-jsave]"); await p.wait_for_timeout(500)
        n1 = await p.evaluate("EPSLC.jour.lecons('2GT1 TEST')"); n2 = await p.evaluate("EPSLC.jour.lecons('2GT2 TEST')")
        ok("enregistrée pour les deux classes avec la fiche", len(n1) >= 1 and len(n2) >= 1 and "Duos" in n2[0].get("label", ""), [n1, n2])
        await p.click("[data-ltn]"); await p.wait_for_timeout(700)
        ed = await p.evaluate("!!document.querySelector('.lc-ov [data-f], .lc-ov [data-ok], .lc-ov textarea')")
        ok("＋ Nouvelle fiche → éditeur de fiche ouvert", ed)
        await p.evaluate("EPSLC.open('lec')"); await p.wait_for_timeout(700)
        t = await p.evaluate("document.querySelector('.lc-ov').innerText")
        ok("séquences jumelles signalées", "semblent être la même séquence" in t, t[:300])
        await p.click("[data-sqto]"); await p.wait_for_timeout(300)
        await p.click("[data-mga='Danse-CA3']"); await p.wait_for_timeout(600)
        S = await p.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.lecons.danse.v1')).items).filter(function(l){return !l.del&&l.id!=='x'}).map(function(l){return l.seq+'|'+l.num})")
        ok("fusion : tout dans « Danse », numéros à la suite", "Danse|3" in S and not any(s.startswith("Danse-CA3") for s in S), S)
        await p.screenshot(path="/tmp/rat.png")
        await b.close()
    srv.terminate()
    bad = [x for x in out if not x[1]]
    for t, r, d in out: print(("✓ " if r else "✗ ") + t + ("" if r else "  " + str(d)[:300]))
    print("erreurs JS :", errs[:5]); print(len(out), "contrôles,", len(bad), "échec(s)")
asyncio.run(main())
