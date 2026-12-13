# Lot du 29/11/2026 : choix de répartition sur tablette, temps de remédiation, carnet d'entraînement, noms masqués pour Claude,
# mise à jour bloquée pendant une leçon, inapte total / partiel. python3 t_lot29.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8843", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8843/eps-autonomie-numerique/"
async def main():
    out=[]; errs=[]
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width":1024,"height":768})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(1200)
        await p.goto(B+"badminton/"); await p.wait_for_timeout(5000)
        cls = await p.evaluate("typeof EPSD.demo.nom==='function'?EPSD.demo.nom():(EPSD.demo.nom||'DÉMO (fictive)')")
        # 1. leçon lancée : cadres ⚖ et 🎯 dans Leçon en cours
        await p.evaluate("(c)=>{EPSLC.ctl.start(c,'');}", cls); await p.wait_for_timeout(300)
        await p.evaluate("EPSLC.open('live')"); await p.wait_for_timeout(1200)
        try: await p.select_option("select[data-cls]", cls); await p.wait_for_timeout(600)
        except Exception as e: print("cls", cls, e)
        ok("Leçon en cours : cadre « Choix de répartition »", await p.locator("[data-repask]").count()==1)
        ok("Leçon en cours : cadre « Temps de remédiation »", await p.locator("[data-blgo]").count()==1)
        await p.evaluate("document.querySelector('[data-replock]').click();document.querySelector('[data-repask]').click()"); await p.wait_for_timeout(400)
        lv = await p.evaluate("(c)=>{var V=JSON.parse(localStorage.getItem('eps.live.badminton.v1')).items;return Object.values(V).filter(function(v){return v.cls===c})[0]}", cls)
        ok("demande posée sur la leçon (verrou)", lv and lv.get("rep") and lv["rep"]["lock"]==1, lv and lv.get("rep"))
        await p.evaluate("document.querySelector('[data-blgo]').click()"); await p.wait_for_timeout(400)
        lv = await p.evaluate("(c)=>{var V=JSON.parse(localStorage.getItem('eps.live.badminton.v1')).items;return Object.values(V).filter(function(v){return v.cls===c})[0]}", cls)
        ok("temps de remédiation lancé avec minuteur", lv.get("remt") and lv.get("tim"), lv.get("remt"))
        await p.evaluate("EPSLC.close&&EPSLC.close()")
        # 2. écran élève de répartition
        await p.evaluate("(c)=>{var V=JSON.parse(localStorage.getItem('eps.live.badminton.v1')).items,v=Object.values(V).filter(function(x){return x.cls===c})[0];EPSLC.repartition(v)}", cls); await p.wait_for_timeout(300)
        ok("répartition : description des attendus affichée", await p.locator("#lc-rep b").filter(has_text="AFL").count()>=2)
        await p.locator("#lc-rep [data-rn]").first.click(); await p.locator('#lc-rep [data-rc="6-2"]').click(); await p.wait_for_timeout(300)
        cc = await p.evaluate("JSON.parse(localStorage.getItem('eps.ccfcfg.v1')).items")
        it = [v for k,v in cc.items() if k.startswith("bad|") and isinstance(v, dict) and v.get("by")=="eleve"]
        ok("choix enregistré pour l'évaluation finale (6-2, élève, définitif)", it and it[0]["choix"]=="6-2" and it[0]["lock"]==1, it[:1])
        await p.locator("#lc-rep [data-rn]").first.click(); await p.wait_for_timeout(200)
        ok("choix définitif : plus modifiable par l'élève", await p.locator('#lc-rep [data-rc]').count()==0)
        await p.evaluate("document.getElementById('lc-rep').remove()")
        # 3. temps de remédiation côté élève
        await p.evaluate("(c)=>{var V=JSON.parse(localStorage.getItem('eps.live.badminton.v1')).items,v=Object.values(V).filter(function(x){return x.cls===c})[0];EPSLC.remediation(v)}", cls); await p.wait_for_timeout(300)
        nb = await p.evaluate("EPSLC.blocages().length"); ok("liste de blocages du badminton (paramètre)", nb >= 4, nb)
        await p.locator("#lc-bl [data-bn]").first.click(); await p.locator("#lc-bl [data-bp]").first.click(); await p.wait_for_timeout(200)
        ok("situation de remédiation affichée", "fond" in (await p.locator("#lc-bl .lc-pre").first.inner_text()))
        await p.locator('#lc-bl [data-br="2"]').click(); await p.wait_for_timeout(300)
        bl = await p.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.blocage.v1')).items)")
        ok("choix et résultat gardés (eps.blocage.v1)", bl and bl[0]["r"]==2 and bl[0]["app"]=="bad", bl[:1])
        await p.evaluate("document.getElementById('lc-bl').remove()")
        # 4. carnet d'entraînement
        nom = bl[0]["n"]
        await p.evaluate("(a)=>EPSLC.carnet({cls:a[0],nom:a[1]})", [cls, nom]); await p.wait_for_timeout(400)
        txt = await p.locator("#lc-cnt").inner_text()
        ok("carnet : parcours, remédiation, profil de joueur", "Mon parcours" in txt and "temps de remédiation" in txt and "profil" in txt.lower(), txt[:300])
        await p.evaluate("document.getElementById('lc-cnt').remove()")
        # 5. noms masqués pour Claude, remis au retour
        r = await p.evaluate("""(c)=>{var L=EPSL.items().filter(function(o){return o.nom===c})[0],P=EPSL.people(L),a=P[0],b2=P[1];
          var M=EPSD.masque(['Remarque : '+a.prenom+' a aidé '+b2.prenom+' ('+b2.nom.toUpperCase()+').'],a.full);
          var back=EPSD.demasque('Bravo, [Élève 1] a été aidé.',M.M);return {t:M.t[0],back:back,b:b2.prenom,a:a.prenom}}""", cls)
        ok("aucun prénom ni nom dans le texte envoyé", r["a"] not in r["t"] and r["b"] not in r["t"] and "[Prénom]" in r["t"], r["t"])
        ok("prénom remis dans la réponse", r["b"] in r["back"], r["back"])
        # 6. mise à jour automatique bloquée pendant une leçon
        await p.goto(B); await p.wait_for_timeout(1500)
        busy = await p.evaluate("(()=>{var k=Object.keys(localStorage).filter(function(x){return /^eps\\.live\\./.test(x)});return k.length})()")
        ok("leçon lancée enregistrée (mise à jour suspendue)", busy >= 1)
        # 7. inaptitude : choix total / partiel
        await p.evaluate("EPSD.manage()"); await p.wait_for_timeout(500); await p.click("#epsd-new"); await p.locator("[data-c]").first.click(); await p.locator("[data-n]").first.click(); await p.wait_for_timeout(200)
        await p.click('[data-ty="partiel"]'); await p.click("#epsd-save"); await p.wait_for_timeout(300)
        d = await p.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.disp.v1')||'{\"items\":{}}').items).filter(function(x){return x&&x.ty})")
        ok("inapte partiel enregistré", d and d[-1]["ty"]=="partiel", d[-1:] if d else d)
        ok("liste : « Inapte partiel » affiché", await p.locator("#epsd-w .epsd-tt", has_text="Inapte partiel").count()>=1)
        await b.close()
    srv.terminate(); ko=0
    for o in out: print(("OK " if o[1] else "ÉCHEC ")+o[0], *([o[2]] if o[2] is not None and not o[1] else [])); ko += not o[1]
    print("erreurs de page:", errs); sys.exit(1 if ko or errs else 0)
asyncio.run(main())
