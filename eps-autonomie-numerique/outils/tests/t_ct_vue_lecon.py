# Cross-training (15/12/2026, « dans la vue élève avec la leçon, je ne vois pas la leçon que j'ai prévue ») : la classe fictive reçoit la leçon prévue
# (classe choisie en haut, aujourd'hui sinon la prochaine) ; la copie n'apparaît jamais dans les listes de l'enseignant ni dans la synchro.
# python3 t_ct_vue_lecon.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8872", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8872/eps-autonomie-numerique/crosstraining/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(4000)
        dem = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()
        await p.evaluate("d=>{ epsSelectClass('" + CL + "'); const E=S.fiches.exercices; CTD.poserJour('" + CL + "',Object.assign(nouvelleLecon(),{titre:'WOD prévu demain',theme:'C',format:'circuit',items:[0,1].map(i=>({exId:E[i].id,niv:1,qte:5}))}),d); }", dem)
        await p.wait_for_timeout(300)
        await p.locator(".epst-nav [data-t='vue']").first.dispatch_event("click")
        F = None
        for i in range(30):
            await p.wait_for_timeout(500); fr = [x for x in p.frames if x != p.main_frame]
            if fr:
                try:
                    if "QUI ES-TU" in (await fr[0].evaluate("document.body.innerText")).upper(): F = fr[0]; break
                except Exception: pass
        ok("vue élève ouverte sur la classe fictive", F is not None)
        j = await F.evaluate("(()=>{const v=JSON.parse(localStorage.getItem('ct.v1')||'{}');const o=Object.entries(v.items||{}).find(([k])=>k.startsWith('j|DÉMO'));return o?{k:o[0],t:o[1].wod&&o[1].wod.titre,src:o[1].vsrc,pend:Object.keys(v.pend||{}).some(k=>k.startsWith('j|DÉMO'))}:null})()")
        ok("la classe fictive reçoit la leçon prévue (celle de demain de la classe choisie)", j and j["t"] == "WOD prévu demain" and j["src"] == CL + "|" + dem, j)
        ok("copie jamais envoyée en ligne (pas dans la file de synchro)", j and not j["pend"], j)
        await F.locator("#vue button", has_text="Démo").first.click(); await p.wait_for_timeout(800)
        for _ in range(3):
            t = await F.evaluate("document.body.innerText")
            if "WOD PRÉVU DEMAIN" in t.upper(): break
            for lab in ("Seul", "Valider", "C'est parti", "Commencer"):
                if await F.evaluate("l=>{const b=[...document.querySelectorAll('#vue button')].find(x=>x.innerText.toLowerCase().includes(l.toLowerCase()));if(b){b.click();return 1}return 0}", lab): await p.wait_for_timeout(700); break
        await p.screenshot(path="/tmp/vue_ct.png")
        t = await F.evaluate("document.body.innerText"); ok("l'élève fictif voit le WOD prévu, sans la fiche de démonstration par-dessus", "WOD PRÉVU DEMAIN" in t.upper() and "LEÇON DE DÉMONSTRATION" not in t.upper(), t[:400])
        n = await p.evaluate("stItems('j|').filter(x=>/DÉMO/.test(x[0])).length"); ok("côté enseignant : la copie n'apparaît dans aucune liste", n == 0, n)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); sys.exit(0 if all(res) else 1)
asyncio.run(main())
