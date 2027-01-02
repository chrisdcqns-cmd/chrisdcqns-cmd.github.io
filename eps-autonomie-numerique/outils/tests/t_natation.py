# Natation : enseignant (suivi, situations, savoir-nager) puis tablette d'observation d'un dispensé. python3 t_natation.py <racine du dépôt> [dossier des captures]
import asyncio,sys,subprocess,time,json,datetime
from playwright.async_api import async_playwright
import pret
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8873","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8873/eps-autonomie-numerique/"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
J=datetime.date.today().isoformat()
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));if(!localStorage.getItem('eps.disp.v1'))localStorage.setItem('eps.disp.v1',JSON.stringify({items:{d1:{id:'d1',nom:'Louis SIMON',classe:'2GT1 TEST',du:'"+J+"',au:'"+J+"'}},pend:{},since:0}));}catch(e){}"
TEACH="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
SHOT=(sys.argv[2] if len(sys.argv)>2 else "/tmp")+"/"
IT="JSON.parse(localStorage['nat.v1']).items"
async def over(p): return await p.evaluate("document.documentElement.scrollWidth>innerWidth+1")
async def main():
    out=[]; errs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        c=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c.add_init_script(SEED+TEACH)
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append("prof "+str(x)[:300])); p.on("console",lambda m:errs.append("console "+m.text[:300]) if m.type=="error" and "favicon" not in m.text and "ERR_" not in m.text else None)
        await p.goto(B+"natation/"); await p.wait_for_timeout(3500)
        out.append(("prof : onglets communs",await p.evaluate("document.querySelectorAll('.epst-nav button').length")>=4,None))
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(700)
        out.append(("suivi : nage et distance du jour par boutons, à observer",await p.evaluate("S.vue=='prof' && document.querySelectorAll('#vue [data-act=jNage]').length==3 && document.querySelectorAll('#vue [data-act=jDist]').length==2 && document.body.innerText.includes('À observer')"),None))
        out.append(("suivi : le dispensé ne compte pas parmi les nageurs",await p.evaluate("nageurs('2GT1 TEST').length==5 && dispenses('2GT1 TEST').length==1"),None))
        await p.click("[data-act=jDist][data-v='50']"); await p.wait_for_timeout(200)
        out.append(("réglage du jour : 50 m",await p.evaluate("jour('2GT1 TEST').d")==50,None))
        await p.click("[data-act=jDist][data-v='25']"); await p.wait_for_timeout(200)
        await p.screenshot(path=SHOT+"p1-suivi.png",full_page=True); out.append(("pas de débordement (suivi)",not await over(p),None))
        await p.evaluate("aller('sits')"); await p.wait_for_timeout(300); ns=await p.evaluate("document.querySelectorAll('[data-act=sitOuvrir]').length")
        nth=await p.evaluate("document.querySelectorAll('[data-act=th]').length")
        out.append(("situations : 20, classées par problème (8 thèmes + Toutes)",ns==20 and nth==9,[ns,nth]))
        await p.click("[data-act=sitOuvrir] >> nth=0"); await p.wait_for_timeout(300); await p.click("[data-act=sitVoir]"); await p.wait_for_timeout(200)
        out.append(("situation montrée aux élèves",await p.evaluate(IT+"['c|sits'].on.length")==1,None))
        # savoir-nager : validation d'un élève
        await p.evaluate("aller('asns')"); await p.wait_for_timeout(300); await p.screenshot(path=SHOT+"p2-asns.png",full_page=True)
        await p.click("[data-act=asnsEl] >> nth=0"); await p.wait_for_timeout(300)
        for i in range(9): await p.click("[data-act=asnsEt][data-i='%d']"%i); await p.wait_for_timeout(60)
        ok1=await p.evaluate("!!document.querySelector('[data-act=asnsOk][data-v=\"1\"]')")
        for i in range(4): await p.click("[data-act=asnsCn][data-i='%d']"%i); await p.wait_for_timeout(60)
        await p.click("[data-act=asnsOk][data-v='1']"); await p.wait_for_timeout(200)
        a=await p.evaluate("asnsGet('2GT1 TEST','Lina MARTIN')")
        out.append(("savoir-nager : 9 étapes + connaissances, puis attestation",not ok1 and a["ok"]!="" and len(a["et"])==9,[ok1,a.get("ok")]))
        await p.screenshot(path=SHOT+"p3-asns-eleve.png",full_page=True); out.append(("pas de débordement (savoir-nager)",not await over(p),None))
        for t in ["eval","bib","reg","bil"]:
            await p.evaluate("EPST.cur.go('%s')"%t); await p.wait_for_timeout(900)
            out.append(("onglet "+t+" sans débordement",not await over(p),None))
        await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(300)
        # tablette du dispensé
        e=await c.new_page(); e.on("pageerror",lambda x:errs.append("eleve "+str(x)[:300]))
        await e.goto(B+"natation/?vue=eleve&reel=1"); await e.wait_for_timeout(3500)
        await e.get_by_text("2GT1 TEST").first.click(); await e.wait_for_timeout(800)
        await e.screenshot(path=SHOT+"e1-accueil.png",full_page=True)
        out.append(("élève : accueil, aucune situation conseillée ni réglage",await e.evaluate("document.querySelectorAll('.tuile').length>=3 && !document.body.innerText.includes('conseillée') && !document.querySelector('[data-act=jNage]')"),None))
        await e.click("[data-act=observer]"); await e.wait_for_timeout(300)
        out.append(("qui observe ? le dispensé en premier",await e.evaluate("document.querySelector('[data-act=par]').dataset.n")=="Louis SIMON",None))
        await e.click("[data-act=par] >> nth=0"); await e.wait_for_timeout(300)
        out.append(("qui nage ? 5 nageurs, « le prochain à observer »",await e.evaluate("document.querySelectorAll('[data-act=quiOk]').length==5 && !!document.querySelector('[data-act=prochain]')"),None))
        await e.screenshot(path=SHOT+"e2-qui.png")
        await e.click("[data-act=prochain]"); await e.wait_for_timeout(300)
        await e.click("[data-act=depart]"); await e.wait_for_timeout(400)
        for i in range(16): await e.click("[data-act=cycle]")
        for i in range(8): await e.click("[data-act=respi]")
        await e.screenshot(path=SHOT+"e3-compte.png")
        await p.evaluate("rendre()"); await p.wait_for_timeout(1300)  # 13/12/2026 : couloirs du bassin dans le Suivi
        cl=await p.evaluate("[document.querySelectorAll('.na-bassin .na-c').length,(document.querySelector('.na-c')||{}).innerText||'',document.querySelectorAll('.na-bassin svg path').length]")
        out.append(("suivi : le nageur en cours dans son couloir (bassin dessiné, chrono)",cl[0]==1 and "Lina" in cl[1] and "⏱ 0:" in cl[1] and cl[2]>20,cl)); await p.screenshot(path=SHOT+"p4-couloirs.png",full_page=True)
        await e.evaluate("(()=>{const o=cur();o.t0=Date.now()-25000;oPut(o,1)})()")
        await e.click("[data-act=arrivee]"); await e.wait_for_timeout(300)
        I=await e.evaluate("indices(cur())")
        out.append(("indices : V ≈ 1, A = 25/16, IN = V×A, 2 cycles par respiration",abs(I["V"]-1)<.05 and abs(I["A"]-1.56)<.02 and abs(I["IN"]-round(I["V"]*I["A"],2))<.02 and I["R"]==2,I))
        await e.click("[data-act=obVu][data-i='0']"); await e.click("[data-act=obVu][data-i='1']"); await e.click("[data-act=obVu][data-i='1']"); await e.wait_for_timeout(200)
        ob=await e.evaluate("cur().ob"); out.append(("ce que j'ai vu : ✓ puis ✗",ob=={"0":1,"1":-1},ob))
        await e.screenshot(path=SHOT+"e4-fin.png",full_page=True); out.append(("pas de débordement (fin)",not await over(e),None))
        await e.click("[data-act=valider]"); await e.wait_for_timeout(300)
        o=await e.evaluate("Object.values("+IT+").find(x=>x.id&&x.id.startsWith('o|'))")
        out.append(("observation enregistrée avec son observateur",o and o["st"]==1 and o["by"]=="Louis SIMON" and o["who"]=="Lina MARTIN",o and [o["by"],o["who"]]))
        await e.click("[data-act=aller][data-v=qui]"); await e.wait_for_timeout(300)
        out.append(("le nageur observé n'est plus le prochain",await e.evaluate("aObserver('2GT1 TEST')[0]")!="Lina MARTIN",None))
        await e.evaluate("aller('asns')"); await e.wait_for_timeout(300)
        await e.click("[data-act=asnsEx][data-i='2']"); await e.wait_for_timeout(200)
        out.append(("savoir-nager : problèmes rencontrés et situations pour l'étape",await e.evaluate("document.querySelectorAll('.na-pb>div').length")>=2,None))
        out.append(("élève : savoir-nager en lecture (aucune validation)",await e.evaluate("!document.querySelector('[data-act=asnsEl]') && document.querySelectorAll('[data-act=asnsEx]').length==9"),None))
        await p.bring_to_front(); await p.evaluate("rendre()"); await p.wait_for_timeout(300)
        out.append(("prof : l'observation arrive dans le suivi, avec la situation conseillée",await p.evaluate("document.body.innerText.includes('Lina MARTIN') && !!document.querySelector('#vue [data-act=sitOuvrir]')"),None))
        out.append(("aucune erreur",not errs,errs[:4]))
        await b.close()
    srv.terminate(); bad=0
    for n,ok,d in out:
        print(("✓ " if ok else "✗ ")+n+("" if ok else "  → "+str(d))); bad+=0 if ok else 1
    print(bad,"échec(s)")
asyncio.run(main())
