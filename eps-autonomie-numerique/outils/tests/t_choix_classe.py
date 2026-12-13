import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
# 👥 Choix de la classe par le bouton commun du bandeau (06/12/2026, remarque de l'enseignant : « dans aucune application j'ai le choix de la classe », console comprise)
# python3 t_choix_classe.py <racine du dépôt>
ROOT=sys.argv[1]
KO=[]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8893","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.2)
B="http://localhost:8893/eps-autonomie-numerique/"
N=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1',el:%s,u:1},c2:{id:'c2',nom:'TMELEC',el:%s,u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');localStorage.setItem('eps.console.ask','0');let h=5381;for(const ch of 'relais:1234')h=((h<<5)+h+ch.charCodeAt(0))|0;localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(String(h)));}catch(e){}"%(json.dumps(N),json.dumps(N))
CUR="(function(){try{var c=window.epsCurrentClass&&epsCurrentClass();return c&&c.nom||''}catch(e){return 'ERR'}})()"
async def run(f,label):
  b0=await f.evaluate(CUR)
  has=await f.evaluate("!!document.getElementById('eps-clsb')&&getComputedStyle(document.getElementById('eps-clsb')).display!=='none'")
  if not has: print("❌",label,"pas de bouton classe"); KO.append(label); return
  await (f.click("[data-1c]") if await f.evaluate("!!document.querySelector('.eps-1b [data-1c]')") else f.click("#eps-clsb")); await f.wait_for_timeout(700)  # 07/12/2026 : barre unique, le nom de la classe ouvre le choix
  L=await f.evaluate("[].map.call(document.querySelectorAll('[data-ci]'),function(x){return x.textContent})")
  tgt=[i for i,t in enumerate(L) if ("TMELEC" in t) != ("TMELEC" in b0)]
  if not tgt: KO.append(label); print("❌",label,"liste",L,"avant",b0, "onglet cls?", await f.evaluate("(document.querySelector('.epst-nav button.on')||{}).textContent")); return
  await f.click('[data-ci="%d"]'%tgt[0]); await f.wait_for_timeout(1500)
  a=await f.evaluate(CUR); bt=await f.evaluate("document.getElementById('eps-clsb').textContent")
  (a and a!=b0) or KO.append(label); print("✅" if a and a!=b0 else "❌",label,b0,"→",a,"|",bt)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":1180,"height":820}); await c.add_init_script(SEED)
    for app in ["volley","badminton","danse","escalade","relais","basket","biathlon","handball","ultimate","step","crosstraining","acrosport"]:  # OrienRun : classe choisie au lancement de la course
      p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:150]))
      await p.goto(B+app+"/"); await p.wait_for_timeout(4500)
      await run(p.main_frame,app)
      if errs: print("   erreurs",errs[:2])
      await p.close()
    p=await c.new_page(); await p.goto(B+"console/#app:volley"); await p.wait_for_timeout(8000)
    f=[x for x in p.frames if "/volley/" in x.url][0]; await run(f,"console volley")
    await b.close()
asyncio.run(main()); srv.terminate(); print("KO :", KO or "aucun"); sys.exit(1 if KO else 0)
