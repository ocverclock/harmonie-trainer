import test from "node:test";
import assert from "node:assert/strict";
import {LEVELS,chordAt,gradeVoicing,exampleCadence,keySeries,CHAIN,FIFTHS,keysOf,toMajor,creditedLevel} from "../src/voicing-families.js";
import {describePlayed} from "../src/chord-name.js";
import {createRouteStore} from "../src/route-store.js";
import {measureOffset,judgeWindow} from "../src/timing.js";
import {buildTimeline,countInTimeline} from "../src/backing.js";
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};

test("tous les exemples sont justes, jouables et enchaînés de près",()=>{
 for(const level of LEVELS)for(const key of [...FIFTHS,...keysOf(true)]){
  const steps=exampleCadence(level.id,key);
  steps.forEach(({chord,midis})=>{
   assert.ok(gradeVoicing(chord,midis).ok,level.id+" "+key+" "+chord.symbol+" "+midis+" "+gradeVoicing(chord,midis).message);
   assert.ok(midis.every((m,i)=>m>=36&&m<=72&&(!i||m>midis[i-1])));
  });
  const hand=s=>s.chord.rootless?s.midis:s.midis.slice(1);
  for(const i of [1,2])hand(steps[i]).forEach((m,v)=>assert.ok(Math.abs(m-hand(steps[i-1])[v])<=3,level.id+" "+key));
 }
});
test("une couleur plus riche est acceptée, une fausse note non",()=>{
 const g7=chordAt("guide","C",1);
 assert.ok(gradeVoicing(g7,[43,59,65,69]).ok);assert.ok(gradeVoicing(g7,[43,59,64,65]).ok);
 assert.deepEqual(gradeVoicing(g7,[43,60,65]).extra,[60]);
 const dm=chordAt("nine","C",0);assert.ok(gradeVoicing(dm,[38,53,60,64]).ok);
 const bare=gradeVoicing(dm,[38,53,57,60]);assert.ok(bare.ok&&!bare.complete);assert.match(bare.tip,/E \(9\)/);assert.equal(bare.message,"");
});
test("fondamentale : la plus grave, ou laissée à la basse",()=>{
 const dm=chordAt("guide","C",0);
 assert.ok(gradeVoicing(dm,[53,60,62]).ok,"renversement");assert.ok(gradeVoicing(dm,[40,50,53,60]).bassWrong,"E à la basse");assert.match(gradeVoicing(dm,[53,60]).message,/D \(1\)/);
 const both=gradeVoicing(chordAt("rootless","C",0),[38,53,57,60,64]);assert.ok(both.ok&&!both.complete);assert.match(both.tip,/La basse joue déjà D/);
});
test("chaîne : chaque I devient le II suivant dans chaque série de six",()=>{
 for(const start of [0,6])for(let i=start;i<start+5;i++)assert.equal(chordAt("four",CHAIN[i+1],0).rootPc,chordAt("four",CHAIN[i],2).rootPc);
 assert.equal(new Set(CHAIN).size,12);assert.deepEqual(keySeries("fifths",3,"G"),["G","C","F"]);
 assert.equal(new Set(keySeries("shuffle",12,"C")).size,12);
 assert.deepEqual(keySeries("weak",1,"C",{weakness:k=>k==="B"?3:0}),["B"]);
});
test("acquis après deux réussites à deux jours différents",()=>{
 const storage=memory(),s=createRouteStore(storage);
 s.record("nine","C",true,{day:"2026-12-30"});s.record("nine","C",true,{day:"2026-12-30"});
 assert.equal(s.status("nine","C").state,"once");
 s.record("nine","C",true,{day:"2026-12-31",tempo:90});assert.equal(createRouteStore(storage).status("nine","C").state,"done");
 s.record("nine","C",false);assert.equal(s.status("nine","C").state,"weak");assert.equal(s.status("four","C").state,"new");
});
test("calage : retrouve un retard Bluetooth malgré des ratés",()=>{
 const {clicks,beat}=countInTimeline(80);
 const jitter=[5,-8,12,0,-4,9,-11,3],hits=clicks.map((c,i)=>c+230+jitter[i]);
 hits[2]+=260;hits.splice(5,1);
 const r=measureOffset(clicks,hits,beat);
 assert.ok(r.ok&&Math.abs(r.offset-230)<=8&&r.quality==="steady",JSON.stringify(r));
 assert.equal(measureOffset(clicks,hits.slice(0,3),beat).ok,false);
 assert.equal(measureOffset(clicks,clicks.map((c,i)=>c+200+(i%2?90:-90)),beat).quality,"unstable");
});
test("en rythme : anticipation, basse lâchée et fausse note corrigée acceptées",()=>{
 const chord=chordAt("guide","C",0),grade=n=>gradeVoicing(chord,n);
 const h=[{t:-100,notes:[38],added:[38]},{t:50,notes:[],added:[]},{t:60,notes:[53],added:[53]},{t:70,notes:[53,61],added:[61]},{t:200,notes:[53],added:[]},{t:210,notes:[53,60],added:[60]},{t:900,notes:[],added:[]}];
 assert.ok(judgeWindow(h,-300,1700,grade).ok);
 assert.equal(judgeWindow(h,1000,2000,grade).played,false);
 const bad=judgeWindow([{t:0,notes:[38,53,61],added:[38,53,61]}],-300,1700,grade);
 assert.equal(bad.ok,false);assert.match(bad.message,/Il manque C/);
});
test("accompagnement : décompte, mesures et basse sous l'accord",()=>{
 const t=buildTimeline({keys:CHAIN,level:"rootless",tempo:120,bass:true});
 assert.equal(t.chords.length,36);assert.equal(t.chords[0].t,2000);assert.equal(t.length,2000+12*16*500);
 const bass=t.events.filter(e=>e.kind==="bass");assert.equal(bass.length,12*16);assert.ok(bass.every(e=>e.note>=27&&e.note<=51));
 for(const c of t.chords)assert.equal(bass.find(e=>e.t===c.t).note%12,c.chord.rootPc);
 assert.equal(buildTimeline({keys:["C"],level:"nine",tempo:90,bass:false}).events.filter(e=>e.kind==="bass").length,0);
});
test("mineur : couleurs usuelles acceptées, notes du majeur refusées",()=>{
 const at=(l,i)=>chordAt(l,"Cm",i),ok=(l,i,n)=>gradeVoicing(at(l,i),n).ok;
 assert.deepEqual([0,1,2].map(i=>at("nine",i).symbol),["Dm7♭5","G7♭9","Cm6/9"]);assert.equal(at("rootless",1).roman,"V7♭9♭13");
 for(const last of [57,58,59])assert.ok(ok("four",2,[36,51,55,last]),"6, ♭7 ou 7 sur le I");
 assert.match(gradeVoicing(at("four",2),[36,51,55]).message,/A \(6\) ou B \(7\) ou B♭ \(♭7\)/);
 assert.match(gradeVoicing(at("four",0),[38,53,57,60]).message,/En trop : A \(5\)/);
 assert.ok(ok("nine",1,[43,53,57,59,62]));assert.equal(ok("nine",1,[43,53,59,64]),false);assert.ok(ok("nine",1,[43,53,56,59,63]));
 assert.ok(ok("rootless",0,[53,56,60,62]));assert.ok(ok("rootless",1,[53,56,59,63]));
 assert.deepEqual(keySeries("chain",3,"Cm"),["Cm","B♭m","G♯m"]);assert.equal(toMajor("G♯m"),"A♭");
 assert.deepEqual(keySeries("weak",1,"Cm",{weakness:k=>k==="F♯m"?3:0}),["F♯m"]);
 const bass=buildTimeline({keys:["Cm"],level:"rootless",tempo:120,bass:true}).events.filter(e=>e.kind==="bass").map(e=>e.note%12);
 assert.deepEqual(bass.slice(0,3),[2,5,8]);assert.deepEqual(bass.slice(4,7),[7,11,2]);
});
test("nommer ce qui est joué",()=>{
 assert.equal(describePlayed([36,52,58,62],"B♭"),"Tu joues C9 sans quinte");
 assert.equal(describePlayed([38,53,57,60],"Cm"),"Tu joues Dm7");
 assert.equal(describePlayed([53,57,60,62],"C",{root:2}),"Tu joues Dm7/F");
 assert.equal(describePlayed([38,53],"C"),"Tu joues D et F (tierce mineure)");assert.equal(describePlayed([38,50],"C"),"Tu joues D seul");
 assert.equal(describePlayed([53,57,60,64],"C",{bass:2,root:2}),"Avec la basse D, cela donne Dm9");
 assert.equal(describePlayed([60,61,62],"C"),"Tu joues C D♭ D : pas un accord courant");
});
test("tolérance : la tierce et la septième font l'accord, le reste est un conseil",()=>{
 const g=(l,k,i,n,o)=>gradeVoicing(chordAt(l,k,i),n,o);
 assert.ok(g("guide","C",0,[38,53,57,60,64]).complete,"neuvième ajoutée");assert.ok(g("nine","C",2,[36,52,57]).ok,"C6 sur le I");
 assert.ok(g("nine","C",1,[43,53,56,59]).ok,"G7♭9 en majeur");assert.equal(g("nine","C",1,[43,59,62]).ok,false,"septième absente");
 assert.equal(g("nine","C",0,[38,54,60]).ok,false,"tierce majeure sur le II");
 assert.equal(g("nine","C",0,[53,57,60,64]).ok,false,"à ton rythme, la fondamentale reste demandée");
 assert.ok(g("nine","C",0,[53,57,60,64],{relaxed:true}).ok);assert.equal(g("nine","C",0,[40,53,57,60],{relaxed:true}).ok,false,"mauvaise basse");
 assert.equal(creditedLevel("nine","C",[[38,53,57,60,64],[43,53,57,59],[36,52,59,62]]),"nine");
 assert.equal(creditedLevel("nine","C",[[38,53,57,60],[43,53,59,62],[36,52,55,59]]),"four");
 assert.equal(creditedLevel("nine","C",[[38,53,60],[43,53,57,59],[36,52,59]]),"guide");
 assert.equal(creditedLevel("rootless","C",[[53,57,60],[53,59],[52,59]]),null);
});
test("en rythme : un état de passage ne masque pas une fausse note",()=>{
 const chord=chordAt("nine","C",0),grade=n=>gradeVoicing(chord,n,{relaxed:true});
 const seq=list=>list.map(([t,notes],i)=>({t,notes,added:notes.filter(n=>!(list[i-1]?.[1]||[]).includes(n))}));
 const wrong=judgeWindow(seq([[0,[38]],[3,[38,53]],[6,[38,53,60]],[12,[38,53,60,61]],[700,[]]]),-300,1700,grade);
 assert.equal(wrong.ok,false);assert.deepEqual(wrong.notes,[38,53,60,61]);
 assert.ok(judgeWindow(seq([[0,[38]],[20,[38,53]],[40,[38,53,60]],[60,[38,53,60,64]],[90,[]]]),-300,1700,grade).ok,"accord bref");
 assert.ok(judgeWindow(seq([[0,[38,53,60]],[300,[38,53,60,64]],[500,[]]]),-300,1700,grade).complete);
});
