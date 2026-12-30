import test from "node:test";
import assert from "node:assert/strict";
import {createMidiInput} from "../src/midi-input.js";

function setup(){
 const log={pedal:[],learn:[],status:[]};
 const midi=createMidiInput({onPedal:n=>log.pedal.push(n),onLearn:c=>log.learn.push(c),onStatus:(s,n)=>log.status.push([s,n])});
 return {midi,log};
}
test("une fausse note relâchée ne compte pas à la validation",()=>{
 const {midi,log}=setup();
 midi.message([0x90,60,80]);midi.message([0x90,61,80]);midi.message([0x80,61,0]);midi.message([0x90,64,70]);
 midi.message([0xb0,67,127]);
 assert.deepEqual(log.pedal,[[60,64]]);
});
test("vélocité zéro = relâchement, messages système ignorés",()=>{
 const {midi}=setup();
 midi.message([0x90,60,80]);midi.message([0xfe]);midi.message([0xf8]);midi.message([0x90,60,0]);
 assert.deepEqual(midi.held(),[]);
});
test("une pédale progressive ne valide qu'une fois par appui",()=>{
 const {midi,log}=setup();
 for(const v of [10,50,70,60,66,127,80,30,90])midi.message([0xb0,67,v]);
 assert.equal(log.pedal.length,2);
});
test("la pédale de droite ne valide pas et ne prolonge pas les notes",()=>{
 const {midi,log}=setup();
 midi.message([0xb0,64,127]);midi.message([0x90,60,80]);midi.message([0x80,60,0]);
 assert.equal(log.pedal.length,0);assert.deepEqual(midi.held(),[]);
});
test("apprentissage : l'appui choisit la pédale sans valider",()=>{
 const {midi,log}=setup();
 midi.learn();midi.message([0xb0,7,100]);midi.message([0xb0,66,127]);midi.message([0xb0,66,0]);
 assert.deepEqual(log.learn,[66]);assert.equal(log.pedal.length,0);
 midi.message([0xb0,66,127]);assert.equal(log.pedal.length,1);
});
test("déconnexion : plus aucune note bloquée, reconnexion possible",async()=>{
 const {midi,log}=setup();
 const input={id:"a",name:"CLP-775",state:"connected"},access={inputs:new Map([["a",input]])};
 await midi.connect(async()=>access);
 input.onmidimessage({data:[0x90,60,80]});assert.deepEqual(midi.held(),[60]);
 input.state="disconnected";access.onstatechange({port:input});
 assert.deepEqual(midi.held(),[]);assert.equal(log.status.at(-1)[0],"waiting");
 input.state="connected";access.onstatechange({port:input});assert.equal(log.status.at(-1)[0],"connected");
});
test("refus d'accès signalé",async()=>{
 const {midi,log}=setup();
 assert.equal(await midi.connect(async()=>{throw new Error("non")}),false);assert.equal(log.status[0][0],"denied");
});
