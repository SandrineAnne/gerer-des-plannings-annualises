'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const C = require('../src/coeur/regles.js'), F = require('../src/coeur/fichier.js'), D = require('../src/coeur/demo.js');
const copie = x => JSON.parse(JSON.stringify(x)), AUJ = C.jourDe('2027-06-14');
test('RG-15 : une sauvegarde relue redonne les mêmes compteurs', () => {
  const r = F.relire(JSON.stringify(D)); assert.ok(r.etat);
  D.services.forEach((s, i) => s.agents.forEach((a, k) => assert.deepEqual(C.compteur(r.etat.services[i], 2027, r.etat.services[i].agents[k], s.seuils, AUJ), C.compteur(s, 2027, a, s.seuils, AUJ))));
});
test('RG-15 : un fichier étranger, abîmé ou piégé est refusé ou nettoyé', () => {
  assert.equal(F.relire('').code, 'E-FICHIER-01');
  assert.equal(F.relire('{"outil":"autre"}').code, 'E-FICHIER-02');
  assert.equal(F.relire('{"outil":"planning-1607","annee":2027,"services":[]}').code, 'E-FICHIER-03');
  const d = copie(D); d.services[0].agents[0].quotite = 'x'; d.services[0].creneaux[0].plages = [[9, 5], 'a']; d.services[0].fermes = ['2027-02-31', 4]; d.services[0].inconnu = 1; d.services[0].absences.push({ agent: 'zz' }, null);
  const s = F.relire(JSON.stringify(d)).etat.services[0];
  assert.equal(s.agents[0].quotite, 100); assert.ok(!C.parId(s.creneaux, 'ouv')); assert.deepEqual(s.fermes, []); assert.equal(s.inconnu, undefined); assert.equal(s.absences.length, D.services[0].absences.length);
});
test('RG-16 : les tables de l’export retombent sur les compteurs, une saisie ne devient jamais une formule', () => {
  const d = copie(D); d.services[0].agents[0].nom = '=1+1<b>&';
  const t = F.tables(d, AUJ), par = {};
  t.Planning.slice(1).forEach(l => { const k = l[0] + '|' + l[1]; par[k] = (par[k] || 0) + l[7]; });
  t.Compteurs.slice(1).forEach(l => assert.ok(Math.abs(par[l[0] + '|' + l[1]] - l[3]) < 1e-6, l[1]));
  const z = Buffer.from(F.classeur(t)); assert.equal(z.readUInt32LE(0), 0x04034b50);
  assert.ok(z.toString('utf8').includes('> =1+1&lt;b&gt;&amp;<'));
  fs.writeFileSync(path.join(os.tmpdir(), 'essai-1607.xlsx'), z);
});
test('Démonstration : personnes et contrats inventés, seuls les écarts voulus', () => {
  const s = D.services[0];
  assert.deepEqual(s.agents.flatMap(a => C.alertesAgent(s, 2027, a, AUJ, s.seuils).map(x => x.regle)), ['RG-09']);
  assert.ok(C.trousSemaine(s, 2027, AUJ).length > 0);
});
