# 🏃 Relais dans l'espace de l'élève (02/01/2027) : publié par l'enseignant, lu sur le téléphone avec le code ; mêmes chiffres et mêmes phrases que dans l'appli Relais.
#   cd outils/tests ; python3 t_relais_espace.py <racine du dépôt> [image]
import sys, subprocess, time, json, urllib.parse, re
sys.dont_write_bytecode = True
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; PORT = 8897; G = "http://127.0.0.1:8899/exec"; B = f"http://localhost:{PORT}/eps-autonomie-numerique/"; R = []
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
def ok(n, c, d=""): R.append(bool(c)); print(("OK    " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:900]), flush=True)
SEED = """(()=>{const C=DATA.classes[0];DATA.cur=C.id;C.eleves.forEach((e,i)=>{e.ma=19+i%4;e.ml=22+i%3});C.groupes=[];C.lecons=[{id:'l0',date:'2026-12-25',cfg:clone(DEFCFG)},{id:'lj',date:todayISO(),cfg:clone(DEFCFG)}];C.courses=[];let n=0;
 const E=C.eleves,K='Recule ta prise de marque pour atteindre la zone 100',add=(a,b,pm,z,e,lid,cs)=>{const x=E[a],y=E[b],cb=(x.ma+y.ml)/2;C.courses.push({cid:uid('k'),lid,n:++n,i1:x.id,i2:y.id,p1:x.prenom,n1:x.nom,v1:x.ma,p2:y.prenom,n2:y.nom,v2:y.ml,cible:cb,ecart:e,realise:cb+e,zone:z,dep:'Debout',pm,pmd:pm+2,conseil:cs||null})};
 add(0,1,3,'Zone 1',-3,'l0');add(0,1,4,'Hors zone',-2,'l0',K);add(2,1,5,'Zone 2',0,'l0');add(1,0,6,'Zone 10',-1.5,'l0',K);add(0,1,5,'Zone 1',-2,'lj');add(3,1,6,'Zone 3',1,'lj');add(0,1,7,'Zone 10',0.5,'lj',K);persist();
 const e=E[1],d=document.createElement('div');d.innerHTML=epsCarnetApp(C.name,(e.prenom+' '+e.nom).trim());d.style.width='390px';document.body.appendChild(d);const D=d.querySelectorAll('details');const h=D[0].innerText||D[0].textContent;D[0].open=true;const t=D[0].innerText;D.forEach(x=>x.remove());return [(e.prenom+' '+e.nom).trim(),d.innerText,t]})()"""
nz = lambda s: re.sub(r"\s+", " ", s or "").strip()
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--no-sandbox"]); E = []
        c = b.new_context(service_workers="block", viewport=dict(width=1024, height=768)); c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}))}catch(e){}")
        p = c.new_page(); p.on("pageerror", lambda x: E.append("prof " + str(x)[:200])); p.on("dialog", lambda d: d.accept())
        p.goto(B); p.wait_for_timeout(2500); p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); p.wait_for_timeout(1200); p.goto(B + "relais/"); p.wait_for_timeout(3500); nom, app, histo = p.evaluate(SEED)
        p.goto(B + "espace/"); p.wait_for_timeout(2500); p.click("[data-c]"); p.click("#pub"); p.wait_for_timeout(12000); m = p.inner_text("#pm"); ok("publication", "Publié pour" in m, m)
        code = p.evaluate("n=>{var I=JSON.parse(localStorage['eps.codes.v1']).items;return Object.values(I).find(x=>x.n===n).c}", nom)
        c2 = b.new_context(service_workers="block", viewport=dict(width=390, height=844), device_scale_factor=2); q = c2.new_page(); q.on("pageerror", lambda x: E.append("élève " + str(x)[:200])); q.goto(B + "mon-bilan/#u=" + urllib.parse.quote(G, safe="")); q.wait_for_timeout(900)
        q.evaluate("v=>{document.getElementById('code').value=v}", code); q.click("#go"); q.wait_for_timeout(3500); q.get_by_text("Mes activités").first.click(); q.wait_for_timeout(300); q.get_by_text("Relais Vitesse").first.click(); q.wait_for_timeout(400)
        t = q.evaluate("(()=>{const d=document.querySelector('.rel').cloneNode(true);d.querySelector('details').remove();d.style.width='360px';document.body.appendChild(d);const t=d.innerText;d.remove();return t})()")
        ok("mêmes chiffres, mêmes phrases que dans l'appli", nz(t) == nz(app), (nz(t), nz(app)))
        if len(sys.argv) > 2: q.evaluate("document.querySelector('.rel').scrollIntoView()"); q.screenshot(path=sys.argv[2])
        q.click(".rel summary"); h = q.inner_text(".rel details"); ok("même historique des courses", nz(h) == nz(histo), (nz(h), nz(histo)))
        ok("aucun nom de famille d'un partenaire, rien qui dépasse, aucune erreur", "Démo" not in q.inner_text(".rel") and q.evaluate("document.documentElement.scrollWidth") <= 390 and not E, E); b.close()
finally: srv.terminate(); gs.terminate()
print(f"{sum(R)} ✓ · {len(R) - sum(R)} ✗"); sys.exit(0 if all(R) else 1)
