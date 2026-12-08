# Cross-training (08/12/2026) : fréquence cardiaque à plusieurs moments (moitié du WOD, avant de reprendre, fin), avec l'outil de mesure du pouls.
# python3 t_ct_fc.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8865", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8865/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png")
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1000, "height": 900}); await c.add_init_script("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(str(x)[:300])); await p.goto(B); await p.wait_for_timeout(3500)
        r = await p.evaluate("[AF0.fc, AF0.fcmi, AF0.fcav, AFF.map(x=>x[0]).join(',')]")
        ok("chrono des élèves : FC à la fin (cochée), à la moitié et avant de reprendre (à cocher)", r[:3] == [1, 0, 0] and "fcmi" in r[3] and "fcav" in r[3], r)
        await c.close()
        ce = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1000}); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append("élève " + str(x)[:300]))
        await e.goto(B); await e.wait_for_timeout(2500); await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(600)
        x = await e.evaluate("""(()=>{ AF=()=>Object.assign({},AF0,{fcmi:1,fcav:1}); const E=S.fiches.exercices, R={};
          S.lecon=Object.assign(nouvelleLecon(),{titre:'Test',theme:'C',format:'intervalles',params:{travail:20,repos:10,tours:2},items:[{exId:E[0].id,niv:1,qte:5},{exId:E[1].id,niv:1,qte:5}]}); sauver(); aller('lecon'); lancerTimer();
          R.d0=TM.fcAsk||''; let n=0; while(!TM.fcAsk&&n<20){ suivante(); n++; } R.m=TM.fcAsk; R.pz=TM.enPause; R.txt=document.querySelector('#calque').innerText; R.ph=TM.P.slice(0,TM.i).filter(x=>x.t==='work').length; R.nw=TM.P.filter(x=>x.t==='work').length;
          document.querySelector('#calque [data-act=pulsStart]').click(); PULS.fin=30000; clearInterval(PULS.iv); PULS.fc=144; document.querySelector('#calque [data-act=tmFcOk]').click(); R.v=TM.fcs.mi; R.pz2=TM.enPause; R.a=TM.fcAsk;
          while(TM&&TM.i<TM.P.length-1){ suivante(); if(TM.fcAsk) R.re=1; } return R; })()""")
        await shot(e, "mi")
        ok("intervalles : arrêt « Prends ta fréquence cardiaque » après la moitié des efforts, chrono en pause", x["d0"] == "" and x["m"] == "mi" and x["pz"] and "Prends ta fréquence cardiaque" in x["txt"] and "Start" in x["txt"] and x["ph"] * 2 == x["nw"], x)
        ok("mesure du pouls puis « Reprendre » : 144 bpm notés, le chrono repart, une seule fois", x["v"] == 144 and not x["pz2"] and not x["a"] and "re" not in x, x)
        await e.evaluate("finTimer()"); await e.wait_for_timeout(300); t = await e.inner_text("#calque"); await shot(e, "fin")
        ok("fin du WOD : bouton de mesure du pouls et FC de la moitié rappelée", await e.locator("#calque [data-act=fcMesure]").count() == 1 and "144 bpm" in t, t[:400])
        await e.evaluate("document.querySelector('#calque [data-act=fcMesure]').click()"); await e.wait_for_timeout(200)
        await e.evaluate("document.querySelector('#bulleFC [data-act=pulsStart]').click();PULS.fin=30000;clearInterval(PULS.iv);document.querySelector('#bulleFC #pulsZone').innerHTML=pulsHtml();PULS.fc=170;document.querySelector('#bulleFC [data-act=pulsUtiliser]').click()")
        await e.wait_for_timeout(200); v = await e.evaluate("$('#fc').value"); ok("l'outil de mesure remplit la FC de fin", v == "170", v)
        await e.evaluate("sauverResultat()"); await e.wait_for_timeout(300); r = await e.evaluate("(()=>{ const w=stItems('w|').map(x=>x[1]).pop(); return [w.res.fc, w.res.fcmi]; })()")
        ok("résultat gardé : FC fin 170, moitié 144", r == [170, 144], r)
        await e.evaluate("aller('carnet')"); await e.wait_for_timeout(400); t = await e.inner_text("#vue"); ok("carnet : FC mi-WOD et FC fin", "mi-WOD 144" in t and "fin 170" in t, t[:400])
        x = await e.evaluate("""(()=>{ const E=S.fiches.exercices, R={}; S.lecon=Object.assign(nouvelleLecon(),{titre:'A',theme:'M',format:'amrap',params:{minutes:2,cible:3},items:[{exId:E[0].id,niv:1,qte:5}]}); lancerTimer(); suivante();
          TM.debut=Date.now()-50000; tick(); R.a=TM.fcAsk||''; TM.debut=Date.now()-61000; tick(); R.b=TM.fcAsk; fcReprendre(0); R.c=TM.fcs.mi;
          clearInterval(TM.iv); TM=null; fermer();
          S.lecon=Object.assign(nouvelleLecon(),{titre:'B',theme:'M',format:'amrap',params:{minutes:2,cible:3},items:[{exId:E[0].id,niv:1,qte:5}]}); lancerTimer(); TM.rp0=60; TM.P[0]={t:'rest',s:60,lab:'Repos avant le WOD 2'}; suivante(); R.av=TM.fcAsk; R.txt=document.querySelector('#calque').innerText; clearInterval(TM.iv); TM=null; fermer(); return R; })()""")
        ok("AMRAP : arrêt à mi-temps (pas avant)", x["a"] == "" and x["b"] == "mi" and x["c"] is None, x)
        ok("avant le WOD suivant : arrêt à la fin de la récupération", x["av"] == "av" and "avant de reprendre" in x["txt"], x)
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
