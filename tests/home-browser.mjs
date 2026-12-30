// Accueil : premier passage, reprise, révision, sauvegarde puis restauration sur un appareil vide.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
const base=process.env.BASE||"http://127.0.0.1:8765",shots=process.env.SHOTS;
const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
async function run(name,viewport){
 const errors=[],open=async()=>{const page=await(await browser.newContext({viewport,acceptDownloads:true})).newPage();page.on("pageerror",e=>errors.push(e.message));await page.goto(base+"/");return page};
 const shot=async(page,s)=>{if(shots)await page.screenshot({path:shots+"/a-"+name+"-"+s+".png",fullPage:true})};
 const page=await open(),text=s=>page.locator(s).innerText();
 await shot(page,"debut");assert.equal(await page.locator("#start a").count(),3);assert.equal(await page.locator("#resume").count(),0);
 await page.locator("#start a").nth(1).click();await page.waitForURL(/cadence\.html$/);assert.equal(await page.locator("#level").inputValue(),"four");assert.equal(await page.locator("[data-mode=learn]").getAttribute("aria-pressed"),"true");
 // Un suivi de plusieurs jours : C et F à confirmer, G à revoir.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem("harmonie-route-v1")),ok={last:"ok",days:["2026-01-01"],tempo:0};s.cells={"nine|C":ok,"nine|F":ok,"nine|B♭":ok,"nine|E♭":ok,"nine|A♭":ok,"nine|D♭":{last:"ok",days:["2026-01-01","2026-01-02"],tempo:120},"nine|G":{last:"fail",days:[],tempo:0}};s.settings={...s.settings,level:"nine",mode:"travel"};localStorage.setItem("harmonie-route-v1",JSON.stringify(s))});
 await page.goto(base+"/");await shot(page,"reprise");
 assert.equal(await text("#resume h1"),"Voyager");assert.match(await text("#review"),/6 tonalités/);assert.match(await text("#review"),/À revoir\s: G\./);assert.match(await text(".hub-tip"),/II–V–I mineur/);
 assert.equal(await page.locator('[data-step=nine]').getAttribute("aria-current"),"step");assert.match(await text('[data-step=nine]'),/1 \/ 12 acquises, 5 en cours/);
 await page.locator("#review a").click();await page.waitForURL(/cadence\.html$/);assert.equal(await page.locator("#order").inputValue(),"review");assert.equal(await text("#roman"),"IIm9 en G","la plus fragile d'abord");
 await page.goto(base+"/");await page.locator("[data-step=progressions]").click();await page.waitForURL(/grilles\.html$/);assert.equal(await page.locator("#topic").inputValue(),"secondaire");await page.locator("#topicNext").click();
 await page.locator("header a").click();assert.equal(await text("#resume h1"),"Les dominantes en chaîne");
 await page.locator("#resume a").click();await page.waitForURL(/grilles\.html$/);assert.equal(await page.locator("#topic").inputValue(),"chaine");
 await page.goto(base+"/");await page.locator("[data-step=minor]").click();await page.waitForURL(/cadence\.html$/);assert.equal(await page.locator("[data-t=minor]").getAttribute("aria-pressed"),"true");assert.notEqual(await page.locator("#order").count()&&await page.locator("#order").inputValue(),"review","l'ordre normal revient");
 await page.goto(base+"/");
 const [download]=await Promise.all([page.waitForEvent("download"),page.locator("#saveAll").click()]),path=await download.path();
 assert.match(download.suggestedFilename(),/^harmonie-sauvegarde-\d{4}-\d\d-\d\d\.json$/);assert.match(await text("#backup"),/Dernière sauvegarde\s: aujourd’hui/);
 const other=await open();await other.locator("#restoreFile").setInputFiles({name:"s.json",mimeType:"application/json",buffer:await readFile(path)});
 await other.locator("#backupNotice").waitFor();assert.match(await other.locator("#backupNotice").innerText(),/7 tonalité\(s\)/);assert.match(await other.locator("[data-step=nine]").innerText(),/1 \/ 12/);
 await other.locator("#restoreFile").setInputFiles({name:"x.json",mimeType:"application/json",buffer:Buffer.from("{}")});await other.waitForFunction(()=>/impossible/.test(document.getElementById("backupNotice")?.textContent||""));
 await other.locator("#openChords").click();assert.equal(await other.locator("#constructionSettings").count(),1);assert.equal(await other.evaluate(()=>document.body.classList.contains("hub")),false);
 await other.getByRole("button",{name:"Accueil",exact:true}).click();assert.equal(await other.locator(".hub-route li").count(),7);
 for(const p of [page,other])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0,name+" déborde");
 assert.deepEqual(errors,[]);console.log(name,"OK");
}
try{await Promise.all([run("portrait",{width:800,height:1130}),run("paysage",{width:1280,height:720}),run("telephone",{width:375,height:812})])}finally{await browser.close()}
