# Plan : entrée MIDI (étapes 1 et 2)

30 décembre 2026. Proposition à valider, rien n'est codé.

## Geste de validation
- L'accord proposé est l'ensemble des touches **physiquement enfoncées** au moment où l'on appuie sur la **pédale de gauche** (attendue en CC 67, à confirmer sur le CLP-775).
- Déclenchement une seule fois, au passage de la valeur sous 64 à 64 ou plus.
- Pédale sans aucune note tenue : après correction, passe à l'exercice suivant ; avant correction, ne fait rien.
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
