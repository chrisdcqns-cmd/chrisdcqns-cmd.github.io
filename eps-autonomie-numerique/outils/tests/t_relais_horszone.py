"""Transmission après la zone : la cause décide du sens de la marque (demande de l'enseignant, 02/01/2027). python3 t_relais_horszone.py ~/appli"""
import sys, subprocess, time, socket
from playwright.sync_api import sync_playwright
RACINE = sys.argv[1] if len(sys.argv) > 1 else "."
s = socket.socket(); s.bind(("", 0)); PORT = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", RACINE], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
R = []
def ok(n, v, d=""): R.append(bool(v)); print("✓" if v else "✗", n, "" if v else d)
# réponse → (pleine vitesse ?, sens attendu, situation)
ATT = {"Le donneur a ralenti": ("Non", "garde", "relache"), "Le receveur était trop loin devant et a dû ralentir": ("Non", "avance", "chatsouris"), "Le receveur n'est pas parti au bon moment": ("Non", "garde", "departreceveur"),
       "Le donneur était derrière et a attendu": ("Oui", "recule", "departreceveur"), "Le donneur a mis du temps à rattraper le receveur": ("Oui", "avance", "chatsouris"), "Erreur de transmission": ("Oui", "garde", "transarret")}
with sync_playwright() as pw:
    b = pw.chromium.launch(); p = b.new_page(); E = []; p.on("pageerror", lambda x: E.append(str(x)[:200])); p.goto(f"http://localhost:{PORT}/eps-autonomie-numerique/relais/"); p.wait_for_timeout(2500)
    X = p.evaluate("""()=>{const sv=lastPairCourse,o=[];for(const [dv,L] of [["Non",DIAG[HZ].whys],["Oui",DIAG[HZ].oui]])for(const w of L){resetST();ST.zone=HZ;ST.dv=dv;const a=diagResult().done;ST.dw=w[0];const r=diagResult();
      const M=[5,1].map(pm=>{lastPairCourse=()=>({conseil:r.conseil,recul:r.recul,pm});const m=markFor(1,2);return [m.act,m.np]});
      o.push({dv,dw:w[0],avant:a,c:r.conseil,d:r.done,M,dit:[pmDit(r.conseil,r.recul,5,10),pmDit(r.conseil,r.recul,1,10)],sit:sitFor(r.conseil),court:essCourt(r.conseil),cs:consShort(r.conseil)})}lastPairCourse=sv;resetST();return o}""")
    ok("six causes, trois par réponse", {x["dw"]: x["dv"] for x in X} == {k: v[0] for k, v in ATT.items()}, X)
    for x in X:
        dv, act, sit = ATT[x["dw"]]; np = {"garde": 5, "avance": 4, "recule": 6}[act]
        ok(f"{x['dw']} → {act}", not x["avant"] and x["d"] and x["M"][0] == [act, np] and x["sit"] == sit and x["court"] and x["cs"], x)
        ok(f"   au plot 1 : {x['M'][1]}", x["M"][1] == (["recule", 2] if act == "recule" else ["garde", 1]) and (act != "avance" or "autre ordre" in x["dit"][1]), x)
    o = p.evaluate("(()=>{const sv=lastPairCourse;lastPairCourse=()=>({conseil:'Recule ta prise de marque de 3 mètres',recul:3,pm:4});const m=markFor(1,2);lastPairCourse=sv;return [m.act,m.np]})()"); ok("ancienne course : encore lue", o == ["recule", 7], o)
    ok("aucune erreur", not E, E); b.close()
srv.terminate(); print(f"{sum(R)} ✓ · {len(R)-sum(R)} ✗"); sys.exit(0 if all(R) else 1)
