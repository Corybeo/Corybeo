# Muscu

Appli web de suivi de musculation, pensée pour l'iPhone. Elle s'installe sur l'écran d'accueil, marche sans réseau et garde les données sur le téléphone.

- **Programme** : 2 à 4 séances par semaine, de 45 min, 1 h ou 1 h 30. Corps entier à 2 ou 3 séances, haut et bas du corps à 4. Charges de départ estimées d'après le poids et le niveau.
- **Objectifs** : prise de muscle, perte de poids, force, remise en forme ou souplesse. L'objectif règle les répétitions, les repos, le cardio conseillé et la durée des étirements. Poids cible facultatif, par étapes de 10 % au plus.
- **Matériel** : chaque séance mélange poids libres et machines. Un réglage permet de n'utiliser que des poids libres, et chaque exercice peut être remplacé.
- **Maison** : séance équivalente sur tapis, qui remplace une séance en salle.
- **Mobilité et étirements** : avant, après, ou seuls (10, 15 ou 20 min), selon les muscles du jour.
- **Illustrations** : mouvement animé et machine pour chaque exercice.
- **Calendrier, Progrès, Poids** : régularité, courbe par exercice, moyenne du poids sur 7 jours.

## Progression

Un cycle compte 3 phases de 4 semaines, avancées en séances faites : Bases (séries longues), Volume (plus de séries, repos plus courts), Force (plus lourd). Un cycle sur deux, une partie des exercices change.

| Dernière séance sur l'exercice | Suggestion |
|---|---|
| Toutes les séries au maximum de répétitions (2 séries au moins) | Un palier de plus, deux si la séance était facile |
| Pareil, mais séance dure | Même charge une fois, puis un palier de plus |
| Séance facile, sans être au maximum | Un palier de plus s'il représente 15 % ou moins |
| Plus de la moitié des séries sous le minimum | Environ 10 % de moins |
| Changement de phase | Charge recalculée pour la nouvelle fourchette de répétitions |
| Plus de 21 jours sans l'exercice | Environ 10 % de moins |
| Autres cas | Même charge, une répétition de plus |

Deux séances dures de suite : la suivante passe à 2 séries par exercice. À la maison, une variante maîtrisée laisse place à une plus difficile.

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
