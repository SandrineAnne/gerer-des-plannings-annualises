/* Planning 1607 — la fiche d'une personne, faite pour elle : où elle en est, d'où viennent les heures, quand elle travaille,
   quelles règles sont vérifiées, ce qui a changé. À lire à l'écran, à imprimer ou à remettre en fichier. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h;
  /* Une durée qui se lit à voix haute : « 30 min » plutôt que « 0 h 30 ». */
  function dur(v) { return Math.abs(v) > 0.004 && Math.abs(v) < 0.99 ? Math.round(Math.abs(v) * 60) + '\u00a0min' : C.duree(Math.abs(v)); }
  function signe(v) { return v > 0.004 ? '+ ' + dur(v) : v < -0.004 ? '− ' + dur(v) : C.duree(0); }
  var COURT = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function majus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function periode(du, au) { var a = C.jourDe(du), b = C.jourDe(au); return a === b ? P.dateLongue(a) : 'du ' + P.jourMois(a) + ' au ' + P.jourMois(b); }

  P.fiche = function (s, a) {
    var A = P.etat.annee, auj = P.aujourdhui(), x = C.explication(s, A, a, s.seuils, auj), k = x.compteur, fer = C.feries(A), codes = C.codes(s), d1 = C.jourDe(A + '-01-01'), d2 = C.jourDe(A + '-12-31');
    var suite = Math.max(0, k.prevu - k.passe), avant = auj < d1, apres = auj > d2;
    var conges = P.jours(k.congesAPoser) + ' de congé', verdict = k.etat === 'manque' ? ['alerte', P.nettoyer(-k.ecart) + ' ne sont pas encore au planning. Le service doit les placer, ou décider avec la personne ce qu’elles deviennent.'] :
      k.etat === 'conges' ? ['alerte', 'Le planning dépasse de ' + P.nettoyer(k.ecart) + ' les heures à faire, parce que ' + conges + (k.congesAPoser >= 2 ? ' ne sont pas encore posés' : ' n’est pas encore posé') + '. Ce ne sont pas des heures supplémentaires.'] :
      k.etat === 'trop' ? ['alerte', 'Le planning dépasse de ' + P.nettoyer(k.ecart) + ' les heures à faire' + (k.partConges > 0.5 ? ', dont ' + P.nettoyer(k.partConges) + ' à cause de ' + conges + ' pas encore ' + (k.congesAPoser >= 2 ? 'posés' : 'posé') : '') + '. L’écart est à régler avant le 31 décembre.'] :
        ['ok', Math.abs(k.ecart) < 0.05 ? 'Le planning tombe juste.' : 'Le planning prévoit ' + C.duree(k.prevu) + ' au total. L’écart de ' + dur(k.ecart) + ' reste dans la marge acceptée, ' + C.duree(s.seuils.tolerance) + '.'];
    var verifie = avant || k.passe < 0.05 ? null : h('p.verifiees', {}, k.verifie > k.passe - 0.05 ? 'Ces heures passées ont été vérifiées par le service.' : k.verifie ? [h('b', {}, C.duree(k.verifie)), ' déjà vérifiées par le service, ' + C.duree(k.passe - k.verifie) + ' à vérifier.'] : 'Ce sont les heures du planning : le service ne les a pas encore vérifiées.');
    var controles = C.controles(s, A, a, s.seuils), journal = (s.journal || []).filter(function (y) { return y.agent === a.id; }).sort(function (m, n) { return m.le === n.le ? (m.du < n.du ? -1 : 1) : m.le < n.le ? 1 : -1; });
    var changes = []; journal.forEach(function (y) { // quatre jours d'absence de suite se lisent comme un seul changement
      var d = changes[changes.length - 1], av = y.avant.split(',')[0];
      if (d && y.avant && d.le === y.le && d.apres === y.apres && C.jourDe(y.du) === C.jourDe(d.au) + 1) { d.au = y.au; if (d.noms.indexOf(av) < 0) d.noms.push(av); d.avant = d.noms.join(', '); }
      else changes.push({ le: y.le, du: y.du, au: y.au, avant: y.avant, apres: y.apres, preavis: y.preavis, noms: [av] });
    });
    var modifie = {}; journal.forEach(function (y) { for (var j = C.jourDe(y.du), f = Math.min(C.jourDe(y.au), j + 60); y.avant && j <= f; j++) if (!modifie[j]) modifie[j] = y.le; });
    var utiles = {};

    var mois = C.MOIS.map(function (nom, m) {
      var j1 = Date.UTC(A, m, 1) / 864e5, n = new Date(Date.UTC(A, m + 1, 0)).getUTCDate(), cases = [], i;
      for (i = 0; i < C.jourSemaine(j1); i++) cases.push(h('i'));
      for (i = 0; i < n; i++) cases.push(jour(j1 + i, i + 1));
      return h('section.mois', {}, h('h3', {}, nom, h('span', {}, k.mois[m] ? P.nettoyer(k.mois[m]) : '')), h('div.cal', {}, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (z) { return h('b', { 'aria-hidden': 'true' }, z); }), cases));
    });
    function jour(j, n) {
      var f = C.affectation(s, A, a, j), c = f.creneau, t = majus(P.dateLongue(j)) + ' : ' + (f.etat === 'travail' ? c.nom + ', ' + C.ecrirePlages(c.plages) + (f.reel ? ', heures réellement faites' : '') : { repos: 'repos', conge: 'congé', absence: 'absence', ferme: 'fermé', hors: 'hors contrat' }[f.etat]) + (fer[j] ? ' (' + fer[j] + ')' : '');
      if (f.etat === 'travail') utiles[c.id] = 1; else utiles[f.etat] = 1; if (fer[j]) utiles.fe = 1;
      return h('span.d.' + f.etat + (f.etat === 'travail' ? '.p' + P.rangPoste(c.poste) : '') + (j === auj ? '.auj' : '') + (fer[j] ? '.fe' : ''), { title: t }, h('span.sr', {}, t), h('span', { 'aria-hidden': 'true' }, n), h('b', { 'aria-hidden': 'true' }, f.etat === 'travail' ? codes[c.id] : { conge: 'C', absence: 'A' }[f.etat] || ''));
    }
    var legende = h('div.legende', {}, s.creneaux.filter(function (c) { return utiles[c.id]; }).map(function (c) { return h('span', {}, h('i.code.p' + P.rangPoste(c.poste), {}, codes[c.id]), c.nom + ' ' + C.ecrirePlages(c.plages)); }),
      utiles.conge ? h('span', {}, h('i.code.conge', {}, 'C'), 'Congé') : null, utiles.absence ? h('span', {}, h('i.code.absence', {}, 'A'), 'Absence') : null, utiles.fe ? h('span', {}, h('i.code.fe', {}, '1'), 'Jour férié') : null, h('span', {}, 'Case vide : repos'));

    return h('article.fiche', { lang: 'fr' },
      h('header', {}, h('h1', {}, a.nom || 'Sans nom'), h('p', {}, s.nom + ', ' + (C.STATUTS[a.statut] || C.STATUTS.fonctionnaire).toLowerCase() + ', temps de travail de ' + String(a.quotite).replace('.', ',') + ' %' + (a.du || a.au ? ', contrat ' + (a.du ? 'du ' + P.jourMois(C.jourDe(a.du)) : 'en cours') + (a.au ? ' au ' + P.jourMois(C.jourDe(a.au)) : '') : '') + '. Situation au ' + P.jourMois(auj, true) + '.')),
      h('section.situation', { 'data-tuto': 'situation' },
        h('p.phrase', {}, avant ? [h('b', {}, C.duree(k.cible)), ' à faire en ' + A + '.'] : apres ? [h('b', {}, C.duree(k.passe)), ' au planning de ' + A + ', pour ', h('b', {}, C.duree(k.cible)), ' à faire.'] : [h('b', {}, C.duree(k.passe)), ' prévues jusqu’à ce jour, ', h('b', {}, C.duree(suite)), ' ensuite, pour ', h('b', {}, C.duree(k.cible)), ' à faire en ' + A + '.']), verifie,
        h('p.verdict.' + verdict[0], {}, P.icone(verdict[0]), verdict[1]), rythme(s, a, A, auj)),
      h('div.fiche-duo', {},
        h('section.calcul', {}, h('h2', { 'data-tuto': 'calcul' }, 'D’où viennent ces heures'),
          compte('Les heures à faire', x.faire, 'À faire en ' + A, k.cible), compte('Les heures au planning', x.compte, 'Au planning', k.prevu),
          h('p.diff', {}, 'Différence', h('b', {}, signe(k.ecart)))),
        h('section.prochains', {}, h('h2', {}, 'Les prochains jours'), prochains())),
      h('div.fiche-duo', {},
        h('section.verif', { 'data-tuto': 'verif' }, h('h2', {}, 'Les repos et les durées, vérifiés sur toute l’année'), h('ul', {}, controles.map(function (y) {
          return h('li.' + (y.aRevoir.length ? 'alerte' : 'ok'), {}, P.icone(y.aRevoir.length ? 'alerte' : 'ok'), h('div', {}, h('b', {}, y.texte), y.aRevoir.length ? h('span', {}, 'À revoir : ' + y.aRevoir.slice(0, 4).map(function (r) { return r.jour !== null ? P.dateLongue(r.jour) : 'semaine du ' + P.jourMois(r.lundi); }).join(', ') + (y.aRevoir.length > 4 ? ' et ' + (y.aRevoir.length - 4) + ' autres' : '') + '.') : h('span', {}, 'Respecté')));
        }))),
        h('div', {}, h('section.weekend.conges', {}, h('h2', {}, 'Les congés'), h('dl', {},
          h('div', {}, h('dt', {}, 'Droits pour ' + A), h('dd', {}, P.jours(k.droitsConges))), h('div', {}, h('dt', {}, 'Déjà posés'), h('dd', {}, P.jours(k.conges))), h('div', {}, h('dt', {}, 'Encore à poser'), h('dd', {}, P.jours(k.congesAPoser)))),
          k.congesReportes ? h('p.note', {}, P.jours(k.congesReportes) + (k.congesReportes > 1 ? ' tombaient' : ' tombait') + ' pendant une absence : ' + (k.congesReportes > 1 ? 'ils ne sont pas décomptés et restent' : 'il n’est pas décompté et reste') + ' à prendre.' + (a.statut === 'prive' ? '' : ' Le service indique à la personne le nombre de jours et la date limite, en principe quinze mois après cette information.')) : null,
          h('p.note', {}, typeof a.conges === 'number' ? 'Droits saisis par le service.' : 'Cinq fois le nombre moyen de jours travaillés par semaine' + (a.du || a.au ? ', selon la durée du contrat' : '') + (k.fractionnement ? ', plus ' + P.jours(k.fractionnement) + ' de fractionnement' : '') + '.')),
        h('section.weekend', {}, h('h2', {}, 'Dimanches, jours fériés et nuits'), h('dl', {},
          h('div', {}, h('dt', {}, P.pluriel(k.dimanches, 'dimanche', 'dimanches')), h('dd', {}, C.duree(k.heuresDimanche))), h('div', {}, h('dt', {}, P.pluriel(k.feries, 'jour férié', 'jours fériés')), h('dd', {}, C.duree(k.heuresFeries))), h('div', {}, h('dt', {}, 'Nuit, de ' + (a.statut === 'prive' ? '21 h à 6 h' : '22 h à 7 h')), h('dd', {}, C.duree(k.heuresNuit)))),
          h('p.note', {}, a.statut === 'prive' ? 'Ces heures sont déjà comptées plus haut. La convention collective fixe la récupération et la majoration.' : 'Ces heures sont déjà comptées plus haut. Une récupération ou une indemnité en plus dépend de la délibération de la collectivité : le service des ressources humaines peut le préciser.')),
        h('section.changements', { 'data-tuto': 'changements' }, h('h2', {}, 'Ce qui a changé'), !s.remis ? h('p.note', {}, 'Le planning n’a pas encore été remis à l’équipe. Les changements seront notés ici à partir de la remise.') : !journal.length ? h('p', {}, 'Rien n’a changé depuis la remise du planning, le ' + P.jourMois(C.jourDe(s.remis), true) + '.') :
          [h('p.note', {}, 'Depuis la remise du planning, le ' + P.jourMois(C.jourDe(s.remis), true) + '.'), h('ul', {}, changes.slice(0, 8).map(function (y) { return h('li', {}, h('b', {}, majus(periode(y.du, y.au))), h('span', {}, y.avant ? [h('s', {}, y.avant), ' devient ', h('strong', {}, y.apres)] : y.apres), h('small', {}, 'Noté le ' + P.jourMois(C.jourDe(y.le)) + (typeof y.preavis === 'number' ? (y.preavis ? ', ' + P.pluriel(y.preavis, 'jour', 'jours') + ' avant' : ', le jour même') : ''))); })), changes.length > 5 ? h('p.note.papier', {}, 'Liste abrégée : les changements plus anciens se lisent dans le fichier de la fiche.') : null, changes.length > 8 ? h('p.note.ecran', {}, 'Et ' + P.pluriel(changes.length - 8, 'changement plus ancien', 'changements plus anciens') + '.') : null]))),
      h('section.lire', {}, h('h2', {}, 'Bien lire cette fiche'), h('ul', {},
        h('li', {}, 'Les heures viennent du planning, corrigé par le service quand une journée s’est passée autrement. Ce n’est pas un pointage : une heure faite en plus, à la demande du service, doit être signalée pour être ajoutée.'),
        h('li.texte-fixe', {}, s.deliberation ? [C.nommerTexte(s.deliberation) + ' du ' + P.jourMois(C.jourDe(s.deliberation.le), true) + ' : c’est ', s.deliberation.nature === 'accord' ? 'lui' : 'elle', ' qui fixe ces règles.', s.deliberation.lieu ? ' À lire : ' + s.deliberation.lieu + '.' : ' À demander au service.'] : (a.statut === 'prive' ? 'Un accord collectif' : 'Une délibération') + ' fixe ces règles : la demander au service.'),
        h('li', {}, 'Une erreur, un doute, un désaccord ? En parler au responsable du planning, fiche en main. Le service des ressources humaines peut expliquer chaque règle.'),
        h('li', {}, 'Données utilisées : prénom ou numéro, statut, postes, temps de travail, dates de contrat, planning, heures faites, congés et absences. La raison d’une absence n’est pas enregistrée.'))),
      h('section.calendrier', {}, h('h2', {}, 'L’année jour par jour'), legende, h('div.douze', {}, mois)),
      h('p.trace', {}, P.trace()));

    function compte(titre, lignes, total, valeur) {
      return h('table.compte', {}, h('caption', {}, titre), h('tbody', {}, lignes.map(function (l, i) { return h('tr', {}, h('th', { scope: 'row' }, l.texte, l.note ? h('small', {}, l.note) : null), h('td', {}, i || l.valeur < 0 ? (l.valeur ? signe(l.valeur) : C.duree(0)) : C.duree(l.valeur))); })), h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, total), h('td', {}, C.duree(valeur)))));
    }
    function prochains() {
      var l = [], de = Math.max(auj, d1); if (de > d2) return h('p', {}, 'L’année ' + A + ' est terminée.');
      for (var j = de; j <= d2 && l.length < 10; j++) l.push(j);
      return h('ol', {}, l.map(function (j) {
        var f = C.affectation(s, A, a, j), c = f.creneau, tr = f.etat === 'travail';
        return h('li.' + f.etat + (j === auj ? '.auj' : ''), {}, h('span.quand', {}, j === auj ? 'Aujourd’hui' : majus(P.dateLongue(j).replace(' ' + C.MOIS[C.dateDe(j).getUTCMonth()], ''))), h('span.quoi', {}, h('b', {}, tr ? C.ecrirePlages(c.plages).replace(/ \/ /g, ' et ') : { repos: 'Repos', conge: 'Congé', absence: 'Absence', ferme: 'Fermé', hors: 'Hors contrat' }[f.etat]), tr ? h('small', {}, c.nom + (P.nomPoste(c.poste).toLowerCase() === c.nom.toLowerCase() ? '' : ', ' + P.nomPoste(c.poste).toLowerCase())) : null), modifie[j] ? h('small.modif', {}, 'Changé le ' + P.jourMois(C.jourDe(modifie[j]))) : null);
      }));
    }
  };

  /* Le rythme de l'année : une barre par semaine. On voit les semaines longues compenser les courtes, l'idée même du temps annualisé. */
  function rythme(s, a, A, auj) {
    var sems = P.semaines(), v = sems.map(function (x) { return C.heuresSemaine(s, A, a, x.lundi); }), max = Math.max(40, Math.max.apply(null, v)), pleines = v.filter(function (x) { return x > 0; }), lundi = C.lundiDe(auj), prec = -1;
    if (!pleines.length) return null;
    var moy = pleines.reduce(function (t, x) { return t + x; }, 0) / pleines.length, haut = Math.max.apply(null, pleines), bas = Math.min.apply(null, pleines);
    return h('figure.rythme', {}, h('div.barres', { role: 'img', 'aria-label': 'Heures par semaine : de ' + C.duree(bas) + ' à ' + C.duree(haut) + ', ' + P.nettoyer(moy) + ' en moyenne.', style: { '--m': (moy / max * 100).toFixed(1) + '%' } }, sems.map(function (x, i) {
      var conge = 0; for (var j = 0; j < 7; j++) if (C.affectation(s, A, a, x.lundi + j).etat === 'conge') conge++;
      return h('i.' + (x.lundi === lundi ? 'cours' : x.lundi < lundi ? 'fait' : 'venir') + (!v[i] && conge > 4 ? '.conge' : ''), { title: 'Semaine du ' + P.jourMois(x.lundi) + ' : ' + (v[i] ? C.duree(v[i]) : conge > 4 ? 'congé' : 'pas de travail'), style: { height: v[i] ? Math.max(4, v[i] / max * 100).toFixed(1) + '%' : '' } });
    })), h('div.rb-mois', { 'aria-hidden': 'true' }, sems.map(function (x) { var m = C.dateDe(x.lundi + 3).getUTCMonth(), n = m !== prec && !(x.i === 0 && m === 11); if (n) prec = m; return h('span', {}, n ? COURT[m] : ''); })),
      h('figcaption', {}, h('span.lg.fait', {}, 'Semaines passées'), h('span.lg.cours', {}, 'Cette semaine'), h('span.lg.venir', {}, 'À venir'), 'Une barre par semaine. Les semaines longues compensent les courtes : la moyenne est de ' + P.nettoyer(moy) + ', trait pointillé.'));
  }

  /* ---------- L'écran « Fiches » et la remise ---------- */
  P.ecrans.personne = function () {
    var s = P.service(), l = s.agents, a = C.parId(l, P.vue.agent) || l[0]; if (!a) return [h('div.tete', {}, h('h1', {}, 'Fiches')), h('div.invite', {}, h('h2', {}, 'Personne dans ce service'), h('p', {}, 'Une fiche est créée pour chaque personne de l’équipe.'), P.bouton('Ajouter l’équipe', 'plus', function () { P.vue.ecran = 'reglages'; P.vue.reglage = 'equipe'; P.rendre(); }, { classe: 'plein' }))];
    var i = l.indexOf(a), aller = function (n) { P.vue.agent = l[(n + l.length) % l.length].id; P.rendre(); };
    return [h('div.tete.barre-fiche', {}, h('div.nav', {}, P.bouton('', 'gauche', function () { aller(i - 1); }, { classe: 'rond', 'aria-label': 'Personne précédente', 'data-cle': 'fi-' }),
      h('select', { 'aria-label': 'Fiche affichée', id: 'qui', 'data-cle': 'qui', onchange: function (e) { P.vue.agent = e.target.value; P.rendre(); } }, l.map(function (x) { return h('option', { value: x.id, selected: x === a }, x.nom); })), P.bouton('', 'droite', function () { aller(i + 1); }, { classe: 'rond', 'aria-label': 'Personne suivante', 'data-cle': 'fi+' })),
    h('div.actions', {}, P.bouton('Imprimer', 'imprimer', function () { imprimer([a]); }, { 'data-cle': 'imp' }), P.bouton('Remettre les fiches', 'remettre', function () { remettre(s, a); }, { classe: 'plein', 'data-cle': 'remettre', 'data-tuto': 'remettre' }))), P.fiche(s, a)];
  };
  function imprimer(l) { var z = document.getElementById('impression'); z.textContent = ''; l.forEach(function (a) { z.appendChild(P.fiche(P.service(), a)); }); document.body.classList.add('imp-fiches'); P.imprimer('portrait'); }
  window.addEventListener('afterprint', function () { document.body.classList.remove('imp-fiches'); document.getElementById('impression').textContent = ''; });

  /* RG-26 — Le fichier remis ne contient que la fiche d'une seule personne : ni script, ni lien, ni donnée d'un collègue. */
  P.ficheFichier = function (s, a) {
    var css = Array.prototype.map.call(document.querySelectorAll('style'), function (x) { return x.textContent; }).filter(function (t) { return t.indexOf('/* Planning 1607, feuille de style */') >= 0; }).join('\n'), f = P.fiche(s, a);
    Array.prototype.forEach.call(f.querySelectorAll('[data-tuto]'), function (x) { x.removeAttribute('data-tuto'); });
    var titre = h('title', {}, a.nom + ', planning ' + P.etat.annee).outerHTML;
    return '<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; font-src data:"><meta name="viewport" content="width=device-width, initial-scale=1">' + titre + '<style>' + css + '</style></head><body class="seule"><main>' + f.outerHTML + '</main></body></html>';
  };
  function nomFichier(a) { return 'planning-' + P.etat.annee + '_' + (a.nom || 'sans-nom').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.html'; }
  function remettre(s, a) {
    P.fenetre('Remettre les fiches', s.nom, function (z, f) {
      var n = s.agents.length, ligne = function (titre, texte, bouton, icone, action, cle) { return h('li', {}, h('div', {}, h('b', {}, titre), h('span', {}, texte)), P.bouton(bouton, icone, action, { 'data-cle': cle })); };
      z.appendChild(h('p', {}, 'Chaque fiche ne contient que les données d’une seule personne.'));
      z.appendChild(h('ul.cand', {},
        ligne('Sur papier', P.pluriel(n, 'fiche', 'fiches') + ', une feuille recto verso par personne.', 'Imprimer', 'imprimer', function () { f.fermer(); imprimer(s.agents); }, 'r-imp'),
        ligne('Pour un téléphone', 'Un fichier pour ' + a.nom + ', lisible sans connexion ni compte.', 'Télécharger', 'enregistrer', function () { P.telecharger(P.ficheFichier(s, a), 'text/html;charset=utf-8', nomFichier(a)); }, 'r-un'),
        ligne('Pour toute l’équipe', P.pluriel(n, 'fichier', 'fichiers') + ' séparés, réunis dans un dossier compressé.', 'Télécharger', 'enregistrer', function () {
          var vus = {}; P.telecharger(window.Fichier.archive(s.agents.map(function (x) { var nom = nomFichier(x); vus[nom] = (vus[nom] || 0) + 1; return [vus[nom] > 1 ? nom.replace('.html', '-' + vus[nom] + '.html') : nom, P.ficheFichier(s, x)]; })), 'application/zip', 'fiches-' + P.etat.annee + '.zip');
        }, 'r-zip')));
      z.appendChild(h('h3', {}, 'Suivre les changements'));
      z.appendChild(h('p', {}, s.remis ? 'Le planning est noté comme remis le ' + P.jourMois(C.jourDe(s.remis), true) + '. Depuis, chaque changement apparaît sur la fiche de la personne concernée, avec sa date.' : 'Une fois le planning noté comme remis, chaque changement apparaîtra sur la fiche de la personne concernée, avec sa date.'));
      z.appendChild(P.bouton(s.remis ? 'Repartir d’aujourd’hui' : 'Noter le planning comme remis', 'ok', function () { f.fermer(); P.modifier('Planning remis le ' + P.jourMois(P.aujourdhui()) + ' : les changements sont suivis.', function () { s.remis = C.isoDe(P.aujourdhui()); s.journal = []; }, true); }, { 'data-cle': 'r-remis' }));
      if (s.remis && s.journal.length) z.appendChild(h('p.note', {}, 'Repartir d’aujourd’hui efface les changements déjà notés : à faire quand de nouvelles fiches sont distribuées.'));
    });
  }
})();
