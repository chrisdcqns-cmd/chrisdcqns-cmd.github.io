# 💬 Message à un groupe (09/12/2026) : enseignant → seule la tablette du groupe visé l'affiche. python3 t_msg_groupe.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(args=["--no-sandbox"]); c=await br.new_context(service_workers="block"); errs=[]
    await c.route("**/script.google.com/**",lambda r:r.abort())
    await c.add_init_script("localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT4',el:['A B'],u:1}},pend:{},since:0}))")
    U="http://localhost:8879/eps-autonomie-numerique/acrosport/"
    T=await c.new_page(); await T.add_init_script("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))"); await T.goto(U); await T.wait_for_timeout(4000)
    await T.evaluate("EPSD.msgGroupe('2GT4','Tigres')"); await T.wait_for_timeout(300); await T.locator("[data-i='4']").click(); await T.wait_for_timeout(300)
    sg=await T.evaluate("(()=>{const v=JSON.parse(localStorage['eps.sig.v1']);Object.values(v.items).forEach(x=>{x.from='autre'});return JSON.stringify(v)})()")  # même appareil simulé : l'envoyeur ne voit pas son message
    R=[]
    for g,attendu in (("Tigres",True),("Aigles",False)):
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:200])); await p.add_init_script("localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.sig.v1',"+json.dumps(sg)+")")
        await p.goto(U); await p.wait_for_timeout(4000); await p.evaluate("window.epsTabInfo=()=>({cls:'2GT4',eq:'%s'})"%g); await p.wait_for_timeout(2600)
        vu=await p.evaluate("!!document.getElementById('eps-dm')&&document.getElementById('eps-dm').innerText.includes('Venez me voir')"); R.append(vu==attendu); await p.close()
    for t,o in zip(["la tablette du groupe visé affiche le message","un autre groupe ne le voit pas"],R): print("✅" if o else "❌",t)
    print("erreurs :",errs or "aucune"); await br.close(); return all(R) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
