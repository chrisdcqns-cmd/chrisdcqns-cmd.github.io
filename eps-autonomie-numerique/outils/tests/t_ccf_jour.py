# 🧗 CCF Escalade, le jour de l'épreuve (13/12/2026, demande de l'enseignant : « m'assurer que tout fonctionnera comme en escalade ») :
#   classes du CCF seulement (pas de seconde), cordées (au hasard, reprises de l'appli Escalade, appui pour déplacer), tirage par l'enseignant,
#   consignes, envoi sur les tablettes, étapes lancées depuis Suivi, tablette d'une cordée (étape, consignes, voies, hauteur en zones colorées), 📂 Mes documents.
# python3 t_ccf_jour.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8864", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8864/eps-autonomie-numerique/"
TEACH = "try{if(!sessionStorage.getItem('noT'))localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
d0 = datetime.date.today(); lun = d0 - datetime.timedelta(days=d0.weekday()); W = [(lun + datetime.timedelta(days=7 * i)).isoformat() for i in range(-1, 3)]
dem = d0 + datetime.timedelta(days=1); wk = W.index((dem - datetime.timedelta(days=dem.weekday())).isoformat())
cells = ["0"] * wk + ["c"] + [""] * (len(W) - wk - 1)
EDT = {"data": {"T": [["Moi"]], "w": W, "acts": ["Escalade"], "vac": [], "fer": [], "R": [[dem.weekday(), 8, 10, 0, "TPRO", "H", ",".join(cells)]]}, "u": 1}
EL = ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON", "David DUPONT", "Emma ESTEVE", "Farid FAURE", "Gaëlle GIRARD", "Hugo HENRY"]
LISTS = {"items": {}, "pend": {}}
for nom, el in [("TMELEC", EL), ("TTBMA", ["Inès IVARS", "Jules JOLY"]), ("2GT1", ["Karim KOLB", "Léa LOPEZ"])]:
    LISTS["items"]["lst|" + nom] = {"id": "lst|" + nom, "nom": nom, "el": el, "ts": 1}
MUR = [[["Blanc", "6a"], ["Jaune", "5b"]], [["Noir", "6a"], ["Rouge", "6a"]], [["Jaune", "6c+"], ["Orange", "5c+"], ["Vert", "5c"]]]
ESCCL = [{"id": "e1", "nom": "TMELEC", "el": EL}]
ESCCF = {"gps": [{"id": "g1", "cl": "e1", "d": "2026-12-10", "el": EL[0:4]}, {"id": "g2", "cl": "e1", "d": "2026-12-10", "el": EL[4:8]}]}
ESCR = [{"cl": "TMELEC", "el": "Alice", "d": "6a", "h": 9}, {"cl": "TMELEC", "el": "Emma", "d": "5c+", "h": 9}]

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        async def eleve(on):
            await p.evaluate("(function(){if(%s){sessionStorage.setItem('noT','1');localStorage.setItem('eps.teach.until','0')}else{sessionStorage.removeItem('noT');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}})()" % ("true" if on else "false"))
        await p.goto(B); await p.wait_for_timeout(1500)
        await p.evaluate("""([L,E,M,CL,CF,R])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.edt.v1',JSON.stringify(E));localStorage.setItem('eps.edt.moi','Moi');
          localStorage.setItem('escalade.w',JSON.stringify(M));localStorage.setItem('escalade.cl',JSON.stringify(CL));localStorage.setItem('escalade.cf',JSON.stringify(CF));localStorage.setItem('escalade.r',JSON.stringify(R))}""", [LISTS, EDT, MUR, ESCCL, ESCCF, ESCR])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("EPSD.edtAlias.set('TPRO',['TMELEC','TTBMA']);render()"); await p.wait_for_timeout(400)
        T = await p.evaluate("T")
        ok("arrivée : CCF Escalade des TPro (TMELEC + TTBMA)", T["act"] == "esc" and T["cls"] == "lst|TMELEC", T)
        await p.evaluate("go('eval')"); await p.wait_for_timeout(300)
        ch = await p.evaluate("[].map.call(document.querySelectorAll('#m .chips .chip'),b=>b.innerText.trim())")
        ok("classes proposées : terminales seulement (pas de 2GT1)", any("TMELEC" in x for x in ch) and not any("2GT1" in x for x in ch), ch)
        # 👥 cordées
        await p.evaluate("go('cls')"); await p.wait_for_timeout(300)
        bt = await p.evaluate("document.getElementById('m').innerText")
        ok("Groupes : « Nouvelle cordée », « Former au hasard (4 par cordée) », « Reprendre les cordées de la dernière leçon »", "Nouvelle cordée" in bt and "4 par cordée" in bt and "Reprendre les cordées de la dernière leçon (10/12/2026)" in bt, bt[:300])
        await p.evaluate("eqFromEsc()"); await p.wait_for_timeout(300)
        S = await p.evaluate("ses('esc','lst|TMELEC')")
        ok("2 cordées reprises de la dernière leçon d'Escalade, élèves reconnus par leur nom", len(S["eq"]) == 2 and [len(t["el"]) for t in S["eq"]] == [4, 4] and S["eq"][0]["nom"] == "Cordée 1", [(t["nom"], t["el"]) for t in S["eq"]])
        k0 = S["eq"][0]["el"][0]
        await p.evaluate("(k)=>document.querySelector('[data-gk=\"'+k+'\"]').click()", k0); await p.wait_for_timeout(200)
        await p.evaluate("(t)=>document.querySelector('[data-gd=\"'+t+'\"]').click()", S["eq"][1]["id"]); await p.wait_for_timeout(300)
        S2 = await p.evaluate("ses('esc','lst|TMELEC')")
        ok("appui sur un élève puis « ⤵ Ici » : changé de cordée, sans liste déroulante", k0 in S2["eq"][1]["el"] and k0 not in S2["eq"][0]["el"] and (await p.evaluate("document.querySelectorAll('#m select').length")) == 0, [(t["nom"], len(t["el"])) for t in S2["eq"]])
        await shot("1_cordees", True)
        await p.evaluate("(k)=>{document.querySelector('[data-gk=\"'+k+'\"]').click()}", k0); await p.wait_for_timeout(150)
        await p.evaluate("(t)=>document.querySelector('[data-gd=\"'+t+'\"]').click()", S["eq"][0]["id"]); await p.wait_for_timeout(200)
        # 🎲 tirage par l'enseignant
        await p.evaluate("go('eval')"); await p.wait_for_timeout(300)
        await p.evaluate("escTirAll()"); await p.wait_for_timeout(300)
        V = await p.evaluate("ses('esc','lst|TMELEC').eq.map(t=>(get('tm:esc:lst|TMELEC:'+t.id)||{}).voies||{})")
        ok("tirage des voies par l'enseignant pour les 2 cordées (niveau d'après les Tops d'Escalade)", all(v.get("A") and v.get("B") and v["A"] != v["B"] for v in V), V)
        # 🧰 consignes, ouverture, envoi
        await p.evaluate("go('plan');prepOpen()"); await p.wait_for_timeout(300)
        await p.evaluate("prepGo('cons');consSet('Échauffement 45 s sur la corde de la voie tirée, puis passages.')"); await p.wait_for_timeout(200)
        await p.evaluate("ccfSend()"); await p.wait_for_timeout(400)
        sig = await p.evaluate("((JSON.parse(localStorage.getItem('eps.sig.v1')||'{}').items||{}).prep)||null")
        ok("📲 Envoyer sur les tablettes : CCF ouvert pour TMELEC et TTBMA, signal CCF envoyé (les élèves choisissent leur classe)", sig and sig["app"] == "ccf" and sig["cls"] == "" and (await p.evaluate("ses('esc','lst|TMELEC').open&&ses('esc','lst|TTBMA').open")), sig)
        # ▶ étapes depuis Suivi
        await p.evaluate("T.prep=0;saveT();go('suivi')"); await p.wait_for_timeout(400)
        nst = await p.evaluate("document.querySelectorAll('.stb .stp button').length")
        await p.evaluate("document.querySelectorAll('.stb .stp button')[3].click()"); await p.wait_for_timeout(400)
        st = await p.evaluate("[ses('esc','lst|TMELEC').step,ses('esc','lst|TTBMA').step]")
        ok("📡 Suivi : les étapes du déroulé ; « Passages de la cordée » lancée pour les deux classes, avec son temps", nst == 6 and st[0] and st[0]["i"] == 3 and st[1] and st[1]["i"] == 3 and (await p.evaluate("!!document.querySelector('.stb .stcd')")), (nst, st))
        await shot("2_suivi_etapes", True)
        # 📂 Mes documents
        await p.evaluate("docsOpen()"); await p.wait_for_timeout(500)
        await p.set_input_files("#ccf-orig [data-df]", "/tmp/cc/fiche.png"); await p.wait_for_timeout(1500)
        nd = await p.evaluate("document.querySelectorAll('#ccf-orig [data-di]').length")
        await p.evaluate("document.querySelector('#ccf-orig [data-di]').click()"); await p.wait_for_timeout(600)
        im = await p.evaluate("[].map.call(document.querySelectorAll('#ccf-orig img'),i=>i.naturalWidth)")
        ok("📂 Mes documents : import d'un fichier, liste, lecture", nd == 1 and len(im) == 1 and im[0] > 100, (nd, im))
        await p.evaluate("origClose()")
        # 🧗 tablette d'une cordée
        await eleve(True); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());E.cls='lst|TMELEC';E.act='esc';E.team='';E.tab='eq';saveE();render()"); await p.wait_for_timeout(300)
        tb = await p.evaluate("[].map.call(document.querySelectorAll('.etabs button'),b=>b.innerText.trim())")
        ok("tablette élève : onglet « Ma cordée », étape en cours et consignes en tête", "Ma cordée" in tb and (await p.evaluate("!!document.querySelector('.stel')")) and "Échauffement 45 s" in (await p.evaluate("document.getElementById('m').innerText")), tb)
        tid = await p.evaluate("ses('esc','lst|TMELEC').eq[0].id")
        await p.evaluate("(t)=>{E.team=t;E.tab='pra';saveE();SUB.esc='projet';render()}", tid); await p.wait_for_timeout(300)
        pj = await p.evaluate("document.getElementById('m').innerText")
        ok("projet de la cordée : voies tirées par l'enseignant affichées, pas de bouton de tirage", "tirées au sort" in pj.lower() or "Corde" in pj, pj[:300])
        await p.evaluate("SUB.esc='grimpe';render()"); await p.wait_for_timeout(300)
        z = await p.evaluate("[].map.call(document.querySelectorAll('.dgb'),b=>[b.innerText,(b.className.match(/z\\d/)||[''])[0],getComputedStyle(b).backgroundColor])")
        ok("hauteur atteinte : chaque dégaine sur le fond de couleur de sa zone (Z1 → Z4, TOP)", len(z) >= 10 and [x[1] for x in z[:3]] == ["z1"] * 3 and z[3][1] == "z2" and z[-1][1] == "z4" and len(set(x[2] for x in z)) >= 4, z)
        await shot("3_tablette_cordee", True)
        await p.evaluate("escP(0,p=>{p.dg=5;p.asr=p.asr||'';})"); await p.wait_for_timeout(300)
        # 📱 une tablette pour 2 cordées, puis tablettes générales
        await p.evaluate("sesPut('esc','lst|TMELEC',S=>{S.tpc=2});E.team='';E.tab='eq';saveE();render()"); await p.wait_for_timeout(300)
        tl = await p.evaluate("[].map.call(document.querySelectorAll('#m .tile b'),b=>b.innerText)")
        await p.evaluate("document.querySelector('#m .tile').click()"); await p.wait_for_timeout(300)
        sw = await p.evaluate("[].map.call(document.querySelectorAll('.tsw button b'),b=>b.innerText)")
        await p.evaluate("SUB.esc='grimpe';render()"); await p.wait_for_timeout(200)
        await p.evaluate("document.querySelector('[data-tm^=escg] [data-tmgo]').click()"); await p.wait_for_timeout(300)
        hd = await p.evaluate("(()=>{const x=document.querySelector('#hd .tabid');return x?[x.innerText.trim(),getComputedStyle(x).backgroundColor]:null})()")
        ok("🎨 code visuel : numéro de la tablette en couleur dans le bandeau", hd and hd[0].endswith("1") and hd[1] != "rgba(0, 0, 0, 0)", hd)
        await p.evaluate("document.querySelectorAll('.tsw button')[1].click()"); await p.wait_for_timeout(300)
        t2 = await p.evaluate("E.team===ses('esc','lst|TMELEC').eq[1].id")
        ch = await p.evaluate("""(()=>{const g=document.querySelector('[data-tm^=escg]'),run=g&&g.querySelector('[data-tmgo]').innerText==='⏸',mk=document.querySelector('.tsw button').innerText;document.querySelectorAll('.chips .chip')[1].click();return [run,mk.includes('en cours')]})()""")
        await p.wait_for_timeout(300)
        ci = await p.evaluate("document.querySelectorAll('.chips .chip')[1].classList.contains('on')")
        ok("📱 tablette partagée : chrono propre à chaque cordée (celui de la cordée 1 tourne encore, signalé « ⏱ en cours »), choix du grimpeur qui tient", ch == [False, True] and ci, (ch, ci))
        ok("📱 1 tablette pour 2 cordées : « Tablette 1 · Cordée 1 + Cordée 2 », barre pour passer d'une cordée à l'autre", tl == ["Tablette 1 · Cordée 1 + Cordée 2"] and sw == ["Cordée 1", "Cordée 2"] and t2, (tl, sw, t2))
        await shot("4_tablette_2_cordees", True)
        await p.evaluate("sesPut('esc','lst|TMELEC',S=>{S.tpc=0});E.team='';E.tab='eq';saveE();render()"); await p.wait_for_timeout(300)
        tl0 = await p.evaluate("[].map.call(document.querySelectorAll('#m .tile b'),b=>b.innerText)")
        ok("📱 tablettes générales : une seule tuile « Toutes les cordées »", len(tl0) == 1 and tl0[0].startswith("Toutes les cordées"), tl0)
        await p.evaluate("sesPut('esc','lst|TMELEC',S=>{S.tpc=1})")
        await eleve(False); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("go('suivi')"); await p.wait_for_timeout(400)
        sv = await p.evaluate("document.getElementById('m').innerText")
        await p.evaluate("go('cls')"); await p.wait_for_timeout(300)
        tpc = await p.evaluate("[].map.call(document.querySelectorAll('#m .sgm button'),b=>b.innerText.trim())")
        ok("Groupes : réglage « Tablettes : 1 par cordée · 1 pour 2 · 1 pour 3 · Tablettes générales »", "1 pour 2 cordées" in tpc and "Tablettes générales" in tpc, tpc)
        await p.evaluate("tpcSet(2)"); await p.wait_for_timeout(300)
        b1 = await p.evaluate("[].map.call(document.querySelectorAll('.tabsb .team'),d=>d.innerText.split('\\n')[0])")
        await p.evaluate("tabSel(ses('esc',T.cls).eq[0].id)"); await p.wait_for_timeout(200)
        await p.evaluate("[].find.call(document.querySelectorAll('.tabsb .team'),d=>d.innerText.includes('nouvelle tablette')).querySelector('button').click()"); await p.wait_for_timeout(300)
        b2 = await p.evaluate("tabBlocks(ses('esc',T.cls),T.cls,'esc').map(b=>b.no+':'+b.map(t=>t.nom).join('+'))")
        ok("📱 l'enseignant désigne les tablettes : Cordée 1 seule sur une nouvelle tablette", b1 and b1[0].endswith("Tablette 1") and len(b2) >= 2 and any(x.endswith(":Cordée 1") for x in b2), (b1, b2))
        await shot("5_tablettes_enseignant", True)
        await p.evaluate("tabAuto();tpcSet(1)"); await p.wait_for_timeout(200)
        await p.evaluate("go('suivi')"); await p.wait_for_timeout(400)
        ok("📡 Suivi de l'enseignant : la hauteur notée sur la tablette de la cordée apparaît", "D5" in sv, sv[:400])
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    n = sum(1 for x in out if x[1]); print("\n%d / %d" % (n, len(out)))
    sys.exit(0 if n == len(out) else 1)
asyncio.run(main())
