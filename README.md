# Gérer des plannings annualisés

<p align="center">
<a href="https://sandrineanne.github.io/gerer-des-plannings-annualises/"><img src="https://sandrineanne.github.io/images/boutons/ouvrir.png" width="200" alt="Ouvrir l'outil, sans compte"></a>
<a href="https://sandrineanne.github.io/#telecharger-planning-1607"><img src="https://sandrineanne.github.io/images/boutons/telecharger.png" width="200" alt="Télécharger, pour s'en servir sans internet"></a>
<a href="https://sandrineanne.github.io/mettre-a-jour/#planning-1607"><img src="https://sandrineanne.github.io/images/boutons/mettre-a-jour.png" width="200" alt="Mettre à jour, pas à pas, sans rien casser"></a>
<a href="https://sandrineanne.github.io/ecrire/?outil=planning-1607"><img src="https://sandrineanne.github.io/images/boutons/aide.png" width="200" alt="Poser une question sur une carte postale"></a>
</p>

<p align="center"><b>Première visite ici ?</b> Rien à comprendre, rien à casser, pas de compte à créer. <a href="https://sandrineanne.github.io/premiere-visite/">GitHub, en deux minutes</a></p>

**Des semaines hautes, des semaines basses, et 1 607 heures à tenir dans l'année. L'outil dit qui manque, qui peut venir, et chacun comprend ses heures.**

[![L'écran de la semaine : une ligne par agent, une couleur par poste, et à droite « 5 points à régler », avec un bouton « Remplacer » pour chacun](images/semaine.webp)](https://sandrineanne.github.io/gerer-des-plannings-annualises/)

### [➜ Essayer l'outil](https://sandrineanne.github.io/gerer-des-plannings-annualises/) · [➜ Le garder sur un ordinateur](https://github.com/SandrineAnne/gerer-des-plannings-annualises/raw/main/Planning-1607.zip) · [➜ La version Grist, à plusieurs](https://sandrineanne.github.io/Construire-base-Grist-avec-un-LLM/essayer/?base=planning-annualise)

> **Prototype à essayer.** Aucune équipe ne s'en est encore servie pour de vrai, et aucun juriste n'a relu ses règles. Avant de s'y fier : comparer un mois déjà passé avec le tableur actuel.
>
> Un défaut, une idée ? [Écrire une carte postale](https://sandrineanne.github.io/ecrire/?outil=planning-1607), sans compte, ou [ouvrir un ticket](https://github.com/SandrineAnne/gerer-des-plannings-annualises/issues) (compte GitHub gratuit nécessaire).
>
> **Déjà téléchargé, déjà utilisé ?** [Le mettre à jour, pas à pas](https://sandrineanne.github.io/mettre-a-jour/#planning-1607). Le planning se rouvre entier dans la nouvelle version, qui dit ce qui change pour chacun. Avant la 0.4.0, deux calculs étaient à corriger : [lesquels](CHANGELOG.md).
>
> **DSI, OPSN, intercommunalité ?** [L'installer chez soi, ou le refaire à son nom](https://sandrineanne.github.io/reprendre/#planning-1607).

Il s'appelle **Planning 1607**. Il est né de la question d'une intercommunalité : comment tenir les plannings de la piscine et de l'office de tourisme sans se perdre dans Excel ? Il est gratuit et libre.

**Pour qui ?** Piscine, office de tourisme, ATSEM, périscolaire, gymnase, espaces verts, musée : toute équipe qui travaille plus à certains moments, et moins à d'autres.

## Pourquoi un tableur ne suffit pas

Dans un tableur, on change une case et rien ne bouge autour. Ici, une absence notée répond tout de suite à trois questions.

| La question | Dans un tableur | Ici |
|---|---|---|
| Qui manque, à quelle heure ? | On relit la colonne | Le manque s'affiche, avec sa cause |
| Qui peut venir ? | On appelle, on recompte | Les personnes possibles, et pourquoi pas les autres |
| L'année tombe-t-elle encore juste ? | On le découvre en décembre | Le compteur suit à chaque changement |

## Une absence, du matin au remplacement

**1. Voir ce qui presse.** Agent 3 est absent quatre jours. La semaine montre les heures sans personne, et la liste de ce qui est à régler.

**2. Choisir qui remplace.** L'outil écarte ceux qui travaillent déjà ou qui n'auraient pas leur repos, et il dit pourquoi. L'ordre est alphabétique : il ne classe personne. **C'est le responsable qui choisit.**

![« Surveillance, jeudi 17 juin : il manque 1 personne de 14h30 à 20h. » Deux agents possibles avec un bouton « Placer », et quatre écartés avec la raison](images/remplacer.webp)

**3. Vérifier la journée, heure par heure.**

![La journée du jeudi 17 juin : une barre par agent, et en rouge le créneau où il manque quelqu'un](images/jour.webp)

**4. Regarder l'année.** Une ligne par personne, une case par semaine. Les heures à placer et les heures en trop se voient d'un coup.

![L'année 2027 : une case par semaine et par agent, l'écart de chacun, et les semaines où il manque du monde](images/annee.webp)

## Chacun comprend ses heures

Chaque agent reçoit sa fiche, sur papier ou sur téléphone. Elle dit d'où vient chaque heure, ligne par ligne : **on peut refaire le compte à la calculette**. Elle montre aussi les congés à poser, les repos vérifiés, les dimanches, les nuits, et tout ce qui a changé depuis la remise du planning.

Un planning dit ce qui était prévu, pas ce qui a été fait. Une fois la semaine passée, le service corrige ce qui s'est passé autrement, puis confirme : **la fiche sépare le prévu du vérifié**.

![La fiche d'Agent 1 : 707 h prévues jusqu'à ce jour, dont 674 h 30 vérifiées, le calcul ligne par ligne, les prochains jours, les congés à poser et les repos](images/fiche.webp)

La fiche d'une personne ne contient rien sur les autres.

## Commencer le sien

1. **[Essayer](https://sandrineanne.github.io/gerer-des-plannings-annualises/)** avec l'équipe inventée. La visite guidée dure deux minutes.
2. **[Télécharger](https://github.com/SandrineAnne/gerer-des-plannings-annualises/raw/main/Planning-1607.zip)**, décompresser, double-cliquer sur `Planning-1607.html`. Rien à installer, internet est inutile.
3. **« Créer un planning »** : le service, les horaires, l'équipe, les jours fermés. Quatre étapes.
4. **Remplir les semaines types** : scolaire, vacances, été. On les peint ensuite sur l'année.
5. **« Enregistrer »** à la fin de chaque séance. Le planning vit dans ce fichier, à ranger dans un dossier réservé. **Le navigateur, lui, ne retient rien.**

![Les semaines types : une couleur par modèle, posées sur les 52 semaines de l'année](images/semaines-types.webp)

## Deux versions, les mêmes calculs

| | Planning 1607 | [Dans Grist](https://github.com/SandrineAnne/Construire-base-Grist-avec-un-LLM/tree/main/bases/planning-annualise) |
|---|---|---|
| **Pour qui** | Une personne tient le planning | Plusieurs personnes en même temps |
| **Où sont les données** | Dans un fichier, sur l'ordinateur | Dans la base de la collectivité |
| **Installer** | Décompresser, double-cliquer | Importer le modèle |
| **Internet** | Inutile | Nécessaire |
| **Un planning Excel existe déjà** | On colle la liste des personnes ; les semaines se recréent | Une page lit la grille et remplit l'année |
| **La délibération** | Son adresse, et ce qu'elle fixe | La même chose, avec le PDF |

Les deux donnent les mêmes heures : sur cinq plannings d'essai, 34 898 valeurs comparées, aucun écart. On ne passe pas encore de l'une à l'autre d'un clic.

## Les règles, et d'où elles viennent

Durée du jour et de la semaine, pause, repos, moyenne sur douze semaines, congés, fractionnement, préavis : chaque règle a son texte, relu sur Légifrance le 1er janvier 2027. **Fonctionnaire, contractuel public ou droit privé : l'outil fait la différence.** Les seuils se changent dans « Réglages ». Un an sans relecture, et l'outil le dit à l'écran ; un [robot](https://sandrineanne.github.io/fraicheur-des-outils/) prévient avant.

La délibération se note à côté de ces règles. En face de chaque point, ce que l'outil compte vraiment : un écart se voit, et ce qui reste à décider aussi.

![La délibération du 11 décembre 2025, inventée : sept points avec trois réponses possibles, « Fixé », « Pas encore », « Sans objet ». Il en reste deux à décider, les heures en plus et le préavis](images/deliberation.webp)

**[Toutes les règles, leurs textes, et ce qui reste un choix de l'outil →](REGLES.md)**

## Ce qu'il faut savoir avant de s'en servir

- **La délibération d'abord.** Elle fixe le temps annualisé, les bornes horaires, la façon de compter une absence, le préavis. L'outil vient après, il ne la remplace pas. Elle se note dans « Réglages » : ce qu'elle fixe, ce qui reste à décider, et où l'équipe peut la lire.
- **Un prénom ou un numéro, jamais de nom de famille.** L'outil le refuse. Cela reste une donnée personnelle dès qu'on reconnaît quelqu'un : prévenir l'équipe, et demander l'avis du délégué à la protection des données.
- **Jamais de motif d'absence.** Il n'est pas demandé.
- **Rien n'est envoyé.** L'outil n'appelle aucune adresse, et le navigateur bloque toute connexion.
- **Aucune IA dans l'outil.** Les réponses viennent de règles écrites, les mêmes pour tous. L'IA (Claude) a servi à le fabriquer.
- **Il ne fait pas** la paie, les majorations, les récupérations, le pointage, ni les règles des moins de 18 ans.
- **Non essayé** : une vraie équipe, un audit d'accessibilité.

## Reprendre l'outil

Tout s'essaie avec une seule commande : `./essais.sh`. Il faut Node, Python et Chrome.

| Dossier | Ce qu'il contient |
|---|---|
| [`src/coeur/`](src/coeur) | Les calculs, sans écran. Chaque règle porte son numéro (RG-01…) |
| [`src/ecran/`](src/ecran) | Les écrans |
| [`tests/`](tests) | Les règles, une par une, puis le parcours complet dans un navigateur |
| [`generer-demo.js`](generer-demo.js) | L'équipe inventée |
| [`assembler.py`](assembler.py) | Réunit tout en un seul fichier, `index.html`, et refait le zip |

Une règle change ? Modifier d'abord [`REGLES.md`](REGLES.md), puis le calcul, puis son essai. Lancer `python3 assembler.py`, puis `./essais.sh`.

## Licences

Le code est sous [licence publique de l'Union européenne (EUPL 1.2)](LICENSE) : chacun peut l'utiliser, le modifier et le partager. La police [Atkinson Hyperlegible](src/polices/LICENCE-OFL.txt), dessinée pour les personnes malvoyantes, est sous licence SIL OFL 1.1.
