# Parcours pédagogique : proposition

30 décembre 2026. **Première tranche codée** (`cadence.html`, II–V–I majeur et mineur) ; le reste est une proposition. Priorité n° 1 du projet, à la demande de l'utilisateur : l'application est disparate.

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
- Son par la tablette, ou par le piano en audio Bluetooth **avec calage** (idée de l'utilisateur). On joue avec ce qu'on entend : un retard constant se compense donc entièrement.
- **Calage** : 4 clics de décompte, puis 8 clics sur lesquels on joue une note, à tempo lent. Le décalage retenu est la médiane des écarts, sans les ratés. Il est appliqué à la lecture MIDI et à l'affichage.
- Afficher aussi la régularité : le calage corrige un retard constant, pas un retard qui varie. Refaire le calage si la sortie audio change.
- Le CLP-775 accepte l'audio et le MIDI Bluetooth en même temps (confirmé par l'utilisateur, c'est le principe de Smart Pianist).
- Quand l'élève joue la basse à la main gauche, la basse de l'accompagnement se tait (batterie seule).
- Option « sons du piano (essai) » : basse sur le canal 2, batterie sur le canal 10, numérotation General MIDI. **Batterie confirmée sur le CLP-775 par l'utilisateur (30/12/2026)** ; contrebasse du canal 2 pas encore confirmée. Si besoin, voir le protocole documenté par `hugbug/conpianist` et les notes de `cvp_access`.

## Grilles en boucle
- Saisie en jouant : le jeu libre de « Piano en direct » note déjà les accords à la pédale. Ajouter durée, nom, modification et sauvegarde.
- Lecture en boucle avec l'accompagnement, transposition dans les 12 tonalités, export en fichier.

## Ordre de réalisation proposé
1. **Le II–V–I majeur dans les 12 tonalités**, avec le rituel complet, la roue, le calage et l'accompagnement minimal. Un seul moteur, trois richesses de main droite, pour servir le débutant comme l'utilisateur :
   - tierce et septième ;
   - tierce, quinte, septième ;
   - avec la neuvième.
   Main gauche : la fondamentale. Ensuite, la basse passe à l'accompagnement et la main droite devient un voicing sans fondamentale : c'est l'entrée de l'étape 4.
2. Nouvel accueil : un bouton « Continuer », la route, et « Explorer ».
3. Correcteur par familles de voicings, puis étapes 2 à 4.
4. Grilles personnelles en boucle.
5. Étapes 5 à 8.
6. Prof en direct (voir `FEUILLE_DE_ROUTE_MIDI.md`).

Les identifiants des 89 exercices et la progression enregistrée sont conservés.

## Niveau de l'utilisateur
- Joue déjà le II–V–I : basse à la main gauche, main droite jusqu'à la neuvième. Il entre donc par la troisième richesse, pas par l'étape 1.
- Le parcours doit aussi servir à ceux qui n'ont pas ce niveau : les premières étapes restent, le test d'entrée permet de les sauter.

## Première tranche : ce qui est codé
- Cinq temps : Comprendre, Poser (modèle affiché), Enchaîner (sans modèle), Voyager (3, 6 ou 12 tonalités), Jouer en rythme.
- Quatre richesses : 3-7, 3-5-7, avec 9, sans fondamentale. **Tolérance (demande de l'utilisateur)** : tierce et septième suffisent, une couleur oubliée ou ajoutée est un conseil, jamais une faute. En rythme, la fondamentale peut aussi manquer. Une cadence juste mais plus simple colore la roue de l'étape réellement jouée.
- Ordres : le I devient le II, cycle des quintes, au hasard, mes points faibles.
- En rythme, on peut anticiper d'un demi-temps, lâcher la basse ou corriger une note dans la mesure.
- Différence avec la proposition : dans « Enchaîner », la correction vient à chaque accord ; celle de fin de cadence reste dans « Mes voicings ».
- **Mineur** : IIm7♭5, V7♭9 (puis ♭9♭13), Im6/9. Sur le I, 6, 7 et ♭7 se valent ; sur le V, seule la 13 naturelle est refusée (elle contredit la tierce mineure du I) ; doubler la fondamentale du II est normal.
- Après une validation fausse, l'écran nomme l'accord réellement joué (« Tu joues C9 »), aussi dans « Piano en direct » et dans le bilan en rythme.
- « Je fais quoi ? » explique l'onglet et compare les cinq ; une phrase reste visible en permanence. Raison : l'utilisateur n'avait pas compris seul que Voyager sert à changer de tonalité sans tempo.
- Clavier limité à trois octaves (C2–C5) sur cet écran, agrandi seulement si l'on joue plus loin. L'utilisateur travaille **en portrait**.
- Suivi séparé (`harmonie-route-v1`), inclus dans la sauvegarde complète de l'accueil.

## Accueil : ce qui est codé (`src/home.js`, `src/home-data.js`)
- **Continuer** : rouvre la dernière page de travail, dans l'état où elle a été laissée.
- **À réviser aujourd'hui** : tonalités ratées, puis celles réussies un autre jour, qu'une nouvelle réussite rend acquises. Ouvre « Voyager » avec l'ordre « à réviser aujourd'hui ».
- **La route** en sept étapes, rien de verrouillé : tierce et septième, quatre sons, neuvième, mineur, sans fondamentale, progressions, grilles. À partir de six tonalités réussies, l'étape suivante est proposée. Une étape plus simple que le niveau joué est signalée « à passer si c'est déjà facile ».
- **Premier passage** : trois points de départ au choix. C'est déclaratif, pas un test.
- **Explorer** : les anciens écrans, inchangés, hors de la route.
- **Ta sauvegarde** (`src/backup.js`) : un seul fichier pour tout ; restaurer complète sans rien effacer. Accepte aussi les anciens fichiers. Rappel après 14 jours.
- Limite : les anciens écrans gardent leur habillage clair et leur propre suivi.

## Prof : ce qui est codé (`src/prof.js`, `src/prof-text.js`)
- Bouton « Prof » sur II–V–I, Mes grilles et Piano en direct. Il prépare un texte à coller dans une conversation avec Claude ; rien ne part tout seul.
- Le texte contient : la question (quatre au choix, ou libre), l'exercice, les accords joués depuis le dernier envoi (notes, octaves, degrés, justesse, essais), les mouvements entre accords justes, les étapes acquises et les consignes de réponse.
- « Suite de la même conversation » (coché pendant trois heures après un envoi) : texte court, sans les consignes.
- Principe : les faits sont calculés par l'application ; Claude juge la disposition, la conduite des voix et choisit la suite.
- Limites : copier-coller à chaque échange ; le journal des accords disparaît quand la page est rechargée ; pas branché sur les anciens écrans (Mes voicings, Atelier jazz, Parcours).

## Mes grilles : ce qui est codé (`grilles.html`)
- **Découvrir** (`src/progressions.js`) : 13 progressions dans un ordre conseillé, chacune comparée à la version déjà connue : dominante secondaire, dominantes en chaîne, diminué de passage, IV mineur, backdoor, triton, ♭VI7 en mineur, II–V du substitut, anatole et substituts, Dameron, anatole enrichi, blues à la Parker, Coltrane. Raison : l'utilisateur a demandé ces progressions **sans les connaître** ; une grille sans explication ne suffisait pas.
- Chaque leçon : une idée, « Écouter » avant et après, notes communes en vert au clavier, puis les deux versions à jouer à la suite, à son rythme ou en boucle.
- **Rôle de chaque accord** (`src/chord-role.js`) : calculé, donc valable aussi pour les grilles écrites par l'utilisateur et dans toutes les tonalités (« remplace G7 », « backdoor », « V7 de Dm7 »). Une lecture courante est proposée, pas la seule possible.
- **Écrire** : jouer l'accord puis pédale de gauche, ou le choisir à l'écran. Mesure entière ou demi-mesure, répétition, autres lectures proposées (« Cmaj9 sans fondamentale »).
- **À ton rythme** : la grille accord par accord, sans tempo, avec un exemple facultatif au clavier.
- **Après validation**, l'accord joué reste affiché au clavier jusqu'à la prochaine touche (aussi dans la route II–V–I et « Piano en direct » ; pas dans « Mes voicings », qui corrige à la fin), pour avoir le temps de l'analyser.
- **En boucle** : basse et batterie, sans fin ou 1, 2, 4 tours, changement de tonalité à chaque tour. Un accord non joué n'est pas une faute ; la vérification se coupe pour improviser. Bilan par mesure et record de tempo sans faute.
- Quatre exemples : II–V–I majeur et mineur, blues en fa, blues mineur, anatole. Export et import en fichier.
- Limites : 4/4 seulement, deux accords par mesure au plus, 64 mesures, pas de renversement ni d'accord sur basse étrangère, pas de reprises ni de fins 1 et 2. La correction porte sur les accords, pas sur le rythme.
