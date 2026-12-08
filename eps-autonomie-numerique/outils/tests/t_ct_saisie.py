# Cross-training, saisie sans clavier (30/11/2026) : champs nombre → sélecteur ctPick (choix rapide, − / +, pavé), listes → blocs ;
# 🔄 visible en mode enseignant (html.eps-teach). python3 t_ct_saisie.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8872","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
CL="TGT TEST"; NOMS=["Lina MARTIN","Noah PETIT"]
LISTE="if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"
PROF="try{"+LISTE+"localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
res=[]; E=[]
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    for (W,H,nm) in [(1280,800,"tab"),(390,844,"tel")]:
      c=await b.new_context(service_workers="block",viewport={"width":W,"height":H},has_touch=True,is_mobile=(nm=="tel")); await c.add_init_script(PROF)
      p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:300]))
      await p.goto("http://localhost:8872/eps-autonomie-numerique/crosstraining/"); await p.wait_for_timeout(3500)
      await p.add_style_tag(content=".lc-ov.epst-dock{display:none!important}"); await p.evaluate("S.lecon=wodEnLecon(WODS[0]);S.lecon.format='circuit';aller('lecon')"); await p.wait_for_timeout(400)
      info=await p.evaluate("(function(){var i=document.querySelector('[data-param=tours]');return {ro:i.readOnly, cls:i.className, n:document.querySelectorAll('input.ctpk-f').length}})()")
      res.append((nm+" : champs nombre sans clavier (lecture seule)", info["ro"] and info["n"]>=5))
      res.append((nm+" : 🔄 visible en mode enseignant", await p.evaluate("getComputedStyle(document.getElementById('eps-upd')).display!=='none'")))
      await p.locator('[data-param="recupTour"]').scroll_into_view_if_needed(); await p.locator('[data-param="recupTour"]').tap(); await p.wait_for_timeout(300)
      
      await p.locator('#ctPick [data-pkc="60"]').tap(); await p.wait_for_timeout(300)
      v=await p.evaluate("({dom:document.querySelector('[data-param=recupTour]').value, st:S.lecon.params.recupTour, ov:!!document.getElementById('ctPick')})"); res.append((nm+" : choix rapide 60 s → récup entre tours", v["st"]==60 and not v["ov"]))
      t0=await p.evaluate("+document.querySelector('[data-param=tours]').value")
      await p.locator('[data-param="tours"]').tap(); await p.wait_for_timeout(200)
      await p.locator('#ctPick [data-pkd="1"]').tap(); await p.locator('#ctPick [data-pkd="1"]').tap(); await p.locator('#ctPick [data-pk="ok"]').tap(); await p.wait_for_timeout(300)
      tv=await p.evaluate("+S.lecon.params.tours"); res.append((nm+" : + 1 deux fois puis Valider (%s → %s)"%(t0,tv), tv==t0+2))
      # pave on qte
      q=p.locator('input[data-qte]').first; await q.scroll_into_view_if_needed(); await q.tap(); await p.wait_for_timeout(200)
      await p.locator('#ctPick [data-pkm="1"]').tap(); await p.locator('#ctPick [data-pkp="1"]').tap(); await p.locator('#ctPick [data-pkp="8"]').tap()
      
      await p.locator('#ctPick [data-pk="ok"]').tap(); await p.wait_for_timeout(300)
      res.append((nm+" : pavé 1, 8 → 18 répétitions", await p.evaluate("S.lecon.items[0].qte")==18))
      # select: jour (prof) theme
      await p.evaluate("aller('jour')"); await p.wait_for_timeout(400)
      s=p.locator('select[data-fj="format"]'); await s.scroll_into_view_if_needed(); await s.tap(); await p.wait_for_timeout(300)
      
      opened=await p.locator("button:visible",has_text="E2MOM").count()>0
      await p.locator('#ctPick button:visible, .epsd-win button:visible, body > * button:visible').filter(has_text=__import__('re').compile('^\s*EMOM\s*$')).last.tap(); await p.wait_for_timeout(400)
      res.append((nm+" : liste en blocs, sans liste Android", opened and await p.evaluate("S.formJour.format")=="emom")); E.extend(errs)
      await c.close()
    await b.close()
  srv.terminate()
asyncio.run(main())
for t,o in res: print(("✓ " if o else "✗ ")+t)
print("erreurs de page : "+("; ".join(E) if E else "aucune"))
print(f"{len(res)} contrôles, {sum(1 for _,o in res if not o)} échec(s)")
