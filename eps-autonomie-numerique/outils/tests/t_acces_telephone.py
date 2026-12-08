# 🔓 Accès enseignant sur téléphone neuf (08/12/2026 : sur iPhone, le logo de l'accueil est masqué et le titre ne réagissait pas).
# python3 t_acces_telephone.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
V="""(()=>[...document.querySelectorAll(".mark,.epsg-ic,header .mk,.ebar .ei,.top h1 .ei,.brand .ei,.topline .ei,.chd h1,[data-eps-logo]")].map(e=>{const r=e.getBoundingClientRect(),x=r.x+Math.min(r.width/2,60),y=r.y+r.height/2,t=r.width>15&&document.elementFromPoint(x,y);return t&&e.contains(t)?[x,y]:null}).filter(Boolean)[0]||null)()"""
async def main():
  ko=0
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    for d in ["","acrosport/","escalade/","relais/","volley/","badminton/","danse/","crosstraining/","step/","basket/","ccf/"]:
      for g in ("3 appuis","appui long"):
        c=await b.new_context(service_workers="block",viewport={"width":393,"height":760},is_mobile=True,has_touch=True); await c.route("**/script.google.com/**",lambda r:r.abort()); p=await c.new_page(); await p.goto("http://localhost:8879/eps-autonomie-numerique/"+d); await p.wait_for_timeout(3500)
        z=await p.evaluate(V); r="pas de logo visible"
        if z:
            if g=="3 appuis":
                for _ in range(3): await p.touchscreen.tap(*z); await p.wait_for_timeout(120)
            else:
                await p.mouse.move(*z); await p.mouse.down(); await p.wait_for_timeout(2200); await p.mouse.up()
            await p.wait_for_timeout(900); t=await p.evaluate("document.body.innerText"); r="ok" if "Code enseignant" in t or "code enseignant" in t else "pas de pavé : "+t[-200:].replace("\n"," ")
            if d=="": await p.screenshot(path="/tmp/tel_%s.png"%g[0])
        ko+=r!="ok"; print("✅" if r=="ok" else "❌",d or "accueil",g,"" if r=="ok" else r); await c.close()
    await b.close()
  return not ko
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
