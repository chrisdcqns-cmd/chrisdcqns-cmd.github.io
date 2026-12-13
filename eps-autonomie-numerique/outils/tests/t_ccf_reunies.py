# 🔗 CCF des TPro, classes réunies (13/12/2026, demande de l'enseignant : cordées qui mélangent TMELEC et TTBMA, « reprends les cordées de la dernière leçon et permets-moi de vérifier les difficultés ») :
#   réunir / séparer, une seule liste, données reprises, cordées de la dernière leçon (historique synchronisé), Top et classe de chaque élève, niveau de la cordée, Pronote classe par classe.
# python3 t_ccf_reunies.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8866", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8866/eps-autonomie-numerique/"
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

GH = {"items": {
  "escalade|tmelec|2026-12-10|jour": {"id": "a", "app": "escalade", "cls": "TMELEC", "day": "2026-12-10", "src": "jour", "at": 2, "g": [["Alice AZERTY", "Bruno BERNARD", "Inès IVARS"], ["Chloé CARON", "David DUPONT", "Jules JOLY"]]},
  "escalade|ttbma|2026-12-10|jour": {"id": "b", "app": "escalade", "cls": "TTBMA", "day": "2026-12-10", "src": "jour", "at": 3, "g": [["Emma ESTEVE", "Farid FAURE", "Gaëlle GIRARD", "Hugo HENRY"]]},
  "escalade|tmelec|2026-12-03|jour": {"id": "c", "app": "escalade", "cls": "TMELEC", "day": "2026-12-03", "src": "jour", "at": 1, "g": [["Alice AZERTY", "Hugo HENRY"]]}}, "pend": {}, "since": 0}
ESCR2 = [{"cl": "TMELEC", "el": "Alice", "d": "6a", "h": 9}, {"cl": "TTBMA", "el": "Inès", "d": "6b", "h": 9}, {"cl": "TMELEC", "el": "Emma", "d": "5c+", "h": 9}]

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
        await p.evaluate("""([L,E,M,GH,R])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.edt.v1',JSON.stringify(E));localStorage.setItem('eps.edt.moi','Moi');
          localStorage.setItem('escalade.w',JSON.stringify(M));localStorage.setItem('eps.grphist.v1',JSON.stringify(GH));localStorage.setItem('escalade.r',JSON.stringify(R))}""", [LISTS, EDT, MUR, GH, ESCR2])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("EPSD.edtAlias.set('TPRO',['TMELEC','TTBMA']);render()"); await p.wait_for_timeout(400)
        await p.evaluate("sesPut('esc','lst|TMELEC',S=>{S.open=true;S.voie='pro';S.eq=[{id:'qa',nom:'Cordée 1',el:[people(clsById('lst|TMELEC'))[0].k]}]})")
        await p.evaluate("go('cls')"); await p.wait_for_timeout(300)
        tx = await p.evaluate("document.getElementById('m').innerText")
        ok("Groupes : proposition « 🔗 Réunir TMELEC + TTBMA » (cordées mélangées)", "Réunir TMELEC + TTBMA" in tx, tx[:400])
        await p.evaluate("cgMake()"); await p.wait_for_timeout(400)
        r = await p.evaluate("(()=>{const c=clsById(T.cls);return [T.cls,c&&c.nom,c&&c.el.length,ses('esc',T.cls).eq.length,ses('esc',T.cls).open,!!ses('esc','lst|TMELEC').open,ses('esc',T.cls).voie]})()")
        ok("classes réunies : une seule liste « TPRO » de 10 élèves, cordée et réglages repris, TMELEC fermée aux élèves", r[0].startswith("cg|") and r[1] == "TPRO" and r[2] == 10 and r[3] == 1 and r[4] and not r[5] and r[6] == "pro", r)
        ch = await p.evaluate("[].map.call(document.querySelectorAll('#m .chips .chip'),b=>b.innerText.trim())")
        ok("barre des classes : TPRO, plus TMELEC ni TTBMA", any(x.startswith("TPRO") for x in ch) and not any("TMELEC" in x or "TTBMA" in x for x in ch), ch)
        e = await p.evaluate("ccfList(Date.now()-864e5).filter(x=>x.act==='esc').map(x=>[x.cls,x.nom])")
        ok("Mes CCF : le CCF des TPro pointe sur la classe réunie", e and e[0][0] == [r[0]] and e[0][1] == "TPRO", e)
        tx = await p.evaluate("document.getElementById('m').innerText")
        ok("bouton « Reprendre les cordées de la dernière leçon (10/12/2026) »", "Reprendre les cordées de la dernière leçon (10/12/2026)" in tx, tx[:500])
        await p.evaluate("eqFromEsc()"); await p.wait_for_timeout(400)
        G = await p.evaluate("(()=>{const c=clsById(T.cls);return ses('esc',T.cls).eq.map(t=>t.el.map(k=>pname(c,k)))})()")
        ok("3 cordées de la leçon du 10/12 (TMELEC + TTBMA), mélangées, rien de la leçon du 03/12", len(G) == 3 and G[0] == ["Alice AZERTY", "Bruno BERNARD", "Inès IVARS"] and G[1][2] == "Jules JOLY" and sum(len(x) for x in G) == 10, G)
        tx = await p.evaluate("document.getElementById('m').innerText")
        nv = await p.evaluate("[].map.call(document.querySelectorAll('#m .team button[title^=Niveau]'),b=>b.innerText.trim())")
        ok("vérifier les difficultés : classe et Top de chaque élève, niveau de la cordée = meilleur Top (6b d'Inès)", "TTBMA · Top 6b" in tx and "TMELEC · Top 6a" in tx and nv[:1] == ["Niveau 6b"], (nv, tx[tx.find("Alice"):tx.find("Alice")+200]))
        await p.evaluate("escNivSet(ses('esc',T.cls).eq[0].id,0)"); await p.wait_for_timeout(300)
        nv2 = await p.evaluate("[].map.call(document.querySelectorAll('#m .team button[title^=Niveau]'),b=>b.innerText.trim())")
        ok("niveau changé à la main : marqué ✎", nv2[0].endswith("✎") and nv2[0] != "Niveau 6b ✎", nv2)
        sg = await p.evaluate("[].map.call(document.querySelectorAll('#m .sgm button'),b=>b.innerText.trim())")
        ok("réglage « Élèves par cordée : 3 · 4 · 5 » (4 par défaut)", sg[:3] == ["3", "4", "5"] and (await p.evaluate("eqSize()")) == 4, sg)
        tx = await p.evaluate("document.getElementById('m').innerText")
        ok("cordée de 3 signalée « 3 él. » (permis), sans alerte", "3 élèves (4 prévus)" in tx and "⚠ 3" not in tx, tx[tx.find("Cordée"):tx.find("Cordée")+120])
        k = await p.evaluate("(()=>{const c=clsById(T.cls);return people(c).find(x=>x.full==='Jules JOLY').k})()")
        await p.evaluate("(k)=>document.querySelector('[data-gk=\"'+k+'\"]').click()", k); await p.wait_for_timeout(200)
        await p.evaluate("document.querySelector('[data-gab]').click()"); await p.wait_for_timeout(300)
        ab = await p.evaluate("(k)=>[evOf('esc',T.cls,k).st,ses('esc',T.cls).eq.some(t=>t.el.includes(k)),document.getElementById('m').innerText.includes('absent(e) au CCF')]", k)
        ok("🙋 élève absent au CCF : note A, retiré de sa cordée, signalé dans « Sans groupe »", ab == ["abs", False, True], ab)
        await p.evaluate("eqNSet(3)"); await p.wait_for_timeout(200)
        await p.evaluate("eqAuto()"); await p.wait_for_timeout(300)
        ga = await p.evaluate("(k)=>[ses('esc',T.cls).eq.map(t=>t.el.length),ses('esc',T.cls).eq.some(t=>t.el.includes(k))]", k)
        ok("3 par cordée puis « Former au hasard » : 9 présents → 3 cordées de 3, l'absent n'est pas placé", sorted(ga[0]) == [3, 3, 3] and not ga[1], ga)
        await p.evaluate("eqNSet(4);eqFromEsc()"); await p.wait_for_timeout(300)
        gj = await p.evaluate("(k)=>ses('esc',T.cls).eq.some(t=>t.el.includes(k))", k)
        ok("reprise des cordées de la leçon : l'absent n'est pas remis dans une cordée", not gj, gj)
        await shot("1_tpro_reunies", True)
        await p.evaluate("cgPick(clsById(T.cls),(o,K)=>{window.__p=[o.nom,Object.keys(K).length]})"); await p.wait_for_timeout(200)
        await p.evaluate("document.querySelector('[data-cp=\"1\"]').click()"); await p.wait_for_timeout(200)
        pk = await p.evaluate("window.__p")
        ok("Pronote : la classe réunie demande la classe à exporter (TTBMA = 2 élèves)", pk == ["TTBMA", 2], pk)
        await eleve(True); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        oc = await p.evaluate("openClasses().map(o=>o.nom)")
        ok("tablette élève : seule la classe « TPRO » est ouverte", oc == ["TPRO"], oc)
        await p.evaluate("document.querySelectorAll('.epsg').forEach(x=>x.remove());E.cls=openClasses()[0].id;E.act='esc';E.team='';E.tab='eq';saveE();render()"); await p.wait_for_timeout(300)
        tl = await p.evaluate("[].map.call(document.querySelectorAll('#m .tile small'),b=>b.innerText)")
        ok("tablette élève : cordées mélangées proposées", any("Inès" in x and "Alice" in x for x in tl), tl)
        await eleve(False); await p.goto(B + "ccf/"); await p.wait_for_timeout(2500)
        await p.evaluate("go('cls')"); await p.wait_for_timeout(300)
        gid = await p.evaluate("T.cls")
        await p.evaluate("cgSplit()"); await p.wait_for_timeout(300)
        sp = await p.evaluate("[T.cls,[].map.call(document.querySelectorAll('#m .chips .chip'),b=>b.innerText.trim())]")
        ok("séparer : TMELEC et TTBMA reviennent", sp[0] == "lst|TMELEC" and any("TTBMA" in x for x in sp[1]), sp)
        await p.evaluate("cgMake()"); await p.wait_for_timeout(300)
        rv = await p.evaluate("[T.cls,ses('esc',T.cls).eq.length]")
        ok("réunir à nouveau : mêmes cordées retrouvées", rv == [gid, 3], (rv, gid))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    n = sum(1 for x in out if x[1]); print("\n%d / %d" % (n, len(out)))
    sys.exit(0 if n == len(out) else 1)
asyncio.run(main())
