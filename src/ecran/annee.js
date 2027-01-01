/* Planning 1607 — écran « Année » : les heures de toute l'équipe, semaine par semaine. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h;

  P.ecrans.annee = function () {
    var s = P.service(), A = P.etat.annee, auj = P.aujourdhui(), sems = P.semaines(), courante = P.semaineDuJour(), hs = {}, alertes = 0;
    var cpt = s.agents.map(function (a) { return C.compteur(s, A, a, s.seuils, auj); });
    var trous = sems.map(function (x) { return P.points(x.i).trous.length; }), nTrous = trous.filter(Boolean).length;
    s.agents.forEach(function (a) { hs[a.id] = sems.map(function (x) { var al = P.points(x.i).alertes.filter(function (y) { return y.agent === a; }).map(function (y) { return y.x; }); alertes += al.length; return { h: C.heuresSemaine(s, A, a, x.lundi), al: al, conge: enConge(s, A, a, x.lundi) }; }); });
    var suivante = sems.filter(function (x) { return x.i >= courante && P.nbPoints(x.i); })[0];
    var ok = cpt.filter(function (k) { return k.etat === 'ok'; }).length, manque = cpt.reduce(function (t, k) { return t + (k.etat === 'manque' ? -k.ecart : 0); }, 0), trop = cpt.reduce(function (t, k) { return t + (k.etat === 'trop' ? k.net : 0); }, 0), aPoser = cpt.reduce(function (t, k) { return t + k.congesAPoser; }, 0), attente = P.aVerifier(s);
    var aller = function (i) { P.vue.semaine = i; P.vue.ecran = 'semaine'; P.vue.mode = 'semaine'; P.rendre(); window.scrollTo(0, 0); };
    var mois = [], prec = -1; sems.forEach(function (x) { var m = C.dateDe(x.lundi + 3).getUTCMonth(), an = C.anneeDe(x.lundi + 3); var cle = an + '-' + m; if (cle !== prec) { mois.push({ nom: C.MOIS[m], n: 0 }); prec = cle; } mois[mois.length - 1].n++; });
    var corps = h('tbody', { onclick: function (e) { var c = e.target.closest ? e.target.closest('td[data-s]') : null; if (c) aller(+c.getAttribute('data-s')); } }, s.agents.map(function (a, n) {
      var k = cpt[n];
      return h('tr', {}, h('th.nom', { scope: 'row' }, h('button.lien', { type: 'button', 'data-cle': 'fiche' + a.id, onclick: function () { P.vue.agent = a.id; P.vue.ecran = 'personne'; P.rendre(); } }, a.nom)), h('td.j', {}, jauge(k), h('span.cpt.' + k.etat, { title: C.duree(k.prevu) + ' prévues pour ' + C.duree(k.cible) + ' à faire' + (k.etat === 'conges' ? '. L’écart vient des congés pas encore posés' : '') }, P.etatCompteur(k))),
        hs[a.id].map(function (x, i) {
          var v = Math.round(x.h), cl = x.al.length ? '.ko' : x.conge ? '.conge' : v ? '' : '.zero';
          return h('td.s' + cl + (i === courante ? '.auj' : ''), { 'data-s': i, title: a.nom + ', semaine ' + sems[i].num + ' : ' + C.duree(x.h) + (x.conge ? ', congé' : '') + (x.al.length ? '. ' + x.al.map(function (y) { return y.texte; }).join(' ; ') : ''), style: v && !cl ? { '--f': Math.min(1, x.h / 48).toFixed(2) } : null }, v ? v : x.conge ? 'C' : '');
        }), h('td.n', {}, nombre(k.prevu)), h('td.n', {}, nombre(k.cible)), h('td.n' + (k.congesAPoser ? '' : '.zero'), { title: C.nombre(k.conges) + ' jours posés sur ' + C.nombre(k.droitsConges) + (k.congesReportes ? ', ' + k.congesReportes + ' à reporter' : '') }, C.nombre(k.congesAPoser)), h('td.n', {}, k.dimanches), h('td.n', {}, k.feries));
    }));
    return [
      h('div.tete', {}, h('div', {}, h('p.impr', {}, s.nom), h('h1', {}, 'Année ' + A), h('p.sous', {}, 'Heures par semaine et par personne. Un clic sur une case ouvre la semaine, un clic sur un nom ouvre la fiche.')), h('div.actions', {}, suivante ? P.bouton('Prochaine semaine à régler', 'droite', function () { aller(suivante.i); }, { classe: 'plein', 'data-cle': 'suivante' }) : null, P.bouton('Imprimer', 'imprimer', function () { P.imprimer('landscape'); }, { 'data-cle': 'imp' }))),
      h('ul.bilan', { 'data-tuto': 'bilan' }, chiffre(ok + ' sur ' + cpt.length, 'à l’équilibre'), manque ? chiffre(P.nettoyer(manque), 'à placer') : null, trop ? chiffre(P.nettoyer(trop), 'en trop') : null, aPoser ? chiffre(P.jours(aPoser), 'de congé à poser') : null, chiffre(nTrous, nTrous > 1 ? 'semaines en manque' : 'semaine en manque', nTrous), chiffre(alertes, alertes > 1 ? 'alertes repos ou durée' : 'alerte repos ou durée', alertes),
        attente.length ? h('li', {}, h('button.lien', { type: 'button', 'data-cle': 'averif', onclick: function () { aller(attente[0].i); } }, h('b', {}, attente.length), attente.length > 1 ? ' semaines à vérifier' : ' semaine à vérifier')) : null),
      h('div.panneau', {}, h('div.defile', { 'data-defile': 'annee' }, h('table.annee', { 'data-tuto': 'annee' }, h('caption.sr', {}, 'Heures par semaine sur l’année'),
        h('thead', {}, h('tr.mois', {}, h('td.nom'), h('td'), mois.map(function (m) { return h('th', { colspan: m.n, scope: 'colgroup' }, m.n > 1 ? m.nom : ''); }), h('td', { colspan: 5 })),
          h('tr.per', {}, h('th.nom', { scope: 'row' }, 'Semaine type'), h('td'), sems.map(function (x) { var t = C.parId(s.types, s.semaines[x.i]) || {}; return h('td.t' + t.teinte, { title: t.nom }, h('span.sr', {}, t.nom)); }), h('td', { colspan: 5 })),
          h('tr.num', {}, h('th.nom', { scope: 'col' }, 'Semaine'), h('th.g', { scope: 'col' }, 'Écart annuel'), sems.map(function (x) { return h('th' + (x.i === courante ? '.auj' : ''), { scope: 'col' }, h('button', { type: 'button', 'data-cle': 'as' + x.i, 'aria-label': 'Ouvrir la semaine ' + x.num + ', du ' + P.jourMois(x.lundi), onclick: function () { aller(x.i); } }, x.num)); }),
            ['Prévu', 'À faire', 'Congés', 'Dim.', 'Fér.'].map(function (t) { return h('th.n', { scope: 'col', title: { 'Prévu': 'Heures au planning', 'À faire': 'Heures à faire', 'Congés': 'Jours de congé encore à poser', 'Dim.': 'Dimanches travaillés', 'Fér.': 'Jours fériés travaillés' }[t] }, t); }))),
        corps, h('tfoot', {}, h('tr', {}, h('th.nom', { scope: 'row' }, 'Manques'), h('td'), trous.map(function (n, i) { return h('td.tr', { title: n ? P.pluriel(n, 'manque', 'manques') + ', semaine ' + sems[i].num : null }, n ? h('i', {}, n) : null); }), h('td', { colspan: 5 }))))),
        h('div.legende', {}, s.types.map(function (t) { return h('span', {}, h('i.t' + t.teinte), t.nom); }), h('span', {}, h('i.conge'), 'C : congé toute la semaine'), h('span', {}, h('i.ko'), 'Alerte repos ou durée')),
        h('p.note', {}, 'Agents publics : un écart en fin d’année ne se reporte pas sur les heures de l’année suivante (Conseil d’État, 26 février 2024, n° 453669).'))
    ];
  };
  function nombre(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); }
  function chiffre(v, t, mauvais) { return h('li' + (mauvais ? '.ko' : ''), {}, h('b', {}, v), ' ' + t); }
  function enConge(s, A, a, l) { var n = 0; for (var j = 0; j < 7; j++) if (C.affectation(s, A, a, l + j).etat === 'conge') n++; return n >= 5; }
  function jauge(k) { var p = Math.max(-1, Math.min(1, k.ecart / 60)) * 50; return h('span.jauge.' + k.etat, { 'aria-hidden': 'true' }, h('i', { style: { left: (p < 0 ? 50 + p : 50) + '%', width: Math.max(2, Math.abs(p)) + '%' } })); }

})();
