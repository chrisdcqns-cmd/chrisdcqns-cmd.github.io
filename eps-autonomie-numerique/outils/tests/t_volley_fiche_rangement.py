# Fiche de situation compartimentée (but, consigne, 🔁 à retenir, cases, validation en bas, ▶ Lecture du schéma) et 🧹 rangement à l'arrêt (04/12/2026)
# python3 t_volley_fiche_rangement.py <racine du dépôt>
import asyncio,sys,subprocess,time,json,re
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8833","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8833/eps-autonomie-numerique/volley/"; CL="2GT6"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
T=open(ROOT+"/eps-autonomie-numerique/volley/trame-situations.js").read()
J=json.JSONDecoder().raw_decode(T[T.index('push(')+5:])[0]; X=J['lecons'][0]['sits'][0]  # 1re trame seulement (une 2e a été ajoutée le 14/12/2026)
async def main():
  R=[];E=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":1180,"height":1800}); await ct.add_init_script(SEED)
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); await p.goto(B); await p.wait_for_timeout(4000)
    await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()"%CL)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[{id:'q0',nom:'Les Aigles',el:E.slice(0,3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]},{id:'q1',nom:'Les Lynx',el:E.slice(3,6).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}];
      c.plans={};c.plans[today()]={tab:{},ins:{},ter:{2:['q0','q1']},u:Date.now()};save()})()""")
    x={"t":X["t"],"cons":X["cons"],"cr":X["crQ"],"rr":X["crR"],"org":X["org"],"simp":X["simp"],"comp":X["comp"],"img":""}
    h=await p.evaluate("(x)=>{const d=document.createElement('div');d.id='tfi';d.innerHTML=snFiche0(x,1);document.body.appendChild(d);return [...d.querySelectorAll('.sfb')].map(b=>b.className.replace('sfb ','')+'='+b.innerText.replace(/\\s+/g,' ').slice(0,90)).join(' || ')}",x)
    print(h)
    R.append(("🎯 But séparé de la consigne", "but=🎯 But renvoyer le ballon" in h, h))
    R.append(("📋 Consigne sans la ligne « But : »", "cons=📋 Consigne" in h and "But :" not in h.split("cons=")[1].split("||")[0], h))
    R.append(("🔁 À retenir : changement de rôle / atelier mis en avant", re.search(r"key=🔁 À retenir.*(change d'atelier|rôles tournent)",h) is not None, h))
    R.append(("cases ✅ 🧭 ➖ ➕", all(k in h for k in ["cr=✅","org=🧭","simp=➖","comp=➕"]), h))
    # ▶ Lecture du schéma
    await p.evaluate("(src)=>{const d=document.getElementById('tfi');d.innerHTML=`<div class='snsch'><img src='${src}'><div class='snsvg' hidden></div><button class='snplay' onclick='snPlay(this)'>▶ Lecture</button></div>`}", X["img"])
    await p.locator(".snplay").first.dispatch_event("click"); await p.wait_for_timeout(600)
    lp=await p.evaluate("(function(){const s=document.querySelector('#tfi .snsvg svg');return s?s.getAnimations({subtree:true}).length+':'+document.querySelector('.snplay').innerText:'0'})()")
    R.append(("▶ Lecture trace les flèches du schéma", lp.split(':')[0]!='0' and 'Revoir' in lp, lp))
    # carte de la tablette du coach : validation en bas
    await p.evaluate("planEditD(C(),today(),p=>{p.sn={all:{t:'Le déménageur',cons:%s,cr:'',org:%s,at:Date.now()}}})"%(json.dumps(X["cons"]),json.dumps(X["org"])))
    last=await p.evaluate("(function(){const c=C(),t=c.equipes[0];localStorage.setItem('eps.vsn.seen',String(planOf(c).sn.all.at));const d=document.getElementById('tfi');d.innerHTML=coSn(c,t);const k=d.querySelector('.snco').lastElementChild;return k.tagName+':'+k.innerText})()")
    import os
    if os.environ.get('SHOT'):
        await p.evaluate("(function(){const d=document.getElementById('tfi');d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#fff;overflow:auto;padding:12px';const c=C();planEditD(c,today(),q=>{q.sn.all.img=''});})()")
        await p.set_viewport_size({"width":1024,"height":1300}); await p.screenshot(path=os.environ['SHOT']+'_carte.png'); await p.set_viewport_size({"width":1180,"height":1800})
        await p.evaluate("document.getElementById('tfi').style.cssText=''")
    R.append(("tablette : « ✓ Situation validée » en bas de la fiche", last.startswith("BUTTON") and "validée" in last, last))
    # 🧹 arrêt de la leçon avec rangement
    r=await p.evaluate("window.__go=0;var r=epsStopAsk(C().nom,()=>{window.__go=1});RGS.ter={};RGS.bal=[];rgDraw();r")
    txt=await p.evaluate("document.querySelector('#vrg').innerText")
    R.append(("fenêtre d'arrêt : terrains et ballons", r is True and "Terrain 2" in txt and "ballons" in txt, txt[:200]))
    await p.locator("#vrg .rgr:has-text('Terrain 2') button:has-text('Les Aigles')").first.dispatch_event("click"); await p.locator("#vrg .rgr:has-text('Terrain 2') button:has-text('Les Lynx')").first.dispatch_event("click")
    await p.locator("#vrg .rgr:has-text('ballons') button:has-text('Les Lynx')").first.dispatch_event("click")
    if os.environ.get('SHOT'): await p.screenshot(path=os.environ['SHOT']+'_arret.png')
    bt=await p.evaluate("document.querySelector('#vrg .pbtn').innerText"); R.append(("bouton « Arrêter et envoyer le rangement »","rangement" in bt,bt))
    await p.locator("#vrg .pbtn").first.dispatch_event("click"); await p.wait_for_timeout(300)
    rg=await p.evaluate("JSON.stringify(planOf(C()).rg)+'|'+window.__go")
    R.append(("rangement enregistré dans le plan du jour, leçon arrêtée", '"2":["q0","q1"]' in rg and '"bal":["q1"]' in rg and rg.endswith('|1'), rg))
    co=await p.evaluate("(function(){const c=C(),t=c.equipes[1];localStorage.removeItem('eps.vrg.seen');const d=document.getElementById('tfi');d.innerHTML=coRg(c,t);return d.innerText})()"); await p.wait_for_timeout(300)
    pop=await p.evaluate("(document.getElementById('vsnp')||{}).innerText||''")
    R.append(("tablette des Lynx : terrain 2 + ballons, avec les Aigles, plein écran", "terrain 2" in co and "ballons" in co and "Aigles" in co and "Rangement" in pop, co+' / '+pop[:80]))
    await p.evaluate("document.getElementById('vsnp').remove();(function(){const t=C().equipes[1];jour(t).rgok=planOf(C()).rg.at;save()})()")
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(400); await p.evaluate("DBV=true;renderEquipes()"); await p.wait_for_timeout(300)
    st=await p.evaluate("(document.querySelector('.rgst')||{}).innerText||''")
    R.append(("📡 Suivi : état du rangement (Lynx ✓ rangé, Aigles ⏳)", "Lynx ✓ rangé" in st and "Aigles ⏳" in st, st))
    await b.close()
  srv.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
