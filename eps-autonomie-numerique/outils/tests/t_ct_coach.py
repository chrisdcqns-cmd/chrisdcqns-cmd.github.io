# Cross-training (11/12/2026) : athlète et coach, chacun son téléphone (tablette + 2 téléphones, faux script).
# Le téléphone de l'athlète n'a pas de bouton REP / NO REP et suit le chrono du coach (relais par la tablette) ; à la fin, retour du coach
# (problème vu + proposition), réponse de l'athlète, récapitulatif de l'enseignant. python3 t_ct_coach.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
import majuscules  # noqa
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8847", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8847/eps-autonomie-numerique/crosstraining/"; G = "http://127.0.0.1:8899/exec"
INI = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo','PETIT Inès','MOREAU Tom'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x)); print("✅" if c else "❌", t, "" if c else x, flush=True)
WOD = "Object.assign(nouvelleLecon(),{titre:'Duo',theme:'C',format:'intervalles',params:{travail:6,repos:4,tours:1},items:[{exId:'squat',niv:2,qte:0},{exId:'burpee',niv:1,qte:0}],aff:Object.assign({},AF0,{avis:%d})})"
async def tel(b, nom):
    c = await b.new_context(service_workers="block", viewport={"width": 390, "height": 780}); e = await c.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nom + " " + str(x)[:300])); return e
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INI)
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("prof " + str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT')"); await p.wait_for_timeout(500)
        ok("option « Retour du coach » dans les réglages du chrono, désactivée par défaut", await p.evaluate("AFF.some(x=>x[0]==='avis')&&AF0.avis===0"))
        await p.evaluate("EPSP.set('ct_tel_prep',10);CTD.ouvrir(" + (WOD % 1) + ",'TGT')"); await p.wait_for_timeout(1500); L = await p.evaluate("CTD.lien()")
        C = await p.evaluate("CTD.contenu?1:0"); pv = await p.evaluate("JSON.parse(localStorage.getItem('ct_tel')).C.pv"); ok("propositions du coach publiées avec la leçon", isinstance(pv, list) and len(pv) == 8 and pv[2] == "Monter d'un niveau", pv)
        co = await tel(b, "coach"); at = await tel(b, "athlète")
        await co.goto(L); await co.locator("[data-me]", has_text="Hugo").click(timeout=20000); t = await co.inner_text("#a"); ok("écran du rôle : bloc « À deux, chacun son téléphone »", "chacun son téléphone" in t and "Je suis le coach" in t and await co.locator("[data-a=ath]").count() == 1, t[:200])
        await co.locator("[data-n]", has_text="Inès").click(); await co.wait_for_selector("[data-a=dep]"); ok("coach : il compte pour l'athlète", "Tu es le coach de" in await co.inner_text("#a"))
        await at.goto(L); await at.locator("[data-me]", has_text="Inès").click(timeout=20000); await at.click("[data-a=ath]"); ok("athlète : choix du coach", "Qui est ton coach" in await at.inner_text("#a")); await at.locator("[data-co]", has_text="Hugo").click(); await at.wait_for_timeout(400)
        t = await at.inner_text("#a"); ok("athlète : pas de bouton Démarrer, il attend son coach", "lance le WOD sur son téléphone" in t and await at.locator("[data-a=dep]").count() == 0, t[:200])
        await co.click("[data-a=dep]"); await at.wait_for_selector("#t", timeout=25000); ok("le chrono de l'athlète démarre tout seul (relais par la tablette)", True)
        sec = lambda x: int(x.split(":")[0]) * 60 + int(x.split(":")[1]); ec = sec(await co.inner_text("#t")); ea = sec(await at.inner_text("#t")); ok("même chrono sur les deux téléphones (à 1 s près)", abs(ec - ea) <= 1, [ec, ea])
        await co.wait_for_selector("[data-r='1']", timeout=20000)
        for i in range(3): await co.click("[data-r='1']")
        await co.click("[data-r='0']"); await at.wait_for_function("document.querySelector('.ex b')&&/squat/i.test(document.querySelector('.ex b').textContent)", timeout=15000)
        t = await at.inner_text("#a"); ok("athlète pendant l'effort : exercice affiché, aucun bouton REP / NO REP ni barre du bas", await at.locator("[data-r]").count() == 0 and await at.locator(".bas").count() == 0 and "compte pour toi" in t, t[:200])
        await co.wait_for_selector("[data-ro]", timeout=40000); t = await co.inner_text("#a"); ok("coach, fin du WOD : son retour par exercice", "Mon retour pour" in t and "Ce qui a posé problème" in t and "Ce que je propose" in t and await co.locator("[data-fq]").count() == 16, t[:300])
        await co.click("[data-ro='14']"); await co.click("[data-ra='15']"); ok("Envoyer attend le retour sur chaque exercice", await co.locator("[data-a=env]").is_disabled())
        await co.click("[data-fp=':0:A']"); await co.click("[data-fp=':0:P']"); await co.click("[data-fq=':0:5']"); await co.click("[data-fp=':1:0']"); await co.click("[data-fq=':1:2']")
        ok("retour complet : Envoyer disponible", not await co.locator("[data-a=env]").is_disabled() and await co.locator("[data-fp].on").count() == 3 and await co.locator("[data-fq].on").count() == 2)
        await co.click("[data-a=env]"); await co.wait_for_timeout(300); t = await co.inner_text("#a"); ok("coach : retour envoyé, l'athlète répond sur son téléphone (ou ici s'il n'en a pas)", "Retour envoyé à" in t and await co.locator("[data-a=avq]").count() == 1, t[:300])
        await at.wait_for_selector("[data-fv]", timeout=30000); t = await at.inner_text("#a"); ok("athlète : il reçoit le retour de son coach", "Le retour de" in t and "P · Placement, A · Amplitude" in t and "Revoir le placement" in t and "Monter d'un niveau" in t and "rien à signaler" in t, t[:400])
        ok("athlète : il doit répondre à chaque proposition", await at.locator("[data-a=avok]").is_disabled()); await at.click("[data-fv=':0:1']"); await at.click("[data-fv=':1:0']"); await at.click("[data-a=avok]"); await at.wait_for_timeout(300); ok("athlète : réponse envoyée", "Réponse envoyée" in await at.inner_text("#a"))
        await p.wait_for_function("Object.values(stLd().items).some(o=>o&&o.res&&o.res.duo&&o.res.duo.avis&&o.res.duo.avis.every(a=>a.ok!=null))", timeout=30000)
        R = await p.evaluate("Object.entries(stLd().items).filter(([k,o])=>k.startsWith('w|tel')&&o&&!o.del).map(([k,o])=>[o.noms,o.res.duo&&o.res.duo.avis,o.res.cpt.map(x=>[x.rep,x.no])])")
        ok("tablette : un seul résultat (celui de l'athlète, compté par le coach) avec le retour et les réponses", len(R) == 1 and "Inès" in R[0][0][0] and "Hugo" in R[0][0][1] and R[0][1] == [{"ex": R[0][1][0]["ex"], "pb": "PA", "pr": "Revoir le placement", "ok": 1}, {"ex": R[0][1][1]["ex"], "pb": "", "pr": "Monter d'un niveau", "ok": 0}] and R[0][2][0] == [3, 1], R)
        await co.wait_for_function("document.querySelector('#a').innerText.includes('La réponse de')", timeout=30000); t = await co.inner_text("#a"); ok("coach : il voit la réponse de l'athlète", "Accepté" in t and "Refusé" in t, t[:300])
        await p.evaluate("document.querySelectorAll('#ctDir').forEach(x=>x.style.display='none');aller('wodel')"); await p.wait_for_timeout(500); await p.evaluate("document.querySelector('[data-cn=coachs]').click()"); await p.wait_for_timeout(300); t = await p.inner_text("#calque")
        ok("enseignant : récapitulatif des retours des coachs", "Retours des coachs" in t and "Revoir le placement" in t and "Acceptée" in t and "Refusée" in t and "P · Placement, A · Amplitude" in t, t[:400])
        # un seul téléphone : le coach répond pour l'athlète sur le même écran
        await p.evaluate("fermer();CTD.ouvrir(" + (WOD % 1).replace("'Duo'", "'Solo'") + ",'TGT')"); un = await tel(b, "un")
        await un.goto(L); await un.locator("[data-me]", has_text="Tom").click(timeout=20000); await un.locator("[data-n]", has_text="Léa").click(); await un.wait_for_function("document.body.innerText.includes('Solo')&&document.querySelector('[data-a=dep]')", timeout=20000); await un.click("[data-a=dep]"); await un.wait_for_selector("[data-r='1']", timeout=20000); await un.click("[data-r='1']")
        await un.wait_for_selector("[data-ro]", timeout=40000); await un.click("[data-ro='12']"); await un.click("[data-ra='13']"); await un.click("[data-fp=':0:0']"); await un.click("[data-fq=':0:0']"); await un.click("[data-fp=':1:R']"); await un.click("[data-fq=':1:3']"); await un.click("[data-a=env]"); await un.click("[data-a=avq]"); await un.wait_for_selector("[data-fv]")
        t = await un.inner_text("#a"); ok("un seul téléphone : l'athlète répond sur le téléphone du coach", "à toi de répondre" in t and await un.locator("[data-a=avok]").is_disabled(), t[:300]); await un.click("[data-fv=':0:1']"); await un.click("[data-fv=':1:0']"); await un.click("[data-a=avok]")
        await p.wait_for_function("Object.values(stLd().items).some(o=>o&&o.noms&&/Léa/.test(o.noms[0])&&o.res&&o.res.duo&&o.res.duo.avis&&o.res.duo.avis[0].ok===1)", timeout=30000); ok("un seul téléphone : retour et réponse arrivés chez l'enseignant", True)
        # option désactivée : rien ne change
        await p.evaluate("CTD.ouvrir(" + (WOD % 0).replace("'Duo'", "'Sans'") + ",'TGT')"); await un.wait_for_function("document.body.innerText.includes('Sans')&&document.querySelector('[data-a=dep]')", timeout=25000); ok("option désactivée : aucune proposition publiée, pas de retour du coach", await p.evaluate("JSON.parse(localStorage.getItem('ct_tel')).C.pv") is None)
        # à deux sur un téléphone, en alternance : chacun est le coach de l'autre, retour et réponse sur le même écran
        await p.evaluate("CTD.ouvrir(Object.assign(nouvelleLecon(),{titre:'Alt',theme:'C',format:'intervalles',params:{travail:5,repos:5,tours:1},items:[{exId:'squat',niv:2,qte:0}],aff:Object.assign({},AF0,{avis:1})}),'TGT')"); await un.wait_for_function("document.body.innerText.includes('Alt')&&document.querySelector('[data-a=dep]')", timeout=25000)
        await un.click("[data-a=chn]"); await un.click("[data-a=duo]"); await un.locator("[data-b]", has_text="Léa").click(); await un.click("[data-a=dep]")
        for _ in range(40):
            if await un.locator("[data-rb]").count(): break
            if await un.locator("[data-r='1']").count(): await un.evaluate("(document.querySelector(\"[data-r='1']\")||{click(){}}).click()")
            await un.wait_for_timeout(1200)
        await un.wait_for_selector("[data-rb]", timeout=30000); t = await un.inner_text("#a")
        ok("alternance sur un téléphone : chacun est le coach de l'autre", t.count("est le coach de") == 2 and await un.locator("[data-fq]").count() == 16 and await un.locator("[data-a=env]").is_disabled(), t[:300])
        await un.click("[data-ra='13']"); await un.click("[data-rb='14']")
        for q in ("0", "1"):
            await un.click(f"[data-fp='{q}:0:0']"); await un.click(f"[data-fq='{q}:0:{q}']")
        ok("alternance : les réponses se donnent sur le même écran", await un.locator("[data-fv]").count() == 4 and await un.locator("[data-a=env]").is_disabled()); await un.click("[data-fv='0:0:1']"); await un.click("[data-fv='1:0:0']"); await un.click("[data-a=env]")
        await p.wait_for_function("Object.values(stLd().items).filter(o=>o&&o.wod&&o.wod.titre==='Alt'&&o.res&&o.res.duo&&o.res.duo.avis&&o.res.duo.avis[0].ok!=null).length===2", timeout=30000); ok("alternance : deux résultats, chacun avec le retour de son coach et sa réponse", True)
        ok("aucune erreur de script", not errs, errs)
        await b.close()
try: asyncio.run(main())
except Exception as ex:
    import traceback; traceback.print_exc(); res.append(("déroulement du test", False, str(ex)[:200]))
finally:
    srv.terminate(); gs.terminate()
    bad = [r for r in res if not r[1]]; print(f"\n{len(res)} contrôles, {len(bad)} échec(s)"); sys.exit(1 if bad else 0)
