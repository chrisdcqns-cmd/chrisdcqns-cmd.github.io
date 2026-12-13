# 📅 CCF : « Mes CCF » (dates de l'emploi du temps, Bac pro / Bac général, déroulé), arrivée sur le CCF qui vient, 📎 document d'origine (13/12/2026)
# python3 t_ccf_plan.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8863", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8863/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
d0 = datetime.date.today(); lun = d0 - datetime.timedelta(days=d0.weekday())
W = [(lun + datetime.timedelta(days=7 * i)).isoformat() for i in range(-1, 3)]  # semaine passée, cette semaine, +1, +2
dem = d0 + datetime.timedelta(days=1)  # demain : CCF des terminales pro (escalade)
wk = lambda d: W.index((d - datetime.timedelta(days=d.weekday())).isoformat())
def row(day, s, e, cls, ccf_day, act):
    cells = [""] * len(W); cells[wk(ccf_day)] = "c"
    for k in range(wk(ccf_day)): cells[k] = str(act)
    return [day.weekday(), s, e, 0, cls, "H", ",".join(cells)]
jg = dem + datetime.timedelta(days=3)  # CCF des TGT plus tard (course d'orientation)
EDT = {"data": {"T": [["Moi"]], "w": W, "acts": ["Escalade", "Course d'orientation"], "vac": [], "fer": [],
                "R": [row(dem, 8, 10, "TPRO", dem, 0), row(jg, 10, 12, "TGT", jg, 1), [2, 14, 16, 0, "TPRO", "H", ",".join(["0"] * len(W))]]}, "u": 1}
LISTS = {"items": {}, "pend": {}}
for nom, el in [("TGT", ["Alice AZERTY", "Bruno BERNARD"]), ("TMELEC", ["Chloé CARON", "David DUPONT"]), ("TTBMA", ["Emma ESTEVE", "Farid FAURE"])]:
    LISTS["items"]["lst|" + nom] = {"id": "lst|" + nom, "nom": nom, "el": el, "ts": 1}
LISTS["items"]["lst|demo"] = {"id": "lst|demo", "nom": "🎓 DÉMO (fictive)", "el": ["Zoé ZOLA", "Yann YVON"], "demo": 1, "ts": 1}

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        await p.goto(B); await p.wait_for_timeout(2000)
        tgt = "lst|TGT"
        await p.evaluate("([L,E,t])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.edt.v1',JSON.stringify(E));localStorage.setItem('eps.edt.moi','Moi');localStorage.setItem('ccf.t',JSON.stringify({act:'ori',cls:t,view:'eval'}))}", [LISTS, EDT, tgt])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        tabs = await p.evaluate("[].map.call(document.querySelectorAll('.epst-nav button[data-t]'),b=>b.innerText.replace(/\\s+/g,' ').trim()).filter(x=>x)")
        ok("onglets de la CCF : CCF · Équipes · Documents · Évaluer · Suivi · Bilan (plus de « Leçon » ni de « Situations »)", [t.split(" ")[-1] for t in tabs[:6]] == ["CCF", "Équipes", "Documents", "Évaluer", "Suivi", "Bilan"], tabs)
        # « TPRO » de l'emploi du temps n'a pas de liste du même nom : on le relie à TMELEC + TTBMA (lien commun EPSD.edtAlias)
        await p.click('.epst-nav button[data-t="seq"]'); await p.wait_for_timeout(600)
        r0 = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        ok("CCF de « TPRO » (emploi du temps) affiché « Classes à relier »", len(r0) == 2 and "TPRO" in r0[0] and "relier" in r0[0], r0)
        await p.evaluate("document.querySelectorAll('.pl-t tbody tr[data-pk]')[0].click()"); await p.wait_for_timeout(300)
        await shot("0_relier")
        for n in ["TMELEC", "TTBMA"]:
            await p.evaluate("(n)=>[].find.call(document.querySelectorAll('.pl-d .chip'),b=>b.innerText.trim()===n).click()", n); await p.wait_for_timeout(150)
        await p.evaluate("[].find.call(document.querySelectorAll('.pl-d button'),b=>/Relier/.test(b.innerText)).click()"); await p.wait_for_timeout(400)
        al = await p.evaluate("EPSD.edtAlias.get('TPRO')")
        r1 = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        ok("« TPRO » relié à TMELEC + TTBMA : le CCF porte les deux classes", al == ["TMELEC", "TTBMA"] and "TMELEC + TTBMA" in r1[0], (al, r1))
        await p.evaluate("T.autoD='';T.act='ori';T.cls='lst|TGT';T.view='eval';saveT()"); await p.reload(); await p.wait_for_timeout(3500)
        T = await p.evaluate("T")
        ok("arrivée : le CCF de demain (terminales pro, escalade) remplace la TGT", T["act"] == "esc" and T["cls"] == "lst|TMELEC", T)
        await p.click('.epst-nav button[data-t="seq"]'); await p.wait_for_timeout(600)
        txt = await p.evaluate("document.getElementById('m').innerText")
        acts = await p.evaluate("(document.querySelector('.epst-acts')||{}).innerText||''")
        ok("📅 CCF : « Mes CCF », sans leçon du jour ni fiche de leçon", "Mes CCF" in txt and "Leçon du jour" not in txt + acts and "Fiches de leçon" not in txt + acts, (txt[:200], acts[:200]))
        rows = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        ok("2 CCF d'après l'emploi du temps, dans l'ordre : TMELEC + TTBMA (Escalade, Bac pro), puis TGT (Course d'orientation, Bac général)", len(rows) == 2 and "TMELEC + TTBMA" in rows[0] and "Escalade" in rows[0] and "Bac pro" in rows[0] and "TGT" in rows[1] and "Bac général" in rows[1], rows)
        await shot("1_mes_ccf", True)
        der = await p.evaluate("[].map.call(document.querySelectorAll('.der tbody tr'),r=>r.querySelector('td').innerText)")
        ok("déroulé de l'escalade (6 étapes) à partir de l'heure du créneau (8 h 00)", len(der) == 6 and der[0] == "8 h 00" and der[1] == "8 h 05", der)
        await p.evaluate("derMin(0,1)"); await p.wait_for_timeout(300)
        await p.evaluate("derH(15)"); await p.wait_for_timeout(300)
        der2 = await p.evaluate("[].map.call(document.querySelectorAll('.der tbody tr'),r=>r.querySelector('td').innerText)")
        S = await p.evaluate("ses('esc','lst|TMELEC')")
        ok("durée + 1 min et début + 15 min : horaires recalculés, enregistrés dans la session", der2[0] == "8 h 15" and der2[1] == "8 h 21" and S.get("h") == "08:15" and S["der"][0]["min"] == 6 and S.get("date") == dem.isoformat(), (der2, S.get("h"), S.get("date")))
        prep = await p.evaluate("document.querySelector('.prep')?document.querySelector('.prep').innerText:''")
        ok("avant le CCF : équipes, voies tirées, accès, documents, protocole", all(w in prep for w in ["Équipes", "Voies tirées", "Accès des élèves", "Documents", "Protocole"]), prep)
        await p.evaluate("T.pf='gt';T.pk='';saveT();render()"); await p.wait_for_timeout(300)
        r2 = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        T2 = await p.evaluate("T")
        ok("filtre « Bac général » : la TGT seule, détail sur son CCF de course d'orientation", len(r2) == 1 and "TGT" in r2[0] and T2["cls"] == tgt and T2["act"] == "ori", (r2, T2))
        await shot("2_bac_general", True)
        await p.evaluate("T.pf='all';T.pk='';T.cls='lst|TMELEC';T.act='esc';saveT();render()"); await p.wait_for_timeout(200)
        # planifier un CCF à la main
        await p.evaluate("planNew()"); await p.wait_for_timeout(200)
        await p.evaluate("document.querySelector('[data-npc=\"lst|TTBMA\"]').click()"); await p.wait_for_timeout(100)
        await p.evaluate("document.querySelector('[data-npa=\"bad\"]').click()"); await p.wait_for_timeout(100)
        await p.evaluate("(d)=>{const i=document.querySelector('[data-npd]');i.value=d;i.dispatchEvent(new Event('change'))}", (d0 + datetime.timedelta(days=10)).isoformat()); await p.wait_for_timeout(100)
        nps = await p.evaluate("document.querySelectorAll('[data-nps]').length")
        await p.evaluate("document.querySelector('[data-npa=\"esc\"]').click()"); await p.wait_for_timeout(100)
        nps2 = await p.evaluate("document.querySelectorAll('[data-nps]').length")
        ok("Planifier : TTBMA + Escalade → dates proposées d'après « TPRO » de l'emploi du temps (pas de badminton)", nps == 0 and nps2 >= 1, (nps, nps2))
        await p.evaluate("document.querySelector('[data-npa=\"bad\"]').click()"); await p.wait_for_timeout(100)
        await shot("3_planifier")
        await p.evaluate("document.querySelector('[data-npok]').click()"); await p.wait_for_timeout(400)
        r3 = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        ok("CCF planifié à la main (TTBMA, badminton) ajouté à la liste et choisi", len(r3) == 3 and any("TTBMA" in x and "Badminton" in x for x in r3) and (await p.evaluate("T.act")) == "bad", r3)
        await p.evaluate("planDel()"); await p.wait_for_timeout(300)
        ok("« Retirer » : le CCF planifié disparaît de la liste", (await p.evaluate("document.querySelectorAll('.pl-t tbody tr[data-pk]').length")) == 2)
        # impression du déroulé
        await p.evaluate("T.pk='';T.cls='lst|TMELEC';T.act='esc';saveT();render()"); await p.wait_for_timeout(200)
        await p.evaluate("derPrint()"); await p.wait_for_timeout(400)
        pr = await p.evaluate("(document.getElementById('prdocs')||{}).innerText||''")
        ok("🖨 le déroulé imprimé reprend les horaires modifiés", "Le déroulé du CCF" in pr and "8 h 15" in pr and "8 h 21" in pr, pr[:300])
        # 🙈 la classe fictive n'est jamais dessinée côté enseignant (avant : elle apparaissait un instant à chaque redessin des puces)
        await p.evaluate("go('eval',{act:'esc',cls:'lst|TGT',all:true})"); await p.wait_for_timeout(200)
        seen = await p.evaluate("""()=>{let n=0;const ob=new MutationObserver(()=>{if(/fictive/i.test(document.getElementById('m').innerText))n++});ob.observe(document.getElementById('m'),{childList:true,subtree:true});
          for(let i=0;i<4;i++){const b=[].find.call(document.querySelectorAll('#m .chip'),x=>/TGT/.test(x.innerText));if(b)b.click();if(/fictive/i.test(document.getElementById('m').innerText))n++}ob.disconnect();return n+(/fictive/i.test(document.getElementById('m').innerText)?100:0)}""")
        ok("classe fictive jamais dessinée dans les puces des classes, même après plusieurs appuis sur TGT", seen == 0, seen)
        # documents : pas de situations
        await p.click('.epst-nav button[data-t="bib"]'); await p.wait_for_timeout(500)
        bib = await p.evaluate("(document.querySelector('.epst-panel')||document.body).innerText")
        ok("📚 Documents : les documents du CCF, sans « Situations de la séquence »", "Situations de la séquence" not in bib and "Documents à imprimer" in bib, bib[:200])
        # 📎 document d'origine
        await p.evaluate("go('proto',{pv:'pro'})"); await p.wait_for_timeout(300)
        await p.evaluate("[].find.call(document.querySelectorAll('#m button'),b=>/Document d'origine/.test(b.innerText)).click()"); await p.wait_for_timeout(1500)
        im = await p.evaluate("[].map.call(document.querySelectorAll('#ccf-orig .org img'),i=>i.naturalWidth)")
        ap = await p.evaluate("(document.querySelector('#ccf-orig .app')||{}).innerText||''")
        wd = await p.evaluate("[document.querySelector('#ccf-orig .org').getBoundingClientRect(),document.querySelector('#ccf-orig .app').getBoundingClientRect()].map(r=>[Math.round(r.left),Math.round(r.width)])")
        ok("📎 Document d'origine : les 3 pages du PDF à gauche, le protocole de l'appli à droite, côte à côte", len(im) == 3 and all(w > 1000 for w in im) and "AFLP1" in ap and wd[0][1] > 400 and wd[1][1] > 400 and wd[1][0] >= wd[0][0] + wd[0][1] - 2, (im, ap[:100], wd))
        await shot("4_document_origine")
        await p.set_viewport_size({"width": 800, "height": 1100}); await p.wait_for_timeout(300)
        vis = await p.evaluate("[getComputedStyle(document.querySelector('#ccf-orig .org')).display,getComputedStyle(document.querySelector('#ccf-orig .app')).display]")
        await p.evaluate("document.querySelector('#ccf-orig [data-ov=\"a\"]').click()"); await p.wait_for_timeout(200)
        vis2 = await p.evaluate("[getComputedStyle(document.querySelector('#ccf-orig .org')).display,getComputedStyle(document.querySelector('#ccf-orig .app')).display]")
        ok("écran étroit : « Original · Dans l'appli » montre l'un ou l'autre", vis[0] != "none" and vis[1] == "none" and vis2[0] == "none" and vis2[1] != "none", (vis, vis2))
        await shot("5_document_portrait")
        await p.evaluate("document.querySelector('#ccf-orig [data-ox]').click()"); await p.wait_for_timeout(200)
        ok("✕ Fermer referme le document", (await p.evaluate("!!document.getElementById('ccf-orig')")) is False)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    n = sum(1 for x in out if x[1]); print("\n%d / %d" % (n, len(out)))
    sys.exit(0 if n == len(out) else 1)
asyncio.run(main())
