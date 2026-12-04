# Acrosport sur téléphone (02/12/2026, remarques de l'enseignant) : bandeau du groupe réduit en défilant, ⚙ = réglages du groupe (changer le mot de passe,
# plus de mot de passe enseignant), code enseignant tapé depuis un groupe → espace enseignant propre sur Séquence. Faux script (rien n'est envoyé).
# python3 t_acro_tel.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8878", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
G={"g1":{"id":"g1","classe":CL,"name":"Groupe 1","members":NOMS[:3],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[]},"sessions":[],"online":{"classe":CL,"nom":"Groupe 1"},"token":"tk"}}
SEED = ("try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
 "localStorage.setItem('acro.groups.v1',JSON.stringify(" + json.dumps(G) + "));"
 "(function(){let h=5381;for(const ch of 'relais:1234')h=((h<<5)+h+ch.charCodeAt(0))|0;localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(String(h)))})();}catch(e){}")
CALLS=[]
async def faux(route):
    b={}
    try: b=json.loads(route.request.post_data or "{}")
    except Exception: pass
    CALLS.append(b)
    r={"ok":True,"groups":[],"classes":[CL],"students":[]}
    if b.get("action")=="changePassword":
        r={"ok":True,"token":"tk2"} if b.get("password")=="1357" else {"ok":False,"error":"Ancien mot de passe incorrect"}
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(r), headers={"Access-Control-Allow-Origin":"*"})
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=2); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
    out=[]
    def ok(t,c_,d=""): out.append((t,bool(c_),d))
    p=await c.new_page(); errs=[]; p.on("pageerror",lambda x: errs.append(str(x)[:200]))
    await p.goto("http://localhost:8878/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
    await p.click(".epsg button:has-text(\"2GT1 TEST\")"); await p.wait_for_timeout(2500)
    await p.screenshot(path="/tmp/acro_tel_a0_home.png")
    await p.evaluate("(function(){G=groups.g1;openApp()})()"); await p.wait_for_timeout(2000)
    await p.screenshot(path="/tmp/acro_tel_a1_groupe.png")
    h0=await p.evaluate("document.querySelector('#app header').getBoundingClientRect().height")
    await p.evaluate("window.scrollTo(0,600)"); await p.wait_for_timeout(600); await p.screenshot(path="/tmp/acro_tel_a2_scroll.png")
    h1=await p.evaluate("document.querySelector('#app header').getBoundingClientRect().height")
    ok("bandeau du groupe réduit en défilant (téléphone)", h1 <= 130 and h0 > h1, (h0,h1))
    await p.evaluate("window.scrollTo(0,0)"); await p.wait_for_timeout(500)
    ok("bandeau complet revenu en haut de page", await p.evaluate("!document.querySelector('#app header').classList.contains('cmp')"))
    await p.click("#profBtn"); await p.wait_for_timeout(800); await p.screenshot(path="/tmp/acro_tel_a3_roue.png")
    rt=await p.evaluate("(document.querySelector('.modal .sheet')||{}).innerText||''")
    ok("⚙ = réglages du groupe, sans mot de passe enseignant", "RÉGLAGES DU GROUPE" in rt.upper() and "Changer le mot de passe" in rt and not await p.evaluate("!!document.querySelector('.epp')"), rt[:120])
    async def tape(code):
        await p.wait_for_selector(".epp",timeout=5000)
        await p.evaluate("""(function(c){var P=document.querySelector('.epp');function k(t){var b=[].filter.call(P.querySelectorAll('button'),function(x){return x.innerText.trim()===t})[0];if(b)b.click();return !!b}
          if(/[a-z]/i.test(c)){k('ABC')}
          for(var i=0;i<c.length;i++){k(c[i])||k(c[i].toUpperCase())}
          var ok=[].filter.call(P.querySelectorAll('button'),function(x){return /✓|Valider|OK/.test(x.innerText)})[0];if(ok)ok.click()})('"""+code+"""')"""); await p.wait_for_timeout(500)
    await p.click("#gsPw"); await tape("1357"); await p.screenshot(path="/tmp/acro_tel_a5_pin.png"); await tape("2468"); await tape("2468"); await p.wait_for_timeout(1500)
    cp=[c for c in CALLS if c.get("action")=="changePassword"]; tk=await p.evaluate("groups.g1.token")
    ok("mot de passe du groupe changé (ancien + nouveau deux fois), nouveau jeton gardé", cp and cp[-1].get("password")=="1357" and cp[-1].get("newPassword")=="2468" and tk=="tk2", (cp, tk))
    # entrée enseignant depuis le groupe (appui long sur le logo → openProf)
    await p.evaluate("(function(){openProf();return 0})()"); await tape("1234"); await p.wait_for_timeout(3000); await p.screenshot(path="/tmp/acro_tel_a4_ens.png")
    r=await p.evaluate("[document.getElementById('app').classList.contains('hidden'), (document.querySelector('.epst-nav button.on')||{dataset:{}}).dataset.t, !!document.querySelector('.modal'), String(G)]")
    ok("code enseignant depuis un groupe : groupe refermé, espace enseignant sur 📅 Séquence, pas de vieille fenêtre par-dessus", r==[True,"seq",False,"null"], r)
    await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
