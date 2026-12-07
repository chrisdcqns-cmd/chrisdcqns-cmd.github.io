# 🗓 EDT : vue « Année » (créneaux sur une longue ligne, une ligne par semaine) + icône de l'écran d'accueil de l'iPhone (07/12/2026, demandes de l'enseignant)
# python3 t_edt_annee.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8898", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8898/eps-autonomie-numerique/"
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-6, 10)]
def cells(a): return ",".join(("%d.0" % (a if k < 8 else 1 - a)) for k in range(len(W)))
R = [[0, 8, 10, 0, "TMELEC", "H", cells(0)], [0, 10, 12, 0, "2GT6", "H", cells(1)], [3, 14, 16, 0, "1GT", "H", cells(0)], [1, 8, 10, 1, "AUTRE", "H", cells(0)]]
EDT = {"data": {"T": [["MOI", "#1F5F8B"], ["COLLEGUE", "#C2185B"]], "w": W, "acts": ["Volley-ball", "Escalade"], "R": R, "vac": [8], "fer": [], "pa": 0, "inf": [["Gymnase", "", "GYM", "#1F5F8B"]], "AS": {}, "annee": "2026-2027", "gen": 1764800000000}}
T = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',%s);localStorage.setItem('eps.edt.moi','MOI')}catch(e){}" % json.dumps(json.dumps(EDT))
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True); await c.add_init_script(T)
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto(B + "edt/"); await p.wait_for_timeout(3000)
        ok("manifeste et icône propres à l'EDT", await p.evaluate("/edt\\/manifest\\.webmanifest$/.test(document.querySelector('link[rel=manifest]').href)&&/edt-180\\.png$/.test(document.querySelector('link[rel=apple-touch-icon]').href)&&document.querySelector('meta[name=apple-mobile-web-app-title]').content==='Mon EDT'"))
        m = await (await p.request.get(B + "edt/manifest.webmanifest")).json()
        ok("manifeste : s'ouvre sur l'emploi du temps", m["start_url"].endswith("/edt/") and m["scope"].endswith("/eps-autonomie-numerique/"), m)
        for n in ("180", "192", "512"): ok("icône edt-%s.png" % n, (await p.request.get(B + "edt/edt-%s.png" % n)).status == 200)
        ok("téléphone : bandeau sur une ligne", await p.evaluate("document.querySelector('.top').offsetHeight<60"), await p.evaluate("document.querySelector('.top').offsetHeight"))
        await p.click(".tabs [data-tab=an]"); await p.wait_for_timeout(500)
        hd = await p.evaluate("[].map.call(document.querySelectorAll('.an thead tr+tr th'),function(x){return x.innerText.replace(/\\s+/g,' ')}).join(' | ')")
        ok("Année : mes créneaux sur une ligne (jour, horaire, classe), pas ceux du collègue", "TMELEC 8h–10h" in hd and "2GT6 10h–12h" in hd and "1GT 14h–16h" in hd and "AUTRE" not in hd, hd)
        ok("Année : jours au-dessus", await p.evaluate("[].map.call(document.querySelectorAll('.an thead tr:first-child th'),function(x){return x.textContent+':'+x.colSpan}).join(',')") == "Semaine:1,Lundi:2,Jeudi:1")
        ok("Année : une ligne par semaine", await p.locator(".an tbody tr").count() == len(W))
        ok("Année : semaine en cours repérée et amenée à l'écran", await p.evaluate("(function(){var w=document.getElementById('an-w'),c=w.querySelector('tr.cur');if(!c)return false;var a=w.getBoundingClientRect(),r=c.getBoundingClientRect();return /cette sem/.test(c.textContent)&&r.top>=a.top&&r.bottom<=a.bottom})()"))
        ok("Année : vacances sur toute la ligne", await p.evaluate("(function(){var v=document.querySelector('.an tr.vac td[colspan]');return !!v&&v.colSpan===3})()"))
        ok("Année : activité, installation et n° de leçon dans la case", "Volley-ball" in await p.inner_text(".an tr.cur") and "GYM · 7/8" in await p.inner_text(".an tr.cur"), await p.inner_text(".an tr.cur"))
        ok("Année : début de séquence marqué", await p.locator(".an td.an-s1").count() >= 3)
        ok("Année : en-tête et colonne des semaines collés", await p.evaluate("getComputedStyle(document.querySelector('.an thead th')).position==='sticky'&&getComputedStyle(document.querySelector('.an tbody .an-c0')).position==='sticky'"))
        ok("Année : la page ne déborde pas en largeur", await p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), await p.evaluate("document.documentElement.scrollWidth"))
        await p.locator(".an tbody tr").nth(len(W) - 1).locator(".an-c0").click(); await p.wait_for_timeout(400)
        ok("appui sur une semaine → Ma semaine de cette semaine", await p.evaluate("document.querySelector('.tabs .on').dataset.tab==='sem'") and ("du %d " % (mon + datetime.timedelta(weeks=9)).day) in await p.inner_text(".wk .l"), await p.inner_text(".wk .l"))
        # appareil neuf : pas de code → on peut coller le lien de réglage
        c2 = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}); q = await c2.new_page(); q.on("pageerror", lambda e: errs.append(str(e)))
        await q.goto(B + "edt/"); await q.wait_for_timeout(2500)
        ok("appareil neuf : encadré « Nouvel appareil ? »", await q.locator("#lk-l").is_visible())
        await q.fill("#lk-l", "bonjour"); await q.click("#lk-ok"); await q.wait_for_timeout(200)
        ok("appareil neuf : un texte qui n'est pas un lien de réglage est refusé", "#partage=" in await q.inner_text("#lk-m"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); print("%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
