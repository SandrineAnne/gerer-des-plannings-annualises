/* Planning 1607 — écrans « Semaines types » et « Réglages ». */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P, h = P.h, J7 = [0, 1, 2, 3, 4, 5, 6], INI = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  P.champ = function (etiquette, attrs, change) { // champ avec étiquette lue par les lecteurs d'écran, visible dans l'en-tête du tableau
    attrs['aria-label'] = etiquette; attrs.onchange = function (e) { change(e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target); }; return h('input', attrs);
  };
  function refuse(el, texte) { P.message(texte, false, true); P.rendre(); if (el.getAttribute('data-cle')) P.focus(el.getAttribute('data-cle')); }
  function heureLue(v) { var m = /^\s*(\d{1,2})\s*(?:[h:]\s*(\d{2})?)?\s*$/i.exec(v); if (!m) return null; var x = +m[1] + (+(m[2] || 0)) / 60; return x <= 24 ? x : null; }

  P.ecrans.types = function () {
    var s = P.service(), A = P.etat.annee, sems = P.semaines(), t = C.parId(s.types, P.vue.type) || C.typeDeSemaine(s, A, sems[P.vue.semaine].lundi), n = s.semaines.filter(function (x) { return x === t.id; }).length;
    P.vue.type = t.id;
    var presents = s.agents.filter(function (a) { return C.presentSurType(s, A, a, t.id); });
    var parJour = J7.map(function (j) { return C.couvertureType(s, t, j, presents.map(function (a) { return C.parId(s.creneaux, (t.grille[a.id] || [])[j]); })); });
    return [
      h('div.tete', {}, h('div', {}, h('h1', {}, 'Semaines types'), h('p.sous', {}, 'Une semaine type par période de l’année. Les cas particuliers se corrigent ensuite dans l’écran Semaine.')),
        h('div.actions', {}, P.bouton('Dupliquer', 'copie', function () { var c = JSON.parse(JSON.stringify(t)); c.id = P.id('t'); c.nom = t.nom + ' (copie)'; c.teinte = (t.teinte % 6) + 1; P.modifier('Semaine type dupliquée.', function () { s.types.splice(s.types.indexOf(t) + 1, 0, c); P.vue.type = c.id; }); }, { 'data-cle': 'dup' }),
          !n && s.types.length > 1 ? P.bouton('Supprimer', 'corbeille', function () { P.modifier('Semaine type supprimée.', function () { s.types.splice(s.types.indexOf(t), 1); P.vue.type = null; }); }, { 'data-cle': 'sup' }) : null)),
      h('div.pinceau', {}, h('div.onglets', { role: 'group', 'aria-label': 'Semaine type affichée', 'data-tuto': 'types' }, s.types.map(function (x) { var nb = s.semaines.filter(function (y) { return y === x.id; }).length; return h('button.t' + x.teinte, { type: 'button', 'aria-pressed': String(x === t), 'data-cle': 'ty' + x.id, onclick: function () { P.vue.type = x.id; P.rendre(); } }, x.nom, h('small', {}, nb + ' sem.')); })),
        h('p', {}, 'Pour appliquer « ' + t.nom + ' » : cliquer sur une semaine, ou glisser sur plusieurs.'), peindre(s, t)),
      h('div.bloc', {}, h('div.ligne', {}, h('label', { for: 'nomtype' }, 'Nom'), h('input', { id: 'nomtype', 'data-cle': 'nomtype', value: t.nom, maxlength: 40, onchange: function (e) { var v = e.target.value.trim(); if (v) P.modifier('Nom modifié.', function () { t.nom = v; }); } }), h('span.gris', {}, 'S’applique à ' + P.pluriel(n, 'semaine', 'semaines') + '.')),
        h('div.defile', { 'data-defile': 'types' }, h('table.grille', {}, h('caption.sr', {}, 'Semaine type ' + t.nom), h('thead', {}, h('tr', {}, h('th.nom', { scope: 'col' }, 'Équipe'), C.JOURS.map(function (j) { return h('th', { scope: 'col' }, h('span.jl', {}, j)); }), h('th.tot', { scope: 'col', colspan: 2 }, 'Semaine'))),
          h('tbody', {}, s.agents.map(function (a) {
            var g = t.grille[a.id] || [], tot = g.reduce(function (x, id) { return x + C.heuresCreneau(C.parId(s.creneaux, id)); }, 0);
            return h('tr' + (presents.indexOf(a) < 0 ? '.pale' : ''), {}, h('th.nom', { scope: 'row' }, a.nom, h('small', {}, P.nomPoste(a.postes[0]) + (presents.indexOf(a) < 0 ? ', de passage' : ''))), J7.map(function (j) {
              var c = C.parId(s.creneaux, g[j]);
              return h('td', {}, h('button.case.' + (c ? 'travail.p' + P.rangPoste(c.poste) : 'repos'), { type: 'button', 'data-cle': 'g' + a.id + j, 'aria-label': a.nom + ', ' + C.JOURS[j] + ' : ' + (c ? c.nom + ', ' + C.ecrirePlages(c.plages) : 'repos'), onclick: function (e) { menuType(t, a, j, e.currentTarget); } }, h('b', {}, c ? c.nom : 'Repos'), c ? h('span', {}, C.heure(C.debutDe(c)) + '-' + C.heure(C.finDe(c))) : null));
            }), h('td.tot', { colspan: 2 }, P.nettoyer(tot)));
          })), h('tfoot', {}, P.piedCouverture(s, parJour)))),
        presents.length < s.agents.length ? h('p.note', {}, 'Les personnes de passage ne sont pas comptées dans la couverture : elles ne sont pas là toutes les semaines concernées.') : null),
      h('section.bloc', {}, h('h2', { id: 'effectif' }, 'Effectif minimum'), h('p', {}, 'Combien de personnes au moins, à quel poste et à quelles heures. C’est ce qui fait apparaître un manque en rouge.'), besoins(s, t))
    ];
  };
  /* Le ruban sert de pinceau : un clic pour une semaine, un glissé pour plusieurs, en une seule modification à annuler. */
  function peindre(s, t) {
    var trait = null, r = P.ruban({ nom: 'Appliquer ' + t.nom + ' aux semaines', type: t.id, choisir: function (i) { if (!trait) appliquer([i]); } });
    function appliquer(l) { l = l.filter(function (i) { return s.semaines[i] !== t.id; }); if (!l.length) return; P.modifier((l.length > 1 ? l.length + ' semaines' : 'Semaine ' + P.semaines()[l[0]].num) + ' : ' + t.nom + '.', function () { l.forEach(function (i) { s.semaines[i] = t.id; }); }); }
    function sous(e) { var b = e.target.closest ? e.target.closest('button.fl') : null; return b ? +b.getAttribute('data-i') : null; }
    function marquer() { Array.prototype.forEach.call(r.querySelectorAll('.fl'), function (b, i) { b.classList.toggle('peint', !!trait && i >= Math.min(trait.de, trait.a) && i <= Math.max(trait.de, trait.a)); }); }
    r.addEventListener('mousedown', function (e) { var i = sous(e); if (i !== null) { trait = { de: i, a: i }; marquer(); } });
    r.addEventListener('mouseover', function (e) { var i = sous(e); if (trait && i !== null) { trait.a = i; marquer(); } });
    document.addEventListener('mouseup', function fin() { if (!r.isConnected) { document.removeEventListener('mouseup', fin); return; } if (!trait) return; var l = []; for (var i = Math.min(trait.de, trait.a); i <= Math.max(trait.de, trait.a); i++) l.push(i); marquer(); setTimeout(function () { trait = null; marquer(); appliquer(l); }, 0); });
    return r;
  }
  function menuType(t, a, j, el) {
    var s = P.service(), actuel = (t.grille[a.id] || [])[j] || '';
    P.fenetre(a.nom, C.JOURS[j] + ', ' + t.nom, function (z, f) {
      var mettre = function (id) { var l = j < 5 && P.vue.recopier === 'semaine' ? [0, 1, 2, 3, 4] : [j]; f.fermer(); P.modifier('Semaine type modifiée : toutes les semaines concernées suivent.', function () { if (!t.grille[a.id]) t.grille[a.id] = ['', '', '', '', '', '', '']; l.forEach(function (k) { t.grille[a.id][k] = id; }); }); };
      if (j < 5) z.appendChild(P.segment('Jours concernés', [['jour1', C.JOURS[j] + ' seulement'], ['semaine5', 'Du lundi au vendredi']], P.vue.recopier === 'semaine' ? 'semaine5' : 'jour1', function (v) { P.vue.recopier = v === 'semaine5' ? 'semaine' : ''; f.refaire(); P.focusDans(z, '[data-cle=sg' + v + ']'); }));
      z.appendChild(h('div.choix', {}, s.creneaux.filter(function (c) { return a.postes.indexOf(c.poste) >= 0; }).map(function (c) { return h('button.opt.p' + P.rangPoste(c.poste) + (c.id === actuel ? '.actuel' : ''), { type: 'button', 'aria-pressed': String(c.id === actuel), onclick: function () { mettre(c.id); } }, h('b', {}, c.nom), h('span', {}, C.ecrirePlages(c.plages) + ', ' + C.duree(C.heuresCreneau(c)))); }),
        h('button.opt' + (actuel ? '' : '.actuel'), { type: 'button', 'aria-pressed': String(!actuel), onclick: function () { mettre(''); } }, h('b', {}, 'Repos'))));
      var modeles = s.agents.filter(function (x) { return x !== a && (t.grille[x.id] || []).some(Boolean); });
      if (modeles.length) z.appendChild(h('div.ligne', {}, h('label', { for: 'f-comme' }, 'Même semaine que'), h('select', { id: 'f-comme', onchange: function (e) { var m = C.parId(s.agents, e.target.value); if (!m) return; f.fermer(); P.modifier(a.nom + ' : même semaine que ' + m.nom + '.', function () { t.grille[a.id] = t.grille[m.id].map(function (id) { var c = C.parId(s.creneaux, id); return c && a.postes.indexOf(c.poste) >= 0 ? id : ''; }); }); } }, h('option', { value: '' }, 'Choisir'), modeles.map(function (x) { return h('option', { value: x.id }, x.nom); }))));
    }, el.getBoundingClientRect());
  }
  function besoins(s, t) {
    return [t.besoins.length ? h('div.defile', {}, h('table.liste', {}, h('thead', {}, h('tr', {}, ['Poste', 'Jours', 'De', 'À', 'Personnes au moins', ''].map(function (x) { return h('th', { scope: 'col' }, x || h('span.sr', {}, 'Action')); }))), h('tbody', {}, t.besoins.map(function (b, i) {
      var heureChamp = function (cle, nom) { return P.champ(nom + ', besoin ' + (i + 1), { value: C.heure(b[cle]), size: 6, 'data-cle': 'b' + cle + i }, function (v, el) { var x = heureLue(v), de = cle === 'de' ? x : b.de, a = cle === 'a' ? x : b.a; if (x === null || a <= de) return refuse(el, 'Heure non comprise. Écrire par exemple 9h ou 17h30, avec une fin après le début.'); P.modifier('Effectif minimum modifié.', function () { b[cle] = Math.round(x * 2) / 2; }); }); };
      return h('tr', {}, h('td', {}, choixPoste(s, b.poste, 'Poste du besoin ' + (i + 1), 'bp' + i, function (v) { P.modifier('Effectif minimum modifié.', function () { b.poste = v; }); })),
        h('td.jours', {}, J7.map(function (j) { var id = 'bj' + i + j; return h('label', { title: C.JOURS[j] }, P.champ(C.JOURS[j] + ', besoin ' + (i + 1), { type: 'checkbox', checked: b.jours.indexOf(j) >= 0, 'data-cle': id }, function (v) { P.modifier('Effectif minimum modifié.', function () { b.jours = J7.filter(function (x) { return x === j ? v : b.jours.indexOf(x) >= 0; }); }); }), h('span', { 'aria-hidden': 'true' }, INI[j])); })),
        h('td', {}, heureChamp('de', 'Début')), h('td', {}, heureChamp('a', 'Fin')),
        h('td', {}, P.champ('Minimum, besoin ' + (i + 1), { type: 'number', min: 0, max: 50, value: b.mini, 'data-cle': 'bm' + i }, function (v) { P.modifier('Effectif minimum modifié.', function () { b.mini = Math.max(0, Math.min(50, Math.round(+v) || 0)); }); })),
        h('td', {}, P.bouton('', 'corbeille', function () { P.modifier('Besoin supprimé.', function () { t.besoins.splice(i, 1); }); }, { 'aria-label': 'Supprimer le besoin ' + (i + 1), classe: 'rond' })));
    })))) : h('p', {}, 'Aucun effectif minimum : la couverture n’est pas contrôlée sur ces semaines.'),
    P.bouton('Ajouter un besoin', 'plus', function () { P.modifier('Besoin ajouté.', function () { t.besoins.push({ poste: s.postes[0].id, jours: [0, 1, 2, 3, 4], de: 9, a: 17, mini: 1 }); }); }, { 'data-cle': 'bplus' })];
  }
  function choixPoste(s, v, nom, cle, change) { return h('select', { 'aria-label': nom, 'data-cle': cle, onchange: function (e) { change(e.target.value); } }, s.postes.map(function (p) { return h('option', { value: p.id, selected: p.id === v }, p.nom); })); }

  /* ---------- Réglages ---------- */
  var PARTIES = [['equipe', 'Équipe'], ['creneaux', 'Horaires'], ['fermes', 'Jours fermés'], ['regles', 'Règles de calcul'], ['service', 'Service et fichier']];
  P.ecrans.reglages = function () {
    var s = P.service(), v = P.vue.reglage, bloc = { equipe: blocEquipe, creneaux: blocCreneaux, fermes: blocFermes, regles: blocRegles, service: function () { return h('div.deux', {}, blocService(s), blocFichier()); } }[v] || blocEquipe;
    return [h('div.tete', {}, h('div', {}, h('h1', {}, 'Réglages'), h('p.sous', {}, s.nom))), P.segment('Partie des réglages', PARTIES, v, function (x) { P.vue.reglage = x; P.rendre(); }), bloc(s)];
  };
  function section(titre, intro) { var x = h('section.bloc', {}, h('h2', {}, titre), intro ? h('p', {}, intro) : null); for (var i = 2; i < arguments.length; i++) ajouter(x, arguments[i]); return x; }
  function ajouter(x, y) { if (Array.isArray(y)) y.forEach(function (z) { ajouter(x, z); }); else if (y) x.appendChild(y); }
  function tableau(entetes, lignes) { return h('div.defile', {}, h('table.liste', {}, h('thead', {}, h('tr', {}, entetes.map(function (x) { return h('th', { scope: 'col' }, x || h('span.sr', {}, 'Action')); }))), h('tbody', {}, lignes))); }
  function supprimer(nom, action) { return P.bouton('', 'corbeille', action, { 'aria-label': 'Supprimer ' + nom, classe: 'rond' }); }

  function blocService(s) {
    return section('Service et postes', null,
      h('div.ligne', {}, h('label', { for: 'r-nom' }, 'Service'), h('input', { id: 'r-nom', 'data-cle': 'r-nom', value: s.nom, maxlength: 60, onchange: function (e) { var v = e.target.value.trim(); if (v) P.modifier('Service renommé.', function () { s.nom = v; }); } })),
      h('div.pastilles', {}, s.postes.map(function (p, i) { return h('div.ligne', {}, h('i.p' + Math.min(i, 3)), P.champ('Nom du poste ' + (i + 1), { value: p.nom, maxlength: 40, 'data-cle': 'po' + i }, function (v) { if (v.trim()) P.modifier('Poste renommé.', function () { p.nom = v.trim(); }); }),
        s.postes.length > 1 && !s.creneaux.some(function (c) { return c.poste === p.id; }) ? supprimer(p.nom, function () { P.modifier('Poste supprimé.', function () { s.postes.splice(i, 1); s.agents.forEach(function (a) { a.postes = a.postes.filter(function (x) { return x !== p.id; }); }); s.types.forEach(function (t) { t.besoins = t.besoins.filter(function (b) { return b.poste !== p.id; }); }); }); }) : null); })),
      h('div.ligne', {}, s.postes.length < 6 ? P.bouton('Ajouter un poste', 'plus', function () { P.modifier('Poste ajouté.', function () { s.postes.push({ id: P.id('p'), nom: 'Nouveau poste' }); }); }) : null,
        P.bouton('Ajouter un service', 'plus', function () { P.modifier('Service ajouté : il est vide, à remplir ici.', function () { P.etat.services.push(serviceVide(P.etat.annee, 'Nouveau service')); P.vue.service = P.etat.services.length - 1; }); }),
        P.etat.services.length > 1 ? P.bouton('Supprimer ce service', 'corbeille', function () { P.modifier('Service supprimé.', function () { P.etat.services.splice(P.vue.service, 1); P.vue.service = 0; P.vue.type = null; P.vue.agent = null; }); }) : null));
  }
  function serviceVide(annee, nom) {
    return { id: P.id('s'), nom: nom, icone: 'feuille', postes: [{ id: 'p1', nom: 'Accueil' }], creneaux: [{ id: 'c1', nom: 'Journée', poste: 'p1', plages: [[9, 12], [13, 17]] }], agents: [], types: [{ id: 't1', nom: 'Semaine type', teinte: 1, besoins: [], grille: {} }], semaines: C.semainesDe(annee).map(function () { return 't1'; }), fermes: [annee + '-05-01'], absences: [], exceptions: {}, remis: '', journal: [], deliberation: null, seuils: JSON.parse(JSON.stringify(C.SEUILS)), options: { absence: 'planning', absencePrive: 'moyenne', fractionnement: true }, reels: {}, verifiees: [] };
  }
  P.serviceVide = serviceVide;

  function blocFichier() {
    return section('Fichier', 'Rien n’est gardé dans le navigateur : le planning vit dans le fichier enregistré.',
      h('div.ligne', {}, P.bouton('Enregistrer', 'enregistrer', P.enregistrer), P.bouton('Ouvrir', 'ouvrir', P.ouvrir), P.bouton('Exporter vers Excel', 'tableur', P.excel)),
      h('div.ligne', {}, P.bouton('Créer un planning', 'plus', P.demarrer, { 'data-cle': 'creer' })));
  }
  function blocEquipe(s) {
    return section('Équipe', 'Les heures à faire se calculent avec le temps de travail, les dates de contrat et les jours de fractionnement. Les congés : cinq fois les jours travaillés par semaine, sans les jours de fractionnement ; y ajouter un report de l’année d’avant. Une valeur saisie à la main l’emporte. Fonctionnaires et contractuels publics suivent les mêmes durées et les mêmes repos ; le droit privé a ses propres règles.',
      s.agents.length ? tableau(['Prénom ou numéro', 'Statut', 'Postes tenus', 'Temps de travail', 'Du', 'Au', 'Heures à faire', 'Congés', ''], s.agents.map(function (a, i) {
        var maj = function (cle) { return function (v) { P.modifier('Équipe modifiée.', function () { if (v) a[cle] = v; else delete a[cle]; }); }; }, sans = JSON.parse(JSON.stringify(a)); delete sans.cible; delete sans.conges; var auto = C.compteur(s, P.etat.annee, sans, s.seuils, P.aujourdhui()).cible; // même chiffre que la fiche, jours de fractionnement déduits
        return h('tr', {}, h('td', {}, P.champ('Prénom ou numéro, ligne ' + (i + 1), { value: a.nom, maxlength: 60, 'data-cle': 'en' + a.id }, function (v, el) { if (C.nomDeFamille(v)) return refuse(el, 'Un prénom ou un numéro suffit : retirer le nom de famille.'); P.modifier('Équipe modifiée.', function () { a.nom = v.trim() || C.prochainNom(s.agents); }); })),
          h('td', {}, h('select', { 'aria-label': 'Statut, ' + a.nom, 'data-cle': 'es' + a.id, onchange: function (e) { var v = e.target.value; P.modifier('Statut modifié : ' + a.nom + '.', function () { a.statut = v; }); } }, Object.keys(C.STATUTS).map(function (x) { return h('option', { value: x, selected: x === (a.statut || 'fonctionnaire') }, C.STATUTS[x]); }))),
          h('td.postes', {}, s.postes.map(function (p) { return h('label', {}, P.champ(p.nom + ', ' + a.nom, { type: 'checkbox', checked: a.postes.indexOf(p.id) >= 0, 'data-cle': 'ep' + a.id + p.id }, function (v) { P.modifier('Équipe modifiée.', function () { a.postes = s.postes.map(function (x) { return x.id; }).filter(function (x) { return x === p.id ? v : a.postes.indexOf(x) >= 0; }); }); }), h('span', { 'aria-hidden': 'true' }, p.nom)); })),
          h('td.unite', {}, P.champ('Temps de travail en pourcentage, ' + a.nom, { type: 'number', min: 1, max: 100, value: a.quotite, 'data-cle': 'eq' + a.id }, function (v) { P.modifier('Équipe modifiée.', function () { a.quotite = Math.max(1, Math.min(100, +v || 100)); }); }), ' %'),
          h('td', {}, P.champ('Début de contrat, ' + a.nom, { type: 'date', value: a.du || '', 'data-cle': 'ed' + a.id }, maj('du'))), h('td', {}, P.champ('Fin de contrat, ' + a.nom, { type: 'date', value: a.au || '', 'data-cle': 'ea' + a.id }, maj('au'))),
          h('td.unite', {}, P.champ('Heures à faire, ' + a.nom, { type: 'number', min: 0, max: 3000, step: 'any', value: typeof a.cible === 'number' ? a.cible : '', placeholder: C.nombre(auto), 'data-cle': 'ec' + a.id }, function (v) { P.modifier('Heures à faire modifiées.', function () { if (v === '') delete a.cible; else a.cible = Math.max(0, +v); }); }), ' h'),
          h('td.unite', {}, P.champ('Droits à congé en jours, ' + a.nom, { type: 'number', min: 0, max: 366, step: 0.5, value: typeof a.conges === 'number' ? a.conges : '', placeholder: C.nombre(C.droitsConges(s, P.etat.annee, sans)), 'data-cle': 'ej' + a.id }, function (v) { P.modifier('Droits à congé modifiés.', function () { if (v === '') delete a.conges; else a.conges = Math.max(0, Math.min(366, +v)); }); }), ' j'),
          h('td', {}, supprimer(a.nom, function () { P.effacerAgent(s, a); })));
      })) : null,
      h('div.ligne', {}, P.bouton('Coller une liste', 'coller', function () { coller(s); }, { 'data-cle': 'coller' }), P.bouton('Ajouter un agent', 'plus', P.ajouterAgent, { 'data-cle': 'eplus' })));
  }
  function coller(s) {
    P.fenetre('Coller une liste', 'Depuis Excel ou un autre document', function (z, f) {
      var lu = [], t = h('textarea', { id: 'c-liste', rows: 9, placeholder: 'Agent 1\t100\nAgent 2\t80\nAgent 3\t50', oninput: function () { lire(); } }), avis = P.avisNoms(t, function () { lire(); }); function lire() { lu = C.lireEquipe(t.value); etat.textContent = lu.length ? P.pluriel(lu.length, 'personne reconnue', 'personnes reconnues') + ' : ' + lu.slice(0, 5).map(function (x) { return x.nom + ' (' + x.quotite + ' %)'; }).join(', ') + (lu.length > 5 ? '…' : '') : ''; ok.disabled = avis.verifier() || !lu.length; } var etat = h('p.note', { 'aria-live': 'polite' });
      var ok = P.bouton('Ajouter à l’équipe', 'plus', function () { f.fermer(); P.modifier(P.pluriel(lu.length, 'personne ajoutée', 'personnes ajoutées') + '. Vérifier les postes et les contrats.', function () { P.ajouterEquipe(s, lu); }); }, { classe: 'plein', disabled: true });
      z.appendChild(h('p', {}, 'Un prénom ou un numéro par ligne, jamais de nom de famille. Le temps de travail peut suivre dans la colonne d’à côté ; sinon, 100 %.')); z.appendChild(h('label', { for: 'c-liste' }, 'Liste')); z.appendChild(t); z.appendChild(avis); z.appendChild(etat); z.appendChild(h('div.ligne', {}, ok)); setTimeout(function () { t.focus(); }, 0);
    });
  }
  P.ajouterEquipe = function (s, l) { l.forEach(function (x, i) { s.agents.push({ id: P.id('a') + i.toString(36), nom: C.nomUnique(x.nom, s.agents), postes: s.postes.map(function (p) { return p.id; }), quotite: x.quotite, statut: 'fonctionnaire' }); }); };
  function blocCreneaux(s) {
    return section('Horaires', 'Un créneau est une plage de travail qui porte un nom. Écrire les horaires comme 9h30-13h30 / 14h30-18h30. Cocher « Pause incluse » seulement si l’agent reste à disposition pendant ses 20 minutes, par roulement : elles comptent alors comme du travail. Sinon, écrire deux plages.',
      tableau(['Nom', 'Poste', 'Horaires', 'Durée', 'Pause incluse', ''], s.creneaux.map(function (c, i) {
        return h('tr', {}, h('td', {}, P.champ('Nom du créneau ' + (i + 1), { value: c.nom, maxlength: 40, 'data-cle': 'cn' + c.id }, function (v) { P.modifier('Créneau modifié.', function () { c.nom = v.trim() || 'Créneau'; }); })), h('td', {}, choixPoste(s, c.poste, 'Poste du créneau ' + c.nom, 'cp' + c.id, function (v) { P.modifier('Créneau modifié.', function () { c.poste = v; }); })),
          h('td', {}, P.champ('Horaires de ' + c.nom, { value: C.ecrirePlages(c.plages), size: 34, 'data-cle': 'ch' + c.id }, function (v, el) { var p = C.lirePlages(v); if (!p) return refuse(el, 'Horaires non compris. Exemple : 8h30-12h / 13h-17h30.'); P.modifier('Horaires modifiés partout où ce créneau sert.', function () { c.plages = p; }); })),
          h('td.unite', {}, C.duree(C.heuresCreneau(c))), h('td.mil', {}, P.champ('Pause incluse, ' + c.nom, { type: 'checkbox', checked: !!c.pause, 'data-cle': 'cq' + c.id }, function (v) { P.modifier('Créneau modifié.', function () { c.pause = v; }); })),
          h('td', {}, supprimer(c.nom, function () { P.modifier('Créneau supprimé, les jours concernés passent en repos.', function () { s.creneaux.splice(i, 1); s.types.forEach(function (t) { Object.keys(t.grille).forEach(function (k) { t.grille[k] = t.grille[k].map(function (x) { return x === c.id ? '' : x; }); }); }); Object.keys(s.exceptions).forEach(function (k) { if (s.exceptions[k] === c.id) s.exceptions[k] = ''; }); }); })));
      })), P.bouton('Ajouter un créneau', 'plus', function () { P.modifier('Créneau ajouté.', function () { s.creneaux.push({ id: P.id('c'), nom: 'Nouveau créneau', poste: s.postes[0].id, plages: [[9, 12], [13, 17]] }); }); }, { 'data-cle': 'cplus' }));
  }
  function blocFermes(s) {
    var f = C.feries(P.etat.annee), autres = s.fermes.filter(function (d) { return !f[C.jourDe(d)]; }).sort(), d = h('input', { type: 'date', id: 'r-fe', min: P.etat.annee + '-01-01', max: P.etat.annee + '-12-31' });
    var bascule = function (iso, oui) { P.modifier(oui ? 'Jour fermé.' : 'Jour ouvert.', function () { s.fermes = s.fermes.filter(function (x) { return x !== iso; }); if (oui) s.fermes.push(iso); }); };
    return section('Jours fermés', 'Cocher les jours fériés où le service ferme.', h('div.coches', {}, Object.keys(f).sort(function (a, b) { return a - b; }).map(function (j) { var iso = C.isoDe(+j); return h('label', {}, P.champ(f[j] + ' fermé', { type: 'checkbox', checked: s.fermes.indexOf(iso) >= 0, 'data-cle': 'fe' + iso }, function (v) { bascule(iso, v); }), h('span', { 'aria-hidden': 'true' }, f[j] + ', ' + P.dateLongue(+j))); })),
      autres.length ? h('ul.puces', {}, autres.map(function (iso) { return h('li', {}, P.dateLongue(C.jourDe(iso)), supprimer('la fermeture du ' + P.dateLongue(C.jourDe(iso)), function () { bascule(iso, false); })); })) : null,
      h('div.ligne', {}, h('label', { for: 'r-fe' }, 'Autre fermeture'), d, P.bouton('Ajouter', 'plus', function () { if (C.jourDe(d.value) === null || C.anneeDe(C.jourDe(d.value)) !== P.etat.annee) return P.message('Choisir une date de ' + P.etat.annee + '.', false, true); bascule(d.value, true); })));
  }
  /* RG-34 — La délibération : elle se note, l'outil ne la lit pas. « Dans l'outil » met en face ce qu'il compte vraiment. */
  function blocDeliberation(s) {
    var d = s.deliberation, prive = s.agents.length && s.agents.every(function (a) { return a.statut === 'prive'; }), autres = P.etat.services.filter(function (x) { return x !== s && !x.deliberation; });
    var noter = function () { saisirTexte(s, d || { nature: prive ? 'accord' : 'deliberation', le: '', avis: '', titre: '', lieu: '', points: {} }); };
    if (!d) return section('La délibération', 'Elle autorise le temps annualisé, et fixe ce que les textes laissent à décider. En droit privé, c’est un accord collectif.',
      h('p.delib-vide', {}, h('b', {}, 'Pas encore notée.'), ' Sans elle, les heures se calculent, mais rien ne les autorise.'), h('div.ligne', {}, P.bouton('Noter la délibération', 'plus', noter, { 'data-cle': 'dl-plus', classe: 'plein' })));
    var l = C.points(s), reste = l.filter(function (p) { return !p.etat; }), j = function (c, u) { var v = s.seuils[c]; return C.nombre(v) + ' ' + u; };
    var ici = { cycles: j('jourMax', 'h par jour') + ', ' + j('semaineMax', 'h par semaine au plus') + ', ' + j('repos', 'h de repos'), absence: s.options && s.options.absence === 'forfait' ? 'un forfait de ' + j('forfaitAbsence', 'h') : 'les heures prévues', preavis: s.seuils.preavis ? P.jours(s.seuils.preavis) : 'aucun préavis', sous: j('annuel', 'h') };
    return section('La délibération', null,
      h('p', {}, h('b', {}, C.nommerTexte(d) + ' du ' + P.jourMois(C.jourDe(d.le), true)), d.titre ? ', « ' + d.titre + ' »' : '', '. ', d.nature === 'accord' ? '' : d.avis ? 'Avis du comité social territorial le ' + P.jourMois(C.jourDe(d.avis), true) + '. ' : 'Date de l’avis du comité social territorial à noter. ', d.lieu ? ['À lire : ', /^https:\/\/[^\s"'<>]+$/.test(d.lieu) ? h('a', { href: d.lieu, target: '_blank', rel: 'noopener noreferrer' }, d.lieu) : d.lieu] : ''),
      h('div.ligne', {}, P.bouton('Corriger', null, noter, { 'data-cle': 'dl-cor' }), autres.length ? P.bouton('La même pour ' + (autres.length > 1 ? autres.length + ' autres services' : autres[0].nom), 'copie', function () { P.modifier('Délibération notée aussi pour ' + autres.map(function (x) { return x.nom; }).join(', ') + '.', function () { autres.forEach(function (x) { x.deliberation = JSON.parse(JSON.stringify(d)); }); }); }, { 'data-cle': 'dl-copie' }) : null),
      h('p.delib-reste', { role: 'status' }, reste.length === l.length ? [h('b', {}, 'Rien n’est encore noté.'), ' Dire, point par point, ce que le texte fixe.'] : reste.length ? [h('b', {}, P.pluriel(reste.length, 'point', 'points') + ' à décider'), ' : ' + reste.map(function (p) { return p.nom.toLowerCase(); }).join(' ; ') + '.'] : h('b', {}, 'Tout est décidé.')),
      h('div.points', {}, l.map(function (p) {
        return h('div.regle.pt-' + (p.etat || 'att'), {}, h('div', {}, h('b', {}, p.nom), h('p', {}, p.sens + (ici[p.cle] ? ' Dans l’outil : ' + ici[p.cle] + '.' : '')), p.aVerifier ? h('p.a-verifier', {}, 'L’outil s’écarte ici de la règle commune : la délibération doit le prévoir.') : null),
          h('div.segment', { role: 'group', 'aria-label': p.nom }, [['fixe', 'Fixé'], ['', 'Pas encore'], ['sans', 'Sans objet']].map(function (c) { return h('button', { type: 'button', 'aria-pressed': String(p.etat === c[0]), 'data-cle': 'dl-' + p.cle + (c[0] || 'non'), onclick: function () { P.modifier(p.nom + ' : ' + c[1].toLowerCase() + '.', function () { if (c[0]) s.deliberation.points[p.cle] = c[0]; else delete s.deliberation.points[p.cle]; }); } }, c[1]); })));
      })));
  }
  function saisirTexte(s, d) {
    P.fenetre(s.deliberation ? 'Corriger' : 'Noter la délibération', s.nom, function (z, f) {
      var champ = function (id, nom, attrs, aide) { attrs.id = id; attrs['data-cle'] = id; return h('div.champ', {}, h('label', { for: id }, nom), h('input', attrs), aide ? h('p.note', {}, aide) : null); }, v = function (id) { return document.getElementById(id).value.trim(); }, faux = h('p.faux', { role: 'alert' });
      z.appendChild(h('div.champ', {}, h('label', { for: 'dl-nature' }, 'Quel texte ?'), h('select', { id: 'dl-nature' }, [['deliberation', 'Délibération'], ['accord', 'Accord collectif, en droit privé']].map(function (o) { return h('option', { value: o[0], selected: o[0] === d.nature }, o[1]); }))));
      z.appendChild(champ('dl-le', 'Votée, ou signé, le', { type: 'date', value: d.le }));
      z.appendChild(champ('dl-avis', 'Avis du comité social territorial', { type: 'date', value: d.avis }, 'Pour une délibération : il vient avant le vote.'));
      z.appendChild(champ('dl-titre', 'Son titre', { value: d.titre, maxlength: 160, placeholder: 'Temps de travail des services annualisés' }));
      z.appendChild(champ('dl-lieu', 'Où la lire', { value: d.lieu, maxlength: 300, placeholder: 'https://…' }, 'L’adresse de la page où elle est publiée, ou le dossier où elle est rangée. Le fichier lui-même reste à sa place.'));
      z.appendChild(faux);
      z.appendChild(h('div.ligne', {}, P.bouton('Noter', 'ok', function () {
        var le = v('dl-le'), avis = v('dl-avis'), vrai = new Date(), auj = vrai.getFullYear() + '-' + ('0' + (vrai.getMonth() + 1)).slice(-2) + '-' + ('0' + vrai.getDate()).slice(-2), e = !C.jourDe(le) ? 'Il manque la date du vote, ou de la signature.' : le > auj ? 'Cette date n’est pas encore passée : la noter une fois le texte voté.' : avis && avis > le ? 'L’avis du comité vient avant le vote : vérifier les deux dates.' : '';
        if (e) { faux.textContent = e; return; } var n = { nature: v('dl-nature'), le: le, avis: avis, titre: v('dl-titre'), lieu: v('dl-lieu'), points: d.points }; f.fermer(); P.modifier('Délibération notée. Dire maintenant ce qu’elle fixe.', function () { s.deliberation = n; });
      }, { classe: 'plein', 'data-cle': 'dl-ok' }), s.deliberation ? P.bouton('Retirer', 'corbeille', function () { f.fermer(); P.modifier('Délibération retirée.', function () { s.deliberation = null; }); }, { 'data-cle': 'dl-retirer' }) : null));
    });
  }
  function blocRegles(s) {
    var o = s.options || (s.options = { absence: 'planning', absencePrive: 'moyenne', fractionnement: true });
    var groupes = [['Les heures de l’année', [
      ['annuel', 'Durée annuelle à temps complet', 'h', 'Durée légale, congés et jours fériés déjà retirés. Une délibération peut la réduire pour des sujétions particulières, comme la nuit ou le dimanche.'],
      ['tolerance', 'Écart accepté', 'h', 'Un choix de l’outil, sans texte derrière : en dessous, l’année est dite équilibrée.'],
      ['forfaitAbsence', 'Journée d’absence au forfait, à temps complet', 'h', 'Sert seulement si la délibération a choisi le forfait. Le Conseil d’État admet 7 h (4 novembre 2020, n° 426093). À temps partiel, l’outil prend la durée moyenne des journées de la personne.']]],
    ['Les repos et les durées', [
      ['repos', 'Repos entre deux journées, au moins', 'h', 'Décret n° 2000-815, article 3. Même durée dans le code du travail.'],
      ['reposHebdo', 'Repos de suite chaque semaine, au moins', 'h', 'Même article. Il comprend en principe le dimanche.'],
      ['jourMax', 'Travail par jour, au plus', 'h', 'Même article.'],
      ['amplitude', 'Étendue de la journée, au plus', 'h', 'Du début à la fin, coupures comprises. En droit privé, l’outil retient 13 h, ce qui reste après 11 h de repos.'],
      ['pauseApres', 'Pause de 20 minutes à partir de', 'h', 'Heures d’affilée. Une coupure plus courte que 20 minutes ne compte pas comme une pause.'],
      ['semaineMax', 'Travail par semaine, au plus', 'h', 'Heures supplémentaires comprises.'],
      ['moyenne', 'Moyenne sur 12 semaines, au plus', 'h', 'Une semaine entière de congé ou d’absence est sautée : elle est neutre pour ce calcul (directive 2003/88/CE, article 16).'],
      ['joursReposPrive', 'Droit privé : jours de repos de suite', 'j', 'Convention des organismes de tourisme, article 16. Mettre 1 si un accord prévoit autre chose.']]],
    ['Les congés et les changements', [
      ['absenceMax', 'Congé : jours de suite, au plus', 'j', 'Agents publics : décret n° 85-1250, article 4, week-ends compris. Le congé bonifié et le compte épargne-temps ont leurs propres règles. Mettre 0 pour ne pas contrôler.'],
      ['preavis', 'Préavis avant de changer un horaire', 'j', 'Agents publics : aucun délai national, c’est au service de le fixer. Le Conseil d’État a admis 7 jours, et 4 en cas d’urgence (21 juin 2021, n° 437768). Droit privé : 7 jours sauf accord, même si la case reste à 0.']]]];
    return h('div', {}, blocDeliberation(s), section('Règles de calcul', 'Ces règles servent à tous les calculs du service, et chaque fiche les cite. À ajuster selon la délibération ou, en droit privé, selon l’accord collectif.',
      h('div.regle', {}, h('div', {}, h('label', { for: 'o-abs' }, 'Une journée d’absence compte'), h('p', {}, 'Sans délibération, les heures prévues ce jour-là. Le forfait demande une délibération, et joue dans les deux sens : une longue journée compte moins, une courte compte plus. Même règle pour les fonctionnaires et les contractuels.')), h('select', { id: 'o-abs', 'data-cle': 'o-abs', onchange: function (e) { var v = e.target.value; P.modifier('Décompte des absences modifié pour ce service.', function () { o.absence = v; }); } }, [['planning', 'les heures prévues au planning'], ['forfait', 'au forfait, 7 h à temps complet']].map(function (x) { return h('option', { value: x[0], selected: x[0] === o.absence }, x[1]); }))),
      s.agents.some(function (a) { return a.statut === 'prive'; }) ? h('div.regle', {}, h('div', {}, h('label', { for: 'o-absp' }, 'Droit privé : une journée d’absence compte'), h('p', {}, 'La durée moyenne, sauf accord plus favorable (Cour de cassation, 3 juin 2026, n° 24-19.545).')), h('select', { id: 'o-absp', 'data-cle': 'o-absp', onchange: function (e) { var v = e.target.value; P.modifier('Décompte des absences modifié pour le droit privé.', function () { o.absencePrive = v; }); } }, [['moyenne', 'la durée moyenne, 7 h à temps complet'], ['planning', 'les heures prévues au planning']].map(function (x) { return h('option', { value: x[0], selected: x[0] === (o.absencePrive || 'moyenne') }, x[1]); }))) : null,
      h('div.regle', {}, h('div', {}, h('label', { for: 'o-frac' }, 'Déduire les jours de fractionnement'), h('p', {}, 'Agents publics : 5 à 7 jours de congé pris hors du 1er mai au 31 octobre donnent 1 jour de plus, 8 jours ou davantage en donnent 2 (décret n° 85-1250). Un jour vaut la durée moyenne des journées de la personne (Conseil d’État, 4 décembre 2023, n° 457244).')), h('input', { type: 'checkbox', id: 'o-frac', checked: o.fractionnement !== false, 'data-cle': 'o-fr', onchange: function (e) { var v = e.target.checked; P.modifier('Jours de fractionnement : ' + (v ? 'déduits.' : 'non déduits.'), function () { o.fractionnement = v; }); } })),
      groupes.map(function (g) { return [h('h3', {}, g[0]), g[1].map(function (x) {
        return h('div.regle', {}, h('div', {}, h('label', { for: 'rg-' + x[0] }, x[1]), h('p', {}, x[3])), h('span.unite', {}, h('input', { type: 'number', id: 'rg-' + x[0], 'data-cle': 'rg-' + x[0], min: 0, max: 3000, step: 'any', value: s.seuils[x[0]], onchange: function (e) { var v = +e.target.value; if (!(v > 0) && (e.target.value === '' || v < 0 || ['tolerance', 'absenceMax', 'preavis'].indexOf(x[0]) < 0)) return refuse(e.target, 'Un nombre est attendu.'); P.modifier('Règle modifiée pour ce service.', function () { s.seuils[x[0]] = v; }); } }), ' ' + x[2])); })]; })));
  }
})();
