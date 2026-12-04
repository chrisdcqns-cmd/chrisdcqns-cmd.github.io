# CO Course (01/12/2026) : ★ balises imposées et 🔒 ordre imposé, ⭐ course en étoile, 🧾 contenu du bilan (codes, vérification, trace GPS),
# 📍 pose et contrôle des balises par les élèves, 🧭 aide « je suis perdu ». python3 t_coeval_options.py <racine du dépôt>
import asyncio,sys,subprocess,time,tempfile,os,json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
SH=tempfile.mkdtemp(prefix="eps-coeo-")
ROOT=sys.argv[1]; PORT=8894
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
async def fake(route):
    out={"ok":True,"states":[],"now":int(time.time()*1000),"rows":[],"since":1,"v":"1","vc":"","vm":""}
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(out))
SEED="""()=>{ C.demo=false; C.profs=['Moi']; C.solo=1; C.parcours[0].oblig=31; C.parcours[0].imp=[33,32]; C.parcours[0].ordre=1; C.parcours[0].etoile=1; C.parcours[0].prep=0; C.avance=true; C.prevu=true;
  C.pose=1; C.arrOn=false; C.geo=[{x:0,y:0,la:50.001,lo:3.000},{x:1,y:0,la:50.001,lo:3.002},{x:0,y:1,la:50.000,lo:3.000},{x:1,y:1,la:50.000,lo:3.002}]; C.aide=1; LS.set('conf',C);
  ME={prenom:'Zoé',nom:'ESSAI',classe:'2GT1',prof:'Moi'}; ME.id=studentId(ME); LS.set('me',ME); }"""
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":420,"height":900},geolocation={"latitude":50.0007,"longitude":3.0006},permissions=["geolocation"])
        await c.route("https://script.google.com/**",fake)
        p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B+"co-eval/"); await p.wait_for_timeout(3000); await p.evaluate(SEED); await p.reload(); await p.wait_for_timeout(3000)
        # 📍 pose
        ok(await p.locator("#hPose").count()==1,"accueil élève : bouton « Pose et contrôle des balises »")
        await p.click("#hPose"); await p.wait_for_timeout(400); await p.click("[data-po='34']"); await p.wait_for_timeout(500)
        cd=await p.evaluate("codesOf(balise(34))[0]")
        for ch in cd: await p.click(".modal #poK [data-k='%s']"%ch)
        await p.click("#poOk"); await p.wait_for_timeout(400)
        ok(await p.evaluate("!!(LS.get(poseK(),{})[34]||{}).p"),"balise 34 notée posée avec son code")
        await p.evaluate("document.querySelectorAll('.modal').forEach(m=>m.remove())")
        # 🔒 ordre imposé
        await p.evaluate("RUNS[0]=newRun(0); saveRuns(); go('prep',0)"); await p.wait_for_timeout(800)
        t=await p.evaluate("document.querySelector('#app').innerText")
        ok("Parcours imposé" in t and await p.evaluate("JSON.stringify(RUNS[0].plan)")=="[31,33,32]","ordre imposé : 31 → 33 → 32, annoncé à l'élève")
        await p.click("[data-b='35']"); await p.wait_for_timeout(300); ok(await p.evaluate("JSON.stringify(RUNS[0].plan)")=="[31,33,32]","l'élève ne peut rien ajouter")
        ok(not await p.evaluate("document.querySelector('#pGo').disabled"),"départ possible tout de suite")
        await p.evaluate("const r=RUNS[0]; r.debut=Date.now()-120e3; r.pilot=ME.id; saveRuns(); go('run',0)"); await p.wait_for_timeout(600)
        ok(await p.locator("#rAide").count()==1,"🧭 bouton « Je suis perdu » (carte calée)")
        await p.evaluate("aideDialog(RUNS[0],31)"); await p.wait_for_timeout(1500)
        at=await p.evaluate("(document.querySelector('.modal')||{}).innerText||''"); ok("Balise 31" in at and " m" in at,"aide : distance et direction (%s)"%at.replace("\n"," ")[:80])
        await p.evaluate("document.querySelectorAll('.modal').forEach(m=>m.remove())"); ok(await p.evaluate("RUNS[0].aide")==1,"aide comptée")
        async def tape(n):
            for ch in await p.evaluate("codesOf(balise(%d))[0]"%n): await p.click("[data-k='%s']"%ch)
            await p.click("#rOk"); await p.wait_for_timeout(400)
        await tape(31)
        ok(await p.locator("#rBase").count()==1,"⭐ étoile : « Reviens au départ » après la balise")
        await p.click("#rBase"); await p.wait_for_timeout(300); await tape(33); await p.click("#rBase"); await p.wait_for_timeout(300); await tape(32)
        await p.evaluate("const r=RUNS[0]; r.gt=[[50.0009,3.0002,Date.now()-60e3],[50.0005,3.0010,Date.now()-30e3]]; r.fin=Date.now(); saveRuns(); go('bilan',0)"); await p.wait_for_timeout(900)
        t=(await p.evaluate("document.querySelector('#app').innerText")).lower()
        ok("aller" in t and "retour" in t,"bilan : aller et retour de chaque balise (étoile)")
        ok("code tapé" in t and "aides" in t,"bilan : codes tapés et aides")
        await p.screenshot(path=os.path.join(SH,"bilan.png"),full_page=True)
        await p.evaluate("C.bil={code:0,tps:0}; go('bilan',0)"); await p.wait_for_timeout(500)
        t=(await p.evaluate("document.querySelector('#app').innerText")).lower(); ok("code tapé" not in t and "aller" not in t,"🧾 options du bilan respectées (sans codes, sans temps)")
        ok(not errs,"aucune erreur "+str(errs[:2])); await b.close()
    print("captures :",SH); print(len(KO),"problème(s)")
asyncio.run(main()); srv.terminate()
