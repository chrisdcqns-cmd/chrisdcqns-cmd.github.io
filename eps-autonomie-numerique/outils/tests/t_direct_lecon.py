# ⚡ Direct de la leçon (05/12/2026, demande de l'enseignant : « l'élève doit voir ce que j'envoie le plus rapidement possible »).
# Deux tablettes (enseignant, élève) et le faux script : leçon lancée SANS programmation, puis message de leçon, puis 📣 signal.
# Mesure les délais avec le script à jour (relevé rapide) et avec un ancien script (MOCK_FAST=0 : rythme d'avant).
# python3 t_direct_lecon.py <racine du dépôt> [appli]
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; APP = sys.argv[2] if len(sys.argv) > 2 else "escalade"; PORT = 8864
T = ROOT + "/eps-autonomie-numerique/outils/tests"
FAST = os.environ.get("MOCK_FAST", "1") != "0"
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "mockgs.py"], cwd=T, env=dict(os.environ, MOCK_FAST="1" if FAST else "0")); time.sleep(1.5)
B = "http://localhost:%d/eps-autonomie-numerique/" % PORT; G = "http://127.0.0.1:8899/exec"
LST = "localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:['Lina MARTIN','Noah PETIT','Emma DURAND'],u:1}},pend:{},since:0}));"
SH = "localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));"
BAD = []
async def until(pg, js, maxs=40):
    t0 = time.time()
    while time.time() - t0 < maxs:
        try:
            if await pg.evaluate(js): return round(time.time() - t0, 1)
        except Exception: pass
        await pg.wait_for_timeout(200)
    return None
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768})
        await ct.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));" + SH + LST + "}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1200})
        await ce.add_init_script("try{" + SH + LST + "}catch(e){}")
        pt = await ct.new_page(); pe = await ce.new_page()
        pt.on("dialog", lambda d: asyncio.ensure_future(d.accept())); pe.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pt.goto(B + APP + "/"); await pe.goto(B + APP + "/"); await pt.wait_for_timeout(4000); await pe.wait_for_timeout(4000)
        try: await pe.locator("button:has-text('2GT1 TEST')").first.click(timeout=3000)
        except Exception: BAD.append("élève : classe introuvable")
        await pe.wait_for_timeout(9000)  # premier relevé complet de la tablette élève
        await pt.evaluate("()=>EPSLC.ctl.start('2GT1 TEST','',{})")
        d1 = await until(pe, "()=>{try{var m=EPSLC.ctl.mine();return !!(m&&m.on)}catch(e){return false}}", 45)
        print(("✓" if d1 is not None else "✗"), "leçon lancée sans programmation → tablette élève :", d1, "s", flush=True)
        if d1 is None: BAD.append("leçon non reçue")
        await pe.wait_for_timeout(1500)
        await pt.evaluate("()=>EPSLC.ctl.msg('2GT1 TEST','Rangez les cordes')")
        d2 = await until(pe, "()=>[].some.call(document.querySelectorAll('.lc-msg'),function(x){return /Rangez les cordes/.test(x.textContent)})", 40)
        print(("✓" if d2 is not None else "✗"), "message de leçon → tablette élève :", d2, "s", flush=True)
        if d2 is None: BAD.append("message non reçu")
        await pt.evaluate("()=>EPSLC.ctl.stop('2GT1 TEST')"); await pe.wait_for_timeout(1500)
        await pt.evaluate("()=>EPSLC.ctl.msg('2GT1 TEST','Tout le monde au centre')")
        d3 = await until(pe, "()=>document.body.innerText.indexOf('Tout le monde au centre')>=0", 40)
        print(("✓" if d3 is not None else "✗"), "📣 signal (hors leçon) → tablette élève :", d3, "s", flush=True)
        if d3 is None: BAD.append("signal non reçu")
        import urllib.request, json
        st = json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl").read())
        print("relevés : %d dont %d rapides (sans lecture de la feuille)" % (st.get("pulls", 0), st.get("fastpulls", 0)))
        await b.close()
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
print("❌ " + " · ".join(BAD) if BAD else "✅ direct de la leçon reçu sur la tablette élève")
sys.exit(1 if BAD else 0)
