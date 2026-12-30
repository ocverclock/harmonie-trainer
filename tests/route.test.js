import test from "node:test";
import assert from "node:assert/strict";
import {LEVELS,chordAt,gradeVoicing,exampleCadence,keySeries,CHAIN,FIFTHS} from "../src/voicing-families.js";
import {createRouteStore} from "../src/route-store.js";
import {measureOffset,judgeWindow} from "../src/timing.js";
import {buildTimeline,countInTimeline} from "../src/backing.js";
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};

test("tous les exemples sont justes, jouables et enchaînés de près",()=>{
 for(const level of LEVELS)for(const key of FIFTHS){
  const steps=exampleCadence(level.id,key);
  steps.forEach(({chord,midis})=>{
   assert.ok(gradeVoicing(chord,midis).ok,level.id+" "+key+" "+chord.symbol+" "+midis+" "+gradeVoicing(chord,midis).message);
   assert.ok(midis.every((m,i)=>m>=24&&m<=84&&(!i||m>midis[i-1])));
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
 assert.match(gradeVoicing(dm,[38,53,57,60]).message,/Il manque E \(9\)/);
});
test("fondamentale : la plus grave, ou laissée à la basse",()=>{
 const dm=chordAt("guide","C",0);
 assert.ok(gradeVoicing(dm,[53,60,62]).bassWrong);assert.match(gradeVoicing(dm,[53,60]).message,/D \(1\)/);
 assert.match(gradeVoicing(chordAt("rootless","C",0),[38,53,57,60,64]).message,/La basse joue déjà D/);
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
