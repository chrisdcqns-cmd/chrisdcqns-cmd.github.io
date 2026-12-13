# Biathlon relié au suivi et au carnet de notes : grille et évaluation relevées (EPSREF), visibles dans « Suivi et compétences ». python3 t_biathlon_carnet.py <racine>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8871/eps-autonomie-numerique/"
REF = "JSON.parse(localStorage.getItem('eps.ref.v1')||'{\"items\":{}}').items"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768})
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(2500)
        await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(1500)
        await p.goto(B + "biathlon/"); await p.wait_for_timeout(5000)
        cls = await p.evaluate("(classesBI().find(c=>/D[ÉE]MO/i.test(c.nom))||{}).nom||''")
        out.append(("la classe fictive est dans Biathlon", bool(cls), cls))
        await p.evaluate("window.epsSelectClass('%s')" % cls); await p.wait_for_timeout(400)
        # une épreuve terminée pour le premier élève, puis l'onglet Évaluer
        who = await p.evaluate("presents(nomClasse())[0]")
        await p.evaluate("(()=>{const id=rNew(nomClasse(),%s),r=stGet(id),now=Date.now();r.t0=now-300000;r.fin=now;r.st=1;r.ph=4;r.S=[{pos:'Assis',hit:[1,1,1,0,1],miss:1,d:30000},{pos:'Assis',hit:[1,1,1,1,1],miss:0,d:28000}];r.T=[{k:'c',at:70000,tours:3,pen:0},{k:'t',at:100000},{k:'c',at:190000,tours:4,pen:1},{k:'t',at:218000},{k:'c',at:290000,tours:3,pen:0}];r.tot=290000;stPut(id,r)})()" % json.dumps(who)); await p.wait_for_timeout(300)
        await p.evaluate("EPSTBI.go('eval')"); await p.wait_for_timeout(2500)
        tx = await p.evaluate("(document.querySelector('.epst-panel')||document.body).innerText")
        out.append(("Évaluer : grille CA1 et « Ses résultats » avec l'épreuve de l'élève", "Performance" in tx and ("Épreuve" in tx or "épreuve" in tx), tx[:200].replace("\n", " ")))
        n = await p.evaluate("(()=>{const L=[...document.querySelectorAll('.epse-deg[data-c][data-d=\"2\"]')].filter(e=>e.getClientRects().length);L.forEach(e=>e.click());return L.length})()"); await p.wait_for_timeout(1200)
        out.append(("Évaluer : 4 critères notés par boutons de degré", n >= 4, n))
        await p.evaluate("window.EPSREF&&EPSREF.snap()"); await p.wait_for_timeout(600)
        I = await p.evaluate(REF)
        gr = [k for k in I if k.startswith("gr|") and "bia" in json.dumps(I[k])[:400].lower() and not I[k].get("del")]
        sn = [k for k in I if k.startswith("sn|") and not I[k].get("del") and (I[k].get("app") == "bia" or "|bia|" in k or k.startswith("sn|bia"))]
        out.append(("suivi : la grille du biathlon est relevée (EPSREF)", len(gr) >= 1, [k for k in I if k.startswith("gr|")][:12]))
        out.append(("suivi : l'évaluation de la classe est relevée, avec les degrés de l'élève", len(sn) >= 1 and any(I[k].get("el") for k in sn), [k for k in I if k.startswith("sn|")][:12]))
        # note de l'élève dans l'évaluation commune
        note = await p.evaluate("(()=>{try{const s=JSON.parse(localStorage.getItem('eps.eval.bia.v1')||'{}');return Object.keys(s.items||{}).filter(k=>!s.items[k].del).length}catch(e){return -1}})()")
        out.append(("évaluation enregistrée dans le magasin commun du biathlon (partagé entre tablettes)", note >= 1, note))
        # page « Suivi et compétences » : l'activité y figure
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(3000)
        await p.evaluate("(()=>{const b=document.querySelector('[data-t=act]');if(b)b.click()})()"); await p.wait_for_timeout(600)
        t2 = await p.evaluate("document.body.innerText")
        out.append(("Suivi et compétences → Activités : Biathlon listé", "Biathlon" in t2, None))
        await p.evaluate("(()=>{const b=document.querySelector('[data-t=cn]');if(b)b.click()})()"); await p.wait_for_timeout(900)
        await p.evaluate("(()=>{const b=[...document.querySelectorAll('button,a,[data-c],[data-cl]')].filter(e=>e.getClientRects().length&&/D[ÉE]MO/i.test(e.innerText||'')).pop();if(b)b.click()})()"); await p.wait_for_timeout(1200)
        t3 = await p.evaluate("document.body.innerText")
        out.append(("Carnet de notes : la colonne du biathlon existe pour la classe", "Biathlon" in t3 or "biathlon" in t3, t3[:300].replace("\n", " ")))
        await p.screenshot(path="/tmp/bia/cap/carnet-bia.png")
        await b.close()
    ko = 0
    for n, ok, d in out:
        if not ok: ko += 1; print("ÉCHEC", n, "|", d)
        else: print("ok   ", n)
    for x in errs:
        if "script.google" in x: continue
        ko += 1; print("ERREUR PAGE", x)
    print(ko, "échec(s)"); return ko
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
