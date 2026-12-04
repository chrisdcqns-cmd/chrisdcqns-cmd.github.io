# CO Course (30/11/2026) : ⚖ points des AFL réglables (AFL1 élément 1 / élément 2, AFL2 + AFL3), total 20 exigé,
# Excel recalculé avec ces points ; bouton Accueil fixé dans le bandeau ; pastille 🩹 jamais vue des élèves
import asyncio,sys,subprocess,time,tempfile,os,shutil
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
SH=tempfile.mkdtemp(prefix="eps-coep-")
ROOT=sys.argv[1]; PORT=8884
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
SEED="""()=>{ C.parcours[0].max=20; C.parcours[0].nb=4; C.parcours[0].oblig=0; C.parcours[1].oblig=0; C.demo=false; C.alt={}; C.corr={}; C.niv=true; C.ncfg={attF:4,attG:4,avance:0};
  C.balises.forEach(b=>{ b.niv=[31,32].includes(+b.n)?1:[33,34].includes(+b.n)?2:1; }); LS.set("conf",C);
  const res={}, t0=Date.now()-3600e3, cd=n=>balise(n).code;
  const run=(plan,found,dur)=>{ const r={k:0,plan,prevu:plan.slice(),debut:t0,saisies:[],idx:0,ress:{}}; plan.forEach((n,i)=>{punch(r,found.includes(n)?cd(n):"ZZZ"); r.saisies[r.saisies.length-1].t=t0+(i+1)*60000;}); r.fin=t0+dur*60000; return packRun(r); };
  const mk=(prenom,classe,plan,found)=>{ const me={prenom,nom:"TEST",classe,prof:"Enseignant 1"}; me.id=studentId(me); res[me.id]={me,runs:[run(plan,found,15),null],recu:Date.now()}; C.sexe=C.sexe||{}; C.sexe[me.id]="F"; };
  mk("Alice","TMELEC",[31,32,33,34],[31,32,33,34]); mk("Chloé","TMELEC",[33,34,31,32],[33,34,31]);
  LS.set("conf",C); LS.set("res",res); LS.set("pf",""); }"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900},accept_downloads=True)
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('coe.tpw',JSON.stringify('x'))}catch(e){}")
        p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B+"co-eval/?console=res"); await p.wait_for_timeout(3000); await p.evaluate(SEED); await p.reload(); await p.wait_for_timeout(3000)
        await p.evaluate("go('prof','note')"); await p.wait_for_timeout(700); await p.click("#nGen"); await p.wait_for_timeout(700)
        d0=await p.evaluate("()=>{const x=allStudents().find(y=>y.me.prenom=='Alice');return noteProp(x)}")
        ok(await p.locator("#nPa").count()==1,"onglet Note : bouton « ⚖ Points et répartition des AFL »")
        await p.click("#nPa"); await p.wait_for_timeout(500)
        ok(await p.locator("#gePa").is_visible(),"la fenêtre s'ouvre sur les points des AFL")
        await p.screenshot(path=os.path.join(SH,"points.png"))
        # total ≠ 20 refusé
        await p.fill('[data-pa="0"]',"8"); await p.dispatch_event('[data-pa="0"]',"change"); await p.wait_for_timeout(200)
        await p.click("#geOk"); await p.wait_for_timeout(300)
        ok(await p.locator("#gePa").count()==1 and not (await p.evaluate("(C.ncfg||{}).pa")),"total 22 : refusé, rien d'enregistré")
        await p.click('[data-pz="7,5,8"]'); await p.wait_for_timeout(200); await p.click("#geOk"); await p.wait_for_timeout(600)
        ok(await p.evaluate("JSON.stringify([C.ncfg.pa,C.ncfg.pq])")=="[[7,5],8]","modèle Bac pro 7 + 5 · 8 enregistré")
        d=await p.evaluate("()=>{const x=allStudents().find(y=>y.me.prenom=='Alice');return noteProp(x)}")
        ex=await p.evaluate("(d)=>{const b=(k,dd,rt)=>{const q=deg1(k,dd);return q25(q[0]+(q[1]-q[0])*rt)};return [b(0,d.d[0],d.ratios[0]),b(1,d.d[1],d.ratios[1])]}",d)
        ok(d["d"]==d0["d"] and d["a"][:2]==ex and d["a"][0]<=7 and d["a"][1]<=5,"Alice : mêmes degrés, points AFL1 sur 7 et 5 (%s, avant %s)"%(d["a"],d0["a"]))
        nt=await p.evaluate("()=>{const x=allStudents().find(y=>y.me.prenom=='Alice');return LS.get(NK(),{})[x.me.id].prop}")
        ok(nt==d["tot"],"note déjà générée recalculée (%s)"%nt)
        await p.evaluate("()=>noteBig(noteList(''),noteList('')[0].me.id)"); await p.wait_for_timeout(400)
        t=await p.locator(".modal.big").inner_text(); ok("AFL1 · 12 pts" in t and "/ 7" in t and "/ 5" in t,"évaluation en grand : AFL1 · 12 pts, éléments / 7 et / 5")
        await p.click("#bgX")
        # AFL2 + AFL3 sur 8, répartitions inchangées ; Excel recalculé
        async with p.expect_download() as dl: await p.evaluate("notesXlsx('')")
        dd=await dl.value; fx=os.path.join(SH,"notes.xlsx"); await dd.save_as(fx)
        import openpyxl; ws=openpyxl.load_workbook(fx)["Tous"]; hd=[x.value for x in ws[1]]
        ok("AFL1 (1) /7" in hd and "AFL1 (2) /5" in hd,"Excel : colonnes AFL1 (1) /7 et AFL1 (2) /5")
        out=os.path.join(SH,"lo"); os.makedirs(out); subprocess.run(["soffice","--headless","--calc","--convert-to","xlsx","--outdir",out,fx],capture_output=True,timeout=120)
        w=openpyxl.load_workbook(os.path.join(out,"notes.xlsx"),data_only=True)["Tous"]; H={h:i for i,h in enumerate(hd)}
        rc=[x[H["Note proposée /20"]] for x in w.iter_rows(min_row=2,values_only=True)]; js=await p.evaluate("()=>noteRows('').map(r=>r.prop)")
        ok(rc==js,"Excel recalculé par LibreOffice = notes de l'appli (%s / %s)"%(rc,js))
        # retour au modèle général
        await p.click("#nPa"); await p.wait_for_timeout(300); await p.click('[data-pz="6,6,8"]'); await p.wait_for_timeout(200); await p.click("#geOk"); await p.wait_for_timeout(400)
        ok(await p.evaluate("!('pa' in (C.ncfg||{}))"),"retour à 6 + 6 · 8 : réglage retiré")
        # ⚙ Paramètres : règles de notation en tête (niveaux comparés, balises attendues)
        await p.evaluate("go('prof','conf')"); await p.wait_for_timeout(600)
        ok(await p.locator('[data-gr="niv"]').is_visible(),"⚙ Paramètres : cadre « Règles de notation » avec « 🏷 Niveaux et nombre de balises »")
        await p.click('[data-gr="niv"]'); await p.wait_for_timeout(500)
        await p.select_option("#geH","3"); await p.wait_for_timeout(200); await p.select_option("#geL","2"); await p.wait_for_timeout(200)
        await p.fill("#geAf","10"); await p.dispatch_event("#geAf","change"); await p.fill("#geAg","12"); await p.dispatch_event("#geAg","change")
        await p.click("#geOk"); await p.wait_for_timeout(600)
        cf=await p.evaluate("JSON.stringify([C.ncfg.nh,C.ncfg.nl,C.ncfg.attF,C.ncfg.attG])"); ok(cf=="[3,2,10,12]","N3 comparées aux N2, 10 / 12 balises attendues enregistrées (%s)"%cf)
        t=await p.locator(".card").first.inner_text(); ok("N3" in t and "N2" in t and "filles 10" in t,"le cadre résume les nouvelles règles")
        await p.screenshot(path=os.path.join(SH,"param.png"))
        # bouton Accueil dans le bandeau, pas déplaçable
        hb=await p.evaluate("(()=>{const b=document.getElementById('eps-home');return b?[b.parentElement.tagName,getComputedStyle(b).position]:null})()")
        ok(hb and hb[0]=="HEADER" and hb[1]!="fixed","Accueil dans le bandeau de CO Course (%s)"%hb)
        ok(not errs,"aucune erreur "+str(errs[:3]))
        # téléphone d'élève : bandeau, pastille 🩹 jamais visible
        c2=await b.new_context(service_workers="block",viewport={"width":390,"height":800},is_mobile=True,has_touch=True)
        q=await c2.new_page(); await q.goto(B+"co-eval/?console=res"); await q.wait_for_timeout(3000)
        hb=await q.evaluate("(()=>{const b=document.getElementById('eps-home');if(!b)return null;const r=b.getBoundingClientRect();return [b.parentElement.tagName,getComputedStyle(b).position,Math.round(r.top)]})()")
        ok(hb and hb[0]=="HEADER" and hb[1]!="fixed" and hb[2]<80,"téléphone d'élève : Accueil fixé en haut, dans le bandeau (%s)"%hb)
        box=await q.locator("#eps-home").bounding_box(); await q.mouse.move(box["x"]+10,box["y"]+10); await q.mouse.down(); await q.mouse.move(box["x"]+150,box["y"]+300,steps=8); await q.mouse.up(); await q.wait_for_timeout(200)
        box2=await q.locator("#eps-home").bounding_box(); ok(abs(box2["y"]-box["y"])<2,"glisser ne le déplace plus")
        await q.screenshot(path=os.path.join(SH,"eleve.png"))
        # pastille 🩹 : vue élève d'une appli à mode propre, mode commun encore ouvert
        c3=await b.new_context(service_workers="block",viewport={"width":1100,"height":800})
        await c3.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3))}catch(e){}")
        r=await c3.new_page(); await r.goto(B+"escalade/?vue=eleve&reel=1"); await r.wait_for_timeout(3500)
        await r.evaluate("()=>{const d=new Date().toISOString().slice(0,10);localStorage.setItem('eps.disp.v1',JSON.stringify({items:{x:{id:'x',nom:'Test ELEVE',du:d,au:d,u:Date.now()}}}))}"); await r.wait_for_timeout(2500)
        on=await r.evaluate("(()=>{const p=document.getElementById('epsd-pill');return p?p.classList.contains('on'):false})()")
        ok(not on,"vue élève (Escalade), mode enseignant commun ouvert : pas de pastille 🩹")
        await b.close()
    print("captures :",SH); print(len(KO),"problème(s)")
asyncio.run(main()); srv.terminate()
