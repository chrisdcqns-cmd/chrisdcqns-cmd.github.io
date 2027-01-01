# 🏟 Style « Terrain » (01/01/2027) : écran « Choisis ta classe » en terrain, trois portes, rail des cinq destinations, accueil, retour au style d'avant
import sys, subprocess, time, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; PORT = 8894
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = f"http://127.0.0.1:{PORT}/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""):
    R.append(bool(c))
    if not c: print("ÉCHEC " + n + "  → " + str(d)[:260], flush=True)
APPS = ["volley", "badminton", "basket", "handball", "ultimate", "tennistable", "relais", "natation", "escalade", "danse", "acrosport", "step", "crosstraining", "biathlon"]
if len(sys.argv) > 2: APPS = sys.argv[2].split(",")
LISTES = {"items": {k: {"id": k, "nom": n, "el": ["MARTIN Léa", "DURAND Hugo", "PETIT Inès", "MOREAU Noah"], "u": 1} for k, n in (("c1", "2GT3"), ("c2", "1STMG1"), ("c3", "TG2"))}, "pend": {}, "since": 0}
def init(prof=0, style="", tr=1): return ("window.EPS_TR=%d;window.EPS_H2=1;try{localStorage.setItem('eps.console.ask','0');if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',%s);" % (tr, json.dumps(json.dumps(LISTES)))) + ("localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');" if prof else "") + (f"localStorage.setItem('eps.style','{style}');" if style else "") + "}catch(e){}"
# texte coupé, hors de l'écran ou illisible (contraste < 3) dans la zone
CHK = """(S)=>{const z=document.querySelector(S);if(!z)return 'absent';const E=[],lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]},rgb=s=>(s.match(/[\\d.]+/g)||[]).map(Number);
 for(const e of z.querySelectorAll('b,h1,h2,p,span,small,button,a')){if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&/[A-Za-zÀ-ÿ0-9]/.test(n.textContent)))continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(r.right>innerWidth+1||r.left<-1)E.push('hors écran : '+e.textContent.trim().slice(0,30));if(e.scrollWidth>e.clientWidth+2&&c.overflow!=='visible'&&c.textOverflow!=='ellipsis')E.push('coupé : '+e.textContent.trim().slice(0,30));
  let p=e,b=null;while(p&&p!==document.documentElement){const k=rgb(getComputedStyle(p).backgroundColor);if(k.length<4||k[3]>.5){b=k;break}p=p.parentElement}if(!b)b=[255,255,255];const t=rgb(c.color),L=[lum(t),lum(b)].sort((x,y)=>y-x),k=(L[0]+.05)/(L[1]+.05);if(k<3)E.push('contraste '+k.toFixed(1)+' : '+e.textContent.trim().slice(0,30))}
 if(document.documentElement.scrollWidth>innerWidth+1)E.push('page plus large que l écran');return E.slice(0,6).join(' | ')}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(a, w, h, **k):
        c = b.new_context(viewport=dict(width=w, height=h), service_workers="block"); c.add_init_script(init(**k)); g = c.new_page(); g._e = []; g.on("pageerror", lambda x: g._e.append(str(x)[:160])); g.goto(B + a); g.wait_for_timeout(2600); return c, g
    for a in APPS:
        for w, h in ((1180, 820), (820, 1180), (390, 800)):
            c, g = page(a + "/", w, h); n = f"{a} {w}"
            ok(n + " : terrain", g.query_selector(".epsg .tr-ct .tr-sol"), g.evaluate("document.body.innerText.slice(0,120)"))
            x = g.evaluate(CHK, ".epsg"); ok(n + " : lisible", not x, x)
            if g.query_selector(".epsg [data-tr=train]"):
                g.click(".epsg [data-tr=train]"); g.wait_for_timeout(200); ok(n + " : M'entraîner", g.locator(".epsg .epsg-r:visible").count() > 0 and not g.is_visible(".epsg .tr-ct")); x = g.evaluate(CHK, ".epsg"); ok(n + " : ressources lisibles", not x, x); g.click(".epsg .tr-pan:not([hidden]) .tr-x"); ok(n + " : retour", g.is_visible(".epsg .tr-ct"))
            g.click(".epsg .tr-c >> nth=0"); g.wait_for_timeout(1500); ok(n + " : classe choisie", not g.query_selector(".epsg"), g.evaluate("(document.querySelector('.epsg')||{}).innerText"))
            g.evaluate("EPSG_REFRESH()"); g.wait_for_timeout(300); ok(n + " : accueil de la classe", g.query_selector(".epsg [data-eps-accueil] .tr-go"))
            if g.query_selector(".epsg [data-tr=classes]"): g.click(".epsg [data-tr=classes]"); ok(n + " : changer de classe", g.locator(".epsg [data-tr-pan=classes] .tr-c:visible").count() >= 2)
            ok(n + " : aucune erreur", not g._e, g._e); c.close()
        c, g = page(a + "/", 1180, 820, prof=1); n = a + " enseignant"
        g.evaluate("window.epsSelectClass&&epsSelectClass('2GT3')"); g.wait_for_timeout(900)  # sans classe choisie, Relais renvoie vers le choix de la classe (déjà vrai avant)
        ok(n + " : rail", g.locator(".tr-rail [data-d]").count() == 5, g.evaluate("document.documentElement.className"))
        for d, t in (("live", "suivi"), ("eval", "eval"), ("cls", "cls"), ("prep", "seq")):
            if g.query_selector(f'.tr-rail [data-d={d}]'): g.click(f'.tr-rail [data-d={d}]'); g.wait_for_timeout(1300); ok(f"{n} : {d}", g.evaluate("document.documentElement.getAttribute('data-ens-tab')") == t and g.query_selector(f'.tr-rail [data-d={d}][aria-current]'), g.evaluate("document.documentElement.getAttribute('data-ens-tab')"))
            if d == "live" and a == "acrosport": g.keyboard.press("Escape"); g.evaluate("document.querySelectorAll('#epp,.epp').forEach(x=>x.remove())")
        V = g.evaluate("[...document.querySelectorAll('.eps-1b .epst-nav.in-bar>button')].filter(x=>x.offsetWidth).map(x=>x.textContent.trim())"); ok(n + " : onglets de Préparer", len(V) >= 1 and any("Leçon" in v for v in V), V)
        ok(n + " : Accueil et menu visibles", g.evaluate("[...document.querySelectorAll('.eps-1r [data-1home],.eps-1r [data-1more]')].filter(x=>x.offsetWidth).length") == 2)
        m = g.evaluate("(()=>{const b=document.querySelector('.epst-tb>.more');return b?+(b.innerText.match(/\\((\\d+)\\)/)||[0,0])[1]:0})()"); ok(n + " : menu Plus court (11 au plus)", m <= 11, m)
        x = g.evaluate(CHK, ".eps-1b"); ok(n + " : barre lisible", not x, x); ok(n + " : aucune erreur", not g._e, g._e)
        g.set_viewport_size(dict(width=820, height=1180)); g.wait_for_timeout(1300); ok(n + " : en portrait, tous les onglets dans la barre", not g.query_selector(".tr-rail") and g.evaluate("[...document.querySelectorAll('.eps-1b .epst-nav.in-bar>button')].filter(x=>x.offsetWidth).length") >= 4); c.close()
        print(a, "vu", flush=True)
    c, g = page("", 1180, 820); ok("accueil : tuiles en terrain", g.locator(".wrap .tr-tu .tr-sol").count() >= 15); x = g.evaluate(CHK, ".wrap"); ok("accueil : lisible", not x, x); c.close()
    c, g = page("", 1280, 800, prof=1); ok("accueil enseignant : rail", g.locator(".tr-rail [data-d]").count() == 6); x = g.evaluate(CHK, ".wrap"); ok("accueil enseignant : lisible", not x, x); ok("accueil enseignant : aucune erreur", not g._e, g._e); c.close()
    c, g = page("volley/", 1180, 820, prof=1); g.evaluate("document.querySelector('.epst-nav [data-t=reg]').click()"); g.wait_for_timeout(900)
    ok("Paramètres : sections fermées", g.locator(".epst-sec").count() > 8 and g.locator(".epst-sec[open]").count() == 0); g.click(".epst-sec summary >> nth=1"); g.wait_for_timeout(200); g.click(".epst-sec:not([open]) summary >> nth=3"); g.wait_for_timeout(300); ok("Paramètres : une seule ouverte", g.locator(".epst-sec[open]").count() == 1)
    g.evaluate("(()=>{const s=document.createElement('select');s.id='zz';for(let i=1;i<31;i++)s.add(new Option(String(i),i));document.body.appendChild(s);EPSSELP.open(s)})()"); x = g.evaluate("[...document.querySelectorAll('#eps-selp [data-i]')].filter(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.height>=44}).length"); ok("liste de choix : 30 nombres visibles d'un coup", x == 30, x); g.click("#eps-selp [data-i='11']"); ok("liste de choix : valeur prise", g.evaluate("document.getElementById('zz').value") == "12" and not g.query_selector("#eps-selp")); c.close()
    for k in (dict(style="avant"), dict(tr=0)):
        c, g = page("volley/", 1180, 820, **k); ok("style d'avant " + str(k), not g.evaluate("document.documentElement.classList.contains('eps-tr')") and g.query_selector(".epsg .epsg-c") and not g.query_selector(".tr-ct") and not g.query_selector("#eps-terrain-css"), g.evaluate("document.documentElement.className")); c.close()
    b.close()
srv.terminate(); print(f"{sum(R)} ✓ · {len(R) - sum(R)} ✗"); sys.exit(0 if all(R) else 1)
