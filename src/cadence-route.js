import {midiSession,linkText} from "./midi-session.js?v=2";
import {createPedalPanel} from "./pedal-panel.js?v=2";
import {createKeyboard} from "./live-keyboard.js?v=3";
import {noteInKey,describePlayed} from "./chord-name.js?v=2";
import {LEVELS,levelOf,chordAt,gradeVoicing,creditedLevel,exampleCadence,keySeries,keysOf,isMinor,toMajor,toMinor} from "./voicing-families.js?v=2";
import {createRouteStore} from "./route-store.js";
import {buildTimeline,countInTimeline,createAudioSink,createMidiSink,createPlayer} from "./backing.js?v=2";
import {HELP} from "./route-help.js";
import {measureOffset,judgeWindow} from "./timing.js?v=2";

const $=id=>document.getElementById(id);
const MODES=[["learn","Comprendre"],["place","Poser"],["link","Enchaîner"],["travel","Voyager"],["groove","Jouer en rythme"]];
const ORDERS={chain:"le I devient le II",fifths:"cycle des quintes",shuffle:"au hasard",weak:"mes points faibles"};
const store=createRouteStore((()=>{try{localStorage.length;return localStorage}catch{return {getItem:()=>null,setItem(){}}}})());
const S={level:"nine",key:"C",mode:"learn",order:"chain",count:3,tempo:90,output:"audio",volume:.8,faster:false,...store.settings};
S.level=levelOf(S.level).id;if(!keysOf(isMinor(S.key)).includes(S.key))S.key="C";if(!ORDERS[S.order])S.order="chain";if(!MODES.some(m=>m[0]===S.mode))S.mode="learn";
const set=values=>{Object.assign(S,values);store.set("settings",values)};

const session=midiSession(),player=createPlayer(),audio=createAudioSink(),midiOut=createMidiSink(()=>session.output());
const sink=()=>S.output==="midi"?midiOut:audio;
const timingOf=()=>store.timing[S.output];
let series=[S.key],at=0,step=0,results=[null,null,null],checked=null,clean=true,given=[],credit="",streak=0,praise="",recent=[];
const touched=new Set();
let run=null,report=null,cal=null,error="";
const spoken=k=>k.replace(/m$/,"")+(isMinor(k)?" mineur":" majeur");
const playedText=(chord,list)=>describePlayed(list,chord.key,{root:chord.rootPc,bass:chord.rootless?chord.rootPc:null});
const notes=()=>[...new Set([...session.held,...touched])].sort((a,b)=>a-b);
const key=()=>series[at],current=()=>chordAt(S.level,key(),step);

function restart(){
 keyboard.reset();
 player.stop();run=null;report=null;error="";
 series=S.mode==="travel"||S.mode==="groove"?keySeries(S.order,S.count,S.key,{weakness:k=>store.weakness(S.level,k)}):[S.key];
 at=0;cadence();render();
}
function cadence(){step=0;results=[null,null,null];checked=null;clean=true;given=[];touched.clear();recent=[]}

function creditCadence(k,three,extra){
 const id=creditedLevel(S.level,k,three);if(id)store.record(id,k,true,extra);
 if(id!==S.level)credit=id?" Comptée dans « "+levelOf(id)[isMinor(k)?"minor":"major"].label+" ».":" Pour colorer la roue, ajoute les couleurs conseillées.";
}
// ---- À ton rythme : la pédale valide, le relâchement avance.
function advance(){
 const ok=checked.chord.symbol;given[step]=checked.notes;checked=null;touched.clear();recent=[];
 if(step<2){step++;praise=ok+" juste.";return}
 credit="";
 if(S.mode!=="place"){if(clean)creditCadence(key(),given);else store.record(S.level,key(),false);streak=clean?streak+1:0;store.best(streak)}
 const done=key(),faultless=clean;
 if(at<series.length-1){at++;cadence();praise=done+" "+(faultless?"sans faute":"terminé")+"."+credit+" Maintenant "+key()+"."}
 else{
  cadence();
  if(S.mode==="travel"){series=keySeries(S.order,S.count,S.order==="chain"||S.order==="fifths"?done:S.key,{weakness:k=>store.weakness(S.level,k)});if(series.length>1&&series[0]===done)series=[...series.slice(1),series[0]];at=0}
  praise=(faultless?"Cadence sans faute":"Cadence terminée")+(S.mode==="travel"?". On continue en "+key()+".":", on recommence.")+credit;
 }
}
function act(list){
 if(!list.length){if(checked?.ok)advance();else if(checked){checked=null;touched.clear();recent=[]}return render()}
 if(checked?.ok){if(checked.notes.join()===list.join())return;const keep=[...touched];advance();keep.forEach(n=>touched.add(n))}
 const chord=current();praise="";
 checked={...gradeVoicing(chord,list),notes:list,chord};
 if(checked.ok){if(results[step]===null)results[step]=true}else{results[step]=false;clean=false;if(S.mode!=="place")store.record(S.level,key(),false)}
 render();
}
session.subscribe({
 onNotes(list,added,time,fresh){
  if(cal){if(added)calHit(time);return}
  if(run){run.history.push({t:time-run.start-run.offset,notes:list,added:fresh});return paintKeys()}
  if(added){recent=notes();praise="";if(checked&&!checked.ok)checked=null}
  if(!list.length&&checked?.ok)advance();
  render();
 },
 onPedal(){
  if($("helpBox").open)return $("helpBox").close();
  if(cal||run)return;
  if(S.mode==="groove")return void startGroove();
  if(S.mode==="learn")return setMode("place");
  act(notes());
 },
 onChange(){render()}
});

// ---- En rythme : chaque accord est lu dans sa mesure, sans pédale.
async function startGroove(){
 if(player.playing){player.stop();run=null;return render()}
 if(session.link!=="connected"){error="Connecte le piano pour jouer en rythme.";return render()}
 error="";report=null;results=[null,null,null];
 series=keySeries(S.order,S.count,S.key,{weakness:k=>store.weakness(S.level,k)});
 const line=buildTimeline({keys:series,level:S.level,tempo:S.tempo,bass:levelOf(S.level).bass!=="toi"}),offset=timingOf()?.offset||0;
 const mine=run={line,offset,start:Infinity,history:[],done:0,now:-1,marks:[],beat:-1};
 try{
  const start=await player.play(sink(),line,{tail:offset+250,onTick:tick,onEnd:()=>finishGroove(mine)});
  if(run===mine)run.start=start;
 }catch(e){player.stop();run=null;error=S.output==="midi"?"Le piano n’a pas de sortie MIDI utilisable. Choisis l’autre sortie.":"Le son n’a pas pu démarrer. Réessaie."}
 render();
}
function tick(elapsed){
 if(!run)return;
 const heard=elapsed-run.offset,{beat,chords}=run.line; // l'affichage suit ce que l'oreille entend
 while(run.done<chords.length&&heard>chords[run.done].end-beat/2+120){
  const c=chords[run.done],r=judgeWindow(run.history,c.t-beat/2,c.end-beat/2,n=>gradeVoicing(c.chord,n,{relaxed:true}));
  run.marks.push({...r,chord:c.chord,late:r.played?r.at-c.t:null});run.done++;
  if(c.chord.index===2){
   const three=run.marks.slice(-3),ok=three.every(m=>m.ok);
   if(ok)creditCadence(c.chord.key,three.map(m=>m.notes),{tempo:S.tempo});else store.record(S.level,c.chord.key,false);streak=ok?streak+1:0;store.best(streak);renderWheel();
  }
  run.now=-2;
 }
 const now=chords.findIndex(c=>heard<c.end),b=Math.floor(heard/beat);
 if(b!==run.beat){run.beat=b;[...$("beats").children].forEach((d,i)=>d.classList.toggle("on",b>=0&&b%4===i))}
 if(now!==run.now&&now!==-1){run.now=now;paintGroove()}
}
function finishGroove(mine){
 if(run!==mine)return;
 const byKey=series.map((k,i)=>({key:k,marks:run.marks.slice(i*3,i*3+3)})),late=run.marks.filter(m=>m.ok).map(m=>m.late).sort((a,b)=>a-b);
 report={byKey,good:run.marks.filter(m=>m.ok).length,total:run.marks.length,simple:run.marks.filter(m=>m.ok&&m.aim.length).length,late:late.length?Math.round(late[late.length>>1]):null,tempo:S.tempo};
 run=null;
 if(S.faster&&report.good===report.total)set({tempo:Math.min(200,S.tempo+5)});
 render();
}

// ---- Calage du retard
function openCal(){player.stop();run=null;cal={hits:[],line:null,start:Infinity};$("calResult").textContent=session.link==="connected"?"":"Connecte d’abord le piano.";$("calStart").disabled=session.link!=="connected";$("calStart").textContent="Lancer les clics";calDots();$("calibration").showModal()}
function calDots(){$("calDots").innerHTML=Array.from({length:12},(_,i)=>"<i"+(i<4?' style="opacity:.5"':"")+"></i>").join("")}
async function startCal(){
 const line=countInTimeline(80);cal={hits:[],line,start:Infinity};calDots();$("calStart").disabled=true;$("calResult").textContent="Écoute les 4 premiers clics…";
 try{
  cal.start=await player.play(sink(),line,{tail:700,onEnd:endCal,onTick(now){
   const n=Math.floor(now/line.beat);$("calDots").children[n]?.classList.add("on");if(n===4&&cal&&!cal.hits.length)$("calResult").textContent="À toi : une note par clic."}});
 }catch{player.stop();$("calResult").textContent="Cette sortie ne répond pas.";$("calStart").disabled=false}
}
function calHit(time){if(cal.line)cal.hits.push(time-cal.start)}
function endCal(){
 if(!cal?.line)return;
 const r=measureOffset(cal.line.clicks,cal.hits,cal.line.beat);cal.line=null;
 $("calStart").disabled=false;$("calStart").textContent="Refaire";
 if(!r.ok){$("calResult").textContent="Seulement "+r.count+" notes reconnues sur 8. Refais un essai, une note par clic.";return}
 const word={steady:"très régulier",fair:"assez régulier",unstable:"irrégulier"}[r.quality];
 $("calResult").textContent="Retard : "+r.offset+" ms, "+word+" (± "+r.spread+" ms)."+(r.quality==="unstable"?" Refais un essai : s’il reste irrégulier, change de sortie.":" C’est enregistré.");
 if(r.quality!=="unstable")store.set("timing",{[S.output]:{offset:r.offset,spread:r.spread}});
 render();
}
$("calStart").onclick=startCal;// L'événement « close » arrive en différé : ne rien arrêter si le jeu a déjà repris.
function closeCal(){if(!cal)return;cal=null;player.stop();render()}
$("calClose").onclick=()=>{$("calibration").close();closeCal()};
$("calibration").addEventListener("close",closeCal);

// ---- Affichage
const keyboard=createKeyboard($("keyboard"),{base:[36,72],onKey(n){
 if(run||S.mode==="learn"||S.mode==="groove")return;
 if(touched.has(n))touched.delete(n);else{touched.add(n);praise="";if(checked&&!checked.ok)checked=null}
 recent=notes();render();
}});
const panel=createPedalPanel($("pedal"),session,{showConnect:false,offlineHint:"Sans piano : touche les notes à l’écran, puis Valider.",
 onAction:()=>S.mode==="learn"?setMode("place"):act(checked?[]:notes().length?notes():recent)});
const list=(host,items)=>host.replaceChildren(...items.map(([top,bottom,cls="",now=false])=>{
 const li=document.createElement("li"),b=document.createElement("b"),s=document.createElement("span");
 b.textContent=top;s.textContent=bottom;li.className=cls;if(now)li.setAttribute("aria-current","step");li.append(b,s);return li;
}));
function setMode(mode){set({mode});restart()}
function markNotes(chord,midis,state){
 const names=new Map(chord.tones.map(t=>[t.pc,t]));
 return new Map([...midis].map(m=>{const [n,s]=Array.isArray(m)?m:[m,state],t=names.get(n%12);return [n,{state:s,name:t?t.name:noteInKey(n,chord.key),degree:t?t.degree:""}]}));
}
let lessonStep=0,lessonTimer=0;
function paintKeys(){
 if(run){const c=run.line.chords[Math.max(0,run.now)]||run.line.chords[0];return keyboard.show(markNotes(c.chord,session.held,"held"))}
 if(S.mode==="learn"){const e=exampleCadence(S.level,S.key)[lessonStep];return keyboard.show(markNotes(e.chord,e.midis,"correct"))}
 if(checked)return keyboard.show(markNotes(checked.chord,checked.marks));
 const played=notes();
 if(!played.length&&S.mode==="place"){const e=exampleCadence(S.level,key())[step];return keyboard.show(markNotes(e.chord,e.midis,"missing"))}
 keyboard.show(markNotes(current(),played,"held"));
}
const ring=(r,a)=>[(110+r*Math.sin(a)).toFixed(1),(110-r*Math.cos(a)).toFixed(1)];
function renderWheel(){
 const active=run?run.line.chords[Math.max(0,run.now)]?.chord.key:S.mode==="travel"?key():S.key;
 let done=0;
 $("wheel").innerHTML='<svg viewBox="0 0 220 220" role="group" aria-label="Les 12 tonalités">'+keysOf(isMinor(S.key)).map((k,i)=>{
  const a=(i-.5)*Math.PI/6,b=(i+.5)*Math.PI/6,m=i*Math.PI/6,{state,tempo}=store.status(S.level,k);if(state==="done")done++;
  const [x,y]=ring(81,m),word={new:"pas encore jouée",once:"réussie une fois",done:"acquise",weak:"à revoir"}[state];
  return '<g data-key="'+k+'" data-s="'+state+'" role="button" tabindex="0" aria-pressed="'+(k===active)+'" aria-label="'+spoken(k)+", "+word+'"><path d="M'+ring(106,a)+'A106 106 0 0 1 '+ring(106,b)+'L'+ring(56,b)+'A56 56 0 0 0 '+ring(56,a)+'Z"/><text x="'+x+'" y="'+(Number(y)+(state==="new"?5:1))+'">'+k+'</text>'+(state==="new"?"":'<text class="mark" x="'+x+'" y="'+(Number(y)+14)+'">'+(tempo||{once:"✓",done:"✓✓",weak:"×"}[state])+'</text>')+'</g>';
 }).join("")+'<text class="center" x="110" y="112">'+done+'/12</text><text class="sub" x="110" y="130">acquises</text></svg>';
 const chosen=$("wheel").querySelector("[aria-pressed=true]");chosen?.parentNode.append(chosen); // contour entier au premier plan
 $("wheel").querySelectorAll("g").forEach(g=>{const pick=()=>{set({key:g.dataset.key});restart()};g.onclick=pick;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick()}}});
 $("wheelNote").textContent="Acquise : sans faute deux jours différents."+(store.streak?" Série : "+streak+", record "+store.streak+".":"");
}
function paintStage(chord,items){
 $("symbol").textContent=chord.symbol;$("roman").textContent=chord.roman+" en "+chord.key;list($("steps"),items);
}
function paintGroove(){
 const {chords}=run.line,n=Math.max(0,run.now),c=chords[n],base=n-c.chord.index;
 const counting=run.beat<4;
 paintStage(c.chord,[...[0,1,2].map(i=>{const m=run.marks[base+i];return [chords[base+i].chord.symbol,chords[base+i].chord.roman,m?(m.ok?"done":"bad"):"",base+i===n]}),...(chords[base+3]?[[chords[base+3].chord.symbol,"ensuite, en "+chords[base+3].chord.key,"next"]]:[])]);
 $("roman").textContent=c.chord.roman+" en "+c.chord.key+(chords[n+1]?" · ensuite "+chords[n+1].chord.symbol:"");
 list($("tones"),[]);const last=run.marks.at(-1);
 const wrong=!counting&&last&&!last.ok;$("played").textContent=wrong&&last.played?playedText(last.chord,last.notes).replace("Tu joues","Tu as joué"):"";
 $("feedback").textContent=counting?"Décompte…":wrong?last.chord.symbol+" : "+last.message:"";
 $("feedback").dataset.ok=!(last&&!last.ok);
 renderWheel();paintKeys();
}
const LESSON={major:{
 guide:["Deux notes suffisent","La tierce et la septième disent tout : majeur, mineur ou dominante. En passant de II à V, une note reste et l’autre descend d’un demi-ton. La main gauche ne joue que la fondamentale."],
 four:["Trois notes à droite, presque sans bouger","Tu ajoutes la quinte. Cherche les notes communes : d’un accord au suivant, la main droite ne bouge que d’un ou deux doigts."],
 nine:["La neuvième ouvre l’accord","À gauche la fondamentale, à droite 3, 7 et 9, avec la quinte si tu veux. Écoute le chemin : la neuvième du II devient la treizième possible du V."],
 rootless:["La basse n’est plus à toi","C’est ta main droite de l’étape précédente, sans la fondamentale : le bassiste la joue. Sur le V, la treizième remplace la quinte. En jeu lent, imagine la basse ; en rythme, elle est là."]
},minor:{
 guide:["Même chemin, autre arrivée","De II à V, une note reste et l’autre descend d’un demi-ton, comme en majeur. Puis les deux descendent d’un ton vers le I : tierce mineure et sixte. La septième, majeure ou mineure, est acceptée aussi."],
 four:["La quinte abaissée annonce le mineur","Sur le II, c’est la quinte diminuée qui fait la différence avec un m7 de majeur. Sur le I, tu peux jouer la sixte ou la septième."],
 nine:["Une note fait tout le voyage","La quinte diminuée du II reste en place et devient la ♭9 du V, puis descend d’un demi-ton sur la quinte du I. Sur le II, on double la fondamentale plutôt que d’ajouter une neuvième."],
 rootless:["♭9 et ♭13 : la tension du V mineur","La basse n’est plus à toi. Sur le V, la ♭13 remplace la quinte et devient la tierce du I. Sur le II, garder la fondamentale en haut de l’accord est normal."]
}};
function renderLesson(){
 const steps=exampleCadence(S.level,S.key),[title,text]=LESSON[isMinor(S.key)?"minor":"major"][S.level];
 $("lesson").innerHTML="<h2></h2><p></p><div class='line'><button type='button' class='main' id='hear'>Écouter en "+S.key+"</button></div>";
 $("lesson").querySelector("h2").textContent=title;$("lesson").querySelector("p").textContent=text;
 list($("steps"),steps.map((s,i)=>[s.chord.symbol,s.chord.roman,"",i===lessonStep]));
 [...$("steps").children].forEach((li,i)=>{li.style.cursor="pointer";li.onclick=()=>{lessonStep=i;render()}});
 $("hear").onclick=async()=>{
  clearTimeout(lessonTimer);await audio.prepare();const start=performance.now()+100;steps.forEach((s,i)=>audio.chord(s.midis.concat(s.chord.rootless?[36+s.chord.rootPc]:[]),start+i*1200,1250));
  const show=i=>{lessonStep=i;render();if(i<2)lessonTimer=setTimeout(()=>show(i+1),1200)};show(0);
 };
}
function renderReport(){
 const box=$("report");box.replaceChildren();const h=document.createElement("h2"),p=document.createElement("p"),ul=document.createElement("ul");
 h.textContent=report.good+" accords justes sur "+report.total+" à "+report.tempo;
 const placed=report.late===null?"":Math.abs(report.late)<=40?"Placement : bien sur le temps.":"Placement : "+Math.abs(report.late)+" ms "+(report.late>0?"derrière":"devant")+" le temps en moyenne.";
 p.textContent=[placed,report.simple?report.simple+(report.simple>1?" accords joués":" accord joué")+" sans toutes les couleurs : c’est accepté.":"",report.good===report.total&&S.faster?"Prochain tour à "+S.tempo+".":""].join(" ");
 for(const {key:k,marks} of report.byKey){const bad=marks.filter(m=>!m.ok);if(!bad.length)continue;const li=document.createElement("li"),b=document.createElement("b");b.textContent=k+" : ";li.append(b,bad.map(m=>m.chord.symbol+", "+(m.played?playedText(m.chord,m.notes).replace("Tu joues","tu as joué").replace(/^Avec/,"avec")+". "+m.message:m.message.toLowerCase())).join(" "));ul.append(li)}
 box.append(h,p,ul);
}
function renderOptions(){
 const many=S.mode==="travel"||S.mode==="groove",host=S.mode==="groove"?$("transport"):$("options");
 const keep=run!==null;
 const selects=many?'<label>Ordre<select id="order">'+Object.entries(ORDERS).map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join("")+'</select></label><label>Tonalités<select id="count"><option>3</option><option>6</option><option>12</option></select></label>':"";
 $("options").innerHTML="";$("transport").hidden=S.mode!=="groove";$("pedal").hidden=S.mode==="groove";
 if(S.mode==="groove"){
  const t=timingOf();
  host.innerHTML='<div id="beats"><i></i><i></i><i></i><i></i></div><button type="button" class="main" id="go">'+(keep?"Arrêter":"Démarrer")+'</button><p>'+(keep?"Joue l’accord dans sa mesure. Pas de pédale.":"Ou appuie sur la pédale de gauche.")+'</p>'+
   (keep?"":'<label>Tempo<input id="tempo" type="range" min="50" max="200" step="5" value="'+S.tempo+'"><b id="tempoText">'+S.tempo+'</b></label>'+selects+
   '<label>Son<select id="output"><option value="audio">tablette ou audio Bluetooth</option><option value="midi">sons du piano (essai)</option></select></label>'+
   '<label>Volume<input id="volume" type="range" min="0.1" max="1" step="0.1" value="'+S.volume+'"></label>'+
   '<label>+5 après un tour sans faute<input type="checkbox" id="faster"'+(S.faster?" checked":"")+'></label>'+
   '<p id="calState"'+(t?"":' class="warn"')+'>'+(t?"Retard calé : "+t.offset+" ms (± "+t.spread+").":"Retard pas encore calé pour cette sortie.")+'</p><button type="button" id="calOpen">'+(t?"Refaire le calage":"Caler le retard")+'</button>')+
   (error?'<p class="warn" role="alert">'+error+'</p>':"");
  $("go").onclick=startGroove;
  if(!keep){
   $("tempo").oninput=e=>{$("tempoText").textContent=e.target.value};$("tempo").onchange=e=>set({tempo:Number(e.target.value)});
   $("output").value=S.output;$("output").onchange=e=>{set({output:e.target.value});sink().volume(S.volume);error="";render()};
   $("volume").oninput=e=>{set({volume:Number(e.target.value)});sink().volume(S.volume)};
   $("faster").onchange=e=>set({faster:e.target.checked});$("calOpen").onclick=openCal;
  }
 }else host.innerHTML=selects;
 if(many&&!keep){
  $("order").value=S.order;$("order").onchange=e=>{set({order:e.target.value});restart()};
  $("count").value=String(S.count);$("count").onchange=e=>{set({count:Number(e.target.value)});restart()};
 }
}
function render(){
 document.body.dataset.link=session.link;$("connectText").textContent=linkText(session);
 $("modes").innerHTML=MODES.map(([id,t])=>'<button type="button" data-mode="'+id+'" aria-pressed="'+(S.mode===id)+'">'+t+'</button>').join("");
 $("modes").querySelectorAll("button").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 const learn=S.mode==="learn",minor=isMinor(S.key);
 $("goal").firstElementChild.textContent=HELP[S.mode].line;
 $("tonality").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.t==="minor")===minor));
 LEVELS.forEach((l,i)=>{$("level").options[i].text=l[minor?"minor":"major"].label});
 $("lesson").hidden=!learn;$("report").hidden=!report||!!run;$("play").hidden=learn||(!!report&&!run);
 renderOptions();renderWheel();
 if(run){paintGroove();return}
 const chord=current(),feedback=$("feedback");delete feedback.dataset.ok;$("played").textContent=checked&&!checked.ok?playedText(checked.chord,checked.notes)+".":"";
 let now="";
 if(learn){renderLesson();now="Appuie à gauche pour essayer toi-même."}
 else if(report){renderReport();list($("steps"),[])}
 else{
  const three=[0,1,2].map(i=>chordAt(S.level,key(),i)),after=series[at+1];
  paintStage(chord,[...three.map((c,i)=>[c.symbol,c.roman,results[i]===null?"":results[i]?"done":"bad",i===step]),...(after?[[chordAt(S.level,after,0).symbol,"ensuite, en "+after,"next"]]:[])]);
  if(S.mode==="groove"){feedback.textContent="";list($("tones"),[]);$("roman").textContent=levelOf(S.level).bass==="toi"?"Tu joues la basse, la batterie t’accompagne.":"Basse et batterie t’accompagnent.";}
  else{
   list($("tones"),checked||S.mode==="place"?chord.need.map(t=>[t.name,t.degree+(t.or?" ou "+t.or[0].degree:"")]):[]);
   if(checked){feedback.dataset.ok=checked.ok;feedback.textContent=checked.ok?["Juste.",checked.aim.length?playedText(checked.chord,checked.notes)+".":"",checked.tip].filter(Boolean).join(" "):checked.message;now=checked.ok?"Relâche les touches pour continuer.":"Corrige l’accord, puis appuie de nouveau."}
   else{if(praise)feedback.dataset.ok=true;feedback.textContent=praise;now=notes().length?"Garde l’accord enfoncé et appuie à gauche pour valider.":S.mode==="place"?"Pose l’accord montré, ou une autre disposition juste.":"Plaque "+chord.symbol+" et garde les touches enfoncées."}
  }
 }
 panel.show({now,action:learn?"Essayer":checked?(checked.ok?"Continuer":"Réessayer"):"Valider",disabled:!learn&&!checked&&!notes().length&&!recent.length});
 paintKeys();
}
$("level").replaceChildren(...LEVELS.map(l=>new Option(l.major.label,l.id)));$("level").value=S.level;
$("level").onchange=e=>{set({level:e.target.value});lessonStep=0;restart()};
$("tonality").querySelectorAll("button").forEach(b=>b.onclick=()=>{set({key:(b.dataset.t==="minor"?toMinor:toMajor)(S.key)});lessonStep=0;restart()});
$("help").onclick=()=>{
 if(run){player.stop();run=null;render()}
 const h=HELP[S.mode],fill=(host,tag,items)=>host.replaceChildren(...items.map(t=>{const e=document.createElement(tag);e.textContent=t;return e}));
 $("helpTitle").textContent=MODES.find(m=>m[0]===S.mode)[1];fill($("helpSteps"),"li",h.steps);$("helpNext").textContent=h.next;
 $("helpTabs").replaceChildren(...MODES.map(([id,title])=>{const b=document.createElement("button"),t=document.createElement("b");b.type="button";t.textContent=title;b.append(t,HELP[id].line);if(id===S.mode)b.setAttribute("aria-current","true");b.onclick=()=>{$("helpBox").close();setMode(id)};return b}));
 $("helpBox").showModal();$("helpBox").scrollTop=0;
};
$("helpClose").onclick=()=>$("helpBox").close();
$("connect").onclick=()=>session.connect();
document.addEventListener("visibilitychange",()=>{if(document.hidden&&run){player.stop();run=null;render()}});
addEventListener("resize",()=>{run?paintKeys():render()});
audio.volume(S.volume);midiOut.volume(S.volume);restart();
