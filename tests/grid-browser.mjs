// Mes grilles avec un faux piano : écrire en jouant, jouer à son rythme, faire tourner.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
async function open(name,viewport,path="/grilles.html"){
 const page=await(await browser.newContext({viewport})).newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.addInitScript(()=>{
  const input={id:"clp",name:"CLP-775 MIDI",state:"connected"};window.sent=[];
  const output={id:"o",state:"connected",send:(d,t)=>window.sent.push([[...d],t||performance.now()]),clear(){}};
  navigator.requestMIDIAccess=async()=>({inputs:new Map([["i",input]]),outputs:new Map([["o",output]])});
  window.send=(...data)=>input.onmidimessage({data,timeStamp:performance.now()});
  window.playAt=(t,notes,length)=>{setTimeout(()=>notes.forEach(n=>send(0x90,n,80)),t-performance.now());setTimeout(()=>notes.forEach(n=>send(0x80,n,0)),t+length-performance.now())};
 });
 await page.goto(base+path);await page.locator("#connect").click();await page.waitForFunction(()=>document.body.dataset.link==="connected");
 const send=(...d)=>page.evaluate(d=>window.send(...d),d);
 return {page,send,text:s=>page.locator(s).innerText(),mode:m=>page.locator("[data-mode="+m+"]").click(),bars:async()=>(await page.locator("#bars .bar b").allInnerTexts()).join(" "),
  async pedal(){await send(0xb0,67,127);await send(0xb0,67,0)},
  async chord(...n){for(const x of n)await send(0x90,x,80);await this.pedal()},async release(...n){for(const x of n)await send(0x80,x,0)},
  shot:async s=>{if(shots)await page.screenshot({path:shots+"/g-"+name+"-"+s+".png"})},
  end:async()=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,name+" déborde");assert.deepEqual(errors,[]);await page.close();console.log(name,"OK")}};
}
async function writeAndSlow(name,viewport){
 const t=await open(name,viewport),{page}=t;
 await t.mode("write");await page.locator("#options summary").click();await page.locator("#new").click();assert.equal(await t.bars(),"");await page.locator("#options summary").click();
 await t.chord(38,53,57,60);await t.release(38,53,57,60);assert.equal(await page.locator(".key[data-state=held]").count(),4,"accord écrit encore affiché");assert.equal(await t.text(".board-note"),"Dm7, que tu viens d’écrire.");
 await page.locator("#half").selectOption("1");await t.chord(43,53,59);await t.release(43,53,59);
 await page.locator("#root").selectOption("1");await page.locator("#type").selectOption("7");await page.locator("#put").click();
 await page.locator("#half").selectOption("0");await t.chord(52,55,59,62);await t.release(52,55,59,62);
 assert.equal(await t.bars(),"Dm7 G7 D♭7 Em7");assert.match(await t.text("#readings"),/Cmaj9 sans fondamentale/);await t.shot("ecrire");if(name!=="telephone")assert.ok(await page.locator("#board").evaluate(e=>e.getBoundingClientRect().bottom)<=viewport.height+(name==="paysage"?70:0),"clavier visible en écrivant");
 await page.getByRole("button",{name:"Cmaj9 sans fondamentale"}).click();await page.locator("#repeat").click();
 await page.locator("#name").fill("Essai");await page.locator("#name").press("Enter");
 assert.equal(await t.bars(),"Dm7 G7 D♭7 Cmaj9 %");
 await page.reload();await page.waitForFunction(()=>document.body.dataset.link==="connected"||document.querySelector(".bar"));if(await page.evaluate(()=>document.body.dataset.link)!=="connected")await page.locator("#connect").click();
 assert.equal(await t.bars(),"Dm7 G7 D♭7 Cmaj9 %","conservée");
 await t.mode("slow");await page.locator("#move").selectOption("tone");await page.locator("#example").check();assert.equal(await page.locator(".key[data-state=missing]").count(),3);
 for(const c of [[53,57,60],[43,53,59],[41,47],[52,59,62]]){await t.chord(...c);assert.match(await t.text("#feedback"),/^Juste/);await t.release(...c);assert.equal(await page.locator(".key[data-state=correct]").count(),c.length,"accord joué encore affiché")}
 await t.shot("garde");assert.equal(await t.text("#symbol"),"Cm7","tour suivant un ton plus bas");
 await t.chord(36,52,58);assert.equal(await t.text("#played"),"Tu joues C7 sans quinte.".replace("Tu joues","Avec la basse C, cela donne"));await t.shot("rythme-libre");await t.release(36,52,58);
 await page.locator("#help").click();assert.equal(await page.locator("#helpTabs button").count(),4);await t.pedal();assert.equal(await page.locator("#helpBox").isVisible(),false);
 await t.mode("write");await page.locator("#options summary").click();await page.locator("#remove").click();assert.equal(await page.locator("#grid option").count(),4);
 await t.mode("loop");await t.shot("boucle");await t.end();
}
async function learn(name,viewport){
 const t=await open(name,viewport),{page}=t,state=s=>page.locator(".key[data-state="+s+"]").count();
 assert.equal(await page.locator("#topic option").count(),13,"ouverture sur Découvrir");assert.equal(await page.locator("#topicBack").isDisabled(),true);await t.shot("decouvrir-1");
 await page.locator("#topicNext").click();assert.match(await t.text("#idea"),/Chaque dominante/);
 await page.locator("#topic").selectOption("triton");assert.match(await t.text("#lessonWhy"),/D♭7 · remplace G7\./);assert.equal(await state("correct"),2,"F et C♭ communs");await t.shot("decouvrir-triton");
 assert.match(await t.text(".board-note"),/En vert : les notes de G7/);
 await page.locator("#hearBefore").click();await page.waitForFunction(()=>/^G7/.test(document.getElementById("lessonWhy").textContent),null,{timeout:6000});assert.equal(await t.text("#hearBefore"),"Arrêter");await page.locator("#hearBefore").click();assert.equal(await t.text("#hearBefore"),"Écouter");
 await page.locator("#topic").selectOption("parker");await t.shot("decouvrir-parker");
 await page.locator("#topic").selectOption("backdoor");await t.pedal();assert.equal(await t.bars(),"Dm7 G7 Cmaj7 % Fm7 B♭7 Cmaj7 %");assert.equal(await state("missing"),3);
 for(const c of [[53,57,60],[53,59,62],[52,59,62]]){await t.chord(...c);await t.release(...c)}
 assert.match(await t.text("#roman"),/II du backdoor/);assert.match(await t.text("#why"),/A♭ vient du mode mineur/);await t.shot("backdoor");
 await page.locator("#explain").click();assert.equal(await page.locator("#topic").inputValue(),"backdoor");await page.locator("#toLoop").click();assert.equal(await page.locator("#go").isVisible(),true);await t.end();
}
async function loop(){
 const t=await open("loop",{width:800,height:1200}),{page}=t;
 await t.mode("loop");await page.locator("#options summary").click();await page.locator("#output").selectOption("midi");await page.locator("#tours").selectOption("2");await page.locator("#move").selectOption("tone");
 await page.locator("#tempo").evaluate(e=>{e.value=220;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"));e.focus()});
 await t.pedal();await page.waitForFunction(()=>window.sent.some(m=>m[0][0]===0x99),null,{timeout:5000});
 await page.evaluate(()=>{
  const first=window.sent.find(m=>m[0][0]===0x99)[1],beat=60000/220,bars=[[53,60],[53,59],[52,59],null,[50,57],[50,56],[49,54],[49,55],[51,58],[51,57],[50,57]];
  bars.forEach((c,i)=>{if(c)playAt(first+(4+i*4)*beat,c,600)});
 });
 await page.waitForFunction(()=>document.querySelectorAll(".bar [data-s=ok]").length>=3);await t.shot("en-jeu");
 await page.waitForFunction(()=>document.getElementById("symbol").textContent==="Cm7",null,{timeout:15000});
 await page.waitForFunction(()=>document.getElementById("symbol").textContent==="Am7♭5",null,{timeout:15000});await page.waitForTimeout(400);await page.locator("#go").click();
 const r=await t.text("#report");assert.match(r,/9 accords justes sur 10 joués à 220/);assert.match(r,/Mesure 7, Am6 en C : raté 1 fois sur 1/);
 assert.match(r,/En trop : C♯ \(3\)/);assert.match(await t.bars(),/^Dm7/,"retour à la tonalité de départ");
 assert.ok(await page.evaluate(()=>window.sent.some(m=>m[0][0]===0x91)),"basse envoyée au piano");await t.shot("bilan");
 await page.locator("#output").selectOption("audio");await page.locator("#go").click();await page.waitForFunction(()=>document.querySelector("#beats .on"));await page.locator("#go").click();assert.equal(await t.text("#go"),"Démarrer");
 await t.end();
}
try{await Promise.all([writeAndSlow("portrait",{width:800,height:1200}),writeAndSlow("paysage",{width:1280,height:720}),writeAndSlow("telephone",{width:375,height:812}),loop(),learn("d-portrait",{width:800,height:1200}),learn("d-paysage",{width:1280,height:720}),learn("d-telephone",{width:375,height:812})])}finally{await browser.close()}
