# 📅 Agenda Pronote pris en compte partout (07/12/2026, remarque de l'enseignant : ses classes encore affichées jeudi et vendredi alors qu'il est absent)
# accueil (Cette semaine, Prochains cours), EPSD.edtSlots, Emploi du temps (Ma semaine, Grille) ; l'accueil relit l'agenda lui-même.
# python3 t_ical_accueil.py <racine du dépôt>
import re, asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8899", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:8899/eps-autonomie-numerique/"
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-4, 8)]
cells = ",".join("0" for _ in W)
R = [[0, 8, 10, 0, "TPRO", "H", cells], [1, 8, 10, 0, "1GT", "H", cells], [2, 8, 10, 0, "2GT4", "H", cells], [3, 8, 10, 0, "2GT1", "H", cells], [4, 8, 10, 0, "2GT6", "H", cells], [4, 10, 12, 0, "CAP2", "H", cells]]
EDT = {"data": {"T": [["MOI", "#1F5F8B"]], "w": W, "acts": ["Volley-ball"], "R": R, "vac": [], "fer": [], "pa": 0, "inf": [], "AS": [], "annee": "2026-2027", "gen": 1764800000000}}
def utc(d, h): x = datetime.datetime(d.year, d.month, d.day, h).astimezone(datetime.timezone.utc); return x.strftime("%Y%m%dT%H%M%SZ")
thu, fri = mon + datetime.timedelta(days=3), mon + datetime.timedelta(days=4)
ICS = "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0",
  "BEGIN:VEVENT", "DTSTART:" + utc(mon, 8), "DTEND:" + utc(mon, 10), "SUMMARY:ED.PHYSIQUE & SPORT. - TPRO", "CATEGORIES:Cours", "END:VEVENT",
  "BEGIN:VEVENT", "DTSTART;VALUE=DATE:" + thu.strftime("%Y%m%d"), "DTEND;VALUE=DATE:" + fri.strftime("%Y%m%d"), "SUMMARY:Abs personnelle", "CATEGORIES:Absence", "END:VEVENT",
  "BEGIN:VEVENT", "DTSTART:" + utc(fri, 8), "DTEND:" + utc(fri, 10), "SUMMARY:Cours annulé : ED.PHYSIQUE & SPORT. - 2GT6", "CATEGORIES:Cours - Cours annulé", "END:VEVENT",
  "BEGIN:VEVENT", "DTSTART:" + utc(fri, 10), "DTEND:" + utc(fri, 12), "SUMMARY:Prof. absent : ED.PHYSIQUE & SPORT. - CAP2", "CATEGORIES:Cours - Prof. absent", "END:VEVENT", "END:VCALENDAR"])
URL = "https://exemple.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=TEST"
T = "window.EPS_H2=1;try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',%s);localStorage.setItem('eps.edt.moi','MOI');if(!localStorage.getItem('eps.icalcfg.v1'))localStorage.setItem('eps.icalcfg.v1',JSON.stringify({items:{u:{id:'u',v:%s,u:Date.now()}},pend:{},since:0}))}catch(e){}" % (json.dumps(json.dumps(EDT)), json.dumps(URL))
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:400]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1400, "height": 900}); await c.add_init_script(T)
        n = {"k": 0}
        async def ical(r): n["k"] += 1; await r.fulfill(status=200, body=ICS, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "text/calendar"})
        await c.route("**/ical/**", ical)
        def jours(t):  # 13/12/2026 : « Lun 7 » puis une ligne par cours (« 2GT1 · Badminton 3/8 »), motif Pronote à la suite
            D = {}; cur = None
            for l in t.split("\n"):
                l = l.strip(); m = re.match(r"^(Lun|Mar|Mer|Jeu|Ven) \d+(.*)$", l)
                if m: cur = m.group(1); r = m.group(2).strip(" ·"); D[cur] = [r] if r else []; continue
                if cur and l: D[cur].append(l.strip(" ·"))
            return D
        nl = lambda D, j: len([x for x in D.get(j, []) if " · " in x and not re.search("annulé|absent", x)])
        p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
        await p.goto(B); await p.wait_for_timeout(1800)
        avant = await p.locator("#eps-h2 .wk").inner_text()
        ok("avant la lecture de l'agenda : jeudi et vendredi comptés", nl(jours(avant), "Jeu") == 1 and nl(jours(avant), "Ven") == 2, avant)
        await p.wait_for_timeout(3200)
        ok("l'accueil relit l'agenda Pronote lui-même (lien du partage)", n["k"] >= 1 and await p.evaluate("!!localStorage.getItem('eps.edt.ical.v1')"), n)
        wk = await p.locator("#eps-h2 .wk").inner_text()
        ok("Cette semaine : jeudi = absent, plus de leçon", any("absent (Pronote)" in x for x in jours(wk).get("Jeu", [])) and "2GT1" not in wk, wk)
        ok("Cette semaine : vendredi, cours annulés retirés", nl(jours(wk), "Ven") != 2 and "annulé" in wk, wk)
        ok("Cette semaine : lundi à mercredi inchangés", all(nl(jours(wk), j) == 1 for j in ["Lun", "Mar", "Mer"]), wk)
        ok("total de la semaine sans les cours annulés", "3 leçons" in await p.locator("#eps-h2 aside").inner_text(), await p.locator("#eps-h2 aside").inner_text())
        sl = await p.evaluate("(function(a){return EPSD.edtSlots(null,null,a,20).filter(function(x){return x.at<a+7*864e5}).map(function(x){return x.cls}).join(',')})(%d)" % int(time.mktime(mon.timetuple()) * 1000))
        ok("EPSD.edtSlots : ni 2GT1, ni 2GT6, ni CAP2 cette semaine", sl == "TPRO,1GT,2GT4", sl)
        await p.goto(B + "edt/"); await p.wait_for_timeout(2500)
        tx = (await p.locator(".days").inner_text()).replace("\n", " ")
        ok("Emploi du temps, Ma semaine : cours du jeudi barré « Absence · Pronote »", "Absence · Pronote" in tx and "Cours annulé · Pronote" in tx, tx[-500:])
        ok("Ma semaine : heures de la semaine sans les cours annulés", "≈ 6 h" in await p.inner_text("#app"), "")
        await p.click(".tabs [data-tab=grille]"); await p.wait_for_timeout(400)
        ok("Grille : cours annulés hachurés", await p.locator(".grid .b s").count() == 3, await p.locator(".grid .b s").count())
        ok("aucune erreur de page", not errs, errs)
        await b.close()
    srv.terminate(); print("%d / %d" % (sum(out), len(out))); sys.exit(0 if all(out) else 1)
asyncio.run(main())
