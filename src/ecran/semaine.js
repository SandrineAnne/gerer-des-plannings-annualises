/* Planning 1607 — écran « Semaine » : la grille, la couverture, les points à régler, le remplacement. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h;
  P.ecrans = P.ecrans || {};

  P.ecrans.semaine = function () {
    var s = P.service(), A = P.etat.annee, liste = P.semaines(), sem = liste[P.vue.semaine] || liste[0], lundi = sem.lundi, type = C.typeDeSemaine(s, A, lundi);
    var pts = P.points(sem.i), jour = P.vue.mode === 'jour', j = lundi + (P.vue.jour === null ? jourPropose(lundi) : P.vue.jour);
    var trous = jour ? pts.trous.filter(function (t) { return t.jour === j; }) : pts.trous, alertes = jour ? pts.alertes.filter(function (x) { return x.x.jour === j; }) : pts.alertes;
    var ailleurs = P.vue.semaine !== P.semaineDuJour() || (jour && j !== P.aujourdhui());
    return [
      h('div.tete', {},
        h('div.nav', { 'data-tuto': 'navigation' },
          P.bouton('', 'gauche', function () { jour ? allerJour(-1) : aller(-1); }, { 'aria-label': jour ? 'Jour précédent' : 'Semaine précédente', 'data-cle': 'sem-', classe: 'rond' }),
          h('div', {}, h('p.impr', {}, s.nom), h('h1', {}, jour ? P.dateLongue(j) + ' ' + C.anneeDe(j) : titre(lundi)), h('p.sous', {}, 'Semaine ' + sem.num + ', ', h('span.puce.t' + type.teinte, {}, type.nom))),
          P.bouton('', 'droite', function () { jour ? allerJour(1) : aller(1); }, { 'aria-label': jour ? 'Jour suivant' : 'Semaine suivante', 'data-cle': 'sem+', classe: 'rond' })),
        h('div.actions', {}, ailleurs ? P.bouton(jour ? 'Aujourd’hui' : 'Semaine en cours', null, function () { P.vue.semaine = P.semaineDuJour(); P.vue.jour = C.jourSemaine(P.aujourdhui()); P.rendre(); }, { 'data-cle': 'cours', classe: 'discret' }) : null,
          P.segment('Affichage', [['semaine', 'Semaine'], ['jour', 'Jour']], jour ? 'jour' : 'semaine', function (m) { P.vue.mode = m; P.rendre(); }),
          P.bouton('Imprimer', 'imprimer', function () { P.imprimer(jour ? 'portrait' : 'landscape'); }, { 'data-cle': 'imp' }))),
      P.ruban({ nom: 'Semaines de l’année', actif: sem.i, choisir: function (i) { P.vue.semaine = i; P.rendre(); } }),
      vide(s) ? h('div.invite', {}, h('h2', {}, 'La semaine type est encore vide'), h('p', {}, 'Une semaine type dit qui travaille quand, pour toute une période. Une fois remplie, elle s’applique à toutes les semaines choisies.'), P.bouton('Remplir la semaine type', 'type', function () { P.vue.ecran = 'types'; P.rendre(); }, { classe: 'plein' })) : null,
      verification(s, lundi),
      h('div.duo', {}, h('div', {}, jour ? [joursSemaine(s, lundi, j), P.vueJour(s, A, j, pts.alertes, menu, remplacer)] : grille(s, A, lundi, alertes)), aside(s, A, trous, alertes, jour, type.besoins.some(function (b) { return b.mini > 0; }), type))
    ];
  };
  /* RG-30 — Un planning dit ce qui était prévu. Une fois la semaine passée, le service corrige ce qui s'est passé autrement, puis confirme. */
  function verification(s, lundi) {
    if (lundi + 6 >= P.aujourdhui() || vide(s)) return null;
    var iso = C.isoDe(lundi), l = s.verifiees || (s.verifiees = []), fait = l.indexOf(iso) >= 0;
    return h('div.verifie' + (fait ? '.fait' : ''), {}, P.icone(fait ? 'ok' : 'semaine'),
      h('p', {}, h('b', {}, fait ? 'Heures vérifiées.' : 'Cette semaine est passée.'), fait ? ' Une erreur ? La case se corrige toujours.' : ' Cliquer sur une case pour noter ce qui s’est passé autrement, puis confirmer.'),
      fait ? h('button.lien', { type: 'button', 'data-cle': 'verif', onclick: function () { P.modifier('Semaine à vérifier de nouveau.', function () { l.splice(l.indexOf(iso), 1); }); } }, 'Ce n’est pas encore vérifié')
        : P.bouton('Confirmer les heures', 'ok', function () { P.modifier('Heures de la semaine vérifiées pour toute l’équipe.', function () { l.push(iso); l.sort(); }); }, { 'data-cle': 'verif' }));
  }
  function vide(s) { return s.types.every(function (t) { return Object.keys(t.grille).every(function (k) { return !t.grille[k].some(Boolean); }); }); }
  function jourPropose(lundi) { var a = P.aujourdhui(); return a >= lundi && a < lundi + 7 ? a - lundi : 0; }
  function aller(d) { P.vue.semaine = Math.min(P.semaines().length - 1, Math.max(0, P.vue.semaine + d)); P.rendre(); }
  function allerJour(d) {
    var l = P.semaines()[P.vue.semaine].lundi, j = (P.vue.jour === null ? jourPropose(l) : P.vue.jour) + d, n = P.semaines().length;
    if (j < 0 && P.vue.semaine > 0) { P.vue.semaine--; j = 6; } else if (j > 6 && P.vue.semaine < n - 1) { P.vue.semaine++; j = 0; }
    P.vue.jour = Math.min(6, Math.max(0, j)); P.rendre();
  }
  function ouvrirJour(j) { P.vue.mode = 'jour'; P.vue.jour = j; P.rendre(); P.focus('sgjour'); }
  function titre(l) { var a = C.dateDe(l), b = C.dateDe(l + 6); return a.getUTCMonth() === b.getUTCMonth() ? a.getUTCDate() + ' au ' + P.jourMois(l + 6, true) : P.jourMois(l) + ' au ' + P.jourMois(l + 6, true); }
  function joursSemaine(s, lundi, actif) {
    var pts = P.points(P.vue.semaine);
    return h('div.jours7', { role: 'group', 'aria-label': 'Jour affiché' }, [0, 1, 2, 3, 4, 5, 6].map(function (k) {
      var j = lundi + k, n = pts.trous.filter(function (t) { return t.jour === j; }).length + pts.alertes.filter(function (x) { return x.x.jour === j; }).length;
      return h('button' + (n ? '.pt' : ''), { type: 'button', 'aria-pressed': String(j === actif), 'data-cle': 'j7' + k, 'aria-label': P.dateLongue(j) + (n ? ', ' + P.pluriel(n, 'point à régler', 'points à régler') : ''), onclick: function () { P.vue.jour = k; P.rendre(); } }, h('span', {}, C.JOURS[k].slice(0, 3) + '.'), h('b', {}, C.dateDe(j).getUTCDate()));
    }));
  }

  function grille(s, A, lundi, alertes) {
    var fer = C.feries(A), auj = P.aujourdhui(), jours = [0, 1, 2, 3, 4, 5, 6];
    var visibles = s.agents.filter(function (a) { return jours.some(function (j) { return C.affectation(s, A, a, lundi + j).etat !== 'hors'; }); }), caches = s.agents.length - visibles.length;
    var t = h('table.grille', {}, h('caption.sr', {}, 'Planning de la semaine, une ligne par personne'),
      h('thead', {}, h('tr', {}, h('th.nom', { scope: 'col' }, 'Équipe', h('button.bt.rond.petit', { type: 'button', 'aria-label': 'Ajouter un agent', title: 'Ajouter un agent', 'data-cle': 'agent0', onclick: P.ajouterAgent }, P.icone('plus'))), jours.map(function (j) {
        var jour = lundi + j, f = s.fermes.indexOf(C.isoDe(jour)) >= 0;
        return h('th' + (jour === auj ? '.auj' : ''), { scope: 'col' }, h('button.jr', { type: 'button', 'data-cle': 'jr' + j, 'aria-label': 'Voir ' + P.dateLongue(jour) + ' heure par heure', title: 'Voir ce jour heure par heure', onclick: function () { ouvrirJour(j); } }, h('span.jl', {}, C.JOURS[j]), h('span.jn', {}, C.dateDe(jour).getUTCDate())), fer[jour] || f ? h('span.fer', {}, (fer[jour] || '') + (f ? (fer[jour] ? ', fermé' : 'Fermé') : '')) : null);
      }), h('th.tot', { scope: 'col' }, 'Semaine'), h('th.tot', { scope: 'col', 'data-tuto': 'compteur' }, 'Année'))),
      h('tbody', {}, visibles.map(function (a, rang) {
        var k = C.compteur(s, A, a, s.seuils, auj), al = alertes.filter(function (x) { return x.agent === a; }), hs = C.heuresSemaine(s, A, a, lundi);
        return h('tr', { 'data-tuto': rang ? null : 'grille' }, h('th.nom', { scope: 'row' }, h('button.lien', { type: 'button', 'data-cle': 'fiche' + a.id, title: 'Ouvrir la fiche : ' + a.nom, onclick: function () { P.vue.agent = a.id; P.vue.ecran = 'personne'; P.rendre(); window.scrollTo(0, 0); } }, a.nom || 'Sans nom'), h('small', {}, P.nomPoste(a.postes[0]) + (a.quotite !== 100 ? ', ' + a.quotite + ' %' : ''))),
          jours.map(function (j) { return h('td', {}, cellule(s, A, a, lundi + j, al)); }),
          h('td.tot' + (al.some(function (x) { return x.x.jour === null; }) ? '.ko' : ''), {}, P.nettoyer(hs)),
          h('td.tot', {}, h('span.cpt.' + k.etat, {}, P.etatCompteur(k))));
      })),
      h('tfoot', { 'data-tuto': 'couverture' }, piedCouverture(s, jours.map(function (j) { return C.anneeDe(lundi + j) === A ? C.couverture(s, A, lundi + j) : []; }), lundi)));
    return [h('div.defile', { 'data-defile': 'grille' }, t), P.barreEquipe(s), caches ? h('p.note', {}, P.pluriel(caches, 'personne', 'personnes') + ' hors contrat cette semaine, sans ligne affichée.') : null];
  }
  function cellule(s, A, a, jour, al) {
    var f = C.affectation(s, A, a, jour), c = f.creneau, pb = al.filter(function (x) { return x.x.jour === jour; })[0], nom = (a.nom || 'Sans nom') + ', ' + P.dateLongue(jour) + ' : ';
    if (f.etat === 'hors') return h('span.case.hors', {}, h('span.sr', {}, 'Hors contrat'));
    if (f.etat === 'ferme') return h('span.case.hors', {}, 'Fermé');
    var haut = f.etat === 'conge' ? 'Congé' : f.etat === 'absence' ? 'Absence' : c ? c.nom : 'Repos', bas = f.etat === 'travail' ? horaire(c) : f.etat === 'absence' && c ? c.nom : '';
    return h('button.case.' + f.etat + (f.etat === 'travail' ? '.p' + P.rangPoste(c.poste) : '') + (pb ? '.pb' : ''), {
      type: 'button', 'data-cle': 'c' + a.id + jour, 'aria-label': nom + haut + (c ? ', ' + C.ecrirePlages(c.plages) : '') + (f.reel ? ', heures réellement faites' : f.corrige ? ', modifié à la main' : '') + (pb ? '. Attention : ' + pb.x.texte : ''),
      title: c ? c.nom + ' : ' + C.ecrirePlages(c.plages) + ' (' + C.duree(C.heuresCreneau(c)) + ')' + (f.reel ? '. Heures réellement faites ; prévu : ' + C.ecrirePlages(f.prevu.plages) + '.' : f.corrige ? '. Modifié par rapport à la semaine type.' : '') : null, onclick: function (e) { menu(a, jour, e.currentTarget); }
    }, h('b', {}, haut), bas ? h(f.etat === 'absence' ? 's' : 'span', {}, bas) : null, f.reel ? h('i.reel', {}) : f.corrige ? h('i.main', {}) : null);
  }
  function horaire(c) { return C.heure(C.debutDe(c)) + '-' + C.heure(C.finDe(c)); }

  /* Les lignes de couverture, partagées avec l'écran des semaines types. */
  function piedCouverture(s, parJour, lundi) {
    return s.postes.map(function (p) {
      var cs = parJour.map(function (l) { return l.filter(function (c) { return c.poste === p.id; })[0]; }), pleins = cs.filter(Boolean); if (!pleins.length) return null;
      var de = Math.min.apply(null, pleins.map(function (c) { return c.de; })), a = Math.max.apply(null, pleins.map(function (c) { return c.a; }));
      return h('tr', {}, h('th.nom', { scope: 'row' }, p.nom, h('small', {}, C.heure(de) + ' à ' + C.heure(a))), cs.map(function (c, j) {
        if (!c) return h('td.couv', {}, h('span.gris', {}, 'Pas de besoin'));
        var g = P.regrouper(c.trous.map(function (t) { return { jour: 0, poste: t.poste, de: t.de, a: t.a, manque: t.manque }; }));
        return h('td.couv', {}, P.ligneEau(c, de, a), g.length ? g.map(function (t) {
          var texte = [h('b', {}, 'Manque ' + t.manque), h('span', {}, C.heure(t.de) + '-' + C.heure(t.a))];
          return lundi === undefined ? h('span.manque', {}, texte) : h('button.manque', { type: 'button', 'data-cle': 'mq' + j + p.id + t.de, 'aria-label': 'Trouver quelqu’un, ' + p.nom + ', ' + P.dateLongue(lundi + j) + ', de ' + C.heure(t.de) + ' à ' + C.heure(t.a), onclick: function () { remplacer({ jour: lundi + j, poste: p.id, de: t.de, a: t.a, manque: t.manque }); } }, texte);
        }) : h('span.assure', {}, 'Assuré'));
      }), h('td', { colspan: 2 }));
    });
  }
  P.piedCouverture = piedCouverture;

  /* Les points à régler, rangés par cause : une absence de quatre jours se lit comme une seule histoire. */
  function aside(s, A, trous, alertes, jour, mini, type) {
    var n = trous.length + alertes.length, groupes = [];
    var c = h('aside.regler' + (n ? '' : '.rien'), { 'aria-label': 'Points à régler' }, h('h2', { 'data-tuto': 'regler' }, P.icone(n ? 'alerte' : 'ok'), n ? P.pluriel(n, 'point à régler', 'points à régler') : 'Rien à régler'));
    if (!n && !mini) { c.className = 'regler neutre'; c.firstChild.textContent = 'Effectif non contrôlé'; c.appendChild(h('p', {}, 'Aucun effectif minimum n’est fixé pour « ' + type.nom + ' ». L’outil ne peut donc pas voir s’il manque du monde. Les repos et les durées, eux, sont vérifiés et respectés.')); c.appendChild(P.bouton('Fixer l’effectif minimum', null, function () { P.vue.ecran = 'types'; P.vue.type = type.id; P.rendre(); document.getElementById('effectif').scrollIntoView(); }, { 'data-cle': 'fixer' })); return c; }
    if (!n) { c.appendChild(h('p', {}, (jour ? 'Ce jour-là, l’effectif' : 'L’effectif') + ' est assuré à chaque demi-heure et les temps de repos sont respectés.')); return c; }
    trous.forEach(function (t) {
      var qui = C.causes(s, A, t), cle = qui.map(function (x) { return x.agent.id; }).join('+'), g = groupes.filter(function (x) { return x.cle === cle; })[0];
      if (!g) { g = { cle: cle, titre: qui.length ? qui.map(function (x) { return raison(s, x.agent, t.jour); }).join(' ; ') : 'Personne n’est absent, mais le minimum prévu n’est pas atteint', bouton: qui.length ? 'Remplacer' : 'Compléter', l: [] }; groupes.push(g); }
      g.l.push(t);
    });
    groupes.forEach(function (g) {
      c.appendChild(h('h3', {}, g.titre));
      c.appendChild(h('ul', {}, g.l.map(function (t) {
        return h('li', {}, h('p', {}, h('b', {}, P.dateLongue(t.jour)), C.heure(t.de) + ' à ' + C.heure(t.a), h('small', {}, P.nomPoste(t.poste) + (t.manque > 1 ? ', ' + t.manque + ' personnes' : ''))),
          P.bouton(g.bouton, null, function () { remplacer(t); }, { classe: 'plein', 'data-cle': 'trou' + t.jour + t.poste + t.de, 'aria-label': g.bouton + ', ' + P.dateLongue(t.jour) + ' de ' + C.heure(t.de) + ' à ' + C.heure(t.a) }));
      })));
    });
    if (alertes.length) {
      c.appendChild(h('h3', {}, 'Repos et durées'));
      c.appendChild(h('ul', {}, alertes.map(function (x) {
        return h('li', {}, h('p', {}, h('b', {}, x.agent.nom + (x.x.jour !== null ? ', ' + P.dateLongue(x.x.jour) : '')), x.x.texte.charAt(0).toUpperCase() + x.x.texte.slice(1)),
          x.x.jour !== null ? P.bouton('Corriger', null, function (e) { menu(x.agent, x.x.jour, e.currentTarget); }, { 'data-cle': 'al' + x.agent.id + x.x.jour, 'aria-label': 'Corriger, ' + x.agent.nom + ', ' + P.dateLongue(x.x.jour) }) : null);
      })));
    }
    return c;
  }
  function raison(s, a, jour) {
    var x = P.retraits(s, a, jour)[0]; if (!x) return a.nom;
    var du = C.jourDe(x.du), au = C.jourDe(x.au);
    return a.nom + ', ' + (x.motif === 'conge' ? 'congé' : 'absence') + (du === au ? ' le ' + P.jourMois(du) : ' du ' + (C.dateDe(du).getUTCMonth() === C.dateDe(au).getUTCMonth() ? C.dateDe(du).getUTCDate() : P.jourMois(du)) + ' au ' + P.jourMois(au));
  }

  /* ---------- Changer une case ---------- */
  function menu(a, jour, element) {
    var s = P.service(), A = P.etat.annee, r = element.getBoundingClientRect(), f0 = C.affectation(s, A, a, jour), cle = a.id + '|' + C.isoDe(jour);
    var retraits = P.retraits(s, a, jour), auj = P.aujourdhui();
    P.fenetre(a.nom, P.dateLongue(jour), function (z, f) {
      var au = h('input', { type: 'date', id: 'f-au', value: C.isoDe(jour), min: C.isoDe(jour), max: P.etat.annee + '-12-31' });
      var poser = function (motif) {
        var fin = C.jourDe(au.value); if (fin === null || fin < jour) { au.setCustomValidity('La fin doit être après le début.'); au.reportValidity(); return; }
        f.fermer(); P.modifier((motif === 'conge' ? 'Congé posé' : 'Absence notée') + ' pour ' + a.nom + '.', function () { s.absences.push({ agent: a.id, du: C.isoDe(jour), au: C.isoDe(fin), motif: motif }); });
      };
      if (retraits.length) {
        retraits.forEach(function (x) {
          var conge = x.motif === 'conge';
          z.appendChild(h('p', {}, (conge ? 'Congé' : 'Absence') + ' du ' + P.jourMois(C.jourDe(x.du)) + ' au ' + P.jourMois(C.jourDe(x.au)) + '.'));
          z.appendChild(P.bouton('Retirer ' + (conge ? 'ce congé' : 'cette absence'), 'corbeille', function () { f.fermer(); P.modifier((conge ? 'Congé retiré' : 'Absence retirée') + ' : ' + a.nom + '.', function () { s.absences.splice(s.absences.indexOf(x), 1); }); }));
        });
        if (retraits.length > 1) z.appendChild(h('p.note', {}, 'L’absence l’emporte : ces jours de congé ne sont pas décomptés, ils restent à prendre.'));
        else if (retraits[0].motif === 'conge') {
          z.appendChild(h('h3', {}, 'Un arrêt pendant ce congé ?'));
          z.appendChild(h('div.ligne', {}, h('label', { for: 'f-au' }, 'Du ' + P.jourMois(jour) + ' au'), au, P.bouton('Noter une absence', null, function () { poser('absence'); })));
          z.appendChild(h('p.note', {}, 'Ces jours de congé ne seront pas décomptés : ils restent à prendre (agents publics : décret n° 85-1250, article 5-1). La raison n’est jamais demandée.'));
        }
        return;
      }
      if (f0.etat === 'travail' && jour <= auj) {
        var prevu = f0.prevu || f0.creneau, champ = h('input', { id: 'f-reel', value: C.ecrirePlages(f0.creneau.plages), size: 26 }), faute = h('p.erreur', { role: 'alert' });
        z.appendChild(h('h3', {}, 'Heures réellement faites'));
        z.appendChild(h('div.ligne', {}, h('label.sr', { for: 'f-reel' }, 'Heures réellement faites'), champ, P.bouton('Noter', null, function () {
          var p = C.lirePlages(champ.value); if (!p) { faute.textContent = 'Horaires non compris. Exemple : 8h30-12h / 13h-17h30.'; champ.focus(); return; }
          f.fermer(); P.modifier(a.nom + ' : ' + C.ecrirePlages(p) + ', ' + P.dateLongue(jour) + '.', function () { s.reels = s.reels || {}; if (C.ecrirePlages(p) === C.ecrirePlages(prevu.plages)) delete s.reels[cle]; else s.reels[cle] = p; });
        })));
        z.appendChild(faute);
        if (f0.reel) z.appendChild(h('button.lien', { type: 'button', onclick: function () { f.fermer(); P.modifier('Retour aux heures prévues.', function () { delete s.reels[cle]; }); } }, 'Revenir aux heures prévues, ' + C.ecrirePlages(prevu.plages)));
      }
      var avis = preavis(s, a, jour); if (avis) z.appendChild(avis);
      s.postes.forEach(function (p) {
        if (a.postes.indexOf(p.id) < 0) return;
        var cs = s.creneaux.filter(function (c) { return c.poste === p.id; }); if (!cs.length) return;
        z.appendChild(h('h3', {}, p.nom));
        z.appendChild(h('div.choix', {}, cs.map(function (c) {
          var actuel = !!f0.creneau && f0.creneau.id === c.id, e = C.essayer(s, A, a, jour, c.id, s.seuils).nouvelles[0];
          return h('button.opt.p' + P.rangPoste(p.id) + (actuel ? '.actuel' : ''), { type: 'button', 'aria-pressed': String(actuel), onclick: function () { choisir(c.id, a.nom + ' : ' + c.nom + ', ' + P.dateLongue(jour) + '.'); } }, h('b', {}, c.nom), h('span', {}, C.ecrirePlages(c.plages) + ', ' + C.duree(C.heuresCreneau(c))), e ? h('span.attention', {}, P.icone('alerte'), e.texte) : null);
        })));
      });
      z.appendChild(h('h3', {}, 'Pas de travail'));
      z.appendChild(h('div.choix', {}, h('button.opt' + (f0.creneau ? '' : '.actuel'), { type: 'button', 'aria-pressed': String(!f0.creneau), onclick: function () { choisir('', a.nom + ' : repos, ' + P.dateLongue(jour) + '.'); } }, h('b', {}, 'Repos'))));
      z.appendChild(h('h3', {}, 'Congé ou absence'));
      z.appendChild(h('div.ligne', {}, h('label', { for: 'f-au' }, 'Du ' + P.jourMois(jour) + ' au'), au));
      z.appendChild(h('div.ligne', {}, P.bouton('Poser un congé', null, function () { poser('conge'); }), P.bouton('Noter une absence', null, function () { poser('absence'); })));
      z.appendChild(h('p.note', {}, 'Un congé compte 0 h, car il est déjà retiré des heures à faire. Une absence compte ' + (C.regleAbsence(s, a) === 'planning' ? 'les heures prévues' : C.duree(C.journeeMoyenne(s, A, a))) + ' par jour prévu. La raison n’est jamais demandée.'));
      if (f0.corrige) z.appendChild(h('button.lien', { type: 'button', onclick: function () { f.fermer(); P.modifier('Retour à la semaine type.', function () { delete s.exceptions[cle]; }); } }, 'Revenir à la semaine type'));
      function choisir(id, message) { f.fermer(); P.modifier(message, function () { s.exceptions[cle] = id; if (s.reels) delete s.reels[cle]; }); }
    }, r);
  }

  /* RG-32 — Le délai de préavis du service, rappelé avant de changer un jour proche. L'outil ne bloque pas : l'accord de la personne se demande. */
  function preavis(s, a, jour) {
    var n = jour - P.aujourdhui(), d = a ? C.preavisDe(a, s.seuils) : Math.max.apply(null, [0].concat(s.agents.map(function (x) { return C.preavisDe(x, s.seuils); })));
    return s.remis && d && n >= 0 && n < d ? h('p.delai', {}, P.icone('alerte'), h('span', {}, (n ? 'Ce jour est dans ' + P.pluriel(n, 'jour', 'jours') : 'C’est aujourd’hui') + '. Le délai prévu pour changer un horaire est de ' + P.pluriel(d, 'jour', 'jours') + ' : demander l’accord de la personne.')) : null;
  }

  /* ---------- Trouver quelqu'un ---------- */
  function remplacer(trou) {
    var A = P.etat.annee, choisi = null;
    P.fenetre(P.nomPoste(trou.poste) + ', ' + P.dateLongue(trou.jour), null, function (z, f) {
      var s = P.service(), reste = P.regrouper(C.trousSemaine(s, A, C.lundiDe(trou.jour))).filter(function (t) { return t.jour === trou.jour && t.poste === trou.poste; });
      if (!reste.length) { z.appendChild(h('p.bravo', {}, P.icone('ok'), 'La journée est assurée.')); z.appendChild(P.bouton('Terminer', null, function () { f.fermer(); }, { classe: 'plein' })); return; }
      z.appendChild(h('p.manque', {}, reste.map(function (t) { return 'Il manque ' + P.pluriel(t.manque, 'personne', 'personnes') + ' de ' + C.heure(t.de) + ' à ' + C.heure(t.a) + '.'; }).join(' ')));
      var trouPrecis = C.trousSemaine(s, A, C.lundiDe(trou.jour)).filter(function (t) { return t.jour === trou.jour && t.poste === trou.poste; }).sort(function (x, y) { return (y.a - y.de) - (x.a - x.de); })[0];
      var qui = C.causes(s, A, trouPrecis);
      if (qui.length) z.appendChild(h('p', {}, qui.map(function (x) { return raison(s, x.agent, trou.jour) + ' (' + x.creneau.nom.toLowerCase() + ', ' + C.ecrirePlages(x.creneau.plages) + ')'; }).join(' ; ') + '.'));
      if (!choisi) choisi = C.creneauPour(s, A, trouPrecis);
      if (!choisi) { z.appendChild(h('p', {}, 'Aucun créneau de ce poste ne couvre ces heures. En ajouter un dans Réglages, puis Créneaux.')); return; }
      z.appendChild(h('div.ligne', {}, h('label', { for: 'f-cr' }, 'Créneau à pourvoir'), h('select', { id: 'f-cr', onchange: function (e) { choisi = e.target.value; f.refaire(); P.focusDans(z, '#f-cr'); } }, s.creneaux.filter(function (c) { return c.poste === trou.poste; }).map(function (c) { return h('option', { value: c.id, selected: c.id === choisi }, c.nom + ' (' + C.ecrirePlages(c.plages) + ')'); }))));
      var delai = preavis(s, null, trou.jour); if (delai) z.appendChild(delai);
      var l = C.candidats(s, A, trou.jour, choisi, s.seuils, P.aujourdhui()), oui = l.filter(function (x) { return x.possible; }), non = l.filter(function (x) { return !x.possible && x.raisons[0] !== 'hors contrat à cette date'; });
      z.appendChild(h('h3', {}, oui.length ? 'Possible' : 'Personne n’est disponible sur ce créneau'));
      z.appendChild(h('ul.cand', {}, oui.map(function (x) {
        return h('li', {}, h('div', {}, h('b', {}, x.agent.nom), h('span', {}, (x.quitte ? 'Quitte « ' + x.quitte.nom + ' », ' : '') + (x.quitte ? 'soit ' : '') + C.duree(x.heures) + ' dans la semaine. ' + (x.ecart < -0.5 ? P.nettoyer(-x.ecart) + ' à placer sur l’année.' : x.ecart > 0.5 ? P.nettoyer(x.ecart) + ' au-dessus des heures à faire.' : 'Heures de l’année équilibrées.'))),
          P.bouton('Placer', null, function () { P.modifier(x.agent.nom + ' : ' + C.parId(s.creneaux, choisi).nom + ', ' + P.dateLongue(trou.jour) + '.', function () { s.exceptions[x.agent.id + '|' + C.isoDe(trou.jour)] = choisi; if (s.reels) delete s.reels[x.agent.id + '|' + C.isoDe(trou.jour)]; }); choisi = null; f.refaire(); }, { classe: 'plein', 'aria-label': 'Placer ' + x.agent.nom }));
      })));
      if (non.length) { z.appendChild(h('h3', {}, 'Écarté, et pourquoi')); z.appendChild(h('ul.cand.non', {}, non.map(function (x) { return h('li', {}, h('div', {}, h('b', {}, x.agent.nom), h('span', {}, x.raisons.join(' ; ')))); }))); }
      z.appendChild(h('p.note', {}, 'Ordre alphabétique, sans préférence. L’outil vérifie les repos et les durées ; le responsable choisit.'));
    });
  }
  P.focusDans = function (z, sel) { var e = z.querySelector(sel); if (e) e.focus(); };
})();
