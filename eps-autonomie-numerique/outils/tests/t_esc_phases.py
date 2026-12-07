# 📡 Phases et situations envoyées en direct (comme en badminton) : Escalade, Relais (Badminton a sa tablette de groupe propre, voir t_bad_terrains.py) — enseignant et tablette de groupe (07/12/2026).
import asyncio,sys,subprocess,time,json,os
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8841","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def app(b,name,kind):
    U="http://localhost:8841/eps-autonomie-numerique/%s/"%name; K="eps.live.%s.v1"%name; KG="eps.lcgv.%s.v1"%name
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(name+" prof "+str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(U); await p.wait_for_timeout(4500)
    await p.evaluate("EPSLC.ctl.start('2GT6')"); await p.wait_for_timeout(800)  # 07/12/2026 : le lancement passe au Suivi
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items).filter(function(x){return x.cls==='2GT6'})[0];v.grp={g:[['Lina MARTIN','Noah PETIT','Emma DURAND'],['Hugo LEROY','Jade MOREAU','Louis SIMON']],co:{}};v.gtab={tabA:0};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    await p.evaluate("EPSLC.phases.open('2GT6','appel')"); await p.wait_for_timeout(500)
    st=await p.evaluate("[].map.call(document.querySelectorAll('.eps-phs [data-eps-ph]'),function(b){return b.innerText.replace(/\\s+/g,' ')}).join(' | ')")
    ok(name+" : onglets du Suivi (En direct, phases, Fin de leçon)", st.count('|')>=4 and "En direct" in st and "Fin de leçon" in st, st)
    ok(name+" : phase 1, coachs des groupes", await p.evaluate("!!document.querySelector('[data-gco]')"))
    await p.locator("[data-gco='0|Noah PETIT']").first.dispatch_event("click"); await p.wait_for_timeout(200)
    # situation en direct
    await p.evaluate("EPSLC.phases.open('2GT6','sit')"); await p.wait_for_timeout(400)
    ok(name+" : phase 3, situations en vignettes", await p.evaluate("!!document.querySelector('[data-snv=\"new\"]')"))
    await p.evaluate("EPSLC.phases.sitOpen('2GT6','new')"); await p.wait_for_timeout(200)
    await p.fill("#lc-snm [data-snt]","Passe en mouvement"); await p.fill("#lc-snm [data-snc]","But : garder le ballon.\nA passe à B puis on change de rôle."); await p.locator("#lc-snm [data-snsend]").dispatch_event("click"); await p.wait_for_timeout(300)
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
    await b.close() if False else None

async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        for n in ("escalade","relais"): await app(b,n,"own")
        await b.close()
    print("\n".join(("OK  " if c else "ÉCHEC ")+n+("" if c else "  → "+str(d)[:200]) for n,c,d in R)); print("erreurs:", E or "aucune")
    return all(c for n,c,d in R) and not E
try: ok_=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok_ else 1)
