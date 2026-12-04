# ↕ Glisser une leçon dans une séquence (eps-lecons.js : seqMove, dndBind) : liste, atelier, tactile.
# python3 t_glisser_lecons.py <racine du dépôt>
import sys, subprocess, time
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8848", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
from playwright.sync_api import sync_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
SEED="""(()=>{try{localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));const it={};
[['A1','Séquence 1','1','Voies faciles'],['A2','Séquence 1','2','Moulinette'],['A3','Séquence 1','3','Assurage'],['B1','Séquence 2','1','Tête'],['C1','','','Leçon seule']].forEach(([id,seq,num,t])=>it[id]={id,seq,num,titre:t,statut:'valide',sits:[],u:1,cr:1});
if(!localStorage.getItem('eps.lecons.escalade.v1'))localStorage.setItem('eps.lecons.escalade.v1',JSON.stringify({items:it,pend:{},since:0}))}catch(e){}})()"""
def state(pg): return pg.evaluate("()=>{const V=JSON.parse(localStorage.getItem('eps.lecons.escalade.v1')).items;return Object.values(V).filter(x=>!x.del).map(x=>x.id+':'+(x.seq||'-')+'#'+x.num).sort().join(' ')}")
def drag(pg, src, dst, pos="center", touch=False):
    a=pg.locator(src).first.bounding_box(); b=pg.locator(dst).first.bounding_box()
    x0,y0=a["x"]+a["width"]/2,a["y"]+a["height"]/2
    x1=b["x"]+b["width"]/2; y1=b["y"]+(b["height"]*0.25 if pos=="top" else b["height"]*0.75 if pos=="bottom" else b["height"]/2)
    pg.mouse.move(x0,y0); pg.mouse.down()
    for i in range(1,11): pg.mouse.move(x0+(x1-x0)*i/10,y0+(y1-y0)*i/10); pg.wait_for_timeout(20)
    pg.mouse.up(); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch()
    for W,mode in [(1000,"liste"),(1400,"atelier")]:
        c=b.new_context(viewport={"width":W,"height":900}); pg=c.new_page(); pg.add_init_script(SEED); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto("http://localhost:8848/eps-autonomie-numerique/escalade/"); pg.wait_for_timeout(1500)
        pg.evaluate("EPSLC.open('lec')"); pg.wait_for_timeout(600)
        if mode=="atelier":
            pg.locator('[data-id="A1"]').first.click(); pg.wait_for_timeout(500)
            G='.lc-st-l [data-dnd-l="%s"] .lc-grip'; S='.lc-st-l [data-dnd-s="%s"] .lc-st-h'; L='.lc-st-l [data-dnd-l="%s"]'
        else:
            G='[data-dnd-l="%s"] .lc-grip'; S='[data-dnd-s="%s"] h3'; L='[data-dnd-l="%s"]'
        print("==",mode,"poignées:",pg.locator(".lc-grip").count())
        print(" départ :",state(pg))
        drag(pg,G%"A2",S%"Séquence 2"); print(" A2 → titre Séquence 2 :",state(pg))
        drag(pg,G%"C1",L%"A1","top"); print(" C1 → avant A1 :",state(pg))
        drag(pg,G%"A3",L%"B1","bottom"); print(" A3 → après B1 :",state(pg))
        # nouvelle séquence
        pg.once("dialog",lambda d:d.accept("Séquence 3"))
        a=pg.locator(G%"B1").first.bounding_box(); pg.mouse.move(a["x"]+5,a["y"]+5); pg.mouse.down(); pg.mouse.move(a["x"]+20,a["y"]+30); pg.wait_for_timeout(100)
        nb=pg.locator("[data-dnd-new]").first.bounding_box(); pg.mouse.move(nb["x"]+50,nb["y"]+10,steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
        print(" B1 → nouvelle Séquence 3 :",state(pg))
        # un simple appui ouvre toujours la fiche
        if mode=="liste": pg.locator('[data-id="A1"] .t').first.click(); pg.wait_for_timeout(300); print(" appui simple ouvre la fiche :", pg.evaluate("!!document.querySelector('[data-ok],[data-del]')"))
        print(" erreurs:",errs); c.close()
    # tactile : poignée au doigt
    c=b.new_context(viewport={"width":900,"height":1100},has_touch=True,is_mobile=True); pg=c.new_page(); pg.add_init_script(SEED)
    pg.goto("http://localhost:8848/eps-autonomie-numerique/escalade/"); pg.wait_for_timeout(1500); pg.evaluate("EPSLC.open('lec')"); pg.wait_for_timeout(600)
    cdp=c.new_cdp_session(pg)
    a=pg.locator('[data-dnd-l="A1"] .lc-grip').bounding_box(); t=pg.locator('[data-dnd-s="Séquence 2"] h3').bounding_box()
    x0,y0=a["x"]+a["width"]/2,a["y"]+a["height"]/2; x1,y1=t["x"]+40,t["y"]+t["height"]/2
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x0,"y":y0}]})
    for i in range(1,13): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x0+(x1-x0)*i/12,"y":y0+(y1-y0)*i/12}]}); pg.wait_for_timeout(25)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]}); pg.wait_for_timeout(400)
    print("== tactile A1 → Séquence 2 :",state(pg)); b.close()

srv.terminate()
