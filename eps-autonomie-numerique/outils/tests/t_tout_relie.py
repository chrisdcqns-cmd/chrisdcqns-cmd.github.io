# « Tout communique » (01/12/2026, demandes de l'enseignant) :
#   - élève supprimé dans les réglages (liste commune) → retiré de l'appli même avec des données, rendu (avec ses données) s'il revient ;
#   - majuscule corrigée dans la liste → nom corrigé dans l'appli, données gardées ;
#   - période de l'activité d'après MON emploi du temps (actEtat), classes hors activité repliées sur « Choisis ta classe » ;
#   - carnet : activités prévues seulement d'après mes cours (pas ceux des collègues) ;
#   - plusieurs évaluations : un relevé par évaluation (deux colonnes dans le carnet), dates de début / fin, ↩ reprise.
# python3 t_tout_relie.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8896", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8896/eps-autonomie-numerique/"
T = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
CL = "DÉMO (fictive)"
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-10, 12)]   # semaines : 10 passées, celle-ci (indice 10), 11 à venir
def cells(rng, code): return ",".join(code if i in rng else "" for i in range(len(W)))
EDT = {"data": {"T": [["MOI"], ["COLLEGUE"]], "w": W, "acts": ["Danse", "Volley-ball", "Basket-ball"],
  "R": [[0, 8, 10, 0, "TCLASSE", "", cells(range(0, 4), "0")], [0, 8, 10, 0, "TCLASSE", "", cells(range(8, 14), "1")],
        [1, 8, 10, 1, "TCLASSE", "", cells(range(0, 22), "2")], [2, 8, 10, 0, "TAVENIR", "", cells(range(16, 20), "0")]]}}
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1400, "height": 900}); await c.add_init_script(T)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500)
        await p.evaluate("(e)=>{localStorage.setItem('eps.edt.v1',JSON.stringify(e));localStorage.setItem('eps.edt.moi','MOI')}", EDT)
        # ---- listes : classe TCLASSE, Danse avec un élève évalué
        await p.evaluate("""()=>{var V=JSON.parse(localStorage.getItem('eps.lists.v1')||'null')||{items:{},pend:{},since:0,app:{}};
          V.items.nT={id:'nT',nom:'TCLASSE',el:['Léa DUPONT martin','Hugo PETIT','Inès ROY','Tom BLEU'],st:{},rm:[],off:[],man:1};V.items.nA={id:'nA',nom:'TAVENIR',el:['Zoé VERT','Noé GRIS'],st:{},rm:[],off:[],man:1};localStorage.setItem('eps.lists.v1',JSON.stringify(V));
          EPSL.apply('dan');var D=JSON.parse(localStorage.getItem('danse-eps-v1'));var c=D.classes.filter(function(x){return x.nom==='TCLASSE'})[0];
          c.eleves.forEach(function(e){if(e.prenom==='Hugo')e.ev={afl1:{d:3,pos:.5}};if(e.prenom==='Léa')e.ev={afl2:{d:2,pos:.5}}});localStorage.setItem('danse-eps-v1',JSON.stringify(D));}""")
        noms = lambda: p.evaluate("()=>{var D=JSON.parse(localStorage.getItem('danse-eps-v1'));var c=D.classes.filter(function(x){return x.nom==='TCLASSE'})[0];return c.eleves.map(function(e){return [e.prenom,e.nom,JSON.stringify(e.ev||{})]})}")
        n0 = await noms(); ok("classe reprise dans Danse", len(n0) == 4, n0)
        # majuscule corrigée
        await p.evaluate("()=>{var V=JSON.parse(localStorage.getItem('eps.lists.v1'));var o=V.items.nT;o.el[0]='Léa DUPONT Martin';o.st={};localStorage.setItem('eps.lists.v1',JSON.stringify(V));EPSL.apply('dan')}")
        n1 = await noms(); lea = [x for x in n1 if x[0] == "Léa"]
        ok("majuscule corrigée : nom à jour dans l'appli, évaluation gardée", lea and "Martin" in lea[0][1] and "afl2" in lea[0][2], n1)
        # suppression d'un élève évalué
        await p.evaluate("()=>{var V=JSON.parse(localStorage.getItem('eps.lists.v1'));var o=V.items.nT;o.el=o.el.filter(function(x){return x.indexOf('Hugo')<0});o.rm=[EPSL.nkey('Hugo PETIT')];localStorage.setItem('eps.lists.v1',JSON.stringify(V));EPSL.apply('dan')}")
        n2 = await noms(); ok("élève supprimé dans les réglages : retiré de Danse malgré son évaluation", not [x for x in n2 if x[0] == "Hugo"], n2)
        g = await p.evaluate("()=>JSON.parse(localStorage.getItem('eps.lists.gone.v1')||'[]').length")
        ok("ses données gardées de côté sur la tablette", g >= 1, g)
        cl = await p.evaluate("()=>{EPSL.collect&&EPSL.collect();var V=JSON.parse(localStorage.getItem('eps.lists.v1'));return V.items.nT.el}")
        ok("pas remis dans la liste par les données d'une appli", not [x for x in cl if "Hugo" in x], cl)
        await p.evaluate("()=>{var V=JSON.parse(localStorage.getItem('eps.lists.v1'));var o=V.items.nT;o.el.push('Hugo PETIT');o.rm=[];localStorage.setItem('eps.lists.v1',JSON.stringify(V));EPSL.apply('dan')}")
        n3 = await noms(); hu = [x for x in n3 if x[0] == "Hugo"]
        ok("remis dans la liste : il revient avec son évaluation", hu and "afl1" in hu[0][2], n3)
        # ---- période de l'activité (mon emploi du temps)
        et = await p.evaluate("()=>[EPSD.actEtat('TCLASSE','dan'),EPSD.actEtat('TCLASSE','vol'),EPSD.actEtat('TAVENIR','dan'),EPSD.actEtat('TCLASSE','bk')]")
        ok("Danse terminée, Volley en cours, à venir, et le cours d'un collègue ignoré " + json.dumps([x and x["k"] for x in et]), et[0]["k"] == "fini" and et[1]["k"] == "encours" and et[2]["k"] == "avenir" and et[3]["k"] == "sans", et)
        # ---- Choisis ta classe (élève) en Danse : TCLASSE (finie) et TAVENIR repliées
        e2 = await b.new_context(service_workers="block", viewport={"width": 1200, "height": 850})
        st = await c.storage_state(); await e2.add_cookies([])
        q = await e2.new_page(); q.on("pageerror", lambda x: errs.append(str(x)[:240]))
        await q.goto(B); await q.evaluate("(s)=>{s.forEach(function(kv){localStorage.setItem(kv.name,kv.value)});localStorage.removeItem('eps.teach.until')}", [x for o in st["origins"] for x in o["localStorage"]])
        await q.goto(B + "danse/"); await q.wait_for_timeout(3500)
        gt = await q.evaluate("()=>{var g=document.querySelector('.epsg');if(!g)return null;var d=g.querySelector('.epsg-hors');return {hors:d?d.textContent:'',vis:[].map.call(g.querySelectorAll('.epsg-in>.epsg-g [data-c]'),function(b){return b.textContent})}}")
        ok("Choisis ta classe : classe à venir repliée avec sa remarque, classe finie (celle de la tablette) avec la sienne", gt and "TAVENIR" in gt["hors"] and "commence le" in gt["hors"] and any("TCLASSE" in v and "terminée" in v for v in gt["vis"] + [gt["hors"]]), gt)
        await q.screenshot(path="/tmp/t/gate-hors.png")
        # ---- carnet : prévues d'après mes cours seulement
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2200)
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text="TCLASSE").first.click(); await p.wait_for_timeout(900)
        tx = await p.inner_text("table.cn")
        ok("carnet : Volley prévu (mon cours), pas le Basket du collègue", "Volley" in tx and "Basket" not in tx, tx[:300])
        # ---- plusieurs évaluations (Danse, classe fictive) : un relevé par évaluation, dates, reprise
        await p.goto(B); await p.wait_for_timeout(1500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        await p.goto(B + "danse/"); await p.wait_for_timeout(5000)
        r = await p.evaluate("""(cl)=>{var M=evdan(),c=S.classes.filter(function(x){return x.nom===cl})[0];if(!M||!c||!window.EPSREF)return 'pas prêt';
          c.eleves.forEach(function(e,i){e.ev={afl1:{d:1+(i%4),pos:.5}}});save();EPSREF.snap();var an=EPSREF.annee(),base='sn|'+an+'|dan|'+EPSREF.ck(cl);
          var s0=M.sesInfo(cl);s0.cur.d='2026-11-10';M.sesNew(cl,c.eleves,'Éval 2');var I=M.sesInfo(cl),aid=I.list[I.list.length-1].id;
          var A=EPSREF.one(base+'|'+aid),L=EPSREF.one(base);c.eleves[0].ev={afl1:{d:4,pos:.5}};save();EPSREF.snap();var C=EPSREF.one(base+'|'+M.sesInfo(cl).cur.id);
          return {aid:aid,arch:A?[A.ev,A.nom,Object.keys(A.el).length]:null,legacy:L&&!L.del?1:0,cur:C?[C.ev,C.nom,Object.keys(C.el).length,C.d0]:null}}""", CL)
        ok("l'évaluation rangée garde son relevé (sa colonne)", isinstance(r, dict) and r["arch"] and r["arch"][2] >= 6 and not r["legacy"], r)
        ok("la nouvelle évaluation a son propre relevé, daté de son début", isinstance(r, dict) and r["cur"] and r["cur"][2] == 1 and "Éval 2" in r["cur"][1], r)
        rs = await p.evaluate("""(cl)=>{var M=evdan(),c=S.classes.filter(function(x){return x.nom===cl})[0],I=M.sesInfo(cl),aid=I.list[I.list.length-1].id,cur=I.cur.id;M.sesResume(cl,c.eleves,aid);var J=M.sesInfo(cl);
          return [J.cur.id===aid,J.list.some(function(z){return z.id===cur}),c.eleves.filter(function(e){return e.ev&&e.ev.afl1}).length]}""", CL)
        ok("↩ reprendre l'ancienne évaluation : elle redevient celle en cours, l'autre est gardée", rs[0] and rs[1] and rs[2] >= 6, rs)
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2200)
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(900)
        nf = await p.evaluate("()=>[].filter.call(document.querySelectorAll('th[data-evc]'),function(t){return /^f\\|dan/.test(t.dataset.evc)}).length")
        ok("carnet : une colonne par évaluation de Danse", nf >= 2, nf)
        ok("aucune erreur JavaScript", not errs, errs)
        await b.close()
    srv.terminate()
    print(f"{sum(out)} / {len(out)}"); sys.exit(0 if all(out) else 1)
asyncio.run(main())
