# Listes d'élèves (02/12/2026, remarque de l'enseignant : « quand je modifie les listes, la sauvegarde ne se maintient pas, la liste revient à
# son état initial ») : modifier une liste dans ⚙ Réglages → Listes d'élèves (retirer, ajouter, corriger), avec des applis qui ont déjà la classe
# (Volley, Danse, Badminton, Escalade, Relais) et le partage entre tablettes ; la liste doit rester modifiée après les synchros et un rechargement.
import asyncio,sys,subprocess,time,json,urllib.request,os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
pret.MARGE = 3000  # ce test compte sur des minuteries de démarrage (cartes, relevés) : attente plus longue après l'ouverture
ROOT=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__))
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8836","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I",os.path.join(HERE,"mockgs.py")]); time.sleep(1.5)
B="http://localhost:8836/eps-autonomie-numerique/"; G="http://127.0.0.1:8899/exec"
def ctl(q=""): return json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?"+q).read())
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
SEED="""()=>{ const P=[['Alice','TEST'],['Bruno','ESSAI'],['Chloé','EXEMPLE']], E=P.map((p,i)=>({id:'e'+i,prenom:p[0],nom:p[1],ev:{},eleves:undefined}));
  localStorage.setItem('eps_volley_eval_v1',JSON.stringify({classes:[{id:'c1',nom:'2GT9',eleves:E.map(e=>({...e}))}],cur:0}));
  localStorage.setItem('danse-eps-v1',JSON.stringify({classes:[{id:'d1',nom:'2GT9',eleves:E.map(e=>({...e,groupeId:''}))}]}));
  localStorage.setItem('eps_badminton_v1',JSON.stringify({classes:[{id:'b1',nom:'2GT9',eleves:E.map(e=>({...e})),matchs:{},poules:{}}],cur:0}));
  localStorage.setItem('escalade.cl',JSON.stringify([{id:'x1',nom:'2GT9',el:P.map(p=>p[0]+' '+p[1])}])); }"""
TXT="()=>document.querySelector('#epsl-t')&&document.querySelector('#epsl-t').value.split('\\n').filter(Boolean).sort().join(' | ')"
COM="()=>{const v=JSON.parse(localStorage.getItem('eps.lists.v1')||'{}');const o=Object.values(v.items||{}).find(o=>o&&!o.del&&o.nom==='2GT9');return o?o.el.slice().sort().join(' | '):''}"
async def openEdit(p):
    await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(x=>x.remove())")
    await p.evaluate("EPSD.editLists()"); await p.wait_for_timeout(1500)
    b=p.locator("#epsl [data-k]").filter(has_text="2GT9"); await b.first.click(); await p.wait_for_timeout(500)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        ctx=await b.new_context(service_workers="block",viewport={"width":1200,"height":900})
        await ctx.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));if(!localStorage.getItem('eps.share.v1'))localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
        ctl("reset=1&fail=0&old=0&nochk=0")
        p=await ctx.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(1500); await p.evaluate(SEED); await p.reload(); await p.wait_for_timeout(5000)
        await openEdit(p); t0=await p.evaluate(TXT); print("avant :",t0)
        new="Alice TEST\nBruno ESSAÏ\nDavid NOUVEAU"
        await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}",new); await p.click("#epsl-ok"); await p.wait_for_timeout(1500)
        want="Alice TEST | Bruno ESSAÏ | David NOUVEAU"
        ok(await p.evaluate(COM)==want,"liste commune enregistrée (%s)"%await p.evaluate(COM))
        await p.locator("#epsl [data-k]").filter(has_text="2GT9").first.click(); await p.wait_for_timeout(500)
        t1=await p.evaluate(TXT); ok(t1==want,"rouverte tout de suite : la modification est là (%s)"%t1)
        await p.evaluate("document.querySelectorAll('.epsd-ov,#epsl').forEach(x=>x.closest('div[class]')&&0)")
        for _ in range(3): await p.evaluate("()=>EPSD.sync&&EPSD.sync()"); await p.wait_for_timeout(4000)
        await p.reload(); await p.wait_for_timeout(6000)
        for _ in range(2): await p.evaluate("()=>EPSD.sync&&EPSD.sync()"); await p.wait_for_timeout(4000)
        ok(await p.evaluate(COM)==want,"après synchros et rechargement : liste commune gardée (%s)"%await p.evaluate(COM))
        await openEdit(p); t2=await p.evaluate(TXT); ok(t2==want,"après rechargement : la liste modifiée s'affiche (%s)"%t2)
        # les applis reçoivent la liste
        for k,n in [("eps_volley_eval_v1","Volley"),("danse-eps-v1","Danse"),("eps_badminton_v1","Badminton")]:
            pass
        # --- modification faite depuis une appli ouverte (Réglages communs dans le bandeau d'une activité) ---
        for app in ["escalade","relais","volley","danse","badminton"]:
            await p.goto(B+app+"/"); await p.wait_for_timeout(5000)
            await openEdit(p); cur=await p.evaluate(TXT); nm="Zoé "+app.upper()
            await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}",cur.replace(" | ","\n")+"\n"+nm); await p.click("#epsl-ok"); await p.wait_for_timeout(12000)
            c=await p.evaluate(COM); ok(nm in c and c.count("|")==cur.count("|")+1,"depuis %s : l'élève ajouté reste dans la liste (%s)"%(app,c))
            await p.reload(); await p.wait_for_timeout(8000); c=await p.evaluate(COM); ok(nm in c,"depuis %s, après rechargement : toujours là"%app)
            await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(x=>x.remove())")
            await p.goto(B); await p.wait_for_timeout(4000)
            await openEdit(p); cur=await p.evaluate(TXT); await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}",cur.replace(" | ","\n").replace("\n"+nm,"").replace(nm,"")); await p.click("#epsl-ok"); await p.wait_for_timeout(8000)
            c=await p.evaluate(COM); ok(nm not in c,"retiré ensuite depuis l'accueil (%s)"%c)
        # --- depuis la console (ordinateur) : élève retiré qui ne réapparaît pas, et applis de l'appareil mises à jour ---
        await p.goto(B+"console/"); await p.wait_for_timeout(6000)
        await openEdit(p); cur=await p.evaluate(TXT); await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}",cur.replace(" | ","\n").replace("David NOUVEAU","").strip()); await p.click("#epsl-ok"); await p.wait_for_timeout(8000)
        await openEdit(p); t3=await p.evaluate(TXT); ok("David" not in t3,"console : l'élève retiré ne réapparaît pas dans l'éditeur (%s)"%t3)
        vd=await p.evaluate("()=>['eps_volley_eval_v1','danse-eps-v1','eps_badminton_v1'].map(k=>JSON.parse(localStorage.getItem(k)).classes[0].eleves.map(e=>e.prenom).join(','))")
        ok(all("David" not in x for x in vd),"console : Volley, Danse, Badminton de l'appareil suivent la liste (%s)"%vd)
        await openEdit(p); await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}",t3.replace(" | ","\n")+"\nDavid NOUVEAU"); await p.click("#epsl-ok"); await p.wait_for_timeout(6000)
        await p.goto(B); await p.wait_for_timeout(3000)
        # --- 2e tablette qui avait un envoi en attente plus ancien (ouverte hors ligne) : elle doit prendre la version modifiée ---
        ctx2=await b.new_context(service_workers="block",viewport={"width":1200,"height":900})
        await ctx2.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));if(!localStorage.getItem('eps.share.v1'))localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
        q=await ctx2.new_page(); q.on("pageerror",lambda x:errs.append(str(x)[:200])); await q.goto(B); await q.wait_for_timeout(6000)
        ok(await q.evaluate(COM)==want,"tablette 2 : reçoit la liste modifiée (%s)"%await q.evaluate(COM))
        # tablette 2 : une ancienne version en attente (hors ligne), pendant que la tablette 1 modifie à nouveau
        await ctx2.set_offline(True)
        await q.evaluate("()=>{const v=JSON.parse(localStorage.getItem('eps.lists.v1'));const o=Object.values(v.items).find(o=>o&&!o.del&&o.nom==='2GT9');o.el=['Alice TEST','Bruno ESSAÏ','David NOUVEAU','Chloé EXEMPLE'];o.rm=[];v.pend[o.id]=Date.now();v.app[o.id]=JSON.stringify(o);localStorage.setItem('eps.lists.v1',JSON.stringify(v))}")
        await p.wait_for_timeout(1200)
        await openEdit(p); await p.evaluate("v=>{const t=document.getElementById('epsl-t');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))}","Alice TEST\nBruno ESSAÏ\nDavid NOUVEAU\nEmma AJOUT"); await p.click("#epsl-ok"); await p.wait_for_timeout(1000)
        for _ in range(2): await p.evaluate("()=>EPSD.sync&&EPSD.sync()"); await p.wait_for_timeout(4000)
        want2="Alice TEST | Bruno ESSAÏ | David NOUVEAU | Emma AJOUT"
        await ctx2.set_offline(False)
        for _ in range(3): await q.evaluate("()=>EPSD.sync&&EPSD.sync()"); await q.wait_for_timeout(4500)
        ok(await q.evaluate(COM)==want2,"tablette 2 (ancienne version en attente) : prend la version plus récente (%s)"%await q.evaluate(COM))
        for _ in range(2): await p.evaluate("()=>EPSD.sync&&EPSD.sync()"); await p.wait_for_timeout(4000)
        ok(await p.evaluate(COM)==want2,"tablette 1 : sa modification n'est pas écrasée (%s)"%await p.evaluate(COM))
        # --- liste supprimée sur la tablette 1 : retirée de la tablette 2 ---
        await openEdit(p)
        await p.click("#epsl-del"); await p.wait_for_timeout(300); await p.click("#epsl-ok"); await p.wait_for_timeout(300); await p.click("#epsl-ok"); await p.wait_for_timeout(1500)
        for _ in range(2): await p.evaluate("()=>EPSD.sync&&EPSD.sync()"); await p.wait_for_timeout(4000)
        for _ in range(2): await q.evaluate("()=>EPSD.sync&&EPSD.sync()"); await q.wait_for_timeout(4500)
        ok(await q.evaluate(COM)=="","liste supprimée sur la tablette 1 : retirée de la tablette 2 (%s)"%await q.evaluate(COM))
        ok(not errs,"aucune erreur "+str(errs[:2]))
        await b.close()
    print(len(KO),"problème(s)")
asyncio.run(main()); srv.terminate(); gs.terminate()
