// II–V–I majeur : ce qu'un accord doit contenir, peut contenir, et des exemples à mouvement court.
import {buildChord,noteInKey,pitchOf,romanOf} from "./chord-name.js";
const mod=n=>((n%12)+12)%12;
export const LEVELS=[
 {id:"guide",label:"Tierce et septième",short:"3 · 7",bass:"toi",symbols:["m7","7","maj7"],need:["3","7"],right:["3","7"]},
 {id:"four",label:"Accord de quatre sons",short:"3 · 5 · 7",bass:"toi",symbols:["m7","7","maj7"],need:["3","5","7"],right:["3","5","7"]},
 {id:"nine",label:"Avec la neuvième",short:"3 · 7 · 9",bass:"toi",symbols:["m9","9","maj9"],need:["3","7","9"],right:["3","5","7","9"]},
 {id:"rootless",label:"Sans fondamentale",short:"3 · 7 · 9 · 13",bass:"accompagnement",symbols:["m9","13","maj9"],need:["3","7","9"],right:["3","5","7","9"],dominant:["3","13","7","9"]}
];
export const levelOf=id=>LEVELS.find(l=>l.id===id)||LEVELS[0];
const COLORS=["m11","13","maj13"]; // toutes les notes admises sur II, V et I
const plain=label=>label.replace(/[♭♯]/g,"");

export function chordAt(levelId,key,index){
 const level=levelOf(levelId),root=noteInKey(pitchOf(key)+[2,7,0][index],key),suffix=level.symbols[index];
 const base=buildChord(root,suffix),tones=buildChord(root,COLORS[index]).tones;
 const need=index===1&&level.dominant?level.dominant.filter(d=>d!=="5"):level.need;
 return {key,index,root,rootPc:pitchOf(root),symbol:root+suffix,roman:romanOf(base,key).text,tones,
  need:tones.filter(t=>need.includes(plain(t.degree))),rootless:level.bass!=="toi",
  right:tones.filter(t=>(index===1&&level.dominant||level.right).includes(plain(t.degree)))};
}
// Une couleur juste mais plus riche que demandé n'est jamais comptée fausse.
export function gradeVoicing(chord,midis){
 const notes=[...new Set(midis)].sort((a,b)=>a-b),marks=new Map(),byPitch=new Map(chord.tones.map(t=>[t.pc,t]));
 const played=new Set(notes.map(mod)),messages=[];
 const extra=[];
 for(const m of notes){
  const good=byPitch.has(mod(m))&&!(chord.rootless&&mod(m)===chord.rootPc);
  marks.set(m,good?"correct":"extra");if(!good)extra.push(m);
 }
 const missing=chord.need.filter(t=>!played.has(t.pc));
 const right=notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:60;
 for(const t of missing)marks.set(Math.round((right-t.pc)/12)*12+t.pc,"missing");
 let bassWrong=false;
 if(!chord.rootless){
  const root=chord.tones[0];
  if(!played.has(chord.rootPc)){missing.unshift(root);let m=36+chord.rootPc;while(notes.length&&m>notes[0]&&m-12>=21)m-=12;marks.set(m,"missing")}
  else if(notes.length&&mod(notes[0])!==chord.rootPc)bassWrong=true;
 }
 if(missing.length)messages.push("Il manque "+missing.map(t=>t.name+" ("+t.degree+")").join(", "));
 const rootExtra=chord.rootless&&extra.some(m=>mod(m)===chord.rootPc);
 const others=[...new Set(extra.filter(m=>!(rootExtra&&mod(m)===chord.rootPc)).map(m=>noteInKey(m,chord.key)))];
 if(others.length)messages.push("En trop : "+others.join(", "));
 if(rootExtra)messages.push("La basse joue déjà "+chord.root+", laisse-la-lui");
 if(bassWrong)messages.push(chord.root+" doit être la note la plus grave");
 return {ok:!missing.length&&!extra.length&&!bassWrong,marks,missing,extra,bassWrong,message:messages.join(". ")+(messages.length?".":"")};
}
// Exemple jouable : fondamentale à gauche, main droite au plus près de l'accord précédent.
export function exampleCadence(levelId,key){
 let before=null;
 return [0,1,2].map(index=>{
  const chord=chordAt(levelId,key,index),pcs=chord.right.map(t=>t.pc),options=[];
  for(let start=0;start<pcs.length;start++)for(let base=before?48:52;base<=(before?70:66);base++){
   if(mod(base)!==pcs[start])continue;
   const ordered=[...pcs].sort((a,b)=>mod(a-pcs[start])-mod(b-pcs[start]));
   options.push(ordered.map(pc=>base+mod(pc-pcs[start])));
  }
  const cost=v=>before?v.reduce((s,m,i)=>s+Math.abs(m-before[i]),0):Math.abs(v[0]-56)+(mod(v[0])===pcs[0]?0:20);
  before=options.sort((a,b)=>cost(a)-cost(b))[0];
  let bass=36+chord.rootPc;if(bass>=before[0])bass-=12;
  return {chord,midis:chord.rootless?before:[bass,...before]};
 });
}
export const CHAIN=["C","B♭","A♭","G♭","E","D","D♭","B","A","G","F","E♭"]; // le I devient le II suivant
export const FIFTHS=["C","F","B♭","E♭","A♭","D♭","G♭","B","E","A","D","G"];
export function keySeries(order,count,start,{random=Math.random,weakness=()=>0}={}){
 if(order==="shuffle"){const a=[...FIFTHS];for(let i=11;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,count)}
 if(order==="weak")return FIFTHS.map((k,i)=>[k,weakness(k),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,count).map(x=>x[0]);
 const list=order==="fifths"?FIFTHS:CHAIN,at=Math.max(0,list.indexOf(start));
 return Array.from({length:count},(_,i)=>list[(at+i)%12]);
}
