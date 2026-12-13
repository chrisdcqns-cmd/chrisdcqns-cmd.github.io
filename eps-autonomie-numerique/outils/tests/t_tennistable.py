# Tennis de table : montée-descente (enseignant), compteur de l'arbitre (tablette de table). python3 t_tennistable.py <racine du dépôt> [dossier des captures]
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8875","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8875/eps-autonomie-numerique/"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Inès GARCIA"]
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));}catch(e){}"
TEACH="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
SHOT=(sys.argv[2] if len(sys.argv)>2 else "/tmp")+"/"
async def over(p): return await p.evaluate("document.documentElement.scrollWidth>innerWidth+1")
async def main():
    out=[]; errs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        c=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c.add_init_script(SEED+TEACH)
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append("prof "+str(x)[:300])); p.on("console",lambda m:errs.append("console "+m.text[:300]) if m.type=="error" and "favicon" not in m.text and "ERR_" not in m.text else None)
        await p.goto(B+"tennistable/"); await p.wait_for_timeout(3500)
        out.append(("prof : onglets communs",await p.evaluate("document.querySelectorAll('.epst-nav button').length")>=4,None))
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(700)
        await p.click("[data-act=jTab][data-d='-1']"); await p.click("[data-act=jTab][data-d='-1']"); await p.click("[data-act=jTab][data-d='-1']"); await p.wait_for_timeout(200)
        out.append(("réglage : 3 tables",await p.evaluate("jour('2GT1 TEST').tables")==3,None))
        await p.evaluate("mdLancer('2GT1 TEST',"+json.dumps(NOMS)+")"); await p.evaluate("rendre()"); await p.wait_for_timeout(300)
        m=await p.evaluate("(()=>{const m=mdGet('2GT1 TEST');return {t:m.t,att:m.att,fmt:m.fmt,tn:!!EPSTN.one(jour('2GT1 TEST').tn)}})()")
        out.append(("montée-descente = tournoi commun (md) : 3 tables de 2, 1 en attente",len(m["t"])==3 and m["att"]==["Inès GARCIA"] and m["fmt"]=="md" and m["tn"],m))
        await p.screenshot(path=SHOT+"p1-md.png",full_page=True); out.append(("pas de débordement (suivi)",not await over(p),None))
        await p.evaluate("aller('sits')"); await p.wait_for_timeout(300)
        out.append(("situations : 19 par problème",await p.evaluate("document.querySelectorAll('[data-act=sitOuvrir]').length")==19,None))
        for t in ["eval","bib","reg","bil"]:
            await p.evaluate("EPST.cur.go('%s')"%t); await p.wait_for_timeout(900); out.append(("onglet "+t+" sans débordement",not await over(p),None))
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(300)
        # règle du service
        sv=await p.evaluate("(()=>{const r={s0:0,p:[],cfg:{pts:11,ecart:2,srv:2}};const L=[];for(let i=0;i<24;i++){L.push(serveur(r));r.p.push(i<20?(i%2):0);}return L})()")
        out.append(("service : 2 chacun, puis 1 chacun à 10 partout",sv[:6]==[0,0,1,1,0,0] and sv[20:24]==[0,1,0,1],sv))
        out.append(("gagnant : 11-9 oui, 11-10 non, 12-10 oui",await p.evaluate("[gagnant({p:Array(11).fill(0).concat(Array(9).fill(1)),cfg:{pts:11,ecart:2}}),gagnant({p:Array(11).fill(0).concat(Array(10).fill(1)),cfg:{pts:11,ecart:2}}),gagnant({p:Array(12).fill(0).concat(Array(10).fill(1)),cfg:{pts:11,ecart:2}})]")==[0,-1,0],None))
        # tablette de la table 2
        e=await c.new_page(); e.on("pageerror",lambda x:errs.append("eleve "+str(x)[:300]))
        await e.goto(B+"tennistable/?vue=eleve&reel=1"); await e.wait_for_timeout(3500)
        await e.get_by_text("2GT1 TEST").first.click(); await e.wait_for_timeout(800)
        out.append(("élève : aucune situation conseillée, aucun réglage",await e.evaluate("!document.body.innerText.includes('conseillée') && !document.querySelector('[data-act=jTab]')"),None))
        await e.click("[data-act=aller][data-v=table]"); await e.wait_for_timeout(300)
        await e.click("[data-act=chTab][data-n='2']"); await e.wait_for_timeout(300)
        out.append(("table 2 : Emma contre Hugo",await e.evaluate("document.querySelector('.tt-duel').innerText.includes('Emma DURAND') && document.querySelector('.tt-duel').innerText.includes('Hugo LEROY')"),None))
        await e.click("[data-act=tabGo]"); await e.wait_for_timeout(300); await e.click("[data-act=s0][data-v='1']"); await e.wait_for_timeout(200)
        for i in range(2): await e.click("[data-act=point][data-v='0']")
        for i in range(5): await e.click("[data-act=point][data-v='1']")
        await e.screenshot(path=SHOT+"e1-score.png")
        for i in range(6): await e.click("[data-act=point][data-v='1']")
        await e.click("[data-act=annuler]"); await e.wait_for_timeout(200)
        out.append(("↩ annuler retire le dernier point",await e.evaluate("score(cur()).join('-')")=="2-10",await e.evaluate("score(cur())")))
        await e.click("[data-act=point][data-v='1']"); await e.wait_for_timeout(200)
        out.append(("fin du match : Hugo gagne 11-2",await e.evaluate("gagnant(cur())")==1,None))
        await e.screenshot(path=SHOT+"e2-fin.png"); await e.click("[data-act=valider]"); await e.wait_for_timeout(300)
        # tables 1 et 3 jouées directement
        await p.bring_to_front()
        out.append(("le score de la table 2 est déposé pour le tournoi",await p.evaluate("(()=>{const T=tnCur('2GT1 TEST');return Object.keys(JSON.parse(localStorage['eps.tournoi.v1']).items).some(k=>k.startsWith('s|'+T.id+'|'))})()"),None))
        await p.evaluate("(()=>{const m=mdGet('2GT1 TEST');[[1,0],[3,1]].forEach(([t,w])=>{const p=m.t[t-1];const id=rNew('2GT1 TEST',p[0],p[1],t,1);const r=rGet(id);r.tm=m.tm[t-1].id;r.tid=m.T.id;r.s0=0;r.p=Array(11).fill(w).concat(Array(5).fill(1-w));r.w=w;r.st=1;rPut(r,1);mdScore(r);});EPSTN.applyScores();})()")
        await p.evaluate("rendre()"); await p.wait_for_timeout(300)
        m=await p.evaluate("(()=>{const m=mdGet('2GT1 TEST');return {tour:m.tour,t:m.t,att:m.att}})()")
        # tour 1 : T1 Lina>Noah, T2 Hugo>Emma, T3 Louis>Jade ; tour 2 (moteur du tournoi) : T1 [Lina,Hugo], T2 [Louis,Noah], T3 [Emma,Inès], attente [Jade]
        out.append(("tour suivant tout seul (moteur du tournoi) : le gagnant monte, le perdant descend, l'attente entre en bas",m["tour"]==2 and m["t"]==[["Lina MARTIN","Hugo LEROY"],["Louis SIMON","Noah PETIT"],["Emma DURAND","Inès GARCIA"]] and m["att"]==["Jade MOREAU"],m))
        out.append(("le classement suit l'ordre des tables",sorted((await p.evaluate("mdClassement('2GT1 TEST')"))[:2])==["Hugo LEROY","Lina MARTIN"],await p.evaluate("mdClassement('2GT1 TEST')")))
        out.append(("prof : situation conseillée après les matchs",await p.evaluate("!!document.querySelector('#vue [data-act=sitOuvrir]')"),None))
        # règles du match : créer une règle (zone interdite, frappe bonifiée, manière), en faire la règle du jour
        await p.evaluate("aller('regs')"); await p.wait_for_timeout(300)
        out.append(("règles prêtes : 5",await p.evaluate("document.querySelectorAll('[data-act=regEdit]').length")==5,None))
        await p.click("[data-act=regNew]"); await p.wait_for_timeout(300); await p.fill("#regNom","Test zones")
        await p.click("[data-act=regZ][data-z=r0c0] >> nth=0"); await p.click("[data-act=regZ][data-z=r0c0] >> nth=0"); await p.wait_for_timeout(100)
        await p.click("[data-act=regC][data-c=Smash]"); await p.wait_for_timeout(100)
        await p.screenshot(path=SHOT+"p3-regle.png",full_page=True); out.append(("éditeur sans débordement",not await over(p),None))
        await p.click("[data-act=regSave][data-j='1']"); await p.wait_for_timeout(300)
        g=await p.evaluate("regGet(jour('2GT1 TEST').reg)")
        out.append(("règle enregistrée et du jour : r0c0 interdite, smash bonifié",g and g["z"]=={"r0c0":"x"} and g["c"]=={"Smash":"b"},g))
        await p.evaluate("(()=>{S.rid=rNew('2GT1 TEST','Lina MARTIN','Noah PETIT',0,0);const r=rGet(S.rid);r.s0=0;rPut(r,1);aller('run')})()"); await p.wait_for_timeout(300)
        await p.click("[data-act=coup][data-c=Smash]"); await p.click("[data-act=zone][data-k='0'][data-z=r1c1]"); await p.wait_for_timeout(150)
        await p.click("[data-act=zone][data-k='0'][data-z=r0c0]"); await p.wait_for_timeout(150)
        await p.click("[data-act=coup][data-c='Coup droit']"); await p.click("[data-act=zone][data-k='1'][data-z=r1c1]"); await p.wait_for_timeout(150)
        await p.click("[data-act=faute][data-k='0']"); await p.wait_for_timeout(150)
        sc=await p.evaluate("score(cur())")
        out.append(("points : smash bonifié +2, zone interdite → adversaire, faute",sc==[2,3],sc))
        await p.screenshot(path=SHOT+"p4-table.png",full_page=True); out.append(("table à zones sans débordement",not await over(p),None))
        out.append(("gagner avec la manière : outil commun, profil tennis de table (tiers de 0,46 m)",await p.evaluate("!!window.EPSMAN && EPSMAN.cfg().zav==0.46"),None))
        await p.evaluate("EPSMAN.open('2GT1 TEST')"); await p.wait_for_timeout(600); await p.screenshot(path=SHOT+"p5-maniere.png")
        out.append(("manière : la balle, pas le volant",await p.evaluate("!document.body.innerText.includes('volant')"),None))
        await p.evaluate("EPSMAN.close()"); await p.wait_for_timeout(300)
        await p.evaluate("S.suivi=1;aller('prof')"); await p.wait_for_timeout(400)
        out.append(("suivi : tables dessinées communes",await p.evaluate("!!document.querySelector('#vue .epsct')"),None))
        await p.screenshot(path=SHOT+"p6-suivi.png",full_page=True)
        out.append(("aucune erreur",not errs,errs[:4]))
        await b.close()
    srv.terminate(); bad=0
    for n,ok,d in out:
        print(("✓ " if ok else "✗ ")+n+("" if ok else "  → "+str(d))); bad+=0 if ok else 1
    print(bad,"échec(s)")
asyncio.run(main())
