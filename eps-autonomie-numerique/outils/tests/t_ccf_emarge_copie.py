# 🛡 CCF · Présence : signatures doublées (14/12/2026, « la deuxième signature a pu échouer et disparaître malgré une validation de l'élève ; duplique la signature »)
#   + export des signatures (fichier .json, SVG) pour remplir un tableau. python3 t_ccf_emarge_copie.py <racine>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8871/eps-autonomie-numerique/"
LISTS = {"items": {"lst|T": {"id": "lst|T", "nom": "TTEST", "el": ["David DUPONT", "Emma ESTEVE"], "ts": 1}}, "pend": {}}
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + repr(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1100, "height": 850}, accept_downloads=True); await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(LISTS) + "))}catch(e){}")
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        await p.evaluate("sesPut('esc','lst|T',S=>{S.voie='pro'});T.act='esc';T.cls='lst|T';T.view='pres';saveT();emFill();render()"); await p.wait_for_timeout(500)
        rid = await p.evaluate("emRows('esc','lst|T')[0].rid")
        async def signe(f):
            await p.evaluate("emSign('%s','%s')" % (rid, f)); await p.wait_for_timeout(400)
            x0, y0, w, h = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
            await p.mouse.move(x0 + w * .1, y0 + h * .6); await p.mouse.down()
            for i in range(1, 30): await p.mouse.move(x0 + w * (.1 + i * .025), y0 + h * (.6 - .3 * ((i % 6) / 6)), steps=2)
            await p.mouse.up(); await p.click('.emsm [data-ok]'); await p.wait_for_timeout(400)
        await signe("cv"); await signe("pr")
        cp = await p.evaluate("['cv','pr'].map(f=>!!(get(sgId('esc','lst|T','%s',f))||{}).p)" % rid)
        ok("chaque signature est écrite deux fois (ligne + copie à part)", cp == [True, True], cp)
        bk = await p.evaluate("JSON.parse(localStorage.getItem('ccf.sig.bak')||'[]').length")
        ok("… et une troisième fois dans la copie locale de la tablette", bk >= 2, bk)
        # une version périmée de la ligne (autre tablette, sans la signature de présence) arrive
        await p.evaluate("(()=>{const id=emPre('esc','lst|T')+'%s',o=clone(get(id));delete o.pr;put(id,o);render()})()" % rid); await p.wait_for_timeout(500)
        r = await p.evaluate("(()=>{const x=get(emPre('esc','lst|T')+'%s');return [!!(x.pr&&x.pr.p),document.querySelectorAll('.emt tbody tr')[0].querySelectorAll('td.ems svg, td.ems img').length]})()" % rid)
        ok("signature de présence effacée par une ligne périmée : revenue de sa copie, réécrite et affichée", r[0] and r[1] == 2, r)
        # fusion entre tablettes
        mg = await p.evaluate("""(()=>{const a={rid:'r1',nom:'X',u:10,cv:{p:'M1 1',t:5},pr:{p:'M2 2',t:8}},b={rid:'r1',nom:'Y',u:20,cv:{p:'M1 1',t:5}},c={rid:'r1',nom:'Z',u:30,prX:9};
          const m1=emMerge(a,b),m2=emMerge(a,c);return [m1.nom,!!m1.pr,m2.nom,!!m2.pr,!!m2.cv]})()""")
        ok("fusion : une ligne plus récente sans signature ne l'efface pas ; un effacement voulu plus récent l'efface", mg == ["Y", True, "Z", False, True], mg)
        # changement d'élève sur la ligne : signatures effacées et pas ressuscitées
        await p.evaluate("emSave('%s',x=>{delete x.cv;delete x.pr;x.cvX=x.prX=Date.now()});render()" % rid); await p.wait_for_timeout(400)
        ok("effacement voulu (changement d'élève) : les copies ne font pas revenir les signatures", await p.evaluate("(()=>{const r=emRow('%s');return !r.cv&&!r.pr})()" % rid))
        await signe("cv"); await signe("pr")
        async with p.expect_download() as dl:
            await p.evaluate("[].find.call(document.querySelectorAll('button'),b=>/Signatures \\(fichier\\)/.test(b.innerText)).click()")
        d = await dl.value; data = json.loads(open(await d.path(), encoding="utf-8").read())
        L = data["lignes"]
        ok("export : fichier .json, une ligne par élève, signatures en SVG", d.suggested_filename.endswith(".json") and L[0]["nom"] == "DUPONT" and "<svg" in L[0]["convocation"]["svg"] and "<svg" in L[0]["presence"]["svg"], (d.suggested_filename, L[:1]))
        ok("aucune erreur de page", not errs, errs[:3])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
