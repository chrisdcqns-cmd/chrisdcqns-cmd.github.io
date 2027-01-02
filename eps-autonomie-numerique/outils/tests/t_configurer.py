"""🛠 Créer et gérer (02/01/2027) : onglet enseignant, créer, sources, situations à trier, textes. python3 t_configurer.py ~/appli [dossier de captures/]"""
import sys, subprocess, time, socket, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; SHOT = sys.argv[2] if len(sys.argv) > 2 else ""
s = socket.socket(); s.bind(("", 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = f"http://localhost:{PORT}/eps-autonomie-numerique/"; R = []
def ok(n, v, d=""): R.append(bool(v)); print("✓" if v else "✗", n, "" if v else d)
APPS = "relais badminton volley escalade natation ultimate step acrosport danse crosstraining basket handball biathlon tennistable orientation".split()
N = dict(badminton=11, natation=9, escalade=8, step=8, crosstraining=7, acrosport=6, relais=5, ultimate=5)
LARGE = """()=>{const p=document.querySelector('.cf'),E=[];for(const b of p.querySelectorAll('button')){if(!b.getClientRects().length)continue;const r=b.getBoundingClientRect();if(r.right>innerWidth+1)E.push('dépasse '+b.innerText.slice(0,20));if(r.height<43)E.push('petit '+Math.round(r.height)+' '+b.innerText.slice(0,20))}if(document.documentElement.scrollWidth>innerWidth+1)E.push('page trop large');return E.slice(0,5)}"""
with sync_playwright() as pw:
    b = pw.chromium.launch()
    def page(a, w=1180, h=820, prof=1, q="", c=None):
        c = c or b.new_context(viewport=dict(width=w, height=h), service_workers="block")
        if prof: c.add_init_script("localStorage.setItem('eps.teach.until',String(Date.now()+9e6))")
        p = c.new_page(); p._e = []; p._r = []; p.on("pageerror", lambda x: p._e.append(str(x)[:200])); p.on("request", lambda r: p._r.append(r.url)); p.goto(B + a + "/" + q); p.wait_for_timeout(3000); return c, p
    def conf(p):
        p.evaluate("""()=>{try{UNLOCK_UNTIL=Date.now()+9e6}catch(e){}const o=document.querySelector('#prof');if(o&&/orientation/.test(location.pathname))o.classList.remove('hidden')}"""); p.wait_for_function("document.documentElement.classList.contains('epst-on')", timeout=9000)
        p.evaluate("document.querySelector('.epst-nav button[data-t=conf]').click()"); p.wait_for_selector(".cf [data-z]"); p.wait_for_timeout(400); p.evaluate("document.querySelectorAll('.epp').forEach(x=>x.remove())")  # orientation : pavé du code, absent quand le code a été tapé
    for a in APPS:
        c, p = page(a, q="?console=1" if a == "orientation" else "")
        try: conf(p)
        except Exception as x: ok(a + " : onglet", 0, str(x)[:200]); c.close(); continue
        g = p.locator('.cf [data-g]').count(); bad = p.evaluate(LARGE); p.click('.cf [data-tb=src]'); p.wait_for_selector('.cf [data-plus]'); bad += p.evaluate(LARGE); p.click('.cf [data-tb=sit]'); p.wait_for_timeout(200)
        pa = p.locator('.cf .cf-pa').all_inner_texts(); n = p.locator(".cf [data-x]").count(); vis = p.evaluate("(()=>{const b=document.querySelector('.epst-nav button[data-t=conf]');return getComputedStyle(b).display!=='none'&&b.getBoundingClientRect().width>20})()")
        p.click(".cf [data-tb=q]"); p.wait_for_timeout(300); t = p.evaluate("[document.querySelectorAll('.cf [data-par] [data-pc]').length,document.querySelectorAll('.cf [data-b]').length]")
        ok(f"{a} : onglet visible, {n} situations, {t[1]} blocs de questions, {t[0]} textes", vis and n == N.get(a, 0) and g == 11 and not bad and not p._e and not p.evaluate(LARGE), (vis, n, t, g, bad, p._e, p.evaluate(LARGE)))
        for x in pa: print('     ', x)
        if SHOT: p.screenshot(path=f"{SHOT}{a}_q.png")
        c.close()
    # élève : rien, et le fichier des propositions n'est jamais demandé
    for a in ("relais", "badminton"):
        for q in ("", "?vue=eleve"):
            c, p = page(a, prof=0, q=q); ok(f"{a}{q} élève : pas d'onglet, propositions jamais chargées", not p.evaluate("(()=>{const b=document.querySelector('.epst-nav button[data-t=conf]');return !!b&&b.getClientRects().length>0})()") and not any("eps-propositions" in u or "eps-configurer" in u for u in p._r)); c.close()
    # situations : corriger, garder, changer d'avis
    c, p = page("badminton"); conf(p); p.click(".cf [data-tb=sit]"); p.click(".cf [data-x=o1-1] [data-o]"); p.wait_for_timeout(200)
    if SHOT: p.screenshot(path=SHOT + "sit.png")
    BQ = "(()=>{const V=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k]).items['prop-badminton-o1-1']!==undefined}catch(e){return false}})||'x')||'null');const l=V&&V.items['prop-badminton-o1-1'];return l?[l.del?1:0,l.seq,l.statut,l.sits&&l.sits[0].t,l.sits&&l.sits[0].cons]:null})()"
    ok("rien dans la banque avant « Je garde »", p.evaluate(BQ) is None); p.fill(".cf [data-x=o1-1] [data-c=t]", "Ma spéculation"); p.wait_for_timeout(700); ok("correction enregistrée toute seule", p.evaluate("EPSP.get('sp_o1-1',null)") == {"st": "", "f": {"t": "Ma spéculation"}}, p.evaluate("EPSP.get('sp_o1-1',null)"))
    p.click(".cf [data-x=o1-1] [data-st=garde]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("« Je garde » : rangée dans Mes situations avec ma correction", q and q[:4] == [0, "Mes situations", "ok", "Ma spéculation"] and "3 min" in q[4], q)
    p.fill(".cf [data-x=o1-1] [data-c=cons]", "Ma consigne"); p.click(".cf [data-tb=q]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("correction après coup, onglet changé aussitôt : suivie dans la banque", q[4] == "Ma consigne", q); p.click(".cf [data-tb=sit]"); p.wait_for_timeout(200)
    ok("état gardé", "Je garde" in p.inner_text(".cf [data-x=o1-1] .cf-e") and "Ma spéculation" in p.inner_text(".cf [data-x=o1-1]")); p.click(".cf [data-x=o1-1] [data-st=non]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("« Non » : retirée de la banque", q[0] == 1, q); p.click(".cf [data-x=o1-1] [data-st=garde]"); p.wait_for_timeout(200); ok("de nouveau « Je garde » : revient", p.evaluate(BQ)[0] == 0)
    p.click(".cf [data-f=garde]"); ok("filtre : une situation gardée", p.locator(".cf [data-x]").count() == 1 and not p._e, p._e); c.close()
    # sources : ajouter, modifier, couper pour Claude, supprimer ; créer avec Claude (réponse simulée)
    c, p = page("handball"); conf(p)
    if SHOT: p.screenshot(path=SHOT + "creer.png")
    p.click(".cf [data-tb=src]"); p.wait_for_selector(".cf [data-plus]"); p.click("[data-plus]"); p.keyboard.type("Mon livre"); p.fill("[data-k=aut]", "Durand, 2020"); p.fill("[data-k=txt]", "Jouer vite " * 6000); p.click(".cf [data-tb=creer]"); p.wait_for_timeout(200); p.click(".cf [data-tb=src]"); p.wait_for_timeout(200)
    L = p.evaluate("EPSLC.sources.liste().map(s=>[s.nom,s.aut,s.txt.length,s.use])"); ok("source enregistrée en quittant l'onglet, texte long compris", len(L) == 1 and L[0][:2] == ["Mon livre", "Durand, 2020"] and L[0][2] == 65999 and L[0][3], L)
    p.click("[data-s] [data-o]") if not p.locator("[data-k=txt]").count() else None; p.fill("[data-k=txt]", "Jouer vite et loin"); p.wait_for_timeout(900); ok("texte raccourci : plus de morceau en trop", p.evaluate("EPSLC.sources.liste()[0].txt") == "Jouer vite et loin", p.evaluate("EPSLC.sources.liste()[0].txt.length"))
    if SHOT: p.screenshot(path=SHOT + "sources.png")
    p.set_input_files("[data-up]", files=[dict(name="Ma séquence.txt", mimeType="text/plain", buffer="Leçon 1 : passer".encode())]); p.wait_for_timeout(500); ok("document déposé", p.evaluate("EPSLC.sources.liste().length") == 2)
    p.evaluate("window.__d=null;EPSD.post=o=>{window.__d=o.lc;return Promise.resolve({ok:1,lecon:{sources:'Mon livre',sits:[{t:'Relance rapide',cons:'Par trois, relancez vite.',crQ:'6 sur 10',crR:'Lever la tête'}]}})};0"); p.evaluate("EPSLC.sources.use(EPSLC.sources.liste().find(s=>s.nom!='Mon livre').id,false)"); p.click(".cf [data-tb=creer]"); p.click("[data-g=sc]"); p.fill("[data-q1]", "relancer vite"); p.click("[data-go]"); p.wait_for_selector(".cf [data-x]"); p.wait_for_timeout(200)
    d = p.evaluate("window.__d"); ok("Claude reçoit la demande et seulement les sources laissées sur « Oui », avec leur référence", "relancer vite" in d["consigne"] and len(d["docs"]) == 1 and "Durand, 2020" in d["docs"][0]["txt"], d); ok("sa situation arrive ouverte, à trier, rien dans la banque", p.locator(".cf [data-c]").count() > 4 and "À voir" in p.inner_text(".cf [data-x] .cf-e") and not p.evaluate("EPSLC.sitsTout().some(x=>x.t=='Relance rapide')"))
    p.click(".cf [data-st=garde]"); p.wait_for_timeout(200); ok("« Je garde » : dans la banque", p.evaluate("EPSLC.sitsTout().some(x=>x.t=='Relance rapide')"))
    p.evaluate("window.epsConfirm=()=>Promise.resolve(true)"); p.click("[data-jeter]"); p.wait_for_timeout(300); ok("supprimée partout", p.locator(".cf [data-x]").count() == 0 and not p.evaluate("EPSLC.sitsTout().some(x=>x.t=='Relance rapide')")); p.click(".cf [data-tb=src]"); p.wait_for_timeout(200); p.locator("[data-s] [data-o]").first.click() if not p.locator("[data-sup]").count() else None; p.click("[data-sup]"); p.wait_for_timeout(200); ok("source supprimée", p.evaluate("EPSLC.sources.liste().length") == 1)
    for g in ("sm", "lm", "lc", "bq", "ll"):
        p.click(".cf [data-tb=creer]"); p.click(f"[data-g={g}]"); p.wait_for_timeout(500); v = p.evaluate("[!!document.querySelector('.lc-ov')&&document.querySelector('.lc-ov').style.display!=='none',document.querySelectorAll('.lc-modal').length]"); ok(f"bouton {g} : ouvre son écran", v[0] or v[1], v); p.evaluate("document.querySelectorAll('.lc-modal').forEach(x=>x.remove());EPSLC.close&&EPSLC.close()"); p.wait_for_timeout(150)
    # alléger (02/01/2027) : banque, leçons, documents et échauffement à un seul endroit
    p.evaluate("[...document.querySelectorAll('.epst-nav button')].find(b=>/Situations/.test(b.innerText)).click()"); p.wait_for_timeout(600); tx = lambda: p.evaluate("[...document.querySelectorAll('.epst-card b')].map(x=>x.innerText)"); k = tx()
    ok("Situations : plus de doublon, et un lien vers « Créer et gérer »", not {"Mes documents", "Mes fiches de leçon", "Banque & apprentissages", "Échauffement"} & set(k) and len(k) >= 4 and p.locator("[data-versconf]").count() == 1, k); p.click("[data-versconf]"); p.wait_for_timeout(400)
    ok("Créer et gérer réunit banque, leçons, import, échauffement, sources", all(p.locator(".cf [data-g=" + g + "]").count() == 1 for g in ["bq", "ll", "doc", "ech", "src"])); p.click(".cf [data-g=ech]"); p.wait_for_timeout(1200); ok("l'échauffement s'ouvre, avec les étapes affichées aux élèves", "Partie commune" in p.inner_text("body") and p.locator("[data-eapp]").count() == 1)
    p.evaluate("EPSP.set('alleger',0);[...document.querySelectorAll('.epst-nav button')].find(b=>/Situations/.test(b.innerText)).click()"); p.wait_for_timeout(500); ok("réglage : tout remontrer", "Mes documents" in tx()); p.evaluate("EPSP.set('alleger',1);[...document.querySelectorAll('.epst-nav button')].find(b=>/Créer/.test(b.innerText)).click()"); p.wait_for_timeout(500)
    # sources communes (02/01/2027) : une seule copie pour plusieurs activités
    LS = "EPSLC.sources.liste().map(s=>[s.nom,s.com,s.apps,s.use])"
    p.evaluate("EPSLC.sources.liste().forEach(s=>EPSLC.sources.retirer(s.id))")
    p.evaluate("EPSLC.sources.ecrire({nom:'Guide commun',aut:'Eduscol',txt:'Observer pour progresser. '.repeat(2000)})"); p.click(".cf [data-tb=creer]"); p.click(".cf [data-tb=src]"); p.wait_for_timeout(200); p.click("[data-s] [data-o]"); p.click("[data-po='*']"); p.wait_for_timeout(200)
    L = p.evaluate(LS); ok("source pour toutes les activités : une seule copie, texte entier", L == [["Guide commun", True, ["*"], True]] and p.evaluate("EPSLC.sources.liste()[0].txt.length") == 52000 and p.evaluate("Object.values(JSON.parse(localStorage['eps.lcdocs.commun.v1']).items).filter(x=>!x.del).length") == 2, L)
    if SHOT: p.screenshot(path=SHOT + "sources-communes.png")
    q = c.new_page(); q.goto(p.url.split("eps-autonomie-numerique/")[0] + "eps-autonomie-numerique/badminton/"); q.wait_for_timeout(3500); ok("la source se retrouve dans une autre activité, Claude la lit", q.evaluate(LS) == L and any(d["nom"] == "Guide commun" and "Eduscol" in d["txt"] for d in q.evaluate("EPSLC._test.docsFor()")), q.evaluate(LS))
    q.evaluate("EPSLC.sources.use(EPSLC.sources.liste()[0].id,false)"); ok("« Non » ne vaut que pour l'activité où on l'a dit", q.evaluate(LS)[0][3] is False and p.evaluate(LS)[0][3] is True and not any(d["nom"] == "Guide commun" for d in q.evaluate("EPSLC._test.docsFor()")))
    p.click("[data-po=liste]"); p.wait_for_timeout(150); n = len(q.evaluate(LS)); p.click("[data-pa=danse]"); p.wait_for_timeout(150); L = p.evaluate(LS); ok("« Je choisis » : seulement les activités cochées", n == 0 and len(L[0][2]) == 2 and "danse" in L[0][2] and q.evaluate(LS) == [], [n, L]); q.close()
    if SHOT: p.screenshot(path=SHOT + "sources-choisir.png")
    p.fill("[data-k=txt]", "Texte repris"); p.wait_for_timeout(900); L = p.evaluate("EPSLC.sources.liste().map(s=>[s.txt,s.com,s.apps.length])"); ok("modifier une source commune la garde commune", L == [["Texte repris", True, 2]], L)
    p.click("[data-po=ici]"); p.wait_for_timeout(150); L = p.evaluate(LS); ok("« Celle-ci » : redevient une source de l'activité, sans doublon", L == [["Guide commun", False, None, True]] and not p.evaluate("Object.values(JSON.parse(localStorage['eps.lcdocs.commun.v1']).items).filter(x=>!x.del).length"), L); p.evaluate("EPSLC.sources.liste().forEach(s=>EPSLC.sources.retirer(s.id))")
    ok("sources et création : aucune erreur", not p._e, p._e); c.close()
    # questions du relais : changées, ajoutées, cachées, et suivies par la saisie
    c, p = page("relais"); conf(p); p.click(".cf [data-tb=q]"); p.click(".cf [data-b=hz] [data-o]"); p.wait_for_timeout(200)
    if SHOT: p.screenshot(path=SHOT + "relais_hz.png", full_page=True)
    p.fill(".cf [data-r=hz1] [data-k=r]", "Le donneur a freiné"); p.fill(".cf [data-r=hz1] [data-k=c]", "Cours jusqu'au plot"); p.click(".cf [data-r=hz1] [data-a=avance]"); p.click(".cf [data-r=hz6] [data-v='0']"); p.fill(".cf [data-t=hz_q]", "À fond ?"); p.click(".cf [data-add=hz_non]"); p.wait_for_timeout(200)
    p.keyboard.type("Témoin tombé"); p.wait_for_timeout(700); x = p.evaluate("(()=>{resetST();ST.zone=HZ;ST.dv='Non';ST.dw='Le donneur a freiné';const r=diagResult();resetST();return {q:DIAG[HZ].q1,non:DIAG[HZ].whys.map(w=>w[0]),oui:DIAG[HZ].oui.length,c:r.conseil,act:r.act,n:pmNext(r.conseil,r.recul,5,r.act),sit:sitFor(r.conseil,r.act,'')}})()")
    ok("relais : question, réponse, conseil, effet, réponse ajoutée et cachée", x == {"q": "À fond ?", "non": ["Le donneur a freiné", "Le receveur était trop loin devant et a dû ralentir", "Le receveur n'est pas parti au bon moment", "Témoin tombé"], "oui": 2, "c": "Cours jusqu'au plot", "act": "avance", "n": 4, "sit": "chatsouris"}, x)
    p.click(".cf [data-r=hz4] [data-v='0']"); p.click(".cf [data-r=hz5] [data-v='0']"); ok("la dernière réponse ne peut pas être cachée", p.evaluate("DIAG[HZ].oui.length") == 1 and "au moins une" in p.inner_text(".cf [data-b=hz] [data-msg]")); c2, p2 = page("relais", prof=0, c=c); ok("gardé à la réouverture", p2.evaluate("DIAG[HZ].q1") == "À fond ?" and not p2._e and not p._e, (p2._e, p._e)); c.close()
    # tailles
    for w, h in ((1180, 820), (800, 1280), (390, 800)):
        c, p = page("relais", w, h); conf(p); e0 = p.evaluate(LARGE); p.screenshot(path=f"{SHOT}t{w}_creer.png") if SHOT else None; p.click(".cf [data-tb=sit]"); p.click(".cf [data-x=o1-1] [data-o]"); e = e0 + p.evaluate(LARGE)
        if SHOT: p.screenshot(path=f"{SHOT}t{w}_sit.png")
        p.click(".cf [data-tb=q]"); p.click(".cf [data-b=hz] [data-o]"); p.wait_for_timeout(200); e += p.evaluate(LARGE)
        if SHOT: p.screenshot(path=f"{SHOT}t{w}_q.png")
        ok(f"{w} × {h} : lisible, rien ne dépasse", not e and not p._e, (e, p._e)); c.close()
    b.close()
srv.terminate(); print(f"{sum(R)} ✓ · {len(R)-sum(R)} ✗"); sys.exit(0 if all(R) else 1)
