# Multicompteur, mode « boutons de valeur » (−10 −5 −1 +1 +5 +10, réglable) : réglage de la fiche, saisie, plancher à 0, ↩ Annuler, changement de mode à l'écran, tout tient sur la page.
# python3 t_obs_boutons.py <racine du dépôt>     (classe d'essai « 2GT1 TEST », rien n'est envoyé en ligne)
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8847","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8847/eps-autonomie-numerique/"; CLS="2GT1 TEST"
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CLS+"',el:"+json.dumps(NOMS)+",ts:1}},pend:{},app:{}}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
OK=[0,0]
def chk(c,t): OK[0 if c else 1]+=1; print(("✓" if c else "✗"),t)
CNT="(i,h)=>+document.querySelector('#lc-on [data-half]:nth-of-type('+((h||0)+1)+') [data-cnt=\"'+i+'\"]').textContent"
async def main():
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        for vw,vh,lab in [(1280,800,"tablette paysage"),(800,1280,"tablette portrait")]:
            c=await b.new_context(service_workers="block",viewport={"width":vw,"height":vh}); await c.add_init_script(SEED)
            p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
            await p.goto(B+"volley/"); await p.wait_for_timeout(4000)
            # une fiche réglée en mode boutons −100 … +100 (comme l'enregistre ✏️ Fiches et compteurs)
            await p.evaluate("""()=>{const k='eps.console.v1';let s={};try{s=JSON.parse(localStorage[k]||'{}')}catch(e){}s.items=s.items||{};s.pend=s.pend||{};
              s.items['of|volley|cB']={id:'of|volley|cB',k:'of',app:'volley',t:'Score boutons',cons:'',disp:'grille',sai:'btn',bt:[-100,-10,-1,1,10,100],obs:[{n:'Points',c:'#1565C0',inc:1,cible:150},{n:'Fautes',c:'#C62828',inc:1,cible:0}],cr:1,ts:Date.now()};localStorage[k]=JSON.stringify(s)}""")
            await p.evaluate("document.querySelectorAll('.epsg').forEach(e=>e.remove());EPSLC.observer({cls:'"+CLS+"',f:'cB'})"); await p.wait_for_timeout(900)
            await p.evaluate("(n)=>{[...document.querySelectorAll('#lc-on [data-on]')].find(b=>b.textContent.trim().replace(' ✓','')===n).click()}","Lina MARTIN"); await p.wait_for_timeout(500)
            nb=await p.evaluate("document.querySelectorAll('#lc-on [data-st]').length")
            chk(nb==12,"%s : 6 boutons par compteur (%d)"%(lab,nb))
            st=lambda i,d: p.click("#lc-on [data-st='%d'][data-d='%s']"%(i,d))
            await st(0,100); await st(0,10); await st(0,10); await st(0,1)
            chk(await p.evaluate(CNT,0)==121,"+100 +10 +10 +1 = 121")
            await st(0,-100); await st(0,-100)
            chk(await p.evaluate(CNT,0)==0,"−100 −100 : le compteur s'arrête à 0")
            await p.click("#lc-on [data-undo]"); await p.wait_for_timeout(100)
            chk(await p.evaluate(CNT,0)==21,"↩ Annuler rend exactement ce qui a été retiré (21)")
            await p.click("#lc-on [data-undo]"); await p.wait_for_timeout(100)
            chk(await p.evaluate(CNT,0)==121,"↩ Annuler une seconde fois : 121")
            await p.click("#lc-on [data-undo]"); await p.wait_for_timeout(100)
            chk(await p.evaluate(CNT,0)==120,"↩ Annuler le +1 : 120")
            # tout tient dans la page : la dernière rangée de boutons est au-dessus de la barre du bas
            fit=await p.evaluate("(()=>{const b=[...document.querySelectorAll('#lc-on [data-st]')].pop().getBoundingClientRect(),bar=document.querySelector('#lc-on [data-obar]').getBoundingClientRect();return b.bottom<=bar.top+1&&b.height>=40})()")
            chk(fit,"%s : les boutons tiennent sur la page, assez grands"%lab)
            # changement de mode à l'écran : jeu n°1, puis appui sur la case
            modes=await p.evaluate("[...document.querySelectorAll('#lc-on [data-sai]')].map(b=>b.textContent)")
            chk(len(modes)>=3 and modes[0].startswith("＋"),"choix du mode à l'écran : "+" | ".join(modes))
            await p.click("#lc-on [data-sai='p0']"); await p.wait_for_timeout(300)
            chk(await p.evaluate("[...document.querySelectorAll('#lc-on [data-st]')].map(b=>b.dataset.d).slice(0,6).join()")=="-10,-5,-1,1,5,10","jeu n°1 : −10 −5 −1 +1 +5 +10")
            chk(await p.evaluate(CNT,0)==120,"le compte est gardé en changeant de mode")
            await p.click("#lc-on [data-sai='']"); await p.wait_for_timeout(300)
            chk(await p.evaluate("!document.querySelector('#lc-on [data-st]')&&!!document.querySelector('#lc-on [data-plus]')"),"mode « appui sur la case » : plus de boutons")
            await p.click("#lc-on [data-plus='1']"); await p.wait_for_timeout(100)
            chk(await p.evaluate(CNT,1)==1,"appui sur la case : +1")
            await p.click("#lc-on [data-fin]"); await p.wait_for_timeout(2900)
            rec=await p.evaluate("Object.values(JSON.parse(localStorage['eps.obsnum.volley.v1']||'{}').items||{}).filter(r=>r.k==='on'&&r.n==='Lina MARTIN')")
            chk(len(rec)==1 and rec[0]["c"]==[120,1],"fiche remplie enregistrée : %s"%(rec[0]["c"] if rec else None))
            # réglage enseignant : le mode et les valeurs se règlent dans ✏️ Fiches et compteurs
            if vw==1280:
                await p.evaluate("document.querySelector('#lc-on')&&document.querySelector('#lc-on').remove()")
                await p.evaluate("EPSLC.fichesObs()")
                await p.wait_for_timeout(600)
                has=await p.evaluate("!!document.querySelector('[data-ee]')")
                if has:
                    i=await p.evaluate("[...document.querySelectorAll('[data-ee]')].findIndex(b=>/Score boutons/.test(b.closest('.lc-box').textContent))")
                    await p.evaluate("(i)=>document.querySelectorAll('[data-ee]')[i].click()",i); await p.wait_for_timeout(300)
                    chk(await p.evaluate("document.querySelector('[data-fsai=\"btn\"]').getAttribute('aria-pressed')==='true'&&/−100/.test(document.querySelector('[data-fbt]').value)"),"réglage : mode boutons et valeurs −100…+100 retrouvés")
                    await p.fill("[data-fbt]","−20 ; −2 ; +2 ; +20"); await p.click("[data-fs]"); await p.wait_for_timeout(300)
                    bt=await p.evaluate("JSON.parse(localStorage['eps.console.v1']).items['of|volley|cB'].bt")
                    chk(bt==[-20,-2,2,20],"réglage enregistré : %s"%bt)
                else: chk(False,"accès au réglage ✏️ Fiches et compteurs")
            # une fiche habituelle (+ / −) : aucune barre de mode, aucun bouton de valeur
            await p.evaluate("document.querySelector('#lc-on')&&document.querySelector('#lc-on').remove();document.querySelectorAll('.lc-bqm,.lc-ov').forEach(e=>e.closest('[role=dialog]')?e.closest('[role=dialog]').remove():0);EPSLC.observer({cls:'"+CLS+"',f:'b0'})"); await p.wait_for_timeout(900)
            await p.evaluate("(n)=>{[...document.querySelectorAll('#lc-on [data-on]')].find(b=>b.textContent.trim().replace(' ✓','')===n).click()}","Noah PETIT"); await p.wait_for_timeout(500)
            chk(await p.evaluate("!!document.querySelector('#lc-on [data-plus]')&&!document.querySelector('#lc-on [data-sai]')&&!document.querySelector('#lc-on [data-st]')"),"fiche habituelle : + / − seulement, pas de barre de mode")
            chk(not errs,"%s : aucune erreur JS %s"%(lab,errs[:2]))
            await c.close()
        await b.close()
asyncio.run(main()); srv.terminate()
print("\n%d ✓, %d ✗"%tuple(OK)); sys.exit(1 if OK[1] else 0)
