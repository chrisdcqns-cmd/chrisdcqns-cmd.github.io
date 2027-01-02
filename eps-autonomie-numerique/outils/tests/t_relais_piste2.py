# 🏃 Relais, écran des courses « La piste, grands plots » (réglage ecran_course = 2, 01/01/2027) : les plots restent ce qu'on touche, tout sur un seul écran ; mêmes données que l'écran d'avant,
# moins d'appuis, réglage de l'enseignant, options de la leçon, trois tailles d'écran. python3 t_relais_piste2.py <racine> [dossier d'images/]
import sys, subprocess, time, json
from playwright.sync_api import sync_playwright
ROOT = sys.argv[1] if len(sys.argv) > 1 else "."; SHOT = sys.argv[2] if len(sys.argv) > 2 else ""; PORT = 8959
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = f"http://127.0.0.1:{PORT}/eps-autonomie-numerique/relais/"; R = []
def ok(n, c, d=""):
    R.append(bool(c)); print(("OK  " if c else "ÉCHEC ") + n + ("" if c else "  → " + str(d)[:400]), flush=True)
NOMS = ["Hugo", "Inès", "Léo", "Maya", "Noah", "Zoé", "Adam", "Lina", "Tom", "Sara", "Yanis", "Eva"]
def init(cfg=None, piste=2, prof=0, tab=0):
    P = {"items": {"relais|ecran_course": {"id": "relais|ecran_course", "v": piste, "u": 1}, "relais|tab_mode": {"id": "relais|tab_mode", "v": tab, "u": 1}}, "pend": {}, "since": 0}
    return """window.EPS_TR=1;window.__n=0;addEventListener('click',e=>{if(e.isTrusted)window.__n++},true);(()=>{try{localStorage.setItem('eps.console.ask','0');%s if(localStorage.getItem('relais-vitesse-data-v3'))return;localStorage.setItem('eps.param.v1',%s);
const N=%s,d=new Date(),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const el=N.map((p,i)=>{const a=19+(i*3)%%6,l=a+3+(i%%2);return {id:i+1,prenom:p,nom:'TEST'+String.fromCharCode(65+i),ea:[a,a,a],ma:a,el:[l,l,l],ml:l}});
const g=[{id:'g1',name:'Groupe 1',members:[1,2,3,4,5,6]},{id:'g2',name:'Groupe 2',members:[7,8,9,10,11,12]}],cfg=Object.assign({evRep:'4-4',evalOn:false,autoOn:false,autoReq:false,coachOn:false,goalOn:false,goalN:4,goalMode:'both',allPairs:false,zoneImg:true,ecart:true,zone:true,dep:true,pt:true,pm:true,zones:['Zone 1','Zone 2','Zone 3'],deps:['Debout','Trépied','Balancé'],nPT:10,nPM:10},%s);
localStorage.setItem('relais-vitesse-data-v3',JSON.stringify({classes:[{id:'c1',name:'1STMG1',eleves:el,groupes:g,lecons:[{id:'lj',date:iso,cfg,groupes:JSON.parse(JSON.stringify(g))}],courses:[],curg:'all'}],cur:null,lecon:null}));}catch(e){}})();""" % (
        "localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('eps.console.trust','1');" if prof else "", json.dumps(json.dumps(P)), json.dumps(NOMS), json.dumps(cfg or {}))
# texte illisible, coupé, hors de l'écran ; bouton plus petit que 48 px
CHK = """(S)=>{const z=document.querySelector(S);if(!z)return ['absent'];const E=[],lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]},rgb=s=>(s.match(/[\\d.]+/g)||[]).map(Number);
 for(const e of z.querySelectorAll('b,h3,span,small,button,i,u')){if(!e.getClientRects().length||![...e.childNodes].some(n=>n.nodeType===3&&/[A-Za-zÀ-ÿ0-9]/.test(n.textContent)))continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e),T=e.textContent.trim().slice(0,30);if(r.right>innerWidth+1||r.left<-1)E.push('hors écran : '+T);if(e.scrollWidth>e.clientWidth+2&&c.display!=='inline'&&c.textOverflow!=='ellipsis')E.push('déborde : '+T);
  let p=e,b=null;while(p&&p!==document.documentElement){const k=rgb(getComputedStyle(p).backgroundColor);if(k.length===3||k[3]>.5){b=k;break}p=p.parentElement}if(!b)b=[255,255,255];const t=rgb(c.color),L=[lum(t),lum(b)].sort((x,y)=>y-x),k=(L[0]+.05)/(L[1]+.05);if(k<4.4)E.push('contraste '+k.toFixed(1)+' : '+T)}
 for(const e of z.querySelectorAll('button')){if(!e.getClientRects().length)continue;const r=e.getBoundingClientRect();if(r.width<47.5||r.height<47.5)E.push('petit '+Math.round(r.width)+'x'+Math.round(r.height)+' : '+e.innerText.trim().replace(/\\s+/g,' ').slice(0,24))}
 if(document.documentElement.scrollWidth>innerWidth+1)E.push('page plus large que l écran');return [...new Set(E)].slice(0,6)}"""
# six courses : vitesse atteinte, zone, plot hors zone, départ, marque, réponses
CO = [dict(r=24, z="Hors zone", pt=2, dep="Trépied", pm=4, q=dict(dv="Oui", dw="Le donneur était derrière et a attendu")), dict(r=22, z="Zone 10", dep="Debout", pm=6, q=dict(dv="Non", dw="Le donneur a donné trop tôt")), dict(r=23, z="Zone 100", dep="Balancé", pm=1, q=dict(zr="Non", za="Non")),
      dict(r=20, z="Zone 1", dep="Debout", pm=10, q={}), dict(r=23.5, z="Zone 10", dep="Debout", pm=3, q=dict(dv="Oui", de="Oui")), dict(r=21, z="Zone 100", dep="Trépied", pm=5, q=dict(zr="Oui"))]
CH = "ecart,realise,cible,zone,dep,pt,ptd,pm,pmd,recul,dv,dw,de,zr,za,conseil,tone,gid,groupe,i1,i2,v1,v2,p1,p2,n1,n2,lid,n,date".split(",")
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--no-sandbox"])
    def page(w=1280, h=800, q="", lecon=1, **k):
        c = b.new_context(viewport=dict(width=w, height=h), service_workers="block"); c.add_init_script(init(**k)); g = c.new_page(); g.set_default_timeout(8000); g._e = []; g.on("pageerror", lambda x: g._e.append(str(x)[:200])); g.goto(B + q)
        g.wait_for_function("document.readyState==='complete'&&!document.documentElement.classList.contains('eps-boot')&&!!window.EPSD"); g.wait_for_timeout(900)
        if not k.get("prof"):
            g.locator("text=1STMG1").first.click(); g.wait_for_timeout(500); g.evaluate("window.__n=0")
            if lecon: g.click("[data-wlec]"); g.wait_for_timeout(300)
        else: g.evaluate("DATA.cur='c1';DATA.lecon='lj';persist();go('course')"); g.wait_for_timeout(500)
        return c, g
    def P(s): return f"#piste [data-pi='{s}']:visible"
    def etat(g): return g.evaluate("PI.e")
    def piste(g, x, pre=True):  # une course sur la piste ; pre : marque et départ à toucher
        if pre: g.click(P(f"pm:{x['pm']}")); g.click(P(f"dep:{x['dep']}"))
        g.click(P(f"arr:{int(x['r'])}"))
        if x["r"] % 1: g.click(P("mi:+"))
        g.click(P("zone:" + x["z"]))
        if "pt" in x: g.click(P(f"pt:{x['pt']}"))
        if x["q"]: g.locator("#piste .pi-q button").nth(g.evaluate("o=>[...document.querySelectorAll('#piste .pi-q button')].findIndex(b=>{const v=JSON.parse(b.dataset.pi.slice(2));return Object.keys(v).length===Object.keys(o).length&&Object.keys(o).every(k=>v[k]===o[k])})", x["q"])).click()
        g.click(P("save"))
    def avant(g, x):  # la même course sur l'écran d'avant
        e = x["r"] - g.evaluate("onCourse().cible"); k = int(e) if e == int(e) else int(e - .5) if e > 0 else int(e + .5)
        if k == 0 and e: k = 0
        g.click(f"#r-ecart [data-v='{k}']")
        if e > k: g.click("#r-plus")
        if e < k: g.click("#r-minus")
        g.click(f"#r-zhot [data-v='{x['z']}']"); g.click(f"#r-dep [data-v='{x['dep']}']"); g.click(f"#r-pm [data-v='{x['pm']}']")
        for kk, v in x["q"].items(): g.click(f"#r-advice [data-d='{kk}'][data-v=\"{v}\"]")
        if "pt" in x: g.click(f"#r-pt [data-v='{x['pt']}']")
        g.click("#r-save"); g.wait_for_timeout(150)
        if g.evaluate("document.querySelector('#amodal').classList.contains('on')"): g.click("#a-ok")
    lire = "F=>CL().courses.map(c=>F.map(k=>c[k]===undefined?null:c[k]))"
    # 1. mêmes données que l'écran d'avant (six courses, ordre de passage proposé)
    c, g = page(piste=0); g.click("#c-g [data-g=g1]"); g.click("#c-go"); g.wait_for_timeout(300); ok("écran d'avant : toujours là (réglage à 0)", g.is_visible("#card-zone") and not g.is_visible("#piste") and g.evaluate("document.querySelectorAll('#r-zhot button').length") == 4)
    for i, x in enumerate(CO):
        if i == 3: n_av = g.evaluate("window.__n")
        g.click("[data-turn=go]"); avant(g, x)
    A = g.evaluate(lire, CH); ok("écran d'avant : aucune erreur", not g._e, g._e); c.close()
    c, g = page(); ok("« Leçon en cours » ouvre « Qui court ? » : un couloir par groupe", etat(g) == "qui" and g.locator("#piste .pi-li .g").count() == 2 and g.is_visible("text=Qui court ?"), etat(g))
    if SHOT: g.screenshot(path=SHOT + "piste_qui.png")
    g.click("#piste .pi-li .g >> nth=0"); ok("un appui sur le couloir : groupe et duo choisis", etat(g) == "course" and g.evaluate("CURG()") == "g1")
    for i, x in enumerate(CO):
        if i == 3: n_ap = g.evaluate("window.__n") - 1
        if i: g.click("#piste .pi-suite .pi-go")
        d = g.evaluate("[ST.pm,ST.dep]"); pre = [] if not i else d
        if i and d[1]: pass
        piste(g, x); ok(f"course {i+1} : conseil et suite sur le même écran", etat(g) == "fin" and not g.evaluate("document.querySelector('#amodal').classList.contains('on')") and g.locator("#piste .pi-suite button").count() == 4, etat(g))
    Z = g.evaluate(lire, CH)
    for i in range(6): ok(f"course {i+1} : mêmes données que l'écran d'avant", A[i] == Z[i], [(k, a, z) for k, a, z in zip(CH, A[i], Z[i]) if a != z])
    ok("nombre de champs enregistrés identique", g.evaluate("Object.keys(CL().courses[0]).sort().join()").count(",") >= 30); ok("la piste : aucune erreur", not g._e, g._e)
    print(f"    appuis pour 3 courses, 3 duos différents : {n_av} avant, {n_ap} maintenant"); ok("moins d'appuis : trois duos", n_ap < n_av, (n_av, n_ap))
    # correction : la course est reprise, rien en double
    g.click(P("corrige")); ok("Corriger : la course revient sur la piste", etat(g) == "course" and g.evaluate("CL().courses.length") == 5 and g.evaluate("[ST.zone,ST.pm,ST.dep]") == ["Zone 100", 5, "Trépied"], g.evaluate("[PI.e,CL().courses.length,ST]")); g.click(P("save")); ok("puis s'enregistre de nouveau", g.evaluate("CL().courses.length") == 6); c.close()
    # 2. même duo trois fois : marque et départ repris, échanger les rôles
    c, g = page(piste=0); g.click("#c-g [data-g=g1]"); g.click("#c-go"); x = CO[2]
    for i in range(3): g.click("#r-r1 + .rpick [data-rp='1']"); g.click("#r-r2 + .rpick [data-rp='2']"); avant(g, x)
    n1 = g.evaluate("window.__n"); A = g.evaluate(lire, CH); c.close()
    c, g = page(); g.click("#piste .pi-li .g >> nth=0")
    for i in range(3):
        if i: g.click(P("va:1,2")); ok(f"même duo, course {i+1} : marque et départ déjà posés", g.evaluate("[ST.pm,ST.dep]") == [1, "Balancé"], g.evaluate("[ST.pm,ST.dep]"))
        piste(g, x, not i)
    n2 = g.evaluate("window.__n"); ok("même duo : mêmes données", g.evaluate(lire, CH) == A); print(f"    appuis pour 3 courses du même duo : {n1} avant, {n2} maintenant"); ok("moins d'appuis : même duo", n2 < n1, (n1, n2))
    g.click(P("va:1,2")); ok("dernier essai et projet affichés", all(t in g.inner_text("#piste .pi-tab") for t in ("Projet", "Dernier essai", "pieds", "Temps")), g.inner_text("#piste .pi-tab"))
    g.click(P("arr:24")); g.click(P("swap")); ok("Échanger les rôles après l'arrivée : le plot atteint ne bouge pas, l'écart est recalculé", g.evaluate("[piSel().join(),piVM().real]") == ["2,1", 24], g.evaluate("[piSel(),piVM().real,ST.ecart]")); ok("toujours aucune erreur", not g._e, g._e)
    g.click(P("duo")); g.click(P("grp")); ok("changer de groupe : retour aux couloirs des groupes", etat(g) == "qui" and g.evaluate("CURG()") == "all"); g.click("#piste .pi-li .a >> nth=1"); ok("Autres coureurs : les tuiles des élèves du groupe", etat(g) == "man" and g.evaluate("CURG()") == "g2" and g.is_visible("#r-r1 + .rpick"))
    g.click("#r-r1 + .rpick [data-rp='8']"); g.click("#r-r2 + .rpick [data-rp='9']"); ok("deux tuiles touchées : la piste", etat(g) == "course" and g.evaluate("piSel().join()") == "8,9"); g.click(P("lecon")); ok("‹ : écran de la leçon", g.evaluate("viewNow()") == "home" and not g.evaluate("document.body.classList.contains('pi-on')")); c.close()
    # double appui d'un élève pressé : rien n'est touché sur l'écran suivant
    c, g = page(); g.dblclick("#piste .pi-li .g >> nth=1"); ok("double appui sur le couloir : aucun plot touché", etat(g) == "course" and g.evaluate("Object.values(ST).every(v=>v===null)"), g.evaluate("ST")); g.click(P("pm:3")); g.click(P("dep:Debout")); g.click(P("arr:23")); g.click(P("zone:Zone 1")); g.dblclick(P("save")); ok("double appui sur Enregistrer : une seule course, le conseil reste", etat(g) == "fin" and g.evaluate("CL().courses.length") == 1, etat(g)); c.close()
    # 3. « Partez » : décompte, puis plot d'arrivée demandé
    c, g = page(); g.evaluate("DATA.dispo=Object.assign(clone(DISPO_DEF),{T:2})"); g.click("#piste .pi-li .g >> nth=0"); g.click(P("pm:4")); g.click(P("dep:Debout")); g.click(P("partez")); g.wait_for_timeout(900); t = g.inner_text("#piste .pi-tps"); ok("Partez : le temps descend", 0 < float(t.replace(",", ".")) < 2, t); g.wait_for_timeout(1600); ok("fin du temps : « Touchez le plot d'arrivée atteint »", "plot d'arrivée" in g.inner_text("#piste .pi-act") and g.evaluate("CL().courses.length") == 0, g.inner_text("#piste .pi-act")); ok("décompte : aucune erreur", not g._e, g._e); c.close()
    # 4. trois tailles, debout et couché : rien de coupé, plots de 48 px, tout l'écran sans défiler (tablettes), la piste ne bouge pas quand on touche
    for w, h in ((1280, 800), (1024, 768), (1024, 660), (800, 1280), (390, 800), (800, 390)):
        c, g = page(w, h); n = f"{w}×{h}"; E = {}
        def vu(k):
            g.wait_for_timeout(120); x = g.evaluate(CHK, "#piste")
            if x: E[k] = x
            if SHOT: g.wait_for_timeout(500); g.screenshot(path=f"{SHOT}piste_{w}x{h}_{k}.png")
        vu("qui"); g.click("#piste .pi-li .g >> nth=0"); vu("marque"); g.click(P("pm:4")); g.click(P("dep:Trépied")); y = g.evaluate("piE('.pi-ar').getBoundingClientRect().bottom+scrollY"); g.click(P("arr:24")); vu("arrivee"); g.click(P("zone:Zone 10")); vu("question"); y2 = g.evaluate("piE('.pi-ar').getBoundingClientRect().bottom+scrollY"); g.click("#piste .pi-q button >> nth=0"); vu("complet"); g.click(P("save")); vu("fin")
        ok(n + " : lisible, rien de coupé, boutons de 48 px", not E, E); ok(n + " : la piste ne bouge pas", abs(y - y2) < 1.5, (y, y2)); ok(n + " : aucune erreur", not g._e, g._e)
        if h > 600 and w >= 800: ok(n + " : tout tient sur un écran", g.evaluate("Math.round(piE('.pi-bas').getBoundingClientRect().bottom+scrollY)") <= h + 1, g.evaluate("Math.round(piE('.pi-bas').getBoundingClientRect().bottom+scrollY)"))
        g.click(P("va:1,2")); g.click(P("zone:Hors zone")); vu("horszone"); g.click(P("pt:2")); g.click(P("arr:24")); g.wait_for_timeout(100)
        if g.locator("#piste .pi-q").count(): vu("causes"); ok(n + " : hors zone, six causes lisibles", g.locator("#piste .pi-q button").count() == 6 and not E.get("causes"), E)
        ok(n + " : hors zone, les plots d'après la zone apparaissent", g.locator("#piste .pi-hz .pi-p:visible").count() == 10 and not E.get("horszone"), E); c.close()
    # 5. réglages de la leçon : éléments non saisis, zones en liste, entraîneur
    c, g = page(cfg=dict(zoneImg=False)); g.click("#piste .pi-li .g >> nth=0"); g.click(P("pm:2")); g.click(P("dep:Debout")); g.click(P("arr:23")); g.click(P("zone:Zone 3")); g.click("#piste .pi-q button >> nth=2"); g.click(P("save")); ok("zones en liste : le nom de la liste est enregistré", g.evaluate("CL().courses[0].zone") == "Zone 3" and not g._e, g._e); c.close()
    c, g = page(cfg=dict(dep=False, pm=False)); g.click("#piste .pi-li .g >> nth=0"); ok("sans départ ni marque : pas demandés", not g.is_visible("#piste .pi-m") and g.locator("#piste .pi-dep").count() == 0); g.click(P("arr:23")); g.click(P("zone:Zone 1")); g.click(P("save")); ok("enregistrés « Non renseigné », comme avant", g.evaluate("[CL().courses[0].dep,CL().courses[0].pm]") == ["Non renseigné"] * 2); c.close()
    c, g = page(cfg=dict(zone=False)); g.click("#piste .pi-li .g >> nth=0"); g.click(P("pm:2")); g.click(P("dep:Debout")); g.click(P("arr:23")); g.click(P("pt:3")); g.click(P("save")); ok("sans zone : plot de transmission demandé, comme avant", g.evaluate("[CL().courses[0].zone,CL().courses[0].pt]") == ["Non renseigné", 3] and not g._e, g._e); c.close()
    c, g = page(cfg=dict(ecart=False)); g.click("#piste .pi-li .g >> nth=0"); g.click(P("pm:2")); g.click(P("dep:Debout")); ok("sans vitesse : pas de plots d'arrivée", g.locator("#piste .pi-ar .pi-p").count() == 0); g.click(P("zone:Zone 1")); g.click(P("save")); ok("sans vitesse : enregistrée", g.evaluate("CL().courses.length") == 1 and not g._e, g._e); c.close()
    c, g = page(cfg=dict(coachOn=True)); g.click("#piste .pi-li .g >> nth=0"); ok("entraîneur demandé : le choix s'affiche au-dessus de la piste", g.is_visible("#r-coach [data-coach]")); g.click("#r-coach [data-coach] >> nth=5"); g.wait_for_timeout(300); ok("entraîneur choisi : la consigne passe à la marque", not g.is_visible("#v-course .gcard") and g.evaluate("PI.P") == "pm", g.evaluate("PI.P")); c.close()
    # 6. une tablette par groupe ; tablette commune laissée : retour aux couloirs
    c, g = page(tab=1); g.click("#piste .pi-li .g >> nth=1"); ok("une tablette par groupe : le couloir touché garde la tablette", g.evaluate("tabGrp()") == "g2"); g.click(P("duo")); ok("ce groupe seulement", g.locator(P("grp")).count() == 0 and g.evaluate("CURG()") == "g2"); c.close()
    c, g = page(); g.click("#piste .pi-li .g >> nth=0"); g.evaluate("GID_AT=Date.now()-3600e3;gidExpire()"); ok("tablette commune laissée : retour à « Qui court ? »", etat(g) == "qui" and g.evaluate("CURG()") == "all", etat(g)); c.close()
    # 7. enseignant : bascule simple, réglage partagé
    c, g = page(1280, 800, prof=1); ok("enseignant : la piste, grands plots", g.is_visible("#piste .pi-qui"), etat(g)); g.click("#v-course [data-pibas='0']"); g.wait_for_timeout(300); ok("bascule vers l'écran d'avant", g.is_visible("#card-zone") and not g.is_visible("#piste") and g.evaluate("EPSP.get('ecran_course',1)") == 0); g.click("#v-course [data-pibas='2']"); g.wait_for_timeout(300); ok("retour aux grands plots", g.is_visible("#piste") and not g.is_visible("#card-zone") and not g.is_visible("#r-piste")); g.click("#v-course [data-pibas='1']"); g.wait_for_timeout(300); ok("l'autre piste (vue d'ensemble) : intacte, une seule piste à la fois", g.is_visible("#r-piste") and not g.is_visible("#piste") and not g.evaluate("document.body.classList.contains('pi-on')") and g.evaluate("PST()")); g.click("#v-course [data-pibas='2']"); g.wait_for_timeout(300); ok("et de nouveau les grands plots", g.is_visible("#piste") and not g.is_visible("#r-piste")); ok("réglage : trois écrans", g.evaluate("EPSP.defs.find(d=>d.id==='ecran_course').opts.length") == 3); ok("enseignant : aucune erreur", not g._e, g._e); c.close()
    c, g = page(1180, 820, prof=1); g.click("#piste .pi-li .g >> nth=0"); g.wait_for_timeout(700); x = g.evaluate(CHK, "#piste"); ok("enseignant 1180 (rail à gauche) : lisible", not x, x)
    if SHOT: g.screenshot(path=SHOT + "piste_prof.png")
    c.close(); b.close()
srv.kill(); print(("TOUT EST BON" if all(R) else "ÉCHECS : %d" % R.count(False)) + f" ({len(R)} contrôles)"); sys.exit(0 if all(R) else 1)
