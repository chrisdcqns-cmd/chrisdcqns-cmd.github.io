# 👀 Acrosport : observation de bout en bout, deux tablettes (08/12/2026). Faux script qui garde les groupes et les observations comme Code.gs.
# python3 t_acro_observation.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; N={"Groupe 1":["Lina MARTIN","Noah PETIT","Emma DURAND"],"Groupe 2":["Hugo LEROY","Zoé ROUX","Tom BLANC"]}
def g(i): n="Groupe %d"%i; return {"g%d"%i:{"id":"g%d"%i,"classe":CL,"name":n,"members":N[n],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[]},"sessions":[],"online":{"classe":CL,"nom":n},"token":"tk"}}
DB={n:{"members":m,"current":{"slots":[]}} for n,m in N.items()}; OBS=[]; REG={"libre":True}; NET=[True]
async def faux(route):
    if not NET[0]: return await route.abort()
    b=json.loads(route.request.post_data or "{}"); a=b.get("action"); r={"ok":True,"students":[],"groups":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"protege":False,"pyramides":3,"reglages":REG}]
    if a=="listGroups": r["groups"]=[{"nom":n,"membres":", ".join(m)} for n,m in N.items()]
    if a=="save": DB[b["nom"]]=b["data"]; r["rev"]=1
    if a=="getRoutine": d=DB[b["nom"]]; c=d.get("current") or {}; r["routine"]={"nom":b["nom"],"classe":CL,"members":d["members"],"slots":c.get("slots") or [],"mats":[],"dojo":c.get("dojo")}
    if a=="saveObservation": OBS[:]=[o for o in OBS if o["id"]!=b["obs"]["id"]]+[b["obs"]]
    if a=="myObservations": r["observations"]=[{"resume":{},"data":o} for o in OBS if b["nom"] in (o["observed"]["nom"],o["observerGroup"]["nom"])]; r["ov"]={}; r["ovAt"]=""
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]
    async def tab(i,w=1280,h=800):
        c=await b.new_context(service_workers="block",viewport={"width":w,"height":h},has_touch=True)
        await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(sum(N.values(),[]))+",u:1}},pend:{},since:0}));localStorage.setItem('acro.groups.v1',JSON.stringify("+json.dumps(g(i))+"))}")
        await c.route("**/script.google.com/**",faux); p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250])); await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
        await p.evaluate("selectClass('"+CL+"');document.querySelectorAll('.epsg').forEach(x=>x.remove());G=groups.g%d;openApp()"%i); await p.wait_for_timeout(1200); return p
    A=await tab(1); B=await tab(2); S=lambda p,n:p.screenshot(path="/tmp/ob_"+n+".png")
    fav=lambda k:B.evaluate("(async()=>{favSet(FIGS.filter(f=>f.t==='redresse'&&f.f==='trio')[%d].id,2);G.dirty=true;await flushAll()})()"%k)
    await A.click(".tab[data-tab=obs]"); await A.wait_for_timeout(1000)
    ok("groupe observé : boutons, sans son propre groupe", await A.evaluate("[...document.querySelectorAll('[data-og]')].map(x=>x.textContent).join()")=="Groupe 2")
    await A.click("[data-og='0']"); await A.wait_for_timeout(800); ok("groupe sans pyramide : message clair", "pas encore de pyramide" in await A.inner_text("#tab-obs"))
    await fav(0); await B.wait_for_timeout(50); await fav(1)
    await A.click("#routineRefresh"); await A.wait_for_timeout(800); await S(A,"1")
    ok("favoris du jour observables, une pyramide à la fois", await A.evaluate("[document.querySelectorAll('.obsStrip [data-ofi]').length,document.querySelectorAll('#tab-obs .figObs').length].join()")=="3,1")
    await A.click("[data-obsr='Lina MARTIN']"); await A.click("[data-ofi='1']"); await A.wait_for_timeout(300)
    n=await A.evaluate("(()=>{const L=[...document.querySelectorAll('.figObs .mark[data-k]')];L.forEach(x=>{x.click();x.click();x.click()});return L.length})()")
    await A.click("[data-pareur='1'][data-pn='Hugo LEROY']"); await A.wait_for_timeout(300)
    await A.evaluate("[...document.querySelectorAll('[data-moment]')].find(x=>x.dataset.moment==='Figure 2').click()"); await A.evaluate("document.querySelector('[data-err]').click()"); await A.wait_for_timeout(300); await S(A,"2")
    f2=await A.evaluate("draft().routine.slots[1].parts[0].fig")
    # le groupe 2 pose cette même pyramide en 1re figure de son enchaînement : les notes doivent la suivre
    await B.evaluate("(async()=>{G.current.slots=[{parts:[{fig:%s,roles:{}}]}];persist();G.dirty=true;await flushAll()})()"%json.dumps(f2)); await A.click("#routineRefresh"); await A.wait_for_timeout(800)
    r=await A.evaluate("(()=>{const o=draft();return [o.routine.slots.length,o.routine.slots[0].parts[0].fig===%s,Object.keys(o.marks).filter(k=>k.startsWith('f0p')).length,o.pareur[0],o.safety[0].moment]})()"%json.dumps(f2))
    ok("↻ Actualiser : notes, pareur et erreur suivent leur pyramide", r==[2,True,n,"Hugo LEROY","Figure 1"], (r,n))
    await A.click("#saveBtn"); await A.wait_for_timeout(1200); await S(A,"3")
    ok("enregistrée et envoyée en ligne", len(OBS)==1 and "enregistrée en ligne" in await A.inner_text("#modalRoot"), len(OBS)); await A.evaluate("closeModal()")
    await B.click(".tab[data-tab=obs]"); await B.wait_for_timeout(1200); ok("le groupe observé la reçoit", await B.evaluate("document.querySelectorAll('#tab-obs .obsLine').length")==1)
    await B.click("#tab-obs [data-view='0']"); await B.wait_for_timeout(500); await S(B,"4"); ok("détail : seulement la pyramide notée", await B.evaluate("document.querySelectorAll('.sheet .figObs').length")==1)
    # hors connexion puis retour
    NET[0]=False; await A.click("#obsNew"); await A.wait_for_timeout(300); await A.evaluate("(document.querySelector('[data-ok]')||{click(){}}).click()"); await A.wait_for_timeout(300)
    await A.evaluate("G.obsDraft=Object.assign(newDraft(),{observers:['Noah PETIT'],observed:{classe:G.classe,nom:'Groupe 2'},routine:G.obsLog[0].routine,marks:{'f0p0|V|maintien':3}});renderObs();saveObservation()"); await A.wait_for_timeout(2500)
    w=len(OBS); NET[0]=True; await A.evaluate("closeModal();flushAll()"); await A.wait_for_timeout(1500); ok("sans réseau : gardée, puis envoyée toute seule", w==1 and len(OBS)==2,(w,len(OBS)))
    M=await tab(1,390,800); await M.click(".tab[data-tab=obs]"); await M.wait_for_timeout(800); await M.click("[data-og='0']"); await M.wait_for_timeout(900); await M.screenshot(path="/tmp/ob_m.png",full_page=True); ok("téléphone : rien ne dépasse", await M.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    await b.close()
  print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:400]) for o in out)); print("erreurs de page :",errs or "aucune"); return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
