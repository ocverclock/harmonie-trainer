// Mes voicings avec un faux piano, puis au toucher sans MIDI.
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {secondary} from "../src/music.js";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
async function open(viewport,withMidi){
 const page=await(await browser.newContext({viewport})).newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(on=>{
  Math.random=()=>0;
  if(!on){Object.defineProperty(navigator,"requestMIDIAccess",{value:undefined});return}
  const input={id:"clp",name:"CLP-775 MIDI",state:"connected"};
  navigator.requestMIDIAccess=async()=>({inputs:new Map([["clp",input]])});
  window.send=(...data)=>input.onmidimessage({data});
 },withMidi);
 await page.goto(base+"/");await page.locator("#openVoicings").click();await page.locator("#vxKeyboard .key").first().waitFor();
 return {page,errors,text:s=>page.locator(s).innerText()};
}
const fits=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,"pas de défilement horizontal de la page");
try{
 for(const [name,viewport] of Object.entries({paysage:{width:1280,height:720},portrait:{width:800,height:1200},telephone:{width:375,height:812}})){
  const {page,errors,text}=await open(viewport,true);
  const send=(...d)=>page.evaluate(d=>window.send(...d),d);
  const play=async(...n)=>{for(const x of n)await send(0x90,x,80)},release=async(...n)=>{for(const x of n)await send(0x80,x,0)};
  const pedal=async()=>{await send(0xb0,67,127);await send(0xb0,67,0)};
  const shot=async s=>{if(shots)await page.screenshot({path:shots+"/v-"+name+"-"+s+".png",fullPage:name!=="paysage"})};
  const first=await text(".vx-symbol"),index=secondary.findIndex(q=>q.progression.frames[0].symbol===first);
  const chords=secondary[index].progression.frames.map(f=>f.voices.map(v=>v.midi));
  const low=chords.map(c=>c.map((m,i)=>i===0?m-12:m)); // basse sous le clavier affiché : acceptée
  await page.locator(".pedalConnect").click();await page.locator(".pedalLearn").waitFor();
  await play(...low[0].slice(0,3));await pedal();
  assert.match(await text(".now"),/3 notes/,"trois notes : refus expliqué");
  await play(low[0][3]);await pedal();
  assert.match(await text(".now"),/enregistré/);assert.equal(await text(".vx-symbol"),first);
  assert.equal(await page.locator('.key[data-state=extra],.key[data-state=correct]').count(),0,"aucune correction avant la fin");
  await release(...low[0]);
  assert.equal(await text(".vx-symbol"),secondary[index].progression.frames[1].symbol);
  assert.equal(await page.locator('.key[data-ghost=true]').count(),4,"repères de l'accord précédent");
  await pedal();assert.equal(await text(".vx-symbol"),secondary[index].progression.frames[1].symbol,"appui à vide sans effet");
  const wrong=[...low[1]];wrong[3]++;
  await play(...wrong);await shot("jeu");await pedal();await release(...wrong);
  await play(...low[2]);await pedal();await release(...low[2]);
  assert.match(await text(".feedback"),/2 \/ 3/);
  assert.equal(await page.locator('.key[data-state=voice]').count(),4);
  await pedal();
  assert.equal(await page.locator('.key[data-state=extra]').count(),1);assert.equal(await page.locator('.key[data-state=missing]').count(),1);
  const gap=await page.evaluate(()=>Math.max(...[...document.querySelectorAll(".chordRowActive")].flatMap(()=>[...document.querySelectorAll('circle.voice')].map(c=>{
   const key=document.querySelector('#vxKeyboard .key[data-midi="'+c.dataset.midi+'"]').getBoundingClientRect(),r=c.getBoundingClientRect();
   return Math.abs(key.left+key.width/2-r.left-r.width/2)}))));
  assert.ok(gap<1.5,"points alignés sur les touches : "+gap);
  if(name!=="telephone")assert.ok(await page.evaluate(()=>{const a=document.getElementById("vxReview").getBoundingClientRect(),b=document.getElementById("vxKeyboard").getBoundingClientRect();return a.top>=-1&&b.bottom<=innerHeight+1}),"correction visible sans toucher l'écran");
  await shot("correction");await fits(page);
  await pedal();await pedal();assert.equal(await text(".vx-symbol"),first,"erreur : même cadence à rejouer");
  await page.locator('[data-nav="stats"]').click();await play(60);await pedal();
  assert.match(await text("main"),/1 cadence/,"le piano n'agit pas sur un autre écran");
  assert.deepEqual(errors,[]);console.log(name,"OK");
 }
 const {page,errors,text}=await open({width:375,height:812},false);
 assert.equal(await page.locator("#vxPedal").count(),0,"pas de panneau pédale sans MIDI");
 const first=await text(".vx-symbol"),q=secondary.find(q=>q.progression.frames[0].symbol===first);
 for(const f of q.progression.frames){for(const v of f.voices)await page.locator('#vxKeyboard .key[data-midi="'+v.midi+'"]').click({position:{x:6,y:[1,3,6,8,10].includes(v.midi%12)?20:165}});await page.locator("#nextVoicing").click()}
 assert.match(await text(".feedback"),/3 \/ 3/);await fits(page);assert.deepEqual(errors,[]);console.log("toucher OK");
}finally{await browser.close()}
