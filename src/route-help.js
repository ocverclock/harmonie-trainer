// « Je fais quoi ? » : ce qu'on attend de l'élève dans chaque onglet.
export const ROUTE_TABS=[["learn","Comprendre"],["place","Poser"],["link","Enchaîner"],["travel","Voyager"],["groove","Jouer en rythme"]];
export const GRID_TABS=[["learn","Découvrir"],["write","Écrire"],["slow","À ton rythme"],["loop","En boucle"]];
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
  next:"Si tu perds le fil, baisse le tempo ou reviens à Voyager. Quand c’est fluide, ouvre « Mes grilles », onglet Découvrir : backdoor, triton et autres détours."}
};
export const GRID_HELP={
 learn:{line:"Une progression à la fois, comparée à ce que tu connais déjà.",
  steps:["Touche « Écouter » sur la première ligne, puis sur la seconde. Recommence jusqu’à entendre la différence.","Touche un accord pour voir ses notes au clavier et comprendre son rôle.","« Jouer à mon rythme » ou la pédale de gauche : tu joues les deux versions à la suite, avec un exemple au clavier.","« En boucle » : même chose avec basse et batterie."],
  next:"Suis l’ordre de la liste, chaque étape prépare la suivante. Un ✓ marque une progression jouée sans faute, avec ton meilleur tempo si c’était en boucle."},
 write:{line:"Joue ou choisis les accords de ta grille, mesure par mesure.",
  steps:["Choisis la tonalité du morceau : elle donne le nom des accords et leurs degrés.","Joue un accord avec sa fondamentale à la basse, puis appuie sur la pédale de gauche : il s’écrit et on passe à la mesure suivante.","Mauvais nom ? Touche une autre lecture proposée. Tu peux aussi choisir l’accord à l’écran.","Deux accords dans une mesure : choisis « ½ mesure ». Même accord que la mesure d’avant : touche « Répéter »."],
  next:"Touche une mesure pour la corriger. Tout est enregistré au fur et à mesure sur cet appareil."},
 slow:{line:"Joue ta grille à ton rythme, sans tempo.",
  steps:["Joue l’accord en surbrillance et valide avec la pédale de gauche.","Si c’est juste, relâche : on passe à l’accord suivant.","« Montrer un exemple » affiche une position possible sur le clavier.","« À chaque tour » permet de changer de tonalité quand la grille est finie."],
  next:"Tierce et septième suffisent pour être juste, le reste est libre."},
 loop:{line:"La grille tourne avec basse et batterie. Joue par-dessus.",
  steps:["Lance avec la pédale de gauche ou « Démarrer ». Après 4 temps, la grille défile.","Joue chaque accord pendant sa durée, sans valider. Un accord que tu ne joues pas n’est pas une faute.","Pour improviser une mélodie, décoche « Vérifier mes accords »."],
  next:"À l’arrêt, tu vois les accords à revoir."}
};
export function createHelp({tabs,help,onGo}){
 const box=document.createElement("dialog"),$=id=>box.querySelector("#"+id);box.id="helpBox";box.setAttribute("aria-labelledby","helpTitle");
 box.innerHTML='<h2 id="helpTitle"></h2><ol id="helpSteps"></ol><p id="helpNext"></p><h3>Les onglets</h3><div id="helpTabs"></div><div class="line"><button id="helpClose" type="button" class="main">J’ai compris</button></div>';
 document.body.append(box);$("helpClose").onclick=()=>box.close();
 return {
  closed(){if(!box.open)return false;box.close();return true}, // la pédale ferme l'aide
  show(current){
   const h=help[current];$("helpTitle").textContent=tabs.find(m=>m[0]===current)[1];$("helpNext").textContent=h.next;
   $("helpSteps").replaceChildren(...h.steps.map(t=>{const e=document.createElement("li");e.textContent=t;return e}));
   $("helpTabs").replaceChildren(...tabs.map(([id,title])=>{const b=document.createElement("button"),t=document.createElement("b");b.type="button";t.textContent=title;b.append(t,help[id].line);if(id===current)b.setAttribute("aria-current","true");b.onclick=()=>{box.close();onGo(id)};return b}));
   box.showModal();box.scrollTop=0;
  }
 };
}
