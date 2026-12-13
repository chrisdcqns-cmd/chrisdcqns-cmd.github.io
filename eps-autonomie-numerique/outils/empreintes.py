#!/usr/bin/env python3
# ⚡ Empreintes des fichiers publiés (13/12/2026, mise à jour par différence : voir EPSW.installe dans eps-sw.js).
# À lancer avant CHAQUE publication (après le changement de version des service workers) :
#   python3 eps-autonomie-numerique/outils/empreintes.py
# Écrit eps-autonomie-numerique/empreintes.json : {"sw": {chemin du service worker: n° de version}, "f": {chemin: empreinte}}.
# L'empreinte = 16 premiers caractères du SHA-256 du contenu (calcul identique sur la tablette).
# « --verifier » : ne réécrit rien, sort en erreur si le fichier n'est pas à jour (verifier.py, contrôle GitHub).
import hashlib, json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; B = R / "eps-autonomie-numerique"; OUT = B / "empreintes.json"
EXCL_DIR = {"outils", "apps-script", ".git", "node_modules"}
EXCL_EXT = {".md", ".py", ".gs", ".sh", ".map"}
def fichiers():
    L = [R / "index.html", R / "manifest.webmanifest"] + sorted(R.glob("icon-*.png"))
    for p in sorted(B.rglob("*")):
        if not p.is_file() or p == OUT: continue
        rel = p.relative_to(B).parts
        if rel[0] in EXCL_DIR or any(x.startswith(".") for x in rel) or p.suffix.lower() in EXCL_EXT or p.name == "CLAUDE.md": continue
        L.append(p)
    return [p for p in L if p.exists()]
def calcule():
    f = {"/" + p.relative_to(R).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()[:16] for p in fichiers()}
    sw = {}
    for p in [R / "sw.js"] + sorted(B.glob("*/sw.js")):
        m = re.search(r'"[a-z-]+-v(\d+)"', p.read_text(encoding="utf-8"))
        if m: sw["/" + p.relative_to(R).as_posix()] = int(m.group(1))
    return {"sw": sw, "f": f}
def monte_copies():
    """14/12/2026 : les applis qui gardent leur propre copie des fichiers communs (SHARED = ["../eps-home.js", …] dans leur sw.js :
    Acrosport, Escalade, OrienRun…) montent d'un numéro quand un de ces fichiers a changé depuis la dernière publication
    (empreintes.json). Un numéro déjà monté à la main n'est pas remonté. Jamais en mode --verifier."""
    if not OUT.exists(): return []
    old = json.loads(OUT.read_text(encoding="utf-8")); f_new = {"/" + p.relative_to(R).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()[:16] for p in fichiers()}
    fait = []
    for p in sorted(B.glob("*/sw.js")):
        t = p.read_text(encoding="utf-8"); m = re.search(r"const SHARED = \[(.*?)\];", t, re.S)
        if not m: continue
        cle = "/" + p.relative_to(R).as_posix(); mv = re.search(r'"([a-z-]+-v)(\d+)"', t)
        if not mv or old.get("sw", {}).get(cle) != int(mv.group(2)): continue  # déjà monté à la main (ou nouveau)
        base = "/" + p.parent.parent.relative_to(R).as_posix()
        fichiers_copies = ["/" + (Path(base.lstrip("/")) / x[3:]).as_posix() for x in re.findall(r'"(\.\./[^"]+)"', m.group(1))]
        if any(f_new.get(c) != old.get("f", {}).get(c) for c in fichiers_copies):
            n = int(mv.group(2)) + 1; p.write_text(t.replace(mv.group(0), '"%s%d"' % (mv.group(1), n), 1), encoding="utf-8"); fait.append((cle, n))
    return fait
if __name__ == "__main__":
    if "--verifier" not in sys.argv:
        for c, n in monte_copies(): print("version montée automatiquement :", c, "→", n)
    J = calcule(); txt = json.dumps(J, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    if "--verifier" in sys.argv:
        old = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if old != txt: print("empreintes.json n'est pas à jour : lancer outils/empreintes.py avant de publier"); sys.exit(1)
        print("empreintes.json à jour"); sys.exit(0)
    OUT.write_text(txt, encoding="utf-8"); print(len(J["f"]), "fichiers,", J["sw"])
