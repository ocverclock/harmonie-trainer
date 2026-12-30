import test from "node:test";
import assert from "node:assert/strict";
import {nameChord,romanOf,cadence,correct,buildChord,noteInKey,MAJOR_KEYS,MINOR_KEYS} from "../src/chord-name.js";
const first=(m,k)=>nameChord(m,k)[0]?.symbol;

test("accords courants et renversements",()=>{
 assert.equal(first([60,64,67]),"C");assert.equal(first([62,65,69,72]),"Dm7");
 assert.equal(first([59,62,65,67]),"G7/B");assert.equal(first([48,64,70]),"C7");
 assert.equal(nameChord([48,64,70])[0].omitted,"sans quinte");
 assert.equal(first([59,62,65,69]),"Bm7♭5");assert.equal(first([48,52,58,62,69]),"C13");
});
test("C6 et Am7/C : les deux lectures sont données",()=>{
 assert.deepEqual(nameChord([48,52,55,57]).slice(0,2).map(c=>c.symbol),["C6","Am7/C"]);
 assert.equal(first([57,60,64,67]),"Am7");
});
test("accords symétriques nommés par la basse",()=>{
 assert.deepEqual(nameChord([60,63,66,69],"C").map(c=>c.symbol),["C°7"]);
 assert.equal(nameChord([60,64,68]).length,1);
});
test("orthographe selon la tonalité",()=>{
 assert.equal(first([61,65,68,72],"D♭"),"D♭maj7");assert.equal(first([61,64,68,71],"B"),"C♯m7");
 assert.deepEqual(buildChord("D","7").tones.map(t=>t.name),["D","F♯","A","C"]);
 assert.equal(noteInKey(11,"G♭"),"C♭");
});
test("degrés et dominantes secondaires",()=>{
 assert.equal(romanOf(buildChord("D","m7"),"C").text,"IIm7");
 assert.deepEqual(romanOf(buildChord("A","7"),"C"),{text:"VI7",secondary:"V7 de II"});
 assert.equal(romanOf(buildChord("G","7"),"C").secondary,"");
});
test("II–V–I des 24 tonalités : chaque accord est reconnu tel quel",()=>{
 for(const [mode,keys] of [["major",MAJOR_KEYS],["minor",MINOR_KEYS]])for(const key of keys)for(const chord of cadence(key,mode)){
  let last=47;const midis=chord.tones.map(t=>{let m=last+1;while(m%12!==t.pc)m++;return last=m});
  assert.equal(first(midis,key),chord.symbol,key+" "+mode);assert.ok(correct(chord,midis).ok);
 }
});
test("correction : notes en trop et manquantes repérées sur le clavier",()=>{
 const r=correct(buildChord("D","m7"),[62,66,69,72]);
 assert.equal(r.ok,false);assert.deepEqual(r.extra,[66]);assert.deepEqual(r.missing.map(t=>t.name),["F"]);
 assert.equal(r.marks.get(65),"missing");assert.equal(r.marks.get(62),"correct");
});
test("un groupe sans nom ne produit pas de faux accord",()=>assert.deepEqual(nameChord([60,61,62,63]),[]));
