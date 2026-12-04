# 30/11/2026 (« le tableau charge et se remet après en largeur ») : dans Suivi et compétences, chaque onglet s'affiche directement à sa largeur
# (aucune largeur de tableau ou de colonne ne change pendant 1,5 s), et une synchro (« eps-ref ») ne ramène plus le carnet à gauche.
# python3 t_tableaux_stables.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8857", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8857/eps-autonomie-numerique/"
MES = """()=>[...document.querySelectorAll('#pg table')].filter(x=>x.offsetParent).slice(0,4).map(x=>{const c=x.rows[0]&&x.rows[0].cells;return Math.round(x.getBoundingClientRect().width)+'/'+(c?[...c].slice(0,5).map(z=>Math.round(z.getBoundingClientRect().width)).join('-'):'')}).join(',')"""
async def main():
    out = []; errs = []
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}, has_touch=True, is_mobile=True)
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(1500)
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(3000)
        for t in ["cn", "cc", "cl", "som", "cov", "act", "cod"]:
            await p.click('#nav [data-t="' + t + '"]'); await p.wait_for_timeout(250)
            ch = p.locator("#pg [data-c]", has_text="fictive")
            if await ch.count(): await ch.first.click()
            await p.evaluate("new Promise(r=>requestAnimationFrame(()=>r()))"); first = await p.evaluate(MES); vals = {first}
            for i in range(30): await p.wait_for_timeout(50); vals.add(await p.evaluate(MES))
            ok("onglet " + t + " : largeurs stables dès l'affichage", len(vals) == 1, sorted(vals))
        await p.click('#nav [data-t="cn"]'); await p.wait_for_timeout(400)
        r = await p.evaluate("""async()=>{const w=document.querySelector('#pg .cn-tw');if(!w||w.scrollWidth<=w.clientWidth)return null;w.scrollLeft=120;
            document.dispatchEvent(new CustomEvent('eps-ref'));await new Promise(r=>requestAnimationFrame(r));await new Promise(r=>setTimeout(r,100));return document.querySelector('#pg .cn-tw').scrollLeft}""")
        ok("carnet : la synchro garde le défilement horizontal", r == 120, r)
        await p.click('#nav [data-t="cc"]'); await p.wait_for_timeout(200); await p.click('#nav [data-t="cn"]'); await p.wait_for_timeout(300)
        ok("carnet : un autre onglet puis retour repart du début", await p.evaluate("document.querySelector('#pg .cn-tw').scrollLeft") == 0)
        await b.close()
    srv.terminate()
    for t, r, d in out: print(("OK " if r else "ÉCHEC ") + t + ("" if r or d is None else "  " + str(d)))
    print("erreurs :", errs[:5]); sys.exit(0 if all(r for _, r, _ in out) and not errs else 1)
asyncio.run(main())
