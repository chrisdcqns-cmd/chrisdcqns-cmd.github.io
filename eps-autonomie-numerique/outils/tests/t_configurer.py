"""🛠 Configurer (02/01/2027) : onglet enseignant, situations à travailler, questions et conseils. python3 t_configurer.py ~/appli [dossier de captures/]"""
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
        n = p.locator(".cf [data-x]").count(); vis = p.evaluate("(()=>{const b=document.querySelector('.epst-nav button[data-t=conf]');return getComputedStyle(b).display!=='none'&&b.getBoundingClientRect().width>20})()")
        p.click(".cf [data-tb=q]"); p.wait_for_timeout(300); t = p.evaluate("[document.querySelectorAll('.cf [data-par] [data-pc]').length,document.querySelectorAll('.cf [data-b]').length]")
        ok(f"{a} : onglet visible, {n} situations, {t[1]} blocs de questions, {t[0]} textes", vis and n == N.get(a, 0) and not p._e and not p.evaluate(LARGE), (vis, n, t, p._e, p.evaluate(LARGE)))
        if SHOT: p.screenshot(path=f"{SHOT}{a}_q.png")
        c.close()
    # élève : rien, et le fichier des propositions n'est jamais demandé
    for a in ("relais", "badminton"):
        for q in ("", "?vue=eleve"):
            c, p = page(a, prof=0, q=q); ok(f"{a}{q} élève : pas d'onglet, propositions jamais chargées", not p.evaluate("(()=>{const b=document.querySelector('.epst-nav button[data-t=conf]');return !!b&&b.getClientRects().length>0})()") and not any("eps-propositions" in u or "eps-configurer" in u for u in p._r)); c.close()
    # situations : corriger, garder, changer d'avis
    c, p = page("badminton"); conf(p); p.click(".cf [data-x=o1-1] [data-o]"); p.wait_for_timeout(200)
    if SHOT: p.screenshot(path=SHOT + "sit.png")
    BQ = "(()=>{const V=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>{try{return JSON.parse(localStorage[k]).items['prop-badminton-o1-1']!==undefined}catch(e){return false}})||'x')||'null');const l=V&&V.items['prop-badminton-o1-1'];return l?[l.del?1:0,l.seq,l.statut,l.sits&&l.sits[0].t,l.sits&&l.sits[0].cons]:null})()"
    ok("rien dans la banque avant « Je garde »", p.evaluate(BQ) is None); p.fill(".cf [data-x=o1-1] [data-c=t]", "Ma spéculation"); p.wait_for_timeout(700); ok("correction enregistrée toute seule", p.evaluate("EPSP.get('sp_o1-1',null)") == {"st": "", "f": {"t": "Ma spéculation"}}, p.evaluate("EPSP.get('sp_o1-1',null)"))
    p.click(".cf [data-x=o1-1] [data-st=garde]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("« Je garde » : rangée dans Mes situations avec ma correction", q and q[:4] == [0, "Mes situations", "ok", "Ma spéculation"] and "3 min" in q[4], q)
    p.fill(".cf [data-x=o1-1] [data-c=cons]", "Ma consigne"); p.click(".cf [data-tb=q]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("correction après coup, onglet changé aussitôt : suivie dans la banque", q[4] == "Ma consigne", q); p.click(".cf [data-tb=sit]"); p.wait_for_timeout(200)
    ok("état gardé", "Je garde" in p.inner_text(".cf [data-x=o1-1] .cf-e") and "Ma spéculation" in p.inner_text(".cf [data-x=o1-1]")); p.click(".cf [data-x=o1-1] [data-st=non]"); p.wait_for_timeout(200); q = p.evaluate(BQ); ok("« Non » : retirée de la banque", q[0] == 1, q); p.click(".cf [data-x=o1-1] [data-st=garde]"); p.wait_for_timeout(200); ok("de nouveau « Je garde » : revient", p.evaluate(BQ)[0] == 0)
    p.click(".cf [data-f=garde]"); ok("filtre : une situation gardée", p.locator(".cf [data-x]").count() == 1 and not p._e, p._e); c.close()
    # questions du relais : changées, ajoutées, cachées, et suivies par la saisie
    c, p = page("relais"); conf(p); p.click(".cf [data-tb=q]"); p.click(".cf [data-b=hz] [data-o]"); p.wait_for_timeout(200)
    if SHOT: p.screenshot(path=SHOT + "relais_hz.png", full_page=True)
    p.fill(".cf [data-r=hz1] [data-k=r]", "Le donneur a freiné"); p.fill(".cf [data-r=hz1] [data-k=c]", "Cours jusqu'au plot"); p.click(".cf [data-r=hz1] [data-a=avance]"); p.click(".cf [data-r=hz6] [data-v='0']"); p.fill(".cf [data-t=hz_q]", "À fond ?"); p.click(".cf [data-add=hz_non]"); p.wait_for_timeout(200)
    p.keyboard.type("Témoin tombé"); p.wait_for_timeout(700); x = p.evaluate("(()=>{resetST();ST.zone=HZ;ST.dv='Non';ST.dw='Le donneur a freiné';const r=diagResult();resetST();return {q:DIAG[HZ].q1,non:DIAG[HZ].whys.map(w=>w[0]),oui:DIAG[HZ].oui.length,c:r.conseil,act:r.act,n:pmNext(r.conseil,r.recul,5,r.act),sit:sitFor(r.conseil,r.act,'')}})()")
    ok("relais : question, réponse, conseil, effet, réponse ajoutée et cachée", x == {"q": "À fond ?", "non": ["Le donneur a freiné", "Le receveur était trop loin devant et a dû ralentir", "Le receveur n'est pas parti au bon moment", "Témoin tombé"], "oui": 2, "c": "Cours jusqu'au plot", "act": "avance", "n": 4, "sit": "chatsouris"}, x)
    p.click(".cf [data-r=hz4] [data-v='0']"); p.click(".cf [data-r=hz5] [data-v='0']"); ok("la dernière réponse ne peut pas être cachée", p.evaluate("DIAG[HZ].oui.length") == 1 and "au moins une" in p.inner_text(".cf [data-b=hz] [data-msg]")); c2, p2 = page("relais", prof=0, c=c); ok("gardé à la réouverture", p2.evaluate("DIAG[HZ].q1") == "À fond ?" and not p2._e and not p._e, (p2._e, p._e)); c.close()
    # tailles
    for w, h in ((1180, 820), (800, 1280), (390, 800)):
        c, p = page("relais", w, h); conf(p); p.click(".cf [data-x=o1-1] [data-o]"); e = p.evaluate(LARGE)
        if SHOT: p.screenshot(path=f"{SHOT}t{w}_sit.png")
        p.click(".cf [data-tb=q]"); p.click(".cf [data-b=hz] [data-o]"); p.wait_for_timeout(200); e += p.evaluate(LARGE)
        if SHOT: p.screenshot(path=f"{SHOT}t{w}_q.png")
        ok(f"{w} × {h} : lisible, rien ne dépasse", not e and not p._e, (e, p._e)); c.close()
    b.close()
srv.terminate(); print(f"{sum(R)} ✓ · {len(R)-sum(R)} ✗"); sys.exit(0 if all(R) else 1)
