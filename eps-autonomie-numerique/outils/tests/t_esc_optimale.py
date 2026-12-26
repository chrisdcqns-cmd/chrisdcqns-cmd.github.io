# Escalade : difficulté optimale (tablette de contrôle), carte de grimpeur, conseil après la grimpe (07/12/2026).
import pret
import sys,subprocess,time,json,os
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1]; SH=os.environ.get("SHOT")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8852","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
R=[];E=[]
def ok(n,c,d=""): R.append((n,bool(c),d))
NOMS=["Léa M","Noah B","Inès D","Tom R"]
INIT="""try{if(!localStorage.getItem('tt')){localStorage.setItem('tt','1');
localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT6',el:%s,u:1}},pend:{},since:0}));}localStorage.setItem('eps.teach.until',%s)}catch(e){}"""
SEED="""()=>{const k=CL.find(c=>c.nom=='2GT6'),d=today();const L={id:'L1',cl:k.id,d,min:4,obj:'Choisir une voie à mon niveau',cr:['h','a'],req:[],sit:[]};CF.lec=[L];CF.sea=clone(L);CF.sel=k.id;
CF.gps=[{id:'g1',cl:k.id,d,el:[...k.el],ts:1}];CF.grp={cl:k.id,d,el:[...k.el],gid:'g1'};let i=0;
const A=(el,vo,c,dd,h,a=0)=>R.push({id:'x'+i++,lid:'L1',ts:d+' 10:'+String(10+i),cl:'2GT6',el,vo,c,d:dd,h,a,m:'',p:'',cp:'',pm:'',pof:'',k:'',why:'',asr:'',cas:'',obs:'',tab:''});
A(k.el[0],11,'Vert','4c+',9);A(k.el[0],5,'Jaune','5a',9);A(k.el[0],9,'Orange','5a',9);A(k.el[0],1,'Jaune','5b',7);A(k.el[0],3,'Vert','5c',3);
A(k.el[1],11,'Vert','4c+',9);A(k.el[1],5,'Jaune','5a',9,1);A(k.el[2],13,'Rose','4',9);A(k.el[2],11,'Vert','4c+',9);A(k.el[3],13,'Rose','4',3);A(k.el[3],11,'Vert','4c+',4);save();return k.el}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--no-sandbox"])
    def page(t,w,h):
        c=b.new_context(service_workers="block",viewport={"width":w,"height":h}); c.add_init_script(INIT%(json.dumps(NOMS),"String(Date.now()+36e5)" if t else "'0'"))
        p=c.new_page(); p.on("pageerror",lambda e:E.append(str(e)[:200])); p.goto("http://localhost:8852/eps-autonomie-numerique/escalade/"); p.wait_for_timeout(4500); return p,p.evaluate(SEED)
    p,el=page(1,1280,800)
    o=p.evaluate("el=>el.map(n=>{const o=optOf('2GT6',n);return [o.t,o.e]})",el)
    ok("optimales travail / évaluation", o==[['5b','5a'],['5a','4c+'],['5a','4c+'],['4','']], o)
    p.evaluate("()=>{S.T=true;S.t='ctl';S.cvw='t';render()}"); p.evaluate("EPSLC.ctl.start('2GT6')"); p.wait_for_timeout(1500); p.evaluate("()=>{try{EPSLC.phases.open('2GT6','direct')}catch(e){}S.t='ctl';render()}"); p.wait_for_timeout(1200)
    th=p.evaluate("[...document.querySelectorAll('.ctt tr:first-child th')].map(x=>x.textContent)")
    ok("colonnes : rien de perdu", all(x in th for x in ['Élève','Voies','Haut. max','Opt. travail','Opt. éval.','Tops','Cotations tentées','Grimpes','Permis']), th)
    w=p.evaluate("[...document.querySelectorAll('td.topt')].map(x=>x.offsetWidth)"); ok("colonnes étroites", len(w)==8 and max(w)<=80, w)
    if SH: p.screenshot(path=SH+"/ctl.png")
    ok("hauteur à annoncer", p.evaluate("el=>[annH(optR('2GT6',el[0]),'5b'),annH(optR('2GT6',el[0]),'5a')]",el)==[7,9])
    ok("2 leçons sous son niveau", p.evaluate("""n=>{const a=sousNiv('2GT6',n),N=R.length;['2030-01-01','2030-01-08'].forEach(d=>[1,2].forEach(i=>R.push({id:d+i,ts:d+' 10:0'+i,cl:'2GT6',el:n,vo:13,c:'Rose',d:'4',h:9})));const b=sousNiv('2GT6',n);R.length=N;return !a&&b}""",el[0]))
    p.evaluate("()=>EPSTESC.go('eval')"); p.wait_for_timeout(700)
    if SH: p.screenshot(path=SH+"/eval.png")
    p.locator(".epst-tb [data-more]").first.click(); p.wait_for_timeout(300); p.get_by_text("Voies proposées").first.click(); p.wait_for_timeout(500); v=p.evaluate("document.querySelector('#m').innerText")
    ok("voies proposées par élève", "Corde 5" in v and "1 élève à faire grimper" in v, v[:300]); p.locator(".vpb").first.click()
    if SH: p.screenshot(path=SH+"/vp.png")
    p.get_by_text("Par équipe").click(); ok("voies proposées par équipe", "meilleur niveau 5a" in p.evaluate("document.querySelector('#m').innerText.toLowerCase()")); p.evaluate("()=>{S.t='ctl';render()}")
    p.evaluate("()=>{S.cvw='c';render()}"); ok("vue Cartes", p.evaluate("document.querySelector('#m').innerText.includes('Optimale travail')"))
    p.evaluate("()=>{S.t='set';S.le=clone(CF.lec[0]);render()}"); p.locator("text=Coupé pour cette leçon").click(); ok("conseil coupé dans la leçon", p.evaluate("S.le.noc")==1)
    for nm,W_,H_ in(("pay",1280,800),("por",800,1280),("tel",390,800)):
        q,el=page(0,W_,H_); q.evaluate("()=>{S.T=false;S.t='home';document.querySelectorAll('.epsg').forEach(x=>x.remove());render()}"); q.wait_for_timeout(500)
        ok(nm+" : tuile", q.evaluate("[...document.querySelectorAll('.tile')].some(x=>x.innerText.includes('Ma carte de grimpeur'))"))
        ok(nm+" : pas de débordement des tuiles", q.evaluate("[...document.querySelectorAll('.tiles.stu .tile')].every(x=>x.scrollWidth<=x.clientWidth+30&&x.getBoundingClientRect().right<=innerWidth+1)"))
        if SH: q.screenshot(path=f"{SH}/home_{nm}.png")
        q.evaluate("()=>[...document.querySelectorAll('.tile')].find(x=>x.innerText.includes('Ma carte')).click()"); q.evaluate("n=>[...document.querySelectorAll('.names.big .chip')].find(x=>x.dataset.n==n).click()",el[0]); q.wait_for_timeout(300)
        t=q.evaluate("document.querySelector('#m').innerText"); ok(nm+" : carte", "Optimale pour travailler" in t and "5a : 2 voies sur 5" in t, t[:300])
        ok(nm+" : carte dans la largeur", q.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
        if SH: q.screenshot(path=f"{SH}/carte_{nm}.png")
    def g(n,vo,c,d,h,a=0): return q.evaluate("""([n,vo,c,d,h,a])=>{const id='z'+Math.random();R.push({id,lid:'L1',ts:today()+' 11:30',cl:'2GT6',el:n,vo,c,d,h,a,asr:'',cas:'',obs:''});F.eleve=n;F.last=id;S.t='gr';F.step=6;render();const t=document.querySelector('.optm')?.innerText||'';return t}""",[n,vo,c,d,h,a])
    t=g(el[0],13,'Rose','4',9); ok("voie trop facile : conseil et objectifs","déjà un Top en 5a" in t and "Pousser sur les jambes" in t,t)
    q.locator(".optm button").first.click(); ok("objectif gardé", q.evaluate("R.find(x=>x.id==F.last).no")=="Pousser sur les jambes")
    if SH: q.set_viewport_size({"width":1280,"height":800}); q.screenshot(path=SH+"/msg.png")
    t=g(el[0],10,'Bleu','5a',9); ok("même difficulté : tour du mur","Top en 5a" in t and "3 voies sur 5" in t and "5b" in t,t)
    t=g(el[0],1,'Jaune','5b',8); ok("presque au Top","tu y es presque" in t,t)
    t=g(el[2],7,'Bleu','5c',2); ok("trop difficile","Essaie d'abord le 5a" in t,t)
    t=g(el[1],5,'Jaune','5a',9,1); ok("assis : pas un Top","sans t'asseoir" in t,t)
    q.evaluate("()=>{CF.lec[0].noc=1}"); ok("coupé par la leçon", g(el[0],13,'Rose','4',9)=="")
    q.evaluate("()=>{CF.lec[0].noc=0;R.length=0}"); ok("première grimpe sans erreur","Top en 4" in g(el[0],13,'Rose','4',9))
    q.evaluate("()=>{F.step=4;F.vo=13;F.c='Rose';F.d='4';render()}"); ok("rien pendant la saisie", q.evaluate("!document.querySelector('.optm')"))
    b.close()
finally: srv.terminate()
print("\n".join(("OK  " if c else "ÉCHEC ")+n+("" if c else "  → "+str(d)[:400]) for n,c,d in R)); print("erreurs:",E or "aucune"); sys.exit(0 if all(x[1] for x in R) and not E else 1)
