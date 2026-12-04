# Analyse vidéo de boite/ : trait, courbe, angle, trajectoire, annotation, chrono, annuler, capture. python3 t_analyse.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8842", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8842/eps-autonomie-numerique/"
MK = """async()=>{var c=document.createElement('canvas');c.width=320;c.height=240;var g=c.getContext('2d'),st=c.captureStream(25),r=new MediaRecorder(st,{mimeType:'video/webm'}),ch=[];r.ondataavailable=function(e){ch.push(e.data)};r.start();
 for(var i=0;i<40;i++){g.fillStyle='#'+(i%2?'335':'553');g.fillRect(0,0,320,240);g.fillStyle='#fff';g.fillRect(10+i*6,100,20,20);await new Promise(function(z){setTimeout(z,40)});}
 r.stop();await new Promise(function(z){r.onstop=z});var f=new File([new Blob(ch,{type:'video/webm'})],'t.webm',{type:'video/webm'}),dt=new DataTransfer();dt.items.add(f);var inp=document.querySelector('.vs[data-s="0"] input[type=file]');inp.files=dt.files;inp.dispatchEvent(new Event('change'));return f.size;}"""
async def main():
    out=[]; errs=[]
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
        c = await b.new_context(service_workers="block", viewport={"width":1024,"height":768}, accept_downloads=True)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept("Genou fléchi")))
        await p.goto(B+"boite/#analyse"); await p.wait_for_timeout(1200)
        n = await p.evaluate(MK); await p.wait_for_timeout(1500); out.append(("vidéo chargée", n > 1000, n))
        cv = p.locator('.vs[data-s="0"] canvas') 
        await p.evaluate("window.scrollTo(0,0)"); await p.set_viewport_size({"width":1024,"height":1300}); await p.wait_for_timeout(300)
        async def box(): return await cv.bounding_box()
        BB = {}
        def at(fx, fy): bb = BB["b"]; return (bb["x"]+bb["width"]*fx, bb["y"]+bb["height"]*fy)
        BB["b"] = await box()
        await p.click('[data-tool="c"]'); x,y=at(.2,.2); await p.mouse.move(x,y); await p.mouse.down()
        for i in range(8): await p.mouse.move(*at(.2+i*.05,.2+(i%2)*.05))
        await p.mouse.up()
        await p.click('[data-tool="a"]')
        for f in [(.3,.3),(.4,.5),(.6,.4)]: await p.mouse.click(*at(*f))
        await p.click('[data-tool="tr"]')
        for i in range(4): await p.mouse.click(*at(.1+i*.1,.5)); await p.wait_for_timeout(250)
        await p.click('[data-tool="tx"]'); await p.mouse.click(*at(.5,.8)); await p.wait_for_timeout(200)
        await p.click('[data-tool="ch"]'); await p.mouse.click(*at(.5,.5)); await p.wait_for_timeout(200)
        mk = await p.locator('.vs[data-s="0"] [data-go]').count(); out.append(("tracés posés et pastilles du moment", mk >= 1, mk))
        px = await p.evaluate("""()=>{var c=document.querySelector('.vs[data-s="0"] canvas'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data,n=0;for(var i=3;i<d.length;i+=4)if(d[i])n++;return n}""")
        out.append(("calque dessiné (trajectoire, chrono…)", px > 500, px))
        await p.click("#und"); await p.wait_for_timeout(100)
        async with p.expect_download() as dl: await p.click("#cap")
        d = await dl.value; out.append(("📸 capture téléchargée", d.suggested_filename.endswith(".png"), d.suggested_filename))
        await b.close()
    srv.terminate(); ko=0
    for o in out: print(("OK " if o[1] else "ÉCHEC ")+o[0], *(o[2:] if len(o)>2 else [])); ko += not o[1]
    print("erreurs de page:", errs); sys.exit(1 if ko or errs else 0)
asyncio.run(main())
