# Espaces protégés par un mot de passe du script (02/12/2026, accord de l'enseignant pour les tester avec un faux script) :
#   - Course d'orientation : espace enseignant (sessionStorage « tpw »), onglets, Séquence, 📡 Suivi = CO Course dans le cadre, 📋 Évaluer ;
#   - Acrosport : 📡 Suivi = tableau de bord de la leçon (mot de passe « acro.tpw »), bandeau commun ▶ Lancer, 🙋 Appel · groupes, ⏹ Arrêter.
# Toute demande vers script.google.com est interceptée (réponses inventées) : rien ne part vers le vrai script.
# python3 t_or_acro_suivi.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8876", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8876/eps-autonomie-numerique/"; CL = "2GT1 TEST"; NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND"]
SEED = ("try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
        "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('orienrun.tpw','essai');localStorage.setItem('acro.tpw','essai');sessionStorage.setItem('tpw','essai');}catch(e){}")
CALLS = []
async def faux(route):
    req = route.request; body = {}
    try: body = json.loads(req.post_data or "{}")
    except Exception: pass
    a = body.get("action") or ""; CALLS.append(a or req.url[-40:]); res = {"ok": True}
    if a == "teacherDashboard": res.update({"groups": [{"nom": "Groupe 1", "membres": "Lina MARTIN, Noah PETIT", "slots": []}, {"nom": "Groupe 2", "membres": "Emma DURAND", "slots": []}], "observations": []})
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(res), headers={"Access-Control-Allow-Origin": "*"})
ACTS = "[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent}).map(function(b){return b.innerText.replace(/\\s+/g,' ').trim()}).join('|')"
ON = "(document.querySelector('.epst-nav button.on')||{dataset:{}}).dataset.t"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
        # 🧭 Course d'orientation
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("orientation " + str(x)[:200]))
        await p.goto(B + "orientation/"); await p.wait_for_timeout(5000); await p.evaluate("openProf()"); await p.wait_for_timeout(4000)
        nav = await p.evaluate("[].filter.call(document.querySelectorAll('.epst-nav button'),function(b){return b.offsetParent&&b.dataset.t}).map(function(b){return b.dataset.t}).join(' ')")
        ok("orientation : espace enseignant, onglets communs", (nav.startswith("seq suivi vue bib eval") or nav.startswith("seq cls bib eval suivi")), nav)
        a = await p.evaluate(ACTS)
        ok("orientation : Préparation = 🗂 Séquence (les fiches : Trame · Leçons · Situations), une seule Leçon du jour", "🗂 Séquence" in a and a.count("Leçon du jour") <= 1 and "Leçon en cours" not in a and "Pilotage" not in a, a)
        for t, mot in (("suivi", "Carte de la course"), ("eval", "Évaluation"), ("cls", "Listes d'élèves")):
            await p.click(".epst-nav [data-t='" + t + "']"); await p.wait_for_timeout(3500)
            fr = [f for f in p.frames if "co-eval" in f.url]; tx = (await fr[-1].evaluate("document.body.innerText")) if fr else ""
            ok("orientation : " + t + " actif et écran de CO Course affiché", await p.evaluate(ON) == t and mot in tx, (await p.evaluate(ON), tx[:120]))
        await p.close()
        # 🤸 Acrosport : 📡 Suivi
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("acrosport " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "acrosport/"); await p.wait_for_timeout(5500)
        await p.evaluate("(function(){try{epsSelectClass&&epsSelectClass('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(800)
        await p.click(".epst-nav [data-t='suivi']"); await p.wait_for_timeout(4000)
        d = await p.evaluate("(document.getElementById('dBody')||{}).innerText||''")
        ok("acrosport : 📡 Suivi = tableau de bord (groupes de la classe)", await p.evaluate(ON) == "suivi" and "Groupe 1" in d and "Groupe 2" in d, d[:160])
        bd = await p.evaluate("[].filter.call(document.querySelectorAll('[data-eps-llaunch],[data-eps-lpanel]'),function(b){return b.offsetParent}).map(function(b){return b.innerText}).join('|')")
        ok("acrosport : bandeau « 🙋 Appel · groupes » et « ▶ Lancer la leçon »", "Appel" in bd and "Lancer" in bd, bd)
        await p.evaluate("[].filter.call(document.querySelectorAll('[data-eps-llaunch]'),function(b){return b.offsetParent})[0].click()"); await p.wait_for_timeout(600)
        await p.click("#lc-launch [data-go]"); await p.wait_for_timeout(2500)
        st = await p.evaluate("EPSLC.ctl.state('" + CL + "')")
        bd = await p.evaluate("[].filter.call(document.querySelectorAll('[data-eps-lpanel],[data-eps-lstop]'),function(b){return b.offsetParent}).map(function(b){return b.innerText}).join('|')")
        ok("acrosport : leçon lancée depuis le Suivi, « ⏹ Arrêter » affiché", st["on"] and "Arrêter" in bd, (st.get("on"), bd))
        # 05/12/2026 : pendant la leçon, l'appel est l'onglet « 👥 Appel et groupes » du 📡 Suivi (plus de bouton « 🙋 Appel » dans le bandeau)
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('[data-ph],[data-phk],button'),function(b){return b.offsetParent&&/Appel et groupes/.test(b.innerText)})[0];if(b)b.click()})()"); await p.wait_for_timeout(1500)
        ap = await p.evaluate("(function(){var o=[].filter.call(document.querySelectorAll('.lc-ov'),function(o){return o.style.display!=='none'&&/Appel/.test(o.innerText)});return o.length?o[0].innerText:''})()")
        ok("acrosport : « 🙋 Appel » ouvre l'appel de la classe", "Appel" in ap and "Lina MARTIN" in ap, ap[:160])
        await p.evaluate("EPSLC.ctl.stop('" + CL + "')"); await p.wait_for_timeout(1200)
        ok("acrosport : ⏹ Arrêter → bilan avec « Noter la participation »", "Noter la participation" in await p.evaluate("(document.getElementById('lc-recap')||{}).innerText||''"))
        await p.close(); await b.close()
    ok("aucune demande n'est partie vers le vrai script (toutes interceptées)", len(CALLS) > 0, CALLS[:8])
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
