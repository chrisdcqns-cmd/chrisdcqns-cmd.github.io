# Zones et coups favoris (badminton) et profil d'équipe (volley), 13/12/2026. python3 t_profils_favoris.py <racine>
import asyncio,sys,subprocess,time
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8871","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:8871/eps-autonomie-numerique/"
async def main():
    out=[];errs=[]
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block")
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:200]))
        await p.goto(B+"badminton/"); await p.wait_for_timeout(2500)
        h=await p.evaluate("""favHtml({loc:8,z:{fg:4,fd:2,ac:2},co:{deg:5,amo:3},zc:{ag:3,mc:1},cc:{amo:2}},false)""")
        out.append(("badminton : grilles où il marque / où il perd",'Où il / elle marque' in h and 'Où il / elle perd' in h,h[-300:]))
        out.append(("badminton : zone fragile",'Zone fragile' in h and 'Avant G (3)' in h,None))
        out.append(("badminton : rien sous 5 points",await p.evaluate("favHtml({loc:2,z:{},co:{},zc:{},cc:{}},true)")=="",None))
        out.append(("badminton : elStats compte les zones fragiles",await p.evaluate("typeof elStats==='function' && /zc:\\{\\}/.test(elStats.toString())"),None))
        await p.goto(B+"volley/"); await p.wait_for_timeout(2500)
        h=await p.evaluate("""profilEq({w:10,l:4,win:{a3:5,a12:1,sv:1,fa:3},loss:{rc:3,fa:1},zone:{AG:3,AC:2,VC:1}})""")
        out.append(("volley : profil équipe qui construit",'Équipe qui construit' in h and 'Fond gauche (3)' in h and 'joue plutôt au fond' in h,h[:300]))
        out.append(("volley : pas de doublon avec « Ce que disent nos matchs »",'On perd surtout' not in h,None))
        out.append(("volley : rien sous 5 points",await p.evaluate("profilEq({w:3,l:1,win:{},loss:{},zone:{}})")=="",None))
        out.append(("aucune erreur",not errs,errs[:3]))
        await b.close()
    srv.terminate(); bad=0
    for n,ok,d in out:
        print(("✓ " if ok else "✗ ")+n+("" if ok else "  → "+str(d))); bad+=0 if ok else 1
    print(bad,"échec(s)")
asyncio.run(main())
