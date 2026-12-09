# 👥 Acrosport : l'enseignant change des élèves de groupe (09/12/2026). Faux script. python3 t_acro_groupes_edit.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT4"; GR={"k1":["Lina MARTIN","Noah PETIT"],"k2":["Emma DURAND"]}; UP=[]
async def faux(route):
    b=json.loads(route.request.post_data or "{}"); a=b.get("action"); r={"ok":True,"groups":[],"students":[],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":{}}]
    if a in("teacherList","listGroups","teacherDashboard"): r["groups"]=[{"key":k,"classe":CL,"nom":{"k1":"Tigres","k2":"Aigles"}[k],"membres":", ".join(m),"slots":[]} for k,m in GR.items()]
    if a=="listStudents": r["students"]=[{"prenom":p,"nom":n,"classe":CL} for p,n in [("Lina","MARTIN"),("Noah","PETIT"),("Emma","DURAND"),("Hugo","LEROY")]]
    if a=="teacherUpdateGroup": GR[b["key"]]=b["members"]; UP.append(b["key"])
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; c=await br.new_context(service_workers="block",viewport={"width":1024,"height":768},has_touch=True)
    await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:['Lina MARTIN','Noah PETIT','Emma DURAND','Hugo LEROY'],u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x')}")
    await c.route("**/script.google.com/**",faux); p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250]))
    await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(4500)
    await p.evaluate("epsSelectClass('"+CL+"');EPST.cur.go('suivi')"); await p.wait_for_timeout(2500); await p.click("#dGrp"); await p.wait_for_timeout(1200)
    for n,t in [("Noah PETIT","0"),("Hugo LEROY","1"),("Lina MARTIN","x"),("Hugo LEROY","x")]:
        await p.click("[data-n='%s']"%n); await p.click("[data-to='%s']"%t); await p.wait_for_timeout(250)
    await p.screenshot(path="/tmp/w1/ge.png")
    vide="Un groupe ne peut pas rester vide" in await p.inner_text("body")
    await p.evaluate("document.querySelectorAll('.geE.on').forEach(x=>x.click())"); await p.click("[data-gsv]"); await p.wait_for_timeout(1500)
    R=[GR=={"k1":["Hugo LEROY"],"k2":["Emma DURAND","Noah PETIT"]}, vide, sorted(UP)==["k1","k2"]]
    for t,o in zip(["élèves déplacés et enregistrés","un groupe ne reste jamais vide","seuls les groupes modifiés sont envoyés"],R): print("✅" if o else "❌",t)
    print(GR,"erreurs :",errs or "aucune"); await br.close(); return all(R) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
