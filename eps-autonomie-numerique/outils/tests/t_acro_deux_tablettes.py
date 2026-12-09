# 🧩 Acrosport : deux tablettes du même groupe, les modifications se superposent (09/12/2026). Faux script avec révisions. python3 t_acro_deux_tablettes.py <racine>
import asyncio, sys, subprocess, time, json, copy
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT4"; DB={"data":None,"rev":0}
async def faux(route):
    b=json.loads(route.request.post_data or "{}"); a=b.get("action"); r={"ok":True,"groups":[],"students":[],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":{"libre":True}}]
    if a=="save":
        if b.get("baseRev") is not None and b["baseRev"]!=DB["rev"]: r={"ok":False,"conflict":True,"error":"Conflit de version","data":copy.deepcopy(DB["data"])}
        else: DB["rev"]+=1; d=b["data"]; d["rev"]=DB["rev"]; DB["data"]=d; r["rev"]=DB["rev"]
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]
    async def tab():
        c=await br.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c.route("**/script.google.com/**",faux)
        await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:['Lina MARTIN','Noah PETIT'],u:1}},pend:{},since:0}))}")
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250])); await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(4500); return p
    A=await tab(); B=await tab()
    G0={"id":"g1","classe":CL,"name":"Tigres","members":["Lina MARTIN","Noah PETIT"],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[],"dojo":{"items":[],"strokes":[]}},"sessions":[],"online":{"classe":CL,"nom":"Tigres"},"token":"tk"}
    for p in (A,B): await p.evaluate("g=>{groups.g1=g;G=groups.g1;G.rev=0;G.curBase=JSON.parse(JSON.stringify(g.current));saveGroups();selectClass('%s');document.querySelectorAll('.epsg').forEach(x=>x.remove());openApp()}"%CL, G0)
    put=lambda k,i,f: "(async()=>{const id=FIGS[%d].id;G.current.slots[%d]={parts:[{fig:id,roles:{}}]};G.current.dojo.items.push({fig:id,slot:%d,part:0,x:%s,y:.5,w:.16});G.curAt=new Date().toISOString();G.dirty=true;await flushAll()})()"%(k,i,i,f)
    await A.evaluate(put(0,0,.2)); await A.wait_for_timeout(300)
    await B.evaluate(put(5,1,.6)); await B.wait_for_timeout(300)   # B ne connaît pas le changement de A : conflit puis fusion
    await A.evaluate("(async()=>{G.current.dojo.strokes.push([[.1,.1],[.3,.3]]);G.curAt=new Date().toISOString();G.dirty=true;await flushAll()})()"); await A.wait_for_timeout(300)
    # même case (3e) remplie en même temps sur les deux tablettes : les deux figures restent
    await B.evaluate("(()=>{const id=FIGS[9].id;G.current.slots[2]={parts:[{fig:id,roles:{}}]};G.current.dojo.items.push({fig:id,slot:2,part:0,x:.8,y:.5,w:.16});G.curAt=new Date().toISOString()})()")
    await A.evaluate(put(12,2,.4)); await A.wait_for_timeout(300)
    await B.evaluate("(async()=>{G.dirty=true;await flushAll()})()"); await B.wait_for_timeout(300)
    await A.evaluate("(async()=>{G.dirty=true;await flushAll()})()"); await A.wait_for_timeout(300)
    S=DB["data"]["current"]; figs=[(s.get("parts") or [{}])[0].get("fig") for s in S["slots"]]; F=await A.evaluate("[0,5,9,12].map(i=>FIGS[i].id)")
    R=[set(F)<=set(figs), len(S["dojo"]["items"])==4 and len({json.dumps(i["slot"]) for i in S["dojo"]["items"]})==4, len(S["dojo"]["strokes"])==1, await A.evaluate("G.current.slots.length")==await B.evaluate("G.current.slots.length")]
    for t,o in zip(["les figures des deux tablettes sont toutes gardées","pièces du tapis gardées, chacune sur sa case","trait du tapis gardé","les deux tablettes ont le même enchaînement"],R): print("✅" if o else "❌",t)
    print(figs,"erreurs :",errs or "aucune"); await br.close(); return all(R) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
