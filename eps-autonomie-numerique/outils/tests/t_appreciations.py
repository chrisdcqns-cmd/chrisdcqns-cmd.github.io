# 📝 Appréciations de bulletin reliées (01/12/2026, demande de l'enseignant) + carnet pleine largeur + absents + Danse retrouvée + CO Course :
#   - Suivi et compétences → 📝 Appréciations : ce qui a été fait par activité, saisie enregistrée et SYNCHRONISÉE (eps.bul.v1),
#     ✓ validée, reprise des anciennes appréciations de la tablette (eps.bulletin.v1), même texte dans 🎓 Conseil de classe ;
#   - deuxième appareil : les appréciations arrivent ;
#   - bouton des activités « 📝 Appréciations de bulletin ↗ » → referentiel/?ap=<classe> ;
#   - carnet : pas de défilement interne, toute la largeur, colonnes libres « ＋ » ; absent à l'appel d'un GROUPE affiché « abs. » ;
#   - Danse : un élève vide reçu d'un autre appareil ne remplace plus un élève évalué (et inversement) ; évaluation retrouvée dans le relevé ;
#   - CO Course : notes relevées pour le carnet et les appréciations.
# python3 t_appreciations.py <racine du dépôt>      (classe fictive, faux script local : rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, urllib.request
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8895", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
gs = subprocess.Popen([sys.executable, "-I", "mockgs.py"]); time.sleep(1.5)
B = "http://localhost:8895/eps-autonomie-numerique/"; G = "http://127.0.0.1:8899/exec"
def ctl(q=""): return json.loads(urllib.request.urlopen("http://127.0.0.1:8899/ctl?" + q).read())
INIT = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));sessionStorage.setItem('eps.console.ok','1');}catch(e){}"
CL = "DÉMO (fictive)"
PUT = """([k,id,it])=>{var V=JSON.parse(localStorage.getItem(k)||'null')||{items:{},pend:{},since:0};it.id=id;it.u=Date.now();V.items[id]=it;localStorage.setItem(k,JSON.stringify(V))}"""
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    ctl("reset=1&fail=0&old=0&nochk=0")
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        async def dev():
            c = await b.new_context(service_workers="block", viewport={"width": 1600, "height": 900}); await c.add_init_script(INIT)
            p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
            await p.goto(B); await p.wait_for_timeout(2200)
            await p.evaluate("(g)=>localStorage.setItem('eps.share.v1',JSON.stringify({url:g,key:'CLE'}))", G)
            await p.evaluate("(async()=>{var x=EPSD.demo.create();if(x&&x.then)await x})()"); await p.wait_for_timeout(1500)
            return p
        p = await dev()
        names = await p.evaluate("(cl)=>{var o=EPSL.items().filter(function(x){return x.nom===cl})[0];return EPSL.people(o).map(function(z){return z.full||((z.prenom||'')+' '+(z.nom||'')).trim()})}", CL)
        ok("classe fictive : élèves lus", len(names) >= 6, names)
        # notes de leçon sur le 1er trimestre, appel d'un GROUPE (autre nom que la classe), ancienne appréciation rangée sur la tablette
        el = {}; [el.__setitem__(n, {"p": (j % 3) + 1, "s": 2, "t": 2}) for j, n in enumerate(names) if j != 2]
        await p.evaluate(PUT, ["eps.leceval.acrosport.v1", CL + "|2026-11-20", {"cls": CL, "day": "2026-11-20", "el": el}])
        await p.evaluate(PUT, ["eps.appel.v1", "GROUPE TERM|2026-11-20", {"cls": "GROUPE TERM", "day": "2026-11-20", "abs": [names[2]]}])
        await p.evaluate("([cl,n])=>{localStorage.removeItem('eps.bul.mig');var B={};B[cl+'|1']={};B[cl+'|1'][n]={t:'Ancienne appréciation gardée sur la tablette.',ok:true};localStorage.setItem('eps.bulletin.v1',JSON.stringify(B))}", [CL, names[0]])
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(2600)
        # ---- carnet
        await p.click("[data-t=cn]"); await p.wait_for_timeout(300); await p.locator("[data-c]", has_text="fictive").first.click(); await p.wait_for_timeout(900)
        await p.click("[data-per='0']"); await p.wait_for_timeout(700)
        r = await p.evaluate("()=>{var tw=document.querySelector('.cn-tw'),T=document.querySelector('table.cn');return {cls:tw.className,cw:tw.clientWidth,sw:tw.scrollWidth,mh:getComputedStyle(tw).maxHeight,tb:Math.round(T.getBoundingClientRect().width),fill:document.querySelectorAll('thead .cnf').length}}")
        ok("carnet : toute la largeur, sans défilement interne " + str(r), "fit" in r["cls"] and r["sw"] <= r["cw"] + 1 and r["mh"] == "none" and abs(r["tb"] - r["cw"]) <= 2, r)
        ok("carnet : colonnes libres « ＋ »", r["fill"] >= 3, r)
        ab = await p.evaluate("(n)=>{var b=[].filter.call(document.querySelectorAll('td.cn-abs .cnb'),function(x){return (x.dataset.ce||x.dataset.cm||'').indexOf(EPSREF.nk(n))>0})[0];return b?b.textContent:null}", names[2])
        ok("absent à l'appel d'un groupe (autre nom que la classe) : « abs. » dans le carnet", ab == "abs.", ab)
        await p.locator("thead .cnf").first.click(); await p.wait_for_timeout(500)
        ok("＋ d'une colonne libre : fenêtre « Nouvelle colonne »", await p.locator("#cn").count() == 1 and await p.locator("#cdt").count() == 1)
        await p.evaluate("(function(){var x=document.querySelector('#ov [data-x]');if(x)x.click()})()"); await p.wait_for_timeout(300)
        # ---- 📝 Appréciations
        await p.click("[data-t=ap]"); await p.wait_for_timeout(900)
        if await p.locator("[data-app='0']").count(): await p.click("[data-app='0']"); await p.wait_for_timeout(700)
        k0 = await p.evaluate("(n)=>EPSREF.nk(n)", names[0]); k1 = await p.evaluate("(n)=>EPSREF.nk(n)", names[1])
        v0 = await p.evaluate("(k)=>{var t=document.querySelector('[data-apt=\"'+k+'\"]');return t?t.value:null}", k0)
        ok("ancienne appréciation de la tablette reprise (eps.bulletin.v1 → synchronisée)", v0 and "Ancienne appréciation" in v0, v0)
        fait = await p.evaluate("(k)=>{var t=document.querySelector('[data-apt=\"'+k+'\"]');var tr=t&&t.closest('tr');return tr?tr.querySelector('.ap-f').textContent:''}", k1)
        ok("ce qui a été fait : note de l'activité de la période", "Acrosport" in fait and "/20" in fait, fait)
        await p.locator(f"[data-apt='{k1}']").fill("Un bon trimestre. Engagement régulier et progrès visibles, à poursuivre.")
        await p.wait_for_timeout(900)
        st = await p.evaluate("()=>JSON.parse(localStorage.getItem('eps.bul.v1')||'{}')")
        it = [x for x in st.get("items", {}).values() if "Engagement régulier" in (x.get("t") or "")]
        ok("saisie enregistrée dans le magasin synchronisé (eps.bul.v1, en attente d'envoi)", it and it[0]["id"] in st.get("pend", {}), list(st.get("items", {}).keys())[:4])
        await p.locator(f"[data-apk='{k1}']").check(); await p.wait_for_timeout(500)
        st = await p.evaluate("()=>JSON.parse(localStorage.getItem('eps.bul.v1')||'{}')")
        ok("✓ validée enregistrée", any(x.get("ok") and "Engagement" in (x.get("t") or "") for x in st["items"].values()))
        await p.click("#aplo"); await p.wait_for_timeout(900)
        nAi = await p.evaluate("document.querySelectorAll('textarea.ap-ai').length")
        ok("⚡ Proposer sans Claude : propositions en jaune pour les élèves sans appréciation", nAi >= 3, nAi)
        TX = await p.evaluate("[].filter.call(document.querySelectorAll('textarea.ap-ai'),function(t){var r=t.closest('tr');return !(r&&/reprise/.test(r.textContent))}).map(function(t){return t.value})")
        for t in TX: print("   ⚡", len(t), t)
        bad = [t for t in TX if len(t) > 255 or any(ch.isdigit() for ch in t) or any(w in t for w in ["Acrosport", "Danse", "Volley", "escalade", "critère", "note"]) or not t.split(" ")[0] in ("Excellent", "Un", "Trimestre", "Semestre")]
        ok("⚡ règles des appréciations : courte, sans chiffre ni activité, début d'après le niveau", not bad, bad)
        ok("⚡ formules variées dans la classe", len(set(t.split(". ")[1] for t in TX if ". " in t)) == len([t for t in TX if ". " in t]), TX)
        # ---- 🎓 Conseil de classe : même texte
        await p.click("[data-t=cc]"); await p.wait_for_timeout(900)
        if await p.locator("[data-ccp='0']").count(): await p.click("[data-ccp='0']"); await p.wait_for_timeout(700)
        cc = await p.evaluate("(k)=>{var t=document.querySelector('[data-cck=\"'+k+'\"]');return t?t.value:null}", k1)
        ok("🎓 Conseil de classe : même appréciation", cc and "Engagement régulier" in cc, cc)
        ok("🎓 bouton « 📝 Gérer les appréciations »", await p.locator("#ccga").count() == 1)
        await p.locator(f"[data-cck='{k0}']").fill("Modifiée depuis le conseil de classe."); await p.wait_for_timeout(900)
        await p.click("#ccga"); await p.wait_for_timeout(900)
        v0 = await p.evaluate("(k)=>{var t=document.querySelector('[data-apt=\"'+k+'\"]');return t?t.value:null}", k0)
        ok("modifiée au conseil → la même dans 📝 Appréciations", v0 == "Modifiée depuis le conseil de classe.", v0)
        await p.screenshot(path="/tmp/t/appreciations.png", full_page=False)
        # ---- envoi puis 2e appareil
        await p.evaluate("EPSD.syncOne('eps.bul.v1')"); await p.wait_for_timeout(4000)
        n = ctl()["keys"]; ok("appréciations envoyées au script", any(k.startswith("bu|") for k in n), n[:6])
        q = await dev()
        await q.evaluate("EPSD.syncOne('eps.bul.v1')"); await q.wait_for_timeout(3500)
        await q.goto(B + "referentiel/?ap=" + urllib.parse.quote(CL)); await q.wait_for_timeout(2600)
        ok("lien des activités ?ap=<classe> : onglet 📝 Appréciations ouvert", await q.evaluate("!!document.querySelector('[data-t=ap].on')"))
        if await q.locator("[data-app='0']").count(): await q.click("[data-app='0']"); await q.wait_for_timeout(700)
        v1 = await q.evaluate("(k)=>{var t=document.querySelector('[data-apt=\"'+k+'\"]');return t?t.value:null}", k1)
        ok("2e appareil : l'appréciation arrive", v1 and "Engagement régulier" in v1, v1)
        # bouton de l'activité → Suivi et compétences
        await q.goto(B + "escalade/"); await q.wait_for_timeout(3500)
        await q.evaluate("EPSD.bulGo('" + CL + "')"); await q.wait_for_timeout(2500)
        ok("📝 Appréciations de bulletin ↗ d'une activité → Suivi et compétences", "/referentiel/" in q.url and "ap=" in q.url, q.url)
        # ---- Danse : élève vide ↔ élève évalué
        await q.goto(B + "danse/"); await q.wait_for_timeout(3500)
        res = await q.evaluate("""()=>{var c={id:'cT',nom:'TEST SYNC',groupes:[],eleves:[{id:'eV',nom:'A',prenom:'Vide',groupeId:'',ev:{},comm:'',statut:''},{id:'eP',nom:'B',prenom:'Plein',groupeId:'',ev:{afl1:{d:3,pos:.5}},comm:'',statut:''}]};S.classes.push(c);
          SY.p['el|eV']=Date.now()+50000; SY.p['el|eP']=0; delete SY.p['el|eP'];
          syAppliquer('el|eV',false,{classeId:'cT',id:'eV',nom:'A',prenom:'Vide',groupeId:'',ev:{afl1:{d:2,pos:.5},afl2:{d:4,pos:.5}},comm:'Bien',statut:''},1000);
          syAppliquer('el|eP',false,{classeId:'cT',id:'eP',nom:'B',prenom:'Plein',groupeId:'',ev:{},comm:'',statut:''},Date.now()+90000);
          var v=c.eleves.filter(function(e){return e.id==='eV'})[0],p=c.eleves.filter(function(e){return e.id==='eP'})[0];
          var r=[JSON.stringify(v.ev),v.comm,JSON.stringify(p.ev),!!SY.p['el|eP']];
          syAppliquer('el|eP',false,{classeId:'cT',id:'eP',nom:'B',prenom:'Plein',groupeId:'',ev:{},comm:'',statut:'',clr:Date.now()},Date.now()+99000);
          r.push(JSON.stringify(p.ev)); S.classes=S.classes.filter(function(x){return x!==c}); return r}""")
        ok("Danse : élève vide ici + élève évalué reçu (plus ancien) → les degrés arrivent", '"afl2"' in res[0] and res[1] == "Bien", res)
        ok("Danse : élève évalué ici + élève vide reçu (plus récent) → les degrés restent et repartent", '"afl1"' in res[2] and res[3], res)
        ok("Danse : effacement voulu (clr) reçu → appliqué", res[4] == "{}", res)
        # évaluation retrouvée dans le relevé du carnet
        cid = await q.evaluate("(cl)=>{var c=S.classes.filter(function(x){return x.nom===cl})[0];return c?c.id:''}", CL)
        if cid:
            await q.evaluate("""([cl,N])=>{var el={};N.slice(0,3).forEach(function(n){el[EPSREF.nk(n)]={n:n,p:{afl1:[2,.5],afl2:[1,.75]},a:{}}});var c=S.classes.filter(function(x){return x.nom===cl})[0];c.eleves.forEach(function(e){e.ev={};e.comm='';e.statut='';delete e.auto});save&&save();
              EPSREF.put({id:'sn|'+EPSREF.annee()+'|dan|'+EPSREF.ck(cl),k:'sn',an:EPSREF.annee(),app:'dan',nom:'Danse',cls:cl,d0:'2026-11-25',d:'2026-11-25',crit:[{id:'afl1',nom:'',afl:'AFL1',max:12}],el:el})}""", [CL, names])
            await q.evaluate("(id)=>{S.classeId=id;UI.selId=null;aller('evaluation');setTimeout(function(){try{rEval()}catch(e){}},300)}", cid); await q.wait_for_timeout(1500)
            ok("Danse : « 🔎 Évaluation retrouvée » proposée", await q.locator("#evRecup").count() == 1)
            if await q.locator("#evRecup").count():
                await q.click("#evRecup"); await q.wait_for_timeout(700)
                nb = await q.evaluate("(cl)=>S.classes.filter(function(x){return x.nom===cl})[0].eleves.filter(function(e){return e.ev&&e.ev.afl1&&e.ev.afl1.d===3}).length", CL)
                ok("Danse : degrés remis depuis le relevé (3 élèves)", nb == 3, nb)
        else: ok("Danse : classe fictive présente", False)
        # ---- CO Course : relevé pour le carnet
        await q.goto(B + "co-eval/"); await q.wait_for_timeout(4500)
        rel = await q.evaluate("""([cl,N])=>{if(!window.EPSREF)return 'pas de EPSREF';window.noteRows=function(){return [{prenom:N[0].split(' ')[0],nom:N[0].split(' ').slice(1).join(' '),classe:cl,note:14.5,d:[2,3,1,2],abs:false},{prenom:N[1].split(' ')[0],nom:N[1].split(' ').slice(1).join(' '),classe:cl,abs:true,st:'absent'},{prenom:'X',nom:'Collègue',classe:'AUTRE CLASSE',note:9,d:[0,0,0,0]}]};
          coRel();var s=EPSREF.one('sn|'+EPSREF.annee()+'|co|'+EPSREF.ck(cl));return s?[s.nom,Object.keys(s.el).length,s.el[EPSREF.nk(N[0])].nt,s.el[EPSREF.nk(N[1])].st,!!EPSREF.one('sn|'+EPSREF.annee()+'|co|'+EPSREF.ck('AUTRE CLASSE'))]:null}""", [CL, names])
        ok("CO Course : relevé pour le carnet (note, absent ; classe d'un collègue écartée)", rel and rel[1] == 2 and rel[2] == 14.5 and rel[3] == "abs" and not rel[4], rel)
        await q.goto(B + "referentiel/"); await q.wait_for_timeout(2400)
        await q.click("[data-t=cn]"); await q.wait_for_timeout(300); await q.locator("[data-c]", has_text="fictive").first.click(); await q.wait_for_timeout(900)
        ok("carnet : colonne « Course d'orientation »", "Course d'orientation" in await q.inner_text("table.cn"))
        await q.screenshot(path="/tmp/t/appreciations-carnet.png")
        ok("aucune erreur JavaScript", not errs, errs)
        await b.close()
    srv.terminate(); gs.terminate()
    print(f"{sum(out)} / {len(out)}"); sys.exit(0 if all(out) else 1)
import urllib.parse
asyncio.run(main())
