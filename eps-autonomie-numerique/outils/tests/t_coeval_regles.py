# CO Course (30/11/2026) : 🧮 mes règles de calcul (règles du protocole = mêmes degrés, règle modifiée prise en compte,
# textes modifiés → avertissement, textes d'après les règles, proposition de Claude simulée) ; pleine largeur sur tablette
import asyncio,sys,subprocess,time,tempfile,os,json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
SH=tempfile.mkdtemp(prefix="eps-coer-")
ROOT=sys.argv[1]; PORT=8885
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
SEED="""()=>{ C.parcours[0].max=20; C.parcours[0].nb=4; C.parcours[0].oblig=0; C.parcours[1].oblig=0; C.demo=false; C.alt={}; C.corr={}; C.niv=true; C.ncfg={attF:4,attG:4,avance:0};
  C.balises.forEach(b=>{ b.niv=[31,32].includes(+b.n)?1:[33,34].includes(+b.n)?2:1; }); LS.set("conf",C);
  const res={}, t0=Date.now()-3600e3, cd=n=>balise(n).code;
  const run=(plan,found,dur)=>{ const r={k:0,plan,prevu:plan.slice(),debut:t0,saisies:[],idx:0,ress:{}}; plan.forEach((n,i)=>{punch(r,found.includes(n)?cd(n):"ZZZ"); r.saisies[r.saisies.length-1].t=t0+(i+1)*60000;}); r.fin=t0+dur*60000; return packRun(r); };
  const mk=(prenom,classe,plan,found)=>{ const me={prenom,nom:"TEST",classe,prof:"Enseignant 1"}; me.id=studentId(me); res[me.id]={me,runs:[run(plan,found,15),null],recu:Date.now()}; C.sexe=C.sexe||{}; C.sexe[me.id]="F"; };
  mk("Alice","TMELEC",[31,32,33,34],[31,32,33,34]); mk("Chloé","TMELEC",[33,34,31,32],[33,34,31]); mk("Bruno","TMELEC",[31,32,33,34],[31,33]); mk("Dina","TMELEC",[33,34,31,32],[33,34]);
  LS.set("conf",C); LS.set("res",res); LS.set("pf",""); }"""
DEG="()=>noteList('').map(x=>[x.me.prenom,noteProp(x,null,'4-4').d])"
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('coe.tpw',JSON.stringify('x'))}catch(e){}")
        p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B+"co-eval/?console=res"); await p.wait_for_timeout(3000); await p.evaluate(SEED); await p.reload(); await p.wait_for_timeout(3000)
        await p.evaluate("go('prof','note')"); await p.wait_for_timeout(700); await p.click("#nGen"); await p.wait_for_timeout(700)
        w=await p.evaluate("document.querySelector('main').getBoundingClientRect().width"); ok(w>1100,"tablette / ordinateur : toute la largeur (%d px)"%w)
        d0=await p.evaluate(DEG); print(d0)
        ok(len(set(json.dumps(x[1]) for x in d0))>1,"élèves aux degrés variés")
        await p.click("#t-note [data-rgopen], [data-rgopen]"); await p.wait_for_timeout(500)
        for k in range(4): await p.click('[data-rp="%d"]'%k); await p.wait_for_timeout(150)
        await p.click("#rgEs"); await p.wait_for_timeout(300)
        ok(await p.locator("td[style*=\"fff1e4\"]").count()==0,"essai : règles du protocole = mêmes degrés (aucun changement)")
        await p.screenshot(path=os.path.join(SH,"regles.png"),full_page=False)
        await p.click("#rgOk"); await p.wait_for_timeout(600)
        ok(await p.evaluate("rgOn()"),"mes règles activées")
        d1=await p.evaluate(DEG); ok(d1==d0,"mêmes degrés avec les règles du protocole")
        ok("ma règle" in await p.evaluate("()=>JSON.stringify(LS.get(NK(),{}))"),"le détail de la note cite la règle appliquée")
        # AFL1 (2) : 1 oubli toléré → Chloé (1 oubli) n'est plus au degré 2 par l'oubli
        await p.evaluate("()=>{const r=JSON.parse(JSON.stringify(C.ncfg.rg));r.el[1].r[1].si[0][2]=2;C.ncfg={...C.ncfg,rg:r};const L=noteList('');renote(L,L.map(x=>x.me.id))}")
        ch=await p.evaluate("()=>{const x=noteList('').find(y=>y.me.prenom=='Chloé');return [noteData(x).oublis,noteProp(x,null,'4-4').d[1],LS.get(NK(),{})[x.me.id].d[1]]}")
        ch0=[x[1][1] for x in d0 if x[0]=="Chloé"][0]
        ok(ch[0]==1 and ch0==1 and ch[1]!=1 and ch[2]==ch[1],"Chloé (1 oubli) : degré %d → %d avec « oublis ≥ 2 », note recalculée"%(ch0+1,ch[1]+1))
        # éditeur : changer une valeur à la main puis enregistrer
        await p.evaluate("go('prof','conf')"); await p.wait_for_timeout(500)
        ok("mes règles écrites" in await p.locator(".card").first.inner_text() or "mes règles écrites" in await p.locator("main").inner_text(),"⚙ Paramètres : « Calcul des degrés : mes règles écrites »")
        await p.click("main [data-rgopen]"); await p.wait_for_timeout(400)
        await p.fill('[data-cv="1.1.0"]',"3"); await p.dispatch_event('[data-cv="1.1.0"]',"change"); await p.click("#rgOk"); await p.wait_for_timeout(500)
        ok(await p.evaluate("C.ncfg.rg.el[1].r[1].si[0][2]")==3,"valeur modifiée dans la fenêtre et enregistrée")
        # texte modifié → avertissement
        await p.evaluate("()=>{const c={...C.ncfg};c.gt={...(c.gt||{}),2:{d:['moins de la moitié','','','au moins 3 balises de niveau 2']}};C.ncfg=c;confChanged()}"); await p.evaluate("go('prof','note')"); await p.wait_for_timeout(500)
        ok(await p.locator("text=Grille modifiée depuis tes règles").count()>=1,"texte modifié : avertissement dans l'onglet Note")
        # textes d'après les règles
        await p.click("text=🧮 Revoir mes règles"); await p.wait_for_timeout(400)
        p.once("dialog",lambda d: asyncio.ensure_future(d.accept()))
        await p.click('[data-rtx="0"]'); await p.wait_for_timeout(300)
        if await p.locator(".epsc-ok, [data-epsc-ok]").count(): await p.click(".epsc-ok, [data-epsc-ok]")
        else:
            btn=p.locator("button:has-text('Remplacer')")
            if await btn.count(): await btn.last.click()
        await p.wait_for_timeout(400)
        t0=await p.evaluate("gridTxt(0).d"); ok("points rapportés" in t0[3],"textes de l'AFL1 (1) écrits d'après les règles : "+t0[3][:60])
        # Claude simulé
        await p.evaluate("""()=>{window.EPSD=window.EPSD||{};EPSD.post=async q=>({ok:true,regles:{el:[{k:2,regles:[{si:[["n2",">=",3]],d:4},{si:[["pcproj","<",50]],d:1},{si:[["bidon",">=",1]],d:3}],sinon:2,remarque:"« au moins 3 balises de niveau 2 » traduit par n2 ≥ 3"}]}})}""")
        await p.click("#rgAi"); await p.wait_for_timeout(600)
        ok(await p.locator("text=Règles proposées d'après tes textes").count()==1,"✨ proposition de Claude affichée pour relecture")
        await p.click("#raY"); await p.wait_for_timeout(300)
        ok(await p.evaluate("C.ncfg.rg.el[2].r.length")!=2 ,"rien d'enregistré avant ✓")
        await p.click("#rgOk"); await p.wait_for_timeout(500)
        r2=await p.evaluate("C.ncfg.rg.el[2]"); ok(len(r2["r"])==2 and r2["r"][0]["si"][0][0]=="n2","règle « n2 ≥ 3 » reprise, condition inconnue écartée")
        ok(not await p.locator("text=Grille modifiée depuis tes règles").count(),"règles réenregistrées : plus d'avertissement")
        # modèle « attendues + toutes les balises difficiles » (01/12/2026)
        await p.click("[data-rgopen]"); await p.wait_for_timeout(300); await p.click('[data-rmod="1"]'); await p.wait_for_timeout(300)
        await p.click("#rgOk"); await p.wait_for_timeout(500)
        mm=await p.evaluate("()=>noteList('').map(x=>{const v=noteData(x),V=rgVals(v,ncfg());return [x.me.prenom,V.ecatt,V.nhm,V.nhd,noteProp(x,null,'4-4').d[1]+1]})"); print(mm)
        ok(all((r[4]==4)<=(r[1]>=0 and r[2]==0) for r in mm) and all(r[3]>0 for r in mm),"modèle : degré 4 ⇔ attendues atteintes et aucune balise difficile oubliée")
        # retour au protocole
        await p.click("[data-rgopen]"); await p.wait_for_timeout(300); await p.click('[name="rgOn"][value="0"]'); await p.click("#rgOk"); await p.wait_for_timeout(500)
        d2=await p.evaluate(DEG); ok(not await p.evaluate("rgOn()"),"retour aux règles du protocole")
        ok(not errs,"aucune erreur "+str(errs[:3]))
        await b.close()
    print("captures :",SH); print(len(KO),"problème(s)")
asyncio.run(main()); srv.terminate()
