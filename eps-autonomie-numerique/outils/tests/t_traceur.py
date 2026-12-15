# ✏️ Traceur de schéma (15/12/2026) : outil seul (image ouverte, flèche courbée, distance, zone, image enregistrée) et intégré à l'éditeur de
# situation (« ✏️ Tracer » : fond = schéma, tracé repris, résultat = nouveau schéma, tracés gardés pour la suite). python3 t_traceur.py <racine>
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8852", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8852/eps-autonomie-numerique/"
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'1GT',el:['Lina MARTIN','Noah PETIT'],u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
IMG = os.path.join(ROOT, "eps-autonomie-numerique/icones/arbitre.webp")
async def main():
    R = []; E = []
    def ok(n, c, d=""): R.append((n, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 900}, accept_downloads=True); await ct.add_init_script(SEED)
        # 1) outil seul
        p = await ct.new_page(); p.on("pageerror", lambda e: E.append("seul " + str(e)[:200]))
        await p.goto(B + "traceur/"); await p.set_input_files("#file", IMG); await p.wait_for_timeout(400)
        bx = await p.locator("#svg").bounding_box()
        async def drag(pg, box, a, c):
            await pg.mouse.move(box["x"] + a[0] * box["width"], box["y"] + a[1] * box["height"]); await pg.mouse.down()
            await pg.mouse.move(box["x"] + c[0] * box["width"], box["y"] + c[1] * box["height"], steps=8); await pg.mouse.up()
        await p.click("[data-t=ball]"); await drag(p, bx, (.2, .7), (.8, .6))
        m1 = await p.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('eps.traceur.v1')).items[0].c)")
        h = await p.evaluate("(()=>{const r=document.querySelector('[data-h=m]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
        await p.mouse.move(*h); await p.mouse.down(); await p.mouse.move(h[0], h[1] - 60, steps=5); await p.mouse.up()
        m2 = await p.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('eps.traceur.v1')).items[0].c)")
        ok("flèche de ballon A → B, courbe réglée à la poignée ◆", m1 != m2 and m1 != "null", (m1, m2))
        await p.click("[data-t=dim]"); await drag(p, bx, (.1, .9), (.5, .9)); await p.click('[data-s="4,50 m"]')
        await p.click("[data-t=zone]"); await drag(p, bx, (.6, .1), (.9, .3))
        k = await p.evaluate("JSON.parse(localStorage.getItem('eps.traceur.v1')).items.map(i=>i.k+(i.s||'')).join('|')")
        ok("distance avec sa mesure, zone", k == "ball|dim4,50 m|zone", k)
        async with p.expect_download() as d: await p.click("#save")
        dl = await d.value; pth = await dl.path()
        ok("⬇ image enregistrée (JPEG)", open(pth, "rb").read(3) == b"\xff\xd8\xff", dl.suggested_filename)
        # 2) intégré à l'éditeur de situation
        q = await ct.new_page(); q.on("pageerror", lambda e: E.append("volley " + str(e)[:200]))
        await q.goto(B + "volley/"); await q.wait_for_timeout(4500); await q.evaluate("EPSLC.open('edit','tr-vol-sits-guide-c-8')"); await q.wait_for_timeout(900)
        old = await q.evaluate("JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items['tr-vol-sits-guide-c-8'].sits[0].img")
        await q.locator("[data-trc='s0']").first.click(); await q.wait_for_timeout(1500)
        fr = q.frame_locator("#lc-trc iframe")
        vis = await fr.locator("#wrap").is_visible()
        ok("✏️ Tracer : le traceur s'ouvre sur le schéma de la situation", vis)
        fb = await fr.locator("#svg").bounding_box()
        await fr.locator("[data-t=ball]").click(); await drag(q, fb, (.3, .6), (.7, .4))
        await fr.locator("#use").click(); await q.wait_for_timeout(1500)
        s = json.loads(await q.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('eps.lecons.volley.v1')).items['tr-vol-sits-guide-c-8'].sits[0])"))
        im = await q.evaluate("(id)=>{const o=JSON.parse(localStorage.getItem('eps.lcimg.volley.v1')).items[id];return o?o.d.slice(0,15)+':'+o.d.length:''}", s.get("img"))
        T = json.loads(s.get("trc") or "[]")
        ok("✓ Utiliser : nouveau schéma (JPEG ≤ 30 Ko), base gardée, tracés gardés", s.get("img") != old and s.get("imgb") == old and im.startswith("data:image/jpe") and int(im.split(":")[-1]) <= 30000 and len(T) == 1 and T[0]["b"][0] < 2, (im, s.get("imgb"), T))
        ok("fenêtre refermée", await q.locator("#lc-trc").count() == 0)
        await q.evaluate("EPSLC.open('edit','tr-vol-sits-guide-c-8')"); await q.wait_for_timeout(700)
        await q.locator("[data-trc='s0']").first.click(); await q.wait_for_timeout(1500)
        n = await q.frame_locator("#lc-trc iframe").locator("#svg path").count()
        ok("rouvert : le tracé revient sur l'image de base", n >= 2, n)
        await q.frame_locator("#lc-trc iframe").locator("#close").click(); await q.wait_for_timeout(300)
        ok("✕ Fermer sans rien changer", await q.locator("#lc-trc").count() == 0)
        ok("aucune erreur de page", not E, E)
        await b.close()
    srv.terminate()
    for n, c, d in R: print(("✅" if c else "❌"), n, "" if c else "→ " + str(d)[:300])
    print("%d/%d" % (sum(1 for x in R if x[1]), len(R))); sys.exit(0 if all(x[1] for x in R) else 1)
asyncio.run(main())
