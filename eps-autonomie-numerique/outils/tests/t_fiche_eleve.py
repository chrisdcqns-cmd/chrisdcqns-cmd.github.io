# Fiche de leçon des élèves : une situation à la fois, changer d'élève en un appui, « Enregistré · envoyé » (29/11/2026).
# python3 t_fiche_eleve.py <racine du dépôt>   (vue élève de Volley, classe fictive, faux script mockgs.py)
import asyncio,sys,subprocess,time,json,urllib.request
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
R=sys.argv[1]; T=R+"/eps-autonomie-numerique/outils/tests"
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8849","--bind","127.0.0.1","--directory",R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
gs=subprocess.Popen([sys.executable,"-I","mockgs.py"],cwd=T);time.sleep(1.5)
B="http://localhost:8849/eps-autonomie-numerique/"
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]);urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
    for W,H,share in [(1024,768,True),(390,800,False)]:
      c=await b.new_context(service_workers="block",viewport={"width":W,"height":H},has_touch=True)
      if share: await c.add_init_script("try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'http://127.0.0.1:8899/exec',key:'CLE'}))}catch(e){}")
      p=await c.new_page();errs=[];p.on("pageerror",lambda e:errs.append(str(e)[:200]));p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
      await p.goto(B+"volley/?vue=eleve");await p.wait_for_timeout(9000)
      st=await p.evaluate("(()=>{const o=document.getElementById('lc-st');return o&&o.style.display!=='none'})()")
      if not st:
        await p.evaluate("(()=>{const c=document.querySelector('.lc-chip');c&&c.click()})()");await p.wait_for_timeout(800)
      print("== %dx%d"%(W,H),"fiche élève ouverte:",await p.evaluate("!!document.querySelector('#lc-st.pas')"),"| étapes:",await p.evaluate("document.querySelectorAll('#lc-st .in>.bk[data-st]').length"))
      print("  étape affichée:",await p.evaluate("document.querySelector('#lc-st [data-pl]').innerText.replace(/\\n/g,' · ')"),"| blocs visibles:",await p.evaluate("[...document.querySelectorAll('#lc-st .in>.bk')].filter(b=>b.offsetParent).map(b=>(b.querySelector('h3')||{}).textContent||'?').map(t=>t.slice(0,25))"))
      await p.screenshot(path="/tmp/fiche-eleve-%d-1.png"%W)
      # aller à la 1re situation
      for i in range(4):
        if await p.evaluate("!!document.querySelector('#lc-st .in>.bk.cur .res')"): break
        await p.click("#lc-st [data-pn]");await p.wait_for_timeout(250)
      print("  sur:",await p.evaluate("document.querySelector('#lc-st [data-pl] b').textContent"))
      # personne : appui sur un résultat → qui utilise la tablette
      await p.click("#lc-st .in>.bk.cur .res [data-rv='2']");await p.wait_for_timeout(400)
      print("  sans nom → liste montrée:",await p.evaluate("(()=>{const w=document.querySelector('#lc-st .bk.who');return !!w&&w.offsetParent!==null})()"))
      n=await p.evaluate("document.querySelectorAll('#lc-st .lc-who button').length")
      await p.click("#lc-st .lc-who button");await p.wait_for_timeout(400)
      W0=await p.evaluate("[...document.querySelectorAll('#lc-st .lc-who button[aria-pressed=true]')].map(b=>b.textContent)")
      if len(W0)<2: await p.evaluate("[...document.querySelectorAll('#lc-st .lc-who button')][2].click()");await p.wait_for_timeout(300)
      W0=await p.evaluate("[...document.querySelectorAll('#lc-st .lc-who button[aria-pressed=true]')].map(b=>b.textContent)")
      await p.click("#lc-st [data-chg]");await p.wait_for_timeout(300)
      print("  groupe:",W0,"| bande:",await p.evaluate("[...document.querySelectorAll('#lc-st [data-moi] button')].map(b=>b.textContent+(b.classList.contains('on')?'●':''))"),"| liste repliée:",await p.evaluate("document.querySelector('#lc-st .bk.who').classList.contains('fold')"))
      # un élève note pour lui seul
      await p.click("#lc-st [data-moi] [data-act]");await p.wait_for_timeout(200)
      await p.click("#lc-st .in>.bk.cur .res [data-rv='2']");await p.wait_for_timeout(300)
      await p.click("#lc-st [data-moi] [data-act]:nth-of-type(2)");await p.wait_for_timeout(200)
      await p.click("#lc-st .in>.bk.cur .res [data-rv='0']");await p.wait_for_timeout(400)
      sk=await p.evaluate("document.querySelector('#lc-st .in>.bk.cur .res').dataset.sk")
      vals=await p.evaluate("(sk)=>Object.values(JSON.parse(localStorage.getItem('eps.lecres.volley.v1')||'{}').items||{}).filter(r=>r.r&&sk in r.r).map(r=>r.ek+'='+r.r[sk])",sk)
      print("  résultats enregistrés (un par élève):",vals)
      print("  état juste après:",await p.evaluate("(document.querySelector('#lc-st .in>.bk.cur .lc-sv')||{}).textContent"))
      await p.wait_for_timeout(5000)
      print("  état 5 s après:",await p.evaluate("(document.querySelector('#lc-st .in>.bk.cur .lc-sv')||{}).textContent"))
      await p.screenshot(path="/tmp/fiche-eleve-%d-2.png"%W)
      if share:
        await c.set_offline(True);await p.click("#lc-st [data-moi] [data-act]:nth-of-type(1)");await p.click("#lc-st .in>.bk.cur .res [data-rv='1']");await p.wait_for_timeout(2500)
        print("  hors ligne:",await p.evaluate("(document.querySelector('#lc-st .in>.bk.cur .lc-sv')||{}).textContent"));await c.set_offline(False);await p.wait_for_timeout(9000)
        print("  wifi revenu:",await p.evaluate("(document.querySelector('#lc-st .in>.bk.cur .lc-sv')||{}).textContent"))
      # tout voir / une à la fois
      await p.click("#lc-st [data-pas]");await p.wait_for_timeout(300)
      print("  tout voir:",await p.evaluate("[...document.querySelectorAll('#lc-st .in>.bk')].filter(b=>b.offsetParent).length"),"blocs, barre:",await p.evaluate("!!document.querySelector('#lc-st .lc-pasnav')"))
      await p.click("#lc-st [data-pas]");await p.wait_for_timeout(300)
      print("  débordement:",await p.evaluate("(()=>{const o=document.getElementById('lc-st');return o.scrollWidth>o.clientWidth+1})()"),"| errs",errs)
      await c.close()
    await b.close()
asyncio.run(main());srv.terminate();gs.terminate()
