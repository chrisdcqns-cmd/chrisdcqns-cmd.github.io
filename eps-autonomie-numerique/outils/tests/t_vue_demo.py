# 👁 Vue élève = classe fictive (demande de l'enseignant, 27/11/2026) : dans chaque appli, l'onglet « Vue élève » arrive sur la
# classe « DÉMO (fictive) », prête à être parcourue (leçon du jour, groupes, équipes), jamais sur une vraie classe ; la classe en
# cours de la tablette n'est pas modifiée ; la classe fictive n'est pas proposée aux élèves d'une tablette où elle n'est pas installée.
# python3 t_vue_demo.py <racine du dépôt> [dossier des captures]
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8857/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Tom ROUX", "Ines FAURE"]
LISTE = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
SEED = "try{" + LISTE + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
# tablette d'élèves : la liste fictive est là (partage, ou classe fictive installée sur cette tablette : « eps.demo.v1 ») ; les élèves ne la voient jamais
SEED_EL = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1},d1:{id:'d1',nom:'DÉMO (fictive)',el:['Léa Démo','Hugo Démo','Inès Démo','Tom Démo'],demo:1,man:1,u:2}},pend:{},since:0}));localStorage.setItem('eps.demo.v1',JSON.stringify({t:1}));}catch(e){}"
# appli, texte attendu dans la vue élève (l'élève peut avancer : groupe, équipe, leçon…)
APPS = [("escalade", "Forme ton groupe"), ("relais", "Leçon en cours"), ("volley", "quipe"), ("badminton", "groupe"), ("danse", "Groupe 1"), ("acrosport", "Mon enchaînement"),
        ("ccf", "Équipe 1"), ("crosstraining", "Qui es-tu"), ("basket", "Rouges"), ("handball", "Rouges"), ("ultimate", "Rouges"), ("step", "Qui est dans ton groupe"), ("biathlon", "Lancer une épreuve"), ("natation", "Observer un nageur"), ("tennistable", "Match libre")]
REEL = "JSON.stringify([localStorage.getItem('ccf.e'),localStorage.getItem('eps_bad_terrain'),localStorage.getItem('eps_volley_coach_v1'),((JSON.parse(localStorage.getItem('escalade.cf')||'{}').sea||{}).cl)||null,Object.keys(sessionStorage).filter(function(k){return (/^(step_|ct_|acro\\.class|eps\\.lcwho)/.test(k)||k==='bk_eq')&&(!/^(ct_classe|acro\\.class)$/.test(k)||/D[ÉE]MO/i.test(sessionStorage[k]))}).join(','),Object.keys(localStorage).filter(function(k){return /gate\\.last/.test(k)}).join(',')])"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for app, txt in APPS:
            c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
            p = await c.new_page(); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await p.goto(B + app + "/"); await p.wait_for_timeout(4000)
            dz = await p.evaluate("(function(){try{return JSON.parse(localStorage.getItem('danse_eps_v1')||localStorage.getItem('danse.v1')||'null')}catch(e){return null}})()") if app == "danse" else None
            await p.locator(".epst-nav [data-t='vue']").first.dispatch_event("click")
            F = []; t = ""
            for i in range(30):
                await p.wait_for_timeout(500); F = [x for x in p.frames if x != p.main_frame]
                if F:
                    try: t = await F[0].evaluate("document.body.innerText")
                    except Exception: t = ""
                    if txt in t and not await F[0].evaluate("!!document.querySelector('.epsg')"): break
            ban = await p.evaluate("((document.querySelector('.epst-vue .h')||{getAttribute:function(){return ''}}).getAttribute('aria-label')||'').toLowerCase()")  # bandeau réduit à un filet (29/11/2026)
            out.append((app + " : la vue élève arrive sur la classe fictive, prête (« " + txt + " »)", bool(F) and txt in t and ("DÉMO" in t or "Démo" in t or app in ("basket", "ultimate", "handball")), t[:160].replace("\n", " | ")))
            out.append((app + " : aucune vraie classe à l'écran, bandeau « classe fictive »", CL not in t and "classe fictive" in ban, (ban, CL in t)))
            r = json.loads(await p.evaluate(REEL))
            out.append((app + " : la classe en cours de la tablette n'est pas touchée", r == [None, None, None, None, "", ""], r))
            if SHOTS and app in ("escalade", "relais", "basket", "danse", "ccf"): await p.screenshot(path=os.path.join(SHOTS, "vue-demo-" + app + ".png"))
            if app == "danse":
                await p.wait_for_timeout(900); k = await p.evaluate("(function(){for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);try{var v=JSON.parse(localStorage.getItem(k));if(v&&Array.isArray(v.classes)&&v.classeId&&Array.isArray(v.criteres)){var c=v.classes.filter(function(x){return x.id===v.classeId})[0];return c?c.nom:''}}catch(e){}}return null})()")
                out.append(("danse : la classe en cours enregistrée reste une vraie classe", k is not None and "DÉMO" not in (k or "DÉMO"), k))
            await c.close()
        # tablette d'élèves (classe fictive installée ou reçue par le partage) : « Choisis ta classe » ne la propose jamais, rien à l'écran ne la nomme
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED_EL)
        for app, _ in APPS:
            p = await c.new_page(); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:200])); await p.goto(B + app + "/"); await p.wait_for_timeout(4500)
            g = await p.evaluate("(function(){var g=document.querySelector('.epsg');return g?[].map.call(g.querySelectorAll('[data-c]'),function(x){return x.innerText.replace(/\\s+/g,' ')}).join(' / '):null})()")
            t = await p.evaluate("document.body.innerText")
            out.append((app + " (tablette d'élèves) : la classe fictive n'est proposée nulle part", g is not None and (CL in g or app == "ccf") and "DÉMO" not in g and "DÉMO" not in t, (g, t[:200]))); await p.close()
        for page in ("", "espace/", "quiz/", "mon-bilan/", "boite/", "tactique/"):
            p = await c.new_page(); await p.goto(B + page); await p.wait_for_timeout(2500); t = await p.evaluate("document.body.innerText")
            out.append(((page or "accueil") + " (tablette d'élèves) : pas de classe fictive à l'écran", "DÉMO" not in t, t[:200])); await p.close()
        await c.close(); await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: ok = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok else 1)
