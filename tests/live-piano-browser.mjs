// Faux piano MIDI : vérifie l'affichage et la validation à la pédale. Ne remplace pas l'essai sur la tablette.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
try{
 for(const [name,viewport] of Object.entries({paysage:{width:1280,height:720},portrait:{width:800,height:1200},telephone:{width:375,height:812}})){
  const page=await(await browser.newContext({viewport})).newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const input={id:"clp",name:"CLP-775 MIDI",state:"connected"};
   navigator.requestMIDIAccess=async()=>({inputs:new Map([["clp",input]])});
   window.send=(...data)=>input.onmidimessage({data});
  });
  await page.goto(base+"/piano.html");
  await page.locator("#connect").click();
  await page.waitForFunction(()=>document.body.dataset.link==="connected");
  const send=(...d)=>page.evaluate(d=>window.send(...d),d);
  const play=async(...n)=>{for(const x of n)await send(0x90,x,80)},release=async(...n)=>{for(const x of n)await send(0x80,x,0)};
  const pedal=async()=>{await send(0xb0,67,127);await send(0xb0,67,0)};
  const shot=async s=>{if(shots)await page.screenshot({path:shots+"/"+name+"-"+s+".png"})};
  const text=id=>page.locator(id).innerText();
  assert.equal(await text("#symbol"),"Dm7");
  await play(50,54,57,60);await pedal();
  assert.match(await text("#feedback"),/Il manque F \(♭3\)\. En trop : /);
  assert.equal(await page.locator('.key[data-state=missing]').count(),1);
  await shot("erreur");
  await release(54);await play(53);await pedal();
  assert.match(await text("#feedback"),/Juste/);await shot("juste");
  await release(50,53,57);
  assert.equal(await text("#symbol"),"Dm7","tant qu'une touche est tenue, on reste");
  await release(60);
  assert.equal(await text("#symbol"),"G7","le relâchement suffit pour avancer");
  assert.match(await text("#feedback"),/Dm7 juste/);assert.equal(await page.locator(".key[data-state=correct]").count(),4,"accord validé encore affiché");
  await pedal();assert.equal(await text("#symbol"),"G7","un appui à vide ne saute pas d'accord");
  await play(55,59,62,66);await pedal();await release(55,59,62,66);
  assert.equal(await text("#symbol"),"G7","accord faux : pas d'avance");
  assert.match(await text("#feedback"),/Il manque F/,"la correction reste lisible mains levées");
  await play(55,59,62,65);await pedal();await release(55,59,62,65);
  await play(48,52,55,59);await pedal();
  assert.equal(await text("#symbol"),"Cmaj7");
  assert.match(await text("#feedback"),/Juste/);
  await release(48,52,55,59);
  assert.equal(await text("#symbol"),"Dm7");assert.match(await text("#feedback"),/Cadence terminée/);
  await page.locator("#modeFree").click();
  await play(57,61,64,67);
  assert.equal(await text("#symbol"),"A7");assert.match(await text("#roman"),/VI7 · V7 de II/);
  await pedal();await shot("libre");assert.equal(await page.locator("#steps li").count(),1);
  await release(57,61,64,67);await play(24);
  assert.equal(await page.locator('.key[data-midi="24"][data-state=held]').count(),1,"note grave visible");
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(overflow<=0,"pas de défilement horizontal : "+overflow);
  assert.deepEqual(errors,[]);
  console.log(name,"OK");
 }
}finally{await browser.close()}
