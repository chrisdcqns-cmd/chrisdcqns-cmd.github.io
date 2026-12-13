# 🎛 Paramètres : listes en lignes avec ＋ / ✕ / ↑ ↓ (console et appli) (04/12/2026, demande de l'enseignant)
# python3 t_params_lignes.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R=[]
def ok(n,c,d=''): (print('  ->',d) if not c and d else None); R.append(("✅ " if c else "❌ ")+n)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1440,"height":900})
    await c.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);try{localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}}")
    p=await c.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e)))
    # l'appli step déclare ses paramètres
    await p.goto("http://localhost:8879/eps-autonomie-numerique/step/"); await p.wait_for_timeout(3500)
    await p.goto("http://localhost:8879/eps-autonomie-numerique/console/#params"); await p.wait_for_timeout(3000)
    await p.evaluate("(()=>{var s=document.querySelector('[data-app]');s.value='step';s.dispatchEvent(new Event('change'))})()"); await p.wait_for_timeout(800)
    await p.evaluate("(()=>{var b=document.querySelector('[data-pk=crit]');if(b)b.click()})()"); await p.wait_for_timeout(500)  # 🎯 critères : rangés à part des réglages techniques
    box='[data-pc="obs_crit"]'
    n0=await p.locator(box+" .eps-le-r").count(); ok("console : lignes affichées (%d)"%n0, n0>=3)
    ok("console : zone de texte cachée", not await p.locator(box+" textarea").is_visible())
    await p.click(box+" [data-le-a]"); await p.keyboard.type("Nouveau critère test")
    await p.click(box+" .eps-le-r >> nth=0 >> [data-le-x]")
    await p.click(box+" .eps-le-r >> nth=0 >> [data-le-d]")
    await p.click("[data-save]"); await p.wait_for_timeout(500)
    v=await p.evaluate("JSON.parse(localStorage.getItem('eps.param.v1')).items['step|obs_crit'].v")
    ok("console : enregistré (ajout, suppression, ordre)", v[-1]=="Nouveau critère test" and len(v)==n0 and "rythme" not in v[0])
    await p.wait_for_timeout(1800)
    await p.click('[data-def="obs_crit"]'); await p.wait_for_timeout(200)
    ok("console : ↺ Défaut redessine", await p.locator(box+" .eps-le-r").count()==n0 and "rythme" in await p.locator(box+" .eps-le-r input >> nth=0").input_value())
    # Entrée = nouvelle ligne
    await p.click(box+" .eps-le-r input >> nth=0"); await p.keyboard.press("End"); await p.keyboard.press("Enter")
    ok("console : Entrée ajoute une ligne", await p.locator(box+" .eps-le-r").count()==n0+1)
    # ⠿ glisser la 1re ligne sous la 3e
    v0=[await p.locator(box+" .eps-le-r input >> nth=%d"%k).input_value() for k in range(3)]
    h=await p.locator(box+" .eps-le-r >> nth=0 >> [data-le-h]").bounding_box(); r3=await p.locator(box+" .eps-le-r >> nth=2").bounding_box()
    await p.mouse.move(h["x"]+h["width"]/2,h["y"]+h["height"]/2); await p.mouse.down(); await p.mouse.move(h["x"]+h["width"]/2,r3["y"]+r3["height"]*0.8,steps=8); await p.mouse.up(); await p.wait_for_timeout(200)
    v1=[await p.locator(box+" .eps-le-r input >> nth=%d"%k).input_value() for k in range(3)]
    ok("⠿ glisser pour ranger", v1==[v0[1],v0[2],v0[0]], (v0,v1))
    ok("compteur d'éléments", (await p.locator(box+" .eps-le-c").inner_text()).startswith(str(await p.locator(box+" .eps-le-r").count()-1)) or (await p.locator(box+" .eps-le-c").inner_text()).startswith(str(await p.locator(box+" .eps-le-r").count())))
    # ↩ bandeau « Annuler » après ✕
    await p.evaluate("document.getElementById('eps-undo')&&document.getElementById('eps-undo').remove()")
    vals=[await p.locator(box+" .eps-le-r input >> nth=%d"%k).input_value() for k in range(await p.locator(box+" .eps-le-r").count())]; ix=[k for k,v in enumerate(vals) if v.strip()][0]
    nb=len(vals); first=vals[ix]
    await p.click(box+" .eps-le-r >> nth=%d >> [data-le-x]"%ix); await p.wait_for_timeout(200)
    ok("bandeau « ↩ Annuler » après ✕", await p.locator("#eps-undo").is_visible())
    await p.click("#eps-undo button"); await p.wait_for_timeout(200)
    n2=await p.locator(box+" .eps-le-r").count(); f2=await p.locator(box+" .eps-le-r input >> nth=%d"%ix).input_value()
    ok("↩ Annuler remet la ligne à sa place", n2==nb and f2==first, (nb,n2,first,f2))
    # ↩ Annuler mes changements
    await p.click(box+" [data-le-a]"); await p.click("[data-undo]"); await p.wait_for_timeout(300)
    ok("console : ↩ Annuler reprend la liste enregistrée", await p.locator(box+" .eps-le-r").count()==n0)
    # liste fixe (escalade)
    await p.goto("http://localhost:8879/eps-autonomie-numerique/escalade/"); await p.wait_for_timeout(3500)
    await p.goto("http://localhost:8879/eps-autonomie-numerique/console/#params"); await p.wait_for_timeout(2500)
    await p.evaluate("(()=>{var s=document.querySelector('[data-app]');s.value='escalade';s.dispatchEvent(new Event('change'))})()"); await p.wait_for_timeout(800)
    fb='[data-pc="crit"]'
    ok("liste fixe : 8 lignes sans ✕ ni ＋", await p.locator(fb+" .eps-le-r").count()==8 and await p.locator(fb+" [data-le-x],"+fb+" [data-le-a]").count()==0)
    # dans une appli (tablette) : 🎛 Paramètres
    await p.goto("http://localhost:8879/eps-autonomie-numerique/step/"); await p.wait_for_timeout(3500)
    await p.evaluate("EPST.cur&&EPST.cur.params?EPST.cur.params():0")
    await p.wait_for_timeout(500)
    if not await p.locator(box).count():
      try:
        await p.locator(".epst-nav [data-t='reg']").first.dispatch_event("click"); await p.wait_for_timeout(800)
        await p.click(".epst-card:has-text('Paramètres')"); await p.wait_for_timeout(800)
      except Exception as e: print("nav", e)
    ok("appli : lignes ＋ / ✕", await p.locator(box+" .eps-le-r").count()>=3 and await p.locator(box+" [data-le-a]").count()==1)
    await p.fill("[data-pq]", "critères"); await p.wait_for_timeout(300)
    ok("appli : la recherche propose les autres applis (lien direct vers le réglage)", await p.locator("[data-pqm] a[href*='escalade/?ouvrir=param&q=']").count()==1)
    await p.screenshot(path="/tmp/cap/le_app.png")
    ok("aucune erreur", not errs); print(errs[:3])
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("\n".join(R))
sys.exit(0 if all(x.startswith("✅") for x in R) else 1)
