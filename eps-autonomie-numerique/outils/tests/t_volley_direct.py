# ▶ Situation en direct de bout en bout (04/12/2026, l'enseignant : « rien ne va sur la tablette des élèves ») : deux tablettes, faux script.
# python3 t_volley_direct.py <racine du dépôt>   (à lancer depuis outils/tests : mockgs.py)
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8831","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"]); time.sleep(1.5)
B="http://localhost:8831/eps-autonomie-numerique/volley/"; G="http://127.0.0.1:8899/exec"; CL="2GT6"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Jade MOREAU","Louis SIMON"]
SH="localStorage.setItem('eps.share.v1',JSON.stringify({url:'"+G+"',key:'CLE'}));"
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"+SH+"}catch(e){}"
async def main():
  R=[];E=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    ct=await b.new_context(service_workers="block",viewport={"width":1180,"height":1600}); await ct.add_init_script(SEED+"localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));")
    p=await ct.new_page(); p.on("pageerror",lambda e:E.append("prof "+str(e)[:150])); await p.goto(B); await p.wait_for_timeout(4500)
    await p.evaluate("(function(){try{epsSelectClass('%s')}catch(e){}})()"%CL)
    await p.evaluate("""(function(){var c=C(),E=c.eleves;c.equipes=[{id:'q0',nom:'Les Aigles',el:E.slice(0,3).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]},{id:'q1',nom:'Les Lynx',el:E.slice(3,6).map(function(e){return e.id}),jours:{},matchs:[],valid:{},rem:[]}];
      c.plans={};c.plans[today()]={tab:{tab1:'q0'},ins:{},ter:{},u:Date.now()};save()})()""")
    await p.evaluate("syCycle()"); await p.wait_for_timeout(4000)
    cc=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await cc.add_init_script(SEED+"localStorage.setItem('eps.dev.v1',JSON.stringify({id:'tab1',nom:'Tablette 1'}));localStorage.setItem('eps.teach.until','0');")
    q=await cc.new_page(); q.on("pageerror",lambda e:E.append("coach "+str(e)[:150])); await q.goto(B); await q.wait_for_timeout(9000)
    st=await q.evaluate("JSON.stringify({on:coachOn(),tid:CO.tid,cls:(coC()||{}).nom})"); R.append(("la tablette de l'équipe s'ouvre sur Les Aigles",'"tid":"q0"' in st,st))
    # l'enseignant envoie une situation à toutes les équipes
    await p.evaluate("EPST.cur.go('suivi')"); await p.wait_for_timeout(500); await p.evaluate("DBV=true;EQT=null;STP=VOLV='sit';renderEquipes()"); await p.wait_for_timeout(300)
    await p.click(".snv .snchip >> nth=0"); await p.wait_for_timeout(200)
    btn=await p.evaluate("[].map.call(document.querySelectorAll('.snsel button'),function(b){return b.innerText}).join(' | ')"); print("boutons:",btn)
    await p.click(".snt .vseg button:has-text('Non')"); await p.wait_for_timeout(300)  # 📣 Rassembler (oui par défaut depuis le 07/12) : ici envoi direct
    await p.click(".snsel [data-snsend]"); await p.wait_for_timeout(500)
    sent=await p.evaluate("JSON.stringify((planOf(C())||{}).sn)"); R.append(("enregistré côté enseignant",'"all"' in sent,sent[:120]))
    ok=False
    for i in range(10):
        await q.wait_for_timeout(2000)
        h=await q.evaluate("(function(){var o=document.getElementById('vsnp'),c=document.querySelector('.snco');return (o?'POP:'+o.innerText:'')+(c?' CARTE:'+c.innerText:'')})()")
        if h: ok=True; break
    R.append(("reçu sur la tablette de l'équipe (en %d s)"%((i+1)*2), ok, h[:200] if ok else await q.evaluate("JSON.stringify(planOf(coC()))")))
    if ok:
        await q.click("#vsnp .pbtn"); await p.wait_for_timeout(1000)
        for i in range(8):
            await p.evaluate("syCycle()"); await p.wait_for_timeout(2500)
            v=await p.evaluate("(document.querySelector('.snsent')||{}).innerText||''")
            if 'vu' in v.lower(): break
        R.append(("l'enseignant voit que l'équipe l'a vue", 'vu' in v.lower(), v[:200]))
    await b.close()
  srv.terminate(); gs.terminate()
  for n,o,d in R: print(("OK  " if o else "ÉCHEC ")+n+("" if o else " · "+str(d)[:300]))
  print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
