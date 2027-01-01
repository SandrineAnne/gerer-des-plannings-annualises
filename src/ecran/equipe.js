/* Planning 1607 — ajouter ou retirer un agent, depuis n'importe quel écran. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h;

  P.ajouterAgent = function () {
    var s = P.service();
    P.fenetre('Ajouter un agent', s.nom, function (z, f) {
      var nom = h('input', { id: 'g-nom', value: C.prochainNom(s.agents), maxlength: 60 }), q = h('input', { id: 'g-q', type: 'number', min: 1, max: 100, value: 100 });
      var statut = h('select', { id: 'g-st' }, Object.keys(C.STATUTS).map(function (x) { return h('option', { value: x }, C.STATUTS[x]); }));
      var postes = s.postes.map(function (p, i) { return h('input', { type: 'checkbox', checked: !i, value: p.id }); });
      var modele = h('select', { id: 'g-comme' }, h('option', { value: '' }, 'Vide, à remplir ensuite'), s.agents.map(function (x) { return h('option', { value: x.id }, 'La même que ' + x.nom); }));
      var champ = function (id, t, x, suite) { return h('div.regle', {}, h('label', { for: id }, t), h('span', {}, x, suite || null)); };
      var avis = h('p.erreur', { role: 'alert' });
      z.appendChild(h('form.agent', { onsubmit: function (e) {
        e.preventDefault(); var choisis = postes.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); if (!choisis.length) choisis = [s.postes[0].id];
        if (C.nomDeFamille(nom.value)) { avis.textContent = 'Un seul mot : le prénom, ou « ' + C.prochainNom(s.agents) + ' », sans nom de famille.'; nom.focus(); return; }
        var a = { id: P.id('a'), nom: C.nomUnique(nom.value.trim() || C.prochainNom(s.agents), s.agents), postes: choisis, quotite: Math.max(1, Math.min(100, +q.value || 100)), statut: statut.value }, m = C.parId(s.agents, modele.value);
        f.fermer(); P.modifier(a.nom + ' : ajout à l’équipe.', function () {
          s.agents.push(a);
          if (m) s.types.forEach(function (t) { t.grille[a.id] = (t.grille[m.id] || []).map(function (id) { var c = C.parId(s.creneaux, id); return c && choisis.indexOf(c.poste) >= 0 ? id : ''; }); });
        });
      } }, champ('g-nom', 'Prénom ou numéro', nom), h('div.regle', {}, h('b', {}, 'Postes tenus'), h('span.postes', {}, s.postes.map(function (p, i) { return h('label', {}, postes[i], p.nom); }))),
      champ('g-q', 'Temps de travail', q, ' %'), champ('g-st', 'Statut', statut), champ('g-comme', 'Semaine de travail', modele),
      avis, h('p.note', {}, 'Un prénom ou un numéro suffit, jamais de nom de famille. Tout se modifie ensuite dans Réglages, Équipe.'), h('div.ligne', {}, h('button.bt.plein', { type: 'submit' }, 'Ajouter'))));
      setTimeout(function () { nom.focus(); nom.select(); }, 0);
    });
  };
  /* Une liste collée peut contenir des noms de famille : l'outil le dit et propose de les retirer. */
  P.avisNoms = function (zone, change) {
    var z = h('div.avis', { role: 'status' });
    z.verifier = function () {
      z.textContent = ''; var n = C.lireEquipe(zone.value).filter(function (x) { return C.nomDeFamille(x.nom); }).length; if (!n) return false;
      var refaire = function (f) { zone.value = C.lireEquipe(zone.value).map(function (x, i) { return f(x.nom, i) + '\t' + x.quotite; }).join('\n'); change(); };
      z.appendChild(h('p', {}, h('b', {}, n > 1 ? n + ' lignes ont plusieurs mots.' : 'Une ligne a plusieurs mots.'), ' Garder seulement le prénom, ou mettre des numéros :'));
      z.appendChild(h('div.ligne', {}, P.bouton('Premier mot', null, function () { refaire(function (x) { return C.prenomSeul(x); }); }), P.bouton('Dernier mot', null, function () { refaire(function (x) { return C.prenomSeul(x, true); }); }), P.bouton('Agent 1, 2, 3…', null, function () { refaire(function (x, i) { return 'Agent ' + (i + 1); }); })));
      return true;
    };
    return z;
  };
  P.effacerAgent = function (s, a) {
    P.modifier(a.nom + ' : retrait de l’équipe.', function () {
      s.agents.splice(s.agents.indexOf(a), 1); s.absences = s.absences.filter(function (x) { return x.agent !== a.id; }); s.journal = (s.journal || []).filter(function (x) { return x.agent !== a.id; });
      Object.keys(s.exceptions).forEach(function (k) { if (k.indexOf(a.id + '|') === 0) delete s.exceptions[k]; }); Object.keys(s.reels || {}).forEach(function (k) { if (k.indexOf(a.id + '|') === 0) delete s.reels[k]; }); s.types.forEach(function (t) { delete t.grille[a.id]; });
      if (P.vue.agent === a.id) P.vue.agent = null;
    });
  };
  P.retirerAgent = function () {
    var s = P.service();
    P.fenetre('Retirer un agent', s.nom, function (z, f) {
      z.appendChild(h('p', {}, 'Son planning part avec lui : ses jours peuvent devenir des manques. « Annuler » le remet.'));
      z.appendChild(h('ul.cand', {}, s.agents.map(function (a) { return h('li', {}, h('div', {}, h('b', {}, a.nom), h('span', {}, a.postes.map(P.nomPoste).join(', ') + ', ' + a.quotite + ' %')), P.bouton('Retirer', null, function () { f.fermer(); P.effacerAgent(s, a); }, { 'aria-label': 'Retirer ' + a.nom })); })));
    });
  };
  P.barreEquipe = function (s) {
    return h('div.ligne.equipe', { 'data-tuto': 'equipe' }, h('span.gris', {}, P.pluriel(s.agents.length, 'agent', 'agents') + ' dans l’équipe'), P.bouton('Ajouter un agent', 'plus', P.ajouterAgent, { 'data-cle': 'agent+' }), s.agents.length ? P.bouton('Retirer un agent', 'moins', P.retirerAgent, { 'data-cle': 'agent-' }) : null);
  };
})();
