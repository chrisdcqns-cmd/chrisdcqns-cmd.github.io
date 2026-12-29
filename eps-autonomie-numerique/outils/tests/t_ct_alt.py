# Cross-training (08/12/2026) : tablette « à deux en alternant » (intervalles effort = repos) et tablette scindée côte à côte / face à face.
# python3 t_ct_alt.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8866", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8866/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1000}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        await e.goto(B); await e.wait_for_timeout(2500); await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(600)
        x = await e.evaluate("""(()=>{ const E=S.fiches.exercices, R={}; S.groupe={mode:'duo',noms:['Léa MARTIN','Hugo DURAND']};
          const w=t=>Object.assign(nouvelleLecon(),{titre:'Alt',theme:'C',format:'intervalles',params:{travail:t[0],repos:t[1],tours:2},items:[{exId:E[0].id,niv:1,qte:5},{exId:E[1].id,niv:1,qte:5}]});
          S.lecon=w([40,20]); sauver(); aller('lecon'); R.non=document.querySelectorAll('#vue [data-act=timerAlt]').length;
          S.lecon=w([30,30]); sauver(); aller('lecon'); R.oui=document.querySelectorAll('#vue [data-act=timerAlt]').length; R.txt=(document.querySelector('#vue [data-act=timerAlt]')||{}).innerText||'';
          document.querySelector('#vue [data-act=timerAlt]').click(); R.m=TM.eqm; R.np=TM.P.length; R.rest=TM.P.filter(p=>p.t==='rest').length; R.ath=TM.P.slice(1).map(p=>p.ath).join('');
          suivante(); R.h1=document.querySelector('.tm-haut span,.a5-ht').innerText; R.r1=document.querySelectorAll('#tmZone .tm-eqr').length; R.n1=document.querySelector('#tmZone .tm-eqn').innerText;
          compter('rep',0); compter('rep',0); compter('no',0); suivante(); R.h2=document.querySelector('.tm-haut span,.a5-ht').innerText; R.n2=document.querySelector('#tmZone .tm-eqn').innerText; compter('rep',1);
          finTimer(); R.par=TM.res.par.map(p=>[p.nom,p.rep,p.no]); return R; })()""")
        await shot(e, "fin")
        ok("bouton « À deux en alternant » : seulement pour un binôme en intervalles effort = repos (30/30 oui, 40/20 non)", x["oui"] == 1 and x["non"] == 0 and "Léa fait, Hugo compte" in x["txt"], x)
        ok("phases : chaque effort est fait par Léa puis par Hugo, sans repos (le repos de l'un = l'effort de l'autre)", x["m"] == "alt" and x["rest"] == 0 and x["np"] == 9 and x["ath"] == "01010101", x)
        ok("chrono : le nom de celui qui fait, une seule ligne de boutons à son nom, puis on échange", "Léa fait, Hugo compte" in x["h1"] and x["r1"] == 1 and x["n1"].startswith("Léa") and "Hugo fait, Léa compte" in x["h2"] and x["n2"].startswith("Hugo"), x)
        ok("fin : le compte de chacun (Léa : 2 valides et 1 non valable, Hugo : 1 valide)", x["par"] == [["Léa MARTIN", 2, 1], ["Hugo DURAND", 1, 0]], x)
        await ce.close()
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script("try{" + LST + "}catch(e){}"); p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("scindée " + str(x)[:300]))
        await p.goto(B + "scinde.html"); await p.wait_for_timeout(2500)
        a = await p.evaluate("[document.body.classList.contains('face'), document.querySelector('[data-m=cote]').classList.contains('on')]")
        await p.click("[data-m=face]"); await p.wait_for_timeout(300); await shot(p, "face")
        f = await p.evaluate("(()=>{ const b=[...document.querySelectorAll('.box')].map(x=>x.getBoundingClientRect()); return [document.body.classList.contains('face'), getComputedStyle(document.querySelector('.box')).transform, b[0].bottom<=b[1].top+5, localStorage.getItem('ct.scinde.mode')]; })()")
        await p.reload(); await p.wait_for_timeout(1500); g = await p.evaluate("document.body.classList.contains('face')")
        ok("tablette scindée : côte à côte par défaut ; face à face = moitiés l'une au-dessus de l'autre, celle du haut retournée ; choix gardé", a == [False, True] and f[0] and f[1].startswith("matrix(-1") and f[2] and f[3] == "face" and g, [a, f, g])
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
