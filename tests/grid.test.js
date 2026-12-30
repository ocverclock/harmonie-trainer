import test from "node:test";
import assert from "node:assert/strict";
import {createGridStore,cleanGrid,expandGrid,writeChord,readings,keyFrom,EXAMPLES} from "../src/grid-store.js";
import {SUFFIXES} from "../src/chord-name.js";
import {familyChord,gradeVoicing,leadVoices} from "../src/voicing-families.js";
import {swingTimeline} from "../src/backing.js";
const memory=(start={})=>{const m=new Map(Object.entries(start));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const symbols=(g,o)=>expandGrid(g,o).map(i=>i.chord.symbol+":"+i.beats).join(" ");

test("chaque type d'accord : son exemple est juste, avec et sans fondamentale",()=>{
 for(const s of SUFFIXES)for(let p=0;p<12;p++)for(const rootless of [false,true]){
  const chord=familyChord(p,s,"C",{rootless}),[{midis}]=leadVoices([chord]);
  assert.equal(chord.right.length,3,s);assert.ok(gradeVoicing(chord,midis,{relaxed:true}).ok,chord.symbol+" "+midis);
 }
 const ok=(p,s,n)=>gradeVoicing(familyChord(p,s,"C",{rootless:true}),n,{relaxed:true}).ok;
 assert.ok(ok(7,"7",[53,59]));assert.ok(ok(7,"7",[53,56,59,63]));assert.equal(ok(7,"7",[53,58,60]),false,"tierce mineure sans tierce majeure");
 assert.ok(ok(0,"6",[52,55,59]),"maj7 pour 6");assert.equal(ok(0,"maj7",[52,55,58]),false);assert.ok(ok(0,"",[52,55,60]));
 assert.ok(ok(11,"°7",[50,53,56]));assert.equal(ok(7,"7sus4",[53,59,62]),false);
});
test("grille : répétitions fusionnées, demi-mesures, transposition",()=>{
 const [cad,blues]=EXAMPLES();
 assert.equal(symbols(cad),"Dm7:4 G7:4 Cmaj7:8 Bm7♭5:4 E7♭9:4 Am6:4 A7♭9:4");
 assert.match(symbols(blues,{key:"E♭"}),/^E♭7:4 A♭7:4 E♭7:4 B♭m7:2 E♭7:2 A♭7:4 A°7:4/);
 for(const g of EXAMPLES()){assert.equal(expandGrid(g).reduce((n,i)=>n+i.beats,0),g.bars.length*4,g.name);assert.deepEqual(cleanGrid(g),g)}
 assert.equal(keyFrom("Cm",-2),"B♭m");assert.equal(keyFrom("F",5),"B♭");
});
test("écrire : mesure entière, demi-mesures, correction en place",()=>{
 const g={bars:[],key:"C"},c=(p,s)=>({p,s});let at={bar:0,slot:0};
 at=writeChord(g,at,c(2,"m7"),false);at=writeChord(g,at,c(7,"7"),true);assert.deepEqual(at,{bar:1,slot:1});
 at=writeChord(g,at,c(1,"7"),false);at=writeChord(g,at,c(0,"maj7"),false);
 assert.equal(symbols(g),"Dm7:4 G7:2 D♭7:2 Cmaj7:4");
 writeChord(g,{bar:0,slot:0},c(9,"m7"),false);assert.match(symbols(g),/^Am7:4 G7:2/);
});
test("lectures : basse jouée d'abord, sans fondamentale ensuite",()=>{
 const names=n=>readings(n,"C").map(r=>familyChord(r.p,r.s,"C").symbol+(r.rootless?"*":""));
 assert.equal(names([38,53,57,60,64])[0],"Dm9");const four=names([53,57,60,64]);assert.equal(four[0],"Fmaj7");assert.ok(four.includes("Dm9*"),four.join());
 assert.ok(names([53,59]).includes("G7*"));assert.equal(names([43,53,59])[0],"G7");assert.deepEqual(names([60]),[]);
});
test("stockage : données abîmées, import sans doublon",()=>{
 const s=createGridStore(memory({"harmonie-grids-v1":'{"grids":[{"bars":[[{"p":99,"s":"7"}],[{"p":2,"s":"m7"}]],"key":"H","tempo":9999,"name":5},null]}'}));
 assert.deepEqual(s.grids,[{name:"5",key:"C",tempo:220,best:0,bars:[[{p:2,s:"m7"}]]}]);
 const storage=memory(),a=createGridStore(storage);assert.equal(a.grids.length,4);
 assert.deepEqual(a.import(s.export()),{found:1,added:1});assert.deepEqual(a.import(s.export()),{found:1,added:0});assert.deepEqual(a.import("oups"),{found:0,added:0});
 assert.equal(createGridStore(storage).grid.name,"5");
});
test("accompagnement : batterie calée sur la mesure, basse sur chaque accord",()=>{
 const list=expandGrid(EXAMPLES()[3],{rootless:true}),t=swingTimeline([...list,...list],{tempo:120,bass:true});
 assert.equal(t.length,(4+64)*500);assert.equal(t.events.filter(e=>e.kind==="bass").length,64);
 for(const e of t.events.filter(e=>e.kind==="kick"))assert.equal(e.t%2000,0);
 for(const c of t.chords)assert.equal(t.events.find(e=>e.kind==="bass"&&e.t===c.t).note%12,c.chord.rootPc);
});
