# 30/11/2026 : ✕ sur les notifications de l'accueil (📅 cours, ⏳ échéances, ▶ leçon en cours) et affichage des ⭐ raccourcis (barre / tuiles / masqué).
# python3 t_notif_raccourcis.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
pret.MARGE = 3000  # ce test compte sur des minuteries de démarrage (cartes, relevés) : attente plus longue après l'ouverture
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8851", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8851/eps-autonomie-numerique/"
SEED = """(function(){var n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()-((n.getDay()+6)%7)),f=function(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
 var w=[f(m),f(new Date(m.getTime()+7*864e5))],R=[];for(var d=0;d<7;d++)R.push([d,8,23.98,0,'2GT1','','0,0']);
 localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.moi','Moi');
 localStorage.setItem('eps.edt.v1',JSON.stringify({data:{T:[['Moi']],R:R,w:w,acts:['Volley-ball']}}));
 var e=new Date(n.getTime()+2*864e5);localStorage.setItem('eps.cn.ech',JSON.stringify({at:Date.now()+3600e3,L:[{k:'cc',cls:'2GT1',per:'Trimestre 1',d:f(e),sans:1}]}));
 localStorage.setItem('eps.live.volley.v1',JSON.stringify({items:{a:{id:'a',on:1,cls:'2GT1',st:Date.now()-60e3}}}));
 EPSP.set('accueil_raccourcis',['tactique/','boite/','quiz/','tournoi/','referentiel/','console/','edt/','guide/','carnet/','espace/']);})()"""
async def main():
    out = []; errs = []
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800})
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300]))
        await p.goto(B); await p.evaluate(SEED); await p.goto(B); await p.wait_for_timeout(4000)
        ok("📅 cours affichés avec ✕", await p.locator('#eps-day [data-nx="day"]').count() == 1)
        ok("⏳ échéances affichées avec ✕", await p.locator('#eps-ech [data-nx="ech"]').count() == 1)
        ok("▶ leçon en cours avec ✕", await p.locator('#live-now [data-nx^="live|"]').count() == 1)
        await p.click('#eps-day [data-nx="day"]'); await p.wait_for_timeout(300)
        ok("📅 masqué", await p.locator("#eps-day").count() == 0)
        await p.click("#eps-nxt button"); await p.wait_for_timeout(300)
        ok("↩ Réafficher remet les cours", await p.locator("#eps-day").count() == 1)
        await p.click('#eps-day [data-nx="day"]'); await p.click('#eps-ech [data-nx="ech"]'); await p.click('#live-now [data-nx^="live|"]'); await p.wait_for_timeout(300)
        await p.reload(); await p.wait_for_timeout(4000)
        ok("masquages gardés après rechargement", await p.locator("#eps-day, #eps-ech, #live-now").count() == 0)
        await p.evaluate("""(function(){var C=JSON.parse(localStorage.getItem('eps.cn.ech'));var d=new Date(Date.now()+5*864e5);C.L.push({k:'fin',cls:'1GT',per:'Trimestre 1',d:d.toISOString().slice(0,10)});localStorage.setItem('eps.cn.ech',JSON.stringify(C))})()""")
        await p.wait_for_timeout(21000)
        ok("⏳ une nouvelle échéance fait revenir la carte", await p.locator("#eps-ech").count() == 1)
        # raccourcis
        await p.screenshot(path="/home/claude/tests/accueil.png")
        ok("⭐ barre par défaut", await p.evaluate("document.getElementById('favgrid').classList.contains('favbar')"))
        tops = await p.evaluate("[...document.querySelectorAll('#favgrid a.app')].map(a=>Math.round(a.getBoundingClientRect().top))")
        ok("⭐ barre sur une seule ligne en paysage (10 raccourcis), noms visibles", len(tops) == 10 and len(set(tops)) == 1 and not await p.evaluate("document.getElementById('favgrid').classList.contains('favico')"), tops)
        await p.set_viewport_size({"width": 600, "height": 1000}); await p.wait_for_timeout(300)
        tops = await p.evaluate("[...document.querySelectorAll('#favgrid a.app')].map(a=>Math.round(a.getBoundingClientRect().top))")
        ok("⭐ une seule ligne aussi sur petit écran (icônes seules)", len(set(tops)) == 1 and await p.evaluate("document.getElementById('favgrid').classList.contains('favico')"))
        await p.set_viewport_size({"width": 1280, "height": 800})
        await p.click('[data-fd="cache"]'); await p.wait_for_timeout(200)
        ok("— Masqué : grille cachée, titre avec le nombre", not await p.locator("#favgrid").is_visible() and "(10)" in await p.text_content("#favtit"))
        await p.reload(); await p.wait_for_timeout(2500)
        ok("choix gardé sur l'appareil", not await p.locator("#favgrid").is_visible())
        await p.click('[data-fd="tuiles"]'); await p.wait_for_timeout(200)
        ok("▦ Tuiles", await p.evaluate("document.getElementById('favgrid').classList.contains('outils')") and await p.locator("#favgrid").is_visible())
        await p.click('[data-fd="barre"]'); await p.click("#favedit"); await p.wait_for_timeout(200)
        ok("Organiser : tuiles avec flèches", await p.evaluate("document.getElementById('favgrid').classList.contains('outils')") and await p.locator("#favgrid .favmv").first.is_visible())
        await p.click("#favedit"); await p.wait_for_timeout(200)
        ok("Terminé : retour à la barre", await p.evaluate("document.getElementById('favgrid').classList.contains('favbar')"))
        
        await b.close()
    srv.terminate()
    for t, r, d in out: print(("OK " if r else "ÉCHEC ") + t + ("" if r or d is None else "  " + str(d)))
    print("erreurs :", errs[:5]); sys.exit(0 if all(r for _, r, _ in out) and not errs else 1)
asyncio.run(main())
