# Cross-training (09/12/2026, en cours : « des pertes de connexion et des remises à zéro ») : le téléphone garde la leçon reçue et reprend sans réseau après un rechargement ;
# la tablette qui repose la même leçon ne remet pas à zéro un élève en plein WOD. python3 t_ct_tel_horsligne.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8858", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8858/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
W = "Object.assign(nouvelleLecon(),{id:'h1',titre:'Test',theme:'M',format:'amrap',params:{minutes:3,cible:3},items:[{exId:'squat',niv:2,qte:3},{exId:'burpee',niv:1,qte:2}]})"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        await p.evaluate("(()=>{ LS.set('telLib',1); EPSP.set('ct_tel_prep',10); CTD.ouvrir(" + W + ",'TGT'); })()"); await p.wait_for_timeout(1500); L = await p.evaluate("CTD.lien()")
        ce = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("tel " + str(x)[:300])); await e.goto(L)
        await e.wait_for_selector("[data-me]", timeout=15000); await e.locator("[data-me]", has_text="Hugo").click(); await e.click("[data-a=moi]"); await e.click("[data-a=dep]"); await e.wait_for_selector("[data-r='1']", timeout=16000)
        for _ in range(4): await e.click("[data-r='1']")
        await e.wait_for_timeout(600); c0 = await e.inner_text(".bt .ok span"); t0 = await e.inner_text("#t")
        # 1) plus de réseau vers le script, puis page rechargée
        await ce.route("**/exec**", lambda r: r.abort()); await e.reload(); await e.wait_for_selector("[data-r='1']", timeout=4000); c1 = await e.inner_text(".bt .ok span"); t1 = await e.inner_text("#t"); sec = lambda t: int(t.split(":")[0]) * 60 + int(t.split(":")[1])
        ok("page rechargée sans réseau : le WOD reprend tout de suite, comptes et chrono gardés", c1 == c0 and 0 <= sec(t0) - sec(t1) <= 6 and "Burpee" in await e.inner_text(".ex"), [c0, c1, t0, t1])
        await e.click("[data-r='1']"); ok("on continue à compter sans réseau", await e.inner_text(".who") != "" and await e.evaluate("__ctd.me().R.c[1][0]") == 2, await e.evaluate("JSON.stringify(__ctd.me().R.c)"))
        await ce.unroute("**/exec**"); await p.wait_for_function("[...document.querySelectorAll('#ctDir td.r')].some(x=>x.textContent==='5')", timeout=40000); ok("réseau revenu : les comptes arrivent sur la tablette", True)
        # 2) la tablette repose la même leçon (nouveau départ) : l'élève en plein WOD n'est pas remis à zéro
        k0 = await p.evaluate("CTD._d().S.k"); await p.evaluate("CTD.ouvrir(" + W + ",'TGT')"); k1 = await p.evaluate("CTD._d().S.k"); await e.wait_for_function("__ctd.s().k==='" + k1 + "'", timeout=30000); await e.wait_for_timeout(500)
        r = await e.evaluate("[__ctd.me().R.k, __ctd.me().R.c[0][0], !!__ctd.me().R.at0]"); ok("leçon reposée par la tablette : chrono et comptes gardés", k0 != k1 and r == [k1, 3, True] and await e.locator("[data-r='1']").count() == 1, [k0, k1, r])
        await e.click("[data-r='1']"); await p.wait_for_function("[...document.querySelectorAll('#ctDir td.r')].some(x=>x.textContent==='6')", timeout=40000); ok("et la tablette continue de recevoir ses comptes", True)
        # 3) un autre WOD posé : là, on repart de zéro (c'est voulu)
        await p.evaluate("CTD.ouvrir(Object.assign(" + W + ",{items:[{exId:'pompe',niv:1,qte:5}]}),'TGT')"); await e.wait_for_function("!__ctd.me().R.at0", timeout=30000); ok("WOD différent : nouveau départ", "Démarrer" in await e.inner_text("#a"))
        await b.close()
    ok("aucune erreur JavaScript", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
print(f"\n{sum(res)}/{len(res)}"); sys.exit(0 if all(res) else 1)
