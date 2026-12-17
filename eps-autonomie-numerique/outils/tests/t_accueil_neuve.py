# 17/12/2026 (« mes cours d'aujourd'hui mettent parfois 15 secondes ») : tablette neuve (emploi du temps absent) : « Aujourd'hui » ne doit pas attendre
# l'échange complet ; script à 1,5 s par appel (avant : 8,1 s ; un seul relevé de l'emploi du temps : 2,1 s). python3 t_accueil_neuve.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime, os, urllib.request
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; OLD = os.environ.get("OLD") == "1"  # OLD=1 : compare avec l'ancien eps-home.js (/tmp/eps-home-old.js)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8863/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]; dow = min(d.weekday(), 4)
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
D = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball"], "inf": [["s", "Salle Jean-Juge"], ["s", "Camille Claudel"]], "R": [[dow, 0.1, 23.9, 0, "1GT", "", wk(0, 0)]], "vac": [], "fer": []}
SH = "localStorage.setItem('eps.share.v1',JSON.stringify({url:'%s',key:'CLE'}));localStorage.setItem('eps.edt.moi','DUPONT');" % G
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        # 1) la tablette de l'enseignant publie l'emploi du temps
        c1 = await b.new_context(service_workers="block"); await c1.add_init_script("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));" + SH + "}catch(e){}")
        p1 = await c1.new_page(); await p1.goto(B); await p1.wait_for_timeout(2500)
        await p1.evaluate("(d)=>window.EPSE.set(d)", D); await p1.wait_for_timeout(5000)
        print("script a reçu :", [k for k in json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?").read())["keys"] if k.startswith("edt")])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?delay=1.5")
        # 2) tablette neuve
        c2 = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c2.add_init_script("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));" + SH + "}catch(e){}")
        p2 = await c2.new_page(); cdp = await c2.new_cdp_session(p2); await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        if OLD: await p2.route("**/eps-home.js*", lambda r: r.fulfill(body=open("/tmp/eps-home-old.js", "rb").read(), content_type="text/javascript"))
        await p2.add_init_script("new MutationObserver(function(){var h=document.getElementById('eps-h2');if(h&&/1GT/.test(h.innerText)&&!window._SEEN){window._SEEN=Math.round(performance.now())}}).observe(document,{childList:true,subtree:true,characterData:true})")
        await p2.goto(B)
        for _ in range(100):
            v = await p2.evaluate("window._SEEN||0")
            if v: break
            await p2.wait_for_timeout(250)
        print("ANCIEN" if OLD else "NOUVEAU", "→ « Aujourd'hui » visible à", v, "ms")
        await b.close(); return bool(v) and v < 3200
try: r = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
print('OK' if r else 'ÉCHEC : trop lent'); sys.exit(0 if r else 1)
