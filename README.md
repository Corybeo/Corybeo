# Muscu

Appli web de suivi de musculation, pensée pour l'iPhone. Elle s'installe sur l'écran d'accueil, marche sans réseau et garde les données sur le téléphone.

- **Séance** : tu indiques ton temps (30, 45, 60 ou 75 min), l'appli propose la séance suivante (A, B ou C, corps entier) et une charge par exercice.
- **Calendrier** : jours d'entraînement, séances par semaine, semaines d'affilée.
- **Progrès** : courbe de charge ou de force estimée par exercice.
- **Poids** : pesées et moyenne sur 7 jours.

## Règle de suggestion de charge

| Dernière séance sur l'exercice | Suggestion |
|---|---|
| Toutes les séries au maximum de répétitions (2 séries au moins) | Un palier de plus |
| Plus de la moitié des séries sous le minimum | Environ 10 % de moins |
| Plus de 21 jours sans l'exercice | Environ 10 % de moins |
| Autres cas | Même charge, une répétition de plus |

## Lancer et tester

```
npm start    # http://localhost:8000
npm test
```

Aucune dépendance ni compilation : ce sont des fichiers statiques, à publier tels quels sur un hébergeur en HTTPS.

## Modifier

Les exercices, les séances et les durées sont dans `program.js`. Ne supprime pas un exercice déjà utilisé, retire-le seulement de `WORKOUTS`.

À chaque publication, augmente `VERSION` dans `sw.js`, sinon les téléphones gardent l'ancienne version.
Garde aussi la même adresse : les données sont liées à elle. En cas de changement, passe par Réglages, « Enregistrer une copie », puis « Restaurer une copie ».
