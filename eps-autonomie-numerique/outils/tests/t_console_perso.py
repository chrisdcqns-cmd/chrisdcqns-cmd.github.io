# 🎨 Personnaliser la console : chaque réglage agit vraiment et reste après rechargement (04/12/2026, demande de l'enseignant)
# python3 t_console_perso.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8878", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R=[]
def ok(n,c): R.append(("✅ " if c else "❌ ")+n)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1440,"height":900})
    await c.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);try{localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}}")
    p=await c.new_page(); errs=[]; p.on("pageerror",lambda e: errs.append(str(e))); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    U="http://localhost:8878/eps-autonomie-numerique/console/"
    await p.goto(U+"#perso"); await p.wait_for_timeout(4000)
    S=lambda sel,v: p.evaluate("([s,v])=>{var e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}",[sel,v])
    C=lambda sel: p.evaluate("(s)=>{var e=document.querySelector(s);e.checked=!e.checked;e.dispatchEvent(new Event('change',{bubbles:true}))}",sel)
    await S("[data-zoom]","125"); await p.wait_for_timeout(300); ok("taille du texte 125 %", await p.evaluate("document.getElementById('pg').style.zoom")=="1.25")
    await C("[data-dense]"); ok("compact", await p.evaluate("document.body.classList.contains('dense')"))
    await p.click("[data-acc='#0B7A75']"); await p.wait_for_timeout(300); ok("couleur", (await p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--app')")).strip().lower()=="#0b7a75")
    await C("[data-min]"); await p.wait_for_timeout(300); ok("menu replié", await p.evaluate("!!localStorage.getItem('eps.console.navmin')"))
    await C("[data-min]"); await p.wait_for_timeout(300)
    await C("[data-fav='classes']"); await p.wait_for_timeout(200)
    await C("[data-card='tablettes']"); await p.wait_for_timeout(200)
    await C("[data-show='app:danse']"); await p.wait_for_timeout(300); ok("menu : Danse masquée", await p.evaluate("!document.querySelector('#menu [data-go=\"app:danse\"]')"))
    # ordre : descendre Escalade
    await p.click("[data-dn='act|app:escalade']"); await p.wait_for_timeout(300)
    ok("menu : ordre", await p.evaluate("[...document.querySelectorAll('#menu [data-go^=\"app:\"]')].map(b=>b.dataset.go).slice(0,2).join()")=="app:relais,app:escalade")
    await S("[data-home]","classes"); await p.wait_for_timeout(300)
    # rechargement : tout gardé ?
    await p.goto(U); await p.wait_for_timeout(4000)
    ok("page d'ouverture = Classes", "classes" in await p.evaluate("location.hash+document.getElementById('ttl').textContent.toLowerCase()"))
    ok("taille gardée après rechargement", await p.evaluate("document.getElementById('pg').style.zoom")=="1.25")
    ok("compact gardé", await p.evaluate("document.body.classList.contains('dense')"))
    ok("couleur gardée", (await p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--app')")).strip().lower()=="#0b7a75")
    await p.evaluate("location.hash='accueil'"); await p.wait_for_timeout(1500)
    ok("raccourci ⭐ Classes sur l'accueil", await p.evaluate("!!document.querySelector('#pg [data-go=\"classes\"], #pg .fav [data-go], #pg [data-fav-go]')") )
    ok("carte Tablettes masquée", await p.evaluate("!document.querySelector('#pg .card[data-card=\"tablettes\"]')"))
    ok("carte Partage présente", await p.evaluate("!!document.querySelector('#pg .card[data-card=\"partage\"]')"))
    # applis ouvertes : couleur / zoom ?
    await p.evaluate("location.hash='perso'"); await p.wait_for_timeout(1500)
    await p.click("[data-rst]"); await p.wait_for_timeout(800)
    ok("tout remettre par défaut", await p.evaluate("document.getElementById('pg').style.zoom")=="" and not await p.evaluate("document.body.classList.contains('dense')") and await p.evaluate("!!document.querySelector('#menu [data-go=\"app:danse\"]')"))
    ok("aucune erreur de page", not errs); print(errs[:3])
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("\n".join(R))
sys.exit(0 if all(x.startswith("✅") for x in R) else 1)
