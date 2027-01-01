# Escalade, deux tablettes reliées (01/01/2027) : « Ensuite, qui grimpe ? » dit sur la tablette des élèves arrive dans les Vignettes du suivi de l'enseignant,
# puis disparaît quand la grimpe annoncée est notée. Faux script Google : mockgs.py.   python3 t_esc_ensuite_sync.py <racine du site>
import sys, subprocess, time, json, os
import pret
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; os.chdir(os.path.dirname(os.path.abspath(__file__))); G = "http://127.0.0.1:8899/exec"; res = []; errs = []
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8872", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else "→ " + str(x)[:300], flush=True)
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]
INIT = "window.EPS_TR=1;try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',%s)}catch(e){}"
LECON = "()=>{const k=CL.find(c=>c.nom=='2GT6'),L={id:'L1',cl:k.id,d:today(),min:3,obj:'',cr:['h'],req:[],sit:[]};CF.lec=[L];CF.sea=clone(L);CF.sel=k.id;if(!S.T){CF.gps=[{id:'g1',cl:k.id,d:today(),el:k.el.slice(0,3),ts:1}];SV('saisie','mur');S.t='gr';fresh()}document.querySelectorAll('.epsg').forEach(x=>x.remove());save();render()}"
def tour(*P):
    for _ in range(3):
        for p in P: p.evaluate("(async()=>{try{await syCycle()}catch(e){}})()"); p.wait_for_timeout(700)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"])
        def tab(prof):
            c = b.new_context(service_workers="block", viewport=dict(width=1280, height=900)); c.add_init_script(INIT % ("String(Date.now()+36e5)" if prof else "'0'")); p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e)[:200])); p.goto("http://localhost:8872/eps-autonomie-numerique/escalade/"); p.wait_for_timeout(5000); return p
        e, t = tab(0), tab(1); e.evaluate(LECON); t.evaluate("()=>{S.T=true}"); t.evaluate(LECON)
        # tablette des élèves sans réseau pendant que l'enseignant attribue une tablette au groupe : son annonce ne doit pas défaire ce réglage
        tour(e, t); e.evaluate("SY.on=false"); t.evaluate("()=>{CF.gps.find(g=>g.id=='g1').tab='tabX';save()}"); tour(t)
        e.locator(".mu-nm[data-n^='Lina']").click(); e.locator(".mu-x[data-i='4'][data-h='5']").click(); e.locator(".mu-v").nth(2).click(); e.locator(".mu-go").click(); e.wait_for_timeout(200); e.locator(".su-v").nth(3).click(); e.wait_for_timeout(200); ok("élèves : Noah annoncé sur la corde 4, 6a", "Noah grimpe la corde 4, 6a violet" in e.inner_text(".mu-su"))
        e.evaluate("SY.on=true"); tour(e, t); ok("le réglage de l'enseignant sur le groupe est gardé", t.evaluate("CF.gps.find(g=>g.id=='g1').tab") == "tabX" and e.evaluate("CF.gps.find(g=>g.id=='g1').tab") == "tabX", [t.evaluate("CF.gps.find(g=>g.id=='g1').tab"), e.evaluate("CF.gps.find(g=>g.id=='g1').tab")])
        x = t.evaluate("suiDe(CF.gps.find(g=>g.id=='g1'))"); ok("rien n'est écrit dans le groupe", t.evaluate("!CF.gps.some(g=>'nx' in g)") and e.evaluate("!CF.gps.some(g=>'nx' in g)")); ok("enseignant : annonce reçue", x and x["el"] == "Noah PETIT" and x["vo"] == 4 and x["d"] == "6a", x)
        t.evaluate("()=>{S.T=true;S.t='ctl';S.cvw='v';render()}"); v = t.evaluate("(document.querySelector('.vg')||{}).innerText||''"); ok("enseignant : vignette « Noah va grimper »", "va grimper, corde 4" in v and "Noah" in v and "6a" in v and "5 dég. en 6b" in v, v)
        e.locator(".mu-nm[data-n^='Noah']").click(); e.locator(".mu-x[data-i='4'][data-h='9']").click(); ok("élèves : difficulté déjà prête", "Noah, corde 4, 6a violet, Top" in e.inner_text(".mu-go"), e.inner_text(".mu-go")); e.locator(".mu-go").click(); tour(e, t)
        t.evaluate("()=>{S.T=true;S.t='ctl';S.cvw='v';render()}"); v = t.evaluate("(document.querySelector('.vg')||{}).innerText||''"); ok("enseignant : annonce remplacée par la grimpe faite", "va grimper" not in v and "dernière grimpe" in v and "Top en 6a" in v, v); b.close()
finally: srv.terminate(); gs.terminate()
ok("aucune erreur", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
