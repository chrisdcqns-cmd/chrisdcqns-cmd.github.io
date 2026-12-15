# 🎯 Acrosport : « 🎯 ＋ Thématique » dans la fiche de leçon (15/12/2026), à côté de « ＋ Ajouter une situation ». Faux script.
# python3 t_acro_fiche_thema.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8881", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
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
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8881/eps-autonomie-numerique/acrosport/"
    c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900},has_touch=True); await c.add_init_script(SEED.replace("%s","localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x');")); await c.route("**/script.google.com/**",faux)
    T=await c.new_page(); T.on("pageerror",lambda x:errs.append(str(x)[:250])); await T.goto(U); await T.wait_for_timeout(5000)
    await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(800)
    await T.evaluate("window.__ppMore=true;EPSLC.open('prep')"); await T.wait_for_timeout(1200)
    await T.evaluate("document.querySelector('[data-ppnew]').click()"); await T.wait_for_timeout(700)
    await T.evaluate("document.querySelector('[data-pps=\"2\"]').click()"); await T.wait_for_timeout(500)
    await T.evaluate("document.querySelector('[data-ppedit]').click()"); await T.wait_for_timeout(900)
    await T.screenshot(path="/tmp/ft_0.png",full_page=True)
    ok("fiche : boutons « Ajouter une situation » et « Thématique »", await T.evaluate("!!document.querySelector('[data-addsit]')&&!!document.querySelector('[data-addth]')"))
    ok("pas de thématique avant d'ouvrir", await T.evaluate("!document.querySelector('[data-thbox]')"))
    await T.evaluate("document.querySelector('[data-f=titre]').value='Voltigeur à l\\'ATR';document.querySelector('[data-f=titre]').dispatchEvent(new Event('input',{bubbles:true}))")
    await T.evaluate("document.querySelector('[data-addth]').click()"); await T.wait_for_timeout(500)
    ok("éditeur de thématique ouvert, bouton masqué", await T.evaluate("!!document.querySelector('[data-thbox] [data-ge]')&&!document.querySelector('[data-addth]')"))
    await T.click("[data-thbox] [data-ge='atr|main']"); await T.wait_for_timeout(300)
    await T.click("[data-thbox] [data-ge='equerre|rev']"); await T.wait_for_timeout(300)
    await T.click("[data-thbox] [data-gn='equerre|1']"); await T.wait_for_timeout(300)
    await T.screenshot(path="/tmp/ft_1.png",full_page=True)
    f=await T.evaluate("(()=>{const l=Object.values(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items).find(x=>x.prep&&x.prep.th);return l&&{th:l.prep.th,titre:l.titre,sits:(l.sits||[]).length}})()")
    ok("enregistré dans la fiche : ATR du jour, équerre à revoir (2)", f and f["th"]["main"]==[{"t":"atr","n":1}] and f["th"]["rev"]==[{"t":"equerre","n":2}], f)
    ok("titre saisi gardé", f and f["titre"]=="Voltigeur à l'ATR", f)
    await T.evaluate("document.querySelector('[data-addsit]').click()"); await T.wait_for_timeout(500)
    ok("situation ajoutée en plus, thématique gardée", await T.evaluate("document.querySelectorAll('[data-s]').length>0&&!!document.querySelector('[data-thbox] [data-ge]')"))
    await T.evaluate("document.querySelector('[data-thdel]').click()"); await T.wait_for_timeout(500)
    ok("retirer : thématique effacée, bouton revenu", await T.evaluate("!document.querySelector('[data-thbox]')&&!!document.querySelector('[data-addth]')&&!Object.values(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items).some(x=>x.prep&&x.prep.th)"))
    ok("aucune erreur de page", not errs, errs)
    await b.close()
  for t,c,d in out: print(("✅" if c else "❌"),t,("" if c else d))
  srv.terminate(); sys.exit(0 if all(c for _,c,_ in out) else 1)
asyncio.run(main())
