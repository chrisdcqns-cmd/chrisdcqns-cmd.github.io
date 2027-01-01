# Cross-training (30/12/2026) : « Muscles en 3D » (mannequin) ouvert depuis la bibliothèque, une fiche d'exercice, un étirement et les outils ; banque de 31 étirements, routine complète inchangée
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8874", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8874/eps-autonomie-numerique/crosstraining/"
LST = "try{localStorage.setItem('ct_essai_style','STYLE')}catch(e){}try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}))}catch(e){}"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for nom, vw, vh, st in [("tablette", 800, 1100, "affiche"), ("paysage", 1180, 740, "affiche"), ("téléphone", 390, 780, "affiche"), ("style classique", 800, 1100, "classique")]:
            c = await b.new_context(service_workers="block", viewport={"width": vw, "height": vh}); await c.add_init_script(LST.replace("STYLE", st)); p = await c.new_page()
            p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nom + " " + str(x)[:300])); p.on("response", lambda r: r.status == 404 and "crosstraining" in r.url and errs.append("404 " + r.url))
            async def cadre():
                for _ in range(80):
                    f = next((f for f in p.frames if "muscles/index.html" in f.url), None)
                    if f: return f
                    await p.wait_for_timeout(100)
            async def pret(f, q): await f.wait_for_function(q, timeout=120000); await p.wait_for_timeout(1300)
            async def photo(e):
                if SH: await p.screenshot(path=f"{SH}m3-{nom}-{e}.png")
            await p.goto(B); await p.wait_for_timeout(2600); await p.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());S.classe='c1';S.groupe={noms:['DURAND Hugo']};aller('biblio')"); await p.wait_for_timeout(700); await photo("biblio")
            ok(nom + " : bande dans la bibliothèque, à l'écran", await p.evaluate("(()=>{const r=document.querySelector('.m3-b').getBoundingClientRect();return r.top<innerHeight&&r.right<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()"))
            await p.locator(".m3-b").click(); f = await cadre(); await pret(f, "window.essai&&essai.pret()"); ok(nom + " : mannequin ouvert, sous la barre du haut", await p.evaluate("Math.abs(document.querySelector('#m3d').getBoundingClientRect().top-Math.max(0,document.querySelector('header').getBoundingClientRect().bottom))<2")); await photo("mannequin")
            await f.evaluate("essai.muscle('biceps')"); await p.wait_for_timeout(1200); t = await f.inner_text("#corps"); ok(nom + " : bulle du muscle, exercices et étirements", "exercice" in t.lower() and "étire" in t.lower(), t[:200]); await photo("muscle")
            await f.locator("#ferme").click(); await f.locator("#quitte").click(); await p.wait_for_timeout(300); ok(nom + " : bouton Fermer", await p.locator("#m3d").count() == 0)
            await p.evaluate("ouvrirFiche('pompe',3)"); await p.wait_for_timeout(300); await photo("fiche"); ok(nom + " : fiche, bouton 3D assez grand", await p.evaluate("document.querySelector('.m3-v').getBoundingClientRect().height>=44")); await p.locator(".m3-v").click(); f = await cadre(); await pret(f, "window.essai&&essai.jeu()&&essai.jeu().s&&document.getElementById('attente').hidden")
            ok(nom + " : bon exercice, bon niveau, sans charger le grand mannequin", await f.evaluate("essai.jeu().ex==='pompe'&&essai.jeu().s.niv==='N3'&&!performance.getEntriesByType('resource').some(r=>r.name.includes('corps.json'))")); await photo("exercice")
            ok(nom + " : étapes visibles, une allumée", await f.evaluate("document.querySelectorAll('#etapes button').length>=3&&document.querySelectorAll('#etapes [aria-current]').length===1&&document.documentElement.scrollWidth<=innerWidth+1"))
            # 01/01/2027 : le même geste sur un élève (animé ou réaliste), demandé par un seul bouton ; le choix reste d'un exercice à l'autre
            EL = "window.essai&&essai.jeu()&&essai.jeu().s&&essai.jeu().el==='%s'&&document.getElementById('attente').hidden"
            await f.locator("#jqui [data-q=e]").click(); await pret(f, EL % "a"); await photo("eleve"); ok(nom + " : geste sur un élève, mêmes étapes, même niveau", await f.evaluate("document.querySelectorAll('#etapes button').length>=3&&essai.jeu().n===3&&document.getElementById('mus').hidden&&document.documentElement.scrollWidth<=innerWidth+1"))
            await f.locator("#jsty [data-y=r]").click(); await pret(f, EL % "r"); await f.locator("#jniv [data-n='2']").click(); await pret(f, EL % "r"); ok(nom + " : élève réaliste, autre niveau", await f.evaluate("essai.jeu().n===2"))
            await f.locator("#jsty [data-y=a]").click(); await pret(f, EL % "a"); await f.locator("#jqui [data-q=m]").click(); await f.locator("#jniv [data-n='3']").click(); await pret(f, "essai.jeu()&&essai.jeu().s&&!essai.jeu().el&&essai.jeu().s.niv==='N3'&&document.getElementById('attente').hidden"); ok(nom + " : retour aux muscles", await f.evaluate("!document.getElementById('mus').hidden"))
            await f.locator("#jferme").click(); await p.wait_for_timeout(300); ok(nom + " : retour à la fiche", await p.locator("#m3d").count() == 0 and await p.locator(".feuille.fx").count() == 1)
            await p.evaluate("fermer();vueEtir()"); await p.wait_for_timeout(300); ok(nom + " : 31 étirements, routine complète à 21", await p.locator(".etir-carte").count() == 31 and "21 étirements" in (await p.inner_text("[data-act=etirTout]")).lower().replace("\n", " "))
            ok(nom + " : toutes les images des étirements existent", await p.evaluate("Promise.all([...document.querySelectorAll('.etir-carte img')].map(i=>fetch(i.src).then(r=>r.ok))).then(L=>L.length>60&&L.every(Boolean))"))
            await p.locator("[data-s3=soleaire]").scroll_into_view_if_needed(); await p.wait_for_timeout(400); await photo("etirements"); await p.locator("[data-s3=soleaire]").click(); f = await cadre(); await pret(f, "window.essai&&essai.jeu()&&essai.jeu().s&&document.getElementById('attente').hidden"); ok(nom + " : étirement en 3D", await f.evaluate("essai.jeu().ex==='et_soleaire'")); await photo("etirement")
            await p.evaluate("(()=>{const e=document.querySelector('#m3d');e.querySelector('[data-x]').click()})()"); ok(nom + " : le geste retour ferme la fenêtre", await p.locator("#m3d").count() == 0)
            await p.locator("[data-etirun=pigeon]").click(); await p.wait_for_timeout(400); ok(nom + " : chrono d'un nouvel étirement, deux côtés", "pigeon" in (await p.inner_text("body")).lower()); await c.close()
        c = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1100}); await c.add_init_script(LST.replace("STYLE", "affiche")); p = await c.new_page(); await p.goto(B); await p.wait_for_timeout(2600)
        ok("outils à manipuler : « Les muscles en 3D »", await p.evaluate("(()=>{const o=window.epsOutils().find(x=>x.id==='muscles');o.go();const r=!!document.querySelector('#m3d');M3D.fermer();return r})()"))
        ok("un bouton 3D pour chaque exercice qui a un geste, à tous ses niveaux", await p.evaluate("S.fiches.exercices.filter(e=>!M3D.a(e.id,e.niveaux.length)).map(e=>e.id).join()") == "kbdeadlift")
        z = await p.evaluate("(()=>{const e=JSON.parse(JSON.stringify(BIBLIO_DEFAUT.exercices.find(x=>x.id==='russiantwist'))),F={exercices:[e],kb6:1,m1211:1,fr1211:1};e.niveaux[0].rep='Mains au sol de chaque côté.';e.niveaux[1].rep='Texte de l’enseignant';CTP.migrer(F);const a=[e.niveaux[0].rep,e.niveaux[1].rep];e.niveaux[0].rep='Mains au sol de chaque côté.';CTP.migrer(F);return a.concat(e.niveaux[0].rep)})()")
        ok("fiches déjà enregistrées : corrigées une seule fois, texte de l'enseignant gardé", z[0].startswith("Épaules tournées") and z[1].startswith("Texte") and z[2].startswith("Mains"), z); await c.close()
        # hors ligne : un exercice ouvert une fois avec du réseau marche ensuite sans connexion (copie ct-muscles, gardée à part d'eps-core)
        c = await b.new_context(viewport={"width": 800, "height": 1100}); await c.add_init_script(LST.replace("STYLE", "affiche")); p = await c.new_page(); await p.goto(B); await p.wait_for_function("navigator.serviceWorker.ready.then(()=>true)", timeout=60000)
        await p.wait_for_function("caches.keys().then(async K=>{const k=K.find(x=>x.startsWith('eps-core'));return !!k&&!!(await (await caches.open(k)).match(location.origin+'/eps-autonomie-numerique/crosstraining/muscles/index.html'))})", timeout=120000); await p.reload(); await p.wait_for_timeout(2500)
        Q = "window.essai&&essai.jeu()&&essai.jeu().s&&document.getElementById('attente').hidden"
        async def cadre2():
            for _ in range(80):
                f = next((f for f in p.frames if "muscles/index.html" in f.url), None)
                if f: return f
                await p.wait_for_timeout(100)
        await p.evaluate("M3D.ouvrir({ex:'squat',n:2})"); await (await cadre2()).wait_for_function(Q, timeout=120000); n = await p.evaluate("caches.open('ct-muscles-v2').then(c=>c.keys()).then(L=>L.length)"); ok("gestes gardés sur la tablette, à part", n >= 4, n)
        ok("rien de lourd dans eps-core", await p.evaluate("caches.keys().then(async K=>(await (await caches.open(K.find(x=>x.startsWith('eps-core')))).keys()).filter(r=>/muscles\\/.*\\.json/.test(r.url)).length)") == 0)
        fe = await cadre2(); await fe.locator("#jqui [data-q=e]").click(); await fe.wait_for_function(Q + "&&essai.jeu().el", timeout=120000); await p.wait_for_timeout(500)
        ok("élève gardé sur la tablette, hors d'eps-core", await p.evaluate("caches.open('gestes3d-v1').then(c=>c.keys()).then(L=>L.filter(r=>r.url.includes('/muscles/eleves/')).length)") >= 2)
        srv.kill(); srv.wait(); await p.reload(); await p.wait_for_timeout(4000); await p.evaluate("try{localStorage.setItem('ct_m3_qui','m')}catch(e){}M3D.ouvrir({ex:'squat',n:3})")
        try: await (await cadre2()).wait_for_function(Q, timeout=60000); ok("sans réseau : l'exercice s'ouvre", True)
        except Exception as x: ok("sans réseau : l'exercice s'ouvre", False, str(x)[:200])
        await p.evaluate("localStorage.setItem('ct_m3_qui','e');M3D.ouvrir({ex:'squat',n:2})")
        try: await (await cadre2()).wait_for_function(Q + "&&essai.jeu().el", timeout=60000); ok("sans réseau : l'élève déjà vu s'ouvre", True)
        except Exception as x: ok("sans réseau : l'élève déjà vu s'ouvre", False, str(x)[:200])
        await b.close()
asyncio.run(main()); srv.kill(); [print("❌", e) for e in errs]; print(sum(res), "/", len(res), "erreurs", len(errs)); sys.exit(0 if all(res) and not errs else 1)
