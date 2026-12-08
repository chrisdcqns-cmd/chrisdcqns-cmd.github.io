# Multicompteur : synchronisation entre tablettes avec le faux script (observations, fiches réglées, contrat, réglages, effacement).
# python3 t_obs_sync.py <racine du dépôt>     (classe d'essai « 2GT1 TEST », rien n'est envoyé en ligne)
import asyncio,sys,subprocess,time,json,urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8846","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8846/eps-autonomie-numerique/"; G="http://127.0.0.1:8899/exec"; CLS="2GT1 TEST"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Chloé LAURENT","Adam MICHEL"]
SEED="try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CLS+"',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));"
OK=[0,0]
def chk(c,t): OK[0 if c else 1]+=1; print(("✓" if c else "✗"),t)
KON="eps.obsnum.badminton.v1"
async def push(pg,key):
    # la tablette qui vient d'écrire envoie ce magasin tout de suite (dans la vraie vie : au tour suivant, toutes les 20 s)
    for _ in range(6):
        try:
            await pg.evaluate("(k)=>EPSD.syncOne(k)",key)
            if await pg.evaluate("(k)=>{try{return Object.keys(JSON.parse(localStorage[k]||'{}').pend||{}).length===0}catch(e){return true}}",key): return True
        except Exception: pass
        await pg.wait_for_timeout(700)
    return False
async def until(pg,js,key=KON,n=20):
    t0=time.time()
    for i in range(n):
        try:
            await pg.evaluate("(k)=>EPSD.syncOne(k)",key)
            if await pg.evaluate(js): return max(1,round(time.time()-t0))
        except Exception: pass
        await pg.wait_for_timeout(1000)
    return 0
REC="(()=>{try{return Object.values(JSON.parse(localStorage['eps.obsnum.%s.v1']||'{}').items||{}).filter(r=>r&&!r.del&&r.k==='on')}catch(e){return []}})()"
async def observe(pg,fi,players,taps,conseil=None,force=True):
    # comme un élève : depuis « Choisis ta classe », la ressource « J'observe avec les compteurs », puis sa classe
    g=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('.epsg [data-r]')].find(x=>/compteurs/.test(x.textContent));if(b){b.click();return 1}return 0})()"); await pg.wait_for_timeout(900)
    if not g: await pg.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"'})"); await pg.wait_for_timeout(900)
    if await pg.evaluate("!!document.querySelector('#lc-on [data-oc]')"):
        await pg.evaluate("(c)=>{[...document.querySelectorAll('#lc-on [data-oc]')].find(b=>b.textContent.trim()===c).click()}",CLS); await pg.wait_for_timeout(400)
    await pg.click("#lc-on [data-of='%d']"%fi); await pg.wait_for_timeout(300)
    if len(players)==2: await pg.click("#lc-on [data-two='1']"); await pg.wait_for_timeout(250)
    for n in players:
        await pg.evaluate("(n)=>{[...document.querySelectorAll('#lc-on [data-on]')].find(b=>b.textContent.trim().replace(' ✓','')===n).click()}",n); await pg.wait_for_timeout(300)
    if await pg.evaluate("!!document.querySelector('#lc-on [data-trm=b]')"): await pg.evaluate("document.querySelector('#lc-on [data-trm=b]').click()"); await pg.wait_for_timeout(300)  # badminton : « Mode boutons »
    for (h,i,k) in taps:
        for _ in range(k): await pg.click("#lc-on [data-half]:nth-of-type(%d) [data-plus='%d']"%(h+1,i))
    await pg.click("#lc-on [data-fin]"); await pg.wait_for_timeout(400)
    if conseil: await pg.fill("#lc-on [data-cs='0']",conseil)
    await pg.wait_for_timeout(1900); await pg.evaluate("document.querySelector('#lc-on [data-ox]').click()")
    if force: await push(pg,KON)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
        cp=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await cp.add_init_script(SEED+"localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        c1=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c1.add_init_script(SEED+"}catch(e){}")
        c2=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c2.add_init_script(SEED+"}catch(e){}")
        errs=[]
        async def page(ctx,app):
            p=await ctx.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:200])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept())); await p.goto(B+app+"/"); await p.wait_for_timeout(4500); return p
        P=await page(cp,"badminton"); E1=await page(c1,"badminton"); E2=await page(c2,"badminton")
        nf=await E1.evaluate("EPSLC._obs().length")
        # 1) tablette 1 : deux élèves en écran partagé, un conseil
        await observe(E1,nf-1,["Lina MARTIN","Noah PETIT"],[(0,0,3),(0,1,1),(1,0,2),(1,2,4)],"Continue à jouer loin de l'adversaire.")
        t=await until(P,"("+REC%"badminton"+").length>=2")
        R=await P.evaluate(REC%"badminton") if t else []
        chk(t>0 and sorted(r["n"] for r in R)==["Lina MARTIN","Noah PETIT"],"deux fiches (écran partagé) de la tablette 1 arrivées chez l'enseignant"+(" en %d s"%t if t else ""))
        lina=[r for r in R if r["n"]=="Lina MARTIN"]; chk(bool(lina) and lina[0]["c"][:3]==[3,1,0] and not any(lina[0]["c"][3:]) and "loin" in (lina[0].get("cs") or ""),"compteurs et conseil intacts : "+(json.dumps(lina[0]["c"])+" « "+(lina[0].get("cs") or "")+" »" if lina else "–"))
        # 2) tablette 2 observe la même élève en même temps : rien n'est écrasé
        await observe(E2,nf-1,["Lina MARTIN"],[(0,0,5)],"Bien joué au fond.")
        t=await until(P,"("+REC%"badminton"+").filter(r=>r.n==='Lina MARTIN').length>=2")
        chk(t>0,"même élève observée par deux tablettes : les deux fiches sont gardées chez l'enseignant")
        await P.evaluate("EPSLC.observations('"+CLS+"')"); await P.wait_for_timeout(900)
        row=await P.evaluate("[...document.querySelectorAll('.lc-bqm table tr')].map(r=>[...r.children].map(c=>c.textContent.trim().replace('↕','')).join(' ; ')).find(x=>x.indexOf('Lina MARTIN')===0)||''")
        chk(row.startswith("Lina MARTIN ; 8 ; 1 ; 0 ;") and " ; 2 ;" in row,"tableau de l'enseignant : totaux additionnés ("+row[:70]+")")
        await P.evaluate("var x=document.querySelector('.lc-bqm [data-bqx]');x&&x.click()")
        # 3) l'élève observée voit sa fiche sur une autre tablette
        t=await until(E2,"("+REC%"badminton"+").filter(r=>r.n==='Lina MARTIN').length>=2")
        # seuls les élèves de la tablette voient leurs observations : sans élève déclaré, rien ; un autre nom que le sien, refusé
        await E2.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"',me:'Lina MARTIN'})"); await E2.wait_for_timeout(900)
        chk(await E2.evaluate("!!document.querySelector('#lc-on [data-menone]')&&!document.querySelector('#lc-on [data-mine]')"),"tablette sans élève déclaré : « Mes observations reçues » ne montre aucune fiche")
        await E2.evaluate("document.querySelector('#lc-on [data-ox]').click()")
        await E2.evaluate("(c)=>{const d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('eps.lcwho.badminton.j',JSON.stringify({cls:c,day:day,n:['Noah PETIT','Lina MARTIN'],g:''}))}",CLS)
        await E2.evaluate("EPSLC.observer({cls:'"+CLS+"',me:'Emma DURAND'})"); await E2.wait_for_timeout(900)
        names=await E2.evaluate("[...document.querySelectorAll('#lc-on [data-mn]')].map(b=>b.textContent.trim())")
        chk(sorted(names)==["Lina MARTIN","Noah PETIT"] and not await E2.evaluate("!!document.querySelector('#lc-on [data-mine]')"),"élève d'une autre tablette demandé : refusé, seuls les deux élèves de la tablette sont proposés "+json.dumps(names,ensure_ascii=False))
        await E2.evaluate("document.querySelector('#lc-on [data-ox]').click()")
        await E2.evaluate("EPSLC.observer({cls:'"+CLS+"',me:'Lina MARTIN'})"); await E2.wait_for_timeout(900)
        nme=await E2.evaluate("document.querySelectorAll('#lc-on [data-mine]').length"); txt=await E2.evaluate("document.querySelector('#lc-on').innerText")
        chk(t>0 and nme==2 and "loin de l'adversaire" in txt,"« Mes observations reçues » sur la tablette 2 : %d fiches, dont le conseil écrit sur la tablette 1"%nme)
        await E2.evaluate("document.querySelector('#lc-on [data-ox]').click()")
        # 4) l'enseignant règle une fiche (nom d'un compteur, minuteur) : elle arrive sur la tablette 1
        await P.evaluate("EPSLC.fichesObs()"); await P.wait_for_timeout(700)
        await P.evaluate("[...document.querySelectorAll('.lc-bqm button')].find(b=>/Modifier/.test(b.textContent)).click()"); await P.wait_for_timeout(400)
        await P.fill(".lc-bqm [data-fn='0']","Point gagné au fond du court"); await P.fill(".lc-bqm [data-fdur]","4"); await P.click(".lc-bqm [data-fs]"); await P.wait_for_timeout(500)
        await P.evaluate("document.querySelector('.lc-bqm [data-bqx]').click()"); await push(P,"eps.console.v1")
        t=await until(E1,"(()=>{const f=EPSLC._obs()[0];return f.obs[0].n==='Point gagné au fond du court'&&f.dur===4})()","eps.console.v1")
        chk(t>0,"fiche réglée par l'enseignant (compteur renommé, minuteur 4 min) reçue sur la tablette 1"+(" en %d s"%t if t else ""))
        # 5) contrat : match compté sur la tablette 1 → fiche contrat chez l'enseignant, et match dans l'appli Badminton
        await E1.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"',ct:1})"); await E1.wait_for_timeout(900)
        for n in ["Emma DURAND","Hugo LEROY"]:
            await E1.evaluate("(n)=>{[...document.querySelectorAll('#lc-on [data-on]')].find(b=>b.textContent.trim().replace(' ✓','')===n).click()}",n); await E1.wait_for_timeout(300)
        await E1.click("#lc-on [data-cc='0|0']"); await E1.wait_for_timeout(150); await E1.click("#lc-on [data-cc='1|1']"); await E1.wait_for_timeout(150); await E1.click("#lc-on [data-cgo]"); await E1.wait_for_timeout(400)
        await E1.evaluate("typeof setLock==='function'&&setLock()"); await E1.wait_for_timeout(1500)   # l'appli se rafraîchit pendant le comptage (comme après une synchronisation)
        chk(not await E1.evaluate("!!document.querySelector('.epsg')"),"l'écran « Choisis ta classe » ne revient pas par-dessus le multicompteur pendant un comptage")
        for (h,i,k) in [(0,0,8),(0,1,3),(1,0,5),(1,1,2)]:
            for _ in range(k): await E1.click("#lc-on [data-half='%d'] [data-plus='%d']"%(h,i))
        await E1.click("#lc-on [data-fin]"); await E1.wait_for_timeout(1900)
        loc=await E1.evaluate("(()=>{const c=S.classes.find(x=>x.nom==='"+CLS+"');return c?Object.values(c.matchs||{}).filter(m=>m.dev==='compteur').length:-1})()")
        await E1.evaluate("document.querySelector('#lc-on [data-ox]').click()"); await push(E1,KON)
        t=await until(P,"("+REC%"badminton"+").filter(r=>typeof r.ct==='string'&&r.adv!=null).length>=2")
        C=[r for r in (await P.evaluate(REC%"badminton")) if isinstance(r.get("ct"),str) and r.get("adv") is not None]
        emma=[r for r in C if r["n"]=="Emma DURAND"]
        chk(t>0 and bool(emma) and emma[0]["c"]==[11,8,1,1,4],"contrat : fiche d'Emma chez l'enseignant "+(json.dumps(emma[0]["c"]) if emma else "–")+" (11 points, 8 de contrat, contrat rempli, gagné, 4 points de match)")
        chk(loc==1,"contrat : match ajouté dans l'appli Badminton de la tablette 1 (%d)"%loc)
        tm=0
        for i in range(25):
            try:
                await E1.evaluate("typeof syncSoon==='function'&&syncSoon()"); await P.evaluate("typeof syCycle==='function'&&syCycle()")
            except Exception: pass
            await P.wait_for_timeout(2000)
            if await P.evaluate("(()=>{try{const c=S.classes.find(x=>x.nom==='"+CLS+"');return !!c&&Object.values(c.matchs||{}).some(m=>m.dev==='compteur')}catch(e){return false}})()"): tm=(i+1)*2; break
        chk(tm>0,"contrat : ce match arrive dans l'appli Badminton de l'enseignant (fiche contrat des joueurs)"+(" en %d s"%tm if tm else ""))
        # 5 bis) en direct, sans rien forcer : la fenêtre de l'enseignant est ouverte, une tablette valide une observation
        await P.evaluate("EPSLC.observations('"+CLS+"')"); await P.wait_for_timeout(1500); t0=time.time()
        await observe(E2,nf-1,["Jade MOREAU"],[(0,0,2),(0,2,1)],None,False); td=0
        for i in range(40):
            if await P.evaluate("[...document.querySelectorAll('.lc-bqm table tr')].some(r=>r.textContent.indexOf('Jade MOREAU')>=0)"): td=max(1,round(time.time()-t0)); break
            await P.wait_for_timeout(1000)
        chk(0<td<=25,"en direct : la fiche validée sur une tablette s'affiche dans la fenêtre ouverte de l'enseignant, sans rien toucher"+(" (%d s après le début de l'observation)"%td if td else ""))
        await P.evaluate("var x=document.querySelector('.lc-bqm [data-bqx]');x&&x.click()")
        # 6) l'enseignant efface le jour : la tablette 1 ne garde rien
        await P.evaluate("EPSLC.observations('"+CLS+"')"); await P.wait_for_timeout(900); await P.click(".lc-bqm [data-vdel]"); await P.wait_for_timeout(600)
        await P.evaluate("var x=document.querySelector('.lc-bqm [data-bqx]');x&&x.click()"); await push(P,KON)
        t=await until(E1,"("+REC%"badminton"+").length===0")
        chk(t>0,"observations effacées par l'enseignant : effacées aussi sur la tablette 1"+(" en %d s"%t if t else ""))
        # 6 bis) 🧪 essai de synchronisation lancé par l'enseignant : le script confirme, les deux autres tablettes répondent seules (rien n'est forcé ici)
        await P.evaluate("EPSLC.observations('"+CLS+"')"); await P.wait_for_timeout(900); await P.click(".lc-bqm [data-vts]"); t0=time.time(); t1=0; nb=0
        for i in range(70):
            await P.wait_for_timeout(2000)
            if not t1 and await P.evaluate("!!document.querySelector('.lc-bqm [data-t1=\"1\"]')"): t1=round(time.time()-t0)
            nb=await P.evaluate("(()=>{const e=[...document.querySelectorAll('.lc-bqm [data-tn]')].pop();return e?+e.textContent:0})()")
            if nb>=2: break
        chk(t1>0,"🧪 essai : le script confirme l'envoi de la tablette de l'enseignant"+(" (%d s)"%t1 if t1 else ""))
        chk(nb>=2,"🧪 essai : les deux tablettes élèves répondent seules (%d réponse(s) en %d s)"%(nb,round(time.time()-t0)))
        await P.screenshot(path="/tmp/essai-sync.png")
        lig=await P.evaluate("[...document.querySelectorAll('.lc-bqm table tr')].map(r=>r.textContent.replace(/\\s+/g,' ')).filter(x=>/aller-retour/.test(x))"); print("   ",lig)
        await P.evaluate("[...document.querySelectorAll('.lc-bqm [data-bqx]')].pop().click()"); await P.wait_for_timeout(2500)
        left=await P.evaluate("(()=>{try{return Object.values(JSON.parse(localStorage['eps.obsnum.badminton.v1']).items).filter(r=>r&&!r.del&&(r.k==='test'||r.k==='ack')).length}catch(e){return -1}})()")
        chk(left==0,"🧪 essai : lignes d'essai effacées à la fermeture (%d restante(s))"%left)
        await P.evaluate("document.querySelectorAll('.lc-modal').forEach(m=>m.remove())")
        # 7) réglage « contrat » du volley activé par l'enseignant : la fiche contrat apparaît sur la tablette élève
        await P.goto(B+"volley/"); await P.wait_for_timeout(4500); await E1.goto(B+"volley/"); await E1.wait_for_timeout(4500)
        await P.evaluate("EPSP.set('ct_on',1);EPSP.set('ct_verte',5)"); pk=await push(P,"eps.param.v1")
        t=await until(E1,"EPSP.get('ct_on',0)===1&&EPSP.get('ct_verte',7)===5","eps.param.v1")
        if not t:
            # sans forcer : le tour normal de synchronisation (20 s) doit suffire
            for i in range(45):
                await E1.wait_for_timeout(2000)
                if await E1.evaluate("EPSP.get('ct_on',0)===1&&EPSP.get('ct_verte',7)===5"): t=(i+1)*2; break
        ok=False
        if t:
            await E1.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"'})"); await E1.wait_for_timeout(900); ok=await E1.evaluate("!!document.querySelector('#lc-on [data-ofc]')")
        chk(t>0 and ok,"réglage du contrat (activé, zone verte à 5) reçu sur la tablette élève en Volley-ball"+(" en %d s"%t if t else ""))
        print(("✅" if not errs else "❌"),"erreurs de page :",errs[:3]); print(("✅" if OK[1]==0 else "❌"),OK[0],"/",OK[0]+OK[1])
        await b.close()
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
