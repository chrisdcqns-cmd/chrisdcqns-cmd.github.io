# 🏟 terrains dessinés + 🟥 bureau · ✂ équipes en 2, 3, 4… morceaux (Volley, Basket) · 🤔 « quel est le problème ? » (Volley et leçon commune) (04/12/2026)
# python3 t_terrain_diag.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8849","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BLANC","Adam ROUX","Inès FAURE"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
B="http://localhost:8849/eps-autonomie-numerique/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"volley/"); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(1500)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[0,1,2].map(function(i){return {id:'q'+i,nom:['Les Aigles','Les Lynx','Les Ours'][i],el:E.slice(i*3,i*3+3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}});c.plans={};c.plans[today()]={tab:{},ins:{1:{eq:['q0'],mat:{}}},ter:{},u:Date.now()};save()})()""")
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(800)
    await p.evaluate("phGo('mt')"); await p.wait_for_timeout(600)
    ok("matchs : terrains dessinés (sol, filet)", await p.evaluate("document.querySelectorAll('.eps-court[data-sp=vol] .eps-net').length")>=3)
    bg=await p.evaluate("getComputedStyle(document.querySelector('.eps-court')).backgroundColor"); ok("sol coloré", bg not in ("rgba(0, 0, 0, 0)","rgb(255, 255, 255)"), bg)
    ok("🟥 bureau sous les terrains", await p.evaluate("(function(){var b=document.querySelector('.eps-bureau'),t=document.querySelector('.vters');return !!b&&/BUREAU/.test(b.innerText)&&b.getBoundingClientRect().top>t.getBoundingClientRect().bottom-2})()"))
    await p.evaluate("phGo('ech')"); await p.wait_for_timeout(600)
    ok("installation : terrains dessinés", await p.evaluate("document.querySelectorAll('.vslot.eps-court').length")>=3)
    # ✂ en 3 morceaux
    await p.evaluate("phGo('mt')"); await p.wait_for_timeout(400)
    await p.evaluate("dmSplit('q2',3)"); await p.wait_for_timeout(400)
    D=await p.evaluate("(function(){var p=planOf(C());return p.demi.q2})()")
    ok("✂ Les Ours en 3 morceaux", sorted(D.keys())==['a','b','c'] and all(len(v)==1 for v in D.values()), json.dumps(D))
    U=await p.evaluate("mUnits(C())"); ok("3 étiquettes à glisser (Ours A, B, C)", all(x in U for x in ['q2:a','q2:b','q2:c']), json.dumps(U))
    n=await p.locator("[data-dmz^='q2|']").count(); ok("3 colonnes de morceaux", n==3, str(n))
    eid=D['a'][0]
    await p.evaluate("document.querySelector('[data-dmz]').scrollIntoView({block:'center'})"); await p.wait_for_timeout(200)
    a=await p.locator("[data-dme='q2|%s']"%eid).bounding_box(); z=await p.locator("[data-dmz='q2|c']").bounding_box()
    await p.mouse.move(a['x']+8,a['y']+8); await p.mouse.down(); await p.mouse.move(a['x']+30,a['y']+30,steps=4); await p.mouse.move(z['x']+20,z['y']+20,steps=6); await p.mouse.up(); await p.wait_for_timeout(400)
    D2=await p.evaluate("planOf(C()).demi.q2"); ok("glisser un élève du morceau A au C", eid in D2['c'] and eid not in D2['a'], json.dumps(D2))
    # 🤔 volley
    await p.evaluate("phGo('sit')"); await p.wait_for_timeout(500)
    ok("🤔 carte « quel est le problème »", "selon vous, quel est le problème" in await p.evaluate("document.body.innerText"))
    await p.evaluate("askTo('q1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(){S.seq.situations=(S.seq.situations||[]).concat([{id:'rx1',nom:'Réception en cible',type:'rem',pb:'rc',but:'Recevoir haut'}]);save()})()""")
    h=await p.evaluate("(function(){var c=C(),t=c.equipes[1];return coRem(c,t)})()")
    ok("tablette : question affichée, gros boutons de problèmes", "Votre enseignant vous demande" in h and "onclick=\"COPB=" in h and "<select" not in h)
    h=await p.evaluate("(function(){COPB='rc';var c=C(),t=c.equipes[1];return coRem(c,t)})()")
    ok("problème choisi → situation de remédiation proposée", "Réception en cible" in h and "On la refait" in h)
    await p.evaluate("(function(){CO.cid=C().id;CO.tid='q1';coRemGo('rx1')})()"); await p.wait_for_timeout(400)
    r=await p.evaluate("(function(){var t=C().equipes[1];return t.rem[t.rem.length-1]})()")
    ok("réponse enregistrée (problème + situation)", r and r.get('pb')=='rc' and r.get('sit')=='rx1', json.dumps(r))
    await p.evaluate("renderEquipes()"); await p.wait_for_timeout(300)
    ok("Suivi : réponse de l'équipe visible", "Réception en cible" in await p.evaluate("document.body.innerText"))
    # basket : 3 morceaux
    await p.goto(B+"basket/"); await p.wait_for_timeout(3500)
    ok("basket : morceaux disponibles", await p.evaluate("typeof dmParts==='function' && JSON.stringify(dmParts(3,[1,2,3,4,5]))")=='{"a":[1,4],"b":[2,5],"c":[3]}')
    # 🤔 leçon commune (danse)
    await p.goto(B+"danse/"); await p.wait_for_timeout(3500)
    await p.evaluate("localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Composer',num:'1',statut:'ok',u:1,sits:[{t:'Travail du miroir',cons:'Reproduire le geste du partenaire en synchronisation'},{t:'Sauts',cons:'Sauter haut'}]}},pend:{}}))")
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT'],['Emma DURAND','Hugo LEROY']]};v.gtab={tabB:1};v.diag={1:Date.now()};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    live=await p.evaluate("localStorage.getItem('%s')"%K); lec=await p.evaluate("localStorage.getItem('eps.lecons.danse.v1')")
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768})
    await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.tuto.grp.v1','1');localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tabB',nom:'B'}));localStorage.setItem('eps.param.v1',JSON.stringify({items:{'danse|diag_pbs_dan':{id:'danse|diag_pbs_dan',v:['On manque de synchronisation','On saute trop bas'],u:9e12}},pend:{}}));if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.setItem('%s',%s);localStorage.setItem('eps.lecons.danse.v1',%s)}}catch(e){}"%(K,json.dumps(live),json.dumps(lec)))
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(B+"danse/"); await q.wait_for_timeout(6000)
    await q.evaluate("(function(){var o=document.getElementById('lc-coach');if(o)o.querySelector('[data-ok]').click()})()"); await q.wait_for_timeout(800)
    dg=await q.evaluate("(function(){var o=document.getElementById('lc-diag');return o?o.innerText:''})()")
    ok("tablette du groupe : « quel est le problème ? »", "quel est le problème" in dg, dg[:80])
    if dg:
      await q.locator("#lc-diag [data-dgp]").first.dispatch_event("click"); await q.wait_for_timeout(300)
      tx=await q.evaluate("document.getElementById('lc-diag').innerText"); ok("situation qui correspond au problème en tête", "Travail du miroir" in tx.split("Autres")[0] if "Autres" in tx else "Travail du miroir" in tx, tx[:300])
      await q.locator("#lc-diag [data-dgs^='M:'],#lc-diag [data-dgs^='A:']").first.dispatch_event("click"); await q.wait_for_timeout(400)
      gv=await q.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.lcgv.danse.v1')||'{\"items\":{}}').items).filter(function(x){return x.k==='diag'})")
      ok("réponse du groupe enregistrée", len(gv)==1 and gv[0]['gi']==1 and gv[0]['t'], json.dumps(gv)[:200])
    await s.close(); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
