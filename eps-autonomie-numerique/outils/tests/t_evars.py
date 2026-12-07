# EVARS : tablette de l'enseignant + deux téléphones, faux script. python3 t_evars.py <racine du dépôt>
# Trame : séance de l'axe 1 du livret d'accompagnement (1re) : cadre, 5 temps, quiz et débat en option, questions à lancer, vidéos.
import asyncio,sys,subprocess,time,urllib.request,os
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; SH=os.environ.get("SHOTS","/home/claude/work/shots/")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8841","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8841/eps-autonomie-numerique/evars/"; G="http://127.0.0.1:8899/exec"
async def main():
    out=[]; errs=[]
    def ok(n,c,d=None): out.append((n,bool(c),d))
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        cp=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
        # un ancien contenu enregistré (avant le livret) ne doit pas masquer la nouvelle trame
        await cp.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));if(!localStorage.getItem('eps.evars.v1'))localStorage.setItem('eps.evars.v1',JSON.stringify({c:{cv:3,regles:['ANCIEN'],hist:[{n:'a',t:'b',q:[]}]}}))}catch(e){}")
        p=await cp.new_page(); p.on("pageerror",lambda x:errs.append("prof "+str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(600); t=await p.inner_text("#pan")
        ok("1 guide lisible avant la session","À faire, à dire" in t); ok("1b ancien contenu écarté, trame du livret","ANCIEN" not in t and "on ne cite aucun prénom" in t)
        ok("1c dix temps, dont cinq numérotés",await p.evaluate("document.querySelectorAll('#nav [data-s]').length")==10 and "5. Bilan" in await p.inner_text("#nav"))
        await p.click("[data-a=start]"); await p.wait_for_timeout(1500); ok("2 QR code affiché",await p.evaluate("!!document.querySelector('#qrz svg path')"))
        link=await p.evaluate("__evars.link()"); ok("2b lien sans la clé du partage","CLE" not in link and "#j=" in link); await p.click("#qx")
        E=[]
        for i in range(2):
            ce=await b.new_context(service_workers="block",viewport={"width":390,"height":844}); e=await ce.new_page(); e.on("pageerror",lambda x,i=i:errs.append("eleve%d "%i+str(x)[:200])); await e.goto(link); E.append(e)
        W=lambda e,txt: e.wait_for_function("document.querySelector('#pm').innerText.includes(%r)"%txt,timeout=20000)
        await W(E[0],"Notre cadre"); await W(E[1],"Notre cadre"); ok("3 téléphones : cadre affiché",True)
        await p.wait_for_function("document.querySelector('#hdr .n').innerText=='2'",timeout=20000); ok("3b deux téléphones comptés",True)
        async def go(s): await p.click("[data-s=%s]"%s); await p.click("[data-a=go]")
        # temps 1
        await go("mots"); await E[0].wait_for_selector("[data-w='0']",timeout=20000); await E[1].wait_for_selector("[data-w='0']",timeout=20000)
        async def pick(e,i,nxt=0):
            await e.click("[data-phe='%d']"%i); await e.wait_for_selector("#pv img")
            for _ in range(nxt): await e.click("[data-pvn='1']")
            await e.click("[data-pvc]"); await e.click("[data-pvx]"); await e.wait_for_function("!document.querySelector('#pv')")
        await pick(E[0],3); await pick(E[1],3); await pick(E[1],3,2)
        await E[0].fill("[data-w='0']","Amis"); await E[1].fill("[data-w='0']","amis"); await E[1].fill("[data-w='2']","<b>rire</b>")
        await E[0].click("[data-m1]"); await E[1].click("[data-m1]")
        ok("4f photo et mots envoyés puis verrouillés, témoin d'envoi",await E[0].evaluate("!document.querySelector('[data-w]')&&!document.querySelector('[data-phe]')&&!!document.querySelector('.sent')"))
        await E[0].wait_for_selector(".sent.ok",timeout=20000); ok("4g témoin « Bien reçu » après confirmation",True)
        await p.wait_for_function("(()=>{var t=document.querySelector('#body .words').innerText;return t.includes('rire')&&/amis\\s*2/.test(t)})()",timeout=20000); t=await p.inner_text("#body .words")
        await p.wait_for_function("(()=>{var x=document.querySelectorAll('#body .phg.t .pf.on');return x.length==2&&x[0].textContent.trim()=='3 · 1'&&x[1].textContent.trim()=='5 · 1'})()",timeout=20000)
        await p.click("#body [data-phz='5']"); await p.wait_for_selector("#pv img"); await p.click("[data-pvz='1.5']")
        ok("4e tablette : photo agrandie au-dessus de tout, zoom",await p.evaluate("(()=>{var r=document.querySelector('#pv .pvi').getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!el.closest('#pv')&&/scale\\(1\\.5\\)/.test(document.querySelector('#pv img').style.transform)&&document.querySelector('#pv .pvt b').textContent=='Photo 5 sur 12'&&!document.querySelector('[data-pvc]')})()"))
        ok("4h croix de fermeture lisible",await p.evaluate("(()=>{var b=document.querySelector('#pv .pvx'),c=getComputedStyle(b);return b.textContent=='✕'&&c.color!=c.backgroundColor})()"))
        await p.screenshot(path="/home/claude/work/shots/evars_zoom_prof.png"); await p.click("[data-pvx]")
        await p.click("[data-a=aall]"); ok("4i questions de fin absentes hors du bilan, même avec « Toutes »",await p.evaluate("!document.querySelector('#body').innerText.includes('Qu\\'est-ce que tu retiens')&&document.querySelector('#body').innerText.includes('Seulement celles de ce temps')"))
        ok("4d en-tête du temps visible sur la tablette (pas de cadre noir)",await p.evaluate("(()=>{var h=document.querySelector('.ph');return !!h&&getComputedStyle(h).display=='flex'&&getComputedStyle(h).backgroundColor!='rgb(0, 0, 0)'})()"))
        ok("4c photos : choix reçus, changement pris en compte, image chargée",await E[0].evaluate("(()=>{var i=document.querySelector('#pm [data-phz=\"3\"].on img');return !!i&&i.complete&&i.naturalWidth>100})()"))
        ok("4 nuage de mots regroupé","amis" in t and "2" in t); ok("4b texte d'élève jamais interprété",await p.evaluate("!document.querySelector('#body .words b b')") and "<b>rire</b>" in t)
        # temps 2 : conseils validés un à un, supprimables
        await go("risque"); await W(E[0],"rapport sexuel non protégé"); await W(E[1],"Vos conseils")
        ok("5 repères du livret côté enseignant","Repères pour la mise en commun" in await p.inner_text("#body") and "48 heures" in await p.inner_text("#body"))
        await E[0].fill("#nt","Aller à la pharmacie"); await E[0].click("[data-nadd]"); await E[1].fill("#nt","À retirer"); await E[1].click("[data-nadd]"); await E[1].fill("#nt","En parler à l'infirmière"); await E[1].click("[data-nadd]"); await E[1].click("[data-nask='0']"); await E[1].click("[data-ndel='0']")
        await p.wait_for_function("(()=>{var t=(document.querySelector('#body .split>div:last-child')||document.querySelector('#body')).innerText;return t.includes('Aller à la pharmacie')&&t.includes('En parler à')&&!t.includes('À retirer')})()",timeout=20000); ok("5b conseils reçus, note supprimée retirée","Conseils des binômes : 2" in await p.inner_text("#body"))
        await p.wait_for_function("document.querySelector('#stl').innerText.includes('sur 2 téléphones sur 2')",timeout=20000)
        ok("5c état : affiché sur les 2 téléphones, sauvegardé","sur 2 téléphones sur 2" in await p.inner_text("#stl") and "Sauvegardé à" in await p.inner_text("#stl"),await p.inner_text("#stl"))
        # question lancée (avis)
        await p.click("[data-asend]"); await E[0].wait_for_selector("#qcard",timeout=20000); await E[1].wait_for_selector("#qcard",timeout=20000)
        ok("6 question lancée affichée au-dessus, conseils gardés",await E[0].evaluate("document.querySelectorAll('.nl').length")==1)
        await E[0].click("#qcard [data-val='1']"); await E[1].click("#qcard [data-val='0']")
        await p.wait_for_function("document.querySelector('#qlive')&&document.querySelector('#qlive').innerText.includes('2 réponses sur 2')",timeout=20000); ok("6b réponses à la question en direct",True); await p.screenshot(path=SH+"evars_question_prof.png"); await E[0].screenshot(path=SH+"evars_question_eleve.png")
        await p.click("#qlive [data-astop]"); await E[0].wait_for_function("!document.querySelector('#qcard')",timeout=20000); ok("6c question retirée des téléphones, réponses gardées","Question déjà lancée" in await p.inner_text("#body"))
        # quiz santé
        await go("quiz2"); await E[0].wait_for_selector("[data-ans='2']",timeout=20000); await E[1].wait_for_selector("[data-ans='0']",timeout=20000)
        await E[0].click("[data-ans='2']"); await E[1].click("[data-ans='0']"); await p.wait_for_function("document.querySelector('#body').innerText.includes('2 réponses sur 2')",timeout=20000); ok("7 quiz : 2 réponses sur 2",True)
        await p.click("[data-qz=rev]"); await E[0].wait_for_selector(".ch.good",timeout=20000); await E[1].wait_for_selector(".ch.bad",timeout=20000)
        ok("7b réponse révélée sur les téléphones","Bonne réponse" in await E[0].inner_text("#pm") and "pas ça" in await E[1].inner_text("#pm"))
        for i in range(8): await p.click("[data-qz=next]"); await p.wait_for_timeout(120)
        await W(E[0],"Quiz terminé"); ok("7c score personnel en fin de quiz","1 bonne réponse sur 8" in await E[0].inner_text("#pm") and "Résultats du quiz" in await p.inner_text("#body"))
        # temps 3 : six scénarios du livret
        await go("hist"); await E[0].wait_for_selector("[data-g='2']",timeout=20000); ok("8 six scénarios proposés",await E[0].evaluate("document.querySelectorAll('[data-g]').length")==6)
        await E[0].click("[data-g='2']"); await E[0].fill("#nt","Dire non et le répéter"); await E[0].click("[data-nadd]"); await E[1].wait_for_selector("[data-g='5']",timeout=20000); await E[1].click("[data-g='5']"); await E[1].fill("#nt","Proposer un autre jeu"); await E[1].click("[data-nadd]")
        await p.wait_for_function("(()=>{var t=(document.querySelector('#body .split>div:last-child')||document.querySelector('#body')).innerText;return t.includes('Dire non et le répéter')&&t.includes('autre jeu')})()",timeout=20000); ok("8b notes reçues par scénario",True)
        ok("8c bouton de question hors de la zone des notes",await E[0].evaluate("(()=>{var b=document.querySelector('#bq').getBoundingClientRect(),a=document.querySelector('[data-nadd]').getBoundingClientRect();return !document.querySelector('.foot')&&(b.bottom<=a.top||b.top>=a.bottom)&&document.querySelector('.hd').offsetHeight<70})()"))
        await p.screenshot(path=SH+"evars_hist_prof.png",full_page=True); await E[0].evaluate("document.querySelector('[data-nadd]').scrollIntoView({block:'end'})"); await E[0].screenshot(path=SH+"evars_hist_eleve.png")
        await p.click("[data-vsend]"); await E[0].wait_for_selector("#vcard iframe",timeout=20000); src=await E[0].get_attribute("#vcard iframe","src"); sb=await E[0].get_attribute("#vcard iframe","sandbox")
        ok("8d vidéo dans l'appli de l'élève, sans ouverture d'une autre page","youtube-nocookie.com/embed/_AL_2FRewUc" in src and "popups" not in sb and "top-navigation" not in sb,src)
        await p.click("[data-vstop]"); await E[0].wait_for_function("!document.querySelector('#vcard')",timeout=20000); ok("8e vidéo retirée des téléphones",True)
        # temps 4
        await go("vuln"); await W(E[0],"ne va pas bien"); await E[0].fill("#nt","Rester avec elle et prévenir ses amis"); await E[0].click("[data-nadd]")
        await p.wait_for_function("document.querySelector('#body').innerText.includes('prévenir ses amis')",timeout=20000); ok("9 temps 4 : actions des groupes reçues","Ce que feraient les groupes : 1" in await p.inner_text("#body"))
        # question anonyme
        await E[1].click("#bq"); await E[1].fill("#qt","Est-ce que la pilule du lendemain est payante ?"); await E[1].click("#qs"); await p.wait_for_function("document.querySelector('[data-s=quest] .bd')",timeout=20000); ok("10 pastille des questions anonymes",True)
        await p.click("[data-s=quest]"); t=await p.inner_text("#body"); ok("10b question lisible, sans nom","pilule du lendemain" in t); await p.click("[data-done]"); ok("10c question traitée",await p.evaluate("!!document.querySelector('.q.done')"))
        # rechargement : tout est gardé
        await p.reload(); await p.wait_for_timeout(1500); await p.click("[data-s=hist]"); ok("11 données gardées après rechargement","Dire non et le répéter" in await p.inner_text("#body"))
        # contenu modifié → téléphones ; vidéo ajoutée par un lien
        await p.click("[data-a=menu]"); await p.click("[data-m=edit]"); await p.click("[data-tab=txt]"); await p.fill("[data-k='T.prob']","Ma question du jour"); await p.click("[data-tab=vid]"); await p.click("[data-vadd]"); await p.fill("[data-k='V.7.l']","pas un lien"); await p.click("[data-e=ok]"); ok("12 lien YouTube invalide refusé","non reconnu" in await p.inner_text("#ebody"))
        await p.fill("[data-k='V.7.l']","https://www.youtube.com/watch?v=XPlvAYMVolU&t=3s"); await p.fill("[data-k='V.7.t']","Boire de l'eau"); await p.click("[data-tab=ask]"); await p.click("[data-aadd]"); await p.fill("[data-k='A.13.t']","Ma question en plus"); await p.click("[data-ak='13.texte']"); await p.click("[data-as='13.bilan']"); await p.click("[data-e=ok]")
        ok("12b vidéo et question ajoutées",await p.evaluate("(()=>{var c=__evars.data().c;return c.vid.length==8&&c.vid[7].id=='XPlvAYMVolU'&&c.ask.length==14&&c.ask[13].k=='texte'&&c.ask[13].s=='bilan'})()"))
        # temps 5 : bilan et questions de fin
        await go("bilan"); await W(E[0],"Ma question du jour"); await W(E[1],"Question de fin 1 sur 7"); ok("13 bilan : problématique modifiée et question ajoutée reçues","À retenir" in await E[0].inner_text("#pm"))
        await E[0].fill("[data-art='b1']","Qu'on peut dire non"); await E[0].click("[data-asks='b1']")
        ok("13b question suivante affichée tout de suite, sans attendre l'envoi",await E[0].evaluate("!!document.querySelector('[data-ask=b2]')&&!document.querySelector('[data-art=b1]')&&document.querySelector('#pm').innerText.includes('Question de fin 2 sur')"))
        await E[0].click("[data-ask='b2'][data-val='2']"); await E[1].fill("[data-art='b1']","Se protéger"); await E[1].click("[data-asks='b1']"); await E[1].click("[data-ask='b2'][data-val='1']"); await E[1].click("[data-ask='b3'][data-val='0']")
        ok("13d progression question par question",await E[1].evaluate("!!document.querySelector('[data-art=b4]')&&document.querySelector('#pm').innerText.includes('Question de fin 4 sur')"))
        await p.wait_for_function("(()=>{var t=(document.querySelector('#body .split>div:last-child')||document.querySelector('#body')).innerText;return t.includes('on peut dire non')&&document.querySelector('[data-ares=b2]').innerText.includes('2 réponses sur 2')})()",timeout=20000); t=await p.inner_text("[data-ares=b2]"); ok("13c réponses de fin en direct","Oui" in t and "Peut-être" in t,t[:120])
        await p.screenshot(path=SH+"evars_bilan_prof.png",full_page=True); await E[0].screenshot(path=SH+"evars_bilan_eleve.png",full_page=True)
        raw=urllib.request.urlopen(G+"?key=CLE&drops=1&since=0").read().decode()+urllib.request.urlopen(G+"?bil="+link.split("#j=")[1].split(".")[0]).read().decode()+urllib.request.urlopen(G+"?bil="+link.split("#j=")[1].split(".")[0]+"c").read().decode()
        ok("14 rien en clair en ligne",not any(w in raw for w in ["pilule","amis","quiz","scénario","pharmacie","dire non"]))
        ok("14b réponses d'un téléphone sous la limite du dépôt",max(len(x[3]) for x in __import__("json").loads(urllib.request.urlopen(G+"?key=CLE&drops=1&since=0").read().decode())["drops"])<7900)
        bt=await p.evaluate("(()=>{document.querySelector('[data-a=copy]');return 1})()")
        await p.click("[data-a=menu]"); await p.click("[data-m=sv]"); await p.wait_for_timeout(1600); await p.evaluate("document.getElementById('ov')&&document.getElementById('ov').remove()")
        ok("15a enregistrement en cours de session",await p.evaluate("__evars.data().arch.length")==1)
        await p.click("[data-a=menu]"); await p.click("[data-m=new]"); await p.click("#ny"); await W(E[0],"terminé")
        a=await p.evaluate("__evars.data().arch[0].t"); ok("15 session archivée avec tout le bilan, sans doublon",await p.evaluate("__evars.data().arch.length")==1 and all(x in a for x in ["Aller à la pharmacie","Dire non et le répéter","prévenir ses amis","Qu'on peut dire non","pilule du lendemain","Oui : 1"]),a[-400:])
        await p.click("[data-a=start]"); await p.wait_for_timeout(800); await p.evaluate("document.getElementById('ov')&&document.getElementById('ov').remove()")
        await p.click("[data-a=menu]"); await p.click("[data-m=new]"); await p.click("#nz"); await p.click("#zy"); await p.wait_for_function("!__evars.data().sess",timeout=20000)
        ok("15b session de test effacée sans enregistrement",await p.evaluate("!__evars.data().sess&&__evars.data().arch.length==1"),await p.evaluate("JSON.stringify([!!__evars.data().sess,__evars.data().arch.length,!!document.getElementById('ov'),document.getElementById('ov')&&document.getElementById('ov').innerText.slice(0,200)])"))
        await p.click("[data-a=menu]"); await p.click("[data-m=arch]"); await p.click("[data-cd='0']"); await p.click("#dy")
        ok("15c session enregistrée supprimée après confirmation",await p.evaluate("__evars.data().arch.length")==0)
        cx=await b.new_context(service_workers="block"); x=await cx.new_page(); await x.goto(B); await x.wait_for_timeout(500); ok("16 sans mode enseignant : rien du guide","Espace enseignant" in await x.inner_text("body") and "À faire" not in await x.inner_text("body"))
        for pg,n in ((p,"prof"),(E[0],"eleve")): ok("17 pas de débordement "+n,not await pg.evaluate("document.documentElement.scrollWidth>innerWidth+1"))
        await b.close()
    bad=0
    for n,c,d in out:
        print(("OK  " if c else "ÉCHEC ")+n+("" if c or d is None else " → "+str(d))); bad+=0 if c else 1
    for e in errs: print("ERREUR",e)
    print("%d contrôles, %d échec(s), %d erreur(s) de page"%(len(out),bad,len(errs)))
try: asyncio.run(main())
finally: srv.terminate(); gs.terminate()
