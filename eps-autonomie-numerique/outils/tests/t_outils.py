# 🧩 Outils à manipuler : dans la 👁 vue élève « Outils », chaque appli propose ses outils et chacun s'ouvre directement sur la classe fictive.
# python3 t_outils.py <racine du dépôt> [appli …] [--cap dossier]
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; ARGS=[a for a in sys.argv[2:] if not a.startswith("--")]
CAP=None
if "--cap" in sys.argv: CAP=sys.argv[sys.argv.index("--cap")+1]; ARGS=[a for a in ARGS if a!=CAP]
APPS=ARGS or ["tennistable","natation","biathlon","badminton","basket","handball","ultimate","volley","relais","escalade","crosstraining","step","danse","acrosport","orientation"]
MIN={"tennistable":4,"natation":4,"biathlon":6,"badminton":6,"basket":5,"handball":5,"ultimate":5,"volley":5,"relais":4,"escalade":6,"crosstraining":7,"step":4,"danse":4,"acrosport":5,"orientation":4}
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8861","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8861/eps-autonomie-numerique/"
SEED="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));if(!/vue=eleve/.test(location.search))localStorage.setItem('eps.vue.libre','2');}catch(e){}"
async def main():
    ko=0
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"])
        for app in APPS:
            c=await b.new_context(service_workers="block",viewport={"width":1024,"height":768}); await c.add_init_script(SEED)
            p=await c.new_page(); errs=[]; p.on("pageerror",lambda x,errs=errs:errs.append(str(x)[:200]))
            await p.goto(B+app+"/"); await p.wait_for_timeout(3200)
            try:
                await p.evaluate("EPST.cur.go('vue')"); await p.wait_for_timeout(600)
                fr=None
                for _ in range(40):  # le cadre de la vue élève (certaines applis nettoient l'adresse : on le reconnaît à EPS_VUE_OUTILS)
                    for f in p.frames[1:]:
                        try:
                            if await f.evaluate("window.EPS_VUE_OUTILS===true&&!!document.getElementById('eps-outils')"): fr=f; break
                        except Exception: pass
                    if fr: break
                    await p.wait_for_timeout(400)
                L=await fr.evaluate("[...document.querySelectorAll('#eps-outils .eo-t b')].map(b=>b.innerText)") if fr else []
                seg=await p.evaluate("(()=>{const s=document.querySelector('.epst-vm');return s?[...s.children].map(b=>b.innerText+(b.classList.contains('on')?'*':'')).join(' | '):'-'})()")
                ok=len(L)>=MIN.get(app,1)
                print(("ok   " if ok else "ÉCHEC"),app,": liste des outils",L,"·",seg); ko+=0 if ok else 1
                for i,nom in enumerate(L):
                    errs.clear()
                    if await fr.evaluate("!!document.querySelectorAll('#eps-outils .eo-t')[%d].dataset.prof"%i):  # outil de l'enseignant : la vue élève se ferme, la page de l'enseignant l'ouvre
                        await fr.evaluate("document.querySelectorAll('#eps-outils .eo-t')[%d].click()"%i); await p.wait_for_timeout(1800)
                        okp=await p.evaluate("!document.documentElement.classList.contains('epst-vue-on')") and not errs
                        print(("ok   " if okp else "ÉCHEC"),app,"· outil",i+1,nom,"(côté enseignant) |",await p.evaluate("(document.querySelector('main,#app,body').innerText||'').replace(/\\s+/g,' ').slice(0,90)"),errs if errs else ""); ko+=0 if okp else 1
                        if CAP: await p.screenshot(path="%s/outil-%s-%d.png"%(CAP,app,i+1))
                        await p.evaluate("EPST.cur.go('vue')"); await p.wait_for_timeout(600); fr=None
                        for _ in range(45):
                            for f in p.frames[1:]:
                                try:
                                    if await f.evaluate("window.EPS_VUE_OUTILS===true&&!!document.querySelector('#eps-outils .eo-t')"): fr=f; break
                                except Exception: pass
                            if fr: break
                            await p.wait_for_timeout(400)
                        if not fr: print("ÉCHEC",app,": la liste ne revient pas après",nom); ko+=1; break
                        continue
                    await fr.evaluate("document.querySelectorAll('#eps-outils .eo-t')[%d].click()"%i)
                    for _ in range(30):  # l'outil s'ouvre (suite d'appuis comprise) : la liste disparaît
                        await p.wait_for_timeout(300)
                        if not await fr.evaluate("!!document.getElementById('eps-outils')"): break
                    await p.wait_for_timeout(700)
                    st=await fr.evaluate("(()=>{const t=document.body.innerText;const vis=[...document.querySelectorAll('button,a,[data-act]')].filter(e=>e.offsetParent).length;return {reste:!!document.getElementById('eps-outils'),over:document.documentElement.scrollWidth>innerWidth+1,choix:/Choisis ta classe|Qui es-tu|Avec qui travailles-tu/.test(t)&&!document.querySelector('iframe[src*=gestes3d]'),vis:vis,txt:t.replace(/\\s+/g,' ').slice(0,110)}})()")
                    bad=st["reste"] or st["over"] or (st["choix"] and "Qui es-tu" not in nom) or st["vis"]<1 or errs  # un outil ne doit rien demander (classe, groupe, élève), sauf celui qui montre « Qui es-tu ? »
                    print(("ok   " if not bad else "ÉCHEC"),app,"· outil",i+1,nom,"|",st["txt"] if not bad else st, errs if errs else ""); ko+=1 if bad else 0
                    if CAP: await p.screenshot(path="%s/outil-%s-%d.png"%(CAP,app,i+1))
                    # retour à la liste : « ← Tous les outils » de la bande de l'enseignant, au-dessus de la tablette simulée (le cadre est rechargé)
                    if await fr.evaluate("!!document.getElementById('eps-outilb')"): print("ÉCHEC",app,": bouton de secours dans la tablette simulée"); ko+=1
                    bande=await p.evaluate("(()=>{const e=document.querySelector('.epst-vue .eo');if(!e||!e.classList.contains('on'))return null;const t=e.querySelector('[data-eon]').textContent,b=e.querySelector('[data-eol]');if(!b.getClientRects().length)return null;b.click();return t})()")
                    if not bande or nom not in bande: print("ÉCHEC",app,": bande des outils (nom de l'outil, retour) après",nom,"|",bande); ko+=1; break
                    await p.wait_for_timeout(500); fr=None
                    for _ in range(45):
                        for f in p.frames[1:]:
                            try:
                                if await f.evaluate("window.EPS_VUE_OUTILS===true&&!!document.getElementById('eps-outils')&&!!document.querySelector('#eps-outils .eo-t')"): fr=f; break
                            except Exception: pass
                        if fr: break
                        await p.wait_for_timeout(400)
                    if not fr: print("ÉCHEC",app,": la liste ne revient pas après",nom); ko+=1; break
            except Exception as x:
                print("ÉCHEC",app,":",str(x)[:300]); ko+=1
            await c.close()
        await b.close()
    print(ko,"échec(s)"); return ko
try: rc=asyncio.run(main())
finally: srv.terminate()
sys.exit(1 if rc else 0)
