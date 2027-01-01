# 🏐 revoir le match point par point, situation conseillée (enseignant seulement), nos progrès dans le bilan (01/01/2027)
#   python3 outils/tests/t_volley_revoir.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); res = []; errs = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8865", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:8865/eps-autonomie-numerique/volley/"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:400], flush=True)
W = lambda k, z, x, y: dict(w=1, k=k, z=z, np=3 if k == "a3" else 1, xy=[x, y])
L = lambda k, z, x, y: dict(w=0, k=k, zn=z, xy=[x, y])
JOUR = [W("a3", "AG", 90, 15), L("ad", "AD", 15, 85), W("a3", "AD", 88, 80), L("ad", "AD", 10, 90), L("ad", "AD", 20, 75), L("rc", "AD", 12, 80), L("ad", "AG", 20, 15), L("ad", "AD", 18, 88), W("sv", "AG", 92, 20), dict(w=1, k="fa"), W("a12", "AD", 80, 85), W("a3", "VC", 60, 50), L("ad", "AD", 14, 70), dict(w=0, k="fa"), W("a3", "VG", 60, 20), W("a3", "AD", 95, 90), L("ad", "AC", 16, 50)]
AVANT = [dict(w=1, k="a12", z="AC")] * 4 + [dict(w=1, k="sv", z="AC"), dict(w=1, k="a3", z="AG")] + [dict(w=0, k="fa")] * 6 + [dict(w=0, k="ad")] * 2
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON", "Zoé BERNARD", "Adam ROUX"]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780), (844, 390)):
        o = f"{vw} × {vh}"; c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh)); c.add_init_script("window.EPS_TR=1;"); g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{vw} {str(e)[:200]}")); g.goto(U + "?vue=eleve"); g.wait_for_timeout(4200)
        g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(300); g.evaluate("coSet(t=>{const J=jour(t);J.ok=1;J.terrain=1});CO.tab='match';renderCoach();coNewMatch('Équipe 2')"); g.evaluate("P=>coSet(t=>{curMatch(t).pts=P})", JOUR); g.wait_for_timeout(200); n0 = g.evaluate("JSON.stringify(coT().matchs)")
        ok(o + " : « Revoir » a pris la place de « Tous les points »", g.locator("#coach .vt-ft .tp").count() == 1 and "Tous les points" not in g.inner_text("#coach"))
        g.evaluate("rvOpen('l')"); g.wait_for_timeout(150); ok(o + " : s'ouvre sur tous les points", g.locator("#rv .vt-m").count() == 15 and g.locator("#rv .rv-f i").count() == 17, g.locator("#rv .vt-m").count())
        ok(o + " : tout tient à l'écran, boutons de 48 px", g.evaluate("(()=>{const r=document.getElementById('rv').getBoundingClientRect(),c=document.querySelector('#rv .vt-ct').getBoundingClientRect();return r.width<=innerWidth+1&&c.height>=110&&[...document.querySelectorAll('#rv button')].every(b=>{const q=b.getBoundingClientRect();return q.height>=47&&q.bottom<=innerHeight+1&&q.right<=innerWidth+1&&b.scrollWidth<=b.clientWidth+1})})()"))
        if SH: g.screenshot(path=f"{SH}rv-{vw}-tous.png")
        g.locator("#rv button:has-text('Après')").click(); ok(o + " : premier point", "Point 1." in g.inner_text("#rv .rv-t") and g.locator("#rv .vt-eq b").all_inner_texts() == ["1", "0"], g.inner_text("#rv .rv-t")); g.locator("#rv button:has-text('Après')").click(); ok(o + " : le score suit", g.locator("#rv .vt-eq b").all_inner_texts() == ["1", "1"])
        r = g.locator("#rv .rv-f").bounding_box(); g.mouse.click(r["x"] + r["width"] * 7.5 / 17, r["y"] + 20); g.wait_for_timeout(300); ok(o + " : la frise mène au point touché", "Point 8." in g.inner_text("#rv .rv-t"), g.inner_text("#rv .rv-t"))
        if SH: g.screenshot(path=f"{SH}rv-{vw}.png")
        g.locator("#rv button:has-text('Leur série')").click(); g.wait_for_timeout(700); g.evaluate("renderCoach()"); g.wait_for_timeout(200); ok(o + " : leur série se rejoue, la synchronisation ne ferme rien", "Leur série : 5" in g.inner_text("#rv") and "Pause" in g.inner_text("#rv .rv-c") and g.locator("#rv").count() == 1, g.inner_text("#rv .rv-b"))
        if vw == 1280:
            g.wait_for_timeout(7200); ok("la lecture s'arrête à la fin de la série", "Point 8." in g.inner_text("#rv .rv-t") and "Lecture" in g.inner_text("#rv .rv-c"), g.inner_text("#rv .rv-b"))
        g.locator("#rv button:has-text('Fermer')").click(); ok(o + " : retour au match, rien n'a changé", g.locator("#rv").count() == 0 and g.locator("#coach .vt .vt-ct").count() == 1 and g.evaluate("JSON.stringify(coT().matchs)") == n0)
        # match fini, puis bilan
        g.evaluate("P=>coSet(t=>{const m=curMatch(t);m.fini=1;m.nous=8;m.eux=9;m.lecon=8;t.matchs.unshift({id:'m0',date:'2026-12-04',lecon:3,adv:'Équipe 2',fini:1,nous:6,eux:8,pts:P})})", AVANT); g.wait_for_timeout(150); g.locator("button:has-text('Revoir 8 à 9')").click(); ok(o + " : un match fini se revoit", g.locator("#rv .rv-f i").count() == 17); g.evaluate("rvClose();CO.tab='bilan';renderCoach()"); g.wait_for_timeout(150)
        h = g.inner_text("#coach .pg"); ok(o + " : nos progrès, leçon 3 et leçon 8", "Leçon 3" in h and "Leçon 8" in h and "17 % → 63 %" in h and "2 → 4" in h and "75 % → 11 %" in h, h); ok(o + " : le bilan ne déborde pas", g.evaluate("document.getElementById('coach').scrollWidth<=innerWidth+1"))
        ok(o + " : la situation conseillée n'est pas montrée aux élèves", "conseillée" not in g.inner_text("#coach"))
        if SH: g.evaluate("document.querySelector('#coach .pg').scrollIntoView({block:'center'})"); g.screenshot(path=f"{SH}pg-{vw}.png")
        g.evaluate("coSet(t=>{t.matchs=t.matchs.slice(1)})"); ok(o + " : une seule leçon de match, pas de comparaison", g.locator("#coach .pg").count() == 0)
        # observation : revoir à la pause
        g.evaluate("P=>{coSet(t=>{const e=coC().equipes[1];t.matchs.push({id:'mo',date:today(),st:1,adv:e.nom,pts:P,fini:0,mode:'obs',ph:'P',vu:1,cible:15,pause:8,adj:{n:0,e:0},cont:[],obs:{eq:e.id,arbitre:e.el[0],marqueur:e.el[1]}})});CO.tab='match';renderCoach()}", JOUR); g.wait_for_timeout(150); g.locator("button:has-text('Revoir les points')").click(); ok(o + " : à la pause d'un match observé aussi", g.locator("#rv .rv-f i").count() == 17); c.close()
    # enseignant
    c = b.new_context(service_workers="block", viewport=dict(width=1280, height=900)); c.add_init_script("window.EPS_TR=1;window.EPS_VSV=true;try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'1GT',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}"); g = c.new_page(); g.on("pageerror", lambda e: errs.append("ens " + str(e)[:200])); g.goto(U); g.wait_for_timeout(4500)
    g.evaluate("P=>{epsSelectClass('1GT');const c=C();c.equipes=[0,1].map(i=>({id:'t'+(i+1),nom:'Équipe '+(i+1),el:c.eleves.filter((e,k)=>k%2===i).map(e=>e.id),jours:{},matchs:[],valid:{},rem:[]}));c.equipes[0].matchs=[{id:'m1',date:today(),lecon:8,adv:'Équipe 2',fini:1,nous:8,eux:9,pts:P}];save()}", JOUR); g.evaluate("EPSTV.go('suivi')"); g.wait_for_timeout(1200); g.evaluate("window.VSV='t';renderEquipes()"); g.wait_for_timeout(400)
    t = g.inner_text("aside"); ok("suivi : l'endroit qui pose problème", "Situation conseillée" in t and "surtout en fond droit (6 sur 8)" in t, t); p0 = g.evaluate("JSON.stringify((planOf(C())||{}).sn||null)"); g.locator(".vcb").click(); g.wait_for_timeout(300)
    ok("suivi : lire la situation, avec sa consigne", "Une équipe attaque sur des balles lancées" in g.inner_text("#vsnm")); ok("rien n'est envoyé tout seul", g.evaluate("JSON.stringify((planOf(C())||{}).sn||null)") == p0)
    if SH: g.screenshot(path=f"{SH}suivi.png")
    g.evaluate("snClose()"); ok("refermée : les destinataires reviennent à toutes les équipes", g.evaluate("SNTG.has('all')")); g.locator(".vcb").click(); g.wait_for_timeout(200); g.locator("#vsnm [data-snsend]").click(); g.wait_for_timeout(500); ok("envoyée seulement si l'enseignant touche « Envoyer », à cette équipe", g.evaluate("(x=>x&&!x.all&&x.eq&&x.eq.t1&&x.eq.t1.t==='Défense et relance'&&!x.eq.t2)((planOf(C())||{}).sn)"), g.evaluate("JSON.stringify((planOf(C())||{}).sn)")); c.close(); b.close()
srv.terminate(); ok("aucune erreur dans les pages", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
