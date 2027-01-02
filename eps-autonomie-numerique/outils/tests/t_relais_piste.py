# 🏟 Relais : l'écran « La piste » (01/01/2027). Les plots et les zones se touchent sur la piste ; les courses enregistrées sont EXACTEMENT les mêmes
# qu'avec l'écran d'avant ; duo, marque et départ gardés ; échange des rôles ; lisible et touchable à 390, 800, 1024 et 1280 px ; retour à l'écran d'avant.
#   python3 t_relais_piste.py <racine du dépôt> [préfixe des images]
import sys, subprocess, time, json, re
from pathlib import Path
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; SHOT = sys.argv[2] if len(sys.argv) > 2 else ""; PORT = 8896
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = f"http://localhost:{PORT}/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""):
    R.append(bool(c)); print(("OK    " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:400]), flush=True)
CHK = re.search(r'CHK = """(.*?)"""', (Path(__file__).parent / "t_terrain.py").read_text(encoding="utf-8"), re.S).group(1)  # texte coupé, hors écran ou illisible (même contrôle que t_terrain)
# plots de la piste à 1024 px : 42 px de large, mais ils se touchent sur toute la hauteur des couloirs (une seule bande, 02/01/2027)
PETIT = """()=>[...document.querySelectorAll('#r-piste button,#v-course.ps .top:first-child button,#r-g button')].filter(b=>b.id!=='eps-callb'&&b.offsetWidth&&b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect();return [(b.innerText||b.className).replace(/\\s+/g,' ').slice(0,24),Math.round(r.width*10)/10,Math.round(r.height*10)/10,b.matches('.ps-tr:not(.l3) .ps-p')?41:47.5]}).filter(x=>x[1]<x[3]||x[2]<47.5)"""
SEED = """(()=>{const C=DATA.classes[0];DATA.cur=C.id;C.eleves.forEach((e,i)=>{e.ma=19+i%4;e.ml=22+i%3});const G=[];for(let i=0;i<2;i++)G.push({id:'g'+i,name:'Groupe '+(i+1),members:C.eleves.slice(i*4,i*4+4).map(e=>e.id)});
 C.groupes=clone(G);C.lecons=[{id:'lj',date:todayISO(),cfg:clone(DEFCFG),groupes:G}];C.courses=[];DATA.lecon='lj';C.curg='all';GID_AT=Date.now();persist()})()"""
NET = "CO().map(c=>{const o=Object.assign({},c);delete o.cid;delete o.heure;return o})"
# (plot atteint = cible + écart, zone, départ, plot de marque, réponses, plot hors zone)
CAS = [(1, "Zone 10", "Debout", 6, [("dv", "Oui"), ("de", "Non")], None), (-2, "Zone 100", "Trépied", 7, [("zr", "Non"), ("za", "Non")], None), (0, "Zone 1", "Debout", 4, [], None),
       (-1, "Hors zone", "Balancé", 3, [("dv", "Oui"), ("dw", "Le donneur était derrière et a attendu")], 2), (3, "Hors zone", "Debout", 5, [("dv", "Non"), ("dw", "Le donneur a ralenti")], 4), (-0.5, "Zone 10", "Debout", 5, [("dv", "Oui"), ("de", "Oui")], None)]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(w, h, teach=0, piste=1, tr=1, cfg=""):
        c = b.new_context(viewport=dict(width=w, height=h), service_workers="block", has_touch=True); c.add_init_script(f"window.epsLcNoAuto=true;{'window.EPS_TR=1;' if tr else ''}" + ("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}" if teach else ""))
        p = c.new_page(); p._e = []; p.on("pageerror", lambda x: p._e.append(str(x)[:200])); p.on("console", lambda m: p._e.append(m.text[:200]) if "TypeError" in m.text or "ReferenceError" in m.text else None); p._n = 0
        p.goto(B); p.wait_for_timeout(2500); p.evaluate("EPSD.demo.create()"); p.wait_for_timeout(1200); p.goto(B + "relais/?vue=eleve" if not teach else B + "relais/"); p.wait_for_timeout(3000)
        p.evaluate(SEED); p.evaluate(f"EPSP.set('ecran_course',{piste});EPSP.set('tab_relance',0)"); p.evaluate(cfg or "0"); return c, p
    def tap(p, s, i=0): p.locator(s).locator("visible=true").nth(i).click(timeout=6000); p._n += 1
    def go(p): p.evaluate("WAIT_CL=DATA.cur;WAIT_PICK=false;showWait()"); p.wait_for_timeout(200); tap(p, "[data-wlec]"); p.wait_for_timeout(300)
    # ---- mêmes données que l'écran d'avant, sur six courses ; appuis comptés sur les trois premières
    def avant(p, CAS=CAS, DUOS=None):
        go(p); tap(p, "#c-g [data-g]"); tap(p, "#c-go"); p.wait_for_timeout(200)
        for i, (ec, z, dep, pm, Q, pt) in enumerate(CAS):
            u, w = (DUOS or [(0, 1)] * 9)[i]; tap(p, "#r-r1 + .rpick [data-rp]", u); tap(p, "#r-r2 + .rpick [data-rp]", w)
            if ec == int(ec): tap(p, f"#r-ecart [data-v='{ec}']")
            else: tap(p, "#r-ecart [data-v='0']"); tap(p, "#r-minus")
            tap(p, f"#r-zhot [data-v='{z}']"); tap(p, f"#r-dep [data-v='{dep}']"); tap(p, f"#r-pm [data-v='{pm}']")
            for k, v in Q: tap(p, f"#r-advice [data-d={k}][data-v='{v}']")
            if pt: tap(p, f"#r-pt [data-v='{pt}']")
            tap(p, "#r-save"); p.wait_for_timeout(150)
            if p.locator("#a-ok").is_visible(): tap(p, "#a-ok")
    def rep(p, Q): p.locator("[data-ps-q]").nth(p.evaluate("o=>[...document.querySelectorAll('[data-ps-q]')].findIndex(b=>JSON.stringify(Object.entries(JSON.parse(b.dataset.psQ)).sort())===JSON.stringify(Object.entries(o).sort()))", dict(Q))).click(timeout=6000); p._n += 1
    def piste(p, CAS=CAS, DUOS=None):
        go(p); tap(p, "[data-psg]"); p.wait_for_timeout(150)
        for i, (ec, z, dep, pm, Q, pt) in enumerate(CAS):
            if DUOS or not i:
                u, w = (DUOS or [(0, 1)])[i]; I = p.evaluate("[...$('#r-r1').children].filter(o=>o.tagName==='OPTION'&&o.value!=='').map(o=>o.value)"); I2 = p.evaluate("[...$('#r-r2').children].filter(o=>o.tagName==='OPTION'&&o.value!=='').map(o=>o.value)")
                if i: tap(p, f"[data-ps-n='{I[u]}']") # depuis la piste : toucher un autre prénom = nouveau donneur
                for n, x in ((1, I[u]), (2, I2[w])):
                    if p.locator(f"[data-ps-c='{n}|{x}'].on").count() == 0: tap(p, f"[data-ps-c='{n}|{x}']")
                tap(p, "[data-ps=noter]")
            cib = p.evaluate("psR().cible")
            if p.evaluate("ST.pm") != pm: tap(p, f"[data-ps-pm='{pm}']")
            if cib + ec == int(cib + ec): tap(p, f"[data-ps-v='{int(cib + ec)}']")
            else: tap(p, f"[data-ps-v='{int(cib)}']"); tap(p, "[data-ps=m]")
            tap(p, f"[data-ps-z='{z}']")
            if Q: rep(p, Q)
            if pt: tap(p, f"[data-ps-pt='{pt}']")
            if p.evaluate("ST.dep") != dep:
                if p.evaluate("psNext()") != "dep": tap(p, "[data-ps=dep]")
                tap(p, f"[data-ps-dep='{dep}']")
            tap(p, "[data-ps=save]"); p.wait_for_timeout(150)
    c, p = page(1280, 800, piste=0); avant(p); A = p.evaluate(NET); ok("écran d'avant : six courses, aucune erreur", len(A) == 6 and not p._e and not p.is_visible("#r-piste"), p._e); c.close()
    c, p = page(1280, 800); piste(p); N = p.evaluate(NET); ok("la piste : six courses, aucune erreur", len(N) == 6 and not p._e, p._e)
    for i, (x, y) in enumerate(zip(A, N)): ok(f"course {i + 1} : exactement la même donnée", x == y, [(k, x.get(k), y.get(k)) for k in set(x) | set(y) if x.get(k) != y.get(k)])
    ok("mêmes calculs : évaluation de l'élève", p.evaluate("(()=>{const s=evStats(byId(CO()[0].i1));return s.n===6&&s.pZ100!=null})()"))
    # ---- duo gardé, conseil, annulation, rôles, ordre de passage
    t = p.inner_text("#r-piste"); ok("trois derniers essais, un couloir chacun, et projet à l'écran", [x.strip() for x in p.locator(".ps-es em").all_inner_texts()] == ["essai 6", "essai 5", "essai 4"] and "Vitesse cible" in t and "Nos 6 essais" in t, (t, p.locator(".ps-es em").all_inner_texts()))
    tap(p, "[data-ps=essais]"); p.wait_for_timeout(150); x = p.inner_text("#femodal"); ok("nos essais : tous, avec leur nombre", "6 essais" in x and "essai 1" in x and "nos essais" in x, x); tap(p, "#fe-close")
    tap(p, "[data-ps=undo]"); p.wait_for_timeout(100); ok("annuler la course : retirée et saisie remise", p.evaluate("CO().length===5&&ST.ecart===-0.5&&ST.zone==='Zone 10'")); tap(p, "[data-ps=save]"); p.wait_for_timeout(100)
    d0 = p.evaluate("[$('#r-r1').value,$('#r-r2').value,ST.pm]"); tap(p, "[data-ps=swap]"); d1 = p.evaluate("[$('#r-r1').value,$('#r-r2').value,ST.pm]"); ok("échanger les rôles : un appui, marque gardée", d1 == [d0[1], d0[0], d0[2]], (d0, d1))
    tap(p, "#r-piste .ps-nx"); d2 = p.evaluate("[$('#r-r1').value,$('#r-r2').value,ST.pm]"); ok("au tour d'un autre duo : un appui, marque à choisir", d2[0] and d2[1] and d2[:2] != d1[:2] and d2[2] is None, d2); ok("personne jamais rencontrée : aucun essai des autres sur la piste", p.locator(".ps-es").count() == 0)
    tap(p, ".ps-r.b button"); p.wait_for_timeout(100); ok("toucher un coureur le change", "Qui remplace" in p.inner_text("#ps-b .ps-x2")); tap(p, "[data-ps-n]:not(.un):not(.de)"); ok("… et garde l'autre", p.evaluate("$('#r-r1').value") == d2[0])
    tap(p, "#ps-bil"); nb = p.locator("#fe-pop [data-psbil]").count(); tap(p, "#fe-pop [data-psbil]"); x = p.inner_text("#femodal"); ok("« Mon bilan » sur la tablette : prénoms du groupe, puis le bilan", nb == 4 and "Réussi" in x and "Mes courses" in x and p.evaluate("$('#r-r1').value") == d2[0], (nb, x[:300])); tap(p, "#fe-close")
    # ---- décompte
    p.evaluate("EPSP.set('piste_pendant',1);DSP().T=1;onCourse()"); tap(p, "[data-ps=go]"); p.wait_for_timeout(300); ok("Partez : le décompte tourne", p.evaluate("PSS.run") == 1 and p.is_visible("[data-ps=stop]")); p.wait_for_timeout(1100); ok("fin du décompte : plot à toucher", p.evaluate("psNext()") in ("ecart",) and "Touche le plot atteint" in p.inner_text("#r-piste")); p.evaluate("DSP().T=12;EPSP.set('piste_pendant',0)")
    c.close()
    # ---- appuis pour trois courses de suite du même duo (même départ, marque conseillée suivie), depuis « Leçon en cours »
    S3 = [(-1, "Zone 10", "Debout", 5 + i, [("dv", "Oui"), ("de", "Non")], None) for i in range(3)]
    c, p = page(1280, 800, piste=0); avant(p, S3); na = p._n; A = p.evaluate(NET); c.close(); c, p = page(1280, 800); piste(p, S3); nn = p._n; ok(f"trois courses de suite : {na} appuis avant, {nn} sur la piste, mêmes données", nn <= na - 10 and p.evaluate(NET) == A, (na, nn)); c.close()
    # ---- groupe de 4 : deux coureurs différents à chaque course (prénoms toujours à l'écran)
    # ---- bilan : personne par personne (carnet de l'élève, fiche de l'enseignant)
    DU = [(0, 1), (2, 0), (3, 2)]; c, p = page(1280, 800, piste=0); avant(p, S3, DU); na = p._n; A = p.evaluate(NET); c.close(); c, p = page(1280, 800); piste(p, S3, DU); nn = p._n; ok(f"groupe de 4, coureurs différents à chaque course : {na} appuis avant, {nn} sur la piste, mêmes données", nn <= na - 4 and p.evaluate(NET) == A, (na, nn, [(i, k, x[k], y.get(k)) for i, (x, y) in enumerate(zip(A, p.evaluate(NET))) for k in x if x[k] != y.get(k)]))
    v = p.evaluate("psR().cible"); tap(p, "[data-ps-pm='4']"); tap(p, f"[data-ps-v='{int(v)}']"); tap(p, "[data-ps-z='Zone 10']"); x = p.evaluate("ps2(psR().cible+ST.ecart)"); tap(p, "[data-ps-n]", 3); tap(p, "[data-ps-c^='2|']", 0); tap(p, "[data-ps=noter]"); y = p.evaluate("[ps2(psR().cible+ST.ecart),ST.zone,ST.pm,psR().e1.prenom,psR().e2.prenom]"); ok("prénom corrigé après coup : plot atteint, zone et marque gardés", y[0] == x and y[1] == "Zone 10" and y[2] == 4, (x, y))
    h = p.evaluate("(()=>{const e=byId(CO()[0].i1),h=epsCarnetApp(CL().name,(e.prenom+' '+e.nom).trim()),d=document.createElement('div');d.innerHTML=h;return [d.innerText||d.textContent,ficheHTML(e).includes('Ses essais avec chaque personne')]})()"); ok("bilan de l'élève : deux personnes, rôle et nombre d'essais", "Hugo donne à Inès" in h[0] and "Léa donne à Hugo" in h[0] and h[0].count("1 essai") >= 2 and h[1], h)
    # chiffres du bilan recalculés ici, à part, d'après les courses
    L = p.evaluate("CO()"); k = L[0]["i1"]; M = [x for x in L if k in (x["i1"], x["i2"])]; ec = [x["ecart"] for x in M]; q = p.evaluate("(()=>{const e=byId(CO()[0].i1);return essSt(evCourses(e),ekey(e))})()")
    ok("bilan en chiffres : courses, rôles, cible, écart moyen, zones", q["n"] == len(M) and q["d"] == sum(x["i1"] == k for x in M) and q["at"] == sum(v >= 0 for v in ec) and q["dp"] == sum(v > 0 for v in ec) and abs(q["ec"] - sum(ec) / len(ec)) < 1e-9 and q["z100"] == sum(x["zone"] == "Zone 100" for x in M) and q["hz"] == sum(x["zone"] == "Hors zone" for x in M), q)
    ok("bilan en chiffres : vitesses, tableaux, conseils à l'écran", all(x in h[0] for x in ("Mon relais", "cible atteinte", "Réussi", "À retravailler", "Recule ta marque", "Mieux avec", "Mes courses (2)", "Tous mes chiffres", "Avec chaque personne", "Donneur, receveur", "Conseils reçus")), h[0][:600]); c.close()
    # ---- toutes les tailles : lisible, touchable, rien qui dépasse
    for w, h in ((1280, 800), (1180, 820), (1024, 768), (1024, 660), (800, 1280), (390, 800), (844, 390)):
        c, p = page(w, h); n = f"{w} × {h}"; go(p); E = []
        def voir(t):
            p.wait_for_timeout(260); x = p.evaluate(CHK, "#r-piste"); y = p.evaluate(PETIT)
            if w >= 800 and h > 600 and t != "groupe" and p.evaluate("Math.round(document.querySelector('#ps-b').getBoundingClientRect().bottom+scrollY)") > h + 1: E.append((t, "dépasse en bas"))
            if x or y: E.append((t, x, y))
            if SHOT: p.screenshot(path=f"{SHOT}{w}_{t}.png")
        voir("groupe"); tap(p, "[data-psg]"); voir("duo"); voir("choix"); tap(p, "[data-ps-duo]"); voir("cible"); tap(p, "[data-ps=noter]"); voir("marque"); tap(p, "[data-ps-pm='5']"); voir("pret")
        tap(p, "[data-ps-v]", 3); voir("zone"); tap(p, "[data-ps-z='Hors zone']"); voir("hors"); tap(p, "[data-ps-q]", 0); voir("plot"); tap(p, "[data-ps-pt='2']"); voir("depart"); tap(p, "[data-ps-dep]"); voir("complet"); tap(p, "[data-ps=save]"); voir("apres")
        ok(f"{n} : lisible, boutons de 48 px au moins, rien ne dépasse", not E and not p._e, (E[:2], p._e)); c.close()
    # ---- réglages de la leçon
    for nom, cfg, att in (("zones en liste", "CLE().cfg.zoneImg=false", "ST.zone==='Zone 2'"), ("sans marque ni départ", "CLE().cfg.pm=false;CLE().cfg.dep=false", "ST.zone==='Zone 10'")):
        c, p = page(1280, 800, cfg=cfg); go(p); tap(p, "[data-psg]"); tap(p, "[data-ps-duo]"); tap(p, "[data-ps=noter]")
        if p.locator("[data-ps-pm]:visible").count(): tap(p, "[data-ps-pm='4']")
        tap(p, "[data-ps-v]", 4); tap(p, ".ps-z", 1); ok(f"{nom} : bonne zone", p.evaluate(att), p.evaluate("ST")); tap(p, "[data-ps-q]", 0)
        if p.locator("[data-ps-dep]:visible").count(): tap(p, "[data-ps-dep]")
        tap(p, "[data-ps=save]"); ok(f"{nom} : enregistrée", p.evaluate("CO().length") == 1 and not p._e, p._e); c.close()
    c, p = page(1280, 800, cfg="0"); go(p); tap(p, "[data-psg]"); tap(p, "[data-ps-duo]"); tap(p, "[data-ps=noter]"); tap(p, "[data-ps-pm='4']"); ok("après la course (habituel) : pas de « Partez », plot à toucher tout de suite", not p.is_visible("[data-ps=go]") and p.evaluate("psNext()") == "ecart"); c.close()
    # ---- retour à l'écran d'avant
    c, p = page(1280, 800, teach=1); p.evaluate("DATA.lecon='lj';go('course')"); p.wait_for_timeout(300); ok("enseignant : la piste et le bouton « Écran d'avant »", p.is_visible("#ps-bascule") and p.is_visible("#r-piste")); tap(p, "#ps-bascule"); p.wait_for_timeout(200)
    ok("un appui : l'écran d'avant revient", not p.is_visible("#r-piste") and p.is_visible("#card-ecart") and p.evaluate("EPSP.get('ecran_course',1)") == 0); tap(p, "#ps-bascule"); p.wait_for_timeout(200); ok("un appui : la piste revient", p.is_visible("#r-piste") and not p.is_visible("#card-ecart") and not p._e, p._e); c.close()
    c, p = page(1280, 800, tr=0); p.evaluate("WAIT_CL=DATA.cur;showWait()"); p.wait_for_timeout(200); tap(p, "[data-wlec]"); ok("style d'avant : écrans d'avant", p.evaluate("viewNow()") == "home" and not p.evaluate("document.body.classList.contains('ps-on')")); c.close()
    # ---- outils à manipuler
    c = b.new_context(viewport=dict(width=1180, height=820), service_workers="block"); c.add_init_script("window.EPS_TR=1;window.epsLcNoAuto=true"); p = c.new_page(); E = []; p.on("pageerror", lambda x: E.append(str(x)[:200])); p.goto(B); p.wait_for_timeout(2500); p.evaluate("EPSD.demo.create()"); p.wait_for_timeout(1000)
    for nom, vu in (("Enregistrer une course", "!!document.querySelector('#r-piste .ps-x')&&!!psR()"), ("Le chrono", "document.querySelector('#chr').classList.contains('on')&&CH.r1!=null"), ("Consulter les vitesses", "viewNow()==='liste'")):
        p.goto(B + "relais/?vue=eleve&libre=1&outils=1"); p.wait_for_timeout(3500); p.evaluate("n=>[...document.querySelectorAll('#eps-outils button')].find(b=>b.innerText.includes(n)).click()", nom); p.wait_for_timeout(2600); ok(f"outil « {nom} » : ouvert d'un appui", p.evaluate(vu) and not E, (E, p.evaluate("viewNow()")))
    c.close(); b.close()
srv.terminate(); print(f"{sum(R)} ✓ · {len(R) - sum(R)} ✗"); sys.exit(0 if all(R) else 1)
