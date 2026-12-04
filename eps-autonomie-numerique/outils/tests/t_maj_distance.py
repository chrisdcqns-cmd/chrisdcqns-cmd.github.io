# ⬇ Mettre à jour les tablettes à distance : boutons enseignant (📣, 📱 Tablettes connectées), confirmation, tablette élève qui se recharge,
# saisie en cours attendue, tablette visée seule. python3 t_maj_distance.py <racine du dépôt>   (faux script local)
import asyncio,sys,subprocess,time,urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]; PORT=8864
T=ROOT+"/eps-autonomie-numerique/outils/tests"
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"],cwd=T); time.sleep(1.5)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT; G="http://127.0.0.1:8899/exec"
SH="localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));"
ok=[]
def chk(t,c,d=""): ok.append(c); print("✓" if c else "✗",t,"" if c else d,flush=True)
async def until(pg,js,maxs=40):
    t0=time.time()
    while time.time()-t0<maxs:
        try:
            if await pg.evaluate(js): return round(time.time()-t0,1)
        except Exception: pass
        await pg.wait_for_timeout(300)
    return None
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox","--disable-dev-shm-usage"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0&delay=0&down=0").read()
        cp=await b.new_context(service_workers="block",viewport={"width":1180,"height":820}); await cp.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));"+SH+"}catch(e){}")
        p=await cp.new_page(); await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("()=>{EPSD.demo.create()}"); await p.wait_for_timeout(3000)
        E=[]
        for i,nom in enumerate(("Tablette 1","Tablette 2")):
            ce=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await ce.add_init_script("try{"+SH+"localStorage.setItem('eps.dev.v1',JSON.stringify({id:'dt"+str(i)+"',nom:'"+nom+"'}))}catch(e){}")
            # 04/12/2026 : la page relit la version publiée à son ouverture (UPD.boot) : ces tablettes « ouvertes avant la publication » lisent une ancienne version
            async def vieux(route):
                if "/sw.js" in route.request.url and not getattr(route.request.frame.page, "_vu", 0): route.request.frame.page._vu = 1; await route.fulfill(body='const CORE = "eps-core-v1";', content_type="text/javascript")
                else: await route.continue_()
            await ce.route("**/sw.js*", vieux)
            e=await ce.new_page(); await e.goto(B+"volley/"); E.append(e)
        await asyncio.sleep(12)
        await p.goto(B+"volley/"); await p.wait_for_timeout(5000)
        d=await until(p,"(()=>{try{return JSON.stringify(JSON.parse(localStorage.getItem('eps.tabs.v1')).items).includes('dt1')}catch(e){return false}})()",40)
        chk("les tablettes élèves apparaissent chez l'enseignant",d is not None)
        # 📣 → Toutes les tablettes : bouton présent
        await p.evaluate("()=>document.getElementById('eps-sigb').click()"); await p.wait_for_timeout(400)
        chk("📣 : « ⬇ Mettre à jour toutes les tablettes » présent",await p.locator("[data-maj]").count()==1)
        await p.click("[data-maj]"); await p.wait_for_timeout(300)
        txt=await p.locator(".epsd-box").last.inner_text()
        chk("confirmation avant l'envoi","Mettre à jour" in txt and "Annuler" in txt,txt[:200])
        # Annuler : rien n'est envoyé
        await p.click(".epsd-box >> text=Annuler"); await p.wait_for_timeout(300)
        chk("Annuler : aucune demande",await p.evaluate("!JSON.parse(localStorage.getItem('eps.sig.v1')||'{\"items\":{}}').items.maj"))
        # 📱 Tablettes connectées : ⬇ par ligne, envoi à Tablette 2 seule
        await p.evaluate("()=>EPSD.tablets()"); await p.wait_for_timeout(500)
        chk("📱 Tablettes : ⬇ sur chaque ligne d'élève",await p.locator("[data-majt]").count()>=2)
        chk("📱 Tablettes : ⬇ Mettre à jour toutes les tablettes",await p.locator(".epsd-box [data-maj]").count()==1)
        # Tablette 1 en saisie (champ texte actif) : elle attend
        await E[0].evaluate("()=>{window.__vieux=1;var i=document.createElement('input');i.id='zz';document.body.appendChild(i);i.focus()}")
        await E[1].evaluate("()=>{window.__vieux=1}")
        await p.click("[data-majt=dt1]"); await p.wait_for_timeout(300); await p.click(".epsd-box [data-go]")
        d=await until(E[1],"!window.__vieux||!!document.getElementById('eps-majr')",40)
        chk("Tablette 2 visée seule… elle reçoit la demande : %s s"%d,d is not None)
        d2=await until(E[1],"!window.__vieux",20)
        chk("…et se recharge (bandeau puis mise à jour) : %s s de plus"%d2,d2 is not None)
        chk("Tablette 1 (non visée) ne bouge pas",await E[0].evaluate("window.__vieux===1&&!document.getElementById('eps-majr')"))
        # toutes : Tablette 1 en saisie attend
        await p.evaluate("()=>EPSD.majTablettes()"); await p.wait_for_timeout(300); await p.click(".epsd-box [data-go]")
        await E[1].wait_for_timeout(1000); await E[1].evaluate("()=>{window.__vieux2=1}")
        await asyncio.sleep(20)
        chk("Tablette 1 en pleine saisie : attend (pas de rechargement)",await E[0].evaluate("window.__vieux===1&&!document.getElementById('eps-majr')"))
        await E[0].evaluate("()=>document.getElementById('zz').blur()")
        d=await until(E[0],"!window.__vieux",30)
        chk("Tablette 1 : saisie finie → mise à jour : %s s"%d,d is not None)
        # 04/12/2026 : Tablette 2 s'est rechargée sur la version publiée : déjà à jour, la nouvelle demande ne la recharge pas inutilement
        chk("Tablette 2 déjà à jour : nouvelle demande sans rechargement inutile",await until(E[1],"!window.__vieux2",15) is None)
        chk("la tablette de l'enseignant (qui envoie) ne se recharge pas",await p.evaluate("!document.getElementById('eps-majr')"))
        await b.close()
asyncio.run(main()); srv.terminate(); gs.terminate()
print("RÉSULTAT", "OK" if all(ok) else "ÉCHEC", sum(ok), "/", len(ok))
