# 🔒 CCF : épreuve, accès des élèves, tablette gardée, évaluation de séquence (demande de l'enseignant, 07/12/2026)
#   - côté élève : onglets Épreuve · Ma cordée · Observer · Mon choix · Règles, aucune ressource sans autorisation, rien de commun sur l'écran des classes ;
#   - « Accès des élèves » (réglage de l'enseignant, par classe) ; tablette gardée sur le CCF (eps.ccf.verrou, eps-home.js) ;
#   - voies choisies sur le mur de l'appli Escalade (escalade.w), sans clavier ;
#   - Bilan → « Évaluation de séquence » : copie du CCF, valorisation, degrés modifiables, CCF intact, relevé du carnet de notes.
# python3 t_ccf_epreuve.py <racine du dépôt> [dossier des captures]      (classe de test aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8861", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8861/eps-autonomie-numerique/"
TEACH = "try{if(!sessionStorage.getItem('noT'))localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}" + \
    "try{Object.defineProperty(window,'epsHideDemo',{configurable:true,get:function(){return function(){return false}},set:function(){}})}catch(e){}"
TABS = "[].map.call(document.querySelectorAll('.etabs button'),function(b){return b.innerText.trim()})"

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:500]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        async def eleve(on):
            await p.evaluate("(function(){if(%s){sessionStorage.setItem('noT','1');localStorage.setItem('eps.teach.until','0')}else{sessionStorage.removeItem('noT');localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}})()" % ("true" if on else "false"))
        await p.goto(B); await p.wait_for_timeout(2500)
        # une vraie classe (noms inventés) : les élèves ne voient jamais la classe fictive
        await p.evaluate("""(function(){var V=JSON.parse(localStorage.getItem('eps.lists.v1')||'{"items":{},"pend":{}}');V.items=V.items||{};V.pend=V.pend||{};var id='lst|tccf';V.items[id]={id:id,nom:'TTEST',el:['Alice AZERTY','Bruno BERNARD','Chloé CARON','David DUPONT','Emma ESTEVE','Farid FAURE','Gaëlle GIRARD','Hugo HENRY'],ts:Date.now()};V.pend[id]=1;localStorage.setItem('eps.lists.v1',JSON.stringify(V))})()""")
        await p.evaluate("localStorage.setItem('escalade.w',JSON.stringify([[['Blanc','6a'],['Jaune','5b']],[['Noir','6a'],['Rouge','6a']],[['Jaune','6c+'],['Orange','5c+'],['Vert','5c']]]))")
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        demo = await p.evaluate("(lists().find(o=>o.nom==='TTEST')||{}).id")
        ok("classe de test créée (8 élèves)", demo and (await p.evaluate("people(clsById('%s')).length" % demo)) == 8, demo)
        await p.click('.epst-nav button[data-t="eval"]'); await p.wait_for_timeout(700)
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true})" % demo); await p.wait_for_timeout(400)
        await p.evaluate("eqAuto()"); await p.evaluate("sesSet('open',true)"); await p.wait_for_timeout(500)

        # ---------- 1. réglage « Accès des élèves »
        bt = await p.evaluate("(function(){var x=[].filter.call(document.querySelectorAll('#m button'),function(b){return /Accès des élèves/.test(b.innerText)})[0];return x?x.innerText:''})()")
        ok("Évaluer : bouton « Accès des élèves » avec le résumé du réglage", "épreuve + 3" in bt and "tablette gardée" in bt, bt)
        await p.evaluate("accOpen()"); await p.wait_for_timeout(300); await shot("1_acces")
        md = await p.evaluate("(function(){var m=document.querySelector('.mdl-b');return m?{t:m.innerText,n:m.querySelectorAll('.sgm').length,on:[].map.call(m.querySelectorAll('.sgm button.on'),function(b){return b.innerText})}:null})()")
        ok("fenêtre : 5 réglages en segments, ressources sur « Aucune » par défaut", md and md["n"] == 5 and md["on"] == ["Oui", "Oui", "Oui", "Aucune", "Oui"], md)
        await p.evaluate("document.querySelectorAll('.mdl').forEach(function(x){x.remove()})")

        # ---------- 2. côté élève : onglets, rien d'autre que l'épreuve
        await eleve(True); await p.goto(B + "ccf/"); await p.wait_for_timeout(3500)
        g = await p.evaluate("(function(){var e=document.querySelector('.epsg');return e?e.innerText:''})()")
        ok("écran des classes du CCF : aucune ressource (sécurité, carnet, techniques…)", g and not any(w in g for w in ["Ressources", "carnet", "Sécurité", "autonomie", "techniques"]), g[:300])
        await p.evaluate("document.querySelectorAll('.epsg').forEach(function(x){x.remove()});E.cls='%s';E.act='esc';E.tab='pra';saveE();render()" % demo); await p.wait_for_timeout(500)
        tid = await p.evaluate("ses('esc','%s').eq[0].id" % demo)
        await p.evaluate("E.team='%s';E.tab='pra';saveE();render()" % tid); await p.wait_for_timeout(400)
        tb = await p.evaluate(TABS)
        ok("élève : onglets Épreuve · Ma cordée · Observer · Mon choix · Règles, sans Ressources", tb == ["Épreuve", "Ma cordée", "Observer", "Mon choix", "Règles"], tb)
        await shot("2_eleve_epreuve")
        lock = await p.evaluate("localStorage.getItem('eps.ccf.verrou')")
        hm = await p.evaluate("(function(){var h=document.getElementById('eps-home');return h?getComputedStyle(h).display:'absent'})()")
        ok("tablette gardée : verrou posé, bouton Accueil caché", lock and "TTEST" in lock and hm in ("none", "absent"), (lock, hm))

        # voies tirées au sort par l'équipe (protocole), d'après le niveau de l'équipe ; rien au clavier
        await p.evaluate("setSub('projet')"); await p.wait_for_timeout(300)
        t0 = await p.evaluate("document.getElementById('m').innerText")
        ok("projet d'équipe sans niveau réglé : pas de tirage, l'élève appelle l'enseignant", "niveau de l'équipe n'est pas encore réglé" in t0 and (await p.evaluate("document.querySelectorAll('#m .tir').length")) == 0, t0[:200])
        # niveau d'après l'appli Escalade : meilleure voie réussie au Top par un élève de l'équipe
        prenom = await p.evaluate("pfirst(clsById('%s'),ses('esc','%s').eq[0].el[0])" % (demo, demo))
        await p.evaluate("localStorage.setItem('escalade.r',JSON.stringify([{cl:'TTEST',el:'%s',d:'6a',h:9},{cl:'TTEST',el:'%s',d:'6c+',h:4},{cl:'AUTRE',el:'%s',d:'6c+',h:9}]));render()" % (prenom, prenom, prenom)); await p.wait_for_timeout(300)
        nv = await p.evaluate("escNiv(PX.S,PX.c,PX.t)")
        ok("niveau de l'équipe d'après Escalade : la meilleure voie au Top (pas une voie non terminée, pas une autre classe)", nv == "6a", nv)
        # 13/12/2026 : par défaut (protocole Bac pro, tirage = 2), c'est l'enseignant qui tire depuis son espace : l'élève attend
        t1 = await p.evaluate("document.getElementById('m').innerText")
        await p.evaluate("escTirer()"); await p.wait_for_timeout(200)
        v0 = await p.evaluate("(get('tm:esc:%s:%s')||{}).voies||null" % (demo, tid))
        ok("tirage par l'enseignant (défaut) : pas de bouton côté élève, message d'attente, escTirer sans effet", "tirées au sort par ton enseignant" in t1 and (await p.evaluate("document.querySelectorAll('#m .tir').length")) == 0 and not (v0 or {}).get("A"), (t1[:200], v0))
        await p.evaluate("sesPut('esc','%s',function(S){S.tirQui='eq'});render()" % demo); await p.wait_for_timeout(300)
        await shot("3_tirage_avant")
        await p.click("#m .tir"); await p.wait_for_timeout(400)
        vo = await p.evaluate("(get('tm:esc:%s:%s')||{voies:{}})" % (demo, tid)); A = vo["voies"]["A"]; Bv = vo["voies"]["B"]
        rk = await p.evaluate("[cotRank('%s'.split(' · ')[2]),cotRank('%s'.split(' · ')[2]),cotRank('6a')]" % (A, Bv))
        ok("tirage : 2 voies différentes, sur 2 cordes, pas plus dures que le niveau, à 2 cotations au plus en dessous", A and Bv and A != Bv and A.split(" · ")[0] != Bv.split(" · ")[0] and all(rk[2] - 2 <= x <= rk[2] for x in rk[:2]) and vo.get("tir", {}).get("niv") == "6a", (A, Bv, rk))
        await p.evaluate("escTirer();escVoieSet('A',0,0);escVoiePick('B')"); await p.wait_for_timeout(300)
        vo2 = await p.evaluate("(get('tm:esc:%s:%s')||{voies:{}}).voies" % (demo, tid))
        ok("un seul tirage pour l'équipe : ni second tirage ni choix à la main côté élève", vo2 == vo["voies"] and (await p.evaluate("document.querySelectorAll('.mdl').length")) == 0 and (await p.evaluate("document.querySelectorAll('#m .tir').length")) == 0, vo2)
        await shot("4_eleve_projet", True)

        # la tablette ne sort pas du CCF
        for page in ["escalade/", "", "mon-bilan/", "eleves/"]:
            await p.goto(B + page); await p.wait_for_timeout(2500)
            ok("tablette gardée : « %s » ramène au CCF" % (page or "accueil"), "/ccf/" in p.url, p.url)
        # l'enseignant garde la main
        await eleve(False); await p.goto(B + "escalade/"); await p.wait_for_timeout(2000)
        ok("code enseignant : la tablette n'est pas retenue", "/escalade/" in p.url, p.url)
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        ok("mode enseignant dans le CCF : verrou levé", (await p.evaluate("localStorage.getItem('eps.ccf.verrou')")) is None)
        # 🎲 tirage depuis l'espace enseignant (13/12/2026) : carte de 📋 Évaluation, « Tirer pour les équipes sans voies »
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true});escTirQui('prof')" % demo); await p.wait_for_timeout(400)
        cd = await p.evaluate("document.getElementById('m').innerText")
        ok("Évaluation : carte « Tirage au sort des voies », qui tire = Moi, une ligne par équipe", "Tirage au sort des voies" in cd and (await p.evaluate("(document.querySelector('#m .sgm:not(.epr-op) button.on')||{}).innerText")) == "Moi, ici" and (await p.evaluate("ses('esc','%s').eq.length" % demo)) == (await p.evaluate("[].filter.call(document.querySelectorAll('#m table tbody tr'),function(r){return /Les 2/.test(r.innerText)}).length")), cd[:300])
        tid1 = await p.evaluate("ses('esc','%s').eq[1].id" % demo)
        await p.evaluate("escTirAll()"); await p.wait_for_timeout(300)
        ok("sans niveau réglé : l'équipe n'est pas tirée", not ((await p.evaluate("(get('tm:esc:%s:%s')||{}).voies||{}" % (demo, tid1))) or {}).get("A"))
        await p.evaluate("escNivSet('%s',escCots(escMur()).indexOf('6a'))" % tid1); await p.evaluate("escTirAll()"); await p.wait_for_timeout(300)
        w1 = await p.evaluate("(get('tm:esc:%s:%s')||{})" % (demo, tid1)); w0 = await p.evaluate("(get('tm:esc:%s:%s')||{voies:{}}).voies" % (demo, tid))
        ok("l'enseignant tire : 2 voies différentes pour l'équipe sans voies, l'équipe déjà tirée garde les siennes", w1.get("voies", {}).get("A") and w1["voies"]["A"] != w1["voies"]["B"] and w1.get("tir", {}).get("by") == "prof" and w0 == vo["voies"], (w1, w0))
        await shot("4b_tirage_enseignant", True)

        # ---------- 3. l'enseignant change les accès : pas d'observation, ressources du CCF seulement
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true})" % demo)
        await p.evaluate("sesPut('esc','%s',function(S){S.acc=Object.assign(accOf(S),{obs:0,res:'ccf'})});upd('rs:esc',{list:[]},function(o){o.list.push({titre:'Rappel du jour',texte:'Ordre de passage au tableau.'})})" % demo)
        await p.evaluate("localStorage.setItem('eps.res.esc',JSON.stringify([{titre:'Sécurité : le nœud de huit',texte:'…'}]))")
        await eleve(True); await p.goto(B + "ccf/"); await p.wait_for_timeout(3200)
        await p.evaluate("document.querySelectorAll('.epsg').forEach(function(x){x.remove()});E.cls='%s';E.act='esc';E.team='%s';E.tab='res';saveE();render()" % (demo, tid)); await p.wait_for_timeout(400)
        tb = await p.evaluate(TABS); txt = await p.evaluate("document.getElementById('m').innerText")
        ok("accès modifiés : plus d'onglet Observer, onglet Ressources ouvert", tb == ["Épreuve", "Ma cordée", "Mon choix", "Règles", "Ressources"], tb)
        ok("ressources « celles du CCF » : la ressource ajoutée, pas la sécurité de l'appli d'activité", "Rappel du jour" in txt and "nœud de huit" not in txt, txt[:300])
        # CCF refermé : la tablette est libérée
        await eleve(False); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("sesPut('esc','%s',function(S){S.open=false})" % demo)
        await eleve(True); await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("document.querySelectorAll('.epsg').forEach(function(x){x.remove()});render()"); await p.wait_for_timeout(300)
        ok("CCF refermé par l'enseignant : verrou levé sur la tablette élève", (await p.evaluate("localStorage.getItem('eps.ccf.verrou')")) is None)

        # ---------- 4. évaluation de séquence : copie du CCF
        await eleve(False); await p.goto(B + "ccf/"); await p.wait_for_timeout(3200)
        await p.evaluate("go('eval',{act:'esc',cls:'%s',all:true})" % demo); await p.wait_for_timeout(300)
        ks = await p.evaluate("people(clsById(T.cls)).map(function(x){return x.k})")
        for i, k in enumerate(ks[:3]):
            await p.evaluate("(function(){go('fiche',{el:'%s',sq:false});var P=ficheCtx().P;P.fin.afl.forEach(function(a){ficheDeg(a.id,%d)});P.fil.retenus.forEach(function(id){ficheFil(id,%d)});evUpd(function(e){e.rep=P.fil.reps[0]})})()" % (k, 1 + i % 3, 1 + i % 3))
        await p.evaluate("go('fiche',{el:'%s',sq:false});evUpd(function(e){e.st='abs'})" % ks[3])
        ccf0 = await p.evaluate("(function(){var c=clsById(T.cls),P=proto('esc',ses('esc',c.id).voie);return people(c).map(function(x){return notes(P,evRaw('esc',c.id,x.k),ixOf('esc',c.id,x.k)).tot})})()")
        await p.evaluate("go('bil',{sq:false})"); await p.wait_for_timeout(400)
        seg = await p.evaluate("[].map.call(document.querySelectorAll('#m .sqs button'),function(b){return (b.classList.contains('on')?'*':'')+b.innerText})")
        ok("Bilan : segments « Notes du CCF · Évaluation de séquence »", seg == ["*Notes du CCF", "Évaluation de séquence"], seg)
        await p.evaluate("go('bil',{sq:true})"); await p.wait_for_timeout(400)
        ok("séquence : écran vide soigné avec « Dupliquer le CCF »", "Dupliquer le CCF" in await p.evaluate("document.getElementById('m').innerText"))
        await shot("5_sequence_vide")
        await p.evaluate("sqDupAsk()"); await p.wait_for_timeout(300); await p.evaluate("sqStep('sqv',.5);sqStep('sqv',.5)"); await shot("6_dupliquer")
        await p.evaluate("sqDupGo()"); await p.wait_for_timeout(1800)
        rows = await p.evaluate("(function(){var c=clsById(T.cls),P=proto('esc',ses('esc',c.id).voie);return sqRows(c,P).map(function(r){return {c:r.Nc.tot,s:r.tot,st:r.sv.st||'',v:r.sv.val}})})()")
        ok("copie : chaque note de séquence = note du CCF + 1 point de valorisation ; absent gardé absent", all((r["c"] is None and r["s"] is None) or abs(r["s"] - min(20, r["c"] + 1)) < 1e-9 for r in rows) and rows[3]["st"] == "abs" and rows[0]["s"] is not None, rows[:4])
        await shot("7_sequence", True)
        # valorisation d'un élève, puis degrés modifiés sur sa copie
        await p.evaluate("sqValSet('%s',.5)" % ks[0]); await p.wait_for_timeout(300)
        await p.evaluate("go('fiche',{el:'%s',sq:true})" % ks[1]); await p.wait_for_timeout(400)
        ft = await p.evaluate("document.getElementById('m').innerText")
        ok("fiche en mode séquence : bandeau avec la note du CCF et la valorisation", "le CCF ne change pas" in ft and "valorisation" in ft.lower(), ft[:200])
        await shot("8_fiche_sequence")
        await p.evaluate("(function(){var P=ficheCtx().P;P.fin.afl.forEach(function(a){ficheDeg(a.id,3)})})()"); await p.wait_for_timeout(1500)
        ccf1 = await p.evaluate("(function(){var c=clsById(T.cls),P=proto('esc',ses('esc',c.id).voie);return people(c).map(function(x){return notes(P,evRaw('esc',c.id,x.k),ixOf('esc',c.id,x.k)).tot})})()")
        rows2 = await p.evaluate("(function(){var c=clsById(T.cls),P=proto('esc',ses('esc',c.id).voie);return sqRows(c,P).map(function(r){return {c:r.Nc.tot,s:r.tot,v:r.sv.val}})})()")
        ok("le CCF ne bouge pas quand on modifie la copie", ccf0 == ccf1, (ccf0, ccf1))
        ok("séquence : +0,5 de plus pour le 1er élève, degrés relevés pour le 2e", abs(rows2[0]["s"] - (rows2[0]["c"] + 1.5)) < 1e-9 and rows2[1]["s"] > rows2[1]["c"] + 1, rows2[:2])
        # carnet de notes
        rel = await p.evaluate("(function(){var R=window.EPSREF;if(!R)return null;var L=R.all('sn').filter(function(s){return s.ev==='ccfseq'});return L.map(function(s){return {id:s.id,app:s.app,nom:s.nom,hn:!!s.hn,n:Object.keys(s.el).length,nt:Object.keys(s.el).map(function(k){return s.el[k].nt}),st:Object.keys(s.el).map(function(k){return s.el[k].st||''})}})})()")
        ok("carnet de notes : un relevé de la séquence rangé en Escalade, avec les notes /20", rel and len(rel) == 1 and rel[0]["app"] == "esc" and rows2[0]["s"] in rel[0]["nt"] and "abs" in rel[0]["st"] and not rel[0]["hn"], rel)
        await p.evaluate("go('bil',{sq:true});sqHn(1)"); await p.wait_for_timeout(1500)
        ok("« Hors notes » : le relevé du carnet le porte", await p.evaluate("EPSREF.all('sn').filter(function(s){return s.ev==='ccfseq'})[0].hn===1"))
        await p.evaluate("sqHn(0)"); await p.wait_for_timeout(1300)
        # carnet de notes : la colonne existe
        await p.goto(B + "referentiel/"); await p.wait_for_timeout(4000)
        await shot("9_suivi")
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("go('bil',{act:'esc',cls:'%s',all:true,sq:true})" % demo); await p.wait_for_timeout(300)
        await p.evaluate("sqSuppr()"); await p.wait_for_timeout(500)
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('button'),function(x){return /^(Oui|Supprimer|Confirmer|OK)/i.test(x.innerText.trim())&&x.closest('[id^=eps]')});if(b.length)b[b.length-1].click()})()"); await p.wait_for_timeout(1500)
        gone = await p.evaluate("(function(){return {q:!!sqOf('esc',T.cls),r:EPSREF.all('sn').filter(function(s){return s.ev==='ccfseq'}).length}})()")
        ccf2 = await p.evaluate("(function(){var c=clsById(T.cls),P=proto('esc',ses('esc',c.id).voie);return people(c).map(function(x){return notes(P,evRaw('esc',c.id,x.k),ixOf('esc',c.id,x.k)).tot})})()")
        ok("supprimer l'évaluation de séquence : copie et relevé retirés, CCF intact", (not gone["q"]) and gone["r"] == 0 and ccf2 == ccf0, (gone, ccf2))
        await b.close()
    ok("aucune erreur de page", not errs, errs[:4])
    bad = [t for t, c, _ in out if not c]; print("\n%d / %d" % (len(out) - len(bad), len(out)))
    return 1 if bad else 0
try: rc = asyncio.run(main())
finally: srv.terminate()
sys.exit(rc)
