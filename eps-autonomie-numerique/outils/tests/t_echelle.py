# Accueil enseignant (07/12/2026) : 16 largeurs d'écran × 3 tailles de texte, rien ne dépasse de la page ni des blocs. python3 t_echelle.py <racine>
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8868", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8868/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:200]))
d = datetime.date.today(); mon = d - datetime.timedelta(days=d.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(-1, 4)]; dow = min(d.weekday(), 4)
wk = lambda a, i: ",".join(["%d.%d" % (a, i)] * len(W))
D = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Volley-ball", "Cross-training"], "inf": [["s", "Salle Jean-Juge"], ["s", "Camille Claudel"]],
     "R": [[dow, 8, 10, 0, "1GT", "", wk(0, 0)], [dow, 10, 12, 0, "2GT", "", wk(1, 1)],[(dow+1)%5,8,10,0,"1GT","",wk(1,0)],[(dow+1)%5,10,12,0,"TGT","",wk(2,1)]], "vac": [], "fer": []}
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []
        c = await b.new_context(service_workers="block", viewport={"width": 393, "height": 852}, device_scale_factor=2, extra_http_headers={"x":"1"})
        await c.add_init_script("window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s}));localStorage.setItem('eps.edt.moi','DUPONT')}catch(e){}" % json.dumps(D))
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        for w,h in ((1000,600),(600,1000),(360,740),(393,852),(480,900),(680,1000),(760,1100),(800,1280),(820,1180),(900,600),(960,600),(1024,768),(1100,700),(1180,820),(1280,800),(1440,900)):
          for z in (1,1.15,1.3):
            await p.set_viewport_size({"width":w,"height":h}); await p.goto(B); await p.wait_for_timeout(2200)
            if z>1: await p.evaluate("z=>{const L=[...document.querySelectorAll('body *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);L.forEach(([e,f])=>e.style.setProperty('font-size',f*z+'px','important'))}",z); await p.wait_for_timeout(150)
            r=await p.evaluate("""()=>{const W=innerWidth,o=[];const sw=document.documentElement.scrollWidth;document.querySelectorAll('body *').forEach(e=>{if(!e.offsetParent)return;const r=e.getBoundingClientRect();if(r.width&&r.right>W+1&&o.length<3)o.push(e.tagName+'.'+e.className+' '+(r.right|0))});
              document.querySelectorAll('#eps-h2 .bx').forEach(b=>{const R=b.getBoundingClientRect().right;b.querySelectorAll('td,th,button,a').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>R+1&&o.length<6)o.push('bloc:'+(e.innerText||e.tagName).slice(0,12)+' +'+(r.right-R|0))})});return [sw>W?'PAGE '+sw:'',o]}""")
            ok('%dx%d texte x%s'%(w,h,z), not (r[0] or r[1]), r)
        ok('aucune erreur', not errs, errs); print(sum(R), '✓ ·', len(R)-sum(R), '✗')
try: asyncio.run(main())
finally: srv.terminate()
