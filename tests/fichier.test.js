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
test('RG-33 : une vraie sauvegarde de la 0.3.7 se rouvre sans rien perdre, et chaque écart est dit', () => {
  const lire = f => fs.readFileSync(path.join(__dirname, 'reference', f), 'utf8'), brut = lire('sauvegarde-0.3.7.json'), avant = JSON.parse(brut), vrais = JSON.parse(lire('compteurs-0.3.7.json')), r = F.relire(brut), e = F.evolutions(r.etat, r.version);
  assert.equal(r.version, '0.3.7');
  avant.services.forEach((s, i) => { // tout ce que l'ancien fichier contenait est encore là, à l'identique
    const n = r.etat.services[i]; ['nom', 'postes', 'agents', 'types', 'semaines', 'fermes', 'absences', 'exceptions', 'remis', 'journal'].forEach(c => assert.deepEqual(n[c], s[c] === undefined ? { remis: '', journal: [] }[c] : s[c], s.nom + ', ' + c));
    assert.equal(n.options.absence, s.options.absence); Object.keys(s.seuils).forEach(c => assert.equal(n.seuils[c], s.seuils[c], c)); // un réglage n'est jamais changé en silence
  });
  r.etat.services.forEach((s, i) => s.agents.forEach((a, k) => { // l'ancien calcul refait ici donne les chiffres de la vraie 0.3.7, et la liste ne cache aucun écart
    const o = F.ancienCompteur(s, 2027, a), v = vrais[i][k], n = C.compteur(s, 2027, a, s.seuils, AUJ), dit = e.personnes.find(p => p.service === s.nom && p.nom === a.nom);
    assert.ok(Math.abs(o.cible - v.cible) < 0.01 && Math.abs(o.prevu - v.prevu) < 0.01, a.nom);
    assert.equal(!!dit, Math.abs(n.cible - v.cible) >= 0.045 || Math.abs(n.prevu - v.prevu) >= 0.045, s.nom + ', ' + a.nom); if (dit) assert.ok(dit.pourquoi.length);
  }));
  assert.ok(e.personnes.some(p => p.pourquoi.some(x => x.includes('absence')))); assert.deepEqual(e.forfait, [0, 2]);
  assert.equal(F.evolutions(r.etat, '0.4.0'), null); assert.ok(F.evolutions(r.etat, ''));
});
test('RG-33 : un fichier sans réglage d’absence garde la règle de sa version', () => {
  const d = copie(D); d.services[0].options = {}; d.version = '0.3.1'; assert.equal(F.relire(JSON.stringify(d)).etat.services[0].options.absence, 'forfait');
  d.version = '0.4.0'; assert.equal(F.relire(JSON.stringify(d)).etat.services[0].options.absence, 'planning'); assert.ok(F.compare('0.10.0', '0.4.0') > 0);
});
test('RG-15 : heures réelles, semaines vérifiées, droits et préavis sont relus, le reste est écarté', () => {
  const d = copie(D), s0 = d.services[0]; s0.reels['a1|2027-01-05'] = [[9, 5]]; s0.reels['zz|2027-01-05'] = [[8, 9]]; s0.verifiees.push('2027-06-08', 'x'); s0.agents[0].conges = 27.5; s0.agents[1].conges = -1;
  const s = F.relire(JSON.stringify(d)).etat.services[0];
  assert.deepEqual(s.reels, D.services[0].reels); assert.deepEqual(s.verifiees, D.services[0].verifiees); assert.equal(s.agents[0].conges, 27.5); assert.equal(s.agents[1].conges, undefined); assert.deepEqual(s.journal, D.services[0].journal);
});
test('RG-34 : la délibération se garde, se nettoie, et ne change aucun calcul', () => {
  const d = copie(D); assert.deepEqual(F.relire(JSON.stringify(d)).etat.services[0].deliberation, D.services[0].deliberation); assert.equal(F.relire(JSON.stringify(d)).etat.services[1].deliberation, null);
  d.services[0].deliberation = { nature: '<b>', le: '2025-12-11', avis: 'hier', titre: 'T'.repeat(500), lieu: 7, points: { absence: 'fixe', preavis: 'peut-être', inconnu: 'fixe', constructor: 'fixe' } };
  const n = F.relire(JSON.stringify(d)).etat.services[0].deliberation; assert.deepEqual([n.nature, n.avis, n.titre.length, n.lieu, n.points], ['deliberation', '', 160, '', { absence: 'fixe' }]);
  d.services[0].deliberation = { le: 'demain' }; const r = F.relire(JSON.stringify(d)).etat.services[0]; assert.equal(r.deliberation, null);
  r.agents.forEach((a, k) => assert.deepEqual(C.compteur(r, 2027, a, r.seuils, AUJ), C.compteur(D.services[0], 2027, D.services[0].agents[k], D.services[0].seuils, AUJ)));
  const avant = copie(D); avant.version = '0.4.0'; avant.services.forEach(s => delete s.deliberation); const v = F.relire(JSON.stringify(avant)); assert.equal(F.evolutions(v.etat, '0.4.0'), null); assert.equal(v.etat.services[0].deliberation, null); // un planning de la 0.4.0 s'ouvre sans rien demander
});
test('RG-34 : un forfait, ou moins de 1 607 heures, se signale tant que le texte ne le prévoit pas', () => {
  const s = copie(D.services[1]), v = () => C.points(s).filter(p => p.aVerifier).map(p => p.cle); assert.deepEqual(v(), []); s.options.absence = 'forfait'; s.seuils.annuel = 1580; assert.deepEqual(v(), ['absence', 'sous']);
  s.deliberation = { nature: 'deliberation', le: '2026-03-12', points: { absence: 'fixe', sous: 'sans' } }; assert.deepEqual(v(), ['sous']); s.deliberation.points.sous = 'fixe'; assert.deepEqual(v(), []);
  s.deliberation = null; s.agents.forEach(a => { a.statut = 'prive'; }); assert.deepEqual(v(), ['sous']); // en droit privé, le forfait n'est pas employé
  const t = F.tables({ annee: 2027, services: [D.services[0], D.services[1]] }, AUJ).Deliberations; assert.equal(t.length, 1 + C.POINTS.length); assert.deepEqual(t.slice(1).map(l => l[7]), ['Fixé', 'Fixé', 'Fixé', 'Fixé', 'Pas encore', 'Pas encore', 'Sans objet']);
});
