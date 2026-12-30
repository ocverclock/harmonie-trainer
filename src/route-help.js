// « Je fais quoi ? » : ce qu'on attend de l'élève dans chaque onglet.
export const HELP={
 learn:{line:"Écoute la cadence et regarde les notes. Rien à réussir ici.",
  steps:["Choisis majeur ou mineur, puis la richesse de la main droite.","Touche « Écouter » : les trois accords s’affichent sur le clavier.","Touche un accord en haut pour le revoir aussi longtemps que tu veux."],
  next:"Quand tu vois quelles notes bougent d’un accord à l’autre, passe à Poser."},
 place:{line:"Joue les notes montrées, un accord après l’autre.",
  steps:["Plaque l’accord indiqué en jaune sur le clavier. Une autre disposition juste est acceptée.","Garde les touches enfoncées et appuie sur la pédale de gauche.","Si c’est juste, relâche : l’accord suivant arrive. Sinon, tu vois ce que tu as joué et ce qui manque."],
  next:"Cet onglet ne colore pas la roue. Quand tes mains connaissent le chemin, passe à Enchaîner."},
 link:{line:"Joue la cadence de mémoire, toujours dans la même tonalité.",
  steps:["Choisis la tonalité sur la roue.","Joue les trois accords sans modèle, en validant chacun à la pédale de gauche.","La cadence recommence en boucle : cherche le plus petit mouvement de la main droite.","Tierce et septième suffisent pour être juste. Une neuvième oubliée ou ajoutée n’est pas une faute."],
  next:"Une cadence sans faute colore la tonalité sur la roue. Ensuite, passe à Voyager."},
 travel:{line:"Joue la cadence en changeant de tonalité, à ton rythme, sans tempo.",
  steps:["Choisis l’ordre et le nombre de tonalités.","Joue II, V, I en validant à la pédale de gauche. Prends ton temps : rien ne défile.","Après le I, la tonalité change toute seule. La suivante est annoncée en haut.","Tierce et septième suffisent pour être juste. Une neuvième oubliée ou ajoutée n’est pas une faute."],
  next:"C’est l’onglet principal pour apprendre les 12 tonalités. Ajoute le tempo seulement quand c’est fluide."},
 groove:{line:"Même cadence avec la batterie : chaque accord dans sa mesure.",
  steps:["La première fois, touche « Caler le retard ».","Lance avec la pédale de gauche ou « Démarrer ». Après 4 temps, joue chaque accord pendant sa mesure. Le I dure deux mesures.","Ne valide pas à la pédale : l’accord est lu tout seul. Le bilan arrive à la fin.","Garde la tierce et la septième, le reste est libre : avec ou sans neuvième, avec ou sans fondamentale."],
  next:"Si tu perds le fil, baisse le tempo ou reviens à Voyager."}
};
