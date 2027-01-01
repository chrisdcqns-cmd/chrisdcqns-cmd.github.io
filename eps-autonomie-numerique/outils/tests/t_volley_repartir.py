# 🏐 Suivi en direct : « Répartir les équipes » (couper une équipe, demi-terrains, observation) et situation conseillée repliée (02/01/2027)
#   python3 outils/tests/t_volley_repartir.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); res = []; errs = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8866", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:8866/eps-autonomie-numerique/volley/"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:500], flush=True)
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX", "Inès GARNIER", "Tom FAURE", "Sarah LAMBERT", "Yanis BONNET", "Léa FONTAINE", "Nolan CHEVALIER", "Manon ROBIN", "Enzo MASSON"]
SEED = "window.EPS_TR=1;window.EPS_VSV=true;try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'1GT',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"
CLS = """(()=>{epsSelectClass('1GT');const c=C(),T=today();c.equipes=[0,1,2,3].map(i=>({id:'t'+(i+1),nom:'Équipe '+(i+1),el:c.eleves.filter((e,k)=>k%4===i).map(e=>e.id),jours:{},matchs:[],valid:{},rem:[]}));c.equipes.forEach((t,i)=>{const J={coach:t.el[0],pres:{},chas:'',mat:{},terrain:i<2?1:2,ok:1};t.el.forEach(x=>J.pres[x]=1);t.jours[T]=J});planEditD(c,T,p=>{p.ter={1:['t1','t2'],2:['t3','t4']}});save()})()"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780)):
        o = f"{vw} × {vh}"; c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh)); c.add_init_script(SEED); g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{vw} {str(e)[:200]}")); g.goto(U); g.wait_for_timeout(4500)
        g.evaluate(CLS); g.evaluate("EPSTV.go('suivi')"); g.wait_for_timeout(1300); g.evaluate("window.VSV='t';renderEquipes()"); g.wait_for_timeout(500)
        P = lambda: g.evaluate("(p=>({ter:p.ter||{},ar:p.ar||{},demi:p.demi||{}}))(planOf(C())||{})")
        bt = g.locator(".vbt:has-text('Répartir les équipes')"); ok(o + " : le bouton est sous les terrains", bt.count() == 1 and bt.bounding_box()["height"] >= 48)
        bt.click(); g.wait_for_timeout(400); ok(o + " : le tableau prend la place du plan", g.locator(".vrep .vter").count() == 3 and g.locator(".vsv-pl").count() == 0 and g.locator(".vsv-tool button:has-text('Terminé')").count() == 1)
        ok(o + " : demi-terrains et observation dits en clair", g.inner_text(".vrep .vter:last-child").count("Demi-terrain libre") == 2 and "Observe" in g.inner_text(".vrep .vter:last-child"), g.inner_text(".vrep .vter:last-child"))
        g.locator(".vrep .dmw .vseg button:has-text('Équipe 3')").first.click(); g.wait_for_timeout(300); g.locator(".vrep .dmw .vseg button:has-text('Équipe 4')").first.click(); g.wait_for_timeout(300)
        ch = g.locator(".vrep .vtray .vchip.half"); ok(o + " : deux équipes coupées, quatre morceaux à placer", ch.count() == 4, ch.all_inner_texts())
        # au doigt : toucher le morceau, puis la place
        def pose(u, z):
            a = g.locator(f".vrep .vtray [data-vdrag='{u}']"); a.scroll_into_view_if_needed(); a.click(); g.wait_for_timeout(120); d = g.locator(f".vrep [data-vdrop='{z}']"); d.scroll_into_view_if_needed(); q = d.bounding_box(); g.mouse.click(q["x"] + q["width"] / 2, q["y"] + q["height"] / 2); g.wait_for_timeout(200)
        pose("t3:a", "m:3:0"); pose("t4:a", "m:3:1"); pose("t3:b", "m:1:a"); p = P(); ok(o + " : morceau contre morceau au terrain 3, un morceau observe le terrain 1", p["ter"].get("3") == ["t3:a", "t4:a"] and p["ar"].get("1") == "t3:b" and p["ter"].get("1") == ["t1", "t2"], p)
        pose("t4:b", "m:2:0"); p = P(); ok(o + " : un morceau seul sur un demi-terrain", (p["ter"].get("2") or [])[0] == "t4:b", p)
        r = g.evaluate("""()=>{const V=document.querySelector('.vrep').getBoundingClientRect(),B=[...document.querySelectorAll('.vrep .vchip,.vrep .vms')].map(x=>{const r=x.getBoundingClientRect(),q=x.closest('.vter,.vtray').getBoundingClientRect();return [x.innerText.slice(0,16),Math.round(r.height),r.right<=q.right+1&&r.left>=q.left-1,x.scrollWidth<=x.clientWidth+2]});return {deb:document.documentElement.scrollWidth>innerWidth+1,B:B.filter(x=>!x[2]||!x[3]||x[1]<44)}}"""); ok(o + " : rien ne dépasse, étiquettes de 44 px", not r["deb"] and not r["B"], r)
        if SH: g.screenshot(path=f"{SH}rep-{vw}.png", full_page=True)
        g.locator(".vsv-tool button:has-text('Terminé')").click(); g.wait_for_timeout(400); t = g.inner_text(".vsv-pl"); ok(o + " : le plan montre les morceaux et qui observe", all(x in t for x in ("Équipe 3 A", "Équipe 4 A", "Équipe 4 B", "Équipe 3 B observe")) and t.count("Équipe 4 B") == 1, t)
        if SH: g.screenshot(path=f"{SH}rep-plan-{vw}.png", full_page=True)
        if vw == 1280:
            h = g.evaluate("(()=>{const c=C();return c.equipes.slice(2).map(t=>coAff0(c,t,affOf(c,t))).join('|')})()"); ok("tablettes : chaque morceau sait où aller, qui observe, qui est sur un demi-terrain", "arbitre le terrain 1" in h and "contre <b>Équipe 4 A</b>" in h and "un demi-terrain" in h, h)
            # score : celui du morceau, pas l'ancien match de l'équipe entière ; une tablette du terrain aussi ; dans l'ordre affiché
            g.evaluate("(()=>{const c=C(),t=c.equipes[3],m=(id,h,w,l)=>({id,h,date:today(),st:1,adv:'Équipe 3 A',pts:[...Array(w).fill({w:1,k:'a3'}),...Array(l).fill({w:0,k:'fa'})]});t.matchs.push(m('x','',9,9),m('y','a',5,2));renderEquipes()})()"); g.wait_for_timeout(300); t = " ".join(g.inner_text(".vsv-pl").split()); ok("plan : le score du morceau, du côté où il est affiché", "2 – 5" in t and "9 – 9" not in t, t)
            g.evaluate("repSet(1)"); g.wait_for_timeout(300); t = g.inner_text(".vrep .vter:last-child .vlive"); ok("tableau : le même score", "2 – 5" in t, t)
            g.evaluate("dmJoin('t3')"); g.wait_for_timeout(200); ok("réunir : l'équipe redevient entière", "t3" not in P()["demi"]); g.evaluate("vUndo()"); g.wait_for_timeout(300); ok("annuler remet le découpage", "t3" in P()["demi"] and P()["ar"].get("1") == "t3:b", P())
            g.evaluate("window.VSV='b';renderEquipes()"); g.evaluate("window.VSV='t';renderEquipes()"); g.wait_for_timeout(200); ok("changer de vue referme la répartition", g.locator(".vrep").count() == 0 and g.locator(".vsv-pl").count() == 1)
            g.evaluate("EPSP.set('suivi_rep',0);renderEquipes()"); ok("réglage : bouton masqué", g.locator(".vbt:has-text('Répartir')").count() == 0); g.evaluate("EPSP.set('suivi_rep',1);renderEquipes()")
        c.close()
    ok("aucune erreur de page", not errs, errs); b.close()
print(f"{sum(res)}/{len(res)}"); srv.terminate(); sys.exit(0 if all(res) else 1)
