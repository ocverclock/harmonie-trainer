// II–V–I majeur et mineur : ce qu'un accord doit contenir, peut contenir, et des exemples à mouvement court.
// Une tonalité mineure s'écrit avec un « m » : "C" majeur, "Cm" mineur.
import {buildChord,buildTones,noteInKey,pitchOf,romanOf} from "./chord-name.js?v=3";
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
const COLORS={major:["1 ♭3 5 ♭7 9 11 13","1 3 5 ♭7 9 13 ♭9 ♯9 ♯11 ♭13","1 3 5 7 9 6 ♯11"],minor:["1 ♭3 ♭5 ♭7 9 11 ♭13","1 3 5 ♭7 ♭9 9 ♯9 ♯11 ♭13","1 ♭3 5 6 7 ♭7 9 11"]};

export function chordAt(levelId,key,index){
 const level=levelOf(levelId),mode=isMinor(key)?"minor":"major",data=level[mode];
 const root=noteInKey(pitchOf(key)+[2,7,0][index],key),suffix=data.symbols[index],rootless=level.bass!=="toi";
 const tones=buildTones(root,COLORS[mode][index]),pick=text=>text.split(" ").map(d=>tones.find(t=>t.degree===d));
 // Sur le I, sixte et septième se valent (en mineur, septième majeure ou mineure).
 const swap=t=>index<2?t:t.degree==="6"?{...t,or:pick("7 ♭7")}:t.degree==="7"?{...t,or:pick("6")}:t;
 const need=pick(data.need[index]).map(swap),core=pick(LEVELS[0][mode].need[index]).map(swap);
 return {key,index,root,rootPc:pitchOf(root),symbol:root+suffix,roman:romanOf({root,suffix},key).text,tones,core,need,rootless,
  rootFree:!rootless||mode==="minor"&&index===0, // m7♭5 : doubler la fondamentale est la disposition usuelle
  right:pick((data.right||data.need)[index])};
}
// N'importe quel accord d'une grille : notes admises et notes exigées selon sa famille.
// Un diminué qui monte s'écrit avec un dièse (C♯°7 vers Dm7) : c'est l'accord d'avant, haussé.
function raisedRoot(pc,key){const low=noteInKey(mod(pc-1),key);return low.endsWith("♭")?low.slice(0,-1):low.endsWith("♯")?null:low+"♯"}
export function familyChord(pc,suffix,key,{rootless=false,rising=false}={}){
 const degree=mod(pc-pitchOf(key)),sharp=suffix==="°7"&&(rising&&degree===3||[1,8].includes(degree))?raisedRoot(pc,key):null;
 const root=sharp||noteInKey(mod(pc),key),own=buildChord(root,suffix).tones,has=d=>own.some(t=>t.degree===d);
 let colors,core,free=false;
 if(has("♭♭7"))[colors,core,free]=["1 ♭3 ♭5 ♭♭7 7 9 11 ♭13","♭3 ♭5 ♭♭7",true];
 else if(has("♭5"))[colors,core,free]=["1 ♭3 ♭5 ♭7 9 11 ♭13",has("♭7")?"♭3 ♭7":"♭3 ♭5",true];
 else if(has("♯5"))[colors,core,free]=["1 3 ♯5 ♭7 9 ♯11","3 ♯5",true];
 else if(has("4"))[colors,core,free]=["1 4 5 ♭7 9 ♭9 13 3",has("♭7")?"4 ♭7":"4",!has("♭7")];
 else if(has("2"))[colors,core,free]=["1 2 5 6 ♭7 7","2",true];
 else if(has("3")&&has("♭7"))[colors,core]=["1 3 5 ♭7 9 ♭9 ♯9 ♯11 13 ♭13","3 ♭7"];
 else if(has("♭7"))[colors,core]=["1 ♭3 5 ♭7 9 11 13","♭3 ♭7"];
 else{
  const third=has("♭3")?"♭3":"3",top=has("7")?"7":has("6")?"6":"";free=!top;
  colors=third==="3"?"1 3 5 7 6 9 ♯11":"1 ♭3 5 6 7 ♭7 9 11";core=(third+" "+top).trim();
 }
 const tones=buildTones(root,colors),pick=d=>tones.find(t=>t.degree===d),tonic=!has("♭7")&&!has("♭♭7");
 const swap=t=>tonic&&["6","7"].includes(t.degree)?{...t,or:["6","7",...(pick("♭3")?["♭7"]:[])].filter(d=>d!==t.degree).map(pick)}:t;
 core=core.split(" ").map(pick).map(swap);
 const rest=own.map(o=>tones.find(t=>t.pc===o.pc)).filter(t=>!["1","5"].includes(t.degree)&&!core.some(c=>c.pc===t.pc||c.or?.some(o=>o.pc===t.pc)));
 const middle=rest.at(-1)||tones.find(t=>/^[♭♯]?5$/.test(t.degree));
 const right=[...new Map([core[0],middle,core.at(-1),tones[0]].map(t=>[t.pc,t])).values()].slice(0,3);
 const roman=romanOf({root,suffix},key);if(sharp)roman.text="♯"+romanOf({root:noteInKey(mod(pc-1),key),suffix},key).text;
 return {key,root,rootPc:mod(pc),suffix,symbol:root+suffix,roman:roman.text,secondary:roman.secondary,tones,core,need:[...core,...rest],rootless,rootFree:!rootless||free,right};
}
// Degré d'une note étrangère à l'accord, pour la comparer à celle attendue.
const FOREIGN=["1","♭9","9","♭3","3","11","♭5","5","♭13","13","♭7","7"];
// Orthographe vue depuis l'accord : C♯ sur un la, pas D♭.
export function nameOn(chord,midi){
 const name=buildTones(chord.root,FOREIGN[mod(midi-chord.rootPc)])[0].name;
 return name.length>2?noteInKey(midi,chord.key):name;
}
// Tierce et septième font l'accord : elles seules sont exigées. Une couleur absente ou ajoutée n'est jamais une faute,
// seulement un conseil. relaxed (jeu en rythme) : la fondamentale peut aussi manquer.
const has=(played,t)=>played.has(t.pc)||t.or?.some(o=>played.has(o.pc));
const tell=t=>t.name+" ("+t.degree+")"+(t.or||[]).map(o=>" ou "+o.name+" ("+o.degree+")").join("");
export function gradeVoicing(chord,midis,{relaxed=false}={}){
 const notes=[...new Set(midis)].sort((a,b)=>a-b),marks=new Map(),byPitch=new Map(chord.tones.map(t=>[t.pc,t]));
 const played=new Set(notes.map(mod)),messages=[],tips=[],extra=notes.filter(m=>!byPitch.has(mod(m)));
 for(const m of notes)marks.set(m,byPitch.has(mod(m))?"correct":"extra");
 const missing=chord.core.filter(t=>!has(played,t)),aim=chord.need.filter(t=>!has(played,t)&&!missing.some(m=>m.pc===t.pc));
 const center=notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:60;
 for(const t of missing)marks.set(Math.round((center-t.pc)/12)*12+t.pc,"missing");
 const rootPlayed=played.has(chord.rootPc);let bassWrong=false;
 if(!chord.rootless){
  const low=notes.length?byPitch.get(mod(notes[0]))?.degree.replace(/[♭♯]/g,""):"",chordTone=["1","3","5","7"].includes(low);
  if(!rootPlayed&&!relaxed){missing.unshift(chord.tones[0]);let m=36+chord.rootPc;while(notes.length&&m>notes[0]&&m-12>=21)m-=12;marks.set(m,"missing")}
  else if(notes.length&&!chordTone&&(rootPlayed||notes[0]<48))bassWrong=true; // une autre basse change l'accord
  else if(rootPlayed&&low!=="1")tips.push("Renversement accepté, "+chord.root+" à la basse pose mieux l’accord");
 }
 const doubled=!chord.rootFree&&rootPlayed;
 if(doubled)tips.push("La basse joue déjà "+chord.root+", tu peux l’enlever");
 if(aim.length)tips.push("Pour l’enrichir : "+aim.map(tell).join(", "));
 if(missing.length)messages.push("Il manque "+missing.map(tell).join(", "));
 if(extra.length)messages.push("En trop : "+[...new Set(extra.map(m=>nameOn(chord,m)+" ("+FOREIGN[mod(m-chord.rootPc)]+")"))].join(", "));
 if(bassWrong)messages.push(chord.root+" doit être la note la plus grave");
 const end=list=>list.join(". ")+(list.length?".":""),ok=!missing.length&&!extra.length&&!bassWrong;
 return {ok,complete:ok&&!aim.length&&!doubled,marks,missing,extra,aim,bassWrong,message:end(messages),tip:ok?end(tips):""};
}
// Une cadence juste mais plus simple que l'étape compte pour l'étape réellement jouée.
export function creditedLevel(levelId,key,three){
 const tries=levelOf(levelId).bass==="toi"?[...new Set([levelId,"four","guide"])].filter(id=>LEVELS.findIndex(l=>l.id===id)<=LEVELS.findIndex(l=>l.id===levelId)):[levelId];
 return tries.find(id=>three.every((notes,i)=>gradeVoicing(chordAt(id,key,i),notes,{relaxed:true}).complete))||null;
}
// Exemple jouable : fondamentale à gauche, main droite au plus près de l'accord précédent.
export const exampleCadence=(levelId,key)=>leadVoices([0,1,2].map(index=>chordAt(levelId,key,index)));
export function leadVoices(chords){
 let before=null;
 return chords.map(chord=>{
  const pcs=chord.right.map(t=>t.pc),options=[];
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
