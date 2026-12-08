# Barre de l'enseignant (08/12/2026, « quand je clique sur Bilan, tantôt ça me laisse sur Évaluer, si je double-clique ça me met sur Suivi,
# des fois ça revient sur Leçon ; vérifie bien tous les boutons » ; « je ne vois pas la vue élève »).
# Chaque onglet, depuis chaque autre, en simple et en double appui : seul l'onglet touché est allumé, et son écran est affiché. Deux largeurs.
# python3 t_ct_barre.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8856", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8856/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1},c2:{id:'c2',nom:'2GT',el:['PETIT Inès'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
TABS = ["Leçon", "Équipes", "Situations", "Évaluer", "Suivi", "Bilan"]
CUR = {"Leçon": "seq", "Équipes": "cls", "Situations": "bib", "Évaluer": "eval", "Suivi": "suivi", "Bilan": "bil"}
ETAT = "(()=>{const r=document.getElementById('lc-recap'); return {cur:EPSTCT.cur, on:[...document.querySelectorAll('.epst-nav button.on')].map(b=>b.innerText.trim().replace(/^[^A-Za-zÀ-ÿ]+/,'')), bil:!!(r&&r.isConnected&&r.getBoundingClientRect().width>0), vue:document.documentElement.classList.contains('epst-vue-on')}; })()"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for W in (1000, 800):
            c = await b.new_context(service_workers="block", viewport={"width": W, "height": 760}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
            p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500); await p.evaluate("epsSelectClass('TGT');EPST.cur.go('seq')"); await p.wait_for_timeout(1200)
            bad = []
            async def tap(t, dbl):
                bt = p.locator(".epst-nav button", has_text=t).first
                await (bt.dblclick() if dbl else bt.click()); await p.wait_for_timeout(1100)
                e = await p.evaluate(ETAT)
                if e["cur"] != CUR[t] or e["on"] != [t] or (t == "Bilan") != e["bil"] or e["vue"]: bad.append((t, "double" if dbl else "simple", e))
            n = 0
            for a in TABS:
                for z in TABS:
                    if a == z: continue
                    await tap(a, False); await tap(z, n % 2 == 1); n += 1
            ok(f"{W} px : {n} passages d'un onglet à l'autre (simple et double appui), le bon onglet allumé et son écran", not bad, bad[:4])
            await tap("Bilan", False); await shot(p, f"bil{W}")
            await p.locator(".epst-tb button", has_text="Bilans & avis").first.click(); await p.wait_for_timeout(1500); e = await p.evaluate(ETAT)
            ok(f"{W} px : « Bilans & avis de la classe » depuis Bilan : Bilan reste allumé", e["on"] == ["Bilan"] and e["cur"] == "bil", e)
            await tap("Leçon", False); ok(f"{W} px : retour à Leçon après les bilans", not [x for x in bad if x[0] == "Leçon"])
            v = p.locator("[data-1vue]"); ok(f"{W} px : bouton Vue élève visible dans la barre", await v.is_visible())
            await v.click(); await p.wait_for_timeout(300); await p.get_by_text("Avec la leçon").last.click(); await p.wait_for_timeout(1200)
            e = await p.evaluate(ETAT); await shot(p, f"vue{W}"); ok(f"{W} px : Vue élève s'ouvre", e["vue"], e)
            await tap("Bilan", False); ok(f"{W} px : Bilan depuis la Vue élève", not [x for x in bad if x[0] == "Bilan"])
            await c.close()
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
