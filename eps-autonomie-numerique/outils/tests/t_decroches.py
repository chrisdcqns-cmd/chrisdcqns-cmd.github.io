# ⚠ Élèves à surveiller (13/12/2026) : absences répétées, absent aux 2 dernières leçons, dispense longue. python3 t_decroches.py
import asyncio,sys,subprocess,time,json,datetime
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8869","--bind","127.0.0.1","--directory","/home/claude/chrisdcqns-cmd.github.io"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
d=datetime.date.today(); D=[(d-datetime.timedelta(days=7*i)).isoformat() for i in range(6)]
AB={"items":{}}
for i,x in enumerate(D):
    a=["Lina MARTIN"] if i in (0,1) else []
    if i in (1,3,5): a.append("Noah PETIT")
    AB["items"]["1gt|"+x]={"id":"1gt|"+x,"cls":"1GT","day":x,"abs":a,"at":1}
DS={"items":{"x1":{"id":"x1","classe":"1GT","nom":"Emma DURAND","du":(d-datetime.timedelta(days=20)).isoformat(),"au":(d+datetime.timedelta(days=10)).isoformat(),"ty":"total"}},"pend":{},"since":0}
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block")
        await c.add_init_script("localStorage.setItem('eps.appel.v1',%s);localStorage.setItem('eps.disp.v1',%s)"%(json.dumps(json.dumps(AB)),json.dumps(json.dumps(DS))))
        p=await c.new_page(); p.on("pageerror",lambda x:print("ERR",x)); await p.goto("http://localhost:8869/eps-autonomie-numerique/"); await p.wait_for_timeout(2500)
        R=await p.evaluate("epsDecroches('1GT')"); W={x["n"]:" ".join(x["why"]) for x in R}
        ok="2 dernières" in W.get("Lina MARTIN","") and "3 fois" in W.get("Noah PETIT","") and "dispensé depuis 20 jours" in W.get("Emma DURAND","") and len(R)==3
        print(("ok    " if ok else "ÉCHEC ")+"3 élèves à surveiller, chacun avec sa raison", json.dumps(R,ensure_ascii=False)); global KO; KO=0 if ok else 1
        await b.close()
KO=1
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(KO)
