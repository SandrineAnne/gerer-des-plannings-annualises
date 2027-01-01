/* Planning 1607 — boîte à outils de l'écran : fabrication des éléments, fenêtres, messages, état et annulation.
   Toute donnée saisie ou importée passe par textContent : rien n'est jamais interprété comme du HTML. */
(function () {
  'use strict';
  var C = window.Coeur, P = window.P = { version: APP_VERSION, etat: null, vue: { ecran: 'semaine', service: 0, semaine: 0, agent: null, type: null, mode: 'semaine', jour: null, reglage: 'equipe' }, sale: 0 };
  var ICONES = {
    vague: 'M2 8c2.5-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-2.800M2 14c2.500-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-2.800M2 20c2.500-3 5-3 7.500 0s5 3 7.500 0 4-2.500 5-2.800',
    repere: 'M12 21.500s7-6.300 7-11.800A7 7 0 0 0 5 9.700C5 15.200 12 21.500 12 21.500zM12 12.200a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    cartable: 'M4 9.500A2.500 2.500 0 0 1 6.500 7h11A2.500 2.500 0 0 1 20 9.500V20H4zM8.500 7V5.500A2 2 0 0 1 10.500 3.500h3a2 2 0 0 1 2 2V7M4 13.500h16M10 12v3.200h4V12',
    feuille: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
    semaine: 'M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7M8 14h3M13 14h3', annee: 'M4 20V11M9.300 20V5M14.600 20v-7M20 20V8', type: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7',
    agent: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.500c.8-4 4-6 8-6s7.200 2 8 6', reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400zM9 19.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z',
    gauche: 'M14.500 5l-7 7 7 7', droite: 'M9.500 5l7 7-7 7', annuler: 'M8.500 5L4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3', enregistrer: 'M12 4v11M7.500 10.800L12 15.300l4.500-4.500M4.500 19.500h15', ouvrir: 'M12 15.500v-11M7.500 8.800L12 4.300l4.500 4.500M4.500 19.500h15',
    tableur: 'M4 4h16v16H4zM4 9.300h16M4 14.600h16M10 4v16', imprimer: 'M7 9V3.500h10V9M7 17H4V9h16v8h-3M7 14h10v6.500H7z', fermer: 'M6 6l12 12M18 6L6 18', ok: 'M5 12.500l4.500 4.500L19 7.500', alerte: 'M12 4L2.800 20h18.400zM12 10v4.500M12 17.300v.2', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', corbeille: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13', copie: 'M8 8h12v12H8zM4 16V4h12', remettre: 'M20.500 3.500L10 14M20.500 3.500L14.500 21 10 14 3 9.500z', fiche: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', coller: 'M8 5H5v16h14V5h-3M9 3h6v4H9zM9 12h6M9 16h4'
  };
  P.icone = function (nom) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); p.setAttribute('d', ICONES[nom] || ''); s.appendChild(p); return s;
  };
  /* h('div.classe', { attributs }, enfants…) */
  var h = P.h = function (nom, attrs) {
    var b = nom.split('.'), e = document.createElement(b[0] || 'div'); if (b.length > 1) e.className = b.slice(1).join(' ');
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'style') Object.keys(v).forEach(function (s) { e.style.setProperty(s, v[s]); });
      else if (k === 'value' || k === 'checked') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) ajoute(e, arguments[i]);
    return e;
  };
  function ajoute(e, x) { if (x === null || x === undefined || x === false) return; if (Array.isArray(x)) x.forEach(function (y) { ajoute(e, y); }); else e.appendChild(typeof x === 'object' ? x : document.createTextNode(String(x))); }
  P.bouton = function (texte, icone, action, options) {
    var o = options || {}, a = { type: 'button', onclick: action }; Object.keys(o).forEach(function (k) { if (k !== 'classe') a[k] = o[k]; });
    return P.h('button.bt' + (o.classe ? '.' + o.classe : ''), a, icone ? P.icone(icone) : null, texte ? P.h('span', {}, texte) : null);
  };
  P.pluriel = function (n, un, plusieurs) { return n + '\u00a0' + (n > 1 ? plusieurs : un); };
  P.nettoyer = function (h) { return C.duree(Math.round(h * 2) / 2); };
  P.jourMois = function (j, annee) { var d = C.dateDe(j), n = d.getUTCDate(); return (n === 1 ? '1er' : n) + ' ' + C.MOIS[d.getUTCMonth()] + (annee ? ' ' + d.getUTCFullYear() : ''); };
  P.dateLongue = function (j) { return C.JOURS[C.jourSemaine(j)] + ' ' + P.jourMois(j); };
  P.id = function (prefixe) { return prefixe + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); };

  /* ---------- État ---------- */
  P.service = function () { return P.etat.services[P.vue.service] || P.etat.services[0]; };
  P.aujourdhui = function () { if (P.etat.demo) return C.jourDe(P.etat.demo); var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
  P.semaines = function () { return C.semainesDe(P.etat.annee); };
  P.semaineDuJour = function () { var s = P.semaines(), i = (C.lundiDe(P.aujourdhui()) - s[0].lundi) / 7; return i >= 0 && i < s.length ? i : 0; };
  var pile = [], memoire = {};
  /* Un calcul lourd (toute l'année, toute l'équipe) n'est refait qu'après une modification. */
  P.memo = function (cle, calcul) { var k = P.vue.service + '|' + cle; if (!Object.prototype.hasOwnProperty.call(memoire, k)) memoire[k] = calcul(); return memoire[k]; };
  P.modifier = function (message, action, sansJournal) {
    var avant = JSON.stringify(P.etat); pile.push(avant); if (pile.length > 40) pile.shift();
    action(); if (!sansJournal) noter(avant);
    P.sale++; memoire = {}; P.rendre();
    if (message) P.message(message, true);
  };
  /* RG-23 — Planning remis à l'équipe : ce que la modification change pour chaque personne est noté dans le journal du service. */
  function noter(avant) {
    var ancien = null;
    P.etat.services.forEach(function (s) {
      if (!s.remis) return; ancien = ancien || JSON.parse(avant);
      var o = ancien.annee === P.etat.annee ? C.parId(ancien.services, s.id) : null;
      if (o && o.remis && JSON.stringify(o) !== JSON.stringify(s)) s.journal = C.changements(o, s, P.etat.annee, C.isoDe(P.aujourdhui()));
    });
  }
  P.annuler = function () { if (!pile.length) return; P.etat = JSON.parse(pile.pop()); P.sale++; memoire = {}; P.rendre(); P.message('Modification annulée.'); };
  P.annulable = function () { return pile.length > 0; };
  P.auDebut = function () { P.vue.service = 0; P.vue.agent = null; P.vue.type = null; P.vue.semaine = P.semaineDuJour(); P.vue.jour = null; };
  P.charger = function (etat) { P.etat = etat; pile = []; memoire = {}; P.sale = 0; P.auDebut(); P.rendre(); };
  /* Les points à régler d'une semaine : manques d'effectif, repos et durées. */
  P.points = function (i) {
    return P.memo('pts' + i, function () {
      var s = P.service(), A = P.etat.annee, l = P.semaines()[i].lundi, al = [];
      s.agents.forEach(function (a) { C.alertesAgent(s, A, a, l, s.seuils).forEach(function (x) { al.push({ agent: a, x: x }); }); });
      return { trous: P.regrouper(C.trousSemaine(s, A, l)), alertes: al };
    });
  };
  P.nbPoints = function (i) { var p = P.points(i); return p.trous.length + p.alertes.length; };

  /* ---------- Messages et fenêtres ---------- */
  var minuterie = null;
  P.message = function (texte, annulable, erreur) {
    var z = document.getElementById('messages'); z.textContent = '';
    var m = P.h('div.msg' + (erreur ? '.err' : ''), {}, P.icone(erreur ? 'alerte' : 'ok'), P.h('span', {}, texte), annulable ? P.h('button.lien', { type: 'button', onclick: P.annuler }, 'Annuler') : null);
    z.appendChild(m); clearTimeout(minuterie); minuterie = setTimeout(function () { if (z.firstChild === m) z.textContent = ''; }, erreur ? 12000 : 7000);
  };
  var ouverte = null;
  /* Une seule fenêtre à la fois. Échap ferme et rend le focus. « ancre » : la fenêtre s'ouvre près de l'élément cliqué. */
  P.fenetre = function (titre, sousTitre, remplir, ancre) {
    if (ouverte) ouverte.fermer(true);
    var retour = document.activeElement && document.activeElement.getAttribute('data-cle');
    var corps = P.h('div.f-corps'), boite = P.h('div.fen' + (ancre ? '.pres' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'f-titre', tabindex: '-1' },
      P.h('div.f-tete', {}, P.h('div', {}, P.h('h2', { id: 'f-titre' }, titre), sousTitre ? P.h('p', {}, sousTitre) : null), P.h('button.bt.rond', { type: 'button', 'aria-label': 'Fermer', onclick: function () { f.fermer(); } }, P.icone('fermer'))), corps);
    var voile = P.h('div.voile' + (ancre ? '.clair' : ''), { onmousedown: function (e) { if (e.target === voile) f.fermer(); } }, boite);
    var f = {
      corps: corps,
      fermer: function (sansFocus) { if (!voile.parentNode) return; voile.parentNode.removeChild(voile); document.removeEventListener('keydown', clavier, true); ouverte = null; if (!sansFocus && retour) P.focus(retour); },
      refaire: function () { corps.textContent = ''; remplir(corps, f); if (ancre) placer(boite, ancre); }
    };
    function clavier(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); f.fermer(); return; }
      if (e.key !== 'Tab') return;
      var l = Array.prototype.filter.call(boite.querySelectorAll('button,input,select,a[href],textarea'), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!l.length) return;
      if (e.shiftKey && (document.activeElement === l[0] || document.activeElement === boite)) { e.preventDefault(); l[l.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
    }
    document.body.appendChild(voile); document.addEventListener('keydown', clavier, true); ouverte = f; f.refaire(); boite.focus();
    return f;
  };
  function placer(boite, a) {
    if (window.innerWidth < 720) return; // sur téléphone, la feuille de style la colle en bas de l'écran
    var r = a, l = boite.offsetWidth, h = boite.offsetHeight, x = Math.min(Math.max(8, r.left), window.innerWidth - l - 8), y = r.bottom + 6;
    if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 6 > 8 ? r.top - h - 6 : window.innerHeight - h - 8);
    boite.style.left = x + 'px'; boite.style.top = y + 'px';
  }
  P.focus = function (cle) { var e = document.querySelector('[data-cle="' + String(cle).replace(/["\\]/g, '') + '"]'); if (e) e.focus({ preventScroll: true }); };

  P.telecharger = function (contenu, type, nom) {
    try {
      var u = URL.createObjectURL(new Blob([contenu], { type: type })), a = P.h('a', { href: u, download: nom }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      P.message('Fichier « ' + nom + ' » envoyé dans les Téléchargements.'); return true;
    } catch (e) { P.message('Le téléchargement a été bloqué par le navigateur (E-FICHIER-04). Essayer avec Edge ou Firefox, fichier ouvert depuis le poste.', false, true); return false; }
  };

  /* Ligne d'eau : un flotteur par demi-heure, plein si l'effectif y est, rouge s'il manque quelqu'un. */
  P.ligneEau = function (couv, de, a) {
    var l = P.h('div.eau', { 'aria-hidden': 'true' });
    for (var h = de; h < a - 1e-9; h += C.PAS) {
      var p = null; couv.pas.forEach(function (x) { if (Math.abs(x.h - h) < 1e-9) p = x; });
      l.appendChild(P.h('i' + (!p || !p.mini ? '.vide' : p.n >= p.mini ? '' : p.n ? '.moins' : '.zero')));
    }
    return l;
  };
  /* La ligne d'eau de l'année : un flotteur par semaine, à la couleur de sa semaine type. Elle sert à se repérer et à se déplacer ;
     dans l'écran des semaines types, elle sert de pinceau. */
  P.ruban = function (o) {
    var s = P.service(), sems = P.semaines(), cours = P.semaineDuJour(), mois = [], prec = '', boutons;
    sems.forEach(function (x) { var d = C.dateDe(x.lundi + 3), cle = d.getUTCFullYear() + '-' + d.getUTCMonth(); if (cle !== prec) { mois.push({ nom: C.MOIS[d.getUTCMonth()], n: 0 }); prec = cle; } mois[mois.length - 1].n++; });
    boutons = sems.map(function (x) {
      var t = C.parId(s.types, s.semaines[x.i]) || {}, nom = 'Semaine ' + x.num + ', du ' + P.jourMois(x.lundi) + ' : ' + t.nom;
      return h('button.fl.t' + t.teinte + (x.i === o.actif ? '.actif' : '') + (x.i === cours ? '.cours' : '') + (o.type && o.type !== t.id ? '.pale' : ''), { type: 'button', 'data-cle': 'w' + x.i, 'data-i': x.i, 'aria-label': nom, 'aria-current': x.i === o.actif ? 'true' : null, title: nom, tabindex: o.actif === undefined || x.i === o.actif ? null : '-1', onclick: function () { o.choisir(x.i); } }, h('span', {}, x.num));
    });
    var z = h('div.ruban', { 'data-defile': 'ruban' + (o.type ? 't' : ''), 'data-tuto': o.type ? 'calendrier' : 'ruban', role: 'group', 'aria-label': o.nom },
      h('div.rb-mois', { 'aria-hidden': 'true' }, mois.map(function (m) { return h('span', { style: { 'flex-grow': m.n } }, m.n > 1 ? m.nom : ''); })), h('div.rb-fl', {}, boutons));
    z.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], i = +(e.target.getAttribute('data-i') || -1); if (!d || i < 0) return; e.preventDefault(); if (o.type) { if (boutons[i + d]) boutons[i + d].focus(); } else if (boutons[i + d]) { o.choisir(i + d); P.focus('w' + (i + d)); } });
    if (!o.type) setTimeout(function () { // les repères rouges arrivent juste après l'affichage, pour ne pas faire attendre
      if (!z.isConnected) return;
      boutons.forEach(function (b, i) { var n = P.nbPoints(i); if (n) { b.classList.add('pt'); b.setAttribute('aria-label', b.getAttribute('aria-label') + ', ' + P.pluriel(n, 'point à régler', 'points à régler')); b.title += '. ' + P.pluriel(n, 'point à régler', 'points à régler'); } });
      if (z.scrollWidth > z.clientWidth && boutons[o.actif]) z.scrollLeft = boutons[o.actif].offsetLeft - z.clientWidth / 2;
    }, 0);
    return z;
  };
  P.segment = function (nom, choix, actuel, choisir) {
    return h('div.segment', { role: 'group', 'aria-label': nom }, choix.map(function (c) { return h('button', { type: 'button', 'aria-pressed': String(c[0] === actuel), 'data-cle': 'sg' + c[0], onclick: function () { choisir(c[0]); } }, c[1]); }));
  };
  /* Deux manques qui se suivent sur le même poste se lisent comme un seul. */
  P.regrouper = function (trous) {
    var r = []; trous.forEach(function (t) { var d = r[r.length - 1]; if (d && d.jour === t.jour && d.poste === t.poste && d.a === t.de) { d.a = t.a; d.manque = Math.max(d.manque, t.manque); } else r.push({ jour: t.jour, poste: t.poste, de: t.de, a: t.a, manque: t.manque }); });
    return r;
  };
  P.rangPoste = function (id) { var i = P.service().postes.map(function (p) { return p.id; }).indexOf(id); return i < 0 ? 3 : Math.min(i, 3); };
  P.nomPoste = function (id) { return (C.parId(P.service().postes, id) || { nom: '' }).nom; };
  P.etatCompteur = function (k) { return k.etat === 'ok' ? 'Équilibré' : k.etat === 'trop' ? P.nettoyer(k.net) + ' en trop' : k.etat === 'conges' ? P.jours(k.congesAPoser) + ' à poser' : P.nettoyer(-k.ecart) + ' à placer'; };
  P.jours = function (n) { return C.nombre(n) + '\u00a0' + (n >= 2 ? 'jours' : 'jour'); };
  /* Ce qui retire une personne du planning ce jour-là, l'absence avant le congé. */
  P.retraits = function (s, a, jour) { return s.absences.filter(function (x) { return x.agent === a.id && jour >= C.jourDe(x.du) && jour <= C.jourDe(x.au); }).sort(function (x, y) { return (x.motif === 'conge') - (y.motif === 'conge'); }); };
  /* Semaines entièrement passées dont le service n'a pas encore confirmé les heures (RG-30). */
  P.aVerifier = function (s) { var v = s.verifiees || [], auj = P.aujourdhui(), A = P.etat.annee; return P.semaines().filter(function (x) { return x.lundi + 6 < auj && v.indexOf(C.isoDe(x.lundi)) < 0 && s.agents.some(function (a) { for (var j = 0; j < 7; j++) if (C.anneeDe(x.lundi + j) === A && C.affectation(s, A, a, x.lundi + j).creneau) return true; return false; }); }); };
})();
