# 📄 CCF : import d'un export CSV de Pronote dans « ✍ Nouvelle classe saisie à la main » (18/12/2026, « je n'arrive pas à importer la classe ») ;
#   et même règle à l'accueil : élève avec une date de « Sortie » passée écarté. Fichier au format exact de Pronote (BOM, ;, guillemets), noms inventés.
# python3 t_ccf_import_pronote.py <racine du dépôt>
import asyncio, sys, subprocess, time, os, tempfile
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8918", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8918/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
CSV = '\ufeffÉlèves;Encouragement/Valorisation;Né(e) le;Sexe;Adresse E-mail;Entrée;Sortie;Classe de rattachement;Tuteur;Cnx Ele.;Cnx Resp.;Option 1;Option 2;Option 3;Régime\r\n' + "".join(
    f'"{n}";"";"01/01/2010";"Masculin";"";01/09/2026;{s};"";"";"";"";"ANGLAIS LV1";"";"";"EXTERNE LIBRE"\r\n' for n, s in
    [("AAA Noé", ""), ("BBB Ethan", ""), ("BBB Mylan", ""), ("CCC Kyliane", ""), ("DÉLÈVE Marius", ""), ("SORTI Nolhan", "03/09/2026"), ("EEE Jean-Paul", "")])
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    f = os.path.join(tempfile.mkdtemp(), "Export_CSV_2.csv"); open(f, "w", encoding="utf-8", newline="").write(CSV)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x))); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(1000)
        await p.evaluate("localStorage.setItem('eps.lists.v1',JSON.stringify({items:{},pend:{}}));localStorage.setItem('ccf.t',JSON.stringify({act:'bk',cls:'',view:'pres',autoD:new Date().toDateString(),autoK:'x'}))")
        await p.goto(B + "ccf/"); await p.wait_for_timeout(2500); await p.evaluate("go('pres')"); await p.wait_for_timeout(300)
        await p.evaluate("[].find.call(document.querySelectorAll('#m button'),x=>/Nouvelle classe saisie à la main/.test(x.innerText)).click()"); await p.wait_for_timeout(300)
        vis = await p.evaluate("!!document.querySelector('.cmf').offsetParent")
        await p.set_input_files("#cmF", f); await p.wait_for_timeout(500)
        ch = await p.evaluate("[].map.call(document.querySelectorAll('#cmL .chip'),x=>x.innerText.replace(' ✕',''))")
        ok("bouton « 📄 Importer un fichier » ; export Pronote lu : 6 élèves, l'élève sorti de la classe écarté, accents gardés", vis and ch == ["AAA Noé", "BBB Ethan", "BBB Mylan", "CCC Kyliane", "DÉLÈVE Marius", "EEE Jean-Paul"], ch)
        await p.fill("#cmN", "CAP2"); await p.click("[data-ok]"); await p.wait_for_timeout(500)
        st = await p.evaluate("({n:people(clsById(T.cls)).length,nom:clsById(T.cls).nom,v:ses('bk',T.cls).voie,chips:[].map.call(document.querySelectorAll('#m .chip'),x=>x.innerText)})")
        ok("classe CAP2 créée, choisie, voie CAP, proposée dans les classes du CCF", st["n"] == 6 and st["nom"] == "CAP2" and st["v"] == "cap" and any("CAP2" in x for x in st["chips"]), st)
        await p.evaluate("[].find.call(document.querySelectorAll('#m button'),x=>/Compléter la liste/.test(x.innerText)).click()"); await p.wait_for_timeout(300)
        await p.click(".mdl.emm summary"); await p.fill("#cmT", CSV.replace("SORTI Nolhan\";\"\";\"01/01/2010\";\"Masculin\";\"\";01/09/2026;03/09/2026", "FFF Lou\";\"\";\"01/01/2010\";\"Masculin\";\"\";01/09/2026;")); await p.click("[data-paste]"); await p.wait_for_timeout(300)
        ch2 = await p.evaluate("[].map.call(document.querySelectorAll('#cmL .chip'),x=>x.innerText.replace(' ✕',''))")
        ok("export collé dans « Coller une liste » : lu pareil, élèves déjà dans la liste non repris", ch2 == ["FFF Lou"], ch2)
        await p.click(".mdl [data-x]")
        # accueil : même règle de sortie
        await p.goto(B); await p.wait_for_timeout(2000)
        await p.evaluate("EPSD.importList()"); await p.wait_for_timeout(600); await p.set_input_files("#epsi-f", f); await p.wait_for_timeout(600)
        t = await p.evaluate("document.querySelector('#epsi').innerText")
        ok("accueil, importer une liste : 6 élèves, élève sorti écarté", "6 élèves trouvés" in t and "SORTI" not in t, t[:200])
        ok("aucune erreur JavaScript", not errs, errs)
        await b.close()
    srv.terminate(); print(f"\n{sum(out)}/{len(out)} contrôles réussis"); sys.exit(0 if all(out) else 1)
asyncio.run(main())
