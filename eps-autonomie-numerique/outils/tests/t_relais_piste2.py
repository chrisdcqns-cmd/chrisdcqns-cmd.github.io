# 🏃 Relais, écran des courses « La piste épurée » (réglage ecran_course = 2, 01/01/2027) : les plots restent ce qu'on touche, tout sur un seul écran ; mêmes données que l'écran d'avant,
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
    def piste(g, x):  # une course sur la piste : arrivée, zone, réponse ; marque et départ seulement s'ils sont demandés
        g.click(P(f"arr:{int(x['r'])}"))
        if x["r"] % 1: g.click(P("mi:+"))
        g.click(P("zone:" + x["z"]))
        if "pt" in x: g.click(P(f"pt:{x['pt']}"))
        if x["q"]: g.locator("#piste .pi-q button").nth(g.evaluate("o=>[...document.querySelectorAll('#piste .pi-q button')].findIndex(b=>{const v=JSON.parse(b.dataset.pi.slice(2));return Object.keys(v).length===Object.keys(o).length&&Object.keys(o).every(k=>v[k]===o[k])})", x["q"])).click()
        if g.evaluate("PI.P") == "pm": g.click(P(f"pm:{x['pm']}"))
        if g.evaluate("PI.P") == "dep": g.click(P(f"dep:{x['dep']}"))
        if g.evaluate("ST.pm!==%d||ST.dep!=='%s'" % (x["pm"], x["dep"])): g.click(P("av")); g.click(P(f"pm:{x['pm']}")); g.click(P(f"dep:{x['dep']}")); g.click(P("av0"))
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
    # 1. mêmes données que l'écran d'avant, champ par champ
    def six(piste_, faire, debut):
        c, g = page(piste=piste_); debut(g); n = 0
        for i, x in enumerate(CO):
            if i == 3: n = g.evaluate("window.__n")
            faire(g, x, i)
        r = g.evaluate(lire, CH); e = list(g._e); return c, g, r, n, e
    def d0(g): g.click("#c-g [data-g=g1]"); g.click("#c-go"); g.wait_for_timeout(300)
    def f0(g, x, i): g.click("[data-turn=go]"); avant(g, x)
    c, g, A, n_av, e = six(0, f0, d0); ok("écran d'avant : aucune erreur", not e, e); c.close()
    def f2(g, x, i):
        g.click("#piste .pi-pied [data-pi^=va]" if not i else "#piste .pi-su .pi-go"); piste(g, x)
    c, g, Z, n_ap, e = six(2, f2, lambda g: g.click(P("g:g1")))
    for i in range(6): ok(f"course {i+1} : mêmes données que l'écran d'avant", A[i] == Z[i], [(k, a, z) for k, a, z in zip(CH, A[i], Z[i]) if a != z])
    print(f"    appuis pour 3 courses, coureurs différents : {n_av} avant, {n_ap} maintenant"); ok("moins d'appuis", n_ap < n_av, (n_av, n_ap)); ok("la piste : aucune erreur", not e, e)
    g.click(P("corrige")); ok("Corriger : la course revient", etat(g) == "course" and g.evaluate("CL().courses.length") == 5 and g.evaluate("[ST.zone,ST.pm]") == ["Zone 100", 5]); g.click(P("save")); ok("puis s'enregistre de nouveau", g.evaluate("CL().courses.length") == 6); c.close()
    # 2. les mêmes coureurs trois fois ; rôles échangés ; choix des coureurs
    c, g = page(piste=0); d0(g)
    for i in range(3): g.click("#r-r1 + .rpick [data-rp='1']"); g.click("#r-r2 + .rpick [data-rp='2']"); avant(g, CO[2])
    n1 = g.evaluate("window.__n"); c.close(); c, g = page(); ok("tablette commune : le groupe d'abord", g.locator("#piste [data-pi^='g:']").count() == 2); g.click(P("g:g1")); g.click(P("n:1")); ok("« Hugo a donné. À qui ? »", "Hugo a donné" in g.inner_text("#piste .pi-qt")); g.click(P("n:2")); ok("une seule bande, pas de plots de marque après la course", g.evaluate("[PI.P,document.querySelectorAll('#piste .pi-g').length,document.querySelectorAll('#piste [data-pi^=\"pm:\"]').length]") == ["ecart", 1, 0])
    for i in range(3):
        if i: g.click(P("va:1,2")); ok(f"mêmes coureurs, course {i+1} : marque et départ repris", g.evaluate("[ST.pm,ST.dep]") == [1, "Balancé"])
        piste(g, CO[2])
    n2 = g.evaluate("window.__n"); print(f"    appuis pour 3 courses, mêmes coureurs : {n1} avant, {n2} maintenant"); ok("moins d'appuis : mêmes coureurs", n2 < n1, (n1, n2))
    g.click(P("va:1,2")); g.click(P("arr:24")); g.click(P("swap")); ok("rôles échangés : le plot atteint ne bouge pas", g.evaluate("[piSel().join(),piVM().real]") == ["2,1", 24]); g.click(P("duo")); g.click(P("man")); ok("élève d'un autre groupe : les tuiles", etat(g) == "man"); g.click(P("man0")); g.click(P("grp")); ok("changer de groupe", g.locator("#piste [data-pi^='g:']:visible").count() == 2 and g.evaluate("CURG()") == "all"); ok("aucune erreur", not g._e, g._e); c.close()
    c, g = page(); g.click(P("g:g1")); g.click("#piste .pi-pied [data-pi^=va]"); g.click(P("arr:23")); g.click(P("zone:Zone 1")); g.click(P("pm:3")); g.click(P("dep:Debout")); g.dblclick(P("save")); ok("double appui sur Enregistrer : une seule course", etat(g) == "fin" and g.evaluate("CL().courses.length") == 1); c.close()
    # 3. réglage « pendant la course »
    c, g = page(); g.evaluate("EPSP.set('piste_pendant',1);DATA.dispo=Object.assign(clone(DISPO_DEF),{T:1})"); g.click(P("g:g1")); g.click("#piste .pi-pied [data-pi^=va]"); g.click(P("pm:4")); g.click(P("dep:Debout")); g.click(P("partez")); g.wait_for_timeout(1500); ok("pendant la course : « Partez », puis le plot atteint", g.evaluate("PI.P") == "ecart" and not g._e, (g.evaluate("PI.P"), g._e)); c.close()
    # 4. tablettes, couchées et debout : lisible, 48 px, un seul écran
    for w, h in ((1280, 800), (1180, 820), (1024, 768), (1024, 660), (800, 1280), (768, 1024)):
        c, g = page(w, h); n = f"{w}×{h}"; E = {}; B0 = []
        def vu(k):
            g.wait_for_timeout(120); x = g.evaluate(CHK, "#piste")
            if x: E[k] = x
            if etat(g) in ("course", "fin"): B0.append(g.evaluate("[Math.round(piE('.pi-sol').getBoundingClientRect().top+scrollY),Math.round(piE('.pi-sol').offsetHeight)]")); b_ = g.evaluate("Math.round(piE('.pi-bas').getBoundingClientRect().bottom+scrollY)"); (b_ > h + 1) and E.setdefault("bas " + k, b_)
        vu("groupe"); g.click(P("g:g1")); vu("qui"); g.click(P("n:1")); g.click(P("n:2")); vu("arrivee"); g.click(P("arr:24")); vu("zone"); g.click(P("zone:Hors zone")); vu("apres zone"); g.click(P("pt:2")); vu("question"); g.click("#piste .pi-q button >> nth=0"); vu("marque"); g.click(P("pm:4")); vu("depart"); g.click(P("dep:Trépied")); vu("complet"); g.click(P("save")); vu("fin")
        ok(n + " : lisible, 48 px, tout sur un écran", not E, E); ok(n + " : la piste ne bouge pas", all(b == B0[0] for b in B0), B0); ok(n + " : aucune erreur", not g._e, g._e); c.close()
    c, g = page(390, 800); ok("téléphone : l'autre piste", g.evaluate("PST()&&!pisteOn()") and g.is_visible("#r-piste") and not g._e, g._e); c.close()
    # 5. réglages de la leçon
    def deb(**k): c, g = page(**k); g.click(P("g:g1")); g.click("#piste .pi-pied [data-pi^=va]"); return c, g
    c, g = deb(cfg=dict(zoneImg=False)); g.click(P("arr:23")); g.click(P("zone:Zone 3")); g.click("#piste .pi-q button >> nth=2"); g.click(P("pm:2")); g.click(P("dep:Debout")); g.click(P("save")); ok("zones en liste : le nom de la liste est enregistré", g.evaluate("CL().courses[0].zone") == "Zone 3" and not g._e, g._e); c.close()
    c, g = deb(cfg=dict(dep=False, pm=False)); g.click(P("arr:23")); g.click(P("zone:Zone 1")); g.click(P("save")); ok("sans départ ni marque : « Non renseigné », comme avant", g.evaluate("[CL().courses[0].dep,CL().courses[0].pm]") == ["Non renseigné"] * 2); c.close()
    c, g = deb(cfg=dict(zone=False)); g.click(P("arr:23")); g.click(P("pt:3")); g.click(P("pm:2")); g.click(P("dep:Debout")); g.click(P("save")); ok("sans zone : plot de transmission demandé", g.evaluate("CL().courses[0].pt") == 3 and not g._e, g._e); c.close()
    c, g = deb(cfg=dict(ecart=False)); g.click(P("zone:Zone 1")); g.click(P("pm:2")); g.click(P("dep:Debout")); g.click(P("save")); ok("sans vitesse : enregistrée", g.evaluate("CL().courses.length") == 1 and not g._e, g._e); c.close()
    c, g = deb(cfg=dict(coachOn=True)); ok("entraîneur demandé au-dessus de la piste", g.is_visible("#r-coach [data-coach]")); g.click("#r-coach [data-coach] >> nth=5"); g.wait_for_timeout(300); ok("puis le plot atteint", g.evaluate("PI.P") == "ecart"); c.close()
    # 6. tablette d'un groupe ; tablette commune laissée
    c, g = page(tab=1); g.click(P("g:g2")); ok("une tablette par groupe : gardée", g.evaluate("tabGrp()") == "g2" and g.locator(P("grp")).count() == 0); c.close()
    c, g = page(); g.click(P("g:g1")); g.evaluate("GID_AT=Date.now()-3600e3;gidExpire()"); ok("tablette commune laissée : retour aux groupes", g.evaluate("CURG()") == "all"); c.close()
    # 7. enseignant : bascule simple, réglage partagé
    c, g = page(1280, 800, prof=1); ok("enseignant : la piste épurée", g.is_visible("#piste .pi-qui"), etat(g)); g.click("#v-course [data-pibas='0']"); g.wait_for_timeout(300); ok("bascule vers l'écran d'avant", g.is_visible("#card-zone") and not g.is_visible("#piste") and g.evaluate("EPSP.get('ecran_course',1)") == 0); g.click("#v-course [data-pibas='2']"); g.wait_for_timeout(300); ok("retour à la piste épurée", g.is_visible("#piste") and not g.is_visible("#card-zone") and not g.is_visible("#r-piste")); g.click("#v-course [data-pibas='1']"); g.wait_for_timeout(300); ok("l'autre piste (vue d'ensemble) : intacte, une seule piste à la fois", g.is_visible("#r-piste") and not g.is_visible("#piste") and not g.evaluate("document.body.classList.contains('pi-on')") and g.evaluate("PST()")); g.click("#v-course [data-pibas='2']"); g.wait_for_timeout(300); ok("et de nouveau la piste épurée", g.is_visible("#piste") and not g.is_visible("#r-piste")); ok("réglage : trois écrans", g.evaluate("EPSP.defs.find(d=>d.id==='ecran_course').opts.length") == 3); ok("enseignant : aucune erreur", not g._e, g._e); c.close()
    c, g = page(1180, 820, prof=1); g.click("#piste [data-pi^='g:'], #piste [data-pi^=va]"); g.wait_for_timeout(700); x = g.evaluate(CHK, "#piste"); ok("enseignant 1180 (rail à gauche) : lisible", not x, x)
    if SHOT: g.screenshot(path=SHOT + "piste_prof.png")
    c.close(); b.close()
srv.kill(); print(("TOUT EST BON" if all(R) else "ÉCHECS : %d" % R.count(False)) + f" ({len(R)} contrôles)"); sys.exit(0 if all(R) else 1)
