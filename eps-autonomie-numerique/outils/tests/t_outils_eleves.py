# 📲 Outils ouverts aux élèves (13/12/2026) : l'enseignant ouvre les outils depuis la vue élève « 🧩 Outils » ; la tablette d'élève voit « 🧩 Outils »
# dans son bandeau, ouvre la liste en plein écran, puis tout disparaît quand l'enseignant referme. python3 t_outils_eleves.py <racine> [appli]
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; APP = sys.argv[2] if len(sys.argv) > 2 else "biathlon"
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8872", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8872/eps-autonomie-numerique/"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:" + json.dumps(NOMS) + ",ts:1}},pend:{},app:{}}));}catch(e){}"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(SEED)
        await c.add_init_script("try{if(sessionStorage.getItem('prof')==='1'||location.hash==='#prof'){localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('eps.vue.libre','2')}}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("prof " + str(x)[:200]))
        await p.goto(B + APP + "/#prof"); await p.wait_for_timeout(3500)
        await p.evaluate("EPST.cur.go('vue')"); await p.wait_for_timeout(1500)
        for _ in range(30):
            if await p.evaluate("document.querySelector('.epst-vue .eo').classList.contains('on')"): break
            await p.wait_for_timeout(400)
        t0 = await p.evaluate("document.querySelector('[data-eoo]').innerText")
        out.append(("bande des outils : « 📲 Ouvrir aux élèves · 10 min »", "Ouvrir aux élèves" in t0 and "10 min" in t0, t0))
        await p.click("[data-eoo]"); await p.wait_for_timeout(300)
        t1 = await p.evaluate("document.querySelector('[data-eoo]').innerText"); u = await p.evaluate("EPSP.get('outils_eleves',0)")
        out.append(("ouvert : « ⏹ Fermer aux élèves », fin dans 10 min (paramètre partagé)", "Fermer aux élèves" in t1 and 9.5 * 60000 < u - int(time.time() * 1000) <= 10 * 60000 + 2000, (t1, u)))
        # tablette d'élève (même appareil, mode enseignant quitté)
        # tablette d'élève : un autre appareil ; le paramètre arrive par le partage (ici recopié, comme le ferait le relevé)
        PRM = await p.evaluate("localStorage.getItem('eps.param.v1')")
        c2 = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c2.add_init_script(SEED)
        e = await c2.new_page(); e.on("pageerror", lambda x: errs.append("eleve " + str(x)[:200]))
        await e.goto(B + APP + "/"); await e.evaluate("localStorage.setItem('eps.param.v1',%s)" % json.dumps(PRM)); await e.reload(); await e.wait_for_timeout(3500)
        await e.evaluate("(()=>{const g=[...document.querySelectorAll('button,[data-id]')].find(x=>/2GT1 TEST/.test(x.innerText||''));if(g)g.click()})()"); await e.wait_for_timeout(4000)
        vis = await e.evaluate("(()=>{const b=document.getElementById('eps-outile');return !!b&&b.getClientRects().length>0})()")
        out.append(("tablette d'élève : « 🧩 Outils » dans le bandeau", vis, await e.evaluate("document.body.innerText.slice(0,200)")))
        if vis:
            await e.click("#eps-outile"); fr = None
            for _ in range(40):
                await e.wait_for_timeout(400)
                for f in e.frames[1:]:
                    try:
                        if await f.evaluate("!!document.querySelector('#eps-outils .eo-t')"): fr = f
                    except Exception: pass
                if fr: break
            n = await fr.evaluate("document.querySelectorAll('#eps-outils .eo-t').length") if fr else 0
            out.append(("l'élève ouvre la liste des outils en plein écran", n >= 1, n))
        # l'enseignant referme
        await p.bring_to_front(); await p.click("[data-eoo]"); await p.wait_for_timeout(300)
        PRM = await p.evaluate("localStorage.getItem('eps.param.v1')")
        await e.bring_to_front(); await e.evaluate("localStorage.setItem('eps.param.v1',%s)" % json.dumps(PRM)); await e.wait_for_timeout(3800)
        out.append(("refermé : bouton et cadre disparaissent de la tablette d'élève", await e.evaluate("!document.getElementById('eps-outile')&&!document.getElementById('eps-outilf')"), None))
        await b.close()
    ko = 0
    for n, ok, d in out:
        if not ok: ko += 1; print("ÉCHEC", n, "|", d)
        else: print("ok   ", n)
    for x in errs:
        if "script.google" in x: continue
        ko += 1; print("ERREUR PAGE", x)
    print(ko, "échec(s)"); return ko
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
