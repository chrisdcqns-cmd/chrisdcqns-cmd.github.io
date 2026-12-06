# 🎨 Aspect des terrains (06/12/2026) : salle bleue par défaut, terrains pleins aux vraies proportions, bureau, réglages dans « 🏟 Terrains »
# (nombre de terrains, sol de la salle, sol des terrains, lignes, observateurs, bureau). python3 t_terrains_aspect.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8851", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8851/eps-autonomie-numerique/"
SEED = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
CTS = [{"n": i + 1, "a": "A" + str(i), "b": "B" + str(i), "sc": "1 – 0", "etat": "jeu", "obs": ["Obs" + str(i)]} for i in range(5)]
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B + "badminton/"); await p.wait_for_timeout(3000)
        await p.evaluate("window.NB=0;window.badTerrN=function(n){window.NB=n};window.RD=function(){document.getElementById('h').innerHTML=EPSD.courts({dispo:'bad5',sport:'badminton',app:'badminton',cfg:1,ns:[5,7],setN:'badTerrN',redraw:'RD',cts:%s})};document.body.insertAdjacentHTML('afterbegin','<div id=h></div>');RD()" % json.dumps(CTS))
        r = await p.evaluate("(function(){var s=document.querySelector('.epsct-sal'),T=[].map.call(document.querySelectorAll('.epsct-t'),function(t){var q=t.getBoundingClientRect();return [q.width,q.height]});return {bg:getComputedStyle(s).backgroundColor,look:document.querySelector('.epsct').classList.contains('look'),bur:!!s.querySelector('.epsct-bur'),obs:document.querySelectorAll('.epsct-o span').length,T:T}})()")
        out.append(("salle bleue par défaut, terrains pleins, bureau en bas, observateurs", r["bg"] == "rgb(58, 120, 189)" and r["look"] and r["bur"] and r["obs"] == 5, r))
        w, h = r["T"][0]; out.append(("badminton aux vraies proportions (13,40 × 6,10) ; le terrain du centre est le même tourné", abs(w / h - 2.2) < 0.08 and abs(r["T"][2][1] - w) < 2, r["T"]))
        await p.click(".epsct-cfg button"); await p.wait_for_timeout(300)
        await p.click(".epsd-ov [data-set=terrain_sol_salle][data-v='#3E8E5E']"); await p.click(".epsd-ov [data-set=terrain_obs][data-v=non]"); await p.click(".epsd-ov [data-set=plan_bureau][data-v=aucun]"); await p.click(".epsd-ov [data-set=nb][data-v='7']"); await p.wait_for_timeout(300)
        r = await p.evaluate("({bg:getComputedStyle(document.querySelector('.epsct-sal')).backgroundColor,obs:document.querySelectorAll('.epsct-o span').length,bur:!!document.querySelector('.epsct-bur'),nb:window.NB,p:EPSP.get('terrain_sol_salle')})")
        out.append(("« Terrains » : sol vert, observateurs masqués, sans bureau, 7 terrains demandés à l'appli", r["bg"] == "rgb(62, 142, 94)" and r["obs"] == 0 and not r["bur"] and r["nb"] == 7 and r["p"] == "#3E8E5E", r))
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: ok = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok else 1)
