import sys,subprocess,time,json
from playwright.sync_api import sync_playwright
import pret, json
N=["Lina MARTIN","Noah PETIT","Emma DURAND","Hugo LEROY"]
SEED="try{if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'2GT1',el:%s,u:1},c2:{id:'c2',nom:'TGT',el:%s,u:1}},pend:{},since:0}));localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));}catch(e){}"%(json.dumps(N),json.dumps(N))
# ↔ Une seule colonne (07/12/2026, remarque de l'enseignant : « rien n'est centré » sur ordinateur et téléphone) : dans l'espace enseignant,
# les sous-onglets et le contenu de chaque onglet ont les mêmes bords gauche et droit (18 px, 10 px sur téléphone), à 2 px près.
# python3 t_alignement.py <racine du dépôt> [largeur] [hauteur] [applis séparées par des virgules]
ROOT=sys.argv[1]
W=int(sys.argv[2]) if len(sys.argv)>2 else 1920; H=int(sys.argv[3]) if len(sys.argv)>3 else 907
APPS=sys.argv[4].split(",") if len(sys.argv)>4 else ["crosstraining","volley","badminton","basket","handball","ultimate","biathlon","natation","tennistable","danse","escalade","relais","step","acrosport","ccf"]
KO=[]
PORT=8872
G=18 if W>=700 else 10
srv=subprocess.Popen([sys.executable,"-I","-m","http.server",str(PORT),"--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
JS="""()=>{
 const vw=innerWidth, out=[];
 const tb=document.querySelector('.epst-tb'), bar=document.querySelector('.eps-1b');
 const rr=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(vw-b.right)]};
 const top0=Math.max(tb?tb.getBoundingClientRect().bottom:0, bar?bar.getBoundingClientRect().bottom:0);
 const seen=new Set();
 function name(e){return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className=='string'?'.'+e.className.trim().split(/\\s+/).slice(0,3).join('.'):'')}
 function walk(e,d){ if(d>9) return; for(const c of e.children){ const cs=getComputedStyle(c); if(cs.display=='none'||cs.visibility=='hidden'||cs.position=='fixed') continue;
   const b=c.getBoundingClientRect(); if(b.width<300||b.height<30||b.bottom<=top0+2) { continue; }
   const l=Math.round(b.left), r=Math.round(vw-b.right);
   if(c.closest('.eps-1b,.epst-tb')) continue;
   const pb=e.getBoundingClientRect(); const dl=Math.round(b.left-pb.left), dr=Math.round(pb.right-b.right);
   if((dl>30||dr>30) && cs.display!='inline' && cs.float=='none' && !['TD','TH','TR','TABLE','TBODY','BUTTON','SVG','LABEL','SPAN','A','INPUT','TEXTAREA','SELECT','IMG','CANVAS','VIDEO'].includes(c.tagName.toUpperCase()) ){
      const pcs=getComputedStyle(e); if(!/flex|grid/.test(pcs.display)){ const k=name(c)+' in '+name(e); if(!seen.has(k)){seen.add(k); out.push(k+' ['+l+','+r+'] mw='+cs.maxWidth);} }
   }
   walk(c,d+1);} }
 walk(document.body,0);
 // étendue réelle de ce qui est peint (bordure, fond, texte)
 let L=1e9,R=1e9,who=['','']; const bodyBg=getComputedStyle(document.body).backgroundColor;
 const vis=(c)=>{let p=c;while(p&&p!==document.documentElement){const s=getComputedStyle(p);if(s.display=='none'||s.visibility=='hidden'||+s.opacity===0)return false;if(s.position=='fixed'&&!p.classList.contains('epst-dock'))return false;p=p.parentElement}return true};
 document.querySelectorAll('body *').forEach(c=>{ if(c.closest('.eps-1b,.epst-tb,[data-eps-1hid],script,style')) return; const b=c.getBoundingClientRect(); if(b.width<40||b.height<16||b.bottom<top0+4||b.top>innerHeight) return;
   const cs=getComputedStyle(c); const bw=parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth)+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth);
   const bg=cs.backgroundColor, painted=(bw>0&&!/rgba\(0, 0, 0, 0\)/.test(cs.borderTopColor+cs.borderLeftColor))||(bg!=='rgba(0, 0, 0, 0)'&&bg!==bodyBg)||[...c.childNodes].some(n=>n.nodeType==3&&n.textContent.trim().length>1);
   if(!painted||!vis(c)) return; const l=Math.round(b.left), r=Math.round(vw-b.right); if(l<=0&&r<=0) return; if(l<L){L=l;who[0]=name(c)} if(r<R){R=r;who[1]=name(c)} });
 if(L===1e9){L=-1;R=-1}
 return {bar:rr(bar),tb:rr(tb),ext:[L,R],off:out.slice(0,8),who:who, sw:document.documentElement.scrollWidth-vw};
}"""
res={}
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--no-sandbox"])
    for app in APPS:
      c=b.new_context(service_workers="block",viewport={"width":W,"height":H}); c.add_init_script(SEED)
      p=c.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:120]))
      p.goto("http://localhost:%d/eps-autonomie-numerique/%s/"%(PORT,app)); p.wait_for_timeout(4500)
      tabs=p.evaluate("[...document.querySelectorAll('.epst-nav button[data-t]')].filter(b=>b.offsetParent).map(b=>b.dataset.t)")
      print("==",app,W,tabs, "ERR" if errs else "")
      for t in tabs or [None]:
        if t:
          try: p.click(".epst-nav button[data-t='%s']"%t,timeout=3000)
          except Exception as e: print("  clic",t,"impossible"); continue
          p.wait_for_timeout(700)
        nseg=p.evaluate("document.querySelectorAll('.epst-tb>button.seg').length")
        for i in range(max(1,nseg)):
          lab=""
          if nseg:
            try:
              lab=p.evaluate("(i)=>{const b=document.querySelectorAll('.epst-tb>button.seg')[i];if(!b||!b.offsetParent)return null;b.click();return b.textContent.trim()}",i)
            except Exception: lab=None
            if lab is None: continue
            p.wait_for_timeout(600)
          m=p.evaluate(JS)
          print("  %-5s %-22s bar=%s tb=%s ext=%s%s %s"%(t,lab[:22],m["bar"],m["tb"],m["ext"]," DEBORDE %d"%m["sw"] if m["sw"]>2 else "", "" if m["ext"] in ([G,G],[-1,-1]) else m["who"]))
          e=m["ext"]; tb=m["tb"]
          if W>=700 and e!=[-1,-1] and (abs(e[0]-G)>2 or abs(e[1]-G)>2) and not (app=="crosstraining" and t=="suivi"): KO.append("%s %s %s %s"%(app,t,lab,e))  # téléphone : tableaux à faire défiler, seul le bord gauche compte
          if W<700 and e!=[-1,-1] and abs(e[0]-G)>2 and not (app=="crosstraining" and t=="suivi"): KO.append("%s %s %s %s"%(app,t,lab,e))
          if tb and tb[1]<W and (abs(tb[0]-G)>2 or abs(tb[1]-G)>2): KO.append("%s %s sous-onglets %s"%(app,t,tb))
      c.close()
    b.close()
finally: srv.terminate()
print("KO :", KO or "aucun"); sys.exit(1 if KO else 0)
