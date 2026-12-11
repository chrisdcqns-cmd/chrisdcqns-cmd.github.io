# 🧪 Propositions d'emploi du temps toujours accessibles + barre de la console stable au défilement (EDT, Appel AS) (04/12/2026, remarques de l'enseignant)
# python3 t_edt_console.py <racine du dépôt>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8897", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8897/eps-autonomie-numerique/"
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-10, 12)]
def cells(code): return ",".join(code for _ in W)
R = [[d, h, h + 2, d % 2, "CL%d%d" % (d, h), "", cells("0")] for d in range(5) for h in (8, 10, 14, 16)]
EDT = {"data": {"T": [["MOI", "#1F5F8B"], ["COLLEGUE", "#C2185B"]], "w": W, "acts": ["Volley-ball"], "R": R, "vac": [], "fer": [], "pa": 0, "inf": [], "AS": [], "annee": "2026-2027", "gen": 1764800000000}}
T = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.ask','0');localStorage.setItem('eps.edt.v1',%s);localStorage.setItem('eps.edt.moi','MOI')}catch(e){}" % json.dumps(json.dumps(EDT))
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(T)
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto(B + "edt/"); await p.wait_for_timeout(3000)
        ok("EDT : onglet 🧪 Propositions visible", await p.locator(".tabs [data-tab=prop]").is_visible())
        await p.click(".tabs [data-tab=prop]"); await p.wait_for_timeout(600)
        ok("EDT : Propositions s'ouvre (＋ Nouvelle proposition)", await p.locator("[data-bp=new]").is_visible())
        # ⚖ comparer deux propositions (05/12/2026)
        await p.click("[data-bp=new]"); await p.wait_for_timeout(300); await p.click(".ov #n-ok"); await p.wait_for_timeout(400)
        await p.click("[data-bp=dup]"); await p.wait_for_timeout(400)
        await p.evaluate("(function(){var A=JSON.parse(localStorage.getItem('eps.edt.props.v1'));var B2=A.list[A.list.length-1];var x=B2.C.filter(function(y){return y.d!=null})[0];x.d=(x.d+1)%5;localStorage.setItem('eps.edt.props.v1',JSON.stringify(A))})()")
        await p.reload(); await p.wait_for_timeout(2500); await p.click(".tabs [data-tab=prop]"); await p.wait_for_timeout(500)
        ok("EDT : ⚖ Comparer proposé", await p.locator("[data-bp=cmp]").is_visible())
        await p.click("[data-bp=cmp]"); await p.wait_for_timeout(400)
        t = await p.locator(".ov .box").inner_text()
        ok("EDT : comparaison côte à côte (conflits, heures, cours déplacés)", "Conflits" in t and "heures" in t and "Cours placés différemment · 1" in t, t[:300])
        await p.click(".ov [data-a='1']"); await p.wait_for_timeout(400)
        ok("EDT : « Appliquer celle-ci » ouvre l'application habituelle", "Appliquer" in await p.locator(".ov .box h3").inner_text())
        await p.keyboard.press("Escape"); await p.evaluate("document.querySelectorAll('.ov').forEach(function(o){o.remove()})")
        # 🖨 PDF par enseignant : une page par enseignant (rendu impression)
        await p.evaluate("window.print=function(){window.__pr=1}")
        await p.click("[data-bp=pdf]"); await p.wait_for_timeout(400)
        await p.emulate_media(media="print")
        n = await p.evaluate("[...document.querySelectorAll('#b-print .bp-page')].filter(function(e){return e.offsetParent!==null||getComputedStyle(e).display!=='none'}).length")
        hid = await p.evaluate("getComputedStyle(document.querySelector('.tabs')).display")
        ok("EDT : PDF d'une proposition, une page par enseignant, le reste caché", await p.evaluate("window.__pr===1") and n == 2 and hid == "none", (n, hid))
        await p.emulate_media(media="screen"); await p.evaluate("dispatchEvent(new Event('afterprint'))")
        for a in ("edt", "appel-as", "escalade"):
            await p.goto(B + "console/#app:" + a); await p.wait_for_timeout(4500)
            f = [x for x in p.frames if x != p.main_frame and ("/" + a + "/") in x.url][0]  # 11/12/2026 : la console garde les applis déjà ouvertes (cadres cachés)
            await f.evaluate("var d=document.createElement('div');d.style.height='3000px';document.body.appendChild(d)")
            st = []
            for y in (0, 400, 1500, 200, 0):
                await f.evaluate("scrollTo(0,%d)" % y); await p.wait_for_timeout(1200)
                st.append(await p.evaluate("document.getElementById('app').classList.contains('merged')"))
            ok("console · %s : la barre noire de la console ne revient pas au défilement" % a, all(st), st)
            ok("console · %s : boutons de la console hors du bloc 🔄 ⌂ 🔓" % a, await f.evaluate("(function(){var x=document.getElementById('epsc-x');return !!x&&!x.closest('#eps-navend')})()"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
