# 🏸 Badminton (04/12/2026) : terrain de chaque match visible par l'enseignant (même choisi par les élèves), matchs prévus glissés (simple / double),
# match prévu sur la tablette de terrain, montée-descente, résultats du jour. 🏀 Basket : équipes glissées → rotation, demi-groupes, résultats.
# python3 t_bad_terrains.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8841","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BLANC","Adam ROUX"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TG1',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def drag(p,a,b):
    A=await p.locator(a).first.bounding_box(); Bb=await p.locator(b).first.bounding_box()
    await p.mouse.move(A["x"]+A["width"]/2,A["y"]+A["height"]/2); await p.mouse.down()
    for i in range(1,9): await p.mouse.move(A["x"]+(Bb["x"]+Bb["width"]/2-A["x"])*i/8,A["y"]+(Bb["y"]+Bb["height"]/2-A["y"])*i/8)
    await p.mouse.up(); await p.wait_for_timeout(300)
async def bad(b):
    ct=await b.new_context(service_workers="block",viewport={"width":1280,"height":2400}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append("bad "+str(e)[:160])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto("http://localhost:8841/eps-autonomie-numerique/badminton/"); await p.wait_for_timeout(4500)
    await p.evaluate("(function(){try{epsSelectClass('TG1')}catch(e){}})()"); await p.wait_for_timeout(500)
    ids=await p.evaluate("C().eleves.map(function(e){return e.id})")
    # match choisi par les élèves sur le terrain 5 (tablette de terrain)
    await p.evaluate("""(function(I){var c=C(),pre=S.presets.find(function(x){return x.type!=='exo'});c.matchs=c.matchs||{};c.matchs.mx={id:'mx',date:today(),lec:1,t0:Date.now()-120000,pre:JSON.parse(JSON.stringify(pre)),a:I[0],b:I[1],an:'Lina M.',bn:'Noah P.',srv:0,pts:[{w:0,x:1,y:1},{w:0,x:1,y:2},{w:1,x:2,y:2}],fin:false,ter:5};save()})(%s)"""%json.dumps(ids))
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600)
    await p.evaluate("document.querySelectorAll('#t-live details').forEach(function(d){d.open=true})")  # 07/12/2026 : Suivi refait, détail des terrains replié
    tl=await p.evaluate("(document.querySelector('.blive')||{}).innerText||''")
    ok("🏸 terrain 5 : match choisi par les élèves visible (joueurs, score)", "Terrain 5" in tl and "Lina M." in tl and "Noah P." in tl and "choisi par les élèves" in tl, tl[:300])
    # matchs prévus : glisser (double sur le terrain 1)
    await p.evaluate("BPO=true;window.BSV='o';renderLive()")  # 15/12/2026 : matchs prévus dans « Organiser la salle »; await p.wait_for_timeout(200)
    for i,dst in [(2,"1:a"),(3,"1:a"),(4,"1:b"),(5,"1:b"),(6,"2:a"),(7,"2:b")]:
        await drag(p,".btray [data-bdrag='%s']"%ids[i],".bplan [data-bdrop='%s']"%dst); await p.wait_for_timeout(700)
    pl=await p.evaluate("JSON.stringify(C().tplan.t)")
    ok("🏸 matchs prévus glissés (double au terrain 1)", '"1":{"a":["%s","%s"]'%(ids[2],ids[3]) in pl and ids[6] in pl, pl[:200])
    # tablette de terrain d'un joueur prévu : « Match prévu » puis le match porte terrain, double, plan
    await p.evaluate("(function(I){var c=C();c.groupes=c.groupes||{};c.groupes.g1={id:'g1',nom:'Poule 1',el:[I[2],I[3],I[4],I[5]]};save();TERR.cls=c.id;TERR.grp='g1'})(%s)"%json.dumps(ids))
    pc=await p.evaluate("planCardT(C(),C().groupes.g1,null)")
    ok("🏸 tablette de terrain : « 📍 Match prévu · terrain 1 » en double", "Match prévu" in pc and "terrain 1" in pc and "&amp;" in pc, pc[:200])
    await p.evaluate("planGo(1,(S.presets.find(function(x){return x.type!=='exo'})||{}).id)"); await p.wait_for_timeout(200)
    await p.evaluate("playGo()"); await p.wait_for_timeout(200)
    m=await p.evaluate("(function(){var c=C(),m=Object.values(c.matchs).filter(function(x){return x.plan})[0];return m?JSON.stringify({ter:m.ter,an:m.an,bn:m.bn}):''})()")
    ok("🏸 match lancé : terrain 1, double « X & Y »", '"ter":1' in m and "&" in m, m)
    # fin du match prévu (A gagne) + match du terrain 2 (B gagne) → montée-descente
    await p.evaluate("""(function(I){var c=C(),P=c.tplan,pre=S.presets.find(function(x){return x.type!=='exo'});Object.values(c.matchs).forEach(function(m){if(m.plan){m.pts=[{w:0},{w:0},{w:1}];m.fin=true}});
      c.matchs.m2={id:'m2',date:today(),t0:Date.now(),pre:JSON.parse(JSON.stringify(pre)),a:I[6],b:I[7],an:'a',bn:'b',pts:[{w:1},{w:1}],fin:true,ter:2,plan:P.at};save()})(%s)"""%json.dumps(ids))
    await p.evaluate("PL=null;document.getElementById('play').classList.remove('on');tplanNext()"); await p.wait_for_timeout(300)
    nt=await p.evaluate("JSON.stringify(C().tplan)")
    ok("🏸 tour suivant : le gagnant du terrain 2 monte au terrain 1", '"r":2' in nt and ('"1":{"a":["%s","%s"],"b":["%s"]'%(ids[2],ids[3],ids[7]) in nt or ids[7] in json.loads(nt)["t"].get("1",{}).get("b",[])+json.loads(nt)["t"].get("1",{}).get("a",[])), nt[:260])
    await p.evaluate("window.BSBO=true;window.BSV='b';renderLive()"); await p.wait_for_timeout(300)
    rs=await p.evaluate("[].filter.call(document.querySelectorAll('#t-live .card'),function(x){return /Résultats du jour/.test(x.innerText)}).map(function(x){return x.innerText})[0]||''")
    ok("🏸 résultats du jour (terrain, score, points gagnants, fautes)", "Résultats du jour" in rs and "Points gagnants" in rs, rs[:200])
    await ct.close()
async def bk(b):
    ct=await b.new_context(service_workers="block",viewport={"width":1280,"height":2400}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append("basket "+str(e)[:160])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto("http://localhost:8841/eps-autonomie-numerique/basket/"); await p.wait_for_timeout(4500)
    await p.evaluate("(function(){var c=classesBK().find(function(x){return x.nom==='TG1'});S.classe=c.id;eqSave('TG1',[{id:'qa',nom:'Bleus',col:'#1F5F8B',j:%s},{id:'qb',nom:'Rouges',col:'#C0392B',j:%s},{id:'qc',nom:'Verts',col:'#1E8449',j:%s}]);S.vue='prof';S.suivi=true;rendre();try{EPST.cur.go('suivi')}catch(e){}})()"%(json.dumps(NOMS[:3]),json.dumps(NOMS[3:6]),json.dumps(NOMS[6:])))
    await p.wait_for_timeout(500)
    has=await p.evaluate("!!document.querySelector('.kplace')"); ok("🏀 Suivi : « Placer les équipes »",has)
    await drag(p,".ktray [data-kdrag='qa']",".kplace [data-kdrop='1:0']"); await drag(p,".ktray [data-kdrag='qb']",".kplace [data-kdrop='1:1']")
    await p.locator("[data-act='kEnv']").dispatch_event("click"); await p.wait_for_timeout(300)
    j=await p.evaluate("JSON.stringify(jour('TG1').r)")
    ok("🏀 rotation envoyée : Bleus – Rouges au 2e terrain, Verts arbitrent", '[null,["qa","qb"]' in j and '"qc"' in j, j)
    pr=await p.evaluate("JSON.stringify(prochain('TG1','qa'))"); ok("🏀 tablette des Bleus : leur match et leur terrain", '"joue":true' in pr and '"mi":1' in pr, pr)
    await p.locator("[data-act='kDemi'][data-id='qc']").dispatch_event("click"); await p.wait_for_timeout(300)
    ok("🏀 demi-groupes : « Verts A » et « Verts B »", await p.evaluate("eqs('TG1').map(function(e){return e.nom}).join(',')").__contains__("Verts A") if False else "Verts A" in await p.evaluate("eqs('TG1').map(function(e){return e.nom}).join(',')"))
    await p.evaluate("""(function(){var j=jour('TG1'),id=matchId('TG1',j.day,0,1);stPut(id,{cls:'TG1',day:j.day,a:'qa',b:'qb',ter:2,rot:0,st:1,ev:[{k:'p',v:2,j:'Lina MARTIN'},{k:'p',v:3,j:'Lina MARTIN'},{k:'p',v:2,e:1,j:'Hugo LEROY'},{k:'f',e:1}]});rendre()})()""")
    await p.wait_for_timeout(300)
    rl=await p.evaluate("[].filter.call(document.querySelectorAll('.carte'),function(x){return /Résultats des matchs/.test(x.innerText)}).map(function(x){return x.innerText})[0]||''")
    ok("🏀 résultats : score, fautes, marqueurs", "5 – 2" in rl and "marqueurs" in rl and "Lina" in rl, rl[:200])
    await ct.close()
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    for f in (bad,bk):
        try: await f(b)
        except Exception as e: R.append((f.__name__+" : exécution",False,str(e)[:400]))
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
