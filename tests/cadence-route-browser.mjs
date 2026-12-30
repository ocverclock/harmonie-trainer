// Route II–V–I avec un faux piano : jeu lent, calage avec un retard simulé, jeu en rythme.
import assert from "node:assert/strict";
import {chromium} from "playwright";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
const LAG=180;
async function open(name,viewport){
 const page=await(await browser.newContext({viewport})).newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const input={id:"clp",name:"CLP-775 MIDI",state:"connected"};window.sent=[];
  const output={id:"o",state:"connected",send:(d,t)=>window.sent.push([[...d],t||performance.now()]),clear(){}};
  navigator.requestMIDIAccess=async()=>({inputs:new Map([["i",input]]),outputs:new Map([["o",output]])});
  window.send=(...data)=>input.onmidimessage({data,timeStamp:performance.now()});
  window.playAt=(t,notes,length)=>{setTimeout(()=>notes.forEach(n=>send(0x90,n,80)),t-performance.now());setTimeout(()=>notes.forEach(n=>send(0x80,n,0)),t+length-performance.now())};
 });
 await page.goto(base+"/cadence.html");await page.locator("#connect").click();await page.waitForFunction(()=>document.body.dataset.link==="connected");
 const send=(...d)=>page.evaluate(d=>window.send(...d),d);
 return {page,errors,send,text:s=>page.locator(s).innerText(),
  chord:async(...n)=>{for(const x of n)await send(0x90,x,80);await send(0xb0,67,127);await send(0xb0,67,0)},
  release:async(...n)=>{for(const x of n)await send(0x80,x,0)},
  shot:async s=>{if(shots)await page.screenshot({path:shots+"/r-"+name+"-"+s+".png"})},
  end:async()=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,name+" déborde");assert.deepEqual(errors,[]);await page.close();console.log(name,"OK")}};
}
async function slow(name,viewport){
 const t=await open(name,viewport);
 await t.shot("comprendre");
 await t.page.locator('[data-mode=place]').click();assert.equal(await t.page.locator(".key[data-state=missing]").count(),5,"modèle affiché");
 // L'accord juste reste affiché après le relâchement, avec l'accord suivant en pointillé, jusqu'à la prochaine touche.
 const keys=s=>t.page.locator(".key"+s).evaluateAll(l=>l.map(k=>+k.dataset.midi).sort((a,b)=>a-b).join());
 await t.chord(38,53,57,60,64);await t.release(38,53,57,60,64);assert.equal(await t.text("#symbol"),"G9");assert.equal(await keys("[data-state=correct]"),"38,53,57,60,64");
 assert.ok(await t.page.locator(".key[data-next=true]").count()>0);assert.ok(await t.page.locator(".key[data-state=missing]").count()>0);assert.equal(await t.text(".board-note"),"Dm9, que tu viens de jouer. En pointillé : G9.");await t.shot("garde-poser");
 await t.send(0x90,43,80);assert.equal(await keys(':not([data-state=""])'),"43");assert.equal(await t.text(".board-note"),"");await t.release(43);
 await t.page.locator('[data-mode=travel]').click();assert.equal(await t.page.locator(".key[data-state=missing]").count(),0,"sans modèle");
 assert.equal(await t.text("#symbol"),"Dm9");
 for(const c of [[38,53,57,60,64],[43,53,57,59,62],[36,52,55,59,62]]){await t.chord(...c);assert.equal(await t.text("#feedback"),"Juste.");await t.release(...c)}
 assert.equal(await t.text("#symbol"),"Cm9","le I devient le II suivant");
 assert.equal(await keys(':not([data-state=""])'),"36,52,55,59,62","dernier accord encore affiché");await t.shot("garde-voyager");
 assert.equal(await t.page.locator('#wheel [data-key=C]').getAttribute("data-s"),"once");
 await t.chord(36,52,58,62);assert.match(await t.text("#feedback"),/Il manque E♭ \(♭3\)\. En trop : E \(3\)/);assert.equal(await t.text("#played"),"Tu joues C9 sans quinte.");await t.shot("voyager");await t.release(36,52,58,62);assert.equal(await keys("[data-state=extra]"),"52","faute encore visible");
 assert.equal(await t.page.locator('#wheel [data-key="B♭"]').getAttribute("data-s"),"weak");
 await t.chord(36,51,55,58);assert.match(await t.text("#feedback"),/^Juste\. Tu joues Cm7\. Pour l’enrichir : D \(9\)\.$/);await t.shot("tolerance");await t.release(36,51,55,58);
 assert.equal(await t.text("#symbol"),"F9");
 assert.equal(await t.page.locator(".key.white").count(),22,"trois octaves");
 await t.page.locator("#help").click();assert.equal(await t.text("#helpTitle"),"Voyager");assert.equal(await t.page.locator("#helpTabs button").count(),5);await t.shot("aide");
 await t.send(0xb0,67,127);await t.send(0xb0,67,0);assert.equal(await t.page.locator("#helpBox").isVisible(),false,"la pédale ferme l'aide");
 await t.page.locator('[data-mode=groove]').click();await t.shot("rythme");
 await t.page.locator('[data-t=minor]').click();await t.page.locator('[data-mode=learn]').click();await t.shot("mineur-comprendre");await t.page.locator('[data-mode=travel]').click();
 assert.equal(await t.text("#symbol"),"Dm7♭5");
 for(const c of [[38,53,56,60,62],[43,53,56,59,62],[36,51,55,57,62]]){await t.chord(...c);assert.equal(await t.text("#feedback"),"Juste.");await t.release(...c)}
 assert.equal(await t.text("#symbol"),"Cm7♭5");assert.equal(await t.page.locator('#wheel [data-key=Cm]').getAttribute("data-s"),"once");
 await t.chord(36,51,55,58);assert.equal(await t.text("#played"),"Tu joues Cm7.");await t.shot("mineur-erreur");await t.release(36,51,55,58);
 await t.end();
}
async function groove(){
 const t=await open("groove",{width:1280,height:720}),{page}=t;
 await page.locator('[data-mode=groove]').click();
 await page.locator("#output").selectOption("midi");await page.locator("#calOpen").click();await page.locator("#calStart").click();
 // Le faux musicien joue avec ce qu'il entend : LAG après l'envoi.
 await page.waitForFunction(()=>window.sent.filter(m=>m[0][0]===0x99).length>0);
 await page.evaluate(lag=>{const first=window.sent.find(m=>m[0][0]===0x99)[1];for(let i=4;i<12;i++)playAt(first+i*750+lag+(i%2?6:-6),[60],150)},LAG);
 await page.waitForFunction(()=>/Retard :/.test(document.getElementById("calResult").textContent),null,{timeout:15000});
 const measured=Number(/Retard : (\d+)/.exec(await t.text("#calResult"))[1]);assert.ok(Math.abs(measured-LAG)<=25,"retard mesuré : "+measured);
 await t.shot("calage");await page.locator("#calClose").click();
 await page.locator("#tempo").evaluate(e=>{e.value=200;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))});
 await page.evaluate(()=>{window.sent.length=0});await t.send(0xb0,67,127);await t.send(0xb0,67,0);
 await page.waitForFunction(()=>window.sent.some(m=>m[0][0]===0x99),null,{timeout:5000});
 await page.evaluate(lag=>{
  const first=window.sent.find(m=>m[0][0]===0x99)[1],beat=300,C=[[38,53,57,60,64],[43,53,57,59,62],[36,52,55,59,62],[36,51,55,58,62],[41,51,55,57,60],[34,50,53,57],[34,49,53,56,60],[39,49,53,55,58],[32,48,51,54]];
  let bar=1;C.forEach((c,i)=>{playAt(first+bar*4*beat+lag,c,700);bar+=i%3===2?2:1});
 },LAG);
 await page.waitForFunction(()=>document.querySelectorAll("#steps .done").length===1);await t.shot("en-jeu");
 await page.waitForFunction(()=>!document.getElementById("report").hidden,null,{timeout:25000});
 assert.match(await t.text("#report"),/8 accords justes sur 9 à 200/);assert.match(await t.text("#report"),/A♭maj9, tu as joué A♭7\. Il manque G \(7\) ou F \(6\)\. En trop : G♭ \(♭7\)/);assert.match(await t.text("#report"),/1 accord joué sans toutes les couleurs/);assert.equal(await page.locator('#wheel [data-key=C]').getAttribute("data-s"),"once");assert.match(await t.text("#report"),/bien sur le temps/);
 assert.equal(await page.locator('#wheel [data-key="B♭"]').getAttribute("data-s"),"new","comptée dans l'étape plus simple");
 assert.equal(await page.evaluate(()=>window.sent.filter(m=>m[0][0]===0x91).length),0,"pas de basse quand l'élève la joue");
 await t.shot("bilan");await t.end();
}
async function audio(){ // la sortie son démarre et s'arrête sans erreur, basse comprise
 const t=await open("audio",{width:1280,height:720}),{page}=t;
 await page.locator("#level").selectOption("rootless");await page.locator("#hear").click();await page.locator('[data-mode=groove]').click();await page.locator("#go").click();
 await page.waitForFunction(()=>document.querySelector("#beats .on"));await page.waitForTimeout(1500);assert.equal(await t.text("#go"),"Arrêter");
 await page.locator("#go").click();assert.equal(await t.text("#go"),"Démarrer");await t.end();
}
try{await Promise.all([slow("paysage",{width:1280,height:720}),slow("portrait",{width:800,height:1200}),slow("telephone",{width:375,height:812}),groove(),audio()])}finally{await browser.close()}
