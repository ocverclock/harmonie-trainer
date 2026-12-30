import {midiSession,linkText} from "./midi-session.js?v=2";
import {createPedalPanel} from "./pedal-panel.js?v=2";
import {nameChord,romanOf,cadence,noteInKey,pitchOf,INTERVALS,MAJOR_KEYS,MINOR_KEYS,describePlayed} from "./chord-name.js?v=2";
import {chordAt,gradeVoicing} from "./voicing-families.js?v=2";
import {createKeyboard,keep} from "./live-keyboard.js?v=4";
import {entryOf} from "./prof-text.js";
import {createProf} from "./prof.js";

const $=id=>document.getElementById(id),STORE="harmonie-piano-live-v1";
const state={mode:"exercise",tonic:"C",keyMode:"major",grid:[]};
try{
 const saved=JSON.parse(localStorage.getItem(STORE)||"{}");
 if(["exercise","free"].includes(saved.mode))state.mode=saved.mode;
 if(["major","minor"].includes(saved.keyMode))state.keyMode=saved.keyMode;
 if(keys().includes(saved.tonic))state.tonic=saved.tonic;
 if(Array.isArray(saved.grid))state.grid=saved.grid.filter(m=>Array.isArray(m)&&m.every(Number.isInteger)).slice(-16);
}catch{}
function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch{}}
function keys(){return state.keyMode==="minor"?MINOR_KEYS:MAJOR_KEYS}

let step=0,done=[false,false,false],checked=null,praise="",recent=[];
let kept=null; // dernier accord validé, affiché jusqu'à la prochaine touche
const touched=new Set(); // touches de l'écran, pour essayer sans piano
const notes=()=>[...new Set([...midi.held,...touched])].sort((a,b)=>a-b);
const midi=midiSession();
midi.subscribe({
 onNotes(list,added){
  if(added){recent=notes();praise="";kept=null;if(checked&&!checked.ok)checked=null}
  // Accord validé juste puis toutes les touches relâchées : on enchaîne sans nouvel appui.
  if(!list.length&&checked?.ok){
   const message=step<2?(checked.target.symbol+" juste. "+checked.tip).trim():"Cadence terminée, on recommence.";
   next();praise=message;
  }
  render();
 },
 onPedal(){if(!prof.closed())act(notes())},
 onChange(){render()}
});
const keyboard=createKeyboard($("keyboard"),{captioned:true,onKey(note){
 if(touched.has(note))touched.delete(note);else{touched.add(note);kept=null;if(checked&&!checked.ok)checked=null}
 recent=notes();render();
}});

// Prof : le II–V–I vérifié, ou la grille notée en jeu libre.
const tonality=()=>state.tonic+(state.keyMode==="minor"?"m":"");
const prof=createProf({button:$("ask"),context(){
 const tonic=state.tonic,where="en "+tonic+(state.keyMode==="minor"?" mineur":" majeur");
 if(state.mode==="exercise")return {title:"II–V–I guidé, "+where+".",about:["Accords : "+cadence(tonic,state.keyMode).map(c=>c.symbol).join(" | ")+"."]};
 const entries=state.grid.flatMap(m=>{const c=nameChord(m,tonic)[0];return c?[entryOf({...c,roman:romanOf(c,tonic).text,key:tonality(),rootPc:pitchOf(c.root)},m)]:[]});
 return {title:"Jeu libre, "+where+". L’application nomme les accords d’après mes notes, sans rien corriger.",entries,span:16};
}});
const panel=createPedalPanel($("pedal"),midi,{showConnect:false,offlineHint:"Sans piano : touche les notes à l’écran, puis Valider.",
 onAction:()=>act(checked?[]:notes().length?notes():recent)});
function marksOf(list,tones){
 const names=new Map(tones.map(t=>[t.pc,t]));
 return new Map([...list].map(([n,status])=>{const t=names.get(n%12);return [n,{state:status,name:t?t.name:noteInKey(n,state.tonic),degree:t?t.degree:""}]}));
}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function restart(){praise="";kept=null;step=0;done=[false,false,false];checked=null;touched.clear();recent=[]}
function next(){
 const just={symbol:checked.target.symbol,marks:keep(marksOf(checked.marks,checked.tones))};
 checked=null;praise="";touched.clear();recent=[];
 if(step<2)step++;else restart();
 kept=just;
}
// Appui sur la pédale : avec des notes on valide, sans note on avance ou on réessaie.
function act(list){
 if(state.mode==="free"){
  if(list.length&&nameChord(list,state.tonic).length){state.grid=[...state.grid,list].slice(-16);kept={notes:list};touched.clear();recent=[];save()}
  return render();
 }
 if(!list.length){if(checked){if(checked.ok)next();else{checked=null;touched.clear();recent=[]}}return render()}
 if(checked?.ok){if(same(list,checked.notes))return;const onScreen=[...touched];next();onScreen.forEach(n=>touched.add(n))}
 kept=null;
 const target=cadence(state.tonic,state.keyMode)[step];
 const family=chordAt("four",state.tonic+(state.keyMode==="minor"?"m":""),step);
 checked={...gradeVoicing(family,list),notes:list,target,tones:family.tones};
 prof.add(entryOf(family,list,{ok:checked.ok,message:checked.message,where:"II–V–I guidé"}));
 if(checked.ok)done[step]=true;
 render();
}
const list=(host,items)=>host.replaceChildren(...items.map(([top,bottom,options={}])=>{
 const li=document.createElement("li"),b=document.createElement("b"),span=document.createElement("span");
 b.textContent=top;span.textContent=bottom;li.append(b,span);
 if(options.current)li.setAttribute("aria-current","step");if(options.done)li.className="done";
 return li;
}));

function render(){
 const free=state.mode==="free",played=free&&kept?kept.notes:notes(),tonic=state.tonic;
 $("modeFree").setAttribute("aria-pressed",free);$("modeExercise").setAttribute("aria-pressed",!free);
 $("gridTools").hidden=!free||!state.grid.length;
 const feedback=$("feedback");feedback.textContent="";delete feedback.dataset.ok;
 let info=[],now="";
 if(free){
  const found=nameChord(played,tonic),chord=found[0];
  if(chord){
   const roman=romanOf(chord,tonic),other=found.find(c=>c.root!==chord.root);
   $("symbol").textContent=chord.symbol;$("roman").textContent=[roman.text,roman.secondary,chord.omitted].filter(Boolean).join(" · ");
   if(other)feedback.textContent="Se lit aussi "+other.symbol+" ("+romanOf(other,tonic).text+")";
   info=chord.tones;
  }else{
   const names=[...new Set(played.map(n=>noteInKey(n,tonic)))];
   $("symbol").textContent=names.length?names.join(" "):"…";
   $("roman").textContent=names.length===2?INTERVALS[(played.at(-1)-played[0])%12]:names.length>2?"Pas d’accord reconnu":"";
  }
  $("lead").textContent=kept?"Tu as joué":played.length?"Tu joues":"Joue un accord";
  list($("steps"),state.grid.map(m=>{const c=nameChord(m,tonic)[0];return c?[c.symbol,romanOf(c,tonic).text]:["?",""]}));
  now=kept?"Accord noté. Joue le suivant.":played.length?"Appuie à gauche pour noter l’accord dans la grille.":"Plaque un accord et garde les touches enfoncées.";
 }else{
  const chords=cadence(tonic,state.keyMode),target=chords[step];
  $("lead").textContent="Joue";$("symbol").textContent=target.symbol;$("roman").textContent=romanOf(target,tonic).text;
  list($("steps"),chords.map((c,i)=>[c.symbol,romanOf(c,tonic).text,{current:i===step,done:done[i]}]));
  if(checked){
   info=target.tones;feedback.dataset.ok=checked.ok;
   feedback.textContent=checked.ok?("Juste. "+checked.tip).trim():[describePlayed([...checked.marks].filter(([,s])=>s!=="missing").map(([m])=>m),tonic,{root:pitchOf(target.root)})+". "+checked.message].join("");
   now=checked.ok?(step<2?"Relâche les touches : accord suivant.":"Cadence terminée. Relâche les touches pour recommencer."):"Corrige l’accord, puis appuie de nouveau.";
  }else if(praise){feedback.dataset.ok=true;feedback.textContent=praise}
  if(!checked)now=played.length?"Garde l’accord enfoncé et appuie à gauche pour valider.":"Plaque l’accord et garde les touches enfoncées.";
 }
 list($("tones"),info.map(t=>[t.name,t.degree]));
 if(checked)keyboard.show(marksOf(checked.marks,checked.tones));
 else if(kept&&!free)keyboard.show(kept.marks,kept.symbol+", que tu viens de jouer.");
 else keyboard.show(marksOf(played.map(n=>[n,"held"]),info));

 document.body.dataset.link=midi.link;$("connectText").textContent=linkText(midi);
 panel.show({
  now,action:free?"Noter l’accord":checked?(checked.ok?(step<2?"Accord suivant":"Recommencer"):"Réessayer"):"Valider",
  disabled:!checked&&!played.length&&!recent.length
 });
}

$("clearGrid").onclick=()=>{state.grid=[];save();render()};
for(const [id,mode] of [["modeFree","free"],["modeExercise","exercise"]])$(id).onclick=()=>{state.mode=mode;restart();save();render()};
function fillKeys(){$("tonic").replaceChildren(...keys().map(k=>new Option(k,k)));$("tonic").value=state.tonic}
$("tonic").onchange=e=>{state.tonic=e.target.value;restart();save();render()};
$("keyMode").value=state.keyMode;
$("keyMode").onchange=e=>{
 const pc=pitchOf(state.tonic);state.keyMode=e.target.value;
 state.tonic=keys().find(k=>pitchOf(k)===pc);fillKeys();restart();save();render();
};
$("connect").onclick=()=>midi.connect();
addEventListener("resize",render);
fillKeys();render();
try{localStorage.setItem("harmonie-last-v1",JSON.stringify({page:"piano",at:new Date().toISOString()}))}catch{} // « Continuer » sur l'accueil
