# Acrosport sur tablette, suite (02/12/2026 soir) : bandeau qui ne clignote plus en défilant lentement, curseur seulement sur le tapis et sans décaler
# les bandeaux, ✋ et ⌂ de même taille, frise des étapes sans glissement, ⭐ favoris depuis la fiche, 👁 vue élève « mode libre ». Faux script.
# python3 t_acro_tablette2.py <racine du dépôt>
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
    b=await pw.chromium.launch(args=["--no-sandbox"]); out=[]; errs=[]
    def ok(t,c_,d=""): out.append((t,bool(c_),d))
    for W,H in ((1280,800),(1024,768),(800,1280),(768,1024)):
      c=await b.new_context(service_workers="block",viewport={"width":W,"height":H},is_mobile=True,has_touch=True); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
      p=await c.new_page(); p.on("pageerror",lambda x: errs.append(str(x)[:200]))
      await p.goto("http://localhost:8878/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(4500)
      await p.click(".epsg button:has-text(\"2GT1 TEST\")"); await p.wait_for_timeout(2000)
      await p.evaluate("(function(){G=groups.g1;openApp()})()"); await p.wait_for_timeout(1500)
      sb=await p.evaluate("[document.getElementById('stepBar').scrollWidth,document.getElementById('stepBar').clientWidth]")
      ok(f"{W}×{H} : frise des étapes sans glissement sur le côté", sb[0]<=sb[1]+1, sb)
      await p.wait_for_timeout(2500); hh=await p.evaluate("['eps-callb','eps-home'].map(i=>{const e=document.getElementById(i);return e?[e.offsetHeight,(e.closest('header')||{}).tagName||e.parentNode.id]:null})")
      ok(f"{W}×{H} : ✋ et ⌂ de la même hauteur", hh[0] and hh[1] and hh[0][0]==hh[1][0], hh)
      for tab in ("videos","routine"):
        await p.click(f".tab[data-tab={tab}]"); await p.wait_for_timeout(900); await p.evaluate("acroCmpReset();scrollTo(0,0)"); await p.wait_for_timeout(300)
        seq=[]
        for i in range(30):
          await p.mouse.wheel(0,12); await p.wait_for_timeout(90)
          seq.append(await p.evaluate("[Math.round(scrollY),document.querySelector('#app header').classList.contains('cmp')?1:0]"))
        flips=sum(1 for a,bb in zip(seq,seq[1:]) if a[1]!=bb[1]); back=sum(1 for a,bb in zip(seq,seq[1:]) if bb[0]<a[0]-2)
        ok(f"{W}×{H} {tab} : défilement lent, le bandeau ne clignote pas", flips<=1 and back==0, seq)
      await p.click(".tab[data-tab=videos]"); await p.wait_for_timeout(1200)
      r=await p.evaluate("[getComputedStyle(document.getElementById('scrollRail')).display, document.body.classList.contains('hasRail')]")
      ok(f"{W}×{H} : Vidéothèque (après le tapis) : pas de curseur", r==["none",False], r)
      await p.click(".tab[data-tab=routine]"); await p.wait_for_timeout(1200)
      w1=await p.evaluate("[document.querySelector('#app header').getBoundingClientRect().width, getComputedStyle(document.getElementById('scrollRail')).display]")
      ok(f"{W}×{H} : sur le tapis, le curseur ne décale pas le bandeau", abs(w1[0]-W)<1, w1)
      if W==1280:
        await p.click(".tab[data-tab=videos]"); await p.wait_for_timeout(800)
        await p.evaluate("document.querySelector('.fig').click()"); await p.wait_for_timeout(600)
        ok("fiche de la figure : ⭐ trois choix", await p.evaluate("document.querySelectorAll('.detFav [data-df]').length")==3)
        await p.evaluate("document.querySelector('.detFav [data-df=\"3\"]').click()"); await p.wait_for_timeout(300)
        ok("fiche : « Je la maîtrise » enregistré, le ☆ de la carte change", await p.evaluate("Object.values(G.favs).some(o=>o.on&&o.d===3)") and await p.evaluate("document.querySelector('.fig [data-fav]').textContent")=="🏆")
        await p.screenshot(path="/tmp/acro2_fiche.png")
      await c.close()
    # 👁 vue élève : mode libre
    c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await c.add_init_script(SEED+"localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));"); await c.route("**/script.google.com/**", faux)
    p=await c.new_page(); await p.goto("http://localhost:8878/eps-autonomie-numerique/escalade/"); await p.wait_for_timeout(5000)
    await p.evaluate("EPST.cur.go('vue')"); await p.wait_for_timeout(6000)
    # 13/12/2026 : dans la barre unique, les choix de la vue élève sont dans le menu 👁 (« Avec la leçon », « Mode libre », « 🧩 Outils à manipuler »)
    await p.click("[data-1vue]"); await p.wait_for_timeout(500)
    M=await p.evaluate("[...document.querySelectorAll('button,[role=menuitem],li,a')].filter(e=>e.offsetParent&&/Avec la leçon|Mode libre|Outils à manipuler/.test(e.innerText||'')&&e.children.length<3).map(e=>e.innerText.trim())")
    ok("👁 Vue élève : choix « Avec la leçon » / « Mode libre » / « Outils à manipuler »", any("Avec la leçon" in x for x in M) and any("Mode libre" in x for x in M) and any("Outils" in x for x in M), M)
    await p.screenshot(path="/tmp/acro2_vue_lecon.png")
    await p.evaluate("[...document.querySelectorAll('button,[role=menuitem],li,a')].filter(e=>e.offsetParent&&/Mode libre/.test(e.innerText||'')&&e.children.length<3).pop().click()"); await p.wait_for_timeout(6000)
    fr=await p.evaluate("document.querySelector('.epst-vue iframe').src")
    lib=await p.frame_locator(".epst-vue iframe").locator("body").evaluate("()=>[!!window.EPS_VUE_LIBRE, !!document.querySelector('#lc-st:not([style*=\"none\"]), .lc-chip:not([style*=\"none\"])')]")
    await p.screenshot(path="/tmp/acro2_vue_libre.png")
    ok("👁 Mode libre : vue élève sans leçon simulée", "libre=1" in fr and lib[0] and not lib[1], [fr,lib])
    await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
