# Observables ↔ multicompteur (29/11/2026) : un observable écrit dans une leçon (indicateur coloré, critère quantitatif, indicateurs de performance)
# est relié au compteur de même sens ; sans compteur, il en reçoit un (fiche « 📈 Indicateurs de performance ») ; ce qui a été compté pour l'élève
# s'affiche dans sa situation et se reprend d'un appui. python3 t_obslien.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8845", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8845/eps-autonomie-numerique/"
async def main():
    out = []; errs = []
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(1000)
        await p.goto(B + "badminton/"); await p.wait_for_timeout(5000)
        T = "EPSLC._test"
        r = await p.evaluate(T + ".oBest('Fautes directes',['Point gagné : smash','Point perdu : faute directe'])"); ok("1 « Fautes directes » → « Point perdu : faute directe »", r == 1, r)
        r = await p.evaluate(T + ".oBest('Chutes ou démontages non contrôlés',['Démontage contrôlé','Chute'])"); ok("1b une négation ne se relie pas à son contraire", r == -1, r)
        r = await p.evaluate(T + ".oBest('Services réussis sur 10',['Service faute','Service réussi'])"); ok("1c pluriel et « sur 10 » ignorés", r == 1, r)
        await p.evaluate("""()=>{const T=EPSLC._test;T.put(T.KL,{id:'tob',app:'badminton',seq:'Essai',num:'1',titre:'Leçon essai',statut:'ok',cls:[],prog:[],indic:['Fautes directes'],
          sits:[{t:'Dégager',cons:'Renvoyer au fond.',ind:'Coups fond de court ; 4 ; 6'},{t:'Service',cons:'Servir.',crQ:'8 services réussis sur 10'}]});}""")
        f = await p.evaluate("(" + T + ".oFiches().filter(f=>f.id==='ix')[0]||{l:[]}).l"); ok("2 l'observable écrit dans la leçon reçoit son compteur", "Coups fond de court" in f, f)
        k = await p.evaluate("(" + T + ".oLink('Coups fond de court')||{}).t"); ok("2b lien automatique de la situation", k == "Coups fond de court", k)
        cls = await p.evaluate("EPSD.demo.nom?EPSD.demo.nom():'DÉMO (fictive)'") if False else "DÉMO (fictive)"
        nom = "Hugo Démo"
        await p.evaluate("""([c,n])=>{const T=EPSLC._test,d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
          T.put(T.KON,{id:'on-t1',k:'on',cls:c,day:day,n:n,by:'Léa',f:'📈 Indicateurs de performance',l:['Coups fond de court','Fautes directes'],c:[7,2],t:Date.now()});
          T.put(T.KON,{id:'on-t2',k:'on',cls:c,day:day,n:n,by:'Tom',f:'Service et retour de service',l:['Service réussi','Service faute'],c:[5,1],t:Date.now()});
          T.whoSet(c,[n]);T.showStudent(T.all(T.KL).filter(l=>l.id==='tob')[0],{cls:c,on:1},false);}""", [cls, str(nom)])
        await p.wait_for_timeout(800); await p.evaluate("document.querySelectorAll('.lc-st.pas').forEach(o=>o.classList.remove('pas'))")
        t0 = await p.evaluate("(document.querySelector('[data-oinfo=\"0\"]')||{}).innerText||''"); ok("3 situation : 7 comptés au multicompteur (observé par Léa)", "7 compté" in t0 and "Léa" in t0, t0)
        t1 = await p.evaluate("(document.querySelector('[data-oinfo=\"1\"]')||{}).innerText||''"); ok("3b critère quantitatif « 8 services réussis » : 5 comptés, proposition 🟠", "5 compté" in t1 and "🟠" in t1, t1)
        ti = await p.evaluate("(document.querySelector('[data-oind]')||{}).innerText||''"); ok("3c indicateurs de performance : Fautes directes 2", "Fautes directes" in ti and "2" in ti, ti)
        await p.locator('[data-oinfo="0"] [data-otake]').first.dispatch_event("click"); await p.wait_for_timeout(400)
        v = await p.evaluate("""([c,n])=>{const T=EPSLC._test;return T.all(T.KS).filter(x=>x.r&&x.r['tob:s0']!=null).map(x=>x.r['tob:s0'])}""", [cls, str(nom)])
        ok("4 « Reprendre » : 7 ≥ 6 → ✅ enregistré pour l'élève", v == [2], v)
        ok("5 aucune erreur de page", not errs, errs[:3])
        await b.close()
    for t, r, d in out: print(("OK " if r else "KO ") + t + ("" if r or d is None else "  → " + str(d)))
    return sum(1 for x in out if not x[1])
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
