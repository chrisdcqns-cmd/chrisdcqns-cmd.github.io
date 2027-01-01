# 🎬 Gestes en 3D et jeux (01/01/2027, eps-gestes.js) : chaque appli propose ses gestes (Choisis ta classe, 🧩 Outils, fiches techniques), la page s'ouvre, se ferme, revient sans réseau ; jeux de volley et de badminton
#   python3 outils/tests/t_gestes3d.py <racine du site> [appli,appli]      SHOTS=dossier/ pour garder les écrans
import asyncio, sys, subprocess, time, os, json, hashlib
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); D = ROOT + "/eps-autonomie-numerique/"
APPS = sys.argv[2].split(",") if len(sys.argv) > 2 else "volley badminton handball basket tennistable escalade relais danse step natation co-eval acrosport".split()
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8876", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8876/eps-autonomie-numerique/"; res = []; errs = []
LST = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}))}catch(e){}"
PRET = "self.pret&&document.getElementById('etat').hidden"
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:300], flush=True)
async def cadre(p, bout):
    for _ in range(100):
        f = next((f for f in p.frames if bout in f.url), None)
        if f: return f
        await p.wait_for_timeout(100)
async def main():
    # fichiers : chaque geste annoncé existe, avec la bonne empreinte
    import glob
    for f in sorted(glob.glob(D + "gestes3d/gestes/*.json")):
        J = json.load(open(f, encoding="utf-8")); bad = [k for k, v in J["v"].items() if not os.path.exists(D + "gestes3d/gestes/" + k + ".bin") or hashlib.sha256(open(D + "gestes3d/gestes/" + k + ".bin", "rb").read()).hexdigest()[:8] != v]
        ok("fichiers " + os.path.basename(f), not bad and all(st + "/" + n in J["v"] for st in "ar" if st in J for n in J[st]["tailles"]), bad)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for i, a in enumerate(APPS):
            NOM = "Pyramides en 3D" if a == "acrosport" else "Gestes en 3D"
            vw, vh = [(800, 1100), (1180, 740), (390, 780)][i % 3]
            c = await b.new_context(service_workers="block", viewport={"width": vw, "height": vh}); await c.add_init_script(LST); p = await c.new_page()
            p.on("pageerror", lambda x, a=a: "Wake Lock" in str(x) or errs.append(a + " " + str(x)[:300])); p.on("response", lambda r: r.status == 404 and ("3d" in r.url or "/jeu/" in r.url) and errs.append("404 " + r.url))
            await p.goto(B + a + "/"); await p.wait_for_timeout(3000)
            carte = p.locator(f"button:has-text('{NOM}'),a:has-text('{NOM}'),[onclick]:has-text('{NOM}')").first
            vu = await carte.count() and await carte.is_visible(); ok(a + " : « Gestes en 3D » sur « Choisis ta classe »", bool(vu) == (a != "co-eval")) # CO Course a son propre accueil : 🧩 Outils et fiches techniques
            if SH: await p.screenshot(path=f"{SH}g3-{a}-classe.png")
            if vu: await carte.click()
            else: await p.evaluate("EPSG3.ouvrir('',true)")
            f = await cadre(p, "gestes3d/?s="); ok(a + " : la fenêtre s'ouvre en plein écran", f and await p.evaluate("(()=>{const r=document.querySelector('#eps-g3d').getBoundingClientRect(),e=document.elementFromPoint(innerWidth/2,innerHeight/2);return r.width===innerWidth&&r.height===innerHeight&&!!e.closest('#eps-g3d')})()"))
            await f.wait_for_function(PRET, timeout=120000); await p.wait_for_timeout(1200)
            ok(a + " : un geste est affiché, pas de débordement, jeu caché aux élèves", await f.evaluate("document.querySelectorAll('#choix button').length>=1&&document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('jouer').hidden"))
            if SH: await p.screenshot(path=f"{SH}g3-{a}-geste.png")
            await f.locator("#quitte").click(); await p.wait_for_timeout(300); ok(a + " : « ← Retour » ferme la fenêtre", await p.locator("#eps-g3d").count() == 0)
            T = await p.evaluate("Promise.resolve(window.EPSBQ||new Promise(r=>{const s=document.createElement('script');s.src='../eps-banque.js';s.onload=()=>r(window.EPSBQ);document.head.appendChild(s)})).then(B=>{let L=[];try{L=(window.epsTech?epsTech():[])||[]}catch(e){}const C={volley:'vol',badminton:'bad',handball:'hb',basket:'bk',tennistable:'tt',escalade:'esc',relais:'rel',danse:'dan',step:'step',natation:'nat','co-eval':'ori'}['%s'];L=L.concat(B.TECH[C]||[]);return L.map(f=>[f.t,window.EPSG3?EPSG3.geste(f.t):''])})" % a)
            J = json.load(open(D + "gestes3d/gestes/%s.json" % {"co-eval": "orientation"}.get(a, a), encoding="utf-8")); ids = {s["id"] for s in J["a"]["scenes"]}; vis = [x for x in T if x[1]]
            ok(a + " : fiches techniques avec un geste (%d sur %d), gestes connus" % (len(vis), len(T)), all(x[1] in ids for x in vis), vis); print("   sans geste :", ", ".join(x[0] for x in T if not x[1])[:300])
            if vis:
                await p.evaluate("t=>{const d=document.createElement('div');d.id='essai3d';d.style.cssText='position:fixed;left:0;top:0;width:300px;z-index:2147483100;background:#fff';d.innerHTML=EPSG3.btn(t);document.body.appendChild(d)}", vis[-1][0]); await p.locator("#essai3d button").click(); f = await cadre(p, "gestes3d/?s="); await f.wait_for_function(PRET, timeout=120000)
                ok(a + " : « Voir en 3D » ouvre le bon geste", ("#" + vis[-1][1]) in f.url, f.url); await p.evaluate("document.querySelector('#eps-g3d [data-x]').click();document.getElementById('essai3d').remove()"); ok(a + " : le geste retour de la tablette ferme", await p.locator("#eps-g3d").count() == 0)
            await p.evaluate("epsOutilsOpen()"); await p.wait_for_timeout(300); t = await p.inner_text("#eps-outils"); ok(a + " : dans 🧩 Outils", NOM in t and (("À toi de jouer" in t) == (a in ("volley", "badminton"))), t[-200:])
            if a == "acrosport":   # la fiche d'une figure ouvre sa pyramide ; figure sans 3D : pas de bouton
                await p.evaluate("epsOutilsOpen&&document.querySelector('#eps-outils')&&document.querySelector('#eps-outils').remove()"); await p.evaluate("openDetail(byId['duo-horiz-A2'])"); await p.wait_for_timeout(400); bo = p.locator("#modalRoot [data-g3d]"); await bo.scroll_into_view_if_needed()
                if SH: await p.screenshot(path=f"{SH}g3-acrosport-fiche.png")
                await bo.click(); f = await cadre(p, "#duo-horiz-A2"); await f.wait_for_function(PRET, timeout=120000); await p.wait_for_timeout(800); ok("acrosport : la fiche d'une figure ouvre sa pyramide", "Quatre" in await f.inner_text("#h") or "A2" in await f.inner_text("#h"))
                await f.locator("#voir").click(); await f.wait_for_function("document.querySelector('#origine video').videoWidth>0", timeout=30000); ok("acrosport : la vidéo d'origine s'ouvre à côté", True)
                if SH: await p.screenshot(path=f"{SH}g3-acrosport-video.png")
                await p.evaluate("EPSG3.fermer();closeModal();openDetail(FIGS.find(f=>f.f==='quatuor'))"); await p.wait_for_timeout(300); ok("acrosport : pas de bouton quand la figure n'a pas de 3D", await p.locator("#modalRoot [data-g3d]").count() == 0)
            if a in ("volley", "badminton"):
                await p.locator("#eps-outils .eo-t:has-text('À toi de jouer')").dispatch_event("click"); f = await cadre(p, a + "/jeu/index.html"); await f.wait_for_function("document.querySelector('#joueur .rt')&&!document.querySelector('#joueur').hidden&&document.getElementById('etat').hidden", timeout=120000); await p.wait_for_timeout(1500)
                if SH: await p.screenshot(path=f"{SH}g3-{a}-jeu.png")
                ok(a + " : le jeu s'ouvre, tous ses fichiers ont une empreinte", await f.evaluate("performance.getEntriesByType('resource').filter(r=>/\\/jeu\\/.*\\.(bin|glb|json)/.test(r.name)).every(r=>r.name.includes('?v='))")); await f.locator("#joueur .rt").click(); await p.wait_for_timeout(300); ok(a + " : « ← Retour » ferme le jeu", await p.locator("#eps-g3d").count() == 0)
            await c.close()
        # autres outils en plein écran : cible 3D (Biathlon), compteur à la caméra (Cross-training, fausse caméra : le moteur se charge et répond)
        for a, nom in (("biathlon", "La cible en 3D"), ("crosstraining", "Compte mes répétitions")):
            b2 = await pw.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]); c = await b2.new_context(service_workers="block", viewport={"width": 800, "height": 1100}, permissions=["camera"]); await c.add_init_script(LST); p = await c.new_page(); p.on("pageerror", lambda x, a=a: "Wake Lock" in str(x) or errs.append(a + " " + str(x)[:300]))
            await p.goto(B + a + "/"); await p.wait_for_timeout(3000); await p.evaluate("epsOutilsOpen()"); await p.locator("#eps-outils .eo-t:has-text('%s')" % nom).dispatch_event("click"); f = await cadre(p, "cible3d/" if a == "biathlon" else "reps/"); await f.wait_for_selector("#retour")
            if a == "crosstraining": await f.locator("#ouvrir").click(); await f.wait_for_function("/Je ne te vois pas/.test(document.getElementById('mot').innerText)", timeout=90000); await f.evaluate("document.getElementById('fin').click()"); await p.wait_for_timeout(600)
            await f.evaluate("document.getElementById('retour').click()"); await p.wait_for_timeout(300); ok(a + " : « " + nom + " » s'ouvre et se ferme, pas de carte « Gestes en 3D »", await p.locator("#eps-g3d").count() == 0 and await p.locator("text=Gestes en 3D").count() == 0); await b2.close()
        # sans réseau : un geste déjà vu se rouvre ; « Garder ce sport » enregistre tout le sport
        c = await b.new_context(viewport={"width": 1180, "height": 740}); await c.add_init_script(LST); p = await c.new_page(); await p.goto(B); await p.wait_for_function("navigator.serviceWorker.controller", timeout=60000); await p.wait_for_function("caches.keys().then(async K=>{for(const k of K)if(k.startsWith('eps-core')){const c=await caches.open(k);if(await c.match('/eps-autonomie-numerique/gestes3d/',{ignoreSearch:true})&&await c.match('/eps-autonomie-numerique/vendor/three/three.module.min.js',{ignoreSearch:true}))return true}return false})", timeout=90000); await p.wait_for_timeout(3000)
        U = B + "gestes3d/?s=orientation"; await p.goto(U); await p.wait_for_function(PRET, timeout=120000); await p.wait_for_function("!document.getElementById('garder').hidden", timeout=20000); n = await p.inner_text("#garder"); await p.locator("#garder").click(); await p.wait_for_function("/Gardé/.test(document.getElementById('garder').textContent)", timeout=90000); ok("« %s » puis gardé" % n, True)
        await c.set_offline(True); srv.terminate(); await p.wait_for_timeout(500); g = J3 = json.load(open(D + "gestes3d/gestes/orientation.json", encoding="utf-8"))["a"]["scenes"]
        for s in (g[0]["id"], g[-1]["id"]): await p.goto("about:blank"); await p.goto(U + "#" + s); await p.wait_for_function(PRET, timeout=120000); ok("sans réseau : " + s, await p.evaluate("document.getElementById('h').textContent.length>3"))
        await b.close()
    for e in errs: print("ERREUR", e)
    print("%d / %d" % (sum(res), len(res)), "erreurs", len(errs)); sys.exit(0 if all(res) and not errs else 1)
try: asyncio.run(main())
finally: srv.terminate()
