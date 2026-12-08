# 🎬 Ouverture sans « ancienne interface puis nouvelle » (08/12/2026, eps-sw.js) : copie servie si la version publiée est celle de la tablette (Wi-Fi lent compris),
# page lue directement dans la nouvelle version après une publication (jamais l'ancienne, pas de rechargement), copie sans réseau, écran montré une fois fini.
# python3 t_ouverture_version.py <racine du dépôt>   (travaille sur une copie)
import asyncio, sys, time, re, threading, shutil, tempfile, os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.async_api import async_playwright
SRC = sys.argv[1]; T = tempfile.mkdtemp(); ROOT = T + "/s"
shutil.copytree(SRC, ROOT, ignore=shutil.ignore_patterns(".git", "*.mp4", "*.apk", "guide-images")); LENT = [0.0]; VU = []
class H(SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
    def do_GET(s):
        VU.append(s.path.split("?")[0]); 
        if LENT[0] and not s.path.startswith("/sw.js") and not re.search(r"/sw\.js", s.path): time.sleep(LENT[0])
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass
srv = ThreadingHTTPServer(("127.0.0.1", 8894), H); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
B = "http://localhost:8894/eps-autonomie-numerique/"; A = ROOT + "/eps-autonomie-numerique/"; out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
def publier(n):  # nouvelle version : repère visible dans la page et dans un fichier commun, versions des service workers + 1
    for f in ["crosstraining/index.html", "escalade/index.html"]: p = A + f; s = re.sub(r'<meta name="vt"[^>]*>', "", open(p, encoding="utf-8").read()); open(p, "w", encoding="utf-8").write(s.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="vt" content="%d">' % n, 1))
    p = A + "eps-shell.js"; s = re.sub(r"\nwindow\.VT=\d+;", "", open(p, encoding="utf-8").read()); open(p, "w", encoding="utf-8").write(s + "\nwindow.VT=%d;" % n)
    for f in [ROOT + "/sw.js", A + "escalade/sw.js"]: s = open(f, encoding="utf-8").read(); open(f, "w", encoding="utf-8").write(re.sub(r"((?:eps|escalade)-core-v)(\d+)", lambda m: m.group(1) + str(int(m.group(2)) + 1), s, count=1))
V = "(()=>[+(document.querySelector('meta[name=vt]')||{}).content,window.VT])()"
SPY = "try{localStorage.setItem('eps.teach.until',String(Date.now()+4e7))}catch(e){};if(window.top===window)sessionStorage.n=+(sessionStorage.n||0)+1;window.__t0=performance.now();(function f(){var d=document.documentElement;if(document.body&&d&&!d.classList.contains('eps-boot')&&!window.__vu){window.__vu={t:Math.round(performance.now()),lc:!!window.EPSLC,hub:!!window.EPSHUBOK}}requestAnimationFrame(f)})()"
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(viewport={"width": 686, "height": 1119}); await c.add_init_script(SPY); p = await c.new_page(); errs = []; p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        publier(1); await p.goto(B); await p.wait_for_function("navigator.serviceWorker.controller", timeout=40000); await p.wait_for_timeout(16000)
        async def ouvre(app, ms=4500): VU.clear(); await p.evaluate("sessionStorage.n=0"); await p.goto(B + app); await p.wait_for_function("window.__vu", timeout=20000); await p.wait_for_timeout(ms); return await p.evaluate("({v:%s,vu:window.__vu,n:+sessionStorage.n})" % V)
        for app in ["crosstraining/", "escalade/"]:
            await ouvre(app); r = await ouvre(app); js = [x for x in VU if x.endswith((".js", "/")) and not x.endswith("sw.js")]
            ok(app + " même version : copie de la tablette, rien de redemandé", r["v"] == [1, 1] and not js, [r, js[:6]])
            LENT[0] = 3; r = await ouvre(app); LENT[0] = 0; ok(app + " Wi-Fi lent : ouverture rapide, écran complet", r["vu"]["t"] < 3500 and r["vu"]["lc"], r)
        publier(2); r = await ouvre("crosstraining/", 9000); ok("après une publication : nouvelle version tout de suite, sans rechargement", r["v"] == [2, 2] and r["n"] == 1, r)
        r = await ouvre("escalade/", 9000); ok("escalade : nouvelle version tout de suite", r["v"] == [2, 2] and r["n"] == 1, r)
        r = await ouvre("crosstraining/"); ok("ensuite : copie de la nouvelle version", r["v"] == [2, 2] and r["n"] == 1, r)
        publier(3); LENT[0] = 2.5; r = await ouvre("crosstraining/", 1000); LENT[0] = 0; ok("publication et Wi-Fi lent : l'écran attend les modules, jamais l'ancien", r["v"] == [3, 3] and r["vu"]["lc"], r); await p.wait_for_timeout(5000)
        r = await ouvre("", 1500); ok("accueil : montré une fois fini", r["vu"]["hub"] and await p.locator("#eps-hsrch").is_visible(), r)
        await ouvre("escalade/", 6000); await c.set_offline(True)
        for app in ["crosstraining/", "escalade/"]: r = await ouvre(app, 1000); ok(app + " sans réseau : copie", r["v"] == [3, 3] and r["vu"]["lc"], r)
        ok("aucune erreur de page", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.shutdown(); shutil.rmtree(T, ignore_errors=True)
print("%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
