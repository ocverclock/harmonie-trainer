// Ce que l'accueil doit savoir : où l'élève en est, quoi réviser, où il s'était arrêté.
import {createRouteStore,localDay} from "./route-store.js?v=2";
import {LEVELS,FIFTHS,keysOf,isMinor,levelOf} from "./voicing-families.js?v=4";
import {PROGRESSIONS} from "./progressions.js?v=2";
import {ROUTE_TABS,GRID_TABS} from "./route-help.js?v=4";
const read=(storage,key)=>{try{const v=JSON.parse(storage.getItem(key)||"null");return v&&typeof v==="object"?v:null}catch{return null}};
const tab=(tabs,id)=>tabs.find(t=>t[0]===id)||tabs[0];
const link=(page,values)=>"./"+page+".html?"+new URLSearchParams(values);
const TEXT={guide:"Deux notes à droite, la fondamentale à gauche. On entend déjà l’harmonie.",four:"On ajoute la quinte. La main droite bouge à peine d’un accord à l’autre.",nine:"La couleur du jazz : la neuvième ouvre chaque accord sans rien durcir.",rootless:"La basse passe à l’accompagnement, ta main droite se libère."};

export function homeData(storage,day=localDay()){
 const raw=read(storage,"harmonie-route-v1"),route=createRouteStore({getItem:k=>storage.getItem(k),setItem(){}}),own=read(storage,"harmonie-grids-v1");
 const grids=(Array.isArray(own?.grids)?own.grids:[]).filter(g=>g&&typeof g==="object"&&Array.isArray(g.bars)),grid=grids[own?.at];
 const s=route.settings,level=levelOf(s.level??"nine").id,key=keysOf(isMinor(String(s.key))).includes(s.key)?s.key:"C",minor=isMinor(key),cells=Object.keys(raw?.cells||{}).length;
 const lessons=grids.filter(g=>PROGRESSIONS.some(p=>p.id===g.from)),known=new Set(lessons.filter(g=>g.clean||g.best).map(g=>g.from));
 const last=read(storage,"harmonie-last-v1")?.page||(own?"grilles":raw?"cadence":null);
 const fresh=!cells&&!last&&!read(storage,"harmonie-progress-v2");

 // La route. En mineur, une tonalité compte à son meilleur état, toutes mains droites confondues.
 const count=(levels,keys)=>{const best=keys.map(k=>Math.min(...levels.map(l=>["done","once","weak","new"].indexOf(route.status(l,k).state))));return {done:best.filter(x=>x===0).length,started:best.filter(x=>x<2).length}};
 const steps=[];
 const add=(id,title,text,progress,total,href,extra={})=>steps.push({id,title,text,...progress,total,href,unit:"tonalités",...extra});
 for(const id of ["guide","four","nine"])add(id,levelOf(id).major.label,TEXT[id],count([id],FIFTHS),12,p=>link("cadence",{niveau:id,ton:"majeur",mode:p.started?"travel":"learn"}));
 add("minor","Le II–V–I mineur","Une quinte abaissée sur le II, une ♭9 sur le V : la même route, plus sombre.",count(LEVELS.map(l=>l.id),keysOf(true)),12,p=>link("cadence",{ton:"mineur",mode:p.started?"travel":"learn"}));
 add("rootless",levelOf("rootless").major.label,TEXT.rootless,count(["rootless"],FIFTHS),12,p=>link("cadence",{niveau:"rootless",ton:"majeur",mode:p.started?"travel":"learn"}));
 const topic=PROGRESSIONS.find(p=>!known.has(p.id))||PROGRESSIONS[0];
 add("progressions","Les progressions","Dominantes secondaires, backdoor, triton… une idée à la fois.",{done:known.size,started:new Set(lessons.map(g=>g.from)).size},PROGRESSIONS.length,()=>link("grilles",{mode:"learn",sujet:topic.id}),{unit:"progressions"});
 const mine=grids.filter(g=>!lessons.includes(g)),songs=mine.length||4;
 add("grids","Tes grilles","Blues, anatole et tes propres morceaux, en boucle avec l’accompagnement.",{done:mine.filter(g=>g.best).length,started:0},songs,()=>link("grilles",{mode:"loop",mienne:1}),{unit:"grilles"});

 const setting=read(storage,"harmonie-grids-v1")?.settings||{},gridMode=tab(GRID_TABS,setting.mode);
 let here=null,resume=null;
 if(last==="cadence"){
  here=minor?"minor":level;const mode=tab(ROUTE_TABS,s.mode);
  resume={href:"./cadence.html",title:mode[1],detail:"II–V–I "+(minor?"mineur":"majeur")+", "+levelOf(level)[minor?"minor":"major"].label.toLowerCase()+(mode[0]==="groove"?", à "+(Number(s.tempo)||90):mode[0]==="travel"?"":", en "+key)};
 }else if(last==="grilles"){
  const p=PROGRESSIONS.find(x=>x.id===setting.topic)||PROGRESSIONS[0],learning=gridMode[0]==="learn";
  here=learning||PROGRESSIONS.some(x=>x.id===grid?.from)?"progressions":"grids";
  resume={href:"./grilles.html",title:learning?p.title:String(grid?.name||"Ta grille"),detail:learning?"Progression "+(PROGRESSIONS.indexOf(p)+1)+" sur "+PROGRESSIONS.length:gridMode[1]};
 }else if(last==="piano")resume={href:"./piano.html",title:"Piano en direct",detail:"II–V–I guidé et jeu libre"};
 const order=["guide","four","nine","rootless"];
 for(const x of steps){
  x.href=x.href(x);x.here=x.id===here;
  x.skip=!x.started&&order.includes(x.id)&&order.slice(order.indexOf(x.id)+1).some(id=>steps.find(y=>y.id===id).started>0);
 }
 const now=steps.findIndex(x=>x.here),next=now>=0&&steps[now].unit==="tonalités"&&steps[now].started>=6?steps.slice(now+1).find(x=>!x.started):null;
 // Une tonalité réussie un autre jour devient acquise aujourd'hui : c'est le meilleur moment pour la rejouer.
 const due=route.due(level,keysOf(minor),day),weak=due.filter(k=>route.status(level,k).state==="weak");
 return {fresh,resume,steps,next,ready:next?steps[now].started:0,review:due.length?{weak,confirm:due.filter(k=>!weak.includes(k)),detail:"II–V–I, "+levelOf(level)[minor?"minor":"major"].label.toLowerCase(),href:link("cadence",{niveau:level,ton:minor?"mineur":"majeur",mode:"travel",ordre:"review"})}:null,hasData:!!cells||grids.length>0||!fresh};
}
