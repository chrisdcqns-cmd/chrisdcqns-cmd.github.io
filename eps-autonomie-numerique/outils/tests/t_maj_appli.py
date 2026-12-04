# 🔄 depuis une appli d'activité (04/12/2026, remarque de l'enseignant : « souvent il ne met pas tout à jour ») :
# page ouverte avant une publication → 🔄 recharge ; page déjà à jour → pas de rechargement ; synchro propre de l'appli attendue ;
# 🔄 ⌂ 🔓 de la même hauteur. python3 t_maj_appli.py <racine du dépôt>   (faux script local)
import asyncio,sys,subprocess,time,urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]; PORT=8866
T=ROOT+"/eps-autonomie-numerique/outils/tests"
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"],cwd=T); time.sleep(1.5)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT; G="http://127.0.0.1:8899/exec"
ok=[]
def chk(t,c,d=""): ok.append(c); print("✓" if c else "✗",t,"" if c else d,flush=True)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0&delay=0&down=0").read()
        for app in ("volley","escalade","danse"):
            for vieux in (True,False):
                c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800})
                await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
                async def rt(route):
                    pg=route.request.frame.page
                    if vieux and not getattr(pg,"_vu",0): pg._vu=1; await route.fulfill(body='const CORE = "eps-core-v1";',content_type="text/javascript")
                    else: await route.continue_()
                await c.route("**/sw.js*",rt)
                p=await c.new_page(); await p.goto(B+app+"/"); await p.wait_for_timeout(5000)
                await p.evaluate("()=>{window.__vieux=1;window.__as=0;var f=window.syCycle||window.synchroniser;if(f){var g=f;var w=function(){window.__as=1;return Promise.resolve(g.apply(this,arguments)).catch(function(){})};if(window.syCycle)window.syCycle=w;else window.synchroniser=w}}")
                await p.evaluate("()=>document.getElementById('eps-upd').click()")
                t0=time.time(); rel=False
                while time.time()-t0<40:
                    try:
                        if not await p.evaluate("window.__vieux===1"): rel=True; break
                        if await p.evaluate("[].some.call(document.querySelectorAll('div'),function(d){return /Tout est à jour/.test(d.textContent)&&d.textContent.length<120})"): break
                    except Exception: rel=True; break
                    await p.wait_for_timeout(300)
                if vieux: chk(app+" : page ouverte avant la publication → 🔄 recharge la nouvelle version",rel)
                else:
                    chk(app+" : page à jour → pas de rechargement inutile",not rel)
                    chk(app+" : synchro propre de l'appli attendue par 🔄",await p.evaluate("window.__as===1||!(window.syCycle||window.synchroniser)"))
                    h=await p.evaluate("[].map.call(document.querySelectorAll('#eps-navend>*'),function(e){return Math.round(e.getBoundingClientRect().height)}).filter(Boolean)")
                    chk(app+" : 🔄 ⌂ 🔓 de la même hauteur %s"%h,len(set(h))==1 and len(h)>=3,h)
                await c.close()
        await b.close()
asyncio.run(main()); srv.terminate(); gs.terminate()
print("RÉSULTAT", "OK" if all(ok) else "ÉCHEC", sum(ok), "/", len(ok))
