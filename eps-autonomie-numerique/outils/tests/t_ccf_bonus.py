# 🧗 CCF escalade : « Permets-moi d'enlever les prises bonus » (14/12/2026) : réglage « Prises bonus » (2 · 1 · aucune) du protocole.
# python3 t_ccf_bonus.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8865", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8865/eps-autonomie-numerique/"
L = {"items": {"lst|TMELEC": {"id": "lst|TMELEC", "nom": "TMELEC", "el": ["Chloé CARON", "David DUPONT"], "ts": 1}}, "pend": {}, "app": {}}
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1100, "height": 800}); await c.add_init_script("try{localStorage.setItem('eps.lists.v1',JSON.stringify(" + json.dumps(L) + "));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:200])); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        n = await p.evaluate("[2,1,0].map(n=>[1,2,3].map(z=>escNbBonus({bonusN:n},z)).join(''))")
        ok("règle : 2 prises (1 si Z1) · 1 prise · aucune (0 ne redevient plus 2)", n == ["122", "111", "000"], n)
        pts = await p.evaluate("(()=>{const P=proto('esc','pro'),J=Object.assign({},P.jeu,{bonusN:0}),J2=Object.assign({},P.jeu,{bonusN:2}),ps={zone:2,dg:4,bonus:[{z:2,ok:true},{z:3,ok:false}]};return [escPts(J,ps).bonus,escPts(J2,ps).bonus,escPrevu(J,ps)===escZPts(J,2)]})()")
        ok("points : aucun bonus compté (ni gagné ni retiré) ; avec 2 prises le calcul d'avant", pts == [0, 20 - 30, True], pts)
        ok("réglage « Prises bonus » en choix dans l'éditeur de la forme de pratique", await p.evaluate("(JEU_LAB.esc.find(x=>x[0]==='bonusN')||[])[2]&&JEU_LAB.esc.find(x=>x[0]==='bonusN')[2].length===3"))
        # écran de passage et feuilles imprimées, prises bonus réglées sur « aucune »
        await p.evaluate("put('pr:esc-pro',Object.assign(clone(PROTOS['esc-pro']),{jeu:Object.assign({},PROTOS['esc-pro'].jeu,{bonusN:0})}));T.act='esc';T.cls='lst|TMELEC';sesPut('esc','lst|TMELEC',S=>{S.voie='pro';S.eq=[{id:'q1',nom:'Cordée 1',el:people(clsById('lst|TMELEC')).map(x=>x.k),g:''}]});T.view='eval';saveT();render()")
        await p.wait_for_timeout(500)
        pr = await p.evaluate("(()=>{const P=proto('esc','pro'),S=ses('esc','lst|TMELEC'),c=clsById('lst|TMELEC');const o={};try{o.proj=pdDoc?1:0}catch(e){}return P.jeu.bonusN})()")
        ok("protocole réglé sur 0 : lu comme 0", pr == 0, pr)
        h = await p.evaluate("(()=>{const P=proto('esc','pro'),S=ses('esc','lst|TMELEC'),c=clsById('lst|TMELEC');let t='';for(const f of ['pdEscProjet','pdEscPass','pdEscMur','pdEsc'])if(typeof window[f]==='function'){try{t+=window[f](c,S,P)}catch(e){try{t+=window[f](P,S,c)}catch(e2){}}}return t})()")
        print("   (feuilles essayées :", len(h), "caractères)")
        ok("feuilles imprimées : plus de « Prise bonus » ni de colonne Bonus", "Prise bonus" not in h and "Bonus 1" not in h, h[:200])
        der = await p.evaluate("derDef(proto('esc','pro')).map(x=>x.t).join(' | ')")
        ok("déroulé : « 2 prises bonus » retiré", "bonus" not in der, der)
        await p.evaluate("put('pr:esc-pro',Object.assign(clone(PROTOS['esc-pro']),{jeu:Object.assign({},PROTOS['esc-pro'].jeu,{bonusN:2})}));render()")
        der2 = await p.evaluate("derDef(proto('esc','pro')).map(x=>x.t).join(' | ')")
        ok("avec 2 prises : « 2 prises bonus » dans le déroulé comme avant", "2 prises bonus" in der2, der2)
        ok("aucune erreur de page", not errs, errs[:3])
        await b.close()
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
