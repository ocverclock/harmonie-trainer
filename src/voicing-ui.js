import {secondary} from "./music.js";
import {nextCadenceIndex,randomCadenceIndex} from "./practice-random.js";
import {evaluateVoicing,makeVoicingProgression,analyzeMotion,midiLabel,suggestCorrections,FULL_PIANO} from "./voicing.js";
import {diagram,voiceColors} from "./voices.js?v=5";
import {buildChord,romanOf,noteInKey} from "./chord-name.js";
import {createKeyboard,rangeFor} from "./live-keyboard.js?v=2";
import {midiSession} from "./midi-session.js?v=1";
import {createPedalPanel} from "./pedal-panel.js?v=1";

const ROOT=/^([A-G][♯♭]?)(.*)$/;
export function describeCadence(question){
 const chords=question.progression.frames.map(f=>{const [,root,suffix]=ROOT.exec(f.symbol);return buildChord(root,suffix)});
 const tonic=chords[2].root;
 return {tonic,chords,degrees:chords.map(c=>romanOf(c,tonic).text)};
}

export function createVoicingUI({app,shell,play,escapeText,button,isActive=()=>true}){
 const session=midiSession();
 let question=0,step=0,answers=[[],[],[]],revealed=false,display="mine",scrollPos=null;
 let captured=null,notice="",warn=false,keyboard=null,panel=null,cadence=null;
 function start(index=null){
  question=index===null?randomCadenceIndex(secondary.length):index;cadence=describeCadence(secondary[question]);
  step=0;answers=[[],[],[]];revealed=false;display="mine";scrollPos=null;captured=null;notice="";warn=false;render();
 }
 function saveScore(data){
  try{
   const key="harmonie-voicing-results-v1";
   const a=JSON.parse(localStorage.getItem(key)||"[]");
   const list=Array.isArray(a)?a:[];
   list.push(data);localStorage.setItem(key,JSON.stringify(list.slice(-100)));
  }catch(e){/* local score storage optional */}
 }
 const symbol=i=>cadence.chords[i].symbol;
 const octaveName=midi=>noteInKey(midi%12,cadence.tonic)+(Math.floor(midi/12)-1);
 const grade=i=>evaluateVoicing(symbol(i),answers[i],FULL_PIANO);
 const ghosts=()=>step>0&&answers[step-1].length===4?answers[step-1]:[]; // tout le registre du piano
 const allRight=()=>answers.every((a,i)=>grade(i).correct);
 function advance(){
  captured=null;
  const missing=answers.findIndex(a=>a.length!==4);
  if(step<2)step++;
  else if(missing!==-1)step=missing;
  else{
   saveScore({id:secondary[question].id,correct:answers.filter((a,i)=>grade(i).correct).length,at:new Date().toISOString()});
   revealed=true;display="mine";step=0;scrollPos=null;
  }
  render();
 }

 // ---- Piano : la pédale enregistre, le relâchement avance, la correction vient à la fin.
 session.subscribe({
  onNotes(list,added){
   if(!isActive()||revealed)return;
   if(added){warn=false;notice=""}
   if(!list.length&&captured){notice=symbol(captured.step)+" enregistré.";return advance()}
   paint();
  },
  onPedal(list){
   if(!isActive())return;
   if(revealed){ // relecture mains libres : accord 1, 2, 3, puis on rejoue
    if(step<2){step++;scrollPos=null;render()}else start(allRight()?nextCadenceIndex(question,secondary.length):question);
    return;
   }
   if(!list.length)return paint();
   const text=list.join();
   if(captured&&captured.text===text)return;
   if(list.length!==4){warn=true;notice="Tu tiens "+list.length+" note"+(list.length>1?"s":"")+" : il en faut quatre.";return paint()}
   if(captured&&step<2){captured=null;step++;render()} // accord suivant joué sans tout relâcher
   answers[step]=[...list];captured={step,text};warn=false;notice="";paint();
  },
  onChange(){if(isActive())paint()}
 });

 function stepButtons(){
  return '<div class="vx-steps">'+cadence.chords.map((c,i)=>'<button type="button" data-v-step="'+i+'"'+(i===step?' aria-current="step"':'')+'><b>'+escapeText(c.symbol)+'</b><span>'+escapeText(cadence.degrees[i])+'</span></button>').join("")+'</div>';
 }
 function mount(){
  keyboard=createKeyboard(document.getElementById("vxKeyboard"),{base:rangeFor(1000,[...answers.flat(),...secondary[question].progression.frames.flatMap(f=>f.voices.map(v=>v.midi))],[48,83]),onKey});
  const host=document.getElementById("vxPedal");
  panel=session.supported?createPedalPanel(host,session,{onAction:()=>revealed?replay():advanceByButton()}):null;
  if(!panel)host.remove();
  const scroll=app.querySelector(".vx-scroll");
  if(scrollPos!==null)scroll.scrollLeft=scrollPos;
  scroll.addEventListener("scroll",()=>{scrollPos=scroll.scrollLeft},{passive:true});
 }
 function onKey(midi){
  if(revealed)return play([midi]);
  captured=null;warn=false;notice="";
  const arr=answers[step],pos=arr.indexOf(midi);
  if(pos!==-1)arr.splice(pos,1);else if(arr.length<4)arr.push(midi);
  else{warn=true;notice="Quatre notes au maximum : retire-en une d’abord."}
  paint();
 }
 const advanceByButton=()=>{if(answers[step].length===4){notice="";advance()}};
 const replay=()=>start(allRight()?nextCadenceIndex(question,secondary.length):question);

 // ---- Partie vivante de l'écran : aucune reconstruction pendant qu'on joue.
 function paint(){
  if(revealed)return paintReview();
  const held=session.held,shown=held.length&&!(captured&&captured.step!==step)?held:answers[step];
  const marks=new Map();
  for(const m of ghosts())marks.set(m,{ghost:true});
  for(const m of shown)marks.set(m,{...marks.get(m),state:"held",name:noteInKey(m%12,cadence.tonic)});
  keyboard.show(marks);
  const label=[...shown].sort((a,b)=>a-b).map(octaveName).join(" · ");
  document.getElementById("vxPlayed").textContent=shown.length?label+" ("+shown.length+" / 4)":"Aucune note pour l’instant";
  document.getElementById("vxNotice").textContent=panel?"":notice;
  document.getElementById("eraseVoicing").disabled=document.getElementById("listenVoicing").disabled=!answers[step].length;
  document.getElementById("nextVoicing").disabled=answers[step].length!==4;
  panel?.show({
   now:warn?notice:captured?symbol(step)+" enregistré. Relâche les touches : "+(step<2?"accord suivant.":"correction."):held.length?"Garde l’accord enfoncé et appuie à gauche pour l’enregistrer.":(notice?notice+" ":"")+"Plaque "+symbol(step)+" et garde les touches enfoncées.",warn
  });
 }
 function reviewProgression(){return display==="mine"?makeVoicingProgression(secondary[question],answers):secondary[question].progression}
 function paintReview(){
  const progress=reviewProgression(),frames=secondary[question].progression.frames,mine=display==="mine";
  const hints=frames.map((f,i)=>({row:i,...suggestCorrections(symbol(i),answers[i],f.voices.map(v=>v.midi),FULL_PIANO)}));
  const tones=new Map(cadence.chords[step].tones.map(t=>[t.pc,t])),marks=new Map();
  for(const v of progress.frames[step].voices){
   const t=tones.get(v.midi%12),wrong=mine&&hints[step].wrong.includes(v.midi);
   marks.set(v.midi,{state:wrong?"extra":"voice",color:voiceColors[v.id],badge:wrong?undefined:(v.id+1)+" ",name:t?t.name:noteInKey(v.midi%12,cadence.tonic),degree:t?t.degree:""});
  }
  if(mine)for(const s of hints[step].suggested){const t=tones.get(s.midi%12);marks.set(s.midi,{state:"missing",name:t.name,degree:t.degree})}
  // Même étendue pour les trois accords : le dessin reste aligné quand on change d'accord.
  const everything=new Map(progress.frames.flatMap(f=>f.voices).concat(mine?hints.flatMap(h=>h.suggested):[]).map(v=>[v.midi,{}]));
  keyboard.show(everything);keyboard.show(marks);
  const whites=keyboard.whites(),unit=document.getElementById("vxKeyboard").clientWidth/whites.length;
  document.getElementById("vxDiagram").innerHTML=diagram(progress,step,-1,mine?hints:[],{
   width:document.getElementById("vxKeyboard").clientWidth,x:keyboard.x,centers:whites.map(keyboard.x),radius:Math.min(15,Math.max(9,unit*.36)),hint:"#c77700"
  });
  const now="Appuie à gauche : "+(step<2?"voir "+symbol(step+1):allRight()?"nouvelle cadence":"rejouer cette cadence")+".";
  document.getElementById("vxHint").textContent=session.link==="connected"?now:"";
  panel?.show({now,action:allRight()?"Nouvelle cadence":"Rejouer cette cadence"});
 }
 function center(){
  const scroll=app.querySelector(".vx-scroll"),xs=reviewProgression().frames[step].voices.map(v=>keyboard.x(v.midi));
  scroll.scrollLeft=Math.max(0,(Math.min(...xs)+Math.max(...xs))/2-scroll.clientWidth/2);
 }

 function render(){
  const q=secondary[question],frames=q.progression.frames,previous=ghosts();
  const top=(left)=>'<div class="vx-top'+(session.supported?"":" solo")+'"><div>'+left+'</div><aside id="vxPedal"></aside></div>';
  const board=extra=>'<div class="vx-scroll" role="region" tabindex="0" aria-label="Clavier"><div class="vx-inner">'+extra+'<div class="piano-board"><div id="vxKeyboard"></div></div></div></div>';
  let body='<section class="card"><div class="row between"><span class="badge">Mes voicings · cadence '+(question+1)+'/'+secondary.length+'</span><span class="subtle">Résolution vers '+escapeText(q.target)+'</span></div>';
  if(!revealed){
   body+=top(stepButtons()+'<div class="vx-symbol">'+escapeText(symbol(step))+'</div><p class="vx-played" id="vxPlayed"></p>'+
     '<p class="muted">Quatre notes, renversement et octaves libres. La correction arrive après les trois accords.</p><p id="vxNotice" role="status"></p>'+
     '<div class="row">'+button("← Précédent","prevVoicing","quiet",step===0)+button("Effacer","eraseVoicing","quiet")+button("Écouter","listenVoicing","quiet")+button(step===2?"Corriger mes trois accords":"Accord suivant →","nextVoicing","primary")+'</div>')+
    board("")+
    (previous.length?'<p class="previous-voicing-legend"><span class="previous-voicing-symbol" aria-hidden="true"></span> Cercles : tes notes de <strong>'+escapeText(symbol(step-1))+'</strong>, pour déplacer le moins de doigts possible.</p>':'');
  }else{
   const grades=frames.map((f,i)=>grade(i)),correct=grades.filter(g=>g.correct).length,motion=analyzeMotion(reviewProgression());
   body+=top('<div class="feedback '+(correct===3?'correct':'')+'" role="status"><strong>'+correct+' / 3 accords justes</strong><p style="margin:6px 0 0">'+(correct===3?'Regarde maintenant le chemin de chaque voix.':'Les touches rouges sont en trop, les touches orange en pointillé manquent.')+'</p></div>'+
     '<div class="row">'+button("Mon voicing","mineVoicings",display==="mine"?"primary":"quiet")+button("Exemple corrigé","referenceVoicings",display==="reference"?"primary":"quiet")+button("Écouter","playVoicing","quiet")+'</div>')+
    '<div class="vx-review" id="vxReview">'+stepButtons()+'<div><p class="vx-tones">'+cadence.chords[step].tones.map(t=>'<b>'+escapeText(t.name)+'</b> '+t.degree).join(' · ')+'</p><p class="vx-hint" id="vxHint"></p></div></div>'+
    board('<div id="vxDiagram"></div>')+
    '<p class="vx-legend"><span>Numéro et couleur : une même voix, du dessin jusqu’à la touche.</span>'+(display==="mine"&&correct<3?'<span>× en trop</span><span>+ manquante, proposée dans ton registre</span>':'')+'</p>'+
    '<div class="voicing-corrections">'+cadence.chords.map((c,i)=>{
     const g=grades[i],name=pc=>{const t=c.tones.find(t=>t.pc===pc);return t?t.name+' ('+t.degree+')':noteInKey(pc,cadence.tonic)};
     return '<div class="voicing-check '+(g.correct?'passed':'failed')+'"><strong>'+(g.correct?'✓ ':'À revoir : ')+escapeText(c.symbol)+'</strong>'+
      '<p>Ton accord : '+escapeText([...answers[i]].sort((a,b)=>a-b).map(octaveName).join(' · '))+'</p>'+
      (g.correct?'':'<p>'+escapeText((g.missing.length?'Manque : '+g.missing.map(name).join(', ')+'. ':'')+(g.extra.length?'En trop : '+g.extra.map(name).join(', ')+'. ':'')+(g.duplicateCount?'Une note est doublée.':''))+'</p>')+'</div>';
    }).join('')+'</div>'+
    '<p class="explain">Mouvement total : <b>'+motion.total+' demi-tons</b> ; '+motion.stationary+' voix immobile'+(motion.stationary>1?'s':'')+' d’un accord à l’autre.'+
    (motion.large?' '+motion.large+' saut(s) dépassent sept demi-tons : essaie des renversements plus proches.':'')+
    ' Le mouvement n’enlève pas de point à un accord juste.</p>'+
    '<div class="row">'+button("Rejouer cette cadence","retryVoicing","quiet")+button("Nouvelle cadence aléatoire →","nextVoicingQuestion","primary")+'</div>';
  }
  shell(body+'</section>');
  mount();paint();
  if(revealed&&scrollPos===null)center();
  // Mains au piano : amener l'accord, le dessin et le clavier ensemble dans l'écran.
  if(revealed&&session.link==="connected")document.getElementById("vxReview").scrollIntoView({block:"start"});
  const on=(id,fn)=>{document.getElementById(id).onclick=fn};
  app.querySelectorAll("[data-v-step]").forEach(b=>b.onclick=()=>{step=Number(b.dataset.vStep);captured=null;notice="";if(revealed)scrollPos=null;render()});
  if(!revealed){
   on("eraseVoicing",()=>{answers[step]=[];captured=null;paint()});
   on("listenVoicing",()=>play(answers[step]));
   on("prevVoicing",()=>{if(step>0){step--;captured=null;notice="";render()}});
   on("nextVoicing",advanceByButton);
  }else{
   on("mineVoicings",()=>{display="mine";scrollPos=null;render()});
   on("referenceVoicings",()=>{display="reference";scrollPos=null;render()});
   on("playVoicing",()=>play(reviewProgression().frames[step].voices.map(v=>v.midi)));
   on("retryVoicing",()=>start(question));
   on("nextVoicingQuestion",()=>start(nextCadenceIndex(question,secondary.length)));
  }
 }
 return {start,render};
}
