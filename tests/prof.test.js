import test from "node:test";
import assert from "node:assert/strict";
import {withOctave,entryOf,createJournal,movement,playedText,buildMessage,QUESTIONS} from "../src/prof-text.js";
import {chordAt,familyChord,gradeVoicing} from "../src/voicing-families.js";
const play=(i,notes,where="Voyager",key="C")=>{const c=chordAt("nine",key,i),g=gradeVoicing(c,notes);return entryOf(c,notes,{ok:g.ok,message:g.message,where})};
const II=[38,53,57,60,64],V=[43,53,57,59,62],I=[36,52,55,59,62];

test("octaves : la note écrite, pas seulement la touche",()=>{
 for(const [n,m,x] of [["C",60,"C4"],["C♭",59,"C♭4"],["B♯",60,"B♯3"],["B",59,"B3"],["F♯",66,"F♯4"],["B♭♭",57,"B♭♭3"],["A",21,"A0"]])assert.equal(withOctave(n,m),x);
});
test("notes relevées : noms et degrés vus depuis l'accord",()=>{
 assert.deepEqual(play(0,[...II].reverse()).notes.map(n=>n.name+" "+n.degree),["D2 1","F3 ♭3","A3 5","C4 ♭7","E4 9"]);
 const wrong=play(0,[38,54,60]);assert.equal(wrong.ok,false);assert.deepEqual(wrong.notes[1],{midi:54,name:"F♯3",degree:"hors accord"});assert.match(wrong.message,/Il manque F/);
 const sub=familyChord(1,"7","C");assert.deepEqual(entryOf(sub,[37,53,59]).notes.map(n=>n.name),["D♭2","F3","C♭4"]);
});
test("mouvement : la basse à part, notes gardées, écarts signés",()=>{
 assert.equal(movement(play(0,II),play(1,V)),"gardées F3, A3 ; C4 → B3 (−1), E4 → D4 (−2)");
 assert.equal(movement(play(0,II),play(1,[43,53,59])),"gardées F3 ; quittées A3, C4, E4, nouvelles B3");
 assert.match(movement(play(0,II),play(0,[38,65,69,72,76])),/^aucune note gardée ; F3 → F4 \(\+12\)/);
});
test("texte joué : essais, erreurs, ruptures de contexte",()=>{
 const t=playedText([play(0,II),play(1,[43,53,57,60,64]),play(1,V),play(2,I),play(0,II,"Poser")]);
 assert.match(t,/2\. G9 .*Faux\. Il manque B \(3\)\. En trop : C \(11\)\./);assert.match(t,/3\. Essai 2, G9/);assert.match(t,/Depuis Dm9 : gardées F3, A3/,"comparé au dernier accord juste");
 assert.match(t,/\[Poser\]\n5\. Dm9/);assert.equal((t.match(/Depuis/g)||[]).length,2,"pas de mouvement d'un exercice à l'autre");
 const c=chordAt("nine","Cm",1);assert.match(playedText([entryOf(c,[],{ok:false,message:"Pas joué."})]),/en C mineur\) : pas joué\.$/);
 assert.match(playedText([entryOf(c,V,{ok:true,late:80})]),/Juste\. 80 ms derrière le temps\.$/);assert.match(playedText([entryOf(c,V,{ok:true,late:-20})]),/Sur le temps\.$/);
 assert.doesNotMatch(playedText([entryOf(c,V)]),/Juste|Faux/,"jeu libre");
});
test("longue boucle : bilan complet, seulement les derniers en détail",()=>{
 const many=Array.from({length:30},(_,i)=>play(i%3,[II,i<9?[43,53,60]:V,I][i%3])),t=playedText(many);
 assert.match(t,/^En tout : 30 accords, 27 justes\. Ratés : G9 ×3\. Voici les 12 derniers\./);assert.equal(t.match(/^\d+\. /gm).length,12);
});
test("journal : seulement le nouveau depuis le dernier envoi, sans doublon de pédale",()=>{
 const j=createJournal(4),bad=play(1,[43,53,60]);j.add(play(0,II));j.add(bad);j.add({...bad});assert.equal(j.fresh().length,2);
 j.sent();assert.equal(j.fresh().length,0);j.add(play(2,I));assert.deepEqual(j.fresh().map(e=>e.symbol),["Cmaj9"]);
 for(let i=0;i<9;i++)j.add(play(0,II));assert.equal(j.fresh().length,4);
});
test("message : complet la première fois, court ensuite",()=>{
 const base={context:{title:"II–V–I.",about:["Accords : Dm9."]},entries:[play(0,II)],progress:["Neuvième : 1 sur 12"],topics:["Le backdoor"]};
 const full=buildMessage(base),next=buildMessage({...base,follow:true,own:"  Et la basse ? "});
 for(const x of ["professeur de piano jazz",QUESTIONS[0][2],"Dm9 (IIm9 en C majeur)","Neuvième : 1 sur 12","Le backdoor","C4 est le do central","rien n’est relevé"])assert.ok(full.includes(x),x);
 assert.ok(next.length<full.length/3);assert.match(next,/Et la basse \?$/);assert.match(next,/Dm9 \(IIm9/);
 assert.match(buildMessage({...base,entries:[],question:"why"}),/Rien pour l’instant/);assert.doesNotMatch(full+next,/undefined|null|NaN/);
});
