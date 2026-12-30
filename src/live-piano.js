import {createMidiInput,LEFT_PEDAL} from "./midi-input.js";
import {nameChord,romanOf,cadence,correct,noteInKey,pitchOf,INTERVALS,MAJOR_KEYS,MINOR_KEYS} from "./chord-name.js";
import {createKeyboard} from "./live-keyboard.js";

const $=id=>document.getElementById(id),STORE="harmonie-piano-live-v1";
const state={mode:"exercise",tonic:"C",keyMode:"major",pedal:LEFT_PEDAL,grid:[]};
try{
 const saved=JSON.parse(localStorage.getItem(STORE)||"{}");
 if(["exercise","free"].includes(saved.mode))state.mode=saved.mode;
 if(["major","minor"].includes(saved.keyMode))state.keyMode=saved.keyMode;
 if(keys().includes(saved.tonic))state.tonic=saved.tonic;
 if(Number.isInteger(saved.pedal))state.pedal=saved.pedal;
 if(Array.isArray(saved.grid))state.grid=saved.grid.filter(m=>Array.isArray(m)&&m.every(Number.isInteger)).slice(-16);
}catch{}
function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch{}}
function keys(){return state.keyMode==="minor"?MINOR_KEYS:MAJOR_KEYS}

let step=0,done=[false,false,false],checked=null,link="off",learning=false,praise="",pedalSeen=false,held=[],recent=[],lock=null;
const touched=new Set(); // touches de l'écran, pour essayer sans piano
const notes=()=>[...new Set([...held,...touched])].sort((a,b)=>a-b);
const midi=createMidiInput({
 pedal:state.pedal,
 onNotes(list){
  const added=list.some(n=>!held.includes(n));held=list;
  if(added){recent=notes();praise="";if(checked&&!checked.ok)checked=null}
  // Accord validé juste puis toutes les touches relâchées : on enchaîne sans nouvel appui.
  if(!list.length&&checked?.ok){
   const message=step<2?checked.target.symbol+" juste.":"Cadence terminée, on recommence.";
   next();praise=message;
  }
  render();
 },
 onPedal(){pedalSeen=true;act(notes())},
 onPedalState(down){document.body.dataset.pedal=down?"down":"up"},
 onLearn(control){learning=false;pedalSeen=true;state.pedal=control;save();render()},
 onStatus(status,names){link=status;document.body.dataset.link=status;$("connectText").textContent=status==="connected"?names.join(", "):status==="waiting"?"Aucun piano détecté":status==="denied"?"Accès MIDI refusé":"MIDI indisponible ici";render()}
});
const keyboard=createKeyboard($("keyboard"),{onKey(note){
 if(touched.has(note))touched.delete(note);else{touched.add(note);if(checked&&!checked.ok)checked=null}
 recent=notes();render();
}});

const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
function restart(){praise="";step=0;done=[false,false,false];checked=null;touched.clear();recent=[]}
function next(){
 checked=null;praise="";touched.clear();recent=[];
 if(step<2)step++;else restart();
}
// Appui sur la pédale : avec des notes on valide, sans note on avance ou on réessaie.
function act(list){
 if(state.mode==="free"){
  if(list.length&&nameChord(list,state.tonic).length){state.grid=[...state.grid,list].slice(-16);touched.clear();recent=[];save()}
  return render();
 }
 if(!list.length){if(checked){if(checked.ok)next();else{checked=null;touched.clear();recent=[]}}return render()}
 if(checked?.ok){if(same(list,checked.notes))return;const kept=[...touched];next();kept.forEach(n=>touched.add(n))}
 const target=cadence(state.tonic,state.keyMode)[step];
 checked={...correct(target,list),notes:list,target};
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
 const played=notes(),free=state.mode==="free",tonic=state.tonic,marks=new Map();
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
  $("lead").textContent=played.length?"Tu joues":"Joue un accord";
  list($("steps"),state.grid.map(m=>{const c=nameChord(m,tonic)[0];return c?[c.symbol,romanOf(c,tonic).text]:["?",""]}));
  now=played.length?"Appuie à gauche pour noter l’accord dans la grille.":"Plaque un accord et garde les touches enfoncées.";
 }else{
  const chords=cadence(tonic,state.keyMode),target=chords[step];
  $("lead").textContent="Joue";$("symbol").textContent=target.symbol;$("roman").textContent=romanOf(target,tonic).text;
  list($("steps"),chords.map((c,i)=>[c.symbol,romanOf(c,tonic).text,{current:i===step,done:done[i]}]));
  if(checked){
   info=target.tones;feedback.dataset.ok=checked.ok;
   const missing=checked.missing.map(t=>t.name+" ("+t.degree+")"),extra=checked.extra.map(n=>noteInKey(n,tonic));
   feedback.textContent=checked.ok?"Juste. Renversement et octaves libres.":[missing.length?"Il manque "+missing.join(", "):"",extra.length?"En trop : "+[...new Set(extra)].join(", "):""].filter(Boolean).join(". ")+".";
   now=checked.ok?(step<2?"Relâche les touches : accord suivant.":"Cadence terminée. Relâche les touches pour recommencer."):"Corrige l’accord, puis appuie de nouveau.";
  }else if(praise){feedback.dataset.ok=true;feedback.textContent=praise}
  if(!checked)now=played.length?"Garde l’accord enfoncé et appuie à gauche pour valider.":"Plaque l’accord et garde les touches enfoncées.";
 }
 list($("tones"),info.map(t=>[t.name,t.degree]));
 const byPitch=new Map(info.map(t=>[t.pc,t]));
 const label=(n,mark)=>{const t=byPitch.get(n%12);marks.set(n,{state:mark,name:t?t.name:noteInKey(n,tonic),degree:t?t.degree:""})};
 if(checked)for(const [n,mark] of checked.marks)label(n,mark);else played.forEach(n=>label(n,"held"));
 keyboard.show(marks);

 $("now").textContent=learning?"Appuie sur la pédale à utiliser…":now;
 $("learn").textContent=learning?"Annuler":"Utiliser une autre pédale";
 $("learn").hidden=link!=="connected";
 $("pedalState").textContent=link!=="connected"?"Sans piano : touche les notes à l’écran, puis Valider.":pedalSeen?"Pédale reçue"+(state.pedal===LEFT_PEDAL?".":" (réglage personnel)."):"Pédale pas encore reçue : appuie une fois pour tester.";
 const button=$("validate");
 button.textContent=free?"Noter l’accord":checked?(checked.ok?(step<2?"Accord suivant":"Recommencer"):"Réessayer"):"Valider";
 button.disabled=!checked&&!played.length&&!recent.length;
}

$("validate").onclick=()=>act(checked?[]:notes().length?notes():recent);
$("learn").onclick=()=>{learning=!learning;midi.learn(learning);render()};
$("clearGrid").onclick=()=>{state.grid=[];save();render()};
for(const [id,mode] of [["modeFree","free"],["modeExercise","exercise"]])$(id).onclick=()=>{state.mode=mode;restart();save();render()};
function fillKeys(){$("tonic").replaceChildren(...keys().map(k=>new Option(k,k)));$("tonic").value=state.tonic}
$("tonic").onchange=e=>{state.tonic=e.target.value;restart();save();render()};
$("keyMode").value=state.keyMode;
$("keyMode").onchange=e=>{
 const pc=pitchOf(state.tonic);state.keyMode=e.target.value;
 state.tonic=keys().find(k=>pitchOf(k)===pc);fillKeys();restart();save();render();
};
// La tablette ne reçoit aucun toucher pendant qu'on joue : empêcher la mise en veille.
async function stayAwake(){try{if(document.visibilityState==="visible"&&(!lock||lock.released))lock=await navigator.wakeLock?.request("screen")}catch{}}
async function connect(){if(await midi.connect())stayAwake()}
$("connect").onclick=connect;
document.addEventListener("visibilitychange",()=>{if(link!=="off")stayAwake()});
addEventListener("resize",render);
fillKeys();render();
navigator.permissions?.query({name:"midi"}).then(p=>{if(p.state==="granted")connect()}).catch(()=>{});
