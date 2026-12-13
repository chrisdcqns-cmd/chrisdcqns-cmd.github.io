# « 📲 Régler une autre tablette » de bout en bout : QR code lu (OpenCV), tablette neuve, code enseignant, partage enregistré, données qui arrivent.
# python3 t_qr_tablette.py <racine du dépôt>   (faux script mockgs.py, classe d'essai « 2GT1 TEST », rien n'est envoyé en ligne)
import asyncio,sys,subprocess,time,json,urllib.request,base64
import cv2, numpy as np
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8847","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8847/eps-autonomie-numerique/"; G="http://127.0.0.1:8899/exec"; CLS="2GT1 TEST"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND"]
OK=[0,0]
def chk(c,t): OK[0 if c else 1]+=1; print(("✓" if c else "✗"),t)
async def pin(pg,code):
    for ch in code: await pg.click(".epp-k [data-k='%s']"%ch); await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(300)
    await pg.evaluate("(()=>{const b=document.querySelector('.epp-a button:not(.no)');if(b&&!b.disabled&&document.body.contains(b))b.click()})()")
    await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
        # tablette de l'enseignant, déjà réglée, avec une classe et un réglage
        A=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
        await A.add_init_script("try{if(!localStorage.getItem('eps.share.v1')){localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));let h=5381;for(const ch of 'relais:2468')h=((h<<5)+h+ch.charCodeAt(0))|0;localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(String(h)));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}}catch(e){}")
        pa=await A.new_page(); pa.on("pageerror",lambda x:errs.append("A "+str(x)[:200])); pa.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
        await pa.goto(B); await pa.wait_for_timeout(3000)
        await pa.evaluate("(a)=>{const V=JSON.parse(localStorage.getItem('eps.lists.v1')||'{\"items\":{},\"pend\":{}}');V.items=V.items||{};V.pend=V.pend||{};}",[])
        added=await pa.evaluate("""([c,n])=>{try{return !!(window.EPSL&&EPSL.add&&EPSL.add({nom:c,eleves:n}))}catch(e){return 'err '+e}}""",[CLS,NOMS])
        if added is not True:
            await pa.evaluate("""([c,n])=>{const V=JSON.parse(localStorage.getItem('eps.lists.v1')||'{"items":{},"pend":{}}');V.items=V.items||{};V.pend=V.pend||{};const id='lst|t'+Date.now();V.items[id]={id:id,nom:c,el:n,ts:Date.now()};V.pend[id]=1;localStorage.setItem('eps.lists.v1',JSON.stringify(V))}""",[CLS,NOMS])
        await pa.evaluate("EPSP.set('obs_contrat',['Avec','Sans','Adversaire'])")
        for i in range(8):
            await pa.evaluate("EPSD.syncSoon&&EPSD.syncSoon()"); await pa.wait_for_timeout(1500)
        st=json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?dump=1").read()); print("   script :",st.get("n"),"lignes",[k for k in st.get("keys",[])][:12])
        print("   A en attente :",await pa.evaluate("(()=>{const o={};for(const k of Object.keys(localStorage)){try{const v=JSON.parse(localStorage[k]);if(v&&v.pend&&Object.keys(v.pend).length)o[k]=Object.keys(v.pend).length}catch(e){}}return o})()"))
        print("   A classes :",await pa.evaluate("(()=>{try{return EPSL.items().map(x=>x.nom)}catch(e){return 'err'}})()"))
        # le QR code de la tablette de l'enseignant
        await pa.evaluate("EPSD.shareSettings()"); await pa.wait_for_timeout(600)
        has=await pa.evaluate("!!document.querySelector('#epsd-sqr')"); chk(has,"bouton « 📲 Régler une autre tablette » présent dans ⚙ Partage entre tablettes")
        await pa.click("#epsd-sqr"); await pa.wait_for_timeout(1500)
        await pa.screenshot(path="/tmp/t/qr-prof.png")
        txt=""
        for essai in range(8):  # 13/12/2026 : le QR est dessiné après chargement de la bibliothèque : on attend qu'il soit lisible
            png=await pa.evaluate("document.querySelector('#epsd-qr').toDataURL('image/png').split(',')[1]")
            img=cv2.imdecode(np.frombuffer(base64.b64decode(png),np.uint8),cv2.IMREAD_COLOR); img=cv2.copyMakeBorder(img,40,40,40,40,cv2.BORDER_CONSTANT,value=(255,255,255))
            for k in (1,2,3):
                im2=cv2.resize(img,None,fx=k,fy=k,interpolation=cv2.INTER_NEAREST) if k>1 else img
                for D in (cv2.QRCodeDetector(),)+((cv2.QRCodeDetectorAruco(),) if hasattr(cv2,"QRCodeDetectorAruco") else ()):
                    txt=D.detectAndDecode(im2)[0]
                    if txt: break
                if txt: break
            if txt: break
            await pa.wait_for_timeout(700)
        chk(bool(txt) and "#partage=" in txt,"QR code lisible par un appareil photo (OpenCV) : "+(txt[:70]+"…" if txt else "illisible"))
        # tablette neuve : rien de réglé, pas de code
        N=await b.new_context(service_workers="block",viewport={"width":800,"height":1280},has_touch=True)
        pn=await N.new_page(); pn.on("pageerror",lambda x:errs.append("N "+str(x)[:200]))
        await pn.goto(txt or B); await pn.wait_for_timeout(2000)
        t=await pn.evaluate("(document.querySelector('.epp-b h3')||{}).textContent||''"); print("   écran sur la tablette neuve :",t)
        chk(t.strip()=="🔒 Code enseignant","la tablette neuve demande TON code enseignant (pas d'en créer un autre)")
        await pin(pn,"1111"); faux=await pn.evaluate("!!document.querySelector('.epp-b')&&!localStorage.getItem('eps.share.v1')")
        chk(faux,"un faux code est refusé : rien n'est réglé")
        await pn.evaluate("(()=>{const b=document.querySelector('.epp-k [data-c],.epp-k .x:not([data-m])');for(let i=0;i<4;i++)b&&b.click()})()"); await pn.wait_for_timeout(200)
        await pin(pn,"2468")
        await pn.wait_for_timeout(1500); await pn.screenshot(path="/tmp/t/qr-neuve.png")
        sh=await pn.evaluate("JSON.parse(localStorage.getItem('eps.share.v1')||'null')")
        chk(bool(sh) and sh.get("key")=="CLE" and sh.get("url")==G,"partage enregistré sur la tablette neuve (adresse et clé) : "+json.dumps({"url":(sh or {}).get("url","")[-14:],"cle":bool((sh or {}).get("key"))}))
        chk(await pn.evaluate("location.hash===''"),"la clé ne reste pas dans la barre d'adresse")
        msg=await pn.evaluate("document.body.innerText.indexOf('Partage réglé')>=0"); chk(msg,"message « ✓ Partage réglé » affiché")
        t0=time.time(); got=False; par=False
        for i in range(20):
            await pn.evaluate("EPSD.syncSoon&&EPSD.syncSoon()"); await pn.wait_for_timeout(1500)
            got=await pn.evaluate("(c)=>{try{return (window.EPSL&&EPSL.items?EPSL.items():[]).some(x=>x.nom===c)}catch(e){return false}}",CLS)
            par=await pn.evaluate("(()=>{try{const v=JSON.parse(localStorage.getItem('eps.param.v1')||'{}');return JSON.stringify(v).indexOf('Adversaire')>=0}catch(e){return false}})()")
            if got and par: break
        print("   N classes :",await pn.evaluate("(()=>{try{return EPSL.items().map(x=>x.nom)}catch(e){return 'err '+e}})()"),"| N stockage :",await pn.evaluate("Object.keys(localStorage).filter(k=>/eps\\./.test(k)).join(' ')"))
        chk(got,"la classe de l'enseignant arrive sur la tablette neuve"+(" en %d s"%round(time.time()-t0) if got else ""))
        chk(par,"les réglages de l'enseignant arrivent sur la tablette neuve")
        # le code est-il exigé ? un faux code ne règle rien
        X=await b.new_context(service_workers="block",viewport={"width":800,"height":1280}); px=await X.new_page()
        await px.goto(txt or B); await px.wait_for_timeout(2000)
        tx=await px.evaluate("(document.querySelector('.epp-b h3')||{}).textContent||''")
        await px.evaluate("(()=>{const b=document.querySelector('.epp-a .no');b&&b.click()})()"); await px.wait_for_timeout(600)
        chk(await px.evaluate("!localStorage.getItem('eps.share.v1')"),"sans le code (annulé), rien n'est enregistré (écran : "+tx+")")
        print(("✅" if not errs else "❌"),"erreurs de page :",errs[:3]); print(("✅" if OK[1]==0 else "❌"),OK[0],"/",OK[0]+OK[1])
        await b.close()
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
