# 🔔 Rappel des dispensés sur le téléphone (13/12/2026, demande de l'enseignant : « 15 min avant le cours du dispensé, la fin de la dispense et le motif ») :
# chiffrement Web Push (RFC 8291) vérifié en le déchiffrant avec http_ece (bibliothèque de référence), signature VAPID (ES256) vérifiée,
# plan des rappels (cours de l'emploi du temps avec un dispensé, 15 min avant, texte), envoi du plan au script commun, lien de la notification.
# Usage : python3 t_rappel_dispenses.py <racine du dépôt>   (pip install http_ece cryptography)
import asyncio, sys, subprocess, time, json, os, base64, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
import http_ece
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8869", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8869/eps-autonomie-numerique/"; R = []
def ok(n, c, d=""): R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:300]), flush=True)
u64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode(); d64 = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
# abonné fictif (clés du « téléphone »)
pk = ec.generate_private_key(ec.SECP256R1()); pub = pk.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint); auth = os.urandom(16)
SUB = {"id": "rp|s|test", "k": "rps", "ep": "https://web.push.apple.com/QAbc123", "p256dh": u64(pub), "auth": u64(auth), "at": 1, "dev": "iPhone"}
# emploi du temps : l'enseignant DUPONT a 2GT5 tous les jours de la semaine à 10 h et TPRO (= TMELEC + TTBMA) à 14 h
T = datetime.date.today(); mon = T - datetime.timedelta(days=T.weekday()); W = [(mon + datetime.timedelta(weeks=i)).isoformat() for i in range(4)]
rows = [[d, 10, 12, 0, "2GT5", "", ",".join(["0.0"] * 4)] for d in range(5)] + [[d, 14, 16, 0, "TPRO", "", ",".join(["1.0"] * 4)] for d in range(5)]
EDT = {"T": [["DUPONT"]], "w": W, "acts": ["Badminton", "Escalade"], "inf": [["s", "Salle"]], "R": rows, "vac": [], "fer": []}
dem = (T + datetime.timedelta(days=1)); fin = (T + datetime.timedelta(days=10))
DISP = {"items": {"d1": {"id": "d1", "classe": "2GT5", "nom": "Alice DUPONT", "du": T.isoformat(), "au": fin.isoformat(), "ty": "partiel", "motif": "entorse", "upd": 5},
                  "d2": {"id": "d2", "classe": "TMELEC", "nom": "Emma MOREAU", "du": T.isoformat(), "au": T.isoformat(), "ty": "total", "motif": "", "upd": 6}}, "pend": {}}
SEED = """try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));
localStorage.setItem('eps.share.v1',JSON.stringify({url:'https://script.google.com/macros/s/TEST/exec',key:'CLE-TEST-123456'}));
localStorage.setItem('eps.edt.v1',JSON.stringify({data:%s,u:7}));localStorage.setItem('eps.edt.moi','DUPONT');localStorage.setItem('eps.disp.v1',%s);
var C=JSON.parse(localStorage.getItem('eps.console.v1')||'{"items":{},"pend":{}}');C.items['al|tpro']={id:'al|tpro',k:'al',edt:'TPRO',cls:['TMELEC','TTBMA']};C.items['rp|s|test']=%s;localStorage.setItem('eps.console.v1',JSON.stringify(C));}catch(e){}""" % (json.dumps(EDT), json.dumps(json.dumps(DISP)), json.dumps(SUB))
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"]); errs = []; posts = []
        c = await b.new_context(viewport={"width": 1138, "height": 712}, service_workers="block"); await c.add_init_script(SEED)
        async def route(rt):
            if rt.request.method == "POST":
                try: posts.append(json.loads(rt.request.post_data))
                except Exception: pass
            await rt.fulfill(status=200, body="{}", content_type="text/javascript")
        await c.route("**/script.google.com/**", route)
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:200]))
        await p.goto(B); await p.wait_for_timeout(3000)
        # 1. chiffrement RFC 8291 : déchiffré par http_ece avec la clé privée du « téléphone »
        body = await p.evaluate("(s)=>EPSRAP.chiffre(s, JSON.stringify({t:'🩹 2GT5 à 10 h 00', b:'• Alice DUPONT : inapte partiel — entorse'})).then(u=>btoa(String.fromCharCode.apply(null,u)))", SUB)
        try: clair = http_ece.decrypt(base64.b64decode(body), private_key=pk, auth_secret=auth, version="aes128gcm").decode()
        except Exception as e: clair = "ERREUR " + repr(e)
        ok("chiffrement Web Push : le « téléphone » déchiffre la notification", "Alice DUPONT" in clair and "entorse" in clair, clair)
        # 2. signature VAPID ES256 vérifiée avec la clé publique publiée
        jw = await p.evaluate("()=>EPSRAP.vapid(true).then(V=>EPSRAP.jwt(V,'https://web.push.apple.com',Date.now()+3600e3).then(t=>({t:t,pub:V.pub})))")
        h, cl, sg = jw["t"].split("."); vk = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), d64(jw["pub"])); raw = d64(sg)
        try: vk.verify(encode_dss_signature(int.from_bytes(raw[:32], "big"), int.from_bytes(raw[32:], "big")), (h + "." + cl).encode(), ec.ECDSA(hashes.SHA256())); sig_ok = True
        except Exception as e: sig_ok = repr(e)
        claims = json.loads(d64(cl)); ok("signature VAPID valide, aud = origine d'Apple, sub renseigné", sig_ok is True and claims["aud"] == "https://web.push.apple.com" and claims["sub"].startswith("https://"), (sig_ok, claims))
        # 3. plan : dispensés 15 min avant (seulement s'il y en a), chaque cours 5 min avant la sonnerie ; classe reliée (TPRO = TMELEC + TTBMA)
        E = await p.evaluate("()=>{var t=new Date();t.setHours(0,0,0,0);return EPSRAP.envois(EPSRAP.cours(t,21)).map(x=>({at:x.at,st:x.c.st,en:x.c.en,cls:x.c.cls,x:x.p}))}")
        Dd = [x for x in E if x["x"]["g"].startswith("eps-disp")]; Co = [x for x in E if x["x"]["g"].startswith("eps-cours")]
        ok("rappels des dispensés : 15 min avant le début du cours", len(Dd) > 0 and all(x["st"] - x["at"] == 15 * 60000 for x in Dd), Dd[:2])
        Fi = [x for x in E if x["x"]["g"].startswith("eps-fin")]
        ok("rappel de fin de cours (14/12/2026) : 10 min avant la fin, « Fin du cours dans 10 min », heure de fin", len(Fi) > 0 and all(x["en"] - x["at"] == 10 * 60000 for x in Fi) and all("Fin du cours dans 10 min" in x["x"]["t"] and "Fin à " in x["x"]["b"] for x in Fi), Fi[:2])
        ok("rappel de chaque cours : 5 min avant, avec la salle et les dispensés", len(Co) > len(Dd) and all(x["st"] - x["at"] == 5 * 60000 for x in Co) and any("📍 Salle" in x["x"]["b"] and "Alice DUPONT (partiel)" in x["x"]["b"] for x in Co) and any("Aucun dispensé" in x["x"]["b"] for x in Co), Co[:2])
        tp = [x for x in Dd if x["cls"] == "TPRO"]
        ok("TPRO (classe reliée à TMELEC) : Emma, seulement le jour de sa dispense", len(tp) == (1 if T.weekday() < 5 and datetime.datetime.now().hour < 14 else 0) and all("Emma MOREAU" in x["x"]["b"] and "aujourd'hui seulement" in x["x"]["b"] for x in tp), tp)
        g = [x for x in Dd if x["cls"] == "2GT5"]
        ok("2GT5 : texte avec élève, inapte partiel, fin et motif", g and "Alice DUPONT : inapte partiel, jusqu'au" in g[0]["x"]["b"] and "entorse" in g[0]["x"]["b"] and g[0]["x"]["t"].startswith("🩹 2GT5 à 10 h 09 · Badminton"), g[:1])
        ok("lien de la notification : fenêtre Dispenses sur la classe", g and g[0]["x"]["u"] == "/eps-autonomie-numerique/?ouvrir=dispenses&cls=2GT5", g[:1])
        # sonneries : la sonnerie la plus proche de l'heure de l'emploi du temps (10 h 00 → 9 h 55)
        sn = await p.evaluate("()=>{var V=JSON.parse(localStorage.getItem('eps.param.v1')||'{\"items\":{}}');V.items=V.items||{};V.items['accueil|sonneries2']={id:'accueil|sonneries2',v:['8:00','9:55','14:00'],u:Date.now()};localStorage.setItem('eps.param.v1',JSON.stringify(V));var d=new Date();return new Date(EPSRAP.sonne(d,10)).getHours()+':'+new Date(EPSRAP.sonne(d,10)).getMinutes()+' '+new Date(EPSRAP.sonne(d,11)).getHours()+':'+new Date(EPSRAP.sonne(d,11)).getMinutes()}")
        ok("heures des sonneries : 10 h de l'emploi du temps → 9 h 55 ; 11 h (aucune sonnerie proche) reste 11 h", sn == "9:55 11:0", sn)
        await p.evaluate("()=>{var V=JSON.parse(localStorage.getItem('eps.param.v1'));delete V.items['accueil|sonneries2'];localStorage.setItem('eps.param.v1',JSON.stringify(V))}")
        hf = await p.evaluate("()=>{var d=new Date(),f=t=>{t=new Date(t);return t.getHours()+':'+('0'+t.getMinutes()).slice(-2)};return [f(EPSRAP.sonne(d,10)),f(EPSRAP.fin(d,10,11)),f(EPSRAP.sonne(d,17)),f(EPSRAP.fin(d,17,18)),f(EPSRAP.sonne(d,13)),f(EPSRAP.fin(d,13,14))].join(' ')}")
        h3 = await p.evaluate("()=>{var d=new Date();d.setHours(0,0,0,0);var c={s1:EPSRAP.sonne1(d,10),st:EPSRAP.sonne(d,10),en:EPSRAP.fin(d,10,11)};return EPSRAP.horaires(c)}")
        ok("rappel : 1re sonnerie (fin de récréation), début et fin du cours", h3 == "⏱ 1re sonnerie 10 h 07 · début 10 h 09 · fin 11 h 04", h3)
        ok("horaires du lycée par défaut (30/11/2026) : 10 h → 10:09-11:04, 17 h → 17:05-18:00, 13 h → 13:01-13:56", hf == "10:09 11:04 17:05 18:00 13:01 13:56", hf)
        # 4. envoi du plan au script : corps chiffré pour le téléphone, en-têtes Web Push, heures du cours en clair (vérification Pronote)
        n = await p.evaluate("()=>EPSRAP.plan(true)"); await p.wait_for_timeout(500)
        pl = [x for x in posts if "rap" in x and not x["rap"].get("test")]
        L = pl[-1]["rap"]["list"] if pl else []
        ok("plan envoyé au script : un envoi par rappel et par appareil", pl and len(L) == len(E) and n == len(E), (n, len(L), len(E)))
        if L:
            x = L[0]; dec = json.loads(http_ece.decrypt(base64.b64decode(x["b"]), private_key=pk, auth_secret=auth, version="aes128gcm").decode())
            ok("chaque envoi : adresse du téléphone, en-têtes Web Push, heures du cours, texte lisible seulement par le téléphone", x["url"] == SUB["ep"] and x["h"]["Content-Encoding"] == "aes128gcm" and x["h"]["Authorization"].startswith("vapid t=") and x["s"] > x["at"] and x["e"] > x["s"] and "DUPONT" not in json.dumps(x) and "MOREAU" not in json.dumps(x) and dec["t"].startswith(("🩹", "🔔")), (x.get("s"), x.get("e"), dec))
        n2 = await p.evaluate("()=>EPSRAP.plan(false)"); ok("rien de renvoyé si rien n'a changé", n2 is None, n2)
        # 5. lien ?ouvrir=dispenses&cls=2GT5
        await p.goto(B + "?ouvrir=dispenses&cls=2GT5")
        try: await p.wait_for_selector("#epsd-w [data-rs].on", timeout=10000)
        except Exception: pass
        ok("le lien ouvre la fenêtre Dispenses sur 2GT5", await p.locator("#epsd-w [data-rs='c:2GT5'].on").count() == 1, await p.evaluate("(()=>{var w=document.getElementById('epsd-w');return [location.href, !!w, w?[...w.querySelectorAll('[data-rs]')].map(b=>b.dataset.rs+(b.classList.contains('on')?'*':'')).join(','):'', document.querySelectorAll('.epsd-ov').length]})()"))
        # 6. carte des Réglages
        await p.evaluate("document.getElementById('epsd-w')&&document.getElementById('epsd-w').remove();EPSR.open('tab')"); await p.wait_for_timeout(1200)
        t = await p.evaluate("(document.querySelector('#epsr-w [data-rap]')||{}).innerText||''")
        ok("Réglages → Tablettes : carte du rappel (appareil abonné, test)", "iPhone" in t and await p.locator("#er-rap-test").count() == 1, t)
        ok("aucune erreur", not errs, errs); await b.close()
try: asyncio.run(main())
finally: srv.terminate()
print("%d ✓ · %d ✗" % (sum(R), len(R) - sum(R))); sys.exit(0 if all(R) else 1)
