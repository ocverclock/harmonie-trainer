# Parcours pédagogique : proposition

30 décembre 2026. **Proposition à valider, rien n'est codé.** Priorité n° 1 du projet, à la demande de l'utilisateur : l'application est disparate.

## Diagnostic
- Sept entrées sans ordre : Parcours (21 leçons, 89 exercices), Accords (8 niveaux), II–V–I secondaires (5), Mes voicings (5), Atelier jazz, Jeux (3), Piano en direct (24 cadences).
- Les mêmes notions reviennent à plusieurs endroits, avec des corrections et des suivis différents.
- Le Parcours commence par six leçons de positions isolées, avant la première cadence : beaucoup de mémoire, peu de musique.
- Presque rien ne se joue en rythme, alors que c'est le but.

## Principe : une seule route, toujours le même rituel
Une seule nouveauté à la fois. Chaque étape suit cinq temps, en séances de 10 à 15 minutes :

1. **Comprendre** : une idée, un exemple à écouter, trois phrases au plus.
2. **Poser** : accord par accord, avec la pédale (moteur de « Piano en direct »).
3. **Enchaîner** : la cadence entière, correction à la fin (moteur de « Mes voicings »).
4. **Voyager** : la même cadence dans les autres tonalités, sans s'arrêter.
5. **Jouer** : en boucle avec basse et batterie.

## Les étapes
| Étape | Nouveauté | Contenu existant à reprendre |
| --- | --- | --- |
| 0. Test d'entrée | Situer le niveau, sauter ce qui est su | Accords 1 à 4, Tétrades |
| 1. Fondamentale, tierce, septième | II–V–I majeur à trois notes : on entend déjà l'harmonie | Notes-guides, Renverser les notes-guides |
| 2. Quatre voix | II–V–I majeur, mouvement le plus court | Cadence majeure, Mes voicings, Conduite des voix, positions |
| 3. Mineur | IIm7♭5–V7♭9–Im | Cadence mineure |
| 4. Sans fondamentale | 9 et 13, formes A et B, la basse vient de l'accompagnement | Neuvièmes, Treizièmes, Rootless |
| 5. Couleurs de dominante | sus4, ♭9, ♯9, ♭13 | Sus4, Sus4(♭9), Accords 8 |
| 6. Détours | Dominantes et II–V secondaires | II–V–I secondaires, jeu Détours |
| 7. Substitution tritonique | La même tierce et la même septième, une autre basse | Substitutions |
| 8. Grilles | Blues, anatole, puis morceaux et grilles personnelles | Atelier, Blue Bossa |

Sixtes, accords à sept sons et jeux de guitare restent disponibles dans un espace « Explorer », hors de la route.

## Travailler les tonalités
- Ordre conseillé : la chaîne où le I majeur devient le II mineur suivant (Cmaj7 → Cm7 F7 B♭maj7…). Elle descend par tons et parcourt 6 tonalités ; une seconde série donne les 6 autres.
- Progression : 3 tonalités, puis 6, puis 12, puis ordre mélangé.

## Le côté ludique
- **Roue des 12 tonalités** par étape : chaque case se colore quand la cadence est réussie. On voit d'un coup d'œil ce qui manque.
- **Série** : nombre de cadences enchaînées sans faute, avec son record.
- L'accompagnement arrive comme récompense de l'étape, puis accélère.
- Chaque séance commence par deux minutes de révision des cases les plus fragiles.
- Une case est acquise après deux réussites **à des jours différents**, pas après une seule.

## Ce qu'il faut construire avant
Le correcteur exige aujourd'hui des notes exactes. Il doit accepter des **familles de voicings** : notes obligatoires (tierce, septième), facultatives (fondamentale, quinte, 9, 13) et interdites. Sans cela, l'étape 4 est impossible.

## Accompagnement basse et batterie
- Simple au départ : walking ou blanches à la basse, ride et charleston, tempo réglable, décompte.
- **En rythme, la pédale ne valide plus** : l'accord est lu pendant sa mesure. Jugement par mesure, pas à la milliseconde, car le Bluetooth ajoute un retard.
- Son sorti par la tablette. L'audio Bluetooth vers le piano est à éviter : retard trop grand.
- Piste à vérifier : envoyer la basse et la batterie en MIDI au CLP-775 pour utiliser ses propres sons.

## Grilles en boucle
- Saisie en jouant : le jeu libre de « Piano en direct » note déjà les accords à la pédale. Ajouter durée, nom, modification et sauvegarde.
- Lecture en boucle avec l'accompagnement, transposition dans les 12 tonalités, export en fichier.

## Ordre de réalisation proposé
1. **L'étape 1 en entier**, avec ses cinq temps, la roue et un accompagnement minimal. On juge la méthode sur une étape réelle avant d'en produire huit.
2. Nouvel accueil : un bouton « Continuer », la route, et « Explorer ».
3. Correcteur par familles de voicings, puis étapes 2 à 4.
4. Grilles personnelles en boucle.
5. Étapes 5 à 8.
6. Prof en direct (voir `FEUILLE_DE_ROUTE_MIDI.md`).

Les identifiants des 89 exercices et la progression enregistrée sont conservés.

## À préciser avec l'utilisateur
- Son niveau réel sur le II–V–I, pour fixer le point de départ.
