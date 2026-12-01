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
            await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("window.__pasRecharge=1")
            d = {}
            for o in ["biblio", "mobiles", "paser", "wods", "chrono"]:
                await p.evaluate("aller('" + o + "')"); await p.wait_for_timeout(250)
                d[o] = [await p.evaluate(DEB), await p.evaluate("document.querySelectorAll('.bb-nav button').length"), await p.evaluate("(document.querySelector('.bb-nav .on')||{}).dataset&&document.querySelector('.bb-nav .on').dataset.onglet")]
            # 2/12/2026 : en mode enseignant, petits onglets de l'entrée de la barre du bas (Exercices · Mobiles · PASER / Créer un WOD · WOD types ; rien sur Minuteurs)
            ok(nm + " : petits onglets de la bibliothèque (enseignant), sans débordement", all(v[0] <= 1 and v[1] == {"biblio": 3, "mobiles": 3, "paser": 3, "wods": 2, "chrono": 0}[k] and (v[2] == k or k == "chrono") for k, v in d.items()), d)
            if nm == "tel":
                await p.evaluate("BIB.editWod(WODS[0].id)"); await p.wait_for_timeout(250); e1 = await p.evaluate(DEB)
                await p.evaluate("BIB.BB.wp=null;aller('chrono');document.querySelector('[data-mtab=cree]').click()"); await p.wait_for_timeout(250); e2 = await p.evaluate(DEB)
                ok("tel : éditeurs de WOD et de minuteur sans débordement", e1 <= 1 and e2 <= 1, [e1, e2]); await p.evaluate("document.querySelector('[data-mrow=prep]').click()"); await p.wait_for_timeout(300); e3 = await p.evaluate(DEB)
                ok("tel : roues de réglage sans débordement", e3 <= 1, e3)
                await c.close(); continue
            await p.evaluate("aller('wods')"); await p.wait_for_timeout(250)
            n = await p.evaluate("[document.querySelectorAll('.bb-c').length, WODS.filter(w=>CTP.wodOn(w)&&CTP.fmtOn(w.format)).length]")
            ok("WOD : une carte par WOD, rangés par mobile", n[0] == n[1] and n[0] > 30, n)
            await p.evaluate("document.querySelector('[data-bw]').click()"); await p.wait_for_timeout(250)
            f = await p.evaluate("({t:document.querySelector('#vue').innerText, n:document.querySelectorAll('#vue .bb-t tbody tr').length, cal:document.querySelector('#calque').innerHTML.length})")
            ok("WOD : fiche structurée dans la page, pas en fenêtre (mobile, forme, zone FC, réglages, exercices, matériel)", f["cal"] == 0 and all(k.lower() in f["t"].lower() for k in ["Mobile", "Forme", "Zone FC", "Réglages", "Exercices", "Matériel"]) and f["n"] >= 1, f["n"])
            await p.evaluate("document.querySelector('.bb-bas [data-bwgo]').click()"); await p.wait_for_timeout(600)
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
            pk = await p.evaluate("[document.querySelectorAll('#vue [data-pkex]').length, document.querySelectorAll('#vue select').length]")
            ok("remplacer un exercice : grille de cartes dans la page, sans liste déroulante", pk[0] >= 40 and pk[1] == 0, pk)
            neuf = "burpee" if av != "burpee" else "squat"
            await p.evaluate(f"document.querySelector('#vue [data-pkex={neuf}]').click()"); await p.wait_for_timeout(150)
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
            await p.evaluate("aller('chrono');document.querySelector('[data-mtab=cree]').click()"); await p.wait_for_timeout(250)
            rows = await p.evaluate("[].map.call(document.querySelectorAll('.bb-mr b'),b=>b.textContent)")
            tb = await p.evaluate("[document.querySelectorAll('.bb-types button').length, document.querySelector('#calque').innerHTML.length]")
            ok("créer un minuteur : dans la page (onglet Créer), types en barre du bas", tb[0] == 8 and tb[1] == 0, tb)
            ok("minuteur : lignes Préparer, Exercice, Repos, Rounds, Cycles, Repos entre les cycles, Récupération", all(x in rows for x in ["Préparer", "Exercice", "Repos", "Rounds", "Cycles", "Repos entre les cycles", "Récupération"]), rows)
            await p.fill("#bbMnom", "Tabata test")
            await p.evaluate("document.querySelector('[data-mrow=cycles]').click()"); await p.wait_for_timeout(300)
            w = await p.evaluate("[!!document.getElementById('bbW1'), document.querySelectorAll('#vue input').length]")
            ok("valeur réglée par une roue (pas de clavier), dans la page", w[0] and w[1] == 0, w)
            await p.evaluate("document.getElementById('bbW1').scrollTop=72*4"); await p.wait_for_timeout(250)
            await p.evaluate("document.querySelector('[data-mvok]').click()"); await p.wait_for_timeout(200)
            await p.evaluate("document.querySelector('[data-mrow=travail]').click()"); await p.wait_for_timeout(300)
            await p.evaluate("document.querySelectorAll('[data-mvcol]')[6].click();document.querySelector('[data-mvok]').click()"); await p.wait_for_timeout(200)
            await p.evaluate("document.querySelector('[data-msave]').click()"); await p.wait_for_timeout(300)
            mn = await p.evaluate("(function(){var L=CTP.xItems('chr').map(x=>x.o),c=L[0],P=gcPhases(c);return {col:c.couleurs.work, n:L.length, nom:c&&c.nom, P:P.length, tot:gcTot(c), cyc:P.filter(x=>x.k==='cyc').length, cartes:document.querySelectorAll('.bb-c').length}})()")
            ok("minuteur enregistré : Tabata 20/10 × 8 × 5 cycles = 80 phases, 21:10, 4 repos entre cycles, couleur d'exercice choisie", mn["col"] == "#FF5DA2" and mn["n"] == 1 and mn["nom"] == "Tabata test" and mn["P"] == 80 and mn["tot"] == 1270 and mn["cyc"] == 4 and mn["cartes"] == 1, mn)
            await p.evaluate("document.querySelector('[data-mgo]').click()"); await p.wait_for_timeout(400)
            col = await p.evaluate("(function(){var r={};[0,1,2].forEach(function(i){GC.i=i;GC.t0=Date.now();dessinerGC();r[i]=getComputedStyle(document.querySelector('.gc2-main')).backgroundColor+'|'+document.querySelector('.gc2-k b').textContent});clearInterval(GC.iv);GC=null;fermer();return r})()")
            ok("chrono commun : Préparer jaune, Exercice à la couleur choisie, Repos rouge ; compteur de rounds", col["0"].startswith("rgb(252, 232, 58)") and col["1"].startswith("rgb(255, 93, 162)") and col["2"].startswith("rgb(238, 58, 44)") and col["1"].endswith("1/8"), col)
            await p.evaluate("document.querySelector('[data-mtab=mod]').click()"); await p.wait_for_timeout(200)
            cir = await p.evaluate("(function(){var c=BIB.parIdM('m-c3030'),P=gcPhases(BIB.versChrono(c));return {w:P.filter(x=>x.t==='work').length, lab:P[1].lab, tot:gcTot(BIB.versChrono(c))}})()")
            ok("modèle circuit training 30/30 : 8 ateliers × 3 tours = 24 ateliers chronométrés", cir["w"] == 24 and "Atelier 1/8" in cir["lab"], cir)
            mo = await p.evaluate("[BIB.MODELES.flatMap(g=>g[1]).length, (function(){var c=BIB.parIdM('m-chrono'),P=gcPhases(c);return P[P.length-1].s===0&&P[P.length-1].up})()]")
            ok("modèles : HIIT, renforcement, EMOM / AMRAP / For Time, chronomètre sans limite", mo[0] >= 15 and mo[1], mo)
            await p.evaluate("S.hub='echauf';aller('etir')"); await p.wait_for_timeout(250)
            ok("échauffements : mes minuteurs à lancer depuis la page", await p.evaluate("document.querySelectorAll('#vue [data-mgo]').length") >= 1)
            s = await p.evaluate("(function(){var e=exParId('squat');ouvrirFiche('squat',2);var t=document.querySelector('#calque').innerText;fermer();return {S:e.paser.S, secu:e.secu, t:t}})()")
            ok("PASER : S = Sécurité (repères de sécurité de l'exercice), sans bloc Sécurité en double", s["S"] == s["secu"] and "Sécurité" in s["t"] and "Symétrie" not in s["t"] and s["t"].count(s["secu"]) == 1, s["S"])

            # ---- 2/12/2026 : barre du bas, fiche PASER, minuteurs (barre fixe, sons programmés, bip repère), thème sombre, Accueil, ← Retour ----
            bar = await p.evaluate("[...document.querySelectorAll('#onglets button')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())")
            ok("barre du bas enseignant : Exercices · WOD · Leçon du jour · Échauffement · Minuteurs (plus de « WOD types », « jeux », « Vidéos »)", [x.split(" ")[-1] if False else x for x in bar] == ["▦ Exercices", "🏋 WOD", "📌 Leçon du jour", "🤸 Échauffement", "⏱ Minuteurs"], bar)
            await p.evaluate("aller('lecon')"); await p.wait_for_timeout(250)
            w = await p.evaluate("[[...document.querySelectorAll('#vue .bb-nav button')].map(b=>b.dataset.onglet), (document.querySelector('#onglets .actif')||{}).dataset]")
            await p.evaluate("document.querySelector('#vue .bb-nav [data-onglet=wods]').click()"); await p.wait_for_timeout(250)
            w2 = await p.evaluate("[S.onglet, document.querySelector('#onglets .actif').dataset.onglet]")
            ok("WOD : petits onglets « Créer un WOD · WOD types », l'entrée WOD reste allumée", w[0] == ["lecon", "wods"] and w2 == ["wods", "lecon"], [w, w2])
            await p.evaluate("aller('paser')"); await p.wait_for_timeout(250)
            px = await p.evaluate("({t:document.querySelector('#vue').innerText, n:document.querySelectorAll('#vue [data-pxex]').length, l:document.querySelectorAll('#vue .bb-px>div').length})")
            await p.evaluate("document.querySelector('#vue [data-pxex=pompe]').click()"); await p.wait_for_timeout(200)
            px2 = await p.evaluate("[document.querySelector('#vue [data-pxex].on').dataset.pxex, document.querySelector('#vue .bb-t').innerText.indexOf(exParId('pompe').paser.A)>=0]")
            ok("fiche PASER : 5 repères (Placement, Amplitude, Sécurité, Expiration, Rythme), comment observer, PASER de chaque exercice", px["l"] == 5 and all(m.lower() in px["t"].lower() for m in ["Placement", "Amplitude", "Sécurité", "Expiration", "Rythme", "Comment observer"]) and px["n"] >= 40 and px2 == ["pompe", True], [px["n"], px2])
            await p.evaluate("BIB.BB.mn='mes';aller('chrono')"); await p.wait_for_timeout(300)
            tb = await p.evaluate("(function(){var t=document.querySelector('.bb-tabbar').getBoundingClientRect(),n=document.querySelector('nav.onglets').getBoundingClientRect();return [Math.round(n.top-t.bottom), getComputedStyle(document.body).backgroundColor]})()")
            ok("Mes minuteurs (peu de cartes) : barre collée en bas, au-dessus des onglets ; fond sombre (pas de blanc)", abs(tb[0]) <= 1 and tb[1] == "rgb(28, 29, 33)", tb)
            await p.evaluate("document.querySelector('[data-mtab=cree]').click()"); await p.wait_for_timeout(200)
            rows = {}
            for t in ["fortime", "chrono", "amrap", "int"]:
                await p.evaluate(f"document.querySelector('[data-mtype={t}]').click()"); await p.wait_for_timeout(150)
                rows[t] = await p.evaluate("!!document.querySelector('[data-mrow=bipTous]')")
            ok("For Time, Chrono, AMRAP : ligne « Bip repère » en option (pas en Intervalles)", rows == {"fortime": True, "chrono": True, "amrap": True, "int": False}, rows)
            snd = await p.evaluate("""(function(){var L=[],o=window.bip;window.bip=function(f,d,dans){L.push([f,Math.round((dans||0)*10)/10]);return null};
              lancerGC({nom:'t',type:'chrono',prep:5,bipTous:60});var a=L.slice();L.length=0;GC.i=1;GC.t0=Date.now()-60500;GC.bk=0;tickGC();var b=L.slice();L.length=0;GC.t0=Date.now()-61000;tickGC();var c=L.length;
              clearInterval(GC.iv);gcAnnule();GC=null;fermer();L.length=0;
              lancerGC({nom:'t',type:'int',travail:20,repos:10,tours:2,cycles:1,prep:10});var d=L.slice();L.length=0;document.querySelector('[data-act=gcPause]').click();var e=GC.sons.length;document.querySelector('[data-act=gcPause]').click();var f=L.slice();
              clearInterval(GC.iv);gcAnnule();GC=null;fermer();window.bip=o;return {a,b,c,d,e,f}})()""")
            ok("sons programmés : 3-2-1 à 3, 2 et 1 s de la fin, changement de phase à 0 ; rien en double ; pause = sons annulés puis reprogrammés", snd["a"][1:] == [[660, 2.0], [660, 3.0], [660, 4.0], [990, 5.0]] and snd["d"][1:] == [[660, 7.0], [660, 8.0], [660, 9.0], [990, 10.0]] and snd["e"] == 0 and len(snd["f"]) == 4, snd)
            ok("bip repère : un double bip à chaque minute du chrono, une seule fois", len(snd["b"]) == 2 and snd["b"][0][0] == 1180 and snd["c"] == 0, snd)
            await p.evaluate("epsAppHome()"); await p.wait_for_timeout(300)
            for sel in ["#onglets [data-onglet=lecon]", "#vue .bb-nav [data-onglet=wods]", "#vue [data-bw]", ".epst-nav [data-t=bib]"]:
                await p.click(sel); await p.wait_for_timeout(350)
            await p.locator(".epst-panel .epst-card", has_text="Minuteurs").first.click(); await p.wait_for_timeout(400)
            st = "[EPSTCT.cur, document.documentElement.classList.contains('epst-pan'), S.onglet, !!(BIB.BB.wp)]"
            seq = [await p.evaluate(st)]
            for i in range(7):
                await p.click(".epst-nav .ct-ret"); await p.wait_for_timeout(400); seq.append(await p.evaluate(st))
            ok("← Retour : Minuteurs → Bibliothèque → fiche du WOD → WOD types → Créer un WOD → Séquence (accueil), puis y reste", seq[0][2] == "chrono" and seq[1][:2] == ["bib", True] and seq[2][2] == "wods" and seq[2][3] and seq[3][2] == "wods" and not seq[3][3] and seq[4][2] == "lecon" and seq[5][0] == "seq" and seq[5][2] == "jour" and seq[-1][0] == "seq" and seq[-1][2] == "jour", seq)
            await p.evaluate("aller('chrono')"); await p.wait_for_timeout(200)
            await p.evaluate("epsAppHome()"); await p.wait_for_timeout(300)
            ok("⌂ Accueil (enseignant) : onglet Séquence, Leçon du jour, sans recharger", await p.evaluate("[EPSTCT.cur, S.onglet, !!window.__pasRecharge]") == ["seq", "jour", True])
            await c.close()
        await b.close()
    srv.terminate()
asyncio.run(main())
for t, c, x in res: print(("✓ " if c else "✗ ") + t + ("" if c else "  " + str(x)[:400]))
print("erreurs de page :", errs or "aucune"); print(f"{len(res)} contrôles, {sum(1 for r in res if not r[1])} échec(s)")
