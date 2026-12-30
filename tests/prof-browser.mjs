// Prof en direct : jouer au faux piano, ouvrir « Demander au prof », copier, puis envoyer la suite.
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {chromium} from "playwright";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
async function open(name,path,viewport,{clipboard=true}={}){
 const context=await browser.newContext({viewport});if(clipboard)await context.grantPermissions(["clipboard-read","clipboard-write"]);
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(clipboard=>{
  const input={id:"clp",name:"CLP-775 MIDI",state:"connected"},output={id:"o",state:"connected",send(){},clear(){}};
  navigator.requestMIDIAccess=async()=>({inputs:new Map([["i",input]]),outputs:new Map([["o",output]])});
  window.send=(...data)=>input.onmidimessage({data,timeStamp:performance.now()});
  if(!clipboard){Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw Error("refus")}}});document.execCommand=()=>false}
  window.shared=[];navigator.share=async d=>{window.shared.push(d.text)};
 },clipboard);
 await page.goto(base+path);await page.locator("#connect").click();await page.waitForFunction(()=>document.body.dataset.link==="connected");
 const send=(...d)=>page.evaluate(d=>window.send(...d),d);
 return {page,text:s=>page.locator(s).innerText(),message:()=>page.locator("#profText").inputValue(),pedal:async()=>{await send(0xb0,67,127);await send(0xb0,67,0)},
  async play(...n){for(const x of n)await send(0x90,x,80);await send(0xb0,67,127);await send(0xb0,67,0);for(const x of n)await send(0x80,x,0)},
  shot:async s=>{if(shots)await page.screenshot({path:shots+"/p-"+name+"-"+s+".png"})},
  async end(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,name+" déborde");assert.deepEqual(errors,[]);await page.close();console.log(name,"OK")}};
}
async function cadence(name,viewport){
 const t=await open(name,"/cadence.html?niveau=nine&ton=majeur&mode=travel",viewport),{page}=t;await t.shot("page");
 await t.play(38,53,57,60,64);await t.play(43,53,57,60,64);await t.play(43,53,57,59,62);await t.play(36,52,55,59,62);
 await page.locator("#ask").click();assert.match(await t.text("#profPlayed"),/Tes accords : \s*Dm9\s*G9 ×\s*G9\s*Cmaj9/);await t.shot("prof");
 await page.locator("#profCopy").click();await page.waitForFunction(()=>/Copié/.test(document.getElementById("profStatus").textContent));
 const copied=await page.evaluate(()=>navigator.clipboard.readText());assert.equal(copied,await t.message());
 for(const x of [/professeur de piano jazz/,/Essai 2, G9/,/gardées F3, A3 ; C4 → B3 \(−1\), E4 → D4 \(−2\)/,/Tonalités à revoir : C/,/Onglet Voyager/])assert.match(copied,x);
 if(shots)await writeFile(shots+"/p-"+name+".txt",copied);assert.equal(await page.locator("#profOpen").isVisible(),true);
 await t.pedal();assert.equal(await page.locator("#profBox").isVisible(),false,"la pédale ferme la fenêtre");
 await t.play(36,51,55,58,62);await page.locator("#ask").click();assert.equal(await page.locator("#profFollow").isChecked(),true);
 await page.locator("[data-question=dare]").click();let m=await t.message();assert.match(m,/^Voici la suite/);assert.match(m,/1\. Cm9/);assert.doesNotMatch(m,/Dm9 \(/,"déjà envoyé");assert.match(m,/petit défi/);
 await page.locator("#profOwn").fill("Pourquoi <b>ré</b> ?");assert.match(await t.message(),/Pourquoi <b>ré<\/b> \?$/);
 await page.locator("#profFollow").uncheck();assert.match(await t.message(),/^Tu es mon professeur/);
 await page.locator("#profShare").click();assert.equal((await page.evaluate(()=>window.shared)).length,1);await page.locator("#profClose").click();
 await page.locator("#ask").click();assert.match(await t.text("#profPlayed"),/rien joué de nouveau/);await t.end();
}
async function grids(){
 const t=await open("grilles","/grilles.html?mode=learn&sujet=triton",{width:800,height:1130}),{page}=t;
 await page.locator("#ask").click();let m=await t.message();assert.match(m,/Onglet Découvrir/);assert.match(m,/Version nouvelle : .*D♭7/);assert.match(m,/remplace G7/);assert.equal(await page.locator("[data-question=why]").getAttribute("aria-pressed"),"true");await t.shot("decouvrir");
 if(shots)await writeFile(shots+"/p-triton.txt",m);
 await page.locator("#profClose").click();await page.locator("#toSlow").click();await t.play(38,53,60);await page.locator("#ask").click();m=await t.message();assert.match(m,/Onglet À ton rythme/);assert.match(m,/1\. Dm7 .*Juste\./);assert.match(m,/Mesures, en C : Dm7 \|/);
 await page.locator("#profClose").click();await page.locator("[data-mode=write]").click();await t.end();
}
async function free(){
 const t=await open("piano","/piano.html",{width:375,height:812},{clipboard:false}),{page}=t;await t.shot("page");
 await t.play(38,53,57,60);await page.locator("#ask").click();assert.match(await t.message(),/1\. Dm7 .*Juste/);await page.locator("#profClose").click();
 await page.locator("#modeFree").click();await t.play(37,53,59,63);await page.locator("#ask").click();const m=await t.message();assert.match(m,/Jeu libre, en C majeur/);assert.match(m,/1\. D♭/);assert.doesNotMatch(m.split("## Comment")[0],/Juste\.|Faux\./);
 await page.locator("#profCopy").click();await page.waitForFunction(()=>/refuse la copie/.test(document.getElementById("profStatus").textContent));assert.equal(await page.evaluate(()=>getSelection().toString().length>100||document.activeElement.selectionEnd>100),true);await t.shot("refus");await page.locator("#profClose").click();await t.end();
}
try{await Promise.all([cadence("portrait",{width:800,height:1130}),cadence("paysage",{width:1280,height:720}),cadence("telephone",{width:375,height:812}),grids(),free()])}finally{await browser.close()}
