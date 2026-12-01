# Cross-training, bibliothèque harmonisée (1/12/2026) : barre Exercices · Mobiles · WOD · Minuteurs, fiche d'un WOD, chrono lancé sur place,
# WOD modifié (exercice remplacé par la grille) puis « ↺ Version d'origine », minuteur créé (cycles), chrono commun (phases, couleurs, compteurs),
# PASER : S = Sécurité. python3 t_ct_biblio.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8879/eps-autonomie-numerique/crosstraining/"
PROF = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
DEB = "document.documentElement.scrollWidth-document.documentElement.clientWidth"
res = []; errs = []
def ok(t, c, x=""): res.append((t, bool(c), x))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for (W, H, nm) in [(1100, 900, "tab"), (390, 844, "tel")]:
            c = await b.new_context(service_workers="block", viewport={"width": W, "height": H}); await c.add_init_script(PROF)
            p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nm + " " + str(x)[:300]))
            await p.goto(B); await p.wait_for_timeout(3500)
            d = {}
            for o in ["biblio", "mobiles", "wods", "chrono"]:
                await p.evaluate("aller('" + o + "')"); await p.wait_for_timeout(250)
                d[o] = [await p.evaluate(DEB), await p.evaluate("document.querySelectorAll('.bb-nav button').length"), await p.evaluate("(document.querySelector('.bb-nav .on')||{}).dataset&&document.querySelector('.bb-nav .on').dataset.onglet")]
            ok(nm + " : barre commune sur les 4 écrans de la bibliothèque, sans débordement", all(v[0] <= 1 and v[1] == 4 and v[2] == k for k, v in d.items()), d)
            if nm == "tel":
                await p.evaluate("BIB.editWod(WODS[0].id)"); await p.wait_for_timeout(250); e1 = await p.evaluate(DEB)
                await p.evaluate("fermer();BIB.vueMinuteurs();document.querySelector('[data-mnew]').click()"); await p.wait_for_timeout(250); e2 = await p.evaluate(DEB)
                ok("tel : éditeurs de WOD et de minuteur sans débordement", e1 <= 1 and e2 <= 1, [e1, e2]); await p.evaluate("fermer()")
                await c.close(); continue
            await p.evaluate("aller('wods')"); await p.wait_for_timeout(250)
            n = await p.evaluate("[document.querySelectorAll('.bb-c').length, WODS.filter(w=>CTP.wodOn(w)&&CTP.fmtOn(w.format)).length]")
            ok("WOD : une carte par WOD, rangés par mobile", n[0] == n[1] and n[0] > 30, n)
            await p.evaluate("document.querySelector('[data-bw]').click()"); await p.wait_for_timeout(250)
            f = await p.evaluate("({t:document.querySelector('#calque').innerText, n:document.querySelectorAll('#calque .bb-t tbody tr').length})")
            ok("WOD : fiche structurée (mobile, forme, zone FC, réglages, exercices, matériel)", all(k in f["t"] for k in ["Mobile", "Forme", "Zone FC", "Réglages", "Exercices", "Matériel"]) and f["n"] >= 1, f["n"])
            await p.evaluate("document.querySelector('.barre-action [data-bwgo]').click()"); await p.wait_for_timeout(600)
            g = await p.evaluate("({on:!!GC, ong:S.onglet, gc2:!!document.querySelector('.gc2'), n:GC&&GC.P.length})")
            ok("WOD : ▶ ouvre le chrono commun sur place (on reste dans la bibliothèque)", g["on"] and g["ong"] == "wods" and g["gc2"] and g["n"] > 2, g)
            await p.evaluate("clearInterval(GC.iv);GC=null;fermer()")
            cir = await p.evaluate("(function(){var w=WODS.find(x=>x.format==='circuit'),c=BIB.chronoWod(w),P=gcPhases(c);return {man:P.filter(x=>x.man).length, it:w.items.length*(+w.params.tours||3)}})()")
            ok("circuit : chaque atelier au rythme de l'élève (✓ Fait), récupérations au chrono", cir["man"] == cir["it"], cir)
            # modifier : remplacer le 1er exercice par la grille, puis version d'origine
            wid = await p.evaluate("WODS.find(x=>x.id==='w1')?'w1':WODS[0].id")
            av = await p.evaluate(f"WODS.find(x=>x.id==='{wid}').items[0][0]")
            await p.evaluate(f"BIB.editWod('{wid}')"); await p.wait_for_timeout(200)
            await p.evaluate("document.querySelector('[data-bwrep]').click()"); await p.wait_for_timeout(200)
            pk = await p.evaluate("[document.querySelectorAll('#bbPick [data-pkex]').length, document.querySelectorAll('#bbPick select').length]")
            ok("remplacer un exercice : grille de cartes, sans liste déroulante", pk[0] >= 40 and pk[1] == 0, pk)
            neuf = "burpee" if av != "burpee" else "squat"
            await p.evaluate(f"document.querySelector('#bbPick [data-pkex={neuf}]').click()"); await p.wait_for_timeout(150)
            await p.evaluate("document.querySelector('[data-bwniv=\"0:3\"]')&&document.querySelector('[data-bwniv=\"0:3\"]').click()"); await p.wait_for_timeout(150)
            await p.evaluate("document.querySelector('[data-bwsave]').click()"); await p.wait_for_timeout(400)
            m = await p.evaluate(f"(w=>({{mod:w.mod||0, ex:w.items[0][0], niv:w.items[0][1], n:WODS.length, x:CTP.xItems('wod').length}}))(WODS.find(x=>x.id==='{wid}'))")
            ok("WOD modifié : exercice remplacé, niveau changé, même WOD (pas de doublon), partagé (x|wod)", m["mod"] == 1 and m["ex"] == neuf and m["niv"] == 3 and m["x"] == 1, m)
            await p.evaluate("document.querySelector('[data-bwori]').click()"); await p.wait_for_timeout(300)
            await p.locator("#eps-conf button", has_text="Revenir").click(); await p.wait_for_timeout(400)
            o = await p.evaluate(f"(w=>({{mod:w.mod||0, ex:w.items[0][0], n:WODS.length}}))(WODS.find(x=>x.id==='{wid}'))")
            ok("↺ Version d'origine : le WOD de l'appli revient", o["mod"] == 0 and o["ex"] == av and o["n"] == m["n"], o)
            await p.evaluate("fermer()")
            # minuteur : Tabata × 5 cycles
            await p.evaluate("aller('chrono');document.querySelector('[data-mnew]').click()"); await p.wait_for_timeout(250)
            rows = await p.evaluate("[].map.call(document.querySelectorAll('.bb-mr b'),b=>b.textContent)")
            ok("minuteur : lignes Préparer, Exercice, Repos, Rounds, Cycles, Repos entre les cycles, Récupération", all(x in rows for x in ["Préparer", "Exercice", "Repos", "Rounds", "Cycles", "Repos entre les cycles", "Récupération"]), rows)
            ro = await p.evaluate("document.querySelector('[data-mf=travail]').readOnly")
            ok("minuteur : valeurs sans clavier (sélecteur à l'écran)", ro)
            await p.fill("#bbMnom", "Tabata test")
            await p.evaluate("(el=>{el.value=5;el.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('[data-mf=cycles]'))"); await p.wait_for_timeout(150)
            await p.evaluate("document.querySelector('[data-msave]').click()"); await p.wait_for_timeout(300)
            mn = await p.evaluate("(function(){var L=CTP.xItems('chr').map(x=>x.o),c=L[0],P=gcPhases(c);return {n:L.length, nom:c&&c.nom, P:P.length, tot:gcTot(c), cyc:P.filter(x=>x.k==='cyc').length, cartes:document.querySelectorAll('.bb-c').length}})()")
            ok("minuteur enregistré : Tabata 20/10 × 8 × 5 cycles = 80 phases, 21:10, 4 repos entre cycles", mn["n"] == 1 and mn["nom"] == "Tabata test" and mn["P"] == 80 and mn["tot"] == 1270 and mn["cyc"] == 4 and mn["cartes"] == 1, mn)
            await p.evaluate("document.querySelector('[data-mgo]').click()"); await p.wait_for_timeout(400)
            col = await p.evaluate("(function(){var r={};[0,1,2].forEach(function(i){GC.i=i;GC.t0=Date.now();dessinerGC();r[i]=getComputedStyle(document.querySelector('.gc2-main')).backgroundColor+'|'+document.querySelector('.gc2-k b').textContent});clearInterval(GC.iv);GC=null;fermer();return r})()")
            ok("chrono commun : Préparer jaune, Exercice vert, Repos rouge ; compteur de rounds", col["0"].startswith("rgb(242, 210, 27)") and col["1"].startswith("rgb(63, 143, 20)") and col["2"].startswith("rgb(200, 55, 45)") and col["1"].endswith("1/8"), col)
            mo = await p.evaluate("[BIB.MODELES.flatMap(g=>g[1]).length, (function(){var c=BIB.parIdM('m-chrono'),P=gcPhases(c);return P[P.length-1].s===0&&P[P.length-1].up})()]")
            ok("modèles : HIIT, renforcement, EMOM / AMRAP / For Time, chronomètre sans limite", mo[0] >= 15 and mo[1], mo)
            await p.evaluate("S.hub='echauf';aller('etir')"); await p.wait_for_timeout(250)
            ok("échauffements : mes minuteurs à lancer depuis la page", await p.evaluate("document.querySelectorAll('#vue [data-mgo]').length") >= 1)
            s = await p.evaluate("(function(){var e=exParId('squat');ouvrirFiche('squat',2);var t=document.querySelector('#calque').innerText;fermer();return {S:e.paser.S, secu:e.secu, t:t}})()")
            ok("PASER : S = Sécurité (repères de sécurité de l'exercice), sans bloc Sécurité en double", s["S"] == s["secu"] and "Sécurité" in s["t"] and "Symétrie" not in s["t"] and s["t"].count(s["secu"]) == 1, s["S"])
            await c.close()
        await b.close()
    srv.terminate()
asyncio.run(main())
for t, c, x in res: print(("✓ " if c else "✗ ") + t + ("" if c else "  " + str(x)[:400]))
print("erreurs de page :", errs or "aucune"); print(f"{len(res)} contrôles, {sum(1 for r in res if not r[1])} échec(s)")
