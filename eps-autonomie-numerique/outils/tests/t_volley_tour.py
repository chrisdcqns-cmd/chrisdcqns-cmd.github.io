# Tour du 04/12/2026 : tablettes qui suivent la phase, installation courte (chasubles au choix), bandeau réduit, échauffement replié,
# barre unique du Suivi, dépôt sur les cadres de terrain, rangement proposé, 📋 résultats des matchs (dont match observé et demi-groupe),
# onglet CCF seulement pour les terminales, listes déroulantes remplacées par des boutons, barre de Séquence repliée.
# python3 t_volley_tour.py <racine du dépôt>
import asyncio,sys,subprocess,time,json,re
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8838","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8838/eps-autonomie-numerique/volley/"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON","Zoé BLANC","Adam ROUX","Inès FAURE"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1},c2:{id:'c2',nom:'TMELEC',el:"+json.dumps(NOMS[:3])+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
async def main():
  R=[];E=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:160])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(1500)
    R.append(("onglet 📜 CCF caché pour une classe de seconde", await p.evaluate("getComputedStyle(document.querySelector('.epst-nav [data-t=ccf]')).display")=="none", ""))
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[0,1,2].map(function(i){return {id:'q'+i,nom:['Les Aigles','Les Lynx','Les Ours'][i],el:E.slice(i*3,i*3+3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}});
      c.plans={};var y=new Date(Date.now()-7*864e5).toISOString().slice(0,10);c.plans[y]={rg:{at:1,ter:{1:['q0']},bal:['q1']}};c.plans[today()]={tab:{},ins:{1:{eq:['q0','q1'],mat:{filet:1}}},ter:{},u:Date.now()};save()})()""")
    # 🗂 barre de Séquence repliée
    await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(900)
    nb=await p.evaluate("document.querySelectorAll('.epst-acts .epst-tb>button.seg').length")
    R.append(("📅 Séquence : entrées repliées (une seule + ▾)", nb==1 and await p.evaluate("!!document.querySelector('.epst-acts [data-segt]')"), nb))
    await p.locator(".epst-acts [data-segt]").dispatch_event("click"); await p.wait_for_timeout(300)
    R.append(("… un appui les déplie", await p.evaluate("document.querySelectorAll('.epst-acts .epst-tb>button.seg').length")>3, ""))
    # 📡 Suivi : barre unique, pas de bouton Appel · groupes
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(600); await p.evaluate("phGo('appel')"); await p.wait_for_timeout(200)
    R.append(("Suivi : une seule barre en haut, sans « Appel · groupes »", await p.evaluate("!!document.querySelector('.dbtop')&&![].some.call(document.querySelectorAll('[data-eps-lpanel]'),function(b){return b.offsetWidth>0})"), ""))
    R.append(("phase 1 : chasubles Non / Oui", await p.evaluate("document.body.innerText.indexOf('Chasubles aujourd')>=0"), ""))
    # liste déroulante → boutons
    await p.evaluate("(function(){var s=document.createElement('select');s.id='tsel';s.setAttribute('aria-label','Essai');['un','deux','trois'].forEach(function(v){var o=document.createElement('option');o.value=v;o.textContent=v;s.appendChild(o)});s.onchange=function(){window.__ch=s.value};document.querySelector('.dbcard').appendChild(s)})()")
    await p.click("#tsel"); await p.wait_for_timeout(200)
    op=await p.evaluate("!!document.getElementById('eps-selp')"); await p.click("#eps-selp button:has-text('trois')"); await p.wait_for_timeout(100)
    R.append(("liste déroulante remplacée par des boutons (choix + change)", op and await p.evaluate("window.__ch")=="trois", ""))
    await p.evaluate("document.getElementById('tsel').remove()")
    # phase 3 : terrain comme cible ; phase 4 : cadre du terrain
    await p.evaluate("phGo('sit')"); await p.wait_for_timeout(200)
    R.append(("phase 3 : terrains comme destinataires", await p.evaluate("!!document.querySelector('.sntg [data-vdrop=\"s:#1\"]')&&!document.querySelector('.epsct-w')"), ""))
    await p.evaluate("phGo('mt')"); await p.wait_for_timeout(200)
    a=await p.locator(".vmb [data-vdrag='q2']").bounding_box(); bb=await p.locator(".vmb .vth[data-vdrop='m:2:x']").bounding_box()
    await p.mouse.move(a["x"]+20,a["y"]+20); await p.mouse.down()
    for i in range(1,9): await p.mouse.move(a["x"]+20+(bb["x"]+40-a["x"]-20)*i/8,a["y"]+20+(bb["y"]+15-a["y"]-20)*i/8)
    await p.mouse.up(); await p.wait_for_timeout(300)
    R.append(("phase 4 : équipe glissée sur le titre du terrain", await p.evaluate("JSON.stringify((planOf(C()).ter||{})[2])")=='["q2",""]', await p.evaluate("JSON.stringify(planOf(C()).ter)")))
    # 🧹 rangement proposé
    await p.evaluate("phGo('fin')"); await p.wait_for_timeout(200)
    pr=await p.evaluate("JSON.stringify({ter:RGS.ter,bal:RGS.bal})")
    R.append(("rangement proposé : équipes qui ont le moins rangé", '"q2"' in pr and "Proposé" in await p.evaluate("document.querySelector('.vrgi').parentNode.innerText"), pr))
    # 📲 tablette du coach : installation courte, phase suivie, bandeau réduit
    await p.evaluate("(function(){CO.cid=C().id;CO.tid='q0';CO.step=0;lockApp();coachStart();CO.step=0;renderCoach()})()"); await p.wait_for_timeout(300)
    await p.locator(".cbig .pbtn").dispatch_event("click"); await p.wait_for_timeout(150)
    await p.evaluate("coSet(t=>{const J=jour(t);(t.el||[]).forEach(id=>{J.pres[id]=1})})"); await p.locator(".pbtn:has-text('Continuer')").dispatch_event("click"); await p.wait_for_timeout(200)
    R.append(("installation en 2 écrans (pas de chasuble, terrain donné par l'enseignant)", await p.evaluate("jour(coT()).ok===1&&jour(coT()).terrain===1"), await p.evaluate("JSON.stringify({s:CO.step,ok:jour(coT()).ok})")))
    await p.evaluate("coIci()"); await p.wait_for_timeout(200)
    R.append(("bandeau réduit à une ligne une fois sur place", await p.evaluate("!!document.querySelector('#coach .affmini')&&!document.querySelector('#coach .aff')"), ""))
    await p.evaluate("CO.tab='lecon';renderCoach()"); await p.wait_for_timeout(100)
    R.append(("onglet Leçon : échauffement replié après la phase 2", await p.evaluate("!document.querySelector('#coach .cech').open"), ""))
    await p.evaluate("localStorage.removeItem('eps.vph.seen');planEditD(C(),today(),q=>{q.ph={k:'mt',at:Date.now()}});renderCoach()"); await p.wait_for_timeout(200)
    R.append(("la tablette suit la phase de l'enseignant (→ 🏐 Match)", await p.evaluate("CO.tab")=="match", await p.evaluate("CO.tab")))
    # 👀 match observé de bout en bout, puis liste des résultats
    await p.evaluate("(function(){var c=C();OBS={eq:'q2',arbitre:c.equipes[2].el[0],marqueur:c.equipes[2].el[1],adv:'Les Lynx',cible:15,pause:8};obsGo();obsPt({w:1,k:'a3',z:'AC'});obsPt({w:1,k:'sv'});OBA={q:'n'};obsFaute('filet');OBA={q:'n',mo:'Filet touché ?'};obsCont('ok')})()"); await p.wait_for_timeout(200)
    await p.evaluate("(function(){var t=coT(),m=curMatch(t);m.ph=2})()"); await p.evaluate("coEndMatch()"); await p.wait_for_timeout(300)
    # demi-groupe : match compté pour la moitié A
    await p.evaluate("(function(){dmSplit('q1');planEditD(C(),today(),q=>{q.ter={3:['q1:a','q0']}});CO.tid='q1';CO.tab='match';jour(coT()).ok=1;renderCoach()})()"); await p.wait_for_timeout(200)
    dm=await p.evaluate("(document.querySelector('#coach')||{}).innerText||''")
    await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#coach button'),function(x){return /Commencer/.test(x.innerText)})[0];b.click()})()"); await p.wait_for_timeout(150)
    await p.evaluate("coAdd({w:1,k:'a12'})"); await p.evaluate("coEndMatch()"); await p.wait_for_timeout(300)
    R.append(("demi-groupe : match prévu et compté pour « Les Lynx A »", "Les Lynx A" in dm and await p.evaluate("C().equipes[1].matchs.slice(-1)[0].h")=="a", dm[:120]))
    await p.evaluate("coachQuit();unlock&&0;localStorage.setItem('eps.teach.until',String(Date.now()+36e5));location.reload()"); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('2GT6')}catch(e){}})()"); await p.wait_for_timeout(500)
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(500); await p.evaluate("STP='mt';renderEquipes()"); await p.wait_for_timeout(300)
    ml=await p.evaluate("(document.querySelector('.mtl')||{}).innerText||''"); print(ml[:600])
    R.append(("📋 résultats : match observé avec observateurs, fautes, contestation", "Observé" in ml and "Les Ours" in ml and "contestation" in ml and "filet" in ml.lower() and "3 touches" in ml, ml[:200]))
    R.append(("📋 résultats : demi-groupe affiché", "Les Lynx A" in ml, ""))
    await p.locator(".mtl button:has-text('Bilan')").first.dispatch_event("click"); await p.wait_for_timeout(200)
    R.append(("bilan des observateurs ouvert depuis la liste", await p.evaluate("!!document.getElementById('vmod')"), ""))
    await p.evaluate("(function(){var o=document.getElementById('vmod');if(o)o.remove();epsSelectClass('TMELEC')})()"); await p.wait_for_timeout(1500)
    R.append(("onglet 📜 CCF visible pour une terminale", await p.evaluate("getComputedStyle(document.querySelector('.epst-nav [data-t=ccf]')).display")!="none", ""))
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
