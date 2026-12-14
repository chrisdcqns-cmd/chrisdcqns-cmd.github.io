# 🧗 CCF escalade : voie B après la voie A (14/12/2026) : un passage par voie, appui pour passer de A à B, B enchaînée après A,
#   réglage par cordée (1 voie · tous les A puis tous les B · A puis B enchaînés). python3 t_ccf_voieb.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8866", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8866/eps-autonomie-numerique/"
L = {"items": {"lst|T": {"id": "lst|T", "nom": "TTEST", "el": ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON"], "ts": 1}}, "pend": {}, "app": {}}
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1100, "height": 900}); await c.add_init_script("try{localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));if(!sessionStorage.getItem('eleve'))localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        await p.evaluate("sesPut('esc','lst|T',S=>{S.voie='pro';S.open=true;S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('lst|T')).map(x=>x.k),g:''}]})")
        ks = await p.evaluate("people(clsById('lst|T')).map(x=>x.k)")
        # côté élève
        await p.evaluate("sessionStorage.setItem('eleve','1');localStorage.setItem('eps.teach.until','0')"); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        async def vue(vm=None):
            await p.evaluate("E.cls='lst|T';E.act='esc';E.team='q1';E.tab='pra';SUB.esc='grimpe';saveE();render()"); await p.wait_for_timeout(500)
        await vue()
        pas = await p.evaluate("(()=>{const F=escF();return F.pass.map(x=>x.voie+':'+x.el.split(' ')[0])})()")
        print("   ordre par défaut :", pas)
        ok("par défaut : 3 passages A puis 3 passages B (tous les A, puis tous les B)", pas and [x[0] for x in pas] == list("AAABBB"), pas)
        t = await p.evaluate("document.getElementById('m').innerText")
        ok("l'écran propose « Voie A » et « Voie B » d'un appui", "Voie A" in t and "Voie B" in t, t[:300])
        # appui sur B
        await p.evaluate("[].find.call(document.querySelectorAll('.sgm button'),b=>/^Voie B/.test(b.innerText)).click()"); await p.wait_for_timeout(400)
        h3 = await p.evaluate("(document.querySelector('h3.h3')||{innerText:''}).innerText")
        ok("un appui sur « Voie B » ouvre le passage B du même grimpeur", "voie B" in h3, h3)
        # valider A du 1er puis voir la suite
        await p.evaluate("(()=>{const F=escF();F.pass[0].dg=3;F.pass[0].asr=F.pass[1].el;F.pass[0].cas=F.pass[2].el;escSave(F);escDone(0)})()"); await p.wait_for_timeout(400)
        nx = await p.evaluate("(()=>{const F=escF();const i=ESCGI['lst|T|q1']!=null?escPI(F,ESCGI['lst|T|q1']):F.pass.findIndex(p=>!p.done);return F.pass[i].voie+':'+F.pass[i].el.split(' ')[0]})()")
        ok("mode « tous les A puis tous les B » : après la A, on passe au grimpeur suivant", nx.startswith("A:") and nx != "A:Alice", nx)
        # réglage de la cordée : enchaîné
        await p.evaluate("sesPut('esc','lst|T',S=>{S.eq[0].voies=3})"); await vue()
        pas3 = await p.evaluate("(()=>{const F=escF();return F.pass.map(x=>x.voie+':'+x.el.split(' ')[0]+(x.done?'*':''))})()")
        print("   ordre enchaîné :", pas3)
        ok("cordée réglée « A puis B enchaînés » : passages faits en tête, puis chaque grimpeur A puis B", pas3 == ["A:alice*", "B:alice", "A:bernard", "B:bernard", "A:caron", "B:caron"], pas3)
        await p.evaluate("(()=>{const F=escF();const i=F.pass.findIndex(p=>p.voie==='A'&&!p.done);F.pass[i].dg=2;F.pass[i].asr=F.pass[(i+1)%3].el;F.pass[i].cas=F.pass[(i+2)%3].el;escSave(F);escDone(i)})()"); await p.wait_for_timeout(400)
        nx2 = await p.evaluate("(()=>{const F=escF(),i=ESCGI['lst|T|q1']==null?null:escPI(F,ESCGI['lst|T|q1']);return i==null?null:F.pass[i].voie+':'+F.pass[i].el.split(' ')[0]})()")
        ok("mode enchaîné : la A validée, la voie B du même grimpeur s'ouvre directement", nx2 and nx2.startswith("B:"), nx2)
        # une seule voie
        await p.evaluate("sesPut('esc','lst|T',S=>{S.eq[0].voies=1})"); await vue()
        n1 = await p.evaluate("(()=>{const F=escF();return F.pass.filter(p=>p.voie==='B'&&!p.done).length})()")
        t1 = await p.evaluate("document.getElementById('m').innerText")
        ok("cordée à 1 voie : plus de passage B à faire, plus de bouton « Voie B »", n1 == 0 and not any(x in t1 for x in ["Voie B ✓"]) , (n1, t1[:200]))
        # protocole : 1 voie pour tous, cordée sans réglage propre
        await p.evaluate("sesPut('esc','lst|T',S=>{delete S.eq[0].voies})"); await vue()
        sc = await p.evaluate("(()=>{const F=escF();F.pass.forEach(p=>{p.dg=4;p.zone=2});return F.pass.reduce((s,p)=>s+escPts(PX.J,p).tot,0)})()")
        ok("score : le total compte les passages A et B (6 passages × 20)", sc == 120, sc)
        # Suivi de l'enseignant : une ligne par grimpeur, ses deux voies
        sv = await p.evaluate("(()=>{const S=ses('esc','lst|T'),X=svTeam('esc',{P:proto('esc','pro'),c:clsById('lst|T'),S},S.eq[0]),F=escF();F.pass.forEach(q=>{q.done=false;q.dg=null;q.asr='';q.cas=''});F.pass[0].done=true;F.pass[0].dg=4;F.pass[0].zone=2;F.pass[0].t=Date.now();escSave(F);const g=get('tm:esc:lst|T:q1');return [X.info,JSON.stringify(X.row(F.pass[0].el))]})()")
        ok("Suivi : la voie A faite, la voie B annoncée « à venir »", "voie B à venir" in sv[1] and '"e":"cours"' in sv[1], sv)
        ok("aucune erreur de page", not errs, errs[:3])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
