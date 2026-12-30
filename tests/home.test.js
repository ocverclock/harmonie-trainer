import test from "node:test";
import assert from "node:assert/strict";
import {homeData} from "../src/home-data.js";
import {exportAll,restoreAll,readBackup} from "../src/backup.js";
import {createRouteStore} from "../src/route-store.js";
import {createGridStore} from "../src/grid-store.js";
import {PROGRESSIONS} from "../src/progressions.js";
const memory=(start={})=>{const m=new Map(Object.entries(start));return {map:m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
const step=(d,id)=>d.steps.find(s=>s.id===id);

test("accueil : premier passage, sans rien écrire",()=>{
 const m=memory(),d=homeData(m);assert.equal(d.fresh,true);assert.equal(d.resume,null);assert.equal(d.review,null);assert.equal(d.hasData,false);assert.equal(m.map.size,0);
 assert.equal(d.steps.length,7);assert.match(step(d,"guide").href,/niveau=guide&ton=majeur&mode=learn/);
});
test("accueil : reprise, étape en cours, révisions du jour",()=>{
 const m=memory(),r=createRouteStore(m);r.set("settings",{level:"nine",key:"F",mode:"travel"});
 for(const k of ["C","F","B♭","E♭","A♭"])r.record("nine",k,true,{day:"2026-01-01"});r.record("nine","C",true,{day:"2026-01-02"});r.record("nine","G",false);r.record("nine","D",true,{day:"2026-01-03"});
 let d=homeData(m,"2026-01-03");
 assert.equal(d.fresh,false);assert.equal(d.resume.title,"Voyager");assert.match(d.resume.detail,/majeur, avec la neuvième$/);
 assert.deepEqual([step(d,"nine").done,step(d,"nine").started,step(d,"nine").here],[1,6,true]);assert.equal(step(d,"guide").skip,true);assert.equal(step(d,"rootless").skip,false);
 assert.deepEqual(d.review.weak,["G"]);assert.deepEqual(d.review.confirm,["F","B♭","E♭","A♭"],"D réussie aujourd'hui attend demain");assert.match(d.review.href,/ordre=review/);
 assert.equal(d.next.id,"minor");
 r.set("settings",{key:"Cm",mode:"groove",tempo:120});d=homeData(m);assert.equal(step(d,"minor").here,true);assert.match(d.resume.detail,/mineur, avec ♭9 et 9, à 120/);
});
test("accueil : progressions et grilles personnelles séparées",()=>{
 const m=memory(),g=createGridStore(m);g.open(PROGRESSIONS[0]);g.grid.clean=true;g.open(PROGRESSIONS[1]);g.settings={mode:"loop"};g.save();
 const d=homeData(m);assert.deepEqual([step(d,"progressions").done,step(d,"progressions").started,step(d,"grids").total],[1,2,4]);
 assert.match(step(d,"progressions").href,/sujet=chaine/);assert.equal(d.resume.title,PROGRESSIONS[1].title);assert.equal(step(d,"progressions").here,true);
});
test("données abîmées : l'accueil s'affiche quand même",()=>{
 for(const bad of ["oups","null","[]",'{"cells":5,"settings":{"level":"x","key":7},"grids":[null,{"bars":3}],"at":9}'])assert.equal(homeData(memory({"harmonie-route-v1":bad,"harmonie-grids-v1":bad,"harmonie-last-v1":bad})).steps.length,7,bad);
});
test("sauvegarde : aller-retour, fusion sans perte",()=>{
 const a=memory({"harmonie-sessions-v2":'[{"score":80,"at":"2026-01-01"}]',cinqcases:'{"x":1}'}),ra=createRouteStore(a);ra.set("settings",{level:"four",key:"G"});ra.record("four","G",true,{day:"2026-01-01",tempo:140});ra.record("four","D",true,{day:"2026-01-01"});
 const ga=createGridStore(a);ga.add({name:"Mon blues",key:"F",bars:[[{p:5,s:"7"}]]});
 const file=exportAll(a),b=memory();restoreAll(b,file);
 for(const [k,v] of a.map)assert.deepEqual(JSON.parse(b.getItem(k)).cells??JSON.parse(b.getItem(k)).grids??JSON.parse(b.getItem(k)),JSON.parse(v).cells??JSON.parse(v).grids??JSON.parse(v),k);
 const c=memory({cinqcases:'{"x":2}'}),rc=createRouteStore(c);rc.set("settings",{level:"nine"});rc.record("four","G",true,{day:"2026-01-02",tempo:100});rc.record("four","A",false);
 const report=restoreAll(c,file),after=createRouteStore(c);
 assert.equal(after.status("four","G").state,"done","deux jours réunis");assert.equal(after.status("four","G").tempo,140);assert.equal(after.status("four","A").state,"weak");assert.equal(after.settings.level,"nine");assert.equal(c.getItem("cinqcases"),'{"x":2}');
 assert.deepEqual(report,{keys:1,grids:1,events:0});assert.equal(restoreAll(c,file).grids,0,"deux fois le même fichier");
});
test("sauvegarde : anciens formats acceptés, fichiers étrangers refusés sans rien changer",()=>{
 const g=createGridStore(memory());assert.ok(readBackup(g.export())["harmonie-grids-v1"]);
 const m=memory();for(const bad of ["","{}","[1]",'{"format":"autre"}'])assert.throws(()=>restoreAll(m,bad),/sauvegarde/);
 assert.throws(()=>restoreAll(m,JSON.stringify({format:"harmonie-sauvegarde",version:1,data:{"harmonie-progress-v2":"{}","harmonie-route-v1":"{}"}})));assert.equal(m.map.size,0);
 restoreAll(m,JSON.stringify({format:"harmonie-sauvegarde",version:1,data:{"harmonie-sessions-v2":'[{"score":"<img src=x>"}]',"autre-cle":"1","harmonie-route-v1":'{"cells":{"<b>|C":{"last":"ok"}},"settings":{"tempo":"<b>"}}'}}));
 assert.equal(m.getItem("harmonie-sessions-v2"),"[]");assert.equal(m.getItem("autre-cle"),null);assert.deepEqual(JSON.parse(m.getItem("harmonie-route-v1")).cells,{});assert.deepEqual(JSON.parse(m.getItem("harmonie-route-v1")).settings,{});
});
