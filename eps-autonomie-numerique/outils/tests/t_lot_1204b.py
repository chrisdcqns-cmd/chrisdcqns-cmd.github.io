# ⧉ séquence pour une autre classe · 🧰 matériel confié à un groupe · 👀 dans la barre · 🏟 scores · 🚶 évaluer en marchant · 🖨 conseil de classe / bilan élève · 📷 sans réseau (04/12/2026)
# python3 t_lot_1204b.py <racine du dépôt>
import asyncio,sys,subprocess,time,json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8846","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
NOMS=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
LST="localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:"+json.dumps(NOMS)+",u:1},c2:{id:'c2',nom:'1GT',el:['Zoé ANDRE'],u:1}},pend:{},since:0}));"
LEC="localStorage.setItem('eps.lecons.danse.v1',JSON.stringify({items:{L1:{id:'L1',titre:'Composer',num:'1',seq:'Danse',cls:['2GT6'],statut:'ok',u:1,mat:'1 plot par groupe',sits:[{t:'Le miroir',cons:'A guide',mat:'1 foulard pour 2'}]},L2:{id:'L2',titre:'Enchaîner',num:'2',seq:'Danse',cls:['2GT6'],statut:'ok',u:1,sits:[]}},pend:{}}));"
B="http://localhost:8846/eps-autonomie-numerique/"; K="eps.live.danse.v1"
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox"])
    t=await b.new_context(service_workers="block",viewport={"width":1280,"height":900}); await t.add_init_script("try{if(!sessionStorage.getItem('i')){sessionStorage.setItem('i','1');"+LST+LEC+"}localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
    p=await t.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:150])); p.on("dialog",lambda d:asyncio.ensure_future(d.accept()))
    await p.goto(B+"danse/?ouvrir=lec"); await p.wait_for_timeout(4500); await p.evaluate("EPSLC.open('lec')"); await p.wait_for_timeout(600)  # ?ouvrir=lec ouvre 🧭 Leçons depuis le 11/12/2026 : liste des fiches ouverte ici
    n=await p.locator("[data-sqdup]").count(); ok("⧉ bouton sur la séquence", n>=1, str(n))
    if n:
      await p.locator("[data-sqdup]").first.dispatch_event("click"); await p.wait_for_timeout(200)
      await p.locator("[data-sdc='1GT']").dispatch_event("click"); await p.wait_for_timeout(150)
      await p.locator("[data-sdok]").dispatch_event("click"); await p.wait_for_timeout(300)
      L=await p.evaluate("Object.values(JSON.parse(localStorage.getItem('eps.lecons.danse.v1')).items).filter(function(l){return l.seq==='Danse · 1GT'}).map(function(l){return [l.titre,l.cls]})")
      ok("copie à part pour 1GT (2 leçons)", len(L)==2 and all(x[1]==['1GT'] for x in L), json.dumps(L))
      await p.wait_for_timeout(500); jt=await p.evaluate("(document.getElementById('lc-jseq')||{}).innerText||''")
      ok("enchaîne sur 📚 Préparer toute la séquence de 1GT (05/12/2026)", "1GT" in jt and "Préparer toute la séquence" in jt, jt[:120])
      await p.evaluate("document.getElementById('lc-jseq')&&document.getElementById('lc-jseq').remove()")
    await p.evaluate("EPSLC.ctl.start('2GT6','L1')"); await p.wait_for_timeout(300)
    await p.evaluate("""(function(K){var V=JSON.parse(localStorage.getItem(K)),v=Object.values(V.items)[0];v.grp={g:[['Lina MARTIN','Noah PETIT'],['Emma DURAND','Hugo LEROY']]};v.u=Date.now()+5;localStorage.setItem(K,JSON.stringify(V))})('%s')"""%K)
    await p.evaluate("window.epsLiveScores=function(){return [{ter:2,a:'Les Bleus',b:'Les Rouges',sa:7,sb:4,live:true,t0:1}]}")
    await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4500)
    tx=await p.evaluate("document.body.innerText")
    ok("🧰 matériel de la situation dans la liste", "foulard" in tx, "")
    n=await p.locator("[data-matg]").count(); ok("🧰 confier à un groupe", n==2, str(n))
    if n:
      await p.locator("[data-matg='1']").first.dispatch_event("click"); await p.wait_for_timeout(300)
      m=await p.evaluate("(function(K){var v=Object.values(JSON.parse(localStorage.getItem(K)).items)[0];return v.msgs[v.msgs.length-1]})('%s')"%K)
      ok("liste envoyée au groupe 2 seulement", m and m.get('gi')==1 and "foulard" in m.get('t',''), json.dumps(m)[:200])
    ok("📷 Recevoir sans réseau dans la leçon", await p.locator("[data-offrx]").count()>=1)
    await p.evaluate("window.epsLiveScores=function(){return [{ter:2,a:'Les Bleus',b:'Les Rouges',sa:7,sb:4,live:true,t0:1}]}")
    await p.evaluate("EPSLC.ctl&&0"); await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(300)
    await p.add_init_script("window.epsLiveScores=function(){return [{ter:2,a:'Les Bleus',b:'Les Rouges',sa:7,sb:4,live:true,t0:1}]}")
    await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(4500)
    tx=await p.evaluate("document.body.innerText"); ok("🏟 scores des terrains", "Les Bleus" in tx and "7 – 4" in tx, "")
    if await p.locator("[data-scfull]").count():
      await p.locator("[data-scfull]").first.dispatch_event("click"); await p.wait_for_timeout(400)
      ok("🏟 plein écran", "scores en direct" in await p.evaluate("document.body.innerText"))
      await p.evaluate("[].forEach.call(document.querySelectorAll('div'),function(d){if(/scores en direct/.test(d.innerText)&&getComputedStyle(d).position==='fixed')d.remove()})")
    lb=await p.evaluate("EPSLC.liveBar('2GT6')"); ok("👀 Regardez-moi dans la barre de la leçon", "Regardez-moi" in lb)
    # 🚶 évaluer en marchant
    await p.evaluate("EPSLC.lancer?0:0"); await p.goto(B+"danse/?ouvrir=live&cls=2GT6"); await p.wait_for_timeout(3000)
    await p.evaluate("EPST&&EPST.cur&&EPST.cur.go&&0")
    has=await p.evaluate("typeof EPSLC.open")
    await p.evaluate("EPSLC.open && EPSLC.open('leval')"); await p.wait_for_timeout(800)
    n=await p.locator("[data-walk]").count()
    if not n:
      await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),function(x){return /Évaluer la leçon/.test(x.textContent)})[0];if(b)b.click()})()"); await p.wait_for_timeout(800); n=await p.locator("[data-walk]").count()
    ok("🚶 bouton Évaluer en marchant", n>=1, str(n))
    if n:
      await p.locator("[data-walk]").first.dispatch_event("click"); await p.wait_for_timeout(300)
      for q in "pstm": await p.locator("[data-wd='%s|3']"%q).dispatch_event("click"); await p.wait_for_timeout(150)
      await p.wait_for_timeout(1200)
      st=await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.leceval.danse.v1')||'{\"items\":{}}');var r=Object.values(V.items)[0];return r?JSON.stringify(r.el):''})()")
      ok("🚶 quatre critères posés (4e : moteur, 11/12/2026) pour le 1er élève", st.count('"p"')==1 and '"t"' in st, st[:120])
      nm=await p.evaluate("(function(){var d=[].filter.call(document.querySelectorAll('div'),function(x){return getComputedStyle(x).position==='fixed'&&/Précédent/.test(x.innerText)})[0];return d?d.innerText:''})()")
      ok("🚶 passage tout seul à l'élève suivant", "2 /" in nm, nm[:60])
    # 🖨 conseil / bilan
    await p.evaluate("EPSD.conseil('2GT6')"); await p.wait_for_timeout(500)
    cs=await p.evaluate("(function(){var f=[].slice.call(document.querySelectorAll('iframe')).pop();return f?f.srcdoc:''})()")
    ok("🖨 conseil de classe", "Conseil de classe" in cs and "Lina MARTIN" in cs and "Appréciation" in cs, cs[:80])
    await p.evaluate("document.querySelectorAll('.epsd-ov').forEach(function(o){o.remove()})")
    await p.evaluate("EPSD.bilanSeq('2GT6')"); await p.wait_for_timeout(1500)
    bs=await p.evaluate("(function(){var f=[].slice.call(document.querySelectorAll('iframe')).pop();return f?f.srcdoc:''})()")
    ok("🖨 bilans de fin de séquence (une page par élève)", bs.count('class="pg"')==4 and "Mon objectif" in bs, str(bs.count('class="pg"')))
    # 📷 sans réseau : paquet → lecture → import
    pk=await p.evaluate("""(async function(){var O=EPSD._off;var d=[{k:'eps.lecres.danse.v1',i:[{id:'x1',cls:'2GT6',ek:'lina martin',r:{'L1:s0':2},u:Date.now()+999}]}];var t=await O.pack({v:1,d:d});var P=await O.unpack(t);return O.imp(P)})()""")
    ok("📷 paquet compressé, relu et importé (en attente d'envoi)", pk==1, str(pk))
    pend=await p.evaluate("JSON.parse(localStorage.getItem('eps.lecres.danse.v1')).pend.x1>0"); ok("📷 importé = en attente d'envoi", pend)
    await p.evaluate("EPSD.offShow()"); await p.wait_for_timeout(800)
    ok("📷 QR codes affichés", await p.evaluate("!!document.getElementById('offcv')"))
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
for n,c,d in R: print(("OK  " if c else "ÉCHEC ")+n+("  ["+d+"]" if d and not c else ""))
for e in E: print("ERREUR",e)
print("%d/%d"%(sum(1 for r in R if r[1]),len(R)))
