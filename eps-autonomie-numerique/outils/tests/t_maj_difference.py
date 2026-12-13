# ⚡ Mise à jour par différence (13/12/2026) : copie de travail du dépôt, service worker réel ; publication simulée (version + 1, un fichier
# modifié, empreintes refaites) → la tablette ne retélécharge que ce fichier, et la copie neuve est bien la nouvelle.
# python3 t_maj_difference.py <racine du dépôt>
import asyncio, sys, subprocess, time, shutil, tempfile, re, os
from pathlib import Path
from playwright.async_api import async_playwright
SRC = Path(sys.argv[1]).resolve(); T = Path(tempfile.mkdtemp()) / "site"
shutil.copytree(SRC, T, ignore=shutil.ignore_patterns(".git", "tests", "*.mp4"))
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8931", "--bind", "127.0.0.1", "--directory", str(T)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
O = "http://localhost:8931"; B = O + "/eps-autonomie-numerique/"
def emp(): subprocess.run([sys.executable, str(T / "eps-autonomie-numerique/outils/empreintes.py")], check=True, capture_output=True)
out = []
def ok(t, c, d=""): out.append((t, bool(c), d))
async def main():
    emp()
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(viewport={"width": 1024, "height": 768})
        req = []; c.on("request", lambda r: req.append(r.url))
        p = await c.new_page(); await p.goto(B); await p.wait_for_timeout(1500)
        v = await p.evaluate("""async()=>{const t0=Date.now();while(Date.now()-t0<60000){const k=await caches.keys();if(k.includes('eps-core-v%s')){const n=(await (await caches.open('eps-core-v%s')).keys()).length;if(n>250)return n}await new Promise(r=>setTimeout(r,500))}return 0}""" % (V0, V0))
        ok("première installation : tout est gardé sur la tablette", v > 250, v)
        n0 = len([u for u in req if "_m=" in u])
        # publication simulée
        sw = (T / "sw.js").read_text(encoding="utf-8").replace("eps-core-v%s" % V0, "eps-core-v%s" % (V0 + 1)); (T / "sw.js").write_text(sw, encoding="utf-8")
        f = T / "eps-autonomie-numerique/eps-zones.js"; f.write_text(f.read_text(encoding="utf-8") + "\n/* publication test */\n", encoding="utf-8"); emp()
        req.clear(); await p.evaluate("navigator.serviceWorker.getRegistration('/').then(r=>r&&r.update())")
        v2 = await p.evaluate("""async()=>{const t0=Date.now();while(Date.now()-t0<60000){const k=await caches.keys();if(k.includes('eps-core-v%s')&&!k.includes('eps-core-v%s'))return (await (await caches.open('eps-core-v%s')).keys()).length;await new Promise(r=>setTimeout(r,500))}return 0}""" % (V0 + 1, V0, V0 + 1))
        dl = sorted(set(re.sub(r"\?.*", "", u.replace(O, "")) for u in req if "_m=" in u))
        ok("nouvelle version installée, tous les fichiers présents", v2 == v, [v, v2])
        ok("seuls les fichiers changés sont téléchargés (avant : %d)" % n0, [x for x in dl if not x.endswith("empreintes.json")] == ["/eps-autonomie-numerique/eps-zones.js"], dl)
        neuf = await p.evaluate("caches.open('eps-core-v%s').then(c=>c.match('/eps-autonomie-numerique/eps-zones.js',{ignoreSearch:true})).then(r=>r.text())" % (V0 + 1))
        ok("la copie neuve est la nouvelle version du fichier", "publication test" in neuf)
        # empreintes oubliées (pas refaites) : tout retéléchargé, rien de périmé
        sw = sw.replace("eps-core-v%s" % (V0 + 1), "eps-core-v%s" % (V0 + 2)); (T / "sw.js").write_text(sw, encoding="utf-8")
        req.clear(); await p.evaluate("navigator.serviceWorker.getRegistration('/').then(r=>r&&r.update())")
        await p.evaluate("""async()=>{const t0=Date.now();while(Date.now()-t0<60000){const k=await caches.keys();if(k.includes('eps-core-v%s')&&!k.includes('eps-core-v%s'))return 1;await new Promise(r=>setTimeout(r,500))}return 0}""" % (V0 + 2, V0 + 1))
        n2 = len(set(re.sub(r"\?.*", "", u) for u in req if "_m=" in u))
        ok("empreintes d'une autre publication : tout est retéléchargé (sécurité)", n2 > 250, n2)
        await b.close()
V0 = int(re.search(r"eps-core-v(\d+)", (SRC / "sw.js").read_text(encoding="utf-8")).group(1))
try: asyncio.run(main())
finally: srv.terminate(); shutil.rmtree(T.parent, ignore_errors=True)
bad = 0
for t, c, d in out: print(("✓ " if c else "✗ ") + t + ("" if c else "  → " + str(d)[:300])); bad += 0 if c else 1
print(bad, "échec(s)")
