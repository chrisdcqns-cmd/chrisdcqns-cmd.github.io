# 🎯 Acrosport : objectifs du jour par position du voltigeur (08/12/2026) : fiche (étape Thématiques), lancement, élèves (favoris), sans limite de figures, Suivi. Faux script.
# python3 t_acro_objectifs.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
GR={"g1":{"id":"g1","classe":CL,"name":"Groupe 1","members":NOMS[:3],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[]},"sessions":[],"online":{"classe":CL,"nom":"Groupe 1"},"token":"tk"}}
SEED=("try{if(!localStorage.getItem('seed')){localStorage.setItem('seed',1);localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
 "%s(function(){let h=5381;for(const ch of 'relais:1234')h=((h<<5)+h+ch.charCodeAt(0))|0;localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(String(h)))})();}}catch(e){}")
SRV={"reg":{"obsGrid":"ess"},"n":3,"data":None}; CALLS=[]
async def faux(route):
    b={}
    try: b=json.loads(route.request.post_data or "{}")
    except Exception: pass
    a=b.get("action"); CALLS.append(a); d=SRV["data"] or {}
    r={"ok":True,"groups":[],"students":[],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"protege":False,"pyramides":SRV["n"],"reglages":SRV["reg"]}]
    if a=="teacherSetClassSettings": SRV["reg"]=b["settings"]
    if a=="teacherSetLesson": SRV["n"]=b["n"]
    if a=="save": SRV["data"]=b["data"]; r["rev"]=1
    if a=="teacherDashboard": r["groups"]=[{"key":"k1","nom":"Groupe 1","membres":"Lina, Noah, Emma","slots":(d.get("current") or {}).get("slots",[])}]
    if a=="teacherProgress": r["groups"]=[{"key":"k1","nom":"Groupe 1","progress":d.get("progress")}]
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(r), headers={"Access-Control-Allow-Origin":"*"})
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8879/eps-autonomie-numerique/acrosport/"
    async def tab(seed,w=1280,h=800):
        c=await b.new_context(service_workers="block",viewport={"width":w,"height":h},has_touch=True); await c.add_init_script(SEED.replace("%s",seed)); await c.route("**/script.google.com/**",faux)
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250])); await p.goto(U); await p.wait_for_timeout(5000); return p
    T=await tab("localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x');")
    S=lambda p,n,f=False:p.screenshot(path="/tmp/obj_"+n+".png",full_page=f)
    await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(800)
    await T.evaluate("window.__ppMore=true;EPSLC.open('prep')"); await T.wait_for_timeout(1200); await S(T,"t0")
    await T.evaluate("document.querySelector('[data-ppnew]').click()"); await T.wait_for_timeout(700)
    await T.evaluate("document.querySelector('[data-pps=\"2\"]').click()"); await T.wait_for_timeout(500)
    await T.click("[data-ge='redresse|main']"); await T.wait_for_timeout(400)
    ok("rien de proposé d'office", await T.evaluate("Object.values(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items).find(x=>x.prep&&x.prep.th).prep.th.rev.length")==0)
    for x in ["[data-gn='redresse|1']"]*3+["[data-ge='equerre|rev']","[data-gn='equerre|1']","[data-ge='horiz|rev']","[data-gn='horiz|1']"]: await T.click(x); await T.wait_for_timeout(250)
    await T.click("[data-get='2']"); await T.wait_for_timeout(250); await T.click("[data-get='1']"); await T.wait_for_timeout(400); await S(T,"t1")
    f=await T.evaluate("(()=>{const l=Object.values(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items).find(x=>x.prep&&x.prep.th);return l&&{id:l.id,th:l.prep.th,but:l.but,titre:l.titre}})()")
    ok("fiche : redressée 4, équerre 2, horizontale 2, 1 ancienne thématique sur 2, sans limite", f and f["th"]=={"main":[{"t":"redresse","n":4}],"rev":[{"t":"equerre","n":2},{"t":"horiz","n":2}],"nr":1,"nb":0}, f)
    ok("titre et but écrits tout seuls", f and f["titre"]=="Position redressée" and "4 pyramides en position redressée" in f["but"], f)
    await T.evaluate("EPSLC.ctl.start('"+CL+"','"+f["id"]+"')"); await T.wait_for_timeout(3500); await S(T,"t2")
    R=SRV["reg"]; ok("lancement : objectif envoyé, autres réglages gardés", R.get("goals",{}).get("main") and R.get("libre") is True and R.get("obsGrid")=="ess" and R.get("theme")=="redresse", R)
    E=await tab("localStorage.setItem('acro.groups.v1',JSON.stringify("+json.dumps(GR)+"));")
    await E.evaluate("selectClass('"+CL+"');document.querySelectorAll('.epsg').forEach(x=>x.remove());G=groups.g1;openApp()"); await E.wait_for_timeout(1500); await S(E,"e1")
    ok("élève : objectif en tête de la vidéothèque", await E.evaluate("document.querySelectorAll('#tab-videos .goalP [data-gt]').length")==3)
    await E.click(".goalP [data-gt=equerre]"); await E.wait_for_timeout(500); ok("appui sur Équerre : figures à l'équerre", await E.evaluate("vFilter.t")=="equerre")
    for i in range(2):
        await E.evaluate("document.querySelectorAll('.fig [data-fav]')[%d].click()"%i); await E.wait_for_timeout(250); await E.evaluate("document.querySelector('.favPick [data-fp=\"%d\"]').click()"%(2+i)); await E.wait_for_timeout(300)
    await E.evaluate("document.querySelectorAll('.fig [data-fav]')[3].click()"); await E.wait_for_timeout(250); await E.evaluate("document.querySelector('.favPick [data-fp=\"1\"]').click()"); await E.wait_for_timeout(400); await S(E,"e2")
    ok("2 réalisées comptées, « M'intéresse » non ; partie « à revoir » réussie (et / ou)", await E.evaluate("[document.querySelector('.goalP [data-gt=equerre] em').textContent,document.querySelectorAll('.goalS.ok').length].join()")=="2/2,1")
    # favori d'une leçon passée : à revalider d'un appui
    await E.evaluate("(()=>{const f=FIGS.find(x=>x.t==='horiz');G.favs[f.id]={on:1,d:2,at:'2026-11-20T09:00:00Z'};persist();showTab('videos')})()"); await E.click(".goalP [data-gt=horiz]"); await E.wait_for_timeout(500); await S(E,"e3")
    ok("à revoir : favoris de la position, « validée aujourd'hui »", await E.evaluate("[curTab,document.querySelectorAll('.carnetI').length,!!document.querySelector('[data-cv]')].join()")=="carnet,1,true")
    await E.click("[data-cv]"); await E.wait_for_timeout(400); ok("revalidée : comptée", await E.evaluate("document.querySelector('#tab-carnet .goalP [data-gt=horiz] em').textContent")=="1/2")
    await E.evaluate("G.current.slots=FIGS.slice(0,14).map(f=>({parts:[{fig:f.id,roles:{}}]}));persist();showTab('routine')"); await E.wait_for_timeout(700); await S(E,"e4")
    ok("enchaînement sans limite : 14 figures + une case vide", await E.evaluate("[document.querySelectorAll('.slot').length,document.querySelectorAll('.slot.empty').length].join()")=="15,1")
    await E.evaluate("G.dirty=true;flushAll()"); await E.wait_for_timeout(1200)
    ok("envoi en ligne : compte du jour par position", ((SRV["data"] or {}).get("progress") or {}).get("fav",{}).get("c")=={"equerre":2,"horiz":1}, (SRV["data"] or {}).get("progress"))
    await T.evaluate("while(modalStack.length)closeModal();lessonDashboard()"); await T.wait_for_timeout(2000); await S(T,"t3")
    tx=await T.evaluate("document.querySelector('#dBody').innerText"); ok("Suivi : objectif par groupe", "Équerre 2/2" in tx and "Position redressée 0/4" in tx, tx[:400])
    await T.evaluate("document.querySelector('#dGoal').click()"); await T.wait_for_timeout(500); await S(T,"t4")
    await T.evaluate("document.querySelector('.sheet [data-gn=\"redresse|-1\"]').click()"); await T.evaluate("document.querySelector('[data-gok]').click()"); await T.wait_for_timeout(1500)
    await E.evaluate("showTab('videos');refreshClasses()"); await E.wait_for_timeout(1000); ok("objectif modifié pendant la leçon : reçu par le groupe", await E.evaluate("document.querySelector('.goalP [data-gt=redresse] em').textContent")=="0/3")
    M=await tab("localStorage.setItem('acro.groups.v1',JSON.stringify("+json.dumps(GR)+"));",390,800)
    await M.evaluate("selectClass('"+CL+"');document.querySelectorAll('.epsg').forEach(x=>x.remove());G=groups.g1;openApp()"); await M.wait_for_timeout(1500); await S(M,"m1"); ok("téléphone : rien ne dépasse", await M.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    SRV["reg"]={"obsGrid":"ess"}; await E.evaluate("refreshClasses()"); await E.wait_for_timeout(1000); ok("sans objectif ni réglage libre : fonctionnement d'avant", await E.evaluate("[!!document.querySelector('#tab-videos .goalP'),lessonN()].join()")=="false,3")
    V=await T.context.new_page(); V.on("pageerror",lambda x:errs.append("vue "+str(x)[:250])); await V.goto(U+"?vue=eleve"); await V.wait_for_timeout(6000); await S(V,"v1"); ok("👁 vue élève : objectif affiché au groupe fictif", await V.evaluate("!!document.querySelector('.goalP')"))
    await b.close()
  print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:500]) for o in out)); print("erreurs de page :",errs or "aucune"); return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
