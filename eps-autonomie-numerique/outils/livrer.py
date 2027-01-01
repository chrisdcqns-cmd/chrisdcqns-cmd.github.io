#!/usr/bin/env python3
# 🚀 Mise en ligne en une commande, même quand plusieurs conversations travaillent en même temps (01/01/2027) :
#   python3 eps-autonomie-numerique/outils/livrer.py "Ce qui change, en une phrase" [fichier_attribution]
# Avant : tests faits, fichiers NON validés ou déjà en commits sur ta branche ; ne change PAS toi-même les numéros de version ni empreintes.json.
# Fait : commit du travail → reprise de ce que les autres ont envoyé (rebase sur origin/main) → +1 à chaque service worker → empreintes → verifier.py (0 problème)
#        → commit « Versions » → envoi. Si quelqu'un a envoyé entre-temps, tout recommence (5 essais). Un vrai conflit s'arrête et laisse la main.
import re, subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parents[2]; B = R / "eps-autonomie-numerique"; MSG = sys.argv[1]; ATT = ("\n\n" + Path(sys.argv[2]).read_text(encoding="utf-8").strip()) if len(sys.argv) > 2 else ""
def g(*a, ok=True):
    r = subprocess.run(["git", *a], cwd=R, capture_output=True, text=True)
    if ok and r.returncode: sys.exit("git " + " ".join(a[:3]) + " : " + (r.stderr or r.stdout)[-900:])
    return r
g("checkout", "-q", "--", "eps-autonomie-numerique/outils/tests/__pycache__", ok=False)
g("checkout", "-q", "--", "eps-autonomie-numerique/empreintes.json", ok=False); g("add", "-A")
if g("diff", "--cached", "--quiet", ok=False).returncode: g("commit", "-q", "-m", MSG + ATT)
def plus1():
    for p in [R / "sw.js"] + sorted(B.glob("*/sw.js")):
        t = p.read_text(encoding="utf-8"); m = re.search(r'"([a-z-]+-v)(\d+)"', t)
        if m: p.write_text(t.replace(m[1] + m[2], m[1] + str(int(m[2]) + 1)), encoding="utf-8")
for essai in range(5):
    g("fetch", "-q", "origin", "main"); r = g("rebase", "origin/main", ok=False)
    if r.returncode: sys.exit("Conflit avec le travail d'une autre conversation : garde LES DEUX changements, « git add », « git rebase --continue », puis relance.\n" + g("status", "--short").stdout[:600])
    plus1(); e = subprocess.run([sys.executable, str(B / "outils/empreintes.py")], cwd=R, capture_output=True, text=True); v = subprocess.run([sys.executable, str(B / "outils/verifier.py")], cwd=R, capture_output=True, text=True)
    if e.returncode or v.returncode: g("checkout", "-q", "--", "."); sys.exit("Arrêt avant l'envoi :\n" + (e.stderr + v.stdout + v.stderr)[-1500:])
    g("add", "-A"); g("commit", "-q", "-m", "Versions" + ATT)
    if not g("push", "-q", "origin", "HEAD:main", ok=False).returncode: print("En ligne :", g("log", "--oneline", "-2").stdout.strip(), "|", v.stdout.strip().splitlines()[-1]); break
    g("reset", "-q", "--hard", "HEAD~1")
else: sys.exit("Envoi refusé 5 fois : relance dans une minute.")
