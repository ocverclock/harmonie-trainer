// Accompagnement swing minimal : décompte, batterie, basse. Deux sorties : son de la tablette ou sons du piano en MIDI.
import {pitchOf} from "./chord-name.js?v=3";
import {chordAt} from "./voicing-families.js?v=3";
const BARS=[1,1,2];
export function buildTimeline({keys,level,tempo,bass}){
 return swingTimeline(keys.flatMap(key=>[0,1,2].map(index=>({chord:chordAt(level,key,index),beats:BARS[index]*4}))),{tempo,bass});
}
// list : [{chord, beats}], précédée de quatre temps de décompte.
export function swingTimeline(list,{tempo,bass}){
 const beat=60000/tempo,events=[],chords=[];
 for(let i=0;i<4;i++)events.push({t:i*beat,kind:"click",accent:i===0});
 let at=4;
 list.forEach((item,n)=>{
  const {chord,beats}=item,next=list[n+1]?.chord;
  chords.push({...item,t:at*beat,end:(at+beats)*beat});
  for(let b=0;b<beats;b++){
   const t=(at+b)*beat,strong=(at+b)%2===1;
   events.push({t,kind:"ride",accent:strong});
   if(strong){events.push({t,kind:"hat"});events.push({t:t+beat*2/3,kind:"ride"})}
   if((at+b)%4===0)events.push({t,kind:"kick"});
   if(bass)events.push({t,kind:"bass",note:bassNote(chord,b,beats,next),length:beat*.92});
  }
  at+=beats;
 });
 return {beat,events:events.sort((a,b)=>a.t-b.t),chords,length:at*beat};
}
function bassNote(chord,b,beats,next){
 const root=28+((chord.rootPc-4+12)%12),tone=d=>root+(((chord.tones.find(t=>t.degree.replace(/[♭♯]/g,"")===d)||chord.tones[1]).pc-chord.rootPc+12)%12);
 if(b===beats-1&&next){const target=28+((next.rootPc-4+12)%12);return target+1<=40&&root>=target?target+1:target-1<28?target+1:target-1} // approche chromatique
 return (b%8<4?[root,tone("3"),tone("5"),tone("3")]:[root,tone("5"),tone("3"),tone("5")])[b%4];
}
export function countInTimeline(tempo,played=8){
 const beat=60000/tempo;
 return {beat,events:Array.from({length:4+played},(_,i)=>({t:i*beat,kind:"click",accent:i%4===0})),clicks:Array.from({length:played},(_,i)=>(4+i)*beat),length:(4+played)*beat};
}
export function createAudioSink(){
 let ctx=null,out=null,noise=null,shift=0,volume=.8;
 function tone(type,from,to,at,length,level,filter){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(from,at);
  if(to!==from)o.frequency.exponentialRampToValueAtTime(to,at+length*.6);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+length);
  let last=o;if(filter){const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=filter;o.connect(f);last=f}
  last.connect(g).connect(out);o.start(at);o.stop(at+length+.02);
 }
 function hiss(at,length,level,freq){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.type="highpass";f.frequency.value=freq;
  g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0001,at+length);s.connect(f).connect(g).connect(out);s.start(at,Math.random()*.4,length+.02);
 }
 return {
  id:"audio",
  async prepare(){
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:"interactive"});
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   }
   if(ctx.state!=="running")await ctx.resume();
   this.stop();out=ctx.createGain();out.gain.value=volume;out.connect(ctx.destination);
   // L'horloge audio avance par paliers : garder l'écart le plus petit sur quelques lectures.
   shift=Infinity;for(let i=0;i<12;i++){shift=Math.min(shift,performance.now()-ctx.currentTime*1000);await new Promise(r=>setTimeout(r,4))}
  },
  volume(v){volume=v;if(out)out.gain.value=v},
  at(e,time){
   const at=Math.max(ctx.currentTime,(time-shift)/1000);
   if(e.kind==="click")tone("square",e.accent?1500:1000,e.accent?1500:1000,at,.05,.25);
   else if(e.kind==="ride"){hiss(at,e.accent?.32:.2,e.accent?.13:.08,7000);tone("square",5200,5200,at,.09,.012)}
   else if(e.kind==="hat")hiss(at,.05,.16,9000);
   else if(e.kind==="kick")tone("sine",110,48,at,.16,.32);
   else{const f=440*2**((e.note-69)/12);tone("triangle",f,f,at,e.length/1000,.5,900);tone("sine",f,f,at,e.length/1000,.3)}
  },
  chord(midis,time,length=1100){for(const m of midis){const f=440*2**((m-69)/12);tone("triangle",f,f,Math.max(ctx.currentTime,(time-shift)/1000),length/1000,.5/midis.length,2600)}},
  stop(){if(out){out.disconnect();out=null}}
 };
}
export function createMidiSink(getOutput){
 let out=null,volume=.8;const vel=v=>Math.max(1,Math.min(127,Math.round(v*volume/.8)));
 const NOTE={ride:51,hat:44,kick:36,click:37};
 return {
  id:"midi",
  async prepare(){
   out=getOutput();if(!out)throw new Error("Aucune sortie MIDI");
   this.stop();out.send([0xc1,32]); // canal 2 : contrebasse (numérotation General MIDI)
  },
  volume(v){volume=v},
  at(e,time){
   if(e.kind==="bass"){out.send([0x91,e.note,vel(92)],time);out.send([0x81,e.note,0],time+e.length)}
   else{const n=NOTE[e.kind];out.send([0x99,n,vel(e.kind==="click"?(e.accent?115:90):e.kind==="ride"?(e.accent?78:58):e.kind==="hat"?64:60)],time);out.send([0x89,n,0],time+80)}
  },
  stop(){if(!out)return;try{out.clear?.()}catch{}for(const c of [1,9])out.send([0xb0|c,123,0]);}
 };
}
export function createPlayer(){
 let timer=0,sink=null;
 const stop=()=>{clearInterval(timer);timer=0;sink?.stop();sink=null};
 return {
  get playing(){return !!timer},stop,
  // Programme les sons à l'avance : un écran occupé ne fait pas bouger le tempo.
  async play(target,timeline,{onTick=()=>{},onEnd=()=>{},tail=0}={}){
   stop();await target.prepare();sink=target;
   const start=performance.now()+180;let next=0;
   const tick=()=>{
    const now=performance.now()-start;
    while(next<timeline.events.length&&timeline.events[next].t<now+220){const e=timeline.events[next++];sink.at(e,start+e.t)}
    onTick(now);
    if(timer&&now>timeline.length+tail){stop();onEnd()}
   };
   timer=setInterval(tick,25);tick();return start;
  }
 };
}
