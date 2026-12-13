# 📚 Préparer toute la séquence · ▶ Lancer depuis l'accueil · 📶 envoi sûr (bandeau élève) · 📦 fin d'année (archives) · ✋ glisser commun (04/12/2026)
# python3 t_sequence_envoi.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8844","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1},c2:{id:'c2',nom:'1GT',el:['Zoé A'],u:1}},pend:{},since:0}));"
LEC="(function(){var V={items:{},pend:{}};for(var i=1;i<=5;i++)V.items['L'+i]={id:'L'+i,titre:'Leçon '+i,num:String(i),statut:'ok',u:Date.now(),sits:[{t:'Sit '+i}]};localStorage.setItem('eps.lecons.danse.v1',JSON.stringify(V))})();"
B="http://localhost:8844/eps-autonomie-numerique/"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');"+LST+LEC+"}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"danse/"); await p.wait_for_timeout(4500)
    # 📚 séquence
    await p.evaluate("(function(){var d=document.createElement('div');d.innerHTML=EPSLC._jbox?'':'';})()")
    has=await p.evaluate("typeof EPSLC")
    await p.evaluate("EPSLC.lancer?0:0")
    # ouvrir le panneau leçon en cours et le bouton
    await p.evaluate("EPSLC.ctl&&0")
    await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4500)
    n=await p.locator("[data-jseq]").count(); ok("bouton 📚 Préparer toute la séquence", n>0, str(n))
    if n:
      await p.locator("[data-jseq]").first.dispatch_event("click"); await p.wait_for_timeout(300)
      await p.locator("#lc-jseq [data-sqn='4']").dispatch_event("click"); await p.wait_for_timeout(200)
      txt=await p.locator("#lc-jseq").inner_text(); ok("plan de 4 leçons proposé", "Préparer ces 4" in txt, txt[:200])
      await p.locator("#lc-jseq [data-sqok]").dispatch_event("click"); await p.wait_for_timeout(300)
      J=await p.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.lecjour.danse.v1')||'{\"items\":{}}').items).filter(function(j){return !j.del})")
      ok("4 leçons préparées, fiches dans l'ordre, groupes « comme la dernière »", len(J)==4 and sorted(j['lec'] for j in J)==['L1','L2','L3','L4'] and all(j.get('grpPrev')==1 for j in J), json.dumps([(j['d'],j['lec']) for j in J]))
      td=await p.evaluate("(function(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})()")
      ok("première leçon aujourd'hui (sans EDT : une par semaine)", any(j['d']==td for j in J))
    # ▶ Lancer depuis l'accueil
    await p.goto(B+"danse/?ouvrir=go&cls=2GT6"); await p.wait_for_timeout(5000)
    on=await p.evaluate("EPSLC.ctl.state('2GT6')")
    ok("▶ Lancer : leçon préparée du jour lancée", on.get('on') and 'Leçon 1' in on.get('titre',''), json.dumps(on)[:160])
    # 📶 bandeau d'envoi : côté élève, partage réglé
    s=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await s.add_init_script("try{"+LST+"localStorage.setItem('eps.teach.until','0');localStorage.setItem('eps.share.v1',JSON.stringify({url:'http://127.0.0.1:9/x',key:'k'}))}catch(e){}")
    q=await s.new_page(); q.on("pageerror",lambda e:E.append("élève "+str(e)[:150])); await q.goto(B+"danse/"); await q.wait_for_timeout(5000)
    bt=await q.evaluate("(function(){var b=document.getElementById('eps-net');return b&&b.style.display!=='none'?b.textContent:''})()")
    ok("bandeau d'envoi sur la tablette élève", bool(bt) and ("envoyé" in bt or "attente" in bt), bt)
    np=await q.evaluate("typeof window.epsPendTotal==='function'")
    ok("compteur d'envoi disponible", np)
    nt=await p.evaluate("(function(){var b=document.getElementById('eps-net');return b?b.style.display:'absent'})()")
    ok("pas de bandeau sur la tablette enseignant", nt in ("none","absent"), nt)
    # 📦 archives
    await p.goto(B); await p.wait_for_timeout(3500)
    await p.evaluate("(function(){var L=JSON.parse(localStorage.getItem('eps.lists.v1'));})()")
    await p.evaluate("EPSR.open('sav')"); await p.wait_for_timeout(1200)  # 13/12/2026 : Réglages → 💾 Sauvegarde
    fb=await p.locator("#er-fin").count()
    ok("réglages : bouton 📦 Fin d'année", fb==1, str(fb))
    if fb:
      await p.locator("#er-fin").dispatch_event("click"); await p.wait_for_timeout(300)
      await p.locator("[data-fa='c2']").dispatch_event("click"); await p.wait_for_timeout(400)
      ar=await p.evaluate("window.epsArch()"); ok("classe archivée", ar==['1GT'], json.dumps(ar))
      it=await p.evaluate("EPSL.items().map(function(o){return o.nom})"); ok("classe archivée absente des choix", '1GT' not in it and '2GT6' in it, json.dumps(it))
    await p.goto(B+"carnet/"); await p.wait_for_timeout(3000)
    it=await p.evaluate("EPSL.items().map(function(o){return o.nom})"); ok("carnet : classe archivée toujours lisible", '1GT' in it, json.dumps(it))
    # ✋ glisser commun : joueurs d'équipe
    await p.goto(B+"danse/"); await p.wait_for_timeout(4000)
    await p.evaluate("""(function(){var d=document.createElement('div');d.id='zz';d.innerHTML='<div data-z1 style="width:200px;height:80px;border:1px solid"><span data-c1 style="display:inline-block;padding:10px">Lina</span></div><div data-z2 style="width:200px;height:80px;border:1px solid;margin-top:40px"></div>';document.body.prepend(d);window.__drop='';EPSDND.bind(d,{item:'[data-c1]',zone:'[data-z1],[data-z2]',drop:function(it,z){window.__drop=z.hasAttribute('data-z2')?'z2':'z1'}})})()""")
    a=await p.locator("[data-c1]").bounding_box(); z=await p.locator("[data-z2]").bounding_box()
    await p.mouse.move(a['x']+10,a['y']+10); await p.mouse.down(); await p.mouse.move(a['x']+30,a['y']+40,steps=4); await p.mouse.move(z['x']+50,z['y']+40,steps=6); await p.mouse.up(); await p.wait_for_timeout(200)
    ok("glisser commun : dépôt dans la zone visée", await p.evaluate("window.__drop")=="z2")
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
