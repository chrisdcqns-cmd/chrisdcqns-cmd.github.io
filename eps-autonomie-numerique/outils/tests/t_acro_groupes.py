# 👥 Acrosport : la leçon reprend les groupes formés par les élèves, rien à former (08/12/2026). Faux script.
# python3 t_acro_groupes.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8879","--bind","127.0.0.1","--directory",sys.argv[1]],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
CL="2GT1 TEST"; NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY","Zoé ROUX"]; GR=[]
async def faux(route):
    a=json.loads(route.request.post_data or "{}").get("action"); r={"ok":True,"students":[],"groups":GR if a in("listGroups","teacherDashboard") else [],"observations":[]}
    if a=="listClasses": r["classes"]=[{"nom":CL,"pyramides":3,"reglages":{}}]
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(r),headers={"Access-Control-Allow-Origin":"*"})
out=[]
def ok(t,c,d=""): out.append((t,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"]); errs=[]; c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800})
    await c.add_init_script("if(!localStorage.seed){localStorage.seed=1;localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'"+CL+"',el:"+json.dumps(NOMS)+",u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+36e5));localStorage.setItem('acro.tpw','x')}")
    await c.route("**/script.google.com/**",faux); p=await c.new_page(); p.on("pageerror",lambda x:errs.append(str(x)[:250])); await p.goto("http://localhost:8879/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
    S=lambda n:p.screenshot(path="/tmp/gr_"+n+".png"); frais="Object.keys(acroGrpAsked).forEach(k=>delete acroGrpAsked[k]);epsLecGroupes('"+CL+"')"
    await p.evaluate("epsSelectClass('"+CL+"')"); await p.wait_for_timeout(600); await p.evaluate("window.__ppMore=true;EPSLC.open('prep')"); await p.wait_for_timeout(900)
    await p.evaluate("document.querySelector('[data-ppnew]').click()"); await p.wait_for_timeout(500); await p.evaluate("document.querySelector('[data-pps=\"4\"]').click()"); await p.wait_for_timeout(500)
    t=await p.inner_text(".pp-rw"); ok("préparation sans groupe : rien à former", "par les élèves" in t and "Rien à préparer" in t and "Groupes du jour" not in t and "à former" not in t, t[:400])
    ok("pas d'étape Salle / terrains, 6 étapes numérotées de 1 à 6", await p.evaluate("[...document.querySelectorAll('.pp-hs b')].map(x=>x.textContent[0]).join('')")=="123456" and "Salle" not in await p.inner_text(".pp-hs"))
    # programmer
    pr="(Object.values(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items)[0].prog||[]).map(x=>x.c+'|'+new Date(x.at).toLocaleDateString('fr-CA')).join()"
    dem=await p.evaluate("new Date(Date.now()+864e5).toLocaleDateString('fr-CA')"); await p.click("[data-ppd='"+dem+"']"); await p.wait_for_timeout(500); await S("0")
    ok("programmée demain d'un appui", await p.evaluate(pr)==CL+"|"+dem and "Prête" in await p.inner_text(".pp-lt"), await p.evaluate(pr))
    d2=await p.evaluate("new Date(Date.now()+9*864e5).toLocaleDateString('fr-CA')"); await p.fill("[data-ppdi]",d2); await p.evaluate("document.querySelector('[data-ppdi]')&&document.querySelector('[data-ppdi]').value&&document.querySelector('[data-ppdi]').dispatchEvent(new Event('change'))"); await p.wait_for_timeout(500); ok("autre date : déplacée, pas doublée", await p.evaluate(pr)==CL+"|"+d2, await p.evaluate(pr))
    await p.click("[data-ppd='']"); await p.wait_for_timeout(400); ok("date retirée", await p.evaluate(pr)=="")
    # aucun saut : position lue dès la fin de l'appui, sans attendre
    await p.evaluate("document.querySelector('[data-pps=\"7\"]').click()"); await p.wait_for_timeout(400)
    r=await p.evaluate("(()=>{const b=document.querySelector('.lc-ov .lc-body');b.scrollTop=250;const a=b.scrollTop;document.querySelector('[data-ppon$=\"|0\"]').click();return [a,document.querySelector('.lc-ov .lc-body').scrollTop]})()"); ok("un appui ne fait pas sauter la page", r[0]>50 and abs(r[0]-r[1])<3, r)
    await p.evaluate("document.querySelector('[data-pps=\"4\"]').click()"); await p.wait_for_timeout(300)
    GR.extend([{"nom":"Les Tigres","membres":"Lina MARTIN, Noah PETIT","key":"a","slots":[]},{"nom":"Les Aigles","membres":"Emma DURAND, Hugo LEROY","key":"b","slots":[]}])
    await p.evaluate("document.activeElement.blur();"+frais); await p.wait_for_timeout(900); await S("1"); t=await p.inner_text(".pp-rw"); ok("groupes des élèves affichés tout seuls", "2 groupes des élèves" in t and "Les Tigres" in t, t[:400])
    await p.evaluate("EPSLC.jour.lancer('"+CL+"')"); await p.wait_for_timeout(700); await S("2"); t=await p.inner_text("body"); ok("lancement : groupes des élèves, pas d'autres groupes à former", "Groupes formés par les élèves" in t and "Former d'autres groupes" not in t)
    id_=await p.evaluate("Object.keys(JSON.parse(localStorage['eps.lecons.acrosport.v1']).items)[0]"); await p.evaluate("document.querySelectorAll('[data-x]').forEach(x=>x.click());EPSLC.ctl.start('"+CL+"','"+id_+"')"); await p.wait_for_timeout(2500)
    lv="Object.values(JSON.parse(localStorage['eps.live.acrosport.v1']).items).find(v=>v.on).grp"
    ok("leçon lancée : groupes repris avec leur nom", await p.evaluate("(g=>g.nm.join()+'|'+g.g[1].join())("+lv+")")=="Les Aigles,Les Tigres|Lina MARTIN,Noah PETIT", await p.evaluate(lv))
    GR.append({"nom":"Solo","membres":"Zoé ROUX","key":"c","slots":[]}); await p.evaluate(frais); await p.wait_for_timeout(900); ok("groupe formé pendant la leçon : ajouté", await p.evaluate(lv+".nm.length")==3)
    await p.evaluate("[...document.querySelectorAll('[data-eps-ph]')].find(x=>/Appel/.test(x.textContent)).click()"); await p.wait_for_timeout(1200); await S("3")
    v=await p.evaluate("[...document.querySelectorAll('.lc-ov')].filter(x=>x.offsetParent||getComputedStyle(x).display!=='none').map(x=>x.innerText).join(' ')"); ok("Suivi, Appel et groupes : rien à former", "Groupes des élèves" in v and "Former les groupes" not in v and "Groupes du jour" not in v.replace("Attribue les tablettes aux groupes dans « Groupes du jour »",""), v[:600])
    T="(()=>{const e=document.elementFromPoint(640,420);return e.closest('.modal')?'tableau':e.closest('.lc-ov')?'etape':'autre'})()"
    async def bt(x,q="[data-eps-ph]"):
        L=await p.evaluate("[...document.querySelectorAll('"+q+"')].filter(b=>b.innerText.trim().endsWith('"+x+"')).map(b=>{const r=b.getBoundingClientRect(),X=r.x+r.width/2,Y=r.y+r.height/2,e=document.elementFromPoint(X,Y);return [X,Y,!!e&&b.contains(e)]}).filter(z=>z[2])")
        if not L: return "intouchable"
        await p.mouse.click(L[0][0],L[0][1]); await p.wait_for_timeout(900); return await p.evaluate(T)
    R=[await bt(x) for x in ("En direct","Installation","Situations","Passages","Fin de leçon","En direct")]; await S("4"); ok("Suivi : chaque étape s'ouvre devant, En direct revient au tableau de bord", R==["tableau"]+["etape"]*4+["tableau"], R)
    ok("retour au tableau de bord : « En direct » allumé", "En direct" in await p.evaluate("document.querySelector('#dCalls [data-eps-ph][aria-selected=true]').innerText"))
    R=[await bt("Leçon",".eps-1b button"),await p.evaluate("!!document.getElementById('dBody')"),await bt("Suivi",".eps-1b button")]; ok("barre du haut utilisable depuis le Suivi", R==["etape",False,"tableau"], R)
    await b.close()
  print("\n".join(("✅ " if o[1] else "❌ ")+o[0]+("" if o[1] else "  → "+str(o[2])[:600]) for o in out)); print("erreurs de page :",errs or "aucune"); return all(o[1] for o in out) and not errs
try: r=asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
