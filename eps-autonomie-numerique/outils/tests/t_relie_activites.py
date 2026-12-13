# Audit « tout est relié » (01/12/2026) : dans chaque activité évaluée, des degrés posés sur la classe fictive arrivent
#   1) dans le relevé du carnet (eps.ref.v1, sn|…, note /20), 2) dans le carnet de notes de Suivi et compétences (une colonne par activité),
#   3) dans le Conseil de classe (« ce qui a été fait »), 4) dans les données du bulletin (EPSD.evalsOf), 5) dans le profil de compétences.
# python3 t_relie_activites.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8897", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8897/eps-autonomie-numerique/"
CL = "DÉMO (fictive)"
APPS = [("escalade", "esc"), ("relais", "rel"), ("volley", "vol"), ("badminton", "bad"), ("danse", "dan"), ("acrosport", "acro"), ("orientation", "ori"), ("crosstraining", "ct"), ("basket", "bk"), ("biathlon", "bia"), ("handball", "hb"), ("ultimate", "ult"), ("step", "step")]
POSE = """([cl,app])=>{['evvol','evdan'].forEach(function(f){try{if(typeof window[f]==='function')window[f]()}catch(e){}});
  var X=(window.EPSE_INST||[]).filter(function(x){return x&&x.A&&x.A.app===app})[0];if(!X)return 'pas d\\'évaluation';var A=X.A;
  var c=(A.classes()||[]).filter(function(z){return z.nom===cl})[0];if(!c)return 'classe fictive absente';if(!A.setDeg)return 'pas de setDeg';
  var go=function(){var G=(A.gridFor?A.gridFor(cl):A.grid())||{},C=(G.criteres||[]);if(!C.length)return 'grille vide';
  c.eleves.forEach(function(E,i){C.forEach(function(cr,j){try{A.setDeg(cr,E,(i+j)%4)}catch(e){}})});return 0};var r0=A.withClass?A.withClass(cl,go):go();if(r0)return r0;try{if(A.sesDone)A.sesDone()}catch(e){}
  return c.eleves.length}"""
async def main():
    out = []; errs = []; R = {}
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1500, "height": 900}); await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        for d, a in APPS:
            await p.goto(B + d + "/"); await p.wait_for_timeout(5500)
            n = await p.evaluate(POSE, [CL, a]); await p.wait_for_timeout(500)
            sn = await p.evaluate("([cl,a])=>{if(!window.EPSREF)return 'pas de EPSREF';EPSREF.snap();var L=EPSREF.all('sn').filter(function(s){return s.app===a&&EPSREF.ck(s.cls)===EPSREF.ck(cl)});return L.map(function(s){return [s.id,Object.values(s.el).filter(function(o){return o.nt!=null}).length]})}", [CL, a])
            R[a] = sn
            ok(d + " : degrés posés (" + str(n) + " élèves) → relevé du carnet avec des notes", isinstance(n, int) and isinstance(sn, list) and any(x[1] > 0 for x in sn), [n, sn])
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2500)
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(1200)
        cols = await p.evaluate("()=>[].map.call(document.querySelectorAll('th[data-evc]'),function(t){return t.dataset.evc}).filter(function(x){return /^f\\|/.test(x)})")
        for d, a in APPS:
            ok("carnet de notes : colonne d'évaluation finale de " + d, any(x.split("|")[1] == a for x in cols), cols)
        await p.click("[data-t=cc]"); await p.wait_for_timeout(1000)
        fait = await p.evaluate("()=>{var t=document.querySelector('td.ap-f');return t?t.textContent:''}")
        print("   conseil, ce qui a été fait (1er élève) :", fait[:300])
        ok("conseil de classe : les activités évaluées apparaissent", sum(1 for n in ["Escalade", "Relais", "Volley", "Badminton", "Danse", "Acrosport", "OrienRun", "Cross", "Basket", "Step"] if n in fait) >= 8, fait)
        bu = await p.evaluate("(cl)=>{var o=EPSL.items().filter(function(x){return x.nom===cl})[0],n=EPSL.people(o)[1];var p=EPSREF.profil(EPSREF.nk(n.full||((n.prenom||'')+' '+(n.nom||''))),{an:EPSREF.annee()});return {ev:EPSD.evalsOf(n.full||((n.prenom||'')+' '+(n.nom||'')),cl).map(function(e){return e.app}),acts:p&&p.acts?p.acts.length:(p?Object.keys(p).join(','):null)}}", CL)
        print("   bulletin / profil :", bu)
        ok("bulletin : Relais lu aussi", bu and "Relais Vitesse" in bu["ev"], bu)
        ok("profil de compétences : plusieurs activités", bu and bu["acts"] and (isinstance(bu["acts"], int) and bu["acts"] >= 5), bu)
        ok("aucune erreur JavaScript", not errs, errs)
        await b.close()
    srv.terminate()
    print(f"{sum(out)} / {len(out)}"); sys.exit(0 if all(out) else 1)
asyncio.run(main())
