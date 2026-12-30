# Plan : entrée MIDI (étapes 1 et 2)

30 décembre 2026. Validé par l'utilisateur. **Étapes 1 à 3 codées** (page `piano.html`), essai réussi sur la tablette avec le CLP-775, pédale de gauche comprise ; étape 4 commencée : « Mes voicings » branché, Atelier jazz et Parcours à faire.

## Geste de validation
- L'accord proposé est l'ensemble des touches **physiquement enfoncées** au moment où l'on appuie sur la **pédale de gauche** (attendue en CC 67, à confirmer sur le CLP-775).
- Déclenchement une seule fois par appui : enfoncée à partir de 64, relâchée sous 40.
- Accord juste : le **relâchement de toutes les touches** passe à l'accord suivant, sans nouvel appui (demande de l'utilisateur).
- Accord faux : la correction reste affichée mains levées ; rejouer une note permet de réessayer.
- La pédale de droite (CC 64) est ignorée pour la correction.
- Secours : bouton « Valider » à l'écran, qui prend les dernières notes tenues ensemble. Pas de validation automatique au temps.
- La pédale de validation est réglable (« Appuie sur la pédale à utiliser »).

## Constats dans le code
- Les écrans d'exercice partagent les touches `[data-midi]`, mais chacun garde sa propre sélection et son propre bouton de validation.
- « Construire les accords » raisonne en classes de notes ; Parcours et Atelier jazz en vraies touches.
- Le clavier affiché couvre les notes MIDI 48 à 83 ; `noteX` lève une erreur en dehors.

## Découpage
1. `src/midi-input.js` : connexion, reconnexion, notes tenues, pédale. Sans interface, testable avec de faux messages (vélocité 0 = relâchement, déconnexion = tout relâcher).
2. `src/chord-name.js` : nom de l'accord et degrés selon la tonalité choisie. Réponse « ambigu » admise (C6 = Am7/C) ; dans un exercice, l'accord demandé tranche.
3. Page « Piano en direct » : état de la connexion, notes, accord, degrés, réglage de la pédale. Premier essai réel ici.
4. Branchement sur « Mes voicings », puis Atelier jazz et Parcours.

Notes hors de la plage 48-83 : signalées par un message, jamais ignorées en silence.

## Contrôles
- Les 85 tests existants restent verts ; nouveaux tests pour les modules 1 et 2.
- Essai réel sur la tablette par l'utilisateur avant l'étape 4.

## Affichage
- Le fonctionnement de la pédale reste visible en permanence : dessin des trois pédales, consigne qui change selon le moment, confirmation de réception.
- Nouveau clavier (`src/live-keyboard.js`) : tenue, juste (✓), en trop (×), manquante (+), avec nom et degré sur la touche. La couleur n'est jamais le seul repère.
- Il remplacera l'ancien clavier des autres écrans à l'étape 4.
- Jeu libre : la pédale note l'accord dans une grille avec ses degrés, conservée sur l'appareil.
- Limite : un voicing sans fondamentale est nommé d'après les notes jouées (F A C E = Fmaj7, pas Dm9).

## Mes voicings au piano
- La pédale enregistre l'accord **sans dire s'il est juste** ; le relâchement passe au suivant ; la correction arrive après les trois accords.
- Il faut quatre notes : sinon l'accord est refusé avec une explication. Tout le registre du piano est accepté.
- Pendant la correction, la pédale fait défiler les trois accords, puis rejoue la cadence (erreur) ou en propose une autre (tout juste).
- Connexion et pédale partagées : `src/midi-session.js` et `src/pedal-panel.js`. Styles communs : `src/piano-kit.css`.
- Sans MIDI (iPhone, iPad), l'écran reste utilisable au toucher, sans panneau de pédale.
