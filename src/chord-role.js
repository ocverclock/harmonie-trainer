// Rôle d'un accord dans une grille : d'où il vient, vers où il va, et pourquoi il marche.
import {noteInKey,pitchOf,buildTones} from "./chord-name.js?v=3";
import {isMinor} from "./voicing-families.js?v=4";
const mod=n=>((n%12)+12)%12;
const has=(chord,...degrees)=>degrees.every(d=>chord.core.some(t=>t.degree===d));
const dominant=c=>!!c&&has(c,"3","♭7");
const diminished=c=>!!c&&has(c,"♭♭7");
const minorSeventh=c=>!!c&&has(c,"♭3","♭7");
const major=c=>!!c&&has(c,"3")&&!dominant(c);
const name=(chord,degree)=>chord.tones.find(t=>t.degree===degree).name;
const move=(a,b)=>b?mod(b.rootPc-a.rootPc):-1;

// like : l'accord que celui-ci remplace ou imite, pour montrer les notes communes.
// chords : accords dans l'ordre ; next2 permet de voir une dominante retardée par le II de sa cible.
export function roleOf(chords,i){
 const chord=chords[i],before=chords[i-1],next=chords[i+1],after=chords[i+2],key=chord.key,minor=isMinor(key);
 const s=mod(chord.rootPc-pitchOf(key)),step=move(chord,next),note=n=>noteInKey(pitchOf(key)+n,key),none={role:"",why:""};
 if(dominant(chord)){
  const third=name(chord,"3"),seventh=name(chord,"♭7");
  const delayed=![5,7].includes(s)&&![5,11].includes(step)&&minorSeventh(next)&&dominant(after)&&move(next,after)===5&&[5,11].includes(move(chord,after));
  const goal=delayed?after:next,way=delayed?move(chord,after):step,late=delayed?", après "+next.symbol:"";
  if(!minor&&s===10&&next&&(mod(next.rootPc-pitchOf(key))===0&&!dominant(next)||mod(next.rootPc-pitchOf(key))===4&&minorSeventh(next)))
   return {role:"backdoor",why:seventh+" descend vers "+note(7)+". C’est la couleur de "+note(5)+"m6, avec "+chord.root+" à la basse.",like:{p:mod(pitchOf(key)+5),s:"m6"}};
  if(way===5){
   const why=dominant(goal)?"Les deux notes-guides descendent d’un demi-ton : "+third+" vers "+name(goal,"♭7")+", "+seventh+" vers "+name(goal,"3")+late+"."
    :third+" tire vers "+goal.root+", "+seventh+" descend vers "+(goal.tones.find(t=>["3","♭3"].includes(t.degree))?.name||goal.root)+late+".";
   return {role:s===7?"":"V7 de "+goal.symbol+(delayed?", retardée":""),why};
  }
  if(way===11){
   const root=noteInKey(chord.rootPc+6,key),[a,b]=buildTones(root,"♭7 3").map(t=>t.name);
   return {role:"remplace "+root+"7",why:(a+b===third+seventh?third+" et "+seventh+" sont aussi les notes-guides de "+root+"7":third+" et "+seventh+" : les mêmes touches que "+a+" et "+b+" dans "+root+"7")+(delayed?". Il vise "+goal.symbol+", que "+next.symbol+" retarde.":". La basse descend d’un demi-ton vers "+goal.root+"."),like:{p:mod(chord.rootPc+6),s:"7"}};
  }
  if(!minor&&(s===0||s===5))return {role:(s?"IV":"I")+" du blues",why:"Un accord 7 qui ne cherche pas à se résoudre : c’est la couleur du blues."};
  return none;
 }
 if(diminished(chord)){
  if(step===1){
   const root=noteInKey(chord.rootPc-4,key);
   return {role:"remplace "+root+"7♭9",why:"Les notes de "+root+"7♭9 sans sa fondamentale. La basse monte d’un demi-ton vers "+next.root+".",like:{p:mod(chord.rootPc-4),s:"7♭9"}};
  }
  return {role:"diminué de passage",why:next?"Il relie deux accords par de petits mouvements.":""};
 }
 if(!minor&&s===5&&chord.core.some(t=>t.degree==="♭3")){
  const door=dominant(next)&&step===5&&roleOf(chords,i+1).role==="backdoor";
  return {role:door?"II du backdoor":"IV mineur",why:name(chord,"♭3")+" vient du mode mineur et descend vers "+note(7)+"."};
 }
 if(minorSeventh(chord)&&dominant(next)&&step===5&&s!==2)return {role:"II–V avec "+next.symbol,why:"Une dominante peut toujours être précédée de son II."};
 if(major(chord)&&s!==0){
  if(dominant(before)&&move(before,chord)===5&&s!==5&&s!==7)return {role:"I passager",why:"Pendant un instant, "+chord.root+" devient la tonalité."};
  if(!minor&&step===11&&s===1)return {role:"remplace "+note(7)+"7",why:"Même basse que "+note(1)+"7, le substitut de "+note(7)+"7, en plus doux."};
  if(!minor&&[3,8,10].includes(s))return {role:"emprunté au mineur",why:chord.symbol+" appartient à "+note(0)+" mineur."};
 }
 return none;
}
