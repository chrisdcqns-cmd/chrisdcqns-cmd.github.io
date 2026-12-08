# Lot du 06/12/2026 : 🎯 carte des zones de marque (toucher le terrain), 📌 consigne visible pendant l'observation, 👆 appui long sur un élève,
# ◐ mode Essentiel / Complet, ▶ « Aujourd'hui » sur l'accueil.     python3 t_lot_0612.py <racine du dépôt> [dossier des captures]
import asyncio,sys,subprocess,time,json,datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]; CAP=sys.argv[2] if len(sys.argv)>2 else ""
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8851","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8851/eps-autonomie-numerique/"; CLS="2GT1 TEST"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CLS+"',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
OK=[0,0]
def chk(c,t,d=""): OK[0 if c else 1]+=1; print(("✓" if c else "✗"),t,("" if c else "→ "+str(d)[:200]),flush=True)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        c=await b.new_context(service_workers="block",viewport={"width":1180,"height":820}); await c.add_init_script(SEED)
        p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
        await p.goto(B+"volley/"); await p.wait_for_timeout(4000)
        # 🎯 zones
        await p.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"',f:'zn'})"); await p.wait_for_timeout(900)
        await p.evaluate("(n)=>{[...document.querySelectorAll('#lc-on [data-on]')].find(b=>b.textContent.trim().replace(' ✓','')===n).click()}","Lina MARTIN"); await p.wait_for_timeout(600)
        chk(await p.locator("#lc-on [data-zn] [data-zi]").count()==9,"terrain à 9 zones affiché")
        chk("Touche l'endroit" in await p.locator("#lc-on").inner_text(),"consigne de la fiche visible pendant l'observation")
        g=await p.locator("#lc-on [data-zg]").bounding_box()
        await p.mouse.click(g["x"]+g["width"]*0.15,g["y"]+g["height"]*0.85); await p.mouse.click(g["x"]+g["width"]*0.2,g["y"]+g["height"]*0.9); await p.mouse.click(g["x"]+g["width"]*0.5,g["y"]+g["height"]*0.1)
        await p.click("#lc-on [data-zko]"); await p.wait_for_timeout(200)
        cnt=await p.evaluate("[...document.querySelectorAll('#lc-on [data-cnt]')].map(x=>+x.textContent)")
        chk(cnt[6]==2 and cnt[1]==1 and cnt[9]==1,"compteurs remplis par les appuis sur le terrain",cnt)
        chk(await p.locator("#lc-on [data-zd] span").count()==3,"points posés là où on a touché")
        if CAP: await p.screenshot(path=CAP+"/zones.png")
        await p.click("#lc-on [data-undo]"); await p.wait_for_timeout(150)
        cnt=await p.evaluate("[...document.querySelectorAll('#lc-on [data-cnt]')].map(x=>+x.textContent)")
        chk(cnt[9]==0 and await p.locator("#lc-on [data-zd] span").count()==3,"↩ Annuler défait le dernier appui",cnt)
        await p.click("#lc-on [data-undo]"); await p.wait_for_timeout(150)
        chk(await p.locator("#lc-on [data-zd] span").count()==2,"↩ Annuler retire aussi le point du terrain")
        await p.click("#lc-on [data-fin]"); await p.wait_for_timeout(500)
        rec=await p.evaluate("Object.values(JSON.parse(localStorage['eps.obsnum.volley.v1']||'{}').items||{}).filter(x=>x.k==='on'&&x.f&&x.f.indexOf('zones')>0)")
        chk(len(rec)==1 and rec[0]["c"][6]==2,"fiche enregistrée comme les autres (tableau de l'enseignant, carnet)",rec)
        await p.evaluate("document.getElementById('lc-on')&&document.getElementById('lc-on').remove()")
        # ◐ Essentiel
        n0=await p.evaluate("[...document.querySelectorAll('.epst-nav button[data-t]')].filter(b=>b.offsetParent).length")
        await p.evaluate("document.documentElement.classList.contains('eps-1bar')&&document.documentElement.classList.add('eps-1more')"); await p.locator(".eps-dispb:visible").first.click(); await p.wait_for_timeout(300); await p.click("[data-em='1']"); await p.wait_for_timeout(400); await p.locator("[data-em]:visible").first.locator("xpath=ancestor::*[.//button[@data-x]][1]").locator("[data-x]").first.click()
        n1=await p.evaluate("[...document.querySelectorAll('.epst-nav button[data-t]')].filter(b=>b.offsetParent).length")
        chk(n1<=n0 and await p.evaluate("document.documentElement.classList.contains('eps-ess')"),"mode Essentiel : pas plus d'onglets, affichage allégé (%d → %d)"%(n0,n1))
        if CAP: await p.screenshot(path=CAP+"/essentiel.png")
        await p.evaluate("document.documentElement.classList.contains('eps-1bar')&&document.documentElement.classList.add('eps-1more')"); await p.locator(".eps-dispb:visible").first.click(); await p.wait_for_timeout(300); await p.click("[data-em='0']"); await p.wait_for_timeout(400); await p.locator("[data-em]:visible").first.locator("xpath=ancestor::*[.//button[@data-x]][1]").locator("[data-x]").first.click()
        n2=await p.evaluate("[...document.querySelectorAll('.epst-nav button[data-t]')].filter(b=>b.offsetParent).length")
        chk(n2==n0,"mode Complet : tout revient")
        # 👆 appui long sur un nom d'élève
        await p.evaluate("""()=>{window.epsCurrentClass=()=>({nom:'%s'});var d=document.createElement('div');d.id='lpz';d.style.cssText='position:fixed;top:200px;left:200px;z-index:2147483000;background:#fff;padding:20px';d.innerHTML='<button id=lpb>Équipe 1 : Noah PETIT</button>';document.body.appendChild(d);window.LPC=0;document.getElementById('lpb').onclick=()=>LPC++}"""%CLS)
        bb=await p.locator("#lpb").bounding_box(); await p.mouse.move(bb["x"]+10,bb["y"]+10); await p.mouse.down(); await p.wait_for_timeout(800); await p.mouse.up(); await p.wait_for_timeout(200)
        chk(await p.locator("#lc-lp").count()==1 and "Noah PETIT" in await p.locator("#lc-lp").inner_text(),"appui long : menu de l'élève")
        chk(await p.evaluate("LPC")==0,"l'appui long ne déclenche pas l'appui simple")
        if CAP: await p.screenshot(path=CAP+"/appui_long.png")
        await p.click("#lc-lp [data-lp='ico']"); await p.wait_for_timeout(300)
        chk(await p.locator("#lc-ico").count()==1,"⚡ repère rapide ouvert")
        await p.evaluate("document.getElementById('lc-ico')&&document.getElementById('lc-ico').remove()")
        await p.click("#lpb"); await p.wait_for_timeout(150)
        chk(await p.evaluate("LPC")==1 and await p.locator("#lc-lp").count()==0,"appui simple inchangé")
        chk(not errs,"aucune erreur de page",errs)
        # ▶ Aujourd'hui (accueil, emploi du temps simulé)
        p2=await c.new_page(); e2=[]; p2.on("pageerror",lambda x:e2.append(str(x)[:200]))
        await p2.goto(B); await p2.wait_for_timeout(2500)
        n=await p2.evaluate("""()=>{const d=new Date(),dow=(d.getDay()+6)%7,m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-dow),iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
          const h=Math.min(22,d.getHours()+1);return [iso(m),dow,h]}""")
        await p2.evaluate("""(a)=>{var D={w:[a[0]],R:[[a[1],a[2],a[2]+1,0,'%s','','0']],T:[['Moi']],acts:['Volley-ball'],inf:[]};localStorage.setItem('eps.edt.v1',JSON.stringify({data:D,u:Date.now()}));localStorage.setItem('eps.edt.moi','Moi');}"""%CLS,n)
        await p2.reload(); await p2.wait_for_timeout(3500)
        try: await p2.wait_for_selector(".eps-hero",timeout=6000)
        except Exception: pass
        hero=await p2.locator(".eps-hero").count()
        chk(hero==1 and await p2.locator("#eps-day a[href*='ouvrir=go']").count()==1,"accueil : bloc « Prochain cours » avec un seul gros bouton" + ("" if hero else " (emploi du temps simulé non reconnu : à vérifier à la main)"))
        if CAP: await p2.screenshot(path=CAP+"/aujourdhui.png")
        chk(not e2,"accueil : aucune erreur",e2)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗"%tuple(OK)); sys.exit(1 if OK[1] else 0)
