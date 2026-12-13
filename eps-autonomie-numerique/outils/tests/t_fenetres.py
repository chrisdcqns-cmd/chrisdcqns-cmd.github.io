# 🪟 Fenêtres toujours au-dessus de tout (02/12/2026, demande de l'enseignant : « si quelque chose s'affiche en pop-up, il est vraiment affiché
# au-dessus de tout », jamais sous une barre ni coupé). Mode « actions » : chaque onglet et chaque action de la barre ; mode « menus » : chaque
# entrée de « ⋯ Plus » et chaque carte des panneaux (Réglages, Bibliothèque, Classe). Toute fenêtre qui apparaît est sondée en 7 points.
# python3 t_fenetres.py <racine du dépôt> <appli> <port> <largeur>x<hauteur> [actions|menus]
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
if len(sys.argv)<5: print("outil appelé par t_fenetres_appli.py (usage ci-dessus) : rien à tester seul"); sys.exit(0)
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]; APP=sys.argv[2]; PORT=int(sys.argv[3]); VP=[int(x) for x in sys.argv[4].split("x")]; MODE=(sys.argv[5:] or ["actions"])[0]; TAG=sys.argv[4]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
SEED="try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"
SNAP="""(function(){var o=[];document.querySelectorAll('body *').forEach(function(e){var cs=getComputedStyle(e);if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)return;var r=e.getBoundingClientRect();if(r.width*r.height<innerWidth*innerHeight*.12)return;if(!e._aid)e._aid=Math.random().toString(36).slice(2);o.push(e._aid)});return o})()"""
CHK="""(function(old){var res=[];document.querySelectorAll('body *').forEach(function(e){var cs=getComputedStyle(e);if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.05)return;var r=e.getBoundingClientRect();if(r.width*r.height<innerWidth*innerHeight*.12)return;if(e._aid&&old.indexOf(e._aid)>=0)return;
  if(e.parentElement&&e.parentElement.closest&&(function(){for(var p=e.parentElement;p&&p!==document.body;p=p.parentElement){var c=getComputedStyle(p);if(c.position==='fixed')return true}return false})())return;
  var bad=[],x0=Math.max(r.left,0),x1=Math.min(r.right,innerWidth),y0=Math.max(r.top,0),y1=Math.min(r.bottom,innerHeight);
  [[.5,.5],[.1,.05],[.9,.05],[.5,.03],[.1,.95],[.9,.95],[.5,.97]].forEach(function(f){var x=x0+(x1-x0)*f[0],y=y0+(y1-y0)*f[1],h=document.elementFromPoint(x,y);if(h&&!e.contains(h)){var c=h.closest('.epst-nav,[data-eps-bar],header,.top,#eps-navend')||h;bad.push(Math.round(f[0]*100)+'%,'+Math.round(f[1]*100)+'% → '+((c.id?'#'+c.id:'')+(c.className&&typeof c.className=='string'?'.'+c.className.split(' ')[0]:'')||c.tagName))}});
  var cut=(r.top<-2||r.left<-2||r.right>innerWidth+2)?'coupé '+[Math.round(r.left),Math.round(r.top),Math.round(r.right)].join(','):'';
  if(bad.length||cut)res.push((e.id?'#'+e.id:'')+'.'+(typeof e.className=='string'?e.className.split(' ').slice(0,2).join('.'):'')+' z='+cs.zIndex+' '+cut+' '+bad.slice(0,3).join(' | '))});return res})"""
import re
def re_skip(l): return bool(re.search(r"Supprimer|Effacer|Quitter|Imprimer|Exporter|Télécharger|\.zip|\.pdf|Remettre en forme|Mettre en fiches|Proposer avec Claude|Copier",l))
LIST="""(function(){var L=[];[].forEach.call(document.querySelectorAll('.epst-panel .epst-card, .epst-panel button.epst-card'),function(b,i){if(b.offsetParent)L.push(['c',i,b.innerText.replace(/\\s+/g,' ').trim().slice(0,40)])});return L})()"""
async def main():
  out=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":VP[0],"height":VP[1]},has_touch=True,is_mobile=True); await c.add_init_script(SEED)
    async def fresh():
      p=await c.new_page(); p.on("dialog",lambda d: asyncio.ensure_future(d.dismiss()))
      await p.goto("http://localhost:%d/eps-autonomie-numerique/%s/"%(PORT,APP)); await p.wait_for_timeout(4500)
      await p.evaluate("(function(){try{window.epsSelectClass&&epsSelectClass('"+CL+"')}catch(e){}})()"); await p.wait_for_timeout(500); return p
    p=await fresh()
    tabs=await p.evaluate("[].filter.call(document.querySelectorAll('.epst-nav button'),function(b){return b.offsetParent&&b.dataset.t&&b.dataset.t!=='vue'}).map(function(b){return b.dataset.t})")
    await p.close()
    for t in tabs:
      p=await fresh(); old=await p.evaluate(SNAP)
      await p.click(".epst-nav [data-t='%s']"%t); await p.wait_for_timeout(1800)
      r=await p.evaluate(CHK+"(%s)"%json.dumps(old))
      for x in r: out.append("%s %s onglet %s : %s"%(APP,TAG,t,x))
      acts=await p.evaluate("[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent}).map(function(b){return b.innerText.replace(/\\s+/g,' ').trim()})")
      await p.close()
      for a in acts[:9]:
        if "Plus" in a: continue
        p=await fresh()
        try:
          await p.click(".epst-nav [data-t='%s']"%t); await p.wait_for_timeout(1500); old=await p.evaluate(SNAP)
          await p.evaluate("(function(a){var b=[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent&&b.innerText.replace(/\\s+/g,' ').trim()===a})[0];if(b)b.click()})(%s)"%json.dumps(a)); await p.wait_for_timeout(1800)
          r=await p.evaluate(CHK+"(%s)"%json.dumps(old))
          for x in r: out.append("%s %s %s → %s : %s"%(APP,TAG,t,a,x))
        except Exception as e: out.append("%s %s %s → %s : ERREUR %s"%(APP,TAG,t,a,str(e)[:100]))
        await p.close()
    await b.close()
  print("\n".join("❌ "+x for x in out) or "✅ %s %s (onglets et actions) : aucune fenêtre couverte ni coupée"%(APP,TAG)); return not out

async def main2():
  out=[]
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); c=await b.new_context(service_workers="block",viewport={"width":VP[0],"height":VP[1]},has_touch=True,is_mobile=True); await c.add_init_script(SEED)
    async def fresh():
      p=await c.new_page(); p.on("dialog",lambda d: asyncio.ensure_future(d.dismiss()))
      await p.goto("http://localhost:%d/eps-autonomie-numerique/%s/"%(PORT,APP)); await p.wait_for_timeout(4500)
      await p.evaluate("(function(){try{window.epsSelectClass&&epsSelectClass('"+CL+"')}catch(e){}})()"); await p.wait_for_timeout(400); return p
    p=await fresh()
    tabs=await p.evaluate("[].filter.call(document.querySelectorAll('.epst-nav button'),function(b){return b.offsetParent&&b.dataset.t&&b.dataset.t!=='vue'&&b.dataset.t!=='suivi'}).map(function(b){return b.dataset.t})")
    await p.close()
    for t in tabs:
      # entrées du menu Plus
      p=await fresh(); await p.click(".epst-nav [data-t='%s']"%t); await p.wait_for_timeout(1500)
      plus=await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent&&/Plus/.test(b.innerText)})[0];if(!b)return [];b.click();var m=document.querySelector('.epst-mn');return m?[].filter.call(m.querySelectorAll('button'),function(x){return x.offsetParent&&!/[☆★⠿]/.test(x.innerText.trim().slice(0,1))}).map(function(x){return x.innerText.replace(/\\s+/g,' ').trim()}):[]})()")
      cards=await p.evaluate(LIST); await p.close()
      for kind,items in (("plus",plus),("carte",[x[2] for x in cards])):
        for k,lab in enumerate(items[:14]):
          if not lab or re_skip(lab): continue
          p=await fresh()
          try:
            await p.click(".epst-nav [data-t='%s']"%t); await p.wait_for_timeout(1300); old=await p.evaluate(SNAP)
            if kind=="plus":
              await p.evaluate("(function(l){var b=[].filter.call(document.querySelectorAll('.epst-acts button'),function(b){return b.offsetParent&&/Plus/.test(b.innerText)})[0];b.click();var m=document.querySelector('.epst-mn');var x=[].filter.call(m.querySelectorAll('button'),function(x){return x.innerText.replace(/\\s+/g,' ').trim()===l})[0];if(x)x.click()})(%s)"%json.dumps(lab))
            else:
              await p.evaluate("(function(l){var x=[].filter.call(document.querySelectorAll('.epst-panel .epst-card'),function(b){return b.offsetParent&&b.innerText.replace(/\\s+/g,' ').trim().slice(0,40)===l})[0];if(x)x.click()})(%s)"%json.dumps(lab))
            await p.wait_for_timeout(1800)
            r=await p.evaluate(CHK+"(%s)"%json.dumps(old))
            for x in r: out.append("%s %s %s → %s %s : %s"%(APP,TAG,t,kind,lab,x))
          except Exception as e: out.append("%s %s %s → %s %s : ERREUR %s"%(APP,TAG,t,kind,lab,str(e)[:90]))
          await p.close()
    await b.close()
  print("\n".join("❌ "+x for x in out) or "✅ %s %s (menus Plus et cartes) : aucune fenêtre couverte ni coupée"%(APP,TAG)); return not out
try: r=asyncio.run(main() if MODE=='actions' else main2())
finally: srv.terminate()
sys.exit(0 if r else 1)
