import test from "node:test";
import assert from "node:assert/strict";
import {PROGRESSIONS,GROUPS} from "../src/progressions.js";
import {cleanGrid,expandGrid,createGridStore,EXAMPLES,parseBars,keyFrom} from "../src/grid-store.js";
import {roleOf} from "../src/chord-role.js";
import {gradeVoicing,leadVoices,familyChord} from "../src/voicing-families.js";
const chordsOf=(text,key="C")=>expandGrid({bars:parseBars(text),key}).map(i=>i.chord);
const role=(text,i,key)=>roleOf(chordsOf(text,key),i);

test("progressions : grilles valides, noms conservés, exemples justes dans toutes les tonalités",()=>{
 assert.equal(new Set(PROGRESSIONS.map(p=>p.id)).size,PROGRESSIONS.length);assert.ok(GROUPS.length>1);
 for(const p of PROGRESSIONS){
  assert.deepEqual(cleanGrid(p.grid),p.grid,p.id);
  for(const t of [p.idea,p.listen,p.where])assert.ok(t.length>20&&t.length<330,p.id);
  assert.equal(p.before.length,p.after.length,p.id);
  for(let step=0;step<12;step++){
   const key=keyFrom(p.key,step);
   const items=expandGrid(p.grid,{key});for(const v of leadVoices(items.map(i=>i.chord)))assert.ok(gradeVoicing(v.chord,v.midis,{relaxed:true}).ok,p.id+" "+v.chord.symbol);
  }
 }
});
test("orthographe : chaque accord de la bibliothèque s'affiche comme il est écrit",()=>{
 const known=chordsOf("Cmaj7 E♭7|Dm7 D♭7|A♭m7 D♭7|Fm7 B♭7|A♭maj7 B7|Emaj7 G7|E♭maj7");assert.equal(known.map(c=>c.symbol).join(" "),"Cmaj7 E♭7 Dm7 D♭7 A♭m7 D♭7 Fm7 B♭7 A♭maj7 B7 Emaj7 G7 E♭maj7");
 assert.deepEqual(chordsOf("Cmaj7|C♯°7|Dm7|D♯°7|Em7|E♭°7|Dm7").map(c=>c.symbol),["Cmaj7","C♯°7","Dm7","D♯°7","Em7","E♭°7","Dm7"]);
 assert.equal(chordsOf("C♯°7|Dm7")[0].roman,"♯I°7");assert.equal(familyChord(9,"°7","A♭").symbol,"A°7");
});
test("rôles : dominantes, triton, backdoor, diminués, retard",()=>{
 assert.equal(role("A7|Dm7",0).role,"V7 de Dm7");assert.equal(role("G7|Cmaj7",0).role,"");
 const sub=role("D♭7|Cmaj7",0);assert.equal(sub.role,"remplace G7");assert.match(sub.why,/F et C♭ : les mêmes touches que F et B/);assert.deepEqual(sub.like,{p:7,s:"7"});
 assert.equal(role("Fm7|B♭7|Cmaj7",0).role,"II du backdoor");assert.equal(role("Fm7|B♭7|Cmaj7",1).role,"backdoor");
 assert.equal(role("Fm7|B♭7|E♭maj7",0).role,"IV mineur");assert.equal(role("Fm7|B♭7|E♭maj7",1).role,"V7 de E♭maj7");
 assert.equal(role("C♯°7|Dm7",0).role,"remplace A7♭9");assert.equal(role("D7|Dm7|G7",0).role,"V7 de G7, retardée");
 assert.equal(role("D♭7|Gm7|C7",0,"F").role,"remplace G7");assert.equal(role("A♭7|G7♭9",0,"Cm").role,"remplace D7");
 assert.equal(role("B♭7|F7",0,"F").role,"IV du blues");
 for(const g of [...PROGRESSIONS.map(p=>p.grid),...EXAMPLES()])for(const list of [expandGrid(g).map(i=>i.chord)])list.forEach((_,i)=>assert.ok(!/undefined|null/.test(JSON.stringify(roleOf(list,i))),g.name));
});
test("bibliothèque : une grille par progression, détachée dès qu'on la modifie",()=>{
 const m=new Map(),s=createGridStore({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}),p=PROGRESSIONS[0];
 s.open(p);s.open(p);assert.equal(s.grids.length,5);assert.equal(s.grid.from,p.id);s.touch();s.save();s.open(p);assert.equal(s.grids.length,6);
 s.grid.bars[0][0].p=5;assert.notEqual(p.grid.bars[0][0].p,5,"l'original reste intact");
});
