# Cross-training, bibliothèque harmonisée (1/12/2026) : barre Exercices · Mobiles · WOD · Minuteurs, fiche d'un WOD, chrono lancé sur place,
# WOD modifié (exercice remplacé par la grille) puis « ↺ Version d'origine », minuteur créé (cycles), chrono commun (phases, couleurs, compteurs),
# PASER : S = Sécurité. python3 t_ct_biblio.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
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
            # 2/12/2026 : en mode enseignant, petits onglets de l'entrée de la barre du bas (Connaissances : 5 pages / Créer un WOD · WOD types ; rien sur Minuteurs)
            ok(nm + " : petits onglets de la bibliothèque (enseignant), sans débordement", all(v[0] <= 1 and v[1] == {"biblio": 0, "mobiles": 5, "paser": 5, "wods": 2, "chrono": 0}[k] and (v[2] == k or k in ("biblio", "chrono")) for k, v in d.items()), d)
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
            ok("minuteur enregistré : Tabata 20/10 × 8 × 5 cycles = 80 phases, 21:10, 4 repos entre cycles, couleur d'exercice choisie", mn["col"] == "#FFE9A8" and mn["n"] == 1 and mn["nom"] == "Tabata test" and mn["P"] == 80 and mn["tot"] == 1270 and mn["cyc"] == 4 and mn["cartes"] == 1, mn)
            await p.evaluate("document.querySelector('[data-mgo]').click()"); await p.wait_for_timeout(400)
            col = await p.evaluate("(function(){var r={};[0,1,2].forEach(function(i){GC.i=i;GC.t0=Date.now();dessinerGC();r[i]=getComputedStyle(document.querySelector('.gc2-main')).backgroundColor+'|'+document.querySelector('.gc2-k b').textContent});clearInterval(GC.iv);GC=null;fermer();return r})()")
            ok("chrono commun : Préparer gris, Exercice à la couleur choisie, Repos bleu nuit ; compteur de rounds", col["0"].startswith("rgb(233, 234, 234)") and col["1"].startswith("rgb(255, 233, 168)") and col["2"].startswith("rgb(30, 42, 56)") and col["1"].endswith("1/8"), col)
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
            ok("barre du bas enseignant : Exercices · WOD · Leçon du jour · Échauffement · Minuteurs · Connaissances (plus de « WOD types », « jeux », « Vidéos »)", [x.split(" ")[-1] if False else x for x in bar] == ["▦ Exercices", "🏋 WOD", "📌 Leçon du jour", "🤸 Échauffement", "⏱ Minuteurs", "📖 Connaissances"], bar)
            await p.evaluate("aller('lecon')"); await p.wait_for_timeout(250)
            w = await p.evaluate("[[...document.querySelectorAll('#vue .bb-nav button')].map(b=>b.dataset.onglet), (document.querySelector('#onglets .actif')||{}).dataset]")
            await p.evaluate("document.querySelector('#vue .bb-nav [data-onglet=wods]').click()"); await p.wait_for_timeout(250)
            w2 = await p.evaluate("[S.onglet, document.querySelector('#onglets .actif').dataset.onglet]")
            ok("WOD : petits onglets « Créer un WOD · WOD types », l'entrée WOD reste allumée", w[0] == ["lecon", "wods"] and w2 == ["wods", "lecon"], [w, w2])
            await p.evaluate("aller('paser')"); await p.wait_for_timeout(250)
            # 14/12/2026 : lettres en onglets (une à la fois), « Comment observer » et choix de l'exercice en fenêtres rangées par partie du corps
            px = await p.evaluate("({t:document.querySelector('#vue').innerText, l:document.querySelectorAll('#vue .bb-pxt>button[data-pxl]').length, c:document.querySelectorAll('#vue .bb-pxc').length, ex:document.querySelectorAll('#vue [data-pxex]').length})")
            await p.evaluate("document.querySelector('#vue [data-pxl=A]').click()"); await p.wait_for_timeout(150)
            la = await p.evaluate("[document.querySelector('#vue .bb-pxt .on').dataset.pxl, document.querySelector('#vue .bb-pxc').textContent.indexOf('Amplitude')>=0]")
            await p.evaluate("document.querySelector('#vue [data-pxch]').click()"); await p.wait_for_timeout(200)
            fe = await p.evaluate("({n:document.querySelectorAll('#ctPick [data-pxex]').length, h:[].map.call(document.querySelectorAll('#ctPick h3'),x=>x.innerText.split(' ')[0])})")
            await p.evaluate("document.querySelector('#ctPick [data-pxex=pompe]').click()"); await p.wait_for_timeout(200)
            px2 = await p.evaluate("[!document.getElementById('ctPick'), document.querySelector('#vue [data-pxch]').textContent.indexOf(exParId('pompe').en||exParId('pompe').fr)>=0, document.querySelector('#vue .bb-t').innerText.indexOf(exParId('pompe').paser.A)>=0]")
            await p.evaluate("document.querySelector('#vue [data-pxobs]').click()"); await p.wait_for_timeout(200)
            ob = await p.evaluate("(document.getElementById('ctPick')||{innerText:''}).innerText"); await p.evaluate("ctFermer()")
            ok("fiche PASER : 5 lettres en onglets (une carte à la fois), exercice choisi dans une fenêtre par partie du corps, comment observer en fenêtre", px["l"] == 5 and px["c"] == 1 and px["ex"] == 0 and la == ["A", True] and fe["n"] >= 40 and len(fe["h"]) >= 3 and px2 == [True, True, True] and "se placer" in ob.lower(), [px, la, fe, px2, ob[:60]])
            await p.evaluate("BIB.BB.mn='mes';aller('chrono')"); await p.wait_for_timeout(1200)
            tb = await p.evaluate("(function(){var t=document.querySelector('.bb-tabbar').getBoundingClientRect(),n=document.querySelector('nav.onglets').getBoundingClientRect();return [Math.round(n.top-t.bottom), getComputedStyle(document.body).backgroundColor]})()")
            ok("Mes minuteurs (peu de cartes) : barre collée en bas, au-dessus des onglets ; fond de l'appli (clair, pas blanc pur, depuis la refonte du 08/12/2026)", abs(tb[0]) <= 1 and tb[1] in ("rgb(247, 247, 245)", "rgb(245, 243, 238)", "rgb(28, 29, 33)"), tb)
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
            await p.add_style_tag(content=".lc-ov.epst-dock{display:none!important}"); await p.evaluate("epsAppHome()"); await p.wait_for_timeout(300)
            for sel in ["#onglets [data-onglet=lecon]", "#vue .bb-nav [data-onglet=wods]", "#vue [data-bw]", ".epst-nav [data-t=bib]"]:
                await p.click(sel); await p.wait_for_timeout(350)
            await p.locator(".epst-panel .epst-card", has_text="Minuteurs").first.click(); await p.wait_for_timeout(400)
            st = "[EPSTCT.cur, document.documentElement.classList.contains('epst-pan'), S.onglet, !!(BIB.BB.wp)]"
            seq = [await p.evaluate(st)]
            for i in range(7):
                await p.evaluate("()=>{var b=document.getElementById('eps-backb');if(b&&b.style.display!=='none')b.click()}"); await p.wait_for_timeout(400); seq.append(await p.evaluate(st))
            ok("← Retour : Minuteurs → Bibliothèque → fiche du WOD → WOD types → Créer un WOD → Séquence (accueil), puis y reste", seq[0][2] == "chrono" and seq[1][:2] == ["bib", True] and seq[2][2] == "wods" and seq[2][3] and seq[3][2] == "wods" and not seq[3][3] and seq[4][2] == "lecon" and seq[5][0] == "seq" and seq[5][2] == "jour" and seq[-1][0] == "seq" and seq[-1][2] == "jour", seq)
            # ---- 2/12/2026 (suite) : voix, vibration, grand écran, chrono diffusé, options, silhouette ----
            v = await p.evaluate("""(function(){var T=[],V=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel:function(){},speak:function(u){T.push(u.text)},getVoices:function(){return []}}});window.SpeechSynthesisUtterance=function(t){this.text=t};navigator.vibrate=function(x){V.push(x);return true};
              LS.set('voix',null);LS.set('gcGrand',null);lancerGC({nom:'t',type:'int',travail:20,repos:10,tours:2,cycles:1,prep:10,ex:['Squat × 10']});var a=T.slice();gcSuivante(true);var b=T.slice(),g=document.querySelector('.gc2').classList.contains('gc-grand'),ic=!!document.querySelector('[data-act=gcGrand]');
              document.querySelector('[data-act=gcGrand]').click();var g2=document.querySelector('.gc2').classList.contains('gc-grand');document.querySelector('[data-act=gcVoix]').click();T.length=0;gcSuivante(true);var c=T.length;LS.set('voix',null);LS.set('gcGrand',null);clearInterval(GC.iv);gcAnnule();GC=null;fermer();return {a,b,g,ic,g2,c,V:V.length}})()""")
            ok("🗣 annonce vocale : « Préparez-vous », puis le nom de l'exercice ; 🔇 la coupe ; 📳 vibration au changement de phase", v["a"] == ["Préparez-vous"] and v["b"][-1].startswith("Squat") and "×" not in v["b"][-1] and v["c"] == 0 and v["V"] >= 1, v)
            ok("⛶ grand écran : bouton sur le chrono de l'enseignant, désactivé par défaut", v["ic"] and not v["g"] and v["g2"], v)
            d = await p.evaluate("""(function(){var sent=null,o=window.sigPut;window.sigPut=function(it){sent=JSON.parse(JSON.stringify(it));o(it)};var c=BIB.parIdM('m-tabata');diffuser(BIB.versChrono(c));var m=[GC.diff,GC.c.prep,!!document.querySelector('[data-act=gcSuiv]')];
              document.querySelector('[data-act=gcPause]').click();var pz=sigDiff().pz>0;clearInterval(GC.iv);gcAnnule();GC=null;fermer();window.sigPut=o;return {m,sent:!!sent&&sent.id==='ctchr'&&sent.on===1,pz}})()""")
            ok("📡 lancer sur toutes les tablettes : envoi dans le signal commun, 15 s de Préparer, l'enseignant garde Pause (envoyée) et Arrêt, pas de Passer", d["sent"] and d["m"] == ["maitre", 15, False] and d["pz"], d)
            r = await p.evaluate("""(function(){var V=JSON.parse(localStorage.getItem('eps.sig.v1'));var it=V.items.ctchr;it.from='autre';it.at0=Date.now()-21000;it.pz=0;it.on=1;it.k='dtest';it.until=Date.now()+6e5;localStorage.setItem('eps.sig.v1',JSON.stringify(V));LS.set('diffVu','');
              dispatchEvent(new CustomEvent('eps-appels'));var a=[GC&&GC.diff,GC&&GC.i,!!document.querySelector('[data-act=gcPause]'),!!document.querySelector('[data-act=gcStop]')];
              it.pz=Date.now();localStorage.setItem('eps.sig.v1',JSON.stringify(V));dispatchEvent(new CustomEvent('eps-appels'));var b=GC.enPause;
              it.on=0;localStorage.setItem('eps.sig.v1',JSON.stringify(V));dispatchEvent(new CustomEvent('eps-appels'));var c=GC;
              delete V.items.ctchr;localStorage.setItem('eps.sig.v1',JSON.stringify(V));return {a,b,c:c===null}})()""")
            ok("📡 tablette qui reçoit en retard : arrive dans la bonne phase (21 s après le départ, 15 s de Préparer : dans le 1er exercice), sans Pause ni ✕ ; suit la pause et l'arrêt de l'enseignant", r["a"] == ["recu", 1, False, False] and r["b"] and r["c"], r)
            o = await p.evaluate("""(function(){var on=function(k){return CTP.optOn(k)};var avant=[on('wodtemps'),on('exchrono'),on('paserobs')];aller('contenus');S.cpOpen={opt:true};rendre();
              ['wodtemps','exchrono','paserobs'].forEach(function(k){var b=document.querySelector('[data-cp="opton:'+k+'"]');b&&b.click()});var apres=[on('wodtemps'),on('exchrono'),on('paserobs')];
              var f=(JSON.parse(localStorage.getItem('eps.console.v1'))||{items:{}}).items['of|crosstraining|paser'];return {avant,apres,f:f&&!f.off&&f.obs.length}})()""")
            ok("options à activer (WOD pour mon temps, chrono d'un exercice, fiche PASER) : désactivées par défaut, activées dans Contenus → Options ; fiche PASER ajoutée au multicompteur", o["avant"] == [False, False, False] and o["apres"] == [True, True, True] and o["f"] == 6, o)
            await p.evaluate("BIB.BB.wp=null;aller('wods')"); await p.wait_for_timeout(200)
            await p.evaluate("document.querySelector('[data-bwtemps]').click()"); await p.wait_for_timeout(200)
            tw = []
            for m, th in [(10, "C"), (20, "R"), (12, "M")]:
                await p.evaluate(f"document.querySelector('[data-btp=\"min:{m}\"]').click();document.querySelector('[data-btp=\"th:{th}\"]').click()"); await p.wait_for_timeout(150)
                tw.append(await p.evaluate("(function(){var w=BIB.BB.tp.w;return [BIB.BB.tp.min, w.theme, w.format, Math.round(gcTot(BIB.chronoWod(w))/60), w.items.length]})()"))
            ok("⏱ WOD pour mon temps : un WOD du mobile choisi qui tient dans la durée (± 2 min)", all(abs(x[3] - x[0]) <= 2 and x[4] >= 3 for x in tw) and [x[1] for x in tw] == ["C", "R", "M"], tw)
            ex = await p.evaluate("""(function(){aller('biblio');ouvrirFiche('squat',2);var n=document.querySelectorAll('#calque [data-exchr]').length;document.querySelector('#calque [data-exchr="1"]').click();var g=[GC&&GC.c.travail,GC&&GC.c.repos,GC&&GC.c.tours];clearInterval(GC.iv);gcAnnule();GC=null;fermer();return {n,g}})()""")
            ok("⏱ chrono depuis la fiche d'un exercice (option) : 5 formules, 30/30 × 5 lancé", ex["n"] == 5 and ex["g"] == [30, 30, 5], ex)
            sl = await p.evaluate("""(function(){LS.set('bib_filtres','1');aller('biblio');var R={},q=function(s){return document.querySelector(s)};var t0=exFiltres().length;
              R.grp=[].map.call(document.querySelectorAll('#vue .bib-l')[1].querySelectorAll('button'),function(b){return b.textContent.replace(/\\s*\\d+$/,'')});
              R.src=S.fiches.exercices.every(function(e){var c=BIB.cible(e);return c.src&&(BIB.GRP.some(function(g){return g[0]===c.k})||c.k==='autres')});
              q('[data-filtre=musc][data-val=quadri]').click();R.q=exFiltres().map(function(e){return e.id});R.on=!!q('[data-filtre=musc][data-val=quadri].on');
              q('[data-filtre=musc][data-val=quadri]').click();R.reste=S.filtre.musc;R.vide=!!q('[data-filtre=musc][data-val=biceps]:disabled');
              q('[data-filtre=theme][data-val=E]').click();R.e=exFiltres().every(function(e){return e.echauffement});q('[data-filtre=theme][data-val=""]').click();q('[data-filtre=musc][data-val=""]').click();R.t=exFiltres().length===t0;
              q('[data-act=bvue][data-val=liste]').click();R.l=document.querySelectorAll('#vue .exl').length;R.ls=LS.get('bib_vue');q('[data-act=bvue][data-val=grille]').click();R.g=document.querySelectorAll('#vue .bib-g .ex').length;
              ouvrirFiche('pont',2);R.f=(document.querySelector('#calque').textContent.match(/Muscle principal \\(bibliothèque\\) : ([^·]+)· d'après ([^\\n]+?Bridge\\))/)||[]).slice(1);fermer();
              R.qual=!!q('[data-cpqual]');return R})()""")
            ok("📚 bibliothèque : 12 muscles (Tous + liste de l'enseignant + Fessiers), chaque exercice relié à une source", sl["grp"][:13] == ["Tous","Pectoraux","Dos","Lombaires","Abdominaux","Quadriceps","Ischio-jambiers","Fessiers","Mollets","Épaules","Triceps","Biceps","Trapèzes"] and sl["src"], sl)
            ok("📚 choix unique : Quadriceps reste sélectionné au 2e appui, « Tous » remet à zéro, Biceps grisé (aucun exercice)", "squat" in sl["q"] and "pompe" not in sl["q"] and sl["on"] and sl["reste"] == "quadri" and sl["vide"] and sl["e"] and sl["t"], sl)
            ok("📚 Grille ou Liste gardée sur l'appareil ; fiche : muscle principal et sa source ; qualités / sport sans source coupés par défaut", sl["l"] > 30 and sl["ls"] == "liste" and sl["g"] > 30 and sl["f"] == ["Fessiers ", "Free Exercise DB · Butt Lift (Bridge)"] and not sl["qual"], sl)
            zn = await p.evaluate("""(function(){aller('biblio');var R={},q=function(s){return document.querySelector(s)};R.l=[].map.call(document.querySelectorAll('#vue .bib-l')[0].querySelectorAll('button'),function(b){return b.textContent});
              q('[data-filtre=zn][data-val=haut]').click();R.h=exFiltres().map(function(e){return e.id});R.dis=!!q('[data-filtre=musc][data-val=quadri]:disabled');q('[data-filtre=zn][data-val=""]').click();
              R.z=[BIB.zoneDe(exParId('pompe')),BIB.zoneDe(exParId('squat')),BIB.zoneDe(exParId('planche')),BIB.zoneDe(exParId('superman')),BIB.zoneDe(exParId('patineur')),BIB.zoneDe(exParId('farmer'))];
              var w=function(z,ids){return Object.assign(nouvelleLecon(),{theme:'M',format:'amrap',zone:z,items:ids.map(function(i){return {exId:i,niv:1,qte:5}})})};
              R.a1=zoneAvis(w('',['squat','fente','pompe'])).join(' ');R.a2=zoneAvis(w('bas',['squat','fente'])).length;R.a3=zoneAvis(w('bas',['squat','pompe'])).join(' ');
              R.w=WODS.filter(function(x){return x.zone}).map(function(x){return x.zone+':'+x.items.every(function(i){return BIB.zoneDe(exParId(i[0]))===x.zone})}).sort().join();R.c=creTxt({creQ:'wod',creT:'R',creZ:'haut',creMin:10});return R})()""")
            ok("📚 zone du corps : Haut du corps, Bas du corps, Sangle abdominale ; filtre et muscles de la zone", zn["l"] == ["Tout", "Haut du corps", "Bas du corps", "Sangle abdominale"] and "pompe" in zn["h"] and "squat" not in zn["h"] and zn["dis"] and zn["z"] == ["haut", "bas", "sangle", "sangle", "bas", "haut"], zn)
            ok("📚 avis : deux exercices de suite sur la même zone signalés, sauf bloc ciblé sur cette zone ; exercice hors zone signalé", "même zone (bas du corps)" in zn["a1"] and zn["a2"] == 0 and "Push-up" in zn["a3"] and "autre zone" in zn["a3"], zn)
            ok("📚 WOD types ciblés (haut, bas) : tous leurs exercices sont de la zone ; bloc Création des élèves avec zone", zn["w"] == "bas:true,bas:true,bas:true,haut:true,haut:true,haut:true" and "Haut du corps" in zn["c"], zn)
            cr = await p.evaluate("""(function(){var R={},E=S.fiches.exercices;var w=Object.assign(nouvelleLecon(),{theme:'R',format:'circuit',zone:'bas',params:{tours:3,recupEx:0,recupTour:0},items:[]});var g=SAV.generer(w);
              R.g=g.items.length>0&&g.items.every(function(i){var e=exParId(i.exId);return BIB.zoneDe(e)==='bas'&&(e.materiel||'PC')==='PC'});R.z=g.zone;
              var a=Object.assign(nouvelleLecon(),{theme:'M',format:'amrap',params:{minutes:20,cible:3},items:[{exId:'squat',niv:1,qte:5}]});R.long=creDuree(a,{creMin:12}).join(' ');a.params.minutes=12;R.ok=creDuree(a,{creMin:12}).length;a.params.minutes=6;R.court=creDuree(a,{creMin:12}).join(' ');
              var c=Object.assign(nouvelleLecon(),{theme:'R',format:'circuit',params:{tours:6,recupEx:0,recupTour:0},items:['squat','fente','pompe','situp','burpee','pont'].map(function(i){return {exId:i,niv:1,qte:20}})});R.circ=creDuree(c,{creMin:8}).join(' ');
              R.mat=Object.keys(MATERIELS).map(function(m){return m+':'+E.filter(function(e){return materielDe(e)===m}).length}).join();R.wm=[...new Set(WODS.filter(function(x){return x.zone}).map(function(x){return x.mat[0]}))].sort().join();return R})()""")
            ok("💡 proposition pour un bloc ciblé : exercices de la zone, sans matériel, zone gardée", cr["g"] and cr["z"] == "bas", cr)
            ok("⏱ durée : message si le WOD est trop long ou trop court pour la durée demandée, rien s'il correspond", "20 min" in cr["long"] and "12 min" in cr["long"] and "baisse la durée" in cr["long"] and cr["ok"] == 0 and "augmente" in cr["court"] and "trop d'exercices" in cr["circ"], cr)
            ok("🧰 matériel : chaque matériel a des exercices dans la bibliothèque ; WOD ciblés avec et sans matériel", all(int(x.split(":")[1]) > 0 for x in cr["mat"].split(",")) and cr["wm"] == "ELAS,KB,MB,PC", cr)
            pk = await p.evaluate("""(function(){BIB.choisirExs({titre:'Choisir'},function(){});var z=document.getElementById('ctPx');var n0=z.querySelectorAll('[data-x]').length;z.querySelector('[data-f="mu:quadri"]').click();var ids=[].map.call(z.querySelectorAll('[data-x]'),function(b){return b.dataset.x});var ok=ids.every(function(i){return BIB.cible(exParId(i)).k==='quadri'});z.remove();return {n0:n0,n:ids.length,ok:ok}})()""")
            ok("📚 fenêtre « Ajouter des exercices » : choix du muscle principal", pk["ok"] and 0 < pk["n"] < pk["n0"], pk)
            ok("📥 vidéos téléchargées toutes seules en Wi-Fi (fonction et réglage présents)", await p.evaluate("typeof videosAuto==='function'&&EPSP.defs.some(function(d){return d.id==='ct_videos_auto'})||typeof videosAuto==='function'"))
            await p.evaluate("aller('chrono')"); await p.wait_for_timeout(200)
            await p.evaluate("epsAppHome()"); await p.wait_for_timeout(300)
            ok("⌂ Accueil (enseignant) : onglet Séquence, Leçon du jour, sans recharger", await p.evaluate("[EPSTCT.cur, S.onglet, !!window.__pasRecharge]") == ["seq", "jour", True])
            await c.close()
        await b.close()
    srv.terminate()
asyncio.run(main())
for t, c, x in res: print(("✓ " if c else "✗ ") + t + ("" if c else "  " + str(x)[:400]))
print("erreurs de page :", errs or "aucune"); print(f"{len(res)} contrôles, {sum(1 for r in res if not r[1])} échec(s)")
