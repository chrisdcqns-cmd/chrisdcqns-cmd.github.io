# Cross-training (08/12/2026) : ressenti sur l'échelle de Borg (6 à 20, boutons, gardé avec son échelle), et petit « + » pour une méthode hors du thème.
# python3 t_ct_borg.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8859", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8859/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        # enseignant : « + » dans la fenêtre de leçon
        c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 900}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPST.cur.go('seq')"); await p.wait_for_timeout(800)
        await p.evaluate("ctLeconSimple('TGT')"); await p.locator("#ctEn [data-k=new]").first.click(); await p.locator("#ctEn [data-th=R]").click()
        n0 = await p.locator("#ctEn [data-fm]").count(); await p.locator("#ctEn [data-fx]").click(); n1 = await p.locator("#ctEn [data-fm]").count(); await shot(p, "fx")
        ok("fenêtre de leçon : un petit « + » montre les méthodes hors thème", n1 > n0 and "hors thème" in await p.inner_text("#ctEn"), [n0, n1])
        await p.locator("#ctEn [data-fm=amrap]").click(); await p.locator("#ctEn [data-fx]").click(); f = await p.evaluate("null"); n2 = await p.locator("#ctEn [data-fm]").count()
        ok("méthode hors thème choisie (AMRAP en Renforcement) : elle reste affichée après « − »", n2 == n0 + 1 and await p.locator("#ctEn [data-fm=amrap].on").count() == 1, [n0, n2])
        await p.locator("#ctEn [data-k=x]").click()
        # téléphones : « à deux sur ce téléphone » seulement pour effort = repos (ou WOD partagé)
        r = await p.evaluate("(()=>{ const E=S.fiches.exercices, w=t=>Object.assign(nouvelleLecon(),{theme:'C',format:'intervalles',params:{travail:t[0],repos:t[1],tours:2},items:[{exId:E[0].id,niv:1,qte:5}]}); return [CTD.contenu(w([30,30])).dok, CTD.contenu(w([40,20])).dok, CTD.contenu(Object.assign(w([40,20]),{format:'amrap',params:{minutes:8,cible:3}})).dok]; })()")
        ok("téléphone à deux : 30/30 oui, 40/20 non, AMRAP non", r == [1, 0, 0], r)
        # Mobiles : plus d'exercices types, WOD types repliés
        await p.evaluate("aller('mobiles')"); await p.wait_for_timeout(400); t = await p.inner_text("#vue")
        ok("Mobiles : pas d'exercices types, WOD types dans un dépliant fermé", "Exercices de la bibliothèque" not in t and await p.locator("#vue details.mo-dt").count() == 3 and not await p.locator("#vue details.mo-dt[open]").count())
        # Bilan → WOD des élèves
        await p.evaluate("stPut('w|t1',{c:'TGT',date:auj(),noms:['MARTIN Léa'],wod:Object.assign(nouvelleLecon(),{titre:'WOD essai',theme:'M',format:'amrap'}),texte:{tete:''},res:{score:'4 tours',duree:480,rpe:15,ech:'borg',cpt:[{ex:'Squat',niv:1,rep:40,no:3}],comm:'si je pars moins vite'}})")
        await p.locator(".epst-nav button", has_text="Bilan").first.click(); await p.wait_for_timeout(900); await p.locator(".epst-tb button", has_text="WOD des élèves").first.click(); await p.wait_for_timeout(900); t = await p.inner_text("#vue"); await shot(p, "wodel")
        on = await p.evaluate("[...document.querySelectorAll('.epst-nav button.on')].map(b=>b.innerText.trim())")
        ok("Bilan → « WOD des élèves » : élève, WOD, résultat, ressenti, analyse ; Bilan reste allumé", "MARTIN Léa" in t and "WOD essai" in t and "15 (Borg)" in t and "40 / 3" in t and "moins vite" in t and on == ["Bilan"], [t[:300], on])
        await p.evaluate("S.classe='';EPST.cur.go('seq')"); await p.wait_for_timeout(700); await p.locator(".epst-nav button", has_text="Bilan").first.click(); await p.wait_for_timeout(1000)
        on = await p.evaluate("[...document.querySelectorAll('.epst-nav button.on')].map(b=>b.innerText.trim())"); ok("Bilan sans classe : allumé", on == ["Bilan"], on)
        await p.evaluate("epsSelectClass('TGT')"); await p.wait_for_timeout(400)
        await p.evaluate("aller('lecon')"); await p.wait_for_timeout(400); m0 = await p.locator("#vue [data-format]").count(); await p.evaluate("document.querySelector('#vue [data-act=fmTous]').click()"); await p.wait_for_timeout(300); m1 = await p.locator("#vue [data-format]").count()
        ok("écran Créer un WOD : « + » aussi", m1 > m0, [m0, m1])
        await p.evaluate("document.querySelector('#vue [data-act=cprep][data-v=moitie]').click()"); await p.wait_for_timeout(300); t = await p.inner_text("#vue")
        ok("« À plusieurs » : des choix (plus de liste), avec un exemple", await p.locator("#vue select[data-cprep]").count() == 0 and "10 pour moi, 10 pour mon partenaire" in t)
        # élève : ressenti sur l'échelle de Borg
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1000}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        await e.goto(B); await e.wait_for_timeout(2500); await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(600)
        await e.evaluate("(()=>{ const E=S.fiches.exercices; S.lecon=Object.assign(nouvelleLecon(),{titre:'Test',theme:'M',format:'amrap',params:{minutes:1,cible:2},items:[{exId:E[0].id,niv:1,qte:5}]}); sauver(); aller('lecon'); lancerTimer(); finTimer(); })()"); await e.wait_for_timeout(500); await shot(e, "fin")
        v = await e.evaluate("[...document.querySelectorAll('#calque [data-rsv^=\"rpe:\"]')].map(b=>+b.textContent)")
        ok("fin du WOD : ressenti de 6 à 20 en boutons", v == list(range(6, 21)), v)
        await e.locator("#calque [data-rsv='rpe:15']").click(); t = await e.inner_text("#rpeTxt"); ok("15 = Difficile", "15 · Difficile" in " ".join(t.split()), t)
        await e.evaluate("sauverResultat()"); await e.wait_for_timeout(300); r = await e.evaluate("(()=>{ const w=stItems('w|').map(x=>x[1]).pop(); return [w.res.rpe, w.res.ech]; })()")
        ok("gardé avec son échelle", r == [15, "borg"], r)
        await e.evaluate("aller('carnet')"); await e.wait_for_timeout(400); t = await e.inner_text("#vue"); ok("carnet : « ressenti 15 (Borg) »", "15 (Borg)" in t, t[:300])
        ok("ancien résultat sur 10 : affiché sur 10", await e.evaluate("rpeT(6,undefined)") == "6/10")
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
