# 📡 CCF en direct : deux tablettes et le faux script (demande de l'enseignant, 07/12/2026 : « c'est en direct, comme pour l'escalade ? »)
#   l'enseignant ouvre le CCF → la tablette élève le voit ; l'équipe tire ses voies et enregistre un passage → le Suivi de l'enseignant l'affiche.
# python3 t_ccf_direct.py <racine du dépôt> [dossier des captures]
import asyncio, sys, subprocess, time, json, os, urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", os.path.join(os.path.dirname(os.path.abspath(__file__)), "mockgs.py")]); time.sleep(1.5)
B = "http://localhost:8863/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
NOMS = ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON", "David DUPONT"]
SEED = "try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TTEST',el:" + json.dumps(NOMS) + ",ts:1}},pend:{},app:{}}));if(!localStorage.getItem('escalade.w'))localStorage.setItem('escalade.w',JSON.stringify([[['Blanc','6a'],['Jaune','5b']],[['Noir','6a'],['Rouge','6a']],[['Jaune','6c+'],['Orange','5c+'],['Vert','5c']]]));"

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
        cp = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cp.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await ce.add_init_script(SEED + "}catch(e){}")
        p = await cp.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append("P " + str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        e = await ce.new_page(); e.on("pageerror", lambda x: errs.append("E " + str(x)[:200])); await e.goto(B + "ccf/"); await e.wait_for_timeout(3500)
        cls = await p.evaluate("(lists().find(o=>o.nom==='TTEST')||{}).id")
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true});eqAuto();sesPut('esc','%s',function(S){S.eq[0].niv='6a';S.tirQui='eq';S.eq.forEach(t=>t.voies=1)});sesSet('open',true);go('suivi')" % (cls, cls))
        t0 = time.time()
        # la tablette élève : classe choisie, elle attend l'ouverture du CCF
        await e.evaluate("document.querySelectorAll('.epsg').forEach(function(x){x.remove()});E.cls='%s';saveE();render()" % cls)
        vu = False
        for i in range(40):
            await e.wait_for_timeout(1000)
            if await e.evaluate("openActs('%s').length>0&&(ses('esc','%s').eq||[]).length>0" % (cls, cls)): vu = True; break
        d1 = time.time() - t0
        ok("tablette élève : le CCF ouvert et les équipes arrivent sans rien toucher (%.0f s)" % d1, vu and d1 < 30, d1)
        tid = await e.evaluate("ses('esc','%s').eq[0].id" % cls)
        await e.evaluate("document.querySelectorAll('.epsg').forEach(function(x){x.remove()});E.act='esc';E.team='%s';E.tab='pra';saveE();render();setSub('projet')" % tid); await e.wait_for_timeout(400)
        await e.click("#m .tir"); await e.wait_for_timeout(300)
        ks = await e.evaluate("escF().pass.map(function(x){return x.el})")
        await e.evaluate("escP(0,function(q){q.voie='A';q.zone=2;q.dg=4;q.asr='%s';q.cas='%s'})" % (ks[1], ks[2])); await e.evaluate("setSub('grimpe')"); await e.wait_for_timeout(300)
        if SHOTS: await e.screenshot(path=os.path.join(SHOTS, "eleve_passage.png"), full_page=True)
        await e.evaluate("escDone(0)"); t1 = time.time(); vu = False
        for i in range(40):
            await p.wait_for_timeout(1000)
            if await p.evaluate("(function(){var r=document.querySelector('.svt tr.sv-fait');return !!r&&/fait/.test(r.innerText)})()"): vu = True; break
        d2 = time.time() - t1
        ok("Suivi de l'enseignant : le passage enregistré par l'équipe s'affiche tout seul (%.0f s)" % d2, vu and d2 < 30, d2)
        tx = await p.evaluate("(function(){var r=document.querySelector('.svt tr.sv-eq');return r?r.innerText:''})()")
        ok("Suivi : score de l'équipe et voies tirées au sort visibles", "1 / 4 passages" in tx and "Corde" in await p.evaluate("document.querySelector('.svt').innerText"), tx)
        if SHOTS: await p.screenshot(path=os.path.join(SHOTS, "suivi_direct.png"), full_page=True)
        await b.close()
    ok("aucune erreur de page", not errs, errs[:4])
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate(); gs.terminate()
sys.exit(rc)
