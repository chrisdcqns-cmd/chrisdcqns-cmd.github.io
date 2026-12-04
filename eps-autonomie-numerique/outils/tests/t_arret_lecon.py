# ⏹ Arrêter / ↩ reprendre la leçon, classes de la leçon en cours seules, petit « ↩ Annuler », boutons fixes dans les onglets (30/11/2026).
# python3 t_arret_lecon.py <racine du dépôt> [dossier des captures]
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8861", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8861/eps-autonomie-numerique/"
N1 = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]; N2 = ["Jade MOREAU", "Louis SIMON", "Tom ROUX"]
SEED = "try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1 TEST',el:" + json.dumps(N1) + ",u:1},c2:{id:'c2',nom:'1GT TEST',el:" + json.dumps(N2) + ",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 820, "height": 1180}, has_touch=True); await c.add_init_script(SEED)
        # 1 · pilotage commun (Danse) : arrêter puis reprendre
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("danse " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "danse/"); await p.wait_for_timeout(4500)
        await p.evaluate("EPSLC.ctl.start('2GT1 TEST','')"); await p.evaluate("EPSLC.controle({cls:'2GT1 TEST'})"); await p.wait_for_timeout(1200)
        t = await p.evaluate("document.getElementById('lc-ctl').innerText")
        out.append(("pilotage : bandeau « Leçon en cours » avec ⏹ Arrêter", "Arrêter la leçon" in t, t[:200]))
        sel = await p.evaluate("(function(){var s=document.querySelector('#lc-ctl [data-c]');return s?s.options.length:0})()")
        out.append(("pilotage : seule la classe de la leçon en cours est proposée", sel == 0 and "1GT TEST" not in t.split("Leçon en cours")[0], sel))
        if SHOTS: await p.screenshot(path=os.path.join(SHOTS, "arret-1-en-cours.png"))
        await p.click("#lc-ctl [data-eps-lstop]"); await p.wait_for_timeout(900)
        st = await p.evaluate("EPSLC.ctl.state('2GT1 TEST')")
        out.append(("arrêt : leçon arrêtée, heure gardée", not st["on"] and st["stopped"] > 0, st))
        await p.evaluate("(function(){var r=document.getElementById('lc-recap');if(r)r.remove();document.querySelectorAll('.lc-ov').forEach(function(o){if(o.id!=='lc-ctl')o.style.display='none'})})()")
        await p.evaluate("EPSLC.controle({cls:'2GT1 TEST'})"); await p.wait_for_timeout(900)
        t = await p.evaluate("document.getElementById('lc-ctl').innerText")
        out.append(("pilotage : « ↩ Reprendre la leçon » proposé", "Reprendre la leçon" in t, t[:200]))
        if SHOTS: await p.screenshot(path=os.path.join(SHOTS, "arret-2-arretee.png"))
        await p.click("#lc-ctl [data-eps-lres]"); await p.wait_for_timeout(700)
        st = await p.evaluate("EPSLC.ctl.state('2GT1 TEST')")
        out.append(("reprise : la leçon repart (même début)", st["on"] and not st["stopped"], st))
        await p.close()
        # 2 · Escalade : tablette de contrôle et Leçons et classes
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("escalade " + str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "escalade/"); await p.wait_for_timeout(5000)
        await p.evaluate("(function(){var k=CL.find(function(c){return c.nom=='2GT1 TEST'});CF.sel=k.id;activate(k.id);EPSLC.ctl.start('2GT1 TEST','');S.T=true;S.t='ctl';render()})()"); await p.wait_for_timeout(1200)
        t = await p.evaluate("document.getElementById('m').innerText")
        out.append(("escalade · contrôle : ⏹ Arrêter la leçon", "Arrêter la leçon" in t, t[:300]))
        out.append(("escalade · contrôle : l'autre classe (sans leçon) n'apparaît pas", "1GT TEST" not in t, t[:300]))
        if SHOTS: await p.screenshot(path=os.path.join(SHOTS, "arret-3-escalade.png"))
        await p.click("#m [data-eps-lstop]"); await p.wait_for_timeout(1200)
        t = await p.evaluate("document.getElementById('m').innerText")
        out.append(("escalade · après arrêt : « ↩ Reprendre la leçon »", "Reprendre la leçon" in t, t[:300]))
        await p.evaluate("(function(){var r=document.getElementById('lc-recap');if(r)r.remove();document.querySelectorAll('.lc-ov').forEach(function(o){o.style.display='none'})})()")
        await p.click("#m [data-eps-lres]"); await p.wait_for_timeout(900)
        out.append(("escalade · reprise", await p.evaluate("EPSLC.ctl.state('2GT1 TEST').on"), ""))
        await p.evaluate("S.t='set';S.le=null;S.lv=null;render()"); await p.wait_for_timeout(800)
        t = await p.evaluate("document.getElementById('m').innerText")
        out.append(("escalade · Leçons et classes, leçon en cours : pas les autres classes", "1GT TEST" not in t and "Autre classe" in t, t[:400]))
        await p.close()
        # 3 · onglets : 🎙 / 🔄 ne bougent pas au défilement ; petit ↩ Annuler
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append("volley " + str(x)[:200]))
        await p.goto(B + "volley/"); await p.wait_for_timeout(5000)
        pos = "(function(){var r={};['eob-btn','eps-upd'].forEach(function(i){var e=document.getElementById(i);r[i]=e&&e.parentNode?(e.parentNode.className||e.parentNode.tagName):''});return r})()"
        a = await p.evaluate(pos)
        await p.evaluate("document.body.style.minHeight='4000px'"); moves = set()
        for y in (300, 900, 1500, 600, 100, 0, 800):
            await p.mouse.wheel(0, y - await p.evaluate("scrollY")); await p.wait_for_timeout(700); moves.add(json.dumps(await p.evaluate(pos)))
        out.append(("onglets : 🎙 et 🔄 restent dans la barre des onglets en défilant", len(moves) == 1 and "epst-nav" in json.dumps(a), (a, moves)))
        await p.evaluate("window.scrollTo(0,0)")
        await p.mouse.click(5, 600); await p.evaluate("(function(){var k='eps.evmod.volley.v1',v=JSON.parse(localStorage.getItem(k)||'{\"items\":{}}');v.items=v.items||{};v.items.t1={id:'t1',u:Date.now()};localStorage.setItem(k,JSON.stringify(v))})()")
        await p.wait_for_timeout(1000)
        u = await p.evaluate("(function(){var e=document.getElementById('eps-undo');if(!e||e.style.display=='none')return null;var r=e.getBoundingClientRect();return {t:e.innerText,h:r.height,w:r.width}})()")
        out.append(("↩ Annuler : petit, sans « Enregistré »", u is not None and "Enregistré" not in u["t"] and u["h"] <= 34, u))
        if SHOTS: await p.screenshot(path=os.path.join(SHOTS, "arret-4-annuler.png"))
        await p.close(); await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: ok = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if ok else 1)
