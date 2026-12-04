# Tournoi commun (tournoi/) : les cinq formes, règle en or, tour du monde, classement. python3 t_tournoi.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8841", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8841/eps-autonomie-numerique/"
JS = """(fmt)=>{var T={id:'x'+fmt,k:'t',nom:'t',act:'badminton',fmt:fmt,P:[],o:{terrains:2,cible:11,duree:0,pv:1,pn:0,pd:0,or:{on:true,nom:'Volant d or',pts:2},bonus:{on:true,nom:'B',pts:1},tdm:true,poules:2,rondes:3,ecart:3},M:[],at:Date.now()};
 for(var i=0;i<7;i++)T.P.push({id:'p'+i,n:'J'+i,m:[]}); EPSTN.start(T); var n=0;
 for(var g=0;g<60;g++){ var J=T.M.filter(function(m){return m.st==='jeu'}); if(fmt==='atp'&&g<6){var a=T.lad[3+g%3],b=T.lad[g%3];var m=T.M.push({id:'d'+g,a:a,b:b,sa:0,sb:0,c:1,st:'jeu',bo:{a:0,b:0},def:a});J=T.M.filter(function(m){return m.st==='jeu'});}
   if(!J.length)break; var m=J[0]; if(g%5===0){m.or='a';}else{m.sa=11;m.sb=g%3;} if(g%4===0)m.bo.b=1; EPSTN.finish(T,m); n++; }
 var C=EPSTN.classement(T); return {n:n,cl:C.length,pts:C.map(function(r){return r.pts}),rd:T.rd,q:(T.q||[]).length,M:T.M.length,dup:T.M.filter(function(m){return m.st==='jeu'}).some(function(m,i,A){return A.some(function(x,j){return j!==i&&(x.a===m.a||x.b===m.a||x.a===m.b||x.b===m.b||x.c===m.c)})})};}"""
async def main():
    out=[]; errs=[]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width":1024,"height":768})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")  # « ＋ Nouveau tournoi » : tablette de l'enseignant
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B+"tournoi/"); await p.wait_for_timeout(1500)
        for f in ["roi","md","poule","suisse","atp"]:
            r = await p.evaluate(JS, f); out.append((f+" : matchs joués, classement complet, aucun joueur ni terrain en double", r["n"]>=3 and r["cl"]==7 and not r["dup"], r))
        # parcours écran : nouveau tournoi au clavier
        await p.click("#nw"); await p.fill("#tnoms","Ana\nBen\nCléo\nDan\nEva"); await p.click("[data-fmt=roi]"); await p.fill("#tnoms","Ana\nBen\nCléo\nDan\nEva"); await p.fill("#tter","2"); await p.click("#tgo"); await p.wait_for_timeout(400)
        out.append(("écran : 2 terrains en jeu", await p.locator(".ct .sd").count()==4))
        for i in range(11): await p.locator("[data-pl]").first.click()
        await p.locator("[data-fin]").first.click(); await p.wait_for_timeout(300)
        out.append(("fin de match : le gagnant reste, file mise à jour", await p.locator(".q span").count()>=1))
        await p.locator("[data-or]").first.click(); await p.wait_for_timeout(300)
        await p.click("[data-tab=cl]"); await p.wait_for_timeout(200)
        out.append(("classement affiché (5 lignes)", await p.locator("table.cl tbody tr").count()==5))
        ovf = await p.evaluate("document.documentElement.scrollWidth>innerWidth+1"); out.append(("pas de débordement", not ovf))
        await p.set_viewport_size({"width":390,"height":844}); await p.click("[data-tab=jeu]"); await p.wait_for_timeout(200)
        out.append(("téléphone : pas de débordement", not await p.evaluate("document.documentElement.scrollWidth>innerWidth+1")))
        await b.close()
    srv.terminate(); ko=0
    for o in out:
        print(("OK " if o[1] else "ÉCHEC ")+o[0], *(o[2:] if len(o)>2 else [])); ko+= not o[1]
    print("erreurs de page:", errs); sys.exit(1 if ko or errs else 0)
asyncio.run(main())
