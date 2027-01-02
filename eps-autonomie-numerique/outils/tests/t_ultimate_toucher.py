# Ultimate : « Notre attaque » en touchant le terrain (02/01/2027, même principe que handball et basket). python3 t_ultimate_toucher.py <racine du dépôt>   (SHOTS=dossier/ pour les captures)
# Compare champ par champ avec la façon d'avant (compteurs + carte des possessions), puis annulation, réglages, quatre tailles.
import asyncio,sys,subprocess,time,json,os
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]; SH=os.environ.get("SHOTS","")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8874","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8874/eps-autonomie-numerique/ultimate/"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Chloé LAURENT","Adam MICHEL"]
SEED="window.EPS_TR=1;try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));}catch(e){}"
TEACH="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
# (x, y dans le repère 200 × 74, attaque vers la droite, réponse) ; None = bouton
JEU=[(None,"s1"),(None,"s0"),(None,"s2"),(185,30,"pt"),(None,"s1"),(140,60,"p0"),(50,20,"p2"),(None,"gain"),(175,10,"p1"),(100,40,"p3")]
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
        I=lambda: e.evaluate("(()=>{const I=JSON.parse(localStorage['ult.v1']).items; return Object.keys(I).filter(k=>k[0]==='o'&&k[1]==='|'&&!I[k].del).map(k=>Object.assign({id:k},I[k]))})()")
        async def liste():
            await e.evaluate("aller('obs')"); await e.wait_for_timeout(250)
        async def neuve(ty="coll"):
            await liste(); await e.click(f"[data-act=obsNew][data-ty={ty}]"); await e.wait_for_timeout(250); await e.click("[data-act=obsGo]"); await e.wait_for_timeout(300)
        async def touche(x,y):
            u,v=await e.evaluate("([x,y])=>htXY(x,y)",[x,y]); bb=await e.locator(".ht-t").bounding_box(); W,H=await e.evaluate("htDim()")
            await e.mouse.click(bb["x"]+bb["width"]*(u+4)/(W+8),bb["y"]+bb["height"]*(v+4)/(H+8)); await e.wait_for_timeout(120)
        async def rep(k): await e.click(f"[data-act=htRep][data-k={k}]"); await e.wait_for_timeout(120)
        async def joue(J):
            for a in J:
                if a[0] is None: await e.click(f"[data-act=htPlus][data-k={a[1]}]"); await e.wait_for_timeout(80)
                else: await touche(a[0],a[1]); await rep(a[2])
        # ---------- la liste ----------
        await liste(); t=await e.evaluate("[...document.querySelectorAll('[data-act=obsNew]')].map(x=>x.dataset.ty)")
        ok("sur le terrain : la carte des possessions est dans « Notre attaque » (2 fiches au lieu de 3)",t==["coll","ind"],t)
        await neuve(); ok("la fiche s'ouvre sur le terrain",await e.evaluate("!!document.querySelector('.ht .ht-t')"))
        if SH: await e.screenshot(path=SH+"u-1280-vide.png")
        await touche(185,30); n=await e.evaluate("[...document.querySelectorAll('[data-act=htRep]')].map(b=>b.dataset.k)"); ok("dans l'en-but visé : point ou quatre façons de perdre",n==["pt","p0","p1","p2","p3"],n)
        if SH: await e.screenshot(path=SH+"u-1280-rep.png")
        await touche(100,40); n=await e.evaluate("[...document.querySelectorAll('[data-act=htRep]')].map(b=>b.dataset.k)"); ok("ailleurs : pas de point possible",n==["p0","p1","p2","p3"],n)
        await e.click("[data-act=htNon]"); await joue(JEU[:3]); ok("la possession en cours compte les passes",await e.evaluate("document.querySelector('.ht-r h3').innerText.includes('3 passes réussies')")); await joue(JEU[3:])
        if SH: await e.screenshot(path=SH+"u-1280-plein.png")
        C=[1,4,4,3,1,1]; T=await I(); co=next(o for o in T if o["ty"]=="coll"); ca=next(o for o in T if o["ty"]=="carte"); ok("compteurs : point 1, perdus 4, passes 4, vers l'avant 3, longue 1, gagné 1",co["c"]==C,co["c"])
        ok("une seule carte, liée à la fiche",len([o for o in T if o["ty"]=="carte"])==1 and ca["lie"]==co["id"] and ca["id"]==co["id"]+"t",ca)
        att=[[a[0],a[1],1 if a[2]=="pt" else 0] for a in JEU if a[0] is not None]
        ok("les cinq possessions sont au bon endroit",len(ca["pos"])==5 and all(abs(a[0]-b[0])<1 and abs(a[1]-b[1])<1 and a[2]==b[2] for a,b in zip(att,ca["pos"])),ca["pos"])
        ok("la cause est gardée",[a.get("r") for a in co["act"] if a["k"]=="perdu"]==[0,2,1,3],co["act"])
        # ---------- annuler ----------
        txt=await e.inner_text("[data-act=obsAnnuler]"); ok("« Annuler » dit la dernière action","trop de temps" in txt,txt)
        await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(150); T=await I(); co=next(o for o in T if o["ty"]=="coll"); ca=next(o for o in T if o["ty"]=="carte"); ok("annuler retire tout d'un coup",co["c"]==[1,3,4,3,1,1] and len(ca["pos"])==4 and len(co["act"])==9,[co["c"],len(ca["pos"])])
        await joue([(None,"s2")]); await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(100); v=await e.evaluate("stGet(S.oid).c"); ok("annuler une passe longue retire ses trois compteurs",v==[1,3,4,3,1,1],v); await joue(JEU[-1:])
        ind=await e.evaluate("indic(stGet(S.oid)).map(i=>i.v)"); indT=await e.evaluate("indic(stGet(S.oid+'t')).map(i=>[i.v,i.l])")
        await e.click("[data-act=htSet][data-m=c]"); await e.wait_for_timeout(200); v=await e.evaluate("[...document.querySelectorAll('.cpt b')].map(x=>+x.textContent)"); ok("bascule en pleine fiche : les compteurs ont les mêmes nombres",v==C,v)
        await e.click("[data-act=cpt][data-i='0']"); await e.click("[data-act=obsAnnuler]"); await e.wait_for_timeout(150); v=await e.evaluate("stGet(S.oid).c"); ok("annuler marche aussi après la bascule",v==C,v)
        await e.click("[data-act=htSet][data-m=t]"); await e.wait_for_timeout(200); await e.click("[data-act=obsFin]"); await e.wait_for_timeout(300)
        T=await I(); ok("terminer ferme la fiche et sa carte",all(o["st"]==1 and "h" not in o for o in T),T)
        x=await e.evaluate("document.body.innerText"); ok("fiche finie : la carte et les causes","Où finissent les possessions" in x and "Comment le disque est perdu" in x and "Disque échappé" in x)
        if SH: await e.screenshot(path=SH+"u-finie.png",full_page=True)
        await liste(); n=await e.evaluate("document.querySelector('#vue').innerText.split('Carte des possessions').length-1"); ok("la liste du jour ne montre qu'une fiche",n==0,n)
        # ---------- la façon d'avant ----------
        await e.evaluate("localStorage.setItem('eps.ultimate.saisie','c')"); await neuve(); app=0
        M={"s0":[2],"s1":[2,3],"s2":[2,3,4],"pt":[0],"gain":[5],"p0":[1],"p1":[1],"p2":[1],"p3":[1]}
        for a in JEU:
            for i in M[a[-1]]: await e.click(f"[data-act=cpt][data-i='{i}']"); app+=1; await e.wait_for_timeout(60)
        a=await e.evaluate("stGet(S.oid).c"); i2=await e.evaluate("indic(stGet(S.oid)).map(i=>i.v)"); ok("mêmes compteurs et mêmes pourcentages que la façon d'avant",a==C and i2==ind,[a,i2,ind]); await e.click("[data-act=obsFin]")
        await neuve("carte")
        for x,y,k in att:
            bb=await e.locator("#posZone svg").bounding_box(); vb=await e.evaluate("(()=>{const s=document.querySelector('#posZone svg'),q=s.createSVGPoint();q.x=%f;q.y=%f;const r=q.matrixTransform(s.getScreenCTM());return [r.x,r.y]})()"%(x,y)); await e.mouse.click(*vb); await e.wait_for_timeout(150); await e.click(f"[data-act=posOk][data-ok='{k}']"); await e.wait_for_timeout(150); app+=2
        i3=await e.evaluate("indic(stGet(S.oid)).map(i=>[i.v,i.l])"); ok("même carte (zones et réussite) que la façon d'avant",i3==indT,[i3,indT]); await e.click("[data-act=obsFin]"); ne=sum(1 if a[0] is None else 2 for a in JEU); ok(f"appuis pour les mêmes 10 actions : {ne} au lieu de {app}",ne<app)
        await e.evaluate("S.eq=stGet(S.oid).eq; aller('bilan')"); await e.wait_for_timeout(300); n=await e.evaluate("document.querySelectorAll('.ht-f .ht-k').length"); ok("bilan : les dix possessions sur la même carte",n==10,n)
        if SH: await e.screenshot(path=SH+"u-bilan.png",full_page=True)
        await e.evaluate("localStorage.setItem('eps.ultimate.saisie','t')"); await neuve(); await touche(185,30); await rep("pt"); n0=len(await I()); await e.evaluate("A.obsSuppr()"); await e.wait_for_timeout(200); ok("supprimer enlève aussi la carte",len(await I())==n0-2,n0)
        # ---------- réglages ----------
        PAR=lambda i,v: e.evaluate("([i,v])=>{EPSP.set(i,v); rendre();}",[i,v])
        K=lambda s: e.evaluate("s=>document.querySelectorAll(s).length",s)
        await neuve(); await PAR("ult_cause",0); await touche(100,40); n=await K("[data-act=htRep]"); await rep("p"); ok("réglage : « disque perdu » suffit",n==1 and (await e.evaluate("stGet(S.oid).c[1]"))==1,n); await PAR("ult_cause",1)
        await PAR("ult_pas",2); n=await K("[data-act=htPlus]"); await e.click("[data-act=htPlus][data-k=s]"); await PAR("ult_pas",0); m=await K("[data-act=htPlus]"); await PAR("ult_gain",0); r=await K("[data-act=htPlus]"); ok("réglage : un bouton de passe, aucun, pas de disque gagné",[n,m,r]==[2,1,0],[n,m,r]); await PAR("ult_pas",1); await PAR("ult_gain",1)
        await PAR("ult_ind",0); ok("réglage : pourcentages à la fin seulement",not await K(".ht-i")); await PAR("ult_ind",1)
        for i in range(6): await touche(60+i*12,10+i*10); await rep("p0")
        await PAR("ult_trace",5); n=await K(".ht-k"); await PAR("ult_trace",0); m=await K(".ht-k"); ok("réglage : 5 dernières, ou toutes",n==5 and m==7,[n,m])
        await PAR("ult_saisie",1); ok("réglage : compteurs imposés",not await K(".ht") and not await K("[data-act=htSet]") and await K(".cpt")); await PAR("ult_saisie",2); ok("réglage : terrain imposé",await K(".ht") and not await K("[data-act=htSet]")); await PAR("ult_saisie",0)
        await e.evaluate("(()=>{const o=stGet(S.oid);o.simple=1;stPut(S.oid,o);rendre()})()"); n=await K("[data-act=htPlus]"); await touche(100,40); m=await K("[data-act=htRep]"); ok("fiche simplifiée : un bouton de passe, une seule réponse",[n,m]==[1,1],[n,m]); await e.click("[data-act=htNon]"); await e.evaluate("(()=>{const o=stGet(S.oid);o.simple=0;stPut(S.oid,o);rendre()})()")
        await p.goto(B+"?ouvrir=param&q=sur%20le%20terrain"); await p.wait_for_timeout(2500); n=await p.evaluate("[...document.querySelectorAll('*')].filter(e=>!e.children.length&&/comment les élèves notent|quatre façons de perdre|Possessions dessinées/.test(e.textContent)&&e.offsetParent).length"); ok("« Régler cette page » trouve les réglages",n>=3,n)
        # ---------- côté, tailles ----------
        for w,hh in [(390,780),(768,1024),(1280,800),(844,390)]:
            await e.set_viewport_size({"width":w,"height":hh}); await e.wait_for_timeout(350)
            for et in ("vide","rep"):
                if et=="rep": await touche(185,30)
                r=await e.evaluate("""()=>{const H=document.querySelector('.ht').getBoundingClientRect(),t=document.querySelector('.ht-t').getBoundingClientRect(),B=[...document.querySelectorAll('.ht button')].map(b=>{const r=b.getBoundingClientRect();return [b.innerText.slice(0,18),Math.round(r.width),Math.round(r.height),r.right<=innerWidth+1&&r.left>=-1&&r.bottom<=innerHeight+1&&r.top>=-1&&[[.5,.5],[.5,.06],[.5,.94]].every(q=>b.contains(document.elementFromPoint(r.left+r.width*q[0],r.top+r.height*q[1]))), b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1]});
                  const R=[...document.querySelectorAll('.ht-r>*')].filter(x=>!x.closest('.sta')||!x.matches('.ht-g')).map(x=>x.getBoundingClientRect());let ch=0;for(let i=1;i<R.length;i++) if(R[i].top<R[i-1].bottom-1) ch++;
                  return {deb:document.documentElement.scrollWidth>innerWidth+1,bas:Math.round(H.bottom-innerHeight),t:[Math.round(t.width),Math.round(t.height),t.bottom<=innerHeight+1],pet:B.filter(b=>b[2]<43||b[1]<43),hors:B.filter(b=>!b[3]),coupe:B.filter(b=>!b[4]),ch}}""")
                ok(f"{w}×{hh} {et} : tout à l'écran, rien de coupé, terrain non déformé",not r["deb"] and r["bas"]<=1 and abs(max(r["t"][:2])/min(r["t"][:2])-208/82)<.03 and r["t"][2] and not r["pet"] and not r["hors"] and not r["coupe"] and not r["ch"],r)
                if et=="vide": t0=r["t"]
                else: ok(f"{w}×{hh} : le terrain ne change pas de taille pendant la question",t0==r["t"],[t0,r["t"]]); print("   terrain",r["t"][0],"px")
                if SH: await e.screenshot(path=SH+f"u-{w}-{et}2.png")
            x=await e.evaluate("HT.q"); ok(f"{w}×{hh} : l'endroit touché est le bon",abs(x[0]-185)<1.5 and abs(x[1]-30)<1.5,x)
            await e.click("[data-act=htNon]"); await e.click("[data-act=htTour]"); await e.wait_for_timeout(150); await touche(150,60); x=await e.evaluate("HT.q"); ok(f"{w}×{hh} : changer de côté garde les mêmes endroits",abs(x[0]-150)<1.5 and abs(x[1]-60)<1.5,x); await e.click("[data-act=htNon]"); await e.click("[data-act=htTour]")
        ok("aucune erreur de page",not errs,errs); await b.close()
    print(f"{sum(OK)}/{len(OK)}"); srv.terminate(); sys.exit(0 if all(OK) else 1)
asyncio.run(main())
