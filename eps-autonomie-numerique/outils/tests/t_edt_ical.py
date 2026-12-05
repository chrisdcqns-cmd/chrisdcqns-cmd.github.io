# 📅 EDT · agenda Pronote en direct (.ics) : lecture directe ou par le script commun, cours annulés / absents de l'EDT dans Ma semaine (05/12/2026)
# python3 t_edt_ical.py <racine du dépôt>   (lien et agenda fictifs)
import asyncio, sys, subprocess, time, json, datetime
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8890", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
today = datetime.date.today(); mon = today - datetime.timedelta(days=today.weekday())
W = [(mon + datetime.timedelta(weeks=k)).isoformat() for k in range(-10, 12)]
R = [[0, 8, 10, 0, "2GT4", "", ",".join("0" for _ in W)], [1, 10, 12, 0, "1GT", "", ",".join("0" for _ in W)]]
EDT = {"data": {"T": [["MOI", "#1F5F8B"]], "w": W, "acts": ["Volley-ball"], "R": R, "vac": [], "fer": [], "pa": 0, "inf": [], "AS": [], "annee": "2026-2027", "gen": 1764800000000}}
def utc(d, h): x = datetime.datetime(d.year, d.month, d.day, h).astimezone(datetime.timezone.utc); return x.strftime("%Y%m%dT%H%M%SZ")
tue, wed = mon + datetime.timedelta(days=1), mon + datetime.timedelta(days=2)
ICS = "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0",
  "BEGIN:VEVENT", "DTSTART:" + utc(mon, 8), "DTEND:" + utc(mon, 10), "SUMMARY:ED.PHYSIQUE & SPORT. - 2GT4", "CATEGORIES:Cours", "END:VEVENT",
  "BEGIN:VEVENT", "DTSTART:" + utc(tue, 10), "DTEND:" + utc(tue, 12), "SUMMARY:Cours annulé : ED.PHYSIQUE & SPORT. - 1GT", "CATEGORIES:Cours - Cours annulé", "END:VEVENT",
  "BEGIN:VEVENT", "DTSTART:" + utc(wed, 14), "DTEND:" + utc(wed, 16), "SUMMARY:ED.PHYSIQUE & SPORT. - TMELEC", "CATEGORIES:Cours - Exceptionnel", "END:VEVENT", "END:VCALENDAR"])
URL = "https://exemple.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=TEST"
T = "try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.edt.v1',%s);localStorage.setItem('eps.edt.moi','MOI')}catch(e){}" % json.dumps(json.dumps(EDT))
out = []
def ok(t, c, d=""): out.append(bool(c)); print(("✅ " if c else "❌ ") + t + ("" if c else "  → " + str(d)[:300]), flush=True)
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for mode in ("direct", "script"):
            c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 900}); await c.add_init_script(T)
            if mode == "direct": await c.route("**/ical/**", lambda r: r.fulfill(status=200, body=ICS, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "text/calendar"}))
            else:
                await c.route("**/ical/**", lambda r: r.abort())
                await c.add_init_script("var _i=setInterval(function(){if(window.EPSD){clearInterval(_i);EPSD.ask=function(p){return Promise.resolve({ok:true,icalv:1,ical:%s})}}},20)" % json.dumps(ICS))
            p = await c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
            await p.goto("http://localhost:8890/eps-autonomie-numerique/edt/"); await p.wait_for_timeout(2500)
            await p.click(".tabs [data-tab=cfg]"); await p.wait_for_timeout(300)
            await p.click("[data-cfg=ical]"); await p.wait_for_timeout(300)
            await p.fill("#ic-u", URL); await p.click("#ic-ok"); await p.wait_for_timeout(2500)
            await p.click(".tabs [data-tab=sem]"); await p.wait_for_timeout(500)
            tx = await p.locator(".days").inner_text()
            ok(mode + " : agenda lu (bandeau 📅 Pronote)", "lu " in await p.locator(".icbar").inner_text(), await p.locator(".icbar").inner_text())
            ok(mode + " : cours annulé signalé le mardi", "Cours annulé" in tx and "1GT" in tx, tx[:400])
            ok(mode + " : cours exceptionnel absent de l'EDT signalé", "exceptionnel" in tx.lower() and "TMELEC" in tx)
            ok(mode + " : cours identique non signalé", tx.count("2GT4") == 1, tx.count("2GT4"))
            ok(mode + " : lien rangé dans le partage (une fois pour tous les appareils)", await p.evaluate("(function(){var V=JSON.parse(localStorage.getItem('eps.icalcfg.v1'));return V.items.u.v+'|'+(V.pend.u>0)})()") == URL + "|true")
            ok(mode + " : aucune erreur de page", not errs, errs); await c.close()
        c = await b.new_context(service_workers="block", viewport={"width": 1280, "height": 900}); await c.add_init_script(T)
        await c.add_init_script("if(!localStorage.getItem('eps.icalcfg.v1'))localStorage.setItem('eps.icalcfg.v1',JSON.stringify({items:{u:{id:'u',v:%s,u:Date.now()}},pend:{},since:0}))" % json.dumps(URL))
        await c.route("**/ical/**", lambda r: r.fulfill(status=200, body=ICS, headers={"Access-Control-Allow-Origin": "*", "Content-Type": "text/calendar"}))
        p = await c.new_page(); await p.goto("http://localhost:8890/eps-autonomie-numerique/edt/"); await p.wait_for_timeout(4000)
        await p.wait_for_timeout(3000); dbg = await p.evaluate("[(document.querySelector('.icbar')||{}).innerText, localStorage.getItem('eps.icalcfg.v1')]")
        ok("autre appareil : lien reçu par le partage, agenda lu sans rien coller", "Cours annulé" in await p.locator(".days").inner_text(), dbg)
        await c.close()
        await b.close()
try: asyncio.run(main())
finally: srv.terminate()
sys.exit(0 if all(out) else 1)
