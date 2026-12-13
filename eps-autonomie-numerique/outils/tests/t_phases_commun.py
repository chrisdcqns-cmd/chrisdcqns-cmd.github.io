# 📡 Phases communes (04/12/2026) : danse (passages), cross-training (séance), step (enchaînement + tempo) — enseignant et tablette de groupe.
# python3 t_phases_commun.py <racine du dépôt>
import asyncio,sys,subprocess,time,json,os
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8840","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def app(b,name,kind):
    U="http://localhost:8840/eps-autonomie-numerique/%s/"%name; K="eps.live.%s.v1"%name; KG="eps.lcgv.%s.v1"%name
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(name+" prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500)
    await p.evaluate("EPSLC.ctl.start('2GT6')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.cls==='2GT6'})[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']],co:{}};v.gtab={tabA:0};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    await p.evaluate("EPSLC.phases.open('2GT6','appel')"); await p.wait_for_timeout(500)
    st=await p.evaluate("[].map.call(document.querySelectorAll('.eps-phs [data-eps-ph]'),function(b){return b.innerText.replace(/\\s+/g,' ')}).join(' | ')")
    ok(name+" : onglets du Suivi (En direct, phases, Fin de leçon ; messages dans « Appeler · Message » depuis le 07/12/2026)", st.count("|")>=4 and "En direct" in st and "Fin de leçon" in st and "Messages" not in st, st)
    ok(name+" : phase 1, coachs des groupes", await p.evaluate("!!document.querySelector('[data-gco]')"))
    await p.locator("[data-gco='0|Noah PETIT']").first.dispatch_event("click"); await p.wait_for_timeout(200)
    # situation en direct
    await p.evaluate("EPSLC.phases.open('2GT6','sit')"); await p.wait_for_timeout(400)
    ok(name+" : phase 3, situations en vignettes", await p.evaluate("!!document.querySelector('[data-snv=\"new\"]')"))
    await p.evaluate("EPSLC.phases.sitOpen('2GT6','new')"); await p.wait_for_timeout(200)
    await p.fill("#lc-snm [data-snt]","Passe en mouvement"); await p.fill("#lc-snm [data-snc]","But : garder le ballon.\nA passe à B puis on change de rôle."); await p.locator("#lc-snm [data-snsend]").dispatch_event("click"); await p.wait_for_timeout(300)
    # phase 4
    await p.evaluate("EPSLC.phases.open('2GT6','p4')"); await p.wait_for_timeout(400)
    if kind in ("pass","step"):
        if kind=="step":
            # 08/12/2026 : blocs choisis dans le catalogue (zone de texte cachée)
            await p.fill("[data-stn]","Bloc A"); await p.evaluate("(()=>{const t=document.querySelector('[data-stt]');t.value='Basique\\nV-step';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}));})()"); await p.locator("[data-stb='130']").dispatch_event("click"); await p.wait_for_timeout(200)
            await p.locator("[data-stsend]").dispatch_event("click"); await p.wait_for_timeout(200); await p.locator("[data-stgo]").dispatch_event("click"); await p.wait_for_timeout(200)
        await p.locator("[data-pgo='0']").dispatch_event("click"); await p.wait_for_timeout(300)
        ok(name+" : ordre de passage, groupe 1 en scène", await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K));return Object.values(V.items)[0].pass.cur})('%s')"%K)==0)
    else:
        # 07/12/2026 : le WOD se choisit dans la liste des WOD créés (window.epsWodChoix), plus de champ à taper
        await p.evaluate("(()=>{window.epsWodLecon=null;window.epsWodChoix=function(cb){cb({nom:'Mobile volley',txt:'10 squats\\n10 pompes',fmt:'AMRAP',min:10})};})()"); await p.evaluate("EPSLC.phases.open('2GT6','p4')"); await p.wait_for_timeout(300)
        await p.locator("[data-wch]").dispatch_event("click"); await p.wait_for_timeout(300); await p.locator("[data-wsend]").dispatch_event("click"); await p.wait_for_timeout(200); await p.locator("[data-wgo]").dispatch_event("click"); await p.wait_for_timeout(200)
        ok(name+" : séance envoyée", await p.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K));var w=Object.values(V.items)[0].wod;return !!(w&&w.at&&w.go)})('%s')"%K))
    await p.evaluate("EPSLC.phases.open('2GT6','ech')"); await p.wait_for_timeout(400) # 05/12/2026 : le rangement est dans 🧰 Installation
    import os
    if os.environ.get("SHOT"): await p.screenshot(path="/tmp/ph_%s_fin.png"%name)
    ok(name+" : 🧰 Installation, rangement proposé", await p.evaluate("document.querySelectorAll('[data-rgt].on').length>=1"))
    await p.locator("[data-rgsend]").dispatch_event("click"); await p.wait_for_timeout(300)
    live=await p.evaluate("localStorage.getItem('%s')"%K)
    # tablette du groupe 1
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabA',nom:'Tablette A'}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s)}}catch(e){}"%(K,json.dumps(live)))
    q=await s.new_page(); q.on("pageerror",lambda e:E.append(name+" élève "+str(e)[:150])); await q.goto(U); await q.wait_for_timeout(6000)
    co=await q.evaluate("(document.getElementById('lc-coach')||{}).innerText||''")
    ok(name+" : tablette du groupe : « Groupe 1 · Coach : Noah PETIT »", "Coach : Noah PETIT" in co and "bien moi" in co, co[:100])
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click()})()")
    pops=[]
    for i in range(6):
        t0=await q.evaluate("(document.getElementById('lc-pop')||{}).innerText||''")
        if t0: pops.append(t0[:60].replace('\n',' ')); await q.evaluate("document.querySelector('#lc-pop [data-ok]').click()")
        await q.wait_for_timeout(700)
    ok(name+" : fenêtres reçues (situation, rangement…)", any("Nouvelle situation" in x for x in pops) and any("Rangement" in x for x in pops), pops)
    await q.evaluate("(function(){var c=document.querySelector('.lc-chip');if(c&&c.onclick)c.onclick()})()"); await q.wait_for_timeout(500)
    tabs=await q.evaluate("[].map.call(document.querySelectorAll('#lc-st .lc-gtabs button'),function(b){return b.innerText}).join(' | ')")
    ok(name+" : onglets Leçon · Situations · phase 4 · Rangement", "Situations" in tabs and "Rangement" in tabs, tabs)
    await q.locator("#lc-st [data-gt='sit']").dispatch_event("click"); await q.wait_for_timeout(300)
    sf=await q.evaluate("(document.querySelector('#lc-st .lc-gtc')||{}).innerText||''")
    ok(name+" : situation compartimentée (but, à retenir) + valider", "But" in sf and "À retenir" in sf and "Situation validée" in sf, sf[:160])
    await q.locator("#lc-st [data-gval]").first.dispatch_event("click"); await q.wait_for_timeout(200)
    await q.locator("#lc-st [data-gt='p4']").dispatch_event("click"); await q.wait_for_timeout(400)
    p4=await q.evaluate("(document.querySelector('#lc-st .lc-gtc')||{}).innerText||''")
    if kind=="wod":
        ok(name+" : séance et minuteur sur la tablette", "Mobile volley" in p4 and "10 squats" in p4, p4[:120])
        await q.locator("#lc-st [data-wp='Lina MARTIN|5']").dispatch_event("click"); await q.wait_for_timeout(150); await q.locator("#lc-st [data-wp='Lina MARTIN|10']").dispatch_event("click"); await q.wait_for_timeout(150)
        await q.locator("#lc-st [data-wsv='Lina MARTIN']").dispatch_event("click"); await q.wait_for_timeout(200)
        ok(name+" : résultat envoyé (15 répétitions)", await q.evaluate("(function(K){var V=JSON.parse(localStorage.getItem(K)||'{\"items\":{}}');return Object.values(V.items).some(function(x){return x.k==='wod'&&x.val===15&&x.eleve==='Lina MARTIN'})})('%s')"%KG))
    else:
        ok(name+" : ordre de passage sur la tablette"+(" + enchaînement à 130 BPM" if kind=="step" else ""), "Ordre de passage" in p4 and (kind!="step" or "130 BPM" in p4), p4[:160])
    if os.environ.get("SHOT"): print("ST",await q.evaluate("(function(){var o=document.getElementById('lc-st');return o?[o.style.display,getComputedStyle(o).zIndex,o.getBoundingClientRect().height,(document.elementFromPoint(500,400)||{}).className].join('|'):'none'})()")); await q.screenshot(path="/tmp/ph_%s_eleve.png"%name)
    big=await q.evaluate("document.getElementById('lc-st').classList.contains('lc-big')")
    ok(name+" : grand affichage sur la tablette posée", big)
    await t.close(); await s.close()
async def prep(b):
    U="http://localhost:8840/eps-autonomie-numerique/crosstraining/"
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append("prep "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500); await p.evaluate("EPSLC.open('live','2GT6')"); await p.wait_for_timeout(800)
    await p.locator("[data-jnew]").dispatch_event("click"); await p.wait_for_timeout(300)
    await p.locator("#lc-jed [data-jg='3']").dispatch_event("click"); await p.wait_for_timeout(200)
    await p.evaluate("(()=>{window.epsWodChoix=function(cb){cb({nom:'Circuit gainage',txt:'30 s planche',fmt:'AMRAP',min:10})};})()"); await p.locator("#lc-jed [data-jwc]").dispatch_event("click"); await p.wait_for_timeout(300) # 07/12/2026 : WOD choisi dans la liste
    await p.locator("#lc-jed [data-go]").dispatch_event("click"); await p.wait_for_timeout(500)
    v=await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.live.crosstraining.v1'));return JSON.stringify(Object.values(V.items)[0])})()")
    ok("préparer la leçon : 3 groupes formés à l'avance et séance prête au lancement", '"g":[[' in v and v.count('],[')>=2 and "Circuit gainage" in v, v[:200])
    await t.close()
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    try: await prep(b)
    except Exception as e: R.append(("préparer : exécution",False,str(e)[:300]))
    for n,k in [x for x in [("danse","pass"),("crosstraining","wod"),("step","step")] if not os.environ.get("ONLY") or x[0]==os.environ.get("ONLY")]:
        try: await app(b,n,k)
        except Exception as e: R.append((n+" : exécution",False,str(e)[:300]))
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
