# 🧗 Escalade, « Le mur » (01/01/2027) : deuxième façon de renseigner une grimpe, à côté de « La liste ».
# Tablette pour toute la classe (toutes les cordées, l'écran revient aux prénoms après chaque grimpe) ou tablette attribuée à un groupe ; même grimpe des deux
# façons (champs et valeurs), appuis comptés, bascule retenue, réglage de l'enseignant, permis d'assurer, ligne rouge, éléments obligatoires, glisser,
# cibles de 48 px, rien ne déborde, prénoms sans pastille d'initiale, aucune erreur.
#   python3 outils/tests/t_esc_mur.py <racine du site>      SHOTS=dossier/ pour garder les écrans
import re, sys, subprocess, time, json, os
import pret
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
U = "http://localhost:8871/eps-autonomie-numerique/escalade/"; res = []; errs = []
NOMS = ["Lina MARTIN", "Noah PETIT", "Emma DURAND", "Hugo LEROY", "Emma BLANC", "Jade MOREAU", "Louis SIMON", "Adam ROUX", "Chloé FAURE", "Maximilien GIRARD", "Zoé BONNET"]
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else "→ " + str(x)[:400], flush=True)
INIT = """%stry{if(!localStorage.getItem('tt')){localStorage.setItem('tt','1');localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:%s,u:1}},pend:{},since:0}));}localStorage.setItem('eps.teach.until','0')}catch(e){}"""
# o.g = tailles des groupes du jour ; o.tab = 1 : tablette attribuée au premier groupe ; aucun groupe choisi au départ (tablette pour tous)
SEED = """o=>{try{EPSLC.persoSet(!!o.tel)}catch(e){}const k=CL.find(c=>c.nom=='2GT6'),d=today(),L={id:'L1',cl:k.id,d,min:4,obj:'',cr:o.cr||ALL,req:o.req||[],sit:o.sit||[]};CF.lec=[L];CF.sea=clone(L);CF.sel=k.id;CF.bel={};R.length=0;CF.grp=null;
 CF.gps=[];let i=0;(o.g||[3,3,4]).forEach((n,j)=>{CF.gps.push({id:'g'+j,cl:k.id,d,el:k.el.slice(i,i+n),ts:1,...(o.tab&&!j?{tab:SY.dev}:{})});i+=n});S.T=false;S.mo='';S.free=false;fresh();document.querySelectorAll('.epsg').forEach(x=>x.remove());save();S.t='gr';render();scrollTo(0,0);return k.el}"""
PETIT = """()=>[...document.querySelectorAll('.mur button,.mu-bas button')].filter(b=>b.offsetParent&&!b.closest('.mu-e,.redl,.optm,.sg,.whys')).map(b=>[b.className||b.textContent,+b.getBoundingClientRect().width.toFixed(1),+b.getBoundingClientRect().height.toFixed(1)]).filter(x=>x[1]<48||x[2]<48).slice(0,6)"""
HORS = """()=>[...document.querySelectorAll('.mur *')].filter(e=>e.offsetParent&&!e.closest('svg')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.className).slice(0,5)"""
COUPE = """()=>[...document.querySelectorAll('.mu-nm,.su-n button,.mu-s b,.mu-s small,.mu-go b,.mu-go small,.mu-v,.mu-v small,.mu-c>small,.mu-k small,.mu-bas button,.mu-ok h2,.mu-ok p')].filter(e=>e.offsetParent&&getComputedStyle(e).display!='inline'&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3)).map(e=>e.className+' '+e.textContent).slice(0,5)"""
try:
  with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(w, h, tr=1, tac=True, prof=0):
        c = b.new_context(service_workers="block", viewport=dict(width=w, height=h), has_touch=tac); c.add_init_script(INIT % ("window.EPS_TR=1;" if tr else "", json.dumps(NOMS)))
        if prof: c.add_init_script("localStorage.setItem('eps.teach.until',String(Date.now()+36e5))")
        p = c.new_page(); p.on("pageerror", lambda e: errs.append(f"{w} " + str(e)[:200])); p.goto(U); p.wait_for_timeout(5000); return p
    def seed(p, **o): el = p.evaluate(SEED, o); p.wait_for_timeout(150); return el
    n = [0]
    def tap(l): l.click(); n[0] += 1; l.page.wait_for_timeout(120)
    def der(p): r = p.evaluate("R[R.length-1]"); return {k: v for k, v in r.items() if k not in ("id", "ts", "rx")}
    def photo(p, nom):
        if SH: p.screenshot(path=f"{SH}mur-{nom}.png", full_page=True)
    def nom(p, n): return p.locator(f".mu-nm[data-n^='{n}']")
    def deg(p, i, h):   # la corde à sa dernière dégaine : un appui si tout le mur tient, sinon le numéro puis la dégaine
        if not p.locator(".mur.plein").count() and not p.locator(f".mu-x[data-i='{i}']").count(): tap(p.locator(f".mu-c[data-i='{i}']")); p.wait_for_timeout(350)
        tap(p.locator(f".mu-x[data-i='{i}'][data-h='{h}']"))
    for W_, H_ in ((1280, 800), (800, 1280), (390, 800), (1024, 768), (844, 390)):
        o = f"{W_}×{H_}"; p = page(W_, H_); seed(p, sit=["s6"])
        ok(o + " : par défaut « La liste », la bascule est visible", p.locator(".mu-bas button.on").inner_text() == "La liste" and p.locator(".card .stp").count() == 1)
        # --- La liste, tablette pour tous : deux élèves de deux cordées, appuis comptés depuis le choix du groupe
        p.evaluate("()=>{S.t='grp';S.gs=[];S.gid=null;render()}"); n[0] = 0; tap(p.locator(".gcard").nth(0)); tap(p.locator(".tile:has-text('Renseigner une grimpe')").first); tap(p.locator(".names .chip").nth(0)); photo(p, f"{W_}-liste"); tap(p.locator(".vg .b").nth(3)); tap(p.locator(".colb").nth(2)); tap(p.get_by_text("Oui, c'est ça")); tap(p.locator(".g9 .b").nth(5)); tap(p.get_by_text("Enregistrer la grimpe")); A1 = der(p); tap(p.get_by_text("Terminé")); l1 = n[0]
        # --- Le mur
        seed(p, sit=["s6"]); p.locator(".mu-bas button").first.click(); p.wait_for_timeout(200); photo(p, f"{W_}-1")
        ok(o + " : toutes les cordes, toutes les cordées, aucun bouton inutile", p.locator(".mu-c").count() == p.evaluate("W.length") and p.locator(".mu-cd").count() == 3 and p.locator(".mu-rs .mu-nm").count() == 1 and p.locator(".mu-go").count() == 0)
        ok(o + " : prénoms sans pastille d'initiale, aucune prise dessinée", p.locator(".mur .chip, .mur svg").count() == 0 and nom(p, "Lina").inner_text() == "Lina")
        ok(o + " : les vraies difficultés sous chaque corde", p.evaluate("[...document.querySelectorAll('.mu-c')].every((b,i)=>[...b.querySelectorAll('small span')].map(x=>x.textContent).join()==W[i].map(x=>x[1]).join())"))
        ok(o + " : au repos, 48 px, rien ne déborde, textes entiers", not p.evaluate(PETIT) and not p.evaluate(HORS) and not p.evaluate(COUPE), [p.evaluate(PETIT), p.evaluate(HORS), p.evaluate(COUPE)])
        n[0] = 0; tap(nom(p, "Lina")); deg(p, 4, 5); p.wait_for_timeout(400); photo(p, f"{W_}-2"); ok(o + " : la difficulté est demandée", "Quelle difficulté" in p.inner_text(".mu-go")); tap(p.locator(".mu-v").nth(2)); p.wait_for_timeout(400); photo(p, f"{W_}-3")
        ok(o + " : en cours, 48 px, rien ne déborde, textes entiers", not p.evaluate(PETIT) and not p.evaluate(HORS) and not p.evaluate(COUPE), [p.evaluate(PETIT), p.evaluate(HORS), p.evaluate(COUPE)])
        if W_ == 1280: ok(o + " : tout tient sur un écran, sans faire défiler", p.evaluate("document.documentElement.scrollHeight<=innerHeight+1"), p.evaluate("document.documentElement.scrollHeight"))
        ok(o + " : le bouton dit la grimpe", p.inner_text(".mu-go small") == "Lina, corde 4, 6b rouge, dégaine 5", p.inner_text(".mu-go")); tap(p.locator(".mu-go")); B1 = der(p); m1 = n[0]; p.wait_for_timeout(200); photo(p, f"{W_}-4"); ok(o + " : même grimpe par les deux façons", A1 == B1, [A1, B1])
        ok(o + " : grimpe notée, et les cordées attendent déjà le suivant", "5 dégaines" in p.inner_text(".mu-ok h2") and "Encore 3 voies" in p.inner_text(".mu-ok") and p.locator(".mu-cd").count() == 3 and not p.evaluate(COUPE) and not p.evaluate(HORS), [p.inner_text(".mur")[:200], p.evaluate(COUPE)])
        n[0] = 0; tap(nom(p, "Jade")); ok(o + " : l'élève d'une autre cordée, sans rien choisir d'autre", p.evaluate("[F.eleve,[F.asr,F.cas].sort().join(),F.vo,F.h].join('|')") == "Jade MOREAU|Emma BLANC,Hugo LEROY|0|", p.evaluate("[F.eleve,F.asr,F.cas,F.vo,F.h]")); deg(p, 4, 9); tap(p.locator(".mu-v").nth(3)); tap(p.locator(".mu-go")); m2 = n[0]; r = der(p); ok(o + " : deuxième grimpe", r["el"] == "Jade MOREAU" and r["h"] == 9 and r["d"] == "6a" and p.evaluate("R.length") == 2, r)
        ok(o + f" : moins d'appuis par élève (liste {l1}, mur {m1})", m1 == m2 and m1 <= (4 if W_ > 400 and W_ != 1024 else 5) and m1 < l1, [l1, m1, m2])
        # « Ensuite, qui grimpe ? » : le suivant est déjà choisi, un appui sur la voie ; partagé avec le groupe
        ok(o + " : « Ensuite, qui grimpe ? », le suivant proposé", p.locator(".su-n button.on").inner_text() == "Hugo" and p.locator(".su-v:not(.su-a)").count() == 4, p.inner_text(".mu-su")); photo(p, f"{W_}-suite")
        if W_ == 1280: ok(o + " : la fin de grimpe tient sur un écran", p.evaluate("document.documentElement.scrollHeight<=innerHeight+1"), p.evaluate("document.documentElement.scrollHeight"))
        p.locator(".su-v").nth(2).click(); p.wait_for_timeout(120); G = p.evaluate("(()=>{const g=CF.gps.find(x=>x.el.includes('Hugo LEROY'));return [g.nx.el,g.nx.vo,g.nx.d,JSON.parse(syRecords()['gp|'+g.id]).nx.el]})()"); ok(o + " : annonce gardée et partagée", G == ["Hugo LEROY", 4, "6b", "Hugo LEROY"] and "Hugo grimpe la corde 4, 6b rouge" in p.inner_text(".mu-su"), G)
        nom(p, "Hugo").click(); p.wait_for_timeout(150); ok(o + " : sa corde et sa difficulté sont prêtes", p.evaluate("[F.eleve,F.vo,F.d,F.h].join()") == "Hugo LEROY,4,6b,", p.evaluate("[F.eleve,F.vo,F.d,F.h]")); ok(o + " : annonce, tout tient", not p.evaluate(PETIT) and not p.evaluate(HORS)); p.locator(".mu-x[data-i='4'][data-h='6']").click(); p.locator(".mu-go").click(); p.wait_for_timeout(200); ok(o + " : grimpe faite, l'annonce disparaît", p.evaluate("!CF.gps.some(g=>g.nx)") and der(p)["el"] == "Hugo LEROY")
        p.get_by_text("Autre corde").click(); p.locator(".su-c button").nth(4).click(); p.locator(".su-n button").nth(2).click(); p.locator(".su-v").nth(1).click(); p.wait_for_timeout(100); ok(o + " : autre corde, autre grimpeur", p.evaluate("(()=>{const x=CF.gps.find(g=>g.nx).nx;return [x.vo,x.d,x.c].join()})()") == "5,6a+,Rose" and p.evaluate("CF.gps.find(g=>g.nx).nx.el") == "Jade MOREAU", p.evaluate("CF.gps.find(g=>g.nx).nx"))
        p.get_by_text("Hugo regrimpe").click(); p.get_by_text("Effacer").click(); nom(p, "Jade").click(); p.get_by_text("Effacer").click(); nom(p, "Jade").click(); p.locator(".mu-c[data-i='12']").click(); p.locator(".mu-x[data-i='12'][data-h='2']").click(); p.locator(".mu-go").click(); p.wait_for_timeout(150)
        p.get_by_text("Jade regrimpe").click(); p.wait_for_timeout(150); ok(o + " : « regrimpe » garde la cordée", p.evaluate("F.eleve=='Jade MOREAU'&&!!F.asr&&!!F.cas&&F.vo===0")); p.get_by_text("Effacer").click(); p.wait_for_timeout(150); ok(o + " : « Effacer » rend la tablette au suivant", p.locator(".mu-cd").count() == 3)
        if W_ in (1280, 390):
            # glisser : la corde se remplit sous le doigt
            nom(p, "Hugo").click(); deg(p, 2, 2); p.locator(".mu-m").scroll_into_view_if_needed(); p.evaluate("()=>document.querySelector('.mu-m').scrollIntoView({block:'end'})"); p.wait_for_timeout(300); a = (p.locator("#mu-tag") if W_ == 390 else p.locator(".mu-x[data-i='2'][data-h='2']")).bounding_box(); c = p.locator(".mu-x[data-i='2'][data-h='7']").bounding_box()
            p.mouse.move(a["x"] + 20, a["y"] + 12); p.mouse.down(); p.mouse.move(c["x"] + 20, c["y"] + 70, steps=6); p.mouse.move(c["x"] + 20, c["y"] + 20, steps=4); ok(o + " : elle se remplit en glissant", p.locator(".mu-x.f").count() == 8); p.mouse.up(); p.wait_for_timeout(200); ok(o + " : glisser pose la dégaine", p.evaluate("[F.vo,F.h].join()") == "2,7", p.evaluate("[F.vo,F.h]"))
            # retenu sur la tablette ; retour à la liste
            p.reload(); p.wait_for_timeout(5000); seed(p); ok(o + " : la façon choisie est retenue", p.locator(".mur").count() == 1 and p.evaluate("!('saisie' in syRecords())"))
            p.locator(".mu-bas button").nth(1).click(); ok(o + " : retour à la liste d'un appui", p.locator(".mur").count() == 0 and p.locator(".card .stp").count() == 1); ok(o + " : la liste aussi est sans pastille d'initiale", p.locator(".chip").count() > 2 and p.locator(".chip>i").count() == 0); p.locator(".mu-bas button").nth(0).click()
            p.evaluate("()=>{S.t='grp';S.gs=[];S.gid=null;render()}"); p.get_by_text("Noter une grimpe").click(); p.wait_for_timeout(150); ok(o + " : du choix des groupes au mur d'un appui", p.locator(".mu-cd").count() == 3)
            # corde d'abord, sans prénom : rien n'est enregistré
            deg(p, 12, 3); ok(o + " : une seule voie, difficulté déjà choisie", p.evaluate("[F.c,F.d].join()") == "Blanc,6a"); p.locator(".mu-go").click(); p.wait_for_timeout(150); ok(o + " : sans prénom, rien d'enregistré", p.evaluate("R.length") == 0 and "Touche ton prénom" in p.inner_text(".mu-go") and p.locator(".mu-co.mq").count() == 1)
            # sous la ligne rouge : « Pourquoi ? » obligatoire
            nom(p, "Emma D").click(); deg(p, 12, 0); p.wait_for_timeout(300); photo(p, f"{W_}-rouge"); ok(o + " : le bouton demande « Dis pourquoi »", "Dis pourquoi" in p.inner_text(".mu-go")); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            ok(o + " : sous la ligne rouge, « Pourquoi ? » obligatoire", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1); p.locator(".dlg button").click(); p.locator(".whys .b").nth(2).click(); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            r = der(p); ok(o + " : raison et zéro enregistrés, le reste vide", r["h"] == 0 and r["why"] == "La voie était trop difficile" and r["m"] == "" and r["a"] == "", r); photo(p, f"{W_}-rouge2")
            p.get_by_text("Annuler cette grimpe").click(); p.locator(".dlg [data-r='1']").click(); p.wait_for_timeout(200); ok(o + " : annuler revient à la saisie", p.evaluate("R.length") == 0 and p.locator(".mu-go").count() == 1)
            # éléments obligatoires de la leçon
            seed(p, req=["m", "pof"]); nom(p, "Lina").click(); deg(p, 4, 4); p.locator(".mu-v").nth(0).click(); ok(o + " : élément obligatoire annoncé", "À remplir : Mains" in p.inner_text(".mu-go"), p.inner_text(".mu-go")); p.locator(".mu-go").click(); p.wait_for_timeout(200)
            ok(o + " : élément obligatoire réclamé", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1); p.locator(".dlg button").click(); p.wait_for_timeout(100); ok(o + " : et ouvert tout seul", p.locator(".mu-pv").count() == 1 and p.locator("#cr_m.on").count() == 1); photo(p, f"{W_}-oblig")
            if W_ == 1280: ok(o + " : pavé ouvert, « Enregistrer » reste à l'écran", p.evaluate("document.documentElement.scrollHeight<=innerHeight+1"), p.evaluate("document.documentElement.scrollHeight"))
            K = lambda *D: [(p.locator(".mu-pv button", has_text=re.compile("^" + re.escape(d) + "$")).click(), p.wait_for_timeout(60)) for d in D]
            n[0] = 0; K("2", "3"); ok(o + " : 23 prises de mains en deux chiffres", p.evaluate("F.mains") == 23 and p.inner_text("#cr_m b") == "23"); ok(o + " : pavé à 48 px, rien ne déborde", not p.evaluate(PETIT) and not p.evaluate(HORS) and not p.evaluate(COUPE), [p.evaluate(PETIT), p.evaluate(HORS), p.evaluate(COUPE)]); photo(p, f"{W_}-pave")
            p.locator("#cr_p").click(); K("3", "1", "+ 1"); p.locator("#cr_cp").click(); K("4"); p.locator("#cr_a").click(); K("1", "⌫", "2"); p.locator("#cr_pof").click(); K("0"); p.locator("#cr_k").click(); p.locator(".mu-e textarea").fill("bien posé"); p.locator(".mu-go").click(); p.wait_for_timeout(200); r = der(p)
            ok(o + " : nombres enregistrés comme par la liste", [r[x] for x in ("m", "p", "cp", "h", "a", "pm", "pof", "k")] == [23, 32, 4, 4, 2, 0, 0, "bien posé"], r)
            # leçon sans la hauteur : on touche seulement la corde
            seed(p, cr=["m", "p"]); nom(p, "Lina").click(); deg(p, 4, 6); p.locator(".mu-v").nth(1).click(); p.locator(".mu-go").click(); p.wait_for_timeout(200); r = der(p); ok(o + " : hauteur pas au programme, rien d'inventé", r["h"] == "" and r["c"] == "Noir", r)
            # permis d'assurer retiré, cordée de quatre
            e = seed(p, g=[4, 3, 3])[:4]; p.evaluate("n=>{CF.bel[CF.sea.cl+'|'+n]={t5:[],pen:[],rev:1};render()}", e[1]); nom(p, "Lina").click(); p.wait_for_timeout(100); ok(o + " : quatre élèves, l'assureur est demandé", "Qui assure" in p.inner_text(".mu-co") and p.locator(".mu-s").count() == 4); nom(p, "Noah").click(); p.wait_for_timeout(150)
            ok(o + " : permis retiré, jamais assureur", p.locator(".dlg").count() == 1 and p.evaluate("F.asr") == "", p.evaluate("F.asr")); p.locator(".dlg button").click(); nom(p, "Emma D").click(); nom(p, "Hugo").click(); p.wait_for_timeout(100); T = []
            for _ in range(4): p.get_by_text("Faire tourner les rôles").click(); p.wait_for_timeout(80); T.append(p.evaluate("[F.eleve,F.asr,F.cas]"))
            ok(o + " : tout le monde grimpe en quatre tours, le permis retiré n'assure jamais", sorted(x[0] for x in T) == sorted(e) and all(e[1] not in x[1:] and len(set(x)) == 3 for x in T), T)
            p.evaluate("n=>{F.eleve=n[0];F.asr=n[1];F.cas=n[2];F.vo=4;F.c='Bleu';F.d='6c+';F.h=3;render()}", e); p.locator(".mu-go").click(); p.wait_for_timeout(150); ok(o + " : l'enregistrement le refuse aussi", p.evaluate("R.length") == 0 and p.locator(".dlg").count() == 1); p.locator(".dlg button").click()
            # tablette attribuée à un groupe : sa cordée seulement, gardée après la grimpe
            seed(p, tab=1); ok(o + " : tablette attribuée, sa cordée seulement", p.locator(".mu-cd").count() == 1 and p.locator(".mu-nm").count() == 3, p.inner_text(".mur")[:200]); nom(p, "Noah").click(); deg(p, 12, 6); p.locator(".mu-go").click(); p.wait_for_timeout(200); ok(o + " : et toujours elle après la grimpe", p.locator(".mu-cd").count() == 1 and p.evaluate("CF.grp.gid") == "g0")
            if W_ == 390: seed(p, tel=1); nom(p, "Noah").click(); deg(p, 12, 6); p.locator(".mu-go").click(); p.wait_for_timeout(200); ok(o + " : téléphone de l'élève, il garde sa cordée", p.locator(".mu-cd").count() == 1); p.get_by_text("Toute la classe").click(); ok(o + " : et peut revoir toute la classe", p.locator(".mu-cd").count() == 3)
            # aucun groupe aujourd'hui : toute la classe, cordée à choisir
            seed(p, g=[]); ok(o + " : aucun groupe, toute la classe", p.locator(".mu-rs .mu-nm").count() == len(NOMS) and not p.evaluate(COUPE), p.evaluate(COUPE)); nom(p, "Zoé").click(); nom(p, "Adam").click(); nom(p, "Jade").click(); deg(p, 12, 9); p.locator(".mu-go").click(); p.wait_for_timeout(200); r = der(p); ok(o + " : cordée choisie à la main", [r["el"], r["asr"], r["cas"], r["h"]] == ["Zoé BONNET", "Adam ROUX", "Jade MOREAU", 9], r)
        p.context.close()
    # réglage de l'enseignant
    p = page(800, 1280)
    ok("réglage déclaré dans ⚙ Réglages → Paramètres, à choix", p.evaluate("(()=>{const d=EPSP.defs.find(x=>x.id=='saisie');return d&&d.opts.join()=='choix,liste,mur'&&d.def=='choix'&&d.optl.length==3})()"))
    p.evaluate("EPSP.set('saisie','mur')"); seed(p); ok("réglage « Le mur » : mur seulement, sans bascule", p.locator(".mur").count() == 1 and p.locator(".mu-bas").count() == 0)
    p.evaluate("()=>{SV('saisie','mur');EPSP.set('saisie','liste')}"); seed(p); ok("réglage « La liste » : ancienne façon seulement", p.locator(".mur").count() == 0 and p.locator(".mu-bas").count() == 0 and p.locator(".card .stp").count() == 1)
    p.evaluate("EPSP.set('saisie',null)"); seed(p); ok("au choix : la bascule revient", p.locator(".mu-bas").count() == 1)
    # « Ensuite » par la liste aussi ; réglage ; 👁 vue « Vignettes » du suivi
    p.evaluate("()=>{SV('saisie','liste')}"); seed(p); p.evaluate("()=>{useG('g0');pickEl('Lina MARTIN');F.vo=1;F.c='Jaune';F.d='5b';F.h=4;go(5);rec()}"); p.wait_for_timeout(200); ok("la liste demande aussi qui grimpe ensuite", p.locator(".card .mu-su .su-n button.on").inner_text() == "Noah"); p.locator(".su-v").nth(1).click(); p.wait_for_timeout(100); ok("annonce par la liste", p.evaluate("CF.gps[0].nx.d") == "5b"); photo(p, "liste-suite")
    p.evaluate("EPSP.set('suite',0)"); p.evaluate("()=>{F.suOk=0;render()}"); ok("réglage : question coupée", p.locator(".mu-su").count() == 0); p.evaluate("EPSP.set('suite',null)")
    q = p; p = page(1280, 900, prof=1); seed(p); p.evaluate("()=>{const g=CF.gps[0];g.nx={el:g.el[1],vo:1,c:'Jaune',d:'5b',ts:Date.now()};CF.grp=null;fresh();S.T=true;save()}"); p.evaluate("EPSLC.ctl.start('2GT6')"); p.wait_for_timeout(1500); p.evaluate("()=>{try{EPSLC.phases.open('2GT6','direct')}catch(e){}S.T=true;S.t='ctl';render()}"); p.wait_for_timeout(900); ok("suivi : le Tableau reste la vue de départ", p.locator(".ctt").count() == 1 and p.locator(".vg").count() == 0); p.locator("button:text-is('Vignettes')").click(); p.wait_for_timeout(200)
    ok("vignettes : une par cordée, plus les élèves sans cordée", p.locator(".vg").count() == 4, p.locator(".vg").count()); ok("vignettes : qui va grimper quoi", "va grimper, corde 1" in p.locator(".vg").first.inner_text() and p.locator(".vg").first.locator(".vg-h b").inner_text() == "Noah", p.locator(".vg").first.inner_text())
    p.locator(".vg").first.click(); p.wait_for_timeout(150); ok("vignettes : le bouton dit « Replier » une fois ouverte", "Replier" in p.locator(".vg").first.inner_text() and "Déplier" in p.locator(".vg").nth(1).inner_text()); ok("vignettes : un appui déplie toutes les infos", p.locator(".vg-o tr").count() == 4 and "Lina MARTIN" in p.inner_text(".vg-o")); ok("vignettes : rien ne déborde", p.evaluate("[...document.querySelectorAll('.vg')].every(e=>e.getBoundingClientRect().right<=innerWidth+1)")); p.locator(".vg").first.click(); p.wait_for_timeout(100); ok("vignettes : un deuxième appui replie", p.locator(".vg-o").count() == 0 and p.evaluate("LS('ctlvue')") == "v"); p.context.close(); p = q
    # autres salles : 1, 5, 20 cordes ; deux prénoms pareils ; nouvelle couleur
    for nb, (w, h) in ((1, (390, 800)), (5, (800, 1280)), (20, (1280, 800)), (20, (390, 800))):
        p.set_viewport_size(dict(width=w, height=h)); p.evaluate("SV('saisie','mur')"); seed(p); p.evaluate("nb=>{W=Array.from({length:nb},(_,i)=>[['Rouge','5a'],['Blanc','6a']].slice(0,1+i%2).concat(i%3?[]:[['Gris','4c']]));S.t='gr';render()}", nb); p.wait_for_timeout(150)
        ok(f"{nb} cordes, {w} px : tient, 48 px", p.locator(".mu-c").count() == nb and not p.evaluate(PETIT) and not p.evaluate(HORS), [p.evaluate(PETIT), p.evaluate(HORS)]); nom(p, "Maximilien").click(); deg(p, min(nb, 4), 8); p.wait_for_timeout(300)
        ok(f"{nb} cordes, {w} px : corde choisie", p.locator(".mu-x.f").count() == 9 and not p.evaluate(PETIT) and not p.evaluate(HORS), [p.evaluate(PETIT), p.evaluate(HORS)]); photo(p, f"salle{nb}-{w}")
    ok("deux élèves du même prénom se distinguent", p.evaluate("[murN('Emma DURAND'),murN('Emma BLANC'),murN('Hugo LEROY')]") == ["Emma D.", "Emma B.", "Hugo"]);
    p.set_viewport_size(dict(width=1280, height=800)); p.evaluate("()=>{const k=cls();k.el=Array.from({length:27},(_,i)=>'Élève'+(i+1)+' X');CF.gps=[];CF.grp=null;for(let i=0;i<27;i+=3)CF.gps.push({id:'n'+i,cl:k.id,d:today(),el:k.el.slice(i,i+3),ts:1});fresh();S.t='gr';render()}"); p.wait_for_timeout(300); ok("neuf cordées : toutes à l'écran, bien séparées", p.locator(".mu-cd").count() == 9 and p.evaluate("document.documentElement.scrollHeight<=innerHeight+1&&(()=>{const c=[...document.querySelectorAll('.mu-cd')].map(e=>e.getBoundingClientRect());return c[1].top-c[0].bottom>=6})()"), p.evaluate("document.documentElement.scrollHeight"))
    p.evaluate("()=>{S.T=true;S.t='ctl';render()}"); p.wait_for_timeout(200); ok("la tablette de contrôle ne change pas", p.evaluate("S.t!='ctl'||document.querySelectorAll('.chip').length==0||document.querySelectorAll('.chip>i').length>0")); p.context.close()
    # style d'avant
    p = page(1280, 800, tr=0); p.evaluate("SV('saisie','mur')"); seed(p); nom(p, "Lina").click(); deg(p, 4, 5); p.locator(".mu-v").nth(2).click(); p.wait_for_timeout(300); photo(p, "avant")
    ok("style d'avant : le mur garde ses couleurs", p.evaluate("getComputedStyle(document.querySelector('.mu-go')).backgroundColor") == "rgb(255, 216, 74)" and not p.evaluate(PETIT) and not p.evaluate(HORS), [p.evaluate(PETIT), p.evaluate(HORS)]); p.context.close()
    # 👁 vue élève et 🧩 outils, avec la classe fictive
    c = b.new_context(service_workers="block", viewport=dict(width=1280, height=800)); c.add_init_script("window.EPS_TR=1;"); p = c.new_page(); p.on("pageerror", lambda e: errs.append("vue " + str(e)[:200])); p.goto(U + "?vue=eleve"); p.wait_for_timeout(6000)
    g = p.locator(".chip[data-n][onclick^='tgG']"); [g.nth(i).click() for i in range(3)]; p.evaluate("okG()"); p.wait_for_timeout(300); p.locator(".tile:has-text('Renseigner une grimpe')").first.click(); p.locator(".mu-bas button").first.click(); p.locator(".mu-nm").first.click(); deg(p, 5, 7); p.locator(".mu-v").nth(1).click(); p.locator(".mu-go").click(); p.wait_for_timeout(300)
    ok("classe fictive : grimpe notée depuis l'accueil", p.locator(".mu-ok").count() == 1 and der(p)["h"] == 7); ok("« Le mur » est dans les outils à manipuler", p.evaluate("epsOutils().some(x=>x.id=='mur')")); c.close(); b.close()
finally: srv.terminate()
ok("aucune erreur dans les pages", not errs, errs[:4]); print(f"{sum(res)} ✓ {len(res)-sum(res)} ✗"); sys.exit(0 if all(res) else 1)
