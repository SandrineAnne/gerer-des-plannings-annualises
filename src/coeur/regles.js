/* Planning 1607 — cœur métier.
   Aucun écran, aucun fichier, aucun réseau : seulement les règles de REGLES.md (RG-01 à RG-34).
   Les dates sont des numéros de jour (nombre de jours depuis le 1er janvier 1970, en UTC) :
   ainsi un changement d'heure ne décale jamais un planning. Les heures sont des nombres décimaux (8.5 = 8h30). */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.Coeur = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var PAS = 0.5; // la couverture se contrôle demi-heure par demi-heure

  /* Seuils nationaux de départ : décret n° 2000-815 du 25 août 2000, art. 1 et 3, rendus applicables
     aux agents territoriaux par le décret n° 2001-623. Modifiables dans les réglages.
     La date ci-dessous est lue par l'outil, qui prévient au bout d'un an, et par le robot de fraîcheur. */
  var TEXTES_LUS_LE = '2027-01-01';
  var SEUILS = {
    annuel: 1607, jourMax: 10, amplitude: 12, repos: 11, semaineMax: 48,
    moyenne: 44, moyenneSemaines: 12, reposHebdo: 35, pauseApres: 6, tolerance: 15,
    forfaitAbsence: 7, joursReposPrive: 2, preavis: 0, absenceMax: 31
  };
  /* Statuts. Fonctionnaires et contractuels de droit public ont les mêmes durées, repos et congés
     (décret n° 2001-623 art. 1 ; décret n° 88-145 art. 5). Le droit privé (EPIC, association) suit le code du travail et sa convention. */
  /* RG-34 — La délibération (ou l'accord, en droit privé) qui fixe le temps de travail du service, et les sept points qu'elle fixe ou laisse à décider.
     L'outil ne la lit pas : il met ses propres valeurs en face, et signale celles qui s'écartent de la règle commune sans que le texte le prévoie. */
  var POINTS = [['cycles', 'Cycles et bornes', 'Quels services travaillent à l’année, les heures au plus, les repos, les pauses.'], ['absence', 'Heures d’une absence', 'Les heures prévues ce jour-là, ou un forfait.'], ['conges', 'Période de congés', 'Une période imposée s’écrit, et ne prend pas tous les congés.'],
    ['dimanches', 'Dimanches, fériés, nuits', 'Ce qu’ils donnent en plus, ou rien.'], ['plus', 'Heures en plus', 'Qui les demande, récupérées ou payées.'], ['preavis', 'Préavis d’un changement', 'Combien de jours avant, et en urgence.'], ['sous', 'Durée sous 1 607 heures', 'Seulement pour des contraintes réelles, poste par poste.']];
  function points(service) {
    var d = service.deliberation, p = (d && d.points) || {}, o = service.seuils || SEUILS, publics = service.agents.some(function (a) { return a.statut !== 'prive'; });
    var ecart = { absence: publics && service.options && service.options.absence === 'forfait', sous: o.annuel < 1607 };
    return POINTS.map(function (x) { var e = p[x[0]] || ''; return { cle: x[0], nom: x[1], sens: x[2], etat: e, aVerifier: !!ecart[x[0]] && e !== 'fixe' }; });
  }
  function nommerTexte(d) { return d && d.le ? (d.nature === 'accord' ? 'Accord collectif' : 'Délibération') : ''; }
  var STATUTS = { fonctionnaire: 'Fonctionnaire', contractuel: 'Contractuel public', prive: 'Droit privé' };
  function estPrive(agent) { return agent.statut === 'prive'; }
  function option(service, cle, defaut) { return service.options && service.options[cle] !== undefined ? service.options[cle] : defaut; }

  /* ---------- Dates ---------- */
  var memoIso = {}, memoJour = {}; // conversions gardées en mémoire : l'année entière se recalcule à chaque geste
  function jourDe(iso) {
    if (Object.prototype.hasOwnProperty.call(memoIso, iso)) return memoIso[iso];
    return (memoIso[iso] = convertir(iso));
  }
  function convertir(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return null;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]), d = new Date(t);
    if (d.getUTCMonth() !== +m[2] - 1) return null; // 31 février refusé
    return t / 864e5;
  }
  function dateDe(jour) { return new Date(jour * 864e5); }
  function isoDe(jour) { return memoJour[jour] || (memoJour[jour] = dateDe(jour).toISOString().slice(0, 10)); }
  function jourSemaine(jour) { return (((jour + 3) % 7) + 7) % 7; } // 0 = lundi
  function lundiDe(jour) { return jour - jourSemaine(jour); }
  function anneeDe(jour) { return dateDe(jour).getUTCFullYear(); }
  function numeroSemaine(lundi) { // numéro ISO : la semaine 1 contient le premier jeudi
    var jeudi = lundi + 3;
    return Math.floor((jeudi - jourDe(anneeDe(jeudi) + '-01-01')) / 7) + 1;
  }
  function semainesDe(annee) {
    var debut = lundiDe(jourDe(annee + '-01-01')), fin = lundiDe(jourDe(annee + '-12-31')), r = [];
    for (var l = debut; l <= fin; l += 7) r.push({ i: r.length, lundi: l, num: numeroSemaine(l) });
    return r;
  }
  function paques(a) { // algorithme de Meeus, calendrier grégorien
    var x = a % 19, b = Math.floor(a / 100), c = a % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * x + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((x + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return Date.UTC(a, Math.floor(n / 31) - 1, (n % 31) + 1) / 864e5;
  }
  var memoFeries = {};
  function feries(annee) {
    if (memoFeries[annee]) return memoFeries[annee];
    var p = paques(annee), r = memoFeries[annee] = {};
    [['01-01', 'Jour de l’An'], ['05-01', 'Fête du Travail'], ['05-08', 'Victoire 1945'], ['07-14', 'Fête nationale'],
      ['08-15', 'Assomption'], ['11-01', 'Toussaint'], ['11-11', 'Armistice'], ['12-25', 'Noël']]
      .forEach(function (f) { r[jourDe(annee + '-' + f[0])] = f[1]; });
    r[p + 1] = 'Lundi de Pâques'; r[p + 39] = 'Ascension'; r[p + 50] = 'Lundi de Pentecôte';
    return r;
  }

  /* ---------- Écriture des heures ---------- */
  function heure(h) {
    var m = Math.round(h * 60), e = Math.floor(m / 60), r = m % 60;
    return e + 'h' + (r ? (r < 10 ? '0' : '') + r : '');
  }
  function duree(h) { // 7.5 → « 7 h 30 »
    var s = h < 0 ? '−' : '', m = Math.round(Math.abs(h) * 60), e = Math.floor(m / 60), r = m % 60;
    return s + String(e).replace(/\B(?=(\d{3})+$)/g, '\u202f') + '\u00a0h' + (r ? '\u00a0' + (r < 10 ? '0' : '') + r : '');
  }
  function lirePlages(texte) { // « 8h30-12h / 13h-17h30 » → [[8.5,12],[13,17.5]] ; null si illisible
    var r = [], ok = String(texte || '').trim() !== '';
    String(texte || '').split(/[\/;,]|\bet\b/).forEach(function (bout) {
      var m = /^\s*(\d{1,2})\s*(?:[h:]\s*(\d{2})?)?\s*(?:-|–|à)\s*(\d{1,2})\s*(?:[h:]\s*(\d{2})?)?\s*$/i.exec(bout);
      if (!m) { ok = false; return; }
      r.push([+m[1] + (+(m[2] || 0)) / 60, +m[3] + (+(m[4] || 0)) / 60]);
    });
    r.sort(function (a, b) { return a[0] - b[0]; });
    r.forEach(function (p, i) { if (p[1] <= p[0] || p[1] > 24 || (i && p[0] < r[i - 1][1])) ok = false; });
    return ok ? r : null;
  }
  function ecrirePlages(plages) {
    return plages.map(function (p) { return heure(p[0]) + '-' + heure(p[1]); }).join(' / ');
  }

  /* ---------- Lecture du planning ---------- */
  function parId(liste, id) { for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }
  function heuresCreneau(c) { return c ? c.plages.reduce(function (t, p) { return t + p[1] - p[0]; }, 0) : 0; }
  function debutDe(c) { return c.plages[0][0]; }
  function finDe(c) { return c.plages[c.plages.length - 1][1]; }

  function typeDeSemaine(service, annee, jour) {
    var i = (lundiDe(jour) - lundiDe(jourDe(annee + '-01-01'))) / 7;
    if (i < 0) i = 0; if (i >= service.semaines.length) i = service.semaines.length - 1;
    return parId(service.types, service.semaines[i]) || service.types[0];
  }

  /* RG-01 — Le planning d'un jour vient de la semaine type ; une correction faite sur ce jour l'emporte.
     RG-02 — Congé, absence, jour fermé et dates de contrat passent avant tout créneau. Une absence l'emporte sur un congé posé aux mêmes dates,
     quel que soit l'ordre de saisie : le congé non pris est à reporter (décret n° 85-1250, art. 5-1). Un congé posé pendant une fermeture
     du service reste un congé ; un jour férié fermé n'en est pas un.
     RG-30 — Les heures réellement faites, saisies après coup, remplacent celles du créneau. */
  function affectation(service, annee, agent, jour) {
    var iso = isoDe(jour), cle = agent.id + '|' + iso, type = typeDeSemaine(service, annee, jour);
    var ligne = (type && type.grille[agent.id]) || [], modele = ligne[jourSemaine(jour)] || '';
    var corrige = Object.prototype.hasOwnProperty.call(service.exceptions, cle);
    var id = corrige ? service.exceptions[cle] : modele, creneau = id ? parId(service.creneaux, id) : null;
    var r = { etat: creneau ? 'travail' : 'repos', creneau: creneau, corrige: corrige && id !== modele }, conge = false, absent = false;
    if ((agent.du && jour < jourDe(agent.du)) || (agent.au && jour > jourDe(agent.au))) return { etat: 'hors', creneau: null, corrige: false };
    for (var i = 0; i < service.absences.length; i++) {
      var a = service.absences[i];
      if (a.agent === agent.id && a.du <= iso && a.au >= iso) { if (a.motif === 'conge') conge = true; else absent = true; }
    }
    if (service.fermes.indexOf(iso) >= 0) return conge && !absent && !feries(anneeDe(jour))[jour] ? { etat: 'conge', creneau: creneau, corrige: false } : { etat: 'ferme', creneau: null, corrige: false };
    if (absent) { r.etat = 'absence'; if (conge) r.reporte = true; } else if (conge) r.etat = 'conge';
    if (r.etat === 'travail' && service.reels && Object.prototype.hasOwnProperty.call(service.reels, cle)) { r.prevu = creneau; r.creneau = { id: creneau.id, nom: creneau.nom, poste: creneau.poste, plages: service.reels[cle], pause: creneau.pause }; r.reel = true; }
    return r;
  }
  function travaille(aff) { return aff.etat === 'travail'; }

  /* RG-03 — Les heures comptées dans l'année. Un congé posé ne compte pas : les 1 607 h sont déjà calculées sans les congés.
     Une absence compte pour chaque jour prévu au planning, selon la règle de la collectivité.
     « planning », le réglage de départ : les heures qui étaient prévues ce jour-là.
     « forfait », si la délibération le prévoit : 7 h par jour à temps complet (méthode admise par le Conseil d'État, 4 novembre 2020, n° 426093 ;
     en droit privé, durée hebdomadaire moyenne : Cour de cassation, 3 juin 2026, n° 24-19.545) ;
     à temps partiel, la durée moyenne des journées de la personne au planning de l'année. La décision ne traite pas ce cas ;
     proratiser 7 h par jour pénaliserait une personne à 80 % qui fait quatre journées entières.
     Droit privé : la durée moyenne, sauf accord plus favorable (Cour de cassation, 3 juin 2026, n° 24-19.545). */
  function regleAbsence(service, agent) { return estPrive(agent) ? option(service, 'absencePrive', 'moyenne') : option(service, 'absence', 'planning'); }
  function journeeMoyenne(service, annee, agent) {
    var plein = (service.seuils && service.seuils.forfaitAbsence) || SEUILS.forfaitAbsence;
    if (agent.quotite >= 100) return plein;
    var n = 0, t = 0, fin = jourDe(annee + '-12-31');
    for (var j = jourDe(annee + '-01-01'); j <= fin; j++) { var a = affectation(service, annee, agent, j); if (a.creneau && a.etat !== 'conge') { n++; t += heuresCreneau(a.creneau); } }
    return n ? Math.round(t / n * 10) / 10 : plein * agent.quotite / 100;
  }
  function heuresComptees(aff, service, agent, annee) {
    if (aff.etat === 'travail') return heuresCreneau(aff.creneau);
    if (aff.etat !== 'absence' || !aff.creneau) return 0;
    if (regleAbsence(service, agent) === 'planning') return heuresCreneau(aff.creneau);
    return journeeMoyenne(service, annee, agent);
  }
  /* RG-19 — Heures de nuit : 22 h à 7 h pour les agents publics (décret n° 2002-60, art. 4),
     21 h à 6 h pour la convention des organismes de tourisme (art. 14). L'outil les compte ; le taux de récupération se décide ailleurs. */
  function heuresNuit(c, prive) {
    var soir = prive ? 21 : 22, matin = prive ? 6 : 7;
    return c.plages.reduce(function (t, p) { return t + Math.max(0, p[1] - Math.max(p[0], soir)) + Math.max(0, Math.min(p[1], matin) - p[0]); }, 0);
  }

  /* RG-04 — Heures à faire dans l'année = base annuelle × temps de travail × part de l'année sous contrat. */
  function cibleCalculee(agent, annee, base) {
    return Math.round(base * (agent.quotite / 100) * partDeLAnnee(agent, annee) * 10) / 10;
  }
  function cibleDe(agent, annee, base) { return typeof agent.cible === 'number' ? agent.cible : cibleCalculee(agent, annee, base); }

  function heuresSemaine(service, annee, agent, lundi, effectif) {
    var t = 0;
    for (var j = 0; j < 7; j++) {
      var a = affectation(service, annee, agent, lundi + j);
      t += effectif ? (travaille(a) ? heuresCreneau(a.creneau) : 0) : heuresComptees(a, service, agent, annee);
    }
    return t;
  }

  /* RG-18 — Jours de fractionnement (agents publics) : 5 à 7 jours de congé pris hors du 1er mai au 31 octobre donnent 1 jour, 8 ou plus en donnent 2
     (décret n° 85-1250, art. 1). Les seuils ne dépendent pas du temps de travail. Un tel jour vaut un jour de congé ordinaire : il retire des heures à faire
     la durée moyenne des journées de la personne, et non 7 h (Conseil d'État, 4 décembre 2023, n° 457244). */
  function joursFractionnement(horsPeriode) { return horsPeriode >= 8 ? 2 : horsPeriode >= 5 ? 1 : 0; }

  /* RG-29 — Les droits à congé : cinq fois le nombre de jours travaillés par semaine, selon la part de l'année sous contrat, arrondis au demi-jour supérieur
     (décret n° 85-1250, art. 1 et 2). Le nombre de jours par semaine est une moyenne, sur les semaines où la personne travaille. Une valeur saisie l'emporte. */
  function joursParSemaine(service, annee, agent) {
    var d1 = jourDe(annee + '-01-01'), d2 = jourDe(annee + '-12-31'), n = 0, t = 0;
    semainesDe(annee).forEach(function (s) {
      if (s.lundi + 6 < Math.max(d1, agent.du ? jourDe(agent.du) : d1) || s.lundi > Math.min(d2, agent.au ? jourDe(agent.au) : d2)) return;
      var ty = parId(service.types, service.semaines[s.i]) || service.types[0], k = ((ty && ty.grille[agent.id]) || []).filter(Boolean).length; if (k) { n++; t += k; }
    });
    return n ? t / n : 0;
  }
  function partDeLAnnee(agent, annee) {
    var d1 = jourDe(annee + '-01-01'), d2 = jourDe(annee + '-12-31');
    var du = Math.max(d1, agent.du ? jourDe(agent.du) : d1), au = Math.min(d2, agent.au ? jourDe(agent.au) : d2);
    return Math.max(0, (au - du + 1) / (d2 - d1 + 1));
  }
  function droitsConges(service, annee, agent) {
    if (typeof agent.conges === 'number') return agent.conges;
    return Math.ceil(10 * joursParSemaine(service, annee, agent) * partDeLAnnee(agent, annee) - 1e-6) / 2;
  }

  /* RG-05 — Compteur : au planning sur l'année, au planning jusqu'à hier, dont vérifié par le service (RG-30), écart avec les heures à faire.
     Des heures en trop qui viennent de congés pas encore posés sont signalées comme telles : elles ne sont pas des heures supplémentaires
     (Conseil d'État, 29 octobre 2026, n° 503170). Un congé peut aussi se poser sur une semaine sans travail : il ne retire alors aucune heure,
     c'est pourquoi un planning équilibré avec des congés à poser reste dit équilibré. */
  function compteur(service, annee, agent, seuils, aujourdhui) {
    var d1 = jourDe(annee + '-01-01'), d2 = jourDe(annee + '-12-31'), prevu = 0, passe = 0, verifie = 0, we = 0, fer = feries(annee), nbFer = 0, mois = [], conges = 0, congesHors = 0, reportes = 0, hDim = 0, hFer = 0, hNuit = 0, nT = 0, hT = 0, nA = 0, hA = 0, nJ = 0, hJ = 0, nR = 0;
    var verifiees = {}, parSemaine = joursParSemaine(service, annee, agent), vides = 0, lundi = null, k;
    (service.verifiees || []).forEach(function (x) { verifiees[jourDe(x)] = 1; });
    for (k = 0; k < 12; k++) mois.push(0);
    for (var j = d1; j <= d2; j++) {
      var a = affectation(service, annee, agent, j), h = heuresComptees(a, service, agent, annee), m = dateDe(j).getUTCMonth(), l = lundiDe(j), compte = false;
      if (l !== lundi) { lundi = l; vides = 0; }
      prevu += h; if (j < aujourdhui) { passe += h; if (verifiees[l]) verifie += h; }
      mois[m] += h;
      if (a.creneau && a.etat !== 'conge') { nJ++; hJ += heuresCreneau(a.creneau); }
      if (a.etat === 'absence' && a.creneau) { nA++; hA += h; }
      if (a.etat === 'conge' || a.reporte) {
        if (a.creneau) compte = true;
        else if (jourSemaine(j) < 5 && vides < Math.round(parSemaine) && semaineVide(service, annee, agent, j)) { vides++; compte = true; } // congé posé sur une semaine sans travail : au plus les jours d'une semaine habituelle
      }
      if (compte && a.reporte) reportes++; else if (compte) { conges++; if (m < 4 || m > 9) congesHors++; }
      if (travaille(a)) { nT++; hT += h; if (a.reel) nR++; hNuit += heuresNuit(a.creneau, estPrive(agent)); if (jourSemaine(j) === 6) { we++; hDim += h; } if (fer[j]) { nbFer++; hFer += h; } }
    }
    var valeurJour = Math.round((nJ ? hJ / nJ : SEUILS.forfaitAbsence * agent.quotite / 100) * 60) / 60; // à la minute : le calcul se refait à la calculette
    var fract = !estPrive(agent) && option(service, 'fractionnement', true) ? joursFractionnement(congesHors) : 0;
    var cible = cibleDe(agent, annee, seuils.annuel); if (typeof agent.cible !== 'number') cible = Math.round((cible - fract * valeurJour) * 60) / 60;
    var droits = droitsConges(service, annee, agent) + fract, aPoser = nJ ? Math.max(0, droits - conges) : 0;
    var ecart = Math.round((prevu - cible) * 100) / 100, partConges = Math.round(Math.max(0, Math.min(ecart, aPoser * valeurJour)) * 100) / 100, net = Math.round((ecart - partConges) * 100) / 100;
    return {
      prevu: prevu, passe: passe, verifie: verifie, cible: cible, ecart: ecart, partConges: partConges, net: net, mois: mois, dimanches: we, feries: nbFer, joursReels: nR,
      joursTravail: nT, heuresTravail: hT, joursAbsence: nA, heuresAbsence: hA, conges: conges, congesHors: congesHors, droitsConges: droits, congesAPoser: aPoser, congesReportes: reportes, valeurJour: valeurJour, fractionnement: fract,
      heuresDimanche: hDim, heuresFeries: hFer, heuresNuit: hNuit,
      etat: net > seuils.tolerance ? 'trop' : ecart > seuils.tolerance ? 'conges' : ecart < -seuils.tolerance ? 'manque' : 'ok'
    };
  }
  function semaineVide(service, annee, agent, jour) { var ty = typeDeSemaine(service, annee, jour); return !((ty && ty.grille[agent.id]) || []).some(Boolean); }

  /* RG-20 — Le compteur s'explique ligne par ligne, comme une fiche de paie : les lignes s'additionnent et retombent sur le total affiché.
     « faire » : d'où viennent les heures à faire ; « compte » : ce que le planning contient. */
  function explication(service, annee, agent, seuils, aujourdhui) {
    var k = compteur(service, annee, agent, seuils, aujourdhui), faire = [], compte = [], d1 = jourDe(annee + '-01-01'), d2 = jourDe(annee + '-12-31');
    if (typeof agent.cible === 'number') faire.push({ cle: 'fixe', texte: 'Valeur fixée par le service', valeur: agent.cible, note: 'Saisie à la main : elle remplace le calcul automatique.' });
    else {
      var base = seuils.annuel, plein = base * agent.quotite / 100, contrat = cibleCalculee(agent, annee, base);
      faire.push({ cle: 'base', texte: 'Une année à temps complet', valeur: base, note: base === 1607 ? 'Durée légale. Les congés, les jours fériés et les week-ends en sont déjà retirés.' : 'Durée fixée pour ce service.' });
      if (agent.quotite < 100) faire.push({ cle: 'quotite', texte: 'Temps de travail de ' + String(agent.quotite).replace('.', ',') + ' %', valeur: plein - base, note: null });
      if (agent.du || agent.au) {
        var du = Math.max(d1, agent.du ? jourDe(agent.du) : d1), au = Math.min(d2, agent.au ? jourDe(agent.au) : d2), n = Math.max(0, au - du + 1);
        faire.push({ cle: 'contrat', texte: 'Contrat de ' + n + ' jours sur ' + (d2 - d1 + 1), valeur: contrat - plein, note: null });
      }
      if (k.fractionnement) faire.push({ cle: 'fractionnement', texte: k.fractionnement + (k.fractionnement > 1 ? ' jours' : ' jour') + ' de fractionnement', valeur: k.cible - contrat, note: k.congesHors + ' jours de congé sont pris hors de la période du 1er mai au 31 octobre : cela donne droit à ' + (k.fractionnement > 1 ? '2 jours' : '1 jour') + ' de congé de plus. Un jour vaut ' + duree(k.valeurJour) + ', la durée moyenne des journées de cette personne.' });
      var somme = faire.reduce(function (t, l) { return t + l.valeur; }, 0); faire[faire.length - 1].valeur += k.cible - somme; // arrondi au dixième d'heure
    }
    compte.push({ cle: 'travail', texte: k.joursTravail + (k.joursTravail > 1 ? ' jours' : ' jour') + ' de travail', valeur: k.heuresTravail, note: null });
    if (k.joursAbsence) compte.push({ cle: 'absence', texte: k.joursAbsence + (k.joursAbsence > 1 ? ' jours' : ' jour') + ' d’absence', valeur: k.heuresAbsence, note: regleAbsence(service, agent) === 'planning' ? 'Chaque jour compte pour les heures qui étaient prévues.' : 'Chaque jour prévu au planning compte ' + duree(journeeMoyenne(service, annee, agent)) + ', que la journée prévue soit longue ou courte.' });
    if (k.conges) compte.push({ cle: 'conge', texte: k.conges + (k.conges > 1 ? ' jours' : ' jour') + ' de congé', valeur: 0, note: 'Ils ne comptent pas ici, car ils sont déjà retirés des heures à faire.' });
    return { compteur: k, faire: faire, compte: compte };
  }

  function nombre(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }

  /* RG-21 — Les règles de repos et de durée, contrôlées sur toute l'année pour une personne, avec les jours à revoir. */
  function controles(service, annee, agent, seuils) {
    var l = [
      { regle: 'RG-09', texte: duree(seuils.repos) + ' de repos entre deux journées' }, { regle: 'RG-11', texte: duree(seuils.reposHebdo) + ' de repos de suite chaque semaine' },
      { regle: 'RG-06', texte: duree(seuils.jourMax) + ' de travail par jour au plus' }, { regle: 'RG-07', texte: 'Journée étalée sur ' + duree(estPrive(agent) ? 24 - seuils.repos : seuils.amplitude) + ' au plus' },
      { regle: 'RG-08', texte: 'Pause de 20 minutes à partir de ' + duree(seuils.pauseApres) + ' d’affilée' }, { regle: 'RG-10', texte: duree(seuils.semaineMax) + ' par semaine au plus' },
      { regle: 'RG-12', texte: duree(seuils.moyenne) + ' par semaine en moyenne sur ' + seuils.moyenneSemaines + ' semaines' }];
    if (estPrive(agent) && seuils.joursReposPrive > 1) l.push({ regle: 'RG-17', texte: '2 jours de repos de suite chaque semaine' });
    l.forEach(function (x) { x.aRevoir = []; });
    /* RG-31 — Agents publics : pas plus de 31 jours de suite sans revenir au travail, pour congé (décret n° 85-1250, art. 4). */
    if (!estPrive(agent) && seuils.absenceMax) l.push({ regle: 'RG-31', texte: seuils.absenceMax + ' jours de suite au plus en congé', aRevoir: congesLongs(service, annee, agent, seuils.absenceMax) });
    var delai = preavisDe(agent, seuils);
    if (service.remis && delai) l.push({ regle: 'RG-32', texte: delai + ' jours de préavis avant un changement', aRevoir: (service.journal || []).filter(function (x) { return x.agent === agent.id && typeof x.preavis === 'number' && x.preavis < delai; }).map(function (x) { return { jour: jourDe(x.du), lundi: lundiDe(jourDe(x.du)), texte: 'noté ' + x.preavis + ' jours avant' }; }) });
    semainesDe(annee).forEach(function (s) { alertesAgent(service, annee, agent, s.lundi, seuils).forEach(function (al) { l.forEach(function (x) { if (x.regle === al.regle) x.aRevoir.push({ jour: al.jour, lundi: s.lundi, texte: al.texte }); }); }); });
    return l;
  }

  /* RG-32 — Une fois le planning remis, un changement d'horaire s'annonce à l'avance. Agents publics : aucun délai national ; le Conseil d'État a admis
     7 jours, 4 en cas d'urgence (21 juin 2021, n° 437768) ; rien n'est contrôlé tant que le service n'a pas saisi son délai. Droit privé : 7 jours,
     sauf accord (code du travail, L3121-47). */
  function preavisDe(agent, seuils) { return seuils.preavis || (estPrive(agent) ? 7 : 0); }

  /* Les congés qui se suivent, week-ends et jours fermés compris : au-delà de trois jours de coupure, la personne est revenue ou sur une période sans travail. */
  function congesLongs(service, annee, agent, max) {
    var r = [], debut = null, dernier = null, d2 = jourDe(annee + '-12-31');
    function clore() { if (debut !== null && dernier - debut + 1 > max) r.push({ jour: debut, lundi: lundiDe(debut), texte: (dernier - debut + 1) + ' jours de suite' }); debut = dernier = null; }
    for (var j = jourDe(annee + '-01-01'); j <= d2; j++) {
      var e = affectation(service, annee, agent, j).etat;
      if (e === 'conge') { if (debut === null) debut = j; dernier = j; } else if (debut !== null && (e === 'travail' || e === 'absence' || e === 'hors' || j - dernier > 3)) clore();
    }
    clore(); return r;
  }

  /* RG-22 — Un code court et unique par créneau, pour lire une année entière d'un coup d'œil. C et A restent réservés au congé et à l'absence. */
  function codes(service) {
    var pris = { C: 1, A: 1 }, r = {};
    service.creneaux.forEach(function (c) {
      var mots = c.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean), propositions = [];
      if (mots.length > 1) propositions.push(mots[0][0] + mots[1][0]);
      if (mots.length) propositions.push(mots[0][0], mots[0].slice(0, 2));
      for (var i = 1; i < 100; i++) propositions.push((mots.length ? mots[0][0] : 'H') + i);
      for (i = 0; i < propositions.length; i++) if (!pris[propositions[i]]) { pris[propositions[i]] = 1; r[c.id] = propositions[i]; break; }
    });
    return r;
  }

  /* RG-23 — Une fois le planning remis à l'équipe, chaque changement est noté : quel jour, avant, après, noté quand.
     Des changements du même jour sur la même date se résument à leur effet final ; un grand remaniement tient en une ligne. */
  function decrire(a) { return a.etat === 'travail' ? (a.reel ? 'Heures faites : ' + ecrirePlages(a.creneau.plages) : a.creneau.nom + ', ' + ecrirePlages(a.creneau.plages)) : { repos: 'Repos', conge: 'Congé', absence: 'Absence', ferme: 'Fermé', hors: 'Hors contrat' }[a.etat]; }
  function empreinte(a) { return a.etat + (a.etat === 'travail' ? ecrirePlages(a.creneau.plages) + a.creneau.poste : ''); }
  /* Le préavis concerne un horaire changé par le service, pas le congé ou l'absence de la personne, ni des heures relevées après coup. */
  function annonce(x, y) { var h = { travail: 1, repos: 1 }; return !!(h[x.etat] && h[y.etat] && !y.reel && !x.reel); }
  function changements(avant, apres, annee, le) {
    var d1 = jourDe(annee + '-01-01'), d2 = jourDe(annee + '-12-31'), journal = (apres.journal || []).slice();
    apres.agents.forEach(function (agent) {
      var ancien = parId(avant.agents, agent.id), l = []; if (!ancien) return;
      for (var j = d1; j <= d2; j++) {
        var x = affectation(avant, annee, ancien, j), y = affectation(apres, annee, agent, j); if (empreinte(x) === empreinte(y)) continue;
        var d = l[l.length - 1], tx = decrire(x), ty = decrire(y);
        if (d && d.au === isoDe(j - 1) && d.avant === tx && d.apres === ty) d.au = isoDe(j); else { l.push(d = { le: le, agent: agent.id, du: isoDe(j), au: isoDe(j), avant: tx, apres: ty }); if (annonce(x, y) && j >= jourDe(le)) d.preavis = j - jourDe(le); }
      }
      if (l.length > 12) { var avertis = l.filter(function (n) { return typeof n.preavis === 'number'; }).map(function (n) { return n.preavis; }); l = [{ le: le, agent: agent.id, du: l[0].du, au: l[l.length - 1].au, avant: '', apres: 'Planning remanié sur ' + l.length + ' périodes' }]; if (avertis.length) l[0].preavis = Math.min.apply(null, avertis); }
      l.forEach(function (n) {
        for (var i = 0; i < journal.length; i++) {
          var o = journal[i]; if (o.le !== le || o.agent !== n.agent || o.du !== n.du || o.au !== n.au || !n.avant || !o.avant) continue;
          n.avant = o.avant; journal.splice(i, 1); break;
        }
        if (n.avant !== n.apres) journal.push(n);
      });
    });
    return journal.slice(-600);
  }

  /* RG-24 — Une liste copiée depuis un tableur : une personne par ligne, le temps de travail dans une autre colonne s'il existe. */
  function lireEquipe(texte) {
    return String(texte || '').split(/\r?\n/).map(function (ligne) {
      var cases = ligne.split(/\t|;/).map(function (x) { return x.trim(); }), nom = cases[0].slice(0, 60), q = 100;
      cases.slice(1).forEach(function (x) { var m = /^(\d{1,3}(?:[.,]\d+)?)\s*%?$/.exec(x), v = m ? parseFloat(m[1].replace(',', '.')) : 0; if (/^0[.,]\d+$/.test(x)) v = Math.round(v * 100); if (v >= 1 && v <= 100) q = v; });
      return { nom: nom, quotite: q };
    }).filter(function (x) { return x.nom && !/^(nom|noms|pr[ée]nom|agent|agents|personne|salari[ée]s?)$/i.test(x.nom); }).slice(0, 200);
  }

  /* RG-27 — Un agent peut rester sans nom : « Agent 13 » suit « Agent 12 », pour essayer l'outil sans donnée de personne. */
  function prochainNom(agents) {
    var n = 0; agents.forEach(function (a) { var m = /^Agent (\d{1,4})\b/i.exec(a.nom || ''); if (m) n = Math.max(n, +m[1]); });
    return 'Agent ' + (n + 1);
  }

  /* RG-28 — Un prénom ou un numéro, jamais de nom de famille. Plusieurs mots : l'outil le signale et propose de n'en garder qu'un. */
  function mots(nom) { return String(nom || '').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/).filter(Boolean); }
  function nomDeFamille(nom) { var m = mots(nom); return m.length > 1 && !/^agent$/i.test(m[0]) && !m.slice(1).every(function (x) { return /^\d+$/.test(x); }); }
  function prenomSeul(nom, dernier) {
    if (!nomDeFamille(nom)) return nom;
    var m = mots(nom), minuscules = m.filter(function (x) { return x !== x.toUpperCase(); }), l = minuscules.length && minuscules.length < m.length ? minuscules : m; // « DUPONT Marie » : le nom est en capitales
    return l[dernier && l === m ? l.length - 1 : 0];
  }
  /* Deux personnes du même prénom : « Marie » puis « Marie 2 ». */
  function nomUnique(nom, agents) { var pris = {}, n = 2, r = nom; agents.forEach(function (a) { pris[String(a.nom).toLowerCase()] = 1; }); while (pris[r.toLowerCase()]) r = nom + ' ' + n++; return r; }

  /* RG-25 — Pourquoi il manque quelqu'un : les personnes en congé ou absentes qui tenaient ce poste à ces heures. */
  function causes(service, annee, trou) {
    return service.agents.map(function (ag) { var a = affectation(service, annee, ag, trou.jour); return { agent: ag, etat: a.etat, creneau: a.creneau }; }).filter(function (x) {
      return (x.etat === 'absence' || x.etat === 'conge') && x.creneau && x.creneau.poste === trou.poste && x.creneau.plages.some(function (p) { return p[0] < trou.a && p[1] > trou.de; });
    });
  }

  /* ---------- Contrôle du temps de travail ---------- */
  /* RG-06 à RG-10 : durée du jour, amplitude, pause, repos quotidien, durée et repos de la semaine. */
  function alertesAgent(service, annee, agent, lundi, seuils) {
    var r = [], total = 0, avant = affectation(service, annee, agent, lundi - 1);
    var precedent = travaille(avant) ? { jour: lundi - 1, c: avant.creneau } : null;
    for (var j = 0; j < 7; j++) {
      var jour = lundi + j, a = affectation(service, annee, agent, jour);
      if (!travaille(a)) { if (precedent && precedent.jour < jour) precedent = null; continue; }
      var c = a.creneau, h = heuresCreneau(c); total += h;
      if (h > seuils.jourMax) r.push({ regle: 'RG-06', jour: jour, texte: duree(h) + ' de travail dans la journée, maximum ' + duree(seuils.jourMax) });
      var etendue = estPrive(agent) ? 24 - seuils.repos : seuils.amplitude; // droit privé : pas de règle des 12 h, l'étendue se déduit du repos de 11 h
      if (finDe(c) - debutDe(c) > etendue) r.push({ regle: 'RG-07', jour: jour, texte: 'journée étalée sur ' + duree(finDe(c) - debutDe(c)) + ', maximum ' + duree(etendue) });
      if (!c.pause && plusLongueSuite(c) >= seuils.pauseApres) r.push({ regle: 'RG-08', jour: jour, texte: duree(seuils.pauseApres) + ' ou plus d’affilée sans pause de 20 minutes' });
      if (precedent && precedent.jour === jour - 1) {
        var repos = 24 - finDe(precedent.c) + debutDe(c);
        if (repos < seuils.repos) r.push({ regle: 'RG-09', jour: jour, texte: 'seulement ' + duree(repos) + ' de repos depuis la veille, minimum ' + duree(seuils.repos) });
      }
      precedent = { jour: jour, c: c };
    }
    if (total > seuils.semaineMax) r.push({ regle: 'RG-10', jour: null, texte: duree(total) + ' dans la semaine, maximum ' + duree(seuils.semaineMax) });
    if (total > 0 && !reposHebdoAtteint(service, annee, agent, lundi, seuils)) r.push({ regle: 'RG-11', jour: null, texte: 'pas de repos continu de ' + duree(seuils.reposHebdo) + ' dans la semaine' });
    if (total > 0 && estPrive(agent) && seuils.joursReposPrive > 1 && !deuxJoursDeSuite(service, annee, agent, lundi)) r.push({ regle: 'RG-17', jour: null, texte: 'pas de repos de 2 jours consécutifs (convention des organismes de tourisme, sauf accord de modulation)' });
    if (total > 0) {
      var n = seuils.moyenneSemaines, moy = moyenneGlissante(service, annee, agent, lundi, n);
      if (moy > seuils.moyenne) r.push({ regle: 'RG-12', jour: null, texte: duree(moy) + ' en moyenne sur ' + n + ' semaines, maximum ' + duree(seuils.moyenne) });
    }
    return r;
  }
  /* RG-08 — Une coupure de moins de 20 minutes n'est pas une pause : les deux plages se suivent. */
  function plusLongueSuite(c) {
    var max = 0, suite = 0, fin = null;
    c.plages.forEach(function (p) { suite = fin !== null && p[0] - fin < 1 / 3 - 1e-9 ? suite + p[1] - p[0] : p[1] - p[0]; fin = p[1]; max = Math.max(max, suite); });
    return max;
  }
  /* RG-12 — Une semaine entière de congé ou d'absence ne fait pas baisser la moyenne : elle est sautée et la période remonte plus loin
     (directive 2003/88/CE, art. 16 b : les congés annuels et les congés de maladie sont neutres pour le calcul de la moyenne). */
  function moyenneGlissante(service, annee, agent, lundi, n) {
    var total = 0, vues = 0;
    for (var s = 0; vues < n && s < 3 * n; s++) {
      var l = lundi - 7 * s, h = heuresSemaine(service, annee, agent, l, true), absent = false;
      if (!h) for (var j = 0; j < 7; j++) { var e = affectation(service, annee, agent, l + j).etat; if (e === 'conge' || e === 'absence') absent = true; }
      if (h || !absent) { total += h; vues++; }
    }
    return total / n;
  }
  function deuxJoursDeSuite(service, annee, agent, lundi) {
    for (var j = -1; j < 7; j++) if (!travaille(affectation(service, annee, agent, lundi + j)) && !travaille(affectation(service, annee, agent, lundi + j + 1))) return true;
    return false;
  }
  /* RG-11 — Un repos à cheval sur deux semaines compte pour une semaine s'il y dure au moins 24 h. */
  function reposHebdoAtteint(service, annee, agent, lundi, seuils) {
    var bornes = [], j;
    for (j = -7; j < 14; j++) {
      var a = affectation(service, annee, agent, lundi + j);
      if (travaille(a)) bornes.push([j * 24 + debutDe(a.creneau), j * 24 + finDe(a.creneau)]);
    }
    bornes.unshift([-1e4, -168]); bornes.push([336, 1e4]);
    for (j = 1; j < bornes.length; j++) {
      var d = bornes[j - 1][1], f = bornes[j][0];
      if (f - d >= seuils.reposHebdo && Math.min(f, 168) - Math.max(d, 0) >= 24) return true;
    }
    return false;
  }

  /* ---------- Couverture ---------- */
  /* RG-13 — À chaque demi-heure, le nombre de présents habilités au poste doit atteindre le minimum fixé. */
  function couverture(service, annee, jour) {
    if (service.fermes.indexOf(isoDe(jour)) >= 0) return [];
    var type = typeDeSemaine(service, annee, jour);
    return couvertureType(service, type, jourSemaine(jour), service.agents.map(function (ag) {
      var a = affectation(service, annee, ag, jour); return travaille(a) ? a.creneau : null;
    }));
  }
  function couvertureType(service, type, js, creneaux) {
    var r = [];
    service.postes.forEach(function (poste) {
      var besoins = type.besoins.filter(function (b) { return b.poste === poste.id && b.jours.indexOf(js) >= 0 && b.mini > 0; });
      if (!besoins.length) return;
      var de = Math.min.apply(null, besoins.map(function (b) { return b.de; })), a = Math.max.apply(null, besoins.map(function (b) { return b.a; }));
      var pas = [], trous = [], t = null;
      for (var h = de; h < a - 1e-9; h += PAS) {
        var mini = 0; besoins.forEach(function (b) { if (h >= b.de && h < b.a) mini = Math.max(mini, b.mini); });
        var n = creneaux.filter(function (c) { return c && c.poste === poste.id && c.plages.some(function (p) { return p[0] <= h + 1e-9 && p[1] >= h + PAS - 1e-9; }); }).length;
        pas.push({ h: h, n: n, mini: mini });
        if (n < mini) {
          if (t && t.a === h && t.manque === mini - n) t.a = h + PAS;
          else { t = { poste: poste.id, de: h, a: h + PAS, manque: mini - n, n: n, mini: mini }; trous.push(t); }
        }
      }
      r.push({ poste: poste.id, de: de, a: a, pas: pas, trous: trous });
    });
    return r;
  }
  /* Pour juger une semaine type, on ne compte que les personnes sous contrat toutes les semaines où elle s'applique. */
  function presentSurType(service, annee, agent, idType) {
    if (!agent.du && !agent.au) return true;
    var l0 = lundiDe(jourDe(annee + '-01-01'));
    return service.semaines.every(function (t, i) {
      return t !== idType || ((!agent.du || jourDe(agent.du) <= l0 + 7 * i) && (!agent.au || jourDe(agent.au) >= l0 + 7 * i + 6));
    });
  }
  function trousSemaine(service, annee, lundi) {
    var r = [];
    for (var j = 0; j < 7; j++) if (anneeDe(lundi + j) === annee) couverture(service, annee, lundi + j).forEach(function (c) {
      c.trous.forEach(function (t) { r.push({ jour: lundi + j, poste: t.poste, de: t.de, a: t.a, manque: t.manque, n: t.n, mini: t.mini }); });
    });
    return r;
  }

  /* ---------- Remplacement ---------- */
  /* RG-14 — Pour un créneau à pourvoir, chaque personne habilitée est essayée : possible, ou écartée avec la raison.
     Une personne déjà présente sur un poste sans besoin ce jour-là (bureau, entretien) peut être basculée.
     L'ordre est alphabétique : l'outil ne classe pas les personnes, le responsable choisit. */
  /* Les alertes que ce créneau ferait naître : celles du planning avec le créneau, moins celles du même planning avec un repos ce jour-là. */
  function essayer(service, annee, agent, jour, idCreneau, seuils) {
    var avec = avecCorrection(service, agent, jour, idCreneau), sans = avecCorrection(service, agent, jour, ''), lundi = lundiDe(jour), nouvelles = [];
    [lundi - 7, lundi, lundi + 7].forEach(function (l) { // le repos hebdomadaire peut être à cheval sur deux semaines
      var avant = alertesAgent(sans, annee, agent, l, seuils).map(function (x) { return x.regle + x.jour; });
      alertesAgent(avec, annee, agent, l, seuils).forEach(function (x) { if (avant.indexOf(x.regle + x.jour) < 0) nouvelles.push(x); });
    });
    return { nouvelles: nouvelles, heures: heuresSemaine(avec, annee, agent, lundi, true) };
  }
  function avecCorrection(service, agent, jour, idCreneau) {
    var copie = {}, k;
    for (k in service) if (Object.prototype.hasOwnProperty.call(service, k)) copie[k] = service[k];
    copie.exceptions = {}; for (k in service.exceptions) copie.exceptions[k] = service.exceptions[k];
    copie.exceptions[agent.id + '|' + isoDe(jour)] = idCreneau;
    if (service.reels) { copie.reels = {}; for (k in service.reels) if (k !== agent.id + '|' + isoDe(jour)) copie.reels[k] = service.reels[k]; }
    return copie;
  }
  function besoinCeJour(service, annee, jour, poste) {
    return typeDeSemaine(service, annee, jour).besoins.some(function (b) { return b.poste === poste && b.mini > 0 && b.jours.indexOf(jourSemaine(jour)) >= 0; });
  }
  function candidats(service, annee, jour, idCreneau, seuils, aujourdhui) {
    var c = parId(service.creneaux, idCreneau); if (!c) return [];
    return service.agents.filter(function (ag) { return ag.postes.indexOf(c.poste) >= 0; }).map(function (ag) {
      var a = affectation(service, annee, ag, jour), cpt = compteur(service, annee, ag, seuils, aujourdhui);
      var r = { agent: ag, possible: false, raisons: [], ecart: cpt.net, heures: null, quitte: null };
      var libre = a.etat === 'repos' || (a.etat === 'travail' && a.creneau.poste !== c.poste && !besoinCeJour(service, annee, jour, a.creneau.poste));
      if (a.etat === 'hors') r.raisons.push('hors contrat à cette date');
      else if (a.etat === 'conge') r.raisons.push('en congé');
      else if (a.etat === 'absence') r.raisons.push('absence déjà notée');
      else if (!libre) r.raisons.push('travaille déjà ce jour-là (' + ecrirePlages(a.creneau.plages) + ')');
      else {
        if (a.creneau) r.quitte = a.creneau;
        var e = essayer(service, annee, ag, jour, idCreneau, seuils);
        r.heures = e.heures; r.raisons = e.nouvelles.map(function (x) { return x.texte; }); r.possible = !r.raisons.length;
      }
      return r;
    }).sort(function (x, y) { return (x.possible === y.possible) ? x.agent.nom.localeCompare(y.agent.nom, 'fr', { numeric: true }) : x.possible ? -1 : 1; });
  }
  /* Le créneau proposé pour combler un trou : celui de la personne absente s'il y en a une, sinon celui qui couvre le mieux le trou. */
  function creneauPour(service, annee, trou) {
    var absents = [], best = null, score = -1e9;
    service.agents.forEach(function (ag) {
      var a = affectation(service, annee, ag, trou.jour);
      if ((a.etat === 'absence' || a.etat === 'conge') && a.creneau && a.creneau.poste === trou.poste) absents.push(a.creneau.id);
    });
    service.creneaux.forEach(function (c) {
      if (c.poste !== trou.poste) return;
      var couvre = c.plages.reduce(function (t, p) { return t + Math.max(0, Math.min(p[1], trou.a) - Math.max(p[0], trou.de)); }, 0);
      if (!couvre) return;
      var s = couvre * 10 - heuresCreneau(c) + (absents.indexOf(c.id) >= 0 ? 3 : 0);
      if (s > score) { score = s; best = c.id; }
    });
    return best;
  }

  return {
    JOURS: JOURS, MOIS: MOIS, POINTS: POINTS, points: points, nommerTexte: nommerTexte, SEUILS: SEUILS, TEXTES_LUS_LE: TEXTES_LUS_LE, STATUTS: STATUTS, option: option, joursFractionnement: joursFractionnement, droitsConges: droitsConges, joursParSemaine: joursParSemaine, annonce: annonce, preavisDe: preavisDe, regleAbsence: regleAbsence, nombre: nombre, heuresNuit: heuresNuit, journeeMoyenne: journeeMoyenne, PAS: PAS,
    jourDe: jourDe, isoDe: isoDe, dateDe: dateDe, jourSemaine: jourSemaine, lundiDe: lundiDe, anneeDe: anneeDe, semainesDe: semainesDe, feries: feries,
    heure: heure, duree: duree, lirePlages: lirePlages, ecrirePlages: ecrirePlages, parId: parId,
    heuresCreneau: heuresCreneau, debutDe: debutDe, finDe: finDe, typeDeSemaine: typeDeSemaine, affectation: affectation,
    heuresComptees: heuresComptees, cibleCalculee: cibleCalculee, cibleDe: cibleDe, heuresSemaine: heuresSemaine, compteur: compteur,
    alertesAgent: alertesAgent, couverture: couverture, couvertureType: couvertureType, presentSurType: presentSurType, trousSemaine: trousSemaine,
    explication: explication, controles: controles, codes: codes, changements: changements, lireEquipe: lireEquipe, prochainNom: prochainNom, nomDeFamille: nomDeFamille, prenomSeul: prenomSeul, nomUnique: nomUnique, causes: causes, decrire: decrire,
    essayer: essayer, candidats: candidats, creneauPour: creneauPour
  };
});
