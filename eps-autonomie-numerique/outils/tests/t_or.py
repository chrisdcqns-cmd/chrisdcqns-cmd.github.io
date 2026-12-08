# Partenaire en or (eps-or.js) : lancer, saisir sur une tablette élève, blocage du même partenaire, doublon, STOP, retour aux groupes.
# python3 t_or.py <racine du dépôt> [badminton|volley|escalade…]
import asyncio, json, sys, time
from playwright.async_api import async_playwright
import subprocess, sys, time, atexit, os
ROOT=sys.argv[1] if len(sys.argv)>1 and os.path.isdir(sys.argv[1]) else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')
srv=subprocess.Popen([sys.executable,'-I','-m','http.server','8865','--bind','127.0.0.1','--directory',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.terminate); time.sleep(1)
APP=sys.argv[2] if len(sys.argv)>2 else 'badminton'
URL='http://localhost:8865/eps-autonomie-numerique/%s/'%APP
NAMES=["Inès BERNARD","Léa MARTIN","Chloé DURAND","Jade PETIT","Emma ROUX","Hugo LEROY","Yanis MOREL","Noah GIRARD","Sami FAURE","Mathis BLANC"]
LIST={"items":{"tst":{"id":"tst","nom":"TESTOR","el":NAMES,"u":1}},"pend":{},"since":0,"app":{}}
async def main():
  errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--no-sandbox'])
    ctx=await b.new_context(viewport={'width':1180,'height':820})
    pg=await ctx.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.evaluate("l=>localStorage.setItem('eps.lists.v1',JSON.stringify(l))",LIST)
    await pg.evaluate("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))")
    await pg.reload(); await pg.wait_for_timeout(4500)
    ok=await pg.evaluate("!!window.EPSOR"); print('EPSOR',ok)
    print('bouton', await pg.evaluate("(()=>{var b=document.getElementById('eor-tb');return b?b.getClientRects().length:-1})()"))
    await pg.evaluate("EPSOR.open()"); await pg.wait_for_timeout(500)
    await pg.screenshot(path='/tmp/%s_t1.png'%APP)
    await pg.click('[data-sg=cls][data-v=TESTOR]'); await pg.click('[data-go]'); await pg.wait_for_timeout(600)
    await pg.screenshot(path='/tmp/%s_t2.png'%APP)
    # passer élève
    await pg.evaluate("localStorage.setItem('eps.teach.until','0')"); await pg.reload(); await pg.wait_for_timeout(4500)
    print('overlay', await pg.evaluate("!!document.getElementById('eor-tab')"))
    async def pair(a,bn,r):
      await pg.click('#eor-tab [data-me="%s"]'%a); await pg.click('#eor-tab [data-pa="%s"]'%bn); await pg.click('#eor-tab [data-r="%d"]'%r); await pg.wait_for_timeout(150)
    await pg.click('#eor-tab [data-me="ines bernard"]'); await pg.wait_for_timeout(200); await pg.click('#eor-tab [data-pa="hugo leroy"]'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='%s_s1.png'%APP)
    await pg.click('#eor-tab [data-r="1"]'); await pg.wait_for_timeout(300)
    # même paire de suite -> bloquée
    await pg.click('#eor-tab [data-me="ines bernard"]'); await pg.wait_for_timeout(200)
    dis=await pg.evaluate("document.querySelector('#eor-tab [data-pa=\"hugo leroy\"]').disabled"); print('rejouer bloqué', dis)
    await pg.click('#eor-tab [data-me="ines bernard"]')
    await pair("ines bernard","lea martin",2); await pair("chloe durand","jade petit",0); await pair("noah girard","sami faure",3)
    # doublon
    await pg.click('#eor-tab [data-me="sami faure"]'); await pg.click('#eor-tab [data-pa="yanis morel"]'); await pg.click('#eor-tab [data-r="1"]'); await pg.wait_for_timeout(200)
    await pg.evaluate("(()=>{var s=EPSOR.active();s.cfg.noRep=0;EPSOR._put(s)})()"); await pg.wait_for_timeout(300)
    await pg.click('#eor-tab [data-me="sami faure"]'); await pg.click('#eor-tab [data-pa="yanis morel"]')
    st=await pg.evaluate("(()=>{var s=EPSOR.active(),S=EPSOR.stats(s);return S.rows.filter(r=>r.n).map(r=>[r.e.lab,r.pts,r.np])})()"); print(st)
    await pg.click('#eor-tab [data-r="1"]'); await pg.wait_for_timeout(300); print('dlg doublon', await pg.evaluate("!!document.querySelector('.eor-dlg')"))
    await pg.click('.eor-dlg [data-i="0"]'); await pg.evaluate("(()=>{var s=EPSOR.active();s.cfg.noRep=1;EPSOR._put(s)})()")
    await pg.click('#eor-tab [data-me="ines bernard"]'); await pg.click('#eor-tab [data-bil]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='%s_s2.png'%APP)
    # enseignant : suivi, stop, retour
    await pg.evaluate("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))"); await pg.reload(); await pg.wait_for_timeout(4500)
    print('overlay en enseignant', await pg.evaluate("!!document.getElementById('eor-tab')"))
    await pg.evaluate("EPSOR.open()"); await pg.wait_for_timeout(400)
    await pg.screenshot(path='/tmp/%s_t3.png'%APP, full_page=False)
    await pg.click('#eor-teach [data-stop]'); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.setItem('eps.teach.until','0')"); await pg.reload(); await pg.wait_for_timeout(4500)
    await pg.screenshot(path='%s_s3.png'%APP)
    await pg.evaluate("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))"); await pg.reload(); await pg.wait_for_timeout(4500)
    await pg.evaluate("EPSOR.open()"); await pg.wait_for_timeout(400)
    await pg.click('#eor-teach [data-sg=mode][data-v=off]'); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.setItem('eps.teach.until','0')"); await pg.reload(); await pg.wait_for_timeout(4500)
    print('overlay après retour groupes', await pg.evaluate("!!document.getElementById('eor-tab')"))
    print('ERREURS', errs)
    await b.close()
asyncio.run(main())
