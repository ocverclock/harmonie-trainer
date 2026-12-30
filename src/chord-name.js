// Nom d'accord, degrés et orthographe des notes selon la tonalité choisie.
const LETTERS="CDEFGAB",NATURAL=[0,2,4,5,7,9,11],MAJOR=[0,2,4,5,7,9,11,12,14,16,17,19,21];
const mod=n=>((n%12)+12)%12;
const SIMPLE=["C","D♭","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];
const ROMAN=["I","♭II","II","♭III","III","IV","♯IV","V","♭VI","VI","♭VII","VII"];
const STEP=[0,1,1,2,2,3,3,4,5,5,6,6];
export const MAJOR_KEYS=["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"];
export const MINOR_KEYS=["C","C♯","D","E♭","E","F","F♯","G","G♯","A","B♭","B"];

export function pitchOf(name){
 let pc=NATURAL[LETTERS.indexOf(name[0])];
 for(const c of name.slice(1))pc+=c==="♯"?1:c==="♭"?-1:0;
 return mod(pc);
}
function spell(root,step,semitones){
 const index=(LETTERS.indexOf(root[0])+step)%7;
 let gap=mod(pitchOf(root)+semitones-NATURAL[index]);if(gap>6)gap-=12;
 return LETTERS[index]+(gap>0?"♯".repeat(gap):"♭".repeat(-gap));
}
export function noteInKey(pc,tonic){
 const semitones=mod(pc-pitchOf(tonic)),name=spell(tonic,STEP[semitones],semitones);
 return name.length>2?SIMPLE[mod(pc)]:name;
}
function parse(label){
 const number=Number(label.replace(/[♭♯]/g,""));
 const alter=[...label].reduce((sum,c)=>sum+(c==="♯"?1:c==="♭"?-1:0),0);
 return {label,step:(number-1)%7,semitones:mod(MAJOR[number-1]+alter)};
}
// Du plus courant au plus rare : l'ordre départage deux lectures équivalentes.
const TYPES=[
 ["","1 3 5"],["m","1 ♭3 5"],["maj7","1 3 5 7"],["m7","1 ♭3 5 ♭7"],["7","1 3 5 ♭7"],["m7♭5","1 ♭3 ♭5 ♭7"],
 ["°7","1 ♭3 ♭5 ♭♭7"],["6","1 3 5 6"],["m6","1 ♭3 5 6"],["m(maj7)","1 ♭3 5 7"],["°","1 ♭3 ♭5"],["+","1 3 ♯5"],
 ["sus4","1 4 5"],["7sus4","1 4 5 ♭7"],["maj9","1 3 5 7 9"],["m9","1 ♭3 5 ♭7 9"],["9","1 3 5 ♭7 9"],
 ["13","1 3 5 ♭7 9 13"],["13","1 3 5 ♭7 13"],["maj13","1 3 5 7 9 13"],["maj13","1 3 5 7 13"],["m13","1 ♭3 5 ♭7 9 13"],
 ["7♭9","1 3 5 ♭7 ♭9"],["7♯9","1 3 5 ♭7 ♯9"],["7♭13","1 3 5 ♭7 ♭13"],["7♯11","1 3 5 ♭7 ♯11"],["maj7♯11","1 3 5 7 ♯11"],
 ["m6/9","1 ♭3 5 6 9"],["m(maj9)","1 ♭3 5 7 9"],["7♭9♭13","1 3 5 ♭7 ♭9 ♭13"],["7♭9♭13","1 3 ♭7 ♭9 ♭13"],["m11♭5","1 ♭3 ♭5 ♭7 11"],["m9♭5","1 ♭3 ♭5 ♭7 9"],
 ["m11","1 ♭3 5 ♭7 9 11"],["m11","1 ♭3 5 ♭7 11"],["9sus4","1 4 5 ♭7 9"],["6/9","1 3 5 6 9"],["add9","1 3 5 9"],["m(add9)","1 ♭3 5 9"],["sus2","1 2 5"]
].map(([suffix,text])=>{const tones=text.split(" ").map(parse);return {suffix,tones,pcs:tones.map(t=>t.semitones)}});
export const SUFFIXES=[...new Set(TYPES.map(t=>t.suffix))];
const DOMINANT=/^(7|9|13)/;
const same=(set,list)=>set.size===list.length&&list.every(x=>set.has(x));

export function buildTones(root,degrees){
 return degrees.split(" ").map(parse).map(t=>({degree:t.label,pc:mod(pitchOf(root)+t.semitones),name:spell(root,t.step,t.semitones)}));
}
export function buildChord(root,suffix){
 const type=TYPES.find(t=>t.suffix===suffix);
 if(!type)throw new Error("Type d'accord inconnu : "+suffix);
 return {root,suffix,symbol:root+suffix,tones:type.tones.map(t=>({degree:t.label,pc:mod(pitchOf(root)+t.semitones),name:spell(root,t.step,t.semitones)}))};
}
export function romanOf(chord,tonic){
 const semitones=mod(pitchOf(chord.root)-pitchOf(tonic));
 const target=mod(semitones+5);
 const secondary=DOMINANT.test(chord.suffix)&&!chord.suffix.includes("sus")&&semitones!==7&&[2,3,4,5,7,8,9,10].includes(target);
 return {text:ROMAN[semitones]+chord.suffix,secondary:secondary?"V7 de "+ROMAN[target]:""};
}
// Toutes les lectures possibles, la meilleure d'abord. La quinte peut manquer si tierce et septième sont là.
export function nameChord(midis,tonic="C"){
 const sorted=[...new Set(midis)].sort((a,b)=>a-b),pcs=new Set(sorted.map(mod));
 if(pcs.size<3)return [];
 const bass=mod(sorted[0]),found=[];
 for(const pc of pcs){
  const relative=new Set([...pcs].map(x=>mod(x-pc)));
  TYPES.forEach((type,rank)=>{
   const full=same(relative,type.pcs);
   const noFifth=!full&&type.pcs.includes(7)&&type.tones.length>=4&&(relative.has(3)||relative.has(4))&&(relative.has(10)||relative.has(11))&&same(relative,type.pcs.filter(x=>x!==7));
   if(!full&&!noFifth)return;
   const chord=buildChord(noteInKey(pc,tonic),type.suffix);
   chord.tones=type.tones.map(t=>({degree:t.label,pc:mod(pc+t.semitones),name:spell(chord.root,t.step,t.semitones)})).filter(t=>pcs.has(t.pc));
   if(pc!==bass)chord.symbol+="/"+chord.tones.find(t=>t.pc===bass).name;
   chord.omitted=noFifth?"sans quinte":"";
   chord.rank=(pc===bass?0:100)+(noFifth?50:0)+rank;
   found.push(chord);
  });
 }
 found.sort((a,b)=>a.rank-b.rank);
 // Accords symétriques : chaque note peut être la fondamentale, on garde la basse.
 return found.length&&["+","°7"].includes(found[0].suffix)?found.slice(0,1):found;
}
export const INTERVALS=["octave","seconde mineure","seconde majeure","tierce mineure","tierce majeure","quarte juste","triton","quinte juste","sixte mineure","sixte majeure","septième mineure","septième majeure"];
// Ce que l'élève joue réellement, pour comprendre une erreur. bass : note jouée par l'accompagnement.
// root : fondamentale attendue, préférée quand deux lectures existent (Dm7/F plutôt que F6).
export function describePlayed(midis,tonic,{bass=null,root=null}={}){
 const own=[...new Set(midis)].sort((a,b)=>a-b);
 if(!own.length)return "";
 const all=bass===null?own:[Math.min(own[0]-1-mod(own[0]-1-bass),own[0]-1),...own];
 const names=[...new Set(all.map(m=>noteInKey(m,tonic)))],lead=bass===null?"Tu joues ":"Avec la basse "+noteInKey(bass,tonic)+", cela donne ";
 if(names.length===1)return "Tu joues "+names[0]+" seul";
 if(names.length===2)return lead+names.join(" et ")+" ("+INTERVALS[mod(all.find(m=>mod(m)!==mod(all[0]))-all[0])]+")";
 const found=nameChord(all,tonic),chord=found.find(c=>pitchOf(c.root)===root)||found[0];
 return chord?lead+chord.symbol+(chord.omitted?" "+chord.omitted:""):"Tu joues "+names.join(" ")+" : pas un accord courant";
}
export function cadence(tonic,mode){
 const at=n=>noteInKey(pitchOf(tonic)+n,tonic);
 return mode==="minor"
  ?[buildChord(at(2),"m7♭5"),buildChord(at(7),"7"),buildChord(tonic,"m7")]
  :[buildChord(at(2),"m7"),buildChord(at(7),"7"),buildChord(tonic,"maj7")];
}
// Correction sur les notes maintenues, octaves et renversement libres.
export function correct(chord,midis){
 const wanted=new Map(chord.tones.map(t=>[t.pc,t])),marks=new Map(),played=new Set(midis.map(mod));
 midis.forEach(m=>marks.set(m,wanted.has(mod(m))?"correct":"extra"));
 const missing=chord.tones.filter(t=>!played.has(t.pc));
 const center=midis.length?midis.reduce((a,b)=>a+b,0)/midis.length:60;
 for(const tone of missing){
  const near=Math.round((center-tone.pc)/12)*12+tone.pc;
  marks.set(Math.min(108,Math.max(21,near)),"missing");
 }
 const extra=midis.filter(m=>marks.get(m)==="extra");
 return {ok:!missing.length&&!extra.length,marks,missing,extra};
}
