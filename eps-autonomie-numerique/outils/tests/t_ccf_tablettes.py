# 📡 CCF du jour, tablettes réelles (13/12/2026, demande de l'enseignant : « vérifie que tout est accessible, même hors ligne, et que tout communique bien entre les tablettes ») :
#   tablette de l'enseignant → faux script → tablette élève (classe réunie TPRO, cordées, 1 tablette pour 2 cordées, « Grimpes seulement », voies tirées),
#   grimpe notée sur la tablette élève → Suivi de l'enseignant ; puis hors ligne (service worker) : le CCF s'ouvre, la grimpe notée hors ligne part au retour du réseau.
# python3 t_ccf_tablettes.py <racine du dépôt>      (élèves aux noms inventés, faux script local, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, datetime, urllib.request
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8868", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8868/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
d0 = datetime.date.today(); lun = d0 - datetime.timedelta(days=d0.weekday()); W = [(lun + datetime.timedelta(days=7 * i)).isoformat() for i in range(-1, 3)]
dem = d0 + datetime.timedelta(days=1); wk = W.index((dem - datetime.timedelta(days=dem.weekday())).isoformat())
EDT = {"data": {"T": [["Moi"]], "w": W, "acts": ["Escalade"], "vac": [], "fer": [], "R": [[dem.weekday(), 8, 10, 0, "TPRO", "H", ",".join(["0"] * wk + ["c"] + [""] * (len(W) - wk - 1))]]}, "u": 1}
EL = ["Alice AZERTY", "Bruno BERNARD", "Chloé CARON", "David DUPONT", "Emma ESTEVE", "Farid FAURE", "Gaëlle GIRARD", "Hugo HENRY"]
LISTS = {"items": {"lst|TMELEC": {"id": "lst|TMELEC", "nom": "TMELEC", "el": EL, "ts": 1}, "lst|TTBMA": {"id": "lst|TTBMA", "nom": "TTBMA", "el": ["Inès IVARS", "Jules JOLY"], "ts": 1}}, "pend": {}}
MUR = [[["Blanc", "6a"], ["Jaune", "5b"]], [["Noir", "6a"], ["Rouge", "6a"]], [["Jaune", "6c+"], ["Orange", "5c+"], ["Vert", "5c"]]]
GH = {"items": {"escalade|tmelec|2026-12-10|jour": {"id": "a", "app": "escalade", "cls": "TMELEC", "day": "2026-12-10", "at": 2, "g": [["Alice AZERTY", "Bruno BERNARD", "Inès IVARS"], ["Chloé CARON", "David DUPONT", "Jules JOLY"]]},
                "escalade|ttbma|2026-12-10|jour": {"id": "b", "app": "escalade", "cls": "TTBMA", "day": "2026-12-10", "at": 3, "g": [["Emma ESTEVE", "Farid FAURE", "Gaëlle GIRARD", "Hugo HENRY"]]}}, "pend": {}, "since": 0}
ESCR = [{"cl": "TMELEC", "el": "Alice", "d": "6a", "h": 9}, {"cl": "TTBMA", "el": "Inès", "d": "6a", "h": 9}, {"cl": "TMELEC", "el": "Emma", "d": "5c+", "h": 9}, {"cl": "TMELEC", "el": "Chloé", "d": "5c", "h": 9}]
SEED = "try{localStorage.setItem('eps.share.v1',JSON.stringify({url:'" + G + "',key:'CLE'}));if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1'," + json.dumps(json.dumps(LISTS)) + ");"
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
async def wait(p, js, n=30, key="eps.ccf.v1"):
    for i in range(n):
        try:
            if await p.evaluate(js): return True
        except Exception: pass
        try: await p.evaluate("(k)=>{try{EPSD.syncOne(k)}catch(e){}}", key)
        except Exception: pass
        await p.wait_for_timeout(2000)
    return False
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        urllib.request.urlopen("http://127.0.0.1:8899/ctl?reset=1&fail=0&old=0&nochk=0").read()
        cp = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await cp.add_init_script(SEED + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}")
        ce = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await ce.add_init_script(SEED + "localStorage.setItem('eps.teach.until','0');}catch(e){}")
        errs = []
        p = await cp.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append("prof: " + str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(1500)
        await p.evaluate("""([E,M,GH,R])=>{localStorage.setItem('eps.edt.v1',JSON.stringify(E));localStorage.setItem('eps.edt.moi','Moi');localStorage.setItem('escalade.w',JSON.stringify(M));localStorage.setItem('eps.grphist.v1',JSON.stringify(GH));localStorage.setItem('escalade.r',JSON.stringify(R))}""", [EDT, MUR, GH, ESCR])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("EPSD.edtAlias.set('TPRO',['TMELEC','TTBMA']);go('cls')"); await p.wait_for_timeout(500)
        await p.evaluate("cgMake()"); await p.wait_for_timeout(400)
        await p.evaluate("eqFromEsc();tpcSet(2);pjSet(1);sesPut('esc',T.cls,S=>{S.open=true;S.tirQui='prof';(S.eq||[]).forEach(t=>t.voies=1)})"); await p.wait_for_timeout(400)
        await p.evaluate("escTirAll()"); await p.wait_for_timeout(500)
        gid = await p.evaluate("T.cls"); tids = await p.evaluate("ses('esc',T.cls).eq.map(t=>t.id)")
        v0 = await p.evaluate("(t)=>(get('tm:esc:'+T.cls+':'+t)||{}).voies", tids[0])
        ok("tablette de l'enseignant : TPRO réunie, 3 cordées, 1 tablette pour 2, « Grimpes seulement », voies tirées", gid.startswith("cg|") and len(tids) == 3 and v0 and v0.get("A"), (gid, tids, v0))
        sent = await wait(p, "(()=>{const V=JSON.parse(localStorage.getItem('eps.ccf.v1')||'{}');return !Object.keys(V.pend||{}).length})()")
        ok("📤 tout est parti vers le script partagé", sent, await p.evaluate("Object.keys(JSON.parse(localStorage.getItem('eps.ccf.v1')||'{}').pend||{})"))
        e = await ce.new_page(); e.on("dialog", lambda d: asyncio.ensure_future(d.accept())); e.on("pageerror", lambda x: errs.append("élève: " + str(x)[:200]))
        await e.goto(B + "ccf/"); await e.wait_for_timeout(3000)
        got = await wait(e, "openClasses().some(o=>o.nom==='TPRO')")
        ok("📥 tablette élève : la classe TPRO ouverte arrive (avec ses cordées)", got, await e.evaluate("openClasses().map(o=>o.nom)"))
        await e.evaluate("(g)=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());E.cls=g;E.act='esc';E.team='';E.tab='eq';saveE();render()}", gid); await e.wait_for_timeout(500)
        tl = await e.evaluate("[].map.call(document.querySelectorAll('#m .tile b'),b=>b.innerText)")
        ok("tablette élève : « Tablette 1 · Cordée 1 + Cordée 2 » et « Tablette 2 · Cordée 3 »", tl[:2] == ["Tablette 1 · Cordée 1 + Cordée 2", "Tablette 2 · Cordée 3"], tl)
        await e.evaluate("document.querySelector('#m .tile').click()"); await e.wait_for_timeout(400)
        st = await e.evaluate("[[].map.call(document.querySelectorAll('.subt button'),b=>b.innerText.trim()),!!document.querySelector('.gc .zs'),document.getElementById('m').innerText.includes('Corde')]")
        ok("« Grimpes seulement » : onglets « 1 · Grimpes / 2 · Score », annonce dans le passage, voies tirées affichées", st[0] == ["1 · Grimpes", "2 · Score"] and st[1] and st[2], st)
        await e.evaluate("escP(0,p=>{p.voie='A';p.zone=2;p.dg=4});(()=>{const k=PX.t.el;escP(0,p=>{p.asr=k[1];p.cas=k[2]})})()"); await e.wait_for_timeout(300)
        await e.evaluate("escDone(0)"); await e.wait_for_timeout(300)
        sent2 = await wait(e, "(()=>{const V=JSON.parse(localStorage.getItem('eps.ccf.v1')||'{}');return !Object.keys(V.pend||{}).length})()")
        ok("📤 la grimpe notée sur la tablette élève est partie", sent2)
        await p.evaluate("go('suivi')"); await p.wait_for_timeout(500)
        seen = await wait(p, "(()=>{render();return /fait/.test(document.getElementById('m').innerText)&&document.getElementById('m').innerText.includes('D4')})()")
        ok("📡 Suivi de l'enseignant : la grimpe d'Alice arrive (fait, D4)", seen, (await p.evaluate("document.getElementById('m').innerText"))[:500])
        await ce.close()
        # 📶 hors ligne : tablette avec le service worker, réseau coupé
        co = await b.new_context(viewport={"width": 1024, "height": 768}); await co.add_init_script(SEED + "localStorage.setItem('eps.teach.until','0');}catch(e){}")
        o = await co.new_page(); o.on("pageerror", lambda x: errs.append("hors ligne: " + str(x)[:200]))
        await o.goto(B); await o.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=25000)
        await o.goto(B + "ccf/"); await o.wait_for_timeout(3000)
        got = await wait(o, "openClasses().some(o=>o.nom==='TPRO')")
        await o.wait_for_timeout(2000)
        await co.set_offline(True)
        await o.goto(B + "ccf/", timeout=20000); await o.wait_for_timeout(2500)
        t = await o.evaluate("document.title+' '+document.body.innerText.slice(0,300)")
        ok("📶 hors ligne : le CCF s'ouvre depuis la copie de la tablette", "CCF" in t and "Pas de réseau" not in t and got, t[:200])
        await o.evaluate("(g)=>{document.querySelectorAll('.epsg').forEach(x=>x.remove());E.cls=g;E.act='esc';E.team=ses('esc',g).eq[2].id;E.tab='pra';saveE();render()}", gid); await o.wait_for_timeout(400)
        await o.evaluate("escP(0,p=>{p.voie='B';p.zone=1;p.dg=2});(()=>{const k=PX.t.el;escP(0,p=>{p.asr=k[1];p.cas=k[2]})})();escDone(0)"); await o.wait_for_timeout(400)
        pend = await o.evaluate("Object.keys(JSON.parse(localStorage.getItem('eps.ccf.v1')||'{}').pend||{}).length")
        ok("📶 hors ligne : la grimpe est notée et gardée sur la tablette", pend >= 1, pend)
        img = await o.evaluate("new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src='docs/esc-pro-1.webp'})")
        ok("📶 hors ligne : le protocole d'origine (pages) s'affiche", img > 100, img)
        await co.set_offline(False); await o.wait_for_timeout(500)
        sent3 = await wait(o, "(()=>{const V=JSON.parse(localStorage.getItem('eps.ccf.v1')||'{}');return !Object.keys(V.pend||{}).length})()")
        ok("📶 retour du réseau : la grimpe notée hors ligne part toute seule", sent3)
        seen2 = await wait(p, "(()=>{render();return document.getElementById('m').innerText.includes('D2')})()")
        ok("📡 … et arrive dans le Suivi de l'enseignant (Emma, D2)", seen2)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); gs.terminate()
    print("\n%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
