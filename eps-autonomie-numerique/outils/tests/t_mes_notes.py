# 🎒 « Mes notes » dans l'espace EPS des élèves (11/12/2026) : réglage du carnet (partager, note, détail, moyenne, périodes), relevé en|… synchronisé,
#   repris par la page espace/ dans l'espace publié de l'élève, onglet « Mes notes » de mon-bilan/ (simulation).
# python3 t_mes_notes.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8897", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8897/eps-autonomie-numerique/"; CL = "2GT1 TEST"
NOMS = ["Lina MARTIN", "Noah PETIT"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 860}); await c.add_init_script(SEED)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2500)
        an = await p.evaluate("EPSREF.annee()"); y = an.split("-")[0]
        T = await p.evaluate("EPSREF.today()")
        await p.evaluate("""([cl,d])=>{var put=function(k,id,it){var V=JSON.parse(localStorage.getItem(k)||'null')||{items:{},pend:{},since:0};it.id=id;it.u=Date.now();V.items[id]=it;localStorage.setItem(k,JSON.stringify(V))};
          put('eps.leceval.volley.v1',cl+'|'+d,{cls:cl,day:d,theme:'La passe haute',el:{'lina martin':{p:2.4,s:1.8,t:2.4,m:3}}});}""", [CL, T])
        await p.reload(); await p.wait_for_timeout(2000)
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text=CL).first.click(); await p.wait_for_timeout(800)
        ok("bouton « 🎒 Notes dans l'espace des élèves » dans le carnet", await p.locator("#cnesp").count() == 1)
        ok("non partagé par défaut : aucun relevé", await p.evaluate("!Object.keys(JSON.parse(localStorage.getItem('eps.ref.v1')||'{\"items\":{}}').items).some(function(i){return i.indexOf('en|')===0})"))
        await p.click("#cnesp"); await p.wait_for_timeout(300); await p.click("#ov [data-esg=on] [data-v='1']"); await p.wait_for_timeout(500)
        txt = await p.locator("#ov").inner_text()
        ok("aperçu : leçon du jour avec thème, note et détail (Participation 4 / 5)", "thème : La passe haute" in txt and "Participation : 4 / 5" in txt and "Moteur : 5 / 5" in txt and "/ 10" in txt, txt[:500])
        k = await p.evaluate("EPSREF.nk('Lina MARTIN')")
        en = await p.evaluate("([cl,an,k])=>{var o=EPSREF.one('en|'+an+'|'+EPSREF.ck(cl));return o?o.el[k]:null}", [CL, an, k])
        ok("relevé en|… enregistré (synchronisé)", en and en["pers"] and en["pers"][0]["notes"][0]["t"], en)
        # sans la note
        await p.click("#ov [data-esg=note] [data-v='0']"); await p.wait_for_timeout(400)
        en = await p.evaluate("([cl,an,k])=>EPSREF.one('en|'+an+'|'+EPSREF.ck(cl)).el[k]", [CL, an, k])
        n0 = en["pers"][0]["notes"][0]; ok("« note : non » : pas de note ni de moyenne, détail gardé", n0["t"] == "" and en["pers"][0]["moy"] is None and "Participation" in n0["det"], en)
        await p.click("#ov [data-esg=det] [data-v='0']"); await p.wait_for_timeout(400)
        en = await p.evaluate("([cl,an,k])=>EPSREF.one('en|'+an+'|'+EPSREF.ck(cl)).el[k]", [CL, an, k])
        ok("« détail : non » : seulement ce qui a été évalué", en["pers"][0]["notes"][0]["det"] == "" and "Leçon du" in en["pers"][0]["notes"][0]["quoi"], en)
        await p.click("#ov [data-esg=note] [data-v='1']"); await p.click("#ov [data-esg=det] [data-v='1']"); await p.wait_for_timeout(400)
        # page espace/ : notes ajoutées à l'espace publié
        q = await c.new_page(); q.on("pageerror", lambda x: errs.append("espace " + str(x)[:200]))
        await q.goto(B + "espace/?cls=" + CL); await q.wait_for_timeout(2500)
        nd = await q.evaluate("([cl])=>EPSESP.notesDe(cl,'Lina MARTIN')", [CL])
        ok("espace/ : notes de l'élève reprises pour la publication", nd and nd["pers"] and nd["pers"][0]["notes"][0]["t"], nd)
        ok("espace/ : rien pour un élève sans note", not (await q.evaluate("([cl])=>{var n=EPSESP.notesDe(cl,'Noah PETIT');return n&&n.pers.length}", [CL])))
        # désactiver : relevé retiré
        await p.click("#ov [data-esg=on] [data-v='0']"); await p.wait_for_timeout(400)
        ok("partage coupé : relevé retiré", await p.evaluate("([cl,an])=>!EPSREF.one('en|'+an+'|'+EPSREF.ck(cl))", [CL, an]))
        # mon-bilan (simulation) : onglet Mes notes
        m = await c.new_page(); m.on("pageerror", lambda x: errs.append("mon-bilan " + str(x)[:200]))
        await m.goto(B + "mon-bilan/?demo=1"); await m.wait_for_timeout(1500)
        ok("mon-bilan : onglet « Mes notes »", await m.locator("[data-tab=notes]").count() == 1)
        await m.click("[data-tab=notes]"); await m.wait_for_timeout(300)
        t = await m.locator("#res").inner_text()
        ok("Mes notes : période, moyenne, activité, ce à quoi correspond la note, coefficient", "T1" in t and "14,25" in t and "VOLLEY" in t.upper() and "Évaluation finale" in t and "Coefficient 2" in t, t[:400])
        await m.screenshot(path="/tmp/mesnotes.png")
        await b.close()
    srv.terminate()
    ok("aucune erreur JavaScript", not errs, errs)
    print(sum(out), "/", len(out))
asyncio.run(main())
