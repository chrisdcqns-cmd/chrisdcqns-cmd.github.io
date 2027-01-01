# 👀 Handball et Basket : qui observe un terrain (un groupe, un par demi-terrain, les deux) (02/01/2027)
#   python3 t_observer_equipes.py <racine du dépôt> [handball|basket]      SHOTS=dossier/ pour les captures
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; APPS = sys.argv[2:] or ["handball", "basket"]; SH = os.environ.get("SHOTS", ""); res = []; errs = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8872", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:500], flush=True)
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX", "Inès GARNIER", "Tom FAURE", "Sarah LAMBERT", "Yanis BONNET", "Léa FONTAINE", "Nolan CHEVALIER", "Manon ROBIN", "Enzo MASSON", "Rose GIRARD", "Paul MERCIER", "Nina COLIN", "Axel RENARD"]
SEED = "window.EPS_TR=1;try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:" + json.dumps(NOMS) + ",ts:1}},pend:{},app:{}}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
LEC = lambda a: "try{if(!localStorage.getItem('eps.lecons." + a + ".v1'))localStorage.setItem('eps.lecons." + a + ".v1',JSON.stringify({items:{'app-" + a + "-l1':{id:'app-" + a + "-l1',titre:'Jouer et observer',num:'1',seq:'Test',but:'Observer',statut:'ok',u:5,sits:[{t:'Match à thème',cons:'On joue.',crQ:'3 sur 5'}]}},pend:{},since:0}))}catch(e){}"
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    for app in APPS:
        U = f"http://localhost:8872/eps-autonomie-numerique/{app}/"; c = b.new_context(service_workers="block", viewport=dict(width=1280, height=900)); c.add_init_script(SEED + LEC(app)); g = c.new_page(); g.on("pageerror", lambda e: errs.append(app + " ens " + str(e)[:200])); g.goto(U); g.wait_for_timeout(3500)
        g.evaluate("(()=>{const c=clsProf(),P=personnes(c);eqFaire(c,[0,1,2,3,4].map(i=>P.filter((n,k)=>k%5===i)));})()"); g.evaluate(f"EPSLC.ctl.start('2GT1 TEST','app-{app}-l1')"); g.wait_for_timeout(500); g.evaluate("epsCtlOwn.open('2GT1 TEST')"); g.wait_for_timeout(1500)
        I = g.evaluate("eqsBase(clsProf()).map(e=>({id:e.id,nom:e.nom}))"); E = [x["id"] for x in I]; N = [x["nom"] for x in I]; K = ".kter >> nth=0"; BRD = "hbBoardOf" if app == "handball" else "bkBoardOf"
        B = lambda: g.evaluate(f"(b=>({{m:b.m[0],o:(b.o||[])[0]||{{}}}}))({BRD}(clsProf(),jour(clsProf())))"); OFF = lambda: g.evaluate("(r=>r&&r.length?r[r.length-1].off:null)(jour(clsProf()).r)")
        def pose(u, z):
            a = g.locator(f".ktray [data-kdrag='{u}']"); a.scroll_into_view_if_needed(); a.click(); g.wait_for_timeout(150); d = g.locator(f"[data-kdrop='{z}']"); d.scroll_into_view_if_needed(); q = d.bounding_box(); g.mouse.click(q["x"] + q["width"] / 2, q["y"] + q["height"] / 2); g.wait_for_timeout(250)
        M = lambda l: (g.locator(K).locator(".kosg button").get_by_text(l, exact=True).click(), g.wait_for_timeout(250)); moy = "Demi-terrains" if app == "handball" else "Par équipe"
        ok(f"{app} : trois choix sous chaque terrain", g.locator(K).locator(".kosg button").all_inner_texts() == ["Terrain", moy, "Les deux"], g.locator(K).inner_text())
        g.evaluate(f"A.kDemi({{dataset:{{id:'{E[2]}'}}}})"); g.wait_for_timeout(300); pose(E[0], "0:0"); pose(E[1], "0:1"); M(moy); t = g.locator(K).inner_text(); ok(f"{app} : une place par équipe observée", g.locator(K).locator(".kob .kslot").count() == 2 and "Attaque de " + N[0] in t and "Attaque de " + N[1] in t, t)
        pose(E[2] + "-a", "0:a"); pose(E[3], "0:b"); M("Les deux"); pose(E[4], "0:t"); x = B(); ok(f"{app} : un morceau, une équipe, et un groupe pour le terrain", x["o"] == {"a": E[2] + "-a", "b": E[3], "t": E[4]}, x)
        r = g.evaluate("()=>[document.documentElement.scrollWidth>innerWidth+1,[...document.querySelectorAll('.kter .kslot,.kter .kosg button,.kter .kchip')].filter(x=>{const r=x.getBoundingClientRect(),q=x.closest('.kter').getBoundingClientRect();return r.right>q.right+1||r.height<43||x.scrollWidth>x.clientWidth+2}).map(x=>x.innerText)]"); ok(f"{app} : rien ne dépasse, 44 px", not r[0] and not r[1], r)
        if SH: g.locator(".kplace").scroll_into_view_if_needed(); g.screenshot(path=f"{SH}{app}-placer.png", full_page=True)
        g.evaluate("A.kEnv()"); g.wait_for_timeout(400); o = OFF(); ok(f"{app} : rotation envoyée, le morceau restant est placé tout seul", [E[4], 1] in o and [E[2] + "-a", 1, "a"] in o and [E[3], 1, "b"] in o and any(y[0] == E[2] + "-b" for y in o), o)
        t = g.inner_text("#vue"); ok(f"{app} : le suivi dit qui observe qui", f"{N[2]} A observe {N[0]}" in t and f"{N[3]} observe {N[1]}" in t, t[:600])
        if SH: g.screenshot(path=f"{SH}{app}-suivi.png", full_page=True)
        r = g.evaluate("()=>{const L=[...document.querySelectorAll('.epsct-o')].find(x=>x.children.length>3),R=[...L.children].map(x=>x.getBoundingClientRect());let n=0;R.forEach((a,i)=>R.slice(i+1).forEach(b=>{if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)n++}));return [n,L.outerHTML.slice(0,900),getComputedStyle(L).gap,getComputedStyle(L).display]}"); ok(f"{app} : noms des observateurs, rien ne se chevauche", r[0] == 0, r)
        r = g.evaluate("()=>{const q=[...document.querySelectorAll('.epsct.vert .epsct-t,.kter .eps-court.kv')].map(x=>{const r=x.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}),S=[...document.querySelectorAll('.kter:first-child .eps-court .kslot')].map(x=>x.getBoundingClientRect());return [q,S[1].top>=S[0].bottom,[...document.querySelectorAll('.epsct-t')].every(t=>[...t.querySelectorAll('.epsct-h,.epsct-m,.epsct-s')].every(x=>{const a=x.getBoundingClientRect(),b=t.getBoundingClientRect();return a.right<=b.right+1&&a.bottom<=b.bottom+1}))]}"); ok(f"{app} : terrains à la verticale, une équipe en haut, l'autre en bas", len(r[0]) >= 6 and all(h > w for w, h in r[0]) and r[1] and r[2], r)
        # tablettes des équipes
        e = c.new_page(); e.on("pageerror", lambda x: errs.append(app + " eleve " + str(x)[:200])); e.goto(U + "?vue=eleve&reel=1"); e.wait_for_timeout(3000); e.get_by_text("2GT1 TEST").first.click(); e.wait_for_timeout(600)
        EQ = lambda q: (e.evaluate("q=>{S.eq=q;S.obsM='';aller('home')}", q), e.wait_for_timeout(250))
        EQ(E[2] + "-a"); t = e.inner_text("#vue"); ok(f"{app} : la tablette dit quelle équipe observer", f"Tu observes {N[0]} · terrain 1" in t and "arbitres" not in t, t[:400])
        if SH: e.screenshot(path=f"{SH}{app}-eleve.png")
        e.evaluate("document.querySelector('[data-act=obsCote]').click()"); e.wait_for_timeout(350); o = e.evaluate("stGet(S.oid)"); ok(f"{app} : sa fiche s'ouvre sur la bonne équipe, liée au match", o["eq"] == E[0] and o["ty"] == "coll" and o["par"] == E[2] + "-a" and o["mi"].endswith("r0t0"), o)
        i0 = e.evaluate("S.oid"); e.evaluate("aller('home')"); e.evaluate("document.querySelector('[data-act=obsCote]').click()"); e.wait_for_timeout(250); ok(f"{app} : revenir reprend la même fiche", e.evaluate("S.oid") == i0); e.evaluate("A.obsFin()"); e.wait_for_timeout(200); e.evaluate("aller('home')"); e.evaluate("document.querySelector('[data-act=obsCote]').click()"); e.wait_for_timeout(250); ok(f"{app} : fiche finie, on retrouve la liste", e.evaluate("S.vue") == "obs")
        EQ(E[4]); t = e.inner_text("#vue"); ok(f"{app} : le groupe du terrain arbitre, comme avant", "Tu arbitres et observes · terrain 1" in t, t[:300])
        for v, n in ((1, "tir"), (2, "ind"), (3, "")):
            e.evaluate("v=>{EPSP.set('obs_fiche',v);obsDe(nomClasse(),auj()).filter(o=>o.par!=='x').forEach(o=>stDel(o.id))}", v); EQ(E[3]); e.evaluate("document.querySelector('[data-act=obsCote]').click()"); e.wait_for_timeout(300)
            if v == 1: ok(f"{app} : réglage, carte des tirs d'office", e.evaluate("stGet(S.oid).ty+stGet(S.oid).eq") == "tir" + E[1])
            else: t = e.inner_text("#calque"); ok(f"{app} : réglage, " + ("un joueur" if v == 2 else "au choix des élèves"), ("Quel joueur" in t) if v == 2 else ("Quelle fiche" in t and "Notre attaque" in t), t[:300]); e.evaluate("fermer()")
        e.evaluate("EPSP.set('obs_fiche',0)"); e.close()
        # changer d'avis, reprise, réglages
        g.evaluate("A.kPrev()"); g.wait_for_timeout(300); x = B(); ok(f"{app} : « Comme la dernière rotation » reprend aussi les observateurs", x["o"].get("a") == E[2] + "-a" and x["o"].get("b") == E[3] and x["o"].get("t") == E[4], x)
        M("Terrain"); x = B(); ok(f"{app} : revenir à un groupe libère les autres", x["o"] == {"t": E[4]} and g.locator(f".ktray [data-kdrag='{E[3]}']").count() == 1, x)
        g.evaluate("A.kVide();EPSP.set('obs_def',1);rendre()"); g.wait_for_timeout(300); ok(f"{app} : réglage, proposé d'abord par demi-terrain", g.locator(K).locator(".kob .kslot").count() == 2); z = g.evaluate("rencontres(['a','b','c','d','e'],1)[0].off"); ok(f"{app} : rencontres toutes faites, un côté chacun", [y[2] if len(y) > 2 else "" for y in z] == ["a", "b", "a"], z)
        g.evaluate("EPSP.set('obs_def',0);EPSP.set('obs_choix',0);rendre()"); g.wait_for_timeout(200); ok(f"{app} : réglage, sans le choix par terrain", g.locator(".kosg").count() == 0); g.evaluate("EPSP.set('obs_choix',1);rendre()"); z = g.evaluate("rencontres(['a','b','c','d','e'],1)[0].off"); ok(f"{app} : sans réglage, rotations comme avant", all(len(y) == 2 for y in z), z)
        g.evaluate("EPSP.set('ter_sens',1);rendre()"); g.wait_for_timeout(250); ok(f"{app} : réglage, terrains à l'horizontale", g.locator(".epsct.vert,.eps-court.kv").count() == 0); g.evaluate("EPSP.set('ter_sens',0);rendre()")
        for vw in (390, 800):
            g.set_viewport_size(dict(width=vw, height=900)); g.evaluate("A.koSet({dataset:{mi:0,m:2}})"); g.wait_for_timeout(300); r = g.evaluate("()=>[document.documentElement.scrollWidth>innerWidth+1,[...document.querySelectorAll('.kter .kosg button,.kter .kslot')].filter(x=>{const r=x.getBoundingClientRect(),q=x.closest('.kter').getBoundingClientRect();return r.right>q.right+1||x.scrollWidth>x.clientWidth+2}).map(x=>x.innerText)]"); ok(f"{app} : {vw} px, rien ne dépasse", not r[0] and not r[1], r)
        c.close()
    ok("aucune erreur de page", not errs, errs); b.close()
print(f"{sum(res)}/{len(res)}"); srv.terminate(); sys.exit(0 if all(res) else 1)
