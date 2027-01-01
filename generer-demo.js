/* Fabrique les données fictives de démonstration (src/coeur/demo.js).
   Rien de réel : prénoms, contrats et horaires sont inventés. Tirage reproductible (graine fixe).
   Lancement : node generer-demo.js */
'use strict';
const fs = require('fs'), path = require('path'), C = require('./src/coeur/regles.js');
const A = 2027, S = C.SEUILS, J = C.jourDe, sem = C.semainesDe(A);
let g = 1607; const alea = () => { g = (g * 1103515245 + 12345) % 2147483648; return g / 2147483648; };
const choix = t => t[Math.floor(alea() * t.length)];
const LV = [0, 1, 2, 3, 4], T7 = [0, 1, 2, 3, 4, 5, 6];
const cr = (id, nom, poste, h, pause) => { const c = { id, nom, poste, plages: C.lirePlages(h) }; if (!c.plages) throw new Error(h); if (pause) c.pause = true; return c; };
const be = (poste, jours, de, a, mini) => ({ poste, jours, de, a, mini });
const ag = (id, nom, postes, quotite, du, au) => { const r = { id, nom, postes, quotite, statut: du || ['a3', 'a0', 'j3', 'p2', 'p4'].includes(id) ? 'contractuel' : 'fonctionnaire' }; if (du) { r.du = du; r.au = au; } return r; };

/* ---- 1. Les trois services ---- */
const aqua = {
  id: 'aqua', nom: 'Centre aquatique', icone: 'vague',
  postes: [{ id: 'surv', nom: 'Surveillance' }, { id: 'acc', nom: 'Accueil' }, { id: 'ent', nom: 'Entretien' }],
  creneaux: [cr('ouv', 'Ouverture', 'surv', '8h30-14h30', true), cr('fer', 'Fermeture', 'surv', '14h-20h30', true), cr('jou', 'Journée', 'surv', '9h30-13h30 / 14h30-18h30'),
    cr('wee', 'Week-end', 'surv', '9h30-18h30', true), cr('dim', 'Dimanche matin', 'surv', '8h30-13h'), cr('soi', 'Soirée', 'surv', '16h-23h', true),
    cr('acm', 'Caisse matin', 'acc', '8h30-14h'), cr('acs', 'Caisse soir', 'acc', '13h30-20h30', true), cr('acw', 'Caisse week-end', 'acc', '9h30-18h30', true), cr('acd', 'Caisse dimanche', 'acc', '8h30-13h'),
    cr('tec', 'Entretien', 'ent', '8h-12h / 13h-16h')],
  agents: [ag('a1', 'Agent 1', ['surv', 'ent'], 100), ag('a2', 'Agent 2', ['surv', 'ent'], 100), ag('a3', 'Agent 3', ['surv', 'ent'], 100), ag('a4', 'Agent 4', ['surv', 'ent'], 100), ag('a5', 'Agent 5', ['surv', 'ent'], 100), ag('a6', 'Agent 6', ['surv', 'ent'], 100),
    ag('a7', 'Agent 7', ['acc', 'ent'], 100), ag('a8', 'Agent 8', ['acc', 'ent'], 100), ag('a9', 'Agent 9', ['acc', 'ent'], 80), ag('a0', 'Agent 10', ['acc', 'ent'], 50),
    ag('b1', 'Agent 11 (saison)', ['surv'], 100, '2027-07-05', '2027-08-29'), ag('b2', 'Agent 12 (saison)', ['surv'], 100, '2027-07-05', '2027-08-29')],
  types: [
    { id: 'sa', nom: 'Scolaire A', teinte: 1, h: 33.5, besoins: [be('surv', LV, 9, 20, 2), be('surv', [5], 10, 18, 2), be('surv', [6], 9, 13, 2), be('acc', LV, 9, 20, 1), be('acc', [5], 10, 18, 1), be('acc', [6], 9, 13, 1)] },
    { id: 'sb', nom: 'Scolaire B', teinte: 2, h: 33.5, comme: 'sa' },
    { id: 'pv', nom: 'Petites vacances', teinte: 3, h: 35, besoins: [be('surv', LV, 10, 20, 2), be('surv', LV, 14, 18, 3), be('surv', [5], 10, 18, 3), be('surv', [6], 9, 13, 2), be('acc', LV, 10, 20, 1), be('acc', [5], 10, 18, 1), be('acc', [6], 9, 13, 1)] },
    { id: 'ea', nom: 'Été A', teinte: 4, h: 41, hSaison: 31, besoins: [be('surv', T7, 10, 20, 2), be('surv', T7, 14, 19, 3), be('acc', T7, 10, 20, 1)] },
    { id: 'eb', nom: 'Été B', teinte: 5, h: 41, hSaison: 31, comme: 'ea' },
    { id: 'vi', nom: 'Vidange', teinte: 6, h: 28, besoins: [], seul: 'tec' }],
  fermes: ['2027-01-01', '2027-05-01', '2027-11-01', '2027-12-25'], absences: [], exceptions: {},
  deliberation: { nature: 'deliberation', le: '2025-12-11', avis: '2025-11-20', titre: 'Temps de travail des services annualisés', lieu: 'https://exemple.fr/deliberation-temps-de-travail', points: { cycles: 'fixe', absence: 'fixe', conges: 'fixe', dimanches: 'fixe', sous: 'sans' } }
};
const tour = {
  id: 'tour', nom: 'Office de tourisme', icone: 'repere',
  postes: [{ id: 'acc', nom: 'Accueil' }, { id: 'ete', nom: 'Point d’été' }, { id: 'bur', nom: 'Bureau' }],
  creneaux: [cr('jou', 'Accueil', 'acc', '9h30-12h30 / 13h30-18h'), cr('ouv', 'Ouverture', 'acc', '9h30-13h / 14h-17h30'), cr('fer', 'Fermeture', 'acc', '10h-12h / 13h-18h30'),
    cr('ete', 'Point d’été', 'ete', '10h-18h', true), cr('bur', 'Bureau', 'bur', '8h30-12h / 13h30-17h'), cr('soi', 'Visite du soir', 'acc', '14h-17h / 19h-22h30')],
  agents: [ag('j1', 'Agent 1', ['acc', 'ete', 'bur'], 100), ag('j2', 'Agent 2', ['acc', 'ete', 'bur'], 100), ag('j3', 'Agent 3', ['acc', 'ete', 'bur'], 100), ag('j4', 'Agent 4', ['acc', 'ete', 'bur'], 80), ag('j5', 'Agent 5 (saison)', ['acc', 'ete'], 100, '2027-06-01', '2027-09-30')],
  types: [
    { id: 'ba', nom: 'Basse saison', teinte: 6, h: 31, besoins: [be('acc', [1, 2, 3, 4, 5], 9.5, 12.5, 1), be('acc', [1, 2, 3, 4, 5], 14, 17.5, 1)] },
    { id: 'mo', nom: 'Moyenne saison', teinte: 3, h: 34, hSaison: 28, besoins: [be('acc', [0, 1, 2, 3, 4, 5], 9.5, 12, 1), be('acc', [0, 1, 2, 3, 4, 5], 14, 17.5, 2)] },
    { id: 'ha', nom: 'Haute saison A', teinte: 4, h: 40, hSaison: 35, besoins: [be('acc', T7, 9.5, 18, 1), be('acc', T7, 10, 12, 2), be('acc', T7, 14, 17.5, 2), be('ete', [2, 3, 4, 5, 6], 10, 18, 1)] },
    { id: 'hb', nom: 'Haute saison B', teinte: 5, h: 40, hSaison: 35, comme: 'ha' }],
  fermes: ['2027-01-01', '2027-05-01', '2027-11-01', '2027-11-11', '2027-12-25'], absences: [], exceptions: {}
};
const peri = {
  id: 'peri', nom: 'Périscolaire', icone: 'cartable',
  postes: [{ id: 'ani', nom: 'Animation' }, { id: 'ats', nom: 'ATSEM' }, { id: 'ent', nom: 'Entretien' }],
  creneaux: [cr('mms', 'Trois temps', 'ani', '7h30-8h30 / 11h30-13h30 / 16h30-18h30'), cr('mis', 'Midi et soir', 'ani', '11h30-13h30 / 16h30-18h30'), cr('ceo', 'Centre matin', 'ani', '7h30-12h / 13h-16h30'), cr('cef', 'Centre soir', 'ani', '9h-13h / 14h-18h30'),
    cr('eco', 'École', 'ats', '7h45-12h / 13h-17h15'), cr('ent', 'Entretien', 'ent', '8h-12h / 13h-16h')],
  agents: [ag('p1', 'Agent 1', ['ani', 'ent'], 70), ag('p2', 'Agent 2', ['ani', 'ent'], 70), ag('p3', 'Agent 3', ['ani', 'ent'], 70), ag('p4', 'Agent 4', ['ani', 'ent'], 70), ag('p5', 'Agent 5', ['ats', 'ent'], 100), ag('p6', 'Agent 6', ['ats', 'ent'], 100)],
  types: [
    { id: 'ec', nom: 'École', teinte: 1, h: 27, hAts: 41, besoins: [be('ani', [0, 1, 3, 4], 7.5, 8.5, 2), be('ani', [0, 1, 3, 4], 11.5, 13.5, 3), be('ani', [0, 1, 3, 4], 16.5, 18.5, 3), be('ani', [2], 7.5, 18.5, 1), be('ani', [2], 9, 12, 2), be('ani', [2], 14, 16.5, 2), be('ats', [0, 1, 3, 4], 8.5, 11.5, 2), be('ats', [0, 1, 3, 4], 13.5, 16.5, 2)] },
    { id: 'va', nom: 'Centre de loisirs', teinte: 4, h: 25, hAts: 0, besoins: [be('ani', LV, 7.5, 18.5, 1), be('ani', LV, 9, 12, 2), be('ani', LV, 14, 16.5, 2)] },
    { id: 'en', nom: 'Prérentrée, entretien', teinte: 6, h: 14, hAts: 35, besoins: [], seul: 'ent' },
    { id: 'fe', nom: 'Fermé', teinte: 0, h: 0, hAts: 0, besoins: [], vide: true }],
  fermes: ['2027-01-01', '2027-03-29', '2027-05-06', '2027-05-07', '2027-05-17', '2027-07-14', '2027-11-01', '2027-11-11'], absences: [], exceptions: {}
};
const services = [aqua, tour, peri];

/* ---- 2. Calendrier : vacances scolaires 2027 de la zone B (service-public.gouv.fr) ---- */
const entre = (l, a, b) => l >= J(a) && l <= J(b);
const petites = l => l < J('2027-01-04') || entre(l, '2027-02-22', '2027-03-01') || entre(l, '2027-04-19', '2027-04-26') || entre(l, '2027-10-25', '2027-11-01') || l >= J('2027-12-20');
const ete = l => entre(l, '2027-07-05', '2027-08-23');
aqua.semaines = sem.map(s => ete(s.lundi) ? (s.i % 2 ? 'ea' : 'eb') : entre(s.lundi, '2027-08-30', '2027-09-06') ? 'vi' : petites(s.lundi) ? 'pv' : (s.i % 2 ? 'sa' : 'sb'));
tour.semaines = sem.map(s => entre(s.lundi, '2027-07-05', '2027-08-30') ? (s.i % 2 ? 'ha' : 'hb') : entre(s.lundi, '2027-03-29', '2027-10-25') ? 'mo' : 'ba');
peri.semaines = sem.map(s => entre(s.lundi, '2027-08-02', '2027-08-16') || s.lundi >= J('2027-12-20') || s.lundi < J('2027-01-04') ? 'fe' : s.lundi === J('2027-08-30') ? 'en' : ete(s.lundi) || petites(s.lundi) ? 'va' : 'ec');

/* ---- 3. Semaines types : recherche d'une grille qui couvre les besoins et respecte les repos ---- */
function cout(sv, type, grille, voisine) {
  let k = 0; const actifs = sv.agents;
  for (let j = 0; j < 7; j++) {
    const cs = actifs.filter(a => a.du ? C.presentSurType(sv, A, a, type.id) : true).map(a => C.parId(sv.creneaux, grille[a.id][j]));
    C.couvertureType(sv, type, j, cs).forEach(c => c.pas.forEach(p => { k += p.n < p.mini ? 120 * (p.mini - p.n) : 1.2 * (p.n - p.mini); }));
  }
  actifs.forEach(a => {
    const cs = grille[a.id].map(id => C.parId(sv.creneaux, id)), h = cs.reduce((t, c) => t + C.heuresCreneau(c), 0);
    k += 2.2 * Math.pow(h - cible(sv, type, a), 2);
    const travaillees = cs.filter(Boolean).length; if (travaillees > 5) k += 400 * (travaillees - 5);
    for (let j = 0; j < 7; j++) { const c = cs[j], s = cs[(j + 1) % 7]; if (c && s && 24 - C.finDe(c) + C.debutDe(s) < 12) k += 500; }
    let suite = 0, max = 0; for (let j = 0; j < 14; j++) { suite = cs[j % 7] ? 0 : suite + 1; max = Math.max(max, suite); } if (max < 2) k += 90;
    if (voisine) [5, 6].forEach(j => { if (cs[j] && voisine[a.id][j]) k += 170; });
  });
  return k;
}
function cible(sv, type, a) {
  if (sv === peri) return a.postes[0] === 'ats' ? type.hAts : type.h;
  if (a.du) return type.hSaison || 0;
  return type.h * a.quotite / 100;
}
function chercher(sv, type, voisine) {
  const vide = () => { const r = {}; sv.agents.forEach(a => { r[a.id] = ['', '', '', '', '', '', '']; }); return r; };
  if (type.vide) return vide();
  let best = null, bc = 1e9;
  const eligibles = sv.agents.filter(a => cible(sv, type, a) > 0);
  for (let essai = 0; essai < 3; essai++) {
    let gr = vide(), c = cout(sv, type, gr, voisine);
    const N = 26000;
    for (let i = 0; i < N; i++) {
      const T = 260 * Math.pow(0.0025, i / N), a = choix(eligibles), j = Math.floor(alea() * 7), avant = gr[a.id][j];
      const possibles = type.seul ? [type.seul] : sv.creneaux.filter(x => a.postes.includes(x.poste) && x.id !== 'soi' && (x.poste !== 'ent' && x.poste !== 'bur' || j < 5) && (x.id !== 'tec' || type.id[0] !== 'e') && (x.id !== 'wee' && x.id !== 'acw' || j > 4 || false) && (x.id !== 'dim' && x.id !== 'acd' || j === 6)).map(x => x.id);
      if (j > 4 && !type.besoins.some(b => b.jours.includes(j))) continue;
      let b = null, k = -1, avantB;
      if (alea() < 0.35) { b = choix(eligibles); if (b === a || b.postes[0] !== a.postes[0]) b = null; }
      if (b) { avantB = gr[b.id][j]; gr[a.id][j] = avantB; gr[b.id][j] = avant; } else gr[a.id][j] = alea() < 0.3 ? '' : choix(possibles);
      if (type.seul && j > 4) gr[a.id][j] = '';
      k = cout(sv, type, gr, voisine);
      if (k <= c || alea() < Math.exp((c - k) / T)) { c = k; if (c < bc) { bc = c; best = JSON.parse(JSON.stringify(gr)); } }
      else { gr[a.id][j] = avant; if (b) gr[b.id][j] = avantB; }
    }
  }
  console.log(sv.nom, type.nom, 'coût', Math.round(bc));
  return best;
}
services.forEach(sv => sv.types.forEach((t, i) => {
  if (t.comme) t.besoins = JSON.parse(JSON.stringify(C.parId(sv.types, t.comme).besoins));
  t.grille = chercher(sv, t, t.comme ? sv.types[i - 1].grille : null);
}));

/* ---- 4. Congés : cinq semaines par personne, une seule absente à la fois par métier ---- */
function conges(sv, plan) { Object.keys(plan).forEach(a => plan[a].forEach(l => { const d = J(l); sv.absences.push({ agent: a, du: C.isoDe(d), au: C.isoDe(d + 6), motif: 'conge' }); })); }
conges(aqua, { a1: ['2027-02-22', '2027-05-03', '2027-07-05', '2027-07-12', '2027-10-25'], a2: ['2027-01-25', '2027-04-19', '2027-07-19', '2027-07-26', '2027-11-15'], a3: ['2027-03-01', '2027-05-24', '2027-08-02', '2027-08-09', '2027-12-20'],
  a4: ['2027-02-08', '2027-04-26', '2027-08-16', '2027-08-23', '2027-11-01'], a5: ['2027-01-11', '2027-03-22', '2027-08-30', '2027-09-13', '2027-12-27'], a6: ['2027-03-08', '2027-05-10', '2027-09-06', '2027-09-20', '2027-11-22'],
  a7: ['2027-02-22', '2027-04-19', '2027-08-30', '2027-09-13', '2027-12-20'], a8: ['2027-03-01', '2027-05-24', '2027-09-06', '2027-10-25', '2027-12-27'], a0: ['2027-02-08', '2027-05-03', '2027-07-19', '2027-10-04', '2027-11-08'], a9: ['2027-01-25', '2027-04-26', '2027-09-20', '2027-11-01', '2027-11-22'] });
conges(tour, { j1: ['2027-01-11', '2027-02-22', '2027-04-19', '2027-09-13', '2027-12-20'], j2: ['2027-01-25', '2027-03-01', '2027-05-10', '2027-09-20', '2027-11-08'], j3: ['2027-02-08', '2027-03-15', '2027-04-26', '2027-10-04', '2027-12-27'], j4: ['2027-01-18', '2027-02-15', '2027-05-24', '2027-10-18', '2027-11-22'] });
// périscolaire : les congés se posent surtout quand le service est fermé, où il n'y a aucune heure à retirer
conges(peri, { p1: ['2027-08-02', '2027-08-09', '2027-08-16', '2027-12-20', '2027-12-27'], p2: ['2027-08-02', '2027-08-09', '2027-08-16', '2027-12-20'], p3: ['2027-08-02', '2027-08-09', '2027-08-16', '2027-12-20', '2027-12-27'], p4: ['2027-08-02', '2027-08-09', '2027-08-16', '2027-12-20'],
  p5: ['2027-02-22', '2027-07-12', '2027-08-02', '2027-08-09', '2027-12-20'], p6: ['2027-04-19', '2027-07-19', '2027-08-09', '2027-08-16', '2027-12-27'] });

/* ---- 5. Trous et compteurs : corrections à la main, comme le ferait un responsable ---- */
const auj = J('2027-06-14');
function ecart(sv, a) { return C.compteur(sv, A, a, S, auj).ecart; }
function pose(sv, a, jour, id) { sv.exceptions[a.id + '|' + C.isoDe(jour)] = id; }
function repos(sv, a, l) { let n = 0; for (let j = 0; j < 7; j++) if (C.affectation(sv, A, a, l + j).etat !== 'travail') n++; return n; }
services.forEach(sv => {
  [2, 1].forEach(mini => sem.forEach(s => { for (let tour1 = 0; tour1 < 12; tour1++) {
    const t = C.trousSemaine(sv, A, s.lundi).filter(x => !x.vu); if (!t.length) break;
    let fait = false;
    for (const trou of t) {
      const id = C.creneauPour(sv, A, trou); if (!id) continue;
      const p = C.candidats(sv, A, trou.jour, id, S, auj).filter(c => c.possible && (c.quitte || repos(sv, c.agent, s.lundi) > mini) && (!c.agent.du || c.ecart < 20)).sort((x, y) => x.ecart - y.ecart);
      if (p.length) { pose(sv, p[0].agent, trou.jour, id); fait = true; break; }
    }
    if (!fait) break;
  } }));
  const decalage = { a4: 41, a8: -38, j2: -27, p3: 24 }; // quelques compteurs volontairement à corriger
  sv.agents.forEach(a => {
    const support = sv.creneaux.filter(c => (c.poste === 'ent' || c.poste === 'bur') && a.postes.includes(c.poste))[0];
    let e = ecart(sv, a) - (decalage[a.id] || 0), jours = []; for (let j = J('2027-01-04'); j < J('2027-12-18'); j++) jours.push(j);
    jours = jours.map(j => [alea(), j]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    for (const j of jours) {
      if (Math.abs(e) <= 6) break;
      const f = C.affectation(sv, A, a, j), h = C.heuresCreneau(f.creneau);
      if (e < 0 && support && f.etat === 'repos' && C.jourSemaine(j) < 5 && !C.feries(A)[j] && C.typeDeSemaine(sv, A, j).besoins.length && !(sv.id === 'aqua' && ete(C.lundiDe(j))) && repos(sv, a, C.lundiDe(j)) > 2 && !C.essayer(sv, A, a, j, support.id, S).nouvelles.length) { pose(sv, a, j, support.id); e += C.heuresCreneau(support); }
      else if (e > 0 && f.etat === 'travail' && h <= e + 6) {
        const n = C.trousSemaine(sv, A, C.lundiDe(j)).length, cle = a.id + '|' + C.isoDe(j), av = sv.exceptions[cle];
        pose(sv, a, j, ''); if (C.trousSemaine(sv, A, C.lundiDe(j)).length > n) { if (av === undefined) delete sv.exceptions[cle]; else sv.exceptions[cle] = av; } else e -= h;
      }
    }
  });
  // une correction identique à la semaine type n'en est pas une
  Object.keys(sv.exceptions).forEach(k => { const [id, d] = k.split('|'), j = J(d), m = C.typeDeSemaine(sv, A, j).grille[id][C.jourSemaine(j)] || ''; if (m === sv.exceptions[k]) delete sv.exceptions[k]; });
});

/* ---- 6. La semaine de démonstration : une absence imprévue et un repos trop court ---- */
const L = auj;
aqua.remis = '2026-12-14'; aqua.journal = []; // le planning a été remis à l'équipe : chaque changement est noté
const noter = (avant, le) => { aqua.journal = C.changements(JSON.parse(avant), aqua, A, le); };
const debut = JSON.stringify(aqua);
aqua.absences.push({ agent: 'a3', du: '2027-06-17', au: '2027-06-20', motif: 'absence' }); noter(debut, '2027-06-13');
const soir = aqua.agents.filter(a => { const d = C.affectation(aqua, A, a, L + 6); return a.id !== 'a3' && a.id !== 'a4' && d.etat === 'travail' && d.creneau.poste === 'surv' && C.debutDe(d.creneau) < 10; })[0];
if (soir) { const av = JSON.stringify(aqua); pose(aqua, soir, L + 5, 'soi'); noter(av, '2027-06-08'); console.log('soirée du samedi :', soir.nom); }
const etat = { outil: 'planning-1607', annee: A, nom: 'Communauté de communes fictive', demo: '2027-06-14', services };
services.forEach(sv => { sv.seuils = JSON.parse(JSON.stringify(S)); sv.options = { absence: 'planning', absencePrive: 'moyenne', fractionnement: true }; sv.reels = {}; sv.verifiees = sem.filter(s => s.lundi + 6 < J('2027-06-07')).map(s => C.isoDe(s.lundi)); });
// la semaine passée n'est pas encore vérifiée ; une fermeture a duré une demi-heure de plus
const tard = aqua.agents.map(a => [a, [0, 1, 2, 3, 4].map(j => J('2027-06-07') + j).filter(j => { const f = C.affectation(aqua, A, a, j); return f.etat === 'travail' && f.creneau.id === 'fer'; })[0]]).filter(x => x[1])[0];
if (tard) { aqua.reels[tard[0].id + '|' + C.isoDe(tard[1])] = C.lirePlages('14h-21h'); console.log('fermeture tardive :', tard[0].nom, C.isoDe(tard[1])); }
services.forEach(sv => sv.types.forEach(t => { ['h', 'hSaison', 'hAts', 'comme', 'seul', 'vide'].forEach(k => delete t[k]); }));

services.forEach(sv => {
  console.log('\n' + sv.nom, Object.keys(sv.exceptions).length, 'corrections');
  sv.agents.forEach(a => { const c = C.compteur(sv, A, a, S, auj); console.log(' ', a.nom.padEnd(16), Math.round(c.prevu), '/', c.cible, Math.round(c.ecart), c.etat, 'dim', c.dimanches); });
  const tr = sem.map(s => [s, C.trousSemaine(sv, A, s.lundi).length]).filter(x => x[1]); console.log('  trous :', tr.map(x => C.isoDe(x[0].lundi).slice(5) + ':' + x[1]).join(' '));
  const al = []; sem.forEach(s => sv.agents.forEach(a => C.alertesAgent(sv, A, a, s.lundi, S).forEach(x => al.push(C.isoDe(s.lundi).slice(5) + ' ' + a.nom + ' ' + x.regle)))); console.log('  alertes :', al.join(' ; '));
});
fs.writeFileSync(path.join(__dirname, 'src/coeur/demo.js'), '/* Données fictives, fabriquées par generer-demo.js. Ne pas modifier à la main. */\n(function (r, d) { if (typeof module === \'object\' && module.exports) module.exports = d; else r.DonneesDemo = d; })(typeof self !== \'undefined\' ? self : this, ' + JSON.stringify(etat) + ');\n');
if (process.argv.includes('--trous')) services.forEach(sv => sem.forEach(s => C.trousSemaine(sv, A, s.lundi).forEach(t => {
  const c = C.creneauPour(sv, A, t); console.log(sv.id, C.isoDe(t.jour), C.JOURS[C.jourSemaine(t.jour)], t.poste, C.heure(t.de) + '-' + C.heure(t.a), t.n + '/' + t.mini, c, C.candidats(sv, A, t.jour, c, S, auj).map(x => x.agent.nom + (x.possible ? ' OK' : ':' + x.raisons[0].slice(0, 26))).join(' | '));
})));
