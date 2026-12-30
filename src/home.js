// Accueil : reprendre, réviser, suivre la route, explorer, sauvegarder.
import {homeData} from "./home-data.js";
import {exportAll,restoreAll,SAVED,MAX_SIZE} from "./backup.js";
const el=(tag,text="",props={},...children)=>{const e=Object.assign(document.createElement(tag),{textContent:text.replace(/ ([:?!;»])/g,"\u00a0$1"),...props});e.append(...children);return e};
const go=(href,text,className="")=>el("a",text,{href,className:("hub-btn "+className).trim()});
const names=list=>list.length>6?list.slice(0,6).join(", ")+"…":list.join(", ");
const START=[["guide","Je débute","Fondamentale à gauche, tierce et septième à droite."],["four","Je connais mes accords de septième","Quatre sons, avec le plus petit mouvement possible."],["nine","Je joue déjà le II–V–I","Avec la neuvième, dans les 12 tonalités."]];
let notice="";
const storage=(()=>{try{localStorage.length;return localStorage}catch{return {getItem:()=>null,setItem(){}}}})();

export function renderHome(app,{open}){
 const data=homeData(storage),box=el("div","",{className:"wrap hub-wrap"});
 box.append(el("header","",{className:"hub-top"},el("div","Harmonie Trainer",{className:"brand"}),el("p","Harmonie jazz, au piano.")));
 if(data.fresh)box.append(el("section","",{className:"hub-card",id:"start"},el("h1","Par où commencer ?"),el("p","Choisis ce qui te ressemble. Tu pourras changer à tout moment."),
  el("div","",{className:"hub-start"},...START.map(([id,title,text])=>el("a","",{href:"./cadence.html?niveau="+id+"&ton=majeur&mode=learn"},el("b",title),el("span",text))))));
 else{
  const top=el("div","",{className:"hub-now"});
  if(data.resume)top.append(el("section","",{className:"hub-card",id:"resume"},el("p","Là où tu t’es arrêté",{className:"hub-over"}),el("h1",data.resume.title),el("p",data.resume.detail),go(data.resume.href,"Continuer","main")));
  if(data.review){
   const {weak,confirm,detail,href}=data.review;
   top.append(el("section","",{className:"hub-card",id:"review"},el("p","À réviser aujourd’hui",{className:"hub-over"}),el("h2",(weak.length+confirm.length)+(weak.length+confirm.length>1?" tonalités":" tonalité")),
    ...(weak.length?[el("p","À revoir : "+names(weak)+".")]:[]),...(confirm.length?[el("p","À confirmer : "+names(confirm)+". Une deuxième réussite, un autre jour, et c’est acquis.")]:[]),el("p",detail,{className:"hub-soft"}),go(href,"Réviser",data.resume?"":"main")));
  }
  box.append(top);
  if(data.next)box.append(el("p","",{className:"hub-tip"},"Tu as déjà réussi "+data.ready+" tonalités à cette étape. Tu peux commencer la suivante : ",el("a",data.next.title,{href:data.next.href}),"."));
 }
 const route=el("ol","",{className:"hub-route"});
 data.steps.forEach((s,i)=>{
  const state=s.id==="grids"?s.total+" grilles":s.started||s.done?s.done+" / "+s.total+(s.unit==="tonalités"?" acquises":" réussies")+(s.started>s.done?", "+(s.started-s.done)+" en cours":""):s.skip?"À passer si c’est déjà facile":"Pas commencé";
  const bar=el("i","",{className:"hub-bar"},el("i"),el("i"));bar.children[0].style.width=100*s.started/s.total+"%";bar.children[1].style.width=100*s.done/s.total+"%";bar.hidden=s.id==="grids";
  const item=el("a","",{href:s.href},el("b",String(i+1),{className:"hub-n"}),el("span","",{className:"hub-what"},el("b",s.title),el("span",s.text)),el("span","",{className:"hub-state"},el("span",state),bar));
  if(s.here)item.setAttribute("aria-current","step");item.dataset.step=s.id;route.append(el("li","",{},item));
 });
 box.append(el("section","",{},el("h2","La route"),el("p","Chaque étape prépare la suivante. Rien n’est verrouillé.",{className:"hub-soft"}),route));

 const tile=(title,text,target,id="")=>{
  const e=typeof target==="string"?el("a","",{href:target}):el("button","",{type:"button",onclick:target});
  if(id)e.id=id;if(/^https/.test(target)){e.target="_blank";e.rel="noopener noreferrer"}
  e.setAttribute("aria-label",title);e.append(el("b",title),el("span",text));return e;
 };
 box.append(el("section","",{},el("h2","Explorer"),el("p","Pour approfondir un point, en dehors de la route.",{className:"hub-soft"}),el("div","",{className:"hub-tiles"},
  tile("Piano en direct","Joue librement : l’écran nomme tes accords.","./piano.html"),
  tile("Mes voicings","Trois accords, corrigés à la fin.",open.voicings,"openVoicings"),
  tile("Parcours complet","21 leçons et 89 exercices, avec le cours.",open.course,"openCourse"),
  tile("Atelier jazz","Conduite des voix, oreille, harmonisation.",open.jazz,"openJazzLab"),
  tile("II–V–I secondaires","Des questions à choix, sans piano.",open.secondary,"openSecondary"),
  tile("Construire les accords","Trouver les notes d’un accord à l’écran.",open.chords,"openChords"),
  tile("Jeux","Détours au piano, Cinq cases et dictionnaire à la guitare.","./jeux/"),
  tile("Résultats","Tes sessions : parcours, accords, voicings.",open.stats,"openStats"),
  tile("Scale Designer ↗","Site externe : gammes et accords à écouter.","https://ethanhein.com/scaledesigner.html"),
  tile("PianoML ↗","Site externe : partitions avec clavier MIDI.","https://pianoml.org/"))));

 const saved=Date.parse(storage.getItem(SAVED)||""),days=Number.isFinite(saved)?Math.floor((Date.now()-saved)/864e5):null,late=data.hasData&&(days===null||days>14);
 const file=el("input","",{type:"file",accept:".json,application/json",hidden:true,id:"restoreFile",onchange:async()=>{
  const f=file.files[0];if(!f)return;
  try{
   if(f.size>MAX_SIZE)throw Error("Fichier trop volumineux.");
   const r=restoreAll(storage,await f.text());
   notice="Sauvegarde ajoutée : "+[r.keys+" tonalité(s)",r.grids+" grille(s)",r.events+" exercice(s)"].join(", ")+" en plus. Rien n’a été effacé.";
  }catch(e){notice="Restauration impossible : "+e.message}
  renderHome(app,{open});document.getElementById("backup").scrollIntoView({block:"center"});
 }});
 box.append(el("section","",{className:"hub-card",id:"backup"},el("h2","Ta sauvegarde"),
  el("p","Tout reste sur cet appareil. Un seul fichier garde tes tonalités, tes grilles et tes exercices : range-le ailleurs, par exemple dans ton Drive."),
  el("p",days===null?"Aucune sauvegarde pour l’instant.":days===0?"Dernière sauvegarde : aujourd’hui.":"Dernière sauvegarde : il y a "+days+(days>1?" jours.":" jour."),{className:late?"hub-late":"hub-soft"}),
  el("div","",{className:"hub-line"},el("button","Tout sauvegarder",{type:"button",id:"saveAll",className:"hub-btn"+(late?" main":""),onclick(){
   const a=el("a","",{href:URL.createObjectURL(new Blob([exportAll(storage)],{type:"application/json"})),download:"harmonie-sauvegarde-"+new Date().toISOString().slice(0,10)+".json"});
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   try{storage.setItem(SAVED,new Date().toISOString())}catch{}
   notice="Fichier préparé. Vérifie qu’il est bien dans tes téléchargements.";renderHome(app,{open});document.getElementById("backup").scrollIntoView({block:"center"});
  }}),el("button","Restaurer un fichier",{type:"button",id:"restoreAll",className:"hub-btn",onclick:()=>file.click()}),file),
  ...(notice?[el("p",notice,{id:"backupNotice",role:"status"})]:[])));
 notice="";
 document.body.classList.add("hub");app.replaceChildren(box);
 if(data.hasData)navigator.storage?.persist?.().catch(()=>{}); // demande au navigateur de ne pas purger ces données
}
