# 🧭 Préparation → 🗂 Séquence : 🧭 Trame · 📋 Leçons · ▶ Situations (06/12/2026, demande de l'enseignant) :
#   trame = N° · Date · Résumé · Objectif · Contenus (son projet de séquence) ; une ligne = la fiche de leçon (aperçu + ✎ Modifier) ;
#   « ✎ Modifier la trame » modifie les fiches ; 📅 Leçon du jour : plus d'appel, un aperçu de la leçon.
# python3 t_trame.py <racine du dépôt> [capture.png]
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SHOT = sys.argv[2] if len(sys.argv) > 2 else ""
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8879/eps-autonomie-numerique/"; CL = "2GT1 TEST"; APP = "escalade"
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND"]
L = {"l1": {"id": "l1", "seq": "Volley 2GT", "num": "1", "titre": "Découverte de l'activité", "but": "Découvrir l'activité, les règles, le matériel.", "cont": "Mise en place du matériel\nDécouverte de la passe 10 doigts\nDécouverte du service cuillère", "statut": "ok", "cls": [CL], "sits": [{"t": "Passe 10 doigts", "cons": "Par 2"}, {}], "prog": [], "u": 1},
     "l2": {"id": "l2", "seq": "Volley 2GT", "num": "2", "titre": "Jeu en 2 contre 2", "but": "Construire l'attaque.", "statut": "ok", "cls": [CL], "sits": [{}, {}], "prog": [], "u": 1}}
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));if(!localStorage.getItem('eps.lecons." + APP + ".v1'))localStorage.setItem('eps.lecons." + APP + ".v1',JSON.stringify({items:" + json.dumps(L) + ",pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1180, "height": 820}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + APP + "/"); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){try{epsSelectClass&&epsSelectClass('" + CL + "')}catch(e){}})()"); await p.wait_for_timeout(600)
        nav = await p.evaluate("(document.querySelector(\".epst-nav [data-t='seq']\")||{}).innerText||''")
        ok("onglet « Leçon » (refonte du 07/12/2026, avant « 🧭 Préparation »)", "Leçon" in nav or "Préparation" in nav, nav)
        await p.evaluate("EPSLC.open('plan')"); await p.wait_for_timeout(900)
        tx = await p.evaluate("[].map.call(document.querySelectorAll('[data-pv]'),function(b){return b.innerText}).join('|')")
        ok("onglets Trame · Leçons · Situations dans cet ordre", tx.startswith("🧭 Trame|📋 Leçons") and "▶ Situations" in tx.split("|")[2], tx)
        th = await p.evaluate("(document.querySelector('.lc-tr')||{}).innerText||''")
        ok("trame : Résumé · Objectif · Contenus, contenus en liste", all(k in th for k in ["Résumé", "Objectif", "Contenus", "Découverte de la passe 10 doigts", "Jeu en 2 contre 2"]), th[:200])
        await p.click("[data-trl='l1']"); await p.wait_for_timeout(500)
        pv = await p.evaluate("(document.querySelector('[data-trprev]')||{}).innerText||''")
        ok("clic sur une ligne → aperçu de la fiche", "Découverte de l'activité" in pv and "Passe 10 doigts" in pv and "Modifier la fiche" in pv, pv[:200])
        if SHOT: await p.screenshot(path=SHOT)
        await p.click("[data-trprev] [data-pfi]"); await p.wait_for_timeout(700)
        ed = await p.evaluate("[].some.call(document.querySelectorAll('textarea,input'),function(t){return /passe 10 doigts/.test(t.value)})")
        ok("✎ Modifier la fiche → éditeur de la fiche avec ses contenus", ed)
        await p.evaluate("EPSLC.open('plan')"); await p.wait_for_timeout(700)
        await p.evaluate("(function(){var b=document.querySelector('[data-pv=trame]');if(b)b.click()})()"); await p.wait_for_timeout(300)
        await p.click("[data-tred]"); await p.wait_for_timeout(400)
        await p.fill("[data-tre='l2'] [data-tf='cont']", "Jeu 2 contre 2\nRôle d'arbitre"); await p.dispatch_event("[data-tre='l2'] [data-tf='cont']", "change"); await p.wait_for_timeout(300)
        st = await p.evaluate("JSON.parse(localStorage.getItem('eps.lecons." + APP + ".v1')).items.l2.cont||''")
        ok("trame modifiable : la fiche est modifiée", "Rôle d'arbitre" in st, st)
        await p.click("[data-trdn='0']"); await p.wait_for_timeout(400)
        o = await p.evaluate("(function(){var I=JSON.parse(localStorage.getItem('eps.lecons." + APP + ".v1')).items;return [I.l1.num,I.l2.num]})()")
        ok("trame : ↓ réordonne et renumérote les fiches", o == ["2", "1"], o)
        await p.click("[data-tred]"); await p.wait_for_timeout(300)
        await p.click("[data-trdate]"); await p.wait_for_timeout(300)
        ok("📅 Dater d'après l'emploi du temps : réponse affichée", len(await p.evaluate("(document.querySelector('[data-trmsg]')||{}).innerText||''")) > 10)
        await p.click("[data-trprint]"); await p.wait_for_timeout(800)
        ok("🖨 Projet de séquence : aperçu avec ⬇ Word", await p.evaluate("!!document.querySelector('.lc-modal [data-wd]') && /Trame de la séquence/.test(document.querySelector('.lc-modal iframe').srcdoc)"))
        await p.evaluate("document.querySelectorAll('.lc-modal').forEach(function(m){m.remove()})")
        await p.click("[data-trl='l1']"); await p.wait_for_timeout(300)
        if not await p.evaluate("!!document.querySelector('[data-trai]')"): await p.click("[data-trl='l1']"); await p.wait_for_timeout(300)
        ok("aperçu : ✨ Proposer les situations", await p.evaluate("!!document.querySelector('[data-trai]')"))
        await p.evaluate("(function(){var k='eps.lecons." + APP + ".v1',V=JSON.parse(localStorage.getItem(k));V.items.b1={id:'b1',seq:'Mes situations',num:'1',titre:'Situation banque',statut:'ok',sits:[{t:'Montante-descendante',cons:'2 contre 2'}],prog:[],u:1};localStorage.setItem(k,JSON.stringify(V))})()")
        await p.click("[data-pv=sit]"); await p.wait_for_timeout(300)
        await p.click("[data-psput]"); await p.wait_for_timeout(300)
        await p.click(".lc-modal [data-to='l2']"); await p.wait_for_timeout(300)
        st2 = await p.evaluate("JSON.parse(localStorage.getItem('eps.lecons." + APP + ".v1')).items.l2.sits.map(function(x){return x&&x.t||''}).join('|')")
        ok("＋ Dans une leçon : situation de la banque copiée dans la leçon", "Montante-descendante" in st2, st2)
        seqs = await p.evaluate("[].map.call(document.querySelectorAll('[data-psq]'),function(b){return b.innerText}).join('|')")
        ok("« Mes situations » n'est pas une séquence", "Mes situations" not in seqs, seqs)
        s = await p.evaluate("[].map.call(document.querySelectorAll('.lc-snr'),function(b){return b.innerText}).join(' ')")
        ok("▶ Situations : situations des fiches de la séquence", "Passe 10 doigts" in s, s)
        await p.evaluate("(function(){var k='eps.lecons." + APP + ".v1',V=JSON.parse(localStorage.getItem(k));V.items.l1.prog=[{c:'" + CL + "',at:Date.now()+3600e3}];localStorage.setItem(k,JSON.stringify(V))})()")
        await p.evaluate("EPSLC.open('live')"); await p.wait_for_timeout(900)
        ap = await p.evaluate("(document.querySelector('[data-jprev]')||{}).innerText||''")
        ok("📅 Leçon du jour : sans bloc d'appel, avec l'aperçu de la leçon", not await p.evaluate("!!document.querySelector('.lc-ov [data-ab]')") and "Découverte de l'activité" in ap and "Modifier la fiche" in ap, ap[:200])
        ok("aperçu du jour : ▶ Lancer", "Lancer" in ap)
        await p.click("[data-jpfi]"); await p.wait_for_timeout(700)
        ok("aperçu du jour → ✎ fiche", await p.evaluate("[].some.call(document.querySelectorAll('textarea,input'),function(t){return /Découverte de l.activité/.test(t.value)})"))
        await b.close()
    srv.terminate()
    for t, c, d in out: print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]))
    print("erreurs de page : " + (", ".join(errs) or "aucune")); print("%d / %d" % (sum(1 for x in out if x[1]), len(out)))
asyncio.run(main())
