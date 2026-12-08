# CO Course dans Course d'orientation (01/12/2026) : 📘 leçon (thème, bilan de pratique sans note) ou 📋 évaluation. python3 t_coeval_lecon.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
R=sys.argv[1]; PORT=8892
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
src=open(R+"/eps-autonomie-numerique/outils/tests/t_coeval_notes2.py",encoding="utf-8").read()
SEED=src[src.index('SEED="""')+8:src.index('"""',src.index('SEED="""')+8)].replace('C.solo=1; ','')
SEED=SEED.replace('LS.set("res",res);','LS.set("res",res); C.ev={id:"e1",k:"lecon",nom:"Leçon 3",date:Date.now()-7200e3,cls:[]}; C.mode="exo"; C.lecon={titre:"Choisir un itinéraire",reussite:"4 balises trouvées sur 4\\nmoins de 20 min"};')
async def fake(route):
    try: b=json.loads(route.request.post_data or "{}")
    except Exception: b={}
    a=b.get("action"); out={"ok":True}
    if a=="coeAllStates": out.update(states=[],now=int(time.time()*1000))
    elif a=="coeResults": out.update(rows=[],since=1)
    elif a=="coeSave": out["v"]="1"
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(out))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900})
    await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('coe.tpw',JSON.stringify('x'));localStorage.setItem('orienrun.tpw','x');sessionStorage.setItem('tpw','eps')}catch(e){}")
    await c.route("https://script.google.com/**",fake)
    errs=[]; p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:300]))
    await p.goto(B+"co-eval/?console=res"); await p.wait_for_timeout(3000); await p.evaluate(SEED); await p.wait_for_timeout(500)
    await p.goto(B+"orientation/"); await p.wait_for_timeout(3500)
    await p.evaluate("(function(){try{openProf()}catch(e){}})()"); await p.wait_for_timeout(3000)
    await p.evaluate("EPSTORI.go('seq')"); await p.wait_for_timeout(1500)
    await p.evaluate("coeLecon('note')"); await p.wait_for_timeout(4500); await p.screenshot(path=__import__("tempfile").gettempdir()+"/L1_bilan_lecon.png")
    f=[x for x in p.frames if "co-eval" in x.url][0]
    t=await f.evaluate("document.querySelector('#pv').innerText")
    ok("Bilan de la leçon" in t and "Choisir un itinéraire" in t and "sans note" in t and "AFL1" not in t,"bilan de la leçon : thème, retour sur la pratique, sans note ni AFL")
    ok("3 / 4" in t and "75 %" in t and "Parcours réussi sans erreur" in t,"résultat, réussite et balises de chaque élève")
    ok("📊 Bilan de la leçon" in await p.evaluate("[...document.querySelectorAll('[data-coe-tab]')].map(b=>b.textContent)"),"onglet « Bilan de la leçon » dans Course d'orientation")
    ok(await f.evaluate("coRel()")==0,"leçon : rien relevé dans le carnet de notes")
    await p.add_style_tag(content=".lc-ov.epst-dock{display:none!important}"); await p.evaluate("coeAct('newlec')"); await p.wait_for_timeout(1500); await p.screenshot(path=__import__("tempfile").gettempdir()+"/L2_nouvelle_lecon.png")
    await f.evaluate("document.querySelector('[data-nk=eval]').click()"); await p.wait_for_timeout(500); await p.screenshot(path=__import__("tempfile").gettempdir()+"/L3_nouvelle_eval.png")
    await f.evaluate("document.querySelector('[data-nk=lecon]').click()"); await p.wait_for_timeout(300)
    await f.fill("#neT","Orienter sa carte"); await f.click("#neOk"); await p.wait_for_timeout(2500)
    ev=await f.evaluate("[C.ev.k,C.mode,C.lecon.titre]"); ok(ev==["lecon","exo","Orienter sa carte"],"nouvelle leçon : type, mode élève et thème (%s)"%ev)
    await p.evaluate("coeAct('neweval')"); await p.wait_for_timeout(1200); await f.click("#neOk"); await p.wait_for_timeout(2500)
    ev=await f.evaluate("[C.ev.k,C.mode]"); ok(ev==["eval","eval"],"nouvelle évaluation (%s)"%ev)
    await f.evaluate("go('prof','note')"); await p.wait_for_timeout(800); ok("Proposition de note" in await f.evaluate("document.querySelector('#pv').innerText"),"évaluation : 🎓 Note (AFL)")
    # --- 📅 programmation : démarrage automatique (10 min avant l'heure) ---
    await f.evaluate("()=>{C.listes={[moi()]:{'2GT1':[['TEST','Alice'],['TEST','Bilal']]}};LS.set('conf',C)}")
    await p.evaluate("coeAct('proglec')"); await p.wait_for_timeout(1200)
    await f.click("[data-pc$='|2GT1']"); await p.wait_for_timeout(200)
    dh=await f.evaluate("(()=>{const d=new Date(Date.now()+5*60e3),z=n=>String(n).padStart(2,'0');return [d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()),z(d.getHours())+':'+z(d.getMinutes())]})()")
    await f.fill("#pgD",dh[0]); await f.fill("#pgH",dh[1]); await f.fill("#pgTh","Lire les lignes directrices"); await f.click("#pgOk"); await p.wait_for_timeout(600)
    ok(await f.evaluate("progL().length")==1,"leçon programmée enregistrée")
    await p.screenshot(path=__import__("tempfile").gettempdir()+"/P1_programmer.png"); await f.click("#pgX"); await p.wait_for_timeout(17000)
    ev=await f.evaluate("[C.ev.k,!!C.ev.pid,C.lecon.titre,C.ev.cls,progL().length]")
    ok(ev[0]=="lecon" and ev[1] and ev[2]=="Lire les lignes directrices" and ev[4]==0,"programmée : démarrée toute seule 10 min avant l'heure (%s)"%ev)
    ok(not errs,"aucune erreur "+str(errs[:2]))
    print(len(KO),"problème(s)")
    await b.close()
asyncio.run(main()); srv.terminate()
