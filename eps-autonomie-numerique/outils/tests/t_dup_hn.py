# ⧉ Dupliquer une évaluation · 📒 la compter ou non dans les notes (01/12/2026) : Escalade (EPSE.store), Volley (EPSE.create), carnet de notes
import asyncio, sys, subprocess, time, json, urllib.parse
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8887", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8887/eps-autonomie-numerique/"
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');if(!localStorage.getItem('eps.share.v1'))localStorage.setItem('eps.share.v1',JSON.stringify({url:'https://script.google.com/macros/s/TEST/exec',key:'k'}));}catch(e){}"
KO = []
def ok(t, c, d=""): print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True); c or KO.append(t)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(INIT)
        async def route(r):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(r.request.url).query))
            await r.fulfill(status=200, content_type="application/javascript", body=q.get("callback", "x") + "(" + json.dumps({"keyOk": True}) + ")")
        await c.route("https://script.google.com/**", route)
        p = await c.new_page(); errs = []; p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1800)
        # ---- Escalade (EPSE.store)
        await p.goto(B + "escalade/"); await p.wait_for_timeout(4200); await p.evaluate("EPSTESC.go('eval')"); await p.wait_for_timeout(1500)
        await p.evaluate("(function(){var s=document.querySelector('select[data-cls]');var o=[...s.options].find(x=>/D.MO/.test(x.value));if(o){s.value=o.value;s.dispatchEvent(new Event('change'))}})()"); await p.wait_for_timeout(900)
        SET = "(function(){var I=(window.EPSE_INST||[]).filter(function(x){return x.A.app==='%s'})[0];var A=I.A,c=A.classes().filter(function(x){return /D.MO/.test(x.nom)})[0],E=c.eleves[0],a=A.grid().criteres[0];%s})()"
        await p.evaluate(SET % ("esc", "A.setProf(a,E,{d:3,pos:.5});")); await p.evaluate("EPSTESC.go('eval')"); await p.wait_for_timeout(900)
        ok("Escalade : boutons ⧉ Dupliquer et 📒 dans la barre des évaluations", await p.locator("[data-sesdup]").count() == 1 and await p.locator("[data-seshn]").count() == 1)
        await p.click("[data-sesdup]"); await p.wait_for_timeout(300); await p.click("#epse-sesd [data-ok]"); await p.wait_for_timeout(900)
        st = await p.evaluate("(function(){var s=document.querySelector('[data-ses]');return [s.options.length,s.options[0].text,(document.querySelector('[data-seshn]')||{}).textContent]})()")
        ok("copie créée, en cours, hors notes " + str(st), st[0] >= 2 and "Copie de" in st[1] and "Hors notes" in st[2], st)
        d = await p.evaluate(SET % ("esc", "var x=A.prof(a,E);return x&&x.d;"))
        ok("la copie reprend les degrés (degré 4 de l'élève)", d == 3, d)
        await p.click("[data-seshn]"); await p.wait_for_timeout(600)
        ok("📒 : la copie compte de nouveau", "Compte" in (await p.evaluate("(document.querySelector('[data-seshn]')||{}).textContent")))
        # ---- Volley (EPSE.create)
        await p.goto(B + "volley/"); await p.wait_for_timeout(4500)
        has = await p.evaluate("(function(){var I=(window.EPSE_INST||[]).filter(function(x){return x.A.app==='vol'})[0];return !!(I&&I.M&&I.M.sesDup&&I.M.sesHn)})()")
        ok("Volley : M.sesDup et M.sesHn", has)
        html = await p.evaluate("(function(){var I=(window.EPSE_INST||[]).filter(function(x){return x.A.app==='vol'})[0];var c=I.A.classes()[0];return I.M.sesBarHtml(c.nom||c)})()")
        ok("Volley : barre avec ⧉ Dupliquer et 📒", "data-asesdup" in html and "data-aseshn" in html, html[:300])
        # ---- carnet : relevé hors notes écarté des moyennes
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(3500)
        r = await p.evaluate("""(function(){var R=EPSREF,an=R.annee(),cl='TEST HN';
          R.put({id:'sn|'+an+'|esc|'+R.ck(cl)+'|e1',k:'sn',an:an,app:'esc',ev:'e1',nom:'Escalade · A',cls:cl,d0:'2026-11-10',d:'2026-11-10',crit:[],el:{'a b':{n:'B A',p:{},a:{},nt:10}}});
          R.put({id:'sn|'+an+'|esc|'+R.ck(cl)+'|e2',k:'sn',an:an,app:'esc',ev:'e2',nom:'Escalade · B',cls:cl,d0:'2026-11-12',d:'2026-11-12',crit:[],el:{'a b':{n:'B A',p:{},a:{},nt:20}}});
          var n=R.hnSet('esc',cl,'e2',true); var s=R.one('sn|'+an+'|esc|'+R.ck(cl)+'|e2');
          var s1=R.one('sn|'+an+'|esc|'+R.ck(cl)+'|e1'),n2=R.snCopy('esc',cl,'e1','e9','Copie'),s9=R.one('sn|'+an+'|esc|'+R.ck(cl)+'|e9');return [n,!!s.hn,!!s1.hn,n2,s9&&s9.nom,s9&&s9.ev]})()""")
        ok("relevés : hors notes posé sur la seule évaluation visée, copie des relevés " + str(r), r[0] == 1 and r[1] and not r[2] and r[3] == 1 and r[4] == "Escalade · Copie" and r[5] == "e9", r)
        ok("aucune erreur", not errs, errs[:3])
        await b.close()
    print(len(KO), "problème(s)")
asyncio.run(main()); srv.terminate()
