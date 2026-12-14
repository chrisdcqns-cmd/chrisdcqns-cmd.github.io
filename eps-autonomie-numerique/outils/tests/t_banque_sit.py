# 🏦 Banque, échauffements rattachables, vert / rouge, fiche de situation (14/12/2026)
# python3 t_banque_sit.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8874", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8874/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
F = {
 "S1": {"id": "S1", "seq": "Mes situations", "num": "1", "titre": "Le déménageur", "statut": "ok", "val": 1, "banque": True, "objM": "Se déplacer", "but": "Déplacer", "disp": "Par 3", "sits": [{"t": "Le déménageur", "cons": "Porter le ballon", "org": "Un joueur au centre, deux aux extrémités"}], "cr": 1, "u": 11},
 "L1": {"id": "L1", "seq": "Volley-ball", "num": "1", "titre": "Découverte", "statut": "ok", "val": 1, "ech": "Mobilisation articulaire, courses Temps I et Temps II, ballons", "sits": [{"t": "Le yo-yo", "cons": "Monter descendre"}, {"t": "L'essuie-glace", "cons": "Balayer le terrain", "org": "Par 4"}], "cr": 2, "u": 12},
}
SEED = ("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!sessionStorage.getItem('k')){localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:%s,pend:{},since:0}));sessionStorage.setItem('k','1')}}catch(e){}") % json.dumps(F)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 900}); await c.add_init_script(SEED)
        p = await c.new_page(); p.set_default_timeout(6000); p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B + "volley/"); await p.wait_for_timeout(4500)
        await p.evaluate("EPSLC.open('edit','L1')"); await p.wait_for_timeout(900)
        t = await p.evaluate("document.querySelector('.lc-body').innerText")
        ok("fiche de leçon : « But de la leçon », échauffement présent", "But de la leçon" in t and "Échauffement" in t, t[:200])
        ok("plus de doublon « Organisation et rôles »", "Organisation et rôles" not in t and "Dispositif de cette situation" in t, t[:50])
        kb = await p.evaluate("(function(){var b=document.querySelector('[data-bank]');return [b.className,b.textContent]})()")
        ok("leçon pas rangée : bouton rouge « Pas dans ma banque »", "bkn" in kb[0] and "Pas dans ma banque" in kb[1], kb)
        await p.evaluate("document.querySelector('[data-bank]').click()"); await p.wait_for_timeout(300)
        kb = await p.evaluate("(function(){var b=document.querySelector('[data-bank]');return [b.className,b.textContent]})()")
        ok("rangée : bouton vert « Dans ma banque »", "bky" in kb[0] and "✓ Dans ma banque" in kb[1], kb)
        sk = await p.evaluate("(function(){var b=document.querySelectorAll('[data-sitkeep]')[0];return [b.className,b.textContent]})()")
        ok("situation pas rangée : rouge", "bkn" in sk[0], sk)
        await p.evaluate("document.querySelectorAll('[data-sitkeep]')[0].click()"); await p.wait_for_timeout(300)
        sk = await p.evaluate("(function(){var b=document.querySelectorAll('[data-sitkeep]')[0];return [b.className,b.textContent]})()")
        ok("situation rangée : vert", "bky" in sk[0] and "Dans ma banque" in sk[1], sk)
        await p.evaluate("document.querySelectorAll('[data-sitkeep]')[0].click()"); await p.wait_for_timeout(300)
        sk = await p.evaluate("document.querySelectorAll('[data-sitkeep]')[0].className")
        ok("retouchée : retirée de la banque (rouge)", "bkn" in sk, sk)
        # banque de situations : mes situations d'abord, y compris celles des leçons
        await p.evaluate("document.querySelector('[data-sitbq]').click()"); await p.wait_for_timeout(1200)
        bt = await p.evaluate("(document.querySelector('.lc-bqm')||{}).innerText||''")
        ok("banque : le déménageur (Mes situations) et yo-yo / essuie-glace (mes leçons) y sont", "déménageur" in bt.lower() and "yo-yo" in bt.lower() and "essuie-glace" in bt.lower(), bt[:300])
        ok("banque : les situations proposées restent", "Proposée" in bt, bt[:100])
        ok("banque : déménageur avant les proposées", bt.lower().find("déménageur") < bt.find("· Proposée"), bt[:100])
        await p.evaluate("document.querySelector('[data-bqx]').click()"); await p.wait_for_timeout(200)
        # échauffement : le mien est rattachable
        await p.evaluate("document.querySelector('[data-echbq]').click()"); await p.wait_for_timeout(1000)
        et = await p.evaluate("(document.querySelector('.lc-bqm')||{}).innerText||''")
        ok("échauffements : celui de ma leçon est proposé (avant les types)", "Mobilisation articulaire, courses Temps I" in et and et.find("Mobilisation") < et.find("Type"), et[:300])
        await p.evaluate("document.querySelector('[data-bqx]').click()"); await p.wait_for_timeout(200)
        await p.evaluate("document.querySelector('[data-echkeep]').click()"); await p.wait_for_timeout(500)
        ek = await p.evaluate("(function(){var b=document.querySelector('[data-echkeep]');return [b.className,b.textContent]})()")
        ok("échauffement rangé : vert", "bky" in ek[0], ek)
        # fiche de situation
        await p.evaluate("EPSLC.open('edit','S1')"); await p.wait_for_timeout(900)
        t2 = await p.evaluate("document.querySelector('.lc-body').innerText")
        ok("fiche de situation : « But de la situation », pas « But de la leçon »", "But de la situation" in t2 and "But de la leçon" not in t2, t2[:300])
        ok("fiche de situation : pas d'échauffement", await p.evaluate("!document.querySelector('[data-f=\"ech\"]')&&!document.querySelector('[data-echbq]')"), "")
        ok("fiche de situation : objectif moteur gardé, autres = buts de la situation", "Objectif moteur" in t2 and "But méthodologique de la situation" in t2 and "Objectif méthodologique" not in t2, t2[:400])
        ok("fiche de situation : plus d'« Organisation et rôles »", "Organisation et rôles" not in t2.replace("organisation, groupes", ""), t2[:400])
        d = await p.evaluate("(document.querySelector('[data-f=\"disp\"]')||{}).value||''")
        ok("l'organisation de la situation est reprise dans le dispositif", "Par 3" in d and "Un joueur au centre" in d, d)
        bk = await p.evaluate("document.querySelector('.lc-bk')&&document.querySelector('.lc-bk').textContent")
        ok("situation écrite : « Dans ma banque (automatique) » en vert", bk and "automatique" in bk, bk)
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d / %d" % (sum(R), len(R))); sys.exit(0 if all(R) else 1)
