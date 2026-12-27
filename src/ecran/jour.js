/* Planning 1607 — vue « Jour » : qui est là, heure par heure, et où il manque quelqu'un. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h;

  P.vueJour = function (s, A, jour, alertes, menu, remplacer) {
    var gens = s.agents.map(function (a) { return { agent: a, f: C.affectation(s, A, a, jour), pb: alertes.filter(function (x) { return x.agent === a && x.x.jour === jour; })[0] }; });
    var la = gens.filter(function (x) { return x.f.etat === 'travail'; }), couv = C.anneeDe(jour) === A ? C.couverture(s, A, jour) : [], fer = C.feries(A)[jour];
    if (s.fermes.indexOf(C.isoDe(jour)) >= 0) return h('p.calme', {}, 'Fermé ce jour-là' + (fer ? ' (' + fer + ')' : '') + '.');
    var de = 24, a = 0;
    la.forEach(function (x) { de = Math.min(de, C.debutDe(x.f.creneau)); a = Math.max(a, C.finDe(x.f.creneau)); });
    couv.forEach(function (c) { de = Math.min(de, c.de); a = Math.max(a, c.a); });
    if (de >= a) return h('p.calme', {}, 'Personne n’est prévu ce jour-là, et aucun effectif minimum n’est fixé.');
    de = Math.floor(de); a = Math.ceil(a);
    var pas = a - de > 11 ? 2 : 1, axe = []; for (var x = de; x <= a; x += pas) axe.push(x);
    var pos = function (t) { return ((t - de) / (a - de) * 100).toFixed(3) + '%'; }, fond = { '--n': a - de };
    var premier = 0, parPoste = s.postes.map(function (p) {
      var l = la.filter(function (x) { return x.f.creneau.poste === p.id; }).sort(function (x, y) { return C.debutDe(x.f.creneau) - C.debutDe(y.f.creneau) || x.agent.nom.localeCompare(y.agent.nom, 'fr', { numeric: true }); });
      var c = couv.filter(function (y) { return y.poste === p.id; })[0]; if (!l.length && !c) return null;
      var trous = c ? P.regrouper(c.trous.map(function (t) { return { jour: jour, poste: t.poste, de: t.de, a: t.a, manque: t.manque }; })) : [];
      return h('section.fil', {}, h('h2', {}, h('i.p' + P.rangPoste(p.id)), p.nom, h('small', {}, P.pluriel(l.length, 'personne', 'personnes') + (c ? '' : ', aucun minimum fixé'))),
        l.map(function (x) {
          var c = x.f.creneau;
          return h('button.pers.p' + P.rangPoste(p.id) + (x.pb ? '.pb' : ''), { type: 'button', 'data-cle': 'c' + x.agent.id + jour, 'aria-label': x.agent.nom + ', ' + P.dateLongue(jour) + ' : ' + c.nom + ', ' + C.ecrirePlages(c.plages) + (x.pb ? '. Attention : ' + x.pb.x.texte : ''), onclick: function (e) { menu(x.agent, jour, e.currentTarget); } },
            h('span.qui', {}, h('b', {}, x.agent.nom), h('small', {}, c.nom + (x.f.corrige ? ', modifié' : ''))),
            h('span.piste', { style: fond }, c.plages.map(function (g) { return h('i', { style: { left: pos(g[0]), width: ((g[1] - g[0]) / (a - de) * 100).toFixed(3) + '%' } }, h('em', {}, C.heure(g[0]) + '-' + C.heure(g[1]))); })));
        }),
        c ? h('div.pers.besoin', { 'data-tuto': premier++ ? null : 'couverture' }, h('span.qui', {}, h('b', {}, 'Effectif'), h('small', {}, trous.length ? 'il manque du monde' : 'assuré')), h('span.piste.nue', { style: fond }, P.ligneEau(c, de, a),
          trous.map(function (t) { return h('button.manque', { type: 'button', style: (t.de - de) / (a - de) > 0.55 ? { right: (100 - parseFloat(pos(t.a))) + '%' } : { left: pos(t.de) }, 'data-cle': 'mq' + p.id + t.de, 'aria-label': 'Trouver quelqu’un de ' + C.heure(t.de) + ' à ' + C.heure(t.a), onclick: function () { remplacer(t); } }, h('b', {}, 'Manque ' + t.manque), h('span', {}, C.heure(t.de) + '-' + C.heure(t.a))); }))) : null);
    });
    var hors = [['repos', 'Repos'], ['conge', 'Congé'], ['absence', 'Absence']].map(function (e) {
      var l = gens.filter(function (x) { return x.f.etat === e[0]; });
      return l.length ? h('p', {}, h('b', {}, e[1]), l.map(function (x) { return h('button.bt', { type: 'button', 'data-cle': 'c' + x.agent.id + jour, onclick: function (ev) { menu(x.agent, jour, ev.currentTarget); } }, x.agent.nom); })) : null;
    });
    return h('div.journee', {}, fer ? h('p.fer', {}, fer) : null,
      h('div.axe', { 'aria-hidden': 'true' }, axe.map(function (t) { return h('span', { style: { left: pos(t) } }, t + 'h'); })), parPoste, h('div.pas-la', {}, hors));
  };
})();
