# Import de liste depuis ⚙ Réglages (13/12/2026, remarque de l'enseignant : « la fenêtre se ferme après avoir renseigné la classe et des fois
# elle reste ») : un appui à côté (pour rentrer le clavier) fermait la fenêtre ; dans une appli, ouverte moins de 2,5 s après « Réglages
# communs », elle est rangée sous le bandeau et son fond ressemble à la page. Tablette simulée (Galaxy Tab S4, tactile), accueil + 4 applis.
# Usage : python3 t_import_liste.py <racine du dépôt>
import asyncio,sys,subprocess,time,os,tempfile
from playwright.async_api import async_playwright
import pret  # ⚡ attentes après ouverture raccourcies (pret.py)
ROOT=sys.argv[1]
CSV=os.path.join(tempfile.mkdtemp(),"liste.csv"); open(CSV,"w",encoding="utf-8").write("Nom;Prénom\nDUPONT;Alice\nMARTIN;Bruno\nDURAND;Chloé\nLEROY;David\nMOREAU;Emma\n")
srv=subprocess.Popen([sys.executable,"-I","-m","http.server","8845","--bind","127.0.0.1","--directory",ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
B="http://localhost:8845/eps-autonomie-numerique/"
OV="()=>{const e=document.getElementById('epsi');return e?('OUVERTE '+(e.closest('.epsd-ov').classList.contains('epst-dock')?'(rangée)':'(fenêtre)')):'FERMÉE'}"
KO=[]
def ok(c,m): print(("OK  " if c else "KO  ")+m,flush=True); c or KO.append(m)
async def run(pw, app, delai):
    b=await pw.chromium.launch(args=["--no-sandbox"]); dev=pw.devices["Galaxy Tab S4"]
    ctx=await b.new_context(**dev, service_workers="block")
    await ctx.add_init_script("try{localStorage.setItem('eps.teach.until',String(Date.now()+12*3600e3));localStorage.setItem('relais-vitesse-code-v1',JSON.stringify(0));}catch(e){}")
    p=await ctx.new_page(); errs=[]; p.on("pageerror",lambda x:errs.append(str(x)[:200]))
    await p.goto(B+app); await p.wait_for_timeout(6000)
    async def ouvrir():
        # 13/12/2026 : Réglages restructurés (menu à gauche) : ⚙ Réglages → 👥 Classes → 📥 Importer une liste
        if app:
            await p.evaluate("()=>{const b=document.querySelector('.epst-nav button[data-t=\"reg\"]'); if(b) b.click()}"); await p.wait_for_timeout(1200)
            await p.locator(".epsr [data-rs='cls']").tap()
        else: await p.evaluate("EPSR.open('cls')")
        await p.wait_for_timeout(delai); await p.locator("#er-imp").tap(); await p.wait_for_timeout(600)
        await p.set_input_files("#epsi-f",CSV); await p.wait_for_timeout(3000)
    nom=(app or "accueil")+" %d ms"%delai; vp=p.viewport_size
    await ouvrir()
    await p.locator("#epsi-c").tap(); await p.keyboard.press("Control+A"); await p.keyboard.type("2GT5",delay=40)
    st=await p.evaluate(OV)
    await p.touchscreen.tap(vp["width"]//2, vp["height"]-60); await p.wait_for_timeout(600)
    ok(await p.evaluate(OV)!="FERMÉE", "%s : %s, appui à côté pour rentrer le clavier → reste ouverte"%(nom,st))
    await p.touchscreen.tap(vp["width"]//2, vp["height"]-60); await p.wait_for_timeout(600)
    ok(await p.evaluate(OV)!="FERMÉE", "%s : second appui à côté → reste ouverte"%nom)
    await p.locator("#epsi [data-t]").first.tap(); await p.wait_for_timeout(300)
    ok(await p.evaluate("()=>document.getElementById('epsi-c').value")=="2GT5", "%s : nom de classe gardé après un choix d'activité"%nom)
    await p.locator("#epsi-go").tap(); await p.wait_for_timeout(2500)
    t=await p.evaluate("()=>{const e=document.getElementById('epsi');return e?e.textContent:''}")
    ok("2GT5" in t and "Terminé" in t, "%s : import fait, écran de résultat"%nom)
    bt=p.locator("#epsi [data-x]").filter(has_text="Terminé")
    ok(await bt.is_visible(), "%s : bouton « ✓ Terminé » visible"%nom)
    await bt.tap(); await p.wait_for_timeout(1500); ok(await p.evaluate(OV)=="FERMÉE", "%s : « ✓ Terminé » ferme"%nom)
    ok("2GT5" in await p.evaluate("()=>(document.getElementById('er-cls')||{}).innerText||''"), "%s : retour aux Réglages, rubrique Classes à jour (2GT5)"%nom)
    ok(await p.evaluate("()=>{try{const v=JSON.parse(localStorage.getItem('eps.lists.v1')||'{}');return Object.values(v.items||{}).some(o=>o&&!o.del&&o.nom==='2GT5')}catch(e){return false}}"), "%s : classe 2GT5 dans les listes communes"%nom)
    # Annuler à l'étape 2
    await ouvrir(); await p.locator("#epsi [data-x]").filter(has_text="Annuler").tap(); await p.wait_for_timeout(400)
    ok(await p.evaluate(OV)=="FERMÉE", "%s : « Annuler » de l'étape 2 ferme"%nom)
    if not app:
        # fenêtre sans saisie, non rangée : un appui à côté ferme toujours
        await p.evaluate("EPSD.trash.open()"); await p.wait_for_timeout(500)
        await p.touchscreen.tap(8, vp["height"]-8); await p.wait_for_timeout(400)
        ok(await p.evaluate("()=>!document.querySelector('.epsd-ov')"), "accueil : petite fenêtre sans saisie (corbeille) : appui à côté ferme toujours")
        # glisser depuis l'intérieur jusqu'au fond (ordinateur) : ne ferme pas
        await p.evaluate("EPSD.trash.open()"); await p.wait_for_timeout(600)
        bx=await p.locator(".epsd-ov .epsd-box").bounding_box()
        await p.mouse.move(bx["x"]+40,bx["y"]+60); await p.mouse.down(); await p.mouse.move(5,5,steps=5); await p.mouse.up(); await p.wait_for_timeout(400)
        ok(await p.evaluate("()=>!!document.querySelector('.epsd-ov')"), "accueil : glisser de la fenêtre jusqu'au fond ne ferme pas")
    ok(not errs, "%s : aucune erreur (%s)"%(nom, errs[:2]))
    await b.close()
async def main():
    async with async_playwright() as pw:
        for app,d in [("volley/",800),("",800),("basket/",800),("escalade/",800)]: await run(pw,app,d)
asyncio.run(main()); srv.terminate()
print("\n%d échec(s)"%len(KO)); sys.exit(1 if KO else 0)
