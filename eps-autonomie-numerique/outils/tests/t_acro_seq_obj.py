# 🎯 Acrosport : l'objectif par thématique (l.prep.th) s'affiche dans l'onglet 🗂 Séquence (liste des leçons et trame), 16/12/2026.
# python3 t_acro_seq_obj.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8882", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT"]
SEED=("try{if(!localStorage.getItem('seed')){localStorage.setItem('seed',1);localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));}}catch(e){}")
LEC={"id":"l4","seq":"Acrosport","num":"4","titre":"Voltigeur à l'ATR","but":"","cls":[CL],"cr":1,"u":5,"sits":[{"t":"Réaliser un ATR","cons":"Réalise un ATR en sécurité."}],
     "prep":{"th":{"main":[{"t":"atr","n":4}],"rev":[{"t":"horiz","n":1},{"t":"equerre","n":1},{"t":"redresse","n":1}],"nr":3,"nb":0}}}
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8882/eps-autonomie-numerique/acrosport/"
    c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900},has_touch=True)
    await c.add_init_script(SEED.replace("try{","localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x');try{",1))
    await c.route("**/script.google.com/**", lambda r: r.fulfill(status=200,content_type="application/json",body='{"ok":true}',headers={"Access-Control-Allow-Origin":"*"}))
    T=await c.new_page(); T.on("pageerror",lambda x:errs.append(str(x)[:250])); await T.goto(U); await T.wait_for_timeout(4500)
    await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(600)
    await T.evaluate("(l=>{const k='eps.lecons.acrosport.v1';const V=JSON.parse(localStorage[k]||'{\"items\":{},\"pend\":{},\"since\":0}');V.items[l.id]=l;V.pend[l.id]=l.u;localStorage[k]=JSON.stringify(V)})("+json.dumps(LEC)+")")
    await T.reload(); await T.wait_for_timeout(4500); await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(600)
    await T.evaluate("EPSLC.open('plan')"); await T.wait_for_timeout(1200)
    await T.evaluate("document.querySelector('[data-pv=lec]').click()"); await T.wait_for_timeout(500)
    t1=await T.evaluate("(document.querySelector('.lc-pl')||{}).innerText||''")
    ok("liste des leçons : objectif par thématique visible", "4 pyramides à l'ATR" in t1 and "1 pyramide" in t1, t1)
    await T.screenshot(path="/tmp/so_1.png")
    await T.evaluate("document.querySelector('[data-pv=trame]').click()"); await T.wait_for_timeout(500)
    t2=await T.evaluate("(document.querySelector('.lc-tr')||{}).innerText||''")
    ok("trame : objectif par thématique visible", "4 pyramides à l'ATR" in t2, t2)
    await T.screenshot(path="/tmp/so_2.png")
    ok("aucune erreur de page", not errs, errs)
    await b.close()
  for t,c,d in out: print(("✅" if c else "❌"),t,("" if c else d))
  srv.terminate(); sys.exit(0 if all(c for _,c,_ in out) else 1)
asyncio.run(main())
