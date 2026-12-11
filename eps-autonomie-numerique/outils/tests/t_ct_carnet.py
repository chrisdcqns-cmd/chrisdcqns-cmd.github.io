# Cross-training (11/12/2026) : carnet d'entraînement de l'élève en quatre onglets (Leçons, Niveaux, Repères, Bilan), récapitulatif de la leçon
# précédente, retour et projection, fenêtres des mobiles / PASER / méthodes, confirmation de « Ce n'est pas moi ».
# python3 t_ct_carnet.py <racine du dépôt>
import asyncio, sys, subprocess, time, os
from playwright.async_api import async_playwright
ROOT = sys.argv[1]; SH = os.environ.get("SHOTS", "")
srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", "8871", "--bind", "127.0.0.1", "--directory", ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
B = "http://localhost:8871/eps-autonomie-numerique/crosstraining/"
LST = "if(!localStorage.getItem('eps.lists.v1'))localStorage.setItem('eps.lists.v1',JSON.stringify({items:{c1:{id:'c1',nom:'TGT',el:['MARTIN Léa','DURAND Hugo'],u:1}},pend:{},since:0}));"
res = []; errs = []
def ok(t, c, x=""): res.append(bool(c)); print("✅" if c else "❌", t, "" if c else x, flush=True)
async def shot(p, n):
    if SH: await p.screenshot(path=SH + n + ".png", full_page=True)
PASSE = """(()=>{ const E=S.fiches.exercices, sq=E.find(e=>e.id==='squat')||E[0], pu=E.find(e=>e.id==='pompe')||E[1], j=n=>{ const d=new Date(Date.now()-n*864e5); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
  const w=(d,niv,fmt,th)=>({c:'TGT',date:d,noms:['MARTIN Léa'],wod:{titre:'WOD '+fmt,theme:th,format:fmt,params:{},items:[{exId:sq.id,niv:niv,qte:10},{exId:pu.id,niv:1,qte:8}]},texte:{tete:fmt,lignes:[]},res:{score:'3 tours',duree:300,rpe:13,ech:'borg',fc:150,cpt:[{ex:sq.en,rep:28,no:2}]}});
  stPut('w|a1',w(j(14),1,'circuit','R')); stPut('w|a2',w(j(7),2,'emom','R'));
  stPut('cr|TGT|'+j(7)+'|x',{c:'TGT',date:j(7),noms:['MARTIN Léa'],ret:['Zone atteinte'],reg:'Récupération',sens:'Moins',pq:"J'étais sous ma zone"}); return [sq.en, j(7)]; })()"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--no-sandbox"])
        for nom, vp in (("tablette", {"width": 800, "height": 1000}), ("téléphone", {"width": 390, "height": 844})):
            ce = await b.new_context(service_workers="block", viewport=vp); await ce.add_init_script("try{" + LST + "}catch(e){}"); e = await ce.new_page(); e.on("pageerror", lambda x: "Wake Lock" in str(x) or errs.append(nom + " " + str(x)[:300]))
            await e.goto(B); await e.wait_for_timeout(2500); await e.get_by_text("TGT", exact=True).first.click(); await e.wait_for_timeout(1200); await e.locator("#vue button", has_text="Léa").first.click(); await e.wait_for_timeout(300); await e.locator("#vue button", has_text="Seul").first.click(); await e.wait_for_timeout(600)
            sq, hier = await e.evaluate(PASSE)
            large = lambda: e.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            await e.evaluate("aller('carnet')"); await e.wait_for_timeout(400); t = await e.inner_text("#vue"); await shot(e, "lecons-" + nom)
            ok(nom + " : quatre onglets, prénom, « Ce n'est pas moi »", await e.locator(".cn-tabs button").count() == 4 and "MARTIN Léa" in t and await e.locator("[data-cn=pasmoi]").count() == 1, t[:200])
            ok(nom + " : rappel de la projection de la leçon précédente", "Ma projection de la leçon 2" in t and "moins de récupération" in t, t[:400])
            ok(nom + " : récapitulatif (mobile, méthode, exercices) de la dernière leçon", "La dernière fois" in t and "Mobile : Renforcement" in t and "Méthode : EMOM" in t and sq in t, t[:500])
            ok(nom + " : leçons passées listées, pas de débordement", "Leçon 1" in t and "Leçon 2" in t and await large())
            await e.locator("[data-cn^='recx:']").click(); await e.wait_for_timeout(200); t = await e.inner_text("#vue"); ok(nom + " : récapitulatif fermé, il ne revient pas", "La dernière fois" not in t and await e.evaluate("(aller('carnet'),document.querySelector('#vue').innerText.indexOf('La dernière fois'))") == -1)
            await e.locator("[data-cn='jour:" + hier + "']").click(); await e.wait_for_timeout(300); t = await e.inner_text("#calque")
            ok(nom + " : un appui sur une leçon passée rouvre le récapitulatif et toute la leçon", "Méthode : EMOM" in t and "Temps de travail" in t and "Pour la fois suivante" in t, t[:400]); await e.locator("#calque [data-act=fermer]").click()
            # un WOD aujourd'hui, puis retour et projection
            await e.evaluate("(()=>{ const E=S.fiches.exercices, sq=E.find(x=>x.id==='squat')||E[0]; S.lecon=Object.assign(nouvelleLecon(),{titre:'Test',theme:'M',format:'amrap',params:{minutes:1,cible:2},items:[{exId:sq.id,niv:3,qte:5}]}); sauver(); aller('lecon'); lancerTimer(); finTimer(); sauverResultat(); aller('carnet'); })()"); await e.wait_for_timeout(500)
            t = await e.inner_text("#vue"); ok(nom + " : le WOD du jour apparaît avec le retour à donner", "Ce que j'ai fait aujourd'hui" in t and "Mon retour" in t and "La prochaine fois, je change un seul réglage" in t, t[:500])
            await e.locator("[data-cn='ret:0']").click(); await e.locator("[data-cn='reg:1']").click(); await e.locator("[data-cn='sens:1']").click(); await e.locator("[data-cn='pq:3']").click(); await e.wait_for_timeout(200)
            r = await e.evaluate("(()=>{ const o=stItems('cr|TGT|'+auj()+'|').map(x=>x[1])[0]; return o&&[o.ret,o.reg,o.sens,o.pq,o.noms]; })()"); await shot(e, "retour-" + nom)
            ok(nom + " : retour et projection enregistrés (un seul réglage)", r == [["Zone atteinte"], "Niveau", "Plus", "Pour progresser", ["MARTIN Léa"]], r)
            ok(nom + " : pas de débordement après le WOD", await large())
            # Niveaux
            await e.locator("[data-cn='tab:niveaux']").click(); await e.wait_for_timeout(200); t = await e.inner_text("#vue"); await shot(e, "niveaux-" + nom)
            c = await e.evaluate("[...document.querySelectorAll('.cn-t tbody tr')].find(tr=>tr.innerText.indexOf(" + repr(sq) + ")===0)?.innerText.replace(/\\s+/g,' ')")
            ok(nom + " : niveaux par exercice, leçon par leçon (N1, N2, N3)", c and "N1 N2 N3" in c and await e.locator(".cn-t td.up").count() >= 2 and "Niveau 2 → niveau 3" in t, c)
            # Repères : une fenêtre par mobile, lettre de PASER, méthode
            await e.locator("[data-cn='tab:reperes']").click(); await e.wait_for_timeout(200); await shot(e, "reperes-" + nom); ok(nom + " : Repères sans débordement", await large())
            await e.locator("[data-cn='mob:R']").click(); t = await e.inner_text("#calque"); ok(nom + " : fenêtre du mobile", "Renforcement" in t and "Mon repère" in t and "60-70" in t, t[:200]); await e.locator("#calque [data-act=fermer]").click()
            await e.locator("[data-cn='pas:2']").click(); t = await e.inner_text("#calque"); ok(nom + " : fenêtre d'une lettre de PASER", "Sécurité" in t and "Ce que je regarde" in t, t[:200]); await e.locator("#calque [data-act=fermer]").click()
            await e.locator("[data-cn='fmt:emom']").click(); t = await e.inner_text("#calque"); ok(nom + " : fenêtre d'une méthode", "Every Minute On the Minute" in t, t[:200])
            z = await e.evaluate("(()=>{ const v=getComputedStyle(document.querySelector('#calque .voile')); return +v.zIndex; })()"); ok(nom + " : fenêtre au-dessus de tout", z >= 1000, z); await e.locator("#calque [data-act=fermer]").click()
            await e.locator("[data-cn='go:biblio']").click(); await e.wait_for_timeout(300); ok(nom + " : la bibliothèque s'ouvre depuis le carnet", await e.evaluate("S.onglet") == "biblio")
            # Bilan
            await e.evaluate("S.cn='bilan';aller('carnet')"); await e.wait_for_timeout(200); await e.locator("[data-cn='q:0']").click(); await e.fill("#cnQ", "AMRAP, je gère mon allure"); await e.locator("[data-cn='qok:0']").click(); await e.wait_for_timeout(200); t = await e.inner_text("#vue"); await shot(e, "bilan-" + nom)
            ok(nom + " : bilan de séquence, réponse gardée", "AMRAP, je gère mon allure" in t and "WOD terminés" in t and await large(), t[:300])
            # « Ce n'est pas moi » : confirmation
            await e.locator("[data-cn=pasmoi]").click(); await e.wait_for_timeout(200); ok(nom + " : « Ce n'est pas moi » demande une confirmation", await e.locator("#eps-conf").count() == 1)
            await e.locator("#eps-conf [data-n]").click(); await e.wait_for_timeout(200); ok(nom + " : « Non, je reste » : rien ne change", await e.evaluate("!!S.groupe && S.onglet") == "carnet")
            await e.locator("[data-cn=pasmoi]").click(); await e.locator("#eps-conf [data-y]").click(); await e.wait_for_timeout(400); t = await e.inner_text("#vue"); ok(nom + " : confirmé : retour à « Qui es-tu ? »", "Qui es-tu" in t and await e.evaluate("S.groupe") is None, t[:120])
            await ce.close()
        await b.close()
    ok("aucune erreur de page", not errs, errs)
try: asyncio.run(main())
finally: srv.terminate()
print(f"{sum(res)}/{len(res)} contrôles OK"); sys.exit(0 if all(res) else 1)
