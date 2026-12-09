# 💬 Message à un groupe par le script d'Acrosport, sans partage commun sur la tablette (09/12/2026). Deux appareils séparés.
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT4"; REG={}
async def faux(route):
    b=json.loads(route.request.post_data or "{}"); a=b.get("action"); r={"ok":True,"groups":[],"students":[],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":REG.get("r",{})}]
    if a=="teacherSetClassSettings": REG["r"]=b["settings"]
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8879/eps-autonomie-numerique/acrosport/"
    async def dev(t):
        c=await br.new_context(service_workers="block"); await c.route("**/script.google.com/**",faux)
        await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:['A B'],u:1}},pend:{},since:0}));"+("localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x');" if t else "")+"}")
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:200])); await p.goto(U); await p.wait_for_timeout(4000); return p
    T=await dev(1); E=await dev(0)
    await E.evaluate("groups.g1={id:'g1',classe:'%s',name:'Tigres',members:['A B'],current:{slots:[],mats:[]},sessions:[],online:{classe:'%s',nom:'Tigres'},token:'t'};G=groups.g1;selectClass('%s');document.querySelectorAll('.epsg').forEach(x=>x.remove());openApp()"%(CL,CL,CL))
    await T.evaluate("EPSD.msgGroupe('%s','Tigres')"%CL); await T.locator("[data-i='4']").click(); await T.wait_for_timeout(1500)
    await E.wait_for_timeout(17000); vu=await E.evaluate("!!document.getElementById('eps-dm')&&document.getElementById('eps-dm').innerText")
    ok=bool(vu) and "Venez me voir" in vu; print("✅" if ok else "❌","message reçu par la tablette du groupe en moins de 20 s", vu)
    await E.click("#eps-dm button"); await E.wait_for_timeout(4000); ok2=not await E.evaluate("!!document.getElementById('eps-dm')"); print("✅" if ok2 else "❌","« J'ai compris » : il ne revient pas")
    print("erreurs :",errs or "aucune"); await br.close(); return ok and ok2 and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
