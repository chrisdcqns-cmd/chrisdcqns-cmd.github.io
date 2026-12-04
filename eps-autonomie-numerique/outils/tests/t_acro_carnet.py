# Acrosport sur tablette (02/12/2026, demandes de l'enseignant) : ☆ favoris + ⭐ Mon carnet (degré de réussite), tapis à l'échelle, liaisons repliées, sans kimono,
# frise des étapes non cliquable, ⌂ Accueil sans rechargement, espace enseignant jamais sous la barre d'un groupe. Faux script.
# python3 t_acro_carnet.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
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
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800},is_mobile=True,has_touch=True,device_scale_factor=1); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
    out=[]
    def ok(t,c_,d=""): out.append((t,bool(c_),d))
    p=await c.new_page(); errs=[]; p.on("pageerror",lambda x: errs.append(str(x)[:200]))
    await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
    await p.click(".epsg button:has-text(\"2GT1 TEST\")"); await p.wait_for_timeout(2500)
    await p.screenshot(path="/tmp/acro_carnet_a0_home.png")
    await p.evaluate("(function(){G=groups.g1;openApp()})()"); await p.wait_for_timeout(2000)
    await p.screenshot(path="/tmp/acro_carnet_a1_groupe.png")
    await p.screenshot(path="/tmp/acro_carnet_u_videos.png")
    await p.evaluate("document.querySelector('.fig [data-fav]').click()"); await p.wait_for_timeout(300)
    ok("☆ : trois choix (M'intéresse, Je la réalise, Je la maîtrise)", await p.evaluate("document.querySelectorAll('.favPick [data-fp]').length")==3)
    await p.evaluate("document.querySelector('.favPick [data-fp=\"1\"]').click()"); await p.wait_for_timeout(300)
    await p.evaluate("document.querySelectorAll('.fig [data-fav]')[3].click()"); await p.wait_for_timeout(300); await p.evaluate("document.querySelector('.favPick [data-fp=\"2\"]').click()"); await p.wait_for_timeout(400)
    fv=await p.evaluate("Object.values(G.favs||{}).filter(o=>o.on).map(o=>o.d).sort().join()"); ok("☆ : la figure est dans les favoris avec le choix fait, sans ouvrir la fiche", fv=="1,2" and not await p.evaluate("!!document.querySelector('.detail')"), fv)
    await p.click(".tab[data-tab=carnet]"); await p.wait_for_timeout(600)
    await p.evaluate("document.querySelector('.carnetI [data-cd=\"3\"]').click()"); await p.wait_for_timeout(400); await p.screenshot(path="/tmp/acro_carnet_u_carnet.png")
    ok("⭐ Mes favoris : choix modifié", await p.evaluate("Object.values(G.favs).some(function(o){return o.d===3})") and await p.evaluate("document.querySelectorAll('.carnetI').length")==2)
    await p.evaluate("document.querySelector('[data-cf=\"3\"]').click()"); await p.wait_for_timeout(300)
    ok("⭐ Mes favoris : filtre « Je la maîtrise »", await p.evaluate("document.querySelectorAll('.carnetI').length")==1)
    await p.evaluate("document.querySelector('[data-cf=\"0\"]').click()"); await p.wait_for_timeout(200)
    await p.click(".tab[data-tab=routine]"); await p.wait_for_timeout(1000)
    await p.evaluate("document.getElementById('dojoWrap').scrollIntoView()"); await p.wait_for_timeout(800); await p.screenshot(path="/tmp/acro_carnet_u_tapis.png")
    r=await p.evaluate("[document.querySelector('#dojo').getBoundingClientRect().bottom, innerHeight, document.querySelectorAll('.dojoTools [data-link]').length, /🥋/.test(document.querySelector('#dojoWrap h2').textContent)]")
    ok("tapis : tient dans l'écran, liaisons dans une liste à part, sans kimono", r[0]<=r[1] and r[2]==0 and not r[3], r)
    await p.evaluate("document.querySelector('[data-lpick]').click()"); await p.wait_for_timeout(300)
    n=await p.evaluate("document.querySelectorAll('.lkGrid [data-link]').length"); await p.evaluate("document.querySelector('.lkGrid [data-link]').click()"); await p.wait_for_timeout(300)
    ok("➕ Choisir une liaison : liste, puis la liaison est posée", n>=9 and await p.evaluate("!document.querySelector('.lkGrid')"), n)
    ok("barre des étapes = frise, aucun bouton", await p.evaluate("document.querySelectorAll('#stepBar button').length")==0 and await p.evaluate("document.querySelectorAll('#stepBar .stp').length")==5)
    t0=await p.evaluate("performance.now()"); await p.click("#eps-home"); await p.wait_for_selector(".epsg",timeout=5000)
    ms=await p.evaluate("performance.now()")-t0; ok("⌂ Accueil élève : « Choisis ta classe » sans recharger la page", ms<1500 and await p.evaluate("performance.now()")>t0, round(ms))
    await p.evaluate("localStorage.setItem('eps.teach.until',String(Date.now()+3600e3))"); await p.reload(); await p.wait_for_timeout(6000)
    await p.evaluate("(function(){G=groups.g1;openApp()})()"); await p.wait_for_timeout(2500); await p.screenshot(path="/tmp/acro_carnet_u_ens_grp.png")
    ok("enseignant qui ouvre un groupe : pas d'espace enseignant sous la barre du groupe", await p.evaluate("!document.documentElement.classList.contains('epst-on')"))
    await p.click("#backHome"); await p.wait_for_timeout(2500); await p.screenshot(path="/tmp/acro_carnet_u_ens_ret.png")
    ok("👥 depuis le groupe : retour à l'espace enseignant", await p.evaluate("[(document.querySelector('.epst-nav button.on')||{dataset:{}}).dataset.t, document.documentElement.classList.contains('epst-on')]")==["seq",True])
    await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
