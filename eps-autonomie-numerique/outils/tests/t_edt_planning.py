# 🗓 EDT : onglet « Planning » (un jour, les semaines sur une longue ligne, une ligne par cours, comme le fichier de l'enseignant) + icône de l'iPhone + ouverture sans code (07/12/2026)
# python3 t_edt_planning.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8898", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8898/eps-autonomie-numerique/"
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-6, 10)]
def cells(a): return ",".join(("%d.0" % (a if k < 8 else 1 - a)) for k in range(len(W)))
R = [[0, 10, 12, 0, "2GT6", "H", cells(1)], [0, 8, 10, 0, "TMELEC", "H", cells(0)], [3, 14, 16, 0, "1GT", "H", cells(0)], [1, 8, 10, 1, "AUTRE", "H", cells(0)]]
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
        await p.click(".tabs [data-tab=pl]"); await p.wait_for_timeout(500)
        await p.click("[data-pld='0']"); await p.wait_for_timeout(300)
        ok("Planning : un jour à la fois, toute l'équipe par défaut", await p.evaluate("document.querySelector('[data-pld].on').dataset.pld==='0'&&document.querySelector('[data-plm].on').dataset.plm==='eq'"))
        ok("Planning : les semaines sur une longue ligne (une colonne par semaine)", await p.locator(".pl thead tr+tr th").count() == len(W))
        rows = await p.evaluate("[].map.call(document.querySelectorAll('.pl tbody tr'),function(r){return r.querySelector('.pl-n').textContent+'@'+(r.querySelector('.pl-h')?r.querySelector('.pl-h').textContent+'x'+r.querySelector('.pl-h').rowSpan:'')}).join(' | ')")
        ok("Planning : une ligne par cours du lundi, heure fusionnée par créneau", rows == "MOI TMELEC@8h - 10hx1 | MOI 2GT6@10h - 12hx1", rows)
        sp = await p.evaluate("[].map.call(document.querySelectorAll('.pl tbody tr:first-child td.k,.pl tbody tr:first-child td.v'),function(c){return c.className.replace('k','K')+':'+c.colSpan+':'+c.textContent}).join(',')")
        ok("Planning : séquence en un seul bloc, coupée par les vacances", sp == "K:8:Volley-ball,v:1:,K:7:Escalade", sp)
        ok("Planning : bloc à la couleur de l'installation", await p.evaluate("getComputedStyle(document.querySelector('.pl td.k')).backgroundColor") == "rgb(31, 95, 139)")
        ok("Planning : semaine en cours repérée et amenée à l'écran", await p.evaluate("(function(){var w=document.getElementById('pl-w'),c=w.querySelector('thead th.cur'),o=w.querySelector('.pl-now');if(!c)return false;var a=w.getBoundingClientRect(),r=c.getBoundingClientRect();return r.left>=a.left&&r.right<=a.right&&o.offsetWidth>0&&Math.abs(o.offsetLeft-c.offsetLeft)<2})()"))
        ok("Planning : noms, heure et dates collés", await p.evaluate("['.pl tbody .pl-n','.pl tbody .pl-h','.pl thead tr+tr th'].every(function(q){return getComputedStyle(document.querySelector(q)).position==='sticky'})"))
        ok("Planning : la page ne déborde pas en largeur", await p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), await p.evaluate("document.documentElement.scrollWidth"))
        await p.click("[data-pld='1']"); await p.wait_for_timeout(300)
        ok("Planning : mardi = le cours du collègue", "COLLEGUE AUTRE" in await p.inner_text(".pl tbody"))
        await p.click("[data-plm=moi]"); await p.wait_for_timeout(300)
        ok("Planning : « Mes cours » retire ceux des collègues", await p.locator(".pl").count() == 0 and "Pas de cours" in await p.inner_text("#app"))
        await p.click("[data-plm=eq]"); await p.click("[data-pld='0']"); await p.wait_for_timeout(300)
        await p.locator(".pl tbody tr").first.locator("td.k").first.click(position={"x": 5, "y": 10}); await p.wait_for_timeout(300)
        ok("appui sur un bloc → détail du cours cette semaine-là", await p.locator(".ov .box").count() == 1 and "TMELEC" in await p.inner_text(".ov .box") and "Modifier ce cours" in await p.inner_text(".ov .box"), "")
        await p.click(".ov [data-x]")
        # 🔓 sans code sur cet appareil
        await p.evaluate("localStorage.setItem('relais-vitesse-code-v1',JSON.stringify('x'));localStorage.setItem('eps.teach.until','0')"); await p.wait_for_timeout(2600)
        ok("mode enseignant fini : écran verrouillé, choix « Ne plus le demander » proposé", await p.locator("#unl").is_visible() and await p.locator("[data-sc='1']").is_visible())
        await p.evaluate("localStorage.setItem('eps.edt.sanscode','1')"); await p.wait_for_timeout(2600)
        ok("appareil réglé « sans code » : l'emploi du temps s'ouvre sans le code", await p.locator(".tabs").count() == 1 and await p.evaluate("+localStorage.getItem('eps.teach.until')>Date.now()"))
        await p.click(".tabs [data-tab=cfg]"); await p.wait_for_timeout(300); await p.click("[data-cfg=code]"); await p.wait_for_timeout(300)
        ok("Configurer : le code peut être redemandé sur cet appareil", await p.evaluate("localStorage.getItem('eps.edt.sanscode')===null"))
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
