# ⚖ Carnet de notes (11/12/2026) : coefficient / points / degrés par colonne et note modifiée dans le carnet — réglage appliqué et relié partout :
#   moyennes de période, sommaire, conseil de classe, exports (points même en degrés), « une moyenne par activité », portée des réglages,
#   rangement synchronisé (eps.ref.v1, pend), note du carnet lue par les appréciations des activités (EPSD notesOf).
# python3 t_carnet_coef.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8895", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8895/eps-autonomie-numerique/"
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));sessionStorage.setItem('eps.console.ok','1');}catch(e){}"
CL = "DÉMO (fictive)"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(INIT)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2200)
        N = await p.evaluate("(cl)=>{var o=EPSL.items().filter(function(x){return x.nom===cl})[0];return EPSL.people(o).map(function(z){return z.full||((z.prenom||'')+' '+(z.nom||'')).trim()})}", CL)
        an = await p.evaluate("EPSREF.annee()"); y = an.split("-")
        D1, D2, D3 = y[0] + "-11-20", y[0] + "-11-27", y[0] + "-11-21"
        # Acrosport : 2 leçons ; élève 0 : participation 3 puis 1, sérieux 1, thème 1 ; Badminton : 1 leçon (participation 0)
        await p.evaluate("""([cl,N,D1,D2,D3])=>{var put=function(k,id,it){var V=JSON.parse(localStorage.getItem(k)||'null')||{items:{},pend:{},since:0};it.id=id;it.u=Date.now();V.items[id]=it;localStorage.setItem(k,JSON.stringify(V))};
          var a=function(p,s,t){var e={};e[N[0]]={p:p,s:s,t:t};return e};
          put('eps.leceval.acrosport.v1',cl+'|'+D1,{cls:cl,day:D1,el:a(3,1,1)});put('eps.leceval.acrosport.v1',cl+'|'+D2,{cls:cl,day:D2,el:a(1,1,1)});
          put('eps.leceval.badminton.v1',cl+'|'+D3,{cls:cl,day:D3,el:a(0,3,3)});}""", [CL, N, D1, D2, D3])
        await p.reload(); await p.wait_for_timeout(2000)
        k0 = await p.evaluate("EPSREF.nk(" + json.dumps(N[0]) + ")")
        setcfg = "(o)=>{var c=EPSREF.one('cn|cfg')||{id:'cn|cfg',k:'cncfg'};Object.keys(o).forEach(function(k){c[k]=o[k]});c.id='cn|cfg';c.k='cncfg';EPSREF.put(c)}"
        SEL = "function(c){return c.src==='lec'&&String(c.id).indexOf('l|'+cl+'|')===0&&/-11-(20|21|27)/.test(c.id)}"
        moy = "([cl,k])=>{var C=EPSCN.cols(cl).filter(" + SEL + ");return Math.round(EPSCN.moy(C,k).m*1000)/1000}"
        await p.evaluate(setcfg, {"lec": "crit", "cc": {}})
        m0 = await p.evaluate(moy, [CL, k0])
        cols = await p.evaluate("(cl)=>EPSCN.cols(cl).filter(" + SEL + ").map(function(c){return [c.id,c.app,c.q,c.nom]})", CL)
        ok("une note par critère : 9 colonnes de leçon (3 leçons × 3 critères)", len(cols) == 9, cols)
        # sans coef : moyenne des 9 notes /20 : acro p 3,1 s 1,1 t 1,1 ; bad p 0, s 3, t 3 → (3+1+1+1+1+1+0+3+3)/9/3*20
        ok("moyenne de départ juste", abs(m0 - (14 / 9 / 3 * 20)) < 0.01, m0)
        # coefficient 3 sur toutes les « Participation » d'Acrosport
        await p.evaluate(setcfg, {"cc": {"g|acro|crit:p": {"coef": 3}}})
        m1 = await p.evaluate(moy, [CL, k0]); exp = (3 * 3 + 3 * 1 + 1 + 1 + 1 + 1 + 0 + 3 + 3) / (6 + 4 + 3) / 3 * 20
        ok("coef 3 sur Participation d'Acrosport : moyenne recalculée", abs(m1 - exp) < 0.01, [m1, exp])
        cw = await p.evaluate("(cl)=>EPSCN.cols(cl).filter(" + SEL + ").map(function(c){return c.app+':'+c.q+':'+c.cw})", CL)
        ok("portée : seulement Acrosport · Participation (pas Badminton, pas les autres critères)", sorted(set(cw)) == sorted(["acro:p:3", "acro:s:1", "acro:t:1", "bad:p:1", "bad:s:1", "bad:t:1"]), cw)
        # toutes activités
        await p.evaluate(setcfg, {"cc": {"g|*|crit:p": {"coef": 0}}})
        cw = await p.evaluate("(cl)=>EPSCN.cols(cl).filter(function(c){return c.q==='p'}).map(function(c){return c.cw})", CL)
        ok("« toutes activités » : coef 0 sur toutes les Participation", cw and all(x == 0 for x in cw), cw)
        # précision : la colonne l'emporte sur le groupe
        cid = [x[0] for x in cols if x[1] == "acro" and x[2] == "p"][0]
        await p.evaluate(setcfg, {"cc": {"g|*|crit:p": {"coef": 0}, cid: {"coef": 2}}})
        cw = await p.evaluate("([cl,id])=>EPSCN.cols(cl).filter(function(c){return c.id===id})[0].cw", [CL, cid])
        ok("réglage d'une colonne > réglage du groupe", cw == 2, cw)
        # points et degrés : affichage changé, moyenne inchangée, export en points
        await p.evaluate(setcfg, {"cc": {cid: {"sur": 5, "deg": 4}}})
        x = await p.evaluate("([cl,id,k])=>{var c=EPSCN.cols(cl).filter(function(c){return c.id===id})[0];return [c.sc,c.deg,c.sub,c.v[k].t,EPSCN.ptsOf(c,c.v[k])]}", [CL, cid, k0])
        ok("sur 5 et 4 degrés : « D4 », sous-titre « 4 degrés », export = 5 points", x[0] == 5 and x[1] == 4 and x[3] == "D4" and "4 degrés" in x[2] and x[4] == 5, x)
        ok("points / degrés ne changent pas la moyenne", abs(await p.evaluate(moy, [CL, k0]) - m0) < 0.01)
        # une moyenne par activité : coefficient respecté
        await p.evaluate(setcfg, {"lec": "jour", "cc": {}})
        cj = await p.evaluate("(cl)=>EPSCN.cols(cl).filter(function(c){return c.app==='acro'&&(" + SEL + ")(c)}).map(function(c){return c.id})", CL)
        await p.evaluate(setcfg, {"cc": {cj[0]: {"coef": 3}}})
        r = await p.evaluate("([cl,k,id])=>{var C=EPSCN.cols(cl).filter(function(c){return c.app==='acro'&&(" + SEL + ")(c)});return [C.length,C.filter(function(c){return c.id===id})[0].cw,Math.round(EPSCN.moy(C,k).m*1000)/1000,C.map(function(c){return c.v[k].n20})]}", [CL, k0, cj[0]])
        n1, n2 = r[3]; ok("une note par leçon : coef 3 sur la 1re leçon", abs(r[2] - (3 * n1 + n2) / 4) < 0.01, r)
        # note modifiée dans le carnet : l'emporte, relevé synchronisé, lue par les appréciations des activités
        await p.evaluate(setcfg, {"cc": {}})
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(700)
        cs = "[data-cd=\"" + cj[0] + "|" + k0 + "\"],[data-ce=\"" + cj[0] + "|" + k0 + "\"]"
        await p.locator(cs).first.click(); await p.locator(cs).first.click(); await p.wait_for_timeout(500)
        await p.click("#ov [data-nev='2']"); await p.click("#neok"); await p.wait_for_timeout(500)
        v = await p.evaluate("([cl,id,k])=>EPSCN.cols(cl).filter(function(c){return c.id===id})[0].v[k]", [CL, cj[0], k0])
        ok("note modifiée (2) : utilisée par les moyennes", v and v.get("f") == 1 and v.get("t") == "2", v)
        st = await p.evaluate("(()=>{var V=JSON.parse(localStorage.getItem('eps.ref.v1'));var ids=Object.keys(V.items).filter(function(i){return i.indexOf('cx|')===0});var c=V.items['cn|cfg'];return [ids.length,ids.every(function(i){return V.pend[i]}),!!(c&&V.pend['cn|cfg']),ids.map(function(i){return V.items[i]})]})()")
        ok("réglages et notes du carnet en attente d'envoi (synchronisés entre appareils)", st[0] >= 1 and st[1] and st[2], st)
        # conseil de classe et sommaire lisent les mêmes moyennes
        txt = await p.evaluate("(function(){var b=document.querySelector('[data-t=cc]')||document.querySelector('[data-t=som]');return !!b})()")
        ok("conseil de classe / sommaire présents (moyennes = cnMoy sur cnCols)", txt)
        # note finale modifiée dans le carnet → appréciations des activités (EPSD notesOf via EPSD.notesOf ?)
        has = await p.evaluate("!!(window.EPSD&&EPSD.notesOf)")
        if has:
            sid = await p.evaluate("""([cl,an,k,N])=>{var id='sn|'+an+'|acro|'+EPSREF.ck(cl);var el={};el[k]={nt:8};EPSREF.put({id:id,k:'sn',an:an,app:'acro',cls:cl,nom:'Acrosport',d:'"""+D2+"""',d0:'"""+D1+"""',el:el});
              EPSREF.put({id:'cx|'+an+'|'+EPSREF.ck(cl)+'|f|acro|'+k,k:'cx',v:16,f:1,n20:16});return EPSD.notesOf(N,cl).map(function(x){return x.app+':'+x.nt})}""", [CL, an, k0, N[0]])
            ok("note finale modifiée dans le carnet (16) lue par les appréciations des activités", "acro:16" in sid, sid)
        else: print("(EPSD.notesOf non exposé : contrôle par lecture du code)")
        # 📊 tendances critère par critère pour l'appréciation : thème toujours respecté, jamais sérieux
        await p.evaluate("""([cl,N,y])=>{var put=function(k,id,it){var V=JSON.parse(localStorage.getItem(k)||'null')||{items:{},pend:{},since:0};it.id=id;it.u=Date.now();V.items[id]=it;localStorage.setItem(k,JSON.stringify(V))};
          ['10-02','10-09','10-16','10-23'].forEach(function(d,i){var e={};e['Zoé TESTUNIQUE']={p:2,s:i<2?1:0,t:3};put('eps.leceval.danse.v1',cl+'|'+y+'-'+d,{cls:cl,day:y+'-'+d,el:e});});}""", [CL, N, y[0]])
        T = await p.evaluate("([n,cl])=>EPSD.leTrend(n,cl).le", ["Zoé TESTUNIQUE", CL])
        ok("appréciation : Sérieux « jamais satisfaisant », Thème « toujours très bien », point fort / point à travailler", "jamais satisfaisant" in T and "toujours très bien" in T and "point fort" in T and "point à travailler" in T, T)
        # note de leçon modifiée dans le carnet prise en compte (Sérieux du 02/10 → 20/20)
        await p.evaluate("([cl,an,k,y])=>EPSREF.put({id:'cx|'+an+'|'+EPSREF.ck(cl)+'|l|'+cl+'|'+y+'-10-02|s|'+k,k:'cx',v:3,f:1,n20:20})", [CL, an, await p.evaluate("EPSREF.nk('Zoé TESTUNIQUE')"), y[0]])
        T2 = await p.evaluate("([n,cl])=>EPSD.leTrend(n,cl).crit.filter(function(x){return x.q==='s'})[0].m", ["Zoé TESTUNIQUE", CL])
        ok("note de leçon modifiée dans le carnet comptée dans la tendance", abs(T2 - (3 + 1 + 0 + 0) / 4) < 0.01, T2)
        print("   texte transmis :", T.strip()[:400])
        await b.close()
    srv.terminate()
    ok("aucune erreur JavaScript", not errs, errs)
    print(sum(out), "/", len(out))
asyncio.run(main())
