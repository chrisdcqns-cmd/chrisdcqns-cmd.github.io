# 🧹 Une leçon lancée un autre jour et jamais arrêtée n'occupe plus le Suivi (16/12/2026) ; étape « 🎯 Thématique » dans le panneau de leçon. Faux script.
# python3 t_live_perime.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8883", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT"]
SEED=("try{if(!localStorage.getItem('seed')){localStorage.setItem('seed',1);localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));}}catch(e){}")
L4={"id":"l4","seq":"Acrosport","num":"4","titre":"Voltigeur à l'ATR","but":"","cls":[CL],"cr":1,"u":5,"sits":[{"t":"Réaliser un ATR","cons":"Réalise un ATR."}],"prep":{"th":{"main":[{"t":"atr","n":4}],"rev":[{"t":"horiz","n":1}],"nr":1,"nb":0}}}
L1={"id":"l1","seq":"Acrosport","num":"1","titre":"Voltigeur à l'équerre","but":"","cls":[CL],"cr":1,"u":5,"sits":[{"t":"Situation 1","cons":"a"}]}
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8883/eps-autonomie-numerique/acrosport/"
    c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900},has_touch=True)
    await c.add_init_script(SEED.replace("try{","localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x');try{",1))
    await c.route("**/script.google.com/**", lambda r: r.fulfill(status=200,content_type="application/json",body='{"ok":true}',headers={"Access-Control-Allow-Origin":"*"}))
    T=await c.new_page(); T.on("pageerror",lambda x:errs.append(str(x)[:250])); await T.goto(U); await T.wait_for_timeout(4500)
    await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(600)
    hier=int(time.time()*1000)-30*3600*1000
    await T.evaluate("(a=>{const k='eps.lecons.acrosport.v1';const V=JSON.parse(localStorage[k]||'{}');V.items=V.items||{};V.pend=V.pend||{};a.L.forEach(l=>{V.items[l.id]=l;V.pend[l.id]=l.u});localStorage[k]=JSON.stringify(V);"
      "const w='eps.live.acrosport.v1';localStorage[w]=JSON.stringify({items:{v1:{id:'v1',cls:'"+CL+"',on:1,st:"+str(hier)+",lec:'l1',part:'',u:9}},pend:{v1:9},since:0})})("+json.dumps({"L":[L1,L4]})+")")
    await T.reload(); await T.wait_for_timeout(4500); await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(600)
    ok("leçon de la veille : plus « en cours »", await T.evaluate("(()=>{const v=EPSLC.liveLec('"+CL+"');const o=JSON.parse(localStorage['eps.live.acrosport.v1']).items.v1;return !v&&!o.on&&o.stopAt===o.st})()"))
    await T.evaluate("EPSLC.ctl.start('"+CL+"','l4')"); await T.wait_for_timeout(900)
    await T.evaluate("EPSLC.open('live')"); await T.wait_for_timeout(1000)
    t=await T.evaluate("(document.querySelector('[data-part]')?[...document.querySelectorAll('[data-part]')].map(b=>b.textContent.trim()).join(' | '):'')")
    ok("leçon 4 lancée : étapes Situation 1 · Thématique", "Situation 1" in t and "Thématique" in t and "Situation 2" not in t, t)
    await T.screenshot(path="/tmp/lp_1.png")
    # leçon 1 lancée AUJOURD'HUI alors que la leçon 4 est prévue aujourd'hui : bandeau pour passer à la 4
    await T.evaluate("(()=>{const k='eps.lecons.acrosport.v1';const V=JSON.parse(localStorage[k]);V.items.l4.prog=[{c:'"+CL+"',at:Date.now()+36e5}];V.pend.l4=99;V.items.l4.u=99;localStorage[k]=JSON.stringify(V)})()")
    await T.reload(); await T.wait_for_timeout(4500); await T.evaluate("epsSelectClass('"+CL+"')"); await T.wait_for_timeout(600)
    await T.evaluate("EPSLC.ctl.start('"+CL+"','l1')"); await T.wait_for_timeout(900)
    await T.evaluate("EPSLC.open('live')"); await T.wait_for_timeout(1000)
    ok("leçon 1 en cours, leçon 4 prévue : bandeau proposé", await T.evaluate("!!document.querySelector('[data-swlec]')"))
    await T.evaluate("document.querySelector('[data-swlec]').click()"); await T.wait_for_timeout(1200)
    ok("la leçon 4 remplace la leçon 1", await T.evaluate("(()=>{const o=Object.values(JSON.parse(localStorage['eps.live.acrosport.v1']).items)[0];return o.on&&o.lec==='l4'})()"))
    ok("aucune erreur de page", not errs, errs)
    await b.close()
  for t,c,d in out: print(('✅' if c else '❌'),t,('' if c else d))
  srv.terminate(); sys.exit(0 if all(c for _,c,_ in out) else 1)
asyncio.run(main())
