# 30/11/2026 (« l'ancien style puis le nouveau », « des textes se remettent en forme », « des appuis font bouger l'écran ») : rien ne doit
# bouger ni changer de style après l'affichage, à l'ouverture des applis et aux appuis qui posaient problème (textes ⓘ, boutons agrandis,
# barres de boutons collées, boutons de la barre posés un par un, onglets qui glissent). Mesure faite juste APRÈS chaque affichage.
# python3 t_affichage_stable.py <racine du dépôt>
import asyncio, sys, subprocess, time
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]; PORT = 8861
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
B = "http://localhost:%d/eps-autonomie-numerique/" % PORT
PROBE="""window.__probe=function(ms){return new Promise(function(res){var t0=performance.now(),prev=null,out=[];
 function key(e){var s=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'');var t=(e.textContent||'').trim().slice(0,22);return s+' «'+t+'»'}
 function snap(){var m=new Map();document.querySelectorAll('button,a,h1,h2,h3,p,td,th,input,select,label,.tab,[role=tab]').forEach(function(e){if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;var r=e.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||!r.width)return;var cs=getComputedStyle(e);m.set(e,[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height),cs.borderTopLeftRadius,cs.fontSize,cs.fontWeight,cs.backgroundColor,cs.color,(e.textContent||'').length].join('|'))});return m}
 var mc=new MessageChannel();mc.port1.onmessage=function(){step2()};function step(){mc.port2.postMessage(0)}function step2(){var now=performance.now()-t0;if(document.documentElement.classList.contains('eps-boot')){prev=null;requestAnimationFrame(step);return}var s=snap();if(prev){var ch=[];s.forEach(function(v,e){var p=prev.get(e);if(p&&p!==v)ch.push(key(e)+' : '+p+' → '+v)});var nw=[];s.forEach(function(v,e){if(!prev.has(e))nw.push(key(e))});if(ch.length)out.push({t:Math.round(now),n:ch.length,nouveaux:nw,ex:ch.slice(0,4)})}prev=s;if(now<ms)requestAnimationFrame(step);else res(out)}
 requestAnimationFrame(step)})};"""
# 07/12/2026 : onglets de la refonte (Bibliothèque → Situations, Classe → Équipes ; Vue élève dans le menu ⋯)
CAS = {"escalade": ["Situations", "Suivi"], "danse": ["Situations"], "ccf": ["Situations"], "volley": ["Équipes"], "basket": ["Situations"], "handball": ["Situations"], "biathlon": ["Situations"], "ultimate": ["Situations"], "crosstraining": ["Situations"], "relais": ["Suivi"]}
async def main():
    out = []; errs = []
    def ok(t, c, d=None): out.append((t, bool(c), d))
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        c = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768}, has_touch=True, is_mobile=True)
        await c.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}")
        p = await c.new_page(); p.on("pageerror", lambda x: errs.append(str(x)[:300]))
        await p.goto(B); await p.wait_for_timeout(2000); await p.evaluate("EPSD.demo.create()"); await p.wait_for_timeout(1500)
        await c.add_init_script(PROBE + "addEventListener('DOMContentLoaded',function(){window.__load=__probe(4000)});")
        for app, tabs in CAS.items():
            await p.goto(B + app + "/"); r = await p.evaluate("window.__load")
            # 04/12/2026 : la couleur d'état du 🔄 (à jour / nouvelle version / envois en attente) arrive quand la version est vérifiée : attendu
            r = [x for x in r if not str(x.get("ex", [""])[0]).startswith("button#eps-upd")]
            ok(app + " : rien ne bouge à l'ouverture", not r, [x["ex"][:1] for x in r][:2])
            for lab in tabs:
                r = await p.evaluate("""async(lab)=>{const e=[...document.querySelectorAll('.epst-nav button')].filter(x=>x.offsetParent).find(x=>x.textContent.indexOf(lab)>=0);if(!e)return null;
                    await new Promise(r=>setTimeout(r,300));const pr=__probe(2600);e.click();return (await pr).filter(x=>x.t>40)}""", lab)
                r = [x for x in (r or []) if not str(x.get("ex", [""])[0]).startswith("button.eps-1p")] if r is not None else r  # 07/12/2026 : la classe choisie s'écrit dans la barre unique (même largeur)
                ok(app + " · " + lab + " : rien ne bouge après l'appui", r == [], r and [x["ex"][:1] for x in r][:2])
        await b.close()
    srv.terminate()
    for t, r, d in out: print(("OK " if r else "ÉCHEC ") + t + ("" if r or d is None else "  " + str(d)[:300]))
    print("erreurs :", errs[:5]); sys.exit(0 if all(r for _, r, _ in out) and not errs else 1)
asyncio.run(main())
