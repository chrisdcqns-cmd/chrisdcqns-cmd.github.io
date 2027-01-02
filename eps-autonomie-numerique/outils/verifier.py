#!/usr/bin/env python3
"""Contrôle avant publication : python3 eps-autonomie-numerique/outils/verifier.py
Vérifie sans navigateur : syntaxe des scripts, liens internes, listes du mode hors ligne, ressources sans classe,
pages construites à partir de src/. Sortie 0 = tout va bien, 1 = au moins un problème (rien n'est modifié)."""
import re, sys, os, glob, json, subprocess, tempfile, pathlib
B = pathlib.Path(__file__).resolve().parent.parent; R = B.parent; pb = []; av = []
def rel(p): return os.path.relpath(p, R)
# 1. syntaxe (node --check) des fichiers .js / .gs et des scripts des pages
tmp = pathlib.Path(tempfile.mkdtemp())
def check(code, nom, module=False):
    t = tmp / ("x.mjs" if module else "x.js"); t.write_text(code, encoding="utf-8")
    r = subprocess.run(["node", "--check", str(t)], capture_output=True, text=True)
    if r.returncode: pb.append("syntaxe : %s : %s" % (nom, r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "?"))
js = [p for p in list(B.glob("*.js")) + list(B.glob("*/*.js")) + list(B.glob("*/src/*.js")) + list(B.glob("**/apps-script/*.gs")) + [R / "sw.js"]]
pages = list(B.glob("*.html")) + list(B.glob("*/*.html")) + list(R.glob("*.html"))
for p in js: check(p.read_text(encoding="utf-8"), rel(p))
for p in pages:
    s = p.read_text(encoding="utf-8", errors="replace")
    for i, m in enumerate(re.finditer(r"<script\b([^>]*)>(.*?)</script>", s, re.S)):
        if "src=" in m.group(1) or not m.group(2).strip() or re.search(r'type="(application/(ld\+)?json|text/|importmap)', m.group(1)): continue
        check(m.group(2), "%s (script %d)" % (rel(p), i + 1), 'type="module"' in m.group(1))
    # 2. liens internes des balises
    for m in re.finditer(r'(?:src|href)="([^"#?:{}$+]+)(?:[?#][^"]*)?"', s):
        u = m.group(1)
        if u.startswith(("//", "data")): continue
        q = (R / u[1:]) if u.startswith("/") else (p.parent / u)
        if not q.exists(): pb.append("lien cassé : %s -> %s" % (rel(p), u))
# 3. hors ligne : fichiers cités présents, fichiers communs gardés partout
communs = sorted(x.name for x in B.glob("eps-*.js"))
def liste(txt, nom):
    m = re.search(r"const %s = (\[.*?\]);" % nom, txt, re.S); return re.findall(r'(B \+ )?"([^"]+)"', m.group(1)) if m else None
racine = (R / "sw.js").read_text(encoding="utf-8"); core = liste(racine, "CORE_FILES") or []
vus = set()
for pre, u in core:
    q = (B / u) if pre else (R / u.lstrip("/"))
    if u.endswith("/") or u == "/": q = q / "index.html"
    if not q.exists(): pb.append("sw.js : fichier à garder introuvable : " + u)
    if (pre, u) in vus: pb.append("sw.js : doublon : " + u)
    vus.add((pre, u))
for c in communs:
    if ("B + ", c) not in core: pb.append("sw.js : fichier commun non gardé hors ligne : " + c)
own = re.search(r"const OWN = (\[.*?\]);", racine); own = json.loads(own.group(1)) if own else []
for d in sorted(x.name for x in B.iterdir() if (x / "index.html").exists()):
    sw = B / d / "sw.js"
    if sw.exists():
        if d + "/" not in own: pb.append("sw.js : « %s/ » a son service worker mais manque dans OWN" % d)
        t = sw.read_text(encoding="utf-8"); cites = set(re.findall(r'"\.\./(eps-[a-z-]+\.js)"', t))
        charge = set(re.findall(r'src="\.\./(eps-[a-z-]+\.js)"', (B / d / "index.html").read_text(encoding="utf-8", errors="replace")))
        besoin = set(communs) if "eps-home.js" in charge else charge
        for c in sorted(besoin - cites - {"eps-sw.js"}): pb.append("%s/sw.js : fichier commun non gardé hors ligne : %s" % (d, c))
        for u in re.findall(r'"((?:\./|\.\./)?[\w./-]+\.(?:html|js|png|webmanifest|webp))"', t):
            if not (B / d / u).exists(): pb.append("%s/sw.js : fichier introuvable : %s" % (d, u))
    elif not any(u == d + "/" for pre, u in core if pre): pb.append("sw.js : l'appli « %s/ » n'est pas gardée hors ligne (CORE_FILES)" % d)
# 4. écran « Choisis ta classe » : au moins une ressource sans classe par appli
for p in B.glob("*/index.html"):
    s = p.read_text(encoding="utf-8", errors="replace")
    if "EPSG_Q" in s and re.search(r"resources:\s*\[\s*\]", s): pb.append("%s : aucune ressource sans classe (resources:[])" % rel(p))
# 5. pages construites à partir de src/ : la page publiée doit être identique à la construction
for d, ordre, marque, f in [("ccf", r"ORDER = (\[.*?\])", "/*APP*/", None), ("orientation", r'for f in (\[.*?\])\)', "/*__JS__*/", 'if (typeof module !== "undefined") module.exports = QR;')]:
    D = B / d; ordre = json.loads(re.search(ordre, (D / "build.py").read_text(encoding="utf-8"), re.S).group(1))
    j = "\n".join((D / "src" / x).read_text(encoding="utf-8") for x in ordre)
    if f: j = j.replace(f, "")
    if (D / "src" / "shell.html").read_text(encoding="utf-8").replace(marque, j) != (D / "index.html").read_text(encoding="utf-8"):
        av.append("%s : src/ en retard sur index.html (index.html est la référence ; build.py refusera d'écraser)" % d)
# 7. repères : une page remplacée par une ancienne version ou par une page fabriquée ailleurs les perd
#    (a) toute appli sans src/ porte le repère « eps-source-directe » ; (b) corrections qui ne doivent jamais disparaître.
for p in list(B.glob("*/index.html")) + [B / "index.html"]:
    if not (p.parent / "src").is_dir() and "eps-source-directe" not in p.read_text(encoding="utf-8", errors="replace")[:600]:
        pb.append("%s : repère « eps-source-directe » absent : la page a été remplacée par une version fabriquée ailleurs ? Repartir de la page publiée (git log)." % rel(p))
REPERES = {
    "co-eval/index.html": ["window.epsOutils = function", "function coRel()", "function coDatesOf()", "function coRelMove(to)", "function coRelSt()", "+ \"|\" + evId", "function bilansPrint(who, oneId)", "function runCmp(oldR, newR, title)", "LS.set(\"rgdraft\"", "function profCorr(", "function addResults(", "id=\"evSai\">✍ Ajouter des résultats", "await api(\"coeResult\", { eleve: me.id", "id=\"peH1\"", "function corrOf(", "function archChanged(", "function mergeMaps(", "const tfixOf = ", "_t: t, _id: me.id", "s.sk.some(", "function bindBilanEdit(", "function noteBig(", "corrige: 2 }", "cr.plus || cr.moins", "function analyse0(", "id=\"nRpAll\"", "data-un=", "function notesPdf(", "async function xlsxBlob(", "cr.temps === \"in\"", "REPL = {", "function code4(", "function vPwd(", "header .epsb{", "openProf(cTab", "retb\" data-nolive", "const pnClasses = ", "data-pn=", "function gridEdit(", "function nivPair(", "async function fichesPdf(", "fullCalcOnLoad", "calcul répartition", "const ptsCfg = ", "const ptsBand = ", "AFLD_PTS = {", "const a2Of = ", "const EMBED =", "function pfBar(", "function soloMig()", "function comListsDialog(", "function profLbil(", "function progDialog(", "function impDialog(", "function aideDialog(", "function poseView(", "const BIL_DEF"],
    "console/index.html": ["function lockNew()", "EPSD.partage(t)", "function navOpen(", "apple-mobile-web-app-capable", "qx = m && m[2]", "window.epsConsoleOk", "function codeAsk(", "function pTransfert(", "function xUnpack(", "data-live", "doit être un nombre", "if (sm) sm.textContent", "Séquences terminées", 'id="seqan"', "function merge(fr)", "epsc-x"],
    "eps-lists.js": ["st.id = \"eps-sel-css\"", "W.EPSDLG = { native:", "window.EPSICO = { on: ON_I", "function goneRm(app, c, cls, k)", "o.rm.indexOf(k) < 0", "(!o.demo && (o.off || [])", "st.id = \"eps-tel\"", "window.epsConfirm = function", "window.EPSBOOT = { done: reveal }", "window.EPSBOXY = { start: start", "function onMut(M)", "function eleveSeul(", "var ISO = /^(ccf", "set: function (id, val)", "EPS_NOLIVE", "eps-nolive-css", "typeof def === \"number\" && (typeof o.v !== \"number\"", "eps-console-css", "window.EPS_CONSOLE = true", "#eps-callb:not("],
    "eps-eval.js": ["function choixEleve()", "function outilsReplies()", "function relMove(app, appNom, cls, to, it)", "A.gridFor(cls) || A.grid()", "M.sesResume = function", "function sesReprendre(c, V)", "M.sesUndo0 = function (cls, list)", "function sesUndo0(c)", "function sesSuppr(c, done)", "M.sesDel = function", "function apAide(t, k, apres)", "M.infoLecon = function", "M.rolesDe = function", "function apW()", "function cfPut(V)", "function sesId2(cls)", "data-pli", "M.bilanHtml = function", "M.bilanBind = function", "M.statsHtml = function", "M.tableHtml = function", "M.ficheHtml = function", "M.ficheBind = function", "M.coefDe = function", "M.coefSet = function", "M.sesAuto = function", "function sesAuto0(", "data-rck", "M.resHtml = function", "M.resWin = function", "M.resCoef = function", "M.sesNew = function", "M.sesBarBind = function", "var dejaL = a ?", "function sesNouvelle(", "function sesHtml(", "data-sesnew", "📊 Ses résultats", "data-recap", "M.phrasesClasse = function", "function serieSitK(", "function partPts(d, pos)", "M.classBtnsHtml = function", "M.quickInto = function", "M.layout = function", "function rapide(", "function srcCfg(", "M.csv = function", "epse-col", "data-g-exp", 'jx.kind === "evaluation"', "function pnOpen(", "pronote: pnOpen", ".epse-ged textarea", "function gridFor(", "function coAdd(", "function coEdit(", "function coEleve(", "n !== P.moi", "J'observe un camarade"],
    "orientation/index.html": ["console ordinateur (cadre", "function coeSlot(", "function versCO()", "vueUrl:'../co-eval/"],
    "eps-shell.js": ["epst-adh", "function navN()", "REGC = EPSR.view(", "function regPar(q)", "function params(q0, host, flt, tete)", "function vueMode()", "epsOutilProf", ".epst-vue .eo{", "sc.id = \"eps-col-css\"", "function seqHome()", "dispatchEvent(new Event(\"eps-bar\"))", "if (acts._h !== H || !acts.firstChild)", "M.evDay = ev === ", "AUTO = \".lc-ov,.gr-w,.epsd-win\"", "Vue élève (classe fictive)", "function evGo(", "function resArrange(", "EVON0", "[\"eval\", \"📋\", \"Évaluer\"]", "function evActs(", "function suiviOn(", "[\"suivi\", \"📡\", \"Suivi\"]", "doit être un nombre", ">✕ Fermer</button></div><iframe", ".epst-dock.lc-ov:not([id])>.lc-top{display:none!important}", "function dockSync(", "function run(x)", ".epst-dock [data-epst-x]{display:none!important}", "undock(true);"],
    "eps-home.js": ["function prepUrl(dir, c, day)", "function retourAppli()", "function rapEnvois(C)", "function rapSonne(", "function rapFin(d, hs, he)", "function rapHoraires(c)", "async function rapChiffre(s, txt)", "async function rapPlan(force)", "b64(new Uint8Array(b))", "function rapUi(el)", "ouvrir=dispenses", "async function dispOpen(opt)", "function dispCss()", "--epsr-c:var(--app,#1F5F8B)", "function regView(host, opt)", "var REG_SECS = [", "async function editLists(pre)", "function h2Ccf(c)", "semaine_suivante_h", "data-h2wk", "function overlay(html, opt)", "o.classList.contains(\"epst-dock\")", "overlay('<div id=\"epsi\"></div>', { keep: 1 })", "function decroches(cls)", "function tutoOpen(", "function outilsEleve()", "function outilsOpen()", "function outilSeq(", "window.EPSO = {", "function mineV()", "\"eps-fresh\"", "window.synchroniser(true)", "#eps-navend.eps-nt>.eps-navb,#eps-navend.eps-nt>#eps-upd", "if (x.apps.com) return x.apps.com.slice()", "if (a === EPSL.app) return; try {", "if (su > +LS2.pend[lid])", "document.documentElement.classList.contains(\"epst-on\")) {", "function actEtat(nom, act)", "var ACO = CK_APP[appDir()], ETA = {}", "function bulPk(a, b)", "var PEND_HORS = { \"eps.tabs.v1\": 1 }", "function bulMig()", "function bulGo(c)", "function pendShow()", "dcf[\"disp|\" + id]", "function busyDoc(d)", "if (st.merge && !st._po && !st.pushOnly)", "n.querySelector(\"table\"))) T.push(n)", "function navHost()", "id: \"undo_bar\"", "on = !!(W.eq || W.who.length || gi >= 0)", "function manyC(L)", "function many(L)", "function updCls(b, base)", "function hdLock()", "window.epsToast = function", "function quitBtn()", "function clsBtn()", "function dispBtn()", "EPSTAC.player(w, c.d", "data-eps-accueil", "data-eps-a11y-c", "window.EPSD_CULT = {", "eps-cultb", "eps-upd-ok{background:#1E6B3F", "z-index:2147483250;", "function motsUses(", "var BUL_EX = [", "function reperesOf(", "function bulLong(", "var BUL_CA = {", "function caDe(", "function bulThemes(", "moyClasse: MC", "function pool(L, fn, chaque)", "function pCommun(d)", "function bulNiveau(", "function notesOf(", "function cpBtn(", "[data-eps-copy]", "function win(id, titre, html)", "W0._open(want, opt)", "function bulConsigne(", "function gnDevine(", "[/^eps\\.genre\\.v1$/, \"gn|\"]", "act: bul ? \"EPS\"", "function vueDemoFiche(", "function vueDemo(", "function callHost(", "EPSD.appels = {", "appel_motifs", "function callHtml(", "function courtsHtml(", "function ctLook()", "function courtsCssLook()", "function callT(", "function trKeep(", "function trRestore(", "bilans(want, true)", "html.eps-tous:not(.eps-teach) #eps-upd{display:none!important}", "data-eps-a11y-h", "function fortApply(", "var LEX = {", "eps.gate.last.", "async function espPublier(", "async function espRelever(", "EPSD.plan = {", "function planCheck(", "function gateSheet(", "sheet: gateSheet", "async function confirmes(", "ESSAIS_MAX"],
    "eps-lecons.js": ["function avData(", "function docCom(", "function pvBlock()", "var JINL = null;", "function gptOpen(l, i)", "function gptImg(d, titre, cb)", "function coursPick(cls, d, h, n)", "function userSits()", "function mainEch()", "function stTops(o)", "function smApply(s, sm)", "function indStep(I)", "function applyMain(l, M)", "function kiGet(id)", "function userEchs()", "function butLab(l)", "function sitInBank(x, rec)", "function drawPlan()", "function segs()", "function ficheOrdre(ids)", "function techOpen(host)", "function launchPop(cls)", "function factsLec(D, e)", "function recapPart(cls)", "!v.ns && v.st > now", "if (h === ov._hh && tsE)", "function liveBar(cls)", "function resumeLive(cls)", "function clsPick(C, cls, on)", "function apHead(cls)", "table.lc-ej tr:first-child{display:none}", "go1 = o.day && D[o.day]", "function seqMove(id, seq, before)", "function dndBind(root)", "function rolesLog(", "function whoGroupe(", "function champsApp(", "function leVal(d, pos)", "var SH_K = \"\";", "function ejRemOpen(", "bx.getAttribute(\"data-aid\") === ID[k]", "function evalJour(", "function ejEdit(", "evalBilActions", "window.epsCtlAlerts", "function ctlDet(", "function ctlTmTick(", "typeof e.x.open === \"function\"", "ctl_inactif_min", "Pilotage de leçon", "function icoPop(", "function gNom(", "EPSD.trash.keep(", "if (WORK) put(KL, WORK)", "dayOf(p.at) === day"],
    "escalade/index.html": ["window.epsOutils=()=>", "function ctlCls(sel,t)", "function tEditG(id)", "k=='sitsa'?", "const dn=n=>", "if(X.length&&P.p!='sa')", "const gLk=id=>", "if(h===S._ctlH)return", "Leçons préparées pour mes autres classes", "id='esc-apv'", "function evMine(cl,e)", "function evPoids(", "function evGrimpes(", "function evPropose(", "window.epsCtlOwn=", "window.epsTabInfo=", ".ccard.blink", "EPSD.appels.html('escalade')"],
    "danse/index.html": ["window.epsOutils = function", "function elPlein(x)", "function recupFaire(cl)", "&& !force) return null;", "EV.bilanHtml(cc, {", "EV.ficheHtml(cc, e", "sesGet: e =>", "data-asesbox", "setProf: (cr, e, v)", "id=\"evPhr\"", "Demande à ton enseignant de créer les groupes.", "SY.c[k] = { u: SY.p[k]", "function P01(", "P01(au.pos)", "P01(sel.pos)", "P01(x.pos)", "EPSG_Q", "UI.mode"],
    "volley/index.html": ["function liveSeqSits()", "function tpsHtml(c)", "function dlItems(c)", "function dlGo(id)", "function dlSync(k)", "function dlPh()", "if(ix>=0){snOpen(ix);return}", "function omVirt(c)", "window.EPS_ECH_PRINCIPAL=function()", "function smEdit(sm0,cb,opt)", "function smHalf(sm,on,nl0)", "function smRec(sm,how,zid)", "function smLossT(n)", "function smPV(sm)", "function sitResHtml(c)", "function sitBilanHtml(c)", "function vFold(k,ico,lab,sum,full,need)", "function snTitleK(c,k)", "function smPreview(sm)", "window.epsSitPreview=function(o)", "window.epsSitsDefaut=function(l)", "window.epsMatchSit={", "function smZone(zid)", "function smOf(c,m)", "function smPickT(c)", "function terSit(c,k,I)", "function smZoneO(id,zid)", "function terMine()", "function essBox(c,t,sk,cr)", "window.SNCALLNOW", "liveM(t0)", "Mobilisation articulaire, puis courses Temps I et Temps II", "window.epsOutils=()=>", "window.epsOwnLecons=true", "function pullOrdre()", "function lecFull(l,i)", "function seqFic()", "if(SEQ_RF&&SEQ_ON)return;", "EPSTV.go('seq')}else{SEQT=", "classList.contains('on') /* 30/11/2026", "M.bilanHtml(cc,{auto:apCardHtml(c)", "e.matchsD", "M.ficheHtml(cc,e", "sesGet:e=>", "setProf:(cr,e,v)", "setDeg:(cr,e,d)", "VOL_LAST", "pd.n=(pd.n||0)+1", "function jsq(", "confirm(&quot;Changer l'équipe", "EPSG.sheet(", "window.epsCtlOwn=", "EPSD.courts({dispo:'vert',sport:'volley'"],
    "badminton/index.html": ["eps-zones.js", "BZ().svg(o)", "window.epsOutils=()=>", "window.epsOwnLecons=true;window.epsOwnTechSeg=true", "function pullOrdre()", "data-bad-terr", "withClass:(n,f)=>", "EVB.bilanHtml(cc", "EVB.ficheHtml(", "function evbMatchs(", "sesGet:e=>", "setDeg:(cr,e,d)", "BAD_LAST", "pd.n=(pd.n||0)+1", "EPSG.sheet(", "Fiches techniques", "window.epsCtlOwn=", "dispo:tn===5?'bad5':tn===7?'bad7':'ligne'"],
    "acrosport/index.html": ["window.epsOutils=()=>", "GDEMO=\"gdemo\"", "EPSG.sheet(", "Array.isArray(def)!==Array.isArray(p)", "const autres="],
    "crosstraining/index.html": ["window.epsOutils=()=>", "M3D.bande()", "M3D.voir(e.id,n)", "const ETIR_BASE", "function livePub(", "function liveVoir(", "disabled tabindex=\"-1\"", "window.epsCtlAlerts = function(cls)", "const LIVE_K", "function panneauClasses(", "Array.isArray(f.exercices)", "<script src=\"ct-plus.js\"></script>", "WODS.push(...CTP.WODS)", "etir:CTP.vueHub", "contenus:CTP.vueContenus", "if(ph.db!=null){ if(TM.mnOk)", "CTP.adaptPour(J)", "CTP.perso(WODS)", "function compter(type, pj)", "function annulerAppui(", "function cibleTot(x)", "resultats:(e,cl)=>CTP.evResultats(e,cl)", "function exDe(j)", "CTP.repQte(e,niv)", "CTP.sportHtml()", "zone:z"],
    "step/index.html": ["window.epsOutils=()=>", "function okPas(", "function mtTic(", "EPSG_Q", "function edBrancher(", "function ctlHtml(", "function fcOk(", "function plDessin(", "const VUE=!!window.EPS_VUE_ELEVE", "function donneesExport("],
    "ultimate/index.html": ["window.epsOutils=()=>", "function evulItems(", "EPSD.syncOne(KST)", "function rencontres(", "EPSG_Q", "m.by!==devId()", "id=\"modeBar\"", "function espritOuvrir(", "function possession(", "data-act=\"perdu\"", "if(!o||o.st!==1||!estProf()) return null", "eps-source-directe"],
    "tennistable/index.html": ["eps-zones.js", "function ficheJ(", "function salleSvg(", "function tabExtras(", "eps-tournoi.js", "function mdScore(", "EPSTN.scSet", "eps-maniere.js", "EPSMAN.mini", "sport:\"tennistable\"", "function profilJ(", "function ptVal(", "function tableSvg(", "function vReg(", "const REG0=", "window.epsOutils=", "function serveur(", "function gagnant(", "EPSD.syncOne(KST)", "EPSG_Q", "function conseilJ("],
    "natation/index.html": ["window.epsOutils=", "function aObserver(", "function indices(", "const ASNS=", "function vAsnsEl(", "EPSD.syncOne(KST)", "EPSG_Q", "function conseilSit(", "function dispenses("],
    "biathlon/index.html": ["function classementEq(", "window.epsOutils=", "const tirsMax=", "poursuite:()=>", "function evbiItems(", "EPSD.syncOne(KST)", "EPSG_Q", "function conseilSit(", "if(!r||r.st!==1||!estProf()) return null", "window.epsCtlOwn=", "window.epsConseil=", "function rFinTir(", "function rCircuit(", "const repsDus=", "data-eps-ownundo", "eps-source-directe"],
    "handball/index.html": ["window.epsOutils=()=>", "function evhbItems(", "EPSD.syncOne(KST)", "function rencontres(", "EPSG_Q", "m.by!==devId()", "id=\"modeBar\"", "function conseilSit(", "if(!o||o.st!==1||!estProf()) return null", "function terrainsHB(", "window.epsCtlOwn=", "sport:\"handball2\"", "eps-source-directe"],
    "basket/index.html": ["window.epsOutils=()=>", "function evbkItems(", "EPSD.syncOne(KST)", "function rencontres(", "EPSG_Q", "m.by!==devId()", "id=\"modeBar\"", "function conseilSit(", "if(!o||o.st!==1||!estProf()) return null", "function conseilEq(", "sitsVus().includes", "function terrainsBK(", "window.epsCtlOwn="],
    "ccf/index.html": ["tabs:{ccf:false,seq:"],
    "mon-bilan/index.html": ["function culture()", "ton enseignant", "kind === \"espace\"", "dropchk", "function mission(", "un seul envoi à la fois", "essais automatiques seulement", "../step/export.js", "if (APERCU) return;", "APERCU || !ESP", "function garde()"],
    "espace/index.html": ["E.publier(", "E.relever()", "noindex", "function mget(", "E.dispenses(", "get(DIRS.step).step"],
    "eps-tactique.js": ["function car(s)", "function player(el, d0, opt)", "function surChemin(P, e)", "pathClear: function", "function frames(d)", "frameAdd: function", "function places(s, n)", "function editor(", "function depart("],
    "eps-culture.js": ["function quiz(dir)", "window.EPSCULT = {", "function dossier(nom)"],
    "eps-ref.js": ["x.M.sesRel(c.nom)", "typeof A.withClass === \"function\"", "function mergeRec(cur, o)", "eps.ref.remerge1", "if (o1.nt == null && o0.nt != null)", "stO[nk(full)]", "o.nt = r2(+pr.note)", "function snapInst(", "function profil(", "function link(", "if (!nb) return;", "function lecTr(", "function gridsPlus(", "c.raw === raw", "function coVals(", "function colPut(", "EPSD.trash.keep("],
    "referentiel/index.html": ["function edtTi(D)", "function clsRows(D, cls)", "Absent(e) pendant l'évaluation (appel)", "Aucune proposition\n     automatique", "(s.ev ? \"|\" + s.ev", "function bulOf(cls, p)", "if (st && c.src === \"man\")", "table.cn.fit{width:100%}", "own || mine[k]", "function cnDiag(cls, an, all, PLL)", "function cnStick(", "function cxEdit(", "eps.cn.alx", "function goApp(app, q)", "function relever(", "function lnEdit(", "✕ Ne rien ajouter", "function vCdc(", "function saisie(", "function nbr("],
    "relais/index.html": ["window.epsOutils=()=>", "EVRL.bilanHtml(c)", "function evFicheHTML(", "EVRL.ficheBind(", "data-evcoef", "function pnm(e)", "resultats:()=>({own:1})", "sesGet:e=>", "function evKeep(", "evKeep(c,renderEval)", "const PERF_PART=", "r.perf=r.pReach>=S-1e-9?4", "data-evst=", "absent:e=>evSt(evrO(e))", "o.st?{st:o.st}:{}", "function zK(z)", "zs=L.map(c=>zK(c.zone))", "DIAG[zK(ST.zone)]", "function fePop(", "fePop(+g.dataset.fego)", "var RL_BIL=0", "setDeg:(cr,e,d)", "function goBilans(", "let GO_AFTER=null", "lid=CLE()?CLE().id:null,prof", "function seqOpen(", "function evCourses(", "let EV_SCOPE=", "go:()=>go('seq')", "cls:{go:()=>go('classes')", "function renderLvCtl(", "function renderFiche(", "function goJour(", "window.epsCtlOwn={ctl:1", "« 📱 Écran des élèves » retiré", ],
    "eps-groupes.js": ["data-sc style=", "position:sticky;bottom:0", "function terrain(", "v.grp.nm = noms", "function imgSet(", "TZC = 24000"],
    "tactique/index.html": ["function drawCar()", "function drawTps()", "function partager()", "function intact()", "EPSD.plan.send(", "EPSD.plan.live(", "data-all"],
    "traceur/index.html": ["function scaleItems(", "function setMid(", "epsTraceOut", "function drawCourt(", "function cut(", "res/index.json", "function recol(", "const RIG = (function", "function plDraw(", "function behind(", "function homCam(", "eps-sil"],
    "boite/index.html": ["function chrono(", "function compteur(", "function video(", "function analyse(", "function aCfg(", "function marks(", "function rpSet(", "function charge("],
    "attestation/index.html": ["À faire valider par ton chef d'établissement", "pre: \"at|\"", "noindex", "sheet a5 one"],
    "quiz/index.html": ["function okQ(", "var PROPS = ", "pre: \"qz|\"", "function garder("],
    "carnet/index.html": ["function courant(", "function garder(", "function orphelins(", "function ouvert(", "pre: \"cn|\"", "Ce n'est pas le bon code"],
    "guide/index.html": ["data-niv=\"a\"", "data-niv=\"b\"", "data-niv=\"c\"", "function rendre(", "function chercher(", "function imprimer(", "noindex", "EPSD.askCode()", "contenu.js"],
    "guide/contenu.js": ["G.a.gen = [", "G.b.gen = [", "G.c.gen = [", "act(\"ccf\"", "[\"aide\", \"commun\"]", "ce qu'il y a à faire pour être en réussite", "ce qu'il y a à faire pour faire"],
    "eps-guides.js": ["← Accueil · ← Retour · ✕ Fermer", "📖 Guides"],
    "apps-script/Code.gs": ["res.aiv = 14", "function sauvegardeQuotidienne(", "q.op === 'coregles'", "p.ai === 'classe'", "le repère [Prénom] (une fois)", "function modele_(", "function sansCache_(", "function lisJson_(", "function syncChk_(", "res.chkv = 1"],
}
for f, L in REPERES.items():
    t = (B / f).read_text(encoding="utf-8", errors="replace")
    for x in L:
        if x not in t: pb.append("%s : correction disparue (« %s ») : fichier remplacé par une version plus ancienne ?" % (f, x[:50]))
# 8. guides : images citées présentes et gardées hors ligne, trois niveaux pour « Général » et chaque activité, vocabulaire
gc = (B / "guide" / "contenu.js").read_text(encoding="utf-8")
for im in sorted(set(re.findall(r'"([a-z0-9-]+\.jpg)"', gc))):
    if not (B / "guide" / "img" / im).exists(): pb.append("guide : image citée introuvable : " + im)
    elif ("B + ", "guide/img/" + im) not in core: pb.append("guide : image non gardée hors ligne (CORE_FILES) : " + im)
for im in sorted(x.name for x in (B / "guide" / "img").glob("*.jpg")):
    if '"%s"' % im not in gc: pb.append("guide : image inutilisée dans guide/img : " + im)
ga = re.findall(r'\{ k: "([a-z]+)", nom:', gc.split("var NIV")[0])
for k in ga[1:]:
    if 'act("%s"' % k not in gc: pb.append("guide : pas de guide pour l'activité « %s »" % k)
    elif '["aide", "%s"]' % k not in gc: pb.append("guide : le niveau détaillé de « %s » ne reprend pas eps-guides.js" % k)
for mot in ("séance", "Séance", " cycle ", "ce qui manque", "pas encore disponible", "à venir"):
    if mot in gc.split("window.EPS_GUIDE")[1]: pb.append("guide : mot à éviter « %s » (leçon / séquence ; ne jamais lister ce qui manque)" % mot.strip())
# 3 bis. ressources hors ligne (hors-ligne.json, 10/12/2026) : fichiers présents ; toutes les vidéos de l'Acrosport y sont
try:
    HL = json.loads((B / "hors-ligne.json").read_text(encoding="utf-8"))
    for lot in HL["lots"]:
        for f in lot["files"]:
            if not (B / lot["dir"] / f).exists(): pb.append("hors-ligne.json : fichier introuvable : " + lot["dir"] + f)
    acv = set(re.findall(r'"v":"(v/[^"]+\.mp4)"', (B / "acrosport" / "index.html").read_text(encoding="utf-8")))
    hv = set(f for lot in HL["lots"] if lot["dir"] == "acrosport/" for f in lot["files"])
    for f in sorted(acv - hv): pb.append("hors-ligne.json : vidéo de l'Acrosport absente de la liste : " + f)
    # mannequin 3D de Cross-training : même numéro de copie dans sw.js et hors-ligne.json, tous ses fichiers dans la liste
    lm = next(l for l in HL["lots"] if l["dir"] == "crosstraining/muscles/"); mv = {f.name for f in (B / "crosstraining" / "muscles").iterdir() if f.suffix in (".json", ".webp")}
    if 'const MUSC = "%s"' % lm["cache"] not in (B.parent / "sw.js").read_text(encoding="utf-8"): pb.append("mannequin 3D : numéro de copie différent entre sw.js (MUSC) et hors-ligne.json")
    if set(lm["files"]) != mv: pb.append("hors-ligne.json : fichiers du mannequin 3D à remettre à jour : " + ", ".join(sorted(set(lm["files"]) ^ mv)))
except Exception as e: pb.append("hors-ligne.json illisible : %s" % e)
# gestes en 3D (01/01/2027) : chaque geste annoncé existe, avec l'empreinte écrite dans sa liste (sinon la tablette garderait l'ancien) ; listes des sports dans sw.js ; fiches de eps-gestes.js connues
try:
    import hashlib; GD = B / "gestes3d" / "gestes"; SWT = (B.parent / "sw.js").read_text(encoding="utf-8"); vus = set()
    for f in sorted(GD.glob("*.json")):
        J = json.loads(f.read_text(encoding="utf-8"))
        if 'gestes3d/gestes/' + f.name not in SWT: pb.append("gestes en 3D : liste absente de sw.js : " + f.name)
        if f.stem == "acrosport":   # acrosport : les figures annoncées par eps-gestes.js (bouton « Voir la pyramide en 3D ») sont celles de la liste, et des figures de l'appli
            fg = set(re.search(r'/\*@fig3d\*/"(.*?)"', (B / "eps-gestes.js").read_text(encoding="utf-8")).group(1).split()); sc = {s["id"] for s in J["a"]["scenes"] if not s["id"].startswith("montage")}; ap = (B / "acrosport" / "index.html").read_text(encoding="utf-8")
            if fg != sc: pb.append("acrosport en 3D : liste de eps-gestes.js différente de acrosport.json : %s" % sorted(fg ^ sc)[:5])
            for i in sc:
                if '"id":"%s"' % i not in ap: pb.append("acrosport en 3D : figure inconnue de l'appli : " + i)
        for k, v in J["v"].items():
            q = GD / (k + ".bin"); vus.add(k)
            if not q.exists(): pb.append("gestes en 3D : fichier introuvable : " + k)
            elif hashlib.sha256(q.read_bytes()).hexdigest()[:8] != v: pb.append("gestes en 3D : empreinte à refaire (range.py --marques) : " + k)
    for q in GD.rglob("*.bin"):
        if q.relative_to(GD).as_posix()[:-4] not in vus: pb.append("gestes en 3D : fichier inutile : " + q.name)
except Exception as e: pb.append("gestes en 3D illisibles : %s" % e)
# 5 bis. rapidité (29/11/2026) : pas d'images en masse écrites dans une page, pas de bibliothèque de vendor/ recopiée dans une page
VEND = {}
for k in ("pdf-lib.min.js", "jszip.min.js"):
    try: VEND[k] = (B / "vendor" / k).read_text(encoding="utf-8").strip()[:120]
    except Exception: pass
for pg in pages:
    t = pg.read_text(encoding="utf-8")
    big = [m for m in re.finditer(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=]{3000,}", t)]
    if len(big) > 3 or sum(len(m.group(0)) for m in big) > 300000: pb.append("rapidité : %s contient %d images écrites dans la page (%d Ko) : les mettre en fichiers (voir acrosport/img)" % (rel(pg), len(big), sum(len(m.group(0)) for m in big) // 1024))
    for k, v in VEND.items():
        if v and v in t: pb.append("rapidité : %s contient une copie de vendor/%s : la charger au premier export" % (rel(pg), k))
# 6. code des boutons (attributs on…) : JavaScript valide une fois la page affichée (apostrophe non protégée, etc.)
# guide : une virgule oubliée entre deux entrées cassait la fiche d'utilisation de toutes les applis (08/12/2026)
r = subprocess.run(["node", "-e", "global.window={};require(process.argv[1]);const G=window.EPS_GUIDES;for(const k in G)[...(Array.isArray(G[k])?G[k]:G[k].items||[])].forEach((x,i)=>{if(!Array.isArray(x)||x.length<2)console.log(k+' '+i)})", str(B / "eps-guides.js")], capture_output=True, text=True)
if r.returncode or r.stdout.strip(): pb.append("eps-guides.js : entrée invalide (" + (r.stdout.strip() or r.stderr[-200:]) + ")")
r = subprocess.run(["node", str(B / "outils" / "boutons.js")] + [str(p) for p in list(B.glob("*.js")) + pages], capture_output=True, text=True)
if r.returncode: pb += ["bouton : " + l for l in r.stdout.strip().split("\n")[:-1] if l.strip()]
for x in av: print("⚠ ", x)
for x in pb: print("✗ ", x)
# ⚡ empreintes de la mise à jour par différence (13/12/2026) : à refaire à chaque publication
try:
    import importlib.util as _iu; _sp = _iu.spec_from_file_location("empreintes", str(B / "outils" / "empreintes.py")); _em = _iu.module_from_spec(_sp); _sp.loader.exec_module(_em)
    _ok = (B / "empreintes.json").exists() and (B / "empreintes.json").read_text(encoding="utf-8") == json.dumps(_em.calcule(), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    if not _ok: pb.append("empreintes.json pas à jour : lancer python3 eps-autonomie-numerique/outils/empreintes.py avant de publier")
except Exception as _e: pb.append("empreintes : contrôle impossible (%s)" % _e)
print("%d problème(s), %d avertissement(s) · %d pages, %d scripts contrôlés" % (len(pb), len(av), len(pages), len(js)))
sys.exit(1 if pb else 0)
