# 💾 Sauvegarde Drive quotidienne (14/12/2026) : ⚠ après 2 jours si la sauvegarde est quotidienne (sauvj = 1), après 9 jours tant qu'elle est hebdomadaire
import asyncio,sys,subprocess,time,json,urllib.request
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8834","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8834/eps-autonomie-numerique/"; G="http://127.0.0.1:8899/exec"
def ctl(q=""): return json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?"+q).read())
R=[]
def ok(n,c,d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ")+n+("" if c else "  → "+str(d)[:200]))
async def pastille(pw,jours,sauvj):
    ctl("reset=1&sauvjours=%d&sauvj=%d"%(jours,sauvj))
    b=await pw.chromium.launch(args=["--no-sandbox"]); ctx=await b.new_context(service_workers="block")
    await ctx.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
    p=await ctx.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200])); await p.goto(B); await p.wait_for_timeout(2500)
    await p.evaluate("()=>document.getElementById('eps-sync')&&document.getElementById('eps-sync').click()"); await p.wait_for_timeout(5500)
    t=await p.evaluate("()=>{const e=document.getElementById('eps-sync');return e?(e.title||'')+' '+(e.innerText||''):''}"); await b.close(); return t,errs
async def main():
    async with async_playwright() as pw:
        t,e=await pastille(pw,3,1);  ok("quotidienne, dernière copie il y a 3 jours : ⚠ « Sauvegarde Drive en retard »","en retard" in t,t)
        t,e2=await pastille(pw,1,1); ok("quotidienne, il y a 1 jour : pas d'alerte","en retard" not in t and "Partage entre tablettes" in t,t)
        t,e3=await pastille(pw,5,0); ok("hebdomadaire, il y a 5 jours : pas d'alerte (rien ne change avant le redéploiement)","en retard" not in t and "Partage entre tablettes" in t,t)
        t,e4=await pastille(pw,12,0);ok("hebdomadaire, il y a 12 jours : ⚠","en retard" in t,t)
        ok("aucune erreur",not (e or e2 or e3 or e4),e+e2+e3+e4)
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
print("%d ✓ · %d ✗"%(sum(R),len(R)-sum(R)))
