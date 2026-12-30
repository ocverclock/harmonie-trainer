# Feuille de route : piano MIDI et « prof en direct »

Dernière mise à jour : 30 décembre 2026. **Étapes 1 et 2 codées** dans `piano.html`, essai réussi sur la tablette (pédale de gauche comprise) ; le reste n'est pas commencé.

## Décisions de l'utilisateur
- Base : `harmonie-trainer`. Objectif : **harmonie jazz** (pas l'harmonie classique).
- Priorité à l'approche pédagogique.
- Matériel : Galaxy Tab A8 (Chrome) et Yamaha CLP-775.
- Afficher le **nom de l'accord** et les **degrés**. Portée : plus tard, si utile.
- Mémoriser la progression. Git sert au partage ; un usage local risque de devenir nécessaire.
- Usage non commercial.
- Validation d'un accord : prendre les notes **maintenues**, pas toutes les notes touchées (une fausse note relâchée ne compte pas). La **pédale de gauche** valide la position. Détail : [`PLAN_ENTREE_MIDI.md`](PLAN_ENTREE_MIDI.md).
- Usage local hors ligne souhaité.
- L'esthétique et le parcours pédagogique actuels sont un premier jet : les revoir et les clarifier.

## Vérifié
- Le MIDI Bluetooth fonctionne : test réussi par l'utilisateur avec <https://fheyen.github.io/midi-chords/>.
- `src/` ne contient aucune entrée MIDI : les notes viennent du clavier à l'écran.

## Étapes, dans l'ordre
1. **Entrée MIDI** (Web MIDI) : affichage des notes tenues, gestion de la pédale de sustain et des notes hors de la plage 48–83.
2. **Nom de l'accord et degrés** en direct. La tonalité est choisie par l'utilisateur, pas devinée. Orthographe des notes selon la tonalité (le MIDI ne distingue pas Do♯ de Ré♭). Évaluer [Tonal](https://github.com/tonaljs/tonal) (MIT), déjà cité dans `REFERENCES_MIDI_VOICINGS.md`.
3. **« Mes voicings »** au piano, puis « Atelier jazz », puis Parcours.
4. **Pédagogie** : expliquer le pourquoi des notes-guides et de la conduite des voix.
5. **Prof, version sans serveur** : un bouton « Copier ma réponse » (notes MIDI, accord demandé, tonalité) à coller dans la conversation avec Claude.
6. **Prof, version connecteur MCP** (à étudier après l'étape 5) : outils du type `poser_question` et `lire_reponse`.
7. **Usage local** : application installable et utilisable hors ligne ; NAS seulement si nécessaire.
8. **Portée** : seulement si elle manque à l'usage.
9. **Parcours pédagogique** : le clarifier (proposition à valider avant de coder, sans perdre la progression enregistrée).
10. **Esthétique** : la revoir pour la tablette, après le parcours.

## Contraintes du « prof en direct »
- Claude n'entend pas le piano et ne reçoit pas les notes en continu : l'échange se fait tour par tour.
- Un connecteur MCP doit être joignable en HTTPS depuis l'extérieur ; un NAS purement local ne suffit pas.
- La justesse des notes se corrige dans l'application, sans IA. Claude sert à juger les voicings, la conduite des voix et à choisir l'exercice suivant.
- Aucune clé d'API dans le dépôt ni dans la page publiée.

## Mémoire de la progression
- La progression est stockée dans le navigateur ; « Exporter mes progrès » produit un fichier JSON.
- Changer d'adresse (GitHub Pages vers NAS) repart d'un stockage vide : exporter puis importer.
- Ne pas publier les fichiers de progression dans ce dépôt, qui est public.

## Règles de travail
Celles de [`AGENT_WORK_LOG.md`](AGENT_WORK_LOG.md) : branche dédiée, compte rendu, aucune fusion dans `main` sans validation explicite.

## Idées retenues de l'utilisateur (30 décembre 2026)
- Enchaîner les II–V–I majeurs ou mineurs les uns derrière les autres, dans toutes les tonalités.
- Petit accompagnement basse et batterie, dans l'esprit de Band-in-a-Box.
- Enregistrer des grilles et les faire tourner en boucle avec l'accompagnement.
- **Priorité : une pédagogie progressive et ludique, qui relie l'ensemble.** Proposition : [`PARCOURS_PEDAGOGIQUE.md`](PARCOURS_PEDAGOGIQUE.md).

## Prochaine action
Essai du bouton « Prof » (étape 5) pendant quelques séances. Si l'échange aide vraiment mais que le copier-coller lasse, étudier l'étape 6 (connecteur). Sinon : usage hors ligne, ou habillage commun des anciens écrans. Restent à confirmer : contrebasse MIDI, retard mesuré, fichier de sauvegarde sur Android.
