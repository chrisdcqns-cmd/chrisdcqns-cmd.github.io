# 📱 Fiche élève sur téléphone et retours (14/12/2026, remarques de l'enseignant) : « C'est moi » collé sous les onglets (plus de texte au-dessus),
# indicateur chiffré sans clavier (− / +, paliers en couleur), essais vert → rouge → vide, « Mon résultat » proportionné ; fiche : « ← Retour »
# ramène à l'écran d'origine, « 💾 Enregistrer » ; liste des fiches rangée sous le bandeau : « ← Retour » ; Leçon du jour : prochaine leçon préparée.
# python3 t_eleve_tel.py <racine du dépôt>
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; PORT = 8882
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:%d/eps-autonomie-numerique/volley/" % PORT
NOMS = ["Alécia BERNARD", "Noah PETIT", "Emma DURAND", "Hugo LEROY"]
LST = "localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'1GT',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));"
F = {"L2": {"id": "L2", "seq": "Volley-ball", "num": "2", "titre": "Construire", "statut": "ok", "val": 1, "ech": "Mobilisation", "src": "appli", "prog": [{"c": "1GT", "at": "__AT__"}],
  "sits": [{"t": "C4 · Le 2 contre 1", "cons": "Après sa réception, enchaîner l'attaque.\n" + "\n".join("Consigne %d : repérer sa place, choisir la cible et s'orienter vers elle." % i for i in range(1, 13)), "crQ": "Marquer entre 30 et 40 points en 10 attaques.", "ind": "Points marqués en 10 attaques ; 20 ; 30 ; points"},
           {"t": "C13 · Le jeu du 1, 2, 3", "cons": "Les 2 non-porteurs communiquent.", "crQ": "Réussir 3 constructions d'attaque sur 3 essais."}], "cr": 1000, "u": 1000}}
SEED = ("try{" + LST + "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.lecons.volley.v1',JSON.stringify({items:%s,pend:{},since:0}))}catch(e){}" % json.dumps(F)).replace('"__AT__"', "(function(){var d=new Date(Date.now()+864e5);d.setHours(10,0,0,0);return d.getTime()})()")
R = []; E = []
def ok(n, c, d=""): R.append((n, bool(c), d))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True)
        await c.add_init_script(SEED); p = await c.new_page(); p.on("pageerror", lambda e: E.append(str(e)[:200])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await p.goto(U); await p.wait_for_timeout(4500)
        # Leçon du jour : prochaine leçon préparée
        nx = await p.evaluate("(function(){var b=document.querySelector('[data-ltop] .lc-nx');return b?b.innerText:''})()")
        ok("Leçon du jour : prochaine leçon préparée (demain, fiche)", "Demain" in nx and "Construire" in nx, nx)
        await p.evaluate("document.querySelector('[data-ltop] .lc-nx').click()"); await p.wait_for_timeout(700)
        ok("un appui sur la prochaine leçon = la modifier", await p.evaluate("!!document.getElementById('lc-jed')"))
        await p.evaluate("var m=document.getElementById('lc-jed');if(m)m.remove()")
        # fiche ouverte directement : Enregistrer, Retour
        await p.evaluate("EPSLC.open('edit','L2')"); await p.wait_for_timeout(900)
        await p.evaluate("document.querySelector('[data-edsave]').click()"); await p.wait_for_timeout(300)
        st = await p.evaluate("document.querySelector('[data-edst]').textContent")
        ok("💾 Enregistrer : la fiche dit qu'elle est enregistrée", "Enregistrée à" in st, st)
        await p.evaluate("document.querySelector('.lc-savebar [data-back]').click()"); await p.wait_for_timeout(400)
        ok("fiche ouverte depuis la leçon du jour : « ← Retour » y ramène", await p.evaluate("(function(){var o=document.querySelector('.lc-ov');return !o||o.style.display==='none'})()"))
        await p.evaluate("EPSLC.open('lec')"); await p.wait_for_timeout(900)
        xb = await p.evaluate("(function(){var b=document.querySelector('.lc-ov [data-xback]'),h=document.querySelector('.lc-ov .lc-in>h2');return JSON.stringify({b:!!b&&b.offsetParent!==null,h:h?getComputedStyle(h).display:'-'})})()")
        ok("liste des fiches rangée sous le bandeau : « ← Retour » visible, pas de titre en double", '"b":true' in xb and '"h":"none"' in xb, xb)
        await p.evaluate("document.querySelector('.lc-ov [data-xback]').click()"); await p.wait_for_timeout(400)
        ok("« ← Retour » de la liste ferme l'écran", await p.evaluate("document.querySelector('.lc-ov').style.display==='none'"))
        # fiche élève (aperçu)
        await p.evaluate("EPSLC.open('edit','L2')"); await p.wait_for_timeout(900); await p.evaluate("document.querySelector('[data-see]').click()"); await p.wait_for_timeout(900)
        await p.evaluate("(function(){var b=[].filter.call(document.querySelectorAll('#lc-st .lc-who button'),x=>/Alécia/.test(x.innerText))[0];b.click()})()"); await p.wait_for_timeout(300)
        await p.evaluate("(function(){var b=document.querySelector('#lc-st [data-whook]');if(b&&b.offsetParent)b.click()})()"); await p.wait_for_timeout(300)  # 26/12/2026 : le choix du nom se fait une fois, en plein écran
        await p.evaluate("[].filter.call(document.querySelectorAll('#lc-st .lc-pastabs button'),x=>/C4/.test(x.textContent))[0].click()"); await p.wait_for_timeout(300)
        await p.evaluate("document.getElementById('lc-st').scrollTop=700"); await p.wait_for_timeout(200)
        g = await p.evaluate("!!document.querySelector('#lc-st .hd [data-moi]')&&/Alécia/.test(document.querySelector('#lc-st .hd [data-moi]').innerText)")
        ok("nom de l'élève dans le bandeau du haut (26/12/2026)", g, g)
        ok("indicateur : plus de champ à remplir au clavier", await p.evaluate("!document.querySelector('#lc-st .bk.cur input[data-iv]')&&!!document.querySelector('#lc-st .bk.cur .lc-ind')"))
        for i in range(5): await p.tap("#lc-st .bk.cur [data-ivs='5']"); await p.wait_for_timeout(80)
        await p.tap("#lc-st .bk.cur [data-ivs='1']"); await p.wait_for_timeout(150)
        v = await p.evaluate("(function(){var r=document.querySelector('#lc-st .bk.cur .lc-ind');return r.querySelector('[data-ivn]').textContent+'|'+r.querySelector('[data-ivpad]').className+'|'+(r.querySelector('[data-ivl].on')||{dataset:{}}).dataset.ivl})()")
        ok("+5 ×5 puis + : 26 points, palier « En partie » (orange)", v == "26|v l1|1", v)
        await p.tap("#lc-st .bk.cur [data-ivs='5']"); await p.wait_for_timeout(150)
        v = await p.evaluate("document.querySelector('#lc-st .bk.cur [data-ivl].on').dataset.ivl")
        ok("31 points : palier « Réussi »", v == "2", v)
        await p.tap("#lc-st .bk.cur [data-ivpad]"); await p.wait_for_timeout(400)
        ok("toucher la valeur : pavé de l'appli (pas le clavier)", await p.evaluate("!!document.querySelector('#eps-pin,.eps-pin,[data-eps-pin]')") or await p.evaluate("document.activeElement.tagName!=='INPUT'"))
        await p.keyboard.press("Escape"); await p.wait_for_timeout(200)
        await p.evaluate("(function(){var x=document.querySelector('#eps-pin,.eps-pin');if(x)x.remove()})()")
        await p.evaluate("[].filter.call(document.querySelectorAll('#lc-st .lc-pastabs button'),x=>/C13/.test(x.textContent))[0].click()"); await p.wait_for_timeout(300)
        cy = []
        for i in range(3):
            await p.tap("#lc-st .bk.cur [data-ej='0']"); await p.wait_for_timeout(120); cy.append(await p.evaluate("document.querySelector('#lc-st .bk.cur [data-ej=\"0\"]').className"))
        ok("essais : vert → rouge → vide", cy == ["ok", "ko", ""], cy)
        ok("essais : aide « 3 appuis : effacé »", await p.evaluate("/effacé/.test(document.querySelector('#lc-st .bk.cur .lc-ess .hint').textContent)"))
        hs = await p.evaluate("[].map.call(document.querySelectorAll('#lc-st .bk.cur .res [data-rv]'),b=>b.getBoundingClientRect().height).map(Math.round)")
        ok("Mon résultat : trois blocs de même hauteur", len(set(hs)) == 1 and hs[0] <= 130, hs)
        ok("boutons de la fiche élève sans double appui-zoom (touch-action)", await p.evaluate("getComputedStyle(document.querySelector('#lc-st .bk.cur [data-ej]')).touchAction==='manipulation'"))
        await b.close()
    srv.terminate()
    for n, o, d in R: print(("OK  " if o else "ÉCHEC ") + n + ("" if o else " · " + str(d)[:300]))
    print("erreurs:", E or "aucune"); print("%d / %d" % (sum(1 for x in R if x[1]), len(R))); sys.exit(0 if all(x[1] for x in R) and not E else 1)
asyncio.run(main())
