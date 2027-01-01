/* Planning 1607 — fichiers : relecture d'une sauvegarde et tables de l'export Excel.
   Cœur pur : reçoit et rend des objets, n'ouvre et n'écrit rien. */
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./regles.js'));
  else racine.Fichier = fabrique(racine.Coeur);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  var MAX = { journal: 600, verifiees: 60, reels: 20000, services: 20, agents: 200, creneaux: 60, types: 40, absences: 4000, exceptions: 40000 };

  function texte(v, max) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').slice(0, max || 80) : ''; }
  function nombre(v, min, max, defaut) { return typeof v === 'number' && isFinite(v) && v >= min && v <= max ? v : defaut; }
  function date(v) { return C.jourDe(v) !== null ? v : ''; }
  function liste(v, max) { return Array.isArray(v) ? v.slice(0, max) : []; }

  /* RG-15 — Un fichier reçu est suspect : on n'en garde que ce qui est attendu, reconstruit champ par champ.
     Rend { etat, version } ou { erreur, code }. « version » : celle de l'outil qui a produit la sauvegarde, vide si elle est inconnue. */
  function relire(brut) {
    var d;
    try { d = JSON.parse(brut); } catch (e) { return { code: 'E-FICHIER-01', erreur: 'Ce fichier n’est pas une sauvegarde lisible.' }; }
    if (!d || d.outil !== 'planning-1607') return { code: 'E-FICHIER-02', erreur: 'Ce fichier ne vient pas de Planning 1607.' };
    var annee = nombre(d.annee, 2000, 2100, 0);
    if (!annee || !Array.isArray(d.services) || !d.services.length) return { code: 'E-FICHIER-03', erreur: 'La sauvegarde est incomplète : aucun service trouvé.' };
    var version = /^\d+\.\d+\.\d+$/.test(d.version) ? d.version : '';
    return { version: version, etat: { outil: 'planning-1607', annee: annee, nom: texte(d.nom, 120), demo: date(d.demo), services: liste(d.services, MAX.services).map(function (s) { return service(s || {}, annee, compare(version || '0.0.0', '0.4.0') < 0); }) } };
  }
  function compare(a, b) { var x = a.split('.').map(Number), y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }
  function plagesLues(l) { return liste(l, 5).filter(function (p) { return Array.isArray(p) && nombre(p[0], 0, 24, -1) >= 0 && nombre(p[1], 0, 24, -1) > p[0]; }).map(function (p) { return [p[0], p[1]]; }); }
  /* « ancien » : sauvegarde d'avant la 0.4.0. Le réglage des absences y était le forfait au départ : il est gardé, jamais changé en silence. */
  function service(s, annee, ancien) {
    var postes = liste(s.postes, 8).map(function (p) { return { id: texte(p.id, 40), nom: texte(p.nom) }; }).filter(function (p) { return p.id; });
    if (!postes.length) postes = [{ id: 'p1', nom: 'Poste' }];
    var connu = function (id) { return !!C.parId(postes, id); };
    var creneaux = liste(s.creneaux, MAX.creneaux).map(function (c) {
      return { id: texte(c.id, 40), nom: texte(c.nom), poste: connu(c.poste) ? c.poste : postes[0].id, plages: plagesLues(c.plages), pause: !!c.pause };
    }).filter(function (c) { return c.id && c.plages.length; });
    var agents = liste(s.agents, MAX.agents).map(function (a) {
      var r = { id: texte(a.id, 40), nom: texte(a.nom), postes: liste(a.postes, 8).filter(connu), quotite: nombre(a.quotite, 0, 100, 100), statut: Object.prototype.hasOwnProperty.call(C.STATUTS, a.statut) ? a.statut : 'fonctionnaire' };
      if (date(a.du)) r.du = a.du; if (date(a.au)) r.au = a.au;
      if (nombre(a.cible, 0, 3000, -1) >= 0) r.cible = a.cible;
      if (nombre(a.conges, 0, 366, -1) >= 0) r.conges = a.conges;
      return r;
    }).filter(function (a) { return a.id; });
    var types = liste(s.types, MAX.types).map(function (t) {
      var g = {}; agents.forEach(function (a) { g[a.id] = [0, 1, 2, 3, 4, 5, 6].map(function (j) { var v = t.grille && t.grille[a.id] && t.grille[a.id][j]; return C.parId(creneaux, v) ? v : ''; }); });
      return {
        id: texte(t.id, 40), nom: texte(t.nom), teinte: nombre(t.teinte, 0, 6, 0), grille: g,
        besoins: liste(t.besoins, 60).filter(function (b) { return b && connu(b.poste); }).map(function (b) {
          return { poste: b.poste, jours: liste(b.jours, 7).filter(function (j) { return [0, 1, 2, 3, 4, 5, 6].indexOf(j) >= 0; }), de: nombre(b.de, 0, 24, 9), a: nombre(b.a, 0, 24, 12), mini: nombre(b.mini, 0, 50, 1) };
        })
      };
    }).filter(function (t) { return t.id; });
    if (!types.length) types = [{ id: 't1', nom: 'Semaine type', teinte: 1, grille: {}, besoins: [] }];
    var exceptions = {}, n = 0;
    Object.keys(s.exceptions || {}).forEach(function (k) {
      var b = k.split('|'); if (b.length !== 2 || !C.parId(agents, b[0]) || !date(b[1]) || n++ > MAX.exceptions) return;
      var v = s.exceptions[k]; exceptions[k] = C.parId(creneaux, v) ? v : '';
    });
    var reels = {}; n = 0;
    Object.keys(s.reels || {}).forEach(function (k) {
      var b = k.split('|'), p = plagesLues(s.reels[k]); if (b.length !== 2 || !C.parId(agents, b[0]) || !date(b[1]) || !p.length || n++ > MAX.reels) return;
      reels[k] = p;
    });
    var d = s.deliberation, deliberation = null;
    if (d && typeof d === 'object' && date(d.le)) {
      deliberation = { nature: d.nature === 'accord' ? 'accord' : 'deliberation', le: d.le, avis: date(d.avis), titre: texte(d.titre, 160), lieu: texte(d.lieu, 300), points: {} };
      C.POINTS.forEach(function (p) { var v = d.points && Object.prototype.hasOwnProperty.call(d.points, p[0]) && d.points[p[0]]; if (v === 'fixe' || v === 'sans') deliberation.points[p[0]] = v; });
    }
    var regle = s.options && s.options.absence;
    var seuils = {}; Object.keys(C.SEUILS).forEach(function (k) { seuils[k] = nombre(s.seuils && s.seuils[k], 0, 3000, C.SEUILS[k]); });
    return {
      id: texte(s.id, 40) || 's', nom: texte(s.nom) || 'Service', icone: ['vague', 'repere', 'cartable', 'feuille'].indexOf(s.icone) >= 0 ? s.icone : 'feuille',
      postes: postes, creneaux: creneaux, agents: agents, types: types, seuils: seuils, options: { absence: regle === 'planning' || regle === 'forfait' ? regle : ancien ? 'forfait' : 'planning', absencePrive: (ancien ? regle : s.options && s.options.absencePrive) === 'planning' ? 'planning' : 'moyenne', fractionnement: !(s.options && s.options.fractionnement === false) }, exceptions: exceptions, reels: reels,
      semaines: C.semainesDe(annee).map(function (x) { var v = s.semaines && s.semaines[x.i]; return C.parId(types, v) ? v : types[0].id; }),
      fermes: liste(s.fermes, 366).filter(date), verifiees: liste(s.verifiees, MAX.verifiees).filter(function (x) { return date(x) && C.jourSemaine(C.jourDe(x)) === 0; }), remis: date(s.remis),
      journal: liste(s.journal, MAX.journal).filter(function (x) { return x && C.parId(agents, x.agent) && date(x.le) && date(x.du) && date(x.au); }).map(function (x) { var r = { le: x.le, agent: x.agent, du: x.du, au: x.au, avant: texte(x.avant, 160), apres: texte(x.apres, 160) }; if (nombre(x.preavis, 0, 400, -1) >= 0) r.preavis = x.preavis; return r; }),
      absences: liste(s.absences, MAX.absences).filter(function (a) { return a && C.parId(agents, a.agent) && date(a.du) && date(a.au) && a.du <= a.au; })
        .map(function (a) { return { agent: a.agent, du: a.du, au: a.au, motif: a.motif === 'conge' ? 'conge' : 'absence' }; }),
      deliberation: deliberation
    };
  }

  /* RG-16 — L'export range tout en tables simples (une ligne d'en-tête, une valeur par case) : prêtes pour Excel ou une base Grist. */
  function tables(etat, aujourdhui) {
    var A = etat.annee, d1 = C.jourDe(A + '-01-01'), d2 = C.jourDe(A + '-12-31'), fer = C.feries(A);
    var t = { Personnes: [['Service', 'Personne', 'Statut', 'Postes', 'Temps de travail (%)', 'Début', 'Fin', 'Heures à faire', 'Droits à congé (jours)']], Creneaux: [['Service', 'Créneau', 'Poste', 'Horaires', 'Durée (h)', 'Pause incluse']],
      Semaines_types: [['Service', 'Semaine type', 'Personne', 'Jour', 'Créneau']], Calendrier: [['Service', 'Lundi', 'Semaine', 'Semaine type']], Besoins: [['Service', 'Semaine type', 'Poste', 'Jour', 'De', 'À', 'Minimum']],
      Absences: [['Service', 'Personne', 'Du', 'Au', 'Type']], Planning: [['Service', 'Personne', 'Date', 'Jour', 'Situation', 'Créneau', 'Horaires', 'Heures comptées', 'Corrigé', 'Jour férié', 'Heures réelles saisies']],
      Compteurs: [['Service', 'Personne', 'Heures à faire', 'Heures prévues', 'Prévues jusqu’à ce jour', 'dont vérifiées', 'Écart', 'Dimanches travaillés', 'Jours fériés travaillés', 'Heures de dimanche', 'Heures de jour férié', 'Heures de nuit', 'Jours de congé posés', 'dont hors mai-octobre', 'Jours de fractionnement', 'Valeur d’un jour (h)', 'Droits à congé (jours)', 'Congés à poser (jours)', 'Congés à reporter (jours)']],
      Changements: [['Service', 'Personne', 'Noté le', 'Du', 'Au', 'Avant', 'Après', 'Jours de préavis']],
      Deliberations: [['Service', 'Nature', 'Date', 'Avis du comité', 'Titre', 'Où la lire', 'Point', 'État']] };
    var SIT = { travail: 'Travail', conge: 'Congé', absence: 'Absence', ferme: 'Fermé' };
    etat.services.forEach(function (s) {
      var nomPoste = function (id) { return (C.parId(s.postes, id) || {}).nom || ''; }, nomC = function (id) { return (C.parId(s.creneaux, id) || {}).nom || ''; }, nomA = function (id) { return (C.parId(s.agents, id) || {}).nom || ''; };
      if (s.deliberation) C.points(s).forEach(function (p) { var d = s.deliberation; t.Deliberations.push([s.nom, C.nommerTexte(d), { date: C.jourDe(d.le) }, d.avis ? { date: C.jourDe(d.avis) } : '', d.titre, d.lieu, p.nom, { fixe: 'Fixé', sans: 'Sans objet' }[p.etat] || 'Pas encore']); });
      s.creneaux.forEach(function (c) { t.Creneaux.push([s.nom, c.nom, nomPoste(c.poste), C.ecrirePlages(c.plages), C.heuresCreneau(c), c.pause ? 'Oui' : 'Non']); });
      s.types.forEach(function (ty) {
        ty.besoins.forEach(function (b) { b.jours.forEach(function (j) { t.Besoins.push([s.nom, ty.nom, nomPoste(b.poste), C.JOURS[j], C.heure(b.de), C.heure(b.a), b.mini]); }); });
        s.agents.forEach(function (a) { (ty.grille[a.id] || []).forEach(function (c, j) { if (c) t.Semaines_types.push([s.nom, ty.nom, a.nom, C.JOURS[j], nomC(c)]); }); });
      });
      C.semainesDe(A).forEach(function (x) { t.Calendrier.push([s.nom, { date: x.lundi }, x.num, (C.parId(s.types, s.semaines[x.i]) || {}).nom || '']); });
      s.absences.forEach(function (a) { t.Absences.push([s.nom, nomA(a.agent), { date: C.jourDe(a.du) }, { date: C.jourDe(a.au) }, a.motif === 'conge' ? 'Congé' : 'Absence']); });
      (s.journal || []).forEach(function (x) { t.Changements.push([s.nom, nomA(x.agent), { date: C.jourDe(x.le) }, { date: C.jourDe(x.du) }, { date: C.jourDe(x.au) }, x.avant, x.apres, typeof x.preavis === 'number' ? x.preavis : '']); });
      s.agents.forEach(function (a) {
        var k = C.compteur(s, A, a, s.seuils, aujourdhui);
        t.Personnes.push([s.nom, a.nom, C.STATUTS[a.statut] || C.STATUTS.fonctionnaire, a.postes.map(nomPoste).join(', '), a.quotite, a.du ? { date: C.jourDe(a.du) } : '', a.au ? { date: C.jourDe(a.au) } : '', k.cible, k.droitsConges]);
        t.Compteurs.push([s.nom, a.nom, k.cible, k.prevu, k.passe, k.verifie, k.ecart, k.dimanches, k.feries, k.heuresDimanche, k.heuresFeries, k.heuresNuit, k.conges, k.congesHors, k.fractionnement, k.valeurJour, k.droitsConges, k.congesAPoser, k.congesReportes]);
        for (var j = d1; j <= d2; j++) {
          var f = C.affectation(s, A, a, j); if (!SIT[f.etat]) continue;
          t.Planning.push([s.nom, a.nom, { date: j }, C.JOURS[C.jourSemaine(j)], SIT[f.etat], f.creneau ? f.creneau.nom : '', f.creneau ? C.ecrirePlages(f.creneau.plages) : '', C.heuresComptees(f, s, a, A), f.corrige ? 'Oui' : '', fer[j] || '', f.reel ? 'Oui' : '']);
        }
      });
    });
    return t;
  }

  /* RG-33 — Rouvrir une sauvegarde d'une version plus ancienne : rien n'est perdu, et ce que les règles corrigées changent est dit personne par personne.
     L'ancien calcul (jusqu'à la 0.3.7) est refait ici : un jour de fractionnement valait 7 h selon le temps de travail ; quand un congé et une absence
     se recouvraient, la première saisie l'emportait ; un congé posé un jour de fermeture ne comptait pas. */
  function ancienCompteur(s, annee, a) {
    var d1 = C.jourDe(annee + '-01-01'), d2 = C.jourDe(annee + '-12-31'), hors = 0, prevu = 0, memes = s.absences.filter(function (x) { return x.agent === a.id; });
    for (var j = d1; j <= d2; j++) {
      var iso = C.isoDe(j), premier = null; for (var i = 0; i < memes.length && !premier; i++) if (memes[i].du <= iso && memes[i].au >= iso) premier = memes[i];
      var f = C.affectation(s, annee, a, j);
      if (s.fermes.indexOf(iso) >= 0 || f.etat === 'hors') continue;
      if (premier) f = { etat: premier.motif === 'conge' ? 'conge' : 'absence', creneau: f.creneau };
      prevu += C.heuresComptees(f, s, a, annee);
      var m = C.dateDe(j).getUTCMonth(); if (f.etat === 'conge' && f.creneau && (m < 4 || m > 9)) hors++;
    }
    var jours = a.statut !== 'prive' && s.options.fractionnement ? C.joursFractionnement(hors) : 0, cible = typeof a.cible === 'number' ? a.cible : Math.round((C.cibleCalculee(a, annee, s.seuils.annuel) - jours * 7 * a.quotite / 100) * 10) / 10;
    return { cible: cible, prevu: prevu, fractionnement: jours };
  }
  function evolutions(etat, version) {
    if (version && compare(version, '0.4.0') >= 0) return null;
    var r = { personnes: [], forfait: [] };
    etat.services.forEach(function (s, i) {
      if (s.options.absence === 'forfait' && s.agents.some(function (a) { return a.statut !== 'prive'; })) r.forfait.push(i);
      s.agents.forEach(function (a) {
        var avant = ancienCompteur(s, etat.annee, a), k = C.compteur(s, etat.annee, a, s.seuils, 0), pourquoi = [];
        var dc = Math.round((k.cible - avant.cible) * 100) / 100, dp = Math.round((k.prevu - avant.prevu) * 100) / 100;
        if (Math.abs(dc) < 0.05 && Math.abs(dp) < 0.05) return;
        if (Math.abs(dc) >= 0.05) pourquoi.push(k.fractionnement !== avant.fractionnement ? 'le nombre de jours de fractionnement passe de ' + avant.fractionnement + ' à ' + k.fractionnement : (k.fractionnement > 1 ? 'un jour de fractionnement vaut maintenant ' : 'le jour de fractionnement vaut maintenant ') + C.duree(k.valeurJour) + ', et non ' + C.duree(7 * a.quotite / 100));
        if (Math.abs(dp) >= 0.05) pourquoi.push('une absence l’emporte maintenant sur le congé posé aux mêmes dates');
        r.personnes.push({ service: s.nom, nom: a.nom, cibleAvant: avant.cible, cible: k.cible, prevuAvant: avant.prevu, prevu: k.prevu, pourquoi: pourquoi });
      });
    });
    return r;
  }

  /* ---------- Classeur .xlsx minimal (zip sans compression, aucune bibliothèque) ---------- */
  var CRC = (function () { var t = [], n, k, c; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(o) { var c = 0xFFFFFFFF; for (var i = 0; i < o.length; i++) c = CRC[(c ^ o[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function octets(s) { return new TextEncoder().encode(s); }
  function xml(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lettre(i) { var r = ''; i++; while (i) { r = String.fromCharCode(65 + (i - 1) % 26) + r; i = Math.floor((i - 1) / 26); } return r; }
  function cellule(v, ref, entete) {
    if (v === '' || v === null || v === undefined) return '';
    if (typeof v === 'object') return '<c r="' + ref + '" s="2"><v>' + (v.date + 25569) + '</v></c>'; // 25569 : le 01/01/1970 dans Excel
    if (typeof v === 'number') return '<c r="' + ref + '"><v>' + Math.round(v * 100) / 100 + '</v></c>';
    var t = /^[=+\-@\t]/.test(v) ? ' ' + v : v; // une saisie ne devient jamais une formule
    return '<c r="' + ref + '" t="inlineStr"' + (entete ? ' s="1"' : '') + '><is><t xml:space="preserve">' + xml(t) + '</t></is></c>';
  }
  function feuille(lignes) {
    var larg = lignes[0].map(function (_, i) { var m = 8; lignes.slice(0, 200).forEach(function (l) { var v = l[i]; m = Math.max(m, Math.min(44, v && typeof v === 'object' ? 11 : String(v === undefined ? '' : v).length + 2)); }); return m; });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      larg.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
      lignes.map(function (l, r) { return '<row r="' + (r + 1) + '">' + l.map(function (v, c) { return cellule(v, lettre(c) + (r + 1), r === 0); }).join('') + '</row>'; }).join('') +
      '</sheetData><autoFilter ref="A1:' + lettre(lignes[0].length - 1) + lignes.length + '"/></worksheet>';
  }
  function classeur(t) {
    var noms = Object.keys(t), X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = 'http://schemas.openxmlformats.org/', f = [];
    f.push(['[Content_Types].xml', X + '<Types xmlns="' + P + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      noms.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>']);
    f.push(['_rels/.rels', X + '<Relationships xmlns="' + P + 'package/2006/relationships"><Relationship Id="rId1" Type="' + P + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    f.push(['xl/workbook.xml', X + '<workbook xmlns="' + P + 'spreadsheetml/2006/main" xmlns:r="' + P + 'officeDocument/2006/relationships"><sheets>' + noms.map(function (n, i) { return '<sheet name="' + xml(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>']);
    f.push(['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + P + 'package/2006/relationships">' + noms.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + P + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (noms.length + 1) + '" Type="' + P + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
    f.push(['xl/styles.xml', X + '<styleSheet xmlns="' + P + 'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF10323B"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
    noms.forEach(function (n, i) { f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', feuille(t[n])]); });
    return zip(f);
  }
  function zip(fichiers) {
    var morceaux = [], central = [], pos = 0, D = 0x5421; // date fixe (1er janvier 2022) : deux exports identiques donnent deux fichiers identiques
    fichiers.forEach(function (f) {
      var nom = octets(f[0]), data = octets(f[1]), crc = crc32(data);
      var tete = function (sig, extra) { var b = new DataView(new ArrayBuffer(extra ? 46 : 30)), o = 0; b.setUint32(0, sig, true); o = 4; if (extra) { b.setUint16(4, 20, true); o = 6; }
        b.setUint16(o, 20, true); b.setUint16(o + 2, 0x0800, true); b.setUint16(o + 4, 0, true); b.setUint16(o + 6, 0, true); b.setUint16(o + 8, D, true); b.setUint32(o + 10, crc, true); b.setUint32(o + 14, data.length, true); b.setUint32(o + 18, data.length, true); b.setUint16(o + 22, nom.length, true);
        if (extra) b.setUint32(42, pos, true); return new Uint8Array(b.buffer); };
      var local = tete(0x04034b50, false); central.push(tete(0x02014b50, true), nom); morceaux.push(local, nom, data); pos += local.length + nom.length + data.length;
    });
    var taille = central.reduce(function (t, c) { return t + c.length; }, 0), fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true); fin.setUint32(12, taille, true); fin.setUint32(16, pos, true);
    var tout = morceaux.concat(central, [new Uint8Array(fin.buffer)]), r = new Uint8Array(pos + taille + 22), p = 0;
    tout.forEach(function (m) { r.set(m, p); p += m.length; });
    return r;
  }
  return { relire: relire, compare: compare, evolutions: evolutions, ancienCompteur: ancienCompteur, tables: tables, classeur: classeur, archive: zip };
});
