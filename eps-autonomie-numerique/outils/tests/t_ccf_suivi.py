# 📡 CCF : écran de suivi de l'épreuve (demande de l'enseignant, 07/12/2026 : « un tableau de suivi pour voir les résultats »)
#   onglet « Suivi » de la barre commune ; une ligne par élève, regroupée par équipe ; résultats lus dans les feuilles d'équipe ;
#   un appui sur un élève = sa fiche d'évaluation, sur une équipe = sa feuille, et « ← Retour » revient au suivi.
# python3 t_ccf_suivi.py <racine du dépôt> [dossier des captures]      (classe de test aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8862", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8862/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
ROWS = "[].map.call(document.querySelectorAll('.svt tbody tr'),function(r){return {c:r.className,t:[].map.call(r.cells,function(x){return x.innerText.trim()})}})"

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:600]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        await p.goto(B); await p.wait_for_timeout(2500)
        await p.evaluate("""(function(){var V=JSON.parse(localStorage.getItem('eps.lists.v1')||'{"items":{},"pend":{}}');V.items=V.items||{};V.pend=V.pend||{};var id='lst|tccf';V.items[id]={id:id,nom:'TTEST',el:['Alice AZERTY','Bruno BERNARD','Chloé CARON','David DUPONT','Emma ESTEVE','Farid FAURE','Gaëlle GIRARD','Hugo HENRY'],ts:Date.now()};V.pend[id]=1;localStorage.setItem('eps.lists.v1',JSON.stringify(V))})()""")
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        cls = await p.evaluate("(lists().find(o=>o.nom==='TTEST')||{}).id")
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true})" % cls); await p.wait_for_timeout(300)
        await p.evaluate("eqAuto()"); await p.evaluate("sesPut(T.act,T.cls,S=>S.eq.forEach(t=>t.voies=1))"); await p.evaluate("sesSet('open',true)"); await p.wait_for_timeout(400)

        # ---------- 1. l'onglet Suivi de la barre ouvre l'écran de suivi de la CCF
        nav = await p.evaluate("(function(){var b=document.querySelector('.epst-nav button[data-t=\"suivi\"]');return b?{t:b.innerText.trim(),v:b.offsetParent!==null}:null})()")
        ok("barre : onglet « Suivi » visible dans la CCF", nav and "Suivi" in nav["t"] and nav["v"], nav)
        await p.click('.epst-nav button[data-t="suivi"]'); await p.wait_for_timeout(800)
        st = await p.evaluate("({v:T.view,on:(document.querySelector('.epst-nav button.on')||{dataset:{}}).dataset.t,h:[].map.call(document.querySelectorAll('.svt thead th'),function(x){return x.innerText.trim()})})")
        ok("écran de suivi ouvert, onglet allumé, colonnes de l'escalade", st["v"] == "suivi" and st["on"] == "suivi" and st["h"][:5] == ["Élève", "Passage", "Voie", "Vise", "Atteint"] and st["h"][-3:] == ["Rép.", "/20", "Modifier"], st)
        R = await p.evaluate(ROWS)
        ok("une ligne par équipe et par élève, tout « à venir » au départ", len([r for r in R if "sv-eq" in r["c"]]) == 2 and len([r for r in R if "sv-att" in r["c"]]) == 8, [(r["c"], r["t"][:2]) for r in R][:4])

        # ---------- 2. des passages renseignés sur la feuille d'équipe arrivent dans le suivi
        tids = await p.evaluate("ses('esc','%s').eq.map(function(t){return t.id})" % cls)
        await p.evaluate("go('team',{tm:'%s',backT:'suivi'})" % tids[0]); await p.wait_for_timeout(300)
        ks = await p.evaluate("escF().pass.map(function(x){return x.el})")
        await p.evaluate("escSet(function(F){F.voies.A='Corde 3 · Orange · 5c+'})")
        for i, (z, dg) in enumerate([(2, 4), (3, 7), (1, 1)]):
            await p.evaluate("escP(%d,function(q){q.voie='A';q.zone=%d;q.dg=%d;q.asr='%s';q.cas='%s'})" % (i, z, dg, ks[(i + 1) % 4], ks[(i + 2) % 4]))
            if i < 2: await p.evaluate("escDone(%d)" % i)
        pts = await p.evaluate("(function(){var J=proto('esc',ses('esc',T.cls).voie).jeu,F=escF();return F.pass.map(function(q){return escPts(J,q).tot})})()")
        await p.evaluate("go('suivi')"); await p.wait_for_timeout(400)
        R = await p.evaluate(ROWS); eq1 = [r for r in R if "sv-eq" in r["c"]][0]; el = [r for r in R if "sv-eq" not in r["c"]]
        ok("ligne d'équipe : passages faits et score de l'équipe", "2 / 4 passages" in eq1["t"][0] and ("score %d" % sum(pts)) in eq1["t"][0], eq1)
        ok("1er grimpeur : fait, voie A avec la voie du mur, zone visée, hauteur, points", "sv-fait" in el[0]["c"] and el[0]["t"][1].startswith("fait") and "Orange" in el[0]["t"][2] and el[0]["t"][3] == "Z2" and el[0]["t"][4].startswith("D4") and el[0]["t"][5].startswith(str(pts[0])), el[0])
        ok("3e grimpeur : en cours (hauteur saisie, passage pas terminé), 4e : à venir", "sv-cours" in el[2]["c"] and el[2]["t"][1] == "en cours" and "sv-att" in el[3]["c"] and "n° 4" in el[3]["t"][1], (el[2], el[3]))
        ok("rôles tenus comptés (assure, contre-assure)", el[1]["t"][6] == "1" and el[2]["t"][6] == "1" and el[2]["t"][7] == "1", [r["t"][6:8] for r in el[:4]])
        bil = await p.evaluate("document.querySelector('.svr').innerText")
        ok("bandeau : CCF ouvert, 2 terminés, 1 en cours, 5 à venir", "ouvert" in bil and "2 terminé" in bil and "1 en cours" in bil and "5 à venir" in bil, bil)
        await shot("suivi_escalade", True)

        # ---------- 3. un appui mène à la fiche ou à la feuille, et « ← Retour » revient au suivi
        await p.click(".svt tr[data-k]"); await p.wait_for_timeout(400)
        v1 = await p.evaluate("T.view"); await p.click("#m button:has-text('Retour')"); await p.wait_for_timeout(400); v2 = await p.evaluate("T.view")
        ok("appui sur un élève : sa fiche d'évaluation, retour au suivi", v1 == "fiche" and v2 == "suivi", (v1, v2))
        await p.click(".svt tr[data-tm]"); await p.wait_for_timeout(400)
        v1 = await p.evaluate("T.view"); await p.click("#m button:has-text('Retour')"); await p.wait_for_timeout(400); v2 = await p.evaluate("T.view")
        ok("appui sur une équipe : sa feuille, retour au suivi", v1 == "team" and v2 == "suivi", (v1, v2))
        # élève absent à l'évaluation, répartition et note
        await p.evaluate("go('fiche',{el:'%s',sq:false,back:'suivi'});evUpd(function(e){e.st='abs'})" % ks[3])
        await p.evaluate("(function(){go('fiche',{el:'%s',sq:false,back:'suivi'});var P=ficheCtx().P;P.fin.afl.forEach(function(a){ficheDeg(a.id,2)});P.fil.retenus.forEach(function(id){ficheFil(id,2)});evUpd(function(e){e.rep=P.fil.reps[1]})})()" % ks[0])
        await p.evaluate("go('suivi')"); await p.wait_for_timeout(400); R = await p.evaluate(ROWS); el = [r for r in R if "sv-eq" not in r["c"]]
        ok("élève évalué : répartition et note /20 ; élève absent : ligne « Absent(e) »", el[0]["t"][-3] not in ("", "—") and el[0]["t"][-2] not in ("", "—") and "Absent" in " ".join(el[3]["t"]) and "A" in el[3]["t"][-2:], (el[0]["t"], el[3]["t"]))

        # ---------- 4. les autres activités ont leurs colonnes, sans erreur
        for act, col, voie in [("bad", "Matchs", "pro"), ("ct", "Entraînement", "pro"), ("ori", "Réalisé", "gt")]:
            await p.evaluate("go('suivi',{act:'%s',cls:'%s',all:true});sesPut('%s','%s',function(S){S.voie='%s'});eqAuto()" % (act, cls, act, cls, voie)); await p.wait_for_timeout(500)
            hd = await p.evaluate("[].map.call(document.querySelectorAll('.svt thead th'),function(x){return x.innerText.trim()})"); n = await p.evaluate("document.querySelectorAll('.svt tr[data-k]').length")
            ok("suivi %s : ses colonnes et les 8 élèves" % act, col in hd and n == 8, (hd, n))
        await shot("suivi_badminton", True)
        w = await p.evaluate("document.documentElement.scrollWidth-innerWidth")
        ok("pas de débordement de la page en tablette (1024 px)", w <= 2, w)
        await b.close()
    ok("aucune erreur de page", not errs, errs[:4])
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
