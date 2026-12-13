# ⌂ Accueil et 🔓 Quitter toujours à l'écran en mode enseignant + zoom bloqué (02/12/2026, remarques de l'enseignant).
# Barre unique (07/12/2026) : ⌂ de la barre et ⋯ (où se trouve « Quitter le mode enseignant »).
# python3 t_barre_ens.py <racine du dépôt> [applis]
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8883", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND"]
APPS=sys.argv[2].split(",") if len(sys.argv)>2 else "escalade,relais,volley,badminton,danse,crosstraining,basket,handball,ultimate,biathlon,natation,tennistable,step,ccf,acrosport".split(",")
CHK="""(function(id){var e=document.documentElement.classList.contains('eps-1bar')?document.querySelector(id==='eps-home'?'[data-1home]':'[data-1more]'):document.getElementById(id);if(!e)return 'absent';if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return 'caché';var r=e.getBoundingClientRect();if(r.width<5)return 'caché';
 if(r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)return 'hors écran '+Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.right);
 var x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);if(!h||!(h===e||e.contains(h)))return 'recouvert par '+(h?(h.id||h.className||h.tagName):'?');return 'ok'})"""
async def run(teach, vp):
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport=vp,has_touch=True,is_mobile=True)
    seed="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));"+("localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));" if teach else "")+"}catch(e){}"
    await c.add_init_script(seed)
    for a in APPS:
      p=await c.new_page(); await p.goto("http://localhost:8883/eps-autonomie-numerique/"+a+"/"); await p.wait_for_timeout(5000)
      if not teach:
        try: await p.click(".epsg button:has-text(\"2GT1 TEST\")",timeout=1500); await p.wait_for_timeout(1500)
        except Exception: pass
      tabs=await p.evaluate("[].filter.call(document.querySelectorAll('.epst-nav button'),function(b){return b.offsetParent&&b.dataset.t}).map(function(b){return b.dataset.t})") if teach else [""]
      for t in tabs:
        if t:
          try: await p.click(".epst-nav [data-t='"+t+"']",timeout=2000); await p.wait_for_timeout(1800)
          except Exception as e: continue
        # page défilée comme le ferait le doigt : pas quand la page est figée (fenêtre posée sous les onglets, html en overflow:hidden)
        await p.evaluate("(function(){var h=document.documentElement;if(getComputedStyle(h).overflowY!=='hidden'&&getComputedStyle(document.body).overflowY!=='hidden')window.scrollTo(0,400)})()"); await p.wait_for_timeout(500)
        h=await p.evaluate(CHK+"('eps-home')"); q=await p.evaluate(CHK+"('eps-quitb')") if teach else "-"
        if h!="ok" or (teach and q!="ok"): BAD.append((str(vp["width"])+"x"+str(vp["height"]), a, t, h, q))
        z=await p.evaluate("[(document.querySelector('meta[name=viewport]')||{}).content||'', getComputedStyle(document.documentElement).touchAction]")
        if "user-scalable=no" not in z[0] or "pan" not in z[1]: ZB.append((a,z))
      await p.close()
    await b.close()
BAD=[]; ZB=[]
async def main():
  for teach in (True,):
    for vp in ({"width":1333,"height":800},{"width":800,"height":1333},{"width":600,"height":960}):
      await run(teach, vp)
try: asyncio.run(main())
finally: srv.terminate()
# Acrosport : son 📡 Suivi demande le mot de passe du script (pavé par-dessus) : écarté ici, testé par t_or_acro_suivi.py
BAD=[x for x in BAD if not (x[1]=="acrosport" and "epp" in (x[3]+x[4]))]
print("\n".join("❌ %s %s %s | accueil : %s | cadenas : %s"%x for x in BAD) or "✅ ⌂ Accueil et 🔓 Quitter visibles et touchables dans tous les onglets (3 tailles d'écran, page défilée)")
print("\n".join("❌ zoom possible : %s %s"%z for z in ZB) or "✅ zoom bloqué (viewport et touch-action) partout")
sys.exit(1 if BAD or ZB else 0)
