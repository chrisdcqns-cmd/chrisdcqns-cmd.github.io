# ✅ « On a fini » (29/12/2026) : proposé seulement quand les élèves ont rempli tout ce qui est à remplir. Règle commune (fiche de la leçon lancée) dans les 14 applis (OrienRun renvoie les élèves vers CO-Évaluation, sans ce bouton), règle propre du Cross-training, saisies en cours (matchs, épreuves).
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SEUL = sys.argv[2:]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8876", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8876/eps-autonomie-numerique/"; CL = "2GT1"; NO = ["Lina MARTIN", "Noah PETIT"]
APPS = ["escalade", "relais", "volley", "badminton", "danse", "acrosport", "crosstraining", "basket", "biathlon", "natation", "tennistable", "handball", "ultimate", "step"]
LST = "localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NO + ["Emma DURAND"]) + ",u:1}},pend:{},since:0}));"
VU = "(()=>{const b=document.getElementById('eps-finib');return !!b&&getComputedStyle(b).display!=='none'&&b.style.display!=='none'})()"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
def seed(a): return "try{if(!localStorage.getItem('zz')){localStorage.setItem('zz','1');" + LST + "const n=Date.now();localStorage.setItem('eps.lecons.%s.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Leçon',num:'1',statut:'ok',u:1,sits:[{t:'Un',cons:'a'},{t:'Deux',cons:'b'}]}},pend:{}}));localStorage.setItem('eps.live.%s.v1',JSON.stringify({items:{V1:{id:'V1',cls:'%s',on:1,st:n,lec:'L1',part:'',u:n}},pend:{}}));}}catch(e){}" % (a, a, CL)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for a in SEUL or APPS:
            c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 800}); await c.add_init_script(seed(a)); p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(a + " " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await p.goto(B + a + "/"); await p.wait_for_function("!!(window.EPSLC&&EPSLC.reste)", timeout=20000); await p.wait_for_timeout(1500)
            await p.evaluate("([c,w])=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());window.epsTabInfo=()=>({cls:c,who:w,eq:'Groupe 1'});window.__h=window.epsFiniPret;window.epsFiniPret=window.__h?()=>null:undefined;const s=document.createElement('div');s.setAttribute('data-eps-callhost','');s.style='position:fixed;top:0;left:0;right:0;height:44px;z-index:99999;display:flex;background:#111';document.body.appendChild(s)}", [CL, NO]); await p.wait_for_timeout(2600)
            r0 = await p.evaluate("([c,w])=>EPSLC.reste(c,w)", [CL, NO]); v0 = await p.evaluate(VU); app = await p.evaluate("!!document.getElementById('eps-callb')")
            await p.evaluate("([c,w])=>{EPSLC.sitRes(c,w[0],'L1:s0',2);EPSLC.sitRes(c,w[1],'L1:s0',1);EPSLC.sitRes(c,w[0],'L1:s1',0)}", [CL, NO]); await p.wait_for_timeout(2900); r1 = await p.evaluate("([c,w])=>EPSLC.reste(c,w)", [CL, NO]); v1 = await p.evaluate(VU)
            await p.evaluate("([c,w])=>EPSLC.sitRes(c,w[1],'L1:s1',2)", [CL, NO]); await p.wait_for_timeout(2900); r2 = await p.evaluate("([c,w])=>EPSLC.reste(c,w)", [CL, NO]); v2 = await p.evaluate(VU)
            ok(a + " : caché tant qu'il manque un résultat, visible quand tout est rempli", app and [r0, v0, r1, v1, r2, v2] == [4, False, 1, False, 0, True], [app, r0, v0, r1, v1, r2, v2])
            if a in ("basket", "biathlon", "volley"):
                await p.evaluate("window.epsFiniPret=()=>1"); await p.wait_for_timeout(2900); x1 = await p.evaluate(VU); await p.evaluate("window.epsFiniPret=()=>null;EPSLC.reste=()=>null"); await p.wait_for_timeout(2900); ok(a + " : match ou épreuve en cours = caché ; terminé = visible", x1 is False and await p.evaluate(VU), x1)
            if a == "escalade":
                await p.click("#eps-finib"); await p.wait_for_timeout(500); ok("un appui prévient l'enseignant", await p.evaluate("Object.values(JSON.parse(localStorage['eps.sig.v1']).items).some(x=>x.fini&&x.st===0)")); await p.evaluate("EPSLC.sitRes('%s','%s','L1:s1',null)" % (CL, NO[1])); await p.wait_for_timeout(2900); ok("message envoyé : reste visible pour l'annuler", await p.evaluate(VU))
            h = await p.evaluate("typeof window.__h==='function'?(()=>{try{const r=window.__h();return r===null||typeof r==='number'?'ok':String(r)}catch(e){return 'erreur '+e.message}})():''")
            if h not in ("", "ok"): ok(a + " : epsFiniPret répond sans erreur", False, h)
            await c.close()
        if not SEUL or "crosstraining" in SEUL:
            c = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1100}); await c.add_init_script("try{" + LST + "}catch(e){}"); p = await c.new_page(); await p.goto(B + "crosstraining/"); await p.wait_for_timeout(3000)
            R = "epsFiniPret()"; W = "m=>Object.assign(nouvelleLecon(),{titre:m,theme:'R',format:'circuit',params:{tours:1,recupEx:0,recupTour:0},items:[{exId:'squat',niv:2,qte:3}]})"
            await p.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['Lina MARTIN']};const m=%s;const a=m('A');a.suite=[{r:30,l:m('B')}];stPut('j|2GT1|'+auj(),{c:'2GT1',date:auj(),mode:'impose',wod:a});aller('lecon')" % W); L = [await p.evaluate(R)]
            F = "lancerTimer();suivante();compter('rep');finTimer()"; S = "document.querySelector('[data-act=tmSave]').click()"
            await p.evaluate(F); L.append(await p.evaluate(R)); await p.evaluate(S); L.append(await p.evaluate(R)); await p.evaluate("clearInterval(TM&&TM.iv);TM=null;tmGarder(null)"); L.append(await p.evaluate(R)); await p.evaluate(F); L.append(await p.evaluate(R)); await p.evaluate(S); L.append(await p.evaluate(R))
            ok("cross-training : 2 WOD à faire → résultat à enregistrer → WOD suivant → tout est rempli", L == [2, 1, 1, 1, 1, 0], L); await c.close()
        await b.close()
    ok("aucune erreur de page", not errs, errs[:4])
try: asyncio.run(main())
finally: srv.terminate(); print(f"{sum(res)}/{len(res)}")
sys.exit(0 if res and all(res) else 1)
