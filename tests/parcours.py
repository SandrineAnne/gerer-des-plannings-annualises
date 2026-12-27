"""Parcours complet dans un vrai navigateur. Usage : python3 tests/parcours.py chromium"""
import re, sys, tempfile, time, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

RACINE = Path(__file__).resolve().parents[1]
URL = (RACINE / 'index.html').as_uri()
SORTIE = Path(tempfile.mkdtemp(prefix='planning-1607-'))
ECRANS = ['semaine', 'annee', 'personne', 'types', 'reglages']

CONTRASTE = """() => { const lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const rgba=s=>{const m=s.match(/[\\d.]+/g).map(Number);return m.length<4?[...m,1]:m}; const out=new Set();
 document.querySelectorAll('body *').forEach(e=>{ if(!e.offsetParent||e.closest('.sr,[hidden],[aria-hidden=true],:disabled,.pale,.hors'))return; const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!t)return; const st=getComputedStyle(e); if(st.visibility==='hidden')return;
  let f=[255,255,255],x=e,pile=[]; while(x){const s=getComputedStyle(x); const b=rgba(s.backgroundColor); if(s.backgroundImage!=='none'&&b[3]===0){pile=null;break} if(b[3]>0){pile.push(b); if(b[3]===1)break} x=x.parentElement} if(!pile)return;
  pile.reverse().forEach(b=>{f=f.map((v,i)=>v*(1-b[3])+b[i]*b[3])}); const c=rgba(st.color).slice(0,3),a=lum(c),d=lum(f),r=(Math.max(a,d)+.05)/(Math.min(a,d)+.05), gros=parseFloat(st.fontSize)>=24||(parseFloat(st.fontSize)>=18.66&&+st.fontWeight>=700); if(r<(gros?3:4.5))out.add(e.tagName+'.'+e.className+' '+r.toFixed(2)+' '+e.textContent.trim().slice(0,24)) }); return [...out].slice(0,12) }"""

def parcours(p, nom):
    nav = getattr(p, nom).launch(); cx = nav.new_context(viewport={'width': 1366, 'height': 768}, accept_downloads=True, locale='fr-FR'); pg = cx.new_page(); err = []
    pg.on('pageerror', lambda e: err.append(str(e))); pg.on('console', lambda m: err.append(m.text) if m.type == 'error' else None)
    pg.on('request', lambda r: err.append('RESEAU ' + r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) else None); pg.on('dialog', lambda d: d.accept())
    T = pg.inner_text; pg.goto(URL); pg.wait_for_timeout(500); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    # contrastes, sur chaque écran
    for e in ECRANS:
        t = time.time(); pg.click(f'[data-cle=nav{e}]'); ms = round((time.time() - t) * 1000); print(' ', e, ms, 'ms, contrastes insuffisants :', pg.evaluate(CONTRASTE))
        assert pg.evaluate('document.documentElement.scrollWidth') <= 1366, e
    pg.click('[data-cle=navsemaine]'); pg.click('[data-cle=sgjour]'); pg.click('[data-cle=j73]'); print('  jour, contrastes :', pg.evaluate(CONTRASTE)); pg.click('[data-cle=sgsemaine]')
    # régler les manques
    assert T('.regler h2').startswith('5'); n = 0
    while pg.locator('.regler button:text-is("Remplacer"), .regler button:has-text("Remplacer")').count():
        pg.locator('.regler button:has-text("Remplacer")').first.click(); pg.wait_for_timeout(60); assert 'Agent 3, absence' in T('.fen') or n
        while pg.locator('.fen .cand:not(.non) button').count(): pg.locator('.fen .cand:not(.non) button').first.click(); n += 1
        assert 'assurée' in T('.fen'); pg.click('.fen button:has-text("Terminer")')
    print('  placements', n, '|', T('.regler h2'), '|', T('#b-enregistrer'))
    j = pg.evaluate('P.etat.services[0].journal'); assert len(j) >= 5 + n, j; print('  journal', len(j), 'lignes')
    pg.click('.regler button:has-text("Corriger")'); pg.click('.fen button.opt:has(b:text-is("Repos"))'); assert T('.regler h2') != '1 point à régler'; pg.click('#b-annuler'); assert '1' in T('.regler h2')
    # un changement apparaît sur la fiche, puis disparaît si on revient en arrière le même jour
    pg.locator('tr:has(button.lien:text-is("Agent 8")) button.case').nth(1).click(); pg.fill('#f-au', '2027-06-17'); pg.click('.fen button:has-text("Poser un congé")'); assert pg.locator('tr:has(button.lien:text-is("Agent 8")) .conge').count() == 3
    pg.click('tr button.lien:text-is("Agent 8")'); assert 'devient Congé' in T('.changements').replace('\n', ' '), T('.changements'); print('  fiche Agent 8 :', T('.changements ul').replace('\n', ' | '))
    pg.click('#b-annuler'); assert 'devient Congé' not in T('.changements').replace('\n', ' ')
    # clavier
    pg.click('[data-cle=navsemaine]'); pg.locator('button.case').first.focus(); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); assert pg.locator('.fen').count() == 1; pg.keyboard.press('Escape'); assert 'case' in pg.evaluate('document.activeElement.className')
    pg.focus('.fl.actif'); pg.keyboard.press('ArrowRight'); assert '21 au 27' in T('h1'); pg.keyboard.press('ArrowLeft'); assert '14 au 20' in T('h1')
    # peindre trois semaines d'un geste
    pg.click('[data-cle=navtypes]'); pg.click('[data-cle=tysa]'); a, b = pg.locator('[data-cle=w20]').bounding_box(), pg.locator('[data-cle=w24]').bounding_box(); pg.mouse.move(a['x'] + 6, a['y'] + 8); pg.mouse.down(); pg.mouse.move(b['x'] + 6, b['y'] + 8, steps=8); pg.mouse.up(); pg.wait_for_timeout(100)
    assert set(pg.evaluate('P.etat.services[0].semaines.slice(20,25)')) == {'sa'}, pg.evaluate('P.etat.services[0].semaines.slice(20,25)'); print('  peinture :', T('.messages')); pg.click('#b-annuler')
    # fiches remises
    pg.click('[data-cle=navpersonne]'); pg.click('[data-cle=remettre]')
    with pg.expect_download() as d: pg.click('[data-cle=r-zip]')
    d.value.save_as(SORTIE / 'fiches.zip'); z = zipfile.ZipFile(SORTIE / 'fiches.zip'); noms = [x['nom'] for x in pg.evaluate('P.etat.services[0].agents')]
    for f, qui in zip(z.namelist(), noms):
        corps = z.read(f).decode(); corps = corps[corps.index('<body'):]; assert qui in corps and '<script' not in corps and set(re.findall(r'Agent \d+', corps)) == {qui.split(' (')[0]}, f
    print('  fiches', len(noms), ': aucune ne cite un collègue, aucun script'); pg.keyboard.press('Escape')
    # ajouter puis retirer un agent
    pg.click('[data-cle=navsemaine]'); pg.click('[data-cle=agent0]'); assert pg.input_value('#g-nom') == 'Agent 13'; pg.select_option('#g-comme', label='La même que Agent 1'); pg.click('.fen button:has-text("Ajouter")'); assert pg.locator('tr:has(button.lien:text-is("Agent 13")) .case.travail').count() == 5, pg.locator('tr:has(button.lien:text-is("Agent 13")) .case.travail').count()
    pg.click('[data-cle="agent-"]'); pg.click('.fen button[aria-label="Retirer Agent 13"]'); assert pg.locator('button.lien:text-is("Agent 13")').count() == 0; print('  ajout et retrait :', T('.messages').replace('\n', ' '))
    # enregistrer, créer un planning, rouvrir
    with pg.expect_download() as d: pg.click('#b-enregistrer')
    sauve = SORTIE / 's.json'; d.value.save_as(sauve); avant = pg.evaluate('P.etat.services')
    pg.click('[data-cle=demarrer]'); pg.fill('#d-nom', 'Essai <b>'); pg.click('text=Continuer'); pg.click('text=Continuer'); pg.click('summary:has-text("prénoms")'); pg.fill('#d-liste', '<img/src=x/onerror=alert`1`>\t80\nDUPONT Marie\nMarie'); assert '1 ligne' in T('.avis') or 'Une ligne' in T('.avis'); pg.click('text=Continuer'); assert 'noms de famille' in T('.erreur'); pg.click('.avis button:has-text("Premier mot")'); pg.click('text=Continuer'); pg.click('button:has-text("Créer le planning")'); assert pg.evaluate('P.etat.services[0].agents.map(a=>a.nom)')[1:] == ['Marie', 'Marie 2'], pg.evaluate('P.etat.services[0].agents.map(a=>a.nom)')
    pg.locator('button.case').first.click(); pg.click('[data-cle=sgsemaine5]'); pg.click('.fen button.opt:has-text("Journée")'); assert pg.evaluate("Object.values(P.etat.services[0].types[0].grille)[0].filter(Boolean).length") == 5
    pg.locator('button.case').nth(7).click(); pg.select_option('#f-comme', index=1); assert pg.evaluate("Object.values(P.etat.services[0].types[0].grille)[1].filter(Boolean).length") == 5
    for e in ECRANS: pg.click(f'[data-cle=nav{e}]')
    pg.click('[data-cle=navsemaine]'); assert 'non contrôlé' in T('.regler h2') and pg.locator('main img').count() == 0; print('  création :', T('h1'), '|', T('.regler h2'))
    pg.set_input_files('#fichier', str(sauve)); pg.wait_for_timeout(400); N = lambda s: [dict(x, creneaux=[dict(c, pause=bool(c.get('pause'))) for c in x['creneaux']], remis=x.get('remis', ''), journal=x.get('journal', [])) for x in s]; assert N(pg.evaluate('P.etat.services')) == N(avant); assert T('#b-enregistrer') == 'Enregistrer'; print('  sauvegarde relue à l’identique')
    pg.set_input_files('#fichier', files=[{'name': 'x.json', 'mimeType': 'application/json', 'buffer': b'<b>'}]); pg.wait_for_timeout(150); assert 'E-FICHIER-01' in T('.messages')
    with pg.expect_download() as d: pg.click('#b-excel')
    d.value.save_as(SORTIE / 'e.xlsx')
    # réglages
    pg.click('[data-cle=navreglages]'); pg.click('[data-cle=sgcreneaux]'); pg.fill('[data-cle=chouv]', '8h-'); pg.keyboard.press('Tab'); assert 'non compris' in T('.messages'); pg.click('[data-cle=sgregles]'); print('  règles, contrastes :', pg.evaluate(CONTRASTE)); pg.select_option('#o-abs', 'planning'); pg.click('[data-cle=navpersonne]'); pg.select_option('#qui', 'a3'); assert 'les heures qui étaient prévues' in T('.calcul'); pg.click('#b-annuler')
    # les impressions en PDF n'existent que sous Chromium
    pg.evaluate('window.print=function(){}'); pdf = lambda e: nom == 'chromium' and pg.pdf(path=str(SORTIE / f'{e}.pdf'), prefer_css_page_size=True, print_background=True)
    for e in ['semaine', 'annee']: pg.click(f'[data-cle=nav{e}]'); pg.click('[data-cle=imp]'); pdf(e)
    pg.click('[data-cle=navsemaine]'); pg.click('[data-cle=sgjour]'); pg.click('[data-cle=imp]'); pdf('jour')
    # ni le bandeau ni un horaire ne sont coupés, du téléphone au grand écran
    pg.click('[data-cle=navsemaine]'); pg.click('[data-cle=sgsemaine]')
    for l in (390, 800, 1000, 1190, 1240, 1280, 1300, 1366, 1440, 1920):
        pg.set_viewport_size({'width': l, 'height': 800})
        assert not pg.evaluate("() => [...document.querySelectorAll('.grille button.case')].filter(e => [...e.querySelectorAll('span, s')].some(x => x.getBoundingClientRect().right > e.getBoundingClientRect().right + .5)).length"), l
        for z in ('#services', '#nav') if l > 1180 else (): assert pg.evaluate('z => { const e = document.querySelector(z); return e.scrollWidth <= e.clientWidth + 1; }', z), (l, z)
    # téléphone
    pg.set_viewport_size({'width': 390, 'height': 800})
    for i in range(3):
        pg.click(f'[data-cle=sv{i}]')
        for e in ECRANS: pg.click(f'[data-cle=nav{e}]'); assert pg.evaluate('document.documentElement.scrollWidth') <= 390, (i, e)
    pg.set_viewport_size({'width': 683, 'height': 384})  # zoom 200 % d'un écran 1366 × 768
    for e in ECRANS: pg.click(f'[data-cle=nav{e}]'); assert pg.evaluate('document.documentElement.scrollWidth') <= 683, e
    # un an après la dernière lecture des textes, l'outil le dit ; avant, il se tait
    for jour, attendu in (('2027-12-27', 0), ('2027-12-29', 1)):
        g = cx.new_page(); g.on('pageerror', lambda e: err.append(str(e))); g.clock.set_fixed_time(jour + 'T10:00:00'); g.goto(URL); g.wait_for_timeout(300); assert g.locator('.relire').count() == attendu, jour; assert '27 décembre 2026' in g.inner_text('.pied'); g.close()
    print('  erreurs', err); nav.close(); assert not err

with sync_playwright() as p:
    for n in sys.argv[1:] or ['chromium']: print(n); parcours(p, n)
