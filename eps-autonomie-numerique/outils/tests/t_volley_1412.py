# 14/12/2026 (leçon de 1GT) : échauffement complet, rassembler avant une situation, essais par élève sur la tablette du coach,
# tablette de l'équipe qui arbitre = outil d'observation (match enregistré pour les deux équipes), une tablette par terrain, indicateurs des matchs.
# python3 t_volley_1412.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8851","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8851/eps-autonomie-numerique/volley/"; G="http://127.0.0.1:8899/exec"; CL="1GT"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BERNARD","Adam ROUX","Léa FOURNIER","Tom GIRARD","Inès BONNET","Nathan LAMBERT"]
SH="localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));"
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"+SH+"}catch(e){}"
FICHE={"id":"Ltest","titre":"Réception haute","num":"3","but":"Se placer sous le ballon","statut":"valide","sits":[{"t":"Situation 1 · Passe haute à deux","cons":"A lance, B renvoie en passe haute.","crQ":"7 passes réussies sur 10"},{"t":"Situation 2 · Réception","cons":"Renvoyer au passeur.","crQ":"Renvoyer haut vers le passeur"}],"u":1}
OLD={"id":"app-volley-l1","src":"appli","statut":"ok","titre":"Leçon 1","ech":"Courses temps II et routines avec ballon (schéma dans l'appli).","u":1000}
LEC="try{localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:{Ltest:"+json.dumps(FICHE)+",'app-volley-l1':"+json.dumps(OLD)+"},pend:{Ltest:1},since:0}))}catch(e){}"
async def T(p,sel): return await p.evaluate("(function(){var o=document.querySelector(%s);return o?o.innerText:''})()"%json.dumps(sel))
async def wait(q,js,n=10,ms=1500):
  for i in range(n):
    r=await q.evaluate(js)
    if r: return r
    await q.wait_for_timeout(ms)
  return r
async def main():
  R=[];E=[]
  def ok(n,c,d=""): R.append((n,bool(c),d)); print(("OK  " if c else "ÉCHEC ")+n+("" if c else " · "+str(d)[:300]),flush=True)
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":1180,"height":900}); await ct.add_init_script(SEED+LEC+"localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
    p=await ct.new_page(); p.set_default_timeout(6000); p.on("pageerror",lambda e:E.append("prof "+str(e)[:200])); await p.goto(B); await p.wait_for_timeout(4500)
    await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()"%CL)
    # 1) échauffement complet
    ech=await p.evaluate("(window.EPS_APP_LECONS()[0]||{}).ech||''"); ok("fiches reprises : échauffement complet (mobilisation, temps I et II, routines)","Temps I et Temps II" in ech and "Mobilisation" in ech,ech)
    await p.wait_for_timeout(1500)
    mig=await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecons.volley.v1'));return V.items['app-volley-l1'].ech})()"); ok("ancienne fiche « Courses temps II » corrigée",("Temps I et Temps II" in mig or "Temps I, puis Temps II" in mig),mig)
    await p.evaluate("EPSLC.ctl.start('%s','Ltest')"%CL); await p.wait_for_timeout(500)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;function T(i,n){return {id:'q'+i,nom:n,el:E.slice(i*4,i*4+4).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}}
      c.equipes=[T(0,'Les Aigles'),T(1,'Les Lynx'),T(2,'Les Ours')];c.plans={};c.plans[today()]={tab:{tab1:'q0',tab2:'q1',tab3:'q2'},ins:{1:{eq:['q0','q1']},2:{eq:['q2']}},ter:{},u:Date.now()};save();try{EPSD.appel.set(c.nom,[])}catch(e){}})()""")
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(500); await p.evaluate("vTab('ech')"); await p.wait_for_timeout(300)
    eh=await T(p,".plan")+await p.evaluate("document.body.innerText"); ok("phase Installation : Mobilisation, temps I, temps II, routines","Mobilisation" in eh and "Routines avec ballon" in eh,eh[:100])
    await p.evaluate("syCycle()"); await p.wait_for_timeout(3500)
    tabs=[]
    for i in range(3):
      cc=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await cc.add_init_script(SEED+"localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab%d',nom:'Tablette %d'}));localStorage.setItem('eps.teach.until','0');"%(i+1,i+1))
      q=await cc.new_page(); q.set_default_timeout(6000); q.on("pageerror",lambda e,i=i:E.append("tab%d "%(i+1)+str(e)[:200])); await q.goto(B); tabs.append(q)
    await tabs[0].wait_for_timeout(9000)
    for q in tabs:
      await q.evaluate("(function(){try{CO.step=1;renderCoach();coSet(function(t){var J=jour(t);(t.el||[]).forEach(function(id){J.pres[id]=1})});coNext(1)}catch(e){}})()")
    q=tabs[0]; await q.wait_for_timeout(500)
    big=await q.evaluate("document.querySelector('.cbig')?1:0"); hd=await q.evaluate("(document.getElementById('tmHead')||{}).textContent||''")
    ok("bandeau : plus de « ⏱ Installation 5:00 » tant que le déroulé n'est pas lancé",hd=="",hd)
    lec=await T(q,"#coach"); ok("tablette : leçon n° de la fiche lancée (3)","Leçon 3" in lec or "leçon 3" in lec or await q.evaluate("lessonNow()")==3,await q.evaluate("lessonNow()"))
    # 2) rassembler + essais
    await p.evaluate("vTab('sit')"); await p.wait_for_timeout(300)
    i1=await p.evaluate("snSources(C()).findIndex(function(x){return /Situation 1/.test(x.t)})"); sk=await p.evaluate("snSources(C())[%d].sk"%i1)
    ok("situation de la leçon lancée : clé commune transmise",sk=="Ltest:s0",sk)
    await p.evaluate("snOpen('%d')"%i1); await p.wait_for_timeout(200); md=await T(p,"#vsnm"); ok("envoi : « Rassembler d'abord » proposé (Oui par défaut)","Rassembler d'abord" in md,md[:200])
    await p.evaluate("snSendNow('%d')"%i1); await p.wait_for_timeout(600); await p.evaluate("syCycle()")
    cs=await p.evaluate("JSON.stringify(EPSD.callState('%s','q0'))"%CL); ok("appel commun envoyé à l'équipe",'"at":' in cs and '"at":0' not in cs,cs)
    call=await wait(q,"(document.getElementById('eps-call')||{}).innerText||''",12,1500)
    ok("tablette : plein écran « Venez voir le professeur »","Venez voir" in call,call[:100])
    pop0=await q.evaluate("!!document.getElementById('vsnp')"); ok("la situation attend que l'appel soit reconnu",not pop0)
    await q.evaluate("document.querySelector('#eps-call [data-cok]').click()"); await q.wait_for_timeout(500)
    pop=await wait(q,"(function(){try{renderCoach()}catch(e){}return (document.getElementById('vsnp')||{}).innerText||''})()",8,1500)
    ok("après « On arrive » : la situation s'affiche","Situation 1" in pop,pop[:100])
    await q.evaluate("(function(){var o=document.querySelector('#vsnp .pbtn');if(o)o.click();CO.tab='sit';renderCoach()})()"); await q.wait_for_timeout(500)
    vs=await T(q,"#coach .vess"); n=await q.evaluate("document.querySelectorAll('#coach .vess [data-ej]').length")
    ok("essais : nom de l'élève à toucher + 10 cases","Nos essais" in vs and n==10,(vs[:120],n))
    await q.evaluate("(function(){var B=document.querySelectorAll('#coach .vess [data-ej]');for(var i=0;i<7;i++)B[i].click()})()"); await q.wait_for_timeout(400)
    st=await T(q,"#coach .vess"); ok("7 sur 10 : objectif atteint","objectif atteint" in st,st[:200])
    nb=await q.evaluate("[document.querySelectorAll('#coach .vess').length,document.querySelectorAll('#coach .vess .vess-r button').length]")
    ok("situation 2 (sans « x sur N ») : un résultat par élève à cocher, pas de doublon pour la situation 1",nb==[2,3],nb)
    await q.evaluate("document.querySelectorAll('#coach .vess .vess-r button')[2].click()"); await q.wait_for_timeout(300)
    res=await q.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.lecres.volley.v1')||'{\"items\":{}}');return JSON.stringify(Object.values(V.items).map(function(o){return o.r}))})()")
    ok("résultat de l'élève enregistré dans les résultats communs (réussi)",'"Ltest:s0":2' in res,res[:200])
    ok("situation 2 : « Réussi » coché enregistré",'"Ltest:s1":2' in res,res[:200])
    # 3) matchs : indicateurs, équipe qui arbitre
    await p.evaluate("vTab('mt')"); await p.wait_for_timeout(300)
    mb=await p.evaluate("document.body.innerText"); ok("🏐 Matchs : Rassembler, indicateurs et mode des tablettes (réduits à une ligne depuis le 15/12)","Rassembler les équipes" in mb and "On observe" in mb and "Tablettes" in mb,"")
    ck=await p.evaluate("miCat().find(function(x){return /Réceptions/.test(x[1])})[0]")
    await p.evaluate("miTog('a3');miTog('%s')"%ck)
    for d,t in [("m:1:0","q0"),("m:1:1","q1"),("m:1:a","q2")]: await p.evaluate("vDrop('%s','%s','m:0')"%(d,t))
    await p.evaluate("syCycle()"); await p.wait_for_timeout(500)
    q3=tabs[2]
    card=await wait(q3,"(function(){CO.tab='match';renderCoach();var t=document.querySelector('#coach').innerText;return /arbitre le terrain 1/.test(t)&&/Commencer l'observation/.test(t)?t:''})()",10,1500)
    ok("tablette de l'équipe qui arbitre : outil d'observation du terrain 1, arbitre et table de marque pré-remplis",bool(card) and await q3.evaluate("!!(OMS&&OMS.arbitre&&OMS.marqueur)"),card[:200])
    await q3.evaluate("omGoArb()"); await q3.wait_for_timeout(300)
    await q3.evaluate("OMA={s:'pt',q:'a',k:'a3'};omPt(Object.values(coC().oms)[0].id,'AG')"); await q3.wait_for_timeout(200)
    await q3.evaluate("OMA={s:'F',q:'a'};omFaute(Object.values(coC().oms)[0].id,'filet')"); await q3.wait_for_timeout(200)
    await q3.evaluate("(function(){var o=Object.values(coC().oms)[0];miAddO(o.id,'a','%s',1)})()"%ck); await q3.wait_for_timeout(200)
    sc=await T(q3,"#coach .obsg"); bar=await T(q3,"#coach .mibar"); ok("outil d'observation : score des deux équipes","1" in sc and "Les Aigles" in sc and "Les Lynx" in sc,sc[:100])
    ok("outil d'observation : indicateurs du jour affichés et comptés","Attaques construites en 3 touches" in bar and "Réceptions vers le passeur" in bar,bar[:200])
    await q3.evaluate("syCycle()"); await p.wait_for_timeout(1500)
    live=await wait(p,"(function(){syCycle();return 0})()",1,100)
    lv=await wait(p,"(function(){renderEquipes();var x=document.querySelector('.vlive');return x?x.innerText:''})()",10,2000)
    ok("enseignant : score en direct du terrain 1",'1 – 1' in lv,lv)
    q1=tabs[0]
    w=await wait(q1,"(function(){CO.tab='match';renderCoach();var t=document.querySelector('#coach').innerText;return /compté par la tablette de Les Ours/.test(t)?t:''})()",10,1500)
    ok("tablette d'une équipe qui joue : « votre match est compté par la tablette de Les Ours »",bool(w),w[:150])
    await q3.evaluate("(function(){var o=Object.values(coC().oms)[0];omSet(o.id,function(q){q.ph='F'});omFinal(o.id)})()"); await q3.evaluate("syCycle()")
    rows=await wait(p,"(function(){renderEquipes();var c=C();omVirt(c);var R=mtRows(c,false);return R.length&&R.every(function(x){return x.m.fini})?JSON.stringify(R.map(function(x){return x.t.nom+' '+x.m.nous+'-'+x.m.eux+' '+(x.m.mode||'')})):''})()",10,2000)
    ok("match enregistré pour les deux équipes, une seule ligne dans les résultats",rows.count("-")==1 and "Les Aigles 1-1" in rows,rows)
    va=await p.evaluate("(function(){var c=C();omVirt(c);return JSON.stringify(c.equipes.map(function(t){return (t.matchs||[]).filter(function(m){return m.fini}).map(function(m){return t.nom+':'+m.nous+'-'+m.eux+':'+(m.virt||'')})}))})()")
    ok("chaque équipe a le match vu de son côté","Les Lynx:1-1:b" in va,va)
    syn=await p.evaluate("Object.keys(syRecords()).filter(function(k){return /^eq\\|/.test(k)}).some(function(k){return /\"virt\"/.test(syRecords()[k])})")
    ok("matchs virtuels jamais envoyés avec les équipes",not syn)
    # prérempli côté équipe qui joue
    await q1.evaluate("(function(){OBS={adv:'Les Lynx',h:'',rid:'',cible:15,pause:8};var c=coC(),t=coT();omPrefill(c,t)})()")
    pf=await q1.evaluate("JSON.stringify(OBS)"); ok("« Transformer en tablette d'observation » : équipe qui arbitre déjà choisie",'"eq":"q2"' in pf and '"arbitre":"e' in pf,pf)
    await q1.evaluate("OBS=null")
    # 4) une tablette par terrain
    await p.evaluate("tmodeSet('ter');ttabSet(2,'tab2')")
    for d,t in [("m:2:0","q1"),("m:2:1","q2")]: await p.evaluate("vDrop('%s','%s','m:0')"%(d,t))
    await p.evaluate("vDrop('m:1:a','q0','m:0')"); await p.evaluate("syCycle()")
    q2=tabs[1]
    tt=await wait(q2,"(function(){try{terAuto()}catch(e){}var t=(document.querySelector('#coach')||{}).innerText||'';return /Terrain 2/.test(t)&&/présents et prêts/.test(t)?t:''})()",12,1500)
    ok("tablette fixe du terrain 2 : le match et « présents et prêts » pour chaque équipe",bool(tt),tt[:200])
    await q2.evaluate("terReady('a');terReady('b')"); await q2.wait_for_timeout(300)
    t2=await T(q2,"#coach"); ok("les deux équipes prêtes → « Commencer le match »","Commencer le match" in t2,t2[:200])
    await q2.evaluate("syCycle()")
    rd=await wait(p,"(function(){renderEquipes();var t=[].map.call(document.querySelectorAll('.tmode,.tmrd'),function(x){return x.innerText}).join(' ');return /✅ Les Lynx/.test(t)?t:''})()",10,2000)
    ok("enseignant : équipes prêtes visibles",bool(rd),rd[:200])
    await q2.evaluate("terGo()"); await q2.wait_for_timeout(300); t3=await T(q2,"#coach .obsg"); ok("tablette du terrain : outil d'observation lancé","Les Lynx" in t3 and "Les Ours" in t3,t3[:100])
    await p.evaluate("tmodeSet('eq')"); await p.evaluate("syCycle()")
    back=await wait(q2,"(function(){terAuto();return CO.ter?0:1})()",10,1500); ok("retour à une tablette par équipe en cours de leçon",back==1)
    # rassembler avant les matchs
    await p.evaluate("callAll('mt')"); cl=await p.evaluate("document.body.innerText.indexOf('📣 Appel')>=0||document.body.innerText.indexOf('Appel')>=0")
    ok("📣 Rassembler les équipes avant les matchs",cl)
    await b.close()
  for n,o,d in R: pass
  print("erreurs:",E or "aucune"); return all(x[1] for x in R) and not E
try:
  r=asyncio.run(main())
finally:
  srv.terminate(); gs.terminate()
sys.exit(0 if r else 1)
