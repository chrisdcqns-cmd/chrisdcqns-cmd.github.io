# 🧗 Escalade, « Le mur » (01/01/2027) : deuxième façon de renseigner une grimpe, à côté de « La liste ».
# Même grimpe des deux façons (champs et valeurs), appuis comptés, bascule retenue, réglage de l'enseignant, permis d'assurer, ligne rouge,
# éléments obligatoires, glisser du prénom, cibles de 48 px, rien ne déborde, aucune erreur.
#   python3 outils/tests/t_esc_mur.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import sys, subprocess, time, json, os
import pret
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:8871/eps-autonomie-numerique/escalade/"; res = []; errs = []
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Emma BLANC"]
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else "→ " + str(x)[:400], flush=True)
INIT = """%stry{if(!localStorage.getItem('tt')){localStorage.setItem('tt','1');localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:%s,u:1}},pend:{},since:0}));}localStorage.setItem('eps.teach.until','0')}catch(e){}"""
SEED = """o=>{const k=CL.find(c=>c.nom=='2GT6'),d=today(),L={id:'L1',cl:k.id,d,min:4,obj:'',cr:o.cr||ALL,req:o.req||[],sit:o.sit||[]};CF.lec=[L];CF.sea=clone(L);CF.sel=k.id;const el=k.el.slice(0,o.n||3);CF.bel={};R.length=0;
 CF.gps=[{id:'g1',cl:k.id,d,el,ts:1}];CF.grp={cl:k.id,d,el,gid:'g1'};S.T=false;S.mo='';fresh();document.querySelectorAll('.epsg').forEach(x=>x.remove());save();S.t='gr';render();scrollTo(0,0);return el}"""
PETIT = """()=>[...document.querySelectorAll('.mur button,.mu-bas button')].filter(b=>b.offsetParent&&!b.closest('.mu-e,.redl,.optm,.sg')).map(b=>[b.className||b.textContent,Math.round(b.getBoundingClientRect().width),Math.round(b.getBoundingClientRect().height)]).filter(x=>x[0].indexOf('p')!=0&&(x[1]<48||x[2]<48)&&x[0]!='')"""
HORS = """()=>[...document.querySelectorAll('.mur *')].filter(e=>e.offsetParent&&!e.closest('svg')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.className).slice(0,5)"""
COUPE = """()=>[...document.querySelectorAll('.mu-s b,.mu-go b,.mu-go small,.mu-v b,.mu-v small,.mu-k small,.mu-sol,.mu-t,.mu-bas button,.mu-ch .chip span')].filter(e=>e.offsetParent&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline'||e.scrollHeight>e.clientHeight+3)).map(e=>e.className+' '+e.textContent).slice(0,5)"""
try:
  with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(w, h, tr=1, tac=True):
        c = b.new_context(service_workers="block", viewport=dict(width=w, height=h), has_touch=tac); c.add_init_script(INIT % ("window.EPS_TR=1;" if tr else "", json.dumps(NOMS)))
        p = c.new_page(); p.on("pageerror", lambda e: errs.append(f"{w} " + str(e)[:200])); p.goto(U); p.wait_for_timeout(5000); return p
    def seed(p, **o): el = p.evaluate(SEED, o); p.wait_for_timeout(150); return el
    n = [0]
    def tap(l): l.click(); n[0] += 1; l.page.wait_for_timeout(120)
    def der(p): r = p.evaluate("R[R.length-1]"); return {k: v for k, v in r.items() if k not in ("id", "ts", "rx")}
    def photo(p, nom):
        if SH: p.screenshot(path=f"{SH}mur-{nom}.png", full_page=True)
    for W_, H_ in ((1280, 800), (800, 1280), (390, 800), (1024, 768), (844, 390)):
        o = f"{W_}×{H_}"; p = page(W_, H_); el = seed(p, sit=["s6"])
        ok(o + " : par défaut « La liste », la bascule est visible", p.locator(".mu-bas button.on").inner_text() == "La liste" and p.locator(".card .stp").count() == 1)
        photo(p, f"{W_}-liste")
        # --- La liste : deux grimpes de suite (rôles qui tournent), appuis comptés
        n[0] = 0; p.locator(".names .chip").nth(0).click(); n[0] += 1; tap(p.locator(".vg .b").nth(3)); tap(p.locator(".colb").nth(2)); tap(p.get_by_text("Oui, c'est ça")); tap(p.locator(".g9 .b").nth(5)); tap(p.get_by_text("Enregistrer la grimpe")); A1 = der(p); l1 = n[0]
        n[0] = 0; tap(p.get_by_text("Élève suivant")); tap(p.locator(".names .chip").nth(1)); tap(p.locator(".vg .b").nth(3)); tap(p.locator(".colb").nth(3)); tap(p.get_by_text("Oui, c'est ça")); tap(p.locator(".g9 .b").nth(9)); tap(p.get_by_text("Enregistrer la grimpe")); l2 = n[0]; A2 = der(p)
        # --- Le mur : les deux mêmes grimpes
        seed(p, sit=["s6"]); p.locator(".mu-bas button").first.click(); p.wait_for_timeout(200); ok(o + " : « Le mur » s'ouvre, une corde par colonne", p.locator(".mu-c").count() == p.evaluate("W.length")); photo(p, f"{W_}-1")
        ok(o + " : cibles de 48 px (mur entier)", not p.evaluate(PETIT), p.evaluate(PETIT)); ok(o + " : rien ne déborde (mur entier)", not p.evaluate(HORS), p.evaluate(HORS))
        n[0] = 0; tap(p.locator(".mu-ch .chip").nth(0)); tap(p.locator(".mu-c").nth(3)); p.wait_for_timeout(400); photo(p, f"{W_}-2")
        ok(o + " : les vraies voies de la corde", p.evaluate("[...document.querySelectorAll('.mu-v')].map(x=>x.innerText.split('\\n').reverse().join(' ')).join()==W[3].map(x=>x.join(' ')).join()"), p.evaluate("[...document.querySelectorAll('.mu-v')].map(x=>x.innerText)"))
        ok(o + " : textes entiers", not p.evaluate(COUPE), p.evaluate(COUPE))
        tap(p.locator(".mu-x[data-j='2'][data-h='5']")); p.wait_for_timeout(500); photo(p, f"{W_}-3")
        ok(o + " : cibles de 48 px (corde ouverte)", not p.evaluate(PETIT), p.evaluate(PETIT)); ok(o + " : rien ne déborde (corde ouverte)", not p.evaluate(HORS), p.evaluate(HORS)); ok(o + " : textes entiers, grimpe posée", not p.evaluate(COUPE), p.evaluate(COUPE))
        ok(o + " : le bouton dit la grimpe", "Lina" in p.inner_text(".mu-go") and "rouge 6b" in p.inner_text(".mu-go") and "dégaine 5" in p.inner_text(".mu-go"), p.inner_text(".mu-go"))
        tap(p.locator(".mu-go")); B1 = der(p); m1 = n[0]; photo(p, f"{W_}-4"); ok(o + " : même grimpe par les deux façons", A1 == B1, [A1, B1])
        n[0] = 0; ok(o + " : les rôles tournent", "Noah grimpe" in p.inner_text(".mu-go") and "assure" in p.inner_text(".mu-go"), p.inner_text(".mu-go")); tap(p.locator(".mu-go")); tap(p.locator(".mu-x[data-j='3'][data-h='9']")); tap(p.locator(".mu-go")); B2 = der(p); m2 = n[0]
        ok(o + " : deuxième grimpe, même voie et Top", all(A2[k] == B2[k] for k in A2 if k not in ("asr", "cas")) and {B2["asr"], B2["cas"]} == {A2["asr"], A2["cas"]}, [A2, B2])
        ok(o + f" : moins d'appuis (liste {l1} puis {l2}, mur {m1} puis {m2})", m1 <= 4 and m2 <= 3 and m1 < l1 and m2 < l2)
        if W_ in (1280, 390):
            # glisser le prénom
            p.locator(".mu-go").click(); p.wait_for_timeout(200); t = p.locator("#mu-tag"); t.scroll_into_view_if_needed(); p.evaluate("()=>document.querySelector('.mu-z').scrollIntoView({block:'end'})"); p.wait_for_timeout(300); a = t.bounding_box(); c = p.locator(".mu-x[data-j='1'][data-h='3']").bounding_box()
            p.mouse.move(a["x"] + 20, a["y"] + 15); p.mouse.down(); p.mouse.move(c["x"] + c["width"] / 2, c["y"] + 60, steps=6); p.mouse.move(c["x"] + c["width"] / 2, c["y"] + c["height"] / 2, steps=4); photo(p, f"{W_}-glisse"); p.mouse.up(); p.wait_for_timeout(200)
            ok(o + " : glisser le prénom pose voie et dégaine", p.evaluate("[F.c,F.d,F.h]") == ["Noir", "6b+", 3], p.evaluate("[F.c,F.d,F.h]"))
            # retenu sur la tablette
            p.reload(); p.wait_for_timeout(5000); seed(p); ok(o + " : la façon choisie est retenue", p.locator(".mur").count() == 1 and p.evaluate("!('saisie' in syRecords())"))
            p.locator(".mu-bas button").nth(1).click(); ok(o + " : retour à la liste d'un appui", p.locator(".mur").count() == 0 and p.locator(".card .stp").count() == 1); p.locator(".mu-bas button").nth(0).click()
            # rien choisi : le bouton guide sans rien enregistrer
            p.locator(".mu-go").click(); p.wait_for_timeout(150); ok(o + " : rien d'enregistré sans grimpeur ni corde", p.evaluate("R.length") == 0 and "Qui grimpe" in p.inner_text(".mu-go") and p.locator(".mu-s.miss").count() == 1)
            # sous la ligne rouge : « Pourquoi ? » obligatoire
            p.locator(".mu-ch .chip").nth(2).click(); p.locator(".mu-c").nth(11).click(); p.wait_for_timeout(300); ok(o + " : une seule voie, déjà choisie", p.evaluate("[F.c,F.d]") == ["Blanc", "6a"]); p.locator(".mu-x[data-h='0']").click(); p.wait_for_timeout(300); photo(p, f"{W_}-rouge"); ok(o + " : le bouton demande « Dis pourquoi »", "Dis pourquoi" in p.inner_text(".mu-go")); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            ok(o + " : sous la ligne rouge, « Pourquoi ? » obligatoire", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1); p.locator(".dlg button").click(); p.locator(".whys .b").nth(2).click(); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            r = der(p); ok(o + " : raison et zéro enregistrés, le reste vide", r["h"] == 0 and r["why"] == "La voie était trop difficile" and r["m"] == "" and r["a"] == "", r); photo(p, f"{W_}-rouge2")
            p.get_by_text("Annuler cette grimpe").click(); p.locator(".dlg [data-r='1']").click(); p.wait_for_timeout(200); ok(o + " : annuler revient au mur", p.evaluate("R.length") == 0 and p.locator(".mu-go").inner_text().startswith("Enregistrer"))
            # éléments obligatoires de la leçon
            seed(p, req=["m", "pof"]); p.locator(".mu-ch .chip").nth(0).click(); p.locator(".mu-c").nth(3).click(); p.locator(".mu-x[data-j='0'][data-h='4']").click(); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            ok(o + " : élément obligatoire réclamé", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1, p.inner_text("body")[-200:]); p.locator(".dlg button").click(); p.wait_for_timeout(100); ok(o + " : et ouvert tout seul", p.locator(".mu-e #cr_m").count() == 1); photo(p, f"{W_}-oblig")
            p.locator(".mu-e .step .b").nth(1).click(); p.locator(".mu-e .step .b").nth(1).click(); p.locator(".mu-k button").nth(5).click(); p.locator(".mu-e .row .b").first.click(); p.locator(".mu-go").click(); p.wait_for_timeout(200); r = der(p); ok(o + " : valeurs de la leçon enregistrées", r["m"] == 2 and r["pof"] == 0 and r["h"] == 4, r)
            # leçon sans la hauteur : on touche seulement la voie
            seed(p, cr=["m", "p"]); p.locator(".mu-ch .chip").nth(0).click(); p.locator(".mu-c").nth(3).click(); p.locator(".mu-x[data-j='1'][data-h='6']").click(); p.locator(".mu-go").click(); p.wait_for_timeout(200); r = der(p); ok(o + " : hauteur pas au programme, rien d'inventé", r["h"] == "" and r["c"] == "Noir", r)
            # permis d'assurer retiré
            e = seed(p, n=4); p.evaluate("n=>{CF.bel[CF.sea.cl+'|'+n]={t5:[],pen:[],rev:1};render()}", e[1]); ok("permis retiré reconnu", p.evaluate("n=>murRed(n)", e[1]))
            p.locator(".mu-ch .chip").nth(0).click(); p.wait_for_timeout(100); ok(o + " : quatre élèves, l'assureur est demandé", "Qui assure" in p.inner_text(".mu-ch") and p.locator(".mu-s").count() == 4); p.locator(f".mu-ch .chip[data-n='{e[1]}']").click(); p.wait_for_timeout(150)
            ok(o + " : permis retiré, jamais assureur", p.locator(".dlg").count() == 1 and p.evaluate("F.asr") == "", p.evaluate("F.asr")); p.locator(".dlg button").click(); p.locator(f".mu-ch .chip[data-n='{e[2]}']").click(); p.locator(f".mu-ch .chip[data-n='{e[3]}']").click(); p.wait_for_timeout(100)
            T = []
            for _ in range(4): p.locator(".mu-t").click(); p.wait_for_timeout(80); T.append(p.evaluate("[F.eleve,F.asr,F.cas]"))
            ok(o + " : tout le monde grimpe en quatre tours, le permis retiré n'assure jamais", sorted(x[0] for x in T) == sorted(e) and all(e[1] not in x[1:] and len(set(x)) == 3 for x in T), T)
            p.evaluate("n=>{F.asr=n;F.vo=4;F.c='Bleu';F.d='6c+';F.h=3;render()}", e[1] if T[-1][0] != e[1] else e[0]); g = p.evaluate("F.asr"); p.locator(".mu-go").click(); p.wait_for_timeout(150)
            if g == e[1]: ok(o + " : l'enregistrement le refuse aussi", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1); p.locator(".dlg button").click()
        p.context.close()
    # réglage de l'enseignant
    p = page(800, 1280)
    ok("réglage déclaré dans ⚙ Réglages → Paramètres, à choix", p.evaluate("(()=>{const d=EPSP.defs.find(x=>x.id=='saisie');return d&&d.opts.join()=='choix,liste,mur'&&d.def=='choix'&&d.optl.length==3})()"))
    p.evaluate("EPSP.set('saisie','mur')"); seed(p); ok("réglage « Le mur » : mur seulement, sans bascule", p.locator(".mur").count() == 1 and p.locator(".mu-bas").count() == 0)
    p.evaluate("()=>{SV('saisie','mur');EPSP.set('saisie','liste')}"); seed(p); ok("réglage « La liste » : ancienne façon seulement", p.locator(".mur").count() == 0 and p.locator(".mu-bas").count() == 0 and p.locator(".card .stp").count() == 1)
    p.evaluate("EPSP.set('saisie',null)"); seed(p); ok("au choix : la bascule revient", p.locator(".mu-bas").count() == 1)
    # autres salles : 1, 5, 20 cordes ; deux prénoms pareils ; nouvelle couleur
    for nb, (w, h) in ((1, (390, 800)), (5, (800, 1280)), (20, (1280, 800)), (20, (390, 800))):
        p.set_viewport_size(dict(width=w, height=h)); seed(p, n=5); p.evaluate("nb=>{W=Array.from({length:nb},(_,i)=>[['Rouge','5a'],['Blanc','6a']].slice(0,1+i%2).concat(i%3?[]:[['Gris','4c']]));S.t='gr';SV('saisie','mur');render()}", nb); p.wait_for_timeout(150)
        ok(f"{nb} cordes, {w} px : tient, 48 px", p.locator(".mu-c").count() == nb and not p.evaluate(PETIT) and not p.evaluate(HORS), [p.evaluate(PETIT), p.evaluate(HORS)]); photo(p, f"salle{nb}-{w}")
        p.locator(".mu-c").nth(min(nb - 1, 3)).click(); p.wait_for_timeout(300); ok(f"{nb} cordes, {w} px : corde ouverte", p.locator(".mu-z").count() == 1 and not p.evaluate(PETIT) and not p.evaluate(HORS), [p.evaluate(PETIT), p.evaluate(HORS)]); photo(p, f"salle{nb}-{w}-o")
    ok("deux élèves du même prénom se distinguent", p.evaluate("[murN('Emma DURAND'),murN('Emma BLANC'),murN('Hugo LEROY')]") == ["Emma D.", "Emma B.", "Hugo"]); p.context.close()
    # style d'avant
    p = page(1280, 800, tr=0); p.evaluate("SV('saisie','mur')"); seed(p); p.locator(".mu-ch .chip").nth(0).click(); p.locator(".mu-c").nth(3).click(); p.locator(".mu-x[data-j='2'][data-h='5']").click(); p.wait_for_timeout(300); photo(p, "avant")
    ok("style d'avant : le mur garde ses couleurs", p.evaluate("getComputedStyle(document.querySelector('.mu-go')).backgroundColor") == "rgb(255, 216, 74)" and not p.evaluate(PETIT) and not p.evaluate(HORS)); p.context.close()
    # 👁 vue élève et 🧩 outils, avec la classe fictive
    c = b.new_context(service_workers="block", viewport=dict(width=1280, height=800)); c.add_init_script("window.EPS_TR=1;"); p = c.new_page(); p.on("pageerror", lambda e: errs.append("vue " + str(e)[:200])); p.goto(U + "?vue=eleve"); p.wait_for_timeout(6000)
    g = p.locator(".chip[data-n][onclick^='tgG']"); [g.nth(i).click() for i in range(3)]; p.evaluate("okG()"); p.wait_for_timeout(300); p.locator(".tile:has-text('Renseigner une grimpe')").first.click(); p.locator(".mu-bas button").first.click(); p.locator(".mu-ch .chip").first.click(); p.locator(".mu-c").nth(4).click(); p.locator(".mu-x[data-j='1'][data-h='7']").click(); p.locator(".mu-go").click(); p.wait_for_timeout(300)
    ok("classe fictive : grimpe notée depuis l'accueil", p.locator(".mu-re").count() == 1 and der(p)["h"] == 7); ok("« Le mur » est dans les outils à manipuler", p.evaluate("epsOutils().some(x=>x.id=='mur')")); c.close(); b.close()
finally: srv.terminate()
ok("aucune erreur dans les pages", not errs, errs[:4]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
