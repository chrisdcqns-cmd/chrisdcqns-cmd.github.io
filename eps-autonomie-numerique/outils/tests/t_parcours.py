# 🏃 Échauffements animés et gestes des fiches techniques (26/12/2026, eps-parcours.js) + « Composer la leçon » et « Reprendre une fiche »
# réellement visibles + « ⋯ Outils » de l'évaluation. python3 t_parcours.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; PORT = "8896"
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", PORT, "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:" + PORT + "/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');localStorage.setItem('eps.console.ask','0')}catch(e){}"
SUM = "(()=>{const c=[...document.querySelectorAll('canvas')].filter(x=>x.offsetParent)[0];if(!c)return '';const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let s=0;for(let i=0;i<d.length;i+=37)s=(s*31+d[i])>>>0;return ''+s})()"
async def main():
    out = []
    def ok(t, c, d=""): out.append(bool(c)); print("✅" if c else "❌", t, "" if c else d)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        await c.route("**/script.google.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body="/**/"))
        p = await c.new_page(); errs = []; p.on("pageerror", lambda x: errs.append(str(x)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
        for app, nb in (("volley", 5), ("badminton", 11)):
            await p.goto(B + app + "/"); await p.wait_for_timeout(3500)
            await p.evaluate("[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/Échauffement/.test(x.innerText))[0].click()"); await p.wait_for_timeout(1500)
            a = await p.evaluate(SUM); await p.wait_for_timeout(900); z = await p.evaluate(SUM)
            ok(app + " : échauffement animé (l'image bouge)", a and a != z, [a, z])
            await p.evaluate("[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/Techniques/.test(x.innerText))[0].click()"); await p.wait_for_timeout(1500)
            n = await p.evaluate("[document.querySelectorAll('[data-ga]').length,document.querySelectorAll('.epsge-l').length]")
            ok(app + " : %d gestes, conseils à toucher" % nb, n[0] == nb and n[1] >= nb * 2, n)
            r = await p.evaluate("(()=>{const l=document.querySelectorAll('.epsge-l')[1];l.click();return l.className})()"); ok(app + " : le conseil touché s'allume", r.strip() != "epsge-l", r)
        await p.goto(B + "volley/"); await p.wait_for_timeout(3000); await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(1300)
        for t in ("Composer la leçon", "Reprendre une fiche"):
            await p.evaluate("t=>[...document.querySelectorAll('.pp-une button')].filter(x=>x.textContent.trim()===t)[0].click()", t); await p.wait_for_timeout(800)
            if t[0] == "R": await p.evaluate("document.querySelector('[data-fp]').click()"); await p.wait_for_timeout(700)
            ok(t + " : l'éditeur est visible", await p.evaluate("!!document.querySelector('#lc-jed')&&document.querySelector('#lc-jed').getBoundingClientRect().height>100"))
            await p.evaluate("EPST.cur.go('eval')"); await p.wait_for_timeout(500); await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(1000)
            if await p.evaluate("!!document.querySelector('#lc-jed')"): await p.goto(B + "volley/"); await p.wait_for_timeout(3000); await p.evaluate("EPST.cur.go('seq')"); await p.wait_for_timeout(1000)
        await p.goto(B + "acrosport/?console=1&ouvrir=eval&ev=fin&cls=D%C3%89MO%20(fictive)"); await p.wait_for_timeout(4500)
        ok("lien direct vers l'évaluation : rien par-dessus", await p.evaluate("!!document.querySelector('.epse-fiche,.epse-host').offsetParent&&!!document.querySelector('.epse-oxb').offsetParent"))
        await p.click(".epse-oxb"); await p.wait_for_timeout(400)
        ok("⋯ Outils : la barre s'ouvre (Nouvelle évaluation visible)", await p.evaluate("!!document.querySelector('[data-sesnew]').offsetParent"))
        ok("aucune erreur de page", not errs, errs[:3]); await b.close()
    print("%d contrôles, %d échec(s)" % (len(out), out.count(False))); return out.count(False)
try: r = asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if r else 0)
