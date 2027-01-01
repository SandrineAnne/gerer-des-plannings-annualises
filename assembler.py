#!/usr/bin/env python3
"""Réunit src/ en un seul fichier, sans aucune dépendance : index.html, et Planning-1607.zip pour le garder sur un ordinateur.

    python3 assembler.py               refait les deux fichiers
    python3 assembler.py --verifier    dit seulement s'ils sont à jour
"""
import base64
import re
import sys
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parent
SRC = RACINE / 'src'
LISEZ_MOI = """PLANNING 1607 : gérer des plannings annualisés

1. Décompresser ce dossier (clic droit, « Extraire tout »).
2. Double-cliquer sur Planning-1607.html. Rien à installer, internet est inutile.
3. L'exemple est inventé. « Créer un planning » commence le vrai.
4. « Enregistrer » range le planning dans un fichier : c'est lui qu'il faut garder. Le navigateur, lui, ne retient rien.

Ce fichier contient des données de personnes, même avec des prénoms ou des numéros : le ranger dans un dossier réservé.

Déjà un planning d'une version plus ancienne ? L'enregistrer dans l'ancien outil, puis « Ouvrir » ce fichier dans celui-ci.
Rien n'est perdu, et l'outil dit ce qui change dans les calculs. Ensuite, ne plus se servir de l'ancien.

Les règles, leurs textes et les limites : https://github.com/SandrineAnne/gerer-des-plannings-annualises
"""


def lire(chemin):
    return (SRC / chemin).read_text(encoding='utf-8')


def assembler():
    page = lire('index.html'); version = (RACINE / 'VERSION').read_text(encoding='utf-8').strip()
    page = re.sub(r"var APP_VERSION = '[\d.]+'", f"var APP_VERSION = '{version}'", page)
    page = page.replace('{{VERSION}}', version)   # le lien « Vérifier si cette version est à jour »
    page = re.sub(r'<span id="version">[\d.]+</span>', f'<span id="version">{version}</span>', page)
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: f'<style>\n{lire(m[1])}</style>', page)
    page = re.sub(r'url\(\.\./polices/([\w.-]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((SRC / 'polices' / m[1]).read_bytes()).decode() + ')', page)
    page = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + lire(m[1]).replace('</script', '<\\/script') + '</script>', page)
    if re.search(r'(src|href)="(?!data:|https://)[^"#]+\.(js|css)"', page):
        raise SystemExit('Une ressource est restée à l’extérieur du fichier.')
    return page


def contenu(page):
    return {'Planning-1607.html': page, 'LISEZ-MOI.txt': LISEZ_MOI.replace('\n', '\r\n')}


def zip_a_jour(f, page):
    if not f.exists():
        return False
    with zipfile.ZipFile(f) as z:
        return {n.split('/')[-1]: z.read(n).decode('utf-8') for n in z.namelist()} == contenu(page)


if __name__ == '__main__':
    page, sortie, archive = assembler(), RACINE / 'index.html', RACINE / 'Planning-1607.zip'
    if '--verifier' in sys.argv:
        retard = [f.name for f, bon in ((sortie, sortie.exists() and sortie.read_text(encoding='utf-8') == page), (archive, zip_a_jour(archive, page))) if not bon]
        print('À refaire avec « python3 assembler.py » : ' + ', '.join(retard) if retard else 'index.html et Planning-1607.zip sont à jour'); sys.exit(bool(retard))
    sortie.write_text(page, encoding='utf-8')
    if not zip_a_jour(archive, page):
        with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
            for nom, t in contenu(page).items():
                z.writestr('Planning-1607/' + nom, t)
    print('index.html', round(sortie.stat().st_size / 1024), 'Ko ; Planning-1607.zip', round(archive.stat().st_size / 1024), 'Ko')
