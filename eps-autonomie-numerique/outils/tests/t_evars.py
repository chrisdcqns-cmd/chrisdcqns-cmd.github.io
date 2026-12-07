# EVARS : tablette de l'enseignant + deux téléphones, faux script. python3 t_evars.py <racine du dépôt>
import asyncio,sys,subprocess,time,urllib.parse,os
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; SH=os.environ.get("SHOTS","/home/claude/work/shots/")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8841","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8841/eps-autonomie-numerique/evars/"; G="http://127.0.0.1:8899/exec"
async def main():
    out=[]; errs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        cp=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
        await cp.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}))}catch(e){}")
        p=await cp.new_page(); p.on("pageerror",lambda x:errs.append("prof "+str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(600)
        out.append(("1 guide lisible avant la session","À faire, à dire" in await p.inner_text("#pan"),None))
        await p.click("[data-a=start]"); await p.wait_for_timeout(1500)
        out.append(("2 QR code affiché",await p.evaluate("!!document.querySelector('#qrz svg path')"),None))
        await p.screenshot(path=SH+"evars_qr.png")
        link=await p.evaluate("__evars.link()"); out.append(("2b lien sans la clé du partage","CLE" not in link and "#j=" in link,link[:60]))
        await p.click("#qx")
        E=[]
        for i in range(2):
            ce=await b.new_context(service_workers="block",viewport={"width":390,"height":844}); e=await ce.new_page(); e.on("pageerror",lambda x,i=i:errs.append("eleve%d "%i+str(x)[:200])); await e.goto(link); E.append(e)
        await p.wait_for_timeout(9000)
        out.append(("3 téléphones : règles affichées","Nos règles" in await E[0].inner_text("#pm"),None))
        out.append(("3b deux téléphones comptés","2" in await p.inner_text("#hdr .n"),await p.inner_text("#hdr")))
        # mots
        await p.click("[data-s=mots]"); await p.click("[data-a=go]"); await E[0].wait_for_selector("[data-w='0']",timeout=15000); await E[1].wait_for_selector("[data-w='0']",timeout=15000)
        await E[0].fill("[data-w='0']","Amis"); await E[0].fill("[data-w='1']","musique"); await E[1].fill("[data-w='0']","amis"); await E[1].fill("[data-w='2']","<b>rire</b>")
        await p.wait_for_timeout(9000); t=await p.inner_text("#body")
        out.append(("4 nuage de mots regroupé","amis" in t and "2" in t and "musique" in t,t[:120])); out.append(("4b texte d'élève jamais interprété",await p.evaluate("!document.querySelector('#body .words b b')") and "<b>rire</b>" in t,None))
        # débat
        await p.click("[data-s=debat]"); await p.click("[data-a=go]"); await E[0].wait_for_selector("[data-v='1']",timeout=15000); await E[1].wait_for_selector("[data-v='1']",timeout=15000)
        await E[0].click("[data-v='1']"); await E[1].click("[data-v='0']"); await p.wait_for_timeout(8000)
        v=await p.evaluate("[...document.querySelectorAll('#body .split>div:last-child .card')][0].innerText"); out.append(("5 votes du débat reçus","D'accord" in v and v.count("1")>=2,v[:100]))
        await p.click("[data-sub='1']"); await E[0].wait_for_function("document.querySelector('#pm').innerText.includes('Affirmation 2')",timeout=15000); out.append(("5b affirmation suivante envoyée",True,None))
        # quiz
        await p.click("[data-s=quiz1]"); await p.click("[data-a=go]"); await E[0].wait_for_selector("[data-ans='3']",timeout=15000); await E[1].wait_for_selector("[data-ans='0']",timeout=15000)
        await E[0].click("[data-ans='3']"); await E[1].click("[data-ans='0']"); await p.wait_for_timeout(8000)
        t=await p.inner_text("#body"); out.append(("6 quiz : 2 réponses sur 2","2 réponses sur 2" in t,t[:80]))
        await p.screenshot(path=SH+"evars_quiz_prof.png"); await p.click("[data-qz=rev]")
        await E[0].wait_for_selector(".ch.good",timeout=15000); await E[1].wait_for_selector(".ch.bad",timeout=15000)
        out.append(("6b réponse révélée sur les téléphones","Bonne réponse" in await E[0].inner_text("#pm") and "pas ça" in await E[1].inner_text("#pm"),None))
        await E[1].screenshot(path=SH+"evars_quiz_eleve.png")
        for i in range(6): await p.click("[data-qz=next]"); await p.wait_for_timeout(150)
        await E[0].wait_for_function("document.querySelector('#pm').innerText.includes('Quiz terminé')",timeout=15000)
        out.append(("6c score personnel en fin de quiz","1 bonne réponse sur 6" in await E[0].inner_text("#pm") and "Résultats du quiz" in await p.inner_text("#body"),None))
        # histoires
        await p.click("[data-s=hist]"); await p.click("[data-a=go]"); await E[0].wait_for_selector("[data-g='2']",timeout=15000); await E[0].click("[data-g='2']"); await E[0].fill("#nt","Note à retirer"); await E[0].click("[data-nadd]"); await E[0].fill("#nt","Jade ne peut pas décider."); await E[0].click("[data-nadd]"); await E[0].fill("#nt","Maël reste avec elle."); await E[0].click("[data-nadd]"); await E[0].click("[data-nask='0']"); await E[0].click("[data-ndel='0']")
        await E[1].wait_for_selector("[data-g='0']",timeout=15000); await E[1].click("[data-g='0']"); await E[1].fill("#nt","Dire non sans se justifier"); await E[1].click("[data-nadd]")
        await p.wait_for_timeout(9000); t=await p.inner_text("#body"); out.append(("7 notes des groupes reçues par histoire","Maël reste avec elle" in t and "Dire non" in t,None)); out.append(("7b note supprimée par les élèves retirée chez l'enseignant","Note à retirer" not in t and await p.evaluate("document.querySelectorAll('#body .note').length")==3,None)); out.append(("7c état : affiché sur les 2 téléphones, sauvegardé","sur 2 téléphones sur 2" in await p.inner_text("#stl") and "Sauvegardé à" in await p.inner_text("#stl"),await p.inner_text("#stl"))); bx=await E[0].evaluate("(()=>{var b=document.querySelector('#bq').getBoundingClientRect(),a=document.querySelector('[data-nadd]').getBoundingClientRect();return getComputedStyle(document.querySelector('#bq')).position!=='fixed'&&!document.querySelector('.foot')&&(b.bottom<=a.top||b.top>=a.bottom)})()"); out.append(("7d bouton de question hors de la zone des notes",bx,None)); await p.screenshot(path=SH+"evars_hist_prof.png",full_page=True); await E[0].evaluate("document.querySelector('[data-nadd]').scrollIntoView({block:'end'})"); await E[0].screenshot(path=SH+"evars_hist_eleve.png"); out.append(("7e bandeau du téléphone sur une ligne",await E[0].evaluate("document.querySelector('.hd').offsetHeight<70"),None))
        # vidéo envoyée dans l'appli des élèves
        await p.click("[data-vsend]"); await E[0].wait_for_selector("#vcard iframe",timeout=15000); src=await E[0].get_attribute("#vcard iframe","src"); sb=await E[0].get_attribute("#vcard iframe","sandbox")
        out.append(("7f vidéo affichée dans l'appli de l'élève, sans ouverture possible d'une autre page","youtube-nocookie.com/embed/Wzkb5N_h0kY" in src and "popups" not in sb and "top-navigation" not in sb and await E[0].evaluate("document.querySelectorAll('.nl').length")==2,src))
        await E[0].screenshot(path=SH+"evars_video_eleve.png"); await p.screenshot(path=SH+"evars_video_prof.png",full_page=True)
        await p.click("[data-vstop]"); await E[0].wait_for_function("!document.querySelector('#vcard')",timeout=15000); out.append(("7g vidéo retirée des téléphones",True,None))
        # question anonyme
        await E[1].click("#bq"); await E[1].fill("#qt","Est-ce que la pilule du lendemain est payante ?"); await E[1].click("#qs"); await p.wait_for_timeout(8000)
        out.append(("8 pastille des questions","1" in await p.inner_text("[data-s=quest]"),await p.inner_text("[data-s=quest]")))
        await p.click("[data-s=quest]"); await p.click("[data-seg=live]"); t=await p.inner_text("#body"); out.append(("8b question lisible, sans nom","pilule du lendemain" in t,None))
        await p.click("[data-done]"); out.append(("8c question traitée",await p.evaluate("!!document.querySelector('.q.done')"),None))
        # rechargement : tout est gardé
        await p.reload(); await p.wait_for_timeout(1500); await p.click("[data-s=hist]"); await p.click("[data-seg=live]"); out.append(("9 données gardées après rechargement","Maël reste avec elle" in await p.inner_text("#body"),None))
        # contenu modifié → téléphones
        await p.click("[data-a=menu]"); await p.click("[data-m=edit]"); await p.click("[data-tab=txt]"); await p.fill("[data-k='T.bilan']","Mon mot de la fin"); await p.click("[data-tab=vid]"); await p.click("[data-vadd]"); await p.fill("[data-k='V.6.l']","pas un lien"); await p.click("[data-e=ok]"); out.append(("9b lien YouTube invalide refusé","non reconnu" in await p.inner_text("#ebody"),None)); await p.fill("[data-k='V.6.l']","https://www.youtube.com/watch?v=XPlvAYMVolU&t=3s"); await p.fill("[data-k='V.6.t']","Boire de l'eau"); await p.click("[data-e=ok]"); out.append(("9c vidéo ajoutée par un lien",await p.evaluate("__evars.data().c.vid.length==7&&__evars.data().c.vid[6].id=='XPlvAYMVolU'"),None))
        await p.click("[data-s=bilan]"); await p.click("[data-a=go]"); await E[0].wait_for_function("document.querySelector('#pm').innerText.includes('Mon mot de la fin')",timeout=20000); out.append(("10 contenu modifié reçu par les téléphones",True,None))
        await E[0].fill("[data-b]","Agir vite"); await p.wait_for_timeout(8000); out.append(("10b bilan reçu","Agir vite" in await p.inner_text("#body"),None))
        await p.screenshot(path=SH+"evars_bilan_prof.png",full_page=True)
        # rien en clair en ligne
        import urllib.request,json
        raw=urllib.request.urlopen(G+"?key=CLE&drops=1&since=0").read().decode()+urllib.request.urlopen(G+"?bil="+link.split("#j=")[1].split(".")[0]).read().decode()
        out.append(("11 rien en clair en ligne",not any(w in raw for w in ["Jade","pilule","amis","quiz","Agir"]),None))
        # nouvelle session
        await p.click("[data-a=menu]"); await p.click("[data-m=new]"); await p.click("#ny"); await E[0].wait_for_function("document.querySelector('#pm').innerText.includes('terminé')",timeout=20000)
        n=await p.evaluate("__evars.data().arch.length"); out.append(("12 session archivée, téléphones prévenus",n==1 and "Maël" in await p.evaluate("__evars.data().arch[0].t"),None))
        # élève sans lien, enseignant sans mode enseignant
        cx=await b.new_context(service_workers="block"); x=await cx.new_page(); await x.goto(B); await x.wait_for_timeout(500); out.append(("13 sans mode enseignant : rien du guide","Espace enseignant" in await x.inner_text("body") and "À faire" not in await x.inner_text("body"),None))
        for pg,n in ((p,"prof"),(E[0],"eleve")):
            ov=await pg.evaluate("document.documentElement.scrollWidth>innerWidth+1"); out.append(("14 pas de débordement "+n,not ov,None))
        await b.close()
    bad=0
    for n,ok,d in out:
        print(("OK  " if ok else "ÉCHEC ")+n+("" if ok or d is None else " → "+str(d))); bad+=0 if ok else 1
    for e in errs: print("ERREUR",e)
    print("%d contrôles, %d échec(s), %d erreur(s) de page"%(len(out),bad,len(errs)))
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
