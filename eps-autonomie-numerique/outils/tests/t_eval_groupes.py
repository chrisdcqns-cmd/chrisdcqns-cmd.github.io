# 📊 Évaluer la leçon (02/12/2026, remarques de l'enseignant) : élèves rangés par groupe avec le nom du groupe (Acrosport), tableau à l'échelle
# de l'écran (pas de glissement), classe de la leçon la plus récente en premier ; fenêtres d'Acrosport (📊 Tableau de bord) au-dessus des barres.
# python3 t_eval_groupes.py <racine du dépôt>   (faux script)
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8877","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; CL2="1GT TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Zoé BLANC"]
G={"g1":{"id":"g1","classe":CL,"name":"Les voltigeurs","members":["Noah PETIT","Hugo LEROY"],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[]},"sessions":[],"token":"tk"},
   "g2":{"id":"g2","classe":CL,"name":"Les pyramides","members":["Lina MARTIN","Emma DURAND"],"created":"2026-12-01T08:00:00Z","current":{"slots":[],"mats":[]},"sessions":[],"token":"tk"}}
now=int(time.time()*1000)
LIVE={"items":{"a":{"id":"a","cls":CL,"on":0,"st":now-3*864e5,"stopAt":now-3*864e5+3600e3},"b":{"id":"b","cls":CL2,"on":0,"st":now-40*864e5,"stopAt":now-40*864e5+3600e3}},"pend":{},"since":0}
SEED=("try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1},c2:{id:'c2',nom:'"+CL2+"',el:['Alix ROUX','Jade NOIR'],u:1}},pend:{},since:0}));"
 "localStorage.setItem('acro.groups.v1',JSON.stringify("+json.dumps(G)+"));localStorage.setItem('eps.live.acrosport.v1',JSON.stringify("+json.dumps(LIVE)+"));"
 "localStorage.setItem('eps.teach.until',String(Date.now()+3600e3));}catch(e){}")
async def faux(route):
    await route.fulfill(status=200,content_type="application/json",body=json.dumps({"ok":True,"groups":[],"classes":[CL],"students":[],"groupes":[]}),headers={"Access-Control-Allow-Origin":"*"})
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    for W,H in ((1920,919),(1280,800),(1024,768)):
      c=await b.new_context(service_workers="block",viewport={"width":W,"height":H}); await c.add_init_script(SEED); await c.route("**/script.google.com/**",faux)
      p=await c.new_page(); await p.goto("http://localhost:8877/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
      await p.evaluate("EPSLC.open('eval')"); await p.wait_for_timeout(1500)
      r=await p.evaluate("""()=>{const s=document.querySelector('#lc-ov select[data-cls], select[data-cls]');const opts=s?[...s.options].map(o=>o.value):[];
        const gh=[...document.querySelectorAll('.lc-gh')].map(t=>t.textContent.trim());const tb=document.querySelector('.lc-in table');const w=tb&&tb.parentElement;
        window.__dbg=(()=>{if(!tb)return null;const wr=w.getBoundingClientRect();return [tb.getBoundingClientRect().width,wr.width,[...tb.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>wr.right+0.5).slice(0,3).map(e=>e.tagName+'.'+(e.className||'')+' '+Math.round(e.getBoundingClientRect().right-wr.right)+' '+(e.getAttribute('data-k')?'':e.textContent.slice(0,15)))]})();const rows=[...document.querySelectorAll('.lc-in table tr')].map(t=>t.textContent.trim().slice(0,20));
        return {dbg:window.__dbg,opts,sel:s&&s.value,gh,ov:w?[w.scrollWidth,w.clientWidth]:null,rows}}""")
      if W==1920:
        ok("classe de la leçon la plus récente en premier et choisie", r["opts"][:1]==[CL] and r["sel"]==CL, r["opts"])
        ok("groupes avec leur nom (et Sans groupe)", any("Les voltigeurs" in g for g in r["gh"]) and any("Les pyramides" in g for g in r["gh"]) and any("Sans groupe" in g for g in r["gh"]), r["gh"])
        rw=r["rows"]; iv=[i for i,x in enumerate(rw) if "Les voltigeurs" in x][0]
        ok("les élèves du groupe sont sous son nom", "Noah" in rw[iv+1] or "Hugo" in rw[iv+1], rw)
        await p.screenshot(path="/tmp/evg_1920.png")
      ok(f"{W}×{H} : tableau à l'échelle (pas de glissement)", r["ov"] and r["ov"][0]<=r["ov"][1]+1, [r["ov"],r["dbg"]])
      # 📊 Tableau de bord d'Acrosport : au-dessus des barres
      await p.evaluate("EPSLC.close&&EPSLC.close()"); await p.wait_for_timeout(300)
      await p.evaluate("()=>{openModal('<div class=\"sheet\" style=\"max-width:1100px\"><button class=\"close\" data-close>×</button><h2>📊 Tableau de bord de la leçon</h2><p>'+'x '.repeat(900)+'</p></div>')}"); await p.wait_for_timeout(1500)
      t=await p.evaluate("""()=>{const m=document.querySelector('.modal .sheet');if(!m)return 'pas de fenêtre';const r=m.getBoundingClientRect();const x=r.left+r.width/2,y=Math.max(r.top+8,1)+70;const h=document.elementFromPoint(x,y);return m.contains(h)?'ok':'recouvert par '+(h.className||h.tagName)+' '+Math.round(y)}""")
      ok(f"{W}×{H} : 📊 Tableau de bord de la leçon au-dessus des barres", t=="ok", t)
      if W==1920: await p.screenshot(path="/tmp/evg_dash.png")
      await c.close()
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:400]) for o in out))
sys.exit(0 if all(o[1] for o in out) else 1)
