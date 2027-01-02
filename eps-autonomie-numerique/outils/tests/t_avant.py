"""📋 Un point avant la leçon (02/01/2027). python3 t_avant.py <racine du dépôt> [captures/]"""
import sys, json, time, subprocess, datetime, unicodedata
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = sys.argv[2] if len(sys.argv) > 2 else ""; OK = []
def ok(n, v, i=None): OK.append(bool(v)); print(("✓ " if v else "✗ ") + n + ("" if v else "  → " + str(i)[:500]))
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8877", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8877/eps-autonomie-numerique/"; N = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Jade MOREAU", "Louis SIMON"]; C = "2GT1 TEST"
D = (datetime.date.today() - datetime.timedelta(days=7)).isoformat(); D0 = (datetime.date.today() - datetime.timedelta(days=14)).isoformat()
ek = lambda n: " ".join(sorted("".join(c for c in unicodedata.normalize("NFD", n.lower()) if not unicodedata.combining(c)).split()))
T = int(time.time() * 1000)
def seed(app):
    L = {"l1": {"id": "l1", "seq": "Séquence 1", "num": "3", "titre": "Monter la balle vite", "statut": "ok", "cls": [C], "sits": [{"t": "La passe à 10", "cons": "x"}, {"t": "Le surnombre", "cons": "y", "crR": "Fixer puis donner", "simp": "Trois contre un"}], "u": T}}
    R = {}
    for i, n in enumerate(N[:5]): R["2gt1|%s|%s" % (D, ek(n))] = {"id": "2gt1|%s|%s" % (D, ek(n)), "cls": C, "day": D, "ek": ek(n), "r": {"l1:s0": 2, "l1:s1": 0 if i < 3 else 1}, "u": T}
    R["v"] = {"id": "v", "cls": C, "day": D0, "ek": ek(N[5]), "r": {"l1:s0": 0}, "u": T}
    E = {"e": {"id": "e", "cls": C, "day": D, "lec": "l1", "el": {ek(N[3]): {"p": 1, "s": 1, "t": 0}, ek(N[0]): {"p": 3, "s": 3, "t": 3}}, "u": T}}
    J = {"j": {"id": "j", "cls": C, "d": D, "mode": "fiche", "lec": "l1", "lu": T - 7 * 864e5, "sits": [], "u": T}}
    S = {"eps.lists.v1": {"items": {"c1": {"id": "c1", "nom": C, "el": N, "ts": 1}}, "pend": {}, "app": {}}, "eps.lecons.%s.v1" % app: {"items": L, "pend": {}}, "eps.lecres.%s.v1" % app: {"items": R, "pend": {}}, "eps.leceval.%s.v1" % app: {"items": E, "pend": {}}, "eps.lecjour.%s.v1" % app: {"items": J, "pend": {}}}
    return "try{if(!localStorage.__s){localStorage.__s=1;const S=" + json.dumps(S) + ";for(const k in S)localStorage.setItem(k,JSON.stringify(S[k]));}}catch(e){}"
PROF = "try{localStorage.setItem('eps.teach.until',String(Date.now()+36e5*9))}catch(e){}"
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for app in ["handball", "crosstraining", "volley"]:
        c = b.new_context(viewport={"width": 1180, "height": 820}, service_workers="block"); c.add_init_script(seed(app) + PROF); p = c.new_page(); er = []; p.on("pageerror", lambda e: er.append(str(e)[:200])); p.goto(B + app + "/"); p.wait_for_timeout(3500)
        d = p.evaluate("c=>EPSLC._test.avData(c)", C)
        ok(app + " : dernière leçon, et pas celle d'avant", d and d["day"] == D and "Monter la balle vite" in d["titre"], d)
        ok(app + " : ce qui a marché, ce qui est à reprendre", [s["p"] for s in d["ok"]] == [100] and [s["p"] for s in d["ko"]] == [20], d)
        ok(app + " : les élèves à aider, le plus en difficulté d'abord, avec la raison", [x["n"] for x in d["A"]] == [N[2], N[0], N[1], N[3]] and "surnombre" in d["A"][0]["w"][0] and "basse" in d["A"][3]["w"][0], d["A"])
        ok(app + " : une seule situation, d'après la moins réussie", d["c"] and "surnombre" in d["c"]["t"] and "Trois contre un" in d["c"]["d"], d["c"])
        p.evaluate("([c,d])=>{EPSLC._test.avOuvre(c)}", [C, D]); p.wait_for_timeout(200); t = p.inner_text("#lc-avant"); ok(app + " : l'écran montre tout", all(x in t for x in ["Ce qui a marché", "À reprendre", "Les élèves à aider", "Une situation à proposer", "Lina MARTIN"]), t)
        if SH: p.screenshot(path=SH + "avant-" + app + ".png")
        p.click("#lc-avant [data-x]"); p.evaluate("c=>EPSD.note&&EPSD.note.set(c,'Reprendre les engagements')", C); p.evaluate("c=>EPSLC._test.avOuvre(c)", C); ok(app + " : la note de l'enseignant en tête", "Reprendre les engagements" in p.inner_text("#lc-avant")); p.click("#lc-avant [data-x]")
        p.goto(B + app + "/?ouvrir=lec&cls=" + C.replace(" ", "%20") + "&d=" + datetime.date.today().isoformat() + "&h=10:00&n="); p.wait_for_timeout(3500); ok(app + " : ligne dans « Leçon du cours »", p.locator("#lc-cours [data-avant]").count() == 1)
        if p.locator("#lc-cours [data-avant]").count():
            if SH: p.screenshot(path=SH + "cours-" + app + ".png")
            p.click("#lc-cours [data-avant]"); ok(app + " : un appui l'ouvre", p.locator("#lc-avant").is_visible()); p.click("#lc-avant [data-x]"); p.click("#lc-cours [data-cx]")
        p.evaluate("EPSP.set('avant_on',0)"); ok(app + " : réglage, ne plus le proposer", p.evaluate("c=>EPSLC._test.avData(c)", C) is None); ok(app + " : aucune erreur", not er, er); c.close()
        if app == "handball":
            c = b.new_context(viewport={"width": 390, "height": 800}, service_workers="block"); c.add_init_script(seed(app)); p = c.new_page(); p.goto(B + app + "/?vue=eleve&reel=1"); p.wait_for_timeout(3000); ok("élève : jamais visible", p.evaluate("c=>!window.EPSLC||EPSLC._test.avData(c)===null||!document.querySelector('[data-avant]')", C) and p.evaluate("c=>window.EPSLC?EPSLC._test.avData(c)===null:true", C)); c.close()
            c = b.new_context(viewport={"width": 390, "height": 800}, service_workers="block"); c.add_init_script(seed(app) + PROF); p = c.new_page(); p.goto(B + app + "/"); p.wait_for_timeout(3000); p.evaluate("c=>EPSLC._test.avOuvre(c)", C); p.wait_for_timeout(200); ok("téléphone : rien ne déborde", p.evaluate("document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('#lc-avant *')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)"))
            if SH: p.screenshot(path=SH + "avant-tel.png")
            c.close()
    b.close()
print("%d/%d" % (sum(OK), len(OK))); srv.terminate(); sys.exit(0 if all(OK) else 1)
