# Muscu

Appli web de suivi de musculation, pensée pour l'iPhone. Elle s'installe sur l'écran d'accueil, marche sans réseau et garde les données sur le téléphone.

- **Programme** : 2 à 4 séances par semaine, de 45 min, 1 h ou 1 h 30. Corps entier à 2 ou 3 séances, haut et bas du corps à 4, ou Push Pull Legs au choix dans les réglages. Charges de départ estimées d'après le poids et le niveau.
- **Accueil** : prénom facultatif et phrase du jour (`PHRASES`, à la fin de `program.js`).
- **Objectifs** : prise de muscle, perte de poids, force, remise en forme ou souplesse. L'objectif règle les répétitions, les repos, la durée du cardio et la durée des étirements. Poids cible facultatif, par étapes de 10 % au plus.
- **Cardio** : en premier dans chaque séance (3 à 10 min conseillées, réglable de 5 à 60 min), sur la machine de son choix. Une option le retire, et on peut le passer pendant la séance.
- **Matériel** : haltères, barre, station de câbles, machines et barre fixe. Chaque séance mélange poids libres et machines. Un réglage permet de n'utiliser que des poids libres, et chaque exercice peut être remplacé.
- **Maison** : séance équivalente sur tapis, qui remplace une séance en salle.
- **Mobilité et étirements** : avant, après, ou seuls (10, 15 ou 20 min), selon les muscles du jour.
- **Yoga** : séance guidée de 10, 15 ou 20 min pour débutant. Les postures s'enchaînent seules, avec la respiration et un son au choix (vagues, pluie, nappe, cloche ou coupé), fabriqué dans `sounds.js`. Les postures sont dans `YOGA`, à la fin de `program.js`.
- **Illustrations** : mouvement animé et machine pour chaque exercice, même personnage partout, muscles travaillés en jaune. Dessins faits pour l'appli, sans image externe.
- **Calories** : dépense estimée avant, pendant et après la séance (effort × poids × durée, valeurs `met` et `METS` de `program.js`). Une option la cache.
- **Style** : « Classique », « Verre » (transparences et reflets) ou « Riviera » (soir d'été au bord de la mer, décor original dessiné en CSS). Règles `[data-style=…]` dans `styles.css`.
- **Couleur** : huit couleurs d'accent au choix dans les réglages (`ACCENTS` dans `logic.js`).
- **Notes** : une note libre par exercice (réglage du siège, prise), affichée à chaque séance.
- **Carte des muscles** : pendant la séance, muscles à venir, commencés et terminés.
- **Calendrier, Progrès, Poids** : régularité, courbe par exercice, moyenne du poids sur 7 jours.

## Progression

Un cycle compte 3 phases de 4 semaines puis une semaine légère, avancées en séances faites : Bases (séries longues), Volume (plus de séries, repos plus courts), Force (plus lourd). Un cycle sur deux, une partie des exercices change.

| Dernière séance sur l'exercice | Suggestion |
|---|---|
| Toutes les séries au maximum de répétitions (2 séries au moins) | Un palier de plus, deux si la séance était facile |
| Pareil, mais séance dure | Même charge une fois, puis un palier de plus |
| Séance facile, sans être au maximum | Un palier de plus s'il représente 15 % ou moins |
| Plus de la moitié des séries sous le minimum | Environ 10 % de moins |
| Changement de phase | Charge recalculée pour la nouvelle fourchette, sans baisse si les répétitions suffisent déjà |
| Plus de 21 jours sans aucune séance | Environ 10 % de moins. Un exercice qui revient par rotation garde sa charge |
| Exercice jamais fait, muscle déjà entraîné | Charge estimée d'après les progrès du muscle, avec 20 % de prudence |
| Quatre séances sans progrès | Autre variante pendant environ 3 semaines, ou 10 % de moins si l'exercice est imposé |
| Autres cas | Même charge, une répétition de plus |

Deux séances dures de suite : la suivante passe à 2 séries par exercice. À la maison, une variante maîtrisée laisse place à une plus difficile.

Pendant la séance, la charge des séries suivantes se corrige d'après les répétitions faites et, si elle est encore estimée, d'après la réponse « Trop facile / Bien / Trop dur ».

Une séance manquée glisse sur la semaine suivante : elle passe en premier et décale les autres, sans augmenter le nombre de séances de la semaine. Une séance faite dans le désordre ne fait pas perdre celle qui a été sautée.

## Construction d'une séance

- Les 4 premiers exercices sont fixes. Les suivants tournent : le muscle travaillé il y a le plus longtemps passe d'abord.
- Un petit muscle garde le même exercice pendant tout un cycle, d'une séance à l'autre. La variété vient du cycle suivant (`VARIATIONS`).
- Une zone prioritaire (réglage) reçoit plus de séries, dans le même temps.
- Les douleurs déclarées (dos, épaules, genoux) écartent les exercices listés dans `PAINS`. Cette liste est un choix prudent, pas un avis médical.
- Option : enchaîner par deux les petits exercices de muscles différents.
- Séries d'échauffement calculées avant les grands exercices.

## Lancer et tester

```
npm start    # http://localhost:8000
npm test
```

Aucune dépendance ni compilation : ce sont des fichiers statiques, à publier tels quels sur un hébergeur en HTTPS.

## Modifier

Les exercices, les séances, les phases et les étirements sont dans `program.js`, les illustrations dans `figures.js`. Ne supprime pas un exercice déjà utilisé, retire-le seulement de `WORKOUTS`.

À chaque publication, augmente `VERSION` dans `sw.js`, sinon les téléphones gardent l'ancienne version.
Garde aussi la même adresse : les données sont liées à elle. En cas de changement, passe par Réglages, « Enregistrer une copie », puis « Restaurer une copie ».
