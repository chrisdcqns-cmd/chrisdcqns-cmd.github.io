# 📥 Ressources hors ligne en Wi-Fi (10/12/2026) : sur une tablette, les vidéos de hors-ligne.json arrivent seules dans la copie de la tablette,
# les applis à service worker propre s'installent ; rien sur un téléphone (type de réseau inconnu).
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8881","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
N=len(json.load(open(sys.argv[1]+"/eps-autonomie-numerique/hors-ligne.json"))["lots"][0]["files"])
async def main():
  async with async_playwright() as pw:
    br=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; U="http://localhost:8881/eps-autonomie-numerique/"; res=[]
    for nom,vp in (("tablette",{"width":1280,"height":800}),("téléphone",{"width":390,"height":844})):
        c=await br.new_context(viewport=vp,screen=vp)
        p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:200])); await p.goto(U); await p.wait_for_timeout(32000)
        n=await p.evaluate("caches.open('acro-videos-v1').then(c=>c.keys()).then(k=>k.length)")
        sw=await p.evaluate("navigator.serviceWorker.getRegistrations().then(r=>r.map(x=>x.scope.split('/').slice(-2)[0]).sort().join(','))")
        if nom=="tablette":
            ok=n==N and "acrosport" in sw and "escalade" in sw; print("✅" if ok else "❌","tablette : vidéos sur la tablette",n,"/",N,"· applis installées :",sw)
        else:
            ok=n==0; print("✅" if ok else "❌","téléphone : rien téléchargé",n)
        res.append(ok); await c.close()
    print("erreurs :",errs or "aucune"); await br.close(); return all(res) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
