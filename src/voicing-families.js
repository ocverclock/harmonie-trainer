// II–V–I majeur et mineur : ce qu'un accord doit contenir, peut contenir, et des exemples à mouvement court.
// Une tonalité mineure s'écrit avec un « m » : "C" majeur, "Cm" mineur.
import {buildTones,noteInKey,pitchOf,romanOf} from "./chord-name.js?v=2";
const mod=n=>((n%12)+12)%12;
export const isMinor=key=>key.endsWith("m");
export const LEVELS=[
 {id:"guide",bass:"toi",
  major:{label:"Tierce et septième",symbols:["m7","7","maj7"],need:["♭3 ♭7","3 ♭7","3 7"]},
  minor:{label:"Tierce et septième",symbols:["m7♭5","7","m6"],need:["♭3 ♭7","3 ♭7","♭3 6"]}},
 {id:"four",bass:"toi",
  major:{label:"Quatre sons",symbols:["m7","7","maj7"],need:["♭3 5 ♭7","3 5 ♭7","3 5 7"]},
  minor:{label:"Quatre sons",symbols:["m7♭5","7","m6"],need:["♭3 ♭5 ♭7","3 5 ♭7","♭3 5 6"]}},
 {id:"nine",bass:"toi",
  major:{label:"Avec la neuvième",symbols:["m9","9","maj9"],need:["♭3 ♭7 9","3 ♭7 9","3 7 9"],right:["♭3 5 ♭7 9","3 5 ♭7 9","3 5 7 9"]},
  minor:{label:"Avec ♭9 et 9",symbols:["m7♭5","7♭9","m6/9"],need:["♭3 ♭5 ♭7","3 ♭7 ♭9","♭3 6 9"],right:["♭3 ♭5 ♭7 1","3 5 ♭7 ♭9","♭3 5 6 9"]}},
 {id:"rootless",bass:"accompagnement",
  major:{label:"Sans fondamentale",symbols:["m9","13","maj9"],need:["♭3 ♭7 9","3 ♭7 9 13","3 7 9"],right:["♭3 5 ♭7 9","3 ♭7 9 13","3 5 7 9"]},
  minor:{label:"Sans fondamentale",symbols:["m7♭5","7♭9♭13","m6/9"],need:["♭3 ♭5 ♭7","3 ♭7 ♭9 ♭13","♭3 6 9"],right:["♭3 ♭5 ♭7 1","3 ♭7 ♭9 ♭13","♭3 5 6 9"]}}
];
export const levelOf=id=>LEVELS.find(l=>l.id===id)||LEVELS[0];
// Toutes les notes admises sur II, V et I.
const COLORS={major:["1 ♭3 5 ♭7 9 11","1 3 5 ♭7 9 13","1 3 5 7 9 13"],minor:["1 ♭3 ♭5 ♭7 9 11 ♭13","1 3 5 ♭7 ♭9 ♯9 ♯11 ♭13","1 ♭3 5 6 7 ♭7 9 11"]};

export function chordAt(levelId,key,index){
 const level=levelOf(levelId),mode=isMinor(key)?"minor":"major",data=level[mode];
 const root=noteInKey(pitchOf(key)+[2,7,0][index],key),suffix=data.symbols[index],rootless=level.bass!=="toi";
 const tones=buildTones(root,COLORS[mode][index]),pick=text=>text.split(" ").map(d=>tones.find(t=>t.degree===d));
 // Sur le Im, la sixte, la septième majeure et la septième mineure se valent.
 const need=pick(data.need[index]).map(t=>t.degree==="6"?{...t,or:pick("7 ♭7")}:t);
 return {key,index,root,rootPc:pitchOf(root),symbol:root+suffix,roman:romanOf({root,suffix},key).text,tones,need,rootless,
  rootFree:!rootless||mode==="minor"&&index===0, // m7♭5 : doubler la fondamentale est la disposition usuelle
  right:pick((data.right||data.need)[index])};
}
// Degré d'une note étrangère à l'accord, pour la comparer à celle attendue.
const FOREIGN=["1","♭9","9","♭3","3","11","♭5","5","♭13","13","♭7","7"];
// Une couleur juste mais plus riche que demandé n'est jamais comptée fausse.
export function gradeVoicing(chord,midis){
 const notes=[...new Set(midis)].sort((a,b)=>a-b),marks=new Map(),byPitch=new Map(chord.tones.map(t=>[t.pc,t]));
 const played=new Set(notes.map(mod)),messages=[];
 const extra=[];
 for(const m of notes){
  const good=byPitch.has(mod(m))&&(chord.rootFree||mod(m)!==chord.rootPc);
  marks.set(m,good?"correct":"extra");if(!good)extra.push(m);
 }
 const missing=chord.need.filter(t=>!played.has(t.pc)&&!t.or?.some(o=>played.has(o.pc)));
 const right=notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:60;
 for(const t of missing)marks.set(Math.round((right-t.pc)/12)*12+t.pc,"missing");
 let bassWrong=false;
 if(!chord.rootless){
  const root=chord.tones[0];
  if(!played.has(chord.rootPc)){missing.unshift(root);let m=36+chord.rootPc;while(notes.length&&m>notes[0]&&m-12>=21)m-=12;marks.set(m,"missing")}
  else if(notes.length&&mod(notes[0])!==chord.rootPc)bassWrong=true;
 }
 if(missing.length)messages.push("Il manque "+missing.map(t=>t.name+" ("+t.degree+")"+(t.or?t.or.map(o=>" ou "+o.name+" ("+o.degree+")").join(""):"")).join(", "));
 const rootExtra=!chord.rootFree&&extra.some(m=>mod(m)===chord.rootPc);
 const others=[...new Set(extra.filter(m=>!(rootExtra&&mod(m)===chord.rootPc)).map(m=>noteInKey(m,chord.key)+" ("+FOREIGN[mod(m-chord.rootPc)]+")"))];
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
  for(let start=0;start<pcs.length;start++)for(let base=before?48:50;base<=(before?70:66);base++){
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
const MINOR_NAME={"D♭":"C♯","G♭":"F♯","A♭":"G♯"};
export const toMinor=key=>isMinor(key)?key:(MINOR_NAME[key]||key)+"m";
export const toMajor=key=>isMinor(key)?FIFTHS.find(k=>pitchOf(k)===pitchOf(key)):key;
export const keysOf=minor=>minor?FIFTHS.map(toMinor):FIFTHS;
export function keySeries(order,count,start,{random=Math.random,weakness=()=>0}={}){
 if(isMinor(start))return keySeries(order,count,toMajor(start),{random,weakness:k=>weakness(toMinor(k))}).map(toMinor);
 if(order==="shuffle"){const a=[...FIFTHS];for(let i=11;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,count)}
 if(order==="weak")return FIFTHS.map((k,i)=>[k,weakness(k),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,count).map(x=>x[0]);
 const list=order==="fifths"?FIFTHS:CHAIN,at=Math.max(0,list.indexOf(start));
 return Array.from({length:count},(_,i)=>list[(at+i)%12]);
}
