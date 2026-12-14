# ✍ CCF · onglet Présence : feuille d'émargement (14/12/2026, demande de l'enseignant : « on clique sur une case vide, on rentre l'élève, la date est
#   celle d'aujourd'hui ; réception de la convocation et présence : l'élève signe avec son doigt, valide ; ça doit s'enregistrer à chaque saisie, document
#   officiel que je vais imprimer »). Choix de l'élève, signature (souris et doigt), enregistrement relu, rechargement, absent, refaire, impression
#   (classe réunie : une page par classe), mémoire pleine, tablette en portrait.
# python3 t_ccf_emarge.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8906", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8906/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
LISTS = {"items": {}, "pend": {}}
for nom, el in [("TMELEC", ["Chloé CARON", "David DUPONT", "Alice AZERTY"]), ("TTBMA", ["Emma ESTEVE", "Farid FAURE"])]:
    LISTS["items"]["lst|" + nom] = {"id": "lst|" + nom, "nom": nom, "el": el, "ts": 1}
CCF = {"items": {"cg:t": {"id": "cg|t", "act": "esc", "nom": "TPRO", "parts": ["lst|TMELEC", "lst|TTBMA"], "u": 1},
                 "ss:esc:cg|t": {"act": "esc", "cls": "cg|t", "voie": "pro", "date": datetime.date.today().isoformat(), "open": False, "eq": [], "u": 1}}, "pend": {}, "since": 0}
TODAY = datetime.date.today().strftime("%d/%m/%Y")

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        await p.goto(B); await p.wait_for_timeout(1500)
        await p.evaluate("([L,C])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.ccf.v1',JSON.stringify(C));localStorage.setItem('ccf.t',JSON.stringify({act:'esc',cls:'cg|t',view:'eval',autoD:new Date().toDateString(),autoK:'x'}))}", [LISTS, CCF])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        tabs = await p.evaluate("[].map.call(document.querySelectorAll('.epst-nav button[data-t]'),b=>b.dataset.t+':'+b.innerText.replace(/\\s+/g,' ').trim()+':'+(b.offsetParent?1:0))")
        ok("onglet « Présence » dans la barre de l'espace enseignant, visible, après Suivi", any(t.startswith("pres:") and "Présence" in t and t.endswith(":1") for t in tabs) and [t.split(":")[0] for t in tabs].index("pres") == [t.split(":")[0] for t in tabs].index("suivi") + 1, tabs)
        await p.click('.epst-nav button[data-t="pres"]'); await p.wait_for_timeout(500)
        st = await p.evaluate("({v:T.view,on:document.querySelector('.epst-nav button[data-t=\"pres\"]').classList.contains('on'),n:document.querySelectorAll('.emt tbody tr').length,h:[].map.call(document.querySelectorAll('.emt thead th'),x=>x.innerText.replace(/\\s+/g,' ').trim())})")
        ok("écran Présence : colonnes N°, NOM, Prénom, Date, Émargement réception de la convocation, Émargement présence ; lignes vides", st["v"] == "pres" and st["on"] and st["n"] >= 10 and st["h"] == ["N°", "NOM", "Prénom", "Date", "Émargement réception de la convocation", "Émargement présence"], st)
        await shot("1_vide")
        # case vide « NOM » → choix de l'élève (tuiles, par classe), sans clavier
        await p.click('.emt tbody tr:nth-child(1) td.emn'); await p.wait_for_timeout(300)
        pk = await p.evaluate("({g:[].map.call(document.querySelectorAll('.mdl.emm .emg'),x=>x.innerText),t:[].map.call(document.querySelectorAll('.mdl.emm .emp'),x=>x.innerText.replace(/\\s+/g,' ')),z:getComputedStyle(document.querySelector('.mdl.emm')).zIndex})")
        ok("choix de l'élève : tuiles NOM Prénom, rangées par classe (TMELEC, TTBMA), fenêtre au-dessus de tout", pk["g"] == ["TMELEC", "TTBMA"] and len(pk["t"]) == 5 and pk["t"][0].startswith("AZERTY") and int(pk["z"]) > 2147483000, pk)
        await shot("2_choix")
        await p.evaluate("[].find.call(document.querySelectorAll('.mdl.emm .emp'),x=>/DUPONT/.test(x.innerText)).click()"); await p.wait_for_timeout(300)
        r1 = await p.evaluate("[].map.call(document.querySelectorAll('.emt tbody tr:nth-child(1) td'),x=>x.innerText.trim())")
        ok("ligne 1 : DUPONT · David · date du jour", r1[1] == "DUPONT" and r1[2] == "David" and r1[3] == TODAY, r1)
        # signature : convocation
        await p.click('.emt tbody tr:nth-child(1) td.ems[data-emt="cv"]'); await p.wait_for_timeout(400)
        dis = await p.evaluate("document.querySelector('.emsm [data-ok]').disabled")
        cvb = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect(),c=document.querySelector('.emsm canvas');return {w:r.width,h:r.height,cw:c.width,t:document.querySelector('.emsm .emhd').innerText}})()")
        ok("fenêtre de signature : « réception de la convocation », nom de l'élève, zone large, « Valider » grisé tant que rien n'est tracé", dis and cvb["w"] > 600 and abs(cvb["w"] / cvb["h"] - 3) < .1 and cvb["cw"] >= cvb["w"] and "convocation" in cvb["t"] and "DUPONT David" in cvb["t"], (dis, cvb))
        box = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        x0, y0, w, h = box
        await p.mouse.move(x0 + w * .1, y0 + h * .6); await p.mouse.down()
        for i in range(1, 40): await p.mouse.move(x0 + w * (.1 + i * .018), y0 + h * (.6 - .25 * ((i % 8) / 8)), steps=2)
        await p.mouse.up()
        await p.mouse.move(x0 + w * .3, y0 + h * .3); await p.mouse.down(); await p.mouse.move(x0 + w * .5, y0 + h * .75, steps=8); await p.mouse.up()
        await shot("3_signature")
        en = await p.evaluate("!document.querySelector('.emsm [data-ok]').disabled")
        ok("après le tracé, « ✓ Valider la signature » devient possible", en, en)
        await p.click('.emsm [data-ok]'); await p.wait_for_timeout(400)
        R = await p.evaluate("(()=>{const V=JSON.parse(localStorage.getItem('eps.ccf.v1'));return Object.keys(V.items).filter(k=>k.startsWith('em:esc:cg|t:')).map(k=>Object.assign({id:k,pend:!!V.pend[k]},V.items[k]))})()")
        ok("signature enregistrée tout de suite sur la tablette (tracé SVG, heure), en attente d'envoi vers les autres tablettes, aucun nom dans l'identifiant",
           len(R) == 1 and R[0]["cv"]["p"].startswith("M") and R[0]["cv"]["t"] > 0 and R[0]["pend"] and "DUPONT" not in R[0]["id"] and R[0]["k"] and R[0]["cl"] == "TMELEC" and len(R[0]["cv"]["p"]) < 6000, R)
        cell = await p.evaluate("!!document.querySelector('.emt tbody tr:nth-child(1) td[data-emt=\"cv\"] svg path')")
        ok("la signature apparaît dans la case « convocation » ; la fenêtre est fermée", cell and not await p.evaluate("!!document.querySelector('.mdl')"), cell)
        # case présence d'une ligne vide → élève puis signature directement ; tracé au doigt (écran tactile)
        await p.click('.emt tbody tr:nth-child(2) td.ems[data-emt="pr"]'); await p.wait_for_timeout(300)
        await p.evaluate("[].find.call(document.querySelectorAll('.mdl.emm .emp'),x=>/ESTEVE/.test(x.innerText)).click()"); await p.wait_for_timeout(500)
        t2 = await p.evaluate("(document.querySelector('.emsm .emhd')||{}).innerText||''")
        ok("case « présence » d'une ligne vide : choix de l'élève puis fenêtre de signature « présence » ouverte d'elle-même", "présence" in t2 and "ESTEVE Emma" in t2, t2)
        cdp = await c.new_cdp_session(p)
        box = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        x0, y0, w, h = box
        pts = [(x0 + w * (.15 + i * .02), y0 + h * (.5 + .2 * ((-1) ** i))) for i in range(30)]
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}]})
        for q in pts[1:]: await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": q[0], "y": q[1]}]})
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); await p.wait_for_timeout(200)
        en2 = await p.evaluate("!document.querySelector('.emsm [data-ok]').disabled")
        sy = await p.evaluate("scrollY")
        ok("tracé au doigt (écran tactile) : la signature se dessine, la page ne défile pas", en2 and sy == 0, (en2, sy))
        await p.click('.emsm [data-ok]'); await p.wait_for_timeout(400)
        # rechargement : tout est là
        await p.reload(); await p.wait_for_timeout(3500)
        if not await p.evaluate("T.view==='pres'"): await p.click('.epst-nav button[data-t="pres"]'); await p.wait_for_timeout(500)
        rr = await p.evaluate("[].slice.call(document.querySelectorAll('.emt tbody tr'),0,2).map(r=>({n:r.children[1].innerText,cv:!!r.querySelector('td[data-emt=\"cv\"] path'),pr:!!r.querySelector('td[data-emt=\"pr\"] path')}))")
        ok("après rechargement de la page : DUPONT (convocation signée) et ESTEVE (présence signée) toujours là", rr[0] == {"n": "DUPONT", "cv": True, "pr": False} and rr[1] == {"n": "ESTEVE", "cv": False, "pr": True}, rr)
        # ＋ toute la classe
        await p.evaluate("[].find.call(document.querySelectorAll('.emtb button'),x=>/Toute la classe/.test(x.innerText)).click()"); await p.wait_for_timeout(400)
        nm = await p.evaluate("[].map.call(document.querySelectorAll('.emt tbody tr:not(.emv)'),r=>r.children[1].innerText.trim())")
        ok("« ＋ Toute la classe » : les élèves qui manquent, par ordre alphabétique, après ceux déjà inscrits", nm == ["DUPONT", "ESTEVE", "AZERTY", "CARON", "FAURE"], nm)
        btn = await p.evaluate("[].some.call(document.querySelectorAll('.emtb button'),x=>/Toute la classe/.test(x.innerText))")
        ok("le bouton disparaît quand toute la classe est sur la feuille", not btn, btn)
        # absent(e)
        await p.click('.emt tbody tr:nth-child(5) td.ems[data-emt="pr"]'); await p.wait_for_timeout(300)
        await p.click('.emsm [data-ab]'); await p.wait_for_timeout(400)
        ab = await p.evaluate("document.querySelector('.emt tbody tr:nth-child(5) td[data-emt=\"pr\"]').innerText")
        ok("présence : « Absent(e) » marqué par l'enseignant", "ABSENT" in ab, ab)
        # case signée → voir, refaire
        await p.click('.emt tbody tr:nth-child(1) td.ems[data-emt="cv"]'); await p.wait_for_timeout(300)
        sh = await p.evaluate("(document.querySelector('.mdl.emm')||{}).innerText||''")
        ok("appui sur une case signée : la signature en grand avec la date et l'heure, « Refaire la signature »", "Signé le " + TODAY in sh and "Refaire" in sh and await p.evaluate("!!document.querySelector('.mdl.emm .emvw path')"), sh)
        await p.click('.mdl.emm [data-re]'); await p.wait_for_timeout(400)
        re = await p.evaluate("!!document.querySelector('.emsm canvas')&&document.querySelector('.emsm [data-ok]').disabled")
        ok("« Refaire » (après confirmation) : fenêtre de signature vide ; l'ancienne reste tant qu'une nouvelle n'est pas validée", re and await p.evaluate("!!emRow(emRows('esc','cg|t')[0].rid).cv.p"), re)
        await p.click('.emsm [data-x]'); await p.wait_for_timeout(300)
        # mémoire pleine : la fenêtre reste ouverte avec un message
        await p.click('.emt tbody tr:nth-child(3) td.ems[data-emt="cv"]'); await p.wait_for_timeout(300)
        box = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        x0, y0, w, h = box
        await p.mouse.move(x0 + 50, y0 + 60); await p.mouse.down(); await p.mouse.move(x0 + 400, y0 + 120, steps=20); await p.mouse.up()
        await p.evaluate("(()=>{window.__ss=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='eps.ccf.v1')throw new DOMException('QuotaExceededError','QuotaExceededError');return window.__ss.apply(this,arguments)};return 1})()")
        await p.click('.emsm [data-ok]'); await p.wait_for_timeout(400)
        fe = await p.evaluate("({m:!!document.querySelector('.emsm canvas'),e:(document.querySelector('.emsm .emerr')||{}).innerText||''})")
        ok("mémoire de la tablette pleine : rien n'est perdu, la fenêtre reste ouverte avec « Pas enregistré »", fe["m"] and "Pas enregistré" in fe["e"], fe)
        await p.evaluate("(()=>{Storage.prototype.setItem=window.__ss;return 1})()")
        await p.click('.emsm [data-ok]'); await p.wait_for_timeout(400)
        ok("la mémoire revenue, « Valider » enregistre la même signature", await p.evaluate("!document.querySelector('.emsm')&&!!document.querySelector('.emt tbody tr:nth-child(3) td[data-emt=\"cv\"] path')"))
        und = await p.evaluate("(()=>{const u=document.getElementById('eps-undo');return !u||u.style.display==='none'})()")
        ok("pas de petit « ↩ Annuler » flottant sur la feuille (un élève pourrait effacer une signature)", und, und)
        await shot("4_feuille")
        # impression : classe réunie → une page par classe
        await p.evaluate("(()=>{window.__pr=0;window.print=()=>{window.__pr++};return 1})()")
        await p.evaluate("[].find.call(document.querySelectorAll('.emtb button'),x=>/Imprimer/.test(x.innerText)).click()"); await p.wait_for_timeout(300)
        ch = await p.evaluate("[].map.call(document.querySelectorAll('.mdl.emm [data-s]'),x=>x.innerText)")
        ok("impression d'une classe réunie : une feuille par classe, TMELEC seulement, TTBMA seulement, ou toute la feuille", len(ch) == 4 and "Une feuille par classe" in ch[0], ch)
        await p.click('.mdl.emm [data-s="*"]'); await p.wait_for_timeout(600)
        pdf = await p.evaluate("[].map.call(document.querySelectorAll('#prdocs .pdoc'),d=>({t:d.querySelector('.emti').innerText,i:[].map.call(d.querySelectorAll('.emin th,.emin td'),x=>x.textContent).join(' '),n:[].map.call(d.querySelectorAll('.emg2 tbody tr'),r=>r.children[1].textContent).filter(Boolean),s:d.querySelectorAll('.emg2 svg path').length,ab:/ABSENT/.test(d.textContent)}))")
        ok("deux pages, élèves par ordre alphabétique : TMELEC (AZERTY, CARON, DUPONT) et TTBMA (ESTEVE, FAURE), titre, diplôme Bac pro, activité Escalade, date ; signatures et absent imprimés",
           await p.evaluate("window.__pr") == 1 and len(pdf) == 2 and pdf[0]["t"] == "FEUILLE D'ÉMARGEMENT" and "Classe TMELEC" in pdf[0]["i"] and "Baccalauréat professionnel" in pdf[0]["i"] and "Escalade" in pdf[0]["i"]
           and pdf[0]["n"] == ["AZERTY", "CARON", "DUPONT"] and pdf[1]["n"] == ["ESTEVE", "FAURE"] and pdf[0]["s"] == 2 and pdf[1]["s"] == 1 and pdf[1]["ab"], pdf)
        await p.emulate_media(media="print"); await p.evaluate("document.documentElement.classList.add('prt')")
        vis = await p.evaluate("({d:getComputedStyle(document.getElementById('prdocs')).display,t:getComputedStyle(document.querySelector('.emw>.noprint')).display})")
        await shot("5_impression", True)
        ok("à l'impression, seule la feuille sort (pas l'écran ni les boutons)", vis["d"] == "block" and vis["t"] == "none", vis)
        await p.evaluate("document.documentElement.classList.remove('prt')"); await p.emulate_media(media="screen")
        # documents à imprimer
        await p.evaluate("PRSEL.esc=['emarg'];go('print')"); await p.wait_for_timeout(500)
        dp = await p.evaluate("document.querySelectorAll('#prdocs .pdoc.emdoc').length")
        ok("📚 Documents → Documents à imprimer : « Feuille d'émargement » proposée", dp == 2, dp)
        # tablette en portrait
        await p.set_viewport_size({"width": 800, "height": 1280}); await p.evaluate("go('pres')"); await p.wait_for_timeout(600)
        ov = await p.evaluate("document.documentElement.scrollWidth-innerWidth")
        await shot("6_portrait")
        await p.click('.emt tbody tr:nth-child(4) td.ems[data-emt="pr"]'); await p.wait_for_timeout(400)
        cb = await p.evaluate("(()=>{const r=document.querySelector('.emsm canvas').getBoundingClientRect(),q=document.querySelector('.emsm [data-ok]').getBoundingClientRect();return {w:r.width,b:q.bottom,ih:innerHeight}})()")
        await shot("7_signature_portrait")
        ok("tablette en portrait : pas de débordement, zone de signature large, boutons visibles", ov <= 0 and cb["w"] > 600 and cb["b"] < cb["ih"], (ov, cb))
        await p.click('.emsm [data-x]')
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    bad = [t for t in out if not t[1]]
    print(f"\n{len(out) - len(bad)}/{len(out)} ✅"); sys.exit(1 if bad else 0)
asyncio.run(main())
