# 📅 CCF sans emploi du temps sur la tablette (14/12/2026, remarque de l'enseignant le jour du CCF : « les dates de CCF n'apparaissent pas et je ne peux pas
#   sélectionner l'épreuve ») : CCF déjà préparé (groupes formés) affiché quand même, sélection, message + « Le récupérer », pas de doublon avec les classes
#   d'origine d'une classe réunie, ancien CCF non repris ; CCF de l'emploi du temps gardé malgré l'agenda Pronote ; « Planifier » propose la classe réunie.
# python3 t_ccf_sans_edt.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8909", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8909/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
d0 = datetime.date.today(); hier = (d0 - datetime.timedelta(days=1)).isoformat(); TD = d0.isoformat()
LISTS = {"items": {}, "pend": {}}
for nom, el in [("TMELEC", ["Chloé CARON", "David DUPONT"]), ("TTBMA", ["Emma ESTEVE", "Farid FAURE"]), ("TGT", ["Alice AZERTY", "Bruno BERNARD"])]:
    LISTS["items"]["lst|" + nom] = {"id": "lst|" + nom, "nom": nom, "el": el, "ts": 1}
def ccf(now_ms):
    return {"items": {
        "cg:t": {"id": "cg|t", "act": "esc", "nom": "TPRO", "parts": ["lst|TMELEC", "lst|TTBMA"], "u": 1},
        # classe réunie préparée hier soir (cordées), date restée à hier
        "ss:esc:cg|t": {"act": "esc", "cls": "cg|t", "voie": "pro", "date": hier, "open": False, "eq": [{"id": "q1", "nom": "Cordée 1", "el": ["caron chloe", "dupont david"], "g": ""}], "u": now_ms - 12 * 3600e3},
        # session d'une classe d'origine (avant la réunion) : ne doit pas faire de doublon
        "ss:esc:lst|TMELEC": {"act": "esc", "cls": "lst|TMELEC", "voie": "pro", "date": hier, "open": False, "eq": [{"id": "q2", "nom": "Cordée 1", "el": ["caron chloe"], "g": ""}], "u": now_ms - 12 * 3600e3},
        # vieux CCF de badminton (il y a 40 jours) : jamais repris
        "ss:bad:lst|TGT": {"act": "bad", "cls": "lst|TGT", "voie": "gt", "date": "2026-11-01", "open": False, "eq": [{"id": "q3", "nom": "Binôme 1", "el": ["azerty alice"], "g": ""}], "u": now_ms - 40 * 864e5}},
        "pend": {}, "since": 0}

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}, timezone_id="Europe/Paris"); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        await p.goto(B); await p.wait_for_timeout(1200)
        now = await p.evaluate("Date.now()")
        await p.evaluate("([L,C])=>{localStorage.removeItem('eps.edt.v1');localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.ccf.v1',JSON.stringify(C));localStorage.setItem('ccf.t',JSON.stringify({act:'',cls:'',view:'plan'}))}", [LISTS, ccf(now)])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        await p.click('.epst-nav button[data-t="seq"]'); await p.wait_for_timeout(600)
        txt = await p.evaluate("document.getElementById('m').innerText")
        rows = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        await shot("1_sans_edt")
        ok("tablette sans emploi du temps : message « L'emploi du temps n'est pas sur cette tablette » avec « Le récupérer »", "n'est pas sur cette tablette" in txt and "Le récupérer" in txt, txt[:300])
        ok("le CCF préparé hier (cordées de TPRO) apparaît aujourd'hui, une seule fois (pas de doublon TMELEC), sans le vieux CCF de badminton",
           len(rows) == 1 and "TPRO" in rows[0] and "Escalade" in rows[0] and "Bac pro" in rows[0], rows)
        T = await p.evaluate("T")
        ok("il est sélectionné tout seul : activité Escalade, classe TPRO", T["act"] == "esc" and T["cls"] == "cg|t", T)
        det = await p.evaluate("(document.querySelector('.pl-d')||{}).innerText||''")
        ok("détail du CCF : « préparé ici », Préparer le CCF, ouverture aux élèves, Suivre l'épreuve", "préparé ici" in det and "Préparer le CCF" in det and "Ouvert aux élèves" in det and "Suivre l'épreuve" in det, det[:300])
        await p.evaluate("[].find.call(document.querySelectorAll('.pl-d .sgm button'),b=>/Ouvert aux élèves/.test(b.innerText)).click()"); await p.wait_for_timeout(500)
        S = await p.evaluate("ses('esc','cg|t')")
        ok("« Ouvert aux élèves » : le CCF de TPRO s'ouvre, date remise à aujourd'hui", S.get("open") is True and S.get("date") == TD, (S.get("open"), S.get("date")))
        al = []
        p.on("dialog", lambda d: al.append(d.message))
        await p.evaluate("edtFetch()"); await p.wait_for_timeout(400)
        ok("« Le récupérer » sans partage réglé : explication claire (réglage du partage, ou Planifier un CCF)", any("Partage entre tablettes" in m for m in al) or await p.evaluate("/Partage entre tablettes/.test((document.getElementById('eps-dlg')||{}).innerText||'')"), al)
        # Planifier : classe réunie proposée à la place de ses classes
        await p.evaluate("planNew()"); await p.wait_for_timeout(400)
        chips = await p.evaluate("[].map.call(document.querySelectorAll('.mdl [data-npc]'),b=>b.innerText.trim())")
        await shot("2_planifier")
        ok("« ＋ Planifier un CCF » (Escalade) : TPRO proposé, pas TMELEC ni TTBMA séparément", "TPRO" in chips and "TMELEC" not in chips and "TTBMA" not in chips, chips)
        await p.evaluate("document.querySelectorAll('.mdl').forEach(x=>x.remove())")
        # emploi du temps présent, CCF d'aujourd'hui marqué « Cours annulé » dans l'agenda Pronote : gardé, avec la mention
        lun = d0 - datetime.timedelta(days=d0.weekday()); W = [(lun + datetime.timedelta(days=7 * i)).isoformat() for i in range(-2, 3)]; wk = 2
        cells = ["0", "0", "c", "", ""]
        EDT = {"data": {"T": [["Moi"]], "w": W, "acts": ["Escalade"], "vac": [], "fer": [], "R": [[d0.weekday(), 16, 18, 0, "TPRO", "H", ",".join(cells)]]}, "u": 1}
        at = await p.evaluate("(d)=>new Date(d+'T16:00:00').getTime()", TD)
        await p.evaluate("([E,a])=>{localStorage.setItem('eps.edt.v1',JSON.stringify(E));localStorage.setItem('eps.edt.moi','Moi');localStorage.setItem('eps.edt.ical.v1',JSON.stringify({at:Date.now(),ev:[[a,a+7200e3,'EPS - Cours annulé','']]}));const V=JSON.parse(localStorage.getItem('eps.console.v1')||'{\"items\":{},\"pend\":{}}');V.items['al|TPRO']={k:'al',edt:'TPRO',cls:['TMELEC','TTBMA'],u:1};localStorage.setItem('eps.console.v1',JSON.stringify(V))}", [EDT, at])
        await p.reload(); await p.wait_for_timeout(3500)
        await p.click('.epst-nav button[data-t="seq"]'); await p.wait_for_timeout(600)
        rows = await p.evaluate("[].map.call(document.querySelectorAll('.pl-t tbody tr[data-pk]'),r=>r.innerText.replace(/\\s+/g,' '))")
        txt = await p.evaluate("document.getElementById('m').innerText")
        await shot("3_edt_pronote")
        ok("emploi du temps arrivé : plus de message ; le CCF de l'emploi du temps (16 h) remplace celui « préparé ici », une seule ligne", "n'est pas sur cette tablette" not in txt and len(rows) == 1 and "16 h 00" in rows[0] and "TPRO" in rows[0], rows)
        ok("agenda Pronote « Cours annulé » : le CCF reste affiché, avec la mention", "Pronote : Cours annulé" in rows[0], rows)
        T = await p.evaluate("T")
        ok("CCF de l'emploi du temps sélectionné (TPRO, Escalade)", T["act"] == "esc" and T["cls"] == "cg|t" and T["pk"].startswith("esc|" + TD), T)
        await p.click('.epst-nav button[data-t="pres"]'); await p.wait_for_timeout(500)
        ok("onglet Présence sur la classe du CCF (TPRO)", await p.evaluate("T.view==='pres'&&!!document.querySelector('.emt')&&/TPRO/.test(document.querySelector('.emw .mut.sm').innerText)"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    bad = [t for t in out if not t[1]]
    print(f"\n{len(out) - len(bad)}/{len(out)} ✅"); sys.exit(1 if bad else 0)
asyncio.run(main())
