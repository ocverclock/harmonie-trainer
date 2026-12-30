import {midiSession,linkText} from "./midi-session.js?v=2";
import {createPedalPanel} from "./pedal-panel.js?v=2";
import {createKeyboard,keep,withNext} from "./live-keyboard.js?v=4";
import {SUFFIXES,noteInKey,pitchOf,describePlayed} from "./chord-name.js?v=3";
import {PROGRESSIONS,GROUPS} from "./progressions.js?v=2";
import {roleOf} from "./chord-role.js";
import {familyChord,gradeVoicing,nameOn,leadVoices,isMinor,keysOf,toMajor,toMinor} from "./voicing-families.js?v=4";
import {createRouteStore,visited} from "./route-store.js?v=2";
import {createGridStore,expandGrid,writeChord,readings,keyFrom} from "./grid-store.js?v=3";
import {swingTimeline,createAudioSink,createMidiSink,createPlayer} from "./backing.js?v=3";
import {judgeWindow} from "./timing.js?v=2";
import {createCalibration} from "./calibration.js";
import {entryOf} from "./prof-text.js";
import {createProf} from "./prof.js";
import {GRID_HELP,GRID_TABS as MODES,createHelp} from "./route-help.js?v=4";

const $=id=>document.getElementById(id);
const MOVES={same:["même tonalité",0],tone:["descendre d’un ton",-2],fourth:["monter d’une quarte",5],half:["monter d’un demi-ton",1]};
const COMMON=["maj7","6","7","m7","m7♭5","°7","m6","7♭9","7sus4"];
const label=s=>s===""?"majeur (triade)":s==="m"?"mineur (triade)":s;
const storage=(()=>{try{localStorage.length;return localStorage}catch{return {getItem:()=>null,setItem(){}}}})();
const route=createRouteStore(storage),store=createGridStore(storage); // le calage et la sortie son sont communs avec la page II–V–I
const S={mode:"learn",topic:PROGRESSIONS[0].id,move:"same",tours:"0",bass:"band",check:true,example:false,half:false,...store.settings};
if(!MODES.some(m=>m[0]===S.mode))S.mode="learn";if(!PROGRESSIONS.some(p=>p.id===S.topic))S.topic=PROGRESSIONS[0].id;if(!MOVES[S.move])S.move="same";
const output=()=>route.settings.output==="midi"?"midi":"audio";
const session=midiSession(),player=createPlayer(),audio=createAudioSink(),midiOut=createMidiSink(()=>session.output());
const sink=()=>output()==="midi"?midiOut:audio,volume=()=>Number(route.settings.volume)||.8;
const cal=createCalibration({session,player,store:route,sink,output,onChange:()=>render()}),help=createHelp({tabs:MODES,help:GRID_HELP,onGo:id=>setMode(id)});
const set=values=>{Object.assign(S,values);store.settings={...S};store.save()};

let key=store.grid.key,items=[],examples=[],roles=[],at=0,checked=null,praise="",recent=[],marks={};
let cursor={bar:0,slot:0},last=null,run=null,report=null,error="",notice="";
let kept=null; // dernier accord validé ou écrit, affiché jusqu'à la prochaine touche
const touched=new Set(),notes=()=>[...new Set([...session.held,...touched])].sort((a,b)=>a-b);
const rootless=()=>S.bass==="band";
// Prof : chaque accord vérifié est gardé, pour être copié vers Claude.
const place=()=>"Grille « "+store.grid.name+" ». Onglet "+MODES.find(m=>m[0]===S.mode)[1]+(S.mode==="loop"?", tempo "+store.grid.tempo:"");
const barsText=(bars,list)=>bars.map((bar,b)=>bar.length?bar.map((_,slot)=>list.find(x=>x.cells.includes(b+"."+slot))?.chord.symbol).join(" "):"%").join(" | ");
const roleLines=(list,why)=>list.flatMap((x,i)=>why[i]?.role?["- "+x.chord.symbol+" : "+why[i].role+". "+why[i].why]:[]);
const prof=createProf({button:$("ask"),onOpen(){if(run)finish(run);if(timer){silence();render()}},context(){
 if(S.mode==="learn"){const {p,before,after}=lesson;return {title:"Progression « "+p.title+" », en "+p.key+". Onglet Découvrir.",entries:[],about:[p.idea,"Version que je connais : "+barsText(p.before,before.items)+".","Version nouvelle : "+barsText(p.after,after.items)+".",...roleLines(after.items,after.roles)]}}
 return {title:place()+".",span:items.length,about:items.length?["Mesures, en "+key+" : "+barsText(store.grid.bars,items)+".",rootless()?"L’accompagnement joue la basse : ma fondamentale est facultative.":"Je joue la basse.",...roleLines(items,roles).filter((x,i,a)=>a.indexOf(x)===i)]:["Elle est encore vide."]};
}});
const said=(chord,list)=>describePlayed(list,chord.key,{root:chord.rootPc,bass:chord.rootless?chord.rootPc:null});

function derive(){items=expandGrid(store.grid,{key,rootless:rootless()});examples=leadVoices(items.map(i=>i.chord));roles=rolesOf(items)}
function rolesOf(list){const chords=list.map(i=>i.chord),round=[...chords,...chords.slice(0,2)];return chords.map((_,i)=>roleOf(round,i))} // la grille tourne : le dernier accord mène au premier
function load(){derive();at=0;checked=null;kept=null;marks={};touched.clear();recent=[]}
function restart(){player.stop();silence();run=null;report=null;error="";praise="";last=null;keyboard.reset();load();render()}
function setMode(mode){set({mode});key=store.grid.key;cursor={bar:store.grid.bars.length,slot:0};notice="";restart()}
const mark=(item,state)=>item.cells.forEach(c=>{marks[c]=state});

// ---- Écrire
function write(chord,options=[]){
 const from={...cursor};cursor=writeChord(store.grid,cursor,{p:chord.p,s:chord.s},S.half);store.touch();
 last={from,options};notice=store.save()?"":"Enregistrement impossible sur cet appareil.";touched.clear();recent=[];load();render();
}
function reread(chord){ // corrige l'accord qui vient d'être écrit, sans bouger le curseur
 const {bar,slot}=last.from;const midis=kept?.midis;store.grid.bars[bar][slot]={p:chord.p,s:chord.s};store.touch();store.save();load();if(midis)keepWritten(midis,chord);render();
}
function keepWritten(midis,option){
 const chord=option&&familyChord(option.p,option.s,store.grid.key);
 kept={midis,marks:name(chord,midis.map(n=>[n,"held"])),caption:chord?chord.symbol+", que tu viens d’écrire.":"Accord non reconnu, que tu viens de jouer."};
}
function writePlayed(list){
 const options=readings(list,store.grid.key);
 if(options.length){write(options[0],options);keepWritten(list,options[0]);render()}else{keepWritten(list,null);notice="Accord non reconnu. Joue au moins fondamentale, tierce et septième, ou choisis-le à l’écran.";last=null;render()}
}

// ---- Découvrir : la version connue, puis la nouvelle, accord par accord
let lesson=null,shownAt={side:"after",i:0},timer=0;
const topic=()=>PROGRESSIONS.find(p=>p.id===S.topic);
function openLesson(id){
 silence();set({topic:id});const p=topic(),side=bars=>{const items=expandGrid({bars,key:p.key});return {items,voices:leadVoices(items.map(i=>i.chord)),roles:rolesOf(items)}};
 lesson={p,before:side(p.before),after:side(p.after)};
 const i=Math.max(0,lesson.after.items.findIndex((x,n)=>lesson.after.roles[n].role&&x.chord.symbol!==lesson.before.items[n]?.chord.symbol));shownAt={side:"after",i};
}
function silence(){if(timer){clearTimeout(timer);timer=0;audio.stop()}}
async function hear(side){
 const same=timer&&shownAt.side===side;silence();if(same)return render();
 const mine=timer=setTimeout(()=>{},0),{items,voices}=lesson[side];try{await audio.prepare()}catch{timer=0;return}
 if(timer!==mine)return;audio.volume(volume());
 const start=performance.now()+120,beat=430;let t=0;const times=items.map(x=>{const from=t;t+=x.beats*beat;return from});
 items.forEach((x,i)=>audio.chord(voices[i].midis,start+times[i],x.beats*beat+60));
 const step=i=>{if(i===items.length){timer=0;return render()}shownAt={side,i};render();timer=setTimeout(()=>step(i+1),start+(times[i+1]??t)-performance.now())};
 step(0);
}
async function ring(midis){try{await audio.prepare();audio.volume(volume());audio.chord(midis,performance.now()+40,1500)}catch{}}
function practise(mode){const p=topic();store.open(p);if(mode==="slow")set({example:true});setMode(mode)}
function paintLesson(){
 const {p}=lesson,strip=side=>{
  const box=el("div","",{className:"strip"}),{items}=lesson[side];
  box.append(...p[side].map((bar,b)=>{const d=el("div","",{className:"bar"});
   d.append(...(bar.length?bar:[null]).map((c,slot)=>{
    const n=items.findIndex(x=>x.cells.includes(b+"."+slot)),x=items[n],node=el("button","",{type:"button",className:bar.length>1?"half":"",onclick(){silence();shownAt={side,i:n};render();ring(lesson[side].voices[n].midis)}});
    node.append(el("b",c?x.chord.symbol:"%"),el("span",c?x.chord.roman:""));if(shownAt.side===side&&shownAt.i===n)node.setAttribute("aria-current","true");return node}));return d}));
  const part=el("section","",{className:"side"});part.append(el("h3",side==="before"?"Ce que tu connais":p.whole?"La version enrichie":"La nouveauté"),button(side==="before"?"hearBefore":"hearAfter",timer&&shownAt.side===side?"Arrêter":"Écouter",()=>hear(side)),box);return part;
 };
 const now=lesson[shownAt.side],x=now.items[shownAt.i].chord,r=now.roles[shownAt.i],line=el("p","",{id:"lessonWhy"});
 line.append(el("b",x.symbol),el("span",(r.role?" · "+r.role+".":" · "+x.roman+".")+(r.why?" "+r.why:"")));
 const said=(title,text)=>{const d=el("p","");d.append(el("b",title),el("span",text));return d};
 $("lesson").replaceChildren(el("p",p.idea,{id:"idea"}),strip("before"),strip("after"),line,
  row(button("toSlow","Jouer à mon rythme",()=>practise("slow"),"main"),button("toLoop","En boucle avec l’accompagnement",()=>practise("loop"))),said("À écouter : ",p.listen),said("Où la trouver : ",p.where));
}
function paintLessonKeys(){
 const now=lesson[shownAt.side],v=now.voices[shownAt.i],{like,role}=now.roles[shownAt.i],ref=like&&familyChord(like.p,like.s,v.chord.key),pcs=ref?new Set([ref.rootPc,...ref.tones.filter(t=>["3","♭3","5","♭7","6","♭9"].includes(t.degree)&&(ref.need.includes(t)||t.degree==="5")).map(t=>t.pc)]):new Set();
 const marks=name(v.chord,v.midis.map(n=>[n,pcs.has(n%12)?"correct":"held"]));for(const m of marks.values())m.badge="";
 keyboard.show(marks,v.chord.symbol+(ref?". En vert : les notes de "+ref.symbol+".":role?", "+role+".":"."));
}

// ---- À ton rythme
function advance(){
 const done=items[at],{chord,tip}=checked,just={marks:keep(name(chord,[...checked.marks])),caption:chord.symbol+", que tu viens de jouer."};mark(done,checked.ok&&marks[done.cells[0]]!=="bad"?"ok":"bad");praise=(chord.symbol+" juste. "+tip).trim();checked=null;touched.clear();recent=[];
 if(at<items.length-1){at++;kept=just;return}
 const wrong=Object.values(marks).includes("bad");if(!wrong&&store.grid.from){store.grid.clean=true;store.save()}key=keyFrom(key,MOVES[S.move][1]);load();
 praise=(wrong?"Tour terminé":"Tour sans faute")+(S.move==="same"?".":", on continue en "+key+".");kept=just;
}
function act(list){
 if(S.mode==="write")return list.length?writePlayed(list):undefined;
 if(!items.length)return;
 if(!list.length){if(checked?.ok)advance();else if(checked){checked=null;touched.clear();recent=[]}return render()}
 if(checked?.ok){if(checked.notes.join()===list.join())return;const same=[...touched];advance();same.forEach(n=>touched.add(n))}
 const chord=items[at].chord;praise="";kept=null;
 checked={...gradeVoicing(chord,list,{relaxed:true}),notes:list,chord};prof.add(entryOf(chord,list,{ok:checked.ok,message:checked.message,where:place()}));if(!checked.ok)mark(items[at],"bad");
 render();
}
session.subscribe({
 onNotes(list,added,time,fresh){
  if(cal.active){if(added)cal.hit(time);return}
  if(run){if(S.check)run.history.push({t:time-run.start-run.offset,notes:list,added:fresh});return paintKeys()}
  if(added){recent=notes();praise="";notice="";kept=null;if(checked&&!checked.ok)checked=null}
  if(!list.length&&checked?.ok)advance();
  render();
 },
 onPedal(){
  if(help.closed()||prof.closed()||cal.active||run)return;
  if(S.mode==="learn")return practise("slow");
  if(S.mode==="loop")return void toggleLoop();
  act(notes());
 },
 onChange(){render()}
});

// ---- En boucle
async function toggleLoop(){
 if(run)return finish(run);
 if(!items.length)return;
 if(output()==="midi"&&session.link!=="connected"){error="Connecte le piano pour utiliser ses sons.";return render()}
 error="";report=null;kept=null;
 const beats=store.grid.bars.length*4,tempo=store.grid.tempo,tours=Number(S.tours)||Math.ceil(45*tempo/beats),list=[];let k=key; // « sans fin » : 45 minutes préparées
 for(let c=0;c<tours;c++){expandGrid(store.grid,{key:k,rootless:rootless()}).forEach((item,i)=>list.push({...item,tour:c,first:i===0}));k=keyFrom(k,MOVES[S.move][1])}
 const line=swingTimeline(list,{tempo,bass:rootless()}),offset=route.timing[output()]?.offset||0;
 const mine=run={line,offset,start:Infinity,history:[],done:0,judged:[],home:key,now:-1,beat:-1,tour:0,beats,tempo};marks={};
 try{sink().volume(volume());const start=await player.play(sink(),line,{tail:offset+250,onTick:tick,onEnd:()=>finish(mine)});if(run===mine)run.start=start}
 catch{player.stop();run=null;error=output()==="midi"?"Le piano n’a pas de sortie MIDI utilisable. Choisis l’autre son.":"Le son n’a pas pu démarrer. Réessaie."}
 render();
}
function tick(elapsed){
 if(!run)return;
 const {line:{beat,chords}}=run,heard=elapsed-run.offset;let dirty=false;
 while(run.done<chords.length&&heard>chords[run.done].end-beat/2+120){
  const c=chords[run.done++];if(!S.check)continue;
  const r=judgeWindow(run.history,c.t-beat/2,c.end-beat/2,n=>gradeVoicing(c.chord,n,{relaxed:true}));
  run.history=run.history.filter(h=>h.t>=c.end-beat/2);
  if(r.played){run.judged.push({...r,chord:c.chord,bar:c.bar,tour:c.tour});prof.add(entryOf(c.chord,r.notes,{ok:r.ok,message:r.message,late:route.timing[output()]?r.at-c.t:null,where:place()}));if(c.tour===run.tour)mark(c,r.ok?"ok":"bad")}
  else run.judged.push({played:false,tour:c.tour});
  dirty=true;
 }
 const now=chords.findIndex(c=>heard<c.end),b=Math.floor(heard/beat);
 if(b!==run.beat){run.beat=b;[...$("beats")?.children||[]].forEach((d,i)=>d.classList.toggle("on",b>=0&&b%4===i));dirty=true}
 if(now!==-1&&now!==run.now){
  const c=chords[now];if(c.tour!==run.tour){run.tour=c.tour;marks={}}
  if(c.chord.key!==key){key=c.chord.key;derive()}
  run.now=now;dirty=true;
 }
 if(dirty)paintLoop();
}
function finish(mine){
 if(run!==mine)return;
 player.stop();run=null;if(key!==mine.home){key=mine.home;marks={};load()}
 const played=mine.judged.filter(j=>j.played),good=played.filter(j=>j.ok).length,weak=new Map(),size=items.length;
 for(const j of played){const id=(j.bar+1)+"|"+j.chord.suffix,w=weak.get(id)||{total:0,bad:0};w.total++;if(!j.ok){w.bad++;w.last=j}weak.set(id,w)}
 const tours=[...Array(mine.tour+1).keys()].filter(t=>{const l=mine.judged.filter(j=>j.tour===t);return l.length===size&&l.every(j=>j.ok)}).length;
 const record=tours>0&&mine.tempo>store.grid.best;if(record)store.grid.best=mine.tempo;if(tours>0){store.grid.clean=true;store.save()}
 report=S.check?{played:played.length,good,tours,record,tempo:mine.tempo,weak:[...weak.values()].filter(w=>w.bad).sort((a,b)=>b.bad-a.bad).slice(0,6)}:null;
 render();
}

// ---- Affichage
const keyboard=createKeyboard($("keyboard"),{base:[36,72],captioned:true,onKey(n){
 if(run||S.mode==="loop"||S.mode==="learn")return;
 if(touched.has(n))touched.delete(n);else{touched.add(n);praise="";notice="";kept=null;if(checked&&!checked.ok)checked=null}
 recent=notes();render();
}});
const panel=createPedalPanel($("pedal"),session,{showConnect:false,offlineHint:"Sans piano : touche les notes à l’écran, puis le bouton.",
 onAction:()=>act(checked?[]:notes().length?notes():recent)});
const el=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text,...props});
function name(chord,list){
 const names=new Map((chord?.tones||[]).map(t=>[t.pc,t])),k=chord?.key||store.grid.key;
 return new Map(list.map(([n,state])=>{const t=names.get(n%12);return [n,{state,name:t?t.name:chord?nameOn(chord,n):noteInKey(n,k),degree:t?t.degree:""}]}));
}
function paintKeys(){
 if(S.mode==="learn")return paintLessonKeys();
 const chord=run?run.line.chords[Math.max(0,run.now)].chord:S.mode==="write"?null:checked?.chord||items[at]?.chord,held=notes();
 if(checked)return keyboard.show(name(chord,[...checked.marks]));
 const e=S.example&&chord&&S.mode!=="write"&&(kept||!held.length)?examples.find(x=>x.chord.symbol===chord.symbol):null,model=name(chord,(e?.midis||[]).map(n=>[n,"missing"]));
 if(kept)return keyboard.show(withNext(kept.marks,model),kept.caption+(e?" En pointillé : "+chord.symbol+".":""));
 keyboard.show(e?model:name(chord,held.map(n=>[n,"held"])));
}
function paintBars(current){
 const grid=store.grid,shift=pitchOf(key)-pitchOf(grid.key),writing=S.mode==="write",host=$("bars");
 const cell=(chord,b,slot,half)=>{
  const id=b+"."+slot,button=el("button","",{type:"button",className:half?"half":""}),c=chord&&(items.find(x=>x.cells.includes(id))?.chord||familyChord(chord.p+shift,chord.s,key));
  button.append(el("b",c?c.symbol:"%"),el("span",c?c.roman:""));button.dataset.s=marks[id]||"";
  button.setAttribute("aria-label","Mesure "+(b+1)+(half?", accord "+(slot+1):"")+" : "+(c?c.symbol:"répète l’accord précédent"));
  if(writing?cursor.bar===b&&cursor.slot===slot:current===id)button.setAttribute("aria-current","true");
  button.onclick=()=>{
   if(run)return;
   kept=null;if(writing){cursor={bar:b,slot};last=null;notice=""}
   else if(S.mode==="slow"){const i=items.findIndex(x=>x.cells.includes(id));if(i>=0){at=i;checked=null;praise="";touched.clear();recent=[]}}
   render();
  };
  return button;
 };
 const nodes=grid.bars.map((bar,b)=>{const d=el("div","",{className:"bar"});d.append(...(bar.length>1?bar.map((c,i)=>cell(c,b,i,true)):[cell(bar[0],b,0,false)]));return d});
 if(writing&&grid.bars.length<64){const d=el("div","",{className:"bar"}),b=el("button","+",{type:"button"});b.setAttribute("aria-label","Nouvelle mesure");if(cursor.bar>=grid.bars.length)b.setAttribute("aria-current","true");b.onclick=()=>{kept=null;cursor={bar:grid.bars.length,slot:0};last=null;render()};d.append(b);nodes.push(d)}
 const top=host.scrollTop;host.replaceChildren(...nodes);host.scrollTop=top;
 const now=host.querySelector("[aria-current]"); // défilement limité à la grille, la page ne bouge pas
 if(now){const a=now.getBoundingClientRect(),h=host.getBoundingClientRect();if(a.bottom>h.bottom)host.scrollTop+=a.bottom-h.bottom+(run?a.height:0);else if(a.top<h.top)host.scrollTop-=h.top-a.top}
}
function paintChord(chord,next,role=""){
 $("symbol").textContent=chord?chord.symbol:"…";
 $("roman").textContent=chord?[chord.roman+" en "+chord.key,role,next?"ensuite "+next.symbol:""].filter(Boolean).join(" · "):"";
}
function paintLoop(){
 const {chords}=run.line,n=Math.max(0,run.now),c=chords[n],bar=Math.max(0,Math.floor((run.beat-4)/4))%store.grid.bars.length,half=run.beat>=4&&run.beat%4>=2&&store.grid.bars[bar].length>1?1:0;
 paintBars(bar+"."+half);paintChord(c.chord,chords[n+1]?.chord,roles[n%items.length]?.role);$("why").textContent="";
 const j=run.judged.at(-1),bad=run.beat>=4&&j?.played&&!j.ok;
 $("tones").replaceChildren();$("played").textContent=bad?said(j.chord,j.notes).replace("Tu joues","Tu as joué"):"";
 $("feedback").dataset.ok=!bad;$("feedback").textContent=run.beat<4?"Décompte…":bad?j.chord.symbol+" : "+j.message:"";
 paintKeys();
}
const options=(select,list,value)=>{select.replaceChildren(...list.map(([v,t])=>new Option(t,v)));select.value=value};
function field(text,node){const l=el("label",text);l.append(node);return l}
const select=(id,list,value,change)=>{const s=el("select","",{id});options(s,list,value);s.onchange=()=>change(s.value);return s};
const button=(id,text,click,className="")=>el("button",text,{id,type:"button",onclick:click,className});
const row=(...nodes)=>{const d=el("div","",{className:"line"});d.append(...nodes);return d};
const check=(id,text,name)=>field(text,el("input","",{id,type:"checkbox",checked:!!S[name],onchange(e){set({[name]:e.target.checked});render()}}));
const more=(title,...nodes)=>{const d=el("details","",{open:!!S.more});d.append(el("summary",title,{onclick:()=>set({more:!d.open})}),...nodes);return d};
let picked={p:null,s:"maj7"};
function writeOptions(){
 const grid=store.grid,minor=isMinor(grid.key),there=grid.bars[cursor.bar]?.[cursor.slot],chosen=there||{p:picked.p??pitchOf(grid.key),s:picked.s};
 const relabel=k=>{grid.key=key=k;store.save();load();render()};
 const name=el("input","",{id:"name",type:"text",value:grid.name,maxLength:40,onchange(e){grid.name=e.target.value.trim()||"Sans nom";store.save();render()}});
 const root=select("root",[...Array(12).keys()].map(p=>[p,noteInKey(p,grid.key)]),chosen.p,()=>{picked={p:Number(root.value),s:type.value}});
 const type=select("type",[...COMMON,...SUFFIXES.filter(s=>!COMMON.includes(s))].map(s=>[s,label(s)]),chosen.s,()=>{picked={p:Number(root.value),s:type.value}});
 return [field("Nom",name),
  field("Tonalité",row(select("key",keysOf(minor).map(k=>[k,k]),grid.key,relabel),select("keyMode",[["major","majeur"],["minor","mineur"]],minor?"minor":"major",v=>relabel((v==="minor"?toMinor:toMajor)(grid.key))))),
  field("Durée",select("half",[["0","1 mesure"],["1","½ mesure"]],S.half?"1":"0",v=>set({half:v==="1"}))),
  el("hr",""),el("p","Sans jouer : choisis l’accord."),row(root,type),button("put","Écrire l’accord",()=>write({p:Number(root.value),s:type.value})),
  row(button("repeat","Répéter (%)",()=>{if(!cursor.bar)return;grid.bars[cursor.bar]=[];store.touch();cursor={bar:cursor.bar+1,slot:0};last=null;store.save();load();render()}),
   button("drop","Supprimer la mesure",()=>{if(cursor.bar<grid.bars.length)grid.bars.splice(cursor.bar,1);else grid.bars.pop();while(grid.bars.length&&!grid.bars[0].length)grid.bars.shift();cursor={bar:Math.min(cursor.bar,grid.bars.length),slot:0};last=null;store.touch();store.save();load();render()})),
  more("Gérer les grilles",row(button("new","Nouvelle grille",()=>{store.add({name:"Nouvelle grille",key:grid.key,tempo:100,bars:[]});setMode("write")}),button("copy","Dupliquer",()=>{store.add({...grid,from:undefined,name:(grid.name+" (copie)").slice(0,40)});setMode("write")})),
  row(button("remove","Supprimer la grille",()=>{if(confirm("Supprimer « "+grid.name+" » ?")){store.remove();setMode("write")}})),
  row(button("export","Exporter",()=>{const a=el("a","",{href:URL.createObjectURL(new Blob([store.export()],{type:"application/json"})),download:"mes-grilles.json"});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}),
   button("import","Importer",()=>{const f=el("input","",{type:"file",accept:".json,application/json"});f.onchange=async()=>{const r=store.import(await f.files[0].text());if(r.added)setMode("write");notice=r.added?r.added+" grille(s) ajoutée(s).":r.found?"Ces grilles sont déjà là.":"Aucune grille lisible dans ce fichier.";render()};f.click()})))];
}
function playOptions(){
 const grid=store.grid,minor=isMinor(grid.key),t=route.timing[output()];
 const shared=[field("Tonalité",select("key",keysOf(minor).map(k=>[k,k]),key,k=>{key=k;restart()})),
  field("À chaque tour",select("move",Object.entries(MOVES).map(([id,[text]])=>[id,text]),S.move,v=>set({move:v}))),
  field("Basse",select("bass",[["band","accompagnement"],["me","je la joue"]],S.bass,v=>{set({bass:v});restart()})),check("example","Montrer un exemple","example")];
 if(S.mode==="slow")return shared;
 const beats=el("div","",{id:"beats"});beats.append(...[0,1,2,3].map(()=>el("i","")));
 const go=button("go",run?"Arrêter":"Démarrer",toggleLoop,"main");go.disabled=!items.length;
 if(run)return [beats,go,el("p",S.check?"Joue chaque accord pendant sa durée.":"Improvise, rien n’est vérifié.")];
 const adjust=[el("p",t?"Retard calé : "+t.offset+" ms (± "+t.spread+").":"Retard pas encore calé pour cette sortie.",{className:t?"":"warn"}),button("calOpen",t?"Refaire le calage":"Caler le retard",()=>{player.stop();cal.open()})];
 const value=el("b",String(grid.tempo)),range=(id,min,max,step,v,input,change)=>el("input","",{id,type:"range",min,max,step,value:v,oninput:input,onchange:change});
 const tempo=field("Tempo",range("tempo",50,220,5,grid.tempo,e=>{value.textContent=e.target.value},e=>{grid.tempo=Number(e.target.value);store.save()}));tempo.append(value);
 return [beats,go,el("p","Ou appuie sur la pédale de gauche."),tempo,...shared.slice(0,2),shared[3],...(t?[]:adjust),more("Autres réglages",field("Tours",select("tours",[["0","sans fin"],["1","1"],["2","2"],["4","4"]],S.tours,v=>set({tours:v}))),shared[2],check("check","Vérifier mes accords","check"),
  field("Son",select("output",[["audio","tablette ou audio Bluetooth"],["midi","sons du piano"]],output(),v=>{route.set("settings",{output:v});error="";render()})),
  field("Volume",range("volume",.1,1,.1,volume(),e=>{route.set("settings",{volume:Number(e.target.value)});sink().volume(volume())})),
  ...(t?adjust:[]))];
}
function paintReport(){
 const many=report.played>1?"s":"",box=$("report"),ul=el("ul","");
 ul.append(...report.weak.map(w=>{const li=el("li","");li.append(el("b","Mesure "+(w.last.bar+1)+", "+w.last.chord.symbol+(S.move==="same"?"":" en "+w.last.chord.key)),el("span"," : raté "+w.bad+" fois sur "+w.total+". "+said(w.last.chord,w.last.notes).replace("Tu joues","Tu as joué")+". "+w.last.message));return li}));
 box.replaceChildren(el("h2",report.played?report.good+" accord"+(report.good>1?"s":"")+" juste"+(report.good>1?"s":"")+" sur "+report.played+" joué"+many+" à "+report.tempo:"Aucun accord joué"),
  el("p",[report.tours?report.tours+(report.tours>1?" tours complets":" tour complet")+" sans faute.":"",report.record?"Nouveau record : "+report.tempo+".":"",report.weak.length?"À revoir :":""].filter(Boolean).join(" ")),ul);
}
let drawn="";
function paintTopics(){
 const pick=$("topic"),seen=p=>{const g=store.grids.find(g=>g.from===p.id);return g?.best?" ✓ "+g.best:g?.clean?" ✓":""},i=PROGRESSIONS.indexOf(topic());
 pick.replaceChildren(...GROUPS.map(g=>{const box=el("optgroup","");box.label=g.name;box.append(...g.items.map(p=>new Option((PROGRESSIONS.indexOf(p)+1)+". "+p.title+seen(p),p.id)));return box}));
 pick.value=S.topic;$("topicBack").disabled=i===0;$("topicNext").disabled=i===PROGRESSIONS.length-1;
}
const turn=step=>{openLesson(PROGRESSIONS[PROGRESSIONS.indexOf(topic())+step].id);keyboard.reset();render()};
function render(){
 const grid=store.grid,writing=S.mode==="write",learn=S.mode==="learn";if(learn&&lesson?.p.id!==S.topic)openLesson(S.topic);
 document.body.dataset.link=session.link;$("connectText").textContent=linkText(session);
 $("modes").replaceChildren(...MODES.map(([id,t])=>{const b=button("",t,()=>setMode(id));b.dataset.mode=id;b.setAttribute("aria-pressed",S.mode===id);return b}));
 $("goal").firstElementChild.textContent=GRID_HELP[S.mode].line;
 options($("grid"),store.grids.map((g,i)=>[i,g.name]),store.at);$("grid").disabled=!!run;
 $("grid").hidden=$("info").hidden=$("bars").hidden=learn;$("topicBox").hidden=$("lesson").hidden=!learn;$("explain").hidden=learn||writing||!!run||!grid.from;document.body.dataset.mode=S.mode;
 $("info").textContent=(grid.bars.length>1?grid.bars.length+" mesures":grid.bars.length+" mesure")+(grid.best?" · sans faute à "+grid.best:"");
 // Ne pas reconstruire un champ que l'on est en train de modifier.
 const view=[S.mode,!!run,store.at].join();
 if(view!==drawn||!$("options").contains(document.activeElement)||!["text","range"].includes(document.activeElement.type))$("options").replaceChildren(...(drawn=view,writing?writeOptions():playOptions()),...(error?[el("p",error,{className:"warn"})]:[]));
 $("options").hidden=learn;$("pedal").hidden=learn||S.mode==="loop";$("report").hidden=!report||!!run;$("play").hidden=learn||!!report&&!run;$("readings").replaceChildren();
 if(learn){paintTopics();paintLesson();return paintKeys()}
 if(run)return paintLoop();
 const feedback=$("feedback");delete feedback.dataset.ok;feedback.textContent="";$("played").textContent=$("why").textContent="";$("tones").replaceChildren();
 let now="",action="Valider",disabled=!checked&&!notes().length&&!recent.length;
 if(writing){
  paintBars();const list=notes(),read=list.length?readings(list,grid.key):[],shown=read[0]||(last&&grid.bars[last.from.bar]?.[last.from.slot])||grid.bars[cursor.bar]?.[cursor.slot];
  const cell=last&&!list.length?last.from:cursor,n=list.length?-1:items.findIndex(x=>x.cells.includes(cell.bar+"."+cell.slot));
  paintChord(shown&&(items[n]?.chord||familyChord(shown.p,shown.s,grid.key)),null,roles[n]?.role);$("why").textContent=roles[n]?.why||"";
  if(!shown)$("roman").textContent=list.length?"Accord non reconnu":"Mesure "+(cursor.bar+1)+" à écrire";
  feedback.textContent=notice||(last&&!list.length?"Écrit mesure "+(last.from.bar+1)+".":"");
  if(last&&!list.length&&last.options.length>1){
   $("readings").append(el("span","Ces notes se lisent aussi :"),...last.options.filter(o=>o.p!==shown.p||o.s!==shown.s).map(o=>button("",familyChord(o.p,o.s,grid.key).symbol+(o.rootless?" sans fondamentale":""),()=>reread(o))));
  }
  now=list.length?"Garde l’accord et appuie à gauche pour l’écrire.":"Joue l’accord de la mesure "+(cursor.bar+1)+".";action="Écrire l’accord joué";
 }else if(S.mode==="slow"){
  const item=items[at];paintBars(item?.cells[0]);paintChord(item?.chord,items[at+1]?.chord,roles[at]?.role);if(!checked)$("why").textContent=roles[at]?.why||"";
  if(!item){feedback.textContent="Cette grille est vide. Ouvre « Écrire ».";disabled=true}
  else if(checked){
   $("tones").replaceChildren(...checked.chord.need.map(t=>{const li=el("li","");li.append(el("b",t.name),el("span",t.degree+(t.or?" ou "+t.or[0].degree:"")));return li}));
   $("played").textContent=checked.ok?"":said(checked.chord,checked.notes)+".";feedback.dataset.ok=checked.ok;feedback.textContent=checked.ok?("Juste. "+checked.tip).trim():checked.message;
   now=checked.ok?"Relâche les touches pour continuer.":"Corrige l’accord, puis appuie de nouveau.";action=checked.ok?"Continuer":"Réessayer";
  }else{if(praise)feedback.dataset.ok=true;feedback.textContent=praise;now=notes().length?"Garde l’accord et appuie à gauche pour valider.":"Joue "+item.chord.symbol+(rootless()?", avec ou sans fondamentale.":".")}
 }else{paintBars();if(report)paintReport();else{paintChord(items[0]?.chord,items[1]?.chord,roles[0]?.role);feedback.textContent=items.length?"":"Cette grille est vide. Ouvre « Écrire »."}}
 panel.show({now,action,disabled});paintKeys();
}
$("grid").onchange=e=>{store.pick(Number(e.target.value));setMode(S.mode)};
$("topic").onchange=e=>{openLesson(e.target.value);keyboard.reset();render()};$("topicBack").onclick=()=>turn(-1);$("topicNext").onclick=()=>turn(1);
$("explain").onclick=()=>{set({topic:store.grid.from});setMode("learn")};
$("connect").onclick=()=>session.connect();
$("help").onclick=()=>{if(run)finish(run);help.show(S.mode)};
document.addEventListener("visibilitychange",()=>{if(!document.hidden)return;if(run)finish(run);if(timer){silence();render()}});
addEventListener("resize",()=>{run?paintLoop():render()});
// Liens de l'accueil : ?mode=learn&sujet=triton, ou ?mode=loop&mienne=1 pour une grille personnelle.
const asked=new URLSearchParams(location.search);
if(asked.size){
 if(MODES.some(m=>m[0]===asked.get("mode")))S.mode=asked.get("mode");
 if(PROGRESSIONS.some(p=>p.id===asked.get("sujet")))S.topic=asked.get("sujet");
 if(asked.get("mienne")&&store.grid.from){const i=store.grids.findIndex(g=>!g.from);if(i>=0)store.pick(i)}
 history.replaceState(null,"",location.pathname);
}
visited(storage,"grilles");setMode(S.mode);
