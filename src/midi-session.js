// Une seule connexion MIDI par page : pédale choisie, veille de l'écran, écrans abonnés.
import {createMidiInput,LEFT_PEDAL} from "./midi-input.js?v=2";
const STORE="harmonie-midi-v1";
function savedPedal(){
 try{
  const own=JSON.parse(localStorage.getItem(STORE)||"null")?.pedal;
  const old=JSON.parse(localStorage.getItem("harmonie-piano-live-v1")||"null")?.pedal; // première version de Piano en direct
  return Number.isInteger(own)?own:Number.isInteger(old)?old:LEFT_PEDAL;
 }catch{return LEFT_PEDAL}
}
function createSession(){
 const listeners=new Set();let lock=null;
 const tell=(name,...args)=>{for(const l of [...listeners])l[name]?.(...args)};
 const session={
  supported:!!globalThis.navigator?.requestMIDIAccess,
  link:"off",names:[],held:[],pedal:savedPedal(),pedalSeen:false,pedalDown:false,learning:false,
  get customPedal(){return session.pedal!==LEFT_PEDAL},
  subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener)},
  async connect(){const ok=await midi.connect();if(ok)stayAwake();return ok},
  output:()=>midi.output(),
  toggleLearn(){session.learning=!session.learning;midi.learn(session.learning);tell("onChange")}
 };
 const midi=createMidiInput({
  pedal:session.pedal,
  onNotes(list,time){const fresh=list.filter(n=>!session.held.includes(n));session.held=list;tell("onNotes",list,fresh.length>0,time,fresh)},
  onPedalState(down){session.pedalDown=down;tell("onChange")},
  onPedal(list){session.pedalSeen=true;tell("onPedal",list)},
  onLearn(control){
   session.learning=false;session.pedalSeen=true;session.pedal=control;
   try{localStorage.setItem(STORE,JSON.stringify({pedal:control}))}catch{}
   tell("onChange");
  },
  onStatus(link,names){session.link=link;session.names=names;tell("onChange")}
 });
 // On ne touche pas l'écran en jouant : empêcher la mise en veille.
 async function stayAwake(){try{if(document.visibilityState==="visible"&&(!lock||lock.released))lock=await navigator.wakeLock?.request("screen")}catch{}}
 document.addEventListener("visibilitychange",()=>{if(session.link!=="off")stayAwake()});
 navigator.permissions?.query({name:"midi"}).then(p=>{if(p.state==="granted")session.connect()}).catch(()=>{});
 return session;
}
let shared=null;
export const midiSession=()=>shared||(shared=createSession());
export function linkText(session){
 return {connected:session.names.join(", "),waiting:"Aucun piano détecté",denied:"Accès MIDI refusé",unsupported:"MIDI indisponible ici"}[session.link]||"Connecter le piano";
}
