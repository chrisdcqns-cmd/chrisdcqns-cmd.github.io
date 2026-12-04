# Tournoi piloté par la tablette de l'enseignant, deux tablettes de terrain (29/11/2026).
# La synchro est simulée en fusionnant le magasin eps.tournoi.v1 entre les trois tablettes (le plus récent l'emporte, élément par élément).
# python3 t_tournoi_pilote.py <racine du dépôt>
import asyncio, sys, subprocess, time, json
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT = sys.argv[1]
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8843", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
U = "http://localhost:8843/eps-autonomie-numerique/tournoi/"
K = "eps.tournoi.v1"
async def store(p): return await p.evaluate("k=>JSON.parse(localStorage.getItem(k)||'{\"items\":{}}')", K)
async def sync(pages):
    S = [await store(p) for p in pages]; I = {}
    for V in S:
        for k, o in V.get("items", {}).items():
            if k not in I or (o.get("u") or 0) > (I[k].get("u") or 0): I[k] = o
    for p, V in zip(pages, S):
        V["items"] = I; V["pend"] = {}
        await p.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))", [K, V])
async def main():
    out = []; errs = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        ct = await b.new_context(service_workers="block", viewport={"width": 1024, "height": 768})
        await ct.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+36e5))}catch(e){}")
        T = await ct.new_page(); E = []
        for _ in range(2):
            c = await b.new_context(service_workers="block", viewport={"width": 800, "height": 1200})
            E.append(await c.new_page())
        for p in [T] + E:
            p.on("pageerror", lambda x: errs.append(str(x)[:300])); p.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await p.goto(U); await p.wait_for_timeout(1200)
        out.append(("élève : pas de « Nouveau tournoi »", await E[0].locator("#nw").count() == 0))
        out.append(("enseignant : « Nouveau tournoi »", await T.locator("#nw").count() == 1))
        tid = await T.evaluate("""()=>{var T={id:'tpil',k:'t',nom:'Pilote',act:'badminton',fmt:'roi',P:[],o:{terrains:2,cible:11,duree:0,pv:1,pn:0,pd:0,or:{on:false},bonus:{on:false},tdm:false},M:[],at:Date.now()};
          ['A','B','C','D','E'].forEach(function(n,i){T.P.push({id:'p'+i,n:n,m:[n]})}); EPSTN.start(T); EPSTN.put(T); return T.id}""")
        await sync([T] + E)
        for p in [T] + E:
            await p.reload(); await p.wait_for_timeout(900); await p.locator('[data-op="tpil"]').click(); await p.wait_for_timeout(200)
        await E[0].locator('[data-ter="1"]').click(); await E[1].locator('[data-ter="2"]').click(); await E[0].wait_for_timeout(200)
        out.append(("tablette de terrain : un seul terrain affiché, en grand", await E[0].locator(".courts.one .ct").count() == 1))
        tu = (await store(E[0]))["items"]["tpil"]["u"]
        for _ in range(11): await E[0].locator("[data-pl]").first.click()
        for _ in range(5): await E[1].locator("[data-pl]").nth(1).click()
        out.append(("score affiché sur la tablette du terrain 1", (await E[0].locator(".sc").first.inner_text()).strip() == "11"))
        out.append(("la tablette de terrain n'écrit jamais le tournoi", (await store(E[0]))["items"]["tpil"]["u"] == tu and (await store(E[1]))["items"]["tpil"]["u"] == tu))
        await E[0].locator("[data-fin]").first.click(); await E[0].wait_for_timeout(200)
        out.append(("fin envoyée : « Score envoyé »", "Score envoyé" in await E[0].locator(".courts").inner_text()))
        await sync([T] + E); await T.wait_for_timeout(3600)
        V = (await store(T))["items"]; t = V["tpil"]
        m1 = [m for m in t["M"] if m["c"] == 1]; fin = [m for m in m1 if m["st"] == "fin"]; jeu2 = [m for m in t["M"] if m["c"] == 2 and m["st"] == "jeu"]
        out.append(("enseignant : match du terrain 1 terminé 11-0 et suivant lancé", len(fin) == 1 and fin[0]["sa"] == 11 and any(m["st"] == "jeu" for m in m1), [(m["sa"], m["sb"], m["st"]) for m in m1]))
        out.append(("enseignant : les deux terrains marquent sans s'écraser (terrain 2 : 0-5)", len(jeu2) == 1 and jeu2[0]["sb"] == 5))
        out.append(("scores repris puis effacés", not any(k.startswith("s|") and not o.get("del") for k, o in V.items())))
        await sync([T] + E); await E[0].wait_for_timeout(3600)
        out.append(("tablette du terrain 1 : nouveau match à 0-0", [s.strip() for s in await E[0].locator(".sc").all_inner_texts()] == ["0", "0"]))
        out.append(("tablette du terrain 2 : garde 0-5", [s.strip() for s in await E[1].locator(".sc").all_inner_texts()] == ["0", "5"]))
        out.append(("pas de débordement (tablette de terrain)", not await E[0].evaluate("document.documentElement.scrollWidth>innerWidth+1")))
        await b.close()
    srv.terminate(); ko = 0
    for o in out:
        print(("OK " if o[1] else "ÉCHEC ") + o[0], *(o[2:] if len(o) > 2 else [])); ko += not o[1]
    print("erreurs de page:", errs); sys.exit(1 if ko or errs else 0)
asyncio.run(main())
