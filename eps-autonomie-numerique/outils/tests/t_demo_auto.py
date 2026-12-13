# 🧹 classe fictive retirée toute seule après `demo_jours` jours (14/12/2026) : 10 jours → retirée ; 1 jour → gardée
import asyncio,sys,subprocess,time
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8831","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8831/eps-autonomie-numerique/"
async def une(jours):
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); ctx=await b.new_context(service_workers="block")
        await ctx.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!localStorage.getItem('eps.demo.v1'))localStorage.setItem('eps.demo.v1',JSON.stringify({t:Date.now()-%d*864e5}))}catch(e){}"%jours)
        p=await ctx.new_page(); errs=[]; p.on("pageerror",lambda e:errs.append(str(e)))
        await p.goto(B); await p.wait_for_timeout(12000)
        r=await p.evaluate("()=>localStorage.getItem('eps.demo.v1')"); await b.close(); return r,errs
async def main():
    r10,e1=await une(10); r1,e2=await une(1)
    print("✓" if r10 is None else "✗","10 jours : classe fictive retirée",r10)
    print("✓" if r1 is not None else "✗","1 jour : classe fictive gardée")
    print("✓" if not e1 and not e2 else "✗","aucune erreur de page",e1+e2)
asyncio.run(main()); srv.terminate()
