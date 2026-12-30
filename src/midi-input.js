// Entrée MIDI : touches physiquement enfoncées et pédale de validation. Aucune interface ici.
export const LEFT_PEDAL=67;
const LEARNABLE=new Set([1,4,11,64,65,66,67,68,69]);
const PRESS=64,RELEASE=40; // deux seuils : une pédale progressive ne valide qu'une fois

const clock=()=>globalThis.performance?.now()??Date.now();
export function createMidiInput({onNotes=()=>{},onPedal=()=>{},onPedalState=()=>{},onLearn=()=>{},onStatus=()=>{},pedal=LEFT_PEDAL}={}){
 const down=new Map(); // "port:canal:note" -> note
 let access=null,control=pedal,pressed=false,learning=false;
 let when=0; // instant du message, pour jouer en rythme
 const held=()=>[...new Set(down.values())].sort((a,b)=>a-b);
 function clear(prefix){
  let changed=false;
  for(const key of [...down.keys()])if(key.startsWith(prefix)){down.delete(key);changed=true}
  if(changed)onNotes(held(),clock());
 }
 function setPressed(value){if(value===pressed)return;pressed=value;onPedalState(value);if(value)onPedal(held())}
 function message(data,port="0",time){
  const now=clock();when=Number.isFinite(time)&&Math.abs(time-now)<2000?time:now;
  const [status,a,b=0]=data;
  if(status===undefined||status>=0xf0)return; // horloge, active sensing, sysex
  const type=status&0xf0,prefix=port+":"+(status&15)+":";
  if(type===0x90&&b>0){down.set(prefix+a,a);onNotes(held(),when)}
  else if(type===0x80||type===0x90){if(down.delete(prefix+a))onNotes(held(),when)}
  else if(type===0xb0){
   if(a===120||a===123)return clear(prefix);
   if(learning){
    if(!LEARNABLE.has(a)||b<PRESS)return;
    learning=false;control=a;pressed=true;onLearn(a);onPedalState(true);return; // cet appui ne valide rien
   }
   if(a!==control)return;
   if(b>=PRESS)setPressed(true);else if(b<RELEASE)setPressed(false);
  }
 }
 function refresh(){
  const names=[];
  for(const input of access.inputs.values()){
   if(input.state==="disconnected"){clear(input.id+":");continue}
   input.onmidimessage=event=>message(event.data,input.id,event.timeStamp);
   names.push(input.name||"Appareil MIDI");
  }
  if(!names.length){if(down.size){down.clear();onNotes([])}setPressed(false)}
  onStatus(names.length?"connected":"waiting",names);
 }
 async function connect(request){
  const ask=request||(globalThis.navigator?.requestMIDIAccess?()=>navigator.requestMIDIAccess():null);
  if(!ask){onStatus("unsupported",[]);return false}
  try{
   access=await ask();
   access.onstatechange=event=>{if(event?.port?.state==="disconnected")clear(event.port.id+":");refresh()};
   refresh();return true;
  }catch(error){onStatus("denied",[]);return false}
 }
 return {output:()=>access?[...access.outputs?.values()||[]].find(o=>o.state!=="disconnected")||null:null,connect,message,held,learn(on=true){learning=on},get control(){return control},set control(v){control=v;pressed=false}};
}
