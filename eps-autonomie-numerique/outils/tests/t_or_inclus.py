# Partenaire en or inclus ou non dans l échauffement : leçon du jour (Avec / Sans), v.por, cadre de la phase Installation, paramètre or_actif. python3 t_or_inclus.py <racine du dépôt>
import asyncio
from playwright.async_api import async_playwright
import subprocess, sys, time, atexit, os
ROOT=sys.argv[1] if len(sys.argv)>1 and os.path.isdir(sys.argv[1]) else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..')
srv=subprocess.Popen([sys.executable,'-I','-m','http.server','8865','--bind','127.0.0.1','--directory',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); atexit.register(srv.terminate); time.sleep(1)
URL='http://localhost:8865/eps-autonomie-numerique/badminton/'
NAMES=["Inès BERNARD","Léa MARTIN","Hugo LEROY","Yanis MOREL"]
LIST={"items":{"tst":{"id":"tst","nom":"TESTOR","el":NAMES,"u":1}},"pend":{},"since":0,"app":{}}
FICHE={"items":{"fx1":{"id":"fx1","titre":"Leçon test","seq":"Test","num":"1","statut":"valide","ech":"Footing puis routines","sits":[{"t":"Sit 1","cons":"x"}],"u":1}},"pend":{},"since":0}
async def main():
  errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--no-sandbox'])
    pg=await (await b.new_context(viewport={'width':1180,'height':820})).new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto(URL)
    await pg.evaluate("([l,f])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(l));localStorage.setItem('eps.lecons.badminton.v1',JSON.stringify(f));localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}",[LIST,FICHE])
    await pg.reload(); await pg.wait_for_timeout(4500)
    # éditeur de la leçon du jour : interrupteur
    await pg.evaluate("EPSLC.jour.lancer('TESTOR')"); await pg.wait_for_timeout(800)
    n=await pg.evaluate("document.querySelectorAll('[data-jpor]').length"); print('toggle jour', n)
    await pg.click('[data-jm=fiche]'); await pg.wait_for_timeout(300)
    fx=await pg.evaluate("document.querySelectorAll('[data-jf]').length"); print('fiches', fx)
    if fx: await pg.click('[data-jf=fx1]'); await pg.wait_for_timeout(200)
    await pg.click('[data-jpor="1"]'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='jour.png')
    await pg.click('[data-go]'); await pg.wait_for_timeout(1500)
    v=await pg.evaluate("(()=>{var s=JSON.parse(localStorage.getItem('eps.live.badminton.v1'));return Object.values(s.items).map(x=>[x.cls,x.on,x.por])})()"); print('live',v)
    # phase échauffement
    await pg.evaluate("(()=>{var b=document.createElement('button');b.setAttribute('data-eps-ph','ech');b.setAttribute('data-cls','TESTOR');document.body.appendChild(b);b.click();})()"); await pg.wait_for_timeout(1200)
    print('cadre', await pg.evaluate("document.querySelectorAll('[data-eor-phase]').length"), await pg.evaluate("document.querySelectorAll('[data-eps-ph]').length"))
    await pg.screenshot(path='phase.png')
    if await pg.evaluate("document.querySelectorAll('[data-eor-act=go]').length"):
      await pg.click('[data-eor-act=go]'); await pg.wait_for_timeout(600)
      print('session', await pg.evaluate("!!EPSOR.active()"))
      await pg.evaluate("document.getElementById('eor-teach') && (document.getElementById('eor-teach').style.display='none')"); await pg.wait_for_timeout(300)
      await pg.screenshot(path='phase2.png')
    # paramètre or_actif = 0
    await pg.evaluate("EPSP.set('or_actif',0)"); await pg.wait_for_timeout(2500)
    print('bouton visible après or_actif=0', await pg.evaluate("(()=>{var b=document.getElementById('eor-tb');return b&&b.style.display!=='none'})()"))
    print('ERREURS', errs)
    await b.close()
asyncio.run(main())
