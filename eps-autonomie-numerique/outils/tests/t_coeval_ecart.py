# CO Course (01/12/2026) : ✂ retirer un parcours de l'évaluation d'un élève, noté alors sur 1 parcours ; ↩ remettre
import asyncio,sys,subprocess,time,tempfile,os,json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
SH=tempfile.mkdtemp(prefix="eps-coec-")
ROOT=sys.argv[1]; PORT=8886
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
SEED="""()=>{ C.parcours[0].max=20; C.parcours[0].nb=4; C.parcours[0].oblig=0; C.parcours[1].oblig=0; C.demo=false; C.alt={}; C.corr={}; C.niv=true; C.ncfg={attF:4,attG:4,avance:0};
  C.balises.forEach(b=>{ b.niv=[31,32].includes(+b.n)?1:[33,34].includes(+b.n)?2:1; }); LS.set("conf",C);
  const res={}, t0=Date.now()-3600e3, cd=n=>balise(n).code;
  const run=(plan,found,dur)=>{ const r={k:0,plan,prevu:plan.slice(),debut:t0,saisies:[],idx:0,ress:{}}; plan.forEach((n,i)=>{punch(r,found.includes(n)?cd(n):"ZZZ"); r.saisies[r.saisies.length-1].t=t0+(i+1)*60000;}); r.fin=t0+dur*60000; return packRun(r); };
  const mk=(prenom,classe,plan,found)=>{ const me={prenom,nom:"TEST",classe,prof:"Enseignant 1"}; me.id=studentId(me); const r2=run(plan,found.slice(0,2),15); r2.k=1; res[me.id]={me,runs:[run(plan,found,15),prenom=="Alice"?r2:null],recu:Date.now()}; C.sexe=C.sexe||{}; C.sexe[me.id]="F"; };
  mk("Alice","TMELEC",[31,32,33,34],[31,32,33,34]); mk("Chloé","TMELEC",[33,34,31,32],[33,34,31]); mk("Bruno","TMELEC",[31,32,33,34],[31,33]); mk("Dina","TMELEC",[33,34,31,32],[33,34]);
  LS.set("conf",C); LS.set("res",res); LS.set("pf",""); }"""
A="()=>{const x=noteList('').find(y=>y.me.prenom=='Alice');const v=noteData(x);return [v.R.length,v.un,v.att,v.nb,LS.get(NK(),{})[x.me.id].prop]}"
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":900})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));localStorage.setItem('coe.tpw',JSON.stringify('x'))}catch(e){}")
        p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B+"co-eval/?console=res"); await p.wait_for_timeout(3000); await p.evaluate(SEED); await p.reload(); await p.wait_for_timeout(3000)
        await p.evaluate("go('prof','note')"); await p.wait_for_timeout(700); await p.click("#nGen"); await p.wait_for_timeout(700)
        a0=await p.evaluate(A); ok(a0[0]==2,"Alice : 2 parcours comptés "+str(a0))
        await p.evaluate("()=>{const L=noteList('');noteBig(L,L.find(y=>y.me.prenom=='Alice').me.id)}"); await p.wait_for_timeout(500)
        ok(await p.locator("[data-bgec]").count()==2,"évaluation en grand : « ✂ Retirer » sur chaque parcours")
        await p.click('[data-bgec="1"]'); await p.wait_for_timeout(400)
        await p.locator("button:has-text('Retirer')").last.click(); await p.wait_for_timeout(700)
        a1=await p.evaluate(A); ok(a1[0]==1 and a1[1] and a1[2]<a0[2],"parcours collectif retiré : 1 parcours, noté sur 1 parcours, attendues d'un parcours "+str(a1))
        ok(a1[4]!=a0[4] or a1[3]!=a0[3],"note recalculée "+str([a0[4],a1[4]]))
        ok("1" in (await p.evaluate("JSON.stringify(C.ecart)")) and await p.locator("[data-bgre]").count()==1,"parcours barré, « ↩ Remettre » proposé")
        await p.screenshot(path=os.path.join(SH,"retire.png"))
        tx=await p.locator(".modal.big").inner_text(); s=await p.evaluate("ptsCfg(ncfg(),true).s")
        ok("sur 15 points possibles" in tx and ("moins de %s points"%str(s[0]).replace(".",",")) in tx,"grille affichée sur 1 parcours : 15 points possibles, seuils %s"%s)
        ok(await p.evaluate("()=>{const x=noteList('').find(y=>y.me.prenom=='Alice');return x.runs.filter(Boolean).length}")==2,"la course reste enregistrée")
        await p.click("[data-bgre]"); await p.wait_for_timeout(600)
        a2=await p.evaluate(A); ok(a2[0]==2 and not a2[1] and a2[4]==a0[4],"↩ remis : 2 parcours, même note qu'avant "+str(a2))
        # ⌂ Accueil depuis l'espace enseignant : retour à l'onglet, pas à l'écran d'un élève (01/12/2026)
        await p.evaluate("document.querySelectorAll('.modal').forEach(m=>m.remove())")
        for tb in ["corr","note","conf"]:
            await p.evaluate("go('prof','%s')"%tb); await p.wait_for_timeout(400); await p.click("#eps-home"); await p.wait_for_timeout(600)
            st=await p.evaluate("[CUR.v,CUR.a[0]]"); ok(st==["prof",tb],"⌂ Accueil depuis l'onglet %s → reste sur cet onglet %s"%(tb,st))
        await p.evaluate("go('prof','corr')"); await p.wait_for_timeout(300)
        tx=await p.inner_text("body"); ok("Balises les plus ratées" in tx and ("% ratée" in tx or "Aucune balise ratée" in tx),"🔥 balises les plus ratées dans Correction (carte %s)"%(await p.locator("#hmV").count()))
        await p.evaluate("(()=>{const x=noteList('')[0];SW=SW||{ME,RUNS};ME=x.me;RUNS=x.runs;go('full',true)})()"); await p.wait_for_timeout(600)
        v0=await p.evaluate("CUR.v"); await p.click("#eps-home"); await p.wait_for_timeout(600)
        st=await p.evaluate("[CUR.v,CUR.a[0]]"); ok(v0=="full" and st==["prof","corr"],"⌂ Accueil depuis la fiche d'un élève (correction) → onglet d'où l'on venait %s"%st)
        # ⧉ Dupliquer · 📒 compter dans les notes (01/12/2026)
        await p.evaluate("go('prof','res')"); await p.wait_for_timeout(600)
        await p.click("#evHn"); await p.wait_for_timeout(500)
        ok(bool(await p.evaluate("coHn()")) and "Hors notes" in await p.locator("#evHn").inner_text(),"📒 → 🚫 : l'évaluation en cours ne compte plus")
        await p.click("#evHn"); await p.wait_for_timeout(500); ok(not await p.evaluate("coHn()"),"🚫 → 📒 : elle compte de nouveau")
        await p.evaluate("LS.set(NK(), {...LS.get(NK(),{}), _t:1})")
        await p.click("#evDup"); await p.wait_for_timeout(300); await p.click("#cdOk"); await p.wait_for_timeout(1500)
        AR=await p.evaluate("(async()=>{const L=await archList();const a=L[0];return a?[a.nom,!!a.hn,a.conf&&a.conf.ev&&a.conf.ev.id===a.id,!!LS.get('notes:'+a.id,null)]:null})()")
        ok(bool(AR and AR[0].startswith("Copie de") and AR[1] and AR[2] and AR[3]), "⧉ copie rangée dans les évaluations précédentes, hors notes, notes copiées "+str(AR))
        ok(not errs,"aucune erreur "+str(errs[:3]))
        await b.close()
    print("captures :",SH); print(len(KO),"problème(s)")
asyncio.run(main()); srv.terminate()
