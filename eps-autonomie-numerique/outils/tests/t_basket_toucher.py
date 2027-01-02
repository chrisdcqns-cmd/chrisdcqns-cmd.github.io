# Basket : « Notre attaque » en touchant le terrain (02/01/2027, repris du handball). python3 t_basket_toucher.py <racine du dépôt>   (SHOTS=dossier/ pour les captures)
# Compare champ par champ avec la façon d'avant (compteurs + carte des tirs), puis annulation, réglages, quatre tailles.
import asyncio,sys,subprocess,time,json,os
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]; SH=os.environ.get("SHOTS","")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8873","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8873/eps-autonomie-numerique/basket/"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Chloé LAURENT","Adam MICHEL"]
SEED="window.EPS_TR=1;try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));}catch(e){}"
TEACH="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
# (x, y dans le repère du panier à gauche, 140 × 150, réponse)
JEU=[(36,75,"but1"),(60,45,"tir"),(100,75,"but"),(12,20,"tir"),(72,95,"but"),(95,30,"perte"),(33,70,"tir1")]
OK=[]
def ok(n,v,i=None): OK.append(bool(v)); print(("✔ " if v else "✘ ")+n+("" if v else "  → "+str(i)[:400]))
async def main():
    errs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await c.add_init_script(SEED+TEACH)
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append("prof "+str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3000)
        await p.evaluate("EPST.cur.go('cls')"); await p.wait_for_timeout(700); await p.evaluate("document.querySelector('[data-gmod]').click()"); await p.wait_for_timeout(400); await p.evaluate("document.querySelector('#eqN').value='2';document.querySelector('[data-act=eqHasard]').click()"); await p.wait_for_timeout(400)
        e=await c.new_page(); e.on("pageerror",lambda x:errs.append("eleve "+str(x)[:300])); await e.goto(B+"?vue=eleve&reel=1"); await e.wait_for_timeout(3000)
        await e.get_by_text("2GT1 TEST").first.click(); await e.wait_for_timeout(600); await e.click("[data-act=eq] >> nth=0"); await e.wait_for_timeout(400)
        I=lambda: e.evaluate("(()=>{const I=JSON.parse(localStorage['bk.v1']).items; return Object.keys(I).filter(k=>k[0]==='o'&&k[1]==='|'&&!I[k].del).map(k=>Object.assign({id:k},I[k]))})()")
        async def liste():
            await e.evaluate("aller('obs')"); await e.wait_for_timeout(250)
        async def neuve(ty="coll"):
            await liste(); await e.click(f"[data-act=obsNew][data-ty={ty}]"); await e.wait_for_timeout(250); await e.click("[data-act=obsGo]"); await e.wait_for_timeout(300)
            if ty=="coll": await e.evaluate("(()=>{const o=stGet(S.oid);window.__m3=[o.mode,!!document.querySelector('.ht [data-k=perte]')];o.mode='4';stPut(S.oid,o);rendre()})()"); await e.wait_for_timeout(80)
        async def touche(x,y):
            u,v=await e.evaluate("([x,y])=>htXY(x,y)",[x,y]); bb=await e.locator(".ht-t").bounding_box(); k=lambda n:(n+5)/110
            await e.mouse.click(bb["x"]+bb["width"]*k(u),bb["y"]+bb["height"]*k(v)); await e.wait_for_timeout(120)
        async def rep(k): await e.click(f"[data-act=htRep][data-k={k}]"); await e.wait_for_timeout(120)
        # ---------- la liste ----------
        await liste(); t=await e.evaluate("[...document.querySelectorAll('[data-act=obsNew]')].map(x=>x.dataset.ty)")
        ok("sur le terrain : la carte des tirs est dans « Notre attaque » (2 fiches au lieu de 3)",t==["coll","ind"],t)
        # ---------- jeu complet sur le terrain ----------
        await neuve(); x=await e.evaluate("window.__m3"); ok("3 contre 3 : pas de bouton « autre moitié du terrain »",x==["3",False],x); ok("la fiche s'ouvre sur le terrain",await e.evaluate("!!document.querySelector('.ht .ht-t')"))
        if SH: await e.screenshot(path=SH+"h-1280-vide.png")
        for i,(x,y,k) in enumerate(JEU):
            await touche(x,y)
            if i==0:
                n=await e.evaluate("document.querySelectorAll('[data-act=htRep]').length"); ok("près du panier : demande si le tireur est gêné (5 réponses)",n==5,n)
                if SH: await e.screenshot(path=SH+"h-1280-rep.png")
            if i==2:
                n=await e.evaluate("document.querySelectorAll('[data-act=htRep]').length"); ok("de loin : trois réponses seulement",n==3,n)
            await rep(k)
        for k in ["ca","gain","gain","perte"]: await e.click(f"[data-act=htPlus][data-k={k}]"); await e.wait_for_timeout(80)
        if SH: await e.screenshot(path=SH+"h-1280-plein.png")
        T=await I(); co=next(o for o in T if o["ty"]=="coll"); ti=next(o for o in T if o["ty"]=="tir")
        ok("compteurs : paniers 3, tirs manqués 3, pertes 2, favorables 2, contre-attaque 1, ballons gagnés 2",co["c"]==[3,3,2,2,1,2],co["c"])
        ok("une seule carte des tirs, liée à la fiche",len([o for o in T if o["ty"]=="tir"])==1 and ti["lie"]==co["id"] and ti["id"]==co["id"]+"t",ti)
        att=[[x,y,1 if k.startswith("but") else 0] for x,y,k in JEU if k!="perte"]
        ok("les six tirs sont au bon endroit, buts et tirs manqués",len(ti["tirs"])==6 and all(abs(a[0]-b[0])<1 and abs(a[1]-b[1])<1 and a[2]==b[2] for a,b in zip(att,ti["tirs"])),ti["tirs"])
        ok("la balle perdue garde son endroit",any(a["k"]=="perte" and abs(a.get("x",0)-95)<1 for a in co["act"]),co["act"])
        # ---------- annuler ----------
        await e.click("[data-act=obsAnnuler]"); await e.click("[data-act=obsAnnuler]"); await e.click("[data-act=obsAnnuler]"); await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(150)
        txt=await e.inner_text("[data-act=obsAnnuler]"); ok("« Annuler » dit la dernière action","favorable" not in txt and "sans défenseur" in txt,txt)
        await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(150); T=await I(); co=next(o for o in T if o["ty"]=="coll"); ti=next(o for o in T if o["ty"]=="tir")
        ok("annuler retire tout d'un coup : compteur, favorable et tir",co["c"]==[3,2,1,1,0,0] and len(ti["tirs"])==5 and len(co["act"])==6,[co["c"],len(ti["tirs"])])
        await touche(33,70); await rep("tir1")
        for k in ["ca","gain","gain","perte"]: await e.click(f"[data-act=htPlus][data-k={k}]"); await e.wait_for_timeout(80)
        await touche(50,50); await e.click("[data-act=htNon]"); await e.wait_for_timeout(100); T=await I(); ok("« Annuler ce ballon » ne note rien",next(o for o in T if o["ty"]=="coll")["c"]==[3,3,2,2,1,2],None)
        ind=await e.evaluate("indic(stGet(S.oid)).map(i=>i.v)"); indT=await e.evaluate("indic(stGet(S.oid+'t')).map(i=>[i.v,i.l])")
        # bascule en pleine fiche
        await e.click("[data-act=htSet][data-m=c]"); await e.wait_for_timeout(200)
        v=await e.evaluate("[...document.querySelectorAll('.cpt b')].map(x=>+x.textContent)"); ok("bascule en pleine fiche : les compteurs ont les mêmes nombres",v==[3,3,2,2,1,2],v)
        await e.click("[data-act=cpt][data-i='0']"); await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(150); v=await e.evaluate("stGet(S.oid).c"); ok("annuler marche aussi après la bascule",v==[3,3,2,2,1,2],v)
        if SH: await e.screenshot(path=SH+"h-compteurs.png")
        await e.click("[data-act=htSet][data-m=t]"); await e.wait_for_timeout(200); await e.click("[data-act=obsFin]"); await e.wait_for_timeout(300)
        T=await I(); ok("terminer ferme la fiche et sa carte des tirs",all(o["st"]==1 and "h" not in o for o in T),T)
        ok("fiche finie : la carte montre où finissent les attaques",await e.evaluate("document.body.innerText.includes('Où finissent les attaques')"))
        if SH: await e.screenshot(path=SH+"h-finie.png",full_page=True)
        await liste(); n=await e.evaluate("document.querySelectorAll('[data-act=obsOuvrir],[data-act=obsVoir],[data-oid]').length"); n2=await e.evaluate("document.querySelector('#vue').innerText.split('Carte des tirs').length-1"); ok("la liste du jour ne montre qu'une fiche",n2==0,[n,n2])
        # ---------- la façon d'avant, mêmes actions ----------
        await e.evaluate("localStorage.setItem('eps.basket.saisie','c')"); await neuve()
        app=0
        for x,y,k in JEU+[(None,None,q) for q in ("ca","gain","gain","perte")]:
            for i in {"but1":[0,3],"but":[0],"tir1":[1,3],"tir":[1],"perte":[2],"ca":[4],"gain":[5]}[k]: await e.click(f"[data-act=cpt][data-i='{i}']"); app+=1; await e.wait_for_timeout(60)
        a=await e.evaluate("stGet(S.oid).c"); i2=await e.evaluate("indic(stGet(S.oid)).map(i=>i.v)"); ok("mêmes compteurs et mêmes pourcentages que la façon d'avant",a==[3,3,2,2,1,2] and i2==ind,[a,i2,ind]); await e.click("[data-act=obsFin]")
        await neuve("tir")
        for x,y,k in JEU:
            if k=="perte": continue
            bb=await e.locator("#tirZone svg").bounding_box(); await e.mouse.click(bb["x"]+bb["width"]*x/140,bb["y"]+bb["height"]*y/150); await e.wait_for_timeout(150); await e.click("[data-act=tirOk][data-ok='%d']"%(1 if k.startswith("but") else 0)); await e.wait_for_timeout(150); app+=2
        i3=await e.evaluate("indic(stGet(S.oid)).map(i=>[i.v,i.l])"); ok("même carte des tirs (zones et réussite) que la façon d'avant",i3==indT,[i3,indT]); await e.click("[data-act=obsFin]"); ne=len(JEU)*2+4; ok(f"appuis pour les mêmes 11 actions : {ne} au lieu de {app}",ne<app)
        # ---------- bilan de l'équipe et suivi de l'enseignant ----------
        await e.evaluate("S.eq=stGet(S.oid).eq; aller('bilan')"); await e.wait_for_timeout(300); n=await e.evaluate("document.querySelectorAll('.ht-f .ht-k').length"); ok("bilan : tirs (12) et balle perdue (1) sur la même carte",n==13,n)
        if SH: await e.screenshot(path=SH+"h-bilan.png",full_page=True)
        # ---------- supprimer ----------
        await e.evaluate("localStorage.setItem('eps.basket.saisie','t')"); await neuve(); await touche(36,75); await rep("but"); n0=len(await I()); await e.evaluate("A.obsSuppr()"); await e.wait_for_timeout(200); ok("supprimer enlève aussi la carte des tirs",len(await I())==n0-2,n0)
        # ---------- réglages ----------
        PAR=lambda i,v: e.evaluate("([i,v])=>{EPSP.set(i,v); rendre();}",[i,v])
        await neuve()
        await PAR("bask_fav",2); await touche(110,75); n=await e.evaluate("document.querySelectorAll('[data-act=htRep]').length"); await PAR("bask_fav",0); m=await e.evaluate("document.querySelectorAll('[data-act=htRep]').length"); ok("réglage : tireur gêné à chaque tir, ou jamais",n==5 and m==3,[n,m]); await PAR("bask_fav",1); await e.click("[data-act=htNon]")
        await PAR("bask_gene",["seul","gêné"]); await touche(36,75); ok("réglage : mots des deux réponses",await e.evaluate("document.querySelector('[data-k=but1]').innerText.includes('seul')")); await e.click("[data-act=htNon]"); await PAR("bask_gene",["sans défenseur devant","avec un défenseur devant"])
        await PAR("bask_ail",0); await PAR("bask_gain",0); n=await e.evaluate("document.querySelectorAll('[data-act=htPlus]').length"); ok("réglage : boutons d'appoint retirés",n==0,n)
        if SH: await e.screenshot(path=SH+"h-sobre.png")
        await PAR("bask_ail",1); await PAR("bask_gain",1)
        await PAR("bask_ind",0); ok("réglage : pourcentages à la fin seulement",await e.evaluate("!document.querySelector('.ht-i')")); await PAR("bask_ind",1)
        for i in range(7): await touche(30+i*8,20+i*12); await rep("perte")
        await PAR("bask_trace",5); n=await e.evaluate("document.querySelectorAll('.ht-k').length"); await PAR("bask_trace",0); m=await e.evaluate("document.querySelectorAll('.ht-k').length"); ok("réglage : 5 dernières actions, ou toutes",n==5 and m==7,[n,m])
        await PAR("bask_saisie",1); ok("réglage : compteurs imposés, sans bascule",await e.evaluate("!document.querySelector('.ht')&&!document.querySelector('[data-act=htSet]')&&!!document.querySelector('.cpt')"))
        await PAR("bask_saisie",2); ok("réglage : terrain imposé, sans bascule",await e.evaluate("!!document.querySelector('.ht')&&!document.querySelector('[data-act=htSet]')")); await PAR("bask_saisie",0)
        await p.goto(B+"?ouvrir=param&q=terrain"); await p.wait_for_timeout(2500); n=await p.evaluate("document.body.innerText.includes('comment les élèves notent')"); ok("les réglages sont dans ⚙ Réglages",n)
        x=await p.evaluate("(()=>{const a=document.createElement('a');a.href='?ouvrir=param&q=sur%20le%20terrain';return a.search})()"); await p.goto(B+x); await p.wait_for_timeout(2500); n=await p.evaluate("[...document.querySelectorAll('*')].filter(e=>!e.children.length&&/comment les élèves notent|le tireur est gêné|Actions dessinées/.test(e.textContent)&&e.offsetParent).length"); ok("« Régler cette observation » ouvre les bons réglages",n>=3,n)
        # ---------- côté, tailles ----------
        for w,hh in [(390,780),(768,1024),(1280,800),(844,390)]:
            await e.set_viewport_size({"width":w,"height":hh}); await e.wait_for_timeout(350)
            for et in ("vide","rep"):
                if et=="rep": await touche(36,75)
                r=await e.evaluate("""()=>{const H=document.querySelector('.ht').getBoundingClientRect(),t=document.querySelector('.ht-t').getBoundingClientRect(),B=[...document.querySelectorAll('.ht button')].map(b=>{const r=b.getBoundingClientRect();return [b.innerText.slice(0,18),Math.round(r.width),Math.round(r.height),r.right<=innerWidth+1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.top>=-1&&[[.5,.5],[.5,.06],[.5,.94]].every(q=>b.contains(document.elementFromPoint(r.left+r.width*q[0],r.top+r.height*q[1]))), b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1]});
                  const R=[...document.querySelectorAll('.ht-r>*')].map(x=>x.getBoundingClientRect());let ch=0;for(let i=1;i<R.length;i++) if(R[i].top<R[i-1].bottom-1) ch++;
                  return {deb:document.documentElement.scrollWidth>innerWidth+1,bas:Math.round(H.bottom-innerHeight),t:[Math.round(t.width),Math.round(t.height),t.bottom<=innerHeight+1],pet:B.filter(b=>b[2]<43||b[1]<43),hors:B.filter(b=>!b[3]),coupe:B.filter(b=>!b[4]),ch}}""")
                ok(f"{w}×{hh} {et} : tout à l'écran, rien de coupé, terrain carré",not r["deb"] and r["bas"]<=1 and r["t"][0]==r["t"][1] and r["t"][2] and not r["pet"] and not r["hors"] and not r["coupe"] and not r["ch"],r)
                if et=="vide": t0=r["t"]
                else: ok(f"{w}×{hh} : le terrain ne change pas de taille pendant la question",t0==r["t"],[t0,r["t"]]); print("   terrain",r["t"][0],"px")
                if SH: await e.screenshot(path=SH+f"h-{w}-{et}2.png")
            x=await e.evaluate("HT.q"); ok(f"{w}×{hh} : l'endroit touché est le bon",abs(x[0]-36)<1.2 and abs(x[1]-75)<1.2,x)
            await e.click("[data-act=htNon]"); await e.click("[data-act=htTour]"); await e.wait_for_timeout(150); await touche(36,30); x=await e.evaluate("HT.q"); ok(f"{w}×{hh} : changer de côté garde les mêmes endroits",abs(x[0]-36)<1.2 and abs(x[1]-30)<1.2,x); await e.click("[data-act=htNon]"); await e.click("[data-act=htTour]")
        ok("aucune erreur de page",not errs,errs); await b.close()
    print(f"{sum(OK)}/{len(OK)}"); srv.terminate(); sys.exit(0 if all(OK) else 1)
asyncio.run(main())
