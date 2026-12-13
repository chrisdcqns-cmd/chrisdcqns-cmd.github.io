# Console : « Entrer avec mon code enseignant » (pavé perdu rouvert) et appareil neuf (iPhone) : lien de réglage collé → code habituel. python3 t_console_code.py
import asyncio, sys, subprocess, time, json, base64
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8897", "--bind", "127.0.0.1", "--directory", "/home/claude/chrisdcqns-cmd.github.io"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8897/eps-autonomie-numerique/"
async def main():
    out=[]
    def ok(t,c,d=""): out.append(bool(c)); print(("✅ " if c else "❌ ")+t+("" if c else " → "+str(d)))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        # tablette d'origine : code 1234, partage réglé → lien
        c0 = await b.new_context(service_workers="block"); p0 = await c0.new_page(); p0.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p0.goto(B); await p0.wait_for_timeout(2500)
        h = await p0.evaluate("""(async()=>{localStorage.setItem('eps.share.v1',JSON.stringify({url:'https://script.google.com/macros/s/TEST/exec',key:'cleTest'}));var pr=EPSD.boite?0:0;return 1})()""")
        # code 1234 : on passe par askCode (création)
        pr = asyncio.ensure_future(p0.evaluate("EPSD.askCode ? EPSD.askCode() : null"))
        await p0.wait_for_timeout(500)
        for k in "1234": await p0.click(".epp [data-k='%s']" % k); await p0.wait_for_timeout(80)
        await p0.wait_for_timeout(400)
        for k in "1234": await p0.click(".epp [data-k='%s']" % k); await p0.wait_for_timeout(80)
        await pr; hcode = await p0.evaluate("localStorage.getItem('relais-vitesse-code-v1')")
        ok("tablette d'origine : code créé", hcode and hcode != "null", hcode)
        a = json.dumps(["cleTest", "https://script.google.com/macros/s/TEST/exec", json.loads(hcode), int(time.time() * 1000)])  # 11/12/2026 : le lien porte sa date (valable 10 min)
        lien = "https://chrisdcqns-cmd.github.io/eps-autonomie-numerique/#partage=" + base64.urlsafe_b64encode(a.encode()).decode().rstrip("=")
        # iPhone neuf
        c = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        p = await c.new_page(); p.on("pageerror", lambda x: print("ERR", str(x)[:200]))
        await p.goto(B + "console/"); await p.wait_for_timeout(3000)
        ok("appareil neuf : pas de pavé d'office, encadré « Nouvel appareil ? »", await p.locator(".epp").count() == 0 and await p.locator("#lockNew").is_visible())
        await p.screenshot(path="/tmp/t/lock-neuf.png")
        await p.fill("#lockLien", lien); await p.click("#lockLienOk"); await p.wait_for_timeout(700)
        ok("lien collé : pavé « Code enseignant » (pas « Crée ton code »)", await p.locator(".epp").count() == 1 and "Crée" not in await p.inner_text(".epp"), await p.inner_text(".epp") if await p.locator(".epp").count() else "")
        for k in "1234": await p.click(".epp [data-k='%s']" % k); await p.wait_for_timeout(80)
        await p.wait_for_timeout(1200)
        st = await p.evaluate("[getComputedStyle(document.getElementById('lock')).display, JSON.parse(localStorage.getItem('eps.share.v1')||'{}').key]")
        ok("code habituel accepté : console ouverte, partage réglé " + str(st), st[0] == "none" and st[1] == "cleTest", st)
        # bouton après « Annuler » + pavé perdu
        c2 = await b.new_context(service_workers="block", viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        await c2.add_init_script("localStorage.setItem('relais-vitesse-code-v1', %s)" % json.dumps(hcode))
        q = await c2.new_page(); await q.goto(B + "console/"); await q.wait_for_timeout(3000)
        ok("code connu : pavé ouvert d'office", await q.locator(".epp").count() == 1)
        await q.evaluate("document.querySelector('.epp').remove()"); await q.click("#unlock"); await q.wait_for_timeout(600)
        ok("pavé perdu : le bouton le rouvre", await q.locator(".epp").count() == 1)
        await b.close()
    srv.terminate(); print(sum(out), "/", len(out))
asyncio.run(main())
