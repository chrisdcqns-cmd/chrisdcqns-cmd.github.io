# 🏟 feuille de terrain (01/01/2027) : toute l'installation d'un groupe sur un écran (volley : tablette du coach ; autres applis : tablette attribuée à un groupe)
#   python3 outils/tests/t_feuille.py <racine du site> [appli,appli]      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, json, os
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; APPS = (sys.argv[2] if len(sys.argv) > 2 else "volley,danse,badminton,crosstraining,escalade,basket").split(","); SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8862", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8862/eps-autonomie-numerique/"; res = []; errs = []
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Emma BLANC", "Adam ROUX"]
LST = "localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:300], flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    for a in APPS:
        for (vw, vh) in ((1280, 800), (800, 1280), (390, 780)):
            o = f"{a} {vw} px"; c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh))
            if a == "volley":
                c.add_init_script("window.EPS_TR=1;"); g = c.new_page(); g.on("pageerror", lambda e: errs.append(o + " " + str(e)[:200])); g.goto(B + "volley/?vue=eleve"); g.wait_for_timeout(4200)
                g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(600)
                ok(o + " : un seul écran (prénoms, terrain, matériel, départ)", g.locator("#coach .tr-f .tr-j").count() > 1 and g.locator("#coTer button").count() and "Matériel" in g.inner_text("#coach") and g.locator("#coach .tr-go").is_visible())
                j0 = g.locator(".tr-j:not(.abs):not(.chef)").first; n0 = j0.locator("b").inner_text(); j0.click(); g.wait_for_timeout(200); ok(o + " : un appui = pas là", g.locator(f".tr-j.abs:has-text('{n0}')").count() == 1)
                g.locator(f".tr-j:has-text('{n0}')").click(); g.wait_for_timeout(200); ok(o + " : deuxième appui = de retour", g.locator(f".tr-j.abs:has-text('{n0}')").count() == 0)
                g.locator("text=Changer de coach").click(); g.locator(f".tr-j:has-text('{n0}')").click(); g.wait_for_timeout(200); ok(o + " : changer de coach", n0 in g.inner_text(".tr-fc") and g.locator(f".tr-j.chef:has-text('{n0}')").count() == 1)
                g.locator(".tr-go").click(); g.wait_for_timeout(300); ok(o + " : sans terrain on ne part pas", g.locator("#coach .tr-f").count() == 1)
                g.locator("#coTer button").nth(1).click(); g.wait_for_timeout(200)
                if SH: g.screenshot(path=f"{SH}fe-{a}-{vw}.png")
                ok(o + " : rien ne déborde", g.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.tr-j b')].every(e=>e.scrollWidth<=e.clientWidth+1)")); g.locator(".tr-go").click(); g.wait_for_timeout(600)
                ok(o + " : « On commence » ouvre la leçon", g.locator("#coach .tr-f").count() == 0 and g.locator("#coach .tk-bar").count() == 1, g.inner_text("#coach")[:200])
            else:
                K = f"eps.live.{a}.v1"; LEC = f"localStorage.setItem('eps.lecons.{a}.v1',JSON.stringify({{items:{{L1:{{id:'L1',titre:'Composer',num:'1',statut:'ok',u:1,sits:[{{t:'Le miroir'}}]}}}},pend:{{}}}}));"
                if vw == 1280:
                    t = b.new_context(service_workers="block", viewport=dict(width=1280, height=900)); t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');" + LST + LEC + "}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"); p = t.new_page(); p.goto(B + a + "/"); p.wait_for_timeout(3500)
                    p.evaluate("EPSLC.ctl.start('2GT6','L1')"); p.wait_for_timeout(300); p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND','Emma BLANC'],['Hugo LEROY','Jade MOREAU']]};v.gtab={tabA:0};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')" % K); live = p.evaluate("localStorage.getItem('%s')" % K); t.close()
                c.add_init_script("window.EPS_TR=1;try{" + LST + "localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.tuto.grp.v1','1');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);" % (K, json.dumps(live)) + LEC + "}}catch(e){}")
                g = c.new_page(); g.on("pageerror", lambda e: errs.append(o + " " + str(e)[:200])); g.goto(B + a + "/"); g.wait_for_timeout(5500); D = g.locator("#lc-coach")
                ok(o + " : feuille de terrain du groupe", D.count() == 1 and D.locator(".tr-j").count() == 4, g.inner_text("body")[:200])
                if not D.count(): c.close(); continue
                ok(o + " : deux élèves du même prénom se distinguent", D.locator(".tr-j:has-text('Emma D.')").count() == 1 and D.locator(".tr-j:has-text('Emma B.')").count() == 1, D.inner_text())
                D.locator(".tr-j:has-text('Noah')").click(); g.wait_for_timeout(200); ok(o + " : pas là, et dans l'appel commun", D.locator(".tr-j.abs:has-text('Noah')").count() == 1 and g.evaluate("EPSD.appel.absent('2GT6','Noah PETIT')"))
                D.locator("[data-chg]").click(); D.locator(".tr-j:has-text('Noah')").click(); g.wait_for_timeout(200); ok(o + " : coach choisi par le groupe, de nouveau présent", "Noah" in D.locator(".tr-fc").inner_text() and not g.evaluate("EPSD.appel.absent('2GT6','Noah PETIT')"), D.locator(".tr-fc").inner_text())
                if SH: g.screenshot(path=f"{SH}fe-{a}-{vw}.png")
                ok(o + " : rien ne déborde", g.evaluate("()=>{const d=document.getElementById('lc-coach');return d.scrollWidth<=d.clientWidth+1&&[...d.querySelectorAll('.tr-j b')].every(e=>e.scrollWidth<=e.clientWidth+1)}"))
                g.wait_for_timeout(2500); ok(o + " : l'écran ne bouge pas tout seul", D.count() == 1 and "Noah" in D.locator(".tr-fc").inner_text()); D.locator("[data-ok]").click(); g.wait_for_timeout(2500); ok(o + " : « On commence » ferme la feuille pour toute la leçon", D.count() == 0)
            c.close()
        if a == "volley": continue
        # une tablette pour tout le monde : les groupes du jour, un appui = tout le groupe, « ✓ Fini » rend la tablette au suivant ; une tablette par groupe non attribuée : le groupe reste
        for mode in ("partagees", "groupe", "avant"):
            if mode == "avant": # pas de groupes aujourd'hui : ceux de la dernière fois (historique commun) sont proposés
                mode = "partagees"; V9 = json.loads(live); [x.pop("grp", None) for x in V9["items"].values()]; live = json.dumps(V9); c0 = True
            else: c0 = False
            o = f"{a} ({'tablette pour tous' if mode == 'partagees' else 'une par groupe'})"; c = b.new_context(service_workers="block", viewport=dict(width=1180, height=740))
            PRM = "localStorage.setItem('eps.param.v1',JSON.stringify({items:{'%s|tablettes_mode':{id:'%s|tablettes_mode',v:'%s',u:5}},pend:{},since:0}));" % (a, a, mode)
            if c0: PRM += "localStorage.setItem('eps.grphist.v1',JSON.stringify({items:{h:{id:'h',app:'%s',cls:'2GT6',day:'2026-12-15',src:'equipes',g:[['Lina MARTIN','Noah PETIT'],['Hugo LEROY','Jade MOREAU']],at:Date.now()-9e8,u:1}},pend:{},since:0}));" % a; o += " sans groupes du jour"
            c.add_init_script("window.EPS_TR=1;try{" + LST + PRM + "localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabB',nom:'B'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);" % (K, json.dumps(live)) + LEC + "}}catch(e){}")
            g = c.new_page(); g.on("pageerror", lambda e: errs.append(o + " " + str(e)[:200])); g.goto(B + a + "/"); g.wait_for_timeout(4500); g.evaluate("(()=>{const b=document.querySelector('.epsg [data-c]');if(b)b.click()})()"); g.wait_for_timeout(2500)
            if not g.evaluate("!!document.querySelector('#lc-st [data-whog]')"): g.evaluate("(()=>{const v=EPSLC.liveFor('2GT6');if(v)v.open()})()"); g.wait_for_timeout(1500)
            if not g.evaluate("!!document.querySelector('#lc-st [data-whog]')"): print("   ", o, ": arrivée propre à l'appli"); c.close(); continue
            ok(o + " : les groupes du jour à toucher", g.locator("#lc-st [data-whog]").count() == 2)
            g.evaluate("document.querySelector('#lc-st [data-whog=\"1\"]').click()"); g.wait_for_timeout(500); m = g.evaluate("(document.querySelector('#lc-st .lc-moi')||{}).innerText||''"); ok(o + " : un appui = tout le groupe", "Hugo" in m and "Jade" in m, m)
            fi = g.evaluate("!!document.querySelector('#lc-st [data-fin]')"); own = g.evaluate("typeof window.epsSitDone==='function'"); ok(o + " : « Fini » seulement sur la tablette pour tous", fi == (mode == "partagees") or own, m)
            if fi and not own: g.evaluate("document.querySelector('#lc-st [data-fin]').click()"); g.wait_for_timeout(500); ok(o + " : la tablette revient aux groupes", g.evaluate("(()=>{const e=document.querySelector('#lc-st [data-whog]');return !!e&&e.getBoundingClientRect().height>0})()"))
            c.close()
    b.close()
srv.terminate(); ok("aucune erreur dans les pages", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
