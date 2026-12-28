# Harmonie Trainer

Application de formation musicale tactile pour iPhone, iPad et navigateurs modernes.

## Jeux

**[▶ Jouer à Cinq cases](https://ocverclock.github.io/harmonie-trainer/jeux/cinq-cases.html)** : le CAGED appliqué à une grille d’accords, en trois niveaux (tierce et septième, forme, enchaînement).

**[▶ Ouvrir le Dictionnaire](https://ocverclock.github.io/harmonie-trainer/jeux/dictionnaire.html)** : 19 types d’accords de guitare dans les douze tons, avec doigtés, formes CAGED et accord suivant.

**[▶ Jouer à Détours](https://ocverclock.github.io/harmonie-trainer/jeux/detours.html)** : les II–V–I secondaires et les accords de substitution au piano, en six étapes (préparer, voyager, repérer, couleurs, remplacer, ma grille).

[Tous les jeux](https://ocverclock.github.io/harmonie-trainer/jeux/)

## Harmonie Trainer, au piano
https://ocverclock.github.io/harmonie-trainer/

## Version publiée — parcours complet 0.10
- 21 leçons originales et 89 exercices actifs dans l’onglet « Parcours » : positions de tétrades, accords de sixte, notes-guides, enchaînements majeurs/mineurs, sus4 et sus4(♭9), neuvièmes, treizièmes, transpositions, II–V–I secondaires, substitutions tritoniques, voicings sans fondamentale et collections à sept sons.
- Deux évaluations adaptées aux consignes : « position exacte » (touches/octaves exigées) et « libre » (classes de hauteurs sans imposer le renversement). Erreurs et corrections matérialisées en rouge sur le clavier.
- Suivi des exercices maîtrisés par leçon dans le stockage local du navigateur. Les exercices faux se retravaillent sans blocage.
- Mode « Mes voicings » : notes fausses entourées en rouge et propositions de remplacement dans le registre choisi, tant sur le schéma que sur le clavier. Les octaves suggérées ne deviennent pas obligatoires.
- Clavier de piano réaliste : touches noires au-dessus des blanches, défilement horizontal sur téléphone.
- 28 accords de référence, 3 niveaux, sessions de 10 questions et correction musicale.
- Module « II–V–I secondaires » : répondre d'abord à la question, valider, voir la réponse et l'explication, puis les points colorés, leurs trajectoires, les voix isolables et le clavier de l'accord actif.
- 5 exercices secondaires : vers G majeur, D mineur, E mineur, A mineur et F majeur.
- Affichage adaptatif : deux étapes sur téléphone, trois sur grand écran.
- Son à la demande ; aucune requête audio automatique.
- Scores enregistrés localement, sans compte utilisateur.

## Développement
Aucune dépendance à installer pour la page elle-même. Les modules ES et le CSS sont sous `src/`. L'entrée est `index.html`.

Pour les tests de théorie :
```bash
npm test
```

GitHub Actions lance les tests à chaque push sur `main`.

## Inspiration pédagogique

Le [sommaire public des « Bases de l’harmonisation » d’Étienne Guéreau](https://www.pianojazzconcept.com/produit/les-bases-de-lharmonisation-2-2/) inspire l’ordre des notions. L’application, les exercices, les explications et les exemples sont indépendants et originaux ; aucun cours payant, fichier, partition ou standard arrangé de cette formation n’est reproduit.

## Limites et à vérifier
- Tests automatiques exécutés via `npm test` et CI de GitHub sur la pull request ; contrôle manuel de l’audio, du tactile et du rendu iPhone/iPad encore nécessaire.
- La progression du module des II–V–I secondaires n'est pas encore conservée entre sessions.
- Les correspondances de voix sont des exemples pédagogiques explicites, sans calcul de voicings optimisés.
- La version actuelle n'est pas une application native App Store ; pas de garantie de disponibilité hors ligne.
- La publication GitHub Pages doit être activée dans Settings → Pages (Deploy from main /root).

## Documents de projet
- [Références MIDI et voicings jazz — Tonal, PTS et PianoML](docs/REFERENCES_MIDI_VOICINGS.md)
- [Conception : pratique harmonique, génération Tonal et doigtés sur le clavier](docs/ARCHITECTURE_PRATIQUE_HARMONIQUE_ET_DOIGTES.md)
- [Exercices II–V–I avec basses : partitions MusicXML et générateur Tonal](docs/EXERCICES_II_V_I.md)
- [Spécifications](https://docs.google.com/document/d/1NvPK5SX2wOk-WMPpHHmQ7TeAMdlAHomV5AcD_FoYZjc/edit)
- [Consignes de développement pour IA](https://docs.google.com/document/d/1NxDHTKqsd39_yGCiLv1mVcA8gNan3oXxYHmoTXdmSaY/edit)

## Synchronisation visuelle des voix (V0.3)

- **Temps vertical :** les trois accords du II–V–I sont placés en trois rangées, du haut vers le bas.
- **Hauteur horizontale :** chaque point est centré au-dessus de sa touche réelle, noire ou blanche.
- **Couleur et numéro fixes :** une même voix garde exactement sa couleur et son numéro dans les boules, les courbes et sur le clavier de l’accord sélectionné.
- **Un seul défilement tactile :** schéma et clavier bougent ensemble sur les petits écrans ; les boutons d’accord recentrent sur les notes concernées.
- **Conservation du clavier :** géométrie blanche/noire et aspect général inchangés.
- Géométrie partagée dans `src/piano-layout.js` ; tests de concordance dans `tests/music.test.js`.


## Nouveau mode : construire soi-même les voicings (V0.4)

**Le QCM existant est conservé.** Depuis l'accueil, la navigation « Mes voicings » ou une question de QCM, ouvrir le mode de création.

- Un objectif de II–V–I secondaire est proposé, avec les noms des trois accords à réaliser. Il s'agit d'un exercice de **voicing** et non d'identification du II/V/I, qui reste réservé au QCM.
- Pour chaque accord, choisir **quatre touches physiques** du piano (C3 et C4 sont deux notes distinctes) ; retour possible aux accords précédents avant validation globale.
- La correction, seulement après les trois accords, est fondée sur les quatre **classes de notes attendues**, indépendamment des renversements et des octaves. Le mode initial exige l'ensemble complet fondamentale, tierce, quinte, septième ; voicings rootless, omissions et tensions ne sont pas notés comme justes dans ce niveau.
- Après correction : détail des notes absentes/en trop/doublées, visualisation de « Mon voicing » et d'un « Exemple corrigé » avec les mêmes couleurs et centres de touches, comparaison pédagogique des mouvements.
- Les déplacements ne sont **pas** utilisés pour sanctionner une construction d'accord juste. Les positions grave → aigu servent de correspondances visibles entre étapes et ne revendiquent pas être un réarrangement algorithmique optimal.
- Le score (nombre d'accords justes sur trois) est enregistré localement, distinct des sessions d'accords. Les tests de théorie sont dans `tests/voicing.test.js`.


## Suivi des agents et validation

Les trois chantiers sont consignés dans le **[journal des agents et décisions](docs/AGENT_WORK_LOG.md)**. Le 17 octobre 2026, l'utilisateur a donné une **autorisation explicite de publication du parcours complet** ; cette autorisation est spécifique au travail décrit dans la PR correspondante. Toute autre future évolution majeure devra être validée selon la règle habituelle.


## Enrichissement des cours (V0.6 — publié)

- Chacun des quatre chapitres présente maintenant **une introduction pédagogique**, son intérêt, le principe à connaître et l'objectif d'apprentissage.
- Avant les exercices de chaque leçon : **pourquoi**, **explication**, **exemple résolu**, **deux écoutes comparatives** et **question de compréhension**.
- Distinction fondamentale : un **renversement** change la basse ; une **disposition / position** modifie l'espacement ou la succession des voix, parfois avec la même basse.
- Le programme passe de **52 à 89 exercices** en ajoutant 37 activités (transpositions majeures/mineures, nouvelles touches noires et premiers renversements véritables). Les 52 exercices d'origine restent aux mêmes indices ; les clés de progression déjà sauvegardées dans le navigateur ne sont donc pas déplacées.
- Les nouveaux exercices utilisent explicitement des tonalités telles que Ré majeur, Si♭, Mi♭, La♭, Ré♭, Fa♯ majeur/mineur et Si mineur. Les notes sont toujours situées dans le clavier MIDI 48–83.
- Les orthographes théoriques sont indiquées dans le corrigé pour les variantes (`Mi♯` ou `Do♭` selon tonalité), même si le clavier MIDI utilise les mêmes touches enharmoniques.

L'évolution du suivi et des sauvegardes est publiée en V0.7. Voir les [PR #8 (cours)](https://github.com/ocverclock/harmonie-trainer/pull/8) et [#9 (sauvegarde)](https://github.com/ocverclock/harmonie-trainer/pull/9). Recette Safari iPhone et iPad à effectuer sur appareils réels.


## Suivi de progression V2 et sauvegardes portables (V0.7 — publié)

- « Reprendre mon travail » retrouve le **dernier exercice visité**, et non la première leçon incomplète ; si le curseur est introuvable après une mise à jour, le système revient au parcours normal.
- Les nouvelles tentatives sont archivées dans `harmonie-progress-v2`, indexées par **ID d'exercice stable et tonalité** ; le statut « déjà réussi » et le résultat de la dernière tentative restent distincts.
- Les données originales `harmonie-parcours-v1` sont préservées pendant la migration et continuent d'alimenter les anciens indicateurs. Les 52 anciens exercices restent à leurs indices historiques ; les 37 nouveaux ont leur propre ID.
- Le parcours propose « Exporter mes progrès » (fichier JSON daté) et « Importer une sauvegarde » (aperçu du nombre d'éléments, confirmation, fusion sans réinitialiser le stockage existant).
- **Aucune synchronisation automatique** : l'utilisateur doit sauvegarder le fichier dans Fichiers / iCloud Drive ou un autre emplacement de son choix et le réimporter sur l'autre appareil. Les données peuvent être perdues si Safari efface le stockage et qu'aucun fichier n'a été exporté.
- Contrôles : migration V1, validation des fichiers, dédoublonnage des tentatives, préservation des réussites et refus de contenus invalides ; tests dans `tests/progress-store.test.js`.

**Limites connues :** les événements détaillés sont plafonnés à 3 000 dans le navigateur, sans effacer les acquis historiques importés ; la fusion de deux appareils utilise des UUID de tentatives et consolide les acquis historiques par maximum, sans prétendre résoudre toutes les divergences de parcours. La validation Safari iPhone/iPad reste à réaliser. Pas de serveur ni de compte.

## Publication vérifiée — 17 octobre 2026

- Les PR **#8 puis #9** ont été fusionnées sur `main` (commits de fusion `7cb2f8a` et `c0225d5`).
- Les suites de tests des deux PR sont vertes ; le workflow [Pages deployment smoke check](https://github.com/ocverclock/harmonie-trainer/actions/runs/39058070676) a réussi en accédant à la page publique et en téléchargeant le nouvel `index.html`, les modules de cours, de tonalités, de progression et du clavier.
- Version testable : https://ocverclock.github.io/harmonie-trainer/ — onglet **Parcours**, puis **Exporter mes progrès** / **Importer une sauvegarde** dans le tableau du parcours.
- **Non vérifié dans ce contrôle** : gestes tactiles sur Safari iPhone, fonctionnement audio sur appareil réel, sélection/import de fichier via l'app Fichiers sur iOS, et parcours utilisateur complet dans un navigateur. Le contrôle Pages confirme la disponibilité HTTP des ressources, pas l'absence de tout défaut d'interface.

## Construction variée et mémoire du voicing précédent (v0.8)

- **Construire les accords** : chaque nouvelle session de 10 questions tire désormais des accords dans des tonalités variées (chromatisme compris), avec davantage de touches noires, des fondamentales contrastées et un équilibre entre qualités d'accords. Le corpus théorique de base n'est pas modifié ; les réponses générées sont calculées à partir des intervalles et des noms de notes contextualisés.
- **Parcours → leçon → Mélanger pour réviser** : exercices de la leçon présentés dans un ordre nouveau, les acquis à retravailler en premier et, si possible, alternance des tonalités. Un bouton permet de retrouver l'ordre pédagogique. L'identifiant original et les statistiques restent liés à l'exercice, pas à sa position visuelle. Le mode guidé conserve l'ordre normal par défaut.
- **Mes voicings** : lors de la construction du II ou du I suivant, quatre petits anneaux discrets rappellent les **touches réellement jouées dans l'accord précédent**, même pour les notes communes. Les touches choisies pour le nouvel accord restent visibles en bleu. Aucune note de la correction n'est révélée avant validation ; aucun repère au premier accord ou si l'accord précédent est incomplet.
- En ouvrant librement **Mes voicings**, le départ change de cadence de façon aléatoire ; **Nouvelle cadence aléatoire** évite la répétition immédiate. Depuis le QCM, la cadence voulue par l'utilisateur reste imposée.
- Aucune géométrie du clavier modifiée ; noms et couleurs des voix, diagramme et défilement partagé conservés. Tests : `tests/practice-random.test.js`.

## Trois degrés de difficulté pour « Construire les accords » (v0.9)

Sur l'accueil, sélectionner une **difficulté** puis une **famille d'accords** (triades, 7e, accords avancés). Le choix d'aide est indépendant du type d'accord et ne modifie pas les 89 exercices du Parcours ni leur progression.

- **Découverte** : fondamentales usuelles (Do, Ré, Mi, Fa, Sol, La, Si♭), pas plus de deux touches noires par accord, rappel des degrés de construction et bouton pour écouter la fondamentale.
- **Entraînement** : le comportement antérieur, sessions mélangées, 10 questions, tonalités variées, corrections après réponse.
- **Défi** : trois **familles musicales nouvelles** : (1) sixte C6/Cm6 à **4 notes**, (2) neuvième C9/Cm9 à **4 notes** (quinte omise), (3) treizième C13 à **5 notes** (quinte et onzième omises). Les tonalités difficiles restent utilisées, sans révélation des notes avant validation.

En **Découverte** et **Entraînement**, les familles classiques restent triades, septièmes et accords avancés. En **Défi**, les trois cartes deviennent sixte, neuvième et treizième. Chaque score conserve `difficulty` et `level` : les anciennes sessions restent visibles, sans modification ni suppression.


## Atelier jazz interactif — V0.10 publiée

La navigation propose **Atelier jazz**, également accessible depuis la page d'accueil, le Parcours et Progression.

- **Conduite des voix** : cinq cadences de trois accords à quatre notes construits par l'élève. À chaque accord suivant, les touches qu'il a réellement jouées restent visibles par un repère discret. Le correcteur distingue la justesse de l'accord des mouvements des voix, quantifie notes communes, demi-tons, grands sauts et déplacement total, et propose un autre voicing valide à écouter pour comparer l'économie du mouvement, sans imposer un renversement unique.
- **Oreille harmonique** : cinq qualités (maj7, m7, dominante 7, demi-diminué et sus4) écoutées sans dévoiler les notes à l'avance. Les questions changent de tonalité. La maîtrise demande au moins deux réussites dans deux tonalités distinctes ; les erreurs récentes et révisions sont visibles dans l'atelier.
- **Réarmonisation guidée** : quatre petites mélodies **originales**, avec choix entre plusieurs dominantes et substitutions qui peuvent fonctionner musicalement. L'élève écoute la mélodie et les différentes solutions. Ce n'est pas encore un éditeur libre de mélodies.
- Les tentatives utilisent le même **registre versionné V2** que le Parcours et sont incluses dans l'export/import JSON existant. Le clavier réaliste, les modes QCM, Mes voicings et les choix de difficulté **Guidé / Standard / Challenge** restent disponibles.

**Tests vérifiés :** [CI musicale](https://github.com/ocverclock/harmonie-trainer/actions/runs/39063945686), [test Chromium mobile/tablette](https://github.com/ocverclock/harmonie-trainer/actions/runs/39063945655), [déploiement Pages](https://github.com/ocverclock/harmonie-trainer/actions/runs/39063945488) et [vérification HTTP des modules publiés](https://github.com/ocverclock/harmonie-trainer/actions/runs/39063945670) : tous en succès.

**Reste à valider sur matériel réel :** gestes tactiles et audio Safari iPhone/iPad, import/export depuis l'application Fichiers, rendu VoiceOver. Les voix sont comparées du grave vers l'aigu, ce qui ne simule pas exactement un doigté humain ; les exercices de réharmonisation sont guidés et non une création de mélodie libre.

## Défi réellement avancé V0.11

En mode **Défi**, les trois familles demandent explicitement :

- **Niveau 1 — accords de sixte : 4 notes** : majeur 6 (1–3–5–6) et mineur 6 (1–♭3–5–6).
- **Niveau 2 — voicings de neuvième : 4 notes** : 9 (1–3–♭7–9), m9 (1–♭3–♭7–9). La quinte est omise dans cette réalisation jazz, même si l’accord 9 théorique peut comporter cinq notes.
- **Niveau 3 — voicings de treizième : 5 notes** : 13 (1–3–♭7–9–13), quinte et onzième omises. Par exemple **C13 = Do–Mi–Si♭–Ré–La**.

La validation demande exactement 4 ou 5 notes distinctes selon la famille. La correction explique intervalles et omissions. Les modes Découverte et Entraînement restent inchangés, et les résultats antérieurs sont conservés.

## Formation des accords V0.12 — 8 niveaux indépendants des tonalités

**Nouveau fonctionnement :** choisir un **niveau de construction** puis une **difficulté de tonalités**, enfin appuyer sur « Commencer les 10 exercices ». Le niveau sélectionné ne change plus quand la difficulté change. La sélection initiale est **Niveau 6 : accords de neuvième, Intermédiaire**, telle que demandée.

| Niveau | Structure (indépendante de la difficulté) | Notes |
| --- | --- | --- |
| 1 | Triades majeures / mineures | 3 |
| 2 | Diminués / augmentés / sus4 | 3 |
| 3 | maj7 / m7 | 4 |
| 4 | 7 / m7♭5 / dim7 | 4 |
| 5 | 6 / m6 | 4 |
| 6 | 9 / m9 (quinte omise dans le voicing jazz) | 4 |
| 7 | 13 / maj13 / m13 (quinte et onzième omises) | 5 |
| 8 | 7♭9 / 7♯9 / 7♭13 (extensions altérées) | 4 à 5 |

- **Facile** : choix parmi six fondamentales usuelles (Do, Ré, Fa, Sol, La, Si♭) ; degrés affichés et fondamentale audible.
- **Intermédiaire** : fondamentales Ré, Mi♭, Mi, La♭, La, Si♭ sans indices.
- **Difficile** : toutes les douze fondamentales, y compris Ré♭, Sol♭ et Si ; sans indices.
- La correction évalue les **classes de notes**, pas un renversement imposé : octave et ordre sont libres. Pour les exercices sur des dispositions pianistiques réelles, utiliser « Mes voicings » ou « Atelier jazz ».
- Les anciennes questions et leurs scores sont conservés dans `harmonie-sessions-v2`. Les nouvelles sessions enregistrent `schemaVersion:3`, `familyId`, `realizationId`, `difficulty` et `level` ; les anciennes restent étiquetées « famille non enregistrée » sans leur attribuer rétroactivement une nouvelle signification.
- Les démonstrations des nouvelles extensions sont jouées dans un registre musical réparti sur les octaves, et non empilées dans la même octave.
- Tests unitaires : toutes les 8 familles et 3 difficultés, théorie des notes et progression des tonalités ; tests Chromium mobile/tablette des choix indépendants et des 10 exercices jusqu'à l'enregistrement du résultat.

## Outil complémentaire externe — Scale Designer

La page **Accueil** contient un lien visible vers [Scale Designer d’Ethan Hein](https://ethanhein.com/scaledesigner.html), qui permet de construire et écouter des gammes et des accords. Le lien s'ouvre dans un nouvel onglet, sans transmettre les résultats locaux de Harmonie Trainer à cet outil. Ressource externe indépendante, sans intégration ni synchronisation de données.

## Outil complémentaire externe — PianoML

La page **Accueil** propose également [PianoML](https://pianoml.org/) : pratique de partitions au clavier MIDI, attente des notes, mains séparées, boucles, tempo et exercices techniques. Voir les [références et limites observées](docs/REFERENCES_MIDI_VOICINGS.md#pianoml--pratique-dune-partition-et-cycles-techniques). Le lien ouvre un site indépendant dans un nouvel onglet ; aucun résultat local n'est synchronisé avec ce service.

## Base PianoML intégrée

Le lecteur PianoML et ses sources sont dans [`apps/pianoml`](apps/pianoml).
Accueil sans animation et doigtés MusicXML sur le clavier : voir
[installation, changements et limites](docs/INTEGRATION_PIANOML.md).
Le raccordement au parcours harmonique reste à réaliser.
