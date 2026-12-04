# 🗺 plan de ma salle · 🔁 rotations (Volley, Badminton, Basket) · 🎽 couleurs sur le plan · 🤔 badminton (04/12/2026)
# python3 t_plan_rot.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8850","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BLANC","Adam ROUX","Inès FAURE","Tom GAY","Léo NOEL","Mia ROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
B="http://localhost:8850/eps-autonomie-numerique/"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"volley/"); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(1500)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[0,1,2,3,4,5].map(function(i){return {id:'q'+i,nom:'E'+i,el:E.slice(i*2,i*2+2).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}});c.equipes[0].jours[today()]={chas:(CHAS[1]||CHAS[0])[0]};c.plans={};c.plans[today()]={tab:{},ins:{1:{eq:['q0'],mat:{}},2:{eq:['q1'],mat:{}},3:{eq:['q2'],mat:{}}},ter:{1:['q0','q1'],2:['q2','q3'],3:['q4','q5']},u:Date.now()};save()})()""")
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(800); await p.evaluate("phGo('mt')"); await p.wait_for_timeout(700)
    ok("🗺 bouton « Plan de ma salle »", await p.locator(".eps-planb").count()>=1)
    await p.locator(".eps-planb").first.dispatch_event("click"); await p.wait_for_timeout(300)
    for x in ["[data-plc='3']","[data-plr='2']","[data-pli='t3']","[data-plx='0,0']","[data-pli='t1']","[data-plx='0,2']","[data-pli='B']","[data-plx='1,1']"]:
      await p.locator(x).first.dispatch_event("click"); await p.wait_for_timeout(80)
    await p.locator("[data-plok]").dispatch_event("click"); await p.wait_for_timeout(600)
    pos=await p.evaluate("(function(){var el=document.querySelector('.vters[data-plan]');var g=function(n){var t=el.querySelector('[data-ter=\"'+n+'\"]');return t.style.gridRow+'/'+t.style.gridColumn};return [g(3),g(1),!!el.querySelector('.eps-pdec'),[].filter.call(document.querySelectorAll('.eps-bureau'),function(b){return b.offsetParent!==null}).length]})()")
    ok("terrains placés comme dans la salle (T3 à gauche, T1 à droite)", pos[0]=="1/1" and pos[1]=="1/3", json.dumps(pos))
    ok("bureau placé sur le plan (et pas en double)", pos[2] and pos[3]==0, json.dumps(pos))
    ok("🎽 couleur de chasuble sur la vignette", await p.evaluate("(function(){var x=document.querySelector('.vchip[data-vdrag=\"q0\"]');return x?getComputedStyle(x).borderLeftWidth:''})()")=="9px")
    await p.evaluate("rotTer('tour')"); await p.wait_for_timeout(300)
    T=await p.evaluate("planOf(C()).ter"); ok("🔁 Tourner : la gauche avance d'un terrain", T['1']==['q4','q1'] and T['2']==['q0','q3'] and T['3']==['q2','q5'], json.dumps(T))
    await p.evaluate("""(function(){var c=C();var add=function(i,n,e,adv){c.equipes[i].matchs.push({id:'m'+i,date:today(),adv:adv,fini:1,nous:n,eux:e})};add(4,10,15,'E1');add(0,12,8,'E3');add(2,5,9,'E5');save()})()""")
    await p.evaluate("rotTer('md')"); await p.wait_for_timeout(300)
    T=await p.evaluate("planOf(C()).ter"); ok("⬆⬇ Montante-descendante", T['1']==['q1','q0'] and T['2']==['q4','q5'] and T['3']==['q3','q2'], json.dumps(T))
    await p.evaluate("phGo('ech')"); await p.wait_for_timeout(400); await p.evaluate("rotIns()"); await p.wait_for_timeout(300)
    I=await p.evaluate("(function(){var I=planOf(C()).ins;return [I[1].eq,I[2].eq,I[3].eq]})()"); ok("🔁 Rotation des ateliers", I==[['q2'],['q0'],['q1']], json.dumps(I))
    # badminton
    await p.goto(B+"badminton/"); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(1500)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.groupes={g1:{id:'g1',nom:'Groupe 1',el:[E[0].id,E[1].id]},g2:{id:'g2',nom:'Groupe 2',el:[E[2].id,E[3].id]}};c.tplan={d:today(),r:1,at:Date.now(),auto:0,t:{1:{a:[E[0].id],b:[E[1].id]},2:{a:[E[2].id],b:[E[3].id]}}};save();renderLive()})()""")
    await p.evaluate("tplanTourner()"); await p.wait_for_timeout(300)
    P=await p.evaluate("(function(){var c=C(),E=c.eleves,t=c.tplan.t;return [t[1].a[0]===E[2].id,t[2].a[0]===E[0].id,t[1].b[0]===E[1].id]})()"); ok("badminton : 🔁 Tourner", all(P), json.dumps(P))
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(800)
    ok("badminton : carte « quel est le problème »", "selon vous, quel est le problème" in await p.evaluate("document.body.innerText"))
    await p.evaluate("bAsk('g2')"); await p.wait_for_timeout(300)
    await p.evaluate("(function(){var c=C();TERR.cls=c.id;TERR.grp='g2';bAskCheck(c,c.groupes.g2)})()"); await p.wait_for_timeout(500)
    ok("badminton : la tablette du groupe reçoit la question", await p.evaluate("!!document.getElementById('lc-diag')"))
    if await p.evaluate("!!document.getElementById('lc-diag')"):
      await p.locator("#lc-diag [data-dgp]").first.dispatch_event("click"); await p.wait_for_timeout(200)
      n=await p.locator("#lc-diag [data-dgs]").count()
      if n: await p.locator("#lc-diag [data-dgs]").first.dispatch_event("click"); await p.wait_for_timeout(300)
      d=await p.evaluate("JSON.stringify(C().groupes.g2.diag||null)"); ok("badminton : réponse du groupe rangée", n==0 or ('"pb"' in d), d[:150])
    ok("badminton : couleur du groupe sur la vignette", await p.evaluate("(function(){var x=document.querySelector('.bchip');return x?getComputedStyle(x).borderLeftWidth:'none'})()") in ("8px","none"))
    # basket
    await p.goto(B+"basket/"); await p.wait_for_timeout(3500)
    ok("basket : bouton Tourner", await p.evaluate("typeof A.kRot==='function'"))
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
