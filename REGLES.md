# Les règles de Planning 1607, et le texte de chacune

[Accueil](README.md) · [Essayer l'outil](https://sandrineanne.github.io/gerer-des-plannings-annualises/)

Textes relus sur Légifrance le **1er janvier 2027**. Aucun juriste n'a relu cette page. Les seuils se changent service par service, dans « Réglages » : une délibération peut être plus protectrice que le texte.

## Construire le planning
| Règle | Ce que fait l'outil |
|---|---|
| RG-01 | Le planning d'un jour vient de la semaine type ; une correction faite sur ce jour l'emporte. |
| RG-02 | Contrat, jour fermé, congé et absence passent avant tout créneau. Une absence l'emporte sur un congé posé aux mêmes dates, quel que soit l'ordre de saisie : le congé reste à prendre (décret n° 85-1250, art. 5-1). Un congé posé pendant une fermeture du service compte ; un jour férié fermé, non. |
| RG-13 | À chaque demi-heure, le nombre de personnes au poste doit atteindre le minimum fixé. |
| RG-14 | Pour un créneau à pourvoir, chaque personne habilitée est dite possible, ou écartée avec la raison ; ordre alphabétique, le responsable choisit. |
| RG-25 | Un manque affiche sa cause : les personnes absentes ou en congé à ces heures. |
| RG-24 | Une liste copiée depuis un tableur crée l'équipe : une personne par ligne, temps de travail en option. |
| RG-27 | Un agent peut rester un numéro (« Agent 13 ») ; il s'ajoute ou se retire à tout moment. |
| RG-28 | Un prénom ou un numéro, jamais de nom de famille : une saisie de plusieurs mots est refusée. |

## Compter les heures
| Règle | Ce que fait l'outil |
|---|---|
| RG-03 | Un congé ne compte pas dans les heures. Une journée d'absence compte **les heures prévues ce jour-là**. Le forfait (7 h à temps complet ; à temps partiel, durée moyenne des journées de la personne) se choisit par service, si la délibération le prévoit : Conseil d'État, 4 novembre 2020, n° 426093. En droit privé : la durée moyenne, sauf accord plus favorable. |
| RG-04 | Heures à faire = 1 607 × temps de travail × part de l'année sous contrat, moins les jours de fractionnement (RG-18) ; une valeur saisie l'emporte. |
| RG-05 | Compteur = prévu sur l'année, prévu jusqu'à ce jour, dont vérifié (RG-30), écart ; « équilibré » si l'écart ne dépasse pas la tolérance (15 h). Un écart qui vient de congés pas encore posés est dit comme tel : ce ne sont pas des heures en trop. |
| RG-18 | Agents publics : 5 à 7 jours de congé pris hors du 1er mai au 31 octobre donnent 1 jour de fractionnement, 8 ou plus en donnent 2. Ces seuils ne changent ni à temps partiel, ni avec un cycle particulier. Un tel jour vaut **un jour de congé ordinaire** : il retire des heures à faire la durée moyenne des journées de la personne, et non 7 h pour tous (Conseil d'État, 4 décembre 2023, n° 457244, points 5 et 8). |
| RG-29 | Droits à congé = 5 × nombre moyen de jours travaillés par semaine × part de l'année sous contrat, arrondi au demi-jour supérieur, plus les jours de fractionnement. Une valeur saisie l'emporte, par exemple pour ajouter un report. Un congé posé sur une semaine sans travail compte pour une semaine habituelle. |
| RG-30 | Un planning dit ce qui était prévu. Une fois la semaine passée, le service note les heures réellement faites, puis confirme la semaine. La fiche et l'export séparent le prévu du vérifié. |
| RG-19 | La fiche et l'export donnent les heures de dimanche, de jour férié et de nuit (22 h à 7 h ; 21 h à 6 h en droit privé). Aucun droit à récupération n'est calculé. |
| RG-20 | Le compteur s'explique ligne par ligne ; les lignes s'additionnent et retombent sur le total affiché. |

## Vérifier les durées et les repos
| Règle | Ce que fait l'outil |
|---|---|
| RG-06 | Plus de 10 h de travail dans la journée : alerte. |
| RG-07 | Journée étalée sur plus de 12 h (13 h en droit privé, par déduction du repos de 11 h) : alerte. |
| RG-08 | 6 h d'affilée ou plus sans pause de 20 minutes : alerte. Une coupure plus courte n'est pas une pause. |
| RG-09 | Moins de 11 h de repos entre deux journées : alerte. |
| RG-10 | Plus de 48 h dans la semaine : alerte. |
| RG-11 | Pas de repos continu de 35 h dans la semaine : alerte. Un repos à cheval sur deux semaines compte s'il y dure au moins 24 h. |
| RG-12 | Plus de 44 h en moyenne sur 12 semaines : alerte. Une semaine entière de congé ou d'absence est sautée : la directive 2003/88/CE, article 16 b, les déclare neutres pour ce calcul. |
| RG-17 | Droit privé : pas de repos de 2 jours consécutifs autour de la semaine : alerte (convention des organismes de tourisme, article 16 ; réglable). |
| RG-31 | Agents publics : plus de 31 jours de suite en congé, week-ends compris : à revoir (décret n° 85-1250, art. 4). Le congé bonifié et le compte épargne-temps ont leurs propres règles. |
| RG-21 | Les règles de repos et de durée sont contrôlées sur toute l'année pour chaque personne, avec les jours à revoir. |

## Remettre et garder
| Règle | Ce que fait l'outil |
|---|---|
| RG-22 | Chaque créneau a un code court et unique, pour lire l'année jour par jour. C et A sont réservés au congé et à l'absence. |
| RG-23 | Une fois le planning noté comme remis, chaque changement est inscrit : jour, avant, après, date de saisie, nombre de jours à l'avance. L'auteur n'est pas noté : l'outil n'a pas de comptes. |
| RG-32 | Le préavis avant de changer un horaire se contrôle si le service a fixé un délai. Agents publics : aucun délai national ; le Conseil d'État a admis 7 jours, et 4 en cas d'urgence (21 juin 2021, n° 437768, point 8). Droit privé : 7 jours, sauf accord (code du travail, L3121-47). |
| RG-26 | Le fichier remis à une personne ne contient que ses données, sans script ni lien. |
| RG-15 | Une sauvegarde rouverte est vérifiée champ par champ ; un fichier étranger est refusé. |
| RG-33 | Un planning enregistré avec une version plus ancienne se rouvre entier. L'outil dit, personne par personne, ce que les règles corrigées changent ; un réglage choisi n'est jamais modifié sans accord. |
| RG-34 | La délibération, ou l'accord en droit privé, se note pour chaque service : date, avis du comité, adresse, et sept points « fixé », « pas encore » ou « sans objet ». L'outil ne la lit pas. Il met ses valeurs en face, et signale un forfait d'absence ou une durée sous 1 607 heures que le texte ne prévoit pas. La fiche de chacun dit quel texte fixe ses règles |
| RG-16 | L'export Excel range tout en tables simples, prêtes pour une base Grist. |

## Ce qui dépend du statut
| Sujet | Fonctionnaire | Contractuel public | Droit privé (office en EPIC ou association) |
|---|---|---|---|
| Durées, repos | Décret n° 2000-815 | Identique (décret n° 2001-623, art. 1) | Code du travail : mêmes 10, 11, 44 et 48 h ; pas de règle des 12 h |
| Annualisation | Délibération après avis du comité social territorial ([décret n° 2001-623, article 4](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000043498472)) | Identique | Accord collectif (L3121-44) ; accord de branche de 1999 : 8 mois au plus, 42 h au plus, hors CDD |
| Congés, fractionnement | Décret n° 85-1250 | Identique (décret n° 88-145, art. 5) | Code du travail, L3141-23 : autres seuils |
| Heures supplémentaires | Catégories B et C, 25 h par mois au plus, repos ou paiement (décret n° 2002-60) | Identique à niveau égal, sauf régime semblable au contrat | Code du travail et accord |
| Dimanche, jour férié ordinaires | Délibération | Délibération | Convention n° 1909, article 14 |
| Arrêt maladie, heures | Heures prévues, ou forfait si la délibération le dit | Identique | Durée moyenne, sauf accord plus favorable (Cour de cassation, 3 juin 2026) |
| Arrêt pendant un congé | Congé reporté, 15 mois après l'information de l'agent | Identique | Code du travail, L3141-19-1 à L3141-19-3 |
| Arrêt maladie, salaire | Statut | Selon l'ancienneté (décret n° 88-145, art. 7) | Code du travail et convention |
| Contrat | Sans objet | Saisonnier : 6 mois sur 12 au plus (CGFP, L332-23) | Code du travail |

## Les textes
**La durée du travail**
- [Décret n° 2000-815](https://www.legifrance.gouv.fr/loda/id/LEGITEXT000005629863) (durées, repos, cycles) ; décret n° 2001-623 (application aux collectivités) ; [directive 2003/88/CE](https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32003L0088) (moyenne hebdomadaire).
- 1 607 heures, journée de solidarité comprise : [réponse ministérielle, Sénat, n° 07321](https://www.senat.fr/questions/base/2023/qSEQ230607321.html).
- Décret n° 2002-60 (heures supplémentaires). La nuit de 22 h à 7 h y vaut pour les heures supplémentaires ; le décret n° 2000-815 définit autrement le travail de nuit : 22 h à 5 h, ou sept heures de suite entre 22 h et 7 h.
- Aucune méthode nationale d'annualisation : [réponse ministérielle, Sénat, n° 02977](https://www.senat.fr/questions/base/2022/qSEQ220902977.html).
- Plannings individuels en cycle annuel, préavis : [Conseil d'État, 21 juin 2021, n° 437768](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000043688507).
- Pas de report d'heures d'une année sur l'autre : [Conseil d'État, 26 février 2024, n° 453669](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000049204150).

**Les congés et les absences**
- [Décret n° 85-1250](https://www.legifrance.gouv.fr/loda/id/LEGITEXT000006064760) (droits, fractionnement, 31 jours, report), modifié par le [décret n° 2026-768](https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054666555) ; [décret n° 88-145, article 5](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000051777217) (contractuels).
- Valeur d'un jour de fractionnement : [Conseil d'État, 4 décembre 2023, n° 457244](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000048512516).
- Congés non pris et heures supplémentaires : [Conseil d'État, 29 octobre 2026, n° 503170](https://opendata.justice-administrative.fr/recherche/shareFile/CE/DCE_503170_20261029).
- Absence en temps annualisé, forfait de 7 h : [Conseil d'État, 4 novembre 2020, n° 426093](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000042499818) ; droit privé : [Cour de cassation, 3 juin 2026, n° 24-19.545](https://www.courdecassation.fr/decision/6a1fbfb7cdc6046d47ea0a9b).

**La preuve des heures et la délibération**
- Un planning prévisionnel ne vaut pas décompte, en droit privé : [cour administrative d'appel de Marseille, 29 avril 2026, n° 25MA01398](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000054036777).
- Passer sous 1 607 heures se justifie poste par poste : [cour administrative d'appel de Paris, 27 novembre 2026, n° 25PA04482](https://opendata.justice-administrative.fr/recherche/shareFile/CAA75/DCA_25PA04482_20261127).
- Une période de congés imposée demande une délibération, et ne peut prendre tous les congés : [tribunal administratif d'Amiens, 28 décembre 2023, n° 2200034](https://opendata.justice-administrative.fr/recherche/shareFile/TA80/DTA_2200034_20231228).

**Le droit privé**
- [Code du travail, L3121-47](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033020279/2016-08-10) (préavis) ; [convention des organismes de tourisme, n° 1909](https://www.legifrance.gouv.fr/conv_coll/id/KALICONT000005635728) ; personnel des offices en EPIC : [Tribunal des conflits, 15 novembre 2004, n° C3425](https://www.legifrance.gouv.fr/ceta/id/CETATEXT000007609603).

## Les choix de l'outil, qu'aucun texte n'impose
- écart toléré de 15 h ;
- journée moyenne à temps partiel, quand le forfait est choisi ;
- valeur d'un jour de congé : la moyenne des journées de la personne sur l'année ;
- congé posé sur une semaine sans travail, compté pour une semaine habituelle ;
- repos hebdomadaire à cheval sur deux semaines ;
- déduction des jours de fractionnement des heures à faire.

## À vérifier chez soi avant de s'en servir
1. **Que dit la délibération sur le temps de travail ?** Les services en cycle annuel, les bornes de la journée et de la semaine, les repos, les pauses, les dimanches et jours fériés, les récupérations.
2. **Comment une absence est-elle comptée ?** Selon les heures prévues, ou au forfait de 7 heures : le forfait demande une délibération.
3. **Quel préavis avant de changer un horaire ?** Et en urgence ? Le noter dans « Réglages ».
4. **L'office de tourisme est-il un service de la collectivité, un EPIC ou une association ?** En droit privé, il faut un accord sur le travail à l'année, et vérifier qu'il couvre les saisonniers.
5. **Une durée annuelle sous 1 607 heures ?** Elle se justifie par les contraintes réelles de chaque poste, pas au choix de chacun.
6. **Le logiciel des ressources humaines a-t-il déjà un module de planning ?**

## Ce qui reste incertain
- **Un jour férié qui tombe un jour de repos** donne-t-il droit à récupération en temps annualisé ? Le Conseil d'État a dit non pour un temps partiel (16 octobre 1998, n° 169547). Une [question écrite de mai 2026](https://www.assemblee-nationale.fr/dyn/17/questions/QANR5L17QE15217) attend encore sa réponse. L'outil ne compte rien.
- **Valoriser un jour de congé** par la moyenne des journées de l'année : le Conseil d'État dit qu'un jour de fractionnement vaut un jour de congé, sans dire comment l'évaluer quand les journées sont inégales.
- Le centre de gestion peut avoir sa propre doctrine : lui montrer cette page.

## Ce que l'outil ne fait pas
Travail à plusieurs en même temps (voir la [version Grist](https://sandrineanne.github.io/Construire-base-Grist-avec-un-LLM/essayer/?base=planning-annualise)) ; lecture des fichiers Excel actuels ; calcul des récupérations, majorations et heures supplémentaires ; règles des moins de 18 ans ; astreintes ; compte épargne-temps ; jours fériés locaux (à saisir) ; pointage (les heures réellement faites se saisissent à la main) ; date limite des congés reportés ; envoi du planning aux équipes ; lien avec la paie.
