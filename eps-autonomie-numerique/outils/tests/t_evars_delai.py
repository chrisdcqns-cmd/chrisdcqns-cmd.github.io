# EVARS : délais du direct avec un faux script qui répond en 0,8 s (comme Google). python3 t_evars_delai.py <racine>
import asyncio,sys,subprocess,time,urllib.request
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8842","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8842/eps-autonomie-numerique/evars/"; G="http://127.0.0.1:8899/exec"
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); cp=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
        await cp.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
        p=await cp.new_page(); await p.goto(B); await p.click("[data-a=start]"); await p.wait_for_timeout(1200); link=await p.evaluate("__evars.link()"); await p.click("#qx")
        E=[]
        for i in range(6):
            ce=await b.new_context(service_workers="block",viewport={"width":390,"height":844}); e=await ce.new_page(); await e.goto(link); E.append(e)
        await E[0].wait_for_function("document.querySelector('#pm').innerText.includes('Notre cadre')",timeout=20000)
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?delay=0.8").read()
        await p.click("[data-s=quiz1]"); await p.click("[data-a=go]"); await E[0].wait_for_selector("[data-ans='0']",timeout=20000); await p.wait_for_timeout(1500)
        aller=[]; retour=[]
        for k in range(5):
            # élève → enseignant : réponse au quiz
            n0=await p.evaluate("([].map.call(document.querySelectorAll('#body .mut'),x=>x.innerText).filter(t=>/^Question/.test(t))[0]||'')"); t=time.time(); await E[k%6].click("[data-ans='%d']"%(k%4))
            await p.wait_for_function("([].map.call(document.querySelectorAll('#body .mut'),x=>x.innerText).filter(t=>/^Question/.test(t))[0]||'')!==%r"%n0,timeout=20000) if k<1 or True else None; retour.append(time.time()-t)
            # enseignant → élèves : question suivante
            t=time.time(); await p.click("[data-qz=next]"); await E[(k+3)%6].wait_for_function("document.querySelector('#pm').innerText.includes('Question %d sur')"%(k+2),timeout=20000); aller.append(time.time()-t); await p.wait_for_timeout(700)
        # question anonyme
        t=time.time(); await E[2].click("#bq"); await E[2].fill("#qt","Question de test ?"); await E[2].click("#qs"); await p.wait_for_function("document.querySelector('[data-s=quest] .bd')",timeout=20000); q=time.time()-t
        f=lambda L:"moy. %.1f s, max %.1f s"%(sum(L)/len(L),max(L))
        print("enseignant → téléphones (question suivante) :",f(aller)); print("téléphone → enseignant (réponse au quiz)   :",f(retour)); print("question anonyme → pastille enseignant     : %.1f s"%q)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
