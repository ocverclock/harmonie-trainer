// Progressions à découvrir : une idée à la fois, toujours comparée à ce que l'on connaît déjà.
// grid : ce que l'on joue ensuite. Par défaut, la version connue puis la nouvelle.
import {parseBars} from "./grid-store.js?v=2";
const LIST=[
 {group:"Préparer un accord",items:[
  {id:"secondaire",title:"La dominante secondaire",key:"C",tempo:90,before:"Cmaj7|Am7|Dm7|G7",after:"Cmaj7|A7|Dm7|G7",
   idea:"Tu sais que G7 mène à C. N’importe quel accord peut avoir sa propre dominante : A7 mène à Dm7 de la même façon.",
   listen:"Une seule note change entre Am7 et A7 : C devient C♯. Elle tire vers D, et Dm7 paraît attendu.",
   where:"Partout. C’est la base de toutes les étapes suivantes."},
  {id:"chaine",title:"Les dominantes en chaîne",key:"C",tempo:90,before:"Em7|Am7|Dm7 G7|Cmaj7",after:"E7|A7|D7 G7|Cmaj7",
   idea:"Chaque dominante mène à la suivante, qui est elle-même une dominante. La résolution est repoussée jusqu’à C.",
   listen:"Joue seulement tierce et septième : les deux notes descendent ensemble par demi-tons, jusqu’à G7.",
   where:"Le pont de l’anatole (« I Got Rhythm »), avec deux mesures par accord."},
  {id:"diminue",title:"Le diminué de passage",key:"C",tempo:90,before:"Cmaj7|A7♭9|Dm7|G7",after:"Cmaj7|C♯°7|Dm7|G7",
   idea:"C♯°7, c’est A7♭9 sans sa fondamentale. La main droite garde les mêmes notes, seule la basse change.",
   listen:"La basse monte par demi-tons : C, C♯, D.",
   where:"Dans les anatoles, et sous beaucoup de mélodies qui montent par degrés."}]},
 {group:"Emprunter au mineur",items:[
  {id:"iv-mineur",title:"Le IV mineur",key:"C",tempo:80,before:"Cmaj7|Fmaj7|Cmaj7|%",after:"Cmaj7|Fmaj7 Fm6|Cmaj7|%",
   idea:"Avant de revenir à C, l’accord de F devient mineur. Il est emprunté à la tonalité de C mineur.",
   listen:"Suis une seule note : A, puis A♭, puis G. C’est elle qui donne ce ton nostalgique.",
   where:"Dans d’innombrables ballades et chansons. Il ouvre la porte au backdoor."},
  {id:"backdoor",title:"Le backdoor",key:"C",tempo:90,before:"Dm7|G7|Cmaj7|%",after:"Fm7|B♭7|Cmaj7|%",
   idea:"Fm7 B♭7 devrait mener à E♭. On arrive pourtant à C, par la porte de derrière. C’est le IV mineur de l’étape précédente : B♭9 contient les quatre notes de Fm6.",
   listen:"Encore A♭ qui descend vers G. Il n’y a pas de B naturel : l’arrivée est plus douce qu’avec G7.",
   where:"Au début de « Lady Bird », et dans « Misty »."}]},
 {group:"Remplacer la dominante",items:[
  {id:"triton",title:"La substitution tritonique",key:"C",tempo:90,before:"Dm7|G7|Cmaj7|%",after:"Dm7|D♭7|Cmaj7|%",
   idea:"D♭7 remplace G7, car les deux accords ont la même tierce et la même septième, échangées : F et B. Dans D♭7, B s’écrit C♭.",
   listen:"La basse glisse par demi-tons : D, D♭, C. Ta main droite peut rester celle de G7.",
   where:"Presque partout où une dominante descend vers son accord. Essaie-la dans tes propres II–V–I."},
  {id:"triton-mineur",title:"Le ♭VI7 en mineur",key:"Cm",tempo:90,before:"Cm6|D7♭9|G7♭9|Cm6",after:"Cm6|A♭7|G7♭9|Cm6",
   idea:"La même substitution, un cran plus tôt : A♭7 remplace D7, la dominante de G7.",
   listen:"La basse pose A♭ puis G. La tension monte avant même d’arriver sur la dominante.",
   where:"À la neuvième mesure du blues mineur."},
  {id:"triton-ii-v",title:"Le II–V du substitut",key:"C",tempo:80,before:"Dm7|G7|Cmaj7|%",after:"Dm7 G7|A♭m7 D♭7|Cmaj7|%",
   idea:"Une dominante peut toujours être précédée de son II. On ajoute donc A♭m7 devant D♭7, le substitut de G7.",
   listen:"Le même II–V joué deux fois, à un triton de distance. Le second sonne « dehors », puis rentre à C.",
   where:"Dans le bebop, pour surprendre sans perdre la résolution."}]},
 {group:"Tourner en rond",items:[
  {id:"turnaround",title:"L’anatole et ses substituts",key:"C",tempo:90,before:"Cmaj7 A7|Dm7 G7",after:"Cmaj7 E♭7|Dm7 D♭7",
   grid:"Cmaj7 A7|Dm7 G7|Cmaj7 A7|Dm7 G7|Cmaj7 E♭7|Dm7 D♭7|Cmaj7 E♭7|Dm7 D♭7",
   idea:"Deux mesures qui ramènent au début. On remplace les deux dominantes : E♭7 pour A7, D♭7 pour G7.",
   listen:"La basse descend tout droit après C : E♭, D, D♭, puis C.",
   where:"À la fin de presque toutes les grilles, pour relancer le tour suivant."},
  {id:"dameron",title:"Le turnaround de Tadd Dameron",key:"C",tempo:90,before:"Cmaj7 A7|D7 G7",after:"Cmaj7 E♭maj7|A♭maj7 D♭maj7",
   grid:"Cmaj7 A7|D7 G7|Cmaj7 A7|D7 G7|Cmaj7 E♭maj7|A♭maj7 D♭maj7|Cmaj7 E♭maj7|A♭maj7 D♭maj7",
   idea:"On part des dominantes A7, D7, G7. On prend leurs substituts, E♭, A♭ et D♭, mais en accords maj7.",
   listen:"Plus rien ne tire vraiment : ce sont des couleurs qui flottent, puis D♭ glisse vers C.",
   where:"La fin de « Lady Bird ». Il existe des variantes avec des accords 7."}]},
 {group:"Tout réunir",items:[
  {id:"anatole-riche",title:"L’anatole enrichi",key:"B♭",tempo:90,whole:true,before:"B♭maj7 G7♭9|Cm7 F7|Dm7 G7♭9|Cm7 F7|Fm7 B♭7|E♭maj7 E°7|B♭maj7 G7♭9|Cm7 F7",after:"B♭maj7 B°7|Cm7 C♯°7|Dm7 D♭7|Cm7 F7|Fm7 B♭7|E♭maj7 A♭7|B♭maj7 G7♭9|Cm7 F7",
   idea:"La même forme de huit mesures, avec presque tout ce que tu viens d’apprendre : diminués, triton, dominantes secondaires et backdoor.",
   listen:"Dans les trois premières mesures, la basse monte par demi-tons : B♭, B, C, C♯, D.",
   where:"Touche chaque accord pour retrouver son rôle avant de lancer la boucle."},
  {id:"parker",title:"Le blues à la Parker",key:"F",tempo:100,whole:true,before:"F7|B♭7|F7|Cm7 F7|B♭7|B°7|F7|Am7♭5 D7♭9|Gm7|C7|F7 D7♭9|Gm7 C7",after:"Fmaj7|Em7♭5 A7♭9|Dm7 G7|Cm7 F7|B♭7|B♭m7 E♭7|Am7|A♭m7 D♭7|Gm7|C7|Fmaj7 D7♭9|Gm7 C7",
   idea:"Toujours un blues de douze mesures, et toujours B♭7 à la cinquième. Mais au lieu d’attendre sur F7, on y descend par une suite de II–V.",
   listen:"À partir de la mesure 6, les accords mineurs descendent par demi-tons : B♭m7, Am7, A♭m7, Gm7.",
   where:"La forme de « Blues for Alice »."},
  {id:"coltrane",title:"Le cycle de Coltrane",key:"C",tempo:70,before:"Dm7|G7|Cmaj7|%",after:"Dm7 E♭7|A♭maj7 B7|Emaj7 G7|Cmaj7",
   idea:"Un II–V–I que l’on fait passer par deux autres tonalités, A♭ et E. Chacune est annoncée par sa dominante.",
   listen:"Les trois arrivées, A♭, E et C, sont séparées par des tierces majeures. L’octave est coupée en trois parts égales.",
   where:"« Countdown » et « Giant Steps ». C’est difficile : commence très lentement."}]}
];
export const GROUPS=LIST.map(g=>({name:g.group,items:g.items.map(p=>{
 const before=parseBars(p.before),after=parseBars(p.after),bars=p.grid?parseBars(p.grid):p.whole?after:[...before,...after];
 return {...p,before,after,grid:{name:p.title,key:p.key,tempo:p.tempo,best:0,bars,from:p.id}};
})}));
export const PROGRESSIONS=GROUPS.flatMap(g=>g.items);
