/* Planning 1607 — créer un planning en quatre étapes : le service, les horaires, l'équipe, les jours fermés. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h, b = null, ETAPES = ['Le service', 'Les horaires', 'L’équipe', 'Les jours fermés'];

  P.demarrer = function () { b = { etape: 0, nom: '', annee: C.anneeDe(P.aujourdhui()), postes: ['Accueil', ''], creneaux: null, nombre: 5, liste: '', fermes: null }; P.vue.ecran = 'depart'; P.rendre(); window.scrollTo(0, 0); };
  function postes() { return b.postes.map(function (x) { return x.trim(); }).filter(Boolean); }
  function proposer() { var l = []; postes().forEach(function (p, i) { l.push({ nom: 'Matin', poste: i, texte: '8h30-12h30' }, { nom: 'Après-midi', poste: i, texte: '13h30-18h' }, { nom: 'Journée', poste: i, texte: '9h-12h / 13h-17h' }); }); return l; }

  P.ecrans.depart = function () {
    if (!b) { P.vue.ecran = 'semaine'; return P.ecrans.semaine(); }
    var corps = [service, horaires, equipe, fermes][b.etape](), dernier = b.etape === 3;
    var erreur = h('p.erreur', { role: 'alert' });
    return [h('div.depart', {},
      h('h1', {}, 'Créer un planning'),
      h('ol.etapes', {}, ETAPES.map(function (t, i) { return h('li' + (i < b.etape ? '.faite' : ''), { 'aria-current': i === b.etape ? 'step' : null }, t); })),
      h('form', { onsubmit: function (e) { e.preventDefault(); var x = verifier(); if (x) { erreur.textContent = x; return; } if (dernier) creer(); else { b.etape++; P.rendre(); window.scrollTo(0, 0); premier(); } } }, corps, erreur,
        h('div.ligne.suite', {}, h('button.bt.plein', { type: 'submit' }, dernier ? 'Créer le planning' : 'Continuer'), b.etape ? P.bouton('Revenir', null, function () { b.etape--; P.rendre(); premier(); }) : null,
          h('button.lien', { type: 'button', onclick: function () { b = null; P.vue.ecran = 'semaine'; P.rendre(); } }, 'Abandonner'))))];
  };
  function premier() { var x = document.querySelector('.depart form input, .depart form textarea'); if (x) x.focus(); }
  function verifier() {
    if (b.etape === 0) { if (!b.nom.trim()) return 'Donner un nom au service.'; if (!(b.annee >= 2000 && b.annee <= 2100)) return 'Choisir une année entre 2000 et 2100.'; if (!postes().length) return 'Indiquer au moins un poste à tenir.'; if (!b.creneaux || b.creneaux.pour !== postes().join('|')) { b.creneaux = proposer(); b.creneaux.pour = postes().join('|'); } if (!b.fermes || b.fermes.annee !== b.annee) b.fermes = { annee: b.annee, l: [b.annee + '-01-01', b.annee + '-05-01', b.annee + '-12-25'] }; }
    if (b.etape === 1) { var faux = b.creneaux.filter(function (c) { return !C.lirePlages(c.texte); })[0]; if (faux) return 'Horaires non compris pour « ' + faux.nom + ' ». Exemple : 8h30-12h / 13h-17h30.'; if (!b.creneaux.length) return 'Garder au moins un créneau.'; }
    if (b.etape === 2 && !gens().length) return 'Indiquer un nombre d’agents entre 1 et 100.'; if (b.etape === 2 && gens().some(function (x) { return C.nomDeFamille(x.nom); })) return 'Retirer les noms de famille : un prénom ou un numéro suffit.';
    return '';
  }
  function champ(id, nom, aide, entree) { return h('div.champ', {}, h('label', { for: id }, nom), aide ? h('p', {}, aide) : null, entree); }
  function service() {
    return [champ('d-nom', 'Nom du service', null, h('input', { id: 'd-nom', value: b.nom, maxlength: 60, placeholder: 'Centre aquatique', oninput: function (e) { b.nom = e.target.value; } })),
      champ('d-an', 'Année du planning', null, h('input', { id: 'd-an', type: 'number', min: 2000, max: 2100, value: b.annee, oninput: function (e) { b.annee = Math.round(+e.target.value); } })),
      h('fieldset.champ', {}, h('legend', {}, 'Postes à tenir'), h('p', {}, 'Les fonctions pour lesquelles il faut toujours quelqu’un : surveillance, accueil, entretien.'), b.postes.map(function (p, i) { return h('input', { 'aria-label': 'Poste ' + (i + 1), value: p, maxlength: 40, placeholder: 'Autre poste', oninput: function (e) { b.postes[i] = e.target.value; } }); }),
        b.postes.length < 6 ? P.bouton('Ajouter un poste', 'plus', function () { b.postes.push(''); P.rendre(); }) : null)];
  }
  function horaires() {
    return [h('p.intro', {}, 'Un créneau est une plage de travail qui porte un nom. Ces exemples se modifient ou se suppriment ; d’autres s’ajouteront plus tard.'),
      postes().map(function (p, i) { return h('fieldset.champ', {}, h('legend', {}, p), b.creneaux.map(function (c, k) { return c.poste !== i ? null : h('div.ligne', {}, h('input', { 'aria-label': 'Nom du créneau', value: c.nom, maxlength: 40, size: 14, oninput: function (e) { c.nom = e.target.value; } }), h('input', { 'aria-label': 'Horaires de ' + c.nom, value: c.texte, size: 24, oninput: function (e) { c.texte = e.target.value; } }), P.bouton('', 'corbeille', function () { b.creneaux.splice(k, 1); P.rendre(); }, { classe: 'rond', 'aria-label': 'Supprimer ' + c.nom })); }),
        P.bouton('Ajouter un créneau', 'plus', function () { var g = b.creneaux.pour; b.creneaux.push({ nom: 'Créneau', poste: i, texte: '9h-12h' }); b.creneaux.pour = g; P.rendre(); })); })];
  }
  /* Une liste collée l'emporte ; sinon, des agents numérotés. */
  function gens() { var l = C.lireEquipe(b.liste), i; if (!l.length && b.nombre >= 1 && b.nombre <= 100) for (i = 1; i <= b.nombre; i++) l.push({ nom: 'Agent ' + i, quotite: 100 }); return l; }
  function equipe() {
    var lu = h('p.note', { 'aria-live': 'polite' }), dire = function () { var l = gens(); avis.verifier(); lu.textContent = l.length ? P.pluriel(l.length, 'agent', 'agents') + ' : ' + l.slice(0, 4).map(function (x) { return x.nom; }).join(', ') + (l.length > 4 ? '…' : '') + ' Postes, contrats et statuts se précisent ensuite dans Réglages.' : ''; };
    var t = h('textarea', { id: 'd-liste', rows: 8, value: b.liste, placeholder: 'Agent 1\t100\nAgent 2\t80\nAgent 3\t50', oninput: function (e) { b.liste = e.target.value; dire(); } }), avis = P.avisNoms(t, function () { b.liste = t.value; dire(); }); dire();
    return [champ('d-nb', 'Nombre d’agents', 'Ils s’appelleront Agent 1, Agent 2, Agent 3… On peut en ajouter, en retirer ou les renommer à tout moment.', h('input', { id: 'd-nb', type: 'number', min: 1, max: 100, value: b.nombre, oninput: function (e) { b.nombre = Math.round(+e.target.value); dire(); } })),
      h('details.champ', { open: !!b.liste }, h('summary', {}, 'Utiliser plutôt des prénoms'), h('p', {}, 'Un prénom par ligne, sans nom de famille. Une liste copiée depuis Excel convient ; le temps de travail en pourcentage peut suivre dans la colonne d’à côté. Un prénom reste une donnée personnelle : pour un simple essai, les numéros sont plus sûrs.'), h('label.sr', { for: 'd-liste' }, 'Liste de prénoms'), t, avis), lu];
  }
  function fermes() {
    var f = C.feries(b.annee);
    return [h('p.intro', {}, 'Cocher les jours fériés où le service ferme. Les autres fermetures s’ajouteront dans Réglages.'), h('div.coches', {}, Object.keys(f).sort(function (x, y) { return x - y; }).map(function (j) { var iso = C.isoDe(+j); return h('label', {}, h('input', { type: 'checkbox', checked: b.fermes.l.indexOf(iso) >= 0, onchange: function (e) { b.fermes.l = b.fermes.l.filter(function (x) { return x !== iso; }); if (e.target.checked) b.fermes.l.push(iso); } }), f[j] + ', ' + P.dateLongue(+j)); }))];
  }
  function creer() {
    var s = P.serviceVide(b.annee, b.nom.trim()), x = b;
    s.postes = postes().map(function (p, i) { return { id: 'p' + (i + 1), nom: p }; });
    s.creneaux = x.creneaux.map(function (c, i) { return { id: 'c' + (i + 1), nom: c.nom.trim() || 'Créneau', poste: 'p' + (c.poste + 1), plages: C.lirePlages(c.texte), pause: false }; });
    s.fermes = x.fermes.l.slice(); P.ajouterEquipe(s, gens()); b = null;
    P.modifier('Planning créé. Étape suivante : remplir la semaine type.', function () { P.etat = { outil: 'planning-1607', annee: x.annee, nom: '', demo: '', services: [s] }; P.auDebut(); P.vue.ecran = 'types'; }, true);
    window.scrollTo(0, 0);
  }
})();
