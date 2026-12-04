# Acrosport (02/12/2026, demande de l'enseignant) : son mot de passe enseignant tapé dans « Mot de passe » d'un groupe DÉVERROUILLE le groupe
# pour les élèves, sans passer la tablette en mode enseignant ; ⚙ → changer le mot de passe sans l'ancien. Faux script (rien n'est envoyé).
# python3 t_acro_deverrou.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8880", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
CL = "2GT1 TEST"; NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND"]
SEED = "try{localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'" + CL + "',el:" + json.dumps(NOMS) + ",u:1}},pend:{},since:0}));localStorage.setItem('acro.groups.v1','{}')}catch(e){}"
CALLS = []
async def faux(route):
    b = {}
    try: b = json.loads(route.request.post_data or "{}")
    except Exception: pass
    a = b.get("action"); CALLS.append(b); r = {"ok": True}
    if a in ("list", "listGroups", "groups") or ("classe" in b and a and "list" in a.lower()): r = {"ok": True, "list": [{"nom": "Groupe 1", "membres": ", ".join(NOMS)}], "groups": [{"nom": "Groupe 1", "membres": ", ".join(NOMS)}]}
    if a == "teacherCheck": r = {"ok": True} if b.get("teacher") == "PROF" else {"ok": False, "error": "Mot de passe enseignant incorrect"}
    if a == "load":
        if b.get("password") == "1357" or b.get("teacher") == "PROF": r = {"ok": True, "data": {"members": NOMS, "name": "Groupe 1", "rev": 1}, "token": "tk-g1"}
        else: r = {"ok": False, "error": "Mot de passe incorrect"}
    if a == "changePassword": r = {"ok": True, "token": "tk-new"} if b.get("teacher") == "PROF" or b.get("password") == "1357" else {"ok": False, "error": "Ancien mot de passe incorrect"}
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(r), headers={"Access-Control-Allow-Origin": "*"})
async def main():
    out = []; errs = []
    def ok(t, c, d=""): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 800}); await c.add_init_script(SEED); await c.route("**/script.google.com/**", faux)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto("http://localhost:8880/eps-autonomie-numerique/acrosport/"); await p.wait_for_timeout(5000)
        await p.click(".epsg button:has-text(\"2GT1 TEST\")"); await p.wait_for_timeout(2500)
        n = await p.evaluate("document.querySelectorAll('#gSel option').length")
        if not n: ok("liste des groupes de la classe (faux script)", False, [x.get("action") for x in CALLS]); 
        else:
            await p.evaluate("(function(){var s=document.getElementById('gSel');s.value=[].filter.call(s.options,function(o){return /Groupe 1/.test(o.textContent)})[0].value})()")
            # clavier de l'appli : ABC, ⇧, P R O F, Valider → « Entrer » touché tout seul
            await p.click("#gPwIn"); await p.wait_for_selector(".epp", timeout=4000)
            await p.evaluate("(function(){var P=document.querySelector('.epp');function k(t){var b=[].filter.call(P.querySelectorAll('.epp-k button'),function(x){return x.textContent.trim()===t})[0];if(b)b.click()}k('ABC');P.querySelector('[data-u]').click();'PROF'.split('').forEach(k);P.querySelector('.ok').click()})()")
            await p.wait_for_timeout(2800)
            r = await p.evaluate("[!document.getElementById('app').classList.contains('hidden'), document.documentElement.classList.contains('epst-on'), !!window.epsIsTeacher&&epsIsTeacher(), String(G&&G.token)]")
            ok("mot de passe enseignant dans le groupe : groupe ouvert pour les élèves, PAS de mode enseignant", r[0] and not r[1] and not r[2] and r[3] == "tk-g1", r)
            await p.click("#profBtn"); await p.wait_for_timeout(600)
            t = await p.evaluate("(document.querySelector('.modal .sheet')||{}).innerText||''")
            ok("⚙ : « déverrouillé par l'enseignant, pas besoin de l'ancien mot de passe »", "déverrouillé par l'enseignant" in t, t[:200])
            async def tape(code):
                await p.wait_for_selector(".epp", timeout=5000)
                await p.evaluate("(function(c){var P=document.querySelector('.epp');function k(t){var b=[].filter.call(P.querySelectorAll('button'),function(x){return x.innerText.trim()===t})[0];if(b)b.click()}for(var i=0;i<c.length;i++)k(c[i]);var o=[].filter.call(P.querySelectorAll('button'),function(x){return /✓|Valider|OK/.test(x.innerText)})[0];if(o)o.click()})('" + code + "')"); await p.wait_for_timeout(500)
            await p.click("#gsPw"); await tape("2468"); await tape("2468"); await p.wait_for_timeout(1500)
            cp = [x for x in CALLS if x.get("action") == "changePassword"]
            ok("changement du mot de passe sans l'ancien (mot de passe enseignant en mémoire), nouveau jeton", cp and cp[-1].get("teacher") == "PROF" and cp[-1].get("newPassword") == "2468" and await p.evaluate("G.token") == "tk-new", cp)
            ok("le mot de passe enseignant n'est jamais enregistré sur la tablette", "PROF" not in await p.evaluate("JSON.stringify(localStorage)"))
        await b.close()
    print("\n".join(("✅ " if o[1] else "❌ ") + o[0] + ("" if o[1] else "  → " + str(o[2])[:300]) for o in out)); print("erreurs de page :", errs or "aucune")
    return all(o[1] for o in out) and not errs
try: r = asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if r else 1)
