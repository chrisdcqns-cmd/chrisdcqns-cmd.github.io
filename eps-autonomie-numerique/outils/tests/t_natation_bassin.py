"""👆 Natation : le bassin au doigt (02/01/2027). python3 t_natation_bassin.py <racine du dépôt> [captures/]"""
import sys, json, time, subprocess
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = sys.argv[2] if len(sys.argv) > 2 else ""; OK = []
def ok(n, v, i=None): OK.append(bool(v)); print(("✓ " if v else "✗ ") + n + ("" if v else "  → " + str(i)[:500]))
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8881", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8881/eps-autonomie-numerique/"; N = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
SEED = "try{if(!localStorage.__s){localStorage.__s=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:" + json.dumps(N) + ",ts:1}},pend:{},app:{}}));}}catch(e){}"; PROF = "try{localStorage.setItem('eps.teach.until',String(Date.now()+36e5*9))}catch(e){}"
with sync_playwright() as pw:
    b = pw.chromium.launch(); er = []; c = b.new_context(viewport={"width": 1024, "height": 768}, service_workers="block"); c.add_init_script(SEED); p = c.new_page(); p.on("pageerror", lambda e: er.append(str(e)[:200]))
    p.goto(B + "natation/?vue=eleve&reel=1"); p.wait_for_timeout(3000); p.get_by_text("2GT1 TEST").first.click(); p.wait_for_timeout(600)
    def neuf(d=25, who=0): p.evaluate("([w,d])=>{S.par='Hugo LEROY';S.oid=oNew('2GT1 TEST',w,0);const o=cur();o.d=d;oPut(o,1);aller('run')}", [N[who], d]); p.wait_for_timeout(150)
    def tap(m): x = p.evaluate("([m])=>{const s=document.querySelector('.nb svg');s.scrollIntoView({block:'center'});const [x,y]=nbX(m,cur().d),q=s.createSVGPoint();q.x=x;q.y=y;const r=q.matrixTransform(s.getScreenCTM());return [r.x,r.y]}", [m]); p.mouse.click(*x); p.wait_for_timeout(120)
    PB = "(cur().pb||[]).map(x=>[x.m,x.t])"
    neuf(); ok("avant le départ : pas de bassin à toucher", p.locator(".nb").count() == 0); p.click("[data-act=depart]"); p.wait_for_timeout(150); ok("pendant la longueur : le bassin, 4 plots pour 25 m, sous le chrono", p.locator(".nb svg text").count() == 4 and [x.strip() for x in p.locator(".nb svg text").all_text_contents()] == ["5", "10", "15", "20"])
    y0 = p.locator("[data-act=cycle]").bounding_box()["y"]; p.click("[data-act=cycle]"); tap(15); ok("toucher : 4 réponses, rien n'est encore noté", p.locator("[data-act=nbRep]").count() == 4 and p.evaluate(PB) == []); y1 = p.locator("[data-act=cycle]").bounding_box()["y"]; ok("le bouton « Cycle de bras » ne bouge pas pendant la question", abs(y0 - y1) < 1, [y0, y1])
    if SH: p.screenshot(path=SH + "nat-q.png")
    p.click("[data-act=cycle]"); ok("on peut compter les bras pendant la question", p.evaluate("cur().cy") == 2 and p.locator("[data-act=nbRep]").count() == 4); p.click("[data-act=nbRep] >> nth=0"); p.wait_for_timeout(100); r = p.evaluate(PB); ok("l'endroit et la raison sont notés", len(r) == 1 and abs(r[0][0] - 15) <= .5 and r[0][1] == "S'arrête pour souffler", r)
    tap(7); p.click("[data-act=nbNon]"); ok("annuler l'appui : rien de noté", len(p.evaluate(PB)) == 1); tap(20); p.click("[data-act=nbRep] >> nth=2"); p.click("[data-act=annuler]"); p.wait_for_timeout(100); ok("« Annuler » retire le dernier endroit, garde les bras", len(p.evaluate(PB)) == 1 and p.evaluate("cur().cy") == 2)
    p.click("[data-act=nbCot]"); tap(5); p.click("[data-act=nbRep] >> nth=1"); p.wait_for_timeout(80); r = p.evaluate(PB); ok("« Côté » : le même endroit vu de l'autre bord", abs(r[1][0] - 5) <= .5, r); p.click("[data-act=nbCot]")
    p.evaluate("(()=>{const o=cur();o.t0=Date.now()-25000;o.cy=16;oPut(o,1)})()"); a = None; p.click("[data-act=arrivee]"); p.wait_for_timeout(150); ok("à l'arrivée : où ça coince, dans l'ordre de la longueur", p.locator(".nb-l li").count() == 2 and "5 m" in p.locator(".nb-l li").first.inner_text())
    ok("indices inchangés", p.evaluate("(()=>{const o=cur(),q=Object.assign({},o);delete q.pb;return JSON.stringify(indices(o))===JSON.stringify(indices(q))})()"))
    if SH: p.screenshot(path=SH + "nat-fin.png", full_page=True)
    p.click("[data-act=valider]"); p.wait_for_timeout(150)
    neuf(50, 1); p.click("[data-act=depart]"); tap(30); p.click("[data-act=nbRep] >> nth=0"); p.wait_for_timeout(80); r = p.evaluate(PB); ok("50 m : deux lignes, aller puis retour", abs(r[0][0] - 30) <= .5 and p.evaluate("nbX(30,50)[0]") == 200, r)
    p.evaluate("scrollTo(0,0)"); z = p.evaluate("[document.querySelector('[data-act=arrivee]').getBoundingClientRect().bottom,innerHeight]"); ok("50 m, tablette : bassin, bras, respiration et arrivée sans défiler", z[0] <= z[1], z)
    if SH: p.screenshot(path=SH + "nat-50.png")
    for w, hh in [(390, 800), (768, 1024), (844, 390)]:
        p.set_viewport_size({"width": w, "height": hh}); p.evaluate("rendre()"); p.wait_for_timeout(120); tap(12); k = p.evaluate("[document.documentElement.scrollWidth<=innerWidth+1,Math.min(...[...document.querySelectorAll('.nb button')].map(b=>b.getBoundingClientRect().height))]"); ok(f"{w}×{hh} : rien ne déborde, boutons assez grands", k[0] and k[1] >= 48, k)
        if SH: p.screenshot(path=SH + f"nat-{w}.png")
        p.click("[data-act=nbNon]")
    p.evaluate("EPSP.set('na_plots',10);rendre()"); n = p.locator(".nb svg text").count(); p.evaluate("EPSP.set('na_pool',0);rendre()"); ok("réglages : plots tous les 10 m ; bassin retiré", n == 2 + 1 and p.locator(".nb").count() == 0, n); p.evaluate("EPSP.set('na_pool',1);EPSP.set('na_plots',5);(()=>{const o=cur();o.fin=Date.now();o.t=60000;o.st=1;oPut(o,1)})()")
    q = c.new_page(); q.add_init_script(PROF); q.on("pageerror", lambda e: er.append("prof " + str(e)[:200])); q.goto(B + "natation/"); q.wait_for_timeout(3500); q.evaluate("EPST.cur.go('suivi')"); q.wait_for_timeout(600); t = q.inner_text("#vue"); ok("Suivi : où ça coince dans la classe, qui et pourquoi", "Où ça coince dans la classe" in t and "2 fois" in t and "Lina" in t, t[:400]); ok("situation conseillée (enseignant) : d'après l'arrêt pour souffler", q.evaluate("conseilSit(obsDe('2GT1 TEST',auj()).find(o=>o.who==='Noah PETIT')).th") == "Respirer")
    if SH: q.screenshot(path=SH + "nat-suivi.png", full_page=True)
    ok("aucune erreur", not er, er); b.close()
print("%d/%d" % (sum(OK), len(OK))); srv.terminate(); sys.exit(0 if all(OK) else 1)
