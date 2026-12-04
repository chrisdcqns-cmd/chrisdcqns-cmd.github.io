# ⌨ clavier de l'appli (02/12/2026, demande de l'enseignant : pas le clavier Android, lettres et chiffres, « vérifie que chaque touche marche ») :
# champ « Mot de passe » d'un groupe d'Acrosport → pavé commun ; chaque touche (chiffres, lettres minuscules et majuscules, - _ . ! @, ⌫)
# écrit le bon caractère ; mode « show » (création) ; plus de sélection de texte ni de bulle d'aide sur tablette ; zoom bloqué.
# python3 t_clavier.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8884", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL = "2GT1 TEST"; NOMS = ["Lina MARTIN", "Noah PETIT"]
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}))}catch(e){}"
async def faux(route): await route.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "list": [], "groups": []}), headers={"Access-Control-Allow-Origin": "*"})
KEY = "(function(t){var P=document.querySelector('.epp');var b=[].filter.call(P.querySelectorAll('.epp-k button'),function(x){return x.textContent.trim()===t})[0];if(!b)return false;b.click();return true})"
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}, has_touch=True, is_mobile=True); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto("http://localhost:8884/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
        await p.click(".epsg button:has-text(\"2GT1 TEST\")"); await p.wait_for_timeout(2000)
        r = await p.evaluate("(function(){var i=document.getElementById('gPwIn');return [i.readOnly,i.getAttribute('inputmode')]})()")
        ok("champ « Mot de passe » : pas de clavier du système (lecture seule, inputmode=none)", r == [True, "none"], r)
        await p.evaluate("(function(){var i=document.getElementById('gPwIn');i.closest('.onlyOnline')&&(i.closest('.onlyOnline').style.display='');i.scrollIntoView()})()")
        await p.tap("#gPwIn"); await p.wait_for_timeout(500)
        ok("un appui ouvre le clavier de l'appli", await p.evaluate("!!document.querySelector('.epp')"))
        ok("pas de focus sur le champ (aucun clavier Android)", await p.evaluate("document.activeElement!==document.getElementById('gPwIn')"))
        # chaque touche, en trois passages (40 caractères au plus)
        lots = [("chiffres", list("1234567890"), "1234567890", False), ("minuscules", list("azertyuiopqsdfghjklmwxcvbn"), "azertyuiopqsdfghjklmwxcvbn", True), ("majuscules et signes", ["⇧"] + list("AZERTYUIOPQSDFGHJKLMWXCVBN") + list("-_.!@"), "AZERTYUIOPQSDFGHJKLMWXCVBN-_.!@", True)]
        await p.evaluate("document.getElementById('enterBtn').onclick=function(){window._entered=document.getElementById('gPwIn').value}")
        for nom, touches, attendu, lettres in lots:
            if not await p.evaluate("!!document.querySelector('.epp')"): await p.tap("#gPwIn"); await p.wait_for_timeout(400)
            if lettres: await p.evaluate(KEY + "('ABC')")
            manq = []
            for t in touches:
                if t == "⇧":
                    if not await p.evaluate("(function(){var b=document.querySelector('.epp [data-u]');if(b){b.click();return true}return false})()"): manq.append(t)
                    continue
                if not await p.evaluate(KEY + "(%s)" % json.dumps(t)): manq.append(t)
            await p.evaluate("document.querySelector('.epp .ok').click()"); await p.wait_for_timeout(500)
            v = await p.evaluate("window._entered")
            ok("clavier : %s, chaque touche écrit son caractère" % nom, not manq and v == attendu, (manq, v))
        # ⌫ et « 123 »
        await p.tap("#gPwIn"); await p.wait_for_timeout(400)
        for t in ["1", "2", "3"]: await p.evaluate(KEY + "('%s')" % t)
        await p.evaluate("document.querySelector('.epp [data-b]').click()"); await p.evaluate(KEY + "('ABC')"); await p.evaluate(KEY + "('a')"); await p.evaluate(KEY + "('123')"); await p.evaluate(KEY + "('9')")
        await p.evaluate("document.querySelector('.epp .ok').click()"); await p.wait_for_timeout(500)
        ok("⌫ efface, « ABC » / « 123 » passent des lettres aux chiffres", await p.evaluate("window._entered") == "12a9", await p.evaluate("window._entered"))
        # création d'un groupe : caractères visibles
        await p.evaluate("(function(){var i=document.getElementById('gPw');var s=i;while(s&&s!==document.body){if(s.classList&&s.classList.contains('hidden'))s.classList.remove('hidden');s=s.parentElement}i.scrollIntoView()})()")
        await p.tap("#gPw"); await p.wait_for_timeout(400)
        for t in "ab": await p.evaluate(KEY + "('ABC')") if t == "a" else None; await p.evaluate(KEY + "('%s')" % t)
        await p.evaluate(KEY + "('123')"); await p.evaluate(KEY + "('7')"); await p.evaluate(KEY + "('8')")
        ok("création du mot de passe : caractères visibles à l'écran", await p.evaluate("(document.querySelector('.epp-d.v')||{}).textContent") == "ab78", await p.evaluate("(document.querySelector('.epp-d')||{}).textContent"))
        await p.evaluate("document.querySelector('.epp .ok').click()"); await p.wait_for_timeout(300)
        ok("le mot de passe choisi arrive dans le champ", await p.evaluate("document.getElementById('gPw').value") == "ab78")
        r = await p.evaluate("[getComputedStyle(document.body).userSelect||getComputedStyle(document.body).webkitUserSelect, document.querySelectorAll('button[title],a[title]').length, (document.querySelector('meta[name=viewport]')||{}).content]")
        ok("tablette : texte non sélectionnable, aucune bulle d'aide (title) sur les boutons, zoom bloqué", r[0] == "none" and r[1] == 0 and "user-scalable=no" in r[2], r)
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
