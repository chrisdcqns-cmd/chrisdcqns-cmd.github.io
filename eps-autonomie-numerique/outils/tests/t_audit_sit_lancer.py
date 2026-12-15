# 🎯 Lancer soi-même une situation, avec un aperçu pour l'enseignant (15/12/2026, enseignant en cours : « vérifie dans toutes les applications si j'ai
# bien le mode pour lancer moi-même les situations avec un aperçu pour moi, pour que je puisse lire les consignes »).
# Pour CHAQUE appli d'activité, leçon lancée avec une fiche de 3 situations, depuis l'onglet Suivi, au doigt :
#   1. la bande des étapes du Suivi propose « ▶ Situations » ;  2. elle liste les 3 situations de la fiche (vignettes) ;
#   3. un appui sur une vignette ouvre l'APERÇU pour l'enseignant, au-dessus de tout : titre, consigne lisible, critère de réussite, schéma (jamais une image cassée) ;
#   4. « 📤 Envoyer » l'envoie aux tablettes avec la consigne ;  5. la vignette passe à « envoyée ».
# Volley a ses propres étapes (window.epsPhasesOwn) : ligne du déroulé du Suivi → aperçu (#vsnm) → « 📤 Envoyer », l'étape ne change qu'à l'envoi.
# Orientation : pas de situations à envoyer une à une (la leçon passe par CO Course) : on vérifie seulement qu'elle n'en promet pas.
# python3 t_audit_sit_lancer.py <racine du dépôt> [appli,appli…]      (SHOTS=<dossier> : une capture de l'aperçu par appli)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH_DIR = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8875", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8875/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]
ALL = ["volley", "badminton", "basket", "handball", "ultimate", "biathlon", "natation", "tennistable", "escalade", "step", "acrosport", "danse", "crosstraining", "relais", "orientation"]
APPS = sys.argv[2].split(",") if len(sys.argv) > 2 else ALL
FICHE = {"id": "aud-1", "titre": "Leçon d'audit", "num": "4", "seq": "Audit", "but": "Tester le lancement", "statut": "ok", "u": 5, "sits": [
    {"t": "Situation A audit", "cons": "Consigne A : par deux, faire dix échanges sans erreur.", "crQ": "7 échanges réussis sur 10",
     "img": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='120'><rect width='240' height='120' fill='%23c9d6e8'/><circle cx='60' cy='60' r='24' fill='%23a4161a'/></svg>"},
    {"t": "Situation B audit", "cons": "Consigne B : un contre un, marquer cinq points.", "crQ": "5 points sur 8"},
    {"t": "Situation C audit", "cons": "Consigne C : jouer en trois temps obligatoires.", "crQ": "5 actions réussies"}]}
def seed(app):
    return ("try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
            "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));"
            "localStorage.setItem('acro.tpw','x');localStorage.setItem('orienrun.tpw','x');sessionStorage.setItem('tpw','eps');"   # accès enseignant propre à Acrosport et OrienRun
            "localStorage.setItem('eps.lecons." + app + ".v1',JSON.stringify({items:{'aud-1':" + json.dumps(FICHE) + "},pend:{},since:0}));window.EPS_VSV=true}catch(e){}")
async def faux(route):   # faux script de partage (Acrosport lit ses classes et ses groupes dessus)
    a = json.loads(route.request.post_data or "{}").get("action"); r = {"ok": True, "students": [], "groups": [], "observations": []}
    if a == "listClasses": r["classes"] = [{"nom": CL, "pyramides": 3, "reglages": {}}]
    if a in ("teacherDashboard", "listGroups"): r["groups"] = [{"key": "k1", "nom": "Cacahuète", "membres": ", ".join(NOMS[:3]), "slots": []}]
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(r), headers={"Access-Control-Allow-Origin": "*"})
async def tap(p, sel, txt=None, nth=0):
    loc = p.locator(sel + " >> visible=true")
    if txt is not None: loc = loc.filter(has_text=txt)
    for k in range(12):
        if await loc.count() > nth: break
        await p.wait_for_timeout(250)
    if await loc.count() <= nth: return False
    el = loc.nth(nth); await el.scroll_into_view_if_needed(); bb = await el.bounding_box()
    await p.touchscreen.tap(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); return True
async def shot(p, app):
    if SH_DIR: await p.screenshot(path=os.path.join(SH_DIR, "audit_%s.png" % app))
async def main():
    rows = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for app in APPS:
            r = {"app": app}; rows.append(r)
            try:
                c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 860}, has_touch=True); await c.add_init_script(seed(app)); await c.route("**/script.google.com/**", faux)
                p = await c.new_page(); p.set_default_timeout(8000); p.on("pageerror", lambda x, a=app: errs.append(a + " " + str(x)[:160])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
                await p.goto(B + app + "/"); await p.wait_for_timeout(4500)
                await p.evaluate("(function(){try{var C=window.epsSelectClass;if(C)C('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(700)
                r["api"] = await p.evaluate("typeof EPSLC==='object'&&!!EPSLC.ctl&&!!EPSLC.ctl.start")
                if not r["api"]: r["fin"] = "pas d'EPSLC"; await c.close(); continue
                if app == "orientation":
                    await p.evaluate("(function(){try{openProf()}catch(e){}})()"); await p.wait_for_timeout(2500)
                if app == "volley":   # deux équipes : sans équipe, le Suivi n'affiche que « Pas encore d'équipes »
                    await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*3,i*3+3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx')];save()})()""")
                if app != "relais": await p.evaluate("EPSLC.ctl.start('" + CL + "','aud-1')"); await p.wait_for_timeout(1200)
                for hide in ("lc-recap", "lc-launch"): await p.evaluate("(function(){var o=document.getElementById('%s');if(o)o.remove()})()" % hide)
                r["nav"] = await p.evaluate("(function(){try{if(window.EPST&&EPST.cur&&EPST.cur.go){EPST.cur.go('suivi');return 'go'}}catch(e){}return 'non'})()"); await p.wait_for_timeout(1500)
                if app == "acrosport":   # son écran de suivi demande d'abord la classe
                    if await tap(p, ".eps-1b [data-1p]"): await p.wait_for_timeout(400); await tap(p, "[data-ci]", CL); await p.wait_for_timeout(2500)
                if app == "relais":      # « Pas encore de leçon aujourd'hui » : choisir la fiche, puis ▶ Démarrer la leçon
                    await tap(p, "#lv-ctl button", "Leçon d'audit"); await p.wait_for_timeout(500); await tap(p, "#lv-ctl [data-lvc=start]"); await p.wait_for_timeout(1500)
                # --- Volley : ligne du déroulé → aperçu → envoi
                if app == "volley":
                    st = json.loads(await p.evaluate("JSON.stringify({strip:[].map.call(document.querySelectorAll('.dlst button'),function(x){return x.innerText.trim()})})"))
                    r["strip"] = st["strip"]; r["sit_tab"] = any("Situation" in x for x in st["strip"]); r["vign"] = len([x for x in st["strip"] if "Situation" in x])
                    await tap(p, ".dlst button", "Situation 1"); await p.wait_for_timeout(900)
                    pv = await p.evaluate("(function(){var m=document.getElementById('vsnm');if(!m)return null;var e=document.elementFromPoint(innerWidth/2,innerHeight/3);var im=[].slice.call(m.querySelectorAll('img'));return {txt:m.innerText,top:!!(e&&m.contains(e)),sent:!!((planOf(C())||{}).sn||{}).all,img:{n:im.length,ok:im.every(function(i){return i.complete&&i.naturalWidth>0})}}})()")
                    r["apercu"] = bool(pv and "Consigne A" in pv["txt"]); r["apercu_top"] = bool(pv and pv["top"]); r["crit"] = bool(pv and "7 échanges" in pv["txt"]); r["pas_encore_envoyee"] = bool(pv and not pv["sent"])
                    r["schema"] = bool(pv and pv["img"]["n"] >= 1 and pv["img"]["ok"])
                    await shot(p, app)
                    if pv:
                        await tap(p, "#vsnm [data-snsend]"); await p.wait_for_timeout(800)
                        r["envoi"] = await p.evaluate("(function(){try{var a=((planOf(C())||{}).sn||{}).all;return !!(a&&a.t==='Situation A audit'&&/Consigne A/.test(a.cons||''))}catch(e){return 'err '+e}})()")
                    await c.close(); continue
                strip = await p.evaluate("[].filter.call(document.querySelectorAll('.eps-phs [data-eps-ph]'),function(b){return b.offsetParent}).map(function(b){return b.getAttribute('data-eps-ph')+':'+b.innerText.replace(/\\s+/g,' ').trim()})")
                r["strip"] = strip; r["sit_tab"] = any(x.startswith("sit:") for x in strip)
                if not r["sit_tab"]:
                    await shot(p, app); await c.close(); continue
                # 1 bis) activités à terrains : panneau de droite + ligne qui cadence la leçon (15/12/2026)
                if app in ("basket", "handball", "ultimate", "tennistable"):
                    LV = "(function(){var v=JSON.parse(localStorage.getItem('eps.live.%s.v1')),x=Object.values(v.items).filter(function(z){return z.cls==='%s'})[0];return x})()" % (app, CL)
                    d = json.loads(await p.evaluate("JSON.stringify({aside:!!document.querySelector('.eps-sva-s .eps-phs [data-eps-ph]'),dl:[].map.call(document.querySelectorAll('.eps-dl-b button'),function(b){return b.innerText.replace(/\\s+/g,' ').trim()})})"))
                    r["aside"] = d["aside"]; r["dl"] = d["dl"]
                    await tap(p, ".eps-dl-b button", "Situation 2"); await p.wait_for_timeout(700)
                    ap = json.loads(await p.evaluate("JSON.stringify({m:(function(){var m=document.getElementById('lc-snm');return !!m&&/Consigne B/.test(m.innerText)})(),v:" + LV + "})"))
                    avant = ap["m"] and not (ap["v"].get("sn") or {}).get("all") and not ap["v"].get("part")
                    await tap(p, "#lc-snm [data-snsend]"); await p.wait_for_timeout(700)
                    ap2 = json.loads(await p.evaluate("JSON.stringify(" + LV + ")"))
                    envoi = ((ap2.get("sn") or {}).get("all") or {}).get("t") == "Situation B audit" and ap2.get("part") == "s1"
                    await tap(p, ".eps-dl-b button", "Échauffement"); await p.wait_for_timeout(500)
                    ap3 = json.loads(await p.evaluate("JSON.stringify(" + LV + ")"))
                    r["dbg"] = [avant, envoi, ap3.get("part")]
                    r["dl_ok"] = bool(r["aside"] and [x for x in r["dl"] if "Libre" not in x] == ["🔥 Échauffement", "🏃 Situation 1", "🏃 Situation 2", "🏃 Situation 3", "🏐 Match", "💬 Bilan"] and avant and envoi and ap3.get("part") == "ech")
                    r["dl_detail"] = [avant, envoi, ap3.get("part")]
                # 2) ▶ Situations → vignettes
                await tap(p, ".eps-phs [data-eps-ph='sit']"); await p.wait_for_timeout(900)
                vg = await p.evaluate("[].filter.call(document.querySelectorAll('[data-snv]'),function(b){return b.offsetParent&&b.dataset.snv!=='new'}).map(function(b){return b.querySelector('b')?b.querySelector('b').innerText:b.innerText.trim()})")
                r["vign"] = len(vg); r["vign_t"] = vg
                # 3) aperçu enseignant
                if vg:
                    await tap(p, "[data-snv]:not([data-snv='new'])", "Situation A"); await p.wait_for_timeout(700)
                    pv = await p.evaluate("(function(){var m=document.getElementById('lc-snm');if(!m)return null;var e=document.elementFromPoint(innerWidth/2,innerHeight/3);var im=[].slice.call(m.querySelectorAll('img'));return {txt:m.innerText,top:!!(e&&m.contains(e)),img:{n:im.length,ok:im.every(function(i){return i.complete&&i.naturalWidth>0})}}})()")
                    r["apercu"] = bool(pv and "Consigne A" in pv["txt"]); r["apercu_top"] = bool(pv and pv["top"]); r["crit"] = bool(pv and ("7 échanges" in pv["txt"]))
                    r["schema"] = bool(pv and pv["img"]["n"] >= 1 and pv["img"]["ok"])
                    await shot(p, app)
                    # 4) envoi
                    if pv:
                        await tap(p, "#lc-snm [data-snsend]"); await p.wait_for_timeout(600)
                        r["envoi"] = await p.evaluate("(function(){try{var V=JSON.parse(localStorage.getItem('eps.live.%s.v1')),v=Object.values(V.items).filter(function(x){return x.cls==='%s'})[0];return !!(v&&v.sn&&v.sn.all&&v.sn.all.t==='Situation A audit'&&/Consigne A/.test(v.sn.all.cons||''))}catch(e){return 'err'}})()" % (app, CL))
                        r["envoyee"] = await p.evaluate("[].some.call(document.querySelectorAll('[data-snv]'),function(b){return /envoy/i.test(b.innerText)&&/Situation A/.test(b.innerText)})")
                        if app in ("basket", "handball", "ultimate", "tennistable"):   # « 📤 Envoyer › » sur la ligne : envoi direct, sans aperçu ; « Ouvert aux élèves » replié
                            await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('.lc-snr'),function(x){return /Situation C/.test(x.textContent)})[0];if(b){var q=b.querySelector('[data-snq]');if(q)q.click()}})()"); await p.wait_for_timeout(700)
                            apq = json.loads(await p.evaluate("JSON.stringify(" + LV + ")"))
                            r["direct"] = ((apq.get("sn") or {}).get("all") or {}).get("t") == "Situation C audit" and not await p.evaluate("!!document.getElementById('lc-snm')")
                            r["oa"] = await p.evaluate("(function(){var d=document.querySelector('.eps-sva-s details.eps-oa');return !!d&&!d.open&&/Ouvert aux élèves/.test(d.innerText)})()")
                await c.close()
            except Exception as e:
                r["exc"] = str(e)[:200]
        await b.close()
    srv.terminate()
    print("=== RÉSULTAT")
    bad = []
    for r in rows:
        if r["app"] == "orientation":
            r["verdict"] = "non concernée (pas de situations à envoyer : la leçon passe par CO Course)" if not r.get("sit_tab") else "a le mode"
            print(json.dumps(r, ensure_ascii=False)); continue
        good = r.get("sit_tab") and r.get("vign", 0) >= 3 and r.get("apercu") and r.get("apercu_top") and r.get("crit") and r.get("schema") and r.get("envoi") is True and (r["app"] not in ("basket", "handball", "ultimate", "tennistable") or (r.get("dl_ok") and r.get("direct") and r.get("oa"))) and (r["app"] == "volley" or r.get("envoyee"))
        r["verdict"] = "OK" if good else "ÉCHEC"
        if not good: bad.append(r["app"])
        print(json.dumps(r, ensure_ascii=False))
    print("=== ERREURS DE PAGE:", errs[:12])
    print("=== BILAN :", "tout est bon (%d applis)" % len([x for x in rows if x["app"] != "orientation"]) if not bad else "À CORRIGER : " + ", ".join(bad))
    return not bad and not errs
try: sys.exit(0 if asyncio.run(main()) else 1)
finally: srv.terminate()
