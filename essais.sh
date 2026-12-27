#!/bin/sh
# Tout essayer d'une commande : les calculs, le fichier unique, puis le parcours complet dans un vrai navigateur.
# Il faut Node et Python ; pour le parcours : pip install playwright && playwright install chromium
set -e
cd "$(dirname "$0")"
node --test tests/*.test.js
python3 assembler.py --verifier
python3 tests/parcours.py "${1:-chromium}"
