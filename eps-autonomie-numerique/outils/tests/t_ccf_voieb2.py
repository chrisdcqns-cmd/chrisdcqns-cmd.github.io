# 🧗 CCF escalade : projets de la voie B (14/12/2026, « les projets de la voie B ne sont pas cliquables », « on ne voit pas les points de la voie B »)
#   appuis tactiles réels sur une tablette élève, deux tablettes synchronisées (faux script), projets rangés par voie, projet manquant saisi dans le passage.
import asyncio, sys, subprocess, time, json, os, urllib.request
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8868", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "mockgs.py")]); time.sleep(1.5)
B = "http://localhost:8868/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
L = {"items": {"lst|T": {"id": "lst|T", "nom": "TTEST", "el": ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON"], "ts": 1}}, "pend": {}, "app": {}}
SEED = "try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + repr(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0&down=0").read()
        cp = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cp.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 900, "height": 1200}, has_touch=True, is_mobile=True); await ce.add_init_script(SEED + "}catch(e){}")
        p = await cp.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append("P " + str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        await p.evaluate("sesPut('esc','lst|T',S=>{S.voie='pro';S.open=true;S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('lst|T')).map(x=>x.k),g:''}]});T.act='esc';T.cls='lst|T';T.view='suivi';saveT();EPSD.syncOne(KEY)")
        await p.wait_for_timeout(2500)
        e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("E " + str(x)[:200])); await e.goto(B + "ccf/"); await e.wait_for_timeout(4000)
        await e.evaluate("E.cls='lst|T';E.act='esc';E.team='q1';E.tab='pra';SUB.esc='projet';saveE();document.querySelectorAll('.epsg').forEach(x=>x.remove());render()"); await e.wait_for_timeout(600)
        st = lambda: e.evaluate("JSON.stringify((get('tm:esc:lst|T:q1')||{pass:[]}).pass.map(p=>p.voie+(p.zone||'-')))")
        t = await e.evaluate("document.getElementById('m').innerText")
        ok("projets : un choix « Projets voie A · Projets voie B »", "Projets voie A" in t and "Projets voie B" in t, t[:300])
        ok("projets voie A : 3 cartes (une voie à l'écran)", await e.evaluate("document.querySelectorAll('.card.pj').length") == 3)
        # A : tous les projets au doigt
        for n in range(3):
            await e.locator(".card.pj").nth(n).locator(".zb").nth(1).tap(); await e.wait_for_timeout(250)
        ok("voie A : 3 projets saisis au doigt", (await st()).count("A2") == 3, await st())
        await e.locator(".vab button", has_text="Projets voie B").tap(); await e.wait_for_timeout(400)
        h = await e.evaluate("[].map.call(document.querySelectorAll('.card.pj b[style]'),x=>x.innerText).join('|')")
        ok("voie B : 3 cartes des grimpeurs", await e.evaluate("document.querySelectorAll('.card.pj').length") == 3, h)
        for n, z in ((0, 2), (1, 3), (2, 0)):
            await e.locator(".card.pj").nth(n).locator(".zb").nth(z).tap(); await e.wait_for_timeout(300)
        s1 = await st()
        ok("voie B : 3 projets saisis au doigt (Z3, Z4, Z1)", "B3" in s1 and "B4" in s1 and "B1" in s1, s1)
        # le professeur écrit sur la même cordée (tirage) pendant ce temps : rien n'est perdu
        await p.wait_for_timeout(7000)
        await p.evaluate("upd('tm:esc:lst|T:q1',{},F=>{F.voies={A:'Corde 1',B:'Corde 2'}});EPSD.syncOne(KEY)"); await p.wait_for_timeout(8000)
        s2 = await st()
        ok("après la synchronisation avec la tablette du professeur : projets B toujours là", "B3" in s2 and "B4" in s2, s2)
        # passages : rangés par voie, points de la voie B
        await e.evaluate("SUB.esc='grimpe';render()"); await e.wait_for_timeout(400)
        t = await e.evaluate("document.getElementById('m').innerText")
        ok("passages : une tuile par grimpeur (3), pas une liste par voie", await e.evaluate("document.querySelectorAll('.gtl button').length") == 3, t[:300])
        await e.locator(".gtl button").nth(0).tap(); await e.wait_for_timeout(300)
        await e.locator(".vab button", has_text="Voie B").tap(); await e.wait_for_timeout(400)
        h3 = await e.evaluate("document.querySelector('.gc h3').innerText")
        ok("nom puis « Voie B » : son passage B, projet et grimpe sur la même carte", "voie B" in h3 and await e.evaluate("/Mon projet/i.test(document.querySelector('.gc').innerText)&&/Ma grimpe/i.test(document.querySelector('.gc').innerText)"), h3)
        ok("le projet B saisi plus tôt est là (Z3)", await e.evaluate("!!document.querySelector('.gc .zb.z3.on')"))
        await e.locator(".dgs .dgb").nth(7).tap(); await e.wait_for_timeout(300)
        r = await e.evaluate("[].map.call(document.querySelectorAll('.card.soft.big'),x=>x.innerText).join('|')")
        ok("voie B : points prévus du projet et points obtenus affichés", "pts prévus" in r and "total 30" in r, r)
        await e.locator(".gc .zb").nth(0).tap(); await e.wait_for_timeout(300)
        ok("projet modifiable sur la carte du passage", "B1" in await st(), await st())
        # projet manquant : saisi dans le passage
        await e.evaluate("(()=>{const F=escF();F.pass.forEach(q=>{if(q.voie==='B')q.zone=null});escSave(F,1);ESCGI['lst|T|q1']=escK(F.pass.find(q=>q.voie==='B'));render()})()"); await e.wait_for_timeout(400)
        ok("projet de la voie B pas fait : l'annonce est proposée dans le passage", await e.evaluate("/Choisis la zone visée/.test(document.querySelector('.gc').innerText)"))
        await e.locator(".gc .zb").nth(1).tap(); await e.wait_for_timeout(300)
        ok("… et se saisit au doigt", "B2" in await st(), await st())
        # l'enseignant retire un élève après coup
        await p.evaluate("T.view='team';saveT()"); 
        sk = await e.evaluate("(()=>{PX.teach=true;escSkip(escF().pass[1].el,1);PX.teach=false;const F=escF();return [F.pass.filter(q=>q.skip).length,F.pass.reduce((s,q)=>s+escPrevu(PX.J,q),0),F.pass.filter(q=>!q.skip).reduce((s,q)=>s+escPrevu(PX.J,q),0)]})()")
        ok("élève retiré (« Ne grimpe pas ») : ses 2 passages ne comptent plus", sk[0] == 2 and sk[1] == sk[2], sk)
        await e.evaluate("render()"); await e.wait_for_timeout(300)
        ok("sa tuile est barrée « ne grimpe pas »", "ne grimpe pas" in await e.evaluate("document.querySelector('.gtl').innerText"))
        sv = await p.evaluate("(()=>{DB=ld();const S=ses('esc','lst|T'),X=svTeam('esc',{P:proto('esc','pro'),c:clsById('lst|T'),S},S.eq[0]);return X.info})()")
        ok("aucune erreur de page", not errs, errs[:4])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
sys.exit(rc)
