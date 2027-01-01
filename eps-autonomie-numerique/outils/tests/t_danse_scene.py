# 🎭 Danse, observer « Sur la scène » (02/01/2027) : je touche où ça se passe, puis je dis ce que je vois ; même fiche à l'arrivée ; la fiche à cocher reste là
#   python3 outils/tests/t_danse_scene.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, asyncio, subprocess, time, os, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", ""); res = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8879", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
D = """(()=>{const P=['Léa','Hugo','Inès','Noé','Zoé','Adam','Lina','Tom','Maya','Sacha','Emma','Yanis'],N=['MARTIN','DURAND','PETIT','ROUX','BLANC','FAURE','GIRARD','BONNET','LEROY','MOREL','FABRE','HENRY'],g=['g1','g2','g3'].map((id,i)=>({id,nom:'Groupe '+(i+1),theme:['La ville s’éveille','La tempête',''][i]}));const s=JSON.parse(localStorage.getItem('danse-eps-v1')||'{}');s.classes=[{id:'c1',nom:'TGT',groupes:g,eleves:P.map((p,i)=>({id:'e'+i,nom:N[i],prenom:p,groupeId:g[i%3].id,ev:{}}))}];s.classeId='c1';localStorage.setItem('danse-eps-v1',JSON.stringify(s))})()"""
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else str(x)[:300], flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nom, w, h, tr in (("paysage", 1180, 780, 1), ("portrait", 800, 1180, 1), ("telephone", 390, 800, 1), ("avant", 1180, 780, 0)):
            c = await b.new_context(viewport=dict(width=w, height=h), has_touch=True); er = []
            if tr: await c.add_init_script("window.EPS_TR=1")
            g = await c.new_page(); g.on("pageerror", lambda e: er.append(str(e)[:200])); U = "http://localhost:8879/eps-autonomie-numerique/danse/index.html"
            await g.goto(U); await g.wait_for_timeout(1200); await g.evaluate(D); await g.reload(); await g.wait_for_timeout(1500)
            async def vue(n):
                if SH: await g.screenshot(path=f"{SH}dan-{nom}-{n}.png")
            await g.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(b=>/^TGT/.test(b.textContent.trim()));b&&b.click()}"); await g.wait_for_timeout(900); await g.evaluate("()=>aller('observation')"); await g.wait_for_timeout(300)
            ok(nom + " : bascule, groupes à toucher, pas de liste déroulante", await g.evaluate("()=>!!document.querySelector('#oVue .on[data-w=scene]')&&document.querySelectorAll('.sc [data-g]').length===3&&!document.querySelector('#view select')"))
            await g.click(".sc [data-g=g1]"); await g.wait_for_timeout(500)
            ok(nom + " : prénoms des autres groupes seulement", await g.evaluate("()=>document.querySelectorAll('.sc-no [data-e]').length===8&&!document.querySelector('.sc-no [data-e=e0]')")); await vue("1-qui")
            await g.click(".sc-no [data-e=e1]"); await g.wait_for_timeout(300); await vue("2-pret")
            await g.click("#scGo"); await g.wait_for_timeout(200)
            async def touche(x, y):
                r = await g.evaluate("()=>{const r=document.querySelector('.sc-pl').getBoundingClientRect();return[r.left,r.top,r.width,r.height]}"); await g.mouse.click(r[0] + r[2] * x, r[1] + r[3] * y); await g.wait_for_timeout(80)
            await touche(.15, .15); ok(nom + " : la question dit où", "Au fond, côté jardin" in await g.evaluate("()=>document.querySelector('#scDit').textContent"), await g.evaluate("()=>document.querySelector('#scDit').textContent"))
            await g.click('.sc-pc [data-p="Canon"]'); await touche(.5, .5); await g.click('.sc-pc [data-p="Unisson"]'); await touche(.88, .2); await g.click('.sc-pc [data-p="Miroir"]'); await touche(.3, .45); await vue("3-danse")
            ok(nom + " : quatre moments, trois nommés", await g.evaluate("()=>document.querySelectorAll('.sc-m').length===4&&document.querySelectorAll('.sc-m.ok').length===3"))
            ok(nom + " : tout tient sans défiler" if nom in ("paysage", "portrait") else nom + " : boutons atteignables", await g.evaluate("()=>{const r=[...document.querySelectorAll('.sc-pc button,#scFin')].map(b=>b.getBoundingClientRect());return Math.max(...r.map(x=>x.bottom))<=(innerWidth<600?innerHeight*2:innerHeight)&&Math.max(...r.map(x=>x.right))<=innerWidth}"), await g.evaluate("()=>[Math.max(...[...document.querySelectorAll('.sc-pc button,#scFin')].map(b=>b.getBoundingClientRect().bottom)),innerHeight]"))
            await g.wait_for_timeout(1100); await g.click("#scFin"); await g.wait_for_timeout(300)
            ok(nom + " : conseil tiré de la scène (devant oublié)", await g.evaluate("()=>/devant, près du public/.test(document.querySelector('.sc-ph[data-f=conseil]').textContent)"))
            await g.click("#oClar [data-i='2']"); await g.click(".sc .chip >> nth=0"); await g.click(".sc-ph[data-f=fort] button >> nth=0"); await g.click(".sc-ph[data-f=conseil] button >> nth=0"); await g.wait_for_timeout(150); await vue("4-retour")
            ok(nom + " : la phrase touchée est écrite", await g.evaluate("()=>document.querySelector('#oFort').value.length>8&&document.querySelector('#oCons').value.length>8"))
            await g.click("#oSave"); await g.wait_for_timeout(300); await vue("5-groupe")
            o = await g.evaluate("()=>JSON.parse(localStorage.getItem('danse-eps-v1')).obs.slice(-1)[0]"); ok(nom + " : fiche enregistrée, même forme qu'avant", o and o["procedes"] == ["Canon", "Unisson", "Miroir"] and o["clarte"] == 2 and len(o["sc"]) == 4 and o["obsId"] == "e1" and o["groupeId"] == "g1" and o["dur"] >= 1, o)
            ok(nom + " : le groupe voit sa scène", await g.evaluate("()=>!!document.querySelector('.rt .sc-pl')")); await g.click("#rtOk"); await g.wait_for_timeout(200)
            ok(nom + " : retour reçu affiché", await g.evaluate("()=>{const b=document.querySelector('[data-rg=g1]');b.click();return document.querySelectorAll('#oList .obsc').length===1}"))
            await g.click("#oVue [data-w=fiche]"); await g.wait_for_timeout(200); ok(nom + " : fiche à cocher toujours là, choix retenu", await g.evaluate("()=>!!document.querySelector('.obs-form #oSave')&&!!document.querySelector('#oGrp')&&localStorage.getItem('danse.obsvue')==='fiche'")); await g.click("#oVue [data-w=scene]")
            ok(nom + " : aucune erreur", not er, er); await c.close()
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print(sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
