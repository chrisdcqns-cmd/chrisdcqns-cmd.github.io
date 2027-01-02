# 🎬 Gestes en 3D où le même élève joue deux rôles (volley contre, relais, acrosport…) : aucun personnage incomplet, aucune matière refusée par la carte graphique (02/01/2027)
#   python3 outils/tests/t_gestes_paires.py <racine du site> [sport,sport]
import sys, json, glob, os, subprocess, time
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; D = ROOT + "/eps-autonomie-numerique/gestes3d/gestes/"; SP = sys.argv[2].split(",") if len(sys.argv) > 2 else sorted(os.path.basename(f)[:-5] for f in glob.glob(D + "*.json"))
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8878", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); bad = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for sp in SP:
            J = json.load(open(D + sp + ".json", encoding="utf8")); g = b.new_page(viewport=dict(width=200, height=200)); E = []; cur = [""]
            g.on("console", lambda m: E.append((cur[0], m.text[:90])) if "simple" in m.text or "ERROR" in m.text else None); g.on("pageerror", lambda e: E.append((cur[0], str(e)[:90])))
            g.goto("http://localhost:8878/eps-autonomie-numerique/gestes3d/index.html?s=" + sp); g.wait_for_function("window.moteur&&moteur.A().length", timeout=120000); n = 0
            for st in ("a", "r"):
                S = [s["id"] for s in J.get(st, {}).get("scenes", []) if len({a["perso"] for a in s["acteurs"]}) < len(s["acteurs"])]; S = S[:4] if sp == "acrosport" else S
                if not S: continue
                g.evaluate("v=>moteur.style(v)", st == "r")
                for i in S: cur[0] = st + " " + i; g.evaluate("i=>moteur.choisir(i)", i); g.wait_for_timeout(150); g.wait_for_function("moteur.A().length&&document.getElementById('etat').hidden", timeout=120000); g.evaluate("o=>moteur.image(o)", dict(t=.6, vue=[0, 10, 4], c=[0, 1, 0], i=-1, note=0)); n += 1
            print("✅" if not E else "❌", sp, n, "scènes", E[:3], flush=True); bad += bool(E); g.close()
        b.close()
finally: srv.terminate()
sys.exit(1 if bad else 0)
