/* Un test par règle de gestion, sur un petit service inventé. Lancement : node --test tests/ */
'use strict';
const test = require('node:test'), assert = require('node:assert');
const C = require('../src/coeur/regles.js');
const S = C.SEUILS, A = 2027, J = C.jourDe;

function service(plus) {
  return Object.assign({
    postes: [{ id: 'surv', nom: 'Surveillance' }, { id: 'acc', nom: 'Accueil' }],
    creneaux: [
      { id: 'M', nom: 'Matin', poste: 'surv', plages: [[8, 12], [12.5, 15.5]] },
      { id: 'S', nom: 'Soir', poste: 'surv', plages: [[14, 17.5], [18, 21.5]] },
      { id: 'L', nom: 'Long', poste: 'surv', plages: [[8, 13], [14, 19.5]] },
      { id: 'E', nom: 'Étalé', poste: 'surv', plages: [[7, 10], [17, 20]] },
      { id: 'D', nom: 'D’affilée', poste: 'surv', plages: [[8, 14]] },
      { id: 'G', nom: 'Guichet', poste: 'acc', plages: [[9, 12]] }],
    types: [{ id: 't', nom: 'Type', besoins: [{ poste: 'surv', jours: [0, 1, 2, 3, 4], de: 8, a: 12, mini: 1 }], grille: { a: ['M', 'M', 'M', 'M', 'M', '', ''], b: [], c: [] } }],
    semaines: C.semainesDe(A).map(() => 't'), fermes: [], absences: [], exceptions: {},
    agents: [{ id: 'a', nom: 'Alix', postes: ['surv'], quotite: 100 }, { id: 'b', nom: 'Bruno', postes: ['surv'], quotite: 80 }, { id: 'c', nom: 'Chloé', postes: ['acc'], quotite: 100 }]
  }, plus || {});
}
const L = J('2027-06-14'); // un lundi
const regles = (s, ag, l) => C.alertesAgent(s, A, s.agents[ag], l || L, S).map(x => x.regle);

test('Dates : semaines, fériés et bornes', () => {
  assert.equal(C.jourSemaine(L), 0);
  assert.equal(C.semainesDe(2027).length, 53);
  assert.equal(C.semainesDe(2027)[1].num, 1);
  assert.equal(C.isoDe(J('2027-12-31') + 1), '2028-01-01');
  assert.equal(C.isoDe(J('2028-02-28') + 1), '2028-02-29');
  assert.equal(J('2027-02-29'), null);
  const f = C.feries(2027);
  assert.equal(f[J('2027-03-29')], 'Lundi de Pâques');
  assert.equal(f[J('2027-05-06')], 'Ascension');
  assert.equal(f[J('2027-05-17')], 'Lundi de Pentecôte');
  assert.equal(Object.keys(f).length, 11);
});
test('Lecture et écriture des horaires', () => {
  assert.deepEqual(C.lirePlages('8h30-12h / 13h-17h30'), [[8.5, 12], [13, 17.5]]);
  assert.deepEqual(C.lirePlages('9:15 à 12'), [[9.25, 12]]);
  assert.equal(C.lirePlages('12h-9h'), null);
  assert.equal(C.lirePlages('8h-12h / 11h-14h'), null);
  assert.equal(C.lirePlages('<b>'), null);
  assert.equal(C.ecrirePlages([[8.5, 12]]), '8h30-12h');
  assert.equal(C.duree(1612.5), '1\u202f612\u00a0h\u00a030');
});
test('RG-01 : une correction l’emporte sur la semaine type', () => {
  const s = service({ exceptions: { 'a|2027-06-15': 'S', 'a|2027-06-16': '' } });
  assert.equal(C.affectation(s, A, s.agents[0], L).creneau.id, 'M');
  assert.equal(C.affectation(s, A, s.agents[0], L + 1).creneau.id, 'S');
  assert.equal(C.affectation(s, A, s.agents[0], L + 1).corrige, true);
  assert.equal(C.affectation(s, A, s.agents[0], L + 2).etat, 'repos');
});
test('RG-02 : contrat, fermeture et absences passent avant le créneau', () => {
  const s = service({ fermes: ['2027-06-14'], absences: [{ agent: 'a', du: '2027-06-15', au: '2027-06-15', motif: 'conge' }, { agent: 'a', du: '2027-06-16', au: '2027-06-16', motif: 'absence' }] });
  s.agents[0].au = '2027-06-17';
  const e = j => C.affectation(s, A, s.agents[0], L + j).etat;
  assert.deepEqual([e(0), e(1), e(2), e(3), e(4)], ['ferme', 'conge', 'absence', 'travail', 'hors']);
});
test('RG-02 : un arrêt pendant un congé l’emporte, quel que soit l’ordre de saisie, et le congé reste à prendre', () => {
  const conge = { agent: 'a', du: '2027-02-01', au: '2027-02-14', motif: 'conge' }, arret = { agent: 'a', du: '2027-02-08', au: '2027-02-12', motif: 'absence' };
  const k = [[conge, arret], [arret, conge]].map(l => C.compteur(service({ absences: l }), A, service().agents[0], S, L));
  assert.deepEqual(k[0], k[1]); assert.deepEqual([k[0].conges, k[0].joursAbsence, k[0].heuresAbsence, k[0].congesReportes], [5, 5, 35, 5]);
});
test('RG-02 : un congé posé pendant une fermeture du service compte, un jour férié fermé non', () => {
  const s = service({ fermes: ['2027-02-02', '2027-05-17'], absences: [{ agent: 'a', du: '2027-02-01', au: '2027-02-07', motif: 'conge' }, { agent: 'a', du: '2027-05-17', au: '2027-05-23', motif: 'conge' }] });
  assert.equal(C.affectation(s, A, s.agents[0], J('2027-02-02')).etat, 'conge'); assert.equal(C.affectation(s, A, s.agents[0], J('2027-05-17')).etat, 'ferme'); // lundi de Pentecôte
  assert.equal(C.compteur(s, A, s.agents[0], S, L).conges, 9);
});
test('RG-03 : le congé ne compte pas, l’absence compte selon le planning, ou au forfait si la délibération le dit', () => {
  const s = service({ absences: [{ agent: 'a', du: '2027-06-15', au: '2027-06-15', motif: 'conge' }, { agent: 'a', du: '2027-06-16', au: '2027-06-16', motif: 'absence' }] });
  s.creneaux[0].plages = [[8, 12], [12.5, 17.5]]; // journées de 9 h : 3 travaillées, 1 absence
  assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 36);        // sans délibération : les 9 h prévues
  s.agents[0].statut = 'prive'; assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 34); // droit privé : durée moyenne
  s.options = { absencePrive: 'planning' }; assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 36); delete s.agents[0].statut;
  s.options = { absence: 'forfait' }; assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 34);    // 3 × 9 h + 7 h de forfait
  assert.equal(C.journeeMoyenne(s, A, s.agents[0]), 7);
  // à temps partiel : journée moyenne de la personne, pour ne pas pénaliser quatre journées entières à 80 %
  s.creneaux[0].plages = [[8, 12], [13, 16]]; s.agents[0].quotite = 80; s.types[0].grille.a = ['M', 'M', 'M', 'M', '', '', '']; s.absences = [{ agent: 'a', du: '2027-06-14', au: '2027-06-20', motif: 'absence' }];
  assert.equal(C.journeeMoyenne(s, A, s.agents[0]), 7); assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 28);
  s.agents[0].quotite = 50; s.types[0].grille.a = ['M', 'M', 'M', 'M', 'M', '', '']; s.creneaux[0].plages = [[8, 11.5]]; assert.equal(C.heuresSemaine(s, A, s.agents[0], L), 17.5);
  assert.equal(C.heuresSemaine(s, A, s.agents[0], L, true), 0);  // réellement travaillées
});
test('RG-04 : heures à faire selon le temps de travail et le contrat', () => {
  const s = service();
  assert.equal(C.cibleDe(s.agents[0], A, 1607), 1607);
  assert.equal(C.cibleDe(s.agents[1], A, 1607), 1285.6);
  assert.equal(C.cibleDe({ quotite: 100, du: '2027-07-01', au: '2027-08-31' }, A, 1607), 273);
  assert.equal(C.cibleDe({ quotite: 100, cible: 1500 }, A, 1607), 1500);
});
test('RG-05 : compteur annuel, prévu jusqu’à ce jour et écart', () => {
  const s = service(), c = C.compteur(s, A, s.agents[0], S, J('2027-01-11'));
  assert.equal(c.passe, 42);       // vendredi 1er janvier, puis la semaine du 4 au 8
  assert.equal(c.prevu, 261 * 7); // 261 jours du lundi au vendredi en 2027
  assert.equal(c.ecart, 261 * 7 - 1607);
  assert.deepEqual([c.congesAPoser, c.partConges, c.net, c.etat], [25, 175, 45, 'trop']); // 220 h d'écart, dont 25 jours de congé à poser
  s.agents[0].conges = 32; assert.equal(C.compteur(s, A, s.agents[0], S, L).etat, 'conges'); // l'écart vient des congés : ce ne sont pas des heures en trop
  assert.equal(Math.round(c.mois.reduce((x, y) => x + y, 0)), 261 * 7);
});
test('RG-06 : 10 h de travail par jour au plus', () => {
  assert.deepEqual(regles(service({ exceptions: { 'a|2027-06-16': 'L' } }), 0), ['RG-06']);
});
test('RG-07 : journée étalée sur 12 h au plus', () => {
  assert.deepEqual(regles(service({ exceptions: { 'b|2027-06-16': 'E' } }), 1), ['RG-07']);
});
test('RG-08 : pause de 20 minutes à partir de 6 h d’affilée', () => {
  const s = service({ exceptions: { 'b|2027-06-16': 'D' } });
  assert.deepEqual(regles(s, 1), ['RG-08']);
  s.creneaux[4].pause = true;
  assert.deepEqual(regles(s, 1), []);
  s.creneaux[4].pause = false; s.creneaux[4].plages = [[8, 11], [11.25, 14.25]]; // coupure de 15 minutes : ce n'est pas une pause
  assert.deepEqual(regles(s, 1), ['RG-08']);
  s.creneaux[4].plages = [[8, 11], [11 + 20 / 60, 14 + 20 / 60]];
  assert.deepEqual(regles(s, 1), []);
});
test('RG-09 : 11 h de repos entre deux journées, y compris du dimanche au lundi', () => {
  assert.deepEqual(regles(service({ exceptions: { 'a|2027-06-15': 'S' } }), 0), ['RG-09']); // 21h30 → 8h = 10 h 30
  assert.ok(regles(service({ exceptions: { 'a|2027-06-13': 'S' } }), 0).includes('RG-09'));
});
test('RG-10 et RG-11 : 48 h par semaine et 35 h de repos continu', () => {
  const s = service({ exceptions: { 'a|2027-06-19': 'M', 'a|2027-06-20': 'M' } }); // sept jours de 7 h = 49 h
  const r = regles(s, 0);
  assert.ok(r.includes('RG-10') && r.includes('RG-11'));
  assert.deepEqual(regles(service({ exceptions: { 'a|2027-06-19': 'M' } }), 0), []); // dimanche libre : 40 h 30 de repos
});
test('RG-11 : un repos à cheval sur deux semaines compte pour chacune s’il y dure 24 h', () => {
  // lundi à samedi, puis dimanche et lundi libres, puis mardi à dimanche
  const e = {}; ['2027-06-19', '2027-06-26', '2027-06-27'].forEach(d => { e['a|' + d] = 'M'; }); e['a|2027-06-21'] = '';
  const s = service({ exceptions: e });
  assert.ok(!regles(s, 0, L).includes('RG-11'));
  assert.ok(!regles(s, 0, L + 7).includes('RG-11'));
});
test('RG-12 : 44 h en moyenne sur 12 semaines', () => {
  const s = service(); s.creneaux[0].plages = [[8, 12], [12.5, 17.5]]; // 9 h × 5 = 45 h
  assert.deepEqual(regles(s, 0), ['RG-12']);
  // une semaine de congé dans la période ne masque pas le dépassement
  s.absences = [{ agent: 'a', du: '2027-05-24', au: '2027-05-30', motif: 'conge' }];
  assert.deepEqual(regles(s, 0), ['RG-12']);
});
test('RG-13 : la couverture se contrôle demi-heure par demi-heure', () => {
  const s = service(); s.types[0].besoins = [{ poste: 'surv', jours: [0], de: 8, a: 16, mini: 1 }];
  const t = C.trousSemaine(s, A, L);
  assert.deepEqual(t.map(x => [x.de, x.a, x.manque]), [[12, 12.5, 1], [15.5, 16, 1]]);
  s.fermes = ['2027-06-14'];
  assert.deepEqual(C.trousSemaine(s, A, L), []);
});
test('RG-14 : remplaçants habilités, écartés avec la raison, par ordre alphabétique', () => {
  const s = service({ absences: [{ agent: 'a', du: '2027-06-18', au: '2027-06-18', motif: 'absence' }] });
  const t = C.trousSemaine(s, A, L);
  assert.equal(t.length, 1);
  assert.equal(C.creneauPour(s, A, t[0]), 'M');
  let c = C.candidats(s, A, t[0].jour, 'M', S, L);
  assert.deepEqual(c.map(x => [x.agent.nom, x.possible]), [['Bruno', true], ['Alix', false]]); // Chloé n'est pas habilitée
  s.exceptions = { 'b|2027-06-17': 'S' };
  c = C.candidats(s, A, t[0].jour, 'M', S, L).filter(x => x.agent.id === 'b')[0];
  assert.equal(c.possible, false);
  assert.match(c.raisons[0], /10\u00a0h\u00a030 de repos/);
  assert.deepEqual(Object.keys(s.exceptions), ['b|2027-06-17']); // l'essai ne modifie rien
});
test('RG-14 : une personne sur un poste sans besoin peut être basculée', () => {
  const s = service({ absences: [{ agent: 'a', du: '2027-06-18', au: '2027-06-18', motif: 'absence' }], exceptions: { 'b|2027-06-18': 'G' } });
  const b = C.candidats(s, A, J('2027-06-18'), 'M', S, L).filter(x => x.agent.id === 'b')[0];
  assert.equal(b.possible, true); assert.equal(b.quitte.id, 'G');
  s.types[0].besoins.push({ poste: 'acc', jours: [4], de: 9, a: 12, mini: 1 }); // le guichet a besoin de lui : non
  assert.equal(C.candidats(s, A, J('2027-06-18'), 'M', S, L).filter(x => x.agent.id === 'b')[0].possible, false);
});
test('Semaine type : une personne de passage ne compte que si elle est là toutes les semaines concernées', () => {
  const s = service(); s.agents[1].du = '2027-06-01'; s.agents[1].au = '2027-09-30';
  assert.equal(C.presentSurType(s, A, s.agents[1], 't'), false);
  s.types.push({ id: 'ete', nom: 'Été', besoins: [], grille: {} }); s.semaines[27] = 'ete';
  assert.equal(C.presentSurType(s, A, s.agents[1], 'ete'), true);
});
test('Essai d’un créneau : l’alerte est dite même si le jour était déjà en alerte', () => {
  const s = service({ exceptions: { 'a|2027-06-15': 'S' } }); // mercredi matin déjà trop près du mardi soir
  assert.deepEqual(C.essayer(s, A, s.agents[0], L + 2, 'M', S).nouvelles.map(x => x.regle), ['RG-09']);
  assert.deepEqual(C.essayer(s, A, s.agents[0], L + 2, 'S', S).nouvelles.filter(x => x.jour === L + 2), []);
});
test('RG-17 : droit privé, deux jours de repos consécutifs et étendue déduite du repos', () => {
  const s = service({ exceptions: { 'a|2027-06-19': 'M', 'b|2027-06-16': 'E' } });
  s.agents[0].statut = 'prive'; s.agents[1].statut = 'prive';
  s.types[0].grille.a = ['M', 'M', 'M', 'M', 'M', 'M', '']; assert.ok(regles(s, 0).includes('RG-17')); // un seul jour de repos
  s.types[0].grille.a = ['M', 'M', 'M', 'M', 'M', '', '']; s.exceptions = {}; assert.ok(!regles(s, 0).includes('RG-17'));
  s.exceptions = { 'b|2027-06-16': 'E' }; assert.deepEqual(regles(s, 1), []); // 13 h d'étendue admises
  s.creneaux[3].plages = [[7, 10], [17, 20.5]]; assert.deepEqual(regles(s, 1), ['RG-07']);
});
test('RG-18 : jours de fractionnement, même règle pour fonctionnaires et contractuels publics', () => {
  assert.deepEqual([4, 5, 7, 8, 20].map(C.joursFractionnement), [0, 1, 1, 2, 2]);
  const s = service({ absences: [{ agent: 'a', du: '2027-02-01', au: '2027-02-07', motif: 'conge' }, { agent: 'a', du: '2027-05-03', au: '2027-05-09', motif: 'conge' }] });
  const k = () => C.compteur(s, A, s.agents[0], S, L);
  assert.deepEqual([k().conges, k().congesHors, k().fractionnement, k().cible], [10, 5, 1, 1600]);
  // un jour de fractionnement vaut un jour de congé ordinaire de la personne (Conseil d'État, 4 décembre 2023, n° 457244)
  const q = service({ absences: [{ agent: 'a', du: '2027-02-01', au: '2027-02-14', motif: 'conge' }] }); q.types[0].grille.a = ['M', 'M', 'M', 'M', '', '', ''];
  q.agents[0].quotite = 80; assert.equal(C.compteur(q, A, q.agents[0], S, L).cible, 1285.6 - 2 * 7); // 80 % en quatre journées entières : 7 h, et non 5 h 36
  q.agents[0].quotite = 100; q.creneaux[0].plages = [[8, 12], [12.5, 17.25]]; assert.equal(C.compteur(q, A, q.agents[0], S, L).cible, 1607 - 2 * 8.75); // quatre journées de 8 h 45
  s.agents[0].statut = 'contractuel'; assert.equal(k().cible, 1600);
  s.absences[0].au = '2027-02-10'; assert.deepEqual([k().fractionnement, k().cible], [2, 1593]);
  s.options = { fractionnement: false }; assert.equal(k().cible, 1607);
  s.options = {}; s.agents[0].statut = 'prive'; assert.equal(k().cible, 1607);
  s.agents[0].cible = 1500; s.agents[0].statut = 'fonctionnaire'; assert.equal(k().cible, 1500); // une valeur saisie l'emporte
});
test('RG-19 : heures de dimanche, de jour férié et de nuit', () => {
  const s = service({ exceptions: { 'b|2027-06-20': 'M', 'b|2027-07-14': 'M', 'b|2027-06-22': 'N' } });
  s.creneaux.push({ id: 'N', nom: 'Nuit', poste: 'surv', plages: [[5, 8], [19, 23]] });
  let k = C.compteur(s, A, s.agents[1], S, L);
  assert.deepEqual([k.heuresDimanche, k.heuresFeries, k.heuresNuit], [7, 7, 3]); // 5 h à 7 h, 22 h à 23 h
  s.agents[1].statut = 'prive'; assert.equal(C.compteur(s, A, s.agents[1], S, L).heuresNuit, 3); // 5 h à 6 h, 21 h à 23 h
});
test('RG-20 : les lignes de l’explication s’additionnent et retombent sur le compteur', () => {
  const etat = require('../src/coeur/demo.js');
  etat.services.forEach(s => s.agents.forEach(a => {
    const x = C.explication(s, 2027, a, s.seuils, C.jourDe('2027-06-14')), som = l => l.reduce((t, y) => t + y.valeur, 0);
    assert.ok(Math.abs(som(x.faire) - x.compteur.cible) < 1e-6, a.nom + ' à faire');
    assert.ok(Math.abs(som(x.compte) - x.compteur.prevu) < 1e-6, a.nom + ' prévu');
  }));
  const s = service({}); s.agents[0].cible = 1500;
  assert.deepEqual(C.explication(s, A, s.agents[0], S, L).faire.map(l => [l.cle, l.valeur]), [['fixe', 1500]]);
});
test('RG-21 : les contrôles de l’année disent quel jour revoir', () => {
  const s = service({ exceptions: { 'b|2027-06-16': 'E', 'b|2027-06-17': 'M' } }), avant = C.controles(s, A, s.agents[1], S), al = C.alertesAgent(s, A, s.agents[1], L, S);
  assert.equal(avant.length, 8);
  avant.forEach(x => assert.equal(x.aRevoir.filter(y => y.lundi === L).length, al.filter(y => y.regle === x.regle).length, x.regle));
  s.agents[1].statut = 'prive'; assert.equal(C.controles(s, A, s.agents[1], S).length, 8); // le repos de deux jours remplace les 31 jours de congé
});
test('RG-22 : un code court et unique par créneau, C et A réservés', () => {
  const noms = ['Ouverture', 'Caisse matin', 'Caisse midi', 'Accueil', 'Cours', 'Été', 'Entretien', 'Ouverture', '***'];
  const c = C.codes({ creneaux: noms.map((nom, i) => ({ id: 'x' + i, nom })) }), v = Object.values(c);
  assert.equal(new Set(v).size, noms.length); assert.ok(!v.includes('C') && !v.includes('A')); assert.ok(v.every(x => x.length <= 3));
  assert.deepEqual([c.x0, c.x1], ['O', 'CM']);
});
test('RG-23 : les changements après remise se résument à leur effet final', () => {
  const a = service({}), b = JSON.parse(JSON.stringify(a)); b.exceptions['a|2027-06-15'] = '';
  b.journal = C.changements(a, b, A, '2027-06-14');
  assert.deepEqual(b.journal.map(x => [x.agent, x.du, x.au, x.apres]), [['a', '2027-06-15', '2027-06-15', 'Repos']]);
  const c = JSON.parse(JSON.stringify(b)); c.exceptions = {}; assert.deepEqual(C.changements(b, c, A, '2027-06-14'), []); // retour en arrière le même jour
  assert.equal(C.changements(b, c, A, '2027-06-20').length, 2); // un autre jour : les deux restent
  const d = JSON.parse(JSON.stringify(a)); d.absences = [{ agent: 'a', du: '2027-06-14', au: '2027-06-16', motif: 'conge' }];
  assert.deepEqual(C.changements(a, d, A, '2027-06-01').map(x => [x.du, x.au, x.apres]), [['2027-06-14', '2027-06-16', 'Congé']]);
  const e = JSON.parse(JSON.stringify(a)); e.creneaux[0].nom = 'Autre nom'; assert.deepEqual(C.changements(a, e, A, '2027-06-01'), []);
});
test('RG-24 : une liste collée depuis un tableur', () => {
  assert.deepEqual(C.lireEquipe('Nom\tTemps\nAlix\t100\r\nInès;80 %\n\nJade\t0,5\nHugo'), [{ nom: 'Alix', quotite: 100 }, { nom: 'Inès', quotite: 80 }, { nom: 'Jade', quotite: 50 }, { nom: 'Hugo', quotite: 100 }]);
  assert.deepEqual(C.lireEquipe(''), []);
});
test('RG-25 : la cause d’un manque est la personne absente à ces heures', () => {
  const s = service({ absences: [{ agent: 'a', du: '2027-06-15', au: '2027-06-15', motif: 'absence' }] }), j = C.jourDe('2027-06-15'), c = s.creneaux[0];
  assert.deepEqual(C.causes(s, A, { jour: j, poste: c.poste, de: 8, a: 9 }).map(x => x.agent.id), ['a']);
  assert.deepEqual(C.causes(s, A, { jour: j, poste: c.poste, de: 20, a: 21 }), []); assert.deepEqual(C.causes(s, A, { jour: j + 1, poste: c.poste, de: 8, a: 9 }), []);
});
test('RG-27 : agents numérotés, sans nom de personne, et rangés dans l’ordre des numéros', () => {
  assert.equal(C.prochainNom([]), 'Agent 1'); assert.equal(C.prochainNom([{ nom: 'Agent 2' }, { nom: 'Agent 10 (saison)' }, { nom: 'Bruno' }]), 'Agent 11');
  const s = service({ absences: [{ agent: 'a', du: '2027-06-15', au: '2027-06-15', motif: 'absence' }] }); s.agents[0].nom = 'Agent 10'; s.agents[1].nom = 'Agent 2'; s.agents.push({ id: 'd', nom: 'Agent 1', postes: ['surv'], quotite: 100 });
  const l = C.candidats(s, A, C.jourDe('2027-06-15'), s.creneaux[0].id, S, L).filter(x => x.possible).map(x => x.agent.nom); assert.deepEqual(l, l.slice().sort((x, y) => parseInt(x.slice(6)) - parseInt(y.slice(6)))); assert.ok(l.length > 1);
});
test('RG-28 : un prénom ou un numéro, jamais de nom de famille', () => {
  assert.deepEqual(['Marie', 'Jean-Pierre', 'Agent 4', 'Agent 11 (saison)', 'Marie 2', 'Marie Dupont', 'DUPONT Marie', 'Dupont M.'].map(C.nomDeFamille), [false, false, false, false, false, true, true, true]);
  assert.deepEqual([C.prenomSeul('DUPONT Marie'), C.prenomSeul('Marie DUPONT', true), C.prenomSeul('Marie Dupont'), C.prenomSeul('Dupont Marie', true), C.prenomSeul('Agent 4')], ['Marie', 'Marie', 'Marie', 'Marie', 'Agent 4']);
  assert.equal(C.nomUnique('Marie', [{ nom: 'marie' }, { nom: 'Marie 2' }]), 'Marie 3');
});

test('La date de relecture des textes est la même dans l’outil, dans les règles et dans la présentation', () => {
  const lire = f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8'), d = C.dateDe(C.jourDe(C.TEXTES_LUS_LE)), dite = (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + C.MOIS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  for (const f of ['REGLES.md', 'README.md']) assert.ok(lire(f).includes(dite), f + ' : ' + dite);
});

test('RG-29 : droits à congé, cinq fois les jours travaillés par semaine, selon le contrat', () => {
  const s = service(), d = a => C.droitsConges(s, A, Object.assign({}, s.agents[0], a));
  assert.equal(d({}), 25); assert.equal(d({ du: '2027-07-01', au: '2027-08-31' }), 4.5); assert.equal(d({ conges: 30 }), 30);
  s.types[0].grille.a = ['M', 'M', 'M', '', '', '', '']; assert.equal(d({}), 15);
  s.types.push({ id: 't9', nom: 'Fermé', grille: {}, besoins: [] }); s.semaines = s.semaines.map((x, i) => i > 30 && i < 36 ? 't9' : x); assert.equal(d({}), 15); // une semaine sans travail ne baisse pas la moyenne
  s.absences = [{ agent: 'a', du: C.isoDe(C.semainesDe(A)[32].lundi), au: C.isoDe(C.semainesDe(A)[32].lundi + 6), motif: 'conge' }];
  assert.equal(C.compteur(s, A, s.agents[0], S, L).conges, 3); // un congé posé sur une semaine sans travail compte pour une semaine habituelle
});
test('RG-30 : les heures réellement faites remplacent le prévu, et se confirment semaine par semaine', () => {
  const s = service({ reels: { 'a|2027-06-15': [[8, 12], [13, 18]], 'a|2027-06-19': [[8, 12]] }, verifiees: ['2027-06-14'] }), f = C.affectation(s, A, s.agents[0], L + 1);
  assert.deepEqual([f.reel, C.heuresCreneau(f.creneau), f.prevu.id, f.creneau.poste], [true, 9, 'M', 'surv']);
  assert.equal(C.affectation(s, A, s.agents[0], L + 5).etat, 'repos'); // des heures réelles sans créneau ne créent pas de travail
  const k = C.compteur(s, A, s.agents[0], S, L + 7); assert.equal(k.verifie, 37); assert.equal(k.prevu, 261 * 7 + 2); assert.ok(k.passe > k.verifie);
  assert.equal(C.compteur(s, A, s.agents[0], S, L + 1).verifie, 7); // la semaine en cours ne compte que les jours passés
  assert.ok(C.essayer(s, A, s.agents[0], L + 1, 'M', S).heures === 35); // essayer un créneau repart de ses heures prévues
});
test('RG-31 : pas plus de 31 jours de congé de suite, week-ends compris', () => {
  const c = (du, au) => ({ agent: 'a', du, au, motif: 'conge' }), voir = l => C.controles(service({ absences: l }), A, service().agents[0], S).find(x => x.regle === 'RG-31').aRevoir.map(x => x.texte);
  assert.deepEqual(voir([c('2027-07-05', '2027-08-01')]), []); // 28 jours
  assert.deepEqual(voir([c('2027-07-05', '2027-07-30'), c('2027-08-02', '2027-08-13')]), ['40 jours de suite']); // un week-end ne coupe pas
  assert.deepEqual(voir([c('2027-07-05', '2027-07-25'), c('2027-08-02', '2027-08-22')]), []); // une semaine de travail entre les deux
  const p = service().agents[0]; p.statut = 'prive'; assert.ok(!C.controles(service(), A, p, S).some(x => x.regle === 'RG-31'));
});
test('RG-32 : le préavis d’un changement est compté, et contrôlé si le service l’a fixé', () => {
  const a = service({ remis: '2027-01-01' }), b = JSON.parse(JSON.stringify(a)); b.exceptions['a|2027-06-18'] = '';
  b.journal = C.changements(a, b, A, '2027-06-14'); assert.equal(b.journal[0].preavis, 4);
  const voir = (agent, x) => C.controles(b, A, Object.assign({}, b.agents[0], agent), Object.assign({}, S, x)).filter(y => y.regle === 'RG-32').map(y => [y.texte.slice(0, 7), y.aRevoir.length]);
  assert.deepEqual(voir({}, {}), []);                                  // agents publics : aucun délai national
  assert.deepEqual(voir({}, { preavis: 7 }), [['7 jours', 1]]); assert.deepEqual(voir({}, { preavis: 4 }), [['4 jours', 0]]);
  assert.deepEqual(voir({ statut: 'prive' }, {}), [['7 jours', 1]]);   // droit privé : 7 jours sauf accord
  const c = JSON.parse(JSON.stringify(a)); c.absences = [{ agent: 'a', du: '2027-06-16', au: '2027-06-16', motif: 'absence' }]; assert.equal(C.changements(a, c, A, '2027-06-14')[0].preavis, undefined); // une absence ne s'annonce pas
  c.absences = []; c.reels = { 'a|2027-06-14': [[8, 12]] }; assert.equal(C.changements(a, c, A, '2027-06-14')[0].preavis, undefined);
});
