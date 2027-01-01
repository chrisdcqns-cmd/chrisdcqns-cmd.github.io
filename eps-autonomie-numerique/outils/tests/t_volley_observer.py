# 👀 Qui observe un terrain : un groupe pour tout le terrain, un par demi-terrain (chacun une équipe), ou les deux (02/01/2027)
#   python3 outils/tests/t_volley_observer.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); res = []; errs = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8867", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:8867/eps-autonomie-numerique/volley/"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:600], flush=True)
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX", "Inès GARNIER", "Tom FAURE", "Sarah LAMBERT", "Yanis BONNET", "Léa FONTAINE", "Nolan CHEVALIER", "Manon ROBIN", "Enzo MASSON", "Rose GIRARD", "Paul MERCIER", "Nina COLIN", "Axel RENARD"]
SEED = "window.EPS_TR=1;window.EPS_VSV=true;try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'1GT',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"
CLS = """(()=>{epsSelectClass('1GT');const c=C(),T=today();c.equipes=[0,1,2,3,4].map(i=>({id:'t'+(i+1),nom:'Équipe '+(i+1),el:c.eleves.filter((e,k)=>k%5===i).map(e=>e.id),jours:{},matchs:[],valid:{},rem:[]}));c.equipes.forEach((t,i)=>{const J={coach:t.el[0],pres:{},chas:'',mat:{},terrain:1,ok:1};t.el.forEach(x=>J.pres[x]=1);t.jours[T]=J});planEditD(c,T,p=>{p.ter={1:['t1','t2']}});save()})()"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"]); c = b.new_context(service_workers="block", viewport=dict(width=1280, height=900)); c.add_init_script(SEED)
    g = c.new_page(); g.on("pageerror", lambda e: errs.append("ens " + str(e)[:200])); g.goto(U); g.wait_for_timeout(4500); g.evaluate(CLS); g.evaluate("EPSTV.go('suivi')"); g.wait_for_timeout(1300); g.evaluate("window.VSV='t';repSet(1)"); g.wait_for_timeout(500)
    P = lambda: g.evaluate("(p=>({ter:p.ter||{},ar:p.ar||{},ob:p.ob||{},demi:p.demi||{}}))(planOf(C())||{})"); T1 = ".vrep .vter[data-ter='1']"
    def pose(u, z):
        a = g.locator(f".vrep .vtray [data-vdrag='{u}']"); a.scroll_into_view_if_needed(); a.click(); g.wait_for_timeout(120); d = g.locator(f".vrep [data-vdrop='{z}']"); d.scroll_into_view_if_needed(); q = d.bounding_box(); g.mouse.click(q["x"] + q["width"] / 2, q["y"] + q["height"] / 2); g.wait_for_timeout(250)
    ok("trois choix sur chaque terrain", g.locator(T1 + " .vob .vseg button").all_inner_texts() == ["Terrain", "Demi-terrains", "Les deux"] and g.locator(T1 + " .vob .vms").count() == 1)
    g.locator(T1 + " .vob button:has-text('Demi-terrains')").click(); g.wait_for_timeout(250); t = g.inner_text(T1 + " .vob"); ok("par demi-terrain : une place par équipe observée", g.locator(T1 + " .vob .vms").count() == 2 and "Côté Équipe 1" in t and "Côté Équipe 2" in t, t)
    g.evaluate("dmSplit('t3',2)"); g.wait_for_timeout(250); pose("t3:a", "m:1:da"); pose("t4", "m:1:db"); p = P(); ok("un morceau et une équipe entière observent chacun un demi-terrain", p["ob"].get("1") == {"a": "t3:a", "b": "t4"} and not p["ar"], p)
    g.locator(T1 + " .vob button:has-text('Les deux')").click(); g.wait_for_timeout(250); pose("t5", "m:1:a"); p = P(); ok("les deux : un groupe en plus pour tout le terrain", p["ob"].get("1") == {"a": "t3:a", "b": "t4"} and p["ar"].get("1") == "t5", p)
    r = g.evaluate("""()=>{const B=[...document.querySelectorAll('.vrep .vob .vchip,.vrep .vob button,.vrep .vob .vms')].map(x=>{const r=x.getBoundingClientRect(),q=x.closest('.vter').getBoundingClientRect();return [x.innerText.slice(0,16),Math.round(r.height),r.right<=q.right+1&&r.left>=q.left-1,x.scrollWidth<=x.clientWidth+2]});return B.filter(x=>!x[2]||!x[3]||(x[0]!=='✕'&&x[1]<44))}"""); ok("rien ne dépasse, boutons de 44 px", not r, r)
    if SH: g.screenshot(path=SH + "obs-1280.png", full_page=True)
    g.evaluate("repSet(0)"); g.wait_for_timeout(300); t = g.inner_text(".vsv-pl"); ok("plan du direct : qui observe qui", "Équipe 3 A observe Équipe 1" in t and "Équipe 4 observe Équipe 2" in t and "Équipe 5 arbitre" in t and "en attente" not in t, t)
    if SH: g.screenshot(path=SH + "obs-plan.png", full_page=True)
    g.evaluate("save()"); g.wait_for_timeout(300)
    # ---------- tablettes ----------
    e = c.new_page(); e.on("pageerror", lambda x: errs.append("eleve " + str(x)[:200])); e.goto(U + "?vue=eleve"); e.wait_for_timeout(4200)
    EQ = lambda t: (e.evaluate("t=>{CO.on=1;CO.cid=C().id;CO.tid=t;CO.tab='match';CO.ter=0;OMS=null;OMA=null;OBS=null;renderCoach()}", t), e.wait_for_timeout(250))
    EQ("t1"); h = e.evaluate("coAff0(coC(),coT(),affOf(coC(),coT()))"); ok("équipe qui joue : sait qui l'observe", "Observés par <b>Équipe 3 A</b>" in h, h); t = e.inner_text("#coach"); ok("prêter la tablette : le groupe prévu est nommé", "Équipe 3 A vous observe" in t, t[:400])
    EQ("t4"); h = e.evaluate("coAff0(coC(),coT(),affOf(coC(),coT()))"); ok("équipe entière en observation : quelle équipe, quel terrain", "Votre équipe observe Équipe 2, au terrain 1" in h and "arbitre" not in h, h)
    EQ("t3"); h = e.evaluate("coAff0(coC(),coT(),affOf(coC(),coT()))"); ok("morceau en observation : quelle équipe, quel terrain", "observe <b>Équipe 1</b>" in h, h)
    t = e.inner_text("#coach"); ok("tablette du groupe : l'outil est prêt, deux rôles, pas d'arbitre", "Équipe 3 A observe Équipe 1, au terrain 1" in t and "Touche l'écran" in t and "Regarde et annonce" in t and "Arbitre" not in t, t[:600])
    if SH: e.screenshot(path=SH + "obs-tab-avant.png")
    e.locator("button:has-text(\"Commencer l'observation\")").click(); e.wait_for_timeout(350); t = e.inner_text("#coach"); ok("match au toucher, équipe observée signalée", e.locator("#coach .vt .vt-ct").count() == 1 and "équipe observée" in t.lower() and "Équipe 3 A observe Équipe 1" in t, t[:400])
    def touche(u, v, k):
        q = e.evaluate("([u,v])=>vtXY(u,v)", [u, v]); r = e.locator("#coach .vt-ct").bounding_box(); e.mouse.click(r["x"] + r["width"] * q[0] / 100, r["y"] + r["height"] * q[1] / 100); e.wait_for_timeout(120); e.evaluate("k=>vtRep(k)", k); e.wait_for_timeout(120)
    touche(85, 20, "p3"); touche(15, 80, "p2"); touche(12, 85, "p2")
    if SH: e.screenshot(path=SH + "obs-tab.png")
    J = lambda f: e.evaluate("(()=>{const c=coC();omVirt(c);return " + f + "})()")
    m = J("[0,1].map(i=>c.equipes[i].matchs.map(m=>({v:m.virt,n:scOf(m),z:m.pts.map(p=>p.zn||''),o:m.obs})))"); ok("seule l'équipe observée reçoit le match, avec les endroits", len(m[0]) == 1 and m[0][0]["n"] == [1, 2] and m[0][0]["z"][1] == "AD" and m[0][0]["o"]["dm"] == 1 and m[1] == [], m)
    # le deuxième groupe note l'autre équipe ; il se trompe d'un point
    EQ("t4"); e.locator("button:has-text(\"Commencer l'observation\")").click(); e.wait_for_timeout(300); touche(85, 20, "p3"); touche(80, 70, "p2"); touche(15, 80, "p2"); touche(20, 20, "p2"); m = J("[0,1].map(i=>c.equipes[i].matchs.map(m=>scOf(m)))"); ok("chaque groupe remplit son équipe", m == [[[1, 2]], [[2, 2]]], m)
    # groupe de tout le terrain : arbitre et score, un seul match par équipe, score du terrain, détail des demi-terrains
    EQ("t5"); t = e.inner_text("#coach"); ok("groupe de tout le terrain : arbitre et table de marque, comme avant", "Arbitre (Équipe 5)" in t and "Table de marque" in t, t[:400]); e.locator("button:has-text(\"Commencer l'observation\")").click(); e.wait_for_timeout(300); touche(85, 20, "p3"); touche(15, 80, "p2"); touche(12, 85, "p2"); touche(10, 50, "p2")
    m = J("[0,1].map(i=>c.equipes[i].matchs.map(m=>({n:scOf(m),p:m.pts.length,z:m.pts.filter(p=>p.zn).length,dc:m.dc,o:m.obs.eq})))"); ok("les deux : un seul match par équipe, score de l'arbitre, détail du demi-terrain", m == [[{"n": [1, 3], "p": 3, "z": 2, "dc": 1, "o": "t3"}], [{"n": [3, 1], "p": 4, "z": 2, "dc": 1, "o": "t4"}]], m)
    # fin : pause et bilan pour l'équipe observée seulement, résultats comptés une fois
    e.evaluate("B().optMatchs=1"); EQ("t3"); e.evaluate("omSet(omMineArb(coC(),coT()).id,q=>{q.ph='F'})"); e.wait_for_timeout(250); t = e.inner_text("#coach"); ok("bilan du groupe : l'équipe observée, pas l'autre", "Bilan de Équipe 1" in t and "Bilan de Équipe 2" not in t, t[:500])
    if SH: e.screenshot(path=SH + "obs-bilan.png", full_page=True)
    e.evaluate("omFinal(omMineArb(coC(),coT()).id)"); e.wait_for_timeout(200); n1 = J("c.eleves.map(x=>(x.matchs||[]).length).reduce((a,b)=>a+b,0)"); EQ("t5"); e.evaluate("omFinal(omMineArb(coC(),coT()).id)"); e.wait_for_timeout(200); n2 = J("c.eleves.map(x=>(x.matchs||[]).length)"); ok("résultats individuels : une seule fois, par le groupe du terrain", n1 == 0 and sorted(n2, reverse=True)[:8] == [1] * 8 and sum(n2) == 8, [n1, n2])
    m = J("[0,1].map(i=>c.equipes[i].matchs.map(m=>[m.fini,m.nous,m.eux]))"); ok("match fini : même score pour les deux équipes", m == [[[1, 1, 3]], [[1, 3, 1]]], m)
    r = J("(()=>{const o=Object.values(c.oms),d=o.filter(x=>x.dm)[0],q=o.find(x=>!x.dm);return [rolesOf(c,d.obs.o1).observateur,rolesOf(c,q.obs.arbitre).arbitre,rolesOf(c,d.obs.o1).arbitre]})()"); ok("rôles de l'année : observateur d'un côté, arbitre de l'autre", r == [1, 1, 0], r)
    h = J("mtList(c)"); ok("résultats des matchs : les deux équipes, avec leur groupe", "Équipe 3 A" in h and "Équipe 4" in h and h.count("mtr") >= 2, h[:500])
    # tablette posée au terrain : les groupes y sont nommés
    e.evaluate("(()=>{const c=C();Object.values(c.oms).forEach(o=>o.del=1);CO.ter=1;CO.tid=null;renderCoach()})()"); e.wait_for_timeout(250); t = e.inner_text("#coach"); ok("tablette du terrain : chaque groupe et son équipe", "Équipe 3 A observe Équipe 1" in t and "de son côté" in t, t[:500]); e.close()
    # ---------- changer d'avis, annuler, réglages ----------
    g.evaluate("repSet(1)"); g.wait_for_timeout(250); g.locator(T1 + " .vob button:has-text('Terrain')").first.click(); g.wait_for_timeout(250); p = P(); ok("revenir à un groupe : les autres retournent dans la réserve", p["ar"].get("1") == "t5" and not p["ob"] and g.locator(".vrep .vtray [data-vdrag='t4']").count() == 1, p); g.evaluate("vUndo()"); g.wait_for_timeout(250); p = P(); ok("annuler remet les trois groupes", p["ob"].get("1") == {"a": "t3:a", "b": "t4"} and p["ar"].get("1") == "t5", p)
    g.evaluate("vDrop('m:2:0','t4','m:1:db')"); g.wait_for_timeout(200); p = P(); ok("déplacer un observateur sur un terrain libère sa place", p["ob"].get("1") == {"a": "t3:a"} and p["ter"].get("2", [""])[0] == "t4", p); g.evaluate("dmJoin('t3')"); g.wait_for_timeout(200); ok("réunir une équipe retire son morceau", not P()["ob"], P())
    E = lambda k, v: g.evaluate("([k,v])=>{EPSP.set(k,v);renderEquipes()}", [k, v]); E("obs_def", 1); ok("réglage : proposé d'abord par demi-terrain", g.locator(".vrep .vter[data-ter='3'] .vob .vms").count() == 2); E("obs_choix", 0); ok("réglage : sans le choix terrain par terrain", g.locator(".vrep .vob .vseg").count() == 0); E("obs_choix", 1); E("obs_def", 0)
    for (vw, vh) in ((390, 780), (800, 1280)):
        g.set_viewport_size(dict(width=vw, height=vh)); g.evaluate("obmSet(1,2)"); g.wait_for_timeout(300); r = g.evaluate("""()=>[document.documentElement.scrollWidth>innerWidth+1,[...document.querySelectorAll('.vrep .vob button,.vrep .vob .vms')].filter(x=>{const r=x.getBoundingClientRect(),q=x.closest('.vter').getBoundingClientRect();return r.right>q.right+1||x.scrollWidth>x.clientWidth+2}).map(x=>x.innerText)]"""); ok(f"{vw} × {vh} : rien ne dépasse", not r[0] and not r[1], r); g.evaluate("obmSet(1,0)")
    ok("aucune erreur de page", not errs, errs); b.close()
print(f"{sum(res)}/{len(res)}"); srv.terminate(); sys.exit(0 if all(res) else 1)
