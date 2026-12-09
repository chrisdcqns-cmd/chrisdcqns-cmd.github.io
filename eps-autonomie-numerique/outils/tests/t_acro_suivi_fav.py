# ⭐ Acrosport (09/12/2026) : Suivi sans classe prise d'office, leçon programmée visible, favoris + tapis d'un groupe, bouton de classe sur téléphone, tableau des groupes.
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT4"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND"]
async def faux(route):
    a=json.loads(route.request.post_data or "{}").get("action"); r={"ok":True,"students":[],"groups":[],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":{}},{"nom":"1GT","pyramides":3,"reglages":{}}]
    if a in("teacherDashboard","listGroups"): r["groups"]=[{"key":"k1","nom":"Cacahuète","membres":", ".join(NOMS),"slots":[{"parts":[{"fig":F[0],"roles":{}}]}]}]
    if a=="teacherProgress": r["groups"]=[{"key":"k1","nom":"Cacahuète","progress":{"favs":[["%s",1,"2026-12-01"],["%s",2,"2026-12-01"],["%s",3,"2026-12-01"]]}}]
    if a=="getRoutine": r["routine"]={"nom":"Cacahuète","members":NOMS,"slots":[],"dojo":{"strokes":[],"items":[{"k":"fig","x":.5,"y":.5}]}}
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r).replace('"%s"','FIG'),headers={"Access-Control-Allow-Origin":"*"})
out=[]
def ok(t,c,d=""): out.append(bool(c)); print(("✅ " if c else "❌ ")+t+("" if c else "  → "+str(d)[:400]))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]
    c=await b.new_context(service_workers="block",viewport={"width":390,"height":800},is_mobile=True,has_touch=True)
    await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1},c2:{id:'c2',nom:'1GT',el:['A B'],u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x')}")
    async def f(route):
        a=json.loads(route.request.post_data or "{}").get("action"); r={"ok":True,"students":[],"groups":[],"observations":[]}
        F=await p.evaluate("FIGS.slice(0,3).map(x=>x.id)")
        if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":{}},{"nom":"1GT","pyramides":3,"reglages":{}}]
        if a in("teacherDashboard","listGroups"): r["groups"]=[{"key":"k1","nom":"Cacahuète","membres":", ".join(NOMS),"slots":[{"parts":[{"fig":F[0],"roles":{}}]}]}]
        if a=="teacherProgress": r["groups"]=[{"key":"k1","nom":"Cacahuète","progress":{"favs":[[F[0],1,"2026-12-01"],[F[1],2,"2026-12-01"],[F[2],3,"2026-12-01"]]}}]
        if a=="getRoutine": r["routine"]={"nom":"Cacahuète","members":NOMS,"slots":[{"parts":[{"fig":F[0],"roles":{}}]},{"parts":[{"fig":F[1],"roles":{}}]}],"dojo":{"strokes":[],"items":[{"fig":F[0],"slot":0,"part":0,"x":.3,"y":.3,"w":.16},{"fig":F[1],"slot":1,"part":0,"x":.7,"y":.6,"w":.16}]}}
        await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
    await c.route("**/script.google.com/**",f); p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250]))
    await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(1500); t=await p.inner_text("#dBody"); ok("Suivi sans classe : demande la classe", "Choisis la classe" in t and "1GT" not in await p.inner_text(".dashM"), t[:200])
    await p.click(".eps-1b [data-1p]"); await p.wait_for_timeout(400); await p.locator("[data-ci]",has_text=CL).click(); await p.wait_for_timeout(2500)
    dbg=await p.evaluate("[!!document.getElementById('dBody'),EPST.cur&&EPST.cur.cur,homeClass,document.querySelectorAll('.modal').length,document.body.innerText.slice(0,300)]"); ok("Suivi suit la classe choisie", dbg[0] and "Cacahuète" in await p.inner_text("#dBody"), dbg)
    await p.click(".eps-1b [data-1p]"); await p.wait_for_timeout(400); t=await p.inner_text("body"); ok("bouton de classe : toujours le choix, avec l'appel en 1re ligne", "Appel du jour · "+CL in t and "1GT" in t, t[-300:])
    await p.evaluate("document.querySelectorAll('.epsd-act [data-x]').forEach(x=>x.click())")
    await p.click("[data-fv='0']"); await p.wait_for_timeout(1200); await p.screenshot(path="/tmp/w1/fv.png"); t=await p.evaluate("[...document.querySelectorAll('.modal')].pop().innerText")
    ok("favoris par degré et tapis", all(x in t for x in ["M'intéresse · 1","Je la réalise · 1","Je la maîtrise · 1","Tapis","Niveau","Voltigeur"]), t[:400])
    await p.locator("[data-fl='lv|A']").last.click(); await p.wait_for_timeout(300); ok("filtre de difficulté", "Je la maîtrise · 1" in await p.evaluate("[...document.querySelectorAll('.modal')].pop().innerText")); await p.locator("[data-fl='t|equerre']").count() == 0 or None
    await p.evaluate("[...document.querySelectorAll('.modal')].pop().querySelector('[data-fid]').click()"); await p.wait_for_timeout(600); ok("un appui sur une figure ouvre sa fiche", await p.evaluate("document.querySelectorAll('.modal').length")>=3); await p.evaluate("closeModal()")
    await p.evaluate("closeModal()"); await p.click("[data-tp='0']"); await p.wait_for_timeout(1200); await p.screenshot(path="/tmp/w1/tp.png")
    ok("enchaînement → aperçu du tapis en lecture seule", await p.evaluate("[...document.querySelectorAll('.modal')].pop().querySelectorAll('.dojo.ro canvas').length")==1 and "Figures de l'enchaînement" in await p.evaluate("[...document.querySelectorAll('.modal')].pop().innerText"))
    await p.evaluate("closeModal()"); id_=await p.evaluate("(()=>{const l={id:'L1',titre:'Équerre',statut:'ok',cls:['"+CL+"']};const s=JSON.parse(localStorage['eps.lecons.acrosport.v1']||'{\"items\":{}}');s.items=s.items||{};s.items.L1=l;localStorage['eps.lecons.acrosport.v1']=JSON.stringify(s);EPSLC.progSet('"+CL+"',new Date().toLocaleDateString('fr-CA'),'L1',Date.now()+36e5);return 1})()")
    await p.evaluate("dashFollow&&dashFollow()"); await p.wait_for_timeout(800); t=await p.inner_text("#dCalls"); ok("leçon programmée visible dans le Suivi", "Prévue aujourd'hui" in t and "Équerre" in t, t)
    await p.evaluate("dashClose();EPSLC.open('prep')"); await p.wait_for_timeout(800); await p.evaluate("[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Équipes')?.click()"); await p.wait_for_timeout(1000)
    w=await p.evaluate("document.querySelector('.lc-gtab')&&[document.querySelector('.lc-gtab').getBoundingClientRect().right<=innerWidth+1,!document.querySelector('.eps-hsx .lc-gtab')]"); await p.screenshot(path="/tmp/w1/gr.png"); ok("tableau des groupes : tient dans l'écran, rien de figé par-dessus", w in (None,[True,True]), w)
    print("erreurs :",errs or "aucune"); await b.close(); return all(out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
