# ⚡ Lance plusieurs tests en même temps (04/12/2026, demande de l'enseignant : tests plus rapides).
# python3 tout.py <racine du dépôt> [tests…] [-j N]
#   sans liste : tous les t_*.py (sauf ceux qui demandent d'autres arguments) ; « -j 4 » = 4 tests à la fois (par défaut).
# Deux tests qui utilisent le même port (serveur de pages, faux script mockgs.py sur 8899) ne tournent jamais ensemble.
# Résumé : ✅ / ❌ par test, durée, puis les lignes en échec. Code de sortie 1 si un test échoue.
import sys, os, re, glob, time, subprocess, signal, socket

ICI = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
J = 4
if "-j" in args:
    i = args.index("-j"); J = int(args[i + 1]); del args[i:i + 2]
ROOT = os.path.abspath(args[0]) if args else os.path.abspath(os.path.join(ICI, "../../.."))
SAUF = {"t_fenetres.py"}  # arguments propres (appli, port, taille) : à lancer à part
noms = [a if a.endswith(".py") else a + ".py" for a in args[1:]] or sorted(os.path.basename(f) for f in glob.glob(os.path.join(ICI, "t_*.py")) if os.path.basename(f) not in SAUF)


def ports(nom):
    s = open(os.path.join(ICI, nom), encoding="utf-8").read()
    P = set(int(x) for x in re.findall(r"\b(8[89]\d\d)\b", s))
    if "mockgs" in s: P.add(8899)
    return P


def libres(P):  # ports réellement libres (un serveur d'un test précédent met parfois un instant à s'arrêter)
    for q in P:
        k = socket.socket()
        try: k.bind(("127.0.0.1", q))
        except OSError: return False
        finally: k.close()
    return True


ECHEC = re.compile(r"^\s*(❌|✗|ÉCHEC|PB\b)|RÉSULTAT ÉCHEC|\b[1-9]\d* problème\(s\)|\b[1-9]\d* ✗")
attente = [(n, ports(n)) for n in noms]
encours, fini, pris = [], [], set()
t0 = time.time()
while attente or encours:
    for x in list(attente):
        if len(encours) >= J: break
        n, P = x
        if P & pris or not libres(P): continue
        attente.remove(x); pris |= P
        f = open(os.path.join("/tmp", "eps_" + n + ".log"), "w")
        encours.append((n, P, subprocess.Popen([sys.executable, n, ROOT], cwd=ICI, stdout=f, stderr=subprocess.STDOUT, start_new_session=True), time.time(), f))
    for x in list(encours):
        n, P, pr, t, f = x
        if pr.poll() is None:
            if time.time() - t > 1500:
                try: os.killpg(pr.pid, signal.SIGKILL)
                except Exception: pr.kill()
            continue
        try: os.killpg(pr.pid, signal.SIGKILL)  # serveurs laissés par le test (pages, faux script) : arrêtés avec lui
        except Exception: pass
        f.close(); encours.remove(x); pris -= P
        out = open(f.name, encoding="utf-8", errors="replace").read()
        bad = [l for l in out.splitlines() if ECHEC.search(l) and not re.search(r"\b0 problème", l)]
        ok = pr.returncode == 0 and not bad
        fini.append((n, ok, time.time() - t, bad))
        print(("✅" if ok else "❌"), n, "%.0f s" % (time.time() - t), flush=True)
    time.sleep(0.5)
print("\n%d tests en %.0f s · %d en échec" % (len(fini), time.time() - t0, sum(1 for x in fini if not x[1])))
for n, ok, d, bad in fini:
    if not ok:
        print("\n❌", n, "(journal : /tmp/eps_" + n + ".log)"); print("\n".join("   " + l[:220] for l in bad[:8]))
sys.exit(0 if all(x[1] for x in fini) else 1)
