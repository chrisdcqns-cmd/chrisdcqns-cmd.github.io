# 🎲 CCF escalade · tirage des voies (14/12/2026, remarque de l'enseignant pendant le CCF : « tu me mets au tirage au sort des voies déjà prises par d'autres
#   groupes ; si ce n'est pas possible de changer, mets-moi un conflit ; tirer au sort juste la voie A ou la B ; modifier les voies moi-même »)
# python3 t_ccf_tirage.py <racine du dépôt> [dossier des captures]      (classes aux noms inventés, rien n'est envoyé en ligne)
import asyncio, sys, subprocess, time, json, os, datetime
from playwright.async_api import async_playwright
import pret
ROOT = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else ""
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8911", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8911/eps-autonomie-numerique/"
TEACH = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');}catch(e){}"
EL = ["A%d NOM%d" % (i, i) for i in range(16)]
LISTS = {"items": {"lst|TMELEC": {"id": "lst|TMELEC", "nom": "TMELEC", "el": EL[:8], "ts": 1}, "lst|TTBMA": {"id": "lst|TTBMA", "nom": "TTBMA", "el": EL[8:], "ts": 1}}, "pend": {}}
MUR = [[["Blanc", "5c"], ["Jaune", "5b"]], [["Noir", "5c"], ["Rouge", "5c"]], [["Vert", "5b"], ["Orange", "6a"]]]  # 5 voies ≤ 5c, 1 en 6a
TD = datetime.date.today().isoformat()
CCF = {"items": {"cg:t": {"id": "cg|t", "act": "esc", "nom": "TPRO", "parts": ["lst|TMELEC", "lst|TTBMA"], "u": 1},
                 "ss:esc:cg|t": {"act": "esc", "cls": "cg|t", "voie": "pro", "date": TD, "open": True, "tirQui": "prof", "u": 1,
                                 "eq": [{"id": "q%d" % i, "nom": "Cordée %d" % (i + 1), "el": ["a%d nom%d" % (4 * i + j, 4 * i + j) for j in range(4)], "g": "", "niv": "5c"} for i in range(4)]}}, "pend": {}, "since": 0}

async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}); await c.add_init_script(TEACH)
        p = await c.new_page(); p.on("dialog", lambda d: asyncio.ensure_future(d.accept())); p.on("pageerror", lambda x: errs.append(str(x)[:240])); p.set_default_timeout(9000)
        async def shot(n, full=False):
            if SHOTS: await p.screenshot(path=os.path.join(SHOTS, n + ".png"), full_page=full)
        await p.goto(B); await p.wait_for_timeout(1200)
        await p.evaluate("([L,C,W])=>{localStorage.setItem('eps.lists.v1',JSON.stringify(L));localStorage.setItem('eps.ccf.v1',JSON.stringify(C));localStorage.setItem('escalade.w',JSON.stringify(W));localStorage.setItem('ccf.t',JSON.stringify({act:'esc',cls:'cg|t',view:'eval',autoD:new Date().toDateString(),autoK:'x'}))}", [LISTS, CCF, MUR])
        await p.goto(B + "ccf/"); await p.wait_for_timeout(3000)
        await p.evaluate("go('eval')"); await p.wait_for_timeout(400)
        V = "(id)=>(get('tm:esc:cg|t:'+id)||{}).voies||{}"
        # 1) voies A toutes différentes entre cordées, voies B aussi ; la voie A d'une cordée peut être la voie B d'une autre (A puis B, pas en même temps)
        bad = 0; croise = 0
        for k in range(20):
            await p.evaluate("['q0','q1','q2','q3'].forEach(id=>del('tm:esc:cg|t:'+id));escTirOne('cg|t','q0');escTirOne('cg|t','q1')")
            v = await p.evaluate("[0,1].map(i=>(get('tm:esc:cg|t:q'+i)||{}).voies)")
            if v[0]["A"] == v[1]["A"] or v[0]["B"] == v[1]["B"] or v[0]["A"] == v[0]["B"] or v[1]["A"] == v[1]["B"] or any("6a" in x for x in [v[0]["A"], v[0]["B"], v[1]["A"], v[1]["B"]]): bad += 1
            if v[0]["A"] == v[1]["B"] or v[0]["B"] == v[1]["A"]: croise += 1
        ok("tirage (20 fois, 2 cordées) : voies A différentes, voies B différentes, A ≠ B dans une cordée, jamais plus dures que le niveau", bad == 0, bad)
        await p.evaluate("upd('tm:esc:cg|t:q0',{},o=>{o.voies={A:'Corde 1 · Blanc · 5c',B:'Corde 2 · Noir · 5c'}});upd('tm:esc:cg|t:q1',{},o=>{o.voies={A:'Corde 2 · Noir · 5c',B:'Corde 1 · Blanc · 5c'}})")
        cx = await p.evaluate("[escConf('cg|t','q0'),escConf('cg|t','q1')]")
        ok("voie A d'une cordée = voie B d'une autre : pas de conflit (les voies A se grimpent avant les voies B)", cx == [{}, {}], cx)
        await p.evaluate("upd('tm:esc:cg|t:q1',{},o=>{o.voies={A:'Corde 1 · Blanc · 5c',B:'Corde 3 · Vert · 5b'}})")
        cx = await p.evaluate("escConf('cg|t','q1')")
        ok("même voie A pour 2 cordées : conflit sur la voie A seulement", list(cx.keys()) == ["A"] and cx["A"] == ["Cordée 1"], cx)
        # 2) plus de cordées que de voies accessibles : conflit signalé
        await p.evaluate("['q0','q1','q2','q3'].forEach(id=>del('tm:esc:cg|t:'+id));sesPut('esc','cg|t',S=>{S.eq.push({id:'q4',nom:'Cordée 5',el:[],g:'',niv:'5c'},{id:'q5',nom:'Cordée 6',el:[],g:'',niv:'5c'})})")
        R = await p.evaluate("['q0','q1','q2','q3','q4','q5'].map(id=>escTirOne('cg|t',id))")
        cf = await p.evaluate("['q0','q1','q2','q3','q4','q5'].map(id=>Object.keys(escConf('cg|t',id)).join(''))")
        ok("6 cordées pour 5 voies accessibles : les 5 premières tirées sans conflit, la 6e en conflit sur sa voie A (signalé aussi chez la cordée qui a la même voie A)", R[:5] == ["ok"] * 5 and R[5] == "conflit" and "A" in cf[5] and sum(1 for x in cf[:5] if "A" in x) == 1, (R, cf))
        await p.evaluate("render()"); await p.wait_for_timeout(300)
        ban = await p.evaluate("(document.querySelector('.tirw')||{}).innerText||''")
        cells = await p.evaluate("document.querySelectorAll('.tirt td.tirv.cf').length")
        await shot("1_conflits")
        ok("carte du tirage : bandeau « Conflit », cases en rouge avec « même voie A que : Cordée n »", "conflit" in ban.lower() and cells >= 2 and await p.evaluate("/même voie [AB] que : Cordée/.test(document.querySelector('.tirt').innerText)"), (ban, cells))
        # 3) une seule voie
        before = await p.evaluate("(" + V + ")('q0')")
        await p.evaluate("escTirT('q0','A')"); await p.wait_for_timeout(300)
        await p.evaluate("[].find.call(document.querySelectorAll('#eps-conf button'),b=>/Refaire/.test(b.innerText)).click()"); await p.wait_for_timeout(400)
        after = await p.evaluate("(" + V + ")('q0')")
        ok("🎲 de la voie A (après « Refaire ») : une autre voie A, la B ne bouge pas, jamais la même que la B", after["B"] == before["B"] and after["A"] != after["B"] and after["A"] and after["A"] != before["A"] and not await p.evaluate("!!document.getElementById('eps-conf')"), (before, after))
        # 4) choisir soi-même
        await p.evaluate("escVoieT('q3','A')"); await p.wait_for_timeout(300)
        pr = await p.evaluate("document.querySelectorAll('.mdl .mur button.prise').length")
        await shot("2_choix_main")
        ok("✎ voie choisie à la main : le mur s'ouvre, les voies A des autres cordées (même passage) sont marquées, pas leurs voies B", pr >= 1 and pr == await p.evaluate("new Set(Object.keys(escTaken('cg|t','q3','A')).concat([((get('tm:esc:cg|t:q3')||{}).voies||{}).B].filter(Boolean))).size"), pr)
        await p.evaluate("[].find.call(document.querySelectorAll('.mdl .mur button'),b=>/Orange/.test(b.innerText)).click()"); await p.wait_for_timeout(300)
        v3 = await p.evaluate("(" + V + ")('q3')")
        ok("la voie touchée (Orange 6a, libre) est enregistrée pour la cordée 4, notée « à la main »", "Orange" in v3["A"] and await p.evaluate("!!(get('tm:esc:cg|t:q3').tir||{}).main"), v3)
        await p.evaluate("escVoieT('q3','B')"); await p.wait_for_timeout(300)
        taken = await p.evaluate("(" + V + ")('q0').A")
        await p.evaluate("(l)=>[].find.call(document.querySelectorAll('.mdl .mur button'),b=>l.indexOf(b.childNodes[0].textContent)>=0&&l.indexOf(b.querySelector('small').textContent.split(' · ')[0])>=0).click()", taken); await p.wait_for_timeout(300)
        c4 = await p.evaluate("escConf('cg|t','q3')")
        ok("voie déjà prise choisie à la main : acceptée, mais en conflit", "B" in c4, c4)
        # 5) tirer pour les cordées sans voies : complète seulement la voie manquante
        await p.evaluate("upd('tm:esc:cg|t:q2',{},o=>{o.voies.B=''})"); b2 = await p.evaluate("(" + V + ")('q2').A")
        await p.evaluate("escTirAll()"); await p.wait_for_timeout(300)
        v2 = await p.evaluate("(" + V + ")('q2')")
        ok("« Tirer pour les cordées sans voies » : la voie A déjà donnée reste, seule la B est tirée", v2["A"] == b2 and v2["B"] and v2["B"] != v2["A"], (b2, v2))
        mb = await p.evaluate("[].map.call(document.querySelectorAll('.tirt tbody tr'),r=>r.querySelector('.tirm')?r.querySelector('.tirm').innerText.replace(/\\n/g,', '):'')")
        await shot("4_noms")
        ok("Évaluer : le nom des élèves sous chaque cordée", len(mb) == 6 and "A0 NOM0" in mb[0] and "A3 NOM3" in mb[0] and "A12 NOM12" in mb[3], mb)
        # 6) surveiller les grimpes
        await p.evaluate("[].find.call(document.querySelectorAll('#m button'),b=>/Suivre les grimpes/.test(b.innerText)).click()"); await p.wait_for_timeout(500)
        ok("« 📡 Suivre les grimpes » ouvre le Suivi (onglet allumé)", await p.evaluate("T.view==='suivi'&&document.querySelector('.epst-nav button[data-t=\"suivi\"]').classList.contains('on')"))
        await shot("3_suivi")
        # 14/12/2026 : voie A d'une cordée = voie B d'une autre → pas « prise » sur le mur, seulement indiquée ; tirage aussi dans le Suivi
        await p.evaluate("sesPut('esc','cg|t',S=>{S.eq=S.eq.slice(0,4)});Object.keys(DB.items).filter(k=>k.indexOf('tm:esc:cg|t:')===0).forEach(k=>del(k));upd('tm:esc:cg|t:q0',{},o=>{o.voies={A:'Corde 1 · Blanc · 5c',B:'Corde 2 · Noir · 5c'}});upd('tm:esc:cg|t:q1',{},o=>{o.voies={A:'Corde 2 · Noir · 5c',B:''}});render()")
        cfx = await p.evaluate("[escConf('cg|t','q0'),escConf('cg|t','q1')]")
        ok("voie A de la cordée 2 = voie B de la cordée 1 : aucun conflit", cfx == [{}, {}], cfx)
        await p.evaluate("escVoieT('q1','B')"); await p.wait_for_timeout(300)
        mb = await p.evaluate("[].map.call(document.querySelectorAll('.mdl .mur button'),b=>b.className+'|'+b.innerText.replace(/\\n/g,' '))")
        noir = [x for x in mb if "Noir" in x][0]; blanc = [x for x in mb if "Blanc" in x][0]
        ok("mur, voie B de la cordée 2 : sa voie A et la voie B de la cordée 1 marquées, la voie A de la cordée 1 libre (« pas en même temps »)", "prise" in noir and "sa voie A" in noir and "Cordée 1 en B" in noir and "prise" not in blanc and "pas en même temps" in blanc, (noir, blanc))
        await p.evaluate("document.querySelectorAll('.mdl').forEach(x=>x.remove());go('suivi')"); await p.wait_for_timeout(500)
        sv = await p.evaluate("({o:!!document.querySelector('details.svtir[open]'),b:!!document.querySelector('details.svtir [onclick^=escTirT]'),s:!!document.querySelector('details.svtir [onclick*=suivi]')})")
        ok("Suivi : « 🎲 Voies des cordées » ouvert (voies à tirer), tirage possible sans quitter le Suivi", sv["o"] and sv["b"] and not sv["s"], sv)
        await p.evaluate("[].find.call(document.querySelectorAll('details.svtir button'),b=>/Tirer pour les cordées sans voies/.test(b.innerText)).click()"); await p.wait_for_timeout(600)
        ok("Suivi : « Tirer pour les cordées sans voies » remplit toutes les voies, on reste sur le Suivi", await p.evaluate("T.view==='suivi'&&['q0','q1','q2','q3'].every(id=>{const v=escTmT('cg|t',id).voies||{};return v.A&&v.B})"))
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate()
    bad = [t for t in out if not t[1]]
    print(f"\n{len(out) - len(bad)}/{len(out)} ✅"); sys.exit(1 if bad else 0)
asyncio.run(main())
