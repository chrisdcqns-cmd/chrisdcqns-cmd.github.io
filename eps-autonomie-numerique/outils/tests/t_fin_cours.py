# ⏱ « fin dans … min » = fin du cours de l'emploi du temps (09/12/2026). python3 t_fin_cours.py <racine>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block"); await c.add_init_script("localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT4',el:['A B'],u:1}},pend:{},since:0}))")
    p=await c.new_page(); await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(4500)
    r=await p.evaluate("""(()=>{const now=Date.now(),R=[];
      EPSD.edtSlots=()=>[{at:now-30*60e3,end:now+90*60e3,cls:'2GT4'}];
      EPSLC.ctl.start('2GT4','');const v=Object.values(JSON.parse(localStorage['eps.live.acrosport.v1']).items).find(x=>x.on);v.st=now-115*60e3;localStorage['eps.live.acrosport.v1']=JSON.stringify({items:{[v.id]:v},pend:{},since:0});
      R.push(Math.round((EPSLC.ctl.state('2GT4').end-now)/60e3));
      EPSD.edtSlots=()=>null;R.push(Math.round((EPSLC.ctl.state('2GT4').end-now)/60e3));return R})()""")
    print(r); ok=r==[90,-5]; print("✅" if ok else "❌","leçon lancée 1 h 55 avant, cours qui finit dans 1 h 30 : fin dans 90 min (sans emploi du temps : durée réglée)"); await b.close(); return ok
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
