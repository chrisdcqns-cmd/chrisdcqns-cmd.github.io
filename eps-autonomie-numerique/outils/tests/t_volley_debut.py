# 🏐 début du match sur le terrain, bilan « où ils marquent chez nous », outils visibles (01/01/2027)
#   python3 outils/tests/t_volley_debut.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); res = []; errs = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8864", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8864/eps-autonomie-numerique/volley/?vue=eleve"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:300], flush=True)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(vw, vh, url=B):
        c = b.new_context(service_workers="block", viewport=dict(width=vw, height=vh)); c.add_init_script("window.EPS_TR=1;"); g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{vw} {str(e)[:200]}")); g.goto(url); g.wait_for_timeout(4200); return c, g
    for (vw, vh) in ((1280, 800), (800, 1280), (390, 780), (844, 390)):
        o = f"{vw} × {vh}"; c, g = page(vw, vh); g.locator(".tile:has-text('Équipe 1')").first.click(); g.wait_for_timeout(300)
        g.evaluate("(()=>{const c=coC(),[x,y]=c.equipes;c.equipes.push({id:'t3',nom:'Équipe 3',el:[],jours:{},matchs:[],valid:{},rem:[]});planEditD(c,today(),p=>{p.ter={2:[x.id,y.id]}});renderCoach()})()"); g.wait_for_timeout(200); g.locator("#coach .tr-go").click(); g.wait_for_timeout(300); g.evaluate("document.getElementById('coach').scrollTop=0;CO.tab='match';renderCoach()"); g.wait_for_timeout(200)
        ok(o + " : match prévu en premier, les autres équipes ensuite", "Équipe 2" in g.locator(".vd .tile").first.inner_text() and "match prévu, terrain 2" in g.locator(".vd .tile.j").inner_text() and g.locator(".vd .tile").count() == 4, g.locator(".vd .tile").all_inner_texts())
        ok(o + " : gros boutons, rien ne déborde", g.evaluate("[...document.querySelectorAll('.vd .tile')].every(e=>e.getBoundingClientRect().height>=48&&e.scrollWidth<=e.clientWidth+1)&&document.getElementById('coach').scrollWidth<=innerWidth+1"))
        if SH: g.screenshot(path=f"{SH}vd-{vw}.png")
        g.locator(".vd .tile.j").click(); g.wait_for_timeout(200); ok(o + " : un appui, le match commence et l'équipe est notée sur place", g.locator(".vt .vt-ct").count() == 1 and g.evaluate("affOk(coC(),coT())&&curMatch(coT()).adv==='Équipe 2'"))
        if vw == 1280:
            h = g.evaluate("statsHtml_([{pts:[{w:0,k:'ad',zn:'AG'},{w:0,k:'rc',zn:'AG'},{w:0,k:'fa'},{w:1,k:'a3',z:'AD'}]}])"); ok("bilan : où ils marquent chez nous", "Où ils marquent chez nous" in h); ok("rien de plus sans zone notée", "Où ils marquent" not in g.evaluate("statsHtml_([{pts:[{w:0,k:'ad'},{w:1,k:'a3',z:'AD'}]}])"))
            g.evaluate("(()=>{const t=coT(),m=curMatch(t);m.fini=1;m.nous=0;m.eux=0;renderCoach()})()"); g.locator(".vd .tile:has-text('observe')").click(); g.wait_for_timeout(200); ok("prêter la tablette : réglage de l'observation", "Quelle équipe observe" in g.inner_text("#coach"))
            g.evaluate("OBS=null;vtSet('b')"); g.wait_for_timeout(100); ok("façon « Boutons » : le début d'avant reste", g.locator(".vd").count() == 0 and "Nouveau match" in g.inner_text("#coach"))
        c.close()
    c, g = page(1180, 800, B + "&libre=1&outils=1"); ok("la liste des outils est visible", g.evaluate("(()=>{const e=document.querySelector('#eps-outils .eo-t');if(!e)return false;const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!(t&&t.closest('#eps-outils'))})()"))
    g.locator("#eps-outils .eo-t").first.click(); g.wait_for_timeout(3500); ok("« Saisir un match » mène au terrain", g.locator("#coach .vt .vt-ct").count() == 1, g.inner_text("body")[:200]); c.close(); b.close()
srv.terminate(); ok("aucune erreur dans les pages", not errs, errs[:3]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
