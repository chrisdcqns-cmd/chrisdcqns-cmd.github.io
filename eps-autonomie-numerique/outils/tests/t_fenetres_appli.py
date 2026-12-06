# 🪟 Fenêtres de l'appli à la place des boîtes du navigateur, ↩ petits gestes sans question, 🔣 icônes sobres et formes ✓ ~ ✗ (06/12/2026)
# python3 t_fenetres_appli.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8893", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
JS = """(function(){var d=document.createElement('div');d.id='tz';d.style.cssText='position:fixed;top:0;left:0;z-index:2147483000;background:#fff;padding:6px';d.innerHTML='<button id=b1>🗑 Supprimer</button><button id=b2>Deux</button><button id=b3>Nom</button><button id=b4>Petit</button><button id=b5>Code</button><button id=b6>Copie</button><button id=b7>Alerte</button><p id=pz>Résultat 🟢 et 🟠 et 🔴</p>';document.body.appendChild(d);
window.R={};
document.getElementById('b1').onclick=function(){if(!confirm('Supprimer cette leçon ?'))return;R.b1=(R.b1||0)+1;};
document.getElementById('b2').onclick=function(){R.n2=(R.n2||0)+1;if(!confirm('Première question ?'))return;if(!confirm('Seconde question ?'))return;R.b2=(R.b2||0)+1;};
document.getElementById('b3').onclick=function(){var v=prompt('Nom de la nouvelle séquence :','');if(v==null||!v.trim())return;R.b3=v;};
document.getElementById('b4').onclick=function(){if(!confirm('Remettre le minuteur à zéro ?'))return;R.b4=1;};
document.getElementById('b5').onclick=function(){var v=prompt('Code enseignant');if(v==null)return;R.b5=v;};
document.getElementById('b6').onclick=function(){prompt('Copie :','texte à copier');R.b6=1;};
document.getElementById('b7').onclick=function(){alert('Bonjour');R.b7=1;};})()"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1100, "height": 800})
        await c.add_init_script("window.EPS_DLG_FORCE=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3))}catch(e){}")
        p = await c.new_page(); errs = []; nat = []
        p.on("pageerror", lambda e: errs.append(str(e))); p.on("dialog", lambda d: (nat.append(d.message), asyncio.ensure_future(d.dismiss())))
        await p.goto("http://localhost:8893/eps-autonomie-numerique/escalade/"); await p.wait_for_timeout(2500)
        await p.evaluate(JS); await p.wait_for_timeout(200)
        await p.click("#b1"); await p.wait_for_timeout(200)
        ok("confirm : fenêtre de l'appli, action pas encore faite", await p.locator("#eps-dlg").is_visible() and not await p.evaluate("R.b1"))
        ok("bouton rouge « Supprimer »", "Supprimer" in await p.locator("#eps-dlg [data-y]").inner_text())
        await p.click("#eps-dlg [data-n]"); await p.wait_for_timeout(200)
        ok("Annuler : rien n'est fait", not await p.evaluate("R.b1") and not await p.locator("#eps-dlg").count())
        await p.click("#b1"); await p.wait_for_timeout(150); await p.click("#eps-dlg [data-y]"); await p.wait_for_timeout(250)
        ok("Valider : l'action est faite une fois", await p.evaluate("R.b1") == 1)
        await p.click("#b2"); await p.wait_for_timeout(150); await p.click("#eps-dlg [data-y]"); await p.wait_for_timeout(250)
        ok("deux questions : la seconde s'ouvre", "Seconde" in await p.locator("#eps-dlg").inner_text())
        await p.click("#eps-dlg [data-y]"); await p.wait_for_timeout(250)
        ok("deux questions : action faite une fois", await p.evaluate("R.b2") == 1)
        await p.click("#b3"); await p.wait_for_timeout(150); await p.fill("#eps-dlg input", "Volley 2GT"); await p.click("#eps-dlg [data-y]"); await p.wait_for_timeout(250)
        ok("prompt : la valeur saisie arrive", await p.evaluate("R.b3") == "Volley 2GT")
        await p.click("#b4"); await p.wait_for_timeout(200)
        ok("petit geste : fait sans question", await p.evaluate("R.b4") == 1 and not await p.locator("#eps-dlg").count())
        await p.click("#b5"); await p.wait_for_timeout(250)
        ok("prompt de code : pavé de l'appli", await p.locator(".epp").count() == 1)
        for k in "1234": await p.click('.epp [data-k="%s"]' % k)
        await p.click(".epp .ok"); await p.wait_for_timeout(250)
        ok("code reçu", await p.evaluate("R.b5") == "1234", await p.evaluate("R.b5"))
        await p.click("#b6"); await p.wait_for_timeout(200)
        ok("Copie : fenêtre avec le texte", await p.locator("#eps-dlg textarea, #eps-dlg input").first.input_value() == "texte à copier")
        await p.click("#eps-dlg [data-n]"); await p.click("#b7"); await p.wait_for_timeout(200)
        ok("alert : fenêtre de l'appli", "Bonjour" in await p.locator("#eps-dlg").inner_text() and await p.evaluate("R.b7") == 1)
        await p.click("#eps-dlg [data-y]")
        ok("aucune boîte du navigateur", not nat, nat)
        ok("icône sobre dans un bouton (texte inchangé)", await p.locator("#b1 .eps-e").count() == 1 and (await p.evaluate("document.getElementById('b1').textContent")) == "🗑 Supprimer")
        ok("formes ✓ ~ ✗ sur les pastilles", await p.locator("#pz .eps-s").count() == 3)
        await p.evaluate("document.getElementById('b2').textContent='📋 Copier'"); await p.wait_for_timeout(100)
        ok("bouton réécrit : icône reposée", await p.locator("#b2 .eps-e").count() == 1)
        n = await p.evaluate("document.querySelectorAll('.epst-nav .eps-e').length")
        ok("onglets enseignant : icônes sobres", n >= 5, n)
        ok("aucune erreur de page", not errs, errs)
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
