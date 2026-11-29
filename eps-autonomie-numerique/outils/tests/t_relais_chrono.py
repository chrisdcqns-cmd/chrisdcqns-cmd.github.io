# Relais : ⏱ Chrono de relais (29/11/2026) : décompte (plot atteint), départ · arrivée, temps et vitesses par zone, maîtrise de la transmission,
# lieu de la transmission, enregistrement comme course (et annulation), paramètres, cible.
import asyncio,sys,subprocess,time
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; PORT=8879; SHOT=sys.argv[2] if len(sys.argv)>2 else ""
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)
B="http://localhost:%d/eps-autonomie-numerique/"%PORT
TEACH="try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}"
ok=True
def chk(c,m):
    global ok; print(("OK  " if c else "ÉCHEC ")+m,flush=True); ok=ok and bool(c)
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch(args=["--no-sandbox","--disable-dev-shm-usage"])
    c=await b.new_context(service_workers="block",viewport={"width":1280,"height":800}); await c.add_init_script(TEACH)
    p=await c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:300]))
    await p.goto(B); await p.wait_for_timeout(2500); await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(2500)
    await p.goto(B+"relais/"); await p.wait_for_timeout(4000)
    await p.evaluate("""(()=>{const C=DATA.classes[0];DATA.cur=C.id;C.eleves.forEach((e,i)=>{e.ma=19+i%4;e.ml=22+i%3});C.lecons=[{id:'lj',date:todayISO(),cfg:JSON.parse(JSON.stringify(DEFCFG))}];C.courses=[];DATA.lecon='lj';
      DATA.dispo=Object.assign(JSON.parse(JSON.stringify(DISPO_DEF)),{T:3,zs:4,z10:6,z100:8,ze:10});persist()})()""")
    await p.evaluate("relaisChrono()"); await p.wait_for_timeout(600)
    chk(await p.evaluate("document.querySelector('#chr').classList.contains('on')"),"le chrono s'ouvre")
    await p.evaluate("document.querySelector('[data-chm=dec]').click()"); await p.wait_for_timeout(300)
    if SHOT: await p.screenshot(path=SHOT+"chr_idle.png")
    big="document.querySelector('#chr [data-ch=big]').click()"
    await p.evaluate(big); await p.wait_for_timeout(800)
    await p.evaluate(big); await p.wait_for_timeout(1000)
    if SHOT: await p.screenshot(path=SHOT+"chr_run.png")
    await p.evaluate(big); await p.wait_for_timeout(1700)
    chk(await p.evaluate("CH.st")=="plot","décompte terminé : choix du plot atteint")
    if SHOT: await p.screenshot(path=SHOT+"chr_plot.png")
    await p.evaluate("document.querySelector('#chr [data-chp=\"20\"]').click()"); await p.wait_for_timeout(400)
    r=await p.evaluate("(()=>{const R=chRes();return [R.vm,R.v1,R.vz,R.v2,R.lv,R.dTot]})()")
    chk(abs(r[0]-20)<0.01,"vitesse moyenne = plot atteint (20 km/h) : "+str(r[0]))
    chk(all(x is not None and x>0 for x in r[1:4]),"vitesses en Zone 1, transmission, Zone 2 : "+str(r[1:4]))
    chk(r[4]>=0,"niveau de maîtrise de la transmission calculé ("+str(r[4])+")")
    await p.evaluate("document.querySelector('#chr [data-chl=\"Zone 3\"]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("CH.lieu")=="Zone 3","lieu de la transmission noté (Zone 3 = 100)")
    if SHOT: await p.screenshot(path=SHOT+"chr_done.png")
    # enregistrement : sans binôme → choix des coureurs puis enregistrement
    await p.evaluate("document.querySelector('#chr [data-ch=save]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("document.querySelector('#chr-pan').classList.contains('on')"),"sans binôme : choix des coureurs demandé")
    if SHOT: await p.screenshot(path=SHOT+"chr_who.png")
    await p.evaluate("document.querySelectorAll('#chr [data-chw]:not([disabled])')[0].click()"); await p.wait_for_timeout(200)
    await p.evaluate("document.querySelectorAll('#chr [data-chw]:not([disabled])')[1].click()"); await p.wait_for_timeout(500)
    co=await p.evaluate("CL().courses.slice(-1)[0]||null")
    chk(co and co["lid"]=="lj" and abs(co["realise"]-20)<0.01 and co["zone"]=="Zone 3" and co["chr"]["m"]=="dec" and abs(co["ecart"]-round(20-co["cible"],1))<0.01,"course enregistrée dans la leçon du jour (vitesse, écart à la cible, zone, détail du chrono)")
    chk(await p.evaluate("zK(CL().courses.slice(-1)[0].zone)")=="Zone 100","la zone est lue comme Zone 100 par l'évaluation")
    await p.evaluate("document.querySelector('#chr [data-ch=undo]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("CL().courses.length")==0,"↩ Annuler l'enregistrement retire la course")
    await p.evaluate("document.querySelector('#chr [data-ch=new]').click()"); await p.wait_for_timeout(300)
    # mode départ · arrivée
    await p.evaluate("document.querySelector('[data-chm=cla]').click()"); await p.wait_for_timeout(300)
    tot=await p.evaluate("chD().tot")
    await p.evaluate(big); await p.wait_for_timeout(500); await p.evaluate(big); await p.wait_for_timeout(500); await p.evaluate(big); await p.wait_for_timeout(500); await p.evaluate(big); await p.wait_for_timeout(300)
    r=await p.evaluate("(()=>{const R=chRes();return [CH.st,R.vm,R.tTot,R.t1,R.tz,R.t2]})()")
    chk(r[0]=="done" and abs(r[1]-tot/r[2]*3.6)<0.01 and abs(r[3]+r[4]+r[5]-r[2])<0.01,"départ · arrivée : temps par zone et vitesse moyenne ("+str(round(r[1],2))+" km/h sur "+str(tot)+" m)")
    if SHOT: await p.screenshot(path=SHOT+"chr_cla.png")
    # paramètres
    await p.evaluate("document.querySelector('#chr [data-ch=new]').click()"); await p.wait_for_timeout(200)
    await p.evaluate("document.querySelector('#chr [data-ch=cfg]').click()"); await p.wait_for_timeout(500)
    chk(await p.evaluate("document.querySelector('#chr-card').innerText.includes('Paramètres du chrono')"),"⚙ Paramètres ouverts (mode enseignant)")
    await p.evaluate("document.querySelector('#chr [data-chs=chr_z2][data-d=\"1\"]').click()"); await p.wait_for_timeout(200)
    chk(abs(await p.evaluate("chD().tot")-(tot+1))<0.01,"Zone 2 réglée (+1 m)")
    await p.evaluate("document.querySelector('#chr [data-chsl=\"0\"][data-d=\"0.5\"]').click()"); await p.wait_for_timeout(200)
    chk(await p.evaluate("EPSP.get('chr_seuils',[])[0]")=="1.5","seuil de très bonne maîtrise réglé (1,5)")
    if SHOT: await p.screenshot(path=SHOT+"chr_cfg.png")
    # le dispositif se règle depuis le chrono, et l'écran suit le dispositif
    z0=await p.evaluate("DSP().zs")
    await p.evaluate("document.querySelector('#chr [data-chd=zs][data-d=\"1\"]').click()"); await p.wait_for_timeout(300)
    chk(abs(await p.evaluate("DSP().zs")-(z0+1))<0.01 and abs(await p.evaluate("(EPSP.get('dispositif',null)||{}).zs")-(z0+1))<0.01,"entrée de zone modifiée depuis le chrono : dispositif changé et partagé")
    await p.evaluate("(()=>{const d=clone(DSP());d.zs=30;d.z10=35;d.z100=40;d.ze=45;d.vMin=12;dspSave(d)})()"); await p.wait_for_timeout(300)
    await p.evaluate("document.querySelector('#chr [data-ch=pan0]').click();document.querySelector('[data-chm=dec]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("chD().z1")==30 and "30 m" in await p.evaluate("document.querySelector('#chr-track').textContent"),"dispositif modifié (zone à 30 m) : la piste du chrono suit")
    await p.evaluate("EPSP.set('chr_aff_anim',0);chDraw()"); await p.wait_for_timeout(200)
    chk(await p.evaluate("!document.querySelector('#chr-ra')"),"affichage réglable (coureurs masqués)")
    await p.evaluate("EPSP.set('chr_aff_anim',1);UNLOCK_UNTIL=0;localStorage.setItem('eps.teach.until','0');chDraw()"); await p.wait_for_timeout(200)
    chk(await p.evaluate("getComputedStyle(document.querySelector('#chr-cfgb')).visibility")=="hidden","⚙ Paramètres caché hors du mode enseignant")
    await p.evaluate("document.querySelector('#chr-cfgb').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("!document.querySelector('#chr-pan').classList.contains('on')"),"⚙ Paramètres inaccessible hors du mode enseignant")
    await p.evaluate("UNLOCK_UNTIL=Date.now()+6e5;localStorage.setItem('eps.teach.until',String(Date.now()+6e5));document.querySelector('[data-chm=cla]').click()"); await p.wait_for_timeout(300)
    await p.evaluate("chPanel('')"); await p.wait_for_timeout(200)
    # cible
    await p.evaluate("document.querySelector('#chr [data-ch=tgt]').click()"); await p.wait_for_timeout(200)
    await p.evaluate("document.querySelector('#chr [data-cht=v][data-d=\"1\"]').click();document.querySelector('#chr [data-ch=tgtok]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("!!chCible()") and "km/h" in await p.evaluate("document.querySelector('#chr-cmp').innerText"),"cible saisie et affichée pour la comparaison")
    for vp in [(1024,768),(390,844)]:
      await p.set_viewport_size({"width":vp[0],"height":vp[1]}); await p.wait_for_timeout(300)
      chk(await p.evaluate("document.querySelector('#chr').scrollWidth<=innerWidth+1"),"pas de débordement à %dx%d"%vp)
      if SHOT: await p.screenshot(path=SHOT+"chr_%d.png"%vp[0])
    await p.evaluate("document.querySelector('#chr [data-ch=close]').click()"); await p.wait_for_timeout(300)
    chk(await p.evaluate("!document.querySelector('#chr').classList.contains('on')"),"↩ Retour ferme le chrono")
    n=await p.evaluate("document.querySelectorAll('[data-chrono]').length"); chk(n>=3,"bouton ⏱ Chrono présent sur les écrans ("+str(n)+")")
    chk(not errs,"aucune erreur de page "+str(errs))
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("RÉSULTAT :", "tout est bon" if ok else "des échecs"); sys.exit(0 if ok else 1)
